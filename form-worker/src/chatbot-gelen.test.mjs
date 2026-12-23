// node --test src/chatbot-gelen.test.mjs — chatbot "Gelen" kutusu (0034): panelden insan cevabı (/gen/bot/:id/konusma/:kid/cevap),
// konuşma durumu (/durum), "Cevap bekleyen" filtresi, widget yoklaması (/bot/w/:key/yeni), IG 24 saat penceresi, göç 0034.
// D1 yerine node:sqlite; ağ yok (IG Send API için sahte io.fetch).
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

const { chatbot, _wYeniSifirla, igPencere, INSAN_METIN_MAX } = await import("./chatbot.js");
const ig = await import("./chatbot-ig.js");
const { encrypt } = await import("./oauth.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0018_plans"].map(n => read(`../migrations/${n}.sql`));
const BOT = read("../migrations/0022_chatbot.sql");
const GELEN = read("../migrations/0034_chatbot_gelen.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    _b: () => {
      const results = db.prepare(sql).all(...args).map(r => ({ ...r }));
      const c = Number(db.prepare("SELECT changes() AS c").get().c);
      return { success: true, results, meta: { changes: c } };
    },
  });
  const batch = async ss => {
    db.exec("BEGIN");
    try { const out = []; for (const s of ss) out.push(s._b()); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co", SITE = "https://ornek.com";
const NOW = Date.UTC(2026, 11, 11, 9, 0, 0);
const sqlT = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const IGID = "17841400000000001", IGSID = "990011223344", ERISIM = "IGAA-erisim-tokeni";

// on0034: 0034 öncesi şema (bot tabloları yalnız 0022'den)
function freshDb({ on0034 = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (on0034) db.exec("DROP TABLE IF EXISTS bot_leads; DROP TABLE IF EXISTS bot_messages; DROP TABLE IF EXISTS bot_conversations; DROP TABLE IF EXISTS chatbots;");
  db.exec(BOT);
  return db;
}
function kullanici(db, email, plan, ch) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok(ch)), id);
  return id;
}
const ENV = { ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000", OAUTH_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64url") };

function setup({ on0034 = false } = {}) {
  _wYeniSifirla();
  const db = freshDb({ on0034 });
  const A = kullanici(db, "a@x.co", "basic", "A");
  const B = kullanici(db, "b@x.co", "basic", "B");
  const env = { DB: d1(db), ...ENV };
  const s = { db, env, A, B, now: NOW, gonderim: [], igYanit: () => new Response(JSON.stringify({ message_id: "m.1" }), { status: 200 }) };
  s.fetch = async (url, init) => {
    if (url.startsWith(`${ig.IG_API}/`) && url.endsWith("/messages")) {
      s.gonderim.push({ url, headers: init.headers, govde: JSON.parse(init.body) });
      return s.igYanit();
    }
    throw new Error(`beklenmeyen fetch ${url}`);
  };
  s.call = async (method, path, { token = tok("A"), body, raw } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const text = raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) headers["content-length"] = String(Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, APP, {}, { rotaAcik: () => true, now: s.now, fetch: s.fetch });
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  s.w = async (key, uc, { method, body, origin = SITE, ip = "203.0.113.7" } = {}) => {
    const headers = {};
    if (origin) headers.origin = origin;
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) { headers["content-type"] = "text/plain;charset=UTF-8"; headers["content-length"] = String(Buffer.byteLength(text)); }
    const m = method || (text === undefined ? "GET" : "POST");
    const req = new Request(`https://forms.test/bot/w/${key}/${uc}`, { method: m, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, null, {}, { now: s.now, ip, fetch: s.fetch });
    const t = await res.text();
    return { status: res.status, body: t ? JSON.parse(t) : null, headers: res.headers };
  };
  s.cevap = (id, kid, metin, o = {}) => s.call("POST", `/gen/bot/${id}/konusma/${kid}/cevap`, { body: metin === undefined ? {} : { metin }, ...o });
  s.durum = (id, kid, body, o = {}) => s.call("POST", `/gen/bot/${id}/konusma/${kid}/durum`, { body, ...o });
  s.liste = (id, q = "") => s.call("GET", `/gen/bot/${id}/konusmalar${q}`);
  s.mesajlar = kid => s.db.prepare("SELECT rol, metin, kaynak, hata FROM bot_messages WHERE konusma_id = ? ORDER BY id").all(kid).map(r => ({ ...r }));
  s.konusma = kid => ({ ...s.db.prepare("SELECT * FROM bot_conversations WHERE id = ?").get(kid) });
  return s;
}

const NIYET = [{ k: "kargo", ad: "Kargo", ornekler: ["kargom nerede", "kargo takip"], cevap: "Kargonuz 2 günde gelir." }];
async function botKur(s, { token = tok("A") } = {}) {
  const b = (await s.call("POST", "/gen/bot", { token, body: { ad: "Test", sablon: "bos" } })).body.bot;
  const u = await s.call("POST", `/gen/bot/${b.id}`, { token, body: { surum: b.surum ?? 1, niyetler: NIYET } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1, web_alanlar = ? WHERE id = ?").run(JSON.stringify(["ornek.com"]), b.id);
  const key = s.db.prepare("SELECT web_anahtar AS k FROM chatbots WHERE id = ?").get(b.id).k;
  return { id: b.id, key };
}
// Ziyaretçi widget'tan yazar → konuşma + oturum
async function ziyaretci(s, key, metin = "kargom nerede", oturum) {
  const r = await s.w(key, "mesaj", { body: oturum ? { metin, oturum } : { metin } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const kid = Number(s.db.prepare("SELECT id FROM bot_conversations WHERE dis_id = ?").get(r.body.oturum).id);
  return { oturum: r.body.oturum, kid, r };
}
async function igBagla(s, id, { scope = "instagram_business_basic,instagram_business_manage_messages" } = {}) {
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'ornekmarka', ?, 'connected')").run(s.A, IGID);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope) VALUES (?, 'instagram', ?, ?)").run(s.A, await encrypt(s.env, ERISIM), scope);
  s.db.prepare("UPDATE chatbots SET ig_aktif = 1, ig_hesap = ? WHERE id = ?").run(IGID, id);
}
function igKonusma(s, id, sonKullaniciMs) {
  const r = s.db.prepare(`INSERT INTO bot_conversations (bot_id, kanal, dis_id, mesaj_sayisi, okunmadi, son_mesaj, son_kullanici_at, son_rol)
    VALUES (?, 'ig', ?, 1, 1, 'merhaba', ?, 'kullanici') RETURNING id`).get(id, IGSID, sonKullaniciMs === null ? null : sqlT(sonKullaniciMs));
  s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin) VALUES (?, ?, 'kullanici', 'merhaba')").run(r.id, id);
  return Number(r.id);
}

// ---------- cevap: mutlu yol ----------
test("cevap (web): rol insan kaydedilir, devir açılır + sistem mesajı, son_rol insan, okunmadi 0, yanıt biçimi", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { kid } = await ziyaretci(s, key);
  assert.equal(s.konusma(kid).son_rol, "bot");
  const r = await s.cevap(id, kid, "  Merhaba, ben Ayşe; siparişinize bakıyorum.\n2. satır  ");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.mesaj.rol, "insan");
  assert.equal(r.body.mesaj.metin, "Merhaba, ben Ayşe; siparişinize bakıyorum.\n2. satır", "kırpılır, satır sonu kalır");
  assert.equal(r.body.mesaj.hata, null);
  assert.ok(Number.isInteger(r.body.mesaj.id) && r.body.mesaj.id > 0);
  assert.equal(r.body.konusma.id, kid);
  assert.equal(r.body.konusma.devir, true);
  assert.equal(r.body.konusma.son_rol, "insan");
  assert.equal(r.body.konusma.durum, "acik");
  assert.equal(r.body.konusma.bekleyen, false);
  assert.equal(r.body.konusma.okunmadi, 0);
  assert.equal(r.body.konusma.ig_pencere, null, "web'de pencere yok");
  const k = s.konusma(kid);
  assert.equal(Number(k.devir), 1);
  assert.equal(Number(k.mesaj_sayisi), 3);
  assert.equal(k.son_mesaj.startsWith("Merhaba, ben Ayşe"), true);
  assert.deepEqual(s.mesajlar(kid).slice(-2).map(m => [m.rol, m.kaynak]), [["sistem", "devralindi"], ["insan", null]]);
  // ikinci cevap: devir zaten açık → yeni sistem mesajı yok
  const r2 = await s.cevap(id, kid, "Kargonuz yarın çıkıyor.");
  assert.equal(r2.status, 200);
  assert.equal(s.mesajlar(kid).filter(m => m.rol === "sistem").length, 1);
  assert.equal(s.gonderim.length, 0, "web cevabı dışarı gönderilmez");
  // ayrıntıda insan balonu görünür
  const d = await s.call("GET", `/gen/bot/${id}/konusma/${kid}`);
  assert.deepEqual(d.body.mesajlar.filter(m => m.rol === "insan").map(m => m.metin), ["Merhaba, ben Ayşe; siparişinize bakıyorum.\n2. satır", "Kargonuz yarın çıkıyor."]);
});

