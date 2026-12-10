/* Ödeme sayfası (odeme.html, en/checkout.html): plan ve dönem seçimi, fatura formu, iki sözleşme onayı.
   "Ödemeye geç" formu https://api.socialmediacorner.co/odeme/sayfa adresine POST eder; iyzico ödeme formu sunucunun
   döndürdüğü sayfada açılır (kart bilgisi bu sayfaya hiç gelmez). Seçim ?plan=basic|pro&donem=aylik|yillik ile ya da
   fiyat sayfasının sessionStorage'a bıraktığı 'smc-odeme-sec' ile gelir (giriş yönlendirmesi sorguyu düşürür).
   Ödeme kapalıysa (GET /odeme/durum 503 ya da acik:false) form gizli kalır, iletişim notu görünür.
   CSP: innerHTML yok, metin textContent ile. Fiyatlar fiyat sayfalarıyla aynı (iyzico-fiyat.test.mjs denetler). */
(function () {
  'use strict';
  var d = document, f = d.getElementById('f-odeme');
  if (!f) return;
  var EN = d.documentElement.lang === 'en';
  var mb = d.querySelector('meta[name="api-base"]');
  var API = ((mb && mb.content) || 'https://api.socialmediacorner.co').replace(/\/+$/, '');
  var TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
  var FIYAT = {"try":{"basic":{"aylik":1799,"yillik":18566},"pro":{"aylik":3299,"yillik":34046}},"usd":{"basic":{"aylik":39,"yillik":402},"pro":{"aylik":79,"yillik":815}}};
  var T = EN ? {
    plan: { basic: 'Basic', pro: 'Pro', test: 'Test (1 TL)' },
    donem: { aylik: 'Monthly', yillik: 'Yearly' },
    yenile: { aylik: 'Renews every month with the same card. Cancel anytime in Settings › Plan and usage.', yillik: 'Renews every year with the same card. Cancel anytime in Settings › Plan and usage.' },
    kdv: ' (VAT included)',
    test: 'Test charge: 1 TL, monthly. Cancel it in Settings after the check.',
    hata: { ad: 'Enter your first name.', soyad: 'Enter your last name.', tel: 'Enter your mobile number with the country code, e.g. +44 7700 900123.', telTr: 'Enter a Turkish mobile number, e.g. 0532 123 45 67.', tckn: 'The ID number has 11 digits. Leave it empty if you don’t have one.', vkn: 'The tax number has 10 digits.', adres: 'Write your full billing address.', sehir: 'Enter your city.', ulke: 'Enter your country.', onay: 'Tick the box to continue.' },
    ozet: function (n) { return n > 1 ? n + ' fields need a fix.' : 'One field needs a fix.'; },
    gonder: 'Opening the payment page…'
  } : {
    plan: { basic: 'Basic', pro: 'Pro', test: 'Test (1 TL)' },
    donem: { aylik: 'Aylık', yillik: 'Yıllık' },
    yenile: { aylik: 'Her ay aynı kartla otomatik yenilenir. Ayarlar › Plan ve kullanım’dan istediğin zaman iptal edebilirsin.', yillik: 'Her yıl aynı kartla otomatik yenilenir. Ayarlar › Plan ve kullanım’dan istediğin zaman iptal edebilirsin.' },
    kdv: ' (KDV dahil)',
    test: 'Test ödemesi: 1 TL, aylık. Denemeden sonra Ayarlar’dan iptal et.',
    hata: { ad: 'Adını yaz.', soyad: 'Soyadını yaz.', tel: 'Cep telefonunu 05xx xxx xx xx biçiminde yaz.', telTr: 'Cep telefonunu 05xx xxx xx xx biçiminde yaz.', tckn: 'T.C. kimlik numarası 11 hanedir. Yoksa boş bırak.', vkn: 'Vergi numarası 10 hanedir.', adres: 'Fatura adresini eksiksiz yaz.', sehir: 'Şehri yaz.', ulke: 'Ülkeyi yaz.', onay: 'Devam etmek için kutuyu işaretle.' },
    ozet: function (n) { return n > 1 ? 'Formda düzeltilmesi gereken ' + n + ' alan var.' : 'Formda düzeltilmesi gereken 1 alan var.'; },
    gonder: 'Ödeme sayfası açılıyor…'
  };
  var $ = function (id) { return d.getElementById(id); };
  var durumEl = $('od-durum'), kapaliEl = $('od-kapali'), aktifEl = $('od-aktif'), dogrulaEl = $('od-dogrula'), formHata = $('od-hata');
  var btn = f.querySelector('[type="submit"]'), btnMetin = btn ? btn.textContent : '';
  var PARA = EN ? 'usd' : 'try', DURUM = null, UYE = null, SECIM = null;

  function tokenAl() {
    var r = null;
    ['sessionStorage', 'localStorage'].some(function (k) {
      try { var v = window[k].getItem('smc-oturum') || ''; if (v.charAt(0) === '{') v = JSON.parse(v).token; if (typeof v === 'string' && TOKEN_RE.test(v)) { r = v; return true; } } catch (e) {}
      return false;
    });
    return r;
  }
  function testModu() { try { return localStorage.getItem('smc_odeme_test') === '1'; } catch (e) { return false; } }
  function tutar(n) { return PARA === 'usd' ? '$' + n.toLocaleString('en-US') : n.toLocaleString('tr-TR') + ' TL'; }
  function goster(el, ac) { if (el) el.hidden = !ac; }

  /* Seçim: sorgu > fiyat sayfasının bıraktığı seçim > Basic aylık */
  function secimOku() {
    var q = new URLSearchParams(location.search), s = {};
    try { s = JSON.parse(sessionStorage.getItem('smc-odeme-sec') || '{}') || {}; sessionStorage.removeItem('smc-odeme-sec'); } catch (e) { s = {}; }
    var plan = q.get('plan') || s.plan, donem = q.get('donem') || s.donem;
    return { plan: /^(basic|pro|test)$/.test(plan || '') ? plan : 'basic', donem: /^(aylik|yillik)$/.test(donem || '') ? donem : 'aylik' };
  }
  function sec(ad, v) { var r = f.querySelector('input[name="' + ad + '"][value="' + v + '"]'); if (r) r.checked = true; }
  function secili(ad) { var r = f.querySelector('input[name="' + ad + '"]:checked'); return r ? r.value : ''; }

  function ozetYaz() {
    var plan = secili('plan') || 'basic', donem = plan === 'test' ? 'aylik' : (secili('donem') || 'aylik');
    var dg = $('od-donem-grup'); if (dg) dg.disabled = plan === 'test';
    $('oz-plan').textContent = T.plan[plan];
    $('oz-donem').textContent = T.donem[donem];
    $('oz-tutar').textContent = plan === 'test' ? '1 TL' : tutar(FIYAT[PARA][plan][donem]) + T.kdv;
    $('oz-yenile').textContent = plan === 'test' ? T.test : T.yenile[donem];
  }

  /* Abonelik yeni satın almayı engeller mi (sunucudaki ENGEL_SQL ile aynı): aktif, ya da dönemi süren iptal/ödenmedi */
  function engel(a) {
    if (!a) return false;
    if (a.durum === 'aktif') return true;
    if ((a.durum === 'iptal' || a.durum === 'odenmedi') && a.donem_bitis) {
      var t = Date.parse(String(a.donem_bitis).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(a.donem_bitis) ? '' : 'Z'));
      return !isNaN(t) && t > Date.now();
    }
    return false;
  }

  function kur() {
    if (!DURUM) return;
    goster(durumEl, false);
    if (!DURUM.ok || !DURUM.acik || !(DURUM.para || []).length) { goster(kapaliEl, true); return; }
    PARA = EN && DURUM.para.indexOf('usd') >= 0 ? 'usd' : 'try';
    if (DURUM.para.indexOf(PARA) < 0) { goster(kapaliEl, true); return; }
    var ab = DURUM.abonelik || (UYE && UYE.abonelik);
    if (engel(ab)) { f.hidden = true; goster(aktifEl, true); return; }
    f.elements.para.value = PARA;
    var ul = $('od-ulke-k'); if (ul) { ul.hidden = PARA !== 'usd'; f.elements.ulke.disabled = PARA !== 'usd'; }
    var tp = $('od-tel-ipucu'); if (tp && PARA !== 'usd' && tp.getAttribute('data-tr')) tp.textContent = tp.getAttribute('data-tr');
    var test = testModu() && DURUM.test;
    f.elements.test.disabled = !test;
    var tk = $('od-plan-test-k'); if (tk) tk.hidden = !(test && UYE && UYE.admin === true);
    if (!SECIM) { SECIM = secimOku(); sec('plan', SECIM.plan === 'test' ? 'basic' : SECIM.plan); sec('donem', SECIM.donem); }
    if (SECIM.plan === 'test' && tk && !tk.hidden) sec('plan', 'test');
    if (secili('plan') === 'test' && (!tk || tk.hidden)) sec('plan', 'basic');
    ozetYaz();
    f.hidden = false;
  }

  function uyeYaz(u) {
    if (!u || UYE) return;
    UYE = u;
    var ep = $('od-eposta'); if (ep) ep.value = u.email || '';
    var ad = String(u.name || '').trim().split(/\s+/), soy = ad.length > 1 ? ad.pop() : '';
    if (!f.elements.ad.value) f.elements.ad.value = ad.join(' ');
    if (!f.elements.soyad.value) f.elements.soyad.value = soy;
    if (u.email_verified === false) { goster(dogrulaEl, true); if (btn) btn.disabled = true; }
    kur();
  }

  /* ---- doğrulama (sunucudaki faturaOku ile aynı kurallar) ---- */
  function alanHata(el, metin) {
    var k = el.closest('.alan-k'), p = k && k.querySelector('.alan-hata');
    if (p) p.textContent = metin || '';
    if (metin) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  function dogrula() {
    var e = f.elements, h = [];
    var tel = String(e.tel.value || '').replace(/[^\d+]/g, '');
    if (/^0?5\d{9}$/.test(tel)) tel = '+90' + tel.replace(/^0/, ''); else if (/^905\d{9}$/.test(tel)) tel = '+' + tel; else if (/^00\d{8,15}$/.test(tel)) tel = '+' + tel.slice(2);
    var tckn = String(e.tckn.value || '').replace(/\D/g, ''), vkn = String(e.vkn.value || '').replace(/\D/g, '');
    var kontrol = [
      [e.ad, e.ad.value.trim().length >= 2, T.hata.ad],
      [e.soyad, e.soyad.value.trim().length >= 2, T.hata.soyad],
      [e.tel, /^\+905\d{9}$/.test(tel) || (PARA === 'usd' && /^\+[1-9]\d{7,14}$/.test(tel)), PARA === 'usd' ? T.hata.tel : T.hata.telTr],
      [e.tckn, !tckn || /^\d{11}$/.test(tckn), T.hata.tckn],
      [e.vkn, !vkn || /^\d{10}$/.test(vkn), T.hata.vkn],
      [e.adres, e.adres.value.trim().length >= 10, T.hata.adres],
      [e.sehir, e.sehir.value.trim().length >= 2, T.hata.sehir],
      [e.onbilgi, e.onbilgi.checked, T.hata.onay],
      [e.mesafeli, e.mesafeli.checked, T.hata.onay]
    ];
    if (PARA === 'usd' && e.ulke && !e.ulke.disabled) kontrol.push([e.ulke, !e.ulke.value.trim() || e.ulke.value.trim().length >= 2, T.hata.ulke]);
    kontrol.forEach(function (k) { alanHata(k[0], k[1] ? '' : k[2]); if (!k[1]) h.push(k[0]); });
    return h;
  }

  f.addEventListener('change', function (ev) { var n = ev.target && ev.target.name; if (n === 'plan' || n === 'donem') ozetYaz(); });
  f.addEventListener('input', function (ev) { var el = ev.target; if (el && el.getAttribute('aria-invalid') === 'true') alanHata(el, ''); });
  f.addEventListener('submit', function (ev) {
    var h = dogrula();
    if (h.length) { ev.preventDefault(); formHata.textContent = T.ozet(h.length); formHata.hidden = false; h[0].focus(); return; }
    var tok = tokenAl();
    if (!tok) { ev.preventDefault(); location.reload(); return; }
    formHata.hidden = true; formHata.textContent = '';
    /* Hedef burada yazılır: panel kiti lint'i HTML'de dış action'a izin vermez (dis-kaynak, §0) */
    f.setAttribute('action', API + '/odeme/sayfa');
    f.elements.access_token.value = tok;
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = T.gonder; }
  });
  /* Geri tuşuyla (bfcache) dönülünce düğme yeniden kullanılabilir; belirteç sayfada kalmaz */
  window.addEventListener('pageshow', function () {
    if (f.elements.access_token) f.elements.access_token.value = '';
    if (btn && btn.getAttribute('aria-busy') === 'true') { btn.removeAttribute('aria-busy'); btn.disabled = !!(UYE && UYE.email_verified === false); btn.textContent = btnMetin; }
  });

  if (window.smcUye) uyeYaz(window.smcUye);
  d.addEventListener('smc-uye', function (e) { uyeYaz(e.detail); });

  var tok = tokenAl(), url = API + '/odeme/durum' + (testModu() ? '?test=1' : '');
  var opt = { credentials: 'omit', cache: 'no-store' };
  if (tok) opt.headers = { Authorization: 'Bearer ' + tok };
  fetch(url, opt).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok ? j : { ok: false }; }); })
    .catch(function () { return { ok: false }; })
    .then(function (j) { DURUM = j || { ok: false }; if (durumEl) durumEl.removeAttribute('aria-busy'); kur(); });
})();
