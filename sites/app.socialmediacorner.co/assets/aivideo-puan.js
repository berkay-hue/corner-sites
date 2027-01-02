/* aivideo-puan.js — SmcAvPuan: AI Video F13-1 puanlama arayüzü (istem / film / sahne). Yalnız toplama: puanlar hiçbir şeyi
   kendiliğinden değiştirmez; serbest not hiçbir AI istemine girmez (yalnız yönetim özetinde okunur).
   Sözleşme: POST /gen/aivideo {mod:"puan", proje_id, hedef:"istem"|"film"|"sahne", sahne_i?, yildiz 0..5 (0 = sil; sahnede 0|1|5),
   etiketler? (≤6, hedefe uygun kod), not? (≤280 kod noktası, sahnede yok)} → {ok, puan}|{ok, silindi}; {mod:"puanlar", proje_id} → {ok, puanlar:[…]}.
   Hatalar sessiz ve kibar gösterilir (503 migration_pending, 429 daily_limit, 404 not_found, 400/413); sayfa hiç bozulmaz.
   Etiket listesi SmcAvPuanEtiket'ten (aivideo-puan-etiket.js; worker kopyasıyla eşlik testi var).
   Güvenlik: DOM yalnız createElement/textContent/setAttribute; ağ yalnız bu dosyadaki tek fetch (Bearer oturum jetonu, Turnstile yok, hak harcamaz).
   UX bölüm 8 (B09; O4, O6, O7): film/istem kartında aşamalı açılım: yıldızdan önce yalnız yıldızlar; 1–3 yıldızda "Sorunlu olan",
   4–5'te "İyi olan" çipleri (öteki grup "…da göster" ile); not alanı çip seçilince ya da "Not ekle" ile açılır. Çip kodları ve gövde
   aynı. Kayıtta ara metin yok, tek duyuru "Kaydedildi." (role=status); kayıt hatası SmcAvBrif.durum ile (sınır uyarı, arıza hata + kod,
   geçici arızada Tekrar dene). Seçili yıldız amber kalır (F13 kararı).
   Klasik <script defer>; tek genel ad window.SmcAvPuan; Node'da module.exports (testler sahte DOM ile kurar). */
