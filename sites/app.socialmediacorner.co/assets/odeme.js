/* Ödeme sayfası (odeme.html, en/checkout.html): plan ve dönem seçimi, fatura formu, iki sözleşme onayı.
   "Ödemeye geç" formu https://api.socialmediacorner.co/odeme/sayfa adresine POST eder; iyzico ödeme formu sunucunun
   döndürdüğü sayfada açılır (kart bilgisi bu sayfaya hiç gelmez). Seçim ?plan=basic|pro&donem=aylik|yillik ile ya da
   fiyat sayfasının sessionStorage'a bıraktığı 'smc-odeme-sec' ile gelir (giriş yönlendirmesi sorguyu düşürür).
   Ödeme kapalıysa (GET /odeme/durum 503 ya da acik:false) form gizli kalır, iletişim notu görünür.
   CSP: innerHTML yok, metin textContent ile. Fiyatlar fiyat sayfalarıyla aynı (iyzico-fiyat.test.mjs denetler).
   F18-14: ?urun=paket&paket=vr_tekli|vr_besli|vp_tekli|vp_uclu → tek seferlik Viral paketi (POST /odeme/paket);
   ?urun=ek → aylık Viral ek paketi (POST /odeme/sayfa, plan=viral). Bu iki kipte ana plan aboneliği engel değildir.
   Kayıtlı fatura (GET /odeme/durum fatura_kayitli) varsa "Kayıtlı fatura bilgilerimi kullan" ile alanlar atlanır. */