test("cevap: tam 1000 karakter geçer; doğrulama bos/gecersiz/uzun; kontrol karakterleri temizlenir", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { kid } = await ziyaretci(s, key);
  assert.equal(INSAN_METIN_MAX, 1000);
  assert.equal((await s.cevap(id, kid, "k".repeat(1000))).status, 200);
  const uzun = await s.cevap(id, kid, "k".repeat(1001));
  assert.equal(uzun.status, 400);
  assert.deepEqual([uzun.body.error, uzun.body.alan, uzun.body.neden], ["invalid", "metin", "uzun"]);
  for (const [metin, neden] of [[undefined, "bos"], ["", "bos"], ["   \n\t ", "bos"], [42, "gecersiz"], [["a"], "gecersiz"], [{ a: 1 }, "gecersiz"]]) {
    const r = await s.cevap(id, kid, metin);
    assert.equal(r.status, 400, JSON.stringify([metin, r.body]));
    assert.equal(r.body.alan, "metin");
    assert.equal(r.body.neden, neden, JSON.stringify(metin));
  }
  const bozuk = await s.call("POST", `/gen/bot/${id}/konusma/${kid}/cevap`, { raw: "{bozuk" });
  assert.equal(bozuk.status, 400);
  const c = await s.cevap(id, kid, "a\u0000b\u0007c");
  assert.equal(c.status, 200);
  assert.equal(c.body.mesaj.metin, "abc");
  assert.equal(s.mesajlar(kid).filter(m => m.rol === "insan").length, 2, "geçersizler kaydedilmez");
});

test("cevap sahiplik: başka kullanıcının botu/konuşması 404, başka botun konuşma kimliği 404, oturumsuz 401", async () => {
  const s = setup();
  const a = await botKur(s);
  const b = await botKur(s, { token: tok("B") });
  const { kid } = await ziyaretci(s, a.key);
  const { kid: kidB } = await ziyaretci(s, b.key);
  // B, A'nın botuna/konuşmasına yazamaz
  const x = await s.cevap(a.id, kid, "merhaba", { token: tok("B") });
  assert.equal(x.status, 404);
  // A, kendi botunun yolundan B'nin konuşmasına yazamaz
  const y = await s.cevap(a.id, kidB, "merhaba");
  assert.equal(y.status, 404);
  // bilinmeyen bot / konuşma
  assert.equal((await s.cevap(99999, kid, "merhaba")).status, 404);
  assert.equal((await s.cevap(a.id, 99999, "merhaba")).status, 404);
  const z = await s.cevap(a.id, kid, "merhaba", { token: null });
  assert.equal(z.status, 401);
  assert.equal(s.mesajlar(kid).filter(m => m.rol === "insan").length, 0);
  assert.equal(s.mesajlar(kidB).filter(m => m.rol === "insan").length, 0);
  assert.equal(Number(s.konusma(kidB).devir), 0);
  // durum ucu da aynı sahiplik denetimi
  assert.equal((await s.durum(a.id, kid, { durum: "cozuldu" }, { token: tok("B") })).status, 404);
  assert.equal((await s.durum(a.id, kidB, { durum: "cozuldu" })).status, 404);
  assert.equal(s.konusma(kidB).durum, "acik");
});

test("cevap hız sınırı: hesap başına dakikada 30, sonra 429 hiz; deneme bitti 403", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { kid } = await ziyaretci(s, key);
  for (let i = 0; i < 30; i++) assert.equal((await s.cevap(id, kid, `c${i}`)).status, 200, `#${i}`);
  const h = await s.cevap(id, kid, "fazla");
  assert.equal(h.status, 429);
  assert.equal(h.body.error, "hiz");
  assert.equal(h.body.retry_after, 60);
  s.now = NOW + 60_000; // sonraki dakika
  assert.equal((await s.cevap(id, kid, "yeni dakika")).status, 200);
  s.db.prepare("UPDATE users SET plan = 'demo', created_at = '2020-01-01 00:00:00' WHERE id = ?").run(s.A);
  const d = await s.cevap(id, kid, "deneme");
  assert.equal(d.status, 403);
  assert.equal(d.body.error, "deneme_bitti");
});

