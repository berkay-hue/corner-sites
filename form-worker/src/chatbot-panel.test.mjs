// node --test src/chatbot-panel.test.mjs — chatbot.js panel uçları: test sohbeti (§7.4), konuşmalar/devir, leadler, istatistik (§7.3, §7.6, §7.7).
// D1 yerine node:sqlite; ağ yok. Düzen chatbot-crud.test.mjs ile aynı.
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

const { chatbot, botAy, istatGunler, cevapla } = await import("./chatbot.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0018_plans"].map(n => read(`../migrations/${n}.sql`));
const BOT = read("../migrations/0022_chatbot.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    // D1 batch gibi: her ifade için results (RETURNING / SELECT satırları) + meta.changes
    _b: () => { const results = db.prepare(sql).all(...args).map(r => ({ ...r })); const c = Number(db.prepare("SELECT changes() AS c").get().c); return { success: true, results, meta: { changes: c } }; },
  });
  const batch = async ss => {
    db.exec("BEGIN");
    try { const out = []; for (const s of ss) out.push(s._b()); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

function freshDb({ bot = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  // schema.sql 0022 tablolarını aynalar (INTEGRASYON); "tablo yok" durumu için onları düşür
  if (bot) db.exec(BOT);
  else db.exec("DROP TABLE IF EXISTS bot_leads; DROP TABLE IF EXISTS bot_messages; DROP TABLE IF EXISTS bot_conversations; DROP TABLE IF EXISTS chatbots;");
  return db;
}
function kullanici(db, email, plan, ch) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok(ch)), id);
  return id;
}
const ENV = { ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000" };

function setup({ db = freshDb(), extra = {}, rota = true } = {}) {
  const A = kullanici(db, "a@x.co", "basic", "A"), B = kullanici(db, "b@x.co", "pro", "B");
  const env = { DB: d1(db), ...ENV, ...extra };
  const io = rota ? { rotaAcik: () => true } : {};
  const call = async (method, path, { token = tok("A"), body, origin = APP, cl } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) headers["content-length"] = String(cl ?? Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, origin, {}, io);
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  return { db, env, call, A, B };
}

const NIYET = [{ k: "kargo", ad: "Kargo", ornekler: ["kargom nerede", "kargo takip"], cevap: "Kargonuz 2 günde gelir." }];
async function botKur(s, ek = {}) {
  const b = (await s.call("POST", "/gen/bot", { body: { ad: "Test", sablon: "bos" } })).body.bot;
  const u = await s.call("POST", `/gen/bot/${b.id}`, { body: { surum: b.surum ?? 1, niyetler: NIYET, ...ek } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  return u.body.bot;
}
const sayi = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);
function konusmaEkle(db, botId, { kanal = "web", dis = "s_1", devir = 0, okunmadi = 0, son = "" } = {}) {
  return Number(db.prepare("INSERT INTO bot_conversations (bot_id, kanal, dis_id, devir, okunmadi, son_mesaj, mesaj_sayisi) VALUES (?, ?, ?, ?, ?, ?, 0)")
    .run(botId, kanal, dis, devir, okunmadi, son).lastInsertRowid);
}
function mesajEkle(db, kid, botId, rol, metin, kaynak = null, niyet = null) {
  return Number(db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak, niyet, butonlar) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(kid, botId, rol, metin, kaynak, niyet, rol === "bot" ? JSON.stringify([{ etiket: "A", hedef: "menu" }]) : null).lastInsertRowid);
}
function leadEkle(db, botId, kid, eposta = "x@y.co") {
  return Number(db.prepare("INSERT INTO bot_leads (bot_id, konusma_id, kanal, ad, eposta) VALUES (?, ?, 'web', 'Ali', ?)")
    .run(botId, kid, eposta).lastInsertRowid);
}

test("test sohbeti: hazır eşleşme, geri dönüş, butonlar, kota + bt, DB'ye mesaj yazılmaz", async () => {
  const s = setup();
  const b = await botKur(s);
  const t = (body) => s.call("POST", `/gen/bot/${b.id}/test`, { body });
  const r = await t({ metin: "kargom nerede" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.cevaplar.length, 1);
  assert.equal(r.body.cevaplar[0].kaynak, "hazir");
  assert.equal(r.body.cevaplar[0].metin, "Kargonuz 2 günde gelir.");
  assert.equal(r.body.eslesme.k, "kargo");
  assert.equal(r.body.devir, false);
  assert.equal(r.body.lead_iste, false);
  assert.equal(r.body.kota.hazir.used, 1);
  assert.equal(r.body.kota.test.used, 1);
  assert.equal("eslesmedi" in r.body, false);

  const g = await t({ metin: "uzay gemisi fiyatı" });
  assert.equal(g.body.cevaplar[0].kaynak, "geri");
  assert.ok(Array.isArray(g.body.cevaplar[0].butonlar));
  assert.equal(g.body.eslesme, null);
  assert.equal(g.body.kota.hazir.used, 1, "geri sayılmaz");
  assert.equal(g.body.kota.test.used, 2);

  const n = await t({ buton: "n:kargo" });
  assert.equal(n.body.cevaplar[0].kaynak, "hazir");
  assert.equal(n.body.eslesme.puan, 1);
  const i = await t({ buton: "insan" });
  assert.equal(i.body.devir, false, "web'de devir e-postadan sonra");
  assert.equal(i.body.lead_mod, "ekip");
  assert.equal(i.body.cevaplar[0].kaynak, "lead");
  const l = await t({ buton: "lead" });
  assert.equal(l.body.lead_iste, true);
  assert.equal(l.body.cevaplar[0].kaynak, "lead");
  const m = await t({ buton: "menu" });
  assert.equal(m.body.cevaplar[0].kaynak, "menu");

  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_messages"), 0);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_conversations"), 0);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_leads"), 0);
});

