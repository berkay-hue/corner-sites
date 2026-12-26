// node --test src/studyo-kvux5.test.mjs — 26.12 Kısa video kvux5: 390 sonuç ilk ekranı + hata/duvar yerleşimi (YOL kvux5). Ağ yok.
// Değişen: studyo-video.css, video.html, en/video.html (yalnız #hata-tekrar sınıfı + ?v). Değişmeyen: studyo-kurgu.css (≤860 ortak .kr-cerceve
// kuralı), studyo-kabuk.js (--brif-h yazımı, brif konusu title'ı), JS, hak/fiyat metinleri.
// (AK-D1) ≤600'de oynatıcı genişliği (100svh − üst çubuk − brif − 340 px) × oran; dikey oynatıcı ≥360 px; tam ekran (.kr-tam) hariç.
//         Ölçüm (390×844): plandaki 300 px üretim sonrası İndir'i alt sekme çubuğunun altında bırakıyordu (794 > 788); 340 px ile 754.
// (AK-C1) ≤768'de .st-brif-konu tek satır (line-clamp 1); tam metin title'da (kabuk) ve çekmecede.
// (GR-C5) kompakt kipte kök scroll-padding-top = üst çubuk + brif + s3 (kvux2'de eklenmişti; Görsel eşi) — korunur.
// (AK-I1) <1024'te hata/duvar görünürken önizleme formun üstünde (order:-1, Görsel gkux6 eşi); kompakt kipte değil.
// (AK-I2) #d-duvar .cikis çerçevesiz + üst çizgi (Görsel eşi); duvar metinleri ve fiyat aynen.
// (AK-I3) #hata-tekrar btn-ana → btn-cizgi (etiket aynı; sayfanın tek amberi bandın birincili).
// (GR-G1) #d-hata .st-hata-alt sola hizalı, dikeyde ortalı (Görsel eşi).
// ?v: studyo-video.css f29 (video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const HAM = oku("assets/studyo-video.css"), VC = temiz(HAM), GC = temiz(oku("assets/studyo-gorsel.css")), KC = temiz(oku("assets/studyo-kurgu.css"));
const K = oku("assets/studyo-kabuk.js");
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

test("AK-D1 ≤600: oynatıcı genişliği üst çubuk + brif + 340 px payla; 360 px taban; tam ekran hariç; vh yedeği", () => {
  const m = medya(VC, "@media (max-width:600px)");
  const sec = V + ".st-onizle .kr-sahne-k .kr-oyn-sar:not(.kr-tam) .kr-cerceve";
  const g = kural(m, sec);
  assert.equal(g, "width:min(100%,calc(max(360px,100vh - var(--st-ust) - var(--brif-h,0px) - 340px) * var(--kr-oran)));width:min(100%,calc(max(360px,100svh - var(--st-ust) - var(--brif-h,0px) - 340px) * var(--kr-oran)))");
  assert.ok(!ustDuzey(VC, sec), "yalnız medya içinde");
  /* 390×844 hesabı: 844 − 48 − 85 (iki satırlı brif) − 340 = 371 ≥ 360 */
  assert.ok(844 - 48 - 85 - 340 >= 360);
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
  assert.equal((VC.match(/order:-1/g) || []).length, 1, "tek istisna");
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
    assert.ok(h.includes(`<div class="st-hata-alt"><button type="button" class="btn btn-cizgi" id="hata-tekrar">${m}</button><p class="st-kod" id="hata-kod"></p></div>`), ad);
    assert.ok(!/class="btn btn-ana" id="hata-tekrar"/.test(h), ad);
    assert.ok(!/id="hata-tekrar"[^>]*(style=|data-ck-birincil)/.test(h), ad);
  }
  /* kabuk düğmenin yalnız metnini/aria-label'ını yazar, sınıfına dokunmaz */
  assert.ok(K.includes("var b=$('#hata-tekrar');b.setAttribute('data-e',h.e);b.removeAttribute('aria-label');"));
  assert.ok(!/#hata-tekrar'\)[^;]*className/.test(K));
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

test("kvux5 ?v: studyo-video.css f29 video TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of SAYFA) {
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-video.css?v=f29">'), ad);
    assert.equal((h.match(/studyo-video\.css\?v=/g) || []).length, 1, ad);
  }
});
