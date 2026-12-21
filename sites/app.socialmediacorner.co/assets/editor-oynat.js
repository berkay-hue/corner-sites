/* editor-oynat.js?v=f1 — SMC Editör (E1a): önizleme oynatıcısı (window.smcEditorOynat). editor.js kurar, editor-cizelge.js'e dayanır.
   - Bileşim tuvalde: her an tek klip; kaynak C.yerlesim ile "kapla" (kırp, boşluk yok) ya da "sigdir" (tamamı görünür) çizilir.
     Tuval boyu C.oranBoyut(oran, 540) (önizleme; dışa aktarma E1b'de). Renk yazılmaz: boş alan tuvalin CSS zemininden (editor.css) görünür.
   - Video: <video crossOrigin="anonymous"> (imzalı URL, sunucu ACAO yalnız app kökeni; tuval kirlenmez). Kare requestVideoFrameCallback
     ile çizilir (kare anı mediaTime'dan); rVFC yoksa timeupdate + rAF yedeği. Klip sonu bit'te; sıradaki klibe geçilir.
   - Bellek: aynı anda en çok HAVUZ (2) <video> yüklü — şimdiki klibin kaynağı + sıradaki farklı kaynaklı video (havuzPlan, slotAta saf).
     Plandan düşen yuvanın src'si kaldırılıp load() ile bırakılır. Görseller de en çok 2 (şimdiki + sıradaki), düşen o.birak ile bırakılır.
   - İmzalı URL 15 dk geçerli: yuvada hata olursa bir kez o.yenile ile yeni URL alınır, konum korunur; yine olmazsa olay('hata').
     MEDIA_ERR_SRC_NOT_SUPPORTED (4) "oynatilamaz" (çoğunlukla HEVC/.mov), öbürleri "yuklenemedi".
   - Görsel klip: sabit süre (klibin bit değeri), saat rAF + performance.now.
   Ağ isteğini oynatıcı yapmaz: URL'yi o.url(kaynak, tur) verir (null = medya yok, ör. ÖRNEK kip). DOM'suz saf işlevler module.exports ile
   Node testine açılır. Metinler M sözlüğünde (tr/en aynı anahtarlar; tools/i18n-parity.mjs bu dosyayı denetler). */