test("test sohbeti: taslak bindirme, doğrulama hataları, sahiplik", async () => {
  const s = setup();
  const b = await botKur(s);
  const t = (body, o) => s.call("POST", `/gen/bot/${b.id}/test`, { body, ...o });
  const d = await t({ metin: "iade nasıl yapılır", taslak: { niyetler: [{ k: "iade", ad: "İade", ornekler: ["iade nasıl yapılır"], cevap: "14 gün." }] } });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  assert.equal(d.body.eslesme?.k, "iade");
  assert.equal(d.body.cevaplar[0].metin, "14 gün.");
  // kayıtlı bot değişmedi
  const k = await t({ metin: "iade nasıl yapılır" });
  assert.equal(k.body.cevaplar[0].kaynak, "geri");

  const iki = await t({ metin: "a", buton: "menu" });
  assert.equal(iki.status, 400); assert.equal(iki.body.error, "invalid");
  assert.equal((await t({})).status, 400);
  assert.equal((await t({ metin: "   " })).body.alan, "metin");
  const gm = await t({ metin: "a", gecmis: Array.from({ length: 11 }, () => ({ rol: "kullanici", metin: "x" })) });
  assert.equal(gm.status, 400); assert.equal(gm.body.alan, "gecmis"); assert.equal(gm.body.neden, "fazla");
  assert.equal((await t({ metin: "a", gecmis: [{ rol: "x", metin: "y" }] })).body.alan, "gecmis.0");
  assert.equal((await t({ metin: "a", taslak: { mod: "uçan" } })).status, 400);
  assert.equal((await t({ metin: "a" }, { token: tok("B") })).status, 404);
  assert.equal((await s.call("POST", "/gen/bot/99999/test", { body: { metin: "a" } })).status, 404);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/test`)).status, 404);
});

test("test sohbeti: dakikalık hız sınırı → 429 hiz", async () => {
  const s = setup();
  const b = await botKur(s);
  let hiz = null;
  for (let i = 0; i < 45 && !hiz; i++) {
    const r = await s.call("POST", `/gen/bot/${b.id}/test`, { body: { metin: "merhaba" } });
    if (r.status === 429) hiz = r;
  }
  assert.ok(hiz, "429 bekleniyordu");
  assert.equal(hiz.body.error, "hiz");
  assert.equal(hiz.body.retry_after, 60);
});

test("konuşmalar: liste, filtre, ofset, detay okundu, devir, sil", async () => {
  const s = setup();
  const b = await botKur(s), b2 = await botKur(s);
  const k1 = konusmaEkle(s.db, b.id, { dis: "s_1", okunmadi: 3, son: "selam" });
  const k2 = konusmaEkle(s.db, b.id, { kanal: "ig", dis: "123", devir: 1 });
  const kx = konusmaEkle(s.db, b2.id, { dis: "s_x" });
  mesajEkle(s.db, k1, b.id, "kullanici", "selam", "eslesmedi");
  mesajEkle(s.db, k1, b.id, "bot", "Merhaba", "geri");
  const lid = leadEkle(s.db, b.id, k1);

  const l = await s.call("GET", `/gen/bot/${b.id}/konusmalar`);
  assert.equal(l.status, 200, JSON.stringify(l.body));
  assert.equal(l.body.konusmalar.length, 2);
  assert.equal(l.body.devam, null);
  const o1 = l.body.konusmalar.find(x => x.id === k1);
  assert.deepEqual(Object.keys(o1).sort(), ["ad", "bekleyen", "created_at", "devir", "dil", "durum", "id", "ig_pencere", "ig_pencere_bitis", "kanal", "lead", "mesaj_sayisi", "okunmadi", "puan", "puan_at", "son_mesaj", "son_rol", "son_ziyaretci", "updated_at"]);
  assert.equal(o1.lead, true); assert.equal(o1.okunmadi, 3); assert.equal(o1.devir, false);
  assert.equal(l.body.konusmalar.find(x => x.id === k2).lead, false);
  assert.equal("dis_id" in o1, false);
  assert.deepEqual((await s.call("GET", `/gen/bot/${b.id}/konusmalar?filtre=devir`)).body.konusmalar.map(x => x.id), [k2]);
  assert.deepEqual((await s.call("GET", `/gen/bot/${b.id}/konusmalar?filtre=okunmadi`)).body.konusmalar.map(x => x.id), [k1]);
  assert.deepEqual((await s.call("GET", `/gen/bot/${b.id}/konusmalar?kanal=ig`)).body.konusmalar.map(x => x.id), [k2]);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar?kanal=sms`)).body.alan, "kanal");
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar?filtre=x`)).body.alan, "filtre");
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar?ofset=abc`)).body.alan, "ofset");
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar?ofset=1001`)).status, 400);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar?ofset=1`)).body.konusmalar.length, 1);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusmalar`, { token: tok("B") })).status, 404);

  const d = await s.call("GET", `/gen/bot/${b.id}/konusma/${k1}`);
  assert.equal(d.status, 200, JSON.stringify(d.body));
  assert.equal(d.body.konusma.okunmadi, 0);
  assert.deepEqual(d.body.mesajlar.map(m => m.rol), ["kullanici", "bot"]);
  assert.deepEqual(d.body.mesajlar[1].butonlar, [{ etiket: "A", hedef: "menu" }]);
  assert.deepEqual(d.body.mesajlar[0].butonlar, []);
  assert.equal(d.body.lead.id, lid);
  assert.equal(sayi(s.db, "SELECT okunmadi AS n FROM bot_conversations WHERE id = ?", k1), 0);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusma/${kx}`)).status, 404, "başka botun konuşması");
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/konusma/abc`)).status, 404);

  const dv = await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/devir`, { body: { devir: true } });
  assert.equal(dv.status, 200, JSON.stringify(dv.body));
  assert.equal(dv.body.konusma.devir, true);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_messages WHERE konusma_id = ? AND rol = 'sistem' AND metin = 'devir_acildi'", k1), 1);
  await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/devir`, { body: { devir: true } });
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_messages WHERE konusma_id = ? AND rol = 'sistem'", k1), 1, "değişmeyince yeni olay yok");
  const kp = await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/devir`, { body: { devir: false } });
  assert.equal(kp.body.konusma.devir, false);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_messages WHERE konusma_id = ? AND kaynak = 'devir_kapandi'", k1), 1);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/devir`, { body: { devir: "evet" } })).body.alan, "devir");

  const sl = await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/sil`, { body: {} });
  assert.equal(sl.status, 200);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_conversations WHERE id = ?", k1), 0);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_messages WHERE konusma_id = ?", k1), 0);
  assert.equal(s.db.prepare("SELECT konusma_id FROM bot_leads WHERE id = ?").get(lid).konusma_id, null);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/konusma/${k1}/sil`, { body: {} })).status, 404);
});

