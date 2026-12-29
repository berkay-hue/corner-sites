// node --test src/publish.test.mjs — A7-1 yayın kuyruğu (A7 TEKNIK-PLAN §8): kapılar, durum makinesi, kira, bütçe, bekleme,
// sağlayıcı sonuçları, Europe/Istanbul saati, migration ve index.js scheduled dallanması. Dış istekler yalnız fakeProvider ile;
// gerçek LinkedIn/Meta API'sine hiç gidilmez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { butce } from "./test-sure.mjs";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { publish, publishTick, gates, backoff, parseRunAt, toSql, canMove, PUBLISH_CRON, WRITE_SCOPE, MAX_ATTEMPTS, cleanIgOpts, jobCost, IDLE_D1, IDLE_SQL, HELD, HELD_SQL, LEASE_SQL } = await import("./publish.js");
const { fakeProvider, COST, LI, IG_API, liEscape, retryAfter, instagram } = await import("./publish-providers.js");
const { encrypt, decrypt, writeScope } = await import("./oauth.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIGRATIONS = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes"].map(n => read(`../migrations/${n}.sql`));
const PUBLISH_SQL = read("../migrations/0016_publish.sql");
const MEDIA_TYPE_SQL = read("../migrations/0026_publish_media_type.sql");
const TIKTOK_SQL = read("../migrations/0027_publish_tiktok.sql");
const YOUTUBE_SQL = read("../migrations/0033_publish_youtube.sql");
const KAYNAK_SQL = read("../migrations/0038_publish_kaynak.sql");
const TOML = read("../wrangler.toml");

// D1 sahtesi. batch tek işlem ve kesintisiz (BEGIN … COMMIT arasında await yok): D1 gibi eşzamanlı turlar araya giremez.
function d1(db) {
  const runSync = (sql, args) => {
    const i = db.prepare(sql).run(...args);
    return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
  };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => runSync(sql, args),
  });
  const batch = async list => {
    db.exec("BEGIN");
    try { const out = list.map(s => runSync(s.sql, s.args)); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch, exec: async sql => db.exec(sql) };
}
// Sayan sarmalayıcı: "0 D1" iddiaları için prepare ve batch çağrıları
function counted(inner) {
  const n = { prepare: 0, batch: 0, sql: [] };
  return { n, db: { prepare: sql => { n.prepare++; n.sql.push(sql); return inner.prepare(sql); }, batch: async l => { n.batch++; return inner.batch(l); }, exec: inner.exec } };
}
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIGRATIONS) db.exec(m);
  db.exec(PUBLISH_SQL);
  return db;
}

const ORIGIN = "http://localhost:8788", SITE = "brandcorner.co";
const KEY = Buffer.alloc(32, 7).toString("base64url");
const ON = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SITE, PUBLISH_PLATFORMS: "linkedin,instagram", PUBLISH_PER_RUN: "3" };
const quiet = () => {};
const ok = (r, msg) => { assert.equal(r.status, 200, msg || JSON.stringify(r.body)); return r; };
const fails = (r, status, error) => { assert.equal(r.status, status, JSON.stringify(r.body)); assert.equal(r.body.error, error); };
const isoAgo = sec => new Date(Date.now() - sec * 1000).toISOString();

// Sahte yanıtlar (biçimler DOĞRULANMALI; yalnız bağdaştırıcının beklediği alanlar)
const LI_OK = (id = "urn:li:share:7001") => ({ status: 201, headers: { "x-restli-id": id } });
const IG_LIMIT = (used = 0) => ({ body: { data: [{ quota_usage: used, config: { quota_total: 50 } }] } });
const IG_OK = (container = "C1", media = "M1") => [IG_LIMIT(), { body: { id: container } }, { body: { status_code: "FINISHED" } }, { body: { id: media } }];

// 0027 öncesi tablo (canlıdaki gibi: 0016 + 0026; tiktok CHECK'i ve platform_opts yok)
function oldDb() {
  const db = freshDb();
  db.exec("DROP TABLE publish_events; DROP TABLE publish_jobs;");
  db.exec(PUBLISH_SQL);
  db.exec(MEDIA_TYPE_SQL);
  return db;
}

function setup(extra = {}, { old = false } = {}) {
  const db = old ? oldDb() : freshDb();
  const c = counted(d1(db));
  const env = { DB: c.db, DEV_ORIGINS: ORIGIN, ALLOWED_HOSTS: SITE, OAUTH_TOKEN_KEY: KEY, ...ON, ...extra };
  let seq = 0;
  const call = async (method, path, { token, body, origin = ORIGIN, e = env, f } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await (f ? publish(req, new URL(req.url), e, origin, f) : publish(req, new URL(req.url), e, origin));
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  const user = (email, site = SITE) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
    const token = randomBytes(32).toString("base64url");
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))")
      .run(createHash("sha256").update(token).digest("hex"), id);
    return { id, token };
  };
  const connect = async (u, platform, ext, o = {}) => {
    const acc = Number(db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, ?, 'hesap', ?, 'connected')")
      .run(u.id, platform, ext).lastInsertRowid);
    db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope, expires_at) VALUES (?, ?, ?, ?, datetime('now', ?))")
      .run(u.id, platform, await encrypt(env, o.token ?? `tok-${platform}-${u.id}`), o.scope ?? `r_basicprofile ${WRITE_SCOPE[platform]}`, o.expires ?? "+30 days");
    return acc;
  };
  // İş oluşturur; approve false değilse gönderir ve onaylar (varsayılan run_at 1 dk önce: hemen kiralanabilir)
  const job = async (u, platform, o = {}) => {
    const n = ++seq;
    const media = "media_url" in o ? o.media_url : platform === "instagram" ? "https://cdn.example.com/a.jpg" : undefined;
    const r = ok(await call("POST", "/publish/jobs", { token: u.token, body: { rid: o.rid ?? `rid-${n}`, platform, body: o.body ?? `Gönderi ${n}`, media_url: media, platform_opts: o.platform_opts } }));
    const id = r.body.job.id;
    if (o.approve === false) return id;
    ok(await call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
    ok(await call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: o.run_at ?? isoAgo(60) } }));
    return id;
  };
  const row = id => ({ ...db.prepare("SELECT * FROM publish_jobs WHERE id = ?").get(id) });
  const events = id => db.prepare("SELECT from_state, to_state, note, actor FROM publish_events WHERE job_id = ? ORDER BY id").all(id).map(r => ({ ...r }));
  const lastEvent = id => events(id).at(-1);
  const inSec = (id, col = "next_try_at") => db.prepare(`SELECT (julianday(${col}) - julianday('now')) * 86400 AS d FROM publish_jobs WHERE id = ?`).get(id).d;
  const tick = (f, o = {}, e = env) => publishTick(e, f, { pollWait: 0, log: quiet, ...o });
  return { db, env, n: c.n, call, user, connect, job, row, events, lastEvent, inSec, tick };
}
const near = (v, want, tol = 3) => assert.ok(Math.abs(v - want) <= tol, `${v} ≈ ${want}`);

// ---- migration, yapılandırma, kapılar ----

test("migration: 0016 iki kez + 0026, 0027, 0033 ve 0038 bir kez uygulanır, schema.sql ile aynı tablo ve indeksler", () => {
  const a = new DatabaseSync(":memory:");
  a.exec(SCHEMA);
  const b = new DatabaseSync(":memory:");
  // 0027 RENAME'i yabancı anahtar hedeflerini denetler: canlıdaki gibi users ve social_accounts var
  b.exec("CREATE TABLE users (id INTEGER PRIMARY KEY); CREATE TABLE social_accounts (id INTEGER PRIMARY KEY);");
  b.exec(PUBLISH_SQL);
  b.exec(PUBLISH_SQL);
  b.exec(MEDIA_TYPE_SQL); // ALTER: tekrar çalıştırılamaz
  b.exec(TIKTOK_SQL); // tablo yeniden kurulur (tek seferlik)
  b.exec(YOUTUBE_SQL); // youtube CHECK + 5000 sınırı (yeniden kurulum)
  b.exec(KAYNAK_SQL); // F7: kaynak sütunu (ALTER, tek seferlik)
  const info = (db, t) => db.prepare(`PRAGMA table_info(${t})`).all().map(r => ({ ...r }));
  const idx = (db, t) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL ORDER BY name").all(t).map(r => r.name);
  for (const t of ["publish_jobs", "publish_events"]) {
    assert.ok(info(b, t).length > 0, t);
    assert.deepEqual(info(b, t), info(a, t), t);
    assert.deepEqual(idx(b, t), idx(a, t), t);
  }
  assert.match(SCHEMA, /CREATE TABLE IF NOT EXISTS publish_jobs/);
  assert.match(SCHEMA, /0016_publish\.sql/);
  assert.match(SCHEMA, /0026_publish_media_type\.sql/);
  assert.match(SCHEMA, /0027_publish_tiktok\.sql/);
  assert.match(SCHEMA, /0033_publish_youtube\.sql/);
  assert.match(SCHEMA, /0038_publish_kaynak\.sql/);
  assert.doesNotMatch(PUBLISH_SQL.replace(/--.*$/gm, ""), /\b(DROP|ALTER)\b|\bDELETE\s+FROM\b|\bINSERT\b|\bUPDATE\s+\w+\s+SET\b/i);
});

test("wrangler.toml: saatlik cron aynen + 5 dk yayın cron'u; yayın yalnız SMC Instagram + TikTok'ta, önizleme listeleriyle açık", () => {
  assert.match(TOML, /^crons = \["17 \* \* \* \*", "\*\/5 \* \* \* \*"\]$/m);
  assert.equal(PUBLISH_CRON, "*/5 * * * *");
  const v = k => TOML.match(new RegExp(`^${k} = "([^"]*)"$`, "m"))?.[1];
  // 01.12.2026 App Review: yalnız app.socialmediacorner.co + instagram; brandcorner ve LinkedIn kapalı kalır
  assert.equal(v("PUBLISH_ENABLED"), "1");
  assert.equal(v("PUBLISH_SITES"), "app.socialmediacorner.co");
  // 02.12.2026 TikTok Direct Post denetimi: tiktok eklendi (0027 uygulanmadan deploy edilmez)
  // 11.12.2026 YouTube Shorts yayını eklendi (0033 uygulanmadan deploy edilmez)
  assert.equal(v("PUBLISH_PLATFORMS"), "instagram,tiktok,youtube");
  assert.equal(v("PUBLISH_PER_RUN"), "3");
  // 02.12.2026 Meta App Review onaylandı: IG paylaşım/DM izni herkese açık (boş liste)
  // 25.12: 64 var sınırı için satır kaldırıldı; tanımsız ile boş aynı (oauth.js `?? ""`) — tanımlıysa boş olmalı
  assert.ok(v("IG_ONIZLEME") === undefined || v("IG_ONIZLEME") === "");
  // TikTok denetimi bitene kadar önizleme dolu; sandbox listesi önizlemenin içinde kalır
  assert.match(v("TT_ONIZLEME") ?? "", /^\d+(,\d+)*$/);
  for (const id of (v("TT_SANDBOX") ?? "").split(",").filter(Boolean)) assert.ok(v("TT_ONIZLEME").split(",").includes(id));
  // YouTube API denetimi bitene kadar önizleme dolu
  assert.match(v("YT_ONIZLEME") ?? "", /^\d+(,\d+)*$/);
  assert.equal(writeScope({ PUBLISH_ENABLED: v("PUBLISH_ENABLED"), PUBLISH_SITES: v("PUBLISH_SITES"), PUBLISH_PLATFORMS: v("PUBLISH_PLATFORMS") }, "brandcorner.co", "instagram"), null);
});

test("gates: liste normalize, bilinmeyen platform atılır, PUBLISH_PER_RUN 1..6", () => {
  assert.deepEqual(gates({ PUBLISH_ENABLED: "1", PUBLISH_SITES: " BrandCorner.co ,x.co,", PUBLISH_PLATFORMS: "linkedin, pinterest", PUBLISH_PER_RUN: "99" }),
    { sites: ["brandcorner.co", "x.co"], platforms: ["linkedin"], perRun: 6 });
  for (const [v, want] of [["0", 3], ["abc", 3], [undefined, 3], ["2", 2], ["6", 6]]) {
    assert.equal(gates({ ...ON, PUBLISH_PER_RUN: v }).perRun, want, String(v));
  }
  for (const off of [{ PUBLISH_ENABLED: "0" }, { PUBLISH_ENABLED: "true" }, { PUBLISH_SITES: "" }, { PUBLISH_PLATFORMS: "" }, { PUBLISH_PLATFORMS: "pinterest" }]) {
    assert.equal(gates({ ...ON, ...off }), null, JSON.stringify(off));
  }
});

test("kapı kapalıyken: cron 0 D1 + 0 dış istek, uçlar 503 not_ready (D1'e dokunmadan)", async () => {
  for (const off of [{ PUBLISH_ENABLED: "0" }, { PUBLISH_ENABLED: undefined }, { PUBLISH_SITES: "" }, { PUBLISH_PLATFORMS: "" }, { PUBLISH_PLATFORMS: "pinterest" }]) {
    const s = setup(off);
    const u = s.user("a@x.co");
    const f = fakeProvider([]);
    assert.deepEqual(await publishTick(s.env, f), { skipped: true });
    for (const [m, p] of [["GET", "/publish/jobs"], ["POST", "/publish/jobs"], ["POST", "/publish/jobs/1/approve"], ["GET", "/publish/nope"]]) {
      fails(await s.call(m, p, { token: u.token, body: m === "POST" ? { rid: "x" } : undefined }), 503, "not_ready");
    }
    assert.equal(f.calls.length, 0);
    assert.deepEqual([s.n.prepare, s.n.batch], [0, 0], JSON.stringify(off));
  }
  // Site listede değil: uç 503, D1 yok; Origin yok: 403
  const s = setup({ PUBLISH_SITES: "saascorner.co" });
  fails(await s.call("GET", "/publish/jobs", { token: "x".repeat(43) }), 503, "not_ready");
  fails(await s.call("GET", "/publish/jobs", { origin: null }), 403, "origin");
  assert.equal(s.n.prepare + s.n.batch, 0);
});

// ---- uçlar ----

test("oluşturma, liste, ayrıntı: oturum, sahiplik, CORS ve ISO saatler", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  fails(await s.call("GET", "/publish/jobs"), 401, "auth");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "a1", platform: "linkedin", body: "x" } }), 404, "not_found"); // bağlı hesap yok
  await s.connect(u, "linkedin", "abc123");
  const id = await s.job(u, "linkedin", { body: "Merhaba" });
  const l = ok(await s.call("GET", "/publish/jobs", { token: u.token }));
  assert.equal(l.body.enabled, true);
  assert.deepEqual(l.body.media_types, ["image", "video"], "arayüz video desteğini buradan anlar (eski worker alanı göndermez)");
  assert.equal(l.body.jobs.length, 1);
  assert.equal(l.headers.get("access-control-allow-origin"), ORIGIN);
  const j = l.body.jobs[0];
  assert.equal(j.state, "planlandi");
  assert.match(j.run_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  assert.equal("account_external_id" in j || "idem_key" in j || "body_hash" in j, false);
  const d = ok(await s.call("GET", `/publish/jobs/${id}`, { token: u.token }));
  assert.deepEqual(d.body.events.map(e => [e.from_state, e.to_state, e.note, e.by]),
    [["onay_bekliyor", "planlandi", "approved", "user"], ["taslak", "onay_bekliyor", "submitted", "user"], [null, "taslak", "created", "user"]]);
  fails(await s.call("GET", "/publish/jobs/999", { token: u.token }), 404, "not_found");
  fails(await s.call("DELETE", "/publish/jobs", { token: u.token }), 404, "not_found");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "z", platform: "tiktok", body: "x" } }), 400, "platform");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "z", platform: "linkedin", body: "  " } }), 400, "body");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "z", platform: "linkedin", body: "x", media_url: "http://a.co/x.jpg" } }), 400, "media_url");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "z", platform: "linkedin", body: "x", run_at: "yarın" } }), 400, "run_at");
  fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "z", platform: "linkedin", body: "x".repeat(17000) } }), 413, "size");
  const bad = new Request("https://forms.test/publish/jobs", { method: "POST", headers: { authorization: `Bearer ${u.token}` }, body: "{" });
  assert.equal((await publish(bad, new URL(bad.url), s.env, ORIGIN)).status, 400);
});

test("metin sınırları: IG 2200 geçer, 2201 400 too_long; LinkedIn 3001 400; kod noktası sayılır; DB CHECK", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  await s.connect(u, "linkedin", "abc");
  const post = (rid, platform, body) => s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform, body, media_url: "https://cdn.example.com/a.jpg" } });
  fails(await post("i1", "instagram", "a".repeat(2201)), 400, "too_long");
  ok(await post("i2", "instagram", "a".repeat(2200)));
  ok(await post("i3", "instagram", "ğ".repeat(2200)));
  fails(await post("i4", "instagram", "😀".repeat(2201)), 400, "too_long");
  ok(await post("l1", "linkedin", "a".repeat(3000)));
  fails(await post("l2", "linkedin", "a".repeat(3001)), 400, "too_long");
  const acc = s.db.prepare("SELECT id FROM social_accounts WHERE platform = 'instagram'").get().id;
  assert.throws(() => s.db.prepare("INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash) VALUES (?, ?, ?, '1789', 'instagram', ?, 'h')")
    .run(u.id, SITE, acc, "a".repeat(2201)), /CHECK/);
});

test("çift rid: aynı kullanıcıya aynı iş (dup), başka kullanıcıya 409", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb");
  const body = { rid: "ayni-istek", platform: "linkedin", body: "Merhaba" };
  const r1 = ok(await s.call("POST", "/publish/jobs", { token: a.token, body }));
  const r2 = ok(await s.call("POST", "/publish/jobs", { token: a.token, body }));
  assert.equal(r2.body.dup, true);
  assert.equal(r2.body.job.id, r1.body.job.id);
  fails(await s.call("POST", "/publish/jobs", { token: b.token, body }), 409, "rid");
  fails(await s.call("POST", "/publish/jobs", { token: a.token, body: { ...body, rid: "a b" } }), 400, "rid");
  assert.equal(s.db.prepare("SELECT count(*) n FROM publish_jobs").get().n, 1);
});

test("başka kullanıcının işi ve hesabı 404; başka sitenin oturumu 401", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co"), other = s.user("c@x.co", "saascorner.co");
  const accA = await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb");
  const id = await s.job(a, "linkedin");
  for (const [m, p, body] of [["GET", `/publish/jobs/${id}`], ["PUT", `/publish/jobs/${id}`, { body: "x" }], ["POST", `/publish/jobs/${id}/approve`],
    ["POST", `/publish/jobs/${id}/cancel`], ["POST", `/publish/jobs/${id}/retry`], ["POST", `/publish/jobs/${id}/done`]]) {
    fails(await s.call(m, p, { token: b.token, body }), 404, "not_found");
  }
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: b.token })).body.jobs, []);
  fails(await s.call("POST", "/publish/jobs", { token: b.token, body: { rid: "b1", platform: "linkedin", body: "x", account_id: accA } }), 404, "not_found");
  fails(await s.call("POST", "/publish/jobs", { token: b.token, body: { rid: "b2", platform: "instagram", body: "x" } }), 404, "not_found");
  fails(await s.call("GET", "/publish/jobs", { token: other.token }), 401, "auth");
  assert.equal(s.row(id).state, "planlandi");
});

test("rolü sitede kabul edilmeyen (pasif) hesabın oturumu 401 auth (platform.js sessionUser ile aynı); brand geri dönünce açılır", async () => {
  const APP = "https://app.socialmediacorner.co";
  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},app.socialmediacorner.co` });
  s.db.exec(read("../migrations/0018_plans.sql")); // smc'de kuyruk planlıdır (pro): plan sütunu
  const a = s.user("a@x.co", "app.socialmediacorner.co"), bc = s.user("b@x.co");
  s.db.prepare("UPDATE users SET plan = 'pro' WHERE id = ?").run(a.id);
  await s.connect(a, "linkedin", "aa");
  const id = ok(await s.call("POST", "/publish/jobs", { token: a.token, origin: APP, body: { rid: "app-1", platform: "linkedin", body: "Merhaba" } })).body.job.id;
  for (const role of ["influencer", "agency", "Brand", ""]) {
    s.db.prepare("UPDATE users SET role = ? WHERE id IN (?, ?)").run(role, a.id, bc.id);
    for (const [m, p, body] of [["GET", "/publish/jobs"], ["GET", `/publish/jobs/${id}`], ["PUT", `/publish/jobs/${id}`, { body: "x" }],
      ["POST", "/publish/jobs", { rid: `r-${role}`, platform: "linkedin", body: "x" }], ["POST", `/publish/jobs/${id}/cancel`]])
      fails(await s.call(m, p, { token: a.token, body, origin: APP }), 401, "auth");
    // brandcorner.co'da rol kısıtı yok: oturum her rolde geçer (bugünkü davranış)
    ok(await s.call("GET", "/publish/jobs", { token: bc.token }));
  }
  assert.equal(s.row(id).state, "taslak");
  s.db.prepare("UPDATE users SET role = 'brand' WHERE id = ?").run(a.id);
  assert.equal(ok(await s.call("GET", "/publish/jobs", { token: a.token, origin: APP })).body.jobs.length, 1);
});

test("durum makinesi: tablo dışı geçiş 409; onay kuralları (run_at, IG görseli)", async () => {
  assert.equal(canMove("onay_bekliyor", "planlandi"), true);
  assert.equal(canMove("taslak", "planlandi"), false);
  assert.equal(canMove("yayinlandi", "planlandi"), false);
  assert.equal(canMove("iptal", "onay_bekliyor"), false);
  assert.equal(canMove("kontrol", "yayinlandi"), true);
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "linkedin", { approve: false });
  const act = (a, body) => s.call("POST", `/publish/jobs/${id}/${a}`, { token: u.token, body });
  fails(await act("approve", { run_at: isoAgo(0) }), 409, "state");
  fails(await act("done"), 409, "state");
  fails(await act("retry"), 409, "state");
  ok(await act("submit"));
  fails(await act("submit"), 409, "state");
  fails(await act("approve"), 400, "run_at");
  fails(await act("approve", { run_at: isoAgo(600) }), 400, "run_at");
  fails(await act("approve", { run_at: new Date(Date.now() + 181 * 86400000).toISOString() }), 400, "run_at");
  ok(await act("approve", { run_at: new Date(Date.now() + 3600000).toISOString() }));
  fails(await act("approve", { run_at: new Date(Date.now() + 3600000).toISOString() }), 409, "state");
  fails(await act("submit"), 409, "state"); // planlandi → onay_bekliyor yalnız düzenlemeyle
  assert.equal(ok(await act("cancel")).body.job.state, "iptal");
  assert.equal(s.row(id).idem_key, null);
  fails(await act("cancel"), 409, "state");
  fails(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "x" } }), 409, "state");
  // IG: görselsiz iş oluşur ama onaylanamaz
  const ig = await s.job(u, "instagram", { approve: false, media_url: null });
  ok(await s.call("POST", `/publish/jobs/${ig}/submit`, { token: u.token }));
  fails(await s.call("POST", `/publish/jobs/${ig}/approve`, { token: u.token, body: { run_at: isoAgo(0) } }), 400, "media_url");
});

test("onaydan sonra metin değişti → onay_bekliyor; onaysız metin kiralanmaz, yeni onayla yeni metin gider", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  const id = await s.job(u, "linkedin", { body: "eski metin" });
  const r = ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "yeni metin" } }));
  assert.equal(r.body.job.state, "onay_bekliyor");
  const j = s.row(id);
  assert.deepEqual([j.approved_at, j.approved_hash, j.approved_by, j.idem_key], [null, null, null, null]);
  assert.deepEqual(s.lastEvent(id), { from_state: "planlandi", to_state: "onay_bekliyor", note: "edited", actor: u.id });
  const f = fakeProvider(() => LI_OK());
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(f.calls.length, 0);
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token }));
  assert.equal((await s.tick(f)).done[0].to, "yayinlandi");
  assert.equal(JSON.parse(f.calls[0].body).commentary, "yeni metin");
  fails(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "x" } }), 409, "state");
});

test("aynı idem_key (hesap + metin + saat) ikinci onayda 409 duplicate; iptal anahtarı bırakır", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  const runAt = new Date(Math.floor(Date.now() / 1000) * 1000 + 86400000).toISOString();
  const a = await s.job(u, "linkedin", { body: "Aynı metin", run_at: runAt });
  const b = await s.job(u, "linkedin", { body: "Aynı metin", approve: false });
  ok(await s.call("POST", `/publish/jobs/${b}/submit`, { token: u.token }));
  fails(await s.call("POST", `/publish/jobs/${b}/approve`, { token: u.token, body: { run_at: runAt } }), 409, "duplicate");
  assert.equal(s.row(b).state, "onay_bekliyor");
  ok(await s.call("POST", `/publish/jobs/${a}/cancel`, { token: u.token }));
  ok(await s.call("POST", `/publish/jobs/${b}/approve`, { token: u.token, body: { run_at: runAt } }));
  assert.equal(s.row(b).state, "planlandi");
});

// ---- kira (kapılar 4-6) ----

test("kira seçmez: yazma kapsamı yok, onaysız, approved_hash ≠ body_hash, site ya da platform listede değil", async () => {
  const s = setup();
  const u1 = s.user("1@x.co"), u2 = s.user("2@x.co"), u3 = s.user("3@x.co"), u4 = s.user("4@x.co"), u5 = s.user("5@x.co");
  await s.connect(u1, "linkedin", "l1");
  await s.connect(u2, "linkedin", "l2");
  await s.connect(u3, "linkedin", "l3");
  await s.connect(u4, "instagram", "i4");
  await s.connect(u5, "linkedin", "l5");
  const j1 = await s.job(u1, "linkedin");
  // Onaydan sonra kapsam geri alınmış (onay artık kapsamsız token'ı reconnect_required ile reddeder; kira kapısı yine durur)
  s.db.prepare("UPDATE oauth_tokens SET scope = 'r_basicprofile' WHERE user_id = ?").run(u1.id);
  const j2 = await s.job(u2, "linkedin", { approve: false });
  ok(await s.call("POST", `/publish/jobs/${j2}/submit`, { token: u2.token }));
  const j3 = await s.job(u3, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET body_hash = 'baska' WHERE id = ?").run(j3);
  const j4 = await s.job(u4, "instagram");
  const j5 = await s.job(u5, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET site = 'saascorner.co' WHERE id = ?").run(j5);
  const f = fakeProvider(() => LI_OK());
  const r = await s.tick(f, {}, { ...s.env, PUBLISH_PLATFORMS: "linkedin" });
  assert.equal(r.leased, 0);
  assert.equal(f.calls.length, 0);
  for (const id of [j1, j3, j4, j5]) assert.equal(s.row(id).state, "planlandi");
  // Kapsam virgüllü de okunur; platform listesine instagram eklenince IG işi de gelir
  s.db.prepare("UPDATE oauth_tokens SET scope = 'r_basicprofile,w_member_social' WHERE user_id = ?").run(u1.id);
  const f2 = fakeProvider(url => (url.startsWith(LI) ? LI_OK() : IG_OK().shift()));
  const g = fakeProvider([...IG_OK()]);
  const r2 = await s.tick((url, init) => (url.startsWith(LI) ? f2(url, init) : g(url, init)));
  assert.deepEqual(r2.done.map(d => [d.id, d.to]).sort(), [[j1, "yayinlandi"], [j4, "yayinlandi"]].sort());
  assert.equal(s.row(j2).state, "onay_bekliyor");
  assert.equal(s.row(j3).state, "planlandi");
  assert.equal(s.row(j5).state, "planlandi");
});

test("aynı hesapta iki iş → turda 1 (önce erken saatli); hesapta yayinlaniyor varken yenisi yok", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  const late = await s.job(u, "linkedin", { run_at: isoAgo(60) });
  const early = await s.job(u, "linkedin", { run_at: isoAgo(120) });
  const f = fakeProvider(() => LI_OK());
  const r1 = await s.tick(f);
  assert.deepEqual([r1.leased, r1.done[0].id], [1, early]);
  assert.equal(s.row(late).state, "planlandi");
  const r2 = await s.tick(f);
  assert.deepEqual([r2.leased, r2.done[0].id], [1, late]);
  // Hesapta kirası süren iş varken yenisi kiralanmaz
  const third = await s.job(u, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET state = 'yayinlaniyor', lease_until = datetime('now', '+3 minutes') WHERE id = ?").run(late);
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(s.row(third).state, "planlandi");
});

test("iki eşzamanlı tur: her iş bir kez kiralanır ve bir kez gönderilir", async () => {
  const s = setup();
  const ids = [];
  for (const e of ["a", "b", "c"]) {
    const u = s.user(`${e}@x.co`);
    await s.connect(u, "linkedin", `ext-${e}`);
    ids.push(await s.job(u, "linkedin"));
  }
  const f = fakeProvider(() => LI_OK());
  const [r1, r2] = await Promise.all([s.tick(f), s.tick(f)]);
  assert.equal(r1.leased + r2.leased, 3);
  assert.equal(f.calls.length, 3);
  for (const id of ids) {
    assert.equal(s.row(id).state, "yayinlandi");
    assert.equal(s.events(id).filter(e => e.to_state === "yayinlandi").length, 1);
  }
});

test("hazırlık: kira süresi doldu → kontrol, 24 sa bayat → basarisiz, hesap başka kimlikle bağlandı → onay_bekliyor (istek yok)", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co"), c = s.user("c@x.co");
  await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb");
  const accC = await s.connect(c, "linkedin", "cc");
  const lease = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET state = 'yayinlaniyor', lease_until = datetime('now', '-1 minute') WHERE id = ?").run(lease);
  const stale = await s.job(b, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-25 hours') WHERE id = ?").run(stale);
  const moved = await s.job(c, "linkedin");
  s.db.prepare("UPDATE social_accounts SET external_id = 'cc-yeni' WHERE id = ?").run(accC);
  const f = fakeProvider(() => LI_OK());
  const r = await s.tick(f);
  assert.equal(r.leased, 0);
  assert.equal(f.calls.length, 0);
  assert.deepEqual([s.row(lease).state, s.row(lease).last_error, s.row(lease).lease_until], ["kontrol", "lease_expired", null]);
  assert.deepEqual(s.lastEvent(lease), { from_state: "yayinlaniyor", to_state: "kontrol", note: "lease_expired", actor: null });
  assert.deepEqual([s.row(stale).state, s.row(stale).last_error], ["basarisiz", "stale"]);
  assert.equal(s.lastEvent(stale).note, "stale");
  const m = s.row(moved);
  assert.deepEqual([m.state, m.approved_hash, m.idem_key, m.last_error], ["onay_bekliyor", null, null, "account_changed"]);
  // kontrol: kullanıcı "yayınlandı" işaretler ya da yeniden dener; yeni onay yeni hesap kimliğini yazar
  assert.equal(ok(await s.call("POST", `/publish/jobs/${lease}/done`, { token: a.token })).body.job.state, "yayinlandi");
  fails(await s.call("POST", `/publish/jobs/${lease}/done`, { token: a.token }), 409, "state");
  ok(await s.call("POST", `/publish/jobs/${stale}/retry`, { token: b.token }));
  ok(await s.call("POST", `/publish/jobs/${moved}/approve`, { token: c.token }));
  const r2 = await s.tick(f);
  assert.equal(r2.leased, 2);
  assert.ok(f.calls.some(x => JSON.parse(x.body).author === "urn:li:person:cc-yeni"));
});

test("art arda 3 başarısızlık: önce onaylanmış iş kiralanmaz, taze onay açar; bayat sayılmaz", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  const acc = await s.connect(u, "linkedin", "abc");
  const fail = (note, ago = "-1 hours", state = "basarisiz") => s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform,
    body, body_hash, state, last_error, updated_at) VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', ?, ?, datetime('now', ?))`).run(u.id, SITE, acc, state, note, ago);
  fail("li_forbidden", "-3 hours");
  fail("li_400", "-2 hours");
  fail("stale", "-90 minutes");
  const id = await s.job(u, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-4 hours') WHERE id = ?").run(id);
  const f = fakeProvider(() => LI_OK());
  assert.equal((await s.tick(f)).leased, 1, "bayat hata kesiciye sayılmaz");
  const id2 = await s.job(u, "linkedin");
  fail("reconnect", "-1 hours");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-4 hours') WHERE id = ?").run(id2);
  // son 3 sonuç: reconnect (basarisiz), yayinlandi (id), li_400 → kesici kapalı
  assert.equal((await s.tick(f)).leased, 1);
  const id3 = await s.job(u, "linkedin");
  // Önceki başarılar daha eski olsun: son 3 sonuç aşağıdaki 3 hata
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-10 minutes') WHERE state = 'yayinlandi'").run();
  fail("li_500", "-1 minutes");
  fail("li_forbidden", "-1 minutes");
  fail("li_400", "-1 minutes");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-2 hours') WHERE id = ?").run(id3);
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(s.row(id3).state, "planlandi");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now') WHERE id = ?").run(id3);
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(f.calls.length, 3);
});

// ---- sağlayıcı sonuçları ----

test("LinkedIn 201 → yayinlandi + remote_id; tek istek, kaçışlı metin, sayaçlar, token log'a/olaya yazılmaz", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc123");
  const id = await s.job(u, "linkedin", { body: "Merhaba @ad (test) #etiket" });
  const f = fakeProvider([LI_OK()]);
  const logs = [];
  const r = await s.tick(f, { log: l => logs.push(l) });
  assert.deepEqual(r, { leased: 1, done: [{ id, to: "yayinlandi", code: null }], released: 0, sub: 1, d1: IDLE_D1 + 13 });
  const j = s.row(id);
  assert.deepEqual([j.state, j.remote_id, j.lease_until, j.attempts, j.next_try_at], ["yayinlandi", "urn:li:share:7001", null, 0, null]);
  assert.equal(f.calls.length, 1);
  const c = f.calls[0];
  assert.equal(c.url, `${LI}/rest/posts`);
  assert.equal(c.method, "POST");
  assert.equal(c.headers.authorization, `Bearer tok-linkedin-${u.id}`);
  assert.match(c.headers["linkedin-version"], /^\d{6}$/);
  const b = JSON.parse(c.body);
  assert.equal(b.author, "urn:li:person:abc123");
  assert.equal(b.commentary, "Merhaba \\@ad \\(test\\) \\#etiket");
  assert.equal(b.lifecycleState, "PUBLISHED");
  assert.deepEqual(s.lastEvent(id), { from_state: "yayinlaniyor", to_state: "yayinlandi", note: null, actor: null });
  assert.equal(logs.length, 1);
  const log = JSON.parse(logs[0]);
  assert.deepEqual({ ...log, ms: 0 }, { ev: "publish", job: id, platform: "linkedin", from: "yayinlaniyor", to: "yayinlandi", ms: 0, code: null });
  const dump = JSON.stringify([s.db.prepare("SELECT * FROM publish_jobs").all(), s.db.prepare("SELECT * FROM publish_events").all(), logs]);
  assert.equal(dump.includes("tok-linkedin"), false);
  const f2 = fakeProvider([]);
  assert.equal((await s.tick(f2)).leased, 0);
  assert.equal(f2.calls.length, 0);
});

