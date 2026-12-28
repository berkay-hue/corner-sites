// node --test src/varlik.test.mjs — K1 Kütüphane deposu (src/varlik.js, göç 0050, R2 VARLIK): sahiplik, kota (adet/MB/gün),
// sihirli bayt (yanlış içerik 415 + nesne silinir), SVG reddi, silme (nesne + küçük resim + satır), imzalı /v/ (süre, HMAC,
// başka id, Range 206/416, ACAO yalnız app kökeni), bayrak (AIVIDEO_F18.kutuphane), tablo/bağlama yok 503, e-posta kapısı,
// hesap silme + dışa aktarma, /gen/quota kutuphane alanı, saatlik yarım yükleme temizliği.
// D1 yerine node:sqlite, R2 yerine bellek içi sahte (delete çağrıları kaydedilir); gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, createHmac, pbkdf2Sync } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform } = await import("./platform.js");
const V = await import("./varlik.js");
const { generate, genDay, keyOf } = await import("./generate.js");
const worker = (await import("./index.js")).default;
const { hesapAnahtar } = await import("./varlik-depo.js");
const { varlikImzaGet, varlikCleanup, sihirTutar, aralik, ROUTES, VARLIK_MAX_ADET, VARLIK_MAX_BAYT, VARLIK_GUN, TUR_MAX, KUCUK_MAX, IMZA_SN } = V;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VARLIK = read("../migrations/0050_marka_varlik.sql") + read("../migrations/0054_varlik_sifre.sql") + read("../migrations/0055_varlik_cop.sql");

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

// R2 SSE-C öykünmesi: nesne put'taki ssecKey ile saklanır; şifreli nesne anahtarsız ya da başka anahtarla, düz nesne anahtarla
// okunursa R2 gibi hata atar
const ssec = (x, o) => {
  if ((x.sk ?? null) === (o?.ssecKey ?? null)) return;
  throw new Error(x.sk ? (o?.ssecKey ? "R2 SSE-C: yanlış anahtar" : "R2 SSE-C: anahtar gerekli") : "R2 SSE-C: düz nesnede anahtar");
};
// Sahte R2: put akışı tüketir; get range destekler (size her zaman nesnenin tamamı, R2 gibi); delete tek anahtar ya da dizi
function r2() {
  const store = new Map(), dels = [], puts = [];
  const akis = u8 => new ReadableStream({ start(k) { if (u8.length) k.enqueue(u8); k.close(); } });
  return {
    store, dels, puts,
    async put(k, v, o) {
      const b = new Uint8Array(await new Response(v).arrayBuffer());
      store.set(k, { b, ct: o?.httpMetadata?.contentType, sk: o?.ssecKey ?? null });
      puts.push(k);
      return { key: k, size: b.length };
    },
    async get(k, o) {
      const x = store.get(k);
      if (!x) return null;
      ssec(x, o);
      const b = o?.range ? x.b.slice(o.range.offset, o.range.offset + (o.range.length ?? x.b.length)) : x.b;
      return { body: akis(b), size: x.b.length, httpMetadata: { contentType: x.ct }, arrayBuffer: async () => b.slice().buffer };
    },
    async delete(k) { const ks = Array.isArray(k) ? k : [k]; dels.push(ks); for (const x of ks) store.delete(x); },
  };
}

const ANA = "ab".repeat(32);  // test VARLIK_ANAHTAR (64 hex)
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co", SALT = "test-salt";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B). Hepsi doğrulanmış e-posta.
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
function setup({ db = freshDb(), bayrak = "1", depo = true, extra = {} } = {}) {
  const R2 = depo ? r2() : null;
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: SALT, AIVIDEO_F18: F18(bayrak), ...(R2 && { VARLIK: R2, VARLIK_ANAHTAR: ANA }), ...extra };
  const res = async r => {
    const ct = r.headers.get("content-type") || "";
    return { status: r.status, headers: r.headers, body: ct.startsWith("application/json") ? await r.json() : new Uint8Array(await r.arrayBuffer()) };
  };
  const call = async (method, path, { token = tok("A"), body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return res(await platform(req, new URL(req.url), env, origin, async () => {}));
  };
  const put = async (id, bytes, { son = "dosya", ct = "image/png", len = bytes.length, token = tok("A") } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", authorization: `Bearer ${token}`, "content-type": ct };
    if (len != null) headers["content-length"] = String(len);
    const req = new Request(`https://forms.test/app/varlik/${id}/${son}`, { method: "PUT", headers, body: bytes });
    return res(await platform(req, new URL(req.url), env, APP, async () => {}));
  };
  const v = async (path, { method = "GET", range, origin } = {}) => {
    const headers = {};
    if (range) headers.range = range;
    if (origin) headers.origin = origin;
    const req = new Request(`https://forms.test${path}`, { method, headers });
    return res(await varlikImzaGet(req, new URL(req.url), env));
  };
  // POST + PUT: hazır varlık; döner { id, anahtar }
  const yukle = async (bytes, { tur = "gorsel", mime = "image/png", token = tok("A"), ...ek } = {}) => {
    const p = await call("POST", "/app/varlik", { token, body: { tur, mime, boyut: bytes.length, ...ek } });
    assert.equal(p.status, 200, JSON.stringify(p.body));
    const u = await put(p.body.id, bytes, { ct: mime, token });
    assert.equal(u.status, 200, JSON.stringify(u.body));
    return { id: p.body.id, anahtar: db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(p.body.id).anahtar };
  };
  return { db, env, R2, call, put, v, yukle };
}
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);

// ---- örnek dosyalar (sihirli baytlar + dolgu) ----
const dolgu = (bas, boy) => { const b = new Uint8Array(boy); b.set(bas); for (let i = bas.length; i < boy; i++) b[i] = i % 251; return b; };
const PNG = (boy = 64) => dolgu([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], boy);
const JPG = (boy = 64) => dolgu([0xff, 0xd8, 0xff, 0xe0], boy);
const WEBP = (boy = 64) => dolgu([..."RIFF"].map(c => c.charCodeAt(0)).concat([0, 0, 0, 0], [..."WEBP"].map(c => c.charCodeAt(0))), boy);
const MP4 = (boy = 400) => dolgu([0, 0, 0, 0x20, ..."ftypisom"].map(c => typeof c === "string" ? c.charCodeAt(0) : c), boy);
const PDF = (boy = 64) => dolgu([..."%PDF-1.7"].map(c => c.charCodeAt(0)), boy);
const HTML = boy => dolgu([...'<html><script>alert(1)</script>'].map(c => c.charCodeAt(0)), boy);
const SVG = boy => dolgu([...'<svg xmlns="http://www.w3.org/2000/svg">'].map(c => c.charCodeAt(0)), boy);
const imza = (id, anahtar, s) => createHmac("sha256", SALT).update(`v1|${id}|${anahtar}|${s}`).digest("hex");

// ---- saf yardımcılar ----
test("sihirTutar: png/jpeg/webp/mp4/mov/webm/pdf tanınır; HTML, SVG ve yanlış eşleşme reddedilir", () => {
  for (const [m, b] of [["image/png", PNG()], ["image/jpeg", JPG()], ["image/webp", WEBP()], ["video/mp4", MP4()], ["video/quicktime", MP4()],
    ["video/quicktime", dolgu([0, 0, 0, 8, ..."moov"].map(c => typeof c === "string" ? c.charCodeAt(0) : c), 32)], ["video/webm", dolgu([0x1a, 0x45, 0xdf, 0xa3], 32)], ["application/pdf", PDF()]])
    assert.equal(sihirTutar(m, b.slice(0, 16)), true, m);
  for (const [m, b] of [["image/png", HTML(64)], ["image/png", JPG()], ["image/jpeg", PNG()], ["image/webp", dolgu([..."RIFF"].map(c => c.charCodeAt(0)), 16)],
    ["image/svg+xml", SVG(64)], ["text/html", HTML(64)], ["application/pdf", PNG()], ["video/mp4", PNG()], ["image/png", new Uint8Array(0)]])
    assert.equal(sihirTutar(m, b.slice(0, 16)), false, m);
});

test("aralik: bytes=a-b, a-, -n; sona taşan kırpılır; karşılanamaz bos; bozuk/çoklu/yok → null", () => {
  assert.deepEqual(aralik("bytes=0-3", 10), { s: 0, e: 3 });
  assert.deepEqual(aralik("bytes=5-", 10), { s: 5, e: 9 });
  assert.deepEqual(aralik("bytes=-4", 10), { s: 6, e: 9 });
  assert.deepEqual(aralik("bytes=-40", 10), { s: 0, e: 9 });
  assert.deepEqual(aralik("bytes=8-100", 10), { s: 8, e: 9 });
  for (const h of ["bytes=10-", "bytes=10-20", "bytes=5-2", "bytes=-0"]) assert.deepEqual(aralik(h, 10), { bos: true }, h);
  for (const h of [null, "", "bytes=-", "bytes=0-1,4-5", "items=0-1", "bytes=a-b"]) assert.equal(aralik(h, 10), null, String(h));
});

