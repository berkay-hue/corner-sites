/* editor-sinyal.js?v=f1 — SMC Editör (E3/E4): klip sinyal özeti (window.smcEditorSinyal).
   LLM'e görüntü ya da ses GİTMEZ (K0 Karar 4): tarayıcı her klip için yalnız sayısal özet çıkarır ve sunucuya o gider.
   - Ses: WebAudio (OfflineAudioContext.decodeAudioData, 8 kHz tek kanal) → 50 ms pencerede RMS enerji → sessiz aralıklar
     (eşik + en kısa süre).
   - Görüntü: düşük çözünürlüklü canvas (32×18), saniyede 2 kare → ardışık kare farkı → sahne değişim noktaları.
   - Süre, en/boy, kullanıcının klip notu.
   Sınırlar: klip başı en çok ilk 3 dk analiz edilir (uzunsa "kirpildi" uyarısı), klip başı ≤ 30 sessiz aralık / ≤ 30 sahne noktası,
   ≤ 40 klip, klip süresi ≤ 600 sn, not ≤ 200 karakter, toplam özet bayt bütçesi (sunucu gövdesi 64 KB; revize isteğine kurgu da
   eklendiğinden varsayılan bütçe 32 KB).
   Sözleşme: form-worker/src/editor-ai.js klipOku / kliplerOku (main'de canlı, E3 #934): klip { kaynak:"varlik:<id>", sure (0 < sure ≤ 600),
   en?, boy? (1..16384 tam sayı), sessiz?: [[b,e]…] (≤ 30, 0 ≤ b < e), sahne?: [t…] (≤ 30, t ≥ 0), not? (≤ 200) }; aynı kaynak bir kez.
   Saf işlevler (rmsDizi, sessizAraliklar, kareFarki, sahneNoktalari, klipOzet, ozetKur) DOM'suz, Node testinde çalışır.
   Tarayıcı kısmı (analizEt, analizHepsi) ince sarmalayıcıdır: AbortSignal, ilerleme geri çağrısı ve imzalı URL süresi dolunca bir kez
   yenileme kancası (E1a editor.js yenile kalıbı) alır. Bu fazda DOM'a yazan kod yoktur; metinler yalnız veridir. */
