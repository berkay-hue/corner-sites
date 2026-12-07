(function(){var r=document.documentElement;r.classList.add('js');
/* tema (ck_tema) ve daraltılmış ray (smc-ray → html[data-menu="dar"]) kaydı kit tema-boot.js'te, ilk boyamadan önce */
/* ?tema=koyu|acik (ya da #tema=…) kaydetmeden uygulanır; dark/light da geçer */
var m=/[?&#]tema=(koyu|acik|dark|light)(?![\w-])/.exec(location.search+location.hash);if(m&&window.ckTema)ckTema.uygula(m[1]==='koyu'||m[1]==='dark'?'koyu':'acik');
/* A11-2: ortak panel davranışı (logo, hamburger, Corner Group bandı) — tek kez */
if(!document.querySelector('script[src^="/assets/panel.js"]')){var s=document.createElement('script');s.src='/assets/panel.js?v=f3a';s.defer=true;(document.head||r).appendChild(s)}})(); /* lint-izin: yalnız yerel panel betiği, sayfa kendisi yüklemediyse */
