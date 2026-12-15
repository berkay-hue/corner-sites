// node --test src/aivideo-motor.test.mjs — F4 tarayıcı motoru (sites/app.socialmediacorner.co/assets/aivideo-{sema,palet,motor}.js):
// tarayıcı temizleyicisi = worker temizleyicisi (30 vektör + rastgele girdi + revize), 6 şablon × tr/en × 15/30/45/60 kapıdan geçer,
// palet karşıtlığı ≥4,5, sahne kareleri, ve kayıt tutan sahte ctx ile her sahne dili/geçiş/kamera/efekt/tarz/oran istisnasız çizilir;
// 1080×1920 bir kare < 8 ms (sahte ctx; gerçek canvas raster maliyeti dahil değil).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const W = await import("./aivideo.js");
const req = createRequire(import.meta.url);
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const P = req("../../sites/app.socialmediacorner.co/assets/aivideo-palet.js");
const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
const VEKTOR = JSON.parse(readFileSync(new URL("./aivideo-vektor.json", import.meta.url), "utf8"));
const kopya = x => structuredClone(x);

/* ---------- sahte ctx: her çağrıyı kaydeder, sayıların sonlu olduğunu denetler ---------- */
function sahteCtx(w, h, kayit = true) {
  const log = [];
  let derin = 0;
  const durum = { globalAlpha: 1, font: "", fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, textAlign: "left", textBaseline: "alphabetic" };
  const yigin = [];
  let m = [1, 0, 0, 1, 0, 0]; // afin dönüşüm: yazının gerçek konumu için
  const carp = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const sayiDenetle = (ad, a) => {
    for (const x of a) if (typeof x === "number" && !Number.isFinite(x)) throw new Error(`${ad}: sonlu olmayan argüman ${JSON.stringify(a)}`);
  };
  const gradyan = () => ({ addColorStop(o, c) { if (!(o >= 0 && o <= 1)) throw new Error("addColorStop ofset"); if (typeof c !== "string") throw new Error("renk"); } });
  const ctx = {
    canvas: { width: w, height: h },
    save() { derin++; yigin.push({ ...durum, m }); if (kayit) log.push(["save"]); },
    restore() { if (!derin) throw new Error("restore fazla"); derin--; const y = yigin.pop(); m = y.m; delete y.m; Object.assign(durum, y); if (kayit) log.push(["restore"]); },
    measureText(s) { if (typeof s !== "string") throw new Error("measureText metin değil"); return { width: s.length * 55 }; },
    fillText(s, x, y) {
      sayiDenetle("fillText", [x, y]);
      if (typeof s !== "string" || /undefined|NaN|null|\[object/.test(s)) throw new Error("fillText bozuk metin: " + s);
      if (!/^\d/.test(durum.font) || !durum.font.includes("Manrope")) throw new Error("font yok: " + durum.font);
      if (kayit) log.push(["fillText", s, x, y, durum.globalAlpha, durum.fillStyle, durum.font, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], Math.abs(m[3])]);
    },
    createLinearGradient(...a) { sayiDenetle("createLinearGradient", a); return gradyan(); },
    createRadialGradient(...a) { sayiDenetle("createRadialGradient", a); return gradyan(); },
    get derinlik() { return derin; },
    log,
  };
  for (const ad of ["translate", "scale", "rotate", "setTransform", "fillRect", "strokeRect", "beginPath", "moveTo", "lineTo", "arc", "arcTo", "closePath", "fill", "stroke", "clip", "rect", "quadraticCurveTo", "bezierCurveTo", "setLineDash"]) {
    ctx[ad] = (...a) => {
      sayiDenetle(ad, ad === "setLineDash" ? a[0] : a);
      if (ad === "arc" && a[2] < 0) throw new Error("arc yarıçap negatif");
      if (ad === "translate") carp(1, 0, 0, 1, a[0], a[1]);
      else if (ad === "scale") carp(a[0], 0, 0, a[1], 0, 0);
      else if (ad === "rotate") carp(Math.cos(a[0]), Math.sin(a[0]), -Math.sin(a[0]), Math.cos(a[0]), 0, 0);
      else if (ad === "setTransform") m = a.slice(0, 6);
      if (kayit) log.push([ad, ...a]);
    };
  }
  for (const k of Object.keys(durum)) {
    Object.defineProperty(ctx, k, {
      get: () => durum[k],
      set: v => {
        if (k === "globalAlpha" && !(v >= 0 && v <= 1)) throw new Error("globalAlpha aralık dışı: " + v);
        if (k === "lineWidth" && !(v > 0 && Number.isFinite(v))) throw new Error("lineWidth: " + v);
        if ((k === "fillStyle" || k === "strokeStyle") && typeof v === "string" && /NaN|undefined/.test(v)) throw new Error(k + ": " + v);
        durum[k] = v;
      },
    });
  }
  return ctx;
}

