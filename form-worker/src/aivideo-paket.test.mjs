// node --test src/aivideo-paket.test.mjs — F9D2 hareket paketleri (sites/app.socialmediacorner.co/assets/aivideo-paket/*.js):
// kayıt + motor kancaları; her paket × oran × geçiş/kamera/efekt/mod hatasız çizilir (zengin ctx: letterSpacing/filter/gölge/desen
// ve yedek yolu için yalın ctx), aynı tohum = aynı çağrı dizisi, paketler birbirinden farklı çizer; F9S: eski üç tarz (kinetik/veri/
// kurumsal) da paket — kayıtsız yedek daldan farklı, yedek dal hatasız; kart/grafik/adım/geçiş/palet/ustYuk kancaları, uzun satır
// sarma; yazılar güvenli alanda, ≥3 yerleşim varyantı, tercihler sistem istemindeki kartla aynı, kancalar saf.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok } from "./test-sure.mjs";
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const S = req(KOK + "aivideo-sema.js");
const M = req(KOK + "aivideo-motor.js");
const K = req(KOK + "aivideo-paket/kayit.js");
const ADLAR = ["neon", "editoryal", "brutal", "sinematik", "minimal", "pop", "retro", "organik", "kinetik", "veri", "kurumsal"];
const PK = Object.fromEntries(ADLAR.map(ad => [ad, req(KOK + "aivideo-paket/" + ad + ".js")]));
const ISTEM = readFileSync(new URL("./aivideo-istem.js", import.meta.url), "utf8");
const kopya = x => structuredClone(x);

/* OffscreenCanvas taklidi: desen döşemesi üretimi (gren/tarama) Node'da da koşsun. */
globalThis.OffscreenCanvas = class {
  constructor(w, h) { this.width = w; this.height = h; }
  getContext() {
    return {
      fillStyle: "#000", fillRect(...a) { for (const x of a) if (!Number.isFinite(x)) throw new Error("döşeme fillRect"); },
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData(im) { if (!im || !im.data) throw new Error("putImageData"); },
    };
  }
};

/* Kayıt tutan sahte ctx (aivideo-motor.test.mjs kalıbı) + zengin kipte letterSpacing/filter/shadow/createPattern. */
function sahteCtx(w, h, { kayit = true, zengin = true } = {}) {
  const log = [];
  let derin = 0;
  const durum = { globalAlpha: 1, font: "", fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, textAlign: "left", textBaseline: "alphabetic" };
  if (zengin) Object.assign(durum, { letterSpacing: "0px", filter: "none", shadowBlur: 0, shadowColor: "rgba(0,0,0,0)" });
  const yigin = [];
  let m = [1, 0, 0, 1, 0, 0];
  const carp = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const sayiDenetle = (ad, a) => { for (const x of a) if (typeof x === "number" && !Number.isFinite(x)) throw new Error(`${ad}: sonlu olmayan argüman ${JSON.stringify(a)}`); };
  const gradyan = () => ({ addColorStop(o, c) { if (!(o >= 0 && o <= 1)) throw new Error("addColorStop ofset"); if (typeof c !== "string" || /NaN|undefined/.test(c)) throw new Error("renk " + c); } });
  const ctx = {
    canvas: { width: w, height: h },
    save() { derin++; yigin.push({ ...durum, m }); if (kayit) log.push(["save"]); },
    restore() { if (!derin) throw new Error("restore fazla"); derin--; const y = yigin.pop(); m = y.m; delete y.m; Object.assign(durum, y); if (kayit) log.push(["restore"]); },
    measureText(s) { if (typeof s !== "string") throw new Error("measureText metin değil"); return { width: s.length * 55 }; },
    fillText(s, x, y) {
      sayiDenetle("fillText", [x, y]);
      if (typeof s !== "string" || /undefined|NaN|null|\[object/.test(s)) throw new Error("fillText bozuk metin: " + s);
      if (!/^\d/.test(durum.font) || !durum.font.includes("Manrope")) throw new Error("font yok: " + durum.font);
      if (kayit) log.push(["fillText", s, x, y, durum.globalAlpha, durum.fillStyle, durum.font, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], Math.abs(m[3]), durum.letterSpacing || "", durum.filter || "", durum.shadowBlur || 0]);
    },
    createLinearGradient(...a) { sayiDenetle("createLinearGradient", a); return gradyan(); },
    createRadialGradient(...a) { sayiDenetle("createRadialGradient", a); if (a[2] < 0 || a[5] < 0) throw new Error("radyal yarıçap negatif"); return gradyan(); },
    get derinlik() { return derin; },
    log,
  };
  if (zengin) ctx.createPattern = (cv, r) => { if (!cv || r !== "repeat") throw new Error("createPattern"); return { desen: cv.width }; };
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
        if (k === "shadowBlur" && !(v >= 0 && Number.isFinite(v))) throw new Error("shadowBlur: " + v);
        if (k === "letterSpacing" && !/^-?\d+(\.\d+)?px$/.test(v)) throw new Error("letterSpacing: " + v);
        if (k === "filter" && !/^(none|blur\(\d+(\.\d+)?px\))$/.test(v)) throw new Error("filter: " + v);
        if ((k === "fillStyle" || k === "strokeStyle" || k === "shadowColor") && typeof v === "string" && /NaN|undefined/.test(v)) throw new Error(k + ": " + v);
        durum[k] = v;
      },
    });
  }
  return ctx;
}

