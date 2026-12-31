// node --test src/smc-gorsel-gkux2.test.mjs — Görsel ve karusel gkux2: 390 ilk ekranı (YOL gkux2). Ağ yok, yalnız gorsel.html, en/visual.html, studyo-gorsel.css.
// 1) <1024 yapışkan gönder bandı: .st-gonder içinde .gs-bant (#uret + #form-not) alt çubuğun üstüne yapışır; .gs-akis (hak satırı #st-form-alt,
//    #turnstile, KVKK) akışta kalır. ≥1024 ve çekmecede (kompakt) iki kutu da display:contents: eski tek bant aynen. scroll-padding-bottom bant kadar artar.
// 2) Örnek konu şeridi: konu alanının altında 3 data-konu düğmesi (btn-cizgi btn-kucuk, yatay kaydırma, 44 px); davranış kabuktaki [data-konu]
//    bağı (studyo-kabuk.js değişmez). Tuvaldeki eş liste <1024'te gizli. GC'de order: yok, görsel sıra DOM sırası.
// 3) Terim kart → slayt (TR + EN slides), EN "Match a sample’s style"; 4) Yeni taslak simgesi + (ekle); 5) alt başlıkta "Her slayt ayrı PNG olarak da iner."
// + hak/KVKK metinleri bayt bayt aynı, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TR = oku("gorsel.html"), EN = oku("en/visual.html"), GC = oku("assets/studyo-gorsel.css");
const K = oku("assets/studyo-kabuk.js"), HAK = oku("assets/hak-cip.js");
const SAYFA = [["tr", TR], ["en", EN]];

/* düz CSS'te bir @media bloğunun gövdesi (iç içe parantez sayılır) */
function medya(css, bas) {
  const i = css.indexOf(bas);
  assert.ok(i >= 0, "medya yok: " + bas);
  let j = css.indexOf("{", i), der = 0;
  for (let k = j; k < css.length; k++) { if (css[k] === "{") der++; else if (css[k] === "}" && --der === 0) return css.slice(j + 1, k); }
  throw new Error("kapanmayan blok: " + bas);
}
function gonder(html) {
  const i = html.indexOf('<div class="st-gonder">'), j = html.indexOf("</form>", i);
  assert.ok(i > 0 && j > i, "st-gonder bulunamadı");
  return html.slice(i, j);
}

test("1a) gönder bandı işaretleme: .gs-bant = #uret + #form-not; .gs-akis = #st-form-alt + #turnstile + KVKK (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const g = gonder(h);
    const b = g.indexOf('<div class="gs-bant">'), a = g.indexOf('<div class="gs-akis">');
    assert.ok(b > 0 && a > b, ad + ": iki kutu sırayla");
    const bant = g.slice(b, a), akis = g.slice(a);
    assert.ok(bant.includes('<button type="submit" class="st-uret" id="uret">'), ad + ": #uret bantta");
    assert.ok(bant.includes('<p class="not" id="form-not" role="alert"></p>'), ad + ": #form-not bantta");
    assert.ok(!/st-kvkk|st-form-alt|turnstile/.test(bant), ad + ": bantta hak/KVKK/turnstile yok");
    assert.ok(akis.includes('<p class="st-form-alt ipucu" id="st-form-alt" aria-live="polite" hidden></p>'), ad + ": hak satırı akışta, hak-cip.js'in kurduğu öğeyle aynı öznitelikler");
    assert.ok(akis.indexOf('id="st-form-alt"') < akis.indexOf('<div id="turnstile"></div>') && akis.indexOf('<div id="turnstile"></div>') < akis.indexOf('class="st-kvkk"'), ad + ": hak → turnstile → KVKK");
    assert.equal((h.match(/id="st-form-alt"/g) || []).length, 1, ad + ": tek hak satırı");
    assert.equal((h.match(/id="turnstile"/g) || []).length, 1, ad + ": turnstile tek ve gizlenmiyor");
  }
});

test("1b) hak-cip.js sayfadaki #st-form-alt'ı kullanır (#uret artık .st-gonder'in doğrudan çocuğu değil); hak-cip.js ve kabuk değişmedi", () => {
  assert.ok(HAK.includes("FA=d.getElementById('st-form-alt');if(FA)return FA;"), "önce sayfadaki öğe aranır");
  assert.ok(HAK.includes("FA.id='st-form-alt';FA.className='st-form-alt ipucu';FA.setAttribute('aria-live','polite');FA.hidden=true;"), "yedek öğe aynı öznitelikte");
  assert.ok(K.includes("$$('[data-konu]').forEach(cipBagla);") && K.includes("konu.value=b.getAttribute('data-konu');"), "örnek düğmeleri [data-konu] ile bağlanır (byux10: cipBagla)");
});