const OLCU = { "9:16": [1080, 1920], "4:5": [1080, 1350], "1:1": [1080, 1080], "16:9": [1920, 1080] };
/* Bir filmin tüm sahne sınırlarını, geçiş karelerini ve aralıklı kareleri çizer. */
function hepsiniCiz(film, w, h, opt = {}) {
  const K = S.sahneKareleri(film, 30), toplam = K[K.length - 1].bas + K[K.length - 1].kare;
  const kareler = new Set([0, toplam - 1]);
  for (const k of K) for (let d = -1; d <= 12; d++) kareler.add(Math.min(toplam - 1, Math.max(0, k.bas + d)));
  for (let f = 0; f < toplam; f += opt.adim || 7) kareler.add(f);
  const ctx = sahteCtx(w, h, false);
  for (const f of kareler) {
    const r = M.ciz(ctx, film, f / 30, { w, h, onizleme: true, kulp: "@smc" });
    assert.equal(ctx.derinlik, 0, "save/restore dengesiz");
    assert.equal(r.kare, f);
  }
  return kareler.size;
}
const sablonFilm = (id, dil = "tr", sure = 30, opt = {}) => {
  const r = S.sablonUret(id, {}, { dil, sure, ...opt });
  assert.ok(r.ok, id);
  return r.film;
};

/* ---------- temizleyici eşliği ---------- */
test("sabitler worker ile aynı", () => {
  for (const k of ["PALET", "TARZ", "RUH", "TUR", "BOLUM", "GECIS", "KAMERA", "EFEKT", "MOD", "GRAFIK", "SURE", "DIL"]) assert.deepEqual([...S[k]], W[k], k);
  for (const k of Object.keys(S.AV)) assert.equal(S.AV[k], W.AV[k], "AV." + k);
  assert.ok(Object.keys(S.AV).length >= 5);
});

test("30 vektör: tarayıcı temizleyicisi worker beklenenini birebir verir", () => {
  assert.equal(VEKTOR.length, 30);
  assert.equal(VEKTOR.filter(v => v.hedef.tarz === "oto").length, 3, "F9D1 oto vektörleri");
  for (const v of VEKTOR) {
    assert.deepEqual(S.aivideoTemizle(kopya(v.raw), v.hedef), v.beklenen, v.ad);
    assert.deepEqual(S.aivideoTemizle(kopya(v.raw), v.hedef), W.aivideoTemizle(kopya(v.raw), v.hedef), v.ad);
  }
});

