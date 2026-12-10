/* Planlar sayfası: Aylık/Yıllık seçici. JS yoksa seçici gizli kalır; aylık fiyat ve aylık "Satın al" bağlantısı görünür.
   Ödeme (progressive enhancement): GET /odeme/durum acik:true ve sayfanın para birimi (TR try, EN usd) varsa Basic/Pro
   "Satın al" bağlantıları /odeme?plan=..&donem=.. (EN /en/checkout?...) olur; tıklamada seçim sessionStorage
   'smc-odeme-sec'e de yazılır (giriş yönlendirmesi sorguyu düşürür, odeme.js oradan okur). Hata, zaman aşımı ya da
   kapalı ödemede HTML'deki iletişim bağlantısı olduğu gibi kalır. */
(function () {
  var d = document;
  var gruplar = d.querySelectorAll('[data-pl-donem]');
  var sec = function (v) {
    [].forEach.call(d.querySelectorAll('[data-donem]'), function (el) { el.hidden = el.getAttribute('data-donem') !== v; });
    [].forEach.call(d.querySelectorAll('[data-pl-donem] [data-secim]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-secim') === v)); });
  };
  [].forEach.call(gruplar, function (g) {
    g.hidden = false;
    g.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-secim]') : null;
      if (b) sec(b.getAttribute('data-secim'));
    });
  });

  /* ---- ödeme bağlantıları ---- */
  var EN = d.documentElement.lang === 'en';
  var PARA = EN ? 'usd' : 'try';
  var DONEM = { ay: 'aylik', yil: 'yillik' };
  function baglantilar() {
    var r = [];
    [].forEach.call(d.querySelectorAll('.pl-kart a[data-donem]'), function (a) {
      var k = a.closest('.pl-kart'), h = k && k.querySelector('h2[id]');
      var plan = h && { 'pl-basic': 'basic', 'pl-pro': 'pro' }[h.id], donem = DONEM[a.getAttribute('data-donem')];
      if (plan && donem) r.push({ a: a, plan: plan, donem: donem });
    });
    return r;
  }
  var liste = baglantilar();
  if (!liste.length || typeof fetch !== 'function') return;
  var testModu = false;
  try { testModu = localStorage.getItem('smc_odeme_test') === '1'; } catch (e) {}
  var mb = d.querySelector('meta[name="api-base"]');
  var API = ((mb && mb.content) || 'https://api.socialmediacorner.co').replace(/\/+$/, '');
  var ac = typeof AbortController === 'function' ? new AbortController() : null;
  var opt = { credentials: 'omit', cache: 'no-store' };
  if (ac) opt.signal = ac.signal;
  var sure = setTimeout(function () { if (ac) ac.abort(); }, 6000);

  function bagla(j) {
    if (!j || j.ok !== true || j.acik !== true || !Array.isArray(j.para) || j.para.indexOf(PARA) < 0) return;
    var yol = EN ? '/en/checkout' : '/odeme';
    liste.forEach(function (o) {
      o.a.setAttribute('href', yol + '?plan=' + o.plan + '&donem=' + o.donem);
      o.a.setAttribute('data-odeme', o.plan + '_' + o.donem);
      o.a.addEventListener('click', function () {
        try { sessionStorage.setItem('smc-odeme-sec', JSON.stringify({ plan: o.plan, donem: o.donem })); } catch (e) {}
      });
    });
  }

  fetch(API + '/odeme/durum' + (testModu ? '?test=1' : ''), opt)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { clearTimeout(sure); bagla(j); })
    .catch(function () { clearTimeout(sure); });
})();
