// node --test src/publish-ozet.test.mjs — gbux3: GET /publish/jobs?ozet=1 (Genel bakış "Bekleyenler" kartının kaynağı).
// Eylem bekleyen üç durumun (onay_bekliyor, basarisiz, kontrol) ve planlanmış işlerin sayısı döner; sayım kuyruk listesinin
// açık kümesinde (ykux7: açık işlerin hepsi; eskiden son 100 iş). Gövde, medya ve platform listesi gönderilmez. Plan kapısı (SMC basic/deneme)
// sorgu çalıştırmadan { plan_required: "pro", ozet: null } verir. ozet'siz liste yanıtı, kapılar ve 503/401 davranışı aynı kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { publish, OZET_STATES, OZET_SQL, LIST_SQL, ACIK_STATES, BITTI_STATES, BITTI_LIMIT } = await import("./publish.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIGRATIONS = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0016_publish"].map(n => read(`../migrations/${n}.sql`));
const PLANS_SQL = read("../migrations/0018_plans.sql");

// D1 sahtesi (publish.test.mjs ile aynı) + sayaç: hangi SQL'in kaç kez çalıştığı
function d1(db, n) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  return { prepare: sql => { n.sql.push(sql); return stmt(sql); }, batch: async () => { throw new Error("batch beklenmiyor"); } };
}

const ORIGIN = "http://localhost:8788", BC = "brandcorner.co", SMC = "app.socialmediacorner.co", APP = "https://app.socialmediacorner.co";
const ON = { PUBLISH_ENABLED: "1", PUBLISH_SITES: `${BC},${SMC}`, PUBLISH_PLATFORMS: "linkedin,instagram", PUBLISH_PER_RUN: "3" };
const ALL_STATES = ["taslak", "onay_bekliyor", "planlandi", "yayinlaniyor", "yayinlandi", "basarisiz", "kontrol", "iptal"];

function setup(extra = {}, { plans = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIGRATIONS) db.exec(m);
  if (plans) db.exec(PLANS_SQL);
  const n = { sql: [] };
  const env = { DB: d1(db, n), DEV_ORIGINS: ORIGIN, ALLOWED_HOSTS: `${BC},${SMC}`, ACCOUNTS_ENABLED: "1", ...ON, ...extra };
  const call = async (path, { token, origin = ORIGIN, method = "GET", body, e = env } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await publish(req, new URL(req.url), e, origin);
    return { status: res.status, body: await res.json() };
  };
  const user = (email, site = BC, plan = null) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
    if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
    const token = randomBytes(32).toString("base64url");
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))")
      .run(createHash("sha256").update(token).digest("hex"), id);
    const acc = Number(db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'linkedin', 'hesap', ?, 'connected')")
      .run(id, `li-${id}`).lastInsertRowid);
    return { id, token, acc, site };
  };
  let seq = 0;
  // Doğrudan satır: durum makinesinden bağımsız, sayım için yeterli sütunlar
  const jobs = (u, state, k = 1) => {
    for (let i = 0; i < k; i++) {
      db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, state, rid)
        VALUES (?, ?, ?, ?, 'linkedin', 'Gönderi', 'h', ?, ?)`).run(u.id, u.site, u.acc, `li-${u.id}`, state, `r-${++seq}`);
    }
  };
  const jobSql = () => n.sql.filter(s => /publish_jobs/.test(s));
  return { db, env, n, call, user, jobs, jobSql };
}
const ZERO = { onay_bekliyor: 0, basarisiz: 0, kontrol: 0, planlandi: 0 };

test("ozet: eylem bekleyen + planlanmış dört durum sabit sırada", () => {
  assert.deepEqual(OZET_STATES, ["onay_bekliyor", "basarisiz", "kontrol", "planlandi"]);
  for (const s of OZET_STATES) assert.ok(ALL_STATES.includes(s), s);
});

test("ozet: plan kapısı (SMC demo/basic/bilinmeyen/plan sütunu yok) → plan_required 'pro', ozet null; iş sorgusu hiç çalışmaz", async () => {
  for (const plan of ["demo", "basic", "bilinmeyen"]) {
    const s = setup();
    const u = s.user(`${plan}@x.co`, SMC, plan);
    s.jobs(u, "onay_bekliyor", 2); // eskiden kalan işler bile sayılmaz (kilitli araç boş ya da dolu gibi görünmez)
    s.jobs(u, "basarisiz");
    s.n.sql.length = 0;
    const r = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body, { ok: true, plan_required: "pro", ozet: null }, plan);
    assert.deepEqual(s.jobSql(), [], `${plan}: publish_jobs'a dokunulmamalı`);
  }
  const s0 = setup({}, { plans: false }); // 0018 yok: planOf null → kapalı
  const z = s0.user("z@x.co", SMC);
  assert.deepEqual((await s0.call("/publish/jobs?ozet=1", { token: z.token, origin: APP })).body, { ok: true, plan_required: "pro", ozet: null });
});

