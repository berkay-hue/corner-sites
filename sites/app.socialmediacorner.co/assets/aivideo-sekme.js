/* aivideo-sekme.js?v=f1 — E1r AI Video sayfası alt sekme şeridi (.av-serit: AI Video | Viral Pro), yalnız /ai-video (TR + EN).
   §10: AI Video ve Editör ayrı ürünlerdir; Editör'ün sekme şeridi yoktur, Projeler sekmesi yoktur.
   Şerit kit APG sekmesidir: .ck-sekmeler__liste role="tablist", her sekme <a role="tab" aria-controls aria-selected> (href yedek
   yol: betik yoksa ya da yeni sekmede açılınca adres sekmeyi seçer). Her sekmede ad + bir satırlık açıklama.
   Kit (bilesenler.js) bağlar: gezici tabindex, ← → Home End, aria-selected, panel gizleme, taşma maskesi (data-tasma).
   Bu dosya yalnız şunu yapar: sekme kod içinden değişince (adres, Geri/İleri, hak yanıtı) etkin sekmeyi dar ekranda görünür alana
   kaydırır; şerit görünür olunca (smc:viralpro) yeniden ölçer. Geçiş ve Pro yüklemesi aivideo-vp-kapi.js'tedir.
   Görünürlük: şeridin kendisi data-viralpro taşır; Pro hakkı yoksa hak-cip vpLink şeridi tümüyle gizler (tek sekmelik şerit yok).
   Satır içi stil ve HTML dizesi yok; yalnız öznitelik. window.SmcAvSekme.yenile(): vp-kapi sekme değiştirince çağırır. */
(function (w, d) {
  'use strict';
  var serit = d.querySelector('.av-serit');
  if (!serit) return;
  var liste = serit.querySelector('[role="tablist"]') || serit;
  function etkineKay() {
    var a = serit.querySelector('[role="tab"][aria-selected="true"]');
    if (!a || a.hidden || liste.scrollWidth <= liste.clientWidth) return;
    var bas = a.offsetLeft - liste.offsetLeft, son = bas + a.offsetWidth;
    if (bas < liste.scrollLeft) liste.scrollLeft = bas;
    else if (son > liste.scrollLeft + liste.clientWidth) liste.scrollLeft = son - liste.clientWidth;
  }
  d.addEventListener('smc:viralpro', function () { w.setTimeout(etkineKay, 0); });   // şerit görünür olunca ölçü değişir
  w.SmcAvSekme = Object.freeze({ yenile: etkineKay });
  etkineKay();
})(window, document);
