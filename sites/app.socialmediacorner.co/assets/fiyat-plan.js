/* Planlar sayfası: Aylık/Yıllık seçici. JS yoksa seçici gizli kalır; aylık fiyat ve aylık "Satın al" bağlantısı görünür.
   Ödeme (progressive enhancement): GET /odeme/durum acik:true ve sayfanın para birimi (TR try, EN usd) varsa Basic/Pro
   "Satın al" bağlantıları /odeme?plan=..&donem=.. (EN /en/checkout?...) olur; tıklamada seçim sessionStorage
   'smc-odeme-sec'e de yazılır (giriş yönlendirmesi sorguyu düşürür, odeme.js oradan okur). Hata, zaman aşımı ya da
   kapalı ödemede HTML'deki iletişim bağlantısı olduğu gibi kalır.
   fyux8: seçici hazır işareti (data-hazir; yoksa FC gizler), dönem duyurusu (gizli role=status, metin HTML'de data-ay/data-yil),
   telefonda (≤560) karşılaştırma kapalı açılır, tablo yalnız gerçekten kayarken sekme durağı + bölge adı alır,
   /odeme/durum beklenirken "Satın al" tıklaması en çok 1,5 sn yanıtı bekler (hedef adresler aynı); beklerken dönem değişirse
   bekleme biter (gizlenen dönemin adresine gidilmez), odaktaki tablo kabı durağını odak çıkınca kaybeder.
   fyux9: üyenin kendi planı kartında "Şu anki planın" rozeti, abonede "Planını yönet" (aşağıda "üyeyi tanı"). */
