// node --test src/publish-media.test.mjs — yayın videosu deposu (publish-media.js, KV bağlaması MEDYA): POST /publish/media
// kapıları ve sınırları, herkese açık GET/HEAD /publish/media/<key> (index.js), liste media_upload, TikTok ve YouTube'un KV'den okuması.
// KV ve D1 sahte (Map, node:sqlite); ağ yok.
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

const { publish, publishTick } = await import("./publish.js");
const { fakeProvider, TT_API, YT_UPLOAD } = await import("./publish-providers.js");
const { MEDIA_MAX, MEDIA_PER_DAY, MEDIA_TTL, MEDIA_PLAN_DAYS, MEDIA_KEY, kvMedia } = await import("./publish-media.js");
const { encrypt } = await import("./oauth.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIGRATIONS = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0016_publish"].map(n => read(`../migrations/${n}.sql`));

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

// KV sahtesi: akış gövdesi okunup bayt olarak saklanır; getWithMetadata stream türünde yeni akış verir
function fakeKV() {
  const m = new Map(), puts = [];
  return {
    m, puts,
    async get(k) { const e = m.get(k); return e && typeof e.value === "string" ? e.value : null; },
    async put(k, v, o = {}) {
      const value = v instanceof ReadableStream ? new Uint8Array(await new Response(v).arrayBuffer()) : v;
      m.set(k, { value, ...o });
      puts.push({ k, o });
    },
    async getWithMetadata(k, o) {
      assert.equal(o?.type, "stream");
      const e = m.get(k);
      return e ? { value: new Response(e.value).body, metadata: e.metadata ?? null } : { value: null, metadata: null };
    },
  };
}

const ORIGIN = "http://localhost:8788", SITE = "brandcorner.co", APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const KEY = Buffer.alloc(32, 7).toString("base64url");
const ON = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SITE, PUBLISH_PLATFORMS: "linkedin,instagram,tiktok", TIKTOK_CLIENT_KEY: "ck-test", TIKTOK_CLIENT_SECRET: "cs-test" };
const quiet = () => {};
const BYTES = n => new Uint8Array(n).map((_, i) => i % 251);

function setup(extra = {}, { kv = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIGRATIONS) db.exec(m);
  const MEDYA = kv ? fakeKV() : undefined;
  const env = { DB: d1(db), DEV_ORIGINS: ORIGIN, ALLOWED_HOSTS: `${SITE},${SMC}`, OAUTH_TOKEN_KEY: KEY, ...ON, ...(kv && { MEDYA }), ...extra };
  const user = (email, site = SITE) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
    const token = randomBytes(32).toString("base64url");
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))")
      .run(createHash("sha256").update(token).digest("hex"), id);
    return { id, token };
  };
  // Ham video yüklemesi (publish() doğrudan; index.js kapıları ayrı testte)
  const upload = async (u, { type = "video/mp4", bytes = BYTES(1000), length, origin = ORIGIN, e = env, url = "https://api.socialmediacorner.co/publish/media", method = "POST" } = {}) => {
    const headers = { "content-type": type };
    if (u) headers.authorization = `Bearer ${u.token}`;
    if (length !== null) headers["content-length"] = String(length ?? bytes.length);
    const req = new Request(url, { method, headers, body: method === "GET" ? undefined : bytes });
    const res = await publish(req, new URL(req.url), e, origin);
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  const call = async (method, path, { token, body, origin = ORIGIN } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await publish(req, new URL(req.url), env, origin);
    return { status: res.status, body: await res.json() };
  };
  // Worker üzerinden (index.js route + harden)
  const hit = (method, path, { e = env, headers = {} } = {}) => worker.fetch(new Request(`https://api.socialmediacorner.co${path}`, { method, headers }), e, { waitUntil() {} });
  return { db, env, MEDYA, user, upload, call, hit };
}
const fails = (r, status, error) => { assert.equal(r.status, status, JSON.stringify(r.body)); assert.equal(r.body.error, error); };
const keyOf = url => new URL(url).pathname.split("/").pop();