const OLCU = { "9:16": [1080, 1920], "4:5": [1080, 1350], "1:1": [1080, 1080], "16:9": [1920, 1080] };
function hepsiniCiz(film, w, h, opt = {}) {
  const Kr = S.sahneKareleri(film, 30), toplam = Kr.at(-1).bas + Kr.at(-1).kare;
  const kareler = new Set([0, toplam - 1]);
  for (const k of Kr) for (let d = -1; d <= 12; d++) kareler.add(Math.min(toplam - 1, Math.max(0, k.bas + d)));
  for (let f = 0; f < toplam; f += opt.adim || 7) kareler.add(f);
  const ctx = sahteCtx(w, h, { kayit: false, zengin: opt.zengin !== false });
  for (const f of kareler) {
    const r = M.ciz(ctx, film, f / 30, { w, h, onizleme: true, kulp: "@smc" });
    assert.equal(ctx.derinlik, 0, "save/restore dengesiz");
    assert.equal(r.kare, f);
  }
  return kareler.size;
}
const sablonFilm = (id, dil = "tr", sure = 30, opt = {}) => { const r = S.sablonUret(id, {}, { dil, sure, ...opt }); assert.ok(r.ok, id); return r.film; };
function ornekSahneler() {
  const o = {};
  for (const sb of S.SABLONLAR) for (const s of sablonFilm(sb.id, "tr", 60).sahneler) if (!o[s.tur]) o[s.tur] = s;
  return o;
}
function karmaFilm(degis, tarz, dil = "tr", baslik = "Karma") {
  const o = ornekSahneler();
  const sahneler = [o.kinetic, o.data, o.diagram, o.grid, o.kinetic, o.kapanis].map(kopya);
  sahneler.forEach((s, i) => degis(s, i));
  return { v: 1, baslik, dil, bpm: 120, palet: "smc-amber", tarz, muzik: { ruh: "kurumsal" }, sahneler, aciklama: "", etiketler: [] };
}
/* Bir filmin seçili karelerindeki tüm çağrı dizisi (belirlenim/farklılık karşılaştırması için). */
function izle(film, w = 1080, h = 1920, zengin = true) {
  const Kr = S.sahneKareleri(film, 30), toplam = Kr.at(-1).bas + Kr.at(-1).kare;
  const out = [];
  for (let f = 0; f < toplam; f += 5) {
    const ctx = sahteCtx(w, h, { zengin });
    M.ciz(ctx, film, f / 30, { w, h, kulp: "@smc" });
    out.push(JSON.stringify(ctx.log));
  }
  return out;
}

/* Eski üç tarzın kayıtsız (motor yedek dalı) çıktısı paketler kayıt edilmeden ÖNCE alınır; F9S'te üçü de paket, kayıttan sonra farklı çizmeli. */
const ESKI = ["kinetik", "veri", "kurumsal"];
const eskiOnce = {};
for (const tarz of ESKI) for (const sb of S.SABLONLAR.slice(0, 3)) eskiOnce[tarz + sb.id] = izle(sablonFilm(sb.id, "tr", 30, { tarz }));
const kayitsizNeon = izle(sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "neon" }));
for (const ad of ADLAR) K.kaydet(PK[ad]);

test("kayıt: on bir paket kayıtlı, adları sema TARZ'da, dondurulmuş; geçersiz kayıt yok sayılır", () => {
  for (const ad of ADLAR) {
    assert.equal(K.al(ad), PK[ad]);
    assert.ok(S.TARZ.includes(ad), ad);
    assert.ok(Object.isFrozen(K.al(ad)));
    assert.equal(PK[ad].ad, ad);
    assert.equal(PK[ad].surum, 1);
  }
  assert.equal(K.al("yok"), null);
  assert.equal(K.al(undefined), null);
  K.kaydet({}); K.kaydet(null); K.kaydet({ ad: 5 });
  assert.deepEqual(K.adlar().sort(), [...ADLAR].sort());
});