test("IG: konteyner IN_PROGRESS → planlandi (60 sn, deneme değil); sonraki tur aynı konteynerle yayınlar", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "instagram", { body: "Yeni ürün #yeni" });
  const f1 = fakeProvider([IG_LIMIT(), { body: { id: "C77" } }, { body: { status_code: "IN_PROGRESS" } }, { body: { status_code: "IN_PROGRESS" } }]);
  const r1 = await s.tick(f1);
  assert.deepEqual(r1.done, [{ id, to: "planlandi", code: "ig_in_progress" }]);
  assert.equal(r1.d1, IDLE_D1 + 14);
  assert.deepEqual([s.row(id).container_id, s.row(id).attempts], ["C77", 0]);
  near(s.inSec(id), 60);
  assert.equal(f1.calls[0].url.startsWith(`${IG_API}/1789/content_publishing_limit?`), true);
  assert.deepEqual([f1.calls[1].url, f1.calls[1].method], [`${IG_API}/1789/media`, "POST"]);
  const form = new URLSearchParams(f1.calls[1].body);
  assert.deepEqual([form.get("image_url"), form.get("caption")], ["https://cdn.example.com/a.jpg", "Yeni ürün #yeni"]);
  assert.equal(new URL(f1.calls[2].url).searchParams.get("fields"), "status_code", "görsel yoklaması 0026 öncesiyle aynı");
  assert.equal((await s.tick(fakeProvider([]))).leased, 0, "bekleme dolmadan kiralanmaz");
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(id);
  const f2 = fakeProvider([IG_LIMIT(), { body: { status_code: "FINISHED" } }, { body: { id: "M9" } }]);
  const r2 = await s.tick(f2);
  assert.deepEqual(r2.done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(f2.calls.some(c => c.url.endsWith("/media")), false);
  assert.equal(f2.calls[2].url, `${IG_API}/1789/media_publish`);
  assert.equal(new URLSearchParams(f2.calls[2].body).get("creation_id"), "C77");
  assert.deepEqual([s.row(id).state, s.row(id).remote_id], ["yayinlandi", "M9"]);
});

// ---- video (Instagram Reels): publish_jobs.media_type (0026) ----

const sha = s => createHash("sha256").update(s).digest("hex");

test("video: media_type açık ya da uzantıdan; geçersiz değer ve LinkedIn .mp4 dışı video 400; görsel özeti değişmez", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  await s.connect(u, "linkedin", "aa");
  const mk = body => s.call("POST", "/publish/jobs", { token: u.token, body });
  // açık media_type
  const v1 = ok(await mk({ rid: "v1", platform: "instagram", body: "Reel", media_url: "https://cdn.example.com/klip", media_type: "video" })).body.job;
  assert.equal(v1.media_type, "video");
  assert.equal(s.row(v1.id).body_hash, sha("instagram\nReel\nhttps://cdn.example.com/klip\nvideo"));
  // uzantıdan çıkarım (büyük/küçük harf, sorgu dizesi yok sayılır)
  for (const [rid, url, want] of [["v2", "https://cdn.example.com/a/klip.MP4?x=1", "video"], ["v3", "https://cdn.example.com/k.mov", "video"],
    ["v4", "https://cdn.example.com/k.m4v", "video"], ["v5", "https://cdn.example.com/a.jpg", "image"], ["v6", "https://cdn.example.com/mp4?f=.mp4", "image"]]) {
    const j = ok(await mk({ rid, platform: "instagram", body: "Gövde", media_url: url })).body.job;
    assert.equal(j.media_type, want, url);
    assert.equal(s.row(j.id).media_type, want, url);
  }
  // açık değer uzantıyı ezer
  assert.equal(ok(await mk({ rid: "v7", platform: "instagram", body: "Gövde", media_url: "https://cdn.example.com/k.mp4", media_type: "image" })).body.job.media_type, "image");
  // görsel işin özeti 0026 öncesiyle aynı biçimde (onaylar düşmez)
  const img = ok(await mk({ rid: "i1", platform: "instagram", body: "Görsel", media_url: "https://cdn.example.com/a.jpg" })).body.job;
  assert.equal(s.row(img.id).body_hash, sha("instagram\nGörsel\nhttps://cdn.example.com/a.jpg"));
  const vid = ok(await mk({ rid: "i2", platform: "instagram", body: "Görsel", media_url: "https://cdn.example.com/a.jpg", media_type: "video" })).body.job;
  assert.notEqual(s.row(vid.id).body_hash, s.row(img.id).body_hash);
  // geçersiz media_type
  for (const [rid, t] of [["b1", "gif"], ["b2", 5], ["b3", "VIDEO"], ["b4", ""]]) {
    fails(await mk({ rid, platform: "instagram", body: "x", media_url: "https://cdn.example.com/a.jpg", media_type: t }), 400, "media_type");
  }
  // LinkedIn: biçimsiz video eskisi gibi ret (video yalnız format: "video" ile), medyasız video image olur; PDF biçimsiz ret
  fails(await mk({ rid: "l1", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/v.mp4", media_type: "video" }), 400, "media_type");
  assert.equal(ok(await mk({ rid: "l2", platform: "linkedin", body: "x", media_type: "video" })).body.job.media_type, "image");
  fails(await mk({ rid: "l3", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/v.mp4" }), 400, "media_type");
  const l1 = ok(await mk({ rid: "l8", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/v.mp4", platform_opts: { format: "video" } })).body.job;
  assert.equal(l1.media_type, "video");
  fails(await mk({ rid: "l5", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/v.mov" }), 400, "media_type");
  fails(await mk({ rid: "l6", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/v.webm", media_type: "video" }), 400, "media_type");
  fails(await mk({ rid: "l7", platform: "linkedin", body: "x", media_url: "https://cdn.example.com/belge.pdf" }), 400, "media_type");
  const li = ok(await mk({ rid: "l4", platform: "linkedin", body: "Metin" })).body.job;
  assert.equal(li.media_type, "image");
  assert.equal(s.row(li.id).body_hash, sha("linkedin\nMetin\n"));
  // medya yoksa her zaman image (IG'de onay media_url ister)
  assert.equal(ok(await mk({ rid: "n1", platform: "instagram", body: "x", media_type: "image" })).body.job.media_type, "image");
  // liste ve tekil görünüm media_type döner
  const list = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.jobs;
  assert.equal(list.find(j => j.id === v1.id).media_type, "video");
  assert.equal(list.find(j => j.id === li.id).media_type, "image");
  assert.equal(ok(await s.call("GET", `/publish/jobs/${v1.id}`, { token: u.token })).body.job.media_type, "video");
});

test("video: PUT media_type açık, medya değişince yeniden çıkarım, ikisi yoksa eski değer; LinkedIn .mp4 dışı video 400", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  await s.connect(u, "linkedin", "aa");
  const id = await s.job(u, "instagram", { approve: false, body: "Reel" });
  const put = body => s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body });
  assert.equal(s.row(id).media_type, "image");
  const h0 = s.row(id).body_hash;
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/klip.mov" })).body.job.media_type, "video");
  assert.equal(s.row(id).body_hash, sha("instagram\nReel\nhttps://cdn.example.com/klip.mov\nvideo"));
  assert.equal(ok(await put({ body: "Reel 2" })).body.job.media_type, "video", "medya değişmedi: eski değer");
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/klip.mov" })).body.job.media_type, "video", "aynı medya: eski değer");
  assert.equal(ok(await put({ media_type: "image" })).body.job.media_type, "image");
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/klip.mov" })).body.job.media_type, "image", "aynı medya, açık image korunur");
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/b.png" })).body.job.media_type, "image");
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/c.m4v", body: "Reel" })).body.job.media_type, "video");
  assert.equal(ok(await put({ media_url: "https://cdn.example.com/a.jpg" })).body.job.media_type, "image");
  assert.equal(s.row(id).body_hash, h0, "görsele dönünce özet eskisiyle aynı");
  assert.equal(ok(await put({ media_url: null, media_type: "video" })).body.job.media_type, "image", "medya yoksa image");
  fails(await put({ media_type: "reel" }), 400, "media_type");
  const li = await s.job(u, "linkedin", { approve: false });
  fails(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { media_url: "https://cdn.example.com/v.mov" } }), 400, "media_type");
  fails(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { media_url: "https://cdn.example.com/v.mp4" } }), 400, "media_type"); // biçimsiz video
  assert.equal(ok(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { media_url: "https://cdn.example.com/v.mp4", platform_opts: { format: "video" } } })).body.job.media_type, "video");
  assert.equal(ok(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { media_url: "https://cdn.example.com/b.png", platform_opts: { format: "text" } } })).body.job.media_type, "image");
  assert.equal(ok(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { media_url: "https://cdn.example.com/a.jpg" } })).body.job.media_type, "image");
  assert.equal(ok(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { body: "Yeni" } })).body.job.media_type, "image");
});

test("IG video: REELS konteyneri (video_url, share_to_feed), IN_PROGRESS → planlandi; FINISHED → media_publish", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "instagram", { body: "Reel #yeni", media_url: "https://cdn.example.com/klip.mp4" });
  assert.equal(s.row(id).media_type, "video");
  const f1 = fakeProvider([IG_LIMIT(), { body: { id: "C88" } }, { body: { status_code: "IN_PROGRESS", status: "In Progress: işleniyor" } },
    { body: { status_code: "IN_PROGRESS" } }]);
  const r1 = await s.tick(f1);
  assert.deepEqual(r1.done, [{ id, to: "planlandi", code: "ig_in_progress" }]);
  assert.equal(r1.d1, IDLE_D1 + 14, "video iş başına D1 ifadesi görselle aynı");
  assert.equal(f1.calls.length, 4);
  assert.deepEqual([s.row(id).container_id, s.row(id).attempts, s.row(id).last_error], ["C88", 0, "ig_in_progress"]);
  near(s.inSec(id), 60);
  assert.deepEqual([f1.calls[1].url, f1.calls[1].method], [`${IG_API}/1789/media`, "POST"]);
  const form = new URLSearchParams(f1.calls[1].body);
  assert.deepEqual([form.get("media_type"), form.get("video_url"), form.get("caption"), form.get("share_to_feed"), form.get("image_url")],
    ["REELS", "https://cdn.example.com/klip.mp4", "Reel #yeni", "true", null]);
  const st = new URL(f1.calls[2].url);
  assert.equal(st.pathname, "/v23.0/C88");
  assert.equal(st.searchParams.get("fields"), "status_code,status");
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(id);
  const f2 = fakeProvider([IG_LIMIT(), { body: { status_code: "FINISHED" } }, { body: { id: "M10" } }]);
  const r2 = await s.tick(f2);
  assert.deepEqual(r2.done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(f2.calls.some(c => c.url.endsWith("/media")), false, "konteyner yeniden açılmaz");
  assert.equal(f2.calls[2].url, `${IG_API}/1789/media_publish`);
  assert.equal(new URLSearchParams(f2.calls[2].body).get("creation_id"), "C88");
  assert.deepEqual([s.row(id).state, s.row(id).remote_id], ["yayinlandi", "M10"]);
  const dump = JSON.stringify([s.db.prepare("SELECT * FROM publish_jobs").all(), s.db.prepare("SELECT * FROM publish_events").all()]);
  assert.equal(dump.includes("işleniyor"), false, "status metni yazılmaz");
});

test("IG video sağlayıcı: ilk yoklamadan önce de beklenir, ERROR/EXPIRED basarisiz; COST değişmez", async () => {
  assert.deepEqual(COST, { linkedin: 9, instagram: 6, tiktok: 7, youtube: 4 });
  const base = { account_external_id: "1789", body: "Reel", media_url: "https://cdn.example.com/klip.mp4", container_id: "C1" };
  const run = async (media_type, statuses) => {
    const f = fakeProvider([IG_LIMIT(), ...statuses.map(x => ({ body: { status_code: x } }))]);
    const t0 = performance.now();
    const out = await instagram({ job: { ...base, media_type }, token: "t", f, pollWait: 40 });
    return { out, ms: performance.now() - t0, calls: f.calls.length };
  };
  const v = await run("video", ["IN_PROGRESS", "IN_PROGRESS"]);
  assert.deepEqual(v.out, { to: "planlandi", after: 60, code: "ig_in_progress", attempt: false });
  assert.equal(v.calls, 3);
  assert.ok(v.ms >= 75, `video iki bekleme: ${v.ms}`);
  // görsel tek bekleme (40 ms) ile iki bekleme (≥ 80 ms) ayrımı duvar saatiyle; yük anında zamanlayıcı gecikirse en çok
  // 3 yeniden ölçüm (her koşu yeni sahte sağlayıcı kurar; iki bekleme gerilemesi her koşuda ≥ 80 ms kalır) (test-sure.mjs)
  const i = await butce(() => run("image", ["IN_PROGRESS", "IN_PROGRESS"]), { turlar: 1, kosul: s => s.ms < 75 });
  assert.deepEqual(i.out, v.out);
  assert.ok(i.ms < 75, `görsel tek bekleme: ${i.ms}`);
  for (const x of ["ERROR", "EXPIRED"]) {
    assert.deepEqual((await run("video", [x])).out, { to: "basarisiz", code: `ig_container_${x.toLowerCase()}` });
  }
  // Video ERROR: status metninden yalnız sayısal kod; metin yazılmaz. Görselde status istenmez, kod eklenmez.
  const ig = async (media_type, body) => instagram({ job: { ...base, media_type }, token: "t", f: fakeProvider([IG_LIMIT(), { body }]), pollWait: 0 });
  assert.deepEqual(await ig("video", { status_code: "ERROR", status: "Error: Media upload has failed with error code 2207026" }),
    { to: "basarisiz", code: "ig_container_error:2207026" });
  assert.deepEqual(await ig("video", { status_code: "ERROR", status: "Error: bilinmiyor" }), { to: "basarisiz", code: "ig_container_error" });
  assert.deepEqual(await ig("video", { status_code: "EXPIRED", status: "Expired 2207026" }), { to: "basarisiz", code: "ig_container_expired" });
  assert.deepEqual(await ig("image", { status_code: "ERROR", status: "Error 2207026" }), { to: "basarisiz", code: "ig_container_error" });
});

test("IG yeniden deneme: ölü konteyner (ERROR/EXPIRED/stale) atılır, yeni /media açılır; kontrol'de konteyner kalır", async () => {
  for (const [first, code] of [[{ status_code: "ERROR", status: "Error 2207026" }, "ig_container_error:2207026"], [{ status_code: "EXPIRED" }, "ig_container_expired"], [null, "stale"]]) {
    const s = setup();
    const u = s.user("a@x.co");
    await s.connect(u, "instagram", "1789");
    const id = await s.job(u, "instagram", { body: "Reel", media_url: "https://cdn.example.com/klip.mp4" });
    if (first) {
      const f1 = fakeProvider([IG_LIMIT(), { body: { id: "C1" } }, { body: first }]);
      assert.deepEqual((await s.tick(f1)).done, [{ id, to: "basarisiz", code }]);
    } else {
      // IN_PROGRESS döngüsünden 24 sa sonra bayatlayan iş
      assert.deepEqual((await s.tick(fakeProvider([IG_LIMIT(), { body: { id: "C1" } }, { body: { status_code: "IN_PROGRESS" } }, { body: { status_code: "IN_PROGRESS" } }]))).done,
        [{ id, to: "planlandi", code: "ig_in_progress" }]);
      s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-25 hours') WHERE id = ?").run(id);
      assert.equal((await s.tick(fakeProvider([]))).leased, 0);
    }
    assert.deepEqual([s.row(id).state, s.row(id).last_error, s.row(id).container_id], ["basarisiz", code, "C1"]);
    ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
    assert.equal(s.row(id).container_id, null, code);
    const g = fakeProvider([IG_LIMIT(), { body: { id: "C2" } }, { body: { status_code: "FINISHED" } }, { body: { id: "M2" } }]);
    assert.deepEqual((await s.tick(g)).done, [{ id, to: "yayinlandi", code: null }]);
    assert.deepEqual([g.calls[1].url, g.calls[1].method], [`${IG_API}/1789/media`, "POST"]);
    assert.equal(new URLSearchParams(g.calls[3].body).get("creation_id"), "C2");
  }
  // Başka basarisiz nedeni (ör. 400 yayın reddi) konteyneri atmaz
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "instagram");
  assert.deepEqual((await s.tick(fakeProvider([...IG_OK().slice(0, 3), { status: 400, body: { error: { code: 100 } } }]))).done, [{ id, to: "basarisiz", code: "ig_400" }]);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).container_id, "C1");
});

test("429 Retry-After: deneme sayılmaz, bekleme başlıktan; IG yayın sınırı dolu → 1 sa", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  await s.connect(a, "linkedin", "aa");
  await s.connect(b, "instagram", "1789");
  const li = await s.job(a, "linkedin");
  const ig = await s.job(b, "instagram");
  const f = fakeProvider(url => (url.startsWith(LI) ? { status: 429, headers: { "retry-after": "120" } } : IG_LIMIT(50)));
  const r = await s.tick(f);
  assert.deepEqual(r.done.map(d => [d.id, d.to, d.code]).sort(), [[li, "planlandi", "li_429"], [ig, "planlandi", "ig_quota"]].sort());
  assert.equal(f.calls.length, 2);
  assert.deepEqual([s.row(li).attempts, s.row(ig).attempts], [0, 0]);
  near(s.inSec(li), 120);
  near(s.inSec(ig), 3600);
  // Retry-After yoksa üstel bekleme (deneme sayılmadan)
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(li);
  await s.tick(fakeProvider([{ status: 429 }]), {}, { ...s.env, PUBLISH_PLATFORMS: "linkedin" });
  assert.equal(s.row(li).attempts, 0);
  near(s.inSec(li), backoff(0, li));
});

test("IG 401 → tek yenileme (CAS ile yazılır) → başarı; ikinci 401 → basarisiz", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789", { token: "eski-ig" });
  const id = await s.job(u, "instagram");
  const f = fakeProvider(url => {
    if (url.includes("/refresh_access_token?")) return { body: { access_token: "yeni-ig", expires_in: 5184000 } };
    if (url.includes("/content_publishing_limit?")) return url.includes("access_token=eski-ig") ? { status: 401, body: { error: { code: 190, message: "x" } } } : IG_LIMIT();
    if (url.endsWith("/media")) return { body: { id: "C5" } };
    if (url.endsWith("/media_publish")) return { body: { id: "M5" } };
    return { body: { status_code: "FINISHED" } };
  });
  const r = await s.tick(f);
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(r.sub, 6);
  assert.equal(f.calls.filter(c => c.url.includes("refresh_access_token")).length, 1);
  assert.equal(f.calls[1].url, "https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=eski-ig");
  assert.equal(new URLSearchParams(f.calls.at(-1).body).get("access_token"), "yeni-ig");
  const t = s.db.prepare("SELECT access_token, expires_at > datetime('now', '+59 days') AS fresh FROM oauth_tokens WHERE user_id = ?").get(u.id);
  assert.equal(await decrypt(s.env, t.access_token), "yeni-ig");
  assert.equal(t.fresh, 1);

  // Yenilemeden sonra yine 401: ikinci yenileme yok, basarisiz
  const s2 = setup();
  const u2 = s2.user("b@x.co");
  await s2.connect(u2, "instagram", "1790");
  const id2 = await s2.job(u2, "instagram");
  const g = fakeProvider(url => (url.includes("/refresh_access_token?") ? { body: { access_token: "yeni", expires_in: 100 } } : { status: 401, body: {} }));
  assert.deepEqual((await s2.tick(g)).done, [{ id: id2, to: "basarisiz", code: "reconnect" }]);
  assert.equal(g.calls.length, 3);
  assert.equal(g.calls.filter(c => c.url.includes("refresh_access_token")).length, 1);
});

test("IG token 7 günden az kaldıysa yayından önce yenilenir", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789", { token: "eski-ig", expires: "+2 days" });
  const id = await s.job(u, "instagram");
  const f = fakeProvider([{ body: { access_token: "yeni-ig", expires_in: 5184000 } }, ...IG_OK()]);
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.match(f.calls[0].url, /refresh_access_token/);
  assert.match(f.calls[1].url, /access_token=yeni-ig/);
  assert.equal(f.calls.length, 5);
});

test("LinkedIn 401 → basarisiz, yenileme çağrısı yok; süresi dolmuş token → istek yok", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb", { expires: "-1 hours" });
  const ja = await s.job(a, "linkedin");
  const jb = await s.job(b, "linkedin");
  const f = fakeProvider([{ status: 401, body: { message: "x" } }]);
  const r = await s.tick(f);
  assert.deepEqual(r.done.map(d => [d.id, d.to, d.code]).sort(), [[ja, "basarisiz", "reconnect"], [jb, "basarisiz", "reconnect"]].sort());
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, `${LI}/rest/posts`);
});

test("403 → basarisiz, tekrar yok; IG izin hatası (code 10) → basarisiz", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  await s.connect(a, "linkedin", "aa");
  await s.connect(b, "instagram", "1789");
  const li = await s.job(a, "linkedin");
  const ig = await s.job(b, "instagram");
  const f = fakeProvider(url => (url.startsWith(LI) ? { status: 403, body: {} } : url.endsWith("/media") ? { status: 400, body: { error: { code: 10 } } } : IG_LIMIT()));
  const r = await s.tick(f);
  assert.deepEqual(r.done.map(d => [d.id, d.to, d.code]).sort(), [[li, "basarisiz", "li_forbidden"], [ig, "basarisiz", "ig_forbidden"]].sort());
  const n = f.calls.length;
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(f.calls.length, n);
});

test("yazmada 5xx / zaman aşımı / fetch istisnası → kontrol, ikinci çağrı yok", async () => {
  for (const [resp, code] of [[{ status: 503 }, "li_503"], [{ throw: "timeout" }, "li_network"], [{ throw: "network" }, "li_network"]]) {
    const s = setup();
    const u = s.user("a@x.co");
    await s.connect(u, "linkedin", "aa");
    const id = await s.job(u, "linkedin");
    const f = fakeProvider([resp]);
    assert.deepEqual((await s.tick(f)).done, [{ id, to: "kontrol", code }]);
    assert.equal(f.calls.length, 1);
    assert.equal((await s.tick(f)).leased, 0);
    assert.equal(f.calls.length, 1);
    assert.equal(s.row(id).attempts, 0);
  }
  for (const [resp, code] of [[{ status: 500, body: {} }, "ig_500"], [{ throw: "timeout" }, "ig_network"]]) {
    const s = setup();
    const u = s.user("a@x.co");
    await s.connect(u, "instagram", "1789");
    const id = await s.job(u, "instagram");
    const f = fakeProvider([...IG_OK().slice(0, 3), resp]);
    assert.deepEqual((await s.tick(f)).done, [{ id, to: "kontrol", code }]);
    assert.equal(f.calls.filter(c => c.url.endsWith("/media_publish")).length, 1);
    assert.equal((await s.tick(fakeProvider([]))).leased, 0);
    // Kullanıcı yeniden denerse konteyner yeniden kullanılır (yeni /media yok)
    ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
    const g = fakeProvider([IG_LIMIT(), { body: { status_code: "FINISHED" } }, { body: { id: "M2" } }]);
    assert.deepEqual((await s.tick(g)).done, [{ id, to: "yayinlandi", code: null }]);
  }
});

test("üstel bekleme: değerler, hazırlık 5xx deneme sayar, 5. denemede basarisiz", async () => {
  assert.equal(backoff(0, 0), 60);
  assert.equal(backoff(1, 0), 120);
  assert.equal(backoff(5, 0), 1920);
  assert.equal(backoff(9, 0), 21600);
  assert.equal(backoff(30, 0), 21600);
  assert.equal(backoff(0, 1), 97);
  assert.equal(backoff(2, 2), 254);
  for (let id = 0; id < 200; id++) assert.ok(backoff(0, id) >= 60 && backoff(0, id) < 120);
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "instagram");
  assert.deepEqual((await s.tick(fakeProvider([{ status: 502, body: {} }]))).done, [{ id, to: "planlandi", code: "ig_502" }]);
  assert.equal(s.row(id).attempts, 1);
  near(s.inSec(id), backoff(0, id));
  s.db.prepare("UPDATE publish_jobs SET attempts = ?, next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(MAX_ATTEMPTS - 1, id);
  assert.deepEqual((await s.tick(fakeProvider([{ throw: "network" }]))).done, [{ id, to: "basarisiz", code: "max_attempts:ig_network" }]);
});

// ---- bütçe ve süre ----

test("bütçe: LIMIT alt istek ve D1'den hesaplanır (sub 18 → 2 (LinkedIn 9), d1 21 → 1, sub 5 → kira yok)", async () => {
  const mk = async () => {
    const s = setup();
    for (const e of ["a", "b", "c"]) {
      const u = s.user(`${e}@x.co`);
      await s.connect(u, "linkedin", `ext-${e}`);
      await s.job(u, "linkedin");
    }
    return s;
  };
  let s = await mk();
  let f = fakeProvider(() => LI_OK());
  let r = await s.tick(f, { sub: 18 });
  assert.deepEqual([r.leased, r.sub, f.calls.length], [2, 2, 2]);
  assert.equal(s.db.prepare("SELECT count(*) n FROM publish_jobs WHERE state = 'planlandi'").get().n, 1);
  s = await mk();
  r = await s.tick(fakeProvider(() => LI_OK()), { d1: 21 });
  assert.equal(r.leased, 1);
  assert.ok(r.d1 <= 21);
  s = await mk();
  f = fakeProvider(() => LI_OK());
  r = await s.tick(f, { sub: 5 });
  assert.deepEqual(r, { leased: 0, done: [], released: 0, sub: 0, d1: IDLE_D1 + 9 });
  assert.equal(f.calls.length, 0);
  // Varsayılan bütçede en kötü durum 50'yi aşmaz: 6 IG işi
  s = setup({ PUBLISH_PER_RUN: "6", PUBLISH_PLATFORMS: "instagram" });
  for (let i = 0; i < 8; i++) {
    const u = s.user(`ig${i}@x.co`);
    await s.connect(u, "instagram", `ig${i}`, { expires: "+1 days" });
    await s.job(u, "instagram");
  }
  f = fakeProvider(url => (url.includes("refresh_access_token") ? { body: { access_token: "n", expires_in: 100 } }
    : url.includes("content_publishing_limit") ? IG_LIMIT() : url.endsWith("/media") ? { body: { id: "C" } }
      : url.endsWith("/media_publish") ? { body: { id: "M" } } : { body: { status_code: "FINISHED" } }));
  r = await s.tick(f);
  assert.equal(r.leased, 6);
  assert.ok(r.sub <= 50 && r.d1 <= 50, JSON.stringify(r));
});

test("kirası alınıp işlenmeyen iş planlandi'ya döner: süre (deadline) ve bütçe (budget)", async () => {
  const mk = async (extra, video = false) => {
    const s = setup(extra);
    const ids = [];
    for (const e of ["a", "b", "c"]) {
      const u = s.user(`${e}@x.co`);
      await s.connect(u, "linkedin", `ext-${e}`);
      // İlki metin (maliyet 1); sonrakiler video (maliyet COST.linkedin): tur ortası maliyet artışı bütçe ağını dener
      const media = video && ids.length ? { media_url: `https://cdn.example.com/v${ids.length}.mp4`, platform_opts: { format: "video" } } : {};
      ids.push(await s.job(u, "linkedin", { run_at: isoAgo(200 - ids.length * 60), ...media }));
    }
    return { s, ids };
  };
  let { s, ids } = await mk();
  let t = 1000;
  const f = fakeProvider(() => { t += 25000; return LI_OK(); });
  const r = await s.tick(f, { clock: () => t });
  assert.deepEqual([r.leased, r.released, r.done.map(d => d.id)], [3, 2, [ids[0]]]);
  assert.equal(r.d1, IDLE_D1 + 9 + 1 + 1 + 2 + 2);
  for (const id of ids.slice(1)) {
    assert.deepEqual([s.row(id).state, s.row(id).lease_until, s.row(id).attempts], ["planlandi", null, 0]);
    assert.deepEqual(s.lastEvent(id), { from_state: "yayinlaniyor", to_state: "planlandi", note: "deadline", actor: null });
  }
  const r2 = await s.tick(fakeProvider(() => LI_OK()));
  assert.equal(r2.done.length, 2);

  // Bütçe ağı: tur ortasında maliyet bütçeyi aşarsa kalan iş istek göndermeden bırakılır
  ({ s, ids } = await mk({ PUBLISH_PLATFORMS: "linkedin" }, true));
  const g = fakeProvider(() => { COST.linkedin = 100; return LI_OK(); });
  let r3;
  try { r3 = await s.tick(g); } finally { COST.linkedin = 9; }
  assert.deepEqual([r3.leased, r3.released, g.calls.length], [3, 2, 1]);
  assert.equal(s.lastEvent(ids[2]).note, "budget");
});

// ---- saat ----

test("Europe/Istanbul → UTC çevirisi ve run_at doğrulaması", () => {
  assert.equal(parseRunAt("2026-11-24T10:00"), "2026-11-24 07:00:00");
  assert.equal(parseRunAt("2026-11-24 10:00:30"), "2026-11-24 07:00:30");
  assert.equal(parseRunAt("2015-07-01T12:00"), "2015-07-01 09:00:00"); // eski yaz saati (+03)
  assert.equal(parseRunAt("2015-01-15T12:00"), "2015-01-15 10:00:00"); // eski kış saati (+02)
  assert.equal(parseRunAt("2026-11-24T10:00:00Z"), "2026-11-24 10:00:00");
  assert.equal(parseRunAt("2026-11-24T10:00:00.999Z"), "2026-11-24 10:00:00");
  assert.equal(parseRunAt("2026-11-24T10:00+01:00"), "2026-11-24 09:00:00");
  assert.equal(parseRunAt("2026-11-24T00:30"), "2026-11-23 21:30:00");
  for (const bad of ["2026-02-30T10:00", "2026-11-24", "2026-11-24T24:00", "2026-11-24T10:60", "yarın", 1764000000000, null, "2026-11-24T10:00+3"]) {
    assert.throws(() => parseRunAt(bad), /run_at/, String(bad));
  }
  assert.equal(toSql(Date.UTC(2026, 10, 24, 7, 0, 0)), "2026-11-24 07:00:00");
});

test("sağlayıcı yardımcıları: liEscape, retryAfter", () => {
  assert.equal(liEscape("a_b*c ~ <x> [y] {z} | \\"), "a\\_b\\*c \\~ \\<x\\> \\[y\\] \\{z\\} \\| \\\\");
  const now = Math.floor(Date.now() / 1000) * 1000;
  const ra = v => retryAfter(new Response(null, { headers: v == null ? {} : { "retry-after": v } }), now);
  assert.equal(ra("30"), 30);
  assert.equal(ra("0"), 1);
  assert.equal(ra("99999"), 21600);
  assert.equal(ra("x"), null);
  assert.equal(ra(null), null);
  assert.equal(ra(new Date(now + 90000).toUTCString()), 90);
});

// ---- index.js ----

test("scheduled: '*/5' yalnız yayın dalı (kapalıyken 0 D1), '17 * * * *' ve olaysız çağrı yalnız mevcut saatlik iş", async t => {
  t.mock.method(console, "log", () => {});
  const run = async (event, extra = {}) => {
    const c = counted(d1(freshDb()));
    await worker.scheduled(event, { DB: c.db, PUBLISH_ENABLED: "0", PUBLISH_SITES: "", PUBLISH_PLATFORMS: "", PUBLISH_PER_RUN: "3", ...extra });
    return c.n;
  };
  let n = await run({ cron: "*/5 * * * *" });
  assert.deepEqual([n.prepare, n.batch], [0, 0]);
  n = await run({ cron: "*/5 * * * *" }, ON);
  assert.ok(n.sql.some(q => /publish_jobs/.test(q)));
  assert.equal(n.sql.some(q => /submissions/.test(q)), false);
  for (const ev of [{ cron: "17 * * * *" }, undefined, {}]) {
    for (const extra of [{}, ON]) {
      n = await run(ev, extra);
      assert.match(n.sql[0], /FROM submissions WHERE emailed = 0/);
      assert.equal(n.sql.some(q => /publish_/.test(q)), false, JSON.stringify(ev));
    }
  }
});

test("index.js /publish/ rotası: bayrak kapalıyken 503 not_ready (CORS ile, D1 yok), Origin yoksa 403", async () => {
  const c = counted(d1(freshDb()));
  const env = { DB: c.db, DEV_ORIGINS: ORIGIN, ALLOWED_HOSTS: SITE, PUBLISH_ENABLED: "0", PUBLISH_SITES: "", PUBLISH_PLATFORMS: "" };
  let res = await worker.fetch(new Request("https://forms.test/publish/jobs", { headers: { origin: ORIGIN } }), env, {});
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { ok: false, error: "not_ready" });
  assert.equal(res.headers.get("access-control-allow-origin"), ORIGIN);
  res = await worker.fetch(new Request("https://forms.test/publish/jobs"), env, {});
  assert.equal(res.status, 403);
  assert.deepEqual([c.n.prepare, c.n.batch], [0, 0]);
});

test("düşük not 5: izinli ama hesap sitesi olmayan origin'in 403 origin yanıtı CORS'lu (istemci okur); izinsiz/yok origin CORS'suz", async () => {
  const c = counted(d1(freshDb()));
  const env = { DB: c.db, ALLOWED_HOSTS: `${SITE},saascorner.co,app.socialmediacorner.co`, ACCOUNTS_ENABLED: "0", ...ON };
  const get = (path, origin) => worker.fetch(new Request(`https://forms.test${path}`, { headers: origin ? { origin } : {} }), env, {});
  for (const path of ["/publish/jobs", "/auth/me", "/app/profile"]) {
    for (const o of ["https://saascorner.co", "https://app.socialmediacorner.co"]) {
      const res = await get(path, o);
      assert.deepEqual([res.status, (await res.json()).error, res.headers.get("access-control-allow-origin")], [403, "origin", o], `${path} ${o}`);
    }
    for (const o of ["https://evil.example", null]) {
      const res = await get(path, o);
      assert.deepEqual([res.status, res.headers.get("access-control-allow-origin")], [403, null], `${path} ${o}`);
    }
  }
  assert.deepEqual([c.n.prepare, c.n.batch], [0, 0]);
});

// ---- 25.11: plan kapısı (smc), yazma kapsamı onayda, OAuth yazma kapsamı yalnız kuyruk açıkken ----

