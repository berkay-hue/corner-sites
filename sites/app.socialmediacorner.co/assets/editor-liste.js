/* editor-liste.js?v=f3 — SMC Editör UX adım 9 (YOL E9 + E8; I10–I12, I20; O13, O15, O6): proje listesi 2.0 ve "Yeni video" penceresi
   (window.smcEditorListe). editor.js yalnız bağlantı satırlarıyla çağırır: kur(o) → {ciz(kap), yeniAc(tetik, tamam), yokEt()}.
   Sunucu: GET /app/editor satırı { id, ad, surum, updated_at, oran, kapak_varlik, sure } (oran/kapak/süre D1'de json_extract ile; eksikse
   null). Göç yok. Yeniden adlandır = GET /app/editor/:id + PUT { ad, json, surum, created_at } (PUT json ister; iyimser kilit aynı);
   Kopyala = GET + POST /app/editor { ad: "X (kopya)", json } (kotaya sayılır, YOL §6 varsayılanı); Sil = editor.js'in mevcut onaylı
   silme penceresi (#dlg-ed-sil; çöp kutusu E17'de).
   1) O13 satırı: küçük resim (kapak_varlik → Kütüphane küçük resim ucu GET /app/varlik/:id/kucuk, varlik.js blobUrl önbelleği; yoksa ya
      da gelmezse oran şekilli nötr yer tutucu), ad, nötr oran rozeti (ck-rozet), süre (varsa), göreli tarih ("dün 14:05"). Satırın tamamı
      tıklanır: genişletilmiş hedef (Aç düğmesinin ::after'ı satırı örter; iç içe etkileşimli öğe yok); ⋯ menüsü (kit açılır paneli,
      data-ck-acilir-liste) üstte kalır. Küçük resim görünür alana yaklaşınca istenir (IntersectionObserver; yoksa ilk SINIR satır).
   2) ⋯: Yeniden adlandır (#dlg-ed-ad) · Kopyala · Sil. Liste ESIK'i (8) geçince arama (ada göre, istemci; Türkçe büyük/küçük ve
      aksan duyarsız) ve sıralama (ck-seg: Son düzenlenen · Ad) çıkar. En az 2 projede ve arama yokken tepe kart "Kaldığın yerden devam
      et" (en son düzenlenen; büyük küçük resim + sayfanın tek birincili Aç).
   3) O15 saklama satırı: "Projeler sen silene kadar saklanır."
   4) E8 "Yeni video" penceresi (#dlg-ed-yeni): oran ck-seg (9:16 · 4:5 · 1:1 · 16:9; son seçilen hatırlanır) + ad. Ad boşsa proje
      tarih adıyla ("Video · 22 Ara") açılır ve ilk eklenen dosyanın adını alır (adOto, editor.js). Pencere yalnız boş kurgu içindir
      (AI Video kartı yok, §10). İptal edilirse proje açılmaz. Kapanış mantığı 'close' olayına bağlı DEĞİL (Chrome'da Esc sonrası
      ikinci kapanışta olay gelmeyebilir, #1000 notu): yalnız gönderim iş yapar, her açılış durumu sıfırdan kurar.
   Metinler M (tr/en aynı anahtarlar). innerHTML ve satır içi stil yok. Saf işlevler Node testleri için module.exports ile açılır.
   f2 (inceleme): araç satırı (arama + sıralama) tepe kartın üstünde (aramada kart kalkınca girdi sıçramaz); sıralama ck-seg--tam;
   oran/süre aria-label yerine görünmez önek (.sr); gelmeyen küçük resim oturumda yeniden istenmez; 409 metni "Kaydet'e yeniden bas";
   403 varlik (kütüphaneden silinmiş dosya) yeniden adlandırma/kopyalamada anlaşılır neden; pencerelerde odak dönüşü yedeği (Chrome
   Esc'ten sonra close olayını göndermediğinde odak body'de kalmaz).
   f3: içerik f2 ile aynı; ?v yayın öncesi bir kez daha artırıldı (f2 yerel ölçümde çağrıldı). */
