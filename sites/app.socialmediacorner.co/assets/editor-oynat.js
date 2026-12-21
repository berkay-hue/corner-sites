/* editor-oynat.js?v=f5 — SMC Editör (E1a+E1b+E2+E6c): önizleme oynatıcısı (window.smcEditorOynat). editor.js kurar, editor-cizelge.js'e dayanır.
   - Bileşim tuvalde: her an tek klip; kaynak C.yerlesim ile "kapla" (kırp, boşluk yok) ya da "sigdir" (tamamı görünür) çizilir.
     Tuval boyu C.oranBoyut(oran, 540) (önizleme; dışa aktarma E1b'de). Renk yazılmaz: boş alan tuvalin CSS zemininden (editor.css) görünür.
   - Video: <video crossOrigin="anonymous"> (imzalı URL, sunucu ACAO yalnız app kökeni; tuval kirlenmez). Kare requestVideoFrameCallback
     ile çizilir (kare anı mediaTime'dan); rVFC yoksa timeupdate + rAF yedeği. Klip sonu bit'te; sıradaki klibe geçilir.
     Her yuvada tek rVFC zinciri: y.kare nesil sayacı her kareIste/durdur'da artar, eski zincirin geri çağırması (varsa
     cancelVideoFrameCallback ile de iptal edilir) hiçbir şey yapmaz. Arama sürerken (seeking) gelen kare adım saymaz: aynı videodan
     sırası değişmiş kliplerde ([5-10] → [0-5]) eski mediaTime yeni klibi atlatmaz.
   - Bellek: aynı anda en çok HAVUZ (2) <video> yüklü — şimdiki klip + sıradaki video klip (havuzPlan, slotAta saf). E6c (H9): yuva
     kaynağa değil klibe bağlıdır (anahtar "kaynak#index"): sıradaki klip aynı kaynaktan olsa da (bölünmüş klip) öbür yuvaya yüklenir
     ve kendi bas'ına önceden konumlanır (onKonum: yüklenince currentTime=bas, seeked ile hazır). Geçiş anında yeni yuva zaten doğru
     karede durur: aramasız oynatılır, değişen yalnız tuvale hangi yuvanın çizildiğidir. Aynı kaynaklı yuva yeni anahtara geçerken
     yeniden yüklenmez (slotAta önce aynı kaynağı aynı yuvada tutar, yuvaYukle src'yi korur, yalnız konumlar).
     Plandan düşen yuvanın src'si kaldırılıp load() ile bırakılır. Görseller de en çok 2 (şimdiki + sıradaki), düşen o.birak ile bırakılır.
   - İmzalı URL 15 dk geçerli: yuvada hata olursa bir kez o.yenile ile yeni URL alınır, konum korunur; oynatma sürüyorsa yeni URL
     yüklenince (loadeddata) klip yeniden başlatılır (donmaz); yine olmazsa olay('hata').
   - Otomatik oynatma politikası play()'i reddederse (NotAllowedError) yuva sessize alınır; kullanıcı Oynat'a basınca ses geri açılır.
     MEDIA_ERR_SRC_NOT_SUPPORTED (4) "oynatilamaz" (çoğunlukla HEVC/.mov), öbürleri "yuklenemedi".
   - Görsel klip: sabit süre (klibin bit değeri), saat rAF + performance.now.
   - E1b metin katmanı: yukle(klipler, oran, kip, metinler); o anda görünen metinler (C.aktifMetinler) her çizimden sonra metinCiz ile
     karenin üstüne yazılır. metinCiz saf çizim işlevidir (dışa aktarma editor-disa.js aynısını kullanır: önizleme = çıktı). Metin
     beyaz + koyu kontur (video üstünde okunur; tuval rengi CSS'ten gelmez, kare içeriğidir).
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
var METIN_SATIR=3,METIN_GEN=0.86,METIN_PUNTO=0.065;

// Metin katmanı çizimi: metinler = o anda görünenler ([{metin, konum}]); boşsa tuvale dokunmaz. Kelime kaydırma en çok 3 satır
// (taşan kısım "…"), genişlik karenin %86'sı; punto kısa kenarın %6,5'i. Konum: ust (üstten %8), orta (ortalı), alt (alttan %8).
function satirlar(ctx,metin,azami){
  var kel=String(metin).split(/\s+/).filter(Boolean),o=[],sat='';
  for(var i=0;i<kel.length;i++){
    var dene=sat?sat+' '+kel[i]:kel[i];
    if(!sat||ctx.measureText(dene).width<=azami){sat=dene;continue}
    o.push(sat);sat=kel[i];
    if(o.length===METIN_SATIR){sat='';o[METIN_SATIR-1]=o[METIN_SATIR-1]+'…';break}
  }
  if(sat)o.push(sat);
  return o;
}
function metinCiz(ctx,w,h,metinler){
  if(!ctx||!Array.isArray(metinler)||!metinler.length||!(w>0&&h>0)||typeof ctx.fillText!=='function')return 0;
  var punto=Math.max(12,Math.round(Math.min(w,h)*METIN_PUNTO)),ara=Math.round(punto*1.25),pay=Math.round(h*0.08),n=0;
  if(typeof ctx.save==='function')ctx.save();
  ctx.font='600 '+punto+'px Inter, system-ui, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=Math.max(2,Math.round(punto*0.16));
  ctx.strokeStyle='rgba(0,0,0,0.72)';ctx.fillStyle='#ffffff';
  for(var i=0;i<metinler.length;i++){
    var m=metinler[i];if(!m||typeof m.metin!=='string'||!m.metin)continue;
    var sat=satirlar(ctx,m.metin,w*METIN_GEN),yuk=sat.length*ara;
    var ust=m.konum==='ust'?pay:(m.konum==='orta'?(h-yuk)/2:h-pay-yuk);
    for(var j=0;j<sat.length;j++){
      var y=ust+ara*j+ara/2;
      if(typeof ctx.strokeText==='function')ctx.strokeText(sat[j],w/2,y);
      ctx.fillText(sat[j],w/2,y);
    }
    n++;
  }
  if(typeof ctx.restore==='function')ctx.restore();
  return n;
}

function videoMu(k){return !!k&&typeof k==='object'&&k.tur!=='gorsel'&&typeof k.kaynak==='string'&&k.kaynak!==''}
function gorselMu(k){return !!k&&typeof k==='object'&&k.tur==='gorsel'&&typeof k.kaynak==='string'&&k.kaynak!==''}
// Yuva anahtarı: kaynak + '#' + klip sırası (aynı kaynağın iki parçası iki ayrı yuva alır); anahtarKaynak geri çözer
function anahtarYap(kaynak,i){return String(kaynak)+'#'+i}
function anahtarKaynak(a){a=typeof a==='string'?a:'';var j=a.lastIndexOf('#');return j>=0&&/^\d+$/.test(a.slice(j+1))?a.slice(0,j):a}
function anahtarSira(a){a=typeof a==='string'?a:'';var j=a.lastIndexOf('#'),n=j>=0?Number(a.slice(j+1)):NaN;return j>=0&&/^\d+$/.test(a.slice(j+1))?n:-1}
function sira(i){return typeof i==='number'&&Number.isInteger(i)&&i>=0?i:0}
// Görsel: yüklü tutulacak kaynaklar — i'deki klip (görselse) + ondan sonraki, farklı kaynaklı ilk görsel; en çok HAVUZ
function plan(klipler,i,uyar){
  var p=[];if(!Array.isArray(klipler))return p;
  var n=sira(i);
  if(uyar(klipler[n]))p.push(klipler[n].kaynak);
  for(var j=n+1;j<klipler.length&&p.length<HAVUZ;j++){var k=klipler[j];if(uyar(k)&&p.indexOf(k.kaynak)<0){p.push(k.kaynak);break}}
  return p;
}
// Video (E6c H9): yüklü tutulacak yuva anahtarları — i'deki klip (videoysa) + ondan sonraki ilk video klip, AYNI kaynaktan olsa da
// (bölme noktasında aynı <video>'yu ileri sarmak yerine öbür yuva önceden konumlanır); en çok HAVUZ
function havuzPlan(klipler,i){
  var p=[];if(!Array.isArray(klipler))return p;
  var n=sira(i);
  if(videoMu(klipler[n]))p.push(anahtarYap(klipler[n].kaynak,n));
  for(var j=n+1;j<klipler.length&&p.length<HAVUZ;j++){if(videoMu(klipler[j])){p.push(anahtarYap(klipler[j].kaynak,j));break}}
  return p;
}
function gorselPlan(klipler,i){return plan(klipler,i,gorselMu)}
// Yuva ataması: plandaki anahtar zaten bir yuvadaysa yerinde kalır (yeniden yüklenmez); plandan düşen yuva boşalır ('');
// yeni anahtar önce aynı kaynağı taşıyan boşalan yuvaya (src korunur, yalnız konumlanır), yoksa ilk boş yuvaya. Dönüş her zaman HAVUZ uzunlukta.
function slotAta(mevcut,p){
  var y=[],s,i,b;p=Array.isArray(p)?p:[];
  for(s=0;s<HAVUZ;s++){var m=mevcut&&mevcut[s];y.push(typeof m==='string'&&m&&p.indexOf(m)>=0?m:'')}
  for(i=0;i<p.length;i++){
    if(y.indexOf(p[i])>=0)continue;b=-1;
    for(s=0;s<HAVUZ&&b<0;s++)if(!y[s]&&mevcut&&typeof mevcut[s]==='string'&&mevcut[s]&&anahtarKaynak(mevcut[s])===anahtarKaynak(p[i]))b=s;
    if(b<0)b=y.indexOf('');
    if(b>=0)y[b]=p[i];
  }
  return y;
}
// Video klipte an: kaynak anından çizelge anı (klip içinde sınırlı)
function videoAn(z,klip,medya){var s=klip.bit-klip.bas,y=medya-klip.bas;return z+(y<0?0:(y>s?s:y))}

function olustur(o){
  var d=o.belge||(kok&&kok.document),C=o.C||(kok&&kok.smcEditorCizelge),tuval=o.tuval,ctx=tuval&&tuval.getContext?tuval.getContext('2d'):null;
  var olay=typeof o.olay==='function'?o.olay:function(){};
  var D={klipler:[],metinler:[],oran:'9:16',kip:'kapla',t:0,oynuyor:false,index:-1,ek:null};
  var yuvalar=[],resimler=new Map(),raf=0,sonKare=0,duvar=0,duvarT=0,bitti=false;
  var rvfc=false,sesBekle=false;

  function simdi(){return kok&&kok.performance&&typeof kok.performance.now==='function'?kok.performance.now():Date.now()}
  function istekKare(f){return kok&&typeof kok.requestAnimationFrame==='function'?kok.requestAnimationFrame(f):0}
  function iptalKare(n){if(n&&kok&&typeof kok.cancelAnimationFrame==='function')kok.cancelAnimationFrame(n)}
  function boyutla(){var b=C.oranBoyut(D.oran,ONIZ_KISA);if(tuval&&(tuval.width!==b.w||tuval.height!==b.h)){tuval.width=b.w;tuval.height=b.h}}
  // metin katmanı: görünür metin yoksa hiçbir şey çizmez
  // E2 eki (editor-ses katman): sıra kararma → metinler → altyazı + logo; dışa aktarma (editor-disa) aynı işlevleri aynı sırayla çağırır
  function katman(){
    if(!ctx||!tuval)return;var e=D.ek;
    if(e&&typeof e.gecisCiz==='function')e.gecisCiz(ctx,tuval.width,tuval.height,D.t);
    if(D.metinler.length&&C.aktifMetinler)metinCiz(ctx,tuval.width,tuval.height,C.aktifMetinler(D.metinler,D.t));
    if(e&&typeof e.ustCiz==='function')e.ustCiz(ctx,tuval.width,tuval.height,D.t);
  }
  // E2 klip ses düzeyi: <video>.volume en çok 1 (önizleme %100'e kırpar; üstü dışa aktarmada), kararmada ses de söner.
  // iOS Safari'de volume salt okunur: sessiz / %0 / kararmanın dibi muted ile uygulanır (otomatik oynatma reddi sessizi korunur)
  function sesAyar(y){
    var e=D.ek;if(!y||!e||typeof e.kazanc!=='function')return;
    var g=e.kazanc(D.index),a=typeof e.alfa==='function'?e.alfa(D.t):0,v=g*(1-a);
    v=v>1?1:(v>0?v:0);if(Math.abs(y.el.volume-v)>0.005){try{y.el.volume=v}catch(e2){}}
    var m=!!y.otoSessiz||v<0.01;if(y.el.muted!==m)y.el.muted=m;
  }
  function ekSes(ad){var e=D.ek;if(ad==='sesOynat'||ad==='sesDur')sesBekle=false;if(e&&typeof e[ad]==='function')e[ad](D.t,function(){return D.t})}
  // E2 önizleme sesi (WebAudio) video saatine bağlı kalır: video beklerken durur, sürünce D.t'den yeniden başlar; kayma ek'te ölçülür
  function sesBeklet(){if(!sesBekle){ekSes('sesDur');sesBekle=true}}
  function sesSurdur(){if(sesBekle)ekSes('sesOynat')}
  function sesHizala(){var e=D.ek;if(!sesBekle&&D.oynuyor&&e&&typeof e.sesHizala==='function')e.sesHizala(D.t)}
  function temizle(){if(ctx&&tuval){ctx.clearRect(0,0,tuval.width,tuval.height);katman()}}
  function ciz(el,w,h){
    if(!ctx||!tuval||!(w>0&&h>0))return false;
    var r=C.yerlesim(w,h,tuval.width,tuval.height,D.kip);
    ctx.clearRect(0,0,tuval.width,tuval.height);try{ctx.drawImage(el,r.x,r.y,r.w,r.h)}catch(e){return false}
    katman();
    return true;
  }
  function klip(){return D.klipler[D.index]||null}
  function yuvaBul(a){if(!a)return null;for(var i=0;i<yuvalar.length;i++)if(yuvalar[i].anahtar===a)return yuvalar[i];return null}

  /* ---- video yuvaları (en çok HAVUZ <video>) ---- */
  function yuvaYap(){
    var v=d.createElement('video');
    v.crossOrigin='anonymous';v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.muted=false;
    var y={el:v,kaynak:'',anahtar:'',hazir:false,hata:'',yenilendi:false,bekleyen:null,nesil:0,yok:false,kare:0,kareId:0,otoSessiz:false};
    v.addEventListener('loadeddata',function(){y.hazir=true;y.yenilendi=false;y.hata='';
      if(y.bekleyen!=null){var t=y.bekleyen;y.bekleyen=null;konumla(y,t)}
      else if(y===simdikiYuva()&&!D.oynuyor)ciz(v,v.videoWidth,v.videoHeight);
      if(y===simdikiYuva()){olay('bekle',false);
        // URL yenilendi ya da ilk yükleme oynatma sırasında bitti: video duraklamış olabilir, klibi yeniden başlat (play + kare zinciri)
        if(D.oynuyor)klipBaslat()}});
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
    v.addEventListener('waiting',function(){if(y===simdikiYuva()&&D.oynuyor)sesBeklet()});
    v.addEventListener('playing',function(){if(y===simdikiYuva()&&D.oynuyor)sesSurdur()});
    // Klibin bit'i gerçek süreyi aşıyorsa (kütüphane süresi 0,1'e yuvarlı) video 'ended' olur: sıradaki klibe geç, takılma
    v.addEventListener('ended',function(){if(y===simdikiYuva()&&D.oynuyor)sonraki()});
    if(o.kap&&o.kap.appendChild)o.kap.appendChild(v);
    return y;
  }
  function yuvaHata(y,kod){y.hata=kod;y.hazir=false;if(y===simdikiYuva()){if(D.oynuyor)durdur();olay('bekle',false);olay('hata',{kod:kod,kaynak:y.kaynak})}}
  function kareKes(y){
    y.kare++;var id=y.kareId;y.kareId=0;
    if(id&&typeof y.el.cancelVideoFrameCallback==='function')try{y.el.cancelVideoFrameCallback(id)}catch(e){}
  }
  function yuvaBosalt(y){
    kareKes(y);y.nesil++;y.kaynak='';y.anahtar='';y.hazir=false;y.hata='';y.bekleyen=null;y.yenilendi=false;
    try{y.el.pause();y.el.removeAttribute('src');y.el.load()}catch(e){}
  }
  // a = "kaynak#index". Aynı kaynak zaten bu yuvadaysa (hatasız) src korunur: yalnız anahtar değişir, onKonum yeni bas'a sarar.
  // Yeni yüklemede ilk konum klibin bas'ı (bekleyen): loadeddata → konumla → currentTime=bas → seeked
  function yuvaYukle(y,a){
    var kaynak=anahtarKaynak(a),k=D.klipler[anahtarSira(a)];
    if(y.kaynak===kaynak&&!y.hata){y.anahtar=a;return}
    y.nesil++;y.kaynak=kaynak;y.anahtar=a;y.hazir=false;y.hata='';y.bekleyen=videoMu(k)&&typeof k.bas==='number'?k.bas:null;y.yenilendi=false;var n=y.nesil;
    var u=o.url?o.url(kaynak,'video'):null;
    y.yok=!u;if(!u)return;
    Promise.resolve(u).then(function(url){if(y.nesil!==n||!url)return;y.el.src=url;y.el.load()},function(){if(y.nesil===n)yuvaHata(y,'yuklenemedi')});
  }
  // Şimdiki olmayan (sıradaki) yuvayı duraklat ve klibinin bas'ına konumla; hazır değilse yüklenince (bekleyen)
  function onKonum(y){
    var k=D.klipler[anahtarSira(y.anahtar)];if(!videoMu(k)||typeof k.bas!=='number'||y.hata||y.yok)return;
    kareKes(y);try{if(!y.el.paused)y.el.pause()}catch(e){}
    konumla(y,k.bas);
  }
  function simdikiYuva(){var k=klip();return videoMu(k)?yuvaBul(anahtarYap(k.kaynak,D.index)):null}
  function havuzKur(){
    var p=havuzPlan(D.klipler,D.index),mevcut=yuvalar.map(function(y){return y.anahtar}),hedef=slotAta(mevcut,p);
    for(var s=0;s<HAVUZ;s++){
      if(!hedef[s]){if(yuvalar[s]&&yuvalar[s].kaynak)yuvaBosalt(yuvalar[s]);continue}
      if(!yuvalar[s])yuvalar[s]=yuvaYap();
      if(yuvalar[s].anahtar!==hedef[s])yuvaYukle(yuvalar[s],hedef[s]);
    }
    var sy=simdikiYuva();
    for(s=0;s<yuvalar.length;s++)if(yuvalar[s].anahtar&&yuvalar[s]!==sy)onKonum(yuvalar[s]);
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
    if(Math.abs(y.el.currentTime-kt)<0.03){if(!D.oynuyor&&y===simdikiYuva())ciz(y.el,y.el.videoWidth,y.el.videoHeight);return}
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
    if(videoMu(k)){var y=simdikiYuva();if(!y){temizle();return}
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
    if(D.oynuyor){klipBaslat();ekSes('sesOynat');return}
    kareGoster();olay('zaman',D.t);
  }

  /* ---- oynatma ---- */
  function videoAdim(medya){
    var k=klip(),z=C.zamanKlip(D.klipler,D.t);if(!k||!z||!videoMu(k))return;
    var bas=C.klipBaslangic(D.klipler,D.index);
    D.t=C.yuvarla(videoAn(bas,k,medya));sesAyar(simdikiYuva());sesHizala();olay('zaman',D.t);
    if(medya>=k.bit-SON_PAY)sonraki();
  }
  // Yuva başına TEK zincir: yeni istek eskisini geçersiz kılar (nesil) ve varsa iptal eder
  function kareIste(y){
    kareKes(y);
    if(!rvfc||!D.oynuyor)return;
    var g=y.kare;
    y.kareId=y.el.requestVideoFrameCallback(function(now,meta){
      if(g!==y.kare)return;y.kareId=0;
      if(!D.oynuyor||y!==simdikiYuva())return;
      sonKare=simdi();
      // arama sürüyorsa kare eski konumdan: adım sayma, yalnız zinciri sürdür
      if(!y.el.seeking){ciz(y.el,y.el.videoWidth,y.el.videoHeight);
        videoAdim(meta&&typeof meta.mediaTime==='number'?meta.mediaTime:y.el.currentTime)}
      // videoAdim sonraki() ile klip değiştirdiyse yeni zinciri klipBaslat kurdu (g eskidi): burada ikinci zincir açılmaz
      if(g===y.kare&&D.oynuyor&&y===simdikiYuva())kareIste(y);
    })||0;
  }
  function dongu(){
    raf=0;if(!D.oynuyor)return;
    var k=klip(),vy=simdikiYuva();
    // görsel klip ya da medyası olmayan video (ÖRNEK kip): saat duvar saatinden
    if(gorselMu(k)||(vy&&vy.yok)){
      var bas=C.klipBaslangic(D.klipler,D.index),t=duvarT+(simdi()-duvar)/1000;
      var r=gorselMu(k)?resimler.get(k.kaynak):null;if(r&&r.hazir&&r.img)ciz(r.img,r.img.naturalWidth,r.img.naturalHeight);else if(D.metinler.length||D.ek)temizle();
      D.t=C.yuvarla(Math.min(t,bas+C.klipSure(k)));sesHizala();olay('zaman',D.t);
      if(t>=bas+C.klipSure(k)-SON_PAY){sonraki();if(!D.oynuyor)return}
    }else if(videoMu(k)){
      var y=simdikiYuva();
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
      var y=simdikiYuva();if(!y){durdur();return}
      if(y.hata){durdur();olay('hata',{kod:y.hata,kaynak:k.kaynak});return}
      if(y.yok){sesSurdur();if(!raf)raf=istekKare(dongu);return}
      rvfc=typeof y.el.requestVideoFrameCallback==='function';sesAyar(y);
      if(Math.abs(y.el.currentTime-z.kaynakT)>0.05)konumla(y,z.kaynakT);
      if(!y.hazir&&!y.yok)olay('bekle',true);
      var p;try{p=y.el.play()}catch(e){p=null}
      // yalnız otomatik oynatma reddi (NotAllowedError) sessize alır; yükleme yüzünden kesilen play (AbortError) loadeddata'da yeniden başlar
      if(p&&typeof p.catch==='function')p.catch(function(e){if(!D.oynuyor||y!==simdikiYuva()||!(e&&e.name==='NotAllowedError'))return;y.otoSessiz=true;y.el.muted=true;
        var q;try{q=y.el.play()}catch(e2){q=null}if(q&&typeof q.catch==='function')q.catch(function(){})});
      kareIste(y);
    }else sesSurdur();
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
    // Oynat kullanıcı hareketi: önceki otomatik oynatma reddinin sessize alması kalkar
    yuvalar.forEach(function(y){y.otoSessiz=false;y.el.muted=false});
    D.oynuyor=true;olay('durum',{oynuyor:true});klipBaslat();if(D.oynuyor)ekSes('sesOynat');
  }
  function durdur(){
    if(!D.oynuyor)return;
    D.oynuyor=false;iptalKare(raf);raf=0;ekSes('sesDur');
    yuvalar.forEach(function(y){kareKes(y);try{y.el.pause()}catch(e){}});
    olay('durum',{oynuyor:false});
  }
  function yukle(klipler,oran,kip,metinler,ek){
    var oynuyordu=D.oynuyor;durdur();
    D.klipler=Array.isArray(klipler)?klipler:[];D.metinler=Array.isArray(metinler)?metinler:[];D.ek=ek&&typeof ek==='object'?ek:null;D.oran=oran||D.oran;D.kip=kip==='sigdir'?'sigdir':'kapla';
    boyutla();D.index=-2;git(D.t);
    return oynuyordu;
  }
  function yokEt(){
    durdur();ekSes('sesDur');D.ek=null;
    yuvalar.forEach(function(y){yuvaBosalt(y);if(y.el.parentNode)y.el.parentNode.removeChild(y.el)});yuvalar=[];
    resimler.forEach(function(r,k){if(typeof o.birak==='function')o.birak(k,'gorsel')});resimler.clear();
  }
  boyutla();
  return {yukle:yukle,git:git,oynat:oynat,durdur:durdur,yokEt:yokEt,
    t:function(){return D.t},oynuyorMu:function(){return D.oynuyor},
    yuklu:function(){return yuvalar.filter(function(y){return !!y.kaynak}).map(function(y){return y.kaynak})}};
}

var O={M:M,HAVUZ:HAVUZ,ONIZ_KISA:ONIZ_KISA,videoMu:videoMu,gorselMu:gorselMu,havuzPlan:havuzPlan,gorselPlan:gorselPlan,slotAta:slotAta,videoAn:videoAn,
  anahtarYap:anahtarYap,anahtarKaynak:anahtarKaynak,anahtarSira:anahtarSira,
  metinCiz:metinCiz,olustur:olustur,metin:function(dil,k){var s=M[dil==='en'?'en':'tr'];return Object.prototype.hasOwnProperty.call(s,k)?s[k]:k}};
if(kok)kok.smcEditorOynat=O;
if(typeof module==='object'&&module.exports){module.exports=O}
})(typeof window!=='undefined'?window:null);
