/* F18-8 AI Video: "Viral paketi al" kartı. global SmcAvViral.
   /gen/quota yanıtında aivideo_kredi.viral yalnız AIVIDEO_F18 'viral' bayrağı kullanıcıya açıksa gelir (varsayılan: yalnız yönetim).
   Kart yalnız Basic planda ve Viral bakiyesi (plan içi + paket) 0 iken görünür; satın alma = tanıtım sitesindeki iletişim formu
   (taban menüdeki a[data-teklif] kökeninden okunur, kodda sabit dış adres yok). Ağ: yalnız POST /gen/quota (Bearer).
   DOM yalnız textContent/createElement. */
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
  /* calistir(w): oturum ya da anon kimliği (smc-anon; yoksa öteki modüller gibi üretilir) yoksa hiçbir istek gitmez */
  function calistir(w) {
    var d = w.document, m = d.querySelector('meta[name="api-base"]');
    var API = ((m && m.getAttribute('content')) || '').trim().replace(/\/+$/, '');
    var tok = jeton(w), an = anon(w), yer = d.getElementById('aivideo-kok');
    if (!API || !tok || !an || !yer || !w.fetch || d.getElementById('av-viral')) return Promise.resolve(false);
    return w.fetch(API + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      body: JSON.stringify({ anon: an }), credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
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
  return { METIN: METIN, gosterilsinMi: gosterilsinMi, baglanti: baglanti, tanitimKoku: tanitimKoku, kart: kart, calistir: calistir };
});
