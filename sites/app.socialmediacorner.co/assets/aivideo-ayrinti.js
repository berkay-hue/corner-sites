/* aivideo-ayrinti.js?v=f1 — AI Video başlangıç formu: Ayrıntılar yerleşimi ve kit kontrolleri (UX bölüm 3: A06, A07, A17; YOL O6, O9).
   aivideo.js'ten ÖNCE yüklenir (aivideo.js 889 satır bütçesinde; yerleşim ve kit uyarlaması burada). Form değerleri, name/id'ler ve
   gönderilen brif biçimi değişmez: elemanlar yalnız taşınır ya da sarılır, değer ve dinleyici kendi yerinde kalır.
   - grupla(o) → {icerik, gorunum, ses}: Ayrıntılar'daki 10+ alan üç fieldset + legend altında, anlamlı sırada (G4-1):
       İçerik: hedef kitle + amaç (yan yana) · hedef süre · kaynaklı rakamlar · Yaratıcı brifi (yalnız Yaratıcı kipte görünür; açılırsız, G4-4)
       Görünüm: en-boy oranı · stil (Yaratıcı notuyla) · palet · marka renkleri · logo (+ logo ayarları)
       Ses: video dili + ton (videonun nasıl konuştuğu)
     o = {EN, ic (Ayrıntılar içi), kitle, amac, ton, rak (kontroller), ayar (aivideo.js ayarlar() dönüşü), br (SmcAvBrif.form ya da null)}.
   - kitlestir(kok): select → kit ck-secim (select.ck-girdi + span.ck-secim; label for=id aynen), label.onay → kit ck-onay (O9).
     Sonradan eklenen kontroller (Kütüphanemden kutusu gibi) MutationObserver ile aynı kalıba girer; işlem tekrar edilebilir.
   - dosya(o) → {dugme, ad, esitle(blob)}: yerel "Dosya Seç" yerine gizli file girdisi + "Logo seç" düğmesi (SMC btn-cizgi) + seçilen
     dosyanın adı (O9; Kütüphane yükleme deseni). Düğmenin adı etiketi de okur (aria-labelledby), açıklaması dosya adı + ipucu + hata.
     esitle: düğme girdinin disabled durumunu (üretim kilidi, bileşen yok) ve logonun var/yok hâlini izler.
   DOM yalnız createElement/textContent/setAttribute. Ağ yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = m; else if (kok) kok.SmcAvAyrinti = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var METIN = {
    tr: { icerik: 'İçerik', gorunum: 'Görünüm', ses: 'Ses', logoSec: 'Logo seç', logoDegis: 'Logoyu değiştir', yok: 'Dosya seçilmedi', secildi: 'Logo seçildi' },
    en: { icerik: 'Content', gorunum: 'Look', ses: 'Voice', logoSec: 'Choose logo', logoDegis: 'Change logo', yok: 'No file chosen', secildi: 'Logo selected' }
  };
  function el(doc, ad, sinif, yazi) {
    var e = doc.createElement(ad);
    if (sinif) e.className = sinif;
    if (yazi != null) e.textContent = yazi;
    return e;
  }
  function sinifVar(e, s) { return !!(e && typeof e.className === 'string' && (' ' + e.className + ' ').indexOf(' ' + s + ' ') >= 0); }
  /* kontrolün alan kabı (.alan-k); select ck-secim'e sarılmışsa bir üst */
  function alan(x) {
    var p = x && x.parentNode;
    if (p && sinifVar(p, 'ck-secim')) p = p.parentNode;
    return p || null;
  }
  function grup(doc, ad, sinif) {
    var f = el(doc, 'fieldset', 'av-ayr-grup ' + sinif);
    f.appendChild(el(doc, 'legend', null, ad));
    return f;
  }
  function koy(kap, l) { l.forEach(function (x) { if (x) kap.appendChild(x); }); return kap; }
  function bosalt(e) { if (e && e.parentNode && !(e.children && e.children.length)) e.parentNode.removeChild(e); }

  function grupla(o) {
    var x = o || {}, ic = x.ic, A = x.ayar;
    if (!ic || !A) return null;
    var doc = ic.ownerDocument || w.document, M = METIN[x.EN ? 'en' : 'tr'];
    var kitleK = alan(x.kitle), amacK = alan(x.amac), tonK = alan(x.ton), rakK = alan(x.rak);
    /* boşalan eski kaplar (amaç+ton ızgarası, ayar ızgarası) kaldırılır: boş flex öğesi araya boşluk koymasın */
    var eskiIz = amacK && amacK.parentNode, eskiAyar = A.oran && A.oran.parentNode;
    /* Yaratıcı notu (aivideo.js tarzKip) stilin hemen ardında durur; kurulmuşsa stille birlikte taşınır */
    var tarzYok = A.tarz && A.tarz.nextSibling && sinifVar(A.tarz.nextSibling, 'av-tarz-yok') ? A.tarz.nextSibling : null;
    var logoK = A.logo && A.logo.k, logoAy = logoK && logoK.nextSibling && sinifVar(logoK.nextSibling, 'av-logo-ayar') ? logoK.nextSibling : null;

    var g1 = grup(doc, M.icerik, 'av-ayr-icerik');
    koy(g1, [koy(el(doc, 'div', 'av-izgara av-ayr-cift'), [kitleK, amacK]), A.sure, rakK, x.br && x.br.kok]);
    var g2 = grup(doc, M.gorunum, 'av-ayr-gorunum');
    koy(g2, [koy(el(doc, 'div', 'av-izgara av-ayar-izgara'), [A.oran, A.tarz, tarzYok, A.palet]), A.renk && A.renk.kap, logoK, logoAy]);
    var g3 = grup(doc, M.ses, 'av-ayr-ses');
    koy(g3, [koy(el(doc, 'div', 'av-izgara av-ayr-cift'), [A.dil, tonK])]);
    koy(ic, [g1, g2, g3]);
    bosalt(eskiIz); bosalt(eskiAyar);
    return { icerik: g1, gorunum: g2, ses: g3 };
  }

  function kitYap(k) {
    var doc = k.ownerDocument || w.document;
    [].slice.call(k.querySelectorAll('select')).forEach(function (s) {
      if (!s.parentNode || sinifVar(s.parentNode, 'ck-secim')) return;
      s.classList.add('ck-girdi');
      var sp = el(doc, 'span', 'ck-secim');
      s.parentNode.insertBefore(sp, s);
      sp.appendChild(s);
    });
    [].slice.call(k.querySelectorAll('label.onay')).forEach(function (l) { l.classList.remove('onay'); l.classList.add('ck-onay'); });
  }
  function kitlestir(k) {
    if (!k || typeof k.querySelectorAll !== 'function') return;
    kitYap(k);
    var MO = w.MutationObserver;
    if (!MO || k._avKit) return;
    /* yalnız eleman eklenince (metin değişimi, sayaç vb. değil) */
    k._avKit = new MO(function (l) {
      for (var i = 0; i < l.length; i++) {
        var a = l[i].addedNodes || [];
        for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1) { kitYap(k); return; }
      }
    });
    k._avKit.observe(k, { childList: true, subtree: true });
  }

  function dosya(o) {
    var x = o || {}, i = x.i, k = x.k;
    if (!i || !k) return null;
    var doc = i.ownerDocument || w.document, M = METIN[x.EN ? 'en' : 'tr'];
    var lb = k.querySelector ? k.querySelector('label') : null, id = i.id || 'av-dosya';
    var sat = el(doc, 'div', 'av-dosya'), b = el(doc, 'button', 'btn btn-cizgi btn-kucuk av-dosya-sec', M.logoSec), ad = el(doc, 'span', 'av-dosya-ad', M.yok);
    b.type = 'button'; b.id = id + '-d'; ad.id = id + '-ad';
    i.classList.add('ck-gizli'); i.tabIndex = -1;
    if (lb) { if (!lb.id) lb.id = id + '-e'; b.setAttribute('aria-labelledby', lb.id + ' ' + b.id); }
    b.setAttribute('aria-describedby', [ad.id, i.getAttribute('aria-describedby'), i._hata && i._hata.id].filter(Boolean).join(' '));
    b.addEventListener('click', function () { if (!i.disabled) i.click(); });
    i.parentNode.insertBefore(sat, i);
    koy(sat, [i, b, ad, x.sil]);
    function esitle(blob) {
      var v = !!blob;
      b.disabled = !!i.disabled;
      b.textContent = v ? M.logoDegis : M.logoSec;
      ad.textContent = v ? (typeof blob.name === 'string' && blob.name ? blob.name : M.secildi) : M.yok;
      if (v) ad.removeAttribute('data-bos'); else ad.setAttribute('data-bos', '');
    }
    esitle(x.blob || null);
    return { dugme: b, ad: ad, esitle: esitle };
  }

  return { METIN: METIN, grupla: grupla, kitlestir: kitlestir, dosya: dosya };
});