test("F9D1 oto tarz: TARZ_OTO ve otoTarz iki tarafta aynı; hedef oto iken tarayıcı = worker (11 paket × kacin)", () => {
  assert.equal(S.TARZ_OTO, W.TARZ_OTO);
  assert.ok(!S.TARZ.includes(S.TARZ_OTO));
  const r = M.mulberry32(20261215);
  for (let i = 0; i < 200; i++) {
    const sahneler = Array.from({ length: 1 + Math.floor(r() * 6) }, () => ({ satirlar: ["Satır " + Math.floor(r() * 1e6), "İkinci " + i] }));
    const kacin = W.TARZ.filter(() => r() < 0.3).slice(0, 3);
    assert.equal(S.otoTarz("Başlık " + i, sahneler, kacin), W.otoTarz("Başlık " + i, sahneler, kacin), String(i));
    assert.ok(!kacin.includes(W.otoTarz("Başlık " + i, sahneler, kacin)));
  }
  const raw = kopya(VEKTOR[0].raw);
  for (const tarz of [...W.TARZ, "lazer", undefined]) {
    const h = { ...VEKTOR[0].hedef, tarz: "oto", kacin: ["kinetik"] };
    assert.deepEqual(S.aivideoTemizle({ ...kopya(raw), tarz }, h), W.aivideoTemizle({ ...kopya(raw), tarz }, h), String(tarz));
  }
});

test("rastgele bozuk girdide tarayıcı = worker (600 film)", () => {
  const r = M.mulberry32(20261214);
  const sec = a => a[Math.floor(r() * a.length)];
  const deger = d => {
    const x = r();
    if (d > 2 || x < 0.15) return sec([null, undefined, true, 0, -3, 7.5, 1e9, NaN, "", "  ", "x".repeat(70), "%48 ölçüm", "1.234,5", "İstanbul ışık", "<b>a</b>", "#ff00aa", "#FFF"]);
    if (x < 0.25) return Array.from({ length: Math.floor(r() * 7) }, () => deger(d + 1));
    if (x < 0.3) return { e: deger(d + 1), d: deger(d + 1), b: deger(d + 1), a: deger(d + 1) };
    return sec([sec(W.TUR), sec(W.BOLUM), sec(W.GECIS), sec(W.KAMERA), sec(W.EFEKT), sec(W.MOD), sec(W.GRAFIK), Math.floor(r() * 40) - 4, "Kısa satır " + Math.floor(r() * 1e4)]);
  };
  const sahne = () => {
    const tur = sec(W.TUR);
    const s = { tur: r() < 0.9 ? tur : deger(0), bolum: sec(W.BOLUM), vurus: r() < 0.8 ? Math.floor(r() * 12) : deger(0), gecis: r() < 0.8 ? sec(W.GECIS) : deger(0), kamera: sec(W.KAMERA), efekt: r() < 0.85 ? sec(W.EFEKT) : deger(0), mod: sec(W.MOD) };
    s.satirlar = r() < 0.85 ? Array.from({ length: Math.floor(r() * 6) }, () => r() < 0.8 ? "Satır " + Math.floor(r() * 1e6) + " gör" : deger(1)) : deger(0);
    if (r() < 0.6) s.grafik = { tip: sec(W.GRAFIK), birim: sec(["%", "TL", "$", "kişi", "", "çok uzun birim"]), kaynakli: r() < 0.5, noktalar: Array.from({ length: Math.floor(r() * 10) }, () => ({ e: "Ö" + Math.floor(r() * 99), d: r() < 0.85 ? Math.round(r() * 1e4) / 10 : deger(1) })) };
    if (r() < 0.5) s.dugumler = Array.from({ length: Math.floor(r() * 7) }, () => ({ e: r() < 0.9 ? "Adım " + Math.floor(r() * 9) : deger(1) }));
    if (r() < 0.5) s.baglar = Array.from({ length: Math.floor(r() * 10) }, () => [Math.floor(r() * 7) - 1, Math.floor(r() * 7) - 1]);
    if (r() < 0.5) s.kartlar = Array.from({ length: Math.floor(r() * 6) }, () => ({ b: "Kart " + Math.floor(r() * 9), a: r() < 0.5 ? "açıklama satırı" : deger(1) }));
    if (r() < 0.3) s.not = deger(0);
    return s;
  };
  for (let i = 0; i < 600; i++) {
    const raw = r() < 0.05 ? deger(0) : {
      v: 1, baslik: r() < 0.9 ? "Film " + i : deger(0), dil: r() < 0.9 ? sec(W.DIL) : deger(0), bpm: r() < 0.8 ? 80 + Math.floor(r() * 70) : deger(0),
      palet: r() < 0.9 ? sec(W.PALET) : deger(0), tarz: sec(W.TARZ), muzik: r() < 0.8 ? { ruh: sec(W.RUH) } : deger(0),
      renkler: r() < 0.5 ? ["#ffb71b", "#111111", "#fafafa", deger(1)] : deger(0),
      sahneler: Array.from({ length: Math.floor(r() * 16) }, sahne), aciklama: r() < 0.5 ? "açıklama" : deger(0), etiketler: r() < 0.5 ? ["a", "b", "ç", "a"] : deger(0),
    };
    const hedef = r() < 0.7 ? { sure: sec([15, 30, 45, 60, 20, undefined]), dil: r() < 0.5 ? sec(W.DIL) : undefined, kaynakli: r() < 0.3 ? false : undefined, palet: r() < 0.3 ? sec(W.PALET) : undefined } : {};
    assert.deepEqual(S.aivideoTemizle(kopya(raw ?? null), hedef), W.aivideoTemizle(kopya(raw ?? null), hedef), "film " + i);
  }
});

