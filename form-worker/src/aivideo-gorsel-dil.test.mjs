// node --test src/aivideo-gorsel-dil.test.mjs — F11b görsel dil kataloğu (src/aivideo-gorsel-dil.js) ve 0040_aivideo_turev.sql.
// Katalog biçimi, kart ayrışıklığı, istem kuralları, tohumlu seçim, tekrar engeli sorgusu, UPSERT ve göç sırası.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks, createRequire } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const G = await import("./aivideo-gorsel-dil.js");
const { GORSEL_DIL, GORSEL_KOD, gorselBul, gorselSec, gorselTohum, sonGorseller, gorselYaz, semaEksik, HARIC_MAX } = G;
const { TARZ, mulberry } = await import("./aivideo.js");
const { TEKNIK_KOD } = await import("./aivideo-sahne-istem.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const M0039 = read("../migrations/0039_aivideo_sahne.sql");
const M0040 = read("../migrations/0040_aivideo_turev.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  return { prepare: sql => stmt(sql) };
}
function freshDb({ g40 = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(M0039);
  if (g40) db.exec(M0040);
  return db;
}

const ZORUNLU = ["hy", "im", "kk", "ic", "vr", "kl", "ec", "ub", "gb", "rg", "fm", "ng"];
const ALAN = ["kod", "ad_tr", "ad_en", "palet", "palet_varyant", "sekil", "hareket", "tipo", "kompozisyon", "teknik_zorunlu", "istem", "tarz_uyum"];

test("katalog 12 zorunlu kart: ek kart yok; kodlar 2 küçük harf, tekil, TEKNIK_KOD ile çakışmaz; tarz_uyum ⊂ TARZ; alanlar dolu", () => {
  assert.deepEqual(GORSEL_DIL.map(k => k.kod), ZORUNLU);
  assert.ok(Object.isFrozen(GORSEL_DIL));
  assert.equal(GORSEL_KOD.size, 12);
  for (const k of GORSEL_DIL) {
    assert.match(k.kod, /^[a-z]{2}$/);
    assert.ok(!TEKNIK_KOD.has(k.kod), `${k.kod} TEKNIK ile çakışıyor`);
    assert.equal(k.zorunlu, true);
    for (const a of ALAN) assert.ok(k[a] !== undefined && k[a] !== null && k[a] !== "", `${k.kod}.${a} boş`);
    assert.ok(["keskin", "yayli", "akiskan"].includes(k.hareket), `${k.kod} hareket`);
    assert.equal(typeof k.palet_varyant, "object");
    assert.ok(Array.isArray(k.tarz_uyum) && k.tarz_uyum.length >= 1);
    for (const t of k.tarz_uyum) assert.ok(TARZ.includes(t), `${k.kod} tarz ${t}`);
    assert.ok(k.teknik_zorunlu.api.length >= 1 && k.teknik_zorunlu.sekil.length >= 1, `${k.kod} teknik_zorunlu`);
    assert.equal(gorselBul(k.kod), k);
  }
  assert.equal(gorselBul("zz"), null);
});

test("kart teknik kümeleri ayrışık (Jaccard<0.5)", () => {
  const kume = k => new Set([...k.teknik_zorunlu.api, ...k.teknik_zorunlu.sekil]);
  for (let i = 0; i < GORSEL_DIL.length; i++)
    for (let j = i + 1; j < GORSEL_DIL.length; j++) {
      const a = kume(GORSEL_DIL[i]), b = kume(GORSEL_DIL[j]);
      const kes = [...a].filter(x => b.has(x)).length, bir = new Set([...a, ...b]).size;
      assert.ok(kes / bir < 0.5, `${GORSEL_DIL[i].kod}/${GORSEL_DIL[j].kod} Jaccard ${kes}/${bir}`);
    }
});

test("istem: 'GÖRSEL DİL' ile başlar; parantez, piksel, kod satırı ve fillRect( yok", () => {
  for (const k of GORSEL_DIL) {
    assert.ok(k.istem.startsWith("GÖRSEL DİL"), k.kod);
    assert.ok(!k.istem.includes("("), `${k.kod} parantez`);
    assert.ok(!/\d\s*px\b/i.test(k.istem) && !/\bpx\b/i.test(k.istem), `${k.kod} px`);
    assert.ok(!/[a-z]\.[a-z]+\([^)]{3,}\)\s*;/.test(k.istem), `${k.kod} kod satırı`);
    assert.ok(!k.istem.includes("fillRect("), `${k.kod} fillRect`);
  }
});

test("F11c ipucu: 12 kartta dolu, ≤120 karakter; soyut (parantez, px, kod, y. adı yok); istemden farklı ve istemin önekini taşımaz", () => {
  const goruldu = new Set();
  for (const k of GORSEL_DIL) {
    assert.equal(typeof k.ipucu, "string", `${k.kod} ipucu yok`);
    const t = k.ipucu.trim();
    assert.ok(t.length >= 10 && k.ipucu.length <= 120, `${k.kod} ipucu uzunluğu ${k.ipucu.length}`);
    assert.ok(!t.includes("(") && !t.includes(")"), `${k.kod} ipucu parantez`);
    assert.ok(!/\bpx\b|\d\s*px/i.test(t), `${k.kod} ipucu px`);
    assert.ok(!/\by\.[a-z]/.test(t) && !/[a-z]\.[a-z]+\(/i.test(t) && !/[{}=<>]/.test(t), `${k.kod} ipucu kod`);
    assert.ok(!/\d/.test(t), `${k.kod} ipucu sayı`);
    assert.notEqual(t, k.istem);
    assert.ok(!t.startsWith("GÖRSEL DİL") && !k.istem.includes(t), `${k.kod} ipucu istemin kopyası`);
    assert.ok(!goruldu.has(t), `${k.kod} ipucu tekrarlı`);
    goruldu.add(t);
  }
});

test("gorselSec: her zaman geçerli kod; haric'e uyar; 10 hariçte de kod; tarz tercihi; aynı rnd aynı sonuç; 1000 projede 12 kartın hepsi", async () => {
  const sabit = v => () => v;
  for (const v of [0, 0.5, 0.999999]) assert.ok(GORSEL_KOD.has(gorselSec(sabit(v))));
  const r = mulberry(7);
  for (let i = 0; i < 200; i++) {
    const haric = ZORUNLU.slice(0, i % 11);
    const k = gorselSec(r, { haric });
    assert.ok(GORSEL_KOD.has(k) && !haric.includes(k), `${k} hariçte`);
  }
  // haric en çok HARIC_MAX; geçersiz kodlar ve tekrarlar sayılmaz
  assert.equal(HARIC_MAX, 10);
  const on = ZORUNLU.slice(0, 10);
  for (let i = 0; i < 50; i++) assert.ok(["fm", "ng"].includes(gorselSec(r, { haric: [...on, "zz", "hy"] })));
  // 12'si de hariç verilse bile ilk 10'u sayılır, aday kalır
  assert.ok(["fm", "ng"].includes(gorselSec(r, { haric: ZORUNLU })));
  // haric dizi değilse yok sayılır
  assert.ok(GORSEL_KOD.has(gorselSec(r, { haric: "hy" })));
  // tarz tercihi: uyumlu kart varsa ondan seçilir; oto tercihsiz
  for (const t of TARZ) {
    const uygun = GORSEL_DIL.filter(k => k.tarz_uyum.includes(t)).map(k => k.kod);
    for (let i = 0; i < 30; i++) {
      const k = gorselSec(r, { tarz: t });
      if (uygun.length) assert.ok(uygun.includes(k), `${t} → ${k}`);
    }
  }
  const oto = new Set();
  for (let i = 0; i < 500; i++) oto.add(gorselSec(r, { tarz: "oto" }));
  assert.equal(oto.size, 12);
  // determinizm: aynı tohum aynı seçim
  const t1 = await gorselTohum(1, "proje-a", "2026-12-16"), t2 = await gorselTohum(1, "proje-a", "2026-12-16");
  assert.equal(t1, t2);
  assert.ok(Number.isInteger(t1) && t1 >= 0 && t1 <= 0xffffffff);
  assert.notEqual(t1, await gorselTohum(1, "proje-b", "2026-12-16"));
  assert.equal(gorselSec(mulberry(t1)), gorselSec(mulberry(t2)));
  // dağılım: 1000 projede her kart en az bir kez
  const say = new Map();
  for (let i = 0; i < 1000; i++) {
    const k = gorselSec(mulberry(await gorselTohum(9, `proje-${i}`, "2026-12-16")));
    say.set(k, (say.get(k) || 0) + 1);
  }
  assert.equal(say.size, 12);
});

test("semaEksik: tablo ya da sütun yok hatası true, diğerleri false", () => {
  assert.equal(semaEksik(new Error("D1_ERROR: no such table: aivideo_gorsel: SQLITE_ERROR")), true);
  assert.equal(semaEksik(new Error("no such column: kod_hash")), true);
  assert.equal(semaEksik(new Error("UNIQUE constraint failed")), false);
  assert.equal(semaEksik(null), false);
});

test("sonGorseller: 0040 yokken [], varken yeniden eskiye, haricProje ve geçersiz kodlar dışarıda, n sınırı", async () => {
  assert.deepEqual(await sonGorseller(d1(freshDb({ g40: false })), 1), []);
  const db = freshDb(), D = d1(db);
  const ekle = (uid, proje, kod, t) => db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, created_at) VALUES (?, ?, ?, 'standart', ?)").run(uid, proje, kod, t);
  ekle(1, "p1", "hy", 100); ekle(1, "p2", "im", 200); ekle(1, "p3", "kk", 300); ekle(1, "p4", "xx", 400); ekle(1, "p5", null, 500);
  ekle(2, "q1", "ng", 999);
  assert.deepEqual(await sonGorseller(D, 1), ["kk", "im", "hy"]);
  assert.deepEqual(await sonGorseller(D, 1, 5, "p3"), ["im", "hy"]);
  assert.deepEqual(await sonGorseller(D, 1, 2), ["kk"]);  // LIMIT önce, geçersiz kod sonra elenir
  assert.deepEqual(await sonGorseller(D, 2), ["ng"]);
  assert.deepEqual(await sonGorseller(D, 3), []);
});

test("gorselYaz: UPSERT; imza ve ebeveyn_id NULL gelirse korunur; geçersiz kod NULL yazılır; 0040 yokken semaEksik hatası", async () => {
  const db = freshDb(), D = d1(db);
  await gorselYaz(D, { uid: 1, proje: "p1", gorsel_dil: "vr", kip: "yaratici", tohum: 42, imza: "imza-1", konu_iz: "abc", ebeveyn_id: "e1" }).run();
  await gorselYaz(D, { uid: 1, proje: "p1", gorsel_dil: "gb", kip: "standart", tohum: 7 }).run();
  const r = db.prepare("SELECT * FROM aivideo_gorsel WHERE user_id = 1 AND proje_id = 'p1'").get();
  assert.deepEqual([r.gorsel_dil, r.kip, r.tohum, r.imza, r.konu_iz, r.ebeveyn_id], ["gb", "standart", 7, "imza-1", null, "e1"]);
  await gorselYaz(D, { uid: 1, proje: "p1", gorsel_dil: "gb", kip: "standart", imza: "imza-2" }).run();
  assert.equal(db.prepare("SELECT imza FROM aivideo_gorsel WHERE proje_id = 'p1'").get().imza, "imza-2");
  await gorselYaz(D, { uid: 1, proje: "p2", gorsel_dil: "zz", kip: "standart" }).run();
  assert.equal(db.prepare("SELECT gorsel_dil FROM aivideo_gorsel WHERE proje_id = 'p2'").get().gorsel_dil, null);
  assert.equal(Number(db.prepare("SELECT COUNT(*) AS n FROM aivideo_gorsel").get().n), 2);
  await assert.rejects(gorselYaz(d1(freshDb({ g40: false })), { uid: 1, proje: "p", gorsel_dil: "hy", kip: "standart" }).run(), e => semaEksik(e));
});

test("0040: 0039 üstüne uygulanır; dört tablo WITHOUT ROWID; dört sütun eklenir, eski satır varsayılanı alır; sqlite_sequence yok", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(M0039);
  db.prepare("INSERT INTO aivideo_yaratici (user_id, proje_id, day, vg, ozel_plan, created_at) VALUES (1, 'eski', '2026-12-15', 3, 1, 1)").run();
  db.exec(M0040);
  const tablolar = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table'").all();
  for (const t of ["aivideo_gorsel", "aivideo_turev", "aivideo_begeni", "aivideo_kutuphane_begenen"]) {
    const s = tablolar.find(x => x.name === t);
    assert.ok(s, `${t} yok`);
    assert.match(s.sql, /WITHOUT ROWID/);
  }
  assert.ok(!tablolar.some(x => x.name === "sqlite_sequence"));
  assert.ok(!/AUTOINCREMENT|sqlite_sequence\s*\(|INSERT\s+INTO\s+sqlite_sequence/i.test(M0040));
  const kol = t => db.prepare(`PRAGMA table_info(${t})`).all().map(r => r.name);
  assert.ok(kol("aivideo_yaratici").includes("tur"));
  assert.ok(kol("aivideo_sahne_kod").includes("gorsel_dil") && kol("aivideo_sahne_kod").includes("kod_hash"));
  assert.ok(kol("aivideo_kutuphane").includes("gorsel_dil"));
  assert.equal(db.prepare("SELECT tur FROM aivideo_yaratici WHERE proje_id = 'eski'").get().tur, "plan");
  const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all().map(r => r.name);
  for (const i of ["aivideo_gorsel_son", "aivideo_turev_ebeveyn", "aivideo_begeni_son", "aivideo_kutuphane_begenen_sektor", "aivideo_kutuphane_begenen_user", "aivideo_sahne_kod_hash"])
    assert.ok(idx.includes(i), `${i} yok`);
  // CHECK kısıtları
  assert.throws(() => db.prepare("INSERT INTO aivideo_turev (user_id, proje_id, ebeveyn_id, tur, day, created_at) VALUES (1, 'c', 'e', 'yanlis', 'd', 1)").run());
  assert.throws(() => db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, kip, created_at) VALUES (1, 'c', 'yanlis', 1)").run());
});

test("worker ve istemci kart listeleri eşit (kod, tarz_uyum, palet_varyant)", () => {
  const req = createRequire(import.meta.url);
  const I = req("../../sites/app.socialmediacorner.co/assets/aivideo-gorsel-dil.js");
  assert.deepEqual(I.KOD, GORSEL_DIL.map(k => k.kod));
  assert.equal(I.KARTLAR.length, GORSEL_DIL.length);
  for (const [i, k] of GORSEL_DIL.entries()) {
    const c = I.KARTLAR[i];
    // İstemci kopyası yalnız bu alanları taşır; istem metni istemciye gitmez.
    assert.deepEqual(Object.keys(c).sort(), ["ad_en", "ad_tr", "hareket", "kod", "palet_varyant", "tarz_uyum"]);
    assert.deepEqual({ ...c, palet_varyant: { ...c.palet_varyant }, tarz_uyum: [...c.tarz_uyum] },
      { kod: k.kod, ad_tr: k.ad_tr, ad_en: k.ad_en, hareket: k.hareket, palet_varyant: { ...k.palet_varyant }, tarz_uyum: [...k.tarz_uyum] });
    assert.equal(I.bul(k.kod), c);
    assert.ok(["grain", "izgara", "cizgi", "vinyet", "duz"].includes(I.doku(k.kod)));
  }
  assert.equal(I.bul("zz"), null);
  assert.equal(I.bul(undefined), null);
  assert.equal(I.doku(""), null);
  assert.ok(Object.isFrozen(I.KARTLAR) && Object.isFrozen(I.KARTLAR[0].palet_varyant));
});

// ======== F12-4 şekil aileleri ========
test("F12-4 SEKIL_AILE: 8 aile, donuk; her kartta sekil_aileleri ⊂ SEKIL_AILE, 3 tekil aile; istemci kopyasına girmez", () => {
  assert.deepEqual(G.SEKIL_AILE_KOD, ["organik", "yumusak", "kesik_katman", "cizgi_ikon", "akiskan_egri", "izometrik", "dolu_ikon", "keskin_geometrik"]);
  assert.ok(Object.isFrozen(G.SEKIL_AILE) && Object.isFrozen(G.SEKIL_AILE_KOD));
  for (const a of G.SEKIL_AILE_KOD) assert.ok(typeof G.SEKIL_AILE[a] === "string" && G.SEKIL_AILE[a].length >= 20, a);
  const kullanilan = new Set();
  for (const k of GORSEL_DIL) {
    assert.ok(Array.isArray(k.sekil_aileleri) && k.sekil_aileleri.length === 3 && new Set(k.sekil_aileleri).size === 3, k.kod);
    for (const a of k.sekil_aileleri) { assert.ok(Object.hasOwn(G.SEKIL_AILE, a), `${k.kod} ${a}`); kullanilan.add(a); }
  }
  assert.equal(kullanilan.size, 8, "her aile en az bir kartta");
});

test("F12-4 aileSirala: ardışık tekrar yok, n≥5'te ≥3 aile, tohumlu, kart aileleri; bilinmeyen kartta 8 aile", () => {
  for (const gd of [...GORSEL_KOD, null, "zz"]) {
    const havuz = gorselBul(gd)?.sekil_aileleri || G.SEKIL_AILE_KOD;
    for (let s = 1; s <= 40; s++) for (let n = 0; n <= 12; n++) {
      const L = G.aileSirala(mulberry(s), gd, n);
      assert.equal(L.length, n);
      assert.ok(L.every(x => havuz.includes(x)), `${gd} ${L}`);
      assert.ok(L.every((x, i) => i === 0 || x !== L[i - 1]), `${gd} s${s} ${L}`);
      if (n >= 5) assert.ok(new Set(L).size >= 3, `${gd} s${s} ${L}`);
      if (n >= 3 && havuz.length >= 3) assert.equal(new Set(L.slice(0, 3)).size, 3, "ilk 3 sahne üç ayrı aile");
      assert.deepEqual(G.aileSirala(mulberry(s), gd, n), L);
    }
  }
  const hepsi = new Set();
  for (let s = 1; s <= 60; s++) G.aileSirala(mulberry(s), null, 8).forEach(x => hepsi.add(x));
  assert.equal(hepsi.size, 8);
});
