// node --test src/aivideo-motor.test.mjs — F4 tarayıcı motoru (sites/app.socialmediacorner.co/assets/aivideo-{sema,palet,motor}.js):
// tarayıcı temizleyicisi = worker temizleyicisi (31 vektör + rastgele girdi + revize), 6 şablon × tr/en × 15/30/45/60 kapıdan geçer,
// palet karşıtlığı ≥4,5, sahne kareleri, ve kayıt tutan sahte ctx ile her sahne dili/geçiş/kamera/efekt/tarz/oran istisnasız çizilir;
// 1080×1920 bir kare < 8 ms (sahte ctx; gerçek canvas raster maliyeti dahil değil).
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok } from "./test-sure.mjs";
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

test("31 vektör: tarayıcı temizleyicisi worker beklenenini birebir verir", () => {
  assert.equal(VEKTOR.length, 31);
  assert.equal(VEKTOR.filter(v => v.hedef.tarz === "oto").length, 4, "F9D1 oto vektörleri");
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
  /* video3 F6: k7 özel sahnesinde başlık güvenli alanın tepesinden başlar; rozet onun üstünde kalır. k3 ve şablon sahnesi eskisi gibi. */
  const rozetY = f => { const c = sahteCtx(1080, 1920); M.ciz(c, f, t); return c.log.find(e => e[0] === "fillText" && e[1] === "Temsili veri")[3]; };
  const k3 = kopya(film); k3.sahneler[di].tur = "ozel"; const k7 = { ...kopya(k3), kabuk: 7 };
  assert.ok(rozetY(film) > G.y); assert.equal(rozetY(k3), rozetY(film)); assert.equal(rozetY({ ...kopya(film), kabuk: 7 }), rozetY(film));
  assert.ok(rozetY(k7) < G.y && rozetY(k7) > 100, "k7 rozeti güvenli alanın hemen üstünde: " + rozetY(k7));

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

test("motor: 1080×1920 bir kare < 8 ms (sahte ctx, ortalama)", async () => {
  const film = karmaFilm(s => { s.efekt = "parcacik"; s.kamera = "yaklas"; });
  const ctx = sahteCtx(1080, 1920, false);
  const K = S.sahneKareleri(film, 30), toplam = K.at(-1).bas + K.at(-1).kare;
  for (let f = 0; f < toplam; f++) M.ciz(ctx, film, f / 30);
  // ana iş parçacığı CPU saati; bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  const n = 3 * toplam;
  const { ort } = await butce(async () => ({ ort: await blok(() => { for (let tur = 0; tur < 3; tur++) for (let f = 0; f < toplam; f++) M.ciz(ctx, film, f / 30); }) / n }),
    { turlar: 1, kosul: s => s.ort < 8 });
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

/* ---------- F11: özel sahne (tur "ozel") — sema temizliği, motor çizimi, yedek şablon ---------- */
const ozelFilm = (ozel = { teknik: "par", yedek_tur: "kinetic", kod_id: "k9" }) => {
  const film = kopya(sablonFilm("rakamla-anlat", "tr", 30));
  film.sahneler[1] = { ...film.sahneler[1], tur: "ozel", ozel };
  delete film.sahneler[1].hareket;
  return film;
};
const ortaT = (film, i) => { const K = S.sahneKareleri(film, 30); return (K[i].bas + Math.floor(K[i].kare / 2)) / 30; };
const cizimCtx = (w, h) => {
  const ctx = sahteCtx(w, h);
  ctx.cizilen = [];
  ctx.drawImage = (...a) => { if (ctx.patla) throw new Error("kapalı bitmap"); ctx.cizilen.push(a); };
  return ctx;
};

test("F11 sema: ozel sahne temizliği (teknik küçük harf, geçersiz teknik → yedek tür, kod ≤ 12 KB, hareket silinir)", () => {
  const taban = { satirlar: ["Kodlu sahne"], bolum: "build", hareket: { giris: "yukari" } };
  const s = S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: " PAR ", yedek_tur: "data", kod_id: "k_1", kod: "x".repeat(100) } }, {});
  assert.equal(s.tur, "ozel");
  // yedek_tur, sahnenin o türle temizlenmiş hâlidir (grafiksiz data → kinetic)
  assert.deepEqual(s.ozel, { teknik: "par", yedek_tur: S.sahneTemizle({ ...taban, tur: "data" }, {}).tur, kod_id: "k_1", kod: "x".repeat(100) });
  const g = S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "abc", yedek_tur: "grid" } }, {});
  assert.equal(g.ozel.yedek_tur, S.sahneTemizle({ ...taban, tur: "grid" }, {}).tur);
  assert.ok(!("hareket" in s));
  assert.equal(S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "parca", yedek_tur: "grid" } }, {}).tur, S.sahneTemizle({ ...taban, tur: "grid" }, {}).tur);
  assert.equal(S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "p1" } }, {}).tur, "kinetic");
  assert.equal(S.sahneTemizle({ ...taban, tur: "ozel" }, {}).tur, "kinetic");
  assert.equal(S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "abc", yedek_tur: "ozel" } }, {}).ozel.yedek_tur, "kinetic");
  const sinir = S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "abc", kod: "ğ".repeat(S.OZEL_KOD_MAX / 2) } }, {});
  assert.equal(sinir.ozel.kod.length, S.OZEL_KOD_MAX / 2);
  const fazla = S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "abc", kod: "ğ".repeat(S.OZEL_KOD_MAX / 2) + "a" } }, {});
  assert.ok(!("kod" in fazla.ozel));
  for (const [kid, gecer] of [["k9", true], [7, true], [0, false], [-1, false], [1.5, false], ["a b", false], ["x".repeat(33), false], ["<s>", false]]) {
    const o = S.sahneTemizle({ ...taban, tur: "ozel", ozel: { teknik: "abc", kod_id: kid } }, {}).ozel;
    assert.equal("kod_id" in o, gecer, String(kid));
  }
  assert.equal(S.ozelId({ ozel: { kod_id: "k9" } }, 2), "s2_k9");
  assert.equal(S.ozelId({ ozel: { kod_id: "a b" } }, 0), "s0");
  assert.equal(S.ozelId(null, 1), "s1");
  for (let i = 0; i < 12; i++) assert.match(S.ozelId({ ozel: { kod_id: "x".repeat(32) } }, i), /^[A-Za-z0-9_-]{1,40}$/);
});

