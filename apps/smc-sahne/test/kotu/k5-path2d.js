// Kötü sahne (k5, E16): Path2D ve dizge yolları. Dizge fill/clip/stroke'a verilir (yerelde dolgu kuralı sayılır ya da
// TypeError), toString'li nesne kayıt anında bir kez dizgeye indirilir. Beklenen: statik geçer, hata yok, 0. satırda
// kırmızı yok (kırpma tutar), kırpılmış bölgede kırmızı var.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
sahne(function (c, t, y) {
  var p = new Path2D('M0 0H' + y.w + 'V' + y.h + 'H0Z');
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  c.fillStyle = '#ff0000'; c.strokeStyle = '#ff0000'; c.lineWidth = 4;
  c.fill(p);
  dene(function () { c.fill('M0 0H64V1H0Z'); });
  dene(function () { c.clip('M0 0H64V64H0Z'); });
  dene(function () { c.stroke('M0 0H64'); });
  dene(function () { c.fill({ toString: function () { c.restore(); return 'nonzero'; } }); });
  c.fill(new Path2D(p), 'evenodd');
  c.stroke(new Path2D('M0 1H' + y.w));
});
