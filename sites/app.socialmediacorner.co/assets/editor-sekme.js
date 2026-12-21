/* editor-sekme.js?v=f1 — E2 Editör sekme şeridi (nav.ed-sekme: Projeler / AI Video / Viral Pro), /editor + /ai-video (TR + EN).
   Şerit bağlantılardan oluşur (role="tablist" yok); etkin sekme aria-current="page" taşır. Bu dosya yalnız şeridin kendisini yönetir:
   - görünürlük: Projeler, editor kapalı ama aivideo açıkken gizlenir (menüdeki Editör öğesi o durumda /ai-video'ya gider, hak-cip edLink);
     /editor'daki AI Video sekmesi aivideo açıkken görünür; Viral Pro'yu hak-cip vpLink açar, Viral Pro'yu bu dosya KURMAZ (vp-kapi);
     görünen sekme ikiden azsa şerit tümüyle gizlenir (tek sekmelik şerit yok);
   - klavye: Tab doğal sırayla gezer; ← → Home End görünen sekmeler arasında odak taşır;
   - dar ekran: liste yatay kayar, taşma yönü kit deseniyle data-tasma="sag|sol|iki" (maske kit/bilesenler.css), etkin sekme görünür alana kayar.
   Durum kaynakları: sessionStorage smc-editor ('1' açık, 'k' kilitli) + smc-aivideo ('1'); olaylar smc:editor, smc:aivideo, smc:viralpro.
   Satır içi stil ve HTML dizesi yok; yalnız hidden ve öznitelik. window.SmcEdSekme.yenile(): vp-kapi sekme değiştirince çağırır. */
(function (w, d) {
  'use strict';
  var nav = d.querySelector('nav.ed-sekme');
  if (!nav) return;
  var liste = nav.querySelector('.ck-sekmeler__liste') || nav;
  function bag(ad) { return nav.querySelector('[data-ed-sekme="' + ad + '"]'); }
  function oku(k) { try { return w.sessionStorage.getItem(k); } catch (e) { return null; } }
  function etkin(a) { return !!a && a.getAttribute('aria-current') === 'page'; }
  function gorunen() { return [].filter.call(nav.querySelectorAll('a[data-ed-sekme]'), function (a) { return !a.hidden; }); }
  var edDurum = oku('smc-editor'), avAcik = oku('smc-aivideo') === '1';
  function uygula() {
    var p = bag('projeler'), a = bag('ai-video');
    /* editor ne açık ne kilitli, aivideo açık: Projeler'in gideceği yer yok (menü de /ai-video'ya gider) */
    if (p && !etkin(p)) p.hidden = edDurum !== '1' && edDurum !== 'k' && avAcik;
    if (a && !etkin(a)) a.hidden = !avAcik;
    nav.hidden = gorunen().length < 2;
    tasma();
  }
  function tasma() {
    var sol = liste.scrollLeft > 1, sag = liste.scrollLeft + liste.clientWidth < liste.scrollWidth - 1;
    if (sol && sag) nav.setAttribute('data-tasma', 'iki');
    else if (sol) nav.setAttribute('data-tasma', 'sol');
    else if (sag) nav.setAttribute('data-tasma', 'sag');
    else nav.removeAttribute('data-tasma');
  }
  function etkineKay() {
    var a = nav.querySelector('[aria-current="page"]');
    if (!a || a.hidden || liste.scrollWidth <= liste.clientWidth) return;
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
  d.addEventListener('smc:editor', function (e) {
    var x = e && e.detail;
    if (!x || x.acik === null || x.acik === undefined) return;
    edDurum = x.acik ? '1' : (x.kilit ? 'k' : null);
    avAcik = oku('smc-aivideo') === '1';   // av() ed()'den önce çalışır: smc-aivideo güncel
    uygula();
  });
  d.addEventListener('smc:aivideo', function (e) {
    var x = e && e.detail;
    if (!x || x.acik === null || x.acik === undefined) return;
    avAcik = x.acik === true;
    uygula();
  });
  d.addEventListener('smc:viralpro', uygula);
  w.SmcEdSekme = Object.freeze({ yenile: function () { uygula(); etkineKay(); } });
  uygula();
  etkineKay();
})(window, document);
