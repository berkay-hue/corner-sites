/* F18-8 AI Video: "Viral paketi al" kartı. global SmcAvViral.
   /gen/quota yanıtında aivideo_kredi.viral yalnız AIVIDEO_F18 'viral' bayrağı kullanıcıya açıksa gelir (varsayılan: yalnız yönetim).
   Kart yalnız Basic planda ve Viral bakiyesi (plan içi + paket) 0 iken görünür; satın alma = tanıtım sitesindeki iletişim formu
   (taban menüdeki a[data-teklif] kökeninden okunur, kodda sabit dış adres yok). Ağ: yalnız POST /gen/quota (Bearer).
   DOM yalnız textContent/createElement.
   F18-3: Viral kip anahtarı (kipAnahtar; yalnız aivideo_kredi.viral varsa ve kilitli değilse görünür), B kancası değişimi
   (kancaDegistir/kancaDugme) ve viral hata metinleri. /gen/quota isteği sayfa başına bir kez (quotaAl, paylaşılan söz). */
(function (kok, kur) {
  'use strict';
  var api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvViral) kok.SmcAvViral = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';
  var METIN = {
    tr: { baslik: 'Viral paketi al', govde: 'Viral video hakkın kalmadı. Tek video 239 TL, 5’li paket 899 TL (KDV dahil, 12 ay geçerli).',
      not: 'Ödeme sonrası 1 iş günü içinde tanımlanır.', dugme: 'Paket talep et' },
    en: { baslik: 'Buy a Viral pack', govde: 'You have no Viral videos left. Single video $5, pack of 5 $19 (VAT included, valid for 12 months).',
      not: 'Added within 1 business day after payment.', dugme: 'Request a pack' },
  };
  /* F18-3: viral kip metinleri; puan/kanca seçimi her yerde "deneysel, garanti değil" */
  var KIP_METIN = {
    tr: { etiket: 'Viral video (deneysel)', not: 'Kısa sahneler ve 3–5 kanca adayından seçilen açılış. Viral seçimi deneyseldir, garanti değildir. Viral hakkından 1 düşer.',
      b: 'B kancasını dene', a: 'A kancasına dön', kancaNot: 'Kanca seçimi deneysel, garanti değil.',
      bDuyur: 'B kancası açılış sahnesine kondu.', aDuyur: 'A kancası geri kondu.',
      viral_hak: 'Viral video hakkın kalmadı.', viral_kilit: 'Viral video deneme hesabında ve süresi biten denemede açık değil.',
      isleniyor: 'Bu proje için viral video zaten hazırlanıyor; biraz sonra tekrar dene.',
      yarNot: 'Yaratıcı moddayken işaretlersen mod Standart\'a alınır.',
      stdDuyur: 'Viral video Standart modda üretilir; mod Standart\'a alındı.',
      yarDuyur: 'Yaratıcı modda viral seçeneği kullanılmaz; Viral işareti kaldırıldı.' },
    en: { etiket: 'Viral video (experimental)', not: 'Short scenes and an opening picked from 3–5 hook candidates. The viral choice is experimental, not a guarantee. Uses 1 Viral video.',
      b: 'Try hook B', a: 'Back to hook A', kancaNot: 'Hook choice is experimental, not a guarantee.',
      bDuyur: 'Hook B is now in the opening scene.', aDuyur: 'Hook A is back.',
      viral_hak: 'You have no Viral videos left.', viral_kilit: 'Viral video is not available on the demo or an ended trial.',
      isleniyor: 'A viral video for this project is already being prepared; try again shortly.',
      yarNot: 'Ticking it in Creative mode switches the mode to Standard.',
      stdDuyur: 'Viral videos are made in Standard mode; the mode was switched to Standard.',
      yarDuyur: 'The viral option is not used in Creative mode; Viral was unticked.' },
  };
  function sayi(x) { return typeof x === 'number' && isFinite(x) && x >= 0 ? x : null; }
  /* gosterilsinMi(quota) → true yalnız plan basic, viral alanı var ve dahil+paket = 0 */
  function gosterilsinMi(q) {
    var v = q && q.aivideo_kredi && q.aivideo_kredi.viral;
    if (!q || q.plan !== 'basic' || !v || typeof v !== 'object') return false;
    var a = sayi(v.dahil_kalan), b = sayi(v.paket_kalan);
    return a !== null && b !== null && a + b === 0;
  }
  function baglanti(en, taban) {
    taban = String(taban || '').replace(/\/+$/, '');
    if (!/^https:\/\//.test(taban)) return '';
    return taban + (en ? '/en/contact?konu=Viral%20pack#form' : '/iletisim?konu=Viral%20paketi#form');
  }
  function tanitimKoku(d) {
    try {
      var a = d && d.querySelector && d.querySelector('a[data-teklif]');
      var u = a ? new URL(a.href) : null;
      return u && u.protocol === 'https:' ? u.origin : '';
    } catch (_) { return ''; }
  }
  /* kart(d, en, href) → <section>; href boşsa düğme yok */
  function kart(d, en, href) {
    var M = METIN[en ? 'en' : 'tr'];
    var s = d.createElement('section'); s.className = 'ck-kart av-kart av-viral'; s.id = 'av-viral';
    s.setAttribute('aria-labelledby', 'h-av-viral');
    var h = d.createElement('h2'); h.id = 'h-av-viral'; h.textContent = M.baslik; s.appendChild(h);
    var p = d.createElement('p'); p.textContent = M.govde; s.appendChild(p);
    var n = d.createElement('p'); n.className = 'ince'; n.textContent = M.not; s.appendChild(n);
    if (href) { var a = d.createElement('a'); a.className = 'btn btn-cizgi'; a.href = href; a.textContent = M.dugme; s.appendChild(a); }
    return s;
  }
  function jeton(w) {
    var ds = [];
    try { ds.push(w.sessionStorage); } catch (_) {}
    try { ds.push(w.localStorage); } catch (_) {}
    for (var i = 0; i < ds.length; i++) {
      var v = null; try { v = ds[i] && ds[i].getItem('smc-oturum'); } catch (_) { v = null; }
      if (!v) continue;
      var t = v;
      if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (_) { t = null; } }
      if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
    }
    return null;
  }
  function anon(w) {
    var a = '';
    try { a = w.localStorage.getItem('smc-anon') || ''; } catch (_) { a = ''; }
    if (/^[0-9a-f-]{36}$/.test(a)) return a;
    try { a = w.crypto && typeof w.crypto.randomUUID === 'function' ? w.crypto.randomUUID() : ''; } catch (_) { a = ''; }
    if (a) { try { w.localStorage.setItem('smc-anon', a); } catch (_) {} }
    return a;
  }
  /* F18-3: kipGoster(quota) → viral alanı varsa ve kilitli değilse true (plan sınırı sunucuda; hak 0 ise 402 + paket kartı) */
  function kipGoster(q) {
    var v = q && q.aivideo_kredi && q.aivideo_kredi.viral;
    return !!v && typeof v === 'object' && v.kilitli !== true;
  }
  /* kipAnahtar(d, en) → { kok, viral(), goster(b), yaratici(b), isaretle(b), degisti(fn, duyur) }; gizli başlar.
     Sunucu kipi tek değerli (viral ya da yaratici): anahtar hiç pasifleşmez, iki seçim birbirini kapatır.
     yaratici(b): Yaratıcı kipe geçişte ipucuna davranış notu eklenir; anahtar görünür ve işaretliyse işaret kalkar → duyuru metni döner ('' değilse).
     degisti(fn, duyur): kullanıcı işaretleyince fn() çağrılır (Yaratıcıdaysa kipi Standart'a alır, aldıysa true) → duyur(stdDuyur) */
  function kipAnahtar(d, en) {
    var M = KIP_METIN[en ? 'en' : 'tr'];
    var kok = d.createElement('div'); kok.className = 'av-viral-kip'; kok.hidden = true;
    var lb = d.createElement('label'), inp = d.createElement('input');
    inp.type = 'checkbox'; inp.id = 'av-viral-kip'; inp.name = 'viral';
    lb.appendChild(inp); lb.appendChild(d.createTextNode(' ' + M.etiket)); kok.appendChild(lb);
    var p = d.createElement('p'); p.className = 'ipucu'; p.id = 'av-viral-kip-not'; p.textContent = M.not; kok.appendChild(p);
    inp.setAttribute('aria-describedby', 'av-viral-kip-not');
    /* viral(): F15 üretim kilidi kutuyu disabled yapar; seçim kilitte de okunur (gönderimde kilit gövdeden önce kurulur) */
    var dinle = [];
    inp.addEventListener('change', function () {
      if (!inp.checked) return;
      dinle.forEach(function (x) { var r = false; try { r = x.fn(); } catch (_) { r = false; } if (r && typeof x.duyur === 'function') x.duyur(M.stdDuyur); });
    });
    return { kok: kok, viral: function () { return !kok.hidden && inp.checked; },
      goster: function (b) { kok.hidden = !b; },
      yaratici: function (b) {
        p.textContent = b ? M.not + ' ' + M.yarNot : M.not;
        if (!b || kok.hidden || !inp.checked) return '';
        inp.checked = false; return M.yarDuyur;
      },
      isaretle: function (b) { inp.checked = !!b; },
      degisti: function (fn, duyur) { if (typeof fn === 'function') dinle.push({ fn: fn, duyur: duyur }); } };
  }
  /* kancaAl(x) → 1–4 satır, satır başına ≤48 karakter metin dizisi ya da null (sunucu kancaBol ≤2 satır üretir; kullanıcı düzeltmesi 4'e kadar) */
  function kancaAl(x) {
    if (!Array.isArray(x) || !x.length || x.length > 4) return null;
    var a = [];
    for (var i = 0; i < x.length; i++) {
      var t = typeof x[i] === 'string' ? x[i].replace(/\s+/g, ' ').trim() : '';
      if (!t || Array.from(t).length > 48) return null;
      a.push(t);
    }
    return a;
  }
  /* filmIsle(film, y) → film; y (plan yanıtı ya da kayıtlı film) viralse film.kip/kanca_b/kanca_sec yazılır (temizlik bu alanları düşürür) */
  function filmIsle(film, y) {
    if (!film || typeof film !== 'object' || !y || y.kip !== 'viral') return film;
    film.kip = 'viral';
    var b = kancaAl(y.kanca_b);
    if (b) film.kanca_b = b; else delete film.kanca_b;
    if (b && y.kanca_sec === 'b') film.kanca_sec = 'b'; else delete film.kanca_sec;
    return film;
  }
  /* kancaDegistir(film) → 'a'|'b' (şu an açılışta olan) ya da null; açılış sahnesinin satırlarıyla kanca_b yer değiştirir */
  function kancaDegistir(film) {
    if (!film || film.kip !== 'viral' || !Array.isArray(film.sahneler) || !film.sahneler.length) return null;
    var b = kancaAl(film.kanca_b), s0 = film.sahneler[0], a = s0 && kancaAl(s0.satirlar);
    if (!b || !a) return null;
    s0.satirlar = b; film.kanca_b = a;
    film.kanca_sec = film.kanca_sec === 'b' ? 'a' : 'b';
    KD_YAZ.forEach(function (f) { try { f(); } catch (_) {} });
    return film.kanca_sec;
  }
  /* F18-4 inceleme: değişim başka yerden (viral puanı Düzelt) yapılsa da açık kanca düğmelerinin etiketi tazelenir;
     DOM'dan çıkmış düğmeler listeden düşer */
  var KD_YAZ = [];
  /* kancaDugme(d, en, film, sonra, duyur) → <span> (düğme + deneysel notu) ya da null; film nesne ya da güncel filmi veren işlev
     (düzenleyicide P.film yeniden atanabilir); tıklama: değiştir → sonra() */
  function kancaDugme(d, en, film, sonra, duyur) {
    var F = typeof film === 'function' ? film : function () { return film; }, f0 = F();
    if (!f0 || f0.kip !== 'viral' || !kancaAl(f0.kanca_b)) return null;
    var M = KIP_METIN[en ? 'en' : 'tr'];
    var s = d.createElement('span'); s.className = 'av-viral-kanca';
    var bt = d.createElement('button'); bt.type = 'button'; bt.className = 'btn-cizgi btn-kucuk';
    var yaz = function () { var f = F(); bt.textContent = f && f.kanca_sec === 'b' ? M.a : M.b; };
    yaz();
    KD_YAZ = KD_YAZ.filter(function (x) { return !x.bt || x.bt.isConnected !== false; });
    yaz.bt = bt; KD_YAZ.push(yaz);
    bt.addEventListener('click', function () {
      var k = kancaDegistir(F()); if (!k) return;
      yaz(); if (typeof sonra === 'function') sonra(k);
      if (typeof duyur === 'function') duyur(k === 'b' ? M.bDuyur : M.aDuyur);
    });
    var n = d.createElement('small'); n.className = 'ince'; n.textContent = ' ' + M.kancaNot;
    s.appendChild(bt); s.appendChild(n);
    return s;
  }
  /* hata(r, en) → viral hata metni ya da '' (sunucu kodları viral_hak 402, viral_kilit 403, isleniyor 409) */
  function hata(r, en) {
    var k = r && typeof r.kod === 'string' ? r.kod : '';
    var M = KIP_METIN[en ? 'en' : 'tr'];
    return k === 'viral_hak' || k === 'viral_kilit' || k === 'isleniyor' ? M[k] : '';
  }
  /* quotaAl(w) → Promise<quota|null>; sayfa başına tek POST /gen/quota (kart ve kip anahtarı paylaşır) */
  var QS = null;
  function quotaAl(w) {
    if (QS) return QS;
    var d = w.document, m = d.querySelector('meta[name="api-base"]');
    var API = ((m && m.getAttribute('content')) || '').trim().replace(/\/+$/, '');
    var tok = jeton(w), an = anon(w);
    if (!API || !tok || !an || !w.fetch) return Promise.resolve(null);
    QS = w.fetch(API + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      body: JSON.stringify({ anon: an }), credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
      .then(function (q) { if (!q) QS = null; return q; });
    return QS;
  }
  /* calistir(w): oturum ya da anon kimliği (smc-anon; yoksa öteki modüller gibi üretilir) yoksa hiçbir istek gitmez */
  function calistir(w) {
    var d = w.document, m = d.querySelector('meta[name="api-base"]');
    var API = ((m && m.getAttribute('content')) || '').trim().replace(/\/+$/, '');
    var tok = jeton(w), an = anon(w), yer = d.getElementById('aivideo-kok');
    if (!API || !tok || !an || !yer || !w.fetch || d.getElementById('av-viral')) return Promise.resolve(false);
    return quotaAl(w)
      .then(function (q) {
        if (!gosterilsinMi(q) || d.getElementById('av-viral')) return false;
        var en = d.documentElement.lang === 'en';
        yer.parentNode.insertBefore(kart(d, en, baglanti(en, tanitimKoku(d))), yer);
        return true;
      }, function () { return false; });
  }
  if (kok && kok.document && typeof module === 'undefined') {
    var d = kok.document;
    var bas = function () { calistir(kok); };
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', bas); else bas();
  }
  return { METIN: METIN, gosterilsinMi: gosterilsinMi, baglanti: baglanti, tanitimKoku: tanitimKoku, kart: kart, calistir: calistir,
    KIP_METIN: KIP_METIN, kipGoster: kipGoster, kipAnahtar: kipAnahtar, kancaAl: kancaAl, filmIsle: filmIsle, kancaDegistir: kancaDegistir,
    kancaDugme: kancaDugme, hata: hata, quotaAl: quotaAl };
});