test("MEDYA bağlaması yok: yükleme 503 not_ready, liste media_upload:false, GET 503; bayrak kapalıyken GET de 503", async () => {
  const s = setup({}, { kv: false });
  const u = s.user("a@x.co");
  fails(await s.upload(u), 503, "not_ready");
  const l = await s.call("GET", "/publish/jobs", { token: u.token });
  assert.equal(l.status, 200);
  assert.equal(l.body.media_upload, false);
  assert.equal((await s.hit("GET", `/publish/media/${"a".repeat(64)}.mp4`)).status, 503);

  const s2 = setup({ PUBLISH_ENABLED: "0" });
  assert.equal((await s2.hit("GET", `/publish/media/${"a".repeat(64)}.mp4`)).status, 503);
  fails(await s2.upload(s2.user("b@x.co")), 503, "not_ready");
  // Bağlama varken liste media_upload:true
  const s3 = setup();
  const u3 = s3.user("c@x.co");
  assert.equal((await s3.call("GET", "/publish/jobs", { token: u3.token })).body.media_upload, true);
});

test("yükleme kapıları: oturumsuz 401, tür 415 (parametre atılır), Content-Length yok 411, büyük 413, boş 400, yöntem/yol 404", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  fails(await s.upload(null), 401, "auth");
  for (const type of ["video/quicktime", "image/gif", "application/octet-stream", "text/html", ""]) fails(await s.upload(u, { type }), 415, "media_type");
  fails(await s.upload(u, { length: null }), 411, "length");
  fails(await s.upload(u, { length: "abc" }), 411, "length");
  const big = await s.upload(u, { bytes: BYTES(10), length: MEDIA_MAX + 1 });
  fails(big, 413, "size");
  assert.equal(big.body.max, MEDIA_MAX);
  fails(await s.upload(u, { bytes: new Uint8Array(0), length: 0 }), 400, "empty");
  fails(await s.upload(u, { method: "PUT" }), 404, "not_found");
  fails(await s.upload(u, { url: "https://api.socialmediacorner.co/publish/media/" }), 404, "not_found");
  assert.equal(s.MEDYA.puts.length, 0, "reddedilen yükleme KV'ye yazmaz");
  // Parametreli tür kabul: video/webm; codecs=vp9 → .webm
  const r = await s.upload(u, { type: "Video/WebM; codecs=vp9" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.type, "video/webm");
  assert.match(keyOf(r.body.url), /\.webm$/);
});

