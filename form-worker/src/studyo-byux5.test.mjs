// node --test src/studyo-byux5.test.mjs — 27.12 Blog yazısı byux5 (byux YOL §1 byux5): form ve ilk ekran. Yalnız istemci (HTML + studyo-blog.css).
// a) 1280'de kayma (Y3): iki sütunda başlık satırı yapışkan ve --bl-bas-h yüksekliğinde; form ve ızgara yüksekliği bu payla hesaplanır
//    (1280×800 boş durumda scrollHeight 800, KVKK bandın üstünde tam); SEO yan sütunu ve kök kaydırma payı başlığın altında kalır.
//    Sığdırma: konu 80 px (destekleyen tarayıcıda yazdıkça büyür), bölüm payı --s2b, açılır satırlar ince imleçte 36 px.
// b) 390'da yapışkan birincil (A1-2): ≤768 bant alt sekme çubuğunun üstüne yapışır; bantta yalnız düğme + hak satırı (≤ 80 px);
//    data-ck-sabit'te studyo.css alt çubuk payı --ck-alt-ortu ile nötrlenir (!important yok); odaklanan alan bandın altında kalmaz.
// c) KVKK (G1-3): paragraf bandın dışında, hemen üstünde, DOM'da düğmeden önce; metin bayt bayt aynı (TR + EN); bağlantı hedefi --hedef-pay ile.
// d) 390 ilk ekranı (A1-1 + G1-1): alt yazı geri (13 px --ink3, display:none yok), konu 80 px, konunun altında 3 örnek çipi
//    (.st-ornek + data-konu, button type=button, 44 px, yatay kaydırma; kâğıttaki konularla aynı), kâğıttaki liste ≤768'de gizli,
//    geniş ekranda çipler gizli. Bağlama studyo-kabuk.js [data-konu] (değişmedi).
// e) Uzunluk segmentleri (G1-2 + A1-4): legend "Uzunluk (kelime)" / "Length (words)", alt etiket yalnız aralık + tabular-nums,
//    "Görselli" alt metni "kapak + bölümler · Pexels", segmentler min-width:0 + stretch. EN "Match a sample’s style" (Y5 / G1-4).
// f) Kapsam: yeni kurallar .bl-sayfa / .bl-* altında (.bo-* yok), !important yok; ?v studyo-blog.css f30 (4 sayfa), eski yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const SB = oku("assets/studyo-blog.css"), K = oku("assets/studyo-kabuk.js");
const TR = oku("blog.html"), EN = oku("en/blog.html");
const SBy = SB.replace(/\/\*[\s\S]*?\*\//g, "");
const blok = (css, bas) => { const i = css.indexOf(bas); assert.ok(i >= 0, "blok yok: " + bas); let d = 0; for (let j = css.indexOf("{", i); j < css.length; j++) { if (css[j] === "{") d++; else if (css[j] === "}" && !--d) return css.slice(i, j + 1); } throw new Error("kapanmayan blok " + bas); };
const kural = (css, sec) => { const i = css.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return css.slice(i + sec.length + 1, css.indexOf("}", i)); };
const iki = blok(SBy, "@container bl (min-width:720px){");
const dar = blok(SBy, "@media (max-width:768px){\n  #icerik.bl-sayfa");
const formBol = (h) => h.slice(h.indexOf('<form class="st-yaz" id="form"'), h.indexOf("</form>"));

const KVKK = {
  tr: '<p class="st-kvkk">Konu metnin taslak için yapay zekâ sağlayıcısına (ABD) iletilir; taslak, konusuyla birlikte hesabındaki geçmişe kaydedilir ve 3 gün saklanır. Kişisel veri yazma. <a href="/kvkk">KVKK Aydınlatma Metni</a></p>',
  en: '<p class="st-kvkk">Your topic text is sent to an AI provider (USA) to write the draft; the draft and its topic are saved to your account’s history for 3 days. Don’t include personal data. <a href="/en/privacy">KVKK privacy notice</a></p>',
};

/* ---------- a) 1280'de kayma ---------- */
test("a) --bl-bas-h başlık satırı payı; iki sütunda başlık yapışkan ve sabit yükseklikte, tanıtım satırı yalnız ekran okuyucuda", () => {
  assert.match(kural(SBy, ".st-icerik.bl-sayfa"), /--bl-bas-h:calc\(var\(--s3\) \+ var\(--s3\) \+ var\(--lh-h1\) \+ 1px\)/);
  assert.equal(kural(SBy, ".bl-sayfa>.st-bas"), "margin:0;padding:var(--s3) var(--st-kenar);border-bottom:1px solid var(--line);background:var(--surface)", "temel: dolgu s3 + 1px çizgi (pay hesabıyla eş)");
  const b = kural(iki, ".bl-sayfa>.st-bas");
  for (const p of ["position:sticky", "top:var(--st-ust)", "z-index:var(--ck-z-yapiskan)", "box-sizing:border-box", "height:var(--bl-bas-h)"]) assert.ok(b.includes(p), p);
  assert.match(kural(iki, ".bl-sayfa>.st-bas p"), /position:absolute;width:1px;height:1px;.*clip-path:inset\(50%\)/);
});

test("a) iki sütunda form ve ızgara yüksekliği başlık payıyla; form başlığın altına yapışır; SEO yan sütunu ve kök kaydırma payı başlığı aşar", () => {
  const iz = kural(iki, ".bl-sayfa .st-izgara");
  assert.ok(iz.includes("min-height:calc(100vh - var(--st-ust) - var(--bl-bas-h) - var(--cerez-h,0px))"));
  assert.ok(iz.includes("min-height:calc(100dvh - var(--st-ust) - var(--bl-bas-h) - var(--cerez-h,0px))"));
  const f = kural(iki, ".bl-sayfa form.st-yaz");
  assert.ok(f.includes("position:sticky;top:calc(var(--st-ust) + var(--bl-bas-h))"));
  assert.ok(f.includes("height:calc(100vh - var(--st-ust) - var(--bl-bas-h) - var(--cerez-h,0px))"));
  assert.ok(f.includes("height:calc(100dvh - var(--st-ust) - var(--bl-bas-h) - var(--cerez-h,0px))"));
  assert.doesNotMatch(iki, /height:calc\(100d?vh - var\(--st-ust\) - var\(--cerez-h/, "paysız eski yükseklik kalmadı");
  assert.ok(blok(SBy, "@container kr (min-width:976px){").includes(".bl-yan{position:sticky;top:calc(var(--st-ust) + var(--bl-bas-h) + 16px)}"));
  assert.ok(SBy.includes("@media (min-width:769px){html:has(main.bl-sayfa){scroll-padding-top:calc(var(--st-ust,48px) + var(--bl-bas-h,0px) + var(--s4))}}"));
});

test("a) 1280×800 sığdırma: konu 80 px (field-sizing ile en çok 8 satır), iki sütunda bölüm payı --s2b, açılır satır ince imleçte 36 (kaba 44 kalır)", () => {
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz .st-konu"), "min-height:80px;resize:vertical");
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz #konu"), "height:80px");
  assert.ok(SBy.includes("@supports (field-sizing:content){.bl-sayfa form.st-yaz #konu{field-sizing:content;height:auto;max-height:calc(8lh + var(--s2b) + var(--s2b) + 2px)}}"));
  assert.equal(kural(iki, ".bl-sayfa form.st-yaz>.st-alan,.bl-sayfa form.st-yaz>fieldset,.bl-sayfa form.st-yaz>.ses-satir"), "padding-block:var(--s2b)");
  assert.ok(iki.includes("@media (pointer:fine){.bl-sayfa form.st-yaz>.st-acilir>summary{min-height:36px}}"));
  assert.ok(SBy.includes("@media (pointer:coarse){.bl-sayfa form.st-yaz>.st-acilir>summary{min-height:var(--hedef,var(--dokunma))}}"), "dokunmada 44 aynen");
  assert.equal(kural(iki, ".bl-sayfa .st-gonder"), "position:sticky;bottom:0;z-index:var(--ck-z-ust);margin:0 calc(0px - var(--s4)) 0;padding:var(--s2) var(--s4) var(--s3)");
});

test("a) inceleme #2: iki sütunda KVKK bandın hemen üstüne yapışır (bottom --gonder-h, boşluk KVKK'nın üstünde), opak zemin", () => {
  assert.equal(kural(iki, ".bl-sayfa form.st-yaz>.st-kvkk"), "position:sticky;bottom:var(--gonder-h,0px);z-index:var(--ck-z-ust);margin-top:auto;background:var(--surface)");
  assert.match(K, /k\.setProperty\('--gonder-h',\(g\.offsetHeight\|\|0\)\+'px'\)/, "--gonder-h kabukta kökte ölçülüyor (değişmedi)");
});

test("a) inceleme #1: dar rayda ipucu açıkken ray --ck-z-bar (yapışkan başlığın üstünde); studyo.css ray koşullarıyla aynı genişlikler, çekmecede yok", () => {
  assert.ok(SBy.includes('@media (min-width:1280px){html:has(main.bl-sayfa)[data-menu="dar"] .st-rail:has(.st-link[data-ipucu]:is(:hover,:focus-visible)){z-index:var(--ck-z-bar)}}'));
  assert.ok(SBy.includes("@media (min-width:861px) and (max-width:1279px){html:has(main.bl-sayfa):not(.pn-cekmece) .st-rail:has(.st-link[data-ipucu]:is(:hover,:focus-visible)){z-index:var(--ck-z-bar)}}"));
  const ST = oku("assets/studyo.css");
  assert.ok(ST.includes('html[data-menu="dar"] .st-rail{z-index:var(--ck-z-yapiskan);overflow:visible}') && ST.includes("html:not(.pn-cekmece) .st-rail{z-index:var(--ck-z-yapiskan);overflow:visible}"), "ray kuralı studyo.css'te değişmedi");
});

/* ---------- b) 390'da yapışkan birincil ---------- */
test("b) ≤768 bant alt sekme çubuğunun üstüne yapışır (alt çubuk + safe-area + çerez), --ck-alt-ortu nötr, düğme 44 px, kök kaydırma payı --gonder-h içerir", () => {
  // byux12a: bant ve kök kaydırma payı yalnız tam kipte (kompaktta bant çekmecenin altına yapışık; body:not([data-kip=kompakt]) / >body[data-kip=kompakt])
  const YAP = 'body:not([data-kip=kompakt]) .bl-sayfa:not(:has(.st-onizle:is([data-gorunum="hata"],[data-gorunum="duvar"]))) form.st-yaz:not(:has(#st-kota-uyari:not([hidden]),textarea:not(#konu):focus)) .st-gonder';
  assert.equal(kural(dar, YAP), "position:sticky;bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px));z-index:var(--ck-z-ust)");
  assert.equal(kural(dar, ".bl-sayfa .st-gonder"), "padding-top:var(--s1b);padding-bottom:var(--s2)", "dolgu her durumda aynı (yapışık ya da değil)");
  assert.equal(kural(dar, ".bl-sayfa .st-gonder[data-ck-sabit]"), "--ck-alt-ortu:calc(var(--s2) - var(--s3) - env(safe-area-inset-bottom,0px))", "inceleme #3: A7 payı (s3 + alt-ortu + safe-area) = s2; safe-area bottom'da, iki kez sayılmaz");
  assert.equal(kural(dar, ".bl-sayfa .st-gonder .st-uret"), "min-height:44px");
  assert.ok(dar.includes('html:has(main.bl-sayfa):not(:has(.st-onizle:is([data-gorunum="hata"],[data-gorunum="duvar"]),#st-kota-uyari:not([hidden]),>body[data-kip=kompakt])){scroll-padding-bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--gonder-h,0px) + var(--s2))}'));
  assert.doesNotMatch(dar, /\.bl-sayfa \.st-gonder\{position:sticky/, "koşulsuz yapışkan bant kalmadı (inceleme #4/#5)");
  // LinkedIn L13 kalıbıyla aynı görünüm adları kabukta
  assert.match(K, /var GOR=\['bos','yuk','sonuc','hata','duvar'\];/);
  assert.match(K, /p\.setAttribute\('data-gorunum',v\)/);
  // studyo.css A7 kuralı değişmedi (--ck-alt-ortu ile hesaplanıyor)
  assert.match(oku("assets/studyo.css"), /\.st-gonder\[data-ck-sabit\]\{--ck-alt-ortu:var\(--alt-bar\);padding-bottom:calc\(var\(--s3\) \+ var\(--ck-alt-ortu,0px\) \+ env\(safe-area-inset-bottom,0px\)\)!important\}/);
  // bant boyu: üst --s2, hak satırı 12/16 ve düğmeye --s1 (gap s2 - s1)
  assert.match(kural(SBy, ".bl-sayfa .st-gonder"), /gap:var\(--s2\);.*padding:var\(--s2\) var\(--st-kenar\) var\(--s3\)/);
  assert.equal(kural(SBy, ".bl-sayfa .st-gonder .st-form-alt"), "margin:calc(0px - var(--s1)) 0 0;font:var(--t-12)");
});

test("b) bantta yalnız düğme + (kabuğun) hak/kota/turnstile/form-not öğeleri; KVKK bant dışında (TR + EN)", () => {
  for (const h of [TR, EN]) {
    const f = formBol(h), g = f.slice(f.indexOf('<div class="st-gonder">'));
    const bant = g.slice(0, g.indexOf("\n        </div>"));
    assert.ok(!bant.includes("st-kvkk"), "KVKK bantta değil");
    assert.match(bant, /^<div class="st-gonder">\n {10}<button type="submit" class="st-uret" id="uret">[^\n]*\n {10}<div id="turnstile"><\/div>\n {10}<p class="not" id="form-not" role="alert"><\/p>$/);
  }
  assert.match(K, /var yer=uretB\.parentNode!==form&&uretB\.parentNode\.children\.length===1\?uretB\.parentNode:uretB;/, "kota uyarısının yeri kabukta (değişmedi)");
});

/* ---------- c) KVKK ---------- */
test("c) KVKK metni bayt bayt aynı, form akışında bandın hemen üstünde ve DOM'da düğmeden önce (TR + EN)", () => {
  for (const [h, k] of [[TR, KVKK.tr], [EN, KVKK.en]]) {
    assert.equal(h.split('class="st-kvkk"').length - 1, 1);
    const f = formBol(h);
    assert.ok(f.includes("        " + k + "\n        <div class=\"st-gonder\">"), "bandın hemen üstünde, formun doğrudan çocuğu");
    assert.ok(f.indexOf(k) < f.indexOf('id="uret"'));
  }
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz>.st-kvkk"), "margin:0;padding:var(--s2) 0 max(var(--s2),calc(0px - var(--hedef-pay,0px)));border-top:1px solid var(--line);font:var(--t-12);color:var(--ink3)", "inceleme #6: alt pay dokunma payını içine alır");
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz>.st-kvkk a"), "display:inline-block;padding-block:max(0px,calc(0px - var(--hedef-pay,0px)));margin-block:min(0px,var(--hedef-pay,0px))");
  assert.ok(!SBy.includes(".st-gonder .st-kvkk"), "eski bant içi kural kalktı");
  // .bl-yy-bag hedefi byux2'de (aynı kalıp) duruyor
  assert.ok(SBy.includes(".bl-sayfa .bl-yayin .bl-yy-bag{display:inline-block;padding-block:max(0px,calc(0px - var(--hedef-pay,0px)));margin-block:min(0px,var(--hedef-pay,0px))}"));
});

/* ---------- d) 390 ilk ekranı ---------- */
test("d) ≤768 alt yazı geri (gizleme yok), 13 px --ink3 dengeli; konu 80 px; kâğıttaki örnek listesi gizli", () => {
  assert.ok(!/\.st-bas p\{display:none\}/.test(SBy), "alt yazı gizlenmiyor");
  assert.equal(kural(SBy, ".bl-sayfa>.st-bas p"), "color:var(--ink3);font:var(--t-13)");
  assert.equal(kural(dar, ".bl-sayfa>.st-bas p"), "margin-top:var(--s0);text-wrap:balance");
  assert.ok(!dar.includes("#konu{height:96px"), "96 px kalktı");
  assert.equal(kural(dar, ".bl-sayfa .bl-bos .st-ornekler"), "display:none");
  // EN alt yazı 390'da tek satıra sığacak kadar kısa (TR ile aynı uzunlukta)
  assert.ok(EN.includes('<h1 id="h-blog" tabindex="-1">Blog post</h1><p>Add a topic; get a draft with title, meta and subheadings.</p>'));
  assert.ok(TR.includes('<h1 id="h-blog" tabindex="-1">Blog yazısı</h1><p>Konunu yaz; başlığı, metası ve ara başlıklarıyla taslak çıksın.</p>'));
});

test("d) örnek çipleri: konu alanında, 3 button type=button .st-ornek + data-konu (kâğıttaki konularla aynı), grup adı görünür (TR + EN)", () => {
  for (const [h, ad, kisa] of [[TR, "Bir örnekle dene", ["Kafe sadakat programı", "Kod incelemesini hızlandırma", "Emlak ilan fotoğrafları"]],
    [EN, "Try an example", ["Café loyalty programme", "Faster code review", "Real estate listing photos"]]]) {
    const f = formBol(h);
    const alan = f.slice(0, f.indexOf("</div>\n        <fieldset"));
    const i = alan.indexOf('<div class="bl-ornek-cip" role="group" aria-labelledby="bl-ornek-ad"><span class="bl-ornek-ad" id="bl-ornek-ad">' + ad + "</span>");
    assert.ok(i > alan.indexOf('id="aktarim-not"') && i > alan.indexOf('id="konu-hata"'), "konunun altında, hata ve aktarım notunun ardında");
    const cip = [...alan.slice(i).matchAll(/<button type="button" class="st-ornek" data-konu="([^"]+)"><svg class="ikon"[^]*?<\/svg><span>([^<]+)<\/span><\/button>/g)];
    assert.deepEqual(cip.map((m) => m[2]), kisa);
    const kagit = [...h.slice(h.indexOf('class="st-ornekler"')).matchAll(/<button type="button" class="st-ornek" data-konu="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(cip.map((m) => m[1]), kagit, "dokununca kâğıttaki örnekle aynı konu dolar");
    assert.ok(!/ style=/.test(f), "satır içi stil yok");
  }
  // bağlama kabukta: tüm [data-konu] düğmeleri ilk kurulumda (yalnız konu dolar, odak konuda)
  // byux10 (#8): dokunmatikte odak konuya geçmez (cipBagla); fare/klavyede aynen
  assert.ok(K.includes("$$('[data-konu]').forEach(cipBagla);"));
  assert.ok(K.includes("konu.value=b.getAttribute('data-konu');konuSayacYaz();alanHata(konu,konuHataEl,'');"));
  assert.ok(K.includes("konu.focus();var s=konu.value.length;try{konu.setSelectionRange(s,s)}catch(x){}"));
});

test("d) çip görünümü: geniş ekranda gizli; ≤768 yatay kaydırmalı satır (kenara taşar), çip 44 px yuvarlak, metin tek satır", () => {
  assert.equal(kural(SBy, ".bl-sayfa .bl-ornek-cip"), "display:none");
  const s = kural(dar, ".bl-sayfa .bl-ornek-cip");
  for (const p of ["display:flex", "overflow-x:auto", "margin:var(--s2) calc(0px - var(--st-kenar)) 0", "padding:var(--s1) var(--st-kenar)", "scrollbar-width:none", "overscroll-behavior-x:contain"]) assert.ok(s.includes(p), p);
  const c = kural(dar, ".bl-sayfa .bl-ornek-cip .st-ornek");
  for (const p of ["flex:none", "width:auto", "min-height:44px", "border-radius:var(--ck-r-full)", "white-space:nowrap", "border-color:var(--edge)", "background:var(--surface)"]) assert.ok(c.includes(p), p);
  assert.ok(!/accent/.test(c), "çipte amber yok (tek amber)");
  assert.equal(kural(dar, ".bl-sayfa .bl-ornek-ad"), "flex:none;font:var(--t-13);color:var(--ink3);white-space:nowrap");
  assert.ok(SBy.includes(".bl-sayfa .bl-bos .st-ornek,.bl-sayfa .bl-ornek-cip .st-ornek{transition:background-color var(--sure-hizli) ease}"), "hareket yalnız azaltma tercihi yokken");
});

/* ---------- e) segmentler + EN adı ---------- */
test("e) legend birimli, alt etiket yalnız aralık; Görselli alt metni kısa; segmentler izin içinde ve eşit yükseklikte", () => {
  assert.ok(TR.includes('<legend class="st-etiket">Uzunluk <span class="zor">(kelime)</span></legend>'));
  assert.ok(EN.includes('<legend class="st-etiket">Length <span class="zor">(words)</span></legend>'));
  for (const s of ["Kısa<small>450–600</small>", "Orta<small>800–1050</small>", "Uzun<small>1250–1600</small>", "<small>kapak + bölümler · Pexels</small>"]) assert.ok(TR.includes(s), s);
  for (const s of ["Short<small>450–600</small>", "Medium<small>800–1,050</small>", "Long<small>1,250–1,600</small>", "<small>cover + sections · Pexels</small>"]) assert.ok(EN.includes(s), s);
  assert.ok(!/sözcük<\/small>|words<\/small>|bölüm görselleri|section images/.test(TR + EN));
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz .st-bolum"), "align-items:stretch");
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz .st-bolum>.cip,.bl-sayfa form.st-yaz .st-bolum>.cip>label"), "min-width:0");
  assert.equal(kural(SBy, ".bl-sayfa form.st-yaz .st-bolum small"), "font-variant-numeric:tabular-nums");
});

test("e) EN üslup satırı \"Match a sample’s style\" (Video ve Görsel ile aynı); TR adı aynen", () => {
  assert.ok(EN.includes("</svg>Match a sample’s style<span class=\"st-ozet\" id=\"stil-ozet\"></span></summary>"));
  assert.ok(!EN.includes("Write like an example"));
  assert.ok(TR.includes("</svg>Örnek metinden yaz<span class=\"st-ozet\" id=\"stil-ozet\"></span></summary>"));
});

/* ---------- f) kapsam + ?v ---------- */
test("f) byux5 kuralları .bl-sayfa altında (ya da html:has(main.bl-sayfa)); .bo-* değişmedi; !important yok", () => {
  assert.doesNotMatch(SB, /!important/);
  const yeni = SBy.split("\n").filter((l) => /bl-ornek|bl-bas-h|st-kvkk|field-sizing|st-form-alt|ck-alt-ortu|tabular-nums\}|align-items:stretch\}/.test(l) && l.includes("{"));
  assert.ok(yeni.length >= 10, "yeni kurallar bulundu: " + yeni.length);
  for (const l of yeni) for (const sec of l.replace(/^\s*@[^{]+\{/, "").split("{")[0].split(/,(?![^(]*\))/)) {
    const x = sec.trim(); if (!x || x.startsWith("--")) continue;
    // byux12a: kompakt kip kuralları body[data-studyo=blog][data-kip=kompakt] .bl-sayfa altında
    assert.ok(/^(\.bl-sayfa|\.st-icerik\.bl-sayfa|\.bl-[a-z-]+[{ ]?|html:has\(main\.bl-sayfa\)|body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa )/.test(x) && !/\.bo-/.test(x), x);
  }
});

test("f) ?v: studyo-blog.css f30 (blog TR + EN, Otomatik blog TR + EN); eski sürüm hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let n = 0;
  for (const p of html) { const h = oku(p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p); n += (h.match(/\/assets\/studyo-blog\.css\?v=f55"/g) || []).length; }
  assert.equal(n, 4);
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f55">'), p);
});