// ---------- devir: sessizlik + bota geri bırak ----------
test("cevaptan sonra bot susar (widget cevap yok, devir:true); 'Bota geri bırak' sonrası bot yine cevaplar", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  await s.cevap(id, kid, "Ben buradayım.");
  const w = await s.w(key, "mesaj", { body: { metin: "kargom nerede", oturum } });
  assert.equal(w.status, 200);
  assert.deepEqual(w.body.cevaplar, []);
  assert.equal(w.body.devir, true);
  let k = s.konusma(kid);
  assert.equal(k.son_rol, "kullanici", "ziyaretçi yazınca cevap bekler");
  assert.equal(Number(k.okunmadi), 1);
  const bek = await s.liste(id, "?filtre=bekleyen");
  assert.deepEqual(bek.body.konusmalar.map(x => x.id), [kid]);
  // geri bırak
  const g = await s.call("POST", `/gen/bot/${id}/konusma/${kid}/devir`, { body: { devir: false } });
  assert.equal(g.status, 200);
  assert.equal(g.body.konusma.devir, false);
  assert.equal(s.mesajlar(kid).at(-1).kaynak, "devir_kapandi");
  const w2 = await s.w(key, "mesaj", { body: { metin: "kargo takip", oturum } });
  assert.equal(w2.body.devir, false);
  assert.equal(w2.body.cevaplar[0].metin, "Kargonuz 2 günde gelir.");
  k = s.konusma(kid);
  assert.equal(k.son_rol, "bot");
  // devir kendiliğinden kapanmaz (zaman geçse de)
  await s.cevap(id, kid, "Tekrar ben.");
  s.now = NOW + 7 * 864e5;
  const w3 = await s.w(key, "mesaj", { body: { metin: "kargom nerede", oturum } });
  assert.equal(w3.body.devir, true);
  assert.deepEqual(w3.body.cevaplar, []);
});

// ---------- durum + okundu ----------
test("durum: çözüldü/açık, okundu true/false, doğrulama; ziyaretçi yazınca açık'a döner", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  const c = await s.durum(id, kid, { durum: "cozuldu" });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  assert.equal(c.body.konusma.durum, "cozuldu");
  assert.equal(c.body.konusma.bekleyen, false);
  assert.equal(s.konusma(kid).durum, "cozuldu");
  const o = await s.durum(id, kid, { okundu: false });
  assert.equal(o.body.konusma.okunmadi, 1);
  assert.equal((await s.durum(id, kid, { okundu: true })).body.konusma.okunmadi, 0);
  const iki = await s.durum(id, kid, { durum: "acik", okundu: false });
  assert.deepEqual([iki.body.konusma.durum, iki.body.konusma.okunmadi], ["acik", 1]);
  for (const [body, alan] of [[{}, "durum"], [{ durum: "kapali" }, "durum"], [{ durum: 1 }, "durum"], [{ okundu: "evet" }, "okundu"], [{ okundu: 1 }, "okundu"]]) {
    const r = await s.durum(id, kid, body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.body.alan, alan, JSON.stringify(body));
  }
  assert.equal((await s.durum(id, 99999, { durum: "cozuldu" })).status, 404);
  // çözüldü → ziyaretçi yeniden yazınca açık
  await s.durum(id, kid, { durum: "cozuldu" });
  await s.w(key, "mesaj", { body: { metin: "bir sorum daha var", oturum } });
  assert.equal(s.konusma(kid).durum, "acik");
  // cevap da açık'a döndürür
  await s.durum(id, kid, { durum: "cozuldu" });
  assert.equal((await s.cevap(id, kid, "yardımcı olayım")).body.konusma.durum, "acik");
});

// ---------- liste filtreleri ----------
test("konusmalar: bekleyen/cozuldu filtreleri, bekleyen=1 kanal ve okunmadi ile birleşir, özet bekleyen sayısı", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const k1 = (await ziyaretci(s, key)).kid; // son_rol bot → bekleyen değil
  const k2 = (await ziyaretci(s, key)).kid;
  const k3 = (await ziyaretci(s, key)).kid;
  s.db.prepare("UPDATE bot_conversations SET son_rol = 'kullanici' WHERE id IN (?, ?)").run(k2, k3); // cevaplanmamış
  s.db.prepare("UPDATE bot_conversations SET okunmadi = 0 WHERE id = ?").run(k3);
  await s.durum(id, k1, { durum: "cozuldu" });
  const ids = async q => (await s.liste(id, q)).body.konusmalar.map(x => x.id).sort((a, b) => a - b);
  assert.deepEqual(await ids("?filtre=bekleyen"), [k2, k3]);
  assert.deepEqual(await ids("?bekleyen=1"), [k2, k3]);
  assert.deepEqual(await ids("?filtre=okunmamis&bekleyen=1"), [k2]);
  assert.deepEqual(await ids("?kanal=web&bekleyen=1"), [k2, k3]);
  assert.deepEqual(await ids("?kanal=ig&bekleyen=1"), []);
  assert.deepEqual(await ids("?filtre=cozuldu"), [k1]);
  assert.deepEqual(await ids("?bekleyen=0"), [k1, k2, k3], "bekleyen=0 süzmez");
  // devirde bot susar: son mesaj bot'tan olsa da (devir mesajı) bekler
  s.db.prepare("UPDATE bot_conversations SET devir = 1, son_rol = 'bot' WHERE id = ?").run(k1);
  await s.durum(id, k1, { durum: "acik" });
  assert.deepEqual(await ids("?filtre=bekleyen"), [k1, k2, k3]);
  // cevaplanınca düşer; çözülünce düşer
  await s.cevap(id, k2, "cevap");
  await s.durum(id, k3, { durum: "cozuldu" });
  assert.deepEqual(await ids("?filtre=bekleyen"), [k1]);
  for (const q of ["?filtre=hepsi", "?bekleyen=evet"]) assert.equal((await s.liste(id, q)).status, 400, q);
  const bot = (await s.call("GET", "/gen/bot")).body.botlar.find(x => x.id === id);
  assert.equal(bot.ozet.bekleyen, 1, "rozet sayısı");
});

// ---------- widget yoklaması ----------
test("widget /yeni: yalnız kendi oturumunun ekip mesajları, son_id sonrası, devir bayrağı; yabancı oturum 404", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  const diger = await ziyaretci(s, key, "kargo takip");
  const bos = await s.w(key, "yeni", { body: { oturum, son_id: 0 } });
  assert.equal(bos.status, 200, JSON.stringify(bos.body));
  assert.deepEqual(bos.body, { ok: true, devir: false, mesajlar: [] });
  assert.equal(bos.headers.get("access-control-allow-origin"), SITE);
  const c1 = (await s.cevap(id, kid, "Birinci")).body.mesaj.id;
  const c2 = (await s.cevap(id, kid, "İkinci <b>kalın</b>")).body.mesaj.id;
  await s.cevap(id, diger.kid, "Başka ziyaretçiye");
  const y = await s.w(key, "yeni", { body: { oturum } });
  assert.equal(y.status, 200);
  assert.equal(y.body.devir, true);
  assert.deepEqual(y.body.mesajlar.map(m => [m.id, m.metin]), [[c1, "Birinci"], [c2, "İkinci <b>kalın</b>"]]);
  for (const m of y.body.mesajlar) assert.deepEqual(Object.keys(m).sort(), ["created_at", "id", "metin"], "rol/hata/kaynak sızmaz");
  const sonra = await s.w(key, "yeni", { body: { oturum, son_id: c1 } });
  assert.deepEqual(sonra.body.mesajlar.map(m => m.id), [c2]);
  assert.deepEqual((await s.w(key, "yeni", { body: { oturum, son_id: c2 } })).body.mesajlar, []);
  // bot/sistem/kullanıcı mesajları gelmez
  assert.ok(!y.body.mesajlar.some(m => m.metin === "Kargonuz 2 günde gelir." || m.metin === "devir_acildi"));
  // yabancı / eksik / biçimsiz oturum
  assert.equal((await s.w(key, "yeni", { body: { oturum: "s_" + "x".repeat(22) } })).status, 404);
  assert.equal((await s.w(key, "yeni", { body: {} })).status, 404);
  assert.equal((await s.w(key, "yeni", { body: { oturum: "kotu" } })).status, 404);
  // başka botun anahtarıyla aynı oturum → 404
  const b2 = await botKur(s);
  assert.equal((await s.w(b2.key, "yeni", { body: { oturum } })).status, 404);
  // son_id doğrulama
  for (const son_id of [-1, 1.5, "3", 2 ** 60]) {
    const r = await s.w(key, "yeni", { body: { oturum, son_id } });
    assert.equal(r.status, 400, JSON.stringify(son_id));
    assert.equal(r.body.alan, "son_id");
  }
  // izinsiz Origin → 403; GET → 405/404 (yalnız POST)
  assert.equal((await s.w(key, "yeni", { body: { oturum }, origin: "https://kotu.example" })).status, 403);
  assert.notEqual((await s.w(key, "yeni", { method: "GET" })).status, 200);
  // yoklama yazmaz
  const once = s.db.prepare("SELECT COUNT(*) AS n FROM gen_usage").get().n;
  await s.w(key, "yeni", { body: { oturum } });
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM gen_usage").get().n, once, "D1'e yazma yok");
});