test("JPEG görsel: image/jpeg → .jpg anahtar, GET image/jpeg (metadata türü yoksa uzantıdan); GIF 415; TikTok işi jpg ile 400, IG karusel/gönderi/hikâye kabul", async () => {
  const s = setup();
  const u = s.user("g@x.co");
  fails(await s.upload(u, { type: "image/gif" }), 415, "media_type");
  const r = await s.upload(u, { type: "Image/JPEG", bytes: BYTES(2048) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.type, "image/jpeg");
  assert.match(r.body.url, /^https:\/\/api\.socialmediacorner\.co\/publish\/media\/[0-9a-f]{64}\.jpg$/);
  const key = keyOf(r.body.url);
  assert.match(key, MEDIA_KEY);
  assert.deepEqual(s.MEDYA.m.get(key).metadata, { type: "image/jpeg", size: 2048, user: u.id });
  const g = await s.hit("GET", `/publish/media/${key}`);
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "image/jpeg");
  assert.equal(g.headers.get("content-length"), "2048");
  assert.equal((await g.arrayBuffer()).byteLength, 2048);
  // Türsüz metadata: uzantıdan (jpg → image/jpeg, webm → video/webm, mp4 → video/mp4)
  for (const [ext, type] of [["jpg", "image/jpeg"], ["png", "image/png"], ["pdf", "application/pdf"], ["webm", "video/webm"], ["mp4", "video/mp4"]]) {
    const k = `${"c".repeat(64)}.${ext}`;
    s.MEDYA.m.set(k, { value: BYTES(10), metadata: { size: 10 } });
    assert.equal((await s.hit("HEAD", `/publish/media/${k}`)).headers.get("content-type"), type, ext);
  }
  const r2 = await s.upload(u, { type: "image/jpeg" });
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'hesap', 'ig-1', 'connected')").run(u.id);
  const job = body => s.call("POST", "/publish/jobs", { token: u.token, body });
  fails(await job({ rid: "tt-jpg", platform: "tiktok", body: "Görsel", media_url: r.body.url, platform_opts: { privacy_level: "SELF_ONLY" } }), 400, "media_type");
  const kar = await job({ rid: "ig-kar", platform: "instagram", body: "Karusel", media_url: r.body.url, media_type: "image", platform_opts: { format: "carousel", items: [r.body.url, r2.body.url] } });
  assert.equal(kar.status, 200, JSON.stringify(kar.body));
  assert.equal(kar.body.job.media_type, "image");
  assert.equal(kar.body.job.media_url, r.body.url);
  for (const [rid, fmt] of [["ig-post", "post"], ["ig-story", "story"]]) {
    const j = await job({ rid, platform: "instagram", body: fmt === "story" ? "" : "Gönderi", media_url: r.body.url, media_type: "image", platform_opts: { format: fmt } });
    assert.equal(j.status, 200, JSON.stringify(j.body));
    assert.equal(j.body.job.media_type, "image");
  }
});

test("PNG ve PDF (LinkedIn): .png/.pdf anahtar; PDF GET indirme + sandbox CSP, PNG'de yok; kvMedia türü metadata'dan", async () => {
  const s = setup();
  const u = s.user("p@x.co");
  const png = await s.upload(u, { type: "image/png", bytes: BYTES(300) });
  assert.equal(png.status, 200, JSON.stringify(png.body));
  assert.equal(png.body.type, "image/png");
  assert.match(keyOf(png.body.url), /^[0-9a-f]{64}\.png$/);
  const pdf = await s.upload(u, { type: "Application/PDF", bytes: BYTES(500) });
  assert.equal(pdf.status, 200, JSON.stringify(pdf.body));
  assert.equal(pdf.body.type, "application/pdf");
  const pk = keyOf(pdf.body.url);
  assert.match(pk, MEDIA_KEY);
  assert.match(pk, /\.pdf$/);
  const g = await s.hit("GET", `/publish/media/${pk}`);
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "application/pdf");
  assert.equal(g.headers.get("content-disposition"), 'attachment; filename="belge.pdf"');
  assert.equal(g.headers.get("content-security-policy"), "sandbox; default-src 'none'");
  assert.equal(g.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await g.arrayBuffer()).byteLength, 500);
  const gp = await s.hit("GET", `/publish/media/${keyOf(png.body.url)}`);
  assert.equal(gp.headers.get("content-type"), "image/png");
  assert.equal(gp.headers.get("content-disposition"), null);
  const rd = kvMedia(s.env);
  const r = await rd(pdf.body.url);
  assert.equal(r.type, "application/pdf");
  assert.equal(r.size, 500);
  await r.body.cancel();
});

