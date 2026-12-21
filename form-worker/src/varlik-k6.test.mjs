// node --test src/varlik-k6.test.mjs — K6 kütüphaneden yayın (src/varlik.js POST /app/varlik/:id/yayin): hazır görsel/logo/video
// R2 nesnesi yayın kuyruğunun MEDYA KV'sine akarak (belleğe okunmadan) kopyalanır; /publish/media ile aynı kapı/plan (publish.js
// mediaKapi → needPlan), aynı günlük sayaç/tavan/hata ve aynı { ok, url, type, size } yanıtı (publish-media.js mediaStore).
// Sahiplik (başkasının / başka sitenin / yarım 404), pdf 400 varlik_tur, 25 MB üstü 413 size, KV'nin almadığı tür 415 media_type,
// bayrak kapalı 404, R2 yok 503, yayın kapıları/MEDYA yok 503, plan yetmez 403, e-posta kapısı, yönlendirme.
// D1 yerine node:sqlite, R2 ve KV yerine bellek içi sahte; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform, appKey } = await import("./platform.js");
const { publish } = await import("./publish.js");
const { YAYIN_ROUTES, ROUTES, KIT_ROUTES } = await import("./varlik.js");
const { MEDIA_MAX, MEDIA_PER_DAY, MEDIA_TTL, MEDIA_KEY } = await import("./publish-media.js");
const { APP_ROUTES } = await import("./sites.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0016_publish", "0018_plans", "0023_email_verify", "0025_user_disable"]
  .map(n => read(`../migrations/${n}.sql`));