(function(kok){
'use strict';
var ESIK=8,SINIR=12,AD_MAX=80,ORANLAR=['9:16','4:5','1:1','16:9'],ORAN_ANAHTAR='smc-ed-oran';
var M={tr:{
  sakla:'Projeler sen silene kadar saklanır.',
  devam_b:'Kaldığın yerden devam et',
  ac:'Aç',
  ac_ad:'Aç: {ad}',
  menu_ad:'Diğer işlemler: {ad}',
  ad_degistir:'Yeniden adlandır',
  kopyala:'Kopyala',
  sil:'Sil',
  ara:'Projelerde ara',
  sirala:'Sırala',
  sira_son:'Son düzenlenen',
  sira_ad:'Ad',
  ara_yok:'“{q}” ile eşleşen proje yok.',
  ara_temizle:'Aramayı temizle',
  ara_sonuc:'{n} proje bulundu.',
  ara_sonuc_1:'1 proje bulundu.',
  sure_on:'süre',
  oran_on:'oran',
  az_once:'az önce',
  bugun:'bugün {s}',
  dun:'dün {s}',
  guncellendi_aria:'son değişiklik {t}',
  adsiz:'Adsız proje',
  tarih_ad:'Video · {t}',
  kopya_ek:' (kopya)',
  kopyalaniyor:'Kopyalanıyor…',
  kopya_ok:'Kopya oluşturuldu: {ad}',
  kaydediliyor:'Kaydediliyor…',
  ad_bos:'Proje adını yaz.',
  ad_ok:'Proje adı değişti: {ad}',
  ad_cakisma:'Bu proje az önce başka yerde değişti. Kaydet\'e yeniden basarsan yeni ad son hâline uygulanır.',
  ad_varlik:'Projedeki bir dosya artık kütüphanende yok, bu yüzden ad değişmedi. Projeyi açıp o klibi sil, sonra yeniden dene.',
  kopya_varlik:'Projedeki bir dosya artık kütüphanende yok, bu yüzden kopyalanamadı. Projeyi açıp o klibi sil, sonra yeniden dene.',
  ornek:'Örnek kipte kayıt ve yükleme yapılmaz.'
},en:{
  sakla:'Projects are kept until you delete them.',
  devam_b:'Pick up where you left off',
  ac:'Open',
  ac_ad:'Open: {ad}',
  menu_ad:'More actions: {ad}',
  ad_degistir:'Rename',
  kopyala:'Duplicate',
  sil:'Delete',
  ara:'Search projects',
  sirala:'Sort',
  sira_son:'Last edited',
  sira_ad:'Name',
  ara_yok:'No projects match “{q}”.',
  ara_temizle:'Clear search',
  ara_sonuc:'{n} projects found.',
  ara_sonuc_1:'1 project found.',
  sure_on:'length',
  oran_on:'aspect ratio',
  az_once:'just now',
  bugun:'today {s}',
  dun:'yesterday {s}',
  guncellendi_aria:'last changed {t}',
  adsiz:'Untitled project',
  tarih_ad:'Video · {t}',
  kopya_ek:' (copy)',
  kopyalaniyor:'Duplicating…',
  kopya_ok:'Copy created: {ad}',
  kaydediliyor:'Saving…',
  ad_bos:'Enter a project name.',
  ad_ok:'Project renamed: {ad}',
  ad_cakisma:'This project just changed somewhere else. Press Save again to apply the new name to its latest version.',
  ad_varlik:'A file in this project is no longer in your library, so the name wasn\'t changed. Open the project, delete that clip, then try again.',
  kopya_varlik:'A file in this project is no longer in your library, so it couldn\'t be duplicated. Open the project, delete that clip, then try again.',
  ornek:'Saving and uploading are off in sample mode.'
}};
function dilAl(dil){return dil==='en'?'en':'tr'}
function metin(dil,k,p){var s=M[dilAl(dil)][k];if(s==null)s=M.tr[k]||'';if(p)s=s.replace(/\{(\w+)\}/g,function(_,a){return p[a]==null?'':String(p[a])});return s}
function yerel(dil){return dilAl(dil)==='en'?'en-GB':'tr-TR'}

/* ---------- saf işlevler ---------- */
/* Sunucu tarihi UTC "YYYY-MM-DD HH:MM:SS" (ISO da kabul) → Date | null */
function tarihCoz(s){
  if(typeof s!=='string')return null;
  var t=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)?new Date(s.replace(' ','T')+'Z'):(/^\d{4}-\d{2}-\d{2}T/.test(s)?new Date(s):null);
  return t&&!isNaN(t.getTime())?t:null;
}
function saatYaz(t,dil){
  try{return new Intl.DateTimeFormat(yerel(dil),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t)}
  catch(_){var h=t.getHours(),m=t.getMinutes();return (h<10?'0':'')+h+':'+(m<10?'0':'')+m}
}
function gunBasi(t){return new Date(t.getFullYear(),t.getMonth(),t.getDate()).getTime()}
/* "şimdi" verilen tarih nesnesi (başka pencereden/realm'den gelen Date de olur: instanceof'a güvenilmez) ya da gerçek saat */
function tarihMi(t){return !!t&&typeof t.getTime==='function'&&!isNaN(t.getTime())}
function simdiAl(s){return tarihMi(s)?s:new Date()}
/* Göreli tarih (yerel saat): 1 dk içinde "az önce"; aynı gün "bugün 14:05"; dün "dün 14:05"; son 6 gün "Pazartesi 14:05";
   aynı yıl "18 Ara"; daha eski "18 Ara 2025". Gelecek (saat kayması) bugün gibi yazılır. */
function goreli(t,simdi,dil){
  if(!tarihMi(t))return '';
  simdi=simdiAl(simdi);
  var fark=simdi.getTime()-t.getTime(),gun=Math.round((gunBasi(simdi)-gunBasi(t))/864e5),s=saatYaz(t,dil);
  if(fark>=-6e4&&fark<6e4)return metin(dil,'az_once');
  if(gun<=0)return metin(dil,'bugun',{s:s});
  if(gun===1)return metin(dil,'dun',{s:s});
  try{
    if(gun<7)return new Intl.DateTimeFormat(yerel(dil),{weekday:'long'}).format(t)+' '+s;
    var o={day:'numeric',month:'short'};if(t.getFullYear()!==simdi.getFullYear())o.year='numeric';
    return new Intl.DateTimeFormat(yerel(dil),o).format(t);
  }catch(_){return t.toISOString().slice(0,10)}
}
/* Süre (sn) → "0:12", "1:02", "1:02:03"; null/0/geçersiz → '' (0'dan büyük ama 1 sn altı "0:01") */
function sureYaz(sn){
  if(typeof sn!=='number'||!isFinite(sn)||sn<=0)return '';
  var t=Math.max(1,Math.round(sn)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;
  return (h?h+':'+(m<10?'0':''):'')+m+':'+(s<10?'0':'')+s;
}
function oranGecerli(o){return ORANLAR.indexOf(o)>=0?o:null}
/* Arama karşılaştırması: Türkçe küçük harf, aksan yok (ş→s, ö→o, ı→i, İ→i), boşluklar tek */
function aramaNorm(s){
  s=String(s==null?'':s);
  s=s.toLocaleLowerCase('tr');
  s=s.replace(/ı/g,'i');
  try{s=s.normalize('NFD')}catch(_){}
  return s.replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
}
function adAl(p,dil){return p&&typeof p.ad==='string'&&p.ad?p.ad:metin(dil,'adsiz')}
function suz(liste,q,dil){
  var n=aramaNorm(q);if(!Array.isArray(liste))return [];if(!n)return liste.slice();
  return liste.filter(function(p){return aramaNorm(adAl(p,dil)).indexOf(n)>=0});
}
function zaman(p){var t=tarihCoz(p&&p.updated_at);return t?t.getTime():0}
function sonSirasi(a,b){return zaman(b)-zaman(a)||(Number(b&&b.id)||0)-(Number(a&&a.id)||0)}
/* kip 'son' (son düzenlenen önce; eşitse yeni id önce) | 'ad' (dile göre harf sırası, sayılar doğal; eşitse son düzenlenen) — yeni dizi */
function sirala(liste,kip,dil){
  var l=Array.isArray(liste)?liste.slice():[];
  if(kip!=='ad')return l.sort(sonSirasi);
  var K=null;try{K=new Intl.Collator(dilAl(dil)==='en'?'en':'tr',{sensitivity:'base',numeric:true})}catch(_){K=null}
  return l.sort(function(a,b){var x=adAl(a,dil),y=adAl(b,dil);return (K?K.compare(x,y):(x<y?-1:x>y?1:0))||sonSirasi(a,b)});
}
/* Tepe kart: en son düzenlenen proje; en az 2 projede (tek projede satırın kendisi yeter) */
function tepe(liste){
  if(!Array.isArray(liste)||liste.length<2)return null;
  return liste.slice().sort(sonSirasi)[0]||null;
}
function aramaGerek(liste){return Array.isArray(liste)&&liste.length>ESIK}
function kes(s,n){var a=Array.from(String(s));return a.length>n?a.slice(0,n).join('').trim():String(s)}
/* "Video · 22 Ara" (EN "Video · 22 Dec"); proje adı en çok 80 karakter */
function tarihAd(simdi,dil){
  simdi=simdiAl(simdi);var t;
  try{t=new Intl.DateTimeFormat(yerel(dil),{day:'numeric',month:'short'}).format(simdi).replace(/\.$/,'')}catch(_){t=simdi.toISOString().slice(0,10)}
  return kes(metin(dil,'tarih_ad',{t:t}),AD_MAX);
}
/* Dosya adından proje adı: uzantı, denetim karakterleri ve fazla boşluk atılır; en çok 80; boşsa '' */
function dosyaAd(ad){
  var s=String(ad==null?'':ad).replace(/[\u0000-\u001f\u007f]/g,' ').trim();
  s=s.replace(/\.[A-Za-z0-9]{1,5}$/,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
  return s?kes(s,AD_MAX):'';
}
/* "X (kopya)" en çok 80 karakter: ek korunur, ad kısaltılır */
function kopyaAd(ad,dil){
  var ek=metin(dil,'kopya_ek'),taban=String(ad==null?'':ad).trim()||metin(dil,'adsiz');
  return kes(taban,AD_MAX-Array.from(ek).length)+ek;
}
function adGecerli(ad){var s=typeof ad==='string'?ad.trim():'';return s&&Array.from(s).length<=AD_MAX?s:null}
/* Satırın görünen/okunan meta parçaları (sıra: oran, süre, tarih) */
function meta(p,dil,simdi){
  var o=oranGecerli(p&&p.oran),s=sureYaz(p&&p.sure),t=tarihCoz(p&&p.updated_at);
  return {oran:o,sure:s,tarih:t?goreli(t,simdi,dil):'',iso:t?t.toISOString():''};
}
function sonOranOku(depo){try{var v=depo&&depo.getItem(ORAN_ANAHTAR);return oranGecerli(v)||ORANLAR[0]}catch(_){return ORANLAR[0]}}
function sonOranYaz(depo,o){try{if(depo&&oranGecerli(o))depo.setItem(ORAN_ANAHTAR,o)}catch(_){}}

/* ---------- DOM ---------- */
var NS='http://www.w3.org/2000/svg';
var IKON={
  menu:['M5 12h.01','M12 12h.01','M19 12h.01'],
  film:['M4 5h16v14H4z','M8 5v14','M16 5v14','M4 9h4','M4 15h4','M16 9h4','M16 15h4']
};
function kur(o){
  o=o||{};
  var d=o.belge||kok.document,dil=dilAl(o.dil),T=function(k,p){return metin(dil,k,p)};
  var simdi=typeof o.simdi==='function'?o.simdi:function(){return new Date()};
  var depo=null;try{depo=o.depo!==undefined?o.depo:kok.localStorage}catch(_){depo=null}
  var durum={q:'',kip:'son'},kap=null,gozcu=null,ad={p:null},yeniTamam=null,sira=0,iz={},kYok={};   // kYok: bu oturumda gelmeyen küçük resim id'leri (404 / silinmiş kapak; her aramada yeniden istenmez)
  function el(tag,cls,txt,ozn){
    var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
    if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
    return x;
  }
  function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
  function ikon(ad,cls){
    if(typeof d.createElementNS!=='function')return el('span',cls||'');
    var s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
    s.setAttribute('class','ed-ikon'+(cls?' '+cls:''));
    (IKON[ad]||[]).forEach(function(p){var y=d.createElementNS(NS,'path');y.setAttribute('d',p);s.appendChild(y)});
    return s;
  }
  function temizle(x){while(x&&x.firstChild)x.removeChild(x.firstChild)}
  function liste(){var l=typeof o.liste==='function'?o.liste():null;return Array.isArray(l)?l:[]}
  function listeYaz(l){if(typeof o.listeYaz==='function')o.listeYaz(l)}
  function duyur(m){if(typeof o.duyur==='function')o.duyur(m)}
  function bildir(m,t){if(typeof o.bildir==='function')o.bildir(m,t)}
  function suren(b,m){return typeof o.surenKur==='function'?o.surenKur(b,m):function(){}}
  function istek(y,m,g){return typeof o.istek==='function'?Promise.resolve(o.istek(y,m,g)):Promise.resolve({_s:0})}

  /* ---- küçük resim: görünür alana yaklaşınca (yoksa ilk SINIR satır) ---- */
  function kucukYukle(kutu){
    var id=Number(kutu.getAttribute('data-kapak'));if(!id||kYok[id]||kutu.hasAttribute('data-istendi'))return;
    kutu.setAttribute('data-istendi','');
    var p=null;try{p=typeof o.kucukUrl==='function'?o.kucukUrl(id):null}catch(_){p=null}
    if(!p||typeof p.then!=='function')return;
    p.then(function(u){
      if(!u){kYok[id]=1;return}
      if(!kutu.isConnected&&kutu.isConnected!==undefined)return;
      var ic=kutu.firstChild,im=el('img','ed-pl-kucuk-img',null,{alt:'',decoding:'async'});
      im.addEventListener('load',function(){if(ic)ic.classList.add('ed-pl-kucuk-i--resim')});
      im.addEventListener('error',function(){kYok[id]=1;if(im.parentNode)im.parentNode.removeChild(im)});
      im.src=u;if(ic)ic.appendChild(im);
    },function(){kYok[id]=1});
  }
  function gozle(kutular){
    if(gozcu){try{gozcu.disconnect()}catch(_){}gozcu=null}
    var IO=kok.IntersectionObserver;
    if(typeof IO==='function'){
      try{
        gozcu=new IO(function(g){g.forEach(function(x){if(x.isIntersecting){kucukYukle(x.target);try{gozcu.unobserve(x.target)}catch(_){}}})},{rootMargin:'200px 0px'});
        kutular.forEach(function(k){gozcu.observe(k)});return;
      }catch(_){gozcu=null}
    }
    kutular.slice(0,SINIR).forEach(kucukYukle);
  }
  /* Küçük resim kutusu: oran şekilli iç kutu (yer tutucu simge; resim gelince üstüne) */
  function kucukKur(p,cls){
    var oran=oranGecerli(p.oran),k=el('span','ed-pl-kucuk'+(cls?' '+cls:''),null,{'aria-hidden':'true','data-oran':oran||''});
    var ic=el('span','ed-pl-kucuk-i');ic.appendChild(ikon('film','ed-pl-kucuk-yer'));k.appendChild(ic);
    var id=Number(p.kapak_varlik);if(Number.isSafeInteger(id)&&id>0&&!o.ornek)k.setAttribute('data-kapak',String(id));
    return k;
  }
  function metaKur(p,id){
    var m=meta(p,dil,simdi()),k=el('span','ince ed-pl-meta',null,{id:id});
    var parca=[];
    // oran/süre: genel span'a aria-label verilmez (adlandırma yasak); ekran okuyucu için görünmez önek (kabuk .sr)
    function onekli(cls,on,deger){var x=el('span',cls);x.appendChild(el('span','sr',on+' '));x.appendChild(d.createTextNode(deger));return x}
    if(m.oran)parca.push(onekli('ck-rozet ed-pl-oran',T('oran_on'),m.oran));
    if(m.sure)parca.push(onekli('ed-pl-sure',T('sure_on'),m.sure));
    if(m.tarih){var t=el('time','ed-pl-tarih',m.tarih,{datetime:m.iso,'aria-label':T('guncellendi_aria',{t:m.tarih})});parca.push(t)}
    parca.forEach(function(x,i){if(i)k.appendChild(el('span','ed-pl-ayrac',' · ',{'aria-hidden':'true'}));k.appendChild(x)});
    return k;
  }
  function menuKur(p,ad){
    var n=++sira,k=el('div','ck-acilir ed-pl-menu-k');
    var b=dugme('btn btn-metin btn-kucuk ed-pl-menu',null,{'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'ed-pl-m-'+n,'aria-label':T('menu_ad',{ad:ad})});
    b.appendChild(ikon('menu'));
    var pn=el('div','ck-acilir__panel ed-pl-menu-p',null,{id:'ed-pl-m-'+n});pn.hidden=true;
    var ul=el('ul','ck-acilir__liste',null,{'aria-label':T('menu_ad',{ad:ad})});
    function oge(m,cls,fn,dlg){
      var x=dugme('ck-acilir__oge'+(cls?' '+cls:''),m,dlg?{'aria-haspopup':'dialog'}:null);
      x.addEventListener('click',function(){
        if(dlg&&b.getAttribute('aria-expanded')==='true')b.click();   // pencere açan öğede kit paneli açık bırakır: kapat, odak dönüşü ⋯'ye
        else if(!dlg)b.focus();   // kit paneli odak geri vermeden kapatır (panelKapat(false)); gizlenen öğeden odak düşmesin
        fn(b);
      });
      var li=el('li');li.appendChild(x);ul.appendChild(li);return x;
    }
    oge(T('ad_degistir'),'ed-pl-m-ad',function(t){adAc(p,t)},true);
    oge(T('kopyala'),'ed-pl-m-kopya',function(t){kopyala(p,t)},false);
    oge(T('sil'),'ck-acilir__oge--tehlike ed-pl-m-sil',function(t){if(typeof o.sil==='function')o.sil(p,t)},true);
    pn.appendChild(ul);k.appendChild(b);k.appendChild(pn);
    return k;
  }
  /* O13 satırı: [küçük resim] [ad + meta] [Aç · ⋯]; Aç'ın ::after'ı satırı örter (genişletilmiş hedef) */
  function satirKur(p){
    var ad=adAl(p,dil),n=++sira,li=el('li','ed-proje-satir ed-pl-satir',null,{'data-id':String(p.id)});
    li.appendChild(kucukKur(p));
    var m=el('div','ed-proje-metin');
    m.appendChild(el('span','ed-proje-ad',ad));m.appendChild(metaKur(p,'ed-pl-meta-'+n));li.appendChild(m);
    var e=el('div','ed-proje-eylem ed-pl-eylem');
    var acB=dugme('btn btn-cizgi btn-kucuk ed-pl-ac',T('ac'),{'aria-label':T('ac_ad',{ad:ad}),'aria-describedby':'ed-pl-meta-'+n});
    acB.addEventListener('click',function(){if(typeof o.ac==='function')o.ac(p,acB)});
    e.appendChild(acB);e.appendChild(menuKur(p,ad));li.appendChild(e);
    return li;
  }
  /* Tepe kart: büyük küçük resim + "Kaldığın yerden devam et" + ad + meta + birincil Aç (sayfanın tek birincili) */
  function devamKur(p){
    var ad=adAl(p,dil),n=++sira,k=el('section','ed-pl-devam',null,{'aria-labelledby':'ed-pl-devam-b','data-id':String(p.id)});
    k.appendChild(kucukKur(p,'ed-pl-kucuk--buyuk'));
    var m=el('div','ed-pl-devam-metin');
    m.appendChild(el('h3','ed-pl-devam-b',T('devam_b'),{id:'ed-pl-devam-b'}));
    m.appendChild(el('p','ed-pl-devam-ad',ad));
    var mt=metaKur(p,'ed-pl-meta-'+n);m.appendChild(mt);
    var acB=dugme('btn btn-ana ed-pl-ac ed-pl-devam-ac',T('ac'),{'aria-label':T('ac_ad',{ad:ad}),'aria-describedby':'ed-pl-meta-'+n,'data-birincil':''});
    acB.addEventListener('click',function(){if(typeof o.ac==='function')o.ac(p,acB)});
    m.appendChild(acB);k.appendChild(m);
    return k;
  }
  /* Araç satırı (ESIK üstü): arama + sıralama. Bir kez kurulur; yazarken yalnız satırlar yeniden çizilir (odak girdide kalır). */
  function aracKur(){
    var k=el('div','ed-pl-arac');
    var a=el('div','alan-k ed-pl-ara');
    a.appendChild(el('label','etiket',T('ara'),{'for':'ed-pl-ara'}));
    var i=el('input','kutu',null,{type:'search',id:'ed-pl-ara',maxlength:String(AD_MAX),autocomplete:'off',spellcheck:'false',enterkeyhint:'search'});
    i.value=durum.q;a.appendChild(i);k.appendChild(a);
    var s=el('div','ed-pl-sirala');
    s.appendChild(el('span','etiket',T('sirala'),{id:'ed-pl-sirala-b'}));
    var g=el('div','ck-seg ck-seg--tam ed-pl-seg',null,{role:'radiogroup','aria-labelledby':'ed-pl-sirala-b',id:'ed-pl-sirala'});
    [['son',T('sira_son')],['ad',T('sira_ad')]].forEach(function(x){
      var b=dugme('',x[1],{role:'radio','aria-checked':x[0]===durum.kip?'true':'false','data-deger':x[0]});b.tabIndex=x[0]===durum.kip?0:-1;g.appendChild(b);
    });
    s.appendChild(g);k.appendChild(s);
    var zz=0;
    i.addEventListener('input',function(){
      if(zz&&kok.clearTimeout)kok.clearTimeout(zz);
      var f=function(){zz=0;durum.q=i.value;satirlar(true)};
      if(kok.setTimeout)zz=kok.setTimeout(f,120);else f();
    });
    i.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&i.value){ev.preventDefault();i.value='';durum.q='';satirlar(true)}});
    function sec(v){if(v!=='ad'&&v!=='son')return;if(v===durum.kip)return;durum.kip=v;satirlar(false)}
    g.addEventListener('ck-secim',function(ev){sec(ev&&ev.detail&&ev.detail.deger)});
    if(!(kok.ck&&typeof kok.ck.baslat==='function'))g.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('[role="radio"]'):null;if(!b)return;
      Array.prototype.forEach.call(g.querySelectorAll('[role="radio"]'),function(x){x.setAttribute('aria-checked',x===b?'true':'false');x.tabIndex=x===b?0:-1});
      sec(b.getAttribute('data-deger'));
    });
    return {k:k,i:i};
  }
  /* kap = {bol, bas, ul, durum, yeniB} (editor.js listeGoster). Her liste çiziminde çağrılır. */
  function ciz(k){
    if(!k||!k.ul||!k.bol)return;
    if(!kap||kap.bol!==k.bol){kap=k;iz={}}
    var l=liste(),bos=!l.length;
    // O15 saklama satırı (projeler varken; başlık satırının hemen altında)
    if(!iz.sakla){iz.sakla=el('p','ince ed-pl-sakla',T('sakla'));k.bol.insertBefore(iz.sakla,k.bas.nextSibling)}
    iz.sakla.hidden=bos;
    if(aramaGerek(l)){
      if(!iz.arac){iz.arac=aracKur();k.bol.insertBefore(iz.arac.k,k.ul);if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(iz.arac.k)}
    }else{
      if(iz.arac){if(iz.arac.k.parentNode)iz.arac.k.parentNode.removeChild(iz.arac.k);iz.arac=null}
      durum.q='';
    }
    satirlar(false);
  }
  function satirlar(arama){
    var k=kap;if(!k)return;
    var l=liste(),q=aramaGerek(l)?durum.q:'',goster=sirala(suz(l,q,dil),durum.kip,dil);
    // tepe kart: ≥2 proje ve arama yokken (arama sonuçları öne çıksın). Araç satırının ALTINDA, listenin hemen üstünde: aramada
    // kart kalkınca arama kutusu yerinden oynamaz (inceleme: kart üstteyken ilk harfte girdi 100–150 px yukarı sıçrıyordu)
    if(iz.devam&&iz.devam.parentNode)iz.devam.parentNode.removeChild(iz.devam);iz.devam=null;
    var tp=aramaNorm(q)?null:tepe(l);
    if(tp){iz.devam=devamKur(tp);k.bol.insertBefore(iz.devam,k.ul)}
    temizle(k.ul);
    var kutular=[];
    if(iz.devam){var kd=iz.devam.querySelector?iz.devam.querySelector('[data-kapak]'):null;if(kd)kutular.push(kd)}
    goster.forEach(function(p){var li=satirKur(p);k.ul.appendChild(li);var kb=li.firstChild;if(kb&&kb.hasAttribute('data-kapak'))kutular.push(kb)});
    if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(k.ul);
    // arama boş sonuç: neden + tek eylem (Aramayı temizle)
    if(iz.yok&&iz.yok.parentNode)iz.yok.parentNode.removeChild(iz.yok);iz.yok=null;
    if(q&&aramaNorm(q)&&!goster.length){
      var y=el('div','ed-pl-yok');y.appendChild(el('p','ed-pl-yok-m',T('ara_yok',{q:kes(q.trim(),40)})));
      var tb=dugme('btn btn-cizgi btn-kucuk ed-pl-yok-temizle',T('ara_temizle'));
      tb.addEventListener('click',function(){durum.q='';if(iz.arac){iz.arac.i.value='';iz.arac.i.focus()}satirlar(true)});
      y.appendChild(tb);k.bol.insertBefore(y,k.ul.nextSibling);iz.yok=y;
    }
    // sonuç sayısı yalnız duyurulur (#ed-durum yüklendikten sonra görünür metin; boş sonuç zaten .ed-pl-yok'ta yazılı)
    if(arama&&aramaNorm(q))duyur(goster.length===1?T('ara_sonuc_1'):goster.length?T('ara_sonuc',{n:goster.length}):T('ara_yok',{q:kes(q.trim(),40)}));
    gozle(kutular);
    if(typeof o.kucukBirak==='function'){var ids=[];kutular.forEach(function(x){ids.push(Number(x.getAttribute('data-kapak')))});try{o.kucukBirak(ids)}catch(_){}}
    if(typeof kok.smcBirincil==='function')kok.smcBirincil();
  }
  function satirOdak(id){
    if(!kap||!kap.ul||typeof kap.ul.querySelector!=='function')return;
    var b=kap.ul.querySelector('[data-id="'+id+'"] .ed-pl-ac');if(b&&typeof b.focus==='function')b.focus();
  }

  /* ---- Kopyala: GET (json) + POST { ad: "X (kopya)", json } (kotaya sayılır) ---- */
  function kopyala(p,tetik){
    if(o.ornek){bildir(T('ornek'),'bilgi');return}
    if(tetik&&typeof o.bosMu==='function'&&o.bosMu(tetik))return;
    var bitir=tetik?suren(tetik,T('kopyalaniyor')):function(){};
    istek('/app/editor/'+p.id,'GET').then(function(j){
      if(!(j&&j._s===200&&j.proje&&j.proje.json))return j;
      return istek('/app/editor','POST',{ad:kopyaAd(adAl(j.proje,dil),dil),json:j.proje.json});
    }).then(function(j){
      bitir();
      if(j&&j._s===200&&j.proje&&j.proje.id){
        var y={id:j.proje.id,ad:j.proje.ad,surum:j.proje.surum,updated_at:j.proje.updated_at,created_at:j.proje.created_at,oran:p.oran,kapak_varlik:p.kapak_varlik,sure:p.sure};
        listeYaz([y].concat(liste()));
        var m=T('kopya_ok',{ad:y.ad});bildir(m,'ok');duyur(m);satirOdak(y.id);return;
      }
      if(j&&j._s===404){listeYaz(liste().filter(function(x){return x.id!==p.id}))}
      // PUT/POST json'u yeniden denetler (varlikDenetle): kütüphaneden silinmiş dosyalı proje kopyalanamaz → nedeni ve yolu yazılır
      if(j&&j._s===403&&j.error==='varlik'){bildir(T('kopya_varlik'),'hata');return}
      if(typeof o.hataBildir==='function')o.hataBildir(j||{});
    },function(){bitir();if(typeof o.hataBildir==='function')o.hataBildir({})});
  }

  /* ---- odak dönüşü yedeği (iki pencere) ----
     Chrome bazen Esc'ten sonra 'close' olayını hiç göndermez (#1000 notu; boş listede ?yeni=1 + Esc'te ölçüldü) → kabuğun close
     dinleyicisi çalışmaz, odak body'ye düşer. Esc (cancel) ve pencere içi tıklamadan sonraki görevde pencere kapandıysa ve odak
     body'de / pencerenin içindeyse tetiğe döner (görünmüyorsa boş durum eylemi, "Yeni proje", "Projeler" başlığı). close olayı da
     gelirse kabuk aynı tetiğe verir (çakışma yok). Mantık close olayına bağlı değil. */
  var donT={},DONUS_YEDEK=['.ed-dp-bos-eylem','#ed-yeni','#ed-liste-b'];
  function donusVer(dlg){
    if(!dlg||dlg.open)return;
    var ae=d.activeElement;
    if(ae&&ae!==d.body&&ae!==d.documentElement&&ae.isConnected!==false&&!(typeof dlg.contains==='function'&&dlg.contains(ae)))return;
    var t=donT[dlg.id]||null;
    if(kok.ckOdak&&typeof kok.ckOdak.geriVer==='function'){kok.ckOdak.geriVer(t,DONUS_YEDEK);return}
    if(t&&t.isConnected!==false&&!t.hidden&&typeof t.focus==='function'){t.focus();return}
    for(var i=0;i<DONUS_YEDEK.length;i++){var x=d.querySelector?d.querySelector(DONUS_YEDEK[i]):null;if(x&&!x.hidden&&typeof x.focus==='function'){x.focus();return}}
  }
  function donusYedek(dlg){
    if(!dlg||typeof dlg.addEventListener!=='function')return;
    var bak=function(){if(kok.setTimeout)kok.setTimeout(function(){donusVer(dlg)},0);else donusVer(dlg)};
    dlg.addEventListener('cancel',bak);dlg.addEventListener('click',bak);
  }

  /* ---- Yeniden adlandır: #dlg-ed-ad ---- */
  var adDlg=d.getElementById?d.getElementById('dlg-ed-ad'):null,adForm=d.getElementById?d.getElementById('ed-ad-form'):null;
  var adGir=d.getElementById?d.getElementById('ed-ad-yeni'):null,adHata=d.getElementById?d.getElementById('ed-ad-yeni-hata'):null;
  var adKaydet=d.getElementById?d.getElementById('ed-ad-kaydet'):null,adUyari=d.getElementById?d.getElementById('ed-ad-uyari'):null;
  function adHataYaz(m){
    if(!adGir||!adHata)return;adHata.textContent=m||'';
    if(m)adGir.setAttribute('aria-invalid','true');else adGir.removeAttribute('aria-invalid');
  }
  function adUyariYaz(j){
    if(!adUyari)return;
    if(!j){adUyari.hidden=true;temizle(adUyari);return}
    var m=j._s===409?T('ad_cakisma'):j._s===403&&j.error==='varlik'?T('ad_varlik'):(typeof o.hataMetin==='function'?o.hataMetin(j):'');
    if(typeof o.durumYaz==='function')o.durumYaz(adUyari,'hata',m,typeof o.hataKod==='function'?o.hataKod(j):'',null,{satir:true});
    else adUyari.textContent=m;
    adUyari.hidden=false;
  }
  function adAc(p,tetik){
    if(!adDlg||!adGir){return}
    ad.p=p;adGir.value=adAl(p,dil);adHataYaz('');adUyariYaz(null);donT[adDlg.id]=tetik||null;
    if(typeof o.dlgAc==='function')o.dlgAc(adDlg,tetik);else if(typeof adDlg.showModal==='function')adDlg.showModal();
    try{adGir.focus();adGir.select()}catch(_){}
  }
  function adGonder(ev){
    if(ev&&ev.preventDefault)ev.preventDefault();
    var p=ad.p;if(!p||!adDlg||!adDlg.open)return;
    var y=adGecerli(adGir.value);
    if(!y){adHataYaz(T('ad_bos'));try{adGir.focus()}catch(_){}return}
    adHataYaz('');adUyariYaz(null);
    if(y===adAl(p,dil)&&p.ad){adDlg.close();return}
    if(o.ornek){adDlg.close();bildir(T('ornek'),'bilgi');return}
    if(adKaydet&&typeof o.bosMu==='function'&&o.bosMu(adKaydet))return;
    var bitir=adKaydet?suren(adKaydet,T('kaydediliyor')):function(){};
    istek('/app/editor/'+p.id,'GET').then(function(j){
      if(!(j&&j._s===200&&j.proje&&j.proje.json))return j;
      var g={ad:y,json:j.proje.json,surum:j.proje.surum};if(typeof j.proje.created_at==='string')g.created_at=j.proje.created_at;
      return istek('/app/editor/'+p.id,'PUT',g);
    }).then(function(j){
      bitir();
      if(ad.p!==p)return;
      if(j&&j._s===200&&j.proje){
        ad.p=null;adDlg.close();
        listeYaz(liste().map(function(x){if(x.id!==p.id)return x;var z={};for(var a in x)if(Object.prototype.hasOwnProperty.call(x,a))z[a]=x[a];
          z.ad=typeof j.proje.ad==='string'?j.proje.ad:y;if(j.proje.surum)z.surum=j.proje.surum;if(j.proje.updated_at)z.updated_at=j.proje.updated_at;return z}));
        duyur(T('ad_ok',{ad:y}));satirOdak(p.id);return;
      }
      if(j&&j._s===404){ad.p=null;adDlg.close();listeYaz(liste().filter(function(x){return x.id!==p.id}));if(typeof o.hataBildir==='function')o.hataBildir(j);return}
      if(j&&(j._s===401||(j._s===403&&j.error!=='varlik'))){ad.p=null;adDlg.close();if(typeof o.hataBildir==='function')o.hataBildir(j);return}
      adUyariYaz(j||{});
    },function(){bitir();adUyariYaz({})});
  }
  if(adForm)adForm.addEventListener('submit',adGonder);
  donusYedek(adDlg);
  if(adGir)adGir.addEventListener('input',function(){if(adGir.hasAttribute('aria-invalid')&&adGecerli(adGir.value))adHataYaz('')});

  /* ---- E8 Yeni video penceresi: #dlg-ed-yeni ---- */
  var yDlg=d.getElementById?d.getElementById('dlg-ed-yeni'):null,yForm=d.getElementById?d.getElementById('ed-yeni-form'):null;
  var yAd=d.getElementById?d.getElementById('ed-yeni-ad'):null,ySeg=d.getElementById?d.getElementById('ed-yeni-oran'):null;
  function segDeger(){
    var b=ySeg&&typeof ySeg.querySelector==='function'?ySeg.querySelector('[aria-checked="true"]'):null;
    return oranGecerli(b&&b.getAttribute('data-deger'))||ORANLAR[0];
  }
  function segYaz(v){
    if(!ySeg||typeof ySeg.querySelectorAll!=='function')return;
    Array.prototype.forEach.call(ySeg.querySelectorAll('[role="radio"]'),function(x){var s=x.getAttribute('data-deger')===v;x.setAttribute('aria-checked',s?'true':'false');x.tabIndex=s?0:-1});
  }
  if(ySeg&&!(kok.ck&&typeof kok.ck.baslat==='function'))ySeg.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[role="radio"]'):null;if(b)segYaz(b.getAttribute('data-deger'));
  });
  /* tetik: odak dönüşü; tamam({oran, ad, adOto}) yalnız "Oluştur"da çağrılır. Pencere yoksa (eski sayfa) hemen varsayılanla. */
  function yeniAc(tetik,tamam){
    var simd=simdi();
    if(!yDlg||!yForm){if(typeof tamam==='function')tamam({oran:sonOranOku(depo),ad:tarihAd(simd,dil),adOto:true});return}
    yeniTamam=typeof tamam==='function'?tamam:null;donT[yDlg.id]=tetik||null;
    if(yAd){yAd.value='';yAd.setAttribute('placeholder',tarihAd(simd,dil))}
    segYaz(sonOranOku(depo));
    if(yDlg.open)return;
    if(typeof o.dlgAc==='function')o.dlgAc(yDlg,tetik);else if(typeof yDlg.showModal==='function')yDlg.showModal();
    var sb=ySeg&&typeof ySeg.querySelector==='function'?ySeg.querySelector('[aria-checked="true"]'):null;
    if(sb&&typeof sb.focus==='function')sb.focus();
  }
  function yeniGonder(ev){
    if(ev&&ev.preventDefault)ev.preventDefault();
    if(!yDlg||!yDlg.open)return;
    var oran=segDeger(),yazili=yAd?adGecerli(yAd.value):null,f=yeniTamam;
    sonOranYaz(depo,oran);
    yeniTamam=null;yDlg.close();
    if(typeof f==='function')f({oran:oran,ad:yazili||tarihAd(simdi(),dil),adOto:!yazili});
  }
  if(yForm)yForm.addEventListener('submit',yeniGonder);
  donusYedek(yDlg);
  function yokEt(){if(gozcu){try{gozcu.disconnect()}catch(_){}gozcu=null}kap=null;iz={}}
  return {ciz:ciz,yeniAc:yeniAc,yokEt:yokEt,sonOran:function(){return sonOranOku(depo)},tarihAd:function(){return tarihAd(simdi(),dil)},dosyaAd:dosyaAd,_durum:durum};
}

var API={ESIK:ESIK,SINIR:SINIR,ORANLAR:ORANLAR,ORAN_ANAHTAR:ORAN_ANAHTAR,M:M,metin:metin,tarihCoz:tarihCoz,goreli:goreli,sureYaz:sureYaz,aramaNorm:aramaNorm,
  suz:suz,sirala:sirala,tepe:tepe,aramaGerek:aramaGerek,tarihAd:tarihAd,dosyaAd:dosyaAd,kopyaAd:kopyaAd,adGecerli:adGecerli,meta:meta,
  sonOranOku:sonOranOku,sonOranYaz:sonOranYaz,kur:kur};
kok.smcEditorListe=API;
if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
