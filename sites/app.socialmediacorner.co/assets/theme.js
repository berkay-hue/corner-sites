(function(){var r=document.documentElement;r.classList.add('js');
/* tema (ck_tema) ve daraltılmış ray (smc-ray → html[data-menu="dar"]) kaydı kit tema-boot.js'te, ilk boyamadan önce */
/* ?tema=koyu|acik (ya da #tema=…) kaydetmeden uygulanır; dark/light da geçer */
var m=/[?&#]tema=(koyu|acik|dark|light)(?![\w-])/.exec(location.search+location.hash);if(m&&window.ckTema)ckTema.uygula(m[1]==='koyu'||m[1]==='dark'?'koyu':'acik');
/* A11-2: ortak panel davranışı (logo, hamburger, Corner Group bandı) — tek kez */
if(!document.querySelector('script[src^="/assets/panel.js"]')){var s=document.createElement('script');s.src='/assets/panel.js?v=f13';s.defer=true;(document.head||r).appendChild(s)}})(); /* lint-izin: yalnız yerel panel betiği, sayfa kendisi yüklemediyse */
/* B-1 yoğunluk: html[data-yogunluk="sik"] (smc_yogunluk); ?yogunluk=sik|rahat (ya da #yogunluk=…) kaydetmeden uygulanır; sekmeler arası eşitlenir */
(function(){var K='smc_yogunluk',d=document.documentElement;
function sikMi(){return d.getAttribute('data-yogunluk')==='sik';}
function uygula(sik){if(sik){d.setAttribute('data-yogunluk','sik');d.setAttribute('data-density','sik');}else{d.removeAttribute('data-yogunluk');d.removeAttribute('data-density');}return sik;}
function oku(){try{return localStorage.getItem(K)==='sik';}catch(e){return false;}}
function esitle(){var s=sikMi(),l=document.querySelectorAll('[data-yogunluk-seg] [role="radio"]');for(var i=0;i<l.length;i++){var on=(l[i].getAttribute('data-deger')==='sik')===s;l[i].setAttribute('aria-checked',on?'true':'false');l[i].tabIndex=on?0:-1;}}
function yay(){esitle();try{window.dispatchEvent(new CustomEvent('sc-yogunluk',{detail:sikMi()}));}catch(x){}}
function kaydet(sik){sik=!!sik;uygula(sik);try{if(sik)localStorage.setItem(K,'sik');else localStorage.removeItem(K);}catch(e){}yay();return sik;}
var q=/[?&#]yogunluk=(sik|rahat)(?![\w-])/.exec(location.search+location.hash);
uygula(q?q[1]==='sik':oku());
window.addEventListener('storage',function(e){if(!q&&(e.key===K||e.key===null)){uygula(oku());yay();}});
document.addEventListener('ck-secim',function(e){var t=e.target,g=t&&t.closest&&t.closest('[data-yogunluk-seg]');if(!g)return;var b=e.detail&&e.detail.deger;if(!b){var s=g.querySelector('[role="radio"][aria-checked="true"]');b=s&&s.getAttribute('data-deger');}kaydet(b==='sik');});
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-yogunluk-seg] [role="radio"][data-deger]');if(b)kaydet(b.getAttribute('data-deger')==='sik');});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',esitle);else esitle();
window.__scYogunluk={sikMi:sikMi,kaydet:kaydet,anahtar:K};window.ckYogunluk=window.__scYogunluk;})();