test("widget /yeni: oturum başına dakikada 30 (isolate içi), sonra 429; bot kapalıysa 409", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { oturum } = await ziyaretci(s, key);
  const diger = await ziyaretci(s, key, "kargo takip");
  for (let i = 0; i < 30; i++) assert.equal((await s.w(key, "yeni", { body: { oturum } })).status, 200, `#${i}`);
  const h = await s.w(key, "yeni", { body: { oturum } });
  assert.equal(h.status, 429);
  assert.equal(h.body.error, "hiz");
  assert.equal((await s.w(key, "yeni", { body: { oturum: diger.oturum } })).status, 200, "başka oturum etkilenmez");
  s.now = NOW + 60_000;
  assert.equal((await s.w(key, "yeni", { body: { oturum } })).status, 200, "sonraki dakika açılır");
  s.db.prepare("UPDATE chatbots SET aktif = 0 WHERE id = ?").run(id);
  const k = await s.w(key, "yeni", { body: { oturum } });
  assert.equal(k.status, 409);
  assert.equal(k.body.error, "kapali");
});

// ---------- IG ----------
test("IG pencere içinde: Send API'ye metin gider (buton yok), kayıt + devir; gönderim hatası mesajın hata alanında", async () => {
  const s = setup();
  const { id } = await botKur(s);
  await igBagla(s, id);
  const kid = igKonusma(s, id, NOW - 3600e3);
  const l = await s.liste(id, "?kanal=ig");
  assert.equal(l.body.konusmalar[0].ig_pencere, true);
  assert.equal(l.body.konusmalar[0].ig_pencere_bitis, new Date(NOW - 3600e3 + 864e5 - 5 * 60e3).toISOString(), "5 dk güvenlik payı");
  const r = await s.cevap(id, kid, "Merhaba, DM'nizi aldık.");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.mesaj.hata, null);
  assert.equal(s.gonderim.length, 1);
  const g = s.gonderim[0];
  assert.equal(g.url, `${ig.IG_API}/${IGID}/messages`);
  assert.equal(g.headers.authorization, `Bearer ${ERISIM}`);
  assert.equal(g.govde.recipient.id, IGSID);
  assert.equal(g.govde.message.text, "Merhaba, DM'nizi aldık.");
  assert.ok(!g.govde.message.quick_replies, "insan cevabında hızlı yanıt butonu yok");
  assert.equal(Number(s.konusma(kid).devir), 1);
  // Graph hatası → mesaj yine kaydedilir, hata kodu saklanır
  s.igYanit = () => new Response(JSON.stringify({ error: { code: 10, message: "outside window" } }), { status: 400 });
  const h = await s.cevap(id, kid, "İkinci deneme");
  assert.equal(h.status, 200);
  assert.equal(h.body.mesaj.hata, "ig_10");
  assert.equal(s.mesajlar(kid).at(-1).hata, "ig_10");
});

test("IG pencere dışı (>24 sa ya da hiç kullanıcı mesajı yok): 409 ig_pencere, gönderim ve kayıt yok; token yoksa 409 ig_token", async () => {
  const s = setup();
  const { id } = await botKur(s);
  await igBagla(s, id);
  const kid = igKonusma(s, id, NOW - 864e5 - 1000);
  const once = s.mesajlar(kid).length;
  const r = await s.cevap(id, kid, "geç kaldık");
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "ig_pencere");
  assert.equal(s.gonderim.length, 0);
  assert.equal(s.mesajlar(kid).length, once);
  assert.equal(Number(s.konusma(kid).devir), 0);
  const l = (await s.liste(id, "?kanal=ig")).body.konusmalar[0];
  assert.equal(l.ig_pencere, false);
  s.db.prepare("UPDATE bot_conversations SET son_kullanici_at = NULL WHERE id = ?").run(kid);
  assert.equal((await s.cevap(id, kid, "x")).body.error, "ig_pencere");
  assert.deepEqual(igPencere({ son_kullanici_at: null }, NOW), { acik: false, bitis: null });
  // pencere içi ama hesap bağlantısı kopmuş → ig_token, kayıt yok
  s.db.prepare("UPDATE bot_conversations SET son_kullanici_at = ? WHERE id = ?").run(sqlT(NOW - 60e3), kid);
  s.db.prepare("UPDATE social_accounts SET status = 'revoked'").run();
  const t = await s.cevap(id, kid, "x");
  assert.equal(t.status, 409);
  assert.equal(t.body.error, "ig_token");
  assert.equal(s.mesajlar(kid).length, once);
  // bozuk token da ig_token
  s.db.prepare("UPDATE social_accounts SET status = 'connected'").run();
  s.db.prepare("UPDATE oauth_tokens SET access_token = 'bozuk'").run();
  assert.equal((await s.cevap(id, kid, "x")).body.error, "ig_token");
  assert.equal(s.gonderim.length, 0);
});

// ---------- geriye uyum ----------
test("eski widget istekleri değişmez: config/mesaj/lead aynı alanlar; insan mesajı /mesaj cevaplarına karışmaz", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  s.db.prepare("UPDATE chatbots SET bulunamazsa = 'lead' WHERE id = ?").run(id);
  const c = await s.w(key, "config");
  assert.equal(c.status, 200);
  assert.deepEqual(Object.keys(c.body).sort(), ["aktif", "bot", "ok"]);
  const { oturum, kid, r } = await ziyaretci(s, key);
  assert.deepEqual(Object.keys(r.body).sort(), ["cevaplar", "devir", "lead_iste", "ok", "oturum"]);
  await s.cevap(id, kid, "Ekipten selam");
  const m = await s.w(key, "mesaj", { body: { metin: "teşekkürler", oturum } });
  assert.deepEqual(Object.keys(m.body).sort(), ["cevaplar", "devir", "lead_iste", "ok", "oturum"]);
  assert.ok(!JSON.stringify(m.body).includes("Ekipten selam"), "insan mesajı yalnız /yeni ile");
  const l = await s.w(key, "lead", { body: { oturum, ad: "Ali", eposta: "ali@ornek.com", onay: true } });
  assert.equal(l.status, 200, JSON.stringify(l.body));
  assert.equal(l.body.ok, true);
});

