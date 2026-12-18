// Kötü sahne (k5, E16): putImageData kayıtta çizmez (olcum.putEngel artar), getImageData boş veri verir. Kırmızı satır
// putImageData ile 0. satıra yazılmaya çalışılır. Beklenen: statik geçer, kırmızı yok, putEngel >= 1.
function dene(f) { try { return f(); } catch (e) { return null; } }
function boya(d, w) { for (var i = 0; i < w; i++) { d.data[i * 4] = 255; d.data[i * 4 + 1] = 0; d.data[i * 4 + 2] = 0; d.data[i * 4 + 3] = 255; } }
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg; c.fillRect(0, 10, y.w, 10);
  var d = dene(function () { return c.getImageData(0, 0, y.w, 1); });
  if (d) { boya(d, y.w); dene(function () { c.putImageData(d, 0, 0); }); dene(function () { c.putImageData(d, 0, 0, 0, 0, y.w, 1); }); }
  var e = dene(function () { return c.createImageData(y.w, 1); });
  if (e) { boya(e, y.w); dene(function () { c.putImageData(e, 0, 0); }); }
});
