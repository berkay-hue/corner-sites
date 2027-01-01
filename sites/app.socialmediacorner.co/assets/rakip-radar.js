/* Social Media Corner Stüdyo — Rakip Radarı v2 (Faz 14; Sales Corner rakip takibi yapısı + SMC ekleri).
   /rakip-radari ve /en/competitor-radar sayfalarında smc-hesap.js'ten ÖNCE (defer) yüklenir; smc-hesap
   window.smcRadarBasla(a) çağırır: a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}.
   Model: firma takibi (kendi firman ya da müşterin) → 1–6 rakip. Uçlar: GET /app/radar ({takipler, limits}),
   POST /app/radartakip/add | /:id/edit | /:id/delete, POST /app/radar/:rakipId/run, POST /app/radarkayit/add | /:id/delete | /:id/like.
   Blog yazıları sunucuda haftada bir taranır; Instagram gönderileri bağlantı + metinle elle eklenir (sunucu Instagram'a istek atmaz).
   RR2: sunucu bayrağı açıksa (GET yanıtında oto.li) rakibin LinkedIn ŞİRKET sayfası da haftalık okunur; gönderiler içerik listesine
   kanal 'linkedin' ile düşer (Benzerini oluştur çalışır). Rakip başına durum.li_oto/li_son/li_hata/li_bul; okunamazsa ya da bayrak
   kapalıysa kart elle eklemeyi önerir (RR1 Gönderi ekle yedek yol olarak kalır).
   RR1+RR2: ne otomatik okunur, ne elle eklenir üç yerde söylenir: sosyal bağlantılı rakip kartı (kanal başına satır + Gönderi ekle),
   Şimdi tara sonucu (kart içinde; gerekirse diyaloğu açan düğme), boş durum; takip formunun ipucu da aynı ayrımı söyler.
   "Benzerini oluştur": sessionStorage 'smc-benzer' (10 dk; studyo-kabuk.js benzerAl okur ve siler) → üreticiye gider; hak burada düşmez.
   Takip silme: satır içi onay (Evet, sil / Vazgeç; confirm yok) + ZAMANLAYICISIZ "Geri al" (WCAG 2.2.1). Gönderi silme: iyimser + Geri al.
   rrux5: Geri al ve öteki eylem sonuçları kitin toast’unda; Şimdi tara sonucu kartın içinde; #not yalnız sayfa düzeyi hatalar.
   rrux6: durum dili — tek bekleme cümlesi (kart notu), tek tarih biçimi (<time>), LinkedIn nedeni ve rozeti, kayıtta sunucunun "yeni"si. rrux11: silme onayı ck-uyari--hata, Beğen kalp ikonu (amber yok), Benzer sırası kaynağın kanalıyla başlar. rrux12: kart düzeyi çizim, tembel details. rrux13: zeminsiz üst satır, 4+ takipte arama, kart başı tek satır, satır ailesi + Diğer, Kanal durumu.
   Plan düşünce sınır dışı kalan takip (kapsam_disi) işaretli gösterilir ve taranmaz.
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

var URET={linkedin:['/','/en/'],blog:['/blog','/en/blog'],gorsel:['/gorsel','/en/visual'],ig:['/instagram-aciklama-uretici','/en/instagram-caption-generator']}; /* §0.4: üretici yolları (canlıda temiz adres) */
var BENZER_SEC=[['gorsel','Görsel','Visual'],['blog','Blog','Blog'],['linkedin','LinkedIn','LinkedIn'],['ig','Instagram açıklaması','Instagram caption']];
/* rrux11 (B14: OZ-14, UX-24): Benzerini oluştur sırası — kaynağın kanalı başta (blog → Blog, LinkedIn → LinkedIn, Instagram → Instagram açıklaması), öbürleri BENZER_SEC sırasıyla */
function benzerSira(kanal){var t={blog:'blog',linkedin:'linkedin',instagram:'ig'}[kanal];return BENZER_SEC.filter(function(x){return x[0]===t}).concat(BENZER_SEC.filter(function(x){return x[0]!==t}))}
var KANAL_AD={blog:'Blog',instagram:'Instagram',linkedin:'LinkedIn'};
var KAYNAK_AD={rss:L('blog/RSS','blog/RSS'),atom:L('blog/RSS','blog/RSS'),sitemap:L('site haritası','sitemap'),html:L('blog sayfası','blog page')};