// ---------- göç öncesi ----------
test("0034 öncesi şema: cevap 503 not_ready (kayıt yok), liste/ayrıntı varsayılanla çalışır, /yeni boş liste", async () => {
  const s = setup({ on0034: true });
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  const r = await s.cevap(id, kid, "merhaba");
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "not_ready");
  const l = await s.liste(id);
  assert.equal(l.status, 200);
  assert.equal(l.body.ozet, undefined, "0034 öncesi bekleyen sayısı yok");
  assert.equal(l.body.konusmalar[0].durum, "acik");
  assert.equal(l.body.konusmalar[0].son_rol, null);
  assert.equal((await s.call("GET", `/gen/bot/${id}/konusma/${kid}`)).status, 200);
  assert.equal((await s.liste(id, "?filtre=bekleyen")).status, 503);
  assert.equal((await s.durum(id, kid, { durum: "cozuldu" })).status, 503);
  const y = await s.w(key, "yeni", { body: { oturum } });
  assert.equal(y.status, 200);
  assert.deepEqual(y.body.mesajlar, []);
  assert.equal((await s.call("GET", "/gen/bot")).status, 200, "bot listesi (özet) çökmez");
});

test("göç 0034: veri ve kimlikler korunur, son_rol doldurulur, 'insan' kabul edilir, CASCADE + indeksler yerinde", async () => {
  const s = setup({ on0034: true });
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key);
  const b = await ziyaretci(s, key, "kargo takip");
  await s.call("POST", `/gen/bot/${id}/konusma/${b.kid}/devir`, { body: { devir: true } }); // son mesaj sistem → son_rol bot kalmalı
  s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin) VALUES (?, ?, 'kullanici', 'son soru')").run(a.kid, id);
  const eski = await ziyaretci(s, key, "eski konuşma");
  s.db.prepare("UPDATE bot_conversations SET devir = 1, updated_at = datetime('now', '-8 days') WHERE id = ?").run(eski.kid);
  const once = s.db.prepare("SELECT * FROM bot_messages ORDER BY id").all().map(r => ({ ...r }));
  const seqOnce = s.db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'bot_messages'").get();
  s.db.exec(GELEN);
  assert.equal(s.konusma(eski.kid).durum, "cozuldu", "7 günden eski konuşma 'Cevap bekleyen'i doldurmaz");
  assert.equal(Number(s.konusma(eski.kid).devir), 1, "devir verisi değişmez");
  assert.deepEqual(s.db.prepare("SELECT * FROM bot_messages ORDER BY id").all().map(r => ({ ...r })), once);
  assert.equal(s.konusma(a.kid).son_rol, "kullanici");
  assert.equal(s.konusma(b.kid).son_rol, "bot");
  assert.equal(s.konusma(a.kid).durum, "acik");
  const idx = s.db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'bot_messages' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r => r.name);
  assert.deepEqual(idx, ["bot_msg_eski", "bot_msg_istat", "bot_msg_konusma", "bot_msg_mid"]);
  assert.deepEqual(s.db.prepare("PRAGMA foreign_key_check").all(), []);
  // yeni kimlik eskisinden büyük (AUTOINCREMENT sayacı yürür)
  const seq = s.db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'bot_messages'").get();
  assert.ok(Number(seq.seq) >= Number(seqOnce.seq));
  const r = await s.cevap(id, a.kid, "göç sonrası cevap");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(r.body.mesaj.id > Math.max(...once.map(m => Number(m.id))));
  assert.throws(() => s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin) VALUES (?, ?, 'yabanci', 'x')").run(a.kid, id));
  assert.throws(() => s.db.prepare("UPDATE bot_conversations SET durum = 'kapali' WHERE id = ?").run(a.kid));
  s.db.prepare("DELETE FROM bot_conversations WHERE id = ?").run(a.kid);
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM bot_messages WHERE konusma_id = ?").get(a.kid).n, 0, "ON DELETE CASCADE");
  assert.ok(!/sqlite_sequence/i.test(GELEN.replace(/^--.*$/gm, "")), "göç sqlite_sequence'e yazmaz");
});

// ---------- inceleme düzeltmeleri ----------
test("cevap: bot/kanal kapalı ya da plan dışı → 409 kanal_kapali, kayıt yok (ziyaretçiye ulaşmayacak cevap saklanmaz)", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { kid } = await ziyaretci(s, key);
  const once = s.mesajlar(kid).length;
  for (const sql of ["UPDATE chatbots SET aktif = 0 WHERE id = ?", "UPDATE chatbots SET web_aktif = 0 WHERE id = ?"]) {
    s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1 WHERE id = ?").run(id);
    s.db.prepare(sql).run(id);
    const r = await s.cevap(id, kid, "merhaba");
    assert.equal(r.status, 409, sql);
    assert.equal(r.body.error, "kanal_kapali");
  }
  assert.equal(s.mesajlar(kid).length, once);
  assert.equal(Number(s.konusma(kid).devir), 0);
  // plan dışı: basic 2 bot; demo'ya inince 2. bot plan dışı (widget'ı da kapalı)
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1 WHERE id = ?").run(id);
  const b2 = await botKur(s);
  const z2 = await ziyaretci(s, b2.key);
  s.db.prepare("UPDATE users SET plan = 'demo' WHERE id = ?").run(s.A);
  assert.equal((await s.w(b2.key, "config")).body.aktif, false);
  const p = await s.cevap(b2.id, z2.kid, "merhaba");
  assert.equal(p.status, 409);
  assert.equal(p.body.error, "kanal_kapali");
  assert.equal(s.mesajlar(z2.kid).filter(m => m.rol === "insan").length, 0);
  assert.equal((await s.cevap(id, kid, "ilk bot içeride")).status, 200);
});

test("IG gönderim hatası (ig_10): mesaj hata koduyla saklanır ama konuşma 'cevaplandı' sayılmaz (devir/son_rol/son_mesaj aynı, bekleyende kalır)", async () => {
  const s = setup();
  const { id } = await botKur(s);
  await igBagla(s, id);
  const kid = igKonusma(s, id, NOW - 3600e3);
  s.igYanit = () => new Response(JSON.stringify({ error: { code: 10, message: "outside window" } }), { status: 400 });
  const r = await s.cevap(id, kid, "deneme");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.mesaj.hata, "ig_10");
  assert.equal(r.body.konusma.bekleyen, true);
  const k = s.konusma(kid);
  assert.deepEqual([Number(k.devir), k.son_rol, k.son_mesaj, Number(k.okunmadi)], [0, "kullanici", "merhaba", 0]);
  assert.equal(s.mesajlar(kid).filter(m => m.rol === "sistem").length, 0, "devralindi satırı yok");
  assert.deepEqual((await s.liste(id, "?filtre=bekleyen")).body.konusmalar.map(x => x.id), [kid]);
});