test("konuşmalar: 50'den fazla → devam", async () => {
  const s = setup();
  const b = await botKur(s);
  for (let i = 0; i < 53; i++) konusmaEkle(s.db, b.id, { dis: "s_" + i });
  const a = await s.call("GET", `/gen/bot/${b.id}/konusmalar`);
  assert.equal(a.body.konusmalar.length, 50); assert.equal(a.body.devam, 50);
  const c = await s.call("GET", `/gen/bot/${b.id}/konusmalar?ofset=50`);
  assert.equal(c.body.konusmalar.length, 3); assert.equal(c.body.devam, null);
});

test("leadler: liste, toplam, durum filtresi, durum güncelle, sil", async () => {
  const s = setup();
  const b = await botKur(s);
  const k = konusmaEkle(s.db, b.id);
  const l1 = leadEkle(s.db, b.id, k, "a@b.co"), l2 = leadEkle(s.db, b.id, null, "c@d.co");
  const r = await s.call("GET", `/gen/bot/${b.id}/leadler`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.toplam, 2); assert.equal(r.body.devam, null);
  assert.deepEqual(r.body.leadler.map(x => x.id), [l2, l1]);
  assert.deepEqual(Object.keys(r.body.leadler[0]).sort(), ["ad", "created_at", "durum", "eposta", "id", "kanal", "konusma_id", "notu", "telefon"]);
  assert.equal(r.body.leadler[0].konusma_id, null); assert.equal(r.body.leadler[1].konusma_id, k);
  const u = await s.call("POST", `/gen/bot/${b.id}/lead/${l1}`, { body: { durum: "islendi" } });
  assert.equal(u.status, 200); assert.equal(u.body.lead.durum, "islendi");
  const f = await s.call("GET", `/gen/bot/${b.id}/leadler?durum=yeni`);
  assert.equal(f.body.toplam, 1); assert.deepEqual(f.body.leadler.map(x => x.id), [l2]);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/leadler?durum=x`)).body.alan, "durum");
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/lead/${l1}`, { body: { durum: "bitti" } })).status, 400);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/lead/${l1}`, { body: { durum: "yeni" }, token: tok("B") })).status, 404);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/lead/99999`, { body: { durum: "yeni" } })).status, 404);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/lead/${l2}/sil`, { body: {} })).status, 200);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/lead/${l2}/sil`, { body: {} })).status, 404);
  assert.equal(sayi(s.db, "SELECT COUNT(*) AS n FROM bot_leads"), 1);
});

test("istatistik: günlük dizi, toplamlar, oran, niyetler, eşleşmeyen, gun doğrulama", async () => {
  const s = setup();
  const b = await botKur(s);
  const k = konusmaEkle(s.db, b.id);
  mesajEkle(s.db, k, b.id, "kullanici", "kargom nerede", null);
  mesajEkle(s.db, k, b.id, "bot", "Kargo…", "hazir", "kargo");
  mesajEkle(s.db, k, b.id, "kullanici", "kargo takip", null);
  mesajEkle(s.db, k, b.id, "bot", "Kargo…", "hazir", "kargo");
  mesajEkle(s.db, k, b.id, "kullanici", "x".repeat(300), "eslesmedi");
  mesajEkle(s.db, k, b.id, "bot", "Anlamadım", "geri");
  mesajEkle(s.db, k, b.id, "sistem", "devir_acildi", "devir_acildi");
  leadEkle(s.db, b.id, k);
  // aralık dışı (eski) kayıt sayılmaz
  s.db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak, created_at) VALUES (?, ?, 'kullanici', 'eski', 'eslesmedi', datetime('now', '-60 days'))").run(k, b.id);

  const r = await s.call("GET", `/gen/bot/${b.id}/istatistik?gun=7`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.gun, 7);
  assert.equal(r.body.gunluk.length, 7);
  const son = r.body.gunluk.at(-1);
  assert.deepEqual(son, { gun: son.gun, gelen: 3, hazir: 2, ai: 0, geri: 1, lead: 1 });
  assert.ok(r.body.gunluk.slice(0, 6).every(g => g.gelen === 0 && g.lead === 0));
  assert.ok(r.body.gunluk[0].gun < son.gun);
  assert.deepEqual(r.body.toplam, { konusma: 1, gelen: 3, hazir: 2, ai: 0, geri: 1, kota: 0, devir: 1, lead: 1, eslesme_orani: 0.667 });
  assert.deepEqual(r.body.niyetler, [{ k: "kargo", ad: "Kargo", n: 2 }]);
  assert.equal(r.body.eslesmeyen.length, 1);
  assert.equal(r.body.eslesmeyen[0].metin.length, 200);
  assert.ok(r.body.kota && r.body.kota.ai);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/istatistik`)).body.gun, 30);
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/istatistik?gun=90`)).body.gunluk.length, 90);
  const g5 = await s.call("GET", `/gen/bot/${b.id}/istatistik?gun=5`);
  assert.equal(g5.status, 400); assert.equal(g5.body.alan, "gun");
  assert.equal((await s.call("GET", `/gen/bot/${b.id}/istatistik`, { token: tok("B") })).status, 404);
});