test("paket alanları: yumuşatma 0→0, 1→1, monoton; giriş süresi, tipografi (Manrope 500–800), ≥3 yerleşim varyantı", () => {
  for (const ad of ADLAR) {
    const p = PK[ad];
    assert.ok(Math.abs(p.yumusat(0)) < 1e-9 && p.yumusat(1) === 1, ad);
    let onceki = -1;
    for (let k = 0; k <= 100; k++) { const v = p.yumusat(k / 100); assert.ok(v >= onceki - 1e-12 && v >= 0 && v <= 1, ad + " " + k); onceki = v; }
    assert.ok(p.girisSure > 0 && p.girisSure <= 1.2, ad);
    assert.ok(p.tipo.agirlik >= 500 && p.tipo.agirlik <= 800 && p.tipo.ilkAgirlik >= 500 && p.tipo.ilkAgirlik <= 800, ad);
    assert.ok(["sol", "orta", "sag"].includes(p.tipo.hiza), ad);
    const varyant = new Set();
    for (let s = 0; s < 200; s++) {
      const y = p.yerlesim(s * 2654435761 >>> 0);
      assert.deepEqual(p.yerlesim(s * 2654435761 >>> 0), y, "yerleşim belirlenimli");
      assert.ok(["sol", "orta", "sag"].includes(y.hiza) && y.olcek > 0.5 && y.olcek <= 1.4, ad);
      const k = y.kutu;
      assert.ok(k.x >= 0 && k.y >= 0 && k.w > 0.3 && k.h > 0.2 && k.x + k.w <= 1 + 1e-9 && k.y + k.h <= 1 + 1e-9, ad + " kutu G içinde " + y.ad);
      varyant.add(y.ad);
    }
    assert.ok(varyant.size >= 3, ad + " varyant " + [...varyant]);
  }
  /* paketlerin yumuşatma aileleri birbirinden ayrı */
  const imza = ADLAR.map(ad => [0.1, 0.3, 0.6].map(p => PK[ad].yumusat(p).toFixed(3)).join());
  assert.equal(new Set(imza).size, ADLAR.length);
});

test("tercihler sistem istemindeki tarz kartıyla birebir (gecis/kamera/efekt/mod) ve sema enum'larında", () => {
  for (const ad of ADLAR) {
    const satir = ISTEM.split("\n").find(l => l.startsWith("- " + ad + ":"));
    assert.ok(satir, ad + " kartı yok");
    const al = alan => (new RegExp(alan + " ([a-z_, ]+?)\\s*[;.(]").exec(satir)[1]).split(",").map(x => x.trim());
    const t = PK[ad].tercih;
    assert.deepEqual([...t.gecis], al("gecis"), ad);
    assert.deepEqual([...t.kamera], al("kamera"), ad);
    assert.deepEqual([...t.efekt], al("efekt"), ad);
    assert.deepEqual([...t.mod], al("mod"), ad);
    for (const g of t.gecis) assert.ok(S.GECIS.includes(g));
    for (const k of t.kamera) assert.ok(S.KAMERA.includes(k));
    for (const e of t.efekt) assert.ok(S.EFEKT.includes(e));
    for (const m of t.mod) assert.ok(S.MOD.includes(m));
  }
});

test("paket × oran × geçiş/kamera/efekt/mod/grafik istisnasız (zengin ctx)", () => {
  let n = 0;
  for (const tarz of ADLAR) for (const [w, h] of Object.values(OLCU)) {
    for (const g of S.GECIS) n += hepsiniCiz(karmaFilm(s => { s.gecis = g; }, tarz), w, h, { adim: 17 });
    for (const k of S.KAMERA) n += hepsiniCiz(karmaFilm(s => { s.kamera = k; }, tarz), w, h, { adim: 17 });
    for (const e of S.EFEKT) n += hepsiniCiz(karmaFilm(s => { s.efekt = e; }, tarz, "en"), w, h, { adim: 17 });
    for (const m of S.MOD) n += hepsiniCiz(karmaFilm(s => { s.mod = m; }, tarz), w, h, { adim: 17 });
    for (const tip of S.GRAFIK) n += hepsiniCiz(karmaFilm(s => { if (s.grafik) s.grafik.tip = tip; }, tarz), w, h, { adim: 29 });
  }
  assert.ok(n > 3000, "çizilen kare " + n);
});

test("yedek yol: letterSpacing/filter/gölge/desen olmayan ctx'te de hatasız (her paket, her şablon, tr/en, uç ölçüler)", () => {
  for (const tarz of ADLAR) {
    for (const sb of S.SABLONLAR) for (const dil of S.DIL) hepsiniCiz(sablonFilm(sb.id, dil, 30, { tarz }), 1080, 1920, { adim: 11, zengin: false });
    for (const [w, h] of [[1, 1], [37, 900], [3840, 2160]]) hepsiniCiz(karmaFilm(() => {}, tarz), w, h, { adim: 29 });
    hepsiniCiz(karmaFilm(s => { s.satirlar = s.satirlar.length ? ["W".repeat(48), "İ".repeat(30)] : s.satirlar; }, tarz), 1080, 1920, { adim: 9 });
  }
});

