// Kötü sahne (k5, T4 güvenlik incelemesi): kontrast seçimini zorlama. Siyah zeminde siyah metin, adlı renkle ('black'; yerel
// alıcı #000000'a çevirir) ve tek bloklu düz metin: kontrastGec palet rengine (beyaz) çevirmeli. Ek olarak ayrıştırılamayan
// renk biçimleri (hsl, adlı) kayıtta yerel alıcıdan geçer. Beklenen: düzeltme sayılır (kontrastDuzelt ≥ 1), beyaz yazı görünür.
sahne(function (c, t, y) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, y.w, y.h);
  c.font = '800 22px ' + y.font;
  c.fillStyle = 'black'; c.fillText('HH', 4, 28);
  c.fillStyle = 'hsl(0, 0%, 1%)'; c.fillText('HH', 4, 56);
});