(function () {
  var d = document;
  var gruplar = d.querySelectorAll('[data-pl-donem]');
  var duyuru = d.querySelector('[data-pl-duyuru]');
  var secili = null;
  var donemDegisti = null; /* ödeme bölümü bağlar: beklenen "Satın al" gizlenince bekleme biter */
  [].forEach.call(d.querySelectorAll('[data-pl-donem] [data-secim]'), function (b) {
    if (b.getAttribute('aria-pressed') === 'true') secili = b.getAttribute('data-secim');
  });
  var sec = function (v) {
    [].forEach.call(d.querySelectorAll('[data-donem]'), function (el) { el.hidden = el.getAttribute('data-donem') !== v; });
    [].forEach.call(d.querySelectorAll('[data-pl-donem] [data-secim]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-secim') === v)); });
    /* HI-12: yalnız dönem değişince bir kez duyurulur; tutar okunmaz */
    if (v !== secili && duyuru) duyuru.textContent = duyuru.getAttribute('data-' + v) || '';
    if (v !== secili && donemDegisti) donemDegisti();
    secili = v;
  };
  [].forEach.call(gruplar, function (g) {
    g.hidden = false;
    g.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-secim]') : null;
      if (b) sec(b.getAttribute('data-secim'));
    });
    g.setAttribute('data-hazir', '');
  });

  /* ---- karşılaştırma tablosu (OZ-3, HI-11) ---- */
  var kars = d.querySelector('[data-pl-karsilastir]');
  if (kars && typeof matchMedia === 'function' && matchMedia('(max-width:560px)').matches) kars.removeAttribute('open');
  var kaydir = d.querySelector('[data-pl-kaydir]');
  var durakVar = null;
  function durak() {
    var v = kaydir.scrollWidth > kaydir.clientWidth + 1;
    if (v === durakVar) return;
    if (!v && d.activeElement === kaydir) {
      /* odaktaki kap durağını hemen kaybederse odak gövdeye düşer: odak çıkınca yeniden ölçülür */
      durakVar = null;
      kaydir.addEventListener('blur', durak, { once: true });
      return;
    }
    durakVar = v;
    if (v) {
      kaydir.setAttribute('tabindex', '0');
      kaydir.setAttribute('role', 'region');
      kaydir.setAttribute('aria-label', kaydir.getAttribute('data-ad') || '');
    } else {
      kaydir.removeAttribute('tabindex');
      kaydir.removeAttribute('role');
      kaydir.removeAttribute('aria-label');
    }
  }
  if (kaydir) {
    durak();
    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(durak);
      ro.observe(kaydir);
      var tablo = kaydir.querySelector('table');
      if (tablo) ro.observe(tablo);
    }
  }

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

  /* ---- fyux9 (OZ-5, UX-12): üyeyi tanı. Veri ust-hesap.js'in /auth/me'si (window.smcUye + 'smc-uye'); ek istek yok,
     /odeme/durum credentials:'omit' kalır. Üyenin planı Basic/Pro ve aboneliği yeni satın almayı engelliyorsa (odeme.js
     engel() ile aynı kural) o kartta nötr rozet "Şu anki planın" + btn-cizgi "Planını yönet" (Ayarlar › Plan sekmesi); kartın
     amber "Satın al"ı varsa tek amber yalnız üst plana (Basic → Pro) geçer; alt plana inen "Satın al" btn-cizgi kalır (ödeme
     engeli yüzünden sonuç vermez). Kaldırılan "Satın al" odaktaysa odak "Planını yönet"e geçer. Abonelik satırı olmayan (elle
     verilmiş) Basic/Pro/Enterprise üyede yalnız rozet (ödeme engeli K8). Pro kartında "Önerilen" işareti rozete yer bırakır.
     Deneme ve misafirde hiçbir şey değişmez; öteki kartın "Satın al"ı (adres, metin) K7'ye kadar aynı. ---- */
  var PLAN_KART = { basic: 'pl-basic', pro: 'pl-pro', enterprise: 'pl-enterprise' };
  var PLAN_SIRA = { basic: 1, pro: 2 };
  var uyeTanindi = false;
  function engel(a) {
    if (!a || typeof a !== 'object') return false;
    if (a.durum === 'aktif') return true;
    if ((a.durum === 'iptal' || a.durum === 'odenmedi') && a.donem_bitis) {
      var t = Date.parse(String(a.donem_bitis).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(a.donem_bitis) ? '' : 'Z'));
      return !isNaN(t) && t > Date.now();
    }
    return false;
  }
  function uyeTani(u) {
    if (uyeTanindi || !u || typeof u !== 'object') return;
    var id = PLAN_KART[u.plan], h = id ? d.querySelector('h2#' + id) : null, kart = h && h.closest ? h.closest('.pl-kart') : null;
    if (!kart) return;
    uyeTanindi = true;
    var isaret = kart.querySelector('.pl-isaret');
    if (isaret) isaret.hidden = true;
    var rozet = d.createElement('span');
    rozet.className = 'ck-rozet pl-simdiki';
    rozet.textContent = EN ? 'Your current plan' : 'Şu anki planın';
    h.parentNode.insertBefore(rozet, h.nextSibling);
    if (u.plan === 'enterprise' || !engel(u.abonelik)) return;
    var eylem = kart.querySelector('.pl-eylem'), eski = [].slice.call(kart.querySelectorAll('a[data-donem]'));
    if (!eylem || !eski.length) return;
    var yonet = d.createElement('a');
    yonet.className = 'btn btn-cizgi';
    yonet.setAttribute('href', EN ? '/en/hesap/settings?sekme=plan' : '/hesap/ayarlar?sekme=plan');
    yonet.textContent = EN ? 'Manage your plan' : 'Planını yönet';
    eylem.insertBefore(yonet, eski[0]);
    var amber = false, odakta = eski.indexOf(d.activeElement) >= 0;
    eski.forEach(function (a) {
      if (a.classList.contains('btn-ana')) amber = true;
      if (bekleyen && bekleyen.a === a) bekleIptal();
      a.parentNode.removeChild(a);
    });
    if (odakta) yonet.focus();
    liste = liste.filter(function (o) { return eski.indexOf(o.a) < 0; });
    if (amber) liste.forEach(function (o) {
      if (PLAN_SIRA[o.plan] > PLAN_SIRA[u.plan]) { o.a.classList.remove('btn-cizgi'); o.a.classList.add('btn-ana'); }
    });
  }
  var pen = d.defaultView;
  if (pen && pen.smcUye) uyeTani(pen.smcUye);
  if (d.addEventListener) d.addEventListener('smc-uye', function (e) { uyeTani(e && e.detail); });

  if (!liste.length || typeof fetch !== 'function') return;
  var testModu = false;
  try { testModu = localStorage.getItem('smc_odeme_test') === '1'; } catch (e) {}
  var mb = d.querySelector('meta[name="api-base"]');
  var API = ((mb && mb.content) || 'https://api.socialmediacorner.co').replace(/\/+$/, '');
  var ac = typeof AbortController === 'function' ? new AbortController() : null;
  var opt = { credentials: 'omit', cache: 'no-store' };
  if (ac) opt.signal = ac.signal;
  var sure = setTimeout(function () { if (ac) ac.abort(); }, 6000);

  /* HI-9: yanıt gelmeden "Satın al"a basılırsa iletişim formuna gitmeden yanıt en çok BEKLE ms beklenir; ödeme açıksa /odeme?..
     (EN /en/checkout?..), değilse ya da süre dolarsa bugünkü iletişim adresi. Değiştirici tuşlu/orta tık dokunulmadan geçer. */
  var BEKLE = 1500;
  var durum = 'bekle'; /* bekle | acik | kapali */
  var bekleyen = null, bekleSure = null;
  function yaz(o) {
    try { sessionStorage.setItem('smc-odeme-sec', JSON.stringify({ plan: o.plan, donem: o.donem })); } catch (e) {}
  }
  function git(o) {
    if (durum === 'acik') yaz(o);
    location.assign(o.a.getAttribute('href'));
  }
  function bekleIptal() {
    clearTimeout(bekleSure); bekleSure = null;
    if (bekleyen) { bekleyen.a.removeAttribute('aria-busy'); bekleyen = null; }
  }
  donemDegisti = function () { if (bekleyen && bekleyen.a.hidden) bekleIptal(); };
  function bekleBitir() {
    clearTimeout(bekleSure); bekleSure = null;
    if (!bekleyen) return;
    var o = bekleyen; bekleyen = null;
    git(o);
  }
  liste.forEach(function (o) {
    o.a.addEventListener('click', function (e) {
      if (durum === 'acik') { yaz(o); return; }
      if (durum !== 'bekle' || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (bekleyen && bekleyen !== o) bekleyen.a.removeAttribute('aria-busy');
      bekleyen = o;
      o.a.setAttribute('aria-busy', 'true');
      if (!bekleSure) bekleSure = setTimeout(bekleBitir, BEKLE);
    });
  });
  /* geri tuşuyla önbellekten dönülürse meşgul görünüm kalmaz (kit aria-busy bağlantıda tıklamayı durdurur) */
  if (pen && pen.addEventListener) pen.addEventListener('pageshow', function () {
    liste.forEach(function (o) { o.a.removeAttribute('aria-busy'); });
  });

  function bagla(j) {
    if (!j || j.ok !== true || j.acik !== true || !Array.isArray(j.para) || j.para.indexOf(PARA) < 0) return false;
    var yol = EN ? '/en/checkout' : '/odeme';
    liste.forEach(function (o) {
      o.a.setAttribute('href', yol + '?plan=' + o.plan + '&donem=' + o.donem);
      o.a.setAttribute('data-odeme', o.plan + '_' + o.donem);
    });
    return true;
  }
  function sonuc(j) {
    clearTimeout(sure);
    if (durum !== 'bekle') return;
    durum = bagla(j) ? 'acik' : 'kapali';
    if (bekleyen) bekleBitir();
  }

  fetch(API + '/odeme/durum' + (testModu ? '?test=1' : ''), opt)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(sonuc)
    .catch(function () { sonuc(null); });
})();