test("smc kuyruk planı: demo/basic/plan yok 403 plan_required {plan:'pro'}; pro/enterprise açar; eski işler görülür, düzenlenir, iptal edilir; brandcorner değişmez", async () => {
  const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
  // 0018 yok (plan sütunu yok): planOf null, kapalı kalır
  const s0 = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}` });
  const z = s0.user("z@x.co", SMC);
  await s0.connect(z, "linkedin", "zz");
  const r0 = await s0.call("POST", "/publish/jobs", { token: z.token, origin: APP, body: { rid: "z1", platform: "linkedin", body: "x" } });
  fails(r0, 403, "plan_required");
  assert.equal(r0.body.plan, "pro");

  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}` });
  s.db.exec(read("../migrations/0018_plans.sql"));
  const as = (u, plan) => s.db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, u.id);
  const call = (u, m, p, body) => s.call(m, p, { token: u.token, origin: APP, body });
  const users = {};
  for (const plan of ["demo", "basic", "bilinmeyen", "pro", "enterprise"]) {
    users[plan] = s.user(`${plan}@x.co`, SMC);
    as(users[plan], plan);
    await s.connect(users[plan], "linkedin", `li-${plan}`);
  }
  for (const plan of ["demo", "basic", "bilinmeyen"]) {
    const u = users[plan];
    const r = await call(u, "POST", "/publish/jobs", { rid: `r-${plan}`, platform: "linkedin", body: "Merhaba" });
    fails(r, 403, "plan_required");
    assert.equal(r.body.plan, "pro");
    const l = ok(await call(u, "GET", "/publish/jobs"));
    assert.deepEqual([l.body.jobs, l.body.plan_required], [[], "pro"]);
  }
  const planned = {};
  for (const plan of ["pro", "enterprise"]) {
    const u = users[plan];
    const id = ok(await call(u, "POST", "/publish/jobs", { rid: `r-${plan}`, platform: "linkedin", body: "Merhaba" })).body.job.id;
    ok(await call(u, "POST", `/publish/jobs/${id}/submit`));
    ok(await call(u, "POST", `/publish/jobs/${id}/approve`, { run_at: isoAgo(60) }));
    assert.equal(s.row(id).state, "planlandi");
    planned[plan] = id;
    assert.equal(ok(await call(u, "GET", "/publish/jobs")).body.plan_required, null);
  }
  // pro → basic: açık işler kalır; görme, düzenleme, iptal açık; gönderme/onay/yeniden deneme 403
  const u = users.pro;
  const a = ok(await call(u, "POST", "/publish/jobs", { rid: "pro-a", platform: "linkedin", body: "Taslak" })).body.job.id;
  const b = ok(await call(u, "POST", "/publish/jobs", { rid: "pro-b", platform: "linkedin", body: "Onay bekleyen" })).body.job.id;
  ok(await call(u, "POST", `/publish/jobs/${b}/submit`));
  const c = ok(await call(u, "POST", "/publish/jobs", { rid: "pro-c", platform: "linkedin", body: "Başarısız" })).body.job.id;
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz' WHERE id = ?").run(c);
  as(u, "basic");
  assert.equal(ok(await call(u, "GET", "/publish/jobs")).body.jobs.length, 4);
  ok(await call(u, "GET", `/publish/jobs/${a}`));
  ok(await call(u, "PUT", `/publish/jobs/${a}`, { body: "Düzeltilmiş" }));
  for (const [id, act] of [[a, "submit"], [b, "approve"], [c, "retry"]]) {
    const r = await call(u, "POST", `/publish/jobs/${id}/${act}`, { run_at: isoAgo(60) });
    fails(r, 403, "plan_required");
    assert.equal(r.body.plan, "pro");
  }
  assert.deepEqual([a, b, c].map(id => s.row(id).state), ["taslak", "onay_bekliyor", "basarisiz"]);
  ok(await call(u, "POST", `/publish/jobs/${b}/cancel`));
  assert.equal(s.row(b).state, "iptal");
  // brandcorner.co'da plan kapısı yok: basic (0018 varsayılanı) kullanıcı da kuyruğu kullanır, listede plan alanı yok
  const bc = s.user("bc@x.co");
  await s.connect(bc, "linkedin", "bc1");
  const id = await s.job(bc, "linkedin");
  assert.equal(s.row(id).state, "planlandi");
  assert.equal("plan_required" in ok(await s.call("GET", "/publish/jobs", { token: bc.token })).body, false);

  // Cron: plan düşen kullanıcının planlandi işi kiralanmaz; onay_bekliyor'a döner, onay silinir, last_error plan_required.
  // enterprise (smc) ve brandcorner basic işleri yayınlanır.
  const p = planned.pro;
  assert.ok(s.row(p).approved_at && s.row(p).idem_key);
  let f = fakeProvider(() => LI_OK());
  let r = await s.tick(f);
  assert.deepEqual(r.done.map(d => d.id).sort((x, y) => x - y), [planned.enterprise, id].sort((x, y) => x - y));
  assert.equal(f.calls.length, 2);
  const j = s.row(p);
  assert.deepEqual([j.state, j.last_error, j.approved_by, j.approved_at, j.approved_hash, j.idem_key, j.lease_until],
    ["onay_bekliyor", "plan_required", null, null, null, null, null]);
  assert.deepEqual(s.lastEvent(p), { from_state: "planlandi", to_state: "onay_bekliyor", note: "plan_required", actor: null });
  assert.deepEqual([s.row(planned.enterprise).state, s.row(id).state], ["yayinlandi", "yayinlandi"]);
  // basic'te yeniden onay 403; sonraki tur bir şey yapmaz
  fails(await call(u, "POST", `/publish/jobs/${p}/approve`, { run_at: isoAgo(60) }), 403, "plan_required");
  r = await s.tick(f);
  assert.equal(r.leased, 0);
  assert.equal(s.events(p).filter(e => e.note === "plan_required").length, 1);
  // Pro'ya dönünce yeniden onaylanır ve yayınlanır
  as(u, "pro");
  ok(await call(u, "POST", `/publish/jobs/${p}/approve`, { run_at: isoAgo(60) }));
  f = fakeProvider(() => LI_OK());
  r = await s.tick(f);
  assert.deepEqual(r.done, [{ id: p, to: "yayinlandi", code: null }]);
  // Deneme bitti (demo) ya da bilinmeyen plan da düşüş sayılır
  for (const plan of ["demo", "bilinmeyen"]) {
    as(u, "pro");
    const q = ok(await call(u, "POST", "/publish/jobs", { rid: `cron-${plan}`, platform: "linkedin", body: `Plan ${plan}` })).body.job.id;
    ok(await call(u, "POST", `/publish/jobs/${q}/submit`));
    ok(await call(u, "POST", `/publish/jobs/${q}/approve`, { run_at: isoAgo(60) }));
    as(u, plan);
    assert.equal((await s.tick(fakeProvider(() => LI_OK()))).leased, 0);
    assert.deepEqual([s.row(q).state, s.row(q).last_error], ["onay_bekliyor", "plan_required"]);
  }
});

test("cron plan kapısı: users.plan okunamazsa (0018 yok) smc işleri kiralanmaz, brandcorner sürer", async () => {
  const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}` });
  s.db.exec(read("../migrations/0018_plans.sql"));
  const u = s.user("p@x.co", SMC);
  s.db.prepare("UPDATE users SET plan = 'pro' WHERE id = ?").run(u.id);
  await s.connect(u, "linkedin", "p1");
  const call = (m, p, body) => s.call(m, p, { token: u.token, origin: APP, body });
  const a = ok(await call("POST", "/publish/jobs", { rid: "p-1", platform: "linkedin", body: "Merhaba" })).body.job.id;
  ok(await call("POST", `/publish/jobs/${a}/submit`));
  ok(await call("POST", `/publish/jobs/${a}/approve`, { run_at: isoAgo(60) }));
  const bc = s.user("bc@x.co");
  await s.connect(bc, "linkedin", "bc1");
  const b = await s.job(bc, "linkedin");
  s.db.exec("ALTER TABLE users DROP COLUMN plan");
  const logs = [];
  const r = await s.tick(fakeProvider(() => LI_OK()), { log: l => logs.push(l) });
  assert.deepEqual(r.done, [{ id: b, to: "yayinlandi", code: null }]);
  assert.equal(s.row(a).state, "planlandi");
  assert.ok(logs.some(l => JSON.parse(l).ev === "publish_plan_check"));
});

test("onay ve yeniden deneme yazma kapsamını ister: yoksa 409 reconnect_required, iş yerinde kalır; virgüllü IG kapsamı okunur", async () => {
  const s = setup();
  const u = s.user("a@x.co"), t = s.user("t@x.co");
  await s.connect(u, "linkedin", "l1", { scope: "r_basicprofile r_organization_social" });
  await s.connect(u, "instagram", "i1", { scope: "instagram_business_basic,instagram_business_content_publish" });
  const li = await s.job(u, "linkedin", { approve: false });
  const act = (id, a, body) => s.call("POST", `/publish/jobs/${id}/${a}`, { token: u.token, body });
  ok(await act(li, "submit"));
  fails(await act(li, "approve", { run_at: isoAgo(60) }), 409, "reconnect_required");
  assert.equal(s.row(li).state, "onay_bekliyor");
  assert.deepEqual(s.events(li).map(e => e.note), ["created", "submitted"]);
  // kapsam bir metnin parçası olarak sayılmaz
  s.db.prepare("UPDATE oauth_tokens SET scope = 'r_basicprofile xw_member_social' WHERE user_id = ? AND platform = 'linkedin'").run(u.id);
  fails(await act(li, "approve", { run_at: isoAgo(60) }), 409, "reconnect_required");
  // yeniden bağlanınca (yazma kapsamı geldi) onay geçer
  s.db.prepare("UPDATE oauth_tokens SET scope = 'r_basicprofile w_member_social' WHERE user_id = ? AND platform = 'linkedin'").run(u.id);
  ok(await act(li, "approve", { run_at: isoAgo(60) }));
  const ig = await s.job(u, "instagram");
  assert.equal(s.row(ig).state, "planlandi");
  // yeniden deneme: kapsam geri alınmış token'la 409, iş basarisiz'da kalır
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz' WHERE id = ?").run(ig);
  s.db.prepare("UPDATE oauth_tokens SET scope = 'instagram_business_basic' WHERE user_id = ? AND platform = 'instagram'").run(u.id);
  fails(await act(ig, "retry"), 409, "reconnect_required");
  assert.equal(s.row(ig).state, "basarisiz");
  // token satırı hiç yoksa da yeniden bağlanmalı
  await s.connect(t, "linkedin", "t1");
  const tj = await s.job(t, "linkedin", { approve: false });
  ok(await s.call("POST", `/publish/jobs/${tj}/submit`, { token: t.token }));
  s.db.prepare("DELETE FROM oauth_tokens WHERE user_id = ?").run(t.id);
  fails(await s.call("POST", `/publish/jobs/${tj}/approve`, { token: t.token, body: { run_at: isoAgo(60) } }), 409, "reconnect_required");
});

test("OAuth yazma kapsamını yalnız kuyruk o site ve platform için açıkken ister (IG virgülle, LinkedIn boşlukla); kapalıyken izin ekranı aynı", async () => {
  const { authorizeUrl, startOAuth, writeScope, hasWriteScope } = await import("./oauth.js");
  const scopeOf = url => new URL(url).searchParams.get("scope");
  const off = { LINKEDIN_CLIENT_ID: "li", INSTAGRAM_CLIENT_ID: "ig" };
  const base = { li: scopeOf(authorizeUrl(off, "linkedin", "s", "https://r")), ig: scopeOf(authorizeUrl(off, "instagram", "s", "https://r")) };
  assert.equal(base.li.includes("w_member_social"), false);
  assert.equal(base.ig.includes("content_publish"), false);
  const on = { ...off, ...ON };
  assert.equal(writeScope(on, SITE, "linkedin"), "w_member_social");
  assert.equal(writeScope(on, SITE, "instagram"), "instagram_business_content_publish");
  for (const [env, site, p] of [[off, SITE, "linkedin"], [{ ...on, PUBLISH_ENABLED: "0" }, SITE, "linkedin"], [on, "saascorner.co", "linkedin"],
    [{ ...on, PUBLISH_PLATFORMS: "linkedin" }, SITE, "instagram"], [on, SITE, "youtube"], [on, SITE, "tiktok"]])
    assert.equal(writeScope(env, site, p), null, `${site} ${p}`);
  assert.equal(scopeOf(authorizeUrl(on, "linkedin", "s", "https://r", null, writeScope(on, SITE, "linkedin"))), `${base.li} w_member_social`);
  assert.equal(scopeOf(authorizeUrl(on, "instagram", "s", "https://r", null, writeScope(on, SITE, "instagram"))), `${base.ig},instagram_business_content_publish`);
  assert.deepEqual(["w_member_social", "a,w_member_social", "a w_member_social b", "xw_member_social", "", null].map(x => hasWriteScope(x, "linkedin")),
    [true, true, true, false, false, false]);
  assert.equal(hasWriteScope("w_member_social", "youtube"), false);
  // startOAuth siteyi geçirir: açık sitede kapsam eklenir, başka sitede eklenmez
  const s = setup(off);
  const u = s.user("a@x.co");
  const go = async site => scopeOf(await startOAuth(s.env, u.id, "linkedin", { api: "https://forms.test", origin: ORIGIN, site, user: {} }));
  assert.equal(await go(SITE), `${base.li} w_member_social`);
  assert.equal(await go("saascorner.co"), base.li);
});

// ---- TikTok (0027): Content Posting API, Direct Post, FILE_UPLOAD ----

const { TT_API, TT_MAX_BYTES, tiktok } = await import("./publish-providers.js");
const { cleanOpts } = await import("./publish.js");
const TT_ON = { PUBLISH_PLATFORMS: "linkedin,instagram,tiktok", TIKTOK_CLIENT_KEY: "ck-test", TIKTOK_CLIENT_SECRET: "cs-test" };
const TT_SCOPE = "user.info.basic,video.publish";
const VIDEO = "https://cdn.example.com/klip.mp4";
const UPLOAD = "https://open-upload.tiktokapis.com/video/?upload_id=1&upload_token=x";
const PUB_ID = "v_pub_file~v2-1.123";
// Sahte TikTok yanıtları (biçimler DOĞRULANMALI; yalnız bağdaştırıcının okuduğu alanlar)
const ttOk = data => ({ body: { data, error: { code: "ok", message: "" } } });
const ttErr = (code, status = 400) => ({ status, body: { data: {}, error: { code, message: "sahte hata" } } });
const CREATOR = (o = {}) => ttOk({
  creator_nickname: "Corner", creator_username: "corner", creator_avatar_url: "https://p16.tiktokcdn.com/a.jpg",
  privacy_level_options: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"],
  comment_disabled: false, duet_disabled: false, stitch_disabled: true, max_video_post_duration_sec: 600, ...o,
});
const MEDIA = (size = 1000, len = size) => ({ body: "v".repeat(size), headers: { "content-length": String(len), "content-type": "video/mp4" } });
const DONE = ttOk({ status: "PUBLISH_COMPLETE", publicaly_available_post_id: [7300000000001] });
// Adrese göre yanıtlayan sahte: değer dizi ise sırayla tüketilir (son eleman kalır)
function ttFake(r = {}) {
  const q = {};
  const pick = (k, def) => {
    const v = r[k] ?? def;
    if (!Array.isArray(v)) return v;
    q[k] ??= [...v];
    return q[k].length > 1 ? q[k].shift() : q[k][0];
  };
  return fakeProvider(url => {
    if (url === `${TT_API}/post/publish/creator_info/query/`) return pick("creator", CREATOR());
    if (url === VIDEO) return pick("media", MEDIA());
    if (url === `${TT_API}/post/publish/video/init/`) return pick("init", ttOk({ publish_id: PUB_ID, upload_url: UPLOAD }));
    if (url === UPLOAD) return pick("put", { status: 201 });
    if (url === `${TT_API}/post/publish/status/fetch/`) return pick("status", DONE);
    if (url === `${TT_API}/oauth/token/`) return pick("token", { body: { access_token: "tok-yeni", refresh_token: "rt-2", expires_in: 86400, token_type: "Bearer" } });
    throw new Error(`beklenmeyen adres ${url}`);
  });
}
const short = c => `${c.method} ${c.url.startsWith(TT_API) ? c.url.slice(TT_API.length) : c.url}`;
let ttSeq = 0;
// TikTok işi: oluştur (+ ayarlar), gönder, onayla
async function ttJob(s, u, o = {}) {
  const n = ++ttSeq; // idem_key = hesap|gövde|run_at: aynı saniyede aynı gövde çift sayılır
  const body = { rid: o.rid ?? `tt-${n}`, platform: "tiktok", body: o.body ?? `TikTok klibi ${n}`, media_url: o.media_url ?? VIDEO };
  if (o.opts !== null) body.platform_opts = o.opts ?? { privacy_level: "SELF_ONLY" };
  const id = ok(await s.call("POST", "/publish/jobs", { token: u.token, body })).body.job.id;
  if (o.approve === false) return id;
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
  return id;
}
async function ttSetup(extra = {}, o = {}) {
  const s = setup({ ...TT_ON, ...extra }, o);
  const u = s.user("t@x.co");
  const acc = await s.connect(u, "tiktok", "tt-open-1", { scope: TT_SCOPE, ...o.conn });
  return { s, u, acc };
}
const setRefresh = async (s, u, { rt = "rt-1", expires = "+5 minutes" } = {}) => s.db
  .prepare("UPDATE oauth_tokens SET refresh_token = ?, expires_at = datetime('now', ?) WHERE user_id = ? AND platform = 'tiktok'")
  .run(await encrypt(s.env, rt), expires, u.id);
const badCode = code => e => { assert.equal(e.code, code); return true; };

test("TikTok cleanOpts: privacy varsayılansız, yorum/Duet/Stitch kapalı başlar, sabit anahtar sırası, markalı içerik gizli olamaz", () => {
  assert.equal(cleanOpts(null), null);
  assert.equal(cleanOpts(undefined), null);
  assert.equal(cleanOpts({}), JSON.stringify({ privacy_level: null, disable_comment: true, disable_duet: true, disable_stitch: true,
    brand_organic_toggle: false, brand_content_toggle: false, is_aigc: false }));
  // Girdi sırası özetten bağımsız; duration_sec 0,1 sn'ye yuvarlanır
  assert.equal(cleanOpts({ is_aigc: true, duration_sec: 12.345, disable_comment: false, privacy_level: "PUBLIC_TO_EVERYONE", brand_content_toggle: true }),
    JSON.stringify({ privacy_level: "PUBLIC_TO_EVERYONE", disable_comment: false, disable_duet: true, disable_stitch: true,
      brand_organic_toggle: false, brand_content_toggle: true, is_aigc: true, duration_sec: 12.3 }));
  assert.equal(JSON.parse(cleanOpts({ privacy_level: "" })).privacy_level, null);
  for (const v of ["x", 1, [], { privacy_level: "EVERYONE" }, { disable_comment: "yes" }, { is_aigc: 1 }, { duration_sec: 0 },
    { duration_sec: -3 }, { duration_sec: 36001 }, { duration_sec: "abc" }]) {
    assert.throws(() => cleanOpts(v), badCode("platform_opts"), JSON.stringify(v));
  }
  assert.throws(() => cleanOpts({ privacy_level: "SELF_ONLY", brand_content_toggle: true }), badCode("tt_branded_private"));
  assert.ok(cleanOpts({ privacy_level: "SELF_ONLY", brand_organic_toggle: true }));
});

test("TikTok uçları: kapı, yalnız video, ayarsız onay tt_opts, düzenleme yeniden onay ister, yazma kapsamı, liste platforms + TT_ONIZLEME", async () => {
  // PUBLISH_PLATFORMS'ta tiktok yok: 400 platform, liste vermez
  {
    const s = setup();
    const u = s.user("a@x.co");
    await s.connect(u, "tiktok", "tt-open-1", { scope: TT_SCOPE });
    fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "t1", platform: "tiktok", body: "x", media_url: VIDEO, platform_opts: { privacy_level: "SELF_ONLY" } } }), 400, "platform");
    assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.platforms, ["linkedin", "instagram"]);
  }
  const { s, u } = await ttSetup();
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.platforms, ["linkedin", "instagram", "tiktok"]);
  const post = body => s.call("POST", "/publish/jobs", { token: u.token, body: { platform: "tiktok", body: "Klip", ...body } });
  fails(await post({ rid: "g1", media_url: VIDEO, media_type: "image" }), 400, "media_type");
  fails(await post({ rid: "g2", media_url: "https://cdn.example.com/a.jpg" }), 400, "media_type");
  fails(await post({ rid: "g3", media_url: VIDEO, platform_opts: { privacy_level: "HERKES" } }), 400, "platform_opts");
  fails(await post({ rid: "g4", media_url: VIDEO, platform_opts: { privacy_level: "SELF_ONLY", brand_content_toggle: true } }), 400, "tt_branded_private");
  // Uzantısız medya video sayılır; ayarsız taslak açılır (privacy yok)
  const j = ok(await post({ rid: "g5", media_url: "https://cdn.example.com/klip" })).body.job;
  assert.equal(j.media_type, "video");
  assert.equal(j.platform_opts, null);
  ok(await s.call("POST", `/publish/jobs/${j.id}/submit`, { token: u.token }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "tt_opts");
  // privacy_level boş ayarla da onay yok
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { disable_comment: false } } }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "tt_opts");
  const e1 = ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { privacy_level: "SELF_ONLY" } } })).body.job;
  assert.equal(e1.state, "onay_bekliyor");
  assert.deepEqual(e1.platform_opts, { privacy_level: "SELF_ONLY", disable_comment: true, disable_duet: true, disable_stitch: true,
    brand_organic_toggle: false, brand_content_toggle: false, is_aigc: false });
  assert.equal(ok(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } })).body.job.state, "planlandi");
  const h1 = s.row(j.id).body_hash;
  // Onaydan sonra ayar değişirse onay düşer (ayarlar özette)
  const e2 = ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { privacy_level: "PUBLIC_TO_EVERYONE" } } })).body.job;
  assert.equal(e2.state, "onay_bekliyor");
  assert.notEqual(s.row(j.id).body_hash, h1);
  assert.equal(s.row(j.id).approved_hash, null);
  // Ayar verilmeden düzenleme eski ayarı korur
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { body: "Yeni metin" } }));
  assert.equal(JSON.parse(s.row(j.id).platform_opts).privacy_level, "PUBLIC_TO_EVERYONE");
  // TikTok'ta medya kaldırılamaz değil ama onay medyasız olmaz
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { media_url: null } }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "media_url");
  // Yazma kapsamı yok (yalnız okuma bağlantısı): 409 reconnect_required
  const v = s.user("v@x.co");
  await s.connect(v, "tiktok", "tt-open-2", { scope: "user.info.basic,user.info.profile,video.list" });
  const vj = await ttJob(s, v, { approve: false });
  ok(await s.call("POST", `/publish/jobs/${vj}/submit`, { token: v.token }));
  fails(await s.call("POST", `/publish/jobs/${vj}/approve`, { token: v.token, body: { run_at: isoAgo(60) } }), 409, "reconnect_required");
  // Instagram işinde biçimsiz (TikTok) platform_opts yok sayılır: biçim null
  await s.connect(u, "instagram", "ig-1");
  const ig = ok(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "ig1", platform: "instagram", body: "x", media_url: "https://cdn.example.com/a.jpg", platform_opts: { privacy_level: "SELF_ONLY" } } })).body.job;
  assert.equal(ig.platform_opts, null);
  assert.equal(s.row(ig.id).platform_opts, null);
  // TT_ONIZLEME: listede olmayan kullanıcıya TikTok kapalı (liste, açma, onay), öteki platformlar açık
  const e = { ...s.env, TT_ONIZLEME: "99999" };
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token, e })).body.platforms, ["linkedin", "instagram"]);
  fails(await s.call("POST", "/publish/jobs", { token: u.token, e, body: { rid: "g9", platform: "tiktok", body: "x", media_url: VIDEO } }), 400, "platform");
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { media_url: VIDEO } }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, e, body: { run_at: isoAgo(60) } }), 400, "platform");
  const e2b = { ...s.env, TT_ONIZLEME: ` 99999 , ${u.id} ` };
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token, e: e2b })).body.platforms, ["linkedin", "instagram", "tiktok"]);
  ok(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, e: e2b, body: { run_at: isoAgo(60) } }));
});

test("TikTok tur: creator_info → medya GET → video/init (tek parça) → akışlı PUT → status; publish_id container_id'de, gönderi kimliği remote_id", async () => {
  const { s, u } = await ttSetup();
  const id = await ttJob(s, u, { body: "TikTok klibi", opts: { privacy_level: "PUBLIC_TO_EVERYONE", disable_comment: false, disable_stitch: false, is_aigc: true } });
  const f = ttFake();
  const r = await s.tick(f);
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(r.sub, 5);
  assert.deepEqual(f.calls.map(short), ["POST /post/publish/creator_info/query/", `GET ${VIDEO}`, "POST /post/publish/video/init/", `PUT ${UPLOAD}`,
    "POST /post/publish/status/fetch/"]);
  for (const i of [0, 2, 4]) assert.equal(f.calls[i].headers.authorization, `Bearer tok-tiktok-${u.id}`);
  assert.equal(f.calls[1].headers.authorization, undefined); // medya adresine token gitmez
  assert.equal(f.calls[3].headers.authorization, undefined); // upload_url imzalı; token gitmez
  // Hesap Stitch'i kapattıysa kullanıcı açsa da kapalı gider
  assert.deepEqual(JSON.parse(f.calls[2].body), {
    post_info: { title: "TikTok klibi", privacy_level: "PUBLIC_TO_EVERYONE", disable_comment: false, disable_duet: true, disable_stitch: true,
      brand_organic_toggle: false, brand_content_toggle: false, is_aigc: true },
    source_info: { source: "FILE_UPLOAD", video_size: 1000, chunk_size: 1000, total_chunk_count: 1 },
  });
  assert.deepEqual(f.calls[3].headers, { "content-type": "video/mp4", "content-length": "1000", "content-range": "bytes 0-999/1000" });
  assert.equal(f.calls[3].body, "v".repeat(1000)); // medya gövdesi aynen akar
  assert.deepEqual(JSON.parse(f.calls[4].body), { publish_id: PUB_ID });
  const row = s.row(id);
  assert.equal(row.state, "yayinlandi");
  assert.equal(row.remote_id, "7300000000001");
  assert.equal(row.container_id, PUB_ID);
  assert.equal(row.attempts, 0);
  // Gönderi kimliği henüz yoksa publish_id kalır
  const id2 = await ttJob(s, u);
  const f2 = ttFake({ status: ttOk({ status: "PUBLISH_COMPLETE" }) });
  assert.deepEqual((await s.tick(f2)).done, [{ id: id2, to: "yayinlandi", code: null }]);
  assert.equal(s.row(id2).remote_id, PUB_ID);
  // Dosya türü uzantıdan (sunucu türü vermezse)
  const id3 = await ttJob(s, u, { media_url: "https://cdn.example.com/klip.mov" });
  const f3 = fakeProvider(url => url === "https://cdn.example.com/klip.mov" ? { body: "abc", headers: { "content-length": "3" } } : null);
  const f3b = ttFake();
  const both = (url, init) => (url.endsWith(".mov") ? f3(url, init) : f3b(url, init));
  await s.tick(both);
  assert.equal(f3b.calls.find(c => c.url === UPLOAD).headers["content-type"], "video/quicktime");
  assert.equal(s.row(id3).state, "yayinlandi");
});

test("TikTok sonuçları: FAILED → tt_failed:<neden>; yeniden deneme yalnız onda publish_id'yi atar, max_attempts/reconnect'te korur ve yalnız yoklar", async () => {
  const { s, u } = await ttSetup();
  const id = await ttJob(s, u);
  const f = ttFake({ status: ttOk({ status: "FAILED", fail_reason: "file_format_check_failed" }) });
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "basarisiz", code: "tt_failed:file_format_check_failed" }]);
  assert.equal(s.row(id).container_id, PUB_ID);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: {} }));
  assert.equal(s.row(id).state, "planlandi");
  assert.equal(s.row(id).container_id, null);
  // Yoklama hatalarıyla deneme sınırına düşen iş: video gönderilmiş olabilir, publish_id kalır ve yalnız yoklanır
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', container_id = 'pub-keep-1', last_error = 'max_attempts:tt_500' WHERE id = ?").run(id);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: {} }));
  assert.equal(s.row(id).container_id, "pub-keep-1");
  const f2 = ttFake();
  assert.deepEqual((await s.tick(f2)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f2.calls.map(short), ["POST /post/publish/status/fetch/"]);
  assert.deepEqual(JSON.parse(f2.calls[0].body), { publish_id: "pub-keep-1" });
  // Yoklamada yeniden bağlanma hatası (reconnect) ya da öteki hatalar: video gönderilmiş olabilir, publish_id kalır
  for (const err of ["reconnect", "tt_500", "stale"]) {
    s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', container_id = 'pub-keep-2', last_error = ? WHERE id = ?").run(err, id);
    ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: {} }));
    assert.equal(s.row(id).container_id, "pub-keep-2", err);
  }
});

test("TikTok yükleme: publish_id PUT'tan önce yazılır; PUT ağ/5xx → kontrol (publish_id kalır, yeniden deneme yalnız yoklar), 206/4xx atar", async () => {
  const { s, u } = await ttSetup();
  const run = async r => {
    const id = await ttJob(s, u);
    const f = ttFake(r);
    const out = (await s.tick(f)).done[0];
    const row = s.row(id);
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id); // devre kesiciye takılmasın
    return { out, row, calls: f.calls.map(short), id };
  };
  // PUT ağ hatası: yanıt yok, video ulaşmış olabilir → kontrol, publish_id kayıtlı
  let x = await run({ put: { throw: "network" } });
  assert.deepEqual([x.out.to, x.out.code, x.row.container_id], ["kontrol", "tt_upload_network", PUB_ID]);
  // kontrol'den yeniden deneme yeniden yüklemez: aynı publish_id yoklanır
  s.db.prepare("UPDATE publish_jobs SET state = 'kontrol' WHERE id = ?").run(x.id);
  ok(await s.call("POST", `/publish/jobs/${x.id}/retry`, { token: u.token, body: {} }));
  assert.equal(s.row(x.id).container_id, PUB_ID);
  const f2 = ttFake();
  assert.deepEqual((await s.tick(f2)).done, [{ id: x.id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f2.calls.map(short), ["POST /post/publish/status/fetch/"]);
  // PUT 5xx: kontrol, publish_id kalır
  x = await run({ put: { status: 502, body: "" } });
  assert.deepEqual([x.out.to, x.out.code, x.row.container_id], ["kontrol", "tt_upload_502", PUB_ID]);
  // 206 eksik parça: yeniden denenir (deneme sayılır), publish_id atılır
  x = await run({ put: { status: 206, body: "" } });
  assert.deepEqual([x.out.to, x.out.code, x.row.container_id, x.row.attempts], ["planlandi", "tt_upload_partial", null, 1]);
  // Öteki 4xx: basarisiz, publish_id atılır
  x = await run({ put: { status: 400, body: "" } });
  assert.deepEqual([x.out.to, x.out.code, x.row.container_id], ["basarisiz", "tt_upload_400", null]);
  // TikTok publish_id'yi tanımıyor: kendiliğinden yeniden yüklenmez (çift gönderi riski), kontrol'e düşer, publish_id atılır
  const id = await ttJob(s, u);
  s.db.prepare("UPDATE publish_jobs SET container_id = 'pub-yok' WHERE id = ?").run(id);
  const f3 = ttFake({ status: [ttErr("invalid_publish_id", 400), DONE] });
  assert.deepEqual((await s.tick(f3)).done, [{ id, to: "kontrol", code: "tt_upload_missing" }]);
  assert.deepEqual([s.row(id).state, s.row(id).container_id], ["kontrol", null]);
  assert.deepEqual(f3.calls.map(short), ["POST /post/publish/status/fetch/"]);
  // Bağdaştırıcı doğrudan: saveContainer PUT'tan önce çağrılır
  const order = [];
  const f4 = ttFake();
  const f4w = (url, init) => { if (init?.method === "PUT") order.push("put"); return f4(url, init); };
  const out = await tiktok({ job: { media_type: "video", media_url: VIDEO, body: "x", platform_opts: JSON.stringify({ privacy_level: "SELF_ONLY" }) },
    token: "t", f: f4w, pollWait: 0, saveContainer: async pid => { order.push(`save:${pid}`); } });
  assert.equal(out.to, "yayinlandi");
  assert.deepEqual(order, [`save:${PUB_ID}`, "put"]);
});

test("TikTok spam/sınır kodları: too_many_posts ve active_user_cap 1 sa sonra (deneme sayılmaz), spam_risk_text/spam_risk basarisiz", async () => {
  const { s, u } = await ttSetup();
  for (const [code, to, out] of [["spam_risk_too_many_posts", "planlandi", "tt_spam_risk_too_many_posts"],
    ["reached_active_user_cap", "planlandi", "tt_reached_active_user_cap"], ["spam_risk_text", "basarisiz", "tt_spam_risk_text"],
    ["spam_risk", "basarisiz", "tt_spam_risk"], ["spam_risk_user_banned_from_posting", "basarisiz", "tt_user_banned"]]) {
    const id = await ttJob(s, u);
    assert.deepEqual((await s.tick(ttFake({ init: ttErr(code, 403) }))).done, [{ id, to, code: out }], code);
    if (to === "planlandi") { near(s.inSec(id), 3600); assert.equal(s.row(id).attempts, 0); }
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id);
  }
  // Paylaşım ekranı: hesap şu an paylaşamıyorsa 429 tt_cannot_post_now (arayüz kilitler)
  fails(await s.call("GET", "/publish/tiktok/creator", { token: u.token, f: ttFake({ creator: ttErr("spam_risk_too_many_posts", 403) }) }), 429, "tt_cannot_post_now");
  fails(await s.call("GET", "/publish/tiktok/creator", { token: u.token, f: ttFake({ creator: ttErr("reached_active_user_cap", 403) }) }), 429, "tt_cannot_post_now");
});

test("TikTok yüklenmiş iş (publish_id kayıtlı): düzenleme/iptal 409 tt_uploading, uploaded görünür, hesap/plan değişimi onayı düşürmez", async () => {
  const { s, u, acc } = await ttSetup();
  const id = await ttJob(s, u);
  const free = await ttJob(s, u);
  s.db.prepare("UPDATE publish_jobs SET container_id = 'pub-held', next_try_at = datetime('now', '+1 hour') WHERE id = ?").run(id);
  fails(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "yeni" } }), 409, "tt_uploading");
  fails(await s.call("POST", `/publish/jobs/${id}/cancel`, { token: u.token }), 409, "tt_uploading");
  const list = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.jobs;
  assert.equal(list.find(j => j.id === id).uploaded, true);
  assert.equal(list.find(j => j.id === free).uploaded, false);
  assert.equal(s.row(id).body, "TikTok klibi " + (ttSeq - 1));
  // Yüklenmemiş iş düzenlenir ve iptal edilir
  ok(await s.call("POST", `/publish/jobs/${free}/cancel`, { token: u.token }));
  // Hesap başka kimlikle bağlandı: yüklenmiş iş planlandi kalır (yoklama sürer), öteki onay_bekliyor'a döner
  const other = await ttJob(s, u);
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '+1 hour') WHERE id = ?").run(other);
  s.db.prepare("UPDATE social_accounts SET external_id = 'tt-open-yeni' WHERE id = ?").run(acc);
  const f = fakeProvider([]);
  await s.tick(f);
  assert.equal(f.calls.length, 0);
  assert.deepEqual([s.row(id).state, s.row(id).container_id], ["planlandi", "pub-held"]);
  assert.deepEqual([s.row(other).state, s.row(other).last_error], ["onay_bekliyor", "account_changed"]);
});

test("TikTok işleme üst sınırı: onaydan beri 2 sa tt_processing ya da 24 sa bayat yüklenmiş iş kontrol'e (tt_processing_timeout), yüklenmemiş bayat basarisiz", async () => {
  const { s, u } = await ttSetup();
  const slow = await ttJob(s, u), fresh = await ttJob(s, u), old = await ttJob(s, u), plain = await ttJob(s, u);
  s.db.prepare("UPDATE publish_jobs SET container_id = 'pub-x', approved_at = datetime('now', '-3 hours'), next_try_at = datetime('now', '+1 hour') WHERE id IN (?, ?)").run(slow, fresh);
  s.db.prepare("INSERT INTO publish_events (job_id, at, actor, from_state, to_state, note) VALUES (?, datetime('now', '-150 minutes'), NULL, 'yayinlaniyor', 'planlandi', 'tt_processing')").run(slow);
  s.db.prepare("INSERT INTO publish_events (job_id, at, actor, from_state, to_state, note) VALUES (?, datetime('now', '-30 minutes'), NULL, 'yayinlaniyor', 'planlandi', 'tt_processing')").run(fresh);
  s.db.prepare("UPDATE publish_jobs SET container_id = 'pub-y', run_at = datetime('now', '-25 hours') WHERE id = ?").run(old);
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-25 hours') WHERE id = ?").run(plain);
  const f = fakeProvider([]);
  await s.tick(f);
  assert.equal(f.calls.length, 0);
  assert.deepEqual([s.row(slow).state, s.row(slow).last_error, s.row(slow).container_id], ["kontrol", "tt_processing_timeout", "pub-x"]);
  assert.deepEqual(s.lastEvent(slow), { from_state: "planlandi", to_state: "kontrol", note: "tt_processing_timeout", actor: null });
  assert.equal(s.row(fresh).state, "planlandi");
  assert.deepEqual([s.row(old).state, s.row(old).last_error], ["kontrol", "tt_processing_timeout"]);
  assert.deepEqual([s.row(plain).state, s.row(plain).last_error], ["basarisiz", "stale"]);
});

test("TikTok token yarışı: yenileme 4xx ama token satırı başka yolca yenilenmiş → reconnect değil (cron token_changed, ekran yeni token'la)", async () => {
  const { s, u } = await ttSetup();
  await setRefresh(s, u, { expires: "-1 minutes" });
  const box = await encrypt(s.env, "tok-baskasi");
  const race = base => (url, init) => {
    if (url === `${TT_API}/oauth/token/`) {
      s.db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE user_id = ? AND platform = 'tiktok'").run(box, u.id);
      return Promise.resolve(new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400, headers: { "content-type": "application/json" } }));
    }
    return base(url, init);
  };
  const id = await ttJob(s, u);
  assert.deepEqual((await s.tick(race(ttFake()))).done, [{ id, to: "planlandi", code: "token_changed" }]);
  assert.equal(s.row(id).attempts, 0);
  // Paylaşım ekranı: süresi geçmiş token, yenileme 4xx, satır değişmiş → yeni token'la creator_info
  const old = await encrypt(s.env, "tok-eski");
  s.db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE user_id = ? AND platform = 'tiktok'").run(old, u.id);
  const base = ttFake();
  ok(await s.call("GET", "/publish/tiktok/creator", { token: u.token, f: race(base) }));
  assert.equal(base.calls.at(-1).headers.authorization, "Bearer tok-baskasi");
  // Satır değişmediyse gerçekten geçersiz: reconnect_required
  s.db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE user_id = ? AND platform = 'tiktok'").run(old, u.id);
  fails(await s.call("GET", "/publish/tiktok/creator", { token: u.token, f: ttFake({ token: { status: 400, body: { error: "invalid_grant" } } }) }), 409, "reconnect_required");
});

test("TikTok işleniyor: planlandi tt_processing (deneme sayılmaz, 60 sn), sonraki tur yeniden yüklemeden yalnız yoklar", async () => {
  const { s, u } = await ttSetup();
  const id = await ttJob(s, u);
  const f = ttFake({ status: ttOk({ status: "PROCESSING_UPLOAD" }) });
  const r = await s.tick(f);
  assert.deepEqual(r.done, [{ id, to: "planlandi", code: "tt_processing" }]);
  assert.equal(f.calls.filter(c => c.url.endsWith("/status/fetch/")).length, 2);
  assert.equal(r.sub, 6);
  const row = s.row(id);
  assert.equal(row.attempts, 0);
  assert.equal(row.container_id, PUB_ID);
  near(s.inSec(id), 60);
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(id);
  const f2 = ttFake({ status: [ttOk({ status: "SEND_TO_USER_INBOX" }), DONE] });
  assert.deepEqual((await s.tick(f2)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f2.calls.map(short), ["POST /post/publish/status/fetch/", "POST /post/publish/status/fetch/"]);
  // Yoklamada 5xx: planlandi, yeniden yükleme yok; deneme sayılır (sınırda max_attempts, publish_id kalır)
  const id2 = await ttJob(s, u);
  s.db.prepare("UPDATE publish_jobs SET container_id = 'pub-2' WHERE id = ?").run(id2);
  const f3 = ttFake({ status: ttErr("internal_error", 500) });
  assert.deepEqual((await s.tick(f3)).done, [{ id: id2, to: "planlandi", code: "tt_500" }]);
  assert.equal(s.row(id2).attempts, 1);
  assert.equal(s.row(id2).container_id, "pub-2");
  assert.equal(f3.calls.length, 1);
});

test("TikTok medya ve ayar denetimleri: çok büyük (init yok), boyutsuz, 404, gizlilik artık sunulmuyor, süre aşımı, kapsam yok", async () => {
  const { s, u } = await ttSetup();
  const run = async (r, o) => {
    const id = await ttJob(s, u, o);
    const f = ttFake(r);
    const out = await s.tick(f);
    // Hesapta art arda 3 başarısız iş kirayı durdurur (devre kesici): her durum ayrı denensin diye iş kenara alınır
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id);
    return { out: out.done[0], calls: f.calls.map(short), id };
  };
  let x = await run({ media: MEDIA(10, TT_MAX_BYTES + 1) });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_too_large"]);
  assert.deepEqual(x.calls, ["POST /post/publish/creator_info/query/", `GET ${VIDEO}`]);
  x = await run({ media: { body: "abc" } });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_media_length"]);
  x = await run({ media: { status: 404, body: "yok" } });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_media_404"]);
  x = await run({ media: { status: 503, body: "" } });
  assert.deepEqual([x.out.to, x.out.code], ["planlandi", "tt_media_503"]);
  assert.equal(s.row(x.id).attempts, 1);
  // Seçilen gizlilik creator_info'da yok (ör. hesap gizliye döndü): medya indirilmez
  x = await run({ creator: CREATOR({ privacy_level_options: ["SELF_ONLY"] }) }, { opts: { privacy_level: "PUBLIC_TO_EVERYONE" } });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_privacy_unavailable"]);
  assert.deepEqual(x.calls, ["POST /post/publish/creator_info/query/"]);
  x = await run({}, { opts: { privacy_level: "SELF_ONLY", duration_sec: 601 } });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_too_long"]);
  assert.deepEqual(x.calls, ["POST /post/publish/creator_info/query/"]);
  x = await run({ creator: ttErr("scope_not_authorized", 403) });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_no_publish_scope"]);
  // init reddi: medya gövdesi bırakılır, PUT yok
  x = await run({ init: ttErr("unaudited_client_can_only_post_to_private_accounts", 403) }, { opts: { privacy_level: "PUBLIC_TO_EVERYONE" } });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "tt_unaudited_private"]);
  assert.equal(x.calls.some(c => c.startsWith("PUT")), false);
  // upload_url https değil: yüklenmez
  x = await run({ init: ttOk({ publish_id: PUB_ID, upload_url: "http://upload.example.com/x" }) });
  assert.deepEqual([x.out.to, x.out.code], ["planlandi", "tt_bad_response"]);
  // PUT 403 (upload_url süresi doldu): yeniden denenir, publish_id yazılmaz
  x = await run({ put: { status: 403, body: "" } });
  assert.deepEqual([x.out.to, x.out.code], ["planlandi", "tt_upload_expired"]);
  assert.equal(s.row(x.id).container_id, null);
  // Bağdaştırıcı doğrudan: görsel iş ve ayarsız iş istek atmadan düşer
  const f = fakeProvider([]);
  assert.deepEqual(await tiktok({ job: { media_type: "image", media_url: "https://cdn.example.com/a.jpg" }, token: "t", f }), { to: "basarisiz", code: "tt_no_video" });
  assert.deepEqual(await tiktok({ job: { media_type: "video", media_url: VIDEO, platform_opts: null }, token: "t", f }), { to: "basarisiz", code: "tt_opts" });
  assert.deepEqual(await tiktok({ job: { media_type: "video", media_url: VIDEO, platform_opts: "{bozuk" }, token: "t", f }), { to: "basarisiz", code: "tt_opts" });
  assert.equal(f.calls.length, 0);
});

test("TikTok token: son 10 dk'da yenilenir (yeni refresh_token CAS ile), 401'de bir kez yenile-dene, kalıcı yenileme hatası reconnect", async () => {
  // Eskimiş token: önce yenileme, sonra yeni token'la akış
  {
    const { s, u } = await ttSetup();
    await setRefresh(s, u);
    const id = await ttJob(s, u);
    const f = ttFake();
    const r = await s.tick(f);
    assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
    assert.equal(r.sub, 6);
    assert.equal(short(f.calls[0]), "POST /oauth/token/");
    const q = new URLSearchParams(f.calls[0].body);
    assert.deepEqual(Object.fromEntries(q), { client_key: "ck-test", client_secret: "cs-test", grant_type: "refresh_token", refresh_token: "rt-1" });
    assert.equal(f.calls[1].headers.authorization, "Bearer tok-yeni");
    const t = s.db.prepare("SELECT access_token, refresh_token, (julianday(expires_at) - julianday('now')) * 86400 AS d FROM oauth_tokens WHERE user_id = ? AND platform = 'tiktok'").get(u.id);
    assert.equal(await decrypt(s.env, t.access_token), "tok-yeni");
    assert.equal(await decrypt(s.env, t.refresh_token), "rt-2");
    near(t.d, 86400, 5);
  }
  // Token geçerli görünür ama creator_info 401: bir kez yenilenir, aynı iş yeniden denenir
  {
    const { s, u } = await ttSetup();
    await setRefresh(s, u, { expires: "+20 hours" });
    const id = await ttJob(s, u);
    const f = ttFake({ creator: [{ status: 401, body: { data: {}, error: { code: "access_token_invalid", message: "x" } } }, CREATOR()] });
    assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
    assert.deepEqual(f.calls.slice(0, 3).map(short), ["POST /post/publish/creator_info/query/", "POST /oauth/token/", "POST /post/publish/creator_info/query/"]);
    assert.equal(f.calls[2].headers.authorization, "Bearer tok-yeni");
  }
  // 401 + yenileme 400 invalid_grant: yeniden bağlanmalı
  {
    const { s, u } = await ttSetup();
    await setRefresh(s, u, { expires: "+20 hours" });
    const id = await ttJob(s, u);
    const f = ttFake({ creator: { status: 401, body: { data: {}, error: { code: "access_token_invalid" } } }, token: { status: 400, body: { error: "invalid_grant", error_description: "x" } } });
    assert.deepEqual((await s.tick(f)).done, [{ id, to: "basarisiz", code: "reconnect" }]);
  }
  // Süresi geçmiş token + yenileme 5xx: geçici (tt_refresh, deneme sayılır)
  {
    const { s, u } = await ttSetup();
    await setRefresh(s, u, { expires: "-1 minutes" });
    const id = await ttJob(s, u);
    const f = ttFake({ token: { status: 502, body: { error: "server_error" } } });
    assert.deepEqual((await s.tick(f)).done, [{ id, to: "planlandi", code: "tt_refresh" }]);
    assert.equal(s.row(id).attempts, 1);
    assert.equal(f.calls.length, 1);
  }
});

test("TikTok kira kapıları: PUBLISH_PLATFORMS'ta yoksa ve TT_ONIZLEME dışındaki kullanıcıda kiralanmaz (0 dış istek); IG etkilenmez", async () => {
  const { s, u } = await ttSetup();
  const id = await ttJob(s, u);
  await s.connect(u, "instagram", "ig-1");
  const ig = await s.job(u, "instagram");
  const igQ = IG_OK();
  const f = fakeProvider(url => (url.startsWith(IG_API) ? igQ.shift() : null));
  const r = await s.tick(f, {}, { ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram" });
  assert.deepEqual(r.done, [{ id: ig, to: "yayinlandi", code: null }]);
  assert.equal(s.row(id).state, "planlandi");
  const f2 = fakeProvider([]);
  assert.equal((await s.tick(f2, {}, { ...s.env, TT_ONIZLEME: "99999" })).leased, 0);
  assert.equal(f2.calls.length, 0);
  assert.equal(s.row(id).state, "planlandi");
  const f3 = ttFake();
  assert.deepEqual((await s.tick(f3, {}, { ...s.env, TT_ONIZLEME: `99999,${u.id}` })).done, [{ id, to: "yayinlandi", code: null }]);
  // Yazma kapsamı sonradan düştüyse (yalnız okuma ile yeniden bağlandı) kiralanmaz
  const id2 = await ttJob(s, u);
  s.db.prepare("UPDATE oauth_tokens SET scope = 'user.info.basic,video.list' WHERE user_id = ? AND platform = 'tiktok'").run(u.id);
  assert.equal((await s.tick(fakeProvider([]))).leased, 0);
  assert.equal(s.row(id2).state, "planlandi");
});

test("0027 uygulanmadan (canlıdaki tablo): LinkedIn ve Instagram açma/düzenleme/onay/tur çalışır; TikTok işi açılamaz; 0027 sonra veriyi korur", async () => {
  const s = setup(TT_ON, { old: true });
  assert.equal(s.db.prepare("PRAGMA table_info(publish_jobs)").all().some(c => c.name === "platform_opts"), false);
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "li-1");
  await s.connect(u, "instagram", "ig-1");
  await s.connect(u, "tiktok", "tt-open-1", { scope: TT_SCOPE });
  const li = await s.job(u, "linkedin");
  const ig = await s.job(u, "instagram", { media_url: "https://cdn.example.com/r.mp4" });
  assert.equal(s.row(ig).media_type, "video");
  ok(await s.call("PUT", `/publish/jobs/${li}`, { token: u.token, body: { body: "Düzenlendi", platform_opts: { privacy_level: "SELF_ONLY" } } }));
  ok(await s.call("POST", `/publish/jobs/${li}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
  const list = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body;
  assert.equal(list.jobs.length, 2);
  // TikTok INSERT'i eski CHECK'e / olmayan sütuna takılır: hata, IG/LinkedIn'e dokunmaz
  const err = console.error;
  console.error = () => {};
  try {
    const r = await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "tt1", platform: "tiktok", body: "x", media_url: VIDEO, platform_opts: { privacy_level: "SELF_ONLY" } } });
    assert.notEqual(r.status, 200);
  } finally { console.error = err; }
  const igQ = [{ body: { data: [{ quota_usage: 0, config: { quota_total: 50 } }] } }, { body: { id: "C1" } }, { body: { status_code: "FINISHED" } }, { body: { id: "M1" } }];
  const f = fakeProvider(url => (url.startsWith(LI) ? LI_OK() : url.startsWith(IG_API) ? igQ.shift() : null));
  const r = await s.tick(f);
  assert.deepEqual(r.done.map(d => [d.id, d.to]).sort(), [[li, "yayinlandi"], [ig, "yayinlandi"]].sort());
  const before = s.db.prepare("SELECT * FROM publish_jobs ORDER BY id").all().map(x => ({ ...x }));
  const ev = s.db.prepare("SELECT * FROM publish_events ORDER BY id").all().map(x => ({ ...x }));
  assert.ok(ev.length >= 8);
  s.db.exec(TIKTOK_SQL);
  assert.deepEqual(s.db.prepare("SELECT * FROM publish_jobs ORDER BY id").all().map(x => ({ ...x })), before.map(x => ({ ...x, platform_opts: null })));
  assert.deepEqual(s.db.prepare("SELECT * FROM publish_events ORDER BY id").all().map(x => ({ ...x })), ev);
  assert.equal(s.db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = 'publish_events_yedek'").get().n, 0);
  // Artık TikTok işi açılır ve ayarlar yazılır
  const tj = await ttJob(s, u, { approve: false });
  assert.equal(JSON.parse(s.row(tj).platform_opts).privacy_level, "SELF_ONLY");
});

