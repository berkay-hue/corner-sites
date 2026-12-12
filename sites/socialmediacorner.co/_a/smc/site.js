/* Social Media Corner — site.js (A10a): yapışkan başlık gölgesi + mobil menü. */
(function () {
  var hdr = document.querySelector('.hdr');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('is-scrolled', window.scrollY > 4); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  // Blog sayfaları: derleyicinin eklediği dil kutusundaki karşılık sayfayı başlık/menü/alt bilgi anahtarlarına taşı
  var alt = document.querySelector('.sk-lang a[hreflang]:not([aria-current])');
  if (alt) {
    var href = alt.getAttribute('href');
    [].forEach.call(document.querySelectorAll('.hdr__end>.lang,.mnav__lang a,.ftr__lang a'), function (a) { a.setAttribute('href', href); });
  }
  var menu = document.querySelector('.mnav');
  if (!menu) return;
  var sum = menu.querySelector('summary');
  /* html.mnav-open: CSS sayfanın üstüne yarı saydam örtü koyar; örtüye tıklama aşağıdaki dış tıklama ile menüyü kapatır */
  var sync = function () { sum.setAttribute('aria-expanded', menu.open ? 'true' : 'false'); document.documentElement.classList.toggle('mnav-open', menu.open); };
  var close = function () { if (menu.open) { menu.open = false; } };
  sync();
  menu.addEventListener('toggle', sync);
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.open) { close(); sum.focus(); }
  });
  document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) close(); });
  var mq = window.matchMedia('(min-width: 1140px)');
  var onMq = function () { if (mq.matches) close(); };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
})();
/* A10d iletişim: form[data-sk-form] → corner-forms /submit (JSON). Form data-sk-noform da taşır; dist.mjs genel
   forms-client'ı bu sayfaya eklemez. Alanlar: [data-sk-label] (anahtar = öznitelik değeri), honeypot: [data-sk-hp],
   durum satırı: [data-sk-status]. Metin dili <html lang>'dan. */
(function () {
  var forms = document.querySelectorAll('form[data-sk-form]');
  if (!forms.length) return;
  var END = 'https://api.socialmediacorner.co/submit';
  var en = /^en/i.test(document.documentElement.lang || '');
  var T = en ? {
    sending: 'Sending…',
    rate: 'Too many messages in a short time. Please try again in a few minutes.',
    net: 'We couldn’t reach the server. Check your connection and try again.',
    fail: 'Your message couldn’t be sent. Please try again.',
    mail: function (m) { return ' You can also email us at ' + m + '.'; },
    okTitle: 'Thank you, your message is in.',
    okText: 'We usually reply within one business day, to the email address you gave us.',
    again: 'Send another message'
  } : {
    sending: 'Gönderiliyor…',
    rate: 'Kısa sürede çok fazla gönderim yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.',
    net: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.',
    fail: 'Mesajınız gönderilemedi. Lütfen tekrar deneyin.',
    mail: function (m) { return ' Dilerseniz ' + m + ' adresine de yazabilirsiniz.'; },
    okTitle: 'Teşekkürler, mesajınız bize ulaştı.',
    okText: 'Genellikle 1 iş günü içinde, verdiğiniz e-posta adresine dönüş yapıyoruz.',
    again: 'Yeni mesaj gönder'
  };
  [].forEach.call(forms, function (f) {
    var btn = f.querySelector('[type=submit]');
    var status = f.querySelector('[data-sk-status]');
    var label = btn ? btn.textContent : '';
    var mail = f.getAttribute('data-sk-mail');
    var busy = false, done = null;
    var say = function (msg, kind) {
      if (!status) return;
      status.textContent = msg;
      status.className = status.className.replace(/\s*is-(err|wait)/g, '') + (kind ? ' is-' + kind : '');
    };
    var reset = function () {
      busy = false;
      f.removeAttribute('aria-busy');
      if (btn) { btn.disabled = false; btn.textContent = label; }
    };
    var thanks = function () {
      f.reset();
      say('');
      if (!done) {
        done = document.createElement('div');
        done.className = 'cform__done';
        done.setAttribute('tabindex', '-1');
        var h = document.createElement('p'); h.className = 'cform__done-t'; h.textContent = T.okTitle;
        var p = document.createElement('p'); p.textContent = T.okText;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--ghost'; b.textContent = T.again;
        b.addEventListener('click', function () {
          done.hidden = true; f.hidden = false;
          var first = f.querySelector('[data-sk-label]'); if (first) first.focus();
        });
        done.appendChild(h); done.appendChild(p); done.appendChild(b);
        f.parentNode.insertBefore(done, f.nextSibling);
      }
      f.hidden = true; done.hidden = false;
      done.focus();
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var els = f.querySelectorAll('[data-sk-label]');
      [].forEach.call(els, function (el) { if (!el.value.trim()) el.value = ''; });
      if (f.reportValidity ? !f.reportValidity() : (f.checkValidity && !f.checkValidity())) return;
      var fields = [];
      [].forEach.call(els, function (el) {
        var v = el.value.trim();
        if (v) fields.push([el.getAttribute('data-sk-label'), v]);
      });
      if (!fields.length) return;
      var hp = f.querySelector('[data-sk-hp]');
      busy = true;
      f.setAttribute('aria-busy', 'true');
      if (btn) { btn.disabled = true; btn.textContent = T.sending; }
      say(T.sending, 'wait');
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
      fetch(END, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ page: location.pathname || '/', fields: fields, hp: hp ? hp.value : '' }),
        signal: ctl ? ctl.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (res.status === 429) throw new Error('rate');
          if (!res.ok || !j || !j.ok) throw new Error('fail');
        });
      }, function () { throw new Error('net'); })
        .then(function () { clearTimeout(timer); reset(); thanks(); })
        .catch(function (err) {
          clearTimeout(timer);
          reset();
          var k = err && /^(rate|net|fail)$/.test(err.message) ? err.message : 'fail';
          say(T[k] + (mail && k !== 'rate' ? T.mail(mail) : ''), 'err');
        });
    });
  });
})();
/* A11 çerez/KVKK bandı: site yalnız zorunlu çerez kullanır (analitik/izleyici yok), bu yüzden bant bir bildirimdir,
   tek düğme ("Anladım" / "Got it") localStorage 'smc-ck' = 'ess' yazar. Eski iki düğmeli sürümden kalan 'all' değeri de
   dolu sayılır, o ziyaretçiye bant yeniden çıkmaz. Depolama yoksa bant her sayfada yeniden görünür.
   Alt bilgiye "Çerez bildirimi" düğmesi ekler.
   Çerez Politikası ayrı sayfa: /cerez-politikasi, /en/cookie-policy (KVKK/Privacy'deki #cerez/#cookies bölümü özet + bağlantı).
   Sayfalardaki [data-ck-open] düğmeleri (JS'siz gizli) bandı yeniden açar. */
