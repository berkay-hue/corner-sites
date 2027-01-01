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
/* Boşta sahne (firma yokken): radarın ne göstereceğini anlatan, "Örnek" yazılı, düğmesiz ve bağlantısız önizleme. rakip-radar.js ciz() çağırır. */
function ornekSahne(){
  function el(t,c,m){var x=document.createElement(t);if(c)x.className=c;if(m)x.textContent=m;return x}
  function ekle(k){for(var i=1;i<arguments.length;i++)k.appendChild(arguments[i]);return k}
  function satir(b,m){return ekle(el('li','rw rr-satir'),ekle(el('div','rw-b'),el('p','rw-t rr-baslik',b),el('p','rw-m rr-satir__meta',m)))}
  var s=el('section','tr-sahne tr-sahne--ornek'),h=el('h2','tr-sahne__b tm-cevap',L('Rakiplerinin yeni yazdıkları burada toplanır','Your competitors’ new posts land here'));
  s.setAttribute('aria-labelledby','tr-sahne-b');h.id='tr-sahne-b';
  return ekle(s,ekle(el('div','tr-sahne__ic'),ekle(el('div','tr-sahne__bas'),h,el('p','ty-ornek-ad',L('Örnek','Sample'))),
    ekle(el('div','tr-one'),el('h3','tr-one__b',L('Önce şuna bak','Start with this')),el('p','tr-ornek-m',L('Ofis kahvesinde maliyeti düşürmenin 5 yolu','5 ways to cut office coffee costs')),
      el('p','rw-m rr-satir__meta',L('Örnek Kahve · Blog · Yeni · dün','Sample Coffee · Blog · New · yesterday')),
      el('p','tr-ornek-n',L('Buradan yola çıkıp kendi blog yazını, LinkedIn gönderini, görselini ya da Instagram açıklamanı hazırlarsın.','Use it as a starting point for your own blog post, LinkedIn post, visual or Instagram caption.'))),
    el('h3','tr-alt-b',L('Diğer yeniler','Also new')),
    ekle(el('ul','rows rr-icerik'),
      satir(L('Yeni kavurma tesisimiz bu hafta açıldı. Ekibimize teşekkürler!','Our new roastery opened this week. Thanks to our team!'),L('Örnek Marka · LinkedIn · Yeni · 2 gün önce','Sample Brand · LinkedIn · New · 2 days ago')),
      satir(L('Toplantı ikramında en sık yapılan 3 hata','3 common meeting catering mistakes'),L('Örnek Kahve · Blog · Yeni · 4 gün önce','Sample Coffee · Blog · New · 4 days ago')),
      satir(L('Yeni müşterimizle ilk ayımız: neyi değiştirdik, ne öğrendik?','Our first month with a new client: what we changed and what we learned'),L('Örnek Ajans · LinkedIn · Yeni · 5 gün önce','Sample Agency · LinkedIn · New · 5 days ago')),
      satir(L('Çalışanlar ofiste nasıl bir mola alanı istiyor?','What kind of break room do employees want?'),L('Örnek Marka · Blog · Yeni · 6 gün önce','Sample Brand · Blog · New · 6 days ago')))))}
window.smcRadarOrnek=ornekVeri;window.smcRadarSahne=ornekSahne;
})();
