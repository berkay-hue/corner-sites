/* Açılış yedeği (CSP: ayrı dosya, app.js'ten önce): app.js/Supabase gelmezse 12 s sonra "Tekrar dene". */
(function(){var done=false;function fail(){if(done)return;var a=document.getElementById('app'),b=a&&a.querySelector('.boot');if(!b)return;done=true;
/* Öğeler + textContent (kit lint html-enjeksiyon). */
function el(t,c,yazi){var n=document.createElement(t);n.className=c;if(yazi)n.textContent=yazi;return n;}
var f=el('div','boot-f'),btn=el('button','btn btn-p','Tekrar dene');f.setAttribute('role','alert');btn.type='button';
f.appendChild(el('p','boot-t','Bir şeyler ters gitti'));f.appendChild(el('p','boot-p','Panel yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.'));f.appendChild(btn);
btn.addEventListener('click',function(){location.reload()});
b.setAttribute('aria-label','Panel yüklenemedi');while(b.firstChild)b.removeChild(b.firstChild);b.appendChild(f);}
window.__appBootFail=fail;setTimeout(fail,12000);
/* Betik yüklenemezse (yakalama evresi). */
window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/\/app\/app\.js|supabase-js/.test(t.src||''))fail();},true);})();
/* Tema (kit tema-boot 1.3): 'sc_tema'=acik|koyu (yok=sistem) → html[data-theme][data-sistem][data-tema-secim], theme-color/color-scheme meta; olaylar sc-tema + ck-tema; API __scTema = ckTema. */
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
/* Tema değişirken html[data-tema-gecis] (transition:none), iki kare sonra kalkar. */
function sessiz(f){d.setAttribute('data-tema-gecis','');f();try{void getComputedStyle(d).color;}catch(e){}
var r=window.requestAnimationFrame?function(c){window.requestAnimationFrame(c);}:function(c){setTimeout(c,16);};
r(function(){r(function(){d.removeAttribute('data-tema-gecis');});});}
function kaydet(t){t=normal(t);sessiz(function(){uygula(t);});try{if(t==='sistem')localStorage.removeItem(K);else localStorage.setItem(K,t);}catch(e){}yay();return t;}
uygula(oku());
/* Sistem seçiliyken OS teması izlenir. */
function osDegisti(){d.setAttribute('data-sistem',osKoyu()?'koyu':'acik');if(cur!=='sistem')return;sessiz(function(){uygula('sistem');});yay();}
if(mq){if(mq.addEventListener)mq.addEventListener('change',osDegisti);else if(mq.addListener)mq.addListener(osDegisti);}
/* Başka sekme / localStorage.clear(). */
window.addEventListener('storage',function(e){if(e.key!==K&&e.key!==null)return;var t=oku();if(t===cur)return;sessiz(function(){uygula(t);});yay();});
/* CSS inince meta'lar hesaplanan --theme-color'a. */
document.addEventListener('DOMContentLoaded',metaUygula);window.addEventListener('load',metaUygula);
window.__scTema=window.ckTema={al:function(){return cur;},kaydet:kaydet,uygula:uygula,koyuMu:function(t){return koyuMu(t?normal(t):cur);},logoMedia:function(){return logoMedia(cur);},anahtar:K};})();
/* Sol menü: 'sc_menu'=dar → html[data-menu=dar] (boyamadan önce; CSS ≥1280'de etkili); API __scMenu = ckMenu. */
(function(){var K='sc_menu',d=document.documentElement;
function darMi(){return d.getAttribute('data-menu')==='dar';}
function uygula(dar){if(dar)d.setAttribute('data-menu','dar');else d.removeAttribute('data-menu');return dar;}
function oku(){try{return localStorage.getItem(K)==='dar';}catch(e){return false;}}
function kaydet(dar){uygula(!!dar);try{if(dar)localStorage.setItem(K,'dar');else localStorage.removeItem(K);}catch(e){}return !!dar;}
uygula(oku());
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());try{window.dispatchEvent(new CustomEvent('sc-menu',{detail:darMi()}));}catch(x){}}});
window.__scMenu={darMi:darMi,kaydet:kaydet,anahtar:K};window.ckMenu=window.__scMenu;})();
/* Yoğunluk: 'sc_yogunluk'=sik → html[data-yogunluk][data-density]=sik (boyamadan önce); olay 'sc-yogunluk'; API __scYogunluk = ckYogunluk. */
(function(){var K='sc_yogunluk',d=document.documentElement;
function sikMi(){return d.getAttribute('data-yogunluk')==='sik';}
function uygula(sik){if(sik){d.setAttribute('data-yogunluk','sik');d.setAttribute('data-density','sik');}else{d.removeAttribute('data-yogunluk');d.removeAttribute('data-density');}return sik;}
function oku(){try{return localStorage.getItem(K)==='sik';}catch(e){return false;}}
function yay(){try{window.dispatchEvent(new CustomEvent('sc-yogunluk',{detail:sikMi()}));}catch(x){}}
function kaydet(sik){sik=!!sik;uygula(sik);try{if(sik)localStorage.setItem(K,'sik');else localStorage.removeItem(K);}catch(e){}yay();return sik;}
uygula(oku());
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());yay();}});
window.__scYogunluk={sikMi:sikMi,kaydet:kaydet,anahtar:K};window.ckYogunluk=window.__scYogunluk;})();
/* #/admin: data-boot=admin (boot.css .boot-ph erken başlık) + m/yonetim.js modulepreload (app.js ?v ile aynı adres; yalnız indirir). */
(function(){if(!/^#\/admin(?![\w-])/.test(location.hash))return;document.documentElement.setAttribute('data-boot','admin');
function ekle(){var s=document.querySelector('script[type="module"][src*="/app/app.js"]');if(!s)return false;var v=new URL(s.src).searchParams.get('v'),l=document.createElement('link');
l.rel='modulepreload';l.setAttribute('fetchpriority','low');l.href=new URL('m/yonetim.js'+(v?'?v='+encodeURIComponent(v):''),s.src).href;document.head.appendChild(l);return true;}
if(ekle())return;var bitti=false,mo=null;function dene(){if(bitti)return;if(ekle()||document.readyState!=='loading'){bitti=true;if(mo)mo.disconnect();}}
if(window.MutationObserver){mo=new MutationObserver(dene);mo.observe(document.documentElement,{childList:true,subtree:true});}
document.addEventListener('readystatechange',dene);})();