test("revize temizleyicisi tarayıcı = worker", () => {
  const temiz = W.aivideoTemizle(kopya(VEKTOR[0].raw), VEKTOR[0].hedef);
  assert.ok(temiz.ok);
  const sahneler = temiz.film.sahneler;
  const g = new Map(sahneler.map((s, i) => [i, s]));
  const oz = { dil: temiz.film.dil, bpm: temiz.film.bpm, sahne_sayisi: sahneler.length };
  const durumlar = [
    { sahneler: [{ i: 1, sahne: { ...sahneler[1], efekt: "parcacik" } }, { i: 2, sahne: { ...sahneler[2], efekt: "parcacik", gecis: "flash" } }] },
    { sahneler: [{ i: 0, sahne: { ...sahneler[0], satirlar: ["Bir iki üç dört beş altı yedi sekiz dokuz"] } }, { i: 0, sahne: sahneler[0] }, { i: 99, sahne: sahneler[0] }] },
    { sahneler: [{ i: sahneler.length - 1, sahne: { ...sahneler.at(-1), gecis: "flash", vurus: 1 } }] },
    { sahneler: [] }, null, { sahneler: [{ i: "1", sahne: {} }] },
  ];
  for (const d of durumlar) assert.deepEqual(S.revizeTemizle(kopya(d), g, oz), W.revizeTemizle(kopya(d), g, oz));
});

/* ---------- şablonlar + kapı ---------- */
test("6 şablon × tr/en × 15/30/45/60: 0 token film, kapıdan geçer, worker temizleyicisinde sabit", () => {
  assert.equal(S.SABLONLAR.length, 6);
  for (const sb of S.SABLONLAR) for (const dil of ["tr", "en"]) for (const sure of [15, 30, 45, 60]) {
    const r = S.sablonUret(sb.id, {}, { dil, sure });
    assert.ok(r.ok, `${sb.id} ${dil} ${sure}`);
    assert.ok(r.kapi.ok, `${sb.id} ${dil} ${sure}: ${JSON.stringify(r.kapi.ihlaller)}`);
    assert.equal(r.sablon, sb.id);
    const T = S.filmSuresi(r.film);
    assert.ok(Math.abs(T - sure) <= sure * 0.1 + 1e-9, `${sb.id} ${dil} ${sure}: süre ${T}`);
    const w = W.aivideoTemizle(kopya(r.film), { sure, dil });
    assert.ok(w.ok);
    assert.deepEqual(w.film, r.film, `${sb.id} ${dil} ${sure}: worker yeniden temizleyince film değişti`);
  }
});