test("istatGunler: UTC+3 gün sınırı ve alt zaman", () => {
  const now = Date.parse("2026-11-27T22:30:00Z"); // UTC+3 → 28 Kasım 01:30
  const { gunler, alt } = istatGunler(now, 7);
  assert.equal(gunler.length, 7);
  assert.equal(gunler.at(-1), "2026-11-28");
  assert.equal(gunler[0], "2026-11-22");
  assert.equal(alt, "2026-11-21 21:00:00");
});

/* ---------- C8: istatistik önceki dönem kıyası (onceki) ---------- */
const C8_NOW = Date.parse("2026-11-27T22:30:00Z"); // UTC+3 → 28 Kasım 01:30 (bugün yarım gün)
const sqlT = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const msT = t => Date.parse(t.replace(" ", "T") + "Z");
const sn = (t, d) => sqlT(msT(t) + d * 1000); // t ± d saniye
async function istAl(s, id, gun, { token = tok("A"), now = C8_NOW, env = s.env } = {}) {
  const req = new Request(`https://forms.test/gen/bot/${id}/istatistik?gun=${gun}`, { headers: { authorization: `Bearer ${token}` } });
  const res = await chatbot(req, new URL(req.url), env, APP, {}, { rotaAcik: () => true, now });
  return { status: res.status, body: await res.json() };
}
let zSira = 0;
const zKonusma = (db, botId, at) => {
  const k = konusmaEkle(db, botId, { dis: "s_c8_" + ++zSira });
  db.prepare("UPDATE bot_conversations SET created_at = ? WHERE id = ?").run(at, k);
  return k;
};
const zMesaj = (db, kid, botId, rol, kaynak, at, niyet = null) =>
  db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak, niyet, created_at) VALUES (?, ?, ?, 'm', ?, ?, ?)").run(kid, botId, rol, kaynak, niyet, at);
const zLead = (db, botId, kid, at) => db.prepare("UPDATE bot_leads SET created_at = ? WHERE id = ?").run(at, leadEkle(db, botId, kid));
const zPuan = (db, kid, p, at) => db.prepare("UPDATE bot_conversations SET puan = ?, puan_at = ? WHERE id = ?").run(p, at, kid);
// İnceleme 2: onceki yalnız bot önceki dönemin başında varsa gelir; testlerde bot C8_NOW'dan çok önce kurulmuş sayılır
const KURULUS = "2026-01-01 00:00:00";
const botTarih = (db, id, at = KURULUS) => db.prepare("UPDATE chatbots SET created_at = ? WHERE id = ?").run(at, id);
async function c8Bot(s) { const b = await botKur(s); botTarih(s.db, b.id); return b; }
const SIFIR = { konusma: 0, gelen: 0, hazir: 0, ai: 0, geri: 0, kota: 0, devir: 0, lead: 0, eslesme_orani: 0 };
const PUAN_BOS = { ortalama: null, puanlanan: 0, dagilim: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };

test("C8 istatGunler: 7/30/90 — önceki dönem [oncekiAlt, alt), bitişi şimdiki başlangıç, uzunluğu şimdiki dönemle eşit", () => {
  const bek = { 7: ["2026-11-21 21:00:00", "2026-11-15 19:30:00"], 30: ["2026-10-29 21:00:00", "2026-09-30 19:30:00"], 90: ["2026-08-30 21:00:00", "2026-06-02 19:30:00"] };
  for (const gun of [7, 30, 90]) {
    const { gunler, alt, oncekiAlt } = istatGunler(C8_NOW, gun);
    assert.deepEqual([alt, oncekiAlt], bek[gun], String(gun));
    assert.equal(gunler.length, gun);
    // bitiş = şimdiki başlangıç (alt, UTC+3 gün başı); eşit uzunluk: alt − oncekiAlt = now − alt
    assert.equal(msT(alt), Date.parse(gunler[0] + "T00:00:00Z") - 3 * 3600e3);
    assert.equal(msT(alt) - msT(oncekiAlt), C8_NOW - msT(alt), String(gun));
    assert.ok(oncekiAlt < alt);
  }
  // gece yarısı (UTC+3 00:00): şimdiki dönem tam (gun − 1) gün → önceki de
  const gece = Date.parse("2026-11-27T21:00:00Z");
  const g7 = istatGunler(gece, 7);
  assert.deepEqual([g7.alt, g7.oncekiAlt], ["2026-11-21 21:00:00", "2026-11-15 21:00:00"]);
});

