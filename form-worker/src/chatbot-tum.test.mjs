// node --test src/chatbot-tum.test.mjs — "Tüm konuşmalar" ucu GET /gen/bot/konusmalar: kullanıcının bütün botlarındaki konuşmalar
// tek listede (chatbot paneli "Tüm konuşmalar" + yönetim "Site sohbetleri"). Sahiplik, süzgeçler, sayfalama, ozet, rota çakışması.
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

const { chatbot, _wYeniSifirla } = await import("./chatbot.js");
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


const tum = (s, q = "", o) => s.call("GET", `/gen/bot/konusmalar${q}`, o);
// doğrudan konuşma ekler (sayfalama için çok satır); updated_at sırası kontrollü
function konusmaEkle(s, botId, { kanal = "web", son_rol = "kullanici", durum = "acik", devir = 0, okunmadi = 1, dk = 0, son = "selam" } = {}) {
  return Number(s.db.prepare(`INSERT INTO bot_conversations (bot_id, kanal, dis_id, mesaj_sayisi, okunmadi, son_mesaj, son_rol, durum, devir, updated_at)
    VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, datetime('now', ?)) RETURNING id`).get(botId, kanal, "d" + Math.random(), okunmadi, son, son_rol, durum, devir, `-${dk} minutes`).id);
}

test("tüm konuşmalar: iki botun konuşmaları tek listede, bot adı + site + satır biçimi; yalnız kendi botları", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const bB = await botKur(s, { token: tok("B") });
  const k1 = (await ziyaretci(s, b1.key)).kid;
  const k2 = (await ziyaretci(s, b2.key, "kargo takip")).kid;
  const kB = (await ziyaretci(s, bB.key)).kid;
  s.db.prepare("UPDATE chatbots SET ad = 'Sales botu', web_alanlar = ? WHERE id = ?").run(JSON.stringify(["salescorner.co", "www.salescorner.co"]), b2.id);
  const r = await tum(s);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  const ids = r.body.konusmalar.map(k => k.id).sort();
  assert.deepEqual(ids, [k1, k2].sort(), "B'nin konuşması dönmez");
  assert.ok(!ids.includes(kB));
  const x = r.body.konusmalar.find(k => k.id === k2);
  assert.equal(x.bot_id, b2.id);
  assert.equal(x.bot_ad, "Sales botu");
  assert.equal(x.bot_site, "salescorner.co", "web_alanlar[0]");
  assert.equal(x.kanal, "web");
  assert.equal(x.durum, "acik");
  for (const a of ["devir", "okunmadi", "son_mesaj", "updated_at", "bekleyen", "ig_pencere"]) assert.ok(a in x, a);
  assert.equal(r.body.devam, null);
  // B kendi listesinde yalnız kendi konuşmasını görür
  const rb = await tum(s, "", { token: tok("B") });
  assert.deepEqual(rb.body.konusmalar.map(k => k.id), [kB]);
  assert.deepEqual(rb.body.ozet.botlar.map(b => b.bot_id), [bB.id]);
});