const VARLIK = read("../migrations/0050_marka_varlik.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const { sql, args } = s.raw(), p = db.prepare(sql);
        if (p.columns().length) return { results: p.all(...args).map(r => ({ ...r })), meta: {} };
        const i = p.run(...args);
        return { results: [], meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}
// Sahte R2: get() akışlı gövde verir; arrayBuffer/text/json çağrılırsa test düşer (bayt belleğe okunmamalı). size ayrıca
// verilebilir (25 MB üstü nesne bayt üretmeden). İptal edilen akışlar sayılır.
function r2() {
  const store = new Map(), gets = [], cancels = [];
  return {
    store, gets, cancels,
    koy(k, b, ct, size) { store.set(k, { b, ct, size: size ?? b.length }); },
    async get(k, o) {
      gets.push([k, o]);
      const x = store.get(k);
      if (!x) return null;
      const body = new ReadableStream({ start(c) { if (x.b.length) c.enqueue(x.b); c.close(); }, cancel() { cancels.push(k); } });
      const yasak = () => { throw new Error("R2 gövdesi belleğe okunmamalı"); };
      return { body, size: x.size, httpMetadata: x.ct ? { contentType: x.ct } : {}, arrayBuffer: yasak, text: yasak, json: yasak, blob: yasak };
    },
    async delete() {},
  };
}
// Sahte KV (publish-media.test.mjs kalıbı): put değeri olduğu gibi saklanır (akışsa akış); getWithMetadata akış verir
function kv() {
  const m = new Map(), puts = [];
  return {
    m, puts,
    async get(k) { const e = m.get(k); return e ? (typeof e.value === "string" ? e.value : null) : null; },
    async put(k, value, o = {}) {
      puts.push({ k, value, o });
      const v = value instanceof ReadableStream ? new Uint8Array(await new Response(value).arrayBuffer()) : value;
      m.set(k, { value: v, metadata: o.metadata, expirationTtl: o.expirationTtl });
    },
    async getWithMetadata(k, o) {
      assert.equal(o?.type, "stream");
      const e = m.get(k);
      return e ? { value: new Response(e.value).body, metadata: e.metadata ?? null } : { value: null, metadata: null };
    },
  };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const BYTES = n => new Uint8Array(n).map((_, i) => i % 251);
const GUN = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");

// smc: kullanıcı 1 (A, pro), 2 (M, pro); brandcorner.co: 3 (B)
function freshDb({ varlik = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (varlik) db.exec(VARLIK);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro', email_verified = 1");
  return db;
}
const F18 = k => JSON.stringify({ viral: "", altyazi: "", posttan: "1", hakem: "", platform: "1", kutuphane: k });
const YAYIN_ON = { PUBLISH_ENABLED: "1", PUBLISH_SITES: `brandcorner.co,${SMC}`, PUBLISH_PLATFORMS: "linkedin,instagram,tiktok" };
function setup({ db = freshDb(), bayrak = "1", depo = true, medya = true, extra = {} } = {}) {
  const R2 = depo ? r2() : null, MEDYA = medya ? kv() : null;
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: "s", AIVIDEO_F18: F18(bayrak), ALLOWED_HOSTS: SMC, ...YAYIN_ON,
    ...(R2 && { VARLIK: R2 }), ...(MEDYA && { MEDYA }), ...extra };
  const yayin = async (id, { token = tok("A"), body = {} } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://api.socialmediacorner.co/app/varlik/${id}/yayin`, { method: "POST", headers, body: JSON.stringify(body) });
    const r = await platform(req, new URL(req.url), env, APP, async () => {});
    return { status: r.status, body: await r.json() };
  };
  // POST /publish/media (publish() doğrudan; index.js kapısı ayrı testte)
  const yukle = async ({ token = tok("A"), type = "video/mp4", bytes = BYTES(10) } = {}) => {
    const req = new Request("https://api.socialmediacorner.co/publish/media", { method: "POST", body: bytes,
      headers: { authorization: `Bearer ${token}`, "content-type": type, "content-length": String(bytes.length) } });
    const r = await publish(req, new URL(req.url), env, APP);
    return { status: r.status, body: await r.json() };
  };
  // Hazır varlık satırı + R2 nesnesi (ct: R2 httpMetadata.contentType; null → yok, satırın mime'ına düşer)
  let k = 0;
  const varlik = (uid, tur = "gorsel", { site = SMC, durum = "hazir", mime, ct, bytes = BYTES(1000), size, boyut } = {}) => {
    const m = mime || { video: "video/mp4", pdf: "application/pdf" }[tur] || "image/png";
    const anahtar = `v/${uid}/k6-${++k}`;
    R2?.koy(anahtar, bytes, ct === undefined ? m : ct, size);
    return Number(db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(uid, site, tur, m, boyut ?? size ?? bytes.length, anahtar, durum).lastInsertRowid);
  };
  return { db, env, R2, MEDYA, yayin, yukle, varlik };
}
const fails = (r, status, error) => { assert.equal(r.status, status, JSON.stringify(r.body)); assert.equal(r.body.error, error, JSON.stringify(r.body)); };
const dosyaYazimi = M => M.puts.filter(p => !p.k.startsWith("cnt:"));

test("başarı: R2 akışı KV put'a doğrudan (aynı ReadableStream, belleğe okunmaz); 7 gün TTL; yanıt /publish/media ile aynı anahtarlar", async () => {
  const s = setup();
  const bytes = BYTES(4321);
  const id = s.varlik(1, "gorsel", { mime: "image/png", bytes });
  // R2 get() gövdesini yakala: KV'ye giden değer aynı nesne olmalı
  const asilGet = s.R2.get.bind(s.R2);
  let r2Body = null;
  s.R2.get = async (k, o) => { const x = await asilGet(k, o); r2Body = x?.body ?? null; return x; };
  const r = await s.yayin(id);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const dosya = dosyaYazimi(s.MEDYA);
  assert.equal(dosya.length, 1);
  assert.ok(dosya[0].value instanceof ReadableStream, "KV'ye akış gitmeli");
  assert.equal(dosya[0].value, r2Body, "R2 gövdesi aynen (kopyasız) KV'ye akmalı");
  assert.equal(dosya[0].o.expirationTtl, MEDIA_TTL);
  assert.equal(MEDIA_TTL, 7 * 86400);
  assert.deepEqual(dosya[0].o.metadata, { type: "image/png", size: 4321, user: 1 });
  assert.match(dosya[0].k, MEDIA_KEY);
  assert.ok(dosya[0].k.endsWith(".png"));
  assert.deepEqual(s.MEDYA.m.get(dosya[0].k).value, bytes, "baytlar aynen");
  // Yanıt biçimi /publish/media ile birebir aynı anahtarlar
  const m = await s.yukle({ type: "image/png", bytes: BYTES(20) });
  assert.equal(m.status, 200, JSON.stringify(m.body));
  assert.deepEqual(Object.keys(r.body).sort(), Object.keys(m.body).sort());
  assert.deepEqual(Object.keys(r.body).sort(), ["ok", "size", "type", "url"]);
  assert.deepEqual([r.body.ok, r.body.type, r.body.size], [true, "image/png", 4321]);
  assert.equal(r.body.url, `https://api.socialmediacorner.co/publish/media/${dosya[0].k}`);
  // Herkese açık GET /publish/media/<key> (index.js) aynı baytları verir
  const g = await worker.fetch(new Request(r.body.url), s.env, { waitUntil() {} });
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "image/png");
  assert.deepEqual(new Uint8Array(await g.arrayBuffer()), bytes);
  assert.equal(s.R2.cancels.length, 0);
});

test("başarı: video ve logo; içerik türü R2 httpMetadata'dan, yoksa satırın mime'ı", async () => {
  const s = setup();
  const v = await s.yayin(s.varlik(1, "video", { bytes: BYTES(900) }));
  assert.equal(v.status, 200, JSON.stringify(v.body));
  assert.deepEqual([v.body.type, v.body.size], ["video/mp4", 900]);
  assert.ok(v.body.url.endsWith(".mp4"));
  const w = await s.yayin(s.varlik(1, "video", { mime: "video/webm", bytes: BYTES(50) }));
  assert.deepEqual([w.status, w.body.type], [200, "video/webm"]);
  // R2 httpMetadata yok → satırın mime'ı
  const l = await s.yayin(s.varlik(1, "logo", { mime: "image/jpeg", ct: null, bytes: BYTES(30) }));
  assert.equal(l.status, 200, JSON.stringify(l.body));
  assert.deepEqual([l.body.type, l.body.size], ["image/jpeg", 30]);
  assert.ok(l.body.url.endsWith(".jpg"));
  // httpMetadata satırdan önce gelir (parametreli de olsa)
  const p = await s.yayin(s.varlik(1, "gorsel", { mime: "image/jpeg", ct: "image/png; x=1", bytes: BYTES(30) }));
  assert.deepEqual([p.status, p.body.type], [200, "image/png"]);
});

test("sahiplik: başkasının, başka sitenin, olmayan id 404; durum hazır değilse 404; KV'ye yazmaz, sayaç artmaz", async () => {
  const s = setup();
  const baska = s.varlik(2, "gorsel");
  const site = s.varlik(1, "gorsel", { site: "brandcorner.co" });
  const yarim = s.varlik(1, "gorsel", { durum: "yukleniyor" });
  for (const id of [baska, site, yarim, 99999]) fails(await s.yayin(id), 404, "not_found");
  assert.equal(s.MEDYA.puts.length, 0);
  assert.equal(s.R2.gets.length, 0, "sahiplik R2'den önce");
  // Sahibi kendi varlığını yayınlar
  assert.equal((await s.yayin(baska, { token: tok("M") })).status, 200);
  // Geçersiz id biçimi
  fails(await s.yayin(0), 404, "not_found");
});

test("tür: pdf 400 varlik_tur; KV'nin almadığı içerik türü (webp, quicktime) 415 media_type, akış iptal", async () => {
  const s = setup();
  fails(await s.yayin(s.varlik(1, "pdf")), 400, "varlik_tur");
  assert.equal(s.R2.gets.length, 0);
  // Satırın mime'ı yayın deposunda yok: R2 okunmadan 415 { mime } (istemci iletisi / Yayınla gizleme için)
  const w = await s.yayin(s.varlik(1, "gorsel", { mime: "image/webp" }));
  fails(w, 415, "media_type");
  assert.deepEqual(w.body, { ok: false, error: "media_type", mime: "image/webp" });
  const q = await s.yayin(s.varlik(1, "video", { mime: "video/quicktime" }));
  assert.deepEqual(q.body, { ok: false, error: "media_type", mime: "video/quicktime" });
  assert.equal(s.R2.gets.length, 0, "satır mime'ı R2'den önce");
  // Satır uygun ama R2 httpMetadata uygun değil (tutarsız nesne): R2 akışı iptal, 415 { mime } nesnenin türüyle
  const t = await s.yayin(s.varlik(1, "gorsel", { mime: "image/png", ct: "image/webp" }));
  assert.deepEqual(t.body, { ok: false, error: "media_type", mime: "image/webp" });
  assert.equal(t.status, 415);
  assert.equal(s.R2.cancels.length, 1);
  assert.equal(s.MEDYA.puts.length, 0, "sayaç da artmaz");
});

test("boyut: 25 MB üstü 413 size { max } (publish-media biçimi); satır boyutu R2'ye gitmeden, R2 nesne boyutu akış iptaliyle", async () => {
  const s = setup();
  // R2 nesnesi 25 MB üstü (satır küçük görünse de nesne boyutu esas)
  const buyuk = s.varlik(1, "video", { bytes: BYTES(10), size: MEDIA_MAX + 1, boyut: 10 });
  const r = await s.yayin(buyuk);
  fails(r, 413, "size");
  assert.deepEqual(r.body, { ok: false, error: "size", max: MEDIA_MAX });
  assert.equal(s.R2.cancels.length, 1);
  // Satır boyutu zaten 25 MB üstü: R2 okunmaz
  const gets = s.R2.gets.length;
  fails(await s.yayin(s.varlik(1, "video", { size: MEDIA_MAX + 5 })), 413, "size");
  assert.equal(s.R2.gets.length, gets);
  assert.equal(s.MEDYA.puts.length, 0);
  // Tam sınır geçer (yazma sahte: bayt sayısı ayrı)
  const sinir = await s.yayin(s.varlik(1, "video", { bytes: BYTES(10), size: MEDIA_MAX, boyut: 10 }));
  assert.deepEqual([sinir.status, sinir.body.size], [200, MEDIA_MAX]);
  // /publish/media aynı sınır ve biçim
  const req = new Request("https://api.socialmediacorner.co/publish/media", { method: "POST", body: BYTES(1),
    headers: { authorization: `Bearer ${tok("A")}`, "content-type": "video/mp4", "content-length": String(MEDIA_MAX + 1) } });
  const m = await publish(req, new URL(req.url), s.env, APP);
  assert.deepEqual([m.status, await m.json()], [413, { ok: false, error: "size", max: MEDIA_MAX }]);
});

test("günlük sayaç /publish/media ile ORTAK: yüklemeyle dolunca yayın 429, yayınla dolunca yükleme 429 (aynı anahtar, aynı hata)", async () => {
  assert.equal(MEDIA_PER_DAY, 60);
  // Yön 1: /publish/media 60 → yayın 429
  const s = setup();
  for (let i = 0; i < MEDIA_PER_DAY; i++) assert.equal((await s.yukle()).status, 200, `yükleme ${i + 1}`);
  const id = s.varlik(1, "video");
  const r = await s.yayin(id);
  fails(r, 429, "rate");
  assert.deepEqual(r.body, { ok: false, error: "rate", limit: MEDIA_PER_DAY });
  assert.equal(s.R2.cancels.length, 1, "okunmayan R2 akışı iptal");
  assert.equal(s.MEDYA.m.get(`cnt:1:${GUN()}`).value, "60");
  // öteki kullanıcı etkilenmez
  assert.equal((await s.yayin(s.varlik(2, "gorsel"), { token: tok("M") })).status, 200);

  // Yön 2: yayın 60 → /publish/media 429
  const t = setup();
  const g = t.varlik(1, "gorsel", { bytes: BYTES(5) });
  for (let i = 0; i < MEDIA_PER_DAY; i++) assert.equal((await t.yayin(g)).status, 200, `yayın ${i + 1}`);
  const cnt = t.MEDYA.m.get(`cnt:1:${GUN()}`);
  assert.deepEqual([cnt.value, cnt.expirationTtl], ["60", 2 * 86400]);
  const m = await t.yukle();
  assert.deepEqual([m.status, m.body], [429, { ok: false, error: "rate", limit: MEDIA_PER_DAY }]);
  fails(await t.yayin(g), 429, "rate");
  // Yayın başına 2 KV yazması (sayaç + dosya), reddedilen yazmaz
  assert.equal(t.MEDYA.puts.length, 2 * MEDIA_PER_DAY);
});

test("plan: smc'de Pro olmayan 403 plan_required { plan: 'pro' } (/publish/media ile aynı); R2/KV'ye dokunmaz", async () => {
  const s = setup();
  s.db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const id = s.varlik(1, "gorsel");
  const r = await s.yayin(id);
  fails(r, 403, "plan_required");
  assert.deepEqual(r.body, { ok: false, error: "plan_required", plan: "pro" });
  const m = await s.yukle();
  assert.deepEqual([m.status, m.body], [r.status, r.body], "aynı plan denetimi, aynı yanıt");
  assert.equal(s.R2.gets.length, 0);
  assert.equal(s.MEDYA.puts.length, 0);
  s.db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
  assert.equal((await s.yayin(id)).status, 200);
});

test("kapılar: oturum yok 401; bayrak kapalı 404; R2 yok 503; MEDYA yok / yayın kapalı / site listede yok 503 not_ready; tablo yok 503", async () => {
  fails(await setup().yayin(1, { token: null }), 401, "auth");
  const kapali = setup({ bayrak: "" });
  fails(await kapali.yayin(kapali.varlik(1, "gorsel")), 404, "not_found");
  const r2siz = setup({ depo: false });
  fails(await r2siz.yayin(r2siz.varlik(1, "gorsel")), 503, "not_ready");
  for (const o of [{ medya: false }, { extra: { PUBLISH_ENABLED: "0" } }, { extra: { PUBLISH_SITES: "brandcorner.co" } }, { extra: { PUBLISH_PLATFORMS: "" } }]) {
    const s = setup(o);
    fails(await s.yayin(s.varlik(1, "gorsel")), 503, "not_ready");
    assert.equal(s.R2.gets.length, 0, JSON.stringify(o));
    // /publish/media da aynı koşulda 503 not_ready
    fails(await s.yukle(), 503, "not_ready");
  }
  const tablosuz = setup({ db: freshDb({ varlik: false }) });
  fails(await tablosuz.yayin(1), 503, "not_ready");
  // Bayrak "" → yalnız yönetim; brandcorner.co'da uç yok (APP_ROUTES yalnız smc)
  const b = setup();
  const req = new Request("https://api.socialmediacorner.co/app/varlik/1/yayin", { method: "POST", headers: { authorization: `Bearer ${tok("B")}`, "content-type": "application/json" }, body: "{}" });
  const res = await platform(req, new URL(req.url), b.env, "https://brandcorner.co", async () => {});
  assert.equal(res.status, 404);
});

test("e-posta kapısı (index.js varlikGated): doğrulanmamış oturumda 403 email_unverified; VARLIK_FREE'de değil", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x" } });
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const id = s.varlik(1, "gorsel");
  const hit = async () => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test/app/varlik/${id}/yayin`, { method: "POST", headers, body: "{}" }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  assert.deepEqual(await hit(), { status: 403, body: { ok: false, error: "email_unverified" } });
  assert.equal(s.MEDYA.puts.length, 0);
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  const ok = await hit();
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.deepEqual(Object.keys(ok.body).sort(), ["ok", "size", "type", "url"]);
  const src = read("./index.js");
  assert.match(src, /const VARLIK_FREE = new Set\(\["POST varlik\/:id\/sil", "POST marka-kit\/sil"\]\);/);
  assert.doesNotMatch(src, /varlik\/:id\/yayin/);
});

test("yönlendirme: APP_RE :id + alt yol; APP_ROUTES'ta; ayrı tablo (K1/K4 sayıları değişmez)", () => {
  assert.equal(appKey("POST", "/app/varlik/5/yayin"), "POST varlik/:id/yayin");
  assert.equal(appKey("POST", "/app/varlik/123456/yayin/"), "POST varlik/:id/yayin");
  assert.ok(APP_ROUTES.includes("POST /app/varlik/:id/yayin"));
  assert.deepEqual(Object.keys(YAYIN_ROUTES), ["POST varlik/:id/yayin"]);
  assert.equal(Object.keys(ROUTES).length, 9);
  assert.equal(Object.keys(KIT_ROUTES).length, 3);
});
