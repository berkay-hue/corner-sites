// node --test src/chatbot-puan.test.mjs — site sohbeti puanı (0035): widget ucu POST /bot/w/:key/puan, panel/yönetim konuşma
// nesnelerinde puan, bot listesi özetinde puan_ort/puanlanan, istatistikte puan; göç öncesi uyumluluk (sütun yok → 503 / null).
// D1 yerine node:sqlite; ağ yok.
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
const { BOT_HIZ } = await import("./chatbot-kural.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0018_plans"].map(n => read(`../migrations/${n}.sql`));
const BOT = read("../migrations/0022_chatbot.sql");
const GELEN = read("../migrations/0034_chatbot_gelen.sql");
const PUAN = read("../migrations/0035_chatbot_puan.sql");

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
const NOW = Date.UTC(2026, 11, 12, 9, 0, 0);
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const sqlT = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

// on0035: 0035 öncesi şema (bot tabloları 0022 + 0034'ten; puan/puan_at yok)
function freshDb({ on0035 = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (on0035) {
    db.exec("DROP TABLE IF EXISTS bot_leads; DROP TABLE IF EXISTS bot_messages; DROP TABLE IF EXISTS bot_conversations; DROP TABLE IF EXISTS chatbots;");
    db.exec(BOT);
    db.exec(GELEN);
  } else db.exec(BOT);
  return db;
}
function kullanici(db, email, plan, ch) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok(ch)), id);
  return id;
}
const ENV = { ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000" };

function setup({ on0035 = false } = {}) {
  _wYeniSifirla();
  const db = freshDb({ on0035 });
  const A = kullanici(db, "a@x.co", "pro", "A");
  const B = kullanici(db, "b@x.co", "basic", "B");
  const env = { DB: d1(db), ...ENV };
  const s = { db, env, A, B, now: NOW };
  s.call = async (method, path, { token = tok("A"), body } = {}) => {
    const headers = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) headers["content-length"] = String(Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, APP, {}, { rotaAcik: () => true, now: s.now });
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  s.w = async (key, uc, { method, body, raw, origin = SITE, ip = "203.0.113.7" } = {}) => {
    const headers = {};
    if (origin) headers.origin = origin;
    const text = raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) { headers["content-type"] = "text/plain;charset=UTF-8"; headers["content-length"] = String(Buffer.byteLength(text)); }
    const m = method || (text === undefined ? "GET" : "POST");
    const req = new Request(`https://forms.test/bot/w/${key}/${uc}`, { method: m, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, null, {}, { now: s.now, ip });
    const t = await res.text();
    return { status: res.status, body: t ? JSON.parse(t) : null, headers: res.headers };
  };
  s.puan = (key, oturum, puan, o = {}) => s.w(key, "puan", { body: { oturum, puan }, ...o });
  s.konusma = kid => ({ ...s.db.prepare("SELECT * FROM bot_conversations WHERE id = ?").get(kid) });
  return s;
}

const NIYET = [{ k: "kargo", ad: "Kargo", ornekler: ["kargom nerede", "kargo takip"], cevap: "Kargonuz 2 günde gelir." }];
async function botKur(s, { token = tok("A"), ad = "Test", alan = "ornek.com" } = {}) {
  const b = (await s.call("POST", "/gen/bot", { token, body: { ad, sablon: "bos" } })).body.bot;
  const u = await s.call("POST", `/gen/bot/${b.id}`, { token, body: { surum: b.surum ?? 1, niyetler: NIYET } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1, web_alanlar = ? WHERE id = ?").run(JSON.stringify([alan]), b.id);
  const key = s.db.prepare("SELECT web_anahtar AS k FROM chatbots WHERE id = ?").get(b.id).k;
  return { id: b.id, key };
}
async function ziyaretci(s, key, o = {}) {
  const r = await s.w(key, "mesaj", { body: { metin: "kargom nerede" }, ...o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const kid = Number(s.db.prepare("SELECT id FROM bot_conversations WHERE dis_id = ?").get(r.body.oturum).id);
  return { oturum: r.body.oturum, kid };
}

// ---------- widget ucu ----------
test("puan: geçerli puan kaydedilir {ok, puan}; aynı konuşmada üzerine yazılır; mesaj/okunmadı/updated_at değişmez", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  s.db.prepare("UPDATE bot_conversations SET updated_at = '2026-12-01 10:00:00' WHERE id = ?").run(kid);
  const once = s.konusma(kid);
  assert.equal(once.puan, null);
  assert.equal(once.puan_at, null);
  const r = await s.puan(key, oturum, 4);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, puan: 4 });
  assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  let k = s.konusma(kid);
  assert.equal(k.puan, 4);
  assert.match(k.puan_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.equal(k.updated_at, "2026-12-01 10:00:00", "puan Gelen sırasını değiştirmez");
  assert.equal(k.mesaj_sayisi, once.mesaj_sayisi);
  assert.equal(k.okunmadi, once.okunmadi);
  assert.equal(k.son_mesaj, once.son_mesaj);
  const mesajN = () => Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_messages").get().n);
  const n0 = mesajN();
  // üzerine yazma
  const r2 = await s.puan(key, oturum, 2);
  assert.equal(mesajN(), n0, "puan mesaj yazmaz");
  assert.deepEqual(r2.body, { ok: true, puan: 2 });
  k = s.konusma(kid);
  assert.equal(k.puan, 2);
  for (const p of [1, 5]) assert.deepEqual((await s.puan(key, oturum, p)).body, { ok: true, puan: p });
  assert.equal(s.konusma(kid).puan, 5);
});

test("puan: 0 / 6 / 1.5 / \"3\" / eksik / null / true / -1 → 400 puan; kayıt değişmez", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  for (const p of [0, 6, 1.5, "3", undefined, null, true, -1, [3], { p: 3 }, NaN]) {
    const body = p === undefined ? { oturum } : { oturum, puan: p };
    const r = await s.w(key, "puan", { body });
    assert.equal(r.status, 400, JSON.stringify([p, r.body]));
    assert.deepEqual(r.body, { ok: false, error: "puan" }, JSON.stringify(p));
    assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  }
  assert.equal(s.konusma(kid).puan, null);
  // bozuk gövde mevcut widget davranışı (bad_json)
  const bozuk = await s.w(key, "puan", { raw: "{bozuk" });
  assert.equal(bozuk.status, 400);
  assert.equal(bozuk.body.ok, false);
});

test("puan: oturum yok / biçimsiz / bilinmeyen / başka botun konuşması → 404 oturum; o konuşma değişmez", async () => {
  const s = setup();
  const a1 = await botKur(s, { ad: "Bir" });
  const a2 = await botKur(s, { ad: "İki" });
  const b = await botKur(s, { token: tok("B"), ad: "B botu" });
  const k1 = await ziyaretci(s, a1.key);
  const kb = await ziyaretci(s, b.key, { ip: "203.0.113.9" });
  for (const [key, oturum] of [[a1.key, undefined], [a1.key, "s_kisa"], [a1.key, "s_" + "x".repeat(22)], [a2.key, k1.oturum], [a1.key, kb.oturum]]) {
    const r = await s.w(key, "puan", { body: oturum === undefined ? { puan: 3 } : { oturum, puan: 3 } });
    assert.equal(r.status, 404, JSON.stringify([key, oturum, r.body]));
    assert.deepEqual(r.body, { ok: false, error: "oturum" });
  }
  assert.equal(s.konusma(k1.kid).puan, null);
  assert.equal(s.konusma(kb.kid).puan, null);
  // IG konuşmasının dış kimliği web oturumu gibi kullanılamaz (kanal = 'web')
  const igOturum = "s_" + "i".repeat(22);
  const ig = Number(s.db.prepare("INSERT INTO bot_conversations (bot_id, kanal, dis_id) VALUES (?, 'ig', ?) RETURNING id").get(a1.id, igOturum).id);
  assert.equal((await s.puan(a1.key, igOturum, 3)).status, 404);
  assert.equal(s.konusma(ig).puan, null);
});

test("puan: izinsiz / eksik Origin → 403 origin (\"*\" ile okunur), işlem yok; OPTIONS izinli alanda 204, izinsizde 403", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  for (const origin of ["https://kotu.example", "http://ornek.com", null]) {
    const r = await s.puan(key, oturum, 5, { origin });
    assert.equal(r.status, 403, String(origin));
    assert.deepEqual(r.body, { ok: false, error: "origin" });
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
  }
  assert.equal(s.konusma(kid).puan, null);
  const on = await s.w(key, "puan", { method: "OPTIONS" });
  assert.equal(on.status, 204);
  assert.equal(on.headers.get("access-control-allow-origin"), SITE);
  assert.match(on.headers.get("access-control-allow-methods"), /POST/);
  assert.equal((await s.w(key, "puan", { method: "OPTIONS", origin: "https://kotu.example" })).status, 403);
  // yalnız POST; bilinmeyen anahtar 404
  assert.equal((await s.w(key, "puan")).status, 405);
  assert.equal((await s.puan("wk_" + "z".repeat(24), oturum, 5)).status, 404);
});

test("puan: bot kapalı / web kapalı / deneme bitti → 409 kapali (mevcut davranış), kayıt yok; BOT_ENABLED yok → 503", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  for (const sql of ["UPDATE chatbots SET aktif = 0 WHERE id = ?", "UPDATE chatbots SET web_aktif = 0 WHERE id = ?"]) {
    s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1 WHERE id = ?").run(id);
    s.db.prepare(sql).run(id);
    const r = await s.puan(key, oturum, 5);
    assert.equal(r.status, 409, sql);
    assert.deepEqual(r.body, { ok: false, error: "kapali" });
  }
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1 WHERE id = ?").run(id);
  s.db.prepare("UPDATE users SET plan = 'demo', created_at = '2026-01-01 00:00:00' WHERE id = ?").run(s.A);
  assert.equal((await s.puan(key, oturum, 5)).status, 409);
  assert.equal(s.konusma(kid).puan, null);
  const kapali = { ...s.env, BOT_ENABLED: "0" };
  const req = new Request(`https://forms.test/bot/w/${key}/puan`, { method: "POST", headers: { origin: SITE, "content-type": "text/plain" }, body: JSON.stringify({ oturum, puan: 5 }) });
  const res = await chatbot(req, new URL(req.url), kapali, null, {}, { now: s.now, ip: "203.0.113.7" });
  assert.equal(res.status, 503);
});

