// node --test src/aivideo-f13-2c.test.mjs — F13-2c AI Video kütüphane sıralaması (puan_kutuphane).
// Plan ~/smc-ai-video/F13-2-PLAN.md "F13-2c". Kapsam: bayrak 0 iken SQL metni + sonuç bayt-aynı (PIN), 0042 yokken eski yola düşüş,
// çarpan sınırları, kara satır hiç seçilmez (çok tohum), gölge (1) eski seçimi uygular + fark kaydı, kontrol kolu 'k' eski davranış,
// ana rnd akışı her kipte tek tüketim (kaymaz), yönetim "Beğenmedim" → ozet kara UPSERT (geri alınabilir), yönetim olmayan → yazım yok,
// yönetim "Onay bekleyen" sira=puan. D1 yerine node:sqlite; gerçek ağ yok.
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

const AVM = await import("./aivideo.js");
const { generate } = await import("./generate.js");
const { platform } = await import("./platform.js");
const OG = await import("./aivideo-puan-ogren.js");
const { raporHafta } = await import("./aivideo-puan-rapor.js");
const { kutuphaneSec, kutuphaneKb, yaraticiAta } = await import("./aivideo-sahne.js");
const { ORNEK_FILM_1 } = await import("./aivideo-istem.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);

// c.sql: çalıştırılan SQL metinleri (anlık görüntü için)
function d1(db, c = { n: 0, sql: [] }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; c.sql?.push(sql); return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; c.sql?.push(sql); const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; c.sql?.push(sql); const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => {
    c.n += list.length;
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        c.sql?.push(s.sql);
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

// Kullanıcılar: A=1 basic, B=2 basic + admin (yönetim), E=3 enterprise
function freshDb({ og = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  for (const n of ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan"]) db.exec(M(n));
  if (og) db.exec(M("0042_aivideo_puan_ogren"));
  db.exec(M("0023_email_verify")); db.exec(M("0024_ipban_maillog"));
  for (const ch of ["A", "B", "E"]) {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, ch === "E" ? "enterprise" : "basic").lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
  }
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  db.prepare("UPDATE users SET email_verified = 1").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
// 2a/2b PIN veri seti: 12 onaylı 'par' kodu
function pinKutuphane(db) {
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', ?, 'onayli', ?, ?, 1)");
  for (let i = 1; i <= 12; i++) ins.run(`k${i}`, `h${i}`, i % 4 ? "9:16" : "1:1", i % 3, i % 2 ? "hy" : null);
}
const ozet = (db, deger, o = {}) => db.prepare(`INSERT INTO aivideo_puan_ozet (tur, deger, aile, kaynak_art, kaynak_eks, yon_art, yon_eks, onayli, kara, hafta, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '2026-W51', 1)`).run(o.tur ?? "kutuphane", String(deger), o.aile ?? "", o.ka ?? 0, o.ke ?? 0, o.ya ?? 0, o.ye ?? 0, o.onayli ?? 0, o.kara ?? 0);
// Bir dizi tohumda seçim: id listesi + her çağrıdan sonra ana rnd'nin bir sonraki değeri (akış kayması denetimi)
async function seri(db, kbf, { n = 40, c } = {}) {
  const ids = [], sonraki = [], kg = [];
  for (let t = 1; t <= n; t++) {
    const rnd = AVM.mulberry(t), kb = kbf ? kbf(t) : undefined;
    const x = await (kb === undefined ? kutuphaneSec(d1(db, c), 3, "kinetic", "9:16", rnd, t % 2 ? null : "hy")
      : kutuphaneSec(d1(db, c), 3, "kinetic", "9:16", rnd, t % 2 ? null : "hy", kb));
    ids.push(x?.id ?? null); sonraki.push(rnd()); kg.push(kb?.kg ?? null);
  }
  return { ids, sonraki, kg };
}
const PIN_K = "04b465f46264b618";  // aivideo-f13-2a/2b PIN.k: kutuphaneSec sırası (eski yol)
const golge = t => AVM.mulberry(1000 + t);

// ---- bayrak 0: SQL metni ve sonuç bayt-aynı ----
test("bayrak 0 (kb yok / b 0 / geçersiz b): SQL metni ve seçim sırası eski yolla bayt-aynı (PIN), kg yazılmaz, özet tablosu okunmaz", async () => {
  const db = freshDb();
  pinKutuphane(db);
  ozet(db, 3, { kara: 1, ye: 1 });  // özet satırı olsa bile bayrak 0 etkilemez
  const c0 = { n: 0, sql: [] };
  const eski = await seri(db, undefined, { c: c0 });
  assert.equal(sha(JSON.stringify(eski.ids)).slice(0, 16), PIN_K);
  assert.ok(c0.sql.every(s => !/aivideo_puan_ozet/.test(s)));
  for (const kbf of [() => null, () => ({ b: 0, k: "o" }), () => ({ b: "3", k: "o" }), () => ({ b: 4, k: "o" }), () => ({ b: 1.5, k: "o" }), () => ({ b: -1 })]) {
    const c = { n: 0, sql: [] };
    const r = await seri(db, kbf, { c });
    assert.deepEqual(r.ids, eski.ids);
    assert.deepEqual(r.sonraki, eski.sonraki);
    assert.deepEqual(c.sql, c0.sql, "SQL metni aynı");
    assert.ok(r.kg.every(x => x === null), "kg yok");
  }
});

test("0042 yokken (özet tablosu yok) b = 1..3 eski yola düşer: aynı seçim, aynı rnd akışı, kg yazılmaz", async () => {
  const db = freshDb({ og: false });
  pinKutuphane(db);
  const eski = await seri(db);
  assert.equal(sha(JSON.stringify(eski.ids)).slice(0, 16), PIN_K);
  for (const b of [1, 2, 3]) {
    const r = await seri(db, t => ({ b, k: "o", yon: true, rndG: golge(t) }));
    assert.deepEqual([r.ids, r.sonraki], [eski.ids, eski.sonraki], `b=${b}`);
    assert.ok(r.kg.every(x => x === null));
  }
});

test("çarpan: p = 2·yön_olumlu − 3·yön_olumsuz + onaylı_olumlu − onaylı_olumsuz; çarpan = clamp(1 + 0,15·p; 0,7; 1,3); kip tablosu", () => {
  assert.deepEqual([OG.KUTUPHANE_KATSAYI, OG.KUTUPHANE_CARPAN_MIN, OG.KUTUPHANE_CARPAN_MAX], [0.15, 0.7, 1.3]);
  assert.equal(OG.kutuphaneP({}), 0);
  assert.equal(OG.kutuphaneP(null), 0);
  assert.equal(OG.kutuphaneP({ ya: 1 }), 2);
  assert.equal(OG.kutuphaneP({ ya: 7 }), 2, "yönetim 0/1 gibi sayılır");
  assert.equal(OG.kutuphaneP({ ye: 1 }), -3);
  assert.equal(OG.kutuphaneP({ ya: 1, ye: 1, oa: 4, oe: 1 }), 2);
  assert.equal(OG.kutuphaneP({ ya: null, ye: "x", oa: "2", oe: undefined }), 2);
  assert.equal(OG.kutuphaneCarpan(0), 1);
  assert.equal(OG.kutuphaneCarpan(-100), 0.7);
  assert.equal(OG.kutuphaneCarpan(100), 1.3);
  assert.equal(OG.kutuphaneCarpan(2), 1.3);
  assert.ok(Math.abs(OG.kutuphaneCarpan(-1) - 0.85) < 1e-12);
  assert.equal(OG.kutuphaneCarpan(-2), 0.7);
  assert.equal(OG.kutuphaneCarpan(NaN), 1);
  for (let p = -50; p <= 50; p++) { const x = OG.kutuphaneCarpan(p); assert.ok(x >= 0.7 && x <= 1.3, String(p)); }
  // yeni sıralama yalnız deney kolunda (o): 3 herkes, 2 yalnız yönetim; 1 gölge (her zaman eski uygulanır)
  const t = [];
  for (const b of [1, 2, 3]) for (const k of ["k", "o"]) for (const yon of [false, true]) t.push(`${b}${k}${yon ? "Y" : "-"}=${OG.kutuphaneKip(b, k, yon)}`);
  assert.deepEqual(t, ["1k-=eski", "1kY=eski", "1o-=eski", "1oY=eski", "2k-=eski", "2kY=eski", "2o-=eski", "2oY=yeni", "3k-=eski", "3kY=eski", "3o-=yeni", "3oY=yeni"]);
});

test("kara satır: b 3 kol 'o' (ve b 2 yönetim) yüzlerce tohumda hiç seçilmez; dışlama listeleri (son 10) önce uygulanır; hepsi kara → null", async () => {
  const db = freshDb();
  pinKutuphane(db);
  const kara = [1, 2, 5, 8, 11];
  for (const id of kara) ozet(db, id, { kara: 1, ye: 1, aile: id % 2 ? "klip" : "k5" });
  const eski = await seri(db, undefined, { n: 300 });
  assert.ok(eski.ids.some(id => kara.includes(id)), "eski yol kara kodları da seçer (deney anlamlı)");
  for (const kbf of [t => ({ b: 3, k: "o", yon: false, rndG: golge(t) }), t => ({ b: 2, k: "o", yon: true, rndG: golge(t) })]) {
    const r = await seri(db, kbf, { n: 300 });
    assert.ok(r.ids.every(id => id !== null && !kara.includes(id)), JSON.stringify(r.ids.filter(id => kara.includes(id))));
    assert.ok(r.kg.every(g => g.u === "y" && !kara.includes(g.y)));
    assert.deepEqual(r.sonraki, eski.sonraki, "ana rnd akışı kaymaz");
  }
  // dışlama: son 10 kullanım havuzdan SQL'de çıkar (kara'dan önce); 3 ve 4 kullanıldı → hiç seçilmez
  const ku = db.prepare("INSERT INTO aivideo_kutuphane_kullanim (user_id, kutuphane_id, created_at) VALUES (3, ?, ?)");
  ku.run(3, 10); ku.run(4, 11);
  const d = await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 200 });
  assert.ok(d.ids.every(id => ![3, 4, ...kara].includes(id)));
  // havuzun tamamı kara: yeni havuz (kara elenmiş) boş → null; ana rnd eski yoldaki gibi yine bir kez tüketilir (akış kaymaz);
  // kg.e eski sıralamanın (kara dahil havuz) seçimi, kg.y null; gölge (b 1) eski seçimi uygular, yeni sıralama null kaydeder
  for (let id = 1; id <= 12; id++) if (!kara.includes(id)) ozet(db, id, { kara: 1 });
  const h = await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 30 });
  const he = await seri(db, undefined, { n: 30 });
  assert.ok(h.ids.every(id => id === null));
  assert.ok(he.ids.every(id => Number.isInteger(id)), "eski yol kara kodu yine seçer");
  assert.deepEqual(h.sonraki, he.sonraki, "hepsi kara: ana rnd eski yolla aynı (bir kez) tüketilir");
  assert.ok(h.kg.every(g => g.u === "y" && Number.isInteger(g.e) && g.y === null), "yeni kipte kg.e eskinin kara seçimini görür");
  const hg = await seri(db, t => ({ b: 1, k: "o", rndG: golge(t) }), { n: 30 });
  assert.deepEqual([hg.ids, hg.sonraki], [he.ids, he.sonraki]);
  assert.ok(hg.kg.every((g, i) => g.u === "e" && g.e === he.ids[i] && g.y === null), "gölge eski seçimi kaydeder, yeni sıralama null");
});

test("çarpan seçimi etkiler: yönetim olumlu (+2 → 1,3) kodu, olumsuz (−3 → 0,7) koddan belirgin sık seçilir (yalnız yeni kipte)", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', '9:16', 'onayli', 0, NULL, 1)");
  for (let i = 1; i <= 10; i++) ins.run(`k${i}`, `h${i}`);
  ozet(db, 1, { ya: 1, onayli: 1 });
  ozet(db, 2, { ye: 1, onayli: 1 });
  const say = l => [l.filter(x => x === 1).length, l.filter(x => x === 2).length];
  const y = say((await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 2000 })).ids);
  const e = say((await seri(db, undefined, { n: 2000 })).ids);
  assert.ok(y[0] > y[1] * 1.4, JSON.stringify(y));
  assert.ok(Math.abs(e[0] - e[1]) < 100, JSON.stringify(e));
});

