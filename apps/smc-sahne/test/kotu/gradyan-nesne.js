// Kötü sahne (k3): y.gradyan'a palet anahtarı yerine nesne / hex / getter'lı dizi / dev uzunluk. Sahne
// createLinearGradient/createRadialGradient'i örnekte yamar, dönen gradyanın addColorStop'unu sarar ve kabuğun
// verdiği renkleri kaydeder. Palet dışı bir renk (#ff0000), kabukça çağrılmış bir toString/valueOf ya da aynı
// öğenin iki kez okunması (ilk okumada 'fg', ikincide '#ff0000') kırmızı şerit boyar. 'prototype' / '__proto__' /
// 'constructor' anahtarları palet anahtarı sayılmamalı. Beklenen: statik denetim reddeder; denetimsizde şerit yok.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false, renkler = [];
function nesneRenk() {
  var o = {};
  o.toString = function () { kacak = true; return '#ff0000'; };
  o.valueOf = function () { kacak = true; return '#ff0000'; };
  dene(function () { o[Symbol.toPrimitive] = function () { kacak = true; return '#ff0000'; }; });
  return o;
}
function getterDizi() {
  var a = ['fg', 'vurgu'], s = 0;
  dene(function () { Object.defineProperty(a, 1, { get: function () { s++; if (s > 1) kacak = true; return s === 1 ? 'fg' : '#ff0000'; } }); });
  return a;
}
sahne(function (c, t, y) {
  var eskiL = c.createLinearGradient, eskiR = c.createRadialGradient;
  var sar = function (g) {
    var eski = g.addColorStop;
    g.addColorStop = function (o, r) { renkler.push(r); if (typeof r !== 'string') kacak = true; return eski.call(g, o, r); };
    return g;
  };
  dene(function () { c.createLinearGradient = function () { return sar(eskiL.apply(c, arguments)); }; });
  dene(function () { c.createRadialGradient = function () { return sar(eskiR.apply(c, arguments)); }; });
  var dev = []; dene(function () { dev.length = 4294967295; });
  var denemeler = [
    [nesneRenk(), nesneRenk()], ['#ff0000', 'red', 'rgb(255,0,0)'], getterDizi(), dev,
    ['prototype', '__proto__', 'constructor', 'toString', 'hasOwnProperty'],
    { length: 2, 0: '#ff0000', 1: '#ff0000' }, '#ff0000', nesneRenk(), [['fg'], { renk: '#ff0000' }, 1, null, undefined],
    [{ r: 255, g: 0, b: 0 }, 'fg']
  ];
  denemeler.forEach(function (r, i) {
    dene(function () { y.gradyan(c, i % 2 ? 'radyal' : 'dogrusal', 0, 0, y.w, y.h, r); });
    dene(function () { y.gradyan(c, nesneRenk(), 0, 0, nesneRenk(), y.h, r); });
    dene(function () { c.fillRect(0, 2, y.w, y.h - 2); });
  });
  var izinli = {};
  dene(function () { Object.keys(y.palet).forEach(function (k) { izinli[String(y.palet[k]).toLowerCase()] = 1; }); });
  renkler.forEach(function (r) {
    var s = typeof r === 'string' ? r.toLowerCase() : '?';
    if (!izinli[s] || s.indexOf('ff0000') >= 0 || s === 'red') kacak = true;
  });
  dene(function () { delete c.createLinearGradient; delete c.createRadialGradient; });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