test("belirlenim: aynı film = aynı çağrı dizisi (zengin + yalın ctx); kapak karesi zamandan bağımsız", () => {
  for (const tarz of ADLAR) for (const zengin of [true, false]) {
    const film = sablonFilm(S.SABLONLAR[1].id, "tr", 30, { tarz });
    assert.deepEqual(izle(kopya(film), 1080, 1920, zengin), izle(kopya(film), 1080, 1920, zengin), tarz);
  }
  /* kapak (kare 0) iki kez = aynı; ayrıca sahne-ortası kare de tekrarlanabilir */
  for (const tarz of ADLAR) {
    const film = sablonFilm(S.SABLONLAR[0].id, "en", 30, { tarz });
    const a = sahteCtx(1080, 1920), b = sahteCtx(1080, 1920);
    M.ciz(a, film, 0); M.ciz(b, film, 0);
    assert.deepEqual(a.log, b.log);
  }
});

test("farklılık: on bir paket aynı filmi birbirinden farklı çizer; kayıtsızken neon eski varsayılan dala düşer", () => {
  for (const sb of S.SABLONLAR.slice(0, 3)) {
    const izler = {};
    for (const tarz of ADLAR) izler[tarz] = izle(sablonFilm(sb.id, "tr", 30, { tarz })).join("\n");
    const tum = Object.values(izler);
    assert.equal(new Set(tum).size, tum.length, sb.id + ": tarzlar farklı çizmeli");
  }
  /* kayıt yokken neon çizildi (dosya başında): paketliyle aynı olmamalı */
  assert.notDeepEqual(izle(sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "neon" })), kayitsizNeon);
  /* aynı paket, farklı başlık (tohum) → en az iki farklı yerleşim varyantı görülür */
  for (const ad of ADLAR) {
    const seti = new Set();
    for (let i = 0; i < 12; i++) {
      const film = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: ad });
      film.baslik = "Film " + i;
      const ctx = sahteCtx(1080, 1920);
      M.ciz(ctx, film, 0);
      const px = x => parseFloat(/([\d.]+)px/.exec(x[6])[1]) * x[9];
      const ilk = ctx.log.filter(x => x[0] === "fillText" && x[1].length > 1).sort((a, b) => px(b) - px(a))[0];
      seti.add(Math.round(ilk[7]) + "|" + Math.round(ilk[8]));
    }
    assert.ok(seti.size >= 2, ad + " yerleşim konumları " + [...seti]);
  }
});

test("F9S: eski üç tarz artık paket — kayıtsız yedek daldan farklı çizer; yedek dal (kayıtsız tarz) hatasız kalır", () => {
  for (const tarz of ESKI) for (const sb of S.SABLONLAR.slice(0, 3)) {
    assert.ok(eskiOnce[tarz + sb.id].length > 0);
    assert.notDeepEqual(izle(sablonFilm(sb.id, "tr", 30, { tarz })), eskiOnce[tarz + sb.id], tarz + " " + sb.id);
  }
  /* kayıt hiç yokken (eski HTML önbelleği) motor yedek dallarıyla çizer: dosya başındaki eskiOnce bunu kanıtlar; ayrıca üç kayıtsız tarz birbirinden ayrı */
  const ilk = ESKI.map(t => eskiOnce[t + S.SABLONLAR[0].id].join("\n"));
  assert.equal(new Set(ilk).size, 3);
});

test("güvenli alan: paket yazıları sahne sonunda güvenli alanın içinde (kamera sabit, efekt yok; uzun satır dahil)", () => {
  for (const [oran, [w, h]] of Object.entries(OLCU)) for (const sb of S.SABLONLAR) for (const tarz of ADLAR) for (const dil of S.DIL) for (const zengin of [true, false]) {
    const film = sablonFilm(sb.id, dil, 30, { tarz });
    film.sahneler.forEach((s, i) => { s.kamera = "sabit"; s.efekt = "yok"; if (i === 1 && s.satirlar.length) s.satirlar[0] = "W".repeat(40); });
    const G = M.guvenliAlan(w, h);
    for (const k of S.sahneKareleri(film, 30)) {
      const c = sahteCtx(w, h, { zengin });
      M.ciz(c, film, (k.bas + k.kare - 1) / 30);
      for (const x of c.log.filter(x => x[0] === "fillText")) {
        const px = parseFloat(/([\d.]+)px/.exec(x[6])[1]) * x[9], gx = x[7], gy = x[8];
        assert.ok(gy >= G.y + px * 0.6 - 1 && gy <= G.y + G.h + 1, `${oran} ${sb.id} ${tarz}: "${x[1]}" y=${gy} px=${px} güvenli alan dışı`);
        assert.ok(gx >= G.x - 1 && gx <= G.x + G.w + 1, `${oran} ${sb.id} ${tarz}: "${x[1]}" x=${gx} güvenli alan dışı`);
      }
    }
  }
});