test("ozet: boş kullanıcı → dört durum da 0; SMC pro/enterprise'ta plan_required null", async () => {
  const s = setup();
  for (const plan of ["pro", "enterprise"]) {
    const u = s.user(`${plan}@x.co`, SMC, plan);
    const r = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { ok: true, plan_required: null, ozet: ZERO });
  }
});

test("ozet: her durum ayrı sayılır; taslak, yayinlaniyor, yayinlandi ve iptal sayılmaz", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  const want = { onay_bekliyor: 2, basarisiz: 3, kontrol: 1, planlandi: 4 };
  for (const [st, k] of Object.entries(want)) s.jobs(u, st, k);
  for (const st of ["taslak", "yayinlaniyor", "yayinlandi", "iptal"]) s.jobs(u, st, 5);
  const r = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP });
  assert.deepEqual(r.body.ozet, want);
  // Yalnız biri dolu: öteki üçü 0 olarak gelir (eksik anahtar yok)
  const v = s.user("v@x.co", SMC, "pro");
  s.jobs(v, "kontrol", 2);
  assert.deepEqual((await s.call("/publish/jobs?ozet=1", { token: v.token, origin: APP })).body.ozet, { ...ZERO, kontrol: 2 });
});

test("ozet: başka kullanıcının işi sayılmaz (aynı site ve başka site)", async () => {
  const s = setup();
  const a = s.user("a@x.co", SMC, "pro"), b = s.user("b@x.co", SMC, "pro"), c = s.user("c@x.co", BC);
  s.jobs(b, "onay_bekliyor", 3);
  s.jobs(b, "basarisiz", 2);
  s.jobs(c, "planlandi", 4);
  s.jobs(a, "planlandi");
  assert.deepEqual((await s.call("/publish/jobs?ozet=1", { token: a.token, origin: APP })).body.ozet, { ...ZERO, planlandi: 1 });
  assert.deepEqual((await s.call("/publish/jobs?ozet=1", { token: b.token, origin: APP })).body.ozet, { ...ZERO, onay_bekliyor: 3, basarisiz: 2 });
});

test("ozet: yanıtta gövde, medya, platform listesi yok; tek sorgu, kullanıcı bağlı ve publish_user diziniyle", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  s.jobs(u, "onay_bekliyor");
  s.n.sql.length = 0;
  const r = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP });
  assert.deepEqual(Object.keys(r.body).sort(), ["ok", "ozet", "plan_required"]);
  for (const k of ["jobs", "platforms", "media_types", "media_mimes", "li_formats", "media_upload", "enabled"]) assert.equal(k in r.body, false, k);
  assert.doesNotMatch(JSON.stringify(r.body), /Gönderi/);
  const q = s.jobSql();
  assert.equal(q.length, 1, q.join("\n"));
  assert.equal(q[0], OZET_SQL);
  assert.match(q[0].replace(/\s+/g, " "), /^SELECT state, count\(\*\) AS n FROM \(SELECT state, id FROM publish_jobs WHERE user_id = \? AND state IN \((\?, ){5}\?\) ORDER BY state = 'basarisiz', id DESC LIMIT 300\) WHERE state IN \(\?, \?, \?, \?\) GROUP BY state$/);
  // Y8: (user_id, state) dizini yok; planlayıcı kullanıcının satırlarını publish_user (user_id, id) ile arar, tabloyu taramaz (ykux7: göç yok)
  const plan = s.db.prepare(`EXPLAIN QUERY PLAN ${q[0]}`).all(u.id, ...ACIK_STATES, ...OZET_STATES).map(x => x.detail).join(" | ");
  assert.match(plan, /SEARCH publish_jobs USING (COVERING )?INDEX publish_user \(user_id=\?\)/, plan);
  assert.doesNotMatch(plan, /SCAN publish_jobs/, plan);
});

