// node --test src/aivideo-viral-kota.test.mjs — F18-8 Viral / Viral Pro kota + hak.
// Kapsam: 0044 göçü (yalnız ekleme), dahil hak (Pro 1, Enterprise plan_limits), düşme sırası (dahil → en erken biten paket),
// proje+gün işaretiyle tekrar koruması, iade (iadeKontrol kalıbı), süresi dolan paket atlanır silinmez, ay dönümü, demo kilidi,
// /gen/quota aivideo_kredi.viral (AIVIDEO_F18.viral bayrağı), yönetim "Viral hakkı ver" ucu (doğrulama, 404, perm_log, 503),
// hesap silme, plan limitleri, istemci dosyaları (kart, fiyat notu, script etiketleri). D1 yerine node:sqlite; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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

const { generate, genDay } = await import("./generate.js");
const { platform } = await import("./platform.js");
const VK = await import("./aivideo-viral-kota.js");
const { VIRAL_PAKET, viralHak, VIRAL_EK, PAKET_KATALOG } = await import("./plans.js");
const { hakDus, hakIade, viralDurum, viralKredi, viralBayrak, sonKullanma, viralAyi } = VK;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const M0044 = M("0044_aivideo_bakiye");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);
const kodsuz = s => s.replace(/^\s*--.*$/gm, "").replace(/--[^\n]*/g, "");

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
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
const ANON = "5b1e0f7c-3a2d-4c8e-9f10-2b3c4d5e6f70";

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise, D=4 demo, T=5 demo (20 gün önce), P=6 pro, X=7 başka site (brandcorner)
function freshDb({ bakiye = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  for (const n of ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan", "0042_aivideo_puan_ogren"]) db.exec(M(n));
  if (bakiye) db.exec(M0044);
  const u = (ch, plan, created = "datetime('now')", site = SMC) => {
    const id = Number(db.prepare(`INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, ${created})`)
      .run(site, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise"); u("D", "demo"); u("T", "demo", "datetime('now', '-20 days')"); u("P", "pro");
  u("X", "basic", "datetime('now')", "brandcorner.co");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const n = (db, sql, ...a) => Number(one(db, sql, ...a)?.n ?? 0);
const user = (db, id) => ({ ...one(db, "SELECT id, plan, plan_limits, created_at FROM users WHERE id = ?", id) });
const { planLimits } = await import("./plans.js");
const hesap = (db, id, now = Date.now()) => { const u = user(db, id); return { user: u, P: planLimits(u, now) }; };
const ctx = (db, env = {}) => ({ db: d1(db), env: { GEN_SALT: "s", ...env } });
const GUN = 86400e3;
const paket = (db, uid, tur, adet, son, kalan = adet) =>
  Number(db.prepare("INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, created_at, son_kullanma) VALUES (?, ?, ?, ?, 'elle', ?, ?)")
    .run(uid, tur, adet, kalan, Date.now(), son).lastInsertRowid);
const kalan = (db, id) => Number(one(db, "SELECT kalan FROM aivideo_bakiye WHERE id = ?", id).kalan);
const aySayac = (db, key, now = Date.now()) => Number(one(db, "SELECT n FROM gen_usage WHERE day = ? AND key = ?", viralAyi(now), key)?.n ?? 0);

async function gcall(db, path, body, { who = "A", env = {} } = {}) {
  const e = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", ...env };
  const pending = [], c = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, c, { fetch: async () => { throw new Error("beklenmeyen fetch"); } });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json() };
}
async function pcall(db, method, path, { who = "B", body } = {}) {
  const headers = { "cf-connecting-ip": "10.0.0.1" };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`https://forms.test${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, APP, async () => {});
  return { status: res.status, body: await res.json() };
}

// ---- göç 0044 ----
test("0044 yalnız ekleme: CREATE TABLE/INDEX IF NOT EXISTS; DROP/UPDATE/DELETE/INSERT/AUTOINCREMENT/sqlite_sequence yok; iki kez uygulanabilir", () => {
  const k = kodsuz(M0044);
  const deyim = k.split(";").map(s => s.trim().replace(/\s+/g, " ")).filter(Boolean);
  assert.equal(deyim.length, 2);
  for (const d of deyim) assert.match(d, /^CREATE (TABLE|INDEX) IF NOT EXISTS aivideo_bakiye/, d.slice(0, 80));
  assert.ok(!/\b(DROP|UPDATE|DELETE|INSERT|REPLACE|AUTOINCREMENT|ALTER)\b/i.test(k));
  assert.ok(!/sqlite_sequence/i.test(k));
  const db = freshDb();
  db.exec(M0044);
  assert.throws(() => paket(db, 1, "xx", 1, Date.now() + GUN), /CHECK/);
  assert.throws(() => paket(db, 1, "vr", 0, Date.now() + GUN), /CHECK/);
  assert.throws(() => paket(db, 1, "vr", 2, Date.now() + GUN, 3), /CHECK/, "kalan ≤ adet");
  assert.throws(() => db.prepare("INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, created_at, son_kullanma) VALUES (1, 'vr', 1, 1, 'hediye', 1, 2)").run(), /CHECK/);
  db.prepare("INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma) VALUES (1, 'vr', 5, 5, 'odeme', 'r1', 89900, 'TRY', 1, 2)").run();
  assert.throws(() => db.prepare("INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, created_at, son_kullanma) VALUES (1, 'vr', 1, 1, 'odeme', 'r1', 1, 2)").run(), /UNIQUE/);
});

// ---- dahil hak ----
test("viralHak: Pro 1 Viral, Viral Pro hiçbir planda yok; Enterprise plan_limits.viral/viral_pro (vars. 2/0); basic/demo 0", () => {
  assert.deepEqual(viralHak({ plan: "pro" }), { vr: 1, vp: 0 });
  assert.deepEqual(viralHak({ plan: "basic" }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "demo" }), { vr: 0, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: null }), { vr: 2, vp: 0 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":0,"viral_pro":3}' }), { vr: 0, vp: 3 });
  assert.deepEqual(viralHak({ plan: "enterprise", plan_limits: '{"viral":-1,"viral_pro":"3"}' }), { vr: 2, vp: 0 }, "geçersiz → varsayılan");
});

test("hakDus: önce dahil, sonra son kullanması en yakın paket; süresi dolan atlanır ve silinmez; aynı proje+gün tekrar düşmez", async () => {
  const db = freshDb(), c = ctx(db), a = hesap(db, 6), now = Date.now();
  const gec = paket(db, 6, "vr", 5, now + 300 * GUN), erken = paket(db, 6, "vr", 1, now + 10 * GUN), olu = paket(db, 6, "vr", 3, now - 1);
  assert.deepEqual(await viralDurum(c.db, a.user, a.P, now), { dahil_kalan: 1, paket_kalan: 6, pro_dahil_kalan: 0, pro_paket_kalan: 0 });
  const r1 = await hakDus(c, a, "vr", "p1", { now });
  assert.deepEqual([r1.ok, r1.kaynak, r1.day], [true, "dahil", genDay(now)]);
  assert.equal(aySayac(db, "u:6", now), 1);
  const tekrar = await hakDus(c, a, "vr", "p1", { now });
  assert.deepEqual(tekrar, { ok: true, tekrar: true, kaynak: "dahil" });
  assert.equal(aySayac(db, "u:6", now), 1, "tekrar sayılmaz");
  const r2 = await hakDus(c, a, "vr", "p2", { now });
  assert.deepEqual([r2.kaynak, r2.paket_id], ["paket", erken]);
  const r3 = await hakDus(c, a, "vr", "p3", { now });
  assert.deepEqual([r3.kaynak, r3.paket_id], ["paket", gec], "erken biten tükendi → sonraki");
  assert.deepEqual((await hakDus(c, a, "vr", "p3", { now })).kaynak, "paket", "tekrar kaynağı paket");
  assert.deepEqual([kalan(db, erken), kalan(db, gec), kalan(db, olu)], [0, 4, 3], "süresi dolan dokunulmadı");
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_bakiye WHERE user_id = 6"), 3, "satır silinmez");
  assert.deepEqual(await viralDurum(c.db, a.user, a.P, now), { dahil_kalan: 0, paket_kalan: 4, pro_dahil_kalan: 0, pro_paket_kalan: 0 });
  // Viral Pro: Pro planında dahil yok, yalnız vp paketi
  assert.deepEqual(await hakDus(c, a, "vp", "p4", { now }), { ok: false, hata: "hak_yok" });
  assert.equal(n(db, "SELECT COUNT(*) n FROM gen_usage WHERE kind LIKE '%?'"), 0, "başarısız düşüm işaret bırakmaz");
  const vp = paket(db, 6, "vp", 3, now + 30 * GUN);
  assert.deepEqual((await hakDus(c, a, "vp", "p4", { now })).paket_id, vp);
  assert.equal(aySayac(db, "p:u:6", now), 0, "vp dahil sayacı yazılmadı");
  assert.equal(kalan(db, vp), 2);
});

test("hakDus: geçersiz tür, demo/deneme kilidi, işlemdeki işaret, hak yok", async () => {
  const db = freshDb(), c = ctx(db), now = Date.now();
  paket(db, 4, "vr", 5, now + 30 * GUN); paket(db, 5, "vr", 5, now + 30 * GUN);
  assert.deepEqual(await hakDus(c, hesap(db, 1), "av", "p"), { ok: false, hata: "bad_tur" });
  assert.deepEqual(await hakDus(c, hesap(db, 1), "__proto__", "p"), { ok: false, hata: "bad_tur" });
  assert.deepEqual(await hakDus(c, hesap(db, 4), "vr", "p"), { ok: false, hata: "demo_kilit" });
  assert.deepEqual(await hakDus(c, hesap(db, 5), "vr", "p"), { ok: false, hata: "demo_kilit" });
  assert.deepEqual(await viralDurum(c.db, user(db, 4), planLimits(user(db, 4)), now), { dahil_kalan: 0, paket_kalan: 0, pro_dahil_kalan: 0, pro_paket_kalan: 0, kilitli: true },
    "kilitli hesap kullanılamayan paketi görmez (satır durur)");
  assert.deepEqual(await viralDurum(c.db, user(db, 5), planLimits(user(db, 5)), now), { dahil_kalan: 0, paket_kalan: 0, pro_dahil_kalan: 0, pro_paket_kalan: 0, kilitli: true });
  assert.equal(n(db, "SELECT SUM(kalan) n FROM aivideo_bakiye"), 10);
  // basic: dahil yok, paket yok → hak_yok; paket gelince düşer
  assert.deepEqual(await hakDus(c, hesap(db, 1), "vr", "q1", { now }), { ok: false, hata: "hak_yok" });
  assert.equal(aySayac(db, "u:1", now), 0, "tavan 0 iken sayaç yazılmaz");
  const pid = paket(db, 1, "vr", 1, now + GUN);
  assert.deepEqual(await hakDus(c, hesap(db, 1), "vr", "q1", { now }), { ok: true, kaynak: "paket", paket_id: pid, day: genDay(now) });
  // işlemde: aynı proje için yarım kalmış işaret
  const p2 = paket(db, 1, "vr", 1, now + GUN);
  const r = await gcall(db, "/gen/quota", { anon: ANON }, { who: "A" });  // salt aynı ("s") — işaret anahtarı keyOf ile
  assert.equal(r.status, 200);
  const { keyOf } = await import("./generate.js");
  const key = await keyOf(c.env, genDay(now), "avv", "1:vr:q2");
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'vr?', 0)").run(genDay(now), key);
  assert.deepEqual(await hakDus(c, hesap(db, 1), "vr", "q2", { now }), { ok: false, hata: "islemde" });
  assert.equal(kalan(db, p2), 1);
});

test("hakDus: işaretleme yarıda hata verirse '?' kilidi kalmaz, düşülen hak geri döner, hata yükselir; yeniden deneme çalışır", async () => {
  const db = freshDb(), now = Date.now(), base = d1(db);
  let bozuk = 0;  // > 0 iken işaret UPDATE'i (kind = '<tur>d|p') atar
  const c = { env: { GEN_SALT: "s" }, db: { ...base, prepare: sql => {
    const st = base.prepare(sql);
    if (!/^UPDATE gen_usage SET kind = \?/.test(sql)) return st;
    const sar = x => ({ ...x, bind: (...a) => sar(x.bind(...a)), run: async () => { if (bozuk > 0) { bozuk--; throw new Error("D1 düştü"); } return x.run(); } });
    return sar(st);
  } } };
  const a = hesap(db, 6);
  const pid = paket(db, 6, "vr", 2, now + 30 * GUN);
  bozuk = 1;
  await assert.rejects(hakDus(c, a, "vr", "h1", { now }), /D1 düştü/);
  assert.equal(aySayac(db, "u:6", now), 0, "dahil hak iade edildi");
  assert.equal(n(db, "SELECT COUNT(*) n FROM gen_usage WHERE kind LIKE 'vr%' AND kind != 'vr'"), 0, "işaret kalmadı");
  assert.deepEqual((await hakDus(c, a, "vr", "h1", { now })).kaynak, "dahil", "yeniden deneme islemde'ye takılmaz");
  // paket yolu: dahil bitti → paket düşer, işaret hata verir → paket geri döner
  bozuk = 1;
  await assert.rejects(hakDus(c, a, "vr", "h2", { now }), /D1 düştü/);
  assert.equal(kalan(db, pid), 2, "paket iade edildi");
  assert.equal(n(db, "SELECT COUNT(*) n FROM gen_usage WHERE kind LIKE 'vr%' AND kind != 'vr'"), 1, "yalnız h1'in işareti");
  const r = await hakDus(c, a, "vr", "h2", { now });
  assert.deepEqual([r.kaynak, r.paket_id, kalan(db, pid)], ["paket", pid, 1]);
  assert.equal(aySayac(db, "u:6", now), 1);
});

test("hakIade: dahil sayaca, paket aynı pakete döner; ikinci iade 0; başka kullanıcının/projenin işareti iade edilmez", async () => {
  const db = freshDb(), c = ctx(db), a = hesap(db, 6), now = Date.now();
  const pid = paket(db, 6, "vr", 2, now + 60 * GUN);
  const d = await hakDus(c, a, "vr", "i1", { now }), p = await hakDus(c, a, "vr", "i2", { now });
  assert.deepEqual([d.kaynak, p.kaynak, aySayac(db, "u:6", now), kalan(db, pid)], ["dahil", "paket", 1, 1]);
  assert.deepEqual(await hakIade(c, 1, "vr", "i1", { day: d.day }), { iade: false }, "başka kullanıcı");
  assert.deepEqual(await hakIade(c, 6, "vr", "yok", { day: d.day }), { iade: false });
  assert.deepEqual(await hakIade(c, 6, "vp", "i1", { day: d.day }), { iade: false }, "tür işarete dahil");
  assert.deepEqual(await hakIade(c, 6, "vr", "i1", { day: d.day }), { iade: true, kaynak: "dahil" });
  assert.deepEqual(await hakIade(c, 6, "vr", "i1", { day: d.day }), { iade: false });
  assert.equal(aySayac(db, "u:6", now), 0);
  assert.deepEqual(await hakIade(c, 6, "vr", "i2", { day: p.day }), { iade: true, kaynak: "paket" });
  assert.deepEqual(await hakIade(c, 6, "vr", "i2", { day: p.day }), { iade: false });
  assert.equal(kalan(db, pid), 2, "kalan adet'i aşmaz");
  // iade sonrası yeniden düşülebilir (işaret silindi)
  assert.equal((await hakDus(c, a, "vr", "i1", { now })).kaynak, "dahil");
});

test("ay dönümü: dahil hak yeni ayda yenilenir; Enterprise plan_limits.viral/viral_pro sayılır", async () => {
  const db = freshDb(), c = ctx(db);
  const t0 = Date.parse("2027-03-31T20:00:00Z"), t1 = Date.parse("2027-03-31T21:30:00Z");  // İstanbul: 31 Mar 23:00 → 1 Nis 00:30
  assert.equal(viralAyi(t0), "viral:2027-03");
  assert.equal(viralAyi(t1), "viral:2027-04");
  const a = hesap(db, 6, t0);
  assert.equal((await hakDus(c, a, "vr", "m1", { now: t0 })).kaynak, "dahil");
  assert.deepEqual(await hakDus(c, a, "vr", "m2", { now: t0 }), { ok: false, hata: "hak_yok" });
  assert.equal((await hakDus(c, a, "vr", "m2", { now: t1 })).kaynak, "dahil", "yeni ay");
  db.prepare("UPDATE users SET plan_limits = ? WHERE id = 3").run(JSON.stringify({ linkedin_blog: 10, video_gorsel: 10, viral: 3, viral_pro: 1 }));
  const e = hesap(db, 3, t0);
  assert.deepEqual(await viralDurum(c.db, e.user, e.P, t0), { dahil_kalan: 3, paket_kalan: 0, pro_dahil_kalan: 1, pro_paket_kalan: 0 });
  for (const p of ["e1", "e2", "e3"]) assert.equal((await hakDus(c, e, "vr", p, { now: t0 })).kaynak, "dahil");
  assert.equal((await hakDus(c, e, "vp", "e1", { now: t0 })).kaynak, "dahil");
  assert.equal(aySayac(db, "p:u:3", t0), 1);
  assert.deepEqual(await viralDurum(c.db, e.user, e.P, t0), { dahil_kalan: 0, paket_kalan: 0, pro_dahil_kalan: 0, pro_paket_kalan: 0 });
  assert.deepEqual(await hakDus(c, e, "vr", "e4", { now: t0 }), { ok: false, hata: "hak_yok" });
});

test("0044 yokken: durum 0 paket, dahil hak yine düşer, paket yolu hak_yok", async () => {
  const db = freshDb({ bakiye: false }), c = ctx(db), a = hesap(db, 6);
  assert.deepEqual(await viralDurum(c.db, a.user, a.P), { dahil_kalan: 1, paket_kalan: 0, pro_dahil_kalan: 0, pro_paket_kalan: 0 });
  assert.equal((await hakDus(c, a, "vr", "z1")).kaynak, "dahil");
  assert.deepEqual(await hakDus(c, a, "vr", "z2"), { ok: false, hata: "hak_yok" });
});

// ---- /gen/quota ----
test("/gen/quota aivideo_kredi.viral: bayrak boş → yalnız yönetim; '1' → herkes; kimlik listesi → o kullanıcılar; vg ve kalan değişmez", async () => {
  const db = freshDb();
  paket(db, 1, "vr", 5, Date.now() + 30 * GUN); paket(db, 1, "vp", 3, Date.now() + 30 * GUN);
  const q = async (who, env = {}) => (await gcall(db, "/gen/quota", { anon: ANON }, { who, env })).body;
  const a0 = await q("A");
  assert.ok(a0.aivideo_kredi && !("viral" in a0.aivideo_kredi), "bayrak kapalı → alan yok");
  assert.deepEqual((await q("B")).aivideo_kredi.viral, { dahil_kalan: 0, paket_kalan: 0, pro_paket_kalan: 0, sinirsiz: true }, "yönetim görür (23.12: sinirsiz gösterim alanı; hak düşmez)");
  const ac = { AIVIDEO_F18: JSON.stringify({ viral: "1" }) };
  const a1 = await q("A", ac);
  assert.deepEqual(a1.aivideo_kredi.viral, { dahil_kalan: 0, paket_kalan: 5, pro_paket_kalan: 3 });
  const { viral, ...geri } = a1.aivideo_kredi;
  assert.deepEqual(geri, a0.aivideo_kredi, "diğer alanlar aynı");
  assert.equal(a1.plan, "basic");
  assert.deepEqual((await q("P", ac)).aivideo_kredi.viral, { dahil_kalan: 1, paket_kalan: 0, pro_paket_kalan: 0 });
  const liste = { AIVIDEO_F18: JSON.stringify({ viral: "6, 9" }) };
  assert.ok("viral" in (await q("P", liste)).aivideo_kredi);
  assert.ok(!("viral" in (await q("A", liste)).aivideo_kredi));
  assert.ok("viral" in (await q("B", liste)).aivideo_kredi, "yönetim her zaman");
  db.prepare("UPDATE users SET plan_limits = ? WHERE id = 3").run(JSON.stringify({ linkedin_blog: 10, video_gorsel: 10, viral_pro: 2 }));
  assert.deepEqual((await q("E", ac)).aivideo_kredi.viral, { dahil_kalan: 2, paket_kalan: 0, pro_paket_kalan: 0, pro_dahil_kalan: 2 });
  // bozuk bayrak → yalnız yönetim
  for (const v of ["{", "[]", '{"viral":{"x":1}}', '"1"']) assert.equal(viralBayrak({ AIVIDEO_F18: v }), "", v);
  assert.equal(viralBayrak({ AIVIDEO_F18: '{"viral":1}' }), "1");
  assert.equal(await viralKredi(ctx(db), hesap(db, 1)), null);
});

// ---- yönetim "Viral hakkı ver" ----
test("POST /app/admin/:id/viral-ver: yalnız yönetim (404), başka site 404, adet/tür/tarih doğrulaması 400, perm_log, varsayılan +12 ay", async () => {
  const db = freshDb(), V = id => `/app/admin/${id}/viral-ver`;
  assert.equal((await pcall(db, "POST", V(1), { who: "A", body: { adet: 1, tur: "vr" } })).status, 404, "yönetim değil");
  assert.equal((await pcall(db, "POST", V(1), { who: null, body: { adet: 1, tur: "vr" } })).status, 404, "oturumsuz");
  assert.equal((await pcall(db, "POST", V(7), { body: { adet: 1, tur: "vr" } })).status, 404, "başka sitenin kullanıcısı");
  assert.equal((await pcall(db, "POST", V(999), { body: { adet: 1, tur: "vr" } })).status, 404);
  const kotu = [
    [{ adet: 0, tur: "vr" }, "bad_adet"], [{ adet: 101, tur: "vr" }, "bad_adet"], [{ adet: "3", tur: "vr" }, "bad_adet"], [{ adet: 1.5, tur: "vr" }, "bad_adet"],
    [{ tur: "vr" }, "bad_adet"], [{ adet: 1, tur: "av" }, "bad_tur"], [{ adet: 1, tur: "VR" }, "bad_tur"], [{ adet: 1 }, "bad_tur"],
    [{ adet: 1, tur: "vr", son_kullanma: "2020-01-01" }, "bad_tarih"], [{ adet: 1, tur: "vr", son_kullanma: "2027-02-30" }, "bad_tarih"],
    [{ adet: 1, tur: "vr", son_kullanma: "31.12.2027" }, "bad_tarih"], [{ adet: 1, tur: "vr", son_kullanma: "2099-01-01" }, "bad_tarih"],
    [{ adet: 1, tur: "vr", son_kullanma: 1893456000000 }, "bad_tarih"],
  ];
  for (const [body, err] of kotu) {
    const r = await pcall(db, "POST", V(1), { body });
    assert.deepEqual([r.status, r.body.error], [400, err], JSON.stringify(body));
  }
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_bakiye"), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM perm_log WHERE perm LIKE 'viral:%'"), 0);
  const r = await pcall(db, "POST", V(1), { body: { adet: 5, tur: "vr" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const beklenen = sonKullanma(undefined);
  assert.deepEqual(r.body.son_kullanma, beklenen.gun);
  assert.deepEqual(r.body.viral, { dahil_kalan: 0, paket_kalan: 5, pro_dahil_kalan: 0, pro_paket_kalan: 0 });
  const s = one(db, "SELECT * FROM aivideo_bakiye WHERE id = ?", r.body.bakiye_id);
  assert.deepEqual([s.user_id, s.tur, s.adet, s.kalan, s.kaynak, s.odeme_ref, s.son_kullanma], [1, "vr", 5, 5, "elle", null, beklenen.ms]);
  assert.deepEqual({ ...one(db, "SELECT actor_id, user_id, perm, granted FROM perm_log WHERE perm LIKE 'viral:%'") }, { actor_id: 2, user_id: 1, perm: "viral:+5:vr", granted: 1 });
  const ileri = new Date(Date.now() + 40 * GUN).toISOString().slice(0, 10);
  const r2 = await pcall(db, "POST", V(1), { body: { adet: 3, tur: "vp", son_kullanma: ileri } });
  assert.deepEqual([r2.status, r2.body.son_kullanma, r2.body.viral.pro_paket_kalan], [200, ileri, 3]);
  // demo kullanıcıya verilebilir ama düşülemez (kilit hakDus'ta)
  assert.equal((await pcall(db, "POST", V(4), { body: { adet: 1, tur: "vr" } })).status, 200);
  // tablo yoksa 503
  const db2 = freshDb({ bakiye: false });
  const r3 = await pcall(db2, "POST", V(1), { body: { adet: 1, tur: "vr" } });
  assert.equal(r3.status, 503);
  assert.equal(n(db2, "SELECT COUNT(*) n FROM perm_log WHERE perm LIKE 'viral:%'"), 0, "batch geri alındı");
});

test("sonKullanma: varsayılan +12 ay (ay sonuna sabit), o gün dahil geçerli, geçmiş/takvim dışı/36 aydan uzak red", () => {
  const t = Date.parse("2027-01-31T10:00:00Z");
  assert.deepEqual(sonKullanma(undefined, t).gun, "2028-01-31");
  assert.equal(sonKullanma("", t).gun, "2028-01-31");
  assert.equal(sonKullanma(undefined, Date.parse("2028-02-29T10:00:00Z")).gun, "2029-02-28");
  const s = sonKullanma("2027-01-31", t);
  assert.equal(s.ms, Date.parse("2027-02-01T00:00:00+03:00"), "son gün bitince");
  assert.equal(sonKullanma("2027-01-30", t), null);
  assert.equal(sonKullanma("2030-01-31", t).gun, "2030-01-31");
  assert.equal(sonKullanma("2030-02-01", t), null);
  assert.equal(sonKullanma("2027-13-01", t), null);
  assert.equal(sonKullanma(" 2027-06-01", t), null);
  assert.equal(sonKullanma(["2027-06-01"], t), null);
  // İstanbul günü: UTC 31 Oca 22:00 = İstanbul 1 Şub
  assert.equal(sonKullanma("2027-01-31", Date.parse("2027-01-31T22:00:00Z")), null);
});

test("smcAdminPlan: Enterprise viral/viral_pro 0..100 kabul, dışı 400; hesap silme viral satırlarını temizler; export'ta bakiye", async () => {
  const db = freshDb(), P = "/app/admin/3/plan", temel = { linkedin_blog: 10, video_gorsel: 10 };
  for (const l of [{ viral: 101 }, { viral: -1 }, { viral_pro: "2" }, { viral: 1.5 }]) {
    const r = await pcall(db, "POST", P, { body: { plan: "enterprise", limits: { ...temel, ...l } } });
    assert.deepEqual([r.status, r.body.error], [400, "bad_limits"], JSON.stringify(l));
  }
  const r = await pcall(db, "POST", P, { body: { plan: "enterprise", limits: { ...temel, viral: 0, viral_pro: 4 } } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.plan_limits, { ...temel, viral: 0, viral_pro: 4 });
  assert.deepEqual(viralHak(user(db, 3)), { vr: 0, vp: 4 });
  // viral/viral_pro gönderilmeyen güncelleme (eski form) mevcut Enterprise değerlerini sıfırlamaz; gönderilen kazanır
  const r1 = await pcall(db, "POST", P, { body: { plan: "enterprise", limits: { linkedin_blog: 20, video_gorsel: 30 } } });
  assert.deepEqual([r1.status, r1.body.plan_limits], [200, { linkedin_blog: 20, video_gorsel: 30, viral: 0, viral_pro: 4 }]);
  const r1b = await pcall(db, "POST", P, { body: { plan: "enterprise", limits: { ...temel, viral_pro: 1 } } });
  assert.deepEqual(r1b.body.plan_limits, { ...temel, viral_pro: 1, viral: 0 });
  // Enterprise olmayan hesaptan geçişte taşınacak eski değer yok; plan düşünce plan_limits NULL
  assert.equal((await pcall(db, "POST", P, { body: { plan: "pro" } })).body.plan_limits, null);
  const r1c = await pcall(db, "POST", P, { body: { plan: "enterprise", limits: temel } });
  assert.deepEqual(r1c.body.plan_limits, temel);
  await pcall(db, "POST", P, { body: { plan: "enterprise", limits: { ...temel, viral: 0, viral_pro: 4 } } });
  // silme: aylık sayaçlar + bakiye gider, başkasınınki kalır
  const c = ctx(db), now = Date.now();
  paket(db, 6, "vr", 2, now + 30 * GUN); paket(db, 1, "vr", 2, now + 30 * GUN);
  await hakDus(c, hesap(db, 6), "vr", "s1", { now });
  await hakDus(c, hesap(db, 3), "vp", "s1", { now });
  const ex = await pcall(db, "GET", "/app/export", { who: "P" });
  assert.equal(ex.status, 200);
  assert.deepEqual(ex.body.aivideo_bakiye?.map(x => [x.tur, x.adet, x.kalan]), [["vr", 2, 2]]);
  const sil = await pcall(db, "POST", "/app/admin/6/delete", { body: {} });
  assert.equal(sil.status, 200, JSON.stringify(sil.body));
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_bakiye WHERE user_id = 6"), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM gen_usage WHERE key = 'u:6'"), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_bakiye WHERE user_id = 1"), 1);
  assert.equal(aySayac(db, "p:u:3", now), 1);
});

// ---- istemci ----
const SITE = p => read(`../../sites/app.socialmediacorner.co/${p}`);
test("istemci aivideo-viral.js: kart kilitsiz planda bakiye 0 + alan varken; bağlantı https taban ister; metinler fiyatlarla aynı", () => {
  const AV = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/aivideo-viral.js");
  const q = (plan, v) => ({ plan, aivideo_kredi: v === undefined ? {} : { viral: v } });
  assert.equal(AV.gosterilsinMi(q("basic", { dahil_kalan: 0, paket_kalan: 0, pro_paket_kalan: 0 })), true);
  assert.equal(AV.gosterilsinMi(q("basic", { dahil_kalan: 0, paket_kalan: 1, pro_paket_kalan: 0 })), false);
  assert.equal(AV.gosterilsinMi(q("basic")), false, "bayrak kapalı");
  assert.equal(AV.gosterilsinMi(q("pro", { dahil_kalan: 0, paket_kalan: 0 })), true, "F18-14: tüm kilitsiz planlarda");
  assert.equal(AV.gosterilsinMi(q("pro", { dahil_kalan: 0, paket_kalan: 0, kilitli: true })), false, "kilitli: kart yok");
  assert.equal(AV.gosterilsinMi(q("demo", { dahil_kalan: 0, paket_kalan: 0 })), false, "demo kilitli: kart yok");
  assert.equal(AV.gosterilsinMi(q("basic", { dahil_kalan: "0", paket_kalan: 0 })), false);
  assert.equal(AV.gosterilsinMi(null), false);
  assert.equal(AV.baglanti(false, "https://socialmediacorner.co/"), "https://socialmediacorner.co/iletisim?konu=Viral%20paketi#form");
  assert.equal(AV.baglanti(true, "https://socialmediacorner.co"), "https://socialmediacorner.co/en/contact?konu=Viral%20pack#form");
  assert.equal(AV.baglanti(false, "javascript:alert(1)"), "");
  const { vr } = VIRAL_PAKET;
  assert.ok(AV.METIN.tr.aciklama.includes(`${vr.tekli.tl.toLocaleString("tr-TR")} TL`) && AV.METIN.tr.aciklama.includes(`${vr.besli.tl.toLocaleString("tr-TR")} TL`) && AV.METIN.tr.aciklama.includes("KDV dahil"));
  assert.ok(AV.METIN.en.aciklama.includes(`$${vr.tekli.usd}`) && AV.METIN.en.aciklama.includes(`$${vr.besli.usd}`) && AV.METIN.en.aciklama.includes("VAT included"));
  assert.match(AV.METIN.tr.not, /1 iş günü içinde tanımlanır/);
  // F18-14: satın alma düğmeleri ödeme sayfasına
  assert.deepEqual(AV.FIYAT.vr_tekli, { tl: PAKET_KATALOG.vr_tekli.tl, usd: PAKET_KATALOG.vr_tekli.usd });
  assert.deepEqual(AV.FIYAT.vr_besli, { tl: PAKET_KATALOG.vr_besli.tl, usd: PAKET_KATALOG.vr_besli.usd });
  assert.deepEqual(AV.FIYAT.ek, { tl: VIRAL_EK.tl, usd: VIRAL_EK.usd });
  const sq = (plan, v, sa) => q(plan, { dahil_kalan: v, paket_kalan: 0, pro_paket_kalan: 0, ...(sa ? { satin_al: sa } : {}) });
  const SA = { paket: ["vr_tekli", "vr_besli"], ek: true, para: ["try", "usd"] };
  assert.equal(AV.satinAl(sq("basic", 0)), null, "ödeme kapalı: iletişim yedeği");
  assert.deepEqual(AV.satinAl(sq("basic", 0, SA)), SA);
  assert.equal(AV.satinAl(sq("basic", 0, { paket: [], ek: false, para: [] })), null);
  assert.equal(AV.hakAlGoster(sq("basic", 2, SA)), true);
  assert.equal(AV.hakAlGoster(sq("basic", 0, SA)), false, "bakiye 0: kart gösterilir");
  assert.equal(AV.hakAlGoster(sq("basic", 2)), false, "satın alma kapalı");
  assert.equal(AV.hakAlGoster(q("basic", { dahil_kalan: 2, paket_kalan: 0, kilitli: true, satin_al: SA })), false);
  assert.deepEqual(AV.secenekler(false, SA), [
    { ad: "Tek video · 299 TL", href: "/odeme?urun=paket&paket=vr_tekli" },
    { ad: "5’li paket · 1.099 TL", href: "/odeme?urun=paket&paket=vr_besli" },
    { ad: "Aylık ek paket · 5 video · 1.099 TL/ay", href: "/odeme?urun=ek" }]);
  assert.deepEqual(AV.secenekler(true, SA).map(x => x.href), ["/en/checkout?urun=paket&paket=vr_tekli", "/en/checkout?urun=paket&paket=vr_besli", "/en/checkout?urun=ek"]);
  assert.match(AV.secenekler(true, SA)[2].ad, /\$25\/month$/);
  assert.deepEqual(AV.secenekler(false, { paket: ["vr_tekli"], ek: false, para: ["try"] }).map(x => x.href), ["/odeme?urun=paket&paket=vr_tekli"]);
  assert.deepEqual(AV.secenekler(false, null), []);
  const ana = k => Object.keys(k).sort();
  assert.deepEqual(ana(AV.METIN.tr), ana(AV.METIN.en), "TR/EN anahtarları eş");
  assert.deepEqual(ana(AV.METIN.tr.donus), ["bekliyor", "ek", "hata", "tamam"]);
  assert.deepEqual(ana(AV.METIN.en.donus), ana(AV.METIN.tr.donus));
  const kaynak = SITE("assets/aivideo-viral.js");
  assert.ok(!/innerHTML\s*=/.test(kaynak), "innerHTML yok");
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.match(SITE(p), /<script src="\/assets\/aivideo-viral\.js\?v=f11" defer><\/script>/, p);
});

test("fiyat sayfaları: Viral paket notu gizli başlar, fiyatlar VIRAL_PAKET ile aynı (TR TL, EN USD, KDV dahil); yönetim formu yüklenir", () => {
  const { vr, vp } = VIRAL_PAKET, tl = x => x.toLocaleString("tr-TR");
  const not = h => (h.match(/<p class="pl-not" data-viral-paket hidden>[\s\S]*?<\/p>/) || [""])[0];
  const tr = not(SITE("fiyatlar.html")), en = not(SITE("en/pricing.html"));
  assert.ok(tr && en, "not var ve gizli");
  for (const x of [vr.tekli.tl, vr.besli.tl, vp.tekli.tl, vp.uclu.tl]) assert.ok(tr.includes(`${tl(x)} TL`), `${x} TL`);
  for (const x of [vr.tekli.usd, vr.besli.usd, vp.tekli.usd, vp.uclu.usd]) assert.ok(en.includes(`$${x}`), `$${x}`);
  assert.match(tr, /KDV dahil, 12 ay geçerli/);
  assert.match(en, /VAT included, valid for 12 months/);
  assert.match(tr, /href="\/odeme\?urun=paket"/);
  assert.match(en, /href="\/en\/checkout\?urun=paket"/);
  assert.match(tr, /<span data-viral-ek-tutar>1\.099<\/span> TL\/ay \(KDV dahil\)/);
  assert.match(en, /\$<span data-viral-ek-tutar>25<\/span>\/month \(VAT included\)/);
  for (const p of ["fiyatlar.html", "en/pricing.html"]) assert.match(SITE(p), /<script src="\/assets\/fiyat-viral\.js\?v=2" defer><\/script>/, p);
  // Satın al / aylık ek paket parçaları gizli başlar; iletişim yedeği görünür (ödeme kapalıyken "Talep et" kalır)
  assert.match(tr, /<span data-viral-talep>[^<]*1 iş günü[^<]*<a class="bag" href="https:\/\/socialmediacorner\.co\/iletisim\?konu=Viral%20paketi#form">Talep et<\/a><\/span>/);
  assert.match(en, /<span data-viral-talep>[^<]*1 business day[^<]*<a class="bag" href="https:\/\/socialmediacorner\.co\/en\/contact\?konu=Viral%20pack#form">Request it<\/a><\/span>/);
  for (const h of [tr, en]) {
    assert.match(h, /<span data-viral-satin hidden>[^<]*<a class="bag" href="\/(en\/checkout|odeme)\?urun=paket">/);
    assert.match(h, /<span data-viral-ek hidden>[\s\S]*data-viral-ek-tutar[\s\S]*href="\/(en\/checkout|odeme)\?urun=ek"/);
  }
  assert.match(SITE("assets/fiyat-viral.js"), /aivideo_kredi[\s\S]*viral/);
  assert.match(SITE("hesap/admin.html"), /<script src="\/assets\/smc-admin-viral\.js\?v=a2" defer><\/script>/);
  const adm = SITE("assets/smc-admin-viral.js");
  assert.match(adm, /\/viral-ver/);
  assert.match(adm, /Viral hakkı ver/);
  assert.match(adm, /'\/app\/admin\/cost-paket\?limit=50'/, "F18-14 satın alım listesi");
  assert.match(adm, /Paket satın alımları/);
  assert.match(adm, /\[data-sekme="maliyet"\]/);
  assert.ok(!/innerHTML\s*=/.test(adm), "yönetim formu innerHTML kullanmaz");
});

test("fiyat-viral.js: satin_al yoksa iletişim yedeği, paket varsa Satın al, ek true ise aylık ek paket görünür", async () => {
  const vm = await import("node:vm");
  const kaynak = SITE("assets/fiyat-viral.js");
  assert.ok(!/innerHTML\s*=/.test(kaynak), "innerHTML yok");
  const calistir = async viral => {
    const el = () => ({ hidden: true });
    const parca = { satin: el(), talep: { hidden: false }, ek: el() };
    const not = { hidden: true, querySelectorAll: s => [parca[s.match(/data-viral-(\w+)/)[1]]] };
    const depo = { "smc-oturum": "a".repeat(43), "smc-anon": "12345678-1234-1234-1234-123456789abc" };
    const st = { getItem: k => depo[k] ?? null, setItem: () => {} };
    let istek = null;
    const ctx = {
      window: null, sessionStorage: st, localStorage: st, AbortController, setTimeout: () => 0, clearTimeout: () => {},
      document: { querySelectorAll: () => [not], querySelector: () => ({ content: "https://api.ornek.test/" }) },
      fetch: async (u, o) => { istek = { u, o }; return { ok: true, json: async () => ({ aivideo_kredi: viral === undefined ? {} : { viral } }) }; },
    };
    ctx.window = ctx;
    vm.runInNewContext(kaynak, ctx);
    for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r));
    return { not: not.hidden, satin: parca.satin.hidden, talep: parca.talep.hidden, ek: parca.ek.hidden, istek };
  };
  const gizli = await calistir(undefined);
  assert.equal(gizli.not, true, "viral alanı yok: not gizli");
  assert.equal(gizli.istek.u, "https://api.ornek.test/gen/quota");
  assert.deepEqual(await calistir({ dahil_kalan: 0 }).then(({ istek, ...r }) => r), { not: false, satin: true, talep: false, ek: true }, "ödeme kapalı: yalnız Talep et");
  assert.deepEqual(await calistir({ satin_al: { paket: ["vr_tekli"], ek: false, para: ["try"] } }).then(({ istek, ...r }) => r), { not: false, satin: false, talep: true, ek: true }, "ek paket ref'i yok: ek gizli");
  assert.deepEqual(await calistir({ satin_al: { paket: ["vr_tekli", "vr_besli"], ek: true, para: ["try"] } }).then(({ istek, ...r }) => r), { not: false, satin: false, talep: true, ek: false });
  assert.deepEqual(await calistir({ satin_al: { paket: [], ek: false, para: [] } }).then(({ istek, ...r }) => r), { not: false, satin: true, talep: false, ek: true });
});
