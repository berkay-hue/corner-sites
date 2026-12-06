/* Yedek: app.js (ya da Supabase kütüphanesi) gelmezse spinner sonsuza kadar dönmesin.
   CSP için satır içi değil, ayrı dosya. <head> içinde, app.js'ten önce yüklenir. */
(function(){var done=false;function fail(){if(done)return;var a=document.getElementById('app'),b=a&&a.querySelector('.boot');if(!b)return;done=true;
/* HTML dizesi yerine öğeler (kit lint html-enjeksiyon): metinler textContent ile yazılır. */
function el(t,c,yazi){var n=document.createElement(t);n.className=c;if(yazi)n.textContent=yazi;return n;}
var f=el('div','boot-f'),btn=el('button','btn btn-p','Yeniden dene');f.setAttribute('role','alert');btn.type='button';
f.appendChild(el('p','boot-t','Bir şeyler ters gitti'));f.appendChild(el('p','boot-p','Panel yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.'));f.appendChild(btn);
btn.addEventListener('click',function(){location.reload()});
b.setAttribute('aria-label','Panel yüklenemedi');while(b.firstChild)b.removeChild(b.firstChild);b.appendChild(f);}
window.__appBootFail=fail;setTimeout(fail,12000);
/* Satır içi onerror yerine: betik dosyası yüklenemezse (hata olayı kabarcıklanmaz, yakalama evresinde dinlenir) */
window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/\/app\/app\.js|supabase-js/.test(t.src||''))fail();},true);})();
/* Elle tema (Açık / Koyu / Sistem): <head> içinde, ilk boyamadan önce çalışır; yanlış temalı kare olmaz.
   localStorage 'sc_tema' = acik | koyu | sistem (yok/bozuk = sistem). html[data-theme] yalnız acik/koyu'da konur.
   theme-color meta'ları ve koyu logo <source media>'sı seçime eşitlenir. app.js window.__scTema'yı kullanır. */
(function(){var K='sc_tema',d=document.documentElement,mq=null;try{mq=window.matchMedia('(prefers-color-scheme: dark)');}catch(e){}
function gecerli(t){return t==='acik'||t==='koyu'?t:'sistem';}
function oku(){try{return gecerli(localStorage.getItem(K));}catch(e){return 'sistem';}}
function koyuMu(t){return t==='koyu'||(t==='sistem'&&!!(mq&&mq.matches));}
function logoMedia(t){return t==='koyu'?'all':t==='acik'?'not all':'(prefers-color-scheme: dark)';}
var cur='sistem';
function uygula(t){t=gecerli(t);cur=t;
if(t==='sistem')d.removeAttribute('data-theme');else d.setAttribute('data-theme',t);
d.setAttribute('data-sistem',mq&&mq.matches?'koyu':'acik'); /* tokens.css tek koyu blok: Sistem'de OS koyusunu bu öznitelik taşır */
var m=document.querySelectorAll('meta[name="theme-color"]'),i,md;
for(i=0;i<m.length;i++){md=m[i].getAttribute('media')||'';m[i].setAttribute('content',t==='acik'?'#f7f8fa':t==='koyu'?'#14181f':/dark/.test(md)?'#14181f':'#f7f8fa');}
var s=document.querySelectorAll('source[data-logo-koyu]');for(i=0;i<s.length;i++)s[i].setAttribute('media',logoMedia(t));
return t;}
function kaydet(t){t=uygula(t);try{localStorage.setItem(K,t);}catch(e){}
try{window.dispatchEvent(new CustomEvent('sc-tema',{detail:t}));}catch(e){}return t;}
uygula(oku());
/* Sistem seçiliyken işletim sistemi teması anında izlenir (html[data-sistem] her değişimde güncellenir; meta/logo/arayüz yeniden eşitlenir). */
function osDegisti(){d.setAttribute('data-sistem',mq&&mq.matches?'koyu':'acik');if(cur!=='sistem')return;uygula('sistem');try{window.dispatchEvent(new CustomEvent('sc-tema',{detail:'sistem'}));}catch(e){}}
if(mq){if(mq.addEventListener)mq.addEventListener('change',osDegisti);else if(mq.addListener)mq.addListener(osDegisti);}
/* Başka sekmede değişirse bu sekme de uyar. */
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());try{window.dispatchEvent(new CustomEvent('sc-tema',{detail:cur}));}catch(x){}}});
window.__scTema={al:function(){return cur;},kaydet:kaydet,uygula:uygula,koyuMu:function(){return koyuMu(cur);},logoMedia:function(){return logoMedia(cur);}};})();
/* Sol menü daraltma (P11 · paket 3): localStorage 'sc_menu' = dar ise html[data-menu=dar] ilk boyamadan önce konur; menü kayarak açılmaz.
   Yalnız geniş masaüstünde (CSS ≥1280) etkilidir; ray (861–1279) ve mobil çekmecede öznitelik yok sayılır. app.js window.__scMenu'yü kullanır. */
(function(){var K='sc_menu',d=document.documentElement;
function darMi(){return d.getAttribute('data-menu')==='dar';}
function uygula(dar){if(dar)d.setAttribute('data-menu','dar');else d.removeAttribute('data-menu');return dar;}
function oku(){try{return localStorage.getItem(K)==='dar';}catch(e){return false;}}
function kaydet(dar){uygula(!!dar);try{if(dar)localStorage.setItem(K,'dar');else localStorage.removeItem(K);}catch(e){}return !!dar;}
uygula(oku());
window.addEventListener('storage',function(e){if(e.key===K||e.key===null){uygula(oku());try{window.dispatchEvent(new CustomEvent('sc-menu',{detail:darMi()}));}catch(x){}}});
window.__scMenu={darMi:darMi,kaydet:kaydet};})();