test("puan: hız sınırı bot|IP dakika sınırıyla (W_DAKIKA, /mesaj ile ortak) → 429 hiz + retry_after; başka IP etkilenmez", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const { oturum } = await ziyaretci(s, key); // 1 dakika hakkı harcar
  let n = 1, son;
  while (n < BOT_HIZ.W_DAKIKA) { son = await s.puan(key, oturum, 3); assert.equal(son.status, 200, String(n)); n++; }
  const r = await s.puan(key, oturum, 4);
  assert.equal(r.status, 429);
  assert.equal(r.body.error, "hiz");
  assert.equal(r.body.retry_after, 60);
  assert.equal(s.db.prepare("SELECT puan FROM bot_conversations WHERE dis_id = ?").get(oturum).puan, 3, "sınırda yazılmaz");
  assert.equal((await s.puan(key, oturum, 4, { ip: "198.51.100.4" })).status, 200);
  s.now += 61e3;
  assert.equal((await s.puan(key, oturum, 5)).status, 200, "sonraki dakika açılır");
});

// ---------- panel / yönetim API'leri ----------
test("liste / ayrıntı / tüm konuşmalar: puan + puan_at döner (puanlanmamış null); bot listesi özeti puan_ort + puanlanan", async () => {
  const s = setup();
  const b1 = await botKur(s, { ad: "Bir" });
  const b2 = await botKur(s, { ad: "İki" });
  const k1 = await ziyaretci(s, b1.key);
  const k2 = await ziyaretci(s, b1.key, { ip: "203.0.113.8" });
  const k3 = await ziyaretci(s, b1.key, { ip: "203.0.113.10" });
  const k4 = await ziyaretci(s, b2.key, { ip: "203.0.113.11" });
  assert.equal((await s.puan(b1.key, k1.oturum, 5)).status, 200);
  assert.equal((await s.puan(b1.key, k2.oturum, 4, { ip: "203.0.113.8" })).status, 200);
  const l = await s.call("GET", `/gen/bot/${b1.id}/konusmalar`);
  assert.equal(l.status, 200);
  const p = new Map(l.body.konusmalar.map(k => [k.id, k]));
  assert.equal(p.get(k1.kid).puan, 5);
  assert.equal(p.get(k2.kid).puan, 4);
  assert.equal(p.get(k3.kid).puan, null);
  assert.equal(p.get(k3.kid).puan_at, null);
  assert.match(p.get(k1.kid).puan_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  const d = await s.call("GET", `/gen/bot/${b1.id}/konusma/${k1.kid}`);
  assert.equal(d.status, 200);
  assert.equal(d.body.konusma.puan, 5);
  const t = await s.call("GET", "/gen/bot/konusmalar");
  assert.equal(t.status, 200);
  const tp = new Map(t.body.konusmalar.map(k => [k.id, k]));
  assert.equal(tp.get(k1.kid).puan, 5);
  assert.equal(tp.get(k4.kid).puan, null);
  // tüm konuşmalar özeti (yönetim Site sohbetleri çipleri): bot başına puan_ort + puanlanan (botListe ile aynı adlar)
  const to = new Map(t.body.ozet.botlar.map(x => [x.bot_id, x]));
  assert.equal(to.get(b1.id).puan_ort, 4.5);
  assert.equal(to.get(b1.id).puanlanan, 2);
  assert.equal(to.get(b2.id).puan_ort, null);
  assert.equal(to.get(b2.id).puanlanan, 0);
  const ty = await s.call("GET", "/gen/bot/konusmalar?ozet=yalniz");
  assert.equal(new Map(ty.body.ozet.botlar.map(x => [x.bot_id, x])).get(b1.id).puan_ort, 4.5);
  // B kendi listesinde A'nın puanlarını görmez
  const tb = await s.call("GET", "/gen/bot/konusmalar", { token: tok("B") });
  assert.equal(tb.body.konusmalar.length, 0);
  // bot listesi özeti
  const bl = await s.call("GET", "/gen/bot");
  const oz = new Map(bl.body.botlar.map(b => [b.id, b.ozet]));
  assert.equal(oz.get(b1.id).puan_ort, 4.5);
  assert.equal(oz.get(b1.id).puanlanan, 2);
  assert.equal(oz.get(b2.id).puan_ort, null);
  assert.equal(oz.get(b2.id).puanlanan, 0);
  // devir/durum yanıtındaki konuşma nesnesi de puanı taşır
  const dv = await s.call("POST", `/gen/bot/${b1.id}/konusma/${k1.kid}/devir`, { body: { devir: true } });
  assert.equal(dv.body.konusma.puan, 5);
});

test("istatistik: dönemdeki puanlar → puan {ortalama, puanlanan, dagilim}; dönem dışı sayılmaz; yoksa ortalama null", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const bos = await s.call("GET", `/gen/bot/${id}/istatistik?gun=7`);
  assert.equal(bos.status, 200);
  assert.deepEqual(bos.body.puan, { ortalama: null, puanlanan: 0, dagilim: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
  const ks = [];
  for (let i = 0; i < 4; i++) ks.push(await ziyaretci(s, key, { ip: `203.0.113.${20 + i}` }));
  const yaz = (k, p, at) => s.db.prepare("UPDATE bot_conversations SET puan = ?, puan_at = ? WHERE id = ?").run(p, at, k.kid);
  yaz(ks[0], 5, sqlT(NOW - 3600e3));
  yaz(ks[1], 4, sqlT(NOW - 2 * 864e5));
  yaz(ks[2], 4, sqlT(NOW - 3 * 864e5));
  yaz(ks[3], 1, sqlT(NOW - 20 * 864e5)); // 7 gün dışı
  const r7 = await s.call("GET", `/gen/bot/${id}/istatistik?gun=7`);
  assert.deepEqual(r7.body.puan, { ortalama: 4.3, puanlanan: 3, dagilim: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 } });
  const r30 = await s.call("GET", `/gen/bot/${id}/istatistik?gun=30`);
  assert.deepEqual(r30.body.puan, { ortalama: 3.5, puanlanan: 4, dagilim: { 1: 1, 2: 0, 3: 0, 4: 2, 5: 1 } });
  // mevcut alanlar yerinde
  for (const a of ["gun", "gunluk", "toplam", "niyetler", "eslesmeyen", "kota"]) assert.ok(a in r30.body, a);
});

// ---------- ön yüz ↔ worker sözleşmesi ----------
// Panel İstatistik KPI'ı (assets/chatbot.js puanOrt) ve yönetim çipi (assets/smc-admin.js shPuanOrt) gerçek worker yanıtıyla beslenir.
const onYuz = (dosya, ad) => {
  const src = readFileSync(new URL(`../../sites/app.socialmediacorner.co/assets/${dosya}`, import.meta.url), "utf8");
  const m = src.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\n  function `));
  assert.ok(m, `${dosya} ${ad} bulunamadı`);
  return new Function("LOC", `${m[0].replace(/\n  function $/, "")}; return ${ad};`)("tr-TR");
};
test("ön yüz: panel puanOrt istatistik yanıtındaki puan'ı, yönetim shPuanOrt tüm konuşmalar özetini okur (göç öncesi kart yok)", async () => {
  const puanOrt = onYuz("chatbot.js", "puanOrt"), shPuanOrt = onYuz("smc-admin.js", "shPuanOrt");
  const s = setup();
  const { id, key } = await botKur(s);
  const a = await ziyaretci(s, key), b = await ziyaretci(s, key, { ip: "203.0.113.30" });
  assert.equal(puanOrt((await s.call("GET", `/gen/bot/${id}/istatistik?gun=7`)).body), null, "puan yoksa kart yok");
  await s.puan(key, a.oturum, 4);
  await s.puan(key, b.oturum, 5, { ip: "203.0.113.30" });
  assert.deepEqual(puanOrt((await s.call("GET", `/gen/bot/${id}/istatistik?gun=7`)).body), { ort: "4,5", n: 2 });
  const oz = (await s.call("GET", "/gen/bot/konusmalar?ozet=yalniz")).body.ozet.botlar[0];
  assert.equal(shPuanOrt(oz), "4,5");
  const g = setup({ on0035: true });
  const gb = await botKur(g);
  await ziyaretci(g, gb.key);
  assert.equal(puanOrt((await g.call("GET", `/gen/bot/${gb.id}/istatistik?gun=7`)).body), null);
  assert.equal(shPuanOrt((await g.call("GET", "/gen/bot/konusmalar?ozet=yalniz")).body.ozet.botlar[0]), "");
});

// ---------- göç öncesi ----------
test("0035 öncesi şema: /puan 503 not_ready (çökmez); liste/ayrıntı/tüm puan null; bot özeti puan_ort null; istatistik puan null; göç sonra çalışır", async () => {
  const s = setup({ on0035: true });
  const { id, key } = await botKur(s);
  const { oturum, kid } = await ziyaretci(s, key);
  assert.equal("puan" in s.konusma(kid), false, "sütun yok");
  const r = await s.puan(key, oturum, 4);
  assert.equal(r.status, 503);
  assert.deepEqual(r.body, { ok: false, error: "not_ready" });
  assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  // doğrulama yine önce: geçersiz puan 400, yabancı oturum 404 (göç öncesi de)
  assert.equal((await s.puan(key, oturum, 9)).status, 400);
  const l = await s.call("GET", `/gen/bot/${id}/konusmalar`);
  assert.equal(l.status, 200);
  assert.equal(l.body.konusmalar[0].puan, null);
  assert.equal(l.body.konusmalar[0].puan_at, null);
  assert.equal("bekleyen" in (l.body.ozet || {}), true, "0034 özeti etkilenmez");
  const d = await s.call("GET", `/gen/bot/${id}/konusma/${kid}`);
  assert.equal(d.status, 200);
  assert.equal(d.body.konusma.puan, null);
  const t = await s.call("GET", "/gen/bot/konusmalar");
  assert.equal(t.status, 200);
  assert.equal(t.body.konusmalar[0].puan, null);
  assert.ok(t.body.ozet, "tüm konuşmalar özeti göç öncesi de döner");
  assert.equal(t.body.ozet.botlar[0].puan_ort, null);
  assert.equal(t.body.ozet.botlar[0].puanlanan, 0);
  const bl = await s.call("GET", "/gen/bot");
  assert.equal(bl.status, 200);
  assert.equal(bl.body.botlar[0].ozet.puan_ort, null);
  assert.equal(bl.body.botlar[0].ozet.puanlanan, 0);
  const ist = await s.call("GET", `/gen/bot/${id}/istatistik?gun=30`);
  assert.equal(ist.status, 200);
  assert.equal(ist.body.puan, null);
  assert.ok(ist.body.toplam.gelen >= 1, "istatistiğin geri kalanı döner");
  // C8: yeni kurulan botta önceki dönem yok (bot o dönemde yoktu) → onceki gelmez
  assert.ok(!("onceki" in ist.body));
  // C8: bot önceki dönemden eskiyse önceki dönemin puanı da null; önceki toplamlar yine döner
  s.db.prepare("UPDATE chatbots SET created_at = '2020-01-01 00:00:00' WHERE id = ?").run(id);
  const ist2 = await s.call("GET", `/gen/bot/${id}/istatistik?gun=30`);
  assert.equal(ist2.body.puan, null);
  assert.equal(ist2.body.onceki.puan, null);
  assert.equal(ist2.body.onceki.toplam.gelen, 0);
  // göç uygulanır → aynı oturum puanlanır, var olan konuşmalar NULL başlar
  s.db.exec(PUAN);
  assert.equal(s.konusma(kid).puan, null);
  s.now += 61e3;
  const r2 = await s.puan(key, oturum, 4);
  assert.deepEqual(r2.body, { ok: true, puan: 4 });
  assert.equal((await s.call("GET", `/gen/bot/${id}/konusma/${kid}`)).body.konusma.puan, 4);
});

test("göç 0035: CHECK 1–5 dışını reddeder; sqlite_sequence'e yazmaz; başlık yorumu uygulama komutu + yayın sırası içerir", () => {
  const db = freshDb({ on0035: true });
  db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, 'x@x.co', 'x', 'brand', 'x')").run(SMC);
  db.prepare("INSERT INTO chatbots (user_id, ad, web_anahtar) VALUES (1, 'b', 'wk_" + "a".repeat(24) + "')").run();
  db.prepare("INSERT INTO bot_conversations (bot_id, kanal, dis_id) VALUES (1, 'web', 's_1')").run();
  db.exec(PUAN);
  for (const p of [0, 6, -1]) assert.throws(() => db.prepare("UPDATE bot_conversations SET puan = ? WHERE id = 1").run(p), /CHECK/);
  db.prepare("UPDATE bot_conversations SET puan = 3, puan_at = datetime('now') WHERE id = 1").run();
  assert.equal(db.prepare("SELECT puan FROM bot_conversations WHERE id = 1").get().puan, 3);
  assert.doesNotMatch(PUAN, /sqlite_sequence\s*(SET|\()/i);
  assert.doesNotMatch(PUAN.replace(/^--.*$/gm, ""), /sqlite_sequence/i);
  assert.match(PUAN, /npx wrangler d1 migrations apply corner-forms --remote/);
  assert.match(PUAN, /Yayın sırası/);
  // schema.sql ile aynı sütunlar (taze kurulumda da var)
  const taze = freshDb();
  const sut = taze.prepare("PRAGMA table_info(bot_conversations)").all().map(r => r.name);
  assert.ok(sut.includes("puan") && sut.includes("puan_at"));
});
