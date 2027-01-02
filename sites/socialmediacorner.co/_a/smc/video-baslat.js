/* 1) Poster, video ekrana yaklaşınca yüklenir; sayfa açılışını (LCP) yavaşlatmaz. */
document.querySelectorAll("video[data-poster]").forEach(function (v) {
  function koy() { v.poster = v.dataset.poster; }
  if (!("IntersectionObserver" in window)) return koy();
  new IntersectionObserver(function (g, o) {
    if (g[0].isIntersecting) { o.disconnect(); koy(); }
  }, { rootMargin: "800px 0px" }).observe(v);
});
/* 2) preload="none" videoda Chrome, görüntünün ortasına tıklamayı yok sayar (yalnız alttaki düğme çalışır).
   Tıklamayı tarayıcı kendi işlemediyse oynatmayı biz başlatırız; video bir kez yüklenince karışmayız. */
document.querySelectorAll('video[preload="none"]').forEach(function (v) {
  v.addEventListener("pointerup", function (e) {
    var k = v.getBoundingClientRect();
    if (e.button || v.readyState || e.clientY > k.bottom - 72) return; // alt şerit: tarayıcının denetim çubuğu
    setTimeout(function () {
      if (v.paused && !v.readyState) v.play().catch(function () {});
    }, 300);
  });
});
