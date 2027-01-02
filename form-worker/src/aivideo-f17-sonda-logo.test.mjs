// node --test src/aivideo-f17-sonda-logo.test.mjs — F17 Sonda logo kartı: tam opak kart (kapanış metni hayalet kalmaz), logonun düz arka
// planı kaldırılır, kart rengi paletle uyumlu (zemin → metin → logonun kendi arka planı); renk seçeneği 'Arka planı kaldır' (saydam).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/";
const PL = req(KOK + "assets/aivideo-palet.js");
const M = req(KOK + "assets/aivideo-motor.js");
globalThis.SmcAvMotor = globalThis.SmcAvMotor || M;
globalThis.SmcAvPalet = globalThis.SmcAvPalet || PL;
const D = req(KOK + "assets/aivideo-disa.js");
const S = req(KOK + "assets/aivideo-sema.js");
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const JS = oku("assets/aivideo.js");

function film() {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  return JSON.parse(JSON.stringify(r.film));
}
function sahteCtx() {
  const c = [];
  const k = { c, globalAlpha: 1, fillStyle: "" };
  for (const ad of ["save", "restore", "beginPath", "fill", "fillRect", "drawImage", "roundRect", "rect", "clearRect"]) k[ad] = (...a) => c.push([ad, ...a, k.globalAlpha, k.fillStyle]);
  return k;
}
/* w×h RGBA: zemin + ortada mürekkep karesi */
function px(w, h, zemin, icRenk) {
  const p = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, ic = x >= w / 4 && x < (3 * w) / 4 && y >= h / 4 && y < (3 * h) / 4, r = ic ? icRenk : zemin;
    p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2]; p[i + 3] = r[3] == null ? 255 : r[3];
  }
  return p;
}
/* sahte tarayıcı tuvali: drawImage(L) → L.__px okunur; putImageData yazılanı saklar */
function tarayiciKur() {
  const eski = { document: globalThis.document, ImageData: globalThis.ImageData };
  globalThis.ImageData = class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } };
  globalThis.document = {
    createElement() {
      const cv = { width: 0, height: 0, yazilan: null };
      const ctx = {
        kaynak: null,
        clearRect() {}, drawImage(L) { this.kaynak = L; },
        getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(this.kaynak.__px), width: w, height: h }; },
        putImageData(id) { cv.yazilan = id.data; },
      };
      cv.getContext = () => ctx;
      return cv;
    },
  };
  return () => { globalThis.document = eski.document; globalThis.ImageData = eski.ImageData; };
}
const logo = (zemin, ink) => ({ width: 16, height: 16, __px: px(16, 16, zemin, ink) });
/* 12×12 beyaz zeminde koyu halka (harf içi = kapalı beyaz parça) */
function halka() {
  const w = 12, h = 12, p = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 3; y < 9; y++) for (let x = 3; x < 9; x++) if (x === 3 || x === 8 || y === 3 || y === 8) p.set([20, 26, 34, 255], (y * w + x) * 4);
  return p;
}
function bitmapKur() {
  const eski = globalThis.createImageBitmap;
  globalThis.createImageBitmap = async (id) => ({ width: id.width, height: id.height, __px: id.data });
  return () => { globalThis.createImageBitmap = eski; };
}
const paletKoy = (pl) => { const eski = globalThis.SmcAvPalet.paletCoz; globalThis.SmcAvPalet.paletCoz = () => pl; return () => { globalThis.SmcAvPalet.paletCoz = eski; }; };

test("logoAyar F17: renk 'saydam' yazılır, 'ozgun' yazılmaz", () => {
  assert.deepEqual(D.logoAyar({ boyut: 20, konum: "son", renk: "saydam" }), { boyut: 20, konum: "son", renk: "saydam" });
  assert.deepEqual(D.logoAyar({ boyut: 20, konum: "son", renk: "ozgun" }), { boyut: 20, konum: "son" });
});