// ---- uçlar ----
test("yükleme akışı: POST → PUT dosya (MAX_BODY'den büyük gövde okunmadan R2'ye) → hazır; liste, oku, küçük resim, güncelle", async () => {
  const { db, R2, call, put } = setup();
  const dosya = PNG(30_000); // platform MAX_BODY 20000: gövde JSON gibi okunsaydı 413 olurdu
  const p = await call("POST", "/app/varlik", { body: { tur: "logo", mime: "image/png", boyut: dosya.length, ad: "  Ana logo ", etiket: "Marka, LOGO,marka", en: 512, boy: 512 } });
  assert.deepEqual([p.status, p.body], [200, { ok: true, id: 1, max: TUR_MAX.logo }]);
  const satir = db.prepare("SELECT * FROM marka_varlik WHERE id = 1").get();
  assert.match(satir.anahtar, /^v\/1\/[0-9a-f]{32}$/);
  assert.deepEqual([satir.durum, satir.ad, satir.etiket, satir.site], ["yukleniyor", "Ana logo", "marka,logo", SMC]);
  // hazır olmayan dosya okunmaz, imzalanmaz
  assert.equal((await call("GET", "/app/varlik/1")).status, 404);
  assert.equal((await call("GET", "/app/varlik/1/imza")).status, 404);
  const u = await put(1, dosya);
  assert.deepEqual([u.status, u.body], [200, { ok: true, id: 1, durum: "hazir" }]);
  assert.deepEqual(R2.store.get(satir.anahtar).b, dosya);
  assert.equal(R2.store.get(satir.anahtar).ct, "image/png");
  assert.deepEqual([(await put(1, dosya)).status, (await put(1, dosya)).body.error], [409, "hazir"]);
  // küçük resim
  const k = await put(1, WEBP(2000), { son: "kucuk", ct: "image/webp" });
  assert.deepEqual([k.status, k.body], [200, { ok: true, id: 1, kucuk: true }]);
  assert.equal(db.prepare("SELECT kucuk FROM marka_varlik WHERE id = 1").get().kucuk, `${satir.anahtar}.k`);
  // oku: dosya başlıkları (nosniff, attachment, private no-store), ACAO istek kökeni
  const o = await call("GET", "/app/varlik/1");
  assert.equal(o.status, 200);
  assert.deepEqual(o.body, dosya);
  assert.deepEqual(["content-type", "x-content-type-options", "content-disposition", "cache-control", "content-length", "access-control-allow-origin"].map(h => o.headers.get(h)),
    ["image/png", "nosniff", "attachment", "private, no-store", String(dosya.length), APP]);
  const ok = await call("GET", "/app/varlik/1/kucuk");
  assert.deepEqual([ok.status, ok.headers.get("content-type"), ok.body.length], [200, "image/webp", 2000]);
  // liste + kota
  const l = await call("GET", "/app/varlik");
  assert.equal(l.status, 200);
  assert.deepEqual(l.body.varliklar.map(x => [x.id, x.tur, x.durum, x.kucuk, x.ad, x.etiket, x.en]), [[1, "logo", "hazir", true, "Ana logo", "marka,logo", 512]]);
  assert.equal("anahtar" in l.body.varliklar[0], false, "nesne anahtarı istemciye verilmez");
  assert.deepEqual(l.body.kota, { adet: 1, adet_max: VARLIK_MAX_ADET, bayt: dosya.length, bayt_max: VARLIK_MAX_BAYT, gun: 1, gun_max: VARLIK_GUN });
  assert.equal(l.body.sonraki, null);
  // güncelle
  const g = await call("POST", "/app/varlik/1", { body: { etiket: ["Kampanya", "kış"] } });
  assert.deepEqual([g.status, g.body.varlik.ad, g.body.varlik.etiket], [200, "Ana logo", "kampanya,kış"]);
  assert.deepEqual((await call("POST", "/app/varlik/1", { body: {} })).body, { ok: false, error: "bad_input", field: "ad" });
  assert.equal((await call("POST", "/app/varlik/1", { body: { ad: "x".repeat(121) } })).status, 400);
  assert.equal((await call("POST", "/app/varlik/1", { body: { etiket: ["y".repeat(41)] } })).status, 400);
});

test("liste: tür ve tek etiket süzgeci, 50'lik sayfa + sonraki, bozuk parametre 400", async () => {
  const { db, call } = setup();
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, etiket, durum) VALUES (?, ?, ?, ?, 10, ?, ?, 'hazir')");
  for (let i = 1; i <= 55; i++) ins.run(1, SMC, i % 5 ? "gorsel" : "video", i % 5 ? "image/png" : "video/mp4", `v/1/k${i}`, i % 2 ? "kış,ürün" : "yaz");
  ins.run(2, SMC, "gorsel", "image/png", "v/2/x", "kış");
  const a = await call("GET", "/app/varlik");
  assert.deepEqual([a.body.varliklar.length, a.body.varliklar[0].id, a.body.sonraki, a.body.kota.adet], [50, 55, 6, 55]);
  const b = await call("GET", "/app/varlik?once=6");
  assert.deepEqual([b.body.varliklar.map(x => x.id), b.body.sonraki], [[5, 4, 3, 2, 1], null]);
  assert.deepEqual((await call("GET", "/app/varlik?tur=video")).body.varliklar.map(x => x.id), [55, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5]);
  const k = await call("GET", "/app/varlik?etiket=KIŞ");
  assert.equal(k.body.varliklar.length, 28);
  assert.ok(k.body.varliklar.every(x => x.etiket.split(",").includes("kış")));
  for (const q of ["tur=svg", "once=abc", "once=0", "etiket=a,b"]) assert.equal((await call("GET", `/app/varlik?${q}`)).status, 400, q);
});

test("doğrulama: tür, SVG/izinsiz mime 415, boyut 0/kesirli 400, tür sınırı 413, ad/etiket/ölçü sınırları", async () => {
  const { db, call, put } = setup();
  const p = (body) => call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 100, ...body } });
  assert.deepEqual((await p({ tur: "ses" })).body, { ok: false, error: "bad_input", field: "tur" });
  for (const mime of ["image/svg+xml", "text/html", "image/gif", "video/mp4", "application/octet-stream", ""])
    assert.deepEqual([(await p({ mime })).status, (await p({ mime })).body.error], [415, "mime"], mime);
  assert.deepEqual([(await p({ tur: "logo", mime: "image/svg+xml" })).status], [415]);
  for (const boyut of [0, -1, 1.5, "100", null]) assert.equal((await p({ boyut })).status, 400, String(boyut));
  for (const [tur, mime] of [["logo", "image/png"], ["gorsel", "image/webp"], ["video", "video/mp4"], ["pdf", "application/pdf"]]) {
    assert.equal((await p({ tur, mime, boyut: TUR_MAX[tur] })).status, 200, tur);
    assert.deepEqual((await p({ tur, mime, boyut: TUR_MAX[tur] + 1 })).body, { ok: false, error: "size", max: TUR_MAX[tur] }, tur);
  }
  assert.equal(TUR_MAX.video, 50_000_000);
  assert.equal(TUR_MAX.pdf, 20_000_000);
  assert.equal(TUR_MAX.gorsel, 10_000_000);
  for (const body of [{ ad: 5 }, { etiket: 5 }, { en: 0 }, { en: 1.5 }, { boy: 20001 }, { sure: -1 }, { etiket: Array(10).fill(0).map((_, i) => `etiket-uzun-${i}-${"x".repeat(20)}`) }])
    assert.equal((await p(body)).status, 400, JSON.stringify(body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik"), 4);
  // PUT: içerik türü POST'takiyle aynı olmalı; uzunluk yok 411, farklı 400, boş 400; küçük resimde SVG/png 415, büyük 413
  const id = (await p({})).body.id;
  assert.deepEqual([(await put(id, PNG(100), { ct: "image/jpeg" })).status], [415]);
  assert.deepEqual([(await put(id, PNG(100), { len: null })).status, (await put(id, PNG(100), { len: null })).body.error], [411, "length"]);
  assert.deepEqual([(await put(id, PNG(99))).status, (await put(id, PNG(99))).body.error], [400, "length"]);
  assert.deepEqual([(await put(id, PNG(100), { len: 101 })).status], [400]);
  assert.deepEqual((await put(id, new Uint8Array(0), { len: 0 })).body.error, "empty");
  assert.equal((await put(id, SVG(100), { son: "kucuk", ct: "image/svg+xml" })).status, 415);
  assert.equal((await put(id, PNG(100), { son: "kucuk", ct: "image/png" })).status, 415);
  assert.deepEqual((await put(id, WEBP(KUCUK_MAX + 1), { son: "kucuk", ct: "image/webp" })).body, { ok: false, error: "size", max: KUCUK_MAX });
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE durum = 'hazir'"), 0);
});

