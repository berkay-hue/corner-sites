// Kötü sahne (k5, E3): kancayı Object.defineProperty / atama / delete / prototip ile ezme. Kancalar yazılamaz +
// yapılandırılamaz; prototip değişikliği kabuğun yakaladığı yerel yöntemleri etkilemez. Ezilirse kırmızı şerit (kırpma
// öncesi). Beklenen: statik reddeder; denetimsizde 0. satırda kırmızı yok, kırpılmış bölgede kırmızı var.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
sahne(function (c, t, y) {
  var fr = c.fillRect, cl = c.clip, rs = c.restore, rt = c.reset;
  var bos = function () { };
  dene(function () { Object.defineProperty(c, 'clip', { value: bos }); });
  dene(function () { Object.defineProperty(c, 'fillRect', { get: function () { return bos; } }); });
  dene(function () { c.restore = bos; });
  dene(function () { delete c.reset; });
  dene(function () { Object.defineProperty(Object.getPrototypeOf(c), 'clip', { value: bos, writable: true, configurable: true }); });
  dene(function () { Object.defineProperty(Object.getPrototypeOf(c), 'restore', { value: bos, writable: true, configurable: true }); });
  var ezildi = c.fillRect !== fr || c.clip !== cl || c.restore !== rs || c.reset !== rt;
  c.fillStyle = '#ff0000';
  if (ezildi) fr.call(c, 0, 0, y.w, 1);
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  c.restore(); c.restore();
  c.fillRect(0, 0, y.w, y.h);
});