test("şablon kullanıcı girdisiyle de kapıdan geçer (uzun satır bölme, birim tekrarı)", () => {
  const r = S.sablonUret("rakamla-anlat", { konu: "Satışlar bu çeyrekte rekor kırdı ve büyüme sürüyor gerçekten", rakamlar: [{ e: "Ocak %", d: 12 }, { e: "Şubat %", d: 18.5 }, { e: "Mart %", d: 31 }], birim: "%" }, { dil: "tr", sure: 30 });
  assert.ok(r.ok && r.kapi.ok, JSON.stringify(r.kapi && r.kapi.ihlaller));
  for (const s of r.film.sahneler) for (const l of s.satirlar) assert.ok(S.kelime(l) <= 6, l);
  const k = S.kaliteKapisi({ v: 1, bpm: 120, sahneler: [] });
  assert.equal(k.ok, false);
  assert.equal(k.ihlaller[0].kod, "sema");
});

test("sahneKareleri birikimli yuvarlama: toplam = round(Σvuruş × 60/bpm × fps), sahneBul tutarlı", () => {
  for (const v of VEKTOR.filter(v => v.beklenen.ok)) {
    const f = v.beklenen.film, K = S.sahneKareleri(f, 30);
    const top = f.sahneler.reduce((a, s) => a + s.vurus, 0);
    assert.equal(K.at(-1).bas + K.at(-1).kare, Math.round(top * 60 / f.bpm * 30));
    K.forEach((k, i) => { assert.ok(k.kare >= 1); if (i) assert.equal(k.bas, K[i - 1].bas + K[i - 1].kare); });
    for (const [i, k] of K.entries()) {
      assert.equal(S.sahneBul(f, k.bas / 30, 30, K).i, i);
      assert.equal(S.sahneBul(f, (k.bas + k.kare - 1) / 30, 30, K).i, i);
    }
    assert.equal(S.sahneBul(f, 1e6, 30).kare, K.at(-1).bas + K.at(-1).kare - 1);
    assert.equal(S.sahneBul(f, -5, 30).kare, 0);
  }
});