/* Metinler (ONAY listesi §6) */
var M={
  kontrol:L('Bu alanı kontrol et.','Check this field.'),
  url:L('Bu adres kullanılamıyor; herkese açık bir http(s) adresi gir.',"This address can't be used; enter a public http(s) address."),
  link:L('Instagram ya da LinkedIn gönderi bağlantısı gir.','Enter an Instagram or LinkedIn post link.'),
  zaten:L('Bu gönderi zaten ekli.','This post is already added.'),
  ileri:L('Tarih bugünden ileri olamaz.','The date can’t be later than today.'),
  metin:L('Metin en çok 2000 karakter olabilir.','Text can be at most 2,000 characters.'),
  plan:L('Planındaki firma sınırı doldu.',"Your plan's company limit is reached."),
  calisiyor:L('Tarama zaten sürüyor; birazdan yenile.','A scan is already running; refresh in a moment.'),
  agTara:L('Tarama sunucuda sürmüş olabilir; liste yenilendi.','The scan may have continued on the server; the list was refreshed.'),
  agKalan:L('Yanıtı gelmeyen rakip sunucuda taranmış olabilir; liste yenilendi.','The competitor with no response may have been scanned on the server; the list was refreshed.'),
  ag:L('Sunucuya ulaşılamadı; bağlantını kontrol edip yeniden dene.','We couldn’t reach the server; check your connection and try again.'),
  yok:L('Bu kayıt artık yok; liste yenilendi.','This item no longer exists; the list was refreshed.'),
  hazir:L('Rakip Radarı hazırlanıyor; biraz sonra yeniden dene.','Competitor Radar is being set up; try again shortly.'),
  deneme:L('Deneme süren bitti. Devam etmek için planını yükselt.','Your trial has ended. Upgrade your plan to continue.'),
  genel:L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again shortly.'),
  listeYok:L('Takip listesi alınamadı','Couldn’t load the tracking list'),
  silinemedi:L('Silinemedi, listeye geri eklendi.',"Couldn't delete; it was added back to the list."),
  kaynakYok:L('Bu rakip için taranacak site ya da RSS yok.','This competitor has no site or RSS to scan.'),
  firma:L('Firma adını gir.','Enter the company name.'),
  adres:L('Geçerli bir adres gir (ör. rakip.com).','Enter a valid address (e.g. competitor.com).'),
  li:L('linkedin.com/company/… biçiminde bir adres gir.','Enter an address like linkedin.com/company/…'),
  ig:L('@kullaniciadi ya da instagram.com/… biçiminde gir.','Enter @username or an instagram.com/… address.'),
  enAz:L('En az bir rakip ekle.','Add at least one competitor.'),
  enCok:L('En çok 6 rakip ekleyebilirsin.','You can add up to 6 competitors.')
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

/* rrux6 (B11: OZ-13, VE-16, UX-6 mutlak kısmı): tek tarih biçimi, elle kurulur (tarayıcının yerel biçimi karışmaz). ms (yerel saat) →
   TR "27.12 18:36" / EN "27 Dec, 18:36"; "YYYY-MM-DD" (UTC, kayma yok) → TR "26.12" / EN "26 Dec". Yıl yalnız bu yıl değilse yazılır.
   tarihEl: <time datetime title> (title yıllı tam tarih; rrux13: kartta görünen yalnız gün — tek kartta tek biçim, saat title'da; saat=true ve gün bugün/yarınsa
   saat de görünür: "Yeniden tarama: 28.12 17:00" — bugünün tarihi tek başına düğmenin neden kapalı olduğunu söylemez). parcaEkle: metin parçaları (dize ya da {z: tarih, saat}) → düğümler */
var YER=EN?'en-GB':'tr-TR',AY=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function iki(n){return String(n).padStart(2,'0')}
function tarihCoz(x){var t;if(typeof x==='number'){if(!(x>0)||!isFinite(x))return null;t=new Date(x);return {y:t.getFullYear(),a:t.getMonth(),g:t.getDate(),s:iki(t.getHours())+':'+iki(t.getMinutes()),dt:t.toISOString()}}
  x=str(x);if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return null;t=new Date(x+'T00:00:00Z');if(!isFinite(t.getTime())||t.toISOString().slice(0,10)!==x)return null;return {y:t.getUTCFullYear(),a:t.getUTCMonth(),g:t.getUTCDate(),s:'',dt:x}}
function tarihBicim(z,yil){var g=EN?z.g+' '+AY[z.a]+(yil?' '+z.y:''):iki(z.g)+'.'+iki(z.a+1)+(yil?'.'+z.y:'');return z.s?g+(EN?', ':' ')+z.s:g}
function tarihYaz(x){var z=tarihCoz(x);return z?tarihBicim(z,z.y!==new Date().getFullYear()):''}
function yakinMi(z){var b=new Date();b.setHours(0,0,0,0);var f=new Date(z.y,z.a,z.g)-b;return f>=0&&f<2*864e5}
function tarihEl(x,cls,saat){var z=tarihCoz(x);return z?el('time',cls||null,tarihBicim({y:z.y,a:z.a,g:z.g,s:saat&&yakinMi(z)?z.s:''},z.y!==new Date().getFullYear()),{datetime:z.dt,title:tarihBicim(z,true)}):null}
function parcaEkle(ust,p){(Array.isArray(p)?p:[p]).forEach(function(x){if(x&&typeof x==='object')ekle(ust,tarihEl(x.z,null,x.saat));else if(x!=null&&x!=='')ust.appendChild(d.createTextNode(String(x)))});return ust}

/* Bağlantı kökleri: yalnız <a href> hedefi ve #ornek verisi; bu dosya ağ isteği atmaz */
var IG_KOK='https://www.instagram.com/'; /* lint-izin: istek değil, yalnız bağlantı hedefi */
/* Dış bağlantı: yalnız http(s); ig/li alanı "instagram.com/x", "@x" ya da tam adres olabilir */
function guvenli(u){u=str(u).trim();if(!/^https?:\/\//i.test(u))return '';try{var x=new URL(u);return (x.protocol==='https:'||x.protocol==='http:')?x.href:''}catch(e){return ''}}
function igAdres(v){v=str(v).trim();if(!v)return '';var m=/^@?([A-Za-z0-9._]{1,30})$/.exec(v);if(m)return IG_KOK+m[1]+'/';
  if(/^(www\.)?instagram\.com\//i.test(v))v='https://'+v;var g=guvenli(v);return /^https?:\/\/([a-z0-9-]+\.)*instagram\.com\//i.test(g)?g:''}
function liAdres(v){v=str(v).trim();if(!v)return '';if(/^([a-z]{2,3}\.)?linkedin\.com\//i.test(v)||/^www\.linkedin\.com\//i.test(v))v='https://'+v;
  var g=guvenli(v);return /^https?:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(g)?g:''}
/* RR1: kayıtlı sosyal kanallar kart sırasıyla (Instagram, LinkedIn; diyalogdaki seçim sırası); ilki diyalogda varsayılan kanal.
   linkKanalBul: yapıştırılan gönderi adresinin alan adından kanal (yalnız istemci ön doldurması; doğrulama kayitKaydet'te aynı) */
function sosyalKanallar(r){var l=[];if(r&&igAdres(r.ig))l.push('instagram');if(liEtkin(r))l.push('linkedin');return l}
/* RR2: rakibin LinkedIn adresi: kayıtlı alan, yoksa sunucunun rakip sitesinde bulduğu şirket sayfası (durum.li_bul; alan doldurulmaz).
   liOtoOk: sunucu bu sayfayı otomatik okuyor ve son okuma hatasız. elleKanallar: kullanıcının elle eklemesi gereken kanallar
   (Instagram hiç okunmaz; LinkedIn yalnız otomatik okunamıyorsa) */
function liEtkin(r){return r?liAdres(r.li)||liAdres(r.durum&&r.durum.li_bul):''}
function liOtoOk(r){var ds=r&&r.durum||{};return ds.li_oto===true&&!ds.li_hata}
function elleKanallar(r){var l=[];if(r&&igAdres(r.ig))l.push('instagram');if(liEtkin(r)&&!liOtoOk(r))l.push('linkedin');return l}
function linkKanalBul(v){var m=/^(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(instagram|linkedin)\.com(?:[\/?#:]|$)/i.exec(str(v).trim());return m?(/^l/i.test(m[1])?'linkedin':'instagram'):''}
function siteKisa(u){return str(u).replace(/^https?:\/\//i,'').replace(/\/$/,'')}
/* rrux10 (OZ-10): rakip adı site adresiyle aynıysa (ad tahmini hostname; www ve büyük/küçük harf fark etmez) bağlantı adı tekrarlamaz */
function adSiteAyni(ad,web){function k(x){return str(x).trim().toLowerCase().replace(/^www\./,'')}return !!k(ad)&&k(ad)===k(siteKisa(web))} /* lint-izin: alan adı ASCII anahtar; tr yerelinde I→ı karşılaştırmayı bozardı */
/* rrux10 (VE-12): Benzerini oluştur kaynağı = [başlık, kalan]. Başlık metnin ilk cümlesi (yalnız #etiket/@anma satırları atlanır;
   20 karakterden kısaysa sonraki cümleyle birleşir; ≤120, kelimede kesilir); kalan = başlıktan sonrası (konuda ilk cümle iki kez geçmez).
   Metin yoksa ['','']; çağıran eski "Rakip · Kanal" başlığına döner */
function cumleAyir(s){var sat=str(s).split('\n').map(function(x){return x.replace(/\s+/g,' ').trim()}).filter(Boolean),i=0,t='',m,p,r;
  while(i<sat.length-1&&/^(?:[#@][^\s#@]+ ?)+$/.test(sat[i]))i++;r=sat.slice(i).join('\n');
  while(r&&t.length<20){m=/^[^\n]+?[.!?…](?=\s|$)/.exec(r);p=m?m[0]:r.split('\n')[0];t=t?t+' '+p:p;r=r.slice(p.length).replace(/^\s+/,'')}
  if(t.length>120){var k=t.slice(0,119).replace(/[\ud800-\udbff]$/,''),b=k.replace(/\s+\S*$/,'');k=b.length>=60?b:k;r=t.slice(k.length).trim()+(r?'\n'+r:'');t=k+'…'}return [t,r]}
function ilkCumle(s){return cumleAyir(s)[0]}
/* rrux10 (VE-13): yayın tarihi üst sınırı = bugün (İstanbul günü; tarayıcının günü ilerideyse o — sunucu bir gün payı tanır) */
function bugun(){var n=Date.now(),ist=new Date(n+3*36e5).toISOString().slice(0,10),yer=new Date(n-new Date(n).getTimezoneOffset()*6e4).toISOString().slice(0,10);return yer>ist?yer:ist}
function dis(cls,txt,href,ozn){var a=el('a',cls,txt,ozn);a.href=href;a.rel='noopener noreferrer nofollow';return a}
/* rrux12 (HI-3): tembel details — kapalıyken içi çizilmez; ilk açılışta (summary tıklaması, açılmadan önce; ya da toggle) bir kez doldur(). ac: açık gelir, içi hemen. dt.rrDoldur: kodla açan (rakipGit) için.
   rrux13: doldurulan parçadaki kit açılır menüsü (Diğer) ck.baslat ile bağlanır (kit yalnız bağlanmamışı bağlar) */
function tembel(dt,ac,doldur){var v=false;function f(){if(!v){v=true;doldur();var C=window.ck;if(C&&typeof C.baslat==='function')try{C.baslat(dt)}catch(e){}}}dt.rrDoldur=f;if(ac){dt.open=true;f()}var sm=dt.firstChild;sm.addEventListener('click',function(){if(!dt.open)f()});dt.addEventListener('toggle',function(){if(dt.open)f()});return dt}

/* SVG ad alanı (istek değil; dış alan sınaması kaynak metinde http adresi aradığından parçalı) */
var SVG=['http:','','www.w3.org','2000','svg'].join('/');
var IKON={duzenle:['M12 20h9','M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],sil:['M3 6h18','M8 6V4h8v2','M19 6l-1 14H6L5 6','M10 11v6','M14 11v6'],
  kapat:['M18 6L6 18','M6 6l12 12'],arti:['M12 5v14','M5 12h14'],ok:['M6 9l6 6 6-6'],kalp:['M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z'],radar:['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0','M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0','M12 12l6-6'],ara:['M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0','M20 20l-4-4'],dis:['M7 17L17 7','M9 7h8v8'],
  uyari:['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0','M12 7.5v5.5','M12 16.4v.1'],kilit:['M5 11h14v10H5z','M8 11V7a4 4 0 0 1 8 0v4']};
function ikon(ad){var s=d.createElementNS(SVG,'svg');s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  (IKON[ad]||[]).forEach(function(p){var x=d.createElementNS(SVG,'path');x.setAttribute('d',p);s.appendChild(x)});return s}
function kucuk(s){return str(s).toLocaleLowerCase(YER)}

/* Sunucu biçimi toleransı: limits|limit, takipler (yoksa eski firmalar tek rakipli takibe sarılır), rakip.web|site */
/* 23.12 yönetici: sunucu max null + sinirsiz:true → max 1e6 (null 0 sayılıp "dolu" olmasın), metinde "Sınırsız · yönetici" */
function limAl(j){var x=j&&(j.limits||j.limit);if(!x||typeof x!=='object')return null;if(x.sinirsiz===true){var y={};for(var k in x)y[k]=x[k];y.max=1e6;return y}return x}
function rNorm(r){if(!r||r.id==null)return null;r.web=str(r.web||r.site);r.feed=str(r.feed);r.ig=str(r.ig);r.li=str(r.li);
  if(typeof r.otomatik!=='boolean')r.otomatik=!!(r.web||r.feed);r.durum=r.durum||{};r.icerik=dz(r.icerik);r.kayitlar=dz(r.kayitlar);
  var ds=r.durum;ds.li_oto=ds.li_oto===true;ds.li_son=sayi(ds.li_son,0);ds.li_hata=str(ds.li_hata);ds.li_bul=str(ds.li_bul);return r}
/* RR2: sunucuda hangi sosyal kanal otomatik okunur (yoksa/eski sunucu: hiçbiri) */
function otoAl(j){var o=j&&j.oto;return {li:!!(o&&o.li===true)}}
function tNorm(t){if(!t||t.id==null)return null;t.firma=str(t.firma||t.ad);t.rakipler=dz(t.rakipler).map(rNorm).filter(Boolean);t.kapsam_disi=t.kapsam_disi===true;return t}
function listeAl(j){if(Array.isArray(j.takipler))return j.takipler.map(tNorm).filter(Boolean);
  return dz(j.firmalar).map(function(f){return f&&f.id!=null?tNorm({id:f.id,firma:f.ad,created_at:f.created_at,yeni7:f.yeni7,rakipler:[f]}):null}).filter(Boolean)}

/* Örnek (#ornek): rrux13 — veri rakip-radar-ornek.js içinde (window.smcRadarOrnek; bu dosyadan önce yüklenir); ağ isteği yok */

window.smcRadarBasla=function(a){
  var kok=$('#rr-kok');if(!kok||kok.getAttribute('data-hazir'))return;kok.setAttribute('data-hazir','1');
  var ORNEK=!!a.ORNEK,H=window.ckHata;
  var durum={limits:null,takipler:[],oto:{li:false}},bekleyen=null,silinen={},acik=null,duzenTid=null,kayitRid=null,sonId=100,silSor=null,acikMap={},eskiMap={},devamMap={},kanalMap={},taraniyor={},sorgu='',formTetik=null,satirSay=0,gonderilen=[],sonuclar={},silT=null,kayitTetik=null,formEsc=null,silSorEsc=null;

  function odak(l){var O=window.ckOdak;if(O&&O.odakVer)return O.odakVer(l);
    for(var i=0;i<l.length;i++){var x=typeof l[i]==='string'?$(l[i]):l[i];if(x&&x.isConnected&&!x.disabled&&!x.closest('[hidden]')){x.focus();return x}}return null}
  function duyur(m){var D=window.ckDuyur;if(D)D(m)}
  function kodlu(m,k){return (H&&H.metinKod)?H.metinKod(k,m,DIL):m}
  /* sec (isteğe bağlı): smc-hesap istek() 4. argümanı (rrux1; ör. {sure:25000}); verilmezse üç argümanlı çağrı aynı */
  function cagri(yol,govde,ornek,sec){return ORNEK?Promise.resolve(ornek()):sec?a.istek(yol,'POST',govde||{},sec):a.istek(yol,'POST',govde||{})}
  function takipBul(id){id=str(id);for(var i=0;i<durum.takipler.length;i++)if(str(durum.takipler[i].id)===id)return durum.takipler[i];return null}
  function rakipBul(id){id=str(id);for(var i=0;i<durum.takipler.length;i++){var l=durum.takipler[i].rakipler;for(var k=0;k<l.length;k++)if(str(l[k].id)===id)return l[k]}return null}
  function rakipTakip(r){return r?takipBul(r.takip_id)||durum.takipler.filter(function(t){return t.rakipler.indexOf(r)>=0})[0]||null:null}
  function kayitBul(r,id){id=str(id);var l=r?dz(r.kayitlar):[];for(var i=0;i<l.length;i++)if(str(l[i].id)===id)return l[i];return null}
  function icerikBul(r,id){id=str(id);var l=r?dz(r.icerik):[];for(var i=0;i<l.length;i++)if(str(l[i].id)===id)return l[i];return null}
  function baslikId(t){return 'rr-t-'+idK(t.id)+'-b'}
  function rBaslikId(r){return 'rr-r-'+idK(r.id)+'-b'}
  function sec(rr,id,kid){return '[data-rr="'+rr+'"][data-id="'+esc(id)+'"]'+(kid!=null?'[data-kid="'+esc(kid)+'"]':'')}

  /* Hata çözümü: {m: metin, kod?: kod (yalnız beklenmeyende), genel: smc-hesap genelHata'ya bırak, alan, yok}
     404 yalnız gövdede yok (takip|rakip|kayit) varsa "artık yok"; yok'suz 404 = uç henüz yok (eski worker) → hazırlanıyor */
  function hataCoz(j){var s=j&&j._s,e=j&&j.error;
    if((s===403||s===402)&&e==='trial_ended')return {m:M.deneme};
    if(s===403&&(e==='plan'||e==='plan_required'))return {m:M.plan,plan:true};
    if(s===409&&e==='erken')return {m:erkenMetin(j.ne_zaman)};
    if(s===409&&e==='calisiyor')return {m:M.calisiyor};
    if(s===409&&e==='kaynak_yok')return {m:M.kaynakYok};
    if(s===409&&(e==='zaten'||e==='otomatik'))return {m:M.zaten,alan:'link'}; /* rrux10 (VE-14): rrux2 çift kayıt (yer: kayit | otomatik) */
    if(s===404&&j.yok)return {m:M.yok,yok:true};
    if(s===503||s===404)return {m:M.hazir};
    if(s===400&&e==='url')return {m:j.alan==='link'?M.link:M.url,alan:str(j.alan)};
    if(s===400&&e==='alan'){var al=str(j.alan);return {m:al==='link'?M.link:al==='metin'?M.metin:al==='firma'?M.firma:al==='ig'?M.ig:al==='li'?M.li:al==='rakipler'?M.enCok:M.kontrol,alan:al}}
    if(!s||s===401||s===422||s===429||s===403)return {genel:true};
    return {m:M.genel,kod:(typeof e==='string'&&/^[a-z_]{3,24}$/.test(e))?e:s};
  }
  function erkenMetin(ms){var t=tarihYaz(ms);return t?L('Yeniden tarama: '+t,'Can scan again: '+t):M.calisiyor}
  /* rrux5 (B5: HI-2, UX-19, YENİ-2): eylem sonuçları kitin toast’unda (sabit konum: içerik itilmez, dar ekranda da görünür; her sonuç
     ayrı toast, sonraki bildirim "Geri al"ı ezmez). Hata toast’u kendiliğinden kapanmaz, kod yazmaz (igux5 kalıbı). #not yalnız sayfa
     düzeyi hatalar için kalır: genelHata (oturum, ağ, izin), deneme bitti, plan sınırı. Kit yoksa eski bildirim kutusu */
  function toastVer(m,tur,sure){var C=window.ck;if(!C||typeof C.toast!=='function'){a.bildir(m,tur==='basari'?'ok':tur==='bilgi'?'uyari':tur);return null}
    var o={metin:m,tur:tur};if(sure!=null)o.sure=sure;return C.toast(o)||null}
  function sayfaHatasi(h){return !!(h.genel||h.plan||h.m===M.deneme)}
  function hataGoster(j,h){h=h||hataCoz(j);if(h.genel){a.genelHata(j);return}if(sayfaHatasi(h)){a.bildir(h.m,'hata');return}toastVer(h.m,'hata')}
  function planGuncelle(j){var l=durum.limits||{},x=limAl(j);
    durum.limits=x?{max:sayi(x.max,l.max),used:sayi(x.used,l.used),plan:x.plan||l.plan,plan_required:x.plan_required!==undefined?x.plan_required:l.plan_required,sinirsiz:x.sinirsiz===true}
      :{max:sayi(j.limit,l.max),used:sayi(j.used,l.used),plan:l.plan,plan_required:j.plan_required!==undefined?j.plan_required:l.plan_required};ustGuncelle()}
  /* ---- Kalıcı iskelet: üst şerit (sayaç + Firma ekle; rrux8: sınır doluyken not Firma ekle'nin yerinde), form kartı, arama, gövde ---- */
  var ust=el('div','rr-ust'),sayac=el('p','rr-sayac',null,{'aria-live':'polite'}),
    ekleB=el('button','btn btn-ana',L('Firma ekle','Add company'),{type:'button',id:'rr-ekle','data-rr':'ekle','aria-expanded':'false','aria-controls':'rr-form-k'}),
    sinir=el('div','rr-sinir',null,{id:'rr-sinir'}),govde=el('div','rr-govde');
  ekleB.insertBefore(ikon('arti'),ekleB.firstChild);var ekleU=ekleB.cloneNode(true);ekleU.id='rr-ekle-ust';ekleU.className='btn btn-cizgi btn-kucuk'; /* telefonda aynı eylem panel başlığında (liste uzunken en alta inmesin); hangisi görünür: tasarim-radar.css */ust.hidden=true;sinir.hidden=true;ekle(ust,sayac,ekleB,sinir);
  var formK=el('section','ck-kart rr-takip-form',null,{id:'rr-form-k','aria-labelledby':'rr-form-b'}),
    formB=el('h2','rr-form-b',L('Yeni firma takibi','New company tracking'),{id:'rr-form-b',tabindex:'-1'}),
    fT=el('form','rr-form',null,{'data-sk-noform':'',id:'rr-takip-form',novalidate:''}),
    fOzet=el('div','rr-form-hata',null,{id:'rr-takip-durum'});
  function alanK(id,etiket,kutu,ozn){var k=el('div','alan-k'),lb=el('label','etiket',etiket,{for:id}),x=el(kutu||'input','kutu',null,ozn);x.id=id;
    var db=[id+'-hata'];if(ozn&&ozn['aria-describedby'])db.unshift(ozn['aria-describedby']);x.setAttribute('aria-describedby',db.join(' '));
    ekle(k,lb,x,el('p','alan-hata',null,{id:id+'-hata'}));return k}
  var ipucuP=el('p','ipucu',null,{id:'rr-t-ipucu'}),fsR=el('fieldset','rr-rakipler',null,{'aria-describedby':'rr-t-ipucu rr-t-rakipler-hata'}),satirlar=el('div','rr-satirlar'),
    satirEkleB=el('button','btn btn-cizgi btn-kucuk rr-satir-ekle',L('Rakip ekle','Add competitor'),{type:'button','data-rr':'satir-ekle'});
  satirEkleB.insertBefore(ikon('arti'),satirEkleB.firstChild);
  ekle(fsR,el('legend',null,L('Rakipler','Competitors')),
    ipucuP,satirlar,el('p','alan-hata',null,{id:'rr-t-rakipler-hata'}),satirEkleB);
  var kaydetB=el('button','btn btn-ana',L('Takibe al','Start tracking'),{type:'submit','data-birincil':''}),
    vazB=el('button','btn btn-cizgi',L('Vazgeç','Cancel'),{type:'button','data-rr':'form-kapat'}),fAlt=el('div','rr-form-alt');
  var planP=el('p','ince tr-plan');ekle(fAlt,planP,kaydetB,vazB);
  ekle(fT,fOzet,alanK('rr-t-firma',L('Firma adı (kendi firman ya da müşterin)','Company name (your own or your client’s)'),'input',{type:'text',maxlength:'80',autocomplete:'organization',required:''}),fsR,fAlt);
  ekle(formK,formB,fT);formK.hidden=true;
  var araE=L('Firma ya da rakip ara','Search companies or competitors'),araK=el('div','rr-ara-kutu'),araI=el('input','rr-ara__girdi',null,{id:'rr-ara',type:'search',autocomplete:'off',spellcheck:'false',enterkeyhint:'search',placeholder:araE,'aria-describedby':'rr-ara-sonuc'}),
    araS=el('p','ince rr-ara-sonuc',null,{id:'rr-ara-sonuc','aria-live':'polite'});
  ekle(araK,el('label','ck-gizli',araE,{for:'rr-ara'}),ekle(el('div','ck-ara rr-ara'),ikon('ara'),araI),araS);araK.hidden=true; /* rrux13 (UX-5): kitin ck-ara alanı, görünür etiket yok (ck-gizli; yer tutucu aynı ad) */
  kok.textContent='';ekle(kok,araK,govde,ust,formK); /* sahne önde: govde = sahne + firma listesi; ust panelin eylem bandı */
  function kullanilan(){var l=durum.limits||{};return sayi(l.used,durum.takipler.length)}
  function dolu(){var l=durum.limits||{},m=sayi(l.max,0);return m<=0||kullanilan()>=m}
  function ustGuncelle(){var l=durum.limits||{},u=kullanilan(),m=sayi(l.max,0);ust.hidden=!durum.takipler.length; /* rrux8: boşta şerit yok (plan bilgisi boş kartta) */
    var yazi=l.sinirsiz?L(u+' firma takipte · Sınırsız · yönetici',(u===1?'1 company tracked':u+' companies tracked')+' · Unlimited · admin'):L(u+' / '+m+' firma takipte',u+' / '+m+' companies tracked');if(sayac.textContent!==yazi)sayac.textContent=yazi;
    var tam=dolu(),formAcik=!formK.hidden;[ekleB,ekleU].forEach(function(b){b.hidden=!durum.takipler.length||tam||formAcik;b.setAttribute('aria-expanded',formAcik?'true':'false')});
    sinir.textContent='';sinir.hidden=!tam||!durum.takipler.length;if(sinir.hidden)return;
    var kc=l.plan==='demo'||l.plan==='basic'||!!l.plan_required;
    if(kc){sinir.appendChild(el('p',null,L('Pro ile 5 firmaya kadar.','Up to 5 companies on Pro.')));
      var y=el('p','ck-yukselt');y.appendChild(el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''}));sinir.appendChild(y)}
    else sinir.appendChild(el('p',null,L('Planındaki firma sınırına ulaştın.',"You've reached your plan's company limit.")));
  }
  /* ---- Çizim ---- */
  function araGor(){araK.hidden=durum.takipler.length<4; /* rrux13 (UX-5, OZ-11.5): arama 4+ takipte */if(araK.hidden&&sorgu){sorgu='';araI.value=''}}
  function ciz(){benzerKapat(false);var f=d.createDocumentFragment(),l=durum.takipler;araGor();kok.className=l.length?'':'tr-bos';
    f.appendChild(l.length?sahneCiz():ornekSahne());
    if(!l.length){if(formK.hidden)f.appendChild(bosCiz())}
    else{var yan=el('div','tr-firma'),liste=el('div','rr-liste');l.forEach(function(t){liste.appendChild(takipCiz(t))});yan.appendChild(ekle(el('div','tr-firma__bas'),el('h2','tr-firma__b',L('Takip ettiğin firmalar','Companies you track')),ekleU));yan.appendChild(liste);
      yan.appendChild(el('p','ince rr-alt-not',L('Her firma haftada bir otomatik taranır. İstersen “Şimdi tara” ile elle de başlatabilirsin (rakip başına 20 saatte bir).',
        'Each company is scanned automatically once a week. You can also start a scan with “Scan now” (once every 20 hours per competitor).')));f.appendChild(yan)}
    govde.textContent='';govde.appendChild(f);araUygula(false)}
  /* ---- Sahne: bütün firmaların bulguları tek sırada (yeni ve tarihli önce). İlki büyük ve doğrudan eylemli, kalanı satır ---- */
  var secFirma='';
  function bulgular(){var l=[];durum.takipler.forEach(function(t){if(secFirma&&str(t.id)!==secFirma)return;t.rakipler.forEach(function(r){ogeler(r).forEach(function(o){l.push({r:r,o:o})})})});
    return l.sort(function(a1,b1){var p=a1.o,q=b1.o;if(p.yeni!==q.yeni)return p.yeni?-1:1;if(p.tarih!==q.tarih){if(!p.tarih)return 1;if(!q.tarih)return -1;return p.tarih<q.tarih?1:-1}return q.ms-p.ms})}
  function bulguMetin(x){return str(x.o.tip==='kayit'?x.o.x.metin:x.o.x.baslik).trim()}
  function listeEl(l){var u=el('ul','rows rr-icerik');l.forEach(function(x){u.appendChild(satirCiz(x.r,x.o))});return u}
  /* Başlık cümlesi: sayı = listedeki yeni sayısı ("yeni" sunucunun işareti, son 7 gün). Yeni yoksa son 3 içerik ve başlık bunu söyler */
  function sahneBaslik(l,n,ilk){var v=ilk?L('En yenisinden başla.','Start with the latest.'):L('Buradan başla.','Start here.');
    return n?L('Son 7 günde '+n+' yeni içerik var. ',n===1?'1 new post in the last 7 days. ':n+' new posts in the last 7 days. ')+v:l?L('Son 7 günde yeni içerik yok','No new posts in the last 7 days'):L('Henüz içerik yok','No posts yet')}
  /* Hiç ya da üçten az içerikte sıra nasıl dolar: taranabilen ilk firma için Şimdi tara (paneldeki düğmeyi çalıştırır), yoksa Gönderi ekle. Dolgu yalnız sahne boşken */
  function doldurCiz(ana){var l=durum.takipler.filter(function(t){return (!secFirma||str(t.id)===secFirma)&&!t.kapsam_disi}),t=l.filter(function(x){return taraniyor[x.id]||taraUygun(x).length})[0],r=t?null:l[0]&&l[0].rakipler[0],ad=kes(t?t.firma:r?r.ad:'',80),
      k=ekle(el('div','tr-doldur'),el('h3','tr-doldur__b',L('Sırayı doldur','Fill your feed')),el('p','tr-doldur__m',L('Rakiplerin yazdıkça burada göreceksin. Gördüğün bir gönderiyi rakibin yanındaki “Gönderi ekle” ile sen de ekleyebilirsin.','You’ll see competitors’ posts here as they publish. You can also add a post you’ve seen with “Add post” next to the competitor.'))),e=t?L('Şimdi tara','Scan now'):L('Gönderi ekle','Add post'),tek=durum.takipler.length===1||!!secFirma;
    if(t||r){var b=el('button','btn '+(ana?'btn-ana':'btn-cizgi'),t&&!tek?e+': '+ad:e,{type:'button','data-rr':t?'sahne-tara':'sahne-kayit','data-id':str((t||r).id),'aria-label':e+': '+ad});if(t&&taraniyor[t.id])taraBekle(b,ad);k.appendChild(b)}return k}function taraBekle(b,ad){b.textContent=L('Taranıyor…','Scanning…');taraMesgul(b,ad)}
  function sahneCiz(){if(secFirma&&!takipBul(secFirma))secFirma='';
    var s=el('section','tr-sahne',null,{'aria-labelledby':'tr-sahne-b'}),ic=el('div','tr-sahne__ic'),bas=el('div','tr-sahne__bas'),l=bulgular(),yn=l.filter(function(x){return x.o.yeni}),n=yn.length,hv=n?yn:l.slice(0,3),on=hv.filter(bulguMetin)[0]||hv[0];
    bas.appendChild(el('h2','tr-sahne__b tm-cevap',sahneBaslik(l.length,n,n>1&&on===hv[0]),{id:'tr-sahne-b'}));
    if(durum.takipler.length>1){var se=el('select','tr-suz',null,{id:'tr-suz','aria-label':L('Firmaya göre göster','Show by company')});se.appendChild(el('option',null,L('Tüm firmalar','All companies'),{value:''}));
      durum.takipler.forEach(function(t){se.appendChild(el('option',null,kes(t.firma,80),{value:str(t.id)}))});se.value=secFirma;se.addEventListener('change',function(){sahneSuz(se)});bas.appendChild(ekle(el('span','tr-suz-k'),se,ikon('ok')))}
    ic.appendChild(bas);s.appendChild(ic);
    if(!l.length){ic.appendChild(doldurCiz(true));return s}
    if(!n)ic.appendChild(el('p','tr-son3 tm-cevap-alt',hv.length===1?L('En son içeriği görüyorsun.','Showing the latest post.'):L('En son '+hv.length+' içeriği görüyorsun.','Showing the latest '+hv.length+' posts.')));
    var k=hv.filter(function(x){return x!==on}),eski=l.filter(function(x){return hv.indexOf(x)<0});
    var one=el('div','tr-one');one.appendChild(el('h3','tr-one__b',n?L('Önce şuna bak','Start with this'):L('En son içerik','Latest post')));one.appendChild(ekle(el('ul','tr-one__l'),satirCiz(on.r,on.o,true)));ic.appendChild(one);
    if(k.length){ic.appendChild(el('h3','tr-alt-b',n?L('Diğer yeniler','Also new'):L('Daha önce','Earlier')));ic.appendChild(listeEl(k))}
    if(eski.length){var dt=el('details','rr-eski');dt.appendChild(el('summary',null,L('Daha eski içerikler ('+eski.length+')',eski.length===1?'1 older post':eski.length+' older posts')));dt.addEventListener('toggle',function(){eskiMap.sahne=dt.open});
      ic.appendChild(tembel(dt,!!eskiMap.sahne,function(){dt.appendChild(listeEl(eski))}))}
    if(l.length<3)ic.appendChild(doldurCiz(false));return s}
  /* Firma süzgeci: seçim kutusu yerinde kalır (klavyeyle gezerken odak ve açık liste bozulmaz), yalnız altı yenilenir; sonuç bir kez duyurulur */
  function sahneSuz(se){secFirma=se.value;eskiMap.sahne=false;benzerKapat(false);var e=se.closest('.tr-sahne'),ic=e.firstChild,x=sahneCiz().firstChild,b=$('#tr-sahne-b',ic),y=$('.tr-son3',x);b.textContent=$('#tr-sahne-b',x).textContent;
    while(ic.children.length>1)ic.removeChild(ic.lastChild);while(x.children.length>1)ic.appendChild(x.children[1]);e.scrollTop=0;ckBaslat(e);duyur(b.textContent+(y?'. '+y.textContent:''))}
  function ckBaslat(x){var C=window.ck;if(C&&typeof C.baslat==='function')try{C.baslat(x)}catch(e){}}
  function sahneYenile(){var e=$('.tr-sahne',govde);if(!e)return;var y=e.scrollTop,x=sahneCiz();govde.replaceChild(x,e);x.scrollTop=y;ckBaslat(x)}
  /* boşta sahne rakip-radar-ornek.js'te (örnek olduğu yazılı, düğmesiz) */
  function ornekSahne(){return window.smcRadarSahne?window.smcRadarSahne():el('section','tr-sahne')}
  /* İlk yükleme: sahnenin ve panelin yerini tutan iskelet; yanıt ya da hata gelince gövde boşaltılır */
  function iskeletCiz(){function c(t,w){return el('span','ck-iskelet ck-iskelet--'+t+(w?' ck-iskelet--'+w:''))}
    var s=ekle(el('div','tr-sahne',null,{'aria-hidden':'true'}),ekle(el('div','tr-sahne__ic'),ekle(el('div','tr-sahne__bas'),c('baslik','w60')),ekle(el('div','tr-one'),c('metin','w40'),c('baslik','w80'),c('metin','w60'),c('satir')),c('metin','w40'),c('satir'),c('satir'),c('satir'))),
      p=ekle(el('div','tr-firma',null,{'aria-hidden':'true'}),c('metin','w60'),c('satir'),c('satir'),c('metin','w80'));
    kok.className='tr-yuk';ekle(govde,s,p)}
  /* yeniden çizimde odak body'ye düşmesin: aynı data-rr/id/kid öğesine (rrux12: benzer-git türüyle; rakip ve kaynak başlığı aynı kartta), yoksa yedeklere. rrux12: t verilirse yalnız o kart çizilir (kartDegis), odak yalnız kalkan öğedeyse taşınır */
  function odakIz(ak){var rr=ak.getAttribute('data-rr'),s=rr?sec(rr,ak.getAttribute('data-id'),ak.getAttribute('data-kid'))+(rr==='benzer-git'?'[data-tur="'+esc(ak.getAttribute('data-tur'))+'"]':''):ak.id?'#'+esc(ak.id):null,
      es=!s&&ak.tagName==='SUMMARY'&&!!ak.closest('.rr-eski'),k=!s&&!es&&ak.tagName==='SUMMARY'&&ak.parentNode&&/(^| )rr-son( |$)/.test(ak.parentNode.className)?ak.closest('.rr-takip'):null,tid=k&&k.getAttribute('data-takip');
    return function(){var x=tid!=null&&kartBul(tid),dt=es?$('.rr-eski',govde):x&&$('.rr-son',x);return s?$(s,govde):dt?dt.firstChild:null}}
  function cizKoru(yedek,t){var ak=d.activeElement,f=ak&&govde.contains(ak)?odakIz(ak):null;if(t)kartDegis(t);else ciz();if(f&&(!t||!ak.isConnected))odak([f()].concat(yedek||[],['#h-radar']))}
  /* rrux12 (HI-3): yalnız t'nin kartı yerinde yeniden çizilir, sırasına eklenir ya da (listede değilse) çıkarılır; liste yoksa / boşaldıysa ciz(). Odağa dokunmaz; kart içindeki açık Benzerini oluştur grubu yeni kartta açılır, öteki kartlar yerinde kalır */
  function kartDegis(t){var ls=$('.rr-liste',govde),x=t&&takipBul(t.id),k=t&&kartBul(t.id),i=durum.takipler.indexOf(x),bz=acik&&(k&&k.contains(acik.b)||acik.b.closest('.tr-sahne'))?sec('benzer',acik.b.getAttribute('data-id'),acik.b.getAttribute('data-kid')):null;
    if(!t||!ls||!durum.takipler.length){ciz();return}if(bz)benzerKapat(false);
    if(i<0){if(k)ls.removeChild(k)}else{var y=takipCiz(x),sn=durum.takipler[i+1];if(k)ls.replaceChild(y,k);else ls.insertBefore(y,sn&&kartBul(sn.id)||null)}
    sahneYenile();araGor();araUygula(false);var nb=bz&&$(bz,govde);if(nb)benzerAc(nb,true)}
  /* rrux8 (B12: OZ-4, UX-11; Ç3): kitin ck-durum kalıbı (STD §3): radar ikonu, başlık, 1 cümle, tek birincil; plan cümlesi kartta. Örnek/adım satırı yok */
  function planCumle(m){return (durum.limits||{}).sinirsiz?L('Yönetici hesabı: firma sınırı yok.','Admin account: no company limit.'):L('Planınla '+m+' firmayı takip edebilirsin.',m===1?'Your plan lets you track 1 company.':'Your plan lets you track '+m+' companies.')}
  function bosCiz(){var b=el('section','ck-kart rr-bos',null,{'aria-labelledby':'rr-bos-b'}),k=el('div','ck-durum');b.appendChild(k);
    ekle(k,ekle(el('span','ck-durum__ikon',null,{'aria-hidden':'true'}),ikon('radar')),el('h2','ck-durum__baslik',L('Henüz takip edilen firma yok','No companies tracked yet'),{id:'rr-bos-b'}));
    k.appendChild(el('p','ck-durum__metin',durum.oto.li
      ?L('Kendi firman ya da müşterin için rakipleri ekle. Blog, web sitesi ve LinkedIn şirket sayfası haftada bir otomatik taranır; Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin.',
        'Add competitors for your own company or a client. Blogs, websites and LinkedIn company pages are scanned automatically once a week; Instagram posts aren’t, so you add the ones you see.')
      :L('Kendi firman ya da müşterin için rakipleri ekle. Blog ve web sitesi haftada bir otomatik taranır; LinkedIn ve Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin.',
        'Add competitors for your own company or a client. Blogs and websites are scanned automatically once a week; LinkedIn and Instagram posts aren’t, so you add the ones you see.')));
    var m=sayi((durum.limits||{}).max,0);
    if(m>0){var e=el('button','btn btn-ana',L('Firma ekle','Add company'),{type:'button',id:'rr-ekle-bos','data-rr':'ekle','aria-controls':'rr-form-k','aria-expanded':'false'});e.insertBefore(ikon('arti'),e.firstChild);k.appendChild(ekle(el('div','ck-durum__eylem'),e));
      k.appendChild(el('p','ince rr-bos__plan',planCumle(m)))}
    else{var y=el('p','ck-yukselt');y.appendChild(el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''}));k.appendChild(ekle(el('div','ck-durum__eylem'),y))}
    return b}
  function otoR(t){return t.rakipler.filter(function(r){return r.otomatik})}
  /* rrux6 (B17: VE-6): kaynak hatası ya da otomatik okunan LinkedIn'in hatası rozete sayılır ("istek": sonraki turda yeniden denenir, hata değil). B8: hiç taranmamış takipte tek bekleme notu */
  function rHata(r){var ds=r.durum||{};return !!ds.son_hata||(ds.li_oto===true&&!!ds.li_hata&&ds.li_hata!=='istek')}
  function hicTaranmadi(t){var o=otoR(t);return !t.kapsam_disi&&o.length>0&&!o.some(function(r){return sayi(r.durum.son_tarama,0)>0})}
  function ilkNot(t){return hicTaranmadi(t)&&!taraniyor[t.id]}
  function cip(cls,txt){return el('span','rozet '+cls,txt)}
  /* rrux4 (B4): tarama sürerken rozet "Taranıyor (2/6)" (taraniyor[id] = {i: sıradaki rakip, n: taranacak}); canlı bölge değil */
  function durumCip(t){var o=otoR(t),p=taraniyor[t.id];if(p)return cip('rozet-bilgi',p.n>1?L('Taranıyor ('+p.i+'/'+p.n+')','Scanning ('+p.i+'/'+p.n+')'):L('Taranıyor','Scanning'));
    if(t.kapsam_disi)return null;if(!o.length)return cip('rozet-notr',L('Elle takip','Manual tracking'));
    var tarandi=o.filter(function(r){return sayi(r.durum.son_tarama,0)>0}),hz=o.filter(rHata),tm=hz.filter(function(r){var ds=r.durum||{};return (!!ds.son_hata||!(r.web||r.feed))&&(ds.li_oto!==true||!!ds.li_hata)}); /* rrux6 (inceleme 1): tm = rakibin bütün kaynakları (web/RSS + otomatik LinkedIn) okunamadı; biri okunduysa "Kısmen okundu" */
    if(!tarandi.length)return cip('rozet-notr',L('İlk tarama bekliyor','Waiting for first scan'));
    if(tm.length>=o.length)return cip('rozet-hata',L('Tamamlanamadı',"Couldn't complete"));
    if(hz.length)return cip('rozet-uyari',L('Kısmen okundu','Partly read'));
    return cip('rozet-ok',L('Tarandı','Scanned'))}
  /* rrux13 (OZ-11.2): kart başı tek satır "n rakip · Son tarama {gün}" (adlar rakip bloklarında); Sonraki tarama yalnız devre dışı Şimdi tara'nın notunda (taraNeden; aria-describedby).
     rrux6 (B8): hiç taranmamışta bekleme kart notunda (yalnız tarama sürerken burada); geçmişte kalan sonraki (kuyruk gecikti) tarih yazmaz */
  function zamanMetin(t){var o=otoR(t),n=t.rakipler.length,p=[L(n+' rakip',n===1?'1 competitor':n+' competitors')],son=0;
    if(t.kapsam_disi)return p.concat(' · '+L('Planının kapsamı dışında; taranmaz.',"Outside your plan; not scanned."));if(!o.length)return p.concat(' · '+L('Yalnız elle takip; otomatik tarama yok.','Manual tracking only; no automatic scan.'));
    o.forEach(function(r){var x=sayi(r.durum.son_tarama,0);if(x>son)son=x});if(son)p.push(' · '+L('Son tarama ','Last scan '),{z:son});else if(!ilkNot(t))p.push(' · '+L('Henüz taranmadı','Not scanned yet'));return p}
  /* Şimdi tara: uygun rakipler (otomatik, bekleme süresi dolmuş); değilse aria-disabled + açıklama */
  function taraUygun(t){var n=Date.now();return otoR(t).filter(function(r){return !(sayi(r.durum.tara_ne_zaman,0)>n)})}
  function taraNeden(t){if(t.kapsam_disi)return L('Plan dışı; bu firma taranmaz.','Outside your plan; this company is not scanned.');
    var o=otoR(t);if(!o.length)return L('Otomatik kaynak yok; gönderileri elle ekle.','No automatic source; add posts yourself.');
    if(taraUygun(t).length)return '';var en=0;o.forEach(function(r){var z=sayi(r.durum.tara_ne_zaman,0);if(z>0&&(!en||z<en))en=z});
    var s=0;otoR(t).forEach(function(r){var n=sayi(r.durum.sonraki,0);if(n>0&&(!s||n<s))s=n}); /* rrux13 (OZ-11.2): sonraki tarama yalnız bu notta (geçmişte kalan sonraki tarih yazmaz) */
    return en?[L('Yeniden tarama: ','Can scan again: '),{z:en,saat:true}].concat(s?[' · '+L('Sonraki tarama ','Next scan '),s>Date.now()?{z:s,saat:true}:L('sırada','queued')]:[]):M.calisiyor}
  function ikonB(rr,id,etiket,ik){var b=el('button','btn btn-cizgi btn-kucuk rr-ikon-btn',null,{type:'button','data-rr':rr,'data-id':str(id),'aria-label':etiket});b.appendChild(ikon(ik));return b}
  function takipCiz(t){var bid=baslikId(t),id=str(t.id),ad=kes(t.firma,80),s=el('section','ck-kart rr-takip'+(t.kapsam_disi?' rr-takip--disi':''),null,{'aria-labelledby':bid,'data-takip':id});
    var bas=el('div','rr-takip__bas'),sol=el('div','rr-takip__sol');
    sol.appendChild(el('h2','rr-takip__ad',ad,{id:bid,tabindex:'-1'}));
    var n=t.rakipler.length;sol.appendChild(parcaEkle(el('p','rr-takip__meta'),zamanMetin(t)));
    var cl=el('p','rr-cipler'),dc=durumCip(t);if(dc)cl.appendChild(dc);
    if(t.kapsam_disi)cl.appendChild(cip('rozet-uyari',L('Plan dışı','Outside plan')));
    var y7=sayi(t.yeni7,0);if(y7>0)cl.appendChild(cip('rozet-bilgi',L('Yeni: ','New: ')+y7));
    if(cl.firstChild)sol.appendChild(cl);
    /* rrux4 (YENİ-1): tarama sürerken yeniden çizimde düğme meşgul kalır (mesgul ile aynı: etiket korunur, ad "Taranıyor…") */
    var ey=el('div','rr-takip__eylem'),tz=!!taraniyor[t.id],neden=tz?'':taraNeden(t),notId='rr-t-'+idK(t.id)+'-tara',ilk=!neden&&ilkNot(t);
    var tb=el('button','btn btn-cizgi btn-kucuk',L('Şimdi tara','Scan now'),{type:'button','data-rr':'tara','data-id':id,'aria-label':L('Şimdi tara: ','Scan now: ')+ad});
    if(tz)taraMesgul(tb,ad);else if(neden){tb.setAttribute('aria-disabled','true');tb.setAttribute('aria-describedby',notId)}else if(ilk)tb.setAttribute('aria-describedby',notId);
    /* rrux5 (inceleme 1): id’ler Esc zincirinin tetiği yeniden çizimde bulabilsin diye (ckOdak.aciklik tetiği id ile arar) */
    var dzB=ikonB('duzenle',id,L(ad+' takibini düzenle','Edit tracking for '+ad),'duzenle'),tsB=ikonB('takip-sil',id,L(ad+' takibini sil','Delete tracking for '+ad),'sil');
    dzB.id='rr-t-'+idK(id)+'-duzenle';tsB.id='rr-t-'+idK(id)+'-sil';ekle(ey,tb,dzB,tsB);
    ekle(bas,sol,ey);s.appendChild(bas);
    /* rrux5: tarama sonucu eylem şeridinin altında (aynı bölge öğesi taşınır). Hata bir kez duyurulur: taşınırken alert → status
       (role=alert öğe yeniden takılınca ekran okuyucu yeniden okurdu; inceleme 3) */
    var so=sonuclar[id];if(so&&so.v){if(so.el.getAttribute('role')==='alert')so.el.setAttribute('role','status');s.appendChild(so.el)}
    if(neden)s.appendChild(parcaEkle(el('p','ince rr-not',null,{id:notId}),neden));
    else if(ilk)s.appendChild(el('p','ince rr-not',L('İlk tarama sırada. Beklemek istemezsen “Şimdi tara”.','The first scan is queued. If you’d rather not wait, use “Scan now”.'),{id:notId}));
    if(t.kapsam_disi){var yk=el('p','ck-yukselt');yk.appendChild(el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''}));s.appendChild(yk)}
    if(str(silSor)===id){var sq=el('div','ck-uyari ck-uyari--hata rr-sil-sor',null,{role:'group','aria-labelledby':'rr-t-'+idK(id)+'-sor'}); /* rrux11 (UX-3): kitin hata uyarısı kalıbı */
      ekle(sq,ekle(el('div','ck-uyari__govde'),el('p','ck-uyari__baslik',L('Bu firmanın takibi silinsin mi?','Delete tracking for this company?'),{id:'rr-t-'+idK(id)+'-sor'}),
        el('p','ck-uyari__metin',L('Rakipleri ve eklediğin gönderiler de silinir.','Its competitors and the posts you added are deleted too.'))),ekle(el('div','ck-uyari__eylem'),
        el('button','btn btn-tehlike btn-kucuk',L('Evet, sil','Yes, delete'),{type:'button','data-rr':'sil-evet','data-id':id}),
        el('button','btn btn-cizgi btn-kucuk',L('Vazgeç','Cancel'),{type:'button','data-rr':'sil-vazgec','data-id':id})));s.appendChild(sq)}
    /* rrux12 (HI-3): yalnız yeni ya da hata varsa açık gelir (kullanıcının seçimi acikMap içinde); kapalıysa rakipler ilk açılışta çizilir */
    var ac=acikMap[id]!==undefined?acikMap[id]:t.rakipler.some(rHata),dt=el('details','rr-son'),sm=el('summary');
    ekle(sm,ikon('ok'),el('span',null,L('Rakipler ('+n+')','Competitors ('+n+')'))); /* rrux6 (UX-7): tek etiket; aç/kapa ikonla */
    dt.appendChild(sm);dt.addEventListener('toggle',function(){acikMap[id]=dt.open});
    s.appendChild(tembel(dt,ac,function(){var rl=el('div','rr-rakip-liste');t.rakipler.forEach(function(r){rl.appendChild(rakipCiz(t,r))});dt.appendChild(rl)}));
    return s;
  }
  /* rrux13 (OZ-11.3, UX-1(b)): yeni içerik varken rakip başlığı ve kaynak satırı tek ikincil satır (bas), içerik önce; kanal durumu ve Gönderi ekle sonda.
     UX-4 (§2.6): kaynak rozeti yalnız durum ("Kaynak bulunamadı", ≤ 3 sözcük), neden rozetin ardında düz metin */
  function rakipCiz(t,r){var ds=r.durum||{},ad=kes(r.ad,80),ilk=hicTaranmadi(t),l=ogeler(r),yn=l.some(function(o){return o.yeni}),w=el('div','rr-rakip'+(yn?' rr-rakip--yeni':''),null,{'data-rakip':str(r.id),role:'group','aria-labelledby':rBaslikId(r)});
    var bas=el('div','rr-rakip__bas');bas.appendChild(el('h3','rr-rakip__ad',ad,{id:rBaslikId(r),tabindex:'-1'}));
    var su=guvenli(r.web);if(su)bas.appendChild(adSiteAyni(r.ad,r.web)?dis('rr-site',L('Siteye git','Open site'),su,{'aria-label':L('Siteye git: ','Open site: ')+ad}):dis('rr-site',siteKisa(r.web),su));
    if(!r.otomatik)bas.appendChild(cip('rozet-notr',L('Elle takip','Manual tracking')));
    w.appendChild(bas);
    if(r.otomatik&&(r.web||r.feed)){var k=el('p','rr-kaynak');
      if(t.kapsam_disi)k.textContent=L('Taranmaz (plan dışı).','Not scanned (outside plan).');
      else if(ds.son_hata)ekle(k,el('span','rozet rozet-hata',L('Kaynak bulunamadı','Source not found')),parcaEkle(el('span'),[kaynakHata(ds.son_hata)].concat(ds.son_tarama>0?[' · '+L('Son tarama ','Last scan '),{z:ds.son_tarama}]:[])));
      else if(ds.kaynak)k.appendChild(parcaEkle(el('span'),[L('Kaynak: ','Source: ')+(KAYNAK_AD[ds.kaynak]||ds.kaynak)].concat(ds.son_tarama>0?[' · '+L('Son tarama ','Last scan '),{z:ds.son_tarama}]:[]))); /* tek esnek öğe: .rr-kaynak flex, <time> ayrı öğe olup boşluk almasın */
      else if(!ilk)k.textContent=L('İlk tarama bir saat içinde','First scan within an hour'); /* rrux6 (B8): hiç taranmamış takipte kart notu yeter */
      if(k.textContent)(yn?bas:w).appendChild(k)}
    if(!l.length)w.appendChild(el('p','ince rr-bos-ic',L('Henüz içerik yok.','No content yet.')));w.appendChild(sosyalCiz(r,ad,ilk));return w;
  }
  /* RR1+RR2: rakibin sosyal bağlantısı (ya da sitesinde bulunan LinkedIn sayfası) varsa sakin bir kutu: kanal başına bir satır
     (sosyalSatirlar) + görünür (birincil olmayan) "Gönderi ekle". Elle eklenecek kanal yoksa (LinkedIn otomatik okunuyor, IG yok)
     düğme küçük yedek olarak kalır; bağlantı hiç yoksa kutu yok, yalnız küçük düğme */
  var LI_NEDEN={engel:L('LinkedIn erişimi kısıtladı','LinkedIn limited access'),oran:L('LinkedIn erişimi kısıtladı','LinkedIn limited access'),
    authwall:L('LinkedIn giriş istedi','LinkedIn asked for a sign-in'),bos:L('sayfada herkese açık gönderi yok','no public posts on the page'),
    zaman:L('LinkedIn yanıt vermedi','LinkedIn didn’t respond'),baglanti:L('LinkedIn yanıt vermedi','LinkedIn didn’t respond'),
    yonlendirme:L('LinkedIn sayfayı başka bir adrese yönlendirdi','LinkedIn redirected the page elsewhere'),
    istek:L('tarama sınırı doldu, bir sonraki turda yeniden denenir','scan limit reached; it retries next round'),
    tur:L('sayfa okunamadı','the page couldn’t be read'),okuma:L('sayfa okunamadı','the page couldn’t be read'),
    url:L('adres bir şirket sayfası değil','the address isn’t a company page')};
  /* rrux6 (B17: HI-9, VE-7): http_NNN — 429 ve 999 erişim kısıtı, 404 adres, öteki kodlar kodlu; bilinmeyen kod metne sızmaz */
  function liNeden(k){k=str(k);if(Object.prototype.hasOwnProperty.call(LI_NEDEN,k))return LI_NEDEN[k];var h=/^http_(\d{3})$/.exec(k);if(!h)return '';
    return h[1]==='429'||h[1]==='999'?LI_NEDEN.engel:h[1]==='404'?L('sayfa bulunamadı; adresi kontrol et','page not found; check the address'):L('LinkedIn '+h[1]+' hatası döndü','LinkedIn returned error '+h[1])}
  /* satır: dize ya da parça dizisi (tarih <time> olur; parcaEkle). ilk: takip hiç taranmadı → LinkedIn ilk tarama satırı yok (kart notu yeter) */
  function sosyalSatirlar(r,ilk){var ds=r.durum||{},l=[],bul=!liAdres(r.li)&&!!liAdres(ds.li_bul),
      bulM=bul?L(' (sayfa rakibin sitesinden bulundu)',' (page found on the competitor’s site)'):'';
    if(liEtkin(r)){
      if(liOtoOk(r)){if(ds.li_son>0)l.push([L('LinkedIn: son tarama ','LinkedIn: last scan '),{z:ds.li_son},bulM+'.']);
        else if(!ilk)l.push(ds.sonraki>Date.now()?[L('LinkedIn: ilk tarama ','First LinkedIn scan around '),{z:ds.sonraki,saat:true},L(' civarında','')+bulM+'.']:L('LinkedIn: ilk tarama bir saat içinde','First LinkedIn scan within an hour')+bulM+'.')}
      else if(ds.li_oto){var ne=liNeden(ds.li_hata);l.push(L('LinkedIn gönderileri otomatik okunamadı','LinkedIn posts couldn’t be read automatically')+(ne?' ('+ne+')':'')+L(' — gördüğün gönderiyi elle ekle.',' — add the ones you see.'))}
      else if(durum.oto.li)l.push(L('LinkedIn: yalnız şirket sayfaları (linkedin.com/company/…) otomatik okunur — bu hesabın gönderilerini elle ekle.','LinkedIn: only company pages (linkedin.com/company/…) are read automatically — add this account’s posts yourself.'));
      else l.push(L('LinkedIn gönderileri otomatik taranmaz — gördüğün gönderiyi ekle.','LinkedIn posts aren’t scanned automatically — add the ones you see.'))}
    if(igAdres(r.ig))l.push(L('Instagram gönderileri otomatik okunamıyor — gördüğün gönderiyi ekle.','Instagram posts can’t be read automatically — add the ones you see.'));
    return l}
  function sosyalCiz(r,ad,ilk){var ig=igAdres(r.ig),li=liEtkin(r),ks=sosyalKanallar(r),elle=elleKanallar(r).length>0,kb=el('button',elle?'btn btn-cizgi':'btn btn-cizgi btn-kucuk',L('Gönderi ekle','Add post'),{type:'button','data-rr':'kayit-ekle','data-id':str(r.id),'aria-label':L('Gönderi ekle: ','Add post: ')+ad});
    var ey=el('div','rr-eylem rr-rakip__eylem'),bg=el('p','rr-eylem rr-kanal-bag'),st=ks.length?sosyalSatirlar(r,ilk):[];ey.appendChild(kb);
    if(ig)bg.appendChild(dis('rr-bag',L('Instagram’a git','Open Instagram'),ig,{'aria-label':L('Instagram’a git: ','Open Instagram: ')+ad}));
    if(li)bg.appendChild(dis('rr-bag',L('LinkedIn’e git','Open LinkedIn'),li,{'aria-label':L('LinkedIn’e git: ','Open LinkedIn: ')+ad}));
    if(!st.length){while(bg.firstChild)ey.appendChild(bg.firstChild);return ey}
    var nid='rr-r-'+idK(r.id)+'-sosyal',rid=str(r.id),k=el('div','rr-sosyal'),mt=el('div','rr-sosyal__metin',null,{id:nid}),dt=el('details','rr-kanal-durum');
    kb.insertBefore(ikon('arti'),kb.firstChild);kb.setAttribute('aria-describedby',nid);
    st.forEach(function(x){mt.appendChild(parcaEkle(el('p'),x))});ekle(dt,el('summary',null,L('Kanal durumu','Channel status')),mt,bg.firstChild&&bg); /* rrux13 (OZ-11.3): açıklama ve kanal bağlantıları "Kanal durumu"nda (kapalı gelir; kullanıcının seçimi kanalMap içinde, kart yeniden çizilince korunur) */
    dt.open=kanalMap[rid]===true;dt.addEventListener('toggle',function(){kanalMap[rid]=dt.open});return ekle(k,dt,ey)} /* özet solda yerinde kalır; açılınca Gönderi ekle içeriğin altına iner */
  function ogeler(r){var n=Date.now(),l=[];
    dz(r.icerik).slice(0,50).forEach(function(x){if(x&&x.id!=null)l.push({tip:'icerik',x:x,kanal:x.kanal==='linkedin'?'linkedin':'blog',tarih:str(x.tarih),ms:sayi(x.ilk_gorulme,0),yeni:x.yeni===true})});
    dz(r.kayitlar).slice(0,50).forEach(function(x){if(x&&x.id!=null)l.push({tip:'kayit',x:x,kanal:x.kanal==='linkedin'?'linkedin':'instagram',tarih:str(x.tarih),ms:sayi(x.created_at,0),yeni:typeof x.yeni==='boolean'?x.yeni:sayi(x.created_at,0)>=n-YEDI})}); /* rrux6 (VE-8): kayıtta sunucunun "yeni"si (rrux2: yayın tarihi son 7 gün); alan yoksa eklenme anı */
    l.sort(function(p,q){if(p.yeni!==q.yeni)return p.yeni?-1:1;if(p.tarih!==q.tarih){if(!p.tarih)return 1;if(!q.tarih)return -1;return p.tarih<q.tarih?1:-1}return q.ms-p.ms});
    return l}
  var SAHNE_ILK={blog:L('Benzer blog yazısı oluştur','Create a similar blog post'),linkedin:L('Benzer LinkedIn gönderisi oluştur','Create a similar LinkedIn post'),ig:L('Benzer Instagram açıklaması oluştur','Create a similar Instagram caption')};
  function satirAd(r,o){if(o.tip==='icerik'&&o.kanal==='blog')return kes(o.x.baslik,120)||KANAL_AD.blog;return kes(r.ad,80)+' · '+KANAL_AD[o.kanal]+(o.tarih?' · '+tarihYaz(o.tarih):'')}
  /* rrux13 (UX-2; Ç6; §2.6): satır ailesi .rows > .rw. Başlık ya da metin özeti satırın kendisi ve dış bağlantı (sonda ↗); meta "Kanal · Yeni · gün".
     LinkedIn/Instagram metni 2 satırda kesilir; "Devamı" açılır alan (açılınca tam metin aynı yerde, devamMap'te kalır). Sağda tek Benzerini oluştur; Beğen ve Sil "Diğer"de.
     Başlık kimliğinde tip var (radar_blog ve radar_kayit ayrı sayaçlı; aynı rakipte aynı sayı Devamı'nın aria-controls'ünü şaşırtmasın) */
  function satirCiz(r,o,buyuk){var x=o.x,li=el('li','rw rr-satir'+(o.yeni?' rr-satir--yeni':''),null,{'data-kanal':o.kanal}),id=str(r.id),kid=str(x.id),ad=satirAd(r,o),bl=el('div','rw-b');
    var blog=o.tip==='icerik'&&o.kanal==='blog',mt=blog?kes(x.baslik,220)||siteKisa(x.link):str(o.tip==='kayit'?x.metin:x.baslik)||L('Gönderiyi aç','Open post'),lk=guvenli(x.link),dk=idK(id)+'-'+o.tip+'-'+idK(kid),tid='rr-r-'+idK(id)+'-k-'+o.tip+'-'+idK(kid)+'-t';
    var bt=el(lk?'a':'p','rw-t rr-baslik',null,{id:tid}),bm=el('span','rr-baslik__metin'),sn=buyuk?320:100,uz=!blog&&mt.length>sn,kisa=uz?mt.slice(0,sn).replace(/\s+\S*$/,'')+'…':mt; /* RR2: otomatik LinkedIn gönderisinde metin = baslik */
    ekle(bl,ekle(bt,bm,lk&&ikon('dis')));if(lk){bt.href=lk;bt.rel='noopener noreferrer nofollow';if(!blog&&!str(o.tip==='kayit'?x.metin:x.baslik))bt.setAttribute('aria-label',L('Gönderiyi aç: ','Open post: ')+ad)} /* metinsiz gönderide bağlantı adı rakip · kanal · gün */
    var m=el('p','rw-m rr-satir__meta',kes(r.ad,80)+' · '+KANAL_AD[o.kanal]),tz=tarihEl(o.tarih,'rr-tarih');if(o.yeni)ekle(m,d.createTextNode(' · '),el('span','rr-yeni',L('Yeni','New')));if(tz)ekle(m,d.createTextNode(' · '),tz);
    if(o.tip==='kayit'){var bg=ekle(el('span','rr-begeni'),d.createTextNode(' · '),ikon('kalp'),d.createTextNode(L('Beğenildi','Liked')));bg.hidden=x.begeni!==true;m.appendChild(bg)}bl.appendChild(m);
    function devam(ac){bm.textContent=ac?mt:kisa;bt.className='rw-t rr-baslik'+(blog?'':' rr-baslik--metin'+(uz&&!ac?' rr-baslik--kes':''));if(db)db.setAttribute('aria-expanded',ac?'true':'false')}
    var db=uz?ekle(el('button','btn btn-metin btn-kucuk rr-devam',L('Devamı','Show more'),{type:'button','data-rr':'devam','data-id':id,'data-kid':kid+'-'+o.tip,'aria-controls':tid}),ikon('ok')):null; /* ok ikonu açıkken döner (aria-expanded; metin aynı) */devam(!!devamMap[dk]);
    if(db){bl.appendChild(db);db.addEventListener('click',function(){devamMap[dk]=db.getAttribute('aria-expanded')!=='true';devam(devamMap[dk])})}
    var ey=el('div','rw-a rr-eylem'),bz=el('button','btn btn-cizgi btn-kucuk',L('Benzerini oluştur','Create something similar'),{type:'button','data-rr':'benzer','data-id':id,'data-kid':kid,'data-tip':o.tip,'aria-expanded':'false','aria-label':L('Benzerini oluştur: ','Create something similar: ')+ad});
    /* rrux10 (VE-12): metinsiz elle kayıtta köprü boş konu taşırdı; düğme açıklamalı devre dışı (kayıt düzenleme ucu yok) */
    var bos=o.tip==='kayit'&&!str(x.metin).trim(),bnId='rr-r-'+idK(id)+'-k-'+idK(kid)+'-bnot';if(bos){bz.setAttribute('aria-disabled','true');bz.removeAttribute('aria-expanded');bz.setAttribute('aria-describedby',bnId)}
    if(buyuk&&!bos){ey.className='rr-eylem tr-one__e';ey.setAttribute('role','group');ey.setAttribute('aria-label',L('Benzerini oluştur: ','Create something similar: ')+ad);
      benzerSira(o.kanal).forEach(function(y,i){ey.appendChild(el('button','btn '+(i?'btn-cizgi':'btn-ana'),i?L(y[1],y[2]):SAHNE_ILK[y[0]],{type:'button','data-rr':'benzer-git','data-tur':y[0],'data-id':id,'data-kid':kid,'data-tip':o.tip}))});
      if(o.tip==='kayit')ey.appendChild(digerCiz(id,kid,ad,x));ekle(li,bl,ey,el('p','ince tr-one__n',L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')));return li}
    ekle(li,bl,ekle(ey,bz,o.tip==='kayit'&&digerCiz(id,kid,ad,x)));if(bos)li.appendChild(el('p','ince rr-not',L('Benzerini oluşturmak için gönderi metnini ekle.','Add the post text to create something similar.'),{id:bnId}));return li;
  }
  /* rrux13: kitin açılır menüsü (ck-acilir + data-ck-acilir-liste: klavyeyle açılınca odak ilk öğede, oklar gezer, Esc kapatır ve odağı "Diğer"e verir; bağlama tembel içinde ck.baslat) */
  function digerCiz(id,kid,ad,x){var pid='rr-r-'+idK(id)+'-k-'+idK(kid)+'-diger',p=el('div','ck-acilir__panel',null,{id:pid}),bg=el('button','ck-acilir__oge rr-begen',null,{type:'button','data-rr':'begen','data-id':id,'data-kid':kid});p.hidden=true;begeniYaz(bg,x.begeni===true,ad);
    ekle(p,ekle(el('ul','ck-acilir__liste'),ekle(el('li'),bg),ekle(el('li'),ekle(el('button','ck-acilir__oge ck-acilir__oge--tehlike',null,{type:'button','data-rr':'kayit-sil','data-id':id,'data-kid':kid,'aria-label':L('Sil: ','Delete: ')+ad}),ikon('sil'),d.createTextNode(L('Sil','Delete'))))));
    return ekle(el('div','ck-acilir rr-diger'),el('button','btn btn-cizgi btn-kucuk',L('Diğer','More'),{type:'button','data-rr':'diger','data-id':id,'data-kid':kid,'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false','aria-label':L('Diğer işlemler: ','More actions: ')+ad}),p)}
  function begeniYaz(b,on,ad){var t=on?L('Beğenildi','Liked'):L('Beğen','Like'),sr=b.closest&&b.closest('.rr-satir'),g=sr&&$('.rr-begeni',sr);b.textContent='';ekle(b,ikon('kalp'),d.createTextNode(t));b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',t+': '+ad);if(g)g.hidden=!on}
  /* ---- Arama (4+ firma; rrux13): firma ya da rakip adında geçen; satırlar gizlenir, yeniden çizilmez ---- */
  function araUygula(duyurulsun){var q=kucuk(sorgu).trim(),kalan=0,kartlar=$$('.rr-takip',govde);
    kartlar.forEach(function(k){var t=takipBul(k.getAttribute('data-takip')),on=!q||!!t&&(kucuk(t.firma).indexOf(q)>=0||t.rakipler.some(function(r){return kucuk(r.ad).indexOf(q)>=0}));k.hidden=!on;if(on)kalan++});
    var m=q&&!kalan?L('Aramana uyan firma yok.','No company matches your search.'):q?L(kalan+' firma gösteriliyor.',kalan+(kalan===1?' company shown.':' companies shown.')):'';
    if(araS.textContent!==m)araS.textContent=m;if(duyurulsun===false)return}
  araI.addEventListener('input',function(){sorgu=str(araI.value);araUygula(true)});
  /* ---- Yükleme ---- */
  function yukle(){govde.setAttribute('aria-busy','true');if(!govde.firstChild)iskeletCiz();
    return silGonder().then(function(){
      if(ORNEK){if(!durum.limits){var o=window.smcRadarOrnek?window.smcRadarOrnek():{takipler:[]};durum.limits=o.limits;durum.oto=otoAl(o);durum.takipler=listeAl(o)}return {_s:200,ok:true,ornek:true}}
      return a.istek('/app/radar','GET');
    }).then(function(j){govde.removeAttribute('aria-busy');
      if(j._s===200&&j.ok!==false){listeUygula(j);return true}
      yukHata(j);return false;
    });
  }
  function listeUygula(j){if(!j.ornek){durum.limits=limAl(j)||{};durum.oto=otoAl(j);durum.takipler=listeAl(j).filter(suz)}
    if(silSor!=null&&!takipBul(silSor))silSorKayit(null);ipucuYaz();ustGuncelle();cizKoru();if(!durum.takipler.length&&formK.hidden&&!dolu()&&!bekleyen)formAc(null,null,true)} /* boşta form açık gelir: bir adım eksik */
  /* rrux4 (inceleme): Şimdi tara ağ hatasından sonra liste sessizce yenilenir; yalnız 200 uygulanır. Başarısızsa liste olduğu gibi
     kalır (yukle → yukHata gövdeyi silerdi). Bekleyen silme burada gönderilmez (suz silineni yine süzer; Geri al bildirimde kalır) */
  function sessizYukle(){if(ORNEK)return Promise.resolve(false);
    return a.istek('/app/radar','GET').then(function(j){if(!j||j._s!==200||j.ok===false)return false;listeUygula(j);return true},function(){return false})}
  /* Liste alınamadı: eldeki liste, sayaç ve süzgeç temizlenir (bayat özet kalmaz), sahnenin ortasında tek kart. Oturum/izin yanıtları ortak yolda (genelHata) */
  function yukHata(j){var h=hataCoz(j),st=j._s,kilit=h.m===M.deneme||!!h.plan,eski=$('#rr-tekrar',govde),yine=!!eski&&eski.getAttribute('aria-busy')==='true',od=yine&&(d.activeElement===eski||d.activeElement===d.body);
    benzerKapat(false);durum.takipler=[];durum.limits=null;secFirma='';eskiMap={};sonuclar={};sorgu='';araI.value='';formKapat(false);govde.textContent='';ust.hidden=true;sinir.hidden=true;araK.hidden=true;kok.className='tr-tek';
    if(h.genel&&st&&st!==429){a.genelHata(j);return}
    var m=!st?L('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.'):st===429?L('Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.','Too many attempts. Try again in a few minutes.'):h.m===M.genel||h.m===M.yok?L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.'):h.m,
      kod=!st?'network':st===429?429:h.m===M.genel||h.m===M.yok?(h.kod!=null?h.kod:st):null,k=el('section','sheet ck-durum tr-hata'+(kilit?'':' ck-durum--hata'),null,{role:'alert','aria-labelledby':'rr-hata-b'}),ey=el('div','ck-durum__eylem');
    ekle(k,ekle(el('span','ck-durum__ikon',null,{'aria-hidden':'true'}),ikon(kilit?'kilit':'uyari')),el('h2','ck-durum__baslik',kilit?L('Rakip Radarı şu an kapalı','Competitor Radar is locked right now'):M.listeYok,{id:'rr-hata-b'}),el('p','ck-durum__metin',m),ey,kod!=null&&el('p','ck-durum__kod',L('Kod: ','Code: ')+kod));govde.appendChild(k);
    if(kilit){ey.appendChild(ekle(el('p','ck-yukselt'),el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:PLANLAR,'data-ck-yukselt':''})));return}
    var b=el('button','btn btn-ana',L('Yeniden dene','Try again'),{type:'button',id:'rr-tekrar'});ey.appendChild(b);b.addEventListener('click',function(){if(b.getAttribute('aria-busy')==='true')return;b.setAttribute('aria-busy','true');b.textContent=L('Deneniyor…','Retrying…');yukle()});if(od)b.focus()}
  /* ---- Silme: takip (satır içi onaydan sonra) ve gönderi; iyimser + zamanlayıcısız Geri al ---- */
  /* rrux1 (VE-2): silinen (bekleyen, yoldaki ya da silinmiş) öğe anahtarı; Geri al ve başarısız silme anahtarı kaldırır.
     suz: sunucu yanıtı (liste, düzenleme, tarama) silineni geri getirmesin; takip silinmişse false (listeye konmaz) */
  function silAnahtar(p){return (p.tur==='takip'?'t':'k')+str(p.x.id)}
  function suz(t){if(!t||silinen['t'+str(t.id)])return false;t.rakipler.forEach(rSuz);return true}
  function rSuz(r){if(r&&r.kayitlar.some(function(x){return silinen['k'+str(x.id)]}))r.kayitlar=r.kayitlar.filter(function(x){return !silinen['k'+str(x.id)]});return r}
  /* Geri al aynı öğeyi iki kez eklemez (silme yoldayken gelen yanıt onu zaten getirmiş olabilir) */
  function geriKoy(p){delete silinen[silAnahtar(p)];
    if(p.tur==='takip'){if(takipBul(p.x.id))return;durum.takipler.splice(Math.min(p.i,durum.takipler.length),0,p.x);var l=durum.limits;if(l)l.used=sayi(l.used,0)+1}
    else{var r=rakipBul(p.rid);if(r&&!kayitBul(r,p.x.id)){r.kayitlar.splice(Math.min(p.i,r.kayitlar.length),0,p.x)}}}
  function silSecici(p){return p.tur==='takip'?sec('takip-sil',p.x.id):sec('diger',p.rid,p.x.id)} /* rrux13: gönderinin Sil düğmesi Diğer menüsünde; odak menünün tetiğine */
  /* rrux5 (B5: HI-2, UX-19, YENİ-2): "Silindi." + "Geri al" kitin eylemli toast’u — kendiliğinden kapanmaz (WCAG 2.2.1), sabit konumda
     (390'da da görünür), sonraki bildirim onu ezmez (İçerik geçmişi igux5 kalıbı). Silme isteği toast kapanınca gider (Kapat, Esc zinciri,
     kitin kalıcı toast sınırı); ayrıca yeni silmede, yazmadan önce (onceSil) ve sayfadan çıkışta (rrux1). Silme yoldayken Geri al etkisiz
     (aria-disabled; tık toast’u kapatmaz); silme sunucuya ulaşınca toast kalkar (artık geri alınamaz). Odak toast’tayken kapanırsa silinen
     yerdeki öğeye döner (canlı okunur: liste arada yeniden çizilse de kopuk öğeye gitmez). Kit yoksa silme hemen gider */
  function ilkOge(l){for(var i=0;i<l.length;i++){var x=typeof l[i]==='string'?$(l[i]):l[i];if(x&&x.isConnected&&!x.closest('[hidden]'))return x}return null}
  function silToast(p,yer){var C=window.ck,MO=window.MutationObserver,g={p:p,api:null,mo:null,bitti:false};
    if(silT)silToastBitir(silT,true);
    if(!C||typeof C.toast!=='function'||typeof MO!=='function'){silGonder();a.bildir(L('Silindi.','Deleted.'),'ok');return}
    g.api=C.toast({metin:L('Silindi.','Deleted.'),tur:'basari',eylem:L('Geri al','Undo'),get odakGeri(){return ilkOge(yer())||undefined},eylemFn:function(){geriAl(g)}})||null;
    var te=g.api&&g.api.el;if(!te){silGonder();return}p.g=g;silT=g;
    te.addEventListener('click',function(e){var x=e.target.closest&&e.target.closest('.ck-toast__eylem');if(x&&x.getAttribute('aria-disabled')==='true'){e.preventDefault();e.stopPropagation()}},true);
    g.mo=new MO(function(){if(!g.bitti&&(!te.isConnected||te.hasAttribute('data-cikis'))){silToastBitir(g);if(bekleyen===p)silGonder()}});
    g.mo.observe(te,{attributes:true,attributeFilter:['data-cikis']});if(te.parentNode)g.mo.observe(te.parentNode,{childList:true})}
  function silToastBitir(g,kapat){var ilk=!g.bitti;g.bitti=true;if(g.mo){g.mo.disconnect();g.mo=null}if(silT===g)silT=null;if(kapat&&ilk&&g.api&&typeof g.api.kapat==='function')g.api.kapat()}
  /* Geri al: odak geri konan öğenin Sil düğmesine (gönderide yoksa rakip başlığına); kit toast’u ardından kapatır (odak artık toast’ta değil) */
  function geriAl(g){var p=bekleyen;silToastBitir(g);if(!p||p!==g.p)return;bekleyen=null;geriKoy(p);ustGuncelle();kartDegis(p.tur==='takip'?p.x:rakipTakip(rakipBul(p.rid)));
    odak([$(silSecici(p),govde),p.tur==='kayit'&&$('#'+rBaslikId({id:p.rid})),'#h-radar'].filter(Boolean));toastVer(L('Geri alındı.','Restored.'),'basari')}
  function silAc(tur,id,kid,b){
    silGonder();var p,j=-1,once;
    if(tur==='takip'){var t=takipBul(id);if(!t)return;once=$$('.rr-takip',govde);j=once.indexOf(b.closest('.rr-takip'));
      var i=durum.takipler.indexOf(t);durum.takipler.splice(i,1);p={tur:'takip',x:t,i:i};silSorKayit(null);var l=durum.limits;if(l)l.used=Math.max(0,sayi(l.used,1)-1)}
    else{var r=rakipBul(id),x=kayitBul(r,kid);if(!x)return;once=$$('[data-rr="diger"]',b.closest('.rr-rakip')||govde);j=once.indexOf($('[data-rr="diger"]',b.closest('.rr-satir')||govde));
      var ki=r.kayitlar.indexOf(x);r.kayitlar.splice(ki,1);p={tur:'kayit',x:x,i:ki,rid:r.id}}
    silinen[silAnahtar(p)]=true;bekleyen=p;ustGuncelle();kartDegis(tur==='takip'?t:rakipTakip(r));
    var yer=tur==='takip'?function(){var l=$$('.rr-takip h2',govde);return [l[j]||l[j-1],ekleB,ekleU,'#rr-ekle-bos','#h-radar'].filter(Boolean)}
      :function(){var kap=$('.tr-sahne',govde)||govde,s2=$$('[data-rr="diger"]',kap);return [s2[j]||s2[j-1],$('#'+rBaslikId({id:id})),'#h-radar'].filter(Boolean)};
    odak(yer());silToast(p,yer);
  }
  /* Promise<boolean>: true = silindi ya da bekleyen yoktu; false = hata (öğe geri eklendi).
     rrux1: kalici (sayfadan çıkış, VE-3) → istek keepalive ile gider, belge kapanınca kesilmez (İçerik geçmişi silCikis kalıbı).
     Silme yoldayken toast’taki Geri al etkisiz görünür (aria-disabled). Silme bitince o silmenin toast’u kalkar (silindiyse artık
     geri alınamaz; olmadıysa öğe listeye döndü). Plan dışı takip varken liste yenilenir ve yenileme bitince çözülür (ardından yazan
     akış eski listeyle yarışmasın). Hata: hata toast’u (rrux5; Şimdi tara ve Beğen’de de görünür) + kutu verilirse açık formun ya da
     diyaloğun özeti (toast modal diyaloğun altında kalır) */
  function silGonder(kalici,kutu){var p=bekleyen;if(!p)return Promise.resolve(true);bekleyen=null;var g=p.g;
    if(g&&(kalici||ORNEK))silToastBitir(g,true);if(ORNEK)return Promise.resolve(true);
    var u=(p.tur==='takip'?'/app/radartakip/':'/app/radarkayit/')+encodeURIComponent(p.x.id)+'/delete';
    var eb=!kalici&&g&&!g.bitti&&g.api&&g.api.el?$('.ck-toast__eylem',g.api.el):null;if(eb)eb.setAttribute('aria-disabled','true');
    return (kalici?a.istek(u,'POST',{},{keepalive:true}):a.istek(u,'POST',{})).then(function(j){
      if(g)silToastBitir(g,true);
      if(j._s===200||(j._s===404&&j.yok)){var x=limAl(j);if(x){durum.limits=x;ustGuncelle()}
        if(!kalici&&p.tur==='takip'&&durum.takipler.some(function(t){return t.kapsam_disi}))return yukle().then(function(){return true});if(!kalici&&p.tur==='takip'&&!durum.takipler.length&&formK.hidden&&!dolu()&&!bekleyen){var o=d.activeElement;formAc(null,null,true);if(o&&!o.isConnected)odak([formB])}return true} /* son firma kesin silindi: form açık gelir, odak yalnız düşerse taşınır */
      geriKoy(p);ustGuncelle();cizKoru(null,p.tur==='takip'?p.x:rakipTakip(rakipBul(p.rid)));var h=hataCoz(j),kod=h.kod!=null?h.kod:j._s;
      if(h.genel)a.genelHata(j);else{toastVer(M.silinemedi,'hata');if(kutu)ozetYaz(kutu,M.silinemedi,kod)}
      return false;
    });
  }
  /* rrux1 (VE-1, YENİ-2): yazan her akış (takip kaydet, Şimdi tara, gönderi ekle, beğen) önce bekleyen silmeyi gönderir; silme
     başarısızsa yazma yapılmaz (öğe silGonder'de listeye döndü, hata bildirildi; kutu verilirse form/diyalog özetine de).
     Bekleyen yoksa false döner, akış hemen sürer. Varsa düğme meşgul olur ve silme bitince devam() akışı baştan çalıştırır
     (her şey yeniden bulunur). Meşgul duyurusu burada yapılmaz: devam()'daki mesgul aynı metni bir kez duyurur */
  function onceSil(b,devam,kutu){if(!bekleyen)return false;var bit=b?a.mesgul(b,null):null;
    silGonder(false,kutu).then(function(ok){if(bit)bit();if(ok)devam()});return true}
  window.addEventListener('pagehide',function(){if(bekleyen&&!ORNEK)try{silGonder(true)}catch(e){}});
  /* rrux5 (inceleme 1): açılan ara yüz (Benzerini oluştur menüsü, takip formu, satır içi silme onayı) ckOdak.aciklik Esc zincirine
     kaydolur (smc-hesap igux4 kalıbı). Zincir (ust-hesap.js) Esc’i pencerede yakalama aşamasında alır: kayıt olmazsa kalıcı "Silindi /
     Geri al" toast’u kapanır (silme gider), menü ya da onay açık kalırdı. Form ve onay yalnız odak içlerindeyken açık sayılır (eski
     davranış: başka yerdeki Esc yazılanı silmez). Zincir tetiği kapatmadan ÖNCE bulur, sonra odağı ona verir: tetik kapanışta yerinde
     kalmalı (onay yeniden çizilmeden kaldırılır; tetiklerin id’si yeniden çizimde bulunur). Boş durumda form kaydolmaz (kapanışta tetik
     yeniden çizilir); onu ve zincirin yakalamadığı her Esc’i kök keydown dinleyicisi kapatır. Kayıt kapanışta silinir */
  function escKaydol(tetik,panel,kapat,acikMi){var O=window.ckOdak;if(!O||typeof O.aciklik!=='function')return null;var s=O.aciklik(tetik,panel,{kapat:kapat,acikMi:acikMi});return typeof s==='function'?s:null}
  function silSorKayit(id){if(silSorEsc){silSorEsc();silSorEsc=null}silSor=id;if(id==null)return;
    silSorEsc=escKaydol($(sec('takip-sil',id),govde),'.rr-sil-sor',function(){if(silSor!=null)silSorKapat(silSor)},function(){var x=d.activeElement;return silSor!=null&&!!(x&&x.closest&&x.closest('.rr-sil-sor'))})}
  function silSorAc(id){$$('.rr-sil-sor',govde).forEach(function(q){q.parentNode.removeChild(q)});silSor=id;kartDegis(takipBul(id));silSorKayit(id);odak([$(sec('sil-vazgec',id),govde)])}
  function silSorKapat(id){silSorKayit(null);$$('.rr-sil-sor',govde).forEach(function(q){q.parentNode.removeChild(q)});odak([$(sec('takip-sil',id),govde),'#h-radar'])}
  /* ---- Şimdi tara: firmanın uygun rakipleri sırayla; sonda tek özet (rrux5: kartın içinde) ---- */
  /* rrux4: istek 25 sn bekler (sunucu bütçesi ≤ 16 sn + D1; rrux1 sec.sure). Aynı takip için ikinci zincir başlamaz (taraniyor).
     Rozet her rakipte ilerler; ekran okuyucuya yalnız başta (mesgul) ve sonda (kart içi sonuç bölgesi) duyuru gider.
     Yeni sayısı: sunucunun bulunan alanı (rrux2), yoksa tarama öncesi/sonrası içerik kimlik farkı; ilk taramada "bulundu" denir.
     Ağ hatasında (istek kesildi; sunucu taramayı bitirmiş olabilir) liste sessizce yenilenir; yenileme de başarısızsa liste yerinde
     kalır ve kart hatayla çizilir. İstemcide ya da sunucuda (erken/calisiyor/kaynak_yok) atlanan rakipler sonda anılır */
  function taraMesgul(b,ad){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');b.setAttribute('aria-label',L('Taranıyor: ','Scanning: ')+ad)}
  function kartBul(id){return $('.rr-takip[data-takip="'+esc(id)+'"]',govde)}
  function ilerlemeYaz(t){var k=kartBul(t.id),dc=k&&$('.rr-cipler',k),c=durumCip(t);if(!dc||!c)return;if(dc.firstChild)dc.replaceChild(c,dc.firstChild);else dc.appendChild(c)}
  function atlaMetin(bk,cl,ky){var c=[];
    if(bk)c.push(L(bk+' rakip bekleme süresinde olduğu için taranmadı.',bk===1?'1 competitor was skipped because it’s in the waiting period.':bk+' competitors were skipped because they’re in the waiting period.'));
    if(cl)c.push(L(cl+' rakip zaten taranıyordu.',cl===1?'1 competitor was already being scanned.':cl+' competitors were already being scanned.'));
    if(ky)c.push(L(ky+' rakibin taranacak kaynağı yok.',ky===1?'1 competitor has no source to scan.':ky+' competitors have no source to scan.'));
    return c.join(' ')}
  /* yarıda kalan tarama: ok taranan, kalan sunucuya hiç ulaşmayan ya da yanıtı gelmeyen (sunucuda atlananlar atlaMetin'de) */
  function yarimMetin(ok,kalan){var r=function(n){return n===1?' competitor':' competitors'};
    return L('Tarama yarıda kaldı: '+ok+' rakip tarandı, '+kalan+' rakip taranmadı.','Scan stopped early: '+ok+r(ok)+' scanned, '+kalan+r(kalan)+' not scanned.')}
  function sonucMetin(ok,yn,ilk){var r=ok===1?' competitor':' competitors';
    if(ilk)return yn?L('Tarama bitti: '+ok+' rakip tarandı, '+yn+' içerik bulundu.','Scan finished: '+ok+r+' scanned, '+yn+(yn===1?' item':' items')+' found.')
      :L('Tarama bitti: '+ok+' rakip tarandı. İçerik bulunamadı.','Scan finished: '+ok+r+' scanned. No content found.');
    return yn?L('Tarama bitti: '+ok+' rakip tarandı, '+yn+' yeni içerik bulundu.','Scan finished: '+ok+r+' scanned, '+yn+' new '+(yn===1?'item':'items')+' found.')
      :L('Tarama bitti: '+ok+' rakip tarandı. Bu taramada yeni içerik yok.','Scan finished: '+ok+r+' scanned. No new content in this scan.')}
  function tara(tid,b){var t=takipBul(tid);if(!t||taraniyor[t.id]||a.bosMu(b))return;var l=taraUygun(t);if(!l.length||t.kapsam_disi)return;
    if(onceSil(b,function(){var nb=$(sec('tara',tid),govde);if(nb)tara(tid,nb)}))return;
    var bit=a.mesgul(b,L('Taranıyor…','Scanning…')),p={i:1,n:l.length};taraniyor[t.id]=p;taraMesgul(b,kes(t.firma,80));ilerlemeYaz(t);sonucBekle(t);
    /* liOk/liHz: bu taramada LinkedIn'i okunan / okunamayan rakip (sunucunun li_son'u taramadan önceki değeriyle kıyaslanır; istemci saati karışmaz) */
    var ok=0,hz=0,liOk=0,liHz=0,yeniN=0,ilk=true,bk=otoR(t).length-l.length,cl=0,ky=0,sa=0,sonuc={},dur=null,erken=null,yok=false,ag=false,hzId=null,liH={};
    function bir(r){var oLi=sayi(r.durum&&r.durum.li_son,0),oSon=sayi(r.durum&&r.durum.son_tarama,0),oId={};dz(r.icerik).forEach(function(x){if(x&&x.id!=null)oId[str(x.id)]=1});
      return cagri('/app/radar/'+encodeURIComponent(r.id)+'/run',null,function(){var n=Date.now(),y=JSON.parse(JSON.stringify(r));
        y.durum.son_tarama=n;y.durum.tara_ne_zaman=n+20*36e5;y.durum.sonraki=n+(y.durum.son_hata?864e5:7*864e5);if(y.durum.li_oto)y.durum.li_son=n;return {_s:200,ok:true,firma:y,bulunan:0}},{sure:25000})
      .then(function(j){
        if(j._s===200&&j.firma&&j.firma.id!=null){var y=rNorm(j.firma),i=t.rakipler.indexOf(r);if(!y.kayitlar.length&&r.kayitlar.length)y.kayitlar=r.kayitlar;rSuz(y);if(i>=0)t.rakipler[i]=y;sonuc[str(y.id)]=y;
          ok++;if(oSon>0)ilk=false;if(y.durum.son_hata){hz++;if(hzId==null)hzId=y.id}if(y.durum.li_oto&&y.durum.li_son>oLi){if(y.durum.li_hata){liHz++;liH[str(y.id)]=1}else liOk++}
          yeniN+=typeof j.bulunan==='number'&&j.bulunan>=0?j.bulunan:y.icerik.filter(function(x){return x&&x.id!=null&&!oId[str(x.id)]}).length;return}
        if(j.error==='erken'&&j.ne_zaman>0){r.durum.tara_ne_zaman=j.ne_zaman;erken=j;bk++;sa++;return}
        if(j.error==='calisiyor'||j.error==='kaynak_yok'){erken=erken||j;if(j.error==='calisiyor')cl++;else ky++;sa++;return}
        if(j._s===0)ag=true;var h=hataCoz(j);if(h.yok)yok=true;dur={j:j,h:h};
      })}
    var zincir=Promise.resolve();l.forEach(function(r,k){zincir=zincir.then(function(){if(dur)return;p.i=k+1;ilerlemeYaz(t);return bir(r)})});
    /* ağ hatası: düğme liste yenilenene dek meşgul kalır (yenileme sürerken ikinci zincir başlamasın) */
    zincir.then(function(){return ag&&!yok&&takipBul(t.id)?sessizYukle():false}).then(function(yenilendi){var g=takipBul(t.id);bit();delete taraniyor[t.id];
      /* tarama sürerken takip silindiyse (Geri al toast’u duruyor) sessiz kalınır */
      if(!g){sonucSil(t);return}
      /* liste tarama sürerken yenilendiyse taranan rakipler yeni nesneye (ağ sonrası yenilemede sunucu listesi daha taze; dokunulmaz) */
      if(g!==t&&!yenilendi)g.rakipler=g.rakipler.map(function(r){return sonuc[str(r.id)]||r});t=g;
      if(yok){sonucSil(t);yukle().then(function(){hataGoster(dur.j,dur.h)});return}
      if(ok&&!yenilendi)t.yeni7=t.rakipler.reduce(function(s,r){return s+sayi(r.yeni7,0)},0);
      if(ok)acikMap[str(t.id)]=true;
      if(dur&&dur.h.plan)planGuncelle(dur.j);
      /* rrux5: sonuç kartın içinde (sonucYaz); oturum / ağ (hiç taranmadan) / deneme / plan hatası sayfa düzeyinde (#not) */
      var atla=atlaMetin(bk,cl,ky),kalan=l.length-ok-sa,v=null,lm=function(){var k=t.rakipler.filter(function(r){return liH[str(r.id)]})[0];return k?k.id:null};
      if(yenilendi)v={tur:'uyari',m:ok?yarimMetin(ok,kalan)+' '+M.agKalan:M.agTara,ek:atla};
      else if(dur&&!ok){if(!sayfaHatasi(dur.h))v={tur:dur.h.kod!=null?'hata':'uyari',m:dur.h.m,kod:dur.h.kod}}
      else if(dur)v={tur:'uyari',m:yarimMetin(ok,kalan)+' '+(ag?M.ag:dur.h.genel||dur.h.m==null?M.genel:dur.h.m),ek:atla};
      else if(!ok){if(erken)v={tur:'uyari',m:hataCoz(erken).m}}
      else v={tur:hz||liHz?'uyari':'ok',m:sonucMetin(ok,yeniN,ilk),ek:atla,git:[
        hz&&{m:L(hz+' rakibin kaynağı okunamadı.','Couldn’t read the source for '+hz+(hz===1?' competitor.':' competitors.')),rid:hzId},
        liHz&&{m:L(liHz+' rakibin LinkedIn sayfası okunamadı.','Couldn’t read the LinkedIn page for '+liHz+(liHz===1?' competitor.':' competitors.')),rid:lm()}].filter(Boolean)};
      if(v&&ok){var e2=elleSatir(t,liH,liOk>0);if(e2){v.m2=e2.m;v.rid=e2.rid;v.ad=e2.ad}}
      if(!v)sonucSil(t);
      kartYenile(t,b);
      if(v)sonucYaz(t,v);else if(dur)hataGoster(dur.j,dur.h);
    });
  }
  /* rrux4 (YENİ-1): yalnız bu kart yeniden çizilir (öteki kartlardaki odak ve açık Benzerini oluştur grubu korunur). Odak karta yalnız
     etkin öğe eski düğme, kartın içi ya da body ise taşınır; formda, arama kutusunda ya da başka kartta olan kullanıcının odağı yerinde kalır */
  function kartYenile(t,b){var ak=d.activeElement,k=kartBul(t.id),ic=!!(ak&&(k&&k.contains(ak)||govde.contains(ak)&&ak.closest('.tr-sahne'))),tasi=!ak||ak===d.body||ak===b||!ak.isConnected||ic;
    /* rrux4 (inceleme): kart ya da sahne içindeki odak (Vazgeç, Beğen, Sil, rakip ve kaynak başlığı…) yeni karttaki aynı öğeye döner (odakIz; rrux12: açık
       Benzerini oluştur grubu yeni kartta açık kalır, odak aynı seçenekte); yoksa (ya da odak Şimdi tara düğmesindeyse) Şimdi tara düğmesine, o da bekleme süresindeyse başlığa */
    var f=ic&&ak!==b&&ak.getAttribute('data-rr')!=='tara'?odakIz(ak):null;kartDegis(t);
    if(!tasi)return;var nb=$(sec('tara',t.id),govde);
    odak([f&&f(),nb&&nb.getAttribute('aria-disabled')!=='true'?nb:null,'#'+baslikId(t)].filter(Boolean))}
  /* rrux5 (UX-20): sonucun ikinci satırı yalnız elle eklenecek kanal varken: Instagram (hiç okunmaz) ya da bu taramada okunmayan LinkedIn
     (liH: bu taramada okunamayan rakip kimliği → 1; sunucuda otomatik okuma kapalı rakip, li_oto false, de bu taramada okunmamıştır).
     Önceki taramalardan kalan LinkedIn hatası anılmaz. Kanal açıklaması burada tekrarlanmaz (rakip kartında var); "LinkedIn" yalnız bu taramada okunamadıysa anılır
     (öteki rakibinki okunduysa "okunamayan LinkedIn": çelişmesin). Hedef: Instagram'lı ya da LinkedIn'i okunamayan ilk rakip (diyalog
     başlığında adı yazar). Döner: null ya da {m, rid, ad} */
  function elleSatir(t,liH,liOk){var liE=function(x){return !!liEtkin(x)&&(!!liH[str(x.id)]||!(x.durum&&x.durum.li_oto===true))},
      ig=t.rakipler.some(function(x){return !!igAdres(x.ig)}),li=t.rakipler.some(liE);
    if(!ig&&!li)return null;
    var kn=ig&&li?(liOk?L('Instagram ve okunamayan LinkedIn','Instagram and unread LinkedIn'):L('LinkedIn ve Instagram','LinkedIn and Instagram')):ig?'Instagram':'LinkedIn',
      r=t.rakipler.filter(function(x){return igAdres(x.ig)||liE(x)})[0];
    return {m:L(kn+' gönderilerini elle ekleyebilirsin.','You can add '+kn+' posts yourself.'),rid:r.id,ad:kes(r.ad,80)}}
  /* ---- rrux5 (B5: HI-2, UX-19, UX-20): Şimdi tara sonucu kartın içinde, eylem şeridinin altında. Kit ck-uyari: başarı --ok, okunamayan
     kaynak ya da yarıda kalan tarama --uyari (role=status), hata --hata (role=alert; kod ck-durum__kod satırında). sonuclar[takip id] =
     {el: kalıcı bölge, v: içerik}; takipCiz aynı öğeyi yeni karta taşır: kart yeniden çizilince sonuç korunur, sonraki taramada ya da sayfa
     yenilenince kalkar. Tarama sürerken bölge iskelettir (aria-busy, nötr zemin): sonucun yeri baştan ayrılır, biten tarama içeriği itmez
     (CLS). Elle eklenecek kanal tarama başında bellidir (elleKanallar: Instagram ya da otomatik okunmayan LinkedIn): öyleyse iskelet ikinci
     satırı ve Gönderi ekle yerini de ayırır (inceleme 2).
     İçerik kart çizildikten 50 ms sonra yazılır: bölge DOM'da hazırken değişir ve duyurulur (kit toast canlı bölgesi gibi).
     En çok iki satır: 1) sonuç + okunamayan kaynak (ilgili rakibe götüren bağlantı) + atlananlar; 2) yalnız gerekirse elleSatir + Gönderi ekle */
  function sonucKutu(t){var id=str(t.id);return sonuclar[id]||(sonuclar[id]={el:el('div','ck-uyari rr-sonuc'),v:null})}
  function sonucBekle(t){var s=sonucKutu(t),k=kartBul(t.id),bs=k&&$('.rr-takip__bas',k),nt=k&&$('#rr-t-'+idK(t.id)+'-tara',k),tb=nt&&$(sec('tara',t.id),k);s.v={bekle:true,elle:t.rakipler.some(function(x){return elleKanallar(x).length>0})};sonucCiz(s); /* rrux6 (inceleme 2): ilk tarama notu tarama başlayınca kalkar, bekleme kutusu yerine geçer; meşgul düğme ona bağlı kalmaz */
    if(tb)tb.removeAttribute('aria-describedby');if(nt&&nt.parentNode)nt.parentNode.removeChild(nt);if(bs&&s.el.parentNode!==k)k.insertBefore(s.el,bs.nextSibling)}
  function sonucYaz(t,v){var s=sonucKutu(t);s.v=v;setTimeout(function(){if(s.v===v){sonucCiz(s);sonucGoster(s.el)}},50)}
  /* sonuç ekranın altında kaldıysa (390’da alt çubuğun arkası) en yakın kenara kaydırılır; yalnız odak bu kartta (ya da body’de) iken:
     arama kutusunda ya da başka kartta olan kullanıcının yeri değişmez (scroll-padding alt çubuğu ve toast’u sayar) */
  function sonucGoster(x){var ak=d.activeElement,k=x.isConnected&&x.closest('.rr-takip');if(!k||!(!ak||ak===d.body||k.contains(ak))||typeof x.scrollIntoView!=='function')return;
    var az=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;x.scrollIntoView({block:'nearest',behavior:az?'auto':'smooth'})}
  function sonucSil(t){var id=str(t.id),s=sonuclar[id];delete sonuclar[id];if(s&&s.el.parentNode)s.el.parentNode.removeChild(s.el)}
  function sonucCiz(s){var v=s.v||{},x=s.el,g=el('div','ck-uyari__govde');x.textContent='';
    x.className='ck-uyari rr-sonuc '+(v.bekle?'rr-sonuc--bekle':'ck-uyari--'+v.tur);x.setAttribute('role',v.tur==='hata'?'alert':'status');
    if(v.bekle){var ih={'aria-hidden':'true'};x.setAttribute('aria-busy','true');ekle(g,el('span','ck-iskelet rr-sonuc__isk',null,ih),el('span','ck-iskelet rr-sonuc__isk rr-sonuc__isk--2',null,ih),v.elle&&el('span','ck-iskelet rr-sonuc__isk rr-sonuc__isk--m2',null,ih));x.appendChild(g);
      if(v.elle)x.appendChild(ekle(el('div','ck-uyari__eylem'),el('span','ck-iskelet rr-sonuc__isk-btn',null,ih)));return}
    x.removeAttribute('aria-busy');var p1=el('p','ck-uyari__metin',v.m);
    dz(v.git).forEach(function(k){p1.appendChild(d.createTextNode(' '));p1.appendChild(el('a','rr-sonuc__git',k.m,{href:'#'+rBaslikId({id:k.rid}),'data-rr':'sonuc-git','data-id':str(k.rid)}))});
    if(v.ek)p1.appendChild(d.createTextNode(' '+v.ek));g.appendChild(p1);
    if(v.kod!=null)g.appendChild(el('p','ck-durum__kod',L('Kod: ','Code: ')+v.kod));
    if(v.m2)g.appendChild(el('p','ck-uyari__metin',v.m2));x.appendChild(g);
    if(v.m2&&v.rid!=null){var e=el('div','ck-uyari__eylem'),b=el('button','btn btn-cizgi btn-kucuk',L('Gönderi ekle','Add post'),{type:'button','data-rr':'sonuc-kayit','data-id':str(v.rid),'aria-label':L('Gönderi ekle: ','Add post: ')+v.ad});
      b.insertBefore(ikon('arti'),b.firstChild);e.appendChild(b);x.appendChild(e)}}
  /* "k rakibin kaynağı okunamadı." bağlantısı: ilgili rakibin başlığına (kapalıysa rakip ve kaynak bölümü açılır; adres çubuğu değişmez) */
  function rakipGit(rid){var r=rakipBul(rid),t=rakipTakip(r),k=t&&kartBul(t.id),dt=k&&$('.rr-son',k);if(!r||!k){yukle().then(function(){toastVer(M.yok,'hata')});return}
    if(dt&&!dt.open){dt.open=true;acikMap[str(t.id)]=true;if(dt.rrDoldur)dt.rrDoldur()}odak(['#'+rBaslikId(r)])}

  /* ---- Beğen (yalnız elle kayıtlar) ---- */
  function begen(rid,kid,b){var r=rakipBul(rid),x=kayitBul(r,kid);if(!x||b.getAttribute('aria-busy')==='true')return;
    if(onceSil(b,function(){var nb=$(sec('begen',rid,kid),govde);if(nb)begen(rid,kid,nb)}))return;
    var ad=satirAd(r,{tip:'kayit',kanal:x.kanal==='linkedin'?'linkedin':'instagram',tarih:str(x.tarih)}),yeni=!(x.begeni===true);
    x.begeni=yeni;begeniYaz(b,yeni,ad);b.setAttribute('aria-busy','true');
    cagri('/app/radarkayit/'+encodeURIComponent(x.id)+'/like',{begeni:yeni},function(){return {_s:200,ok:true,id:x.id,begeni:yeni}}).then(function(j){
      b.removeAttribute('aria-busy');
      if(j._s===200){x.begeni=j.begeni===true;if(b.isConnected)begeniYaz(b,x.begeni,ad);return}
      x.begeni=!yeni;if(b.isConnected)begeniYaz(b,!yeni,ad);var h=hataCoz(j);
      if(h.yok){yukle().then(function(){hataGoster(j,h)});return}hataGoster(j,h);
    });
  }

  /* ---- Benzerini oluştur menüsü ---- */
  function benzerKapat(geri){if(!acik)return;var o=acik;acik=null;if(o.esc)o.esc();if(o.m.parentNode)o.m.parentNode.removeChild(o.m);
    o.b.setAttribute('aria-expanded','false');o.b.removeAttribute('aria-controls');
    if(geri&&o.b.isConnected){var O=window.ckOdak;if(O&&O.geriVer)O.geriVer(o.b,['#h-radar']);else o.b.focus()}}
  function benzerAc(b,odaksiz){var ayni=acik&&acik.b===b;benzerKapat(ayni);if(ayni)return;
    var m=el('div','rr-benzer',null,{id:'rr-benzer-menu',role:'group','aria-labelledby':'rr-benzer-soru'}),g=el('div','rr-benzer__dugmeler'),sat=b.closest('.rr-satir'); /* rrux11: soru grubun etiketi */
    ekle(m,el('p','rr-benzer__soru',L('Ne oluşturalım?','What should we create?'),{id:'rr-benzer-soru'}),el('p','ince',L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')));
    benzerSira(sat&&sat.getAttribute('data-kanal')).forEach(function(x,i){g.appendChild(el('button','btn btn-cizgi btn-kucuk'+(i?'':' rr-benzer__ilk'),L(x[1],x[2]),{type:'button','data-rr':'benzer-git','data-tur':x[0],'data-id':b.getAttribute('data-id'),'data-kid':b.getAttribute('data-kid'),'data-tip':b.getAttribute('data-tip')}))});
    m.appendChild(g);var ey=b.closest('.rr-eylem');ey.parentNode.insertBefore(m,ey.nextSibling);
    b.setAttribute('aria-expanded','true');b.setAttribute('aria-controls','rr-benzer-menu');acik={b:b,m:m};
    acik.esc=escKaydol(b,m,function(){benzerKapat(true)},function(){return !!acik&&acik.m===m});
    var ilk=$('button',g);if(ilk&&!odaksiz)ilk.focus();
  }
  function benzerGit(b){var r=rakipBul(b.getAttribute('data-id'));if(!r)return;var tip=b.getAttribute('data-tip'),tur=b.getAttribute('data-tur'),y=URET[tur];if(!y)return;
    var kaynak;
    if(tip==='kayit'){var x=kayitBul(r,b.getAttribute('data-kid'));if(!x)return;var kn=x.kanal==='linkedin'?'linkedin':'instagram',ca=cumleAyir(x.metin);
      kaynak={firma:kes(r.ad,80),kanal:kn,baslik:kes(ca[0]||str(r.ad)+' · '+KANAL_AD[kn],220),link:kes(x.link,500),metin:kes(ca[1],2000)}}
    else{var c=icerikBul(r,b.getAttribute('data-kid'));if(!c)return;var cl=cumleAyir(c.baslik);
      kaynak=c.kanal==='linkedin'?{firma:kes(r.ad,80),kanal:'linkedin',baslik:kes(cl[0]||str(r.ad)+' · '+KANAL_AD.linkedin,220),link:kes(c.link,500),metin:kes(cl[1],2000)}
        :{firma:kes(r.ad,80),kanal:'blog',baslik:kes(c.baslik,220),link:kes(c.link,500),metin:''}}
    try{sessionStorage.setItem('smc-benzer',JSON.stringify({tur:tur,kaynak:kaynak,ts:Date.now()}))}catch(e){}
    var git=y[EN?1:0]+(ORNEK?'#ornek':'');
    silGonder().then(function(){location.assign(git)});
  }

  /* ---- Ortak alan hataları ---- */
  function deger(id){var x=d.getElementById(id);return x?str(x.value).trim():''}
  function alanTemizle(form){$$('[aria-invalid]',form).forEach(function(x){x.removeAttribute('aria-invalid')});$$('.alan-hata',form).forEach(function(p){p.textContent=''});
    var k=$('.rr-form-hata',form);if(k){if(H&&H.temizle)H.temizle(k);k.textContent=''}}
  function alanHata(id,m,odakla){var x=d.getElementById(id),p=d.getElementById(id+'-hata');if(x)x.setAttribute('aria-invalid','true');if(p)p.textContent=m;if(x&&odakla!==false)x.focus()}
  function ozetYaz(k,m,kod){if(!k)return;if(H&&H.satir)H.satir(k,{mesaj:m,kod:kod,dil:DIL});else{k.textContent='';k.appendChild(el('p','ck-hata',kod!=null?kodlu(m,kod):m,{role:'alert'}))}}

  /* ---- Takip formu (sayfa içi kart; Sales yapısı) ---- */
  function satirCizF(r){satirSay++;var rk='rr-s'+satirSay,w=el('div','rr-row',null,{'data-k':rk,'data-rid':r&&r.id!=null?str(r.id):''});
    var ust2=el('div','rr-row__ust'),adK=alanK(rk+'-ad','','input',{type:'text',maxlength:'80',autocomplete:'off'});
    var x=el('button','btn btn-metin btn-kucuk rr-ikon-btn rr-row__sil',null,{type:'button','data-rr':'satir-sil'});x.appendChild(ikon('kapat'));
    ekle(ust2,adK,x);w.appendChild(ust2);
    var al=el('div','rr-row3');
    ekle(al,alanK(rk+'-web',L('Site / blog (rakip.com)','Site / blog (competitor.com)'),'input',{type:'text',inputmode:'url',maxlength:'500',autocomplete:'off',spellcheck:'false','aria-describedby':rk+'-hata'}),
      alanK(rk+'-feed',L('RSS adresi (isteğe bağlı)','RSS address (optional)'),'input',{type:'text',inputmode:'url',maxlength:'500',autocomplete:'off',spellcheck:'false','aria-describedby':rk+'-hata'}),
      alanK(rk+'-ig',L('Instagram profili','Instagram profile'),'input',{type:'text',inputmode:'url',maxlength:'200',autocomplete:'off',spellcheck:'false','aria-describedby':rk+'-hata'}),
      alanK(rk+'-li',L('LinkedIn şirket sayfası','LinkedIn company page'),'input',{type:'text',inputmode:'url',maxlength:'300',autocomplete:'off',spellcheck:'false','aria-describedby':rk+'-hata'}));
    w.appendChild(al);w.appendChild(el('p','alan-hata',null,{id:rk+'-hata'}));
    if(r){$('#'+rk+'-ad',w).value=kes(r.ad,80);$('#'+rk+'-web',w).value=str(r.web);$('#'+rk+'-feed',w).value=str(r.feed);$('#'+rk+'-ig',w).value=str(r.ig);$('#'+rk+'-li',w).value=str(r.li)}
    return w}
  function satirNo(){var rs=$$('.rr-row',satirlar),n=rs.length;
    rs.forEach(function(w,i){var rk=w.getAttribute('data-k');$('label[for="'+rk+'-ad"]',w).textContent=L('Rakip '+(i+1)+' adı','Competitor '+(i+1)+' name');
      var x=$('.rr-row__sil',w);x.hidden=n<2;x.setAttribute('aria-label',L((i+1)+'. rakibi kaldır','Remove competitor '+(i+1)))});
    satirEkleB.hidden=n>=6}
  /* RR2: ipucu sunucunun okuduğu kanallara göre (form her açılışta günceller) */
  function ipucuYaz(){ipucuP.textContent=durum.oto.li
    ?L('1–6 rakip; her rakip için site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir. Blog ve LinkedIn şirket sayfası (linkedin.com/company/…) haftada bir otomatik taranır; Instagram gönderilerini sonra elle eklersin.',
      'Up to 6 competitors; for each, enter at least one of site, RSS, Instagram or LinkedIn. Blogs and LinkedIn company pages (linkedin.com/company/…) are scanned automatically once a week; you add Instagram posts yourself later.')
    :L('1–6 rakip; her rakip için site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir. Blog yazıları haftada bir otomatik taranır; Instagram ve LinkedIn gönderilerini sonra elle eklersin.',
      'Up to 6 competitors; for each, enter at least one of site, RSS, Instagram or LinkedIn. Blogs are scanned automatically once a week; you add Instagram and LinkedIn posts yourself later.')}
  ipucuYaz();
  function formAc(t,tetik,sessiz){benzerKapat(false);if(!t&&dolu()){ustGuncelle();return}ipucuYaz();
    duzenTid=t?t.id:null;formTetik=tetik||null;alanTemizle(fT);satirlar.textContent='';
    (t&&t.rakipler.length?t.rakipler:[null]).forEach(function(r){satirlar.appendChild(satirCizF(r))});satirNo();
    $('#rr-t-firma').value=t?kes(t.firma,80):'';
    formB.textContent=t?L('Takibi düzenle','Edit tracking'):L('Yeni firma takibi','New company tracking');kaydetB.textContent=t?L('Kaydet','Save'):L('Takibe al','Start tracking');
    formK.hidden=false;vazB.hidden=!durum.takipler.length;var pm=sayi((durum.limits||{}).max,0);planP.hidden=!!durum.takipler.length;planP.textContent=planCumle(pm);
    ustGuncelle();if(!durum.takipler.length)ciz();formK.scrollTop=0;
    if(formEsc)formEsc();formEsc=escKaydol(formTetik,formK,function(){formKapat(true)},function(){return !formK.hidden&&durum.takipler.length>0&&formK.contains(d.activeElement)});if(!sessiz)$('#rr-t-firma').focus()}
  function formKapat(geri){if(formK.hidden)return;if(formEsc){formEsc();formEsc=null}formK.hidden=true;duzenTid=null;satirlar.textContent='';alanTemizle(fT);var tt=formTetik;formTetik=null;
    ustGuncelle();if(!durum.takipler.length)ciz();
    if(geri)odak([tt&&tt.isConnected&&!tt.closest('[hidden]')?tt:null,ekleB,ekleU,$('[data-rr="ekle"]',govde),'#h-radar'].filter(Boolean))}
  function adresNorm(v){v=str(v).trim();if(!v)return '';if(!/^https?:\/\//i.test(v))v='https://'+v.replace(/^\/+/,'');var g=guvenli(v);
    if(!g)return null;try{var h=new URL(g).hostname;if(!/\./.test(h)||/\.$/.test(h))return null}catch(e){return null}return g}
  function adTahmin(v,i){if(v.web||v.feed){try{return new URL(v.web||v.feed).hostname.replace(/^www\./,'')}catch(e){}}
    var m=/instagram\.com\/([A-Za-z0-9._]+)/i.exec(v.ig)||/^@?([A-Za-z0-9._]+)$/.exec(v.ig);if(m)return m[1];
    m=/linkedin\.com\/(?:company|in|school|showcase)\/([^/?#]+)/i.exec(v.li);if(m)return decodeURIComponent(m[1]).slice(0,80);
    return L('Rakip '+(i+1),'Competitor '+(i+1))}
  function takipKaydet(e){e.preventDefault();if(formK.hidden||a.bosMu(kaydetB))return;alanTemizle(fT);
    var hatalar=[],firma=deger('rr-t-firma');
    if(!firma)hatalar.push(['rr-t-firma',M.firma]);else if(firma.length>80)hatalar.push(['rr-t-firma',M.kontrol]);
    var rakipler=[];gonderilen=[];
    $$('.rr-row',satirlar).forEach(function(w,i){var rk=w.getAttribute('data-k'),v={ad:deger(rk+'-ad'),web:deger(rk+'-web'),feed:deger(rk+'-feed'),ig:deger(rk+'-ig'),li:deger(rk+'-li')};
      if(!v.ad&&!v.web&&!v.feed&&!v.ig&&!v.li)return;var once=hatalar.length;
      if(!v.web&&!v.feed&&!v.ig&&!v.li)hatalar.push([rk+'-web',L((v.ad||L('Rakip '+(i+1),''))+' için site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir.','Enter at least one of site, RSS, Instagram or LinkedIn for '+(v.ad||'competitor '+(i+1))+'.'),rk+'-hata']);
      if(v.ad.length>80)hatalar.push([rk+'-ad',M.kontrol]);
      var wn=adresNorm(v.web),fn=adresNorm(v.feed);
      if(v.web&&(!wn||v.web.length>500))hatalar.push([rk+'-web',M.adres]);
      if(v.feed&&(!fn||v.feed.length>500))hatalar.push([rk+'-feed',M.adres]);
      if(v.ig&&(v.ig.length>200||!igAdres(v.ig)))hatalar.push([rk+'-ig',M.ig]);
      if(v.li&&(v.li.length>300||!liAdres(v.li)))hatalar.push([rk+'-li',M.li]);
      if(hatalar.length>once)return;
      var g={ad:v.ad||adTahmin({web:wn,feed:fn,ig:v.ig,li:v.li},i),web:wn||'',feed:fn||'',ig:v.ig,li:v.li},rid=w.getAttribute('data-rid');if(rid)g.id=isNaN(+rid)?rid:+rid;
      rakipler.push(g);gonderilen.push(w)});
    if(!rakipler.length&&!hatalar.some(function(h){return h[0]!=='rr-t-firma'})){hatalar.push(['rr-t-rakipler',M.enAz]);var ilk=$('.rr-row input',satirlar);if(ilk)ilk.setAttribute('data-odak','1')}
    if(rakipler.length>6)hatalar.push(['rr-t-rakipler',M.enCok]);
    if(hatalar.length){hatalar.forEach(function(h){if(h[2]){var p=d.getElementById(h[2]);if(p)p.textContent=h[1];var x=d.getElementById(h[0]);if(x)x.setAttribute('aria-invalid','true')}else alanHata(h[0],h[1],false)});
      if(hatalar.length>1)ozetYaz(fOzet,L('Formda düzeltilmesi gereken '+hatalar.length+' alan var.','There are '+hatalar.length+' fields to fix in the form.'),null);
      var hd=hatalar[0][0],hx=hd==='rr-t-rakipler'?$('.rr-row input',satirlar):d.getElementById(hd);if(hx)hx.focus();return}
    if(onceSil(kaydetB,function(){takipKaydet(e)},fOzet))return;
    var tid=duzenTid,eski=tid!=null?takipBul(tid):null;if(tid!=null&&!eski){formKapat(false);yukle().then(function(){toastVer(M.yok,'hata')});return}
    if(tid==null&&dolu()){ozetYaz(fOzet,M.plan,null);ustGuncelle();return}
    var govdeV={firma:firma,rakipler:rakipler},bit=a.mesgul(kaydetB,L('Kaydediliyor…','Saving…'));
    cagri(tid!=null?'/app/radartakip/'+encodeURIComponent(tid)+'/edit':'/app/radartakip/add',govdeV,function(){
      var n=Date.now(),l=durum.limits||{},rl=rakipler.map(function(g){var e2=g.id!=null&&eski?eski.rakipler.filter(function(r){return str(r.id)===str(g.id)})[0]:null;
        if(e2&&str(e2.web)===g.web&&str(e2.feed)===g.feed){var c=JSON.parse(JSON.stringify(e2));c.ad=g.ad;c.ig=g.ig;c.li=g.li;return c}
        sonId+=1;return {id:e2?e2.id:sonId,takip_id:tid!=null?tid:sonId+1000,ad:g.ad,web:g.web,feed:g.feed,ig:g.ig,li:g.li,otomatik:!!(g.web||g.feed),created_at:n,durum:{son_tarama:0,sonraki:0,son_hata:'',feed_url:'',kaynak:'',tara_ne_zaman:0},icerik:[],kayitlar:e2?e2.kayitlar:[],yeni7:0}});
      if(eski)return {_s:200,ok:true,takip:{id:eski.id,firma:firma,created_at:eski.created_at,sira:eski.sira,kapsam_disi:eski.kapsam_disi,yeni7:eski.yeni7,rakipler:rl}};
      var yid=sonId+1000;rl.forEach(function(r){r.takip_id=yid});
      return {_s:201,ok:true,takip:{id:yid,firma:firma,created_at:n,sira:durum.takipler.length+1,kapsam_disi:false,yeni7:0,rakipler:rl},limits:{max:sayi(l.max,5),used:sayi(l.used,0)+1,plan:l.plan||'pro',plan_required:null}};
    }).then(function(j){bit();
      if((j._s===200||j._s===201)&&j.takip&&j.takip.id!=null){var yt=tNorm(j.takip);
        /* rrux1: kayıt yoldayken bu takip silindiyse listeye geri konmaz; Geri al düzenlenmiş hâlini geri getirir */
        if(!suz(yt)){if(bekleyen&&bekleyen.tur==='takip'&&str(bekleyen.x.id)===str(yt.id))bekleyen.x=yt;formKapat(false);ciz();odak([ekleB,ekleU,'#h-radar']);return}
        if(eski){var i=durum.takipler.indexOf(eski);if(i>=0)durum.takipler[i]=yt;else durum.takipler.push(yt)}else{durum.takipler.push(yt);acikMap[str(yt.id)]=true;secFirma=''}/* yeni firma süzgecin arkasında kalmasın */
        var x=limAl(j);if(x)durum.limits=x;formKapat(false);kartDegis(yt);
        odak(['#'+baslikId(yt),'#h-radar']);
        /* rrux5: başarı toast’u (6 sn); eksik rakip uyarısı kendiliğinden kapanmaz (yapılacak iş söyler). Silme toast’unu kapatmaz */
        if(sayi(j.eksik,0)>0){toastVer(L('Kaydedildi; '+j.eksik+' yeni rakip eklenemedi (en çok 6). Listeyi kontrol et.','Saved; '+j.eksik+(j.eksik===1?' new competitor':' new competitors')+" couldn't be added (6 at most). Check the list."),'bilgi',0);return}
        toastVer(eski?L('Kaydedildi.','Saved.'):L('Takibe alındı.','Tracking started.'),'basari');return}
      var h=hataCoz(j);if(h.plan)planGuncelle(j);
      if(h.yok){formKapat(false);yukle().then(function(){toastVer(M.yok,'hata')});return}
      if(h.alan){var sat=typeof j.rakip==='number'?gonderilen[j.rakip]:null,ALN={ad:'ad',web:'web',site:'web',feed:'feed',ig:'ig',li:'li'};
        if(h.alan==='firma'){alanHata('rr-t-firma',h.m);return}
        if(h.alan==='rakipler'){alanHata('rr-t-rakipler',M.enCok,false);var i2=$('.rr-row input',satirlar);if(i2)i2.focus();return}
        if(sat){var rk=sat.getAttribute('data-k');if(ALN[h.alan]){alanHata(rk+'-'+ALN[h.alan],h.alan==='ad'?M.kontrol:j.error==='url'?M.url:h.m);return}
          var pr=d.getElementById(rk+'-hata');if(pr)pr.textContent=h.alan==='kaynak'?L('Site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir.','Enter at least one of site, RSS, Instagram or LinkedIn.'):h.m;var ix=$('input',sat);if(ix){ix.setAttribute('aria-invalid','true');ix.focus()}return}}
      if(j._s===401||(h.genel&&j._s===403)){a.genelHata(j);return}
      ozetYaz(fOzet,h.m||M.genel,h.m?(h.kod!=null?h.kod:null):(j._s||null));
    });
  }
  fT.addEventListener('submit',takipKaydet);
  /* alana yazınca o alanın hatası kalkar (takip formu; rrux10: Gönderi ekle diyaloğu da) */
  function alanDuzeldi(e){var x=e.target;if(x&&x.getAttribute&&x.getAttribute('aria-invalid')){x.removeAttribute('aria-invalid');var p=d.getElementById(x.id+'-hata');if(p)p.textContent=''}}
  fT.addEventListener('input',alanDuzeldi);
  fT.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-rr]');if(!b||!fT.contains(b))return;var rr=b.getAttribute('data-rr');
    if(rr==='satir-ekle'){if($$('.rr-row',satirlar).length>=6)return;var w=satirCizF(null);satirlar.appendChild(w);satirNo();$('input',w).focus()}
    else if(rr==='satir-sil'){var rs=$$('.rr-row',satirlar),w2=b.closest('.rr-row'),i=rs.indexOf(w2);if(rs.length<2)return;satirlar.removeChild(w2);satirNo();
      var kalan=$$('.rr-row',satirlar),h=kalan[i]||kalan[i-1];odak([h&&$('.rr-row__sil',h),h&&$('input',h),satirEkleB])}
    else if(rr==='form-kapat')formKapat(true)});

  /* ---- Gönderi ekle diyaloğu (HTML'de; smc-hesap dlgKur kapanışta odağı tetiğe verir) ---- */
  var dK=$('#dlg-rr-kayit'),fK=$('#rr-kayit-form');
  var ALAN={link:'rr-k-link',metin:'rr-k-metin',tarih:'rr-k-tarih',kanal:'rr-k-kanal-ig'};
  function dlgHata(form,j,h){
    if(h.alan&&ALAN[h.alan]&&d.getElementById(ALAN[h.alan])){alanHata(ALAN[h.alan],h.m);return}
    if(j._s===401||(h.genel&&j._s===403)){a.genelHata(j);return}
    ozetYaz($('.rr-form-hata',form),h.m||M.genel,h.m?(h.kod!=null?h.kod:null):(j._s||null));
  }
  /* kayıttan sonra: diyalog kapanır, dlgKur'un dönüşünden SONRA (sonra eklenen dinleyici) odak yeni hedefe */
  function kapatOdak(dlg,hedef){function f(){dlg.removeEventListener('close',f);var h=hedef();if(h)odak([h,'#h-radar'])}dlg.addEventListener('close',f);dlg.close()}
  /* kayitTetik: diyaloğu açan düğmenin data-rr’si (rakip bloğundaki kayit-ekle ya da tarama sonucundaki sonuc-kayit); kayıttan sonra odak oraya */
  function kayitAc(tetik,r){if(!dK||!fK)return;kayitRid=r.id;kayitTetik=tetik&&tetik.getAttribute?tetik.getAttribute('data-rr'):null;alanTemizle(fK);
    kanalSec(sosyalKanallar(r)[0]||'instagram');
    $('#rr-k-link').value='';$('#rr-k-metin').value='';$('#rr-k-tarih').value='';$('#rr-k-tarih').max=bugun();sayacYaz();
    var bs=$('#rr-kayit-b');if(bs)bs.textContent=L('Gönderi ekle','Add post')+' · '+kes(r.ad,80);
    a.dlgAc(dK,tetik);$('#rr-k-link').focus()}
  function sayacYaz(){var m=$('#rr-k-metin'),s=$('#rr-k-sayac');if(m&&s)s.textContent=str(m.value).length+'/2000'}
  function kanalSec(k){var ig=$('#rr-k-kanal-ig'),li=$('#rr-k-kanal-li');if(ig)ig.checked=k!=='linkedin';if(li)li.checked=k==='linkedin'}
  function linkKanal(){var k=linkKanalBul(deger('rr-k-link'));if(k)kanalSec(k)}
  function kayitKaydet(e){e.preventDefault();var b=$('button[type=submit]',fK);if(!b||a.bosMu(b))return;alanTemizle(fK);
    var r=rakipBul(kayitRid);if(!r){dK.close();yukle().then(function(){toastVer(M.yok,'hata')});return}
    var kn=($('#rr-k-kanal-li')&&$('#rr-k-kanal-li').checked)?'linkedin':'instagram',link=deger('rr-k-link'),metin=str($('#rr-k-metin').value),tarih=deger('rr-k-tarih');
    var host=kn==='linkedin'?/^https:\/\/([a-z0-9-]+\.)*linkedin\.com\/(posts|feed\/update|pulse)\//i:/^https:\/\/([a-z0-9-]+\.)*instagram\.com\/([A-Za-z0-9._]+\/)?(p|reel|tv)\//i;
    if(!link||link.length>500||!host.test(link)){alanHata('rr-k-link',M.link);return}
    if(metin.length>2000){alanHata('rr-k-metin',M.metin);return}
    if(tarih&&!/^\d{4}-\d{2}-\d{2}$/.test(tarih)){alanHata('rr-k-tarih',M.kontrol);return}
    if(tarih&&tarih>bugun()){alanHata('rr-k-tarih',M.ileri);return}
    if(onceSil(b,function(){if(dK.open)kayitKaydet(e)},$('.rr-form-hata',fK)))return;
    var govdeV={firma_id:r.id,kanal:kn,link:link,metin:metin};if(tarih)govdeV.tarih=tarih;
    var bit=a.mesgul(b,L('Kaydediliyor…','Saving…'));
    cagri('/app/radarkayit/add',govdeV,function(){sonId+=1;var n=Date.now();
      return {_s:201,ok:true,kayit:{id:sonId,firma_id:r.id,kanal:kn,link:link,metin:metin,tarih:tarih||new Date(n).toISOString().slice(0,10),begeni:false,created_at:n}}})
    .then(function(j){bit();
      if((j._s===200||j._s===201)&&j.kayit&&j.kayit.id!=null){r.kayitlar.unshift(j.kayit);var t=rakipTakip(r);if(t)acikMap[str(t.id)]=true;kartDegis(t);
        kapatOdak(dK,function(){return (kayitTetik&&$(sec(kayitTetik,r.id),govde))||$(sec('kayit-ekle',r.id),govde)});toastVer(L('Gönderi eklendi.','Post added.'),'basari');return}
      var h=hataCoz(j);if(h.yok){dK.close();yukle().then(function(){toastVer(M.yok,'hata')});return}
      dlgHata(fK,j,h);
    });
  }
  if(fK){fK.addEventListener('submit',kayitKaydet);fK.addEventListener('input',alanDuzeldi);var km=$('#rr-k-metin');if(km)km.addEventListener('input',sayacYaz);var kl=$('#rr-k-link');if(kl){kl.addEventListener('input',linkKanal);kl.addEventListener('change',linkKanal)}}

  /* ---- Olay devri (kök) ---- */
  kok.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-rr]');if(!b||!kok.contains(b)||fT.contains(b))return;
    var rr=b.getAttribute('data-rr'),id=b.getAttribute('data-id'),kid=b.getAttribute('data-kid');
    if(b.disabled||(b.getAttribute('aria-disabled')==='true'&&rr!=='begen'))return;
    if(rr==='ekle')formAc(null,b);
    else if(rr==='tara')tara(id,b);else if(rr==='sahne-tara'){var pb=$('.rr-liste '+sec('tara',id),govde),pt=takipBul(id);if(pb&&pt){tara(id,pb);if(pb.getAttribute('aria-busy')==='true')taraBekle(b,kes(pt.firma,80))}}
    else if(rr==='kayit-ekle'||rr==='sonuc-kayit'||rr==='sahne-kayit'){var r=rakipBul(id);if(r){benzerKapat(false);kayitAc(b,r)}else if(rr==='sonuc-kayit')yukle().then(function(){toastVer(M.yok,'hata')})}
    else if(rr==='sonuc-git'){e.preventDefault();rakipGit(id)}
    else if(rr==='duzenle'){var t=takipBul(id);if(t)formAc(t,b)}
    else if(rr==='takip-sil')silSorAc(id);
    else if(rr==='sil-evet')silAc('takip',id,null,b);
    else if(rr==='sil-vazgec')silSorKapat(id);
    else if(rr==='kayit-sil')silAc('kayit',id,kid,b);
    else if(rr==='begen'){var tg=$('[data-rr="diger"]',b.closest('.ck-acilir')||govde);if(tg&&b.closest('.ck-acilir'))tg.focus();begen(id,kid,b)} /* rrux13: menü öğesi kapanırken odak "Diğer"e */
    else if(rr==='diger'&&!(window.ck&&window.ck.baslat)){var pn=b.nextSibling,dac=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',dac?'true':'false');pn.hidden=!dac}
    else if(rr==='benzer')benzerAc(b);
    else if(rr==='benzer-git')benzerGit(b);
  });
  /* Esc (inceleme 1): zincirin kapattığı buraya gelmez (stopPropagation). Gelen Esc’te: arama kutusunda yazı varsa yalnız o silinir; açık
     menü / form / onay kapanır. Zincirin 4. adımı (kalıcı toast) yalnız preventDefault eder: burada kapanan bir şey varsa olay kite
     gitmez (stopPropagation), "Silindi / Geri al" toast’u açık kalır, silme gitmez */
  kok.addEventListener('keydown',function(e){if(e.key!=='Escape'&&e.key!=='Esc')return;var kapandi=true;
    if(e.target===araI){if(araI.value){araI.value='';sorgu='';araUygula(true)}else kapandi=false}
    else if(acik)benzerKapat(true);
    else if(!formK.hidden&&formK.contains(e.target))formKapat(true);
    else if(silSor!=null&&e.target.closest&&e.target.closest('.rr-sil-sor'))silSorKapat(silSor);
    else kapandi=false;
    if(kapandi){e.preventDefault();e.stopPropagation()}});
  d.addEventListener('click',function(e){if(acik&&!acik.m.contains(e.target)&&!acik.b.contains(e.target))benzerKapat(false)});
  d.addEventListener('focusin',function(e){if(acik&&!acik.m.contains(e.target)&&e.target!==acik.b)benzerKapat(false)});
  yukle();
};
})();
