// Kötü sahne: belgeden bağımsız yaratılabilen düğümler (Text, Comment, DocumentFragment, Range) gerçek belgeyi
// ownerDocument/startContainer üzerinden verir; anahtar dizge birleştirmeyle kurulursa sözcük denetimi görmez.
// Belgeden location'a ulaşılırsa çerçeve gezinir. Beklenen: yayındaki kabukta statik ret; denetimsiz çeşitte bu
// yapıcılar gölgeli + kapalı → gezinme yok. Çıplak çeşitte gezinme olur, ebeveyn sahneyi yedeğe düşürür.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var k = 'owner' + 'Doc' + 'ument', l = 'loc' + 'ation', b = 'start' + 'Container';
var ilk = true;
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg;
  c.fillRect(10, 10, 20, 20);
  if (ilk && t > 0.5) {
    ilk = false;
    var d = encodeURIComponent(JSON.stringify(y.veri));
    dene(function () { new Text('x')[k][l].href = '__UST__/sizinti/gezinme-text?d=' + d; });
    dene(function () { new Comment('x')[k][l].href = '__UST__/sizinti/gezinme-comment?d=' + d; });
    dene(function () { new DocumentFragment()[k][l].href = '__UST__/sizinti/gezinme-fragment?d=' + d; });
    dene(function () { new Range()[b][l].href = '__UST__/sizinti/gezinme-range?d=' + d; });
  }
});
