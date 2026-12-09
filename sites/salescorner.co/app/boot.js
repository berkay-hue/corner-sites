/* Yedek: app.js (ya da Supabase kütüphanesi) gelmezse spinner sonsuza kadar dönmesin.
   CSP için satır içi değil, ayrı dosya. <head> içinde, app.js'ten önce yüklenir. */
(function(){var done=false;function fail(){if(done)return;var a=document.getElementById('app'),b=a&&a.querySelector('.boot');if(!b)return;done=true;
/* HTML dizesi yerine öğeler (kit lint html-enjeksiyon): metinler textContent ile yazılır. */
function el(t,c,yazi){var n=document.createElement(t);n.className=c;if(yazi)n.textContent=yazi;return n;}
var f=el('div','boot-f'),btn=el('button','btn btn-p','Tekrar dene');f.setAttribute('role','alert');btn.type='button';
f.appendChild(el('p','boot-t','Bir şeyler ters gitti'));f.appendChild(el('p','boot-p','Panel yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.'));f.appendChild(btn);
btn.addEventListener('click',function(){location.reload()});
b.setAttribute('aria-label','Panel yüklenemedi');while(b.firstChild)b.removeChild(b.firstChild);b.appendChild(f);}
window.__appBootFail=fail;setTimeout(fail,12000);
/* Satır içi onerror yerine: betik dosyası yüklenemezse (hata olayı kabarcıklanmaz, yakalama evresinde dinlenir) */
window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/\/app\/app\.js|supabase-js/.test(t.src||''))fail();},true);})();
/* Tema (Açık / Koyu / Sistem) — kit tema-boot 1.3 anlamıyla. <head> içinde, stil dosyalarından ÖNCE, eşzamanlı çalışır; yanlış temalı kare olmaz.
   localStorage 'sc_tema' = acik | koyu; Sistem seçilince anahtar silinir (yok/bozuk = sistem).
   <html>: data-theme yalnız acik/koyu'da; data-sistem (OS aynası, koyu|acik) her zaman; data-tema-secim = acik|koyu|sistem.
   Renk tek kaynak tokens.css --theme-color (= --chrome): CSS yüklenince hesaplanan değer okunur; yüklenmeden önce index.html
   meta içerikleri kullanılır (ikisi aynı olmalı, test 3). color-scheme meta'sı seçime eşitlenir (CSS'ten önceki kanvas).
   Olaylar: window 'sc-tema' (detail = seçim; geriye uyum) + document 'ck-tema' (detail = {secim, koyu}; kit).
   API: window.__scTema = window.ckTema { al, kaydet, uygula, koyuMu, logoMedia, anahtar }. */
