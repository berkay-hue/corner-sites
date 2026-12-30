/* F18-8 AI Video: "Viral paketi al" kartı. global SmcAvViral.
   /gen/quota yanıtında aivideo_kredi.viral yalnız AIVIDEO_F18 'viral' bayrağı kullanıcıya açıksa gelir (varsayılan: yalnız yönetim).
   Kart yalnız Basic planda ve Viral bakiyesi (plan içi + paket) 0 iken görünür; satın alma = tanıtım sitesindeki iletişim formu
   (taban menüdeki a[data-teklif] kökeninden okunur, kodda sabit dış adres yok). Ağ: yalnız POST /gen/quota (Bearer).
   DOM yalnız textContent/createElement.
   F18-3: Viral kip anahtarı (kipAnahtar; yalnız aivideo_kredi.viral varsa ve kilitli değilse görünür), B kancası değişimi
   (kancaDegistir/kancaDugme) ve viral hata metinleri. /gen/quota isteği sayfa başına bir kez (quotaAl, paylaşılan söz).
   Yaratıcı + Viral: anahtar Standart ve Yaratıcı kiple birlikte seçilebilir (birbirini kapatmaz); varsayılan Standart'tır,
   Yaratıcıyla birlikte gövde kip:'yaratici' + viral:true olur, Yaratıcı kredisi ve 1 Viral hakkı düşer (ipucu "Daha fazla" içinde; maliyet satırı hep görünür).
   F18-14: viral.satin_al varsa (ödeme açık) kart doğrudan uygulama içi ödeme sayfasına bağlanır (/odeme?urun=paket&paket=…,
   EN /en/checkout; satin_al.ek ise aylık ek paket /odeme?urun=ek); yoksa iletişim formu yedeği kalır. Kart tüm kilitsiz planlarda
   bakiye 0 iken; bakiye > 0 iken kip anahtarının altında "Hak al" (#av-viral-al). Dönüş ?viral=tamam|ek|bekliyor|hata →
   role=status bildirimi, parametre history.replaceState ile silinir; bekliyor'da 20 sn sonra tek yeniden /gen/quota. */
