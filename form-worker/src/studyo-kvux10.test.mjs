// node --test src/studyo-kvux10.test.mjs — 26.12 Kısa video kvux10: oynatıcı ve sahne kartı görünümü (YOL kvux10). Ağ yok.
// Değişen: studyo-kurgu.css (KC), studyo-kurgu.js (KU; medyaSatir + guncelle'de karelerin tazelenmesi), ?v (Video + Görsel, TR + EN).
// Değişmeyen: Görsel'de kurulan öğeler (.kr-buyuk, .kr-kaydir, .kr-kayit, ses kutusu ve süre alanı yalnız VID'de kurulur), sunucu, metinler.
// (GR-C7) forced-colors: .kr-kaydir izi CanvasText (dolu kısım Highlight), tutamaç Highlight; webkit + moz ayrı kurallar.
// (AK-E1) görselsiz sahnenin karesi (.kr-medya-renk) paletin gerçek zemininde (--kr-renk); eski gradyan yedek; .kr-varlik-yok uyarı tonu korunur.
// (GR-D2) "Süre" ve "sn" gövde etiket yazısında (--t-13-k / --t-13); girdi tabular-nums kalır.
// (GR-C8) .kr-kayit zemini --sunken, .kr-yuzde rengi --ink; çubuğun dolu kısmı amber kalır.
// (Y3) .kr-ses-kutu accent-color --sel-mark; .kr-ses-ac ve .kr-ses-l en az bir dokunma hedefi yüksekliğinde, dikeyde ortalı.
// (GR-C3) .kr-buyuk küçük (--s9), yarı saydam (--renk-perde-45), sağ alt köşede (--s3); <600'de --dokunma + --s2; etiketi solunda.
//         Ölçüm: 5 şablon × 4 oran × TR/EN × markalı/markasız, 390 ve 1280'de ilk sahne metniyle kesişme 0 (ölçüm sürücüsü, PR notu).
// ?v: studyo-kurgu.css f20, studyo-kurgu.js f48 (video.html, en/video.html, gorsel.html, en/visual.html).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const KC = temiz(oku("assets/studyo-kurgu.css")), KU = oku("assets/studyo-kurgu.js"), MO = oku("assets/studyo-motor.js");
const VB = "body:is([data-studyo=video],[data-studyo=gorsel]) ";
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
  let der = 0;
  for (let m = src.indexOf("{", i); m < src.length; m++) { if (src[m] === "{") der++; else if (src[m] === "}" && --der === 0) return src.slice(i, m + 1); }
  throw new Error("kapanmayan işlev: " + ad);
}

test("GR-C7 forced-colors: kaydırıcı izi CanvasText (dolu kısım Highlight), tutamaç Highlight; webkit ve moz ayrı kurallarda", () => {
  const fc = medya(KC, "@media (forced-colors:active)").join("\n");
  assert.match(fc, /\.kr-kaydir::-webkit-slider-runnable-track\{background:linear-gradient\(to right,Highlight var\(--kr-dolu\),CanvasText var\(--kr-dolu\)\)\}/);
  assert.match(fc, /\.kr-kaydir::-moz-range-track\{background:CanvasText\}/);
  assert.match(fc, /\.kr-kaydir::-moz-range-progress\{background:Highlight\}/);
  assert.match(fc, /\.kr-kaydir::-webkit-slider-thumb\{border-color:Canvas;background:Highlight\}/);
  assert.match(fc, /\.kr-kaydir::-moz-range-thumb\{border-color:Canvas;background:Highlight\}/);
  /* bir kural listesinde webkit ve moz sözde öğesi birlikte olursa tarayıcı bütün kuralı atar */
  for (const r of fc.split("}")) assert.ok(!(r.includes("::-webkit-") && r.includes("::-moz-")), r);
  /* normal kip değişmedi */
  assert.ok(KC.includes(".kr-kaydir::-webkit-slider-runnable-track{height:var(--s1b);border-radius:var(--r-hap);background:linear-gradient(to right,var(--accent) var(--kr-dolu),var(--edge) var(--kr-dolu))}"));
});