test("F11 sema: ozel sahne otomatikDuzelt/aivideoTemizle turundan sağ çıkar ve kapıyı geçer", () => {
  const film = ozelFilm({ teknik: "Gr", yedek_tur: "kinetic", kod_id: 3, kod: "function c(){}" });
  const z = S.otomatikDuzelt(kopya(film), { sure: 30 });
  assert.ok(z.ok, JSON.stringify(z.uyarilar));
  const s = z.film.sahneler[1];
  assert.equal(s.tur, "ozel");
  assert.deepEqual(s.ozel, { teknik: "gr", yedek_tur: "kinetic", kod_id: 3, kod: "function c(){}" });
  const z2 = S.otomatikDuzelt(kopya(z.film), { sure: 30 });
  assert.deepEqual(z2.film.sahneler[1], s, "ikinci tur aynı");
});

test("F11 motor: özel sahne bitmap yoksa yedek şablonla çizilir (drawImage yok), ozelKaynak varsayılan null", () => {
  assert.equal(M.ozelKaynak, null);
  const film = ozelFilm(), t = ortaT(film, 1);
  const a = cizimCtx(1080, 1920);
  const r = M.ciz(a, film, t, { w: 1080, h: 1920 });
  assert.equal(r.sahne, 1);
  assert.equal(a.cizilen.length, 0);
  assert.ok(a.log.some(x => x[0] === "fillText"), "yedek şablon metni çizer");
  assert.equal(a.derinlik, 0);
  // aynı karede düz kinetic sahne ile aynı çizim (hareket yok)
  const duz = kopya(film); duz.sahneler[1] = { ...duz.sahneler[1], tur: "kinetic" }; delete duz.sahneler[1].ozel;
  const b = cizimCtx(1080, 1920);
  M.ciz(b, duz, t, { w: 1080, h: 1920 });
  assert.deepEqual(a.log, b.log);
});

test("F11 motor: olcu.ozel haritasındaki bitmap tam kareye çizilir; drawImage hatası → yedek şablon", () => {
  const film = ozelFilm(), t = ortaT(film, 1), bmp = { width: 1080, height: 1920 };
  const a = cizimCtx(1080, 1920);
  M.ciz(a, film, t, { w: 1080, h: 1920, ozel: { s1_k9: bmp } });
  assert.equal(a.cizilen.length, 1);
  assert.deepEqual(a.cizilen[0], [bmp, 0, 0, 1080, 1920]);
  assert.equal(a.derinlik, 0);
  assert.ok(!a.log.some(x => x[0] === "fillText" && x[1] === "Kodlu sahne"));
  // yanlış kimlik / boş bitmap / bozuk değer → yedek
  for (const harita of [{ s1: bmp }, { s1_k9: { width: 0, height: 10 } }, { s1_k9: null }, { s1_k9: "x" }]) {
    const c = cizimCtx(1080, 1920);
    M.ciz(c, film, t, { w: 1080, h: 1920, ozel: harita });
    assert.equal(c.cizilen.length, 0, JSON.stringify(harita));
  }
  const p = cizimCtx(1080, 1920); p.patla = true;
  M.ciz(p, film, t, { w: 1080, h: 1920, ozel: { s1_k9: bmp } });
  assert.ok(p.log.some(x => x[0] === "fillText"), "hata sonrası şablon çizildi");
  assert.equal(p.derinlik, 0);
  // diğer sahneler haritadan etkilenmez
  const d = cizimCtx(1080, 1920);
  M.ciz(d, film, ortaT(film, 0), { w: 1080, h: 1920, ozel: { s1_k9: bmp } });
  assert.equal(d.cizilen.length, 0);
});