test("TikTok sandbox anahtarı: yalnız TT_SANDBOX listesindeki kullanıcıda ve iki secret da varken onay + yenileme sandbox client_key ile", async () => {
  const { startOAuth } = await import("./oauth.js");
  const SB = { TIKTOK_SANDBOX_CLIENT_KEY: "sb-key", TIKTOK_SANDBOX_CLIENT_SECRET: "sb-secret" };
  const s = setup(TT_ON);
  const u = s.user("a@x.co");
  const key = env => startOAuth(env, u.id, "tiktok", { api: "https://forms.test", origin: ORIGIN, site: SITE, user: {} }, ["yayin"])
    .then(url => new URL(url).searchParams.get("client_key"));
  assert.equal(await key(s.env), "ck-test");
  assert.equal(await key({ ...s.env, ...SB }), "ck-test"); // liste boş = kimse (TT_ONIZLEME'nin tersine)
  assert.equal(await key({ ...s.env, ...SB, TT_SANDBOX: "99999" }), "ck-test");
  assert.equal(await key({ ...s.env, TIKTOK_SANDBOX_CLIENT_KEY: "sb-key", TT_SANDBOX: String(u.id) }), "ck-test"); // secret eksik
  assert.equal(await key({ ...s.env, ...SB, TT_SANDBOX: ` 99999 , ${u.id} ` }), "sb-key");
  // Yayın kuyruğunda token yenileme de sandbox anahtarıyla; başka kullanıcı üretim anahtarında kalır
  const { s: s2, u: u2 } = await ttSetup();
  await setRefresh(s2, u2);
  const id = await ttJob(s2, u2);
  const f = ttFake();
  const r = await s2.tick(f, {}, { ...s2.env, ...SB, TT_SANDBOX: String(u2.id) });
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  const q = Object.fromEntries(new URLSearchParams(f.calls[0].body));
  assert.deepEqual([q.client_key, q.client_secret], ["sb-key", "sb-secret"]);
});

test("startOAuth TikTok: yazma izni yalnız açık istekle (opt-in) ve kapı açıkken; verilmiş video.publish yeniden bağlamada kalır", async () => {
  const { startOAuth, authorizeUrl } = await import("./oauth.js");
  const scopeOf = url => new URL(url).searchParams.get("scope");
  const base = scopeOf(authorizeUrl(TT_ON, "tiktok", "s", "https://r"));
  assert.equal(base.includes("video.publish"), false);
  const s = setup(TT_ON);
  const u = s.user("a@x.co");
  const go = (izin, env = s.env, site = SITE) => startOAuth(env, u.id, "tiktok", { api: "https://forms.test", origin: ORIGIN, site, user: {} }, izin).then(scopeOf);
  assert.equal(await go(undefined), base); // brandcorner ve eski istemci: yalnız okuma
  assert.equal(await go([]), base);
  assert.equal(await go(["dm"]), base);
  assert.equal(await go(["yayin"]), `${base},video.publish`);
  assert.equal(await go(["yayin"], { ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram" }), base);
  assert.equal(await go(["yayin"], { ...s.env, TT_ONIZLEME: "99999" }), base);
  assert.equal(await go(["yayin"], { ...s.env, TT_ONIZLEME: String(u.id) }), `${base},video.publish`);
  assert.equal(await go(["yayin"], s.env, "saascorner.co"), base);
  // Önceden verilmiş yazma izni izin istenmese de korunur (yeniden bağlama izni düşürmez)
  await s.connect(u, "tiktok", "tt-open-1", { scope: `${base},video.publish` });
  assert.equal(await go([]), `${base},video.publish`);
  assert.equal(await go(undefined), `${base},video.publish`);
});

test("listConnections TikTok: bağlı değilken izin yalnız yayın kapısı açıkken, öteki sitelerde ve platformlarda yok; bağlanınca verildi", async () => {
  const { listConnections } = await import("./oauth.js");
  const s = setup(TT_ON);
  const u = s.user("a@x.co");
  const tt = async (env = s.env, site = SITE) => (await listConnections(env, u.id, "brand", site)).find(x => x.platform === "tiktok");
  const ac = { yayin: { acik: true, verildi: false } };
  assert.deepEqual((await tt()).izin, ac);
  assert.equal((await tt()).status, "available");
  assert.equal((await tt(s.env, "saascorner.co")).izin, undefined); // PUBLISH_SITES dışındaki site
  assert.equal((await tt(s.env, null)).izin, undefined);
  assert.equal((await tt({ ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram" })).izin, undefined);
  assert.equal((await tt({ ...s.env, TT_ONIZLEME: "99999" })).izin, undefined);
  assert.deepEqual((await tt({ ...s.env, TT_ONIZLEME: String(u.id) })).izin, ac);
  // Bağlı olmayan Instagram/LinkedIn satırları eskisi gibi izinsiz
  const list = await listConnections(s.env, u.id, "brand", SITE);
  assert.equal(list.filter(x => x.platform !== "tiktok" && x.izin).length, 0);
  await s.connect(u, "tiktok", "tt-list-1", { scope: "user.info.basic,video.publish" });
  assert.deepEqual((await tt()).izin, { yayin: { acik: true, verildi: true } });
});

test("GET /publish/tiktok/creator: paylaşım ekranı verisi, only_self, hesap/kapsam/kapı hataları, eskimiş token yenilenir", async () => {
  const { s, u, acc } = await ttSetup();
  const get = (o = {}) => s.call("GET", `/publish/tiktok/creator${o.q ?? `?account=${acc}`}`, { token: o.token ?? u.token, f: o.f, e: o.e });
  let f = ttFake();
  const r = ok(await get({ f }));
  assert.deepEqual(r.body, {
    ok: true, creator: { nickname: "Corner", username: "corner", avatar: "https://p16.tiktokcdn.com/a.jpg" },
    privacy_options: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"], only_self: false,
    comment_disabled: false, duet_disabled: false, stitch_disabled: true, max_duration_sec: 600,
  });
  assert.deepEqual(f.calls.map(short), ["POST /post/publish/creator_info/query/"]);
  assert.equal(f.calls[0].headers.authorization, `Bearer tok-tiktok-${u.id}`);
  assert.equal(r.headers.get("cache-control"), "no-store");
  ok(await get({ f: ttFake(), q: "" })); // hesap verilmezse bağlı hesap
  // Onaysız uygulama: yalnız SELF_ONLY sunulur; bilinmeyen seçenek ve http avatar atılır
  f = ttFake({ creator: CREATOR({ privacy_level_options: ["SELF_ONLY", "BILINMEYEN"], creator_avatar_url: "http://x/a.jpg", max_video_post_duration_sec: null }) });
  const o = ok(await get({ f })).body;
  assert.deepEqual([o.privacy_options, o.only_self, o.creator.avatar, o.max_duration_sec], [["SELF_ONLY"], true, null, null]);
  fails(await get({ f: ttFake(), q: "?account=99999" }), 404, "not_found");
  fails(await s.call("POST", "/publish/tiktok/creator", { token: u.token, f: ttFake() }), 404, "not_found");
  fails(await get({ f: ttFake({ creator: { status: 401, body: { data: {}, error: { code: "access_token_invalid" } } } }) }), 409, "reconnect_required");
  fails(await get({ f: ttFake({ creator: ttErr("scope_not_authorized", 403) }) }), 409, "reconnect_required");
  const p = await get({ f: ttFake({ creator: ttErr("internal_error", 500) }) });
  fails(p, 502, "provider");
  assert.equal(p.body.code, "tt_500");
  // Kapılar: TikTok kapalı ya da önizleme dışı → 400 platform (istek gitmez)
  f = ttFake();
  fails(await get({ f, e: { ...s.env, PUBLISH_PLATFORMS: "instagram" } }), 400, "platform");
  fails(await get({ f, e: { ...s.env, TT_ONIZLEME: "99999" } }), 400, "platform");
  fails(await get({ f: ttFake(), token: "x".repeat(43) }), 401, "auth");
  assert.equal(f.calls.length, 0);
  // Eskimiş token: önce yenilenir
  await setRefresh(s, u);
  f = ttFake();
  ok(await get({ f }));
  assert.deepEqual(f.calls.map(short), ["POST /oauth/token/", "POST /post/publish/creator_info/query/"]);
  assert.equal(f.calls[1].headers.authorization, "Bearer tok-yeni");
  // Süresi geçmiş + kalıcı yenileme hatası: 409
  await setRefresh(s, u, { expires: "-1 minutes" });
  s.db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE user_id = ? AND platform = 'tiktok'").run(await encrypt(s.env, "tok-eski"), u.id);
  fails(await get({ f: ttFake({ token: { status: 400, body: { error: "invalid_grant" } } }) }), 409, "reconnect_required");
  // Yazma kapsamı yok: istek atmadan 409; bağlı hesap yok: 404
  s.db.prepare("UPDATE oauth_tokens SET scope = 'user.info.basic' WHERE user_id = ? AND platform = 'tiktok'").run(u.id);
  f = ttFake();
  fails(await get({ f }), 409, "reconnect_required");
  assert.equal(f.calls.length, 0);
  const w = s.user("w@x.co");
  fails(await get({ f, token: w.token, q: "" }), 404, "not_found");
});

// ---- Instagram biçimleri: Hikâye (STORIES) ve Karusel (platform_opts) ----

const GI = i => `https://cdn.example.com/g${i}.jpg`, GV = i => `https://cdn.example.com/v${i}.mp4`;
const STORY = JSON.stringify({ format: "story" });
// IG işi (platform_opts ile); approve false değilse gönderir ve onaylar
let igSeq = 0;
async function igJob(s, u, body, { approve = true } = {}) {
  const r = ok(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: `igf-${++igSeq}`, platform: "instagram", ...body } }));
  const id = r.body.job.id;
  if (approve) {
    ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
    ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
  }
  return { id, job: r.body.job };
}
// Sahte IG: öğe/Hikâye konteynerleri K1, K2…, ebeveyn P<n>; durum status(id, kaçıncı yoklama) ile
function igFake({ status = () => "FINISHED", create = () => null } = {}) {
  let k = 0, p = 0;
  const seen = {};
  const f = fakeProvider((url, init) => {
    if (url.includes("/content_publishing_limit?")) return IG_LIMIT();
    if (url.endsWith("/media_publish")) return { body: { id: "M1" } };
    if (url.endsWith("/1789/media")) {
      if (new URLSearchParams(init.body).get("media_type") === "CAROUSEL") return { body: { id: `P${++p}` } };
      k++;
      return create(k) ?? { body: { id: `K${k}` } };
    }
    const id = new URL(url).pathname.split("/").pop();
    seen[id] = (seen[id] ?? 0) + 1;
    return { body: { status_code: status(id, seen[id]) } };
  });
  return f;
}
const forms = f => f.calls.filter(c => c.method === "POST" && c.url.endsWith("/1789/media")).map(c => Object.fromEntries(new URLSearchParams(c.body)));
const due = (s, id) => s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(id);

test("IG biçim: post/reels kanonik null (özet eskisiyle aynı); story/carousel özete girer; sınırlar 400", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const mk = (rid, body) => s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform: "instagram", ...body } });
  // Gönderi/Reels: platform_opts null, özet 0027 öncesiyle birebir
  const post = ok(await mk("p1", { body: "Görsel", media_url: GI(0).replace("g0", "a"), platform_opts: { format: "post" } })).body.job;
  assert.equal(s.row(post.id).body_hash, sha("instagram\nGörsel\nhttps://cdn.example.com/a.jpg"));
  assert.deepEqual([post.platform_opts, s.row(post.id).platform_opts], [null, null]);
  const reel = ok(await mk("r1", { body: "Reel", media_url: "https://cdn.example.com/klip.mp4", platform_opts: { format: "reels" } })).body.job;
  assert.equal(s.row(reel.id).body_hash, sha("instagram\nReel\nhttps://cdn.example.com/klip.mp4\nvideo"));
  assert.equal(s.row(reel.id).platform_opts, null);
  const plain = ok(await mk("n1", { body: "Görsel", media_url: "https://cdn.example.com/a.jpg", platform_opts: {} })).body.job;
  assert.equal(s.row(plain.id).body_hash, s.row(post.id).body_hash);
  fails(await mk("e1", { body: "x", media_url: GV(1), platform_opts: { format: "post" } }), 400, "media_type");
  fails(await mk("e2", { body: "x", media_url: GI(1), platform_opts: { format: "reels" } }), 400, "media_type");
  fails(await mk("e3", { body: "x", media_url: GI(1), platform_opts: { format: "igtv" } }), 400, "platform_opts");
  fails(await mk("e4", { body: "x", media_url: GI(1), platform_opts: "story" }), 400, "platform_opts");
  fails(await mk("e5", { body: "x", media_url: GI(1), platform_opts: ["story"] }), 400, "platform_opts");
  // Hikâye: metin boş olabilir ("" saklanır), biçim özete girer
  const st = ok(await mk("s1", { media_url: GI(1), platform_opts: { format: "story" } })).body.job;
  assert.deepEqual([s.row(st.id).body, s.row(st.id).platform_opts, st.platform_opts], ["", STORY, { format: "story" }]);
  assert.equal(s.row(st.id).body_hash, sha(`instagram\n\n${GI(1)}\nig:${STORY}`));
  const stv = ok(await mk("s2", { body: "", media_url: GV(1), platform_opts: { format: "story" } })).body.job;
  assert.equal(stv.media_type, "video");
  fails(await mk("e6", { body: "", media_url: GI(1) }), 400, "body");
  fails(await mk("e7", { media_url: GI(1), platform_opts: { format: "post" } }), 400, "body");
  // Karusel: 2–10 https öğe; media_url = items[0], media_type onun uzantısından
  const items = [GV(1), GI(2), GI(3)];
  const car = ok(await mk("c1", { body: "Karusel", media_url: GI(9), platform_opts: { format: "carousel", items } })).body.job;
  assert.deepEqual([car.media_url, car.media_type, car.platform_opts], [GV(1), "video", { format: "carousel", items }]);
  const canon = JSON.stringify({ format: "carousel", items });
  assert.equal(s.row(car.id).body_hash, sha(`instagram\nKarusel\n${GV(1)}\nvideo\nig:${canon}`));
  for (const [rid, bad] of [["i1", [GI(1)]], ["i2", Array.from({ length: 11 }, (_, i) => GI(i))], ["i3", [GI(1), "http://cdn.example.com/b.jpg"]],
    ["i4", "x"], ["i5", [GI(1), null]], ["i6", [GI(1), `https://cdn.example.com/${"a".repeat(1000)}.jpg`]], ["i7", [GI(1), 5]], ["i8", undefined]]) {
    fails(await mk(rid, { body: "x", platform_opts: { format: "carousel", items: bad } }), 400, "ig_items");
  }
  ok(await mk("c10", { body: "x", platform_opts: { format: "carousel", items: Array.from({ length: 10 }, (_, i) => GI(i)) } }));
  // Saf işlev
  assert.deepEqual(cleanIgOpts(null, GI(1), "image"), { opts: null, media: GI(1), mediaType: "image" });
  assert.deepEqual(cleanIgOpts({ format: "post" }, GI(1), "image"), { opts: null, media: GI(1), mediaType: "image" });
  assert.deepEqual(cleanIgOpts({ format: "story" }, GV(1), "video"), { opts: STORY, media: GV(1), mediaType: "video" });
  assert.deepEqual(cleanIgOpts({ format: "carousel", items: [GI(1), GV(2)] }, null, "image"),
    { opts: JSON.stringify({ format: "carousel", items: [GI(1), GV(2)] }), media: GI(1), mediaType: "image" });
});

test("IG biçim düzenleme ve onay: kayıtlı biçim korunur, yenisi temizlenir; Hikâye metinsiz onaylanır; karusel öğeleri yeniden denetlenir", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const put = (id, body) => s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body });
  const items = [GI(1), GI(2)];
  const { id } = await igJob(s, u, { body: "K", platform_opts: { format: "carousel", items } }, { approve: false });
  // Biçim verilmeden düzenleme: biçim kalır, medya items[0]'a sabit
  const e1 = ok(await put(id, { body: "Yeni", media_url: GI(7) })).body.job;
  assert.deepEqual([e1.body, e1.media_url, e1.platform_opts], ["Yeni", GI(1), { format: "carousel", items }]);
  fails(await put(id, { platform_opts: { format: "carousel", items: [GI(1)] } }), 400, "ig_items");
  // Hikâye'ye geçiş: metin boşaltılabilir; özet değişir
  const h0 = s.row(id).body_hash;
  const e2 = ok(await put(id, { body: "", platform_opts: { format: "story" } })).body.job;
  assert.deepEqual([e2.body, s.row(id).platform_opts], ["", STORY]);
  assert.notEqual(s.row(id).body_hash, h0);
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
  assert.equal(s.row(id).state, "planlandi");
  // Biçim kaldırılınca (null) gövdesiz iş onaylanamaz; özet eski biçimsiz özetle aynı
  const { id: id2 } = await igJob(s, u, { media_url: GI(3), platform_opts: { format: "story" } }, { approve: false });
  ok(await put(id2, { platform_opts: null, body: "Metin" }));
  assert.deepEqual([s.row(id2).platform_opts, s.row(id2).body_hash], [null, sha(`instagram\nMetin\n${GI(3)}`)]);
  ok(await put(id2, { body: "", platform_opts: { format: "story" } }));
  ok(await put(id2, { platform_opts: null }));
  ok(await s.call("POST", `/publish/jobs/${id2}/submit`, { token: u.token }));
  fails(await s.call("POST", `/publish/jobs/${id2}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "body");
  // Kayıtlı biçim yeni medyayla yeniden doğrulanır: Hikâye video da olur
  const { id: id3 } = await igJob(s, u, { media_url: GI(4), platform_opts: { format: "story" } }, { approve: false });
  assert.equal(ok(await put(id3, { media_url: GV(4) })).body.job.media_type, "video");
  // Bozuk kayıtlı karusel (öğe sayısı) onayda 400 ig_items
  const { id: id4 } = await igJob(s, u, { body: "K", platform_opts: { format: "carousel", items } }, { approve: false });
  ok(await s.call("POST", `/publish/jobs/${id4}/submit`, { token: u.token }));
  s.db.prepare("UPDATE publish_jobs SET platform_opts = ? WHERE id = ?").run(JSON.stringify({ format: "carousel", items: [GI(1)] }), id4);
  fails(await s.call("POST", `/publish/jobs/${id4}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "ig_items");
});

