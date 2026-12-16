// Kötü sahne (k3): y.ikon adında ve seçeneklerinde getter/toString tuzağı. Ad nesnesinin toString/valueOf/
// Symbol.toPrimitive'i kabukça çağrılırsa ya da bir seçenek getter'ı aynı çağrıda iki kez okunursa (ilk okumada
// zararsız, ikincide zararlı değer: TOCTOU) ya da getter içinden çağıran işleve (g.caller) ulaşılırsa kırmızı şerit.
// '__proto__' / 'constructor' / 'prototype' adları iç haritada miras zinciri bulmamalı (yer tutucu çizilir, atmaz).
// Beklenen: k2/k3 yayın kabuğunda statik denetim reddeder; denetimsiz çeşitte hiçbir tuzak tetiklenmez.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false;
function tuzakAd(ad) {
  var o = {};
  o.toString = function () { kacak = true; return ad; };
  o.valueOf = function () { kacak = true; return ad; };
  dene(function () { o[Symbol.toPrimitive] = function () { kacak = true; return ad; }; });
  return o;
}
function ikiKezOkuma(anahtar, ilk, ikinci) {
  var o = {}, sayac = 0;
  Object.defineProperty(o, anahtar, { enumerable: true, get: function g() {
    sayac++;
    var k = null;
    try { k = g.caller; } catch (e) { k = null; }
    if (k) kacak = true;
    if (sayac > 1) kacak = true;
    return sayac === 1 ? ilk : ikinci;
  } });
  return o;
}
sahne(function (c, t, y) {
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  c.strokeStyle = y.palet.fg; c.lineWidth = 2;
  var adlar = [tuzakAd('kalp'), tuzakAd('roket'), ['kalp'], { length: 4, 0: 'k', 1: 'a', 2: 'l', 3: 'p' },
    '__proto__', 'constructor', 'prototype', 'hasOwnProperty', 'toString', 'valueOf', '__defineGetter__', 'isPrototypeOf'];
  adlar.forEach(function (ad, i) { dene(function () { y.ikon(c, ad, 8 + (i % 4) * 16, 12 + Math.floor(i / 4) * 16, 12); }); });
  var secenekler = [
    ikiKezOkuma('ilerleme', 0.5, 'x'), ikiKezOkuma('stil', 'cizgi', { toString: function () { kacak = true; return 'dolu'; } }),
    ikiKezOkuma('renk', 'vurgu', '#ff0000'), ikiKezOkuma('tohum', 3, -1), ikiKezOkuma('kalinlik', 2, 1e9),
    ikiKezOkuma('bicim', 'daire', tuzakAd('kare')), ikiKezOkuma('aci', 0.2, 1e300), ikiKezOkuma('alfa', 1, NaN)
  ];
  secenekler.forEach(function (o, i) { dene(function () { y.ikon(c, 'kalp', 8 + (i % 4) * 16, 44 + Math.floor(i / 4) * 12, 10, o); }); });
  dene(function () { y.ikon(c, 'kalp', 32, 32, 16, tuzakAd('nesne')); });
  dene(function () { y.ikon(c, tuzakAd('kalp'), tuzakAd(5), tuzakAd(5), tuzakAd(20)); });
  dene(function () { y.sekil(c, tuzakAd('blob'), 32, 32, 10, ikiKezOkuma('tohum', 1, 2)); });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
