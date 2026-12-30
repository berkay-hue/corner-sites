// node --test src/smc-kutuphane-pin.test.mjs — Kütüphane sayfa varlıklarının ?v pinleri (UX-PLAN §6, E1'de studyo-deneme-kilit'ten taşındı).
// Kilit testiyle aynı sayım kuralı: tüm HTML'lerde (TR + en/) tek ?v= değeri; bu dosyalar yalnız Kütüphane sayfalarında
// (kutuphane.html + en/library.html). varlik.js pini kilit testinde kalır (Editör sayfalarında da yüklenir).
// K izi bu dosyaya, E izi kilit testindeki varlik-* satırlarına dokunmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));

function htmller(dir = APP, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) htmller(p, out);
    else if (f.endsWith(".html")) out.push(p);
  }
  return out;
}

test("Kütüphane varlıkları: tüm HTML'lerde tek ?v, yalnız kutuphane.html + en/library.html", () => {
  const beklenen = {
    /* K2: Kütüphane sayfası */
    "varlik-sayfa.js": "f58", "varlik.css": "f51", "varlik-kit.js": "f10",
    /* K1: çöp kutusu istemcisi (varlik-sayfa.js'ten önce) */
    "varlik-cop.js": "f10",
    /* K6: kütüphaneden yayın yardımcısı (varlik-sayfa.js'ten önce; kuyruk tembel yükler) */
    "varlik-yayin.js": "f2",
  };
  const sayi = {}, sayfa = {};
  for (const p of htmller()) {
    const h = readFileSync(p, "utf8");
    for (const [ad, v] of Object.entries(beklenen)) {
      const re = new RegExp(`/assets/${ad.replace(/\./g, "\\.")}(\\?v=([A-Za-z0-9._-]+))?["']`, "g");
      for (const m of h.matchAll(re)) {
        assert.equal(m[2], v, `${p.slice(APP.length)}: ${ad}?v=${m[2] || "(yok)"}`);
        sayi[ad] = (sayi[ad] || 0) + 1;
        (sayfa[ad] ||= []).push(p.slice(APP.length));
      }
    }
  }
  for (const ad of Object.keys(beklenen)) {
    assert.equal(sayi[ad], 2, ad);
    assert.deepEqual(sayfa[ad].sort(), ["en/library.html", "kutuphane.html"], ad);
  }
});

// Puan turu 2: kit 1.3.1 — SMC kopyası kaynakla birebir; ⋯/Sırala tetikleyicisi data-ck-acilir'i değersiz bırakır
// (değer verilirse kitin bağlama işareti dataset.ckAcilir ile çakışır ve panel hiç bağlanmaz), liste davranışı ayrı öznitelikte.
test("kit 1.3.1: SMC kopyası birebir + açılır liste özniteliği ayrı", () => {
  const kaynak = readFileSync(new URL("../../kit/panel/js/bilesenler.js", import.meta.url), "utf8");
  const kopya = readFileSync(join(APP, "kit/js/bilesenler.js"), "utf8");
  assert.equal(kopya, kaynak, "sites/app.socialmediacorner.co/kit/js/bilesenler.js = kit/panel/js/bilesenler.js");
  assert.match(kaynak, /surum: '1\.3\.1'/);
  assert.match(kaynak, /hasAttribute\('data-ck-acilir-liste'\)/);
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  assert.doesNotMatch(js, /'data-ck-acilir':'[^']/, "data-ck-acilir değersiz olmalı");
  assert.equal((js.match(/'data-ck-acilir-liste':''/g) || []).length, 4, "⋯ (kart), Sırala, ktux8 ⋯ Diğer ve ktux12 Seç çubuğu ⋯");
  assert.doesNotMatch(js, /function noktasiz|metin:noktasiz/, "#971 yaması kalktı (kit kökten düzeltti)");
});