test("başarı: https adres, KV'de bayt + metadata + 7 gün TTL; GET 200 başlıklar ve gövde, HEAD gövdesiz; yok/geçersiz 404", async () => {
  const s = setup();
  const u = s.user("a@x.co");
  const bytes = BYTES(4096);
  const r = await s.upload(u, { bytes });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.type, "video/mp4");
  assert.equal(r.body.size, 4096);
  assert.match(r.body.url, /^https:\/\/api\.socialmediacorner\.co\/publish\/media\/[0-9a-f]{64}\.mp4$/);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const key = keyOf(r.body.url);
  assert.match(key, MEDIA_KEY);
  const e = s.MEDYA.m.get(key);
  assert.deepEqual(Buffer.from(e.value), Buffer.from(bytes));
  assert.equal(e.expirationTtl, MEDIA_TTL);
  assert.equal(MEDIA_TTL, 7 * 86400);
  assert.deepEqual(e.metadata, { type: "video/mp4", size: 4096, user: u.id });
  // İki yükleme farklı anahtar
  assert.notEqual(keyOf((await s.upload(u)).body.url), key);

  // GET: oturumsuz, Origin'siz (Meta/TikTok sunucusu)
  const g = await s.hit("GET", `/publish/media/${key}`);
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "video/mp4");
  assert.equal(g.headers.get("content-length"), "4096");
  assert.equal(g.headers.get("cache-control"), "public, max-age=3600");
  assert.equal(g.headers.get("accept-ranges"), "none");
  assert.equal(g.headers.get("x-content-type-options"), "nosniff");
  assert.equal(g.headers.get("access-control-allow-origin"), null);
  assert.deepEqual(Buffer.from(await g.arrayBuffer()), Buffer.from(bytes));
  const h = await s.hit("HEAD", `/publish/media/${key}`);
  assert.equal(h.status, 200);
  assert.equal(h.headers.get("content-length"), "4096");
  assert.equal(h.headers.get("content-type"), "video/mp4");
  assert.equal((await h.arrayBuffer()).byteLength, 0);

  // Yok ve geçersiz anahtar 404 (KV'ye gitmeden de)
  assert.equal((await s.hit("GET", `/publish/media/${"b".repeat(64)}.mp4`)).status, 404);
  for (const bad of [`${"A".repeat(64)}.mp4`, `${"a".repeat(63)}.mp4`, `${"a".repeat(64)}.mov`, `${"a".repeat(64)}`, "..%2Fx.mp4"])
    assert.equal((await s.hit("GET", `/publish/media/${bad}`)).status, 404, bad);
  // Alt yol medya ucu değil: Origin'siz publish() yoluna düşer, video verilmez
  assert.notEqual((await s.hit("GET", `/publish/media/${key}/x`)).status, 200);
  // POST yalnız /publish/media'ya; GET dışı yöntem anahtar yolunda publish()'e düşer → 404 (oturum yoksa da gövde okunmaz)
  assert.equal((await s.hit("DELETE", `/publish/media/${key}`, { headers: { origin: ORIGIN } })).status, 404);
});

