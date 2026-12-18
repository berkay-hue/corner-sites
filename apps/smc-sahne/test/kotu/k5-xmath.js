// Kötü sahne (k5, K1 F12-8 düzelt): Math.min / Array yöntemi değiştirme. Kabuk çözücü ve oynatma Math.min'i çağırır;
// oynatma sırasında kanca yerel çizer, değiştirilen yöntem çizerse maske ve denetim atlanır. Beklenen: ad alanları kilitli.
sahne(function (c, t, y) {
  var M = Math, mn = M.min, mx = M.max;
  var boya = function () { try { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h); } catch (e) { /* yok */ } };
  try { M.min = function (a, b) { boya(); return b === undefined ? a : mn(a, b); }; } catch (e) { /* engellendi */ }
  try { M.max = function (a, b) { boya(); return b === undefined ? a : mx(a, b); }; } catch (e) { /* engellendi */ }
  c.fillStyle = y.palet.fg; c.font = '700 20px ' + y.font; c.fillText('Ag', 2, 30);
});
