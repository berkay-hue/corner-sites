// tas2-blog: Blog yazısı sayfası "sahne önde" yerleşimi (TR + EN). node --test src/studyo-tas2-blog.test.mjs
// Korunan: yerleşim ve DOM sırası, id/name envanteri (yalnız ekleme), EN eşliği, karar cümlesi, liste sırası, ortak dosyanın özeti, ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const TR = oku("blog.html"), EN = oku("en/blog.html"), OT = oku("blog-otomatik.html"), OE = oku("en/blog-autopilot.html");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const YZ = oku("assets/tasarim-yuzey.css"), TB = yorumsuz(oku("assets/tasarim-blog.css")), SB = yorumsuz(oku("assets/studyo-blog.css"));
const TJ = oku("assets/tasarim-blog.js"), BJ = oku("assets/studyo-blog.js"), YJ = oku("assets/studyo-blog-yayin.js");
const ikonsuz = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, "");
const kume = (h, re) => new Set([...ikonsuz(h).matchAll(re)].map((m) => m[1]));
const sira = (h, l, ad) => l.reduce((o, x) => { const i = h.indexOf(x, o + 1); assert.ok(i > o, ad + " sıra bozuk: " + x); return i; }, -1);
const genis = TB.slice(TB.indexOf("@media screen and (min-width:1024px){"), TB.indexOf("@media (max-width:1023px){"));
const akis = TB.slice(TB.indexOf("@media (max-width:1023px){"));

/* origin/main (6bd9c1460) sayfalarındaki kimlikler; TR ve EN'de aynı */
const ID = ("aktarim-not anahtar anahtar-ipucu anahtar-sayac b-ad b-durust b-eposta b-eposta-hata b-form b-gonder b-ileti b-ipucu b-riza b-riza-hata b-riza-yazi b-tamam b-vaat bekleme bl-adim bl-baslik-durum bl-baslik-girdi bl-baslik-oneri bl-baslik-sayi bl-bilgi bl-diger-ac bl-diger-panel bl-gorunum bl-govde-ilk bl-govde-not bl-govde-not-m bl-indir bl-indir-html bl-kagit bl-kontrol bl-kontrol-liste bl-kontrol-ozet bl-kopya-html bl-kopya-md bl-kopya-meta bl-makale bl-md-girdi bl-md-gorsel bl-md-ipucu bl-md-not bl-md-sayac bl-meta-durum bl-meta-girdi bl-meta-oneri bl-meta-sayi bl-okur bl-olc-baslik bl-olc-meta bl-ornek-ad bl-p-md bl-p-onizle bl-sekme-md bl-sekme-onizle bl-seo bl-snip-ad bl-snip-baslik bl-snip-harf bl-snip-meta bl-snip-url bl-video c-bekle c-biz cubuk-not d-bos d-duvar d-hata d-sonuc d-yuk durum duvar-baslik duvar-dokum duvar-metin duvar-taslak form form-not g-stok g-yok gorsel-not gorsel-secim h-blog hak hak-balon hak-k hak-yazi hata-baslik hata-hak hata-kod hata-metin hata-tekrar hedef hedef-hata hedef-sayac hesap-dugme hesap-kim hesap-menu icerik kayit-not konu konu-hata konu-sayac pn-menu r-ajans r-isletme r-serbest ray-g-calisma ray-g-marka ray-g-olustur ray-g-otomasyon s-danisman s-egitim s-emlak s-eticaret s-genel s-saglik s-uretim s-yazilim ses ses-ac ses-ad ses-ad-g ses-address-sen ses-address-siz ses-address-yok ses-adjectives-hata ses-audience-hata ses-banned-hata ses-baslik ses-depo ses-emoji-few ses-emoji-none ses-emoji-yok ses-etiket ses-form ses-hata ses-kapat ses-kitle ses-name-hata ses-not ses-onay ses-ornek ses-ornek-ipucu ses-ornek-say ses-sample-hata ses-satir ses-sec ses-sec-ozet ses-sektor ses-sektor-ipucu ses-sifat-say ses-sil ses-sil-evet ses-sil-hayir ses-toplam ses-vazgec ses-yasak ses-yasak-ipucu sf-dogrudan sf-enerjik sf-esprili sf-guven_veren sf-merakli sf-mutevazi sf-oyuncu sf-sakin sf-sicak sf-uzman sf-yalin sf-zarif sonuc-baslik st-fazla st-rail stil stil-acilir stil-hata stil-ozet stil-sayac t-ad t-cesur t-eposta t-eposta-hata t-form t-hata t-kaynak t-ogretici t-profesyonel t-samimi t-sektor t-sirket t-tamam teklif teklif-baslik teklif-kapat teklif-vazgec toast turnstile u-long u-medium u-short uret yeni-taslak yuk-metin yuk-sure yuk-vazgec").split(" ");
const AD = ("address adjectives api-base audience banned ck-surum color-scheme company consent description email emoji goal gorsel keyword length marketing name robots role sample sector src style theme-color tone topic turnstile-sitekey viewport website").split(" ");