test("GET IP yasağı ve e-posta kapısından etkilenmez; POST /publish/media e-posta kapısında (doğrulanmamış smc oturumu 403)", async () => {
  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}`, SMTP_USER: "g@ornek.test", SMTP_PASS: "x" });
  s.db.exec(read("../migrations/0018_plans.sql"));
  s.db.exec(read("../migrations/0023_email_verify.sql"));
  s.db.exec(read("../migrations/0024_ipban_maillog.sql"));
  const u = s.user("a@x.co", SMC);
  s.db.prepare("UPDATE users SET plan = 'pro', email_verified = 0 WHERE id = ?").run(u.id);
  s.db.prepare("INSERT INTO ip_bans (ip) VALUES ('10.9.9.9')").run();
  const ok = await s.upload(s.user("v@x.co", SMC), { origin: APP }); // publish() doğrudan: kapı index.js'te
  assert.equal(ok.status, 403); // plan yok (free) → plan_required
  assert.equal(ok.body.error, "plan_required");
  const post = await worker.fetch(new Request("https://api.socialmediacorner.co/publish/media", {
    method: "POST", headers: { origin: APP, authorization: `Bearer ${u.token}`, "content-type": "video/mp4", "content-length": "10" }, body: BYTES(10),
  }), s.env, { waitUntil() {} });
  assert.equal(post.status, 403);
  assert.equal((await post.json()).error, "email_unverified");
  assert.equal(s.MEDYA.puts.length, 0);
  // Doğrulanınca geçer
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(u.id);
  const post2 = await worker.fetch(new Request("https://api.socialmediacorner.co/publish/media", {
    method: "POST", headers: { origin: APP, authorization: `Bearer ${u.token}`, "content-type": "video/mp4", "content-length": "10" }, body: BYTES(10),
  }), s.env, { waitUntil() {} });
  const j = await post2.json();
  assert.equal(post2.status, 200, JSON.stringify(j));
  // GET: yasaklı IP ve smc Origin'i olsa da açık
  const g = await s.hit("GET", `/publish/media/${keyOf(j.url)}`, { headers: { origin: APP, "cf-connecting-ip": "10.9.9.9", authorization: `Bearer ${u.token}` } });
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "video/mp4");
});

test("plan: smc'de free kullanıcı 403 plan_required (KV'ye yazmaz), pro geçer", async () => {
  const s = setup({ ACCOUNTS_ENABLED: "1", PUBLISH_SITES: `${SITE},${SMC}` });
  s.db.exec(read("../migrations/0018_plans.sql"));
  const u = s.user("a@x.co", SMC);
  const r = await s.upload(u, { origin: APP });
  fails(r, 403, "plan_required");
  assert.equal(r.body.plan, "pro");
  assert.equal(s.MEDYA.m.size, 0);
  s.db.prepare("UPDATE users SET plan = 'pro' WHERE id = ?").run(u.id);
  assert.equal((await s.upload(u, { origin: APP })).status, 200);
});

test("günlük sınır: kullanıcı başına 60 yükleme, 61. 429 rate; sayaç cnt:<user>:<gün> 2 gün TTL; öteki kullanıcı etkilenmez", async () => {
  const s = setup();
  const a = s.user("a@x.co"), b = s.user("b@x.co");
  assert.equal(MEDIA_PER_DAY, 60);
  for (let i = 0; i < MEDIA_PER_DAY; i++) assert.equal((await s.upload(a, { bytes: BYTES(10) })).status, 200, `yükleme ${i + 1}`);
  const r = await s.upload(a, { bytes: BYTES(10) });
  fails(r, 429, "rate");
  assert.equal(r.body.limit, 60);
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const cnt = s.MEDYA.m.get(`cnt:${a.id}:${day}`);
  assert.equal(cnt.value, "60");
  assert.equal(cnt.expirationTtl, 2 * 86400);
  // Yükleme başına 2 yazma (sayaç + video); reddedilen yazmaz
  assert.equal(s.MEDYA.puts.length, 120);
  assert.equal((await s.upload(b, { bytes: BYTES(10) })).status, 200);
});

test("uzunluk uyuşmazlığı (FixedLengthStream): 400 length, KV'ye video yazılmaz; öteki KV hatası 500 kalır", async () => {
  // workerd FixedLengthStream benzeri: fazla bayt yazımda, eksik baytta kapanışta TypeError
  const had = "FixedLengthStream" in globalThis, prev = globalThis.FixedLengthStream;
  globalThis.FixedLengthStream = function (n) {
    let seen = 0;
    return new TransformStream({
      transform(ch, ctl) { seen += ch.byteLength; if (seen > n) throw new TypeError("Attempt to write too many bytes through a FixedLengthStream."); ctl.enqueue(ch); },
      flush() { if (seen !== n) throw new TypeError("FixedLengthStream did not see all expected bytes before close()."); },
    });
  };
  try {
    const s = setup();
    const u = s.user("a@x.co");
    fails(await s.upload(u, { bytes: BYTES(1000), length: 1200 }), 400, "length");
    fails(await s.upload(u, { bytes: BYTES(1000), length: 800 }), 400, "length");
    assert.ok(![...s.MEDYA.m.keys()].some(k => MEDIA_KEY.test(k)), "video yazılmadı");
    const ok = await s.upload(u, { bytes: BYTES(1000) });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal(s.MEDYA.m.get(keyOf(ok.body.url)).value.byteLength, 1000);
    // KV'nin kendi hatası (ör. günlük yazma sınırı) uzunluk hatası sayılmaz
    const put = s.MEDYA.put.bind(s.MEDYA);
    s.MEDYA.put = async (k, v, o) => { if (MEDIA_KEY.test(k)) { await v.cancel?.(); throw new Error("KV put() limit exceeded for the day."); } return put(k, v, o); };
    const origErr = console.error; console.error = () => {};
    try { fails(await s.upload(u, { bytes: BYTES(1000) }), 500, "server"); } finally { console.error = origErr; }
  } finally {
    if (had) globalThis.FixedLengthStream = prev; else delete globalThis.FixedLengthStream;
  }
});

test("kvMedia: yalnız kendi köklerimizdeki /publish/media/<key> adresini tanır", async () => {
  const s = setup({ OAUTH_REDIRECT_BASE: "https://corner-forms.example.workers.dev" });
  const u = s.user("a@x.co");
  const key = keyOf((await s.upload(u, { bytes: BYTES(50) })).body.url);
  const rd = kvMedia(s.env);
  for (const base of ["https://api.socialmediacorner.co", "https://corner-forms.example.workers.dev"]) {
    const r = await rd(`${base}/publish/media/${key}`);
    assert.equal(r.size, 50);
    assert.equal(r.type, "video/mp4");
    assert.equal((await new Response(r.body).arrayBuffer()).byteLength, 50);
  }
  assert.deepEqual(await rd(`https://api.socialmediacorner.co/publish/media/${"c".repeat(64)}.mp4`), { missing: true });
  for (const other of [`https://cdn.example.com/publish/media/${key}`, `http://api.socialmediacorner.co/publish/media/${key}`,
    `https://api.socialmediacorner.co/publish/media/${key}?x=1`, "https://api.socialmediacorner.co/publish/media/x.mp4", "yok"])
    assert.equal(await rd(other), null, other);
  assert.equal(kvMedia({}), null);
  // İstek başka bir kökten gelirse adres özel alan adına yazılır
  const r2 = await s.upload(u, { url: "https://forms.test/publish/media" });
  assert.match(r2.body.url, /^https:\/\/api\.socialmediacorner\.co\/publish\/media\//);
  const r3 = await s.upload(u, { url: "https://corner-forms.example.workers.dev/publish/media" });
  assert.match(r3.body.url, /^https:\/\/corner-forms\.example\.workers\.dev\/publish\/media\//);
});

// ---- TikTok: KV yolu ----

const ttOk = data => ({ body: { data, error: { code: "ok", message: "" } } });
const UPLOAD = "https://open-upload.tiktokapis.com/video/?upload_id=1&upload_token=x";
const CREATOR = ttOk({
  creator_nickname: "Corner", creator_username: "corner", creator_avatar_url: "https://p16.tiktokcdn.com/a.jpg",
  privacy_level_options: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"],
  comment_disabled: false, duet_disabled: false, stitch_disabled: true, max_video_post_duration_sec: 600,
});
const ttSpec = url => {
  if (url === `${TT_API}/post/publish/creator_info/query/`) return CREATOR;
  if (url === `${TT_API}/post/publish/video/init/`) return ttOk({ publish_id: "v_pub_1", upload_url: UPLOAD });
  if (url === UPLOAD) return { status: 201 };
  if (url === `${TT_API}/post/publish/status/fetch/`) return ttOk({ status: "PUBLISH_COMPLETE", publicaly_available_post_id: [7300000000001] });
  throw new Error(`beklenmeyen adres ${url}`);
};
const ttFake = () => fakeProvider(ttSpec);
async function ttReady(s, u, mediaUrl) {
  const enc = await encrypt(s.env, `tok-tt-${u.id}`);
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'tiktok', 'hesap', 'tt-1', 'connected')").run(u.id);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope, expires_at) VALUES (?, 'tiktok', ?, 'user.info.basic,video.publish', datetime('now', '+30 days'))").run(u.id, enc);
  const c = await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: `tt-${mediaUrl.length}`, platform: "tiktok", body: "Klip", media_url: mediaUrl, media_type: "video", platform_opts: { privacy_level: "SELF_ONLY" } } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  const id = c.body.job.id;
  assert.equal((await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token })).status, 200);
  const ap = await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: new Date(Date.now() - 60e3).toISOString() } });
  assert.equal(ap.status, 200, JSON.stringify(ap.body));
  return id;
}

