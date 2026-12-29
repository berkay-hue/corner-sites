(function(){var r=document.documentElement;r.classList.add('js');
/* LCP: çerez bandı body sonunda statik HTML ([data-ckb-statik], CSS ile gizli). Tercih (smc-cerez) yoksa html.ckb-ilk → boot.css bandı ilk karede çizer; panel.js bandı devralır, kapatınca sınıfı kaldırır */
try{var ck=localStorage.getItem('smc-cerez');if(ck!=='all'&&ck!=='ess')r.classList.add('ckb-ilk')}catch(e){r.classList.add('ckb-ilk')}
/* tema (ck_tema) ve daraltılmış ray (smc-ray → html[data-menu="dar"]) kaydı kit tema-boot.js'te, ilk boyamadan önce */
/* ?tema=koyu|acik (ya da #tema=…) kaydetmeden uygulanır; dark/light da geçer */
var m=/[?&#]tema=(koyu|acik|dark|light)(?![\w-])/.exec(location.search+location.hash);if(m&&window.ckTema)ckTema.uygula(m[1]==='koyu'||m[1]==='dark'?'koyu':'acik');
/* A11-2: ortak panel davranışı (logo, hamburger, Corner Group bandı) — tek kez */
/* Faz 9: panel.js artık <body>'nin ilk çocuğu (ayrıştırıcıyı bekleten, bant ilk karede); burada yalnız DOMContentLoaded yedeği: sayfa yüklemediyse ekle */
var ek=function(){if(!window.__smcPanel&&!document.querySelector('script[src^="/assets/panel.js"]')){var s=document.createElement('script');s.src='/assets/panel.js?v=f28';(document.head||r).appendChild(s)}}; /* lint-izin: yalnız yerel panel betiği, sayfa kendisi yüklemediyse */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ek);else ek();})();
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
/* Faz 9 CLS: örnek mod bandı (body > p.bant) smc-hesap.js ornekKur ile aynı koşulda ayrıştırma biter bitmez açılır; defer betikler beklenince ilk boyamadan sonra açılıp kabuğu aşağı itiyordu. Canlıda (api-base dolu, yerel değil) etkisiz */
(function(){var d=document,m=d.querySelector('meta[name="api-base"]'),api=((m&&m.getAttribute('content'))||'').trim().replace(/\/+$/,''),h=location.hostname;
if(api&&!((/^(localhost|127\.0\.0\.1|\[::1\])$/.test(h)||/\.pages\.dev$/.test(h))&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1))))return;
function ac(){var b=d.querySelector('body>p.bant:not([id])');if(b)b.hidden=false}
if(d.readyState==='loading')d.addEventListener('readystatechange',function f(){d.removeEventListener('readystatechange',f);ac()});else ac();})();
/* kabukek1 CLS: oturum varken son bilinen kabuk durumu ilk boyamadan önce uygulanır (localStorage smc-kabuk-ipucu; ust-hesap.js yazar,
   oturum anahtarının izine bağlı: başka oturumda ya da misafirde hiçbir şey yapılmaz; kişisel veri yok). r: rayda açık bağlantılar
   (av AI Video, ku Kütüphane, ed Editör; hak-cip.js /gen/quota yanıtını yazınca gizli kalması gerekene döner). d / n: bu sayfa + genişlikte
   doğrulama uyarısının / Üret'in altındaki notun yüksekliği → html[data-on-dogrula(-not)] + --on-dogrula(-not); studyo.css yeri ayırır,
   uyarı ya da not gelince ayrılan yer kalkar. ek3: a = Ayarlar doğrulama kutusu (#a-dogrula) → html[data-on-a-dogrula] + --on-a-dogrula
   (smc-hesap.css; hesap-ayar.js kutuyu çizince ust-hesap.js smcAyarYer yazar). Kayıt çıkışta silinir (YEREL_TAM) */
(function(){var d=document,r=d.documentElement,y=null,t=null;
function iz(x){var h=0;for(var i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return (h>>>0).toString(36)}
try{['sessionStorage','localStorage'].some(function(k){var v=window[k].getItem('smc-oturum');if(v&&/^[A-Za-z0-9_-]{43}$/.test(v)){t=v;return true}return false});
  if(!t)return;y=JSON.parse(localStorage.getItem('smc-kabuk-ipucu')||'null');if(!y||typeof y!=='object'||y.f!==iz(t))return}catch(e){return}
var K=location.pathname+'|'+window.innerWidth;
[['d','on-dogrula'],['n','on-dogrula-not'],['a','on-a-dogrula']].forEach(function(o){var m=y[o[0]],h=m&&typeof m==='object'?m[K]:0;if(typeof h==='number'&&h>0&&h<480){r.setAttribute('data-'+o[1],'');r.style.setProperty('--'+o[1],h+'px')}});
var A={av:'data-aivideo',ku:'data-kutuphane',ed:'data-editor'},sec=String(y.r||'').split(' ').filter(function(k){return A.hasOwnProperty(k)}).map(function(k){return '.st-rail a.st-link['+A[k]+'][hidden]'}).join(',');
if(!sec||typeof MutationObserver!=='function')return;
/* ray ayrıştırılırken (her parça eklenince, boyamadan önce) açılır; ray bitince (ardından kardeş gelince) ya da DOMContentLoaded'da bırakılır */
function ac(){var n=d.getElementById('st-rail');if(!n)return false;[].forEach.call(n.querySelectorAll(sec),function(a){a.hidden=false});return !!n.nextElementSibling}
var mo=new MutationObserver(function(){if(ac())mo.disconnect()});mo.observe(r,{childList:true,subtree:true});
d.addEventListener('DOMContentLoaded',function(){ac();mo.disconnect()});})();