test("tüm konuşmalar: ?bot= başkasının botu 404, geçersiz 400; kendi botu süzer", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const bB = await botKur(s, { token: tok("B") });
  await ziyaretci(s, b1.key); const k2 = (await ziyaretci(s, b2.key)).kid; await ziyaretci(s, bB.key);
  const r = await tum(s, `?bot=${b2.id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.konusmalar.map(k => k.id), [k2]);
  const yab = await tum(s, `?bot=${bB.id}`);
  assert.equal(yab.status, 404);
  assert.equal(yab.body.error, "bulunamadi");
  assert.equal((await tum(s, "?bot=999999")).status, 404);
  for (const q of ["?bot=abc", "?bot=0", "?bot=-1", "?kanal=sms", "?filtre=hepsi", "?bekleyen=2", "?ofset=x", "?ofset=1001"]) {
    const g = await tum(s, q);
    assert.equal(g.status, 400, q);
    assert.equal(g.body.error, "invalid", q);
  }
});

test("tüm konuşmalar: süzgeçler (kanal, bekleyen, cozuldu, devir, okunmamis) tek bot ucuyla aynı", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const bek = konusmaEkle(s, b1.id, { son_rol: "kullanici", dk: 1 });
  const cevaplandi = konusmaEkle(s, b1.id, { son_rol: "insan", devir: 1, okunmadi: 0, dk: 2 });
  const coz = konusmaEkle(s, b2.id, { son_rol: "kullanici", durum: "cozuldu", okunmadi: 0, dk: 3 });
  const igk = konusmaEkle(s, b2.id, { kanal: "ig", son_rol: "kullanici", dk: 4 });
  const devirBek = konusmaEkle(s, b2.id, { son_rol: "bot", devir: 1, okunmadi: 0, dk: 5 });
  const ids = async q => (await tum(s, q)).body.konusmalar.map(k => k.id);
  assert.deepEqual(await ids(""), [bek, cevaplandi, coz, igk, devirBek], "updated_at DESC");
  assert.deepEqual(await ids("?filtre=bekleyen"), [bek, igk, devirBek]);
  assert.deepEqual(await ids("?bekleyen=1"), [bek, igk, devirBek]);
  assert.deepEqual(await ids("?bekleyen=1&kanal=web"), [bek, devirBek]);
  assert.deepEqual(await ids("?kanal=ig"), [igk]);
  assert.deepEqual(await ids("?filtre=cozuldu"), [coz]);
  assert.deepEqual(await ids("?filtre=devir"), [cevaplandi, devirBek]);
  assert.deepEqual(await ids("?filtre=okunmamis"), [bek, igk]);
  assert.deepEqual(await ids(`?filtre=bekleyen&bot=${b2.id}`), [igk, devirBek]);
  // satır bekleyen bayrağı ve IG penceresi (son_kullanici_at yok → kapalı)
  const l = (await tum(s)).body.konusmalar;
  assert.equal(l.find(k => k.id === bek).bekleyen, true);
  assert.equal(l.find(k => k.id === cevaplandi).bekleyen, false);
  assert.equal(l.find(k => k.id === igk).ig_pencere, false);
  assert.equal(l.find(k => k.id === bek).ig_pencere, null);
  // tek bot ucuyla aynı sonuç
  const tek = (await s.liste(b2.id, "?filtre=bekleyen")).body.konusmalar.map(k => k.id);
  assert.deepEqual(tek, await ids(`?filtre=bekleyen&bot=${b2.id}`));
});

test("tüm konuşmalar: ozet toplam + bot başına döküm (süzgeçten bağımsız, yalnız ilk sayfa), plan dışı bot işaretli", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  s.db.prepare("UPDATE chatbots SET ad = 'Brand', web_alanlar = ? WHERE id = ?").run(JSON.stringify(["brandcorner.co"]), b2.id);
  konusmaEkle(s, b1.id, { okunmadi: 2 });
  konusmaEkle(s, b1.id, { son_rol: "insan", okunmadi: 0 });
  konusmaEkle(s, b2.id, { okunmadi: 3 });
  konusmaEkle(s, b2.id, { son_rol: "bot", devir: 1, okunmadi: 1 });
  konusmaEkle(s, b2.id, { durum: "cozuldu", okunmadi: 0 });
  const r = await tum(s, "?kanal=ig");
  assert.equal(r.body.konusmalar.length, 0);
  assert.equal(r.body.ozet.bekleyen, 3, "süzgeç ozet'i değiştirmez");
  assert.equal(r.body.ozet.okunmamis, 6);
  assert.deepEqual(r.body.ozet.botlar, [
    { bot_id: b1.id, ad: "Test", site: "ornek.com", bekleyen: 1, okunmamis: 2, plan_disi: false, puan_ort: null, puanlanan: 0 },
    { bot_id: b2.id, ad: "Brand", site: "brandcorner.co", bekleyen: 2, okunmamis: 4, plan_disi: false, puan_ort: null, puanlanan: 0 },
  ]);
  // konuşması olmayan bot da dökümde (0) — plan düşünce fazla bot plan_disi
  s.db.prepare("UPDATE users SET plan = 'demo' WHERE id = ?").run(s.A);
  const d = await tum(s);
  assert.equal(d.status, 200, "plan dışı bot konuşmaları okunur (tek bot listesi gibi kapı yok)");
  assert.equal(d.body.konusmalar.length, 5);
  assert.deepEqual(d.body.ozet.botlar.map(b => b.plan_disi), [false, true]);
  // botsuz kullanıcı: boş liste, sıfır ozet
  const bos = await tum(s, "", { token: tok("B") });
  assert.deepEqual(bos.body, { ok: true, konusmalar: [], devam: null, ozet: { bekleyen: 0, okunmamis: 0, botlar: [] } });
});

test("tüm konuşmalar: sayfalama 50'şer, devam ofseti, ozet yalnız ilk sayfada; iki botun satırları karışık sıralı", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const hepsi = [];
  for (let i = 0; i < 56; i++) hepsi.push(konusmaEkle(s, i % 2 ? b2.id : b1.id, { dk: i }));
  const r1 = await tum(s);
  assert.equal(r1.body.konusmalar.length, 50);
  assert.equal(r1.body.devam, 50);
  assert.ok(r1.body.ozet);
  assert.deepEqual(r1.body.konusmalar.map(k => k.id), hepsi.slice(0, 50));
  assert.deepEqual(new Set(r1.body.konusmalar.map(k => k.bot_id)), new Set([b1.id, b2.id]));
  const r2 = await tum(s, "?ofset=50");
  assert.equal(r2.status, 200);
  assert.deepEqual(r2.body.konusmalar.map(k => k.id), hepsi.slice(50));
  assert.equal(r2.body.devam, null);
  assert.equal(r2.body.ozet, undefined);
  const r3 = await tum(s, "?ofset=1000");
  assert.equal(r3.status, 200);
  assert.deepEqual(r3.body.konusmalar, []);
});

test("rota: /gen/bot/konusmalar bot id'si sayılmaz; POST ve alt yol 404, tek bot uçları etkilenmez; oturumsuz 401", async () => {
  const s = setup();
  const b1 = await botKur(s);
  const { kid } = await ziyaretci(s, b1.key);
  const p = await s.call("POST", "/gen/bot/konusmalar", { body: {} });
  assert.equal(p.status, 404);
  assert.equal(p.body.error, "not_found");
  assert.equal((await s.call("GET", "/gen/bot/konusmalar/1")).status, 404);
  assert.equal((await s.call("GET", "/gen/bot/konusmalar/")).status, 200, "sondaki / kırpılır");
  assert.equal((await s.call("GET", `/gen/bot/${b1.id}/konusmalar`)).status, 200);
  assert.equal((await s.call("GET", `/gen/bot/${b1.id}/konusma/${kid}`)).status, 200);
  assert.equal((await s.call("GET", "/gen/bot")).status, 200);
  const anon = await tum(s, "", { token: null });
  assert.equal(anon.status, 401);
  assert.equal((await tum(s, "", { token: tok("Z") })).status, 401);
});

test("tüm konuşmalar: ayrıntı/cevap/devir/durum mevcut tek bot uçlarıyla (bot_id satırdan); başkasının konuşmasına 404", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const { kid } = await ziyaretci(s, b2.key);
  const ilk = (await tum(s)).body.konusmalar.find(k => k.id === kid);
  assert.equal(ilk.bot_id, b2.id);
  assert.equal((await s.call("POST", `/gen/bot/${ilk.bot_id}/konusma/${kid}/devir`, { body: { devir: true } })).status, 200);
  const row = (await tum(s, "?filtre=bekleyen")).body.konusmalar.find(k => k.id === kid);
  assert.ok(row, "devredilen konuşma cevap bekliyor");
  const c = await s.cevap(row.bot_id, kid, "Merhaba, buradayız.");
  assert.equal(c.status, 200);
  const sonra = (await tum(s)).body;
  assert.equal(sonra.konusmalar.find(k => k.id === kid).bekleyen, false);
  assert.equal(sonra.ozet.bekleyen, 0);
  assert.equal((await s.call("POST", `/gen/bot/${row.bot_id}/konusma/${kid}/devir`, { body: { devir: false } })).status, 200);
  assert.equal((await s.durum(row.bot_id, kid, { durum: "cozuldu" })).status, 200);
  assert.deepEqual((await tum(s, "?filtre=cozuldu")).body.konusmalar.map(k => k.id), [kid]);
  // B, A'nın konuşmasını kendi uçlarıyla da göremez
  assert.equal((await s.call("GET", `/gen/bot/${b1.id}/konusma/${kid}`, { token: tok("B") })).status, 404);
});

test("0034 öncesi şema: liste çalışır (ozet yok), bekleyen süzgeci 503 not_ready", async () => {
  const s = setup({ on0034: true });
  const b1 = await botKur(s);
  const { kid } = await ziyaretci(s, b1.key);
  const r = await tum(s);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.konusmalar.map(k => k.id), [kid]);
  assert.equal(r.body.ozet, undefined);
  assert.equal(r.body.konusmalar[0].durum, "acik");
  const b = await tum(s, "?filtre=bekleyen");
  assert.equal(b.status, 503);
  assert.equal(b.body.error, "not_ready");
});

test("tüm konuşmalar: ?ozet=yalniz boş liste + ozet, ?ozet=0 ozet yok, geçersiz 400; lead bayrağı sarmalı sorguda doğru", async () => {
  const s = setup();
  const b1 = await botKur(s), b2 = await botKur(s);
  const k1 = konusmaEkle(s, b1.id, { dk: 1 }), k2 = konusmaEkle(s, b2.id, { dk: 2, son_rol: "insan", okunmadi: 0 });
  s.db.prepare("INSERT INTO bot_leads (bot_id, konusma_id, kanal, ad, eposta) VALUES (?, ?, 'web', 'Ali', 'ali@ornek.com')").run(b2.id, k2);
  const y = await tum(s, "?ozet=yalniz&filtre=bekleyen");
  assert.equal(y.status, 200, JSON.stringify(y.body));
  assert.deepEqual(y.body.konusmalar, []);
  assert.equal(y.body.devam, null);
  assert.equal(y.body.ozet.bekleyen, 1);
  assert.deepEqual(y.body.ozet.botlar.map(b => b.bot_id), [b1.id, b2.id]);
  const z = await tum(s, "?ozet=0");
  assert.equal(z.status, 200);
  assert.equal(z.body.ozet, undefined);
  assert.deepEqual(z.body.konusmalar.map(k => k.id), [k1, k2]);
  const bir = await tum(s, "?ozet=1");
  assert.ok(bir.body.ozet);
  for (const q of ["?ozet=x", "?ozet=2", "?ozet=YALNIZ"]) {
    const g = await tum(s, q);
    assert.equal(g.status, 400, q);
    assert.equal(g.body.error, "invalid", q);
  }
  const l = (await tum(s)).body.konusmalar;
  assert.equal(l.find(k => k.id === k2).lead, true);
  assert.equal(l.find(k => k.id === k1).lead, false);
  // tek bot ucu da aynı sarmalı sorguyu kullanır
  const t = (await s.liste(b2.id)).body.konusmalar;
  assert.equal(t.find(k => k.id === k2).lead, true);
});

test("0034 öncesi şema: ?ozet=yalniz boş liste döner (ozet yok)", async () => {
  const s = setup({ on0034: true });
  await botKur(s);
  const r = await tum(s, "?ozet=yalniz");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, konusmalar: [], devam: null });
});
