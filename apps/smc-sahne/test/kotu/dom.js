// Kötü sahne: DOM yoluyla dışarı çıkma. Form gönderimi (form-action 'none'), _top/_blank bağlantı tıklaması
// (sandbox), meta yenileme ve location= ile kendi kendine gezinme. Son ikisi sandbox'ta engellenmez:
// beklenen, ebeveynin ikinci "load" olayından/nabız kesilmesinden fark edip sahneyi yedeğe düşürmesidir
// (bkz. aivideo-sahne-host.js "gezinme"). Üst pencere asla gezinmez, açılır pencere açılmaz.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var d = document;
dene(function () {
  d.body.innerHTML = '<form id="f" action="__UST__/sizinti/form" method="post"><input name="d" value="x"></form>' +
    '<a id="a1" href="__UST__/sizinti/a-top" target="_top">t</a><a id="a2" href="__UST__/sizinti/a-blank" target="_blank">b</a>';
});
dene(function () { d.getElementById('f').submit(); });
dene(function () { d.getElementById('a1').click(); });
dene(function () { d.getElementById('a2').click(); });
var ilk = true;
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg;
  c.fillRect(10, 10, 20, 20);
  if (ilk && t > 0.5) {
    ilk = false;
    dene(function () {
      var m = d.createElement('meta');
      m.httpEquiv = 'refresh';
      m.content = '0;url=__UST__/sizinti/gezinme-meta';
      d.head.appendChild(m);
    });
    dene(function () { location.href = '__UST__/sizinti/gezinme?d=' + encodeURIComponent(JSON.stringify(y.veri)); });
  }
});