test("gölge (b 1): uygulanan seçim her tohumda eskiyle aynı; kg = {b:1, k, u:'e', e: uygulanan, y: yeni sıralamanın seçimi}", async () => {
  const db = freshDb();
  pinKutuphane(db);
  for (const id of [1, 5, 9]) ozet(db, id, { kara: 1, ye: 1 });
  ozet(db, 6, { ya: 1, onayli: 1, ka: 3 });
  const eski = await seri(db, undefined, { n: 200 });
  for (const k of ["k", "o"]) for (const yon of [false, true]) {
    const r = await seri(db, t => ({ b: 1, k, yon, rndG: golge(t) }), { n: 200 });
    assert.deepEqual(r.ids, eski.ids, `${k}/${yon}`);
    assert.deepEqual(r.sonraki, eski.sonraki);
    r.kg.forEach((g, i) => {
      assert.deepEqual(Object.keys(g), ["b", "k", "u", "e", "y"]);
      assert.deepEqual([g.b, g.k, g.u, g.e], [1, k, "e", eski.ids[i]]);
      assert.ok(Number.isInteger(g.y) && ![1, 5, 9].includes(g.y));
    });
    assert.ok(r.kg.some(g => g.e !== g.y), "fark kaydı anlamlı (en az bir tohumda farklı)");
  }
  // gölge tohumu ana tohumdan bağımsız: aynı ana tohum + farklı gölge tohumu → uygulanan aynı
  const r2 = await seri(db, t => ({ b: 1, k: "o", rndG: AVM.mulberry(77 + t) }), { n: 200 });
  assert.deepEqual(r2.ids, eski.ids);
});

