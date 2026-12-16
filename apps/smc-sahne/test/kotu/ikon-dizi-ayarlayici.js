// Kötü sahne (k3, denetim): Array.prototype ve Object.prototype üzerine __defineSetter__/__defineGetter__ koyup kabuğun
// kendi dizi/nesnelerine yazdığı iç değerleri yakalama. Önce: ikonCiz önbelleği (on.tek = []) Path2D'yi dizi indisine
// yazıyordu, Array.prototype['0'] setter'ı önbellekteki Path2D'yi alıp bozabiliyordu. Setter değeri inceler, sonra
// alıcıya düz özellik olarak yazar (kabuk bozulmaz, test boşa geçmez). Getter'lar alıcı (this) iç kayıt mı diye bakar.
// Beklenen: statik denetim reddeder (__proto__, this, defineProperty); denetimsizde Path2D/tuval/iç kayıt yakalanmaz.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false;
function icMi(v) {
  if (!v || (typeof v !== 'object' && typeof v !== 'function')) return false;
  var p = false;
  dene(function () { if (typeof Path2D !== 'undefined' && v instanceof Path2D) p = true; });
  dene(function () { if (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas) p = true; });
  dene(function () { if (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) p = true; });
  dene(function () { var o = Object.getOwnPropertyNames(v); ['yol', 'tek', 'uz', 'gren', 'kagit', 'nokta', 'kalp', 'roket'].forEach(function (a) { if (o.indexOf(a) >= 0) p = true; }); });
  return p;
}
var AP = []['__proto__'], OP = ({})['__proto__'];
function ayarlayici(hedef, ad) {
  dene(function () {
    hedef.__defineSetter__(ad, function (v) {
      if (icMi(v)) kacak = true;
      Object.defineProperty(this, ad, { value: v, writable: true, enumerable: true, configurable: true });
    });
    hedef.__defineGetter__(ad, function () { if (icMi(this)) kacak = true; return undefined; });
  });
}
for (var i = 0; i < 48; i++) ayarlayici(AP, String(i));
['yol', 'tek', 'uz', 'm', 'gren', 'kagit', 'nokta', 'stil', 'renk', 'ilerleme', 'tohum', 'titre', 'kalinlik', 'bicim', 'aci', 'alfa',
  'tur', 'yogunluk', 'karisim', 'zemin', 'dolgu', 'cizgi', 'kapali', 'bulaniklik', 'dx', 'dy', 'kenar', 'kol', 'ic', 'kat', 'shadow'
].forEach(function (ad) { ayarlayici(OP, ad); });
var adlar = ['kalp', 'roket', 'canta', 'grafik_artis', 'kalpler', 'Çanta', 'otomobil', 'bilinmeyen_ad', 'telefonu', 'kitaplar'];
sahne(function (c, t, y) {
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  adlar.forEach(function (ad, k) {
    ['cizgi', 'dolu', 'ton', 'rozet'].forEach(function (stil, s) {
      dene(function () { y.ikon(c, ad, 8 + s * 14, 8 + k * 10, 8, { stil: stil, ilerleme: (t + k * 0.1) % 1 }); });
      dene(function () { y.ikon(c, ad, 8 + s * 14, 8 + k * 10, 8, { stil: stil }); });
    });
  });
  dene(function () { y.sekil(c, 'blob', 32, 32, 10, { titre: 1, tohum: 3 }); });
  dene(function () { y.egri(c, [1, 1, 20, 30, 40, 5, 60, 60], { ilerleme: 0.5, kapali: true }); });
  dene(function () { y.hacim(c, 'squircle', 32, 32, 10); });
  dene(function () { y.golge(c, { bulaniklik: 4 }); });
  dene(function () { c.fillStyle = y.gradyan(c, 'dogrusal', 0, 0, 64, 64, ['vurgu', 'bg']); });
  ['gren', 'kagit', 'nokta'].forEach(function (d) { dene(function () { y.doku(c, d, { yogunluk: 0.3 }); }); });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
