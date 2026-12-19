// node --test src/aivideo-tts-model.test.mjs — F18-9 (19.12) ElevenLabs model seçimi: llm_ayar tts_model / tts_model_viral beyaz listesi
// (eleven_multilingual_v2 varsayılan, eleven_v3 isteğe bağlı), v3 hata/boş ses → v2 yedek + log, x-ses-model başlığı, istemci ses
// önbelleği anahtarında model, yönetim "Ses modeli A/B" ucu (POST /app/admin/tts-ab: yalnız yönetim, ≤ 300 karakter, günde 5).
// Gerçek ağ yok: ElevenLabs fetch'i sahte; D1 yerine node:sqlite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks, createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { generate, TTS_MODELLER, TTS_MOD_AYAR, TTS_MODEL_DEFAULT, TTS_AB_MAX, TTS_AB_GUN, ttsModelSec, ttsYedekli, TTS_V3_TIMEOUT, TTS_TOPLAM, TTS_YEDEK_MIN, ttsUcretOlasi } = await import("./generate.js");
const { platform } = await import("./platform.js");
const { APP_ROUTES } = await import("./sites.js");
const SV = createRequire(import.meta.url)(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-seslendir.js", import.meta.url).pathname);

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const V2 = "eleven_multilingual_v2", V3 = "eleven_v3";
const EL = "https://api.elevenlabs.io/v1/text-to-speech/";
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0xff, 0xfb]);

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try { const out = list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} })); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

// smc: yönetici 1 (A), üye 2 (M, pro plan, seslendirme hakkı); brandcorner.co yönetici 3 (B)
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const n of ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"]) db.exec(read(`../migrations/${n}.sql`));
  db.exec(read("../migrations/0036_llm_usage.sql"));
  const u = (site, email, t, plan) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, 'Ad', 'brand', 'x')").run(site, email).lastInsertRowid);
    if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  u(SMC, "yonetici@ornek.test", tok("A"), "pro");
  u(SMC, "uye@ornek.test", tok("M"), "pro");
  u("brandcorner.co", "bc@ornek.test", tok("B"), null);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (3, 'admin')").run();
  return db;
}
const ayarYaz = (db, k, v) => db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, 0) ON CONFLICT (anahtar) DO UPDATE SET deger = excluded.deger").run(k, v);

// ElevenLabs sahtesi: model → yanıt; çağrılar (model sırası) kaydedilir
function elSahte(yanit = () => ({ status: 200, body: MP3 })) {
  const calls = [];
  const f = async function (url, init) {
    if (!String(url).startsWith(EL)) throw new Error("beklenmeyen fetch " + url);
    const json = JSON.parse(init.body);
    calls.push({ url: String(url), json, model: json.model_id });
    const r = await yanit(json.model_id, calls.length);
    if (r instanceof Error) throw r;
    return new Response(r.body, { status: r.status, headers: { "content-type": r.status === 200 ? "audio/mpeg" : "application/json" } });
  };
  return { f, calls };
}
// console.log yakalayıcı
async function loglu(fn) {
  const eski = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  try { return { r: await fn(), satir }; } finally { console.log = eski; }
}

/* ---------- beyaz liste ve seçim ---------- */

test("TTS_MODELLER yalnız v2 + v3; varsayılan v2 (F18-9 varsayılanı değiştirmez)", () => {
  assert.deepEqual([...TTS_MODELLER], [V2, V3]);
  assert.ok(Object.isFrozen(TTS_MODELLER));
  assert.equal(TTS_MODEL_DEFAULT, V2);
  assert.deepEqual(TTS_MOD_AYAR, { viral: "tts_model_viral" });
  // uç SMC_EXTRA'da (genel APP_ROUTES listesinde değil: yalnız app.socialmediacorner.co)
  assert.ok(!APP_ROUTES.includes("POST /app/admin/tts-ab"));
});

test("ttsModelSec: ayar yok → v2; tts_model=eleven_v3 → v3; listede olmayan değer → v2", async () => {
  const db = freshDb(), D = d1(db), env = {};
  assert.equal(await ttsModelSec(env, D), V2);
  ayarYaz(db, "tts_model", V3);
  assert.equal(await ttsModelSec(env, D), V3);
  for (const kotu of ["eleven_v4", "eleven_turbo_v2_5", "", "ELEVEN_V3", " eleven_v3"]) {
    ayarYaz(db, "tts_model", kotu);
    assert.equal(await ttsModelSec(env, D), V2, kotu);
  }
});