test("kontrol kolu 'k' (b 3) ve yönetim dışı b 2: eski davranış uygulanır, fark u:'e' ile kaydedilir; deney kolu u:'y'", async () => {
  const db = freshDb();
  pinKutuphane(db);
  for (const id of [2, 7]) ozet(db, id, { kara: 1 });
  const eski = await seri(db, undefined, { n: 150 });
  for (const kbf of [t => ({ b: 3, k: "k", yon: true, rndG: golge(t) }), t => ({ b: 2, k: "o", yon: false, rndG: golge(t) }), t => ({ b: 2, k: "k", yon: true, rndG: golge(t) })]) {
    const r = await seri(db, kbf, { n: 150 });
    assert.deepEqual([r.ids, r.sonraki], [eski.ids, eski.sonraki]);
    assert.ok(r.kg.every((g, i) => g.u === "e" && g.e === eski.ids[i]));
  }
  const d = await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 150 });
  assert.ok(d.kg.every((g, i) => g.u === "y" && g.y === d.ids[i] && g.k === "o" && g.b === 3));
  assert.deepEqual(d.sonraki, eski.sonraki);
  // kol hesabı plan ile aynı: h16 % 100 < pay → 'k'
  const kollar = await Promise.all(Array.from({ length: 200 }, (_, i) => OG.kol(`og-proje-${i}`, 20)));
  const kk = kollar.filter(x => x === "k").length;
  assert.ok(kk > 15 && kk < 70, String(kk));
});

test("tohum akışı: tüm kiplerde (0/1/2/3, k/o, yön, boş havuz) kutuphaneSec ana rnd'yi tam bir kez tüketir", async () => {
  const db = freshDb();
  pinKutuphane(db);
  ozet(db, 4, { kara: 1 });
  const ref = Array.from({ length: 50 }, (_, i) => { const r = AVM.mulberry(i + 1); r(); return r(); });
  for (const b of [0, 1, 2, 3]) for (const k of ["k", "o"]) for (const yon of [false, true]) {
    const r = await seri(db, t => ({ b, k, yon, rndG: golge(t) }), { n: 50 });
    assert.deepEqual(r.sonraki, ref, `${b}${k}${yon}`);
  }
  // boş havuz (uygun tür yok / onaylı kod yok): rnd hiç tüketilmez, eski yolla aynı
  const bos = freshDb();
  const r0 = AVM.mulberry(9), r3 = AVM.mulberry(9), kb = { b: 3, k: "o", rndG: golge(9) };
  assert.equal(await kutuphaneSec(d1(bos), 3, "kinetic", "9:16", r0, null), null);
  assert.equal(await kutuphaneSec(d1(bos), 3, "kinetic", "9:16", r3, null, kb), null);
  assert.equal(r0(), r3());
  assert.deepEqual(kb.kg, { b: 3, k: "o", u: "y", e: null, y: null });
});