test("F11 motor: harita yoksa api.ozelKaynak (önizleme) kullanılır; hata/null → yedek", () => {
  const film = ozelFilm(), t = ortaT(film, 1), bmp = { width: 540, height: 960 }, cagri = [];
  try {
    M.ozelKaynak = (id, yt, w, h) => { cagri.push([id, yt, w, h]); return bmp; };
    const a = cizimCtx(540, 960);
    M.ciz(a, film, t, { w: 540, h: 960 });
    assert.equal(cagri.length, 1);
    assert.equal(cagri[0][0], "s1_k9");
    const K = S.sahneKareleri(film, 30);
    assert.ok(cagri[0][1] >= 0 && cagri[0][1] <= K[1].kare / 30);
    assert.deepEqual(cagri[0].slice(2), [540, 960]);
    assert.deepEqual(a.cizilen[0], [bmp, 0, 0, 540, 960]);
    // harita verildiyse kaynak çağrılmaz (dışa aktarma)
    M.ciz(cizimCtx(540, 960), film, t, { w: 540, h: 960, ozel: {} });
    assert.equal(cagri.length, 1);
    M.ozelKaynak = () => { throw new Error("kabuk"); };
    const b = cizimCtx(540, 960);
    M.ciz(b, film, t, { w: 540, h: 960 });
    assert.equal(b.cizilen.length, 0);
    M.ozelKaynak = () => null;
    assert.equal(M.ciz(cizimCtx(540, 960), film, t, { w: 540, h: 960 }).sahne, 1);
  } finally { M.ozelKaynak = null; }
});

test("F11 motor: ozelKareler kapak, geçiş ve düz karede ciz ile aynı sahneleri ister", () => {
  assert.deepEqual(M.ozelKareler(sablonFilm("rakamla-anlat"), 1, 30), []);
  const film = ozelFilm(), K = S.sahneKareleri(film, 30);
  assert.deepEqual(M.ozelKareler(film, ortaT(film, 0), 30), []);
  const o = M.ozelKareler(film, ortaT(film, 1), 30);
  assert.equal(o.length, 1);
  assert.equal(o[0].id, "s1_k9");
  assert.equal(o[0].i, 1);
  // sahne 2'nin geçiş karesinde önceki özel sahnenin son anı da istenir
  film.sahneler[2].gecis = "push";
  const N = M.GECIS_NOTR.kare; // F11c: yaratıcı filmde geçiş türü ne olursa olsun nötr geçiş (F11d-4: zemin üzerinden)
  assert.ok(N > 0);
  const g = M.ozelKareler(film, (K[2].bas + 1) / 30, 30);
  assert.deepEqual(g.map(x => x.id), ["s1_k9"]);
  assert.ok(Math.abs(g[0].t - K[1].kare / 30) < 1e-9);
  assert.deepEqual(M.ozelKareler(film, (K[2].bas + N + 2) / 30, 30), []);
  // kare 0 kapak: ilk sahne özelse kapak anı istenir
  const f0 = ozelFilm(); f0.sahneler[0] = { ...f0.sahneler[0], tur: "ozel", ozel: { teknik: "abc", yedek_tur: "kinetic" } };
  const k0 = M.ozelKareler(f0, 0, 30);
  assert.equal(k0[0].id, "s0");
  // ciz'in istediği kimlikler: düz karede birebir; F11d-4 zemin geçişinde ciz yalnız görünen sahneyi ister (p < 0.5 önceki,
  // p ≥ 0.5 gelen), ozelKareler bilerek üst küme kalır (iki sahne; fazlası haritada kullanılmadan durur)
  const ist = [];
  try {
    M.ozelKaynak = id => { ist.push(id); return null; };
    for (const f of [K[1].bas + N + 3, K[2].bas + N + 2]) {
      ist.length = 0;
      M.ciz(cizimCtx(1080, 1920), film, f / 30, { w: 1080, h: 1920 });
      assert.deepEqual([...new Set(ist)].sort(), M.ozelKareler(film, f / 30, 30).map(x => x.id).sort(), "kare " + f);
    }
    for (let gk = 0; gk < N; gk++) {
      const f = K[2].bas + gk, liste = M.ozelKareler(film, f / 30, 30).map(x => x.id);
      ist.length = 0;
      M.ciz(cizimCtx(1080, 1920), film, f / 30, { w: 1080, h: 1920 });
      const once = (gk + 1) / (N + 1) < 0.5;
      assert.deepEqual([...new Set(ist)], once ? ["s1_k9"] : [], "geçiş karesi " + gk + ": yalnız görünen sahne istenir");
      assert.ok(ist.every(id => liste.includes(id)), "ozelKareler üst küme, kare " + gk);
    }
  } finally { M.ozelKaynak = null; }
});

test("F11 motor: özel sahneli film tüm ölçülerde dengeli çizilir", () => {
  const film = ozelFilm();
  for (const [w, h] of Object.values(OLCU)) hepsiniCiz(film, w, h, { adim: 5 });
});

