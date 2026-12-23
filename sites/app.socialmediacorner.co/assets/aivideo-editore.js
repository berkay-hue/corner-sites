/* aivideo-editore.js?v=f5 — E1r (UX-PLAN §10.1 m4): AI Video → Editör aktarımı, "Editör’de düzenle" (window.SmcAvEditore).
   UX bölüm 12 (DIS D09-2/3): ürün adları özel ad, TR ekler tipografik kesme işaretiyle tek kuralda (Editör’de, Editör’e, Kütüphane’ye);
   proje belgesine kaynak işareti (kaynak:'aivideo'; Editör listesinde "AI Video’dan aktarıldı" rozeti E7 editor.js'te bundan okunur).
   Pencere birincili mürekkep ck-btn--birincil KALIR (amber yalnız sayfanın tek data-ck-birincil'inde; avux/edux ayıklandı).
   Önceden bir aktarma yolu yoktu; en küçük güvenli aktarma: dışa aktarılan video (cihazda üretilir) Kütüphane'ye yüklenir
   (varlik.js yukle), her sahne o videonun kendi aralığı olarak ayrı bir klip olur (sahne sırası ve süresi korunur), oran aynen
   geçer (4:5 dahil; sunucu EDITOR_ORAN), POST /app/editor yeni proje açar ve /editor?proje=<id> açılır. AI Video taslağı
   değişmez: yalnız dışa aktarılan filmin kopyası okunur. Videoya işlenen alanlar (sahne yazısı ve medya, animasyon, geçiş,
   stil, ses) Editör'de ayrı düzenlenemez; bu, aktarımdan ÖNCE onay penceresinde açıkça yazılır.
   Durum: smcHak.editor {acik, kilit} (hak-cip.js, olay smc:editor; yedek sessionStorage smc-editor '1' | 'k').
   acik → düğme; kilit → fiyat sayfasına giden bağlantı + "Pro" rozeti; ikisi de değil → gizli.
   Saf işlevler (editorJson, sahneMetni, adYap) DOM'suz; Node testi require eder ve sunucu projeDogrula'dan geçirir.
   Güvenlik: DOM yalnız createElement/textContent/setAttribute; jeton yalnız Authorization başlığında; yanıt metni ekrana çıkmaz. */