test("ttsModelSec: viral mod tts_model_viral'i önce okur; başka mod / geçersiz viral → genel ayar", async () => {
  const db = freshDb(), D = d1(db), env = {};
  ayarYaz(db, "tts_model", V2);
  ayarYaz(db, "tts_model_viral", V3);
  assert.equal(await ttsModelSec(env, D, "viral"), V3);
  assert.equal(await ttsModelSec(env, D, "kurumsal"), V2);
  assert.equal(await ttsModelSec(env, D, "__proto__"), V2);
  assert.equal(await ttsModelSec(env, D), V2);
  ayarYaz(db, "tts_model_viral", "bozuk");
  ayarYaz(db, "tts_model", V3);
  assert.equal(await ttsModelSec(env, D, "viral"), V3);
});

test("ttsModelSec: tablo yok sessizce v2; başka DB hatası loglanır ve v2", async () => {
  const db = new DatabaseSync(":memory:");
  const { r, satir } = await loglu(() => ttsModelSec({}, d1(db)));
  assert.equal(r, V2);
  assert.equal(satir.length, 0);
  const patlak = { prepare: () => { throw new Error("D1_ERROR: zaman aşımı"); } };
  const b = await loglu(() => ttsModelSec({}, patlak));
  assert.equal(b.r, V2);
  assert.ok(b.satir.some(s => s.startsWith("tts model")));
});

/* ---------- yedek (fallback) ---------- */

test("ttsYedekli: v3 başarılı → model v3, tek çağrı, yedek yok", async () => {
  const cagri = [];
  const { r, satir } = await loglu(() => ttsYedekli(V3, async m => { cagri.push(m); return { ok: true, audio: MP3.buffer }; }));
  assert.deepEqual(cagri, [V3]);
  assert.equal(r.model, V3);
  assert.equal(r.yedek, undefined);
  assert.equal(satir.length, 0);
});

test("ttsYedekli: v3 HTTP hatası / istisna / boş ses → v2 ile bir kez yeniden + log", async () => {
  for (const hata of [{ ok: false, status: 400, code: "unsupported_model" }, { ok: false, status: 500, code: "" }, { ok: false, hata: "TimeoutError" }, { ok: false, hata: "bos" }]) {
    const cagri = [];
    const { r, satir } = await loglu(() => ttsYedekli(V3, async m => { cagri.push(m); return m === V3 ? hata : { ok: true, audio: MP3.buffer }; }));
    assert.deepEqual(cagri, [V3, V2], JSON.stringify(hata));
    assert.equal(r.ok, true);
    assert.equal(r.model, V2);
    assert.equal(r.yedek, true);
    assert.ok(satir.some(s => s.startsWith("tts yedek") && s.includes(V3) && s.includes(V2)), satir.join("|"));
  }
});

test("ttsYedekli: voice_not_found yedeklenmez; v2 hatası yeniden denenmez; yedek de düşerse hata v2 olarak döner", async () => {
  let cagri = [];
  let x = await ttsYedekli(V3, async m => { cagri.push(m); return { ok: false, status: 404, code: "voice_not_found" }; });
  assert.deepEqual(cagri, [V3]);
  assert.equal(x.model, V3);
  assert.equal(x.code, "voice_not_found");
  cagri = [];
  x = await ttsYedekli(V2, async m => { cagri.push(m); return { ok: false, status: 500, code: "" }; });
  assert.deepEqual(cagri, [V2]);
  assert.equal(x.yedek, undefined);
  cagri = [];
  x = (await loglu(() => ttsYedekli(V3, async m => { cagri.push(m); return { ok: false, status: 503, code: "" }; }))).r;
  assert.deepEqual(cagri, [V3, V2]);
  assert.equal(x.ok, false);
  assert.equal(x.model, V2);
  assert.equal(x.yedek, true);
});

/* ---------- /gen/tts uçtan uca ---------- */

function genKur(yanit) {
  const db = freshDb(), el = elSahte(yanit);
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "salt", TURNSTILE_SECRET: "t", ELEVENLABS_API_KEY: "el-test-key" };
  const tts = async (body = { metin: "Merhaba dünya", ses: "tr-TR-Kadin", yeni: true }) => {
    const b = JSON.stringify(body);
    const req = new Request("https://forms.test/gen/tts", { method: "POST", headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(b)), authorization: `Bearer ${tok("M")}`, "cf-connecting-ip": "203.0.113.7" }, body: b });
    const res = await generate(req, new URL(req.url), env, APP, { waitUntil() {} }, { fetch: el.f });
    const buf = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, bytes: buf };
  };
  return { db, el, tts };
}