test("logoTuret 'saydam': özgün yoksa ozgun; 'uyum' / 'saydam' dışı özgün aynen", async () => {
  assert.deepEqual(await D.logoTuret(null, {}, "saydam"), { bmp: null, durum: "ozgun" });
  const oz = { width: 4, height: 4 };
  assert.deepEqual(await D.logoTuret(oz, {}, "kirmizi"), { bmp: oz, durum: "ozgun" });
  const DISA = oku("assets/aivideo-disa.js"), g = DISA.slice(DISA.indexOf("async function logoTuret"), DISA.indexOf("/* F11 — ozelAl"));
  assert.ok(g.includes("const ton = renk === 'uyum' ? logoRenkUyum(px, palet) : null;"), "saydam kipinde boyama yok");
});

test("murekkepRenk: alfa ağırlıklı ortalama; tümü saydam → null", () => {
  assert.equal(D.murekkepRenk(px(4, 4, [0, 0, 0, 0], [16, 32, 48])), "#102030");
  assert.equal(D.murekkepRenk(px(4, 4, [0, 0, 0, 0], [0, 0, 0, 0])), null);
  assert.equal(D.murekkepRenk(null), null);
});

test("sonHazirla: tuval yoksa özgün logo, arka/ink null; L kapatılmaz", () => {
  const L = { width: 40, height: 20, close() { throw new Error("kapatıldı"); } };
  const r = D.sonHazirla(L);
  assert.equal(r.img, L);
  assert.equal(r.arka, null);
  assert.equal(r.ink, null);
  assert.equal(D.sonHazirla(L), r, "önbellek");
});

test("sonHazirla + sonKart: beyaz kutulu koyu logo koyu filmde → arka plan kaldırılır, kart açık metin rengi", () => {
  const geri = tarayiciKur(), pg = paletKoy({ zemin: "#15120e", metin: "#fbf6ee", vurgu: "#ffb71b" });
  try {
    const L = logo([255, 255, 255], [20, 26, 34]);
    const r = D.sonHazirla(L);
    assert.deepEqual(r.arka, { renk: [255, 255, 255] });
    assert.notEqual(r.img, L, "saydamlaştırılmış tuval");
    assert.equal(r.img.yazilan[3], 0, "köşe pikseli saydam");
    assert.equal(r.ink, "#141a22");
    const K = D.sonKart(L, film());
    assert.equal(K.kart, "#fbf6ee", "koyu mürekkep koyu zeminde → açık metin kartı");
    assert.equal(K.img, r.img);
    assert.ok(PL.karsitlik(r.ink, K.kart) >= 3, "logo kartta okunur");
  } finally { pg(); geri(); }
});

test("sonKart: koyu zemin + koyu metin + koyu mürekkep → logonun kendi düz arka planı, arka planı kaldırılmış logo (solarken kutu yok)", () => {
  const geri = tarayiciKur(), pg = paletKoy({ zemin: "#101820", metin: "#151b22", vurgu: "#ffb71b" });
  try {
    const L = logo([250, 250, 250], [20, 26, 34]);
    const K = D.sonKart(L, film());
    assert.equal(K.kart, "#fafafa");
    assert.notEqual(K.img, L);
    assert.equal(K.img.yazilan[3], 0, "kutu saydam");
  } finally { pg(); geri(); }
});

test("sonKart: mürekkep tümüyle kalkarsa (ink null) boş tuval değil özgün logo", () => {
  const geri = tarayiciKur();
  try {
    const L = { width: 8, height: 8, __px: px(8, 8, [255, 255, 255], [255, 255, 255]) };
    const r = D.sonHazirla(L);
    assert.ok(r.arka && r.ink === null);
    assert.equal(D.sonKart(L, film()).img, L);
  } finally { geri(); }
});

test("logoTuret gerçek tuvalle: 'saydam' harf içi dahil kaldırır; 'uyum' F15 yolunda (harf içi korunur); Sonda özgünün rengini bulur", async () => {
  const geri = tarayiciKur(), gb = bitmapKur(), pg = paletKoy({ zemin: "#101820", metin: "#151b22", vurgu: "#ffb71b" });
  try {
    const oz = { width: 12, height: 12, __px: halka() }, ic = (5 * 12 + 5) * 4 + 3;
    const s = await D.logoTuret(oz, { zemin: "#ffffff", metin: "#000000", vurgu: "#ffb71b" }, "saydam");
    assert.equal(s.durum, "saydam");
    assert.equal(s.bmp.__px[3], 0, "köşe saydam");
    assert.equal(s.bmp.__px[ic], 0, "harf içi saydam");
    const u = await D.logoTuret(oz, { zemin: "#ffffff", metin: "#000000", vurgu: "#ffb71b" }, "uyum");
    assert.equal(u.durum, "saydam", "karşıt mürekkep boyanmaz");
    assert.equal(u.bmp.__px[ic], 255, "F15 'Renge uyumlu': harf içi korunur");
    /* türetilmiş bitmap zaten saydam: kart 3. dalda özgünün beyaz zeminini kullanır */
    const K = D.sonKart(s.bmp, film());
    assert.equal(K.kart, "#ffffff");
    assert.equal(K.img.yazilan[3], 0);
  } finally { pg(); gb(); geri(); }
});

