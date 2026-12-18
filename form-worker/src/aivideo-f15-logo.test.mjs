// node --test src/aivideo-f15-logo.test.mjs — F15 §4 logo konumu (Sonda / Otomatik / köşe çakışması, K5 motor logoPay) ve
// §5 renge uyumlu PNG (cihazda saydamlaştırma + palet tonu): aivideo-disa.js saf fonksiyonları, aivideo-motor.js payliAlan,
// aivideo.js bağlantıları (K4 iki seçenek, K6 yeni logo Otomatik, kapak/aktar/yayın aynı karar).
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
const DISA = oku("assets/aivideo-disa.js");

function film() {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  return JSON.parse(JSON.stringify(r.film));
}
/* sahte 2D bağlam: çağrıları sırayla kaydeder */
function sahteCtx() {
  const c = [];
  const k = { c, globalAlpha: 1, fillStyle: "" };
  for (const ad of ["save", "restore", "beginPath", "fill", "fillRect", "drawImage", "roundRect", "rect", "clearRect"]) k[ad] = (...a) => c.push([ad, ...a, k.globalAlpha]);
  return k;
}
/* düz zeminli RGBA dizisi + isteğe bağlı orta kare */
function px(w, h, zemin, ic, icRenk) {
  const p = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, icte = ic && x >= ic[0] && x < ic[2] && y >= ic[1] && y < ic[3], r = icte ? icRenk : zemin;
    p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2]; p[i + 3] = r[3] == null ? 255 : r[3];
  }
  return p;
}

test("logoAyar F15: konum son/oto kabul; renk yalnız 'uyum' yazılır; bozuk konum sol-alt", () => {
  assert.deepEqual(D.LOGO_KONUM_TUM, ["sol-alt", "sag-alt", "sol-ust", "sag-ust", "son", "oto"]);
  assert.deepEqual(D.logoAyar({ boyut: 20, konum: "son" }), { boyut: 20, konum: "son" });
  assert.deepEqual(D.logoAyar({ boyut: 20, konum: "oto", renk: "uyum" }), { boyut: 20, konum: "oto", renk: "uyum" });
  assert.deepEqual(D.logoAyar({ boyut: 20, konum: "sag-alt", renk: "ozgun" }), { boyut: 20, konum: "sag-alt" }, "ozgun yazılmaz (eski kayıtla birebir)");
  assert.deepEqual(D.logoAyar({ konum: "orta", renk: "kirmizi" }), { boyut: 20, konum: "sol-alt" });
  assert.deepEqual(D.LOGO_KONUM, ["sol-alt", "sag-alt", "sol-ust", "sag-ust"], "F9 köşe listesi değişmedi");
});

test("logoKutu: 'son' güvenli alanın ortasında, boyut kaydırıcısından bağımsız; 'oto' kutusuz", () => {
  for (const [w, h] of [[1080, 1920], [1920, 1080], [1080, 1080]]) {
    const G = M.guvenliAlan(w, h);
    const a = D.logoKutu({ w, h }, 400, 200, { boyut: 8, konum: "son" }), b = D.logoKutu({ w, h }, 400, 200, { boyut: 40, konum: "son" });
    assert.deepEqual(a, b, "boyut etkisiz");
    assert.equal(a.konum, "son");
    assert.ok(Math.abs(a.x + a.w / 2 - (G.x + G.w / 2)) < 1e-6 && Math.abs(a.y + a.h / 2 - (G.y + G.h / 2)) < 1e-6, "ortada");
    assert.ok(a.w <= G.w * 0.5 + 1e-6 && a.h <= G.h * 0.35 + 1e-6, "en çok G.w·%50, G.h·%35");
    assert.equal(D.logoKutu({ w, h }, 400, 200, { boyut: 20, konum: "oto" }), null);
  }
});