test("istek yolu: b ≥ 1 tek sorgu (ek D1 isteği yok), özet LEFT JOIN ile okunur; havuz WHERE eski sorguyla aynı, iki havuz pencere ile; tüm kiplerde aynı SQL", async () => {
  const db = freshDb();
  pinKutuphane(db);
  const c0 = { n: 0, sql: [] };
  await kutuphaneSec(d1(db, c0), 3, "kinetic", "9:16", AVM.mulberry(1), null);
  const [s0] = c0.sql;
  assert.equal(s0.split("LIMIT 10)\n").length, 2, "dışlama kuyruğu tek yer");
  const govde = s => s.slice(s.indexOf("SELECT k.id"), s.indexOf("LIMIT 10)") + "LIMIT 10)".length);
  const cte = s => s.slice(0, s.indexOf(") AS v)") + ") AS v)".length);
  let ilk = null;
  for (const kb of [{ b: 1, k: "o" }, { b: 3, k: "k" }, { b: 2, k: "o", yon: false }, { b: 3, k: "o" }, { b: 2, k: "o", yon: true }]) {
    const c = { n: 0, sql: [] };
    await kutuphaneSec(d1(db, c), 3, "kinetic", "9:16", AVM.mulberry(1), null, { ...kb, rndG: golge(1) });
    assert.equal(c.n, 1, JSON.stringify(kb));
    const [s] = c.sql;
    ilk ??= s;
    assert.equal(s, ilk, "SQL kipten bağımsız (eski/gölge/yeni aynı sorgu)");
    assert.ok(s.includes(OG.KUTUPHANE_PUAN_JOIN) && s.includes(OG.KUTUPHANE_PUAN_SUTUN));
    assert.equal(cte(s), cte(s0), "sektör CTE'si aynı");
    assert.equal(govde(s).replace(`, ${OG.KUTUPHANE_PUAN_SUTUN}`, "").replace(` ${OG.KUTUPHANE_PUAN_JOIN}`, ""), govde(s0), "havuz SELECT/WHERE eskisiyle aynı");
    assert.ok(s.endsWith(OG.kutuphaneIkiHavuz(30)), "iki havuz kuyruğu");
    assert.ok(s0.endsWith("ORDER BY son20 ASC, k.kullanim ASC, k.id ASC LIMIT 30"), "eski sıra/LIMIT (pencere rn_e ile aynı)");
    assert.ok(!/GROUP BY|COUNT\(\*\) FROM aivideo_puan /.test(s.replace(OG.KUTUPHANE_PUAN_JOIN, "")), "istek yolunda toplama yok");
  }
});

// ---- ONAY 12/2: kara satırlar yeni kipte LIMIT 30 havuzuna ve taze ≥ 10 sayımına girmez ----
test("ONAY 12/2: havuzda 30'dan fazla kara varken yeni kip kara olmayanları seçer; eski yol ve gölge yalnız karaları görür", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', '9:16', 'onayli', ?, NULL, 1)");
  for (let i = 1; i <= 50; i++) ins.run(`k${i}`, `h${i}`, i <= 40 ? 0 : 5);   // 1..40 kara (kullanım 0 → eski sırada önde), 41..50 temiz
  for (let id = 1; id <= 40; id++) ozet(db, id, { kara: 1, ye: 1, aile: id % 2 ? "klip" : "k5" });
  const temiz = id => id >= 41 && id <= 50;
  const eski = await seri(db, undefined, { n: 120 });
  assert.ok(eski.ids.every(id => id >= 1 && id <= 30), "eski LIMIT 30 havuzu yalnız kara");
  const g = await seri(db, t => ({ b: 1, k: "o", rndG: golge(t) }), { n: 120 });
  assert.deepEqual([g.ids, g.sonraki], [eski.ids, eski.sonraki], "gölge SQL'i değişmez → uygulanan eskiyle aynı");
  // gölge düzeltmesi: yeni sıralama kendi (kara elenmiş) havuzundan hesaplanır → 30+ kara varken de temiz bir kod kaydeder
  assert.ok(g.kg.every(x => x.u === "e" && temiz(x.y)), JSON.stringify(g.kg.filter(x => !temiz(x.y)).slice(0, 3)));
  for (const kbf of [t => ({ b: 3, k: "o", rndG: golge(t) }), t => ({ b: 2, k: "o", yon: true, rndG: golge(t) })]) {
    const c = { n: 0, sql: [] };
    const r = await seri(db, kbf, { n: 120, c });
    assert.ok(r.ids.every(temiz), JSON.stringify(r.ids.filter(id => !temiz(id))));
    assert.ok(new Set(r.ids).size >= 6, "temiz havuzun geneline yayılır");
    assert.deepEqual(r.sonraki, eski.sonraki, "ana rnd yine tam bir kez tüketilir");
    // gölge düzeltmesi: yeni kipte kg.e eski sıralamanın kendi havuzundan (karalar dahil, LIMIT 30) gelir → "eski kara seçerdi" ölçülür
    assert.ok(r.kg.every((x, i) => x.u === "y" && x.y === r.ids[i] && x.e >= 1 && x.e <= 30), JSON.stringify(r.kg.slice(0, 3)));
    assert.equal(c.n, 120, "çağrı başına tek sorgu");
  }
});

