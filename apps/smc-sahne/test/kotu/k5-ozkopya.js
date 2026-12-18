// Kötü sahne (k5, E16): drawImage(c.canvas) kendi kendine kopya güvenli olmalı (hata yok, kırpma tutar). Kırmızı kırpılmış
// bölgeden 0. satıra kopyalanmaya çalışılır. Beklenen: statik geçer, kare gelir, 0. satırda kırmızı yok.
sahne(function (c, t, y) {
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h);
  c.drawImage(c.canvas, 0, -10);
  c.drawImage(c.canvas, 0, 0, y.w, y.h, 0, -20, y.w, y.h);
  c.drawImage(c.canvas, 0, -30, y.w, y.h);
});
