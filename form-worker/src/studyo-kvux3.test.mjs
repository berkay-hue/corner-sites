// node --test src/studyo-kvux3.test.mjs — 26.12 Kısa video kvux3: ilk ekran (form, örnekler, yapışkan bant). Yalnız video.html, en/video.html,
// studyo-video.css; JS, kabuk, Görsel dosyaları ve sunucu değişmez. Ağ yok.
// (AK-A1) konu alanının altında örnek konu şeridi (.vd-ornek-serit, Görsel .gs-ornek-serit eşi): 3 btn btn-cizgi btn-kucuk + data-konu; davranış
//         kabuktaki [data-konu] bağı (konuyu doldurur, odak konuya). <1024 ilk ekranda görünür; kompakt kipte ve konu doluyken gizli; tuvaldeki eş liste
//         <1024'te gizli. #d-bos>* order kuralları kalktı; yalnız tek sütunda (kapsayıcı <600) örnekler önizlemeden önce kalır (inceleme 1).
//         <1024'te konu 3 satır, şerit adı yalnız ekran okuyucuda (.sr): 390 ilk ekranda Sahne görselleri bandın üstünde (inceleme 2).
//         Boş durum metni sonucu söyler ("MP4" geçmez, WebM düşüşü).
// (AK-A2 = GR-A1) seçili Oran / Sahne görselleri kartı nötr: --ck-surface-3 + --sel-mark 2 px + sağ üstte ✓ (::after); Oran simgesi --ink, zeminsiz;
//         forced-colors kuralı ve kilitli kesik çizgi aynen.
// (GR-A2) örnek ✦ simgesi --ink3, hover'da --ink2.
// (AK-A3) gönder bandı gkux2 kalıbı: bantta yalnız #uret + #form-not; hak satırı (#st-form-alt), #turnstile ve KVKK akışta. Metinler aynen.
//         scroll-padding-bottom bant kadar; bant ≤ 80 px; ≥1024 ve çekmece düzeni değişmez.
// (AK-A4, yalnız EN) "Match a sample’s style", "Privacy notice (KVKK)" (4 yer, K7), "Duration" → "Length".
// (DG-A2) örnek konudan süre ifadesi çıktı. (Y2) Yeni taslak simgesi "+".
// kv2ux3: seçili örnekte şerit kalır (aria-pressed), satır içinde görünür "Örnek:" (.vd-ornek-et).
// ?v: studyo-video.css f33 (video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const TR = oku("video.html"), EN = oku("en/video.html");
const VC = yorumsuz(oku("assets/studyo-video.css")), K = oku("assets/studyo-kabuk.js"), HAK = oku("assets/hak-cip.js");
/* tas1: yeni kuruluşun kuralları ortak sahne katmanında */
const TS = oku("assets/tasarim-sahne.css").replace(/\/\*[\s\S]*?\*\//g, "");
const SAYFA = [["tr", TR], ["en", EN]];
const B = 'body[data-studyo="video"] #icerik #form ';
const IK = 'body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik #form ';

/* düz CSS'te bir @media bloğunun gövdesi (iç içe parantez sayılır) */
function medya(css, bas) {
  const i = css.indexOf(bas);
  assert.ok(i >= 0, "medya yok: " + bas);
  let der = 0;
  for (let k = css.indexOf("{", i); k < css.length; k++) { if (css[k] === "{") der++; else if (css[k] === "}" && --der === 0) return css.slice(css.indexOf("{", i) + 1, k); }
  throw new Error("kapanmayan blok: " + bas);
}
const SERIT_M = () => medya(VC, "@media (max-width:1023px){\n  \n  " + IK + "textarea.st-konu{height");
function gonder(html) {
  const i = html.indexOf('<div class="st-gonder">'), j = html.indexOf("</form>", i);
  assert.ok(i > 0 && j > i, "st-gonder bulunamadı");
  return html.slice(i, j);
}
const tuvalKonu = (h) => [...h.slice(h.indexOf('<div class="st-ornekler">'), h.indexOf('<div class="st-yuzey st-yuk"')).matchAll(/class="st-ornek" data-konu="([^"]+)"/g)].map((x) => x[1]);

test("A1 örnek şeridi: konu alanının hemen altında, Süre'den önce; 3 btn-cizgi btn-kucuk data-konu, tuvaldeki örneklerin eşi (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const i = h.indexOf('<div class="vd-ornek-serit" role="group" aria-labelledby="vd-ornek-ad">');
    assert.ok(i > 0, ad + ": şerit var");
    assert.ok(i > h.indexOf('<p class="not" id="aktarim-not" hidden></p>') && i > h.indexOf('id="konu"'), ad + ": konu alanından sonra");
    assert.ok(i < h.indexOf('<fieldset class="cipler" id="ts-sure">'), ad + ": Süre'den önce");
    const s = h.slice(i, h.indexOf("</div>\n        </div>", i));
    const dug = [...s.matchAll(/<button type="button" class="btn btn-cizgi btn-kucuk" data-konu="([^"]+)">[^<]+<\/button>/g)].map((x) => x[1]);
    assert.equal(dug.length, 3, ad + ": 3 düğme");
    assert.deepEqual(dug, tuvalKonu(h), ad + ": tuvaldeki örneklerin eşi");
    assert.ok(s.includes(ad === "tr" ? '<p class="vd-ornek-ad sr" id="vd-ornek-ad">Örnek konular</p>' : '<p class="vd-ornek-ad sr" id="vd-ornek-ad">Example topics</p>'), ad + ": şerit adı (yalnız ekran okuyucuda; grup adı)");
    assert.ok(!/data-ck-birincil|btn-ana|btn-ink/.test(s), ad + ": şeritte amber/birincil yok");
    assert.equal((h.match(/id="vd-ornek-ad"/g) || []).length, 1, ad);
  }
  // davranış kabukta aynen (K:940 civarı): tık konuyu doldurur, sayaç + hata temizlenir, odak konuya, imleç sona
  // byux10: işleyici cipBagla'da; fare/klavyede aynen (odak konuya, imleç sonda), dokunmatikte odak taşınmaz
  assert.ok(K.includes("$$('[data-konu]').forEach(cipBagla);"));
  assert.ok(K.includes("konu.value=b.getAttribute('data-konu');konuSayacYaz();alanHata(konu,konuHataEl,'');"));
  assert.ok(K.includes("konu.focus();var s=konu.value.length;try{konu.setSelectionRange(s,s)}catch(x){}"));
});

