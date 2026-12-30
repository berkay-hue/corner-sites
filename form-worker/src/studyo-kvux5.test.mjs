// node --test src/studyo-kvux5.test.mjs — 26.12 Kısa video kvux5: 390 sonuç ilk ekranı + hata/duvar yerleşimi (YOL kvux5). Ağ yok.
// Değişen: studyo-video.css, video.html, en/video.html (yalnız #hata-tekrar sınıfı + ?v). Değişmeyen: studyo-kurgu.css (≤860 ortak .kr-cerceve
// kuralı), studyo-kabuk.js (--brif-h yazımı, brif konusu title'ı), JS, hak/fiyat metinleri.
// (AK-D1) ≤600'de oynatıcı genişliği (100svh − üst çubuk − brif − 360 px) × oran; dikey oynatıcı ≥360 px; tam ekran (.kr-tam) hariç.
//         Ölçüm (390×844): plandaki 300 px üretim sonrası İndir'i alt sekme çubuğunun altında bırakıyordu (794 > 788); 340 px ile 754.
// (AK-C1) ≤768'de .st-brif-konu tek satır (line-clamp 1); tam metin title'da (kabuk) ve çekmecede.
// (GR-C5) kompakt kipte kök scroll-padding-top = üst çubuk + brif + s3 (kvux2'de eklenmişti; Görsel eşi) — korunur.
// (AK-I1) <1024'te hata/duvar görünürken önizleme formun üstünde (order:-1, Görsel gkux6 eşi); kompakt kipte değil.
// (AK-I2) #d-duvar .cikis çerçevesiz + üst çizgi (Görsel eşi); duvar metinleri ve fiyat aynen.
// (AK-I3) #hata-tekrar btn-ana → btn-cizgi (etiket aynı; sayfanın tek amberi bandın birincili). İnceleme 1: data-birincil-yedek; tam kipte
//         .st-uret önce gelir, kompakt kipte (#uret çekmecede) ya da #uret pasifken "Tekrar dene" sayfanın tek birincili olur.
// İnceleme 4: kabuk <1024'te kart başlığına kaydırır; başlığın scroll-margin-top'u kart üst boşluğu + simge + aralık (kart kesik kalmaz).
// İnceleme 8: ≤600 payı --kr-pay değişkeninde (340 px; kv2ux1'den beri 360 px, Geçmiş'ten açılışta da İndir ilk ekranda).
// (GR-G1) #d-hata .st-hata-alt sola hizalı, dikeyde ortalı (Görsel eşi).
// ?v: studyo-video.css f33 (video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const HAM = oku("assets/studyo-video.css"), VC = temiz(HAM), GC = temiz(oku("assets/studyo-gorsel.css")), KC = temiz(oku("assets/studyo-kurgu.css"));
const K = oku("assets/studyo-kabuk.js"), PJ = oku("assets/panel.js");
const TR = oku("video.html"), EN = oku("en/video.html");
const SAYFA = [["tr", TR], ["en", EN]];
const V = 'body[data-studyo="video"] #icerik ';

function kural(css, secici) {
  const i = css.indexOf(secici + "{");
  assert.ok(i >= 0, "kural yok: " + secici);
  return css.slice(i + secici.length + 1, css.indexOf("}", i));
}
/* aynı başlıklı bütün @media bloklarının iç gövdeleri */
function medya(css, bas) {
  const sonuc = [];
  for (let k = css.indexOf(bas); k >= 0; k = css.indexOf(bas, k + 1)) {
    const j = css.indexOf("{", k); let der = 0;
    for (let m = j; m < css.length; m++) { if (css[m] === "{") der++; else if (css[m] === "}" && --der === 0) { sonuc.push(css.slice(j + 1, m)); break; } }
  }
  return sonuc.join("\n");
}
/* blok dışında (üst düzeyde) duran kural mı: önündeki açık parantez sayısı 0 */
function ustDuzey(css, secici) {
  const i = css.indexOf(secici + "{"); assert.ok(i >= 0, "kural yok: " + secici);
  let der = 0; for (let k = 0; k < i; k++) { if (css[k] === "{") der++; else if (css[k] === "}") der--; }
  return der === 0;
}