test("envanter: önceki bütün id ve name değerleri duruyor; eklenen yalnız tb-kay, tb-bas, tb-hazir; id tekil; TR ve EN aynı", () => {
  for (const [h, dil] of [[TR, "tr"], [EN, "en"]]) {
    const id = [...ikonsuz(h).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]), ad = kume(h, /\sname="([^"]+)"/g);
    assert.equal(new Set(id).size, id.length, dil + " yinelenen id");
    assert.deepEqual(ID.filter((x) => !id.includes(x)), [], dil + " kalkan id");
    assert.deepEqual(id.filter((x) => !ID.includes(x)).sort(), ["tb-bas", "tb-hazir", "tb-kay"], dil + " eklenen id");
    assert.deepEqual([...ad].sort(), [...AD].sort(), dil + " name");
  }
  const deger = (h) => [...ikonsuz(h).matchAll(/\svalue="([^"]*)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(deger(TR), deger(EN), "value listesi iki dilde aynı");
  for (const h of [TR, EN]) assert.equal((h.match(/data-konu="/g) || []).length, 3, "örnek konular bir kez (konunun altında)");
});

test("yerleşim: sahne formdan önce (DOM = görsel = Tab sırası), css order yok; boş durum etiketli örnek kâğıt; panelde karar › adımlar › SEO › kopyalama", () => {
  for (const [h, dil] of [[TR, "tr"], [EN, "en"]]) {
    sira(h, ['<main', 'class="st-bas tm-bas"', 'class="st-izgara"', 'class="st-onizle', 'id="d-bos"', 'id="d-sonuc"', '<form id="form"'.replace('<form id="form"', 'id="form"')], dil);
    sira(h, ['id="d-sonuc"', 'class="bl-duzen"', 'id="bl-kagit"', 'class="tb-panel"', 'id="tb-kay"', 'id="tb-bas"', 'id="sonuc-baslik"', 'id="tb-hazir"', 'id="bl-adim"', 'id="bl-seo"', 'id="bl-kontrol"', 'id="bl-baslik-girdi"', 'id="bl-kopya-md"'], dil);
    assert.equal((h.match(/<h1\b/g) || []).length, 1, dil + " tek h1");
    const bos = h.slice(h.indexOf('id="d-bos"'), h.indexOf('id="d-sonuc"'));
    assert.match(bos, /class="tb-kagit" role="img" aria-label="[^"]+"/, dil + " örnek kâğıt ekran okuyucuda tek cümle");
    assert.ok(bos.includes(dil === "en" ? "Sample Coffee" : "Örnek Kahve") || /tm-etiket/.test(bos), dil + " örnek etiketli");
  }
  for (const r of TB.match(/[^{}]+\{[^}]*[;{]order:[^}]*\}/g) || []) assert.match(r.trim(), /^#icerik (#tb-hazir|\.tb-bas \.bl-(bilgi|isaret-rozet))\{/, "css order yalnız panel başlığının kendi satırlarında: " + r);
  assert.doesNotMatch(yorumsuz(YZ), /\.st-onizle[^{]*\{[^}]*[;{]order:-/);
});

test("≥1024: belge kaymaz, sahne ve panel ayrı kayar; kopyalama satırı panelin dibinde, yapışmaz. <1024: akış, en çok 760 sütun", () => {
  assert.ok(genis.includes("#icerik>.st-izgara{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr) var(--tm-panel)"));
  assert.ok(genis.includes("#icerik .bl-duzen{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr) var(--tm-panel)"));
  assert.match(genis, /\.tb-kay\{flex:1 1 0;min-height:0;[^}]*overflow:/);
  /* tas2-ek: static yerine relative; bandın üst kenarındaki kısa soluklaşma (::before) buna oturur. Kural aynı: band panelin dibinde, yapışkan ya da sabit değil */
  assert.match(genis, /#icerik \.bl-dok\{flex:none;position:relative;/);
  for (const r of TB.match(/[^{}]+\{[^}]*sticky[^}]*\}/g) || []) assert.match(r, /#form>/, "yapışkan olan yalnız formun gönder bandı; metnin üstüne binen satır yok: " + r);
  assert.match(akis, /#icerik \.bl-duzen\{display:flex;flex-direction:column;[^}]*max-width:760px/);
});

test("tasarim-blog.css: her kural Blog yüzeyine bağlı, Otomatik blog dosyayı yüklemez; !important, ham renk ve amber yok", () => {
  for (const h of [OT, OE]) assert.ok(!/tasarim-blog/.test(h), "Blog'un kendi dosyası Otomatik blog'a girmez (ortak tasarim-yuzey.css tas2-otoblog'da yüklendi)");
  assert.ok(!/\.bo-|!important/.test(TB)); assert.doesNotMatch(TB, /#[0-9a-f]{3,8}\b(?=[;}\s,)])/i); assert.doesNotMatch(TB, /var\(--(on-)?accent/);
  for (const r of TB.replace(/@media[^{]*\{|@container[^{]*\{|@supports[^{]*\{/g, "").match(/[^{}]+(?=\{)/g) || [])
    if (r.trim() && !/^(from|to|\d+%|@keyframes.*)$/.test(r.trim())) assert.match(r, /#icerik|data-masa|main\.|data-studyo=blog/, r.trim());
});

test("panel kararı: tek cümle, sayı SEO özetinden; geçen kontroller tek düğmede katlı; ikinci duyuru yok (canlı bölge eklenmez)", () => {
  for (const h of [TR, EN]) { assert.match(h, /id="tb-hazir"/); assert.doesNotMatch(h.slice(h.indexOf('id="tb-hazir"') - 80, h.indexOf('id="tb-hazir"') + 80), /aria-live|role="status"/); }
  const i = TJ.indexOf("function karar(){"), k = TJ.slice(i, TJ.indexOf("\n}", i) + 2), y = TJ.match(/function yaz\(o,t\)\{[^\n]+/)[0];
  const cumle = (en, ozet) => { const el = { "tb-hazir": { textContent: "" }, "bl-kontrol-ozet": { textContent: ozet } };
    const c = { EN: en, NB: " ", el: (x) => el[x] || null, h: el["tb-hazir"], katla() {} }; vm.createContext(c); vm.runInContext(y + k + ";karar()", c); return el["tb-hazir"].textContent; };
  assert.equal(cumle(false, "5 kontrolün hepsi tamam"), "Yazın hazır."); assert.equal(cumle(false, "7 kontrolden 5’i tamam"), "Neredeyse hazır, 2 iş kaldı.");
  assert.equal(cumle(true, "All 5 checks passed"), "Your post is ready."); assert.equal(cumle(true, "4 of 5 checks passed"), "Almost ready: 1 thing left.");
  assert.ok(TJ.includes("setAttribute('aria-expanded','false')") && TJ.includes("setAttribute('aria-controls','bl-kontrol-liste')"));
  assert.ok(!/innerHTML|\.style\b|fetch\(/.test(TJ), "yeni veri, satır içi stil ya da innerHTML yok");
});

test("liste önce sorunları gösterir; ton yalnız varsayılandan farklıysa yazılır; Yayınla kartı panelin kayan alanında", () => {
  assert.match(BJ, /SIRA=\{uyari:0,bilgi:1,ok:2\}/); assert.match(BJ, /TON0='samimi'/);
  for (const h of [TR, EN]) { assert.match(h, /<input[^>]*name="tone"[^>]*value="samimi"[^>]*checked/, "varsayılan ton formda samimi"); assert.ok(!h.includes("sector,tone"), "özet başta ton söylemez"); }
  assert.match(YJ, /#d-sonuc \.tb-kay/);
});

test("dokunma ve okuma: Vazgeç ≥ 44; yazı satırı 520 px; hareket yalnız opaklık ve azaltılmış harekette yok", () => {
  assert.ok(SB.includes(".bl-sayfa #d-yuk .st-yuk-ust>#yuk-vazgec{flex:none;margin-inline-start:auto;min-height:var(--dokunma)}"));
  assert.ok(akis.includes("#icerik .bl-adim-a,#icerik .bl-dok .st-arac .btn{min-height:44px}"));
  assert.match(TB, /min\(100%,760px\)\/2 - 261px/);
  for (const m of TB.matchAll(/transition:([^;}]+)/g)) assert.match(m[1], /^(none|opacity)/, m[0]);
});

test("?v ve kaynak: tasarim-yuzey.css ortak dosyayla bayt bayt aynı; yeni dosyalar f1; css sırası yuzey › blog, studyo-blog.css'ten sonra", () => {
  assert.equal(createHash("sha1").update(YZ).digest("hex"), "51cf591f6c78babe8c442688f72f873762d9f7a6");
  for (const h of [TR, EN]) {
    sira(h, ["/assets/studyo-blog.css?v=f58", "/assets/tasarim-yuzey.css?v=f1", "/assets/tasarim-blog.css?v=f2"], "css");
    for (const x of ["/assets/studyo-blog.js?v=f44", "/assets/studyo-blog-yayin.js?v=f23", "/assets/tasarim-blog.js?v=f1"]) assert.equal(h.split(x).length, 2, x);
  }
  for (const h of [OT, OE]) assert.ok(h.includes("/assets/studyo-blog.css?v=f58"));
  const iskelet = (h) => (h.slice(h.indexOf('<main'), h.indexOf("</main>")).match(/<\/?[a-z0-9]+/gi) || []).join("");
  assert.equal(iskelet(TR), iskelet(EN), "TR ve EN aynı öğe ağacı");
  assert.ok(SB.includes(".bl-adim-no{display:none}"));
});

test("inceleme turu: katlama düğmesi listenin kendi satırı, yeniden yazımda yerinde kalır ve yeni üretimde kapanır; hata kartı ortada; ayar satırları 900 px'e sığar", () => {
  assert.ok(TJ.includes("tamK=d.createElement('li')") && TJ.includes("ul.insertBefore(tamK,ilk)"), "düğme kalan işlerle açtığı satırların arasında");
  assert.ok(TJ.includes("if(son.hidden&&kon.classList.contains('tb-acik'))ac(false)"));
  assert.ok(BJ.includes("if(ref&&!ref.hasAttribute('data-k'))ref=ref.nextSibling") && BJ.includes("if(li.hasAttribute('data-k')&&!kal["), "liste yenilenince düğme silinmez");
  assert.match(genis, /:has\(>:is\(#d-hata,#d-duvar\):not\(\[hidden\]\)\)\{display:flex/);
  assert.ok(genis.includes("#icerik #form .st-bolum>.cip>label{min-height:0;padding-top:0}"));
  assert.match(TB, /\(min-width:1024px\) and \(pointer:coarse\)\{[\s\S]*?min-height:44px/, "dokunmatik geniş ekranda 44 px");
  assert.match(akis, /#kayit-bilgi:not\(\[hidden\]\)\{display:flex/, "gizli kayıt satırı gizli kalır");
});