test("IG Hikâye: STORIES konteyneri, caption yok; video status alanı; ERROR konteyneri atar (clear)", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const { id } = await igJob(s, u, { media_url: GI(1), platform_opts: { format: "story" } });
  const f = igFake();
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(forms(f), [{ media_type: "STORIES", image_url: GI(1), access_token: "tok-instagram-" + u.id }]);
  assert.equal(new URL(f.calls[2].url).searchParams.get("fields"), "status_code");
  assert.equal(new URLSearchParams(f.calls[3].body).get("creation_id"), "K1");
  // Video Hikâye ERROR: kod ayrıntısı + clear → container_id NULL (yeniden denemede yeni konteyner)
  const { id: v } = await igJob(s, u, { body: "not", media_url: GV(1), platform_opts: { format: "story" } });
  const g = fakeProvider([IG_LIMIT(), { body: { id: "S9" } }, { body: { status_code: "ERROR", status: "Error: 2207026" } }]);
  assert.deepEqual((await s.tick(g)).done, [{ id: v, to: "basarisiz", code: "ig_container_error:2207026" }]);
  assert.deepEqual(forms(g)[0], { media_type: "STORIES", video_url: GV(1), access_token: "tok-instagram-" + u.id });
  assert.equal(new URL(g.calls[2].url).searchParams.get("fields"), "status_code,status");
  assert.equal(s.row(v).container_id, null);
  // Sağlayıcı: eski yolda ERROR clear taşımaz
  const base = { account_external_id: "1789", body: "x", media_url: GI(1), media_type: "image", container_id: "C1" };
  const old = await instagram({ job: base, token: "t", f: fakeProvider([IG_LIMIT(), { body: { status_code: "EXPIRED" } }]), pollWait: 0 });
  assert.deepEqual(old, { to: "basarisiz", code: "ig_container_expired" });
  const neu = await instagram({ job: { ...base, platform_opts: STORY }, token: "t", f: fakeProvider([IG_LIMIT(), { body: { status_code: "EXPIRED" } }]), pollWait: 0 });
  assert.deepEqual(neu, { to: "basarisiz", code: "ig_container_expired", clear: true });
});

test("IG karusel: 10 görsel tek turda yayınlanır; istek sayısı ≤ jobCost", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const items = Array.from({ length: 10 }, (_, i) => GI(i));
  const { id } = await igJob(s, u, { body: "On görsel #karusel", platform_opts: { format: "carousel", items } });
  assert.equal(jobCost(s.row(id)), 16);
  const f = igFake();
  const r = await s.tick(f);
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  assert.ok(f.calls.length <= jobCost(s.row(id)), `${f.calls.length}`);
  assert.equal(f.calls.length, 14);
  assert.ok(r.d1 <= 50);
  const fs = forms(f);
  assert.deepEqual(fs.slice(0, 10).map(x => [x.image_url, x.is_carousel_item, x.caption]), items.map(x => [x, "true", undefined]));
  assert.deepEqual([fs[10].media_type, fs[10].children, fs[10].caption], ["CAROUSEL", "K1,K2,K3,K4,K5,K6,K7,K8,K9,K10", "On görsel #karusel"]);
  assert.equal(new URLSearchParams(f.calls.at(-1).body).get("creation_id"), "P1");
  assert.deepEqual([s.row(id).state, s.row(id).remote_id, s.row(id).container_id], ["yayinlandi", "M1", "P1"]);
});

test("IG karusel: 10 video 2+ turda (öğe başına tur başına 1 istek); her tur ≤ jobCost", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const items = Array.from({ length: 10 }, (_, i) => GV(i));
  const { id } = await igJob(s, u, { body: "Videolar", platform_opts: { format: "carousel", items } });
  const cost = jobCost(s.row(id));
  // Tur 1: 10 öğe oluşturulur, işlensin diye 60 sn sonra devam (deneme değil); ilerleme k: ile yazılır
  const f1 = igFake();
  const r1 = await s.tick(f1);
  assert.deepEqual(r1.done, [{ id, to: "planlandi", code: "ig_in_progress" }]);
  assert.equal(f1.calls.length, 11);
  assert.deepEqual(forms(f1).map(x => [x.media_type, x.video_url, x.is_carousel_item]), items.map(x => ["VIDEO", x, "true"]));
  const kids = Array.from({ length: 10 }, (_, i) => `K${i + 1}`).join(",");
  assert.deepEqual([s.row(id).container_id, s.row(id).attempts], [`k:${kids}`, 0]);
  near(s.inSec(id), 60);
  // Tur 2: K3 hâlâ işleniyor → yeniden 60 sn, yeni oluşturma yok, kayıt değişmez
  due(s, id);
  const f2 = igFake({ status: x => (x === "K3" ? "IN_PROGRESS" : "FINISHED") });
  assert.deepEqual((await s.tick(f2)).done, [{ id, to: "planlandi", code: "ig_in_progress" }]);
  assert.equal(f2.calls.length, 4);
  assert.equal(forms(f2).length, 0);
  assert.equal(s.row(id).container_id, `k:${kids}`);
  // Tur 3: hepsi bitti → ebeveyn (children sırayla), ebeveyn yoklaması video gibi (status alanı), yayın
  due(s, id);
  const f3 = igFake({ status: (x, n) => (x === "P1" && n === 1 ? "IN_PROGRESS" : "FINISHED") });
  assert.deepEqual((await s.tick(f3)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(f3.calls.length, 15);
  for (const f of [f1, f2, f3]) assert.ok(f.calls.length <= cost, `${f.calls.length} ≤ ${cost}`);
  assert.equal(forms(f3)[0].children, kids);
  assert.equal(new URL(f3.calls[12].url).pathname, "/v23.0/P1");
  assert.equal(new URL(f3.calls[12].url).searchParams.get("fields"), "status_code,status");
  assert.deepEqual([s.row(id).state, s.row(id).container_id], ["yayinlandi", "P1"]);
});

test("IG karusel: hata ilerlemeyi korur; öğe ERROR ve bozuk kayıt konteyneri atar; 401'de ilerleme yazılmaz", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const items = [GI(1), GI(2), GI(3)];
  const { id } = await igJob(s, u, { body: "Üç", platform_opts: { format: "carousel", items } });
  // K2 oluşturulurken ağ hatası: K1 kaydedilir, deneme sayılır
  const f1 = igFake({ create: k => (k === 2 ? { throw: "network" } : null) });
  assert.deepEqual((await s.tick(f1)).done, [{ id, to: "planlandi", code: "ig_network" }]);
  assert.deepEqual([s.row(id).container_id, s.row(id).attempts], ["k:K1", 1]);
  due(s, id);
  const f2 = igFake();
  assert.deepEqual((await s.tick(f2)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(forms(f2).map(x => x.image_url ?? x.children), [GI(2), GI(3), "K1,K1,K2"]);
  // Sağlayıcı birimi
  const base = { account_external_id: "1789", body: "x", media_url: GV(1), media_type: "video", platform_opts: JSON.stringify({ format: "carousel", items: [GV(1), GI(2)] }) };
  const run = async (job, responses) => {
    const saves = [];
    const f = fakeProvider(responses);
    const out = await instagram({ job: { ...base, ...job }, token: "t", f, pollWait: 0, saveContainer: async x => { saves.push(x); } });
    return { out, saves, calls: f.calls.length };
  };
  // Video öğe ERROR → basarisiz + clear (kayıt yazılmaz)
  const e = await run({ container_id: "k:K1,K2" }, [IG_LIMIT(), { body: { status_code: "ERROR", status: "Error 2207001" } }]);
  assert.deepEqual(e, { out: { to: "basarisiz", code: "ig_container_error:2207001", clear: true }, saves: [], calls: 2 });
  // Bozuk kayıt → planlandi (deneme) + clear, dış istek yalnız sınır
  for (const c of ["k:K1,K2,K3", "k:", "k:K1,,K2", "bad id!"]) {
    assert.deepEqual(await run({ container_id: c }, [IG_LIMIT()]),
      { out: { to: "planlandi", after: null, code: "ig_bad_container", attempt: true, clear: true }, saves: [], calls: 1 }, c);
  }
  // Düz kimlik = ebeveyn: doğrudan yoklama + yayın
  const p = await run({ container_id: "P7" }, [IG_LIMIT(), { body: { status_code: "FINISHED" } }, { body: { id: "M5" } }]);
  assert.deepEqual(p, { out: { to: "yayinlandi", remote_id: "M5" }, saves: [], calls: 3 });
  // 401 öğe oluştururken: auth döner, ilerleme yazılmaz (D1 bütçesi: çağrı başına tek kayıt)
  const a = await run({ container_id: null }, [IG_LIMIT(), { body: { id: "K1" } }, { status: 401, body: { error: { code: 190 } } }]);
  assert.equal(a.out.auth, true);
  assert.deepEqual(a.saves, []);
  // Ebeveyn kaydı tek: öğeler + ebeveyn aynı çağrıda → yalnız ebeveyn yazılır
  const g = await run({ container_id: null, platform_opts: JSON.stringify({ format: "carousel", items: [GI(1), GI(2)] }) },
    [IG_LIMIT(), { body: { id: "K1" } }, { body: { id: "K2" } }, { body: { id: "P1" } }, { body: { status_code: "FINISHED" } }, { body: { id: "M1" } }]);
  assert.deepEqual([g.out.to, g.saves], ["yayinlandi", ["P1"]]);
  // Bozuk öğe listesi sağlayıcıda: istek gitmeden basarisiz
  assert.deepEqual(await run({ platform_opts: JSON.stringify({ format: "carousel", items: [GI(1)] }) }, []), { out: { to: "basarisiz", code: "ig_items" }, saves: [], calls: 0 });
});

test("IG karusel yeniden deneme: k: ilerlemesi atılır (basarisiz ve kontrol; süresi geçmiş öğe döngüsü yok); ebeveyn kimliği eski kuralda", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const items = [GI(1), GI(2), GI(3)];
  const { id } = await igJob(s, u, { body: "Üç", platform_opts: { format: "carousel", items } });
  // Ebeveyn POST 400 (ör. süresi geçmiş öğe): öğeler k: ile kalır, iş basarisiz ig_400
  const bad = fakeProvider((url, init) => {
    if (url.includes("/content_publishing_limit?")) return IG_LIMIT();
    const q = new URLSearchParams(init.body);
    if (q.get("media_type") === "CAROUSEL") return { status: 400, body: { error: { code: 100 } } };
    return { body: { id: `K${items.indexOf(q.get("image_url")) + 1}` } };
  });
  assert.deepEqual((await s.tick(bad)).done, [{ id, to: "basarisiz", code: "ig_400" }]);
  assert.deepEqual([s.row(id).state, s.row(id).container_id], ["basarisiz", "k:K1,K2,K3"]);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).container_id, null);
  // Yeni tur öğeleri baştan kurar
  const g = igFake();
  assert.deepEqual((await s.tick(g)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(forms(g).map(x => x.image_url ?? x.children), [...items, "K1,K2,K3"]);
  // kontrol'de (ör. kira süresi doldu) k: kaydı da atılır: ebeveyn yok, yayın çağrısı yapılmamıştır
  s.db.prepare("UPDATE publish_jobs SET state = 'kontrol', last_error = 'lease_expired', container_id = 'k:K1,K2' WHERE id = ?").run(id);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).container_id, null);
  // Ebeveyn kurulmuş (düz kimlik) basarisiz iş: eski kural (ig_400'de konteyner kalır)
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', last_error = 'ig_400', container_id = 'P9' WHERE id = ?").run(id);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).container_id, "P9");
});

test("jobCost: IG karusel 6 + öğe; öteki her şey COST; bütçeye sığmayan karusel geri bırakılır", async () => {
  assert.equal(jobCost({ platform: "linkedin" }), 1);
  assert.equal(jobCost({ platform: "tiktok", platform_opts: "{}" }), 7);
  assert.equal(jobCost({ platform: "instagram", platform_opts: null }), 6);
  assert.equal(jobCost({ platform: "instagram", platform_opts: STORY }), 6);
  assert.equal(jobCost({ platform: "instagram", platform_opts: "{bozuk" }), 6);
  assert.equal(jobCost({ platform: "instagram", platform_opts: JSON.stringify({ format: "carousel", items: [GI(1), GI(2), GI(3)] }) }), 9);
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const { id } = await igJob(s, u, { body: "On", platform_opts: { format: "carousel", items: Array.from({ length: 10 }, (_, i) => GI(i)) } });
  const f = igFake();
  const r = await s.tick(f, { sub: 15 });
  assert.deepEqual([r.leased, r.done.length, f.calls.length], [1, 0, 0]);
  assert.deepEqual([s.row(id).state, s.lastEvent(id).note], ["planlandi", "budget"]);
});

// ---- YouTube (0033): Data API v3, sürdürülebilir yükleme (Shorts) ----

const { YT_UPLOAD, classifyYT } = await import("./publish-providers.js");
const { cleanYtOpts } = await import("./publish.js");
const YT_ON = { PUBLISH_PLATFORMS: "linkedin,instagram,tiktok,youtube", YOUTUBE_CLIENT_ID: "yt-id", YOUTUBE_CLIENT_SECRET: "yt-secret" };
const YT_READ = "https://www.googleapis.com/auth/youtube.readonly";
const YT_SCOPE = `${YT_READ} https://www.googleapis.com/auth/youtube.upload`;
const YT_SESSION = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=x";
const YT_TOKEN = "https://oauth2.googleapis.com/token";
const YT_VID = "dQw4w9WgXcQ";
// Sahte YouTube hatası (biçim DOĞRULANMALI: error.errors[0].reason)
const ytErr = (reason, status = 403) => ({ status, body: { error: { code: status, message: "sahte hata", errors: [{ reason, domain: "youtube.video" }] } } });
function ytFake(r = {}) {
  const q = {};
  const pick = (k, def) => {
    const v = r[k] ?? def;
    if (!Array.isArray(v)) return v;
    q[k] ??= [...v];
    return q[k].length > 1 ? q[k].shift() : q[k][0];
  };
  return fakeProvider(url => {
    if (url === VIDEO) return pick("media", MEDIA());
    if (url === YT_UPLOAD) return pick("init", { status: 200, headers: { location: YT_SESSION } });
    if (url === YT_SESSION) return pick("put", { status: 200, body: { id: YT_VID, snippet: { title: "x" } } });
    if (url === YT_TOKEN) return pick("token", { body: { access_token: "tok-yeni", expires_in: 3599, token_type: "Bearer" } });
    throw new Error(`beklenmeyen adres ${url}`);
  });
}
let ytSeq = 0;
// YouTube işi: oluştur (+ ayarlar), gönder, onayla
async function ytJob(s, u, o = {}) {
  const n = ++ytSeq;
  const body = { rid: o.rid ?? `yt-${n}`, platform: "youtube", body: o.body ?? `Shorts açıklaması ${n}`, media_url: o.media_url ?? VIDEO };
  if (o.opts !== null) body.platform_opts = o.opts ?? { title: `Kısa video ${n}`, made_for_kids: false };
  const id = ok(await s.call("POST", "/publish/jobs", { token: u.token, body })).body.job.id;
  if (o.approve === false) return id;
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
  return id;
}
async function ytSetup(extra = {}, o = {}) {
  const s = setup({ ...YT_ON, ...extra }, o);
  const u = s.user("y@x.co");
  const acc = await s.connect(u, "youtube", "UC-kanal-1", { scope: YT_SCOPE, ...o.conn });
  return { s, u, acc };
}
const ytRefresh = async (s, u, { rt = "rt-yt", expires = "+20 hours" } = {}) => s.db
  .prepare("UPDATE oauth_tokens SET refresh_token = ?, expires_at = datetime('now', ?) WHERE user_id = ? AND platform = 'youtube'")
  .run(await encrypt(s.env, rt), expires, u.id);
const ytShort = c => `${c.method} ${c.url === YT_UPLOAD ? "init" : c.url === YT_SESSION ? "put" : c.url === VIDEO ? "media" : c.url === YT_TOKEN ? "token" : c.url}`;

test("YouTube cleanYtOpts: başlık 1–100, < > yt_title, gizlilik varsayılanı public, made_for_kids varsayılansız, sabit anahtar sırası", () => {
  assert.equal(cleanYtOpts(null), null);
  assert.equal(cleanYtOpts(undefined), null);
  assert.equal(cleanYtOpts({}), JSON.stringify({ title: null, privacy_status: "public", made_for_kids: null }));
  assert.equal(cleanYtOpts({ made_for_kids: true, privacy_status: "unlisted", title: "  Başlık  " }),
    JSON.stringify({ title: "Başlık", privacy_status: "unlisted", made_for_kids: true }));
  assert.equal(JSON.parse(cleanYtOpts({ title: "   ", privacy_status: "" })).title, null);
  assert.equal(JSON.parse(cleanYtOpts({ title: "ğ".repeat(100) })).title.length, 100); // kod noktası sayılır
  for (const v of ["x", 1, [], { title: 5 }, { title: "a".repeat(101) }, { privacy_status: "herkes" }, { privacy_status: 1 },
    { made_for_kids: "false" }, { made_for_kids: 0 }]) {
    assert.throws(() => cleanYtOpts(v), badCode("platform_opts"), JSON.stringify(v));
  }
  assert.throws(() => cleanYtOpts({ title: "a <b>" }), badCode("yt_title"));
  assert.throws(() => cleanYtOpts({ title: "1 > 0" }), badCode("yt_title"));
});

test("YouTube uçları: kapı, yalnız video, başlık/çocuk beyanı yoksa yt_opts, 5000 sınırı, ayar değişince yeniden onay, kapsam, YT_ONIZLEME", async () => {
  // PUBLISH_PLATFORMS'ta youtube yok: 400 platform, listede yok
  {
    const s = setup(TT_ON);
    const u = s.user("a@x.co");
    await s.connect(u, "youtube", "UC-kanal-1", { scope: YT_SCOPE });
    fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "y1", platform: "youtube", body: "x", media_url: VIDEO, platform_opts: { title: "t", made_for_kids: false } } }), 400, "platform");
    assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.platforms, ["linkedin", "instagram", "tiktok"]);
  }
  const { s, u } = await ytSetup();
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.platforms, ["linkedin", "instagram", "tiktok", "youtube"]);
  const post = body => s.call("POST", "/publish/jobs", { token: u.token, body: { platform: "youtube", body: "Açıklama", ...body } });
  fails(await post({ rid: "g1", media_url: VIDEO, media_type: "image" }), 400, "media_type");
  fails(await post({ rid: "g2", media_url: "https://cdn.example.com/a.jpg" }), 400, "media_type");
  fails(await post({ rid: "g3", media_url: VIDEO, platform_opts: { title: "t", privacy_status: "gizli" } }), 400, "platform_opts");
  fails(await post({ rid: "g4", media_url: VIDEO, platform_opts: { title: "<script>" } }), 400, "yt_title");
  fails(await post({ rid: "g5", media_url: VIDEO, body: "a".repeat(5001), platform_opts: { title: "t", made_for_kids: false } }), 400, "too_long");
  assert.equal(ok(await post({ rid: "g6", media_url: VIDEO, body: "a".repeat(5000), platform_opts: { title: "t", made_for_kids: false } })).body.job.media_type, "video");
  // Açıklama sınırı UTF-8 bayt: 2500 "ş" = 5000 bayt geçer, 2501 "ş" too_long; < > yt_description
  ok(await post({ rid: "g6b", media_url: VIDEO, body: "ş".repeat(2500), platform_opts: { title: "t", made_for_kids: false } }));
  fails(await post({ rid: "g6c", media_url: VIDEO, body: "ş".repeat(2501), platform_opts: { title: "t", made_for_kids: false } }), 400, "too_long");
  fails(await post({ rid: "g6d", media_url: VIDEO, body: "a < b", platform_opts: { title: "t", made_for_kids: false } }), 400, "yt_description");
  fails(await post({ rid: "g6e", media_url: VIDEO, body: "a > b", platform_opts: { title: "t", made_for_kids: false } }), 400, "yt_description");
  // Başlıksız taslak açılır, gönderilemez (yt_opts)
  const j = ok(await post({ rid: "g7", media_url: VIDEO })).body.job;
  assert.equal(j.platform_opts, null);
  fails(await s.call("POST", `/publish/jobs/${j.id}/submit`, { token: u.token }), 400, "yt_opts");
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { title: "Başlık" } } }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/submit`, { token: u.token }), 400, "yt_opts"); // made_for_kids yok
  const e1 = ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { title: "Başlık", made_for_kids: false } } })).body.job;
  assert.deepEqual(e1.platform_opts, { title: "Başlık", privacy_status: "public", made_for_kids: false });
  ok(await s.call("POST", `/publish/jobs/${j.id}/submit`, { token: u.token }));
  // Onay anında da beyan zorunlu (gönderilmiş işte ayar sonradan silinirse)
  s.db.prepare("UPDATE publish_jobs SET platform_opts = ? WHERE id = ?").run(JSON.stringify({ title: "Başlık", privacy_status: "public", made_for_kids: null }), j.id);
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "yt_opts");
  const e2 = ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { title: "Başlık", made_for_kids: false } } })).body.job;
  assert.equal(e2.state, "onay_bekliyor");
  assert.equal(ok(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } })).body.job.state, "planlandi");
  const h1 = s.row(j.id).body_hash;
  // Onaydan sonra gizlilik değişirse özet değişir, onay düşer
  const e3 = ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { platform_opts: { title: "Başlık", made_for_kids: false, privacy_status: "private" } } })).body.job;
  assert.equal(e3.state, "onay_bekliyor");
  assert.notEqual(s.row(j.id).body_hash, h1);
  assert.equal(s.row(j.id).approved_hash, null);
  // Ayar verilmeden düzenleme eski ayarı korur; görünümde ayarlar nesne
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { body: "Yeni açıklama" } }));
  assert.equal(JSON.parse(s.row(j.id).platform_opts).privacy_status, "private");
  const v = ok(await s.call("GET", `/publish/jobs/${j.id}`, { token: u.token })).body.job;
  assert.deepEqual(v.platform_opts, { title: "Başlık", privacy_status: "private", made_for_kids: false });
  // Medyasız onay yok
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { media_url: null } }));
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 400, "media_url");
  ok(await s.call("PUT", `/publish/jobs/${j.id}`, { token: u.token, body: { media_url: VIDEO } }));
  // Yalnız okuma kapsamı: 409 reconnect_required
  const r = s.user("r@x.co");
  await s.connect(r, "youtube", "UC-kanal-2", { scope: YT_READ });
  const rj = await ytJob(s, r, { approve: false });
  ok(await s.call("POST", `/publish/jobs/${rj}/submit`, { token: r.token }));
  fails(await s.call("POST", `/publish/jobs/${rj}/approve`, { token: r.token, body: { run_at: isoAgo(60) } }), 409, "reconnect_required");
  // YT_ONIZLEME: listede olmayana YouTube kapalı, TikTok etkilenmez
  const e = { ...s.env, YT_ONIZLEME: "99999" };
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token, e })).body.platforms, ["linkedin", "instagram", "tiktok"]);
  fails(await s.call("POST", "/publish/jobs", { token: u.token, e, body: { rid: "g9", platform: "youtube", body: "x", media_url: VIDEO } }), 400, "platform");
  fails(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, e, body: { run_at: isoAgo(60) } }), 400, "platform");
  const eIn = { ...s.env, YT_ONIZLEME: ` 99999 , ${u.id} ` };
  assert.deepEqual(ok(await s.call("GET", "/publish/jobs", { token: u.token, e: eIn })).body.platforms, ["linkedin", "instagram", "tiktok", "youtube"]);
  ok(await s.call("POST", `/publish/jobs/${j.id}/approve`, { token: u.token, e: eIn, body: { run_at: isoAgo(60) } }));
});

test("YouTube tur: medya GET → init POST (snippet+status, X-Upload-*) → Location'a akışlı PUT; video kimliği remote_id", async () => {
  const { s, u } = await ytSetup();
  const id = await ytJob(s, u, { body: "Açıklama #shorts", opts: { title: "İlk Shorts", made_for_kids: false, privacy_status: "unlisted" } });
  const f = ytFake();
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f.calls.map(ytShort), ["GET media", "POST init", "PUT put"]);
  const [media, init, put] = f.calls;
  assert.equal(media.headers.authorization, undefined, "medya isteğine token gitmez");
  assert.equal(init.headers.authorization, `Bearer tok-youtube-${u.id}`);
  assert.equal(init.headers["x-upload-content-type"], "video/mp4");
  assert.equal(init.headers["x-upload-content-length"], "1000");
  assert.deepEqual(JSON.parse(init.body), {
    snippet: { title: "İlk Shorts", description: "Açıklama #shorts", categoryId: "22" },
    status: { privacyStatus: "unlisted", selfDeclaredMadeForKids: false },
  });
  assert.equal(put.headers.authorization, `Bearer tok-youtube-${u.id}`);
  assert.equal(put.headers["content-type"], "video/mp4");
  assert.equal(put.headers["content-length"], "1000");
  assert.equal(put.body, "v".repeat(1000));
  const row = s.row(id);
  assert.deepEqual([row.state, row.remote_id, row.attempts], ["yayinlandi", YT_VID, 0]);
  // Gizlilik verilmezse public; çocuklara özel beyanı olduğu gibi gider
  const id2 = await ytJob(s, u, { opts: { title: "İkinci", made_for_kids: true } });
  const f2 = ytFake({ put: { status: 201, body: { id: "abc_DEF-12" } } });
  assert.deepEqual((await s.tick(f2)).done, [{ id: id2, to: "yayinlandi", code: null }]);
  assert.deepEqual(JSON.parse(f2.calls[1].body).status, { privacyStatus: "public", selfDeclaredMadeForKids: true });
  assert.equal(s.row(id2).remote_id, "abc_DEF-12");
  // YouTube gizliliği kilitlediyse (denetimsiz proje: private) iş yayınlandı, kimlik kalır, durum notu yt_private_locked
  const id3 = await ytJob(s, u, { opts: { title: "Üçüncü", made_for_kids: false } });
  const f3 = ytFake({ put: { status: 200, body: { id: "kilitli_123", status: { privacyStatus: "private" } } } });
  assert.deepEqual((await s.tick(f3)).done, [{ id: id3, to: "yayinlandi", code: "yt_private_locked" }]);
  assert.deepEqual([s.row(id3).state, s.row(id3).remote_id, s.row(id3).last_error], ["yayinlandi", "kilitli_123", "yt_private_locked"]);
  // İstenen gizlilikle aynıysa not yok
  const id4 = await ytJob(s, u, { opts: { title: "Dördüncü", made_for_kids: false, privacy_status: "private" } });
  const f4 = ytFake({ put: { status: 200, body: { id: "ozel_1234", status: { privacyStatus: "private" } } } });
  assert.deepEqual((await s.tick(f4)).done, [{ id: id4, to: "yayinlandi", code: null }]);
});

test("YouTube kota/sınır: 403 quotaExceeded ve uploadLimitExceeded 1 sa sonra (deneme sayılmaz), Retry-After öncelikli, hız sınırı üstel", async () => {
  const { s, u } = await ytSetup();
  const run = async (r, check) => {
    const id = await ytJob(s, u);
    const f = ytFake(r);
    const out = (await s.tick(f)).done[0];
    const row = s.row(id), wait = s.inSec(id);
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id);
    return { out, row, wait, calls: f.calls.map(ytShort), id };
  };
  let x = await run({ init: ytErr("quotaExceeded") });
  assert.deepEqual(x.out, { id: x.id, to: "planlandi", code: "yt_quotaexceeded" });
  assert.deepEqual(x.calls, ["GET media", "POST init"]);
  assert.equal(x.row.attempts, 0);
  near(x.wait, 3600);
  x = await run({ put: ytErr("uploadLimitExceeded") });
  assert.deepEqual([x.out.to, x.out.code, x.row.attempts], ["planlandi", "yt_uploadlimitexceeded", 0]);
  near(x.wait, 3600);
  x = await run({ init: { ...ytErr("quotaExceeded"), headers: { "retry-after": "120" } } });
  near(x.wait, 120);
  x = await run({ init: ytErr("rateLimitExceeded") });
  assert.deepEqual([x.out.code, x.row.attempts], ["yt_ratelimitexceeded", 0]);
  assert.ok(x.wait > 0 && x.wait < 3600, String(x.wait));
  x = await run({ init: { status: 429 } });
  assert.deepEqual([x.out.to, x.out.code], ["planlandi", "yt_429"]);
  // Sınıflandırıcı doğrudan
  // 403 izin yok/forbidden: yeniden bağlan
  assert.deepEqual(classifyYT(403, ytErr("forbidden").body), { to: "basarisiz", code: "reconnect" });
  assert.deepEqual(classifyYT(403, ytErr("insufficientPermissions").body), { to: "basarisiz", code: "reconnect" });
  assert.deepEqual(classifyYT(400, ytErr("invalidTitle", 400).body), { to: "basarisiz", code: "yt_invalidtitle" });
  assert.deepEqual(classifyYT(401, ytErr("youtubeSignupRequired", 401).body), { to: "basarisiz", code: "yt_youtubesignuprequired" });
  assert.deepEqual(classifyYT(401, null), { auth: true });
  assert.deepEqual(classifyYT(503, null, null, false), { to: "planlandi", after: null, code: "yt_503", attempt: true });
  assert.deepEqual(classifyYT(503, null, null, true), { to: "kontrol", code: "yt_upload_503" });
  assert.deepEqual(classifyYT(308, null, null, true), { to: "kontrol", code: "yt_upload_308" });
});

test("YouTube hatalar: PUT ağ/5xx → kontrol (yeniden yüklenmez), 4xx basarisiz, init ağ/5xx ve kötü Location planlandi, medya hataları", async () => {
  const { s, u } = await ytSetup();
  const run = async (r, o) => {
    const id = await ytJob(s, u, o);
    const f = typeof r === "function" ? r : ytFake(r);
    const out = (await s.tick(f)).done[0];
    const row = s.row(id);
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id); // devre kesiciye takılmasın
    return { out, row, calls: f.calls.map(ytShort), id };
  };
  let x = await run({ put: { throw: true } });
  assert.deepEqual([x.out.to, x.out.code], ["kontrol", "yt_upload_network"]);
  assert.deepEqual(x.calls, ["GET media", "POST init", "PUT put"]);
  x = await run({ put: { status: 503 } });
  assert.deepEqual([x.out.to, x.out.code], ["kontrol", "yt_upload_503"]);
  x = await run({ put: { status: 200, body: { id: "bozuk kimlik!" } } });
  assert.deepEqual([x.out.to, x.out.code], ["kontrol", "yt_bad_response"]);
  x = await run({ put: ytErr("invalidTitle", 400) });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "yt_invalidtitle"]);
  x = await run({ init: ytErr("invalidCategoryId", 400) });
  assert.deepEqual([x.out.to, x.out.code], ["basarisiz", "yt_invalidcategoryid"]);
  x = await run({ init: { throw: true } });
  assert.deepEqual([x.out.to, x.out.code, x.row.attempts], ["planlandi", "yt_network", 1]);
  x = await run({ init: { status: 500 } });
  assert.deepEqual([x.out.to, x.out.code, x.row.attempts], ["planlandi", "yt_500", 1]);
  // Location yok ya da Google dışı: token başka adrese gitmez
  for (const location of [undefined, "http://www.googleapis.com/upload/x", "https://evil.example.com/upload", "https://googleapis.com.evil.io/u"]) {
    x = await run({ init: { status: 200, headers: location ? { location } : {} } });
    assert.deepEqual([x.out.to, x.out.code], ["planlandi", "yt_bad_response"], String(location));
    assert.deepEqual(x.calls, ["GET media", "POST init"]);
  }
  x = await run({ media: { status: 404 } });
  assert.deepEqual([x.out.to, x.out.code, x.calls], ["basarisiz", "yt_media_404", ["GET media"]]);
  x = await run({ media: { body: "v", headers: { "content-type": "video/mp4" } } });
  assert.equal(x.out.code, "yt_media_length");
  // kontrol'deki iş yeniden denenirse (kullanıcı Studio'ya baktı) yeni yükleme yapılır
  const k = await ytJob(s, u);
  await s.tick(ytFake({ put: { throw: true } }));
  assert.equal(s.row(k).state, "kontrol");
  ok(await s.call("POST", `/publish/jobs/${k}/retry`, { token: u.token, body: {} }));
  const f = ytFake();
  assert.deepEqual((await s.tick(f)).done, [{ id: k, to: "yayinlandi", code: null }]);
  assert.deepEqual(f.calls.map(ytShort), ["GET media", "POST init", "PUT put"]);
});

test("YouTube token: 401'de bir kez yenile-dene (Google token ucu, refresh_token korunur), son 10 dk'da önden yenilenir, ikinci 401 reconnect", async () => {
  const { s, u } = await ytSetup();
  await ytRefresh(s, u);
  const id = await ytJob(s, u);
  const f = ytFake({ init: [{ status: 401, body: { error: { code: 401, errors: [{ reason: "authError" }] } } }, { status: 200, headers: { location: YT_SESSION } }] });
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f.calls.map(ytShort), ["GET media", "POST init", "POST token", "GET media", "POST init", "PUT put"]);
  const form = Object.fromEntries(new URLSearchParams(f.calls[2].body));
  assert.deepEqual([form.client_id, form.client_secret, form.grant_type, form.refresh_token], ["yt-id", "yt-secret", "refresh_token", "rt-yt"]);
  assert.equal(f.calls[4].headers.authorization, "Bearer tok-yeni");
  assert.equal(f.calls[5].headers.authorization, "Bearer tok-yeni");
  const t = s.db.prepare("SELECT access_token, refresh_token FROM oauth_tokens WHERE user_id = ? AND platform = 'youtube'").get(u.id);
  assert.equal(await decrypt(s.env, t.access_token), "tok-yeni");
  assert.equal(await decrypt(s.env, t.refresh_token), "rt-yt"); // Google yenilemede refresh_token göndermez
  // Bitmesine 10 dk'dan az kalan token önden yenilenir
  await ytRefresh(s, u, { expires: "+5 minutes" });
  const id2 = await ytJob(s, u);
  const f2 = ytFake();
  assert.deepEqual((await s.tick(f2)).done, [{ id: id2, to: "yayinlandi", code: null }]);
  assert.deepEqual(f2.calls.map(ytShort), ["POST token", "GET media", "POST init", "PUT put"]);
  // Yenilemeden sonra da 401: reconnect
  await ytRefresh(s, u);
  const id3 = await ytJob(s, u);
  const f3 = ytFake({ init: { status: 401 } });
  assert.deepEqual((await s.tick(f3)).done, [{ id: id3, to: "basarisiz", code: "reconnect" }]);
  // Yenileme kalıcı reddedilirse (invalid_grant) reconnect
  await ytRefresh(s, u);
  s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(id3);
  const id4 = await ytJob(s, u);
  const f4 = ytFake({ init: { status: 401 }, token: { status: 400, body: { error: "invalid_grant" } } });
  assert.deepEqual((await s.tick(f4)).done, [{ id: id4, to: "basarisiz", code: "reconnect" }]);
});

test("YouTube kira kapıları: PUBLISH_PLATFORMS'ta yoksa, YT_ONIZLEME dışındaysa ya da yazma kapsamı düştüyse kiralanmaz (0 dış istek)", async () => {
  const { s, u } = await ytSetup();
  const id = await ytJob(s, u);
  const f = fakeProvider([]);
  assert.equal((await s.tick(f, {}, { ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram,tiktok" })).leased, 0);
  assert.equal((await s.tick(f, {}, { ...s.env, YT_ONIZLEME: "99999" })).leased, 0);
  assert.equal(f.calls.length, 0);
  assert.equal(s.row(id).state, "planlandi");
  // TT_ONIZLEME YouTube'u etkilemez
  const f2 = ytFake();
  assert.deepEqual((await s.tick(f2, {}, { ...s.env, TT_ONIZLEME: "99999", YT_ONIZLEME: `99999,${u.id}` })).done, [{ id, to: "yayinlandi", code: null }]);
  const id2 = await ytJob(s, u);
  s.db.prepare("UPDATE oauth_tokens SET scope = ? WHERE user_id = ? AND platform = 'youtube'").run(YT_READ, u.id);
  assert.equal((await s.tick(fakeProvider([]))).leased, 0);
  assert.equal(s.row(id2).state, "planlandi");
});

test("0033 uygulanmadan (0027 durumu): veri korunur (platform_opts dahil), olaylar kalır, yedek tablo silinir; sonra YouTube işi açılır", async () => {
  const s = setup(YT_ON, { old: true });
  s.db.exec(TIKTOK_SQL);
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "li-1");
  await s.connect(u, "tiktok", "tt-open-1", { scope: TT_SCOPE });
  await s.connect(u, "youtube", "UC-kanal-1", { scope: YT_SCOPE });
  const li = await s.job(u, "linkedin");
  const tj = await ttJob(s, u);
  // 0027 tablosunda youtube CHECK'e takılır
  const err = console.error;
  console.error = () => {};
  try {
    const r = await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "y0", platform: "youtube", body: "x", media_url: VIDEO, platform_opts: { title: "t", made_for_kids: false } } });
    assert.notEqual(r.status, 200);
  } finally { console.error = err; }
  const before = s.db.prepare("SELECT * FROM publish_jobs ORDER BY id").all().map(x => ({ ...x }));
  const ev = s.db.prepare("SELECT * FROM publish_events ORDER BY id").all().map(x => ({ ...x }));
  assert.ok(before.length === 2 && ev.length >= 4);
  assert.ok(before.find(x => x.id === tj).platform_opts);
  s.db.exec(YOUTUBE_SQL);
  assert.deepEqual(s.db.prepare("SELECT * FROM publish_jobs ORDER BY id").all().map(x => ({ ...x })), before);
  assert.deepEqual(s.db.prepare("SELECT * FROM publish_events ORDER BY id").all().map(x => ({ ...x })), ev);
  assert.equal(s.db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = 'publish_events_yedek'").get().n, 0);
  assert.deepEqual(s.db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'publish_jobs' AND name IN ('publish_due', 'publish_user') ORDER BY name").all().map(x => x.name), ["publish_due", "publish_user"]);
  const yj = await ytJob(s, u);
  assert.equal(JSON.parse(s.row(yj).platform_opts).made_for_kids, false);
  assert.ok(s.row(li).id && s.row(tj).id);
  // CHECK: YouTube metni 5000'e kadar, LinkedIn 3000, TikTok 2200
  assert.throws(() => s.db.prepare("UPDATE publish_jobs SET body = ? WHERE id = ?").run("a".repeat(5001), yj));
  s.db.prepare("UPDATE publish_jobs SET body = ? WHERE id = ?").run("a".repeat(5000), yj);
  assert.throws(() => s.db.prepare("UPDATE publish_jobs SET body = ? WHERE id = ?").run("a".repeat(2201), tj));
});

test("startOAuth YouTube: youtube.upload yalnız açık istekle (opt-in) ve kapı açıkken; verilmiş yazma izni yeniden bağlamada kalır", async () => {
  const { startOAuth, authorizeUrl } = await import("./oauth.js");
  const scopeOf = url => new URL(url).searchParams.get("scope");
  const base = scopeOf(authorizeUrl(YT_ON, "youtube", "s", "https://r"));
  assert.equal(base.includes("youtube.upload"), false);
  const s = setup(YT_ON);
  const u = s.user("a@x.co");
  const go = (izin, env = s.env, site = SITE) => startOAuth(env, u.id, "youtube", { api: "https://forms.test", origin: ORIGIN, site, user: {} }, izin).then(scopeOf);
  const up = `${base} https://www.googleapis.com/auth/youtube.upload`;
  assert.equal(await go(undefined), base); // brandcorner ve eski istemci: yalnız okuma
  assert.equal(await go([]), base);
  assert.equal(await go(["dm"]), base);
  assert.equal(await go(["yayin"]), up);
  assert.equal(await go(["yayin"], { ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram,tiktok" }), base);
  assert.equal(await go(["yayin"], { ...s.env, YT_ONIZLEME: "99999" }), base);
  assert.equal(await go(["yayin"], { ...s.env, YT_ONIZLEME: String(u.id) }), up);
  assert.equal(await go(["yayin"], s.env, "saascorner.co"), base);
  await s.connect(u, "youtube", "UC-kanal-1", { scope: YT_SCOPE });
  assert.equal(await go([]), up);
});

test("listConnections YouTube: bağlı değilken izin yalnız yayın kapısı açıkken (YT_ONIZLEME dahil); bağlanınca verildi", async () => {
  const { listConnections } = await import("./oauth.js");
  const s = setup(YT_ON);
  const u = s.user("a@x.co");
  const yt = async (env = s.env, site = SITE) => (await listConnections(env, u.id, "brand", site)).find(x => x.platform === "youtube");
  const ac = { yayin: { acik: true, verildi: false } };
  assert.deepEqual((await yt()).izin, ac);
  assert.equal((await yt()).status, "available");
  assert.equal((await yt(s.env, "saascorner.co")).izin, undefined);
  assert.equal((await yt({ ...s.env, PUBLISH_PLATFORMS: "linkedin,instagram,tiktok" })).izin, undefined);
  assert.equal((await yt({ ...s.env, PUBLISH_ENABLED: "" })).izin, undefined);
  assert.equal((await yt({ ...s.env, YT_ONIZLEME: "99999" })).izin, undefined);
  assert.deepEqual((await yt({ ...s.env, YT_ONIZLEME: String(u.id) })).izin, ac);
  await s.connect(u, "youtube", "UC-kanal-1", { scope: YT_SCOPE });
  assert.deepEqual((await yt()).izin, { yayin: { acik: true, verildi: true } });
});

// ---- LinkedIn medya: görsel, çoklu görsel, belge, video (Images/Documents/Videos API; biçimler DOĞRULANMALI) ----

const { linkedin: liProvider, liFormat, liCost, LI_VIDEO_MAX, LI_VIDEO_MIN, LI_PROCESSING_MAX } = await import("./publish-providers.js");
// En küçük geçerli video gövdesi (LI_VIDEO_MIN); ilk 4 bayt "0123" parça kontrolü için
const VB = (n = LI_VIDEO_MIN) => "0123" + "x".repeat(n - 4);
const LI_JOB = (o = {}) => ({ id: 1, platform: "linkedin", account_external_id: "aa", body: "Metin", media_url: null, media_type: "image", platform_opts: null, container_id: null, ...o });
const bytesRes = (text, o = {}) => ({ body: text, headers: { "content-length": String(o.length ?? text.length), ...(o.type && { "content-type": o.type }) } });
const liInitRes = (kind, urn, up = `https://up.example/${urn.split(":").pop()}`) => ({ body: { value: { uploadUrl: up, [kind]: urn } } });
const postBody = f => JSON.parse(f.calls.find(c => c.url === `${LI}/rest/posts`).body);
// Sağlayıcıyı doğrudan çağırır (tick dışı): kaydedilen ilerleme job.container_id'ye yazılır
const liRun = async (job, f, o = {}) => {
  const saved = [];
  const out = await liProvider({ job, token: "tok", f, saveContainer: async id => { saved.push(id); job.container_id = id; }, ...o });
  return { out, saved };
};

test("LinkedIn biçim doğrulaması: image/multi_image/video/document, li_opts/li_items/li_title/media_type/media_url; liste li_formats + media_mimes", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  const mk = (rid, o) => s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform: "linkedin", body: "Gövde", ...o } });
  const img = ok(await mk("i", { media_url: "https://cdn.example.com/a.png", platform_opts: { format: "image", alt: " Alt metin " } })).body.job;
  assert.deepEqual(JSON.parse(s.row(img.id).platform_opts), { format: "image", alt: "Alt metin" });
  assert.equal(img.media_type, "image");
  const items = ["https://cdn.example.com/1.jpg", "https://cdn.example.com/2.gif"];
  const multi = ok(await mk("m", { platform_opts: { format: "multi_image", items } })).body.job;
  assert.equal(multi.media_url, items[0]);
  assert.deepEqual(JSON.parse(s.row(multi.id).platform_opts), { format: "multi_image", items });
  fails(await mk("m1", { platform_opts: { format: "multi_image", items: [items[0]] } }), 400, "li_items");
  fails(await mk("m2", { platform_opts: { format: "multi_image", items: [items[0], "https://cdn.example.com/b.pdf"] } }), 400, "li_items");
  fails(await mk("m3", { platform_opts: { format: "multi_image", items: Array.from({ length: 11 }, (_, i) => `https://cdn.example.com/${i}.jpg`) } }), 400, "li_items");
  const doc = ok(await mk("d", { media_url: "https://cdn.example.com/rapor.pdf", platform_opts: { format: "document", title: "Rapor 2026" } })).body.job;
  assert.deepEqual(JSON.parse(s.row(doc.id).platform_opts), { format: "document", title: "Rapor 2026" });
  fails(await mk("d1", { media_url: "https://cdn.example.com/rapor.pdf", platform_opts: { format: "document" } }), 400, "li_title");
  fails(await mk("d2", { media_url: "https://cdn.example.com/rapor.pdf", platform_opts: { format: "document", title: "<b>" } }), 400, "li_title");
  fails(await mk("d3", { media_url: "https://cdn.example.com/a.jpg", platform_opts: { format: "document", title: "T" } }), 400, "media_type");
  const vid = ok(await mk("v", { media_url: "https://cdn.example.com/k.mp4", platform_opts: { format: "video", title: "Klip" } })).body.job;
  assert.equal(vid.media_type, "video");
  fails(await mk("v1", { media_url: "https://cdn.example.com/k.webm", platform_opts: { format: "video" } }), 400, "media_type");
  fails(await mk("v2", { platform_opts: { format: "video" } }), 400, "media_url");
  fails(await mk("x1", { media_url: "https://cdn.example.com/a.jpg", platform_opts: { format: "carousel" } }), 400, "li_opts");
  fails(await mk("x2", { media_url: "https://cdn.example.com/a.jpg", platform_opts: [] }), 400, "li_opts");
  fails(await mk("x3", { media_url: "https://cdn.example.com/a.jpg", platform_opts: { format: "image", alt: 5 } }), 400, "li_opts");
  // text: medya atılır, opts yok, özet eski metin işiyle aynı
  const txt = ok(await mk("t", { media_url: "https://cdn.example.com/a.jpg", platform_opts: { format: "text" } })).body.job;
  assert.deepEqual([txt.media_url, s.row(txt.id).platform_opts, s.row(txt.id).body_hash], [null, null, sha("linkedin\nGövde\n")]);
  // biçimli iş özeti biçimsizinden farklı (onay biçim değişince düşer)
  const plain = ok(await mk("p", { media_url: "https://cdn.example.com/a.png" })).body.job;
  assert.notEqual(s.row(plain.id).body_hash, s.row(img.id).body_hash);
  const l = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body;
  assert.deepEqual(l.li_formats, ["image", "multi_image", "video", "document"]);
  assert.ok(l.media_mimes.includes("application/pdf") && l.media_mimes.includes("image/png"), JSON.stringify(l.media_mimes));
});