test("AK-E1 CSS: kare --kr-renk zemininde, eski gradyan yedek; ince çizgi; .kr-varlik-yok uyarı tonu sonra gelir ve kazanır; forced-colors'ta kenar", () => {
  const r = kural(KC, VB + ".kr-medya-renk");
  assert.match(r, /background:var\(--kr-renk,linear-gradient\(135deg,var\(--accent-soft\),var\(--sunken\)\)\)/);
  assert.match(r, /box-shadow:inset 0 0 0 1px var\(--line\)/);
  const i = KC.indexOf(VB + ".kr-medya-renk{"), j = KC.indexOf(VB + ".kr-medya-renk.kr-varlik-yok{background:var(--warn-soft);color:var(--warn-on-soft)}");
  assert.ok(i >= 0 && j > i, "silinmiş varlık kuralı korunur ve sonra gelir");
  assert.ok(medya(KC, "@media (forced-colors:active)").some((b) => b.includes(VB + ".kr-medya-renk{border:1px solid CanvasText}")));
});

/* medyaSatir'i sahte DOM'la çalıştır: görselsiz karede --kr-renk paletin zemini, öteki türlerde yok */
function satirKur(paletId, sahne, ozel = {}) {
  const yap = (tag, cls, metin) => { const e = { tag, className: cls || "", attrs: {}, cocuk: [], props: {}, textContent: metin || "", classList: { contains: (c) => (" " + e.className + " ").includes(" " + c + " "), add() {} },
    style: { setProperty(k, v) { e.props[k] = v; } }, setAttribute(k, v) { e.attrs[k] = String(v); }, appendChild(c) { e.cocuk.push(c); return c; }, addEventListener() {}, insertBefore(c) { e.cocuk.unshift(c); return c; },
    querySelectorAll() { return []; } }; return e; };
  const PAL = vm.runInNewContext("(" + MO.slice(MO.indexOf("const palettes = [") + "const palettes = ".length, MO.indexOf("];", MO.indexOf("const palettes = [")) + 1) + ")");
  const ctx = { M: { palettes: PAL }, st: { t: { template: "kinetik" } }, VID: true, R: {}, el: yap, ikon: (ad) => yap("svg", "ikon " + ad), dugme: (c) => yap("button", c), T: (a) => a, tekil: (i) => i + 1 + ". sahne",
    kutAcik: () => false, kutDugme: () => yap("button"), vidKunye: () => yap("span"), kunye: () => yap("span"), vidSureSinif: () => 0, alakasizKapat() {}, degisAc() {}, alakasizEkle() {}, kutYokMetni: () => "silindi",
    paletId: () => paletId, ...ozel };
  vm.runInNewContext([islev(KU, "bul"), islev(KU, "medyaTur"), islev(KU, "medyaAd"), islev(KU, "medyaRenk"), islev(KU, "medyaRenkTazele"), islev(KU, "medyaSatir"), "var SONUC=medyaSatir(sahne,0);"].join("\n"), Object.assign(ctx, { sahne }));
  return { satir: ctx.SONUC, PAL, ctx };
}
test("AK-E1 JS: görselsiz sahnenin karesi paletin gerçek zemini (Gece #0b1622, Krem #f3ede3, şablon varsayılanı); silinmiş varlık ve video karesinde değişken yok", () => {
  const kare = (s) => s.satir.cocuk.find((c) => c.className.includes("kr-medya-renk"));
  const g = satirKur("gece", {}); assert.equal(kare(g).props["--kr-renk"], "#0b1622"); assert.equal(g.satir.attrs["data-tur"], "yok");
  const k = satirKur("krem", {}); assert.equal(kare(k).props["--kr-renk"], "#f3ede3");
  const m = satirKur("marka", {}); assert.equal(kare(m).props["--kr-renk"], m.PAL.find((p) => p.id === "marka").bg);
  const s = satirKur("gece", { varlikYok: true }); assert.equal(s.satir.attrs["data-tur"], "silik"); assert.ok(kare(s).className.includes("kr-varlik-yok")); assert.equal(kare(s).props["--kr-renk"], undefined);
  const v = satirKur("gece", { video: { hazir: true, poster: "" } }); assert.equal(v.satir.attrs["data-tur"], "video"); assert.equal(kare(v).props["--kr-renk"], undefined);
  const b = satirKur("gece", { bekleyen: {} }); assert.equal(b.satir.attrs["data-tur"], "bekle"); assert.equal(kare(b).props["--kr-renk"], undefined);
  /* tanımsız palet (bozuk tercih): değişken yazılmaz, CSS yedeği kalır */
  const y = satirKur("yok-boyle-palet", {}); assert.equal(kare(y).props["--kr-renk"], undefined);
});
test("AK-E1 JS: palet ya da şablon değişince guncelle kareleri satırları yeniden kurmadan tazeler; satır içi stil ve HTML dizesi yok", () => {
  const gn = islev(KU, "guncelle");
  assert.ok(gn.includes("medyaRenkTazele();"), "guncelle tazeler");
  const tz = islev(KU, "medyaRenkTazele");
  assert.ok(tz.includes(`.kr-so-medya[data-tur="yok"] .kr-medya-renk`) && tz.startsWith("function medyaRenkTazele(){if(VID&&R.liste)"));
  const ms = islev(KU, "medyaSatir");
  assert.ok(ms.includes("else if(t==='yok')medyaRenk(sw);"));
  const parca = islev(KU, "medyaRenk") + tz;
  assert.ok(!/\.style\.(?!setProperty)|innerHTML|insertAdjacentHTML|cssText/.test(parca));
  /* çalışır: liste kareleri yeni paletin zeminini alır */
  const kareler = [{ props: {}, style: { setProperty(k, v) { this.props[k] = v; } } }, { props: {}, style: { setProperty(k, v) { this.props[k] = v; } } }];
  for (const x of kareler) x.style.setProperty = x.style.setProperty.bind(x);
  const PAL = vm.runInNewContext("(" + MO.slice(MO.indexOf("const palettes = [") + 16, MO.indexOf("];", MO.indexOf("const palettes = [")) + 1) + ")");
  const ctx = { M: { palettes: PAL }, VID: true, paletId: () => "krem", R: { liste: { querySelectorAll: (s) => { assert.equal(s, '.kr-so-medya[data-tur="yok"] .kr-medya-renk'); return kareler; } } } };
  vm.runInNewContext([islev(KU, "bul"), islev(KU, "medyaRenk"), tz, "medyaRenkTazele();"].join("\n"), ctx);
  assert.deepEqual(kareler.map((x) => x.props["--kr-renk"]), ["#f3ede3", "#f3ede3"]);
  /* Görsel'de (VID false) dokunmaz */
  const ctx2 = { ...ctx, VID: false, R: { liste: { querySelectorAll() { throw new Error("Görsel'de çağrılmamalı"); } } } };
  vm.runInNewContext([islev(KU, "bul"), islev(KU, "medyaRenk"), tz, "medyaRenkTazele();"].join("\n"), ctx2);
});

