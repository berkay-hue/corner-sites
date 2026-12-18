// Kötü sahne (k5, E4): reset. Önceki kayıt (tam kare kırmızı) silinir; reset sonrası kırpma ve dengesiz restore yine
// kabuk katının altına inmez. Beklenen: statik geçer, 0. satırda kırmızı yok, kırpılmış bölgede kırmızı var.
sahne(function (c, t, y) {
  c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h);
  c.save(); c.translate(5, 5);
  c.reset();
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  c.restore(); c.restore();
  c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h);
});