(function (kok, kur) {
  'use strict';
  var api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvViral) kok.SmcAvViral = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';
  var METIN = {
    tr: { baslik: 'Viral paketi al', aciklama: 'Viral video hakkın kalmadı. Tek video 299 TL, 5’li paket 1.099 TL (KDV dahil, 12 ay geçerli).',
      not: 'Ödeme sonrası 1 iş günü içinde tanımlanır.', dugme: 'Paket talep et',
      notAl: 'Haklar ödeme anında tanımlanır.', tekli: 'Tek video', besli: '5’li paket', ek: 'Aylık ek paket · 5 video', ay: '/ay', hakAl: 'Viral hakkı al',
      donus: { tamam: 'Ödemen alındı, Viral hakların tanımlandı.', ek: 'Viral ek paketin açıldı, bu ayın 5 hakkı tanımlandı.',
        bekliyor: 'Ödemen doğrulanıyor; birkaç dakika içinde hakların görünecek.', hata: 'Ödeme tamamlanamadı. Kartından çekim yapıldıysa bize yaz.' } },
    en: { baslik: 'Buy a Viral pack', aciklama: 'You have no Viral videos left. Single video $7, pack of 5 $25 (VAT included, valid for 12 months).',
      not: 'Added within 1 business day after payment.', dugme: 'Request a pack',
      notAl: 'Credits are added as soon as the payment goes through.', tekli: 'Single video', besli: 'Pack of 5', ek: 'Monthly add-on · 5 videos', ay: '/month', hakAl: 'Get Viral credits',
      donus: { tamam: 'Payment received, your Viral credits have been added.', ek: 'Your Viral add-on is active; this month’s 5 credits have been added.',
        bekliyor: 'We’re confirming your payment; your credits will appear in a few minutes.', hata: 'The payment didn’t go through. If your card was charged, write to us.' } },
  };
  /* F18-3: viral kip metinleri; puan/kanca seçimi her yerde "deneysel, garanti değil" */
  var KIP_METIN = {
    /* UX bölüm 3 (G4-3): eski tek "not" iki parça: kisa (deneysel + maliyet, anahtarın altında hep görünür) ve nasil ("Daha fazla"
       içinde, yarBirlikte ile). Cümleler aynen; maliyet metni değişmedi */
    tr: { etiket: 'Viral video (deneysel)', kisa: 'Viral seçimi deneyseldir, garanti değildir. Viral hakkından 1 düşer.',
      nasil: 'Kısa sahneler ve 3–5 kanca adayından seçilen açılış.', daha: 'Daha fazla', dahaAd: 'Viral video hakkında daha fazla',
      b: 'B kancasını dene', a: 'A kancasına dön', kancaNot: 'Kanca seçimi deneysel, garanti değil.',
      bDuyur: 'B kancası açılış sahnesine kondu.', aDuyur: 'A kancası geri kondu.',
      viral_hak: 'Viral video hakkın kalmadı.', viral_kilit: 'Viral video deneme hesabında ve süresi biten denemede açık değil.',
      isleniyor: 'Bu proje için viral video zaten hazırlanıyor; biraz sonra yeniden dene.',
      yarBirlikte: 'Viral video varsayılan olarak Standart modla üretilir. Yaratıcı ile birlikte seçersen Yaratıcı kredisi ve 1 Viral hakkı düşer.' },
    en: { etiket: 'Viral video (experimental)', kisa: 'The viral choice is experimental, not a guarantee. Uses 1 Viral video.',
      nasil: 'Short scenes and an opening picked from 3–5 hook candidates.', daha: 'More', dahaAd: 'More about viral video',
      b: 'Try hook B', a: 'Back to hook A', kancaNot: 'Hook choice is experimental, not a guarantee.',
      bDuyur: 'Hook B is now in the opening scene.', aDuyur: 'Hook A is back.',
      viral_hak: 'You have no Viral videos left.', viral_kilit: 'Viral video is not available on the demo or an ended trial.',
      isleniyor: 'A viral video for this project is already being prepared; try again shortly.',
      yarBirlikte: 'Viral videos are made in Standard mode by default. If you pick it with Creative, Creative credits and 1 Viral credit are used.' },
  };
  /* F18-14: düğme tutarları (worker PAKET_KATALOG / VIRAL_EK ile aynı; aivideo-viral-kota.test.mjs denetler) */
  var FIYAT = { vr_tekli: { tl: 299, usd: 7 }, vr_besli: { tl: 1099, usd: 25 }, ek: { tl: 1099, usd: 25 } };
  function sayi(x) { return typeof x === 'number' && isFinite(x) && x >= 0 ? x : null; }
  /* bakiye(quota) → dahil + paket Viral hakkı ya da null (alan yok / bozuk) */
  function bakiye(q) {
    var v = q && q.aivideo_kredi && q.aivideo_kredi.viral;
    if (!q || q.plan === 'demo' || !v || typeof v !== 'object' || v.kilitli === true || v.sinirsiz === true) return null;
    var a = sayi(v.dahil_kalan), b = sayi(v.paket_kalan);
    return a !== null && b !== null ? a + b : null;
  }
  /* 23.12 sinirsizMi(quota) → yönetici hesabı (sunucu viral.sinirsiz, kilit kuralı aynı): bakiye null → paket kartı ve "Hak al" yok */
  function sinirsizMi(q) { var v = q && q.aivideo_kredi && q.aivideo_kredi.viral; return !!v && typeof v === 'object' && v.kilitli !== true && v.sinirsiz === true; }
  /* gosterilsinMi(quota) → true: viral alanı var, kilitli değil (demo / biten deneme hariç tüm planlar) ve dahil+paket = 0 */
  function gosterilsinMi(q) { return bakiye(q) === 0; }
  /* satinAl(quota) → { paket:[…], ek:bool, para:[…] } ya da null (ödeme kapalı → iletişim yedeği) */
  function satinAl(q) {
    var v = q && q.aivideo_kredi && q.aivideo_kredi.viral, sa = v && v.satin_al;
    if (!sa || typeof sa !== 'object' || !Array.isArray(sa.paket) || !Array.isArray(sa.para) || !sa.para.length) return null;
    return { paket: sa.paket.filter(function (k) { return typeof k === 'string'; }), ek: sa.ek === true, para: sa.para };
  }
  /* hakAlGoster(quota) → bakiye > 0 ve satın alma açık: kip anahtarının altında "Hak al" */
  function hakAlGoster(q) { var b = bakiye(q); return b !== null && b > 0 && !!satinAl(q); }
  /* odemeYolu(en, sorgu) → uygulama içi ödeme sayfası (sabit dış adres yok) */
  function odemeYolu(en, sorgu) { return (en ? '/en/checkout' : '/odeme') + (sorgu ? '?' + sorgu : ''); }
  function tutarYaz(en, sa, n) {
    var usd = en && sa.para.indexOf('usd') >= 0;
    return usd ? '$' + n.usd : n.tl.toLocaleString('tr-TR') + ' TL';
  }
  /* secenekler(en, sa) → [{ ad, href }] kart düğmeleri: tek video, 5'li paket (satin_al.paket'te varsa), aylık ek paket (ek ise) */
  function secenekler(en, sa) {
    var M = METIN[en ? 'en' : 'tr'], l = [];
    if (!sa) return l;
    if (sa.paket.indexOf('vr_tekli') >= 0) l.push({ ad: M.tekli + ' · ' + tutarYaz(en, sa, FIYAT.vr_tekli), href: odemeYolu(en, 'urun=paket&paket=vr_tekli') });
    if (sa.paket.indexOf('vr_besli') >= 0) l.push({ ad: M.besli + ' · ' + tutarYaz(en, sa, FIYAT.vr_besli), href: odemeYolu(en, 'urun=paket&paket=vr_besli') });
    if (sa.ek) l.push({ ad: M.ek + ' · ' + tutarYaz(en, sa, FIYAT.ek) + M.ay, href: odemeYolu(en, 'urun=ek') });
    return l;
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
  /* kart(d, en, href, sa) → <section>; sa (satin_al) varsa ödeme sayfası düğmeleri, yoksa iletişim yedeği (href boşsa düğme yok) */
  function kart(d, en, href, sa) {
    var M = METIN[en ? 'en' : 'tr'], sc = secenekler(en, sa);
    var s = d.createElement('section'); s.className = 'ck-kart av-kart av-viral'; s.id = 'av-viral';
    s.setAttribute('aria-labelledby', 'h-av-viral');
    var h = d.createElement('h2'); h.id = 'h-av-viral'; h.textContent = M.baslik; s.appendChild(h);
    var p = d.createElement('p'); p.textContent = M.aciklama; s.appendChild(p);
    var n = d.createElement('p'); n.className = 'ince'; n.textContent = sc.length ? M.notAl : M.not; s.appendChild(n);
    if (sc.length) {
      var g = d.createElement('div'); g.className = 'ck-btn-grup av-viral-al';
      sc.forEach(function (x, i) { var b = d.createElement('a'); b.className = i ? 'btn btn-cizgi' : 'btn'; b.href = x.href; b.textContent = x.ad; g.appendChild(b); });
      s.appendChild(g);
    } else if (href) { var a = d.createElement('a'); a.className = 'btn btn-cizgi'; a.href = href; a.textContent = M.dugme; s.appendChild(a); }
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
  /* kipAnahtar(d, en) → { kok, viral(), goster(b), isaretle(b) }; gizli başlar. Kip seçiciden bağımsızdır: Standart ve Yaratıcıyla
     birlikte seçilebilir, hiç pasifleşmez. UX bölüm 3 (G4-2, G4-3): kutu kit ck-onay; altında tek satır (deneysel + maliyet, hep görünür)
     + "Daha fazla" açılımı (aria-expanded/aria-controls): nasıl çalışır + Yaratıcıyla birlikte maliyet. Üç metin de aria-describedby'de. */
  function kipAnahtar(d, en) {
    var M = KIP_METIN[en ? 'en' : 'tr'];
    var kok = d.createElement('div'); kok.className = 'av-viral-kip'; kok.hidden = true;
    var lb = d.createElement('label'), inp = d.createElement('input');
    lb.className = 'ck-onay';
    inp.type = 'checkbox'; inp.id = 'av-viral-kip'; inp.name = 'viral';
    lb.appendChild(inp); lb.appendChild(d.createTextNode(' ' + M.etiket)); kok.appendChild(lb);
    var sat = d.createElement('div'); sat.className = 'av-viral-satir';
    var p = d.createElement('p'); p.className = 'ipucu'; p.id = 'av-viral-kip-not'; p.textContent = M.kisa; sat.appendChild(p);
    var db = d.createElement('button'); db.type = 'button'; db.className = 'btn btn-hafif btn-kucuk av-viral-daha'; db.textContent = M.daha;
    db.setAttribute('aria-expanded', 'false'); db.setAttribute('aria-controls', 'av-viral-kip-daha'); db.setAttribute('aria-label', M.dahaAd);
    sat.appendChild(db); kok.appendChild(sat);
    var ic = d.createElement('div'); ic.className = 'av-viral-daha-ic'; ic.id = 'av-viral-kip-daha'; ic.hidden = true;
    var pn = d.createElement('p'); pn.className = 'ipucu'; pn.id = 'av-viral-kip-nasil'; pn.textContent = M.nasil; ic.appendChild(pn);
    var py = d.createElement('p'); py.className = 'ipucu'; py.id = 'av-viral-kip-yar'; py.textContent = M.yarBirlikte; ic.appendChild(py);
    kok.appendChild(ic);
    db.addEventListener('click', function () { ic.hidden = !ic.hidden; db.setAttribute('aria-expanded', ic.hidden ? 'false' : 'true'); });
    inp.setAttribute('aria-describedby', 'av-viral-kip-not av-viral-kip-nasil av-viral-kip-yar');
    /* F18-14: bakiye > 0 iken "Hak al" (paket seçimi ödeme sayfasında); quota gelince HA_YAZ ile açılır */
    var hk = d.createElement('p'); hk.className = 'ipucu av-viral-al-k'; hk.hidden = true;
    var ha = d.createElement('a'); ha.id = 'av-viral-al'; ha.href = odemeYolu(en, 'urun=paket'); ha.textContent = METIN[en ? 'en' : 'tr'].hakAl;
    var hs = d.createElement('span'); hs.hidden = true; hs.textContent = en ? 'Viral: Unlimited · admin' : 'Viral: Sınırsız · yönetici';
    hk.appendChild(ha); hk.appendChild(hs); kok.appendChild(hk);
    var hy = function (q) { var sz = sinirsizMi(q); ha.hidden = sz; hs.hidden = !sz; hk.hidden = !sz && !hakAlGoster(q); };
    HA_YAZ = HA_YAZ.filter(function (f) { return f.kok.isConnected !== false; });
    hy.kok = kok; HA_YAZ.push(hy); if (SON_Q) hy(SON_Q);
    /* viral(): F15 üretim kilidi kutuyu disabled yapar; seçim kilitte de okunur (gönderimde kilit gövdeden önce kurulur) */
    return { kok: kok, viral: function () { return !kok.hidden && inp.checked; },
      goster: function (b) { kok.hidden = !b; },
      isaretle: function (b) { inp.checked = !!b; } };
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
  /* filmIsle(film, y) → film; y (plan yanıtı ya da kayıtlı film) viralse film.kip/kanca_b/kanca_sec yazılır (temizlik bu alanları düşürür).
     Yaratıcı + Viral yanıtı kip:'yaratici' + viral:{ kaynak } taşır: o da viraldir (film.kip 'viral'; Yaratıcı ayrımı sahnelerden) */
  function viralMi(y) { return y.kip === 'viral' || (y.kip === 'yaratici' && !!y.viral && typeof y.viral === 'object' && typeof y.viral.kaynak === 'string'); }
  function filmIsle(film, y) {
    if (!film || typeof film !== 'object' || !y || !viralMi(y)) return film;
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
    var bt = d.createElement('button'); bt.type = 'button'; bt.className = 'btn btn-cizgi btn-kucuk'; /* AX15: btn temel sınıfı eksikti (SMC düğme sistemi) */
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
  /* quotaAl(w) → Promise<quota|null>; kart ve kip anahtarı tek yanıtı paylaşır. kaux8c: sayfanın İLK sorusu açılış yanıtını giris-kapisi.js'ten alır
     (smcHakIstek.ilk; yoksa, düştüyse ya da arada hesap değiştiyse kendi isteği); sonraki sorular (ödeme dönüşü 20 sn, hatadan sonra) hep taze istek */
  var QS = null, SON_Q = null, HA_YAZ = [], SORULDU = false;
  function quotaYaz(q) { SON_Q = q; HA_YAZ.forEach(function (f) { try { f(q); } catch (_) {} }); }
  function quotaAl(w) {
    if (QS) return QS;
    var d = w.document, m = d.querySelector('meta[name="api-base"]');
    var API = ((m && m.getAttribute('content')) || '').trim().replace(/\/+$/, '');
    var tok = jeton(w), an = anon(w);
    if (!API || !tok || !an || !w.fetch) return Promise.resolve(null);
    function taze() {
      var t = jeton(w);
      if (!t) return null;
      return w.fetch(API + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ anon: an }), credentials: 'omit', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; });
    }
    var f = w.smcHakIstek, ort = !SORULDU && f && typeof f.ilk === 'function' ? f.ilk(tok) : null;
    SORULDU = true;
    QS = (ort ? ort.then(function (q) { return jeton(w) === tok ? q : taze(); }, taze) : taze())
      .then(function (q) { if (!q) QS = null; else quotaYaz(q); return q; });
    return QS;
  }
  /* donus(w, yer) → ödeme dönüşü ?viral=… bildirimi (role=status) + parametre temizliği; kod ya da '' */
  var DONUS_SINIF = { tamam: 'ck-uyari ck-uyari--ok', ek: 'ck-uyari ck-uyari--ok', bekliyor: 'ck-uyari', hata: 'ck-uyari ck-uyari--hata' };
  function donus(w, yer) {
    var k = '';
    try { k = new URLSearchParams(w.location.search).get('viral') || ''; } catch (_) { k = ''; }
    if (!Object.prototype.hasOwnProperty.call(DONUS_SINIF, k)) return '';
    var d = w.document, en = d.documentElement.lang === 'en';
    if (yer && yer.parentNode && !d.getElementById('av-viral-donus')) {
      var p = d.createElement('p'); p.id = 'av-viral-donus'; p.className = DONUS_SINIF[k]; p.setAttribute('role', 'status');
      p.textContent = METIN[en ? 'en' : 'tr'].donus[k];
      yer.parentNode.insertBefore(p, yer);
    }
    try {
      var u = new URL(w.location.href); u.searchParams.delete('viral');
      w.history.replaceState(w.history.state, '', u.pathname + u.search + u.hash);
    } catch (_) {}
    return k;
  }
  /* ciz(w, q) → kart quota'ya göre eklenir/kaldırılır (bekliyor sonrası yeniden sorguda hak geldiyse kart kalkar) */
  function ciz(w, q) {
    var d = w.document, yer = d.getElementById('aivideo-kok'), var_ = d.getElementById('av-viral');
    if (!gosterilsinMi(q)) { if (var_ && var_.parentNode) var_.parentNode.removeChild(var_); return false; }
    if (var_ || !yer || !yer.parentNode) return !!var_;
    var en = d.documentElement.lang === 'en';
    yer.parentNode.insertBefore(kart(d, en, baglanti(en, tanitimKoku(d)), satinAl(q)), yer);
    return true;
  }
  /* kaux8e: formla(w, yer) → form henüz iskeletken (data-durum="bekle") kart bekler, form açılınca aynı karede eklenir (gözcü boyamadan önce çalışır);
     önce gelip iskeleti, sonra gelip açılmış formu itmez. Form açıksa ya da gözcü yoksa hemen */
  function formla(w, yer) {
    return new Promise(function (tamam) {
      function hazir() { return yer.getAttribute('data-durum') !== 'bekle'; }
      if (typeof w.MutationObserver !== 'function' || typeof yer.getAttribute !== 'function' || hazir()) return tamam();
      var g = new w.MutationObserver(function () { if (hazir()) { g.disconnect(); tamam(); } });
      g.observe(yer, { attributes: true, attributeFilter: ['data-durum'] });
    });
  }
  /* calistir(w): oturum ya da anon kimliği (smc-anon; yoksa öteki modüller gibi üretilir) yoksa hiçbir istek gitmez */
  function calistir(w) {
    var d = w.document, m = d.querySelector('meta[name="api-base"]');
    var API = ((m && m.getAttribute('content')) || '').trim().replace(/\/+$/, '');
    var yer = d.getElementById('aivideo-kok'), dk = donus(w, yer);
    var tok = jeton(w), an = anon(w);
    if (!API || !tok || !an || !yer || !w.fetch || d.getElementById('av-viral')) return Promise.resolve(false);
    if (dk === 'bekliyor' && typeof w.setTimeout === 'function') {
      w.setTimeout(function () { QS = null; quotaAl(w).then(function (q) { if (q) ciz(w, q); }, function () {}); }, 20000);
    }
    return quotaAl(w).then(function (q) { return formla(w, yer).then(function () { return ciz(w, q); }); }, function () { return false; });
  }
  if (kok && kok.document && typeof module === 'undefined') {
    var d = kok.document;
    var bas = function () { calistir(kok); };
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', bas); else bas();
  }
  return { METIN: METIN, FIYAT: FIYAT, gosterilsinMi: gosterilsinMi, baglanti: baglanti, tanitimKoku: tanitimKoku, kart: kart, calistir: calistir,
    satinAl: satinAl, hakAlGoster: hakAlGoster, sinirsizMi: sinirsizMi, secenekler: secenekler, odemeYolu: odemeYolu, donus: donus,
    KIP_METIN: KIP_METIN, kipGoster: kipGoster, kipAnahtar: kipAnahtar, kancaAl: kancaAl, filmIsle: filmIsle, kancaDegistir: kancaDegistir,
    kancaDugme: kancaDugme, hata: hata, quotaAl: quotaAl };
});