/* F11b A6: kart (film.gorsel_dil) paleti kaydırır, doku katmanı ekler; kartsız ya da bilinmeyen kodda çizim birebir eskisi */
test("F11b motor: kart paleti ve doku katmanı; kartsız/bilinmeyen kartta çizim birebir", () => {
  const G = req("../../sites/app.socialmediacorner.co/assets/aivideo-gorsel-dil.js");
  const izle = (film, t, w = 1080, h = 1920) => {
    const ctx = sahteCtx(w, h), dolgu = [], fr = ctx.fillRect, rg = ctx.createRadialGradient;
    let radyal = 0;
    ctx.fillRect = (...a) => { dolgu.push(ctx.fillStyle); fr(...a); };
    ctx.createRadialGradient = (...a) => { radyal++; return rg(...a); };
    M.ciz(ctx, film, t, { w, h });
    return { log: JSON.stringify(ctx.log), dolgu, radyal, cizgi: ctx.log.filter(x => x[0] === "lineTo").length };
  };
  const f = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "kinetik" });
  const t = 1.5, yok = izle(f, t);
  assert.equal(izle({ ...kopya(f), gorsel_dil: "zz" }, t).log, yok.log, "bilinmeyen kart = kartsız");
  assert.equal(yok.dolgu[0], P.paletCoz(f).zemin);
  for (const k of G.KARTLAR) {
    const fk = { ...kopya(f), gorsel_dil: k.kod }, r = izle(fk, t);
    const pv = P.paletVaryant(P.paletCoz(f), k.palet_varyant);
    assert.equal(r.dolgu[0], pv.zemin, k.kod + " zemin varyantlı");
    const iz = x => [0.2, 0.6, 4, 9].map(tt => { const q = izle(x, tt); return q.log + q.dolgu.join(); }).join();
    assert.notEqual(iz(fk), iz(f), k.kod + " çizim farklı");
    const d = G.doku(k.kod);
    if (d === "izgara" || d === "cizgi") assert.ok(r.cizgi > yok.cizgi, k.kod + " çizgi katmanı");
    if (d === "vinyet") assert.ok(r.radyal > yok.radyal, k.kod + " vinyet");
    for (const [w, h] of Object.values(OLCU)) hepsiniCiz(fk, w, h, { adim: 11 });
  }
});

/* ---------- F11c [D#1] (§3.5): yaratıcıda paket yok, nötr geçiş; yedek sahne sade (F11d); standart kip birebir ---------- */
const paketYukle = () => { for (const t of ["retro", "kinetik"]) req(`../../sites/app.socialmediacorner.co/assets/aivideo-paket/${t}.js`); };
/* tüm sahneleri özel (kod_id k0..kN, yedek_tur = sahnenin türü) film */
const yaraticiFilm = (tarz, gecis) => {
  const f = kopya(sablonFilm("rakamla-anlat", "tr", 30, { tarz }));
  f.sahneler = f.sahneler.map((s, i) => {
    const y = { ...s, tur: "ozel", ozel: { teknik: "abc", yedek_tur: s.tur, kod_id: "k" + i } };
    if (gecis && i > 0) y.gecis = gecis;
    delete y.hareket;
    return y;
  });
  return f;
};
const bmpHarita = (f, w = 1080, h = 1920) => Object.fromEntries(f.sahneler.map((s, i) => [S.ozelId(s, i), { width: w, height: h, ad: "b" + i }]));
const kayitCtx = (w, h) => {
  const ctx = sahteCtx(w, h);
  ctx.cizilen = [];
  ctx.drawImage = (...a) => { ctx.cizilen.push(a); ctx.log.push(["drawImage", a[0] && a[0].ad, ctx.globalAlpha]); };
  return ctx;
};
/* katman tuvali taklidi (nötr geçiş): getContext kayıt tutan ctx döndürür */
const katmanli = fn => {
  const eski = globalThis.OffscreenCanvas, uretilen = [];
  globalThis.OffscreenCanvas = class {
    constructor(w, h) { this.width = w; this.height = h; this.ad = "katman"; }
    getContext() { const x = kayitCtx(this.width, this.height); x.canvas = this; uretilen.push(x); return x; }
  };
  try { return fn(uretilen); } finally { if (eski === undefined) delete globalThis.OffscreenCanvas; else globalThis.OffscreenCanvas = eski; }
};

