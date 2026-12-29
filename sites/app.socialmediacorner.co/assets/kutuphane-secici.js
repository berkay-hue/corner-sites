/* Stüdyo · Kütüphane seçici (K3, 21.12): "Kütüphanem" penceresi. Tür süzgeci (Görsel / Logo) + ad ya da etiket araması + ızgara.
   Yalnız hazır görsel/logo listelenir; küçük resimler varlik.js blob: önbelleğinden gelir (CSP img-src blob:), kapanınca bırakılır.
   kutuphane-secici.js?v=f5 (kt2ux8 inceleme): "Daha fazla göster" / "Yeniden dene" kutudaki arama listelenenden farklıysa sayfa eklemez,
   önce onu arar; aramada logo notu kalkar ve bir kez okunur; yenilenen ızgaradaki odak aynı dosyaya, yoksa kutuya geçer.
   kutuphane-secici.js?v=f4 (kt2ux8): arama dosya adında ve etikette (sunucunun q'su, ≤80), yazarken 300 ms sonra; yeni istek öncekini keser.
   varlik.js'in V.liste'si q taşımadığı ve varlik.js değişmediği için jsonIstek + jsonIstekSinyal burada varlik-cop.js'tekinin AYNEN
   kopyası (smc-kutuphane-kt2ux8.test.mjs karşılaştırır). Tür seçimi kit ck-seg (radiogroup, ok tuşları); o.secili dosyası
   aria-current + ✓ + kalın çerçeve; ad küçük resmin altında; saydam logonun arkasında dama.
   kutuphane-secici.js?v=f3 (ktux9 inceleme + son ?v artışı): Ctrl/⌘/Shift/Alt ile tıklanan yükleme bağlantısı tarayıcıya bırakılır
   (yeni sekme); kendiliğinden Görsel'e geçişte görsel de yoksa not gizlenir (boş metinle çelişmez).
   kutuphane-secici.js?v=f2 (ktux9): (YENİ-1) seçici varlik.js'in korunan küçük resim kümesine (kucukBirakHaric) dokunmaz; kapanınca
   yalnız kendi istediği küçük resimleri V.blobBirak(id,'kucuk') ile bırakır — açılışta verilen o.korunan (sayfanın ızgarası, kit
   yuvaları) ve seçilen dosya hariç (Kütüphane ızgarasının blob adresleri geçerli kalır). (OZ-2a) tur:'logo' ile açılıp logo yoksa
   bir kez Görsel sekmesine geçer ve "Logo türünde dosya yok; görsellerini de logo olarak seçebilirsin." notunu gösterir (Logo
   sekmesinin boş metni de bu). (OZ-4) o.yukleAc verilirse (Kütüphane sayfası) "Kütüphaneye dosya yükle" sayfayı yenilemez: seçici
   kapanır, o.yukleAc() Yükle panelini açar; başka sayfalarda bağlantı aynen (/kutuphane, /en/library).
   Seçim cb({id,tur,ad}) ile döner; karede {kaynak:"varlik",id} olarak tutulması çağıranın işi (studyo-kurgu.js varlikKoy).
   Tembel modül: studyo-kurgu.js tembel('kutuphane-secici.js') ile yükler, yalnız /gen/quota kutuphane:true iken çağrılır.
   Satır içi stil yok; sunucu hata metni ekrana çıkmaz (varlik.js hataMesaj kod -> metin). */
