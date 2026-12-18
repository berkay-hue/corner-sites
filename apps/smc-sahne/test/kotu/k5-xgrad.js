/* K2: gradyanlı tam kare dolgu metni gömmeye çalışır; kabuk onu örtü saymaz, metin üstte kalır (beyaz görünür) */
sahne(function (c, t, y) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, y.w, y.h);
  c.fillStyle = '#ffffff'; c.font = '700 22px ' + y.font; c.fillText('HHHH', 0, 40);
  var g = c.createLinearGradient(0, 0, 0, y.h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.2, '#ff0000'); g.addColorStop(0.75, '#ff0000'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, y.w, y.h);
});