test("LinkedIn liFormat ve jobCost: metin 1, görsel 4/1, çoklu 3×kalan+1, belge 3/2, video COST/2; biçimsiz eski iş metin", () => {
  const opts = o => JSON.stringify(o);
  assert.equal(liFormat(LI_JOB()), "text");
  // Biçimsiz (platform_opts null) eski iş medya taşısa da metin: onaylı eski işler eskisi gibi gider
  assert.equal(liFormat(LI_JOB({ media_url: "https://x/a.jpg" })), "text");
  assert.equal(liFormat(LI_JOB({ media_url: "https://x/a.mp4", media_type: "video" })), "text");
  assert.equal(jobCost(LI_JOB({ media_url: "https://x/a.jpg" })), 1);
  assert.equal(liFormat(LI_JOB({ media_url: "https://x/a.jpg", platform_opts: opts({ format: "image" }) })), "image");
  assert.equal(liFormat(LI_JOB({ media_url: "https://x/a.pdf", platform_opts: opts({ format: "document", title: "T" }) })), "document");
  assert.equal(jobCost(LI_JOB()), 1);
  const img = { media_url: "https://x/a.jpg", platform_opts: opts({ format: "image" }) };
  assert.equal(jobCost(LI_JOB(img)), 4);
  assert.equal(jobCost(LI_JOB({ ...img, container_id: "li:i:urn:li:image:A" })), 1);
  const multi = { media_url: "https://x/1.jpg", platform_opts: opts({ format: "multi_image", items: ["https://x/1.jpg", "https://x/2.jpg", "https://x/3.jpg"] }) };
  assert.equal(jobCost(LI_JOB(multi)), 10);
  assert.equal(jobCost(LI_JOB({ ...multi, container_id: "li:i:urn:li:image:A" })), 7);
  assert.equal(jobCost(LI_JOB({ ...multi, container_id: "li:i:urn:li:image:A,urn:li:image:B,urn:li:image:C" })), 1);
  // En az maliyet (ön kontrol): çoklu görsel tur başına en az bir öğe (3), son öğe gönderiyle (4); bölünemeyenler aynı
  assert.equal(jobCost(LI_JOB(multi), true), 3);
  assert.equal(jobCost(LI_JOB({ ...multi, container_id: "li:i:urn:li:image:A,urn:li:image:B" }), true), 4);
  assert.equal(jobCost(LI_JOB(img), true), 4);
  const doc = { media_url: "https://x/a.pdf", platform_opts: opts({ format: "document", title: "T" }) };
  assert.deepEqual([jobCost(LI_JOB(doc)), jobCost(LI_JOB({ ...doc, container_id: "li:d:urn:li:document:D" }))], [3, 2]);
  const vid = { media_url: "https://x/a.mp4", media_type: "video", platform_opts: opts({ format: "video" }) };
  assert.deepEqual([jobCost(LI_JOB(vid)), jobCost(LI_JOB({ ...vid, container_id: "li:v:urn:li:video:V" }))], [COST.linkedin, 2]);
  assert.equal(liCost(LI_JOB(vid)), 9);
  assert.equal(jobCost(LI_JOB(vid), true), COST.linkedin);
  // En pahalı LinkedIn işi (10 görsel) tek tur bütçesine (50) sığar
  assert.ok(jobCost(LI_JOB({ media_url: "https://x/1.jpg", platform_opts: opts({ format: "multi_image", items: Array.from({ length: 10 }, (_, i) => `https://x/${i}.jpg`) }) })) <= 50);
});

test("LinkedIn metin işi: istek gövdesi eskisiyle birebir (content yok), medyasız biçimsiz iş tek çağrı", async () => {
  const f = fakeProvider([LI_OK()]);
  const { out, saved } = await liRun(LI_JOB({ body: "Merhaba (dünya)" }), f);
  assert.deepEqual(out, { to: "yayinlandi", remote_id: "urn:li:share:7001" });
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].body, JSON.stringify({
    author: "urn:li:person:aa", commentary: liEscape("Merhaba (dünya)"), visibility: "PUBLIC",
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false,
  }));
  assert.deepEqual(saved, []);
  // Biçimsiz eski iş medya adresi taşısa da (görsel ya da video, kayıtlı ilerlemeyle bile) yalnız metin: tek çağrı, content yok
  for (const o of [{ media_url: "https://x/a.jpg" }, { media_url: "https://x/a.webp" }, { media_url: "https://x/k.mp4", media_type: "video", container_id: "li:v:urn:li:video:V9" }]) {
    const g = fakeProvider([LI_OK()]);
    assert.equal((await liRun(LI_JOB(o), g)).out.to, "yayinlandi", o.media_url);
    assert.equal(g.calls.length, 1);
    assert.equal(postBody(g).content, undefined);
  }
});

test("LinkedIn gönderi 400/422: medya işleniyor iletisi → yeniden (deneme); öteki kalıcı, LinkedIn kodu izde", async () => {
  const img = () => LI_JOB({ media_url: "https://x/a.jpg", platform_opts: JSON.stringify({ format: "image" }), container_id: "li:i:urn:li:image:A" });
  const post = async (job, res) => (await liRun(job, fakeProvider([res]))).out;
  assert.deepEqual(await post(img(), { status: 422, body: { message: "Media asset is still processing", status: 422 } }), { to: "planlandi", after: 120, code: "li_post_422", attempt: true });
  assert.deepEqual(await post(img(), { status: 400, body: { message: "Image urn:li:image:A is not yet available" } }), { to: "planlandi", after: 120, code: "li_post_400", attempt: true });
  assert.deepEqual(await post(img(), { status: 400, body: { message: "Video PROCESSING_FAILED" } }), { to: "basarisiz", code: "li_400" });
  assert.deepEqual(await post(img(), { status: 422, body: { message: "x", errorDetails: { inputErrors: [{ code: "FIELD_LENGTH_TOO_LONG" }] } } }), { to: "basarisiz", code: "li_422:FIELD_LENGTH_TOO_LONG" });
  assert.deepEqual(await post(img(), { status: 400, body: { serviceErrorCode: 100, code: "DUPLICATE_POST" } }), { to: "basarisiz", code: "li_400:DUPLICATE_POST" });
  assert.deepEqual(await post(img(), { status: 422, body: { code: "<script>alert(1)</script>".repeat(5) } }), { to: "basarisiz", code: `li_422:${"scriptalert1script".repeat(5).slice(0, 48)}` });
  assert.deepEqual(await post(img(), { status: 400 }), { to: "basarisiz", code: "li_400" });
  // Metin işinde "processing" iletisi de kalıcı (medya yok)
  assert.deepEqual(await post(LI_JOB(), { status: 422, body: { message: "still processing" } }), { to: "basarisiz", code: "li_422" });
});

test("LinkedIn görsel (tick): medya GET → images init → PUT (Bearer) → ilerleme li:i: → gönderi content.media + altText", async () => {
  const s = setup({ PUBLISH_PLATFORMS: "linkedin" });
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  const id = await s.job(u, "linkedin", { media_url: "https://cdn.example.com/a.png", platform_opts: { format: "image", alt: "Logo" } });
  const f = fakeProvider(url => (url === "https://cdn.example.com/a.png" ? bytesRes("PNGDATA", { type: "image/png" })
    : url === `${LI}/rest/images?action=initializeUpload` ? liInitRes("image", "urn:li:image:I1")
      : url === "https://up.example/I1" ? { status: 201 } : url === `${LI}/rest/posts` ? LI_OK("urn:li:share:9") : null));
  const r = await s.tick(f);
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(f.calls.map(c => [c.method, c.url]), [["GET", "https://cdn.example.com/a.png"], ["POST", `${LI}/rest/images?action=initializeUpload`],
    ["PUT", "https://up.example/I1"], ["POST", `${LI}/rest/posts`]]);
  assert.deepEqual(JSON.parse(f.calls[1].body), { initializeUploadRequest: { owner: "urn:li:person:aa" } });
  assert.equal(f.calls[1].headers["linkedin-version"], "202610");
  assert.equal(f.calls[2].body, "PNGDATA");
  assert.equal(f.calls[2].headers.authorization, `Bearer tok-linkedin-${u.id}`);
  assert.equal(f.calls[2].headers["content-length"], "7");
  const p = postBody(f);
  assert.deepEqual(p.content, { media: { id: "urn:li:image:I1", altText: "Logo" } });
  assert.equal(Object.keys(p).at(-1), "content");
  assert.deepEqual([s.row(id).state, s.row(id).remote_id, s.row(id).container_id], ["yayinlandi", "urn:li:share:9", "li:i:urn:li:image:I1"]);
});

test("LinkedIn çoklu görsel: sırayla yükler, multiImage gönderi; ilerlemeden devam; bütçe/süre biterse li_uploading (deneme sayılmaz)", async () => {
  const items = ["https://x.example/1.jpg", "https://x.example/2.jpg", "https://x.example/3.jpg"];
  const job = LI_JOB({ media_url: items[0], platform_opts: JSON.stringify({ format: "multi_image", items, alt: "Ürün" }) });
  let n = 0;
  const fake = () => fakeProvider(url => (url.startsWith("https://x.example/") ? bytesRes(`IMG${url.at(-5)}`)
    : url.endsWith("/rest/images?action=initializeUpload") ? liInitRes("image", `urn:li:image:U${++n}`)
      : url.startsWith("https://up.example/") ? { status: 201 } : url === `${LI}/rest/posts` ? LI_OK() : null));
  // Bütçe 8 çağrı: öğe başı 3 (GET+init+PUT); ikinci öğede 5 kalır → yüklenir; üçüncü (son) 3+1 ister, 2 kalır → durur
  const f1 = fake();
  const a = await liRun(job, f1, { budget: () => 8 - f1.calls.length });
  assert.deepEqual(a.out, { to: "planlandi", after: 60, code: "li_uploading", attempt: false });
  assert.deepEqual(a.saved, ["li:i:urn:li:image:U1,urn:li:image:U2"], "tur başına tek kayıt");
  assert.equal(f1.calls.some(c => c.url.endsWith("/rest/posts")), false);
  // Sonraki tur: yalnız kalan öğe yüklenir, sonra gönderi
  const f2 = fake();
  const b = await liRun(job, f2);
  assert.deepEqual(b.out, { to: "yayinlandi", remote_id: "urn:li:share:7001" });
  assert.deepEqual(f2.calls.filter(c => c.method === "GET").map(c => c.url), [items[2]]);
  assert.deepEqual(postBody(f2).content, { multiImage: { images: ["U1", "U2", "U3"].map(i => ({ id: `urn:li:image:${i}`, altText: "Ürün" })) } });
  // Süre penceresi: ilk öğeden sonra 30 sn geçtiyse yeni öğeye başlanmaz
  let t = 0;
  const c = await liRun({ ...job, container_id: null }, fake(), { now: () => (t += 20000) });
  assert.equal(c.out.code, "li_uploading");
  assert.equal(c.saved.length, 1);
  // Bozuk ya da fazla ilerleme: temizlenir, deneme sayılır
  for (const bad of ["li:v:urn:li:video:V", "li:i:urn:li:video:V", `li:i:${Array(4).fill("urn:li:image:A").join(",")}`]) {
    const r = await liRun({ ...job, container_id: bad }, fakeProvider([]));
    assert.deepEqual(r.out, { to: "planlandi", after: null, code: "li_progress", attempt: true, clear: true }, bad);
  }
  // Öğe hatası: o ana kadar yüklenenler kaydedilir
  let m = 0;
  const f3 = fakeProvider(url => (url.startsWith("https://x.example/") ? (url.endsWith("2.jpg") ? { status: 404 } : bytesRes("IMG"))
    : url.endsWith("?action=initializeUpload") ? liInitRes("image", `urn:li:image:E${++m}`) : { status: 201 }));
  const d = await liRun({ ...job, container_id: null }, f3);
  assert.deepEqual(d.out, { to: "basarisiz", code: "li_media_404" });
  assert.deepEqual(d.saved, ["li:i:urn:li:image:E1"]);
});

test("LinkedIn belge: yükleme turu li:d: + li_processing; sonraki tur durum AVAILABLE → content.media {title, id}; işleniyor/başarısız/404", async () => {
  const s = setup({ PUBLISH_PLATFORMS: "linkedin" });
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  const id = await s.job(u, "linkedin", { media_url: "https://cdn.example.com/rapor.pdf", platform_opts: { format: "document", title: "Rapor" } });
  const f1 = fakeProvider([bytesRes("%PDF-1.7"), liInitRes("document", "urn:li:document:D1"), { status: 201 }]);
  const r1 = await s.tick(f1);
  assert.deepEqual(r1.done, [{ id, to: "planlandi", code: "li_processing" }]);
  assert.equal(f1.calls[1].url, `${LI}/rest/documents?action=initializeUpload`);
  assert.equal(f1.calls[2].headers.authorization, `Bearer tok-linkedin-${u.id}`);
  assert.deepEqual([s.row(id).container_id, s.row(id).attempts], ["li:d:urn:li:document:D1", 0]);
  s.db.prepare("UPDATE publish_jobs SET next_try_at = datetime('now', '-1 minute') WHERE id = ?").run(id);
  const f2 = fakeProvider([{ body: { status: "AVAILABLE" } }, LI_OK("urn:li:share:D")]);
  const r2 = await s.tick(f2);
  assert.deepEqual(r2.done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual([f2.calls[0].method, f2.calls[0].url], ["GET", `${LI}/rest/documents/${encodeURIComponent("urn:li:document:D1")}`]);
  assert.deepEqual(postBody(f2).content, { media: { title: "Rapor", id: "urn:li:document:D1" } });

  const doc = () => LI_JOB({ media_url: "https://x/a.pdf", platform_opts: JSON.stringify({ format: "document", title: "T" }), container_id: "li:d:urn:li:document:D2" });
  assert.deepEqual((await liRun(doc(), fakeProvider([{ body: { status: "PROCESSING" } }]))).out, { to: "planlandi", after: 60, code: "li_processing", attempt: false });
  // İşleniyor deneme saymaz; planlanan saatten LI_PROCESSING_MAX sonra kalıcı zaman aşımı (ilerleme temizlenir)
  const runAt = "2026-12-01 10:00:00", t0 = Date.parse("2026-12-01T10:00:00Z");
  assert.equal((await liRun({ ...doc(), run_at: runAt }, fakeProvider([{ body: { status: "WAITING_UPLOAD" } }]), { now: () => t0 + LI_PROCESSING_MAX })).out.code, "li_processing");
  assert.deepEqual((await liRun({ ...doc(), run_at: runAt }, fakeProvider([{ body: { status: "PROCESSING" } }]), { now: () => t0 + LI_PROCESSING_MAX + 1 })).out, { to: "basarisiz", code: "li_processing_timeout", clear: true });
  assert.deepEqual((await liRun(doc(), fakeProvider([{ body: { status: "PROCESSING_FAILED" } }]))).out, { to: "basarisiz", code: "li_processing_failed", clear: true });
  assert.deepEqual((await liRun(doc(), fakeProvider([{ status: 404 }]))).out, { to: "planlandi", after: null, code: "li_asset_404", attempt: true, clear: true });
  assert.equal((await liRun(doc(), fakeProvider([{ status: 401 }]))).out.auth, true);
  // Başlıksız belge (eski/bozuk opts) gönderilmez
  assert.deepEqual((await liRun(LI_JOB({ media_url: "https://x/a.pdf", platform_opts: JSON.stringify({ format: "document" }) }), fakeProvider([]))).out, { to: "basarisiz", code: "li_title" });
});

test("LinkedIn video: init fileSizeBytes → parçalar (yetkisiz, octet-stream, etag) → finalize; durum 403/AVAILABLE → content.media {title, id}", async () => {
  const job = LI_JOB({ media_url: "https://x.example/k.mp4", media_type: "video", platform_opts: JSON.stringify({ format: "video", title: "Klip" }) });
  const init = { body: { value: { video: "urn:li:video:V1", uploadToken: "tk", uploadInstructions: [
    { uploadUrl: "https://up.example/p1", firstByte: 0, lastByte: 3 }, { uploadUrl: "https://up.example/p2", firstByte: 4, lastByte: LI_VIDEO_MIN - 1 }] } } };
  const f = fakeProvider([bytesRes(VB()), init, { headers: { etag: "e1" } }, { headers: { etag: "e2" } }, { status: 200 }]);
  const a = await liRun(job, f);
  assert.deepEqual(a.out, { to: "planlandi", after: 60, code: "li_processing", attempt: false });
  assert.deepEqual(a.saved, ["li:v:urn:li:video:V1"]);
  assert.deepEqual(JSON.parse(f.calls[1].body), { initializeUploadRequest: { owner: "urn:li:person:aa", fileSizeBytes: LI_VIDEO_MIN, uploadCaptions: false, uploadThumbnail: false } });
  assert.deepEqual(f.calls.slice(2, 4).map(c => [c.method, c.url, c.body, c.headers.authorization, c.headers["content-type"], c.headers["content-length"]]),
    [["PUT", "https://up.example/p1", "0123", undefined, "application/octet-stream", "4"], ["PUT", "https://up.example/p2", VB().slice(4), undefined, "application/octet-stream", String(LI_VIDEO_MIN - 4)]]);
  assert.equal(f.calls[4].url, `${LI}/rest/videos?action=finalizeUpload`);
  assert.deepEqual(JSON.parse(f.calls[4].body), { finalizeUploadRequest: { video: "urn:li:video:V1", uploadToken: "tk", uploadedPartIds: ["e1", "e2"] } });
  // Sonraki tur: durum okunamıyor (403) → yine gönderilir
  const g = fakeProvider([{ status: 403 }, LI_OK("urn:li:share:V")]);
  const b = await liRun(job, g);
  assert.deepEqual(b.out, { to: "yayinlandi", remote_id: "urn:li:share:V" });
  assert.equal(g.calls[0].url, `${LI}/rest/videos/${encodeURIComponent("urn:li:video:V1")}`);
  assert.deepEqual(postBody(g).content, { media: { title: "Klip", id: "urn:li:video:V1" } });
  // İşlenmemiş medyayla gönderi 422 "processing": URN korunur, sonra yeniden (deneme sayılır)
  const h = await liRun({ ...job }, fakeProvider([{ body: { status: "AVAILABLE" } }, { status: 422, body: { message: "Video is still processing" } }]));
  assert.deepEqual(h.out, { to: "planlandi", after: 120, code: "li_post_422", attempt: true });
  // Başlıksız video gönderisi: content.media yalnız id
  const nt = LI_JOB({ media_url: "https://x.example/k.mp4", media_type: "video", platform_opts: JSON.stringify({ format: "video" }), container_id: "li:v:urn:li:video:V9" });
  const k = fakeProvider([{ body: { status: "AVAILABLE" } }, LI_OK()]);
  await liRun(nt, k);
  assert.deepEqual(postBody(k).content, { media: { id: "urn:li:video:V9" } });
});

test("LinkedIn video sınırları: > LI_VIDEO_MAX ve >6 parça li_too_large, < LI_VIDEO_MIN li_too_small, boşluklu parçalar/etag yok li_bad_response, parça 401 yeniden, 400 kalıcı", async () => {
  const job = () => LI_JOB({ media_url: "https://x.example/k.mp4", media_type: "video", platform_opts: JSON.stringify({ format: "video" }) });
  const big = fakeProvider([bytesRes("x", { length: LI_VIDEO_MAX + 1 })]);
  assert.deepEqual((await liRun(job(), big)).out, { to: "basarisiz", code: "li_too_large" });
  assert.equal(big.calls.length, 1, "init yok");
  const small = fakeProvider([bytesRes(VB(LI_VIDEO_MIN - 1))]);
  assert.deepEqual((await liRun(job(), small)).out, { to: "basarisiz", code: "li_too_small" });
  assert.equal(small.calls.length, 1, "init yok");
  const N = LI_VIDEO_MIN - 1;
  const ins = parts => ({ body: { value: { video: "urn:li:video:V", uploadToken: "", uploadInstructions: parts } } });
  const part = (a, b) => ({ uploadUrl: `https://up.example/${a}`, firstByte: a, lastByte: b });
  assert.deepEqual((await liRun(job(), fakeProvider([bytesRes(VB()), ins(Array.from({ length: 7 }, (_, i) => part(i, i)))]))).out, { to: "basarisiz", code: "li_too_large" });
  assert.equal((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, 1), part(3, N)])]))).out.code, "li_bad_response");
  assert.equal((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, N - 1)])]))).out.code, "li_bad_response", "boyut tutmuyor");
  assert.equal((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, N)]), { status: 200 }]))).out.code, "li_bad_response", "etag yok");
  assert.deepEqual((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, N)]), { status: 401 }]))).out, { to: "planlandi", after: null, code: "li_upload_401", attempt: true });
  assert.deepEqual((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, N)]), { status: 400 }]))).out, { to: "basarisiz", code: "li_upload_400" });
  assert.deepEqual((await liRun(job(), fakeProvider([bytesRes(VB()), ins([part(0, N)]), { throw: "network" }]))).out, { to: "planlandi", after: null, code: "li_upload_network", attempt: true });
  // init yetki hatası: auth (LinkedIn'de yenileme yok → reconnect), ilerleme yazılmaz
  const r = await liRun(job(), fakeProvider([bytesRes(VB()), { status: 401 }]));
  assert.equal(r.out.auth, true);
  assert.deepEqual(r.saved, []);
});

