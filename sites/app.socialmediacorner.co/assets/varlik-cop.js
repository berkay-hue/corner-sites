/* varlik-cop.js?v=f10 — SMC Kütüphane çöp kutusu + arama/sıralama istemcisi (Dalga 2 / K1, Dalga 3 / K2). Sözleşme form-worker/src/varlik.js (#953, göç 0055):
   f10 (ktux11 son ?v artışı): içerik f9 ile aynı (ölçümde ara sürüm çağrılmış olabilir).
   f9 (ktux11, HI-12): liste(f) f.signal (AbortSignal) alır — varlik-sayfa.js yeni arama/süzgeç/sıra isteğinde öncekini keser. Kesilen istek
   {error:'abort',_s:0,iptal:true} döner; destek/arama/sayaç bilgisi değişmez (gövde okunurken kesilse de). jsonIstek varlik.js ikizi aynen kalır
   (k1 testi); iptal yolu ayrı jsonIstekSinyal'de (aynı başlık, 15 sn zaman aşımı, aynı yanıt biçimi).
   f8 (ktux12 + son ?v artışı; ktux13 f7 üstüne rebase): içerik f7 ile aynı + aşağıdaki ktux12 notu (f5 etiketli; o sürüm yayınlanmadı).
   f7 (ktux13 + inceleme + son ?v artışı): bosalt'ta ağ hatası (_s 0) başarı sayılmaz — eskiden 40 silinip bağlantı kopunca "40 dosya kalıcı olarak silindi" ve sayaç 0 oluyordu.
   İnceleme: yarıda kalınca önceki turlarda silinenler sayaçtan düşer (60 − 40 = 20; sonraki çöp listesi sunucudan tazeler).
   f5 (ktux12): /sil yanıtında budanan (çöp tavanı ya da süresi geçen çöpten kalıcı silinen satır) sayaçtan düşer: sayi = max(0, sayi + 1 − budanan);
   yarim:true (yarım yükleme kalıcı kaldırıldı, ktux2) sayacı artırmaz. copeTasiToplu(ids): POST /app/varlik/cop-tasi {ids} (ktux3) en çok 50'lik
   parçalarla sırayla; geri alınabilir = tasinan − kalici, sayaç her parçada max(0, sayi + tasinan − budanan). İlk parça 404 (uç yok: eski worker
   ya da kapalı bayrak) → {uc:false}, sayfa bugünkü sıralı /sil yoluna döner ve bu oturumda uç bir daha denenmez (toplu() false).
   POST /app/varlik/:id/sil → yumuşak silme {ok,id,silindi:true,cop:true,kalan_gun:30,budanan} (zaten çöpteyse 404; yarım yüklemede yarim:true, kalan_gun 0).
   GET  /app/varlik?cop=1[&tur&etiket&once&q&sirala] → {varliklar:[…silindi_at,kalan_gun], sonraki, kota, cop_kota:{adet,adet_max,bayt,bayt_max}}.
   K2: GET /app/varlik[?cop=1]&q=…&sirala=yeni|eski|ad|boyut → yanıt {…, sirala, q} yankısı (destek imzası). q ≤80 karakter, ad ya da
   etikette harf duyarsız; ad/boyut için sonraki/once opak imleç (base64url). Geçersiz sirala/q/imleç → 400 bad_param {field}.
   K-sira: sirala=ad iken f.dil==='en' ise &dil=en gider (EN sayfa: I → i; varsayılan tr). Ad imleci dili taşır; başka dilin ya da
   sürümsüz (eski) imleç → 400 bad_param {field:'once'} (varlik-sayfa.js listeIste listeyi baştan ister).
   Eski worker q/sirala'yı yok sayar (yankısız 200) → arama()=false: sayfa yüklenenler arasında süzer/sıralar.
   Destek bilinmiyorken (arama()=null) ilk liste isteği sirala=yeni ile yoklar: yeni worker yankılar, eski worker yok sayar; böylece
   Sırala denetimi destek kesinleşmeden görünmez (varlik-sayfa.js siraGuncelle).
   POST /app/varlik/:id/geri → {ok,varlik}; 409 {error:'kota',neden:'adet'|'boyut',max}; 404 (30 günü geçmiş / çöpte değil / başkasının).
   POST /app/varlik/:id/kalici-sil → {ok,id,silindi:true,kalici:true}; 404.
   POST /app/varlik/cop-bosalt → {ok,silinen,kalan} (çağrı başına en çok 200; kalan true iken en çok 10 tur sürdürülür).
   Destek: /sil yanıtında cop:true ya da ?cop=1 → 200 + cop_kota ise var (cop_kota'sız 200 = eski worker); 503 not_ready / cop'suz ok silme (eski worker) → yok: sayfa eski
   onaylı kalıcı silmeye döner. Silme uçları plan kilidinden muaf; liste (?cop=1 dahil) ve /geri kilitli (403 plan_required).
   jsonIstek varlik.js'tekinin AYNEN kopyasıdır (smc-kutuphane-k1-istemci.test.mjs karşılaştırır); varlik.js değişmez (editör de yükler).
   liste({cop:false,…}) ana listeyi (çöp dışı) aynı q/sirala ile ister; varlik.js'in V.liste'si q/sirala taşımaz.
   window.smcVarlikCop = {destek, adet, arama, copKota, toplu, durumAl, liste, copeTasi, copeTasiToplu, geriAl, kaliciSil, bosalt(ilerleme)}. */
