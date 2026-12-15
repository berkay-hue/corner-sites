// node --test src/aivideo-yalitim.test.mjs — F10 U1 doku/durum yalıtımı (aivideo-motor.js): ciz() kareyi save + sıfırlama ile açar,
// her durumda (hata dahil) yığını kapatır; paket kancası hata atarsa tek uyarı + varsayılan çizim, durum sızmaz; ölçü önbelleği
// font sürümüne bağlı (loadingdone'da temizlenir), genislik() ctx.font'u geri koyar; desen/döşeme anahtarları tarz + boyut içerir.
// (1) aynı ctx'te 11 stil ileri/geri/karışık sıra = taze ctx; (2) hata atan sahte paket sonrası durum başlangıçta, sonraki stil temiz;
// (3) geç font: OLCU yedek fontla dolar, font gelince temizlenir; (4) ≥5 desenli stil art arda: her desen kendi stilinin döşemesi.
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
function sahteCtx(w = 1080, h = 1920) {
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
  for (const k of Object.keys(durum)) Object.defineProperty(ctx, k, { enumerable: true, get: () => durum[k], set: v => { durum[k] = v; } });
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

/* Taze ctx tabanı (her stil kendi ctx'inde). Önce bir ısınma turu: döşeme/ölçü önbellekleri dolsun, taban sıradan bağımsız olsun. */
for (const ad of ADLAR) stilCiz(sahteCtx(), ad);
const TABAN = Object.fromEntries(ADLAR.map(ad => [ad, stilCiz(sahteCtx(), ad)]));

test("taban: on bir stil birbirinden farklı çizer, her kare yığını kapatır", () => {
  assert.equal(new Set(Object.values(TABAN)).size, ADLAR.length);
  for (const ad of ADLAR) assert.ok(TABAN[ad].length > 1000, ad);
});

test("(1) aynı ctx'te 11 stil ileri / geri / karışık sıra: her stilin kaydı taze ctx ile birebir, ctx durumu korunur", () => {
  const karisik = [...ADLAR].sort((a, b) => (a.length * 7 + a.charCodeAt(1)) % 11 - (b.length * 7 + b.charCodeAt(1)) % 11);
  for (const sira of [ADLAR, [...ADLAR].reverse(), karisik, [...karisik, ...ADLAR]]) {
    const ctx = sahteCtx();
    const once = durumOf(ctx);
    for (const ad of sira) {
      assert.equal(stilCiz(ctx, ad), TABAN[ad], "sızıntı: " + ad + " (" + sira.join(">") + ")");
      assert.deepEqual(durumOf(ctx), once, ad);
    }
  }
});

test("(1b) çağıran ctx'i kirli bıraksa da (filtre/gölge/saydamlık/birleştirme/harf aralığı/hiza/dönüşüm) kare aynı; çağıranın durumu geri döner", () => {
  for (const ad of ["neon", "sinematik", "kurumsal", "pop"]) {
    const ctx = sahteCtx();
    ctx.translate(37, -12); ctx.scale(0.5, 2);
    Object.assign(ctx, { filter: "blur(6px)", shadowBlur: 14, shadowColor: "#ff0000", shadowOffsetX: 5, shadowOffsetY: -3, globalAlpha: 0.25,
      globalCompositeOperation: "multiply", letterSpacing: "4px", textAlign: "right", textBaseline: "top" });
    const kirli = durumOf(ctx);
    assert.equal(stilCiz(ctx, ad), TABAN[ad], ad);
    assert.deepEqual(durumOf(ctx), kirli, ad + " çağıranın durumu");
  }
});

test("(1c) rtl ctx (işaret kullanılamaz): tek restore yoluyla yığın dengeli, çıktı aynı", () => {
  const ctx = sahteCtx();
  ctx.direction = "rtl";
  assert.equal(stilCiz(ctx, "editoryal"), TABAN.editoryal);
  assert.equal(ctx.derinlik, 0);
  assert.equal(ctx.direction, "rtl");
});

test("(2) hata atan sahte paket: tek uyarı/kanca, varsayılan çizime düşer, durum ve save derinliği başlangıçta, sonraki stil temiz", () => {
  const bozuk = ad => function (ctx) {
    ctx.save(); ctx.save();
    ctx.filter = "blur(9px)"; ctx.shadowBlur = 30; ctx.shadowColor = "#00ff00"; ctx.globalAlpha = 0.1;
    ctx.globalCompositeOperation = "lighter"; ctx.letterSpacing = "12px"; ctx.translate(400, 400); ctx.rotate(0.7);
    throw new Error("bozuk " + ad);
  };
  const KOTU = { ...PK.neon, ad: "neon", arka: bozuk("arka"), kamera: bozuk("kamera"), efekt: bozuk("efekt"), metinGiris: bozuk("metinGiris"),
    ust: bozuk("ust"), yerlesim() { throw new Error("yerlesim"); }, palet() { throw new Error("palet"); }, yumusat() { throw new Error("yumusat"); } };
  const uyari = [];
  const eskiWarn = console.warn;
  console.warn = (...a) => uyari.push(String(a[0]));
  K.kaydet(KOTU);
  try {
    const ctx = sahteCtx();
    const once = durumOf(ctx);
    const film = FILM.neon;
    let yazi = 0;
    for (const f of kareler(film)) {
      ctx.log.length = 0;
      assert.doesNotThrow(() => M.ciz(ctx, film, f / 30, { w: 1080, h: 1920, kulp: "@smc" }));
      assert.deepEqual(durumOf(ctx), once, "kare " + f);
      yazi += ctx.log.filter(x => x[0] === "fillText").length;
      /* hata sonrası çizimde kancanın bıraktığı filtre/gölge/saydamlık/dönüşüm görünmez */
      for (const x of ctx.log) if (x[0] === "fillText" || x[0] === "fillRect") assert.ok(!/blur\(9px\)|#00ff00|lighter|12px/.test(x.at(-1)), "sızıntı kare " + f + ": " + x.at(-1));
    }
    assert.ok(yazi > 0, "varsayılan yol yazıyı çizmeli");
    const sayi = uyari.length;
    assert.ok(sayi >= 5 && uyari.every(u => u.startsWith("[aivideo] paket kancası hata verdi: neon.")), uyari.join("\n"));
    assert.equal(new Set(uyari).size, sayi, "her kanca için tek uyarı");
    for (const f of kareler(film)) M.ciz(ctx, film, f / 30, { w: 1080, h: 1920 });
    assert.equal(uyari.length, sayi, "tekrar uyarı yok");
    /* aynı ctx'te sonraki stiller temiz */
    for (const ad of ["editoryal", "kurumsal", "sinematik"]) assert.equal(stilCiz(ctx, ad), TABAN[ad], ad);
    assert.deepEqual(durumOf(ctx), once);
  } finally {
    console.warn = eskiWarn;
    K.kaydet(PK.neon);
  }
  assert.equal(K.al("neon"), PK.neon);
  assert.equal(stilCiz(sahteCtx(), "neon"), TABAN.neon, "asıl paket geri");
});

test("(3) geç font: ölçü önbelleği yedek fontla dolar, loadingdone gelince temizlenir; genislik() ctx.font'u geri koyar", async () => {
  /* fontlarHazir() yükleme bitince sürümü artırır (önbellek temiz başlar) */
  assert.equal(DINLEYICI.length, 1, "motor loadingdone dinleyicisini bağladı");
  await M.fontlarHazir();
  fontYuklu = false;
  const film = sablonFilm("kinetik", 1);
  const ciz = () => { const ctx = sahteCtx(); for (const f of kareler(film)) M.ciz(ctx, film, f / 30, { w: 1080, h: 1920 }); return { log: JSON.stringify(ctx.log), olcum: ctx.olcum }; };
  const yedek = ciz();
  assert.ok(yedek.olcum > 0, "yedek fontla ölçüldü");
  const onbellek = ciz();
  assert.equal(onbellek.olcum, 0, "ikinci çizim önbellekten");
  assert.equal(onbellek.log, yedek.log);
  fontYuklu = true;
  assert.equal(ciz().log, yedek.log, "olay gelmeden önbellek (yedek ölçü) kullanılır");
  fontGeldi();
  const yeni = ciz();
  assert.equal(yeni.olcum, yedek.olcum, "font gelince önbellek boşaldı, yeniden ölçüldü");
  assert.notEqual(yeni.log, yedek.log, "yeni ölçüler yerleşimi değiştirir");
  const tekrar = ciz();
  assert.equal(tekrar.olcum, 0);
  assert.equal(tekrar.log, yeni.log);

  /* genislik() ölçerken font yazar; ctx.font çağıranın değerine döner (kanca içinden d.genislik). */
  let gozlem = null;
  K.kaydet({ ...PK.minimal, ad: "minimal", ust(ctx, d) { ctx.font = "700 33px Manrope"; d.genislik(ctx, "ölçü-" + d.kare, 800); gozlem = ctx.font; } });
  try {
    const ctx = sahteCtx();
    M.ciz(ctx, FILM.minimal, 2, { w: 1080, h: 1920 });
    assert.equal(gozlem, "700 33px Manrope");
  } finally { K.kaydet(PK.minimal); fontOlayi(false); /* sonraki testler tabanın (yedek) ölçüleriyle */ }
});

test("(4) ≥5 desenli stil art arda aynı ctx'te: her desen kendi stilinin döşemesi; aynı adı kullanan başka paket ayrı döşeme alır", () => {
  const DESENLI = ["neon", "editoryal", "sinematik", "retro", "organik"];
  const ctx = sahteCtx();
  const sira = [...DESENLI, "kurumsal", ...[...DESENLI].reverse(), "pop", ...DESENLI];
  const gorulen = new Set();
  for (const ad of sira) {
    const kay = stilCiz(ctx, ad);
    assert.equal(kay, TABAN[ad], ad);
    const desenler = ctx.log.filter(x => x[0] === "fillRect" && x.at(-1).includes('"desen"'));
    if (DESENLI.includes(ad)) assert.ok(desenler.length > 0, ad + " desen çizmeli");
    for (const x of desenler) {
      const sahip = /"sahip":"([a-z]*)"/.exec(x.at(-1))[1];
      assert.equal(sahip, ad, ad + " başka stilin döşemesini kullandı (" + sahip + ")");
      gorulen.add(sahip);
    }
  }
  assert.equal(gorulen.size, DESENLI.length);

  /* pop, sinematik'in döşeme adını ('sine-gren', aynı boyut) farklı çiziciyle ister → kendi döşemesi */
  let alinan = null;
  K.kaydet({ ...PK.pop, ad: "pop", ust(c, d) { alinan = d.desen(c, "sine-gren", 128, (x, b) => { x.fillStyle = "#f0f"; x.fillRect(0, 0, b, b); }); } });
  try {
    suankiTarz = "pop";
    M.ciz(ctx, FILM.pop, 2, { w: 1080, h: 1920 });
    suankiTarz = "";
    assert.ok(alinan && alinan.sahip === "pop", JSON.stringify(alinan));
  } finally { K.kaydet(PK.pop); }
  assert.equal(stilCiz(ctx, "sinematik"), TABAN.sinematik, "sinematik kendi greniyle");
});

test("istemci: sessiz catch yok, ilk kare font/logo hazır olunca, proje değişince logo bitmap kapanır", () => {
  const A = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
  const R = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-arayuz.js", import.meta.url), "utf8");
  assert.match(A, /console\.warn\('\[aivideo\] önizleme karesi çizilemedi'/);
  assert.match(A, /if\(!oy\.font\)return;/);
  assert.match(A, /M\.fontlarHazir\(\)\.then\(ilk,ilk\)/);
  assert.match(A, /loadingdone/);
  assert.match(A, /eb!==P\.logoBmp&&typeof eb\.close==='function'/);
  assert.match(R, /\[aivideo\] stil önizlemesi çizilemedi/);
  assert.equal((R.match(/catch \(e\) \{ cizHata\(e\)/g) || []).length, 2, "iki önizleme catch'i uyarır");
  assert.ok(A.split("\n").length <= 900, "aivideo.js ≤900 satır");
});