test("ozet: brandcorner.co'da plan kapısı yok, yanıtta plan_required alanı yok (liste ile aynı kural)", async () => {
  const s = setup();
  const u = s.user("bc@x.co", BC); // 0018 varsayılanı basic: brandcorner'da kapı yok
  s.jobs(u, "basarisiz", 2);
  const r = await s.call("/publish/jobs?ozet=1", { token: u.token });
  assert.deepEqual(r.body, { ok: true, ozet: { ...ZERO, basarisiz: 2 } });
});

test("ozet: ozet olmadan (ya da ozet=0/true/boş) liste yanıtı aynen; plan kapılı listede de değişmez", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro"), b = s.user("basic@x.co", SMC, "basic");
  s.jobs(u, "onay_bekliyor");
  s.jobs(u, "yayinlandi");
  const base = (await s.call("/publish/jobs", { token: u.token, origin: APP })).body;
  assert.equal(base.ok, true);
  assert.equal(base.jobs.length, 2);
  assert.equal(base.plan_required, null);
  assert.equal("ozet" in base, false);
  // ykux7: done_limit (bitmiş işlerin sınırı; istemcinin "son N" ipucu) eklendi. li2ux9: li_hesap (oturum sahibinin LinkedIn adı + durumu)
  assert.deepEqual(Object.keys(base).sort(), ["done_limit", "enabled", "jobs", "li_formats", "li_hesap", "media_mimes", "media_types", "media_upload", "ok", "plan_required", "platforms"]);
  assert.equal(base.done_limit, 50);
  for (const q of ["?ozet=0", "?ozet=true", "?ozet=", "?ozet=1x", "?OZET=1"]) {
    assert.deepEqual((await s.call(`/publish/jobs${q}`, { token: u.token, origin: APP })).body, base, q);
  }
  const lb = (await s.call("/publish/jobs", { token: b.token, origin: APP })).body;
  assert.deepEqual([lb.jobs, lb.plan_required, "ozet" in lb], [[], "pro", false]);
});

test("ozet: kapılar aynı — bölüm kapalı/site listede yok 503 not_ready (0 D1), oturumsuz 401, izinsiz origin 403", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  for (const e of [{ ...s.env, PUBLISH_ENABLED: "0" }, { ...s.env, PUBLISH_SITES: BC }, { ...s.env, PUBLISH_PLATFORMS: "" }]) {
    s.n.sql.length = 0;
    const r = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP, e });
    assert.deepEqual([r.status, r.body], [503, { ok: false, error: "not_ready" }]);
    assert.equal(s.n.sql.length, 0);
  }
  const r401 = await s.call("/publish/jobs?ozet=1", { origin: APP });
  assert.deepEqual([r401.status, r401.body.error], [401, "auth"]);
  const r403 = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: "https://kotu.example" });
  assert.equal(r403.status, 403);
  // MEDYA (KV) bağlaması sayımı etkilemez: liste gibi çalışır (media_upload yalnız listede)
  s.jobs(u, "planlandi");
  const withKv = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP, e: { ...s.env, MEDYA: {} } });
  assert.deepEqual(withKv.body.ozet, { ...ZERO, planlandi: 1 });
});

