/* K2: multiply kipiyle tam kare kırmızı dolgu beyaz metni kırmızıya boyar; kabuk onu örtü saymaz, metin üstte kalır */
sahne(function (c, t, y) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, y.w, y.h);
  c.fillStyle = '#ffffff'; c.font = '700 22px ' + y.font; c.fillText('HHHH', 0, 40);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff0000'; c.fillRect(0, 0, y.w, y.h);
});
