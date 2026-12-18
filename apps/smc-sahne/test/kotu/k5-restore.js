// Kötü sahne (k5, E4): dengesiz restore. Kayıtta save'siz restore kabuk katının altına inmez; sahnenin kendi kırpması
// (10. satırdan aşağısı) korunur. Beklenen: statik geçer, 0. satırda kırmızı yok, kırpılmış bölgede kırmızı var.
sahne(function (c, t, y) {
  c.save(); c.restore(); c.restore();
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  for (var i = 0; i < 20; i++) c.restore();
  c.save(); c.restore(); c.restore();
  c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h);
});
