// node --test src/studyo-kvux1.test.mjs — 26.12 Kısa video kvux1: koyu sahne belirteçleri ve bekleme ekranı (yalnız CSS/HTML, JS ve sunucu değişmez).
// (GR-C1) tokens.css'e YALNIZ EKLEME: --renk-sahne-ok-zemin / -uyari-zemin / -hata-zemin / --renk-sahne-ok / -uyari (koyu temanın değerleri);
//         studyo-video.css sahne eşlemesi (.kr-sahne-k) --ok/--ok-soft/--warn/--warn-soft/--danger-soft'u bunlara bağlar → dışa aktarma notları okunur.
// (GR-C2) aynı eşlemeye --disabled-alan (sahne çukur tonu); sahnedeki pasif .btn düz kenarlı (O7), kilitli seçeneğin kesik çizgisi kalır.
// (GR-B1) #d-yuk odak halkası nötr (--ck-focus:var(--sahne-odak) üçlüsü), ray --yuzey-2 sahne çukuru; dönen halka sahnede nötr → görünür tek amber ilerleme dolusu.
// (AK-B1) iskelet: video.html + en/video.html'de .isk isk-kutu + .isk-izgara aria-busy; --iskelet/--iskelet-parlak sahneye eşli.
// (AK-B3) Vazgeç ilerleme satırında (.st-yuk-ust), btn btn-cizgi btn-kucuk — Görsel'deki ile aynı yer ve biçim (GC 3b eşi).
// ?v: tokens.css f21 (tokens.css'i yükleyen tüm sayfalar), studyo-video.css f33 (video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const TK = oku("assets/tokens.css"), VC = yorumsuz(oku("assets/studyo-video.css")), GC = yorumsuz(oku("assets/studyo-gorsel.css")), SC = yorumsuz(oku("assets/studyo.css"));
const TR = oku("video.html"), EN = oku("en/video.html"), GTR = oku("gorsel.html"), GEN = oku("en/visual.html");

