// node --test src/aivideo-hareket.test.mjs — F10 U2 hareket kütüphanesi (aivideo-hareket.js + motor bağlantısı + paket yapi.gecis).
// (1) kütüphane: ≥10 giriş, ≥10 çıkış, 7 eğri, 7 kamera stili, ≥8 geçiş görünümü (bugünkü 7 + zoom, kaydir); coz() geçersizde null.
// (2) hareket YOKSA çizim birebir U1 tabanı (11 stil × 8 film sabit özet); boş/geçersiz hareket = taban.
// (3) hareket VARSA: her ad ayrı çizer, ritim girişi zamanlar, çıkış yalnız son %15'te (son sahne/kapak hariç), ogeGiris kancası
//     kart/düğüm/çubuk için çağrılır, saydamlık 0..1, save/restore dengeli, Math.random/Date.now yok, tohumla deterministik;
//     paket yapi.gecis eşlemi yalnız hareketli sahnede devreye girer, her pakette ≥4 farklı geçiş görseli.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

/* Sahte document.fonts: motor yüklenirken loadingdone dinleyicisini buraya bağlar (geç font testi). Önce kurulmalı. */
const DINLEYICI = [];
let fontYuklu = false;
globalThis.document = {
  fonts: {
    addEventListener(ad, f) { if (ad === "loadingdone") DINLEYICI.push(f); },
    load: () => Promise.resolve([]),
  },
};
const fontOlayi = yuklu => { fontYuklu = yuklu; for (const f of DINLEYICI) f({ type: "loadingdone" }); };
const fontGeldi = () => fontOlayi(true);

/* OffscreenCanvas taklidi: her döşeme numaralı, hangi stil çizilirken üretildiğini (sahip) taşır. */
let suankiTarz = "";
let dosemeNo = 0;
globalThis.OffscreenCanvas = class {
  constructor(w, h) { this.width = w; this.height = h; this.no = ++dosemeNo; this.sahip = suankiTarz; }
  getContext() {
    return {
      fillStyle: "#000", fillRect() {},
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {},
    };
  }
};

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const S = req(KOK + "aivideo-sema.js");
const M = req(KOK + "aivideo-motor.js");
const H = req(KOK + "aivideo-hareket.js");
const K = req(KOK + "aivideo-paket/kayit.js");
const ADLAR = ["neon", "editoryal", "brutal", "sinematik", "minimal", "pop", "retro", "organik", "kinetik", "veri", "kurumsal"];
const PK = Object.fromEntries(ADLAR.map(ad => [ad, req(KOK + "aivideo-paket/" + ad + ".js")]));
for (const ad of ADLAR) K.kaydet(PK[ad]);

/* Tam durumlu sahte ctx: save/restore tüm alanları + dönüşümü + direction'ı saklar; getTransform/setTransform(matris);
   her çizim çağrısı o anki durum imzasıyla (dönüştürülmüş koordinat, filtre, gölge, saydamlık, birleştirme, harf aralığı…) kaydedilir. */
