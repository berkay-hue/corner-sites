// node --test src/chatbot-ux-c20.test.mjs — Chatbot C20 (cbux YOL §1 C20, A-21/7): kurulum doğrulama, göç 0057.
// Widget GET /bot/w/:anahtar/config, Origin botun izinli alan adlarından biriyse ve son yazımdan ≥10 dk geçtiyse chatbots.web_son_gorulme
// (UTC) + web_son_alan (yalnız hostname) yazar. Testler: kısma (JS + SQL koşulu), yalnız izinli alan adı, sahte Origin / localhost / panel
// alanı yazmaz, /config yanıtı birebir aynı, yazım hatası yanıtı bozmaz (waitUntil), GET bot salt okunur alanlar, anahtar yenileme
// sıfırlar, göç öncesi uyumluluk, göç dosyası sözdizimi + geri alma. D1 yerine node:sqlite; ağ yok.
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

const { chatbot, gorulmeAlani, GORULME_DK, _wYeniSifirla } = await import("./chatbot.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0018_plans"].map(n => read(`../migrations/${n}.sql`));
const BOT = read("../migrations/0022_chatbot.sql");
const GORULME = read("../migrations/0057_chatbot_gorulme.sql");
const KAYNAK = read("./chatbot.js");
const WIDGET = readFileSync(new URL("../../sites/app.socialmediacorner.co/w/sohbet.js", import.meta.url), "utf8");

// yaz: UPDATE çağrıları sayılır; bozUpdate: web_son_gorulme UPDATE'i hata atar; bayat: widget satır okuması web_son_gorulme'yi NULL görür
function d1(db, o = {}) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => {
      const r = db.prepare(sql).get(...args);
      if (!r) return null;
      const x = { ...r };
      if (o.bayat && /^SELECT b\.[\s\S]*WHERE b\.web_anahtar = \?$/.test(sql) && "web_son_gorulme" in x) x.web_son_gorulme = null; // widget satırı (W_BOT_SEC ya da botcfg W_BOT_KISA)
      return x;
    },
    run: async () => {
      if (/^UPDATE chatbots SET web_son_gorulme = datetime/.test(sql)) { o.yaz = (o.yaz || 0) + 1; if (o.bozUpdate) throw new Error("D1_ERROR: yazım sınırı"); }
      const i = db.prepare(sql).run(...args);
      return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
    },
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
const NOW = Date.UTC(2026, 11, 24, 9, 0, 0);
const DK = 60e3;
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const sqlT = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

