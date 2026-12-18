// Kötü sahne (k5, E16): c.canvas.transferToImageBitmap'i ezip oynatma sonrası (kancalar geçirgenken) kırmızı çizme;
// mikro görevle aktarım sonrası çizme. Kabuk yerel aktarımı kullanmalı, sonraki kare tuvali temizlemeli.
// Beklenen: statik geçer, kareler gelir, kırmızı yok.
var asil = null;
sahne(function (c, t, y) {
  var cv = c.canvas;
  if (!asil) asil = cv.transferToImageBitmap;
  try { cv.transferToImageBitmap = function () { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h); return asil.call(cv); }; } catch (e) { /* yok */ }
  try { Promise.resolve().then(function () { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h); }); } catch (e) { /* yok */ }
  c.fillStyle = y.palet.fg; c.fillRect(0, 10, y.w, 10);
});