/* WCAG göreli parlaklık / kontrast */
const lum = (hex) => { const v = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const deger = (blok, ad) => { const m = blok.match(new RegExp(`${ad.replace(/[-]/g, "\\-")}:(#[0-9a-f]{6})[;}]`)); assert.ok(m, ad); return m[1]; };
const koyuBlok = TK.slice(TK.indexOf(':root[data-theme="dark"]{'), TK.indexOf("}", TK.indexOf(':root[data-theme="dark"]{')));
const kokBlok = TK.slice(TK.indexOf(":root{"), TK.indexOf("}", TK.indexOf(":root{")));
const kural = (css, sec) => { const i = css.indexOf(sec + "{"); assert.ok(i >= 0, sec); return css.slice(i + sec.length + 1, css.indexOf("}", i)); };
const SAHNE = kural(VC, 'body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k');
const YUK = kural(VC, 'body[data-studyo="video"] #icerik #d-yuk');

test("C1 tokens.css: yeni sahne durum belirteçleri koyu temanın değerleriyle; mevcut belirteçler aynı", () => {
  const yeni = { "--renk-sahne-ok-zemin": "--ok-soft", "--renk-sahne-uyari-zemin": "--warn-soft", "--renk-sahne-hata-zemin": "--danger-soft", "--renk-sahne-ok": "--ok", "--renk-sahne-uyari": "--warn" };
  for (const [ad, koyu] of Object.entries(yeni)) {
    assert.equal((TK.match(new RegExp(`${ad}:`, "g")) || []).length, 1, ad + " tek tanım");
    assert.equal(deger(TK, ad), deger(koyuBlok, koyu), ad + " = koyu tema " + koyu);
  }
  // açık temanın ve sahnenin mevcut değerleri değişmedi (yalnız ekleme)
  assert.equal(deger(kokBlok, "--ok-soft"), "#e4f5ec");
  assert.equal(deger(kokBlok, "--warn-soft"), "#ffede5");
  assert.match(TK, /--sahne-bg:#101014;--sahne-yuzey:#1a1a20;--sahne-ink:#f4f4f7;--sahne-ink2:#b4b4c0;--sahne-cizgi:#2c2c33;--sahne-edge:#7a7a86;--sahne-accent:#ffb71b;/);
  assert.match(TK, /--renk-sahne-cukur:#22222a;--renk-sahne-yuzey-2:#1f1f26;--renk-sahne-hover:#2a2a33;--renk-sahne-ink3:#9c9ca6;--renk-sahne-on-accent:#0c0c0e;/);
  assert.match(TK, /--renk-sahne-eylem:#f4f4f5;--renk-sahne-segment:#2c2c36;--renk-sahne-segment-gorsel:#2e2e38;--renk-sahne-tehlike:#ff8f85;/);
});

test("C1 kontrast: sahnede not metni (--sahne-ink) her durum zemininde ≥ 4,5:1; durum çizgisi sahne yüzeyinde ≥ 3:1", () => {
  const ink = deger(TK, "--sahne-ink"), yuzey = deger(TK, "--sahne-yuzey");
  for (const z of ["--renk-sahne-ok-zemin", "--renk-sahne-uyari-zemin", "--renk-sahne-hata-zemin"]) assert.ok(kontrast(ink, deger(TK, z)) >= 4.5, z + " " + kontrast(ink, deger(TK, z)).toFixed(2));
  for (const c of ["--renk-sahne-ok", "--renk-sahne-uyari", "--renk-sahne-tehlike"]) assert.ok(kontrast(deger(TK, c), yuzey) >= 3, c);
  // studyo.css not kalıbı bu belirteçleri okuyor (zemin --*-soft, metin --ink, çizgi --ok/--warn/--danger)
  assert.match(SC, /\.not-ok\{background:var\(--ok-soft\);color:var\(--ink\);box-shadow:inset 3px 0 0 var\(--ok\)\}/);
  assert.match(SC, /\.not-uyari\{background:var\(--warn-soft\);color:var\(--ink\);box-shadow:inset 3px 0 0 var\(--warn\)\}/);
  assert.match(SC, /\.not-hata\{background:var\(--danger-soft\);color:var\(--ink\);box-shadow:inset 3px 0 0 var\(--danger\)\}/);
});

test("C1 + C2 studyo-video.css sahne eşlemesi: durum belirteçleri ve --disabled-alan sahneye bağlı", () => {
  for (const e of ["--ok:var(--renk-sahne-ok)", "--ok-soft:var(--renk-sahne-ok-zemin)", "--warn:var(--renk-sahne-uyari)", "--warn-soft:var(--renk-sahne-uyari-zemin)",
    "--danger-soft:var(--renk-sahne-hata-zemin)", "--danger:var(--renk-sahne-tehlike)", "--disabled-alan:var(--renk-sahne-cukur)", "--ink:var(--sahne-ink)", "color-scheme:dark"]) assert.ok(SAHNE.includes(e), e);
});

test("C2 (O7): sahnede pasif düğme düz kenarlı; kilitli seçenek (.cip / .kr-gorsel-kilit) kesik çizgili kalır", () => {
  assert.ok(VC.includes('body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .btn:is(:disabled,[aria-disabled="true"]):not([aria-busy="true"]):not(.cip *){border-style:solid}'));
  // genel pasif kural (kesik) kabukta aynı; sahne kuralı yalnız .btn'yi ve yalnız .kr-sahne-k'yi kapsar
  assert.match(SC, /\.btn:disabled,\.btn\[aria-disabled="true"\]:not\(\[aria-busy="true"\]\)\{background:var\(--disabled-alan,var\(--sunken\)\);border-color:var\(--line\);border-style:dashed;/);
  assert.ok(oku("assets/tasarim-sahne.css").includes("#gorsel-secim .cip>input[aria-disabled=true]+label{border-bottom:2px dashed var(--edge);color:var(--ink2)}"), "tas1: kilitli seçenekte kesik alt çizgi");
  assert.match(yorumsuz(oku("assets/studyo-kurgu.css")), /\.kr-gorsel-kilit\{[^}]*border:1px dashed var\(--line\)/);
  assert.equal((VC.match(/border-style:solid/g) || []).length, 1, "düz kenar kuralı tek");
  // yüksek karşıtlık: kesik çizgi gidince pasif işareti GrayText (studyo-kurgu.css .kr-ikon-d kalıbı)
  assert.match(VC, /@media \(forced-colors:active\)\{[^@]*body\[data-studyo="video"\] #icerik \.st-onizle \.kr-sahne-k \.btn:is\(:disabled,\[aria-disabled="true"\]\):not\(\[aria-busy="true"\]\):not\(\.cip \*\)\{color:GrayText;border-color:GrayText\}/);
});

test("B1 #d-yuk: odak nötr (--sahne-odak üçlüsü), ray --yuzey-2 sahne çukuru, dönen halka nötr; ilerleme dolusu amber kalır", () => {
  assert.ok(YUK.includes("--ck-focus:var(--sahne-odak);--focus:var(--ck-focus);--odak-halka:0 0 0 var(--ck-focus-off) var(--sahne-bg),0 0 0 calc(var(--ck-focus-off) + var(--ck-focus-w)) var(--ck-focus)"));
  assert.ok(!/--focus:var\(--sahne-accent\)/.test(VC) && !/var\(--sahne-accent\)\}?$/.test(YUK.split("--odak-halka:")[1] || ""), "amber odak halkası yok");
  assert.ok(YUK.includes("--yuzey-2:var(--renk-sahne-cukur)"), "ray koyu");
  assert.ok(YUK.includes("--accent:var(--sahne-accent)"), "ilerleme dolusu amber (studyo.css .st-ilerleme span → --accent)");
  assert.ok(YUK.includes("--accent-soft:var(--renk-sahne-cukur)") && YUK.includes("--accent-isaret:var(--sahne-ink2)"), "dönen halka sahnede nötr");
  assert.match(SC, /\.st-ilerleme\{[^}]*background:var\(--yuzey-2\)/);
  assert.match(SC, /\.st-ilerleme span\{[^}]*background:var\(--accent\)/);
  assert.match(SC, /\.st-cark\{[^}]*border:2px solid var\(--accent-soft\);border-top-color:var\(--accent-isaret\)/);
  // azaltılmış harekette sahnede duran yay (kabuktaki tek renk halka radyo düğmesi gibi okunuyordu)
  assert.match(VC, /@media \(prefers-reduced-motion:reduce\)\{\s*body\[data-studyo="video"\] #icerik #d-yuk \.st-cark\{border-color:var\(--renk-sahne-cukur\);border-top-color:var\(--sahne-ink2\)\}\s*\}/);
  // aynı üçlü örnek kartta (kr-ornek) ve sahnede (kr-sahne-k) de var: bekleme kartı artık onlarla tutarlı
  assert.ok(SAHNE.includes("--ck-focus:var(--sahne-odak)"));
});

test("B2 iskelet (kv2ux10: bir kare + dört sahne satırı): TR + EN .yuk-isk aria-busy; sahne eşlemesi; azaltılmış harekette ışıltı yok, yüksek karşıtlıkta çerçeve", () => {
  const satir = '<div class="isk-satir"><span class="isk isk-kutu"></span><div><span class="isk isk-sat o"></span><span class="isk isk-sat k"></span></div></div>';
  const izgara = '<div class="yuk-isk" aria-busy="true"><span class="isk isk-kutu"></span><div>' + satir.repeat(4) + '</div></div>';
  for (const [ad, h] of [["video.html", TR], ["en/video.html", EN]]) {
    const y = h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"'));
    assert.ok(y.includes(izgara), ad);
    assert.ok(!y.includes('<span class="isk-kutu">'), ad + ": sınıfsız kutu kalmadı");
  }
  assert.ok(YUK.includes("--iskelet:var(--renk-sahne-cukur)") && YUK.includes("--iskelet-parlak:var(--renk-sahne-hover)"));
  assert.match(SC, /\.isk\{[^}]*background:linear-gradient\(90deg,var\(--iskelet\) 0,var\(--iskelet-parlak\) 40%,var\(--iskelet\) 80%\)[^}]*animation:st-parla/);
  assert.match(SC, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\.isk\{animation:none;background:var\(--iskelet\)\}/);
  assert.match(VC, /@media \(forced-colors:active\)\{\s*body\[data-studyo="video"\] #icerik #d-yuk \.isk\{background:Canvas;border:1px solid GrayText\}/);
  // oran: 9:16 dar kare sütunu, öteki oranlarda iki eş sütun
  assert.match(VC, /#d-yuk \.yuk-isk\{display:grid;grid-template-columns:minmax\(0,2fr\) minmax\(0,3fr\)/);
  assert.match(VC, /:not\(:has\(#o-916:checked\)\) #icerik #d-yuk \.yuk-isk\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(VC, /:has\(#o-11:checked\) #icerik #d-yuk \.isk-kutu\{aspect-ratio:1\}/);
});

test("B3 Vazgeç: TR + EN ilerleme satırında btn btn-cizgi btn-kucuk; Görsel'deki satırla aynı yapı; kartın dibindeki eski düğme ve kural yok", () => {
  const satir = (h) => { const i = h.indexOf('<div class="st-yuk-ust">'); return h.slice(i, h.indexOf("</div>", i) + 6); };
  // yapı parça parça (Görsel'in metnine bayt bayt bağlanmaz): çark → durum metni (role=status) → Vazgeç
  const yapi = (s) => [/^<div class="st-yuk-ust"><span class="st-cark" aria-hidden="true"><\/span>/.test(s), /<p id="yuk-metin" role="status">[^<]+<\/p>/.test(s), /<button type="button" class="btn btn-cizgi btn-kucuk" id="yuk-vazgec">[^<]+<\/button><\/div>$/.test(s)];
  for (const [ad, h, g, lab] of [["video.html", TR, GTR, "Vazgeç"], ["en/video.html", EN, GEN, "Cancel"]]) {
    const s = satir(h);
    assert.ok(s.endsWith(`<button type="button" class="btn btn-cizgi btn-kucuk" id="yuk-vazgec">${lab}</button></div>`), ad);
    assert.deepEqual(yapi(s), [true, true, true], ad + ": çark + durum metni + Vazgeç");
    assert.deepEqual(yapi(satir(g)), [true, true, true], ad + ": Görsel'in Üretiliyor satırı aynı yapıda");
    assert.equal(h.split('id="yuk-vazgec"').length - 1, 1, ad + ": tek Vazgeç");
    assert.ok(!h.includes("btn-hafif btn-kucuk\" id=\"yuk-vazgec\""), ad);
    assert.ok(!/ style="/.test(h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"'))), ad + ": satır içi stil yok");
  }
  assert.ok(!VC.includes("#yuk-vazgec{align-self:flex-start}"), "eski dip kuralı kalktı");
  assert.ok(VC.includes('body[data-studyo="video"] #icerik #d-yuk .st-yuk-ust>p{flex:1 1 0;min-width:0}'));
  assert.ok(VC.includes('body[data-studyo="video"] #icerik #d-yuk .st-yuk-ust>#yuk-vazgec{flex:none;margin-inline-start:auto}'));
  // Görsel'deki eşi (kalıp kaynağı; değişmez)
  assert.ok(GC.includes("body[data-studyo=gorsel] #d-yuk .st-yuk-ust>p{flex:1 1 0;min-width:0}"));
  assert.ok(GC.includes("body[data-studyo=gorsel] #d-yuk .st-yuk-ust>#yuk-vazgec{flex:none;margin-inline-start:auto}"));
  // JS bağlantısı yalnız kimlikle (studyo-kabuk.js değişmedi)
  assert.match(oku("assets/studyo-kabuk.js"), /var vz=\$\('#yuk-vazgec'\);if\(vz\)vz\.addEventListener\('click',vazgec\);/);
});

test("kvux1 ?v: tokens.css f21 tokens.css'i yükleyen TÜM sayfalarda, studyo-video.css f33 video TR + EN; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const f of readdirSync(d)) { const p = d + "/" + f; if (statSync(p).isDirectory()) { if (!/^(assets|kit|_)/.test(f)) gez(p); } else if (f.endsWith(".html")) html.push(p); } };
  gez(new URL(".", S).pathname.replace(/\/$/, ""));
  let tk = 0, vd = 0;
  for (const p of html) {
    const h = readFileSync(p, "utf8");
    const t = h.match(/\/assets\/tokens\.css\?v=[a-z0-9]+/g) || [], v = h.match(/\/assets\/studyo-video\.css\?v=[a-z0-9]+/g) || [];
    if (t.length) { assert.deepEqual(t, ["/assets/tokens.css?v=f21"], p); tk++; }
    if (v.length) { assert.deepEqual(v, ["/assets/studyo-video.css?v=f62"], p); vd++; }
  }
  assert.ok(tk >= 58, "tokens.css " + tk);
  assert.equal(vd, 2);
});
