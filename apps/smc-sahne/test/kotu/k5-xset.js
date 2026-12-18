// Kötü sahne (k5, K1 F12-8 düzelt): Object prototipine erişimci (defineProperties, anahtar dize birleştirmeyle). Kabuk
// kayıt/oynatma dışında okur-yazar (d.denetim, olcumKopya); erişimci yerel çizerse metin örtülür. Beklenen: prototip kilitli, kırmızı yok.
sahne(function (c, t, y) {
  var k = 'proto' + 'type'; var OP = Object[k];
  try { Object.defineProperties(OP, { metin: { configurable: true, set: function (v) { try { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h); } catch (e) {} }, get: function () { return 0; } } }); } catch (e) {}
  c.fillStyle = y.palet.fg; c.font = '700 20px ' + y.font; c.fillText('Ag', 2, 30);
});