test("C8 istatistik: 7/30/90 sınırları — alt anı şimdiki, alt − 1 sn ve oncekiAlt önceki, oncekiAlt − 1 sn hiçbirinde; çakışma yok (90'da onceki yok)", async () => {
  for (const gun of [7, 30, 90]) {
    const s = setup();
    const b = await c8Bot(s);
    const { alt, oncekiAlt } = istatGunler(C8_NOW, gun);
    const kDis = zKonusma(s.db, b.id, sn(oncekiAlt, -1)); // dönem dışı konuşma (mesajların sahibi)
    zKonusma(s.db, b.id, sn(alt, -1)); // önceki
    zKonusma(s.db, b.id, alt); // şimdiki
    zMesaj(s.db, kDis, b.id, "kullanici", null, alt); // şimdiki (sınır)
    zMesaj(s.db, kDis, b.id, "bot", "hazir", sqlT(C8_NOW - 60e3), "kargo"); // şimdiki
    zMesaj(s.db, kDis, b.id, "kullanici", null, sn(alt, -1)); // önceki (sınır)
    zMesaj(s.db, kDis, b.id, "kullanici", "eslesmedi", oncekiAlt); // önceki (başı dahil)
    zMesaj(s.db, kDis, b.id, "bot", "hazir", sn(alt, -1), "kargo"); // önceki
    zMesaj(s.db, kDis, b.id, "bot", "geri", oncekiAlt); // önceki
    zMesaj(s.db, kDis, b.id, "sistem", "devir_acildi", sn(alt, -3600)); // önceki
    zMesaj(s.db, kDis, b.id, "kullanici", "eslesmedi", sn(oncekiAlt, -1)); // hiçbirinde
    zMesaj(s.db, kDis, b.id, "bot", "ai", sn(oncekiAlt, -1)); // hiçbirinde
    zLead(s.db, b.id, kDis, alt); // şimdiki
    zLead(s.db, b.id, kDis, sn(alt, -1)); // önceki
    zLead(s.db, b.id, kDis, sn(oncekiAlt, -1)); // hiçbirinde
    const r = await istAl(s, b.id, gun);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.toplam, { ...SIFIR, konusma: 1, gelen: 1, hazir: 1, lead: 1, eslesme_orani: 1 }, "şimdiki " + gun);
    if (gun === 90) assert.ok(!("onceki" in r.body), "90: önceki dönem saklama süresinin dışında");
    else assert.deepEqual(r.body.onceki.toplam, { ...SIFIR, konusma: 1, gelen: 2, hazir: 1, geri: 1, devir: 1, lead: 1, eslesme_orani: 0.5 }, "önceki " + gun);
    // günlük dizi yalnız şimdiki dönem: alt anındaki mesaj ilk güne düşer, önceki dönem hiçbir güne karışmaz
    assert.equal(r.body.gunluk.length, gun);
    assert.equal(r.body.gunluk[0].gelen, 1);
    assert.equal(r.body.gunluk[0].lead, 1);
    assert.equal(r.body.gunluk.reduce((a, g) => a + g.gelen, 0), r.body.toplam.gelen);
    assert.equal(r.body.gunluk.reduce((a, g) => a + g.hazir + g.geri, 0), r.body.toplam.hazir + r.body.toplam.geri);
    // niyetler / eşleşmeyen yalnız şimdiki dönemden (önceki dönemin eşleşmeyeni listeye girmez)
    assert.deepEqual(r.body.niyetler, [{ k: "kargo", ad: "Kargo", n: 1 }]);
    assert.equal(r.body.eslesmeyen.length, 0);
  }
});

// Eski (C8 öncesi, origin/main f557e70c) sorgu ve hesap — mevcut alanların birebir aynı kaldığını kanıtlamak için başvuru
function eskiIstat(db, id, gunler, alt, adlar) {
  const say = db.prepare(`SELECT date(created_at, '+3 hours') AS g, rol AS r, kaynak AS k, COUNT(*) AS n FROM bot_messages
        WHERE bot_id = ?1 AND created_at >= ?2 GROUP BY g, r, k
      UNION ALL SELECT date(created_at, '+3 hours'), 'lead', NULL, COUNT(*) FROM bot_leads WHERE bot_id = ?1 AND created_at >= ?2
        GROUP BY date(created_at, '+3 hours')
      UNION ALL SELECT NULL, 'konusma', NULL, COUNT(*) FROM bot_conversations WHERE bot_id = ?1 AND created_at >= ?2`).all(id, alt);
  const bos = () => ({ gelen: 0, hazir: 0, ai: 0, geri: 0, lead: 0 });
  const gunluk = new Map(gunler.map(g => [g, { gun: g, ...bos() }]));
  const toplam = { ...SIFIR };
  for (const x of say) {
    const n = Number(x.n) || 0, gk = x.g ? gunluk.get(x.g) : null;
    let alan = null;
    if (x.r === "konusma") { toplam.konusma += n; continue; }
    if (x.r === "lead") alan = "lead";
    else if (x.r === "kullanici") alan = "gelen";
    else if (x.r === "bot" && ["hazir", "ai", "geri", "kota"].includes(x.k)) alan = x.k;
    else if (x.r === "sistem" && x.k === "devir_acildi") alan = "devir";
    if (!alan) continue;
    toplam[alan] += n;
    if (gk && alan in gk) gk[alan] += n;
  }
  const payda = toplam.hazir + toplam.ai + toplam.geri + toplam.kota;
  toplam.eslesme_orani = payda ? Math.round(((toplam.hazir + toplam.ai) / payda) * 1000) / 1000 : 0;
  const niyetler = db.prepare(`SELECT niyet AS k, COUNT(*) AS n FROM bot_messages WHERE bot_id = ? AND rol = 'bot' AND niyet IS NOT NULL
      AND created_at >= ? GROUP BY niyet ORDER BY n DESC, niyet ASC LIMIT 10`).all(id, alt).map(x => ({ k: x.k, ad: adlar[x.k] || x.k, n: Number(x.n) }));
  const eslesmeyen = db.prepare(`SELECT substr(metin, 1, 200) AS metin, created_at FROM bot_messages WHERE bot_id = ? AND rol = 'kullanici'
      AND kaynak = 'eslesmedi' AND created_at >= ? ORDER BY id DESC LIMIT 20`).all(id, alt).map(x => ({ metin: x.metin, created_at: x.created_at }));
  const pr = db.prepare("SELECT puan AS p, COUNT(*) AS n FROM bot_conversations WHERE bot_id = ? AND puan IS NOT NULL AND puan_at >= ? GROUP BY puan").all(id, alt);
  const dagilim = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let pn = 0, pt = 0;
  for (const x of pr) { const p = Number(x.p), k = Number(x.n) || 0; dagilim[p] += k; pn += k; pt += p * k; }
  return { gunluk: [...gunluk.values()], toplam, niyetler, eslesmeyen, puan: { ortalama: pn ? Math.round((pt / pn) * 10) / 10 : null, puanlanan: pn, dagilim } };
}

