/* Social Media Corner Stüdyo — Rakip Radarı örnek verisi (#ornek). rrux13: rakip-radar.js'ten taşındı (900 satır sınırı; YOL ortak kurallar).
   /rakip-radari ve /en/competitor-radar'da rakip-radar.js'ten ÖNCE (defer) yüklenir; rakip-radar.js örnek modda window.smcRadarOrnek()'i çağırır.
   Ağ isteği yok; adresler yalnız bağlantı hedefi (instagram/linkedin) ya da .example örnek alanı.
   rrux10 (VE-18): canlıyla aynı (RADAR_LI açık → oto.li); şirket sayfası olan rakiplerde li_oto, Kuzey Dijital'de okunmuş bir LinkedIn gönderisi (içerik, kanal linkedin) */
(function(){
'use strict';
var EN=document.documentElement.getAttribute('lang')==='en';
function L(tr,en){return EN?en:tr}
var IG_KOK='https://www.instagram.com/',LI_KOK='https://www.linkedin.com/',OA='https://ornek-ajans.example',KD='https://kuzey-dijital.example',DY='https://deniz-yazilim.example'; /* lint-izin: istek değil, yalnız bağlantı hedefi ve .example örnek verisi */
function ornekVeri(){var n=Date.now(),g=864e5;function gun(k){return new Date(n-k*g).toISOString().slice(0,10)}
  var uzun=L('B2B karar vericiler için hazırladığımız yeni rehber yayında! İçerik takvimini çeyreklik planlamak isteyen ekipler için. Rehberde şablon, örnek takvim ve onay akışı var. Bağlantı profilde.',
    'Our new guide for B2B decision makers is live! For teams that want to plan their content calendar quarterly. The guide includes a template, a sample calendar and an approval flow. Link in bio.');
  return {limits:{max:5,used:2,plan:'pro',plan_required:null},oto:{li:true},takipler:[
    {id:1,firma:L('Mavi Kahve','Blue Bean Coffee'),created_at:n-30*g,sira:1,kapsam_disi:false,yeni7:4,rakipler:[
      {id:1,takip_id:1,ad:'Örnek Ajans',web:OA,feed:OA+'/feed',ig:'@ornekajans',li:'',otomatik:true,created_at:n-30*g,
        durum:{son_tarama:n-2*36e5,sonraki:n+7*g,son_hata:'',feed_url:OA+'/feed',kaynak:'rss',tara_ne_zaman:0},
        icerik:[
          {id:11,kanal:'blog',baslik:L('B2B sosyal medya takvimi nasıl hazırlanır?','How to build a B2B social media calendar'),link:OA+'/blog/takvim',tarih:gun(1),ilk_gorulme:n-2*36e5,yeni:true},
          {id:12,kanal:'blog',baslik:L('LinkedIn şirket sayfasında erişimi artırmanın 7 yolu','7 ways to grow reach on a LinkedIn company page'),link:OA+'/blog/linkedin-erisim',tarih:gun(4),ilk_gorulme:n-2*36e5,yeni:true},
          {id:13,kanal:'blog',baslik:L('Sosyal medya raporunda hangi metrikler olmalı?','Which metrics belong in a social media report?'),link:OA+'/blog/rapor-metrikleri',tarih:gun(12),ilk_gorulme:n-9*g,yeni:false},
          {id:14,kanal:'blog',baslik:L('Instagram Reels B2B için işe yarar mı?','Do Instagram Reels work for B2B?'),link:OA+'/blog/reels-b2b',tarih:gun(20),ilk_gorulme:n-16*g,yeni:false}],
        kayitlar:[{id:21,firma_id:1,kanal:'instagram',link:IG_KOK+'p/ORNEK1/',metin:uzun,tarih:gun(2),begeni:false,created_at:n-2*g}],yeni7:3},
      {id:2,takip_id:1,ad:'Kuzey Dijital',web:KD,feed:'',ig:'',li:LI_KOK+'company/kuzey-dijital',otomatik:true,created_at:n-12*g,
        durum:{son_tarama:n-5*36e5,sonraki:n+g,son_hata:'bos',feed_url:'',kaynak:'',tara_ne_zaman:n+15*36e5,li_oto:true,li_son:n-5*36e5,li_hata:''},
        icerik:[{id:16,kanal:'linkedin',baslik:L('6 ayda nitelikli talep sayısını iki katına çıkaran içerik planımızı paylaştık. Üç adımı ve ölçtüğümüz metrikleri yazdık.','We shared the content plan that doubled qualified leads in 6 months. We wrote up the three steps and the metrics we tracked.'),
          link:LI_KOK+'posts/kuzey-dijital_icerik-plani',tarih:gun(3),ilk_gorulme:n-5*36e5,yeni:true}],
        kayitlar:[{id:22,firma_id:2,kanal:'linkedin',link:LI_KOK+'posts/kuzey-dijital_ornek',metin:L('Müşteri vaka çalışmamız: 6 ayda nitelikli talep sayısını iki katına çıkardık.','Our client case study: we doubled qualified leads in 6 months.'),tarih:gun(10),begeni:true,created_at:n-10*g}],yeni7:1},
      {id:3,takip_id:1,ad:'Atlas Medya',web:'',feed:'',ig:'@atlasmedya',li:LI_KOK+'company/atlas-medya',otomatik:true,created_at:n-12*g,durum:{sonraki:n+g,li_oto:true,li_son:0,li_hata:''},icerik:[],kayitlar:[],yeni7:0}]},
    {id:2,firma:L('Yeşil Ofis','Green Office'),created_at:n-8*g,sira:2,kapsam_disi:false,yeni7:0,rakipler:[
      {id:4,takip_id:2,ad:'Deniz Yazılım',web:DY,feed:DY+'/rss',ig:'',li:'',otomatik:true,created_at:n-8*g,
        durum:{son_tarama:n-g,sonraki:n+6*g,son_hata:'',feed_url:DY+'/rss',kaynak:'rss',tara_ne_zaman:0},
        icerik:[{id:15,kanal:'blog',baslik:L('Ofis kiralamada 5 gizli maliyet','5 hidden costs of renting an office'),link:DY+'/blog/gizli-maliyet',tarih:gun(9),ilk_gorulme:n-8*g,yeni:false}],kayitlar:[],yeni7:0}]}]}}
window.smcRadarOrnek=ornekVeri;
})();