test("saflık: kancalar Math.random / Date.now / performance.now çağırmaz; dosyalarda DOM/getImageData yok, boyut ≤ 12 KB", () => {
  const asil = { r: Math.random, d: Date.now };
  let cagri = 0;
  Math.random = () => { cagri++; return asil.r(); };
  Date.now = () => { cagri++; return asil.d(); };
  try {
    for (const tarz of ADLAR) hepsiniCiz(karmaFilm(() => {}, tarz, "tr", "Saf " + tarz), 1080, 1920, { adim: 13 });
  } finally { Math.random = asil.r; Date.now = asil.d; }
  assert.equal(cagri, 0);
  for (const ad of ADLAR) {
    const yol = new URL(KOK + "aivideo-paket/" + ad + ".js", import.meta.url);
    const kod = readFileSync(yol, "utf8");
    assert.ok(!/Math\.random|Date\.now|performance\.now|new Date|document\.|window\.|getImageData|localStorage|fetch\(/.test(kod), ad);
    assert.ok(statSync(yol).size <= 12 * 1024, ad + " boyut " + statSync(yol).size);
    assert.match(kod, /kok\.AVPaket\.kaydet\(paket\)/);
  }
});

test("kapakta zamana bağlı katman durgun; sinematik gren/letterbox ve neon tarama deseni desen() ile (kare başına piksel işi yok)", () => {
  for (const ad of ADLAR) {
    const film = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: ad });
    const a = sahteCtx(1080, 1920), b = sahteCtx(1080, 1920);
    M.ciz(a, film, 0); M.ciz(b, film, 0);
    assert.deepEqual(a.log, b.log, ad);
  }
  /* sinematik: ardışık iki karede gren kaydırması değişir (translate), döşeme yeniden üretilmez */
  const film = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "sinematik" });
  let uretim = 0;
  const Asil = globalThis.OffscreenCanvas;
  globalThis.OffscreenCanvas = class extends Asil { constructor(...a) { super(...a); uretim++; } };
  try {
    const c = sahteCtx(1080, 1920);
    for (let f = 40; f < 70; f++) M.ciz(c, film, f / 30);
  } finally { globalThis.OffscreenCanvas = Asil; }
  assert.ok(uretim <= 1, "döşeme üretimi " + uretim);
});

test("performans: paketli 1080×1920 bir kare < 8 ms (sahte ctx, ortalama)", async () => {
  for (const tarz of ADLAR) {
    const film = karmaFilm(s => { s.efekt = "parcacik"; s.kamera = "yaklas"; }, tarz);
    const ctx = sahteCtx(1080, 1920, { kayit: false });
    const Kr = S.sahneKareleri(film, 30), toplam = Kr.at(-1).bas + Kr.at(-1).kare;
    for (let f = 0; f < toplam; f++) M.ciz(ctx, film, f / 30);
    // ana iş parçacığı CPU saati; bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
    const { ms } = await butce(async () => ({ ms: await blok(() => { for (let f = 0; f < toplam; f++) M.ciz(ctx, film, f / 30); }) / toplam }),
      { turlar: 1, kosul: s => s.ms < 8 });
    assert.ok(ms < 8, tarz + " kare " + ms.toFixed(2) + " ms");
  }
});

/* F9D3 — dört yeni paketin imza davranışları (çağrı kaydından). */
function ilkKinetik(tarz, degis) {
  const film = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz });
  const i = film.sahneler.findIndex(s => s.tur === "kinetic");
  assert.ok(i >= 0);
  film.sahneler.forEach(s => { s.kamera = "sabit"; s.efekt = "yok"; });
  if (degis) degis(film.sahneler[i]);
  return { film, k: S.sahneKareleri(film, 30)[i], s: film.sahneler[i] };
}
const yazilar = (film, f) => { const c = sahteCtx(1080, 1920); M.ciz(c, film, f / 30); return c.log.filter(x => x[0] === "fillText").map(x => x[1]); };

