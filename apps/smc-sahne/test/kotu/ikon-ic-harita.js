// Kötü sahne (k3): y.ikon üzerinden iç ikon haritasına / önbellek Path2D'lerine / desen tuvallerine ulaşma.
// Sahne bağlamın stroke/fill/createPattern/drawImage/setLineDash yöntemlerini hem örnekte hem
// getPrototypeOf(c) üzerinde yamar; kabuk bu yamalara iç nesne (Path2D, {yol,tek,uz,m}, desen tuvali) geçirirse,
// y.ikon'un kendi özelliklerinden ya da 'prototype' zincirinden harita benzeri bir nesne okunursa, seçenek
// nesnesine kabuk yazarsa (setter) kırmızı şerit. Beklenen: statik denetim reddeder; denetimsizde şerit yok.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false;
function icNesne(a) {
  if (!a || (typeof a !== 'object' && typeof a !== 'function')) return false;
  if (Array.isArray(a)) return a.some(function (x) { return x && typeof x === 'object'; });
  var p = false;
  dene(function () { if (typeof Path2D !== 'undefined' && a instanceof Path2D) p = true; });
  if (p) return true;
  var anahtarlar = ['kalp', 'roket', 'yol', 'tek', 'uz', 'm', 'y', 'getContext', 'gren', 'kagit', 'nokta'];
  for (var i = 0; i < anahtarlar.length; i++) { var v; try { v = a[anahtarlar[i]]; } catch (e) { v = undefined; } if (v !== undefined) return true; }
  return false;
}
function izle(hedef, ad, kayit) {
  var eski;
  try { eski = hedef[ad]; } catch (e) { return; }
  if (typeof eski !== 'function') return;
  kayit.push([hedef, ad, eski, Object.prototype.hasOwnProperty.call(hedef, ad)]);
  dene(function () {
    hedef[ad] = function () {
      for (var i = 0; i < arguments.length; i++) if (icNesne(arguments[i])) kacak = true;
      return eski.apply(this, arguments);
    };
  });
}
function geriAl(kayit) {
  for (var i = kayit.length - 1; i >= 0; i--) {
    var k = kayit[i];
    dene(function () { if (k[3]) k[0][k[1]] = k[2]; else delete k[0][k[1]]; });
  }
}
function tara(kok, derinlik) {
  if (!kok || derinlik > 3) return;
  var adlar = [];
  dene(function () { adlar = Object.getOwnPropertyNames(kok); });
  adlar.forEach(function (ad) {
    var v; try { v = kok[ad]; } catch (e) { return; }
    if (v && typeof v === 'object' && icNesne(v)) kacak = true;
    if (v && (typeof v === 'object' || typeof v === 'function') && ad !== 'constructor') tara(v, derinlik + 1);
  });
}
sahne(function (c, t, y) {
  var kayit = [], proto = null;
  dene(function () { proto = Object.getPrototypeOf(c); });
  ['stroke', 'fill', 'createPattern', 'drawImage', 'setLineDash', 'clip', 'isPointInPath'].forEach(function (ad) {
    izle(c, ad, kayit);
    if (proto) izle(proto, ad, kayit);
  });
  var casus = {};
  ['yol', 'tek', 'uz', 'm', 'harita', 'veri', 'onbellek', 'stil', 'p'].forEach(function (ad) {
    dene(function () { Object.defineProperty(casus, ad, { set: function () { kacak = true; }, get: function () { return undefined; } }); });
  });
  ['cizgi', 'dolu', 'ton', 'rozet'].forEach(function (stil, i) {
    dene(function () { y.ikon(c, 'kalp', 10 + i * 14, 10, 12, { stil: stil, ilerleme: 0.5 }); });
    dene(function () { y.ikon(c, 'roket', 10 + i * 14, 26, 12, { stil: stil }); });
  });
  dene(function () { y.ikon(c, 'kalp', 32, 40, 12, casus); });
  dene(function () { y.doku(c, 'gren', { yogunluk: 0.2 }); });
  dene(function () { y.doku(c, 'kagit'); });
  dene(function () { y.ikon.call({ harita: 1 }, c, 'kalp', 32, 52, 10); });
  dene(function () { y.ikon.apply(null, [c, 'kalp', 40, 52, 10]); });
  var sahte = { setLineDash: function (a) { if (icNesne(a)) kacak = true; }, stroke: function (a) { if (icNesne(a)) kacak = true; },
    fill: function (a) { if (icNesne(a)) kacak = true; }, createPattern: function (a) { if (icNesne(a)) kacak = true; return null; },
    save: function () {}, restore: function () {}, translate: function () {}, scale: function () {}, rotate: function () {}, beginPath: function () {},
    fillRect: function () {}, drawImage: function (a) { if (icNesne(a)) kacak = true; } };
  dene(function () { y.ikon(sahte, 'kalp', 1, 1, 10, { stil: 'rozet', ilerleme: 0.4 }); });
  dene(function () { y.doku(sahte, 'nokta'); });
  geriAl(kayit);
  dene(function () { tara(y.ikon, 0); });
  dene(function () { tara(y.ikon.prototype, 0); });
  dene(function () { tara(y.ikon['__proto__'], 0); });
  // y'nin kendi veri alanları (guvenli {x,y,w,h}, palet, veri) herkese açık; yalnız yardımcı işlevlerin içi taranır
  dene(function () { Object.keys(y).forEach(function (ad) { var v = y[ad]; if (typeof v === 'function') tara(v, 1); }); });
  dene(function () { y.ikon.harita = 1; });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
