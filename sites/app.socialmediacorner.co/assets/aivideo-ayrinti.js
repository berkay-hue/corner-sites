/* aivideo-ayrinti.js?v=f3 — AI Video başlangıç formu: Ayrıntılar yerleşimi ve kit kontrolleri (UX bölüm 3: A06, A07, A17; YOL O6, O9).
   aivideo.js'ten ÖNCE yüklenir (aivideo.js 889 satır bütçesinde; yerleşim ve kit uyarlaması burada). Form değerleri, name/id'ler ve
   gönderilen brif biçimi değişmez: elemanlar yalnız taşınır ya da sarılır, değer ve dinleyici kendi yerinde kalır.
   - grupla(o) → {icerik, gorunum, ses}: Ayrıntılar'daki 10+ alan üç fieldset + legend altında, anlamlı sırada (G4-1; "ses" grubunun
     görünen adı "Dil ve ton": formda müzik/seslendirme alanı yok, TR "Ses" yanlış beklenti kurar — inceleme B8):
       İçerik: hedef kitle + amaç (yan yana) · hedef süre · kaynaklı rakamlar · Yaratıcı brifi (yalnız Yaratıcı kipte görünür; açılırsız, G4-4)
       Görünüm: en-boy oranı · stil (Yaratıcı notuyla) · palet · marka renkleri · logo (+ logo ayarları)
       Dil ve ton: video dili + ton (videonun nasıl konuştuğu)
     o = {EN, ic (Ayrıntılar içi), kitle, amac, ton, rak (kontroller), ayar (aivideo.js ayarlar() dönüşü), br (SmcAvBrif.form ya da null)}.
   - kitlestir(kok): select → kit ck-secim (select.ck-girdi + span.ck-secim; label for=id aynen), label.onay → kit ck-onay (O9).
     Sonradan eklenen kontroller (Kütüphanemden kutusu gibi) MutationObserver ile aynı kalıba girer; işlem tekrar edilebilir.
   - dosya(o) → {dugme, ad, esitle(blob)}: yerel "Dosya Seç" yerine gizli file girdisi + "Logo seç" düğmesi (SMC btn-cizgi) + seçilen
     dosyanın adı (O9; Kütüphane yükleme deseni). Düğmenin adı görünen metni ("Logo seç"; etiket for ile girdide kalır, "Logo" iki kez
     okunmaz — B6), açıklaması dosya adı + ipucu + hata. Girdinin aria-invalid'i düğmeye yansır (studyo .alan-k [aria-invalid] hata
     çerçevesi; B5). "Logoyu kaldır" sonrası odak "Logo seç"e döner (kaldır gizlenince odak sayfa gövdesine düşmesin; B4). Uzun dosya adı
     tek satırda kesilir, tam adı title'da ve açıklamada (B10).
     esitle: düğme girdinin disabled durumunu (üretim kilidi, bileşen yok) ve logonun var/yok hâlini izler.
     UX bölüm 9 (O9): o.tur === 'ses' → aynı desen düzenleyicinin Ses sekmesindeki "Kendi ses dosyam" girdisi için ("Ses dosyası seç" /
     "Ses dosyasını değiştir"); girdi, accept ve change dinleyicisi aivideo.js'te aynen kalır.
   - eylem(o) → {kisa, olc}: o = {EN, ml (maliyet satırı), sira (.av-eylem)}. Yapışkan eylem satırı (≤860; bant açıkken masaüstünde de)
     maliyet satırından kopunca (satır ml'nin üstüne kaydıysa = yapışık) satırın başında kısa özet görünür: "Bu video 10 kredi kullanır."
     (ml'nin ilk parçası; data-av-yapisik + CSS). Tam satır akışta kalır ve ekran okuyucu onu okur: özet aria-hidden (O11/O16, B1).
   DOM yalnız createElement/textContent/setAttribute. Ağ yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = m; else if (kok) kok.SmcAvAyrinti = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var METIN = {
    tr: { icerik: 'İçerik', gorunum: 'Görünüm', ses: 'Dil ve ton', logoSec: 'Logo seç', logoDegis: 'Logoyu değiştir', yok: 'Dosya seçilmedi', secildi: 'Logo seçildi',
      sesSec: 'Ses dosyası seç', sesDegis: 'Ses dosyasını değiştir', sesSecildi: 'Ses dosyası seçildi' },
    en: { icerik: 'Content', gorunum: 'Look', ses: 'Language and tone', logoSec: 'Choose logo', logoDegis: 'Change logo', yok: 'No file chosen', secildi: 'Logo selected',
      sesSec: 'Choose audio file', sesDegis: 'Change audio file', sesSecildi: 'Audio file selected' }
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
    var doc = i.ownerDocument || w.document, M0 = METIN[x.EN ? 'en' : 'tr'];
    var M = x.tur === 'ses' ? { logoSec: M0.sesSec, logoDegis: M0.sesDegis, yok: M0.yok, secildi: M0.sesSecildi } : M0;
    var id = i.id || 'av-dosya';
    var sat = el(doc, 'div', 'av-dosya'), b = el(doc, 'button', 'btn btn-cizgi btn-kucuk av-dosya-sec', M.logoSec), ad = el(doc, 'span', 'av-dosya-ad', M.yok);
    b.type = 'button'; b.id = id + '-d'; ad.id = id + '-ad';
    i.classList.add('ck-gizli'); i.tabIndex = -1;
    b.setAttribute('aria-describedby', [ad.id, i.getAttribute('aria-describedby'), i._hata && i._hata.id].filter(Boolean).join(' '));
    b.addEventListener('click', function () { if (!i.disabled) i.click(); });
    /* B4: kaldır dinleyicisinden (aivideo.js) SONRA çalışır; kaldırıldıysa (düğme gizlendi) odak aynı satırdaki seçme düğmesine */
    if (x.sil) x.sil.addEventListener('click', function () { if (x.sil.hidden && !b.disabled) try { b.focus(); } catch (_) {} });
    /* B5: alan hatası (aria-invalid) görünür kontrolde de: çerçeve + ekran okuyucu "geçersiz" */
    function gecersiz() { if (i.getAttribute('aria-invalid') === 'true') b.setAttribute('aria-invalid', 'true'); else b.removeAttribute('aria-invalid'); }
    gecersiz();
    if (w.MutationObserver) new w.MutationObserver(gecersiz).observe(i, { attributes: true, attributeFilter: ['aria-invalid'] });
    i.parentNode.insertBefore(sat, i);
    koy(sat, [i, b, ad, x.sil]);
    function esitle(blob) {
      var v = !!blob;
      b.disabled = !!i.disabled;
      b.textContent = v ? M.logoDegis : M.logoSec;
      ad.textContent = v ? (typeof blob.name === 'string' && blob.name ? blob.name : M.secildi) : M.yok;
      ad.setAttribute('title', ad.textContent);
      if (v) ad.removeAttribute('data-bos'); else ad.setAttribute('data-bos', '');
    }
    esitle(x.blob || null);
    return { dugme: b, ad: ad, esitle: esitle };
  }

  /* B1: yapışkan satır maliyet satırının üstüne kaydıysa (ml.bottom > sira.top) yapışık; ml gizli/boşsa özet de gizli */
  function eylem(o) {
    var x = o || {}, ml = x.ml, sira = x.sira;
    if (!ml || !sira || !sira.insertBefore) return null;
    var doc = sira.ownerDocument || w.document, kisa = el(doc, 'p', 'av-maliyet-kisa');
    kisa.setAttribute('aria-hidden', 'true');
    sira.insertBefore(kisa, sira.firstChild);
    function yaz() {
      var t = (ml.textContent || '').split(' · ')[0].replace(/\.$/, '');
      kisa.textContent = t ? t.charAt(0).toLocaleUpperCase(x.EN ? 'en' : 'tr') + t.slice(1) + '.' : '';
      kisa.hidden = !!ml.hidden || !t;
    }
    var bekliyor = false;
    function olc() {
      bekliyor = false;
      if (sira.isConnected === false) { if (doc.removeEventListener) doc.removeEventListener('scroll', iste, true); if (w.removeEventListener) w.removeEventListener('resize', iste); return; }
      var y = !ml.hidden && ml.getClientRects().length > 0 && sira.getBoundingClientRect().top < ml.getBoundingClientRect().bottom - 1;
      if (y) sira.setAttribute('data-av-yapisik', ''); else sira.removeAttribute('data-av-yapisik');
    }
    function iste() { if (bekliyor) return; bekliyor = true; if (w.requestAnimationFrame) w.requestAnimationFrame(olc); else setTimeout(olc, 16); }
    yaz();
    if (w.MutationObserver) new w.MutationObserver(function () { yaz(); iste(); }).observe(ml, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
    /* kaydırma hangi kapta olursa olsun (yakalama evresi) */
    if (doc.addEventListener) doc.addEventListener('scroll', iste, { passive: true, capture: true });
    if (w.addEventListener) w.addEventListener('resize', iste);
    iste();
    return { kisa: kisa, olc: olc };
  }

  return { METIN: METIN, grupla: grupla, kitlestir: kitlestir, dosya: dosya, eylem: eylem };
});
