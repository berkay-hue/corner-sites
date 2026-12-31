// node --test src/studyo-kvux12.test.mjs — 26.12 Kısa video kvux12: şeritte seçili kare ve kilit rengi nötr (YOL kvux12). Ağ yok.
// Değişen: yalnız studyo-kurgu.css (KC) + ?v (Video + Görsel, TR + EN).
// (GR-C6) .kr-kare[aria-current="true"] çerçevesi --ink (amber değil); etkin karenin numara rozeti dolu (--ink / --bg): renksiz ikinci işaret.
//         Şerit koyu sahne kartında (.kr-sahne-k) durur; orada --ink / --bg sahne belirteçlerine eşlenir (açık çerçeve, açık rozet).
//         forced-colors kuralı (border:2px solid Highlight) kalır.
// (GR-F1) .kr-pro-rozet nötr (--sunken / --ink2 + ince --edge kenar); .kr-kilit-bag --ink + alt çizgi (forced: LinkText). Metin ve fiyat (KU kilitSatir, PRO_CAGRI) bayt bayt aynı.
// Değişmeyen: .kr-nokta (Görsel karusel noktası), kvux10 kuralları (forced .kr-kaydir izi, nötr .kr-kayit, .kr-ses-kutu), kvux6 kilit kuralları, sunucu.
// ?v: studyo-kurgu.css f25 (video.html, en/video.html, gorsel.html, en/visual.html).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const KC = temiz(oku("assets/studyo-kurgu.css")), KU = oku("assets/studyo-kurgu.js");
const SAYFA = ["video.html", "en/video.html", "gorsel.html", "en/visual.html"];

function kural(css, secici, bas = 0) {
  const i = css.indexOf("\n" + secici + "{", bas) >= 0 ? css.indexOf("\n" + secici + "{", bas) + 1 : css.indexOf(secici + "{", bas);
  assert.ok(i >= 0, "kural yok: " + secici);
  return css.slice(i + secici.length + 1, css.indexOf("}", i));
}
function medya(css, bas) {
  const sonuc = [];
  for (let k = css.indexOf(bas); k >= 0; k = css.indexOf(bas, k + 1)) {
    const j = css.indexOf("{", k); let der = 0;
    for (let m = j; m < css.length; m++) { if (css[m] === "{") der++; else if (css[m] === "}" && --der === 0) { sonuc.push(css.slice(j + 1, m)); break; } }
  }
  return sonuc;
}
function islev(src, ad) {
  const i = src.indexOf("function " + ad + "(");
  assert.ok(i >= 0, "işlev yok: " + ad);
  return src.slice(i, src.indexOf("\n}\n", i) + 2);
}
const AMBER = /--accent|--info|--sahne-accent|#ffb71b|#a86f00|#8a5a00/;

test("GR-C6: etkin kare çerçevesi --ink (amber yok), numara rozeti dolu --ink / --bg", () => {
  const k = kural(KC, '.kr-kare[aria-current="true"]');
  assert.equal(k, "border-color:var(--ink);opacity:1");
  assert.ok(!AMBER.test(k), k);
  assert.equal(kural(KC, '.kr-kare[aria-current="true"] .kr-kare-no'), "background:var(--ink);color:var(--bg)");
  /* etkin olmayan kare ve rozet tabandaki gibi: çerçeve saydam, rozet yarı saydam siyah; kare kuralının hiçbiri amber kullanmaz */
  assert.match(kural(KC, ".kr-kare"), /border:2px solid transparent;/);
  assert.match(kural(KC, ".kr-kare-no,.kr-kare-sn"), /background:var\(--renk-siyah-55\);color:var\(--renk-beyaz\)/);
  for (const m of KC.match(/[^{}]*\.kr-kare[^{}]*\{[^}]*\}/g)) if (!m.includes("@media")) assert.ok(!AMBER.test(m), m);
  /* üzerine gelince yalnız saydamlık değişir: seçili kareyi çerçeve + dolu rozet ayırır */
  assert.equal(kural(KC, ".kr-kare:hover"), "opacity:1");
});