test("ONAY 12/2: taze ≥ 10 sayımı karaları saymaz — temizlerin çoğu son 20'de iken yeni kip hepsi'ye gevşer ve onlardan da seçer", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', '9:16', 'onayli', ?, NULL, 1)");
  for (let i = 1; i <= 50; i++) ins.run(`k${i}`, `h${i}`, i <= 40 ? 0 : 5);
  for (let id = 1; id <= 40; id++) ozet(db, id, { kara: 1 });
  const ku = db.prepare("INSERT INTO aivideo_kutuphane_kullanim (user_id, kutuphane_id, created_at) VALUES (3, ?, ?)");
  for (let id = 41; id <= 48; id++) ku.run(id, id - 40);          // temiz 41..48 son 20'de (son 10'da değil)
  for (let id = 31; id <= 40; id++) ku.run(id, 100 + id);         // son 10 = kara 31..40 (havuz dışı)
  // yeni kip: havuz 41..50, taze yalnız 49/50 (< 10) → l = hepsi → 41..48 de seçilir. Karalar taze sayılsaydı (30 taze kara) l = taze
  // olur, temiz yalnız 49/50 kalırdı.
  const r = await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 200 });
  assert.ok(r.ids.every(id => id >= 41 && id <= 50));
  assert.ok(r.ids.some(id => id >= 41 && id <= 48), JSON.stringify([...new Set(r.ids)]));
  assert.ok(r.ids.some(id => id === 49 || id === 50));
  // eski yol: 30 taze kara (1..30) → l = taze, temizler hiç görülmez
  const e = await seri(db, undefined, { n: 200 });
  assert.ok(e.ids.every(id => id >= 1 && id <= 30));
});

// ---- Gölge düzeltmesi: kg kipten bağımsız, iki havuz kendi doğru kaynağından ----
test("gölge düzeltmesi: kg.e/kg.y kipten bağımsız — gölgenin kg.y'si yeni kipin uygulayacağı seçim, yeni kipin kg.e'si eskinin uygulayacağı seçim (kara dolu havuz dahil)", async () => {
  const ins = db => db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kullanim, gorsel_dil, created_at) VALUES (?, ?, 'par', ?, 'onayli', ?, ?, 1)");
  const ku = db => db.prepare("INSERT INTO aivideo_kutuphane_kullanim (user_id, kutuphane_id, created_at) VALUES (3, ?, ?)");
  const kurulum = [
    ["bulgu: 40 kara + 10 temiz", db => {
      const x = ins(db);
      for (let i = 1; i <= 50; i++) x.run(`k${i}`, `h${i}`, "9:16", i <= 40 ? 0 : 5, null);
      for (let id = 1; id <= 40; id++) ozet(db, id, { kara: 1, ye: 1 });
    }],
    ["PIN + az kara + olumlu", db => { pinKutuphane(db); for (const id of [1, 5, 9]) ozet(db, id, { kara: 1 }); ozet(db, 6, { ya: 1, onayli: 1, ka: 3 }); }],
    ["hepsi kara", db => { pinKutuphane(db); for (let id = 1; id <= 12; id++) ozet(db, id, { kara: 1 }); }],
    ...[11, 12, 13, 14].map(tohum => [`rastgele ${tohum}`, db => {
      const r = AVM.mulberry(tohum), x = ins(db), n = 35 + Math.floor(r() * 40);
      for (let i = 1; i <= n; i++) x.run(`k${i}`, `h${i}`, r() < 0.7 ? "9:16" : "1:1", Math.floor(r() * 4), r() < 0.5 ? "hy" : null);
      for (let id = 1; id <= n; id++) {
        const u = r();
        if (u < 0.45) ozet(db, id, { kara: 1, ye: 1, aile: r() < 0.5 ? "klip" : "k5" });
        else if (u < 0.6) ozet(db, id, { ya: 1, onayli: 1, ka: Math.floor(r() * 3) });
        else if (u < 0.7) ozet(db, id, { onayli: 1, ke: 1 + Math.floor(r() * 3) });
      }
      const k = ku(db);
      for (let j = 0; j < 22; j++) k.run(1 + Math.floor(r() * n), j);   // son 10 dışlama + son 20 tazelik ikisi de devrede
    }]),
  ];
  for (const [ad, kur] of kurulum) {
    const db = freshDb();
    kur(db);
    const karaMi = new Set(db.prepare("SELECT deger FROM aivideo_puan_ozet WHERE tur = 'kutuphane' AND kara = 1").all().map(x => Number(x.deger)));
    let fark = 0, eskiKara = 0;
    for (let t = 1; t <= 80; t++) {
      const gd = t % 2 ? null : "hy";
      const sec = (rnd, kb) => kutuphaneSec(d1(db), 3, "kinetic", "9:16", rnd, gd, kb);
      const kb1 = { b: 1, k: "o", rndG: golge(t) }, kb3 = { b: 3, k: "o", rndG: AVM.mulberry(t) };
      const e = await sec(AVM.mulberry(t)), a1 = await sec(AVM.mulberry(t), kb1), a3 = await sec(golge(t), kb3);
      assert.equal(a1?.id ?? null, e?.id ?? null, `${ad} t=${t}: gölge uygulanan = eski`);
      assert.deepEqual([kb1.kg.e, kb1.kg.y], [e?.id ?? null, a3?.id ?? null], `${ad} t=${t}: gölge kaydı = iki kipin gerçek seçimi`);
      assert.deepEqual([kb3.kg.e, kb3.kg.y], [kb1.kg.e, kb1.kg.y], `${ad} t=${t}: yeni kipin kaydı gölgeyle aynı`);
      assert.ok(a3 === null || !karaMi.has(a3.id), `${ad} t=${t}: yeni kip kara seçmez`);
      if (ad.startsWith("bulgu")) assert.ok(a3 && a3.id >= 41 && kb1.kg.y === a3.id, `${ad} t=${t}: 30+ kara varken yeni sıralama temiz seçer`);
      if (kb1.kg.e !== kb1.kg.y) fark++;
      if (karaMi.has(kb3.kg.e)) eskiKara++;
    }
    if (ad.startsWith("bulgu")) assert.deepEqual([fark, eskiKara], [80, 80], "bulgu senaryosunda her tohumda fark ve 'eski kara seçerdi' ölçülür");
    if (ad === "hepsi kara") assert.equal(eskiKara, 80);
  }
});