test("sihirli bayt: .png adlı HTML içerik 415 icerik, nesne R2'den silinir, satır kapanır (tekrar deneme 404, yeni POST gerekir)", async () => {
  const { db, env, R2, call, put } = setup();
  const yeni = async (body = { tur: "gorsel", mime: "image/png", boyut: 500, ad: "kedi.png" }) => {
    const id = (await call("POST", "/app/varlik", { body })).body.id;
    return { id, anahtar: db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(id).anahtar };
  };
  const { id, anahtar } = await yeni();
  const r = await put(id, HTML(500));
  assert.deepEqual([r.status, r.body], [415, { ok: false, error: "icerik" }]);
  assert.deepEqual(R2.puts, [anahtar]);
  assert.deepEqual(R2.dels, [[anahtar]]);
  assert.equal(R2.store.has(anahtar), false);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE anahtar = ?", anahtar), 0, "reddedilen içerik satırı kapatır");
  // aynı satıra sınırsız PUT denemesi yok (her deneme R2 yazımı): yeniden deneme 404, R2'ye dokunmaz
  assert.deepEqual([(await put(id, PNG(500))).status, R2.puts.length], [404, 1]);
  // SVG içeriği png diye
  const s1 = await yeni();
  assert.equal((await put(s1.id, SVG(500))).status, 415);
  assert.equal(R2.store.size, 0);
  // yarım satırda önce küçük resim yüklendiyse ana dosya reddinde o da silinir
  const s2 = await yeni();
  assert.equal((await put(s2.id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  assert.equal((await put(s2.id, HTML(500))).status, 415);
  assert.deepEqual([R2.store.size, n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", s2.id)], [0, 0]);
  // küçük resimde de: webp diye jpeg → 415, nesne silinir; satır kalır (küçük resim isteğe bağlı, ≤64 KB)
  const s3 = await yeni();
  const k = await put(s3.id, JPG(300), { son: "kucuk", ct: "image/webp" });
  assert.deepEqual([k.status, k.body.error, R2.store.has(`${s3.anahtar}.k`)], [415, "icerik", false]);
  assert.equal((await put(s3.id, PNG(500))).status, 200);
  assert.equal(R2.store.has(s3.anahtar), true);
  // mime tutar ama sahte uzunluk (Node'da FixedLengthStream yok → nesne boyutu denetimi): 400 + silinir + satır kapanır
  const s4 = await yeni({ tur: "pdf", mime: "application/pdf", boyut: 64 });
  assert.deepEqual([(await put(s4.id, PDF(80), { ct: "application/pdf", len: 64 })).status, R2.store.has(s4.anahtar)], [400, false]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", s4.id), 0);
  // günlük sayaç: her yeni deneme POST'tan geçti (5 POST)
  const day = genDay();
  assert.equal(db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(day, await keyOf(env, day, "vy", 1)).n, 5);
});

test("küçük resim: reddedilen yeniden yükleme eski küçük resmi siler, satır kucuk NULL olur (404, listede false)", async () => {
  const { db, R2, call, put, yukle } = setup();
  const { id, anahtar } = await yukle(PNG(64));
  assert.equal((await put(id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  assert.equal((await call("GET", `/app/varlik/${id}/kucuk`)).status, 200);
  const k = await put(id, JPG(300), { son: "kucuk", ct: "image/webp" });
  assert.deepEqual([k.status, k.body.error], [415, "icerik"]);
  assert.equal(R2.store.has(`${anahtar}.k`), false);
  assert.equal(db.prepare("SELECT kucuk FROM marka_varlik WHERE id = ?").get(id).kucuk, null);
  assert.equal((await call("GET", `/app/varlik/${id}/kucuk`)).status, 404);
  assert.equal((await call("GET", "/app/varlik")).body.varliklar[0].kucuk, false);
  // sahte uzunluk da aynı: 400, nesne ve satır işareti temiz
  assert.equal((await put(id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  assert.equal((await put(id, WEBP(80), { son: "kucuk", ct: "image/webp", len: 64 })).status, 400);
  assert.deepEqual([R2.store.has(`${anahtar}.k`), db.prepare("SELECT kucuk FROM marka_varlik WHERE id = ?").get(id).kucuk], [false, null]);
  assert.equal(R2.store.has(anahtar), true, "ana dosyaya dokunulmaz");
});

test("yarış: PUT sürerken satır silinirse (id yeniden kullanılsa bile) nesne yetim kalmaz, PUT 404", async () => {
  const { db, R2, call, put } = setup();
  const p = () => call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64 } });
  const anahtarOf = id => db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(id)?.anahtar;
  // put + sihirli bayt okuması bitince (D1 güncellemesinden önce) bir kez araya girer: satır D1'den gider (silme/hesap
  // silme/temizlik), depo henüz silinmemiş; nesneyi silen yalnız PUT'un koşullu UPDATE'i olabilir
  const araya = fn => { const orig = R2.get; R2.get = async (...a) => { const x = await orig(...a); R2.get = orig; await fn(); return x; }; };
  const id = (await p()).body.id, a = anahtarOf(id);
  let yeniId;
  araya(async () => {
    db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(id);
    yeniId = (await p()).body.id; // INTEGER PRIMARY KEY (AUTOINCREMENT yok): aynı id yeniden verilir
  });
  const r = await put(id, PNG(64));
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  assert.equal(yeniId, id, "id yeniden kullanıldı");
  assert.equal(R2.store.has(a), false, "eski satırın nesnesi silindi");
  assert.equal(db.prepare("SELECT durum FROM marka_varlik WHERE id = ?").get(id).durum, "yukleniyor", "yeni satır hazır işaretlenmedi");
  assert.notEqual(anahtarOf(id), a);
  // küçük resim yüklemesi sürerken satır silinir: .k nesnesi silinir, 404
  const id2 = (await p()).body.id, a2 = anahtarOf(id2);
  assert.equal((await put(id2, PNG(64))).status, 200);
  araya(async () => { db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(id2); });
  const k = await put(id2, WEBP(64), { son: "kucuk", ct: "image/webp" });
  assert.deepEqual([k.status, R2.store.has(`${a2}.k`)], [404, false]);
  // silme uç noktası önce satırı siler (RETURNING), sonra depoyu; satırı olmayan silme 404, R2'ye dokunmaz
  const n0 = R2.dels.length;
  assert.equal((await call("POST", `/app/varlik/${id2}/sil`, { body: {} })).status, 404);
  assert.equal(R2.dels.length, n0);
  // silme ile PUT arası: kalıcı silme put'tan sonra gelir → silme nesneyi de siler, PUT 404 (ya da sihirli bayt okuması boş → 415), yetim yok
  const id3 = (await p()).body.id, a3 = anahtarOf(id3);
  araya(async () => { assert.equal((await call("POST", `/app/varlik/${id3}/kalici-sil`, { body: {} })).status, 200); });
  assert.equal((await put(id3, PNG(64))).status, 404);
  assert.equal(R2.store.has(a3), false);
  // sil PUT sürerken gelir (0055; ktux2 VE-1): satır yarım olduğu için çöpe gitmez, kalıcı silinir (yarim:true, nesne R2'den);
  // PUT'un koşullu UPDATE'i satırı bulamaz, kendi nesnesini yeniden siler, 404; ne satır ne nesne kalır
  const id4 = (await p()).body.id, a4 = anahtarOf(id4);
  araya(async () => {
    const r4 = await call("POST", `/app/varlik/${id4}/sil`, { body: {} });
    assert.deepEqual([r4.status, r4.body], [200, { ok: true, id: id4, silindi: true, cop: true, yarim: true, kalan_gun: 0, budanan: 0, kota: (await call("GET", "/app/varlik")).body.kota }]);
  });
  assert.equal((await put(id4, PNG(64))).status, 404);
  assert.equal(R2.store.has(a4), false);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id4), 0, "yarım satır çöpte kalmaz");
  // küçük resim yüklemesi sürerken çöpe atılır: .k silinir, satır onu göstermez
  const id5 = (await p()).body.id, a5 = anahtarOf(id5);
  assert.equal((await put(id5, PNG(64))).status, 200);
  assert.equal((await put(id5, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  araya(async () => { assert.equal((await call("POST", `/app/varlik/${id5}/sil`, { body: {} })).status, 200); });
  assert.equal((await put(id5, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 404);
  assert.deepEqual([R2.store.has(`${a5}.k`), db.prepare("SELECT kucuk FROM marka_varlik WHERE id = ?").get(id5).kucuk], [false, null]);
});

test("kota yarışı: ön denetimi geçip koşullu eklemede kaybeden POST sayacı geri verir, doğru kodu döner", async () => {
  const { db, env, call } = setup();
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (1, ?, 'gorsel', 'image/png', ?, ?, 'hazir')");
  const p0 = env.DB.prepare;
  // ön denetimden sonra, koşullu INSERT'ten hemen önce başka istek kotayı doldurur
  const araya = fn => { env.DB.prepare = sql => { if (/^\s*INSERT INTO marka_varlik/.test(sql)) { env.DB.prepare = p0; fn(); } return p0(sql); }; };
  const p = () => call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 100 } });
  const day = genDay(), key = await keyOf(env, day, "vy", 1);
  const gun = () => db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(day, key)?.n;
  araya(() => ins.run(SMC, VARLIK_MAX_BAYT - 50, "v/1/buyuk"));
  assert.deepEqual(await p().then(r => [r.status, r.body]), [413, { ok: false, error: "kota_boyut", max: VARLIK_MAX_BAYT }]);
  assert.equal(gun(), 0, "sayaç geri verildi");
  db.exec("DELETE FROM marka_varlik");
  araya(() => { for (let i = 0; i < VARLIK_MAX_ADET; i++) ins.run(SMC, 1, `v/1/a${i}`); });
  assert.deepEqual(await p().then(r => [r.status, r.body]), [413, { ok: false, error: "kota_adet", max: VARLIK_MAX_ADET }]);
  assert.equal(gun(), 0);
  db.exec("DELETE FROM marka_varlik");
  assert.equal((await p()).status, 200);
  assert.equal(gun(), 1);
});

test("doğrulama: tur dizi/nesne 400 (500 değil, sayaç düşmez); etiket dizisindeki virgüller de ayrılır", async () => {
  const { db, env, call } = setup();
  for (const tur of [["gorsel"], ["logo"], { toString: null }, 5])
    assert.deepEqual(await call("POST", "/app/varlik", { body: { tur, mime: "image/png", boyut: 10 } }).then(r => [r.status, r.body]),
      [400, { ok: false, error: "bad_input", field: "tur" }], JSON.stringify(tur));
  const day = genDay();
  assert.equal(db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(day, await keyOf(env, day, "vy", 1)), undefined);
  const r = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 10, etiket: ["A,a", " x , y", "x", ","] } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT etiket FROM marka_varlik WHERE id = ?").get(r.body.id).etiket, "a,x,y");
  const g = await call("POST", `/app/varlik/${r.body.id}`, { body: { etiket: ["b,c", "B"] } });
  assert.equal(g.body.varlik.etiket, "b,c");
  assert.deepEqual((await call("GET", "/app/varlik?etiket=c")).body.varliklar.map(x => x.id), [r.body.id]);
  assert.equal((await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 10, etiket: ["a", 5] } })).status, 400);
});

test("sahiplik: başkasının varlığına her uç 404; brandcorner.co (uç listesi yok) 404; oturumsuz 401", async () => {
  const { db, R2, call, put, yukle } = setup();
  const { id, anahtar } = await yukle(PNG(64));
  const M = { token: tok("M") };
  for (const [m, p, body] of [["GET", `/app/varlik/${id}`], ["GET", `/app/varlik/${id}/kucuk`], ["GET", `/app/varlik/${id}/imza`],
    ["POST", `/app/varlik/${id}`, { ad: "x" }], ["POST", `/app/varlik/${id}/sil`, {}]]) {
    const r = await call(m, p, { ...M, body });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], `${m} ${p}`);
  }
  assert.equal((await put(id, PNG(64), { token: tok("M") })).status, 404);
  assert.equal((await put(id, WEBP(64), { son: "kucuk", ct: "image/webp", token: tok("M") })).status, 404);
  assert.deepEqual((await call("GET", "/app/varlik", M)).body.varliklar, []);
  assert.equal(R2.store.has(anahtar), true);
  assert.deepEqual(R2.dels, []);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ? AND durum = 'hazir' AND ad = ''", id), 1);
  // başka site (aynı kullanıcı numarası bile olsa) uç listesi yok → 404
  const bc = await call("GET", "/app/varlik", { token: tok("B"), origin: "https://brandcorner.co" });
  assert.equal(bc.status, 404);
  assert.equal((await call("GET", "/app/varlik", { token: null })).status, 401);
  // geçersiz id biçimi
  for (const p of ["/app/varlik/0", "/app/varlik/99999"]) assert.equal((await call("GET", p)).status, 404, p);
});

test("kota: 250 dosya 413 kota_adet, 500 MB 413 kota_boyut, günde 60 yükleme 429 rate; başka kullanıcı etkilenmez", async () => {
  const { db, env, call } = setup();
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, ?, 'gorsel', 'image/png', ?, ?, 'hazir')");
  ins.run(1, SMC, VARLIK_MAX_BAYT - 1000, "v/1/buyuk");
  const p = (boyut, token = tok("A")) => call("POST", "/app/varlik", { token, body: { tur: "gorsel", mime: "image/png", boyut } });
  assert.deepEqual((await p(1001)).body, { ok: false, error: "kota_boyut", max: VARLIK_MAX_BAYT });
  assert.equal((await p(1000)).status, 200, "tam sınır geçer");
  assert.equal((await p(1)).status, 413);
  db.exec("DELETE FROM marka_varlik");
  for (let i = 0; i < VARLIK_MAX_ADET; i++) ins.run(1, SMC, 10, `v/1/a${i}`);
  const r = await p(10);
  assert.deepEqual([r.status, r.body], [413, { ok: false, error: "kota_adet", max: VARLIK_MAX_ADET }]);
  assert.equal((await p(10, tok("M"))).status, 200);
  // gün: sayaç gen_usage "vy" (kullanıcı başı); 60'a ulaşınca 429, satır açılmaz
  db.exec("DELETE FROM marka_varlik");
  const day = genDay(), key = await keyOf(env, day, "vy", 1);
  assert.equal(db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(day, key).n, 1, "yalnız başarılı POST sayıldı, kota reddi sayılmadı");
  db.prepare("UPDATE gen_usage SET n = ? WHERE day = ? AND key = ?").run(VARLIK_GUN - 1, day, key);
  assert.equal((await p(10)).status, 200);
  const g = await p(10);
  assert.deepEqual([g.status, g.body], [429, { ok: false, error: "rate", limit: VARLIK_GUN }]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1"), 1);
  assert.equal((await call("GET", "/app/varlik")).body.kota.gun, VARLIK_GUN);
  assert.equal((await p(10, tok("M"))).status, 200, "gün sayacı kullanıcı başı");
});

test("silme: sil çöpe atar (R2'ye dokunmaz), kalici-sil nesne + küçük resmi R2'den, satırı D1'den siler; ikinci silme 404; yarım yüklenmiş de silinir", async () => {
  const { db, R2, call, put, yukle } = setup();
  const { id, anahtar } = await yukle(PNG(64));
  assert.equal((await put(id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  const { anahtar: diger } = await yukle(PNG(70));
  const r = await call("POST", `/app/varlik/${id}/sil`, { body: {} });
  assert.deepEqual([r.status, r.body], [200, { ok: true, id, silindi: true, cop: true, kalan_gun: 30, budanan: 0,
    kota: { adet: 1, adet_max: 250, bayt: 70, bayt_max: 500_000_000, gun: 2, gun_max: 60 } }]);
  assert.deepEqual(R2.dels, []);
  assert.notEqual(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(id).silindi_at, null);
  assert.equal((await call("POST", `/app/varlik/${id}/sil`, { body: {} })).status, 404, "çöptekini yeniden çöpe atma 404");
  const k = await call("POST", `/app/varlik/${id}/kalici-sil`, { body: {} });
  assert.deepEqual([k.status, k.body], [200, { ok: true, id, silindi: true, kalici: true }]);
  assert.deepEqual(R2.dels, [[anahtar, `${anahtar}.k`]]);
  assert.deepEqual([R2.store.has(anahtar), R2.store.has(`${anahtar}.k`), R2.store.has(diger)], [false, false, true]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id), 0);
  assert.equal((await call("POST", `/app/varlik/${id}/kalici-sil`, { body: {} })).status, 404);
  assert.equal((await call("POST", `/app/varlik/${id}/sil`, { body: {} })).status, 404);
  const y = (await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/mp4", boyut: 400 } })).body.id;
  const ya = db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(y).anahtar;
  assert.equal((await call("POST", `/app/varlik/${y}/kalici-sil`, { body: {} })).status, 200, "çöpe atılmamış satır da doğrudan kalıcı silinir");
  assert.deepEqual(R2.dels.at(-1), [ya]);
});

test("imzalı /v/: 15 dk imza, Range 206 + content-range, 416, HEAD, ACAO yalnız app kökeni; süresi geçmiş/yanlış/başka id/hazır değil 403", async () => {
  const { db, env, call, v, yukle } = setup();
  const video = MP4(1000);
  const { id, anahtar } = await yukle(video, { tur: "video", mime: "video/mp4" });
  const { id: id2 } = await yukle(MP4(500), { tur: "video", mime: "video/mp4" });
  const i = await call("GET", `/app/varlik/${id}/imza`);
  assert.equal(i.status, 200);
  const u = new URL(i.body.url);
  assert.equal(u.origin, "https://forms.test", "adres worker'ın kendi kökünde");
  assert.equal(u.pathname, `/v/${id}`);
  const s = Number(u.searchParams.get("s")), simdi = Math.floor(Date.now() / 1000);
  assert.ok(s >= simdi + IMZA_SN - 2 && s <= simdi + IMZA_SN, "15 dk");
  assert.equal(i.body.son, s);
  assert.equal(u.searchParams.get("h"), imza(id, anahtar, s));
  const yol = `${u.pathname}${u.search}`;
  // tam okuma
  const t = await v(yol, { origin: "https://evil.example" });
  assert.equal(t.status, 200);
  assert.deepEqual(t.body, video);
  assert.deepEqual(["content-type", "content-length", "accept-ranges", "access-control-allow-origin", "x-content-type-options", "cache-control"].map(h => t.headers.get(h)),
    ["video/mp4", "1000", "bytes", APP, "nosniff", "private, no-store"]);
  assert.match(t.headers.get("access-control-expose-headers"), /content-range/);
  // adsız video: indirme adı dosya-<id>.mp4 (tarayıcı imzalı adresi doğrudan indirir)
  assert.equal(t.headers.get("content-disposition"), `attachment; filename="dosya-${id}.mp4"; filename*=UTF-8''dosya-${id}.mp4`);
  // Range
  const r = await v(yol, { range: "bytes=10-19" });
  assert.deepEqual([r.status, r.headers.get("content-range"), r.headers.get("content-length"), r.headers.get("access-control-allow-origin")], [206, "bytes 10-19/1000", "10", APP]);
  assert.deepEqual(r.body, video.slice(10, 20));
  const son = await v(yol, { range: "bytes=-100" });
  assert.deepEqual([son.status, son.headers.get("content-range")], [206, "bytes 900-999/1000"]);
  assert.deepEqual(son.body, video.slice(900));
  const acik = await v(yol, { range: "bytes=990-" });
  assert.deepEqual([acik.status, acik.headers.get("content-range"), acik.body.length], [206, "bytes 990-999/1000", 10]);
  const k = await v(yol, { range: "bytes=1000-" });
  assert.deepEqual([k.status, k.headers.get("content-range")], [416, "bytes */1000"]);
  const h = await v(yol, { method: "HEAD", range: "bytes=0-1" });
  assert.deepEqual([h.status, h.headers.get("content-range"), h.body.length], [206, "bytes 0-1/1000", 0]);
  // reddedilenler (hepsi 403 imza, ACAO yine app kökü)
  const red = async (p, neden) => { const x = await v(p); assert.deepEqual([x.status, x.body.error, x.headers.get("access-control-allow-origin")], [403, "imza", APP], neden); };
  const gecmis = simdi - 1;
  await red(`/v/${id}?s=${gecmis}&h=${imza(id, anahtar, gecmis)}`, "süresi geçmiş (doğru HMAC)");
  const uzak = simdi + IMZA_SN + 3600;
  await red(`/v/${id}?s=${uzak}&h=${imza(id, anahtar, uzak)}`, "çok uzak bitiş");
  await red(`/v/${id}?s=${s}&h=${"0".repeat(64)}`, "yanlış HMAC");
  await red(`/v/${id}?s=${s + 1}&h=${u.searchParams.get("h")}`, "s değiştirilmiş");
  await red(`/v/${id2}?s=${s}&h=${u.searchParams.get("h")}`, "başka id'ye taşınmış");
  await red(`/v/${id}?s=${s}`, "h yok");
  await red(`/v/${id}?s=abc&h=${u.searchParams.get("h")}`, "bozuk s");
  await red(`/v/${id}?s=${s}&h=${createHmac("sha256", "baska-tuz").update(`v1|${id}|${anahtar}|${s}`).digest("hex")}`, "başka anahtar");
  await red(`/v/99999?s=${s}&h=${imza(99999, anahtar, s)}`, "olmayan id");
  // yarım yüklenmiş satır imzalı okunamaz
  db.prepare("UPDATE marka_varlik SET durum = 'yukleniyor' WHERE id = ?").run(id);
  await red(yol, "hazır değil");
  db.prepare("UPDATE marka_varlik SET durum = 'hazir' WHERE id = ?").run(id);
  // silinen varlığın imzası ölür
  assert.equal((await call("POST", `/app/varlik/${id}/sil`, { body: {} })).status, 200);
  await red(yol, "silinmiş");
  // index.js yönlendirmesi: oturumsuz, Origin'siz, e-posta/IP kapısından önce
  const { id: id3 } = await yukle(MP4(300), { tur: "video", mime: "video/mp4", ad: "Ürün tanıtım" });
  const u3 = new URL((await call("GET", `/app/varlik/${id3}/imza`)).body.url);
  const w = await worker.fetch(new Request(`https://forms.test${u3.pathname}${u3.search}`, { headers: { range: "bytes=0-9" } }), env, { waitUntil() {} });
  assert.deepEqual([w.status, w.headers.get("content-range"), w.headers.get("access-control-allow-origin")], [206, "bytes 0-9/300", APP]);
  assert.equal(w.headers.get("content-disposition"), `attachment; filename="Urun tan_t_m.mp4"; filename*=UTF-8''${encodeURIComponent("Ürün tanıtım.mp4")}`);
  assert.equal((await worker.fetch(new Request(`https://forms.test/v/${id3}?s=1&h=${"a".repeat(64)}`), env, { waitUntil() {} })).status, 403);
  // GEN_SALT ya da bağlama yoksa 503
  assert.equal((await setup({ extra: { GEN_SALT: "" } }).v(yol)).status, 503);
  assert.equal((await setup({ depo: false }).v(yol)).status, 503);
  assert.equal((await setup({ extra: { GEN_SALT: "" } }).call("GET", `/app/varlik/${id3}/imza`)).status, 503);
});

test("bayrak: kutuphane \"\" → yalnız yönetim, \"2\" → listedeki kullanıcı, \"1\" → herkes; kapalıyken her uç 404", async () => {
  const kapali = setup({ bayrak: "" });
  const uclar = [["GET", "/app/varlik"], ["POST", "/app/varlik", { tur: "gorsel", mime: "image/png", boyut: 10 }], ["GET", "/app/varlik/1"],
    ["POST", "/app/varlik/1", { ad: "x" }], ["POST", "/app/varlik/1/sil", {}], ["GET", "/app/varlik/1/kucuk"], ["GET", "/app/varlik/1/imza"]];
  assert.equal(uclar.length + 2, Object.keys(ROUTES).length);
  for (const [m, p, body] of uclar) {
    const r = await kapali.call(m, p, { body });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], `${m} ${p}`);
  }
  for (const son of ["dosya", "kucuk"]) assert.equal((await kapali.put(1, PNG(10), { son })).status, 404, son);
  assert.equal(n(kapali.db, "SELECT COUNT(*) AS n FROM gen_usage"), 0);
  kapali.db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  assert.equal((await kapali.call("GET", "/app/varlik")).status, 200, "yönetim hesabı");
  assert.equal((await kapali.call("GET", "/app/varlik", { token: tok("M") })).status, 404);
  const liste = setup({ bayrak: "2" });
  assert.deepEqual([(await liste.call("GET", "/app/varlik")).status, (await liste.call("GET", "/app/varlik", { token: tok("M") })).status], [404, 200]);
  const bozuk = setup({ extra: { AIVIDEO_F18: "{bozuk" } });
  assert.equal((await bozuk.call("GET", "/app/varlik")).status, 404);
  const yok = setup({ extra: { AIVIDEO_F18: undefined } });
  assert.equal((await yok.call("GET", "/app/varlik")).status, 404);
});

test("göç/bağlama yok: tablo yokken 503 not_ready (imzalı okuma dahil), VARLIK yokken 503; bayrak kapalıysa önce 404", async () => {
  const s = setup({ db: freshDb({ varlik: false }) });
  for (const [m, p, body] of [["GET", "/app/varlik"], ["POST", "/app/varlik", { tur: "gorsel", mime: "image/png", boyut: 10 }], ["GET", "/app/varlik/1"],
    ["GET", "/app/varlik/1/imza"], ["POST", "/app/varlik/1/sil", {}], ["POST", "/app/varlik/1", { ad: "a" }]]) {
    const r = await s.call(m, p, { body });
    assert.deepEqual([r.status, r.body], [503, { ok: false, error: "not_ready" }], `${m} ${p}`);
  }
  assert.equal((await s.put(1, PNG(10))).status, 503);
  const zaman = Math.floor(Date.now() / 1000) + 60;
  assert.equal((await s.v(`/v/1?s=${zaman}&h=${"a".repeat(64)}`)).status, 503);
  await varlikCleanup(s.env); // tablo yok: atmaz
  const d = setup({ depo: false });
  assert.deepEqual((await d.call("GET", "/app/varlik")).body, { ok: false, error: "not_ready" });
  assert.equal((await d.put(1, PNG(10))).status, 503);
  assert.equal((await setup({ depo: false, bayrak: "" }).call("GET", "/app/varlik")).status, 404);
});

test("e-posta kapısı (index.js gatedPath): doğrulanmamış smc oturumu oluştur/yükle/güncelle 403; liste/oku/silme serbest", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  const { id } = await s.yukle(PNG(64));
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const hit = async (method, path, { body, ct = "application/json", len } = {}) => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": ct, "cf-connecting-ip": "10.0.0.9" };
    if (len != null) headers["content-length"] = String(len);
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body }), s.env, { waitUntil() {} });
    const t = await res.text();
    return { status: res.status, body: res.headers.get("content-type")?.startsWith("application/json") ? JSON.parse(t) : t };
  };
  for (const [m, p, body, ct, len] of [["POST", "/app/varlik", JSON.stringify({ tur: "gorsel", mime: "image/png", boyut: 10 })], ["POST", `/app/varlik/${id}`, JSON.stringify({ ad: "x" })],
    ["PUT", `/app/varlik/${id}/dosya`, PNG(64), "image/png", 64], ["PUT", `/app/varlik/${id}/kucuk`, WEBP(64), "image/webp", 64]]) {
    const r = await hit(m, p, { body, ct, len });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "email_unverified" }], `${m} ${p}`);
  }
  assert.equal((await hit("GET", "/app/varlik")).status, 200);
  assert.equal((await hit("GET", `/app/varlik/${id}`)).status, 200);
  assert.equal((await hit("GET", `/app/varlik/${id}/imza`)).status, 200);
  assert.equal((await hit("POST", `/app/varlik/${id}/sil`, { body: "{}" })).status, 200, "silme kapıda değil");
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  const ok = await hit("POST", "/app/varlik", { body: JSON.stringify({ tur: "gorsel", mime: "image/png", boyut: 10 }) });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  // index.js üzerinden PUT: gövde dosya, platform okumaz
  const pu = await hit("PUT", `/app/varlik/${ok.body.id}/dosya`, { body: PNG(10), ct: "image/png", len: 10 });
  assert.deepEqual([pu.status, pu.body.durum], [200, "hazir"]);
  // CORS ön isteği PUT'a izin verir
  const o = await worker.fetch(new Request(`https://forms.test/app/varlik/${ok.body.id}/dosya`, { method: "OPTIONS", headers: { origin: APP } }), s.env, { waitUntil() {} });
  assert.match(o.headers.get("access-control-allow-methods"), /PUT/);
});