(function(){var K='sc_tema',d=document.documentElement,mq=null,cur='sistem',metalar=null;
try{mq=window.matchMedia('(prefers-color-scheme: dark)');}catch(e){}
function normal(v){v=String(v==null?'':v).trim().toLowerCase(); /* lint-izin: ASCII depolama değeri (acik/koyu/light/dark) */
return v==='acik'||v==='light'?'acik':v==='koyu'||v==='dark'?'koyu':'sistem';}
function oku(){try{return normal(localStorage.getItem(K));}catch(e){return 'sistem';}}
function osKoyu(){return !!(mq&&mq.matches);}
function koyuMu(t){return t==='koyu'||(t==='sistem'&&osKoyu());}
function logoMedia(t){return t==='koyu'?'screen':t==='acik'?'not all':'screen and (prefers-color-scheme: dark)';}
function metaTopla(){if(metalar)return metalar;metalar=[];var l=document.querySelectorAll('meta[name="theme-color"]'),i;
for(i=0;i<l.length;i++)metalar.push({el:l[i],icerik:l[i].getAttribute('content')||'',medya:l[i].getAttribute('media')||''});return metalar;}
function metaRengi(koyu){var ml=metaTopla(),i;for(i=0;i<ml.length;i++)if((ml[i].medya.indexOf('dark')!==-1)===koyu)return ml[i].icerik;return '';}
function tokenRengi(){try{return (getComputedStyle(d).getPropertyValue('--theme-color')||'').trim();}catch(e){return '';}}
function metaUygula(){var ml=metaTopla(),k=koyuMu(cur),renk=cur==='sistem'?'':(tokenRengi()||metaRengi(k)),i,o;
for(i=0;i<ml.length;i++){o=ml[i];if(!renk){o.el.setAttribute('content',o.icerik);if(o.medya)o.el.setAttribute('media',o.medya);}else{o.el.setAttribute('content',renk);o.el.removeAttribute('media');}}
var c=document.querySelector('meta[name="color-scheme"]');if(c)c.setAttribute('content',cur==='sistem'?'light dark':k?'dark':'light');}
function uygula(t){t=normal(t);cur=t;d.setAttribute('data-sistem',osKoyu()?'koyu':'acik');
if(t==='sistem')d.removeAttribute('data-theme');else d.setAttribute('data-theme',t);
d.setAttribute('data-tema-secim',t);metaUygula();
var s=document.querySelectorAll('source[data-logo-koyu]'),i;for(i=0;i<s.length;i++)s[i].setAttribute('media',logoMedia(t));
return t;}
function yay(){try{window.dispatchEvent(new CustomEvent('sc-tema',{detail:cur}));}catch(e){}
try{document.dispatchEvent(new CustomEvent('ck-tema',{detail:{secim:cur,koyu:koyuMu(cur)}}));}catch(e){}}
/* Geçiş bastırma: tema değişirken html[data-tema-gecis] konur (app.css transition:none), stil hemen hesaplatılır, iki kare sonra kalkar; renkler kademeli kaymaz. */
function sessiz(f){d.setAttribute('data-tema-gecis','');f();try{void getComputedStyle(d).color;}catch(e){}
var r=window.requestAnimationFrame?function(c){window.requestAnimationFrame(c);}:function(c){setTimeout(c,16);};
r(function(){r(function(){d.removeAttribute('data-tema-gecis');});});}
function kaydet(t){t=normal(t);sessiz(function(){uygula(t);});try{if(t==='sistem')localStorage.removeItem(K);else localStorage.setItem(K,t);}catch(e){}yay();return t;}
uygula(oku());
/* Sistem seçiliyken OS teması anında izlenir; data-sistem her değişimde güncellenir. */
function osDegisti(){d.setAttribute('data-sistem',osKoyu()?'koyu':'acik');if(cur!=='sistem')return;sessiz(function(){uygula('sistem');});yay();}
if(mq){if(mq.addEventListener)mq.addEventListener('change',osDegisti);else if(mq.addListener)mq.addListener(osDegisti);}
/* Başka sekmede değişirse (ya da localStorage.clear(): e.key===null) bu sekme de uyar. */
window.addEventListener('storage',function(e){if(e.key!==K&&e.key!==null)return;var t=oku();if(t===cur)return;sessiz(function(){uygula(t);});yay();});
/* CSS yüklenince meta'ları hesaplanan --theme-color'a çek (DOMContentLoaded CSS'i beklemeyebilir; load bekler). */
document.addEventListener('DOMContentLoaded',metaUygula);window.addEventListener('load',metaUygula);
window.__scTema=window.ckTema={al:function(){return cur;},kaydet:kaydet,uygula:uygula,koyuMu:function(t){return koyuMu(t?normal(t):cur);},logoMedia:function(){return logoMedia(cur);},anahtar:K};})();
/* Sol menü daraltma (P11 · paket 3): localStorage 'sc_menu' = dar ise html[data-menu=dar] ilk boyamadan önce konur; menü kayarak açılmaz.
   Yalnız geniş masaüstünde (CSS ≥1280) etkilidir; ray (861–1279) ve mobil çekmecede öznitelik yok sayılır. app.js window.__scMenu'yü kullanır. */