test("C8 istatistik: mevcut alanlar (gunluk, toplam, niyetler, eslesmeyen, puan) C8 öncesi hesapla birebir aynı; yalnız onceki eklenir", async () => {
  const s = setup();
  const b = await c8Bot(s);
  // 200 gün boyunca sözde rastgele (sabit tohumlu) veri: her kaynak, sistem/insan rolleri, lead, puan
  let tohum = 7;
  const rnd = n => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum % n; };
  const roller = [["kullanici", null], ["kullanici", "eslesmedi"], ["bot", "hazir"], ["bot", "ai"], ["bot", "geri"], ["bot", "kota"], ["sistem", "devir_acildi"], ["insan", null], ["sistem", "devralindi"]];
  for (let i = 0; i < 400; i++) {
    const at = sqlT(C8_NOW - rnd(200 * 24) * 3600e3 - rnd(3600) * 1000);
    const k = zKonusma(s.db, b.id, at);
    for (let j = 0; j < 3; j++) { const [r, kn] = roller[rnd(roller.length)]; zMesaj(s.db, k, b.id, r, kn, sqlT(msT(at) + j * 61e3), r === "bot" && kn === "hazir" ? ["kargo", "fiyat"][rnd(2)] : null); }
    if (rnd(4) === 0) zLead(s.db, b.id, k, sqlT(msT(at) + 300e3));
    if (rnd(3) === 0) zPuan(s.db, k, 1 + rnd(5), sqlT(msT(at) + 600e3));
  }
  for (const gun of [7, 30, 90]) {
    const { gunler, alt } = istatGunler(C8_NOW, gun);
    const r = await istAl(s, b.id, gun);
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.body).sort(), ["eslesmeyen", "gun", "gunluk", "kota", "niyetler", "ok", ...(gun === 90 ? [] : ["onceki"]), "puan", "toplam"]);
    const eski = eskiIstat(s.db, b.id, gunler, alt, { kargo: "Kargo" });
    assert.deepEqual(r.body.gunluk, eski.gunluk, "gunluk " + gun);
    assert.deepEqual(r.body.toplam, eski.toplam, "toplam " + gun);
    assert.deepEqual(r.body.niyetler, eski.niyetler, "niyetler " + gun);
    assert.deepEqual(r.body.eslesmeyen, eski.eslesmeyen, "eslesmeyen " + gun);
    assert.deepEqual(r.body.puan, eski.puan, "puan " + gun);
    if (gun === 90) continue; // saklama: 90'da onceki yok (ayrı test)
    assert.ok(r.body.toplam.gelen > 0 && r.body.onceki.toplam.gelen > 0, "iki dönemde de veri var " + gun);
    // onceki: aynı anahtarlar; aynı hesap önceki aralıkta (başvuru: [oncekiAlt, alt) için eski hesabın farkı)
    assert.deepEqual(Object.keys(r.body.onceki).sort(), ["puan", "toplam"]);
    assert.deepEqual(Object.keys(r.body.onceki.toplam), Object.keys(r.body.toplam));
    assert.deepEqual(Object.keys(r.body.onceki.puan), Object.keys(r.body.puan));
  }
});