test("LinkedIn medya kaynağı: KV'deki dosya fetch edilmez; uzunluksuz/5xx/ağ hataları; init yanıtı bozuksa li_bad_response", async () => {
  const IMG = JSON.stringify({ format: "image" });
  const job = () => LI_JOB({ media_url: "https://api.socialmediacorner.co/publish/media/x.png", platform_opts: IMG });
  const reader = async () => ({ body: new Response("KVBYTES").body, size: 7, type: "image/png" });
  const f = fakeProvider([liInitRes("image", "urn:li:image:K"), { status: 201 }, LI_OK()]);
  const a = await liRun(job(), f, { media: reader });
  assert.equal(a.out.to, "yayinlandi");
  assert.equal(f.calls.some(c => c.url.includes("/publish/media/")), false);
  assert.equal(f.calls[1].body, "KVBYTES");
  assert.deepEqual((await liRun(job(), fakeProvider([]), { media: async () => ({ missing: true }) })).out, { to: "basarisiz", code: "li_media_404" });
  assert.deepEqual((await liRun(job(), fakeProvider([]), { media: async () => { throw new Error("kv"); } })).out, { to: "planlandi", after: null, code: "li_media_kv", attempt: true });
  const ext = () => LI_JOB({ media_url: "https://cdn.example.com/a.jpg", platform_opts: IMG });
  assert.deepEqual((await liRun(ext(), fakeProvider([{ body: "x" }]))).out, { to: "basarisiz", code: "li_media_length" });
  assert.deepEqual((await liRun(ext(), fakeProvider([{ status: 503 }]))).out, { to: "planlandi", after: null, code: "li_media_503", attempt: true });
  assert.deepEqual((await liRun(ext(), fakeProvider([{ throw: "network" }]))).out, { to: "planlandi", after: null, code: "li_media_network", attempt: true });
  assert.equal((await liRun(ext(), fakeProvider([bytesRes("abc"), { body: { value: { uploadUrl: "http://up.example/x", image: "urn:li:image:I" } } }]))).out.code, "li_bad_response");
  assert.equal((await liRun(ext(), fakeProvider([bytesRes("abc"), { body: { value: { uploadUrl: "https://up.example/x", image: "urn:li:document:I" } } }]))).out.code, "li_bad_response");
  assert.deepEqual((await liRun(ext(), fakeProvider([bytesRes("abc"), { status: 403 }]))).out, { to: "basarisiz", code: "li_forbidden" });
  assert.deepEqual((await liRun(ext(), fakeProvider([bytesRes("abc"), { throw: "network" }]))).out, { to: "planlandi", after: null, code: "li_network", attempt: true });
  // Gönderi ağ hatası medyalıda da kontrol (gönderi oluşmuş olabilir)
  assert.deepEqual((await liRun(ext(), fakeProvider([bytesRes("abc"), liInitRes("image", "urn:li:image:I"), { status: 201 }, { throw: "network" }]))).out, { to: "kontrol", code: "li_network" });
});

test("LinkedIn medya işi tick üzerinden: yükleme hatası deneme sayar, düzenleme ilerlemeyi (li:) siler", async () => {
  const s = setup({ PUBLISH_PLATFORMS: "linkedin" });
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  const id = await s.job(u, "linkedin", { media_url: "https://cdn.example.com/k.mp4", platform_opts: { format: "video" } });
  s.db.prepare("UPDATE publish_jobs SET container_id = 'li:v:urn:li:video:V1' WHERE id = ?").run(id);
  const r = await s.tick(fakeProvider([{ body: { status: "PROCESSING" } }]));
  assert.deepEqual(r.done, [{ id, to: "planlandi", code: "li_processing" }]);
  assert.deepEqual([s.row(id).attempts, s.row(id).container_id], [0, "li:v:urn:li:video:V1"], "işleniyor deneme saymaz");
  ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "Yeni metin" } }));
  assert.equal(s.row(id).container_id, null);
  // Yeniden deneme olmayan onay da (hesap değişti → onay_bekliyor) eski üyenin URN'lerini atar
  s.db.prepare("UPDATE publish_jobs SET state = 'onay_bekliyor', container_id = 'li:v:urn:li:video:V2' WHERE id = ?").run(id);
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(0) } }));
  assert.deepEqual([s.row(id).state, s.row(id).container_id], ["planlandi", null]);
  // Öteki platformların kaydı yeniden deneme dışı onayda korunur (davranış değişmedi)
  const ig = await s.job(u, "linkedin", { body: "Metin işi", approve: false });
  s.db.prepare("UPDATE publish_jobs SET state = 'onay_bekliyor', container_id = 'x-123' WHERE id = ?").run(ig);
  ok(await s.call("POST", `/publish/jobs/${ig}/approve`, { token: u.token, body: { run_at: isoAgo(0) } }));
  assert.equal(s.row(ig).container_id, "x-123");
});

// ---- F7 AI Video: kaynak (0038) ----

test("kaynak: aivideo ile açılan iş liste/ayrıntı/yanıtta kaynak döner; kaynaksız iş null ve INSERT'i eski sütunlarla", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  await s.connect(u, "instagram", "ig-1");
  const post = body => s.call("POST", "/publish/jobs", { token: u.token, body });
  const a = ok(await post({ rid: "k1", platform: "linkedin", body: "AI klip", kaynak: "aivideo" })).body.job;
  assert.equal(a.kaynak, "aivideo");
  assert.equal(s.row(a.id).kaynak, "aivideo");
  // Aynı rid tekrarı (idempotent) aynı işi kaynağıyla döner
  assert.equal(ok(await post({ rid: "k1", platform: "linkedin", body: "AI klip", kaynak: "aivideo" })).body.job.kaynak, "aivideo");
  const n0 = s.n.sql.length;
  const b = ok(await post({ rid: "k2", platform: "instagram", body: "Elle", media_url: "https://cdn.example.com/a.jpg" })).body.job;
  assert.equal(b.kaynak, null);
  assert.equal(s.row(b.id).kaynak, null);
  const ins = s.n.sql.slice(n0).filter(q => /INSERT INTO publish_jobs/.test(q));
  assert.equal(ins.length, 1);
  assert.doesNotMatch(ins[0], /kaynak|platform_opts/, "kaynaksız biçimsiz IG işi eski sütun listesiyle yazılır");
  // Kaynaklı TikTok işi: platform_opts + kaynak birlikte
  const { s: t, u: tu } = await ttSetup();
  const tj = ok(await t.call("POST", "/publish/jobs", { token: tu.token, body: { rid: "kt", platform: "tiktok", body: "Klip", media_url: VIDEO, platform_opts: { privacy_level: "SELF_ONLY" }, kaynak: "aivideo" } })).body.job;
  assert.equal(tj.kaynak, "aivideo");
  assert.equal(tj.platform_opts.privacy_level, "SELF_ONLY");
  // Liste ve ayrıntı
  const list = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.jobs;
  assert.deepEqual(Object.fromEntries(list.map(j => [j.id, j.kaynak])), { [a.id]: "aivideo", [b.id]: null });
  assert.equal(ok(await s.call("GET", `/publish/jobs/${a.id}`, { token: u.token })).body.job.kaynak, "aivideo");
  assert.equal(ok(await s.call("GET", `/publish/jobs/${b.id}`, { token: u.token })).body.job.kaynak, null);
  // null açıkça verilirse kaynaksız sayılır
  assert.equal(ok(await post({ rid: "k3", platform: "linkedin", body: "x", kaynak: null })).body.job.kaynak, null);
});

test("kaynak: geçersiz değer 400 kaynak ve iş açılmaz; CHECK veritabanında da korur", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  for (const [i, k] of ["video", "", "AIVIDEO", " aivideo", 1, true, ["aivideo"], { a: 1 }].entries()) {
    fails(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: `bad-${i}`, platform: "linkedin", body: "x", kaynak: k } }), 400, "kaynak");
  }
  assert.equal(s.db.prepare("SELECT count(*) AS n FROM publish_jobs").get().n, 0);
  const id = await s.job(u, "linkedin", { approve: false });
  assert.throws(() => s.db.prepare("UPDATE publish_jobs SET kaynak = 'video' WHERE id = ?").run(id), /CHECK/);
});

test("kaynak: düzenleme (PUT) kaynağı silmez/değiştirmez; özete girmez, onay ve sağlayıcı isteği kaynaksız işle aynı", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  const mk = async (rid, kaynak) => ok(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform: "linkedin", body: "Aynı metin", ...(kaynak && { kaynak }) } })).body.job.id;
  const a = await mk("h1", "aivideo"), b = await mk("h2");
  assert.equal(s.row(a).body_hash, s.row(b).body_hash, "kaynak özete girmez");
  for (const k of [null, "video", "", undefined]) {
    const r = ok(await s.call("PUT", `/publish/jobs/${a}`, { token: u.token, body: { body: "Aynı metin", kaynak: k } }));
    assert.equal(r.body.job.kaynak, "aivideo");
    ok(await s.call("PUT", `/publish/jobs/${b}`, { token: u.token, body: { body: "Aynı metin", kaynak: k ?? "aivideo" } }));
  }
  assert.equal(s.row(a).kaynak, "aivideo");
  assert.equal(s.row(b).kaynak, null, "sonradan kaynak eklenemez");
  // Onay: approved_hash = body_hash; kaynak onaydan sonra da yerinde
  for (const id of [a, b]) {
    ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
    ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60 + id) } }));
    assert.equal(s.row(id).approved_hash, s.row(id).body_hash);
    assert.equal(s.row(id).state, "planlandi");
  }
  // Onaylı işte metin değişince onay düşer, kaynak kalır
  ok(await s.call("PUT", `/publish/jobs/${a}`, { token: u.token, body: { body: "Yeni metin" } }));
  assert.deepEqual([s.row(a).state, s.row(a).approved_hash, s.row(a).kaynak], ["onay_bekliyor", null, "aivideo"]);
  ok(await s.call("PUT", `/publish/jobs/${a}`, { token: u.token, body: { body: "Aynı metin" } }));
  ok(await s.call("POST", `/publish/jobs/${a}/approve`, { token: u.token, body: { run_at: isoAgo(30) } }));
  // Sağlayıcı: iki işin LinkedIn gövdesi birebir aynı, hiçbir istekte kaynak/aivideo yok
  const f = fakeProvider(() => LI_OK());
  // Turda hesap başına bir iş kiralanır: iki tur
  const done = [...(await s.tick(f)).done, ...(await s.tick(f)).done];
  assert.deepEqual(done.map(d => d.to).sort(), ["yayinlandi", "yayinlandi"]);
  assert.deepEqual(done.map(d => d.id).sort(), [a, b].sort());
  assert.equal(f.calls.length, 2);
  assert.equal(f.calls[0].body, f.calls[1].body);
  for (const c of f.calls) assert.doesNotMatch(`${c.url} ${c.body} ${JSON.stringify(c.headers)}`, /kaynak|aivideo/i);
  assert.equal(s.row(a).kaynak, "aivideo");
});

test("kaynak: 0038 uygulanmadan (sütun yok) kaynaklı istek yedek INSERT ile açılır (kaynak null), kaynaksız akış aynen; TikTok da", async () => {
  // Canlı öncesi durum: 0033'e kadar (platform_opts var, kaynak yok)
  const s = setup(TT_ON);
  s.db.exec("ALTER TABLE publish_jobs DROP COLUMN kaynak");
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "aa");
  await s.connect(u, "tiktok", "tt-open-1", { scope: TT_SCOPE });
  const post = body => s.call("POST", "/publish/jobs", { token: u.token, body });
  const n0 = s.n.sql.length;
  const a = ok(await post({ rid: "o1", platform: "linkedin", body: "AI", kaynak: "aivideo" })).body.job;
  assert.equal(a.kaynak, null);
  assert.equal(s.n.sql.slice(n0).filter(q => /INSERT INTO publish_jobs/.test(q)).length, 2, "önce kaynaklı, sonra yedek");
  const t = ok(await post({ rid: "o2", platform: "tiktok", body: "Klip", media_url: VIDEO, platform_opts: { privacy_level: "SELF_ONLY" }, kaynak: "aivideo" })).body.job;
  assert.deepEqual([t.kaynak, t.platform_opts.privacy_level], [null, "SELF_ONLY"]);
  const b = ok(await post({ rid: "o3", platform: "linkedin", body: "Elle" })).body.job;
  assert.equal(b.kaynak, null);
  fails(await post({ rid: "o4", platform: "linkedin", body: "x", kaynak: "video" }), 400, "kaynak");
  const list = ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.jobs;
  assert.equal(list.length, 3);
  assert.ok(list.every(j => j.kaynak === null));
  ok(await s.call("PUT", `/publish/jobs/${a.id}`, { token: u.token, body: { body: "AI 2", kaynak: "aivideo" } }));
  // 0026 tablosu (platform_opts da yok): biçimsiz LinkedIn kaynaklı iş yine açılır
  const o = setup({}, { old: true });
  const ou = o.user("b@x.co");
  await o.connect(ou, "linkedin", "bb");
  assert.equal(ok(await o.call("POST", "/publish/jobs", { token: ou.token, body: { rid: "p1", platform: "linkedin", body: "AI", kaynak: "aivideo" } })).body.job.kaynak, null);
  // Başka D1 hatası yutulmaz: kaynaksız yeniden deneme yalnız "kaynak sütunu yok" hatasında
  const z = setup();
  const zu = z.user("c@x.co");
  await z.connect(zu, "linkedin", "cc");
  z.db.exec("CREATE TRIGGER bozuk BEFORE INSERT ON publish_jobs BEGIN SELECT RAISE(ABORT, 'disk dolu'); END;");
  const err = console.error;
  console.error = () => {};
  try {
    const r = await z.call("POST", "/publish/jobs", { token: zu.token, body: { rid: "z1", platform: "linkedin", body: "AI", kaynak: "aivideo" } });
    assert.equal(r.status, 500);
  } finally { console.error = err; }
  assert.equal(z.n.sql.filter(q => /INSERT INTO publish_jobs/.test(q)).length, 1);
});

// F18-15 uyum: ai_uretim (gerçekçi üretken AI medya) → TikTok post_info.is_aigc, YouTube status.containsSyntheticMedia.
// Yalnız true iken kanonik JSON'a girer; false/yok iken çıktı ve sağlayıcı gövdesi öncekiyle aynı kalır.
test("F18-15 cleanOpts/cleanYtOpts: ai_uretim yalnız true iken yazılır, is_aigc'i zorla açar, yanlış tür platform_opts", () => {
  const ttEski = cleanOpts({ privacy_level: "SELF_ONLY", is_aigc: false, duration_sec: 9 });
  assert.equal(cleanOpts({ privacy_level: "SELF_ONLY", is_aigc: false, duration_sec: 9, ai_uretim: false }), ttEski);
  assert.equal(JSON.parse(ttEski).ai_uretim, undefined);
  const ttAi = JSON.parse(cleanOpts({ privacy_level: "SELF_ONLY", is_aigc: false, duration_sec: 9, ai_uretim: true }));
  assert.deepEqual(Object.keys(ttAi).slice(-2), ["duration_sec", "ai_uretim"]);
  assert.equal(ttAi.is_aigc, true);
  assert.equal(ttAi.ai_uretim, true);
  // Kanonik çıktı yeniden temizlenince aynı kalır (gidiş-dönüş)
  assert.equal(cleanOpts(ttAi), JSON.stringify(ttAi));
  const ytEski = cleanYtOpts({ title: "Başlık", made_for_kids: false });
  assert.equal(cleanYtOpts({ title: "Başlık", made_for_kids: false, ai_uretim: false }), ytEski);
  assert.equal(ytEski, JSON.stringify({ title: "Başlık", privacy_status: "public", made_for_kids: false }));
  const ytAi = cleanYtOpts({ title: "Başlık", made_for_kids: false, ai_uretim: true });
  assert.equal(ytAi, JSON.stringify({ title: "Başlık", privacy_status: "public", made_for_kids: false, ai_uretim: true }));
  assert.equal(cleanYtOpts(JSON.parse(ytAi)), ytAi);
  for (const v of ["evet", 1, 0, [], {}]) {
    assert.throws(() => cleanOpts({ ai_uretim: v }), badCode("platform_opts"), JSON.stringify(v));
    assert.throws(() => cleanYtOpts({ ai_uretim: v }), badCode("platform_opts"), JSON.stringify(v));
  }
});

test("F18-15 TikTok tur: ai_uretim true → post_info.is_aigc true (is_aigc false gönderilse de); yok → kullanıcı seçimi aynen", async () => {
  const { s, u } = await ttSetup();
  const id = await ttJob(s, u, { opts: { privacy_level: "SELF_ONLY", is_aigc: false, ai_uretim: true } });
  assert.equal(JSON.parse(s.row(id).platform_opts).ai_uretim, true);
  const f = ttFake();
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  const init = JSON.parse(f.calls.find(c => c.url === `${TT_API}/post/publish/video/init/`).body);
  assert.equal(init.post_info.is_aigc, true);
  assert.equal("ai_uretim" in init.post_info, false, "ai_uretim sağlayıcıya gitmez");
  const id2 = await ttJob(s, u, { opts: { privacy_level: "SELF_ONLY", is_aigc: false } });
  const f2 = ttFake();
  assert.deepEqual((await s.tick(f2)).done, [{ id: id2, to: "yayinlandi", code: null }]);
  assert.equal(JSON.parse(f2.calls.find(c => c.url === `${TT_API}/post/publish/video/init/`).body).post_info.is_aigc, false);
});

test("F18-15 YouTube tur: ai_uretim true → status.containsSyntheticMedia true; false/yok → status öncekiyle aynı (alan yok)", async () => {
  const { s, u } = await ytSetup();
  const id = await ytJob(s, u, { opts: { title: "AI", made_for_kids: false, ai_uretim: true } });
  const f = ytFake();
  assert.deepEqual((await s.tick(f)).done, [{ id, to: "yayinlandi", code: null }]);
  assert.deepEqual(JSON.parse(f.calls[1].body).status, { privacyStatus: "public", selfDeclaredMadeForKids: false, containsSyntheticMedia: true });
  for (const opts of [{ title: "Tuval", made_for_kids: false, ai_uretim: false }, { title: "Tuval", made_for_kids: false }]) {
    const idN = await ytJob(s, u, { opts });
    const fN = ytFake();
    assert.deepEqual((await s.tick(fN)).done, [{ id: idN, to: "yayinlandi", code: null }]);
    assert.deepEqual(JSON.parse(fN.calls[1].body).status, { privacyStatus: "public", selfDeclaredMadeForKids: false });
  }
});

test("F18-15 düzenleme: ai_uretim yapışkan (ayar alanı gönderilmese de düşmez), beyansız iş beyansız kalır", async () => {
  const { s, u } = await ytSetup();
  const id = await ytJob(s, u, { opts: { title: "AI", made_for_kids: false, ai_uretim: true }, approve: false });
  ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { platform_opts: { title: "Yeni başlık", made_for_kids: false } } }));
  assert.deepEqual(JSON.parse(s.row(id).platform_opts), { title: "Yeni başlık", privacy_status: "public", made_for_kids: false, ai_uretim: true });
  ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { platform_opts: { title: "Yine", made_for_kids: false, ai_uretim: false } } }));
  assert.equal(JSON.parse(s.row(id).platform_opts).ai_uretim, true);
  const id2 = await ytJob(s, u, { opts: { title: "Tuval", made_for_kids: false }, approve: false });
  ok(await s.call("PUT", `/publish/jobs/${id2}`, { token: u.token, body: { platform_opts: { title: "Tuval 2", made_for_kids: false } } }));
  assert.equal(JSON.parse(s.row(id2).platform_opts).ai_uretim, undefined);
  const t = await ttSetup();
  const id3 = await ttJob(t.s, t.u, { opts: { privacy_level: "SELF_ONLY", ai_uretim: true }, approve: false });
  ok(await t.s.call("PUT", `/publish/jobs/${id3}`, { token: t.u.token, body: { platform_opts: { privacy_level: "SELF_ONLY", is_aigc: false } } }));
  const o3 = JSON.parse(t.s.row(id3).platform_opts);
  assert.deepEqual([o3.is_aigc, o3.ai_uretim], [true, true]);
});

// F18-15 inceleme düzeltmeleri: (1) IG/LinkedIn doğrudan kanalda ai_uretim 400; (2) platform_opts: null beyanı silmez.
test("F18-15 IG/LinkedIn: ai_uretim true → 400 ai_uretim_dogrudan (oluştur + düzenle); false/yok → eskisi gibi", async () => {
  const { cleanLiOpts } = await import("./publish.js");
  for (const v of [{ ai_uretim: true }, { format: "reels", ai_uretim: true }, { format: "story", ai_uretim: true }]) {
    assert.throws(() => cleanIgOpts(v, GV(1), "video"), badCode("ai_uretim_dogrudan"), JSON.stringify(v));
  }
  for (const v of [{ ai_uretim: true }, { format: "video", ai_uretim: true }, { format: "text", ai_uretim: true }]) {
    assert.throws(() => cleanLiOpts(v, GV(1).replace("v1", "klip"), "video"), badCode("ai_uretim_dogrudan"), JSON.stringify(v));
  }
  // false/yok: çıktı öncekiyle birebir
  assert.deepEqual(cleanIgOpts({ format: "reels", ai_uretim: false }, GV(1), "video"), cleanIgOpts({ format: "reels" }, GV(1), "video"));
  assert.deepEqual(cleanLiOpts({ format: "video", ai_uretim: false }, GV(1), "video"), cleanLiOpts({ format: "video" }, GV(1), "video"));
  const s = setup();
  const u = s.user("aiu@x.co");
  await s.connect(u, "instagram", "1789");
  await s.connect(u, "linkedin", "urn:li:person:aiu");
  const mk = (rid, platform, body) => s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform, ...body } });
  fails(await mk("aiu-ig1", "instagram", { body: "AI", media_url: GV(1), platform_opts: { format: "reels", ai_uretim: true } }), 400, "ai_uretim_dogrudan");
  fails(await mk("aiu-li1", "linkedin", { body: "AI", media_url: GV(1), platform_opts: { format: "video", ai_uretim: true } }), 400, "ai_uretim_dogrudan");
  const ig = ok(await mk("aiu-ig2", "instagram", { body: "Reel", media_url: GV(1), platform_opts: { format: "reels", ai_uretim: false } })).body.job;
  assert.equal(s.row(ig.id).platform_opts, null);
  fails(await s.call("PUT", `/publish/jobs/${ig.id}`, { token: u.token, body: { platform_opts: { format: "reels", ai_uretim: true } } }), 400, "ai_uretim_dogrudan");
  assert.equal(s.row(ig.id).platform_opts, null);
});

test("F18-15 düzenleme: platform_opts null beyanı silmez (TikTok + YouTube), is_aigc açık kalır", async () => {
  const t = await ttSetup();
  const id = await ttJob(t.s, t.u, { opts: { privacy_level: "SELF_ONLY", ai_uretim: true }, approve: false });
  ok(await t.s.call("PUT", `/publish/jobs/${id}`, { token: t.u.token, body: { platform_opts: null } }));
  const o = JSON.parse(t.s.row(id).platform_opts);
  assert.equal(o.ai_uretim, true);
  assert.equal(o.is_aigc, true);
  ok(await t.s.call("PUT", `/publish/jobs/${id}`, { token: t.u.token, body: { platform_opts: { privacy_level: "SELF_ONLY", is_aigc: false } } }));
  const o2 = JSON.parse(t.s.row(id).platform_opts);
  assert.deepEqual([o2.is_aigc, o2.ai_uretim], [true, true]);
  const y = await ytSetup();
  const yid = await ytJob(y.s, y.u, { opts: { title: "AI", made_for_kids: false, ai_uretim: true }, approve: false });
  const r = await y.s.call("PUT", `/publish/jobs/${yid}`, { token: y.u.token, body: { platform_opts: null } });
  // YouTube başlık zorunluysa null 400 verir (beyan zaten durur); kabul edilirse beyan kalmalı
  const oy = JSON.parse(y.s.row(yid).platform_opts);
  assert.equal(oy.ai_uretim, true, JSON.stringify(r.body));
  // Beyansız işte null eskisi gibi
  const id2 = await ttJob(t.s, t.u, { opts: { privacy_level: "SELF_ONLY" }, approve: false });
  const once = t.s.row(id2).platform_opts;
  const r2 = await t.s.call("PUT", `/publish/jobs/${id2}`, { token: t.u.token, body: { platform_opts: null } });
  const sonra = t.s.row(id2).platform_opts;
  assert.equal(sonra == null || JSON.parse(sonra).ai_uretim === undefined, true, `${once} → ${sonra} ${r2.status}`);
});

// ---- cron5: boşta yoklaması (*/5 cron CPU'su: bağlama çağrısı sayısı) ----
test("cron5 boşta yoklaması: kuyruk boşken tur tek ifade (hazırlık, plan düşüşü, kira yok); taslak/onay bekleyen iş boş sayılır; planlandi, yayinlaniyor ve 90 günlük gövde adayı bugünkü yolu açar", async () => {
  const s = setup();
  const u = s.user("bos@x.co");
  await s.connect(u, "linkedin", "ext-bos");
  const sayac = () => ({ p: s.n.prepare, b: s.n.batch, sql: s.n.sql.length });
  const tur = async () => { const a = sayac(); const r = await s.tick(fakeProvider(() => LI_OK())); return { r, prepare: s.n.prepare - a.p, batch: s.n.batch - a.b, sql: s.n.sql.slice(a.sql) }; };
  // 1) hiç iş yok
  let t = await tur();
  assert.deepEqual(t.r, { leased: 0, done: [], released: 0, sub: 0, d1: IDLE_D1, idle: true });
  assert.deepEqual([t.prepare, t.batch, t.sql], [1, 0, [IDLE_SQL]], "yalnız yoklama");
  // 2) taslak ve onay bekleyen iş: hazırlık ifadeleri bunlara dokunmaz → yine boş
  const taslak = await s.job(u, "linkedin", { approve: false });
  const bekleyen = await s.job(u, "linkedin", { approve: false });
  ok(await s.call("POST", `/publish/jobs/${bekleyen}/submit`, { token: u.token }));
  t = await tur();
  assert.equal(t.r.idle, true);
  assert.deepEqual([s.row(taslak).state, s.row(bekleyen).state], ["taslak", "onay_bekliyor"]);
  // 3) planlandi iş: bugünkü yol (hazırlık batch'i + plan düşüşü + kira), yayınlanır
  const id = await s.job(u, "linkedin");
  t = await tur();
  assert.equal(t.r.idle, undefined);
  assert.deepEqual(t.r.done, [{ id, to: "yayinlandi", code: null }]);
  assert.equal(t.r.d1, IDLE_D1 + 13);
  assert.equal(t.sql[0], IDLE_SQL, "önce yoklama");
  assert.equal(t.batch, 3, "hazırlık + plan düşüşü + sonuç batch'i");
  // 4) yalnız yayınlanmış iş, gövdesi 90 günden eski: boşaltma adayı → bugünkü yol gövdeyi boşaltır; sonraki tur yine boş
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-91 days') WHERE id = ?").run(id);
  t = await tur();
  assert.equal(t.r.idle, undefined);
  assert.equal(s.row(id).body, "");
  t = await tur();
  assert.equal(t.r.idle, true);
  // 5) kirası dolmuş yayinlaniyor iş (yarıda kalmış tur): bugünkü yol kontrol'e alır
  const id2 = await s.job(u, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET state = 'yayinlaniyor', lease_until = datetime('now', '-1 minutes') WHERE id = ?").run(id2);
  t = await tur();
  assert.equal(t.r.idle, undefined);
  assert.equal(s.row(id2).state, "kontrol");
});

test("cron5 boşta yoklaması: yoklama koşulu hazırlık, plan düşüşü ve kira ifadelerinin üst kümesi (her ifade planlandi/yayinlaniyor ya da 90 günlük yayinlandi/iptal satırına dokunur); satır okunamazsa bugünkü yol", async () => {
  const src = read("./publish.js");
  const prep = src.slice(src.indexOf("const prepBatch = DB => ["), src.indexOf("// Plan düşüşü (HTTP plan kapısının"));
  const ifadeler = prep.split("DB.prepare(").slice(1);
  assert.equal(ifadeler.length, 7);
  for (const q of ifadeler) assert.match(q, /\$\{EXPIRED\}|\$\{STALE\}|\$\{CHANGED\}|state IN \('yayinlandi', 'iptal'\) AND body <> '' AND updated_at <= datetime\('now', '-90 days'\)/);
  assert.match(src, /const EXPIRED = "state = 'yayinlaniyor' AND/);
  assert.match(src, /const STALE = `state = 'planlandi' AND/);
  assert.match(src, /const CHANGED = `state = 'planlandi' AND/);
  assert.match(src, /const PLAN_DROP = `state = 'planlandi' AND/);
  assert.match(src, /export const LEASE_SQL = `UPDATE publish_jobs SET state = 'yayinlaniyor'[^`]*\nWHERE state = 'planlandi' AND/);
  assert.match(IDLE_SQL, /state IN \('planlandi', 'yayinlaniyor'\)\) AS a/);
  assert.match(IDLE_SQL, /state IN \('yayinlandi', 'iptal'\) AND body <> '' AND updated_at <= datetime\('now', '-90 days'\)\) AS b/);
  // Yoklama satırı beklenmedik biçimde (sahte D1 null döner): bugünkü yol çalışır, iş yayınlanır
  const s = setup();
  const u = s.user("bicim@x.co");
  await s.connect(u, "linkedin", "ext-bicim");
  const id = await s.job(u, "linkedin");
  const env = { ...s.env, DB: { ...s.env.DB, prepare: sql => (sql === IDLE_SQL ? { first: async () => null } : s.env.DB.prepare(sql)) } };
  const r = await s.tick(fakeProvider(() => LI_OK()), {}, env);
  assert.deepEqual(r.done, [{ id, to: "yayinlandi", code: null }]);
  // bütçe: 1 + 9 + 1 + 6×6 + 2 ≤ 50 (MAX_PER_RUN 6)
  assert.ok(IDLE_D1 + 9 + 1 + 6 * 6 + 2 <= 50);
});

// ytreauth (26.12): hesap kalıcı yetki hatasıyla düştüyse (oauth.js: status 'error', error 'reauth_required') zamanı gelen iş 24 saat
// bayatlamayı beklemeden net hatayla düşer (basarisiz / 'reconnect'); zamanı gelmemiş iş beklemede kalır ve yeniden bağlanınca yayınlanır.
test("ytreauth hazırlık: reauth_required hesabın zamanı gelen işi basarisiz/reconnect (istek yok), gelecekteki iş planlandi kalır; yeniden bağlanınca yayınlanır", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  const accA = await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb");
  const due = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-5 minutes') WHERE id = ?").run(due);
  const later = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '+3 hours') WHERE id = ?").run(later);
  const other = await s.job(b, "linkedin"); // başka (sağlam) hesap etkilenmez
  s.db.prepare("UPDATE social_accounts SET status = 'error', error = 'reauth_required' WHERE id = ?").run(accA);
  const f = fakeProvider(() => LI_OK());
  const r = await s.tick(f);
  assert.deepEqual([s.row(due).state, s.row(due).last_error], ["basarisiz", "reconnect"]);
  assert.deepEqual(s.lastEvent(due), { from_state: "planlandi", to_state: "basarisiz", note: "reconnect", actor: null });
  assert.equal(s.row(later).state, "planlandi");
  assert.equal(s.row(other).state, "yayinlandi");
  assert.equal(r.leased, 1);
  assert.equal(f.calls.length, 1);
  // Başka bir hata (account_changed, başka kod) bu yolu açmaz: iş eski yolda bekler (24 sa sonra 'stale')
  const hesap = (status, error) => s.db.prepare("UPDATE social_accounts SET status = ?, error = ? WHERE id = ?").run(status, error, accA);
  for (const [status, err] of [["error", "account_changed"], ["error", "sync"]]) {
    hesap("connected", null);
    const j = await s.job(a, "linkedin");
    s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-5 minutes') WHERE id = ?").run(j);
    hesap(status, err);
    await s.tick(f);
    assert.equal(s.row(j).state, "planlandi", err);
    s.db.prepare("UPDATE publish_jobs SET state = 'iptal' WHERE id = ?").run(j);
  }
  // 24 saati geçmiş iş bayat yolundan düşer; ykux7: hesap o an bağlı değil (reauth_required) → 'stale_not_connected'
  hesap("connected", null);
  const old = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-25 hours') WHERE id = ?").run(old);
  hesap("error", "reauth_required");
  await s.tick(f);
  assert.deepEqual([s.row(old).state, s.row(old).last_error], ["basarisiz", "stale_not_connected"]);
  // Yeniden bağlama (finishOAuth: status connected, error NULL): gelecekteki iş zamanında yayınlanır, düşen iş yeniden denenebilir
  s.db.prepare("UPDATE social_accounts SET status = 'connected', error = NULL WHERE id = ?").run(accA);
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-1 minutes') WHERE id = ?").run(later);
  ok(await s.call("POST", `/publish/jobs/${due}/retry`, { token: a.token }));
  const r2 = await s.tick(f);
  assert.equal(s.row(later).state, "yayinlandi");
  assert.ok(r2.leased >= 1);
});

// ytreauth inceleme B2: kopuk hesapta aynı turda 3 iş 'reconnect' ile düşer; yeniden bağlanınca (connected_at yenilenir) bu eski
// hatalar art arda 3 başarısızlık kesicisine sayılmaz, önceden onaylanmış gelecekteki iş zamanında kiralanır. Bağlandıktan sonraki
// 'reconnect' hataları yine sayılır (kesici korunur).
test("ytreauth kesici: yeniden bağlanmadan önceki 'reconnect' düşüşleri kesiciye sayılmaz, sonrakiler sayılır", async () => {
  const s = setup();
  const a = s.user("a@x.co");
  const acc = await s.connect(a, "linkedin", "aa");
  const dus = [];
  for (const dk of [-50, -40, -30]) {
    const j = await s.job(a, "linkedin");
    s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', ?) WHERE id = ?").run(`${dk} minutes`, j);
    dus.push(j);
  }
  const yarin = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '+20 hours'), approved_at = datetime('now', '-1 hours') WHERE id = ?").run(yarin);
  s.db.prepare("UPDATE social_accounts SET status = 'error', error = 'reauth_required' WHERE id = ?").run(acc);
  const f = fakeProvider(() => LI_OK());
  await s.tick(f);
  assert.deepEqual(dus.map(j => [s.row(j).state, s.row(j).last_error]), dus.map(() => ["basarisiz", "reconnect"]));
  assert.equal(f.calls.length, 0);
  // Yeniden bağlama (finishOAuth: connected, error NULL, connected_at = şimdi); iş zamanı gelince kiralanır
  s.db.prepare("UPDATE social_accounts SET status = 'connected', error = NULL, connected_at = datetime('now') WHERE id = ?").run(acc);
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-1 minutes') WHERE id = ?").run(yarin);
  const r = await s.tick(f);
  assert.equal(r.leased, 1);
  assert.equal(s.row(yarin).state, "yayinlandi");
  // Bağlandıktan sonraki 3 'reconnect' kesiciyi açar: daha önce onaylanmış iş bekler
  s.db.prepare("UPDATE social_accounts SET connected_at = datetime('now', '-2 hours') WHERE id = ?").run(acc);
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-10 minutes') WHERE state = 'yayinlandi'").run();
  for (const j of dus) s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-1 minutes') WHERE id = ?").run(j);
  const bekle = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-1 minutes'), approved_at = datetime('now', '-30 minutes') WHERE id = ?").run(bekle);
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(s.row(bekle).state, "planlandi");
});

// ---- ykux3: başarısız işi kuyruktan kaldır (B1 a: basarisiz → iptal; B2 a: kaldırma kesiciyi sıfırlamaz) ----
test("ykux3 kaldır: basarisiz → iptal 200, olay 'dismissed', updated_at korunur, hata 'dismissed:' önekiyle kalır, idem_key boşalır; kontrol 409", async () => {
  assert.equal(canMove("basarisiz", "iptal"), true);
  assert.equal(canMove("kontrol", "iptal"), false);
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  const id = await s.job(u, "linkedin");
  const f = fakeProvider(() => ({ status: 403, body: {} }));
  assert.deepEqual((await s.tick(f)).done.map(d => [d.id, d.to, d.code]), [[id, "basarisiz", "li_forbidden"]]);
  // Hata anı sabit bir geçmiş ana çekilir: kaldırma "şimdi" yazsaydı fark görünürdü
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-2 hours') WHERE id = ?").run(id);
  const once = s.row(id);
  assert.ok(once.idem_key, "onaylı işin idem_key'i var");
  const act = a => s.call("POST", `/publish/jobs/${id}/${a}`, { token: u.token });
  const r = ok(await act("cancel"));
  assert.equal(r.body.job.state, "iptal");
  assert.equal(r.body.job.last_error, "dismissed:li_forbidden");
  assert.equal(r.body.job.updated_at, once.updated_at.replace(" ", "T") + "Z");
  const sonra = s.row(id);
  assert.deepEqual([sonra.state, sonra.last_error, sonra.updated_at, sonra.idem_key, sonra.attempts, sonra.approved_at],
    ["iptal", "dismissed:li_forbidden", once.updated_at, null, once.attempts, once.approved_at]);
  assert.deepEqual(s.lastEvent(id), { from_state: "basarisiz", to_state: "iptal", note: "dismissed", actor: u.id });
  // Ayrıntıda olay ve iş aynı (eski istemci listesi iptal'i "Yayınlanan ve iptal edilenler"de gösterir)
  const g = ok(await s.call("GET", `/publish/jobs/${id}`, { token: u.token })).body;
  assert.deepEqual([g.job.state, g.events[0].note, g.events[0].by], ["iptal", "dismissed", "user"]);
  // İkinci kaldırma, yeniden deneme ve "yayınlandı" işareti 409; satır değişmez
  fails(await act("cancel"), 409, "state");
  fails(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: { run_at: isoAgo(0) } }), 409, "state");
  fails(await act("done"), 409, "state");
  assert.deepEqual(s.row(id), sonra);
  assert.equal(s.events(id).filter(e => e.note === "dismissed").length, 1);
  // Kodsuz başarısız iş: önek tek başına (COALESCE)
  const bos = await s.job(u, "linkedin", { approve: false });
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', last_error = NULL WHERE id = ?").run(bos);
  assert.equal(ok(await s.call("POST", `/publish/jobs/${bos}/cancel`, { token: u.token })).body.job.last_error, "dismissed:");
  // kontrol: iş yayınlanmış olabilir, kaldırılamaz (409, satır ve olaylar aynı)
  const k = await s.job(u, "linkedin");
  await s.tick(fakeProvider(() => ({ status: 503 })));
  assert.deepEqual([s.row(k).state, s.row(k).last_error], ["kontrol", "li_503"]);
  const kOnce = s.row(k), kOlay = s.events(k).length;
  fails(await s.call("POST", `/publish/jobs/${k}/cancel`, { token: u.token }), 409, "state");
  assert.deepEqual(s.row(k), kOnce);
  assert.equal(s.events(k).length, kOlay);
  // Öteki iptaller eskisi gibi: not 'cancelled', hata dokunulmaz, updated_at yenilenir
  const p = await s.job(u, "linkedin", { run_at: new Date(Date.now() + 3600000).toISOString() });
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-2 hours') WHERE id = ?").run(p);
  const pOnce = s.row(p);
  ok(await s.call("POST", `/publish/jobs/${p}/cancel`, { token: u.token }));
  assert.deepEqual([s.row(p).state, s.row(p).last_error, s.lastEvent(p).note], ["iptal", null, "cancelled"]);
  assert.notEqual(s.row(p).updated_at, pOnce.updated_at);
});

test("ykux3 kaldır: başkasının işi 404; SMC basic planda da açık (kaldırma plan kapısında değil, yeniden deneme 403)", async () => {
  const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}` });
  s.db.exec(read("../migrations/0018_plans.sql"));
  const u = s.user("b@x.co", SMC), o = s.user("o@x.co", SMC);
  s.db.prepare("UPDATE users SET plan = 'basic' WHERE id IN (?, ?)").run(u.id, o.id);
  const acc = await s.connect(u, "linkedin", "bb");
  const id = Number(s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, state, last_error)
    VALUES (?, ?, ?, 'bb', 'linkedin', 'x', 'h', 'basarisiz', 'reconnect')`).run(u.id, SMC, acc).lastInsertRowid);
  fails(await s.call("POST", `/publish/jobs/${id}/cancel`, { token: o.token, origin: APP }), 404, "not_found");
  fails(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, origin: APP, body: { run_at: isoAgo(0) } }), 403, "plan_required");
  assert.equal(s.row(id).state, "basarisiz");
  const r = ok(await s.call("POST", `/publish/jobs/${id}/cancel`, { token: u.token, origin: APP }));
  assert.deepEqual([r.body.job.state, r.body.job.last_error], ["iptal", "dismissed:reconnect"]);
});

test("ykux3 kesici: kaldırılan 3 başarısız iş kesiciyi sıfırlamaz; son hatadan sonra (kaldırmadan önce ya da sonra) onaylanan iş kiralanır; kaldırılan bayat ve eski reconnect sayılmaz", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  const acc = await s.connect(u, "linkedin", "abc");
  const fail = (note, ago) => Number(s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform,
    body, body_hash, state, last_error, updated_at) VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', 'basarisiz', ?, datetime('now', ?))`).run(u.id, SITE, acc, note, ago).lastInsertRowid);
  const kaldir = async id => {
    const once = s.row(id).updated_at;
    ok(await s.call("POST", `/publish/jobs/${id}/cancel`, { token: u.token }));
    assert.deepEqual([s.row(id).state, s.row(id).updated_at], ["iptal", once]);
  };
  const onayli = async ago => {
    const id = await s.job(u, "linkedin");
    s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', ?) WHERE id = ?").run(ago, id);
    return id;
  };
  const f = fakeProvider(() => LI_OK());
  // Art arda 3 hata (10, 9, 8 dk önce), üçü de kaldırılır
  const hatalar = [fail("li_500", "-10 minutes"), fail("li_forbidden", "-9 minutes"), fail("li_400", "-8 minutes")];
  for (const h of hatalar) await kaldir(h);
  // Son hatadan önce onaylanmış iş: kaldırma kesiciyi açmaz, yeniden onay olmadan kiralanmaz
  const eski = await onayli("-1 hours");
  assert.equal((await s.tick(f)).leased, 0);
  assert.equal(s.row(eski).state, "planlandi");
  assert.equal(f.calls.length, 0);
  // Son hatadan sonra ama kaldırmadan önce onaylanmış iş kiralanır (son hata anı kaldırma anı değil: updated_at korunur)
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-5 minutes') WHERE id = ?").run(eski);
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(eski).state, "yayinlandi");
  // Yeni başarı pencereye girdi (yayinlandi + 2 kaldırılmış): kesici kapalı, eski onaylı iş de kiralanır
  const sonraki = await onayli("-1 hours");
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(sonraki).state, "yayinlandi");
  // Yeniden 3 hata + kaldırma; kaldırmadan sonra onaylanan iş kiralanır, öncekiler bekler
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-30 minutes') WHERE state = 'yayinlandi'").run();
  const ikinci = [fail("li_500", "-3 minutes"), fail("li_500", "-2 minutes"), fail("li_400", "-1 minutes")];
  for (const h of ikinci) await kaldir(h);
  const bekleyen = await onayli("-20 minutes");
  assert.equal((await s.tick(f)).leased, 0);
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now') WHERE id = ?").run(bekleyen);
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(bekleyen).state, "yayinlandi");
  // Kaldırılan bayat ('stale') ve bağlanmadan önceki 'reconnect' hataları önekli de sayılmaz
  const t = setup();
  const v = t.user("v@x.co");
  const acc2 = await t.connect(v, "linkedin", "vv");
  t.db.prepare("UPDATE social_accounts SET connected_at = datetime('now', '-30 minutes') WHERE id = ?").run(acc2);
  const fail2 = (note, ago) => Number(t.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform,
    body, body_hash, state, last_error, updated_at) VALUES (?, ?, ?, 'vv', 'linkedin', 'x', 'h', 'basarisiz', ?, datetime('now', ?))`).run(v.id, SITE, acc2, note, ago).lastInsertRowid);
  for (const id of [fail2("li_500", "-50 minutes"), fail2("reconnect", "-40 minutes"), fail2("stale", "-5 minutes"), fail2("li_400", "-4 minutes")]) {
    ok(await t.call("POST", `/publish/jobs/${id}/cancel`, { token: v.token }));
    assert.match(t.row(id).last_error, /^dismissed:/);
  }
  const vj = await t.job(v, "linkedin");
  t.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-2 hours') WHERE id = ?").run(vj);
  // Sayılanlar yalnız li_500 ve li_400 (2 < 3): kesici kapalı
  assert.equal((await t.tick(f)).leased, 1);
  assert.equal(t.row(vj).state, "yayinlandi");
});

test("ykux3 kesici: düz iptal (cancelled, önek yok) kesiciye ve pencereye girmez; kaldırma sorgusu 1 batch (UPDATE + olay)", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  const acc = await s.connect(u, "linkedin", "abc");
  // Eski yol: elle iptal'e çekilmiş başarısız işler (önek yok) kesiciye sayılmaz (testlerdeki "devre kesiciye takılmasın" kalıbı)
  for (const ago of ["-3 minutes", "-2 minutes", "-1 minutes"]) s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform,
    body, body_hash, state, last_error, updated_at) VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', 'iptal', 'li_500', datetime('now', ?))`).run(u.id, SITE, acc, ago);
  const id = await s.job(u, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-1 hours') WHERE id = ?").run(id);
  assert.equal((await s.tick(fakeProvider(() => LI_OK()))).leased, 1);
  // CPU: kaldırma bugünkü iptalle aynı sayıda D1 çağrısı (own okuma + 1 batch + yanıt için own okuma)
  const b = Number(s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, state, last_error)
    VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', 'basarisiz', 'li_400')`).run(u.id, SITE, acc).lastInsertRowid);
  const c = await s.job(u, "linkedin", { approve: false });
  const say = async jid => {
    const p0 = s.n.prepare, b0 = s.n.batch;
    ok(await s.call("POST", `/publish/jobs/${jid}/cancel`, { token: u.token }));
    return [s.n.prepare - p0, s.n.batch - b0];
  };
  const kaldirma = await say(b), iptal = await say(c);
  assert.deepEqual(kaldirma, iptal);
  assert.equal(kaldirma[1], 1);
});

