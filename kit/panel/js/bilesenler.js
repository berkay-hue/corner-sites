/*
 * Corner Panel Kiti — bilesenler.js (sürüm 1.3.1)
 * Bağımlılık yok, derleme yok. Klasik betik (file:// altında da çalışsın diye ES modül DEĞİL);
 * modül isteyen: js/bilesenler.mjs. <body> sonunda ya da defer ile yükleyin.
 * Kurallar: durum yalnız sınıf/ARIA/data-* ile değişir; innerHTML ve style yazımı YOK (CSP style-src 'self').
 *
 * Bildirimsel bağlar (HTML'de öznitelik yeterli, ck.baslat() hepsini bağlar):
 *   [role=radiogroup].ck-seg          → ok tuşları + Home/End, gezici tabindex, "ck-secim" olayı
 *   .ck-sekmeler [role=tablist]       → ←/→ Home/End, panel gösterimi, taşma maskesi (data-tasma)
 *   [data-ck-tema] (radiogroup)       → tema seçici (window.ckTema ile)
 *   [data-ck-daralt]                  → sol menüyü dar raya al / genişlet (sabit ad "Menüyü daralt" + aria-pressed)
 *   [data-ck-cekmece]                 → < 860 px çekmece aç/kapat (Esc, scrim, odak geri döner)
 *   [data-ck-acilir] (button)         → açılır panel (aria-expanded, Esc, dışarı tıklama, ↓/↑ öğelere)
 *   [data-ck-acilir][data-ck-acilir-liste] → aynı; klavyeyle açılınca odak ilk .ck-acilir__oge'ye geçer (1.3.1)
 *   [data-ck-modal-ac="id"]           → <dialog id> showModal(); [data-ck-modal-kapat] kapatır
 *   .ck-ipucu-kap                     → Esc ile ipucunu gizle (WCAG 1.4.13)
 *   th[aria-sort] > button            → ck.tabloSirala ile tablo sıralama
 * Programla: ck.toast(), ck.onayla(), ck.alanHata(), ck.formDogrula(), ck.hataMetni(), ck.el(), ck.tr.*
 */
