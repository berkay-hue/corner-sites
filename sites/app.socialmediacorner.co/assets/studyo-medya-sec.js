/* studyo-medya-sec.js — Yayın kuyruğu medya seçici (m5).
   window.Studyo.medyaSec = { ac(o), ekOku(id), hazirla(kayit, o), dosyaTur(mime) }
   Üç sekmeli kit modalı (ck-modal + ck-sekmeler); K6 (m2): o.kutuphane === true (çağıran kutDurum()===true ise verir) ve
   o.varlikListe + o.yayinVarlik varsa 4. sekme "Kütüphanem": varlık listesi varlik.js'ten (o.varlikListe → GET /app/varlik
   yanıtı; uygunluk/neden window.smcVarlikYayin.durum/neden), seçilen varlık o.yayinVarlik(id) → POST /app/varlik/:id/yayin
   ile media_url olur (dosya yüklenmez). Kapı kapalıysa sekme ve panel hiç kurulmaz: DOM eski üç sekmeyle aynı.
   m3: Kütüphanem sayfalı (o.varlikListe(once) → {varliklar, sonraki}; "Daha fazla göster", uygun öğesiz sayfa atlanır). Liste ya da
   yayin yanıtı bayrak kapalı derse (liste 404 / res.data.error 'kutuphane_kapali') nötr metin, kütüphane seçimleri düşer, kapı kapanır.
     · Stüdyoda üretilenler: bu tarayıcıdaki IndexedDB 'smc-ek' › 'dosya' kayıtları (yalnız okunur; sürüm 1, YÜKSELTİLMEZ,
       süpürme/silme yok — o iş studyo-linkedin.js'te). Kayıt bu hesabın değilse (sahip farklı) gösterilmez.
     · İçerik geçmişi: o.gecmis() → [{url,type,ad}] (çağıran /app/drafts + /publish/jobs'tan derler, tekilleştirir).
     · Bilgisayarından yükle: etiketli input[type=file]; JPEG/PNG/MP4/WebM/PDF, en çok 25 MB.
   Seçilen dosyalar o.yukle(blob, mime) → Promise<{status,data}> ile POST /publish/media'ya gider; sonuç
   o.sec([{url, type:'image'|'video'|'pdf', ad, sayfa?}]). Kanal/biçime uymayan öğe o.izin({tur,mime,adet,kaynak}) → '' | gerekçe
   ile pasif olur ve gerekçe yanında yazılır. o.jpeg: Instagram için PNG/WebP görseller JPEG'e çevrilir (LinkedIn PNG alır).
   o.coklu: 2–10 (o.min/o.max) öğe seçilir; seçim sırası = gönderi sırası. İlerleme ve hata modal içindeki canlı bölgelerde.
   m4–m5 (ykux15, A-2.2): seçim yokken "Ekle" aria-disabled ve sayaç her kipte görünür ("0 seçili · önce bir öğe seç"; gövdenin sonunda,
     Ekle'nin aria-describedby'ı). Boş sekme kit ck-durum (ikon dairesi, başlık, cümle) + tek ikincil eylem "Bilgisayarından yükle"
     (yükleme açıkken; sekmeyi değiştirir, odak dosya alanına). Stüdyo IndexedDB'den gelince hemen çizilir; varsayılan açılışta (o.sekme
     yok ya da 'studyo') Stüdyo boşsa sırayla İçerik geçmişi, sonra Kütüphanem (kapı açıksa) yüklenir ve seçilebilir öğesi olan ilk sekme
     seçilir; kullanıcı bu arada sekme değiştirdiyse ya da Stüdyo panelinde odaklıysa dokunulmaz. Seçim kit gibi: aria-selected + tabindex
     + hidden + sekmeyi görünür alana kaydırma (390/320'de liste yatay kayar, taşan kenar kit data-tasma ile solar; sekme solma payının
     dışına alınır).
   Kurallar: metin yalnız textContent; satır içi stil yok; sunucu gövdesi ekrana yazılmaz (o.hataMetni(res) ile genel metin). */