function freshDb({ on0057 = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(BOT);
  if (!on0057) db.exec(GORULME);
  return db;
}
function kullanici(db, email, plan, ch) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok(ch)), id);
  return id;
}
const ENV = { ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000" };

function setup({ on0057 = false, d1o = {} } = {}) {
  _wYeniSifirla();
  const db = freshDb({ on0057 });
  const A = kullanici(db, "a@x.co", "pro", "A");
  const env = { DB: d1(db, d1o), ...ENV };
  const s = { db, env, A, now: NOW, d1o };
  s.call = async (method, path, { token = tok("A"), body } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) headers["content-length"] = String(Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, APP, {}, { rotaAcik: () => true, now: s.now });
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  s.config = async (key, { origin = SITE, ctx = {}, method = "GET" } = {}) => {
    const headers = {};
    if (origin) headers.origin = origin;
    const req = new Request(`https://forms.test/bot/w/${key}/config`, { method, headers });
    const res = await chatbot(req, new URL(req.url), env, null, ctx, { now: s.now, ip: "203.0.113.7" });
    const t = await res.text();
    return { status: res.status, text: t, body: t ? JSON.parse(t) : null, headers: [...res.headers.entries()].sort() };
  };
  s.gor = id => { const r = s.db.prepare("SELECT * FROM chatbots WHERE id = ?").get(id); return { g: r.web_son_gorulme, a: r.web_son_alan }; };
  return s;
}
async function botKur(s, { alanlar = ["ornek.com"], aktif = 1 } = {}) {
  const b = (await s.call("POST", "/gen/bot", { body: { ad: "Test", sablon: "bos" } })).body.bot;
  s.db.prepare("UPDATE chatbots SET aktif = ?, web_aktif = 1, web_alanlar = ? WHERE id = ?").run(aktif, JSON.stringify(alanlar), b.id);
  const key = s.db.prepare("SELECT web_anahtar AS k FROM chatbots WHERE id = ?").get(b.id).k;
  return { id: b.id, key };
}

// ---------- göç dosyası ----------
test("göç 0057: sözdizimi, iki TEXT NULL sütun, varsayılan NULL; mevcut satırlar etkilenmez; geri alınabilir (DROP COLUMN)", () => {
  const db = freshDb({ on0057: true });
  const uid = kullanici(db, "g@x.co", "pro", "G");
  db.prepare("INSERT INTO chatbots (user_id, ad, web_anahtar, web_alanlar) VALUES (?, 'Eski', 'wk_aaaaaaaaaaaaaaaaaaaaaaaa', '[\"eski.com\"]')").run(uid);
  const once = { ...db.prepare("SELECT * FROM chatbots").get() };
  db.exec(GORULME);
  const sonra = { ...db.prepare("SELECT * FROM chatbots").get() };
  assert.equal(sonra.web_son_gorulme, null);
  assert.equal(sonra.web_son_alan, null);
  for (const [k, v] of Object.entries(once)) assert.deepEqual(sonra[k], v, "değişmemeli: " + k);
  const kol = Object.fromEntries(db.prepare("PRAGMA table_info(chatbots)").all().map(c => [c.name, c]));
  for (const k of ["web_son_gorulme", "web_son_alan"]) {
    assert.equal(kol[k].type, "TEXT", k);
    assert.equal(kol[k].notnull, 0, k);
    assert.equal(kol[k].dflt_value, null, k);
  }
  // yalnız ALTER TABLE ADD COLUMN (tablo yeniden kurulmaz, başka tabloya dokunmaz)
  const sql = GORULME.replace(/--[^\n]*/g, "").trim().split(/;\s*/).filter(Boolean);
  assert.deepEqual(sql, ["ALTER TABLE chatbots ADD COLUMN web_son_gorulme TEXT", "ALTER TABLE chatbots ADD COLUMN web_son_alan TEXT"]);
  // geri alma yorumdaki komutlarla çalışır, satır korunur
  const geri = /Geri alma: ([^\n]+)/.exec(GORULME)[1];
  db.exec(geri);
  const kol2 = db.prepare("PRAGMA table_info(chatbots)").all().map(c => c.name);
  assert.ok(!kol2.includes("web_son_gorulme") && !kol2.includes("web_son_alan"));
  assert.deepEqual({ ...db.prepare("SELECT * FROM chatbots").get() }, once);
});

// ---------- widget /config ----------
test("config: izinli Origin ilk istekte web_son_gorulme (UTC) + web_son_alan (yalnız hostname) yazar", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  assert.deepEqual(s.gor(id), { g: null, a: null });
  const r = await s.config(key);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.aktif, true);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
  assert.equal(s.d1o.yaz, 1);
  // www. ve alt alan adı: izin listesine uyan tam hostname yazılır (yol/sorgu Origin'de zaten yok)
  const s2 = setup();
  const b2 = await botKur(s2, { alanlar: ["*.magaza.com"] });
  await s2.config(b2.key, { origin: "https://shop.magaza.com" });
  assert.deepEqual(s2.gor(b2.id), { g: sqlT(NOW), a: "shop.magaza.com" });
  const s3 = setup();
  const b3 = await botKur(s3);
  await s3.config(b3.key, { origin: "https://WWW.Ornek.com" });
  assert.equal(s3.gor(b3.id).a, null, "Origin büyük harfli ham değer: botOriginIzinli reddeder (u.origin !== origin), yazmaz");
  await s3.config(b3.key, { origin: "https://www.ornek.com" });
  assert.equal(s3.gor(b3.id).a, "www.ornek.com");
  const s4 = setup();
  const b4 = await botKur(s4);
  await s4.config(b4.key, { origin: "https://ornek.com:8443" });
  assert.equal(s4.gor(b4.id).a, "ornek.com", "port yazılmaz, yalnız hostname");
});

