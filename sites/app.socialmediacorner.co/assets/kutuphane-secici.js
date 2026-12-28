/* Stüdyo · Kütüphane seçici (K3, 21.12): "Kütüphanem" penceresi. Tür süzgeci (Görsel / Logo) + etiket araması + ızgara.
   Yalnız hazır görsel/logo listelenir; küçük resimler varlik.js blob: önbelleğinden gelir (CSP img-src blob:), kapanınca bırakılır.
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
MK['kutuphane-secici']={kur:function(ctx){
var T=ctx.T,el=ctx.el,dugme=ctx.dugme,d=ctx.d,EN=ctx.EN,DIL=EN?'en':'tr',x=null;
function kur(){
  if(x)return x;
  x={};var dlg=el('dialog','kr-stok-dlg kr-kut-dlg');dlg.id='kr-kut';dlg.setAttribute('aria-labelledby','kr-kut-h');dlg.setAttribute('aria-describedby','kr-kut-ip');
  var ic=el('div','dlg kr-stok kr-kut');dlg.appendChild(ic);
  var bas=el('div','dlg-bas');var h=el('h2',null,T('Kütüphanemden seç','Choose from my library'));h.id='kr-kut-h';h.tabIndex=-1;bas.appendChild(h);
  var kp=dugme('btn-hafif kr-ikon-d kr-stok-kapat','kapat',null,T('Kapat','Close'));bas.appendChild(kp);ic.appendChild(bas);
  var ip=el('p','ipucu kr-stok-hedef',T('Yalnız yüklemesi tamamlanan görsel ve logolar listelenir.','Only images and logos that finished uploading are listed.'));ip.id='kr-kut-ip';ic.appendChild(ip);
  x.sekme=el('div','kr-stok-sekme');x.sekme.setAttribute('role','group');x.sekme.setAttribute('aria-label',T('Dosya türü','File type'));
  x.sG=el('button',null,T('Görsel','Image'));x.sG.type='button';x.sL=el('button',null,T('Logo','Logo'));x.sL.type='button';
  x.sekme.appendChild(x.sG);x.sekme.appendChild(x.sL);ic.appendChild(x.sekme);
  /* ktux9 (OZ-2a): logo yokken Görsel sekmesine geçildiğini söyleyen not (yalnız kendiliğinden geçişte görünür) */
  x.not=el('p','ipucu kr-stok-hedef kr-kut-not',LOGO_YOK());x.not.hidden=true;ic.appendChild(x.not);
  x.sG.addEventListener('click',function(){x.oto=false;x.not.hidden=true;if(x.tur!=='gorsel'){turSec('gorsel');ara(false)}});
  x.sL.addEventListener('click',function(){x.oto=false;x.not.hidden=true;if(x.tur!=='logo'){turSec('logo');ara(false)}});
  var f=el('form','kr-stok-ara');f.setAttribute('role','search');f.setAttribute('data-sk-noform','');f.noValidate=true;
  var l=el('label','sr',T('Etikete göre ara','Search by tag'));l.htmlFor='kr-kut-q';f.appendChild(l);
  var q=el('input','st-girdi kr-stok-q');q.type='search';q.id='kr-kut-q';q.maxLength=40;q.autocomplete='off';q.spellcheck=false;q.placeholder=T('Örn. ürün, kampanya','e.g. product, campaign');f.appendChild(q);
  var ab=dugme('btn-cizgi kr-stok-arab','arama',T('Ara','Search'));ab.type='submit';f.appendChild(ab);ic.appendChild(f);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.govde=el('div','kr-stok-govde');ic.appendChild(x.govde);
  x.izgara=el('div','kr-stok-izgara kr-kut-izgara');x.izgara.setAttribute('role','group');x.izgara.setAttribute('aria-label',T('Kütüphane dosyaları','Library files'));x.govde.appendChild(x.izgara);
  x.bos=el('div','kr-stok-bos');x.bos.hidden=true;x.govde.appendChild(x.bos);
  x.hata=el('div','not not-hata kr-stok-hata');x.hata.hidden=true;x.hataM=el('span');x.hata.appendChild(x.hataM);
  x.tekrar=dugme('btn-cizgi','tekrar',T('Tekrar dene','Try again'));x.hata.appendChild(x.tekrar);x.govde.appendChild(x.hata);
  x.daha=dugme('btn-cizgi kr-stok-daha',null,T('Daha fazla göster','Show more'));x.daha.hidden=true;ic.appendChild(x.daha);
  var alt=el('div','kr-stok-alt');var yb=el('a','btn-hafif kr-kut-git',T('Kütüphaneye dosya yükle','Upload files to your library'));yb.href=EN?'/en/library':'/kutuphane';alt.appendChild(yb);ic.appendChild(alt);
  /* ktux9 (OZ-4): Kütüphane sayfasında (o.yukleAc) bağlantı sayfayı yenilemez — seçici kapanır, Yükle paneli açılır; başka sayfalarda bağlantı aynen */
  yb.addEventListener('click',function(e){var f=x.yukleAc;if(typeof f!=='function'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();x.sonra=f;kapat()});
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.q=q;x.tur='gorsel';x.sira=0;x.sonraki=null;x.ids=[];x.acan=null;x.cb=null;x.secim=null;x.oto=false;x.yukleAc=null;x.sonra=null;x.korunan=null;x.istenen=null;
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
  f.addEventListener('submit',function(e){e.preventDefault();ara(false)});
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
function odakla(b,j){b.forEach(function(z,k){z.tabIndex=k===j?0:-1});if(b[j])b[j].focus()}
function turSec(t){
  x.tur=t==='logo'?'logo':'gorsel';var lg=x.tur==='logo';
  x.sG.setAttribute('aria-pressed',lg?'false':'true');x.sL.setAttribute('aria-pressed',lg?'true':'false');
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
function karo(V,v,ilk){
  var id=gecerliId(v.id),ad=String(v.ad||'').trim(),b=el('button','kr-stok-foto kr-kut-foto');b.type='button';b.tabIndex=ilk?0:-1;
  b.setAttribute('aria-label',ad||(v.tur==='logo'?T('Adsız logo','Untitled logo'):T('Adsız görsel','Untitled image')));
  var yer=el('span','kr-kut-ikon');yer.setAttribute('aria-hidden','true');yer.appendChild(ctx.ikon(v.tur==='logo'?'marka':'resim'));b.appendChild(yer);
  if(v.kucuk){
    var bu=x.sira;x.istenen.add(String(id));
    V.blobUrl(id,true).then(function(u){
      if(bu!==x.sira||!b.isConnected||typeof u!=='string'||u.indexOf('blob:')!==0)return;
      var im=el('img');im.alt='';im.decoding='async';im.src=u;b.replaceChild(im,yer);
    },function(){});
  }
  if(ad){var s=el('span','kr-stok-ad',ad);b.appendChild(s)}
  b.addEventListener('click',function(){x.secim={id:id,tur:v.tur==='logo'?'logo':'gorsel',ad:ad};kapat()});
  return b;
}
function ara(ek){
  var bu=++x.sira;
  if(!ek){iskelet();x.ids=[];x.sonraki=null;x.daha.hidden=true}
  durumYaz('');x.daha.disabled=true;
  ctx.varlikAl().then(function(V){
    var etk=String(x.q.value||'').trim();
    return V.liste({tur:x.tur,etiket:etk||undefined,once:ek?x.sonraki:undefined}).then(function(j){
      if(bu!==x.sira)return;
      x.izgara.removeAttribute('aria-busy');x.daha.disabled=false;
      if(!ek)x.izgara.textContent='';
      if(!j||j.ok===false||!Array.isArray(j.varliklar)){if(!x.ids.length)x.izgara.textContent='';x.daha.hidden=true;durumYaz('hata',V.hataMesaj(j,DIL));return}
      var l=j.varliklar.filter(function(v){return v&&v.durum==='hazir'&&(v.tur==='gorsel'||v.tur==='logo')&&gecerliId(v.id)&&x.ids.indexOf(gecerliId(v.id))<0});
      l.forEach(function(v){x.izgara.appendChild(karo(V,v,!x.ids.length));x.ids.push(gecerliId(v.id))});
      x.sonraki=j.sonraki!=null&&j.sonraki!==''?j.sonraki:null;x.daha.hidden=!x.sonraki;
      if(!x.ids.length){
        if(x.sonraki){ara(true);return}
        /* ktux9 (OZ-2a): logo istenip hiç logo yoksa bir kez Görsel sekmesine geçilir (kit görseli de logo olarak kabul eder) */
        if(!etk&&x.tur==='logo'&&x.oto){x.oto=false;x.not.hidden=false;turSec('gorsel');ara(false);return}
        /* inceleme (7): görsel de yoksa logo notu boş listeyle çelişir — gizlenir */
        if(!etk&&x.tur==='gorsel')x.not.hidden=true;
        durumYaz('bos',etk?T('Bu etiketle eşleşen dosya yok.','No files match this tag.'):(x.tur==='logo'?LOGO_YOK():T('Kütüphanende henüz görsel yok.','No images in your library yet.')));
      }else x.durum.textContent=(x.not.hidden?'':x.not.textContent+' ')+x.ids.length+T(' dosya listelendi',' files listed');
    });
  }).then(null,function(){
    if(bu!==x.sira)return;x.izgara.removeAttribute('aria-busy');x.daha.disabled=false;x.daha.hidden=true;
    if(!x.ids.length)x.izgara.textContent='';
    durumYaz('hata',T('Kütüphane yüklenemedi. Bağlantını kontrol edip tekrar dene.','Couldn’t load your library. Check your connection and try again.'));
  });
}
function kapat(){if(!x)return;var g=x.dlg;if(g.close){if(g.open)g.close()}else{g.removeAttribute('open');kapandi()}}
/* ktux9 (YENİ-1): yalnız seçicinin istediği küçük resimler bırakılır; korunan küme (sayfanın ızgarası, kit yuvaları) ve seçilen dosya kalır */
function kapandi(){
  x.sira++;var V=window.smcVarlik,s=x.secim,kor=x.korunan||{has:function(){return false}};
  if(V&&typeof V.blobBirak==='function'&&x.istenen)x.istenen.forEach(function(id){if(!kor.has(id)&&!(s&&String(s.id)===id))V.blobBirak(id,'kucuk')});
  var sn=x.sonra;x.istenen=new Set();x.korunan=null;x.yukleAc=null;x.sonra=null;x.oto=false;
  x.izgara.textContent='';x.ids=[];
  var o=x.acan,cb=x.cb;x.acan=null;x.cb=null;x.secim=null;
  if(o&&o.isConnected&&o.focus)o.focus();
  if(s&&cb)cb(s);
  /* odak dönüşünden sonra (Yükle paneli odağı kendisi alır) */
  if(typeof sn==='function')sn();
}
/* o: {tur:'gorsel'|'logo', acan: odak dönüş öğesi, korunan: kapanınca bırakılmayacak küçük resim kimlikleri (ktux9),
   yukleAc: Kütüphane sayfasında "Kütüphaneye dosya yükle" bunu çağırır (ktux9)}; cb seçimde bir kez çağrılır */
function ac(o,cb){
  o=o||{};kur();x.acan=o.acan||d.activeElement;x.cb=typeof cb==='function'?cb:null;x.secim=null;
  x.korunan=new Set((Array.isArray(o.korunan)?o.korunan:[]).map(String));x.istenen=x.istenen||new Set();
  x.yukleAc=typeof o.yukleAc==='function'?o.yukleAc:null;x.oto=o.tur==='logo';x.not.hidden=true;
  turSec(o.tur==='logo'?'logo':'gorsel');x.q.value='';
  if(x.dlg.showModal){if(!x.dlg.open)x.dlg.showModal()}else x.dlg.setAttribute('open','');
  x.h.focus();ara(false);
}
return {ac:ac,kapat:kapat};
}};
})();