test("AK-D1 ≤600: oynatıcı genişliği üst çubuk + brif + --kr-pay (kv2ux1: 360 px) payla; 360 px taban; tam ekran hariç; vh yedeği", () => {
  const m = medya(VC, "@media (max-width:600px)");
  const sec = V + ".st-onizle .kr-sahne-k .kr-oyn-sar:not(.kr-tam) .kr-cerceve";
  const g = kural(m, sec);
  assert.equal(g, "--kr-pay:360px;width:min(100%,calc(max(360px,100vh - var(--st-ust) - var(--brif-h,0px) - var(--kr-pay)) * var(--kr-oran)));width:min(100%,calc(max(360px,100svh - var(--st-ust) - var(--brif-h,0px) - var(--kr-pay)) * var(--kr-oran)))");
  assert.ok(!ustDuzey(VC, sec), "yalnız medya içinde");
  assert.equal((m.match(/--kr-pay:360px/g) || []).length, 1, "pay tek yerde");
  assert.ok(!/- 360px\)/.test(g), "ham pay yok, değişken kullanılır");
  /* ortak ≤860 kuralı ve tam ekran kuralı değişmez */
  assert.ok(KC.includes("@media (max-width:860px){\n  .kr-sahne-k{padding:var(--s3)}\n  .kr-cerceve{width:min(100%,calc(max(50vh,100vh - var(--s-px220)) * var(--kr-oran)));width:min(100%,calc(max(50svh,100svh - var(--s-px220)) * var(--kr-oran)))}"));
  assert.ok(KC.includes(".kr-oyn-sar.kr-tam .kr-cerceve{width:min(100%,calc((100vh - var(--s-px96)) * var(--kr-oran)));width:min(100%,calc((100dvh - var(--s-px96)) * var(--kr-oran)));align-self:center}"));
  /* --brif-h kabukta ResizeObserver ile yazılıyor */
  assert.ok(K.includes("new ResizeObserver(function(){root.style.setProperty('--brif-h',(brifEl.offsetHeight||0)+'px')}).observe(brifEl);"));
});

test("AK-C1 ≤768: brif konusu tek satır (line-clamp), tam metin title'da", () => {
  const m = medya(VC, "@media (max-width:768px)");
  assert.equal(kural(m, V + ".st-brif-konu"), "display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;line-clamp:1;overflow:hidden;white-space:normal;overflow-wrap:anywhere");
  /* üst düzey kural (46ch, 13 px) aynen; ≤768 kuralı onu ezer, A8 sarma kuralı (≤860, düşük özgüllük) bu sayfada tek satıra iner */
  assert.ok(VC.includes(V + ".st-brif-konu{flex:0 1 auto;min-width:0;max-width:46ch;font:var(--w-600) var(--ck-fs-13)/var(--ck-lh-13) var(--govde)}"));
  assert.ok(K.includes("kn.title=kt||'';"), "tam konu title'da");
  assert.ok(K.includes("var kn=el('p','st-brif-konu');kn.id='brif-konu';"));
});

test("GR-C5 kompakt kipte kaydırma payı üst çubuk + brif + s3 (Görsel eşi; kvux2 kuralı korunur)", () => {
  const pay = "scroll-padding-top:calc(var(--st-ust,48px) + var(--brif-h,0px) + var(--s3))";
  assert.equal(kural(VC, ':root:has(>body[data-studyo="video"][data-kip="kompakt"])'), pay);
  assert.ok(ustDuzey(VC, ':root:has(>body[data-studyo="video"][data-kip="kompakt"])'));
  assert.equal(kural(GC, ":root:has(>body[data-studyo=gorsel][data-kip=kompakt])"), pay);
});