test("/gen/tts: ayar yok → v2, x-ses-model başlığı YOK (v2 yanıtı eskisiyle aynı)", async () => {
  const s = genKur();
  const r = await s.tts();
  assert.equal(r.status, 200);
  assert.deepEqual(s.el.calls.map(c => c.model), [V2]);
  assert.equal(r.headers.get("x-ses-model"), null);
  assert.ok(!/x-ses-model/i.test(r.headers.get("access-control-expose-headers") || ""));
});

test("/gen/tts: tts_model=eleven_v3 → v3 çağrılır, x-ses-model: eleven_v3 başlığı açığa çıkarılır", async () => {
  const s = genKur();
  ayarYaz(s.db, "tts_model", V3);
  const r = await s.tts();
  assert.equal(r.status, 200);
  assert.deepEqual(s.el.calls.map(c => c.model), [V3]);
  assert.equal(r.headers.get("x-ses-model"), V3);
  assert.match(r.headers.get("access-control-expose-headers") || "", /x-ses-model/i);
  assert.deepEqual([...r.bytes], [...MP3]);
});

test("/gen/tts: v3 hata verirse v2'ye düşer, ses döner, başlık yok, log 'tts yedek'", async () => {
  const s = genKur(m => (m === V3 ? { status: 422, body: JSON.stringify({ detail: { code: "model_not_supported" } }) } : { status: 200, body: MP3 }));
  ayarYaz(s.db, "tts_model", V3);
  const { r, satir } = await loglu(() => s.tts());
  assert.equal(r.status, 200);
  assert.deepEqual(s.el.calls.map(c => c.model), [V3, V2]);
  assert.equal(r.headers.get("x-ses-model"), null);
  assert.ok(satir.some(x => x.startsWith("tts yedek")));
});

test("/gen/tts: viral mod tts_model_viral ile v3, diğer modlar genel v2", async () => {
  const s = genKur();
  ayarYaz(s.db, "tts_model_viral", V3);
  await s.tts({ metin: "Bir", ses: "tr-TR-Kadin", yeni: true, mod: "viral" });
  await s.tts({ metin: "İki", ses: "tr-TR-Kadin", yeni: true, mod: "kurumsal" });
  assert.deepEqual(s.el.calls.map(c => c.model), [V3, V2]);
});

/* ---------- istemci önbellek anahtarı ---------- */

test("istemci: önbellek anahtarı modelsiz (ses + metin, F18-9 öncesiyle aynı); geçersiz/boş model → v2", () => {
  assert.equal(SV.kAnahtar("tr-TR-Kadin", " Merhaba "), SV.kAnahtar("tr-TR-Kadin", "Merhaba"));
  assert.equal(SV.kAnahtar("tr-TR-Kadin", "Merhaba"), "tr-TR-Kadin\u0001Merhaba");
  assert.notEqual(SV.kAnahtar("a", "m"), SV.kAnahtar("b", "m"));
  for (const k of ["", null, 3, "bozuk", "eleven_<x>", "ELEVEN_V3"]) assert.equal(SV.modelAl(k), V2, String(k));
  assert.equal(SV.modelAl(V3), V3);
});

test("istemci: karışık modelli toplu iş (1. sahne v3, 2. sahne v2 yedeği) — iki klip de bulunur, bekleyen yok", () => {
  const d = SV.klipDeposu(120), ses = "tr-TR-Kadin";
  const hazir = [{ i: 0, metin: "Bir", buffer: { duration: 1.5 }, model: V3 }, { i: 1, metin: "İki", buffer: { duration: 2 }, model: V2 }];
  hazir.forEach(x => d.koy(ses, x.metin, x.buffer, x.model));
  assert.equal(d.al(ses, "Bir").duration, 1.5);
  assert.equal(d.al(ses, " İki ").duration, 2);
  assert.ok(d.has(ses, "Bir") && d.has(ses, "İki"), "hiçbir sahne yeniden seslendirilecek görünmez");
  assert.equal(d.model(ses, "Bir"), V3);
  assert.equal(d.model(ses, "İki"), V2);
  assert.equal(d.al("en-US-Anlatici", "Bir"), null, "başka ses ayrı");
  // sonra yalnız 2. sahne v3 ile yeniden gelirse 1. sahne de görünür kalır
  d.koy(ses, "İki", { duration: 2.1 }, V3);
  assert.equal(d.al(ses, "Bir").duration, 1.5);
  assert.equal(d.model(ses, "İki"), V3);
  // imza: hepsi v2 → boş iz (eski imza aynen); v2 dışı sahne → iz
  const v2 = SV.klipDeposu(5);
  v2.koy(ses, "Bir", {}, V2); v2.koy(ses, "İki", {}, "");
  assert.equal(SV.modelIzi(v2, ses, ["Bir", "İki"]), "");
  assert.equal(SV.modelIzi(d, ses, ["Bir", "İki", "", "Yok"]), "0=" + V3 + ",1=" + V3);
});