(function (kok, kur) {
  'use strict';
  var api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvPuan) kok.SmcAvPuan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var GOVDE_MAX = 1024, SURE = 15000, GECIKME = 700, SAHNE_MAX = 63;

  function kur(c) {
    var w = c.w, d = c.d || (w && w.document), EN = !!c.EN, E = c.E || (w && w.SmcAvPuanEtiket) || null;
    var ETIKET_MAX = E && E.ETIKET_MAX || 6, NOT_MAX = E && E.NOT_MAX || 280;
    /* UX bölüm 8: durum kutusu sözleşmesi (aivideo-brif.js); yoksa düz metin */
    var BR = c.BR || (w && w.SmcAvBrif) || null;
    var zaman = c.zaman || { kur: function (f, ms) { return w.setTimeout(f, ms); }, sil: function (t) { w.clearTimeout(t); } };
    var say = 0;
    function T(tr, en) { return EN ? en : tr; }
    function el(ad, sinif, yazi) { var e = d.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; }
    function dugme(yazi, sinif) { var b = el('button', sinif, yazi); b.type = 'button'; return b; }
    function uid(o) { say++; return 'av-pu-' + o + '-' + say; }
    function uzun(s) { return Array.from(String(s || '')).length; }
    function kirp(s) { return Array.from(String(s || '')).slice(0, NOT_MAX).join(''); }
    function etiketAd(kod) { return E ? E.ad(kod, EN ? 'en' : 'tr') : String(kod); }
    function hedefEtiket(hedef) { return E ? E.hedefIcin(hedef) : []; }
    function acik() { return !!(c.api && w && typeof w.fetch === 'function'); }

    /* ---------- ağ (tek fetch) ---------- */
    function istek(govde) {
      if (!acik()) return Promise.reject({ kod: 'kapali' });
      var tok = typeof c.jeton === 'function' ? c.jeton() : '';
      if (!tok) return Promise.reject({ kod: 'oturum' });
      var metin = JSON.stringify(govde);
      var bayt = w.TextEncoder ? new w.TextEncoder().encode(metin).length : metin.length;
      if (bayt > GOVDE_MAX) return Promise.reject({ kod: 'too_large', durum: 413 });
      var ac = w.AbortController ? new w.AbortController() : null, doldu = false;
      var t = zaman.kur(function () { doldu = true; if (ac) ac.abort(); }, SURE);
      return w.fetch(c.api + '/gen/aivideo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
        body: metin, credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.json().then(function (y) { return { s: r.status, y: y }; }, function () { return { s: r.status, y: null }; }); },
          function () { return Promise.reject({ kod: doldu ? 'zaman' : 'ag' }); })
        .then(function (x) {
          zaman.sil(t);
          var y = x.y;
          if (x.s === 200 && y && y.ok === true) return y;
          return Promise.reject({ kod: y && typeof y.error === 'string' ? y.error : 'bicim', durum: x.s, field: y && y.field });
        }, function (e) { zaman.sil(t); return Promise.reject(e); });
    }
    /* yalnız sözleşme alanları; sahne dışında sahne_i yok, sahnede not yok */
    var kabukAl = null;
    function kabukBagla(fn) { kabukAl = typeof fn === 'function' ? fn : null; }
    function govdeKur(pid, hedef, sahneI, p) {
      var g = { mod: 'puan', proje_id: pid, hedef: hedef };
      if (hedef === 'sahne') g.sahne_i = sahneI;
      g.yildiz = p.yildiz;
      if (p.yildiz > 0) {
        g.etiketler = (p.etiketler || []).slice(0, ETIKET_MAX);
        if (hedef !== 'sahne') g.not = kirp(p.not || '').trim();
      }
      if (kabukAl && kabukAl(pid) === 7) g.kabuk = 7;   // video3 F6: puan hangi istem sürümüne yazılacak
      return g;
    }
    function gonder(govde) { return istek(govde); }
    function puanlar(pid) {
      return istek({ mod: 'puanlar', proje_id: pid }).then(function (y) { return Array.isArray(y.puanlar) ? y.puanlar : []; });
    }
    /* kisa: hemen altında "Tekrar dene" düğmesi varken aynı öğüt metinde tekrarlanmaz (inceleme 7) */
    function hataMetni(r, kisa) {
      var k = r && r.kod, s = r && r.durum;
      if (k === 'email_unverified') return T('Puanı kaydetmek için e-postanı doğrula.', 'Verify your email to save your rating.');
      if ((k === 'migration_pending' || s === 503) && kisa) return T('Puanlama şu an bakımda.', 'Ratings are under maintenance right now.');
      if (k === 'migration_pending' || s === 503) return T('Puanlama şu an bakımda; birazdan yeniden dene.', 'Ratings are under maintenance; try again shortly.');
      if (k === 'daily_limit' || s === 429) return T('Bugünkü puanlama sınırına ulaştın (300); yarın devam edebilirsin.', 'You reached today\'s rating limit (300); you can continue tomorrow.');
      if (k === 'not_found' || s === 404) return T('Bu proje için puan kaydedilemiyor.', 'Ratings can\'t be saved for this project.');
      if (k === 'oturum' || s === 401) return T('Puan kaydı için yeniden giriş yap.', 'Sign in again to save ratings.');
      if (k === 'too_large' || s === 413 || (r && r.field === 'not')) return T('Not çok uzun; kısaltıp yeniden dene.', 'The note is too long; shorten it and try again.');
      if (s === 400 || k === 'invalid') return T('Puan kaydedilemedi; seçimini değiştirip yeniden dene.', 'Couldn\'t save the rating; change your choice and try again.');
      if (k === 'zaman' || k === 'ag') return T('Bağlantı kurulamadı; puanın kaydedilmedi.', 'Couldn\'t connect; your rating wasn\'t saved.');
      return T('Puan şu an kaydedilemedi.', 'Couldn\'t save the rating right now.');
    }
    function temiz(p) {
      if (!p || typeof p !== 'object') return { yildiz: 0, etiketler: [], not: '' };
      var y = typeof p.yildiz === 'number' && isFinite(p.yildiz) ? Math.max(0, Math.min(5, Math.floor(p.yildiz))) : 0;
      return { yildiz: y, etiketler: Array.isArray(p.etiketler) ? p.etiketler.filter(function (x) { return typeof x === 'string'; }).slice(0, ETIKET_MAX) : [],
        not: typeof p.not === 'string' ? p.not : '' };
    }
    function kopya(p) { return { yildiz: p.yildiz, etiketler: p.etiketler.slice(), not: p.not }; }
    /* F15: yalnız KARŞILAŞTIRMA için normalleştirme (gövde aynen gider): not boşluk/görünmez karakter, etiket kümesi sırasız */
    function notNorm(s) {
      return String(s || '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, '').replace(/\s+/g, ' ').trim();
    }
    function kiyas(x, y) { return x < y ? -1 : x > y ? 1 : 0; }   // yalnız eşitlik karşılaştırması: sabit kod sırası yeter
    function esit(a, b) {
      return a.yildiz === b.yildiz && notNorm(a.not) === notNorm(b.not) && a.etiketler.slice().sort(kiyas).join(',') === b.etiketler.slice().sort(kiyas).join(',');
    }

    /* ---------- kayıt kuyruğu: art arda değişiklikler birleşir, uçuştaki istek bitince son durum gider; hata = son kayıtlıya dön ---------- */
    function kaydedici(o) {
      var kayitli = { yildiz: 0, etiketler: [], not: '' }, saat = 0, ucus = false, tekrar = false, hata = false;
      function yolla() {
        saat = 0;
        var pid = o.pid();
        if (!pid) { o.durumYaz(T('Puanın video oluşturulunca kaydedilir.', 'Your rating is saved once the video is created.')); return; }
        if (ucus) { tekrar = true; return; }
        var p = o.oku();
        /* inceleme 4: kullanıcı hatadan sonra kayıtlı hale döndüyse işlevsiz "Tekrar dene" ekranda kalmaz */
        if (esit(p, kayitli)) { if (hata) { hata = false; o.durumYaz(''); } return; }
        ucus = true; hata = false;
        o.durumYaz('');   // UX bölüm 8: ara metin yok (düğmede aria-busy); tek duyuru Kaydedildi ya da hata
        if (o.degisim) o.degisim();
        gonder(govdeKur(pid, o.hedef, o.sahneI, p)).then(function (y) {
          ucus = false;
          kayitli = y && y.silindi ? { yildiz: 0, etiketler: [], not: '' } : kopya(p);
          if (o.kaydedildi) o.kaydedildi(kopya(kayitli));
          o.durumYaz(kayitli.yildiz ? T('Kaydedildi.', 'Saved.') : T('Puan silindi.', 'Rating removed.'), kayitli.yildiz ? 'tamam' : false);
          if (o.degisim) o.degisim();
          if (tekrar) { tekrar = false; yolla(); }
        }, function (r) {
          ucus = false; tekrar = false; hata = true;
          o.geriYaz(kopya(kayitli));
          var dug = !!(o.tekrar && BR && typeof BR.tekrarMi === 'function' && BR.tekrarMi(r));
          o.durumYaz(hataMetni(r, dug), true, r, o.tekrar ? function () { o.tekrar(kopya(p)); } : null);
          if (o.degisim) o.degisim();
        });
      }
      return {
        planla: function (hemen) { if (saat) zaman.sil(saat); if (hemen) yolla(); else saat = zaman.kur(yolla, GECIKME); },
        kayitli: function (p) { if (p) kayitli = kopya(temiz(p)); return kopya(kayitli); },
        ucus: function () { return ucus; },
      };
    }

    /* ---------- etiket çipleri (aria-pressed); en çok 6 ---------- */
    function cipler(hedef, degis, duzenle) {
      var kap = el('div', 'av-puan-cipler'), tum = [], secili = [], gruplar = [];
      function grup(baslik, liste) {
        if (!liste.length) return;
        var g = el('div', 'av-puan-grup'), gid = uid('g'), h = el('p', 'av-puan-grup-ad', baslik);
        h.id = gid; g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', gid); g.appendChild(h);
        var s = el('div', 'av-puan-cip-sira');
        liste.forEach(function (x) {
          var b = dugme(etiketAd(x.kod), 'btn btn-cizgi btn-kucuk av-puan-cip');
          b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-kod', x.kod); b.setAttribute('data-yon', x.yon);
          b.addEventListener('click', function () {
            var i = secili.indexOf(x.kod);
            if (i >= 0) secili.splice(i, 1);
            else if (secili.length >= ETIKET_MAX) { degis(null, T('En çok ' + ETIKET_MAX + ' etiket seçebilirsin.', 'You can pick up to ' + ETIKET_MAX + ' labels.')); return; }
            else secili.push(x.kod);
            ciz(); degis(secili.slice());
          });
          tum.push(b); s.appendChild(b);
        });
        g.appendChild(s); kap.appendChild(g);
        gruplar.push({ kok: g, yon: liste[0].yon, kodlar: liste.map(function (x) { return x.kod; }) });
      }
      var L = hedefEtiket(hedef);
      if (duzenle) duzenle(grup, L);
      else {
        grup(T('İyi olan', 'What worked'), L.filter(function (x) { return x.yon === 'arti'; }));
        grup(T('Sorunlu olan', 'What didn\'t'), L.filter(function (x) { return x.yon === 'eksi'; }));
      }
      function ciz() {
        var dolu = secili.length >= ETIKET_MAX;
        tum.forEach(function (b) {
          var on = secili.indexOf(b.getAttribute('data-kod')) >= 0;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (dolu && !on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
        });
      }
      return {
        kok: kap, bos: !tum.length,
        yaz: function (l) { secili = (l || []).filter(function (k) { return tum.some(function (b) { return b.getAttribute('data-kod') === k; }); }).slice(0, ETIKET_MAX); ciz(); },
        oku: function () { return secili.slice(); },
        dugmeler: tum, gruplar: gruplar,
      };
    }

    /* ---------- yıldız grubu: radiogroup + roving tabindex + oklar/Home/End; seçili yıldıza tekrar basmak = 0 (sil) ---------- */
    function yildizlar(ad, degis) {
      var g = el('div', 'av-puan-yildiz'), b = [], deger = 0;
      g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', ad);
      function ciz() {
        b.forEach(function (x, k) {
          var n = k + 1;
          x.setAttribute('aria-checked', n === deger ? 'true' : 'false');
          x.setAttribute('data-dolu', n <= deger ? '1' : '0');
          x.textContent = n <= deger ? '\u2605' : '\u2606';   // AX14 (A 9.1): dolu ★ / boş ☆; fark renkten bağımsız, zorunlu renklerde de görünür
          x.tabIndex = (deger ? n === deger : n === 1) ? 0 : -1;
        });
      }
      function sec(n, odak) {
        deger = n; ciz();
        if (odak && b[Math.max(n, 1) - 1]) b[Math.max(n, 1) - 1].focus();
        degis(n);
      }
      for (var k = 1; k <= 5; k++) (function (n) {
        var x = dugme('\u2606', 'av-puan-y');
        x.setAttribute('role', 'radio');
        x.setAttribute('aria-label', EN ? (n === 1 ? '1 star' : n + ' stars') : n + ' yıldız');
        x.addEventListener('click', function () { sec(n === deger ? 0 : n, false); });
        x.addEventListener('keydown', function (e) {
          var hedef = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') hedef = n >= 5 ? 1 : n + 1;
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') hedef = n <= 1 ? 5 : n - 1;
          else if (e.key === 'Home') hedef = 1;
          else if (e.key === 'End') hedef = 5;
          if (hedef === null) return;
          if (e.preventDefault) e.preventDefault();
          sec(hedef, true);
        });
        b.push(x); g.appendChild(x);
      })(k);
      ciz();
      return { kok: g, yaz: function (n) { deger = n; ciz(); }, oku: function () { return deger; }, dugmeler: b };
    }

    /* yaz(m, tur, r, tekrar): tur true = hata, 'tamam' = başarı biçimi (Kaydedildi). kutu:true (film/istem kartı) iken kayıt hatası
       SmcAvBrif.durum kutusu olur: tür durumTur(r), kod PU-<http>, geçici arızada (tekrarMi) "Tekrar dene"; rol yalnız bu kapsayıcıda */
    function durumSatiri(kutu) {
      var p = el(kutu ? 'div' : 'p', 'ipucu av-puan-durum'); p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite');
      return { kok: p, yaz: function (m, tur, r, tekrar) {
        var hata = tur === true;
        p.textContent = '';
        p.className = 'ipucu av-puan-durum' + (hata ? ' av-puan-hata' : '') + (tur === 'tamam' ? ' av-puan-tamam' : '');
        if (kutu && hata && r && BR && typeof BR.durum === 'function') {
          var kod = typeof r.durum === 'number' && r.durum >= 400 && r.durum < 600 ? 'PU-' + r.durum : '';
          p.className = 'av-puan-durum av-puan-hata';
          p.appendChild(BR.durum(null, { EN: EN, tur: BR.durumTur(r), metin: m, kod: kod, eylem: tekrar && BR.tekrarMi(r) ? { tekrar: tekrar } : null }));
          return;
        }
        p.textContent = m || '';
      } };
    }

    /* inceleme 2: uçuşta görünür "Kaydediliyor…" (Yorumu kaydet gizliyken ya da sahne oyunda); canlı bölgenin dışında ve aria-hidden,
       tek duyuru kuralı bozulmaz (ekran okuyucuya meşgul bilgisi düğmenin aria-busy'si ile gider) */
    function kayitIsaret() { var x = el('p', 'ipucu av-puan-kayit', T('Kaydediliyor…', 'Saving…')); x.setAttribute('aria-hidden', 'true'); x.hidden = true; return x; }

    /* ---------- istem / film kartı ---------- */
    function kart(o) {
      var hedef = o.hedef === 'istem' ? 'istem' : 'film';
      /* UX bölüm 4 (G5-2): satir:true → çerçevesiz tek satır (başlık + yıldızlar yan yana); çip/not yıldız seçilince alt satırda açılır.
         Başlangıçtaki istem puanı bunu kullanır (sonuç şeridinin altında, düğme satırının üstünde); düzenleyici kartları kutulu kalır */
      var kap = el('section', 'av-puan' + (o.satir ? ' av-puan--satir' : '')), hid = uid('b');
      kap.setAttribute('aria-labelledby', hid); kap.setAttribute('data-hedef', hedef);
      var h = el('h3', 'av-alt-baslik av-puan-baslik', o.baslik || (hedef === 'istem' ? T('Bu istem nasıl?', 'How is this prompt?') : T('Bu video nasıl?', 'How is this video?')));
      h.id = hid; kap.appendChild(h);
      var Y = yildizlar(hedef === 'istem' ? T('İstem puanı', 'Prompt rating') : T('Video puanı', 'Video rating'), function (n) {
        if (!n) { C.yaz([]); not.value = ''; sayac(); notAcik = false; digerAcik = false; }
        ek.hidden = !n; K.planla(false); asama(); dugmeYenile();
      });
      /* AX14 (A 7.4c): yan:true (düzenleyicinin film kartı) → yıldızlar bir satırda, yanında .av-puan-yan yuvası; türev çubuğu
         (aivideo-arayuz.js bar) ♥ Beğen'i buraya taşır. Yuva boşken görünmez; puan ile beğeni ayrı sinyal kalır (F13) */
      if (o.yan) { var sat = el('div', 'av-puan-satir'); sat.appendChild(Y.kok); sat.appendChild(el('span', 'av-puan-yan')); kap.appendChild(sat); }
      else kap.appendChild(Y.kok);
      var ek = el('div', 'av-puan-ek'); ek.hidden = true;
      /* satir: çip + not kapalı açılırda ("Ayrıntı ekle"); yıldıza basınca birincil düğme ekranın dışına itilmez (390'da ~400 px) */
      var ekIc = ek, ekAc = null;
      if (o.satir) { ekAc = el('details', 'st-acilir av-puan-ayrinti'); ekAc.appendChild(el('summary', null, T('Ayrıntı ekle (isteğe bağlı)', 'Add details (optional)'))); ekIc = el('div', 'st-acilir-ic'); ekAc.appendChild(ekIc); ek.appendChild(ekAc); }
      /* inceleme 9: satır kipinde "Ayrıntı ekle" zaten açık istek; not alanı ikinci bir "Not ekle" beklemeden görünür */
      if (ekAc) ekAc.addEventListener('toggle', function () { if (ekAc.open && !notAcik) { notAcik = true; asama(); dugmeYenile(); } });
      /* F15 (K3): çip ve not "Yorumu kaydet" ile gider; yalnız yıldız 700 ms'de kendiliğinden kaydedilir */
      var C = cipler(hedef, function (l, uyari) { if (uyari) { D.yaz(uyari); return; } asama(); kirlendi(); dugmeYenile(); });
      if (!C.bos) ekIc.appendChild(C.kok);
      /* UX bölüm 8 (B09-1/3): aşamalı açılım. Yıldızla uyumlu grup görünür (1–3 sorunlar, 4–5 iyi olanlar); öteki grup "…da göster" ile,
         seçili çipi olan grup hep görünür (gönderilen hiçbir etiket gizli kalmaz). Not alanı çip seçilince, yazı varken ya da "Not ekle" ile */
      var notAcik = false, digerAcik = false, arac = el('div', 'av-puan-arac');
      var diger = dugme('', 'btn btn-hafif btn-kucuk av-puan-diger'), notEkle = dugme(T('Not ekle', 'Add a note'), 'btn btn-hafif btn-kucuk av-puan-not-ekle');
      arac.appendChild(diger); arac.appendChild(notEkle); ekIc.appendChild(arac);
      var nk = el('div', 'alan-k av-puan-not'), nid = uid('n'), nl = el('label', null, T('Not (isteğe bağlı)', 'Note (optional)'));
      nl.htmlFor = nid; nk.appendChild(nl);
      var not = el('textarea', null); not.id = nid; not.rows = 2; not.maxLength = NOT_MAX; not.setAttribute('maxlength', String(NOT_MAX));
      var ipu = el('p', 'ipucu', T('Notun yalnız ürün ekibince okunur; AI’a gönderilmez.', 'Only our product team reads your note; it is never sent to AI.'));
      ipu.id = nid + '-i'; not.setAttribute('aria-describedby', ipu.id);
      nk.appendChild(not); nk.appendChild(ipu);
      var alt = el('div', 'av-puan-alt'), sy = el('span', 'ipucu av-puan-sayac'), ky = el('span', 'ipucu av-puan-kirli', T('Kaydedilmemiş değişiklik var.', 'You have unsaved changes.'));
      var kd = dugme(T('Yorumu kaydet', 'Save feedback'), 'btn btn-cizgi btn-kucuk av-puan-kaydet');
      function kaydet() { if (kd.getAttribute('aria-disabled') === 'true') return; not.value = kirp(not.value); sayac(); K.planla(true); dugmeYenile(); }
      kd.addEventListener('click', kaydet);
      ky.hidden = true; alt.appendChild(kd); alt.appendChild(sy); alt.appendChild(ky); nk.appendChild(alt);
      function sayac() { sy.textContent = uzun(not.value) + ' / ' + NOT_MAX; }
      not.addEventListener('input', function () { if (uzun(not.value) > NOT_MAX) not.value = kirp(not.value); sayac(); kirlendi(); dugmeYenile(); });
      /* Ctrl/Cmd+Enter = Yorumu kaydet */
      not.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { if (e.preventDefault) e.preventDefault(); kaydet(); } });
      sayac(); ekIc.appendChild(nk); kap.appendChild(ek);
      function yonu() { var n = Y.oku(); return n ? (n <= 3 ? 'eksi' : 'arti') : ''; }
      function asama() {
        var y = yonu(), sec = C.oku(), gizli = null;
        /* inceleme 5: yıldıza uyan grup DOM'da önce (okuma ve sekme sırası aynı); "…da göster" öteki grubu tetikleyicinin hemen üstünde açar.
           Yalnız yön değişince taşınır (odak yıldızdayken); çip tıklamasında yer değişmez */
        var uy = y && C.gruplar.filter(function (g) { return g.yon === y; })[0];
        var ilk = C.kok.firstChild || (C.kok.childNodes && C.kok.childNodes[0]);
        if (uy && ilk && ilk !== uy.kok && C.kok.insertBefore) C.kok.insertBefore(uy.kok, ilk);
        C.gruplar.forEach(function (g) {
          var dolu = g.kodlar.some(function (k) { return sec.indexOf(k) >= 0; });
          g.kok.hidden = !(g.yon === y || dolu || digerAcik);
          if (g.kok.hidden && !gizli) gizli = g;
        });
        diger.hidden = !y || !gizli;
        diger.textContent = y === 'eksi' ? T('İyi olanları da göster', 'Show what worked too') : T('Sorunları da göster', 'Show what didn\'t work too');
        var nAc = notAcik || sec.length > 0 || !!not.value;
        nk.hidden = !nAc; notEkle.hidden = nAc;
        arac.hidden = diger.hidden && notEkle.hidden;
      }
      diger.addEventListener('click', function () {
        var once = C.gruplar.filter(function (g) { return g.kok.hidden; });
        digerAcik = true; asama();
        var b = once[0] && once[0].kok.childNodes[1] && once[0].kok.childNodes[1].childNodes[0];
        if (b && b.focus) b.focus();
      });
      notEkle.addEventListener('click', function () { notAcik = true; asama(); if (not.focus) not.focus(); });
      var ks = kayitIsaret(); kap.appendChild(ks);
      var D = durumSatiri(true); kap.appendChild(D.kok);
      /* inceleme 6: kayıttan sonra değişiklik olunca eski "Kaydedildi." sessizce kalkar (sanal imleçte kirli uyarısıyla çelişmez) */
      function kirlendi() { if (K && !K.ucus() && D.kok.className.indexOf('av-puan-tamam') >= 0 && !esit(oku(), K.kayitli())) D.yaz(''); }
      function kdGorunur() { return !kd.hidden && !nk.hidden && !ek.hidden && (!ekAc || !!ekAc.open); }
      function oku() { return { yildiz: Y.oku(), etiketler: C.oku(), not: kirp(not.value) }; }
      function goster(p) { Y.yaz(p.yildiz); C.yaz(p.etiketler); not.value = p.not || ''; sayac(); ek.hidden = !p.yildiz; asama(); dugmeYenile(); }
      /* hata: yalnız yıldız son kayıtlıya döner; not ve çipler korunur (kullanıcının yazdığı kaybolmaz) */
      function geriYildiz(p) { Y.yaz(p.yildiz); ek.hidden = !Y.oku() && !not.value && !C.oku().length; asama(); dugmeYenile(); }
      /* Tekrar dene: denenen yıldız geri gelir, hemen gönderilir; odak "Yorumu kaydet" görünürse onda (yorum kaydı), değilse seçili
         yıldızda (düğme kutuyla birlikte kalkar) */
      function tekrar(p) { geriYildiz(p); var s = kdGorunur() ? kd : Y.dugmeler[Math.max(p.yildiz, 1) - 1]; if (s && s.focus) s.focus(); K.planla(true); dugmeYenile(); }
      function pidVar() { return !!(o.pid && o.pid()); }
      /* düğme durumu: kirli → etkin; uçuşta → Kaydediliyor…; temiz+kayıtlı → Kaydedildi ✓; temiz+boş → Yorumu kaydet (etkisiz). disabled değil aria-disabled (odak düşmesin) */
      function dugmeYenile() {
        if (!K) return;
        var u = K.ucus(), kirli = !esit(oku(), K.kayitli()), kay = K.kayitli().yildiz > 0;
        kd.hidden = !pidVar();
        kd.textContent = u ? T('Kaydediliyor…', 'Saving…') : (!kirli && kay ? T('Kaydedildi ✓', 'Saved ✓') : T('Yorumu kaydet', 'Save feedback'));
        if (u) kd.setAttribute('aria-busy', 'true'); else kd.removeAttribute('aria-busy');
        if (u || !kirli) kd.setAttribute('aria-disabled', 'true'); else kd.removeAttribute('aria-disabled');
        ky.hidden = kd.hidden || u || !kirli;
        ks.hidden = !u || kdGorunur();
      }
      var K = null;
      K = kaydedici({ hedef: hedef, sahneI: null, pid: function () { return o.pid ? o.pid() : null; }, oku: oku, geriYaz: geriYildiz, tekrar: tekrar, durumYaz: D.yaz, kaydedildi: o.kaydedildi, degisim: dugmeYenile });
      asama(); dugmeYenile();
      return {
        kok: kap,
        /* sunucudan gelen kayıtlı puan (puanlar yanıtı) */
        yaz: function (p) { var t = K.kayitli(temiz(p)); goster(t); D.yaz(''); dugmeYenile(); },
        /* yerel durum (bekleyen istem puanı) */
        durum: function () { var p = oku(); return p.yildiz ? p : null; },
        /* yerel durumu yaz ve hemen kaydet (pid artık var) */
        aktar: function (p) { goster(temiz(p)); K.planla(true); dugmeYenile(); },
        sifirla: function () { notAcik = false; digerAcik = false; K.kayitli({ yildiz: 0 }); goster(temiz(null)); D.yaz(''); dugmeYenile(); if (ekAc) ekAc.open = false; },
        goster: function (p) { goster(temiz(p)); dugmeYenile(); },
        kaydet: kd,
        mesaj: D.yaz,
        Y: Y, C: C, not: not, diger: diger, notEkle: notEkle, notKap: nk,
      };
    }

    /* ---------- sahne: Beğendim (5) / Beğenmedim (1), aynı düğme = 0; etiketler küçük açılır panelde (oya göre olumlu/olumsuz) ---------- */
    function sahne(o) {
      var i = o.i, kap = el('div', 'av-puan-sahne'), oy = 0;
      kap.setAttribute('role', 'group'); kap.setAttribute('aria-label', T('Sahne ' + (i + 1) + ' puanı', 'Scene ' + (i + 1) + ' rating'));
      var sira = el('div', 'av-puan-sahne-sira');
      var up = dugme(T('Beğendim', 'Liked it'), 'btn btn-cizgi btn-kucuk av-puan-oy');
      var dn = dugme(T('Beğenmedim', 'Didn\'t like it'), 'btn btn-cizgi btn-kucuk av-puan-oy');
      up.setAttribute('data-oy', '5'); dn.setAttribute('data-oy', '1');
      up.setAttribute('aria-label', T('Sahne ' + (i + 1) + ': beğendim', 'Scene ' + (i + 1) + ': liked it'));
      dn.setAttribute('aria-label', T('Sahne ' + (i + 1) + ': beğenmedim', 'Scene ' + (i + 1) + ': didn\'t like it'));
      sira.appendChild(up); sira.appendChild(dn); kap.appendChild(sira);
      var ay = el('details', 'st-acilir av-puan-ayrinti'), sm = el('summary', null, T('Etiketler', 'Labels'));
      ay.appendChild(sm);
      var C = cipler('sahne', function (l, uyari) { if (uyari) { D.yaz(uyari); return; } K.planla(false); }, function (grup, L) {
        grup(T('İyi olan', 'What worked'), L.filter(function (x) { return x.yon === 'arti'; }));
        grup(T('Sorunlu olan', 'What didn\'t'), L.filter(function (x) { return x.yon === 'eksi'; }));
      });
      var ic = el('div', 'st-acilir-ic'); ic.appendChild(C.kok); ay.appendChild(ic);
      ay.hidden = true; if (!C.bos) sira.appendChild(ay);
      var ks = kayitIsaret(); kap.appendChild(ks);
      var D = durumSatiri(); kap.appendChild(D.kok);
      /* oy yönüne uymayan etiketler gizli + seçimden düşer */
      function yon() {
        var y = oy === 5 ? 'arti' : oy === 1 ? 'eksi' : '';
        Array.prototype.forEach.call(C.kok.childNodes, function (g) { var b = g.childNodes[1] && g.childNodes[1].childNodes[0]; g.hidden = !b || b.getAttribute('data-yon') !== y; });
        C.yaz(C.oku().filter(function (k) { return C.dugmeler.some(function (b) { return b.getAttribute('data-kod') === k && b.getAttribute('data-yon') === y; }); }));
      }
      function goster(p) {
        oy = p.yildiz === 5 || p.yildiz === 1 ? p.yildiz : 0;
        up.setAttribute('aria-pressed', oy === 5 ? 'true' : 'false'); dn.setAttribute('aria-pressed', oy === 1 ? 'true' : 'false');
        C.yaz(p.etiketler); yon(); ay.hidden = !oy || C.bos; if (!oy) ay.open = false;
      }
      function bas(n) { goster({ yildiz: oy === n ? 0 : n, etiketler: oy === n ? [] : C.oku() }); K.planla(false); }
      up.addEventListener('click', function () { bas(5); });
      dn.addEventListener('click', function () { bas(1); });
      function oku() { return { yildiz: oy, etiketler: oy ? C.oku() : [], not: '' }; }
      /* inceleme 2: uçuşta oy düğmeleri aria-busy + görünür "Kaydediliyor…" (aria-hidden) */
      function mesgul() { var u = K.ucus(); [up, dn].forEach(function (b) { if (u) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); }); ks.hidden = !u; }
      var K = kaydedici({ hedef: 'sahne', sahneI: i, pid: o.pid, oku: oku, geriYaz: goster, durumYaz: D.yaz, kaydedildi: o.kaydedildi, degisim: mesgul });
      var t = K.kayitli(temiz(o.ilk)); goster(t);
      return { kok: kap, yaz: function (p) { goster(K.kayitli(temiz(p))); D.yaz(''); }, up: up, dn: dn, ay: ay, C: C };
    }

    /* ---------- düzenleyici deposu: film + istem kartı, sahne durumları (dizine göre; sahneListe her kartı yeniden kurar) ---------- */
    function depo(o) {
      var pid = function () { return o.pid; }, S = {}, W = {}, istemVar = false;
      var kap = el('div', 'av-puan-kap');
      var film = kart({ hedef: 'film', pid: pid, yan: true });
      var istem = kart({ hedef: 'istem', pid: pid, baslik: T('İstem nasıldı?', 'How was the prompt?'), kaydedildi: function (p) { istemVar = p.yildiz > 0; } });
      var bek = o.bekleyen && temiz(o.bekleyen).yildiz ? temiz(o.bekleyen) : null;
      istem.kok.hidden = !bek;
      if (bek) istem.goster(bek);
      kap.appendChild(film.kok); kap.appendChild(istem.kok);
      function sahneW(i) {
        if (typeof i !== 'number' || i < 0 || i > SAHNE_MAX) return el('div', 'av-puan-sahne-yok');
        var x = sahne({ i: i, pid: pid, ilk: S[i], kaydedildi: function (p) { if (p.yildiz) S[i] = p; else delete S[i]; } });
        W[i] = x; return x.kok;
      }
      function yukle() {
        return puanlar(o.pid).then(function (l) {
          l.forEach(function (p) {
            if (!p || typeof p !== 'object') return;
            if (p.hedef === 'film') film.yaz(p);
            else if (p.hedef === 'istem') { istem.yaz(p); istem.kok.hidden = false; istemVar = true; }
            else if (p.hedef === 'sahne' && typeof p.sahne_i === 'number') { S[p.sahne_i] = temiz(p); if (W[p.sahne_i] && W[p.sahne_i].kok.isConnected !== false) W[p.sahne_i].yaz(p); }
          });
          /* plan öncesi verilen istem puanı: sunucuda istem puanı yoksa şimdi kaydedilir (varsa sunucudaki kalır) */
          if (bek && !istemVar) istem.aktar(bek);
          bek = null;
          return l;
        }, function (r) {
          bek = null;
          /* inceleme 8: yükleme hatası da durum kutusu sözleşmesiyle (tür + kod); eylemsiz */
          if (r && r.kod !== 'kapali') film.mesaj(hataMetni(r), true, r);
          return null;
        });
      }
      return { kok: kap, film: film, istem: istem, sahne: sahneW, yukle: yukle, durum: function () { return S; } };
    }

    return { acik: acik, gonder: gonder, puanlar: puanlar, govdeKur: govdeKur, kabukBagla: kabukBagla, hataMetni: hataMetni, kart: kart, sahne: sahne, depo: depo, yildizlar: yildizlar };
  }

  return Object.freeze({ kur: kur, GOVDE_MAX: GOVDE_MAX });
});