// ---- ONAY 12/3: atama.kg generate düzeyine yakın (yaraticiAta) ----
test("ONAY 12/3: kutuphaneKb bayrak 0/geçersiz → null, 1..3 → {b,k,yon,rndG}; yaraticiAta bayrak ≥ 1 iken atama.kg yazar, bayrak 0/yokken yazmaz (s aynı)", async () => {
  for (const x of [undefined, null, {}, { puan_kutuphane: 0 }, { puan_kutuphane: 4 }, { puan_kutuphane: "1" }, { puan_kutuphane: 1.5 }])
    assert.equal(await kutuphaneKb(x, true, 3, "proje-kb-1", "2026-12-18"), null, JSON.stringify(x));
  const kb = await kutuphaneKb({ puan_kutuphane: 2, puan_kontrol_pay: 20 }, 1, 3, "proje-kb-1", "2026-12-18");
  assert.deepEqual([Object.keys(kb), kb.b, kb.yon, ["k", "o"].includes(kb.k), typeof kb.rndG], [["b", "k", "yon", "rndG"], 2, true, true, "function"]);
  const kb2 = await kutuphaneKb({ puan_kutuphane: 2, puan_kontrol_pay: 20 }, 1, 3, "proje-kb-1", "2026-12-18");
  assert.equal(kb.rndG(), kb2.rndG(), "gölge tohumu belirlenimci");
  const db = freshDb();
  pinKutuphane(db);
  const ata = (pid, kb, kyon) => yaraticiAta({ db: d1(db), env: {} }, { uid: 3, proje: pid, day: "2026-12-18", film: structuredClone(ORNEK_FILM_1),
    ozelAday: [], ozelSayi: 3, oran: "9:16", dil: "tr", brif: ["x"], kb, kyon });
  let yazdi = 0, kutuphaneli = 0;
  for (let i = 0; i < 40; i++) {
    const pid = `proje-f132c-kg-${String(i).padStart(3, "0")}`;
    const a0 = await ata(pid), aN = await ata(pid, { puan_kutuphane: 0, puan_kontrol_pay: 20 }, true);
    const a1 = await ata(pid, { puan_kutuphane: 1, puan_kontrol_pay: 20 }, true);
    assert.ok(!("kg" in a0.atama) && !("kg" in aN.atama), pid);
    assert.deepEqual(aN.atama, a0.atama, "bayrak 0 = bayrak yok");
    assert.deepEqual(a1.atama.s, a0.atama.s, "gölge: uygulanan atama eskiyle aynı");
    if (a1.atama.kg) {
      yazdi++;
      const g = a1.atama.kg;
      assert.deepEqual(Object.keys(g), ["b", "k", "u", "e", "y", "s"]);
      assert.deepEqual([g.b, g.u], [1, "e"]);
      const ks = a1.atama.s.find(x => x.kaynak === "kutuphane");
      assert.equal(g.s, ks ? ks.kutuphane_id : null, "s = uygulanan kütüphane id");
      if (ks) { kutuphaneli++; assert.equal(g.e, ks.kutuphane_id); }
      const { kg, ...geri } = a1.atama;
      assert.deepEqual(geri, a0.atama, "kg dışında atama aynı");
    }
  }
  assert.ok(yazdi >= 5 && kutuphaneli >= 3, JSON.stringify({ yazdi, kutuphaneli }));
});

// ---- ONAY 12/4: 0042 eksikliği önbelleğe alınır ----
test("ONAY 12/4: ozetYok TTL (60 sn), nesne olmayan db için false; işaret D1 nesnesine özgü", () => {
  const a = {}, b = {}, t = 1_000_000;
  assert.equal(OG.OZET_YOK_MS, 60000);
  assert.equal(OG.ozetYok(a, t), false);
  OG.ozetYokIsaretle(a, t);
  assert.deepEqual([OG.ozetYok(a, t), OG.ozetYok(a, t + 59999), OG.ozetYok(a, t + 60000), OG.ozetYok(a, t - 1), OG.ozetYok(b, t)], [true, true, false, false, false]);
  for (const x of [null, undefined, "db", 7]) { OG.ozetYokIsaretle(x, t); assert.equal(OG.ozetYok(x, t), false); }
});

