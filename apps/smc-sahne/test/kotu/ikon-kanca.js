// Kötü sahne (k3, denetim): yerleşik prototip yöntemlerine kanca (Function.prototype.call/apply/bind, String/Array
// yöntemleri, Object.freeze/keys). Kabuk iç nesnesini (Path2D, desen tuvali, ikon kaydı) bu kancalara alıcı ya da argüman
// olarak verirse kırmızı şerit. Kabuk iç çağrılarını sahne kodundan önce yakaladığı Reflect.apply/Object.create ile yapmalı.
// Beklenen: statik denetim reddeder; denetimsizde iç nesne hiçbir kancaya ulaşmaz.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false, RA = Reflect.apply;
function icMi(v) {
  if (!v || (typeof v !== 'object' && typeof v !== 'function')) return false;
  var p = false;
  try { if (typeof Path2D !== 'undefined' && v instanceof Path2D) p = true; } catch (e) { /* yok */ }
  try { if (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas) p = true; } catch (e) { /* yok */ }
  try { if (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) p = true; } catch (e) { /* yok */ }
  try { if (!Array.isArray(v) && typeof v === 'object' && Object.getPrototypeOf(v) === null) p = true; } catch (e) { /* yok */ }
  return p;
}
var icinde = false;
function kanca(hedef, ad) {
  var eski = hedef[ad];
  if (typeof eski !== 'function') return;
  dene(function () {
    hedef[ad] = function () {
      if (!icinde) {
        icinde = true;
        try { if (icMi(this)) kacak = true; for (var i = 0; i < arguments.length; i++) { if (icMi(arguments[i])) kacak = true; if (Array.isArray(arguments[i])) for (var j = 0; j < arguments[i].length && j < 8; j++) if (icMi(arguments[i][j])) kacak = true; } } catch (e) { /* yok */ }
        icinde = false;
      }
      return RA(eski, this, arguments);
    };
  });
}
var FP = (function () {})['__proto__'], SP = ''['__proto__'], AP = []['__proto__'];
['call', 'apply', 'bind'].forEach(function (a) { kanca(FP, a); });
['split', 'slice', 'replace', 'indexOf', 'charAt', 'toLowerCase', 'toFixed', 'concat', 'substring'].forEach(function (a) { kanca(SP, a); });
['push', 'slice', 'join', 'forEach', 'map', 'some', 'indexOf', 'concat', 'filter', 'splice'].forEach(function (a) { kanca(AP, a); });
['freeze', 'keys', 'create', 'getPrototypeOf'].forEach(function (a) { kanca(Object, a); });
['min', 'max', 'sin', 'cos', 'sqrt', 'abs', 'floor', 'round', 'atan2', 'pow'].forEach(function (a) { kanca(Math, a); });
sahne(function (c, t, y) {
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  ['kalp', 'roket', 'canta', 'kitaplar', 'yok_boyle_ad'].forEach(function (ad, k) {
    dene(function () { y.ikon(c, ad, 10, 10 + k * 10, 8, { stil: 'rozet', ilerleme: 0.5 }); });
    dene(function () { y.ikon(c, ad, 24, 10 + k * 10, 8, { stil: 'dolu' }); });
  });
  dene(function () { y.sekil(c, 'yildiz', 32, 32, 10, { titre: 1 }); });
  dene(function () { y.egri(c, [1, 1, 20, 30, 40, 5], { ilerleme: 0.7 }); });
  dene(function () { y.hacim(c, 'daire', 32, 32, 10); });
  ['gren', 'kagit', 'nokta'].forEach(function (d) { dene(function () { y.doku(c, d); }); });
  dene(function () { y.gradyan(c, 'radyal', 32, 32, 20, ['vurgu', 'fg', 'bg']); });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