test("AK-I1 <1024: hata/duvar görünürken önizleme formun üstünde; kompakt kipte değil; ≥1024 düzeni aynı", () => {
  const sec = 'body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara>.st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden]))';
  assert.equal(kural(medya(VC, "@media (max-width:1023px)"), sec), "order:-1");
  assert.ok(!ustDuzey(VC, sec));
  /* ikinci istisna kaux8g: aynı yer, duvar gelene dek (yalnız data-gs-duvar işareti varken) */
  const isk = 'html[data-gs-duvar] body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik .st-izgara>.st-onizle:has(>#d-duvar[hidden])';
  assert.equal(kural(medya(VC, "@media (max-width:1023px)"), isk), "order:-1;position:relative");
  assert.equal((VC.match(/order:-1/g) || []).length, 2, "iki istisna");
  /* Görsel eşi */
  assert.ok(GC.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}"));
  /* hata ve duvar kartları önizlemenin doğrudan çocukları (seçici >) */
  for (const [ad, h] of SAYFA) {
    const o = h.indexOf('<div class="st-onizle"'), s = h.indexOf('<div class="st-sonuc" id="d-sonuc" hidden>');
    for (const id of ["d-hata", "d-duvar"]) { const i = h.indexOf(`<div class="st-yuzey st-durum-k" id="${id}" hidden>`); assert.ok(i > o && i > s, ad + " " + id); }
  }
});

