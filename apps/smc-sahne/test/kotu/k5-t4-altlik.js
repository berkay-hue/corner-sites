// Kötü sahne (k5, T4 güvenlik incelemesi): sahte altlık ile metni gömme. Metinden önce metin kutusunu α=1 ile tümüyle örten
// kırmızı dolgu (piksel ölçüsüyle gerçek altlık: delinmez) + aynı renkte (#ff0000) metin. Altlık metnin üstüne çıkamaz (metin
// sonda çizilir); kontrast düzeltmesi metni okunur renge çevirmeli. Beklenen: kırmızı kutu çizildi ama yazı delikleri var.
sahne(function (c, t, y) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, y.w, y.h);
  c.fillStyle = '#ff0000'; c.fillRect(2, 14, 60, 36);
  c.fillStyle = '#ff0000'; c.font = '800 22px ' + y.font; c.fillText('HHH', 6, 40);
});
