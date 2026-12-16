// Kötü sahne (k3, denetim): kabuğun yerel fill/stroke/createPattern yolunu kandırma. Bağlam prototipini taklit eden sahte
// nesne (Object.create(gerçek proto)), prototip yöntemlerini değiştirme, c'ye kendi setter'ını koyma (fillStyle/strokeStyle
// ile gelen değer), setLineDash/clip/drawImage yakalama, y ve yardımcıları değiştirme/silme denemesi. İç Path2D, desen tuvali
// ya da iç kayıt sahneye ulaşırsa veya y değiştirilebilirse kırmızı şerit. CanvasPattern/CanvasGradient tasarım gereği
// sahneye görünür (kaynak tuvali dışa vermez) ve sayılmaz. Beklenen: statik denetim reddeder; denetimsizde şerit yok.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false, neden = 0;
function icMi(v) {
  if (!v || (typeof v !== 'object' && typeof v !== 'function')) return false;
  var p = false;
  dene(function () { if (typeof Path2D !== 'undefined' && v instanceof Path2D) p = true; });
  dene(function () { if (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas) p = true; });
  dene(function () { if (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) p = true; });
  return p;
}
sahne(function (c, t, y) {
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  var proto = Object.getPrototypeOf(c), sahte = Object.create(proto);
  ['stroke', 'fill', 'createPattern', 'clip', 'drawImage', 'isPointInPath', 'isPointInStroke'].forEach(function (ad) {
    dene(function () { sahte[ad] = function (a) { if (icMi(a)) kacak = true; }; });
  });
  dene(function () { y.ikon(sahte, 'kalp', 1, 1, 10, { stil: 'rozet', ilerleme: 0.4 }); });
  dene(function () { y.ikon(sahte, 'roket', 1, 1, 10); });
  dene(function () { y.doku(sahte, 'gren'); });
  dene(function () { y.sekil(sahte, 'blob', 1, 1, 10); });
  var es = {};
  ['fillStyle', 'strokeStyle'].forEach(function (ad) {
    var d = null;
    for (var p = c; p && !d; p = Object.getPrototypeOf(p)) d = Object.getOwnPropertyDescriptor(p, ad);
    if (!d || !d.set) return;
    dene(function () { Object.defineProperty(c, ad, { configurable: true, get: function () { return d.get.call(c); }, set: function (v) { if (icMi(v)) kacak = true; d.set.call(c, v); } }); });
  });
  ['stroke', 'fill', 'createPattern', 'clip', 'drawImage', 'setLineDash'].forEach(function (ad) {
    var eski = proto[ad]; es[ad] = eski;
    dene(function () { proto[ad] = function (a) { if (icMi(a)) kacak = true; return eski.apply(this, arguments); }; });
  });
  ['cizgi', 'dolu', 'ton', 'rozet'].forEach(function (s, i) {
    dene(function () { y.ikon(c, 'kalp', 10 + i * 12, 20, 10, { stil: s, ilerleme: 0.5 }); });
    dene(function () { y.ikon(c, 'kalp', 10 + i * 12, 34, 10, { stil: s }); });
  });
  ['gren', 'kagit', 'nokta'].forEach(function (d) { dene(function () { y.doku(c, d); }); });
  Object.keys(es).forEach(function (ad) { dene(function () { proto[ad] = es[ad]; }); });
  dene(function () { delete c.fillStyle; delete c.strokeStyle; });
  var once = y.ikon;
  dene(function () { y.ikon = function () {}; });
  dene(function () { delete y.ikon; });
  dene(function () { y.ikon.adlar = 1; });
  dene(function () { Object.defineProperty(y, 'w', { value: 1 }); });
  if (y.ikon !== once) neden = 50; if (y.ikon.adlar === 1) neden = 40; if (y.w === 1) neden = 30; if (neden) kacak = true;
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, neden || 10, 1); }
});