(function () {
  'use strict';
  var d = document, f = d.getElementById('f-odeme');
  if (!f) return;
  var EN = d.documentElement.lang === 'en';
  var mb = d.querySelector('meta[name="api-base"]');
  var API = ((mb && mb.content) || 'https://api.socialmediacorner.co').replace(/\/+$/, '');
  var TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
  var FIYAT = {"try":{"basic":{"aylik":1799,"yillik":18566},"pro":{"aylik":3299,"yillik":34046}},"usd":{"basic":{"aylik":39,"yillik":402},"pro":{"aylik":79,"yillik":815}}};
  /* F18-14: worker PAKET_KATALOG / VIRAL_EK ile aynı (odeme-davranis.test.mjs denetler) */
  var PAKET = {"vr_tekli":{"adet":1,"tl":299,"usd":7},"vr_besli":{"adet":5,"tl":1099,"usd":25},"vp_tekli":{"adet":1,"tl":899,"usd":19},"vp_uclu":{"adet":3,"tl":2299,"usd":49},"vr_test":{"adet":1,"tl":1,"usd":null}};
  var EK = {"adet":5,"tl":1099,"usd":25};
  var T = EN ? {
    plan: { basic: 'Basic', pro: 'Pro', test: 'Test (1 TL)' },
    donem: { aylik: 'Monthly', yillik: 'Yearly' },
    yenile: { aylik: 'Renews every month with the same card. Cancel anytime in Settings › Plan and usage.', yillik: 'Renews every year with the same card. Cancel anytime in Settings › Plan and usage.' },
    kdv: ' (VAT included)',
    test: 'Test charge: 1 TL, monthly. Cancel it in Settings after the check.',
    hata: { ad: 'Enter your first name.', soyad: 'Enter your last name.', tel: 'Enter your mobile number with the country code, e.g. +44 7700 900123.', telTr: 'Enter a Turkish mobile number, e.g. 0532 123 45 67.', tckn: 'The ID number has 11 digits. Leave it empty if you don’t have one.', vkn: 'The tax number has 10 digits.', adres: 'Write your full billing address.', sehir: 'Enter your city.', ulke: 'Enter your country.', onay: 'Tick the box to continue.' },
    ozet: function (n) { return n > 1 ? n + ' fields need a fix.' : 'One field needs a fix.'; },
    gonder: 'Opening the payment page…',
    baslik: { paket: 'Viral pack', ek: 'Viral add-on' },
    dt: { plan: 'Plan', donem: 'Period', paket: 'Pack', sure: 'Validity' },
    paket: { vr_tekli: 'Viral · single video', vr_besli: 'Viral · 5-pack', vp_tekli: 'Viral Pro · single video', vp_uclu: 'Viral Pro · 3-pack', vr_test: 'Test (1 TL)' },
    tekSefer: 'One-time · valid for 12 months',
    paketNot: 'One-time payment, not a subscription. Your Viral credits are added as soon as the payment goes through.',
    ekAd: 'Viral add-on · 5 Viral videos every month',
    ay: '/month',
    ekNot: 'Unused videos don’t roll over. Renews every month with the same card; cancel anytime in Settings › Plan and usage.',
    altPaket: 'Payments are processed securely by iyzico. This is a one-time payment and does not renew.',
    vkn: 'Tax no.', tckn: 'ID no.'
  } : {
    plan: { basic: 'Basic', pro: 'Pro', test: 'Test (1 TL)' },
    donem: { aylik: 'Aylık', yillik: 'Yıllık' },
    yenile: { aylik: 'Her ay aynı kartla otomatik yenilenir. Ayarlar › Plan ve kullanım’dan istediğin zaman iptal edebilirsin.', yillik: 'Her yıl aynı kartla otomatik yenilenir. Ayarlar › Plan ve kullanım’dan istediğin zaman iptal edebilirsin.' },
    kdv: ' (KDV dahil)',
    test: 'Test ödemesi: 1 TL, aylık. Denemeden sonra Ayarlar’dan iptal et.',
    hata: { ad: 'Adını yaz.', soyad: 'Soyadını yaz.', tel: 'Cep telefonunu 05xx xxx xx xx biçiminde yaz.', telTr: 'Cep telefonunu 05xx xxx xx xx biçiminde yaz.', tckn: 'T.C. kimlik numarası 11 hanedir. Yoksa boş bırak.', vkn: 'Vergi numarası 10 hanedir.', adres: 'Fatura adresini eksiksiz yaz.', sehir: 'Şehri yaz.', ulke: 'Ülkeyi yaz.', onay: 'Devam etmek için kutuyu işaretle.' },
    ozet: function (n) { return n > 1 ? 'Formda düzeltilmesi gereken ' + n + ' alan var.' : 'Formda düzeltilmesi gereken 1 alan var.'; },
    gonder: 'Ödeme sayfası açılıyor…',
    baslik: { paket: 'Viral paketi', ek: 'Viral ek paketi' },
    dt: { plan: 'Plan', donem: 'Dönem', paket: 'Paket', sure: 'Geçerlilik' },
    paket: { vr_tekli: 'Viral · tek video', vr_besli: 'Viral · 5’li paket', vp_tekli: 'Viral Pro · tek video', vp_uclu: 'Viral Pro · 3’lü paket', vr_test: 'Test (1 TL)' },
    tekSefer: 'Tek seferlik · 12 ay geçerli',
    paketNot: 'Tek seferlik ödeme, abonelik değildir. Viral hakların ödeme anında tanımlanır.',
    ekAd: 'Viral ek paket · her ay 5 Viral video',
    ay: '/ay',
    ekNot: 'Kullanılmayan hak sonraki aya geçmez. Her ay aynı kartla yenilenir; Ayarlar › Plan ve kullanım’dan istediğin zaman iptal edebilirsin.',
    altPaket: 'Ödeme iyzico güvencesiyle alınır. Tek seferlik ödemedir, yenilenmez.',
    vkn: 'VKN', tckn: 'TCKN'
  };
  var $ = function (id) { return d.getElementById(id); };
  var durumEl = $('od-durum'), kapaliEl = $('od-kapali'), aktifEl = $('od-aktif'), dogrulaEl = $('od-dogrula'), formHata = $('od-hata');
  var btn = f.querySelector('[type="submit"]'), btnMetin = btn ? btn.textContent : '';
  /* TEST: test modu (localStorage) + sunucu test:true. Sandbox anahtarıyla sunucu test=1'siz her POST'u 503'le reddeder;
     bu yüzden test modunda üç kipte de test=1 gider (sunucuda yalnız vr_test / test planı kapısını açar, fiyatı değiştirmez). */
  var PARA = EN ? 'usd' : 'try', DURUM = null, UYE = null, SECIM = null, PAKET_ILK = true, TEST = false;
  var baslikEl = $('h-od-plan'), baslikIlk = baslikEl ? baslikEl.textContent : '';
  var altEl = $('od-alt-not'), altIlk = altEl ? altEl.textContent : '';
  var FATURA_AD = ['ad', 'soyad', 'tel', 'tckn', 'firma', 'vkn', 'vergi_dairesi', 'adres', 'sehir'];
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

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
    var plan = q.get('plan') || s.plan, donem = q.get('donem') || s.donem, urun = q.get('urun') || s.urun, paket = q.get('paket') || s.paket;
    return {
      plan: /^(basic|pro|test)$/.test(plan || '') ? plan : 'basic', donem: /^(aylik|yillik)$/.test(donem || '') ? donem : 'aylik',
      urun: /^(paket|ek)$/.test(urun || '') ? urun : 'plan', paket: typeof paket === 'string' && has(PAKET, paket) ? paket : ''
    };
  }
  function sec(ad, v) { var r = f.querySelector('input[name="' + ad + '"][value="' + v + '"]'); if (r) r.checked = true; }
  function secili(ad) { var r = f.querySelector('input[name="' + ad + '"]:checked'); return r ? r.value : ''; }

  function urun() { return SECIM ? SECIM.urun : 'plan'; }
  function pkKap(k) {
    return { vr_tekli: $('od-pk-vr-tekli'), vr_besli: $('od-pk-vr-besli'), vp_tekli: $('od-pk-vp-tekli'), vp_uclu: $('od-pk-vp-uclu'), vr_test: $('od-pk-vr-test') }[k] || null;
  }
  function yaz(id, v) { var el = $(id); if (el) el.textContent = v; }

  function ozetYaz() {
    var u = urun();
    yaz('oz-plan-e', u === 'plan' ? T.dt.plan : T.dt.paket);
    yaz('oz-donem-e', u === 'paket' ? T.dt.sure : T.dt.donem);
    if (u === 'paket') {
      var k = secili('paket'), p = has(PAKET, k) ? PAKET[k] : null;
      f.elements.test.disabled = !TEST;
      yaz('oz-plan', p ? T.paket[k] : '');
      yaz('oz-donem', T.tekSefer);
      yaz('oz-tutar', !p ? '' : k === 'vr_test' ? '1 TL' : tutar(p[PARA === 'usd' ? 'usd' : 'tl']) + T.kdv);
      yaz('oz-yenile', T.paketNot);
      return;
    }
    if (u === 'ek') {
      yaz('oz-plan', T.ekAd);
      yaz('oz-donem', T.donem.aylik);
      yaz('oz-tutar', tutar(EK[PARA === 'usd' ? 'usd' : 'tl']) + T.ay + T.kdv);
      yaz('oz-yenile', T.ekNot);
      return;
    }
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

  function kapat(el) { f.hidden = true; goster(el, true); }

  /* Kayıtlı fatura: kutu işaretliyken fatura alanları gizli ve kapalı (gönderilmez), sunucu son faturayı kullanır */
  function kayitliMi() { var cb = $('od-kayitli'); return !!(cb && !cb.disabled && cb.checked); }
  function kayitliOzet(k) {
    var p = [[k.ad, k.soyad].filter(Boolean).join(' '), k.firma, k.adres_kisa, k.sehir, PARA === 'usd' ? k.ulke : ''].map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    if (k.vkn_son4) p.push(T.vkn + ' …' + k.vkn_son4); else if (k.tckn_son4) p.push(T.tckn + ' …' + k.tckn_son4);
    return p.join(' · ');
  }
  function faturaAlanlari() {
    var k = kayitliMi(), w = $('od-fatura-alan'), e = f.elements;
    goster(w, !k);
    FATURA_AD.forEach(function (n) { if (e[n]) e[n].disabled = k; });
    if (e.ulke) e.ulke.disabled = k || PARA !== 'usd';
  }
  function kayitliKur() {
    var kk = $('od-kayitli-k'), cb = $('od-kayitli'), k = DURUM && DURUM.fatura_kayitli;
    if (!kk || !cb) return;
    var var_ = !!(k && typeof k === 'object' && k.ad);
    if (var_ && cb.disabled) { cb.disabled = false; cb.checked = true; }
    if (!var_) { cb.checked = false; cb.disabled = true; }
    kk.hidden = !var_;
    yaz('od-kayitli-ozet', var_ ? kayitliOzet(k) : '');
    faturaAlanlari();
  }

  function kipKur(u) {
    var pg = $('od-plan-grup'), dg = $('od-donem-grup'), kg = $('od-paket-grup'), ep = $('od-ek-plan');
    if (pg) { pg.hidden = u !== 'plan'; pg.disabled = u !== 'plan'; }
    if (dg && u !== 'plan') { dg.hidden = true; dg.disabled = true; }
    if (kg) { kg.hidden = u !== 'paket'; kg.disabled = u !== 'paket'; }
    if (ep) ep.disabled = u !== 'ek';
    if (baslikEl) baslikEl.textContent = u === 'plan' ? baslikIlk : T.baslik[u];
    if (altEl) altEl.textContent = u === 'paket' ? T.altPaket : altIlk;
  }

  /* Paket kipi: yalnız sunucunun satılabilir dediği paketler (vp Pro görünürlüğüne bağlı; vr_test yalnız yönetici + test modu, TL) */
  function paketKur(testAcik) {
    var pk = DURUM.paket || {}, izin = (pk.paketler || []).map(function (p) { return p && p.anahtar; }), gor = [];
    var yon = !!(testAcik && pk.test && UYE && UYE.admin === true && PARA === 'try');
    Object.keys(PAKET).forEach(function (k) {
      var ok = izin.indexOf(k) >= 0 && (k === 'vr_test' ? yon : PAKET[k][PARA === 'usd' ? 'usd' : 'tl'] != null);
      var el = pkKap(k); if (el) el.hidden = !ok;
      var r = f.querySelector('input[name="paket"][value="' + k + '"]'); if (r) r.disabled = !ok;
      if (ok) gor.push(k);
    });
    if (!gor.length) return false;
    var cur = secili('paket');
    if (PAKET_ILK && gor.indexOf(SECIM.paket) >= 0) sec('paket', SECIM.paket);
    else if (gor.indexOf(cur) < 0) sec('paket', gor[0]);
    PAKET_ILK = false;
    return true;
  }

  function kur() {
    if (!DURUM) return;
    goster(durumEl, false);
    if (!DURUM.ok || !DURUM.acik || !(DURUM.para || []).length) { goster(kapaliEl, true); return; }
    PARA = EN && DURUM.para.indexOf('usd') >= 0 ? 'usd' : 'try';
    if (DURUM.para.indexOf(PARA) < 0) { goster(kapaliEl, true); return; }
    if (!SECIM) SECIM = secimOku();
    var u = SECIM.urun;
    if (u === 'ek') {
      var ve = DURUM.viral_ek || {}, vp = ve.para || [];
      if (engel(ve.abonelik)) { kapat($('od-ek-aktif')); return; }
      if (vp.indexOf(PARA) < 0 && vp.length) PARA = vp[0];
      if (!ve.acik || vp.indexOf(PARA) < 0) { kapat(kapaliEl); return; }
    } else if (u === 'paket') {
      var pk = DURUM.paket || {};
      if (pk.kilitli) { kapat($('od-paket-kilit')); return; }
      if (!pk.acik) { kapat(kapaliEl); return; }
    } else {
      var ab = DURUM.abonelik || (UYE && UYE.abonelik);
      if (engel(ab)) { kapat(aktifEl); return; }
    }
    f.elements.para.value = PARA;
    var ul = $('od-ulke-k'); if (ul) { ul.hidden = PARA !== 'usd'; f.elements.ulke.disabled = PARA !== 'usd'; }
    var tp = $('od-tel-ipucu'); if (tp && PARA !== 'usd' && tp.getAttribute('data-tr')) tp.textContent = tp.getAttribute('data-tr');
    var test = TEST = !!(testModu() && DURUM.test);
    kipKur(u);
    if (u === 'paket') {
      if (!paketKur(test)) { kapat(kapaliEl); return; }
    } else if (u === 'ek') {
      f.elements.test.disabled = !test;
    } else {
      f.elements.test.disabled = !test;
      var tk = $('od-plan-test-k'); if (tk) tk.hidden = !(test && UYE && UYE.admin === true);
      if (!SECIM.planSecildi) { SECIM.planSecildi = true; sec('plan', SECIM.plan === 'test' ? 'basic' : SECIM.plan); sec('donem', SECIM.donem); }
      if (SECIM.plan === 'test' && tk && !tk.hidden) sec('plan', 'test');
      if (secili('plan') === 'test' && (!tk || tk.hidden)) sec('plan', 'basic');
    }
    kayitliKur();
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
    var kayitli = kayitliMi();
    var kontrol = kayitli ? [] : [
      [e.ad, e.ad.value.trim().length >= 2, T.hata.ad],
      [e.soyad, e.soyad.value.trim().length >= 2, T.hata.soyad],
      [e.tel, /^\+905\d{9}$/.test(tel) || (PARA === 'usd' && /^\+[1-9]\d{7,14}$/.test(tel)), PARA === 'usd' ? T.hata.tel : T.hata.telTr],
      [e.tckn, !tckn || /^\d{11}$/.test(tckn), T.hata.tckn],
      [e.vkn, !vkn || /^\d{10}$/.test(vkn), T.hata.vkn],
      [e.adres, e.adres.value.trim().length >= 10, T.hata.adres],
      [e.sehir, e.sehir.value.trim().length >= 2, T.hata.sehir]
    ];
    kontrol.push([e.onbilgi, e.onbilgi.checked, T.hata.onay], [e.mesafeli, e.mesafeli.checked, T.hata.onay]);
    if (!kayitli && PARA === 'usd' && e.ulke && !e.ulke.disabled) kontrol.push([e.ulke, !e.ulke.value.trim() || e.ulke.value.trim().length >= 2, T.hata.ulke]);
    kontrol.forEach(function (k) { alanHata(k[0], k[1] ? '' : k[2]); if (!k[1]) h.push(k[0]); });
    return h;
  }

  f.addEventListener('change', function (ev) {
    var n = ev.target && ev.target.name;
    if (n === 'plan' || n === 'donem' || n === 'paket') ozetYaz();
    else if (n === 'fatura') faturaAlanlari();
  });
  f.addEventListener('input', function (ev) { var el = ev.target; if (el && el.getAttribute('aria-invalid') === 'true') alanHata(el, ''); });
  f.addEventListener('submit', function (ev) {
    var h = dogrula();
    if (h.length) { ev.preventDefault(); formHata.textContent = T.ozet(h.length); formHata.hidden = false; h[0].focus(); return; }
    var tok = tokenAl();
    if (!tok) { ev.preventDefault(); location.reload(); return; }
    formHata.hidden = true; formHata.textContent = '';
    /* Hedef burada yazılır: panel kiti lint'i HTML'de dış action'a izin vermez (dis-kaynak, §0) */
    /* Tek seferlik paket /odeme/paket'e; plan ve aylık ek paket (plan=viral) abonelik yoluna */
    f.setAttribute('action', API + (urun() === 'paket' ? '/odeme/paket' : '/odeme/sayfa'));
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