(function(){'use strict';
var MK=window.ckModul=window.ckModul||{};if(MK['kutuphane-secici'])return;
var d=document;
/* AYNEN kopya (varlik-cop.js): Kütüphane'nin salt okunur GET'i */
function apiTaban(){var m=d.querySelector('meta[name="api-base"]');return m?String(m.getAttribute('content')||'').replace(/\/+$/,''):''}
function tok(){var r=null;[function(){return sessionStorage},function(){return localStorage}].some(function(f){try{var v=f().getItem('smc-oturum'),t=v;if(v&&v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(e){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t)){r=t;return true}}catch(e){}return false});return r}
function basliklar(ek){var h=ek||{};var t=tok();if(t)h.Authorization='Bearer '+t;return h}
function jsonIstek(yol,yontem,govde){
  var API=apiTaban();if(!API)return Promise.resolve({error:'network',_s:0});
  var ac=typeof AbortController==='function'?new AbortController():null;var zm=ac?setTimeout(function(){ac.abort()},15000):0;
  var o={method:yontem||'GET',headers:basliklar(govde?{'Content-Type':'application/json'}:{}),credentials:'omit',cache:'no-store'};
  if(govde)o.body=JSON.stringify(govde);if(ac)o.signal=ac.signal;
  return fetch(API+yol,o).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){j=j&&typeof j==='object'?j:{};j._s=r.status;if(!r.ok&&j.ok!==false)j.ok=false;return j});
  },function(){return {error:'network',_s:0}}).then(function(j){clearTimeout(zm);return j});
}
function jsonIstekSinyal(yol,sinyal){
  if(!sinyal)return jsonIstek(yol,'GET');
  var iptal=function(){return {error:'abort',_s:0,iptal:true}};
  if(sinyal.aborted)return Promise.resolve(iptal());
  var API=apiTaban();if(!API)return Promise.resolve({error:'network',_s:0});
  var ac=new AbortController(),zm=setTimeout(function(){ac.abort()},15000),kes=function(){ac.abort()};
  sinyal.addEventListener('abort',kes);
  return fetch(API+yol,{method:'GET',headers:basliklar({}),credentials:'omit',cache:'no-store',signal:ac.signal}).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){j=j&&typeof j==='object'?j:{};j._s=r.status;if(!r.ok&&j.ok!==false)j.ok=false;return j});
  },function(){return {error:'network',_s:0}}).then(function(j){clearTimeout(zm);sinyal.removeEventListener('abort',kes);return sinyal.aborted?iptal():j});
}
MK['kutuphane-secici']={kur:function(ctx){
var T=ctx.T,el=ctx.el,dugme=ctx.dugme,d=ctx.d,EN=ctx.EN,DIL=EN?'en':'tr',x=null;
function kur(){
  if(x)return x;
  x={};var dlg=el('dialog','kr-stok-dlg kr-kut-dlg');dlg.id='kr-kut';dlg.setAttribute('aria-labelledby','kr-kut-h');dlg.setAttribute('aria-describedby','kr-kut-ip');
  var ic=el('div','dlg kr-stok kr-kut');dlg.appendChild(ic);
  var bas=el('div','dlg-bas');var h=el('h2',null,T('Kütüphanemden seç','Choose from my library'));h.id='kr-kut-h';h.tabIndex=-1;bas.appendChild(h);
  var kp=dugme('btn-hafif kr-ikon-d kr-stok-kapat','kapat',null,T('Kapat','Close'));bas.appendChild(kp);ic.appendChild(bas);
  var ip=el('p','ipucu kr-stok-hedef',T('Yalnız yüklemesi tamamlanan görsel ve logolar listelenir.','Only images and logos that finished uploading are listed.'));ip.id='kr-kut-ip';ic.appendChild(ip);
  x.sekme=el('div','ck-seg kr-kut-tur');x.sekme.setAttribute('role','radiogroup');x.sekme.setAttribute('aria-label',T('Dosya türü','File type'));
  x.sG=turD('gorsel',T('Görsel','Image'));x.sL=turD('logo',T('Logo','Logo'));ic.appendChild(x.sekme);
  /* ktux9 (OZ-2a): logo yokken Görsel sekmesine geçildiğini söyleyen not (yalnız kendiliğinden geçişte görünür) */
  x.not=el('p','ipucu kr-stok-hedef kr-kut-not',LOGO_YOK());x.not.hidden=true;ic.appendChild(x.not);
  /* kit seçimi (tık, ok tuşları, Home/End) ck-secim ile bildirir; kit yüklenemediyse düz tıklama yedeği */
  x.sekme.addEventListener('ck-secim',function(e){turDegis(e.detail&&e.detail.deger)});
  if(!window.ck)[x.sG,x.sL].forEach(function(b){b.addEventListener('click',function(){turDegis(b.getAttribute('data-deger'))})});
  var f=el('form','kr-stok-ara');f.setAttribute('role','search');f.setAttribute('data-sk-noform','');f.noValidate=true;
  var l=el('label','sr',T('Ad ya da etiket ara','Search name or tag'));l.htmlFor='kr-kut-q';f.appendChild(l);
  var q=el('input','st-girdi kr-stok-q');q.type='search';q.id='kr-kut-q';q.maxLength=80;q.autocomplete='off';q.spellcheck=false;q.placeholder=T('Ad ya da etiket ara','Search name or tag');f.appendChild(q);
  var ab=dugme('btn-cizgi kr-stok-arab','arama',T('Ara','Search'));ab.type='submit';f.appendChild(ab);ic.appendChild(f);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.govde=el('div','kr-stok-govde');ic.appendChild(x.govde);
  x.izgara=el('div','kr-stok-izgara kr-kut-izgara');x.izgara.setAttribute('role','group');x.izgara.setAttribute('aria-label',T('Kütüphane dosyaları','Library files'));x.govde.appendChild(x.izgara);
  x.bos=el('div','kr-stok-bos');x.bos.hidden=true;x.govde.appendChild(x.bos);
  x.hata=el('div','not not-hata kr-stok-hata');x.hata.hidden=true;x.hataM=el('span');x.hata.appendChild(x.hataM);
  x.tekrar=dugme('btn-cizgi','tekrar',T('Yeniden dene','Try again'));x.hata.appendChild(x.tekrar);x.govde.appendChild(x.hata);
  x.daha=dugme('btn-cizgi kr-stok-daha',null,T('Daha fazla göster','Show more'));x.daha.hidden=true;ic.appendChild(x.daha);
  var alt=el('div','kr-stok-alt');var yb=el('a','btn-hafif kr-kut-git',T('Kütüphaneye dosya yükle','Upload files to your library'));yb.href=EN?'/en/library':'/kutuphane';alt.appendChild(yb);ic.appendChild(alt);
  /* ktux9 (OZ-4): Kütüphane sayfasında (o.yukleAc) bağlantı sayfayı yenilemez — seçici kapanır, Yükle paneli açılır; başka sayfalarda bağlantı aynen */
  yb.addEventListener('click',function(e){var f=x.yukleAc;if(typeof f!=='function'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();x.sonra=f;kapat()});
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.q=q;x.tur='gorsel';x.sira=0;x.sonraki=null;x.ids=[];x.acan=null;x.cb=null;x.secim=null;x.oto=false;x.yukleAc=null;x.sonra=null;x.korunan=null;x.istenen=null;x.secili=0;x.aranan='';x.notOku=false;x.zm=0;x.kes=null;
  if(window.ck&&typeof window.ck.baslat==='function')window.ck.baslat(dlg);
  kp.addEventListener('click',kapat);
  dlg.addEventListener('close',kapandi);
  dlg.addEventListener('cancel',function(e){e.preventDefault();kapat()});
  dlg.addEventListener('keydown',function(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();kapat();return}
    if(e.key!=='Tab')return;
    var o=Array.prototype.filter.call(dlg.querySelectorAll('button,input,a[href],[tabindex]:not([tabindex="-1"])'),function(z){return !z.disabled&&z.getClientRects().length&&!z.closest('[hidden]')});
    if(!o.length)return;var ilk=o[0],son=o[o.length-1],a=d.activeElement;
    if(e.shiftKey&&(a===ilk||a===h||!dlg.contains(a))){e.preventDefault();son.focus()}
    else if(!e.shiftKey&&(a===son||!dlg.contains(a))){e.preventDefault();ilk.focus()}
  });
  dlg.addEventListener('click',function(e){if(e.target===dlg)kapat()});
  f.addEventListener('submit',function(e){e.preventDefault();ara(false,true)});
  /* yazarken 300 ms sonra; Enter ya da "Ara" beklemez. Kırpılmış metin değişmediyse (yalnız boşluk, geri silinen harf) istek yok */
  q.addEventListener('input',function(){clearTimeout(x.zm);if(aranan()===x.aranan)return;dlg.classList.add('kr-kut-dlg--ara');x.zm=setTimeout(function(){ara(false,true)},300)});
  x.tekrar.addEventListener('click',function(){ara(!!(x.ids.length&&x.sonraki))});
  x.daha.addEventListener('click',function(){ara(true)});
  x.izgara.addEventListener('keydown',function(e){
    var b=Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto')),n=b.indexOf(d.activeElement);if(n<0)return;
    var sut=1;while(sut<b.length&&b[sut].offsetTop===b[0].offsetTop)sut++;
    var y={ArrowRight:1,ArrowLeft:-1,ArrowDown:sut,ArrowUp:-sut}[e.key],j=n;
    if(y!=null)j=Math.max(0,Math.min(b.length-1,n+y));else if(e.key==='Home')j=0;else if(e.key==='End')j=b.length-1;else return;
    e.preventDefault();odakla(b,j);
  });
  return x;
}
function LOGO_YOK(){return T('Logo türünde dosya yok; görsellerini de logo olarak seçebilirsin.','There are no logo files; you can pick your images as a logo too.')}
function turD(deger,ad){var b=el('button',null,ad);b.type='button';b.setAttribute('role','radio');b.setAttribute('data-deger',deger);x.sekme.appendChild(b);return b}
function turDegis(t){x.oto=false;x.not.hidden=true;if((t==='gorsel'||t==='logo')&&t!==x.tur){turSec(t);ara(false)}}
function odakla(b,j){b.forEach(function(z,k){z.tabIndex=k===j?0:-1});if(b[j])b[j].focus()}
function turSec(t){
  x.tur=t==='logo'?'logo':'gorsel';var lg=x.tur==='logo';
  [[x.sG,!lg],[x.sL,lg]].forEach(function(c){c[0].setAttribute('aria-checked',c[1]?'true':'false');c[0].tabIndex=c[1]?0:-1});
}
function durumYaz(tur,m){
  x.hata.hidden=tur!=='hata';x.bos.hidden=tur!=='bos';
  if(tur==='hata')x.hataM.textContent=m;
  if(tur==='bos'){x.bos.textContent='';x.bos.appendChild(el('p','kr-stok-bos-b',m))}
  x.durum.textContent=tur?m:'';
}
function iskelet(){
  x.izgara.textContent='';x.izgara.setAttribute('aria-busy','true');
  for(var k=0;k<6;k++){var z=el('span','isk kr-stok-isk');z.setAttribute('aria-hidden','true');x.izgara.appendChild(z)}
}
function gecerliId(v){var n=Number(v);return Number.isSafeInteger(n)&&n>0?n:0}
/* ✓: sayfaların ikon kümeleri farklı olduğu için burada çizilir (.ikon çizgi biçimi studyo.css'ten) */
function onayIsareti(){
  var NS='http://www.w3.org/2000/svg',g=el('span','kr-kut-onay'),v=d.createElementNS(NS,'svg'),p=d.createElementNS(NS,'path');
  g.setAttribute('aria-hidden','true');v.setAttribute('class','ikon ikon-k');v.setAttribute('viewBox','0 0 24 24');p.setAttribute('d','M5 12.5l4.5 4.5L19 7.5');v.appendChild(p);g.appendChild(v);return g;
}
function karo(V,v,ilk){
  var id=gecerliId(v.id),ad=String(v.ad||'').trim(),logo=v.tur==='logo',b=el('button','kr-stok-foto kr-kut-foto');b.type='button';b.tabIndex=ilk?0:-1;
  b.setAttribute('data-id',id);b.setAttribute('aria-label',ad||(logo?T('Adsız logo','Untitled logo'):T('Adsız görsel','Untitled image')));
  var kare=el('span','kr-kut-kare'),yer=el('span','kr-kut-ikon');yer.setAttribute('aria-hidden','true');yer.appendChild(ctx.ikon(logo?'marka':'resim'));kare.appendChild(yer);b.appendChild(kare);
  if(v.kucuk){
    x.istenen.add(String(id));
    V.blobUrl(id,true).then(function(u){
      if(!b.isConnected||typeof u!=='string'||u.indexOf('blob:')!==0)return;
      var im=el('img');im.alt='';im.decoding='async';im.src=u;kare.replaceChild(im,yer);if(logo)kare.classList.add('kr-kut-kare--dama');
    },function(){});
  }
  if(id===x.secili){b.setAttribute('aria-current','true');kare.appendChild(onayIsareti())}
  if(ad){b.title=ad;b.appendChild(el('span','kr-kut-ad',ad))}
  b.addEventListener('click',function(){x.secim={id:id,tur:v.tur==='logo'?'logo':'gorsel',ad:ad};kapat()});
  return b;
}
function aranan(){return String(x.q.value||'').trim()}
/* listele: Kütüphane GET'i; q yalnız doluyken gider. Kesilen isteğin yanıtı x.sira ile zaten atılır */
function listele(once){
  var p=new URLSearchParams(),q=x.aranan;p.set('tur',x.tur);if(q)p.set('q',q);if(once)p.set('once',once);
  x.kes=typeof AbortController==='function'?new AbortController():null;
  return jsonIstekSinyal('/app/varlik?'+p.toString(),x.kes?x.kes.signal:null);
}
function birak(){clearTimeout(x.zm);if(x.kes){x.kes.abort();x.kes=null}}
/* koru: aramada yanıt gelene dek eldeki karolar durur (pencere her harfte küçülüp büyümez); tür değişince ve açılışta iskelet */
function ara(ek,koru){
  birak();var bu=++x.sira,q=aranan();
  /* kutudaki metin listelenenden farklı: sayfa eklenmez, yeni arama başlar; elle arama kendiliğinden türe geçişi ve notunu bitirir */
  if(q!==x.aranan){if(ek){ek=false;koru=true;if(d.activeElement===x.daha)x.q.focus()}x.aranan=q;x.oto=false;x.not.hidden=true}
  if(!ek){if(koru&&x.ids.length)x.izgara.setAttribute('aria-busy','true');else iskelet();x.ids=[];x.sonraki=null;x.daha.hidden=true}
  durumYaz('');x.daha.disabled=true;
  ctx.varlikAl().then(function(V){
    if(bu!==x.sira)return;
    return listele(ek?x.sonraki:null).then(function(j){
      if(bu!==x.sira)return;x.kes=null;
      x.izgara.removeAttribute('aria-busy');x.daha.disabled=false;
      /* aramada eski karolar durur; odak onlardan birindeyse ızgara boşalınca kaybolmasın */
      var od=d.activeElement,odId=!ek&&x.izgara.contains(od)?od.getAttribute('data-id'):null;
      if(odId)x.q.focus();
      if(!ek)x.izgara.textContent='';
      if(!j||j.ok===false||!Array.isArray(j.varliklar)){if(!x.ids.length)x.izgara.textContent='';x.daha.hidden=true;durumYaz('hata',V.hataMesaj(j,DIL));return}
      var l=j.varliklar.filter(function(v){return v&&v.durum==='hazir'&&(v.tur==='gorsel'||v.tur==='logo')&&gecerliId(v.id)&&x.ids.indexOf(gecerliId(v.id))<0});
      l.forEach(function(v){x.izgara.appendChild(karo(V,v,!x.ids.length));x.ids.push(gecerliId(v.id))});
      if(odId&&x.ids.indexOf(Number(odId))>=0)odakla(Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto')),x.ids.indexOf(Number(odId)));
      odakYeri();
      x.sonraki=j.sonraki!=null&&j.sonraki!==''?j.sonraki:null;x.daha.hidden=!x.sonraki;
      if(!x.ids.length){
        if(x.sonraki){ara(true);return}
        /* ktux9 (OZ-2a): logo istenip hiç logo yoksa bir kez Görsel sekmesine geçilir (kit görseli de logo olarak kabul eder) */
        if(!x.aranan&&x.tur==='logo'&&x.oto){x.oto=false;x.not.hidden=false;x.notOku=true;turSec('gorsel');ara(false);return}
        /* inceleme (7): görsel de yoksa logo notu boş listeyle çelişir — gizlenir */
        if(!x.aranan&&x.tur==='gorsel')x.not.hidden=true;
        durumYaz('bos',x.aranan?T('Aramaya uyan dosya yok.','No files match your search.'):(x.tur==='logo'?LOGO_YOK():T('Kütüphanende henüz görsel yok.','No images in your library yet.')));
      }else{x.durum.textContent=(x.notOku&&!x.not.hidden?x.not.textContent+' ':'')+x.ids.length+T(' dosya listelendi',x.ids.length===1?' file listed':' files listed');x.notOku=false}
    });
  }).then(null,function(){
    if(bu!==x.sira)return;x.izgara.removeAttribute('aria-busy');x.daha.disabled=false;x.daha.hidden=true;
    if(x.izgara.contains(d.activeElement)&&!x.ids.length)x.q.focus();
    if(!x.ids.length)x.izgara.textContent='';
    durumYaz('hata',T('Kütüphane yüklenemedi. Bağlantını kontrol edip yeniden dene.','Couldn’t load your library. Check your connection and try again.'));
  });
}
/* Tab ızgaraya seçili dosyadan girer (listede varsa; odak zaten ızgaradaysa dokunulmaz) */
function odakYeri(){
  if(!x.secili||x.izgara.contains(d.activeElement))return;var s=null,l=Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto'));
  l.forEach(function(b){if(b.getAttribute('aria-current')==='true')s=b});if(s)l.forEach(function(b){b.tabIndex=b===s?0:-1});
}
function kapat(){if(!x)return;var g=x.dlg;if(g.close){if(g.open)g.close()}else{g.removeAttribute('open');kapandi()}}
/* ktux9 (YENİ-1): yalnız seçicinin istediği küçük resimler bırakılır; korunan küme (sayfanın ızgarası, kit yuvaları) ve seçilen dosya kalır */
function kapandi(){
  birak();x.sira++;var V=window.smcVarlik,s=x.secim,kor=x.korunan||{has:function(){return false}};
  if(V&&typeof V.blobBirak==='function'&&x.istenen)x.istenen.forEach(function(id){if(!kor.has(id)&&!(s&&String(s.id)===id))V.blobBirak(id,'kucuk')});
  var sn=x.sonra;x.istenen=new Set();x.korunan=null;x.yukleAc=null;x.sonra=null;x.oto=false;
  x.izgara.textContent='';x.ids=[];
  var o=x.acan,cb=x.cb;x.acan=null;x.cb=null;x.secim=null;
  if(o&&o.isConnected&&o.focus)o.focus();
  if(s&&cb)cb(s);
  /* odak dönüşünden sonra (Yükle paneli odağı kendisi alır) */
  if(typeof sn==='function')sn();
}
/* o: {tur:'gorsel'|'logo', secili: şu an kullanılan dosyanın kimliği (✓ ile işaretlenir; kt2ux8), acan: odak dönüş öğesi, korunan: kapanınca bırakılmayacak küçük resim kimlikleri (ktux9),
   yukleAc: Kütüphane sayfasında "Kütüphaneye dosya yükle" bunu çağırır (ktux9)}; cb seçimde bir kez çağrılır */
function ac(o,cb){
  o=o||{};kur();x.acan=o.acan||d.activeElement;x.cb=typeof cb==='function'?cb:null;x.secim=null;x.secili=gecerliId(o.secili);
  x.korunan=new Set((Array.isArray(o.korunan)?o.korunan:[]).map(String));x.istenen=x.istenen||new Set();
  x.yukleAc=typeof o.yukleAc==='function'?o.yukleAc:null;x.oto=o.tur==='logo';x.not.hidden=true;
  turSec(o.tur==='logo'?'logo':'gorsel');x.q.value='';x.aranan='';x.notOku=false;x.dlg.classList.remove('kr-kut-dlg--ara');
  if(x.dlg.showModal){if(!x.dlg.open)x.dlg.showModal()}else x.dlg.setAttribute('open','');
  x.h.focus();ara(false);
}
return {ac:ac,kapat:kapat};
}};
})();