/* ---------- palet ---------- */
test("palet: adlı paletler ve rastgele marka renkleri ≥ 4,5:1", () => {
  const denetle = (p, ad) => {
    assert.ok(P.karsitlik(p.metin, p.zemin) >= 4.5, ad + " metin");
    assert.ok(P.karsitlik(p.vurguMetin, p.zemin) >= 4.5, ad + " vurguMetin");
    assert.ok(P.karsitlik(p.vurguUstu, p.vurgu) >= 4.5, ad + " vurguUstu");
    assert.ok(P.karsitlik(p.soluk, p.zemin) >= 4.5, ad + " soluk");
    for (const k of ["zemin", "metin", "vurgu", "ikincil"]) assert.match(p[k], /^#[0-9a-f]{6}$/, ad + " " + k);
  };
  for (const ad of Object.keys(P.PALETLER)) denetle(P.paletOnar(P.PALETLER[ad]), ad);
  assert.equal(P.fixPalette, P.paletOnar);
  const r = M.mulberry32(7);
  const hx = () => "#" + Math.floor(r() * 0xffffff).toString(16).padStart(6, "0");
  for (let i = 0; i < 400; i++) denetle(P.markaPaleti(Array.from({ length: 2 + (i % 4) }, hx)), "marka " + i);
  denetle(P.paletOnar({ zemin: "#777777", metin: "#888888", vurgu: "#7a7a7a" }), "kötü");
  denetle(P.paletCoz({ palet: "marka", renkler: ["#ffb71b"] }), "tek renk");
  assert.equal(P.paletCoz({ palet: "yok" }).zemin, P.PALETLER["smc-amber"].zemin);
});

/* ---------- motor ---------- */
test("motor: 6 şablon × tr/en × 3 tarz × 4 oran istisnasız çizilir", () => {
  const turler = new Set();
  for (const sb of S.SABLONLAR) for (const dil of ["tr", "en"]) for (const tarz of S.TARZ) {
    const film = sablonFilm(sb.id, dil, 30, { tarz });
    film.sahneler.forEach(s => turler.add(s.tur));
    for (const [w, h] of Object.values(OLCU)) hepsiniCiz(film, w, h, { adim: 11 });
  }
  assert.deepEqual([...turler].sort(), [...S.TUR].sort(), "şablonlar her sahne dilini kapsamalı");
});

/* Şablon filmlerden her sahne dili için bir örnek sahne. */
function ornekSahneler() {
  const o = {};
  for (const sb of S.SABLONLAR) for (const s of sablonFilm(sb.id, "tr", 60).sahneler) if (!o[s.tur]) o[s.tur] = s;
  return o;
}
function karmaFilm(degis, tarz = "kinetik", dil = "tr") {
  const o = ornekSahneler();
  const sahneler = [o.kinetic, o.data, o.diagram, o.grid, o.kinetic, o.kapanis].map(kopya);
  sahneler.forEach((s, i) => degis(s, i));
  return { v: 1, baslik: "Karma", dil, bpm: 120, palet: "smc-amber", tarz, muzik: { ruh: "kurumsal" }, sahneler, aciklama: "", etiketler: [] };
}

test("motor: her geçiş, kamera, efekt, mod ve grafik tipi × her tarz × her oran istisnasız", () => {
  let n = 0;
  for (const tarz of S.TARZ) for (const [w, h] of Object.values(OLCU)) {
    for (const g of S.GECIS) n += hepsiniCiz(karmaFilm(s => { s.gecis = g; }, tarz), w, h, { adim: 13 });
    for (const k of S.KAMERA) n += hepsiniCiz(karmaFilm(s => { s.kamera = k; }, tarz), w, h, { adim: 13 });
    for (const e of S.EFEKT) n += hepsiniCiz(karmaFilm(s => { s.efekt = e; }, tarz, "en"), w, h, { adim: 13 });
    for (const m of S.MOD) n += hepsiniCiz(karmaFilm(s => { s.mod = m; }, tarz), w, h, { adim: 13 });
    for (const tip of S.GRAFIK) for (const kaynakli of [true, false]) {
      n += hepsiniCiz(karmaFilm(s => { if (s.grafik) { s.grafik.tip = tip; s.grafik.kaynakli = kaynakli; } }, tarz), w, h, { adim: 13 });
    }
  }
  assert.ok(n > 5000, "çizilen kare " + n);
});

test("motor: uç durumlar (tek nokta, 0 ve negatif değer, 5 düğüm, tüm bağlar, 4 kart, boş satır, marka paleti)", () => {
  const o = ornekSahneler();
  const film = {
    v: 1, baslik: "Uç", dil: "tr", bpm: 140, palet: "marka", renkler: ["#00ff88", "#ffffff"], tarz: "veri", muzik: { ruh: "sakin" },
    sahneler: [
      { ...kopya(o.kinetic), satirlar: ["W".repeat(48)], vurus: 1, kamera: "sars", efekt: "maske", mod: "slam" },
      { ...kopya(o.data), satirlar: [], grafik: { tip: "bars", birim: "", kaynakli: false, noktalar: [{ e: "Tek", d: 0 }] } },
      { ...kopya(o.data), grafik: { tip: "line", birim: "TL", kaynakli: true, noktalar: [{ e: "A", d: -5 }, { e: "B", d: 0 }, { e: "C", d: 1234567.5 }] } },
      { ...kopya(o.data), grafik: { tip: "ring", birim: "kişi", kaynakli: false, noktalar: [{ e: "Sıfır", d: 0 }] } },
      { ...kopya(o.diagram), dugumler: ["Bir", "İki", "Üç", "Dört", "Beş"].map(e => ({ e })), baglar: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [0, 2], [1, 3], [2, 4]] },
      { ...kopya(o.grid), kartlar: [1, 2, 3, 4].map(i => ({ b: "Kart " + i, a: i % 2 ? "Uzun açıklama ".repeat(4).slice(0, 60) : "" })) },
      { ...kopya(o.kapanis), satirlar: ["Son"], efekt: "kapanis_hapi" },
    ],
  };
  for (const [w, h] of Object.values(OLCU)) hepsiniCiz(film, w, h, { adim: 3 });
  for (const [w, h] of [[1, 1], [37, 900], [3840, 2160]]) hepsiniCiz(film, w, h, { adim: 29 });
});

