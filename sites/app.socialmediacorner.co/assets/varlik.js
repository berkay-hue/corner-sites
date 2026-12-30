/* varlik.js?v=f2 — SMC Kütüphane (K2): marka varlıkları API sarmalayıcısı. K3/K5/E1 de bunu kullanır.
   Sözleşme form-worker/src/varlik.js (K1): GET/POST /app/varlik, PUT /:id/dosya + /:id/kucuk, GET /:id(/kucuk|/imza),
   POST /:id (ad/etiket), POST /:id/sil. Bayrak kapalıyken her uç 404 not_found; R2 yoksa 503 not_ready.
   - Yükleme sırası: POST (satır) -> PUT dosyanın kendisi (File belleğe okunmaz, XHR ilerleme) -> PUT küçük resim (hata ölümcül değil).
   - Küçük resim istemcide: görsel canvas 320 px webp (yoksa jpeg, <=64 KB); video yerel File'dan 1. sn karesi; PDF küçük resimsiz;
     SVG logo canvas -> PNG'ye çevrilir (sunucu SVG'yi 415 ile reddeder, olduğu gibi yüklenmez).
   - Görseller Bearer ile çekilip blob: URL önbelleğinde tutulur (img-src blob:); video imzalı URL ile oynar (media-src https:).
     Tam boy blob yalnız önizleme/indirme süresince (V.tamBirak); küçük resimler en çok KUCUK_ONB adet (LRU, ızgaradakiler korunur;
     V.kucukBirakHaric ızgarada olmayanları bırakır). Video/PDF indirmesi imzalı URL ile (sunucu attachment + filename*), belleğe alınmaz.
   - İmza önbelleği istemci saatine güvenmez: alındığı andan IMZA_ONB sn (sunucu 900 sn verir) geçerli sayılır; V.imzaYenile zorla yeniler.
   - POST'tan sonra dosya PUT'u kalıcı olmayan bir nedenle düşerse yarım satır en iyi çabayla silinir (kota 24 sa tutulmasın),
     sonuç kaldirildi:true. 415 icerik'te sunucu satırı zaten siler; 401/403/404/409'da dokunulmaz.
   - Saf işlevler (boyutYaz, kotaYaz, turBul, hataMesaj, etiketAyir, kucukOlcu, adTemiz) DOM'suz; Node testi require eder.
   Hata metinleri HATA sözlüğünde (tr/en aynı anahtarlar; tools/i18n-parity.mjs bu dosyayı denetler). Sunucu error/detail metni
   hiçbir zaman ekrana çıkmaz; yalnız kod -> metin eşlemesi. */
