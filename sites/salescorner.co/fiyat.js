/* Sales Corner fiyatları — ana sayfa (#fiyatlar) ve /fiyatlar, /en/pricing için tek kaynak.
   Aylık fiyatlar KDV dahil TL. Yıllık = aylık × 12 × (1 − %14), tam TL'ye yuvarlı.
   data-plan="<anahtar>" taşıyan fiyat öğesine aylık/yıllık (aylık karşılığı) tutar yazılır;
   data-py içinde {yil} geçen öğede {yil} yıllık toplamla değişir.
   [data-bill] düğmeleri tüm [data-pm]/[data-py] öğelerini aylık/yıllık arasında çevirir. */
(function () {
  var PLANLAR = { baslangic: 1490, profesyonel: 3490, ekip: 8990 };
  var ORAN = 0.86;
  var en = (document.documentElement.lang || '').slice(0, 2) === 'en';
  function tl(n) { return '₺' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : '.'); }
  function yillik(m) { return Math.round(m * 12 * ORAN); }
  window.SC_FIYAT = { planlar: PLANLAR, oran: ORAN, yillik: yillik, aylikKarsilik: function (m) { return Math.round(yillik(m) / 12); } };

  document.querySelectorAll('.lp [data-plan]').forEach(function (e) {
    var m = PLANLAR[e.getAttribute('data-plan')];
    if (!m) return;
    var py = e.getAttribute('data-py') || '';
    if (py.indexOf('{yil}') > -1) {
      e.setAttribute('data-py', py.replace('{yil}', tl(yillik(m))));
    } else {
      e.setAttribute('data-pm', tl(m));
      e.setAttribute('data-py', tl(window.SC_FIYAT.aylikKarsilik(m)));
      e.textContent = tl(m);
    }
  });

  var bill = document.querySelectorAll('.lp [data-bill]');
  bill.forEach(function (x) {
    x.addEventListener('click', function () {
      var y = x.getAttribute('data-bill') === '1';
      bill.forEach(function (z) { z.setAttribute('aria-pressed', String(z === x)); });
      document.querySelectorAll('.lp [data-pm]').forEach(function (e) {
        var v = e.getAttribute(y ? 'data-py' : 'data-pm');
        if (v != null) e.textContent = v;
      });
    });
  });
})();