test("ozet: yalnız GET /publish/jobs'ta; POST ?ozet=1 iş açma yoluna gider, /publish/jobs/:id?ozet=1 tek işi gösterir", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  const p = await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP, method: "POST", body: { rid: "o1", platform: "linkedin", body: "Merhaba" } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.equal(p.body.job.state, "taslak");
  const one = await s.call(`/publish/jobs/${p.body.job.id}?ozet=1`, { token: u.token, origin: APP });
  assert.equal(one.body.job.id, p.body.job.id);
  assert.equal("ozet" in one.body, false);
  const b = s.user("basic@x.co", SMC, "basic");
  assert.equal((await s.call("/publish/jobs?ozet=1", { token: b.token, origin: APP, method: "POST", body: { rid: "o2", platform: "linkedin", body: "x" } })).body.error, "plan_required");
});

test("ykux7 (Y-1): 100'den fazla işte eski açık işler listede ve özette — özet listedeki başarısız/kontrol/onay/planlı sayısına eşit", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  s.jobs(u, "basarisiz", 2); // en eski iki iş: eskiden listenin dışına düşerdi
  s.jobs(u, "kontrol");
  s.jobs(u, "planlandi"); // eski planlı iş (uzak tarih): eskiden ekrandan ve sayıdan düşüp habersiz yayınlanırdı
  s.jobs(u, "taslak");
  s.jobs(u, "yayinlandi", 97);
  s.jobs(u, "iptal", 3);
  s.jobs(u, "basarisiz"); // son işler
  s.jobs(u, "onay_bekliyor", 2);
  s.jobs(u, "planlandi");
  const list = (await s.call("/publish/jobs", { token: u.token, origin: APP })).body.jobs;
  const say = st => list.filter(j => j.state === st).length;
  // açıkların hepsi + bitmişlerin son BITTI_LIMIT tanesi; sıra eskisi gibi id azalan
  assert.deepEqual([say("basarisiz"), say("kontrol"), say("planlandi"), say("taslak"), say("onay_bekliyor")], [3, 1, 2, 1, 2]);
  assert.equal(say("yayinlandi") + say("iptal"), BITTI_LIMIT);
  assert.equal(say("iptal"), 3, "en yeni bitmişler");
  assert.equal(list.length, 9 + BITTI_LIMIT);
  assert.deepEqual(list.map(j => j.id), list.map(j => j.id).slice().sort((a, b) => b - a));
  const ozet = (await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP })).body.ozet;
  assert.deepEqual(ozet, Object.fromEntries(OZET_STATES.map(st => [st, say(st)])));
  assert.deepEqual(ozet, { onay_bekliyor: 2, basarisiz: 3, kontrol: 1, planlandi: 2 });
  // Bitmiş işi az olan hesapta hepsi döner (sınır yalnız bitmişlere)
  const v = s.user("v@x.co", SMC, "pro");
  s.jobs(v, "kontrol");
  s.jobs(v, "yayinlandi", 10);
  const lv = (await s.call("/publish/jobs", { token: v.token, origin: APP })).body.jobs;
  assert.equal(lv.length, 11);
  assert.deepEqual((await s.call("/publish/jobs?ozet=1", { token: v.token, origin: APP })).body.ozet, { ...ZERO, kontrol: 1 });
});

test("ykux7: liste tek D1 çağrısı (iki SELECT, UNION ALL), ikisi de publish_user dizini; 8 durumun hepsi iki kümeden birinde", async () => {
  assert.deepEqual([...ACIK_STATES, ...BITTI_STATES].sort(), ALL_STATES.slice().sort());
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  for (const st of ALL_STATES) s.jobs(u, st, 3);
  s.n.sql.length = 0;
  const r = await s.call("/publish/jobs", { token: u.token, origin: APP });
  assert.equal(r.body.jobs.length, 24);
  const q = s.jobSql();
  assert.deepEqual(q, [LIST_SQL]);
  assert.equal((q[0].match(/\bFROM publish_jobs\b/g) || []).length, 2, "iki tablo okuması (açık + bitmiş); dış SELECT'ler yalnız sarmalayıcı");
  assert.match(q[0], /UNION ALL/);
  const plan = s.db.prepare(`EXPLAIN QUERY PLAN ${q[0]}`).all(u.id, ...ACIK_STATES, u.id, ...BITTI_STATES).map(x => x.detail).join(" | ");
  assert.equal((plan.match(/SEARCH publish_jobs USING (COVERING )?INDEX publish_user \(user_id=\?\)/g) || []).length, 2, plan);
  assert.doesNotMatch(plan, /SCAN publish_jobs/, plan);
});