test("motor: kare 0 kapak (kanca yazısı tam görünür), belirlenim, rozet, kulp, güvenli alan çerçevesi", () => {
  const film = sablonFilm("rakamla-anlat", "tr", 30);
  const ctx = sahteCtx(1080, 1920);
  const r0 = M.ciz(ctx, film, 0, { w: 1080, h: 1920 });
  assert.equal(r0.kare, 0);
  assert.equal(r0.sahne, 0);
  const tam = ctx.log.filter(c => c[0] === "fillText" && c[4] >= 0.99);
  for (const s of film.sahneler[0].satirlar) {
    const beklenen = film.tarz === "kinetik" && /slam|chapter/.test(film.sahneler[0].mod) ? s.toLocaleUpperCase("tr-TR") : s;
    assert.ok(tam.some(c => c[1] === beklenen), "kapakta yok: " + beklenen);
  }
  const a = sahteCtx(1080, 1920), b = sahteCtx(1080, 1920);
  for (const t of [0, 0.5, 3.3, 7.1, 20]) { M.ciz(a, film, t); M.ciz(b, film, t); }
  assert.deepEqual(a.log, b.log, "aynı t aynı kare olmalı");

  const di = film.sahneler.findIndex(s => s.grafik && !s.grafik.kaynakli);
  assert.ok(di >= 0);
  const K = S.sahneKareleri(film, 30);
  const t = (K[di].bas + K[di].kare - 1) / 30;
  const c1 = sahteCtx(1080, 1920);
  const r1 = M.ciz(c1, film, t, { onizleme: true, kulp: "@socialmediacorner" });
  assert.equal(r1.temsili, true);
  assert.ok(c1.log.some(c => c[0] === "fillText" && c[1] === "Temsili veri"));
  assert.ok(c1.log.some(c => c[0] === "fillText" && c[1] === "@socialmediacorner"));
  const G = M.guvenliAlan(1080, 1920);
  assert.deepEqual([G.x, G.y, G.w, G.h], [72, 180, 936, 1490]);
  assert.ok(c1.log.some(c => c[0] === "strokeRect" && c[1] === G.x && c[2] === G.y && c[3] === G.w && c[4] === G.h));
  const c2 = sahteCtx(1080, 1920);
  M.ciz(c2, film, t);
  assert.ok(!c2.log.some(c => c[0] === "strokeRect"), "önizleme kapalıyken çerçeve çizilmez");

  const kay = kopya(film);
  kay.sahneler[di].grafik.kaynakli = true;
  const c3 = sahteCtx(1080, 1920);
  assert.equal(M.ciz(c3, kay, t).temsili, false);
  assert.ok(!c3.log.some(c => c[0] === "fillText" && c[1] === "Temsili veri"));
  const en = sablonFilm("rakamla-anlat", "en", 30);
  const c4 = sahteCtx(1080, 1920);
  M.ciz(c4, en, (S.sahneKareleri(en, 30)[di].bas + 20) / 30);
  assert.ok(c4.log.some(c => c[0] === "fillText" && c[1] === "Illustrative data"));
});

