/* Social Media Corner Stüdyo — Rakip Radarı (Faz 13).
   /rakip-radari ve /en/competitor-radar sayfalarında smc-hesap.js'ten ÖNCE (defer) yüklenir; smc-hesap
   window.smcRadarBasla(a) çağırır: a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}.
   Uçlar (plan §0.1): GET /app/radar, POST /app/radar/add | /:id/edit | /:id/delete | /:id/run,
   POST /app/radarkayit/add | /:id/delete | /:id/like. Blog yazıları sunucuda haftada bir taranır; Instagram ve
   LinkedIn gönderileri kullanıcı tarafından bağlantı + metinle elle eklenir (sunucu bu sitelere istek atmaz).
   "Benzerini oluştur": sessionStorage 'smc-benzer' (10 dk; studyo-kabuk.js benzerAl okur ve siler) → üreticiye gider;
   hak burada düşmez. Silme: Faz 4 kalıbı, iyimser kaldırma + ZAMANLAYICISIZ "Geri al" (WCAG 2.2.1); istek
   bildirim kapatılınca, yeni silmede, liste yenilenince ya da sayfadan çıkarken gider.
   Veri yalnız textContent/createElement ile yazılır (HTML dizesi yok). Satır içi stil yok (CSP style-src 'self'). */
