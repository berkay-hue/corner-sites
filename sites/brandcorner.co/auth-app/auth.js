/*
 * Brand Corner — giriş / kayıt / şifremi unuttum / şifre yenile sayfalarının ortak betiği.
 * İş akışı önceki satır içi betiklerle AYNI: aynı uçlar (auth/me, auth/login, auth/register, auth/forgot,
 * auth/reset), aynı gövdeler, aynı yönlendirmeler, BC.save ile aynı token saklama, BC.msg ile aynı hata eşlemesi.
 * Yalnız sunum değişti: alan hataları kit'in ck.alanHata'sı ile alanın altında, sunucu/ağ hataları kutuda.
 * Sayfa türü <body data-sayfa>, dil <html lang> üstünden okunur. style= / el.style kullanılmaz.
 */
(function () {
  'use strict';
  var d = document, BC = window.BC;
  var sayfa = d.body.getAttribute('data-sayfa');
  var dil = (d.documentElement.lang || 'tr').slice(0, 2) === 'en' ? 'en' : 'tr';
  var f = d.getElementById('f');
  if (!BC || !f || !sayfa) return;
  BC.useLang(dil);

  var METIN = {
    oturum: {
      tr: { go: 'Giriş yap', wait: 'Giriş yapılıyor…', rate: 'Çok fazla hatalı deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin.' },
      en: { go: 'Log in', wait: 'Logging in…', rate: 'Too many failed attempts. Please try again in 15 minutes.' }
    },
    uyelik: {
      tr: { go: 'Hesap oluştur', wait: 'Hesap oluşturuluyor…', rate: 'Çok fazla kayıt denemesi yapıldı. Lütfen bir saat sonra tekrar deneyin.' },
      en: { go: 'Create account', wait: 'Creating account…', rate: 'Too many sign-up attempts. Please try again in an hour.' }
    },
    unuttum: {
      tr: { go: 'Sıfırlama linki gönder', wait: 'Gönderiliyor…' },
      en: { go: 'Send reset link', wait: 'Sending…' }
    },
    yenile: {
      tr: { go: 'Şifreyi kaydet', wait: 'Kaydediliyor…' },
      en: { go: 'Save password', wait: 'Saving…' }
    }
  };
  var ARAYUZ = {
    tr: { goster: 'Göster', gizle: 'Gizle', gosterAd: 'Şifreyi göster', gizleAd: 'Şifreyi gizle', giris: 'Giriş yapın', girisYol: '/giris' },
    en: { goster: 'Show', gizle: 'Hide', gosterAd: 'Show password', gizleAd: 'Hide password', giris: 'Log in', girisYol: '/login' }
  };
  var T = {}, A = ARAYUZ[dil], k;
  for (k in METIN[sayfa][dil]) T[k] = METIN[sayfa][dil][k];
  // Eski Worker sürümünde bu uçlar yok (401/404): önceki sayfalardaki eşlemenin aynısı
  if (sayfa === 'unuttum') T.auth = T.unavailable = BC.msg('mail');
  if (sayfa === 'yenile') T.auth = T.unavailable = BC.msg('reset_invalid');

  var b = f.querySelector('[type="submit"]'), m = d.getElementById('m'), el = f.elements;
  var kit = function () { return window.ck; };
  var mesgul = false;

  /* ---------- Hata gösterimi ---------- */
  function alanHata(girdi, metin) {
    if (!girdi) return;
    if (kit() && kit().alanHata) { kit().alanHata(girdi, metin); return; }
    // Kit yüklenemezse aynı kalıp: alanın sonuna p.ck-hata, girdiye aria-invalid + aria-describedby
    var alan = girdi.closest('.ck-alan') || girdi.parentElement, hid = (girdi.id || girdi.name) + '-hata', h = d.getElementById(hid);
    var desc = (girdi.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== hid; });
    if (!metin) {
      girdi.removeAttribute('aria-invalid');
      if (h) h.remove();
      if (desc.length) girdi.setAttribute('aria-describedby', desc.join(' ')); else girdi.removeAttribute('aria-describedby');
      return;
    }
    if (!h) { h = d.createElement('p'); h.className = 'ck-hata'; h.id = hid; alan.appendChild(h); }
    h.textContent = metin;
    girdi.setAttribute('aria-invalid', 'true');
    desc.unshift(hid);
    girdi.setAttribute('aria-describedby', desc.join(' '));
  }
  // Radyo grubu (hesap türü): hata fieldset içinde, fieldset'e bağlı
  function grupHata(fs, metin) {
    if (!fs) return;
    var hid = fs.id + '-hata', h = d.getElementById(hid), ilk = fs.querySelector('input[type="radio"]');
    if (!metin) {
      if (h) h.remove();
      fs.removeAttribute('aria-describedby'); fs.classList.remove('hatali');
      if (ilk) ilk.removeAttribute('aria-invalid');
      return;
    }
    if (!h) { h = d.createElement('p'); h.className = 'ck-hata'; h.id = hid; fs.appendChild(h); }
    h.textContent = metin;
    fs.setAttribute('aria-describedby', hid); fs.classList.add('hatali');
    if (ilk) ilk.setAttribute('aria-invalid', 'true');
  }
  function hatalariTemizle() {
    Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid="true"]'), function (g) {
      if (g.type === 'radio') return;
      alanHata(g, '');
    });
    grupHata(d.getElementById('rol-grup'), '');
  }
  function kutu(metin, girisBag) {
    m.textContent = metin;
    // Aynı e-postayla hesap varsa giriş bağlantısı (önceki davranış)
    if (girisBag) { var a = d.createElement('a'); a.href = A.girisYol; a.textContent = A.giris; m.appendChild(d.createTextNode(' ')); m.appendChild(a); }
  }
  function hazir() { mesgul = false; b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = T.go; }
  function bekle() { mesgul = true; b.disabled = true; b.setAttribute('aria-busy', 'true'); b.textContent = T.wait; }

  // Sunucunun döndürdüğü kod bir alana aitse alanın altında, değilse kutuda gösterilir
  var KOD_ALAN = { name: 'name', email: 'email', password: 'password', consent: 'consent' };
  function fail(metin, kod) {
    hazir();
    var hedef = kod && KOD_ALAN[kod] && el[KOD_ALAN[kod]];
    if (kod === 'role' && d.getElementById('rol-grup')) {
      grupHata(d.getElementById('rol-grup'), metin);
      var r = f.querySelector('input[name="role"]'); if (r) r.focus();
      return;
    }
    if (hedef && hedef.nodeType === 1) { alanHata(hedef, metin); hedef.focus(); return; }
    kutu(metin, kod === 'exists');
  }
  // İstemci denetimi hataları: hepsi birden gösterilir, ilk hatalı alana odaklanılır
  function istemciHatalari(liste) {
    var ilk = null;
    liste.forEach(function (h) {
      if (h.grup) { grupHata(h.grup, h.metin); if (!ilk) ilk = h.grup.querySelector('input'); }
      else { alanHata(h.alan, h.metin); if (!ilk) ilk = h.alan; }
    });
    if (ilk) ilk.focus();
  }

  // Kullanıcı alanı düzeltince o alanın hatası kalkar
  f.addEventListener('input', function (e) { var g = e.target; if (g.getAttribute && g.getAttribute('aria-invalid') === 'true' && g.type !== 'radio') alanHata(g, ''); });
  f.addEventListener('change', function (e) {
    var g = e.target;
    if (g.name === 'role') grupHata(d.getElementById('rol-grup'), '');
    else if (g.getAttribute && g.getAttribute('aria-invalid') === 'true') alanHata(g, '');
  });

  /* ---------- Şifreyi göster / gizle ---------- */
  Array.prototype.forEach.call(f.querySelectorAll('input[type="password"]'), function (g) {
    var kap = d.createElement('div'); kap.className = 'sifre-kutu';
    g.parentNode.insertBefore(kap, g); kap.appendChild(g);
    var t = d.createElement('button');
    t.type = 'button'; t.className = 'ck-btn ck-btn--hayalet ck-btn--b sifre-goster';
    t.setAttribute('aria-controls', g.id); t.setAttribute('aria-pressed', 'false');
    t.setAttribute('aria-label', A.gosterAd); t.textContent = A.goster;
    t.addEventListener('click', function () {
      var acik = g.type === 'password';
      g.type = acik ? 'text' : 'password';
      t.setAttribute('aria-pressed', acik ? 'true' : 'false');
      t.setAttribute('aria-label', acik ? A.gizleAd : A.gosterAd);
      t.textContent = acik ? A.gizle : A.goster;
    });
    kap.appendChild(t);
  });
  // Gönderimden önce şifre alanları yeniden gizlenir (tarayıcı kaydı / ekran görüntüsü için)
  function sifreleriGizle() {
    Array.prototype.forEach.call(f.querySelectorAll('.sifre-kutu'), function (kap) {
      var g = kap.querySelector('input'), t = kap.querySelector('button');
      if (g.type === 'text') t.click();
    });
  }

  /* ---------- Sayfa akışları ---------- */
  function oturumAcikMi() {
    // Açık oturum varsa doğrudan panele geç
    if (BC.token()) BC.call('GET', 'auth/me').then(function () { location.replace('/panel'); }, function () {});
  }

  if (sayfa === 'oturum') {
    oturumAcikMi();
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (mesgul) return;
      hatalariTemizle(); m.textContent = '';
      var email = el.email.value.trim(), pass = el.password.value;
      if (!email || !pass) {
        var eksik = BC.msg('missing'), liste = [];
        if (!email) liste.push({ alan: el.email, metin: eksik });
        if (!pass) liste.push({ alan: el.password, metin: eksik });
        return istemciHatalari(liste);
      }
      sifreleriGizle(); bekle();
      BC.call('POST', 'auth/login', { email: email, password: pass }).then(function (r) {
        if (!r.token) return fail(BC.msg('err'));
        if (!BC.save(r.token, el.remember.checked)) return fail(BC.msg('store'));
        location.href = '/panel';
      }, function (e) { fail(BC.msg(e.code, T), e.code); });
    });
  }

  if (sayfa === 'uyelik') {
    oturumAcikMi();
    // Bot koruması: gizli alan (hp) ve sayfa açılışından gönderime geçen süre (t) sunucuda denetlenir
    var t0 = Date.now();
    // Sitedeki CTA'lar ?role=brand|influencer|agency ile gelir: hesap türü seçili açılır, dil bağlantısı da korur
    var rp = new URLSearchParams(location.search).get('role');
    if (rp === 'brand' || rp === 'influencer' || rp === 'agency') {
      f.querySelector('input[name=role][value="' + rp + '"]').checked = true;
      var alt = d.querySelector('a[hreflang]');
      alt.href = alt.getAttribute('href') + '?role=' + rp;
    }
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (mesgul) return;
      hatalariTemizle(); m.textContent = '';
      var name = el.name.value.trim(), email = el.email.value.trim(), pass = el.password.value, role = el.role.value, liste = [];
      if (!name || name.length > 100) liste.push({ alan: el.name, metin: BC.msg('name') });
      if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) liste.push({ alan: el.email, metin: BC.msg('email') });
      if (pass.length < 8 || pass.length > 200) liste.push({ alan: el.password, metin: BC.msg('password') });
      if (!role) liste.push({ grup: d.getElementById('rol-grup'), metin: BC.msg('role') });
      if (!el.consent.checked) liste.push({ alan: el.consent, metin: BC.msg('consent') });
      if (liste.length) return istemciHatalari(liste);
      sifreleriGizle(); bekle();
      BC.call('POST', 'auth/register', { name: name, email: email, password: pass, role: role, consent: true, hp: el.hp.value, t: Date.now() - t0, lang: dil }).then(function (r) {
        if (!r.token) return fail(BC.msg('err'));
        if (!BC.save(r.token, el.remember.checked)) return fail(BC.msg('store'));
        location.href = '/panel';
      }, function (e) { fail(BC.msg(e.code, T), e.code); });
    });
  }

  if (sayfa === 'unuttum') {
    var ok = d.getElementById('ok');
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (mesgul) return;
      hatalariTemizle(); m.textContent = '';
      var email = el.email.value.trim();
      if (!email) return istemciHatalari([{ alan: el.email, metin: BC.msg('email') }]);
      bekle();
      BC.call('POST', 'auth/forgot', { email: email, lang: dil }).then(function () {
        // Hesap olsun olmasın yanıt aynı: hangi adresin kayıtlı olduğu bu sayfadan öğrenilemez
        f.hidden = true; ok.hidden = false; ok.focus();
      }, function (e) { fail(BC.msg(e.code, T), e.code); });
    });
  }

  if (sayfa === 'yenile') {
    // Token adres çubuğunda ve geçmişte kalmasın diye hemen silinir; yalnız dil bağlantısına taşınır
    var tok = (/^#t=([A-Za-z0-9_-]{43})$/.exec(location.hash) || [])[1];
    if (location.hash) history.replaceState(null, '', location.pathname);
    if (!tok) { m.textContent = BC.msg('reset_invalid'); return; }
    d.querySelector('header.top a[hreflang]').href = (dil === 'en' ? '/sifre-yenile' : '/reset-password') + '#t=' + tok;
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (mesgul) return;
      hatalariTemizle(); m.textContent = '';
      var pass = el.password.value;
      if (pass.length < 8 || pass.length > 200) return istemciHatalari([{ alan: el.password, metin: BC.msg('password') }]);
      if (pass !== el.password2.value) return istemciHatalari([{ alan: el.password2, metin: BC.msg('mismatch') }]);
      sifreleriGizle(); bekle();
      BC.call('POST', 'auth/reset', { token: tok, password: pass }).then(function (r) {
        if (!r.token) return fail(BC.msg('err'));
        if (!BC.save(r.token, el.remember.checked)) return fail(BC.msg('store'));
        location.replace('/panel');
      }, function (e) { fail(BC.msg(e.code, T), e.code); });
    });
  }

  // Betik yüklenmeden gönderim olmasın: düğme JS hazır olunca açılır
  b.disabled = false;
})();
