/* tas2 (tasarim1 yön B "Sahne önde"): Görsel ve karusel stüdyosu solda büyük slayt, sağda tek ayar paneli; ortak sahne
   katmanı assets/tasarim-sahne.{js,css}. Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const temiz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const HTML = { tr: oku("gorsel.html"), en: oku("en/visual.html") }, GC = temiz(oku("assets/studyo-gorsel.css"));
const TS = temiz(oku("assets/tasarim-sahne.css")), JS = oku("assets/tasarim-sahne.js"), MD = oku("assets/studyo-medya.js");
const KE = oku("assets/studyo-kurgu-ek.js"), K = oku("assets/studyo-kurgu.js"), KC = temiz(oku("assets/studyo-kurgu.css"));
const F = "body[data-studyo=gorsel] #icerik#icerik #form #gs-uzunluk ";
const kural = (c, sec) => { const i = c.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return c.slice(i + sec.length + 1, c.indexOf("}", i)); };
const parca = (h, a, b) => { const i = h.indexOf(a), j = h.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return h.slice(i, j); };
const boya = (h) => parca(h, 'id="ts-sahne"', 'id="gs-bos-h"');

test("tas2 kuruluş: sahne boş durumun ilk parçası, form ızgaranın doğrudan çocuğu; ortak katman motordan ve studyo-gorsel.css'ten sonra (TR + EN)", () => {
  for (const [d, h] of Object.entries(HTML)) {
    assert.match(h, /id="d-bos">\s*<section class="ts-sahne" id="ts-sahne" data-tur="gorsel"/, d);
    assert.match(h, /class="[^"]*\bst-izgara\b[^"]*"[^>]*>\s*(<!--[\s\S]*?-->\s*)?<form[^>]*id="form"/, d);
    assert.ok(h.indexOf("assets/tasarim-sahne.css") > h.indexOf("assets/studyo-gorsel.css"), d);
    assert.ok(h.indexOf("assets/tasarim-sahne.js") > h.indexOf("assets/studyo-motor.js"), d);
  }
  const id = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(id(HTML.tr), id(HTML.en));
});
test("tas2 örnek dürüst ve kendi dilinde: etiket, düğme adları ve tuval adı TR + EN; EN sayfada Türkçe harf yok", () => {
  const t = boya(HTML.tr), e = boya(HTML.en);
  assert.match(t, /class="ts-etiket">Örnek</); assert.match(e, /class="ts-etiket">Sample</);
  assert.match(t, /aria-label="Önceki slayt"/); assert.match(e, /aria-label="Previous slide"/);
  assert.match(t, /aria-label="Sonraki slayt"/); assert.match(e, /aria-label="Next slide"/);
  assert.doesNotMatch(e, /[çğıöşüÇĞİÖŞÜ]/);
  assert.ok(JS.includes("Örnek Marka") && JS.includes("Sample Brand"), "uydurma gerçek marka yok");
  for (const h of [t, e]) { assert.doesNotMatch(h, / style="|<img|<video/); assert.equal((h.match(/<canvas/g) || []).length, 1); }
});
test("tas2 slayt sayısı: destenin kalınlığı seçilen adet kadar; üç eş sütun, seçili alt çizgiyle; adı ve değeri aynı", () => {
  assert.match(kural(GC, F + ".cip-sira"), /display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(kural(GC, F + ".cip"), /--n:5;/); assert.equal(kural(GC, F + ".cip:has(#u-7)"), "--n:7"); assert.equal(kural(GC, F + ".cip:has(#u-10)"), "--n:10");
  assert.match(kural(GC, F + ".cip>label::before"), /width:calc\(32px \+ \(var\(--n\) - 1\)\*5px\)/);
  assert.match(kural(GC, F + ".cip>input:checked+label"), /border-bottom-color:var\(--ink\)/);
  assert.match(kural(GC, F + ".cip>input:focus-visible+label"), /var\(--odak-halka\)/);
  for (const [d, h] of Object.entries(HTML)) {
    const f = parca(h, 'id="gs-uzunluk"', "</fieldset>");
    assert.deepEqual([...f.matchAll(/id="(u-\d+)"/g)].map((m) => m[1]).sort(), ["u-1", "u-10", "u-5", "u-7"], d);
    assert.deepEqual([...f.matchAll(/value="(\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b), [1, 5, 7, 10], d);
  }
});
test("tas2 tek görsel: şerit ve ‹ › kalkar, boş sütun kalmaz; iskelette de küçük slayt sütunu çizilmez", () => {
  assert.match(JS, /serit\.hidden=/);
  assert.equal(kural(GC, ".ts-sahne[data-tur=gorsel]:has(>.ts-serit[hidden])>.ts-alt"), "display:none");
  assert.match(TS, /:has\(>\.ts-serit\[hidden\]\)/);
  assert.match(GC, /:has\(#u-1:checked\) #d-yuk>\.isk-izgara\.kare::before\{visibility:hidden\}/);
  assert.ok(JS.includes("T('Tek görsel','Single image')"));
});
test("tas2 örnek konular: form şeridi ile sahne listesi aynı üç konu, aynı sırada (TR + EN)", () => {
  for (const [d, h] of Object.entries(HTML)) {
    const s = [...parca(h, 'class="gs-ornek-kay"', "</div>").matchAll(/data-konu="([^"]+)"/g)].map((m) => m[1]);
    const l = [...h.matchAll(/class="st-ornek" data-konu="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(s.length, 3, d); assert.deepEqual(s, l, d);
  }
});
test("tas2 amber: sahnede ve deste seçicide amber yok; sıradaki çizgi nötr; formda tek data-ck-birincil", () => {
  assert.doesNotMatch(GC.slice(GC.indexOf("--ts-zemin")), /var\(--accent|#ffb71b|--ck-brand/i);
  assert.match(GC, /\.kr-kaydir\{--accent:var\(--ink\);--accent-isaret:var\(--ink\)\}/);
  for (const [d, h] of Object.entries(HTML)) assert.equal((parca(h, 'id="form"', "</form>").match(/data-ck-birincil/g) || []).length <= 1, true, d);
});
test("tas2 eski örnek karusel temizlendi: css ve js'te seçicisi, yer tutucusu kalmadı", () => {
  for (const [ad, c] of [["studyo-kurgu.js", K], ["studyo-kurgu-ek.js", KE], ["studyo-kurgu.css", KC], ["studyo-gorsel.css", GC]]) assert.doesNotMatch(c, /ornekKur|kr-yok|kr-ornek-cerceve|kr-bos-iz/, ad);
});
test("tas2 bekleme: kayıtlı taslak ya da son sonuç açılırken örnek yanıp sönmez; motor yoksa başlık ve açıklama görünür", () => {
  assert.match(GC, /html\[data-gs-bekle\] body[^{]*\.st-onizle:has\(>#d-bos:not\(\[hidden\]\)\)\{display:none\}/);
  assert.ok(TS.includes("#d-bos .ts-sahne:not([data-hazir]){visibility:hidden}"));
  assert.ok(TS.includes("#d-bos:not(:has(>.ts-sahne[hidden]))>:is(h2,p)"));
  assert.ok(MD.includes("#gs-bos-h") && MD.includes("#gs-bos-p"), "tek görselde bu yazılar da değişir");
});
test("tas2 hak bitince: gönder bandı panelin altında kalır, altından form yazısı geçmez (≥1024)", () => {
  assert.match(GC, /#form\.ck-kilitli \.st-gonder\{position:sticky\}/); assert.match(GC, /#form\.ck-kilitli>\.st-gonder\[inert\]\{opacity:1\}/);
});
test("tas2 iskelet: gelecek sonuçla aynı çerçeve (112 px şerit + 4:5 slayt), maketteki gibi", () => {
  assert.match(GC, /#d-yuk>\.isk-izgara\.kare\{display:grid;grid-row:4;grid-template:minmax\(0,1fr\)\/112px minmax\(0,1fr\)/);
  assert.match(GC, /--ts-isk-oran:4\/5/);
});
test("tas2 forced-colors: seçili deste ve odak renkten bağımsız", () => {
  const f = GC.slice(GC.indexOf("@media (forced-colors:active){\n  body[data-studyo=gorsel] #icerik#icerik #form #gs-uzunluk"));
  assert.match(f, /:checked\+label\{border-bottom:3px solid Highlight\}/); assert.match(f, /:focus-visible\+label\{outline:var\(--odak-kalin,3px\) solid CanvasText/);
});
test("tas2 dar panel: Yayınla formu her genişlikte tek sütun; 390 sonuçta sahnenin alt boşluğu sayfayı uzatmaz", () => {
  assert.doesNotMatch(GC, /\.kr-yy-form\{[^}]*grid-template-columns/);
  assert.match(GC, /\.st-onizle \.kr-sahne-k\{margin-inline:calc\(0px - var\(--st-kenar\)\);width:auto;max-width:none;padding:var\(--s2\) var\(--st-kenar\) var\(--s3\)/);
});