test("ykux7: açık küme güvenlik tavanı (300) dolarsa önce en eski başarısızlar düşer; planlı iş düşmez, özet listeyle aynı", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  s.jobs(u, "planlandi"); // en eski iş
  s.jobs(u, "basarisiz", 305);
  s.jobs(u, "kontrol");
  const list = (await s.call("/publish/jobs", { token: u.token, origin: APP })).body.jobs;
  const say = st => list.filter(j => j.state === st).length;
  assert.deepEqual([say("planlandi"), say("kontrol"), say("basarisiz")], [1, 1, 298]);
  const ozet = (await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP })).body.ozet;
  assert.deepEqual(ozet, { ...ZERO, planlandi: 1, kontrol: 1, basarisiz: 298 });
  // düşen başarısızlar en eskiler: kalanların en küçük kimliği düşenlerden büyük
  const ids = list.filter(j => j.state === "basarisiz").map(j => j.id);
  assert.equal(Math.min(...ids), list.find(j => j.state === "planlandi").id + 8);
});

// ykux3: başarısız işi kuyruktan kaldırma (basarisiz → iptal) Genel bakış sayısını 1 azaltır; kontrol kaldırılamaz, sayı aynı.
// Bu dosyanın D1 sahtesi batch'i reddeder (özet tek sorgu); kaldırma çağrısı için batch'i sırayla koşan sarmalayıcı.
test("ozet: ykux3 kaldırılan başarısız iş sayıdan düşer (basarisiz −1), kontrol 409 ve sayı aynı; liste işi 'iptal' döner", async () => {
  const s = setup();
  const u = s.user("pro@x.co", SMC, "pro");
  s.jobs(u, "basarisiz", 2);
  s.jobs(u, "kontrol", 1);
  const env = { ...s.env, DB: { ...s.env.DB, batch: async list => { const out = []; for (const st of list) out.push(await st.run()); return out; } } };
  const ozet = async () => (await s.call("/publish/jobs?ozet=1", { token: u.token, origin: APP, e: env })).body.ozet;
  assert.deepEqual(await ozet(), { ...ZERO, basarisiz: 2, kontrol: 1 });
  const [b] = s.db.prepare("SELECT id FROM publish_jobs WHERE state = 'basarisiz' ORDER BY id").all().map(r => r.id);
  const k = s.db.prepare("SELECT id FROM publish_jobs WHERE state = 'kontrol'").get().id;
  const r = await s.call(`/publish/jobs/${b}/cancel`, { token: u.token, origin: APP, method: "POST", e: env });
  assert.equal(r.status, 200);
  assert.equal(r.body.job.state, "iptal");
  assert.deepEqual(await ozet(), { ...ZERO, basarisiz: 1, kontrol: 1 });
  const rk = await s.call(`/publish/jobs/${k}/cancel`, { token: u.token, origin: APP, method: "POST", e: env });
  assert.deepEqual([rk.status, rk.body.error], [409, "state"]);
  assert.deepEqual(await ozet(), { ...ZERO, basarisiz: 1, kontrol: 1 });
  const l = (await s.call("/publish/jobs", { token: u.token, origin: APP, e: env })).body.jobs;
  assert.equal(l.find(j => j.id === b).state, "iptal");
  assert.equal(l.filter(j => j.id === b).length, 1);
});