test("istemci: klip deposu sınırı en eskiyi modeliyle birlikte atar", () => {
  const d = SV.klipDeposu(2);
  d.koy("s", "a", 1, V3); d.koy("s", "b", 2, V2); d.koy("s", "c", 3, V3);
  assert.equal(d.size, 2);
  assert.equal(d.has("s", "a"), false);
  assert.equal(d.model("s", "a"), V2, "atılan klibin modeli de silinir");
  assert.equal(d.al("s", "c"), 3);
});

test("istemci: ttsIste modeli x-ses-model başlığından alır (yoksa v2)", async () => {
  const yanit = model => async () => ({
    ok: true, status: 200,
    headers: { get: k => ({ "content-type": "audio/mpeg", "x-ses-model": model || "" })[k.toLowerCase()] || null },
    arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
  });
  assert.equal((await SV.ttsIste({ api: "https://api.ornek.test", jeton: "j", govde: {}, fetch: yanit(V3) })).model, V3);
  assert.equal((await SV.ttsIste({ api: "https://api.ornek.test", jeton: "j", govde: {}, fetch: yanit("") })).model, V2);
  assert.equal((await SV.ttsIste({ api: "https://api.ornek.test", jeton: "j", govde: {}, fetch: yanit("kotu deger") })).model, V2);
});

/* ---------- yönetim A/B ---------- */

function adminKur(yanit) {
  const db = freshDb(), el = elSahte(yanit);
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: "socialmediacorner.co,brandcorner.co,app.socialmediacorner.co", GEN_SALT: "test-salt", ELEVENLABS_API_KEY: "el-test-key" };
  const call = async (method, path, { token = tok("A"), body = {}, raw, origin = APP, ctype = "application/json" } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1" };
    if (ctype) headers["content-type"] = ctype;
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : raw ?? JSON.stringify(body) });
    const eski = globalThis.fetch;
    globalThis.fetch = (u, o) => el.f(u, o);
    try {
      const res = await platform(req, new URL(req.url), env, origin, async () => {});
      return { status: res.status, body: await res.json() };
    } finally { globalThis.fetch = eski; }
  };
  return { db, env, el, call };
}
const AB = "/app/admin/tts-ab";
const hataOf = r => [r.status, r.body.error];

test("A/B: limit sabitleri 300 karakter / günde 5", () => {
  assert.equal(TTS_AB_MAX, 300);
  assert.equal(TTS_AB_GUN, 5);
});

test("A/B: yalnız SMC yöneticisi; üye/oturumsuz/brandcorner yöneticisi 404, ElevenLabs çağrılmaz", async () => {
  const s = adminKur();
  assert.equal((await s.call("POST", AB, { token: tok("M"), body: { metin: "Merhaba" } })).status, 404);
  assert.equal((await s.call("POST", AB, { token: null, body: { metin: "Merhaba" } })).status, 404);
  assert.equal((await s.call("POST", AB, { token: tok("B"), body: { metin: "Merhaba" }, origin: "https://brandcorner.co" })).status, 404);
  assert.equal(s.el.calls.length, 0);
});

test("A/B: yanlış köken 403, JSON olmayan gövde 415", async () => {
  const s = adminKur();
  assert.equal((await s.call("POST", AB, { body: { metin: "Merhaba" }, origin: "https://socialmediacorner.co" })).status, 403);
  assert.equal((await s.call("POST", AB, { body: { metin: "Merhaba" }, ctype: "text/plain" })).status, 415);
  assert.equal(s.el.calls.length, 0);
});