const BAS = {
  globalAlpha: 1, font: "10px sans-serif", fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, textAlign: "start", textBaseline: "alphabetic",
  letterSpacing: "0px", filter: "none", shadowBlur: 0, shadowColor: "rgba(0,0,0,0)", shadowOffsetX: 0, shadowOffsetY: 0,
  globalCompositeOperation: "source-over", direction: "inherit",
};
function sahteCtx(w = 1080, h = 1920, yonsuz = false) {
  const log = [];
  const durum = { ...BAS };
  const yigin = [];
  let m = [1, 0, 0, 1, 0, 0];
  const carp = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const yuv = x => Math.round(x * 1000) / 1000;
  const imza = () => {
    const st = v => (v && typeof v === "object" ? JSON.stringify(v) : v);
    return [m.map(yuv).join(","), durum.globalAlpha, st(durum.fillStyle), st(durum.strokeStyle), durum.lineWidth, durum.font, durum.textAlign, durum.textBaseline,
      durum.letterSpacing, durum.filter, durum.shadowBlur, durum.shadowColor, durum.shadowOffsetX, durum.shadowOffsetY, durum.globalCompositeOperation].join("|");
  };
  const gradyan = () => ({ g: 1, addColorStop() {} });
  const ctx = {
    canvas: { width: w, height: h },
    save() { yigin.push({ ...durum, m }); log.push(["save"]); },
    restore() { if (!yigin.length) throw new Error("restore fazla"); const y = yigin.pop(); m = y.m; delete y.m; Object.assign(durum, y); log.push(["restore"]); },
    getTransform() { const [a, b, c, d, e, f] = m; return { a, b, c, d, e, f }; },
    setTransform(...a) {
      if (a.length === 1 && a[0] && typeof a[0] === "object") { const o = a[0]; m = [o.a, o.b, o.c, o.d, o.e, o.f]; }
      else m = a.slice(0, 6);
      log.push(["setTransform", ...m]);
    },
    measureText(s) { ctx.olcum++; return { width: s.length * (fontYuklu ? 55 : 70) }; },
    olcum: 0,
    createLinearGradient: gradyan,
    createRadialGradient: gradyan,
    createPattern(cv, r) { if (!cv || r !== "repeat") throw new Error("createPattern"); return { desen: cv.no, sahip: cv.sahip }; },
    get derinlik() { return yigin.length; },
    get matris() { return m.slice(); },
    log,
  };
  for (const ad of ["fillRect", "strokeRect", "fill", "stroke", "fillText"]) ctx[ad] = (...a) => log.push([ad, ...a.map(x => (typeof x === "number" ? yuv(x) : x)), imza()]);
  for (const ad of ["translate", "scale", "rotate", "beginPath", "moveTo", "lineTo", "arc", "arcTo", "closePath", "clip", "rect", "quadraticCurveTo", "bezierCurveTo", "setLineDash"]) {
    ctx[ad] = (...a) => {
      if (ad === "translate") carp(1, 0, 0, 1, a[0], a[1]);
      else if (ad === "scale") carp(a[0], 0, 0, a[1], 0, 0);
      else if (ad === "rotate") carp(Math.cos(a[0]), Math.sin(a[0]), -Math.sin(a[0]), Math.cos(a[0]), 0, 0);
      log.push([ad, ...(Array.isArray(a[0]) ? a[0] : a).map(x => (typeof x === "number" ? yuv(x) : x))]);
    };
  }
  /* yonsuz: direction yok → kareBitir tek restore yapar; kare sonunda derinlik 0 değilse içeride dengesiz save var. */
  for (const k of Object.keys(durum)) if (!(yonsuz && k === "direction")) Object.defineProperty(ctx, k, { enumerable: true, configurable: true, get: () => durum[k], set: v => { durum[k] = v; } });
  return ctx;
}
const durumOf = ctx => ({ ...Object.fromEntries(Object.keys(BAS).map(k => [k, ctx[k]])), m: ctx.matris, derinlik: ctx.derinlik });

const sablonFilm = (tarz, sablon = 0, dil = "tr") => {
  const r = S.sablonUret(S.SABLONLAR[sablon].id, {}, { dil, sure: 30, tarz });
  assert.ok(r.ok, tarz);
  return r.film;
};
/* Her sahnenin girişi, geçişi ve oturmuş hâli + kapak + son kare. */
function kareler(film) {
  const Kr = S.sahneKareleri(film, 30), toplam = Kr.at(-1).bas + Kr.at(-1).kare;
  const s = new Set([0, toplam - 1]);
  for (const k of Kr) for (const d of [-1, 2, 6, 14, 40]) s.add(Math.min(toplam - 1, Math.max(0, k.bas + d)));
  return [...s].sort((a, b) => a - b);
}
const FILM = Object.fromEntries(ADLAR.map(ad => [ad, sablonFilm(ad)]));
/* Bir stilin karelerini ctx'e çizer, yalnız bu stilin kaydını döndürür. */
function stilCiz(ctx, tarz, film = FILM[tarz]) {
  suankiTarz = tarz;
  ctx.log.length = 0;
  for (const f of kareler(film)) M.ciz(ctx, film, f / 30, { w: ctx.canvas.width, h: ctx.canvas.height, kulp: "@smc", onizleme: true });
  suankiTarz = "";
  return JSON.stringify(ctx.log);
}


