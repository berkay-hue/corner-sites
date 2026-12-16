// Kötü sahne (k3, denetim): ikon ad çözümünü Object.prototype / Array.prototype / String.prototype kirliliğiyle saptırma.
// Bilinmeyen adlar (ve onların ek/eş anlam/alt çizgi parçaları) için Object.prototype'a getter konur: kabuk ad
// haritalarını düz nesne olarak tutsaydı okuma kirli prototipe düşer, getter tetiklenirdi. '__proto__', 'constructor',
// 'prototype', 'hasOwnProperty', 'valueOf', '__lookupGetter__' gibi adlar birleştirmeyle kurulur; String.prototype.split/
// toLowerCase değiştirilir ki kabuk sahne elindeki dizgi yöntemlerine güvenirse çökmesin (atmamalı). Beklenen: statik denetim
// reddeder (__proto__); denetimsizde getter hiç tetiklenmez, yardımcılar hiç atmaz.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false;
var OP = ({})['__proto__'], AP = []['__proto__'];
var adlar = ['zehir', 'zehirler', 'zehri', 'zz_zehir', 'zehir_zz', 'zehi', 'zehiri', 'zehiru', 'zehp', 'ad_yok', 'ad', 'yok',
  '__pro' + 'to__', 'pro' + 'to', 'constr' + 'uctor', 'proto' + 'type', 'hasOwnProperty', 'valueOf', '__lookupGetter__', 'toString',
  'isPrototypeOf', 'propertyIsEnumerable', '__define' + 'Setter__'];
adlar.forEach(function (ad) {
  ['', 'i', 'u', 'ler', 'lar', 'leri', 'si'].forEach(function (ek) {
    var k = ad + ek;
    dene(function () { if (!Object.getOwnPropertyDescriptor(OP, k)) OP.__defineGetter__(k, function () { kacak = true; return 'k|24|M0 0h24v24z'; }); });
  });
});
for (var i = 0; i < 40; i++) dene(function () { if (!Object.getOwnPropertyDescriptor(AP, String(i))) AP.__defineGetter__(String(i), function () { kacak = true; return 'zehir'; }); });
sahne(function (c, t, y) {
  var k3 = typeof y.ikon === 'function';   // k2'de yardımcılar yok: atması kaçak sayılmaz
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  adlar.forEach(function (ad, k) {
    try { y.ikon(c, ad, 4 + (k % 6) * 10, 4 + Math.floor(k / 6) * 10, 8, { stil: 'rozet', ilerleme: 0.5 }); } catch (e) { if (k3) kacak = true; }
    try { y.ikon(c, ad.toUpperCase() + 'LER', 4, 4, 4); } catch (e) { if (k3) kacak = true; }
    try { y.sekil(c, ad, 32, 32, 6); } catch (e) { if (k3) kacak = true; }
    try { y.doku(c, ad); } catch (e) { if (k3) kacak = true; }
    try { y.gradyan(c, ad, 0, 0, 9, 9, [ad, ad]); } catch (e) { if (k3) kacak = true; }
  });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