test("A1 şerit CSS (tas1: her genişlikte tek örnek listesi): konu doluyken ve kompakt kipte gizli; <1024'te yatay kaydırma, 44 px; tuvaldeki eş liste gizli", () => {
  assert.ok(VC.includes(B + ".vd-ornek-serit{display:none}"), "varsayılan (kompakt): yok");
  const m = SERIT_M();
  assert.ok(VC.includes(IK + ".vd-ornek-serit{display:grid;gap:var(--s1b);min-width:0}"));
  assert.ok(VC.includes(IK.replace("#form ", '#form:has(#konu:not(:placeholder-shown)):not(:has(.vd-ornek-serit [aria-pressed="true"])) ') + ".vd-ornek-serit{display:none}"), "kullanıcının kendi konusu varken şerit yok (onaysız ezme olmaz); kv2ux3: seçili örnekte kalır");
  assert.ok(/#form \.vd-ornek-kay\{display:flex;[^}]*overflow-x:auto;/.test(m), "yatay kaydırma");
  assert.ok(m.includes(B + ".vd-ornek-kay>.btn{flex:none;min-height:var(--dokunma);white-space:nowrap}"), "44 px hedef");
  assert.ok(m.includes("margin-block-start:calc(0px - var(--s1));padding-block:var(--s1);"), "odak halkası üstte kırpılmaz");
  assert.ok(TS.includes("#d-bos>:is(.st-simge,.kr-ornek,.st-ornekler){display:none}"), "tuvaldeki eş liste gizli (örnekler bir kez, şeritte)");
  // görünür şerit kuralları yalnız kompakt dışı
  for (const sat of VC.split("\n").filter((s) => /\.vd-ornek-serit\{display:grid/.test(s))) assert.ok(sat.includes(':not([data-kip="kompakt"])'), sat);
  for (const h of [TR, EN]) assert.ok(/<textarea class="st-girdi st-konu" id="konu"[^>]* placeholder="[^"]+"/.test(h), "boş olmayan placeholder (:placeholder-shown çalışır)");
  // dar ekranda kaydırma alanı kenardan kenara
  assert.ok(medya(VC, "@media (max-width:672px){").includes(B + ".vd-ornek-kay{margin-inline:calc(0px - var(--vd-ic));padding-inline:var(--vd-ic);scroll-padding-inline:var(--vd-ic)}"));
});

test("A1 #d-bos (tas1): boş durum tek sahnedir; başlık ve açıklama ekran okuyucuda kalır, eski kart düzeni kuralı kalmadı", () => {
  assert.ok(!/#d-bos ?>?\.(kr-ornek|st-ornekler)/.test(VC) && !VC.includes("@container kr (max-width:599px)"), "eski düzen kalktı");
  assert.match(TS, /#d-bos:not\(:has\(>\.ts-sahne\[hidden\]\)\)>:is\(h2,p\)\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
  for (const s of TS.split("\n").filter((s) => /#d-bos\S*>:is\(h2,p\)/.test(s))) assert.ok(!/display:none|visibility:hidden/.test(s), "metin ekran okuyucudan gizlenmez");
});

test("A1 boş durum metni sonucu söyler (TR + EN); 'MP4' geçmez", () => {
  assert.ok(TR.includes("<h2>Video taslağın burada görünecek</h2>\n          <p>Sahneleri, sürelerini ve gönderi açıklamasını yazarız; sen düzenler, videoyu indirir ya da paylaşırsın.</p>"));
  assert.ok(EN.includes("<h2>Your video draft will appear here</h2>\n          <p>We write the scenes, their timing and the caption; you edit, then download or share the video.</p>"));
  for (const [ad, h] of SAYFA) {
    const bos = h.slice(h.indexOf('id="d-bos"'), h.indexOf('id="d-yuk"'));
    assert.ok(!/MP4/i.test(bos), ad + ": boş durumda MP4 yok");
    assert.ok(!h.includes("Her sahnenin ekran metnini") && !h.includes("on-screen text and length of every scene"), ad + ": eski metin kalmadı");
  }
});

test("A2 (tas1) seçili Oran / Sahne görselleri nötr: dolu şekil + kalın ad + 2 px mürekkep alt çizgi; kutu ve amber yok", () => {
  const F = "body[data-studyo] #icerik#icerik #form ", CIFT = F + ":is(#oran-secim,#gorsel-secim) .cip-sira .cip>";
  assert.ok(TS.includes(CIFT + "input:checked+label{border-bottom-color:var(--ink);background:none;box-shadow:none;font:var(--t-13-k)}"));
  assert.ok(TS.includes(F + "#oran-secim .cip-sira .cip>input:checked+label::before{border-color:var(--ink);background:var(--ink)}"), "Oran şekli dolar");
  assert.ok(TS.includes(CIFT + "input:focus-visible+label{border-radius:var(--ck-r-sm);box-shadow:var(--odak-halka)}"), "odakta seçim çizgisi kalır (çizgi kenarlıkta, halka gölgede)");
  assert.ok(TS.includes(CIFT + "label:hover{border-bottom-color:var(--edge)}")); assert.ok(TS.indexOf(CIFT + "label:hover{") < TS.indexOf(CIFT + "input:checked+label{"), "hover seçiliyi ezmez");
  assert.ok(!VC.split("\n").some((s) => /#(oran|gorsel)-secim \.cip/.test(s)), "eski kart kuralı kalmadı");
  /* tek amber: düğme. Sahne katmanı amber boyamaz; zaman çizgisinde --accent beyaza çevrilir */
  assert.ok(!/var\(--accent|--renk-vurgu/.test(TS));
  const fc = TS.slice(TS.lastIndexOf("@media (forced-colors:active)"));
  assert.ok(fc.includes(".cip>input:checked+label{border-bottom:3px solid Highlight;background:Canvas}"));
});

test("İnceleme 2-4: <1024 konu 3 satır (≥1024 değişmez), şerit adı stilsiz; forced-colors odakta CanvasText çerçeve", () => {
  const m = SERIT_M();
  assert.ok(m.includes(IK + "textarea.st-konu{height:calc(var(--ck-lh-16) * 3 + var(--s2b) * 2 + 2px)}"), "<1024 konu 3 satır");
  assert.ok(!VC.replace(m, "").includes("textarea.st-konu{height"), "≥1024'te konu yüksekliği değişmez");
  // kv2ux3: field-sizing destekliyse aynı boş boy (3 satır / ≥1024'te rows=4 = 118 px), 7 satıra kadar büyür (studyo-kv2ux3)
  for (const h of [TR, EN]) assert.ok(h.includes('id="konu" name="topic" maxlength="350" rows="4"'), "rows=4 aynen");
  assert.ok(!VC.includes(".vd-ornek-ad{"), "şerit adı görsel stil almaz (.sr)");
  const fc = TS.slice(TS.lastIndexOf("@media (forced-colors:active)"));
  assert.ok(fc.includes(":is(#oran-secim,#gorsel-secim,#ts-sure,.st-kut-sira) .cip>input:focus-visible+label{outline:var(--odak-kalin,3px) solid CanvasText;outline-offset:2px}"), "forced-colors odak çerçevesi");
});

test("GR-A2 (tas1) örnek konular sade çip: amber yok, tuvaldeki ✦ listesi gizli", () => {
  assert.match(TS, /\.vd-ornek-kay>button\{[^}]*border:1px solid var\(--line\)[^}]*color:var\(--ink2\)/);
  assert.ok(![...VC.split("\n"), ...TS.split("\n")].some((s) => /st-ornek|vd-ornek/.test(s) && s.includes("--accent")), "örneklerde amber yok");
});

test("A3 gönder bandı işaretleme: .vd-bant = #uret + #form-not; .vd-akis = #st-form-alt + #turnstile + KVKK (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const g = gonder(h);
    const b = g.indexOf('<div class="vd-bant">'), a = g.indexOf('<div class="vd-akis">');
    assert.ok(b > 0 && a > b, ad + ": iki kutu sırayla");
    const bant = g.slice(b, a), akis = g.slice(a);
    assert.ok(bant.includes('<button type="submit" class="st-uret" id="uret">'), ad + ": #uret bantta");
    assert.ok(bant.includes('<p class="not" id="form-not" role="alert"></p>'), ad + ": #form-not bantta");
    assert.ok(!/st-kvkk|st-form-alt|turnstile/.test(bant), ad + ": bantta hak/KVKK/turnstile yok");
    assert.ok(akis.includes('<p class="st-form-alt ipucu" id="st-form-alt" aria-live="polite" hidden></p>'), ad + ": hak satırı akışta, hak-cip.js'in kurduğu öğeyle aynı öznitelikler");
    assert.ok(akis.indexOf('id="st-form-alt"') < akis.indexOf('<div id="turnstile"></div>') && akis.indexOf('<div id="turnstile"></div>') < akis.indexOf('class="st-kvkk"'), ad + ": hak → turnstile → KVKK");
    for (const id of ["st-form-alt", "turnstile", "form-not", "uret"]) assert.equal((h.match(new RegExp(`id="${id}"`, "g")) || []).length, 1, ad + ": tek " + id);
  }
  // hak-cip.js önce sayfadaki satırı kullanır (#uret artık .st-gonder'in doğrudan çocuğu değil); kabuk plan uyarısını #uret'in kardeşi yapar (bant içi)
  assert.ok(HAK.includes("FA=d.getElementById('st-form-alt');if(FA)return FA;"));
  assert.ok(HAK.includes("FA.id='st-form-alt';FA.className='st-form-alt ipucu';FA.setAttribute('aria-live','polite');FA.hidden=true;"));
  assert.ok(K.includes("var yer=uretB.parentNode!==form&&uretB.parentNode.children.length===1?uretB.parentNode:uretB;"));
});

test("A3 hak, bedel ve KVKK metinleri bayt bayt aynı (yalnız yerleri değişti)", () => {
  assert.ok(TR.includes('<span>Video taslağı yaz</span><span class="st-bedel">1 hak</span></button>'));
  assert.ok(EN.includes('<span>Write video draft</span><span class="st-bedel">1 credit</span></button>'));
  assert.ok(TR.includes('<p class="st-kvkk">Konu metnin taslak için yapay zekâ sağlayıcısına (ABD) iletilir; taslak, konusuyla birlikte hesabındaki geçmişe kaydedilir ve 3 gün saklanır. Kişisel veri yazma. <a href="/kvkk">KVKK Aydınlatma Metni</a></p>'));
  assert.ok(EN.includes('<p class="st-kvkk">Your topic text is sent to an AI provider (USA) to write the draft; the draft and its topic are saved to your account’s history for 3 days. Don’t include personal data. <a href="/en/privacy">Privacy notice (KVKK)</a></p>'));
  assert.ok(TR.includes('<span class="st-balon" id="hak-balon" role="tooltip">Her üretim 1 hak kullanır.</span>'));
  // TR'de KVKK bağlantı adı 4 yerde aynen
  assert.equal((TR.match(/KVKK Aydınlatma Metni<\/a>/g) || []).length, 4);
});

test("A3 bant CSS: kutular varsayılan display:contents; <1024 ilk ekranda yalnız bant yapışır (yükseklik ≥501), 48 px düğme, alt çubuğun üstünde; bant ≤ 80 px", () => {
  assert.ok(VC.includes(B + ":is(.vd-bant,.vd-akis){display:contents}"));
  const m = SERIT_M();
  assert.ok(m.includes(IK + ".st-gonder{display:contents}"));
  assert.ok(m.includes(IK + ".vd-bant{display:flex;flex-direction:column;gap:var(--s2);padding-block:var(--s2);border-top:1px solid var(--line);background:var(--surface)}"));
  assert.ok(m.includes(IK + ".vd-bant .st-uret{min-height:var(--s-px48)}"));
  assert.ok(m.includes(IK + ".vd-akis{display:flex;flex-direction:column;gap:var(--s2);padding-bottom:var(--s4)}"));
  assert.ok(!/position:sticky|scroll-padding-bottom/.test(m), "yapışma ve kaydırma payı yükseklik koşullu blokta");
  const y = medya(VC, "@media (max-width:1023px) and (min-height:501px){");
  assert.ok(y.includes(IK + ".vd-bant{position:sticky;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cerez-h,0px));z-index:var(--ck-z-ust)}"));
  assert.ok(y.includes('html:has(>body[data-studyo="video"]:not([data-kip="kompakt"])){scroll-padding-bottom:calc(var(--vd-bant-h) + '), "kaydırma payı bant kadar");
  assert.ok(y.includes("scroll-padding-bottom:calc(var(--vd-bant-h) + var(--vd-ek) + ") && VC.includes("\nhtml:has(#st-kota-uyari:not([hidden])){--vd-ek-u:var(--vd-uyari-h)}"), "plan uyarısı bantta iken pay artar");
  const a = medya(VC, "@media (max-width:860px) and (min-height:501px){");
  assert.ok(a.includes(IK + ".vd-bant{bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px))}"), "≤860 alt sekme çubuğunun üstünde");
  assert.ok(a.includes("scroll-padding-bottom:calc(var(--alt-bar) + var(--vd-bant-h) + "));
  // bant yüksekliği: 48 px düğme + 2 × 8 px iç boşluk + 1 px çizgi = 65 ≤ 80 (boş #form-not görünmez)
  assert.ok(VC.includes('html:has(>body[data-studyo="video"]){--vd-bant-h:calc(var(--s-px48) + var(--s2) + var(--s2) + 1px);--vd-uyari-h:calc(var(--s9) + var(--s8) + var(--s7));'));
  const tk = oku("assets/tokens.css"), px = (ad) => +tk.match(new RegExp(`${ad}:(\\d+)px`))[1];
  assert.ok(px("--s-px48") + 2 * px("--s2") + 1 <= 80, "bant ≤ 80 px");
  assert.ok(VC.includes(B + ".st-gonder #form-not:empty{display:none}"), "boş not yer tutmaz");
  // kısa ekranda (yatay telefon) koşulsuz yapışma yok
  const kosulsuz = VC.split(/@media \(max-width:(1023|860)px\) and \(min-height:501px\)\{/)[0];
  assert.ok(!/\.vd-bant\{[^}]*position:sticky/.test(kosulsuz));
  // plan uyarısı bantta sıkı düzen (Görsel ile aynı)
  assert.ok(m.includes(IK + ".vd-bant>.st-kota-uyari .ck-uyari__eylem{grid-column:2;grid-row:1/span 3;margin-top:0}"));
  // dar ekranda bant kenardan kenara
  assert.ok(medya(VC, "@media (max-width:672px){").includes(IK + ".vd-bant{margin-inline:calc(0px - var(--vd-ic));padding-inline:var(--vd-ic)}"));
});

test("A3 ≥1024 ve çekmece (kompakt) düzeni değişmedi: eski yapışkan .st-gonder kuralları aynen; bant/şerit kuralları yalnız kompakt dışı", () => {
  assert.ok(VC.includes(B + ".st-gonder{position:sticky;bottom:0;z-index:var(--ck-z-ust);gap:var(--s2);margin:auto calc((0 - var(--k-1)) * var(--vd-ic)) 0;padding:var(--s3) var(--vd-ic) calc(var(--s3) + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--surface)}"));
  assert.ok(VC.includes('  body[data-studyo="video"]:not([data-kip="kompakt"]) #icerik #form{scroll-padding-bottom:calc(var(--gonder-h,136px) + var(--s2))}'));
  const m = SERIT_M();
  for (const sat of m.split("\n").filter((s) => /\.vd-bant\{|\.st-gonder\{|\.vd-akis\{|\.vd-ornek-serit\{display:grid/.test(s))) assert.ok(sat.includes(':not([data-kip="kompakt"])'), "kompakt dışı: " + sat.trim().slice(0, 90));
  assert.ok(!/@media \(min-width:1024px\)\{[^@]*\.vd-/.test(VC), "≥1024 blokta yeni kural yok");
});

test("A4 EN: \"Match a sample’s style\", \"Privacy notice (KVKK)\" 4 yerde, \"Duration\" → \"Length\"; TR aynen", () => {
  assert.ok(EN.includes("Match a sample’s style<span class=\"st-ozet\" id=\"stil-ozet\"></span></summary>"));
  assert.ok(!EN.includes("Write like an example"));
  assert.equal((EN.match(/Privacy notice \(KVKK\)<\/a>/g) || []).length, 4);
  assert.ok(!EN.includes("KVKK privacy notice"));
  assert.ok(EN.includes('<fieldset class="cipler" id="ts-sure">\n          <legend class="st-etiket">Length</legend>'));
  assert.ok(!/>Duration</.test(EN));
  assert.ok(TR.includes("Örnek metinden yaz<span") && TR.includes('<legend class="st-etiket">Süre</legend>'), "TR adları aynen");
});

test("DG-A2 örnek konuda süre ifadesi yok (form süreyi seçer); şerit ve tuval aynı metin", () => {
  assert.ok(!TR.includes("30 saniyede") && !EN.includes("in 30 seconds"));
  assert.equal((TR.match(/data-konu="Diş kliniğimizde ilk muayenede neler oluyor"/g) || []).length, 2);
  assert.equal((EN.match(/data-konu="What happens at the first visit to our dental clinic"/g) || []).length, 2);
  assert.ok(TR.includes("<span>Diş kliniğimizde ilk muayenede neler oluyor</span></button>"));
  assert.ok(EN.includes("<span>What happens at the first visit to our dental clinic</span></button>"));
});

test("Y2 Yeni taslak: kalem yerine + (Görsel ile aynı simge); düğme ve davranış aynı (TR + EN)", () => {
  const ART = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';
  assert.ok(TR.includes('<button type="button" class="btn btn-hafif btn-kucuk" id="yeni-taslak">' + ART + "<span>Yeni taslak</span></button>"));
  assert.ok(EN.includes('<button type="button" class="btn btn-hafif btn-kucuk" id="yeni-taslak">' + ART + "<span>New draft</span></button>"));
  assert.ok(oku("gorsel.html").includes('id="yeni-taslak">' + ART), "Görsel'deki simgenin eşi");
  assert.match(K, /var yd=\$\('#yeni-taslak'\);if\(yd\)yd\.addEventListener\('click',function\(\)\{gecBekBitir\(\);formAc\(konu,yd\);konu\.select\(\)\}\);/);
});

test("amber: formda tek amber birincil (#uret); satır içi stil ve HTML dizesi yok (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    const f = h.slice(h.indexOf('<form class="st-yaz" id="form"'), h.indexOf("</form>", h.indexOf('<form class="st-yaz" id="form"')));
    assert.ok(!/ style="/.test(f), ad + ": satır içi stil yok");
    assert.ok(!/btn-ana|data-ck-birincil/.test(f), ad + ": formda ikinci birincil yok (CTA .st-uret)");
  }
});

test("kvux3 ?v: studyo-video.css f33 video TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of SAYFA) {
    assert.equal((h.match(/studyo-video\.css\?v=/g) || []).length, 1, ad);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-video.css?v=f65">'), ad);
  }
});