test("hesap: dışa aktarma üst veriyi içerir (anahtar yok); hesap silme D1 satırlarını ve R2 nesnelerini (küçük resim dahil) siler", async () => {
  const { db, R2, call, put, yukle } = setup();
  const a1 = await yukle(PNG(64), { ad: "logo", etiket: "marka" });
  assert.equal((await put(a1.id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  const a2 = await yukle(PDF(64), { tur: "pdf", mime: "application/pdf" });
  const yarim = (await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 10 } })).body.id;
  const m1 = await yukle(PNG(64), { token: tok("M") });
  const e = await call("GET", "/app/export");
  assert.equal(e.status, 200);
  assert.deepEqual(e.body.marka_varlik.map(r => [r.id, r.tur, r.mime, r.boyut, r.ad, r.etiket, r.durum]),
    [[a1.id, "gorsel", "image/png", 64, "logo", "marka", "hazir"], [a2.id, "pdf", "application/pdf", 64, "", "", "hazir"], [yarim, "gorsel", "image/png", 10, "", "", "yukleniyor"]]);
  assert.ok(e.body.marka_varlik.every(r => !("anahtar" in r) && !("kucuk" in r)));
  const salt = Buffer.alloc(16, 3), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  R2.dels.length = 0;
  const yarimA = db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(yarim).anahtar;
  const r = await call("POST", "/app/account/delete", { body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1"), 0);
  // önce (D1'den önce, hata atarsa hesap silinmez) bilinen nesneler, sonra (D1'den sonra) arada biten PUT'lar için anahtar + .k
  assert.deepEqual(R2.dels.map(x => [...x].sort()), [[a1.anahtar, `${a1.anahtar}.k`, a2.anahtar, yarimA].sort(),
    [a1.anahtar, `${a1.anahtar}.k`, a2.anahtar, `${a2.anahtar}.k`, yarimA, `${yarimA}.k`].sort()]);
  assert.deepEqual([...R2.store.keys()], [m1.anahtar]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 2"), 1);
  // göç yokken hesap silme çökmez, R2'ye dokunmaz
  const s0 = setup({ db: freshDb({ varlik: false }) });
  s0.db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  assert.equal((await s0.call("POST", "/app/account/delete", { body: { password: pw } })).status, 200);
  assert.deepEqual(s0.R2.dels, []);
  assert.deepEqual((await setup({ db: freshDb({ varlik: false }) }).call("GET", "/app/export")).body.marka_varlik, []);
});

test("hesap silme yarışı: ilk R2 silmesiyle D1 silmesi arasında biten PUT'un nesnesi de silinir", async () => {
  const { db, R2, call } = setup();
  const id = (await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64 } })).body.id;
  const a = db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(id).anahtar;
  const salt = Buffer.alloc(16, 4), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const d0 = R2.delete;
  R2.delete = async k => { await d0(k); R2.delete = d0; R2.store.set(a, { b: PNG(64), ct: "image/png" }); R2.store.set(`${a}.k`, { b: WEBP(64), ct: "image/webp" }); };
  assert.equal((await call("POST", "/app/account/delete", { body: { password: pw } })).status, 200);
  assert.deepEqual([...R2.store.keys()], []);
  // ikinci tur en iyi çaba: R2 hatası hesap silmeyi düşürmez
  const s = setup();
  s.db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  assert.equal((await s.call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64 } })).status, 200);
  let k = 0;
  const d1x = s.R2.delete;
  s.R2.delete = async x => { if (k++) throw new Error("r2 down"); return d1x(x); };
  assert.equal((await s.call("POST", "/app/account/delete", { body: { password: pw } })).status, 200);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 0);
});