test("GR-C6: şerit koyu sahne kartında; --ink / --bg orada sahne belirteçleri (Video + Görsel), çerçeve ve rozet koyu zeminde açık", () => {
  const i = KU.indexOf("var k=el('div','kr-sahne-k');"), j = KU.indexOf("var sr=el('ol','kr-serit')");
  assert.ok(i >= 0 && j > i, "şerit sahne kartından sonra kurulur");
  assert.ok(KU.slice(j, KU.indexOf("\n", j)).includes("k.appendChild(sr)"), "şerit sahne kartına eklenir");
  const VC = temiz(oku("assets/studyo-video.css")), GC = temiz(oku("assets/studyo-gorsel.css"));
  const v = kural(VC, 'body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k>:is(.kr-sahne-ust,.kr-serit,.kr-oyn-sar)'), g = kural(GC, "body[data-studyo=gorsel] .kr-oyn-sar.kr-tam,\nbody[data-studyo=gorsel] .kr-buyut-dlg"); /* tas2: Görsel'de koyu sahne yalnız tam ekranda; sayfada şerit açık zeminde */
  for (const r of [v, g]) { assert.match(r, /--ink:var\(--sahne-ink\)/); assert.match(r, /--bg:var\(--sahne-bg\)/); assert.match(r, /background:var\(--sahne-bg\)/); }
});

test("GR-C6: forced-colors kuralı kalır; karusel noktası (.kr-nokta) değişmez", () => {
  const fc = medya(KC, "@media (forced-colors:active)").join("\n");
  assert.ok(fc.includes('.kr-sec input:checked+label,.kr-kare[aria-current="true"]{border:2px solid Highlight}'));
  assert.ok(fc.includes('.kr-nokta[aria-current="true"]::before{background:Highlight}'));
  assert.equal(kural(KC, '.kr-nokta[aria-current="true"]::before'), "width:var(--s4);border-radius:var(--r-hap);background:var(--accent-isaret)");
});

test("GR-F1: Pro rozeti nötr (--sunken / --ink2), yükseltme bağlantısı --ink + alt çizgi; amber yok", () => {
  const r = kural(KC, ".kr-pro-rozet");
  assert.match(r, /background:var\(--sunken\);color:var\(--ink2\);box-shadow:inset 0 0 0 1px var\(--edge\)$/, "kilit kutusu da çukur tonda: rozet ince kenarla seçilir");
  assert.ok(!AMBER.test(r), r);
  const b = kural(KC, ".kr-kilit-bag");
  assert.match(b, /color:var\(--ink\);/);
  assert.match(b, /text-decoration:underline;text-underline-offset:3px/);
  assert.match(b, /min-height:var\(--dokunma\)/, "dokunma hedefi korunur");
  assert.ok(!AMBER.test(b), b);
  assert.equal(kural(KC, ".kr-kilit-bag:hover"), "text-decoration-thickness:2px");
  /* yüksek karşıtlıkta rozetin çerçevesi kalır; bağlantı sistem bağlantı rengini (LinkText) alır */
  assert.ok(KC.includes("@media (forced-colors:active){.kr-pro-rozet{border:1px solid CanvasText}.kr-kilit-bag{color:LinkText}}"));
});

test("GR-F1: kilit satırının metni ve fiyatı bayt bayt aynı (KU kilitSatir + PRO_CAGRI); kilitliMi kuralına dokunulmaz", () => {
  /* origin/main 82f20eba'daki kilitSatir işlevinin SHA-256'sı */
  assert.equal(createHash("sha256").update(islev(KU, "kilitSatir")).digest("hex"), "18cd63dc579c7008354886ad3e1818d71494eae91f5588401987a0d760db4ab8");
  assert.ok(KU.includes("var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included'),PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro';"));
  const ks = islev(KU, "kilitSatir");
  assert.ok(ks.includes("el('span','kr-pro-rozet')") && ks.includes("T('Pro’da var','In Pro')") && ks.includes("el('a','kr-kilit-bag',PRO_CAGRI)"));
});

test("kvux10 / kvux6 kuralları korunur", () => {
  const fc = medya(KC, "@media (forced-colors:active)").join("\n");
  assert.ok(fc.includes(".kr-kaydir::-webkit-slider-runnable-track{background:linear-gradient(to right,Highlight var(--kr-dolu),CanvasText var(--kr-dolu))}"));
  assert.match(kural(KC, ".kr-ses-kutu"), /accent-color:var\(--sel-mark\)/);
  assert.match(KC, /\.kr-gorsel-kilit\{[^}]*border:1px dashed var\(--line\)/);
});

test("kvux12 ?v: studyo-kurgu.css f25 (Video + Görsel, TR + EN); eski f23 / f24 yok", () => {
  for (const p of SAYFA) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.css\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.css?v=f44"], p);
    assert.ok(!h.includes("studyo-kurgu.css?v=f23") && !h.includes("studyo-kurgu.css?v=f24"), p);
  }
});