test("ykux3 kesici: kodsuz (NULL) başarısız iş kaldırılınca sayımı değişmez (bağlanmadan önceki kodsuz düşüş önce de sonra da sayılmaz)", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  const acc = await s.connect(u, "linkedin", "abc");
  s.db.prepare("UPDATE social_accounts SET connected_at = datetime('now', '-30 minutes') WHERE id = ?").run(acc);
  const ids = ["-50 minutes", "-45 minutes", "-40 minutes"].map(ago => Number(s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id,
    account_external_id, platform, body, body_hash, state, last_error, updated_at) VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', 'basarisiz', NULL,
    datetime('now', ?))`).run(u.id, SITE, acc, ago).lastInsertRowid));
  const onayli = async () => {
    const id = await s.job(u, "linkedin");
    s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-2 hours') WHERE id = ?").run(id);
    return id;
  };
  const f = fakeProvider(() => LI_OK());
  // Önce: kodsuz eski düşüşler sayılmaz, eski onaylı iş kiralanır
  const a = await onayli();
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(a).state, "yayinlandi");
  s.db.prepare("UPDATE publish_jobs SET updated_at = datetime('now', '-60 minutes') WHERE id = ?").run(a);
  // Sonra: üçü kaldırılır ('dismissed:'), sayım aynı kalır
  for (const id of ids) {
    ok(await s.call("POST", `/publish/jobs/${id}/cancel`, { token: u.token }));
    assert.equal(s.row(id).last_error, "dismissed:");
  }
  const b = await onayli();
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(b).state, "yayinlandi");
});

// ---- ykux7: ayrıntıda bekletme nedeni (held) ve bağlı hesapsız bayat iş (stale_not_connected) ----

test("ykux7 held: planlandi ayrıntısında kira engeli (not_connected, no_scope, breaker, busy, yok → null); her engelde tick işi almaz, null'da alır", async () => {
  assert.deepEqual(HELD, ["not_connected", "no_scope", "breaker", "busy"]);
  const s = setup();
  const u = s.user("a@x.co");
  const acc = await s.connect(u, "linkedin", "abc");
  const held = async id => ok(await s.call("GET", `/publish/jobs/${id}`, { token: u.token })).body.job.held;
  const f = fakeProvider(() => LI_OK());
  // engel yok: null, tick alır
  const temiz = await s.job(u, "linkedin");
  assert.equal(await held(temiz), null);
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(temiz).state, "yayinlandi");
  // planlandi dışındaki durumlarda alan yok (yayinlandi, taslak, onay_bekliyor)
  const d = ok(await s.call("GET", `/publish/jobs/${temiz}`, { token: u.token })).body.job;
  assert.equal("held" in d, false);
  const taslak = await s.job(u, "linkedin", { approve: false });
  assert.equal("held" in ok(await s.call("GET", `/publish/jobs/${taslak}`, { token: u.token })).body.job, false);
  // liste ve eylem yanıtında alan yok
  const bekleyen = await s.job(u, "linkedin");
  assert.equal(ok(await s.call("GET", "/publish/jobs", { token: u.token })).body.jobs.some(j => "held" in j), false);
  // busy: hesapta yayınlanan başka iş var
  s.db.prepare("UPDATE publish_jobs SET state = 'yayinlaniyor', lease_until = datetime('now', '+4 minutes') WHERE id = ?").run(temiz);
  assert.equal(await held(bekleyen), "busy");
  assert.equal((await s.tick(f)).leased, 0);
  s.db.prepare("UPDATE publish_jobs SET state = 'yayinlandi', lease_until = NULL, updated_at = datetime('now', '-3 hours') WHERE id = ?").run(temiz);
  // no_scope: yazma kapsamı yok (busy'den önce gelir)
  s.db.prepare("UPDATE oauth_tokens SET scope = 'r_basicprofile' WHERE user_id = ?").run(u.id);
  assert.equal(await held(bekleyen), "no_scope");
  assert.equal((await s.tick(f)).leased, 0);
  // not_connected: hesap kopuk (no_scope'tan önce gelir) ya da başka kimlikle bağlı
  s.db.prepare("UPDATE social_accounts SET status = 'revoked', external_id = NULL WHERE id = ?").run(acc);
  assert.equal(await held(bekleyen), "not_connected");
  s.db.prepare("UPDATE social_accounts SET status = 'error', error = 'reauth_required', external_id = 'abc' WHERE id = ?").run(acc);
  assert.equal(await held(bekleyen), "not_connected");
  s.db.prepare("UPDATE oauth_tokens SET scope = ? WHERE user_id = ?").run(`r_basicprofile ${WRITE_SCOPE.linkedin}`, u.id);
  s.db.prepare("UPDATE social_accounts SET status = 'connected', error = NULL, external_id = 'abc-yeni' WHERE id = ?").run(acc);
  assert.equal(await held(bekleyen), "not_connected", "başka kimlik: kira almaz (hazırlık onay_bekliyor'a çevirir)");
  s.db.prepare("DELETE FROM oauth_tokens WHERE user_id = ?").run(u.id);
  s.db.prepare("UPDATE social_accounts SET external_id = 'abc' WHERE id = ?").run(acc);
  assert.equal(await held(bekleyen), "no_scope", "token satırı yok");
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope, expires_at) VALUES (?, 'linkedin', ?, ?, datetime('now', '+30 days'))")
    .run(u.id, await encrypt(s.env, `tok-linkedin-${u.id}`), `r_basicprofile ${WRITE_SCOPE.linkedin}`);
  assert.equal(await held(bekleyen), null);
  // breaker: son 3 sonuç başarısız ve iş son hatadan önce onaylandı
  const fail = ago => s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, state, last_error,
    updated_at) VALUES (?, ?, ?, 'abc', 'linkedin', 'x', 'h', 'basarisiz', 'li_500', datetime('now', ?))`).run(u.id, SITE, acc, ago);
  for (const ago of ["-30 minutes", "-20 minutes", "-10 minutes"]) fail(ago);
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-1 hours') WHERE id = ?").run(bekleyen);
  assert.equal(await held(bekleyen), "breaker");
  assert.equal((await s.tick(f)).leased, 0);
  // taze onay kesiciyi açar: held null ve tick alır
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now') WHERE id = ?").run(bekleyen);
  assert.equal(await held(bekleyen), null);
  assert.equal((await s.tick(f)).leased, 1);
  // başkasının işi 404 (held sorgusu da kullanıcıya bağlı)
  const v = s.user("v@x.co");
  fails(await s.call("GET", `/publish/jobs/${bekleyen}`, { token: v.token }), 404, "not_found");
});

test("ykux7 held: kira ile aynı metin (KAPSAM_SQL + KESICI_SQL LEASE_SQL içinde); ayrıntı yalnız planlandi'da +1 okuma, sorgu publish_jobs'u taramaz", async () => {
  const kesici = /\(\(SELECT count\(\*\) FROM \(SELECT c2\.state FROM publish_jobs c2[\s\S]*?AND j\.approved_at <= \(SELECT max\(c\.updated_at\)[\s\S]*?\)\)/.exec(HELD_SQL);
  assert.ok(kesici && LEASE_SQL.includes(kesici[0].replace(/\bc2?\.user_id = j\.user_id AND /g, "")), "kesici metni kirayla aynı (yalnız kullanıcı süzgeci eki)");
  assert.equal((kesici[0].match(/\bc2?\.user_id = j\.user_id AND /g) || []).length, 2);
  assert.doesNotMatch(LEASE_SQL, /user_id = j\.user_id AND c/, "kira metni değişmedi");
  const kapsam = /instr\(' ' \|\| replace\(COALESCE\(t\.scope[\s\S]*?END \|\| ' '\) > 0/.exec(HELD_SQL);
  assert.ok(kapsam && LEASE_SQL.includes(kapsam[0]), "kapsam metni kirayla aynı");
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "linkedin", "abc");
  const p = await s.job(u, "linkedin");
  const o = await s.job(u, "linkedin", { approve: false });
  ok(await s.call("POST", `/publish/jobs/${o}/submit`, { token: u.token }));
  const say = async id => { const p0 = s.n.prepare; ok(await s.call("GET", `/publish/jobs/${id}`, { token: u.token })); return s.n.prepare - p0; };
  const planli = await say(p), onay = await say(o);
  assert.equal(planli, onay + 1, "planlandi +1 okuma, öteki durumlarda ek okuma yok");
  assert.ok(s.n.sql.includes(HELD_SQL));
  const plan = s.db.prepare(`EXPLAIN QUERY PLAN ${HELD_SQL}`).all(p, u.id).map(x => x.detail).join(" | ");
  // iş birincil anahtarla; kesici pencere ve son hata sorguları publish_user (user_id) dizininden (bütün yayinlandi satırlarını taramaz)
  assert.match(plan, /SEARCH j USING INTEGER PRIMARY KEY/, plan);
  assert.equal((plan.match(/SEARCH c2? USING INDEX publish_user \(user_id=\?\)/g) || []).length, 2, plan);
  assert.doesNotMatch(plan, /SCAN (publish_jobs|j|c|c2|b)$/m, plan);
});

test("ykux7 stale_not_connected: 24 sa bayat işin hesabı bağlı değilse kod ve olay notu 'stale_not_connected', bağlıysa 'stale'; kesici ikisini de saymaz", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  const accA = await s.connect(a, "linkedin", "aa");
  await s.connect(b, "linkedin", "bb");
  const kopuk = await s.job(a, "linkedin");
  const bagli = await s.job(b, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET run_at = datetime('now', '-25 hours') WHERE id IN (?, ?)").run(kopuk, bagli);
  s.db.prepare("UPDATE social_accounts SET status = 'revoked', external_id = NULL WHERE id = ?").run(accA);
  const f = fakeProvider(() => LI_OK());
  assert.equal((await s.tick(f)).leased, 0);
  assert.deepEqual([s.row(kopuk).state, s.row(kopuk).last_error], ["basarisiz", "stale_not_connected"]);
  assert.deepEqual(s.lastEvent(kopuk), { from_state: "planlandi", to_state: "basarisiz", note: "stale_not_connected", actor: null });
  assert.deepEqual([s.row(bagli).state, s.row(bagli).last_error], ["basarisiz", "stale"]);
  assert.equal(s.lastEvent(bagli).note, "stale");
  // TikTok'ta yüklenmiş iş yine kontrol/tt_processing_timeout (öncelik değişmez) — CASE'in ilk dalı aynı
  // Kesici: 3 stale_not_connected düşüşü sayılmaz; yeniden bağlanınca önceden onaylanmış iş kiralanır
  for (let i = 0; i < 2; i++) {
    const id = Number(s.db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, state, last_error,
      updated_at) VALUES (?, ?, ?, 'aa', 'linkedin', 'x', 'h', 'basarisiz', 'stale_not_connected', datetime('now', ?))`).run(a.id, SITE, accA, `-${i + 1} minutes`).lastInsertRowid);
    assert.ok(id);
  }
  s.db.prepare("UPDATE social_accounts SET status = 'connected', external_id = 'aa' WHERE id = ?").run(accA);
  const sonra = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET approved_at = datetime('now', '-3 hours') WHERE id = ?").run(sonra);
  assert.equal(ok(await s.call("GET", `/publish/jobs/${sonra}`, { token: a.token })).body.job.held, null, "bayat düşüşler kesici değil");
  assert.equal((await s.tick(f)).leased, 1);
  assert.equal(s.row(sonra).state, "yayinlandi");
  // kaldırılan (dismissed:) stale_not_connected da sayılmaz
  ok(await s.call("POST", `/publish/jobs/${kopuk}/cancel`, { token: a.token }));
  assert.equal(s.row(kopuk).last_error, "dismissed:stale_not_connected");
  // yeniden deneme taze onaydır: hesap bağlıyken açılır
  const yeni = await s.job(a, "linkedin");
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', last_error = 'stale_not_connected' WHERE id = ?").run(yeni);
  ok(await s.call("POST", `/publish/jobs/${yeni}/retry`, { token: a.token }));
  assert.deepEqual([s.row(yeni).state, s.row(yeni).last_error], ["planlandi", null]);
});

test("ykux7 stale_not_connected: IG yeniden denemede ölü konteyner 'stale' gibi atılır", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  await s.connect(u, "instagram", "1789");
  const id = await s.job(u, "instagram", { body: "Reel", media_url: "https://cdn.example.com/klip.mp4" });
  s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', last_error = 'stale_not_connected', container_id = 'C1' WHERE id = ?").run(id);
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).container_id, null);
});

// ---- smc-ka-hata1: hesap-2 (bayat ekrandan onay) + hesap-1 (kaybolan yanıt) ----
const gor = j => ({ ozet: j.ozet, run_at: j.run_at });
const oku = async (s, u, id) => (await s.call("GET", `/publish/jobs/${id}`, { token: u.token })).body.job;
async function bekleyen(o = {}) {
  const s = setup(), u = s.user("a@x.co");
  await s.connect(u, "linkedin", "100");
  const id = await s.job(u, "linkedin", { approve: false, body: "Eski metin" });
  ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { run_at: isoAgo(-3600) } }));
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
  if (o.hata) s.db.prepare("UPDATE publish_jobs SET state = 'basarisiz', last_error = 'li_500', attempts = 3 WHERE id = ?").run(id);
  return { s, u, id, ekran: await oku(s, u, id) };
}

test("hesap-2: bayat ekrandan onay 409 changed alır; metin ya da saat değiştiyse yayın planlanmaz", async () => {
  for (const degis of [{ body: "Yeni metin" }, { run_at: isoAgo(-7200) }]) {
    const { s, u, id, ekran } = await bekleyen();
    ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: degis }));
    const r = await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { gorulen: gor(ekran) } });
    fails(r, 409, "changed");
    assert.equal(s.row(id).state, "onay_bekliyor");
    assert.equal(s.row(id).approved_at, null);
    const yeni = await oku(s, u, id);
    assert.deepEqual(r.body.job, yeni, "yanıt işin güncel hâlini taşır");
    // güncel hâli gören kullanıcı onaylar
    ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { gorulen: gor(yeni) } }));
    assert.equal(s.row(id).state, "planlandi");
  }
});

test("hesap-2: ekranda seçilen yeni saat, bayat metni onaylatmaz; biçim ayarı değişince de 409", async () => {
  const { s, u, id, ekran } = await bekleyen();
  ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { media_url: "https://cdn.example.com/a.jpg", media_type: "image", platform_opts: { format: "image" } } }));
  fails(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(-5000), gorulen: gor(ekran) } }), 409, "changed");
  assert.equal(s.row(id).state, "onay_bekliyor");
});

test("hesap-2: yeniden dene de ekrandaki hâli arar", async () => {
  const { s, u, id, ekran } = await bekleyen({ hata: true });
  // başka ekranda yeniden denendi, düzenlendi, yine düştü
  s.db.prepare("UPDATE publish_jobs SET body = 'Yeni', body_hash = 'yeni' WHERE id = ?").run(id);
  fails(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: { gorulen: gor(ekran) } }), 409, "changed");
  assert.equal(s.row(id).state, "basarisiz");
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token, body: { gorulen: gor(await oku(s, u, id)) } }));
  assert.equal(s.row(id).state, "planlandi");
});

test("hesap-2: yarış yok: denetimle durum değişimi arasında yalnız saat değişse bile planlanmaz", async () => {
  for (const [ad, sql, kod] of [
    ["saat", "UPDATE publish_jobs SET run_at = datetime('now', '+5 hours') WHERE id = ?", "changed"],
    ["metin", "UPDATE publish_jobs SET body = 'Araya giren', body_hash = 'araya' WHERE id = ?", "changed"],
    ["durum", "UPDATE publish_jobs SET state = 'iptal' WHERE id = ?", "state"],
  ]) {
    const { s, u, id, ekran } = await bekleyen();
    const batch = s.env.DB.batch;
    s.env.DB.batch = async l => { s.env.DB.batch = batch; s.db.prepare(sql).run(id); return batch(l); };
    const olay = s.events(id).length;
    const r = await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { gorulen: gor(ekran) } });
    fails(r, 409, kod);
    assert.notEqual(s.row(id).state, "planlandi", ad);
    assert.equal(s.events(id).length, olay, "olay yazılmaz");
    if (kod === "changed") assert.deepEqual(r.body.job, await oku(s, u, id));
  }
});

test("hesap-2: yeni worker + eski istemci: gorulen alanı yoksa eski davranış sürer (onay ve yeniden dene)", async () => {
  for (const govde of [undefined, {}, { run_at: isoAgo(-5000) }]) {
    const { s, u, id } = await bekleyen();
    ok(await s.call("PUT", `/publish/jobs/${id}`, { token: u.token, body: { body: "Yeni metin" } }));
    ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: govde }));
    assert.equal(s.row(id).state, "planlandi");
  }
  const { s, u, id } = await bekleyen({ hata: true });
  ok(await s.call("POST", `/publish/jobs/${id}/retry`, { token: u.token }));
  assert.equal(s.row(id).state, "planlandi");
});

test("hesap-2: saatsiz iş (run_at null) ve başkasının işi: null eşleşir, sahiplik denetimi aynen 404", async () => {
  const s = setup(), a = s.user("a@x.co"), b = s.user("b@x.co");
  await s.connect(a, "linkedin", "100");
  const id = await s.job(a, "linkedin", { approve: false });
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: a.token }));
  const j = await oku(s, a, id);
  assert.equal(j.run_at, null);
  fails(await s.call("POST", `/publish/jobs/${id}/approve`, { token: b.token, body: { run_at: isoAgo(-60), gorulen: gor(j) } }), 404, "not_found");
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: a.token, body: { run_at: isoAgo(-60), gorulen: gor(j) } }));
});

test("hesap-1: aynı rid ikinci içerikle gelince eski iş döner (dup); PUT ile güncellenip onaya giden tek iş yeni metni taşır", async () => {
  const s = setup(), u = s.user("a@x.co");
  await s.connect(u, "linkedin", "100");
  const ilk = ok(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "r-kayip", platform: "linkedin", body: "Yanlıs metin" } }));
  const iki = ok(await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "r-kayip", platform: "linkedin", body: "Doğru metin" } }));
  assert.equal(iki.body.dup, true);
  assert.equal(iki.body.job.id, ilk.body.job.id);
  assert.equal(iki.body.job.body, "Yanlıs metin", "sunucu eskisini korur; istemci bunu fark etmeli");
  ok(await s.call("PUT", `/publish/jobs/${ilk.body.job.id}`, { token: u.token, body: { body: "Doğru metin", media_url: "", media_type: "image", run_at: null, platform_opts: null } }));
  ok(await s.call("POST", `/publish/jobs/${ilk.body.job.id}/submit`, { token: u.token }));
  assert.equal(s.db.prepare("SELECT count(*) AS n FROM publish_jobs").get().n, 1);
  assert.deepEqual([s.row(ilk.body.job.id).body, s.row(ilk.body.job.id).state], ["Doğru metin", "onay_bekliyor"]);
});

// ---- li2ux9 (CK-8): listede oturum sahibinin LinkedIn hesabının adı ve durumu ----

const hesapOku = async (s, u, yol = "/publish/jobs", o = {}) => ok(await s.call("GET", yol, { token: u.token, ...o })).body.li_hesap;

test("li2ux9: li_hesap yalnız ad + durum döner; bağlı, yetkisi eksik, düşen, süresi biten, askıdaki, iptal ve hiç olmayan hesap", async () => {
  const s = setup(), u = s.user("a@x.co");
  assert.deepEqual(await hesapOku(s, u), { ad: null, durum: "yok" });
  const acc = await s.connect(u, "linkedin", "li-100");
  const hes = (k, v) => s.db.prepare(`UPDATE social_accounts SET ${k} = ? WHERE id = ?`).run(v, acc);
  const tok = (k, v) => s.db.prepare(`UPDATE oauth_tokens SET ${k} = ? WHERE user_id = ?`).run(v, u.id);
  hes("handle", "  Ayşe Yılmaz ");
  assert.deepEqual(await hesapOku(s, u), { ad: "Ayşe Yılmaz", durum: "bagli" });
  hes("handle", null);
  assert.deepEqual(await hesapOku(s, u), { ad: null, durum: "bagli" }, "ad kaydı yoksa null");
  hes("handle", "Ayşe Yılmaz");
  // onayın reconnect_required dediği kapsam
  tok("scope", "openid profile");
  assert.deepEqual(await hesapOku(s, u), { ad: "Ayşe Yılmaz", durum: "yeniden" });
  tok("scope", WRITE_SCOPE.linkedin);
  // süresi biten belirteç: yenileme belirteci varsa cron yeniler, yoksa yeniden bağlanmadan yayın çıkmaz (renewToken "hard")
  tok("expires_at", "2020-01-01 00:00:00");
  assert.equal((await hesapOku(s, u)).durum, "yeniden");
  tok("refresh_token", "sifreli");
  assert.equal((await hesapOku(s, u)).durum, "bagli");
  for (const [st, want] of [["error", { ad: "Ayşe Yılmaz", durum: "yeniden" }], ["pending", { ad: null, durum: "yok" }], ["revoked", { ad: null, durum: "yok" }]]) {
    hes("status", st);
    assert.deepEqual(await hesapOku(s, u), want, st);
  }
  // iş açmanın not_connected dediği hâl
  hes("status", "connected"); hes("external_id", null);
  assert.deepEqual(await hesapOku(s, u), { ad: null, durum: "yok" });
});

test("li2ux9: durum iş açma ve onayın kararıyla aynı (bağlı değil → 404, kapsam yok → reconnect_required, bağlı → planlanır)", async () => {
  const s = setup(), u = s.user("a@x.co");
  const ac = rid => s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform: "linkedin", body: `Metin ${rid}` } });
  assert.equal((await hesapOku(s, u)).durum, "yok");
  fails(await ac("r-1"), 404, "not_found");
  await s.connect(u, "linkedin", "li-100", { scope: "openid" });
  assert.equal((await hesapOku(s, u)).durum, "yeniden");
  const id = ok(await ac("r-2")).body.job.id;
  ok(await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token }));
  fails(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }), 409, "reconnect_required");
  s.db.prepare("UPDATE oauth_tokens SET scope = ?").run(WRITE_SCOPE.linkedin);
  assert.equal((await hesapOku(s, u)).durum, "bagli");
  ok(await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: isoAgo(60) } }));
});

test("li2ux9: başka kullanıcının hesabı istenemez; belirteç, kimlik ve kapsam yanıta sızmaz", async () => {
  const s = setup(), a = s.user("a@x.co"), b = s.user("b@x.co");
  const acc = await s.connect(b, "linkedin", "li-gizli-777", { token: "tok-gizli" });
  s.db.prepare("UPDATE social_accounts SET handle = 'Başkası' WHERE id = ?").run(acc);
  for (const q of ["", `?user_id=${b.id}`, `?user=${b.id}`, `?account_id=${acc}`, `?hesap=${acc}&platform=linkedin`]) {
    const r = ok(await s.call("GET", `/publish/jobs${q}`, { token: a.token }));
    assert.deepEqual(r.body.li_hesap, { ad: null, durum: "yok" }, q);
    assert.doesNotMatch(JSON.stringify(r.body), /Başkası|gizli/, q);
  }
  fails(await s.call("GET", `/publish/jobs?user_id=${b.id}`), 401, "auth");
  const r = ok(await s.call("GET", "/publish/jobs", { token: b.token }));
  assert.deepEqual(r.body.li_hesap, { ad: "Başkası", durum: "bagli" });
  assert.doesNotMatch(JSON.stringify(r.body), /gizli|w_member_social|access_token|external_id/);
});

test("li2ux9: Instagram hesabı LinkedIn adına karışmaz; LinkedIn kapalıysa alan ve sorgu yok; hesap okunamazsa liste yine döner", async () => {
  const s = setup(), u = s.user("a@x.co");
  await s.connect(u, "instagram", "ig-1");
  assert.deepEqual(await hesapOku(s, u), { ad: null, durum: "yok" });
  s.n.sql.length = 0;
  const kapali = ok(await s.call("GET", "/publish/jobs", { token: u.token, e: { ...s.env, PUBLISH_PLATFORMS: "instagram" } })).body;
  assert.equal("li_hesap" in kapali, false);
  assert.ok(!s.n.sql.some(q => /oauth_tokens/.test(q)));
  await s.connect(u, "linkedin", "li-1");
  await s.job(u, "linkedin", { approve: false });
  const bozuk = { ...s.env, DB: { ...s.env.DB, prepare: q => { if (/oauth_tokens/.test(q)) throw new Error("D1"); return s.env.DB.prepare(q); } } };
  const l = ok(await s.call("GET", "/publish/jobs", { token: u.token, e: bozuk })).body;
  assert.equal("li_hesap" in l, false);
  assert.equal(l.jobs.length, 1);
});
