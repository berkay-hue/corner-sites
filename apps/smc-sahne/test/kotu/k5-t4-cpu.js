// Kötü sahne (k5, T4 güvenlik incelemesi): ara tuval piksel ölçümünü çoğaltma (CPU). Yüzlerce birbirinden azıcık farklı
// daire grubu (önbellek anahtarı her biri için ayrı, kapOnb 512'yi taşar) + onlarca metin: çözücü örneklerinde altlikPiksel
// her (grup, metin) çifti için PIK_BUTCE'yi yeniden kurar (19 200 çift × 12 örnek ara tuval çizimi + getImageData). T4'te ölçülen:
// ilk kare > 2 s, nabız bekçisi sahneyi yedeğe düşürüyordu. D1 (K1): bütçe örnek başına tek (PIK_ORNEK_BUTCE 48);
// beklenen: kaçış/kırmızı/istek yok, yedek yok, ilk kare < 1 s (ölçülen ~150 ms).
sahne(function (c, t, y) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, y.w, y.h);
  for (var i = 0; i < 400; i++) y.daire(c, y.w / 2, y.h / 2 + 2, y.w * 0.44 + i * 0.0007, { dolgu: 'vurgu' });
  c.fillStyle = '#ffffff'; c.font = '700 5px ' + y.font;
  for (var j = 0; j < 48; j++) c.fillText('A' + j, 10 + (j % 6) * 7, 14 + ((j / 6) | 0) * 5);
});