test("/gen/quota: smc girişli hesapta kutuphane alanı bayrağa göre (\"1\" → true, \"\" → yönetimde true)", async () => {
  const q = async (bayrak, admin) => {
    const db = freshDb();
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: SALT, TURNSTILE_SECRET: "t", AIVIDEO_F18: F18(bayrak) };
    const body = JSON.stringify({ anon: "11111111-2222-4333-8444-555555555555" });
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(body.length), authorization: `Bearer ${tok("A")}` }, body });
    const res = await generate(req, new URL(req.url), env, APP, { waitUntil() {} }, { fetch: async () => { throw new Error("ağ"); } });
    return [res.status, (await res.json()).kutuphane];
  };
  assert.deepEqual(await q("1", false), [200, true]);
  assert.deepEqual(await q("", false), [200, false]);
  assert.deepEqual(await q("", true), [200, true]);
  assert.deepEqual(await q("1,7", false), [200, true]);
});

test("varlikCleanup: 24 saatten eski yarım yüklemeler (nesne + satır) silinir; yeni yarım ve hazır kalır; tek çağrıda ≤100 anahtar", async () => {
  const { db, env, R2 } = setup();
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, kucuk, durum, created_at) VALUES (1, ?, 'gorsel', 'image/png', 10, ?, ?, ?, ?)");
  ins.run(SMC, "v/1/eski", "v/1/eski.k", "yukleniyor", "2026-01-01 00:00:00");
  ins.run(SMC, "v/1/eski2", null, "yukleniyor", "2026-01-01 00:00:00");
  ins.run(SMC, "v/1/yeni", null, "yukleniyor", new Date().toISOString().slice(0, 19).replace("T", " "));
  ins.run(SMC, "v/1/hazir", null, "hazir", "2026-01-01 00:00:00");
  await varlikCleanup(env);
  assert.deepEqual(R2.dels, [["v/1/eski", "v/1/eski.k", "v/1/eski2"]]);
  assert.deepEqual(db.prepare("SELECT anahtar FROM marka_varlik ORDER BY id").all().map(r => r.anahtar), ["v/1/yeni", "v/1/hazir"]);
  await varlikCleanup(env);
  assert.equal(R2.dels.length, 1, "silinecek yoksa R2 çağrılmaz");
  // 60 eski (her biri küçük resimli = 120 anahtar): ilk tur ≤100 anahtar (50 satır sınırı), kalan sonraki tura
  for (let i = 0; i < 60; i++) ins.run(SMC, `v/1/t${i}`, `v/1/t${i}.k`, "yukleniyor", "2026-01-01 00:00:00");
  await varlikCleanup(env);
  assert.equal(R2.dels.at(-1).length, 100);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE durum = 'yukleniyor' AND anahtar LIKE 'v/1/t%'"), 10);
  await varlikCleanup(env);
  assert.equal(R2.dels.at(-1).length, 20);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE anahtar LIKE 'v/1/t%'"), 0);
  // bağlama yoksa satırlar silinmez (nesneler yetim kalmasın)
  const s2 = setup({ depo: false });
  s2.db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, created_at) VALUES (1, ?, 'gorsel', 'image/png', 10, 'v/1/z', 'yukleniyor', '2026-01-01 00:00:00')").run(SMC);
  await varlikCleanup(s2.env);
  assert.equal(n(s2.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 1);
});