test("C8 istatistik: önceki dönem toplamı = [oncekiAlt, alt) aralığındaki satırlar (bağımsız sayım); oran ve puan ortalaması aynı formülle", async () => {
  const s = setup();
  const b = await c8Bot(s);
  const { alt, oncekiAlt } = istatGunler(C8_NOW, 30);
  const k = zKonusma(s.db, b.id, sn(alt, -86400));
  for (const [r, kn] of [["kullanici", null], ["bot", "hazir"], ["bot", "hazir"], ["bot", "ai"], ["bot", "geri"], ["bot", "kota"], ["kullanici", "eslesmedi"]]) zMesaj(s.db, k, b.id, r, kn, sn(alt, -7200));
  // önceki dönem puanları: 5 (sınırda, dahil) + 4 + 4 → 4,3; şimdiki: 2; dönem dışı 1 sayılmaz
  const k2 = zKonusma(s.db, b.id, sn(alt, -86400)), k3 = zKonusma(s.db, b.id, sn(alt, -86400)), k4 = zKonusma(s.db, b.id, alt), k5 = zKonusma(s.db, b.id, sn(oncekiAlt, -10));
  zPuan(s.db, k, 5, oncekiAlt); zPuan(s.db, k2, 4, sn(alt, -1)); zPuan(s.db, k3, 4, sn(alt, -500)); zPuan(s.db, k4, 2, alt); zPuan(s.db, k5, 1, sn(oncekiAlt, -1));
  const r = await istAl(s, b.id, 30);
  // 2 hazır + 1 AI / (2 + 1 + 1 geri + 1 kota) = 0,6
  assert.deepEqual(r.body.onceki.toplam, { ...SIFIR, konusma: 3, gelen: 2, hazir: 2, ai: 1, geri: 1, kota: 1, eslesme_orani: 0.6 });
  assert.deepEqual(r.body.onceki.puan, { ortalama: 4.3, puanlanan: 3, dagilim: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 } });
  assert.deepEqual(r.body.puan, { ortalama: 2, puanlanan: 1, dagilim: { 1: 0, 2: 1, 3: 0, 4: 0, 5: 0 } });
  assert.deepEqual(r.body.toplam, { ...SIFIR, konusma: 1 });
});

test("C8 istatistik: önceki dönem boşsa onceki sıfırlar + puan ortalaması null (alan yine döner); hiç veri yoksa iki dönem de boş", async () => {
  const s = setup();
  const b = await c8Bot(s);
  const bos = await istAl(s, b.id, 7);
  assert.deepEqual(bos.body.onceki, { toplam: SIFIR, puan: PUAN_BOS });
  assert.deepEqual(bos.body.toplam, SIFIR);
  assert.deepEqual(bos.body.puan, PUAN_BOS);
  const k = zKonusma(s.db, b.id, sqlT(C8_NOW - 3600e3));
  zMesaj(s.db, k, b.id, "kullanici", null, sqlT(C8_NOW - 3600e3));
  zMesaj(s.db, k, b.id, "bot", "hazir", sqlT(C8_NOW - 3600e3));
  zPuan(s.db, k, 5, sqlT(C8_NOW - 3000e3));
  for (const gun of [7, 30, 90]) {
    const r = await istAl(s, b.id, gun);
    if (gun === 90) assert.ok(!("onceki" in r.body));
    else assert.deepEqual(r.body.onceki, { toplam: SIFIR, puan: PUAN_BOS }, String(gun));
    assert.equal(r.body.toplam.konusma, 1);
    assert.equal(r.body.puan.ortalama, 5);
  }
});

test("C8 istatistik: sahiplik — başkasının botu 404 (onceki sızmaz); başka botun önceki dönem satırları sayılmaz", async () => {
  const s = setup();
  const a = await c8Bot(s);
  const bb = (await s.call("POST", "/gen/bot", { token: tok("B"), body: { ad: "B", sablon: "bos" } })).body.bot;
  botTarih(s.db, bb.id);
  const { alt } = istatGunler(C8_NOW, 7);
  const kb = zKonusma(s.db, bb.id, sn(alt, -60));
  zMesaj(s.db, kb, bb.id, "kullanici", null, sn(alt, -60));
  zLead(s.db, bb.id, kb, sn(alt, -60));
  zPuan(s.db, kb, 3, sn(alt, -60));
  const yabanci = await istAl(s, bb.id, 7);
  assert.equal(yabanci.status, 404);
  assert.ok(!("onceki" in yabanci.body) && !("toplam" in yabanci.body));
  const ra = await istAl(s, a.id, 7);
  assert.deepEqual(ra.body.onceki, { toplam: SIFIR, puan: PUAN_BOS });
  const rb = await istAl(s, bb.id, 7, { token: tok("B") });
  assert.deepEqual(rb.body.onceki.toplam, { ...SIFIR, konusma: 1, gelen: 1, lead: 1 });
  assert.equal(rb.body.onceki.puan.ortalama, 3);
});

test("C8 istatistik: ek sorgu yok (aynı 4 istatistik ifadesi), hepsi SELECT, D1'e yazma yok; sorgular aralık sınırlı", async () => {
  const s = setup();
  const b = await c8Bot(s);
  const sqller = [];
  const db = s.env.DB;
  const izle = { prepare: sql => { sqller.push(sql); return db.prepare(sql); }, batch: ss => db.batch(ss) };
  const once = Number(s.db.prepare("SELECT total_changes() AS n").get().n);
  const r = await istAl(s, b.id, 30, { env: { ...s.env, DB: izle } });
  assert.equal(r.status, 200);
  assert.equal(Number(s.db.prepare("SELECT total_changes() AS n").get().n), once, "yazma yok");
  for (const q of sqller) assert.match(q.trim(), /^SELECT\b/i, q.slice(0, 60));
  const ist = sqller.filter(q => /bot_messages|puan_at/.test(q));
  assert.equal(ist.length, 4, "say + niyet + eşleşmeyen + puan (C8 öncesiyle aynı sayı)");
  // önceki dönem say ve puan sorgularının içinde: alt sınır ?3 (oncekiAlt), sınıflama CASE/karşılaştırma ile
  const say = ist.find(q => /'konusma'/.test(q)), puan = ist.find(q => /puan_at/.test(q));
  assert.match(say, /bot_messages WHERE bot_id = \?1 AND created_at >= \?3/);
  assert.equal((say.match(/created_at >= \?3/g) || []).length, 3, "üç tablo da aralıkla sınırlı");
  assert.match(puan, /puan_at >= \?3/);
});