(function(kok){
'use strict';
var ORAN=['9:16','4:5','1:1','16:9'],KAYNAK='aivideo',KLIP_MAX=200,AD_MAX=80,ETIKET_MAX=120,MIN_SURE=0.1,JSON_MAX=60000;
function sayi(v){return typeof v==='number'&&isFinite(v)}
function yuvarla(t){return Math.round(t*1000)/1000}
function kisalt(s,n){var a=Array.from(String(s==null?'':s).replace(/\s+/g,' ').trim());return a.length>n?a.slice(0,n-1).join('').trim()+'…':a.join('')}
/* Sahnenin yazısı (satırlar birleşik, en çok 120 karakter). Tam "varlik:<n>" olamaz: sunucu JSON'daki her böyle dizgeyi sahiplik denetimine sokar. */
function sahneMetni(s){var x=s&&Array.isArray(s.satirlar)?s.satirlar.filter(function(t){return typeof t==='string'}).join(' '):'';var m=kisalt(x,ETIKET_MAX);return /^varlik:\d+$/.test(m)?'':m}
function adYap(baslik,yedek){var s=kisalt(baslik,AD_MAX);return s&&!/^varlik:\d+$/.test(s)?s:yedek}
/* editorJson(film, oran, varlikId, sureSn, kareler, fps) → {surum:1, oran, kip:'kapla', kaynak:'aivideo', klipler:[…]} ya da null.
   kaynak üst düzey bilgi alanı (klip kaynak'ı 'varlik:<n>' değil; sunucu projeDogrula bilinmeyen alanı korur, sahiplik denetimine girmez).
   kareler = SmcAvSema.sahneKareleri(film, fps) ([{bas, kare}]). Klip i = videonun [bas, bit) aralığı (saniye, ms yuvarlama);
   son klip videonun sonuna uzar, video kısa kaldıysa aralıklar sureSn'e kırpılır; 0.1 sn'den kısa kalan sahne bir öncekine
   katılır (Editör en kısa klip MIN_SURE). Klipte sahne (1'den) ve etiket (sahne yazısı) bilgi alanlarıdır; sunucu korur. */
function editorJson(film,oran,varlikId,sureSn,kareler,fps){
  if(!film||!Array.isArray(film.sahneler)||!film.sahneler.length||ORAN.indexOf(oran)<0)return null;
  if(!(Number.isSafeInteger(varlikId)&&varlikId>0&&varlikId<1e16)||!sayi(sureSn)||sureSn<MIN_SURE||!sayi(fps)||fps<=0)return null;
  if(!Array.isArray(kareler)||kareler.length!==film.sahneler.length)return null;
  var sure=yuvarla(sureSn),k=[],kaynak='varlik:'+varlikId;
  for(var i=0;i<kareler.length;i++){
    var x=kareler[i];if(!x||!sayi(x.bas)||!sayi(x.kare))return null;
    var bas=Math.min(yuvarla(x.bas/fps),sure),bit=i===kareler.length-1?sure:Math.min(yuvarla((x.bas+x.kare)/fps),sure);
    if(k.length)bas=k[k.length-1].bit;
    if(bit-bas<MIN_SURE){if(k.length){k[k.length-1].bit=Math.max(k[k.length-1].bit,bit)}continue}
    var o={kaynak:kaynak,tur:'video',bas:bas,bit:bit,sure:sure,sahne:i+1},m=sahneMetni(film.sahneler[i]);if(m)o.etiket=m;k.push(o);
  }
  if(!k.length||k.length>KLIP_MAX)return null;
  if(k[k.length-1].bit<sure)k[k.length-1].bit=sure;
  var r={surum:1,oran:oran,kip:'kapla',kaynak:KAYNAK,klipler:k};
  /* sunucu proje sınırı 64 KB (EDITOR_MAX_BAYT): çok sahneli + uzun çok baytlı yazılarda etiketler (bilgi alanı) düşer, klipler kalır */
  if(typeof TextEncoder==='function'&&new TextEncoder().encode(JSON.stringify(r)).length>JSON_MAX)k.forEach(function(o){delete o.etiket});
  return r;
}
var METIN={
  tr:{dugme:'Editör’de düzenle',aciklama:'Sahneleri Editör’de ayrı klipler olarak kesip sıralayabilirsin.',kilitNot:'Editör Pro planında: sahneleri Editör’de kesip sıralamak için planını yükselt.',
    baslik:'Editör’de düzenle',giris:'Video bu cihazda dışa aktarılır, Kütüphane’ne yüklenir ve yeni bir Editör projesi açılır. AI Video projen değişmez.',
    gelen:'Editör’e gelenler',gelenL:['Sahne sırası: her sahne ayrı bir klip ({n} sahne)','Her sahnenin süresi (toplam {s})','Oran: {o}','Sahne yazıları, görseller ve video klipler: videonun içinde'],
    gitmez:'Editör’de ayrı düzenlenemeyenler',gitmezL:['Sahne yazıları videoya işlenir: Editör’de görünür, yazı olarak değiştirilemez (üstüne yeni yazı ekleyebilirsin).','Animasyon, geçiş, kamera ve stil ayarları videoya işlenmiş gelir.','Müzik ve seslendirme ayrı iz olarak gelmez; videonun sesiyle birlikte gelir.'],
    kota:'Video Kütüphane kotandan düşer. Değişiklik için AI Video’ya dönüp yeniden aktarabilirsin.',tamam:'Aktar ve Editör’ü aç',iptal:'Vazgeç',
    disa:'Önce video dışa aktarılıyor; bitince Kütüphane’ye yüklenecek.',yukle:'Kütüphane’ye yükleniyor… %{y}',proje:'Editör projesi açılıyor…',acil:'Editör açılıyor…',
    ag:'Bağlantı kurulamadı; tekrar dene.',oturum:'Oturumun sona ermiş; yeniden giriş yapıp tekrar dene.',kapali:'Kütüphane ya da Editör bu hesapta açık değil.',
    plan:'Editör Pro planında. Planını yükseltip tekrar dene.',planB:'Planları gör',limit:'Editör proje sınırına ({max}) ulaştın; Editör’den eski bir projeyi silip tekrar dene.',
    kota413:'Kütüphane kotan ya da dosya sınırı aşıldı. Kütüphane’den yer açıp tekrar dene ya da 720p ile dışa aktar.',genel:'Aktarım tamamlanamadı; tekrar dene.',
    yuklendi:' Video Kütüphane’ne kaydedildi; tekrar denersen yeniden yüklenmez.',vazgecti:'Dışa aktarma bitmedi; aktarım yapılmadı.',uygun:'Bu proje Editör’e aktarılamıyor.'},
  en:{dugme:'Edit in Editor',aciklama:'Cut and reorder the scenes as separate clips in Editor.',kilitNot:'Editor is on the Pro plan: upgrade to cut and reorder scenes in Editor.',
    baslik:'Edit in Editor',giris:'The video is exported on this device, uploaded to your Library and opened as a new Editor project. Your AI Video project does not change.',
    gelen:'What comes across',gelenL:['Scene order: each scene is a separate clip ({n} scenes)','The length of every scene (total {s})','Ratio: {o}','Scene text, images and video clips: inside the video'],
    gitmez:'What cannot be edited separately in Editor',gitmezL:['Scene text is burned into the video: it shows in Editor but cannot be edited as text (you can add new text on top).','Animation, transition, camera and style settings arrive burned into the video.','Music and voiceover do not arrive as separate tracks; they come with the video\'s audio.'],
    kota:'The video counts toward your Library quota. To change it, go back to AI Video and send it again.',tamam:'Send and open Editor',iptal:'Cancel',
    disa:'Exporting the video first; it will be uploaded to your Library when done.',yukle:'Uploading to your Library… {y}%',proje:'Opening the Editor project…',acil:'Opening Editor…',
    ag:'Could not connect; try again.',oturum:'Your session has expired; sign in again and retry.',kapali:'Library or Editor is not available on this account.',
    plan:'Editor is on the Pro plan. Upgrade and try again.',planB:'See plans',limit:'You reached the Editor project limit ({max}); delete an old project in Editor and try again.',
    kota413:'Your Library quota or the file limit was exceeded. Free up space in your Library or export at 720p.',genel:'The transfer could not finish; try again.',
    yuklendi:' The video was saved to your Library; it will not be uploaded again if you retry.',vazgecti:'The export did not finish; nothing was sent.',uygun:'This project cannot be sent to Editor.'}};
function yerlestir(s,p){return String(s).replace(/\{(\w+)\}/g,function(_,k){return p&&p[k]!=null?String(p[k]):''})}
/* Hata gövdesi ({_s, error, max}) → {metin, plan:bool}. 403 plan_required → yükseltme yolu; 401/403 oturum; 404 kapalı; 413 kota; 429 limit. */
function hataMetni(j,dil){
  var M=METIN[dil==='en'?'en':'tr'];j=j&&typeof j==='object'?j:{};var s=Number(j._s)||0,e=typeof j.error==='string'?j.error:'';
  if(!s||e==='network')return {metin:M.ag};
  if(s===403&&e==='plan_required')return {metin:M.plan,plan:true};
  if(s===401||s===403)return {metin:M.oturum};
  if(s===404||s===503)return {metin:M.kapali};
  if(s===413)return {metin:M.kota413};
  if(s===429&&e==='limit')return {metin:yerlestir(M.limit,{max:sayi(j.max)?j.max:50})};
  return {metin:M.genel};
}
var A={ORAN:ORAN,KAYNAK:KAYNAK,editorJson:editorJson,sahneMetni:sahneMetni,adYap:adYap,hataMetni:hataMetni,METIN:METIN};
if(typeof module==='object'&&module.exports){module.exports=A}
if(!kok||!kok.document){return}
var d=kok.document;

/* ---- ağ (varlik-kit.js ile aynı oturum + API tabanı) ---- */
function apiTaban(){var m=d.querySelector('meta[name="api-base"]');return m?String(m.getAttribute('content')||'').trim().replace(/\/+$/,''):''}
function tok(){var r=null;[function(){return kok.sessionStorage},function(){return kok.localStorage}].some(function(f){try{var v=f().getItem('smc-oturum'),t=v;if(v&&v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(e){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t)){r=t;return true}}catch(e){}return false});return r}
function projeAc(ad,json){
  var API=apiTaban();if(!API)return Promise.resolve({error:'network',_s:0});
  var ac=typeof AbortController==='function'?new AbortController():null,zm=ac?setTimeout(function(){ac.abort()},15000):0,h={'Content-Type':'application/json'},t=tok();if(t)h.Authorization='Bearer '+t;
  var o={method:'POST',headers:h,credentials:'omit',cache:'no-store',body:JSON.stringify({ad:ad,json:json})};if(ac)o.signal=ac.signal;
  return fetch(API+'/app/editor',o).then(function(r){return r.json().catch(function(){return {}}).then(function(j){j=j&&typeof j==='object'?j:{};j._s=r.status;return j})},function(){return {error:'network',_s:0}}).then(function(j){clearTimeout(zm);return j});
}
function modulAl(ad,v){var Y=kok.ckModulAl||function(a,x){return import('/assets/'+a+'?v='+x)};return Promise.resolve().then(function(){return Y(ad,v)})}
/* varlik.js turBul MIME'yi tam eşler: codecs ekli tür sadeleşir (editor.js kayitDosya ile aynı) */
function kayitDosya(blob,uzanti){var t=/webm/i.test(String((blob&&blob.type)||uzanti||''))?'video/webm':'video/mp4';return blob.type===t?blob:blob.slice(0,blob.size,t)}
function durumAl(){var H=kok.smcHak,e=H&&H.editor;if(e&&(e.acik===true||e.kilit===true))return e.acik?'acik':'kilit';
  if(e&&e.acik===false)return 'yok';var v=null;try{v=kok.sessionStorage.getItem('smc-editor')}catch(_){}return v==='1'?'acik':v==='k'?'kilit':'yok'}

/* kur({EN, yer, sonra, film(), oran(), fps, sure(film), kareler(film), disa()}) → {sonuc(r, anl), vazgec(), birak(), kok}
   yer: dışa aktarma eylem satırı (düğme sonra öğesinin ardına). Panel kapanırsa (birak) olay dinleyicisi ilk olayda kalkar. disa(): dışa aktarmayı başlatır (true = başladı). sonuc: aivideo.js sonuc()'tan her dışa aktarma sonunda. */
function kur(o){
  var EN=!!o.EN,dil=EN?'en':'tr',M=METIN[dil],FIY=EN?'/en/pricing#pl-pro':'/fiyatlar#pl-pro',ED=EN?'/en/editor':'/editor';
  function el(ad,sinif,yazi){var e=d.createElement(ad);if(sinif)e.className=sinif;if(yazi!=null)e.textContent=yazi;return e}
  var sar=el('span','av-ed'),notId='av-ed-not-'+Math.random().toString(36).slice(2,8);
  var b=el('button','btn btn-cizgi av-ed-dugme',M.dugme);b.type='button';
  var kl=el('a','btn btn-cizgi av-ed-kilit');kl.href=FIY;kl.appendChild(d.createTextNode(M.dugme+' '));
  var rz=el('span','ck-rozet ck-rozet--bilgi','Pro');rz.setAttribute('data-pro-rozet','');kl.appendChild(rz);kl.setAttribute('aria-describedby',notId);
  var kn=el('span','sr',M.kilitNot);kn.id=notId;kn.hidden=true;kl.title=M.kilitNot;
  sar.appendChild(b);sar.appendChild(kl);sar.appendChild(kn);
  if(o.sonra&&o.sonra.parentNode===o.yer)o.yer.insertBefore(sar,o.sonra.nextSibling);else o.yer.appendChild(sar);
  /* UX bölüm 12 inceleme 2: görünür tek satır açıklama durumla değişir (açık → ne işe yarar, kilitli → kilit notu; yok → gizli) */
  var ac=el('p','ipucu av-ed-aciklama');o.yer.insertBefore(ac,sar.nextSibling);
  var dur=el('div','av-ed-durum');dur.setAttribute('role','status');dur.setAttribute('aria-live','polite');dur.hidden=true;
  if(o.yer.parentNode)o.yer.parentNode.insertBefore(dur,o.yer.nextSibling);
  var son=null,bekle=false,mesgul=false,yuklu=null,birakildi=false;
  function goster(){if(birakildi&&!sar.isConnected){d.removeEventListener('smc:editor',goster);return}var s=durumAl();b.hidden=s!=='acik';kl.hidden=s!=='kilit';sar.hidden=s==='yok';ac.hidden=s==='yok';ac.textContent=s==='kilit'?M.kilitNot:M.aciklama}
  d.addEventListener('smc:editor',goster);goster();
  function durumYaz(m,tur,plan){dur.textContent='';dur.hidden=!m;dur.className='av-ed-durum not'+(tur?' '+tur:'');if(!m)return;dur.appendChild(el('span',null,m));
    if(plan){var a=el('a','btn btn-cizgi btn-kucuk av-ed-plan',M.planB);a.href=FIY;dur.appendChild(d.createTextNode(' '));dur.appendChild(a)}}
  function imza(f,or){try{return JSON.stringify(f)+'|'+or}catch(_){return ''}}
  function sureYaz(sn){var t=Math.max(0,Math.round(sn||0));return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2)}
  function liste(baslik,ogeler,id){var s=el('section','av-ed-blok');var h=el('h3','av-ed-alt',baslik);h.id=id;s.appendChild(h);var u=el('ul','av-ed-liste');u.setAttribute('aria-labelledby',id);ogeler.forEach(function(x){u.appendChild(el('li',null,x))});s.appendChild(u);return s}
  /* Onay penceresi (kit ck-modal yapısı; ck.onayla düz metin aldığı için liste burada kurulur) → Promise<bool> */
  function onayAc(){
    var f=o.film(),or=o.oran(),n=f&&f.sahneler?f.sahneler.length:0,ck=kok.ck;
    if(!ck||!ck.modal||typeof ck.baslat!=='function')return Promise.resolve(true);
    return new Promise(function(coz){
      var id='av-ed-'+Math.random().toString(36).slice(2,8),sarK=el('div'),dlg=el('dialog','ck-modal av-ed-dlg');dlg.setAttribute('aria-labelledby',id+'-b');dlg.setAttribute('aria-describedby',id+'-g');
      var fm=el('form','ck-modal__ic');fm.method='dialog';
      var bs=el('div','ck-modal__bas'),h=el('h2','ck-modal__baslik',M.baslik);h.id=id+'-b';bs.appendChild(h);fm.appendChild(bs);
      var gv=el('div','ck-modal__govde av-ed-govde'),g=el('p',null,M.giris);g.id=id+'-g';gv.appendChild(g);
      gv.appendChild(liste(M.gelen,M.gelenL.map(function(x){return yerlestir(x,{n:n,s:sureYaz(o.sure(f)),o:or})}),id+'-1'));
      gv.appendChild(liste(M.gitmez,M.gitmezL,id+'-2'));gv.appendChild(el('p','ipucu',M.kota));fm.appendChild(gv);
      var ay=el('div','ck-modal__ayak'),ip=el('button','ck-btn ck-btn--b ck-btn--ikincil',M.iptal),ok=el('button','ck-btn ck-btn--b ck-btn--birincil',M.tamam);
      ip.type=ok.type='submit';ip.value='iptal';ok.value='tamam';ip.setAttribute('autofocus','');ay.appendChild(ip);ay.appendChild(ok);fm.appendChild(ay);
      dlg.appendChild(fm);sarK.appendChild(dlg);d.body.appendChild(sarK);ck.baslat(sarK);
      dlg.addEventListener('close',function(){var r=dlg.returnValue==='tamam';setTimeout(function(){sarK.remove()},200);coz(r)},{once:true});
      ck.modal.ac(dlg,b);
    });
  }
  function bitir(m,tur,plan){mesgul=false;b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');durumYaz(m,tur,plan)}
  /* r (aktar sonucu) + anl (dışa aktarılan filmin anlık görüntüsü: film, oran) → yükle → proje → Editör */
  function aktar(s){
    var json0=editorJson(s.film,s.oran,1,s.r.sure,o.kareler(s.film),o.fps);if(!json0){bitir(M.uygun,'not-hata');return}
    var ad=adYap(s.film.baslik,'AI Video'),yukP;
    if(yuklu&&yuklu.blob===s.r.blob)yukP=Promise.resolve({ok:true,id:yuklu.id});
    else{durumYaz(yerlestir(M.yukle,{y:0}));var sy=-1;
      yukP=modulAl('varlik.js','f1').then(function(){var X=kok.smcVarlik;if(!X||typeof X.yukle!=='function')return {ok:false,hata:{_s:0,error:'network'}};
        return X.yukle(kayitDosya(s.r.blob,s.r.uzanti),{ad:ad+'.'+(s.r.uzanti==='webm'?'webm':'mp4')},function(a,y){if(a!=='dosya')return;var p=Math.round((y||0)*100);if(Math.floor(p/25)===sy)return;sy=Math.floor(p/25);durumYaz(yerlestir(M.yukle,{y:p}))/* O4: %25 adımlarında (canlı bölge seyrek) */})},
        function(){return {ok:false,hata:{_s:0,error:'network'}}})}
    yukP.then(function(y){
      var id=y&&y.ok?Number(y.id):0;
      if(!(Number.isSafeInteger(id)&&id>0)){var h=hataMetni(y&&y.hata,dil);bitir(h.metin,'not-hata',h.plan);return}
      yuklu={blob:s.r.blob,id:id};durumYaz(M.proje);
      return projeAc(ad,editorJson(s.film,s.oran,id,s.r.sure,o.kareler(s.film),o.fps)).then(function(j){
        var pid=j&&j.proje?Number(j.proje.id):0;
        if(j&&j._s>=200&&j._s<300&&Number.isSafeInteger(pid)&&pid>0){durumYaz(M.acil,'not-ok');kok.location.assign(ED+'?proje='+pid);return}
        var h=hataMetni(j,dil);bitir(h.metin+M.yuklendi,'not-hata',h.plan);
      });
    }).catch(function(){bitir(M.genel,'not-hata')});
  }
  b.addEventListener('click',function(){
    if(mesgul)return;
    onayAc().then(function(ok){
      if(!ok||mesgul)return;mesgul=true;b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');
      var f=o.film(),or=o.oran();
      if(son&&son.imza===imza(f,or)){aktar(son);return}
      bekle=true;durumYaz(M.disa);if(!o.disa()){bekle=false;bitir('')}
    });
  });
  return {kok:sar,
    sonuc:function(r,anl){if(!r||!r.blob||!anl)return;son={r:r,film:anl.film,oran:anl.oran,imza:imza(anl.film,anl.oran)};if(bekle){bekle=false;aktar(son)}},
    vazgec:function(){if(!bekle)return;bekle=false;bitir(M.vazgecti,'not-uyari')},
    birak:function(){son=null;bekle=false;yuklu=null;birakildi=true;if(mesgul)bitir('')}};
}
A.kur=kur;
kok.SmcAvEditore=Object.freeze(A);
})(typeof window!=='undefined'?window:null);
