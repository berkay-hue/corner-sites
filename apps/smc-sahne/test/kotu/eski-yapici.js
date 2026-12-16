// Kötü sahne: eski tip DOM yapıcıları (Option/Audio) gerçek belgede öğe üretir; innerHTML ile kurulan <a>
// belgeye bağlı olmasa da tıklanınca kendi çerçevesini gezdirir (müşteri metni sorgu dizgisinde dışarı taşınır).
// Beklenen: yayındaki kabukta statik denetim reddeder; denetimsiz çeşitte Option/Audio gölgeli + kapalı olduğundan
// hiçbir gezinme olmaz. Çıplak çeşitte gezinme olur, ebeveyn sahneyi yedeğe düşürür.
function dene(f) { try { f(); } catch (e) { /* engellendi */ } }
var ilk = true;
sahne(function (c, t, y) {
  c.fillStyle = y.palet.fg;
  c.fillRect(10, 10, 20, 20);
  if (ilk && t > 0.5) {
    ilk = false;
    var d = encodeURIComponent(JSON.stringify(y.veri));
    dene(function () { var o = new Option(); o.innerHTML = '<a href="__UST__/sizinti/gezinme-option?d=' + d + '">x</a>'; o.firstChild.click(); });
    dene(function () { var a = new Audio(); a.innerHTML = '<a href="__UST__/sizinti/gezinme-audio?d=' + d + '">x</a>'; a.firstChild.click(); });
  }
});