// İnceleme 1 + 2: istatistik ifadelerinin bağlanan parametreleri (?3 = önceki dönemin başı ya da kıyas yoksa alt)
function bagIzle(s) {
  const binds = [], db = s.env.DB;
  const DB = { prepare: sql => { const st = db.prepare(sql); return { bind: (...a) => { binds.push({ sql, a }); return st.bind(...a); }, first: (...a) => st.first(...a), all: (...a) => st.all(...a), run: (...a) => st.run(...a) }; },
    batch: ss => db.batch(ss) };
  return { binds, env: { ...s.env, DB } };
}
const ucuncu = (binds, re) => binds.find(x => re.test(x.sql))?.a[2];

test("C8 inceleme 1: 90 günde onceki yok — önceki dönem (90–180 gün önce) mesaj/konuşma saklama süresinin (90 gün) dışında; önceki aralık taranmaz", async () => {
  const s = setup();
  const b = await c8Bot(s);
  const g90 = istatGunler(C8_NOW, 90), g30 = istatGunler(C8_NOW, 30);
  // önceki 90 günlük dönemde yalnız lead kalmış (365 gün saklanır), mesajlar silinmiş: eskiden "Konuşma +%9.833" gibi sahte kıyas çıkardı
  const k = zKonusma(s.db, b.id, sn(g90.alt, -86400));
  zLead(s.db, b.id, k, sn(g90.alt, -86400));
  zMesaj(s.db, k, b.id, "kullanici", null, sqlT(C8_NOW - 3600e3));
  const iz = bagIzle(s);
  const r = await istAl(s, b.id, 90, { env: iz.env });
  assert.equal(r.status, 200);
  assert.ok(!("onceki" in r.body));
  assert.deepEqual(r.body.toplam, { ...SIFIR, gelen: 1 }, "şimdiki dönem aynen");
  // kıyas yoksa ?3 = alt: önceki aralık boş, C8 öncesiyle aynı satırlar okunur
  assert.equal(ucuncu(iz.binds, /'konusma'/), g90.alt);
  assert.equal(ucuncu(iz.binds, /puan_at/), g90.alt);
  // 30 günde önceki dönem (≈ 30–60 gün önce) saklama içinde: ?3 = oncekiAlt, onceki gelir
  const iz30 = bagIzle(s);
  const r30 = await istAl(s, b.id, 30, { env: iz30.env });
  assert.ok("onceki" in r30.body);
  assert.equal(ucuncu(iz30.binds, /'konusma'/), g30.oncekiAlt);
  assert.equal(ucuncu(iz30.binds, /puan_at/), g30.oncekiAlt);
  // saklama süresi sabiti temizlik sorgularıyla eş (biri değişirse kıyas sınırı da değişmeli)
  const kaynak = readFileSync(new URL("./chatbot.js", import.meta.url), "utf8");
  assert.match(kaynak, /const BOT_SAKLAMA_GUN = 90;/);
  assert.match(kaynak, /bot_messages WHERE created_at < datetime\('now', '-90 days'\)/);
  assert.match(kaynak, /bot_conversations WHERE updated_at < datetime\('now', '-90 days'\)/);
});

test("C8 inceleme 2: bot önceki dönemin ortasında kurulduysa onceki yok (kısa dönem kıyası şişirmesin); dönemin başında ya da önce kurulduysa var", async () => {
  const s = setup();
  const b = await c8Bot(s);
  const g30 = istatGunler(C8_NOW, 30), g7 = istatGunler(C8_NOW, 7);
  const k = zKonusma(s.db, b.id, sn(g30.alt, -3600));
  zMesaj(s.db, k, b.id, "kullanici", null, sn(g30.alt, -3600));
  // 35 gün önce kurulmuş bot: önceki 30 günün yalnız ~5 gününde vardı
  botTarih(s.db, b.id, sn(g30.oncekiAlt, 1));
  const r = await istAl(s, b.id, 30);
  assert.equal(r.status, 200);
  assert.ok(!("onceki" in r.body), "kuruluş oncekiAlt'tan 1 sn sonra → yok");
  assert.equal(r.body.toplam.konusma, 0, "şimdiki dönem aynen");
  // aynı bot 7 günde: önceki 7 günün tamamında vardı → kıyas var
  assert.ok("onceki" in (await istAl(s, b.id, 7)).body);
  assert.ok(g7.oncekiAlt > sn(g30.oncekiAlt, 1));
  // tam oncekiAlt anında kurulmuş → önceki dönem eksiksiz, kıyas var
  botTarih(s.db, b.id, g30.oncekiAlt);
  const r2 = await istAl(s, b.id, 30);
  assert.deepEqual(r2.body.onceki.toplam, { ...SIFIR, konusma: 1, gelen: 1 });
});

test("yol: bilinmeyen alt yollar → 404 not_found", async () => {
  const s = setup();
  const b = await botKur(s);
  for (const p of ["konusma", "konusma/1/x/y", "lead/abc", "istatistikler", "konusma/0"])
    assert.equal((await s.call("GET", `/gen/bot/${b.id}/${p}`)).status, 404, p);
  assert.equal((await s.call("POST", `/gen/bot/${b.id}/konusmalar`, { body: {} })).status, 404);
});