(function () {
  'use strict';

  var W = window, d = document;
  var EN = /^en/i.test(d.documentElement.getAttribute('lang') || '');
  function L(tr, en) { return EN ? en : tr; }

  var EK_DB = 'smc-ek', EK_DEPO = 'dosya', EK_KARE = 30, EK_ID = /^ek-[a-z0-9-]{6,40}$/;
  var MAX_BAYT = 25000000; // publish-media.js MEDIA_MAX ile aynı (ondalık 25 MB)
  var KABUL = 'image/jpeg,image/png,video/mp4,video/webm,application/pdf';
  var TUR = { 'image/jpeg': 'image', 'image/png': 'image', 'video/mp4': 'video', 'video/webm': 'video', 'application/pdf': 'pdf' };
  var TUR_AD = { image: L('Görsel', 'Image'), video: L('Video', 'Video'), pdf: L('PDF belge', 'PDF document') };
  // CSP img-src: 'self' data: blob: images.pexels.com — başka https görseli <img> ile gösterilmez (ad + simge)
  var IMG_IZINLI = /^https:\/\/images\.pexels\.com\//;

  function dosyaTur(mime) {
    var m = String(mime || '').split(';')[0].trim();
    if (TUR[m]) return TUR[m];
    if (/^image\//.test(m)) return 'image';
    if (/^video\//.test(m)) return 'video';
    return '';
  }

  /* ---- DOM ---- */
  function h(tag, attrs, kids) {
    var el = d.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className = v;
      else if (k === 'disabled' || k === 'multiple' || k === 'muted') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    (Array.isArray(kids) ? kids : kids == null ? [] : [kids]).forEach(function (c) {
      if (c == null || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? d.createTextNode(String(c)) : c);
    });
    return el;
  }
  function bosalt(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  var SIMGE = {
    video: [['rect', { x: '3', y: '5', width: '18', height: '14', rx: '2' }], ['path', { d: 'm10 9 5 3-5 3z' }]],
    pdf: [['path', { d: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z' }], ['path', { d: 'M14 3v5h5M9 13h6M9 17h6' }]],
    image: [['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }], ['circle', { cx: '9', cy: '10', r: '2' }], ['path', { d: 'm21 16-5-5-9 9' }]],
    karusel: [['rect', { x: '7', y: '3', width: '14', height: '14', rx: '2' }], ['path', { d: 'M3 8v11a2 2 0 0 0 2 2h11' }]],
    gecmis: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7v5l3 2' }]]
  };
  function simge(ad) {
    var NS = 'http://www.w3.org/2000/svg', v = d.createElementNS(NS, 'svg');
    v.setAttribute('class', 'ikon'); v.setAttribute('viewBox', '0 0 24 24');
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('focusable', 'false');
    (SIMGE[ad] || SIMGE.image).forEach(function (p) {
      var e2 = d.createElementNS(NS, p[0]);
      Object.keys(p[1]).forEach(function (k) { e2.setAttribute(k, p[1][k]); });
      v.appendChild(e2);
    });
    return v;
  }
  function boyutMetin(b) {
    b = Number(b) || 0;
    if (!b) return '';
    if (b < 1048576) return Math.max(1, Math.round(b / 1024)) + ' KB';
    var mb = Math.round(b / 104857.6) / 10;
    return (EN ? String(mb) : String(mb).replace('.', ',')) + ' MB';
  }
  function urlAd(u) {
    try { var p = new URL(u).pathname.split('/'); return decodeURIComponent(p[p.length - 1] || '') || u; } catch (x) { return String(u || ''); }
  }

  /* ---- IndexedDB 'smc-ek' (yalnız okunur; sürüm 1 sabit) ---- */
  function ekDb() {
    return new Promise(function (ok, red) {
      var r;
      try { r = indexedDB.open(EK_DB, 1); } catch (x) { red(x); return; }
      r.onupgradeneeded = function () { var db = r.result; if (!db.objectStoreNames.contains(EK_DEPO)) db.createObjectStore(EK_DEPO, { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { red(r.error || new Error('idb')); };
      r.onblocked = function () { red(new Error('idb_blocked')); };
    });
  }
  function ekIs(fn) {
    return ekDb().then(function (db) {
      return new Promise(function (ok, red) {
        var son, tx;
        try { tx = db.transaction(EK_DEPO, 'readonly'); var q = fn(tx.objectStore(EK_DEPO)); if (q) q.onsuccess = function () { son = q.result; }; } catch (x) { db.close(); red(x); return; }
        tx.oncomplete = function () { db.close(); ok(son); };
        tx.onerror = tx.onabort = function () { db.close(); red(tx.error || new Error('idb_tx')); };
      });
    });
  }
  function ekSahip() { try { return W.localStorage.getItem('smc-yerel-sahip') || ''; } catch (x) { return ''; } }
  function ekBenim(k) { return !k.sahip || k.sahip === ekSahip(); }
  function ekGecerli(k) {
    if (!k || typeof k !== 'object' || typeof k.id !== 'string' || !EK_ID.test(k.id) || typeof k.ts !== 'number') return false;
    if (k.tur === 'karusel') return Array.isArray(k.kareler) && k.kareler.length > 0 && k.kareler.length <= EK_KARE && k.kareler.every(function (b) { return b instanceof Blob; });
    return (k.tur === 'video' || k.tur === 'belge' || k.tur === 'gorsel') && k.dosya instanceof Blob;
  }
  function ekOku(id) {
    if (typeof id !== 'string' || !EK_ID.test(id) || !W.indexedDB) return Promise.resolve(null);
    return ekIs(function (s) { return s.get(id); }).then(function (k) { return ekGecerli(k) && ekBenim(k) ? k : null; }, function () { return null; });
  }
  function ekHepsi() {
    if (!W.indexedDB) return Promise.resolve([]);
    return ekIs(function (s) { return s.getAll(); }).then(function (a) {
      return (a || []).filter(function (k) { return ekGecerli(k) && ekBenim(k); }).sort(function (x, y) { return y.ts - x.ts; });
    }, function () { return []; });
  }
  /* Kayıt → aday(lar). Karusel kaydı tek aday: seçilince kareleri sırayla öğe olur. */
  function kayitAday(k) {
    var ad = String(k.ad || '').slice(0, 120) || L('Stüdyo dosyası', 'Studio file');
    if (k.tur === 'karusel') {
      return { anahtar: 'ek:' + k.id, kaynak: 'studyo', tur: 'image', adet: k.kareler.length, ad: ad, parcalar: k.kareler.map(function (b, i) {
        return { blob: b, mime: b.type || 'image/png', ad: ad + ' · ' + (i + 1) };
      }), boyut: k.boyut, onizBlob: k.kareler[0] };
    }
    var mime = (k.dosya && k.dosya.type) || k.mime || '';
    var tur = k.tur === 'belge' ? 'pdf' : k.tur === 'video' ? 'video' : 'image';
    return { anahtar: 'ek:' + k.id, kaynak: 'studyo', tur: tur, adet: 1, ad: ad, sayfa: k.tur === 'belge' && k.sayfa > 0 ? k.sayfa : undefined,
      parcalar: [{ blob: k.dosya, mime: tur === 'pdf' ? 'application/pdf' : mime, ad: ad }], boyut: k.boyut || k.dosya.size, onizBlob: tur === 'pdf' ? null : k.dosya };
  }

  /* ---- Görsel dönüştürme: Instagram JPEG ister; WebP vb. her kanal için çevrilir (sunucu JPEG/PNG alır) ---- */
  function cevir(blob, hedef) {
    return new Promise(function (ok, red) {
      var u = URL.createObjectURL(blob), img = new Image();
      img.addEventListener('load', function () {
        try {
          var c = d.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          var x = c.getContext('2d');
          if (hedef === 'image/jpeg') { x.fillStyle = 'white'; x.fillRect(0, 0, c.width, c.height); } // şeffaf alan siyah olmasın
          x.drawImage(img, 0, 0);
          URL.revokeObjectURL(u);
          c.toBlob(function (b) { if (b) ok(b); else red(new Error('donusum')); }, hedef, 0.92);
        } catch (x2) { URL.revokeObjectURL(u); red(x2); }
      });
      img.addEventListener('error', function () { URL.revokeObjectURL(u); red(new Error('donusum')); });
      img.src = u;
    });
  }
  function parcaHazirla(p, o) {
    var mime = String(p.mime || p.blob.type || '').split(';')[0];
    var tur = dosyaTur(mime);
    if (tur !== 'image') return Promise.resolve({ blob: p.blob, mime: mime });
    if (mime === 'image/jpeg') return Promise.resolve({ blob: p.blob, mime: mime });
    if (mime === 'image/png' && !o.jpeg) return Promise.resolve({ blob: p.blob, mime: mime });
    var hedef = o.jpeg ? 'image/jpeg' : 'image/png';
    return cevir(p.blob, hedef).then(function (b) { return { blob: b, mime: hedef }; });
  }

  /* ---- Yükleme: parçaları sırayla gönderir; ilerleme(i, n) her parçadan önce çağrılır ---- */
  function parcalariYukle(adaylar, o, ilerleme) {
    var is = [];
    adaylar.forEach(function (a) {
      if (a.url) { is.push({ hazir: { url: a.url, type: a.tur, ad: a.ad } }); return; }
      if (a.varlikId) { is.push({ varlik: a }); return; }
      a.parcalar.forEach(function (p) { is.push({ p: p, tur: a.tur, sayfa: a.sayfa }); });
    });
    var sonuc = [], i = 0, yuklenecek = is.filter(function (x) { return !x.hazir; }).length, sira = 0;
    function adim() {
      if (i >= is.length) return Promise.resolve({ ok: true, sonuc: sonuc });
      var x = is[i++];
      if (x.hazir) { sonuc.push(x.hazir); return adim(); }
      sira++;
      if (ilerleme) ilerleme(sira, yuklenecek);
      if (x.varlik) {
        // Kütüphane: dosya yüklenmez; sunucu varlığı yayın deposuna kopyalar, /publish/media ile aynı {url,type,size} döner
        if (typeof o.yayinVarlik !== 'function') return Promise.resolve({ ok: false, kod: 'kutuphane', tur: x.varlik.tur });
        return Promise.resolve(o.yayinVarlik(x.varlik.varlikId)).then(function (r) {
          if (!r || !r.ok || typeof r.url !== 'string' || !/^https:\/\//.test(r.url)) return { ok: false, kod: 'kutuphane', res: r && r.res, tur: x.varlik.tur };
          sonuc.push({ url: r.url, type: dosyaTur(r.type) || x.varlik.tur, ad: x.varlik.ad });
          return null;
        }, function () { return { ok: false, kod: 'kutuphane', res: { status: 0, data: { ok: false, error: 'network' } }, tur: x.varlik.tur }; })
          .then(function (r) { return r || adim(); });
      }
      return parcaHazirla(x.p, o).then(function (hz) {
        if (!TUR[hz.mime]) return { ok: false, kod: 'media_type' };
        if (hz.blob.size > MAX_BAYT) return { ok: false, kod: 'size' };
        if (!hz.blob.size) return { ok: false, kod: 'empty' };
        return o.yukle(hz.blob, hz.mime).then(function (res) {
          var v = res && res.data;
          if (!res || res.status < 200 || res.status >= 300 || !v || v.ok === false || typeof v.url !== 'string' || !/^https:\/\//.test(v.url)) {
            return { ok: false, res: res, kod: (v && typeof v.error === 'string' && v.error) || (res && res.status === 503 ? 'not_ready' : 'server') };
          }
          var s = { url: v.url, type: x.tur === 'pdf' ? 'pdf' : dosyaTur(v.type || hz.mime) || x.tur, ad: x.p.ad };
          if (x.tur === 'pdf' && x.sayfa) s.sayfa = x.sayfa;
          sonuc.push(s);
          return null;
        });
      }, function () { return { ok: false, kod: 'donusum' }; }).then(function (r) { return r || adim(); });
    }
    return adim();
  }
  /* Kayıttan doğrudan (?ek=): o = {jpeg, yukle, ilerleme} → {ok, sonuc|kod,res} */
  function hazirla(kayit, o) {
    if (!ekGecerli(kayit)) return Promise.resolve({ ok: false, kod: 'ek_yok' });
    return parcalariYukle([kayitAday(kayit)], o || {}, o && o.ilerleme);
  }

  /* ---- Modal ---- */
  var sayac = 0, acikDlg = null;
  var YEREL_HATA = {
    size: L('Dosya 25 MB’den büyük. Daha küçük bir dosya seç.', 'The file is larger than 25 MB. Choose a smaller file.'),
    media_type: L('Bu dosya türü yüklenemez. JPEG, PNG, MP4, WebM ya da PDF seç.', 'This file type can’t be uploaded. Choose JPEG, PNG, MP4, WebM or PDF.'),
    empty: L('Dosya boş görünüyor. Başka bir dosya seç.', 'The file looks empty. Choose another file.'),
    donusum: L('Görsel JPEG’e çevrilemedi. Başka bir görsel seç.', 'The image could not be converted to JPEG. Choose another image.'),
    not_ready: L('Yükleme şu an kapalı; bağlantı yapıştır ya da geçmişten seç.', 'Uploading is off right now; paste a link or pick from history.')
  };

  function ac(o) {
    o = o || {};
    if (acikDlg && acikDlg.open) { try { acikDlg.close('iptal'); } catch (x) { /* kapalı */ } }
    var no = (++sayac).toString(36), pre = 'ms-' + no;
    var coklu = !!o.coklu, min = coklu ? (o.min || 2) : 1, max = coklu ? (o.max || 10) : 1;
    var yukleAcik = o.yukleAcik !== false;
    var kut = o.kutuphane === true && typeof o.varlikListe === 'function' && typeof o.yayinVarlik === 'function';
    var urller = [], adaylar = {}, secili = [], mesgul = false;

    function onizUrl(b) { var u = URL.createObjectURL(b); urller.push(u); return u; }
    function gerekceBul(a) {
      if (a.vkNeden) return a.vkNeden;
      if (!a.url && !a.varlikId && !yukleAcik) return L('Yükleme şu an kapalı; bu dosya için bağlantı yapıştır.', 'Uploading is off right now; paste a link for this file.');
      if (a.boyutAsim) return YEREL_HATA.size;
      if (a.turYok) return YEREL_HATA.media_type;
      if (coklu && a.adet > max) return L('En çok ' + max + ' öğe seçilebilir; bu kayıtta ' + a.adet + ' görsel var.', 'You can pick at most ' + max + ' items; this record has ' + a.adet + ' images.');
      var g = o.izin ? o.izin({ tur: a.tur, mime: a.parcalar ? a.parcalar[0].mime : (a.mime || ''), adet: a.adet || 1, kaynak: a.kaynak, url: a.url || '' }) : '';
      return g || '';
    }

    var durum = h('p', { class: 'ms-durum', role: 'status', 'aria-live': 'polite' });
    var uyari = h('p', { class: 'ms-uyari', role: 'alert', hidden: true });
    // Not dışında bir metin yazılınca kendiliğinden geçiş notu biter (sekme değişince ilerleme metni silinmesin)
    function durumYaz(m) { otoNot = false; durum.textContent = m || ''; }
    function uyariYaz(m) { uyari.textContent = m || ''; uyari.hidden = !m; }
    // ykux15: sayaç tek seçimde de görünür ("0 seçili"); Ekle seçim yokken (ve yükleme sürerken) aria-disabled, nedeni sayaçta.
    // Sayaç gövdenin sonunda (Ekle'nin hemen üstü; 390'da da görsel sıra = DOM sırası). Tek seçimde canlı bölge değil: seçim
    // aria-pressed ile, dosya ekleme durum satırıyla duyurulur (çift duyuru olmasın); Ekle'nin aria-describedby'ı olarak okunur.
    var sayacEl = h('p', { class: 'ms-sayac', id: pre + '-say', 'aria-live': coklu ? 'polite' : null }), ekle = null;
    function seciliSay() { return secili.reduce(function (t, k) { return t + (adaylar[k].adet || 1); }, 0); }
    function ekleDurum() {
      if (!ekle) return;
      if (mesgul || !seciliSay()) ekle.setAttribute('aria-disabled', 'true'); else ekle.removeAttribute('aria-disabled');
    }
    function sayacYaz() {
      var n = seciliSay();
      sayacEl.textContent = coklu ? L(n + ' seçili · ' + min + '–' + max + ' öğe', n + ' selected · ' + min + '–' + max + ' items')
        : n ? L(n + ' seçili', n + ' selected') : L('0 seçili · önce bir öğe seç', '0 selected · pick an item first');
      ekleDurum();
    }

    function ogeYap(a) {
      adaylar[a.anahtar] = a;
      var gid = pre + '-g-' + Object.keys(adaylar).length;
      var gerekce = gerekceBul(a);
      var oniz;
      if (a.onizBlob && a.tur === 'image') oniz = h('img', { class: 'ms-oniz', src: onizUrl(a.onizBlob), alt: '', loading: 'lazy', decoding: 'async' });
      else if (a.onizBlob && a.tur === 'video') oniz = h('video', { class: 'ms-oniz', src: onizUrl(a.onizBlob), preload: 'metadata', muted: true, playsinline: true, 'aria-hidden': 'true', tabindex: '-1' });
      else if (a.url && a.tur === 'image' && IMG_IZINLI.test(a.url)) oniz = h('img', { class: 'ms-oniz', src: a.url, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
      else oniz = h('span', { class: 'ms-oniz ms-oniz-simge', 'aria-hidden': 'true' }, simge(a.adet > 1 ? 'karusel' : a.tur));
      if (a.varlikId && a.kucuk && o.varlikResim) {
        // Küçük resim varlik.js önbelleğinden (blob:, sahibi varlik.js; burada bırakılmaz). Gelene dek simge kalır.
        var yer = oniz;
        Promise.resolve(o.varlikResim(a.varlikId)).then(function (u) {
          if (typeof u !== 'string' || !/^blob:/.test(u) || !yer.parentNode) return;
          yer.parentNode.replaceChild(h('img', { class: 'ms-oniz', src: u, alt: '', decoding: 'async' }), yer);
        }, function () { /* simge kalır */ });
      }
      var bilgi = [TUR_AD[a.tur] || ''];
      if (a.adet > 1) bilgi.push(L(a.adet + ' görsel', a.adet + ' images'));
      if (a.sayfa) bilgi.push(L(a.sayfa + ' sayfa', a.sayfa + (a.sayfa === 1 ? ' page' : ' pages')));
      var bt = boyutMetin(a.boyut); if (bt) bilgi.push(bt);
      var btn = h('button', { type: 'button', class: 'ms-oge', 'data-anahtar': a.anahtar, 'aria-pressed': 'false',
        'aria-disabled': gerekce ? 'true' : null, 'aria-describedby': gerekce ? gid : null }, [
        oniz,
        h('span', { class: 'ms-oge-yazi' }, [
          h('span', { class: 'ms-oge-ad', text: a.ad }),
          h('span', { class: 'ms-oge-bilgi', text: bilgi.join(' · ') }),
          gerekce ? h('span', { class: 'ms-oge-neden', id: gid, text: gerekce }) : null
        ]),
        h('span', { class: 'ms-sira', 'aria-hidden': 'true' })
      ]);
      return h('li', null, btn);
    }
    function isaretle() {
      Array.prototype.forEach.call(dlg.querySelectorAll('.ms-oge'), function (b) {
        var i = secili.indexOf(b.getAttribute('data-anahtar'));
        b.setAttribute('aria-pressed', i >= 0 ? 'true' : 'false');
        var s = b.querySelector('.ms-sira');
        if (s) s.textContent = coklu && i >= 0 ? String(i + 1) : '';
      });
      sayacYaz();
    }
    function sec(btn) {
      if (mesgul) return;
      var k = btn.getAttribute('data-anahtar'), a = adaylar[k];
      if (!a) return;
      if (btn.getAttribute('aria-disabled') === 'true') { uyariYaz(gerekceBul(a)); return; }
      uyariYaz('');
      var i = secili.indexOf(k);
      if (!coklu) { secili = i >= 0 ? [] : [k]; isaretle(); return; }
      if (i >= 0) { secili.splice(i, 1); isaretle(); durumYaz(L(a.ad + ' seçimden çıktı.', a.ad + ' removed from selection.')); return; }
      var n = secili.reduce(function (t, x) { return t + (adaylar[x].adet || 1); }, 0);
      if (n + (a.adet || 1) > max) { uyariYaz(L('En çok ' + max + ' öğe seçilebilir.', 'You can pick at most ' + max + ' items.')); return; }
      secili.push(k); isaretle();
      durumYaz(L(a.ad + ' seçildi, sıra ' + secili.length + '.', a.ad + ' selected, position ' + secili.length + '.'));
    }

    /* Sekmeler */
    var SEKME = [
      ['studyo', L('Stüdyoda üretilenler', 'Made in Studio')],
      ['gecmis', L('İçerik geçmişi', 'Content history')],
      ['yukle', L('Bilgisayarından yükle', 'Upload from device')]
    ];
    if (kut) SEKME.push(['kutuphane', L('Kütüphanem', 'My library')]);
    var ilk = o.sekme && SEKME.some(function (s) { return s[0] === o.sekme; }) ? o.sekme : 'studyo';
    var panel = {}, sekmeEl = {}, sekmeAd = {}, liste = h('div', { class: 'ck-sekmeler__liste', role: 'tablist', 'aria-label': L('Medya kaynağı', 'Media source') });
    SEKME.forEach(function (s) {
      var pid = pre + '-p-' + s[0];
      sekmeAd[s[0]] = s[1];
      liste.appendChild(sekmeEl[s[0]] = h('button', { type: 'button', class: 'ck-sekme', role: 'tab', id: pre + '-t-' + s[0], 'aria-controls': pid,
        'aria-selected': s[0] === ilk ? 'true' : 'false', tabindex: s[0] === ilk ? '0' : '-1', text: s[1] }));
      panel[s[0]] = h('div', { class: 'ck-sekme-panel ms-panel', role: 'tabpanel', id: pid, 'aria-labelledby': pre + '-t-' + s[0], tabindex: '0', hidden: s[0] !== ilk });
    });
    // ykux15: varsayılan açılışta Stüdyo boşsa ilk dolu sekme seçilir; kullanıcı sekme değiştirdiyse (elle) kendiliğinden geçiş olmaz
    var otoSec = ilk === 'studyo', elle = false, otoNot = false;
    function seciliSekme() {
      for (var i = 0; i < SEKME.length; i++) if (sekmeEl[SEKME[i][0]].getAttribute('aria-selected') === 'true') return SEKME[i][0];
      return '';
    }
    // Kit ck-sekmeler etkin() ile aynı: aria-selected + roving tabindex + panel hidden + sekme görünür alana (390'da yatay kaydırma)
    function sekmeGec(ad, odakla) {
      var t = sekmeEl[ad];
      if (!t) return;
      SEKME.forEach(function (s) {
        var bu = s[0] === ad;
        sekmeEl[s[0]].setAttribute('aria-selected', bu ? 'true' : 'false');
        sekmeEl[s[0]].tabIndex = bu ? 0 : -1;
        panel[s[0]].hidden = !bu;
      });
      if (odakla) { try { t.focus(); } catch (x) { /* yok */ } }
      if (t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) { /* eski tarayıcı */ } }
      sekmeKaydir(t);
      if (ad === 'gecmis') gecmisYukle();
      if (ad === 'kutuphane') kutYukle();
    }
    // Seçili sekme yatay listede görünür alana gelir; kit taşan kenarı 40 px solduğu için (data-tasma maskesi) o pay da
    // açılır: 320'de "İçerik geçmişi" maskenin altında kalmasın. Liste taşmıyorsa kaydırma yok.
    var SOLMA = 40;
    function sekmeKaydir(t) {
      if (!liste.getBoundingClientRect || !t.getBoundingClientRect || !(liste.scrollWidth > liste.clientWidth)) return;
      var lr = liste.getBoundingClientRect(), tr = t.getBoundingClientRect();
      var pay = Math.max(0, Math.min(SOLMA, (lr.width - tr.width) / 2));
      var sag = tr.right - (lr.right - pay), sol = (lr.left + pay) - tr.left;
      if (sag > 0) liste.scrollLeft += sag; else if (sol > 0) liste.scrollLeft -= sol;
    }
    function elleGecti() {
      elle = true;
      if (otoNot) { otoNot = false; durumYaz(''); }
    }
    // Boş sekmenin tek eylemi: Bilgisayarından yükle sekmesine geçer, odak dosya alanına (yoksa sekmeye)
    function yukleyeGec() {
      elleGecti();
      sekmeGec('yukle', false);
      var inp = panel.yukle.querySelector('.ms-dosya');
      try { (inp || sekmeEl.yukle).focus(); } catch (x) { /* yok */ }
    }
    var BOS = {
      studyo: { ikon: 'image', baslik: L('Bu tarayıcıda Stüdyo dosyası yok', 'No Studio files in this browser'),
        metin: L('Kısa video, Görsel ve karusel ya da LinkedIn gönderisi sayfasında ürettiğin video, karusel ve PDF’ler burada görünür.', 'Videos, carousels and PDFs you make on the Short video, Images & carousels or LinkedIn post page show up here.') },
      gecmis: { ikon: 'gecmis', baslik: L('İçerik geçmişinde medya yok', 'No media in your content history'),
        metin: L('Görsel ya da video içeren taslakların burada listelenir.', 'Drafts with images or videos are listed here.') },
      kutuphane: { ikon: 'karusel', baslik: L('Kütüphanende yayınlanabilir dosya yok', 'No publishable files in your library'),
        metin: L('Kütüphane sayfasına yüklediğin görsel, logo ve videolar burada listelenir.', 'Images, logos and videos you upload on the Library page are listed here.') }
    };
    // Kit ck-durum (boş): ikon dairesi + başlık + cümle + tek ikincil eylem (dolgulu düğme yok); yükleme kapalıysa eylem yok
    function bosDurum(ad) {
      var b = BOS[ad], eylem = null;
      if (yukleAcik) {
        var btn = h('button', { type: 'button', class: 'ck-btn ck-btn--b ck-btn--ikincil ms-bos-eylem', text: sekmeAd.yukle });
        btn.addEventListener('click', yukleyeGec);
        eylem = h('div', { class: 'ck-durum__eylem' }, btn);
      }
      return h('div', { class: 'ck-durum ms-bos-durum' }, [
        h('span', { class: 'ck-durum__ikon', 'aria-hidden': 'true' }, simge(b.ikon)),
        h('h3', { class: 'ck-durum__baslik', text: b.baslik }),
        h('p', { class: 'ck-durum__metin ms-bos', text: b.metin }),
        eylem
      ]);
    }

    function listeKur(p, a, bos) {
      bosalt(p);
      if (!a.length) { p.appendChild(bosDurum(bos)); return; }
      var ul = h('ul', { class: 'ms-liste', role: 'list' });
      a.forEach(function (x) { ul.appendChild(ogeYap(x)); });
      p.appendChild(ul);
      isaretle();
    }
    // Stüdyo
    panel.studyo.appendChild(h('p', { class: 'ms-bos', text: L('Yükleniyor…', 'Loading…') }));
    ekHepsi().then(function (a) {
      var l = a.map(kayitAday);
      // Stüdyo sonucu (IndexedDB) beklemeden çizilir: boşsa boş durumu ve eylemi hemen görünür, ağ beklenmez.
      listeKur(panel.studyo, l, 'studyo');
      // Stüdyo doluysa ya da açılış başka sekmeyle istendiyse olduğu gibi; boşsa sırayla geçmiş, sonra Kütüphanem (kapı açıksa)
      // denenir ve seçilebilir öğesi olan ilk sekmeye geçilir
      if (l.length || !otoSec) return;
      Promise.resolve().then(gecmisYukle).then(function (n) {
        if (n || !kut) return n ? 'gecmis' : '';
        return kutYukle().then(function (k) { return k ? 'kutuphane' : ''; });
      }).then(null, function () { return ''; }).then(function (hedef) {
        var a2 = d.activeElement;
        // Kullanıcı sekme değiştirdiyse ya da Stüdyo panelinde bir şeye (boş durum eylemi) odaklandıysa dokunulmaz
        if (!hedef || elle || seciliSekme() !== 'studyo' || (a2 && a2 !== panel.studyo && panel.studyo.contains(a2))) return;
        sekmeGec(hedef, a2 === sekmeEl.studyo);
        durumYaz(L('Stüdyoda dosya yok; ' + sekmeAd[hedef] + ' sekmesi açıldı.', 'Nothing in Studio yet; showing ' + sekmeAd[hedef] + '.'));
        otoNot = true;
      });
    });
    // Geçmiş: söz seçilebilir (gerekçesiz) öğe sayısıyla çözülür (hata → 0; sekme yeniden açılınca yeniden dener)
    var gecmisP = null;
    function gecmisYukle() {
      if (gecmisP) return gecmisP;
      panel.gecmis.appendChild(h('p', { class: 'ms-bos', text: L('Yükleniyor…', 'Loading…') }));
      gecmisP = (o.gecmis ? o.gecmis() : Promise.resolve([])).then(function (a) {
        var gor = {}, l = [];
        (a || []).forEach(function (x, i) {
          if (!x || typeof x.url !== 'string' || !/^https:\/\//.test(x.url) || gor[x.url]) return;
          gor[x.url] = 1;
          var tur = x.type === 'video' || x.type === 'pdf' ? x.type : 'image';
          l.push({ anahtar: 'url:' + i, kaynak: 'gecmis', tur: tur, adet: 1, url: x.url, ad: String(x.ad || urlAd(x.url)).slice(0, 120),
            mime: tur === 'pdf' ? 'application/pdf' : tur === 'video' ? (/\.webm$/i.test(urlAd(x.url)) ? 'video/webm' : 'video/mp4') : '' });
        });
        listeKur(panel.gecmis, l, 'gecmis');
        return l.filter(function (x) { return !gerekceBul(x); }).length;
      }, function () {
        gecmisP = null;
        bosalt(panel.gecmis);
        panel.gecmis.appendChild(h('p', { class: 'ms-bos', text: L('İçerik geçmişi yüklenemedi. Sekmeyi yeniden açıp dene.', 'Content history could not be loaded. Reopen the tab to try again.') }));
        return 0;
      });
      return gecmisP;
    }
    // Kütüphanem (K6, m3): yalnız kut; sayfalı (kutuphane-secici.js ile aynı: liste {once: sonraki}, "Daha fazla göster").
    // Sunucu sayfası PDF ve yarım yüklemeleri de sayar; uygun öğesi olmayan sayfada bir sonrakine kendiliğinden geçilir (en çok 5).
    // Liste 404 = kütüphane bayrağı kapalı (sunucu tüm /app/varlik yollarında 404): nötr metin + kapı kapanır.
    var kutYuklendi = false, kutSonraki = null, kutGor = {}, kutUl = null, kutMesgul = false, kutKapandi = false, kutDaha = null;
    if (kut) {
      kutDaha = h('button', { type: 'button', class: 'ck-btn ck-btn--b ck-btn--ikincil ms-daha', hidden: true, text: L('Daha fazla göster', 'Show more') });
      kutDaha.addEventListener('click', function () { kutYukle(true); });
    }
    function kutMetin(m) {
      bosalt(panel.kutuphane);
      kutUl = null;
      panel.kutuphane.appendChild(h('p', { class: 'ms-bos', text: m }));
    }
    function kutKapat() {
      var VY = W.smcVarlikYayin;
      kutKapandi = true; kutSonraki = null;
      if (VY && VY.kapali) VY.kapali();
      secili = secili.filter(function (k) { return !(adaylar[k] && adaylar[k].kaynak === 'kutuphane'); });
      kutMetin(VY && VY.metin ? VY.metin('kutuphane_kapali', EN ? 'en' : 'tr') : L('Kütüphane şu an kullanılamıyor. Sayfayı yenileyip yeniden dene.', 'Your library is not available right now. Refresh the page and try again.'));
      isaretle();
    }
    function kutAday(v, VY) {
      var st = VY.durum(v);
      if (!st) return null; // PDF, yarım kalmış: listelenmez
      var id = String(v.id), mime = String(v.mime || '').toLowerCase(); // lint-izin: MIME ASCII anahtar
      if (kutGor[id]) return null;
      kutGor[id] = 1;
      var a = { anahtar: 'vk:' + id, kaynak: 'kutuphane', varlikId: id, tur: v.tur === 'video' ? 'video' : 'image', adet: 1,
        ad: String(v.ad || '').slice(0, 120) || L('Adsız dosya', 'Untitled file'), mime: mime, boyut: Number(v.boyut) || 0, kucuk: !!v.kucuk };
      if (st !== 'uygun') a.vkNeden = VY.neden(st, v, EN ? 'en' : 'tr');
      else if (o.jpeg && mime === 'image/png') a.vkNeden = L('Instagram JPEG ister; kütüphanedeki PNG doğrudan gönderilemez. Bilgisayarından yükle sekmesinden ekle (JPEG’e çevrilir).', 'Instagram needs JPEG; a PNG from the library can’t be sent as is. Add it from Upload from device (it is converted to JPEG).');
      return a;
    }
    // ykux15: söz seçilebilir (pasif olmayan) öğe sayısıyla çözülür (ilk dolu sekme seçimi için); davranış m3 ile aynı
    function kutSay() {
      return kutUl ? Array.prototype.filter.call(kutUl.querySelectorAll('.ms-oge'), function (b) { return b.getAttribute('aria-disabled') !== 'true'; }).length : 0;
    }
    function kutYukle(ek, atla) {
      if (!kut || kutKapandi) return Promise.resolve(kutSay());
      if (ek ? (kutMesgul || !kutSonraki) : (kutYuklendi && !atla)) return Promise.resolve(kutSay());
      kutYuklendi = true; kutMesgul = true;
      atla = atla || 0;
      if (!ek && !atla) { kutGor = {}; kutUl = null; kutSonraki = null; kutMetin(L('Yükleniyor…', 'Loading…')); }
      if (ek) { kutDaha.setAttribute('aria-disabled', 'true'); durumYaz(L('Yükleniyor…', 'Loading…')); }
      var oncekiSay = kutUl ? kutUl.children.length : 0;
      return Promise.resolve(o.varlikListe(ek || atla ? kutSonraki : undefined)).then(function (j) {
        kutMesgul = false;
        if (ek) { kutDaha.removeAttribute('aria-disabled'); durumYaz(''); }
        var VY = W.smcVarlikYayin;
        if (j && Number(j._s) === 404) { kutKapat(); return 0; }
        if (!VY || !j || j.ok === false || !Array.isArray(j.varliklar)) throw new Error('kutuphane');
        kutSonraki = j.sonraki != null && j.sonraki !== '' ? j.sonraki : null;
        var l = j.varliklar.map(function (v) { return kutAday(v, VY); }).filter(Boolean);
        if (l.length) {
          if (!kutUl) { bosalt(panel.kutuphane); kutUl = h('ul', { class: 'ms-liste', role: 'list' }); panel.kutuphane.appendChild(kutUl); }
          var ilkYeni = null;
          l.forEach(function (x) { var li = ogeYap(x); if (!ilkYeni) ilkYeni = li; kutUl.appendChild(li); });
          panel.kutuphane.appendChild(kutDaha);
          isaretle();
          if (ek) {
            durumYaz(L((kutUl.children.length - oncekiSay) + ' dosya daha listelendi.', (kutUl.children.length - oncekiSay) + ' more files listed.'));
            var b = ilkYeni && ilkYeni.querySelector && ilkYeni.querySelector('.ms-oge');
            if (b && b.focus) { try { b.focus(); } catch (x) { /* yok */ } }
          }
        } else if (kutSonraki && atla < 5) {
          // Bu sayfada yayınlanabilir öğe yok (PDF/yarım): sıradaki sayfaya kendiliğinden geç
          return kutYukle(ek, atla + 1);
        }
        if (!kutUl) {
          bosalt(panel.kutuphane);
          panel.kutuphane.appendChild(bosDurum('kutuphane'));
          if (kutSonraki) panel.kutuphane.appendChild(kutDaha);
        }
        kutDaha.hidden = !kutSonraki;
        return kutSay();
      }).catch(function () {
        kutMesgul = false;
        if (ek || (atla && kutUl)) {
          kutDaha.removeAttribute('aria-disabled'); durumYaz('');
          uyariYaz(L('Daha fazla dosya yüklenemedi. Yeniden dene.', 'More files could not be loaded. Try again.'));
          return kutSay();
        }
        kutYuklendi = false; kutSonraki = null;
        kutMetin(L('Kütüphane yüklenemedi. Sekmeyi yeniden açıp dene.', 'Your library could not be loaded. Reopen the tab to try again.'));
        return 0;
      });
    }
    // Yükle
    var dosyaListe = h('div', { class: 'ms-cihaz-liste' }), cihazNo = 0;
    function yukleKur() {
      bosalt(panel.yukle);
      if (!yukleAcik) {
        panel.yukle.appendChild(h('p', { class: 'bildirim bildirim-uyari ms-kapali', text: L('Yükleme şu an kapalı; bağlantı yapıştır ya da İçerik geçmişi’nden seç.', 'Uploading is off right now; paste a link or pick from Content history.') }));
        return;
      }
      var iid = pre + '-dosya', ipu = pre + '-dosya-i';
      var inp = h('input', { type: 'file', id: iid, class: 'ms-dosya', accept: KABUL, multiple: coklu, 'aria-describedby': ipu });
      inp.addEventListener('change', function () {
        var fl = Array.prototype.slice.call(inp.files || []);
        if (!fl.length) return;
        var yeni = fl.map(function (f) {
          var mime = String(f.type || '').split(';')[0], tur = dosyaTur(mime);
          var a = { anahtar: 'cihaz:' + (++cihazNo), kaynak: 'cihaz', tur: tur || 'image', adet: 1, ad: String(f.name || '').slice(0, 120) || L('Dosya', 'File'),
            parcalar: [{ blob: f, mime: mime, ad: String(f.name || '').slice(0, 120) }], boyut: f.size,
            onizBlob: tur === 'image' || tur === 'video' ? f : null, boyutAsim: f.size > MAX_BAYT, turYok: !TUR[mime] && !(tur === 'image' && o.jpeg) };
          return a;
        });
        var ul = dosyaListe.querySelector('.ms-liste');
        if (!ul) { bosalt(dosyaListe); ul = h('ul', { class: 'ms-liste', role: 'list' }); dosyaListe.appendChild(ul); }
        var eklenen = 0;
        yeni.forEach(function (a) {
          ul.appendChild(ogeYap(a));
          var b = ul.querySelector('[data-anahtar="' + a.anahtar + '"]');
          if (b && b.getAttribute('aria-disabled') !== 'true') {
            var n = secili.reduce(function (t, x) { return t + (adaylar[x].adet || 1); }, 0);
            if (!coklu) { secili = [a.anahtar]; eklenen = 1; } else if (n < max) { secili.push(a.anahtar); eklenen++; }
          }
        });
        isaretle();
        inp.value = '';
        var red = yeni.length - eklenen;
        durumYaz(L(yeni.length + ' dosya eklendi' + (eklenen ? ', ' + eklenen + ' tanesi seçildi.' : '.') + (red ? ' ' + red + ' dosya uygun değil ya da sınırı aşıyor; gerekçesi yanında yazıyor.' : ''),
          yeni.length + (yeni.length === 1 ? ' file added' : ' files added') + (eklenen ? ', ' + eklenen + ' selected.' : '.') + (red ? ' ' + red + ' not usable or over the limit; the reason is shown next to it.' : '')));
      });
      panel.yukle.appendChild(h('div', { class: 'alan ms-dosya-alan' }, [
        h('label', { for: iid, text: coklu ? L('Dosyaları seç', 'Choose files') : L('Dosya seç', 'Choose a file') }),
        inp,
        h('p', { class: 'ipucu', id: ipu, text: L('JPEG, PNG, MP4, WebM ya da PDF · en çok 25 MB. Dosya yayın sunucusuna yüklenir; günde en çok 60 dosya.', 'JPEG, PNG, MP4, WebM or PDF · up to 25 MB. The file is uploaded to the publishing server; up to 60 files a day.') })
      ]));
      panel.yukle.appendChild(dosyaListe);
    }
    yukleKur();

    /* İskelet */
    var bid = pre + '-b';
    ekle = h('button', { type: 'button', class: 'ck-btn ck-btn--b ck-btn--birincil ms-ekle', 'aria-describedby': sayacEl.id, text: coklu ? L('Seçilenleri ekle', 'Add selected') : L('Ekle', 'Add') });
    var vazgec = h('button', { type: 'button', class: 'ck-btn ck-btn--b ck-btn--ikincil', text: L('Vazgeç', 'Cancel') });
    var kapatX = h('button', { type: 'button', class: 'ck-btn ck-btn--b ck-btn--ikincil ms-kapat', 'aria-label': L('Kapat', 'Close') }, '×');
    var dlg = h('dialog', { class: 'ck-modal ms-modal', 'aria-labelledby': bid }, [
      h('form', { method: 'dialog', class: 'ck-modal__ic' }, [
        h('div', { class: 'ck-modal__bas' }, [h('h2', { class: 'ck-modal__baslik', id: bid, text: o.baslik || (coklu ? L('Medya seç (2–10 öğe)', 'Choose media (2–10 items)') : L('Medya seç', 'Choose media')) }), kapatX]),
        h('div', { class: 'ck-modal__govde ms-govde' }, [
          o.aciklama ? h('p', { class: 'ms-aciklama', text: o.aciklama }) : null,
          h('div', { class: 'ck-sekmeler ms-sekmeler' }, liste),
          panel.studyo, panel.gecmis, panel.yukle, panel.kutuphane || null,
          uyari, durum, sayacEl
        ]),
        h('div', { class: 'ck-modal__ayak' }, [vazgec, ekle])
      ])
    ]);
    sayacYaz();
    dlg.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('.ms-oge');
      if (b && dlg.contains(b)) sec(b);
    });
    dlg.addEventListener('ck-sekme', function (ev) {
      var t = ev.detail && ev.detail.sekme;
      if (t) { elleGecti(); sekmeKaydir(t); }
      if (t && t.id === pre + '-t-gecmis') gecmisYukle();
      if (t && t.id === pre + '-t-kutuphane') kutYukle();
    });
    // Esc / zemin: yükleme sürerken kapanmaz
    dlg.addEventListener('cancel', function (ev) { if (mesgul) ev.preventDefault(); });
    dlg.addEventListener('close', function () {
      urller.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (x) { /* yok */ } });
      urller = [];
      if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
      if (acikDlg === dlg) acikDlg = null;
      if (o.kapandi) o.kapandi(dlg.returnValue);
    });
    function kapat(v) { if (mesgul) return; if (dlg.open) dlg.close(v || 'iptal'); }
    vazgec.addEventListener('click', function () { kapat('iptal'); });
    kapatX.addEventListener('click', function () { kapat('iptal'); });
    ekle.addEventListener('click', function () {
      if (mesgul) return;
      var sec2 = secili.map(function (k) { return adaylar[k]; }).filter(Boolean);
      var n = sec2.reduce(function (t, a) { return t + (a.adet || 1); }, 0);
      if (!n) { uyariYaz(L('Önce bir öğe seç.', 'Pick an item first.')); return; }
      if (n < min || n > max) { uyariYaz(L(min + '–' + max + ' öğe seç; şu an ' + n + ' seçili.', 'Pick ' + min + '–' + max + ' items; ' + n + ' selected now.')); return; }
      uyariYaz('');
      mesgul = true;
      ekleDurum(); dlg.setAttribute('aria-busy', 'true');
      var yuk = sec2.some(function (a) { return !a.url; });
      if (yuk) durumYaz(L('Hazırlanıyor…', 'Preparing…'));
      parcalariYukle(sec2, { jpeg: !!o.jpeg, yukle: o.yukle, yayinVarlik: o.yayinVarlik }, function (i, top) {
        durumYaz(L('Yükleniyor: ' + i + '/' + top + '…', 'Uploading: ' + i + '/' + top + '…'));
      }).then(function (r) {
        mesgul = false;
        ekleDurum(); dlg.removeAttribute('aria-busy');
        if (!r.ok) {
          if (r.kod === 'not_ready') { yukleAcik = false; if (o.yukleKapandi) o.yukleKapandi(); yukleKur(); }
          var VYk = W.smcVarlikYayin;
          if (r.kod === 'kutuphane' && VYk && VYk.kapaliMu && VYk.kapaliMu(r.res)) kutKapat();
          var m = r.kod === 'kutuphane' ? (o.kutHata ? o.kutHata(r.res || { status: 0, data: { ok: false, error: 'network' } }, r.tur) : L('Kütüphane dosyası hazırlanamadı. Yeniden dene.', 'The library file could not be prepared. Try again.'))
            : YEREL_HATA[r.kod] && !r.res ? YEREL_HATA[r.kod] : o.hataMetni ? o.hataMetni(r.res || { status: 0, data: { ok: false, error: r.kod } }) : YEREL_HATA.media_type;
          durumYaz('');
          uyariYaz(m);
          return;
        }
        durumYaz(yuk ? L('Yüklendi.', 'Uploaded.') : '');
        var cikti = r.sonuc;
        dlg.close('tamam');
        if (o.sec) o.sec(cikti);
      }, function () {
        mesgul = false;
        ekleDurum(); dlg.removeAttribute('aria-busy');
        durumYaz('');
        uyariYaz(L('Yükleme tamamlanamadı. Bağlantını kontrol edip yeniden dene.', 'The upload could not finish. Check your connection and try again.'));
      });
    });

    d.body.appendChild(dlg);
    acikDlg = dlg;
    if (ilk === 'gecmis') gecmisYukle();
    if (ilk === 'kutuphane') kutYukle();
    var ck = W.ck;
    if (ck && ck.baslat && ck.modal) { ck.baslat(dlg); ck.modal.ac(dlg, o.tetik); }
    else {
      // Kit yüklenmediyse: sekmeleri elle bağla, yerel showModal; kapanınca odak tetiğe döner
      liste.addEventListener('click', function (ev) {
        var t = ev.target.closest('[role="tab"]');
        if (!t) return;
        elleGecti();
        sekmeGec(t.id.slice((pre + '-t-').length), false);
      });
      // Ok tuşları (kit yokken): ←/→ döngüsel, Home/End uçlar; odak ve seçim birlikte taşınır (kit ck-sekmeler ile aynı)
      liste.addEventListener('keydown', function (ev) {
        var t = ev.target.closest && ev.target.closest('[role="tab"]');
        if (!t) return;
        var ss = Array.prototype.slice.call(liste.querySelectorAll('[role="tab"]')), i = ss.indexOf(t), n = ss.length, j;
        if (ev.key === 'ArrowRight') j = (i + 1) % n; else if (ev.key === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (ev.key === 'Home') j = 0; else if (ev.key === 'End') j = n - 1; else return;
        ev.preventDefault();
        ss[j].focus(); ss[j].click();
      });
      if (o.tetik) dlg.addEventListener('close', function () { try { o.tetik.focus(); } catch (x) { /* yok */ } });
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    }
    return dlg;
  }

  W.Studyo = W.Studyo || {};
  W.Studyo.medyaSec = { ac: ac, ekOku: ekOku, hazirla: hazirla, dosyaTur: dosyaTur, MAX_BAYT: MAX_BAYT };
})();