test("sonIsit: önbelleği doldurur (bitmap + özgün), hatayı yutar", async () => {
  const geri = tarayiciKur(), gb = bitmapKur();
  try {
    assert.doesNotThrow(() => D.sonIsit(null));
    const oz = { width: 12, height: 12, __px: halka() };
    const s = await D.logoTuret(oz, null, "saydam");
    D.sonIsit(s.bmp);
    const r1 = D.sonHazirla(oz);
    oz.__px = null;
    assert.equal(D.sonHazirla(oz), r1, "özgün önceden hazırlandı");
  } finally { gb(); geri(); }
});

test("logoCiz 'son' gerçek tuvalle: kart rengi sonKart.kart, logo arka planı kaldırılmış tuval", () => {
  const geri = tarayiciKur(), pg = paletKoy({ zemin: "#15120e", metin: "#fbf6ee", vurgu: "#ffb71b" });
  try {
    const f = film(), P = D.logoSonAralik(f), L = logo([255, 255, 255], [20, 26, 34]), c = sahteCtx();
    const k = D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.son - 0.01), K = D.sonKart(L, f);
    assert.equal(c.c.find(x => x[0] === "fillRect")[6], K.kart);
    assert.equal(k.kart, "#fbf6ee");
    const di = c.c.find(x => x[0] === "drawImage");
    assert.equal(di[1], K.img);
    assert.notEqual(di[1], L);
  } finally { pg(); geri(); }
});

test("sonKart: açık mürekkep koyu zeminde → zemin kartı; düz olmayan arka plan → zemin + özgün", () => {
  const geri = tarayiciKur(), eski = globalThis.SmcAvPalet.paletCoz;
  try {
    globalThis.SmcAvPalet.paletCoz = () => ({ zemin: "#101820", metin: "#f5f5f5", vurgu: "#ffb71b" });
    const L = logo([0, 0, 0, 0], [240, 240, 240]);
    const K = D.sonKart(L, film());
    assert.equal(K.kart, "#101820");
    const desen = { width: 16, height: 16, __px: px(16, 16, [0, 0, 0], [255, 255, 255]) };
    for (let i = 0; i < 16; i++) { desen.__px[i * 4] = (i * 97) % 256; desen.__px[i * 4 + 1] = (i * 31) % 256; }
    desen.__px.set([255, 0, 0, 255], (15 * 16 + 15) * 4);
    desen.__px.set([0, 255, 0, 255], (15 * 16 + 14) * 4);
    desen.__px.set([0, 0, 255, 255], (14 * 16 + 15) * 4);
    const K2 = D.sonKart(desen, film());
    if (!D.sonHazirla(desen).arka) { assert.equal(K2.kart, "#101820"); assert.equal(K2.img, desen); }
  } finally { globalThis.SmcAvPalet.paletCoz = eski; geri(); }
});

test("logoCiz 'son': kart tam opak (eski 0,88 levha yok) ve kart rengiyle döner", () => {
  const f = film(), P = D.logoSonAralik(f), L = { width: 400, height: 200 };
  const c = sahteCtx();
  const k = D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.son - 0.01);
  const fr = c.c.find(x => x[0] === "fillRect");
  assert.ok(Math.abs(fr[5] - k.alfa) < 1e-9, "levha alfası = solma alfası");
  assert.equal(fr[6], k.kart);
  assert.equal(k.kart, PL.paletCoz(f).zemin, "tuvalsiz ortamda zemin");
  assert.ok(!oku("assets/aivideo-disa.js").includes("0.88 * a"));
});

