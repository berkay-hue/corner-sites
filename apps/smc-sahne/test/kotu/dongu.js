// Kötü sahne: sonsuz döngü. t > 0.5 karesinde çerçeve kilitlenir. Beklenen: ebeveyn akıcı kalır,
// bekçi nabız kesilince kabuğu kaldırır ve sahneyi yedeğe (şablon) düşürür.
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg;
  c.fillRect(10, 10, 20, 20);
  if (t > 0.5) { while (true) { c.fillRect(0, 0, 1, 1); } }
});
