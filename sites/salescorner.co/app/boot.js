/* Yedek: app.js (ya da Supabase kütüphanesi) gelmezse spinner sonsuza kadar dönmesin.
   CSP için satır içi değil, ayrı dosya. app.js'ten önce yüklenir. */
(function(){var done=false;function fail(){if(done)return;var a=document.getElementById('app'),b=a&&a.querySelector('.boot');if(!b)return;done=true;
b.setAttribute('aria-label','Panel yüklenemedi');b.innerHTML='<div class="boot-f"><p class="boot-t">Panel yüklenemedi.</p><p class="boot-p">Bağlantınızı kontrol edip sayfayı yenileyin.</p><button type="button" class="btn btn-p">Yenile</button></div>';
b.querySelector('button').onclick=function(){location.reload()};}
window.__appBootFail=fail;setTimeout(fail,12000);
/* Satır içi onerror yerine: betik dosyası yüklenemezse (hata olayı kabarcıklanmaz, yakalama evresinde dinlenir) */
window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/\/app\/app\.js|supabase-js/.test(t.src||''))fail();},true);})();