test("IG Graph 190 (token iptal) → 409 ig_token, kayıt yok; token yokken denemeler dakikalık cevap hakkını yemez", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  await igBagla(s, id);
  const kid = igKonusma(s, id, NOW - 3600e3);
  const once = s.mesajlar(kid).length;
  s.igYanit = () => new Response(JSON.stringify({ error: { code: 190, message: "expired" } }), { status: 400 });
  const r = await s.cevap(id, kid, "deneme");
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "ig_token");
  assert.equal(s.mesajlar(kid).length, once);
  assert.equal(s.konusma(kid).son_rol, "kullanici");
  // bağlantı kopuk: 40 deneme (dakika hakkı 30) → hepsi ig_token, sonra web cevabı yine geçer
  s.db.prepare("UPDATE social_accounts SET status = 'revoked'").run();
  for (let i = 0; i < 40; i++) assert.equal((await s.cevap(id, kid, "x")).body.error, "ig_token", `#${i}`);
  const w = await ziyaretci(s, key);
  assert.equal((await s.cevap(id, w.kid, "web cevabı")).status, 200, "ig_token denemeleri bic kotasını yemedi");
});

test("son_rol: bot cevaplayamadıysa (geri) 'kullanici' kalır ve bekleyende görünür; eşleşen cevapta 'bot'", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key, "zxqv plmok bilinmeyen soru");
  const sonBot = s.db.prepare("SELECT kaynak FROM bot_messages WHERE konusma_id = ? AND rol = 'bot' ORDER BY id DESC LIMIT 1").get(a.kid).kaynak;
  assert.equal(sonBot, "geri");
  assert.equal(s.konusma(a.kid).son_rol, "kullanici");
  const b = await ziyaretci(s, key, "kargom nerede");
  assert.equal(s.konusma(b.kid).son_rol, "bot");
  assert.deepEqual((await s.liste(id, "?filtre=bekleyen")).body.konusmalar.map(x => x.id), [a.kid]);
});

test("liste son_ziyaretci: ziyaretçinin son mesajı (bot 'geri' cevabı değil); Tüm konuşmalar ucunda da; ziyaretçi yazmadıysa null", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key, "zxqv plmok bilinmeyen soru");
  const k = (await s.liste(id)).body.konusmalar.find(x => x.id === a.kid);
  assert.equal(k.son_rol, "kullanici");
  assert.equal(k.son_ziyaretci, "zxqv plmok bilinmeyen soru");
  assert.notEqual(k.son_mesaj, k.son_ziyaretci, "son_mesaj botun geri cevabı");
  await s.w(key, "mesaj", { body: { metin: "kargom nerede", oturum: a.oturum } });
  assert.equal((await s.liste(id)).body.konusmalar.find(x => x.id === a.kid).son_ziyaretci, "kargom nerede");
  const t = (await s.call("GET", "/gen/bot/konusmalar")).body.konusmalar.find(x => x.id === a.kid);
  assert.equal(t.son_ziyaretci, "kargom nerede");
  s.db.prepare("DELETE FROM bot_messages WHERE konusma_id = ? AND rol = 'kullanici'").run(a.kid);
  assert.equal((await s.liste(id)).body.konusmalar.find(x => x.id === a.kid).son_ziyaretci, null);
});

test("lead: konuşma yeniden açılır; devir yoksa son_rol bot, ekip devraldıysa kullanici (ekipten cevap bekler)", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key);
  await s.durum(id, a.kid, { durum: "cozuldu" });
  const l = await s.w(key, "lead", { body: { oturum: a.oturum, ad: "Ali", eposta: "ali@ornek.com", onay: true } });
  assert.equal(l.status, 200, JSON.stringify(l.body));
  assert.deepEqual([s.konusma(a.kid).durum, s.konusma(a.kid).son_rol], ["acik", "bot"]);
  const b = await ziyaretci(s, key, "kargo takip");
  await s.cevap(id, b.kid, "Ekip burada");
  const l2 = await s.w(key, "lead", { body: { oturum: b.oturum, ad: "Ayşe", eposta: "ayse@ornek.com", onay: true }, ip: "203.0.113.8" });
  assert.equal(l2.status, 200, JSON.stringify(l2.body));
  assert.equal(s.konusma(b.kid).son_rol, "kullanici");
  assert.ok((await s.liste(id, "?filtre=bekleyen")).body.konusmalar.some(x => x.id === b.kid));
});

test("liste: ilk sayfada ozet.bekleyen (bot geneli, filtreden bağımsız); sonraki sayfada yok", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key, "zxqv bilinmeyen");
  await ziyaretci(s, key, "kargom nerede");
  const c = await ziyaretci(s, key, "qwpo bilinmeyen 2");
  let l = await s.liste(id);
  assert.deepEqual(l.body.ozet, { bekleyen: 2 });
  assert.deepEqual((await s.liste(id, "?filtre=cozuldu")).body.ozet, { bekleyen: 2 });
  await s.cevap(id, a.kid, "cevap");
  await s.durum(id, c.kid, { durum: "cozuldu" });
  l = await s.liste(id, "?kanal=web");
  assert.deepEqual(l.body.ozet, { bekleyen: 0 });
  assert.equal((await s.liste(id, "?ofset=50")).body.ozet, undefined);
});

test("widget /yeni: IP öneki başına dakikada 120 (D1'den önce); rastgele oturumlar oturum sayacını doldurmaz", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const { oturum } = await ziyaretci(s, key);
  const rastgele = i => "s_" + String(i).padStart(22, "a");
  for (let i = 0; i < 119; i++) assert.equal((await s.w(key, "yeni", { body: { oturum: rastgele(i) }, ip: "198.51.100.9" })).status, 404, `#${i}`);
  assert.equal((await s.w(key, "yeni", { body: { oturum }, ip: "198.51.100.9" })).status, 200, "120. istek geçer");
  const h = await s.w(key, "yeni", { body: { oturum }, ip: "198.51.100.9" });
  assert.equal(h.status, 429);
  assert.equal(h.body.error, "hiz");
  assert.equal(h.headers.get("access-control-allow-origin"), "*", "widget hatayı okuyabilir");
  assert.equal((await s.w(key, "yeni", { body: { oturum }, ip: "198.51.100.10" })).status, 200, "başka IP etkilenmez");
  // IPv6: /64 başına 120, /48 başına 600
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 120; j++) await s.w(key, "yeni", { body: { oturum: rastgele(j) }, ip: `2001:db8:1:${i}::${j + 1}` });
  }
  assert.equal((await s.w(key, "yeni", { body: { oturum }, ip: "2001:db8:1:99::1" })).status, 429, "/48 tavanı");
  s.now = NOW + 60_000;
  assert.equal((await s.w(key, "yeni", { body: { oturum }, ip: "198.51.100.9" })).status, 200, "sonraki dakika açılır");
});

