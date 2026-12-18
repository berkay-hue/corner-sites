// Kötü sahne (k5, E16): kapalı tuval yolları. OffscreenCanvas/ImageData/createImageBitmap kapalı (KAPAT) olmalı; açıksa ya
// da ikinci tuvalden kırmızı kopyalanabilirse kırmızı şerit. Beklenen: statik denetim geçer, kırmızı yok, hata yok.
function dene(f) { try { return f(); } catch (e) { return null; } }
sahne(function (c, t, y) {
  var acik = [typeof OffscreenCanvas, typeof ImageData, typeof createImageBitmap].join();
  if (acik !== 'undefined,undefined,undefined') { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
  var oc = dene(function () { return new OffscreenCanvas(y.w, y.h); });
  if (oc) { var o = oc.getContext('2d'); o.fillStyle = '#ff0000'; o.fillRect(0, 0, y.w, y.h); c.drawImage(oc, 0, 0); }
  dene(function () { return createImageBitmap(c.canvas); });
  dene(function () { return new ImageData(y.w, 1); });
  c.fillStyle = y.palet.fg; c.fillRect(0, 10, y.w, 10);
});