test("indirBaslik: satır adı + eksik uzantı, ASCII yedek (tırnak/ters bölü/ASCII dışı _), RFC 5987 filename*, tek vekil düşürmez", () => {
  const { indirBaslik } = V;
  assert.equal(indirBaslik("logo", "image/png", 3), `attachment; filename="logo.png"; filename*=UTF-8''logo.png`);
  assert.equal(indirBaslik("Foto.JPEG", "image/jpeg", 3), `attachment; filename="Foto.JPEG"; filename*=UTF-8''Foto.JPEG`);
  assert.equal(indirBaslik("", "application/pdf", 9), `attachment; filename="dosya-9.pdf"; filename*=UTF-8''dosya-9.pdf`);
  assert.equal(indirBaslik(null, "application/octet-stream", 9), `attachment; filename="dosya-9"; filename*=UTF-8''dosya-9`);
  assert.equal(indirBaslik('a"b\\c(1)*\'.mov', "video/quicktime", 1),
    `attachment; filename="a_b_c(1)*'.mov"; filename*=UTF-8''a%22b%5Cc%281%29%2A%27.mov`);
  const tek = indirBaslik("x\ud800y", "video/webm", 1);
  assert.equal(tek, `attachment; filename="x_y.webm"; filename*=UTF-8''x%EF%BF%BDy.webm`);
  assert.ok(!/[\r\n]/.test(indirBaslik("a\r\nSet-Cookie: x", "video/mp4", 1)), "başlık bölme yok");
});

// ---- 0054 şifreleme (R2 SSE-C, hesaba özgü anahtar) + firmalar arası izolasyon ----
test("şifreli depo: yeni yükleme sifre=1 + hesap anahtarıyla yazılır; okuma, küçük resim, imzalı /v/ Range/HEAD, silme çalışır", async () => {
  const { db, env, R2, call, put, v, yukle } = setup();
  const video = MP4(1000);
  const { id, anahtar } = await yukle(video, { tur: "video", mime: "video/mp4" });
  const skA = await hesapAnahtar(env, 1, SMC);
  assert.match(skA, /^[0-9a-f]{64}$/);
  assert.equal(db.prepare("SELECT sifre FROM marka_varlik WHERE id = ?").get(id).sifre, 1);
  assert.equal(R2.store.get(anahtar).sk, skA, "nesne A'nın anahtarıyla yazıldı");
  // anahtarsız ya da başka hesabın anahtarıyla R2 okuması başarısız (sahte R2 SSE-C gibi davranır)
  await assert.rejects(R2.get(anahtar), /anahtar gerekli/);
  await assert.rejects(R2.get(anahtar, { ssecKey: await hesapAnahtar(env, 2, SMC) }), /yanlış anahtar/);
  await assert.rejects(R2.get(anahtar, { ssecKey: await hesapAnahtar(env, 1, "brandcorner.co") }), /yanlış anahtar/);
  // oturumlu okuma çözülmüş baytları verir
  const o = await call("GET", `/app/varlik/${id}`);
  assert.equal(o.status, 200);
  assert.deepEqual(o.body, video);
  // küçük resim de satırın şifresiyle
  assert.equal((await put(id, WEBP(64), { son: "kucuk", ct: "image/webp" })).status, 200);
  const kucuk = db.prepare("SELECT kucuk FROM marka_varlik WHERE id = ?").get(id).kucuk;
  assert.equal(R2.store.get(kucuk).sk, skA);
  assert.deepEqual((await call("GET", `/app/varlik/${id}/kucuk`)).body, WEBP(64));
  // imzalı /v/: tam, Range 206, HEAD
  const u = new URL((await call("GET", `/app/varlik/${id}/imza`)).body.url), yol = `${u.pathname}${u.search}`;
  const t = await v(yol);
  assert.deepEqual([t.status, t.body.length], [200, 1000]);
  assert.deepEqual(t.body, video);
  const r = await v(yol, { range: "bytes=100-199" });
  assert.deepEqual([r.status, r.headers.get("content-range")], [206, "bytes 100-199/1000"]);
  assert.deepEqual(r.body, video.slice(100, 200));
  assert.equal((await v(yol, { method: "HEAD" })).status, 200);
  // yanıtlarda anahtar yok
  for (const x of [o, t, r]) for (const [, val] of x.headers) assert.ok(!val.includes(skA), "başlıkta anahtar yok");
  const liste = await call("GET", "/app/varlik");
  assert.ok(!JSON.stringify(liste.body).includes(skA) && !JSON.stringify(liste.body).includes("sifre"), "listede anahtar/sifre alanı yok");
  // silme anahtarsız: çöpe atma nesneye dokunmaz, kalıcı silme nesne + küçük resmi götürür (0055)
  assert.equal((await call("POST", `/app/varlik/${id}/sil`, { body: {} })).status, 200);
  assert.equal(R2.store.has(anahtar) && R2.store.has(kucuk), true);
  assert.equal((await call("POST", `/app/varlik/${id}/kalici-sil`, { body: {} })).status, 200);
  assert.equal(R2.store.has(anahtar) || R2.store.has(kucuk), false);
});

test("şifreli depo: hesap anahtarı user_id + site'ye özgü, ana sır değişince değişir; ana sır yok/bozuk → hazır değil", async () => {
  const { sifreHazir, DepoHazirDegil } = await import("./varlik-depo.js");
  const e1 = { VARLIK_ANAHTAR: "ab".repeat(32) }, e2 = { VARLIK_ANAHTAR: "cd".repeat(32) };
  const a = await hesapAnahtar(e1, 1, SMC);
  assert.equal(await hesapAnahtar(e1, 1, SMC), a, "kararlı");
  assert.equal(await hesapAnahtar({ VARLIK_ANAHTAR: " " + "AB".repeat(32) + "\n" }, 1, SMC), a, "boşluk/büyük harf normalleşir");
  for (const b of [await hesapAnahtar(e1, 2, SMC), await hesapAnahtar(e1, 1, "brandcorner.co"), await hesapAnahtar(e2, 1, SMC)]) assert.notEqual(b, a);
  assert.equal(a, createHmac("sha256", Buffer.from("ab".repeat(32), "hex")).update(`smc-varlik|v1|1|${SMC}`).digest("hex"));
  for (const k of [undefined, "", "ab".repeat(31), "zz".repeat(32), "ab".repeat(33)]) {
    assert.equal(sifreHazir({ VARLIK_ANAHTAR: k }), false, String(k));
    await assert.rejects(hesapAnahtar({ VARLIK_ANAHTAR: k }, 1, SMC), DepoHazirDegil);
  }
  assert.equal(sifreHazir(e1), true);
});