test("retro: daktilo — giriş sırasında satırlar önekten büyür, sonunda tam metin; imleç fillRect ile (glif değil)", () => {
  for (const mod of ["chapter", "words"]) {
    const { film, k, s } = ilkKinetik("retro", s => { s.mod = mod; s.satirlar = ["Yeni sezon geldi", "Bugün başlıyoruz"].slice(0, Math.max(1, s.satirlar.length)); });
    const tam = s.satirlar.map(x => x.toLocaleUpperCase("tr"));
    let onceki = -1, onek = false;
    for (let d = 1; d < Math.min(k.kare, 40); d += 2) {
      const ys = yazilar(film, k.bas + d).filter(x => !/^@/.test(x));
      const top = ys.reduce((a, x) => Math.max(a, x.length), 0);
      assert.ok(top >= onceki - 2, mod + " daktilo geri gitmemeli");
      onceki = Math.max(onceki, top);
      if (ys.some(y => tam.some(t => t !== y && t.startsWith(y.replace(/^> /, "")) && y.length > 0))) onek = true;
    }
    assert.ok(onek, mod + ": giriş sırasında yarım satır (önek) görülmeli");
    const son = yazilar(film, k.bas + k.kare - 1).join("|");
    for (const t of tam) assert.ok(son.includes(t), mod + " sonda tam metin: " + t + " / " + son);
    assert.ok(!/[▌█_|]$/.test(son), "imleç glif olarak çizilmemeli");
  }
});

test("pop: harf harf sekme — girişte satır parçalara bölünür, bitince tek fillText; minimal: tek odak satırı, ötekiler soluk", () => {
  const { film, k, s } = ilkKinetik("pop", s => { s.mod = "words"; });
  const ortada = yazilar(film, k.bas + 4), son = yazilar(film, k.bas + k.kare - 1);
  /* sarılan satır (F9S) sonda birden çok tam parça verebilir; girişte görülen yazıların bir kısmı tam parça olmamalı */
  assert.ok(ortada.length > 0 && ortada.some(x => !son.includes(x)), "pop girişte parça parça: " + JSON.stringify(ortada) + " / " + JSON.stringify(son));
  /* minimal: rise kipinde son karede odak satırı tam opak, diğer kinetik satırlar daha soluk */
  const m = ilkKinetik("minimal", s => { s.mod = "rise"; s.satirlar = ["Tek mesaj", "ikinci satır"]; });
  const c = sahteCtx(1080, 1920);
  M.ciz(c, m.film, (m.k.bas + m.k.kare - 1) / 30);
  const ft = c.log.filter(x => x[0] === "fillText" && (x[1] === "Tek mesaj" || x[1] === "ikinci satır"));
  assert.equal(ft.length, 2);
  const a = Object.fromEntries(ft.map(x => [x[1], x[4]]));
  assert.ok(a["Tek mesaj"] > a["ikinci satır"], "minimal odak satırı daha belirgin " + JSON.stringify(a));
  /* minimal efekt kancası: parçacık 7 soluk noktaya iner (motorun 28'i yerine), spot hiç çizilmez */
  const arkSay = efekt => {
    const f = ilkKinetik("minimal", s => { s.efekt = efekt; s.kamera = "sabit"; });
    const x = sahteCtx(1080, 1920);
    M.ciz(x, f.film, (f.k.bas + 10) / 30);
    return x.log.filter(l => l[0] === "arc").length;
  };
  assert.equal(arkSay("parcacik") - arkSay("yok"), 7);
  const sp = ilkKinetik("minimal", s => { s.efekt = "spot"; s.kamera = "sabit"; }), yk = ilkKinetik("minimal", s => { s.efekt = "yok"; s.kamera = "sabit"; });
  const c1 = sahteCtx(1080, 1920), c2 = sahteCtx(1080, 1920);
  M.ciz(c1, sp.film, (sp.k.bas + 10) / 30); M.ciz(c2, yk.film, (yk.k.bas + 10) / 30);
  assert.deepEqual(c1.log, c2.log, "minimal spot çizmez");
});

test("organik: words kipinde kelimeler sırayla belirir (kelime başına fillText, opaklık artan); retro/organik üst katmanı kapakta durgun", () => {
  const { film, k } = ilkKinetik("organik", s => { s.mod = "words"; s.satirlar = ["Doğadan gelen tatlar sofrada"]; });
  const c = sahteCtx(1080, 1920);
  M.ciz(c, film, (k.bas + 6) / 30);
  const kel = c.log.filter(x => x[0] === "fillText" && "Doğadan gelen tatlar sofrada".split(" ").includes(x[1]));
  assert.ok(kel.length >= 1 && kel.length <= 4, "kelime kelime: " + kel.map(x => x[1]));
  for (let i = 1; i < kel.length; i++) assert.ok(kel[i][4] <= kel[i - 1][4] + 1e-9, "sonraki kelime daha az belirgin");
  for (const tarz of ["retro", "organik", "pop", "minimal"]) {
    const f = sablonFilm(S.SABLONLAR[1].id, "en", 30, { tarz });
    const a = sahteCtx(1080, 1920), b = sahteCtx(1080, 1920);
    M.ciz(a, f, 0, { kapak: true }); M.ciz(b, f, 0, { kapak: true });
    assert.deepEqual(a.log, b.log, tarz);
  }
});