test("logoSonAralik: son sahne penceresi; uzun sahnede ≤1,5 sn ve kapanış metni en az 1 sn yalnız", () => {
  const f = film(), K = S.sahneKareleri(f, 30), z = K[K.length - 1], T = (z.bas + z.kare) / 30, ss = z.kare / 30;
  const P = D.logoSonAralik(f);
  assert.ok(P && Math.abs(P.son - T) < 1e-9);
  const L = P.son - P.bas;
  if (ss >= 1.6) { assert.ok(L <= 1.5 + 1e-9); assert.ok(ss - L >= 1 - 1e-9); } else assert.ok(L >= 0.6 - 1e-9);
  assert.equal(D.logoSonAralik(null), null);
  assert.equal(D.logoSonAralik({ sahneler: [] }), null);
});

test("logoCiz t ile: 'son' pencere dışında çizmez, içinde zemin levhası + logo; 'oto' kararsız Sonda gibi, kararla köşe", () => {
  const f = film(), P = D.logoSonAralik(f), L = { width: 400, height: 200 };
  let c = sahteCtx();
  assert.equal(D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.bas - 0.5), null, "pencere öncesi");
  assert.equal(c.c.length, 0);
  assert.equal(D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "son" }), null, "t yoksa Sonda çizilmez (eski çağrılar)");
  c = sahteCtx();
  const k = D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "son" }, P.son - 0.01);
  assert.equal(k.konum, "son");
  assert.ok(k.alfa > 0.99, "pencere sonunda tam görünür");
  const fr = c.c.find(x => x[0] === "fillRect");
  assert.deepEqual(fr.slice(1, 5), [0, 0, 1080, 1920], "tam kare levha");
  assert.ok(c.c.some(x => x[0] === "drawImage"));
  c = sahteCtx();
  assert.equal(D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "oto" }, 0.5), null, "kararsız oto → Sonda; film başında görünmez");
  const kk = D.logoCiz(sahteCtx(), L, 1080, 1920, f, { boyut: 20, konum: "oto" }, 0.5, { konum: "sag-ust", levha: [] });
  assert.equal(kk.konum, "sag-ust", "karar köşesi");
  assert.equal(D.logoCiz(sahteCtx(), L, 1080, 1920, f, { boyut: 20, konum: "oto" }), null, "t yok + karar yok → çizilmez");
  assert.equal(D.logoCiz(sahteCtx(), L, 1080, 1920, f, { boyut: 20, konum: "oto" }, undefined, { konum: "sol-alt" }).konum, "sol-alt");
});

test("logoCiz köşe çakışması: karar.levha o sahneyi içeriyorsa logonun arkasına zemin levhası; içermiyorsa yalnız logo", () => {
  const f = film(), L = { width: 400, height: 200 }, K = S.sahneKareleri(f, 30), t0 = (K[0].bas + 3) / 30, t1 = (K[1].bas + 3) / 30;
  const karar = { konum: "sag-alt", levha: [1] };
  let c = sahteCtx();
  D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "sag-alt" }, t1, karar);
  assert.ok(c.c.some(x => x[0] === "roundRect" || x[0] === "rect"), "levha");
  assert.ok(c.c.findIndex(x => x[0] === "fill") < c.c.findIndex(x => x[0] === "drawImage"), "levha logodan önce");
  c = sahteCtx();
  D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "sag-alt" }, t0, karar);
  assert.ok(!c.c.some(x => x[0] === "fill"), "çakışmayan sahnede levha yok");
  c = sahteCtx();
  D.logoCiz(c, L, 1080, 1920, f, { boyut: 20, konum: "sol-alt" }, t1, karar);
  assert.ok(!c.c.some(x => x[0] === "fill"), "karar başka köşenin: levha yok");
});

