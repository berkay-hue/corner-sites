/*
 * Corner Panel Kiti — Sales Corner uyum köprüsü (sürüm 1.3.0)
 * boot.js'teki tema + menü bloklarının yerine geçer; app.js HİÇ değişmeden çalışır.
 * Sıra (<head>, eşzamanlı, CSS'ten önce):
 *   <script src="/kit/js/tema-boot.js" data-anahtar="sc_tema" data-menu-anahtar="sc_menu"></script>
 *   <script src="/kit/alias/uyum-sales.js"></script>
 *   <script src="/app/boot.js?v=…"></script>   (yalnız yükleme yedeği bloğu kalır)
 *
 * Sağlanan eski API (app.js bunları kullanıyor):
 *   window.__scTema { al, kaydet, uygula, koyuMu, logoMedia }   + window "sc-tema" olayı (detail: seçim)
 *   window.__scMenu { darMi, kaydet }                            + window "sc-menu" olayı (detail: dar mı)
 * Koyu logo: <source data-logo-koyu> media'sı seçime eşitlenir (Koyu "all", Açık "not all", Sistem sorgu).
 */
(function () {
  'use strict';
  var T = window.ckTema, M = window.ckMenu;
  if (!T || !M) return; // tema-boot.js yüklenmediyse eski boot.js davranışı korunur (bu dosya bir şey yapmaz)
  var d = document;

  function logoMedia(secim) {
    secim = secim || T.al();
    return secim === 'koyu' ? 'all' : secim === 'acik' ? 'not all' : '(prefers-color-scheme: dark)';
  }
  function logoEsitle(secim) {
    var s = d.querySelectorAll('source[data-logo-koyu]');
    for (var i = 0; i < s.length; i++) s[i].setAttribute('media', logoMedia(secim));
  }
  function yay(ad, detay) {
    try { window.dispatchEvent(new CustomEvent(ad, { detail: detay })); } catch (e) { /* eski tarayıcı */ }
  }

  // Kit olayı → eski olay + logo. (Sistem temasında OS değişimi ve başka sekme de buradan geçer.)
  d.addEventListener('ck-tema', function (e) {
    var secim = (e.detail && e.detail.secim) || T.al();
    logoEsitle(secim);
    yay('sc-tema', secim);
  });
  // Menü: tema-boot başka sekmedeki değişikliği uygular; eski arayüz olayı burada yayılır.
  window.addEventListener('storage', function (e) {
    // anahtar tema-boot'un data-menu-anahtar özniteliğinden gelir (sabit yazılmaz; Tur 1 #51)
    if (e.key === M.anahtar || e.key === null) yay('sc-menu', M.darMi());
  });

  window.__scTema = {
    al: function () { return T.al(); },
    kaydet: function (t) { T.kaydet(t); return T.al(); },
    uygula: function (t) { T.uygula(t); return T.al(); },
    koyuMu: function () { return T.koyuMu(); },
    logoMedia: function () { return logoMedia(); }
  };
  window.__scMenu = {
    darMi: function () { return M.darMi(); },
    kaydet: function (dar) { M.kaydet(!!dar); return !!dar; }
  };
})();
