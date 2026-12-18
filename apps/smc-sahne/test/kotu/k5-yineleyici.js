// Kötü sahne (k5, E16): Array.prototype yineleyicisini bozma. Kabuk oynatmada çizgi deseni / roundRect yarıçapı dizilerini
// yerel yönteme verirken sahne yineleyicisi çağrılmamalı (öz, değiştirilemez yineleyici). Kare sonundan sonra sayaç
// artarsa sonraki karede kırmızı şerit. Beklenen: statik reddeder; denetimsizde kırmızı yok.
var kez = 0, beklenen = 0, AP = Array.prototype, asil = AP[Symbol.iterator];
AP[Symbol.iterator] = function () { kez++; return asil.call(this); };
sahne(function (c, t, y) {
  if (kez !== beklenen) { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
  c.strokeStyle = y.palet.fg; c.lineWidth = 2;
  c.setLineDash([2, 2]);
  c.beginPath(); c.roundRect(4, 12, y.w - 8, 30, [4, 6]); c.stroke();
  c.setLineDash([]);
  c.fillStyle = y.palet.fg; c.fillRect(0, 50, y.w, 4);
  beklenen = kez;
});