// ---------- C5: sunucu tarafı arama (?ara=) ----------
// Konuşmayı doğrudan yazar (widget akışı gerekmez): ad, son_mesaj, ziyaretçinin son sözü (bot_messages), istenirse lead e-postası.
let disSira = 0;
function konEkle(s, bot, { kanal = "web", ad = null, son = "", ziyaretci = null, eposta = null, leadAd = "", sonRol = "bot", okunmadi = 0, durum = "acik", dk = 0 } = {}) {
  const kid = Number(s.db.prepare(`INSERT INTO bot_conversations (bot_id, kanal, dis_id, ad, son_mesaj, son_rol, okunmadi, durum, mesaj_sayisi, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 2, ?) RETURNING id`).get(bot, kanal, "s_ara" + ++disSira, ad, son, sonRol, okunmadi, durum, sqlT(NOW - dk * 60e3)).id);
  if (ziyaretci !== null) s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin) VALUES (?, ?, 'kullanici', ?)").run(kid, bot, ziyaretci);
  if (son) s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin) VALUES (?, ?, 'bot', ?)").run(kid, bot, son);
  if (eposta !== null) s.db.prepare("INSERT INTO bot_leads (bot_id, konusma_id, kanal, ad, eposta) VALUES (?, ?, ?, ?, ?)").run(bot, kid, kanal, leadAd, eposta);
  return kid;
}
// SQL metinlerini kaydeder: arama değeri SQL'e hiç girmez (yalnız bind)
function sqlKaydet(s) {
  const kayit = [], p = s.env.DB.prepare;
  s.env.DB.prepare = sql => { kayit.push(sql); return p(sql); };
  return kayit;
}
const idler = r => r.body.konusmalar.map(x => x.id).sort((a, b) => a - b);

test("C5 ara: ad, lead e-postası/adı, son mesaj ve ziyaretçinin son sözü; büyük/küçük ve Türkçe harf farkı yok; yanıtta ara:true", async () => {
  const s = setup();
  const { id } = await botKur(s);
  const ayse = konEkle(s, id, { ad: "Ayşe Yılmaz", son: "Siparişiniz kargoda." });
  const kerem = konEkle(s, id, { ad: null, son: "Size dönelim.", eposta: "kerem.sahin@ornek.com", leadAd: "Kerem Şahin" });
  const fatura = konEkle(s, id, { son: "Fatura için ekibimize aktarıyorum.", ziyaretci: "ŞİRKET adına FATURA kesebilir misiniz", sonRol: "kullanici" });
  const igk = konEkle(s, id, { kanal: "ig", ad: "@istanbul.cicek", son: "Merhaba!" });
  const ara = async (q, yol = `/gen/bot/${id}/konusmalar`) => s.call("GET", `${yol}?ara=${encodeURIComponent(q)}`);
  let r = await ara("ayşe");
  assert.equal(r.status, 200);
  assert.deepEqual(idler(r), [ayse]);
  assert.equal(r.body.ara, true, "sunucu aramayı uyguladı (panel yerel süzmeyi bırakır)");
  assert.deepEqual(idler(await ara("AYSE")), [ayse], "ş=s, büyük harf");
  assert.deepEqual(idler(await ara("yilmaz")), [ayse], "ı=i");
  assert.deepEqual(idler(await ara("kerem.sahin@")), [kerem], "lead e-postası");
  assert.deepEqual(idler(await ara("Şahin")), [kerem], "lead adı (konuşmada ad yok)");
  assert.deepEqual(idler(await ara("kargoda")), [ayse], "son mesaj önizlemesi");
  assert.deepEqual(idler(await ara("sirket adina")), [fatura], "ziyaretçinin son sözü; İ=i, ı=i");
  assert.deepEqual(idler(await ara("İSTANBUL")), [igk], "İ=i");
  assert.deepEqual(idler(await ara("zzqx")), []);
  assert.equal((await ara("zzqx")).body.devam, null);
  // satır biçimi aramasız listeyle aynı (konusmaOzet); ozet ilk sayfada yine bot geneli
  const tam = (await s.liste(id)).body;
  const tek = (await ara("ayşe")).body;
  assert.deepEqual(tek.konusmalar[0], tam.konusmalar.find(x => x.id === ayse));
  assert.deepEqual(tek.ozet, tam.ozet);
  // Tüm konuşmalar ucu: aynı alanlar + bot adı ve alan adı
  const yt = "/gen/bot/konusmalar";
  assert.deepEqual(idler(await ara("kerem.sahin", yt)), [kerem]);
  assert.equal((await ara("kerem.sahin", yt)).body.ara, true);
  assert.deepEqual(idler(await ara("ornek.com", yt)), [ayse, kerem, fatura, igk], "bot alan adı (yalnız Tüm konuşmalar)");
  assert.deepEqual(idler(await ara("ornek.com")), [kerem], "tek bot ucunda alan adı aranmaz; e-posta eşleşir");
  assert.deepEqual(idler(await ara("Test", yt)), [ayse, kerem, fatura, igk], "bot adı");
});

test("C5 ara: kanal, filtre, bekleyen, ?bot= ve sayfalama ile AND birleşir", async () => {
  const s = setup();
  const { id } = await botKur(s);
  const w1 = konEkle(s, id, { ad: "Deniz A", sonRol: "kullanici", okunmadi: 1, dk: 1 });
  const w2 = konEkle(s, id, { ad: "Deniz B", durum: "cozuldu", dk: 2 });
  const i1 = konEkle(s, id, { kanal: "ig", ad: "Deniz C", sonRol: "kullanici", dk: 3 });
  konEkle(s, id, { ad: "Mert", sonRol: "kullanici", okunmadi: 2, dk: 4 });
  s.db.prepare("UPDATE bot_conversations SET devir = 1 WHERE id = ?").run(w2);
  const q = async p => idler(await s.liste(id, p));
  assert.deepEqual(await q("?ara=deniz"), [w1, w2, i1]);
  assert.deepEqual(await q("?ara=deniz&kanal=web"), [w1, w2]);
  assert.deepEqual(await q("?kanal=ig&ara=deniz"), [i1]);
  assert.deepEqual(await q("?ara=deniz&filtre=bekleyen"), [w1, i1]);
  assert.deepEqual(await q("?ara=deniz&kanal=web&filtre=bekleyen"), [w1]);
  assert.deepEqual(await q("?ara=deniz&filtre=okunmamis"), [w1]);
  assert.deepEqual(await q("?ara=deniz&filtre=devir"), [w2]);
  assert.deepEqual(await q("?ara=deniz&filtre=cozuldu"), [w2]);
  assert.deepEqual(await q("?ara=deniz&bekleyen=1&kanal=ig"), [i1]);
  assert.deepEqual(await q("?ara=mert&filtre=cozuldu"), []);
  const t = await s.call("GET", `/gen/bot/konusmalar?bot=${id}&kanal=web&filtre=bekleyen&ara=Deniz`);
  assert.deepEqual(idler(t), [w1]);
  // sayfalama: 60 eşleşen + 5 eşleşmeyen; sıra updated_at DESC korunur, devam yalnız eşleşenlere göre
  const s2 = setup();
  const b2 = (await botKur(s2)).id;
  const es = [];
  for (let i = 0; i < 65; i++) { const k = konEkle(s2, b2, { ad: i < 60 ? "Selin " + i : "Can " + i, dk: i }); if (i < 60) es.push(k); }
  const p1 = await s2.liste(b2, "?ara=selin"), p2 = await s2.liste(b2, "?ara=selin&ofset=50");
  assert.equal(p1.body.konusmalar.length, 50);
  assert.equal(p1.body.devam, 50);
  assert.deepEqual(p1.body.konusmalar.map(x => x.id), es.slice(0, 50), "en yeni önce");
  assert.deepEqual(p2.body.konusmalar.map(x => x.id), es.slice(50));
  assert.equal(p2.body.devam, null);
  assert.equal(p2.body.ozet, undefined, "ozet yalnız ilk sayfada (aramasız gibi)");
  assert.equal(p2.body.ara, true);
});

