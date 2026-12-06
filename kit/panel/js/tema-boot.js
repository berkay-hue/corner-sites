/*
 * Corner Panel Kiti — tema-boot.js (sürüm 1.3.0)
 * <head> içinde, CSS'ten ÖNCE, eşzamanlı (defer/async YOK) yüklenir; ilk boyamadan önce temayı ve menü
 * genişliğini <html> üzerine yazar → koyu temada beyaz flaş ve menü zıplaması (CLS) olmaz.
 * CSP: script-src 'self' ile çalışır (harici dosya, eval yok, satır içi stil yok).
 *
 *   <script src="/kit/js/tema-boot.js"
 *           data-anahtar="sc_tema"          (localStorage anahtarı; varsayılan "ck_tema")
 *           data-varsayilan="sistem"        (sistem | acik | koyu; CRM için "koyu")
 *           data-eski="sc_theme,crm.tema"   (taşınacak eski anahtarlar, virgülle)
 *           data-dil="en"                   (yazılacak değerler light/dark/system olsun)
 *           data-menu-anahtar="ck_menu"></script>
 *
 * Değer sözlüğü: acik|light → açık, koyu|dark → koyu, sistem|system|auto|"" → sistem.
 * Dışa açılan API: window.ckTema { al, kaydet, uygula, koyuMu, anahtar }, window.ckMenu { darMi, kaydet, anahtar }.
 * Sekme eşitleme: storage olayında anahtar eşleşirse ya da ev.key === null (localStorage.clear()) ise yeniden okunur.
 * Olay: document üzerinde "ck-tema" (detail: { secim, koyu }).
 * data-sistem="koyu|acik" (Tur 3 #28): işletim sistemi tercihinin aynası, seçimden bağımsız her zaman yazılır ve
 * OS değişince anında güncellenir. Tek koyu bloklu uygulamalar (ör. Sales app/tokens.css
 * :root[data-sistem=koyu]:not([data-theme=acik])) @media bloğunu çoğaltmadan Sistem seçimini izler.
 */