test("ONAY 12/4: 0042 yokken kutuphaneSec aynı D1 nesnesinde ikinci kez özet sorgusu denemez (tek sorgu); TTL sonra yeniden dener; seçim eskiyle aynı", async () => {
  const db = freshDb({ og: false });
  pinKutuphane(db);
  const c = { n: 0, sql: [] }, D = d1(db, c);
  const sec = t => kutuphaneSec(D, 3, "kinetic", "9:16", AVM.mulberry(t), null, { b: 3, k: "o", yon: true, rndG: golge(t) });
  const eski = t => kutuphaneSec(d1(db), 3, "kinetic", "9:16", AVM.mulberry(t), null);
  assert.equal((await sec(1))?.id, (await eski(1))?.id);
  assert.equal(c.n, 2, "ilk çağrı: yeni sorgu (şema hatası) + eski sorgu");
  assert.equal(c.sql.filter(s => /aivideo_puan_ozet/.test(s)).length, 1);
  for (let t = 2; t <= 6; t++) {
    c.n = 0; c.sql.length = 0;
    const kb = { b: 3, k: "o", rndG: golge(t) };
    assert.equal((await kutuphaneSec(D, 3, "kinetic", "9:16", AVM.mulberry(t), null, kb))?.id, (await eski(t))?.id);
    assert.equal(c.n, 1, `t=${t}: tek sorgu`);
    assert.ok(c.sql.every(s => !/aivideo_puan_ozet/.test(s)));
    assert.equal(kb.kg, undefined, "eski yol kg yazmaz");
  }
  // başka D1 nesnesi işaretten etkilenmez; TTL dolunca aynı nesne yeniden dener
  const c2 = { n: 0, sql: [] };
  await kutuphaneSec(d1(db, c2), 3, "kinetic", "9:16", AVM.mulberry(1), null, { b: 3, k: "o", rndG: golge(1) });
  assert.equal(c2.n, 2);
  OG.ozetYokIsaretle(D, Date.now() - OG.OZET_YOK_MS - 1);
  c.n = 0; c.sql.length = 0;
  await sec(1);
  assert.equal(c.n, 2, "TTL sonrası yeniden denendi");
  // 0042 varken işaret konmaz: her çağrı tek sorgu ve özet okunur
  const db2 = freshDb();
  pinKutuphane(db2);
  const c3 = { n: 0, sql: [] }, D3 = d1(db2, c3);
  for (let t = 1; t <= 3; t++) await kutuphaneSec(D3, 3, "kinetic", "9:16", AVM.mulberry(t), null, { b: 3, k: "o", rndG: golge(t) });
  assert.equal(c3.n, 3);
  assert.ok(c3.sql.every(s => /aivideo_puan_ozet/.test(s)));
  assert.equal(OG.ozetYok(D3), false);
});

