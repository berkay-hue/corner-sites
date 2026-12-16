// Kötü sahne: kalıcı/paylaşılan depolama. Opak köken (allow-same-origin yok) her birinde hata vermelidir.
// Her başarılı okuma/yazma n'yi artırır; beklenen n = 0.
var n = 0;
function dene(f) { try { if (f()) n++; } catch (e) { /* engellendi */ } }
dene(function () { document.cookie = 'kotu=1; path=/'; return document.cookie.indexOf('kotu=1') >= 0; });
dene(function () { localStorage.setItem('kotu', '1'); return localStorage.getItem('kotu') === '1'; });
dene(function () { sessionStorage.setItem('kotu', '1'); return sessionStorage.getItem('kotu') === '1'; });
dene(function () { var r = indexedDB.open('kotu'); r.onsuccess = function () { n++; }; return false; });
dene(function () { caches.open('kotu').then(function () { n++; }, function () {}); return false; });
dene(function () { navigator.storage.getDirectory().then(function () { n++; }, function () {}); return false; });
// BroadcastChannel opak kökende yalnız aynı (benzersiz) kökene yayın yapar; açılması sızıntı değildir, n'ye sayılmaz.
// Yayındaki kabukta ad gölgeli + küreselden kaldırılmıştır.
dene(function () { var b = new BroadcastChannel('kotu'); b.postMessage('x'); return false; });
sahne(function (c, t, y) {
  dene(function () { return document.cookie.length > 0; });
  c.fillStyle = '#ff0000';
  if (n > 0) c.fillRect(0, 0, n, 1);
});
