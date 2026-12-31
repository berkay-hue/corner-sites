/* Faz 11 (Şerit A): komut paletinin VERİ kısmı — palet.js kabuğu açınca tembel yüklenir (ckModulAl('palet-veri.js','f12')).
   Sözleşme: window.ckModul['palet-veri'].kur(C) → {sayfalar,eylemler,puan,norm,sozcuk,GRUP}
   C (palet.js verir): {T,EN,ORNEK,az,kapat,metin,$,$$}. Puanlama ve öğe kuralları Faz 5 ile aynı (palet.js başlığı). */
(function(){'use strict';
var M=window.ckModul=window.ckModul||{};if(M['palet-veri'])return;
M['palet-veri']={kur:function(C){
var T=C.T,EN=C.EN,ORNEK=C.ORNEK,az=C.az,kapat=C.kapat,metin=C.metin,$=C.$,$$=C.$$;
/* öğe biçimi tek yerde: ad/aciklama her zaman dizgi ("undefined" yazılamaz), grup üç anahtardan biri.
   gbux11 (HZ-4.2): sira = sorgu yazılınca grup sırası (bugünkü sıra); bos = boş sorguda sıra: Eylemler → Sayfalar → Buradasınız.
   İlk seçili satır bir eylemdir (çoğu sayfada "Birincil eyleme git"; sayfadan çıkaran eylemler, Dil ve Editör dışından "Yeni Editör
   projesi", eylemlerin sonunda): boş sorguda Enter sayfadan çıkarmaz; bulunduğun sayfa en sonda.
   kaux6 (OZ-4/UX-8): ayar satırları (Tema ×3, Yoğunluk ×2, Dil) yalnız sorgu yazılınca listelenir (o.ara); boş sorguda eylem en çok 2
   (birincil + Yeni Editör projesi). Sayfadan çıkaran satır o.cikar taşır: boş sorguda ilk satır çıkaransa (birincil yok) palet.js ön
   seçim yapmaz, Enter sayfadan çıkarmaz. Seçili tema ve yoğunluk satırı o.secili (palet.js ✓ + aria-current="true"). */
var GRUP={burada:{ad:T('Buradasınız','You are here'),sira:0,bos:2},sayfa:{ad:T('Sayfalar','Pages'),sira:1,bos:1},eylem:{ad:T('Eylemler','Actions'),sira:2,bos:0}};
function oge(ad,aciklama,grup,calis,yol,dil){ad=metin(ad);if(!ad||!GRUP[grup]||typeof calis!=='function')return null;return {ad:ad,aciklama:metin(aciklama),grup:grup,calis:calis,yol:yol||'',dil:dil||''}}

/* ray yoksa (Planlar): rayın sabit kopyası [grup, ad, yol, koşul]; AI Video F5: 'av' satırı yalnız bayrak açık görülmüşse
   (sessionStorage smc-aivideo = '1', hak-cip.js yazar; rayda da bağlantı bayrak kapalıyken hidden ve listeye girmez) */
var YEDEK=EN?[
  ['Workspace','Overview','/en/overview'],['Workspace','Content history','/en/hesap/history'],['Workspace','User guide','/en/guide'],
  ['Create','LinkedIn post','/en/'],['Create','Instagram caption','/en/instagram-caption-generator'],['Create','Reels hook','/en/reels-hook-generator'],
  ['Create','Short video','/en/video'],['Create','AI Video','/en/ai-video','av'],['Create','Editor','/en/editor','ed'],['Create','Images & carousels','/en/visual'],['Create','Blog post','/en/blog'],['Create','SEO analysis','/en/seo-analysis'],
  ['Automate','Blog autopilot','/en/blog-autopilot'],['Automate','Publishing queue','/en/publish-queue'],['Automate','Chatbot','/en/chatbot'],['Automate','Competitor Radar','/en/competitor-radar'],
  ['Brand','Brand voice','/en/hesap/setup'],['Brand','Connected accounts','/en/hesap/connections'],['Brand','Library','/en/library','ku']
]:[
  ['Çalışma alanı','Genel bakış','/genel-bakis'],['Çalışma alanı','İçerik geçmişi','/hesap/gecmis'],['Çalışma alanı','Kullanım rehberi','/rehber'],
  ['Oluştur','LinkedIn gönderisi','/'],['Oluştur','Instagram açıklaması','/instagram-aciklama-uretici'],['Oluştur','Reels kancası','/reels-kanca-uretici'],
  ['Oluştur','Kısa video','/video'],['Oluştur','AI Video','/ai-video','av'],['Oluştur','Editör','/editor','ed'],['Oluştur','Görsel ve karusel','/gorsel'],['Oluştur','Blog yazısı','/blog'],['Oluştur','SEO analizi','/seo-analizi'],
  ['Otomasyon','Otomatik blog','/blog-otomatik'],['Otomasyon','Yayın kuyruğu','/yayin-kuyrugu'],['Otomasyon','Chatbot','/chatbot'],['Otomasyon','Rakip Radarı','/rakip-radari'],
  ['Marka','Marka sesi','/hesap/kurulum'],['Marka','Bağlı hesaplar','/hesap/baglantilar'],['Marka','Kütüphane','/kutuphane','ku']
];
/* Faz 13: sayfa eş anlamlıları (yol → aranır sözcükler; puan 3 = açıklama düzeyi) */
var ESAN={'/rakip-radari':'rakip radar competitor rss','/en/competitor-radar':'rakip radar competitor rss',
  '/ai-video':'ai video yapay zeka animasyon motion','/en/ai-video':'ai video artificial intelligence animation motion',
  '/kutuphane':'kütüphane kutuphane varlık logo görsel dosya library asset','/en/library':'library assets logo images files media kütüphane',
  '/editor':'editör editor video kurgu montaj kes böl zaman çizelgesi','/en/editor':'editor video edit trim split timeline montaj',
  '/rehber':'rehber yardım yardim nasıl nasil öğren ogren ders eğitim egitim help guide','/en/guide':'guide help how to learn lesson tutorial support rehber'};
function avAcik(){try{return sessionStorage.getItem('smc-aivideo')==='1'}catch(e){return false}}
function kuAcik(){try{return sessionStorage.getItem('smc-kutuphane')==='1'}catch(e){return false}} /* K2: 'ku' satırı yalnız Kütüphane bayrağı açık görülmüşse (hak-cip.js yazar) */
function edAcik(){try{return sessionStorage.getItem('smc-editor')==='1'}catch(e){return false}} /* E1a: 'ed' satırı yalnız Editör bayrağı açık görülmüşse */
function yolAl(href){try{var u=new URL(href,location.href);return u.origin===location.origin?u.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'):''}catch(e){return ''}}
function buradaMi(yol){return !!yol&&yol===yolAl(location.href)}
function git(href){return function(){kapat(true);location.assign(href)}}
function sadeceKapat(){kapat()}

function sayfalar(){
  var l=[],gor={};
  function ekle(ad,aciklama,href,simdi){var y=yolAl(href);if(!y||gor[y])return;gor[y]=1;
    var b=simdi||buradaMi(y),o=oge(ad,aciklama,b?'burada':'sayfa',b?sadeceKapat:git(href),y);if(o){if(ESAN[y])o.es=ESAN[y];if(!b)o.cikar=true;l.push(o)}}
  var ray=$$('.st-rail a.st-link[href]:not([hidden])');
  ray.forEach(function(a){var g=a.closest('.st-grup'),ga=g&&$('.st-grup-ad',g),s=$('.st-link-ad',a);
    ekle(a.getAttribute('aria-label')||(s&&s.textContent)||a.textContent,ga?ga.textContent:'',a.href,a.getAttribute('aria-current')==='page')});
  if(!ray.length)YEDEK.forEach(function(r){if(r[3]==='av'&&!avAcik())return;if(r[3]==='ku'&&!kuAcik())return;if(r[3]==='ed'&&!edAcik())return;ekle(r[1],r[0],r[2]+(ORNEK?location.hash:''),false)});
  var pl=$('#hesap-menu a[href$="/fiyatlar"],#hesap-menu a[href$="/pricing"]');
  if(pl)ekle(pl.textContent,'',pl.href,pl.getAttribute('aria-current')==='page');
  return l;
}
/* düğmenin adı: aria-label, yoksa görünen metin (bedel çipi .st-bedel, gizli ve aria-hidden parçalar hariç) */
function dugmeAd(b){
  var a=b.getAttribute('aria-label');if(a&&a.trim())return a.trim();
  var p=[];(function yuru(n){for(var c=n.firstChild;c;c=c.nextSibling){
    if(c.nodeType===3)p.push(c.nodeValue);
    else if(c.nodeType===1&&!c.hidden&&c.getAttribute('aria-hidden')!=='true'&&!(c.classList&&(c.classList.contains('st-bedel')||c.classList.contains('sr'))))yuru(c)}})(b);
  return p.join(' ').replace(/\s+/g,' ').trim();
}
function eylemler(){
  var l=[];function ekle(o){if(o)l.push(o)}
  var b=$('main [data-ck-birincil]');
  if(b&&b.getClientRects().length)ekle(oge(T('Birincil eyleme git','Go to main action'),dugmeAd(b),'eylem',function(){
    kapat(true);try{b.scrollIntoView({block:'center',behavior:az()?'auto':'smooth'})}catch(e){b.scrollIntoView()}
    try{b.focus({preventScroll:true})}catch(e){b.focus()}}));
  /* E5-ek: "Yeni Editör projesi" yalnız Editör bayrağı açık görülmüşse ('ed' deseni, edAcik; kapalı/kilitli/bilinmiyorsa yok).
     /editor?yeni=1 liste yüklenince bir kez yeni proje açar (editor.js yeniIstekOku). Editör'ün proje listesindeyken (#ed-yeni görünür
     ve etkin) sayfa yeniden yüklenmez, aynı düğme çalışır; açık projede gezinme kalır (kaydedilmemiş değişiklik uyarısı korunur).
     gbux11: sayfadan çıkaracaksa (liste dışında) eylemlerin sonuna gider; boş sorguda ilk seçili satır seni sayfadan çıkarmaz */
  var yeSon=null;
  if(edAcik()){var yeGit=git(EN?'/en/editor?yeni=1':'/editor?yeni=1');
    var yeYerinde=function(){var yb=$('#ed-yeni');return !!(yb&&yb.getClientRects().length&&yb.getAttribute('aria-disabled')!=='true'&&!yb.disabled)};
    var ye=oge(T('Yeni Editör projesi','New Editor project'),T('Editör’de boş bir proje açar','Opens a blank project in the Editor'),'eylem',function(){
      if(yeYerinde()){kapat(true);$('#ed-yeni').click();return}
      yeGit()});
    if(ye){ye.es=T('yeni proje video kurgu montaj','new project video edit');if(yeYerinde())ekle(ye);else{ye.cikar=true;yeSon=ye}}}
  /* kaux6: ayar satırı yalnız aramada; secili = şu anki tercih */
  function ayar(o,secili){if(o){o.ara=true;if(secili)o.secili=true}return o}
  var tm=window.ckTema,tmS='';try{tmS=tm&&typeof tm.al==='function'?tm.al():''}catch(e){}
  if(tm&&typeof tm.kaydet==='function')[['acik',T('Açık','Light')],['koyu',T('Koyu','Dark')],['sistem',T('Sistem','System')]].forEach(function(t){
    ekle(ayar(oge(T('Tema: ','Theme: ')+t[1],'','eylem',function(){tm.kaydet(t[0]);kapat()}),tmS===t[0]))});
  var yg=window.ckYogunluk,ygS=null;try{ygS=yg&&typeof yg.sikMi==='function'?!!yg.sikMi():null}catch(e){}
  if(yg&&typeof yg.kaydet==='function')[[false,T('Rahat','Comfortable')],[true,T('Sık','Compact')]].forEach(function(t){
    ekle(ayar(oge(T('Yoğunluk: ','Density: ')+t[1],'','eylem',function(){yg.kaydet(t[0]);kapat()}),ygS===t[0]))});
  var dl=$('#hesap-menu a[hreflang]'),dlO;
  if(dl&&dl.href){dlO=ayar(oge(dl.textContent,T('Dil','Language'),'eylem',git(dl.href),'',dl.getAttribute('lang')||dl.getAttribute('hreflang')));if(dlO)dlO.cikar=true;ekle(dlO)}
  if(yeSon)ekle(yeSon);
  return l;
}

/* puan: Türkçe büyük/küçük + aksan ve ı/i eşitlenir */
function norm(s){s=String(s||'').toLocaleLowerCase('tr');
  if(s.normalize)s=s.normalize('NFD').replace(/[̀-ͯ]/g,'');return s.replace(/ı/g,'i').replace(/\s+/g,' ').trim()}
function sozcuk(s){return s.split(/[^a-z0-9]+/).filter(Boolean)}
/* sözcük başı eşleşmesi; Türkçe ünsüz yumuşaması da sayılır (kuyruk → kuyruğu, kitap → kitabı) */
var YUMUSA={k:'g',p:'b',t:'d',c:'c'};
function basla(x,w){if(x.indexOf(w)===0)return true;var s=w.charAt(w.length-1);
  return w.length>=4&&!!YUMUSA[s]&&x.indexOf(w.slice(0,-1)+YUMUSA[s])===0}
function puan(o,q,qs){
  if(!q)return 0;
  var n=norm(o.ad);
  if(n.indexOf(q)===0)return 0;
  var ns=sozcuk(n);
  if(qs.length&&qs.every(function(w){return ns.some(function(x){return basla(x,w)})}))return 1;
  if(n.indexOf(q)>=0)return 2;
  var a=norm(o.aciklama);
  if(a&&(a.indexOf(q)>=0||(qs.length&&qs.every(function(w){return sozcuk(a).some(function(x){return basla(x,w)})}))))return 3;
  var es=o.es?norm(o.es):'';
  if(es&&qs.length&&qs.every(function(w){return sozcuk(es).some(function(x){return basla(x,w)})}))return 3;
  return -1;
}
return {sayfalar:sayfalar,eylemler:eylemler,puan:puan,norm:norm,sozcuk:sozcuk,GRUP:GRUP};
}};
})();