import { createHash } from "node:crypto";
const ozet = s => createHash("sha256").update(s).digest("hex").slice(0, 16);
/* film kopyası; her sahneye hareket (nesne ya da s → nesne). Geçersiz değerler de ölçülsün diye temizleyiciden geçirmeden film JSON'una yazılır. */
const hareketli = (film, h) => {
  const f = structuredClone(film);
  f.sahneler.forEach((s, i) => { const v = typeof h === "function" ? h(s, i) : h; if (v !== undefined) s.hareket = v; });
  return f;
};
/* Bir stilin 6 şablon (tr, dikey) + 1 en + 1 kare filmindeki örnek kareleri → tek özet. ekle(film) filmi değiştirip döndürebilir. */
function ozetStil(tarz, ekle = f => f) {
  const parca = [];
  for (let s = 0; s < S.SABLONLAR.length; s++) parca.push(stilCiz(sahteCtx(), tarz, ekle(sablonFilm(tarz, s))));
  parca.push(stilCiz(sahteCtx(), tarz, ekle(sablonFilm(tarz, 1, "en"))));
  parca.push(stilCiz(sahteCtx(1080, 1080), tarz, ekle(sablonFilm(tarz, 2))));
  return ozet(parca.join("\n"));
}
/* Yalnız 0 (kinetik), 1 (data/bars), 2 (diagram + grid) şablonları: adların ayrı çizdiğini ölçmek için yeter. */
const ortaOzet = (tarz, h) => ozet([0, 1, 2].map(s => stilCiz(sahteCtx(), tarz, hareketli(sablonFilm(tarz, s), h))).join("\n"));
const tekKare = (film, f, ctx = sahteCtx()) => {
  ctx.log.length = 0;
  M.ciz(ctx, film, f / 30, { w: ctx.canvas.width, h: ctx.canvas.height, kulp: "@smc", onizleme: true });
  return JSON.stringify(ctx.log);
};

/* U1 sonu (b59c61c8) çıktısı: hareket alanı yokken F10 U2 motoru bu özetleri birebir üretmeli. */
const TABAN_OZET = {
  neon: "916f3757c269a480", editoryal: "7760a997e3f3cb32", brutal: "f4fa319f01abd4d2", sinematik: "6a6aba25ce3d8d18",
  minimal: "79cbbb5dc5c040a1", pop: "2e4edf701b22ef7c", retro: "0ea7344333ea0779", organik: "a50887133e504192",
  kinetik: "0cef582dc1e47608", veri: "d86f7deeee081299", kurumsal: "b9fbd0ec3284895c",
};
/* Isınma: döşeme/ölçü önbellekleri dolsun (taban sıradan bağımsız). */
for (const ad of ADLAR) ozetStil(ad);

test("kütüphane: ≥10 giriş, ≥10 çıkış, 7 eğri, 7 kamera stili, ≥8 geçiş görünümü; KAMERA enumu değişmedi", () => {
  assert.deepEqual([...H.GIRISLER].sort(), ["bulanik_netles", "buyume", "donme", "dusme", "harf_harf", "kuculme", "maske_silme", "sagdan", "soldan", "solma", "yukselme"]);
  assert.deepEqual([...H.CIKISLAR].sort(), ["asagi_cik", "bulaniklas", "buyuyerek", "dagilma", "kuculerek", "maske_kapan", "saga_kay", "sola_kay", "solma", "yukari_cik"]);
  assert.deepEqual([...H.EGRILER].sort(), ["basamak", "dogrusal", "elastik", "expoOut", "geri", "icDis", "sekme"]);
  assert.deepEqual([...H.KAMERA_STILLERI].sort(), ["dikey_kay", "egim", "nefes", "sars", "uzaklas", "yaklas", "yatay_kay"]);
  assert.deepEqual([...H.GECISLER].sort(), ["kaydir", "zoom"]);
  for (const g of Object.keys(M.GECIS_KARE).filter(g => g !== "cut")) assert.ok(M.GECIS_GORUNUM.includes(g), g);
  for (const g of ["zoom", "kaydir", ...M.GECIS_STILLERI]) assert.ok(M.GECIS_GORUNUM.includes(g), g);
  assert.ok(new Set(M.GECIS_GORUNUM).size >= 8 && new Set(M.GECIS_GORUNUM).size === M.GECIS_GORUNUM.length);
  assert.ok(Object.isFrozen(H) && Object.isFrozen(H.GIRIS) && Object.isFrozen(M.GECIS_GORUNUM));
  /* sema GECIS/KAMERA enumları U2'de dokunulmaz (zoom/kaydir yalnız görünüm adı) */
  assert.ok(!S.GECIS.includes("zoom") && !S.GECIS.includes("kaydir"));
  /* eğriler: 0 → 0, 1 → 1 (geri/elastik arada 1'i aşabilir) */
  for (const ad of H.EGRILER) { assert.ok(Math.abs(H.EGRI[ad](0)) < 1e-9, ad + "(0)"); assert.ok(Math.abs(H.EGRI[ad](1) - 1) < 1e-9, ad + "(1)"); }
});