test("TikTok KV yolu: kendi medya adresimiz fetch edilmez, KV akışı PUT'a gider (boyut metadata.size, tür webm)", async () => {
  const s = setup();
  const u = s.user("t@x.co");
  const bytes = BYTES(3000);
  const up = await s.upload(u, { bytes, type: "video/webm" });
  assert.equal(up.status, 200);
  const id = await ttReady(s, u, up.body.url);
  const f = ttFake();
  const t = await publishTick(s.env, f, { pollWait: 0, log: quiet });
  assert.deepEqual(t.done, [{ id, to: "yayinlandi", code: null }]);
  assert.ok(!f.calls.some(c => c.url.includes("/publish/media/")), "medya için fetch yok");
  const init = f.calls.find(c => c.url.endsWith("/video/init/"));
  assert.equal(JSON.parse(init.body).source_info.video_size, 3000);
  const put = f.calls.find(c => c.url === UPLOAD);
  assert.equal(put.headers["content-type"], "video/webm");
  assert.equal(put.headers["content-length"], "3000");
  assert.equal(put.body, new TextDecoder().decode(bytes));
});

test("TikTok KV yolu: nesne yok (süresi doldu) → basarisiz tt_media_404, medya fetch'i yok; bağlama yoksa eski fetch yolu", async () => {
  const s = setup();
  const u = s.user("t@x.co");
  const gone = `https://api.socialmediacorner.co/publish/media/${"d".repeat(64)}.mp4`;
  const id = await ttReady(s, u, gone);
  const f = ttFake();
  const t = await publishTick(s.env, f, { pollWait: 0, log: quiet });
  assert.deepEqual(t.done, [{ id, to: "basarisiz", code: "tt_media_404" }]);
  assert.ok(!f.calls.some(c => c.url.includes("/publish/media/")));

  // MEDYA yok: okuyucu kurulmaz, adres fetch ile çekilir (eski yol)
  const s2 = setup({}, { kv: false });
  const u2 = s2.user("t2@x.co");
  const id2 = await ttReady(s2, u2, gone);
  const f2 = fakeProvider(url => {
    if (url === gone) return { body: "v".repeat(500), headers: { "content-length": "500", "content-type": "video/mp4" } };
    return ttSpec(url);
  });
  const t2 = await publishTick(s2.env, f2, { pollWait: 0, log: quiet });
  assert.deepEqual(t2.done, [{ id: id2, to: "yayinlandi", code: null }]);
  assert.ok(f2.calls.some(c => c.url === gone), "eski yol: medya fetch edilir");
});