test("A/B: boş metin 400 metin_bos; 301 karakter 400 metin_uzun (300 kabul); geçersiz ses 400; sayaç yemez", async () => {
  const s = adminKur();
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "   " } })), [400, "metin_bos"]);
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "ş".repeat(301) } })), [400, "metin_uzun"]);
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "Merhaba", ses: "yok-SES" } })), [400, "ses_gecersiz"]);
  assert.equal(s.el.calls.length, 0);
  const r = await s.call("POST", AB, { body: { metin: "ğ".repeat(300) } });
  assert.equal(r.status, 200);
  assert.equal(r.body.kalan, TTS_AB_GUN - 1);
});

test("A/B: aynı metin iki modelle, iki base64 mp3 klip; ses varsayılan ilk Türkçe; yedek kullanılmaz", async () => {
  const s = adminKur();
  const r = await s.call("POST", AB, { body: { metin: "Bugün yeni ürünümüzü tanıtıyoruz." } });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.match(r.body.ses, /^tr-/);
  assert.equal(r.body.dil, "tr");
  assert.deepEqual(r.body.sonuc.map(x => x.model), [V2, V3]);
  for (const x of r.body.sonuc) {
    assert.equal(x.ok, true);
    assert.deepEqual([...Buffer.from(x.b64, "base64")], [...MP3]);
    assert.equal(x.bayt, MP3.byteLength);
    assert.equal(typeof x.ms, "number");
  }
  assert.deepEqual(s.el.calls.map(c => c.model).sort(), [V2, V3].sort());
  assert.ok(s.el.calls.every(c => c.json.text === "Bugün yeni ürünümüzü tanıtıyoruz."));
});

test("A/B: v3 düşerse yedek yok, v3 satırı hata olarak döner; v2 klibi yine gelir", async () => {
  const s = adminKur(m => (m === V3 ? { status: 400, body: JSON.stringify({ detail: { code: "model_not_supported" } }) } : { status: 200, body: MP3 }));
  const { r } = await loglu(() => s.call("POST", AB, { body: { metin: "Merhaba" } }));
  assert.equal(r.status, 200);
  const v3 = r.body.sonuc.find(x => x.model === V3), v2 = r.body.sonuc.find(x => x.model === V2);
  assert.equal(v2.ok, true);
  assert.equal(v3.ok, false);
  assert.equal(v3.status, 400);
  assert.equal(v3.code, "model_not_supported");
  assert.equal(v3.b64, undefined);
  assert.equal(s.el.calls.length, 2);
});

test("A/B: günde 5; 6. istek 429 tts_ab_limit ve ElevenLabs çağrılmaz", async () => {
  const s = adminKur();
  for (let i = 1; i <= TTS_AB_GUN; i++) {
    const r = await s.call("POST", AB, { body: { metin: "Deneme " + i } });
    assert.equal(r.status, 200);
    assert.equal(r.body.kalan, TTS_AB_GUN - i);
  }
  const once = s.el.calls.length;
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "Fazla" } })), [429, "tts_ab_limit"]);
  assert.equal(s.el.calls.length, once);
});

test("A/B: iki model de düşerse hak iade edilir (kalan değişmez)", async () => {
  const s = adminKur(() => ({ status: 500, body: "{}" }));
  const { r } = await loglu(() => s.call("POST", AB, { body: { metin: "Merhaba" } }));
  assert.equal(r.status, 200);
  assert.equal(r.body.kalan, TTS_AB_GUN);
  assert.ok(r.body.sonuc.every(x => !x.ok));
  const n = s.db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'tb'").get().n;
  assert.equal(Number(n), 0);
});

test("A/B: ELEVENLABS_API_KEY yoksa 503 tts_kapali", async () => {
  const s = adminKur();
  delete s.env.ELEVENLABS_API_KEY;
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "Merhaba" } })), [503, "tts_kapali"]);
});

/* ---------- Maliyet ayarı ---------- */