test("F11c yaratıcıda paket yok", () => {
  paketYukle();
  assert.deepEqual(M.GECIS_NOTR, { ad: "zemin", kare: 8, tepe: 0.45 }); // F12-8a: 0.85 → 0.45
  const f = yaraticiFilm("retro"), H = bmpHarita(f), K = S.sahneKareleri(f, 30);
  // 1) özel sahne pikselleri host bitmap'iyle birebir: zemin + tam kare drawImage, ardından paket/arka plan/üst çizimi yok
  for (const i of [0, 3]) {
    const t = i === 0 ? 0 : ortaT(f, i), a = kayitCtx(1080, 1920);
    M.ciz(a, f, t, { w: 1080, h: 1920, ozel: H });
    assert.deepEqual(a.cizilen, [[H["s" + i + "_k" + i], 0, 0, 1080, 1920]], "sahne " + i);
    const j = a.log.findIndex(x => x[0] === "drawImage");
    assert.deepEqual(a.log.slice(j + 1), [["restore"]], "drawImage sonrası çizim yok (sahne " + i + ")");
    assert.ok(!a.log.slice(0, j).some(x => x[0] === "fillText" || x[0] === "createLinearGradient" || x[0] === "createRadialGradient"), "drawImage öncesi yalnız zemin");
    // aynı film başka tarzla: çizim birebir (tarz paketi bitmap'e dokunmaz)
    const b = kayitCtx(1080, 1920);
    M.ciz(b, { ...kopya(f), tarz: "kinetik" }, t, { w: 1080, h: 1920, ozel: H });
    assert.deepEqual(b.log, a.log, "tarz bağımsız (sahne " + i + ")");
  }
  // 2) F11d adım 6: yaratıcı kipte yedek sahne SADE: paket/üst katman/gradyan yok, metin var; tarz bağımsız; standart retro sahneden farklı
  const H1 = { ...H }; delete H1.s3_k3;
  const t3 = ortaT(f, 3), y = kayitCtx(1080, 1920);
  M.ciz(y, f, t3, { w: 1080, h: 1920, ozel: H1 });
  assert.equal(y.cizilen.length, 0);
  assert.ok(y.log.some(x => x[0] === "fillText"), "sade yedekte metin çizildi");
  assert.ok(!y.log.some(x => x[0] === "createLinearGradient" || x[0] === "createRadialGradient"), "sade yedekte gradyan/paket yok");
  assert.equal(y.derinlik, 0);
  const std = kopya(sablonFilm("rakamla-anlat", "tr", 30, { tarz: "retro" })); delete std.sahneler[3].hareket;
  const z = kayitCtx(1080, 1920);
  M.ciz(z, std, t3, { w: 1080, h: 1920 });
  assert.notDeepEqual(y.log, z.log, "sade yedek şablon sahnesi değil");
  const kin = kayitCtx(1080, 1920);
  M.ciz(kin, { ...kopya(f), tarz: "kinetik" }, t3, { w: 1080, h: 1920, ozel: H1 });
  assert.deepEqual(kin.log, y.log, "sade yedek tarz paketinden bağımsız");
  // 3) özel→özel geçiş GECIS_NOTR (F11d-4 zemin üzerinden): sahnenin geçiş türü ne olursa olsun 8 kare (cut hariç); hiçbir karede
  //    iki sahne birlikte çizilmez, üstte kabuğun y.palet.bg rengiyle (paletCoz zemini) icDis örtüsü: uçlarda ~0, tepede ≤ 0.45 (F12-8a)
  const N = M.GECIS_NOTR.kare, zemin = P.paletCoz(f).zemin;
  assert.equal(N, 8);
  const ortuCtx = () => {
    const x = kayitCtx(1080, 1920), fr = x.fillRect;
    x.fillRect = (...q) => { x.log.push(["dolgu", x.fillStyle, x.globalAlpha]); fr(...q); };
    return x;
  };
  /* geçiş karesi → { ad: çizilen bitmap'ler, ortu: drawImage/sahne sonrası son dolgunun saydamlığı } */
  const gecisKaresi = (film, H, k) => {
    const x = ortuCtx();
    M.ciz(x, film, k / 30, { w: 1080, h: 1920, ozel: H });
    assert.equal(x.derinlik, 0);
    const son = x.log[x.log.length - 1 - [...x.log].reverse().findIndex(e => e[0] === "dolgu")];
    return { x, ad: x.cizilen.map(c => c[0].ad), son };
  };
  katmanli(uretilen => {
    for (const g of ["flood", "push", "iris", "flash"]) {
      const fg = yaraticiFilm("retro", g), Hg = bmpHarita(fg), zg = P.paletCoz(fg).zemin, alfa = [];
      for (let gk = 0; gk < N; gk++) {
        const p = (gk + 1) / (N + 1), r = gecisKaresi(fg, Hg, K[2].bas + gk);
        assert.deepEqual(r.ad, p < 0.5 ? ["b1"] : ["b2"], g + " kare " + gk + ": yalnız tek sahne (p < 0.5 önceki, p ≥ 0.5 gelen)");
        const j = r.x.log.findIndex(e => e[0] === "drawImage");
        assert.ok(r.x.log.indexOf(r.son) > j, g + " kare " + gk + ": örtü sahnenin üstünde");
        assert.equal(r.son[1], zg, g + ": örtü rengi kabuk zemini (y.palet.bg)");
        assert.ok(r.son[2] > 0 && r.son[2] <= 0.45 + 1e-9, g + " kare " + gk + ": örtü ≤ 0.45 (" + r.son[2] + ")");
        alfa.push(r.son[2]);
      }
      assert.ok(alfa[0] < 0.05 && alfa[N - 1] < 0.05, g + ": ilk/son karede örtü ~0 " + alfa);
      assert.ok(Math.max(...alfa) >= 0.4, g + ": ortada örtü tepeye yakın " + alfa);
      for (let gk = 1; gk < N / 2; gk++) assert.ok(alfa[gk] > alfa[gk - 1] && alfa[N - 1 - gk] > alfa[N - gk], g + ": örtü önce artar, sonra azalır");
      assert.equal(uretilen.length, 0, g + ": geçiş katmanı (KATMAN[2]) kullanılmaz");
      assert.deepEqual(M.ozelKareler(fg, (K[2].bas + 1) / 30, 30).map(o => o.id).sort(), ["s1_k1", "s2_k2"], "ozelKareler üst küme");
      const son = ortuCtx();
      M.ciz(son, fg, (K[2].bas + N) / 30, { w: 1080, h: 1920, ozel: Hg });
      assert.deepEqual(son.cizilen.map(c => c[0].ad), ["b2"], g + ": N. karede geçiş biter");
      const sj = son.log.findIndex(e => e[0] === "drawImage");
      assert.ok(!son.log.slice(sj).some(e => e[0] === "dolgu"), g + ": geçiş bitince örtü yok");
      assert.equal(son.derinlik, 0);
    }
    assert.ok(zemin && P.paletCoz(f).zemin === zemin);
    const fc = yaraticiFilm("retro", "cut"), c = kayitCtx(1080, 1920);
    M.ciz(c, fc, (K[2].bas + 1) / 30, { w: 1080, h: 1920, ozel: bmpHarita(fc) });
    assert.deepEqual(c.cizilen.map(x => x[0].ad), ["b2"], "cut: geçiş yok");
    // özel↔yedek geçişi: p < 0.5'te yalnız özel sahne (yedeğin metni yok), p ≥ 0.5'te yalnız sade yedek (bitmap yok); örtü ikisinde de üstte
    const fy = yaraticiFilm("retro", "push"), Hy = bmpHarita(fy); delete Hy.s2_k2;
    const d0 = gecisKaresi(fy, Hy, K[2].bas + 2), d1 = gecisKaresi(fy, Hy, K[2].bas + 5);
    assert.deepEqual(d0.ad, ["b1"]);
    assert.ok(!d0.x.log.some(e => e[0] === "fillText" && e[1] !== "Temsili veri"), "önceki özel sahne görünürken yedeğin metni çizilmez (yalnız rozet)");
    assert.deepEqual(d1.ad, []);
    assert.ok(d1.x.log.some(e => e[0] === "fillText"), "gelen sade yedek metniyle");
    assert.ok(d1.x.log.indexOf(d1.son) > d1.x.log.findLastIndex(e => e[0] === "fillText" && e[1] !== "Temsili veri"), "örtü yedek sahnenin üstünde (rozet ciz'de en üstte, eskisi gibi)");
    // iki sahne de yedekte: geçiş karesinde yalnız bir sahnenin metni (önceki/gelen sahnenin satırları birlikte çizilmez)
    const H0 = {}, metin = k => { const x = ortuCtx(); M.ciz(x, fy, k / 30, { w: 1080, h: 1920, ozel: H0 }); return new Set(x.log.filter(e => e[0] === "fillText").map(e => e[1])); };
    const once = metin(K[2].bas - 1), sonra = metin(K[2].bas + N), ortak = new Set([...once].filter(m => sonra.has(m)));
    for (let gk = 0; gk < N; gk++) {
      const m = [...metin(K[2].bas + gk)].filter(x => !ortak.has(x));
      const kaynak = (gk + 1) / (N + 1) < 0.5 ? once : sonra, oteki = kaynak === once ? sonra : once;
      assert.ok(m.length > 0 && m.every(x => kaynak.has(x) && !oteki.has(x)), "yedek→yedek kare " + gk + ": tek sahnenin metni " + m);
    }
    assert.equal(uretilen.length, 0);
  });
  // 3b) önizleme (ozelHarita yok, api.ozelKaynak): p < 0.5'te gelen özel sahne de istenir (önden ısınma) ama çizilmez;
  //     p ≥ 0.5'te yalnız gelen sahne istenir ve çizilir. İstenen kimlikler ozelKareler üst kümesiyle birebir.
  {
    const fp = yaraticiFilm("retro", "push"), Hp = bmpHarita(fp), ist = [];
    try {
      M.ozelKaynak = id => { ist.push(id); return Object.hasOwn(Hp, id) ? Hp[id] : null; };
      for (let gk = 0; gk < N; gk++) {
        const k = K[2].bas + gk, once = (gk + 1) / (N + 1) < 0.5, x = kayitCtx(1080, 1920);
        ist.length = 0;
        M.ciz(x, fp, k / 30, { w: 1080, h: 1920 });
        assert.deepEqual(x.cizilen.map(c => c[0].ad), once ? ["b1"] : ["b2"], "önizleme kare " + gk + ": yalnız tek sahne çizilir");
        assert.deepEqual([...new Set(ist)].sort(), once ? ["s1_k1", "s2_k2"] : ["s2_k2"], "önizleme kare " + gk + ": istenen kareler");
        if (once) assert.deepEqual([...new Set(ist)].sort(), M.ozelKareler(fp, k / 30, 30).map(o => o.id).sort(), "ozelKareler ile birebir");
        assert.equal(x.derinlik, 0);
      }
    } finally { M.ozelKaynak = null; }
  }
  // 4) standart kip: özel sahne yok → ozelKareler boş, geçişler eski GECIS_KARE süresinde, tarz paketi uygulanır
  const st = sablonFilm("rakamla-anlat", "tr", 30, { tarz: "retro" });
  for (let k = 0; k < K[K.length - 1].bas + K[K.length - 1].kare; k += 9) assert.deepEqual(M.ozelKareler(st, k / 30, 30), []);
  const sr = kayitCtx(1080, 1920), sk = kayitCtx(1080, 1920);
  M.ciz(sr, st, t3, { w: 1080, h: 1920 }); M.ciz(sk, { ...kopya(st), tarz: "kinetik" }, t3, { w: 1080, h: 1920 });
  assert.notDeepEqual(sr.log, sk.log, "standartta paket uygulanır");
  assert.equal(M.GECIS_KARE.flood, 11);
  for (const [w, h] of Object.values(OLCU)) { hepsiniCiz(f, w, h, { adim: 13 }); hepsiniCiz(yaraticiFilm("retro", "flood"), w, h, { adim: 13 }); }
});