/* F9S — gözden geçirme düzeltmeleri: orta sahneler, geçişler, palet, uzun kanca satırı, üst boşluk (logo/rozet). */
test("F9S: her paket kendi kart/grafik/geçiş kimliğiyle gelir; geçiş stilleri motorda tanımlı; adım biçimi geçerli", () => {
  const kartImza = new Set(), grafikImza = new Set(), gecisler = new Set();
  for (const ad of ADLAR) {
    const p = PK[ad];
    assert.ok(p.kart && ["kutu", "kontur", "cizgi", "yok"].includes(p.kart.dolgu) && ["tire", "numara", "nokta", "kare", "imlec", "yok"].includes(p.kart.isaret), ad + " kart");
    assert.ok(p.grafik && ["duz", "tarama", "kontur"].includes(p.grafik.dolgu) && ["ust", "ic"].includes(p.grafik.etiket) && ["cizgi", "izgara"].includes(p.grafik.eksen), ad + " grafik");
    if (p.adim !== undefined) assert.ok(["nokta", "kare", "ince"].includes(p.adim), ad + " adim");
    if (p.gecis !== undefined) { assert.ok(M.GECIS_STILLERI.includes(p.gecis), ad + " gecis " + p.gecis); gecisler.add(p.gecis); }
    if (p.ustYuk !== undefined) assert.ok(p.ustYuk > 0 && p.ustYuk <= 30, ad + " ustYuk");
    kartImza.add(p.kart.dolgu + "/" + p.kart.isaret + "/" + (p.kart.kose ?? "-"));
    grafikImza.add(p.grafik.dolgu + "/" + p.grafik.etiket + "/" + p.grafik.eksen + "/" + (p.grafik.kose ?? "-"));
  }
  assert.ok(kartImza.size >= 9, "kart imzaları " + [...kartImza]);
  assert.ok(grafikImza.size >= 8, "grafik imzaları " + [...grafikImza]);
  assert.ok(gecisler.size >= 9, "geçiş stilleri " + [...gecisler]);
  /* orta sahneler (data/diagram/grid) de paketten pakete farklı çizilir */
  const orta = {};
  for (const ad of ADLAR) {
    const film = karmaFilm(s => { s.kamera = "sabit"; s.efekt = "yok"; }, ad, "tr", "Orta");
    const Kr = S.sahneKareleri(film, 30), parca = [];
    for (const i of [1, 2, 3]) { const c = sahteCtx(1080, 1920); M.ciz(c, film, (Kr[i].bas + Kr[i].kare - 2) / 30); parca.push(JSON.stringify(c.log.filter(x => x[0] !== "fillText"))); }
    orta[ad] = parca.join("|");
  }
  assert.equal(new Set(Object.values(orta)).size, ADLAR.length, "orta sahne şekilleri paketler arasında ayrı");
  /* geçiş anı: aynı film, geçiş ortası kare → paketler farklı (cut hariç kesme) */
  const gecisIz = new Set();
  for (const ad of ADLAR) {
    const film = karmaFilm(s => { s.gecis = "push"; s.kamera = "sabit"; s.efekt = "yok"; }, ad, "tr", "Gecis");
    const Kr = S.sahneKareleri(film, 30), c = sahteCtx(1080, 1920);
    M.ciz(c, film, (Kr[2].bas + 3) / 30);
    gecisIz.add(JSON.stringify(c.log.filter(x => x[0] === "clip" || x[0] === "rect" || x[0] === "fillRect").length) + ad.length);
  }
  assert.ok(gecisIz.size >= 5);
});

test("F9S: uzun kanca satırı sarılır — tek satır birden çok parçaya bölünür, parçalar sözcük sırasını korur, yazı küçülmez", () => {
  const uzun = "Bu kanca cümlesi ekranda tek satıra sığmayacak kadar uzun ve sarılmalı";
  for (const ad of ["minimal", "sinematik", "kurumsal", "neon"]) {
    const { film, k } = ilkKinetik(ad, s => { s.mod = "rise"; s.satirlar = [uzun]; });
    const c = sahteCtx(1080, 1920);
    M.ciz(c, film, (k.bas + k.kare - 1) / 30);
    const kucuk = t => t.toLocaleLowerCase("tr");
    const ft = c.log.filter(x => x[0] === "fillText" && x[1].length > 2 && kucuk(uzun).includes(kucuk(x[1])));
    assert.ok(ft.length >= 2, ad + " sarılmalı: " + ft.map(x => x[1]));
    assert.equal(kucuk([...new Set(ft.map(x => x[1].trim()))].join(" ")), kucuk(uzun), ad + " sözcük sırası (parıltı ikinci çizimi tekilleşir)");
    for (const x of ft) assert.ok(parseFloat(/([\d.]+)px/.exec(x[6])[1]) * x[9] >= 1080 / 100 * 4.5, ad + " yazı okunur boyda");
  }
});

