/* tas1 (tasarim1 yön B "Sahne önde"): Kısa video stüdyosu solda sahne, sağda tek ayar paneli; ortak sahne katmanı
   assets/tasarim-sahne.{js,css}. Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const temiz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const TS = temiz(oku("assets/tasarim-sahne.css")), JS = oku("assets/tasarim-sahne.js"), HTML = { tr: oku("video.html"), en: oku("en/video.html") };
const G = TS.slice(TS.indexOf("@media (min-width:1024px){"));

test("tas1 ızgara: ≥1024'te sahne esner, panel 360/400/440; yükseklik ekrana sığar, çerez bandı düşülür, en az 560", () => {
  assert.ok(TS.includes(":root{--ts-panel:400px;")); assert.ok(TS.includes("@media (min-width:1024px) and (max-width:1339px){:root{--ts-panel:360px}}")); assert.ok(TS.includes("@media (min-width:1800px){:root{--ts-panel:440px}}"));
  assert.match(G, /grid-template:minmax\(0,1fr\)\/minmax\(0,1fr\) var\(--ts-panel\);/);
  assert.match(G, /100dvh - var\(--st-ust[^)]*\) - var\(--cerez-h,0px\)/); assert.match(G, /min-height:560px/);
});
test("tas1 sahne: şerit 112 px sütunda, oynat/önceki/sonraki 44 px, hareket azaltmada kendiliğinden oynamaz", () => {
  assert.match(TS, /112px/); assert.match(TS, /60px minmax\(0,1fr\) 60px|60px 1fr 60px/);
  assert.match(TS, /44px|var\(--dokunma\)/);
  assert.ok(JS.includes("(prefers-reduced-motion:reduce)") && JS.includes("!az.matches&&genis.matches&&!document.hidden"));
  assert.ok(JS.includes("ArrowDown") && JS.includes("Home:0,End:n-1"), "şeritte ok/Home/End");
});
test("tas1 örnek dürüst: \"Örnek\" etiketi HTML'de; konu yazılınca \"Canlı önizleme\"; metin TR + EN", () => {
  for (const [d, h] of Object.entries(HTML)) {
    const s = h.slice(h.indexOf('id="ts-sahne"'), h.indexOf('id="d-yuk"'));
    assert.match(s, new RegExp(`class="ts-etiket"[^>]*>${d === "en" ? "Sample" : "Örnek"}<`), d);
    assert.ok(/<canvas[^>]*class="ts-tuval"|class="ts-tuval"/.test(s), d);
  }
  assert.ok(JS.includes("k?T('Canlı önizleme','Live preview'):T('Örnek','Sample')"));
});
test("tas1 varsayılan palet yalnız örnekte ve yeni kinetik videoda krem", () => {
  assert.ok(JS.includes("palette:VID?'krem'"));
});
test("tas1 dosya sınırı: --ts-* tanımı yalnız ortak sahne css'inde; ortak js form, taslak, hak ve ağa dokunmaz; HTML dizesi ve amber yok", () => {
  for (const f of readdirSync(new URL("assets/", KOK)).filter((x) => x.endsWith(".css") && !["tasarim-sahne.css", "tasarim-yuzey.css", "studyo-gorsel.css"].includes(x))) assert.ok(!/--ts-[a-z]+:/.test(oku("assets/" + f)), f);
  /* tas2-blog: tasarim-yuzey.css metin yüzeylerinin ortak sahnesi, kendi ölçülerini verir; iki ortak dosya aynı sayfaya bağlanmaz (belirteçler çakışmaz) */
  for (const d of ["", "en/"]) for (const f of readdirSync(new URL(d || "./", KOK)).filter((x) => x.endsWith(".html"))) { const h = oku(d + f); assert.ok(!(h.includes("tasarim-sahne.css") && h.includes("tasarim-yuzey.css")), d + f); }
  /* tas2: Görsel yalnız kendi zemin tonlarını verir; ölçüler (panel, başlık, satır…) ortak dosyada kalır */
  assert.deepEqual([...oku("assets/studyo-gorsel.css").matchAll(/--ts-([a-z-]+):/g)].map((m) => m[1]), ["zemin", "iz", "isk", "golge"]);
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML|insertAdjacentHTML|outerHTML|\.submit\(/.test(JS));
  assert.ok(!/var\(--accent/.test(TS));
  for (const [d, h] of Object.entries(HTML)) assert.ok(!/ style="/.test(h.slice(h.indexOf('id="ts-sahne"'), h.indexOf('id="d-yuk"'))), d);
});
test("tas1 sayfalar: iki dilde de css + js bağlı, tek data-ck-birincil, aynı id sırası", () => {
  const id = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(id(HTML.tr), id(HTML.en));
  for (const [d, h] of Object.entries(HTML)) {
    assert.match(h, /assets\/tasarim-sahne\.css\?v=f\d+/, d); assert.match(h, /assets\/tasarim-sahne\.js\?v=f\d+/, d);
    assert.ok(h.indexOf("tasarim-sahne.js") > h.indexOf("studyo-motor.js"), d);
  }
});
test("tas1 forced-colors: seçili ve odak işareti renkten bağımsız", () => {
  const f = TS.slice(TS.lastIndexOf("@media (forced-colors:active)"));
  assert.match(f, /solid Highlight/); assert.match(f, /solid CanvasText/);
});
test("tas1 §2.7: kayıtlı taslak ya da son sonuç açılırken örnek yanıp sönmez; taslak açılamazsa örnek görünür", () => {
  assert.ok(TS.includes("#d-bos .ts-sahne:not([data-hazir]){visibility:hidden}"));
  for (const [d, h] of Object.entries(HTML)) assert.ok(!h.includes("data-hazir"), d);
  assert.ok(JS.includes("S.hasAttribute('data-hazir')&&!durdu"), "gizliyken oynamaz");
  const g = JS.slice(JS.indexOf("function taslakYolda()"), JS.indexOf("})();", JS.indexOf("function taslakYolda()")));
  const kos = ({ arama = "", bos = false, not = true, hazir = "loading" }) => {
    const ol = [], kuyruk = [], S = { a: 0, setAttribute() { this.a = 1; }, hasAttribute: () => false }, B = { hidden: bos }, U = { hidden: not }, L = { search: arama };
    let z = 0;
    new Function("S", "bos", "uyari", "location", "document", "setTimeout", "performance", "geldi", "kendi", "oynat", g)(
      S, B, U, L, { readyState: hazir, addEventListener: (_, f) => ol.push(f) }, (f) => kuyruk.push(f), { now: () => z }, 0, () => false, () => {});
    return { S, U, L, dcl: () => ol.forEach((f) => f()), adim: (ms) => { z += ms; kuyruk.splice(0).forEach((f) => f()); } };
  };
  let k = kos({}); assert.equal(k.S.a, 0); k.dcl(); k.adim(0); assert.equal(k.S.a, 1, "taslak yoksa hemen");
  k = kos({ arama: "?taslak=8" }); k.dcl(); k.adim(0); k.adim(150); assert.equal(k.S.a, 0, "taslak yolda"); k.U.hidden = false; k.adim(150); assert.equal(k.S.a, 1, "not çıkınca");
  k = kos({ arama: "?draft=8" }); k.dcl(); k.adim(0); k.L.search = ""; k.adim(150); assert.equal(k.S.a, 1, "adresten silinince");
  k = kos({ arama: "?taslak=8" }); k.dcl(); k.adim(0); k.adim(12000); assert.equal(k.S.a, 1, "yanıt gecikince");
});
test("tas1 inceleme B1/B2/B8/B9: sonuç sütunu kaymaz, eylem düğmeleri sığar, hak bitince gönder bandı altta, çerez boşluğu sayfayı uzatmaz", () => {
  assert.match(G, /#icerik#icerik\{[^}]*overflow:clip\}/);
  assert.match(TS, /\.kr-izgara>\.kr-panel\{[^}]*position:relative/);
  assert.match(TS, /\.kr-eylem\{[^}]*flex-flow:row wrap/);
  assert.match(TS, /#form\.ck-kilitli \.st-gonder\{position:sticky\}/);
  assert.match(TS, /#form\.ck-kilitli>\.st-gonder\[inert\]\{opacity:1\}/, "soluk bandın altından form yazısı geçmez");
  assert.match(TS, /@media \(min-width:1024px\) and \(min-height:720px\)\{body\[data-studyo\]:has\(#icerik #d-bos \.ts-sahne\) \.ckb-bosluk\{display:none\}\}/);
});
test("tas1 inceleme B3/B5: motor yoksa boş durum yazısı görünür; alçak dar ekranda form önce gelir", () => {
  assert.ok(JS.includes("S.hidden=true;return"));
  assert.ok(TS.includes("#d-bos .ts-sahne[hidden]{display:none}"));
  assert.ok(TS.includes("#d-bos:not(:has(>.ts-sahne[hidden]))>:is(h2,p)"));
  assert.match(TS, /@media \(max-width:1023px\) and \(max-height:560px\)\{[^@]*order:0\}/);
});
test("tas1 inceleme B4/B6: taslak gecikince iskelet ve durum yazısı; tuvalin adı seçili kareyi söyler; TR + EN", () => {
  assert.ok(JS.includes("T('Taslak açılıyor…','Opening draft…')")); assert.match(JS, /data-yolda/);
  assert.match(TS, /\[data-yolda\]:not\(\[data-hazir\]\)/);
  assert.match(JS, /Canlı önizleme: /); assert.match(JS, /Live preview: /); assert.match(JS, /Örnek önizleme: /); assert.match(JS, /Sample preview: /);
});
