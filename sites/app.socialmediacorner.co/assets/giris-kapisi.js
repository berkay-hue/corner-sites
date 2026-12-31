/* A15: Stüdyo yalnız kayıtlı kullanıcıya. <head>'de tema betiklerinden önce (kaux8: erken istek için ilk eşzamanlı betik), eşzamanlı yüklenir; geçerli oturum
   (smc-oturum, sessionStorage ya da localStorage) yoksa sayfa boyanmadan kayıt sayfasına (bu cihazda daha önce oturum açıldıysa girişe) gider, ?r= ile geri döner.
   Örnek (mock) modu — localhost / *.pages.dev + #ornek — kapıdan geçer. Sunucu tarafı: GEN_LOGIN_REQUIRED=1. */
(function(){
  var L=location,h=L.hostname;
  /* kaux8b: POST /gen/quota isteğinin tek kaynağı. Bu dosyanın erken isteği, hak-cip.js ve studyo-kabuk.js gövde ile seçenekleri buradan alır; erken söz
     ancak ikisi bayt bayt aynıysa kullanılır (onAl). anon(): 'smc-anon' geçerli UUID ise o; değilse üretilip aynı anahtara yazılır (sunucu UUID ister).
     Depo yazılamıyorsa üretilen değer sayfa boyunca aynı kalır (YED). Örnek kipte de tanımlıdır: istek atmaz, yalnız tarif eder. */
  var YED='';
  function uuid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}var a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=a[6]&15|64;a[8]=a[8]&63|128;var x=Array.prototype.map.call(a,function(b){return(256+b).toString(16).slice(1)}).join('');return x.slice(0,8)+'-'+x.slice(8,12)+'-'+x.slice(12,16)+'-'+x.slice(16,20)+'-'+x.slice(20)}
  function anon(){var a='';try{a=localStorage.getItem('smc-anon')||''}catch(e){a=''}
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a)){a=YED||(YED=uuid());try{localStorage.setItem('smc-anon',a)}catch(e){}}return a}
  function hakIstek(tok,kimlik){var g=JSON.stringify({anon:kimlik||anon()}),b={'Content-Type':'application/json'};if(tok)b.Authorization='Bearer '+tok;
    return {govde:g,secenek:{method:'POST',headers:b,body:g,credentials:'omit',cache:'no-store'}}}
  hakIstek.anon=anon;window.smcHakIstek=hakIstek;
  /* kaux8c: AÇILIŞ yanıtının paylaşımı (data-erken'de "paylas" yazan sayfalar: AI Video TR + EN). Kabuğun aldığı erken isteğin yanıtını sayfanın öteki
     betikleri (aivideo-viral.js, aivideo-ozel.js, aivideo-vp-kapi.js) kendi İLK sorularında buradan okur: hakIstek.ilk(tok) → Promise<yanıt> (her çağıran
     kendi kopyasını alır) ya da null. null = kendi isteğini at: paylaşım yok, belirteç ya da kimlik değişti, istek düştü/iptal edildi, bfcache dönüşü ya da
     yanıt ESKI ms'den eski (bayat kredi gösterilmez). Söz reddedilirse çağıran yine kendi isteğini atar: birinin hatası ötekini kilitlemez. */
  var PAY=null,ESKI=10000;
  hakIstek.ilk=function(tok){var s=PAY;if(!s||s.bitti||!tok||s.tok!==tok||hakIstek(tok).govde!==s.govde)return null;
    if(s.an&&Date.now()-s.an>ESKI){PAY=null;return null}
    s.bekler++;function son(){s.bekler--}s.p.then(son,son);
    return s.p.then(function(m){return JSON.parse(m)})};
  /* kaux8e: gövde önce paylaşılır, kabuk yanıtı ondan sonra alır. AI Video formu kabuğun yanıtıyla açılır; öteki betiklerin (Viral kartı, kip seçimi) verisi o anda
     hazır olduğundan hepsi aynı karede gelir, açılmış form aşağı itilmez */
  /* Paylaşılan istekte kabuğun 10 sn süresi yalnız kabuğun beklemesini keser; istek ancak bekleyen başka betik yoksa iptal edilir */
  function paylas(f,ac,tok,govde){
    var s=PAY={tok:tok,govde:govde,an:0,bitti:false,bekler:0,p:null},kes=null;
    s.p=f.then(function(r){if(!r.ok)throw r.status;return r.clone().text()}).then(function(m){s.an=Date.now();return m});
    s.p.then(null,function(){s.bitti=true});
    var p=new Promise(function(ok,red){function ver(){f.then(ok,red)}s.p.then(ver,ver);kes=red});p.then(null,function(){});
    return {p:p,iptal:function(){var e;try{e=new DOMException('iptal','AbortError')}catch(x){e=new Error('iptal');e.name='AbortError'}
      kes(e);if(!s.bekler){s.bitti=true;if(ac)try{ac.abort()}catch(x){}}}}}
  if((/^(localhost|127\.0\.0\.1|\[::1\])$/.test(h)||/\.pages\.dev$/.test(h))&&/(^|&)ornek(=|&|$)/.test(L.hash.slice(1)))return;
  var RE=/^[A-Za-z0-9_-]{43}$/,ok=false,hc=null;
  ['sessionStorage','localStorage'].some(function(k){try{var v=window[k].getItem('smc-oturum')||'';if(v.charAt(0)==='{')v=JSON.parse(v).token;if(typeof v==='string'&&RE.test(v)){ok=true;hc=v;return true}}catch(e){}return false});
  /* kaux8: oturum varken kabuk istekleri burada başlar (data-erken); tek kullanımlık window.smcOnIstek. Ayrıntı: smc-hesap.js onAl. */
  function erken(){
    var s=document.currentScript,ne=' '+((s&&s.getAttribute('data-erken'))||'')+' ';
    if((/^(localhost|127\.0\.0\.1|\[::1\])$/.test(h)||/\.pages\.dev$/.test(h))&&/(^|&)oturum(=|&|$)/.test(L.hash.slice(1)))return;
    var m=document.querySelector('meta[name="api-base"]'),api=((m&&m.getAttribute('content'))||'').trim().replace(/\/+$/,'');
    if(!api||typeof fetch!=='function'||typeof Promise!=='function')return;
    var O={},n=0,ham=null;
    function bas(k,tok,yol,o,govde,pay){
      var ac=typeof AbortController==='function'?new AbortController():null;if(ac)o.signal=ac.signal;
      var p;try{p=fetch(api+yol,o)}catch(e){return}p.then(null,function(){});
      var y=pay?paylas(p,ac,tok,govde):{p:p,iptal:function(){if(ac)try{ac.abort()}catch(e){}}};
      O[k]={p:y.p,ayni:function(t,g){return t===tok&&g===govde},iptal:y.iptal};n++}
    ['sessionStorage','localStorage'].some(function(k){try{var v=window[k].getItem('smc-oturum');if(v&&RE.test(v)){ham=v;return true}}catch(e){}return false});
    if(ne.indexOf(' me ')>=0&&ham)bas('me',ham,'/auth/me',{method:'GET',headers:{'Accept':'application/json','Authorization':'Bearer '+ham},credentials:'omit',cache:'no-store',mode:'cors'});
    if(ne.indexOf(' quota ')>=0&&hc){var q=hakIstek(hc);bas('quota',hc,'/gen/quota',q.secenek,q.govde,ne.indexOf(' paylas ')>=0)}
    if(!n)return;
    window.smcOnIstek=O;
    function sil(){if(window.smcOnIstek!==O)return;['me','quota'].forEach(function(k){if(O[k]){O[k].iptal();delete O[k]}});try{delete window.smcOnIstek}catch(e){window.smcOnIstek=undefined}}
    try{window.addEventListener('load',sil);window.addEventListener('pageshow',function(e){if(e&&e.persisted){PAY=null;sil()}})}catch(e){}
  }
  if(ok){try{erken()}catch(e){}return}
  var en=/^\/en(\/|$)/.test(L.pathname),yol=L.pathname.replace(/\.html$/,'').replace(/\/index$/,'/');
  try{var kq=new URLSearchParams(L.search).get('konu');if(kq){kq=kq.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,300);if(kq)sessionStorage.setItem('smc-konu',kq);}}catch(e){}
  /* dalga3d: adresteki taslak kimliği (?taslak= / ?draft=, yalnız rakam) dönüş yolunda korunur; girişten sonra aynı taslak açılır */
  try{var tq=new URLSearchParams(L.search),t=(tq.get('taslak')||tq.get('draft')||'').trim();if(/^[1-9]\d{0,14}$/.test(t))yol+='?taslak='+t}catch(e){}
  /* rehber1: Kullanım rehberinde seçili konu (#konu) dönüş yolunda korunur; girişten sonra aynı konu açılır (smc-hesap.js R_REHBER ile aynı kural) */
  if(/^(\/rehber|\/en\/guide)#[a-z-]{2,20}$/.test(yol+L.hash))yol+=L.hash;
  /* hsux1 (Ç1, YOL §2-3): bu cihazda daha önce oturum açıldıysa (smc-hesap.js 'smc-hesap-var' = "1", e-posta/kimlik tutmaz) girişe, yoksa kayda */
  var gir=false;try{gir=window.localStorage.getItem('smc-hesap-var')==='1'}catch(e){}
  L.replace((gir?(en?'/en/hesap/login':'/hesap/giris'):(en?'/en/hesap/register':'/hesap/kayit'))+'?r='+encodeURIComponent(yol));
})();