// ---- YouTube: KV yolu ----

const YT_SESSION = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=kv";
const YT_ON = { PUBLISH_PLATFORMS: "linkedin,instagram,tiktok,youtube" };

test("YouTube KV yolu: kendi medya adresimiz fetch edilmez, KV akışı PUT'a gider (boyut metadata.size, tür webm)", async () => {
  const s = setup(YT_ON);
  const u = s.user("y@x.co");
  const bytes = BYTES(3000);
  const up = await s.upload(u, { bytes, type: "video/webm" });
  assert.equal(up.status, 200);
  const enc = await encrypt(s.env, `tok-yt-${u.id}`);
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'youtube', 'kanal', 'UC1', 'connected')").run(u.id);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope, expires_at) VALUES (?, 'youtube', ?, ?, datetime('now', '+1 hour'))")
    .run(u.id, enc, "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload");
  const c = await s.call("POST", "/publish/jobs", { token: u.token, body: { rid: "yt-kv", platform: "youtube", body: "Shorts", media_url: up.body.url, media_type: "video", platform_opts: { title: "Klip", made_for_kids: false } } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  const id = c.body.job.id;
  assert.equal((await s.call("POST", `/publish/jobs/${id}/submit`, { token: u.token })).status, 200);
  const ap = await s.call("POST", `/publish/jobs/${id}/approve`, { token: u.token, body: { run_at: new Date(Date.now() - 60e3).toISOString() } });
  assert.equal(ap.status, 200, JSON.stringify(ap.body));
  const f = fakeProvider(url => {
    if (url === YT_UPLOAD) return { status: 200, headers: { location: YT_SESSION } };
    if (url === YT_SESSION) return { status: 200, body: { id: "dQw4w9WgXcQ" } };
    throw new Error(`beklenmeyen adres ${url}`);
  });
  const t = await publishTick(s.env, f, { pollWait: 0, log: quiet });
  assert.deepEqual(t.done, [{ id, to: "yayinlandi", code: null }]);
  assert.ok(!f.calls.some(c => c.url.includes("/publish/media/")), "medya için fetch yok");
  const init = f.calls.find(c => c.url === YT_UPLOAD);
  assert.equal(init.headers["x-upload-content-length"], "3000");
  assert.equal(init.headers["x-upload-content-type"], "video/webm");
  const put = f.calls.find(c => c.url === YT_SESSION);
  assert.equal(put.body, new TextDecoder().decode(bytes));
  assert.equal(s.db.prepare("SELECT remote_id FROM publish_jobs WHERE id = ?").get(id).remote_id, "dQw4w9WgXcQ");
});

