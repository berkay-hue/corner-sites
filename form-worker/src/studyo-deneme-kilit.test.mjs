// node --test src/studyo-deneme-kilit.test.mjs — 25.11 "Ufak açıklar" (OTOBLOG-DURUM §1), yalnız ön yüz; statik denetim.
// a) Demo/Basic deneme görseli harcanırken (POST /gen/stock/use sürerken) Görselli/Görselsiz seçimi kilitli:
//    studyo-kabuk.js 'studyo:harca' olayını başta ve sonda yayar; gorselSecim ve studyo-kurgu.js bu olayla iki radyoyu
//    aria-disabled + fieldset aria-busy yapar, change'i geri çevirir ve MESGUL notunu gösterir.
// b) Deneme görseli ilk slayta/sahneye düşünce sonraki boş slaytlarda kısa not: "Diğer slaytlara görsel Pro planda" (gkux11: karuselde terim slayt).
// c) Değişen css/js için tüm HTML'lerde (TR + en/) tek ?v= değeri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const oku = (p) => readFileSync(join(APP, p), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const KURGU = oku("assets/studyo-kurgu.js");
const CSS = oku("assets/studyo.css");
const MESGUL_TR = "Görsel ekleniyor… Bitince Görselli/Görselsiz seçimini değiştirebilirsin.";
const MESGUL_EN = "Adding the image… You can switch between with and without images when it’s done.";

function htmller(dir = APP, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) htmller(p, out);
    else if (f.endsWith(".html")) out.push(p);
  }
  return out;
}

