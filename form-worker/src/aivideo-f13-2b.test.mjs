// node --test src/aivideo-f13-2b.test.mjs — F13-2b AI Video haftalık özet + onay eşiği + çarpan + rapor (yalnız yönetimde görünür).
// Plan ~/smc-ai-video/F13-2-PLAN.md §2, §4 "F13-2b", §7 madde 3, 4, 5, 7, 14, 15. Kapsam: takvim (ISO hafta, İstanbul günü),
// onay eşiği (28 gün, ≥3 bağımsız kaynak, karşı ≤ %25, ≥2 gün, ortak IP/sosyal tek kaynak, ip_iz boş sayılmaz, haftalık tekil,
// müşteri haftada ≤30, yönetim reddi geçer), çarpan sınırları ve idempotentlik, çeşitlilik ihlali → çarpanlar 1, cron adımları ve
// D1 bütçesi (≤10), rapor ≤16 KB, not_metin yalnız rapora, bayrak 0 iken DB ve üretim girdileri bayt-aynı, yönetim ucu.
// D1 yerine node:sqlite; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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

const AVM = await import("./aivideo.js");
const { platform } = await import("./platform.js");
const R = await import("./aivideo-puan-rapor.js");
const { kutuphaneSec, yarMesajVeri } = await import("./aivideo-sahne.js");
const { gorselSec, GORSEL_DIL } = await import("./aivideo-gorsel-dil.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);
const yorumsuzJs = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/[^\n]*/g, "");

function d1(db, c = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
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

// Kullanıcılar: A=1 basic, B=2 basic + admin (yönetim), E=3 enterprise, D=4 demo, T=5 demo, P=6 pro; uygun müşteriler musteri() ile
function freshDb({ og = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  for (const n of ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan"]) db.exec(M(n));
  if (og) db.exec(M("0042_aivideo_puan_ogren"));
  db.exec(M("0023_email_verify")); db.exec(M("0024_ipban_maillog"));
  const u = (ch, plan) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise"); u("D", "demo"); u("T", "demo"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  db.prepare("UPDATE users SET email_verified = 1").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const ayar = (db, k, v) => db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, 1) ON CONFLICT (anahtar) DO UPDATE SET deger = excluded.deger").run(k, v);
// Genişletilmiş uygun müşteri: doğrulanmış, ücretli, 30 günlük, 2 farklı günde aivideo üretimi
let mN = 0;
function musteri(db) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at, email_verified) VALUES (?, ?, 'M', 'brand', 'x', 'pro', NULL, datetime('now', '-30 days'), 1)")
    .run(SMC, `m${++mN}@ornek.test`).lastInsertRowid);
  for (const day of ["2026-12-15", "2026-12-16"]) db.prepare("INSERT INTO llm_usage (day, user_id, feature, n, n_fail) VALUES (?, ?, 'aivideo_plan', 1, ?)").run(day, id, id % 2);
  return id;
}
let oN = 0;
function oy(db, o) {
  const t = ++oN;
  db.prepare(`INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, etiketler, not_metin, kip, gorsel_dil, kod_id, surum, yonetim, uygun, day,
      created_at, updated_at, ip_iz) VALUES (?, ?, ?, ?, ?, ?, ?, 'yaratici', ?, ?, ?, ?, 1, ?, ?, ?, ?)`)
    .run(o.uid, o.proje ?? `p-${t}`, o.hedef ?? "film", o.sahne_i ?? -1, o.yildiz ?? 5, o.etiketler ?? "[]", o.not ?? null,
      o.gd === undefined ? "hy" : o.gd, o.kod_id ?? null, o.surum ?? null, o.yonetim ?? 0, o.day ?? "2026-12-15", 1e6 + t, 1e6 + t,
      o.ip === undefined ? `ip-${o.uid}` : o.ip);
}

// Pazartesi 2026-12-21; raporlanan hafta 2026-W51 (Pzt 14.12 – Paz 20.12, Perşembe 17.12)
const NOW = Date.parse("2026-12-21T03:17:00Z");
const saat = (h, gun = 0) => NOW + (h - 3) * 3600e3 + gun * 864e5;
const tick = (db, h, c = { n: 0 }, gun = 0) => R.puanRaporTick({ DB: d1(db, c) }, saat(h, gun));
// Raporlanan haftada 12 kartın her birinden k görsel (çeşitlilik ölçülebilir ve sağlıklı)
function cesitli(db, k = 3) {
  const z = R.raporHafta(NOW);
  let i = 0;
  for (const g of GORSEL_DIL) for (let j = 0; j < k; j++, i++)
    db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (1, ?, ?, 'yaratici', 1, NULL, 'x', NULL, ?)")
      .run(`g-${i}`, g.kod, z.basMs + 3600e3 * (i + 1));
}
const satir = (db, tur, deger, aile = "") => one(db, "SELECT * FROM aivideo_puan_ozet WHERE tur = ? AND deger = ? AND aile = ?", tur, deger, aile);
const dokum = db => JSON.stringify(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all()
  .map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}"`).all().map(r => JSON.stringify(r)).sort()]));

async function pcall(db, method, path, { who = "B" } = {}) {
  const headers = { "cf-connecting-ip": "10.0.0.1" };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method, headers });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, APP, async () => {});
  return { status: res.status, body: await res.json() };
}

