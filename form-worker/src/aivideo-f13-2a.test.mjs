// node --test src/aivideo-f13-2a.test.mjs — F13-2a AI Video puandan öğrenme: temel veri (isteme etkisi yok).
// Plan ~/smc-ai-video/F13-2-PLAN.md "F13-2a". Kapsam: 0042 yalnız ekleme, göç öncesi geri düşüş, ip_iz (ham IP yok), kol/kabuk,
// bayrak okuma (tavanDurum tek sorgu), yönetim bayrak doğrulaması, bayrak 0 iken üretim girdilerinin bayt-aynı anlık görüntüsü,
// genişletilmiş uygunluk (JS = SQL), bağımsız kaynak, cron temizliği, export/hesap silme, not_metin sızmaz, satır ve bütçe sınırları.
// D1 yerine node:sqlite; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, pbkdf2Sync } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const AVM = await import("./aivideo.js");
const { generate } = await import("./generate.js");
const { platform, ipNet } = await import("./platform.js");
const OG = await import("./aivideo-puan-ogren.js");
const { kutuphaneSec, yarMesajVeri } = await import("./aivideo-sahne.js");
const { gorselSec } = await import("./aivideo-gorsel-dil.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const M0042 = M("0042_aivideo_puan_ogren");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);
const kodsuz = s => s.replace(/^\s*--.*$/gm, "").replace(/--[^\n]*/g, "");
const yorumsuzJs = s => s.replace(/^\s*\/\/.*$/gm, "");

function d1(db, c = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    c.n += list.length;
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
        const i = p.run(...s.args);
        return { results: [], success: true, meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const sha = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise, D=4 demo, T=5 demo (20 gün önce), P=6 pro
// og: 0042 uygulanır mı; dogrula: 0023 + 0024 (email_verified, ip_bans) uygunluk testi için
function freshDb({ og = true, dogrula = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  for (const n of ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan"]) db.exec(M(n));
  if (og) db.exec(M0042);
  if (dogrula) { db.exec(M("0023_email_verify")); db.exec(M("0024_ipban_maillog")); }
  const u = (ch, plan, created = "datetime('now')") => {
    const id = Number(db.prepare(`INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, ${created})`)
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise"); u("D", "demo"); u("T", "demo", "datetime('now', '-20 days')"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const n = (db, sql, ...a) => Number(one(db, sql, ...a)?.n ?? 0);
const ayar = (db, k, v) => db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, 1) ON CONFLICT (anahtar) DO UPDATE SET deger = excluded.deger").run(k, v);

const IP = "203.0.113.7";
async function call(db, path, body, { who = "A", env = {} } = {}) {
  const e = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", ...env };
  const f = async () => { throw new Error("beklenmeyen fetch"); };
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json() };
}
let pN = 0;
const proje = () => `og-proje-${String(++pN).padStart(6, "0")}`;
const gorsel = (db, uid, p) =>
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?, ?, 'hy', 'yaratici', 7, NULL, 'abcd', NULL, ?)")
    .run(uid, p, Date.now());
const kod = (db, uid, p, sahne_i) =>
  Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at)
    VALUES (?, ?, ?, 'par', 'llm', NULL, 'y.kod()', 7, 'cizildi', ?)`).run(uid, p, sahne_i, Date.now()).lastInsertRowid);
const pu = (db, o, opt = {}) => call(db, "/gen/aivideo", { mod: "puan", ...o }, { who: "A", ...opt });
const satir = (db, uid, p, hedef) => one(db, "SELECT * FROM aivideo_puan WHERE user_id = ? AND proje_id = ? AND hedef = ?", uid, p, hedef);

const b64u = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function pcall(db, method, path, { who = "B", body, origin = APP } = {}) {
  const headers = { "cf-connecting-ip": "10.0.0.1" };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  if (body) headers["content-type"] = "application/json";
  const req = new Request(`https://forms.test${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, origin, async () => {});
  return { status: res.status, body: await res.json() };
}
const istGun = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const VARSAYILAN = { puan_kutuphane: 0, puan_ornek: 0, puan_agirlik: 0, puan_rapor: 0, puan_kontrol_pay: 20 };

// ---- göç 0042 ----
test("0042 yalnız ekleme: tek ALTER (ADD COLUMN) + CREATE TABLE/INDEX; DROP/UPDATE/DELETE/INSERT/AUTOINCREMENT/sqlite_sequence yok; 0041 sonrası uygulanır", () => {
  const k = kodsuz(M0042);
  const deyim = k.split(";").map(s => s.trim().replace(/\s+/g, " ")).filter(Boolean);
  for (const d of deyim) assert.match(d, /^(ALTER TABLE aivideo_puan ADD COLUMN ip_iz TEXT|CREATE TABLE IF NOT EXISTS |CREATE INDEX IF NOT EXISTS )/, d.slice(0, 80));
  assert.equal(deyim.filter(d => d.startsWith("ALTER")).length, 1);
  assert.ok(!/\b(DROP|UPDATE|DELETE|INSERT|REPLACE|AUTOINCREMENT)\b/i.test(k));
  assert.ok(!/sqlite_sequence/i.test(k));
  assert.ok(!/not_metin/i.test(k), "not_metin yeni tablolara girmez");
  // 0041'den sonra: var olan satırlar ve sütunlar korunur
  const db = freshDb({ og: false });
  db.prepare("INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, not_metin, day, created_at, updated_at) VALUES (1, 'p', 'film', -1, 4, 'not', 'd', 1, 1)").run();
  const once = one(db, "SELECT * FROM aivideo_puan");
  db.exec(M0042);
  const sonra = one(db, "SELECT * FROM aivideo_puan");
  assert.deepEqual({ ...sonra, ip_iz: undefined }, { ...once, ip_iz: undefined });
  assert.equal(sonra.ip_iz, null);
  const tablolar = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(r => r.name);
  for (const t of ["aivideo_puan_ozet", "aivideo_puan_ornek", "aivideo_ornek_iz", "aivideo_puan_rapor", "aivideo_kural_aday"]) assert.ok(tablolar.includes(t), t);
  // CHECK kısıtları
  assert.throws(() => db.prepare("INSERT INTO aivideo_puan_ozet (tur, deger, hafta, updated_at) VALUES ('yok', 'x', 'w', 1)").run());
  assert.throws(() => db.prepare("INSERT INTO aivideo_puan_ornek (kod_id, aile, kod_kisa, durum, eklendi) VALUES (1, 'k3', 'x', 'sil', 1)").run());
  assert.throws(() => db.prepare("INSERT INTO aivideo_ornek_iz (kod_id, user_id, ornek_kod_id, kip, created_at) VALUES (1, 1, 1, 'kapali', 1)").run());
  assert.throws(() => db.prepare("INSERT INTO aivideo_kural_aday (hafta, etiket, yon, durum, created_at) VALUES ('w', 'e', 'art', 'olmaz', 1)").run());
  db.prepare("INSERT INTO aivideo_kural_aday (hafta, etiket, yon, created_at) VALUES ('w', 'e', 'art', 1)").run();
  assert.equal(one(db, "SELECT durum FROM aivideo_kural_aday").durum, "bekliyor");
  const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all().map(r => r.name);
  for (const i of ["aivideo_puan_ornek_durum", "aivideo_ornek_iz_user", "aivideo_kural_aday_hafta", "aivideo_puan_guncel"]) assert.ok(idx.includes(i), i);
  assert.equal(n(db, "SELECT COUNT(*) n FROM sqlite_master WHERE name = 'sqlite_sequence' AND sql LIKE '%kural%'"), 0);
});

// ---- puan yazımı: ip_iz + geri düşüş ----
test("puan: 0042 ile ip_iz = sha256(GEN_SALT|puan-ip-iz-v1|/24)[:12], ham IP satırda yok; 0042 öncesi 200 ve eski yazım", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 1, p);
  let r = await pu(db, { proje_id: p, hedef: "film", yildiz: 4, not: "iyi" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s = satir(db, 1, p, "film");
  assert.equal(ipNet(IP), "203.0.113.");
  assert.equal(s.ip_iz, sha(`s|puan-ip-iz-v1|${ipNet(IP)}`).slice(0, 12));
  assert.match(s.ip_iz, /^[0-9a-f]{12}$/);
  assert.ok(!JSON.stringify(s).includes("203.0.113"), "ham IP/önek satırda yok");
  // GEN_SALT boşsa üretim yolu zaten not_ready (503) döner; ipIz'in null davranışı aşağıdaki birim testte
  // 0042 öncesi: sütun yok, 16 sütunlu yazım
  const eski = freshDb({ og: false }), p3 = proje();
  gorsel(eski, 1, p3);
  r = await pu(eski, { proje_id: p3, hedef: "film", yildiz: 5 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const se = satir(eski, 1, p3, "film");
  assert.equal(se.yildiz, 5);
  assert.ok(!("ip_iz" in se));
});

test("ipIz: aynı /24 ve aynı /48 aynı iz, farklı ağ farklı; tuz ya da önek yoksa null", async () => {
  const env = { GEN_SALT: "tuz" };
  const v4a = await OG.ipIz(env, ipNet("198.51.100.4")), v4b = await OG.ipIz(env, ipNet("198.51.100.250")), v4c = await OG.ipIz(env, ipNet("198.51.101.4"));
  assert.equal(v4a, v4b);
  assert.notEqual(v4a, v4c);
  const v6a = await OG.ipIz(env, ipNet("2001:db8:1:2::5")), v6b = await OG.ipIz(env, ipNet("2001:db8:1:ffff::9")), v6c = await OG.ipIz(env, ipNet("2001:db8:2:2::5"));
  assert.ok(v6a);
  assert.equal(v6a, v6b);
  assert.notEqual(v6a, v6c);
  assert.notEqual(await OG.ipIz({ GEN_SALT: "baska" }, ipNet("198.51.100.4")), v4a, "tuz izi değiştirir");
  for (const e of [{}, { GEN_SALT: "" }, { GEN_SALT: null }, null]) assert.equal(await OG.ipIz(e, "198.51.100."), null);
  for (const net of [null, undefined, "", 7]) assert.equal(await OG.ipIz(env, net), null);
  assert.equal(await OG.ipIz(env, ipNet("bozuk")), null);
});

test("kol deterministik (h16 % 100 < pay), pay 0 hep o, pay 100 hep k; kabukAd beyaz liste; surum'a kabuk + kol, pay llm_ayar'dan", async () => {
  for (const p of ["og-proje-a1", "og-proje-b2", "og-proje-c3"]) {
    const beklenen = BigInt("0x" + sha(p).slice(0, 16)) % 100n < 20n ? "k" : "o";
    assert.equal(await OG.kol(p), beklenen);
    assert.equal(await OG.kol(p), await OG.kol(p));
    assert.equal(await OG.kol(p, 0), "o");
    assert.equal(await OG.kol(p, 100), "k");
  }
  let k = 0;
  for (let i = 0; i < 400; i++) if (await OG.kol(`kol-dagilim-${i}`) === "k") k++;
  assert.ok(k > 40 && k < 130, `pay 20 → ~%20 (${k}/400)`);
  for (const [v, b] of [[3, "k3"], [5, "k5"], ["k3", "k3"], ["k5", "k5"], [2, null], ["3", null], ["k4", null], [null, null], [undefined, null], [{}, null]]) assert.equal(OG.kabukAd(v), b, String(v));
  // uçtan: kabuk 3 → k3, geçersiz kabuk 400 değil; pay 0 → kol o
  const db = freshDb(), p = proje(), p2 = proje();
  gorsel(db, 1, p); gorsel(db, 1, p2);
  let r = await pu(db, { proje_id: p, hedef: "film", yildiz: 4, kabuk: 3 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.entries(JSON.parse(satir(db, 1, p, "film").surum)).slice(-2), [["kabuk", "k3"], ["kol", await OG.kol(p)]]);
  ayar(db, "puan_kontrol_pay", "0");
  r = await pu(db, { proje_id: p2, hedef: "film", yildiz: 4, kabuk: "<script>" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.entries(JSON.parse(satir(db, 1, p2, "film").surum)).slice(-2), [["kabuk", null], ["kol", "o"]]);
});

// ---- bayraklar ----
test("puanBayrak: tamsayı ve aralık; geçersiz → 0, kontrol payı 0..50 kıstırılır, geçersizse 20", () => {
  assert.deepEqual(OG.puanBayrak({}), VARSAYILAN);
  assert.deepEqual(OG.puanBayrak(null), VARSAYILAN);
  assert.deepEqual(OG.puanBayrak(undefined), VARSAYILAN);
  assert.deepEqual(OG.puanBayrak({ puan_kutuphane: "3", puan_ornek: 2, puan_agirlik: "1", puan_rapor: "1", puan_kontrol_pay: "35" }),
    { puan_kutuphane: 3, puan_ornek: 2, puan_agirlik: 1, puan_rapor: 1, puan_kontrol_pay: 35 });
  for (const v of ["4", -1, "-1", "1.5", "abc", "", true, false, null, "1e1", " ", "0x1", "1000"]) assert.equal(OG.puanBayrak({ puan_kutuphane: v }).puan_kutuphane, 0, String(v));
  assert.equal(OG.puanBayrak({ puan_rapor: "2" }).puan_rapor, 0);
  assert.equal(OG.puanBayrak({ puan_kontrol_pay: "99" }).puan_kontrol_pay, 50);
  assert.equal(OG.puanBayrak({ puan_kontrol_pay: "-5" }).puan_kontrol_pay, 0);
  for (const v of ["x", "", null, true, "2.5"]) assert.equal(OG.puanBayrak({ puan_kontrol_pay: v }).puan_kontrol_pay, 20, String(v));
  assert.deepEqual(OG.PUAN_BAYRAKLARI, Object.keys(VARSAYILAN));
});

test("tavanDurum: bayraklar aynı tek sorguda (c.n = 1); yoksa varsayılan, varsa okunur, bozuksa kapalı", async () => {
  const db = freshDb(), day = istGun();
  let c = { n: 0 }, t = await AVM.tavanDurum({ db: d1(db, c), env: { GEN_MODEL: "m" } }, day);
  assert.equal(c.n, 1);
  assert.deepEqual(t.bayrak, VARSAYILAN);
  const t0 = { ...t }; delete t0.bayrak;
  for (const [k, v] of [["puan_kutuphane", "3"], ["puan_ornek", "1"], ["puan_agirlik", "2"], ["puan_rapor", "1"], ["puan_kontrol_pay", "10"]]) ayar(db, k, v);
  c = { n: 0 }; t = await AVM.tavanDurum({ db: d1(db, c), env: { GEN_MODEL: "m" } }, day);
  assert.equal(c.n, 1);
  assert.deepEqual(t.bayrak, { puan_kutuphane: 3, puan_ornek: 1, puan_agirlik: 2, puan_rapor: 1, puan_kontrol_pay: 10 });
  const t1 = { ...t }; delete t1.bayrak;
  assert.deepEqual(t1, t0, "bayraklar tavan hesabını değiştirmez");
  for (const k of OG.PUAN_BAYRAKLARI) ayar(db, k, "bozuk");
  c = { n: 0 }; t = await AVM.tavanDurum({ db: d1(db, c), env: { GEN_MODEL: "m" } }, day);
  assert.deepEqual([c.n, t.bayrak], [1, VARSAYILAN]);
  // TAVAN_SQL anahtarları sabit (kullanıcı girdisi yok)
  assert.equal((OG.PUAN_BAYRAK_SQL.match(/SELECT deger FROM llm_ayar WHERE anahtar = 'puan_[a-z_]+'/g) || []).length, 5);
});

test("POST /app/admin/cost-ayar bayrakları: yalnız tamsayı ve aralık (dizgi 400), geçerli değer '…' olarak yazılır ve izlenir", async () => {
  const db = freshDb(), A = "/app/admin/cost-ayar";
  const red = [["puan_kutuphane", "1"], ["puan_kutuphane", 4], ["puan_kutuphane", -1], ["puan_kutuphane", 1.5], ["puan_kutuphane", true], ["puan_kutuphane", null],
    ["puan_ornek", 4], ["puan_agirlik", "3"], ["puan_rapor", 2], ["puan_rapor", "1"], ["puan_kontrol_pay", 51], ["puan_kontrol_pay", -1], ["puan_kontrol_pay", "20"], ["puan_kontrol_pay", 20.5]];
  for (const [k, v] of red) {
    const r = await pcall(db, "POST", A, { body: { [k]: v } });
    assert.deepEqual([r.status, r.body.error], [400, k], `${k}=${JSON.stringify(v)}`);
  }
  assert.equal(n(db, "SELECT COUNT(*) n FROM llm_ayar WHERE anahtar LIKE 'puan_%'"), 0);
  // yönetici olmayan
  assert.equal((await pcall(db, "POST", A, { who: "A", body: { puan_rapor: 1 } })).status, 404);
  const r = await pcall(db, "POST", A, { body: { puan_kutuphane: 3, puan_ornek: 0, puan_agirlik: 2, puan_rapor: 1, puan_kontrol_pay: 50 } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.fromEntries(db.prepare("SELECT anahtar, deger FROM llm_ayar WHERE anahtar LIKE 'puan_%' ORDER BY anahtar").all().map(x => [x.anahtar, x.deger])),
    { puan_agirlik: "2", puan_kontrol_pay: "50", puan_kutuphane: "3", puan_ornek: "0", puan_rapor: "1" });
  assert.equal(n(db, "SELECT COUNT(*) n FROM llm_ayar_log WHERE alan LIKE 'puan_%'"), 5);
  // aynı değer tekrar: değişen yok, iz eklenmez
  const r2 = await pcall(db, "POST", A, { body: { puan_kutuphane: 3 } });
  assert.deepEqual([r2.status, r2.body.degisen], [200, []]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM llm_ayar_log WHERE alan LIKE 'puan_%'"), 5);
});

// ---- bayrak 0 (ve 3) iken üretim girdileri bayt-aynı ----
async function anlik(db) {
  const g = [];
  for (let t = 1; t <= 60; t++) g.push(gorselSec(AVM.mulberry(t), { haric: t % 3 ? [] : ["hy", "ng"] }));
  const k = [];
  for (let t = 1; t <= 40; t++) k.push((await kutuphaneSec(d1(db), 3, "kinetic", "9:16", AVM.mulberry(t), t % 2 ? null : "hy"))?.id ?? null);
  const at = { s: [{ sahne_i: 0, gorsel: "açılış" }, { sahne_i: 1, gorsel: "orta" }, { sahne_i: 2, gorsel: "kapanış" }], oran: "9:16", dil: "tr",
    brif: { amac: "tanıtım" }, gd: "hy", eb: "og-proje-ebeveyn" };
  const y = [yarMesajVeri(at, { sahne_i: 1, sure: 3.5, veri: { a: 1 }, metin: "Orta sahne", gorsel: "orta" }),
    yarMesajVeri(at, { sahne_i: 0, sure: 2, veri: null, metin: 7, gorsel: "açılış" }, { kod: "önceki" })];
  return { g: JSON.stringify(g), k: JSON.stringify(k), y: JSON.stringify(y) };
}
// TABAN (2b4a873e) çıktısının özeti: aivideo-sahne.js ve aivideo-gorsel-dil.js F13-2a'da değişmedi; değişirse bu pin bilinçli güncellenir.
const PIN = { g: "ca08f1ac65b946c7", k: "04b465f46264b618", y: "c48b4651d26bb07e" };
test("bayrak 0 iken (ve bayraklar 3 iken de: 2a hiçbir yolda okumaz) gorselSec, kutuphaneSec sırası ve yarMesajVeri bayt-aynı", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', ?, 'onayli', ?, ?, 1)");
  for (let i = 1; i <= 12; i++) ins.run(`k${i}`, `h${i}`, i % 4 ? "9:16" : "1:1", i % 3, i % 2 ? "hy" : null);
  const a = await anlik(db);
  for (const k of OG.PUAN_BAYRAKLARI) ayar(db, k, k === "puan_kontrol_pay" ? "0" : k === "puan_rapor" ? "1" : "3");
  const b = await anlik(db);
  assert.deepEqual(b, a);
  const ozet = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, sha(v).slice(0, 16)]));
  assert.deepEqual(ozet, PIN);
});

// ---- uygunluk ----
test("uygunGenis (JS) = UYGUN_GENIS_SQL: doğrulama, ücretli ya da ≥7 gün, ≥2 farklı üretim günü, kapalı/yasaklı/yönetim değil", async () => {
  const db = freshDb({ dogrula: true });
  db.prepare("UPDATE users SET email_verified = 1").run();  // 0023 yalnız göç anındaki satırları doğrular
  const gun = (uid, ...gunler) => { for (const d of gunler) db.prepare("INSERT INTO llm_usage (day, user_id, feature, n) VALUES (?, ?, 'aivideo_plan', 1)").run(d, uid); };
  gun(1, "2026-12-01", "2026-12-02");            // A basic, iki gün → uygun
  gun(2, "2026-12-01", "2026-12-03");            // B yönetim → değil
  gun(3, "2026-12-01");                          // E tek gün → değil
  gun(4, "2026-12-01", "2026-12-02");            // D demo, yeni hesap → değil
  gun(5, "2026-12-01", "2026-12-02");            // T demo, 20 günlük → uygun
  gun(6, "2026-12-01", "2026-12-04");            // P pro → kapatılacak
  db.prepare("INSERT INTO llm_usage (day, user_id, feature, n) VALUES ('2026-12-05', 3, 'aivideoX', 1)").run();  // LIKE kaçışı: aivideo_ değil
  db.prepare("INSERT INTO llm_usage (day, user_id, feature, n) VALUES ('2026-12-06', 3, 'chatbot', 1)").run();
  db.prepare("UPDATE users SET disabled_at = datetime('now') WHERE id = 6").run();
  const satirlar = () => db.prepare(`SELECT u.id, u.email_verified, u.plan, u.created_at, u.disabled_at,
      (SELECT COUNT(DISTINCT l.day) FROM llm_usage l WHERE l.user_id = u.id AND l.feature LIKE 'aivideo\\_%' ESCAPE '\\') uretim_gun,
      EXISTS (SELECT 1 FROM ip_bans b WHERE b.user_id = u.id) yasak, EXISTS (SELECT 1 FROM user_perms pm WHERE pm.user_id = u.id AND pm.perm = 'admin') yonetim,
      ${OG.UYGUN_GENIS_SQL} AS sql_uygun FROM users u ORDER BY u.id`).all();
  const kontrol = beklenen => {
    const r = satirlar();
    assert.deepEqual(r.map(x => x.sql_uygun), beklenen.map(Number), "SQL");
    assert.deepEqual(r.map(x => OG.uygunGenis(x)), beklenen, "JS");
  };
  kontrol([true, false, false, false, true, false]);
  db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  db.prepare("INSERT INTO ip_bans (ip, user_id) VALUES ('198.51.100.9', 5)").run();
  kontrol([false, false, false, false, false, false]);
  db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  db.prepare("DELETE FROM ip_bans").run();
  db.prepare("INSERT INTO llm_usage (day, user_id, feature, n) VALUES ('2026-12-07', 3, 'aivideo_sahne', 1)").run();
  kontrol([true, false, true, false, true, false]);
  // saf kenarlar
  const now = Date.parse("2026-12-18T12:00:00Z");
  const t = (o = {}) => OG.uygunGenis({ email_verified: 1, plan: "demo", created_at: "2026-12-11 12:00:00", uretim_gun: 2, disabled_at: null, yasak: 0, yonetim: 0, ...o }, now);
  assert.equal(t(), true, "tam 7 gün");
  assert.equal(t({ created_at: "2026-12-11 12:00:01" }), false);
  assert.equal(t({ created_at: "2026-12-11T12:00:00Z" }), true);
  assert.equal(t({ created_at: "bozuk" }), false);
  assert.equal(t({ created_at: "bozuk", plan: "pro" }), true);
  assert.equal(t({ uretim_gun: 1 }), false);
  assert.equal(t({ email_verified: "1" }), true);
  assert.equal(OG.uygunGenis(null), false);
});

test("kaynakAnahtar: yönetim tek kaynak 'y'; ip_iz ya da sosyal anahtar paylaşanlar birleşir; izsiz hesap sayılmaz", () => {
  const m = OG.kaynakAnahtar([
    { user_id: 1, yonetim: 1, ip_iz: "aaa" }, { user_id: 6, yonetim: 1, ip_iz: null },
    { user_id: 10, ip_iz: "i1" }, { user_id: 11, ip_iz: "i1" }, { user_id: 12, ip_iz: "i2" }, { user_id: 13, ip_iz: "i3" }, { user_id: 13, ip_iz: "i4" },
    { user_id: 14, ip_iz: "i4" }, { user_id: 15, ip_iz: null }, { user_id: 16, ip_iz: "" }, { user_id: 17, ip_iz: "aaa" }, { user_id: "x", ip_iz: "i9" },
  ], [{ user_id: 12, anahtar: "instagram:1" }, { user_id: 14, anahtar: "instagram:1" }, { user_id: 15, anahtar: "instagram:1" }, { user_id: 1, anahtar: "instagram:1" }]);
  assert.deepEqual(Object.fromEntries(m), { 1: "y", 6: "y", 10: "k10", 11: "k10", 12: "k12", 13: "k12", 14: "k12", 17: "k17" });
  assert.equal(new Set(m.values()).size, 4);
  assert.deepEqual([...OG.kaynakAnahtar([], [])], []);
  assert.deepEqual([...OG.kaynakAnahtar(null)], []);
  // KAYNAK_SOSYAL_SQL: external_id boşsa satır yok, anahtar platform:external_id
  const db = freshDb();
  db.prepare("INSERT INTO social_accounts (user_id, platform, external_id) VALUES (1, 'instagram', '42'), (3, 'tiktok', NULL), (6, 'youtube', 'yt')").run();
  assert.deepEqual(db.prepare(OG.KAYNAK_SOSYAL_SQL).all(JSON.stringify([1, 3])).map(r => ({ ...r })), [{ user_id: 1, anahtar: "instagram:42" }]);
});

// ---- temizlik ----
test("puanTemizlikDeyim: ip_iz 92 gün sonra NULL, 365 gün ve yetim puan silinir, ornek_iz 90 gün; 0042 öncesi hata index.js'de yutulur", async () => {
  const db = freshDb(), now = Date.parse("2026-12-18T00:00:00Z"), G = 864e5;
  const ins = db.prepare("INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, day, ip_iz, created_at, updated_at) VALUES (?, ?, 'film', -1, 3, 'd', ?, ?, ?)");
  ins.run(1, "yeni-1", "iz1", now - 10 * G, now - 10 * G);
  ins.run(1, "eski-92", "iz2", now - 93 * G, now - 93 * G);
  ins.run(1, "tam-92", "iz3", now - 92 * G + 1000, now - 92 * G + 1000);
  ins.run(1, "eski-365", "iz4", now - 366 * G, now - 366 * G);
  ins.run(99, "yetim", "iz5", now - G, now - G);
  const oi = db.prepare("INSERT INTO aivideo_ornek_iz (kod_id, user_id, ornek_kod_id, kip, created_at) VALUES (?, 1, 1, 'golge', ?)");
  oi.run(1, now - 91 * G); oi.run(2, now - 10 * G);
  const c = { n: 0 }, D = d1(db, c);
  const list = OG.puanTemizlikDeyim(D, now);
  assert.equal(list.length, 3);
  await D.batch(list);
  assert.equal(c.n, 3);
  assert.deepEqual(db.prepare("SELECT proje_id, ip_iz FROM aivideo_puan ORDER BY proje_id").all().map(r => [r.proje_id, r.ip_iz]),
    [["eski-92", null], ["tam-92", "iz3"], ["yeni-1", "iz1"]]);
  assert.deepEqual(db.prepare("SELECT kod_id FROM aivideo_ornek_iz").all().map(r => r.kod_id), [2]);
  assert.deepEqual([OG.IP_IZ_GUN, OG.PUAN_SAKLA_GUN, OG.ORNEK_IZ_GUN], [92, 365, 90]);
  // 0042 öncesi: hata index.js süzgecine uyar (no such column/table)
  const eski = freshDb({ og: false });
  const e = await d1(eski).batch(OG.puanTemizlikDeyim(d1(eski), now)).then(() => null, x => x);
  assert.ok(e && /no such (table|column)|ip_iz/.test(String(e.message)), String(e?.message));
  // cron17: puan saklama saatlik temizlik batch'inde (cron-saatlik.js, UTC saat % 3 = 2); batch düşerse tek tek koşuda bu hata sessiz geçer
  const cs = read("./cron-saatlik.js");
  assert.match(cs, /puanSaklama: \{ deyim: \(db, saat, now\) => puanTemizlikDeyim\(db, now\) \}/);
  assert.match(cs, /const semaYok = e => \/no such \(table\|column\)\/i\.test/);
  assert.ok(/no such (table|column)/i.test(String(e.message)), "eski şema hatası semaYok süzgecine uyar");
});

// ---- export + hesap silme ----
test("export ip_iz'i verir (0042 öncesi vermez); hesap silme örnek/özet/ornek_iz satırlarını siler, kural adayında karar_user NULL", async () => {
  const db = freshDb(), p = proje(), p6 = proje();
  gorsel(db, 3, p); gorsel(db, 6, p6);
  assert.equal((await pu(db, { proje_id: p, hedef: "film", yildiz: 4, not: "n" }, { who: "E" })).status, 200);
  assert.equal((await pu(db, { proje_id: p6, hedef: "film", yildiz: 2 }, { who: "P" })).status, 200);
  let r = await pcall(db, "GET", "/app/export", { who: "E" });
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body.aivideo_puan[0]).sort(), ["created_at", "etiketler", "hedef", "ip_iz", "not_metin", "proje_id", "sahne_i", "updated_at", "yildiz"]);
  assert.equal(r.body.aivideo_puan[0].ip_iz, sha(`s|puan-ip-iz-v1|${ipNet(IP)}`).slice(0, 12));
  const eski = freshDb({ og: false }), pe = proje();
  gorsel(eski, 6, pe);
  assert.equal((await pu(eski, { proje_id: pe, hedef: "film", yildiz: 2 }, { who: "P" })).status, 200);
  r = await pcall(eski, "GET", "/app/export", { who: "P" });
  assert.equal(r.status, 200);
  assert.ok(!("ip_iz" in r.body.aivideo_puan[0]));
  // 0042 tabloları: E (3) ve P (6) satırları
  const k3 = kod(db, 3, p, 0), k6 = kod(db, 6, p6, 0);
  const orn = db.prepare("INSERT INTO aivideo_puan_ornek (kod_id, aile, kod_kisa, eklendi) VALUES (?, 'k3', 'x', 1)");
  orn.run(k3); orn.run(k6);
  const oz = db.prepare("INSERT INTO aivideo_puan_ozet (tur, deger, aile, hafta, updated_at) VALUES (?, ?, 'k3', '2026-W51', 1)");
  oz.run("kod", String(k3)); oz.run("kod", String(k6)); oz.run("teknik", "par");
  const iz = db.prepare("INSERT INTO aivideo_ornek_iz (kod_id, user_id, ornek_kod_id, kip, created_at) VALUES (?, ?, ?, 'acik', 1)");
  iz.run(1001, 3, k6); iz.run(1002, 6, k3);
  db.prepare("INSERT INTO aivideo_kural_aday (hafta, etiket, yon, karar_user, created_at) VALUES ('2026-W51', 'e', 'art', 3, 1), ('2026-W51', 'f', 'eks', 2, 1)").run();
  const salt = Buffer.alloc(16, 5), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 3").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  r = await pcall(db, "POST", "/app/account/delete", { who: "E", body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(db.prepare("SELECT kod_id FROM aivideo_puan_ornek").all().map(x => x.kod_id), [k6]);
  assert.deepEqual(db.prepare("SELECT tur, deger FROM aivideo_puan_ozet ORDER BY tur, deger").all().map(x => [x.tur, x.deger]), [["kod", String(k6)], ["teknik", "par"]]);
  assert.deepEqual(db.prepare("SELECT kod_id FROM aivideo_ornek_iz").all().map(x => x.kod_id), [1002]);
  assert.deepEqual(db.prepare("SELECT etiket, karar_user FROM aivideo_kural_aday ORDER BY etiket").all().map(x => [x.etiket, x.karar_user]), [["e", null], ["f", 2]]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 3"), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 6"), 1);
});

// ---- statik sınırlar ----
test("statik: not_metin sızmaz, satır sınırları, D1 bütçe satırı, yönetim formu 5 bayrak, SAHNE_YAR_RE ve sürüm sabitleri", () => {
  const og = read("./aivideo-puan-ogren.js");
  assert.ok(!/not_metin/.test(yorumsuzJs(og).replace(/\/\/[^\n]*/g, "")), "aivideo-puan-ogren.js kodunda not_metin yok");
  assert.ok(!/^import\b/m.test(og), "yaprak modül: içe aktarım yok");
  for (const s of [OG.UYGUN_GENIS_SQL, OG.KAYNAK_SOSYAL_SQL, OG.PUAN_BAYRAK_SQL, ...OG.PUAN_TEMIZLIK.map(x => x[0])]) assert.ok(!/not_metin/.test(s));
  const satir = p => read(p).split("\n").length - (read(p).endsWith("\n") ? 1 : 0);
  assert.ok(satir("./aivideo.js") <= 1665, `aivideo.js ${satir("./aivideo.js")} > 1665`);  // kaux12 +2: aivideoDurum okumaları tek D1 turunda (sirayla, hak sözü); 23.12 inceleme +4: ek kilidi yarışında bir kez yeniden okuma, iade lim (taşma ek'e); 23.12 +7: yönetici kısa devresi (yonetimMi), ek hak kalemleri/iadesi (mantık hak-ek.js içinde), yönetici gösterim alanları; F18-2 +2: posttan yönlendirici + durum alanı (kapı ve mantık aivideo-posttan.js içinde); F18-6 +2: planGirdi platform alanı + plan bayrak kapısı; F18-3 +16: viral kip kapısı/hak/kanca/iade çağrıları (istem, hakem ve hak mantığı aivideo-viral-kanca.js içinde); Yaratıcı + Viral +11: kip/şema/istem seçimi, maliyet ve kanca çağrıları (ek istem aivideo-viral-kanca.js içinde); K5 +7: kütüphane kapısı/süzgeç/şema çağrıları (mantık varlik.js + varlik-blok.js içinde)
  assert.ok(satir("../../sites/app.socialmediacorner.co/assets/aivideo.js") <= 889, "istemci aivideo.js > 889 (F15 bütçesi 872+15; F18-1 +2: kelimeAl çizelgesi + yorumu)");
  // cron17: sabit temizlikler (puan saklama dahil) tek batch'te; bütçe batch'in harcadığından (tm.d1) hesaplanır
  assert.match(read("./index.js"), /const tm = await saatlikTemizlik\(env, saat\);[\s\S]*let d1 = Math\.max\(0, 50 - tm\.d1 - results\.length - vd1\);/);
  const admin = read("../../sites/app.socialmediacorner.co/hesap/admin.html");
  const alanlar = [...admin.matchAll(/<[^>]*class="[^"]*\bad-m-bayrak\b[^"]*"[^>]*>/g)].map(m => m[0]);
  assert.equal(alanlar.length, 5);
  for (const k of OG.PUAN_BAYRAKLARI) assert.ok(alanlar.some(a => a.includes(`id="ad-m-${k}"`)), k);
  assert.ok(/smc-admin\.js\?v=a47\b/.test(admin), "?v F13-2b a41 → 18.12 tavan havuzları a42 → F18-9 TTS A/B a43 → 21.12 TTS v4 a44 → S izleme Kütüphane kullanımı a45 → 23.12 Hak ekle a46 → inceleme düzeltmeleri a47");
  const pj = read("./aivideo-puan.js");
  assert.match(pj, /const SAHNE_YAR_RE = \/\^av-sahne\\d\+-y\(\?:k\\d\*\)\?\$\/;/);
  // gizlilik metinleri v10 (21.12 Kütüphane şifreleme)
  assert.match(read("../../sites/app.socialmediacorner.co/kvkk.html"), /Metin sürümü: v10/);
  assert.match(read("../../sites/app.socialmediacorner.co/en/privacy.html"), /Text version: v10/);
});
