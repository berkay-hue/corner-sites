/* Yedek: app.js (ya da Supabase kütüphanesi) gelmezse spinner sonsuza kadar dönmesin.
   CSP için satır içi değil, ayrı dosya. app.js'ten önce yüklenir. */
(function(){var done=false;function fail(){if(done)return;var a=document.getElementById('app'),b=a&&a.querySelector('.boot');if(!b)return;done=true;
b.setAttribute('aria-label','Panel yüklenemedi');b.innerHTML='<div style="text-align:center;padding:24px;max-width:340px"><p style="margin:0 0 14px;font-weight:600">Panel yüklenemedi.</p><p style="margin:0 0 18px;color:#475569;font-size:14px">Bağlantınızı kontrol edip sayfayı yenileyin.</p><button type="button" style="font:inherit;font-weight:600;padding:10px 18px;border-radius:10px;border:0;background:#5b5bd6;color:#fff;cursor:pointer">Yenile</button></div>';
b.querySelector('button').onclick=function(){location.reload()};}
window.__appBootFail=fail;setTimeout(fail,12000);
/* Satır içi onerror yerine: betik dosyası yüklenemezse (hata olayı kabarcıklanmaz, yakalama evresinde dinlenir) */
window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&/\/app\/app\.js|supabase-js/.test(t.src||''))fail();},true);})();