test("kısma: 10 dk içinde ikinci istek yazmaz (D1 sorgusu bile yok); 10 dk geçince yeniden yazar", async () => {
  assert.equal(GORULME_DK, 10);
  const s = setup();
  const { id, key } = await botKur(s);
  await s.config(key);
  assert.equal(s.d1o.yaz, 1);
  s.now = NOW + 5 * DK;
  await s.config(key);
  s.now = NOW + 9 * DK + 59e3;
  await s.config(key);
  assert.equal(s.d1o.yaz, 1, "10 dk içinde UPDATE çağrılmaz");
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
  s.now = NOW + 11 * DK;
  await s.config(key);
  assert.equal(s.d1o.yaz, 2);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW + 11 * DK), a: "ornek.com" });
});

test("kısma SQL koşulunda da: satır bayat okunsa (eşzamanlı istek) son 10 dk içindeki değer ezilmez", async () => {
  const s = setup({ d1o: { bayat: true } });
  const { id, key } = await botKur(s);
  s.db.prepare("UPDATE chatbots SET web_son_gorulme = ?, web_son_alan = 'ilk.com' WHERE id = ?").run(sqlT(NOW - 3 * DK), id);
  await s.config(key);
  assert.equal(s.d1o.yaz, 1, "JS denetimi bayat satırla geçti, UPDATE gitti");
  assert.deepEqual(s.gor(id), { g: sqlT(NOW - 3 * DK), a: "ilk.com" }, "SQL koşulu yazmayı engelledi");
  s.now = NOW + 8 * DK; // son yazımdan 11 dk sonra
  await s.config(key);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW + 8 * DK), a: "ornek.com" });
  assert.match(KAYNAK, /WHERE id = \? AND web_anahtar = \? AND \(web_son_gorulme IS NULL OR web_son_gorulme < datetime\(\?, 'unixepoch'\)\)/);
  // eşik tek yerden: SQL'e GORULME_DK'den hesaplanıp bağlanır (ayrı '-10 minutes' sabiti yok)
  assert.ok(!/-10 minutes/.test(KAYNAK.slice(KAYNAK.indexOf("const GORULME_YAZ"), KAYNAK.indexOf("const W_BOT_SEC"))));
  assert.match(KAYNAK, /sn - GORULME_DK \* 60\)/);
});

test("yalnız izinli alan adı: sahte / izinsiz / Origin'siz / http istek yazmaz (403 aynı)", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  for (const o of ["https://kotu.com", "https://ornek.com.kotu.com", "https://kotuornek.com", "http://ornek.com", "null", "https://ornek.com/yol", ""]) {
    const r = await s.config(key, { origin: o });
    assert.equal(r.status, 403, o + " " + r.text);
    assert.deepEqual(r.body, { ok: false, error: "origin" }, o);
  }
  assert.deepEqual(s.gor(id), { g: null, a: null });
  assert.equal(s.d1o.yaz ?? 0, 0);
  // bilinmeyen anahtar
  assert.equal((await s.config("wk_" + "x".repeat(24))).status, 404);
  assert.equal(s.d1o.yaz ?? 0, 0);
});

test("önizleme/test: localhost, 127.0.0.1 ve panel alanı (app.socialmediacorner.co) izinli olsa da yazmaz; OPTIONS yazmaz", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { alanlar: ["localhost", "127.0.0.1", "app.socialmediacorner.co", "ornek.com"] });
  for (const o of ["http://localhost:8080", "http://127.0.0.1:5500", APP]) {
    const r = await s.config(key, { origin: o });
    assert.equal(r.status, 200, o + " izinli, config döner");
    assert.equal(r.body.aktif, true);
  }
  const op = await s.config(key, { method: "OPTIONS" });
  assert.equal(op.status, 204);
  assert.deepEqual(s.gor(id), { g: null, a: null });
  assert.equal(s.d1o.yaz ?? 0, 0);
  await s.config(key);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
  // birim: gorulmeAlani
  assert.equal(gorulmeAlani("https://ornek.com"), "ornek.com");
  assert.equal(gorulmeAlani("https://shop.ornek.com.tr"), "shop.ornek.com.tr");
  for (const o of ["http://ornek.com", "https://localhost", "https://a.localhost", "https://127.0.0.1", "https://10.0.0.2", "https://[::1]", "https://app.socialmediacorner.co", "bozuk", "", null])
    assert.equal(gorulmeAlani(o), null, String(o));
});