(function(){var K='sc_menu',d=document.documentElement;
function darMi(){return d.getAttribute('data-menu')==='dar';}
function uygula(dar){if(dar)d.setAttribute('data-menu','dar');else d.removeAttribute('data-menu');return dar;}
function oku(){try{return localStorage.getItem(K)==='dar';}catch(e){return false;}}
function kaydet(dar){uygula(!!dar);try{if(dar)localStorage.setItem(K,'dar');else localStorage.removeItem(K);}catch(e){}return !!dar;}
uygula(oku());
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());try{window.dispatchEvent(new CustomEvent('sc-menu',{detail:darMi()}));}catch(x){}}});
window.__scMenu={darMi:darMi,kaydet:kaydet,anahtar:K};window.ckMenu=window.__scMenu;})();
/* Yoğunluk (T14 P3): Rahat (varsayılan, görünüm değişmez) / Yoğun. localStorage 'sc_yogunluk' = sik ise ilk boyamadan önce
   html[data-yogunluk=sik] (uygulama) ve html[data-density=sik] (kit STANDART §1.4 adı) konur; Rahat seçilince anahtar silinir.
   Değerler tokens.css --yg-* (tek kaynak). Olay: window 'sc-yogunluk' (detail = yoğun mu; kaydet ve başka sekme). API: window.__scYogunluk = window.ckYogunluk. */
(function(){var K='sc_yogunluk',d=document.documentElement;
function sikMi(){return d.getAttribute('data-yogunluk')==='sik';}
function uygula(sik){if(sik){d.setAttribute('data-yogunluk','sik');d.setAttribute('data-density','sik');}else{d.removeAttribute('data-yogunluk');d.removeAttribute('data-density');}return sik;}
function oku(){try{return localStorage.getItem(K)==='sik';}catch(e){return false;}}
function yay(){try{window.dispatchEvent(new CustomEvent('sc-yogunluk',{detail:sikMi()}));}catch(x){}}
function kaydet(sik){sik=!!sik;uygula(sik);try{if(sik)localStorage.setItem(K,'sik');else localStorage.removeItem(K);}catch(e){}yay();return sik;}
uygula(oku());
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());yay();}});
window.__scYogunluk={sikMi:sikMi,kaydet:kaydet,anahtar:K};window.ckYogunluk=window.__scYogunluk;})();
/* Tur 34 C4 + Tur 35 C1: #/admin doğrudan açılınca
   (1) html[data-boot=admin]: index.html'deki Yönetim sayfa başlığı (.boot-ph) açılışta son yerinde boyanır (boot.css) — LCP metni modül + veriyi beklemez;
   (2) yönetim modülü, app.js → oturum/veri → import() zincirini beklemeden paralel iner. app.js modül betiği <head> sonunda; ayrıştırıcı boot.js'ten
   sonra onu hemen ekler, MutationObserver etiketi görünce ?v okunur (Tur 34'te betik gövdede app.css'ten sonraydı; ayrıştırıcı gövdedeki app.css'te
   beklediği için ön yükleme ancak app.css inince ~3,7 s'de başlıyordu).
   Adres app.js'in import() adresiyle birebir aynı (m/yonetim.js?v=<app.js ?v> = MOD_V) → modül eşlemesinde tek kayıt, çift indirme yok.
   modulepreload yalnız indirir ve derler, çalıştırmaz; kurulum yine rotada app.js'te. */
(function(){if(!/^#\/admin(?![\w-])/.test(location.hash))return;document.documentElement.setAttribute('data-boot','admin');
function ekle(){var s=document.querySelector('script[type="module"][src*="/app/app.js"]');if(!s)return false;var v=new URL(s.src).searchParams.get('v'),l=document.createElement('link');
l.rel='modulepreload';l.setAttribute('fetchpriority','low');l.href=new URL('m/yonetim.js'+(v?'?v='+encodeURIComponent(v):''),s.src).href;document.head.appendChild(l);return true;}
if(ekle())return;var bitti=false,mo=null;function dene(){if(bitti)return;if(ekle()||document.readyState!=='loading'){bitti=true;if(mo)mo.disconnect();}}
if(window.MutationObserver){mo=new MutationObserver(dene);mo.observe(document.documentElement,{childList:true,subtree:true});}
document.addEventListener('readystatechange',dene);})();