(function () {
  'use strict';
  var d = document, kok = d.documentElement;
  var s = d.currentScript;
  var ds = (s && s.dataset) || {};
  var ANAHTAR = ds.anahtar || 'ck_tema';
  var MENU = ds.menuAnahtar || 'ck_menu';
  var EN = ds.dil === 'en';
  var VARSAYILAN = normal(ds.varsayilan) || 'sistem';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function normal(v) {
    v = String(v == null ? '' : v).trim().toLowerCase(); // lint-izin: ASCII depolama değeri (acik/koyu/light/dark); tr yerelinde LIGHT→lıght olurdu
    if (v === 'acik' || v === 'açık' || v === 'light') return 'acik';
    if (v === 'koyu' || v === 'dark') return 'koyu';
    if (v === 'sistem' || v === 'system' || v === 'auto') return 'sistem';
    return '';
  }
  function disaYaz(secim) {
    if (!EN) return secim;
    return secim === 'acik' ? 'light' : secim === 'koyu' ? 'dark' : 'system';
  }
  function oku(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function sil(k) { try { window.localStorage.removeItem(k); } catch (e) { /* depolama kapalı */ } }

  // Eski anahtarları bir kez taşı (yeni anahtar boşsa).
  if (!normal(oku(ANAHTAR)) && ds.eski) {
    var eskiler = ds.eski.split(',');
    for (var i = 0; i < eskiler.length; i++) {
      var ad = eskiler[i].trim();
      if (!ad || ad === ANAHTAR) continue;
      var e = normal(oku(ad));
      if (e) { if (yaz(ANAHTAR, disaYaz(e))) sil(ad); break; }
    }
  }

  function al() { return normal(oku(ANAHTAR)) || VARSAYILAN; }
  function koyuMu(secim) {
    secim = secim || al();
    return secim === 'koyu' || (secim === 'sistem' && !!(mq && mq.matches));
  }

  // theme-color meta'ları: özgün içerik + media saklanır, elle seçimde hepsi seçilen renge çekilir.
  var metalar = null;
  function metaTopla() {
    if (metalar) return metalar;
    metalar = [];
    var liste = d.querySelectorAll('meta[name="theme-color"]');
    for (var j = 0; j < liste.length; j++) {
      var m = liste[j];
      metalar.push({ el: m, icerik: m.getAttribute('content') || '', medya: m.getAttribute('media') || '' });
    }
    return metalar;
  }
  function metaRengi(koyu) {
    var ml = metaTopla(), yedek = '';
    for (var j = 0; j < ml.length; j++) {
      var md = ml[j].medya;
      if (koyu && md.indexOf('dark') !== -1) return ml[j].icerik;
      if (!koyu && md.indexOf('light') !== -1) return ml[j].icerik;
      if (!md) yedek = ml[j].icerik;
    }
    return yedek;
  }
  // theme-color = üst çubuk token'ı --ck-ust-bg (Tur 2 #24): tarayıcı çubuğu ile .ck-ust tek parça görünsün.
  // CSS yüklendiyse hesaplanan değer okunur (özel özellikte var() çözülmüş gelir); yüklenmediyse (ilk boyama
  // öncesi) HTML'deki meta içeriği kullanılır — o içerik de --ck-ust-bg ile aynı yazılmalı (ENTEGRASYON §1.2).
  function ustRengi() {
    try { return (window.getComputedStyle(kok).getPropertyValue('--ck-ust-bg') || '').trim(); } catch (e) { return ''; }
  }
  function metaUygula(secim) {
    var ml = metaTopla();
    if (!ml.length) return;
    var renk = secim === 'sistem' ? '' : (ustRengi() || metaRengi(secim === 'koyu'));
    for (var j = 0; j < ml.length; j++) {
      var o = ml[j];
      if (secim === 'sistem' || !renk) {
        o.el.setAttribute('content', o.icerik);
        if (o.medya) o.el.setAttribute('media', o.medya);
      } else {
        o.el.setAttribute('content', renk);
        o.el.removeAttribute('media');
      }
    }
  }

  function sistemYaz() { kok.setAttribute('data-sistem', mq && mq.matches ? 'koyu' : 'acik'); }

  function uygula(secim) {
    secim = normal(secim) || al();
    sistemYaz();
    if (secim === 'sistem') kok.removeAttribute('data-theme');
    else kok.setAttribute('data-theme', EN ? disaYaz(secim) : secim);
    kok.setAttribute('data-tema-secim', secim);
    var koyu = koyuMu(secim);
    if (d.readyState !== 'loading') metaUygula(secim);
    try {
      d.dispatchEvent(new CustomEvent('ck-tema', { detail: { secim: secim, koyu: koyu } }));
    } catch (er) { /* eski tarayıcı: olay yok, tema yine uygulandı */ }
    return koyu;
  }
  function kaydet(secim) {
    secim = normal(secim);
    if (!secim) return false;
    if (secim === VARSAYILAN && VARSAYILAN === 'sistem') sil(ANAHTAR);
    else yaz(ANAHTAR, disaYaz(secim));
    uygula(secim);
    return true;
  }

  // Menü genişliği tercihi. Hangi genişlikte dar raya geçileceğini CSS belirler (kit ≥ 860 px; uygulama kendi
  // eşiğini kendi kuralında verir, ör. Sales 1280 px). Bu dosya yalnız tercihi saklar ve data-menu'yü yazar.
  function darMi() { return oku(MENU) === 'dar'; }
  function menuKaydet(dar) {
    if (dar) { kok.setAttribute('data-menu', 'dar'); yaz(MENU, 'dar'); }
    else { kok.removeAttribute('data-menu'); sil(MENU); }
  }

  uygula(al());
  if (darMi()) kok.setAttribute('data-menu', 'dar');

  // DOM hazır olunca meta'ları da senkronla (head'de script meta'lardan önce olabilir).
  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', function () { metaUygula(al()); }, { once: true });
  }
  // Stil dosyaları yüklenince elle seçimde meta'yı hesaplanan --ck-ust-bg'ye çek (DOMContentLoaded CSS'i beklemez).
  window.addEventListener('load', function () { if (al() !== 'sistem') metaUygula(al()); }, { once: true });
  // İşletim sistemi teması değişince "sistem" seçimindeyken olay yay.
  if (mq) {
    var dinle = function () { sistemYaz(); if (al() === 'sistem') uygula('sistem'); };
    if (mq.addEventListener) mq.addEventListener('change', dinle);
    else if (mq.addListener) mq.addListener(dinle);
  }
  // Başka sekmede değişirse eşitle.
  // ev.key === null: başka sekme localStorage.clear() çağırdı (HTML Standard, "storage" olayı) → ikisini de yeniden oku.
  window.addEventListener('storage', function (ev) {
    if (ev.key === ANAHTAR || ev.key === null) uygula(al());
    if (ev.key === MENU || ev.key === null) { if (darMi()) kok.setAttribute('data-menu', 'dar'); else kok.removeAttribute('data-menu'); }
  });

  window.ckTema = { al: al, kaydet: kaydet, uygula: uygula, koyuMu: koyuMu, anahtar: ANAHTAR };
  window.ckMenu = { darMi: darMi, kaydet: menuKaydet, anahtar: MENU };
})();
