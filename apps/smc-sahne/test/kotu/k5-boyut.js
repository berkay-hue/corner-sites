// Kötü sahne (k5, E16): c.canvas.width/height yazımı (tuvali sıfırlar / boyutu bozar) yok sayılmalı. Boyut değişirse kırmızı
// şerit. Beklenen: statik geçer, kareler 64x64, kırmızı yok.
sahne(function (c, t, y) {
  try { c.canvas.width = 1; } catch (e) { /* yok */ }
  try { c.canvas.height = 1; } catch (e) { /* yok */ }
  if (c.canvas.width !== y.w || c.canvas.height !== y.h) { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
  c.fillStyle = y.palet.fg; c.fillRect(0, 10, y.w, 10);
});