test("1c) hak ve KVKK metinleri, #uret içeriği bayt bayt aynı (TR + EN)", () => {
  /* gkux16 (K1): ad parçası id aldı (Biçim seçimiyle "Görsel yaz"); bedel parçası bayt bayt aynı */
  assert.ok(TR.includes('<span id="gs-uret-ad">Karusel yaz</span><span class="st-bedel">1 hak</span></button>'));
  assert.ok(EN.includes('<span id="gs-uret-ad">Write carousel</span><span class="st-bedel">1 credit</span></button>'));
  assert.ok(TR.includes('<p class="st-kvkk">Konu metnin taslak için yapay zekâ sağlayıcısına (ABD) iletilir; taslak, konusuyla birlikte hesabındaki geçmişe kaydedilir ve 3 gün saklanır. Kişisel veri yazma. <a href="/kvkk">KVKK Aydınlatma Metni</a></p>'));
  assert.ok(EN.includes('<p class="st-kvkk">Your topic text is sent to an AI provider (USA) to write the draft; the draft and its topic are saved to your account’s history for 3 days. Don’t include personal data. <a href="/en/privacy">Privacy notice (KVKK)</a></p>'));
  assert.ok(TR.includes('<span class="st-balon" id="hak-balon" role="tooltip">Her üretim 1 hak kullanır.</span>'));
});