// Senaryo: hafta W51'de birim başına (kart) oylar. Dönüş: kullanılan müşteri kimlikleri
function senaryo(db) {
  const c = Array.from({ length: 13 }, () => musteri(db));
  const [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12] = c;
  // hy: 5 ayrı kaynak olumlu, iki gün; c1 aynı hafta 10 kez daha (haftalık tekil → 1); uygun olmayan A olumsuz (sayılmaz)
  for (const [u, day] of [[c1, "2026-12-15"], [c2, "2026-12-15"], [c3, "2026-12-15"], [c4, "2026-12-16"], [c5, "2026-12-16"]])
    oy(db, { uid: u, gd: "hy", day, etiketler: '["renk_guzel"]' });
  for (let i = 0; i < 10; i++) oy(db, { uid: c1, gd: "hy", day: "2026-12-16", not: i ? null : "GIZLI-NOT-15 musteri notu" });
  oy(db, { uid: 1, gd: "hy", yildiz: 1, ip: "ip-A", etiketler: '["renk_kotu"]' });
  // im: aynı ip_iz paylaşan üç hesap → tek kaynak
  for (const [u, day] of [[c6, "2026-12-15"], [c7, "2026-12-16"], [c8, "2026-12-16"]]) oy(db, { uid: u, gd: "im", day, ip: "ortak-ag" });
  // kk: ip_iz boş üç müşteri → hiç sayılmaz
  for (const [u, day] of [[c9, "2026-12-15"], [c10, "2026-12-16"], [c11, "2026-12-16"]]) oy(db, { uid: u, gd: "kk", day, ip: null });
  // vr/ic: c12 haftada 30 puan sınırı (önce 30 vr, sonra ic → ic düşer)
  for (let i = 0; i < 30; i++) oy(db, { uid: c12, gd: "vr" });
  oy(db, { uid: c12, gd: "ic" });
  // kl: 4 müşteri olumlu, yönetim olumsuz → yönetim reddi geçer
  for (const [u, day] of [[c1, "2026-12-15"], [c2, "2026-12-15"], [c3, "2026-12-16"], [c4, "2026-12-16"]]) oy(db, { uid: u, gd: "kl", day });
  oy(db, { uid: 2, gd: "kl", yildiz: 1, yonetim: 1, ip: null });
  // ec: yönetim tek başına onaylar (+ iki müşteri → A = 3 + 2 = 5)
  oy(db, { uid: 2, gd: "ec", yonetim: 1, ip: null });
  oy(db, { uid: c1, gd: "ec" }); oy(db, { uid: c2, gd: "ec", day: "2026-12-16" });
  // ub 3:1 onaylı; gb 3:2 onaysız
  for (const [u, y, day] of [[c1, 5, "2026-12-15"], [c2, 5, "2026-12-16"], [c3, 5, "2026-12-16"], [c4, 1, "2026-12-16"]]) oy(db, { uid: u, gd: "ub", yildiz: y, day });
  for (const [u, y, day] of [[c1, 5, "2026-12-15"], [c2, 5, "2026-12-16"], [c3, 5, "2026-12-16"], [c4, 1, "2026-12-16"], [c5, 2, "2026-12-15"]]) oy(db, { uid: u, gd: "gb", yildiz: y, day });
  // rg: üç kaynak ama tek gün → onaysız
  for (const u of [c1, c2, c3]) oy(db, { uid: u, gd: "rg", day: "2026-12-15" });
  // fm: 28 günden eski (çarpan penceresinde, onay penceresi dışında)
  for (const [u, day] of [[c1, "2026-11-10"], [c2, "2026-11-11"], [c3, "2026-11-11"]]) oy(db, { uid: u, gd: "fm", day });
  // ng: film 3 yıldız nötr → düşer
  oy(db, { uid: c1, gd: "ng", yildiz: 3 });
  // kod/kütüphane/teknik: klip sahne kodu, yönetim olumsuz → kara
  const kid = Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, kod, boyut, durum, created_at)
    VALUES (2, 'pk', 0, 'par', 'kutuphane', 5, 'av-sahne10-yk', 'y.kod()', 7, 'cizildi', 1)`).run().lastInsertRowid);
  oy(db, { uid: 2, proje: "pk", hedef: "sahne", sahne_i: 0, yildiz: 1, gd: null, kod_id: kid, yonetim: 1, ip: null });
  return { c, kid };
}

// ---- takvim ----
test("takvim: ISO hafta uç durumları, JS Perşembe = SQL date(day,'-3 days','weekday 4'), raporHafta ve raporSaat", () => {
  assert.equal(R.isoHafta("2027-01-01"), "2026-W53");
  assert.equal(R.isoHafta("2024-12-30"), "2025-W01");
  assert.equal(R.isoHafta("2021-01-03"), "2020-W53");
  assert.equal(R.isoHafta("2026-12-17"), "2026-W51");
  const db = new DatabaseSync(":memory:");
  for (let i = 0; i < 800; i++) {
    const g = R.gunEkle("2024-12-20", i);
    assert.equal(R.persembe(g), db.prepare(`SELECT ${R.PERSEMBE_SQL("?")} t`).get(g).t, g);
    assert.match(R.isoHafta(g), R.HAFTA_RE);
  }
  assert.deepEqual(R.raporHafta(NOW), { hafta: "2026-W51", bas: "2026-12-14", son: "2026-12-20", thu: "2026-12-17",
    basMs: Date.parse("2026-12-13T21:00:00Z"), sonMs: Date.parse("2026-12-20T21:00:00Z") });
  // İstanbul Pazartesi 00:30 = UTC Pazar 21:30 → yine aynı biten hafta
  assert.equal(R.raporHafta(Date.parse("2026-12-20T21:30:00Z")).hafta, "2026-W51");
  assert.equal(R.raporHafta(Date.parse("2026-12-20T20:30:00Z")).hafta, "2026-W50");
  const s = h => R.raporSaat(saat(h));
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9, 14, 15].map(s), [0, 1, 2, 3, 4, 5, 5, 5, 5, 0]);
  assert.equal(R.raporSaat(saat(3, -1)), 0, "Pazar");
  assert.equal(R.raporSaat(saat(3, 1)), 0, "Salı");
  for (const h of ["2026-W00", "2026-W54", "26-W10", "2026-w10", "2026-W1"]) assert.ok(!R.HAFTA_RE.test(h), h);
});

// ---- madde 4: onay eşiği (saf) ----
const o = (src, d, gun, thu = "2026-12-17", son = 1) => ({ src, thu, d, gmin: gun, gmax: gun, son });
test("onayKarar: ≥3 kaynak + ≥2 gün onaylar; 2 kaynak, tek gün, karşı > %25, 28 günden eski onaylamaz; yönetim tek başına onaylar, reddi geçer", () => {
  const T = "2026-12-17";
  assert.equal(R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-15"), o("k3", 1, "2026-12-16")], T).onayli, true);
  assert.equal(R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-16")], T).onayli, false, "2 kaynak");
  assert.equal(R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-15"), o("k3", 1, "2026-12-15")], T).onayli, false, "tek gün");
  const k31 = R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-16"), o("k3", 1, "2026-12-16"), o("k4", -1, "2026-12-16")], T);
  assert.deepEqual([k31.onayli, k31.coklu, k31.kArt, k31.kEks], [true, 1, 3, 1], "3:1 = %25");
  const k32 = R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-16"), o("k3", 1, "2026-12-16"), o("k4", -1, "2026-12-16"), o("k5", -1, "2026-12-15")], T);
  assert.equal(k32.onayli, false, "3:2");
  // olumsuz çoğunluk da onaylı birim (kötü yönde)
  assert.equal(R.onayKarar([o("k1", -1, "2026-12-15"), o("k2", -1, "2026-12-16"), o("k3", -1, "2026-12-16")], T).coklu, -1);
  // 28 gün: rapor Perşembesinden 3 hafta öncesi dahil, 4 hafta öncesi değil
  const eski = R.onayKarar([o("k1", 1, "2026-11-17", "2026-11-19"), o("k2", 1, "2026-11-18", "2026-11-19"), o("k3", 1, "2026-11-18", "2026-11-19")], T);
  assert.deepEqual([eski.onayli, eski.A], [false, 3], "çarpan için 12 haftada sayılır, onaya girmez");
  assert.equal(R.onayKarar([o("k1", 1, "2026-11-25", "2026-11-26"), o("k2", 1, "2026-11-26", "2026-11-26"), o("k3", 1, "2026-11-26", "2026-11-26")], T).onayli, true);
  // 12 haftadan eski hiç sayılmaz
  assert.equal(R.onayKarar([o("k1", 1, "2026-09-01", "2026-09-03")], T).A, 0);
  // yönetim
  const y = R.onayKarar([o("y", 1, "2026-12-15")], T);
  assert.deepEqual([y.onayli, y.yonetim, y.yonSon, y.A], [true, true, 1, 3]);
  const red = R.onayKarar([o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-16"), o("k3", 1, "2026-12-16"), o("k4", 1, "2026-12-16"), o("y", -1, "2026-12-16")], T);
  assert.deepEqual([red.onayli, red.yonSon, red.coklu, red.A, red.E], [true, -1, 0, 0, 3], "müşteri çoğunluğu yönetim reddini geçemez");
  // yönetimin son oyu belirler (önce olumsuz, sonra olumlu)
  assert.equal(R.onayKarar([o("y", -1, "2026-12-08", "2026-12-10", 10), o("y", 1, "2026-12-15", T, 20)], T).yonSon, 1);
});

test("haftalikOylar: aynı kaynak aynı hafta tek oy (çoğunluk; eşitlik düşer), kaynaksız hesap düşer, yönetim 'y'", () => {
  const kaynak = new Map([[10, "k10"], [11, "k10"], [12, "k12"]]);
  const r = (user_id, a, e, thu = "2026-12-17", yonetim = 0) => ({ tur: "kart", deger: "hy", aile: "", user_id, yonetim, thu, a, e, amin: "2026-12-15", amax: "2026-12-16", emin: "2026-12-15", emax: "2026-12-15", ason: 5, eson: 4 });
  const m = R.haftalikOylar([r(10, 3, 0), r(11, 0, 1), r(12, 1, 1), r(13, 5, 0), r(2, 0, 2, "2026-12-17", 1), r(10, 1, 0, "2026-12-10")], kaynak);
  const l = m.get("kart\u0001hy\u0001");
  assert.deepEqual(l.map(x => [x.src, x.thu, x.d]).sort(), [["k10", "2026-12-10", 1], ["k10", "2026-12-17", 1], ["y", "2026-12-17", -1]]);
});

// ---- madde 5: çarpan ----
test("carpanHesap: sınırlar [0,7; 1,3], haftalık ±0,2, A+E<5 ya da onaysız → 1, 10:0 → 1,09", () => {
  assert.equal(R.carpanHesap(10, 0, 1, true), 1.09);
  assert.equal(R.carpanHesap(0, 10, 1, true), 0.91);
  assert.equal(R.carpanHesap(3, 1, 1.2, true), 1, "A+E < 5");
  assert.equal(R.carpanHesap(50, 0, 1, false), 1, "onaysız");
  assert.equal(R.carpanHesap(10, 0, "bozuk", true), 1.09, "geçersiz eski → 1");
  for (let A = 0; A <= 40; A += 3) for (let E = 0; E <= 40; E += 3) for (let e = 0.7; e <= 1.3001; e += 0.05) {
    const c = R.carpanHesap(A, E, e, true);
    assert.ok(c >= 0.7 && c <= 1.3, `${A},${E},${e} → ${c}`);
    if (A + E >= 5) assert.ok(Math.abs(c - e) <= 0.2 + 1e-9, `${A},${E},${e} → ${c}`);
  }
  // uçtaki eski: aşırı olumluda bile tek haftada en çok 0,2 (0,7 → ≤ 0,9 değil; 0,7·0,7 + 0,3·1,3 = 0,88)
  assert.equal(R.carpanHesap(500, 0, 0.7, true), 0.88);
  assert.ok(R.carpanHesap(500, 0, 2, true) <= 1.3, "eski aralık dışıysa kırpılır");
  assert.ok(R.wilsonAlt(10, 10) > 0.69 && R.wilsonAlt(10, 10) < 0.73);
  assert.equal(R.wilsonAlt(0, 0), 0);
});

// ---- madde 7: çeşitlilik ----
test("cesitlilik: sağlıklı dağılım ihlalsiz; tek kart, düşük entropi, kart sayısı düşüşü ve <30 örnek ihlal", () => {
  const her = (w, kartlar, k) => kartlar.map(g => ({ w, gorsel_dil: g, n: k }));
  const K = GORSEL_DIL.map(g => g.kod);
  const iyi = R.cesitlilik(her(4, K, 3));
  assert.deepEqual([iyi.toplam, iyi.farkli, iyi.entropi, iyi.ihlal, iyi.kesif_pay, iyi.N, iyi.pay_ust], [36, 12, 1, false, null, 12, 0.125]);
  const tek = R.cesitlilik([{ w: 4, gorsel_dil: "hy", n: 40 }]);
  assert.ok(tek.ihlal && tek.ihlaller.includes("en_sik_pay") && tek.ihlaller.includes("entropi"), JSON.stringify(tek.ihlaller));
  assert.deepEqual(R.cesitlilik(her(4, K, 2)).ihlaller, ["yetersiz_ornek"], "24 < 30");
  assert.deepEqual(R.cesitlilik([]).ihlaller, ["yetersiz_ornek"]);
  // önceki 4 hafta 12 kart, bu hafta 9 kart: farklı kart düşüşü (< %90) + entropi tabandan > %5 düşük
  const dus = R.cesitlilik([...her(0, K, 3), ...her(1, K, 3), ...her(2, K, 3), ...her(3, K, 3), ...her(4, K.slice(0, 9), 4)]);
  assert.equal(dus.taban.hafta, 4);
  assert.ok(dus.ihlaller.includes("farkli_kart") && dus.ihlaller.includes("entropi"), JSON.stringify(dus.ihlaller));
  // tek bir kart %15'i geçerse (N = 12 için üst sınır 1,5/12 = 0,125)
  const ag = R.cesitlilik([...her(4, K.slice(1), 3), { w: 4, gorsel_dil: K[0], n: 8 }]);
  assert.deepEqual(ag.ihlaller, ["en_sik_pay"]);
});

// ---- madde 4 + 5 + 7 bütünleşik: adım 1–3 özet ----
test("adım 1+2+3 özet: ortak IP tek kaynak, ip_iz boş sayılmaz, haftada 30 sınırı, haftalık tekil, yönetim reddi geçer, eşikler, kara; idempotent", async () => {
  const db = freshDb();
  ayar(db, "puan_rapor", "1");
  cesitli(db);
  const { kid } = senaryo(db);
  const c = { n: 0 };
  const r = await tick(db, 3, c);
  assert.deepEqual(r, { d1: 5, adim: 1 });
  assert.equal(c.n, r.d1);
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_puan_ozet").n, 0, "adım 1 özet yazmaz");
  const ara1 = JSON.parse(one(db, "SELECT veri FROM aivideo_puan_rapor WHERE hafta = '2026-W51'").veri);
  assert.ok(Array.isArray(ara1.kaynak) && ara1.kaynak.length % 2 === 0 && ara1.kaynak_n > 0 && ara1.cesitlilik, JSON.stringify(ara1).slice(0, 200));
  const c2 = { n: 0 };
  const r2 = await tick(db, 4, c2);
  assert.deepEqual(r2, { d1: 3, adim: 2 });
  assert.equal(c2.n, r2.d1);
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_puan_ozet").n, 0, "adım 2 özet yazmaz");
  const ara2 = JSON.parse(one(db, "SELECT veri FROM aivideo_puan_rapor WHERE hafta = '2026-W51'").veri);
  assert.equal(ara2.kaynak, undefined, "adım 2 hesap→kaynak eşlemesini ara veriden siler");
  assert.ok(R.oyAc(ara2.oy) instanceof Map && ara2.oy_satir > 0 && ara2.kaynak_n === ara1.kaynak_n && ara2.cesitlilik, JSON.stringify(ara2).slice(0, 200));
  const c3 = { n: 0 };
  const r3 = await tick(db, 5, c3);
  assert.deepEqual(r3, { d1: 5, adim: 3 });
  assert.equal(c3.n, r3.d1);
  const hy = satir(db, "kart", "hy");
  assert.deepEqual([hy.art, hy.eks, hy.kaynak_art, hy.kaynak_eks, hy.onayli, hy.carpan, hy.carpan_eski, hy.hafta], [5, 0, 5, 0, 1, 1.083, 1, "2026-W51"],
    "haftalık tekil (c1 11 oy → 1), uygun olmayan A sayılmaz");
  const im = satir(db, "kart", "im");
  assert.deepEqual([im.art, im.kaynak_art, im.onayli, im.carpan], [1, 1, 0, 1], "ortak ip_iz tek kaynak");
  assert.equal(satir(db, "kart", "kk"), undefined, "ip_iz boş müşteri sayılmaz");
  assert.equal(satir(db, "kart", "ic"), undefined, "haftada 30 puan sınırı");
  assert.equal(satir(db, "kart", "vr").art, 1);
  const kl = satir(db, "kart", "kl");
  assert.deepEqual([kl.art, kl.eks, kl.yon_eks, kl.yon_art, kl.onayli, kl.kaynak_art, kl.carpan], [0, 3, 1, 0, 1, 4, 1], "yönetim reddi geçer");
  const ec = satir(db, "kart", "ec");
  assert.deepEqual([ec.art, ec.yon_art, ec.onayli, ec.carpan], [5, 1, 1, 1.083]);
  assert.equal(satir(db, "kart", "ub").onayli, 1, "3:1");
  assert.equal(satir(db, "kart", "gb").onayli, 0, "3:2");
  assert.equal(satir(db, "kart", "rg").onayli, 0, "tek gün");
  assert.deepEqual([satir(db, "kart", "fm").onayli, satir(db, "kart", "fm").art], [0, 3], "28 günden eski");
  assert.equal(satir(db, "kart", "ng"), undefined, "3 yıldız nötr");
  assert.deepEqual([satir(db, "kutuphane", "5", "klip").kara, satir(db, "kod", String(kid), "klip").kara, satir(db, "teknik", "par", "klip").kara], [1, 1, 0]);
  // onaysız ya da A+E<5 birimin çarpanı 1
  for (const s of db.prepare("SELECT * FROM aivideo_puan_ozet").all()) if (!s.onayli || s.art + s.eks < 5) assert.equal(s.carpan, 1, `${s.tur}/${s.deger}`);
  const veri = JSON.parse(one(db, "SELECT veri FROM aivideo_puan_rapor WHERE hafta = '2026-W51'").veri);
  assert.equal(veri.cesitlilik.ihlal, false);
  assert.ok(veri.ozet.onayli >= 5 && veri.ozet.kara === 2, JSON.stringify(veri.ozet));
  // idempotent: adım yarıda kalıp yeniden çalışırsa aynı sonuç (eski = o satırın carpan_eski'si)
  assert.deepEqual([veri.kaynak, veri.oy], [undefined, undefined], "adım 3 ara oy paketini siler");
  assert.equal(veri.ozet.kaynak, ara1.kaynak_n);
  const once = dokum(db);
  const uc = async () => [(await tick(db, 5)).adim, (await tick(db, 5)).adim, (await tick(db, 5)).adim];
  db.prepare("UPDATE aivideo_puan_rapor SET adim = 0").run();
  assert.deepEqual(await uc(), [1, 2, 3]);
  assert.equal(dokum(db), once);
  // adim 1 kayıtlı ama ara veride kaynak yok (eski sürümden kalma) → adım 1 yeniden çalışır, sonra 2, 3
  db.prepare("UPDATE aivideo_puan_rapor SET adim = 1, veri = '{}'").run();
  assert.deepEqual(await uc(), [1, 2, 3]);
  assert.equal(dokum(db), once);
  // adim 2 kayıtlı ama oy paketi yok/bozuk (eski 4 adımlı sürümden kalma) → adım 1'e düşer
  for (const bozuk of ['{}', '{"kaynak":[],"oy":{"t":[],"g":[],"b":[["x",0]]}}']) {
    db.prepare("UPDATE aivideo_puan_rapor SET adim = 2, veri = ?").run(bozuk);
    assert.deepEqual(await uc(), [1, 2, 3], bozuk);
    assert.equal(dokum(db), once);
  }
  // sonraki hafta: bu hafta oy almayan eski satırlar etkisizleşir, önceki çarpan carpan_eski'de
  db.prepare("INSERT INTO aivideo_puan_ozet (tur, deger, aile, art, eks, kaynak_art, kaynak_eks, yon_art, yon_eks, carpan, carpan_eski, onayli, kara, hafta, updated_at) VALUES ('kart', 'zz', '', 9, 0, 3, 0, 0, 0, 1.2, 1.1, 1, 0, '2026-W40', 1)").run();
  db.prepare("UPDATE aivideo_puan_rapor SET adim = 0").run();
  assert.deepEqual(await uc(), [1, 2, 3]);
  const zz = satir(db, "kart", "zz");
  assert.deepEqual([zz.carpan, zz.carpan_eski, zz.onayli, zz.hafta], [1, 1.2, 0, "2026-W51"]);
});

test("madde 7: çeşitlilik ihlali (örnek yok) → bütün çarpanlar 1, rapor ihlali taşır", async () => {
  const db = freshDb();
  ayar(db, "puan_rapor", "1");
  senaryo(db);
  await tick(db, 3);
  await tick(db, 4);
  await tick(db, 5);
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_puan_ozet WHERE carpan <> 1").n, 0);
  assert.equal(satir(db, "kart", "hy").onayli, 1, "onay ölçülür, yalnız çarpan 1");
  const veri = JSON.parse(one(db, "SELECT veri FROM aivideo_puan_rapor").veri);
  assert.deepEqual([veri.cesitlilik.ihlal, veri.cesitlilik.ihlaller], [true, ["yetersiz_ornek"]]);
});

// ---- madde 14: cron adımları, D1 bütçesi, boyut ----
test("cron: gün/saat dışı 0 sorgu; bayrak 0 → 1 sorgu, yazım yok; adımlar 03/04/05/06/07:17, aynı saat tekrarı boş; her adım ≤10 D1", async () => {
  const db = freshDb();
  cesitli(db);
  senaryo(db);
  for (const [h, g] of [[3, -1], [2, 0], [15, 0], [3, 1], [20, 0]]) {
    const c = { n: 0 };
    assert.deepEqual(await tick(db, h, c, g), { d1: 0, adim: null }, `${h}/${g}`);
    assert.equal(c.n, 0);
  }
  const d0 = dokum(db);
  for (const v of [null, "0", "2", "x"]) {
    if (v !== null) ayar(db, "puan_rapor", v);
    for (let h = 3; h <= 14; h++) {
      const c = { n: 0 };
      assert.deepEqual(await tick(db, h, c), { d1: 1, adim: null });
      assert.equal(c.n, 1);
    }
  }
  db.prepare("DELETE FROM llm_ayar WHERE anahtar = 'puan_rapor'").run();
  assert.equal(dokum(db), d0, "bayrak kapalıyken hiçbir tablo değişmez");
  ayar(db, "puan_rapor", "1");
  const beklenen = [[3, 1, 5], [3, null, 1], [4, 2, 3], [4, null, 1], [5, 3, 5], [5, null, 1], [6, 4, 3], [6, null, 1], [7, 5, 10], [7, null, 1], [8, null, 1], [14, null, 1]];
  for (const [h, adim, n] of beklenen) {
    const c = { n: 0 };
    const r = await tick(db, h, c);
    assert.deepEqual([r.adim, r.d1, r.hata], [adim, n, undefined], `${h}:17`);
    assert.equal(c.n, r.d1);
    assert.ok(r.d1 <= R.PUAN_RAPOR_D1_MAX);
  }
  const rap = one(db, "SELECT * FROM aivideo_puan_rapor WHERE hafta = '2026-W51'");
  assert.equal(rap.adim, 5);
  assert.ok(Buffer.byteLength(rap.veri) <= R.RAPOR_MAX_BAYT);
  const v = JSON.parse(rap.veri);
  assert.equal(v.surum, "f13-2b-1");
  assert.deepEqual(v.ornek, { aktif: 0, gizli: 0, eklenen: 0, kullanim: 0, boyut_max: null, iz: 0, kopya: 0, yenileme: "2d" });
  assert.ok(v.birim.kart.some(b => b.deger === "hy" && b.onayli === 1 && b.yeni === 1.083 && b.eski === 1));
  assert.ok(v.hesap.uygun >= 10 && v.hesap.yonetim === 1 && v.hesap.diger >= 1, JSON.stringify(v.hesap));
  assert.ok(v.etiket.arti.some(e => e.kod === "renk_guzel") && v.etiket.eksi.some(e => e.kod === "renk_kotu"));
  assert.ok(v.hata.cagri > 0 && v.hata.hata > 0 && v.llm.length === 1);
  assert.ok(v.kol.length > 0);
  // geç başlama: 05:17'de adim 0 → önce adım 1 çalışır (adım n en erken n+2); 4. adım 06'yı bekler
  const db2 = freshDb();
  ayar(db2, "puan_rapor", "1");
  assert.equal((await tick(db2, 5)).adim, 1);
  assert.equal((await tick(db2, 5)).adim, 2);
  assert.equal((await tick(db2, 5)).adim, 3);
  assert.equal((await tick(db2, 5)).adim, null);
  assert.equal((await tick(db2, 13)).adim, 4);
  assert.equal((await tick(db2, 14)).adim, 5);
  assert.equal((await tick(db2, 14)).adim, null);
  // 0042 yoksa atmaz, hata döner
  const db3 = freshDb({ og: false });
  ayar(db3, "puan_rapor", "1");
  const h = await tick(db3, 3);
  assert.equal(h.adim, null);
  assert.ok(h.hata && h.d1 <= R.PUAN_RAPOR_D1_MAX);
});

test("raporSigdir: ≤16 KB, listeler sondan kırpılır (kirpildi); sığmayan rapor yalnız başlık + rapor_buyuk", () => {
  const notlar = Array.from({ length: 400 }, (_, i) => ({ hedef: "film", yildiz: 3, yonetim: 0, day: "2026-12-15", not: "ç".repeat(280) + i }));
  const r = { hafta: "2026-W51", bas: "2026-12-14", son: "2026-12-20", birim: { kart: [{ deger: "hy" }] }, notlar };
  const s = R.raporSigdir(r);
  assert.ok(Buffer.byteLength(s) <= R.RAPOR_MAX_BAYT);
  const j = JSON.parse(s);
  assert.equal(j.kirpildi, true);
  assert.ok(j.notlar.length > 0 && j.notlar.length < 400 && j.birim.kart.length === 1);
  const dev = R.raporSigdir({ hafta: "2026-W51", bas: "a", son: "b", ozet: { x: "a".repeat(20000) } });
  assert.deepEqual(JSON.parse(dev), { hafta: "2026-W51", bas: "a", son: "b", kirpildi: true, hata: "rapor_buyuk" });
  const kucuk = R.raporSigdir({ hafta: "2026-W51", notlar: [] });
  assert.equal(JSON.parse(kucuk).kirpildi, undefined);
});

test("index.js: cron puanRaporTick'i saatlik dalda en sonda, kalan bütçe + ağır iş bilgisiyle çağırır; hata halinde PUAN_RAPOR_D1_MAX düşer", () => {
  const src = read("./index.js");
  assert.match(src, /import \{[^}]*\bpuanRaporTick\b[^}]*\bPUAN_RAPOR_D1_MAX\b[^}]*\} from "\.\/aivideo-puan-rapor\.js"/);
  // cronpzt: pencere turun anıyla (scheduledTime; yoksa şimdiki an, cronSaat ile aynı kaynak) okunur, gerçek saatle değil
  assert.match(src, /await puanRaporTick\(env, cronAn\(event\?\.scheduledTime\), \{ d1, agir \}\)/);
  assert.match(src, /\{ d1: PUAN_RAPOR_D1_MAX \}/);
  // cron17: sabit temizlikler tek batch'te (cron-saatlik.js); harcadığı ifade sayısı (tm.d1), e-posta işaretleri ve varlık silmesi baştan düşülür
  assert.match(src, /let d1 = Math\.max\(0, 50 - tm\.d1 - results\.length - vd1\);/, "bütçe satırı");
  assert.match(src, /const kalan = n => \{ d1 = Math\.max\(0, d1 - \(Number\(n\) \|\| 0\)\); \};/);
  // sıra: temizlik batch'i (puan saklama dahil) → ödeme → radar → rapor (rapor en sonda; ondan sonra D1 harcayan iş yok).
  // cron17c: senkron (syncDue) saatlik dalda değil, */5 dalının senkron turunda
  const dal = src.slice(src.indexOf("    const saat = cronSaat(event?.scheduledTime);"));
  const sira = ["await saatlikTemizlik(env, saat)", "await odemeCron(", "await radarTick(", "await puanRaporTick("].map(x => dal.indexOf(x));
  assert.ok(sira.every((x, i) => x >= 0 && (i === 0 || x > sira[i - 1])), JSON.stringify(sira));
  assert.ok(!dal.slice(0, dal.indexOf("// salescorner rakip analizi")).includes("await syncDue("), "saatlik dalda senkron yok");
});

test("puanRaporTick: ağır iş ya da bütçe < PUAN_RAPOR_D1_MAX → 0 ifade, ertelenir; pencere dışında ertele yok", async () => {
  const db = freshDb();
  ayar(db, "puan_rapor", "1");
  const t = (h, o, c) => R.puanRaporTick({ DB: d1(db, c) }, saat(h), o);
  for (const [o, e] of [[{ agir: true }, "agir"], [{ d1: R.PUAN_RAPOR_D1_MAX - 1 }, "butce"], [{ d1: 0 }, "butce"], [{ d1: -3 }, "butce"], [{ d1: NaN }, "butce"]]) {
    const c = { n: 0 };
    assert.deepEqual(await t(3, o, c), { d1: 0, adim: null, ertele: e }, JSON.stringify(o));
    assert.equal(c.n, 0);
  }
  assert.deepEqual(await t(15, { agir: true }), { d1: 0, adim: null });
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_puan_rapor").n, 0);
  const c = { n: 0 };
  assert.deepEqual(await t(3, { d1: R.PUAN_RAPOR_D1_MAX }, c), { d1: 5, adim: 1 });
  assert.equal(c.n, 5);
});

test("kaynakPaketle/kaynakAc: gidiş-dönüş aynı Map; bozuk girdi null", () => {
  const m = new Map([[7, "y"], [9, "k9"], [12, "k9"], [40, "k33"]]);
  assert.deepEqual(R.kaynakPaketle(m), [7, 0, 9, 9, 12, 9, 40, 33]);
  assert.deepEqual([...R.kaynakAc(R.kaynakPaketle(m))], [...m]);
  assert.deepEqual([...R.kaynakAc([])], []);
  for (const a of [null, undefined, {}, "x", [1], [1, -1], [1, 1.5], ["1", 2], [1, "k1"]]) assert.equal(R.kaynakAc(a), null, JSON.stringify(a));
});

test("oyPaketle/oyAc: gidiş-dönüş aynı oylar (src, thu, d, gmin, gmax, son yalnız y'de); bozuk girdi null", () => {
  const oy = new Map([
    ["kart\u0001hy\u0001", [{ src: "y", thu: "2026-12-17", d: 1, gmin: "2026-12-14", gmax: "2026-12-16", son: 1765000000 }, { src: "k9", thu: "2026-12-17", d: -1, gmin: null, gmax: null, son: 5 }]],
    ["kod\u000112\u0001klip", [{ src: "k33", thu: "2026-12-10", d: 1, gmin: "2026-12-08", gmax: "2026-12-08", son: 0 }]],
  ]);
  const p = R.oyPaketle(oy);
  assert.deepEqual(Object.keys(p).sort(), ["b", "g", "t"]);
  const geri = R.oyAc(JSON.parse(JSON.stringify(p)));
  const bek = new Map([...oy].map(([k, a]) => [k, a.map(o => ({ ...o, son: o.src === "y" ? o.son : 0 }))]));
  assert.deepEqual([...geri].map(([k, a]) => [k, a.map(o => ({ ...o }))]), [...bek]);
  assert.deepEqual([...R.oyAc(R.oyPaketle(new Map()))], []);
  for (const a of [null, undefined, "x", [], {}, { t: [], g: [] }, { t: [], g: [], b: [["k", 0]] }, { t: ["a"], g: [], b: [["k", 0, 5, 1, -1, -1, 0]] },
    { t: ["a"], g: [], b: [["k", -1, 0, 1, -1, -1, 0]] }, { t: ["a"], g: [], b: [[7, 0, 0, 1, -1, -1, 0]] }, { t: ["a"], g: [3], b: [] }, { t: ["a"], g: [], b: [["k", 0, 0, 2, -1, -1, 0]] }]) assert.equal(R.oyAc(a), null, JSON.stringify(a));
});

// ---- ORTA-1 davranış testi: index.js scheduled, çok bekleyen e-posta ----
// cron17: saatlik temizlik tek D1 batch'i (cron-saatlik.js). Tam şema = schema.sql + bütün göçler (çakışan ifade atlanır, canlı D1 gibi);
// şema eksikse batch düşer, ifadeler tek tek koşar ve bütçeden 2 × ifade düşülür.
const tamamla = db => {
  for (const f of readdirSync(new URL("../migrations/", import.meta.url)).filter(f => f.endsWith(".sql")).sort()) {
    const sql = read(`../migrations/${f}`);
    try { db.exec(sql); continue; } catch {}
    for (const p of sql.split(/;\s*\n/)) { if (p.trim()) try { db.exec(p + ";"); } catch {} }
  }
};
test("index.js scheduled (Pazartesi 07:17 → UTC saat grubu 1, bayrak açık, rapor adım 5 sırada): temizlik tek batch; bekleyen e-posta kaç olursa olsun toplam D1 ≤ 50 (turda en çok 28 e-posta, cron17c); bütçe yetmezse rapor ertelenir, d1 negatife inmez", async () => {
  const { default: worker } = await import("./index.js");
  const tur = async (n, tam = true) => {
    const db = freshDb();
    if (tam) tamamla(db);
    ayar(db, "puan_rapor", "1");
    for (const h of [3, 4, 5, 6]) assert.ok((await tick(db, h)).adim, `hazırlık ${h}`);
    const ins = db.prepare("INSERT INTO submissions (site, page, fields, emailed) VALUES (?, '/iletisim', ?, 0)");
    for (let i = 0; i < n; i++) ins.run(SMC, JSON.stringify([["ad", `K${i}`], ["e-posta", `k${i}@ornek.test`]]));
    const c = { n: 0 }, gonderilen = [];
    const ham = d1(db, c);
    let batch = 0;
    const env = { DB: { ...ham, batch: async l => { batch++; return ham.batch(l); } }, MAIL: { send: async m => { gonderilen.push(m); } }, MAIL_FROM: "noreply@ornek.test", MAIL_TO: "to@ornek.test" };
    const eski = Date.now, log = console.log;
    Date.now = () => saat(7);
    console.log = () => {};
    try { await worker.scheduled({ cron: "17 * * * *" }, env); } finally { Date.now = eski; console.log = log; }
    assert.equal(gonderilen.length, Math.min(n, 28), `${n} bekleyen → ${gonderilen.length} e-posta`);
    return { n: c.n, batch, adim: one(db, "SELECT adim FROM aivideo_puan_rapor WHERE hafta = '2026-W51'").adim };
  };
  const sonuc = {};
  for (const n of [0, 5, 13, 20, 26, 33, 40]) sonuc[n] = await tur(n);
  if (process.env.SONUC_YAZ) process.stderr.write(JSON.stringify(sonuc) + "\n");
  for (const n of [0, 5, 13, 20, 26, 33, 40]) assert.ok(sonuc[n].n <= 50, `${n} e-posta → ${sonuc[n].n} ifade`);
  // saat 7: her saatlik 13 ifade (YouTube 5 + giriş denemesi 1 + cron17b yoklama 1 dahil) + grup 1 (üretim sayaçları 4) = 17 ifade, tek batch çağrısı
  // (cron17b: yoklama ödemede/radarda iş yok der → odemeCron ve radarTick çağrılmaz)
  assert.equal(sonuc[26].batch, 1, "temizlik tek batch (rapor ertelendi)");
  assert.equal(sonuc[0].batch, 2, "temizlik batch'i + rapor adımının batch'i");
  assert.deepEqual([sonuc[0].adim, sonuc[5].adim, sonuc[13].adim, sonuc[20].adim], [5, 5, 5, 5], "bütçe yeterken rapor adımı çalışır (eskiden 20 e-postada ertelenirdi)");
  assert.deepEqual([sonuc[26].adim, sonuc[33].adim, sonuc[40].adim], [4, 4, 4], "bütçe yetmezse rapor ertelenir");
  // 40 bekleyen (cron17 inceleme 1): bekleyen okuması en çok 28 satır (cron17c; cron17b'de 27) → temizlik (17) + 28 işaret = 45 (ödeme yoklamada boş:
  // eskiden + okuma/temizlik 2); cron17 öncesi 15 + 40 = 55 (> 50: sınırı aşan işaret düşer, e-posta ertesi saat yine giderdi). Kalan 12
  // sonraki saat. d1 negatife inmez
  assert.equal(sonuc[40].n, 17 + 28, JSON.stringify(sonuc));
  // şema eksik (cms_posts vb. yok): batch düşer, ifadeler tek tek; bütçe 2 × 17 düşer (sayaç da batch'i + tek tekleri sayar), e-postalar
  // yine gider, toplam 50'yi aşmaz
  const eksik = await tur(5, false);
  assert.ok(eksik.n <= 50, JSON.stringify(eksik));
  // cron17b: eksik şemada yoklama da düşer (abonelik yok) → bilinmiyor → odemeCron eskisi gibi koşar (okuma + temizlik 2)
  assert.equal(eksik.n, 2 * 17 + 5 + 2 + (eksik.adim === 5 ? 10 : 0), JSON.stringify(eksik));
});

// ---- madde 15: not_metin yalnız rapora ----
test("not_metin: yalnız RAPOR_NOT_SQL okur; özet tablosunda yok, rapor notlarında var; tablolara yalnız platform.js ve rapor modülü dokunur", async () => {
  const sqlExp = Object.entries(R).filter(([, v]) => typeof v === "string" && /\b(SELECT|INSERT|UPDATE)\b/.test(v));
  assert.ok(sqlExp.length >= 15);
  assert.deepEqual(sqlExp.filter(([, v]) => /not_metin/.test(v)).map(([k]) => k), ["RAPOR_NOT_SQL"]);
  const kod = yorumsuzJs(read("./aivideo-puan-rapor.js"));
  assert.ok(!/\bfetch\(|anthropic|messages\.create/i.test(kod), "rapor modülü LLM'e gitmez");
  const db = freshDb();
  ayar(db, "puan_rapor", "1");
  cesitli(db);
  senaryo(db);
  for (const h of [3, 4, 5, 6]) {
    await tick(db, h);
    assert.ok(!one(db, "SELECT veri FROM aivideo_puan_rapor").veri.includes("GIZLI-NOT-15"), `adım ${h - 2} ara verisinde not yok`);
  }
  await tick(db, 7);
  const ozetDokum = JSON.stringify(db.prepare("SELECT * FROM aivideo_puan_ozet").all());
  assert.ok(!ozetDokum.includes("GIZLI") && !ozetDokum.includes("musteri notu"));
  for (const t of ["aivideo_puan_ornek", "aivideo_ornek_iz", "aivideo_kural_aday"]) assert.equal(one(db, `SELECT COUNT(*) n FROM ${t}`).n, 0, t);
  const v = JSON.parse(one(db, "SELECT veri FROM aivideo_puan_rapor").veri);
  assert.ok(v.notlar.some(x => x.not === "GIZLI-NOT-15 musteri notu" && x.yonetim === 0));
  assert.ok(!JSON.stringify({ ...v, notlar: undefined }).includes("GIZLI"));
  // aivideo_puan_ozet / aivideo_puan_rapor'a üretim (istem, seçim) kodu dokunmaz
  const dokunan = readdirSync(new URL("./", import.meta.url)).filter(f => f.endsWith(".js"))
    .filter(f => /aivideo_puan_(ozet|rapor)\b/.test(yorumsuzJs(read(`./${f}`)))).sort();
  // F13-2c bilinçli genişletme: aivideo-puan-ogren.js kütüphane sıralaması için özeti OKUR (LEFT JOIN) ve yönetim
  // "Beğenmedim" kara UPSERT/geri alma deyimlerini taşır; başka satır yok (aşağıda satır kalıbı denetlenir).
  assert.deepEqual(dokunan, ["aivideo-puan-ogren.js", "aivideo-puan-rapor.js", "platform.js"]);
  const og = yorumsuzJs(read("./aivideo-puan-ogren.js"));
  for (const m of og.matchAll(/[^\n]*aivideo_puan_(ozet|rapor)\b[^\n]*/g))
    assert.match(m[0], /FROM aivideo_puan_ozet WHERE tur = 'kutuphane' GROUP BY deger\) z ON|FROM aivideo_puan_ozet WHERE tur = 'kod' GROUP BY deger\) zk ON|INSERT INTO aivideo_puan_ozet \(tur, deger, aile, hafta, updated_at, kara\) VALUES \('kutuphane'|UPDATE aivideo_puan_ozet SET kara = 0, updated_at = \? WHERE tur = 'kutuphane'/, m[0].trim().slice(0, 120));
  const pl = yorumsuzJs(read("./platform.js"));
  for (const m of pl.matchAll(/[^\n]*aivideo_puan_(ozet|rapor)\b[^\n]*/g))
    assert.match(m[0], /DELETE FROM aivideo_puan_ozet|aivideo_puan_rapor ORDER BY hafta|FROM aivideo_puan_rapor WHERE hafta = \?|"aivideo_puan_ozet", "aivideo_sahne_kod"/, m[0].trim().slice(0, 120));
});

// ---- madde 3: bayrak 0 iken ve tam rapordan sonra üretim girdileri bayt-aynı ----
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
// aivideo-f13-2a.test.mjs PIN ile aynı: F13-2b üretim yollarına dokunmaz
const PIN = { g: "ca08f1ac65b946c7", k: "04b465f46264b618", y: "c48b4651d26bb07e" };
test("madde 3: tam rapordan (özet + kara satırları dahil) sonra gorselSec, kutuphaneSec sırası ve yarMesajVeri bayt-aynı (PIN)", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', ?, 'onayli', ?, ?, 1)");
  for (let i = 1; i <= 12; i++) ins.run(`k${i}`, `h${i}`, i % 4 ? "9:16" : "1:1", i % 3, i % 2 ? "hy" : null);
  const a = await anlik(db);
  ayar(db, "puan_rapor", "1");
  cesitli(db);
  senaryo(db);
  // kütüphane 5 için kara satır + bir kod satırı özet tablosunda
  for (const h of [3, 4, 5, 6, 7]) assert.ok((await tick(db, h)).adim, `${h}:17`);
  assert.equal(satir(db, "kutuphane", "5", "klip").kara, 1);
  const b = await anlik(db);
  assert.deepEqual(b, a);
  assert.deepEqual(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, sha(v).slice(0, 16)])), PIN);
});

// ---- yönetim ucu ----
test("GET /app/admin/puan-rapor: yönetim 200 (son hafta + hafta listesi), yönetim dışı ve oturumsuz 404, geçersiz hafta 400, göç yoksa 503", async () => {
  const db = freshDb();
  ayar(db, "puan_rapor", "1");
  cesitli(db);
  senaryo(db);
  const bos = await pcall(db, "GET", "/app/admin/puan-rapor");
  assert.deepEqual([bos.status, bos.body.hafta, bos.body.rapor, bos.body.haftalar], [200, null, null, []]);
  for (const h of [3, 4, 5, 6, 7]) await tick(db, h);
  db.prepare("INSERT INTO aivideo_puan_rapor (hafta, veri, adim, created_at) VALUES ('2026-W50', '{\"hafta\":\"2026-W50\"}', 1, 5)").run();
  const r = await pcall(db, "GET", "/app/admin/puan-rapor");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.hafta, r.body.adim, r.body.rapor.hafta, r.body.olusma], ["2026-W51", 5, "2026-W51", saat(3)]);
  assert.deepEqual([r.body.rapor.kaynak, r.body.rapor.oy], [undefined, undefined], "hesap→kaynak eşlemesi ve oy paketi panele gitmez");
  assert.deepEqual(r.body.haftalar, [{ hafta: "2026-W51", adim: 5 }, { hafta: "2026-W50", adim: 1 }]);
  assert.ok(r.body.rapor.notlar.length >= 1);
  const r50 = await pcall(db, "GET", "/app/admin/puan-rapor?hafta=2026-W50");
  assert.deepEqual([r50.status, r50.body.adim, r50.body.rapor], [200, 1, { hafta: "2026-W50" }]);
  const yok = await pcall(db, "GET", "/app/admin/puan-rapor?hafta=2026-W01");
  assert.deepEqual([yok.status, yok.body.adim, yok.body.rapor], [200, null, null]);
  for (const h of ["2026-W99", "x", "2026-W5", "2026-W51'--"]) assert.equal((await pcall(db, "GET", `/app/admin/puan-rapor?hafta=${encodeURIComponent(h)}`)).status, 400, h);
  for (const who of ["A", "E", "P", null]) assert.equal((await pcall(db, "GET", "/app/admin/puan-rapor", { who })).status, 404, String(who));
  const eski = freshDb({ og: false });
  assert.equal((await pcall(eski, "GET", "/app/admin/puan-rapor")).status, 503);
});

test("CPU sınırları: adım 1 okumaları satır sınırlı; kaynakAnahtar tamsayı birleşim-bul aynı sonucu verir", async () => {
  assert.equal(R.OY_SATIR_MAX, 800); assert.equal(R.KAYNAK_SATIR_MAX, 800); assert.equal(R.OZET_MAX, 600);
  assert.match(R.OZET_OY_SQL, new RegExp(`LIMIT ${R.OY_SATIR_MAX}$`));
  assert.match(R.OZET_KAYNAK_SQL, new RegExp(`LIMIT ${R.KAYNAK_SATIR_MAX}$`));
  assert.match(R.OZET_SOSYAL_SQL, new RegExp(`LIMIT ${R.KAYNAK_SATIR_MAX}$`));
  assert.match(R.OZET_ESKI_SQL, /WHERE carpan <> 1 OR carpan_eski <> 1/);
  assert.match(R.OZET_ESKI_SQL, new RegExp(`LIMIT ${R.OZET_MAX}$`));
  const { kaynakAnahtar } = await import("./aivideo-puan-ogren.js");
  const k = kaynakAnahtar([
    { user_id: 9, ip_iz: "a", yonetim: 0 }, { user_id: 4, ip_iz: "a", yonetim: 0 }, { user_id: 7, ip_iz: "b", yonetim: 0 },
    { user_id: 8, ip_iz: "c", yonetim: 0 }, { user_id: 1, ip_iz: null, yonetim: 1 }, { user_id: 6, ip_iz: "x", yonetim: 1 },
    { user_id: 5, ip_iz: null, yonetim: 0 }, { user_id: 3, ip_iz: "c", yonetim: 0 },
  ], [{ user_id: 7, anahtar: "instagram:1" }, { user_id: 9, anahtar: "instagram:1" }, { user_id: 1, anahtar: "instagram:1" }]);
  assert.deepEqual(Object.fromEntries(k), { 1: "y", 6: "y", 9: "k4", 4: "k4", 7: "k4", 8: "k3", 3: "k3" });
});

// ---- F13-2c ONAY 12 madde 1: kara sahne (deger) bazında ----
test("ONAY 12/1 karaDeger + ozetHesapla: deger'in tüm ailelerindeki en son yönetim oyu belirler (A 1★ → B 5★ = 0; ters = 1)", () => {
  const birim = (aSon, bSon, aD, bD) => new Map([
    ["kutuphane\u00017\u0001klip", [o("y", aD, "2026-12-15", "2026-12-17", aSon)]],
    ["kutuphane\u00017\u0001k5", [o("y", bD, "2026-12-16", "2026-12-17", bSon)]],
    ["kod\u000141\u0001klip", [o("y", aD, "2026-12-15", "2026-12-17", aSon)]],
    ["kod\u000142\u0001k5", [o("y", bD, "2026-12-16", "2026-12-17", bSon)]],
    ["teknik\u0001par\u0001klip", [o("y", -1, "2026-12-15")]],
  ]);
  const kara = m => Object.fromEntries(R.ozetHesapla({ oylar: m, raporThu: "2026-12-17", hafta: "2026-W51" }).map(s => [`${s[0]}/${s[1]}/${s[2]}`, s[12]]));
  // A ailesinde 1★ (son 1), sonra B ailesinde 5★ (son 2) → deger 7'nin iki satırı da kara 0
  assert.deepEqual(kara(birim(1, 2, -1, 1)), { "kutuphane/7/klip": 0, "kutuphane/7/k5": 0, "kod/41/klip": 1, "kod/42/k5": 0, "teknik/par/klip": 0 });
  assert.deepEqual([...R.karaDeger(birim(1, 2, -1, 1), "2026-12-17")], ["kod\u000141"]);
  // ters sıra: A ailesinde 5★ (son 1), sonra B ailesinde 1★ (son 2) → iki satır da kara 1
  assert.deepEqual(kara(birim(1, 2, 1, -1)), { "kutuphane/7/klip": 1, "kutuphane/7/k5": 1, "kod/41/klip": 0, "kod/42/k5": 1, "teknik/par/klip": 0 });
  // eşitlik (aynı son) onayKarar gibi olumsuz sayılır; yalnız müşteri oyu olan aile satırı da deger kara ise kara olur
  const m = birim(3, 3, -1, 1);
  m.set("kutuphane\u00017\u0001k3", [o("k1", 1, "2026-12-15"), o("k2", 1, "2026-12-16")]);
  const km = kara(m);
  assert.deepEqual([km["kutuphane/7/klip"], km["kutuphane/7/k5"], km["kutuphane/7/k3"]], [1, 1, 1]);
  // 12 haftalık pencere dışındaki yönetim oyu sayılmaz
  const eski = new Map([["kutuphane\u00019\u0001klip", [o("y", -1, "2026-08-01", "2026-08-06", 9)]], ["kutuphane\u00019\u0001k5", [o("y", 1, "2026-12-16", "2026-12-17", 1)]]]);
  assert.equal(R.karaDeger(eski, "2026-12-17").size, 0);
});

test("ONAY 12/1 cron: kütüphane sahnesi A ailesinde 1★ sonra B ailesinde 5★ → adım 3 sonrası tüm satırlarda kara 0; ters sırada 1", async () => {
  const kos = async (ilkY, sonY) => {
    const db = freshDb();
    ayar(db, "puan_rapor", "1");
    cesitli(db);
    const kod = (pid, ist) => Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, kod, boyut, durum, created_at)
      VALUES (2, ?, 0, 'par', 'kutuphane', 7, ?, 'y.kod()', 7, 'cizildi', 1)`).run(pid, ist).lastInsertRowid);
    const kA = kod("pa", "av-sahne10-yk"), kB = kod("pb", "av-sahne10-y");
    oy(db, { uid: 2, proje: "pa", hedef: "sahne", sahne_i: 0, yildiz: ilkY, gd: null, kod_id: kA, yonetim: 1, ip: null, day: "2026-12-15" });
    oy(db, { uid: 2, proje: "pb", hedef: "sahne", sahne_i: 0, yildiz: sonY, gd: null, kod_id: kB, yonetim: 1, ip: null, day: "2026-12-16", surum: '{"kabuk":"k5"}' });
    assert.deepEqual([(await tick(db, 3)).adim, (await tick(db, 4)).adim, (await tick(db, 5)).adim], [1, 2, 3]);
    const a = satir(db, "kutuphane", "7", "klip"), b = satir(db, "kutuphane", "7", "k5");
    assert.ok(a && b, "iki aile satırı da yazılır");
    assert.deepEqual([a.yon_eks, a.yon_art, b.yon_eks, b.yon_art], ilkY === 1 ? [1, 0, 0, 1] : [0, 1, 1, 0], "yon_* aile bazında kalır");
    return [a.kara, b.kara, one(db, "SELECT MAX(kara) k FROM aivideo_puan_ozet WHERE tur = 'kutuphane' AND deger = '7'").k];
  };
  assert.deepEqual(await kos(1, 5), [0, 0, 0], "A 1★ → B 5★: son oy olumlu, sahne kara değil");
  assert.deepEqual(await kos(5, 1), [1, 1, 1], "A 5★ → B 1★: son oy olumsuz, sahnenin tüm satırları kara");
});
