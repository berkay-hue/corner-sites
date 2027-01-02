/* SMC AI Video — F11 Yaratıcı mod istemcisi. window.SmcAvOzel; Node'da module.exports (testler).
   kur(c) → kredi durumu (/gen/quota aivideo_kredi), kip seçici (Standart · N kredi / Yaratıcı · N kredi; F11c: sahne sayısı seçici yok, bütün sahneler özel), mod "sahne" ve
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
  var SONUC_HATA = ['yasak', 'derleme', 'calisma', 'zaman', 'boyut', 'kayit_yok'];
  /* F11c §0.3 [D#14]: kabuk kodu → sunucu onceki_hata (HATA_KODU beyaz listesi). Tek kaynak burası; eşlemesiz kod onceki_hata'sız tekrar:true ile gider */
  var HOST_HATA = { yasak: 'denetim:yasak', boyut: 'denetim:boyut', kayit_yok: 'derleme', derleme: 'derleme', calisma: 'calisma', zaman: 'zaman' };
  /* F11d §3: denetim:bicim_son = biçim reddi + 'son:' ayrıntısı (kod yarıda kaldı / `});` ile bitmedi); sunucu kural olarak döner */
  var HATA_KODU = ['denetim:bicim', 'denetim:boyut', 'denetim:yasak', 'denetim:kacis', 'calisma', 'zaman', 'derleme', 'denetim:bicim_son', 'denetim:ikon', 'kabuk:atlanan'];
  /* F12-7f §2E: kabuk:atlanan = önizlemede kalıcı atlama (aivideo-kabuk-tekrar.js kararı); sahne başı tek tekrar, onceki_kod gitmez, onceki_adlar gider */
  /* F12-7d 2c: denetim:ikon = statik y.ikon döngüsü kare başı 6'yı aştı (yalnız ilk denemede ret); sunucu kural olarak döner */
  /* F11c §3.2: kod kuyruğunda en çok 3 eşzamanlı sahne isteği; sahne başı 70 sn; ilerleme en çok 1 güncelleme/sn */
  var ESZAMANLI = 3, SAHNE_MS = 70000, ILERLE_MS = 1000, MESGUL_MS = 2000, MESGUL_MAX = 5000;
  /* F12-7d 3a: ilk sahne isteği tek başına gider (sunucu istem önbelleğini bir kez yazar, ötekiler okur); ilk yanıt (başarı, hata,
     meşgul) gelince havuz ESZAMANLI olur. İlk yanıt 429 ise havuz 1 kalır (429 davranışı aynen). Ek bekleme en çok bir sahne (≤SAHNE_MS) */
  var ILK_TEK = true;
  /* F12-3: sahne isteği kabuk sürümünü söyler (host KAYNAK k3 ile aynı). Sunucu k3 istemini ve k3 kodunu yalnız kabuk:3'e verir */
  var KABUK = 3;
  function kodIdSayi(v) { return typeof v === 'number' && Number.isSafeInteger(v) && v > 0; }
  /* kodu henüz gelmemiş sahnede yer tutucu kod_id "p<sahne_i>" (sunucu filmindeki dizin) */
  function yerTutucu(o) { var m = /^p(\d{1,3})$/.exec(String(o && o.kod_id || '')); return m ? +m[1] : null; }

  function kur(c) {
    var w = c.w, T = c.T, el = c.el, sayi = c.sayi, duyur = c.duyur;
    var KREDI = null, soz = null, dinle = null, OZSI = {}, SONUC = {}, OTO = {}, KBK = {}, EBV = {};
    /* F11c [D#18]: geçerli kod kuyruğu; yeni plan ya da sayfadan çıkış (iptal) turu artırır, bekleyen istekler kesilir */
    var KUYRUK = { tur: 0, pid: null, ac: null };
    function saat(f, ms) { return (w.setTimeout || setTimeout)(f, ms); }
    function saatSil(t) { (w.clearTimeout || clearTimeout)(t); }
    function simdi() { return (w.Date || Date).now(); }

    /* ---------- kredi: bir kez okunur; plan yanıtı (kredi.kalan) ve iadeler günceller ---------- */
    function ayarla(k) {
      if (!k || typeof k !== 'object') return;
      var n = KREDI || {};
      ['birim', 'standart', 'yaratici', 'gelistir', 'benzer', 'kalan'].forEach(function (a) { var v = sayi(k[a]); if (v !== null) n[a] = v; });
      /* F14-5: gerçek video anahtarı (sunucu bayrağı). Tam kota yanıtında (yaratici_acik var) her seferinde yeniden kurulur: bayrak kapanınca düşer; kısmi {kalan} çağrıları dokunmaz */
      if (typeof k.yaratici_acik === 'boolean') { n.acik = k.yaratici_acik; if (k.klip_acik === true) n.klip = true; else if (n.klip) n.klip = false;
        /* video3 F6: k7 kabuğu (gövdeli karakter, veri araçları) yeni plana yalnız sunucu bildirince açılır; kayıtlı k7 projesi buna bakmaz (kabukOf) */
        if (k.k7_acik === true) n.k7 = true; else if (n.k7) n.k7 = false; }
      if (n.kalan === undefined) return;
      KREDI = n;
      if (dinle) try { dinle(KREDI); } catch (e) { if (w.console) w.console.warn('[aivideo] kredi gösterilemedi', e); }
      /* puan 3 (a): kalan kredi sayfada tek yerde (aivideo.js hak çipi) yazılır; çip her güncellemede yenilenir */
      if (typeof c.krediDegisti === 'function') try { c.krediDegisti(KREDI); } catch (e) { if (w.console) w.console.warn('[aivideo] kredi çipi', e); }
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
      function taze() {
        var t = c.jeton();
        if (!t) return null;
        return w.fetch(c.api + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ anon: anonKimlik() }), credentials: 'omit', cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; });
      }
      /* kaux8c: açılış yanıtı giris-kapisi.js'ten paylaşılır (hakIstek.ilk); yoksa, düştüyse ya da arada hesap değiştiyse kendi isteği */
      var f = w.smcHakIstek, ort = f && typeof f.ilk === 'function' ? f.ilk(tok) : null;
      soz = (ort ? ort.then(function (y) { return c.jeton() === tok ? y : taze(); }, taze) : taze())
        .then(function (y) { if (y && y.aivideo_kredi) ayarla(y.aivideo_kredi); return KREDI; }, function () { return null; });
      return soz;
    }

    /* istek(govde, ms, signal) → Promise<yanıt>: mod "sahne" / "sahne_sonuc" (Turnstile yok, plan isteğini bozmaz).
       200 ya da 503+yedek:true yanıtı (ok true|false ya da tekrar_var:true) çözülür; ötekiler {kod, mod, kapsam, durum} ile reddedilir.
       F11c [D#18]: iç zaman aşımı denetleyicisi dış signal ile birleşir; dış kesme {kod:'vazgec'} ile reddedilir. */
    function istek(govde, ms, sg) {
      var tok = c.jeton();
      if (!tok || !c.api || !w.fetch) return Promise.reject({ kod: 'oturum', mod: govde.mod });
      if (sg && sg.aborted) return Promise.reject({ kod: 'vazgec', mod: govde.mod });
      var ac = w.AbortController ? new w.AbortController() : null, zm = false, vz = false;
      function kes() { vz = true; if (ac) ac.abort(); }
      if (sg && sg.addEventListener) sg.addEventListener('abort', kes);
      function birak() { saatSil(t); if (sg && sg.removeEventListener) sg.removeEventListener('abort', kes); }
      var t = saat(function () { zm = true; if (ac) ac.abort(); }, ms || SAHNE_MS);
      return w.fetch(c.api + '/gen/aivideo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(govde), credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.json().then(function (y) { return { s: r.status, y: y }; }, function () { return { s: r.status, y: null }; }); },
          function () { return Promise.reject({ kod: vz ? 'vazgec' : zm ? 'zaman' : 'ag', mod: govde.mod }); })
        .then(function (x) {
          birak();
          var y = x.y;
          if (vz) return Promise.reject({ kod: 'vazgec', mod: govde.mod });
          if (y && typeof y === 'object' && (typeof y.ok === 'boolean' || y.tekrar_var === true) && (x.s === 200 || (x.s === 503 && y.yedek === true))) return y;
          return Promise.reject({ kod: y && typeof y.error === 'string' ? y.error : 'bicim', mod: govde.mod, kapsam: y && y.scope, durum: x.s });
        }, function (r) { birak(); return Promise.reject(r && r.kod ? r : { kod: 'ag', mod: govde.mod }); });
    }

    /* video3 F6: yeni plan k7 ile mi açılır; açık projenin kabuğu yalnız filmden okunur (7 ya da 3) */
    function k7Acik() { return !!(KREDI && KREDI.k7); }
    function kabukOf(film) { return c.S.filmKabuk ? c.S.filmKabuk(film) : KABUK; }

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
      if (y.k7 && typeof y.k7 === 'object') oz.k7 = y.k7; else delete oz.k7;   // işaret koda bağlıdır: yeni kod işaretsizse eskisi kalmaz
      OZSI[y.kod_id] = s;
      if (y.kaynak === 'ebeveyn') EBV[y.kod_id] = 1;   /* Geliştir'de değişmeyen sahne: sunucu kabuk tekrarına 400 döner */
      return true;
    }
    function yogun(z) { return z.error === 'busy' || z.error === 'llm_busy'; }
    function sablonNot(n) {
      return n === 1 ? T('Bu sahne şablonla çizildi.', 'This scene was drawn with a template.')
        : T(n + ' sahne şablonla çizildi.', n + ' scenes were drawn with a template.');
    }
    function iadeNot(n) { return T('Özel sahneler üretilemedi; ' + n + ' kredi iade edildi.', 'Custom scenes failed; ' + n + ' credits refunded.'); }
    /* F11c §3.2: kısmi yedek notu (yalnız 0<m<N). TR iyelik eki sayının okunuşuna göre: 1'i, 2'si, 3'ü, 6'sı, 9'u, 10'u … */
    function sayiEk(m) {
      var b = m % 10, o = m % 100 - b;
      if (b) return ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][b];
      return { 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' }[o] || 'ü';
    }
    function yedekNot(n, m) {
      return T(n + ' sahneden ' + m + "'" + sayiEk(m) + ' yedek çizimle gösteriliyor.',
        m === 1 ? '1 of ' + n + ' scenes is shown with a fallback drawing.' : m + ' of ' + n + ' scenes are shown with a fallback drawing.');
    }
    function ilerleMetin(k, n) { return T('Özel sahneler çiziliyor: ' + k + '/' + n + ' hazır', 'Drawing custom scenes: ' + k + '/' + n + ' ready'); }
    /* sunucunun tekrar_var yanıtındaki kural/hata beyaz listedeyse onceki_hata olur; değilse gönderilmez (400 almamak için) */
    function oncekiKod(z) {
      if (HATA_KODU.indexOf(z.kural) >= 0) return z.kural;
      if (HATA_KODU.indexOf(z.hata) >= 0) return z.hata;
      return null;
    }
    /* F11d [7]: yaratıcı film = ilk ya da son sahne özel (motor yaraticiKip ile aynı ölçüt); orada yedek sahne sade çizilir */
    function yaraticiFilm(f) {
      var l = f && f.sahneler, a = l && l[0], b = l && l[l.length - 1];
      return !!(l && l.length && ((a && a.tur === 'ozel') || (b && b.tur === 'ozel')));
    }
    /* F11d [7]: rozet gerçek durumu söyler: kodu çizilen sahne Özel; yedekte yaratıcı filmde Sade, karışık filmde Şablon */
    function rozetMetin(yedek, yar) { return !yedek ? T('Özel', 'Custom') : yar ? T('Sade', 'Plain') : T('Şablon', 'Template'); }
    /* F11d [7]: yaratıcı filmde yedek_tur/şablon dili yerine sade notu (kısmi not yedekNot: şablon demez) */
    function sadeNot(n) {
      return !n || n === 1 ? T('Bu sahne sade çizildi.', 'This scene was drawn plain.') : T(n + ' sahne sade çizildi.', n + ' scenes were drawn plain.');
    }
    function uyu(ms, sg) {
      return new Promise(function (ok) {
        if (sg && sg.aborted) return ok();
        var t = saat(bit, ms);
        function bit() { saatSil(t); if (sg && sg.removeEventListener) sg.removeEventListener('abort', bit); ok(); }
        if (sg && sg.addEventListener) sg.addEventListener('abort', bit);
      });
    }
    /* F11c [D#18]: bekleyen kod kuyruğunu keser (yeni plan, sayfadan çıkış); geç gelen yanıt tur/proje_id ile elenir */
    function iptal() {
      KUYRUK.tur++;
      KUYRUK.pid = null;
      if (KUYRUK.ac) try { KUYRUK.ac.abort(); } catch (e) { if (w.console) w.console.warn('[aivideo] kuyruk kesilemedi', e); }
      KUYRUK.ac = null;
    }

    /* ---------- kip seçici: yalnız aivideo_kredi.yaratici_acik doğruysa görünür; kredi yetmezse Yaratıcı pasif + gerekçe ---------- */
    /* F11d-5: degisti(kip) isteğe bağlı; seçim değişince 'yaratici' | 'standart' bildirir (radyo değişimi kapta dinlenir, ciz yeniden çizse de
       kap kalır; kredi gelip Yaratıcı pasifleşir ya da kip gizlenirse 'standart'). Dönüş {kok, yaratici, sec}. */
    /* G7-2: kit kilit ikonu (16 px, currentColor; editor-ai-panel.js deseni) */
    function kilitIkon() {
      var NS = 'http://www.w3.org/2000/svg', D = w.document;
      if (!D || typeof D.createElementNS !== 'function') return null;
      var s = D.createElementNS(NS, 'svg');
      s.setAttribute('class', 'ck-ikon ck-ikon--k av-kip-kilit');
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('focusable', 'false');
      var r = D.createElementNS(NS, 'rect');
      [['x', '5'], ['y', '11'], ['width', '14'], ['height', '9'], ['rx', '2']].forEach(function (a) { r.setAttribute(a[0], a[1]); });
      var y = D.createElementNS(NS, 'path');
      y.setAttribute('d', 'M8 11V8a4 4 0 0 1 8 0v3');
      s.appendChild(r);
      s.appendChild(y);
      return s;
    }
    function kip(degisti) {
      var kap = el('div', 'av-kip'), sec = null, son = false;
      kap.hidden = true;
      function durum() { return !!(sec && !kap.hidden && sec.value === 'yaratici' && !sec.radyolar[1].disabled); }
      function bildir() {
        var d = durum();
        if (d === son || typeof degisti !== 'function') { son = d; return; }
        son = d;
        try { degisti(d ? 'yaratici' : 'standart'); } catch (e) { if (w.console) w.console.warn('[aivideo] kip bildirimi', e); }
      }
      kap.addEventListener('change', bildir);
      function ciz(K) { cizIc(K); bildir(); }
      function cizIc(K) {
        if (!K || (!kap.isConnected && kap.childNodes.length)) return;
        var onc = sec ? sec.value : 'standart';
        kap.textContent = '';
        if (!K.acik || !sayi(K.yaratici)) { sec = null; kap.hidden = true; return; }
        var st = sayi(K.standart) || 5, yr = K.yaratici;
        sec = c.AR.segment({ EN: c.EN, baslik: T('Video modu', 'Video mode'), deger: onc, sinif: 'av-kip-sec', liste: [
          ['standart', T('Standart · ' + st + ' kredi', 'Standard · ' + st + ' credits'), T('Hazır sahne dilleriyle, hızlı.', 'Built-in scene styles, fast.')],
          ['yaratici', T('Yaratıcı · ' + yr + ' kredi', 'Creative · ' + yr + ' credits'), T('Bütün sahneler bu video için özel çizilir.', 'Every scene is drawn just for this video.')]] });
        /* puan 3 (a): ayrı "Kalan: N kredi" satırı kalktı; kalan kredi hak çipinde (aivideo.js krediEk) */
        var kn = el('p', 'ipucu av-kip-not'), yb = null;
        kn.id = c.uid('kn');
        kn.hidden = true;
        if (K.kalan < yr) {
          var r1 = sec.radyolar[1];
          r1.disabled = true;
          r1.setAttribute('aria-describedby', kn.id);
          /* G7-2: pasif Yaratıcı seçilmemişten ayrı görünür: kilit ikonu + pasif görünüm (.av-kip-pasif); gerekçe aria-describedby ile */
          if (r1.parentNode) r1.parentNode.classList.add('av-kip-pasif');
          var lb = r1.nextElementSibling;
          var ki = lb && lb.tagName === 'LABEL' ? kilitIkon() : null;
          if (ki) lb.insertBefore(ki, lb.firstChild);
          sec.value = 'standart';
          kn.hidden = false;
          /* yeniden puan (#2): kredi 0 iken "kalan: 0" yazılmaz; 0 bilgisi hak çipinde ve "Hakkın kalmadı." notunda zaten var */
          kn.textContent = K.kalan > 0 ? T('Yaratıcı için ' + yr + ' kredi gerekir; kalan: ' + K.kalan + '.', 'Creative needs ' + yr + ' credits; you have ' + K.kalan + '.') : T('Yaratıcı için ' + yr + ' kredi gerekir.', 'Creative needs ' + yr + ' credits.');
          /* puan 3 (c): kilitli Yaratıcı → var olan planlar sayfası; kredi 0 iken ya da "Video oluştur"un yanında (aivideo.js .av-eylem) bağlantı zaten varsa burada eklenmez: formda tek bağlantı */
          var anaYb = kap.closest && kap.closest('form') ? Array.prototype.some.call(kap.closest('form').querySelectorAll('[data-ck-yukselt]'), function (a) { return !(a.closest && a.closest('[hidden]')); }) : false;
          if (K.kalan > 0 && !anaYb) { yb = el('a', 'ck-yukselt__bag', T('Planını yükselt', 'Upgrade your plan')); yb.href = c.EN ? '/en/pricing' : '/fiyatlar'; yb.setAttribute('data-ck-yukselt', ''); }
        }
        [sec, kn, yb].forEach(function (x) { if (x) kap.appendChild(x); });
        kap.hidden = false;
      }
      dinle = ciz;
      if (KREDI) ciz(KREDI);
      oku().then(function (K) { if (dinle === ciz && K) ciz(K); });
      /* Viral ↔ Yaratıcı: sec(deger) programatik seçim ('standart' | 'yaratici'); change olayı yerine bildir() çağrılır, degisti tetiklenir
         (Stil ızgarası/brif/KA görünürlüğü güncellenir). Kip gizliyse ya da Yaratıcı pasifken 'yaratici' istenirse dokunmaz. Dönüş: durum değiştiyse true */
      function secYap(deger) {
        if (!sec || kap.hidden || (deger !== 'standart' && deger !== 'yaratici')) return false;
        if (deger === 'yaratici' && sec.radyolar[1].disabled) return false;
        var once = durum();
        sec.value = deger;
        bildir();
        return durum() !== once;
      }
      return {
        kok: kap,
        yaratici: durum,
        sec: secYap
      };
    }

    /* ---------- plan sonrası: sunucu filmindeki sahne_i → tur "ozel" (F11c: kapanış dahil, sunucunun ozel listesindeki her indeks;
       kapanış özelinde yedek_tur "kapanis" olur ve yedekte motor normal kapanışı çizer); temizlik/kompozitörden önce çağrılır ---------- */
    function isaretle(film, y) {
      var oz = film && Array.isArray(film.sahneler) && Array.isArray(y.ozel) ? y.ozel : [];
      oz.forEach(function (z) {
        var sh = z && Number.isInteger(z.sahne_i) ? film.sahneler[z.sahne_i] : null;
        if (!sh || typeof sh !== 'object') return;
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
    /* F11c §3.2 kod kuyruğu: temizlenmiş filmdeki yer tutuculu sahnelerin kodları en çok ESZAMANLI istekle istenir.
       Sıra: ilk, son (kapanış), sonra ortadakiler. Sahne başına en çok 1 otomatik tekrar (sunucu tekrar_var → kuyruğun sonuna,
       tekrar:true + onceki_hata) ve en çok 1 meşgul tekrarı (bekle_ms, yoksa 2 sn; kuyrukta üstel 2→4→5 sn). 429 → havuz 1.
       ilerle(metin) en çok 1/sn "k/N hazır" → Promise<not>; iptal edilen kuyruk null ile çözülür. */
    function kodlar(film, y, pid, ilerle) {
      iptal();
      var ac = w.AbortController ? new w.AbortController() : null, sg = ac ? ac.signal : undefined;
      KUYRUK.ac = ac;
      KUYRUK.pid = pid;
      var tur = KUYRUK.tur, hed = [], ilkIade = y.iade && sayi(y.iade.kredi) || 0, yar = yaraticiFilm(film);
      function gecerli() { return KUYRUK.tur === tur && KUYRUK.pid === pid; }
      film.sahneler.forEach(function (s) { var p = s.tur === 'ozel' && s.ozel ? yerTutucu(s.ozel) : null; if (p !== null) hed.push({ s: s, si: p, oto: 0, mes: 0 }); });
      /* plan yanıtındaki kredi.kalan ilk iadeyi zaten içerir: ilkIade yalnız metinde sayılır, kalan krediye yeniden eklenmez */
      if (!hed.length) { KUYRUK.ac = null; return Promise.resolve(ilkIade ? iadeNot(ilkIade) : ''); }
      hed.sort(function (a, b) { return a.si - b.si; });
      var sira = hed.length > 1 ? [hed[0], hed[hed.length - 1]].concat(hed.slice(1, -1)) : hed.slice();
      var N = hed.length, k = 0, basari = 0, top = ilkIade, yg = false, sonHata = null, limit = ILK_TEK ? 1 : ESZAMANLI, aktif = 0, mesN = 0;
      var ilk = ILK_TEK, son = -Infinity, bekleyen = 0, kapandi = false, yazilan = '';
      /* F11d [7]: pay yalnız hazır (kodu gelen) sahneler; yedeğe düşen sahne sayılmaz, aynı metin iki kez yazılmaz */
      function yaz() { var m = ilerleMetin(basari, N); if (m === yazilan) return; yazilan = m; ilerle(m); }
      function bildir() {
        if (!gecerli() || bekleyen || k >= N) return;
        var t = simdi();
        if (t - son >= ILERLE_MS) { son = t; yaz(); return; }
        bekleyen = saat(function () { bekleyen = 0; if (!gecerli() || k >= N || kapandi) return; son = simdi(); yaz(); }, ILERLE_MS - (t - son));
      }
      return new Promise(function (bitir) {
        function kapat(v) {
          if (kapandi) return;
          kapandi = true;
          if (bekleyen) { saatSil(bekleyen); bekleyen = 0; }
          if (KUYRUK.ac === ac && gecerli()) KUYRUK.ac = null;
          bitir(v);
        }
        function sonuc() {
          ilerle(T('Önizleme hazır', 'Preview ready'));
          if (top > ilkIade) iade(top - ilkIade);
          var m = N - basari;
          if (!m) return '';
          if (!basari && top) return iadeNot(top);
          var not;
          if (m < N) not = (yg ? c.HATA.busy[c.EN ? 1 : 0] + ' ' : '') + yedekNot(N, m);
          else not = yg ? c.HATA.busy[c.EN ? 1 : 0] : sonHata && c.HATA[sonHata.kod] && sonHata.kod !== 'ag' ? c.hataYazi(sonHata) : yar ? sadeNot(m) : sablonNot(m);
          return top ? not + T(' ' + top + ' kredi iade edildi.', ' ' + top + ' credits refunded.') : not;
        }
        function pompa() {
          if (kapandi) return;
          if (!gecerli()) return kapat(null);
          if (k >= N) return kapat(sonuc());
          while (aktif < limit && sira.length) calis(sira.shift());
        }
        function bitti(ok) { k++; if (ok) basari++; bildir(); }
        function calis(h) {
          aktif++;
          var g = { mod: 'sahne', kabuk: kabukOf(film), proje_id: pid, sahne_i: h.si }, bek = h.bekle || 0;
          if (h.tekrar) {
            g.tekrar = true;
            if (h.onceki) g.onceki_hata = h.onceki;
          }
          h.bekle = 0;
          (bek ? uyu(bek, sg) : Promise.resolve()).then(function () {
            return gecerli() ? istek(g, SAHNE_MS, sg) : null;
          }).then(function (z) {
            if (!z || !gecerli()) return;
            if (ilk) { ilk = false; limit = ESZAMANLI; }
            if (z.iade && sayi(z.iade.kredi)) top += z.iade.kredi;
            if (z.ok && kodYaz(h.s.ozel, z, h.si)) return bitti(true);
            if (yogun(z)) {
              /* ilk meşgul: sahne kuyruğun sonuna, bekleyerek (üstel); ikinci meşgul kesin hata (sunucu da öyle sayar) */
              if (z.tekrar_var === true && h.mes < 1) { h.mes++; mesN++; h.bekle = Math.min(MESGUL_MAX, (sayi(z.bekle_ms) || MESGUL_MS) * Math.pow(2, mesN - 1)); sira.push(h); return; }
              yg = true;
              return bitti(false);
            }
            if (z.tekrar_var === true && h.oto < 1) { h.oto++; h.tekrar = true; h.onceki = oncekiKod(z); sira.push(h); return; }
            bitti(false);
          }, function (e) {
            if (!gecerli()) return;
            if (ilk) { ilk = false; limit = ESZAMANLI; }
            if (e && e.durum === 429) limit = 1;
            sonHata = e;
            bitti(false);
          }).then(function () { aktif--; pompa(); });
        }
        bildir();
        pompa();
      });
    }

    /* ---------- düzenleyici: kabuk bağı. o = {P(), oy(), liste(), ciz()} — P/oy düzenleyici değiştikçe değişir ---------- */
    function onizleme(o) {
      var H = w.SmcAvSahne && typeof w.SmcAvSahne.ac === 'function' ? w.SmcAvSahne : null;
      var abone = [], anahtar = '', z = 0, durum = {}, son0 = null;
      function notYaz(id, yedek) {
        var l = o.liste(), n = l && l.querySelector('[data-ozel-id="' + id + '"]'), r = l && l.querySelector('[data-ozel-rozet="' + id + '"]');
        if (n) n.hidden = !yedek;
        if (r) { var P = o.P(); r.textContent = rozetMetin(yedek, yaraticiFilm(P && P.film)); }   // F11d [7]: rozet gerçek durumla
      }
      function tazele() { var oy = o.oy(); if (oy && !oy.cal) o.ciz(); }
      /* ---------- F12-7f §2E: kabuk geri bildirimli tek tekrar ----------
         'kare' olayındaki olcum (atlanan_oge; yoksa atlanan) sahne kimliği başına toplanır (IZ; kimlik kod_id içerir, yeni kod yeni iz).
         Ortak karar (SmcAvKabukTekrar.karar) 'tekrar' derse sahne başına BİR kez: eski kod aynı anlarda ölçülür (H.olc, önbelleksiz),
         kalıcılık doğrulanırsa sunucudan tekrar:true + onceki_hata 'kabuk:atlanan' + onceki_adlar istenir (onceki_kod gitmez).
         Yeni kod yüklenir, aynı anlarda ölçülür; YALNIZ kalıcı atlama azaldıysa kalır (sahne_sonuc ok:true), yoksa eski koda dönülür
         (yeni kod_id sahne_sonuc ok:false 'kabuk:geri' ile yazılır; sunucu önbelleği eski kodu verir). İstek/çizim başarısızsa eski kod kalır. */
      var KT = c.KT || w.SmcAvKabukTekrar || null, IZ = {};
      function rozetAl(id) { var l = o.liste(); return l && l.querySelector('[data-ozel-rozet="' + id + '"]'); }
      function izle(e) {
        var a = son0;
        if (!KT || !e || !e.olcum || !a || a.harita[e.id] === undefined) return;
        var j = a.harita[e.id], kid = a.kidler[j];
        if (!kodIdSayi(kid)) return;
        var z0 = IZ[e.id] || (IZ[e.id] = KT.yeni());
        KT.ekle(z0, e.olcum);
        if (KT.karar(z0) === 'tekrar') kabukTekrar(a, e.id);
      }
      /* olcSira: sahnenin örnek anlarında sırayla ölçüm; ad dökümü (denetim) adlar bulunana dek en çok 3 karede istenir */
      function olcSira(id, ts, en, boy) {
        var d = KT.yeni(), ad = [], den = 0, i = 0;
        function adim() {
          if (i >= ts.length) return Promise.resolve({ d: d, adlar: ad });
          var dn = !ad.length && den < 3;
          if (dn) den++;
          return H.olc(id, ts[i++], en, boy, { denetim: dn }).then(function (r) {
            if (r && r.olcum) {
              KT.ekle(d, r.olcum);
              if (dn && KT.deger(r.olcum) > 0) ad = KT.adlar(r.atlamalar);
            }
            return adim();
          });
        }
        return adim();
      }
      function kabukTekrar(a, id) {
        var P = o.P(), j = a.harita[id], x = a.l[j], s = P && P.film === a.f0 ? a.f0.sahneler[x.i] : null;
        if (!s || !s.ozel || s.ozel.kod_id !== a.kidler[j] || !c.aiAcik() || typeof H.olc !== 'function') return;
        var kid = s.ozel.kod_id, k = si(s.ozel, x.i), an = P.id + '|' + k;
        if (EBV[kid]) return;   // ebeveyn kodu: tekrar aynı kodu döndürür, ölçüm boşa gider
        // İnceleme: sunucu ön koşullarının aynası (yaratıcı film, klipsiz sahne); tutmayan sahnede ölçüm/istek yok
        if (!yaraticiFilm(a.f0) || (typeof s.klip === 'string' && s.klip)) return;
        if (KBK[an] || OTO[an]) return;   // sahne başına tek otomatik tekrar (host hatası tekrarı dahil)
        KBK[an] = 1; OTO[an] = 1;
        // İnceleme: OTO yalnız sunucu tekrarı kabul ettiyse (yeni kod ya da kabuk_tekrar yanıtı) kalır; 400/ağ/ölçüm doğrulanmadıysa
        // silinir, böylece sonraki host hatasında hataTekrar (tek otomatik onarım) yine çalışır. KBK kalır (kabuk tekrarı bir kez).
        var kabul = false;
        function birak() { if (!kabul) delete OTO[an]; }
        var f0 = a.f0, ol = c.M.olcuSec(P.oran), en = ol.w, boy = ol.h, ts = KT.zamanlar(x.sure, c.FPS, KT.ORNEK_SAYI);
        var r0 = rozetAl(id), once = null, yk = null, eski = null, yid = null;
        if (r0) { r0.textContent = T('Düzeltiliyor…', 'Fixing…'); r0.setAttribute('aria-busy', 'true'); }
        function guncelMi(kd) { var P1 = o.P(); return !!(o.oy() && P1 && P1.film === f0 && f0.sahneler[x.i] === s && s.ozel && s.ozel.kod_id === kd); }
        function rozetBitir(yeniId) {
          var r = r0 || rozetAl(id);
          if (!r) return;
          r.removeAttribute('aria-busy');
          if (yeniId) {
            r.setAttribute('data-ozel-rozet', yeniId);
            var l = o.liste(), n = l && l.querySelector('[data-ozel-id="' + id + '"]');
            if (n) n.setAttribute('data-ozel-id', yeniId);
          }
          r.textContent = rozetMetin(false, yaraticiFilm(f0));
        }
        function kayit(sonra, tut, neden) {
          if (w.console) w.console.info('[kalite] ' + JSON.stringify({ ev: 'tekrar', id: id, sahne_i: k, once: KT.ozet(once), sonra: KT.ozet(sonra), tut: !!tut, neden: neden || null }));
        }
        olcSira(id, ts, en, boy).then(function (r) {
          if (!guncelMi(kid)) { birak(); return null; }
          once = r.d;
          if (!KT.kalici(once)) { kayit(null, false, 'dogrulanmadi'); birak(); rozetBitir(); return null; }
          return istek({ mod: 'sahne', kabuk: kabukOf(a.f0), proje_id: P.id, sahne_i: k, tekrar: true, onceki_hata: KT.HATA, onceki_adlar: r.adlar }, SAHNE_MS);
        }).then(function (z) {
          if (!z) return null;
          if (z.iade && sayi(z.iade.kredi)) iade(z.iade.kredi);
          if (z.ok ? !(z.kaynak === 'ebeveyn' || z.kod_id === kid) : z.kabuk_tekrar === true) kabul = true;
          if (!guncelMi(kid)) { birak(); return null; }
          eski = { kod: s.ozel.kod, kod_id: s.ozel.kod_id, teknik: s.ozel.teknik, k7: s.ozel.k7 };
          if (z.ok && !kabul) { kayit(null, false, 'ayni_kod'); birak(); rozetBitir(); return null; }   // geri yazılacak yeni satır yok
          if (!z.ok) birak();
          if (!z.ok || !kodYaz(s.ozel, z, k)) { kayit(null, false, z.ok ? 'kod' : String(z.error || 'yanit').slice(0, 40)); rozetBitir(); return null; }
          yk = s.ozel.kod_id;
          yid = c.S.ozelId(s, x.i);
          SONUC[yk] = 1;   // sonucu karşılaştırmadan sonra bu akış yazar
          return Promise.resolve(yukle()).then(function () {
            if (!guncelMi(yk)) return 'eski';
            return H.durum(yid) === 'hazir' ? 'hazir' : H.hazirBekle(yid, 13000);
          });
        }).then(function (dr) {
          if (!dr || dr === 'eski') return null;
          return (dr === 'hazir' ? olcSira(yid, ts, en, boy) : Promise.resolve(null)).then(function (r) {
            if (!guncelMi(yk)) return null;
            var sonra = r && r.d, tut = !!sonra && KT.iyiMi(once, sonra);
            // İnceleme: 13 sn bekleme dolduysa (host yedeğe düşürmedi, yavaş cihaz) kod hatası sayılmaz: eski koda dönülür, satır 'hata' yapılmaz
            var sure = dr !== 'hazir' && H.durum(yid) !== 'yedek';
            kayit(sonra, tut, dr === 'hazir' ? null : sure ? 'kabuk:sure' : 'yedek');
            if (tut) {
              SONUC[yk] = 0;
              sonucYaz(yk, { ok: true });
              rozetBitir(yid);
              return null;
            }
            s.ozel.kod = eski.kod; s.ozel.kod_id = eski.kod_id;
            if (eski.k7 === undefined) delete s.ozel.k7; else s.ozel.k7 = eski.k7;
            if (eski.teknik === undefined) delete s.ozel.teknik; else s.ozel.teknik = eski.teknik;
            if (!sure) geriYaz(yk, 1);
            rozetBitir();
            yukle();
            return null;
          });
        }).then(null, function (e) {
          if (w.console) w.console.warn('[aivideo] kabuk tekrarı alınamadı', e && e.kod);
          kayit(null, false, String(e && e.kod || 'hata').slice(0, 40));
          birak();
          rozetBitir();
        });
      }
      /* kabuk:geri bir kez yeniden denenir (4xx/oturum hariç); yine yazılamazsa satır 'uretildi' kalır (istemci zaten eski koda döndü) */
      function geriYaz(yk, n) {
        return istek({ mod: 'sahne_sonuc', kod_id: yk, ok: false, hata: 'kabuk:geri', kabuk: kabukOf((o.P() || {}).film) }, 20000).then(null, function (e) {
          if (n > 0 && !(e && (e.kod === 'oturum' || (e.durum >= 400 && e.durum < 500)))) return new Promise(function (r) { saat(r, 2000); }).then(function () { return geriYaz(yk, n - 1); });
          return null;
        });
      }
      function sonucYaz(kid, d0) {
        if (!kodIdSayi(kid) || SONUC[kid] || !c.aiAcik()) return Promise.resolve(false);
        var hk = d0.ok ? '' : String(d0.hata || '');
        if (!d0.ok && SONUC_HATA.indexOf(hk) < 0) return Promise.resolve(false);
        SONUC[kid] = 1;
        var g = { mod: 'sahne_sonuc', kod_id: kid, ok: !!d0.ok, kabuk: kabukOf((o.P() || {}).film) };
        if (hk) g.hata = hk.slice(0, 200);
        return istek(g, 20000).then(function (r) {
          if (r && r.iade && sayi(r.iade.kredi)) {
            iade(r.iade.kredi);
            var P = o.P(), ad = yaraticiFilm(P && P.film) ? T('sade', 'plain') : T('şablonla', 'with a template');   // F11d [7]
            duyur(T('Bu sahne ' + ad + ' çizildi; ' + r.iade.kredi + ' kredi iade edildi.', 'This scene was drawn ' + ad + '; ' + r.iade.kredi + ' credits refunded.'));
          }
          return true;
        }, function () { SONUC[kid] = 0; return false; });
      }
      /* F11c §3.2 [D#14]: kodun kendisinden doğan host hatası → önce sahne_sonuc ok:false (sunucu onceki_kod_id'yi durum='hata' ile doğrular),
         sonra sahne başına 1 kez tekrar:true + onceki_hata (HOST_HATA) + onceki_kod_id. İkinci hatada yalnız o sahne yedekte kalır. */
      function hataTekrar(P, f0, x, s, kid, d0) {
        var hk = String(d0.hata || ''), k = si(s.ozel, x.i), an = P.id + '|' + k;
        if (d0.ok || SONUC_HATA.indexOf(hk) < 0 || !kodIdSayi(kid) || OTO[an] || !c.aiAcik()) return;
        OTO[an] = 1;
        sonucYaz(kid, d0).then(function () {
          var g = { mod: 'sahne', kabuk: kabukOf(f0), proje_id: P.id, sahne_i: k, tekrar: true, onceki_kod_id: kid };
          if (HOST_HATA[hk]) g.onceki_hata = HOST_HATA[hk];
          return istek(g, SAHNE_MS);
        }).then(function (z) {
          if (!z) return;
          if (z.iade && sayi(z.iade.kredi)) iade(z.iade.kredi);
          var P1 = o.P();
          if (!P1 || P1.film !== f0 || f0.sahneler[x.i] !== s || !s.ozel) return;
          if (z.ok && kodYaz(s.ozel, z, k)) yukle();
        }, function (e) { if (w.console) w.console.warn('[aivideo] sahne tekrarı alınamadı', e && e.kod); });
      }
      /* F11c §3.3: havuz tembel — yukle() yalnız ilk sahnelerin sonucunu döndürür; kalanlar hazir/yedek olayıyla gelir.
         Hepsi tek yoldan işlenir; SONUC/OTO aynı kod_id'nin ikinci kez yazılmasını önler. */
      function isle(a, id, d0) {
        var P1 = o.P();
        if (!a || !o.oy() || !P1 || P1.film !== a.f0) return;
        var j = a.harita[id];
        if (j === undefined) return;
        var x = a.l[j], s = a.f0.sahneler[x.i], kid = s && s.ozel && s.ozel.kod_id;
        if (kid !== a.kidler[j]) return;
        if (!d0.ok && s && s.ozel && !OTO[P1.id + '|' + si(s.ozel, x.i)] && SONUC_HATA.indexOf(String(d0.hata || '')) >= 0) hataTekrar(P1, a.f0, x, s, kid, d0);
        else sonucYaz(kid, d0);
      }
      function yukle() {
        var P = o.P();
        if (!H || !o.oy() || !P) return;
        var l = H.sahnelerYap(P.film, { fps: c.FPS }), ol = c.M.olcuSec(P.oran), pr, k, ack = null;
        try { pr = H.projeYap(P.film, { w: ol.w, h: ol.h, fps: c.FPS }); k = JSON.stringify([pr, l]); if (kabukOf(P.film) === 7) { k += '|k7'; ack = { proje: pr, kabuk: 7 }; } } catch (e) { return; }
        if (k === anahtar) return;
        var ilk = !anahtar;
        IZ = {};
        anahtar = k;
        if (ilk && !l.length) return;
        if (!abone.length) abone = [
          H.on('kare', function (e) { izle(e); tazele(); }),
          H.on('hazir', function (e) { durum[e.id] = 'hazir'; notYaz(e.id, false); isle(son0, e.id, { ok: true }); tazele(); }),
          H.on('yedek', function (e) { durum[e.id] = 'yedek'; notYaz(e.id, true); isle(son0, e.id, { ok: false, hata: e.neden }); tazele(); })];
        var f0 = P.film;
        /* F11c: yüklenen kodun kod_id'si yükleme anında alınır; yanıt gelene dek sahne yeni kod aldıysa eski sonuç yeni koda yazılmaz */
        var kidler = l.map(function (x) { var s = f0.sahneler[x.i]; return s && s.ozel ? s.ozel.kod_id : null; }), harita = {};
        l.forEach(function (x, j) { harita[x.id] = j; });
        var a0 = son0 = { f0: f0, l: l, kidler: kidler, harita: harita };
        durum = {};
        return H.ac(ack || { proje: pr }).then(function () { return H.yukle(l); }).then(function (r) {
          var P1 = o.P();
          if (!o.oy() || !P1 || P1.film !== f0 || !r) return;
          l.forEach(function (x) {
            var d0 = r[x.id];
            if (!d0) return;
            durum[x.id] = d0.ok ? 'hazir' : 'yedek';
            notYaz(x.id, !d0.ok);
            isle(a0, x.id, d0);
          });
          tazele();
        }, function () { l.forEach(function (x) { durum[x.id] = 'yedek'; notYaz(x.id, true); }); });
      }
      function kapat() {
        clearTimeout(z);
        abone.forEach(function (f) { try { f(); } catch (e) { if (w.console) w.console.warn('[aivideo] kabuk aboneliği kapanamadı', e); } });
        abone = [];
        if (H && anahtar) try { H.kapat(); } catch (e) { if (w.console) w.console.warn('[aivideo] kabuk kapanamadı', e); }
        anahtar = ''; son0 = null;
      }
      return { yukle: yukle, kapat: kapat, sonra: function () { clearTimeout(z); z = setTimeout(yukle, 400); }, durum: function (id) { return durum[id]; } };
    }

    /* ---------- sahne kartı: Özel rozeti + yedek notu (Bu sahneyi yeniden üret / Şablonla bırak).
       o = {s, i, P(), durum(id), guncelle(fn, yapi), yenile(), VARS} ---------- */
    function kart(o) {
      /* F11d [7]: yaratıcı filmde yedek sahne sade çizilir: rozet Sade, not ve düğme yedek_tur/şablon dilini kullanmaz */
      var s = o.s, i = o.i, P0 = o.P(), yar = yaraticiFilm(P0 && P0.film), oid = c.S.ozelId(s, i), yedek = !s.ozel.kod || o.durum(oid) === 'yedek';
      var ob = el('div', 'av-ozel'), rz = el('span', 'av-ozel-rozet', rozetMetin(yedek, yar));
      rz.title = s.ozel.teknik || '';
      rz.setAttribute('data-ozel-rozet', oid);
      ob.appendChild(rz);
      var on = el('div', 'av-ozel-yedek'), onm = el('p', 'ipucu', yar ? sadeNot() : T('Bu sahne şablonla çizildi.', 'This scene was drawn with a template.'));
      onm.setAttribute('aria-live', 'polite');
      on.setAttribute('data-ozel-id', oid);
      on.hidden = !yedek;
      on.appendChild(onm);
      var yen = c.dugme(T('Bu sahneyi yeniden üret', 'Regenerate this scene'), 'btn-cizgi btn-kucuk av-ai', null);
      var bir = yar ? c.dugme(T('Sade bırak', 'Keep plain'), 'btn-cizgi btn-kucuk', function () {
        /* sahne özel kalır (film yaratıcı kipten çıkmaz), yalnız düşen kod silinir: motor sahneyi sade çizer */
        o.guncelle(function (x) { if (x.ozel) { delete x.ozel.kod; delete x.ozel.k7; } }, 'tur');
      }) : c.dugme(T('Şablonla bırak', 'Keep template'), 'btn-cizgi btn-kucuk', function () {
        o.guncelle(function (x) {
          x.tur = x.ozel && x.ozel.yedek_tur || 'kinetic';
          delete x.ozel;
          if (o.VARS[x.tur] && x.tur !== 'kinetic' && !x.grafik && !x.dugumler && !x.kartlar) Object.assign(x, o.VARS[x.tur](x));
        }, 'tur');
      });
      if (yar && !s.ozel.kod) bir.hidden = true;   // kodu zaten yok: sahne sade; yalnız yeniden üretme kalır
      yen.setAttribute('data-k', 'ozel-yeniden');
      if (!c.aiAcik()) yen.setAttribute('aria-disabled', 'true');
      yen.addEventListener('click', function () {
        if (!c.aiAcik() || yen.getAttribute('aria-busy') === 'true') return;
        var P = o.P(), f0 = P.film, s0 = f0.sahneler[i], k = si(s0 && s0.ozel, i);
        yen.setAttribute('aria-busy', 'true');
        onm.textContent = ilerleMetin(0, 1);
        duyur(onm.textContent);
        istek({ mod: 'sahne', kabuk: kabukOf(f0), proje_id: P.id, sahne_i: k, tekrar: true }, 70000).then(function (z) {
          yen.removeAttribute('aria-busy');
          if (z.iade && sayi(z.iade.kredi)) iade(z.iade.kredi);
          var P1 = o.P();
          if (!P1 || P1.film !== f0 || f0.sahneler[i] !== s0) return;
          if (z.ok && kodYaz(s0.ozel, z, k)) { onm.textContent = ilerleMetin(1, 1); o.yenile(); duyur(T('Sahne ' + (i + 1) + ' yeniden üretildi.', 'Scene ' + (i + 1) + ' regenerated.')); return; }
          onm.textContent = yogun(z) ? c.HATA.busy[c.EN ? 1 : 0] : yar ? sadeNot() : sablonNot(1);
          duyur(onm.textContent);
        }, function (e) { yen.removeAttribute('aria-busy'); onm.textContent = c.hataYazi(e); duyur(onm.textContent); });
      });
      on.appendChild(yen);
      on.appendChild(bir);
      ob.appendChild(on);
      return ob;
    }

    return { K: function () { return KREDI; }, ayarla: ayarla, yanit: yanit, iade: iade, oku: oku, istek: istek, si: si, kodYaz: kodYaz,
      kip: kip, isaretle: isaretle, kodlar: kodlar, iptal: iptal, onizleme: onizleme, kart: kart,
      rozetMetin: rozetMetin, yaraticiFilm: yaraticiFilm, kabuk: KABUK, k7Acik: k7Acik, kabukOf: kabukOf };
  }

  return { kur: kur, kodIdSayi: kodIdSayi, SONUC_HATA: SONUC_HATA, HOST_HATA: HOST_HATA, HATA_KODU: HATA_KODU, ESZAMANLI: ESZAMANLI, ILK_TEK: ILK_TEK };
});