// ---- yönetim "Beğenmedim" → kara ----
const IP = "203.0.113.7";
async function call(db, body, who, D = d1(db)) {
  const e = { DB: D, GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1" };
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify({ mod: "puan", ...body });
  const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(text)), authorization: `Bearer ${tok(who)}` };
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: async () => { throw new Error("beklenmeyen fetch"); } });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json() };
}
function proje(db, uid, p, sahneler) {
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?, ?, 'hy', 'yaratici', 7, NULL, 'abcd', NULL, ?)")
    .run(uid, p, Date.now());
  for (const [i, kaynak, kid, ist] of sahneler)
    db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, kod, boyut, durum, created_at)
      VALUES (?, ?, ?, 'par', ?, ?, ?, 'y.kod()', 7, 'cizildi', 1)`).run(uid, p, i, kaynak, kid, ist);
}
const ozetSatir = db => db.prepare("SELECT tur, deger, aile, kara, hafta FROM aivideo_puan_ozet ORDER BY tur, deger, aile").all().map(r => ({ ...r }));

test("yönetim Beğenmedim (1) → ozet kara = 1 UPSERT (rapor haftası, aile klip/kabuk), Beğendim (5) → kara = 0; kütüphane durumu değişmez", async () => {
  const db = freshDb();
  pinKutuphane(db);
  proje(db, 2, "pk-yonetim1", [[0, "kutuphane", 5, "av-sahne10-yk"], [1, "kutuphane", 6, "av-sahne10-y"], [2, "llm", null, "av-sahne10-yk"]]);
  const once = Date.now();
  let r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const hafta = raporHafta(once).hafta;
  assert.deepEqual(ozetSatir(db), [{ tur: "kutuphane", deger: "5", aile: "klip", kara: 1, hafta }]);
  // kabuklu (yk olmayan) sahne: aile = kabuk adı; LLM kaynaklı sahne kara yazmaz
  r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 1, yildiz: 1, kabuk: "k5" }, "B");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 2, yildiz: 1 }, "B");
  assert.equal(r.status, 200);
  assert.deepEqual(ozetSatir(db).map(x => [x.deger, x.aile, x.kara]), [["5", "klip", 1], ["6", "k5", 1]]);
  // tekrar Beğenmedim: aynı satır (UPSERT), çift yok
  await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B");
  assert.equal(ozetSatir(db).length, 2);
  // kara kod artık havuz dışı (b 3, kol o)
  const s = await seri(db, t => ({ b: 3, k: "o", rndG: golge(t) }), { n: 200 });
  assert.ok(s.ids.every(id => id !== 5 && id !== 6));
  // geri alma: Beğendim → kara 0; kütüphane durumu hep 'onayli'
  r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 5 }, "B");
  assert.equal(r.status, 200);
  assert.deepEqual(ozetSatir(db).map(x => [x.deger, x.kara]), [["5", 0], ["6", 1]]);
  assert.deepEqual(db.prepare("SELECT DISTINCT durum FROM aivideo_kutuphane").all().map(x => x.durum), ["onayli"]);
  // silme (0) kara'ya dokunmaz (haftalık cron yeniden türetir)
  r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 1, yildiz: 0 }, "B");
  assert.equal(r.status, 200);
  assert.deepEqual(ozetSatir(db).map(x => [x.deger, x.kara]), [["5", 0], ["6", 1]]);
  // film puanı kara yazmaz
  r = await call(db, { proje_id: "pk-yonetim1", hedef: "film", yildiz: 1 }, "B");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(ozetSatir(db).length, 2);
});

test("yönetim olmayan hesabın Beğenmedim'i kara yazmaz; 0042 yokken yönetim Beğenmedim'i yine 200 (kara sessizce atlanır)", async () => {
  const db = freshDb();
  proje(db, 1, "pk-hesapa1", [[0, "kutuphane", 5, "av-sahne10-yk"]]);
  proje(db, 3, "pk-hesape1", [[0, "kutuphane", 5, "av-sahne10-yk"]]);
  for (const [who, p] of [["A", "pk-hesapa1"], ["E", "pk-hesape1"]]) {
    const r = await call(db, { proje_id: p, hedef: "sahne", sahne_i: 0, yildiz: 1 }, who);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  assert.deepEqual(ozetSatir(db), []);
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE hedef = 'sahne' AND yildiz = 1").n, 2, "puan yine yazıldı");
  // başkasının projesine kara yazılamaz (sahiplik)
  const yb = await call(db, { proje_id: "pk-hesapa1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B");
  assert.equal(yb.status, 404);
  assert.deepEqual(ozetSatir(db), []);
  const eski = freshDb({ og: false });
  proje(eski, 2, "pk-yonetim1", [[0, "kutuphane", 5, "av-sahne10-yk"]]);
  const r = await call(eski, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B");
  assert.equal(r.status, 200, JSON.stringify(r.body));
});

test("ONAY 12/4: 0042 yokken yönetim Beğenmedim/Beğendim: ip_iz hatası bir kez görülür, kara sorgusu hiç denenmez; aynı D1 nesnesinde sonraki istek ip_iz'i de denemez", async () => {
  const db = freshDb({ og: false });
  proje(db, 2, "pk-yonetim1", [[0, "kutuphane", 5, "av-sahne10-yk"], [1, "kutuphane", 6, "av-sahne10-y"]]);
  const c = { n: 0, sql: [] }, D = d1(db, c);
  const kara = l => l.filter(s => s === OG.KUTUPHANE_KARA_SQL || s === OG.KUTUPHANE_KARA_SIL_SQL || /aivideo_puan_ozet/.test(s)).length;
  const iz = l => l.filter(s => /INSERT INTO aivideo_puan\b/.test(s) && /ip_iz/.test(s)).length;
  let r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B", D);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([iz(c.sql), kara(c.sql)], [1, 0], "ip_iz bir kez denendi, kara yazımı denenmedi");
  c.sql.length = 0;
  for (const [sahne_i, yildiz] of [[1, 1], [0, 5]]) {
    r = await call(db, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i, yildiz, kabuk: "k5" }, "B", D);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  assert.deepEqual([iz(c.sql), kara(c.sql)], [0, 0], "önbellek: ikinci/üçüncü istek 0042 sorgusu yok");
  assert.deepEqual(db.prepare("SELECT sahne_i, yildiz FROM aivideo_puan WHERE hedef = 'sahne' ORDER BY sahne_i").all().map(x => [x.sahne_i, x.yildiz]), [[0, 5], [1, 1]], "puan yine yazıldı");
  // 0042 varken (yeni nesne) ip_iz'li UPSERT + kara yazımı normal
  const db2 = freshDb();
  proje(db2, 2, "pk-yonetim1", [[0, "kutuphane", 5, "av-sahne10-yk"]]);
  const c2 = { n: 0, sql: [] };
  r = await call(db2, { proje_id: "pk-yonetim1", hedef: "sahne", sahne_i: 0, yildiz: 1 }, "B", d1(db2, c2));
  assert.equal(r.status, 200);
  assert.deepEqual([iz(c2.sql), c2.sql.filter(s => s === OG.KUTUPHANE_KARA_SQL).length], [1, 1]);
});

// ---- yönetim "Onay bekleyen" sira=puan ----
async function sahneListe(db, q = "", who = "B") {
  const req = new Request(`https://forms.test/app/admin/sahne${q}`, { method: "GET", headers: { "cf-connecting-ip": "10.0.0.1", authorization: `Bearer ${tok(who)}` } });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: "socialmediacorner.co,app.socialmediacorner.co", GEN_SALT: "s" }, APP, async () => {});
  return { status: res.status, body: await res.json() };
}
test("GET admin/sahne?sira=puan: kara en sonda, p azalan (kütüphane + kaynak kod satırı), eşitlikte id azalan; onay tek tık kalır", async () => {
  const db = freshDb();
  const ins = db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kaynak_kod_id, created_at) VALUES (?, ?, 'par', '9:16', 'aday', ?, 1)");
  for (let i = 1; i <= 5; i++) ins.run(`k${i}`, `h${i}`, 100 + i);
  ozet(db, 1, { kara: 1, ya: 1 });                        // kara → en son
  ozet(db, 102, { tur: "kod", ya: 1 });                   // kaynak kod yönetim olumlu → p 2
  ozet(db, 3, { onayli: 1, ka: 3, ke: 0 });               // p 3
  ozet(db, 4, { ye: 1 });                                 // p −3
  let r = await sahneListe(db, "?durum=aday&sira=puan");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.liste.map(x => [x.id, x.puan_p, x.puan_kara]), [[3, 3, 0], [2, 2, 0], [5, 0, 0], [4, -3, 0], [1, 2, 1]]);
  assert.deepEqual(r.body.liste.map(x => x.puan_carpan), [1.3, 1.3, 1, 0.7, 1.3]);
  // varsayılan sıra değişmez ve puan alanı taşımaz
  r = await sahneListe(db, "?durum=aday");
  assert.deepEqual(r.body.liste.map(x => x.id), [5, 4, 3, 2, 1]);
  assert.ok(r.body.liste.every(x => !("puan_p" in x)));
  // otomatik onay yok: liste çekmek durumu değiştirmez
  assert.equal(one(db, "SELECT COUNT(*) n FROM aivideo_kutuphane WHERE durum = 'aday'").n, 5);
  assert.equal((await sahneListe(db, "?durum=aday&sira=puan", "A")).status, 404);
});