(function (w, d) {
  'use strict';
  if (w.ck && w.ck.surum) return;

  var TR = 'tr-TR';
  var dilEn = function () { return (d.documentElement.lang || '').toLowerCase().indexOf('en') === 0; }; // lint-izin: ASCII BCP 47 dil kodu, Türkçe metin değil
  var metin = function (tr, en) { return dilEn() ? en : tr; };

  /* ---------------- Yardımcılar ---------------- */
  function hepsi(sec, kok) { return Array.prototype.slice.call((kok || d).querySelectorAll(sec)); }
  function bagli(el, ad) {
    var k = 'ck' + ad;
    if (el.dataset[k]) return true;
    el.dataset[k] = '1';
    return false;
  }
  var sayac = 0;
  function kimlik(el, onek) {
    if (!el.id) el.id = (onek || 'ck') + '-' + (++sayac).toString(36);
    return el.id;
  }
  /** Yazı yönü sağdan sola mı? Ok tuşu yorumunda ortak (Tur 1 #30). */
  function rtlMi(el) { return getComputedStyle(el).direction === 'rtl'; }
  /** Ok tuşunu mantıksal yöne çevirir: +1 sonraki, -1 önceki, 0 değil. RTL'de yatay oklar ters. */
  function okYon(e, kok, dikeyDe) {
    var rtl = rtlMi(kok);
    if (e.key === 'ArrowRight') return rtl ? -1 : 1;
    if (e.key === 'ArrowLeft') return rtl ? 1 : -1;
    if (dikeyDe && e.key === 'ArrowDown') return 1;
    if (dikeyDe && e.key === 'ArrowUp') return -1;
    return 0;
  }
  function odaklanabilir(kok) {
    return hepsi('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', kok)
      .filter(function (e) { return !e.closest('[inert]') && e.getClientRects().length > 0; });
  }
  /* DOM kurucu: ck.el('p', {class:'ck-meta', 'aria-live':'polite'}, 'metin', altEleman)
     Metin her zaman textContent ile girer → XSS yok. on* öznitelikleri olay olarak bağlanır. */
  function el(etiket, oz) {
    var e = d.createElement(etiket);
    if (oz) {
      Object.keys(oz).forEach(function (k) {
        var v = oz[k];
        if (v == null || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.keys(v).forEach(function (dk) { e.dataset[dk] = v[dk]; });
        else e.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? d.createTextNode(String(c)) : c);
    }
    return e;
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function ikon(yol, kucuk) {
    var s = d.createElementNS(SVGNS, 'svg');
    s.setAttribute('class', 'ck-ikon' + (kucuk ? ' ck-ikon--k' : ''));
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    var p = d.createElementNS(SVGNS, 'path');
    p.setAttribute('d', yol);
    s.appendChild(p);
    return s;
  }
  var IKON_KAPAT = 'M6 6l12 12M18 6L6 18';

  /* ---------------- Türkçe metin/sayı yardımcıları ---------------- */
  var siralayici = new Intl.Collator(TR, { sensitivity: 'base', numeric: true });
  var tr = {
    kucuk: function (s) { return String(s).toLocaleLowerCase(TR); },
    buyuk: function (s) { return String(s).toLocaleUpperCase(TR); },
    /* Arama için katla: İ/ı/ş/ğ/ü/ö/ç farkını yok say ("istanbul" ⇄ "İSTANBUL", "sirket" ⇄ "Şirket"). */
    katla: function (s) {
      return String(s).toLocaleLowerCase(TR).replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');
    },
    icerir: function (metinS, aranan) { return tr.katla(metinS).indexOf(tr.katla(aranan)) !== -1; },
    karsilastir: function (a, b) { return siralayici.compare(String(a), String(b)); },
    sayi: function (n, ondalik) {
      return new Intl.NumberFormat(dilEn() ? 'en-US' : TR, { maximumFractionDigits: ondalik == null ? 0 : ondalik }).format(n);
    },
    para: function (n, birim) {
      birim = birim || (dilEn() ? 'USD' : 'TRY');
      return new Intl.NumberFormat(dilEn() ? 'en-US' : TR, { style: 'currency', currency: birim, maximumFractionDigits: 2 }).format(n);
    },
    yuzde: function (n, ondalik) {
      return new Intl.NumberFormat(dilEn() ? 'en-US' : TR, { style: 'percent', maximumFractionDigits: ondalik == null ? 1 : ondalik }).format(n);
    },
    tarih: function (t, secenek) {
      return new Intl.DateTimeFormat(dilEn() ? 'en-GB' : TR, secenek || { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(t));
    },
    goreli: function (t) {
      var fark = (new Date(t).getTime() - Date.now()) / 1000;
      var rtf = new Intl.RelativeTimeFormat(dilEn() ? 'en' : 'tr', { numeric: 'auto' });
      var birimler = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
      for (var i = 0; i < birimler.length; i++) {
        if (Math.abs(fark) >= birimler[i][1]) return rtf.format(Math.round(fark / birimler[i][1]), birimler[i][0]);
      }
      return metin('az önce', 'just now');
    }
  };

  /* ---------------- Ham hatayı kullanıcı metnine çevir (ham mesaj ASLA gösterilmez) ---------------- */
  function hataMetni(hata) {
    var durum = hata && (hata.status || (hata.response && hata.response.status));
    var cevrim = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (cevrim || (hata && hata.name === 'TypeError' && !durum)) {
      return { baslik: metin('Bağlantı kurulamadı', 'Can’t connect'), metin: metin('İnternet bağlantınızı kontrol edip tekrar deneyin.', 'Check your connection and try again.'), tekrar: true };
    }
    if (hata && hata.name === 'AbortError') {
      return { baslik: metin('İstek zaman aşımına uğradı', 'Request timed out'), metin: metin('Sunucu yanıt vermedi. Biraz sonra tekrar deneyin.', 'The server didn’t respond. Try again shortly.'), tekrar: true };
    }
    if (durum === 401) return { baslik: metin('Oturumunuz sona erdi', 'Your session ended'), metin: metin('Devam etmek için tekrar giriş yapın.', 'Sign in again to continue.'), tekrar: false, giris: true };
    if (durum === 403) return { baslik: metin('Bu işlem için yetkiniz yok', 'You don’t have access'), metin: metin('Erişim gerekiyorsa hesap yöneticinize yazın.', 'Ask your account admin for access.'), tekrar: false };
    if (durum === 404) return { baslik: metin('Kayıt bulunamadı', 'Not found'), metin: metin('Silinmiş ya da taşınmış olabilir.', 'It may have been deleted or moved.'), tekrar: false };
    if (durum === 409) return { baslik: metin('Kayıt başka biri tarafından değiştirildi', 'Changed by someone else'), metin: metin('Sayfayı yenileyip tekrar deneyin.', 'Refresh and try again.'), tekrar: true };
    if (durum === 422 || durum === 400) return { baslik: metin('Bazı alanlar eksik ya da hatalı', 'Some fields need attention'), metin: metin('İşaretli alanları düzeltip tekrar kaydedin.', 'Fix the marked fields and save again.'), tekrar: false };
    if (durum === 429) return { baslik: metin('Çok sık denendi', 'Too many attempts'), metin: metin('Bir dakika bekleyip tekrar deneyin.', 'Wait a minute and try again.'), tekrar: true };
    return { baslik: metin('Bir şeyler ters gitti', 'Something went wrong'), metin: metin('Tekrar deneyin. Sürerse destekle iletişime geçin.', 'Try again. If it continues, contact support.'), tekrar: true, kod: durum ? String(durum) : '' };
  }

  /* ---------------- Segment / radiogroup (APG: Radio Group) ---------------- */
  function segBagla(grup) {
    if (bagli(grup, 'Seg')) return;
    var secenekler = function () { return hepsi('[role="radio"]', grup).filter(function (r) { return r.getAttribute('aria-disabled') !== 'true' && !r.disabled; }); };
    function sec(r, odakla, sessiz) {
      hepsi('[role="radio"]', grup).forEach(function (x) {
        var bu = x === r;
        x.setAttribute('aria-checked', bu ? 'true' : 'false');
        x.tabIndex = bu ? 0 : -1;
      });
      if (odakla) r.focus();
      if (!sessiz) grup.dispatchEvent(new CustomEvent('ck-secim', { bubbles: true, detail: { deger: r.dataset.deger || r.value || r.textContent.trim(), oge: r } }));
    }
    var ilk = hepsi('[role="radio"][aria-checked="true"]', grup)[0] || secenekler()[0];
    if (ilk) sec(ilk, false, true);
    grup.addEventListener('click', function (e) {
      var r = e.target.closest('[role="radio"]');
      if (r && grup.contains(r) && r.getAttribute('aria-disabled') !== 'true') sec(r, true);
    });
    grup.addEventListener('keydown', function (e) {
      var liste = secenekler();
      var i = liste.indexOf(d.activeElement);
      if (i < 0) return;
      var yeni = -1, yon = okYon(e, grup, true);
      if (yon) yeni = (i + yon + liste.length) % liste.length;
      else if (e.key === 'Home') yeni = 0;
      else if (e.key === 'End') yeni = liste.length - 1;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); sec(liste[i], true); return; }
      if (yeni > -1) { e.preventDefault(); sec(liste[yeni], true); }
    });
    grup.ckSec = function (deger) {
      var r = hepsi('[role="radio"]', grup).filter(function (x) { return (x.dataset.deger || x.value) === deger; })[0];
      if (r) sec(r, false, true);
    };
  }

  /* ---------------- Sekmeler (APG: Tabs, otomatik etkinleştirme) + taşma maskesi ---------------- */
  function tasmaGuncelle(kap, liste) {
    var sol = liste.scrollLeft > 1;
    var sag = liste.scrollLeft + liste.clientWidth < liste.scrollWidth - 1;
    var v = sol && sag ? 'iki' : sol ? 'sol' : sag ? 'sag' : '';
    if (v) kap.setAttribute('data-tasma', v); else kap.removeAttribute('data-tasma');
  }
  function sekmeBagla(kap) {
    if (bagli(kap, 'Sekme')) return;
    var liste = kap.querySelector('[role="tablist"]');
    if (!liste) return;
    var sekmeler = function () { return hepsi('[role="tab"]', liste); };
    function etkin(t, odakla) {
      sekmeler().forEach(function (x) {
        var bu = x === t;
        x.setAttribute('aria-selected', bu ? 'true' : 'false');
        x.tabIndex = bu ? 0 : -1;
        var p = x.getAttribute('aria-controls') && d.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !bu;
      });
      if (odakla) t.focus();
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      kap.dispatchEvent(new CustomEvent('ck-sekme', { bubbles: true, detail: { sekme: t } }));
    }
    var ilk = sekmeler().filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || sekmeler()[0];
    if (ilk) {
      sekmeler().forEach(function (x) {
        var p = x.getAttribute('aria-controls') && d.getElementById(x.getAttribute('aria-controls'));
        if (p) { p.hidden = x !== ilk; if (!p.hasAttribute('tabindex')) p.tabIndex = 0; }
        x.setAttribute('aria-selected', x === ilk ? 'true' : 'false');
        x.tabIndex = x === ilk ? 0 : -1;
      });
    }
    liste.addEventListener('click', function (e) {
      var t = e.target.closest('[role="tab"]');
      if (t) etkin(t, true);
    });
    liste.addEventListener('keydown', function (e) {
      var l = sekmeler(), i = l.indexOf(d.activeElement), y = -1;
      if (i < 0) return;
      var yon = okYon(e, liste, false); // APG Tabs: yatay listede yalnız Sol/Sağ; RTL'de ters (Tur 1 #30)
      if (yon) y = (i + yon + l.length) % l.length;
      else if (e.key === 'Home') y = 0;
      else if (e.key === 'End') y = l.length - 1;
      if (y > -1) { e.preventDefault(); etkin(l[y], true); }
    });
    var g = function () { tasmaGuncelle(kap, liste); };
    liste.addEventListener('scroll', g, { passive: true });
    if (w.ResizeObserver) new ResizeObserver(g).observe(liste); else w.addEventListener('resize', g);
    g();
  }

  /* ---------------- Tema seçici ---------------- */
  function temaBagla(grup) {
    if (bagli(grup, 'Tema')) return;
    if (!grup.classList.contains('ck-seg')) segBagla(grup);
    var esitle = function () {
      if (!w.ckTema) return;
      var s = w.ckTema.al();
      hepsi('[role="radio"]', grup).forEach(function (r) {
        var bu = r.dataset.deger === s;
        r.setAttribute('aria-checked', bu ? 'true' : 'false');
        r.tabIndex = bu ? 0 : -1;
      });
    };
    grup.addEventListener('ck-secim', function (e) { if (w.ckTema) w.ckTema.kaydet(e.detail.deger); });
    d.addEventListener('ck-tema', esitle);
    esitle();
  }

  /* ---------------- Menü daraltma (≥ 860) ---------------- */
  function daraltBagla(btn) {
    if (bagli(btn, 'Daralt')) return;
    // Tek kalıp (Tur 3 #19): APG geçiş düğmesi — ad durumla DEĞİŞMEZ, durum yalnız aria-pressed'de.
    // "Menüyü genişlet" + aria-pressed=true ekran okuyucuda "genişlet, basılı" gibi çelişkili okunuyordu.
    // Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/button/ (toggle: "label ... does not change")
    var esitle = function () {
      var dar = d.documentElement.getAttribute('data-menu') === 'dar';
      btn.setAttribute('aria-pressed', dar ? 'true' : 'false');
      var ad = metin('Menüyü daralt', 'Collapse menu');
      btn.setAttribute('aria-label', ad);
      var ip = btn.parentElement && btn.parentElement.querySelector('.ck-ipucu');
      if (ip) ip.textContent = ad;
      var ym = btn.querySelector('.ck-yan__metin');
      if (ym) ym.textContent = ad;
      if (btn.hasAttribute('data-ipucu')) btn.setAttribute('data-ipucu', ad);
    };
    btn.addEventListener('click', function () {
      var dar = d.documentElement.getAttribute('data-menu') !== 'dar';
      if (w.ckMenu) w.ckMenu.kaydet(dar);
      else if (dar) d.documentElement.setAttribute('data-menu', 'dar');
      else d.documentElement.removeAttribute('data-menu');
      esitle();
    });
    w.addEventListener('storage', esitle);
    esitle();
  }

  /* ---------------- Çekmece (< 860) ---------------- */
  var cekmeceTetik = null;
  var cekmeceInert = [];
  // Çekmece açıkken .ck-yan ve scrim dışındaki her şey inert: yan menünün her atasında kardeşler kapanır
  // (atlama bağlantısı, alt gezinme, uygulamanın eklediği öğeler dahil). Canlı bölgeler (role=status/alert/log,
  // aria-live, .ck-toast-bolge) açık kalır, duyurular kaybolmasın. Kapatınca yalnız bizim kapattıklarımız açılır.
  function cekmeceDisiniKapat() {
    var yan = cekmeceYan(), scrim = d.querySelector('.ck-scrim');
    cekmeceInert = [];
    for (var x = yan; x && x.parentElement && x !== d.body; x = x.parentElement) {
      Array.prototype.forEach.call(x.parentElement.children, function (k) {
        if (k === x || k === scrim || k.inert || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(k.tagName)) return;
        if (k.matches('[aria-live], [role="status"], [role="alert"], [role="log"], .ck-toast-bolge')) return;
        k.inert = true; cekmeceInert.push(k);
      });
    }
  }
  function cekmeceDisiniAc() { cekmeceInert.forEach(function (k) { k.inert = false; }); cekmeceInert = []; }
  function cekmeceAcik() { return d.documentElement.getAttribute('data-cekmece') === 'acik'; }
  function cekmeceYan() { return d.querySelector('.ck-yan'); }
  function cekmeceKapat(odakGeri) {
    if (!cekmeceAcik()) return;
    d.documentElement.removeAttribute('data-cekmece');
    hepsi('[data-ck-cekmece]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    cekmeceDisiniAc();
    if (odakGeri !== false && cekmeceTetik) cekmeceTetik.focus();
  }
  function cekmeceAc(tetik) {
    var yan = cekmeceYan();
    if (!yan) return;
    cekmeceTetik = tetik || null;
    d.documentElement.setAttribute('data-cekmece', 'acik');
    hepsi('[data-ck-cekmece]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    cekmeceDisiniKapat();
    var hedef = yan.querySelector('[aria-current="page"]') || odaklanabilir(yan)[0];
    if (hedef) hedef.focus();
  }
  function cekmeceBagla(btn) {
    if (bagli(btn, 'Cekmece')) return;
    var yan = cekmeceYan();
    if (yan) btn.setAttribute('aria-controls', kimlik(yan, 'ck-yan'));
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () { if (cekmeceAcik()) cekmeceKapat(); else cekmeceAc(btn); });
  }

  /* ---------------- Açılır panel (disclosure; menü rolü değil) ---------------- */
  var acikPanel = null;
  function panelKapat(odakGeri) {
    if (!acikPanel) return;
    var b = acikPanel.btn, p = acikPanel.panel;
    acikPanel = null;
    b.setAttribute('aria-expanded', 'false');
    p.hidden = true;
    if (odakGeri) b.focus();
  }
  function acilirBagla(btn) {
    if (bagli(btn, 'Acilir')) return;
    var p = d.getElementById(btn.getAttribute('aria-controls') || '') || (btn.parentElement && btn.parentElement.querySelector('.ck-acilir__panel'));
    if (!p) return;
    btn.setAttribute('aria-controls', kimlik(p, 'ck-panel'));
    btn.setAttribute('aria-expanded', 'false');
    p.hidden = true;
    /* 1.3.1: panelin menü öğeleri (görünür .ck-acilir__oge); öğe yoksa ilk odaklanabilir (eski davranış) */
    function ogeler() { return odaklanabilir(p).filter(function (x) { return x.classList.contains('ck-acilir__oge'); }); }
    function ogeOdak(son) { var l = ogeler(), h = l.length ? l[son ? l.length - 1 : 0] : odaklanabilir(p)[0]; if (h) h.focus(); }
    btn.addEventListener('click', function (e) {
      if (acikPanel && acikPanel.btn === btn) { panelKapat(false); return; }
      panelKapat(false);
      p.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      acikPanel = { btn: btn, panel: p };
      // 1.3.1 (isteğe bağlı): data-ck-acilir-liste → klavyeyle (Enter/Space; e.detail 0) açılınca odak ilk öğeye.
      // Ayrı öznitelik: data-ck-acilir'in değeri bagli() işaretiyle (dataset.ckAcilir) çakışır, değer verilmemeli.
      // Özniteliksiz panel eskisi gibi disclosure: odak tetikleyicide kalır.
      if (e && e.detail === 0 && btn.hasAttribute('data-ck-acilir-liste') && ogeler().length) ogeOdak(false);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var acik = acikPanel && acikPanel.btn === btn;
      // Kapalı: ↓ açar + paneldeki ilk odaklanabilir (1.3.0 ile aynı; -liste'de ilk öğe). Açık (1.3.1): ↓ aynı hedefe,
      // ↑ son öğeye odaklanır (önceden hiçbir şey yapmıyordu). Özniteliksiz panelde (hesap menüsü: tema seçici öğelerden
      // önce) ↓ hedefi değişmez — öncesindeki kontrol atlanmaz.
      if (!acik && e.key === 'ArrowUp') return;
      e.preventDefault();
      if (!acik) btn.click();
      if (e.key === 'ArrowUp' || btn.hasAttribute('data-ck-acilir-liste')) { ogeOdak(e.key === 'ArrowUp'); return; }
      var ilk = odaklanabilir(p)[0]; if (ilk) ilk.focus();
    });
    p.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'Home' && k !== 'End') return;
      if (e.defaultPrevented || e.target.closest('[role="radiogroup"], input, select, textarea')) return;
      var l = ogeler();
      var i = l.indexOf(d.activeElement);
      if (!l.length) return;
      // Home/End (1.3.1) yalnız odak bir öğedeyken: panel içindeki başka kontrollerin tuşlarına karışmaz
      if ((k === 'Home' || k === 'End') && i < 0) return;
      e.preventDefault();
      if (k === 'Home') { l[0].focus(); return; }
      if (k === 'End') { l[l.length - 1].focus(); return; }
      l[(i + (k === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus();
    });
    p.addEventListener('focusout', function (e) {
      if (acikPanel && acikPanel.panel === p && e.relatedTarget && !p.contains(e.relatedTarget) && e.relatedTarget !== btn) panelKapat(false);
    });
    p.addEventListener('click', function (e) {
      // Yalnız alt menü/iletişim açan öğe (aria-haspopup=menu|true|dialog) paneli açık tutar; aria-haspopup="false"
      // ya da listbox/grid/tree kendi içinde biter → panel kapanır (Tur 2 #13).
      if (e.target.closest('a.ck-acilir__oge, button.ck-acilir__oge:not([aria-haspopup="menu"]):not([aria-haspopup="true"]):not([aria-haspopup="dialog"])')) panelKapat(false);
    });
  }

  /* ---------------- İpucu: Esc ile gizle ---------------- */
  function ipucuBagla(kap) {
    if (bagli(kap, 'Ipucu')) return;
    var tetik = kap.querySelector('button, a, [tabindex]');
    var ip = kap.querySelector('.ck-ipucu');
    if (tetik && ip) {
      ip.id = kimlik(ip, 'ck-ipucu');
      ip.setAttribute('role', 'tooltip');
      var mevcut = tetik.getAttribute('aria-describedby') || '';
      if (!tetik.getAttribute('aria-label') && !tetik.textContent.trim()) tetik.setAttribute('aria-labelledby', ip.id);
      else if (mevcut.split(' ').indexOf(ip.id) === -1 && ip.textContent.trim() !== (tetik.getAttribute('aria-label') || '').trim()) {
        tetik.setAttribute('aria-describedby', (mevcut + ' ' + ip.id).trim());
      }
    }
    kap.addEventListener('mouseleave', function () { kap.removeAttribute('data-gizle'); });
    kap.addEventListener('focusout', function () { kap.removeAttribute('data-gizle'); });
  }

  /* ---------------- Modal (<dialog>) ---------------- */
  // Bağlı, görünür (kutusu var), inert dışında ve odaklanabilir mi?
  function odaklanirMi(x) {
    return !!x && x.isConnected && typeof x.focus === 'function' && x.getClientRects().length > 0 && !(x.closest && x.closest('[inert]'));
  }
  // Son çare odak hedefi: #ana / .ck-ana (tabindex=-1 yoksa eklenir; Tab sırasına girmez).
  function anaOdak() {
    var a = d.getElementById('ana') || d.querySelector('.ck-ana');
    if (a && !a.hasAttribute('tabindex')) a.setAttribute('tabindex', '-1');
    return a;
  }
  function modalAc(dlg, tetik) {
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var geri = tetik || d.activeElement;
    // Tur 3 #18: tetik birazdan kapanacak açılır panelin ya da çekmecenin içindeyse, modal kapanınca odak
    // gizli bir öğeye dönüp <body>'ye düşerdi. Odak onların tetiğine döner; o da görünmezse ana içeriğe.
    if (geri && acikPanel && acikPanel.panel.contains(geri)) geri = acikPanel.btn;
    else if (geri && cekmeceAcik() && cekmeceTetik && geri.closest && geri.closest('.ck-yan')) geri = cekmeceTetik;
    dlg.addEventListener('close', function () {
      var hedef = odaklanirMi(geri) ? geri : anaOdak();
      if (hedef) hedef.focus();
    }, { once: true });
    // Modal açılmadan önce açık panel/çekmece kapanır: aksi halde modal kapanınca Esc onları da kapatır ve
    // çekmece inert'i modal içeriğini etkileyebilir (Tur 2 #13). Odak geri dönüşü modalın kendi tetiğine.
    panelKapat(false);
    cekmeceKapat(false);
    dlg.showModal();
    var oto = dlg.querySelector('[autofocus]') || dlg.querySelector('.ck-modal__govde input, .ck-modal__govde select, .ck-modal__govde textarea') || dlg.querySelector('.ck-modal__ayak .ck-btn--ikincil, .ck-modal__ayak .ck-btn');
    if (oto) oto.focus();
  }
  function modalBagla(dlg) {
    if (bagli(dlg, 'Modal')) return;
    // Zemin tıklaması yalnız basma DA zeminde başladıysa kapatır: girdide metin seçip fareyi
    // dışarıda bırakmak (click hedefi dialog olur) veriyi kaybettirmez (Tur 1 #24).
    var basHedef = null;
    dlg.addEventListener('pointerdown', function (e) { basHedef = e.target; });
    dlg.addEventListener('click', function (e) {
      var zemin = e.target === dlg && basHedef === dlg;
      basHedef = null;
      if (zemin && dlg.dataset.ckDisariKapat !== 'hayir') dlg.close('iptal');
      var k = e.target.closest('[data-ck-modal-kapat]');
      if (k && dlg.contains(k)) dlg.close(k.dataset.ckModalKapat || 'iptal');
    });
  }
  /* confirm() yerine: ck.onayla({baslik, metin, tamam, iptal, tehlike}) → Promise<boolean> */
  function onayla(o) {
    o = o || {};
    return new Promise(function (coz) {
      var bid = 'ck-onay-' + (++sayac).toString(36);
      var tamam = el('button', { type: 'submit', value: 'tamam', class: 'ck-btn ck-btn--b ' + (o.tehlike ? 'ck-btn--tehlike' : 'ck-btn--birincil') }, o.tamam || metin('Onayla', 'Confirm'));
      var iptal = el('button', { type: 'submit', value: 'iptal', class: 'ck-btn ck-btn--b ck-btn--ikincil', autofocus: true }, o.iptal || metin('Vazgeç', 'Cancel'));
      var dlg = el('dialog', { class: 'ck-modal', 'aria-labelledby': bid + '-b', 'aria-describedby': o.metin ? bid + '-m' : null },
        el('form', { method: 'dialog', class: 'ck-modal__ic' },
          el('div', { class: 'ck-modal__bas' }, el('h2', { class: 'ck-modal__baslik', id: bid + '-b' }, o.baslik || metin('Emin misiniz?', 'Are you sure?'))),
          o.metin ? el('div', { class: 'ck-modal__govde' }, el('p', { id: bid + '-m' }, o.metin)) : null,
          el('div', { class: 'ck-modal__ayak' }, iptal, tamam)));
      d.body.appendChild(dlg);
      modalBagla(dlg);
      dlg.addEventListener('close', function () {
        var sonuc = dlg.returnValue === 'tamam';
        // Çıkış geçişi (CSS --ck-t-3 = 150 ms) bitsin diye 200 ms sonra DOM'dan kaldır.
        setTimeout(function () { dlg.remove(); }, 200);
        coz(sonuc);
      }, { once: true });
      modalAc(dlg);
    });
  }

  /* ---------------- Toast ---------------- */
  function toastBolge() {
    var b = d.querySelector('.ck-toast-bolge');
    if (!b) {
      b = el('div', { class: 'ck-toast-bolge', role: 'region', 'aria-label': metin('Bildirimler', 'Notifications') });
      d.body.appendChild(b);
    }
    if (!b.querySelector('.ck-toast-canli')) {
      b.appendChild(el('div', { class: 'ck-gizli ck-toast-canli', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }));
      b.appendChild(el('div', { class: 'ck-gizli ck-toast-acil', role: 'alert', 'aria-atomic': 'true' }));
    }
    return b;
  }
  /* ck.toast({metin, tur:'basari'|'hata'|'bilgi', eylem:'Geri al', eylemFn, sure, odakGeri}) → {kapat}
     Süre: eylemsiz bilgi/başarı 6 sn; fare/odak üstündeyken durur. Hata VE eylemli toast kendiliğinden
     kapanmaz (WCAG 2.2.1: ekran okuyucu kullanıcısı düğmeye ulaşmadan kaybolmasın; Tur 1 #23).
     Odak: toast içindeyken kapanırsa odakGeri → yoksa açılıştaki odak → yoksa .ck-ana. */
  /* Kalıcı toast'lar (sure 0) odaklanan öğeyi örtmesin (WCAG 2.2 2.4.11; Tur 3 #20):
     1) Esc zincirinin son adımı en yeni kalıcı toast'u kapatır; 2) aynı anda en çok KALICI_EN_COK kalıcı toast;
     3) toast varken <html> üzerine --ck-toast-pay = bölge yüksekliği yazılır; bilesenler.css
        scroll-padding-bottom'a ekler. Yalnız özel özellik setProperty (CSSOM) — style= dizesi/adoptedStyleSheets
        yok, kitin stil-yazimi kuralına ve CSP style-src 'self' kısıtına uyar. */
  /* Canlı bölge: eylemli toast'ta metin ile eylem arasına nokta yalnız metin noktalamayla bitmiyorsa girer
     ("Taşındı." + "Geri al" → "Taşındı. Geri al düğmesi…"; önceden "Taşındı.. Geri al…"). Görünen metin değişmez. 1.3.1 */
  function cumle(m) { m = String(m || '').trim(); return !m ? '' : /[.!?…:]$/.test(m) ? m + ' ' : m + '. '; }
  var KALICI_EN_COK = 3;
  var kalicilar = [];
  function toastPayi() {
    var b = d.querySelector('.ck-toast-bolge');
    var h = b && b.querySelector('.ck-toast:not([data-cikis])') ? Math.ceil(b.getBoundingClientRect().height) : 0;
    if (h) d.documentElement.style.setProperty('--ck-toast-pay', h + 'px');
    else d.documentElement.style.removeProperty('--ck-toast-pay');
  }
  function toast(o) {
    if (typeof o === 'string') o = { metin: o };
    var bolge = toastBolge();
    var hata = o.tur === 'hata';
    var basari = o.tur === 'basari';
    var sure = o.sure != null ? o.sure : (hata || o.eylem) ? 0 : 6000;
    var acilisOdak = d.activeElement && d.activeElement !== d.body ? d.activeElement : null;
    var kalan = sure, bas = 0, zaman = null, kapandi = false;
    var t = el('div', { class: 'ck-toast' + (hata ? ' ck-toast--hata' : basari ? ' ck-toast--basari' : '') });
    t.appendChild(el('p', { class: 'ck-toast__metin' }, o.metin || ''));
    if (o.eylem && typeof o.eylemFn === 'function') {
      t.appendChild(el('button', { type: 'button', class: 'ck-toast__eylem', onclick: function () { o.eylemFn(); kapat(); } }, o.eylem));
    }
    var kb = el('button', { type: 'button', class: 'ck-toast__kapat', 'aria-label': metin('Bildirimi kapat', 'Dismiss') }, ikon(IKON_KAPAT, true));
    kb.addEventListener('click', function () { kapat(true); });
    t.appendChild(kb);
    function baslat() { if (sure > 0 && !kapandi) { bas = Date.now(); zaman = setTimeout(kapat, kalan); } }
    function durdur() { if (zaman) { clearTimeout(zaman); zaman = null; kalan -= Date.now() - bas; } }
    function kapat(odakTasi) {
      if (kapandi) return;
      kapandi = true; durdur();
      var odakIcinde = t.contains(d.activeElement);
      var azalt = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var i = kalicilar.indexOf(api);
      if (i > -1) kalicilar.splice(i, 1);
      var sil = function () { if (t.isConnected) { t.remove(); toastPayi(); } };
      if (azalt) sil(); else { t.setAttribute('data-cikis', ''); t.addEventListener('animationend', sil, { once: true }); setTimeout(sil, 400); }
      if (odakTasi || odakIcinde) {
        var hedef = [o.odakGeri, acilisOdak, d.querySelector('.ck-ana')].filter(function (x) {
          return x && d.contains(x) && !t.contains(x) && typeof x.focus === 'function';
        })[0];
        if (hedef) hedef.focus();
      }
    }
    t.addEventListener('mouseenter', durdur);
    t.addEventListener('mouseleave', function () { if (!t.contains(d.activeElement)) baslat(); });
    t.addEventListener('focusin', durdur);
    t.addEventListener('focusout', function (e) { if (!t.contains(e.relatedTarget)) baslat(); });
    bolge.appendChild(t);
    // Canlı bölge: önce boşalt, sonra yaz → aynı metin tekrar okunur.
    var canli = bolge.querySelector(hata ? '.ck-toast-acil' : '.ck-toast-canli');
    canli.textContent = '';
    setTimeout(function () { canli.textContent = o.eylem ? cumle(o.metin) + o.eylem + ' ' + metin('düğmesi bildirimde.', 'button available.') : (o.metin || ''); }, 50);
    baslat();
    var api = { kapat: kapat, el: t };
    if (sure <= 0) {
      kalicilar.push(api);
      // Sınır aşılınca EN ESKİ kalıcı toast kapanır (odak içindeyse kapat() odağı geri taşır).
      while (kalicilar.length > KALICI_EN_COK) kalicilar[0].kapat();
    }
    toastPayi();
    return api;
  }

  /* ---------------- Form doğrulama ---------------- */
  /* ck.alanHata(input, 'Mesaj') → aria-invalid + aria-describedby; ck.alanHata(input) temizler. */
  function alanHata(girdi, mesaj) {
    var alan = girdi.closest('.ck-alan') || girdi.parentElement;
    var hid = (girdi.id || kimlik(girdi, 'ck-girdi')) + '-hata';
    var h = d.getElementById(hid);
    var desc = (girdi.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).filter(function (x) { return x !== hid; });
    if (!mesaj) {
      girdi.removeAttribute('aria-invalid');
      if (h) h.remove();
      if (desc.length) girdi.setAttribute('aria-describedby', desc.join(' ')); else girdi.removeAttribute('aria-describedby');
      return;
    }
    if (!h) { h = el('p', { class: 'ck-hata', id: hid }); alan.appendChild(h); }
    h.textContent = mesaj;
    girdi.setAttribute('aria-invalid', 'true');
    desc.unshift(hid);
    girdi.setAttribute('aria-describedby', desc.join(' '));
  }
  function varsayilanMesaj(g) {
    var v = g.validity, etiket = '';
    var lab = g.labels && g.labels[0];
    if (lab) etiket = (lab.firstChild && lab.firstChild.nodeType === 3 ? lab.firstChild.nodeValue : lab.textContent).trim();
    if (v.valueMissing) return etiket ? metin(etiket + ' gerekli.', etiket + ' is required.') : metin('Bu alan gerekli.', 'This field is required.');
    if (v.typeMismatch && g.type === 'email') return metin('Geçerli bir e-posta yazın (ad@firma.com).', 'Enter a valid email (name@company.com).');
    if (v.typeMismatch && g.type === 'url') return metin('Geçerli bir adres yazın (https://…).', 'Enter a valid URL (https://…).');
    if (v.tooShort) return metin('En az ' + g.minLength + ' karakter yazın.', 'Use at least ' + g.minLength + ' characters.');
    if (v.tooLong) return metin('En fazla ' + g.maxLength + ' karakter yazın.', 'Use at most ' + g.maxLength + ' characters.');
    if (v.rangeUnderflow) return metin('En az ' + g.min + ' olmalı.', 'Must be at least ' + g.min + '.');
    if (v.rangeOverflow) return metin('En fazla ' + g.max + ' olmalı.', 'Must be at most ' + g.max + '.');
    if (v.patternMismatch) return g.dataset.ckDesenMesaj || metin('Biçim uygun değil.', 'Format doesn’t match.');
    return metin('Bu değeri kontrol edin.', 'Check this value.');
  }
  /* Radio/checkbox grubu: aynı name'li seçenekler tek hata alır; hata grubun fieldset'ine bağlanır
     (fieldset aria-describedby, ilk seçenek aria-invalid). Ekran okuyucu aynı hatayı N kez okumaz (Tur 1 #29). */
  function grupHata(secenekler, mesaj) {
    var ilk = secenekler[0];
    var fs = ilk.closest('fieldset');
    var hid = (ilk.name ? 'ck-grup-' + ilk.name.replace(/[^\w-]/g, '_') : kimlik(ilk, 'ck-grup')) + '-hata';
    var h = d.getElementById(hid);
    var hedef = fs || ilk;
    var desc = (hedef.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).filter(function (x) { return x !== hid; });
    secenekler.forEach(function (g) { alanHata(g); g.removeAttribute('aria-invalid'); });
    if (!mesaj) {
      if (h) h.remove();
      if (desc.length) hedef.setAttribute('aria-describedby', desc.join(' ')); else hedef.removeAttribute('aria-describedby');
      return;
    }
    if (!h) {
      h = el('p', { class: 'ck-hata', id: hid });
      (fs || ilk.closest('.ck-alan') || ilk.parentElement).appendChild(h);
    }
    h.textContent = mesaj;
    ilk.setAttribute('aria-invalid', 'true');
    desc.unshift(hid);
    hedef.setAttribute('aria-describedby', desc.join(' '));
  }
  function grupMesaj(g) {
    var fs = g.closest('fieldset'), lg = fs && fs.querySelector('legend');
    var ad = lg ? lg.textContent.trim() : '';
    return g.dataset.ckMesaj || (ad ? metin(ad + ': bir seçenek seçin.', ad + ': choose an option.') : metin('Bir seçenek seçin.', 'Choose an option.'));
  }
  /* ck.formDogrula(form) → true/false; ilk hatalı alana odaklanır. novalidate ile kullanın. */
  function formDogrula(form) {
    var ilk = null, gruplar = {};
    hepsi('input, select, textarea', form).forEach(function (g) {
      if (!g.willValidate) return;
      if ((g.type === 'radio' || g.type === 'checkbox') && g.name && form.querySelectorAll('input[name="' + g.name.replace(/"/g, '\\"') + '"]').length > 1) {
        if (gruplar[g.name]) return;
        var secenekler = hepsi('input[name="' + g.name.replace(/"/g, '\\"') + '"]', form);
        gruplar[g.name] = true;
        var gecersiz = secenekler.filter(function (x) { return x.willValidate && !x.checkValidity(); })[0];
        grupHata(secenekler, gecersiz ? grupMesaj(gecersiz) : '');
        if (gecersiz && !ilk) ilk = secenekler[0];
        return;
      }
      if (g.checkValidity()) { alanHata(g); return; }
      alanHata(g, g.dataset.ckMesaj || varsayilanMesaj(g));
      if (!ilk) ilk = g;
    });
    if (ilk) ilk.focus();
    return !ilk;
  }
  function formBagla(form) {
    if (bagli(form, 'Form')) return;
    form.addEventListener('input', function (e) {
      var g = e.target;
      if (!g.getAttribute) return;
      if ((g.type === 'radio' || g.type === 'checkbox') && g.name) {
        var secenekler = hepsi('input[name="' + g.name.replace(/"/g, '\\"') + '"]', form);
        if (secenekler.length > 1 && secenekler.every(function (x) { return x.checkValidity(); })) grupHata(secenekler, '');
        return;
      }
      if (g.getAttribute('aria-invalid') === 'true' && g.checkValidity()) alanHata(g);
    });
  }

  /* ---------------- Tablo sıralama ---------------- */
  /* TR sayı: "1.250,50 ₺" → 1250.5, "%12,5" → 12.5, "−3" → -3, "₺3.400" → 3400. Ayrıştırılamayan → NaN
     (sıralamada her iki yönde de sona gider). data-deger varsa önce o okunur (Tur 1 #26). */
  function trSayi(v) {
    if (typeof v === 'number') return v;
    var t = String(v).replace(/[\s\u00a0\u202f]/g, '').replace(/[\u2212\u2013]/g, '-').replace(/[^\d.,-]/g, '');
    if (!t || !/\d/.test(t)) return NaN;
    var virgul = t.lastIndexOf(','), nokta = t.lastIndexOf('.');
    if (virgul > -1) t = t.replace(/\./g, '').replace(',', '.');            // TR: nokta binlik, virgül ondalık
    else if (nokta > -1 && /^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); // "3.400" binlik
    var n = parseFloat(t);
    return isFinite(n) ? n : NaN;
  }
  function tabloSirala(th) {
    var tablo = th.closest('table'), govde = tablo && tablo.tBodies[0];
    if (!govde) return;
    var sira = Array.prototype.indexOf.call(th.parentElement.children, th);
    var yon = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    hepsi('th[aria-sort]', tablo).forEach(function (x) { x.setAttribute('aria-sort', x === th ? yon : 'none'); });
    var sayisal = th.classList.contains('ck-sayi');
    var satirlar = Array.prototype.slice.call(govde.rows);
    satirlar.sort(function (a, b) {
      var ha = a.cells[sira], hb = b.cells[sira];
      var va = ha ? (ha.dataset.deger != null ? ha.dataset.deger : ha.textContent.trim()) : '';
      var vb = hb ? (hb.dataset.deger != null ? hb.dataset.deger : hb.textContent.trim()) : '';
      if (sayisal) {
        var na = trSayi(va), nb = trSayi(vb), ya = isNaN(na), yb = isNaN(nb);
        if (ya || yb) return ya === yb ? 0 : (ya ? 1 : -1); // boş/geçersiz hep sonda
        return yon === 'ascending' ? na - nb : nb - na;
      }
      var s = tr.karsilastir(va, vb);
      return yon === 'ascending' ? s : -s;
    });
    satirlar.forEach(function (r) { govde.appendChild(r); });
    var canli = tablo.parentElement.querySelector('.ck-tablo-durum');
    if (canli) canli.textContent = th.textContent.trim() + ', ' + (yon === 'ascending' ? metin('artan', 'ascending') : metin('azalan', 'descending'));
  }
  function siralaBagla(btn) {
    if (bagli(btn, 'Sirala')) return;
    btn.addEventListener('click', function () { tabloSirala(btn.closest('th')); });
  }

  /* ---------------- Genel klavye + dış tıklama ---------------- */
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    // 1) Görünür ipucu varsa Esc YALNIZ onu gizler; panel/çekmece aynı basışta kapanmaz (WCAG 1.4.13; Tur 1 #28).
    var ak = d.activeElement && d.activeElement.closest ? d.activeElement : null;
    var dar = d.documentElement.getAttribute('data-menu') === 'dar';
    var adaylar = [ak && ak.closest('.ck-ipucu-kap'), hepsi('.ck-ipucu-kap:hover').pop()];
    if (dar) adaylar.push(ak && ak.closest('.ck-yan__oge[data-ipucu]'), hepsi('.ck-yan__oge[data-ipucu]:hover').pop());
    var ipucu = adaylar.filter(function (x) { return x && !x.hasAttribute('data-gizle'); })[0];
    if (ipucu) {
      ipucu.setAttribute('data-gizle', '');
      if (ipucu.classList.contains('ck-yan__oge')) {
        var kaldir = function () { ipucu.removeAttribute('data-gizle'); ipucu.removeEventListener('mouseleave', kaldir); ipucu.removeEventListener('focusout', kaldir); };
        ipucu.addEventListener('mouseleave', kaldir);
        ipucu.addEventListener('focusout', kaldir);
      }
      // preventDefault: <dialog> içindeki ipucunda Esc dialog'un "cancel" varsayılanını da tetiklemesin;
      // ilk Esc yalnız ipucunu gizler, modal açık kalır (Tur 2 #14; test: ornek modal içi ipucu).
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // 2) Açık <dialog> içinde Esc dialog'a aittir (yerel cancel → close). Arka plandaki panel/çekmece aynı
    //    basışta kapanmaz; yalnız panel dialog'un içindeyse panel önce kapanır (Tur 2 #13).
    var dlgAcik = e.target && e.target.closest ? e.target.closest('dialog[open]') : null;
    if (dlgAcik && !(acikPanel && dlgAcik.contains(acikPanel.panel))) return;
    if (acikPanel) { e.preventDefault(); panelKapat(true); return; }
    if (cekmeceAcik()) { e.preventDefault(); cekmeceKapat(); return; }
    // 3) Son adım (Tur 3 #20): kalıcı toast varsa en yenisini kapat; odak toast'taysa geri taşınır.
    if (kalicilar.length) { e.preventDefault(); kalicilar[kalicilar.length - 1].kapat(); }
  });
  d.addEventListener('click', function (e) {
    if (acikPanel && !acikPanel.panel.contains(e.target) && !acikPanel.btn.contains(e.target)) panelKapat(false);
    if (cekmeceAcik() && e.target.closest('.ck-scrim')) cekmeceKapat();
    if (cekmeceAcik() && e.target.closest('.ck-yan a[href]')) cekmeceKapat(false);
    var ac = e.target.closest('[data-ck-modal-ac]');
    if (ac) { var dlg = d.getElementById(ac.getAttribute('data-ck-modal-ac')); if (dlg) { modalBagla(dlg); modalAc(dlg, ac); } }
  });
  // aria-disabled / aria-busy düğme gerçekten pasif: tıklama ve form gönderimi yakalama aşamasında
  // durdurulur; çift gönderim kit düzeyinde önlenir (STANDART "Yükleniyor"; Tur 1 #25).
  var ETKILESIMLI = 'button, a[href], input, [role="button"], [role="menuitem"], [role="tab"], [role="radio"], [role="checkbox"], [role="option"]';
  function pasifMi(x) { return !!x && (x.getAttribute('aria-disabled') === 'true' || x.getAttribute('aria-busy') === 'true'); }
  d.addEventListener('click', function (e) {
    var hedef = e.target.closest && e.target.closest(ETKILESIMLI);
    if (pasifMi(hedef)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  d.addEventListener('submit', function (e) {
    var f = e.target, gonderen = e.submitter;
    var mesgul = pasifMi(gonderen) || hepsi('button[type="submit"], button:not([type]), input[type="submit"]', f).some(function (b) {
      return b.form === f && b.getAttribute('aria-busy') === 'true';
    }) || f.getAttribute('aria-busy') === 'true';
    if (mesgul) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // Geniş ekrana geçince açık çekmeceyi kapat (inert kalmasın).
  if (w.matchMedia) {
    var genis = w.matchMedia('(min-width: 860px)');
    var g = function () { if (genis.matches) cekmeceKapat(false); };
    if (genis.addEventListener) genis.addEventListener('change', g); else if (genis.addListener) genis.addListener(g);
  }

  /* ---------------- Başlat ---------------- */
  function baslat(kok) {
    kok = kok || d;
    // Canlı bölgeler sayfa açılışında DOM'da olsun: yeni eklenen bölgeye yazılan ilk duyuru
    // bazı ekran okuyucularda kaçırılır (Tur 1 #23).
    if (kok === d && d.body) toastBolge();
    hepsi('.ck-seg[role="radiogroup"]', kok).forEach(segBagla);
    hepsi('[data-ck-tema]', kok).forEach(temaBagla);
    hepsi('.ck-sekmeler', kok).forEach(sekmeBagla);
    hepsi('[data-ck-daralt]', kok).forEach(daraltBagla);
    hepsi('[data-ck-cekmece]', kok).forEach(cekmeceBagla);
    hepsi('[data-ck-acilir]', kok).forEach(acilirBagla);
    hepsi('dialog.ck-modal', kok).forEach(modalBagla);
    hepsi('.ck-ipucu-kap', kok).forEach(ipucuBagla);
    hepsi('th[aria-sort] > button', kok).forEach(siralaBagla);
    hepsi('form[data-ck-dogrula]', kok).forEach(formBagla);
  }

  w.ck = {
    surum: '1.3.1',
    baslat: baslat,
    el: el, ikon: ikon,
    toast: toast, onayla: onayla,
    modal: { ac: modalAc, kapat: function (dlg, v) { if (dlg && dlg.open) dlg.close(v || ''); } },
    cekmece: { ac: cekmeceAc, kapat: cekmeceKapat },
    alanHata: alanHata, formDogrula: formDogrula,
    hataMetni: hataMetni,
    tabloSirala: tabloSirala, trSayi: trSayi,
    tr: tr
  };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { baslat(); }, { once: true });
  else baslat();
})(window, document);