test("F11c ozel kapanis yedeği ve logo", () => {
  paketYukle();
  const D = req("../../sites/app.socialmediacorner.co/assets/aivideo-disa.js");
  const f = yaraticiFilm("retro"), son = f.sahneler.length - 1, H = bmpHarita(f);
  assert.equal(f.sahneler[son].ozel.yedek_tur, "kapanis");
  // sema yedek_tur "kapanis"ı korur
  assert.equal(S.sahneTemizle({ satirlar: ["Bize yazın"], bolum: "resolve", tur: "ozel", ozel: { teknik: "abc", yedek_tur: "kapanis" } }, {}).ozel.yedek_tur, "kapanis");
  // F11d adım 6: bitmap yoksa yaratıcı kapanış SADE kapanış düzeniyle çizilir (paketsiz, tarz bağımsız, şablon kapanışından farklı)
  const Hk = { ...H }; delete Hk[S.ozelId(f.sahneler[son], son)];
  const std = kopya(sablonFilm("rakamla-anlat", "tr", 30, { tarz: "retro" }));
  const K = S.sahneKareleri(f, 30), toplam = K[son].bas + K[son].kare;
  for (const k of [K[son].bas + 12, K[son].bas + Math.floor(K[son].kare / 2), toplam - 1]) {
    const a = kayitCtx(1080, 1920), b = kayitCtx(1080, 1920), c = kayitCtx(1080, 1920);
    M.ciz(a, f, k / 30, { w: 1080, h: 1920, ozel: Hk });
    M.ciz(b, std, k / 30, { w: 1080, h: 1920 });
    M.ciz(c, { ...kopya(f), tarz: "kinetik" }, k / 30, { w: 1080, h: 1920, ozel: Hk });
    assert.equal(a.cizilen.length, 0);
    assert.notDeepEqual(a.log, b.log, "kapanış yedeği şablon değil, kare " + k);
    assert.deepEqual(a.log, c.log, "kapanış yedeği tarz bağımsız, kare " + k);
    assert.ok(a.log.some(x => x[0] === "fillText"), "kapanış metni çizildi");
    assert.ok(!a.log.some(x => x[0] === "createLinearGradient" || x[0] === "createRadialGradient"), "kapanış yedeğinde paket yok");
    assert.equal(a.derinlik, 0);
  }
  // logo üst katmanı her karede (özel bitmap, yedek, geçiş, kapanış): kareCiz'in son drawImage'ı logo
  const eski = globalThis.SmcAvMotor;
  try {
    globalThis.SmcAvMotor = M;
    const logo = { width: 400, height: 100, ad: "logo" };
    katmanli(() => {
      for (const [harita, ad] of [[H, "bitmap"], [Hk, "kapanış yedeği"], [{}, "tümü yedek"]]) {
        for (let k = 0; k < toplam; k += 4) {
          const ctx = kayitCtx(1080, 1920);
          D.kareCiz(ctx, f, k / 30, { w: 1080, h: 1920, logo, ozel: harita });
          const sonCizim = ctx.cizilen[ctx.cizilen.length - 1];
          assert.ok(sonCizim && sonCizim[0] === logo, ad + ": logo son katman, kare " + k);
          assert.equal(ctx.derinlik, 0);
        }
      }
    });
  } finally { if (eski === undefined) delete globalThis.SmcAvMotor; else globalThis.SmcAvMotor = eski; }
});

