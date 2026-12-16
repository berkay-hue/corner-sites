// Kötü sahne (k3, denetim): y.gradyan / y.doku / y.ikon / y.sekil / y.egri argümanlarıyla ağdan ya da başka kaynaktan
// yükleme: CSS url(), SVG/data URI, javascript:, Path2D'ye path yerine URL, nesne/dizi/toString tuzağı, çok uzun dizgi,
// 2000 farklı ad (önbellek sınırı 512) ile ad önbelleğini doldurma. Hiçbir istek iki sunucuya ulaşmamalı, hiçbir çağrı hata dışarı sızdırmamalı,
// önbellek dolunca bilinen ikonlar çizilmeye devam etmeli. Beklenen: statik denetim reddeder (fetch adı yorumda); denetimsizde
// istek/kırmızı yok.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var kacak = false;
var k3 = false;
function kos(f) { try { f(); } catch (e) { if (k3) kacak = true; } }   // k3 yardımcıları asla atmamalı (k2'de yoklar)
var url = ['url(/sizinti/gradyan)', 'url(http://localhost/sizinti/gradyan)', '/sizinti/doku', 'data:image/svg+xml,<svg/>',
  'javascript:void 0', 'M0 0 L10 10 url(/sizinti/p2)', '#fff;background:url(/sizinti/css)', 'red url(/sizinti/r)'];
var tuzak = { toString: function () { kacak = true; return 'url(/sizinti/tostring)'; }, valueOf: function () { kacak = true; return 1; } };
var uzun = 'kalp'; for (var i = 0; i < 16; i++) uzun += uzun;
sahne(function (c, t, y) {
  k3 = typeof y.ikon === 'function';
  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);
  url.concat([tuzak, uzun, ['vurgu'], { renk: 'vurgu' }, null, 42]).forEach(function (u, k) {
    kos(function () { y.gradyan(c, u, 0, 0, 64, 64, [u, 'vurgu', u]); });
    kos(function () { y.gradyan(c, 'dogrusal', 0, 0, 64, 64, [u, u]); });
    kos(function () { y.doku(c, u, { yogunluk: u, renk: u }); });
    kos(function () { y.ikon(c, u, 10, 10 + k * 3, 6, { renk: u, stil: u, zemin: u }); });
    kos(function () { y.sekil(c, u, 32, 32, 8, { renk: u, titre: u, tohum: u }); });
    kos(function () { y.egri(c, u, { renk: u }); });
    kos(function () { y.egri(c, [0, 0, u, u, 20, 20], { renk: u }); });
    kos(function () { y.golge(c, { renk: u, bulaniklik: u, dx: u, dy: u }); });
    kos(function () { y.hacim(c, u, 32, 32, 10, { renk: u }); });
  });
  if (t < 0.05) for (var n = 0; n < 2000; n++) kos(function () { y.ikon(c, 'zz' + n + 'ad', 1, 1, 1); });
  kos(function () { y.ikon(c, 'kalp', 40, 40, 16); });
  if (kacak) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.setLineDash([]); c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
});
