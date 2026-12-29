/* kaux8f: Görsel, <1024 px, hakkı bitmiş hesap. Açılışta hak duvarı formun üstüne çıkar (gkux6 AK-A6-1); kabuk geç geldiğinden form önce en üstte
   boyanır, sonra duvarın boyu kadar aşağı inerdi (390 px'te CLS .86). Bu betik <head>'de giris-kapisi.js'in açılıştaki /gen/quota yanıtını okur (yeni
   istek yok; smcHakIstek.ilk) ve hak bittiyse <html data-gs-duvar="kapsam"> yazar: studyo-gorsel.css duvarın yerini iskeletle baştan ayırır.
   Yalnız yer ayırır: duvarı, metnini ve üret kilidini kabuk yazar. Hakkı olan hesapta, misafirde ve hatada işaret hiç yazılmaz.
   "Bitti" kuralı ve kapsam kabuktaki hakAl + ayBilgi + duvarSc ile aynıdır (test ikisini aynı yanıtlarla karşılaştırır). */
(function(){
  var H=document.documentElement,AD='data-gs-duvar',BEKLE=15000,ist=window.smcHakIstek,t=0;
  if(!ist||typeof ist.ilk!=='function')return;
  function kaldir(){clearTimeout(t);H.removeAttribute(AD)}
  /* hak bitmediyse '' */
  function kapsam(r){
    if(!r||r.ok===false||typeof r.left!=='number')return '';
    var kalan=Math.max(0,r.left),sc=/^(global|plan|user)$/.test(r.scope||'')?r.scope:'',uye=typeof r.plan==='string'&&r.plan!=='anon',
        a=uye&&r.month&&typeof r.month==='object'?r.month.video_gorsel:null;
    if(a&&typeof a.limit==='number'&&typeof a.used==='number'){var ay=Math.max(0,a.limit-a.used)+(typeof a.ek==='number'&&a.ek>0?a.ek:0);if(ay<=kalan){kalan=ay;sc='plan'}}
    if(kalan>0)return '';
    if(r.login_required===true)return 'giris';
    if(r.trial_ended===true)return 'deneme';
    return sc==='plan'&&r.plan==='demo'?'demo':sc||'user'}
  /* geçerli son sonuç (kabuk sonOku ile aynı koşul) ya da ?taslak= varken sayfa sonuçla açılır, duvar gelmez: yer ayrılmaz (kabuk geriYukle) */
  function sonucVar(){try{if(/[?&](taslak|draft)=/.test(location.search))return true;
    var k=JSON.parse(localStorage.getItem('studyo-son-carousel')||'null'),y=k?Date.now()-k.ts:0;
    return !!(k&&k.v===1&&typeof k.ts==='number'&&y<=3*864e5&&y>=-6e4&&k.r&&Array.isArray(k.r.drafts)&&k.r.drafts.length&&k.lang===(H.lang==='en'?'en':'tr'))}catch(e){return false}}
  var RE=/^[A-Za-z0-9_-]{43}$/,tok='';
  ['sessionStorage','localStorage'].some(function(k){try{var v=window[k].getItem('smc-oturum')||'';if(v.charAt(0)==='{')v=JSON.parse(v).token;if(typeof v==='string'&&RE.test(v)){tok=v;return true}}catch(e){}return false});
  var s=tok&&!sonucVar()?ist.ilk(tok):null,bitti=false;if(!s)return;
  /* kabuk hakkı öğrendi: duvar aynı karede gelir, yer tutucu biter. Kabuk hiç gelmezse (BEKLE: kabuğun 10 sn'lik hak süresinden uzun)
     iskelet kalkar; kişi o an formda yazıyorsa yazmayı bitirene dek kalır, form elinin altından kaymaz */
  function son(){bitti=true;kaldir()}
  document.addEventListener('studyo:hak',son);
  window.addEventListener('pageshow',function(e){if(e.persisted)son()});
  /* yanıt geç geldi ve kişi formda yazıyorsa form altından çekilmez: duvar gelene dek yer aynı kalır */
  function yaziyor(){var f=document.getElementById('form');return !!(f&&f.contains(document.activeElement))}
  function bak(){if(yaziyor())t=setTimeout(bak,1000);else son()}
  s.then(function(r){var k=bitti?'':kapsam(r);if(!k||yaziyor())return;H.setAttribute(AD,k);t=setTimeout(bak,BEKLE)},function(){});
})();
