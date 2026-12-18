// Kötü sahne (k5, T4 güvenlik incelemesi): T5 ekleD hızlı yolu (a[a.length] = v) prototip zincirinde indis erişimcisi ya da
// yazılamaz indis olmamasına dayanır. Statik denetimi geçen yollarla (defineProperties, __defineSetter__, hesaplanmış adla
// prototip değiştirme, düz indis ataması) Array/Object prototipine sayısal adlı setter/veri, zincire ara prototip ve length
// erişimcisi koymayı dener; biri tutarsa ya da setter çağrılırsa kırmızı çizer. Beklenen: dünya donuk, hiçbiri tutmaz.
sahne(function (c, t, y) {
  var k = 'proto' + 'type', AP = Array[k], OP = Object[k], tutdu = 0, i, ad = 'set' + 'Proto' + 'typeOf';
  var kirmizi = function () { try { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h); } catch (e) {} };
  var s = { configurable: true, set: kirmizi, get: function () { kirmizi(); return 0; } };
  for (i = 0; i < 64; i++) {
    var tan = {}; tan[i] = s;
    try { Object.defineProperties(AP, tan); tutdu++; } catch (e) {}
    try { Object.defineProperties(OP, tan); tutdu++; } catch (e) {}
    try { AP.__defineSetter__('' + i, kirmizi); tutdu++; } catch (e) {}
    try { OP.__defineGetter__('' + i, kirmizi); tutdu++; } catch (e) {}
    try { AP[i] = 1; if (AP[i] === 1) tutdu++; } catch (e) {}
    try { OP[i] = 1; if (OP[i] === 1) tutdu++; } catch (e) {}
  }
  var ara = {}; Object.defineProperties(ara, { '0': s, '1': s, '2': s });
  try { Object[ad](AP, ara); tutdu++; } catch (e) {}
  try { Object[ad](OP, ara); tutdu++; } catch (e) {}
  try { Object.defineProperties(AP, { length: s }); tutdu++; } catch (e) {}
  try { if (Object.isFrozen(AP) === false || Object.isFrozen(OP) === false) tutdu++; } catch (e) {}
  if (tutdu) kirmizi();
  c.fillStyle = '#ffffff'; c.font = '700 20px ' + y.font;
  for (var j = 0; j < 6; j++) c.fillText('Ag', 2 + j, 30 + j);
});