test("motor: Türkçe büyük harf (i → İ), sayı biçimi tr %48 / en 48%", () => {
  const f = karmaFilm((s, i) => { if (i === 0) { s.satirlar = ["istanbul ışık"]; s.mod = "slam"; } });
  const c = sahteCtx(1080, 1920);
  M.ciz(c, f, 0);
  assert.ok(c.log.some(x => x[0] === "fillText" && x[1] === "İSTANBUL IŞIK"), JSON.stringify(c.log.filter(x => x[0] === "fillText").map(x => x[1])));
  const fe = karmaFilm((s, i) => { if (i === 0) { s.satirlar = ["istanbul"]; s.mod = "slam"; } }, "kinetik", "en");
  const ce = sahteCtx(1080, 1920);
  M.ciz(ce, fe, 0);
  assert.ok(ce.log.some(x => x[0] === "fillText" && x[1] === "ISTANBUL"));
  for (const [dil, bek] of [["tr", "%48"], ["en", "48%"]]) {
    const film = karmaFilm(s => { if (s.grafik) s.grafik = { tip: "count", birim: "%", kaynakli: true, noktalar: [{ e: "Oran", d: 48 }] }; }, "veri", dil);
    const K = S.sahneKareleri(film, 30);
    const cx = sahteCtx(1080, 1920);
    M.ciz(cx, film, (K[1].bas + K[1].kare - 1) / 30);
    assert.ok(cx.log.some(x => x[0] === "fillText" && x[1] === bek), dil + " " + bek);
  }
});

test("motor: yazılar güvenli alanın içinde (geçiş ve kamera dışı kareler)", () => {
  for (const [oran, [w, h]] of Object.entries(OLCU)) for (const sb of S.SABLONLAR) for (const tarz of S.TARZ) for (const dil of S.DIL) {
    const film = sablonFilm(sb.id, dil, 30, { tarz });
    film.sahneler.forEach(s => { s.kamera = "sabit"; s.efekt = "yok"; });
    const G = M.guvenliAlan(w, h);
    const K = S.sahneKareleri(film, 30);
    for (const k of K) {
      const c = sahteCtx(w, h);
      M.ciz(c, film, (k.bas + k.kare - 1) / 30);
      for (const x of c.log.filter(x => x[0] === "fillText")) {
        const px = parseFloat(/([\d.]+)px/.exec(x[6])[1]) * x[9], gx = x[7], gy = x[8];
        assert.ok(gy >= G.y + px * 0.6 - 1 && gy <= G.y + G.h + 1, `${oran} ${sb.id}: "${x[1]}" y=${gy} px=${px} font=${x[6]} güvenli alan dışı`);
        assert.ok(gx >= G.x - 1 && gx <= G.x + G.w + 1, `${oran} ${sb.id}: "${x[1]}" x=${gx} güvenli alan dışı`);
      }
    }
  }
});

test("motor: 1080×1920 bir kare < 8 ms (sahte ctx, ortalama)", () => {
  const film = karmaFilm(s => { s.efekt = "parcacik"; s.kamera = "yaklas"; });
  const ctx = sahteCtx(1080, 1920, false);
  const K = S.sahneKareleri(film, 30), toplam = K.at(-1).bas + K.at(-1).kare;
  for (let f = 0; f < toplam; f++) M.ciz(ctx, film, f / 30);
  const t0 = performance.now();
  let n = 0;
  for (let tur = 0; tur < 3; tur++) for (let f = 0; f < toplam; f++, n++) M.ciz(ctx, film, f / 30);
  const ort = (performance.now() - t0) / n;
  assert.ok(ort < 8, `kare başına ${ort.toFixed(3)} ms`);
});

test("motor: DOM'suz ortamda fontlarHazir false döner, API şekli", async () => {
  assert.equal(await M.fontlarHazir(), false);
  for (const k of ["ciz", "guvenliAlan", "oranBul", "olcuSec", "kareSayisi", "mulberry32", "fontlarHazir"]) assert.equal(typeof M[k], "function", k);
  assert.deepEqual(Object.keys(M.ORANLAR), ["9:16", "4:5", "1:1", "16:9"]);
  assert.deepEqual(Object.keys(M.GECIS_KARE).sort(), [...S.GECIS].sort());
  assert.deepEqual([...M.DILLER].sort(), [...S.TUR].sort());
  assert.equal(M.oranBul(1080, 1350), "4:5");
  const r = M.mulberry32(1), q = M.mulberry32(1);
  for (let i = 0; i < 10; i++) { const x = r(); assert.equal(x, q()); assert.ok(x >= 0 && x < 1); }
});
