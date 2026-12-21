/* aivideo-sekme.js?v=f1 — E1r AI Video sayfası alt sekme şeridi (nav.av-serit: AI Video | Viral Pro), yalnız /ai-video (TR + EN).
   §10: AI Video ve Editör ayrı ürünlerdir; Editör'ün sekme şeridi yoktur, Projeler sekmesi yoktur.
   Şerit bağlantılardan oluşur (role="tablist" yok); etkin sekme aria-current="page" taşır. Her sekmede ad + bir satırlık açıklama.
   Bu dosya yalnız şeridin davranışını yönetir:
   - görünürlük: şeridin kendisi data-viralpro taşır; Pro hakkı yoksa hak-cip vpLink şeridi tümüyle gizler (tek sekmelik şerit yok).
     Sekme geçişi ve Pro yüklemesi aivideo-vp-kapi.js'tedir;
   - klavye: Tab doğal sırayla gezer; ← → Home End sekmeler arasında odak taşır;
   - dar ekran: liste yatay kayar, taşma yönü kit deseniyle data-tasma="sag|sol|iki" (maske kit/bilesenler.css), etkin sekme görünür alana kayar.
   Satır içi stil ve HTML dizesi yok; yalnız öznitelik. window.SmcAvSekme.yenile(): vp-kapi sekme değiştirince çağırır. */
(function (w, d) {
  'use strict';
  var nav = d.querySelector('nav.av-serit');
  if (!nav) return;
  var liste = nav.querySelector('.ck-sekmeler__liste') || nav;
  function gorunen() { return [].filter.call(nav.querySelectorAll('a[data-av-sekme]'), function (a) { return !a.hidden; }); }
  function tasma() {
    var sol = liste.scrollLeft > 1, sag = liste.scrollLeft + liste.clientWidth < liste.scrollWidth - 1;
    if (sol && sag) nav.setAttribute('data-tasma', 'iki');
    else if (sol) nav.setAttribute('data-tasma', 'sol');
    else if (sag) nav.setAttribute('data-tasma', 'sag');
    else nav.removeAttribute('data-tasma');
  }
  function etkineKay() {
    var a = nav.querySelector('[aria-current="page"]');
    if (!a || a.hidden || liste.scrollWidth <= liste.clientWidth) { tasma(); return; }
    var bas = a.offsetLeft - liste.offsetLeft, son = bas + a.offsetWidth;
    if (bas < liste.scrollLeft) liste.scrollLeft = bas;
    else if (son > liste.scrollLeft + liste.clientWidth) liste.scrollLeft = son - liste.clientWidth;
    tasma();
  }
  nav.addEventListener('keydown', function (e) {
    var k = e.key, s = gorunen(), i = s.indexOf(d.activeElement), h = -1;
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (k === 'ArrowRight') h = (i + 1) % s.length;
    else if (k === 'ArrowLeft') h = (i - 1 + s.length) % s.length;
    else if (k === 'Home') h = 0;
    else if (k === 'End') h = s.length - 1;
    if (h < 0) return;
    e.preventDefault();
    s[h].focus();
  });
  liste.addEventListener('scroll', tasma, { passive: true });
  w.addEventListener('resize', tasma);
  d.addEventListener('smc:viralpro', function () { w.setTimeout(etkineKay, 0); });   // şerit görünür olunca ölçü değişir
  w.SmcAvSekme = Object.freeze({ yenile: etkineKay });
  etkineKay();
})(window, document);
