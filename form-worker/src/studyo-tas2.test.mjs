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
  assert.ok(GC.includes("#icerik#icerik #d-sonuc.st-sonuc .kr-sahne-k{margin-inline:calc(0px - var(--st-kenar));width:auto;max-width:none;padding:var(--s2) var(--st-kenar) var(--s3)"));
});
const G = "body[data-studyo=gorsel] #icerik#icerik ";
const orta = (sorgu, iz) => { let i = -1; while ((i = GC.indexOf("@media " + sorgu + "{", i + 1)) >= 0) { let d = 0, j = GC.indexOf("{", i); const b = j; do { if (GC[j] === "{") d++; else if (GC[j] === "}") d--; j++; } while (d); const p = GC.slice(b + 1, j - 1); if (p.includes(iz)) return p; } assert.fail("@media yok: " + sorgu + " / " + iz); };
test("tas2 telefon sonucu (≤600): slayt en üstte tam genişlikte; ölçü ile ‹ sayaç › ⛶ altında tek satır; başlık yalnız okuyucuda; İndir payı 307", () => {
  const b = orta("(max-width:600px)", "#d-sonuc.st-sonuc .kr-sahne-k{display:grid");
  assert.ok(b.includes(G + "#d-sonuc.st-sonuc .kr-sahne-k{display:grid;grid-template-columns:minmax(0,1fr) auto;"));
  assert.ok(b.includes(G + "#d-sonuc .kr-sahne-k>.kr-oyn-sar:not(.kr-tam){display:contents}"), "tam ekranda dokunulmaz");
  assert.ok(b.includes(".kr-oyn-sar:not(.kr-tam)>.kr-cerceve{grid-area:1/1/auto/-1;justify-self:center}"));
  assert.ok(b.includes(".kr-sahne-k>.kr-sahne-ust{grid-area:2/1;")); assert.ok(b.includes(".kr-oyn-sar:not(.kr-tam)>.kr-kontrol{grid-area:2/2;"));
  assert.match(b, /\.kr-sahne-ust>\.kr-baslik\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/); assert.doesNotMatch(b, /\.kr-baslik\{[^}]*display:none/);
  assert.ok(GC.includes("var(--gs-pay,307px)"));
});
test("tas2 kısa telefon (≤760 px boy): konu formu sahneden önce gelir; hak beklenirken kural çalışmaz", () => {
  const b = orta("(max-width:1023px) and (max-height:760px)", "order:0");
  assert.equal(b.trim(), "html:not([data-gs-bekle]) body[data-studyo=gorsel] main#icerik#icerik .st-izgara>.st-onizle:has(>#d-bos:not([hidden])){order:0}");
});
test("tas2 açılışta yer kayması yok: hak yanıtı beklenirken ve HTML yarımken sahnenin yeri ayrılır, sonuç kipinde ayrılmaz", () => {
  const b = orta("(max-width:1023px) and (min-height:761px)", "data-gs-bekle");
  assert.ok(b.includes("html[data-gs-bekle] body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik#icerik .st-izgara"));
  assert.ok(b.includes(".st-izgara:not(:has(>.st-onizle))"));
  assert.ok(b.includes("height:calc(96px + clamp(212px,30dvh,340px) + var(--s1))"));
  assert.ok(TS.includes("grid-template:44px clamp(212px,30dvh,340px) 52px/"), "ayrılan yer sahnenin satırlarıyla aynı (44 + 52 = 96)");
});
test("tas2 iskelet: küçük slayt sayısı seçilen adet kadar (5, 7, 10)", () => {
  assert.ok(GC.includes("--gs-dilim:calc(100%/var(--n,7))"));
  for (const n of [5, 10]) assert.ok(GC.includes("body[data-studyo=gorsel]:has(#u-" + n + ":checked) #d-yuk{--n:" + n + "}"));
});
test("tas2 örnek slaytlar: tek görselin kendi metni var; kapak TR + EN", () => {
  for (const m of ["İlk mesajındaki *hatalar*", "İlk mesajında *tek soru* sor", "*Mistakes* in your first message", "Ask *one question* in your first message"]) assert.ok(JS.includes(m), m);
  assert.match(JS, /gorsel:\{1:\[10\],5:\[0,1,2,3,9\],7:/);
});
test("tas2 son sonuç yolda: geçerli kayıt varken sayfa betiği sahneyi işaretler; eski, başka dilde, bozuk kayıtta ve Video'da işaretlemez", () => {
  const i = K.indexOf("if(!VID)try{(function(){\n  var o=document.getElementById('ts-sahne')"), govde = K.slice(i, K.indexOf("})()}catch(e){}", i) + 15), simdi = 1e12;
  assert.ok(i > 0);
  const kos = (kayit, o = {}) => { let im = false; new Function("VID", "EN", "KIND", "S", "document", "Date", govde)(!!o.vid, !!o.en, "carousel", { depo: (a) => a === "studyo-son-carousel" ? kayit : null }, { getElementById: () => ({ setAttribute: (a) => { im = a === "data-son"; } }) }, { now: () => simdi }); return im; };
  const iyi = (x) => JSON.stringify({ v: 1, ts: simdi - 1000, lang: "tr", r: { drafts: [{}] }, ...x });
  assert.equal(kos(iyi()), true); assert.equal(kos(iyi({ lang: "en" }), { en: true }), true);
  for (const [ad, k, o] of [["yok", null], ["bozuk", "{"], ["eski", iyi({ ts: simdi - 2592e5 - 1 })], ["dil", iyi({ lang: "en" })], ["sürüm", iyi({ v: 2 })], ["boş", iyi({ r: { drafts: [] } })], ["video", iyi(), { vid: true }]]) assert.equal(kos(k, o), false, ad);
});
test("tas2 son sonuç yolda: işaret varken örnek çizilmez; işaret yokken, sonuç gelince ve 3 sn sonra çizilir", () => {
  const i = JS.indexOf("function sonYolda(){"), govde = JS.slice(i, JS.indexOf("\n", i));
  const kos = (im, gizli = false, gecen = 100) => new Function("S", "bos", "geldi", "performance", govde + "\nreturn sonYolda();")({ hasAttribute: (a) => im && a === "data-son" }, { hidden: gizli }, 0, { now: () => gecen });
  assert.deepEqual([kos(true), kos(false), kos(true, true), kos(true, false, 3001)], [true, false, false, false]);
});