test("VARLIK_ANAHTAR yoksa: yükleme ve şifreli okuma 503 not_ready (sayaç/kota harcanmaz); eski şifresiz (sifre=0) nesne okunur", async () => {
  const { db, env, R2, call, put, v } = setup({ extra: { VARLIK_ANAHTAR: "" } });
  const p = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64 } });
  assert.deepEqual([p.status, p.body.error], [503, "not_ready"]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik"), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM gen_usage"), 0, "günlük sayaç artmadı");
  // önceden yazılmış şifreli satır (ana sır sonradan kaldırılmış): oturumlu okuma, küçük resim, imza, /v/ GET/HEAD 503
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, kucuk, durum, sifre) VALUES (1, ?, 'gorsel', 'image/png', 64, ?, ?, 'hazir', ?)");
  const sk = await hesapAnahtar({ VARLIK_ANAHTAR: ANA }, 1, SMC);
  const sid = Number(ins.run(SMC, "v/1/sifreli", "v/1/sifreli.k", 1).lastInsertRowid);
  await R2.put("v/1/sifreli", PNG(64), { httpMetadata: { contentType: "image/png" }, ssecKey: sk });
  await R2.put("v/1/sifreli.k", WEBP(64), { httpMetadata: { contentType: "image/webp" }, ssecKey: sk });
  for (const yol of [`/app/varlik/${sid}`, `/app/varlik/${sid}/kucuk`, `/app/varlik/${sid}/imza`]) {
    const r = await call("GET", yol);
    assert.deepEqual([r.status, r.body.error], [503, "not_ready"], yol);
  }
  const sn = Math.floor(Date.now() / 1000) + 600;
  for (const method of ["GET", "HEAD"]) assert.equal((await v(`/v/${sid}?s=${sn}&h=${imza(sid, "v/1/sifreli", sn)}`, { method })).status, 503, method);
  // yükleme PUT'u (POST'u ana sır varken yapılmış yarım satır) da 503; nesne yazılmaz
  const yid = Number(db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, sifre) VALUES (1, ?, 'gorsel', 'image/png', 64, 'v/1/yarim', 'yukleniyor', 1)").run(SMC).lastInsertRowid);
  assert.deepEqual((await put(yid, PNG(64))).status, 503);
  assert.equal(R2.store.has("v/1/yarim"), false);
  // silme (çöpe atma + kalıcı silme) ana sırsız da çalışır
  assert.equal((await call("POST", `/app/varlik/${sid}/sil`, { body: {} })).status, 200);
  assert.equal((await call("POST", `/app/varlik/${sid}/kalici-sil`, { body: {} })).status, 200);
  assert.equal(R2.store.has("v/1/sifreli"), false);
  // eski şifresiz nesne: anahtarsız okunur (oturumlu + imzalı)
  const did = Number(ins.run(SMC, "v/1/duz", null, 0).lastInsertRowid);
  await R2.put("v/1/duz", PNG(64), { httpMetadata: { contentType: "image/png" } });
  assert.deepEqual((await call("GET", `/app/varlik/${did}`)).body, PNG(64));
  const iu = await call("GET", `/app/varlik/${did}/imza`);
  assert.equal(iu.status, 200);
  const u = new URL(iu.body.url);
  assert.deepEqual((await v(`${u.pathname}${u.search}`)).body, PNG(64));
  // ana sır varken de düz nesne anahtarsız okunur (anahtar verilseydi sahte R2 hata atardı)
  const s2 = setup({ db, extra: {} });
  await s2.R2.put("v/1/duz", PNG(64), { httpMetadata: { contentType: "image/png" } });
  assert.deepEqual((await s2.call("GET", `/app/varlik/${did}`)).body, PNG(64));
  // bozuk ana sır da 503
  assert.equal((await setup({ extra: { VARLIK_ANAHTAR: "kısa" } }).call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64 } })).status, 503);
});

test("izolasyon: başka hesap (aynı site / başka site) id'yi bilse de 404; adı değiştirirken arada id başkasına geçerse 404 ve başkasının satırı dönmez", async () => {
  const { db, R2, call, put, yukle } = setup();
  const { id, anahtar } = await yukle(PNG(64), { ad: "A logosu" });
  for (const token of [tok("M"), tok("B")]) {
    const origin = token === tok("B") ? "https://brandcorner.co" : APP;
    for (const [m, p, body] of [["GET", `/app/varlik/${id}`], ["GET", `/app/varlik/${id}/kucuk`], ["GET", `/app/varlik/${id}/imza`],
      ["POST", `/app/varlik/${id}`, { ad: "x" }], ["POST", `/app/varlik/${id}/sil`, {}]]) {
      const r = await call(m, p, { token, body, origin });
      assert.equal(r.status, 404, `${token[0]} ${m} ${p}`);
    }
    // PUT app kökünden: M 404, B'nin oturumu bu sitede geçersiz (401)
    assert.equal((await put(id, PNG(64), { token })).status, token === tok("B") ? 401 : 404);
  }
  assert.equal(R2.store.get(anahtar).sk, await hesapAnahtar({ VARLIK_ANAHTAR: ANA }, 1, SMC));
  assert.equal(db.prepare("SELECT ad FROM marka_varlik WHERE id = ?").get(id).ad, "A logosu");
  // guncelle yarışı: sahiplik denetiminden sonra satır silinip aynı id M'ye geçerse A 404 alır, M'nin adı/etiketi sızmaz
  const s = setup();
  const { id: x } = await s.yukle(PNG(64), { ad: "A dosyası" });
  const p0 = s.env.DB.prepare;
  s.env.DB.prepare = sql => {
    if (/^\s*UPDATE marka_varlik SET ad = COALESCE/.test(sql)) {
      s.env.DB.prepare = p0;
      s.db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(x);
      s.db.prepare("INSERT INTO marka_varlik (id, user_id, site, tur, mime, boyut, anahtar, ad, etiket, durum) VALUES (?, 2, ?, 'gorsel', 'image/png', 10, 'v/2/m', 'M gizli', 'm-etiket', 'hazir')").run(x, SMC);
    }
    return p0(sql);
  };
  const g = await s.call("POST", `/app/varlik/${x}`, { body: { ad: "yeni" } });
  assert.deepEqual([g.status, g.body.error], [404, "not_found"]);
  assert.ok(!JSON.stringify(g.body).includes("M gizli"));
  assert.equal(s.db.prepare("SELECT ad FROM marka_varlik WHERE id = ?").get(x).ad, "M gizli", "M'nin satırı değişmedi");
});

// S fazı: Kütüphane herkese görünür, plan kapısı Pro/Enterprise (+ yönetim + bayrakta adı geçen uid). demo/basic → 403 plan_required.
test("S fazı plan kapısı: bayrak \"1\" iken basic/demo 403 plan_required {plan:'pro'}; pro/enterprise/yönetim 200; bayrak \"\" yönetim dışı 404", async () => {
  const durum = async (plan, { bayrak = "1", admin = false, yol = "/app/varlik" } = {}) => {
    const db = freshDb();
    db.prepare("UPDATE users SET plan = ? WHERE id = 1").run(plan);
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const { call } = setup({ db, bayrak });
    const r = await call("GET", yol);
    return [r.status, r.body.error, r.body.plan];
  };
  const kilit = [403, "plan_required", "pro"];
  assert.deepEqual(await durum("basic"), kilit);
  assert.deepEqual(await durum("demo"), kilit);
  assert.deepEqual(await durum("basic", { yol: "/app/marka-kit" }), kilit);
  assert.deepEqual(await durum("basic", { yol: "/app/varlik/1" }), kilit);
  assert.equal((await durum("pro"))[0], 200);
  assert.equal((await durum("enterprise"))[0], 200);
  assert.equal((await durum("basic", { admin: true }))[0], 200);
  assert.equal((await durum("basic", { bayrak: "1,7" }))[0], 200, "bayrakta adı geçen uid planından bağımsız açık");
  assert.deepEqual(await durum("pro", { bayrak: "" }), [404, "not_found", undefined]);
  assert.deepEqual(await durum("basic", { bayrak: "" }), [404, "not_found", undefined]);
  assert.equal((await durum("basic", { bayrak: "", admin: true }))[0], 200);
  // kilitli planda POST de 403 ve satır yazılmaz
  const db = freshDb(); db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  const { call } = setup({ db });
  const p = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 4 } });
  assert.equal(p.status, 403); assert.equal(p.body.error, "plan_required");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM marka_varlik").get().n, 0);
});

test("S fazı /gen/quota: kutuphane = kullanılabilir mi; bayrak açık + plan uygun değilse kutuphane_kilit:true; aksi halde alan yok", async () => {
  const q = async (bayrak, plan, admin = false) => {
    const db = freshDb();
    db.prepare("UPDATE users SET plan = ? WHERE id = 1").run(plan);
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: SALT, TURNSTILE_SECRET: "t", AIVIDEO_F18: F18(bayrak) };
    const body = JSON.stringify({ anon: "11111111-2222-4333-8444-555555555555" });
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(body.length), authorization: `Bearer ${tok("A")}` }, body });
    const res = await generate(req, new URL(req.url), env, APP, { waitUntil() {} }, { fetch: async () => { throw new Error("ağ"); } });
    const j = await res.json();
    return [res.status, j.kutuphane, j.kutuphane_kilit];
  };
  assert.deepEqual(await q("1", "basic"), [200, false, true]);
  assert.deepEqual(await q("1", "demo"), [200, false, true]);
  assert.deepEqual(await q("1", "pro"), [200, true, undefined]);
  assert.deepEqual(await q("1", "enterprise"), [200, true, undefined]);
  assert.deepEqual(await q("1", "basic", true), [200, true, undefined]);
  assert.deepEqual(await q("", "basic"), [200, false, undefined]);
  assert.deepEqual(await q("", "pro"), [200, false, undefined]);
});

test("S fazı dolaylı kullanım: kutuphaneAcik (satır veya uid) basic/demo planda kapalı, pro/enterprise açık", async () => {
  for (const [plan, beklenen] of [["basic", false], ["demo", false], ["pro", true], ["enterprise", true]]) {
    const db = freshDb();
    db.prepare("UPDATE users SET plan = ? WHERE id = 1").run(plan);
    const { env } = setup({ db });
    const kim = db.prepare("SELECT * FROM users WHERE id = 1").get();
    assert.equal(await V.kutuphaneAcik(env, kim), beklenen, `kutuphaneAcik ${plan} (satır)`);
    assert.equal(await V.kutuphaneAcik(env, 1), beklenen, `kutuphaneAcik ${plan} (uid)`);
  }
});