test("K5 logoPay + motor payliAlan: yalnız açıkça seçili alt köşe; G logonun üstünde biter, tavan G.h·%30", () => {
  const f = film(), L = { width: 400, height: 200 }, G = M.guvenliAlan(1080, 1920);
  for (const kn of ["sol-ust", "sag-ust", "son", "oto"]) assert.equal(D.logoPay(1080, 1920, f, { boyut: 20, konum: kn }, L), null, kn);
  assert.equal(D.logoPay(1080, 1920, f, { boyut: 20, konum: "sol-alt" }, null), null, "logo yok");
  const p = D.logoPay(1080, 1920, f, { boyut: 20, konum: "sag-alt" }, L);
  const k = D.logoKutu({ w: 1080, h: 1920, G }, 400, 200, { boyut: 20, konum: "sag-alt" }, {});
  assert.ok(p && p.alt > 0);
  const G2 = M.payliAlan(G, p);
  assert.ok(Math.abs(G2.y + G2.h - (k.y - 1080 / 100 * 1.5)) < 1e-6, "içerik logonun u·1,5 üstünde biter");
  assert.equal(M.payliAlan(G, null), G, "pay yoksa aynı nesne (çizim birebir eskisi)");
  assert.equal(M.payliAlan(G, { alt: NaN }), G);
  assert.equal(M.payliAlan(G, { alt: -5 }), G);
  assert.ok(Math.abs(M.payliAlan(G, { alt: 99999 }).h - G.h * 0.7) < 1e-6, "tavan %30");
  assert.ok(/const G = payliAlan\(guvenliAlan\(w, h\), olcu\.logoPay\);/.test(oku("assets/aivideo-motor.js")), "motor ciz G'yi paylı alır");
});

test("Otomatik: kutuDoluluk zemin farkını sayar; otoSec sağ üst → sol üst → sağ alt → sol alt, hiçbiri boş değilse 'son'", () => {
  const w = 10, h = 10, zemin = "#102030", p = px(w, h, [16, 32, 48], [5, 0, 10, 5], [250, 250, 250]);
  assert.equal(D.kutuDoluluk(p, w, h, { x: 0, y: 5, w: 5, h: 5 }, zemin), 0);
  assert.equal(D.kutuDoluluk(p, w, h, { x: 5, y: 0, w: 5, h: 5 }, zemin), 1);
  assert.equal(D.kutuDoluluk(p, w, h, { x: 0, y: 0, w: 10, h: 10 }, zemin), 0.25);
  assert.equal(D.kutuDoluluk(null, w, h, { x: 0, y: 0, w: 1, h: 1 }, zemin), 1, "kare yok → dolu");
  const bos = { "sag-ust": 0, "sol-ust": 0, "sag-alt": 0, "sol-alt": 0 };
  assert.equal(D.otoSec([bos, bos]), "sag-ust");
  assert.equal(D.otoSec([bos, { ...bos, "sag-ust": 0.5 }]), "sol-ust", "tüm örneklerde boş olmalı");
  assert.equal(D.otoSec([{ "sag-ust": 1, "sol-ust": 1, "sag-alt": 0.02, "sol-alt": 0 }]), "sag-alt", "eşik ≤ 0,02");
  assert.equal(D.otoSec([{ "sag-ust": 1, "sol-ust": 1, "sag-alt": 1, "sol-alt": 0.03 }]), "son");
  assert.equal(D.otoSec([]), "sag-ust", "ölçüm yoksa ilk köşe (logoOtoKarar boş filmde zaten erken döner)");
});

test("logoOtoKarar: logo yokken ya da Sonda seçiliyken ölçmeden döner; anahtar geri verilir", async () => {
  const f = film();
  assert.deepEqual(await D.logoOtoKarar(f, { oran: "9:16", logo: null, logoAyar: { konum: "oto" }, anahtar: "a1" }), { konum: "son", levha: [], anahtar: "a1" });
  assert.deepEqual(await D.logoOtoKarar(f, { oran: "9:16", logo: { width: 4, height: 2 }, logoAyar: { konum: "son" }, anahtar: "a2" }), { konum: "son", levha: [], anahtar: "a2" });
  assert.deepEqual(await D.logoOtoKarar(f, { oran: "9:16", logo: null, logoAyar: { konum: "sol-alt" } }), { konum: "sol-alt", levha: [], anahtar: null });
});