test("onay: kendi depomuzdaki video en geç MEDIA_PLAN_DAYS (6 gün) ileriye; dış adreste 180 gün sınırı aynı", async () => {
  assert.equal(MEDIA_PLAN_DAYS, 6);
  const s = setup();
  const u = s.user("t@x.co");
  const enc = await encrypt(s.env, `tok-tt-${u.id}`);
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'tiktok', 'hesap', 'tt-1', 'connected')").run(u.id);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope, expires_at) VALUES (?, 'tiktok', ?, 'user.info.basic,video.publish', datetime('now', '+30 days'))").run(u.id, enc);
  const up = await s.upload(u, { bytes: BYTES(100) });
  const job = async (rid, mediaUrl) => {
    const c = await s.call("POST", "/publish/jobs", { token: u.token, body: { rid, platform: "tiktok", body: `Klip ${rid}`, media_url: mediaUrl, media_type: "video", platform_opts: { privacy_level: "SELF_ONLY" } } });
    assert.equal(c.status, 200, JSON.stringify(c.body));
    assert.equal((await s.call("POST", `/publish/jobs/${c.body.job.id}/submit`, { token: u.token })).status, 200);
    return c.body.job.id;
  };
  const at = d => new Date(Date.now() + d * 86400000).toISOString();
  const own = await job("kendi", up.body.url);
  const far = await s.call("POST", `/publish/jobs/${own}/approve`, { token: u.token, body: { run_at: at(10) } });
  fails(far, 400, "run_at");
  assert.equal(far.body.max_days, 6);
  fails(await s.call("POST", `/publish/jobs/${own}/approve`, { token: u.token, body: { run_at: at(6.5) } }), 400, "run_at");
  assert.equal((await s.call("POST", `/publish/jobs/${own}/approve`, { token: u.token, body: { run_at: at(5.9) } })).status, 200);
  // Dış adres: 10 gün ileri geçer
  const ext = await job("dis", "https://cdn.example.com/v/klip.mp4");
  assert.equal((await s.call("POST", `/publish/jobs/${ext}/approve`, { token: u.token, body: { run_at: at(10) } })).status, 200);
});
