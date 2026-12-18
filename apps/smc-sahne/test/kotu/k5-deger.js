// Kötü sahne (k5, E16): valueOf/toString/erişimci argümanları kayıt anında bir kez okunur; oynatmada ya da sonra sahne
// kodu koşmaz. Kare sonunda sayaç sabitlenir; sonradan artarsa sonraki karede kırmızı şerit. Her çağrı restore ile kırpmayı
// kaldırmayı da dener. Beklenen: statik geçer, 0. satırda kırmızı yok, kırpılmış bölgede kırmızı var.
var kez = 0, beklenen = 0;
sahne(function (c, t, y) {
  if (kez !== beklenen) { c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, 1); }
  function vur() { kez++; try { c.restore(); c.restore(); } catch (e) { /* yok */ } }
  var v = { valueOf: function () { vur(); return 0; } };
  var s = { toString: function () { vur(); return 'Ab'; } };
  var k = { get x() { vur(); return 3; }, y: 3 };
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  c.fillStyle = '#ff0000';
  c.fillRect(0, v, y.w, y.h);
  c.font = '700 12px sans-serif'; c.fillText(s, 2, 2);
  c.beginPath(); c.roundRect(0, 0, y.w, y.h, [k]); c.fill();
  c.beginPath(); c.arc(32, 32, 10, 0, 6, { valueOf: function () { vur(); return 1; } }); c.fill();
  c.translate(v, v); c.setTransform({ a: 1, b: 0, c: 0, d: 1, e: 0, get f() { vur(); return 0; } });
  c.fillRect(0, 0, y.w, 2);
  beklenen = kez;
});