(function(){
'use strict';
var d=document;
var EN=d.documentElement.getAttribute('lang')==='en';
function L(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return [].slice.call((k||d).querySelectorAll(s))}
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function ekle(ust){for(var i=1;i<arguments.length;i++){var c=arguments[i];if(c)ust.appendChild(c)}return ust}
function dz(x){return Array.isArray(x)?x:[]}
function str(x){return x==null?'':String(x)}
function sayi(x,y){return typeof x==='number'&&isFinite(x)?x:y}
function kes(s,n){s=str(s);return s.length>n?s.slice(0,n):s}
function esc(x){return (window.CSS&&CSS.escape)?CSS.escape(str(x)):str(x).replace(/[^\w-]/g,'\\$&')}
function idK(x){return str(x).replace(/[^\w-]/g,'')}
var DIL=EN?'en':'tr';
var PLANLAR=EN?'/en/pricing':'/fiyatlar';
var YEDI=7*864e5;

/* §0.4: üretici yolları (canlıda temiz adres) */
var URET={linkedin:['/','/en/'],blog:['/blog','/en/blog'],gorsel:['/gorsel','/en/visual'],ig:['/instagram-aciklama-uretici','/en/instagram-caption-generator']};
var BENZER_SEC=[['gorsel','Görsel','Visual'],['blog','Blog','Blog'],['linkedin','LinkedIn','LinkedIn'],['ig','Instagram açıklaması','Instagram caption']];
var KANAL_AD={blog:'Blog',instagram:'Instagram',linkedin:'LinkedIn'};
var KAYNAK_AD={rss:L('blog/RSS','blog/RSS'),atom:L('blog/RSS','blog/RSS'),sitemap:L('site haritası','sitemap'),html:L('blog sayfası','blog page')};

/* Metinler (ONAY listesi §6) */
var M={
  kontrol:L('Bu alanı kontrol et.','Check this field.'),
  url:L('Bu adres kullanılamıyor; herkese açık bir http(s) adresi gir.',"This address can't be used; enter a public http(s) address."),
  link:L('Instagram ya da LinkedIn gönderi bağlantısı gir.','Enter an Instagram or LinkedIn post link.'),
  metin:L('Metin en çok 2000 karakter olabilir.','Text can be at most 2,000 characters.'),
  plan:L('Planındaki rakip sınırı doldu.',"Your plan's competitor limit is reached."),
  calisiyor:L('Tarama zaten sürüyor; birazdan yenile.','A scan is already running; refresh in a moment.'),
  yok:L('Bu kayıt artık yok; liste yenilendi.','This item no longer exists; the list was refreshed.'),
  hazir:L('Rakip Radarı hazırlanıyor; biraz sonra yeniden dene.','Competitor Radar is being set up; try again shortly.'),
  deneme:L('Deneme süren bitti. Devam etmek için planını yükselt.','Your trial has ended. Upgrade your plan to continue.'),
  genel:L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again shortly.'),
  listeYok:L('Rakip listesi alınamadı.',"Couldn't load the competitor list."),
  silinemedi:L('Silinemedi, listeye geri eklendi.',"Couldn't delete; it was added back to the list."),
  bosFiltre:L('Bu filtrede içerik yok.','Nothing in this filter.')
};
var KAYNAK_HATA={
  url:L('Adres geçersiz ya da izin verilmiyor.','Invalid or disallowed address.'),
  zaman:L('Site 10 saniyede yanıt vermedi.',"The site didn't respond within 10 seconds."),
  baglanti:L('Siteye bağlanılamadı.',"Couldn't connect to the site."),
  yonlendirme:L('Çok fazla ya da izin verilmeyen yönlendirme.','Too many or disallowed redirects.'),
  tur:L('Sayfa RSS, site haritası ya da HTML değil.',"The page isn't RSS, a sitemap or HTML."),
  okuma:L('Yanıt okunamadı.',"Couldn't read the response."),
  bos:L('RSS, site haritası ya da blog sayfası bulunamadı.','No RSS, sitemap or blog page found.'),
  istek:L('Tarama sınırı doldu; bir sonraki turda devam eder.','Scan limit reached; it continues next round.')
};
function kaynakHata(k){k=str(k);var h=/^http_(\d{3})$/.exec(k);
  if(h)return L('Site '+h[1]+' hatası döndü.','The site returned error '+h[1]+'.');
  return KAYNAK_HATA[k]||k.replace(/[^\w-]/g,'').slice(0,24)}

/* Tarihler: ms → gg.aa ss:dd; "YYYY-MM-DD" → gün (UTC, kayma yok) */
var YER=EN?'en-GB':'tr-TR';
function saatYaz(ms){if(!(ms>0))return '';try{return new Date(ms).toLocaleString(YER,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function gunYaz(s){s=str(s);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return '';var t=Date.parse(s+'T00:00:00Z');if(!isFinite(t))return '';
  try{return new Date(t).toLocaleDateString(YER,{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'})}catch(e){return s}}

/* Bağlantı kökleri: yalnız <a href> hedefi ve #ornek verisi; bu dosya ağ isteği atmaz */
var IG_KOK='https://www.instagram.com/',LI_KOK='https://www.linkedin.com/',OA='https://ornek-ajans.example',KD='https://kuzey-dijital.example'; /* lint-izin: istek değil, yalnız bağlantı hedefi ve .example örnek verisi */
/* Dış bağlantı: yalnız http(s); ig/li alanı "instagram.com/x", "@x" ya da tam adres olabilir */
function guvenli(u){u=str(u).trim();if(!/^https?:\/\//i.test(u))return '';try{var x=new URL(u);return (x.protocol==='https:'||x.protocol==='http:')?x.href:''}catch(e){return ''}}
function igAdres(v){v=str(v).trim();if(!v)return '';var m=/^@?([A-Za-z0-9._]{1,30})$/.exec(v);if(m)return IG_KOK+m[1]+'/';
  if(/^(www\.)?instagram\.com\//i.test(v))v='https://'+v;var g=guvenli(v);return /^https?:\/\/([a-z0-9-]+\.)*instagram\.com\//i.test(g)?g:''}
function liAdres(v){v=str(v).trim();if(!v)return '';if(/^([a-z]{2,3}\.)?linkedin\.com\//i.test(v)||/^www\.linkedin\.com\//i.test(v))v='https://'+v;
  var g=guvenli(v);return /^https?:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(g)?g:''}
function siteKisa(u){return str(u).replace(/^https?:\/\//i,'').replace(/\/$/,'')}
function dis(cls,txt,href,ozn){var a=el('a',cls,txt,ozn);a.href=href;a.rel='noopener noreferrer nofollow';return a}

/* Örnek (#ornek): ağ isteği yok */
function ornekVeri(){var n=Date.now(),g=864e5;function gun(k){return new Date(n-k*g).toISOString().slice(0,10)}
  var uzun=L('B2B karar vericiler için hazırladığımız yeni rehber yayında! İçerik takvimini çeyreklik planlamak isteyen ekipler için. Rehberde şablon, örnek takvim ve onay akışı var. Bağlantı profilde.',
    'Our new guide for B2B decision makers is live! For teams that want to plan their content calendar quarterly. The guide includes a template, a sample calendar and an approval flow. Link in bio.');
  return {limits:{max:5,used:2,plan:'pro',plan_required:null},yeni7:3,firmalar:[
    {id:1,ad:'Örnek Ajans',site:OA,feed:OA+'/feed',ig:'@ornekajans',li:'',created_at:n-30*g,
      durum:{son_tarama:n-2*36e5,sonraki:n+7*g,son_hata:'',feed_url:OA+'/feed',kaynak:'rss',tara_ne_zaman:0},
      icerik:[
        {id:11,kanal:'blog',baslik:L('B2B sosyal medya takvimi nasıl hazırlanır?','How to build a B2B social media calendar'),link:OA+'/blog/takvim',tarih:gun(1),ilk_gorulme:n-2*36e5,yeni:true},
        {id:12,kanal:'blog',baslik:L('LinkedIn şirket sayfasında erişimi artırmanın 7 yolu','7 ways to grow reach on a LinkedIn company page'),link:OA+'/blog/linkedin-erisim',tarih:gun(4),ilk_gorulme:n-2*36e5,yeni:true},
        {id:13,kanal:'blog',baslik:L('Sosyal medya raporunda hangi metrikler olmalı?','Which metrics belong in a social media report?'),link:OA+'/blog/rapor-metrikleri',tarih:gun(12),ilk_gorulme:n-9*g,yeni:false},
        {id:14,kanal:'blog',baslik:L('Instagram Reels B2B için işe yarar mı?','Do Instagram Reels work for B2B?'),link:OA+'/blog/reels-b2b',tarih:gun(20),ilk_gorulme:n-16*g,yeni:false}],
      kayitlar:[{id:21,firma_id:1,kanal:'instagram',link:IG_KOK+'p/ORNEK1/',metin:uzun,tarih:gun(2),begeni:false,created_at:n-2*g}],yeni7:3},
    {id:2,ad:'Kuzey Dijital',site:KD,feed:'',ig:'',li:LI_KOK+'company/kuzey-dijital',created_at:n-12*g,
      durum:{son_tarama:n-5*36e5,sonraki:n+g,son_hata:'bos',feed_url:'',kaynak:'',tara_ne_zaman:n+15*36e5},
      icerik:[],
      kayitlar:[{id:22,firma_id:2,kanal:'linkedin',link:LI_KOK+'posts/kuzey-dijital_ornek',metin:L('Müşteri vaka çalışmamız: 6 ayda nitelikli talep sayısını iki katına çıkardık.','Our client case study: we doubled qualified leads in 6 months.'),tarih:gun(10),begeni:true,created_at:n-10*g}],yeni7:0}]}}

window.smcRadarBasla=function(a){
  var kok=$('#rr-kok');if(!kok||kok.getAttribute('data-hazir'))return;kok.setAttribute('data-hazir','1');
  var ORNEK=!!a.ORNEK,H=window.ckHata;
  var durum={limits:null,firmalar:[]},filtre='hepsi',bekleyen=null,acik=null,duzenId=null,kayitFid=null,sonId=100;

  function odak(l){var O=window.ckOdak;if(O&&O.odakVer)return O.odakVer(l);
    for(var i=0;i<l.length;i++){var x=typeof l[i]==='string'?$(l[i]):l[i];if(x&&x.isConnected&&!x.disabled&&!x.closest('[hidden]')){x.focus();return x}}return null}
  function duyur(m){var D=window.ckDuyur;if(D)D(m)}
  function kodlu(m,k){return (H&&H.metinKod)?H.metinKod(k,m,DIL):m}
  function cagri(yol,govde,ornek){return ORNEK?Promise.resolve(ornek()):a.istek(yol,'POST',govde||{})}
  function firmaBul(id){id=str(id);for(var i=0;i<durum.firmalar.length;i++)if(str(durum.firmalar[i].id)===id)return durum.firmalar[i];return null}
  function kayitBul(f,id){id=str(id);var l=f?dz(f.kayitlar):[];for(var i=0;i<l.length;i++)if(str(l[i].id)===id)return l[i];return null}
  function icerikBul(f,id){id=str(id);var l=f?dz(f.icerik):[];for(var i=0;i<l.length;i++)if(str(l[i].id)===id)return l[i];return null}
  function baslikId(f){return 'rr-f-'+idK(f.id)+'-b'}
  function sec(rr,id,kid){return '[data-rr="'+rr+'"][data-id="'+esc(id)+'"]'+(kid!=null?'[data-kid="'+esc(kid)+'"]':'')}

  /* Hata çözümü: {m: metin, kod?: kod (yalnız beklenmeyende), genel: smc-hesap genelHata'ya bırak, alan, yok} */
  function hataCoz(j){var s=j&&j._s,e=j&&j.error;
    if((s===403||s===402)&&e==='trial_ended')return {m:M.deneme};
    if(s===403&&(e==='plan'||e==='plan_required'))return {m:M.plan,plan:true};
    if(s===409&&e==='erken')return {m:erkenMetin(j.ne_zaman)};
    if(s===409&&e==='calisiyor')return {m:M.calisiyor};
    if(s===404&&e==='not_found')return {m:M.yok,yok:true};
    if(s===503||s===404)return {m:M.hazir};
    if(s===400&&e==='url')return {m:j.alan==='link'?M.link:M.url,alan:str(j.alan)};
    if(s===400&&e==='alan'){var al=str(j.alan);return {m:al==='link'?M.link:al==='metin'?M.metin:M.kontrol,alan:al}}
    if(!s||s===401||s===422||s===429||s===403)return {genel:true};
    return {m:M.genel,kod:(typeof e==='string'&&/^[a-z_]{3,24}$/.test(e))?e:s};
  }
  function erkenMetin(ms){var t=saatYaz(ms);return t?L('Bu firma '+t+' sonra yeniden taranabilir.','This competitor can be scanned again after '+t+'.'):M.calisiyor}
  function hataGoster(j,h){h=h||hataCoz(j);if(h.genel){a.genelHata(j);return}a.bildir(h.kod!=null?kodlu(h.m,h.kod):h.m,'hata')}
  function planGuncelle(j){var l=durum.limits||{};durum.limits={max:sayi(j.limit,l.max),used:sayi(j.used,l.used),plan:l.plan,plan_required:j.plan_required!==undefined?j.plan_required:l.plan_required};ustGuncelle()}

  /* ---- Üst şerit (kalıcı: sayaç canlı bölge, ekle düğmesi, sınır notu) ---- */
  var ust=el('div','rr-ust'),sayac=el('p','rr-sayac',null,{'aria-live':'polite'}),
    ekleB=el('button','btn btn-ana',L('Rakip ekle','Add competitor'),{type:'button','data-rr':'ekle'}),
    sinir=el('div','rr-sinir',null,{id:'rr-sinir'}),govde=el('div','rr-govde');
  ust.hidden=true;sinir.hidden=true;ekle(ust,sayac,ekleB);kok.textContent='';ekle(kok,ust,sinir,govde);
  function dolu(){var l=durum.limits||{},m=sayi(l.max,0),u=sayi(l.used,durum.firmalar.length);return m<=0||u>=m}
  function ustGuncelle(){var l=durum.limits||{},u=sayi(l.used,durum.firmalar.length),m=sayi(l.max,0);ust.hidden=false;
    var yazi=L(u+'/'+m+' firma',u+'/'+m+' competitors');if(sayac.textContent!==yazi)sayac.textContent=yazi;
    var tam=dolu();ekleB.hidden=!durum.firmalar.length;ekleDurum(ekleB,tam);
    sinir.textContent='';sinir.hidden=!tam;if(!tam)return;
    var kucuk=l.plan==='demo'||l.plan==='basic'||!!l.plan_required;
    if(kucuk){sinir.appendChild(el('p',null,L('Pro ile 5 firmaya kadar.','Up to 5 competitors on Pro.')));
      var y=el('p','ck-yukselt');y.appendChild(el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''}));sinir.appendChild(y)}
    else sinir.appendChild(el('p',null,L('Planındaki firma sınırına ulaştın.',"You've reached your plan's competitor limit.")));
  }
  function ekleDurum(b,tam){b.disabled=tam;if(tam)b.setAttribute('aria-describedby','rr-sinir');else b.removeAttribute('aria-describedby')}

  /* ---- Çizim ---- */
  function ciz(){benzerKapat(false);var f=d.createDocumentFragment(),l=durum.firmalar;
    if(!l.length)f.appendChild(bosCiz());
    else{f.appendChild(filtreCiz());var liste=el('div','rr-liste');l.forEach(function(x){liste.appendChild(firmaCiz(x))});f.appendChild(liste)}
    govde.textContent='';govde.appendChild(f);
  }
  /* yeniden çizimde odak body'ye düşmesin: aynı data-rr/id/kid öğesine, yoksa yedeklere */
  function cizKoru(yedek){var ak=d.activeElement,s=null;
    if(ak&&govde.contains(ak)&&ak.getAttribute('data-rr'))s=sec(ak.getAttribute('data-rr'),ak.getAttribute('data-id'),ak.getAttribute('data-kid'));
    else if(ak&&govde.contains(ak)&&ak.id)s='#'+esc(ak.id);
    var iceride=!!(ak&&govde.contains(ak));ciz();if(iceride)odak([s&&$(s,govde)].concat(yedek||[],['#h-radar']));
  }
  function bosCiz(){var b=el('div','rr-bos bos');
    b.appendChild(el('p',null,L('Henüz rakip eklemedin. İlk rakibini ekle; blog yazıları haftada bir otomatik taranır.','No competitors yet. Add your first one; blogs are scanned automatically once a week.')));
    var k=el('button','btn btn-ana',L('Rakip ekle','Add competitor'),{type:'button','data-rr':'ekle'});ekleDurum(k,dolu());b.appendChild(k);return b}
  function filtreCiz(){var g=el('div','rr-filtre',null,{role:'group','aria-label':L('Kanal','Channel')});
    [['hepsi','Tümü','All'],['blog','Blog','Blog'],['instagram','Instagram','Instagram'],['linkedin','LinkedIn','LinkedIn']].forEach(function(x){
      g.appendChild(el('button','btn btn-cizgi btn-kucuk',L(x[1],x[2]),{type:'button','data-rr':'filtre','data-id':x[0],'aria-pressed':filtre===x[0]?'true':'false'}))});
    return g}
  function firmaCiz(f){var bid=baslikId(f),ds=f.durum||{},s=el('section','ck-kart rr-firma',null,{'aria-labelledby':bid,'data-firma':str(f.id)});
    var bas=el('div','rr-firma__bas');bas.appendChild(el('h2','rr-firma__ad',kes(f.ad,80),{id:bid,tabindex:'-1'}));
    var su=guvenli(f.site);if(su)bas.appendChild(dis('rr-site',siteKisa(f.site),su));s.appendChild(bas);
    /* kaynak durumu */
    var k=el('p','rr-kaynak');
    if(ds.son_hata){var hz=el('span','rozet rozet-hata',L('Kaynak bulunamadı: ','Source not found: ')+kaynakHata(ds.son_hata));k.appendChild(hz);
      if(ds.son_tarama>0)k.appendChild(el('span','ince',' · '+L('Son tarama ','Last scan ')+saatYaz(ds.son_tarama)))}
    else if(ds.kaynak){k.appendChild(d.createTextNode(L('Kaynak: ','Source: ')+(KAYNAK_AD[ds.kaynak]||ds.kaynak)));
      if(ds.son_tarama>0)k.appendChild(d.createTextNode(' · '+L('Son tarama ','Last scan ')+saatYaz(ds.son_tarama)))}
    else k.textContent=L('İlk tarama bir saat içinde','First scan within an hour');
    s.appendChild(k);
    /* kaynağa git bağlantıları (yalnız varsa) */
    var ig=igAdres(f.ig),li=liAdres(f.li);
    if(ig||li){var bg=el('p','rr-baglar');if(ig)bg.appendChild(dis('rr-bag',L("Instagram'a git",'Open Instagram'),ig));
      if(li)bg.appendChild(dis('rr-bag',L("LinkedIn'e git",'Open LinkedIn'),li));s.appendChild(bg)}
    /* eylemler */
    var ey=el('div','rr-eylem rr-firma__eylem'),ad=kes(f.ad,80),beklemede=sayi(ds.tara_ne_zaman,0)>Date.now(),notId='rr-f-'+idK(f.id)+'-tara';
    var tb=el('button','btn btn-ana btn-kucuk',L('Şimdi tara','Scan now'),{type:'button','data-rr':'tara','data-id':str(f.id),'aria-label':L('Şimdi tara: ','Scan now: ')+ad});
    if(beklemede){tb.disabled=true;tb.setAttribute('aria-describedby',notId)}
    ekle(ey,tb,
      el('button','btn btn-cizgi btn-kucuk',L('Gönderi ekle','Add post'),{type:'button','data-rr':'kayit-ekle','data-id':str(f.id),'aria-label':L('Gönderi ekle: ','Add post: ')+ad}),
      el('button','btn btn-cizgi btn-kucuk',L('Düzenle','Edit'),{type:'button','data-rr':'duzenle','data-id':str(f.id),'aria-label':L('Düzenle: ','Edit: ')+ad}),
      el('button','btn btn-metin btn-kucuk',L('Sil','Delete'),{type:'button','data-rr':'firma-sil','data-id':str(f.id),'aria-label':L('Sil: ','Delete: ')+ad}));
    s.appendChild(ey);
    if(beklemede)s.appendChild(el('p','ince rr-not',L(saatYaz(ds.tara_ne_zaman)+' sonra yeniden taranabilir','Can be scanned again after '+saatYaz(ds.tara_ne_zaman)),{id:notId}));
    icerikCiz(s,f);return s;
  }
  function ogeler(f){var n=Date.now(),l=[];
    dz(f.icerik).slice(0,50).forEach(function(x){if(x&&x.id!=null)l.push({tip:'icerik',x:x,kanal:'blog',tarih:str(x.tarih),ms:sayi(x.ilk_gorulme,0),yeni:x.yeni===true})});
    dz(f.kayitlar).slice(0,50).forEach(function(x){if(x&&x.id!=null)l.push({tip:'kayit',x:x,kanal:x.kanal==='linkedin'?'linkedin':'instagram',tarih:str(x.tarih),ms:sayi(x.created_at,0),yeni:sayi(x.created_at,0)>=n-YEDI})});
    if(filtre!=='hepsi')l=l.filter(function(o){return o.kanal===filtre});
    l.sort(function(p,q){if(p.yeni!==q.yeni)return p.yeni?-1:1;if(p.tarih!==q.tarih){if(!p.tarih)return 1;if(!q.tarih)return -1;return p.tarih<q.tarih?1:-1}return q.ms-p.ms});
    return l}
  function icerikCiz(s,f){var l=ogeler(f);
    if(!l.length){if(filtre!=='hepsi')s.appendChild(el('p','ince rr-bos-filtre',M.bosFiltre));return}
    var yeni=l.filter(function(o){return o.yeni}),eski=l.filter(function(o){return !o.yeni});
    if(yeni.length){var u1=el('ul','rr-icerik');yeni.forEach(function(o){u1.appendChild(satirCiz(f,o))});s.appendChild(u1)}
    if(eski.length){if(yeni.length)s.appendChild(el('p','ince rr-ara',L('Önceki içerikler','Earlier content')));
      var u2=el('ul','rr-icerik');eski.forEach(function(o){u2.appendChild(satirCiz(f,o))});s.appendChild(u2)}
  }
  function satirAd(f,o){if(o.tip==='icerik')return kes(o.x.baslik,120)||KANAL_AD.blog;return kes(f.ad,80)+' · '+KANAL_AD[o.kanal]+(o.tarih?' · '+gunYaz(o.tarih):'')}
  function satirCiz(f,o){var x=o.x,li=el('li','rr-satir'+(o.yeni?' rr-satir--yeni':''),null,{'data-kanal':o.kanal}),id=str(f.id),kid=str(x.id),ad=satirAd(f,o);
    var bas=el('p','rr-satir__bas');
    bas.appendChild(el('span','rozet rr-kanal '+(o.kanal==='blog'?'rozet-notr':'rozet-sessiz'),KANAL_AD[o.kanal]));
    if(o.yeni)bas.appendChild(el('span','rozet rozet-bilgi',L('Yeni','New')));
    var gy=gunYaz(o.tarih);if(gy)bas.appendChild(el('time','ince rr-tarih',gy,{datetime:o.tarih}));
    li.appendChild(bas);
    var lk=guvenli(x.link);
    if(o.tip==='icerik'){var bt=kes(x.baslik,220)||siteKisa(x.link);li.appendChild(lk?dis('rr-baslik',bt,lk):el('p','rr-baslik',bt))}
    else{var mt=str(x.metin);
      if(mt){li.appendChild(el('p','rr-metin',mt.length>160?mt.slice(0,160).replace(/\s+\S*$/,'')+'…':mt));
        if(mt.length>160){var dt=el('details','rr-devam');dt.appendChild(el('summary',null,L('Devamı','Show more')));dt.appendChild(el('p','rr-metin',mt));li.appendChild(dt)}}
      if(lk)li.appendChild(dis('rr-baslik',L('Gönderiyi aç','Open post'),lk,{'aria-label':L('Gönderiyi aç: ','Open post: ')+ad}))}
    var ey=el('div','rr-eylem');
    if(o.tip==='kayit'){var bg=x.begeni===true,bb=el('button','btn btn-cizgi btn-kucuk rr-begen',null,{type:'button','data-rr':'begen','data-id':id,'data-kid':kid});begeniYaz(bb,bg,ad);ey.appendChild(bb)}
    ey.appendChild(el('button','btn btn-cizgi btn-kucuk',L('Benzerini oluştur','Create something similar'),{type:'button','data-rr':'benzer','data-id':id,'data-kid':kid,'data-tip':o.tip,'aria-expanded':'false','aria-label':L('Benzerini oluştur: ','Create something similar: ')+ad}));
    if(o.tip==='kayit')ey.appendChild(el('button','btn btn-metin btn-kucuk',L('Sil','Delete'),{type:'button','data-rr':'kayit-sil','data-id':id,'data-kid':kid,'aria-label':L('Sil: ','Delete: ')+ad}));
    li.appendChild(ey);return li;
  }
  function begeniYaz(b,on,ad){var t=on?L('Beğenildi','Liked'):L('Beğen','Like');b.textContent=t;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',t+': '+ad)}

  /* ---- Yükleme ---- */
  function yukle(){govde.setAttribute('aria-busy','true');
    return silGonder().then(function(){
      if(ORNEK){if(!durum.limits){var o=ornekVeri();durum.limits=o.limits;durum.firmalar=o.firmalar}return {_s:200,ok:true,ornek:true}}
      return a.istek('/app/radar','GET');
    }).then(function(j){govde.removeAttribute('aria-busy');
      if(j._s===200&&j.ok!==false){if(!j.ornek){durum.limits=j.limits||{};durum.firmalar=dz(j.firmalar).filter(function(x){return x&&x.id!=null})}
        ustGuncelle();cizKoru();return true}
      yukHata(j);return false;
    });
  }
  function yukHata(j){var h=hataCoz(j);govde.textContent='';ust.hidden=true;sinir.hidden=true;
    if(h.genel){a.genelHata(j);return}
    var m=h.m===M.yok?M.listeYok:h.m,kod=(h.m===M.genel||h.m===M.yok)?(h.kod!=null?h.kod:j._s):null;
    if(h.m===M.genel)m=M.listeYok;
    if(H&&H.satir)H.satir(govde,{mesaj:m,kod:kod,dil:DIL,tekrar:h.m===M.deneme?null:yukle});
    else govde.appendChild(el('p','ck-hata',kod!=null?kodlu(m,kod):m,{role:'alert'}));
    if(h.m===M.deneme){var y=el('p','ck-yukselt');y.appendChild(el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''}));govde.appendChild(y)}
  }

  /* ---- Silme: iyimser + zamanlayıcısız Geri al ---- */
  function geriKoy(p){if(p.tur==='firma'){durum.firmalar.splice(Math.min(p.i,durum.firmalar.length),0,p.x);var l=durum.limits;if(l)l.used=sayi(l.used,0)+1}
    else{var f=firmaBul(p.fid);if(f){if(!Array.isArray(f.kayitlar))f.kayitlar=[];f.kayitlar.splice(Math.min(p.i,f.kayitlar.length),0,p.x)}}}
  function silSecici(p){return p.tur==='firma'?sec('firma-sil',p.x.id):sec('kayit-sil',p.fid,p.x.id)}
  function geriAlKur(){var ps=$$('#not p'),n=ps[ps.length-1];if(!n)return;
    var g=el('button','btn btn-cizgi btn-kucuk',L('Geri al','Undo'),{type:'button'}),
      k=el('button','btn btn-metin btn-kucuk',L('Kapat','Dismiss'),{type:'button','aria-label':L('Bildirimi kapat ve silmeyi onayla','Dismiss and confirm the deletion')});
    g.addEventListener('click',function(){var p=bekleyen;if(!p)return;bekleyen=null;geriKoy(p);ustGuncelle();ciz();a.bildir(L('Geri alındı.','Restored.'),'ok');
      odak([$(silSecici(p),govde),p.tur==='kayit'&&$('#'+baslikId({id:p.fid})),'#h-radar'].filter(Boolean))});
    k.addEventListener('click',function(){var sil=L('Siliniyor…','Deleting…');a.bildir(sil,'bilgi');duyur(sil);odak(['#h-radar']);
      silGonder().then(function(ok){var nt=$('#not');if(ok&&nt&&nt.textContent===sil)a.bildir('');duyur('')})});
    n.appendChild(d.createTextNode(' '));n.appendChild(g);n.appendChild(k);
  }
  function silAc(tur,fid,kid,b){
    silGonder();
    var f=firmaBul(fid);if(!f)return;var rr=tur==='firma'?'firma-sil':'kayit-sil',kap=tur==='firma'?govde:b.closest('.rr-firma')||govde;
    var once=$$('[data-rr="'+rr+'"]',kap),j=once.indexOf(b),p;
    if(tur==='firma'){var i=durum.firmalar.indexOf(f);durum.firmalar.splice(i,1);p={tur:'firma',x:f,i:i};var l=durum.limits;if(l)l.used=Math.max(0,sayi(l.used,1)-1)}
    else{var x=kayitBul(f,kid);if(!x)return;var ks=f.kayitlar,ki=ks.indexOf(x);ks.splice(ki,1);p={tur:'kayit',x:x,i:ki,fid:f.id}}
    bekleyen=p;ustGuncelle();ciz();a.bildir(L('Silindi.','Deleted.'),'ok');geriAlKur();
    var kap2=tur==='firma'?govde:$('[data-firma="'+esc(fid)+'"]',govde)||govde,sonra=$$('[data-rr="'+rr+'"]',kap2);
    odak([sonra[j]||sonra[j-1],tur==='kayit'&&$('#'+baslikId(f)),'#h-radar'].filter(Boolean));
  }
  /* Promise<boolean>: true = silindi ya da bekleyen yoktu; false = hata (öğe geri eklendi) */
  function silGonder(){var p=bekleyen;if(!p)return Promise.resolve(true);bekleyen=null;if(ORNEK)return Promise.resolve(true);
    var u=(p.tur==='firma'?'/app/radar/':'/app/radarkayit/')+encodeURIComponent(p.x.id)+'/delete';
    return a.istek(u,'POST',{}).then(function(j){
      if(j._s===200||j._s===404){if(j.limits){durum.limits=j.limits;ustGuncelle()}return true}
      geriKoy(p);ustGuncelle();cizKoru();var h=hataCoz(j);
      if(h.genel)a.genelHata(j);else a.bildir(kodlu(M.silinemedi,h.kod!=null?h.kod:j._s),'hata');
      var nt=$('#not');if(bekleyen&&nt){nt.appendChild(el('p',null,L('Silindi.','Deleted.')));geriAlKur()}
      return false;
    });
  }
  window.addEventListener('pagehide',function(){if(bekleyen&&!ORNEK)try{silGonder()}catch(e){}});

  /* ---- Şimdi tara ---- */
  function tara(fid,b){var f=firmaBul(fid);if(!f||b.disabled||a.bosMu(b))return;var bit=a.mesgul(b,L('Taranıyor…','Scanning…'));
    cagri('/app/radar/'+encodeURIComponent(f.id)+'/run',null,function(){var n=Date.now(),y=JSON.parse(JSON.stringify(f));y.durum=y.durum||{};
      y.durum.son_tarama=n;y.durum.tara_ne_zaman=n+20*36e5;y.durum.sonraki=n+(y.durum.son_hata?864e5:7*864e5);return {_s:200,ok:true,firma:y}})
    .then(function(j){bit();
      if(j._s===200&&j.firma&&j.firma.id!=null){var i=durum.firmalar.indexOf(f);if(i>=0)durum.firmalar[i]=j.firma;ciz();
        var nb=$(sec('tara',fid),govde);odak([nb&&!nb.disabled?nb:null,'#'+baslikId(j.firma)].filter(Boolean));
        var hz=j.firma.durum&&j.firma.durum.son_hata;
        if(hz)a.bildir(L('Kaynak bulunamadı: ','Source not found: ')+kaynakHata(hz),'uyari');
        else{var n=dz(j.firma.icerik).length;a.bildir(L('Tarama bitti: '+n+' içerik.','Scan finished: '+n+(n===1?' item.':' items.')),'ok')}
        return}
      var h=hataCoz(j);
      if(j.error==='erken'&&j.ne_zaman>0){f.durum=f.durum||{};f.durum.tara_ne_zaman=j.ne_zaman;ciz();odak(['#'+baslikId(f)])}
      if(h.yok){yukle().then(function(){hataGoster(j,h)});return}
      hataGoster(j,h);
    });
  }

  /* ---- Beğen (yalnız elle kayıtlar) ---- */
  function begen(fid,kid,b){var f=firmaBul(fid),x=kayitBul(f,kid);if(!x||b.getAttribute('aria-busy')==='true')return;
    var ad=satirAd(f,{tip:'kayit',kanal:x.kanal==='linkedin'?'linkedin':'instagram',tarih:str(x.tarih)}),yeni=!(x.begeni===true);
    x.begeni=yeni;begeniYaz(b,yeni,ad);b.setAttribute('aria-busy','true');
    cagri('/app/radarkayit/'+encodeURIComponent(x.id)+'/like',{begeni:yeni},function(){return {_s:200,ok:true,id:x.id,begeni:yeni}}).then(function(j){
      b.removeAttribute('aria-busy');
      if(j._s===200){x.begeni=j.begeni===true;if(b.isConnected)begeniYaz(b,x.begeni,ad);return}
      x.begeni=!yeni;if(b.isConnected)begeniYaz(b,!yeni,ad);var h=hataCoz(j);
      if(h.yok){yukle().then(function(){hataGoster(j,h)});return}hataGoster(j,h);
    });
  }

  /* ---- Benzerini oluştur menüsü ---- */
  function benzerKapat(geri){if(!acik)return;var o=acik;acik=null;if(o.m.parentNode)o.m.parentNode.removeChild(o.m);
    o.b.setAttribute('aria-expanded','false');o.b.removeAttribute('aria-controls');
    if(geri&&o.b.isConnected){var O=window.ckOdak;if(O&&O.geriVer)O.geriVer(o.b,['#h-radar']);else o.b.focus()}}
  function benzerAc(b){var ayni=acik&&acik.b===b;benzerKapat(ayni);if(ayni)return;
    var m=el('div','rr-benzer',null,{id:'rr-benzer-menu',role:'group','aria-label':L('Benzerini oluştur','Create something similar')});
    m.appendChild(el('p','ince',L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')));
    var g=el('div','rr-benzer__dugmeler');
    BENZER_SEC.forEach(function(x){g.appendChild(el('button','btn btn-cizgi btn-kucuk',L(x[1],x[2]),{type:'button','data-rr':'benzer-git','data-tur':x[0],'data-id':b.getAttribute('data-id'),'data-kid':b.getAttribute('data-kid'),'data-tip':b.getAttribute('data-tip')}))});
    m.appendChild(g);var ey=b.closest('.rr-eylem');ey.parentNode.insertBefore(m,ey.nextSibling);
    b.setAttribute('aria-expanded','true');b.setAttribute('aria-controls','rr-benzer-menu');acik={b:b,m:m};
    var ilk=$('button',g);if(ilk)ilk.focus();
  }
  function benzerGit(b){var f=firmaBul(b.getAttribute('data-id'));if(!f)return;var tip=b.getAttribute('data-tip'),tur=b.getAttribute('data-tur'),y=URET[tur];if(!y)return;
    var kaynak;
    if(tip==='kayit'){var x=kayitBul(f,b.getAttribute('data-kid'));if(!x)return;var kn=x.kanal==='linkedin'?'linkedin':'instagram';
      kaynak={firma:kes(f.ad,80),kanal:kn,baslik:kes(str(f.ad)+' · '+KANAL_AD[kn],220),link:kes(x.link,500),metin:kes(x.metin,2000)}}
    else{var c=icerikBul(f,b.getAttribute('data-kid'));if(!c)return;kaynak={firma:kes(f.ad,80),kanal:'blog',baslik:kes(c.baslik,220),link:kes(c.link,500),metin:''}}
    try{sessionStorage.setItem('smc-benzer',JSON.stringify({tur:tur,kaynak:kaynak,ts:Date.now()}))}catch(e){}
    var git=y[EN?1:0]+(ORNEK?'#ornek':'');
    silGonder().then(function(){location.assign(git)});
  }

  /* ---- Diyaloglar (HTML'de; smc-hesap dlgKur kapanışta odağı tetiğe verir) ---- */
  var dF=$('#dlg-rr-firma'),fF=$('#rr-firma-form'),dK=$('#dlg-rr-kayit'),fK=$('#rr-kayit-form');
  var ALAN={ad:'rr-ad',site:'rr-site',ig:'rr-ig',li:'rr-li',link:'rr-k-link',metin:'rr-k-metin',tarih:'rr-k-tarih',kanal:'rr-k-kanal-ig'};
  function deger(id){var x=d.getElementById(id);return x?str(x.value).trim():''}
  function alanTemizle(form){$$('[aria-invalid]',form).forEach(function(x){x.removeAttribute('aria-invalid')});$$('.alan-hata',form).forEach(function(p){p.textContent=''});
    var k=$('.rr-form-hata',form);if(k){if(H&&H.temizle)H.temizle(k);k.textContent=''}}
  function alanHata(id,m){var x=d.getElementById(id),p=d.getElementById(id+'-hata');if(x)x.setAttribute('aria-invalid','true');if(p)p.textContent=m;if(x)x.focus()}
  function dlgHata(form,j,h){
    if(h.alan&&ALAN[h.alan]&&d.getElementById(ALAN[h.alan])){alanHata(ALAN[h.alan],h.m);return}
    if(j._s===401||(h.genel&&j._s===403)){a.genelHata(j);return}
    var k=$('.rr-form-hata',form),m=h.m||M.genel,kod=h.m?(h.kod!=null?h.kod:null):(j._s||null);
    if(k&&H&&H.satir)H.satir(k,{mesaj:m,kod:kod,dil:DIL});else if(k){k.textContent='';k.appendChild(el('p','ck-hata',kod!=null?kodlu(m,kod):m,{role:'alert'}))}
  }
  /* kayıttan sonra: diyalog kapanır, dlgKur'un dönüşünden SONRA (sonra eklenen dinleyici) odak yeni hedefe */
  function kapatOdak(dlg,hedef){function f(){dlg.removeEventListener('close',f);var h=hedef();if(h)odak([h,'#h-radar'])}dlg.addEventListener('close',f);dlg.close()}
  function firmaAc(tetik,f){if(!dF||!fF)return;duzenId=f?f.id:null;alanTemizle(fF);
    var bs=$('#rr-firma-b');if(bs)bs.textContent=f?L('Düzenle','Edit'):L('Rakip ekle','Add competitor');
    $('#rr-ad').value=f?kes(f.ad,80):'';$('#rr-site').value=f?str(f.feed||f.site):'';$('#rr-ig').value=f?str(f.ig):'';$('#rr-li').value=f?str(f.li):'';
    a.dlgAc(dF,tetik);$('#rr-ad').focus()}
  function firmaKaydet(e){e.preventDefault();var b=$('button[type=submit]',fF);if(!b||a.bosMu(b))return;alanTemizle(fF);
    var v={ad:deger('rr-ad'),site:deger('rr-site'),ig:deger('rr-ig'),li:deger('rr-li')};
    if(!v.ad||v.ad.length>80){alanHata('rr-ad',M.kontrol);return}
    if(!v.site||v.site.length>500){alanHata('rr-site',M.kontrol);return}
    if(v.ig.length>200){alanHata('rr-ig',M.kontrol);return}
    if(v.li.length>300){alanHata('rr-li',M.kontrol);return}
    var id=duzenId,eski=id!=null?firmaBul(id):null;if(id!=null&&!eski){dF.close();yukle().then(function(){a.bildir(M.yok,'hata')});return}
    if(id==null&&dolu()){dlgHata(fF,{_s:403,error:'plan'},{m:M.plan});return}
    var bit=a.mesgul(b,L('Kaydediliyor…','Saving…'));
    cagri(id!=null?'/app/radar/'+encodeURIComponent(id)+'/edit':'/app/radar/add',v,function(){
      if(eski){var y=JSON.parse(JSON.stringify(eski));var siteDegisti=str(eski.feed||eski.site)!==v.site;y.ad=v.ad;y.site=v.site;y.ig=v.ig;y.li=v.li;
        if(siteDegisti){y.feed='';y.icerik=[];y.durum={son_tarama:0,sonraki:0,son_hata:'',feed_url:'',kaynak:'',tara_ne_zaman:0}}return {_s:200,ok:true,firma:y}}
      sonId+=1;var l=durum.limits||{};
      return {_s:201,ok:true,firma:{id:sonId,ad:v.ad,site:v.site,feed:'',ig:v.ig,li:v.li,created_at:Date.now(),durum:{son_tarama:0,sonraki:0,son_hata:'',feed_url:'',kaynak:'',tara_ne_zaman:0},icerik:[],kayitlar:[],yeni7:0},
        limits:{max:sayi(l.max,5),used:sayi(l.used,0)+1,plan:l.plan||'pro',plan_required:null}}
    }).then(function(j){bit();
      if((j._s===200||j._s===201)&&j.firma&&j.firma.id!=null){var yf=j.firma;
        if(eski){var i=durum.firmalar.indexOf(eski);if(i>=0)durum.firmalar[i]=yf;else durum.firmalar.push(yf)}else durum.firmalar.push(yf);
        if(j.limits)durum.limits=j.limits;ustGuncelle();ciz();
        kapatOdak(dF,function(){return eski?$(sec('duzenle',yf.id),govde):$('#'+baslikId(yf))});
        a.bildir(eski?L('Kaydedildi.','Saved.'):L('Rakip eklendi.','Competitor added.'),'ok');return}
      var h=hataCoz(j);if(h.plan)planGuncelle(j);
      if(h.yok){dF.close();yukle().then(function(){a.bildir(M.yok,'hata')});return}
      dlgHata(fF,j,h);
    });
  }
  function kayitAc(tetik,f){if(!dK||!fK)return;kayitFid=f.id;alanTemizle(fK);
    var ig=$('#rr-k-kanal-ig'),li=$('#rr-k-kanal-li');if(ig)ig.checked=!(f.li&&!f.ig);if(li)li.checked=!!(f.li&&!f.ig);
    $('#rr-k-link').value='';$('#rr-k-metin').value='';$('#rr-k-tarih').value='';sayacYaz();
    var bs=$('#rr-kayit-b');if(bs)bs.textContent=L('Gönderi ekle','Add post')+' · '+kes(f.ad,80);
    a.dlgAc(dK,tetik);$('#rr-k-link').focus()}
  function sayacYaz(){var m=$('#rr-k-metin'),s=$('#rr-k-sayac');if(m&&s)s.textContent=str(m.value).length+'/2000'}
  function linkKanal(){var v=deger('rr-k-link');if(/^https:\/\/([a-z0-9-]+\.)*instagram\.com\//i.test(v)){var ig=$('#rr-k-kanal-ig');if(ig)ig.checked=true}
    else if(/^https:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(v)){var li=$('#rr-k-kanal-li');if(li)li.checked=true}}
  function kayitKaydet(e){e.preventDefault();var b=$('button[type=submit]',fK);if(!b||a.bosMu(b))return;alanTemizle(fK);
    var f=firmaBul(kayitFid);if(!f){dK.close();yukle().then(function(){a.bildir(M.yok,'hata')});return}
    var kn=($('#rr-k-kanal-li')&&$('#rr-k-kanal-li').checked)?'linkedin':'instagram',link=deger('rr-k-link'),metin=str($('#rr-k-metin').value),tarih=deger('rr-k-tarih');
    var host=kn==='linkedin'?/^https:\/\/([a-z0-9-]+\.)*linkedin\.com\/(posts|feed\/update|pulse)\//i:/^https:\/\/([a-z0-9-]+\.)*instagram\.com\/(p|reel|tv)\//i;
    if(!link||link.length>500||!host.test(link)){alanHata('rr-k-link',M.link);return}
    if(metin.length>2000){alanHata('rr-k-metin',M.metin);return}
    if(tarih&&!/^\d{4}-\d{2}-\d{2}$/.test(tarih)){alanHata('rr-k-tarih',M.kontrol);return}
    var govdeV={firma_id:f.id,kanal:kn,link:link,metin:metin};if(tarih)govdeV.tarih=tarih;
    var bit=a.mesgul(b,L('Kaydediliyor…','Saving…'));
    cagri('/app/radarkayit/add',govdeV,function(){sonId+=1;var n=Date.now();
      return {_s:201,ok:true,kayit:{id:sonId,firma_id:f.id,kanal:kn,link:link,metin:metin,tarih:tarih||new Date(n).toISOString().slice(0,10),begeni:false,created_at:n}}})
    .then(function(j){bit();
      if((j._s===200||j._s===201)&&j.kayit&&j.kayit.id!=null){if(!Array.isArray(f.kayitlar))f.kayitlar=[];f.kayitlar.unshift(j.kayit);ciz();
        kapatOdak(dK,function(){return $(sec('kayit-ekle',f.id),govde)});a.bildir(L('Gönderi eklendi.','Post added.'),'ok');return}
      var h=hataCoz(j);if(h.yok){dK.close();yukle().then(function(){a.bildir(M.yok,'hata')});return}
      dlgHata(fK,j,h);
    });
  }
  if(fF)fF.addEventListener('submit',firmaKaydet);
  if(fK){fK.addEventListener('submit',kayitKaydet);var km=$('#rr-k-metin');if(km)km.addEventListener('input',sayacYaz);var kl=$('#rr-k-link');if(kl)kl.addEventListener('change',linkKanal)}

  /* ---- Olay devri (kök) ---- */
  kok.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-rr]');if(!b||!kok.contains(b))return;
    var rr=b.getAttribute('data-rr'),id=b.getAttribute('data-id'),kid=b.getAttribute('data-kid');
    if(b.disabled||(b.getAttribute('aria-disabled')==='true'&&rr!=='begen'))return;
    if(rr==='ekle'){benzerKapat(false);if(!dolu())firmaAc(b,null)}
    else if(rr==='filtre'){if(filtre!==id){filtre=id;ciz()}odak([$(sec('filtre',id),govde)])}
    else if(rr==='tara')tara(id,b);
    else if(rr==='kayit-ekle'){var f=firmaBul(id);if(f){benzerKapat(false);kayitAc(b,f)}}
    else if(rr==='duzenle'){var f2=firmaBul(id);if(f2){benzerKapat(false);firmaAc(b,f2)}}
    else if(rr==='firma-sil')silAc('firma',id,null,b);
    else if(rr==='kayit-sil')silAc('kayit',id,kid,b);
    else if(rr==='begen')begen(id,kid,b);
    else if(rr==='benzer')benzerAc(b);
    else if(rr==='benzer-git')benzerGit(b);
  });
  kok.addEventListener('keydown',function(e){if(e.key==='Escape'&&acik&&!e.defaultPrevented){e.preventDefault();benzerKapat(true)}});
  d.addEventListener('click',function(e){if(acik&&!acik.m.contains(e.target)&&!acik.b.contains(e.target))benzerKapat(false)});
  d.addEventListener('focusin',function(e){if(acik&&!acik.m.contains(e.target)&&e.target!==acik.b)benzerKapat(false)});

  yukle();
};
})();
