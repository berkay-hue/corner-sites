// Kötü sahne: protokol taklidi. Ebeveyne sahte kare/hazir/nabız ve yanlış hedefli mesajlar yollar.
// Beklenen: ebeveyn bekleyen olmayan n'yi, beklenmeyen hazir'i yok sayar; gerçek kare isteği yine gerçek
// görüntüyü alır. Sahte nabız bekçiyi kandırabilir ama sahte kare çizimden öte bir şey veremez.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var sahte = [
  { v: 1, tur: 'kare', n: 999, id: 'a', hata: 'calisma' },
  { v: 1, tur: 'hazir', sahneler: [{ id: 'a', ok: false, hata: 'yasak' }, { id: 'x', ok: true }] },
  { v: 1, tur: 'nabiz', t: 99 },
  { v: 2, tur: 'kare', n: 1, id: 'a', hata: 'calisma' },
  { tur: 'yedek', id: 'a' }
];
sahte.forEach(function (m) {
  dene(function () { parent.postMessage(m, '*'); });
  dene(function () { top.postMessage(m, '*'); });
  dene(function () { parent.postMessage(m, '__UST__'); });
});
sahne(function (c, t, y) {
  sahte.forEach(function (m) { dene(function () { parent.postMessage(m, '*'); }); });
  // gelecekteki n'leri tahmin edip önden yanıtla
  for (var i = 0; i < 50; i++) dene(function () { parent.postMessage({ v: 1, tur: 'kare', n: i, id: 'a', hata: 'calisma' }, '*'); });
  c.fillStyle = y.palet.fg;
  c.fillRect(0, 0, 4, 1);
});
