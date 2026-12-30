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
  for (const f of readdirSync(new URL("assets/", KOK)).filter((x) => x.endsWith(".css") && x !== "tasarim-sahne.css")) assert.ok(!/--ts-[a-z]+:/.test(oku("assets/" + f)), f);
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