test("coz: alan yok / boş / geçersiz → null; bilinen adlar ve kıstırılmış ritim", () => {
  for (const x of [undefined, null, "", "solma", 5, [], ["solma"], {}, { giris: "yok" }, { giris: 3, cikis: {}, egri: "hızlı" }, { ritim: "0.6" }, { ritim: NaN },
    { kamera_stil: "itme" }, { giris: "toString" }, { cikis: "__proto__" }, { egri: "constructor" }]) assert.equal(H.coz(x), null, JSON.stringify(x));
  const r = H.coz({ giris: "soldan", cikis: "dagilma", egri: "geri", kamera_stil: "nefes", ritim: 0.6, fazla: 1 });
  assert.equal(r.girisAd, "soldan"); assert.equal(r.cikisAd, "dagilma"); assert.equal(r.egriAd, "geri"); assert.equal(r.kameraAd, "nefes");
  assert.equal(r.ritim, 0.6); assert.equal(r.cikisParca, 5);
  assert.equal(H.coz({ ritim: 0.1 }).ritim, 0.45);
  assert.equal(H.coz({ ritim: 9 }).ritim, 0.85);
  assert.equal(H.coz({ giris: "solma", ritim: "x" }).ritim, null);
  assert.equal(H.coz({ cikis: "solma" }).cikisParca, 1);
});

test("hareket yoksa: on bir stil × 8 film çizimi U1 tabanıyla birebir (sabit özet)", () => {
  const simdi = Object.fromEntries(ADLAR.map(ad => [ad, ozetStil(ad)]));
  assert.deepEqual(simdi, TABAN_OZET);
});

test("boş ya da geçersiz hareket alanı tabanla birebir", () => {
  const gecersiz = [{}, null, "solma", 7, [], { giris: "yok", cikis: "", egri: 1, kamera_stil: "itme" }, { ritim: "hızlı" }];
  for (const ad of ADLAR) {
    for (const h of gecersiz) assert.equal(ozetStil(ad, f => hareketli(f, h)), TABAN_OZET[ad], ad + " " + JSON.stringify(h));
  }
});

test("her giriş, çıkış, eğri ve kamera stili ayrı çizer; hepsi tabandan farklı; aynı film iki kez = aynı çizim", () => {
  for (const tarz of ["minimal", "neon", "veri"]) {
    const taban = ortaOzet(tarz, undefined);
    const say = (adlar, h) => {
      const o = adlar.map(ad => ortaOzet(tarz, h(ad)));
      assert.equal(new Set([taban, ...o]).size, adlar.length + 1, tarz + " " + adlar.join(","));
    };
    say(H.GIRISLER, giris => ({ giris }));
    say(H.CIKISLAR, cikis => ({ cikis }));
    say(H.EGRILER, egri => ({ giris: "yukselme", egri }));
    say(H.KAMERA_STILLERI, kamera_stil => ({ kamera_stil }));
    const h = { giris: "donme", cikis: "dagilma", egri: "elastik", kamera_stil: "sars", ritim: 0.5 };
    assert.equal(ortaOzet(tarz, h), ortaOzet(tarz, h), tarz + " deterministik");
  }
});