test("renge uyum: logoArkaPlan saydam / düz renk / düz değil; logoSaydam yalnız kenardan taşar (iç delik korunur)", () => {
  const w = 12, h = 12;
  assert.deepEqual(D.logoArkaPlan(px(w, h, [0, 0, 0, 0], [3, 3, 9, 9], [200, 0, 0]), w, h), { saydam: true });
  assert.deepEqual(D.logoArkaPlan(px(w, h, [255, 255, 255], [3, 3, 9, 9], [200, 0, 0]), w, h), { renk: [255, 255, 255] });
  const k = px(w, h, [255, 255, 255]);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const i = (y * w + x) * 4; k[i] = 0; k[i + 1] = 0; k[i + 2] = 0; }
  assert.deepEqual(D.logoArkaPlan(k, w, h), { renk: [255, 255, 255] }, "tek köşe farklı → kalan 3 köşe düz");
  const kar = px(w, h, [255, 255, 255]);
  [[0, 0], [w - 3, 0], [0, h - 3]].forEach(([x0, y0], j) => { for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + 3; x++) { const i = (y * w + x) * 4; kar[i] = j * 100; kar[i + 1] = 0; kar[i + 2] = 255 - j * 100; } });
  assert.equal(D.logoArkaPlan(kar, w, h), null, "düz değil");
  assert.equal(D.logoArkaPlan(null, w, h), null);
  // beyaz zemin, ortada kırmızı halka, halkanın içi beyaz (iç delik): kenardan dolgu içe geçmez
  const p = px(w, h, [255, 255, 255], [3, 3, 9, 9], [200, 0, 0]);
  for (let y = 5; y < 7; y++) for (let x = 5; x < 7; x++) { const i = (y * w + x) * 4; p[i] = 255; p[i + 1] = 255; p[i + 2] = 255; }
  const o = D.logoSaydam(p, w, h, [255, 255, 255]);
  assert.equal(o[3], 0, "köşe saydam");
  assert.equal(o[(4 * w + 4) * 4 + 3], 255, "halka opak");
  assert.equal(o[(5 * w + 5) * 4 + 3], 255, "iç delik korunur");
  assert.equal(p[3], 255, "girdi değişmez");
});

test("renge uyum: logoRenkUyum zeminde okunan logoya dokunmaz, okunmayanı metin/vurgu tonuna boyar; logoBoya şekli korur", () => {
  const palet = { zemin: "#101820", metin: "#f5f5f5", vurgu: "#ffb71b" };
  const w = 6, h = 6;
  assert.equal(D.logoRenkUyum(px(w, h, [0, 0, 0, 0], [1, 1, 5, 5], [255, 255, 255]), palet), null, "beyaz logo koyu zeminde okunur");
  assert.equal(D.logoRenkUyum(px(w, h, [0, 0, 0, 0], [1, 1, 5, 5], [20, 26, 34]), palet), "#f5f5f5", "koyu logo → metin rengi");
  assert.equal(D.logoRenkUyum(px(w, h, [0, 0, 0, 0], [1, 1, 5, 5], [20, 26, 34]), { zemin: "#101820", metin: "#151b22", vurgu: "#ffb71b" }), "#ffb71b", "metin de okunmuyorsa vurgu");
  assert.equal(D.logoRenkUyum(px(w, h, [0, 0, 0, 0]), palet), null, "tamamen saydam");
  const b = D.logoBoya(px(w, h, [0, 0, 0, 0], [1, 1, 5, 5], [20, 26, 34]), "#f5f5f5", palet.zemin);
  assert.deepEqual(Array.from(b.slice((2 * w + 2) * 4, (2 * w + 2) * 4 + 4)), [245, 245, 245, 255], "logo pikseli tam ton");
  assert.equal(b[3], 0, "saydam piksel saydam kalır");
});