(function () {
  var KEY = 'smc-ck';
  var en = /^en/i.test(document.documentElement.lang || '');
  var T = en ? {
    label: 'Cookie notice',
    pre: 'This site uses only strictly necessary cookies and storage; no analytics, advertising or tracking cookies. Details: ',
    links: [['Cookie Policy', '/en/cookie-policy']], post: '.',
    ok: 'Got it', open: 'Cookie notice'
  } : {
    label: 'Çerez bildirimi',
    pre: 'Bu site yalnızca zorunlu çerez ve depolama kullanır; analitik, reklam veya izleme çerezi kullanmaz. Ayrıntılar: ',
    links: [['Çerez Politikası', '/cerez-politikasi']], post: '.',
    ok: 'Anladım', open: 'Çerez bildirimi'
  };
  var get = function () { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } };
  var set = function (v) { try { window.localStorage.setItem(KEY, v); } catch (e) { /* depolama kapalı */ } };
  var bar = null;
  var build = function () {
    bar = document.createElement('div');
    bar.className = 'ckb';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', T.label);
    var p = document.createElement('p');
    p.appendChild(document.createTextNode(T.pre));
    T.links.forEach(function (l) {
      if (typeof l === 'string') { p.appendChild(document.createTextNode(l)); return; }
      var a = document.createElement('a'); a.href = l[1]; a.textContent = l[0]; p.appendChild(a);
    });
    p.appendChild(document.createTextNode(T.post));
    var btns = document.createElement('div'); btns.className = 'ckb__btns';
    var mk = function (txt, cls, val) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = txt;
      b.addEventListener('click', function () { set(val); bar.hidden = true; pad(); });
      return b;
    };
    btns.appendChild(mk(T.ok, 'btn--primary', 'ess'));
    bar.appendChild(p); bar.appendChild(btns);
    /* bant sabit konumlu; DOM'da skip link'ten hemen sonra durur ki klavye/ekran okuyucu ona sayfa sonunda değil başta ulaşsın */
    var skip = document.querySelector('body > .skip');
    document.body.insertBefore(bar, skip ? skip.nextSibling : document.body.firstChild);
  };
  /* bant açıkken alt bilgiye bant yüksekliği kadar boşluk: en alta kaydırınca dil anahtarı ve bağlantılar bandın altında kalmasın */
  var ftr = document.querySelector('.ftr');
  var pad = function () { if (ftr) ftr.style.paddingBottom = bar && !bar.hidden ? (bar.offsetHeight + 44) + 'px' : ''; };
  var show = function () { if (!bar) build(); bar.hidden = false; pad(); };
  window.addEventListener('resize', function () { if (bar && !bar.hidden) pad(); });
  if (!get()) show();
  var reopen = function () { show(); var f = bar.querySelector('button'); if (f) f.focus(); };
  var meta = document.querySelector('.ftr__meta');
  if (meta) {
    var o = document.createElement('button'); o.type = 'button'; o.className = 'ckb-open'; o.textContent = T.open;
    o.addEventListener('click', reopen);
    meta.appendChild(o);
  }
  [].forEach.call(document.querySelectorAll('[data-ck-open]'), function (b) {
    b.hidden = false;
    b.addEventListener('click', reopen);
  });
})();