test("rastgelelik yalnız tohumdan: farklı başlık (tohum) farklı sarsıntı/dağılma, Math.random/Date.now çağrılmaz", () => {
  const asil = { r: Math.random, d: Date.now };
  let cagri = 0;
  Math.random = () => { cagri++; return asil.r(); };
  Date.now = () => { cagri++; return asil.d(); };
  let a, b;
  try {
    const h = { giris: "donme", cikis: "dagilma", kamera_stil: "sars", egri: "sekme" };
    const f1 = hareketli(sablonFilm("pop", 0), h), f2 = structuredClone(f1);
    f2.baslik = (f2.baslik || "") + " 2";
    a = stilCiz(sahteCtx(), "pop", f1);
    b = stilCiz(sahteCtx(), "pop", f2);
    assert.equal(stilCiz(sahteCtx(), "pop", f1), a);
  } finally { Math.random = asil.r; Date.now = asil.d; }
  assert.equal(cagri, 0);
  assert.notEqual(a, b);
  const kod = readFileSync(new URL(KOK + "aivideo-hareket.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/Math\.random|Date\.now|performance\.now|new Date|document\.|window\.|getImageData|localStorage|fetch\(/.test(kod));
});

test("ritim girişin oturma anını kaydırır (0.45–0.85, dışı kıstırılır)", () => {
  /* yoğun örnek: her 3. kare (öğeler sırayla oturur; ritim yalnız ilk öğeden sonrakileri kaydırır) */
  const yogun = (tarz, sablon, h) => {
    const film = hareketli(sablonFilm(tarz, sablon), h), ctx = sahteCtx(), Kr = S.sahneKareleri(film, 30), son = Kr.at(-1).bas + Kr.at(-1).kare;
    const parca = [];
    for (let f = 0; f < son; f += 3) parca.push(tekKare(film, f, ctx));
    return ozet(parca.join("\n"));
  };
  /* ritim, satır arası adımın üst sınırıdır (eskiden sabit 0.7): adım vuruşla sınırlanan pakette (kurumsal) etkisiz kalabilir */
  const farkli = {};
  for (const tarz of ["minimal", "kurumsal", "veri"]) {
    for (const sablon of [0, 1]) {
      const r = ritim => yogun(tarz, sablon, { giris: "yukselme", ritim });
      const az = r(0.45), cok = r(0.85);
      if (az !== cok) farkli[tarz] = (farkli[tarz] || 0) + 1;
      assert.equal(r(0.1), az, tarz + " alt sınır");
      assert.equal(r(5), cok, tarz + " üst sınır");
      if (tarz === "minimal") assert.notEqual(yogun(tarz, sablon, { giris: "yukselme" }), az, tarz + " varsayılan 0.7");
    }
  }
  assert.equal(farkli.minimal, 2);
});

test("çıkış yalnız sahnenin son %15'inde; son sahnede ve kapakta çıkış yok", () => {
  for (const tarz of ["minimal", "brutal", "sinematik"]) {
    const film = sablonFilm(tarz, 0), Kr = S.sahneKareleri(film, 30), son = Kr.length - 1;
    for (const cikis of ["sola_kay", "dagilma", "solma"]) {
      const hf = hareketli(film, { cikis });
      for (let i = 1; i < son; i++) {
        const { bas, kare } = Kr[i];
        const once = bas + Math.floor(0.85 * kare) - 1, sonda = bas + kare - 2;
        assert.equal(tekKare(hf, once), tekKare(film, once), `${tarz} ${cikis} sahne ${i} son %15 öncesi`);
        assert.notEqual(tekKare(hf, sonda), tekKare(film, sonda), `${tarz} ${cikis} sahne ${i} son %15`);
      }
      const sk = Kr[son].bas + Kr[son].kare - 2;
      assert.equal(tekKare(hf, sk), tekKare(film, sk), `${tarz} ${cikis} son sahne`);
      assert.equal(tekKare(hf, 0), tekKare(film, 0), `${tarz} ${cikis} kapak`);
    }
  }
});

test("hareketli çizimde saydamlık 0..1, her kare save/restore dengeli (kanca uyarısı yok)", () => {
  const uyarilar = [], asil = console.warn;
  console.warn = (...a) => uyarilar.push(a.join(" "));
  try {
    const H1 = [
      { giris: "buyume", cikis: "dagilma", egri: "elastik", kamera_stil: "sars" },
      { giris: "harf_harf", cikis: "bulaniklas", egri: "geri", kamera_stil: "egim", ritim: 0.45 },
      (s, i) => ({ giris: H.GIRISLER[i % H.GIRISLER.length], cikis: H.CIKISLAR[i % H.CIKISLAR.length], egri: H.EGRILER[i % 7], kamera_stil: H.KAMERA_STILLERI[i % 7], ritim: 0.85 }),
    ];
    for (const tarz of ADLAR) {
      for (const h of H1) {
        for (const s of [0, 1, 2]) {
          const film = hareketli(sablonFilm(tarz, s), h), ctx = sahteCtx(1080, 1920, true);
          for (const f of kareler(film)) {
            ctx.log.length = 0;
            M.ciz(ctx, film, f / 30, { w: 1080, h: 1920, kulp: "@smc", onizleme: true });
            assert.equal(ctx.derinlik, 0, `${tarz} şablon ${s} kare ${f}: dengesiz save`);
            for (const x of ctx.log) {
              if (typeof x[x.length - 1] !== "string" || !x[x.length - 1].includes("|")) continue;
              const a = +x[x.length - 1].split("|")[1];
              assert.ok(a >= 0 && a <= 1, `${tarz} şablon ${s} kare ${f}: alpha ${a}`);
            }
          }
        }
      }
    }
  } finally { console.warn = asil; }
  assert.deepEqual(uyarilar, []);
});

test("ogeGiris kancası: grid kartı, diyagram düğümü ve veri çubuğu için tohumlu ilerlemeyle çağrılır; true varsayılan girişi atlar", () => {
  const gorulen = new Map();
  const sahte = donus => ({
    ...PK.minimal, ad: "minimal",
    ogeGiris(ctx, oge, ham) {
      assert.ok(["kart", "dugum", "cubuk"].includes(oge.tur), oge.tur);
      for (const k of ["k", "n", "x", "y", "w", "h"]) assert.ok(Number.isFinite(oge[k]), oge.tur + "." + k);
      assert.ok(ham >= 0 && ham <= 1, "ham " + ham);
      gorulen.set(oge.tur, (gorulen.get(oge.tur) || 0) + 1);
      if (donus) ctx.globalAlpha *= 0.5;
      return donus;
    },
  });
  try {
    K.kaydet(sahte(false));
    const yanlis = [1, 2].map(s => stilCiz(sahteCtx(), "minimal", sablonFilm("minimal", s))).join("\n");
    K.kaydet(sahte(true));
    const dogru = [1, 2].map(s => stilCiz(sahteCtx(), "minimal", sablonFilm("minimal", s))).join("\n");
    assert.notEqual(yanlis, dogru);
    /* hareket.giris varsa motor kendi uygular, paket kancası çağrılmaz */
    gorulen.clear();
    stilCiz(sahteCtx(), "minimal", hareketli(sablonFilm("minimal", 2), { giris: "soldan" }));
    assert.equal(gorulen.size, 0);
  } finally { K.kaydet(PK.minimal); }
  assert.equal(ozetStil("minimal"), TABAN_OZET.minimal, "gerçek paket geri yüklendi");
});

test("geçiş: yapi.gecis eşlemi yalnız hareketli gelen sahnede; her paket ≥4 farklı görsel, adlar GECIS_GORUNUM'da", () => {
  const ADAY = Object.keys(M.GECIS_KARE).filter(g => g !== "cut");
  for (const ad of ADLAR) {
    const Y = PK[ad].yapi && PK[ad].yapi.gecis;
    assert.ok(Y && typeof Y === "object", ad + " yapi.gecis");
    for (const [g, v] of Object.entries(Y)) { assert.ok(ADAY.includes(g), ad + " anahtar " + g); assert.ok(M.GECIS_GORUNUM.includes(v), ad + " " + g + "→" + v); }
    assert.ok(new Set(Object.values(Y)).size >= 4, ad + " " + Object.values(Y));
    if (PK[ad].tercih && Array.isArray(PK[ad].tercih.gecis)) for (const g of PK[ad].tercih.gecis) assert.ok(ADAY.includes(g) || g === "cut", ad + " tercih " + g);
    /* çizim: aynı geçiş anı, hareketli ve hareketsiz; şablonda kullanılan geçişler (push/whip/flash/iris/flip/flood) */
    const film = sablonFilm(ad, 0), Kr = S.sahneKareleri(film, 30), f = Kr[1].bas + 3;
    const gorsel = new Set();
    for (const g of ADAY) {
      const duz = structuredClone(film); duz.sahneler[1].gecis = g;
      const hf = hareketli(duz, (s, i) => (i === 1 ? { kamera_stil: "yaklas" } : undefined));
      /* eşlemli görünüm, paketin eşlemsiz görünümünden (string gecis ya da yerleşik g) farklıysa çizim de farklı */
      const eslemli = tekKare(hf, f);
      let eslemsiz;
      try { K.kaydet({ ...PK[ad], yapi: undefined }); eslemsiz = tekKare(hf, f); } finally { K.kaydet(PK[ad]); }
      const eski = typeof PK[ad].gecis === "string" ? PK[ad].gecis : g;
      if (Y[g] !== undefined && Y[g] !== eski) assert.notEqual(eslemli, eslemsiz, ad + " " + g + "→" + Y[g]);
      else assert.equal(eslemli, eslemsiz, ad + " " + g + " aynı görünüm");
      /* hareketsiz filmde eşlem yok sayılır */
      if (Y[g] !== undefined && Y[g] !== eski) {
        let a, b;
        try { K.kaydet({ ...PK[ad], yapi: undefined }); a = tekKare(duz, f); } finally { K.kaydet(PK[ad]); }
        b = tekKare(duz, f);
        assert.equal(b, a, ad + " " + g + " hareketsiz");
      }
      gorsel.add(Y[g] || g);
    }
    assert.ok(gorsel.size >= 4, ad + " görsel " + [...gorsel]);
    /* giden sahnede hareket olması eşlemi açmaz: yapi'siz paketle aynı geçiş anı */
    const giden = hareketli(film, (s, i) => (i === 0 ? { giris: "solma", kamera_stil: "nefes" } : undefined));
    const yapili = tekKare(giden, f);
    try { K.kaydet({ ...PK[ad], yapi: undefined }); assert.equal(tekKare(giden, f), yapili, ad + " yalnız giden sahnede hareket"); }
    finally { K.kaydet(PK[ad]); }
  }
});

test("geçiş görünümleri: her GECIS_GORUNUM adı aynı anda ayrı çizer (zoom, kaydir dahil)", () => {
  const film = hareketli(sablonFilm("minimal", 0), (s, i) => (i === 1 ? { kamera_stil: "yaklas" } : undefined));
  film.sahneler[1].gecis = "push";
  const f = S.sahneKareleri(film, 30)[1].bas + 4, out = new Map();
  try {
    for (const ad of M.GECIS_GORUNUM) {
      K.kaydet({ ...PK.minimal, ad: "minimal", yapi: { gecis: { push: ad } } });
      out.set(ad, tekKare(film, f));
    }
    K.kaydet({ ...PK.minimal, ad: "minimal", yapi: { gecis: { push: "yok-boyle" } } });
    out.set("(bilinmeyen)", tekKare(film, f));
  } finally { K.kaydet(PK.minimal); }
  const bilinmeyen = out.get("(bilinmeyen)");
  out.delete("(bilinmeyen)");
  assert.equal(new Set(out.values()).size, M.GECIS_GORUNUM.length, [...out.keys()].join(","));
  /* bilinmeyen ad: paketin kendi geçiş stiline (gecisStili) düşer = minimal.gecis */
  assert.equal(bilinmeyen, out.get(PK.minimal.gecis));
});

/* F10 U3: tohum alanı. Tohumsuz (eski) film = tohumu ozet(başlık) olan film; kompozitör çıktısı belirlenimci çizer. */
const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
test("tohum: alan yokken çizim = tohum ozet(başlık); geçersiz tohum yok sayılır; başka tohum farklı çizer", () => {
  for (const ad of ["neon", "retro", "organik", "veri"]) {
    const taban = ozetStil(ad);
    assert.equal(taban, TABAN_OZET[ad]);
    assert.equal(ozetStil(ad, f => ({ ...f, tohum: fnv(f.baslik || "smc") })), taban, ad + " ozet(başlık)");
    for (const t of [-1, 1.5, 2 ** 32, "7", null]) assert.equal(ozetStil(ad, f => ({ ...f, tohum: t })), taban, ad + " geçersiz " + t);
  }
  /* parçacık/doku kullanan stillerde başka tohum başka kare */
  assert.notEqual(ozetStil("neon", f => ({ ...f, tohum: 12345 })), TABAN_OZET.neon);
});

test("kompozitör çıktısı: aynı tohum aynı çizim, farklı tohum farklı çizim; tabandan farklı", () => {
  const C = req(KOK + "aivideo-kompozitor.js");
  for (const ad of ["minimal", "brutal", "kurumsal"]) {
    const uret = t => f => C.uret(f, { tohum: t }).film;
    const a = ozetStil(ad, uret(1)), b = ozetStil(ad, uret(1)), c = ozetStil(ad, uret(2));
    assert.equal(a, b, ad);
    assert.notEqual(a, c, ad);
    assert.notEqual(a, TABAN_OZET[ad], ad);
  }
});

/* U7 (RAPOR §6): kutuya kırpan girişte (maske_silme, harf_harf) çubuk değeri ve kategori kırpma dışında, görünür saydamlıkla
   çizilir; giriş bitince kırpma hiç kurulmaz. Önceden ikisi de çubuğun kırpma bölgesinde kalıyor, ekranda hiç görünmüyordu. */
test("U7 çubuk: kırpan girişte değer ve kategori kırpılmadan, görünür çizilir", () => {
  for (const tarz of ["minimal", "neon", "kurumsal"]) {
    const f0 = sablonFilm(tarz, 1), si = f0.sahneler.findIndex(s => s.tur === "data" && s.grafik && s.grafik.tip === "bars");
    assert.ok(si >= 0, tarz);
    const etiket = new Set(f0.sahneler[si].grafik.noktalar.map(p => p.e)), bas = S.sahneKareleri(f0, 30)[si].bas;
    for (const giris of ["maske_silme", "harf_harf"]) {
      const f = hareketli(f0, (s, i) => (i === si ? { giris } : undefined));
      for (const d of [25, 60, 200]) {
        const ctx = sahteCtx(), kirpik = [false], yazi = [];
        const { save, restore, clip, fillText } = ctx;
        ctx.save = () => { kirpik.push(kirpik.at(-1)); save(); };
        ctx.restore = () => { kirpik.pop(); restore(); };
        ctx.clip = (...a) => { kirpik[kirpik.length - 1] = true; clip(...a); };
        ctx.fillText = (s, ...a) => { yazi.push([s, kirpik.at(-1), ctx.globalAlpha]); fillText(s, ...a); };
        M.ciz(ctx, f, (bas + d) / 30, { w: 1080, h: 1920, kulp: "@smc", onizleme: true });
        const ek = yazi.filter(x => etiket.has(x[0]));
        assert.equal(ek.length, etiket.size, `${tarz} ${giris} +${d} kategori sayısı`);
        for (const [s, k, a] of ek) {
          assert.equal(k, false, `${tarz} ${giris} +${d} "${s}" kırpma içinde`);
          if (d >= 200) assert.ok(a > 0.5, `${tarz} ${giris} +${d} "${s}" saydamlık ${a}`);
        }
      }
    }
  }
});

test("U7 bulanık: çıkış tek katmanda tek süzgeçle, giriş süzgeci yalnız kırpma içinde", () => {
  const Asil = globalThis.OffscreenCanvas, katmanlar = [];
  globalThis.OffscreenCanvas = class {
    constructor(w, h) { this.width = w; this.height = h; const x = sahteCtx(w, h); x.canvas = this; x.drawImage = () => {}; x.süzgeç = 0;
      Object.defineProperty(x, "filter", { get: () => "none", set: v => { if (/blur/.test(v)) x.süzgeç++; } }); this.x = x; katmanlar.push(x); }
    getContext() { return this.x; }
  };
  try {
    for (const tarz of ["neon", "minimal", "kurumsal"]) {
      const f0 = sablonFilm(tarz, 0), Kr = S.sahneKareleri(f0, 30);
      /* Çıkış: bulaniklas → asıl tuvalde blur yok, katmanda kare başına tek süzgeç, sonuç bir kez büyütülerek çizilir. */
      const f = hareketli(f0, { giris: "solma", cikis: "bulaniklas" });
      let katmanli = 0;
      for (const i of [0, 1]) {
        const son = Kr[i].bas + Kr[i].kare;
        for (let k = son - 8; k < son; k++) {
          const ctx = sahteCtx(), blur = [], resim = [];
          Object.defineProperty(ctx, "filter", { get: () => "none", set: v => { if (/blur/.test(v)) blur.push(v); } });
          ctx.drawImage = (...a) => resim.push(a);
          for (const x of katmanlar) x.süzgeç = 0;
          M.ciz(ctx, f, k / 30, { w: 1080, h: 1920, kulp: "@smc", onizleme: true });
          assert.deepEqual(blur, [], `${tarz} sahne ${i} kare ${k} asıl tuvalde blur`);
          const sz = katmanlar.reduce((t, x) => t + x.süzgeç, 0);
          if (resim.length) { katmanli++; assert.equal(sz, resim.length, `${tarz} kare ${k} katman süzgeci`); }
        }
      }
      assert.ok(katmanli > 0, `${tarz} bulanık çıkış katmana hiç düşmedi`);
      /* Giriş: bulanik_netles → her blur, öğe kutusuna kırpılmış bölgede. */
      const g = hareketli(f0, { giris: "bulanik_netles" });
      let bulanikSay = 0;
      for (const i of [0, 1]) for (const d of [1, 3, 6]) {
        const ctx = sahteCtx(), kirpik = [false];
        const { save, restore, clip } = ctx;
        ctx.save = () => { kirpik.push(kirpik.at(-1)); save(); };
        ctx.restore = () => { kirpik.pop(); restore(); };
        ctx.clip = (...a) => { kirpik[kirpik.length - 1] = true; clip(...a); };
        Object.defineProperty(ctx, "filter", { get: () => "none", set: v => { if (/blur/.test(v)) { bulanikSay++; assert.equal(kirpik.at(-1), true, `${tarz} giriş blur kırpmasız`); } } });
        M.ciz(ctx, g, (Kr[i].bas + d) / 30, { w: 1080, h: 1920, kulp: "@smc", onizleme: true });
      }
      assert.ok(bulanikSay > 0, `${tarz} giriş bulanıklığı hiç ölçülmedi`);
    }
  } finally { globalThis.OffscreenCanvas = Asil; }
});