test("logoTuret: 'uyum' değilse özgün aynen; ağ/eval/innerHTML yok, özgün bitmap kapatılmaz", async () => {
  const oz = { width: 10, height: 10 };
  assert.deepEqual(await D.logoTuret(oz, {}, "ozgun"), { bmp: oz, durum: "ozgun" });
  assert.deepEqual(await D.logoTuret(null, {}, "uyum"), { bmp: null, durum: "ozgun" });
  const govde = DISA.slice(DISA.indexOf("async function logoTuret"), DISA.indexOf("/* F11 — ozelAl"));
  assert.ok(!/\.close\(/.test(govde), "logoTuret özgünü kapatmaz");
  assert.ok(!/fetch|XMLHttpRequest|innerHTML|eval\(/.test(govde));
});

test("aivideo.js K4/K6: konum 6 seçenek (Sonda, Otomatik), renk Özgün / Renge uyumlu, ilk logo Otomatik ile başlar", () => {
  assert.ok(JS.includes("'son':['Sonda','At the end','sonda','at the end'],'oto':['Otomatik','Auto','otomatik','automatically']"));
  assert.ok(JS.includes("liste:['sol-ust','sag-ust','sol-alt','sag-alt','son','oto'].map("));
  assert.ok(JS.includes("sinif:'av-logo-renk',deger:o.ayar.renk||'ozgun',liste:[['ozgun',T('Özgün','Original')],['saydam',T('Arka planı kaldır','Remove background')],['uyum',T('Renge uyumlu','Match colours')]]"));
  assert.ok(JS.includes("if(ilk&&o.ilkOto)o.ayarKur({boyut:o.ayar.boyut,konum:'oto',renk:o.ayar.renk});else o.goster();"));
  assert.ok(JS.includes("lg.ilkOto=!P.logo;"), "kayıtlı logolu projede seçili konum korunur");
  assert.ok(JS.includes("byK.hidden=a===LOGO_KONUM_AD.son;"), "Sonda boyut kaydırıcısını gizler");
  assert.ok(JS.includes("renk:o.ayar.renk});deger();"), "boyut değişince renk korunur");
  assert.ok(JS.includes("Logo cihazından çıkmaz.") && JS.includes("Your logo never leaves your device."));
});

test("aivideo.js bağlantı: önizleme = kapak = dışa aktarma = yayın kartı aynı karar ve logo", () => {
  assert.ok(JS.includes("w.SmcAvDisa.logoCiz(cx,P.logoBmp,cv.width,cv.height,P.film,P.logoAyar,oy.t,P.logoKarar)"));
  assert.ok(JS.includes("logoPay:P.logoBmp&&w.SmcAvDisa&&w.SmcAvDisa.logoPay?w.SmcAvDisa.logoPay(cv.width,cv.height,P.film,P.logoAyar,P.logoBmp):null"), "önizleme K5");
  assert.ok(JS.includes("Promise.all([kararAl(),P.turP]).then(function(x){return D.kapak(") && JS.includes("yak:yak.i.checked,logoKarar:x[0]})"), "kapak");
  assert.ok(JS.includes("Promise.all([s==='yok'?null:sesHazirla(film),kararAl(),P.turP]).then(function(x){var buf=x[0];sesBuf=buf;anl.logoKarar=x[1];anl.logo=P.logoBmp;"), "aktar");
  assert.ok(JS.includes("yak:yak.i.checked,logoKarar:x[1],sinyal:sin,"), "aktar karar");
  assert.ok(JS.includes("logo:anl.logo,logoAyar:anl.logoAyar,yak:anl.yak,logoKarar:anl.logoKarar}"), "yayın kartı");
  assert.ok(JS.includes("logoBmp:o.logoBmp||null,logoBmpOz:o.logoBmp||null,logoKarar:null,"), "özgün ayrı tutulur");
  assert.ok(JS.includes("&&!(FL&&FL.bmp===eb)"), "formdaki logo bitmapi kapatılmaz");
  assert.ok(/function kararAl\(arka\)\{[^\n]*p\.logoAyar\.konum==='son'\)return Promise\.resolve\(null\)/.test(JS), "Sonda ölçülmez");
  assert.ok(/function turet\(\)\{[^\n]*D\.logoTuret\(b,pa,rr\)/.test(JS), "türetim özgünden");
  assert.ok(JS.includes("OZN.sonra();logoTaze()}") && JS.includes("sahneListe();logoTaze();cizKare();"), "film değişince ve açılışta tazelenir");
});

test("aivideo.js durum satırı: Otomatik sonucu, köşe çakışma önerisi, renk uyumu sonucu TR/EN", () => {
  for (const s of ["Otomatik: köşeler dolu, logo sonda.", "Auto: corners are busy, logo at the end.", "Seçili köşe bazı sahnelerde içerikle çakışıyor; Otomatik ya da Sonda önerilir.",
    "The chosen corner overlaps content in some scenes; Auto or At the end is recommended.", "Logonun arka planı düz değil; özgün haliyle kullanılıyor.", "Logo paletin rengine boyandı.",
    "Otomatik: yer video oluşunca seçilir.", "Renge uyum video açılınca uygulanır."]) assert.ok(JS.includes(s), s);
  assert.ok(JS.includes("durum.textContent=o.blob?logoDurum(o):'';"));
});

/* F15 inceleme düzeltmeleri: kenar yumuşatmalı logo, saydam köşe sınırı, Otomatik karar gidiş-dönüşü, Geliştir özgün logo */
/* beyaz zeminde 20×20, ortada 8×8 mürekkep; 1 px %50 ve 1 px %14 kenar yumuşatması; detay → gövdede 2×4 beyaz yazı */
function yumusak(murekkep, detay) {
  const w = 20, h = 20, p = new Uint8ClampedArray(w * h * 4), kar = t => murekkep.map(c => Math.round(c * t + 255 * (1 - t)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = [255, 255, 255];
    if (x >= 6 && x < 14 && y >= 6 && y < 14) v = murekkep; else if (x >= 5 && x < 15 && y >= 5 && y < 15) v = kar(0.5); else if (x >= 4 && x < 16 && y >= 4 && y < 16) v = kar(0.14);
    if (detay && x >= 9 && x < 11 && y >= 8 && y < 12) v = [255, 255, 255];
    const i = (y * w + x) * 4; p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; p[i + 3] = 255;
  }
  return { p, w, h };
}
const pk = (q, w, x, y) => Array.from(q.slice((y * w + x) * 4, (y * w + x) * 4 + 4));

test("renge uyum (inceleme 1/3): kenar yumuşatmalı siyah logo koyu palette gövdesiyle boyanır, açık hale kalmaz", () => {
  const palet = { zemin: "#101820", metin: "#f5f5f5", vurgu: "#ffb71b" };
  const { p, w, h } = yumusak([0, 0, 0]);
  const a = D.logoArkaPlan(p, w, h);
  assert.deepEqual(a, { renk: [255, 255, 255] });
  const s = D.logoSaydam(p, w, h, a.renk);
  assert.deepEqual(pk(s, w, 7, 7), [0, 0, 0, 255], "gövde aynen");
  const k50 = pk(s, w, 5, 10), k14 = pk(s, w, 4, 10);
  assert.ok(k50[0] <= 2 && Math.abs(k50[3] - 128) <= 3, "%50 kenar: mürekkep rengi, yarı alfa " + k50);
  assert.ok(k14[0] <= 4 && k14[3] > 20 && k14[3] < 50, "%14 kenar: mürekkep rengi, düşük alfa " + k14);
  assert.equal(pk(s, w, 0, 0)[3], 0, "zemin saydam");
  const ton = D.logoRenkUyum(s, palet);
  assert.equal(ton, "#f5f5f5");
  const b = D.logoBoya(s, ton, palet.zemin);
  assert.deepEqual(pk(b, w, 7, 7), [245, 245, 245, 255], "gövde tam opak boyanır (eski hata: ~%21)");
  assert.ok(pk(b, w, 5, 10)[3] < 140, "kenar gövdeden opak değil (eski hata: kenar halkası 255)");
  assert.ok(pk(b, w, 4, 10)[3] < 60);
});

test("renge uyum (inceleme 1/3): sarı logoda 'saydam' yolu hale bırakmaz; koyu logodaki beyaz iç yazı boyamada saydamlaşır", () => {
  const palet = { zemin: "#101820", metin: "#f5f5f5", vurgu: "#ffb71b" };
  const sari = yumusak([255, 200, 0]), s = D.logoSaydam(sari.p, sari.w, sari.h, [255, 255, 255]);
  for (const [x, y] of [[5, 10], [4, 10]]) {
    const v = pk(s, sari.w, x, y);
    assert.ok(v[0] >= 250 && Math.abs(v[1] - 200) <= 4 && v[2] <= 4, "kenar rengi mürekkep (açık hale yok) " + v);
  }
  assert.equal(D.logoRenkUyum(s, palet), null, "sarı koyu zeminde okunur → boyama yok");
  const yz = yumusak([0, 0, 0], true), s2 = D.logoSaydam(yz.p, yz.w, yz.h, [255, 255, 255]);
  assert.deepEqual(pk(s2, yz.w, 9, 9), [255, 255, 255, 255], "iç yazı (dolgu dışı) saydamlaşmaz");
  const b = D.logoBoya(s2, "#f5f5f5", palet.zemin);
  assert.equal(pk(b, yz.w, 7, 7)[3], 255, "gövde opak");
  assert.equal(pk(b, yz.w, 9, 9)[3], 0, "gövdeden çok farklı iç yazı saydam (şekil korunur)");
});

test("renge uyum (inceleme 4): saydam PNG'de iki ya da tek köşe saydamsa 'saydam'", () => {
  const w = 12, h = 12, p = px(w, h, [0, 0, 0, 0]);
  for (let y = 6; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; p[i] = 20; p[i + 1] = 26; p[i + 2] = 34; p[i + 3] = 255; }
  assert.deepEqual(D.logoArkaPlan(p, w, h), { saydam: true }, "alt iki köşeye uzanan geniş logo");
  const t = px(w, h, [0, 0, 0, 0]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x + y >= 5) { const i = (y * w + x) * 4; t[i] = (x * 40) % 256; t[i + 1] = (y * 60) % 256; t[i + 2] = 90; t[i + 3] = 255; }
  assert.deepEqual(D.logoArkaPlan(t, w, h), { saydam: true }, "tek saydam köşe, kalan köşeler düz değil");
});

test("logoOtoKarar (inceleme puan 2): sırası gelince gecerli() yanlışsa ölçmeden null", async () => {
  const f = film();
  assert.equal(await D.logoOtoKarar(f, { oran: "9:16", logo: { width: 4, height: 2 }, logoAyar: { konum: "oto" }, anahtar: "a", gecerli: () => false }), null);
});

/* aivideo.js'den logoYenile/kararAl/turet/logoTaze gerçek kodu: sahte P ve SmcAvDisa ile çalıştırılır */
function kararOrtam() {
  const bas = JS.indexOf("function logoYenile(p)"), son = JS.indexOf("function logoTaze(){");
  assert.ok(bas > 0 && son > bas);
  const kod = JS.slice(bas, son);
  const cagri = [], yenile = [];
  const w = { SmcAvDisa: { logoOtoKarar: (film, o) => { cagri.push(o); return Promise.resolve().then(() => (o.gecerli && !o.gecerli() ? null : { konum: "sag-ust", levha: [], anahtar: o.anahtar })); } } };
  const ortam = { P: null, oy: null };
  const f = new Function("w", "PL", "ortam", "yenile", "var P,oy=null;" + kod.replace("function logoYenile(p){if(P!==p)return;", "function logoYenile(p){if(P!==p)return;yenile.push(p.logoKarar);") +
    ";return {kararAl:kararAl,setP:function(x){P=x},getP:function(){return P}}");
  return { ...f(w, null, ortam, yenile), cagri, yenile };
}

test("kararAl (inceleme puan 1): Otomatik → Sonda → Otomatik ve aynı ölçülü yeni logo eski sonucu takılı bırakmaz", async () => {
  const o = kararOrtam(), P = { film: { sahneler: [1] }, oran: "9:16", logoAyar: { boyut: 20, konum: "oto" }, logoBmpOz: { width: 4, height: 2 }, logoKarar: null };
  o.setP(P);
  await o.kararAl(1);
  assert.equal(P.logoKarar && P.logoKarar.konum, "sag-ust");
  assert.equal(o.cagri.length, 1);
  // ayarDegisti/degisti sıfırlamadan logoKarar null kalsa bile önbellekten dönüşte yeniden uygulanır
  P.logoKarar = null;
  const k = await o.kararAl(1);
  assert.equal(k.konum, "sag-ust");
  assert.equal(P.logoKarar && P.logoKarar.konum, "sag-ust", "önbellekten dönen sonuç yeniden uygulanır");
  assert.equal(o.cagri.length, 1, "aynı anahtarda yeniden ölçülmez");
  // aynı ölçülü yeni logo: sayaç anahtarı değiştirir
  P.lgN = 1; P.kararA = ""; P.kararP = null; P.logoKarar = null;
  await o.kararAl(1);
  assert.equal(o.cagri.length, 2, "yeni logo yeniden ölçülür");
  assert.notEqual(o.cagri[0].anahtar, o.cagri[1].anahtar);
  assert.ok(JS.includes("P.logoKarar=lg.karar=null;P.kararA='';P.kararP=null;P.lgN=(P.lgN||0)+1;P.turA=null;degisti(true)}"), "logo değişince sıfırlanır");
  assert.ok(JS.includes("if(ek!==P.logoAyar.konum){P.logoKarar=lg.karar=null;P.kararA='';P.kararP=null;lg.goster()}"), "konum değişince sıfırlanır");
});

test("kararAl (inceleme puan 2): arka plan isteği eskiyince atlanır, kapak/dışa aktarmanın beklediği ölçüm atlanmaz", async () => {
  const o = kararOrtam(), P = { film: { sahneler: [1] }, oran: "9:16", logoAyar: { boyut: 20, konum: "oto" }, logoBmpOz: { width: 4, height: 2 }, logoKarar: null };
  o.setP(P);
  const a1 = o.kararAl(1);
  P.film = { sahneler: [1, 2] };
  const a2 = o.kararAl(1);
  assert.equal(await a1, null, "eski arka plan ölçümü atlandı");
  assert.equal((await a2).konum, "sag-ust");
  P.film = { sahneler: [3] };
  const k1 = o.kararAl();
  P.film = { sahneler: [4] };
  o.kararAl(1);
  assert.equal((await k1).konum, "sag-ust", "kapak/aktar isteği anahtar eskise de ölçülür");
  assert.ok(JS.includes("zKarar=setTimeout(function(){kararAl(1)},600)}"), "zamanlayıcı arka plan isteği");
});

test("Geliştir/Benzer (inceleme 2): çocuk proje türetilmiş değil özgün logoyu alır", () => {
  assert.ok(JS.includes("logo:pp.logo,logoBmp:pp.logoBmpOz||pp.logoBmp,logoAyar:pp.logoAyar,parca:pp.parca,"), "Geliştir");
  assert.ok(JS.includes("if(t&&(t.logoBmpOz||t.logoBmp))go(t.logoBmpOz||t.logoBmp);"), "Benzerini yap");
});