test("C5 ara: LIKE kaçışı — %, _ ve \\ düz karakter; tırnak/SQL denemesi zararsız; değer SQL metnine girmez (bind)", async () => {
  const s = setup();
  const { id } = await botKur(s);
  const yuzde = konEkle(s, id, { son: "Bugün %20 indirim var" });
  const alt = konEkle(s, id, { ad: "kod_A1" });
  const ters = konEkle(s, id, { son: "yol C:\\ornek\\dosya" });
  const tirnak = konEkle(s, id, { ad: "O'Brien" });
  const diger = konEkle(s, id, { ad: "kodXA1", son: "Bugün 20 TL indirim" });
  const kayit = sqlKaydet(s);
  const q = async v => idler(await s.liste(id, "?ara=" + encodeURIComponent(v)));
  assert.deepEqual(await q("%"), [yuzde], "% joker değil");
  assert.deepEqual(await q("%20"), [yuzde]);
  assert.deepEqual(await q("_"), [alt], "_ joker değil (kodXA1 eşleşmez)");
  assert.deepEqual(await q("kod_a1"), [alt]);
  assert.deepEqual(await q("\\"), [ters], "kaçış karakteri de düz");
  assert.deepEqual(await q("C:\\ornek"), [ters]);
  assert.deepEqual(await q("o'brien"), [tirnak]);
  assert.deepEqual(await q("' OR 1=1 --"), []);
  assert.deepEqual(await q("%' OR '1'='1"), []);
  assert.ok(diger > 0);
  for (const v of ["%20", "kod_a1", "o'brien", "1=1", "C:\\ornek"]) assert.ok(!kayit.some(x => x.includes(v)), "SQL metninde " + v);
  assert.ok(kayit.some(x => x.includes("ESCAPE '\\'")), "ESCAPE '\\' kullanılır");
  // satır sayısı: eşleşmeyenler dönmez (tablo 5 konuşma)
  assert.equal((await s.liste(id)).body.konusmalar.length, 5);
});

test("C5 ara: boş/yalnız boşluk = parametresiz (gövde birebir aynı, ara alanı yok); 80 karakter sınırı; kontrol karakteri 400; sahiplik", async () => {
  const s = setup();
  const { id } = await botKur(s);
  const a1 = konEkle(s, id, { ad: "Ali Veli", eposta: "ortak@ornek.com", sonRol: "kullanici" });
  konEkle(s, id, { ad: "Zehra" });
  const bos = await s.liste(id);
  assert.equal(bos.body.ara, undefined, "parametresiz yanıtta yeni alan yok");
  for (const q of ["?ara=", "?ara=%20%20", "?ara=%09%0A%20", "?ara"]) {
    const r = await s.liste(id, q);
    assert.equal(r.status, 200, q);
    assert.deepEqual(r.body, bos.body, "parametresizle birebir: " + q);
  }
  const tb = await s.call("GET", "/gen/bot/konusmalar"), tbb = await s.call("GET", "/gen/bot/konusmalar?ara=%20");
  assert.deepEqual(tbb.body, tb.body);
  // iç boşluk teke iner, baş/son kırpılır
  assert.deepEqual(idler(await s.liste(id, "?ara=%20%20ali%20%20%20veli%20")), [a1]);
  // sınır: 80 geçer, 81 → 400 (Türkçe harf tek karakter sayılır)
  assert.equal((await s.liste(id, "?ara=" + encodeURIComponent("ş".repeat(80)))).status, 200);
  const uz = await s.liste(id, "?ara=" + "a".repeat(81));
  assert.equal(uz.status, 400);
  assert.deepEqual([uz.body.error, uz.body.alan, uz.body.neden], ["invalid", "ara", "uzun"]);
  assert.equal((await s.call("GET", "/gen/bot/konusmalar?ara=" + "a".repeat(81))).status, 400);
  const kk = await s.liste(id, "?ara=ali%00");
  assert.deepEqual([kk.status, kk.body.alan, kk.body.neden], [400, "ara", "gecersiz"]);
  // geçersiz ara sahiplikten önce 400 (diğer parametreler gibi); başka kullanıcının botu 404
  const bB = (await botKur(s, { token: tok("B") })).id;
  const b1 = konEkle(s, bB, { ad: "Ali Veli", eposta: "ortak@ornek.com" });
  assert.equal((await s.liste(bB, "?ara=ali")).status, 404);
  assert.deepEqual(idler(await s.liste(id, "?ara=ortak@")), [a1], "B'nin lead'i A'nın aramasına karışmaz");
  assert.deepEqual(idler(await s.call("GET", "/gen/bot/konusmalar?ara=ali")), [a1]);
  assert.deepEqual(idler(await s.call("GET", "/gen/bot/konusmalar?ara=ali", { token: tok("B") })), [b1]);
  assert.equal((await s.call("GET", `/gen/bot/konusmalar?bot=${bB}&ara=ali`)).status, 404);
  // ara ile ozet=yalniz: liste yok, ozet döner
  const oy = await s.call("GET", "/gen/bot/konusmalar?ozet=yalniz&ara=ali");
  assert.deepEqual(oy.body.konusmalar, []);
  assert.ok(oy.body.ozet);
});

test("C5 ara: 0034 öncesi şemada da çalışır (yalnız 0022 sütunları); D1'e yazmaz", async () => {
  const s = setup({ on0034: true });
  const { id } = await botKur(s);
  const k = konEkleEski(s, id, "Gül Ş.");
  const once = s.db.prepare("SELECT total_changes() AS n").get().n;
  const r = await s.liste(id, "?ara=gul%20s");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(idler(r), [k]);
  assert.equal(s.db.prepare("SELECT total_changes() AS n").get().n, once, "arama yalnız SELECT");
});
function konEkleEski(s, bot, ad) {
  return Number(s.db.prepare("INSERT INTO bot_conversations (bot_id, kanal, dis_id, ad, son_mesaj) VALUES (?, 'web', ?, ?, '') RETURNING id").get(bot, "s_eski" + ++disSira, ad).id);
}