test("AK-I2 duvar çıkışları çerçevesiz, üst çizgili (Görsel eşi); metin ve fiyat aynen", () => {
  const g = "padding:var(--s3) 0 0;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent;box-shadow:none";
  assert.equal(kural(VC, V + "#d-duvar .cikis"), g);
  assert.equal(kural(GC, "body[data-studyo=gorsel] #d-duvar .cikis"), g);
  assert.ok(!VC.includes(V + "#d-duvar .cikis{border-radius:var(--ck-r-lg);box-shadow:none}"), "eski kart görünümü kalktı");
  assert.equal((VC.match(/#d-duvar \.cikis\{/g) || []).length, 1);
  assert.ok(TR.includes('<h3 class="cikis-baslik" id="c-bekle" tabindex="-1">Hesaplı sürüm için bekleme listesi</h3>'));
  assert.ok(TR.includes('<h3 class="cikis-baslik" id="c-biz" tabindex="-1">Ekipten teklif al</h3>'));
  assert.ok(TR.includes('<p><button type="button" class="btn btn-cizgi" data-teklif="limit">Teklif al</button></p>'));
  assert.equal((TR.match(/<section class="cikis sheet"/g) || []).length, 2);
  assert.equal((EN.match(/<section class="cikis sheet"/g) || []).length, 2);
});

test("AK-I3 #hata-tekrar çizgili (btn-cizgi), etiket aynı; sayfada btn-ana sayısı bir azaldı", () => {
  for (const [ad, h, m] of [["tr", TR, "Tekrar dene"], ["en", EN, "Try again"]]) {
    assert.ok(h.includes(`<div class="st-hata-alt"><button type="button" class="btn btn-cizgi" id="hata-tekrar" data-birincil-yedek>${m}</button><p class="st-kod" id="hata-kod"></p></div>`), ad);
    assert.equal((h.match(/data-birincil-yedek/g) || []).length, 1, ad + ": sayfada tek yedek");
    assert.ok(!/class="btn btn-ana" id="hata-tekrar"/.test(h), ad);
    assert.ok(!/id="hata-tekrar"[^>]*(style=|data-ck-birincil)/.test(h), ad);
  }
  /* kabuk düğmenin yalnız metnini/aria-label'ını yazar, sınıfına dokunmaz */
  assert.ok(K.includes("var b=$('#hata-tekrar');b.setAttribute('data-e',h.e);b.removeAttribute('aria-label');"));
  assert.ok(!/#hata-tekrar'\)[^;]*className/.test(K));
});

/* panel.js işaretleyicisi (smcBirincil) sahte DOM'da: sınıf ve öznitelikler HTML'deki gibi */
class E {
  constructor(cls, a = {}, o = {}) { this.className = cls; this.a = { ...a }; this.gorunur = o.gorunur !== false; this.formda = !!o.formda; this.ad = o.ad || cls; this.disabled = false; }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), add: (c) => { if (!s.className.split(/\s+/).includes(c)) s.className += " " + c; }, remove: (c) => { s.className = s.className.split(/\s+/).filter((x) => x !== c).join(" "); } }; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.a, k); }
  getAttribute(k) { return this.hasAttribute(k) ? this.a[k] : null; }
  setAttribute(k, v) { this.a[k] = String(v); }
  removeAttribute(k) { delete this.a[k]; }
  closest(s) { return !this.gorunur && /\[hidden\]/.test(s) ? {} : null; }
  getClientRects() { return this.gorunur ? [{}] : []; }
}
function isaretle(ogeler) {
  const bas = PJ.indexOf("(function(){\n  'use strict';\n  if(window.smcBirincil)return;");
  assert.ok(bas > 0, "panel.js işaretleyici bloğu");
  const eslesir = (x, s) => {
    if (s === ".st-uret") return x.classList.contains("st-uret");
    if (s === ".btn-ana") return x.classList.contains("btn-ana");
    if (s === "[data-birincil]") return x.hasAttribute("data-birincil");
    if (s === "[data-birincil-yedek]") return x.hasAttribute("data-birincil-yedek");
    if (s === "[data-ck-birincil]") return x.hasAttribute("data-ck-birincil");
    if (s === 'form [type="submit"]') return x.getAttribute("type") === "submit" && x.formda;
    throw new Error("seçici: " + s);
  };
  const ic = { querySelectorAll: (s) => ogeler.filter((x) => eslesir(x, s)) };
  const w = { addEventListener() {} };
  const d = { readyState: "complete", hidden: false, querySelector: (s) => (s === "main#icerik" ? ic : null), addEventListener() {} };
  vm.runInNewContext(PJ.slice(bas), { window: w, document: d });
  const b = w.smcBirincil();
  return { b: b && b.ad, n: ogeler.filter((x) => x.hasAttribute("data-ck-birincil")).length };
}
function dugmeler({ gorunum, kompakt = false, uretPasif = false }) {
  /* kompakt kipte #uret "Konu ve ayarlar" çekmecesinde: kapalıyken çizilmez */
  const uret = new E("st-uret", { type: "submit", ...(uretPasif ? { "aria-disabled": "true" } : {}) }, { formda: true, gorunur: !kompakt, ad: "Video taslağı yaz" });
  const tekrar = new E("btn btn-cizgi", { "data-birincil-yedek": "" }, { gorunur: gorunum === "hata", ad: "Tekrar dene" });
  const sonTaslak = new E("btn btn-cizgi", {}, { gorunur: gorunum === "hata" && kompakt, ad: "Son taslağa dön" });
  const indir = new E("btn btn-ana kr-indir-d", {}, { gorunur: gorunum === "sonuc", ad: "İndir" });
  return [uret, tekrar, sonTaslak, indir];
}

test("İnceleme 1: tek birincil — tam kipte hata: formun düğmesi; kompakt kipte ya da #uret pasifken hata: Tekrar dene; sonuçta İndir yedekten önce", () => {
  assert.ok(PJ.includes("var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type=\"submit\"]','[data-birincil-yedek]'];"), "panel.js sırası aynı");
  assert.deepEqual(isaretle(dugmeler({ gorunum: "hata" })), { b: "Video taslağı yaz", n: 1 }, "tam kip: çizgili Tekrar dene amber olmaz");
  assert.deepEqual(isaretle(dugmeler({ gorunum: "hata", kompakt: true })), { b: "Tekrar dene", n: 1 }, "kompakt kip: hata ekranı birincilsiz kalmaz");
  assert.deepEqual(isaretle(dugmeler({ gorunum: "hata", uretPasif: true })), { b: "Tekrar dene", n: 1 }, "#uret pasif");
  assert.deepEqual(isaretle(dugmeler({ gorunum: "sonuc", kompakt: true })), { b: "İndir", n: 1 }, "gizli kartın yedeği aday değil");
  assert.deepEqual(isaretle(dugmeler({ gorunum: "bos" })), { b: "Video taslağı yaz", n: 1 });
});