(function(){
'use strict';
var d=document;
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

/* ktux11 (HI-12): iptal edilebilir GET — jsonIstek ile aynı istek ve yanıt biçimi + dış sinyal (sinyal yoksa jsonIstek'in kendisi) */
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

var TABAN='/app/varlik';
/* null = henüz bilinmiyor; true = çöp kutusu var; false = eski worker (kalıcı silme) */
var destek=null,sayi=0;
function yolId(id){return TABAN+'/'+encodeURIComponent(String(id))}
function hazirDegil(j){return !!j&&j._s===503}
/* Yeni sözleşmenin imzası: ?cop=1 yanıtında cop_kota nesnesi. Eski worker cop parametresini yok sayıp düz listeyi 200 ile
   döndürebilir; o durumda destek=false (çöp YOK sayılır, silme onaylı ve kalıcı kalır). */
function copYaniti(j){return !!j&&j._s===200&&Array.isArray(j.varliklar)&&!!j.cop_kota&&typeof j.cop_kota==='object'}
function adetAl(j){
  var k=j&&j.cop_kota;
  if(k&&typeof k.adet==='number'&&k.adet>=0)return k.adet;
  return j&&Array.isArray(j.varliklar)?j.varliklar.length:0;
}

/* Çöp kutusu durumunu öğren: {destek, adet, j}. 403 plan_required / 401 → destek değişmez (sayfa kilidi kendisi gösterir). */
function durumAl(){
  return jsonIstek(TABAN+'?cop=1','GET').then(function(j){
    if(copYaniti(j)){destek=true;sayi=adetAl(j);sonKota=j.cop_kota}
    else if(hazirDegil(j)||(j&&(j._s===200||j._s===404||j._s===400)))destek=false;
    return {destek:destek,adet:sayi,j:j};
  });
}
/* K2 arama/sıralama desteği: null = bilinmiyor; true = worker q/sirala yankıladı; false = eski worker (yankısız 200 ya da 400 bad_param) */
var arama=null,sonKota=null;
var SIRALAR=['yeni','eski','ad','boyut'],ARA_MAX=80;
/* gitti: istekte q ya da sirala gerçekten gönderildi mi (yalnız o zaman yankı/400 destek hakkında bilgi verir) */
function aramaOgren(j,gitti){
  if(!gitti||!j)return;
  if(j._s===200&&Array.isArray(j.varliklar)){arama=typeof j.sirala==='string'}
  else if(j._s===400&&j.error==='bad_param'&&/^(q|sirala|once)$/.test(String(j.field||''))&&arama!==true)arama=false;
}
function liste(f){
  f=f||{};var cop=f.cop!==false;var q=cop?['cop=1']:[];
  ['tur','etiket','once'].forEach(function(k){if(f[k])q.push(k+'='+encodeURIComponent(String(f[k])))});
  /* q/sirala yalnız destek bilinmiyor ya da varken gönderilir; eski worker'a gönderilmez (yanıt yine düz liste olur).
     Destek bilinmiyorsa varsayılan sıra da (sirala=yeni) gönderilir: yanıt desteği kesinleştirir. */
  var gitti=false;
  if(arama!==false){
    var ara=f.q?String(f.q).trim().slice(0,ARA_MAX):'';
    if(ara){q.push('q='+encodeURIComponent(ara));gitti=true}
    var sr=f.sirala&&SIRALAR.indexOf(f.sirala)>=0?f.sirala:'yeni';
    if(sr!=='yeni'||arama===null){q.push('sirala='+encodeURIComponent(sr));gitti=true}
    if(sr==='ad'&&f.dil==='en')q.push('dil=en');
  }
  return jsonIstekSinyal(TABAN+(q.length?'?'+q.join('&'):''),f.signal||null).then(function(j){
    if(j&&j.iptal)return j;
    aramaOgren(j,gitti);
    if(!cop)return j;
    if(copYaniti(j)){destek=true;sonKota=j.cop_kota;if(!f.once&&!f.q)sayi=adetAl(j)}
    else if(hazirDegil(j)||(j&&j._s===200))destek=false;
    return j;
  });
}
/* Çöpe taşı: smcVarlik.sil (önbellekteki blob'ları da bırakır) varsa o; yanıt cop:true değilse silme kalıcı olmuştur → destek=false */
/* ktux12 (VE-2): budanan süresi geçmiş satırları da sayar; sayı değilse 0 */
function budananAl(j){var b=j&&j.budanan;return typeof b==='number'&&b>0?Math.floor(b):0}
function copeTasi(id){
  var V=window.smcVarlik;
  var p=V&&typeof V.sil==='function'?V.sil(id):jsonIstek(yolId(id)+'/sil','POST',{});
  return p.then(function(j){
    j=j||{};
    if(j.ok!==false&&j.silindi){if(j.cop===true){destek=true;j.kalici=false;if(j.yarim!==true)sayi=Math.max(0,sayi+1-budananAl(j))}else{destek=false;j.kalici=true}}
    else if(hazirDegil(j))destek=false;
    return j;
  });
}
/* ktux12 (HI-7): toplu çöpe taşıma. topluUc: null = bilinmiyor; true = uç var; false = 404 aldı (bu oturumda sıralı yol) */
var topluUc=null,TOPLU_MAX=50;
function idSayi(id){var n=Number(id);return Number.isSafeInteger(n)&&n>0&&String(n)===String(id)?n:0}
/* → {uc:false} (uç yok; hiçbir şey yapılmadı) ya da {uc:true, tasinan, yarim, kalici, budanan, basarisiz, hata}; id'ler istekteki biçimde (dize) */
function copeTasiToplu(ids){
  ids=(ids||[]).map(String);
  if(topluUc===false||!ids.length||!ids.every(idSayi))return Promise.resolve({uc:false});
  var parca=[];for(var i=0;i<ids.length;i+=TOPLU_MAX)parca.push(ids.slice(i,i+TOPLU_MAX));
  var r={uc:true,tasinan:[],yarim:[],kalici:[],budanan:0,basarisiz:[],hata:null},k=0;
  function uye(j,ad,grup){var a=Array.isArray(j[ad])?j[ad].map(String):[];return grup.filter(function(id){return a.indexOf(id)>=0})}
  function adim(){
    if(k>=parca.length)return Promise.resolve(r);
    var grup=parca[k++];
    return jsonIstek(TABAN+'/cop-tasi','POST',{ids:grup.map(idSayi)}).then(function(j){
      j=j||{};
      if(j._s===404&&topluUc!==true){topluUc=false;r.uc=false;return r}
      if(j.ok!==false&&j._s===200&&Array.isArray(j.tasinan)){
        topluUc=true;destek=true;
        var t=uye(j,'tasinan',grup),y=uye(j,'yarim',grup),kl=uye(j,'kalici',grup).filter(function(id){return t.indexOf(id)>=0}),b=budananAl(j);
        r.tasinan=r.tasinan.concat(t);r.yarim=r.yarim.concat(y);r.kalici=r.kalici.concat(kl);r.budanan+=b;
        sayi=Math.max(0,sayi+t.length-b);
      }else{
        if(hazirDegil(j))destek=false;
        r.basarisiz=r.basarisiz.concat(grup);if(!r.hata)r.hata=j;
      }
      return adim();
    });
  }
  return adim().then(function(x){return x.uc?x:{uc:false}});
}
function geriAl(id){
  return jsonIstek(yolId(id)+'/geri','POST',{}).then(function(j){
    if(j&&j.ok!==false&&j.varlik){if(sayi>0)sayi--}
    else if(hazirDegil(j))destek=false;
    return j;
  });
}
function kaliciSil(id){
  return jsonIstek(yolId(id)+'/kalici-sil','POST',{}).then(function(j){
    if(j&&j.ok!==false&&j.silindi){if(sayi>0)sayi--}
    else if(hazirDegil(j))destek=false;
    return j;
  });
}
/* Çöpü boşalt: kalan true iken en çok 10 tur; {ok, silinen, kalan, j(son yanıt)}. ilerleme({tur,silinen}) her turdan sonra (isteğe bağlı) */
function bosalt(ilerleme){
  var silinen=0,tur=0;
  function adim(){
    tur++;
    return jsonIstek(TABAN+'/cop-bosalt','POST',{}).then(function(j){
      /* ktux13 (VE-6): ağ hatası ({error:'network',_s:0}, ok alanı yok) başarı sayılmaz: sayaç sıfırlanmaz, sayfa kısmi sonucu yazar */
      /* inceleme 1: önceki turlarda silinenler sayaçtan düşer (özet "40 dosya silindi" ile çöp sayacı çelişmez; sonraki liste sunucudan tazeler) */
      if(!j||j.ok===false||!j._s){if(hazirDegil(j))destek=false;if(silinen&&typeof sayi==='number')sayi=Math.max(0,sayi-silinen);return {ok:false,silinen:silinen,kalan:true,j:j||{}}}
      silinen+=typeof j.silinen==='number'&&j.silinen>0?j.silinen:0;
      if(typeof ilerleme==='function'){try{ilerleme({tur:tur,silinen:silinen,kalan:j.kalan===true})}catch(e){}}
      if(j.kalan===true&&tur<10)return adim();
      if(j.kalan!==true)sayi=0;
      return {ok:true,silinen:silinen,kalan:j.kalan===true,j:j};
    });
  }
  return adim();
}

window.smcVarlikCop={
  destek:function(){return destek},
  adet:function(){return sayi},
  arama:function(){return arama},
  copKota:function(){return sonKota},
  toplu:function(){return topluUc},
  durumAl:durumAl,liste:liste,copeTasi:copeTasi,copeTasiToplu:copeTasiToplu,geriAl:geriAl,kaliciSil:kaliciSil,bosalt:bosalt,
  _jsonIstek:jsonIstek
};
})();
