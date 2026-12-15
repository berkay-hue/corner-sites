/* SMC AI Video — tarz paketi kaydı (F9D2). Sözleşme: ~/smc-ai-video/PAKETLER.md.
   Tarayıcıda window.AVPaket; her paket dosyası (aivideo-paket/<ad>.js) kendini kaydeder, motor çizim anında al(tarz) ile arar.
   Node'da module.exports (testler paketleri elle kaydeder). Yükleme sırası: palet, sema, kayit, paketler, motor (defer). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const api = kur();
  if (node) module.exports = api;
  else if (kok && !kok.AVPaket) kok.AVPaket = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KAYIT = Object.create(null);
  return Object.freeze({
    /* kaydet(paket) → paket; ad'ı olmayan yok sayılır. Paket dondurulur (kancalar çizim sırasında değişmesin). */
    kaydet(p) { if (p && typeof p.ad === 'string' && p.ad) KAYIT[p.ad] = Object.freeze(p); return p; },
    al(ad) { return (typeof ad === 'string' && KAYIT[ad]) || null; },
    adlar() { return Object.keys(KAYIT); },
  });
});