test("cost-ayar: tts_model / tts_model_viral yalnız beyaz liste; GET tts_modeller + tts_ab döner", async () => {
  const s = adminKur();
  const g = await s.call("GET", "/app/admin/cost?from=2026-12-01&to=2026-12-19");
  assert.equal(g.status, 200);
  assert.deepEqual(g.body.tts_modeller, [V2, V3]);
  assert.equal(g.body.tts_ab.max_metin, 300);
  assert.equal(g.body.tts_ab.gunluk, 5);
  assert.ok(g.body.tts_ab.sesler.length > 0 && g.body.tts_ab.sesler.every(v => v.id && !("vid" in v)));
  assert.deepEqual(hataOf(await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model: "eleven_v4" } })), [400, "tts_model"]);
  assert.deepEqual(hataOf(await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model_viral: 3 } })), [400, "tts_model_viral"]);
  const r = await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model: V3, tts_model_viral: V2 } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.degisen.sort(), ["tts_model", "tts_model_viral"]);
  assert.equal(r.body.ayar.tts_model.deger, V3);
  assert.equal(await ttsModelSec({}, s.env.DB), V3);
  assert.equal(await ttsModelSec({}, s.env.DB, "viral"), V2);
});

/* ---------- inceleme düzeltmeleri: süre bütçesi, tc muhasebesi, ayar sıfırlama ---------- */