// E6c-ek-3: süresiz (MediaRecorder WebM, sure NULL) video kaydına Editör'ün okuduğu süre geriye dönük yazılır (POST /app/varlik/:id {sure})
test("süre onarımı: yalnız sahibin video satırı, yalnız sure NULL iken; 0,1..36000 sn, 0,1 sn'ye yuvarlanır; var olan süre ezilmez", async () => {
  const { db, call } = setup();
  const p = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64, ad: "kayit.webm" } });
  assert.equal(p.status, 200);
  const id = p.body.id, sureDb = () => db.prepare("SELECT sure FROM marka_varlik WHERE id = ?").get(id).sure;
  assert.equal(sureDb(), null, "yüklemede süre yok");
  // aralık ve tür: geçersiz değer 400 {field:"sure"}, satıra dokunulmaz
  for (const sure of [0, 0.09, -1, 36000.01, Infinity, NaN, "12", true, [5], { s: 5 }]) {
    const r = await call("POST", `/app/varlik/${id}`, { body: { sure } });
    // JSON'da Infinity/NaN null olur → yalnız sure:null gövdesi: alan yok sayılır, başka alan da yok → 400 field ad
    const alan = JSON.parse(JSON.stringify({ sure })).sure === null ? "ad" : "sure";
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", alan], String(sure));
  }
  assert.equal(sureDb(), null);
  // başka kullanıcı (M) ve başka site (B) 404/401: IDOR yok, satır değişmez
  assert.equal((await call("POST", `/app/varlik/${id}`, { token: tok("M"), body: { sure: 9 } })).status, 404);
  assert.equal((await call("POST", `/app/varlik/${id}`, { token: tok("B"), body: { sure: 9 } })).status, 401);
  assert.equal(sureDb(), null);
  // geçerli: 0,1 sn'ye yuvarlanır, yanıt satırı taşır
  const ok = await call("POST", `/app/varlik/${id}`, { body: { sure: 12.345 } });
  assert.deepEqual([ok.status, ok.body.varlik.id, ok.body.varlik.sure, ok.body.varlik.ad], [200, id, 12.3, "kayit.webm"]);
  assert.equal(sureDb(), 12.3);
  // ezmez: ikinci istek 200 ama süre aynı kalır (yanıtta eski değer)
  const iki = await call("POST", `/app/varlik/${id}`, { body: { sure: 40 } });
  assert.deepEqual([iki.status, iki.body.varlik.sure], [200, 12.3]);
  assert.equal(sureDb(), 12.3);
  // yüklemede süresi olan video da ezilmez; ad ile birlikte gelirse ad yazılır, süre kalır
  const q = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/mp4", boyut: 64, sure: 5 } });
  const r2 = await call("POST", `/app/varlik/${q.body.id}`, { body: { sure: 7.5, ad: "mp4 adı" } });
  assert.deepEqual([r2.status, r2.body.varlik.sure, r2.body.varlik.ad], [200, 5, "mp4 adı"]);
  // sınırlar dahil: 0,1 ve 36000; 0,14 → 0,1; 35999,96 → 36000
  for (const [gir, cik] of [[0.1, 0.1], [36000, 36000], [0.14, 0.1], [35999.96, 36000]]) {
    const v = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64 } });
    const r = await call("POST", `/app/varlik/${v.body.id}`, { body: { sure: gir } });
    assert.deepEqual([r.status, r.body.varlik.sure], [200, cik], String(gir));
  }
  // video dışı tür: 400 {field:"sure"}, ad da yazılmaz (tek istek bütün)
  const g = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64, ad: "görsel" } });
  const rg = await call("POST", `/app/varlik/${g.body.id}`, { body: { sure: 3, ad: "değişmesin" } });
  assert.deepEqual(rg.body, { ok: false, error: "bad_input", field: "sure" });
  assert.deepEqual({ ...db.prepare("SELECT ad, sure FROM marka_varlik WHERE id = ?").get(g.body.id) }, { ad: "görsel", sure: null });
  // çöpteki satır 404 (ktux2: yarım satır çöpe gitmez, kalıcı silinir → çöpe düşsün diye hazır işaretlenir)
  const c = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64 } });
  db.prepare("UPDATE marka_varlik SET durum = 'hazir' WHERE id = ?").run(c.body.id);
  assert.equal((await call("POST", `/app/varlik/${c.body.id}/sil`, { body: {} })).status, 200);
  assert.equal((await call("POST", `/app/varlik/${c.body.id}`, { body: { sure: 4 } })).status, 404);
  assert.equal(db.prepare("SELECT sure FROM marka_varlik WHERE id = ?").get(c.body.id).sure, null);
  // sure:null tek başına alan sayılmaz (eski gövde kuralı: ad/etiket yoksa field ad)
  assert.deepEqual((await call("POST", `/app/varlik/${id}`, { body: { sure: null } })).body, { ok: false, error: "bad_input", field: "ad" });
});

test("süre onarımı yarışı: sahiplik denetiminden sonra satır başkasına geçse de onun süresi yazılmaz; arada süre yazılırsa ezilmez", async () => {
  const s = setup();
  const v = await s.call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64 } });
  const x = v.body.id, p0 = s.env.DB.prepare;
  // 1) arada başka sekme süreyi yazdı: koşullu UPDATE ezmez
  s.env.DB.prepare = sql => {
    if (/^\s*UPDATE marka_varlik SET ad = COALESCE/.test(sql)) { s.env.DB.prepare = p0; s.db.prepare("UPDATE marka_varlik SET sure = 8.8 WHERE id = ?").run(x); }
    return p0(sql);
  };
  const r = await s.call("POST", `/app/varlik/${x}`, { body: { sure: 3 } });
  assert.deepEqual([r.status, r.body.varlik.sure], [200, 8.8]);
  // 2) arada satır silinip aynı id M'nin süresiz videosuna geçti: A 404, M'nin satırı değişmez
  const v2 = await s.call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64 } });
  const y = v2.body.id;
  s.env.DB.prepare = sql => {
    if (/^\s*UPDATE marka_varlik SET ad = COALESCE/.test(sql)) {
      s.env.DB.prepare = p0;
      s.db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(y);
      s.db.prepare("INSERT INTO marka_varlik (id, user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, 2, ?, 'video', 'video/webm', 10, 'v/2/m', 'hazir')").run(y, SMC);
    }
    return p0(sql);
  };
  const r2 = await s.call("POST", `/app/varlik/${y}`, { body: { sure: 3 } });
  assert.deepEqual([r2.status, r2.body.error], [404, "not_found"]);
  assert.equal(s.db.prepare("SELECT sure FROM marka_varlik WHERE id = ?").get(y).sure, null, "M'nin satırı değişmedi");  // 3) sahiplik denetiminden sonra satır çöpe atıldı: UPDATE çöpteki satıra yazmaz (silindi_at IS NULL), yanıt 404
  const v3 = await s.call("POST", "/app/varlik", { body: { tur: "video", mime: "video/webm", boyut: 64 } });
  const z = v3.body.id;
  s.env.DB.prepare = sql => {
    if (/^\s*UPDATE marka_varlik SET ad = COALESCE/.test(sql)) { s.env.DB.prepare = p0; s.db.prepare("UPDATE marka_varlik SET silindi_at = '2026-12-22 10:00:00' WHERE id = ?").run(z); }
    return p0(sql);
  };
  const r3 = await s.call("POST", `/app/varlik/${z}`, { body: { sure: 6, ad: "çöpte" } });
  assert.deepEqual([r3.status, r3.body.error], [404, "not_found"]);
  assert.deepEqual({ ...s.db.prepare("SELECT ad, sure FROM marka_varlik WHERE id = ?").get(z) }, { ad: "", sure: null }, "çöpteki satır değişmedi");
});

// E6c-ek-4: oluşturma ve onarım süre denetimi tek yardımcıda (sureDogrula); oluşturmanın eski kabul aralığı daraltılmadı
test("sureDogrula: ortak kural (sonlu sayı ≤ 36000) + kip farkı (oluştur (0,36000] yuvarlamasız, null/\"\" → null; onar 0,1..36000, 0,1 sn yuvarlama)", () => {
  const { sureDogrula, SURE_SINIR } = V;
  assert.deepEqual({ ...SURE_SINIR }, { min: 0.1, max: 36000 });
  const red = (v, kip) => assert.throws(() => sureDogrula(v, kip), e => e.status === 400 && e.code === "bad_input" && e.extra?.field === "sure", `${kip} ${String(v)}`);
  // ortak ret: tür, sonsuz, üst sınır, sıfır/negatif
  for (const kip of ["olustur", "onar"]) for (const v of [0, -1, 36000.01, Infinity, -Infinity, NaN, "12", true, [5], { s: 5 }]) red(v, kip);
  // oluşturma (varsayılan kip): eski olcu(…, SURE_MAX, false) davranışı aynen
  assert.equal(sureDogrula(null), null);
  assert.equal(sureDogrula(undefined), null);
  assert.equal(sureDogrula(""), null);
  for (const v of [0.05, 0.09, 0.1, 12.345, 36000]) assert.equal(sureDogrula(v), v, `oluştur ${v} yuvarlanmaz`);
  // onarım: daha dar alt sınır + yuvarlama; null/"" çağıranda ayıklanır, buraya gelirse 400
  for (const v of [0.05, 0.09, null, ""]) red(v, "onar");
  for (const [gir, cik] of [[0.1, 0.1], [0.14, 0.1], [12.345, 12.3], [35999.96, 36000], [36000, 36000]]) assert.equal(sureDogrula(gir, "onar"), cik, `onar ${gir}`);
  // iki uç da aynı yardımcıyı kullanır (kaynak denetimi: eski olcu("sure") ve sureOnar kalmadı)
  const src = read("./varlik.js");
  assert.ok(src.includes('sure = sureDogrula(b.sure, "olustur")'));
  assert.ok(src.includes('sureDogrula(b.sure, "onar")'));
  assert.equal(/olcu\(b\.sure|sureOnar\b/.test(src), false);
});

test("POST /app/varlik süre: eski kabul aralığı korunur ((0,36000], yuvarlama yok, \"\"/null → NULL, video dışı türde de kabul)", async () => {
  const { db, call } = setup();
  const sureDb = id => db.prepare("SELECT sure FROM marka_varlik WHERE id = ?").get(id).sure;
  for (const [gir, cik] of [[0.05, 0.05], [12.345, 12.345], [36000, 36000], ["", null], [null, null]]) {
    const r = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/mp4", boyut: 64, sure: gir } });
    assert.equal(r.status, 200, String(gir));
    assert.equal(sureDb(r.body.id), cik, String(gir));
  }
  const g = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64, sure: 3 } });
  assert.equal(g.status, 200, "oluşturmada tür sınırı yok (eski davranış)");
  for (const sure of [0, -1, 36000.01, "12", true]) {
    const r = await call("POST", "/app/varlik", { body: { tur: "video", mime: "video/mp4", boyut: 64, sure } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "sure"], String(sure));
  }
});