test("a) kabuk: harca başında ve sonunda 'studyo:harca' yayılır (başarı + hata yolu), stokHarciyor/GORSEL_MESGUL dışa açık", () => {
  assert.match(KABUK, /function harcaYayinla\(\)\{try\{d\.dispatchEvent\(new CustomEvent\('studyo:harca'/);
  const i = KABUK.indexOf("harcaP=post('/gen/stock/use'");
  assert.ok(i > 0, "stokHarca POST /gen/stock/use bulunamadı");
  const govde = KABUK.slice(i, KABUK.indexOf("\n}", i));
  // then (başarı), catch (hata) ve istek başlarken: üç yayın
  assert.equal((govde.match(/harcaYayinla\(\)/g) || []).length, 3, "harcaYayinla üç kez çağrılmalı");
  assert.match(govde, /harcaP=null;harcaId='';harcaYayinla\(\)/, "başarıda kilit önce kalkmalı, sonra yayın");
  assert.match(KABUK, /stokHarciyor:function\(\)\{return !!harcaP\}/);
  assert.match(KABUK, /GORSEL_MESGUL:MESGUL/);
  assert.ok(KABUK.includes(MESGUL_TR) && KABUK.includes(MESGUL_EN), "MESGUL TR + EN");
});

test("a) kabuk gorselSecim: harca sürerken iki radyo aria-disabled, fieldset aria-busy; change geri çevrilir", () => {
  assert.match(KABUK, /if\(harcaP\)\{yok\.setAttribute\('aria-disabled','true'\);stk\.setAttribute\('aria-disabled','true'\);fs\.setAttribute\('aria-busy','true'\)\}/);
  assert.match(KABUK, /else\{yok\.removeAttribute\('aria-disabled'\);fs\.removeAttribute\('aria-busy'\)\}/);
  assert.match(KABUK, /if\(harcaP\)\{\(r===yok\?stk:yok\)\.checked=true;durum\(MESGUL\);toast\(MESGUL\)/);
  assert.match(KABUK, /d\.addEventListener\('studyo:harca',guncelle\)/);
});

test("a) kurgu (görsel/video): aynı kilit — S.stokHarciyor, aria-busy, change geri çevirme, studyo:harca dinleyicisi", () => {
  assert.match(KURGU, /var G_MESGUL=S\.GORSEL_MESGUL\|\|T\(/);
  assert.ok(KURGU.includes(MESGUL_TR) && KURGU.includes(MESGUL_EN), "kurgu yedek MESGUL TR + EN");
  assert.match(KURGU, /S\.stokHarciyor/);
  assert.match(KURGU, /setAttribute\('aria-busy','true'\)/);
  assert.match(KURGU, /removeAttribute\('aria-busy'\)/);
  assert.match(KURGU, /d\.addEventListener\('studyo:harca',function\(\)\{gYaz\(\)\}\)/);
});

test("b) kurgu: ilk boş slayt tam kilit satırı, sonraki boş slaytlar kısa 'Pro planda' notu (TR + EN, slayt/sahne)", () => {
  assert.match(KURGU, /function kisaKilit\(\)\{/);
  for (const s of ["Diğer slaytlara görsel Pro planda.", "Images for other slides on Pro.", "Diğer sahnelere görsel Pro planda.", "Images for other scenes on Pro."])
    assert.ok(KURGU.includes(s), s);
  assert.match(KURGU, /if\(!s\.gorsel&&stokKilit\(\)\)\{if\(!GS\|\|i===ilkBos\(\)\)return kilitSatir\(i\);return denemeDurum\(\)==='bitti'\?kisaKilit\(\):null\}/);
  assert.match(KURGU, /'kr-so-gorsel kr-gorsel-kisa'/);
  assert.match(CSS, /\.kr-gorsel-kisa\{[^}]*color:var\(--ink2\)/);
});

test("a) css: meşgulken seçili çip seçili görünür (dashed disabled kuralını ezer) + forced-colors", () => {
  assert.match(CSS, /\.st-gorsel\[aria-busy="true"\] \.cip input:checked\+label[^{]*\{border-style:solid;background:var\(--accent\)/);
  assert.match(CSS, /\.st-gorsel\[aria-busy="true"\] \.cip input\+label\{cursor:progress\}/);
  assert.match(CSS, /@media \(forced-colors:active\)\{\.st-gorsel\[aria-busy="true"\] \.cip input:checked\+label\{forced-color-adjust:none;background:Highlight/);
});

test("c) ?v=: değişen css/js her HTML'de (TR + en/) tek ve güncel sürüm", () => {
  const beklenen = {
    "studyo.css": "f47", "studyo-kabuk.js": "f68", "hak-cip.js": "f35", "studyo-araclar.js": "f16", "studyo-araclar.css": "f15", "studyo-kurgu.js": "f58", "studyo-medya.js": "ap23", "studyo-motor.js": "f10",
    "studyo-blog.js": "f40", "studyo-linkedin.js": "f38", "smc-ses.js": "f11", "smc-ses-hazir.js": "ap9",
    "smc-hesap.js": "f111", "ust-hesap.js": "f47", "studyo-hesap.css": "f19",
    "panel.css": "f21", "studyo-kuyruk.css": "f45", "studyo-linkedin.css": "f38", "theme.js": "f22", "smc-admin.css": "f23",
    "tokens.css": "f21", "studyo-auth.css": "f18", "smc-hesap.css": "f72", "chatbot.js": "f60", "chatbot.css": "f50", "chatbot-paket.js": "p7", "cms.js": "f40", "seo-analiz.js": "f21",
    "studyo-kuyruk.js": "f50", "studyo-video.css": "f35", "studyo-gorsel.css": "f22", "smc-admin.js": "a47", "smc-app.css": "f6",
    "cms.css": "f23", "fiyat-plan.css": "f19", "seo-analiz.css": "f21", "studyo-blog.css": "f52",
    "panel.js": "f22", "boot.css": "f5", "studyo-kurgu.css": "f25", "studyo-kurgu-ses.js": "f11", "studyo-kurgu-ek.js": "f25", "studyo-kuyruk-ornek.js": "f7", "studyo-medya-sec.js": "m5",
    "smc-en.js": "ak5", "bilesenler.css": "f4",
    "odeme.js": "f3", "odeme.css": "f2", "fiyat-plan.js": "fp6",
    "rakip-radar.js": "f27", "rakip-radar.css": "f15", "rakip-radar-ornek.js": "f1",
    /* K2: varlik.js API sarmalı (Kütüphane + Editör); varlik-sayfa/varlik.css/varlik-kit/varlik-yayin pinleri E1'de smc-kutuphane-pin.test.mjs'e taşındı */
    "varlik.js": "f1",
    "studyo-kurgu-yayin.js": "f29", "studyo-linkedin-yayin.js": "f18",
    /* F18-6: platform kuralları tablosu (yayın kartından hemen önce) */
    "aivideo-platform.js": "f2", "studyo-blog-yayin.js": "f18",
    "aivideo.js": "f92", "aivideo-paylas.js": "f2", "aivideo-asama.js": "f4", "aivideo-taslak-yaz.js": "f5", "aivideo-taslak-db.js": "f2", "aivideo-taslak-liste.js": "f8", "aivideo-sahne-kart.js": "f2", "aivideo.css": "f69", "aivideo-projeler.js": "f5", "aivideo-palet.js": "f2", "aivideo-sema.js": "f11", "aivideo-motor.js": "f12", "aivideo-hareket.js": "f1", "aivideo-kompozitor.js": "f4",
    "aivideo-mux.js": "f2", "aivideo-ses.js": "f5", "aivideo-seslendir.js": "f6", "aivideo-altyazi.js": "f1", "aivideo-arayuz.js": "f30", "aivideo-akis.js": "f9", "aivideo-disa.js": "f13", "video-kodla.js": "f2",
    "aivideo-sahne-host.js": "f15", "aivideo-ozel.js": "f14",
    /* E1r: AI Video sekme şeridi (AI Video | Viral Pro) + "Editörde düzenle" aktarımı (yalnız AI Video sayfalarında) */
    "aivideo-sekme.js": "f1", "aivideo-editore.js": "f5",
    /* E1a: Editör sayfası (editor.html + en/editor.html) */
    "editor.css": "f27", "editor-cizelge.js": "f7", "editor-oynat.js": "f5", "editor.js": "f44",
    /* E6b: görsel zaman çizelgesi (editor-cizelge sonrası, editor.js öncesi; yalnız Editör sayfalarında) */
    "editor-iz.js": "f3",
    /* E1b: Editör MP4 dışa aktarma (mux + video-kodla ortak; editor-disa yalnız Editör sayfalarında) */
    "editor-disa.js": "f8",
    /* E2: ses düzeyi, müzik, seslendirme, altyazı, geçiş, logo (yalnız Editör sayfalarında; aivideo-ses/seslendir/altyazı ortak) */
    "editor-ses.js": "f6",
    /* E3/E4 bağlama: AI ile kurgula / düzelt (yalnız Editör sayfalarında) */
    "editor-sinyal.js": "f1", "editor-ai.js": "f3", "editor-ai-panel.js": "f12", "editor-ai-panel.css": "f5",
    /* E6a: elle kurgu (araç çubuğu, bırakma alanı, çoklu seçim) kuralları; editor.css dokunulmaz */
    "editor-e6.css": "f9",
    /* E10 (UX adım 10): güvenli kayıt — otomatik kayıt, ⌘S, Kaydet ve çık, 409 kopya (yalnız Editör sayfalarında, editor.js öncesi) */
    "editor-kayit.js": "f2",
    /* E9 + E8 (UX adım 9): proje listesi 2.0 + Yeni video penceresi (yalnız Editör sayfalarında, editor.js öncesi) */
    "editor-liste.js": "f3",
    /* F12-7f §2E: kabuk geri bildirimli tek tekrar karar modülü (ozel'den önce) */
    "aivideo-kabuk-tekrar.js": "f1", "aivideo-gorsel-dil.js": "f1",
    /* F12-6: Brif ayrıntıları + KOD/HATA tabloları (aivideo.js 900 satır sınırı) */
    "aivideo-brif.js": "f10",
    /* UX bölüm 3: Ayrıntılar üç fieldset + kit kontrolleri (brif önünde, aivideo.js öncesi) */
    "aivideo-ayrinti.js": "f4",
    /* UX bölüm 9: düzenleyici sol sütun sekmeleri (Görünüm · Ses · Dışa aktar) + kısa Seslendirme satırı (aivideo.js öncesi) */
    "aivideo-ayar-sekme.js": "f2",
    /* F13-1: puan bileşeni + etiket kataloğu */
    "aivideo-puan.js": "f11", "aivideo-puan-etiket.js": "f1",
    /* F14: Pexels klip katmanı (sema sonrası) + klip arayüzü (brif sonrası) */
    "aivideo-klip.js": "f7", "aivideo-viral-puan.js": "f4", "aivideo-klip-arayuz.js": "f29",
    "aivideo-paket/kayit.js": "f1", "aivideo-paket/neon.js": "f2", "aivideo-paket/editoryal.js": "f2", "aivideo-paket/brutal.js": "f2", "aivideo-paket/sinematik.js": "f2",
    "aivideo-paket/minimal.js": "f2", "aivideo-paket/pop.js": "f2", "aivideo-paket/retro.js": "f2", "aivideo-paket/organik.js": "f2", "aivideo-paket/kinetik.js": "f2", "aivideo-paket/veri.js": "f2", "aivideo-paket/kurumsal.js": "f2",
  };
  const sayi = {};
  for (const p of htmller()) {
    const h = readFileSync(p, "utf8");
    for (const [ad, v] of Object.entries(beklenen)) {
      const re = new RegExp(`/assets/${ad.replace(/\./g, "\\.")}(\\?v=([A-Za-z0-9._-]+))?["']`, "g");
      for (const m of h.matchAll(re)) {
        assert.equal(m[2], v, `${p.slice(APP.length)}: ${ad}?v=${m[2] || "(yok)"}`);
        sayi[ad] = (sayi[ad] || 0) + 1;
      }
    }
  }
  assert.ok(sayi["studyo.css"] >= 31, `studyo.css ${sayi["studyo.css"]} sayfada`);
  assert.equal(sayi["studyo-kabuk.js"], 20);
  /* hak hapı: 18 stüdyo sayfası (kabukla; 14.12 AI Video TR+en dahil) + 21 hesap/panel sayfası (tek başına; Faz 13 Rakip Radarı + ödeme sayfası TR+en dahil) + 2 Kütüphane (K2, TR+en) + 2 Editör (E1a, TR+en); fiyat sayfalarında #hak yok, betik de yok */
  assert.equal(sayi["hak-cip.js"], 41);
  /* E1a: varlik.js Editör sayfalarında da (imzalı video adresi + görsel blob'u için) */
  assert.equal(sayi["varlik.js"], 4, "varlik.js");
  /* E1a: editor.css + editor-cizelge.js + editor-oynat.js + editor.js yalnız Editör sayfalarında */
  for (const ad of ["editor.css", "editor-cizelge.js", "editor-oynat.js", "editor.js", "editor-disa.js", "editor-ses.js", "editor-sinyal.js", "editor-ai.js", "editor-ai-panel.js", "editor-ai-panel.css", "editor-e6.css", "editor-iz.js", "editor-kayit.js", "editor-liste.js"]) assert.equal(sayi[ad], 2, ad);
  /* E2: aivideo-ses.js + aivideo-seslendir.js + aivideo-altyazi.js iki AI Video + iki Editör sayfasında */
  for (const ad of ["aivideo-ses.js", "aivideo-seslendir.js", "aivideo-altyazi.js"]) assert.equal(sayi[ad], 4, ad);
  /* E1b: aivideo-mux.js + video-kodla.js iki AI Video + iki Editör sayfasında */
  for (const ad of ["aivideo-mux.js", "video-kodla.js"]) assert.equal(sayi[ad], 4, ad);
  /* E1r: sekme şeridi + Editöre aktarım yalnız iki AI Video sayfasında (Editör'de şerit yok); E3': taslak yazma modülü de */
  for (const ad of ["aivideo-sekme.js", "aivideo-editore.js", "aivideo-taslak-liste.js"]) assert.equal(sayi[ad], 2, ad);
  /* AX18 (A 12.1): taslak yazma modülü iki AI Video + iki İçerik geçmişi sayfasında (Geçmiş'te proje silme + Geri al aynı sözleşmeyle) */
  assert.equal(sayi["aivideo-taslak-yaz.js"], 4, "aivideo-taslak-yaz.js");
  assert.equal(sayi["editor-sekme.js"], undefined, "editor-sekme.js kalktı");
  /* AI Video sekmesi (F5) yalnız kendi iki sayfasında (ai-video.html + en/ai-video.html) */
  assert.equal(sayi["aivideo.js"], 2);
  assert.equal(sayi["aivideo.css"], 2);
  /* AI Video projeleri modülü (F8b) yalnız içerik geçmişinde (hesap/gecmis.html + en/hesap/history.html); ai-video sayfaları kendi DB kodunu kullanır */
  assert.equal(sayi["aivideo-projeler.js"], 2);
  for (const m of ["aivideo-palet.js", "aivideo-sema.js", "aivideo-motor.js", "aivideo-arayuz.js", "aivideo-disa.js",
    /* E1b: aivideo-mux.js + video-kodla.js Editör sayfalarında da yüklenir (yukarıda 4 sayfa denetimi) */
    /* F9D2: paket kaydı + hareket paketleri yalnız ai-video sayfalarında, motordan önce */
    "aivideo-paket/kayit.js", "aivideo-paket/neon.js", "aivideo-paket/editoryal.js", "aivideo-paket/brutal.js", "aivideo-paket/sinematik.js",
    /* F9D3: dört paket daha */
    "aivideo-paket/minimal.js", "aivideo-paket/pop.js", "aivideo-paket/retro.js", "aivideo-paket/organik.js",
    "aivideo-paket/kinetik.js", "aivideo-paket/veri.js", "aivideo-paket/kurumsal.js",
    /* F10 U2: hareket kütüphanesi motordan önce */
    "aivideo-hareket.js",
    /* F10 U3: kompozitör motordan sonra, aivideo.js'ten önce */
    "aivideo-kompozitor.js",
    /* F10 U5: akış formu + varyasyon, aivideo.js'ten önce */
    "aivideo-akis.js",
    /* F11: özel sahne modülü; F12-7f: kabuk tekrar karar modülü */
    "aivideo-ozel.js", "aivideo-kabuk-tekrar.js",
    /* F12-6: brif modülü */
    "aivideo-brif.js",
    /* F14: klip katmanı + klip arayüzü yalnız iki AI Video sayfasında */
    "aivideo-klip.js", "aivideo-klip-arayuz.js"
    /* F18-1: aivideo-altyazi.js (ve aivideo-ses/seslendir) E2'den beri Editör'de de; yukarıda 4 sayfa denetimi */
    ]) assert.equal(sayi[m], 2, m);
  /* F11: sahne sandbox host iki AI Video sayfasında + yönetim Sahne kütüphanesi önizlemesinde */
  assert.equal(sayi["aivideo-sahne-host.js"], 3);
  /* F11b: görsel dil kataloğu iki AI Video sayfasında (paletten önce) + yönetim Sahne kütüphanesinde (görsel dil adı) */
  assert.equal(sayi["aivideo-gorsel-dil.js"], 3);
  /* F13-1: puan bileşeni iki AI Video sayfasında; etiket kataloğu orada + yönetim Puanlar bölümünde (etiket adı) */
  assert.equal(sayi["aivideo-puan.js"], 2);
  assert.equal(sayi["aivideo-puan-etiket.js"], 3);
  /* iyzico ödeme sayfası yalnız kendi iki sayfasında (odeme.html + en/checkout.html) */
  assert.equal(sayi["odeme.js"], 2);
  assert.equal(sayi["odeme.css"], 2);
  /* fiyat sayfası seçici + ödeme bağlantıları yalnız fiyatlar.html + en/pricing.html */
  assert.equal(sayi["fiyat-plan.js"], 2);
  /* Faz 13: Rakip Radarı yalnız kendi iki sayfasında (TR + en) */
  assert.equal(sayi["rakip-radar.js"], 2);
  assert.equal(sayi["rakip-radar.css"], 2);
  /* rrux13: #ornek verisi ayrı küçük modülde, rakip-radar.js'ten önce (yalnız radar sayfaları) */
  assert.equal(sayi["rakip-radar-ornek.js"], 2);
  assert.equal(sayi["studyo-kurgu.js"], 4);
  /* "Yayınla / Paylaş" kartı video ve görsel sayfalarında (TR + en; 10.12 görsel), kurgudan sonra; 14.12 AI Video F7: ai-video (TR + en) GENEL kipte, aivideo.js'ten önce;
     E5: Editör (TR + en) GENEL kipte, editor.js'ten sonra (SmcYayin dışa aktarma bitince tıklamada okunur) */
  assert.equal(sayi["studyo-kurgu-yayin.js"], 8);
  assert.equal(sayi["aivideo-platform.js"], 8);
  /* LinkedIn ve Blog "Yayınla / Paylaş" kartları yalnız kendi sayfalarında (TR + en), ana betikten hemen sonra, defer */
  assert.equal(sayi["studyo-linkedin-yayin.js"], 2);
  assert.equal(sayi["studyo-blog-yayin.js"], 2);
  assert.equal(sayi["studyo-blog.css"], 4);
  for (const [f, ana, kart] of [["index.html", "studyo-linkedin.js", "studyo-linkedin-yayin.js"], ["en/index.html", "studyo-linkedin.js", "studyo-linkedin-yayin.js"],
    ["blog.html", "studyo-blog.js", "studyo-blog-yayin.js"], ["en/blog.html", "studyo-blog.js", "studyo-blog-yayin.js"],
    ["video.html", "studyo-kurgu.js", "studyo-kurgu-yayin.js"], ["en/video.html", "studyo-kurgu.js", "studyo-kurgu-yayin.js"],
    ["gorsel.html", "studyo-kurgu.js", "studyo-kurgu-yayin.js"], ["en/visual.html", "studyo-kurgu.js", "studyo-kurgu-yayin.js"],
    ["ai-video.html", "aivideo-disa.js", "studyo-kurgu-yayin.js"], ["en/ai-video.html", "aivideo-disa.js", "studyo-kurgu-yayin.js"],
    ["editor.html", "editor.js", "studyo-kurgu-yayin.js"], ["en/editor.html", "editor.js", "studyo-kurgu-yayin.js"]]) {
    const h = oku(f), a = h.indexOf(`/assets/${ana}?v=`), k = h.indexOf(`/assets/${kart}?v=`);
    assert.ok(a > 0 && k > a, `${f}: ${kart} ${ana}'den sonra gelmeli`);
    assert.match(h, new RegExp(`<script src="/assets/${kart.replace(/\./g, "\\.")}\\?v=[A-Za-z0-9]+" defer></script>`), `${f}: ${kart} defer değil`);
  }
  for (const f of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(f);
    assert.ok(h.indexOf("/assets/studyo-kurgu-yayin.js?v=") < h.indexOf("/assets/aivideo.js?v="), `${f}: yayın kartı aivideo.js'ten önce yüklenmeli (SmcYayin)`);
  }
  assert.equal(sayi["studyo-motor.js"], 6);
  assert.equal(sayi["studyo-medya.js"], 4);
  assert.equal(sayi["smc-ses.js"], 12);
  assert.equal(sayi["smc-ses-hazir.js"], 12);
  /* 4 araç sayfası (Instagram açıklaması + Reels kancası, TR + en) Stüdyo v2 kabuğuna geçti */
  assert.equal(sayi["studyo-araclar.js"], 4);
  assert.equal(sayi["studyo-araclar.css"], 4);
  /* theme.js her sayfada, sürümlü; panel.css her sayfada statik bağlı */
  const hepsi = htmller().length;
  assert.equal(sayi["theme.js"], hepsi);
  assert.equal(sayi["panel.css"], hepsi);
  assert.equal(sayi["studyo-linkedin.css"], 2);
  assert.equal(sayi["studyo-kuyruk.css"], 2);
  assert.equal(sayi["smc-admin.css"], 1);
  assert.equal(sayi["tokens.css"], hepsi);
  assert.equal(sayi["smc-app.css"], 5);
  /* Faz 9: boot.css her sayfada; panel.js her sayfada gövdenin ilk çocuğu, async (1/sayfa, oluşturmayı bloklamaz); Kurgu ve kuyruk örnek modülleri */
  assert.equal(sayi["boot.css"], hepsi);
  assert.equal(sayi["panel.js"], hepsi);
  for (const p of htmller()) assert.match(readFileSync(p, "utf8"), /<body[^>]*>\n<script src="\/assets\/panel\.js\?v=[A-Za-z0-9]+" async><\/script>/, `${p.slice(APP.length)}: panel.js gövdenin ilk çocuğu ve async değil`);
  assert.equal(sayi["studyo-kurgu.css"], 4);
  assert.equal(sayi["studyo-kurgu-ses.js"], 4);
  assert.equal(sayi["studyo-kurgu-ek.js"], 4);
  assert.equal(sayi["studyo-kuyruk-ornek.js"], 2);
  assert.equal(sayi["studyo-medya-sec.js"], 2);
  /* JS içine gömülü sürümler: theme.js → panel.js HTML'dekiyle aynı (tek enjeksiyon, sürümlü). panel.js → panel.css yedeği kaux1'de
     f20'de kaldı (kapsam: panel.js değişmez): yedek yalnız panel.css bağlantısı olmayan sayfada çalışır, yukarıda 58 HTML'nin hepsi bağlı */
  const PANEL = oku("assets/panel.js"), TEMA = oku("assets/theme.js");
  assert.deepEqual(PANEL.match(/\/assets\/panel\.css[^'"]*/g), ["/assets/panel.css", "/assets/panel.css?v=f20"]);
  assert.ok(PANEL.includes(`link[rel="stylesheet"][href^="/assets/panel.css"]`));
  assert.deepEqual(TEMA.match(/\/assets\/panel\.js[^'"]*/g), ["/assets/panel.js", "/assets/panel.js?v=" + beklenen["panel.js"]]);
  assert.ok(TEMA.includes(`document.querySelector('script[src^="/assets/panel.js"]')`));
});

test("css: video ve görsel modunda .st-izgara esnek sütunu align-items:stretch (start kalırsa container-type:inline-size olan .st-onizle 0px'e çöker)", () => {
  const m = CSS.match(/body:is\(\[data-studyo=video\],\[data-studyo=gorsel\]\) \.st-izgara,body:is\(\[data-studyo=video\],\[data-studyo=gorsel\]\) \.st-izgara:has\(#studyo-medya\)\{([^}]*)\}/);
  assert.ok(m, "video/görsel .st-izgara kuralı yok");
  assert.match(m[1], /display:flex/);
  assert.match(m[1], /flex-direction:column/);
  assert.match(m[1], /align-items:stretch/);
});

test("görsel sayfaları video düzenini kullanır: body data-studyo=gorsel (TR + en)", () => {
  for (const f of ["gorsel.html", "en/visual.html"]) {
    const h = readFileSync(APP + f, "utf8");
    assert.match(h, /<body data-studyo="gorsel">/, f);
  }
});

test("yayın kartı: yükleme tam MIME gönderir (video/mp4|webm, image/jpeg); öğesiz karusel düz gönderiye döner (10.12)", () => {
  const Y = oku("assets/studyo-kurgu-yayin.js");
  const cagri = [...Y.matchAll(/medyaYukle\(([^)]*)\)/g)].map(m => m[1]).filter(a => !/^blob,tur$/.test(a));
  assert.deepEqual(cagri, ["blob,'video/'+ext", "b,'image/jpeg'"]);
  // gkux8: aynı yük; düşüş yalnız işaretlenir (tek), sonuç satırı söyler
  assert.ok(Y.includes("if(p.f==='carousel'){if(o.urls&&o.urls.length>1){govde.platform_opts={format:'carousel',items:o.urls.slice(0,KARUSEL_EN)};govde.media_url=o.urls[0]}else{govde.platform_opts={format:'post'};tek=true}}"));
});