/* Fiyatlar: Stüdyo planlarında Aylık/Yıllık seçici. JS yoksa seçici gizli kalır; aylık fiyat ve aylık "Satın al" bağlantısı görünür. */
(function () {
  var gruplar = document.querySelectorAll('[data-pl-donem]');
  if (!gruplar.length) return;
  var sec = function (d) {
    [].forEach.call(document.querySelectorAll('[data-donem]'), function (el) { el.hidden = el.getAttribute('data-donem') !== d; });
    [].forEach.call(document.querySelectorAll('[data-pl-donem] [data-secim]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-secim') === d)); });
  };
  [].forEach.call(gruplar, function (g) {
    g.hidden = false;
    g.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-secim]') : null;
      if (b) sec(b.getAttribute('data-secim'));
    });
  });
})();

/* İletişim formu: ?konu=… (ör. Fiyatlar'daki "Satın al") Konu alanını doldurur. Yalnız düz metin: denetim ve yön (bidi)
   karakterleri atılır, uzunluk alanın maxlength'iyle (en çok 150) sınırlanır, değer .value ile yazılır (HTML olarak hiç yorumlanmaz). */
(function () {
  var f = document.querySelector('form[data-sk-form]');
  if (!f) return;
  var inp = f.querySelector('#cf-subject') || f.querySelector('[data-sk-label="Konu"]');
  if (!inp || inp.value) return;
  var k = null;
  try { k = new URLSearchParams(window.location.search).get('konu'); } catch (e) { return; }
  if (!k) return;
  k = k.replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, ' ').replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  var max = parseInt(inp.getAttribute('maxlength'), 10);
  k = k.slice(0, Math.min(max > 0 ? max : 150, 150)).trim();
  if (k) inp.value = k;
})();

/* Sohbet botu (SMC kural tabanlı, AI'sız; v2): sayfa yüklendikten sonra boşta yüklenir; dil <html lang>'den.
   data-bot-tr + data-bot-en: widget başlıkta TR/EN düğmesi gösterir, her dilin konuşması ayrı tutulur (data-bot/data-dil eski widget için). */
(function () {
  if (false) return;
  if (document.querySelector('script[data-bot]')) return;
  var tr = /^tr/i.test(document.documentElement.lang || '');
  function yukle() {
    var s = document.createElement('script');
    s.src = 'https://app.socialmediacorner.co/w/sohbet.js';
    s.async = true;
    s.setAttribute('data-bot', tr ? 'wk_itc8aauItUYKGL9FSf2Gw7io' : 'wk_5mOvkkJ9QvWHsNtsfrb3iX-S');
    s.setAttribute('data-dil', tr ? 'tr' : 'en');
    s.setAttribute('data-bot-tr', 'wk_itc8aauItUYKGL9FSf2Gw7io');
    s.setAttribute('data-bot-en', 'wk_5mOvkkJ9QvWHsNtsfrb3iX-S');
    document.body.appendChild(s);
  }
  function bekle() { if ('requestIdleCallback' in window) requestIdleCallback(yukle, { timeout: 3000 }); else setTimeout(yukle, 1500); }
  if (document.readyState === 'complete') bekle(); else window.addEventListener('load', bekle);
})();