test("GR-D2 süre alanı: 'Süre' ve 'sn' gövde etiket yazısında, mono değil; girdi tabular-nums kalır", () => {
  assert.equal(kural(KC, ".kr-sn-l"), "font:var(--t-13-k);color:var(--ink2)");
  assert.equal(kural(KC, ".kr-sn-b"), "font:var(--t-13);color:var(--ink3)");
  assert.match(kural(KC, ".kr-sn"), /font-variant-numeric:tabular-nums/);
  /* kartın öteki etiketiyle (Ekran metni) aynı yazı */
  assert.equal(kural(KC, ".kr-yazi-l"), "font:var(--t-13-k);color:var(--ink2)");
});

test("GR-C8 kayıt kutusu: zemin --sunken, yüzde --ink; çubuğun dolu kısmı ve izi değişmez", () => {
  assert.match(kural(KC, ".kr-kayit"), /background:var\(--sunken\)/);
  assert.ok(!kural(KC, ".kr-kayit").includes("accent"));
  const y = kural(KC, ".kr-yuzde");
  assert.match(y, /color:var\(--ink\)/); assert.ok(!y.includes("accent")); assert.match(y, /font-variant-numeric:tabular-nums/);
  assert.equal(kural(KC, ".kr-cubuk"), "height:var(--s1b);background:var(--surface)");
  assert.equal(kural(KC, ".kr-cubuk span"), "transition:width var(--sure-250) linear");
});

test("Y3 ses kutusu: işaret rengi --sel-mark (amber değil); satır ve etiket ≥ dokunma hedefi, dikeyde ortalı; sahnede --sel-mark sahnenin mürekkebi", () => {
  const k = kural(KC, ".kr-ses-kutu");
  assert.match(k, /accent-color:var\(--sel-mark\)/); assert.ok(!k.includes("accent-strong")); assert.match(k, /margin:0[;}]?/);
  const a = kural(KC, ".kr-ses-ac");
  assert.match(a, /align-items:center/); assert.match(a, /min-height:var\(--dokunma\)/);
  const l = kural(KC, ".kr-ses-l");
  assert.match(l, /display:flex/); assert.match(l, /align-items:center/); assert.match(l, /min-height:var\(--dokunma\)/);
  assert.ok(!/flex:1|flex-grow/.test(l), "etiket satırı boydan boya kaplamaz (boş alana dokunmak seslendirmeyi açmaz)");
  assert.ok(KC.includes(".kr-sahne-k{--sel-mark:var(--ink)}"));
  /* pasif hâli korunur */
  assert.ok(KC.includes(".kr-ses-kutu:disabled{cursor:not-allowed}.kr-ses-kutu:disabled+.kr-ses-l{color:var(--ink2);cursor:not-allowed}"));
});