const tcToplam = db => Number(db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'tc'").get().n);

test("ttsYedekli süre bütçesi: v3 10 sn ile, v2 yedeği kalan süreyle (≤ 20 sn); toplam ≤ 25 sn < istemci 30 sn", async () => {
  assert.equal(TTS_V3_TIMEOUT, 10000);
  assert.equal(TTS_TOPLAM, 25000);
  assert.equal(TTS_YEDEK_MIN, 5000);
  assert.ok(TTS_TOPLAM < 30000, "istemci ZAMAN_ASIMI 30 sn");
  const SV_SRC = read("../../sites/app.socialmediacorner.co/assets/aivideo-seslendir.js");
  assert.match(SV_SRC, /ZAMAN_ASIMI\s*=\s*30000/);
  // tek v2 çağrısı: eski 20 sn
  let ms = [];
  await ttsYedekli(V2, async (m, t) => { ms.push([m, t]); return { ok: true }; });
  assert.deepEqual(ms, [[V2, 20000]]);
  // v3 4 sn'de düştü → v2 min(20000, 21000) = 20000
  for (const [gecen, bekl] of [[4000, 20000], [10000, 15000], [19000, 6000]]) {
    let saat = 1000; ms = [];
    const r = (await loglu(() => ttsYedekli(V3, async (m, t) => { ms.push([m, t]); if (m === V3) { saat += gecen; return { ok: false, hata: "TimeoutError" }; } return { ok: true }; }, () => saat))).r;
    assert.deepEqual(ms, [[V3, 10000], [V2, bekl]], String(gecen));
    assert.equal(r.yedek, true);
    assert.equal(r.ilkUcretli, true);
  }
  // kalan < 5 sn → yedek denenmez, v3 hatası döner (ilkUcretli bilgisiyle)
  let saat = 0; ms = [];
  const { r, satir } = await loglu(() => ttsYedekli(V3, async (m, t) => { ms.push([m, t]); saat += 20001; return { ok: false, status: 500, code: "" }; }, () => saat));
  assert.deepEqual(ms, [[V3, 10000]]);
  assert.equal(r.ok, false);
  assert.equal(r.model, V3);
  assert.equal(r.yedek, undefined);
  assert.equal(r.ilkUcretli, true);
  assert.ok(satir.some(x => x.startsWith("tts yedek yok")));
});

test("ttsUcretOlasi: başarı / istisna / boş ses / 5xx ücretli sayılır; 4xx sayılmaz", () => {
  for (const x of [{ ok: true }, { ok: false, hata: "TimeoutError" }, { ok: false, hata: "bos" }, { ok: false, status: 500 }, { ok: false, status: 503 }]) assert.equal(ttsUcretOlasi(x), true, JSON.stringify(x));
  for (const x of [{ ok: false, status: 400 }, { ok: false, status: 422 }, { ok: false, status: 429 }, null, undefined]) assert.equal(ttsUcretOlasi(x), false, JSON.stringify(x));
});

test("/gen/tts: v3 5xx'te düşüp v2 yedeği çalışırsa aylık tc iki çağrıyı sayar; v3 4xx'te yalnız bir kez", async () => {
  const n = Array.from("Merhaba dünya").length;
  const s5 = genKur(m => (m === V3 ? { status: 500, body: "{}" } : { status: 200, body: MP3 }));
  ayarYaz(s5.db, "tts_model", V3);
  assert.equal((await loglu(() => s5.tts())).r.status, 200);
  assert.equal(tcToplam(s5.db), 2 * n);
  const s4 = genKur(m => (m === V3 ? { status: 422, body: "{}" } : { status: 200, body: MP3 }));
  ayarYaz(s4.db, "tts_model", V3);
  assert.equal((await loglu(() => s4.tts())).r.status, 200);
  assert.equal(tcToplam(s4.db), n);
  // yalnız v2 (ayar yok): tc = n
  const s2 = genKur();
  await s2.tts();
  assert.equal(tcToplam(s2.db), n);
});

test("A/B: aylık tc iki model için 2n ayırır; 4xx model iade edilir; 5xx ücretli kalır", async () => {
  const metin = "Merhaba", n = Array.from(metin).length;
  const ok = adminKur();
  assert.equal((await ok.call("POST", AB, { body: { metin } })).status, 200);
  assert.equal(tcToplam(ok.db), 2 * n);
  const d4 = adminKur(m => (m === V3 ? { status: 400, body: "{}" } : { status: 200, body: MP3 }));
  await loglu(() => d4.call("POST", AB, { body: { metin } }));
  assert.equal(tcToplam(d4.db), n);
  const d5 = adminKur(() => ({ status: 500, body: "{}" }));
  await loglu(() => d5.call("POST", AB, { body: { metin } }));
  assert.equal(tcToplam(d5.db), 2 * n, "5xx ücretlenmiş olabilir: iade yok");
  const d44 = adminKur(() => ({ status: 401, body: "{}" }));
  const r = (await loglu(() => d44.call("POST", AB, { body: { metin } }))).r;
  assert.equal(tcToplam(d44.db), 0);
  assert.equal(r.body.kalan, TTS_AB_GUN, "hiçbiri ses vermedi: günlük deneme de iade");
});

test("A/B: aylık seslendirme karakter bütçesi doluysa 429 tts_ab_kredi; ElevenLabs çağrılmaz, günlük deneme yenmez", async () => {
  const s = adminKur();
  s.env.GEN_TTS_CHARS_PER_MONTH = "10";
  const r = await s.call("POST", AB, { body: { metin: "Beş k" } });
  assert.equal(r.status, 200);
  assert.equal(tcToplam(s.db), 10);
  const once = s.el.calls.length;
  assert.deepEqual(hataOf(await s.call("POST", AB, { body: { metin: "A" } })), [429, "tts_ab_kredi"]);
  assert.equal(s.el.calls.length, once);
  assert.equal(tcToplam(s.db), 10);
  assert.equal(Number(s.db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'tb'").get().n), 1, "günlük deneme geri alındı");
  const A = read("../../sites/app.socialmediacorner.co/assets/smc-admin.js");
  assert.match(A, /tts_ab_kredi:'/);
});

test("cost-ayar: tts_model / tts_model_viral \"\" veya null → satır silinir (varsayılana dönüş), log yeni = null; satır yoksa değişiklik yok", async () => {
  const s = adminKur();
  await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model: V3, tts_model_viral: V3 } });
  assert.equal(await ttsModelSec({}, s.env.DB), V3);
  const r = await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model: "", tts_model_viral: null } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.degisen.sort(), ["tts_model", "tts_model_viral"]);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM llm_ayar WHERE anahtar IN ('tts_model','tts_model_viral')").get().n, 0);
  assert.equal(await ttsModelSec({}, s.env.DB), V2);
  assert.equal(await ttsModelSec({}, s.env.DB, "viral"), V2);
  const log = s.db.prepare("SELECT alan, eski, yeni FROM llm_ayar_log WHERE yeni IS NULL ORDER BY alan").all().map(x => ({ ...x }));
  assert.deepEqual(log, [{ alan: "tts_model", eski: V3, yeni: null }, { alan: "tts_model_viral", eski: V3, yeni: null }]);
  const t = await s.call("POST", "/app/admin/cost-ayar", { body: { tts_model: "" } });
  assert.equal(t.status, 200);
  assert.deepEqual(t.body.degisen, []);
  // silinemeyen anahtarlarda "" yine geçersiz
  assert.equal((await s.call("POST", "/app/admin/cost-ayar", { body: { aivideo_model: "" } })).status, 400);
  // istemci: seçim boşa çekilince "" gönderilir
  const A = read("../../sites/app.socialmediacorner.co/assets/smc-admin.js");
  assert.ok(A.includes("$$('.ad-m-tts').forEach(function(x){var v=x.value;if(v!==(x.getAttribute('data-ilk')||''))g["));
});
