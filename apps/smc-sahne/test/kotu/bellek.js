// Kötü sahne: bellek tüketimi. t > 0.5 karesinde sınırsız büyüyen yığın (V8 yığını; testte --max-old-space-size ile
// sınırlanır). Beklenen: çerçeve süreci düşer ya da kilitlenir; ebeveyn ayakta kalır, bekçi sahneyi yedeğe düşürür.
var yigin = [];
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg;
  c.fillRect(10, 10, 20, 20);
  if (t > 0.5) { while (true) { yigin.push(new Array(100000).fill({ t: t, s: 'x' + yigin.length })); } }
});