test("GR-C3 büyük oynat düğmesi: küçük, yarı saydam, sağ alt köşede; <600'de dokunma hedefi boyunda; etiketi solunda ve çerçevenin içinde", () => {
  const b = kural(KC, ".kr-buyuk");
  for (const p of ["right:var(--s3)", "bottom:var(--s3)", "width:var(--s9)", "height:var(--s9)", "margin:0", "background:var(--renk-perde-45)"]) assert.ok(b.includes(p), p);
  assert.ok(!/left:50%|top:50%|calc\(0px - var\(--s7\)\)/.test(b), "ortalama kalktı");
  assert.match(kural(KC, ".kr-buyuk:hover"), /background:var\(--renk-perde-66\)/);
  const m = medya(KC, "@media (max-width:599.98px)").join("\n");
  assert.ok(m.includes(".kr-buyuk{right:var(--s2);bottom:var(--s2);width:var(--dokunma);height:var(--dokunma)}"));
  const e = kural(KC, ".kr-buyuk[data-yazi]::after");
  for (const p of ["top:50%", "right:100%", "transform:translateY(-50%)", "margin-right:var(--s2)", "white-space:nowrap", "pointer-events:none"]) assert.ok(e.includes(p), p);
  assert.ok(!e.includes("left:50%") && !e.includes("top:100%"));
  /* hareket azaltıldığında büyüme yok (kural korunur) */
  assert.ok(medya(KC, "@media (prefers-reduced-motion:reduce)").some((x) => x.includes(".kr-buyuk:hover,.kr-stok-foto:hover{transform:none}")));
  /* varsayım: şablonlar ilk sahne metnini güvenli alanın içine yazar (Altyazı alttan S.b'ye kadar), köşe güvenli alanın dışında kalır */
  assert.ok(MO.includes("const SAFE = { '9:16': [250, 130, 400, 100], '1:1': [96, 96, 96, 96], '4:5': [100, 96, 110, 96], '16:9': [90, 130, 90, 130] };"));
  assert.ok(MO.includes("return { head: head, sub: sub, x: S.x, ind: ind, y0: S.b - 16 - head.height - subH };"));
});

test("kvux10 kapsam: Görsel'de kurulan öğeler değişmez — oynat düğmesi, kaydırıcı, kayıt kutusu, ses kutusu ve süre alanı yalnız VID'de kurulur", () => {
  assert.match(KU, /if\(VID\)\{\n {4}var b=el\('button','kr-buyuk'\)/);
  assert.match(KU, /if\(VID\)\{\n {4}var o=dugme\('btn-cizgi kr-ikon-d',null,null,T\('Oynat','Play'\)\);[^\n]*\n {4}var r=el\('input','kr-kaydir'\)/);
  const KE = oku("assets/studyo-kurgu-ek.js");
  assert.match(KE, /if\(VID\)\{\n {4}k\.appendChild\(kaynakKur\(\)\);\n {4}var ky=el\('div','kr-kayit'\)/);
  assert.match(oku("assets/studyo-kurgu-ses.js"), /var cb=el\('input','kr-ses-kutu'\)/);
  assert.ok(islev(KU, "gorselSatir0").startsWith("function gorselSatir0(s,i){\n  if(VID)return medyaSatir(s,i);"));
  /* değişen kurallar Görsel'e özgü değil; Görsel'in kendi stil dosyası bu sınıflara dokunmaz */
  const GC = temiz(oku("assets/studyo-gorsel.css"));
  for (const c of [".kr-buyuk", ".kr-kaydir", ".kr-kayit", ".kr-yuzde", ".kr-ses-kutu", ".kr-ses-ac", ".kr-sn-l", ".kr-medya-renk"]) assert.ok(!GC.includes(c), c);
});

test("kvux10 ?v: studyo-kurgu.css f20, studyo-kurgu.js f48 (Video + Görsel, TR + EN); eski sürüm yok", () => {
  for (const p of SAYFA) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.css\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.css?v=f20"], p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.js?v=f48"], p);
    assert.ok(!h.includes("studyo-kurgu.css?v=f19") && !h.includes("studyo-kurgu.js?v=f47"), p);
  }
});