(function(kok){
  'use strict';
  var HATA={tr:{
    size:'Dosya bu tür için çok büyük. En fazla {max}.',
    kota_adet:'Kütüphane dolu: en fazla {max} dosya. Yer açmak için eski dosyaları silin.',
    kota_boyut:'Depolama kotası doldu (en fazla {max}). Yer açmak için eski dosyaları silin.',
    mime:'Bu dosya türü desteklenmiyor. PNG, JPEG, WebP, SVG logo, MP4, MOV, WebM ya da PDF seçin.',
    icerik:'Dosyanın içeriği uzantısıyla uyuşmuyor. Dosyayı bir daha kaydedip yeniden deneyin.',
    rate:'Bugünkü yükleme sınırına ulaştınız ({max} dosya). Yarın yeniden deneyin.',
    not_ready:'Kütüphane depolaması henüz hazır değil. Biraz sonra yeniden deneyin.',
    not_found:'Dosya bulunamadı; silinmiş olabilir. Listeyi yenileyin.',
    length:'Dosya boyutu doğrulanamadı. Yüklemeyi yeniden başlatın.',
    bad_input:'Girilen bilgi geçersiz. Adı ve etiketleri kontrol edin.',
    bad_etiket:'Etiketler geçersiz: her etiket en fazla 40, toplam en fazla 200 karakter.',
    bad_ad:'Ad en fazla 120 karakter olabilir.',
    empty:'Dosya boş görünüyor. Başka bir dosya seçin.',
    hazir:'Bu dosya zaten yüklenmiş.',
    email_unverified:'Dosya yüklemek için önce e-posta adresinizi doğrulayın.',
    network:'Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.',
    oturum:'Oturumunuz sona erdi. Yeniden giriş yapın.',
    kucuk:'Önizleme hazırlanamadı.',
    yarim:'Yarıda kaldı, kaldırıldı.',
    genel:'Bir sorun oluştu. Biraz sonra yeniden deneyin.'
  },en:{
    size:'The file is too large for this type. Maximum {max}.',
    kota_adet:'Library is full: at most {max} files. Delete old files to make room.',
    kota_boyut:'Storage quota is full (at most {max}). Delete old files to make room.',
    mime:'This file type is not supported. Choose PNG, JPEG, WebP, an SVG logo, MP4, MOV, WebM or PDF.',
    icerik:'The file content does not match its extension. Save the file again and retry.',
    rate:'You reached today\'s upload limit ({max} files). Try again tomorrow.',
    not_ready:'Library storage is not ready yet. Try again in a moment.',
    not_found:'File not found; it may have been deleted. Refresh the list.',
    length:'The file size could not be verified. Restart the upload.',
    bad_input:'The input is invalid. Check the name and tags.',
    bad_etiket:'Invalid tags: each tag at most 40 and in total at most 200 characters.',
    bad_ad:'The name can be at most 120 characters.',
    empty:'The file looks empty. Choose another file.',
    hazir:'This file has already been uploaded.',
    email_unverified:'Verify your email address before uploading files.',
    network:'Could not connect. Check your internet and try again.',
    oturum:'Your session has ended. Sign in again.',
    kucuk:'Preview could not be prepared.',
    yarim:'Interrupted; the incomplete file was removed.',
    genel:'Something went wrong. Try again in a moment.'
  }};

  var TUR_MAX={logo:10e6,gorsel:10e6,video:50e6,pdf:20e6};
  var MIME={logo:['image/png','image/jpeg','image/webp'],gorsel:['image/png','image/jpeg','image/webp'],
    video:['video/mp4','video/quicktime','video/webm'],pdf:['application/pdf']};
  var UZANTI={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',mov:'video/quicktime',
    webm:'video/webm',pdf:'application/pdf',svg:'image/svg+xml'};
  var KUCUK_MAX=65536,KUCUK_KENAR=320,AD_MAX=120,ETIKET_MAX=40,ETIKET_TOPLAM=200;

  function dilAl(dil){return dil==='en'?'en':'tr'}
  function sayiYaz(n,dil,basamak){
    try{return new Intl.NumberFormat(dil==='en'?'en-US':'tr-TR',{maximumFractionDigits:basamak}).format(n)}catch(e){return String(Math.round(n))}
  }
  /* Ondalık birimler (sunucu sınırları 500_000_000 = "500 MB"). */
  function boyutYaz(b,dil){
    var n=Number(b);if(!isFinite(n)||n<0)n=0;
    if(n<1000)return sayiYaz(n,dil,0)+' B';
    if(n<1e6)return sayiYaz(n/1e3,dil,n<1e4?1:0)+' KB';
    if(n<1e9)return sayiYaz(n/1e6,dil,n<1e7?1:0)+' MB';
    return sayiYaz(n/1e9,dil,1)+' GB';
  }
  /* "320 MB / 500 MB · 42 dosya" */
  function kotaYaz(k,dil){
    k=k||{};var adet=Number(k.adet)||0;
    return boyutYaz(k.bayt,dil)+' / '+boyutYaz(k.bayt_max,dil)+' · '+sayiYaz(adet,dil,0)+' '+(dil==='en'?(adet===1?'file':'files'):'dosya');
  }
  function uzanti(ad){var m=/\.([A-Za-z0-9]{1,5})$/.exec(String(ad||''));return m?m[1].toLocaleLowerCase('tr'):''}
  /* (mime, dosya adı, "görselleri logo say") -> {tur, mime, svg?} ya da null. Boş mime'da uzantıya bakar. */
  function turBul(mime,ad,logoMu){
    var m=String(mime||'').toLocaleLowerCase('tr');
    if(!m||m==='application/octet-stream')m=UZANTI[uzanti(ad)]||'';
    if(m==='image/jpg')m='image/jpeg';
    if(m==='image/svg+xml')return {tur:'logo',mime:'image/png',svg:true};
    if(MIME.gorsel.indexOf(m)>=0)return {tur:logoMu?'logo':'gorsel',mime:m};
    if(MIME.video.indexOf(m)>=0)return {tur:'video',mime:m};
    if(m==='application/pdf')return {tur:'pdf',mime:m};
    return null;
  }
  function yerlestir(s,p){return String(s).replace(/\{(\w+)\}/g,function(_,k){return p&&p[k]!=null?String(p[k]):''})}
  /* Sunucu yanıtı (j._s durum kodu, j.error kodu) -> kullanıcı metni. Yalnız bilinen kodlar; error/detail metni gösterilmez. */
  function hataMesaj(j,dil){
    var D=HATA[dilAl(dil)];j=j||{};var s=Number(j._s)||0,e=typeof j.error==='string'?j.error:'';
    var max=j.max!=null?Number(j.max):null;
    if(s===0||e==='network')return D.network;
    if(s===401)return D.oturum;
    if(s===413){
      if(e==='kota_adet')return yerlestir(D.kota_adet,{max:max!=null?sayiYaz(max,dil,0):'250'});
      if(e==='kota_boyut')return yerlestir(D.kota_boyut,{max:boyutYaz(max!=null?max:5e8,dil)});
      return yerlestir(D.size,{max:max!=null?boyutYaz(max,dil):'—'});
    }
    if(s===415)return e==='icerik'?D.icerik:D.mime;
    if(s===429){var lim=j.limit!=null?Number(j.limit):60;return yerlestir(D.rate,{max:sayiYaz(lim,dil,0)})}
    if(s===503)return D.not_ready;
    if(s===404)return D.not_found;
    if(s===411)return D.length;
    if(s===409)return D.hazir;
    if(s===403&&e==='email_unverified')return D.email_unverified;
    if(s===400){
      if(e==='length')return D.length;
      if(e==='empty')return D.empty;
      if(e==='bad_input'){if(j.field==='etiket')return D.bad_etiket;if(j.field==='ad')return D.bad_ad;return D.bad_input}
    }
    return D.genel;
  }
  function metin(k,dil){var D=HATA[dilAl(dil)];return D[k]||D.genel}
  /* Sunucu normalleştirmesinin aynısı: virgülle böl, denetim karakteri sil, kırp, tr küçük harf, tekrarı at. */
  function etiketAyir(s){
    var parca=String(s==null?'':s).split(','),liste=[],hata=null;
    parca.forEach(function(p){
      var t=p.replace(/[\u0000-\u001f\u007f]/g,'').trim().toLocaleLowerCase('tr-TR');
      if(!t)return;if(t.length>ETIKET_MAX)hata='bad_etiket';
      if(liste.indexOf(t)<0)liste.push(t);
    });
    if(liste.join(',').length>ETIKET_TOPLAM)hata='bad_etiket';
    return {liste:liste,metin:liste.join(','),hata:hata};
  }
  function adTemiz(s){return String(s==null?'':s).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,AD_MAX)}
  function kucukOlcu(w,h,kenar){
    kenar=kenar||KUCUK_KENAR;w=Number(w)||0;h=Number(h)||0;if(w<=0||h<=0)return {w:kenar,h:kenar};
    var o=Math.min(1,kenar/Math.max(w,h));return {w:Math.max(1,Math.round(w*o)),h:Math.max(1,Math.round(h*o))};
  }
  function turUygunMu(tur,mime,boyut){
    if(!MIME[tur]||MIME[tur].indexOf(mime)<0)return {_s:415,error:'mime'};
    if(!(boyut>0))return {_s:400,error:'empty'};
    if(boyut>TUR_MAX[tur])return {_s:413,error:'size',max:TUR_MAX[tur]};
    return null;
  }

  var V={HATA:HATA,TUR_MAX:TUR_MAX,MIME:MIME,KUCUK_MAX:KUCUK_MAX,boyutYaz:boyutYaz,kotaYaz:kotaYaz,turBul:turBul,
    hataMesaj:hataMesaj,metin:metin,etiketAyir:etiketAyir,adTemiz:adTemiz,kucukOlcu:kucukOlcu,turUygunMu:turUygunMu};

  if(typeof module==='object'&&module.exports){module.exports=V}
  if(!kok||!kok.document){return}

  /* ---- Tarayıcı tarafı ---- */
  var d=kok.document;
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
  function liste(f){
    f=f||{};var q=[];
    if(f.tur)q.push('tur='+encodeURIComponent(f.tur));
    if(f.etiket)q.push('etiket='+encodeURIComponent(etiketAyir(f.etiket).liste[0]||''));
    if(f.once)q.push('once='+encodeURIComponent(f.once));
    return jsonIstek('/app/varlik'+(q.length?'?'+q.join('&'):''),'GET');
  }
  function olustur(m){return jsonIstek('/app/varlik','POST',m)}
  function guncelle(id,m){return jsonIstek('/app/varlik/'+encodeURIComponent(id),'POST',m)}
  function sil(id){
    blobBirak(id,'hepsi');imzaOnb.delete(String(id));
    return jsonIstek('/app/varlik/'+encodeURIComponent(id)+'/sil','POST',{});
  }
  /* PUT ham gövde (File/Blob doğrudan; belleğe okunmaz). XHR: upload.onprogress için. */
  function ham(yol,blob,mime,ilerle){
    return new Promise(function(coz){
      var API=apiTaban();if(!API){coz({error:'network',_s:0});return}
      var x=new XMLHttpRequest();
      try{x.open('PUT',API+yol,true)}catch(e){coz({error:'network',_s:0});return}
      x.setRequestHeader('Content-Type',mime);var t=tok();if(t)x.setRequestHeader('Authorization','Bearer '+t);
      x.withCredentials=false;x.timeout=300000;
      if(ilerle&&x.upload)x.upload.onprogress=function(ev){if(ev.lengthComputable)ilerle(ev.loaded,ev.total)};
      x.onload=function(){var j={};try{j=JSON.parse(x.responseText||'{}')}catch(e){j={}}j=j&&typeof j==='object'?j:{};j._s=x.status;if(x.status<200||x.status>=300)j.ok=false;coz(j)};
      x.onerror=x.ontimeout=x.onabort=function(){coz({error:'network',_s:0})};
      x.send(blob);
    });
  }
  function dosyaPut(id,blob,mime,ilerle){return ham('/app/varlik/'+encodeURIComponent(id)+'/dosya',blob,mime,ilerle)}
  function kucukPut(id,blob){return ham('/app/varlik/'+encodeURIComponent(id)+'/kucuk',blob,blob.type||'image/webp',null)}

  /* blob: önbelleği. Anahtar "id" (tam boy görsel) ya da "id:k" (küçük resim); değer {p: Promise<url>, u: url|null}.
     Tam boy yalnız önizleme/indirme süresince tutulur: çağıran iş bitince tamBirak(id) der. Küçük resim LRU: isabet sona taşır,
     KUCUK_ONB aşılınca en eski ÇÖZÜLMÜŞ ve ızgarada olmayan (gorunur dışı) küçük resim bırakılır. */
  var blobOnb=new Map(),KUCUK_ONB=200,gorunur=null;
  function anahtarBirak(k){
    var o=blobOnb.get(k);if(!o)return;blobOnb.delete(k);
    o.p.then(function(u){try{URL.revokeObjectURL(u)}catch(e){}},function(){});
  }
  function kucukBuda(){
    var ks=[];blobOnb.forEach(function(o,k){if(/:k$/.test(k))ks.push(k)});
    var fazla=ks.length-KUCUK_ONB;
    for(var i=0;i<ks.length&&fazla>0;i++){
      var o=blobOnb.get(ks[i]);if(!o||!o.u)continue;
      if(gorunur&&gorunur.has(ks[i].slice(0,-2)))continue;
      anahtarBirak(ks[i]);fazla--;
    }
  }
  function blobUrl(id,kucuk){
    var k=String(id)+(kucuk?':k':''),o=blobOnb.get(k);
    if(o){blobOnb.delete(k);blobOnb.set(k,o);return o.p}
    var API=apiTaban();o={p:null,u:null};
    o.p=!API?Promise.reject(new Error('api')):fetch(API+'/app/varlik/'+encodeURIComponent(id)+(kucuk?'/kucuk':''),{headers:basliklar({}),credentials:'omit',cache:'no-store'})
      .then(function(r){if(!r.ok)throw new Error('durum');return r.blob()})
      .then(function(b){o.u=URL.createObjectURL(b);if(kucuk)kucukBuda();return o.u});
    o.p.catch(function(){if(blobOnb.get(k)===o)blobOnb.delete(k)});
    blobOnb.set(k,o);return o.p;
  }
  /* kip: 'tam' (yalnız tam boy), 'kucuk' (yalnız küçük resim), 'hepsi' (varsayılan; silmede). */
  function blobBirak(id,kip){
    kip=kip||'hepsi';
    if(kip!=='kucuk')anahtarBirak(String(id));
    if(kip!=='tam')anahtarBirak(String(id)+':k');
  }
  function tamBirak(id){blobBirak(id,'tam')}
  /* Izgarada olan id'ler dışındaki küçük resimleri bırakır ve bunları LRU'da korunan küme yapar. */
  function kucukBirakHaric(ids){
    gorunur=new Set((ids||[]).map(String));
    Array.from(blobOnb.keys()).forEach(function(k){if(/:k$/.test(k)&&!gorunur.has(k.slice(0,-2)))anahtarBirak(k)});
  }
  function hepsiniBirak(){Array.from(blobOnb.keys()).forEach(anahtarBirak);gorunur=null}
  /* İmzalı URL (video oynatma, video/PDF indirme). İstemci saati sunucuyla kayık olabilir: sunucunun "son" değerine
     değil, alındığı yerel ana göre IMZA_ONB sn geçerli sayılır (sunucu ömrü 900 sn; 300 sn pay). */
  var imzaOnb=new Map(),IMZA_ONB=600;
  function imza(id){
    var k=String(id),o=imzaOnb.get(k),simdi=Date.now()/1000;
    if(o&&o.alindi<=simdi&&simdi<o.alindi+IMZA_ONB)return Promise.resolve(o);
    return jsonIstek('/app/varlik/'+encodeURIComponent(id)+'/imza','GET').then(function(j){
      if(j&&j.url&&j._s===200){var v={url:String(j.url),son:Number(j.son)||0,alindi:Date.now()/1000};imzaOnb.set(k,v);return v}
      throw j;
    });
  }
  function imzaYenile(id){imzaOnb.delete(String(id));return imza(id)}

  /* ---- Yerel dosyadan küçük resim + ölçüler ---- */
  function tuvalBlob(c,tip,kalite){return new Promise(function(coz){try{c.toBlob(function(b){coz(b)},tip,kalite)}catch(e){coz(null)}})}
  function kucukYap(kaynak,w,h){
    var o=kucukOlcu(w,h,KUCUK_KENAR),c=d.createElement('canvas');c.width=o.w;c.height=o.h;
    var x=c.getContext('2d');if(!x)return Promise.resolve(null);
    try{x.drawImage(kaynak,0,0,o.w,o.h)}catch(e){return Promise.resolve(null)}
    var kaliteler=[0.8,0.65,0.5,0.35];
    function dene(i,tip){
      if(i>=kaliteler.length)return Promise.resolve(null);
      return tuvalBlob(c,tip,kaliteler[i]).then(function(b){
        if(!b)return null;
        if(b.type!=='image/webp'&&b.type!=='image/jpeg'){return tip==='image/webp'?dene(i,'image/jpeg'):null}
        if(b.size<=KUCUK_MAX)return b;return dene(i+1,b.type);
      });
    }
    return dene(0,'image/webp');
  }
  function resimAc(url){return new Promise(function(coz,red){var i=new Image();i.decoding='async';i.onload=function(){coz(i)};i.onerror=function(){red(new Error('resim'))};i.src=url})}
  function gorselHazirla(file){
    var u=URL.createObjectURL(file);
    return resimAc(u).then(function(i){
      var w=i.naturalWidth,h=i.naturalHeight;
      return kucukYap(i,w,h).then(function(k){return {kucuk:k,en:w||null,boy:h||null}});
    }).catch(function(){return {kucuk:null,en:null,boy:null}}).then(function(r){URL.revokeObjectURL(u);return r});
  }
  /* SVG -> PNG (uzun kenar boyutsuz SVG'de 1024, en çok 2048). Sonuç File gibi davranan Blob. */
  function svgHazirla(file){
    var u=URL.createObjectURL(file);
    return resimAc(u).then(function(i){
      var w=i.naturalWidth||0,h=i.naturalHeight||0;
      if(!w||!h){w=1024;h=1024}
      var o=Math.min(2048/Math.max(w,h),Math.max(w,h)<1024?1024/Math.max(w,h):1);
      var cw=Math.max(1,Math.round(w*o)),ch=Math.max(1,Math.round(h*o));
      var c=d.createElement('canvas');c.width=cw;c.height=ch;var x=c.getContext('2d');if(!x)throw new Error('tuval');
      x.drawImage(i,0,0,cw,ch);
      return tuvalBlob(c,'image/png').then(function(png){
        if(!png)throw new Error('png');
        return kucukYap(c,cw,ch).then(function(k){return {govde:png,kucuk:k,en:cw,boy:ch}});
      });
    }).then(function(r){URL.revokeObjectURL(u);return r},function(e){URL.revokeObjectURL(u);throw e});
  }
  function videoHazirla(file){
    return new Promise(function(coz){
      var u=URL.createObjectURL(file),v=d.createElement('video'),bitti=false;
      function son(r){if(bitti)return;bitti=true;clearTimeout(zm);try{v.removeAttribute('src');v.load()}catch(e){}URL.revokeObjectURL(u);coz(r)}
      var zm=setTimeout(function(){son({kucuk:null,en:null,boy:null,sure:null})},8000);
      v.muted=true;v.preload='auto';v.playsInline=true;
      v.onloadedmetadata=function(){
        var sure=isFinite(v.duration)?v.duration:0;
        try{v.currentTime=Math.min(1,sure>0?sure/2:0)}catch(e){son({kucuk:null,en:v.videoWidth||null,boy:v.videoHeight||null,sure:sure||null})}
      };
      v.onseeked=function(){
        var w=v.videoWidth,h=v.videoHeight,sure=isFinite(v.duration)?v.duration:null;
        kucukYap(v,w,h).then(function(k){son({kucuk:k,en:w||null,boy:h||null,sure:sure})});
      };
      v.onerror=function(){son({kucuk:null,en:null,boy:null,sure:null})};
      v.src=u;
    });
  }
  /* file -> {tur, mime, govde, kucuk, en, boy, sure} ya da {hata:{_s,error}}. */
  function hazirla(file,logoMu){
    var t=turBul(file.type,file.name,logoMu);
    if(!t)return Promise.resolve({hata:{_s:415,error:'mime'}});
    if(t.svg){
      if(file.size>TUR_MAX.logo)return Promise.resolve({hata:{_s:413,error:'size',max:TUR_MAX.logo}});
      return svgHazirla(file).then(function(r){
        var h=turUygunMu('logo','image/png',r.govde.size);if(h)return {hata:h};
        return {tur:'logo',mime:'image/png',govde:r.govde,kucuk:r.kucuk,en:r.en,boy:r.boy,sure:null};
      },function(){return {hata:{_s:415,error:'icerik'}}});
    }
    var h=turUygunMu(t.tur,t.mime,file.size);if(h)return Promise.resolve({hata:h});
    var is=t.tur==='video'?videoHazirla(file):t.tur==='pdf'?Promise.resolve({kucuk:null}):gorselHazirla(file);
    return is.then(function(r){return {tur:t.tur,mime:t.mime,govde:file,kucuk:r.kucuk||null,en:r.en||null,boy:r.boy||null,sure:r.sure||null}});
  }
  function tamsayi(n,ust){n=Math.round(Number(n));return isFinite(n)&&n>0&&n<=ust?n:undefined}
  /* Tam akış. ilerle(asama, oran): asama 'hazirlik'|'dosya'|'kucuk'. Sonuç {ok:true,id} ya da {ok:false,hata:j}. */
  function yukle(file,opts,ilerle){
    opts=opts||{};ilerle=ilerle||function(){};
    ilerle('hazirlik',0);
    return hazirla(file,!!opts.logo).then(function(h){
      if(h.hata)return {ok:false,hata:h.hata};
      var ad=adTemiz(opts.ad!=null?opts.ad:file.name);
      if(h.mime==='image/png'&&/\.svg$/i.test(ad))ad=ad.replace(/\.svg$/i,'.png');
      var govde={tur:h.tur,mime:h.mime,boyut:h.govde.size};
      if(ad)govde.ad=ad;
      if(opts.etiket){var et=etiketAyir(opts.etiket);if(et.hata)return {ok:false,hata:{_s:400,error:'bad_input',field:'etiket'}};if(et.metin)govde.etiket=et.metin}
      var en=tamsayi(h.en,20000),boy=tamsayi(h.boy,20000),sure=h.sure!=null?Math.min(36000,Math.max(0,Math.round(h.sure*10)/10)):undefined;
      if(en)govde.en=en;if(boy)govde.boy=boy;if(sure)govde.sure=sure;
      return olustur(govde).then(function(j){
        if(!j||!j.ok||!j.id)return {ok:false,hata:j||{}};
        var id=j.id;ilerle('dosya',0);
        return dosyaPut(id,h.govde,h.mime,function(a,b){ilerle('dosya',b?a/b:0)}).then(function(p){
          if(!p||p._s<200||p._s>=300){
            p=p||{};
            /* Kalıcı satır kalmasın: ağ/zaman aşımı/5xx/411/413/400'de satır 'yukleniyor' kalır ve 24 sa kotayı tutar.
               415 icerik'te sunucu satırı zaten sildi; 401/403 (oturum), 404 (yok), 409 (yüklenmiş) satıra dokunulmaz. */
            var dokunma=p._s===401||p._s===403||p._s===404||p._s===409||(p._s===415&&p.error==='icerik');
            if(dokunma)return {ok:false,hata:p,id:id};
            return sil(id).then(function(sj){return {ok:false,hata:p,id:id,kaldirildi:!!(sj&&sj._s>=200&&sj._s<300)}},
              function(){return {ok:false,hata:p,id:id,kaldirildi:false}});
          }
          if(!h.kucuk){ilerle('bitti',1);return {ok:true,id:id,kucuk:false}}
          ilerle('kucuk',1);
          return kucukPut(id,h.kucuk).then(function(k){ilerle('bitti',1);return {ok:true,id:id,kucuk:!!(k&&k._s===200)}});
        });
      });
    });
  }

  V.liste=liste;V.olustur=olustur;V.guncelle=guncelle;V.sil=sil;V.dosyaPut=dosyaPut;V.kucukPut=kucukPut;
  V.blobUrl=blobUrl;V.blobBirak=blobBirak;V.tamBirak=tamBirak;V.kucukBirakHaric=kucukBirakHaric;V.hepsiniBirak=hepsiniBirak;
  V.imza=imza;V.imzaYenile=imzaYenile;V.hazirla=hazirla;V.yukle=yukle;
  kok.smcVarlik=V;
})(typeof window!=='undefined'?window:null);
