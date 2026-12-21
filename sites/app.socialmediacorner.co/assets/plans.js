/* A9a · plan hakları (Planlar sayfasındaki sayılarla aynı). Zorlama sunucuda: form-worker/src/plans.js aynı sayıları
   taşır (plans.test.mjs ikisinin eşitliğini denetler); aylık sayaç ve Pexels kilidi (/gen/stock pro/enterprise'da sınırsız;
   demo/basic'te pexels_deneme kadar ömür boyu deneme görseli, worker stock_trial) oradan gelir, Stüdyo kilidi /gen/quota yanıtındaki plan/stock ile gösterir. Bu dosya yalnız veri: fiyat içermez, ağ isteği atmaz.
   Aylık haklar: linkedin_blog = LinkedIn + blog taslağı, video_gorsel = video + görsel taslağı.
   kuyruk/otomatik_paylasim 'yakinda' = LinkedIn/Meta onayı bekleniyor. Enterprise hakları sözleşmeye göre.
   cms_sites (A14): bağlanabilecek web sitesi (blog) sayısı; demo/basic 0 (otomatik blog Pro'dan itibaren), pro 1,
   enterprise 1 (ek site iletişimle, sözleşmeye göre).
   cms_per_week: otomatik blog sıklığı tavanı (haftada en çok; 7 = günde 1). demo/basic 0, pro 3, günde 1 yalnız enterprise.
   demo (A15): kayıtla gelen 14 günlük deneme (deneme_gun); haklar aylık değil deneme boyunca toplam.
   ekip_hazirlar (26.11): Enterprise'da da içeriği kullanıcı kendisi hazırlar (ekip içerik üretmez) → false.
   seslendirme (27.11): ayda seslendirilebilen video (1 hak = bir videonun tüm sahneleri; "Dinle" örneği ücretsiz); demo 0, basic 1,
   pro 6, enterprise 'teklif' (sözleşmeye göre; worker plan_limits.seslendirme, yoksa 6). seslendirme_ek: ek paket (+6 hak, 299 TL / $7,
   KDV dahil; ödeme akışı yok → iletişim formu, hak elle verilir). Sayılar worker plans.js PLANS/SES_EK ile aynı (plans.test.mjs).
   rakip_radar (Faz 13): Rakip Radarı'nda izlenen rakip firma sayısı; demo/basic 1, pro 5, enterprise 5 (sözleşmeyle artar).
   viral (F18-8): aylık dahil Viral (dahil) ve Viral Pro (pro_dahil) hakkı; demo kilitli, basic paket alabilir, enterprise varsayılanı
   (sözleşmeyle değişir). paket: Viral tekli/5'li, Viral Pro tekli/3'lü fiyatları (KDV dahil, 12 ay geçerli). Worker plans.js
   VIRAL_DAHIL/VIRAL_PAKET ile aynı (plans.test.mjs). F18-14: paketler panelden iyzico ile satın alınır (/odeme?urun=paket);
   viral.ek = aylık Viral ek paketi (her ay 5 Viral, kullanılmayan devretmez, KDV dahil), worker VIRAL_EK ile aynı.
   kutuphane / editor (S fazı, 21.12): Kütüphane (firma görselleri, logolar, videolar) ve Video editörü yalnız pro/enterprise'ta
   kullanılır; demo/basic menüde görür ama kilitli ("Pro'da var"). Worker PLANS.<plan>.kutuphane/.editor ile aynı (plans.test.mjs). */
(function(){'use strict';
function don(o){Object.keys(o).forEach(function(k){if(o[k]&&typeof o[k]==='object')don(o[k])});return Object.freeze(o)}
window.SMC_PLANS=don({
  demo:{linkedin_blog:4,video_gorsel:1,marka_sesi:1,pexels:false,pexels_deneme:1,kuyruk:false,otomatik_paylasim:false,cms_sites:0,cms_per_week:0,seslendirme:0,deneme_gun:14,rakip_radar:1,kutuphane:false,editor:false},
  basic:{linkedin_blog:8,video_gorsel:2,marka_sesi:1,pexels:false,pexels_deneme:1,kuyruk:false,otomatik_paylasim:false,cms_sites:0,cms_per_week:0,seslendirme:1,rakip_radar:1,kutuphane:false,editor:false},
  pro:{linkedin_blog:40,video_gorsel:12,marka_sesi:3,pexels:true,pexels_deneme:0,kuyruk:'yakinda',otomatik_paylasim:'yakinda',cms_sites:1,cms_per_week:3,seslendirme:6,rakip_radar:5,kutuphane:true,editor:true},
  enterprise:{pro_dahil:true,sozlesme:true,ekip_hazirlar:false,cms_sites:1,cms_per_week:7,seslendirme:'teklif',rakip_radar:5,kutuphane:true,editor:true},
  seslendirme_ek:{adet:6,tl:299,usd:7},
  viral:{dahil:{demo:0,basic:0,pro:1,enterprise:2},pro_dahil:{demo:0,basic:0,pro:0,enterprise:0},paket:{vr:{tekli:{adet:1,tl:299,usd:7},besli:{adet:5,tl:1099,usd:25}},vp:{tekli:{adet:1,tl:899,usd:19},uclu:{adet:3,tl:2299,usd:49}}},gecerlilik_ay:12,ek:{adet:5,tl:1099,usd:25}}
});
})();
