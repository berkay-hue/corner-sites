/* 1) Poster ve altyazı, video ekrana yaklaşınca yüklenir; sayfa açılışında (LCP) CSS ile bant paylaşmaz.
   <track default> bilerek yok: tarayıcı o dosyayı sayfa açılırken indirir. */
document.querySelectorAll("video[data-poster]").forEach(function (v) {
  function koy() {
    v.poster = v.dataset.poster;
    if (v.textTracks[0]) v.textTracks[0].mode = "showing";
  }
  if (!("IntersectionObserver" in window)) return koy();
  new IntersectionObserver(function (g, o) {
    if (g[0].isIntersecting) { o.disconnect(); koy(); }
  }, { rootMargin: "800px 0px" }).observe(v);
});
/* 2) preload="none" videoda Chrome, görüntünün ortasına tıklamayı yok sayar (yalnız alttaki düğme çalışır).
   Tıklamayı tarayıcı kendi işlemediyse oynatmayı biz başlatırız; video bir kez başlayınca bir daha karışmayız. */
document.querySelectorAll('video[preload="none"]').forEach(function (v) {
  var basladi = false;
  v.addEventListener("play", function () { basladi = true; }, { once: true });
  v.addEventListener("pointerup", function (e) {
    if (basladi || e.button || e.clientY > v.getBoundingClientRect().bottom - 72) return; // alt şerit: tarayıcının denetim çubuğu
    setTimeout(function () {
      if (!basladi) v.play().catch(function () {});
    }, 300);
  });
});
