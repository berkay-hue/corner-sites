/* SMC AI Video — F11 Yaratıcı mod istemcisi. window.SmcAvOzel; Node'da module.exports (testler).
   kur(c) → kredi durumu (/gen/quota aivideo_kredi), kip seçici (Standart · N kredi / Yaratıcı · N kredi), mod "sahne" ve
   "sahne_sonuc" istekleri, plan sonrası paralel özel sahne kodları, düzenleyicide smc-sahne kabuğu bağı ve sahne kartı bloğu.
   Özel sahne kodu bu sayfada ÇALIŞMAZ: yalnız ayrı kökenli sandbox kabuğa (aivideo-sahne-host.js, SmcAvSahne) iletilir.
   c: {w, T, EN, el, dugme, uid, sayi, duyur, hataYazi, HATA, aiAcik, api, jeton(), ornek, AR, S, M, FPS}
   Güvenlik: DOM yalnız createElement/textContent/setAttribute; ağ yalnız API kökenine (Authorization: Bearer, credentials omit). */
(function (kok, kur) {
  'use strict';
  var api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvOzel) kok.SmcAvOzel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* kabuk hata kodlarından yalnız kodun kendisinden doğanlar sunucuya yazılır (kabuk/gezinme gibi istemci sorunu yazılmaz) */
  var SONUC_HATA = ['yasak', 'derleme', 'calisma', 'zaman', 'boyut'];
  function kodIdSayi(v) { return typeof v === 'number' && Number.isSafeInteger(v) && v > 0; }
  /* kodu henüz gelmemiş sahnede yer tutucu kod_id "p<sahne_i>" (sunucu filmindeki dizin) */
  function yerTutucu(o) { var m = /^p(\d{1,3})$/.exec(String(o && o.kod_id || '')); return m ? +m[1] : null; }

  function kur(c) {
    var w = c.w, T = c.T, el = c.el, sayi = c.sayi, duyur = c.duyur;
    var KREDI = null, soz = null, dinle = null, OZSI = {}, SONUC = {};

    /* ---------- kredi: bir kez okunur; plan yanıtı (kredi.kalan) ve iadeler günceller ---------- */
    function ayarla(k) {
      if (!k || typeof k !== 'object') return;
      var n = KREDI || {};
      ['birim', 'standart', 'yaratici', 'gelistir', 'benzer', 'kalan'].forEach(function (a) { var v = sayi(k[a]); if (v !== null) n[a] = v; });
      if (typeof k.yaratici_acik === 'boolean') n.acik = k.yaratici_acik;
      if (n.kalan === undefined) return;
      KREDI = n;
      if (dinle) try { dinle(KREDI); } catch (e) { if (w.console) w.console.warn('[aivideo] kredi gösterilemedi', e); }
    }
    /* Yaratıcı kredi.kalan döner; standart yanıtta yalnız kalan.ay (hak) var → birim ile krediye çevrilir */
    function yanit(y) {
      if (!y) return;
      if (y.kredi && sayi(y.kredi.kalan) !== null) { ayarla({ kalan: y.kredi.kalan }); return; }
      if (KREDI && KREDI.birim && y.kalan && sayi(y.kalan.ay) !== null) ayarla({ kalan: y.kalan.ay * KREDI.birim });
    }
    function iade(k) { k = sayi(k); if (k && KREDI) ayarla({ kalan: KREDI.kalan + k }); }
    /* /gen/quota gövdesinde anon (UUID) zorunlu; yoksa 400 bad_input döner ve seçici gizli kalır. Öteki sayfalarla aynı smc-anon anahtarı */
    function anonKimlik() {
      var a = '';
      try { a = w.localStorage.getItem('smc-anon') || ''; } catch (e) { a = ''; }
      if (/^[0-9a-f-]{36}$/.test(a)) return a;
      var cr = w.crypto;
      if (!cr) return '';
      if (typeof cr.randomUUID === 'function') a = cr.randomUUID();
      else {
        var b = new Uint8Array(16); cr.getRandomValues(b); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
        var h = Array.prototype.map.call(b, function (x) { return (256 + x).toString(16).slice(1); }).join('');
        a = h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
      }
      try { w.localStorage.setItem('smc-anon', a); } catch (e) {}
      return a;
    }
    function oku() {
      if (soz) return soz;
      var tok = c.jeton();
      if (c.ornek || !c.api || !w.fetch || !tok) return (soz = Promise.resolve(null));
      soz = w.fetch(c.api + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ anon: anonKimlik() }), credentials: 'omit', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (y) { if (y && y.aivideo_kredi) ayarla(y.aivideo_kredi); return KREDI; }, function () { return null; });
      return soz;
    }

    /* istek(govde, ms) → Promise<yanıt>: mod "sahne" / "sahne_sonuc" (Turnstile yok, plan isteğini bozmaz).
       200 ya da 503+yedek:true yanıtı (ok true|false) çözülür; ötekiler {kod, mod, kapsam, durum} ile reddedilir. */
    function istek(govde, ms) {
      var tok = c.jeton();
      if (!tok || !c.api || !w.fetch) return Promise.reject({ kod: 'oturum', mod: govde.mod });
      var ac = w.AbortController ? new w.AbortController() : null, zm = false;
      var saat = setTimeout(function () { zm = true; if (ac) ac.abort(); }, ms || 70000);
      return w.fetch(c.api + '/gen/aivideo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(govde), credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.json().then(function (y) { return { s: r.status, y: y }; }, function () { return { s: r.status, y: null }; }); },
          function () { return Promise.reject({ kod: zm ? 'zaman' : 'ag', mod: govde.mod }); })
        .then(function (x) {
          clearTimeout(saat);
          var y = x.y;
          if (y && typeof y.ok === 'boolean' && (x.s === 200 || (x.s === 503 && y.yedek === true))) return y;
          return Promise.reject({ kod: y && typeof y.error === 'string' ? y.error : 'bicim', mod: govde.mod, kapsam: y && y.scope, durum: x.s });
        }, function (r) { clearTimeout(saat); return Promise.reject(r && r.kod ? r : { kod: 'ag', mod: govde.mod }); });
    }

    /* sunucu sahne dizini: kod_id → OZSI; kodsuz sahnede yer tutucu; o da yoksa düzenleyicideki dizin */
    function si(o, i) {
      if (!o) return i;
      if (kodIdSayi(o.kod_id) && sayi(OZSI[o.kod_id]) !== null) return OZSI[o.kod_id];
      var p = yerTutucu(o);
      return p === null ? i : p;
    }
    /* yanıttaki kodu sahneye yazar: boş, 12 KB'tan büyük ya da kod_id'siz kod reddedilir; teknik yalnız biçimi doğruysa */
    function kodYaz(oz, y, s) {
      if (!oz || !y || typeof y.kod !== 'string' || !y.kod || !kodIdSayi(y.kod_id)) return false;
      if (c.S.OZEL_KOD_MAX && w.TextEncoder && new w.TextEncoder().encode(y.kod).length > c.S.OZEL_KOD_MAX) return false;
      oz.kod = y.kod;
      oz.kod_id = y.kod_id;
      if (typeof y.teknik === 'string' && c.S.TEKNIK_RE && c.S.TEKNIK_RE.test(y.teknik)) oz.teknik = y.teknik;
      OZSI[y.kod_id] = s;
      return true;
    }
    function yogun(z) { return z.error === 'busy' || z.error === 'llm_busy'; }
    function sablonNot(n) {
      return n === 1 ? T('Bu sahne şablonla çizildi.', 'This scene was drawn with a template.')
        : T(n + ' sahne şablonla çizildi.', n + ' scenes were drawn with a template.');
    }
    function iadeNot(n) { return T('Özel sahneler üretilemedi; ' + n + ' kredi iade edildi.', 'Custom scenes failed; ' + n + ' credits refunded.'); }

    /* ---------- kip seçici: yalnız aivideo_kredi.yaratici_acik doğruysa görünür; kredi yetmezse Yaratıcı pasif + gerekçe ---------- */
    function kip() {
      var kap = el('div', 'av-kip'), sec = null, ozS = null;
      kap.hidden = true;
      function ciz(K) {
        if (!K || (!kap.isConnected && kap.childNodes.length)) return;
        var onc = sec ? sec.value : 'standart', oncS = ozS ? ozS.value : '3';
        kap.textContent = '';
        if (!K.acik || !sayi(K.yaratici)) { sec = null; ozS = null; kap.hidden = true; return; }
        var st = sayi(K.standart) || 5, yr = K.yaratici;
        sec = c.AR.segment({ EN: c.EN, baslik: T('Video modu', 'Video mode'), deger: onc, sinif: 'av-kip-sec', liste: [
          ['standart', T('Standart · ' + st + ' kredi', 'Standard · ' + st + ' credits'), T('Hazır sahne dilleriyle, hızlı.', 'Built-in scene styles, fast.')],
          ['yaratici', T('Yaratıcı · ' + yr + ' kredi', 'Creative · ' + yr + ' credits'), T('1–3 sahne bu video için özel çizilir.', '1–3 scenes are drawn just for this video.')]] });
        ozS = c.AR.segment({ EN: c.EN, baslik: T('Özel sahne sayısı', 'Custom scenes'), deger: oncS, sinif: 'av-ozel-sayi', liste: [['1', '1'], ['2', '2'], ['3', '3']] });
        var kn = el('p', 'ipucu av-kip-not'), kr = el('p', 'ipucu av-kredi', T('Kalan: ' + K.kalan + ' kredi', 'Left: ' + K.kalan + ' credits'));
        kn.id = c.uid('kn');
        kn.hidden = true;
        if (K.kalan < yr) {
          var r1 = sec.radyolar[1];
          r1.disabled = true;
          r1.setAttribute('aria-describedby', kn.id);
          sec.value = 'standart';
          kn.hidden = false;
          kn.textContent = T('Yaratıcı için ' + yr + ' kredi gerekir; kalan: ' + K.kalan + '.', 'Creative needs ' + yr + ' credits; you have ' + K.kalan + '.');
        }
        function gor() { ozS.hidden = sec.value !== 'yaratici'; }
        gor();
        sec.addEventListener('change', gor);
        [sec, kn, ozS, kr].forEach(function (x) { kap.appendChild(x); });
        kap.hidden = false;
      }
      dinle = ciz;
      if (KREDI) ciz(KREDI);
      oku().then(function (K) { if (dinle === ciz && K) ciz(K); });
      return {
        kok: kap,
        yaratici: function () { return !!(sec && !kap.hidden && sec.value === 'yaratici' && !sec.radyolar[1].disabled); },
        sayi: function () { return ozS ? (+ozS.value || 3) : 3; }
      };
    }

    /* ---------- plan sonrası: sunucu filmindeki sahne_i → tur "ozel" (kapanış hariç); temizlik/kompozitörden önce çağrılır ---------- */
    function isaretle(film, y) {
      var oz = film && Array.isArray(film.sahneler) && Array.isArray(y.ozel) ? y.ozel : [];
      oz.forEach(function (z) {
        var sh = z && Number.isInteger(z.sahne_i) ? film.sahneler[z.sahne_i] : null;
        if (!sh || typeof sh !== 'object' || sh.tur === 'kapanis') return;
        /* sunucu filmi bu sahneyi zaten özel işaretlemişse ({teknik, yedek_tur}) yalnız yer tutucu eklenir */
        if (sh.tur === 'ozel' && sh.ozel && typeof sh.ozel === 'object' && !Array.isArray(sh.ozel)) {
          if (!sh.ozel.kod_id && !sh.ozel.kod) sh.ozel.kod_id = 'p' + z.sahne_i;
          return;
        }
        if (sh.tur !== 'ozel') {
          sh.ozel = { teknik: z.teknik, yedek_tur: sh.tur, kod_id: 'p' + z.sahne_i };
          sh.tur = 'ozel';
        }
      });
    }
    /* temizlenmiş filmdeki yer tutuculu sahnelerin kodları paralel istenir; ilerle(metin) her adımda → Promise<not> */
    function kodlar(film, y, pid, ilerle) {
      var hed = [], ilkIade = y.iade && sayi(y.iade.kredi) || 0;
      film.sahneler.forEach(function (s) { var p = s.tur === 'ozel' && s.ozel ? yerTutucu(s.ozel) : null; if (p !== null) hed.push({ s: s, si: p }); });
      /* plan yanıtındaki kredi.kalan ilk iadeyi zaten içerir: ilkIade yalnız metinde sayılır, kalan krediye yeniden eklenmez */
      if (!hed.length) return Promise.resolve(ilkIade ? iadeNot(ilkIade) : '');
      var N = hed.length, bitn = 0, basari = 0, top = ilkIade, yg = false, sonHata = null;
      function say() {
        ilerle(bitn >= N ? T('Önizleme hazır', 'Preview ready')
          : T('Özel sahneler çiziliyor (' + (bitn + 1) + '/' + N + ')…', 'Drawing custom scenes (' + (bitn + 1) + '/' + N + ')…'));
      }
      say();
      return Promise.all(hed.map(function (h) {
        return istek({ mod: 'sahne', proje_id: pid, sahne_i: h.si }, 70000).then(function (z) {
          if (z.iade && sayi(z.iade.kredi)) top += z.iade.kredi;
          if (z.ok && kodYaz(h.s.ozel, z, h.si)) basari++;
          else if (yogun(z)) yg = true;
        }, function (e) { sonHata = e; }).then(function () { bitn++; say(); });
      })).then(function () {
        if (top > ilkIade) iade(top - ilkIade);
        if (basari >= N) return '';
        if (!basari && top) return iadeNot(top);
        var m = yg ? c.HATA.busy[c.EN ? 1 : 0] : sonHata && c.HATA[sonHata.kod] && sonHata.kod !== 'ag' ? c.hataYazi(sonHata) : sablonNot(N - basari);
        return top ? m + T(' ' + top + ' kredi iade edildi.', ' ' + top + ' credits refunded.') : m;
      });
    }

    /* ---------- düzenleyici: kabuk bağı. o = {P(), oy(), liste(), ciz()} — P/oy düzenleyici değiştikçe değişir ---------- */
    function onizleme(o) {
      var H = w.SmcAvSahne && typeof w.SmcAvSahne.ac === 'function' ? w.SmcAvSahne : null;
      var abone = [], anahtar = '', z = 0, durum = {};
      function notYaz(id, yedek) { var l = o.liste(), n = l && l.querySelector('[data-ozel-id="' + id + '"]'); if (n) n.hidden = !yedek; }
      function tazele() { var oy = o.oy(); if (oy && !oy.cal) o.ciz(); }
      function sonucYaz(kid, d0) {
        if (!kodIdSayi(kid) || SONUC[kid] || !c.aiAcik()) return;
        var hk = d0.ok ? '' : String(d0.hata || '');
        if (!d0.ok && SONUC_HATA.indexOf(hk) < 0) return;
        SONUC[kid] = 1;
        var g = { mod: 'sahne_sonuc', kod_id: kid, ok: !!d0.ok };
        if (hk) g.hata = hk.slice(0, 200);
        istek(g, 20000).then(function (r) {
          if (r && r.iade && sayi(r.iade.kredi)) {
            iade(r.iade.kredi);
            duyur(T('Bu sahne şablonla çizildi; ' + r.iade.kredi + ' kredi iade edildi.', 'This scene was drawn with a template; ' + r.iade.kredi + ' credits refunded.'));
          }
        }, function () { SONUC[kid] = 0; });
      }
      function yukle() {
        var P = o.P();
        if (!H || !o.oy() || !P) return;
        var l = H.sahnelerYap(P.film, { fps: c.FPS }), ol = c.M.olcuSec(P.oran), pr, k;
        try { pr = H.projeYap(P.film, { w: ol.w, h: ol.h, fps: c.FPS }); k = JSON.stringify([pr, l]); } catch (e) { return; }
        if (k === anahtar) return;
        var ilk = !anahtar;
        anahtar = k;
        if (ilk && !l.length) return;
        if (!abone.length) abone = [
          H.on('kare', tazele),
          H.on('hazir', function (e) { durum[e.id] = 'hazir'; notYaz(e.id, false); tazele(); }),
          H.on('yedek', function (e) { durum[e.id] = 'yedek'; notYaz(e.id, true); tazele(); })];
        var f0 = P.film;
        durum = {};
        H.ac({ proje: pr }).then(function () { return H.yukle(l); }).then(function (r) {
          var P1 = o.P();
          if (!o.oy() || !P1 || P1.film !== f0 || !r) return;
          l.forEach(function (x) {
            var d0 = r[x.id];
            if (!d0) return;
            durum[x.id] = d0.ok ? 'hazir' : 'yedek';
            notYaz(x.id, !d0.ok);
            var s = f0.sahneler[x.i];
            sonucYaz(s && s.ozel && s.ozel.kod_id, d0);
          });
          tazele();
        }, function () { l.forEach(function (x) { durum[x.id] = 'yedek'; notYaz(x.id, true); }); });
      }
      function kapat() {
        clearTimeout(z);
        abone.forEach(function (f) { try { f(); } catch (e) { if (w.console) w.console.warn('[aivideo] kabuk aboneliği kapanamadı', e); } });
        abone = [];
        if (H && anahtar) try { H.kapat(); } catch (e) { if (w.console) w.console.warn('[aivideo] kabuk kapanamadı', e); }
        anahtar = '';
      }
      return { yukle: yukle, kapat: kapat, sonra: function () { clearTimeout(z); z = setTimeout(yukle, 400); }, durum: function (id) { return durum[id]; } };
    }

    /* ---------- sahne kartı: Özel rozeti + yedek notu (Bu sahneyi yeniden üret / Şablonla bırak).
       o = {s, i, P(), durum(id), guncelle(fn, yapi), yenile(), VARS} ---------- */
    function kart(o) {
      var s = o.s, i = o.i, ob = el('div', 'av-ozel'), rz = el('span', 'av-ozel-rozet', T('Özel', 'Custom'));
      rz.title = s.ozel.teknik || '';
      ob.appendChild(rz);
      var oid = c.S.ozelId(s, i), on = el('div', 'av-ozel-yedek'), onm = el('p', 'ipucu', T('Bu sahne şablonla çizildi.', 'This scene was drawn with a template.'));
      onm.setAttribute('aria-live', 'polite');
      on.setAttribute('data-ozel-id', oid);
      on.hidden = !!s.ozel.kod && o.durum(oid) !== 'yedek';
      on.appendChild(onm);
      var yen = c.dugme(T('Bu sahneyi yeniden üret', 'Regenerate this scene'), 'btn-cizgi btn-kucuk av-ai', null);
      var bir = c.dugme(T('Şablonla bırak', 'Keep template'), 'btn-cizgi btn-kucuk', function () {
        o.guncelle(function (x) {
          x.tur = x.ozel && x.ozel.yedek_tur || 'kinetic';
          delete x.ozel;
          if (o.VARS[x.tur] && x.tur !== 'kinetic' && !x.grafik && !x.dugumler && !x.kartlar) Object.assign(x, o.VARS[x.tur](x));
        }, 'tur');
      });
      yen.setAttribute('data-k', 'ozel-yeniden');
      if (!c.aiAcik()) yen.setAttribute('aria-disabled', 'true');
      yen.addEventListener('click', function () {
        if (!c.aiAcik() || yen.getAttribute('aria-busy') === 'true') return;
        var P = o.P(), f0 = P.film, s0 = f0.sahneler[i], k = si(s0 && s0.ozel, i);
        yen.setAttribute('aria-busy', 'true');
        onm.textContent = T('Özel sahneler çiziliyor (1/1)…', 'Drawing custom scenes (1/1)…');
        duyur(onm.textContent);
        istek({ mod: 'sahne', proje_id: P.id, sahne_i: k, tekrar: true }, 70000).then(function (z) {
          yen.removeAttribute('aria-busy');
          if (z.iade && sayi(z.iade.kredi)) iade(z.iade.kredi);
          var P1 = o.P();
          if (!P1 || P1.film !== f0 || f0.sahneler[i] !== s0) return;
          if (z.ok && kodYaz(s0.ozel, z, k)) { o.yenile(); duyur(T('Sahne ' + (i + 1) + ' yeniden üretildi.', 'Scene ' + (i + 1) + ' regenerated.')); return; }
          onm.textContent = yogun(z) ? c.HATA.busy[c.EN ? 1 : 0] : sablonNot(1);
          duyur(onm.textContent);
        }, function (e) { yen.removeAttribute('aria-busy'); onm.textContent = c.hataYazi(e); duyur(onm.textContent); });
      });
      on.appendChild(yen);
      on.appendChild(bir);
      ob.appendChild(on);
      return ob;
    }

    return { K: function () { return KREDI; }, ayarla: ayarla, yanit: yanit, iade: iade, oku: oku, istek: istek, si: si, kodYaz: kodYaz,
      kip: kip, isaretle: isaretle, kodlar: kodlar, onizleme: onizleme, kart: kart };
  }

  return { kur: kur, kodIdSayi: kodIdSayi, SONUC_HATA: SONUC_HATA };
});