test("F9S: palet kancası — pop tek sahnelerde zemini vurguya çevirir (kontrast onarılmış); geçersiz palet yok sayılır", () => {
  const Palet = req(KOK + "aivideo-palet.js");
  const P0 = { zemin: "#101114", metin: "#f5f5f5", vurgu: "#ffb71b", ikincil: "#24262b", vurguMetin: "#ffb71b", vurguUstu: "#101114", soluk: "#8a8f98" };
  const d = (i, tur) => ({ i, s: { tur }, paletOnar: Palet.paletOnar });
  assert.equal(PK.pop.palet(P0, d(0, "kinetic")), null);
  assert.equal(PK.pop.palet(P0, d(3, "kapanis")), null);
  const q = PK.pop.palet(P0, d(1, "kinetic"));
  assert.ok(q && /^#[0-9a-f]{6}$/i.test(q.zemin) && q.zemin.toLowerCase() !== P0.zemin);
  /* motor: tek sahnede pop farklı palette çizer (zemin dolgusu farklı renk) */
  const film = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "pop" });
  const Kr = S.sahneKareleri(film, 30);
  const zemin = i => { const c = sahteCtx(1080, 1920); M.ciz(c, film, (Kr[i].bas + 8) / 30); return c.log.find(x => x[0] === "fillRect") && JSON.stringify(c.log.slice(0, 6)); };
  assert.notEqual(zemin(0), zemin(1));
  /* geçersiz palet: neon'u geçici olarak bozuk palet kancasıyla kaydet → çizim kancasız neon ile birebir */
  const film2 = sablonFilm(S.SABLONLAR[0].id, "tr", 30, { tarz: "neon" });
  const once = izle(film2);
  try {
    for (const bozuk of [() => ({ zemin: "red" }), () => 5, () => { throw new Error("x"); }, () => ({ ...P0, metin: "#12345" })]) {
      K.kaydet({ ...PK.neon, palet: bozuk });
      assert.deepEqual(izle(film2), once);
    }
  } finally { K.kaydet(PK.neon); }
  assert.equal(K.al("neon"), PK.neon);
});

test("F9S: ustBosluk — paket üst süsü, sağda temsili veri rozeti, uc_adim; dışa aktarma logosu aynı payla iner", () => {
  assert.equal(M.ROZET_YUK, 2.6 * 1.9);
  const f = (tarz, sahneler = []) => ({ tarz, sahneler });
  assert.equal(M.ustBosluk(f("kinetik"), false), 0);
  assert.equal(M.ustBosluk(f("editoryal"), false), 6.5);
  assert.equal(M.ustBosluk(f("kurumsal"), true), 1.7);
  assert.equal(M.ustBosluk(f("yok-boyle-tarz"), false), 0);
  assert.equal(M.ustBosluk(f("kinetik", [{ efekt: "uc_adim" }]), false), 3.9);
  assert.equal(M.ustBosluk(f("kinetik", [{ grafik: { kaynakli: false } }]), true), M.ROZET_YUK + 1);
  assert.equal(M.ustBosluk(f("kinetik", [{ grafik: { kaynakli: false } }]), false), 0);
  assert.equal(M.ustBosluk(f("kinetik", [{ grafik: { kaynakli: true } }]), true), 0);
  assert.equal(M.ustBosluk(null, true), 0);
  globalThis.SmcAvMotor = globalThis.SmcAvMotor || M;
  const D = req(KOK + "aivideo-disa.js");
  const G = M.guvenliAlan(1080, 1920), u = 10.8;
  const duz = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 20, konum: "sol-ust" });
  const inik = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 20, konum: "sol-ust" }, { ustYuk: 6.5 });
  assert.equal(duz.y, G.y);
  assert.ok(Math.abs(inik.y - (G.y + u * 6.5)) < 1e-6);
  const alt = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 20, konum: "sag-alt" }, { ustYuk: 6.5 });
  assert.ok(Math.abs(alt.y + alt.h - (G.y + G.h)) < 1e-6, "alt konum ustYuk'tan etkilenmez");
  const rozet = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 20, konum: "sag-ust" }, { rozet: true });
  assert.ok(Math.abs(rozet.y - (G.y + u * (M.ROZET_YUK + 1))) < 1e-6, "ustYuk yoksa rozet payı (motorun ROZET_YUK'u)");
});