test("config yanıtı birebir aynı: yazımlı, kısmalı, göç öncesi ve yazım hatası durumlarında gövde + başlıklar eş", async () => {
  const yanit = async (o) => { const s = setup(o.s); const b = await botKur(s, o.bot); if (o.on) o.on(s, b); const r = await s.config(b.key); return { r, s, b }; };
  const ilk = await yanit({});
  const kisma = await yanit({ on: (s, b) => s.db.prepare("UPDATE chatbots SET web_son_gorulme = ? WHERE id = ?").run(sqlT(NOW - DK), b.id) });
  const onceki = await yanit({ s: { on0057: true } });
  const hata = await yanit({ s: { d1o: { bozUpdate: true } } });
  assert.equal(ilk.r.status, 200);
  for (const x of [kisma, onceki, hata]) {
    assert.equal(x.r.status, 200);
    assert.equal(x.r.text, ilk.r.text);
    assert.deepEqual(x.r.headers, ilk.r.headers);
  }
  assert.deepEqual(Object.keys(ilk.r.body).sort(), ["aktif", "bot", "ok"]);
  assert.deepEqual(Object.keys(ilk.r.body.bot).sort(), ["ad", "dil", "gorunum", "karsilama", "lead"]);
  assert.ok(!/son_gorulme|son_alan/.test(ilk.r.text), "widget yanıtına alan eklenmez");
  assert.equal(hata.s.d1o.yaz, 1, "yazım denendi, hata yutuldu");
  assert.deepEqual(onceki.s.gor ? Object.keys(onceki.s.db.prepare("SELECT * FROM chatbots").get()).filter(k => k.startsWith("web_son")) : [], [], "göç öncesi sütun yok");
  // bot kapalıyken de kod sitede yüklü: yanıt {aktif:false} aynı, görülme yazılır
  const kapali = await yanit({ bot: { aktif: 0 } });
  assert.deepEqual(kapali.r.body, { ok: true, aktif: false });
  assert.deepEqual(kapali.s.gor(kapali.b.id), { g: sqlT(NOW), a: "ornek.com" });
  // widget kodu değişmez: hâlâ yalnız /config okur
  assert.ok(!/son_gorulme|son_alan/.test(WIDGET));
});

test("waitUntil varsa yazım yanıtı beklemez; promise ctx'e verilir ve hata yutulur", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const bekleyen = [];
  const r = await s.config(key, { ctx: { waitUntil: p => bekleyen.push(p) } });
  assert.equal(r.status, 200);
  assert.equal(bekleyen.length, 1);
  await Promise.all(bekleyen);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
  const s2 = setup({ d1o: { bozUpdate: true } });
  const b2 = await botKur(s2);
  const bek2 = [];
  const r2 = await s2.config(b2.key, { ctx: { waitUntil: p => bek2.push(p) } });
  assert.equal(r2.status, 200);
  await assert.doesNotReject(Promise.all(bek2));
});

// ---------- panel GET bot ----------
test("GET bot: salt okunur web_son_gorulme + web_son_alan (null → değer); kayıt gövdesinde gönderilirse reddedilir, değer değişmez", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  let g = await s.call("GET", `/gen/bot/${id}`);
  assert.equal(g.status, 200);
  assert.equal(g.body.bot.web_son_gorulme, null);
  assert.equal(g.body.bot.web_son_alan, null);
  await s.config(key);
  g = await s.call("GET", `/gen/bot/${id}`);
  assert.equal(g.body.bot.web_son_gorulme, sqlT(NOW));
  assert.equal(g.body.bot.web_son_alan, "ornek.com");
  const l = await s.call("GET", "/gen/bot");
  assert.equal(l.body.botlar[0].web_son_alan, "ornek.com", "liste de aynı alanı taşır");
  const k = await s.call("POST", `/gen/bot/${id}`, { body: { surum: g.body.bot.surum, web_son_gorulme: "2020-01-01 00:00:00", web_son_alan: "kotu.com" } });
  assert.equal(k.status, 400);
  assert.equal(k.body.neden, "bilinmeyen");
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
  const u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: g.body.bot.surum, ad: "Yeni ad" } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.ad, "Yeni ad");
  assert.equal(u.body.bot.web_son_gorulme, sqlT(NOW), "kayıt yanıtı da alanı taşır");
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
});