test("logoSaydam ic=true: harf içi (kapalı zemin parçası) da kalkar; ic yoksa korunur (F15)", () => {
  const w = 12, h = 12, p = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 3; y < 9; y++) for (let x = 3; x < 9; x++) if (x === 3 || x === 8 || y === 3 || y === 8) p.set([20, 26, 34, 255], (y * w + x) * 4);
  const ic = (5 * w + 5) * 4 + 3, halka = (3 * w + 5) * 4 + 3;
  assert.equal(D.logoSaydam(p, w, h, [255, 255, 255])[ic], 255, "F15 davranışı");
  const o = D.logoSaydam(p, w, h, [255, 255, 255], true);
  assert.equal(o[ic], 0, "harf içi saydam");
  assert.equal(o[3], 0, "dış zemin saydam");
  assert.ok(o[halka] > 200, "mürekkep kalır");
});

test("baskinRenk: koyu yazı + beyaz/sarı küçük ayrıntı → koyu gövde (ortalama değil); boş → null", () => {
  const n = 100, p = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) p.set(i < 70 ? [20, 26, 34, 255] : i < 85 ? [255, 255, 255, 255] : [255, 183, 27, 255], i * 4);
  const b = D.baskinRenk(p);
  assert.equal(b, "#141a22");
  assert.ok(PL.karsitlik(b, "#15120e") < 3, "ortalama açık çıkıp zemini seçtirmez");
  assert.equal(D.baskinRenk(new Uint8ClampedArray(8)), null);
});

test("logoCiz 'son': önce kart, logo D/2 gecikmeli; sonda ikisi de tam", () => {
  const f = film(), P = D.logoSonAralik(f), L = { width: 400, height: 200 };
  const S = P.son - P.bas, Dd = S < 0.8 ? S / 2 : 0.4;
  const c1 = sahteCtx(), k1 = D.logoCiz(c1, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.bas + Dd / 4);
  assert.ok(k1.alfa > 0 && k1.logoAlfa === 0, "geçiş başında yalnız kart");
  assert.ok(!c1.c.some(x => x[0] === "drawImage"), "logo henüz çizilmez");
  const c2 = sahteCtx(), k2 = D.logoCiz(c2, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.bas + Dd);
  assert.ok(k2.alfa > 0.99 && k2.logoAlfa < k2.alfa, "kart tam, logo geliyor");
  const c3 = sahteCtx(), k3 = D.logoCiz(c3, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.bas + 1.5 * Dd + 1e-6);
  assert.ok(k3.alfa === 1 && k3.logoAlfa === 1);
  assert.ok(1.5 * Dd <= 0.75 * S + 1e-9, "logo pencerenin ¾'ünde tamamlanır");
});

test("aivideo.js: renk 3 seçenek, türetim seçili kipe göre, durum satırı TR/EN", () => {
  assert.ok(JS.includes("['saydam',T('Arka planı kaldır','Remove background')]"));
  assert.ok(/rr==='uyum'\|\|rr==='saydam'/.test(JS));
  assert.ok(JS.includes("an=u?(rr==='saydam'?rr:rr+JSON.stringify(pa)):''"), "saydam önbellek anahtarı paletten bağımsız");
  assert.ok(JS.includes("o.renkDurum==='boyandi'&&A.renk==='uyum'"), "boyandı yalnız uyumda");
  assert.ok(/D\.sonIsit\(L\)/.test(JS), "önizleme Sonda'yı önceden hazırlar");
  const DISA = oku("assets/aivideo-disa.js");
  assert.equal((DISA.match(/sonIsit\(o\.logo\);/g) || []).length, 2, "iki dışa aktarma yolu önceden hazırlar");
  for (const s of ["Arka plan video açılınca kaldırılır.", "The background is removed when the video opens.", "Logonun arka planı kaldırıldı.", "The logo background was removed."]) assert.ok(JS.includes(s), s);
});

test("sürüm: ai-video TR/EN disa f10 + aivideo f27", () => {
  for (const h of ["ai-video.html", "en/ai-video.html"]) {
    const H = oku(h);
    assert.ok(H.includes('/assets/aivideo-disa.js?v=f13"'), h);
    assert.ok(H.includes('/assets/aivideo.js?v=f105"'), h);
  }
});