(function(kok){
'use strict';
var M={
  tr:{
    kirpildi:'Klibin yalnız ilk 3 dakikası incelendi; kurgu bu bölümden seçilir.',
    uzun:'Klip 10 dakikadan uzun; AI yalnız ilk 10 dakikayı görür.',
    ses_yok:'Klibin sesi okunamadı; sessiz bölümler bulunamadı.',
    kare_yok:'Klibin görüntüsü okunamadı; sahne geçişleri bulunamadı.',
    kare_kismi:'Klibin görüntüsü yavaş yüklendi; sahne geçişleri yalnız okunabilen bölümde arandı.',
    cok_klip:'AI en çok 40 klip inceleyebilir; fazlası özete eklenmedi.',
    kirpma:'Özet çok büyüktü; bazı sessiz bölüm ve sahne işaretleri çıkarıldı.',
    gecersiz:'Bir klibin süresi okunamadı; özete eklenmedi.'
  },
  en:{
    kirpildi:'Only the first 3 minutes of the clip were analysed; the edit is picked from that part.',
    uzun:'The clip is longer than 10 minutes; AI only sees the first 10 minutes.',
    ses_yok:'Couldn’t read the clip’s audio; silent parts weren’t detected.',
    kare_yok:'Couldn’t read the clip’s frames; scene changes weren’t detected.',
    kare_kismi:'The clip’s video loaded slowly; scene changes were only searched in the part that could be read.',
    cok_klip:'AI can review up to 40 clips; the rest weren’t added to the summary.',
    kirpma:'The summary was too large; some silence and scene markers were removed.',
    gecersiz:'Couldn’t read a clip’s duration; it wasn’t added to the summary.'
  }
};
/* Sunucu (editor-ai.js) sınırları: EDITOR_AI_KLIP 40, EDITOR_AI_KLIP_SURE 600, EDITOR_AI_ISARET 30, EDITOR_AI_SINIR.not 200,
   EDITOR_AI_MAX_BAYT 65536. Değişirse burası ve form-worker/src/smc-editor-ai-cekirdek.test.mjs birlikte güncellenir. */
var S={
  KLIP:40, KLIP_SURE:600, ISARET:30, NOT:200, MAX_BAYT:65536, BUTCE:32768, BOYUT_MAX:16384,
  ANALIZ_SN:180, SES_HZ:8000, PENCERE:0.05, ESIK:0.01, EN_KISA:0.5,
  KARE_HZ:2, KARE_G:32, KARE_Y:18, SAHNE_ESIK:0.3, SAHNE_ARA:1,
  GORSEL_OZET:5, GORSEL_MAX:60, BAYT_TAVAN:209715200, ARAMA_MS:8000
};
var KAYNAK_RE=/^varlik:[1-9]\d{0,15}$/;
/* Sunucu duz() ile aynı: denetim/biçim karakterleri silinir, her boşluk tek boşluk */
var SIL=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;

function metin(dil,k){var d=M[dil==='en'?'en':'tr'];return d[k]||k}
function sayi(v){return typeof v==='number'&&isFinite(v)}
function r2(x){return Math.round(x*100)/100}
function duz(s){return String(s).normalize('NFC').replace(SIL,'').replace(/\s+/g,' ').trim()}
/* ≤ n kod noktası; taşarsa son kelime sınırında (sunucu kes() ile aynı) */
function kes(s,n){
  var k=Array.from(s);
  if(k.length<=n)return s;
  var t=k.slice(0,n).join(''),b=t.lastIndexOf(' ');
  return (b>n/2?t.slice(0,b):t).trim();
}
function bayt(v){
  var s=typeof v==='string'?v:JSON.stringify(v);
  if(typeof TextEncoder==='function')return new TextEncoder().encode(s).length;
  return unescape(encodeURIComponent(s)).length;
}
function kaynakGecerli(k){return typeof k==='string'&&KAYNAK_RE.test(k)&&Number.isSafeInteger(Number(k.slice(7)))}

/* ---- saf: ses ---- */
/* ornekler (Float32Array | dizi, -1..1), hz örnek hızı → pencere başı RMS dizisi (son eksik pencere de sayılır) */
function rmsDizi(ornekler,hz,pencereSn){
  var p=Math.max(1,Math.round((pencereSn||S.PENCERE)*hz)),n=ornekler?ornekler.length:0,out=[];
  for(var i=0;i<n;i+=p){
    var son=Math.min(n,i+p),t=0;
    for(var j=i;j<son;j++){var x=ornekler[j];t+=x*x}
    out.push(Math.sqrt(t/(son-i)));
  }
  return out;
}
/* enerji: pencere başı RMS → [[b,e]…] saniye. Ardışık (enerji < esik) pencereler bir aralık; kenardaki (baş/son) aralıklar da sayılır;
   enKisa altındakiler atılır; max'tan çoksa EN UZUNLAR kalır, sonra zaman sırasına dizilir. Değerler r2, sure'ye kıstırılır. */
function sessizAraliklar(enerji,o){
  o=o||{};
  var p=o.pencere||S.PENCERE,esik=sayi(o.esik)?o.esik:S.ESIK,enKisa=sayi(o.enKisa)?o.enKisa:S.EN_KISA,max=o.max||S.ISARET;
  var n=enerji?enerji.length:0,sure=sayi(o.sure)?o.sure:n*p,ham=[],bas=-1;
  for(var i=0;i<=n;i++){
    var sessiz=i<n&&sayi(enerji[i])&&enerji[i]<esik;
    if(sessiz&&bas<0)bas=i;
    else if(!sessiz&&bas>=0){
      var b=r2(Math.min(bas*p,sure)),e=r2(Math.min(i*p,sure));
      if(e>b&&e-b>=enKisa-1e-9)ham.push([b,e]);
      bas=-1;
    }
  }
  if(ham.length>max){
    ham=ham.slice().sort(function(x,y){return (y[1]-y[0])-(x[1]-x[0])||x[0]-y[0]}).slice(0,max);
    ham.sort(function(x,y){return x[0]-y[0]});
  }
  return ham;
}

/* ---- saf: görüntü ---- */
/* İki RGBA kare (aynı boyut) → 0..1 ortalama parlaklık farkı */
function kareFarki(a,b){
  if(!a||!b||a.length!==b.length||!a.length)return 0;
  var t=0,n=0;
  for(var i=0;i+3<a.length;i+=4){
    var la=0.299*a[i]+0.587*a[i+1]+0.114*a[i+2],lb=0.299*b[i]+0.587*b[i+1]+0.114*b[i+2];
    t+=Math.abs(la-lb);n++;
  }
  return n?t/n/255:0;
}
/* farklar[i] = kare i ile i+1 arasındaki fark (kare i, i/hz anında) → nokta zamanı (i+1)/hz.
   Yerel tepe ve ≥ esik olanlardan en güçlüsü önce seçilir, aralarında en az enAz sn kalır, en çok max; sonuç zaman sırasında. */
function sahneNoktalari(farklar,o){
  o=o||{};
  var hz=o.hz||S.KARE_HZ,esik=sayi(o.esik)?o.esik:S.SAHNE_ESIK,enAz=sayi(o.enAz)?o.enAz:S.SAHNE_ARA,max=o.max||S.ISARET;
  var n=farklar?farklar.length:0,sure=sayi(o.sure)?o.sure:Infinity,aday=[];
  for(var i=0;i<n;i++){
    var f=farklar[i];
    if(!sayi(f)||f<esik)continue;
    if(i>0&&sayi(farklar[i-1])&&farklar[i-1]>f)continue;
    if(i<n-1&&sayi(farklar[i+1])&&farklar[i+1]>=f)continue;
    var t=r2((i+1)/hz);
    if(t>0&&t<=sure)aday.push({t:t,f:f});
  }
  aday.sort(function(x,y){return y.f-x.f||x.t-y.t});
  var sec=[];
  for(var j=0;j<aday.length&&sec.length<max;j++){
    var c=aday[j],yakin=false;
    for(var k=0;k<sec.length;k++){if(Math.abs(sec[k]-c.t)<enAz-1e-9){yakin=true;break}}
    if(!yakin)sec.push(c.t);
  }
  return sec.sort(function(x,y){return x-y});
}

/* ---- saf: özet ---- */
/* girdi { kaynak, tur:"video"|"gorsel", sure, en?, boy?, not?, sessiz?, sahne?, kirpildi?, kullanim? }
   → { ozet, uyarilar:[kod…] } ya da null (kaynak/süre geçersiz).
   Görsel klipte ses/görüntü sinyali yoktur: sure = max(5, kullanim) (kullanim = zaman çizelgesindeki en uzun ekranda kalma), ≤ 60. */
function klipOzet(g){
  if(!g||!kaynakGecerli(g.kaynak))return null;
  var uyarilar=[],sure,gorsel=g.tur==='gorsel';
  if(gorsel){
    sure=Math.max(S.GORSEL_OZET,sayi(g.kullanim)?g.kullanim:0);
    sure=r2(Math.min(sure,S.GORSEL_MAX));
  }else{
    if(!sayi(g.sure)||g.sure<=0)return null;
    sure=g.sure;
    if(sure>S.KLIP_SURE){sure=S.KLIP_SURE;uyarilar.push('uzun')}
    sure=r2(sure);
    if(!(sure>0))return null;
  }
  var oz={kaynak:g.kaynak,sure:sure};
  ['en','boy'].forEach(function(a){var v=g[a];if(Number.isSafeInteger(v)&&v>0&&v<=S.BOYUT_MAX)oz[a]=v});
  if(!gorsel){
    var ss=[];
    (Array.isArray(g.sessiz)?g.sessiz:[]).forEach(function(x){
      if(!Array.isArray(x)||x.length!==2||!sayi(x[0])||!sayi(x[1]))return;
      var b=r2(Math.max(0,Math.min(x[0],sure))),e=r2(Math.min(x[1],sure));
      if(b<e)ss.push([b,e]);
    });
    ss.sort(function(x,y){return x[0]-y[0]||x[1]-y[1]});
    if(ss.length>S.ISARET){
      ss=ss.slice().sort(function(x,y){return (y[1]-y[0])-(x[1]-x[0])||x[0]-y[0]}).slice(0,S.ISARET);
      ss.sort(function(x,y){return x[0]-y[0]});
    }
    var sh=[],gor={};
    (Array.isArray(g.sahne)?g.sahne:[]).forEach(function(t){
      if(!sayi(t)||t<0)return;
      var v=r2(t);
      if(v<=sure&&!gor[v]){gor[v]=1;sh.push(v)}
    });
    sh.sort(function(x,y){return x-y});
    if(sh.length>S.ISARET)sh=sh.slice(0,S.ISARET);
    if(ss.length)oz.sessiz=ss;
    if(sh.length)oz.sahne=sh;
    if(g.kirpildi)uyarilar.push('kirpildi');
  }
  if(typeof g.not==='string'){var nt=kes(duz(g.not),S.NOT);if(nt)oz.not=nt}
  (Array.isArray(g.uyarilar)?g.uyarilar:[]).forEach(function(u){if((u==='ses_yok'||u==='kare_yok'||u==='kare_kismi')&&uyarilar.indexOf(u)<0)uyarilar.push(u)});
  return {ozet:oz,uyarilar:uyarilar};
}
/* girdiler → { klipler:[özet…], uyarilar:[{kaynak?, kod}…], atilan:[kaynak…] }. Aynı kaynak bir kez (ilk), en çok 40 klip.
   Bayt bütçesi (o.butce, varsayılan 32 KB; sunucu gövdesi 64 KB): aşılırsa en çok işaretli klipten en kısa sessiz aralık ya da son sahne
   noktası atılır; işaret kalmadıysa en uzun not yarıya kısaltılır; o da yetmezse sondaki klip atılır. */
function ozetKur(girdiler,o){
  o=o||{};
  var butce=Math.min(o.butce||S.BUTCE,S.MAX_BAYT),klipler=[],uyarilar=[],atilan=[],gor={};
  (Array.isArray(girdiler)?girdiler:[]).forEach(function(g){
    if(!g)return;
    var r=klipOzet(g);
    if(!r){uyarilar.push({kaynak:typeof g.kaynak==='string'?g.kaynak:null,kod:'gecersiz'});return}
    if(gor[r.ozet.kaynak])return;
    gor[r.ozet.kaynak]=1;
    if(klipler.length>=S.KLIP){atilan.push(r.ozet.kaynak);return}
    klipler.push(r.ozet);
    r.uyarilar.forEach(function(k){uyarilar.push({kaynak:r.ozet.kaynak,kod:k})});
  });
  if(atilan.length)uyarilar.push({kod:'cok_klip'});
  var boy=klipler.map(function(k){return bayt(k)});
  var toplam=function(){return boy.reduce(function(t,x){return t+x},0)+Math.max(0,boy.length-1)+2};
  var kirpildi=false;
  while(klipler.length&&toplam()>butce){
    kirpildi=true;
    var en=-1,enS=0;
    klipler.forEach(function(k,i){var s=(k.sessiz?k.sessiz.length:0)+(k.sahne?k.sahne.length:0);if(s>enS){enS=s;en=i}});
    if(en>=0){
      var k=klipler[en],ns=k.sessiz?k.sessiz.length:0,nh=k.sahne?k.sahne.length:0;
      if(ns>=nh){
        var kisa=0;
        for(var i=1;i<ns;i++){if(k.sessiz[i][1]-k.sessiz[i][0]<k.sessiz[kisa][1]-k.sessiz[kisa][0])kisa=i}
        k.sessiz.splice(kisa,1);
        if(!k.sessiz.length)delete k.sessiz;
      }else{
        k.sahne.pop();
        if(!k.sahne.length)delete k.sahne;
      }
      boy[en]=bayt(k);
      continue;
    }
    var uz=-1,uzN=0;
    klipler.forEach(function(x,i){var n=x.not?Array.from(x.not).length:0;if(n>uzN){uzN=n;uz=i}});
    if(uz>=0){
      var yeni=kes(klipler[uz].not,Math.floor(uzN/2));
      if(yeni&&yeni!==klipler[uz].not)klipler[uz].not=yeni;else delete klipler[uz].not;
      boy[uz]=bayt(klipler[uz]);
      continue;
    }
    atilan.push(klipler.pop().kaynak);boy.pop();
  }
  if(kirpildi)uyarilar.push({kod:'kirpma'});
  return {klipler:klipler,uyarilar:uyarilar,atilan:atilan};
}
function uyariMetni(kod,dil){return metin(dil,kod)}

/* ---- tarayıcı sarmalayıcısı ---- */
function iptalNesne(){return {kod:'iptal'}}
function iptalMi(sig){return !!(sig&&sig.aborted)}
/* imzalı URL ile f(url) çalıştırır; HTTP/medya hatasında o.yenile(kaynak) ile bir kez yeni URL alıp yeniden dener */
function yenileyerek(bilgi,o,durum,f){
  return f(durum.url).catch(function(x){
    if(iptalMi(o.signal))throw iptalNesne();
    var tekrar=x&&(x.kod==='http'||x.kod==='medya');
    if(!tekrar||durum.yenilendi||typeof o.yenile!=='function')throw x;
    durum.yenilendi=true;
    return Promise.resolve(o.yenile(bilgi.kaynak)).then(function(u){
      if(!u)throw x;
      durum.url=u;
      return f(u);
    });
  });
}
function sesOku(url,o){
  var F=o.fetch||(kok&&kok.fetch);
  var AC=o.OfflineAudioContext||(kok&&(kok.OfflineAudioContext||kok.webkitOfflineAudioContext));
  if(typeof F!=='function'||typeof AC!=='function')return Promise.reject({kod:'destek'});
  return F(url,{signal:o.signal,credentials:'omit',cache:'no-store'}).then(function(r){
    if(!r||!r.ok)throw {kod:'http',durum:r?r.status:0};
    var uz=Number(r.headers&&r.headers.get?r.headers.get('content-length'):0);
    if(uz>S.BAYT_TAVAN)throw {kod:'buyuk'};
    return r.arrayBuffer();
  }).then(function(buf){
    if(iptalMi(o.signal))throw iptalNesne();
    var ctx=new AC(1,S.SES_HZ,S.SES_HZ);
    return new Promise(function(ok,red){
      var p=ctx.decodeAudioData(buf,ok,function(){red({kod:'cozum'})});
      if(p&&typeof p.then==='function')p.then(ok,function(){red({kod:'cozum'})});
    });
  }).then(function(ab){
    if(iptalMi(o.signal))throw iptalNesne();
    var n=Math.min(ab.length,Math.floor(ab.sampleRate*S.ANALIZ_SN)),kanal;
    if(ab.numberOfChannels>1){
      kanal=new Float32Array(n);
      for(var c=0;c<ab.numberOfChannels;c++){var d=ab.getChannelData(c);for(var i=0;i<n;i++)kanal[i]+=d[i]/ab.numberOfChannels}
    }else kanal=ab.getChannelData(0).subarray(0,n);
    return {enerji:rmsDizi(kanal,ab.sampleRate,S.PENCERE),sure:n/ab.sampleRate,tam:ab.duration};
  });
}
function kareOku(url,sure,o,ilerle){
  var belge=o.belge||(kok&&kok.document);
  if(!belge)return Promise.reject({kod:'destek'});
  var v=belge.createElement('video'),cv=belge.createElement('canvas'),cx;
  cv.width=S.KARE_G;cv.height=S.KARE_Y;
  try{cx=cv.getContext('2d',{willReadFrequently:true})}catch(x){cx=null}
  if(!cx)return Promise.reject({kod:'destek'});
  v.crossOrigin='anonymous';v.muted=true;v.preload='auto';v.playsInline=true;
  var bitir=function(){try{v.removeAttribute('src');v.load()}catch(x){/* yok */}};
  var bekle=function(olay){
    return new Promise(function(ok,red){
      var z=null,sil=function(){v.removeEventListener(olay,iyi);v.removeEventListener('error',kotu);if(o.signal)o.signal.removeEventListener('abort',dur);if(z)clearTimeout(z)};
      var iyi=function(){sil();ok()},kotu=function(){sil();red({kod:'medya'})},dur=function(){sil();red(iptalNesne())};
      v.addEventListener(olay,iyi);v.addEventListener('error',kotu);
      if(o.signal)o.signal.addEventListener('abort',dur);
      z=setTimeout(function(){sil();red({kod:'zaman'})},S.ARAMA_MS);
    });
  };
  var ilk=bekle('loadeddata');
  v.src=url;
  return ilk.then(function(){
    /* tam: videonun kendi süresi (ses çözülemezse ve varlık süresi boşsa analizEt bunu kullanır) */
    var tam=sayi(v.duration)&&v.duration>0?v.duration:null;
    var son=Math.min(tam||(sayi(sure)&&sure>0?sure:0),S.ANALIZ_SN),adim=1/S.KARE_HZ,farklar=[],onceki=null,t=0;
    var sonuc=function(kismi){
      var r={farklar:farklar,en:v.videoWidth||0,boy:v.videoHeight||0,sure:tam};
      if(kismi)r.kismi=true;
      return r;
    };
    if(!(son>0))return sonuc(false);
    var don=function(){
      if(iptalMi(o.signal))throw iptalNesne();
      if(t>son+1e-9)return sonuc(false);
      var b=bekle('seeked');
      v.currentTime=Math.min(t,Math.max(0,son-0.01));
      return b.then(function(){
        cx.drawImage(v,0,0,S.KARE_G,S.KARE_Y);
        var kare=cx.getImageData(0,0,S.KARE_G,S.KARE_Y).data;
        if(onceki)farklar.push(kareFarki(onceki,kare));
        onceki=kare;
        if(ilerle)ilerle(son>0?Math.min(1,t/son):1);
        t+=adim;
        return don();
      },function(x){
        /* tek bir seek zaman aşımına uğradıysa o ana kadarki farklar atılmaz: kısmi sonuç döner (uyarı "kare_kismi") */
        if(x&&x.kod==='zaman'&&farklar.length)return sonuc(true);
        throw x;
      });
    };
    return don();
  }).then(function(r){bitir();return r},function(x){bitir();throw x});
}
/* bilgi { kaynak, tur, url, sure?, en?, boy?, not?, kullanim? }; o { signal?, ilerleme?(oran 0..1, asama "ses"|"kare"), yenile?(kaynak) →
   Promise<url|null>, onbellek?: Map (kaynak → ham sinyal), belge?, fetch?, OfflineAudioContext? }
   → Promise<klipOzet girdisi { kaynak, tur, sure, en, boy, not, sessiz, sahne, kirpildi, uyarilar }>. İptalde { kod:"iptal" } ile reddeder.
   Ses ya da görüntü okunamazsa reddetmez: uyarilar "ses_yok" / "kare_yok" ile özetin geri kalanı döner; görüntü yarıda zaman aşımına
   uğrarsa o ana kadarki sahne noktaları korunur ("kare_kismi"). Varlık ve ses süresi yoksa süre videonun kendisinden alınır. */
function analizEt(bilgi,o){
  o=o||{};
  var ilerleme=typeof o.ilerleme==='function'?o.ilerleme:function(){};
  if(iptalMi(o.signal))return Promise.reject(iptalNesne());
  var g={kaynak:bilgi.kaynak,tur:bilgi.tur==='gorsel'?'gorsel':'video',sure:bilgi.sure,en:bilgi.en,boy:bilgi.boy,not:bilgi.not,
    kullanim:bilgi.kullanim,sessiz:[],sahne:[],kirpildi:false,uyarilar:[]};
  if(g.tur==='gorsel'){ilerleme(1,'kare');return Promise.resolve(g)}
  var on=o.onbellek&&o.onbellek.get?o.onbellek.get(bilgi.kaynak):null;
  if(on){
    ['sure','en','boy'].forEach(function(a){if(!sayi(g[a])&&sayi(on[a]))g[a]=on[a]});
    g.sessiz=on.sessiz.slice();g.sahne=on.sahne.slice();g.kirpildi=on.kirpildi;g.uyarilar=on.uyarilar.slice();
    ilerleme(1,'kare');
    return Promise.resolve(g);
  }
  var durum={url:bilgi.url,yenilendi:false};
  return yenileyerek(bilgi,o,durum,function(u){return sesOku(u,o)}).then(function(r){
    if(!sayi(g.sure)||g.sure<=0)g.sure=r.tam;
    g.sessiz=sessizAraliklar(r.enerji,{sure:Math.min(r.sure,S.ANALIZ_SN)});
  },function(x){
    if(x&&x.kod==='iptal')throw x;
    g.uyarilar.push('ses_yok');
  }).then(function(){
    ilerleme(0.5,'ses');
    return yenileyerek(bilgi,o,durum,function(u){return kareOku(u,g.sure,o,function(p){ilerleme(0.5+p/2,'kare')})});
  }).then(function(r){
    if(!g.en&&r.en)g.en=r.en;
    if(!g.boy&&r.boy)g.boy=r.boy;
    /* varlık süresi ve ses süresi yoksa (sessiz ekran kaydı, çözülemeyen ses) videonun kendi süresi; yoksa klip özete giremez */
    if((!sayi(g.sure)||g.sure<=0)&&sayi(r.sure)&&r.sure>0)g.sure=r.sure;
    if(r.kismi)g.uyarilar.push('kare_kismi');
    g.sahne=sahneNoktalari(r.farklar,{sure:Math.min(sayi(g.sure)?g.sure:Infinity,S.ANALIZ_SN)});
  },function(x){
    if(x&&x.kod==='iptal')throw x;
    g.uyarilar.push('kare_yok');
  }).then(function(){
    g.kirpildi=sayi(g.sure)&&g.sure>S.ANALIZ_SN;
    if(o.onbellek&&o.onbellek.set)o.onbellek.set(bilgi.kaynak,{sure:g.sure,en:g.en,boy:g.boy,sessiz:g.sessiz.slice(),sahne:g.sahne.slice(),
      kirpildi:g.kirpildi,uyarilar:g.uyarilar.slice()});
    ilerleme(1,'kare');
    return g;
  });
}
/* liste: analizEt bilgileri; klipler sırayla (bellek ve bant için tek tek) incelenir; o.ilerleme(genel oran, i, n).
   → Promise<ozetKur sonucu> (o.butce geçer) */
function analizHepsi(liste,o){
  o=o||{};
  var n=liste.length,girdiler=[],i=0;
  var genel=typeof o.ilerleme==='function'?o.ilerleme:function(){};
  var don=function(){
    if(i>=n)return ozetKur(girdiler,{butce:o.butce});
    var j=i;
    var alt={signal:o.signal,yenile:o.yenile,onbellek:o.onbellek,belge:o.belge,fetch:o.fetch,OfflineAudioContext:o.OfflineAudioContext,
      ilerleme:function(p){genel((j+p)/n,j,n)}};
    return analizEt(liste[j],alt).then(function(g){girdiler.push(g);i++;return don()});
  };
  return Promise.resolve().then(don);
}

var E={SABIT:S,M:M,metin:metin,uyariMetni:uyariMetni,duz:duz,kes:kes,bayt:bayt,r2:r2,
  rmsDizi:rmsDizi,sessizAraliklar:sessizAraliklar,kareFarki:kareFarki,sahneNoktalari:sahneNoktalari,klipOzet:klipOzet,ozetKur:ozetKur,
  analizEt:analizEt,analizHepsi:analizHepsi};
if(kok)kok.smcEditorSinyal=E;
if(typeof module==='object'&&module.exports){module.exports=E}
})(typeof window!=='undefined'?window:null);