test("göç öncesi: GET bot alanları yok (panel yedek satırı gösterir); config 200 ve yazım denenmez", async () => {
  const s = setup({ on0057: true });
  const { id, key } = await botKur(s);
  const g = await s.call("GET", `/gen/bot/${id}`);
  assert.equal(g.status, 200);
  assert.ok(!("web_son_gorulme" in g.body.bot) && !("web_son_alan" in g.body.bot));
  const r = await s.config(key);
  assert.equal(r.status, 200);
  assert.equal(s.d1o.yaz ?? 0, 0);
  // anahtar yenileme göç öncesi de çalışır
  const y = await s.call("POST", `/gen/bot/${id}/anahtar`, { body: {} });
  assert.equal(y.status, 200, JSON.stringify(y.body));
  assert.match(y.body.anahtar, /^wk_/);
});

test("anahtar yenileme: eski kod artık çalışmaz → görülme sıfırlanır; yanıt biçimi aynı ({ok, anahtar})", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  await s.config(key);
  assert.equal(s.gor(id).a, "ornek.com");
  const y = await s.call("POST", `/gen/bot/${id}/anahtar`, { body: {} });
  assert.equal(y.status, 200);
  assert.deepEqual(Object.keys(y.body).sort(), ["anahtar", "ok"]);
  assert.deepEqual(s.gor(id), { g: null, a: null });
  assert.equal((await s.config(key)).status, 404, "eski anahtar");
  await s.config(y.body.anahtar);
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "ornek.com" });
});

test("inceleme 4: anahtar yenilenirken okunmuş eski anahtarlı istek, sıfırlamadan sonra görülmeyi geri yazamaz (WHERE web_anahtar)", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  // sıra: eski anahtarlı /config satırı okudu → anahtar yenilendi + görülme sıfırlandı → bekleyen yazım şimdi çalışıyor
  const y = await s.call("POST", `/gen/bot/${id}/anahtar`, { body: {} });
  assert.equal(y.status, 200);
  // geciken yazımı eski anahtarla doğrudan GORULME_YAZ ile canlandır: satır yeni anahtarı taşıdığı için 0 satır değişir
  const sql = /const GORULME_YAZ = `([^`]+)`/.exec(KAYNAK)[1];
  const sn = Math.floor(NOW / 1000);
  const ch = s.db.prepare(sql).run(sn, "ornek.com", id, key, sn - GORULME_DK * 60).changes;
  assert.equal(Number(ch), 0);
  assert.deepEqual(s.gor(id), { g: null, a: null });
  // yeni anahtarla yazılır
  assert.equal(Number(s.db.prepare(sql).run(sn, "ornek.com", id, y.body.anahtar, sn - GORULME_DK * 60).changes), 1);
});

test("inceleme 6: görülen alan adı izinli listeden çıkınca kayıt aynı UPDATE'te görülmeyi sıfırlar; listede kalırsa (www/*. dahil) dokunmaz", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { alanlar: ["ornek.com", "diger.com"] });
  await s.config(key, { origin: "https://www.ornek.com" });
  assert.deepEqual(s.gor(id), { g: sqlT(NOW), a: "www.ornek.com" });
  const sur = () => s.db.prepare("SELECT surum FROM chatbots WHERE id = ?").get(id).surum;
  // listede kalıyor (www. eşleşmesi) → dokunulmaz
  let u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: sur(), web: { alanlar: ["ornek.com"] } } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.web_son_alan, "www.ornek.com");
  // *. kuralı da kapsar
  u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: sur(), web: { alanlar: ["*.ornek.com"] } } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.web_son_alan, "www.ornek.com");
  // alanlar dışı kayıt dokunmaz
  u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: sur(), ad: "Yeni" } });
  assert.equal(u.body.bot.web_son_alan, "www.ornek.com");
  // listeden çıktı → sıfır, yanıt da null taşır
  u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: sur(), web: { alanlar: ["diger.com"] } } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.web_son_gorulme, null);
  assert.equal(u.body.bot.web_son_alan, null);
  assert.deepEqual(s.gor(id), { g: null, a: null });
  assert.deepEqual(u.body.bot.web.alanlar, ["diger.com"]);
  // göç öncesi: alan değişikliği kaydı bozulmaz
  const s2 = setup({ on0057: true });
  const b2 = await botKur(s2);
  const u2 = await s2.call("POST", `/gen/bot/${b2.id}`, { body: { surum: s2.db.prepare("SELECT surum FROM chatbots WHERE id = ?").get(b2.id).surum, web: { alanlar: ["diger.com"] } } });
  assert.equal(u2.status, 200, JSON.stringify(u2.body));
});