// Puan turu 2 inceleme (varlik.css f8, varlik-sayfa.js f13): onay düğmesi kuralı yalnız Kütüphane'de ve etkin düğmede
// (AI Video varlik.css'i tembel yükler); tehlike düğmesi yazısı f8'de --surface idi, f11'den beri kabuktan (--on-danger);
// Geri al toast'ı süresiz; Düzenle açılınca odak Ad'da; 404'te durum satırı temizlenir; kota satırı adet_max'sız da düzgün.
test("puan turu 2 inceleme: varlik.css f8 + varlik-sayfa.js f13", () => {
  const css = readFileSync(join(APP, "assets/varlik.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(css.includes("body:has(#vk-kok) .ck-modal .ck-btn:not(:disabled){color:var(--_fg)}"));
  assert.doesNotMatch(css, /(^|\})\s*\.ck-modal \.ck-btn\{/, "kapsamsız kural kalmadı");
  /* f11: kabuk #975 --on-danger verdiği için sayfa içi --surface kuralı kalktı (tehlike yazısı studyo.css .btn-tehlike'den) */
  assert.ok(!css.includes("color:var(--surface)"), "f11: tehlike yazısı kabuktan (--on-danger)");
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  assert.doesNotMatch(js, /GERI_SURE|sure:\d/);
  assert.ok(js.includes("a.dlgAc(dDuz,tetik);if(dDuz.open)duzAd.focus()}"));
  /* puan 3 (h): 404'te durum satırı temizlenmez, kapalı metnini duyurur */
  assert.ok(js.includes("if(j&&j._s===404){durum.textContent=L('Kütüphane henüz açık değil.','The library is not open yet.');kapaliK.hidden=false;"));
  assert.ok(js.includes("ck.adet_max?ck.adet+' / '+ck.adet_max:String(ck.adet)"));
});

// Puan turu 3 (varlik.css f9, varlik-sayfa.js f14): sayfa içi "Temizle" kopyası yok; durum satırı kilit/404'te dolu;
// 422'de odak alan/mesajda; satırdaki Kalıcı sil çizgili ikincil tehlike (tek dolu tehlike Çöp kutusunu boşalt); araç satırı tek yükseklik.
test("puan turu 3: varlik.css f9 + varlik-sayfa.js f14", () => {
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  const css = readFileSync(join(APP, "assets/varlik.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\baraT\b/.test(js) && !js.includes("vk-ara-temizle") && !css.includes("vk-ara-temizle") && !css.includes("vk-ara__temizle"), "Temizle kopyası kalktı");
  assert.ok(js.includes("type:'search',id:'vk-ara'") && js.includes("bosT.addEventListener('click',araTemizle)") && js.includes("e.key==='Escape'&&araI.value"), "× + Esc + boş sonuç düğmesi kalır");
  assert.ok(js.includes("function kilitGoster(){/* puan 3 (h): durum satırı her durumda güncel */durum.textContent=L("));
  /* inceleme (f15): sunucu doğrulaması 400 bad_input + field (422 dönmez) → ölü 422 dalı kalktı; hata satırı odak alır, role=alert yok (tek duyuru) */
  assert.ok(!js.includes("j._s===422") && js.includes("duzHataYaz(kodluMesaj(j));if(duzHata)duzHata.focus();else b.focus();"));
  assert.ok(js.includes("{id:'vk-duz-hata',tabindex:'-1'}") && !js.includes("{role:'alert',id:'vk-duz-hata'"));
  assert.ok(js.includes("el('button','btn btn-cizgi btn-kucuk vk-kalici',L('Kalıcı sil','Delete permanently')"));
  assert.ok(!/data-cop':'kalici'[^)]*btn-tehlike|btn-tehlike[^)]*'data-cop':'kalici'/.test(js), "çöp satırında dolu tehlike yok");
  assert.ok(js.includes("copBosalt=el('button','btn btn-tehlike',L('Çöp kutusunu boşalt','Empty trash')"), "çöp görünümünde tek dolu tehlike");
  assert.ok(css.includes("@media (forced-colors:none){#vk-kok .btn.vk-kalici:not(:disabled){border-color:var(--danger);color:var(--danger)}}"));
  assert.ok(css.includes(".vk-arac .btn{min-height:var(--kontrol)}"));
  assert.ok(css.indexOf(".vk-arac .btn{min-height:var(--kontrol)}") < css.indexOf(".vk-arac__sag .btn,"), "dokunmatik kural sonra gelir, --dokunma ezer");
});

// Puan turu 3 inceleme (varlik.css f10, varlik-sayfa.js f15): marka kiti satırı baştan yerinde (CLS); kota metni bir satır
// yer tutar; 401/403 ilk yüklemede iskelet kalmaz; kilit kartı canlı bölge değil, odak gizlenen alandaysa başlığa.
test("puan turu 3 inceleme: varlik.css f10 + varlik-sayfa.js f15", () => {
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  const css = readFileSync(join(APP, "assets/varlik.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(css.includes(".vk-kit-ac[hidden]{display:none}") && !css.includes(".vk-kit-ac:not(:has("), "kit satırı yalnız [hidden] ile gizlenir");
  assert.ok(/\.vk-kota__metin\{[^}]*min-block-size:1lh/.test(css), "kota metni bir satır yer tutar");
  assert.ok(js.includes("if(!(window.smcKit&&typeof window.smcKit.kartKur==='function')){kitAc.hidden=true;kitBekleBitir()}"));
  assert.ok(js.includes("window.smcKit.yukle(false).then(function(r){kitBekle=false;if(!r||r.durum!=='acik')kitAc.hidden=true;kitBekleBitir();bosKitGuncelle()},function(){kitBekle=false;kitBekleBitir();bosKitGuncelle()})}}else{kitAc.hidden=true;kitBekleBitir()}}"), "ktux5: kit kapanınca boş karttaki Marka kitini kur da gizlenir");
  assert.ok(js.includes("if(j._s===401||j._s===403){if(!listeYuklendi){izgara.textContent='';durum.textContent=L('Dosyalar yüklenemedi.'"));
  assert.ok(js.includes("{id:'vk-kilit'});") && !js.includes("{id:'vk-kilit',role:'status'}"), "kilit kartı canlı bölge değil");
  assert.ok(js.includes("if(odak)kilitBas.focus()}") && js.includes("{id:'vk-kilit-b',tabindex:'-1'}"));
});

// Kısayol + kabuk sonrası temizlik (varlik.css f11→f12 ?v, varlik-sayfa.js f16/f17): "/" arama kutusuna odak (metin alanı/contenteditable/
// açık menü/diyalog ve Ctrl/Meta/Alt dışında; kutu görünmüyorsa dokunmaz), aria-keyshortcuts + yer tutucu (TR/EN, f17: yalnız
// fiziksel klavyede); f17: fareyle açılmış menü (odak tetikleyicide) "/" ile önce kapanır;
// tehlike düğmesi yazısı ve forced-colors görünümü kabuktan (--on-danger, #975) — sayfa kuralları kalktı.
test("kısayol: varlik-sayfa.js f17/f18 '/' + varlik.css kabuk tehlike rengi", () => {
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  /* ktux8: yer tutucu her cihazda "Ad ya da etiket ara"; "/" ipucu ck-kbd ile yalnız fiziksel klavyede (CSS, smc-kutuphane-ktux8) */
  assert.ok(js.includes("'aria-keyshortcuts':'/',placeholder:L('Ad ya da etiket ara','Search name or tag')});"));
  const kod = js.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!kod.includes("Kısayol: /") && !kod.includes("Shortcut: /"), "ktux8: eski yer tutucu kalktı");
  assert.ok(js.includes("if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat)return;"));
  assert.ok(js.includes("t.closest('input,textarea,select,[contenteditable]:not([contenteditable=\"false\"])')))return;"), "metin alanı/contenteditable içinde '/' yazı kalır");
  assert.ok(js.includes("if(d.querySelector('dialog[open],[aria-modal=\"true\"]'))return;"));
  assert.ok(js.includes("if(!hazir){if(icinde){var tt=vkPopKapat();if(tt)tt.focus()}return}\n    e.preventDefault();\n"), "capture evresi: kabuk paletinin '/' dinleyicisinden önce; f19: kutu yoksa olay geçer");
  assert.ok(js.includes("    vkPopKapat();\n    araI.focus();araI.select();\n  },true);"), "f17/f18: açık menü önce kapanır, sonra odak (capture)");
  assert.ok(js.includes("{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''}"), "kilitli Kütüphanede yükselt bağı kabuk birincil yedeği");
  assert.equal(js.match(/d\.addEventListener\('keydown'/g).length, 1, "tek belge dinleyicisi (çöp görünümü aynı kutu)");
  const css = readFileSync(join(APP, "assets/varlik.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\.btn-tehlike/.test(css), "tehlike düğmesi (normal + forced-colors) yalnız kabukta");
  assert.ok(css.includes("@media (forced-colors:none){#vk-kok .btn.vk-kalici:not(:disabled){border-color:var(--danger);color:var(--danger)}}"), "Kalıcı sil çizgili tehlike kalır");
});

// İnceleme #4/#5 (varlik-sayfa.js f18, varlik.css f13): odak açık menü/açılır panel içindeyken (⋯/Sırala öğesi, Yükle paneli,
// kabuk hesap menüsü .st-menu) "/" kabuk paletini açmaz — menü kapanır, arama odaklanır (kutu yoksa odak tetikleyiciye);
// ≥861 px'te açık çerez bandı (html.ckb-acik) Seç çubuğunu örtmez.
test("inceleme #4: menü içindeyken '/' paleti açmaz, menü kapanır + aramaya odak (varlik-sayfa.js f18)", () => {
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  assert.ok(/^\/\* varlik-sayfa\.js\?v=f(18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51|52|53|54|55|56|57|58) /.test(js));
  assert.ok(js.includes("var VK_POP='.ck-acilir__panel,[role=\"menu\"],.st-menu';"), "kit açılır paneli + menü rolü + kabuk hesap menüsü");
  assert.ok(js.includes("[].forEach.call(d.querySelectorAll('[aria-controls][aria-expanded=\"true\"]'),function(b){"));
  assert.ok(js.includes("if(p&&!p.hidden&&p.matches(VK_POP)){if(!ilk)ilk=b;b.click()}"), "yalnız popup paneller kapanır (ray grupları değil)");
  assert.ok(js.includes("var icinde=!!(t&&t.nodeType===1&&t.closest(VK_POP)),hazir=!araI.disabled&&araI.getClientRects().length>0&&!araI.closest('[inert]');"), "ktux4: bekleme kipinde (araç satırı inert) kutu hazır değil");
  assert.ok(!js.includes(",[role=\"menu\"],.ck-acilir__panel')))return;"), "menü içinde artık erken dönüş yok (kabuk paleti açılıyordu)");
  const kod = js.replace(/\/\*[\s\S]*?\*\//g, "");
  const i = kod.indexOf("if(d.querySelector('dialog[open],[aria-modal=\"true\"]'))return;"), j = kod.indexOf("vkPopKapat();");
  assert.ok(i > 0 && j > i, "diyalog kontrolü menü kapatmadan önce");
  assert.doesNotMatch(kod, /\.style\./, "sıkı CSP: satır içi stil yok");
});

test("inceleme #5: ≥861 px'te açık çerez bandı .vk-secbar'ı örtmez (varlik.css f13)", () => {
  const ham = readFileSync(join(APP, "assets/varlik.css"), "utf8");
  assert.ok(/^\/\* varlik\.css\?v=f(13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51) /.test(ham));
  const css = ham.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(/@media \(min-width:861px\)\{\s*html\.ckb-acik:not\(\.pn-cekmece\) \.vk-secbar\{inset-block-end:calc\(var\(--cerez-h,0px\) \+ var\(--s2\)( \+ var\(--ck-toast-pay,0px\) \+ clamp\(0px,var\(--ck-toast-pay,0px\) \* 1000,var\(--s4\)\))?\)\}\s*(\}|html:has\(#vk-secbar|\.vk-sec>input,)/.test(css), "bant açıkken bandın üstünde (f14: aynı blokta scroll-padding; ktux11b: scroll-margin)");
  assert.ok(css.includes(".vk-secbar{position:sticky;inset-block-end:0;"), "bant kapalıyken eski konum (ktux12 inceleme: ardından bildirim payı kuralı)");
  assert.ok(/\.vk-secbar\{inset-block-end:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom\) \+ var\(--cerez-h,0px\) \+ var\(--s2\)( \+ var\(--ck-toast-pay,0px\))?\)\}/.test(css), "≤860 alt sekme çubuğu kuralı aynı");
});

// Kısayol inceleme notları 2/3 (varlik-sayfa.js f19, varlik.css f14): kilitli kipte (arama kutusu yok) "/" her yerde kabuk paletine
// gider (menü içindeyse önce menü kapanır, odak tetikleyiciye); ≥861 px'te Seç kipi açıkken html scroll-padding-bottom çubuk boyunu içerir.
test("inceleme notu 2: arama kutusu yokken '/' olayı geçirir — menü kapanır, odak tetikleyiciye, palet gövdedeki gibi (varlik-sayfa.js f19)", () => {
  const js = readFileSync(join(APP, "assets/varlik-sayfa.js"), "utf8");
  assert.ok(/^\/\* varlik-sayfa\.js\?v=f(19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51|52|53|54|55|56|57|58) /.test(js));
  const kod = js.replace(/\/\*[\s\S]*?\*\//g, "");
  const i = kod.indexOf("if(!hazir){if(icinde){var tt=vkPopKapat();if(tt)tt.focus()}return}"), j = kod.indexOf("e.preventDefault();", i);
  assert.ok(i > 0 && j > i, "kutu yokken preventDefault'tan önce dönülür (kabuk paleti açılır)");
  assert.ok(!kod.includes("else if(icinde&&tetik)tetik.focus()"), "f18'in 'menüde palet yok' dalı kalktı");
});

test("inceleme notu 3: ≥861 px'te Seç kipi açıkken scroll-padding-bottom çubuk boyunu içerir (varlik.css f14)", () => {
  const ham = readFileSync(join(APP, "assets/varlik.css"), "utf8");
  assert.ok(/^\/\* varlik\.css\?v=f(14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51) /.test(ham));
  const css = ham.replace(/\/\*[\s\S]*?\*\//g, "");
  const m = css.match(/@media \(min-width:861px\)\{([\s\S]*?)\n\}/);
  assert.ok(m, "≥861 bloğu");
  /* ktux11b: html:has(#vk-secbar…) scroll-padding yerine Seç kipinde odaklanan öğelerde scroll-margin (kökün stili değişince Seç geçişinde
     bütün belge yeniden hesaplanıyordu). Toplam = html payı (studyo.css --cerez-h + --s2) + buradaki pay = f14 değerleri */
  assert.ok(m[1].includes(".vk-sec>input,.vk-izgara--sec~#vk-daha{scroll-margin-bottom:calc(var(--kontrol-k) + var(--s3) * 2 + var(--s2) + var(--ck-toast-pay,0px))}"), "bant kapalı: çubuk + pay");
  assert.ok(m[1].includes("html.ckb-acik:not(.pn-cekmece) :is(.vk-sec>input,.vk-izgara--sec~#vk-daha){scroll-margin-bottom:calc(var(--kontrol-k) + var(--s3) * 2 + var(--s2) * 2 + var(--ck-toast-pay,0px))}"), "bant açık: bant + aralık + çubuk + pay");
  assert.ok(!css.includes(":has(#vk-secbar"), "kök :has kuralı kalmadı");
  assert.ok(!/@media \(max-width:860px\)\{[^}]*scroll-padding/.test(css), "≤860 kabuk kuralı (studyo.css) değişmez");
});