(function(kok){
'use strict';
var M={tr:{
  oynatilamaz:'Bu video tarayıcında oynatılamıyor. iPhone videosuysa (HEVC) MP4 (H.264) olarak kaydedip yeniden ekle.',
  yuklenemedi:'Klip yüklenemedi. Bağlantını kontrol edip yeniden dene.',
  hazirlaniyor:'Klip hazırlanıyor…',
  tuval:'Önizleme'
},en:{
  oynatilamaz:'Your browser can’t play this video. If it’s an iPhone video (HEVC), save it as MP4 (H.264) and add it again.',
  yuklenemedi:'The clip couldn’t be loaded. Check your connection and try again.',
  hazirlaniyor:'Preparing clip…',
  tuval:'Preview'
}};
var HAVUZ=2,ONIZ_KISA=540,SON_PAY=1/60;

function videoMu(k){return !!k&&typeof k==='object'&&k.tur!=='gorsel'&&typeof k.kaynak==='string'&&k.kaynak!==''}
function gorselMu(k){return !!k&&typeof k==='object'&&k.tur==='gorsel'&&typeof k.kaynak==='string'&&k.kaynak!==''}
// Yüklü tutulacak kaynaklar: i'deki klip (türü uyuyorsa) + ondan sonraki, farklı kaynaklı ilk klip; en çok HAVUZ
function plan(klipler,i,uyar){
  var p=[];if(!Array.isArray(klipler))return p;
  var n=typeof i==='number'&&Number.isInteger(i)&&i>=0?i:0;
  if(uyar(klipler[n]))p.push(klipler[n].kaynak);
  for(var j=n+1;j<klipler.length&&p.length<HAVUZ;j++){var k=klipler[j];if(uyar(k)&&p.indexOf(k.kaynak)<0){p.push(k.kaynak);break}}
  return p;
}
function havuzPlan(klipler,i){return plan(klipler,i,videoMu)}
function gorselPlan(klipler,i){return plan(klipler,i,gorselMu)}
// Yuva ataması: plandaki kaynak zaten bir yuvadaysa yerinde kalır (yeniden yüklenmez); plandan düşen yuva boşalır ('');
// yeni kaynak ilk boş yuvaya. Dönüş her zaman HAVUZ uzunlukta.
function slotAta(mevcut,p){
  var y=[],s,i;p=Array.isArray(p)?p:[];
  for(s=0;s<HAVUZ;s++){var m=mevcut&&mevcut[s];y.push(typeof m==='string'&&m&&p.indexOf(m)>=0?m:'')}
  for(i=0;i<p.length;i++){if(y.indexOf(p[i])<0){var b=y.indexOf('');if(b>=0)y[b]=p[i]}}
  return y;
}
// Video klipte an: kaynak anından çizelge anı (klip içinde sınırlı)
function videoAn(z,klip,medya){var s=klip.bit-klip.bas,y=medya-klip.bas;return z+(y<0?0:(y>s?s:y))}

function olustur(o){
  var d=o.belge||(kok&&kok.document),C=o.C||(kok&&kok.smcEditorCizelge),tuval=o.tuval,ctx=tuval&&tuval.getContext?tuval.getContext('2d'):null;
  var olay=typeof o.olay==='function'?o.olay:function(){};
  var D={klipler:[],oran:'9:16',kip:'kapla',t:0,oynuyor:false,index:-1};
  var yuvalar=[],resimler=new Map(),raf=0,sonKare=0,duvar=0,duvarT=0,bitti=false;
  var rvfc=false;

  function simdi(){return kok&&kok.performance&&typeof kok.performance.now==='function'?kok.performance.now():Date.now()}
  function istekKare(f){return kok&&typeof kok.requestAnimationFrame==='function'?kok.requestAnimationFrame(f):0}
  function iptalKare(n){if(n&&kok&&typeof kok.cancelAnimationFrame==='function')kok.cancelAnimationFrame(n)}
  function boyutla(){var b=C.oranBoyut(D.oran,ONIZ_KISA);if(tuval&&(tuval.width!==b.w||tuval.height!==b.h)){tuval.width=b.w;tuval.height=b.h}}
  function temizle(){if(ctx&&tuval)ctx.clearRect(0,0,tuval.width,tuval.height)}
  function ciz(el,w,h){
    if(!ctx||!tuval||!(w>0&&h>0))return false;
    var r=C.yerlesim(w,h,tuval.width,tuval.height,D.kip);
    temizle();try{ctx.drawImage(el,r.x,r.y,r.w,r.h)}catch(e){return false}
    return true;
  }
  function klip(){return D.klipler[D.index]||null}
  function yuvaBul(kaynak){for(var i=0;i<yuvalar.length;i++)if(yuvalar[i].kaynak===kaynak)return yuvalar[i];return null}

  /* ---- video yuvaları (en çok HAVUZ <video>) ---- */
  function yuvaYap(){
    var v=d.createElement('video');
    v.crossOrigin='anonymous';v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.muted=false;
    var y={el:v,kaynak:'',hazir:false,hata:'',yenilendi:false,bekleyen:null,nesil:0,yok:false};
    v.addEventListener('loadeddata',function(){y.hazir=true;y.yenilendi=false;y.hata='';
      if(y.bekleyen!=null){var t=y.bekleyen;y.bekleyen=null;konumla(y,t)}
      else if(y===simdikiYuva()&&!D.oynuyor)ciz(v,v.videoWidth,v.videoHeight);
      if(y===simdikiYuva())olay('bekle',false)});
    v.addEventListener('seeked',function(){if(y===simdikiYuva()&&!D.oynuyor)ciz(v,v.videoWidth,v.videoHeight)});
    v.addEventListener('error',function(){
      if(!y.kaynak)return;
      var kod=v.error&&v.error.code===4?'oynatilamaz':'yuklenemedi',konum=y.hazir?v.currentTime:y.bekleyen;
      if(!y.yenilendi&&typeof o.yenile==='function'){
        y.yenilendi=true;y.hazir=false;var n=y.nesil,k=y.kaynak;
        Promise.resolve(o.yenile(k)).then(function(u){if(y.nesil!==n||!u)return;y.bekleyen=konum!=null?konum:null;v.src=u;v.load()},
          function(){if(y.nesil===n)yuvaHata(y,'yuklenemedi')});
        return;
      }
      yuvaHata(y,kod);
    });
    v.addEventListener('timeupdate',function(){if(!rvfc&&y===simdikiYuva()&&D.oynuyor)videoAdim(v.currentTime)});
    // Klibin bit'i gerçek süreyi aşıyorsa (kütüphane süresi 0,1'e yuvarlı) video 'ended' olur: sıradaki klibe geç, takılma
    v.addEventListener('ended',function(){if(y===simdikiYuva()&&D.oynuyor)sonraki()});
    if(o.kap&&o.kap.appendChild)o.kap.appendChild(v);
    return y;
  }
  function yuvaHata(y,kod){y.hata=kod;y.hazir=false;if(y===simdikiYuva()){if(D.oynuyor)durdur();olay('bekle',false);olay('hata',{kod:kod,kaynak:y.kaynak})}}
  function yuvaBosalt(y){
    y.nesil++;y.kaynak='';y.hazir=false;y.hata='';y.bekleyen=null;y.yenilendi=false;
    try{y.el.pause();y.el.removeAttribute('src');y.el.load()}catch(e){}
  }
  function yuvaYukle(y,kaynak){
    y.nesil++;y.kaynak=kaynak;y.hazir=false;y.hata='';y.bekleyen=null;y.yenilendi=false;var n=y.nesil;
    var u=o.url?o.url(kaynak,'video'):null;
    y.yok=!u;if(!u)return;
    Promise.resolve(u).then(function(url){if(y.nesil!==n||!url)return;y.el.src=url;y.el.load()},function(){if(y.nesil===n)yuvaHata(y,'yuklenemedi')});
  }
  function simdikiYuva(){var k=klip();return videoMu(k)?yuvaBul(k.kaynak):null}
  function havuzKur(){
    var p=havuzPlan(D.klipler,D.index),mevcut=yuvalar.map(function(y){return y.kaynak}),hedef=slotAta(mevcut,p);
    for(var s=0;s<HAVUZ;s++){
      if(!hedef[s]){if(yuvalar[s]&&yuvalar[s].kaynak)yuvaBosalt(yuvalar[s]);continue}
      if(!yuvalar[s])yuvalar[s]=yuvaYap();
      if(yuvalar[s].kaynak!==hedef[s])yuvaYukle(yuvalar[s],hedef[s]);
    }
    // görseller: şimdiki + sıradaki; plandan düşen bırakılır
    var gp=gorselPlan(D.klipler,D.index);
    resimler.forEach(function(r,k){if(gp.indexOf(k)<0){resimler.delete(k);if(typeof o.birak==='function')o.birak(k,'gorsel')}});
    gp.forEach(function(k){if(resimler.has(k))return;var r={img:null,hazir:false,hata:''};resimler.set(k,r);
      var u=o.url?o.url(k,'gorsel'):null;if(!u)return;
      Promise.resolve(u).then(function(url){if(resimler.get(k)!==r||!url)return;var im=d.createElement('img');im.decoding='async';
        im.addEventListener('load',function(){if(resimler.get(k)!==r)return;r.hazir=true;var ky=klip();if(ky&&ky.kaynak===k){olay('bekle',false);if(!D.oynuyor)ciz(im,im.naturalWidth,im.naturalHeight)}});
        im.addEventListener('error',function(){r.hata='yuklenemedi';var ky=klip();if(ky&&ky.kaynak===k){olay('bekle',false);olay('hata',{kod:'yuklenemedi',kaynak:k})}});
        r.img=im;im.src=url},function(){r.hata='yuklenemedi'});
    });
  }

  /* ---- konum ---- */
  function konumla(y,kt){
    if(!y.hazir){y.bekleyen=kt;return}
    if(Math.abs(y.el.currentTime-kt)<0.03){if(!D.oynuyor)ciz(y.el,y.el.videoWidth,y.el.videoHeight);return}
    try{y.el.currentTime=kt}catch(e){}
  }
  function indexKur(i){
    if(i===D.index)return;
    var eski=simdikiYuva();D.index=i;var yeni=simdikiYuva();
    if(eski&&eski!==yeni)try{eski.el.pause()}catch(e){}
    havuzKur();
  }
  function kareGoster(){
    var k=klip(),z=C.zamanKlip(D.klipler,D.t);
    if(!k||!z){temizle();olay('bekle',false);return}
    if(videoMu(k)){var y=yuvaBul(k.kaynak);if(!y){temizle();return}
      if(y.hata){temizle();olay('bekle',false);olay('hata',{kod:y.hata,kaynak:k.kaynak});return}
      if(y.yok){temizle();olay('bekle',false);return}
      olay('bekle',!y.hazir);konumla(y,z.kaynakT);return}
    var r=resimler.get(k.kaynak);
    if(r&&r.hazir&&r.img){olay('bekle',false);ciz(r.img,r.img.naturalWidth,r.img.naturalHeight)}else{temizle();olay('bekle',!!(r&&!r.hata&&r.img===null))}
  }
  function git(t){
    var top=C.toplamSure(D.klipler),x=typeof t==='number'&&isFinite(t)?t:0;
    D.t=x<0?0:(x>top?top:x);bitti=false;
    var z=C.zamanKlip(D.klipler,D.t);indexKur(z?z.index:-1);
    if(D.oynuyor){klipBaslat();return}
    kareGoster();olay('zaman',D.t);
  }

  /* ---- oynatma ---- */
  function videoAdim(medya){
    var k=klip(),z=C.zamanKlip(D.klipler,D.t);if(!k||!z||!videoMu(k))return;
    var bas=C.klipBaslangic(D.klipler,D.index);
    D.t=C.yuvarla(videoAn(bas,k,medya));olay('zaman',D.t);
    if(medya>=k.bit-SON_PAY)sonraki();
  }
  function kareIste(y){
    if(!rvfc||!D.oynuyor)return;
    y.el.requestVideoFrameCallback(function(now,meta){
      if(!D.oynuyor||y!==simdikiYuva())return;
      sonKare=simdi();ciz(y.el,y.el.videoWidth,y.el.videoHeight);
      videoAdim(meta&&typeof meta.mediaTime==='number'?meta.mediaTime:y.el.currentTime);
      if(D.oynuyor&&y===simdikiYuva())kareIste(y);
    });
  }
  function dongu(){
    raf=0;if(!D.oynuyor)return;
    var k=klip(),vy=videoMu(k)?yuvaBul(k.kaynak):null;
    // görsel klip ya da medyası olmayan video (ÖRNEK kip): saat duvar saatinden
    if(gorselMu(k)||(vy&&vy.yok)){
      var bas=C.klipBaslangic(D.klipler,D.index),t=duvarT+(simdi()-duvar)/1000;
      var r=gorselMu(k)?resimler.get(k.kaynak):null;if(r&&r.hazir&&r.img)ciz(r.img,r.img.naturalWidth,r.img.naturalHeight);
      D.t=C.yuvarla(Math.min(t,bas+C.klipSure(k)));olay('zaman',D.t);
      if(t>=bas+C.klipSure(k)-SON_PAY){sonraki();if(!D.oynuyor)return}
    }else if(videoMu(k)){
      var y=yuvaBul(k.kaynak);
      // rVFC yoksa ya da kare gelmiyorsa (gizli/arka plan) yedek çizim + saat
      if(y&&y.hazir&&(!rvfc||simdi()-sonKare>300)){ciz(y.el,y.el.videoWidth,y.el.videoHeight);if(!rvfc||y.el.paused)videoAdim(y.el.currentTime)}
    }
    raf=istekKare(dongu);
  }
  function klipBaslat(){
    var k=klip(),z=C.zamanKlip(D.klipler,D.t);
    if(!k||!z){durdur();return}
    duvar=simdi();duvarT=D.t;
    if(videoMu(k)){
      var y=yuvaBul(k.kaynak);if(!y){durdur();return}
      if(y.hata){durdur();olay('hata',{kod:y.hata,kaynak:k.kaynak});return}
      if(y.yok){if(!raf)raf=istekKare(dongu);return}
      rvfc=typeof y.el.requestVideoFrameCallback==='function';
      if(Math.abs(y.el.currentTime-z.kaynakT)>0.05)konumla(y,z.kaynakT);
      if(!y.hazir&&!y.yok)olay('bekle',true);
      var p;try{p=y.el.play()}catch(e){p=null}
      if(p&&typeof p.catch==='function')p.catch(function(){if(!D.oynuyor||y!==simdikiYuva())return;y.el.muted=true;
        var q;try{q=y.el.play()}catch(e){q=null}if(q&&typeof q.catch==='function')q.catch(function(){})});
      kareIste(y);
    }
    if(!raf)raf=istekKare(dongu);
  }
  function sonraki(){
    var i=D.index+1;
    if(i>=D.klipler.length){D.t=C.toplamSure(D.klipler);olay('zaman',D.t);bitti=true;durdur();olay('bitti',D.t);return}
    D.t=C.klipBaslangic(D.klipler,i);indexKur(i);klipBaslat();
  }
  function oynat(){
    if(D.oynuyor||!D.klipler.length)return;
    if(bitti||D.t>=C.toplamSure(D.klipler)-SON_PAY){D.t=0;bitti=false;var z=C.zamanKlip(D.klipler,0);indexKur(z?z.index:-1)}
    D.oynuyor=true;olay('durum',{oynuyor:true});klipBaslat();
  }
  function durdur(){
    if(!D.oynuyor)return;
    D.oynuyor=false;iptalKare(raf);raf=0;
    yuvalar.forEach(function(y){try{y.el.pause()}catch(e){}});
    olay('durum',{oynuyor:false});
  }
  function yukle(klipler,oran,kip){
    var oynuyordu=D.oynuyor;durdur();
    D.klipler=Array.isArray(klipler)?klipler:[];D.oran=oran||D.oran;D.kip=kip==='sigdir'?'sigdir':'kapla';
    boyutla();D.index=-2;git(D.t);
    return oynuyordu;
  }
  function yokEt(){
    durdur();
    yuvalar.forEach(function(y){yuvaBosalt(y);if(y.el.parentNode)y.el.parentNode.removeChild(y.el)});yuvalar=[];
    resimler.forEach(function(r,k){if(typeof o.birak==='function')o.birak(k,'gorsel')});resimler.clear();
  }
  boyutla();
  return {yukle:yukle,git:git,oynat:oynat,durdur:durdur,yokEt:yokEt,
    t:function(){return D.t},oynuyorMu:function(){return D.oynuyor},
    yuklu:function(){return yuvalar.filter(function(y){return !!y.kaynak}).map(function(y){return y.kaynak})}};
}

var O={M:M,HAVUZ:HAVUZ,ONIZ_KISA:ONIZ_KISA,videoMu:videoMu,gorselMu:gorselMu,havuzPlan:havuzPlan,gorselPlan:gorselPlan,slotAta:slotAta,videoAn:videoAn,
  olustur:olustur,metin:function(dil,k){var s=M[dil==='en'?'en':'tr'];return Object.prototype.hasOwnProperty.call(s,k)?s[k]:k}};
if(kok)kok.smcEditorOynat=O;
if(typeof module==='object'&&module.exports){module.exports=O}
})(typeof window!=='undefined'?window:null);