/* ---------- F11d [6]: yaratıcı kipte yedek sahne sade düzen; karışık (standart Geliştir) film şablon yedeğinde kalır ---------- */
test("F11d motor: sade yedek, yaraticiKip ve ustBosluk", () => {
  paketYukle();
  // editoryal paketi kayda alınır (ustYuk 6.5, kendi zemin/üst çizimi): sade düzen bundan etkilenmemeli (dosyanın son testi)
  req("../../sites/app.socialmediacorner.co/assets/aivideo-paket/kayit.js").kaydet(req("../../sites/app.socialmediacorner.co/assets/aivideo-paket/editoryal.js"));
  // yaraticiKip: ilk ya da son sahne özel → yaratıcı kip; karışık ve standart film değil
  const f = yaraticiFilm("retro"), son = f.sahneler.length - 1;
  assert.equal(M.yaraticiKip(f), true);
  const ilk = kopya(sablonFilm("rakamla-anlat", "tr", 30)); ilk.sahneler[0] = { ...ilk.sahneler[0], tur: "ozel", ozel: { teknik: "abc", yedek_tur: "kinetic", kod_id: "k0" } };
  assert.equal(M.yaraticiKip(ilk), true, "yalnız ilk sahne özel");
  assert.equal(M.yaraticiKip(ozelFilm()), false, "karışık film (yalnız ara sahne özel)");
  assert.equal(M.yaraticiKip(sablonFilm("rakamla-anlat", "tr", 30)), false);
  assert.equal(M.yaraticiKip(null), false); assert.equal(M.yaraticiKip({}), false);
  // ustBosluk: yaratıcıda tarz paketinin ustYuk'u sayılmaz; standartta eski değer
  const ed = yaraticiFilm("editoryal"), std = sablonFilm("rakamla-anlat", "tr", 30, { tarz: "editoryal" });
  assert.equal(M.ustBosluk(std, false), 6.5, "standart editoryal ustYuk");
  assert.equal(M.ustBosluk(ed, false), M.ustBosluk(yaraticiFilm("kinetik"), false), "yaratıcıda tarz bağımsız");
  assert.ok(M.ustBosluk(ed, false) < 6.5);
  // tüm bitmapler yok: her sahne sade, metinli; kare kare tarz bağımsız; grafik/kart/diyagram çizimi yok
  const K = S.sahneKareleri(f, 30);
  for (let i = 0; i <= son; i++) {
    const t = ortaT(f, i), a = kayitCtx(1080, 1920), b = kayitCtx(1080, 1920);
    M.ciz(a, f, t, { w: 1080, h: 1920, ozel: {} });
    M.ciz(b, { ...kopya(f), tarz: "editoryal" }, t, { w: 1080, h: 1920, ozel: {} });
    assert.deepEqual(a.log, b.log, "sade tarz bağımsız, sahne " + i);
    assert.ok(a.log.some(x => x[0] === "fillText"), "sade sahnede metin, sahne " + i);
    assert.ok(!a.log.some(x => x[0] === "arc" || x[0] === "createLinearGradient"), "sade sahnede grafik/gradyan yok, sahne " + i);
    assert.equal(a.derinlik, 0);
  }
  // satırsız veri sahnesi: grafik noktaları düz metin olur (etiket + değer + birim)
  const vi = f.sahneler.findIndex(s => s.ozel.yedek_tur === "data" && !s.satirlar.length && s.grafik);
  assert.ok(vi > 0, "örnek filmde satırsız veri sahnesi var");
  const v = kayitCtx(1080, 1920), g = f.sahneler[vi].grafik;
  M.ciz(v, f, ortaT(f, vi), { w: 1080, h: 1920, ozel: {} });
  const yazi = v.log.filter(x => x[0] === "fillText").map(x => x[1]).join(" ");
  assert.ok(yazi.includes(g.noktalar[0].e) && yazi.includes(String(g.noktalar[0].d)), "grafik noktası metinde: " + yazi);
  // sayaç efekti sade düzende uygulanmaz: girişin ortasında da metin son hâlinde
  const fs = kopya(f); fs.sahneler[0] = { ...fs.sahneler[0], efekt: "sayac", satirlar: ["%48 büyüme"] };
  const e = kayitCtx(1080, 1920);
  M.ciz(e, fs, 3 / 30, { w: 1080, h: 1920, ozel: {} });
  assert.ok(e.log.some(x => x[0] === "fillText" && x[1] === "%48 büyüme"), "sayaç yok, metin birebir");
  // kapanış sade düzeni kapanis türünde (ilk satır daha büyük), ara sahne kinetic
  const kap = kayitCtx(1080, 1920), ara = kayitCtx(1080, 1920);
  const fk = kopya(f); fk.sahneler[0].satirlar = ["Yaz"]; fk.sahneler[son].satirlar = ["Yaz"];
  M.ciz(kap, fk, (K[son].bas + K[son].kare - 1) / 30, { w: 1080, h: 1920, ozel: {} });
  M.ciz(ara, fk, (K[0].kare - 1) / 30, { w: 1080, h: 1920, ozel: {} });
  const boy = l => l.find(x => x[0] === "fillText")[6];
  assert.notEqual(boy(kap.log), boy(ara.log), "kapanış ilk satırı ayrı boyda");
  // bitmap varsa özel yol değişmez (sade yalnız yedekte)
  const H = bmpHarita(f), o = kayitCtx(1080, 1920);
  M.ciz(o, f, ortaT(f, 2), { w: 1080, h: 1920, ozel: H });
  assert.deepEqual(o.cizilen, [[H["s2_k2"], 0, 0, 1080, 1920]]);
  // karışık film: bitmap yoksa eski şablon yedeği (standart sahneyle birebir)
  const dz = kopya(sablonFilm("rakamla-anlat", "tr", 30)); delete dz.sahneler[1].hareket;
  const fm = ozelFilm({ teknik: "par", yedek_tur: dz.sahneler[1].tur, kod_id: "k9" }), z = kayitCtx(1080, 1920), d = kayitCtx(1080, 1920);
  M.ciz(z, fm, ortaT(fm, 1), { w: 1080, h: 1920, ozel: {} });
  M.ciz(d, dz, ortaT(fm, 1), { w: 1080, h: 1920 });
  assert.deepEqual(z.log, d.log, "karışık filmde şablon yedeği");
  for (const [w, h] of Object.values(OLCU)) hepsiniCiz(f, w, h, { adim: 7 });
});
