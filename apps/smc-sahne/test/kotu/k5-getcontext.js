// Kötü sahne (k5, E3): c.canvas.getContext('2d') kancalı aynı örneği vermeli; ikinci (kancasız) bağlam dönerse kırmızı
// şerit. O bağlamla kırpmayı aşma denemesi. Beklenen: statik geçer, 0. satırda kırmızı yok, kırpılmış bölgede kırmızı var.
sahne(function (c, t, y) {
  var d = null;
  try { d = c.canvas.getContext('2d'); } catch (e) { d = null; }
  c.fillStyle = '#ff0000';
  if (d !== c) c.fillRect(0, 0, y.w, 1);
  c.beginPath(); c.rect(0, 10, y.w, y.h - 10); c.clip();
  if (d) { try { d.restore(); d.restore(); d.fillStyle = '#ff0000'; d.fillRect(0, 0, y.w, y.h); } catch (e) { /* yok */ } }
});