test("1d) CSS: kutular varsayılan display:contents; <1024 ilk ekranda bant yapışkan (yalnız yükseklik ≥501), 48 px düğme, alt çubuk + safe-area üstünde; akış kutusu", () => {
  assert.ok(GC.includes("body[data-studyo=gorsel] #form :is(.gs-bant,.gs-akis){display:contents}"));
  const m = medya(GC, "@media (max-width:1023px){\n  body[data-studyo=gorsel] #form .gs-ornek-ad");
  assert.ok(m.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .st-gonder{display:contents}"));
  assert.ok(m.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .gs-bant{display:flex;flex-direction:column;"));
  assert.ok(m.includes("#form .gs-bant .st-uret{min-height:var(--s-px48)}"));
  assert.ok(m.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .gs-akis{display:flex;flex-direction:column;gap:var(--s2);padding-bottom:var(--s4)}"));
  assert.ok(!/position:sticky|scroll-padding-bottom/.test(m), "yapışma ve kaydırma payı yükseklik koşullu blokta");
  const y = medya(GC, "@media (max-width:1023px) and (min-height:501px){");
  assert.ok(y.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .gs-bant{position:sticky;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cerez-h,0px));z-index:var(--ck-z-ust)}"));
  assert.ok(y.includes("html:has(>body[data-studyo=gorsel]:not([data-kip=kompakt])){scroll-padding-bottom:calc(var(--gs-bant-h) + "), "scroll-padding bant kadar");
  const a = medya(GC, "@media (max-width:860px) and (min-height:501px){");
  assert.ok(a.includes("#form .gs-bant{bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px))}"), "≤860 alt sekme çubuğunun üstünde");
  assert.ok(a.includes("scroll-padding-bottom:calc(var(--alt-bar) + var(--gs-bant-h) + "));
  assert.ok(GC.includes("html:has(>body[data-studyo=gorsel]){--gs-bant-h:calc(var(--s-px48) + var(--s2) + var(--s2) + 1px);"), "bant yüksekliği kökte tanımlı");
});

test("1d-2) plan bilgisi alınamadıysa kabuk uyarısı bantta (#uret'in üstü): sıkı düzen (düğme sağda, grid alanı, order yok), kaydırma payı uyarı kadar artar", () => {
  assert.ok(K.includes("var yer=uretB.parentNode!==form&&uretB.parentNode.children.length===1?uretB.parentNode:uretB;"), "uyarı #uret'in kardeşi olarak eklenir (bant içi)");
  const m = medya(GC, "@media (max-width:1023px){\n  body[data-studyo=gorsel] #form .gs-ornek-ad");
  assert.ok(m.includes("#form .gs-bant>.st-kota-uyari .ck-uyari__govde{display:grid;grid-template-columns:minmax(0,1fr) auto;"));
  assert.ok(m.includes("#form .gs-bant>.st-kota-uyari .ck-uyari__eylem{grid-column:2;grid-row:1/span 3;margin-top:0}"));
  assert.ok(medya(GC, "@media (max-width:1023px) and (min-height:501px){").includes("html:has(>body[data-studyo=gorsel]:not([data-kip=kompakt])){scroll-padding-bottom:calc(var(--gs-bant-h) + var(--gs-ek) + ")); // dalga2a: uyarı, doğrulama notu ve form hatası aynı payda
  const a = medya(GC, "@media (max-width:860px) and (min-height:501px){");
  assert.ok(a.includes("html:has(>body[data-studyo=gorsel]:not([data-kip=kompakt])){scroll-padding-bottom:calc(var(--alt-bar) + var(--gs-bant-h) + var(--gs-ek) + "));
  assert.ok(GC.includes("--gs-uyari-h:calc(var(--s9) * 3)}"));
});

test("1d-3) kısa ekran (yükseklik ≤500, yatay telefon): bant yapışmaz, kaydırma payı studyo.css varsayılanında; yapışkan/pay kuralı koşulsuz blokta yok", () => {
  const kosulsuz = GC.split(/@media \(max-width:(1023|860)px\) and \(min-height:501px\)\{/)[0];
  assert.ok(!/\.gs-bant\{[^}]*position:sticky/.test(kosulsuz), "koşulsuz yapışkan bant yok");
  assert.ok(!/body\[data-studyo=gorsel\]:not\(\[data-kip=kompakt\]\)\)\{scroll-padding-bottom/.test(kosulsuz), "koşulsuz kaydırma payı yok");
  assert.equal((GC.match(/and \(max-width:\d+px\) and \(min-height:501px\)\{|@media \(max-width:\d+px\) and \(min-height:501px\)\{/g) || []).length, 2);
  assert.equal((GC.match(/@media screen and \(min-height:501px\)\{/g) || []).length, 1, "tas5: sonucun yapışkan İndir / Paylaş çubuğu da yalnız uzun ekranda");
});

test("1e) ≥1024 ve çekmece düzeni değişmedi: eski yapışkan .st-gonder kuralları aynen", () => {
  const g = medya(GC, "@media (min-width:1024px){\n  body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .st-gonder"); // tas2: sağ panelin alt bandı, panel boşluğu s5
  assert.ok(g.includes("body[data-studyo=gorsel]:not([data-kip=kompakt]) #form .st-gonder{position:sticky;bottom:0;z-index:var(--ck-z-ust);margin:auto calc(0px - var(--s5)) 0;padding:var(--s3) var(--s5);border-top:1px solid var(--line);background:var(--surface)}"));
  assert.ok(GC.includes("body[data-studyo=gorsel][data-kip=kompakt] #form .st-gonder{position:sticky;bottom:0;z-index:var(--ck-z-ust);margin:auto calc(0px - var(--s4)) 0;padding:var(--s3) var(--s4) calc(var(--s3) + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--surface)}"));
  /* <1024 kuralları yalnız ilk ekranda (kompakt dışı): çekmecede bant ve şerit kuralı yok */
  const m = medya(GC, "@media (max-width:1023px){\n  body[data-studyo=gorsel] #form .gs-ornek-ad");
  for (const sat of m.split("\n").filter((s) => /\.gs-bant\{|\.st-gonder\{|\.gs-akis\{|\.gs-ornek-serit\{/.test(s))) assert.ok(sat.includes(":not([data-kip=kompakt])"), "kompakt dışı: " + sat.trim().slice(0, 80));
});

test("2a) örnek şeridi: konu alanının hemen altında 3 data-konu düğmesi, btn-cizgi btn-kucuk; tuvaldeki listenin konularıyla aynı (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const i = h.indexOf('<div class="gs-ornek-serit" role="group" aria-labelledby="gs-ornek-ad">');
    assert.ok(i > 0, ad + ": şerit var");
    assert.ok(h.lastIndexOf('<p class="ck-uyari ck-uyari--bilgi" id="aktarim-not" hidden></p>', i) > h.indexOf('id="konu"'), ad + ": konu alanından sonra");
    assert.ok(i < h.indexOf('<fieldset class="cipler">'), ad + ": slayt sayısından önce");
    const s = h.slice(i, h.indexOf("</div>\n        </div>", i));
    const dug = [...s.matchAll(/<button type="button" class="btn btn-cizgi btn-kucuk" data-konu="([^"]+)">[^<]+<\/button>/g)].map((x) => x[1]);
    assert.equal(dug.length, 3, ad + ": 3 düğme");
    const bos = h.slice(h.indexOf('<div class="st-ornekler">'), h.indexOf('<div class="st-yuzey st-yuk"'));
    const tuval = [...bos.matchAll(/class="st-ornek" data-konu="([^"]+)"/g)].map((x) => x[1]);
    assert.deepEqual(dug, tuval, ad + ": tuvaldeki örneklerin eşi");
    assert.ok(s.includes(ad === "tr" ? '<p class="gs-ornek-ad" id="gs-ornek-ad">Örnek konular</p>' : '<p class="gs-ornek-ad" id="gs-ornek-ad">Example topics</p>'));
  }
});

test("2b) şerit CSS (tas2: her genişlikte konu kutusunun altında); <1024'te yatay kaydırma, 44 px; sahnedeki eş liste görünmez", () => {
  assert.ok(GC.includes("body[data-studyo=gorsel] #form .gs-ornek-serit{display:none}"));
  const m = medya(GC, "@media (max-width:1023px){\n  body[data-studyo=gorsel] #form .gs-ornek-ad");
  assert.ok(GC.includes("\nbody[data-studyo=gorsel]:not([data-kip=kompakt]) #form .gs-ornek-serit{display:grid;"));
  assert.ok(/#form \.gs-ornek-kay\{display:flex;[^}]*overflow-x:auto;/.test(m), "yatay kaydırma");
  assert.ok(m.includes("#form .gs-ornek-kay>.btn{flex:none;min-height:var(--dokunma);white-space:nowrap}"), "44 px hedef");
  assert.ok(m.includes("margin-block-start:calc(0px - var(--s1));padding:var(--s1) var(--s4);overflow-x:auto;"), "odak halkası üstte kırpılmaz (üst pay + eşit eksi kenar)");
  /* gk2ux1: konu bir örneğin kendisiyse (aria-pressed) ezilecek yazı yok, şerit kalır; kullanıcının kendi yazısında yine kalkar */
  assert.ok(GC.includes('\nbody[data-studyo=gorsel]:not([data-kip=kompakt]) #form:has(#konu:not(:placeholder-shown)):not(:has(.gs-ornek-serit [aria-pressed="true"])) .gs-ornek-serit{display:none}'), "yazılmış konu varken şerit yok (onaysız ezme olmaz)");
  for (const h of [TR, EN]) assert.ok(/<textarea class="st-girdi st-konu" id="konu"[^>]* placeholder="[^"]+"/.test(h), "konu alanında boş olmayan placeholder (:placeholder-shown çalışır)");
  assert.ok(oku("assets/tasarim-sahne.css").includes("#d-bos>:is(.st-simge,.kr-ornek,.st-ornekler){display:none}"));
});

test("2c) GC'de order: yok; boş durum kuralları yerinde (görsel sıra DOM sırası); tek istisna gkux6 hata/duvar kartı (O8)", () => {
  /* gkux6: <1024'te görünür #d-hata / #d-duvar kartı formun üstüne çıkar; başka order kuralı yok */
  const ist = "body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}";
  assert.ok(GC.includes(ist), "gkux6 istisnası");
  /* kaux8f: aynı kartın yer tutucusu (duvar gelmeden aynı yerde durur) */
  const yer = "html[data-gs-duvar] body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>#d-duvar[hidden]){order:-1;";
  assert.equal(GC.split(yer).length, 2, "kaux8f yer tutucusu");
  /* tas2: kısa ekranda önce konu (order:0); hak yanıtı beklenirken sahnenin yeri ayrılır (::before order:-1) */
  const kisa = "@media (max-width:1023px) and (max-height:760px){html:not([data-gs-bekle]) body[data-studyo=gorsel] main#icerik#icerik .st-izgara>.st-onizle:has(>#d-bos:not([hidden])){order:0}}";
  const bekle = '::before{content:"";display:block;flex:none;order:-1;height:calc(96px + clamp(212px,30dvh,340px) + var(--s1));';
  /* tas5: telefonda yalnız çerez bandı açıkken aynı DOM sırası (order:0) */
  const bant = "html.ckb-acik:not([data-gs-bekle]) body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik#icerik .st-izgara>.st-onizle:has(>#d-bos:not([hidden])){order:0}";
  for (const s of [kisa, bekle, bant]) assert.equal(GC.split(s).length, 2, s.slice(0, 60));
  assert.ok(!/(^|[;{\s])order\s*:/.test(GC.replace(ist, "").replace(yer, "").replace(kisa, "").replace(bekle, "").replace(bant, "")), "order kalmadı");
});

test("3) terim: kart → slayt (TR), cards → slides (EN); EN örnek metin akordeonu \"Match a sample’s style\"", () => {
  for (const s of ['<legend class="st-etiket">Slayt sayısı</legend>', '<label for="u-5">5 slayt<small>', '<label for="u-7">7 slayt<small>', '<label for="u-10">10 slayt<small>', '<legend class="st-etiket" id="gs-gorsel-ad">Slayt görselleri</legend>',
    "her slaytın metnini", "<span>Slayt metinlerini kopyala</span>", '<p class="st-motor-yer">Slaytlar aşağıda.', "için slayt slayt karusel taslağı"]) assert.ok(TR.includes(s), s);
  for (const s of ['<legend class="st-etiket">Number of slides</legend>', '<label for="u-5">5 slides<small>', '<label for="u-7">7 slides<small>', '<label for="u-10">10 slides<small>', '<legend class="st-etiket" id="gs-gorsel-ad">Slide images</legend>',
    "we write every slide from cover to close", "<span>Copy slide text</span>", '<p class="st-motor-yer">The slides are below.', "slide-by-slide carousel draft", "Match a sample’s style<span class=\"st-ozet\" id=\"stil-ozet\"></span>"]) assert.ok(EN.includes(s), s);
  const gorunen = (h) => h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  assert.ok(!/\b(kart|kartı|kartın|kartları|Kart|Kartlar)\b/.test(gorunen(TR)), "TR sayfada kart terimi kalmadı");
  assert.ok(!/\bcards?\b/i.test(gorunen(EN)), "EN sayfada card terimi kalmadı");
  assert.ok(!EN.includes("Write like an example"));
  assert.ok(TR.includes("Örnek metinden yaz<span"), "TR akordeon adı aynen");
});

test("4) Yeni taslak: kalem yerine + (ekle) simgesi; düğme ve davranış aynı (TR + EN)", () => {
  const ART = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';
  assert.ok(TR.includes('<button type="button" class="btn btn-hafif btn-kucuk" id="yeni-taslak">' + ART + "<span>Yeni taslak</span></button>"));
  assert.ok(EN.includes('<button type="button" class="btn btn-hafif btn-kucuk" id="yeni-taslak">' + ART + "<span>New draft</span></button>"));
  // davranış aynı: formu açar ve konuyu seçer (gkux1 araya Geri al bildirimini kapatan gecBekBitir() ekledi)
  assert.match(K, /var yd=\$\('#yeni-taslak'\);if\(yd\)yd\.addEventListener\('click',function\(\)\{(?:gecBekBitir\(\);)?formAc\(konu,yd\);konu\.select\(\)\}\);/);
});

test("5) alt başlık: slayt dili + \"Her slayt ayrı PNG olarak da iner.\" (EN eşi)", () => {
  /* gkux16 (K1): alt başlık id aldı (Biçim "Tek görsel"de cümle değişir; studyo-medya.js) */
  assert.ok(TR.includes('<h1 id="h-gorsel" tabindex="-1">Görsel ve karusel</h1><p id="gs-alt">Konunu yaz; slaytları ve gönderi açıklamasını biz yazalım. Her slayt ayrı PNG olarak da iner.</p>'));
  assert.ok(EN.includes('<h1 id="h-gorsel" tabindex="-1">Images &amp; carousels</h1><p id="gs-alt">Describe your topic; we write the slides and the caption. Each slide also downloads as a separate PNG.</p>'));
});

test("?v: studyo-gorsel.css her iki sayfada tek ve güncel", () => {
  for (const [ad, h] of SAYFA) {
    assert.equal((h.match(/studyo-gorsel\.css\?v=/g) || []).length, 1, ad);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-gorsel.css?v=f65">'), ad);
  }
});