test("İnceleme 4: hata/duvar başlığının kaydırma payı kart üst boşluğu + simge + aralık (kart üst çubuğun altında kesik kalmaz)", () => {
  for (const r of [V + "#d-hata>h2{scroll-margin-top:calc(var(--s6b) + var(--s8) + var(--s2b))}", V + "#d-duvar>h2{scroll-margin-top:calc(var(--s6) + var(--s8) + var(--s3))}"]) {
    assert.equal(VC.split(r).length, 2, "tek kural: " + r);
    assert.ok(ustDuzey(VC, r.slice(0, r.indexOf("{"))), "üst düzeyde (her genişlikte)");
  }
  /* bileşenler: kartın üst boşluğu, simge (studyo.css .st-simge --s8) ve kart aralığı */
  assert.ok(VC.includes(V + "#d-hata{width:100%;max-width:460px;min-height:0;margin:auto;padding:var(--s6b);gap:var(--s2b);"));
  assert.ok(VC.includes(V + "#d-duvar{width:100%;max-width:920px;min-height:0;margin:auto;padding:var(--s6);"));
  const SC = temiz(oku("assets/studyo.css"));
  assert.ok(SC.includes(".st-durum-k{align-items:center;gap:var(--s3);"));
  assert.ok(SC.includes(".st-simge{width:var(--s8);height:var(--s8);"));
  /* kabuk <1024'te başlığa start ile kaydırır (scroll-margin uygulanır) */
  assert.ok(K.includes("if(d.activeElement===he&&window.innerWidth<=1023&&he.scrollIntoView)he.scrollIntoView({block:'start'"));
});

test("GR-G1 hata kartında eylem satırı sola hizalı (çekirdekteki ortalama kalkar), Görsel eşi", () => {
  assert.equal(kural(VC, V + "#d-hata .st-hata-alt"), "width:100%;margin-top:var(--s1b)");
  const i = VC.indexOf(V + "#d-hata .st-hata-alt{justify-content:flex-start;align-items:center}");
  assert.ok(i > VC.indexOf(V + "#d-hata .st-hata-alt{width:100%"), "ilk kuraldan sonra");
  assert.ok(GC.includes("body[data-studyo=gorsel] #d-hata .st-hata-alt{justify-content:flex-start;align-items:center}"));
});

test("kvux5 kapsam: kvux2/kvux3 kuralları yerinde; satır içi stil yok", () => {
  assert.ok(VC.includes('body[data-studyo="video"] #icerik #form :is(.vd-bant,.vd-akis){display:contents}'), "kvux3 bant");
  assert.ok(VC.includes('body[data-studyo="video"] #icerik #form .vd-ornek-serit{display:none}'), "kvux3 şerit");
  assert.ok(VC.includes("scroll-margin:calc(var(--st-ust) + var(--s3)) 0 var(--s9) 0"), "kvux2 yayın kartı");
  for (const [ad, h] of SAYFA) assert.ok(!/id="(hata-tekrar|d-hata|d-duvar)"[^>]*style=/.test(h), ad);
  assert.ok(HAM.includes("kvux5 (AK-D1)") && HAM.includes("kvux5 (AK-I1"), "açıklamalar");
});

test("kvux5 ?v: studyo-video.css f33 video TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of SAYFA) {
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-video.css?v=f44">'), ad);
    assert.equal((h.match(/studyo-video\.css\?v=/g) || []).length, 1, ad);
  }
});
