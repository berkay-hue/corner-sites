/* studyo-kuyruk.js — Yayın kuyruğu, Stüdyo kabuğu içinde (A9c).
   Eski yayın sayfasının (A7-3) liste/takvim, ayrıntı, kuyruğa al, onayla, iptal, yeniden dene ve "elle yayınlandı" akışı
   aynı /publish/* çağrılarıyla taşındı; tema studyo-kabuk.js'te, üst çubuk ust-hesap.js'te.
   Sayfa durumları tek tek gösterilir: #kq-yakinda (503 not_ready, yayın kapalı), #kq-acik (kuyruk). Oturum yoksa sayfayı
   giris-kapisi.js açtırmaz; istek 401 dönerse giriş sayfasına gidilir (#kq-misafir kalktı; varsa yine gösterilir).
   ?taslak=<id> (EN ?draft=<id>): Geçmiş'teki LinkedIn/Instagram taslağı kuyruk formuna doldurulur; video/karusel
   taslağının (worker gövdesi: sahne satırları + "\n\n" + açıklama) yalnız açıklaması Instagram metni olur. publish.js
   draft_id almaz, iş {rid, platform, body, media_url, media_type, run_at} ile açılır; Instagram tek görselle ya da tek
   videoyla (Reels) yayınlanır. media_type 'image'|'video': verilmezse bağlantının uzantısından çıkar (.mp4/.mov/.m4v →
   video), bağlantı yoksa hep 'image'. LinkedIn biçimi platform_opts.format ile gider (image/multi_image/video/document;
   PDF belge başlık ister, çoklu görsel 2–10 öğe); "Yok" seçilirse medya ve opts gönderilmez.
   Medya düğmeleri (studyo-medya-sec.js): stüdyo kayıtları (IndexedDB smc-ek), içerik geçmişi ya da dosya yükleme
   (POST /publish/media). ?ek=<id> stüdyodan gelen kaydı yükleyip formda seçili açar (?taslak ile birlikte de).
   K6 (f23): kutDurum()===true iken seçicide 4. sekme "Kütüphanem" (varlik.js + varlik-yayin.js ilk gerekince yüklenir; seçilen
   varlık POST /app/varlik/:id/yayin ile media_url olur). ?kutuphane=<id>: ızgaradaki "Yayınla" yanıtı (sessionStorage
   smc-kut-yayin) formda seçili açılır. Kapı kapalı/bilinmiyorsa eski üç sekmeli seçici aynen.
   f24: Kütüphanem sayfalı (kutListe(once) → liste {once}); /yayin 404'ünde liste doğrulanır (bayrak kapalıysa nötr metin).
   E5 (f25): boş kuyruk, Editör bayrağı açıkken (edAcik: smcHak.editor, yoksa sessionStorage smc-editor) videonun yolunu anlatır ve
   ikincil "Editörü aç" verir; bayrak sonradan gelirse (smc:editor) açık kutu yerinde güncellenir.
   ÖRNEK kip yalnız yerel ya da önizleme adresinde (#ornek): sahte sunucu bellekte çalışır, hiçbir ağ isteği yapılmaz.
   Kurallar: kullanıcı/sunucu metni yalnız textContent ile yazılır; satır içi stil yok. Oturum anahtarı smc-oturum yalnız
   okunur. Saatler İstanbul saatidir (GMT+3). Metin uzunluğu publish.js gibi kod noktası sayılır. */
(function () {
  'use strict';

  var root = document.documentElement;
  var EN = /^en/i.test(root.getAttribute('lang') || '');
  function L(tr, en) { return EN ? en : tr; }
  function $(s, c) { return (c || document).querySelector(s); }
  function sahip(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* ---- DOM yardımcıları (yalnız textContent ve createElement) ---- */
  function add(el, kids) {
    if (kids == null || kids === false) return el;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (k) {
      if (k == null || k === false) return;
      el.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
    });
    return el;
  }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled') el[k] = !!v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    // Faz 9 C-5: yayın/gönder/onay/sil (birincil, tehlike, submit) düğmeleri etkileşim ölçümünden hariç
    if (tag === 'button' && (el.getAttribute('type') === 'submit' || /(^| )(btn-ana|btn-tehlike|kq-tehlike-cizgi)( |$)/.test(el.className))) el.setAttribute('data-ck-perf-disla', '');
    return add(el, kids);
  }
  // ykux10: kuyruk kökü yeni görünümle boşalınca bekleyen (300 ms) iskelet çizimi iptal edilir (zamanlayıcı + sıra no); çizilmiş görünümü silmez
  function bosalt(el) { if (el === kok) { clearTimeout(yukZ); yukNo++; } while (el.firstChild) el.removeChild(el.firstChild); }
  var canli = $('#kq-canli'), duyurZ = 0;
  // Faz 12: ortak window.ckDuyur (yalnız son metin okunur); yoksa yerel #kq-canli, önceki zamanlayıcı iptal edilir
  function duyur(m) {
    if (window.ckDuyur) { window.ckDuyur(m); return; }
    if (!canli) return;
    clearTimeout(duyurZ);
    canli.textContent = '';
    duyurZ = setTimeout(function () { canli.textContent = m; }, 60);
  }
  // Faz 12: odak sayfayı kaydırmaz (ckOdak.sakin; yedek preventScroll)
  function odakla(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    var O = window.ckOdak;
    if (O && O.sakin) { O.sakin(el); return; }
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  // ykux14: doğal odaklanabilir öğeye (düğme) odak; odakla()'dan farkı tabindex eklemez (düğme Tab sırasından çıkmaz)
  function odakDugme(el) {
    if (!el) return;
    var O = window.ckOdak;
    if (O && O.sakin) { O.sakin(el); return; }
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  // ykux14: kapalı <details> içindeki alana odak verilmeden önce details açılır (ör. "Bağlantı yapıştır")
  function acikYap(el) { var d = el && el.closest ? el.closest('details') : null; if (d && !d.open) d.open = true; }

  /* ---- Sabitler ---- */
  var LIMITS = { linkedin: 3000, instagram: 2200, tiktok: 2200, youtube: 5000 }; // publish.js LIMITS ile aynı (kod noktası)
  var MAX_MEDIA = 1000, MAX_GUN = 180, PAY_MS = 5 * 60000, GUN_MS = 86400000, TZ = 3 * 3600000;
  var DURUM_AD = {
    taslak: L('Taslak', 'Draft'), onay_bekliyor: L('Onay bekliyor', 'Awaiting approval'), planlandi: L('Planlandı', 'Scheduled'),
    yayinlaniyor: L('Yayınlanıyor', 'Publishing'), yayinlandi: L('Yayınlandı', 'Published'), basarisiz: L('Başarısız', 'Failed'),
    kontrol: L('Kontrol et', 'Needs check'), iptal: L('İptal edildi', 'Cancelled')
  };
  /* ykux1 (§2-O1/O2): görünen durum. Sunucu durumu değişmez, yalnız sunum: planlandi işi işleniyorsa "Yayınlanıyor", bir denemesi
     olmadıysa "Yeniden denenecek", saati geldiyse "Sırada". Ton tek tablodan; renk tek başına anlam taşımaz (metin hep var). */
  var GORUNEN_AD = { sirada: L('Sırada', 'Queued'), yeniden: L('Yeniden denenecek', 'Retrying') };
  var DURUM_TON = {
    taslak: 'notr', onay_bekliyor: 'uyari', planlandi: 'notr', sirada: 'bilgi', yayinlaniyor: 'bilgi', yeniden: 'uyari',
    yayinlandi: 'ok', kontrol: 'uyari', basarisiz: 'hata', iptal: 'sessiz'
  };
  var TON_SINIF = { notr: 'rozet-notr', uyari: 'rozet-uyari', bilgi: 'kq-rozet-bilgi', ok: 'rozet-ok', hata: 'rozet-hata', sessiz: 'rozet-sessiz' };
  var TERMINAL = { yayinlandi: 1, basarisiz: 1, kontrol: 1, iptal: 1 };
  var DK_MS = 60000, GECIS_MS = 10 * DK_MS;
  var KANAL = { linkedin: 'LinkedIn', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
  var TUR_AD = { image: L('Görsel', 'Image'), video: L('Video (Reels)', 'Video (Reels)') };
  // LinkedIn medya türü (platform_opts.format; 'yok' = yalnız metin, opts gönderilmez)
  var LI_BICIM = ['yok', 'image', 'multi_image', 'video', 'document'];
  var LI_BICIM_AD = {
    yok: L('Yok (yalnız metin)', 'None (text only)'), image: L('Görsel', 'Image'),
    multi_image: L('Çoklu görsel (karusel)', 'Multiple images (carousel)'), video: L('Video', 'Video'),
    document: L('PDF belge (karusel)', 'PDF document (carousel)')
  };
  var LI_BASLIK_MAX = 200, LI_GORSEL = /\.(jpe?g|png|gif)$/i;
  // Bağlantının yolu .mp4/.mov/.m4v ile bitiyorsa video, yoksa görsel (publish.js ile aynı kural; sorgu/parça sayılmaz)
  function urlYol(url) {
    var yol = String(url || '');
    try { return new URL(yol).pathname; } catch (e) { return yol.split(/[?#]/)[0]; }
  }
  function turTahmin(url) { return url && /\.(mp4|mov|m4v)$/i.test(urlYol(url)) ? 'video' : 'image'; }
  function pdfMi(url) { return !!url && /\.pdf$/i.test(urlYol(url)); }
  // Form için: uzantı tanınıyorsa tür, tanınmıyorsa '' (o zaman seçili tür değişmez)
  function uzantiTur(url) {
    var yol = url ? urlYol(url) : '';
    return /\.(mp4|mov|m4v)$/i.test(yol) ? 'video' : /\.(jpe?g|png|webp|gif|heic)$/i.test(yol) ? 'image' : '';
  }
  // media_type alanı yoksa iş 0026 öncesi worker'dan gelir; o worker her işi görsel yayınlar, uzantıdan tahmin edilmez
  function isTur(j) { return j && j.media_url && j.media_type === 'video' ? 'video' : 'image'; }
  // Worker video desteğini liste yanıtındaki media_types ile bildirir; alan yoksa (eski worker) video gönderilmez
  var videoDestek = null;
  // Açık kanallar liste yanıtındaki platforms ile gelir; alan yoksa (eski worker) TikTok gösterilmez (null = bilinmiyor)
  var platformlar = null;
  function destekYaz(d) {
    videoDestek = !!(d && Array.isArray(d.media_types) && d.media_types.indexOf('video') >= 0);
    platformlar = d && Array.isArray(d.platforms) ? d.platforms.slice() : [];
    // ykux2: plan kapısı (P:469 yalnız planlı sitede gönderir); alan yoksa son bilinen değer kalır
    if (d && sahip(d, 'plan_required')) planGerek = d.plan_required ? String(d.plan_required) : null;
    // ykux2: POST /publish/media da plana bağlı (P:450 needPlan); kilitliyken "Dosya yükle" çizilmez, ?ek dosyası boşuna gönderilmez
    medyaYukle = !!(d && d.media_upload === true) && !planKilitli();
    // ykux7 (Y-1): yeni sunucu açık işlerin hepsini, bitmişlerin son done_limit tanesini döner; alan yoksa eski sunucu (son LIST_LIMIT iş)
    bittiSinir = d && typeof d.done_limit === 'number' && d.done_limit > 0 ? d.done_limit : null;
  }
  /* ---- ykux2 (§2-O7): plan kilidi (Basic/deneme) ----
     Liste yanıtındaki plan_required saklanır: undefined = henüz bilinmiyor, null = kapı yok (Pro), 'pro' = kilitli. Kilitliyken
     yalnız yeni iş, gönderme, onay ve yeniden deneme kapanır (sunucu needPlan, P:31-33); düzenleme, iptal, "Yayında, işaretle" ve
     görüntüleme açık kalır. 403 plan_required gelirse de kilitli sayılır (plan bu arada düştü). Kilit metni ve bağlantı var olan
     dizelerden bayt bayt: smc-hesap.js Bağlı hesaplar "Otomatik paylaşım Pro planda." + "Planları gör"; hedef studyo-kurgu-yayin.js
     PRO_BAG (Pro kartı). HATA.plan_required ("…yeniden dene") yalnız form 403 kutusunda kalır. Sunucu yine her yazmayı denetler. */
  var planGerek;
  var PLAN_KILIT = L('Otomatik paylaşım Pro planda.', 'Auto-sharing is on the Pro plan.');
  var PLAN_BAG_AD = L('Planları gör', 'See plans'), PRO_BAG = (EN ? '/en/pricing' : '/fiyatlar') + '#pl-pro';
  function planKilitli() { return !!planGerek; }
  function planKilitYaz(res) { var p = res && res.data && res.data.plan; planGerek = typeof p === 'string' && /^[a-z]{1,20}$/.test(p) ? p : 'pro'; medyaYukle = false; }
  function planBag(sinif) { return h('a', { class: sinif || null, href: PRO_BAG, text: PLAN_BAG_AD }); }
  // Eylem kartında ve listede: kit ck-uyari (bilgi tonu); onay / yeniden deneme bloğunun yerine
  function planKilitUyari() {
    return h('div', { class: 'ck-uyari kq-plan-kilit' }, [
      h('div', { class: 'ck-uyari__govde' }, h('p', { class: 'ck-uyari__metin', text: PLAN_KILIT })),
      h('div', { class: 'ck-uyari__eylem' }, planBag('btn btn-cizgi btn-kucuk'))
    ]);
  }
  /* ykux8 (§2-O1/O3, A-6.2): kuyruktaki kutular kit ck-uyari tonlarında; dolgulu .bildirim (amber) kalktı (yükleniyor kutusu ykux10'da).
     ton: 'bilgi' (kit varsayılanı) | 'ok' | 'uyari' | 'hata'. icerik tek paragraf (metin ya da satır içi parçalar); o.baslik kalın ilk satır,
     o.ek alttaki öğeler, o.a kabın öznitelikleri (sınıf, odak, kimlik, rol). Nötr (planlandi) ve sessiz (iptal) durum kutu değil düz satır. */
  var UYARI_TON = { bilgi: '', ok: ' ck-uyari--ok', uyari: ' ck-uyari--uyari', hata: ' ck-uyari--hata' };
  function uyariKutu(ton, icerik, o) {
    o = o || {};
    var a = {};
    Object.keys(o.a || {}).forEach(function (k) { a[k] = o.a[k]; });
    a['class'] = 'ck-uyari' + (UYARI_TON[ton] || '') + (a['class'] ? ' ' + a['class'] : '');
    return h('div', a, h('div', { class: 'ck-uyari__govde' }, [
      o.baslik ? h('p', { class: 'ck-uyari__baslik', text: o.baslik }) : null,
      icerik == null ? null : h('p', { class: 'ck-uyari__metin' }, icerik)
    ].concat(o.ek || [])));
  }
  // nötr / sessiz durum satırı (eylem kartında kutusuz): sessiz = iptal (soluk metin)
  // ykux9: metin dize ya da satır içi parçalar (ör. <time>)
  function durumMetni(metin, sessiz) {
    var c = 'kq-durum-metin' + (sessiz ? ' kq-durum-sessiz' : '');
    return typeof metin === 'string' ? h('p', { class: c, text: metin }) : h('p', { class: c }, metin);
  }
  /* ykux9 (A-4.2): durum tek yerde — eylem kartının başında ikon + görünen ad + bir cümle. Ton §2-O1 (gorunenDurum.ton); renk tek başına
     anlam taşımaz (ad hep yazılı), ikon süs (aria-hidden). Ayrıntı başlığındaki rozet yalnız dar ekranda kalır, Bilgiler'de Durum yok. */
  var DURUM_IKON = {
    taslak: ['M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16z'], saat: ['o', 'M12 7.5V12l3 2'], yayinlaniyor: ['M12 19V6', 'M6.5 11.5 12 6l5.5 5.5'],
    yayinlandi: ['o', 'm8.5 12.5 2.5 2.5 4.5-5'], kontrol: ['M10.3 4.2 2.7 18a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z', 'M12 10v4', 'M12 17.5h.01'],
    basarisiz: ['o', 'm9 9 6 6', 'm15 9-6 6'], iptal: ['o', 'M5.7 5.7l12.6 12.6'],
    // ykux10: boş kuyruk = raydaki Yayın kuyruğu ikonu (takvim); sayfa hatası = uyarı üçgeni (kontrol ile aynı çizim)
    takvim: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M3 10h18M8 3v4M16 3v4']
  };
  // sinif: kabın sınıfı (varsayılan kq-durum-ikon; ykux10 durum ekranlarında kit ck-durum__ikon)
  function durumIkon(kod, sinif) {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    [['class', 'ck-ikon'], ['viewBox', '0 0 24 24'], ['aria-hidden', 'true'], ['focusable', 'false']].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    // onay bekliyor, planlandı, Sırada, Yeniden denenecek: saat
    (DURUM_IKON[kod] || DURUM_IKON.saat).forEach(function (d) {
      var e;
      if (d === 'o') { e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', '12'); e.setAttribute('cy', '12'); e.setAttribute('r', '9'); }
      else { e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); }
      svg.appendChild(e);
    });
    return h('span', { class: sinif || 'kq-durum-ikon', 'aria-hidden': 'true' }, svg);
  }
  function durumBasi(gd, cumle, sessiz) {
    // ykux9 inceleme 6: geniş ekranda başlık rozeti gizli; Sırada / Yayınlanıyor canlılık noktası durum adının yanında
    return h('div', { class: 'kq-durum-bas kq-durum-bas--' + gd.ton + (gd.nokta ? ' kq-durum-bas--nokta' : ''), 'data-durum': gd.kod }, [
      durumIkon(gd.kod),
      h('div', { class: 'kq-durum-yazi' }, [h('p', { class: 'kq-durum-ad', text: gd.ad }), cumle == null ? null : durumMetni(cumle, sessiz)])
    ]);
  }
  // Worker POST /publish/media açık mı (liste yanıtında media_upload); kapalıysa seçicide yalnız geçmiş + bağlantı
  var medyaYukle = false;
  function ttAcik() { return !!(platformlar && platformlar.indexOf('tiktok') >= 0); }
  function ytAcik() { return !!(platformlar && platformlar.indexOf('youtube') >= 0); }
  var KANAL_DA = { linkedin: "LinkedIn'de", instagram: "Instagram'da", tiktok: "TikTok'ta", youtube: "YouTube'da" };
  // TikTok gizlilik seçenekleri (creator_info privacy_level_options); varsayılan seçilmez (TikTok Direct Post kuralı)
  var TT_GIZLILIK = {
    PUBLIC_TO_EVERYONE: L('Herkes', 'Everyone'),
    MUTUAL_FOLLOW_FRIENDS: L('Arkadaşlar (karşılıklı takip)', 'Friends (mutual followers)'),
    FOLLOWER_OF_CREATOR: L('Takipçiler', 'Followers'),
    SELF_ONLY: L('Sadece ben', 'Only me')
  };
  // TikTok uygulama denetimi (App Review) bitene kadar Direct Post yalnız "Sadece ben" + gizli hesap; onaydan sonra false
  var TT_DENETIMSIZ = true;
  function ttAyar(j) { return j && j.platform_opts && typeof j.platform_opts === 'object' ? j.platform_opts : {}; }
  /* YouTube (Shorts): platform_opts { title 1–100, privacy_status public|unlisted|private (varsayılan public), made_for_kids (varsayılan yok) } */
  var YT_GIZLILIK = { public: L('Herkese açık', 'Public'), unlisted: L('Liste dışı', 'Unlisted'), private: L('Özel', 'Private') };
  var YT_BASLIK_MAX = 100;
  function ytHazir(j) { var o = ttAyar(j); return !!(typeof o.title === 'string' && o.title && typeof o.made_for_kids === 'boolean'); }
  function ytCocukAd(v) { return v === true ? L('Evet', 'Yes') : v === false ? L('Hayır', 'No') : L('Seçilmedi', 'Not chosen'); }
  /* Instagram biçimi: platform_opts.format story|carousel; yoksa (null, eski işler) görsel → Gönderi, video → Reels */
  var BICIM_AD = { post: L('Gönderi', 'Post'), reels: L('Reels', 'Reels'), story: L('Hikâye', 'Story'), carousel: L('Karusel', 'Carousel') };
  var KARUSEL_MIN = 2, KARUSEL_MAX = 10;
  function igOgeler(j) { var o = ttAyar(j); return Array.isArray(o.items) ? o.items : []; }
  function igBicim(j) {
    var f = ttAyar(j).format;
    if (f === 'story' || f === 'carousel') return f;
    return isTur(j) === 'video' ? 'reels' : 'post';
  }
  function igBicimAd(j) {
    var b = igBicim(j), n = igOgeler(j).length;
    return b === 'carousel' ? L('Karusel · ' + n + ' öğe', 'Carousel · ' + n + (n === 1 ? ' item' : ' items')) : BICIM_AD[b];
  }
  /* LinkedIn biçimi: platform_opts.format image|multi_image|video|document; yoksa 'yok'. Biçimsiz (eski) iş media_url
     taşısa da worker'da yalnız metinle gider (publish-providers liFormat); önizleme ve form bunu gösterir */
  function liBicim(j) {
    var f = ttAyar(j).format;
    if (f === 'image' || f === 'multi_image' || f === 'video' || f === 'document') return f;
    return 'yok';
  }
  function liBicimAd(j) {
    var b = liBicim(j), n = igOgeler(j).length;
    return b === 'multi_image' ? L('Çoklu görsel · ' + n + ' görsel', 'Multiple images · ' + n + ' images') : LI_BICIM_AD[b];
  }
  var BITTI = { yayinlandi: 1, iptal: 1 };
  /* ykux4 (B1 a): başarısız iş "Kuyruktan kaldır" ile iptal'e iner; sunucu (ykux3) olay notunu "dismissed" yazar, hata kodunun başına
     KALDIR_ONEK ekler. Kaldırılmış işi tanımak için önek yeter (liste olaysız gelir); ayrıntıda son olay da bakılır. */
  var KALDIR_ONEK = 'dismissed:';
  function kaldirildiMi(j, events) {
    if (!j || j.state !== 'iptal') return false;
    return String(j.last_error || '').indexOf(KALDIR_ONEK) === 0 || !!(events && events[0] && events[0].note === 'dismissed');
  }
  // İlgini bekleyenler (ykux4, D-5.1): listede gün gruplarının üstünde ayrı grup; Planlananlar'da tekrar görünmez
  var DIKKAT = { basarisiz: 1, kontrol: 1, onay_bekliyor: 1 };
  // ykux8 (A-4.3): eylem kartı başlığı — senden adım bekleyen durumlar "Sıradaki adım", öteki (bekleyen, biten) "Durum"
  var EYLEM_ISTER = { taslak: 1, onay_bekliyor: 1, basarisiz: 1, kontrol: 1 };
  /* ykux5 (D-5.4, G-1.5): son 24 saatte yayınlanan iş Planlananlar'daki gün grubunda kalır (soluk satır + "Yayınlandı"); daha eskisi
     "Yayınlanan ve iptal edilenler"e iner. Yayın anı updated_at (yayinlandi'ya geçişte yazılır); yoksa planlanan zaman. */
  function yayinAni(j) { var u = msAl(j.updated_at); return isFinite(u) ? u : msAl(j.run_at); }
  function yeniYayinMi(j, an) {
    if (!j || j.state !== 'yayinlandi') return false;
    var m = yayinAni(j);
    return isFinite(m) && an - m < GUN_MS;
  }
  // ykux5 (G-1.6): bugünden 14 gün ötesi (İstanbul günü) Planlananlar'da "Sonraki haftalar" içinde kapalı durur
  var UZAK_GUN = 14;
  /* ykux11 (27.12 EK, G-1.6): uzun kuyrukta yakın günler de katlanır. Planlananlar'da açık görünen satırlar (açık işler + son 24 saatte
     yayınlananlar) gün gün sayılır; sayı YAKIN_SATIR'a ulaştıktan sonra gelen ilk gün (yarından sonra) ve ötesi kapalı bölüme iner.
     Gün bölünmez; bugün, yarın ve geçmiş günler hep açık, ilk dolu gün de hep açık. 14 gün kuralı tavan olarak kalır.
     Dönüş: kapalı bölümün başladığı an (İstanbul gün başı) — bu andan sonraki tarihli açık işler "Sonraki günler / haftalar" içinde. */
  var YAKIN_SATIR = 8;
  function uzakSinir(gorunen, an) {
    var bugun = gunBasi(ist(an).gun), tavan = bugun + UZAK_GUN * GUN_MS, yarinSonu = bugun + 2 * GUN_MS, say = {}, gunler = [], n = 0;
    gorunen.forEach(function (j) {
      var m = isMs(j);
      if (!isFinite(m) || m >= tavan) return;
      var g = gunBasi(ist(m).gun);
      if (!say[g]) { say[g] = 0; gunler.push(g); }
      say[g]++;
    });
    gunler.sort(function (a, b) { return a - b; });
    for (var i = 0; i < gunler.length; i++) {
      if (n >= YAKIN_SATIR && gunler[i] >= yarinSonu) return gunler[i];
      n += say[gunler[i]];
    }
    return tavan;
  }
  // Listede kapalı bölümün sınırı (liste ve canlı tazelemenin yer izi aynı kuralı kullanır)
  function listeSinir(jobs, an) {
    return uzakSinir(jobs.filter(function (j) { return (!BITTI[j.state] && !DIKKAT[j.state]) || yeniYayinMi(j, an); }), an);
  }
  function uzakMi(j, an, sinir) { var m = msAl(j && j.run_at); return isFinite(m) && m >= (sinir == null ? gunBasi(ist(an).gun) + UZAK_GUN * GUN_MS : sinir); }
  // ykux5 (Y-1 kısa vadeli): eski sunucu kullanıcının son LIST_LIMIT işini döner; dolunca listede ipucu. ykux7: yeni sunucu done_limit
  // verir (açık işlerin hepsi + bitmişlerin son N'i; publish.js BITTI_LIMIT): ipucu yalnız bitmişler sınıra gelince, o bölümün içinde
  var LIST_LIMIT = 100, bittiSinir = null;
  function metinVar(j) { return !!(j && typeof j.body === 'string' && j.body.trim()); }
  var YOL = EN
    ? { giris: '/en/hesap/login', baglanti: '/en/hesap/connections', masa: '/en/', gecmis: '/en/hesap/history' }
    : { giris: '/hesap/giris', baglanti: '/hesap/baglantilar', masa: '/', gecmis: '/hesap/gecmis' };
  /* Bağlı hesaplar sayfasına giden tek bağlantı yapıcısı (B1) */
  function bagLink(tr, en) { return h('a', { href: YOL.baglanti, text: L(tr, en) }); }

  function uzunluk(s) { return Array.from(String(s == null ? '' : s)).length; }
  // YouTube açıklaması UTF-8 bayt sayar (ş/ğ 2, emoji 4 bayt) ve < > kabul etmez: publish.js cleanBody ile aynı
  function bayt(s) { return new TextEncoder().encode(String(s == null ? '' : s)).length; }
  function ytAciklamaKod(s) { return bayt(s) > LIMITS.youtube ? 'too_long' : /[<>]/.test(String(s || '')) ? 'yt_description' : null; }
  // Platform medyayı işliyor (IG konteyneri, TikTok işleme, yüklenmiş TikTok videosu, LinkedIn medya yükleme/işleme; sunucuda
  // attempt:false, deneme sayılmaz): iş planlandi'da bekler, hata değil
  var ISLEME_KOD = { ig_in_progress: 1, tt_processing: 1, li_processing: 1, li_uploading: 1 };
  function isleniyor(j) { return !!j && j.state === 'planlandi' && (ISLEME_KOD[j.last_error] === 1 || (j.platform === 'tiktok' && !!j.uploaded)); }
  /* ykux1 §2-O2: gorunenDurum(j, an) → { kod, ad, ton, nokta, gecikti }. Sıra: işleniyor > yeniden denenecek > saati geldi (Sırada).
     Yeniden denenecek: bir deneme olmadı (attempts > 0) ya da sunucu denemeyi saymadan erteledi (hata kodu: ig_quota, *_429,
     *_auth_budget, token_changed; attempts 0) ve next_try_at var. Sırada yalnız hata yokken. Öteki planlandi "Planlandı".
     gecikti: Sırada ya da Yeniden denenecek + etkin saatin (hedefMs) üstünden 10 dk'dan çok geçti (uyarı kutusu; "Yayınlanıyor" denmez). */
  function gorunenDurum(j, an) {
    var s = j && j.state, kod = s, r = msAl(j && j.run_at);
    if (s === 'planlandi') {
      if (isleniyor(j)) kod = 'yayinlaniyor';
      else if ((j.attempts > 0 || j.last_error) && isFinite(msAl(j.next_try_at))) kod = 'yeniden';
      else if (!j.last_error && isFinite(r) && r <= an) kod = 'sirada';
    }
    var gecikti = (kod === 'sirada' || kod === 'yeniden') && an > hedefMs(j) + GECIS_MS;
    return {
      kod: kod, ad: GORUNEN_AD[kod] || DURUM_AD[kod] || String(s || ''), ton: DURUM_TON[kod] || 'notr',
      // saati geçmiş iş "şu an işleniyor" izlenimi vermesin: noktasız
      nokta: (kod === 'sirada' && !gecikti) || kod === 'yayinlaniyor', gecikti: gecikti
    };
  }
  // Liste, takvim, ayrıntı başlığı ve Bilgiler aynı rozeti kullanır (tek kaynak); kontrol rozeti ikonlu (belirsizlik).
  // noktasiz: ayrıntıda nabız noktası yalnız başlıkta atar (Bilgiler'deki aynı rozet noktasız)
  function durumRozet(j, noktasiz) {
    var g = gorunenDurum(j, simdi());
    return h('span', { class: 'rozet ' + TON_SINIF[g.ton] + (g.nokta && !noktasiz ? ' kq-rozet-nokta' : ''), 'data-durum': g.kod, text: g.ad });
  }
  // ykux2: kilit kartının arkasındaki soluk örnek satırlar da "örnek" rozetiyle (kullanıcının kendi işi sanılmasın)
  var kilitOrnekCiz = false;
  function ornekRozet() { return ORNEK || kilitOrnekCiz ? h('span', { class: 'rozet rozet-sessiz', text: L('örnek', 'sample') }) : null; }
  // ykux12: takvim kartındaki tür/biçim/kaynak rozetleri (videoRozet, aiRozet) kalktı; bilgi liste satırıyla aynı meta metninde (metaParcalar)
  // Medya türü adı: Instagram Hikâye/Karusel'de video Reels olmaz, düz "Video"
  function igTurAd(j, tur) {
    var b = j && j.platform === 'instagram' ? igBicim(j) : '';
    return (b === 'story' || b === 'carousel') && tur === 'video' ? L('Video', 'Video') : TUR_AD[tur];
  }

  /* ---- Zaman (İstanbul, sabit +03:00) ---- */
  var AY_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var AY_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var AYK_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var AYK_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var GUN_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var GUN_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var GUNK_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var GUNK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var EK_BIR = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'], EK_ON = ['da', 'da', 'de', 'da', 'ta', 'de'];
  function saatEk(s) { var p = s.split(':').map(Number), n = p[1] || p[0]; return '\'' + (n % 10 ? EK_BIR[n % 10] : EK_ON[n / 10]); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ist(ms) {
    var d = new Date(ms + TZ);
    var o = { y: d.getUTCFullYear(), a: d.getUTCMonth(), g: d.getUTCDate(), hg: d.getUTCDay() };
    o.gun = o.y + '-' + pad(o.a + 1) + '-' + pad(o.g);
    o.saat = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
    return o;
  }
  function yerelMs(gun, saat) { return Date.parse(gun + 'T' + saat + ':00+03:00'); }
  function gunBasi(gun) { return yerelMs(gun, '00:00'); }
  function isoAl(ms) { return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'); }
  function msAl(s) { if (!s) return NaN; return Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : String(s).replace(' ', 'T') + '+03:00'); }
  function gunAd(t) { return EN ? GUN_EN[t.hg] + ' ' + t.g + ' ' + AY_EN[t.a] : t.g + ' ' + AY_TR[t.a] + ' ' + GUN_TR[t.hg]; }
  /* ykux12 (G-2.5): haftanın aralığı tek kalıpta — ay ve yıl bir kez: "21–27 Aralık 2026" / "21–27 December 2026"; ay değişirse
     "28 Aralık – 3 Ocak 2027" (iki taraf boşluklu tire), yıl değişirse iki yıl da yazılır ("28 Aralık 2026 – 3 Ocak 2027"). Tireden
     önceki boşluk bölünmez (U+00A0): dar ekranda satır tireden sonra kırılır, tire ikinci satırın başına düşmez */
  function haftaAraligi(t0, t6) {
    var AY = EN ? AY_EN : AY_TR;
    if (t0.y !== t6.y) return t0.g + ' ' + AY[t0.a] + ' ' + t0.y + '\u00a0– ' + t6.g + ' ' + AY[t6.a] + ' ' + t6.y;
    if (t0.a !== t6.a) return t0.g + ' ' + AY[t0.a] + '\u00a0– ' + t6.g + ' ' + AY[t6.a] + ' ' + t6.y;
    return t0.g + '–' + t6.g + ' ' + AY[t6.a] + ' ' + t6.y;
  }
  function kisaTarih(ms) {
    if (!isFinite(ms)) return '—';
    var t = ist(ms);
    return EN ? t.g + ' ' + AYK_EN[t.a] + ', ' + t.saat : t.g + ' ' + AYK_TR[t.a] + ' ' + t.saat;
  }
  function zamanMetni(ms) { if (!isFinite(ms)) return L('Tarih yok', 'No date'); var t = ist(ms); return gunAd(t) + ', ' + t.saat; }
  function onayZamani(ms) {
    var t = ist(ms);
    return EN ? 'on ' + gunAd(t) + ' at ' + t.saat + ' (Istanbul)' : gunAd(t) + ' ' + t.saat + saatEk(t.saat) + ' (İstanbul)';
  }
  /* ykux5 (D-5.3, B4 a): bütün saatler İstanbul saati; cihazın saat dilimi farklıysa fark bir kez söylenir. Bölge Intl ile okunur
     (İstanbul ise fark yok); fark o anki cihaz ofsetinden (yaz saati dahil) dakika olarak; + cihaz ileride, − geride. */
  function cihazFarkDk(an) {
    var b = '';
    try { b = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { b = ''; }
    if (/^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(b)) return 0;
    var o = -new Date(an).getTimezoneOffset();
    return isFinite(o) ? o - TZ / DK_MS : 0;
  }
  function farkMetni(dk) {
    if (!dk) return '';
    var m = Math.abs(dk), s = Math.floor(m / 60), d = m % 60;
    var tr = (s ? s + ' saat' : '') + (s && d ? ' ' : '') + (d ? d + ' dakika' : '');
    var en = (s ? s + (s === 1 ? ' hour' : ' hours') : '') + (s && d ? ' ' : '') + (d ? d + (d === 1 ? ' minute' : ' minutes') : '');
    return dk > 0 ? L('Senin saatin ' + tr + ' ileride.', 'Your clock is ' + en + ' ahead.') : L('Senin saatin ' + tr + ' geride.', 'Your clock is ' + en + ' behind.');
  }
  function saatIpucu(an) {
    var f = farkMetni(cihazFarkDk(an));
    return h('p', { class: 'ipucu kq-saat-ipucu', text: L('Saatler İstanbul saatiyle.', 'Times are in Istanbul time.') + (f ? ' ' + f : '') });
  }
  /* ykux9 (A-4.5, §2-O4): ayrıntıdaki zamanlar <time datetime title> içinde, İstanbul saatiyle. Plan zamanı uzun biçim (zamanMetni), olaylar
     göreli kısa biçim ("Bugün 01:04", "Dün 23:10", yoksa "24 Ara 02:46"); title tam zaman (yıl + İstanbul), datetime +03:00. */
  function isoIst(ms) { var t = ist(ms); return t.gun + 'T' + t.saat + '+03:00'; }
  function tamZaman(ms) {
    var t = ist(ms);
    return (EN ? GUN_EN[t.hg] + ' ' + t.g + ' ' + AY_EN[t.a] + ' ' + t.y : t.g + ' ' + AY_TR[t.a] + ' ' + t.y + ' ' + GUN_TR[t.hg]) + ', ' + t.saat + L(' (İstanbul)', ' (Istanbul)');
  }
  function goreliTarih(ms) {
    if (!isFinite(ms)) return '—';
    var g = ist(ms).gun, an = simdi();
    var ad = g === ist(an).gun ? L('Bugün', 'Today') : g === ist(an - GUN_MS).gun ? L('Dün', 'Yesterday') : g === ist(an + GUN_MS).gun ? L('Yarın', 'Tomorrow') : '';
    return ad ? ad + ' ' + ist(ms).saat : kisaTarih(ms);
  }
  function zamanEl(ms, metin) { return isFinite(ms) ? h('time', { datetime: isoIst(ms), title: tamZaman(ms), text: metin }) : h('span', { text: metin }); }
  // ykux9 (A-9.2): cihazın saat dilimi İstanbul değilse plan zamanının cihaz saatiyle karşılığı (ykux5 cihazFarkDk; o anın ofseti)
  function cihazSaati(ms) {
    var dk = isFinite(ms) ? cihazFarkDk(ms) : 0;
    if (!dk) return '';
    var t = ist(ms + dk * DK_MS);
    return L('Senin saatinle ', 'Your time: ') + gunAd(t) + ', ' + t.saat + '.';
  }
  var SIM_SIMDI = Date.parse('2026-11-23T09:00:00+03:00');
  function simdi() { return ORNEK ? SIM_SIMDI : Date.now(); }
  /* ykux11 (G-1.2a, yalnız tarih): liste gün başlığı tek biçim — "Bugün · Cuma, 25 Aralık" / "Today · Friday 25 December";
     bugün ve yarın dışında yalnız gün ve tarih ("Salı, 29 Aralık"). Tipografi (--f-ust) değişmez */
  function gunTarih(t) { return EN ? GUN_EN[t.hg] + ' ' + t.g + ' ' + AY_EN[t.a] : GUN_TR[t.hg] + ', ' + t.g + ' ' + AY_TR[t.a]; }
  function gunBaslik(gun, t) {
    var et = gunEtiket(gun);
    return (et ? et + ' · ' : '') + gunTarih(t);
  }
  function gunEtiket(gun) {
    var bugun = ist(simdi()).gun, yarin = ist(simdi() + GUN_MS).gun;
    if (gun === bugun) return L('Bugün', 'Today');
    if (gun === yarin) return L('Yarın', 'Tomorrow');
    return '';
  }

  /* ---- Kip, adres, oturum ---- */
  var meta = $('meta[name="api-base"]');
  var API = ((meta && meta.getAttribute('content')) || '').trim().replace(/\/+$/, '');
  function hashParams() {
    var o = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (p) {
      if (!p) return;
      var i = p.indexOf('='), k = i < 0 ? p : p.slice(0, i), v = i < 0 ? '' : p.slice(i + 1);
      try { v = decodeURIComponent(v); } catch (e) { /* bozuk kodlama */ }
      o[k] = v;
    });
    return o;
  }
  // ÖRNEK kip yalnız yerel ya da *.pages.dev önizlemesinde açılır; canlı adreste #ornek yok sayılır.
  var MOCKHOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /\.pages\.dev$/.test(location.hostname);
  var ORNEK = MOCKHOST && (/[?&]ornek(=|&|$)/.test(location.search) || sahip(hashParams(), 'ornek'));
  function lnk(q) { return '#' + (ORNEK ? 'ornek' + (q ? '&' : '') : '') + (q || ''); }
  function git(q) { var y = lnk(q); if (location.hash === y) rota(true); else location.hash = y; }
  // ?taslak=<id> (EN ?draft=<id>): Geçmiş ya da Stüdyo sonucundaki "Planla" bağlantısı
  var TASLAK_ID = (function () {
    var m = /[?&](?:taslak|draft)=([^&#]*)/.exec(location.search);
    return m && /^[1-9]\d{0,14}$/.test(m[1]) ? parseInt(m[1], 10) : 0;
  })();
  var taslakBekliyor = TASLAK_ID, aktifTaslak = 0;
  // ?ek=<id>: stüdyoda üretilen dosya (IndexedDB smc-ek); "Kuyrukta planla" ile gelinir, form bu medya seçili açılır
  var EK_ID = (function () {
    var m = /[?&]ek=([^&#]*)/.exec(location.search), v = '';
    try { v = m ? decodeURIComponent(m[1]) : ''; } catch (e) { v = ''; }
    return /^ek-[a-z0-9-]{6,40}$/.test(v) ? v : '';
  })();
  var ekBekliyor = EK_ID;
  // K6 ?kutuphane=<id>: Kütüphane ızgarasındaki "Yayınla" (varlik-sayfa.js) POST /app/varlik/:id/yayin yanıtını sessionStorage
  // smc-kut-yayin'e yazıp buraya gelir; form o url media_url olarak seçili açılır (ikinci yayin isteği atılmaz, günlük sayaç ortak)
  var KUT_ID = (function () {
    var m = /[?&]kutuphane=([^&#]*)/.exec(location.search);
    return m && /^[1-9]\d{0,14}$/.test(m[1]) ? m[1] : '';
  })();
  var kutBekliyor = KUT_ID;
  /* ---- K6: Kütüphane (yalnız kutDurum()===true iken seçicide 4. sekme "Kütüphanem"; kapalı/bilinmiyorsa eski üç sekme) ---- */
  // studyo-kurgu.js kutDurum ile aynı: true | false | null (bilinmiyor; son bilinen açık durum sessionStorage smc-kutuphane)
  function kutDurum() {
    var hk = window.smcHak; if (!hk) return false;
    var k = hk.kutuphane; if (k && (k.acik === true || k.acik === false)) return k.acik;
    try { return window.sessionStorage.getItem('smc-kutuphane') === '1' ? true : null; } catch (e) { return null; }
  }
  var KUT_MV = { 'varlik.js': 'f3', 'varlik-yayin.js': 'f2' }, kutP = null;
  // varlik.js (liste, küçük resim önbelleği) + varlik-yayin.js (uygunluk, tek uçuş, hata metni) ilk gerekince yüklenir
  function kutModul() {
    if (window.smcVarlik && window.smcVarlik.liste && window.smcVarlikYayin) return Promise.resolve();
    if (kutP) return kutP;
    var Y = window.ckModulAl || function (a, v) { return import('/assets/' + a + '?v=' + v); };
    kutP = Promise.all([Y('varlik.js', KUT_MV['varlik.js']), Y('varlik-yayin.js', KUT_MV['varlik-yayin.js'])]).then(function () {
      if (!window.smcVarlik || !window.smcVarlik.liste || !window.smcVarlikYayin) throw new Error('module_load');
    });
    kutP.then(null, function () { kutP = null; });
    return kutP;
  }
  // once: sunucu sayfa imleci (önceki yanıtın sonraki'si); medya seçici "Daha fazla göster" ile sonraki sayfayı ister
  function kutListe(once) { return kutModul().then(function () { return window.smcVarlik.liste(once ? { once: once } : {}); }); }
  function kutResim(id) { return kutModul().then(function () { return window.smcVarlik.blobUrl(id, true); }); }
  function kutYayin(id) {
    return kutModul().then(function () {
      // 404'te liste bir kez sorulur (o da 404 → bayrak kapalı, nötr metin; varlik-yayin.js f2)
      return window.smcVarlikYayin.yayinla(id, function (yol) { return api('POST', yol, {}); }, function () { return window.smcVarlik.liste({}); });
    }, function () { return { ok: false, res: { status: 0, data: { ok: false, error: 'network' } } }; });
  }
  function kutHata(res, tur) {
    var VY = window.smcVarlikYayin;
    return VY ? VY.hataMesaj(res, EN ? 'en' : 'tr', tur) : L('Kütüphane dosyası hazırlanamadı. Yeniden dene.', 'The library file could not be prepared. Try again.');
  }

  // Oturum: smc-oturum (önce sessionStorage, sonra localStorage); düz anahtar ya da {"token":…}. Yalnız okunur.
  function oturum() {
    var depolar = [];
    try { depolar.push(window.sessionStorage); } catch (e) { /* kapalı */ }
    try { depolar.push(window.localStorage); } catch (e) { /* kapalı */ }
    for (var i = 0; i < depolar.length; i++) {
      var v = null;
      try { v = depolar[i] && depolar[i].getItem('smc-oturum'); } catch (e) { v = null; }
      if (!v) continue;
      var t = v;
      if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
      if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
    }
    return null;
  }
  function rastgeleRid() {
    var b = new Uint8Array(16), s = '';
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
    else for (var i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < b.length; j++) s += String.fromCharCode(b[j]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /* ---- API ---- */
  function api(method, path, body) {
    if (ORNEK) return sahte.istek(method, path, body);
    if (!API) return Promise.resolve({ status: 0, data: { ok: false, error: 'network' } });
    var t = oturum();
    if (!t) return Promise.resolve({ status: 401, data: { ok: false, error: 'auth' } }); // anahtarsız istek atılmaz
    var opt = { method: method, headers: { Authorization: 'Bearer ' + t }, credentials: 'omit', cache: 'no-store' };
    if (method !== 'GET') { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body || {}); }
    return fetch(API + path, opt).then(function (r) {
      return r.text().then(function (tx) {
        var d = null;
        try { d = JSON.parse(tx); } catch (e) { d = null; }
        if (!d || typeof d !== 'object') d = { ok: false, error: r.ok ? 'json' : 'server' };
        return { status: r.status, data: d };
      });
    }, function () { return { status: 0, data: { ok: false, error: 'network' } }; });
  }
  // POST /publish/media: ham dosya gövdesi (Content-Type = dosya türü), yanıt {ok,url,type,size}
  function medyaGonder(blob, mime) {
    if (ORNEK) return sahte.istek('POST', '/publish/media', { blob: blob, type: mime });
    if (!API) return Promise.resolve({ status: 0, data: { ok: false, error: 'network' } });
    var t = oturum();
    if (!t) return Promise.resolve({ status: 401, data: { ok: false, error: 'auth' } });
    return fetch(API + '/publish/media', {
      method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': mime }, body: blob, credentials: 'omit', cache: 'no-store'
    }).then(function (r) {
      return r.text().then(function (tx) {
        var d = null;
        try { d = JSON.parse(tx); } catch (e) { d = null; }
        if (!d || typeof d !== 'object') d = { ok: false, error: r.ok ? 'json' : 'server' };
        return { status: r.status, data: d };
      });
    }, function () { return { status: 0, data: { ok: false, error: 'network' } }; });
  }
  function hataKodu(res) {
    var kod = res && res.data && res.data.error;
    if (kod) return String(kod);
    if (res && res.status === 401) return 'auth';
    if (res && res.status === 503) return 'not_ready';
    return 'server';
  }
  var HATA = {
    not_found: L('Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.', 'This post was not found. It may have been removed or belong to another account.'),
    state: L('Bu gönderinin durumu bu arada değişti. Güncel hâlini görmek için yenile.', 'The status of this post changed in the meantime. Refresh to see the current version.'),
    changed: L('Bu gönderi başka bir ekranda değişti. Güncel hâli açıldı; kontrol edip yeniden onayla.', 'This post was changed on another screen. The current version is now open; check it and approve it again.'),
    limit: L('Kuyrukta en çok 100 açık gönderi olabilir. Önce bazılarını yayınla ya da iptal et.', 'The queue can hold at most 100 open posts. Publish or cancel some first.'),
    rid: L('Bu istek daha önce kullanıldı. Formu kapatıp aç, sonra yeniden dene.', 'This request was already used. Reopen the form and try again.'),
    duplicate: L('Bu metin bu hesapta zaten planlı ya da yayınlanmış.', 'This text is already scheduled or published on this account.'),
    not_connected: L('Bu kanal için bağlı hesap yok. Önce hesabını bağla.', 'No account is connected for this channel. Connect your account first.'),
    body: L('Gönderi metni boş olamaz.', 'The post text cannot be empty.'),
    too_long: L('Metin bu kanal için çok uzun.', 'The text is too long for this channel.'),
    media_url: L('Görsel ya da video bağlantısı geçersiz ya da eksik. Instagram için https ile başlayan herkese açık bir bağlantı gerekli.', 'The image or video link is invalid or missing. Instagram needs a public link that starts with https.'),
    video_unsupported: L('Video (Reels) paylaşımı henüz açık değil; şimdilik görsel kullan.', 'Video (Reels) posting is not available yet; use an image for now.'),
    media_type: L('Medya türü geçersiz. LinkedIn görseli JPG/PNG/GIF, videosu yalnız MP4, PDF yalnız "PDF belge" biçiminde olur; TikTok ve YouTube yalnız video yayınlar; video Instagram\'da Reels olur.', 'The media type is invalid. LinkedIn images must be JPG/PNG/GIF, videos MP4 only, and PDFs only as "PDF document"; TikTok and YouTube take video only; on Instagram a video becomes a Reel.'),
    li_opts: L('LinkedIn medya türü geçersiz. Yok, Görsel, Çoklu görsel, Video ya da PDF belge seç.', 'The LinkedIn media type is invalid. Choose None, Image, Multiple images, Video or PDF document.'),
    li_items: L('Çoklu görsel için 2–10 görsel gerekli; her satıra https ile başlayan bir JPG, PNG ya da GIF bağlantısı yaz.', 'Multiple images need 2–10 images; put one JPG, PNG or GIF link that starts with https on each line.'),
    li_title: L('Belge başlığı gerekli: 1–200 karakter, < ve > olmadan.', 'A document title is required: 1–200 characters, without < or >.'),
    size: L('Dosya 25 MB’den büyük. Daha küçük bir dosya seç.', 'The file is larger than 25 MB. Choose a smaller file.'),
    empty: L('Dosya boş görünüyor. Başka bir dosya seç.', 'The file looks empty. Choose another file.'),
    length: L('Dosya eksik gönderildi. Yeniden dene.', 'The file was sent incomplete. Try again.'),
    rate: L('Bugünkü yükleme hakkın doldu (günde en çok 60 dosya). Yarın yeniden dene ya da bağlantı yapıştır.', 'You have used today’s uploads (at most 60 files a day). Try again tomorrow or paste a link.'),
    tt_opts: L('TikTok paylaşım ayarları eksik: kimlerin görebileceğini seç, sonra onayla.', 'TikTok posting settings are missing: choose who can view the post, then approve.'),
    tt_branded_private: L('Markalı içerik (ücretli ortaklık) "Sadece ben" ile paylaşılamaz; başka bir görünürlük seç.', 'Branded content (paid partnership) cannot be posted as "Only me"; choose another visibility.'),
    platform_opts: L('Paylaşım ayarları geçersiz. Ayarları yeniden seç.', 'The posting settings are invalid. Choose the settings again.'),
    yt_opts: L('YouTube ayarları eksik: başlık yaz ve videonun çocuklara özel olup olmadığını seç, sonra onayla.', 'YouTube settings are missing: enter a title and choose whether the video is made for kids, then approve.'),
    yt_title: L('YouTube başlığında < ya da > işareti olamaz.', 'The YouTube title cannot contain < or >.'),
    yt_description: L('YouTube açıklamasında < ve > kullanılamaz.', 'The YouTube description cannot contain < or >.'),
    ig_opts: L('Instagram biçimi geçersiz. Gönderi, Reels, Hikâye ya da Karusel seç.', 'The Instagram format is invalid. Choose Post, Reels, Story or Carousel.'),
    ig_items: L('Karusel için 2–10 bağlantı gerekli; her satıra https ile başlayan bir görsel ya da video bağlantısı yaz.', 'A carousel needs 2–10 links; put one image or video link that starts with https on each line.'),
    tt_uploading: L('Video TikTok\'a yüklendi; TikTok işlerken gönderi değiştirilemez ya da iptal edilemez.', 'The video has been uploaded to TikTok; the post cannot be edited or cancelled while TikTok processes it.'),
    tt_cannot_post_now: L('TikTok bu hesabın şu an paylaşım yapmasına izin vermiyor (günlük sınır). Biraz sonra yeniden dene.', 'TikTok is not letting this account post right now (daily limit). Try again later.'),
    run_at: L('Gün ve saat geçmiş ya da 180 günden uzak. Yeni bir gün ve saat seç.', 'The day and time is in the past or more than 180 days away. Pick a new day and time.'),
    platform: L('Bu kanal şu an kullanılamıyor.', 'This channel is not available right now.'),
    auth: L('Oturumun kapanmış. Yeniden giriş yap.', 'Your session has ended. Sign in again.'),
    not_ready: L('Otomatik yayın henüz açık değil.', 'Automatic publishing is not open yet.'),
    plan_required: L('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.', 'Auto-sharing is on the Pro plan. Upgrade your plan, then try again.'),
    reconnect_required: L('Bu hesabın paylaşım izni yok. Hesabı yeniden bağla.', 'This account has no posting permission. Reconnect the account.'),
    network: L('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.', 'Could not connect. Check your connection and try again.')
  };
  /* Faz 10: bilinmeyen kodda 5xx ise HTTP kodu ckHata.metin ile eklenir ("(Kod: 500)"); ckHata yoksa yerel metin aynen kalır. Ham yanıt yok. */
  /* st: HTTP durum kodu (yalnız sayı; yanıt gövdesi ekrana çıkmaz) — 5xx'te "(Kod: NNN)" eklenir */
  function hataMetni(kod, st) {
    var t = HATA[kod] || L('Bir sorun oldu. Biraz sonra yeniden dene.', 'Something went wrong. Try again in a moment.');
    var H = window.ckHata;
    if (H && H.metinKod && !HATA[kod] && st === 429) return H.metinKod(429, t); // Faz 12: ortak 429 metni (+Kod)
    return H && H.metin && !HATA[kod] && st >= 500 ? H.metin(st, t) : t;
  }
  /* Faz 4: ekranda ham yanıt yok; yalnız temiz kod gösterilir (destek için) */
  function kodEk(kod) { var k = /^[a-z0-9_:]{1,64}$/i.test(String(kod)) ? String(kod) : 'server'; return ' (' + L('Kod', 'Code') + ': ' + k + ')'; }
  function tekrarDugme(fn) { return h('button', { type: 'button', class: 'btn btn-cizgi btn-kucuk kq-tekrar', text: L('Yeniden dene', 'Try again'), onclick: fn }); }
  /* 422: sunucu isteği işleyemedi (ör. refused); alana eşlenmezse form kutusunda tek yerde */
  function formHataMetni(res, kod) {
    if (res && res.status === 422 && !HATA[kod]) return L('İstek işlenemedi. Girdiklerini kontrol edip yeniden dene.', 'The request couldn’t be processed. Check what you entered and try again.');
    if (res && res.status === 403 && kod === 'forbidden') return L('Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış.', 'You don’t have permission for this. Ask the account owner or your admin.');
    return hataMetni(kod);
  }
  // kodsuz: metnin sonundaki parantezli kod yazılmaz (kod hemen altında ck-durum__kod satırında okunur; ykux9 inceleme 1)
  function sonHata(kod, kodsuz) {
    if (!kod) return '';
    var kp = function (s) { return kodsuz ? '' : ' (' + s + ')'; };
    // ykux4: kuyruktan kaldırılan başarısız işte kod "dismissed:<kod>" (ykux3); yalnız ilk önek soyulur, alttaki neden okunur
    var k = String(kod);
    if (k.indexOf(KALDIR_ONEK) === 0) k = k.slice(KALDIR_ONEK.length);
    if (!k) return '';
    if (k.indexOf('max_attempts:') === 0) return L('Birkaç deneme başarısız oldu', 'Several attempts failed') + ' (' + sonHata(k.slice(13), kodsuz).replace(/\.$/, '') + ').';
    // Instagram video hatası sayısal kodla gelir (ig_container_error:2207026): metin + kod
    var ek = /^(ig_container_error):(\d{3,7})$/.exec(k);
    if (ek) return sonHata(ek[1]).replace(/\.$/, '') + kp(L('Instagram kodu', 'Instagram code') + ' ' + ek[2]) + '.';
    var m = {
      stale: L('Planlanan saatten sonraki 24 saat içinde yayınlanamadı; süre doldu.', 'It could not be published within 24 hours of the scheduled time; the window expired.'),
      // ykux7 (D-4.3): sunucu bayat işte hesap bağlı değilse bu kodu yazar (publish.js STALE_NOTE)
      stale_not_connected: L('Planlanan saatten sonraki 24 saat içinde yayınlanamadı; o sırada bu kanalda çalışan bir hesap bağlantın yoktu.', 'It could not be published within 24 hours of the scheduled time; there was no working account connection for this channel at the time.'),
      lease_expired: L('Yayın sırasında bağlantı koptu; gönderinin çıkıp çıkmadığı bilinmiyor.', 'The connection dropped while publishing; it is unknown whether the post went out.'),
      account_changed: L('Bağlı hesap değişti; bu yüzden onay düştü.', 'The connected account changed, so the approval was removed.'),
      plan_required: L('Planın Pro olmadığı için onay düştü ve gönderi yayınlanmadı; otomatik paylaşım Pro planda.', 'The approval was removed and the post was not published because your plan is no longer Pro; auto-sharing is on the Pro plan.'),
      reconnect_required: L('Bu hesabın paylaşım izni yok; hesabı yeniden bağla.', 'This account has no posting permission; reconnect the account.'),
      reconnect: L('Hesap bağlantısının süresi doldu ya da izin geri alındı; hesabı yeniden bağla.', 'The account connection expired or permission was revoked; reconnect the account.'),
      token: L('Hesap bağlantısının süresi doldu ya da izin geri alındı; hesabı yeniden bağla.', 'The account connection expired or permission was revoked; reconnect the account.'),
      ig_refresh: L('Instagram bağlantısı yenilenemedi; hesabı yeniden bağla.', 'The Instagram connection could not be refreshed; reconnect the account.'),
      not_connected: L('Bu kanal için bağlı hesap yok.', 'No account is connected for this channel.'),
      error: L('Platform gönderiyi kabul etmedi.', 'The platform did not accept the post.'),
      token_changed: L('Yayın sırasında hesap bağlantısı değişti; yeniden dene.', 'The account connection changed while publishing; try again.'),
      ig_auth_budget: L('Instagram bağlantısı bu turda yenilenemedi; yeniden dene.', 'The Instagram connection could not be refreshed this round; try again.'),
      ig_in_progress: L('Instagram medyayı hâlâ işliyor; hazır olunca kendiliğinden yayınlanır.', 'Instagram is still processing the media; it will be published automatically when ready.'),
      ig_container_error: L('Instagram medyayı işleyemedi; dosya biçimini, süresini ve boyutunu kontrol et.', 'Instagram could not process the media; check the file format, length and size.'),
      ig_container_expired: L('Instagram medya hazırlığının süresi doldu; yeniden dene.', 'Instagram media preparation expired; try again.'),
      ig_no_media: L('Instagram gönderisi için görsel ya da video bağlantısı gerekli.', 'An Instagram post needs an image or video link.'),
      ig_items: L('Karusel öğeleri geçersiz; 2–10 arası https bağlantısı olmalı. Düzenleyip yeniden onayla.', 'The carousel items are invalid; there must be 2–10 https links. Edit them and approve again.'),
      ig_bad_container: L('Instagram medya hazırlığı tamamlanamadı; baştan yeniden denenir.', 'Instagram media preparation could not be completed; it will be retried from the start.'),
      ig_quota: L('Instagram günlük paylaşım sınırı doldu; sonra yeniden denenir.', 'The Instagram daily posting limit is reached; it will be retried later.'),
      ig_network: L('Instagram\'a ulaşılamadı.', 'Instagram could not be reached.'),
      li_network: L('LinkedIn\'e ulaşılamadı.', 'LinkedIn could not be reached.'),
      ig_bad_response: L('Instagram beklenmeyen bir yanıt verdi.', 'Instagram returned an unexpected response.'),
      ig_no_id: L('Instagram yanıtında gönderi kimliği yoktu; gönderinin çıkıp çıkmadığını kontrol et.', 'The Instagram response had no post id; check whether the post went out.'),
      li_no_id: L('LinkedIn yanıtında gönderi kimliği yoktu; gönderinin çıkıp çıkmadığını kontrol et.', 'The LinkedIn response had no post id; check whether the post went out.'),
      // LinkedIn medya (Images / Documents / Videos API)
      li_opts: HATA.li_opts,
      li_items: HATA.li_items,
      li_title: HATA.li_title,
      li_no_media: L('LinkedIn gönderisi için medya bağlantısı gerekli; düzenleyip yeniden onayla.', 'A media link is needed for the LinkedIn post; edit it and approve again.'),
      li_too_large: L('Dosya LinkedIn için çok büyük (video en çok 25 MB ve 6 parça); daha küçük bir dosya kullan.', 'The file is too large for LinkedIn (video at most 25 MB and 6 parts); use a smaller file.'),
      li_too_small: L('Video LinkedIn için çok küçük (en az 75 KB); daha uzun ya da daha yüksek kaliteli bir video kullan.', 'The video is too small for LinkedIn (at least 75 KB); use a longer or higher-quality video.'),
      li_media_length: L('Medya bağlantısı dosya boyutunu bildirmedi; dosyayı doğrudan indirilebilen bir bağlantıya koy ya da yükle.', 'The media link did not report a file size; put the file at a directly downloadable link or upload it.'),
      li_media_network: L('Medya bağlantısına ulaşılamadı; bağlantının herkese açık olduğunu kontrol et.', 'The media link could not be reached; check that the link is public.'),
      li_media_kv: L('Yüklenen dosya şu an okunamadı; yeniden denenir.', 'The uploaded file could not be read right now; it will be retried.'),
      li_media_404: L('Medya dosyası bulunamadı; yüklenen dosyalar 7 gün saklanır. Dosyayı yeniden yükleyip yeniden onayla.', 'The media file was not found; uploaded files are kept for 7 days. Upload the file again and approve again.'),
      li_short_media: L('Dosya LinkedIn\'e eksik okundu; yeniden dene.', 'The file was read incompletely while sending to LinkedIn; try again.'),
      li_upload_network: L('Medya LinkedIn\'e yüklenirken bağlantı koptu; yeniden denenir.', 'The connection dropped while uploading the media to LinkedIn; it will be retried.'),
      li_uploading: L('Görseller LinkedIn\'e yükleniyor; bitince gönderi kendiliğinden çıkar.', 'The images are being uploaded to LinkedIn; the post goes out automatically when done.'),
      li_processing: L('LinkedIn medyayı işliyor; hazır olunca gönderi kendiliğinden çıkar.', 'LinkedIn is processing the media; the post goes out automatically when ready.'),
      li_processing_failed: L('LinkedIn medyayı işleyemedi; dosya biçimini, süresini ve boyutunu kontrol et.', 'LinkedIn could not process the media; check the file format, length and size.'),
      li_processing_timeout: L('LinkedIn medyayı planlanan saatten sonraki 2 saatte işleyemedi; yeniden dene.', 'LinkedIn did not finish processing the media within 2 hours of the scheduled time; try again.'),
      li_progress: L('LinkedIn yükleme kaydı geçersizdi; medya baştan yüklenir.', 'The LinkedIn upload record was invalid; the media will be uploaded again from the start.'),
      li_asset_404: L('LinkedIn yüklenen medyayı bulamadı; medya baştan yüklenir.', 'LinkedIn could not find the uploaded media; it will be uploaded again from the start.'),
      li_bad_response: L('LinkedIn beklenmeyen bir yanıt verdi.', 'LinkedIn returned an unexpected response.'),
      already_published: L('Gönderi Instagram\'da zaten yayınlanmış.', 'The post was already published on Instagram.'),
      // TikTok (Content Posting API, Direct Post)
      tt_opts: HATA.tt_opts,
      tt_no_video: L('TikTok gönderisi için video bağlantısı gerekli.', 'A TikTok post needs a video link.'),
      tt_media_length: L('Video dosyasının boyutu okunamadı; bağlantının doğrudan dosyayı verdiğini kontrol et.', 'The video file size could not be read; check that the link serves the file directly.'),
      tt_too_large: L('Video TikTok\'a tek parçada gönderilemeyecek kadar büyük (en çok 64 MB); daha küçük bir dosya kullan.', 'The video is too large to send to TikTok in one piece (64 MB at most); use a smaller file.'),
      tt_media_network: L('Video bağlantısına ulaşılamadı; bağlantının herkese açık olduğunu kontrol et.', 'The video link could not be reached; check that the link is public.'),
      tt_privacy_unavailable: L('Seçilen görünürlük bu TikTok hesabında artık yok; ayarlardan yeniden seç.', 'The chosen visibility is no longer available on this TikTok account; choose it again in the settings.'),
      tt_too_long: L('Video bu TikTok hesabının izin verdiği süreden uzun.', 'The video is longer than this TikTok account allows.'),
      tt_no_publish_scope: L('TikTok hesabının paylaşım izni yok; Bağlı hesaplar\'da "Paylaşım izni ver" ile yeniden bağla.', 'The TikTok account has no posting permission; reconnect it with "Allow posting" on Connected accounts.'),
      tt_unaudited_private: L('TikTok onayı bekleniyor: şimdilik yalnız "Sadece ben" paylaşılabilir ve TikTok hesabı gizli olmalı.', 'TikTok approval is pending: for now only "Only me" posts are possible and the TikTok account must be private.'),
      tt_user_banned: L('TikTok bu hesabın paylaşımını geçici olarak engelledi.', 'TikTok has temporarily blocked posting from this account.'),
      tt_spam_risk_too_many_posts: L('TikTok hesabının günlük paylaşım sınırı doldu; bir saat sonra yeniden denenir.', 'The TikTok account\'s daily posting limit is reached; it will be retried in an hour.'),
      tt_spam_risk_text: L('TikTok açıklama metnini spam olarak değerlendirdi; metni değiştirip yeniden planla.', 'TikTok flagged the caption as spam; change the text and schedule it again.'),
      tt_spam_risk: L('TikTok spam koruması bu paylaşımı reddetti.', 'TikTok\'s spam protection rejected this post.'),
      tt_upload_missing: L('TikTok yüklemeyi bulamadı; gönderinin TikTok\'ta çıkıp çıkmadığını kontrol et, çıkmadıysa yeniden dene.', 'TikTok could not find the upload; check whether the post went out on TikTok and retry if it did not.'),
      tt_processing_timeout: L('TikTok videoyu uzun süredir işliyor; gönderinin TikTok\'ta çıkıp çıkmadığını kontrol et.', 'TikTok has been processing the video for a long time; check whether the post went out on TikTok.'),
      tt_reached_active_user_cap: L('TikTok uygulama başına günlük paylaşım sınırına ulaşıldı; bir saat sonra yeniden denenir.', 'TikTok\'s daily posting cap for the app is reached; it will be retried in an hour.'),
      tt_bad_response: L('TikTok beklenmeyen bir yanıt verdi.', 'TikTok returned an unexpected response.'),
      tt_upload_expired: L('TikTok yükleme adresinin süresi doldu; yeniden dene.', 'The TikTok upload address expired; try again.'),
      tt_upload_partial: L('Video TikTok\'a eksik yüklendi; yeniden dene.', 'The video was only partly uploaded to TikTok; try again.'),
      tt_upload_network: L('Video TikTok\'a yüklenirken bağlantı koptu; gönderinin çıkıp çıkmadığını kontrol et.', 'The connection dropped while uploading the video to TikTok; check whether the post went out.'),
      tt_processing: L('TikTok videoyu işliyor; paylaşım birkaç dakika sürebilir, hazır olunca kendiliğinden tamamlanır.', 'TikTok is processing the video; posting can take a few minutes and completes automatically when ready.'),
      tt_network: L('TikTok\'a ulaşılamadı.', 'TikTok could not be reached.'),
      tt_refresh: L('TikTok bağlantısı yenilenemedi; sürerse hesabı yeniden bağla.', 'The TikTok connection could not be refreshed; if it continues, reconnect the account.'),
      tt_auth_budget: L('TikTok bağlantısı bu turda yenilenemedi; yeniden denenir.', 'The TikTok connection could not be refreshed this round; it will be retried.'),
      // YouTube (Data API v3 videos.insert)
      yt_opts: HATA.yt_opts,
      yt_title: HATA.yt_title,
      yt_description: HATA.yt_description,
      yt_private_locked: L('Video yüklendi ama YouTube gizliliği "Özel"e kilitledi (uygulama YouTube denetiminden geçene kadar); görünürlüğü YouTube Studio\'dan değiştir.', 'The video was uploaded, but YouTube locked it to "Private" (until the app passes the YouTube audit); change the visibility in YouTube Studio.'),
      yt_no_video: L('YouTube gönderisi için video bağlantısı gerekli.', 'A YouTube post needs a video link.'),
      yt_quota: L('YouTube günlük yükleme kotası doldu; sonra yeniden denenir.', 'The YouTube daily upload quota is reached; it will be retried later.'),
      yt_quotaexceeded: L('YouTube günlük yükleme kotası doldu; sonra yeniden denenir.', 'The YouTube daily upload quota is reached; it will be retried later.'),
      yt_uploadlimitexceeded: L('YouTube kanalının yükleme sınırı doldu; sonra yeniden dene.', 'The YouTube channel\'s upload limit is reached; try again later.'),
      yt_media_network: L('Video bağlantısına ulaşılamadı; bağlantının herkese açık olduğunu kontrol et.', 'The video link could not be reached; check that the link is public.'),
      yt_network: L('YouTube\'a ulaşılamadı.', 'YouTube could not be reached.'),
      yt_youtubesignuprequired: L('Bağlı Google hesabının YouTube kanalı yok; YouTube\'da kanal oluştur, sonra hesabı yeniden bağla.', 'The connected Google account has no YouTube channel; create a channel on YouTube, then reconnect the account.'),
      yt_media_length: L('Video bağlantısı dosya boyutunu bildirmedi; videoyu doğrudan indirilebilen bir bağlantıya koy.', 'The video link did not report a file size; put the video at a directly downloadable link.'),
      yt_upload_network: L('Video YouTube\'a yüklenirken bağlantı koptu; videonun kanalda çıkıp çıkmadığını kontrol et.', 'The connection dropped while uploading the video to YouTube; check whether the video went out on the channel.'),
      yt_bad_response: L('YouTube beklenmeyen bir yanıt verdi.', 'YouTube returned an unexpected response.'),
      yt_no_id: L('YouTube yanıtında video kimliği yoktu; videonun kanalda çıkıp çıkmadığını kontrol et.', 'The YouTube response had no video id; check whether the video went out on the channel.'),
      yt_refresh: L('YouTube bağlantısı yenilenemedi; hesabı yeniden bağla.', 'The YouTube connection could not be refreshed; reconnect the account.'),
      yt_no_upload_scope: L('YouTube hesabının yükleme izni yok; Bağlı hesaplar\'da "Paylaşım izni ver" ile yeniden bağla.', 'The YouTube account has no upload permission; reconnect it with "Allow posting" on Connected accounts.'),
      yt_auth: L('YouTube bağlantısının süresi doldu ya da izin geri alındı; hesabı yeniden bağla.', 'The YouTube connection expired or permission was revoked; reconnect the account.')
    };
    if (m[k]) return m[k];
    // Sağlayıcı kodları: ig_429, li_403, ig_forbidden, ig_500, tt_429, tt_502 ...
    var pk = /^(ig|li|tt|yt)_(429|quota|forbidden|\d{3})$/.exec(k);
    if (pk) {
      var ad = pk[1] === 'ig' ? 'Instagram' : pk[1] === 'tt' ? 'TikTok' : pk[1] === 'yt' ? 'YouTube' : 'LinkedIn';
      if (pk[1] === 'yt' && pk[2] === 'quota') return m.yt_quota;
      if (pk[2] === '429') return L(ad + ' istek sınırına ulaşıldı; sonra yeniden denenir.', ad + ' rate limit reached; it will be retried later.');
      if (pk[2] === 'quota') return m.ig_quota;
      if (pk[2] === 'forbidden') return L(ad + ' bu gönderi için izin vermedi; hesap izinlerini kontrol et.', ad + ' did not allow this post; check the account permissions.');
      return +pk[2] >= 500
        ? L(ad + ' geçici bir hata verdi', ad + ' returned a temporary error') + kp(pk[2]) + '.'
        : L(ad + ' gönderiyi kabul etmedi; metni ve medyayı kontrol et', ad + ' did not accept the post; check the text and media') + kp(pk[2]) + '.';
    }
    // LinkedIn: medya bağlantısı (li_media_404 dışı), yükleme (li_upload_400), işlenmemiş medyayla gönderi (li_post_422),
    // kalıcı ret + LinkedIn kodu (li_422:FIELD_LENGTH_TOO_LONG)
    var lm = /^li_(media|upload|post)_(\d{3})$/.exec(k);
    if (lm) return (lm[1] === 'media'
      ? L('Medya bağlantısı açılamadı; bağlantının herkese açık olduğunu kontrol et', 'The media link could not be opened; check that the link is public')
      : lm[1] === 'upload'
        ? L('Medya LinkedIn\'e yüklenemedi', 'The media could not be uploaded to LinkedIn')
        : L('LinkedIn medya hazır olmadığı için gönderiyi henüz almadı; yeniden denenir', 'LinkedIn did not take the post yet because the media is not ready; it will be retried')) + kp(lm[2]) + '.';
    var lk = /^li_(\d{3}):([A-Za-z0-9_]{1,48})$/.exec(k);
    if (lk) return L('LinkedIn gönderiyi kabul etmedi; metni ve medyayı kontrol et', 'LinkedIn did not accept the post; check the text and media') + kp(lk[1] + ', ' + lk[2]) + '.';
    // TikTok: video bağlantısı (tt_media_404), yükleme (tt_upload_413), spam koruması, öteki TikTok kodları (tt_<kod>)
    var tm = /^tt_(media|upload)_(\d{3})$/.exec(k);
    if (tm) return (tm[1] === 'media'
      ? L('Video bağlantısı açılamadı; bağlantının herkese açık olduğunu kontrol et', 'The video link could not be opened; check that the link is public')
      : L('Video TikTok\'a yüklenemedi', 'The video could not be uploaded to TikTok')) + kp(tm[2]) + '.';
    if (/^tt_spam_risk/.test(k)) return m.tt_spam_risk;
    // TikTok işleme hatası (tt_failed:<fail_reason>): kod olduğu gibi gösterilir
    var tf = /^tt_failed:([a-z0-9_]{1,64})$/.exec(k);
    if (tf) return L('TikTok videoyu işleyemedi', 'TikTok could not process the video') + kp(tf[1]) + '.';
    if (/^tt_[a-z0-9_]+$/.test(k)) return L('TikTok gönderiyi kabul etmedi', 'TikTok did not accept the post') + kp(k.slice(3)) + '.';
    // YouTube: video bağlantısı (yt_media_404), yükleme (yt_upload_500)
    var ym = /^yt_(media|upload)_(\d{3})$/.exec(k);
    if (ym) return (ym[1] === 'media'
      ? L('Video bağlantısı açılamadı; bağlantının herkese açık olduğunu kontrol et', 'The video link could not be opened; check that the link is public')
      : L('Video YouTube\'a yüklenemedi; videonun kanalda çıkıp çıkmadığını kontrol et', 'The video could not be uploaded to YouTube; check whether the video went out on the channel')) + kp(ym[2]) + '.';
    // YouTube: öteki kodlar yt_<reason> (ör. yt_invalidTitle, yt_media_404)
    if (/^yt_[A-Za-z0-9_]{1,64}$/.test(k)) return L('YouTube videoyu kabul etmedi', 'YouTube did not accept the video') + kp(k.slice(3)) + '.';
    return L('Bilinmeyen hata', 'Unknown error') + kp(k) + '.';
  }
  // ykux4 (D-4.3): süresi dolan (stale) iş de çoğunlukla kopan bağlantıdan; "Bağlı hesaplar" adımı onda da çıkar (ykux7: stale_not_connected da)
  function yenidenBaglaGerek(kod) { return /(^|:)(stale|stale_not_connected|reconnect|reconnect_required|token|not_connected|account_changed|ig_refresh|tt_refresh|tt_no_publish_scope|yt_refresh|yt_auth|yt_no_upload_scope)$/.test(String(kod || '')); }

  /* ---- Örnek kip: sahte sunucu (ağ yok) — studyo-kuyruk-ornek.js (Faz 9); dosya yoksa örnek istekleri ağ hatası döner ---- */
  // ykux2: plan kilidindeki soluk örnek liste de aynı kaynaktan, ayrı bir örnekle (örnek kipinin durumuna dokunmaz)
  function sahteYeni() {
    return window.Studyo && typeof window.Studyo.kuyrukSahte === 'function' ? window.Studyo.kuyrukSahte({
      EN: EN, L: L, LIMITS: LIMITS, MAX_MEDIA: MAX_MEDIA, MAX_GUN: MAX_GUN, PAY_MS: PAY_MS, GUN_MS: GUN_MS, turTahmin: turTahmin, uzantiTur: uzantiTur, TT_GIZLILIK: TT_GIZLILIK, BITTI: BITTI, uzunluk: uzunluk, yerelMs: yerelMs, isoAl: isoAl, msAl: msAl, simdi: simdi,
      get ORNEK_TASLAKLAR() { return ORNEK_TASLAKLAR; }
    }) : null;
  }
  var sahte = sahteYeni() || { kur: function () {}, d: function () { return null; }, istek: function () { return Promise.resolve({ status: 0, data: { ok: false, error: 'network' } }); } };

  /* ---- Örnek kip: durum gezintisi ---- */
  var DURUMLAR = [
    ['liste', L('Liste', 'List'), {}],
    ['takvim', L('Takvim', 'Calendar'), { takvim: '' }],
    ['bos', L('Boş kuyruk', 'Empty queue'), {}],
    ['kuyruga-al', L('Kuyruğa al', 'Add to queue'), { yeni: '' }],
    ['planla', L('Taslaktan planla', 'Schedule a draft'), { planla: '' }],
    ['gecmis', L('Geçmişten seç', 'Pick from history'), { gecmis: '' }],
    ['gecmis-bos', L('Geçmiş boş', 'History empty'), { gecmis: '' }],
    ['ayrinti-li', L('Ayrıntı: LinkedIn', 'Detail: LinkedIn'), { is: '1042' }],
    ['ayrinti-ig', L('Ayrıntı: Instagram', 'Detail: Instagram'), { is: '1044' }],
    ['ayrinti-tt', L('Ayrıntı: TikTok', 'Detail: TikTok'), { is: '1049' }],
    ['tiktok-ayarsiz', L('TikTok: ayar bekliyor', 'TikTok: settings needed'), { is: '1038' }],
    ['tiktok-gizli', L('TikTok: yalnız "Sadece ben"', 'TikTok: "Only me" only'), { duzenle: '1038' }],
    ['ayrinti-yt', L('Ayrıntı: YouTube', 'Detail: YouTube'), { is: '1037' }],
    ['youtube-ayarsiz', L('YouTube: ayar bekliyor', 'YouTube: settings needed'), { is: '1053' }],
    ['onay-bekliyor', L('Onay bekliyor', 'Awaiting approval'), { is: '1043' }],
    ['basarisiz', L('Başarısız', 'Failed'), { is: '1039' }],
    ['kontrol', L('Kontrol et', 'Needs check'), { is: '1040' }],
    ['yayinlandi', L('Yayınlandı', 'Published'), { is: '1036' }],
    ['kapali', L('Yayın kapalı (503)', 'Publishing off (503)'), {}],
    ['kapali-taslak', L('Yayın kapalı + taslak', 'Publishing off + draft'), { planla: '' }],
    ['hata', L('Hata', 'Error'), {}]
  ];
  var DURUM_HARITA = {};
  DURUMLAR.forEach(function (d) { DURUM_HARITA[d[0]] = d[2]; });
  var durumNav = null;
  function ornekArayuz() {
    var bant = $('#kq-ornek');
    if (bant) bant.hidden = false;
    if (durumNav || !bant) return;
    var liste = h('ul', { class: 'kq-durum-liste' });
    DURUMLAR.forEach(function (d) {
      liste.appendChild(h('li', null, h('a', { href: '#ornek&d=' + d[0], 'data-d': d[0], 'data-ck-perf': d[0] === 'takvim' ? 'filtre' : null, text: d[1] })));
    });
    /* Faz 6: yatay kaydırıcıda odaklanan bağlantı kenarda yarım kalmasın; halka kırpılmaz (WCAG 2.4.7/2.4.11) */
    liste.addEventListener('focusin', function (e) {
      var a = e.target; if (!a || a.tagName !== 'A') return;
      var pay = parseFloat(getComputedStyle(liste).paddingLeft) || 4, lr = liste.getBoundingClientRect(), ar = a.getBoundingClientRect();
      if (ar.left < lr.left + pay) liste.scrollLeft -= lr.left + pay - ar.left;
      else if (ar.right > lr.right - pay) liste.scrollLeft += ar.right - (lr.right - pay);
    });
    durumNav = h('nav', { class: 'kq-durumlar', id: 'kq-durumlar', 'aria-labelledby': 'kq-durumlar-b', tabindex: '-1' }, [
      h('p', { class: 'kq-durumlar-b', id: 'kq-durumlar-b', text: L('Örnek durumlar', 'Sample states') }), liste
    ]);
    bant.parentNode.insertBefore(durumNav, bant.nextSibling);
  }
  function durumNavYaz() {
    if (!durumNav) return;
    var d = sahte.d();
    Array.prototype.forEach.call(durumNav.querySelectorAll('a[data-d]'), function (a) {
      if (a.getAttribute('data-d') === d) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  /* ---- Yönlendirme ---- */
  var kok = $('#kq-kok');
  var tur = 0, ilkGorunum = true, bekleyenNot = null, kopyaOn = null;
  var formKoru = null; // ykux14 (A-1.7): açık formun kirli koruması { form, kirliMi(), metin }
  var PANEL = { misafir: $('#kq-misafir'), yakinda: $('#kq-yakinda'), acik: $('#kq-acik') };
  function goster(ad) { Object.keys(PANEL).forEach(function (k) { if (PANEL[k]) PANEL[k].hidden = k !== ad; }); }
  // Odak izi: yeniden çizimden önce odak nerede? Durum gezintisi → orada kalır; kök içi → aynı anahtara döner
  // (data-odak-anahtar > sekme href), yoksa başlığa. Yükleme sırasında odak body'ye düşmesin diye bildirimde bekler.
  var odakIz = null;
  function odakYakala() {
    var a = document.activeElement;
    if (!a || a === document.body || a === document.documentElement) return;
    if (durumNav && durumNav.contains(a)) { odakIz = { nav: true }; return; }
    if (!kok.contains(a)) { odakIz = null; return; }
    if (a.getAttribute('data-odak-anahtar')) odakIz = { sec: '[data-odak-anahtar="' + a.getAttribute('data-odak-anahtar') + '"]' };
    else if (a.classList.contains('kq-sekme') && a.getAttribute('href')) odakIz = { sec: 'a.kq-sekme[href="' + a.getAttribute('href').replace(/"/g, '') + '"]' };
    else odakIz = { kok: true };
  }
  function odakGeri(baslik) {
    var iz = odakIz; odakIz = null;
    if (iz && iz.nav) return true;
    var hedef = iz && iz.sec ? kok.querySelector(iz.sec) : null;
    if (hedef && !hedef.hidden) { hedef.focus(); return true; }
    return false;
  }
  // Faz 9 C-2: HTML'deki statik iskelet ([data-boot] öğeleri, liste kabında; ykux10 G-5.1) ilk çizimde bir kez kaldırılır
  var bootVar = true;
  function bootKaldir() {
    if (!bootVar) return;
    bootVar = false;
    Array.prototype.forEach.call(document.querySelectorAll('#kq-kok [data-boot], #kq-acik [data-boot]'), function (bt) { bt.remove(); });
  }
  /* ---- ykux10 (§2-O6, G-5.1): yükleniyor — araç çubuğu önde, altında kit ck-iskelet (nihai boyutta, görünür metin yok) ----
     tur: 'liste' (1 grup başlığı + 4 satır) | 'takvim' (7 gün; dar ekranda ilk 3 gün, CSS) | 'sayfa' (ayrıntı, form, seçim: geri satırı,
     başlık, kart). Kök hemen aria-busy olur. İlk açılışta HTML'deki statik iskelet (liste biçimi) hemen bu iskelete çevrilir; sayfa
     içi geçişte iskelet 300 ms sonra çizilir, yanıt daha önce gelirse hiç çizilmez (eski görünüm bekler; bosalt zamanlayıcıyı iptal
     eder). Çizilince #kq-canli'ye tek duyuru ("Yükleniyor…"). Odak kökteyse (inceleme 2) önce yükleme araç çubuğundaki aynı öğeye
     (sekme: odakIz.sec), yoksa adı olan iskelet kabına (role=group, "Yükleniyor"); odak body'ye düşmez, adsız kaba da düşmez.
     ykux12 inceleme 3: takvimde ok ile hafta değişirken (odak ‹/› okunda) başlık ve hafta çubuğu GERÇEK çizilir (yeni haftanın aralığı ve
     okları; veri gerekmez), iskelet yalnız hafta gövdesini kaplar: yavaş ağda da odak okta kalır, art arda basış bir sonraki haftaya geçer. */
  var YUK_MS = 300, yukZ = 0, yukNo = 0;
  function isk(ek) { return h('span', { class: 'ck-iskelet' + (ek ? ' ' + ek : '') }); }
  function iskSatirlar(n) {
    var liste = h('div', { class: 'kq-liste rows' });
    for (var i = 0; i < n; i++) liste.appendChild(h('div', { class: 'kq-isk-satir' }, [isk('ck-iskelet--metin kq-isk-saat'), isk('ck-iskelet--metin kq-isk-kanal'), isk('ck-iskelet--metin ck-iskelet--w80'), isk('ck-iskelet--metin kq-isk-rozet')]));
    return liste;
  }
  function iskelet(tur, govde) {
    var ic;
    if (tur === 'liste') {
      // tas2-kuyruk: gelen görünümün kuruluşu (sahnede sıradaki kart + liste, panelde ilgi bekleyenler); HTML'deki açılış iskeletiyle aynı
      ic = [
        h('div', { class: 'tq-sahne' }, [isk('ck-iskelet--metin tq-isk-et'), isk('ck-iskelet--baslik tq-isk-tarih'),
          h('div', { class: 'tq-kart tq-isk-kart' }, [isk('ck-iskelet--metin kq-isk-gun'), isk('ck-iskelet--metin'), isk('ck-iskelet--metin ck-iskelet--w80'), isk('ck-iskelet--metin ck-iskelet--w60')]),
          isk('ck-iskelet--metin tq-isk-et tq-isk-sonra'), iskSatirlar(3)]),
        h('div', { class: 'tq-panel' }, [isk('ck-iskelet--baslik kq-isk-bolum'), iskSatirlar(2)])
      ];
    } else if (tur === 'takvim') {
      var hafta = h('div', { class: 'kq-hafta kq-isk-hafta' });
      // ykux12: gün başlığı kabı ve tek satır hafta çubuğu (‹ aralık ›) gerçek görünümün ölçüsünde
      for (var i = 0; i < 7; i++) hafta.appendChild(h('div', { class: 'kq-gun' }, [h('div', { class: 'kq-gun-bas' }, h('div', { class: 'kq-gun-ad' }, isk('ck-iskelet--metin kq-isk-gun'))), isk('ck-iskelet--satir kq-isk-cip')]));
      ic = govde ? [hafta] : [isk('ck-iskelet--baslik kq-isk-bolum'), h('div', { class: 'kq-hafta-bar' }, [isk('kq-isk-ok'), h('div', { class: 'kq-hafta-orta' }, isk('ck-iskelet--metin kq-isk-aralik')), isk('kq-isk-ok')]), hafta];
    } else {
      ic = [isk('ck-iskelet--metin kq-isk-geri'), isk('ck-iskelet--baslik ck-iskelet--w60'),
        h('div', { class: 'sheet kq-isk-kart' }, [isk('ck-iskelet--metin ck-iskelet--w40'), isk('ck-iskelet--satir'), isk('ck-iskelet--metin ck-iskelet--w80'), isk('ck-iskelet--metin ck-iskelet--w60')])];
    }
    return h('div', { class: 'kq-yuk', 'data-kq-yuk': tur, tabindex: '-1', role: 'group', 'aria-label': L('Yükleniyor', 'Loading') }, h('div', { class: 'kq-yuk-ic' + (tur === 'liste' ? ' tq-iki' : ''), 'aria-hidden': 'true' }, ic));
  }
  function yukleniyor(tur, hafta) {
    tur = tur === 'liste' || tur === 'takvim' ? tur : 'sayfa';
    clearTimeout(yukZ);
    kok.setAttribute('aria-busy', 'true');
    odakYakala();
    var var0 = kok.querySelector('.kq-yuk'), ilk = bootVar;
    // ok geçişi: odak takvimin ‹/› okunda (inceleme 3) → gerçek başlık + çubuk, iskelet yalnız gövde
    var okHafta = tur === 'takvim' && typeof hafta === 'number' && odakIz && /^\[data-odak-anahtar="hafta-(onceki|sonraki)"\]$/.test(odakIz.sec || '') ? String(hafta) : null;
    // aynı iskelet zaten çizili (art arda iki yükleme); HTML'deki statik iskelet her zaman bu iskeletle değişir (bootVar kapanır);
    // ok geçişinde başka haftaya basıldıysa çubuk o haftayla yeniden çizilir
    if (var0 && !ilk && var0.getAttribute('data-kq-yuk') === tur && var0.getAttribute('data-kq-hafta') === okHafta) return;
    var no = ++yukNo;
    function ciz() {
      if (no !== yukNo) return; // bu arada görünüm çizildi ya da yeni yükleme başladı
      var a = document.activeElement, odakKokte = kok.contains(a) && a !== kok;
      var dus = odakKokte || (odakIz && !odakIz.nav && a === document.body);
      bootKaldir();
      bosalt(kok);
      var yk = iskelet(tur, okHafta !== null), cubuk = tur !== 'sayfa' ? ustCubuk(tur, 'yuk') : null;
      if (cubuk) kok.appendChild(cubuk);
      if (okHafta !== null) {
        var ar = haftaBilgi(+okHafta, simdi()).aralik;
        kok.appendChild(haftaBaslik(ar));
        kok.appendChild(haftaBar(+okHafta, ar));
        yk.setAttribute('data-kq-hafta', okHafta);
      }
      kok.appendChild(yk);
      if (okHafta !== null && window.ck && window.ck.baslat) window.ck.baslat(kok.querySelector('.kq-hafta-bar')); // ipucu: Esc (kit)
      var hedef = dus && cubuk && odakIz && odakIz.sec ? kok.querySelector(odakIz.sec) : null;
      if (hedef) hedef.focus(); else if (dus) yk.focus();
      if (!ilk && !var0) duyur(L('Yükleniyor…', 'Loading…')); // iskelet zaten çiziliyken (ok art arda) yeniden söylenmez
    }
    if (ilk || var0) ciz(); else yukZ = setTimeout(ciz, YUK_MS);
  }
  function bitti(baslik) {
    tekrar = null; // inceleme 4: Tekrar dene izi yalnız hemen ardından gelen görünüm için (başarılı çizim de siler)
    kok.removeAttribute('aria-busy');
    if (window.ckKesik) window.ckKesik(kok); // Faz 7 C1: masaüstünde kırpılan özet tam metni title ile verir
    if (!odakGeri(baslik) && !ilkGorunum && baslik) odakla(baslik);
    ilkGorunum = false;
  }
  function rota(zorla) {
    goster('acik');
    aktifTaslak = 0;
    var hs = location.hash.slice(1);
    // Yalnız öğe kimliği olan çapa (#icerik, #kq-durumlar): görünüm değişmez
    if (hs && !/[=&]/.test(hs) && hs !== 'ornek' && document.getElementById(hs) && !zorla) return;
    var p = hashParams();
    if (hs && !/[=&]/.test(hs) && hs !== 'ornek' && document.getElementById(hs)) p = {};
    if (MOCKHOST && sahip(p, 'ornek')) ORNEK = true;
    if (ORNEK) {
      ornekArayuz();
      if (p.d && DURUM_HARITA[p.d] && p.d !== sahte.d()) sahte.kur(p.d);
      else if (sahte.d() === null) sahte.kur(DURUM_HARITA[p.d] ? p.d : 'liste');
      var g = DURUM_HARITA[p.d];
      if (g && !('is' in p || 'yeni' in p || 'duzenle' in p || 'takvim' in p || 'planla' in p || 'gecmis' in p)) Object.keys(g).forEach(function (k) { p[k] = g[k]; });
      durumNavYaz();
    }
    odakYakala();
    tazeleDur(); listeTazeleDur(); // ykux1 / ykux5: sayfa değişince ayrıntı ve liste tazelemesi biter
    var my = ++tur;
    var ko = kopyaOn; kopyaOn = null; // ykux4: "Bu metinle yeni gönderi" yalnız hemen ardından gelen #yeni'de kullanılır
    var gorunum = 'yeni' in p || p.duzenle || p.is || 'takvim' in p || 'gecmis' in p;
    // Bekleyen ?taslak / ?ek "Yeni gönderi" formunu zaten açar: #yeni ile gelinse de önce onlar tüketilir
    var bekleyenEngel = p.duzenle || p.is || 'takvim' in p || 'gecmis' in p;
    if (ORNEK && 'planla' in p) return taslakYukle(ORNEK_TASLAK.id, my);
    if (taslakBekliyor && !bekleyenEngel) return taslakYukle(taslakBekliyor, my);
    if (ekBekliyor && !bekleyenEngel) return ekYukle(my);
    if (kutBekliyor && !bekleyenEngel) return kutYukle(my);
    if ('gecmis' in p) return gecmisSec(my);
    if ('yeni' in p) return formGoster(null, p.gun || '', my, ko || undefined);
    if (p.duzenle) return isYukle(p.duzenle, my, true);
    if (p.is) return isYukle(p.is, my, false);
    return listeYukle('takvim' in p, parseInt(p.hafta, 10) || 0, my);
  }

  // Sabit paneller HTML'de: 503 not_ready → "Yakında — Pro", 401 → giriş sayfası. Diğer hatalar kuyruk alanında.
  function panelBitti(ad, baslikSec) {
    bootKaldir();
    bosalt(kok);
    kok.removeAttribute('aria-busy');
    goster(ad);
    var bas = $(baslikSec);
    var iz = odakIz; odakIz = null;
    if (!(iz && iz.nav) && !ilkGorunum && bas) odakla(bas);
    ilkGorunum = false;
  }
  // o.gonderi (ykux9, Y-2): ayrıntı yüklenemedi — başlık gönderiyi söyler, "Tekrar dene"nin yanında "Kuyruğa dön"
  /* ykux10 (§2-O5/O6, Ç9, G-6.1): kit ck-durum ck-durum--hata — ikon, başlık, metin, ikincil "Tekrar dene" (bulunamadıda yok: yeniden
     sormak sonucu değiştirmez) ve ayrı satırda ck-durum__kod. Cümle düğme adıyla aynı ("tekrar dene"). role=alert yalnız Tekrar dene'ye
     basıldıktan sonra gelen hata ekranında (tekrar); ilk açılışta sessiz. o.ust ('liste' | 'takvim'): araç çubuğu yerinde kalır
     (sekmeler; yeni iş düğmesi yok, sayfada vurgulu düğme olmaz).
     İnceleme 1: Tekrar dene'ye basınca düğme hemen "Deneniyor…" + aria-busy olur (300 ms iskelet kuralından bağımsız geri bildirim).
     Yine hata gelirse eski kutu en az TEKRAR_MS görünür kalır (bekleyen iskelet çizimi iptal), sonra kutu role=alert ile yeniden
     çizilir, odak yeni Tekrar dene'ye döner (data-odak-anahtar; başlığa atlayıp alert'le iki kez okunmaz) ve "Son deneme: SS:DD" eklenir. */
  var TEKRAR_MS = 400, tekrar = null; // { tur, an, dugme, ertelendi }
  function sayfaHata(res, my, yeniden, o) {
    if (my !== tur) return;
    bekleyenNot = null; // ykux4: hata sayfasında okunmayan not sonraki görünümde başka bir işin üstüne düşmez
    var kod = hataKodu(res), gonderi = !!(o && o.gonderi), ust = o && o.ust;
    if (kod === 'not_ready') {
      var tn = $('#kq-taslak-not'), tno = $('#kq-taslak-no');
      if (tn) tn.hidden = !aktifTaslak;
      if (tno && aktifTaslak) tno.textContent = '#' + aktifTaslak;
      return panelBitti('yakinda', '#kq-yakinda-b');
    }
    if (kod === 'auth') {
      // Kapılı sayfa: #kq-misafir kalktı (S7). Oturum düşmüşse giriş sayfasına, dönüşte buraya (giris-kapisi.js ile aynı ?r=).
      if (PANEL.misafir) return panelBitti('misafir', '#kq-misafir-b');
      if (!ORNEK) { location.replace(YOL.giris + '?r=' + encodeURIComponent(location.pathname.replace(/\.html$/, ''))); return; }
    }
    var uyar = !!(tekrar && tekrar.tur === my);
    if (uyar && !tekrar.ertelendi && tekrar.dugme && kok.contains(tekrar.dugme)) {
      var kalan = TEKRAR_MS - (Date.now() - tekrar.an);
      if (kalan > 0) { tekrar.ertelendi = true; clearTimeout(yukZ); yukNo++; setTimeout(function () { sayfaHata(res, my, yeniden, o); }, kalan); return; }
    }
    bosalt(kok);
    var yok = kod === 'not_found';
    var b = h('h2', { class: 'ck-durum__baslik', tabindex: '-1', text: yok ? L('Gönderi bulunamadı', 'Post not found')
      : gonderi ? L('Gönderi yüklenemedi', 'The post could not be loaded') : L('Kuyruk yüklenemedi', 'The queue could not be loaded') });
    var metin = yok ? hataMetni(kod) : kod === 'network' ? L('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.', 'Could not connect. Check your connection and try again.')
      : res && res.status === 403 && kod === 'forbidden' ? formHataMetni(res, kod) : L('Sunucuda bir sorun oldu. Biraz sonra yeniden dene.', 'There was a problem on the server. Try again in a moment.');
    var kutu = h('section', { class: 'sheet kq-durum-kutu ck-durum ck-durum--hata', role: uyar ? 'alert' : null }, [durumIkon('kontrol', 'ck-durum__ikon'), b,
      h('p', { class: 'ck-durum__metin', text: metin }),
      h('div', { class: 'ck-durum__eylem kq-dugmeler' }, [
        yok ? null : h('button', { type: 'button', class: 'btn btn-cizgi', text: L('Yeniden dene', 'Try again'), 'data-odak-yenile': '', 'data-odak-anahtar': 'kq-tekrar', onclick: function () {
          var dg = this;
          if (dg.getAttribute('aria-busy') === 'true') return;
          dg.setAttribute('aria-busy', 'true'); dg.textContent = L('Deneniyor…', 'Retrying…');
          tekrar = { tur: tur + 1, an: Date.now(), dugme: dg };
          (yeniden || rota)(true);
        } }),
        yok || gonderi ? h('a', { class: 'btn btn-cizgi', href: lnk('liste'), text: L('Kuyruğa dön', 'Back to the queue') }) : null
      ]),
      kodSatiri(kod),
      uyar ? h('p', { class: 'kq-son-deneme', text: L('Son deneme: ', 'Last attempt: ') + ist(Date.now()).saat }) : null
    ]);
    if (ust === 'liste' || ust === 'takvim') kok.appendChild(ustCubuk(ust, 'hata'));
    kok.appendChild(kutu);
    bitti(b);
  }

  /* ---- Üst çubuk: görünüm sekmeleri ---- */
  /* kip: yok = olağan (Geçmişten seç + tek birincil Gönderi ekle). 'bos' (ykux10 G-3.1): kuyruk boşken yeni iş yolları yalnız boş durum
     kartında (tek ad, tek birincil); 'hata': sekmeler yerinde, düğme yok; 'yuk': sekmeler + düğme yerinde iskelet (sonuç bilinmeden düğme
     çizilmez). ykux2: plan kilitliyken "Gönderi ekle" ve "Geçmişten seç" çizilmez (yeni iş kapalı); sekmeler kalır */
  function ustCubuk(aktif, kip) {
    function sekme(ad, q, metin) {
      return h('a', { class: 'kq-sekme', href: lnk(q), 'aria-current': aktif === ad ? 'page' : null, 'data-ck-perf': ad === 'liste' ? 'sekme' : null, text: metin });
    }
    var eylem = null;
    if (kip === 'yuk') eylem = planKilitli() ? null : h('div', { class: 'kq-ust-eylem', 'aria-hidden': 'true' }, [h('span', { class: 'ck-iskelet kq-isk-dugme kq-isk-gecmis' }), h('span', { class: 'ck-iskelet kq-isk-dugme kq-isk-ekle' })]);
    else if (!kip && !planKilitli()) eylem = h('div', { class: 'kq-ust-eylem' }, [
      h('a', { class: 'btn btn-cizgi', href: lnk('gecmis'), text: L('Geçmişten seç', 'Pick from history') }),
      h('a', { class: 'btn btn-ana', href: lnk('yeni'), text: L('Gönderi ekle', 'Add a post') })
    ]);
    return h('div', { class: 'kq-ust' }, [
      h('nav', { class: 'kq-sekmeler', 'aria-label': L('Görünüm', 'View') }, [sekme('liste', 'liste', L('Liste', 'List')), sekme('takvim', 'takvim', L('Takvim', 'Calendar'))]),
      eylem
    ]);
  }

  function isMs(j) { return msAl(j.run_at); }
  function siraFn(a, b) {
    var x = isMs(a), y = isMs(b);
    if (!isFinite(x) && !isFinite(y)) return a.id - b.id;
    if (!isFinite(x)) return 1;
    if (!isFinite(y)) return -1;
    return x === y ? a.id - b.id : x - y;
  }
  function ilkSatir(s) {
    var t = String(s || '').split('\n').filter(function (x) { return x.trim(); })[0] || '';
    return uzunluk(t) > 90 ? Array.from(t).slice(0, 88).join('') + '…' : t;
  }
  // Listede iş adı: metnin ilk satırı; metinsiz Hikâye'de biçim adı
  function isAdi(j) {
    var t = ilkSatir(j.body);
    if (t) return t;
    return j.platform === 'instagram' && igBicim(j) === 'story' ? L('Hikâye (metinsiz)', 'Story (no text)') : '';
  }
  /* ykux11 (G-1.4): kanal işareti — satır ailesinin .rw-i'si, 20 px tek renk çizgi ikon (kit ck-ikon, currentColor). LinkedIn ve Instagram
     raydaki çizimler (LinkedIn gönderisi, Instagram açıklaması); TikTok ve YouTube Bağlı hesaplar'daki çizimler (smc-hesap.js PIKON):
     ürün içinde bir kanal tek ikonla görünür. Kanal adı meta satırında yazılı; ikon süs (aria-hidden) */
  var KANAL_IKON = {
    linkedin: [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }], ['path', { d: 'M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7' }]],
    instagram: [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }], ['circle', { cx: 12, cy: 12, r: 4 }], ['path', { d: 'M17.5 6.5v.01' }]],
    tiktok: [['path', { d: 'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5' }], ['path', { d: 'M14 4c.5 2.5 2.5 4 5 4' }]],
    youtube: [['rect', { x: 2.5, y: 5.5, width: 19, height: 13, rx: 4 }], ['path', { d: 'M10 9.5v5l4.5-2.5z' }]]
  };
  function kanalIkon(p) {
    var parca = KANAL_IKON[p];
    if (!parca) return h('span', { class: 'rw-i kq-kanal-ikon', 'aria-hidden': 'true' });
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    [['class', 'ck-ikon rw-i kq-kanal-ikon'], ['viewBox', '0 0 24 24'], ['aria-hidden', 'true'], ['focusable', 'false'], ['data-kanal', p]].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    parca.forEach(function (x) {
      var e = document.createElementNS(NS, x[0]);
      Object.keys(x[1]).forEach(function (k) { e.setAttribute(k, String(x[1][k])); });
      svg.appendChild(e);
    });
    return svg;
  }
  /* ykux11 (G-1.4): satırın meta metni "LinkedIn · Video · AI Video" — tür, biçim ve kaynak rozet değil metin (sağ uçta yalnız durum
     rozeti). Örnek satırda (örnek kip, kilit arkasındaki soluk liste) "örnek" de burada */
  function metaParcalar(j) {
    var b = j && j.platform === 'instagram' ? igBicim(j) : '', l = [KANAL[j.platform] || String(j.platform || '')];
    if (b === 'story' || b === 'carousel') l.push(BICIM_AD[b]);
    else if (isTur(j) === 'video') l.push(L('Video', 'Video'));
    if (j.kaynak === 'aivideo') l.push(L('AI Video', 'AI Video'));
    if (ORNEK || kilitOrnekCiz) l.push(L('örnek', 'sample'));
    return l;
  }
  /* ykux11 inceleme: meta parçaları bölünmez span ("LinkedIn ·"), aralarında düz boşluk — dar ekranda yalnız parça sınırında satır
     kırılır ("Instag|ram", "AI / Video" yok), satırın ayracı başta kalmaz; metin yine "LinkedIn · Video · AI Video" */
  function metaEl(l) {
    var c = [];
    l.forEach(function (x, i) {
      if (i) c.push(' ');
      c.push(h('span', { class: 'kq-meta-p', text: x + (i < l.length - 1 ? ' ·' : '') }));
    });
    return h('span', { class: 'rw-m kq-meta' }, c);
  }
  /* Tarihsiz iş: tarihli listelerde (İlgini bekleyenler, Bitenler) sütunda "Tarih yok"; gün gruplu listede "Tarihi yok" başlığı zaten
     söylüyor — "—" okunmaz (aria-hidden) ve dar ekranda gizli (meta satırı "— · LinkedIn" diye başlamaz) */
  function saatEl(ms, tarihli) {
    if (isFinite(ms)) return h('span', { class: 'kq-saat', text: tarihli ? kisaTarih(ms) : ist(ms).saat });
    return tarihli ? h('span', { class: 'kq-saat', text: L('Tarih yok', 'No date') }) : h('span', { class: 'kq-saat kq-saat-yok', 'aria-hidden': 'true', text: '—' });
  }
  function satir(j, tarihli) {
    var ms = isMs(j);
    // Faz 8 C8: satır ailesi (.rows/.rw); li yerine role=listitem kap, bağlantı rolü korunur; metin sütunu ≤80ch.
    // ykux5: data-kq-is = yerinde güncellenecek satır; data-odak-anahtar = yeniden çizimde odak aynı işe döner; yayınlanan satır soluk
    // ykux11 (G-1.4): saat · .rw-i kanal ikonu · .rw-b (.rw-t başlık + .rw-m meta) · .rw-x yalnız durum rozeti. Geniş ekranda saat sol
    // sütunda, dar ekranda (CSS: .rw-b display:contents) meta satırının başında; DOM sırası tek (bağlantının adı iki genişlikte aynı)
    return h('div', { class: 'kq-satir-o' + (j.state === 'yayinlandi' ? ' kq-satir-yayinda' : ''), role: 'listitem', 'data-kq-is': String(j.id) }, h('a', { class: 'kq-satir rw', href: lnk('is=' + j.id), 'data-odak-anahtar': 'is-' + j.id }, [
      saatEl(ms, tarihli),
      kanalIkon(j.platform),
      h('span', { class: 'rw-b kq-satir-b' }, [
        h('span', { class: 'kq-ozet rw-t', 'data-ck-kes': '', text: isAdi(j) || L('(boş metin)', '(empty text)') }),
        metaEl(metaParcalar(j))
      ]),
      h('span', { class: 'kq-satir-son rw-x' }, durumRozet(j))
    ]));
  }

  /* ---- Liste ve takvim ---- */
  function listeYukle(takvim, hafta, my) {
    // Faz 5 C-5: liste/takvim yeniden yüklenirken "Yükleniyor…" kabı çökertmesin; eski yükseklik --gm-min ile tutulur
    var tut = kok.querySelector('.tq-iki, .kq-hafta') ? kok.offsetHeight : 0;
    if (tut) { kok.setAttribute('data-gm-list', ''); kok.style.setProperty('--gm-min', tut + 'px'); }
    yukleniyor(takvim ? 'takvim' : 'liste', hafta);
    api('GET', '/publish/jobs').then(function (res) {
      // Faz 9 C-6: sekme/filtre sonrası yeniden çizim tıklamanın boyamasından sonraki kareye (rAF → görev); ilk görünüm hemen
      function ciz() {
        if (tut) requestAnimationFrame(function () { kok.style.removeProperty('--gm-min'); });
        if (my !== tur) return;
        if (!res.data || !res.data.ok) return sayfaHata(res, my, null, { ust: takvim ? 'takvim' : 'liste' });
        var jobs = Array.isArray(res.data.jobs) ? res.data.jobs : [];
        destekYaz(res.data);
        // ykux2: kilitli ve iş yoksa liste yerine kilit görünümü (soluk örnek liste + kilit kartı); işi olan kilitli hesap listesini görür
        if (!takvim && !jobs.length && planKilitli()) return kilitSayfa(my, 'liste');
        if (takvim) takvimGoster(jobs, hafta); else listeGoster(jobs);
        listeTazeleKur(jobs, takvim ? 'takvim' : 'liste', hafta);
        hesapOku(); // tas2-kuyruk: bağlı hesabın adı (sayfa başına bir kez)
      }
      if (ilkGorunum) ciz(); else requestAnimationFrame(function () { setTimeout(ciz, 0); });
    });
  }
  /* E5 (D07): Editör bayrağı — hak-cip.js smcHak.editor {acik} (bilinmiyorsa son bilinen sessionStorage smc-editor; '1' açık,
     'k' kilitli = kapalı sayılır; palet-veri.js edAcik ile aynı kaynak). Açıkken boş kuyruk videonun yolunu da anlatır. */
  function edAcik() {
    var hk = window.smcHak, e = hk && hk.editor;
    if (e && (e.acik === true || e.acik === false)) return e.acik;
    try { return window.sessionStorage.getItem('smc-editor') === '1'; } catch (x) { return false; }
  }
  // Boş kutunun Editör parçası: kutunun SONUNDA ayrı satır (kısa cümle + ikincil "Editörü aç"). Ana düğme grubu (tek birincil) değişmez;
  // bayrak geç gelse ya da kapansa da yalnız bu satır eklenir/kalkar, birincil yerinden oynamaz. Bayrak kapalıyken kutu bugünkü hâliyle.
  function bosEditorYaz(sec) {
    if (!sec) return;
    var acik = edAcik(), parca = sec.querySelector('.kq-bos-editor');
    if (acik === !!parca) return;
    if (!acik) { parca.remove(); sec.removeAttribute('data-kq-editor'); return; }
    sec.setAttribute('data-kq-editor', '');
    sec.appendChild(h('div', { class: 'kq-bos-editor' }, [
      h('p', { text: L('Editör\'de dışa aktardığın videoyu Yayınla / Paylaş ile ekle.', 'To add a video from the Editor, export it and use Publish / Share.') }),
      h('a', { class: 'btn btn-cizgi kq-editor-ac', href: EN ? '/en/editor' : '/editor', text: L('Editörü aç', 'Open the Editor') })
    ]));
  }
  // bayrak kuyruk çizildikten sonra gelirse (ilk açılış, /gen/quota geç) açık boş kutu yerinde güncellenir
  document.addEventListener('smc:editor', function () { bosEditorYaz(kok && kok.querySelector('.kq-bos')); });
  /* ykux10 (G-3.1/3.3, §2-O6): kit ck-durum — raydaki Yayın kuyruğu (takvim) ikonu, başlık, cümle, eylemler. Araç çubuğunda yeni iş düğmesi
     yok (ustCubuk 'bos'): #yeni'ye giden tek ad "Gönderi yaz". ≤ 560 px'te düğmeler alt alta, 48 px (CSS) */
  function bosGoster(kap) {
    var b = h('h2', { class: 'ck-durum__baslik', tabindex: '-1', text: L('Kuyruk boş', 'The queue is empty') });
    // tek birincil (Geçmişten seç; panel.js data-ck-birincil verir), öteki eylemler ikincil çizgi düğme
    var sec = h('section', { class: 'sheet kq-bos ck-durum' }, [durumIkon('takvim', 'ck-durum__ikon'), b,
      h('p', { class: 'ck-durum__metin', text: L('Henüz planlanmış gönderi yok. Stüdyo\'da ürettiğin bir taslağı geçmişten seç ya da metni kendin yaz; gün ve saatini seç, onayla. Zamanı gelince yayınlanır.', 'No posts are scheduled yet. Pick a draft you made in Studio from history or write the text yourself; pick a day and time and approve it. It is published when the time comes.') }),
      h('div', { class: 'ck-durum__eylem kq-dugmeler' }, [
        h('a', { class: 'btn btn-ana', href: lnk('gecmis'), text: L('Geçmişten seç', 'Pick from history') }),
        h('a', { class: 'btn btn-cizgi', href: lnk('yeni'), text: L('Gönderi yaz', 'Write a post') }),
        h('a', { class: 'btn btn-cizgi', href: YOL.masa, text: L('Stüdyo\'da taslak üret', 'Write a draft in Studio') })
      ])
    ]);
    bosEditorYaz(sec);
    (kap || kok).appendChild(sec);
    return b;
  }
  // Açık işler gün gün (liste ve kilitteki örnek liste aynı yapıyla); iş yoksa null
  function gunTablosu(acik) {
    var gruplar = [], son = null;
    acik.forEach(function (j) {
      var ms = isMs(j), k = isFinite(ms) ? ist(ms).gun : '-';
      if (!son || son.k !== k) { son = { k: k, ms: ms, isler: [] }; gruplar.push(son); }
      son.isler.push(j);
    });
    if (!gruplar.length) return null;
    var tablo = h('div', { class: 'kq-tablo' });
    gruplar.forEach(function (g) {
      var bas = g.k === '-' ? L('Tarihi yok', 'No date') : gunBaslik(g.k, ist(g.ms));
      var ul = h('div', { class: 'kq-liste rows', role: 'list', 'data-gm-list': '' });
      g.isler.forEach(function (j) { ul.appendChild(satir(j)); });
      // tas2: geniş ekranda tarih sütunu dar; etiket kendi satırına iner, ayraç satır sonunda kalmaz (css .tq-ayrac)
      var p = bas.split(' · ');
      tablo.appendChild(h('section', { class: 'kq-grup' }, [h('h3', { class: 'kq-gun-baslik' }, [h('span', null, p.length > 1 ? [h('span', { class: 'tq-etiket', text: p[0] }), h('span', { class: 'tq-ayrac', text: ' · ' }), p[1]] : [bas])]), ul]));
    });
    return tablo;
  }

  /* ---- ykux2: plan kilidi görünümü (liste boşken, #yeni, #gecmis, ?taslak / ?ek / ?kutuphane) ----
     Kit §14: ck-kilitli > [inert] soluk örnek liste + ck-kilit-kart ck-durum ck-durum--kilit. Örnek satırlar studyo-kuyruk-ornek.js'ten
     (yalnız taslak / onay / planlı, en çok 5; günler yarından başlayacak biçimde tam gün kaydırılır, saatler aynı). Örnek dosyası
     yoksa ya da yanıt vermezse yalnız kart çizilir. Kartın bağlantısı .ck-kilitli içinde olduğu için panel.js birincil seçmez (amber yok). */
  var KILIT_ORNEK_DURUM = { taslak: 1, onay_bekliyor: 1, planlandi: 1 }, KILIT_ORNEK_N = 5;
  function kilitOrnekSec(jobs, an) {
    var o = (Array.isArray(jobs) ? jobs : []).filter(function (j) { return KILIT_ORNEK_DURUM[j.state] && isFinite(isMs(j)); }).sort(siraFn).slice(0, KILIT_ORNEK_N);
    if (!o.length) return o;
    var fark = Math.round((gunBasi(ist(an).gun) + GUN_MS - gunBasi(ist(isMs(o[0])).gun)) / GUN_MS) * GUN_MS;
    return o.map(function (j) {
      var k = {};
      Object.keys(j).forEach(function (x) { k[x] = j[x]; });
      k.run_at = isoAl(isMs(j) + fark);
      return k;
    });
  }
  function kilitOrnekAl() {
    var s = sahteYeni();
    if (!s) return Promise.resolve([]);
    s.kur('liste');
    return Promise.resolve(s.istek('GET', '/publish/jobs')).then(function (r) { return kilitOrnekSec(r && r.data && r.data.jobs, simdi()); }, function () { return []; });
  }
  function kilitIkon() {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    [['class', 'ck-ikon'], ['viewBox', '0 0 24 24'], ['aria-hidden', 'true'], ['focusable', 'false']].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    var r = document.createElementNS(NS, 'rect'), y = document.createElementNS(NS, 'path');
    [['x', '5'], ['y', '11'], ['width', '14'], ['height', '10'], ['rx', '2']].forEach(function (a) { r.setAttribute(a[0], a[1]); });
    y.setAttribute('d', 'M8 11V7a4 4 0 0 1 8 0v4');
    svg.appendChild(r); svg.appendChild(y);
    return h('span', { class: 'ck-durum__ikon', 'aria-hidden': 'true' }, svg);
  }
  // Kilit kartı: başlık (sayfa h2'si, odak buraya) + "Planları gör" (çizgi: .ck-kilitli içi birincil seçilmez, örneksiz kolda da aynı görünsün)
  function planKilitKart() {
    var b = h('h2', { class: 'ck-durum__baslik', id: 'kq-kilit-b', tabindex: '-1', text: PLAN_KILIT });
    return { b: b, kart: h('div', { class: 'ck-kilit-kart ck-durum ck-durum--kilit kq-kilit-kart' }, [
      kilitIkon(), b, h('div', { class: 'ck-durum__eylem' }, planBag('btn btn-cizgi'))
    ]) };
  }
  function kilitGoster(fr, ornek) {
    var k = planKilitKart(), tablo = null;
    kilitOrnekCiz = true;
    try { tablo = ornek && ornek.length ? gunTablosu(ornek) : null; } finally { kilitOrnekCiz = false; }
    fr.appendChild(tablo
      ? h('section', { class: 'ck-kilitli kq-kilit', 'aria-labelledby': 'kq-kilit-b' }, [h('div', { class: 'kq-kilit-ornek', inert: true }, tablo), k.kart])
      : h('section', { class: 'sheet kq-kilit kq-kilit-yalniz', 'aria-labelledby': 'kq-kilit-b' }, k.kart));
    return k.b;
  }
  // ust: 'liste' → sekmeler (yeni iş düğmesiz); öteki rotalar → "← Kuyruğa dön"
  function kilitSayfa(my, ust) {
    if (kok.getAttribute('aria-busy') !== 'true') yukleniyor(); // ykux2: hash geçişinde eski görünüm örnek yüklenirken kalmaz
    kilitOrnekAl().then(function (ornek) {
      if (my !== tur) return;
      var fr = document.createDocumentFragment();
      fr.appendChild(ust === 'liste' ? ustCubuk('liste', 'bos')
        : h('p', { class: 'kq-geri' }, h('a', { href: lnk('liste'), text: L('← Kuyruğa dön', '← Back to the queue') })));
      var b = kilitGoster(fr, ornek);
      bosalt(kok);
      kok.appendChild(fr);
      bitti(b);
    });
  }
  // ykux4: listedeki grup başlığı (h2 + adet); grup bölümü başlığıyla adlandırılır
  function bolumBaslik(id, metin, n) {
    return h('h2', { tabindex: '-1', class: 'kq-h2 kq-bolum-b', id: id }, [metin, ' ', h('span', { class: 'kq-bolum-say', text: String(n) })]);
  }
  // Eylemden sonra listeye dönülürse (Kuyruktan kaldır) bekleyen not listenin başında; odak ve duyuru ona.
  // bittiAc: not "Yayınlanan ve iptal edilenler"i gösteriyorsa o bölüm açık çizilir
  var bittiAc = false;
  function listeNotu() {
    if (!bekleyenNot) return null;
    bittiAc = !!bekleyenNot.bittiAc;
    var not = uyariKutu(bekleyenNot.tur, bekleyenNot.metin, { a: { class: 'kq-liste-not', tabindex: '-1', 'data-odak-anahtar': 'liste-not' } });
    bekleyenNot = null;
    return not;
  }
  /* acikDurum: ykux5 sessiz yeniden çizim (canlı tazeleme) — açılır bölümlerin durumu korunur ({ bitti, uzak }; önceden olmayan bölüm
     olağan kuralla), liste notu aynı öğe olarak yerinde kalır, odak ve duyuru çağırana kalır. Verilmezse olağan çizim (not tüketilir,
     odak başlığa ya da nota). */
  function listeGoster(jobs, acikDurum) {
    var sessiz = !!acikDurum, an = simdi();
    var fr = document.createDocumentFragment(); // Faz 9 C-6: tek DOM yazımı
    fr.appendChild(ustCubuk('liste', jobs.length ? null : 'bos'));
    var not = null;
    if (sessiz) not = kok.querySelector('.kq-liste-not');
    else { bittiAc = false; not = listeNotu(); }
    var sahne = h('div', { class: 'tq-sahne' }), panel = h('div', { class: 'tq-panel' });
    if (!jobs.length) {
      // Boşta panel DOM'da önce: dar ekranda mesaj ve eylemler örneğin üstünde kalır (örnekte odaklanacak öğe yok, Tab sırası değişmez)
      if (not) panel.appendChild(not);
      var bb = bosGoster(panel);
      sahne.appendChild(bosOrnek());
      fr.appendChild(h('div', { class: 'tq-iki tq-bos' }, [panel, sahne])); bosalt(kok); kok.appendChild(fr);
      if (sessiz) return;
      return not ? notOdak(not) : bitti(bb);
    }
    if (not) sahne.appendChild(not);
    if (planKilitli()) sahne.appendChild(planKilitUyari());
    // ykux5 (Y-1): eski sunucu son LIST_LIMIT işi döner; sınıra gelince daha eskilerin burada görünmediği listenin başında söylenir.
    // ykux7: yeni sunucuda açık işler eksiksiz; yalnız bitmişler sınırlı — ipucu "Yayınlanan ve iptal edilenler" bölümünde (bölüm yoksa başta)
    var sinirIp = bittiSinir ? (jobs.filter(function (j) { return BITTI[j.state]; }).length >= bittiSinir
      ? h('p', { class: 'ipucu kq-sinir-ipucu', text: L('Son ' + bittiSinir + ' yayınlanan ve iptal edilen gönderin gösteriliyor.', 'Showing your latest ' + bittiSinir + ' published and cancelled posts.') }) : null)
      : jobs.length >= LIST_LIMIT ? h('p', { class: 'ipucu kq-sinir-ipucu', text: L('Son ' + LIST_LIMIT + ' gönderin gösteriliyor.', 'Showing your latest ' + LIST_LIMIT + ' posts.') }) : null;
    // ykux4 (D-5.1, G-1.3, H-5): önce ilgini bekleyenler (başarısız, kontrol, onay bekliyor; en yeni üstte), sonra planlananlar gün gün.
    // "En yeni" satırda görünen zamandır (planlanan gün ve saat): sütun yukarıdan aşağı tek yönde okunur (biten işlerle aynı sıra)
    var dikkat = jobs.filter(function (j) { return DIKKAT[j.state]; }).sort(function (a, c) { return siraFn(c, a); });
    var acik = jobs.filter(function (j) { return !BITTI[j.state] && !DIKKAT[j.state]; });
    // ykux5: son 24 saatte yayınlananlar gün grubunda kalır; 14 günden ötesi "Sonraki haftalar" içinde
    var yeni = jobs.filter(function (j) { return yeniYayinMi(j, an); });
    // ykux11 (27.12 EK): kapalı bölüm sınırı satır bütçesiyle (uzakSinir); 14 günden erken başlarsa adı "Sonraki günler"
    var sinir = listeSinir(jobs, an), erken = sinir < gunBasi(ist(an).gun) + UZAK_GUN * GUN_MS;
    var yakin = acik.filter(function (j) { return !uzakMi(j, an, sinir); }).concat(yeni).sort(siraFn);
    var uzak = acik.filter(function (j) { return uzakMi(j, an, sinir); }).sort(siraFn);
    var biten = jobs.filter(function (j) { return BITTI[j.state] && !yeniYayinMi(j, an); }).sort(function (a, c) { return siraFn(c, a); });
    // tas2-kuyruk: sıradaki iş sahnenin başında; listelerden düşer (altta tekrar edilmez). Yayınlananlar (son 24 saat) panelde
    var ilk = siraSec(jobs, an), ilkDegil = function (j) { return j !== ilk; };
    yakin = yakin.filter(function (j) { return ilkDegil(j) && !BITTI[j.state]; }); uzak = uzak.filter(ilkDegil);
    var kalan = yakin.concat(uzak), b = null;
    if (ilk) {
      var s = siradaki(ilk, an, dikkat.length);
      b = s.b; sahne.appendChild(s.el);
    } else {
      b = h('h2', { class: 'tm-cevap', id: 'kq-sira-b', tabindex: '-1', text: L('Planlı gönderi yok', 'Nothing scheduled') });
      sahne.appendChild(h('section', { class: 'tq-sira tq-sira-yok', 'aria-labelledby': 'kq-sira-b' }, [b,
        h('p', { class: 'tm-cevap-alt kq-acik-yok', text: kalan.some(function (j) { return j.state === 'taslak'; }) ? L('Bekleyen taslağa gün ve saat ver, onayla.', 'Give a waiting draft a day and time, then approve it.')
          : kalan.some(function (j) { return j.state === 'yayinlaniyor'; }) ? L('Bir gönderi şu anda yayınlanıyor.', 'A post is being published right now.')
          : kalan.length ? L('Gönderilerin durumu aşağıda.', 'Your posts are listed below.')
          : planKilitli() ? L('Açık gönderi yok.', 'No open posts.') : L('Açık gönderi yok. Yeni bir gönderi ekleyebilirsin.', 'No open posts. You can add a new one.') }),
        dikkatGit(dikkat.length)]));
    }
    if (kalan.length) {
      // "Ardından" yalnız hepsi sıradakinden sonraysa; tarihi geçmiş ya da tarihsiz taslak varsa "Diğer gönderiler"
      var sonra = ilk && kalan.every(function (j) { return isMs(j) >= isMs(ilk); });
      var plan = [bolumBaslik('kq-plan-b', sonra ? L('Ardından', 'After that') : L('Diğer gönderiler', 'Other posts'), kalan.length), gunTablosu(yakin)];
      if (uzak.length) plan.push(acilir('uzak', 'kq-uzak', (erken ? L('Sonraki günler', 'Coming up later') : L('Sonraki haftalar', 'Later weeks')) + ' (' + uzak.length + ')', gunTablosu(uzak), sessiz && 'uzak' in acikDurum ? acikDurum.uzak : !yakin.length));
      sahne.appendChild(h('section', { class: 'kq-bolum tq-sonra', 'aria-labelledby': 'kq-plan-b' }, plan));
    }
    if (dikkat.length) {
      panel.appendChild(h('section', { class: 'kq-bolum kq-dikkat', 'aria-labelledby': 'kq-dikkat-b' }, [bolumBaslik('kq-dikkat-b', L('İlgini bekleyenler', 'Needs your attention'), dikkat.length), tarihliListe(dikkat)]));
    } else {
      panel.appendChild(h('p', { class: 'tq-temiz', text: L('Onay bekleyen ya da takılan gönderi yok.', 'Nothing is waiting for approval or stuck.') }));
    }
    if (yeni.length) {
      panel.appendChild(h('section', { class: 'kq-bolum tq-yeni', 'aria-labelledby': 'kq-yeni-b' }, [bolumBaslik('kq-yeni-b', L('Yeni yayınlananlar', 'Just published'), yeni.length), tarihliListe(yeni.sort(function (a, c) { return siraFn(c, a); }))]));
    }
    if (biten.length) {
      // kaldırma notu bu bölümü gösterir: notla gelince açık çizilir
      panel.appendChild(acilir('bitti', 'kq-bitti', L('Yayınlanan ve iptal edilenler', 'Published and cancelled') + ' (' + biten.length + ')', tarihliListe(biten), sessiz && 'bitti' in acikDurum ? acikDurum.bitti : bittiAc));
    }
    // ykux7: sınır ipucu bitenlerin altında (kapalıyken de görünür); ykux5: tek saat ipucu panelin sonunda
    if (sinirIp) panel.appendChild(sinirIp);
    panel.appendChild(saatIpucu(an));
    // Panelde gösterilecek iş yoksa ayrı sütun açılmaz: aynı satırlar sahnenin altında ince bir bant olur
    var sakin = !dikkat.length && !yeni.length && !biten.length;
    fr.appendChild(h('div', { class: 'tq-iki' + (kalan.length < 3 ? ' tq-az' : '') + (sakin ? ' tq-sakin' : '') }, [sahne, panel]));
    bosalt(kok);
    kok.appendChild(fr);
    if (sessiz) { if (window.ckKesik) window.ckKesik(kok); return; }
    if (not) return notOdak(not);
    bitti(b);
  }
  // Panel listesi: satırda tarih + saat (gün başlığı yok)
  function tarihliListe(l) {
    return h('div', { class: 'kq-tablo' }, h('div', { class: 'kq-liste kq-liste-tarihli rows', role: 'list', 'data-gm-list': '' }, l.map(function (j) { return satir(j, true); })));
  }
  // Listede açılır bölüm (Sonraki haftalar, Yayınlanan ve iptal edilenler): özet odak anahtarlı (yeniden çizimde odak döner)
  function acilir(ad, sinif, ozet, icerik, acik) {
    return h('details', { class: sinif, 'data-kq-bolum': ad, open: acik }, [h('summary', { 'data-odak-anahtar': 'ozet-' + ad, text: ozet }), icerik]);
  }
  /* ---- tas2-kuyruk: "sahne önde" — sahnede sıradaki gönderi ve ardından gelenler, panelde ilgini bekleyenler ve bitenler ----
     Sıradaki: en erken planlı iş (Sırada/Yayınlanıyor dahil); yoksa en erken ileri tarihli taslak ("Sıradaki taslak"); o da yoksa null —
     tarih uydurulmaz. Seçilen iş "Ardından" listesinde tekrar edilmez. */
  function siraSec(jobs, an) {
    function ilk(l) { return l.sort(siraFn)[0] || null; }
    return ilk(jobs.filter(function (j) { return j.state === 'planlandi' && isFinite(isMs(j)); })) ||
      ilk(jobs.filter(function (j) { return j.state === 'taslak' && isMs(j) > an; }));
  }
  // "40 dakika sonra", "11 saat sonra", "3 gün sonra" (gün: takvim günü farkı); saati geçtiyse boş
  function kalanSure(ms, an) {
    var f = ms - an, n;
    if (!(f > 0)) return '';
    if (f < 60 * DK_MS) { n = Math.max(1, Math.round(f / DK_MS)); return n === 60 ? L('1 saat sonra', 'in 1 hour') : L(n + ' dakika sonra', 'in ' + n + (n === 1 ? ' minute' : ' minutes')); }
    if (f < GUN_MS) { n = Math.floor(f / (60 * DK_MS)); return L(n + ' saat sonra', 'in ' + n + (n === 1 ? ' hour' : ' hours')); }
    n = Math.round((gunBasi(ist(ms).gun) - gunBasi(ist(an).gun)) / GUN_MS);
    return L(n + ' gün sonra', 'in ' + n + (n === 1 ? ' day' : ' days'));
  }
  // Başlık: "Bugün 23:30", "Yarın 09:00", "Cuma, 8 Ocak 10:00"
  function siraBaslik(ms) { var t = ist(ms); return (gunEtiket(t.gun) || gunTarih(t)) + ' ' + t.saat; }
  // Alt satır: kalan süre (dakikada bir yerinde yenilenir, duyurulmaz) + başlık Bugün/Yarın diyorsa açık tarih
  function siraAlt(ms, an) {
    var t = ist(ms);
    return [kalanSure(ms, an) || L('Saati geldi, henüz yayınlanmadı', 'Past its time, not published yet'), gunEtiket(t.gun) ? gunTarih(t) : ''].filter(Boolean).join(' · ');
  }
  function siraKartIci(j, ornek) {
    var ad = ornek ? L('Örnek Kahve', 'Sample Coffee') : isHesapAd(j);
    return [
      h('span', { class: 'tq-kart-ust' }, [kanalIkon(j.platform), h('span', { class: 'tq-kart-kim' }, [hesapEl(j, ad, 'tq-kart-ad'), metaEl(metaParcalar(j))]), durumRozet(j)]),
      h('span', { class: 'tq-kart-metin', text: isAdi(j) ? String(j.body || isAdi(j)) : L('(boş metin)', '(empty text)') }),
      medyaVar(j) && medyaAdi(j) ? h('span', { class: 'tq-kart-medya', text: medyaAdi(j) }) : null
    ];
  }
  // Ekin adı biçimden gelir; biçimsiz LinkedIn işinde medya yayına gitmez, o yüzden yazılmaz
  function medyaAdi(j) {
    var li = j.platform === 'linkedin' ? liBicim(j) : '', n = igOgeler(j).length;
    if (li === 'yok') return '';
    if (li === 'document') return L('PDF ekli', 'PDF attached');
    if (li === 'multi_image') return n > 1 ? L(n + ' görsel ekli', n + ' images attached') : L('Görseller ekli', 'Images attached');
    if (j.platform === 'instagram' && igBicim(j) === 'carousel') return n > 1 ? L(n + ' öğeli karusel ekli', 'Carousel with ' + n + ' items attached') : L('Karusel ekli', 'Carousel attached');
    return isTur(j) === 'video' ? L('Video ekli', 'Video attached') : L('Görsel ekli', 'Image attached');
  }
  function medyaVar(j) { return !!(j && j.media_url); }
  // data-kq-is kabı canlı tazelemede yerinde güncellenir (satirYenile), odak anahtarı satırla aynı
  function siraKart(j) {
    return h('div', { class: 'tq-kart-kap', 'data-kq-is': String(j.id) }, h('a', { class: 'tq-kart', href: lnk('is=' + j.id), 'data-odak-anahtar': 'is-' + j.id },
      siraKartIci(j).concat(h('span', { class: 'tq-kart-git', text: j.state === 'taslak' ? L('Aç ve onayla', 'Open and approve') : L('Aç ya da düzenle', 'Open or edit') }))));
  }
  function siradaki(j, an, dikkatN) {
    var ms = isMs(j), taslak = j.state === 'taslak';
    var b = h('h2', { class: 'tm-cevap', id: 'kq-sira-b', tabindex: '-1' }, [h('span', { class: 'ck-gizli', text: (taslak ? L('Sıradaki taslak', 'Next draft') : L('Sıradaki gönderi', 'Next post')) + ': ' }), siraBaslik(ms)]);
    return { b: b, el: h('section', { class: 'tq-sira', 'aria-labelledby': 'kq-sira-b' }, [
      h('p', { class: 'tq-sira-et', 'aria-hidden': 'true', text: taslak ? L('Sıradaki taslak', 'Next draft') : L('Sıradaki gönderi', 'Next post') }),
      b,
      h('p', { class: 'tm-cevap-alt tq-sira-alt', 'data-kq-kalan': String(ms), text: siraAlt(ms, an) }),
      taslak ? h('p', { class: 'ipucu tq-taslak-not', text: L('Onaylanana kadar yayınlanmaz.', 'It is not published until approved.') }) : null,
      dikkatGit(dikkatN),
      siraKart(j)
    ]) };
  }
  // Dar ekranda panel aşağıda: sahnede ilgi bekleyenlerin sayısı ve oraya götüren düğme (≥1024'te panel zaten yanda, CSS gizler)
  function dikkatGit(n) {
    if (!n) return null;
    var d = h('button', { type: 'button', class: 'btn btn-cizgi btn-kucuk tq-dikkat-git', 'data-odak-anahtar': 'dikkat-git', text: L(n + ' gönderi ilgini bekliyor', n === 1 ? '1 post needs you' : n + ' posts need you') });
    d.addEventListener('click', function () {
      var hb = kok.querySelector('#kq-dikkat-b');
      if (!hb) return;
      hb.scrollIntoView({ block: 'start' }); odakVer(hb);
    });
    return d;
  }
  // Boş kuyrukta sahne: gerçek boyda, "Örnek" etiketli sıradaki gönderi (bağlantı ve düğme taşımaz)
  function bosOrnek() {
    var gun = gunBasi(ist(simdi()).gun), yarin = gun + GUN_MS + 9 * 60 * DK_MS;
    var ana = { platform: 'linkedin', state: 'planlandi', run_at: new Date(yarin).toISOString(), body: L('Ofise kahve köşesi kurarken önce fincan saydık.\n\nGünde 40 fincan çıktı, makineyi ona göre seçtik. Büyük makine değil, doğru makine işe yaradı.\n\nSizin ofiste günde kaç fincan içiliyor?', 'Before setting up the office coffee corner we counted cups.\n\nIt came to 40 a day, so we picked the machine for that. The right machine beat the big one.\n\nHow many cups does your office drink?') };
    var sonra = [
      [gun + 3 * GUN_MS, '10:00', L('Yeni sezon çekirdekleri raflarda. Hangisini deneyeceğini yaz.', 'New season beans are in. Tell us which one you will try.')],
      [gun + 5 * GUN_MS, '17:00', L('Haftanın önerisi: soğuk demleme, 12 saat, oda sıcaklığı.', 'Tip of the week: cold brew, 12 hours, room temperature.')]
    ];
    return h('section', { class: 'tq-sira tq-ornek', 'aria-label': L('Örnek görünüm', 'Sample view') }, [
      h('div', { class: 'tq-sira-ust' }, [h('span', { class: 'tm-etiket', text: L('Örnek', 'Example') }), h('p', { class: 'tq-sira-et', text: L('Sıradaki gönderin burada görünür', 'Your next post shows up here') })]),
      h('p', { class: 'tm-cevap', text: siraBaslik(yarin) }),
      h('div', { class: 'tq-kart' }, siraKartIci(ana, true)),
      h('p', { class: 'tq-sonra-b', text: L('Ardından', 'After that') }),
      h('ul', { class: 'tq-ornek-liste' }, sonra.map(function (x) {
        return h('li', null, [h('span', { class: 'tq-ornek-gun', text: gunTarih(ist(x[0])) }), h('span', { class: 'kq-saat', text: x[1] }), h('span', { class: 'tq-ornek-metin', text: x[2] })]);
      }))
    ]);
  }

  /* Bağlı hesabın gerçek adı (GET /app/connections; salt okuma, sayfa başına bir kez, ilk çizimden sonra). Yalnız 'connected' satırın
     handle ya da label alanı; okunamazsa ya da yoksa ad yazılmaz, yalnız kanal görünür. Bitmiş işte yazılmaz: o gün bağlı hesap başka olabilir. */
  var HESAP = null, hesapSoz = null;
  function isHesapAd(j) {
    if (ORNEK) return L('Örnek Kahve', 'Sample Coffee');
    return (!BITTI[j.state] && HESAP && HESAP[j.platform]) || '';
  }
  function hesapEl(j, ad, sinif) {
    return h('strong', { class: sinif, 'data-kq-hesap': BITTI[j.state] ? '' : String(j.platform || ''), hidden: !ad, text: ad || '' });
  }
  function hesapOku() {
    if (ORNEK || hesapSoz || planKilitli()) return;
    hesapSoz = api('GET', '/app/connections').then(function (res) {
      var l = res && res.data && res.data.connections;
      if (!Array.isArray(l)) { hesapSoz = null; return; }
      HESAP = {};
      l.forEach(function (c) { var ad = c && c.status === 'connected' ? String(c.handle || c.label || '').trim() : ''; if (ad && !HESAP[c.platform]) HESAP[c.platform] = ad; });
      Array.prototype.forEach.call(kok.querySelectorAll('[data-kq-hesap]'), function (el) {
        var ad = HESAP[el.getAttribute('data-kq-hesap')];
        if (ad) { el.textContent = ad; el.hidden = false; }
      });
    }, function () { hesapSoz = null; });
  }

  // Liste notuyla bitiş: odak ve tek duyuru nota (boş kuyrukta da)
  function notOdak(not) {
    bootKaldir(); kok.removeAttribute('aria-busy'); if (window.ckKesik) window.ckKesik(kok); ilkGorunum = false; odakla(not); duyur(not.textContent);
  }
  /* ---- ykux12: haftalık takvim (G-2.1–2.5) ----
     Hafta çubuğu tek satır: ‹ ikon düğme · aralık · › ikon düğme (aria-label + kit ck-ipucu); "Bu haftaya dön" yalnız başka haftadayken, aralığın
     altında metin düğme. h2 haftanın aralığını da söyler (ekran okuyucu); aralık metninde canlı bölge yok. Oklarla gelince odak okta kalır
     ve aralık bir kez duyurulur (boş haftada "Bu hafta plan yok" ile birlikte). Gün başlığı tek satır (≥1080'de gün adı üstte, sayı altta),
     bugün --ink zeminli dairede (amber değil), ekran okuyucuya "Bugün, Cuma, 25 Aralık"; "Yarın" yalnız okunur. Her genişlikte başlıkta
     "+ Ekle" (aria-label "Ekle: Cuma, 25 Aralık": görünen ad başta). Bütün hafta boşsa ck-durum "Bu hafta plan yok", günlerde "Plan yok"
     yazılmaz. Saat ipucu (ykux5) takvimde de, hafta işliyse. */
  function yolIkon(yollar, sinif) {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    [['class', 'ck-ikon' + (sinif ? ' ' + sinif : '')], ['viewBox', '0 0 24 24'], ['aria-hidden', 'true'], ['focusable', 'false']].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    yollar.forEach(function (d) { var e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); svg.appendChild(e); });
    return svg;
  }
  // Önceki / Sonraki hafta: ikon düğme, adı aria-label, aynı ad görünür ipucunda (kit §11; ilk ve son düğmede kenara hizalı)
  function haftaOk(yon, hafta) {
    var ad = yon < 0 ? L('Önceki hafta', 'Previous week') : L('Sonraki hafta', 'Next week');
    return h('span', { class: 'ck-ipucu-kap kq-hafta-ok-kap' }, [
      h('a', { class: 'btn btn-cizgi kq-hafta-ok', href: lnk('takvim&hafta=' + (hafta + yon)), 'aria-label': ad, 'data-odak-anahtar': yon < 0 ? 'hafta-onceki' : 'hafta-sonraki' },
        yolIkon([yon < 0 ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'], 'ikon')),
      h('span', { class: 'ck-ipucu ck-ipucu--alt ' + (yon < 0 ? 'ck-ipucu--bas' : 'ck-ipucu--son'), role: 'tooltip', text: ad })
    ]);
  }
  // sessiz: ykux5 canlı tazelemede yerinde yeniden çizim (odak ve duyuru çağırana kalır)
  // Haftanın ilk günü (Pazartesi 00:00 İstanbul) ve aralık metni: takvim ve ok geçişindeki iskelet aynı hesabı kullanır
  function haftaBilgi(hafta, an) {
    var bugun = ist(an), bas = gunBasi(bugun.gun) - ((bugun.hg + 6) % 7) * GUN_MS + hafta * 7 * GUN_MS;
    return { bugun: bugun, bas: bas, aralik: haftaAraligi(ist(bas), ist(bas + 6 * GUN_MS)) };
  }
  function haftaBaslik(aralik) {
    return h('h2', { tabindex: '-1', class: 'kq-h2' }, [L('Haftalık takvim', 'Weekly calendar'), h('span', { class: 'ck-gizli', text: ', ' + aralik })]);
  }
  // İnceleme 1: başka haftadayken dönüş düğmesi "Bu haftaya dön" (yalnız "Bu hafta" gösterilen haftanın adı gibi okunuyordu)
  function haftaBar(hafta, aralik) {
    return h('div', { class: 'kq-hafta-bar' }, [
      haftaOk(-1, hafta),
      h('div', { class: 'kq-hafta-orta' }, [
        h('p', { class: 'kq-hafta-ad', text: aralik }),
        hafta !== 0 ? h('a', { class: 'btn btn-metin btn-kucuk kq-bu-hafta', href: lnk('takvim'), 'data-odak-anahtar': 'hafta-bu', text: L('Bu haftaya dön', 'Back to this week') }) : null
      ]),
      haftaOk(1, hafta)
    ]);
  }
  function takvimGoster(jobs, hafta, sessiz) {
    var fr = document.createDocumentFragment(); // Faz 9 C-6: tek DOM yazımı
    fr.appendChild(ustCubuk('takvim'));
    var an = simdi(), hb = haftaBilgi(hafta, an), bugun = hb.bugun, bas = hb.bas, aralik = hb.aralik;
    var b = haftaBaslik(aralik);
    if (planKilitli()) fr.appendChild(planKilitUyari());
    fr.appendChild(h('div', { class: 'tq-takvim-bas' }, [b, haftaBar(hafta, aralik)]));
    var gunler = [];
    for (var i = 0; i < 7; i++) {
      var gms = bas + i * GUN_MS, t = ist(gms);
      gunler.push({ ms: gms, t: t, isler: jobs.filter(function (j) { var m = isMs(j); return isFinite(m) && ist(m).gun === t.gun; }).sort(siraFn) });
    }
    var bos = gunler.every(function (g) { return !g.isler.length; });
    var ekle = !planKilitli() && gunler.some(function (g) { return g.ms + GUN_MS > an && g.ms <= an + MAX_GUN * GUN_MS; });
    var bosBaslik = L('Bu hafta plan yok', 'Nothing planned this week');
    if (bos) {
      fr.appendChild(h('div', { class: 'ck-durum kq-hafta-bos' }, [durumIkon('takvim', 'ck-durum__ikon'), h('p', { class: 'ck-durum__baslik', text: bosBaslik }),
        ekle ? h('p', { class: 'ck-durum__metin', text: L('Eklemek için bir günün yanındaki Ekle\'yi kullan.', 'To add one, use Add next to a day.') }) : null]));
    } else {
      fr.appendChild(saatIpucu(an));
    }
    // Günde en çok iki iş varsa kartlar büyük yazılır (≥1080, yedi sütun)
    var az = !bos && gunler.every(function (g) { return g.isler.length < 3; });
    var ol = h('ol', { class: 'kq-hafta' + (bos ? ' kq-hafta--bos' : '') + (az ? ' kq-hafta--az' : '') });
    gunler.forEach(function (g) {
      var t = g.t, et = gunEtiket(t.gun);
      var baslik = h('h3', { class: 'kq-gun-ad' }, [
        h('span', { class: 'kq-gun-hg', 'aria-hidden': 'true', text: (EN ? GUNK_EN : GUNK_TR)[t.hg] }),
        h('span', { class: 'kq-gun-tarih', 'aria-hidden': 'true' }, [h('span', { class: 'kq-gun-no', text: String(t.g) }),
          h('span', { class: 'kq-gun-ay' + (t.g === 1 ? ' kq-gun-ay--yeni' : ''), text: (EN ? AYK_EN : AYK_TR)[t.a] })]),
        h('span', { class: 'ck-gizli', text: (et ? et + ', ' : '') + gunTarih(t) })
      ]);
      var ek = !planKilitli() && g.ms + GUN_MS > an && g.ms <= an + MAX_GUN * GUN_MS
        ? h('a', { class: 'btn btn-metin btn-kucuk kq-gune-ekle', href: lnk('yeni&gun=' + t.gun), 'aria-label': L('Ekle: ', 'Add: ') + gunTarih(t), 'data-odak-anahtar': 'ekle-' + t.gun },
          [yolIkon(['M12 5v14M5 12h14'], 'ikon'), h('span', { text: L('Ekle', 'Add') })])
        : null;
      var li = h('li', { class: 'kq-gun' + (t.gun === bugun.gun ? ' kq-gun-bugun' : '') }, h('div', { class: 'kq-gun-bas' }, [baslik, ek]));
      if (g.isler.length) {
        var ul = h('ul', { class: 'kq-cipler' });
        g.isler.forEach(function (j) { ul.appendChild(cip(j)); });
        li.appendChild(ul);
      } else if (!bos) {
        li.appendChild(h('p', { class: 'kq-bos-gun', text: L('Plan yok', 'Nothing planned') }));
      }
      ol.appendChild(li);
    });
    fr.appendChild(ol);
    var tarihsiz = jobs.filter(function (j) { return !BITTI[j.state] && !isFinite(isMs(j)); }).length;
    if (tarihsiz) fr.appendChild(h('p', { class: 'ipucu' }, [
      L(tarihsiz + ' gönderinin tarihi yok; ', tarihsiz === 1 ? '1 post has no date; ' : tarihsiz + ' posts have no date; '),
      h('a', { href: lnk('liste'), text: L('listede gör', tarihsiz === 1 ? 'see it in the list' : 'see them in the list') }), '.'
    ]));
    bosalt(kok);
    kok.appendChild(fr);
    if (window.ck && window.ck.baslat) window.ck.baslat(kok.querySelector('.kq-hafta-bar')); // ipucu: Esc ile gizle (kit)
    if (sessiz) { if (window.ckKesik) window.ckKesik(kok); return; }
    bitti(b);
    // Oklarla gelindiyse odak okta kaldı (data-odak-anahtar): yeni hafta tek duyuruyla söylenir. Odak başlığa gittiyse başlık söyler.
    var a = document.activeElement, bar = kok.querySelector('.kq-hafta-bar');
    if (a && a !== b && bar && bar.contains(a)) duyur(aralik + (bos ? '. ' + bosBaslik + '.' : ''));
  }
  // Takvim kartı (ykux5: data-kq-is ile yerinde güncellenir, odak anahtarı satırla aynı). ykux12 (G-2.4): üst satır saat + kanal ikonu
  // (liste satırıyla aynı çizim) + meta (liste satırıyla aynı kaynak ve parçalar, .kq-meta-p; dar ekranda aynı satırda, 7 sütunda
  // kendi satırında görünür — inceleme 2: kanal adı, biçim ve kaynak yalnız ekran okuyucuya kalmaz), özet, tek durum rozeti (sarar)
  function cip(j) {
    var m = metaEl(metaParcalar(j));
    m.className = 'kq-cip-meta';
    return h('li', { 'data-kq-is': String(j.id) }, h('a', { class: 'kq-cip', href: lnk('is=' + j.id), 'data-odak-anahtar': 'is-' + j.id }, [
      h('span', { class: 'kq-cip-ust' }, [h('span', { class: 'kq-saat', text: ist(isMs(j)).saat }), kanalIkon(j.platform), m]),
      h('span', { class: 'kq-ozet', 'data-ck-kes': '', text: isAdi(j) || L('(boş metin)', '(empty text)') }),
      durumRozet(j)
    ]));
  }

  /* ---- Zaman doğrulama (yalnız yanlış alanı işaretler) ---- */
  // ykux13 (A-1.4): odaksiz = formun toplu doğrulaması; odak bütün alanlar işaretlenince ilk hatalı alana verilir
  function zamanDogrula(gunEl, saatEl, hataEl, zorunlu, odaksiz) {
    [gunEl, saatEl].forEach(function (e) { e.removeAttribute('aria-invalid'); });
    hataEl.textContent = '';
    var g = gunEl.value, s = saatEl.value;
    function yanlis(el, m) { el.setAttribute('aria-invalid', 'true'); hataEl.textContent = m; if (!odaksiz) el.focus(); return false; }
    if (!g && !s) {
      if (!zorunlu) return null;
      saatEl.setAttribute('aria-invalid', 'true');
      return yanlis(gunEl, ZAMAN_IKISI);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g)) return yanlis(gunEl, L('Bir gün seç.', 'Pick a day.'));
    if (!/^\d{2}:\d{2}$/.test(s)) return yanlis(saatEl, L('Bir saat seç.', 'Pick a time.'));
    var ms = yerelMs(g, s);
    if (!isFinite(ms)) return yanlis(gunEl, L('Bir gün seç.', 'Pick a day.'));
    if (ms < simdi() + 60000) {
      return yanlis(g === ist(simdi()).gun ? saatEl : gunEl, L('Bu saat geçti; ileri bir gün ve saat seç.', 'This time has passed; pick a later day and time.'));
    }
    if (ms > simdi() + MAX_GUN * GUN_MS) return yanlis(gunEl, L('En çok 180 gün sonrasını seçebilirsin.', 'You can pick at most 180 days ahead.'));
    return ms;
  }
  /* ykux13 (A-9.2): etiket yalnız "Saat"; İstanbul bir kez, saat alanının ipucunda (GMT+3). Cihazın saat dilimi farklıysa seçilen gün ve
     saatin cihaz saatiyle karşılığı canlı yazar (ykux9 cihazSaati; salt sunum, gönderilen run_at aynı +03:00) */
  /* ykux14 (A-9.3): alanların üstünde hızlı çipler (nötr): "Bugün 18:00" (o saate 5 dakikadan az kaldıysa gizli), "Yarın 10:00" ve
     "Başka zaman" (gün alanına geçer, takvimi açmayı dener). Çip alanları doldurur; basılı görünümü alanların değerini izler (elle aynı
     değer yazılsa da basılı). Gün İstanbul takviminden tıklama anında hesaplanır. Onay bloğunda o.degisti cümleyi kesin zamanla yeniden
     yazar. ykux13 Sonraki iş: gün ve saat ikisi de düzelince alan altındaki metin de silinir (yalnız işaret değil) */
  var HIZLI = [['bugun', 0, '18:00'], ['yarin', 1, '10:00']];
  var ZAMAN_IKISI = L('Gün ve saat seç.', 'Pick a day and time.');
  function zamanAlanlari(onek, ms, o) {
    o = o || {};
    var t = isFinite(ms) ? ist(ms) : null;
    var bugun = ist(simdi()).gun, son = ist(simdi() + MAX_GUN * GUN_MS).gun;
    var gun = h('input', { class: 'kutu', type: 'date', id: onek + '-gun', name: 'gun', min: bugun, max: son, value: t ? t.gun : '', 'aria-describedby': onek + '-zh ' + onek + '-cs' });
    var saat = h('input', { class: 'kutu', type: 'time', id: onek + '-saat', name: 'saat', step: '300', value: t ? t.saat : '', 'aria-describedby': onek + '-si ' + onek + '-zh ' + onek + '-cs' });
    var hata = h('p', { class: 'alan-hata', id: onek + '-zh', role: 'alert' });
    var cihaz = h('p', { class: 'ipucu kq-zaman-cihaz', id: onek + '-cs', hidden: true });
    function hizliGun(c) { return ist(simdi() + c[1] * GUN_MS).gun; }
    function hizliGecerli(c) { return yerelMs(hizliGun(c), c[2]) >= simdi() + PAY_MS; }
    var cipler = HIZLI.map(function (c) {
      var b = h('button', { type: 'button', class: 'btn btn-cizgi', 'aria-pressed': 'false', 'data-kq-hizli': c[0], text: c[1] ? L('Yarın ' + c[2], 'Tomorrow ' + c[2]) : L('Bugün ' + c[2], 'Today ' + c[2]) });
      b.hidden = !hizliGecerli(c);
      b.addEventListener('click', function () {
        // sayfa açıkken saat geçtiyse çip gizlenir, odak bir sonraki çipe geçer (alanlar değişmez)
        // ykux14 (inceleme 6): neden duyurulur
        if (!hizliGecerli(c)) {
          b.hidden = true; odakDugme(cipler[cipler.length - 1].b);
          duyur(L('Bugün ' + c[2] + ' artık seçilemiyor; başka bir zaman seç.', 'Today ' + c[2] + ' can no longer be picked; choose another time.'));
          return;
        }
        gun.value = hizliGun(c); saat.value = c[2];
        [gun, saat].forEach(function (e) { e.removeAttribute('aria-invalid'); });
        hataSil();
        cihazYaz();
        if (o.degisti) o.degisti();
        duyur(L('Gün ve saat: ', 'Day and time: ') + zamanMetni(yerelMs(gun.value, saat.value)) + '.');
      });
      return { c: c, b: b };
    });
    var baska = h('button', { type: 'button', class: 'btn btn-cizgi', 'data-kq-hizli': 'baska', text: L('Başka zaman', 'Another time') });
    baska.addEventListener('click', function () {
      try { gun.focus({ preventScroll: true }); } catch (e) { gun.focus(); }
      try { if (typeof gun.showPicker === 'function') gun.showPicker(); } catch (e) { /* takvim açılamadı: odak gün alanında */ }
    });
    // ykux14 (inceleme 5): iki alan da düzelince metin silinir; "Gün ve saat seç." yazarken yalnız biri düzeldiyse metin kalan alanı söyler
    function hataSil() {
      var gy = gun.getAttribute('aria-invalid') === 'true', sy = saat.getAttribute('aria-invalid') === 'true';
      if (!gy && !sy) hata.textContent = '';
      else if (gy !== sy && hata.textContent === ZAMAN_IKISI) hata.textContent = gy ? L('Bir gün seç.', 'Pick a day.') : L('Bir saat seç.', 'Pick a time.');
    }
    function cihazYaz() {
      var an = /^\d{4}-\d{2}-\d{2}$/.test(gun.value) && /^\d{2}:\d{2}$/.test(saat.value) ? yerelMs(gun.value, saat.value) : NaN;
      var m = isFinite(an) ? cihazSaati(an) : '';
      cihaz.textContent = m;
      cihaz.hidden = !m;
      cipler.forEach(function (x) { x.b.setAttribute('aria-pressed', gun.value === hizliGun(x.c) && saat.value === x.c[2] ? 'true' : 'false'); });
    }
    [gun, saat].forEach(function (e) {
      e.addEventListener('input', function () { e.removeAttribute('aria-invalid'); hataSil(); cihazYaz(); });
      e.addEventListener('change', cihazYaz);
    });
    var kap = h('div', { class: 'kq-zaman' }, [
      h('div', { class: 'kq-hizli', role: 'group', 'aria-label': L('Hızlı seçim', 'Quick pick') }, cipler.map(function (x) { return x.b; }).concat(baska)),
      h('div', { class: 'kq-alanlar' }, [
        h('div', { class: 'alan-k' }, [h('label', { class: 'etiket', for: onek + '-gun', text: L('Gün', 'Day') }), gun]),
        h('div', { class: 'alan-k' }, [h('label', { class: 'etiket', for: onek + '-saat', text: L('Saat', 'Time') }), saat,
          h('p', { class: 'ipucu', id: onek + '-si', text: L('İstanbul saati (GMT+3)', 'Istanbul time (GMT+3)') })])
      ]),
      cihaz,
      hata
    ]);
    cihazYaz();
    return { kap: kap, gun: gun, saat: saat, hata: hata, cihazYaz: cihazYaz };
  }

  /* ---- Form: kuyruğa al / düzenle ---- */
  // hesap-1: sunucudaki iş (view) formdan giden gövdeyle aynı mı. Boş, null ve false ayar alanları bir sayılır (sunucu varsayılanı);
  // yalnız YouTube çocuk beyanında "Hayır" (false) ile yanıtsız (null) ayrıdır;
  // medya türü yalnız Instagram'ın tek medyalı biçiminde kullanıcı seçimidir, ötekilerde ayardan ya da adresten çıkar
  function gonderiAyni(j, g) {
    var ayarAyni = function (x, y) {
      x = x || {}; y = y || {};
      var deger = function (v, k) { return v == null || v === '' || (v === false && k !== 'made_for_kids') ? '' : JSON.stringify(v); };
      return Object.keys(x).concat(Object.keys(y)).every(function (k) { return deger(x[k], k) === deger(y[k], k); });
    };
    var duz = function (t) { return String(t == null ? '' : t).replace(/\r\n?/g, '\n').trim(); };
    var a = msAl(j.run_at), b = msAl(g.run_at);
    return j.platform === g.platform && duz(j.body) === duz(g.body) && (j.media_url || '') === (g.media_url || '')
      && (isFinite(a) ? a === b : !isFinite(b)) && ayarAyni(j.platform_opts, g.platform_opts)
      && (g.platform !== 'instagram' || !g.media_url || !!(g.platform_opts && g.platform_opts.items) || j.media_type === g.media_type);
  }
  function formGoster(job, gunOn, my, on, sorduk) {
    if (my !== tur) return;
    // Açık kanallar bilinmiyorsa (doğrudan #yeni) önce liste yanıtından öğrenilir; yanıt gelmezse TikTok'suz devam edilir
    if (platformlar === null && !job && !sorduk) {
      yukleniyor();
      api('GET', '/publish/jobs').then(function (res) {
        if (my !== tur) return;
        if (res.data && res.data.ok) destekYaz(res.data);
        formGoster(job, gunOn, my, on, true);
      });
      return;
    }
    // ykux2 (A-1.1): plan kilitliyken yeni gönderi formu açılmaz (#yeni, ?taslak, ?ek, ?kutuphane); düzenleme açık kalır
    if (!job && planKilitli()) return kilitSayfa(my);
    bosalt(kok);
    var duzenle = !!job;
    var dokunuldu = false; // ykux14 (A-1.7): kullanıcı forma dokundu mu (kirli form koruması)
    var rid = rastgeleRid();
    var platform = job ? job.platform : (on && on.platform) || 'linkedin';
    // TikTok taslağı geldi ama TikTok bu hesapta kapalıysa metin aynı sınırlı (2200) Instagram'a düşer
    if (!duzenle && platform === 'tiktok' && !ttAcik()) platform = 'instagram';
    if (!duzenle && platform === 'youtube' && !ytAcik()) platform = 'instagram';
    var b = h('h2', { tabindex: '-1', class: 'kq-h2', text: duzenle ? L('Gönderiyi düzenle', 'Edit post') : L('Kuyruğa gönderi ekle', 'Add a post to the queue') });
    var secimden = !duzenle && on && on.secim;
    var kopyadan = !duzenle && on && on.kopya ? on.kopya : 0; // ykux4: "Bu metinle yeni gönderi" (kaynak işin no'su)
    kok.appendChild(h('p', { class: 'kq-geri' }, h('a', { href: lnk(duzenle ? 'is=' + job.id : kopyadan ? 'is=' + kopyadan : secimden ? 'gecmis' : 'liste'), text: duzenle || kopyadan ? L('← Gönderiye dön', '← Back to the post') : secimden ? L('← Başka taslak seç', '← Pick another draft') : L('← Kuyruğa dön', '← Back to the queue') })));
    kok.appendChild(b);
    if (!duzenle && !on) {
      kok.appendChild(h('p', { class: 'kq-gs-ipucu' }, [L('Stüdyo\'da ürettiğin bir taslak mı var? ', 'Made a draft in Studio? '),
        h('a', { href: lnk('gecmis'), text: L('İçerik geçmişinden seç', 'Pick it from Content history') })]));
    }
    if (duzenle && job.state === 'planlandi') {
      // ykux8 (A-3.2): jargon yok ("onay düşer"); bilgi tonu, düğme "Kaydet ve onaya gönder"
      kok.appendChild(uyariKutu('bilgi', L('Planlı bir gönderiyi düzenliyorsun. Kaydedince yeniden onaylaman gerekir; o zamana kadar yayınlanmaz.', 'You\'re editing a scheduled post. Once you save, you need to approve it again; it won\'t be published until then.'), { a: { class: 'kq-duzenle-not', id: 'kq-duzenle-not' } }));
    }
    if (kopyadan) {
      kok.appendChild(uyariKutu('bilgi', L('#' + kopyadan + ' gönderisinden dolduruldu. Gözden geçir, gün ve saat seç, onaya gönder.', 'Filled from post #' + kopyadan + '. Review it, pick a day and time, and send it for approval.')));
    } else if (on && on.yok) {
      kok.appendChild(uyariKutu('uyari', L('#' + on.id + ' taslağı bulunamadı (taslaklar 3 gün saklanır) ya da LinkedIn, Instagram veya video taslağı değil. Metni aşağıya kendin yazabilirsin.', 'Draft #' + on.id + ' was not found (drafts are kept for 3 days) or is not a LinkedIn, Instagram or video draft. You can write the text below yourself.')));
    } else if (on && on.id && on.kaynak === 'video' && !on.media_url) {
      kok.appendChild(uyariKutu('bilgi', L('İçerik geçmişi\'ndeki #' + on.id + ' video/karusel taslağının açıklamasıyla dolduruldu. Instagram gönderisi tek görselle ya da tek videoyla (Reels) yayınlanır: görsel ya da video bağlantısını ekle, gün ve saat seç, onaya gönder.', 'Filled with the caption of video/carousel draft #' + on.id + ' in Content history. The Instagram post goes out with a single image or a single video (Reels): add the image or video link, pick a day and time, and send it for approval.')));
    } else if (on && on.id) {
      var taslakMedya = on.media_url && !(on.ek && !on.ekHata); // stüdyo dosyası geldiyse medya taslaktan değil
      kok.appendChild(uyariKutu('bilgi', taslakMedya && Array.isArray(on.items) && on.items.length >= KARUSEL_MIN
        ? L('İçerik geçmişi\'ndeki #' + on.id + ' taslağından metin ve ' + on.items.length + ' görsel dolduruldu. Gözden geçir, gün ve saat seç, onaya gönder.', 'The text and ' + on.items.length + ' images were filled from draft #' + on.id + ' in Content history. Review them, pick a day and time, and send it for approval.')
        : taslakMedya
        ? L('İçerik geçmişi\'ndeki #' + on.id + ' taslağından metin ve ' + (on.media_type === 'video' ? 'video' : 'görsel') + ' dolduruldu. Gözden geçir, gün ve saat seç, onaya gönder.', 'The text and ' + (on.media_type === 'video' ? 'video' : 'image') + ' were filled from draft #' + on.id + ' in Content history. Review them, pick a day and time, and send it for approval.')
        : L('İçerik geçmişi\'ndeki #' + on.id + ' taslağından dolduruldu. Metni gözden geçir, gün ve saat seç, onaya gönder.', 'Filled from draft #' + on.id + ' in Content history. Review the text, pick a day and time, and send it for approval.')));
    }
    if (on && on.ek) kok.appendChild(ekNot(on));
    if (on && on.kut) kok.appendChild(kutNot(on));
    var form = h('form', { class: 'sheet kq-form', novalidate: true, 'data-sk-noform': true });
    var formHata = h('div', { class: 'kq-form-hata', tabindex: '-1' });

    // Kanal
    var kanalGrup = h('fieldset', { class: 'secim-grup' }, [h('legend', { text: L('Kanal', 'Channel') })]);
    var kanalSira = h('div', { class: 'secim-sira' });
    ['linkedin', 'instagram'].concat(ttAcik() || platform === 'tiktok' ? ['tiktok'] : [], ytAcik() || platform === 'youtube' ? ['youtube'] : []).forEach(function (p) {
      var id = 'kq-kanal-' + p;
      kanalSira.appendChild(h('span', { class: 'secim' }, [
        h('input', { type: 'radio', name: 'kanal', id: id, value: p, checked: p === platform, disabled: duzenle && p !== platform }),
        h('label', { for: id, text: KANAL[p] })
      ]));
    });
    kanalGrup.appendChild(kanalSira);
    var kanalHata = h('p', { class: 'alan-hata', id: 'kq-kanal-h', role: 'alert' });
    kanalGrup.appendChild(kanalHata);
    // ykux13 (A-3.1): düzenlemede kanal değişmez; tıklanır görünen çip grubu yerine salt okunur satır (dt/dd) + tek satır ipucu
    var kanalBlok = !duzenle ? kanalGrup : h('div', { class: 'kq-kanal-salt' }, [
      h('dl', { class: 'dokum' }, h('div', null, [h('dt', { text: L('Kanal', 'Channel') }), h('dd', null, [kanalIkon(platform), h('span', { text: KANAL[platform] })])])),
      h('p', { class: 'ipucu', text: L('Kanal sonradan değişmez; başka kanal için yeni gönderi ekle.', 'The channel cannot change later; add a new post for another channel.') })
    ]);

    // Metin + sayaç (kod noktası)
    var metin = h('textarea', { class: 'kutu kq-metin-kutu', id: 'kq-metin', name: 'metin', rows: '9', 'aria-describedby': 'kq-sayac kq-metin-h', value: job ? job.body : (on && on.body) || '' });
    var metinEtiket = h('label', { class: 'etiket', for: 'kq-metin', text: L('Gönderi metni', 'Post text') });
    var sayac = h('p', { class: 'kq-sayac', id: 'kq-sayac' });
    // Instagram Hikâye'de metin (caption) paylaşılmaz; yazılırsa işin notu olarak saklanır
    var metinNot = h('p', { class: 'ipucu kq-metin-not', id: 'kq-metin-not', hidden: true, text: L('Hikâyede metin görünmez; not olarak saklanır.', 'Story text isn\'t shown; it\'s kept as a note.') });
    var metinHata = h('p', { class: 'alan-hata', id: 'kq-metin-h', role: 'alert' });
    var asimDuyuruldu = false;
    function sayacYaz() {
      var n = uzunluk(metin.value), lim = LIMITS[platform], yt = platform === 'youtube';
      // YouTube'da sınır bayt: Türkçe harf/emoji varsa bayt sayısı da gösterilir
      var b = yt ? bayt(metin.value) : n, asim = n > lim || b > lim;
      sayac.textContent = n + ' / ' + lim + L(' karakter', ' characters') + (yt && b !== n ? ' · ' + b + ' / ' + lim + L(' bayt', ' bytes') : '');
      sayac.classList.toggle('kq-asim', asim);
      if (asim && !asimDuyuruldu) { duyur(b > n ? L('Açıklama YouTube için en çok ' + lim + ' bayt olabilir.', 'The description can be at most ' + lim + ' bytes for YouTube.') : L('Metin ' + KANAL[platform] + ' için en çok ' + lim + ' karakter olabilir.', 'The text can be at most ' + lim + ' characters for ' + KANAL[platform] + '.')); asimDuyuruldu = true; }
      if (!asim) asimDuyuruldu = false;
      // < > uyarısı yalnız YouTube'da; kanal değişince kalkar
      var ytIsaret = yt && /[<>]/.test(metin.value);
      if (ytIsaret) metinHata.textContent = HATA.yt_description;
      else if (metinHata.textContent === HATA.yt_description) metinHata.textContent = '';
    }
    metin.addEventListener('input', function () { metin.removeAttribute('aria-invalid'); metinHata.textContent = ''; sayacYaz(); });

    // Görsel ya da video bağlantısı + medya türü (Görsel / Video (Reels))
    var gorsel = h('input', { class: 'kutu', type: 'url', id: 'kq-gorsel', name: 'gorsel', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', maxlength: String(MAX_MEDIA), placeholder: 'https://', 'aria-describedby': 'kq-gorsel-i kq-gorsel-h', value: job && job.media_url ? job.media_url : !job && on && on.media_url ? on.media_url : '' });
    var gorselIpucu = h('p', { class: 'ipucu', id: 'kq-gorsel-i' });
    var gorselHata = h('p', { class: 'alan-hata', id: 'kq-gorsel-h', role: 'alert' });
    var gorselEtiket = h('label', { class: 'etiket', for: 'kq-gorsel' });
    // Düzenlemede işin türü, taslaktan gelince taslağın türü, yoksa bağlantıdan çıkan tür
    var medyaTur = job ? isTur(job) : on && (on.media_type === 'video' || on.media_type === 'image') ? on.media_type : turTahmin(gorsel.value.trim());
    if (platform === 'tiktok' || platform === 'youtube') medyaTur = 'video';
    var sonTahmin = uzantiTur(gorsel.value.trim());
    var turGrup = h('fieldset', { class: 'secim-grup kq-tur-grup', 'aria-describedby': 'kq-gorsel-i' }, [h('legend', { text: L('Medya türü', 'Media type') })]);
    var turSira = h('div', { class: 'secim-sira segment' });
    var turRadyo = {}, turEtiket = {};
    ['image', 'video'].forEach(function (t) {
      var id = 'kq-tur-' + t;
      turRadyo[t] = h('input', { type: 'radio', name: 'medya_tur', id: id, value: t, checked: t === medyaTur });
      turEtiket[t] = h('label', { for: id, text: TUR_AD[t] });
      turSira.appendChild(h('span', { class: 'secim' }, [turRadyo[t], turEtiket[t]]));
    });
    var turHata = h('p', { class: 'alan-hata', id: 'kq-tur-h', role: 'alert' });
    add(turGrup, [turSira, turHata]);
    // ykux13 (A-1.5): Medya türü bağlantı alanının içinden sağ sütunun başına (Biçim'in hemen altı) taşındı; sıra sabit
    var gorselAlan = h('div', { class: 'alan-k' }, [gorselEtiket, gorsel, gorselIpucu, gorselHata]);
    // ykux14 (A-2.1 kısıtlı): yükleme açıkken ve kanal Instagram değilken bağlantı alanı kapalı "Bağlantı yapıştır" içinde (bagYerlestir)
    // ykux14 (inceleme 2): details çocuklarına grid boşluğu uygulanmaz; parçalar iç kapta (.kq-bag-ic) alan-k aralığıyla durur
    var bagIc = h('div', { class: 'kq-bag-ic' });
    var bagDetay = h('details', { class: 'kq-bag' }, [h('summary', { text: L('Bağlantı yapıştır', 'Paste a link') }), bagIc]);

    // LinkedIn medya türü: Yok (yalnız metin) · Görsel · Çoklu görsel (karusel) · Video · PDF belge (karusel)
    var liSecim = job && job.platform === 'linkedin' ? liBicim(job)
      : on && LI_BICIM.indexOf(on.li_bicim) >= 0 ? on.li_bicim
      : on && Array.isArray(on.items) && on.items.length >= KARUSEL_MIN ? 'multi_image'
      : (function () {
        var u = gorsel.value.trim();
        if (!u) return 'yok';
        if (pdfMi(u)) return 'document';
        return turTahmin(u) === 'video' || (on && on.media_type === 'video') ? 'video' : 'image';
      })();
    var LI_IPUCU = {
      yok: L('Gönderi yalnız metinle yayınlanır.', 'The post goes out with text only.'),
      image: L('Tek görsel: JPG, PNG ya da GIF.', 'A single image: JPG, PNG or GIF.'),
      multi_image: L('2–10 görsel (JPG, PNG ya da GIF), kaydırılan tek gönderide.', '2–10 images (JPG, PNG or GIF) in one swipeable post.'),
      video: L('Tek video: yalnız MP4.', 'A single video: MP4 only.'),
      document: L('PDF belge LinkedIn\'de kaydırmalı karusel olarak görünür.', 'A PDF document shows on LinkedIn as a swipeable carousel.')
    };
    var liGrup = h('fieldset', { class: 'secim-grup kq-li-grup', 'aria-describedby': 'kq-li-i' }, [h('legend', { text: L('Medya türü', 'Media type') })]);
    var liSira = h('div', { class: 'secim-sira segment' });
    var liRadyo = {};
    LI_BICIM.forEach(function (f) {
      var id = 'kq-li-' + f;
      liRadyo[f] = h('input', { type: 'radio', name: 'li_bicim', id: id, value: f, checked: f === liSecim, 'aria-describedby': 'kq-li-h' });
      liSira.appendChild(h('span', { class: 'secim' }, [liRadyo[f], h('label', { for: id, text: LI_BICIM_AD[f] })]));
    });
    var liIpucu = h('p', { class: 'ipucu', id: 'kq-li-i' });
    var liHata = h('p', { class: 'alan-hata', id: 'kq-li-h', role: 'alert' });
    add(liGrup, [liSira, liIpucu, liHata]);
    function liTemizle() {
      liHata.textContent = '';
      LI_BICIM.forEach(function (f) { liRadyo[f].removeAttribute('aria-invalid'); });
    }

    // LinkedIn belge/video başlığı (belgede gerekli, en çok 200 karakter; videoda isteğe bağlı)
    var liOn = job && job.platform === 'linkedin' ? ttAyar(job) : {};
    var liBaslik = h('input', { class: 'kutu', type: 'text', id: 'kq-li-baslik', name: 'li_baslik', maxlength: String(LI_BASLIK_MAX), autocomplete: 'off', 'aria-describedby': 'kq-li-baslik-s kq-li-baslik-i kq-li-baslik-h',
      value: typeof liOn.title === 'string' ? liOn.title : !job && on && typeof on.li_baslik === 'string' ? on.li_baslik.slice(0, LI_BASLIK_MAX) : '' });
    var liBaslikEtiket = h('label', { class: 'etiket', for: 'kq-li-baslik' });
    var liBaslikSayac = h('p', { class: 'kq-sayac', id: 'kq-li-baslik-s' });
    var liBaslikIpucu = h('p', { class: 'ipucu', id: 'kq-li-baslik-i' });
    var liBaslikHata = h('p', { class: 'alan-hata', id: 'kq-li-baslik-h', role: 'alert' });
    var liBaslikAlan = h('div', { class: 'alan-k kq-li-baslik-alan', hidden: true }, [liBaslikEtiket, liBaslik, liBaslikSayac, liBaslikIpucu, liBaslikHata]);
    function liBaslikSayacYaz() {
      var n = uzunluk(liBaslik.value);
      liBaslikSayac.textContent = n + ' / ' + LI_BASLIK_MAX + L(' karakter', ' characters');
      liBaslikSayac.classList.toggle('kq-asim', n > LI_BASLIK_MAX);
    }
    liBaslik.addEventListener('input', function () { liBaslik.removeAttribute('aria-invalid'); liBaslikHata.textContent = ''; liBaslikSayacYaz(); });

    // Instagram biçimi: Gönderi (görsel) · Reels (video) · Hikâye (görsel ya da video, metin paylaşılmaz) · Karusel (2–10 öğe)
    var bicim = job && job.platform === 'instagram' ? igBicim(job)
      : !job && on && on.bicim === 'carousel' && Array.isArray(on.items) && on.items.length >= KARUSEL_MIN ? 'carousel'
      : !job && on && on.bicim === 'story' ? 'story'
      : medyaTur === 'video' ? 'reels' : 'post';
    var BICIM_IPUCU = {
      post: L('Akışta tek görsel; metin açıklama olur.', 'A single image in the feed; the text becomes the caption.'),
      reels: L('Tek video Reels olarak yayınlanır ve akışta da görünür; metin açıklama olur.', 'A single video is published as a Reel and also shows in the feed; the text becomes the caption.'),
      story: L('24 saat görünen tek görsel ya da video; metin paylaşılmaz.', 'A single image or video that stays up for 24 hours; the text is not posted.'),
      carousel: L('2–10 görsel ya da video, kaydırılan tek gönderide; metin açıklama olur.', '2–10 images or videos in one swipeable post; the text becomes the caption.')
    };
    var bicimGrup = h('fieldset', { class: 'secim-grup kq-bicim-grup', 'aria-describedby': 'kq-bicim-i' }, [h('legend', { text: L('Biçim', 'Format') })]);
    var bicimSira = h('div', { class: 'secim-sira segment' });
    var bicimRadyo = {};
    ['post', 'reels', 'story', 'carousel'].forEach(function (f) {
      var id = 'kq-bicim-' + f;
      bicimRadyo[f] = h('input', { type: 'radio', name: 'ig_bicim', id: id, value: f, checked: f === bicim, 'aria-describedby': 'kq-bicim-h' });
      bicimSira.appendChild(h('span', { class: 'secim' }, [bicimRadyo[f], h('label', { for: id, text: BICIM_AD[f] })]));
    });
    var bicimIpucu = h('p', { class: 'ipucu', id: 'kq-bicim-i' });
    var bicimHata = h('p', { class: 'alan-hata', id: 'kq-bicim-h', role: 'alert' });
    add(bicimGrup, [bicimSira, bicimIpucu, bicimHata]);

    // Karusel: tek bağlantı alanı yerine satır başına bir bağlantı (2–10); her öğenin türü uzantısından
    var ogeler = h('textarea', { class: 'kutu kq-ogeler-kutu', id: 'kq-ogeler', name: 'ogeler', rows: '6', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://', 'aria-describedby': 'kq-ogeler-s kq-ogeler-i kq-ogeler-h', value: job ? igOgeler(job).join('\n') : on && Array.isArray(on.items) ? on.items.join('\n') : '' });
    var ogelerSayac = h('p', { class: 'kq-sayac', id: 'kq-ogeler-s' });
    var ogelerHata = h('p', { class: 'alan-hata', id: 'kq-ogeler-h', role: 'alert' });
    var ogelerEtiket = h('label', { class: 'etiket', for: 'kq-ogeler' });
    var ogelerIpucu = h('p', { class: 'ipucu', id: 'kq-ogeler-i' });
    var ogelerAlan = h('div', { class: 'alan-k kq-ogeler-alan', hidden: true }, [ogelerEtiket, ogeler, ogelerSayac, ogelerIpucu, ogelerHata]);
    function ogeListe() { return ogeler.value.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
    function ogeSayacYaz() {
      var n = ogeListe().length;
      ogelerSayac.textContent = n + '/' + KARUSEL_MAX;
      ogelerSayac.classList.toggle('kq-asim', n > KARUSEL_MAX);
    }
    ogeler.addEventListener('input', function () { ogeler.removeAttribute('aria-invalid'); ogelerHata.textContent = ''; ogeSayacYaz(); });
    function bicimYaz() {
      var ig = platform === 'instagram';
      // Gönderi/Reels medya türünü izler (bağlantı uzantısı ya da kanal değişince); Hikâye ve Karusel seçimi kalır
      if (ig && (bicim === 'post' || bicim === 'reels')) bicim = medyaTur === 'video' ? 'reels' : 'post';
      bicimRadyo[bicim].checked = true;
      var hikaye = ig && bicim === 'story', karusel = ig && bicim === 'carousel';
      var li = platform === 'linkedin', liCok = li && liSecim === 'multi_image';
      bicimGrup.hidden = !ig;
      bicimIpucu.textContent = BICIM_IPUCU[bicim];
      // LinkedIn: tür seçimi kendi segmentinde; Çoklu görsel satır listesi, Yok'ta bağlantı alanı gizli
      liGrup.hidden = !li;
      if (li) { liRadyo[liSecim].checked = true; liIpucu.textContent = LI_IPUCU[liSecim]; }
      gorselAlan.hidden = karusel || liCok || (li && liSecim === 'yok');
      ogelerAlan.hidden = !karusel && !liCok;
      ogelerEtiket.textContent = liCok ? L('Görsel bağlantıları (gerekli, her satıra bir tane)', 'Image links (required, one per line)') : L('Karusel bağlantıları (gerekli, her satıra bir tane)', 'Carousel links (required, one per line)');
      ogelerIpucu.textContent = liCok
        ? L('2 ile 10 arası, herkese açık ve https ile başlayan JPG, PNG ya da GIF bağlantısı. Sıra gönderideki sıradır.', '2 to 10 public JPG, PNG or GIF links that start with https. The order is the order in the post.')
        : L('2 ile 10 arası, herkese açık ve https ile başlayan bağlantı. Sıra karuseldeki sıradır. .mp4/.mov/.m4v ile biten satır video, ötekiler görsel sayılır. Görsel: JPEG, en çok 8 MB; video: MP4 ya da MOV, en çok 60 saniye.', '2 to 10 public links that start with https. The order is the carousel order. A line ending in .mp4/.mov/.m4v counts as a video, anything else as an image. Image: JPEG, at most 8 MB; video: MP4 or MOV, at most 60 seconds.');
      var liBelge = li && liSecim === 'document';
      liBaslikAlan.hidden = !(li && (liBelge || liSecim === 'video'));
      liBaslikEtiket.textContent = liBelge ? L('Belge başlığı (gerekli)', 'Document title (required)') : L('Video başlığı (isteğe bağlı)', 'Video title (optional)');
      liBaslikIpucu.textContent = liBelge
        ? L('LinkedIn belgenin üstünde bu başlığı gösterir. En çok 200 karakter; < ve > kullanılamaz.', 'LinkedIn shows this title above the document. At most 200 characters; < and > are not allowed.')
        : L('Boş bırakırsan LinkedIn başlıksız gösterir. En çok 200 karakter.', 'If you leave it empty, LinkedIn shows the video without a title. At most 200 characters.');
      liBaslikSayacYaz();
      // Tür seçimi yalnız Instagram Hikâye'de; Gönderi görsel, Reels video, Karusel her satırın uzantısından. ykux13 (A-1.6): TikTok ve
      // YouTube tek seçenekli (yalnız video) olduğu için grup hiç görünmez; kural bağlantı alanının ipucunda bir kez yazar
      turGrup.hidden = !(ig && hikaye);
      turEtiket.video.textContent = ig ? L('Video', 'Video') : TUR_AD.video;
      metinNot.hidden = !hikaye;
      // Gizli not da doğrudan başvurulursa okunur: yalnız Hikâye'de açıklamaya eklenir
      metin.setAttribute('aria-describedby', hikaye ? 'kq-sayac kq-metin-not kq-metin-h' : 'kq-sayac kq-metin-h');
      metinEtiket.textContent = hikaye ? L('Gönderi metni (isteğe bağlı)', 'Post text (optional)') : L('Gönderi metni', 'Post text');
      ogeSayacYaz();
      ipucuYaz();
      medyaOnizYaz();
    }
    function turSec(t) {
      if (platform === 'tiktok' || platform === 'youtube') t = 'video';
      medyaTur = t;
      turRadyo[t].checked = true;
      turHata.textContent = '';
      turRadyo.image.removeAttribute('aria-invalid'); turRadyo.video.removeAttribute('aria-invalid');
      bicimYaz();
    }
    /* ykux14 (inceleme 1): bağlantı alanı kapalı "Bağlantı yapıştır" içindeyken biçim kuralları (kural) medya bölgesinde, kutunun dışında
       kalır (seçen ya da yükleyen de okur); kutuda yalnız bağlantı cümlesi (bag) ve "(gerekli)"siz etiket. Açık kipte metinler aynen (tam) */
    var ipucuParca = { etiket: '', tam: '', bag: '', kural: '' };
    function ipucuYaz() {
      var p = ipucuParca;
      var BAG = L('Herkese açık, https ile başlayan bir bağlantı yapıştır.', 'Paste a public link that starts with https.');
      if (platform === 'linkedin') {
        p.etiket = liSecim === 'video' ? L('Video bağlantısı (gerekli)', 'Video link (required)')
          : liSecim === 'document' ? L('PDF bağlantısı (gerekli)', 'PDF link (required)')
          : L('Görsel bağlantısı (gerekli)', 'Image link (required)');
        p.tam = liSecim === 'video'
          ? L('Herkese açık, https ile başlayan ve .mp4 ile biten bir bağlantı yapıştır ya da yukarıdan seç.', 'Paste a public link that starts with https and ends in .mp4, or pick one above.')
          : liSecim === 'document'
          ? L('Herkese açık, https ile başlayan ve .pdf ile biten bir bağlantı yapıştır ya da yukarıdan seç.', 'Paste a public link that starts with https and ends in .pdf, or pick one above.')
          : L('Herkese açık, https ile başlayan bir JPG, PNG ya da GIF bağlantısı yapıştır ya da yukarıdan seç.', 'Paste a public JPG, PNG or GIF link that starts with https, or pick one above.');
        p.bag = liSecim === 'video' ? L('Herkese açık, https ile başlayan ve .mp4 ile biten bir bağlantı yapıştır.', 'Paste a public link that starts with https and ends in .mp4.')
          : liSecim === 'document' ? L('Herkese açık, https ile başlayan ve .pdf ile biten bir bağlantı yapıştır.', 'Paste a public link that starts with https and ends in .pdf.')
          : L('Herkese açık, https ile başlayan bir JPG, PNG ya da GIF bağlantısı yapıştır.', 'Paste a public JPG, PNG or GIF link that starts with https.');
        p.kural = liSecim === 'video' ? L('LinkedIn yalnız MP4 video kabul eder.', 'LinkedIn only accepts MP4 video.')
          : liSecim === 'document' ? L('PDF dosyası olmalı.', 'It must be a PDF file.')
          : L('JPG, PNG ya da GIF olabilir.', 'It can be a JPG, PNG or GIF.');
        return ipucuDagit();
      }
      if (platform === 'tiktok') {
        p.etiket = L('Video bağlantısı (gerekli)', 'Video link (required)');
        p.tam = L('TikTok gönderisi videoyla yayınlanır. Herkese açık, https ile başlayan bir bağlantı yapıştır. MP4 ya da MOV (H.264), önerilen oran 9:16, en çok 64 MB; en uzun süre TikTok hesabına göre değişir (aşağıda yazar).', 'A TikTok post goes out with a video. Paste a public link that starts with https. MP4 or MOV (H.264), 9:16 recommended, at most 64 MB; the maximum length depends on the TikTok account (shown below).');
        p.bag = BAG;
        p.kural = L('TikTok gönderisi videoyla yayınlanır. MP4 ya da MOV (H.264), önerilen oran 9:16, en çok 64 MB; en uzun süre TikTok hesabına göre değişir (aşağıda yazar).', 'A TikTok post goes out with a video. MP4 or MOV (H.264), 9:16 recommended, at most 64 MB; the maximum length depends on the TikTok account (shown below).');
        return ipucuDagit();
      }
      if (platform === 'youtube') {
        p.etiket = L('Video bağlantısı (gerekli)', 'Video link (required)');
        p.tam = L('YouTube gönderisi Shorts videosu olarak yüklenir. Herkese açık, https ile başlayan bir bağlantı yapıştır. MP4 ya da MOV, önerilen oran 9:16 (dikey), Shorts için en çok 3 dakika.', 'A YouTube post is uploaded as a Shorts video. Paste a public link that starts with https. MP4 or MOV, 9:16 (vertical) recommended, at most 3 minutes for Shorts.');
        p.bag = BAG;
        p.kural = L('YouTube gönderisi Shorts videosu olarak yüklenir. MP4 ya da MOV, önerilen oran 9:16 (dikey), Shorts için en çok 3 dakika.', 'A YouTube post is uploaded as a Shorts video. MP4 or MOV, 9:16 (vertical) recommended, at most 3 minutes for Shorts.');
        return ipucuDagit();
      }
      p.etiket = bicim === 'post' ? L('Görsel bağlantısı (gerekli)', 'Image link (required)')
        : bicim === 'reels' ? L('Video bağlantısı (gerekli)', 'Video link (required)')
        : L('Görsel veya video bağlantısı (gerekli)', 'Image or video link (required)');
      var bas = L('Instagram gönderisi görsel ya da video olmadan yayınlanamaz. Herkese açık, https ile başlayan bir bağlantı yapıştır. ', 'An Instagram post cannot be published without an image or a video. Paste a public link that starts with https. ');
      p.tam = bas + (bicim === 'story'
        ? (medyaTur === 'video'
          ? L('Hikâye videosu: MP4 ya da MOV, H.264, önerilen oran 9:16, 3 ile 60 saniye arası, en çok 100 MB.', 'Story video: MP4 or MOV, H.264, 9:16 recommended, 3 to 60 seconds, at most 100 MB.')
          : L('Hikâye görseli: JPEG, önerilen oran 9:16, en çok 8 MB.', 'Story image: JPEG, 9:16 recommended, at most 8 MB.'))
        : medyaTur === 'video'
        ? L('Video (Reels): MP4 ya da MOV, H.264, önerilen oran 9:16, 3 saniye ile 15 dakika arası, en çok 300 MB; bağlantı herkese açık ve https olmalı.', 'Video (Reels): MP4 or MOV, H.264, 9:16 recommended, 3 seconds to 15 minutes, at most 300 MB; the link must be public and https.')
        : L('Görsel: JPEG, en-boy oranı 4:5 ile 1.91:1 arası, en çok 8 MB.', 'Image: JPEG, aspect ratio between 4:5 and 1.91:1, at most 8 MB.'));
      // Instagram'da bağlantı alanı hep açık (App Review akışı): parçalara bölünmez
      p.bag = p.tam; p.kural = '';
      return ipucuDagit();
    }
    function ipucuDagit() {
      var p = ipucuParca, kapali = !!medyaKural && bagKapali() && !!p.kural;
      gorselEtiket.textContent = kapali ? p.etiket.replace(/\s*\([^)]*\)\s*$/, '') : p.etiket;
      gorselIpucu.textContent = kapali ? p.bag : p.tam;
      if (!medyaKural) return;
      medyaKural.textContent = kapali ? p.kural : '';
      medyaKural.hidden = !kapali;
    }
    function kanalYaz() {
      var li = platform === 'linkedin', tt = platform === 'tiktok', yt = platform === 'youtube';
      ttPanel.hidden = !tt;
      ytPanel.hidden = !yt;
      if (tt) { ttYukle(); ttSureOlc(); }
      if (li) { medyaTur = liSecim === 'video' ? 'video' : 'image'; turRadyo[medyaTur].checked = true; bicimYaz(); }
      else if ((tt || yt) && medyaTur !== 'video') turSec('video');
      else bicimYaz();
      sayacYaz();
    }
    // Bağlantının uzantısı (.mp4/.mov/.m4v ya da .jpg/.png ...) türü değiştirdiğinde tür kendiliğinden seçilir;
    // kullanıcı sonra yine değiştirebilir
    gorsel.addEventListener('input', function () {
      gorsel.removeAttribute('aria-invalid'); gorselHata.textContent = ''; medyaHata.textContent = '';
      var u = gorsel.value.trim(), t = uzantiTur(u);
      if (platform === 'linkedin') {
        var f = pdfMi(u) ? 'document' : t === 'video' ? 'video' : t === 'image' && (liSecim === 'video' || liSecim === 'document') ? 'image' : '';
        if (f && f !== liSecim) { liSec(f); return; }
        medyaOnizYaz();
        return;
      }
      if (t && t !== sonTahmin) { sonTahmin = t; if (t !== medyaTur) turSec(t); }
      else if (!t) sonTahmin = '';
      medyaOnizYaz();
    });
    ogeler.addEventListener('change', function () { medyaOnizYaz(); });
    // LinkedIn biçimi seçilir; Çoklu görsele geçerken tek bağlantı listenin ilk satırı olur
    function liSec(f) {
      if (LI_BICIM.indexOf(f) < 0) return;
      if (f === 'multi_image' && liSecim !== 'multi_image' && !ogeler.value.trim() && gorsel.value.trim()) ogeler.value = gorsel.value.trim() + '\n';
      liSecim = f;
      liTemizle();
      medyaTur = f === 'video' ? 'video' : 'image';
      turRadyo[medyaTur].checked = true;
      bicimYaz();
    }
    liSira.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'li_bicim') liSec(e.target.value);
    });
    gorsel.addEventListener('change', function () { ttSureOlc(); });
    turSira.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'medya_tur') turSec(e.target.value);
    });
    bicimSira.addEventListener('change', function (e) {
      if (!e.target || e.target.name !== 'ig_bicim') return;
      bicim = e.target.value;
      bicimHata.textContent = '';
      Object.keys(bicimRadyo).forEach(function (f) { bicimRadyo[f].removeAttribute('aria-invalid'); });
      // Karusele geçerken tek bağlantı listenin ilk satırı olur
      if (bicim === 'carousel' && !ogeler.value.trim() && gorsel.value.trim()) ogeler.value = gorsel.value.trim() + '\n';
      if (bicim === 'post') turSec('image');
      else if (bicim === 'reels') turSec('video');
      else bicimYaz();
    });
    kanalSira.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'kanal') {
        platform = e.target.value; kanalHata.textContent = ''; kanalYaz();
        // LinkedIn'den Instagram'a dönünce video bağlantısı yeniden Video seçtirir
        if (platform === 'instagram' && medyaTur === 'image' && turTahmin(gorsel.value.trim()) === 'video') turSec('video');
        // LinkedIn'e geçerken "Yok" seçiliyse girilmiş bağlantı/karusel uygun biçimi seçtirir
        if (platform === 'linkedin' && liSecim === 'yok') {
          var gu = gorsel.value.trim(), ol = ogeListe();
          if (gu) liSec(pdfMi(gu) ? 'document' : turTahmin(gu) === 'video' ? 'video' : 'image');
          else if (ol.length >= KARUSEL_MIN && ol.every(function (u) { return LI_GORSEL.test(urlYol(u)); })) liSec('multi_image');
        }
      }
    });

    // TikTok paylaşım ayarları (TikTok Direct Post arayüz kuralları): paylaşılacak hesabın adı görünür, görünürlüğün
    // varsayılanı yok, yorum/Duet/Stitch izni kapalı başlar ve hesap kapattıysa kilitlenir, marka açıklaması ve yapay zekâ
    // etiketi isteğe bağlı. Seçenekler /publish/tiktok/creator'dan (creator_info) gelir; worker yayın anında yeniden denetler.
    var ttOn = ttAyar(job);
    var ttYuklendi = false;
    var ttKimlik = h('div', { class: 'kq-tt-kimlik', 'aria-live': 'polite' });
    var ttSec = h('select', { class: 'kutu', id: 'kq-tt-gizlilik', name: 'tt_gizlilik', 'aria-describedby': 'kq-tt-gizlilik-i kq-tt-h' });
    var ttSecIpucu = h('p', { class: 'ipucu', id: 'kq-tt-gizlilik-i', text: L('TikTok kuralı gereği varsayılan yok; her gönderi için sen seçersin.', 'TikTok requires you to choose this for every post; there is no default.') });
    function ttKutu(ad, etiket, isaretli) {
      var id = 'kq-tt-' + ad;
      var k = h('input', { type: 'checkbox', id: id, name: 'tt_' + ad, class: 'kq-onay-kutu', checked: isaretli });
      // ykux8 (A-5.3): kit ck-onay; satırın tamamı tıklanır (≥ 44 px)
      return { k: k, el: h('label', { class: 'ck-onay kq-onay-sira', for: id }, [k, h('span', { class: 'kq-cumle', text: etiket })]) };
    }
    var ttYorum = ttKutu('yorum', L('Yorumlara izin ver', 'Allow comments'), ttOn.disable_comment === false);
    var ttDuet = ttKutu('duet', L('Duet\'e izin ver', 'Allow Duet'), ttOn.disable_duet === false);
    var ttStitch = ttKutu('stitch', L('Stitch\'e izin ver', 'Allow Stitch'), ttOn.disable_stitch === false);
    var ttIzinNot = h('p', { class: 'ipucu', hidden: true, text: L('TikTok hesap ayarlarında kapalı olan izinler burada açılamaz.', 'Interactions turned off in the TikTok account settings cannot be turned on here.') });
    var ttMarka = ttKutu('marka', L('Bu video bir markayı, ürünü ya da hizmeti tanıtıyor', 'This video promotes a brand, product or service'), !!(ttOn.brand_organic_toggle || ttOn.brand_content_toggle));
    var ttKendi = ttKutu('kendi', L('Kendi markam: video "Tanıtım içeriği" etiketiyle yayınlanır', 'Your brand: the video is labeled "Promotional content"'), !!ttOn.brand_organic_toggle);
    var ttUcretli = ttKutu('ucretli', L('Markalı içerik: video "Ücretli ortaklık" etiketiyle yayınlanır', 'Branded content: the video is labeled "Paid partnership"'), !!ttOn.brand_content_toggle);
    var ttMarkaAlt = h('div', { class: 'kq-tt-alt' }, [ttKendi.el, ttUcretli.el]);
    var ttMarkaNot = h('p', { class: 'ipucu', id: 'kq-tt-marka-i' });
    // F18-15: ai_uretim (gerçekçi AI medya beyanı, AI Video paylaş kartından) varsa etiket kilitli: sunucu is_aigc'i zaten zorla açar
    var ttAiU = ttOn.ai_uretim === true;
    var ttYz = ttKutu('yz', L('Yapay zekâyla üretildi (TikTok "Yapay zekâ ile üretildi" etiketi ekler)', 'Made with AI (TikTok adds an "AI-generated" label)'), !!ttOn.is_aigc || ttAiU);
    var ttYzNot = h('p', { class: 'ipucu', id: 'kq-tt-yz-i', hidden: !ttAiU, text: L('Bu video gerçekçi AI görüntü içeriyor: yapay zekâ etiketi zorunlu, kaldırılamaz.', 'This video contains realistic AI imagery: the AI-generated label is required and cannot be removed.') });
    if (ttAiU) { ttYz.k.disabled = true; ttYz.k.setAttribute('aria-describedby', 'kq-tt-yz-i'); }
    var ttSureNot = h('p', { class: 'ipucu', hidden: true });
    var ttRiza = h('p', { class: 'ipucu kq-tt-riza' });
    var ttHata = h('p', { class: 'alan-hata', id: 'kq-tt-h', role: 'alert' });
    var ttPanel = h('fieldset', { class: 'secim-grup kq-tt-panel', hidden: true }, [
      h('legend', { text: L('TikTok paylaşım ayarları', 'TikTok posting settings') }),
      ttKimlik,
      TT_DENETIMSIZ ? uyariKutu('bilgi', L('TikTok onayı bekleniyor: şimdilik yalnız "Sadece ben" paylaşılabilir; TikTok hesabı gizli olmalı.', 'Waiting for TikTok approval: for now only "Only me" can be posted, and the TikTok account must be private.')) : null,
      h('div', { class: 'alan-k' }, [h('label', { class: 'etiket', for: 'kq-tt-gizlilik', text: L('Bu videoyu kimler görebilir?', 'Who can view this video?') }), ttSec, ttSecIpucu]),
      h('div', { class: 'kq-tt-blok', role: 'group', 'aria-labelledby': 'kq-tt-izin-b' }, [h('p', { class: 'etiket', id: 'kq-tt-izin-b', text: L('Kullanıcılar ne yapabilir?', 'Allow users to') }), ttYorum.el, ttDuet.el, ttStitch.el, ttIzinNot]),
      h('div', { class: 'kq-tt-blok', role: 'group', 'aria-labelledby': 'kq-tt-marka-b' }, [h('p', { class: 'etiket', id: 'kq-tt-marka-b', text: L('İçerik açıklaması', 'Disclose video content') }), ttMarka.el, ttMarkaAlt, ttMarkaNot, ttYz.el, ttYzNot]),
      ttSureNot,
      h('p', { class: 'ipucu', text: L('Onaylanınca video seçtiğin saatte TikTok\'a yüklenir; TikTok videoyu işlediği için paylaşım birkaç dakika sürebilir.', 'Once approved, the video is uploaded to TikTok at the time you picked; posting can take a few minutes while TikTok processes the video.') }),
      ttRiza,
      ttHata
    ]);
    // Görünürlük seçenekleri: önce yalnız kayıtlı seçim, creator_info gelince hesabın izin verdikleri (sırası TikTok'un)
    function ttSecenekYaz(liste, secili) {
      bosalt(ttSec);
      ttSec.appendChild(h('option', { value: '', text: L('Seç…', 'Choose…') }));
      liste.forEach(function (p) { if (TT_GIZLILIK[p]) ttSec.appendChild(h('option', { value: p, text: TT_GIZLILIK[p] })); });
      ttSec.value = secili && liste.indexOf(secili) >= 0 ? secili : '';
      ttKilit();
      return ttSec.value === (secili || '');
    }
    // Markalı içerik "Sadece ben" ile paylaşılamaz: biri seçiliyken öteki kilitlenir; rıza metni markalı içerikte genişler
    function ttKilit() {
      var marka = ttMarka.k.checked, ucretli = marka && ttUcretli.k.checked, ozel = ttSec.value === 'SELF_ONLY';
      Array.prototype.forEach.call(ttSec.options, function (o) { if (o.value === 'SELF_ONLY') o.disabled = ucretli; });
      ttUcretli.k.disabled = ozel;
      ttMarkaAlt.hidden = !marka;
      ttMarkaNot.textContent = !marka ? '' : ozel ? L('Markalı içerik "Sadece ben" görünürlüğüyle paylaşılamaz; bunun için başka bir görünürlük seç.', 'Branded content cannot be posted as "Only me"; choose another visibility for it.')
        : ucretli ? L('Video "Ücretli ortaklık" etiketiyle yayınlanır.', 'The video is labeled "Paid partnership".')
        : ttKendi.k.checked ? L('Video "Tanıtım içeriği" etiketiyle yayınlanır.', 'The video is labeled "Promotional content".')
        : L('Seçeneklerden en az birini işaretle.', 'Tick at least one of the options.');
      bosalt(ttRiza);
      var muzik = h('a', { href: 'https://www.tiktok.com/legal/page/global/music-usage-confirmation/en', target: '_blank', rel: 'noopener', text: L('Müzik Kullanım Onayı', 'Music Usage Confirmation') });
      var bc = ucretli ? h('a', { href: 'https://www.tiktok.com/legal/page/global/bc-policy/en', target: '_blank', rel: 'noopener', text: L('Markalı İçerik Politikası', 'Branded Content Policy') }) : null;
      add(ttRiza, EN
        ? ['By approving the post, you agree to TikTok\'s ', bc, bc ? ' and ' : null, muzik, '.']
        : ['Gönderiyi onaylayarak TikTok\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.']);
    }
    // ykux2: /publish/tiktok/creator da plana bağlı (P:399 needPlan); kilitliyken istek atılmaz, "Tekrar dene" yerine kilit + Planları gör
    function ttKilitNotu() { add(ttKimlik, uyariKutu('uyari', [PLAN_KILIT, ' ', planBag()])); }
    function ttYukle() {
      if (ttYuklendi) return;
      ttYuklendi = true;
      bosalt(ttKimlik);
      if (planKilitli()) return ttKilitNotu();
      ttKimlik.appendChild(h('p', { class: 'ipucu', text: L('TikTok hesabı okunuyor…', 'Reading the TikTok account…') }));
      api('GET', '/publish/tiktok/creator').then(function (res) {
        if (my !== tur) return;
        var d = res.data;
        bosalt(ttKimlik);
        if (!d || !d.ok || !d.creator) {
          var kod = hataKodu(res);
          if (kod === 'plan_required') { planKilitYaz(res); return ttKilitNotu(); }
          var bag = kod === 'not_found' || kod === 'not_connected' || kod === 'reconnect_required';
          var tx = kod === 'not_found' || kod === 'not_connected' ? L('Bağlı TikTok hesabı yok. Önce TikTok hesabını bağla; taslağı yine de kaydedebilirsin.', 'No TikTok account is connected. Connect your TikTok account first; you can still save the draft.')
            : kod === 'reconnect_required' ? L('TikTok hesabının paylaşım izni yok. Bağlı hesaplar\'da TikTok kartındaki "Paylaşım izni ver" ile izin ver; taslağı yine de kaydedebilirsin.', 'Your TikTok account has no posting permission. Use "Allow posting" on the TikTok card in Connected accounts; you can still save the draft.')
            : kod === 'platform' ? hataMetni('platform')
            : L('TikTok hesap bilgisi şu an alınamadı. Taslağı kaydedebilirsin; onaydan önce yeniden dene.', 'The TikTok account details could not be loaded right now. You can save the draft; try again before approving.');
          var yeniden = !bag && kod !== 'platform' ? h('button', { type: 'button', class: 'btn btn-metin', text: L('Yeniden dene', 'Try again'), onclick: function () { ttYuklendi = false; ttYukle(); } }) : null;
          add(ttKimlik, uyariKutu('uyari', [tx, ' ', bag ? bagLink('Bağlı hesaplar', 'Connected accounts') : yeniden]));
          return;
        }
        var cr = d.creator;
        if (!dokunuldu) setTimeout(function () { if (!dokunuldu) ilkImza = imza(); }, 0); // ykux14: hesap seçenekleri formu kirletmez
        add(ttKimlik, h('p', { class: 'kq-tt-hesap' }, [L('Paylaşılacak TikTok hesabı: ', 'Posting to TikTok account: '), h('strong', { text: String(cr.nickname || cr.username || '') }), cr.username ? ' (@' + cr.username + ')' : '']));
        var once = ttSec.value || ttOn.privacy_level || '';
        if (!ttSecenekYaz(Array.isArray(d.privacy_options) ? d.privacy_options : [], once)) {
          ttSecIpucu.textContent = L('Kayıtlı görünürlük bu hesapta artık seçilemiyor; yeniden seç.', 'The saved visibility is no longer available for this account; choose again.');
        }
        if (d.only_self) ttSecIpucu.textContent = L('TikTok hesabın gizli: video yalnız "Sadece ben" görünürlüğüyle paylaşılabilir.', 'Your TikTok account is private: the video can only be posted as "Only me".');
        var kilitli = false;
        [[ttYorum, d.comment_disabled], [ttDuet, d.duet_disabled], [ttStitch, d.stitch_disabled]].forEach(function (x) {
          if (x[1]) { x[0].k.checked = false; x[0].k.disabled = true; kilitli = true; }
        });
        ttIzinNot.hidden = !kilitli;
        var mx = Number(d.max_duration_sec);
        ttMax = mx > 0 ? mx : 0;
        ttSureYaz();
        if (mx > 0) {
          ttSureNot.hidden = false;
          ttSureNot.textContent = mx % 60 === 0 && mx >= 60
            ? L('Bu hesap en çok ' + (mx / 60) + ' dakikalık video paylaşabilir.', 'This account can post videos up to ' + (mx / 60) + ' minutes long.')
            : L('Bu hesap en çok ' + mx + ' saniyelik video paylaşabilir.', 'This account can post videos up to ' + mx + ' seconds long.');
        }
      });
    }
    // Video süresi tarayıcıda ölçülür (gizli <video preload=metadata>): duration_sec olarak kaydedilir, hesabın en uzun
    // süresini aşan video onaya gönderilemez. Ölçülemezse (CORS/CSP, biçim) alan boş kalır; worker yayın anında denetler.
    var ttMax = 0, ttSure = { url: '', sn: 0, durum: '' };
    if (job && job.media_url && ttOn.duration_sec > 0) ttSure = { url: job.media_url, sn: Number(ttOn.duration_sec), durum: 'tamam' };
    function ttSureYaz() {
      if (ttSure.durum !== 'tamam' || !(ttMax > 0) || ttSure.url !== gorsel.value.trim()) return;
      if (ttSure.sn > ttMax) {
        ttHata.textContent = L('Video ' + Math.round(ttSure.sn) + ' saniye; bu TikTok hesabı en çok ' + ttMax + ' saniyelik video paylaşabilir. Daha kısa bir video seç.', 'The video is ' + Math.round(ttSure.sn) + ' seconds; this TikTok account can post videos up to ' + ttMax + ' seconds. Choose a shorter video.');
      } else if (/saniye; bu TikTok|seconds; this TikTok/.test(ttHata.textContent)) {
        ttHata.textContent = '';
      }
    }
    function ttSureOlc() {
      var url = gorsel.value.trim();
      if (platform !== 'tiktok' || !/^https:\/\//.test(url) || url === ttSure.url) return;
      ttSure = { url: url, sn: 0, durum: 'olcuyor' };
      var v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true; v.hidden = true;
      var bitti = false;
      function son(sn) {
        if (bitti) return;
        bitti = true;
        v.removeAttribute('src'); try { v.load(); } catch (er) { /* yok */ }
        if (ttSure.url !== url) return;
        ttSure = sn > 0 && isFinite(sn) ? { url: url, sn: Math.round(sn * 10) / 10, durum: 'tamam' } : { url: url, sn: 0, durum: 'yok' };
        ttSureYaz();
      }
      v.addEventListener('loadedmetadata', function () { son(v.duration); });
      v.addEventListener('error', function () { son(0); });
      setTimeout(function () { son(0); }, 15000);
      v.src = url;
    }
    function ttAyarlar() {
      var marka = ttMarka.k.checked;
      var o = {
        privacy_level: ttSec.value || null,
        disable_comment: !ttYorum.k.checked, disable_duet: !ttDuet.k.checked, disable_stitch: !ttStitch.k.checked,
        brand_organic_toggle: marka && ttKendi.k.checked, brand_content_toggle: marka && ttUcretli.k.checked,
        is_aigc: ttYz.k.checked || ttAiU
      };
      if (ttAiU) o.ai_uretim = true;
      if (ttSure.durum === 'tamam' && ttSure.sn > 0 && ttSure.url === gorsel.value.trim()) o.duration_sec = ttSure.sn;
      return o;
    }
    // ykux13: ayar grubunda yalnız düzelen alanın işareti kalkar (eski: her değişiklikte hepsi); ortak satır işaretli kalan ilk alanın
    // mesajını söyler, hiç kalmazsa boşalır. Listede olmayan (sunucudan gelen) işaret eskisi gibi ilk değişiklikte kalkar
    function grupTazele(liste, alanlar, yer) {
      var t = '';
      alanlar.forEach(function (el) { if (!liste.some(function (x) { return x.el === el; })) el.removeAttribute('aria-invalid'); });
      liste.some(function (x) { if (x.el.getAttribute('aria-invalid') === 'true') { t = x.t; return true; } return false; });
      if (yer.textContent !== t) yer.textContent = t;
    }
    var kontrolEylem = 'onaya'; // son gönderimin eylemi: ayar değişince hangi kuralların geçerli olduğunu söyler
    // ykux13 (A-1.4): TikTok ayar grubunun bütün hataları (gönderimde hepsi işaretlenir; satırda ilk mesaj). Sıra eski denetimle aynı
    function ttKontrol(eylem) {
      var to = ttAyarlar(), gorAd = L('TikTok görünürlüğü', 'TikTok visibility'), l = [];
      if (eylem === 'onaya' && !to.privacy_level) l.push({ el: ttSec, t: L('Bu videoyu kimlerin görebileceğini seç.', 'Choose who can view this video.'), ad: gorAd });
      if (ttMarka.k.checked && !to.brand_organic_toggle && !to.brand_content_toggle) l.push({ el: ttKendi.k, t: L('Marka açıklaması için seçeneklerden en az birini işaretle ya da kutuyu kaldır.', 'Tick at least one disclosure option, or untick the box.'), ad: L('İçerik açıklaması', 'Content disclosure') });
      if (to.brand_content_toggle && to.privacy_level === 'SELF_ONLY') l.push({ el: ttSec, t: hataMetni('tt_branded_private'), ad: gorAd });
      return l;
    }
    ttSecenekYaz(ttOn.privacy_level && TT_GIZLILIK[ttOn.privacy_level] ? [ttOn.privacy_level] : [], ttOn.privacy_level);
    // ykux13: ayar değişince yalnız düzelen alanın işareti kalkar; ortak satır kalan ilk hatayı söyler (hiç kalmazsa boşalır)
    ttPanel.addEventListener('change', function () {
      grupTazele(ttKontrol(kontrolEylem), [ttSec, ttKendi.k], ttHata);
      ttKilit();
    });

    // YouTube (Shorts) ayarları: başlık (1–100, onay için gerekli), görünürlük (varsayılan herkese açık), çocuklara özel
    // beyanı (YouTube/COPPA kuralı: varsayılan yok, her video için seçilir). Ayarlar onay özetine girer; değişirse onay düşer.
    var ytOn = ttAyar(job);
    var ytBaslik = h('input', { class: 'kutu', type: 'text', id: 'kq-yt-baslik', name: 'yt_baslik', maxlength: String(YT_BASLIK_MAX), autocomplete: 'off', 'aria-describedby': 'kq-yt-baslik-s kq-yt-h', value: typeof ytOn.title === 'string' ? ytOn.title : '' });
    var ytBaslikSayac = h('p', { class: 'kq-sayac', id: 'kq-yt-baslik-s' });
    function ytSayacYaz() {
      var n = uzunluk(ytBaslik.value);
      ytBaslikSayac.textContent = n + '/' + YT_BASLIK_MAX;
      ytBaslikSayac.classList.toggle('kq-asim', n > YT_BASLIK_MAX);
    }
    var ytSec = h('select', { class: 'kutu', id: 'kq-yt-gizlilik', name: 'yt_gizlilik', 'aria-describedby': 'kq-yt-h' });
    ['public', 'unlisted', 'private'].forEach(function (p) { ytSec.appendChild(h('option', { value: p, text: YT_GIZLILIK[p] })); });
    ytSec.value = YT_GIZLILIK[ytOn.privacy_status] ? ytOn.privacy_status : 'public';
    function ytRadyo(ad, deger, etiket) {
      var id = 'kq-yt-cocuk-' + ad;
      var k = h('input', { type: 'radio', name: 'yt_cocuk', id: id, value: deger, checked: ytOn.made_for_kids === (deger === 'evet') && typeof ytOn.made_for_kids === 'boolean', 'aria-describedby': 'kq-yt-cocuk-i kq-yt-h' });
      return { k: k, el: h('span', { class: 'secim' }, [k, h('label', { for: id, text: etiket })]) };
    }
    var ytEvet = ytRadyo('evet', 'evet', L('Evet, çocuklara özel', 'Yes, it\'s made for kids'));
    var ytHayir = ytRadyo('hayir', 'hayir', L('Hayır, çocuklara özel değil', 'No, it\'s not made for kids'));
    var ytHata = h('p', { class: 'alan-hata', id: 'kq-yt-h', role: 'alert' });
    var ytPanel = h('fieldset', { class: 'secim-grup kq-tt-panel kq-yt-panel', hidden: true }, [
      h('legend', { text: L('YouTube ayarları', 'YouTube settings') }),
      h('div', { class: 'alan-k' }, [h('label', { class: 'etiket', for: 'kq-yt-baslik', text: L('Video başlığı (gerekli)', 'Video title (required)') }), ytBaslik, ytBaslikSayac]),
      h('div', { class: 'alan-k' }, [h('label', { class: 'etiket', for: 'kq-yt-gizlilik', text: L('Görünürlük', 'Visibility') }), ytSec]),
      h('div', { class: 'kq-tt-blok', role: 'radiogroup', 'aria-labelledby': 'kq-yt-cocuk-b', 'aria-required': 'true' }, [
        h('p', { class: 'etiket', id: 'kq-yt-cocuk-b', text: L('Bu video çocuklara özel mi? (gerekli)', 'Is this video made for kids? (required)') }),
        h('div', { class: 'secim-sira' }, [ytEvet.el, ytHayir.el]),
        h('p', { class: 'ipucu', id: 'kq-yt-cocuk-i', text: L('YouTube her video için bu beyanı ister (ABD COPPA kuralı); varsayılan yok.', 'YouTube requires this declaration for every video (US COPPA rule); there is no default.') })
      ]),
      ytOn.ai_uretim === true ? h('p', { class: 'ipucu kq-yt-aiu', text: L('Bu video gerçekçi AI görüntü içeriyor: YouTube\'a "değiştirilmiş ya da sentetik içerik" beyanıyla yüklenir (zorunlu, kaldırılamaz).', 'This video contains realistic AI imagery: it is uploaded to YouTube with the "altered or synthetic content" disclosure (required, cannot be removed).') }) : null,
      h('p', { class: 'ipucu', text: L('Gönderi metni videonun açıklaması olur. Onaylanınca video seçtiğin saatte YouTube kanalına Shorts olarak yüklenir.', 'The post text becomes the video description. Once approved, the video is uploaded to the YouTube channel as a Short at the time you picked.') }),
      ytHata
    ]);
    function ytAyarlar() {
      var t = ytBaslik.value.trim();
      var o = { title: t || null, privacy_status: ytSec.value || 'public', made_for_kids: ytEvet.k.checked ? true : ytHayir.k.checked ? false : null };
      if (ytOn.ai_uretim === true) o.ai_uretim = true; // F18-15: beyan korunur (sunucu da yapışkan tutar)
      return o;
    }
    // ykux13 (A-1.4): YouTube ayar grubunun bütün hataları (başlık ve çocuk beyanı ayrı ayrı işaretlenir; satırda ilk mesaj)
    function ytKontrol(eylem) {
      var yo = ytAyarlar(), l = [];
      var bt = yo.title && /[<>]/.test(yo.title) ? hataMetni('yt_title')
        : yo.title && uzunluk(yo.title) > YT_BASLIK_MAX ? L('Başlık en çok ' + YT_BASLIK_MAX + ' karakter olabilir.', 'The title can be at most ' + YT_BASLIK_MAX + ' characters.')
        : eylem === 'onaya' && !yo.title ? L('Video başlığını yaz.', 'Enter the video title.') : '';
      if (bt) l.push({ el: ytBaslik, t: bt, ad: L('Video başlığı', 'Video title') });
      if (eylem === 'onaya' && yo.made_for_kids === null) l.push({ el: ytEvet.k, t: L('Videonun çocuklara özel olup olmadığını seç.', 'Choose whether the video is made for kids.'), ad: L('Çocuklara özel mi?', 'Made for kids?') });
      return l;
    }
    function ytTazele() { grupTazele(ytKontrol(kontrolEylem), [ytBaslik, ytSec, ytEvet.k], ytHata); }
    ytBaslik.addEventListener('input', function () { ytTazele(); ytSayacYaz(); });
    ytPanel.addEventListener('change', ytTazele);
    ytSayacYaz();

    // Medya: Stüdyo kayıtları, İçerik geçmişi ya da cihazdan dosya (studyo-medya-sec.js). Seçilen öğe bağlantı alanına
    // (karusel/çoklu görselde satır listesine) yazılır; bağlantı yapıştırmak da her zaman çalışır.
    var MS = window.Studyo && window.Studyo.medyaSec;
    var medyaOniz = h('div', { class: 'kq-medya-oniz', 'aria-live': 'polite', hidden: true });
    var medyaSecBtn = h('button', { type: 'button', class: 'btn btn-cizgi', id: 'kq-medya-sec', 'aria-describedby': 'kq-medya-k kq-medya-h', text: L('Stüdyodan ya da geçmişten seç', 'Pick from Studio or history') });
    var medyaYukleBtn = h('button', { type: 'button', class: 'btn btn-cizgi', 'aria-describedby': 'kq-medya-k kq-medya-h', text: L('Dosya yükle', 'Upload a file') });
    /* ykux14 (A-2.1 kısıtlı): tek medyada seçili öğe kendi satırında "Değiştir" (seçiciyi açar) ve "Kaldır" (bağlantıyı boşaltır) ile
       durur; o sırada ekleme düğmeleri gizli. Yükleme açıkken ve kanal Instagram değilken ham bağlantı alanı kapalı "Bağlantı yapıştır"
       içine girer (düzenlemedeki çift gösterim kalkar), medya bölgesinin etiketi ("Video (gerekli)") görünür kalır. Instagram'da (App
       Review akışı) ve yükleme kapalıyken bağlantı alanı açık. Karusel / çoklu görsel listesi aynen. Düğmeler kalıcı (seçici kapanınca
       odak Değiştir'e döner) */
    var medyaDugmeler = h('div', { class: 'kq-medya-dugmeler', role: 'group', 'aria-label': L('Medya ekle', 'Add media') }, [medyaSecBtn, medyaYukleBtn]);
    // ykux14 (inceleme 1, 3, 7): kapalı kipte grup adı görünen etiketten ("Video (gerekli)"); biçim kuralları ve boş medya hatası
    // düğmelerin altında, kutunun dışında (iki düğmenin aria-describedby'ı)
    var medyaEtiket = h('p', { class: 'etiket kq-medya-etiket', id: 'kq-medya-e', hidden: true });
    var medyaKural = h('p', { class: 'ipucu kq-medya-kural', id: 'kq-medya-k', hidden: true });
    var medyaHata = h('p', { class: 'alan-hata', id: 'kq-medya-h', role: 'alert' });
    var medyaDegistir = h('button', { type: 'button', class: 'btn btn-metin', 'aria-describedby': 'kq-medya-ad', text: L('Değiştir', 'Change') });
    var medyaKaldir = h('button', { type: 'button', class: 'btn btn-metin', 'aria-describedby': 'kq-medya-ad', text: L('Kaldır', 'Remove') });
    var medyaAlan = h('div', { class: 'kq-medya-alan', hidden: !MS }, [medyaEtiket, medyaDugmeler, medyaOniz, medyaKural, medyaHata]);
    function medyaCoklu() { return (platform === 'instagram' && bicim === 'carousel') || (platform === 'linkedin' && liSecim === 'multi_image'); }
    function bagKapali() { return !!MS && medyaYukle && platform !== 'instagram'; }
    // Bağlantı alanının dört öğesi kapalı kipte details'in içine, açık kipte alanın kendisine taşınır (kimlikler ve bağlar aynı)
    function bagYerlestir() {
      var parcalar = [gorselEtiket, gorsel, gorselIpucu, gorselHata], kapali = bagKapali();
      if (kapali && bagDetay.parentNode !== gorselAlan) { gorselAlan.appendChild(bagDetay); parcalar.forEach(function (e) { bagIc.appendChild(e); }); }
      else if (!kapali && bagDetay.parentNode === gorselAlan) { parcalar.forEach(function (e) { gorselAlan.appendChild(e); }); gorselAlan.removeChild(bagDetay); }
      // satırda gösterilemeyen (https olmayan) değer ya da bağlantının kendi hatası görünür kalsın; boş medya hatası kutunun
      // dışında (medyaHata) yazdığı için kutuyu açmaz
      var u = gorsel.value.trim();
      if (kapali && ((u && !/^https:\/\//.test(u)) || (gorsel.getAttribute('aria-invalid') === 'true' && (u || gorselHata.textContent)))) bagDetay.open = true;
      if (!kapali) medyaHata.textContent = '';
      var li = platform === 'linkedin';
      medyaEtiket.hidden = !kapali || gorselAlan.hidden;
      if (kapali) { medyaDugmeler.setAttribute('aria-labelledby', 'kq-medya-e'); medyaDugmeler.removeAttribute('aria-label'); }
      else { medyaDugmeler.setAttribute('aria-label', L('Medya ekle', 'Add media')); medyaDugmeler.removeAttribute('aria-labelledby'); }
      medyaEtiket.textContent = li && liSecim === 'document' ? L('PDF belge (gerekli)', 'PDF document (required)')
        : li && liSecim !== 'video' ? L('Görsel (gerekli)', 'Image (required)') : L('Video (gerekli)', 'Video (required)');
      ipucuDagit();
    }
    function medyaOnizYaz() {
      if (!medyaOniz) return;
      bosalt(medyaOniz);
      var li = platform === 'linkedin', coklu = medyaCoklu();
      var liste = coklu ? ogeListe() : li && liSecim === 'yok' ? [] : [gorsel.value.trim()].filter(Boolean);
      liste = liste.filter(function (u) { return /^https:\/\//.test(u); }).slice(0, KARUSEL_MAX);
      var tek = !coklu && liste.length === 1;
      medyaOniz.hidden = !liste.length;
      medyaYukleBtn.hidden = !medyaYukle;
      medyaDugmeler.hidden = tek;
      bagYerlestir();
      if (!liste.length) return;
      var ul = h('ul', { class: 'kq-medya-liste', 'aria-label': L('Seçili medya', 'Selected media') });
      liste.forEach(function (u, i) {
        var t = pdfMi(u) ? 'pdf' : turTahmin(u), yol = urlYol(u), ad = yol.split('/').pop() || u, host = '';
        try { ad = decodeURIComponent(ad); } catch (e) { /* ham ad kalır */ }
        try { host = new URL(u).hostname; } catch (e) { host = ''; }
        // CSP img-src yalnız images.pexels.com'a izin verir; öteki görseller ad + tür olarak listelenir
        var kucuk = t === 'image' && host === 'images.pexels.com' ? h('img', { class: 'kq-medya-kucuk', src: u, alt: '', loading: 'lazy', decoding: 'async', width: '48', height: '48' }) : h('span', { class: 'kq-medya-simge kq-medya-simge-' + t, 'aria-hidden': 'true' });
        var adEl = h('span', { class: 'kq-medya-ad', id: tek ? 'kq-medya-ad' : null, 'data-ck-kes': '', text: (liste.length > 1 ? (i + 1) + '. ' : '') + ad });
        var turEl = h('span', { class: 'kq-medya-tur', text: t === 'pdf' ? L('PDF belge', 'PDF document') : t === 'video' ? L('Video', 'Video') : L('Görsel', 'Image') });
        ul.appendChild(tek
          ? h('li', { class: 'kq-medya-oge kq-medya-oge--tek' }, [kucuk, h('span', { class: 'kq-medya-bilgi' }, [adEl, turEl]), h('span', { class: 'kq-medya-eylem' }, [medyaDegistir, medyaKaldir])])
          : h('li', { class: 'kq-medya-oge' }, [kucuk, adEl, turEl]));
      });
      medyaOniz.appendChild(ul);
    }
    // Kaldır: bağlantı boşalır (taslakta da kayıtlı medya kalkar), ekleme düğmeleri döner, odak "Stüdyodan ya da geçmişten seç"te
    medyaKaldir.addEventListener('click', function () {
      gorsel.value = ''; gorsel.removeAttribute('aria-invalid'); gorselHata.textContent = ''; medyaHata.textContent = '';
      sonTahmin = '';
      // ykux14 (inceleme 4): kalkan videonun süre ölçümü ve süre hatası da gider (elle silmedeki kuralla aynı metin denetimi)
      ttSure = { url: '', sn: 0, durum: '' };
      if (/saniye; bu TikTok|seconds; this TikTok/.test(ttHata.textContent)) ttHata.textContent = '';
      dokunuldu = true;
      medyaOnizYaz();
      ozetTazele();
      odakDugme(medyaSecBtn);
      duyur(L('Medya kaldırıldı.', 'Media removed.'));
    });
    function mp4Mi(a) { return a.mime ? a.mime === 'video/mp4' : /\.mp4$/i.test(urlYol(a.url)); }
    function igVideoMu(a) { return a.mime ? /^video\/(mp4|quicktime)$/.test(a.mime) : /\.(mp4|mov|m4v)$/i.test(urlYol(a.url)); }
    // Seçicideki her öğe için: '' = seçilebilir, metin = neden seçilemez (öğenin altında yazar)
    function medyaIzin(a) {
      var coklu = medyaCoklu(), li = platform === 'linkedin', ig = platform === 'instagram';
      if (!coklu && a.adet > 1) {
        return li ? L('Bu kayıtta ' + a.adet + ' görsel var; önce Medya türü\'nde Çoklu görsel\'i seç.', 'This record has ' + a.adet + ' images; choose Multiple images under Media type first.')
          : ig ? L('Bu kayıtta ' + a.adet + ' görsel var; önce Biçim\'de Karusel\'i seç.', 'This record has ' + a.adet + ' images; choose Carousel under Format first.')
          : L('Bu kanal tek video alır.', 'This channel takes a single video.');
      }
      if (a.tur === 'pdf') {
        if (!li) return L('PDF yalnız LinkedIn\'de PDF belge olarak paylaşılır.', 'A PDF can only be shared on LinkedIn as a PDF document.');
        if (coklu) return L('Çoklu görsele PDF eklenmez; Medya türü\'nde PDF belge\'yi seç.', 'A PDF can\'t go into multiple images; choose PDF document under Media type.');
        return '';
      }
      if (a.tur === 'video') {
        if (li) {
          if (coklu) return L('Çoklu görsel yalnız görsel alır.', 'Multiple images take images only.');
          return mp4Mi(a) ? '' : L('LinkedIn yalnız MP4 video kabul eder.', 'LinkedIn only accepts MP4 video.');
        }
        if (ig) {
          return igVideoMu(a) ? '' : L('Instagram yalnız MP4 ya da MOV video kabul eder.', 'Instagram only accepts MP4 or MOV video.');
        }
        return '';
      }
      // Görsel
      if (platform === 'tiktok' || platform === 'youtube') return L(KANAL_DA[platform] + ' yalnız video yayınlanır.', 'Only video is published on ' + KANAL[platform] + '.');
      if (li && a.url && !LI_GORSEL.test(urlYol(a.url))) return coklu ? L('Çoklu görsel için JPG, PNG ya da GIF gerekli.', 'Multiple images need JPG, PNG or GIF.') : L('LinkedIn görseli JPG, PNG ya da GIF olur.', 'A LinkedIn image must be JPG, PNG or GIF.');
      return '';
    }
    function medyaGecmis() {
      return api('GET', '/app/drafts').then(function (r) {
        var d = r && r.data && r.data.ok && Array.isArray(r.data.drafts) ? r.data.drafts : null;
        if (!d) throw new Error('gecmis');
        var gor = {}, cik = [];
        d.forEach(function (x) {
          var m = x && x.meta && x.meta.media;
          [['videos', 'video'], ['photos', 'image']].forEach(function (k) {
            (m && Array.isArray(m[k[0]]) ? m[k[0]] : []).forEach(function (o) {
              var u = o && typeof o.src === 'string' ? o.src : '';
              if (!/^https:\/\//.test(u) || u.length > MAX_MEDIA || gor[u]) return;
              gor[u] = 1;
              cik.push({ url: u, type: k[1], ad: String(x.topic || '').trim() || ilkSatir(x.body) });
            });
          });
        });
        return cik.slice(0, 60);
      });
    }
    function medyaSecildi(s) {
      if (!Array.isArray(s) || !s.length) return;
      dokunuldu = true; // ykux14: seçim formu kirletir (alan olayı çıkmaz)
      if (medyaCoklu()) {
        ogeler.value = s.map(function (x) { return x.url; }).join('\n');
        ogeler.removeAttribute('aria-invalid'); ogelerHata.textContent = '';
        ogeSayacYaz(); medyaOnizYaz(); ozetTazele();
        duyur(L(s.length + ' öğe eklendi.', s.length + ' items added.'));
        return;
      }
      var x = s[0];
      gorsel.value = x.url; gorsel.removeAttribute('aria-invalid'); gorselHata.textContent = ''; medyaHata.textContent = '';
      sonTahmin = uzantiTur(x.url);
      if (platform === 'linkedin') {
        var f = x.type === 'pdf' ? 'document' : x.type === 'video' ? 'video' : 'image';
        if (f === 'document' && x.ad && !liBaslik.value.trim()) liBaslik.value = String(x.ad).replace(/[<>]/g, '').replace(/\.pdf$/i, '').trim().slice(0, LI_BASLIK_MAX);
        liSec(f);
      } else if (platform === 'instagram') {
        turSec(x.type === 'video' ? 'video' : 'image');
      } else {
        turSec('video');
        ttSureOlc();
      }
      medyaOnizYaz(); ozetTazele();
      duyur(L('Medya eklendi.', 'Media added.'));
      // ykux14: seçiciyi açan düğme satıra yer verdiyse (gizlendi) kit odağı ana içeriğe bırakır; odak satırdaki Değiştir'e geçer
      setTimeout(function () {
        var a = document.activeElement;
        if (form.isConnected && medyaDegistir.isConnected && medyaDugmeler.hidden && (!a || !form.contains(a) || a.hidden)) odakDugme(medyaDegistir);
      }, 60);
    }
    function medyaAc(sekme, btn) {
      if (!MS) return;
      MS.ac({
        sekme: sekme,
        coklu: medyaCoklu(), min: KARUSEL_MIN, max: KARUSEL_MAX,
        jpeg: platform === 'instagram',
        yukleAcik: medyaYukle,
        yukle: medyaGonder,
        hataMetni: function (res) { return hataMetni(hataKodu(res), res && res.status); },
        yukleKapandi: function () { medyaYukle = false; medyaYukleBtn.hidden = true; bagYerlestir(); },
        gecmis: medyaGecmis,
        izin: medyaIzin,
        // K6: kapı kapalı/bilinmiyorsa (false/null, 404/503) bu üçü verilmez ve seçici eski üç sekmeyle açılır
        kutuphane: !ORNEK && kutDurum() === true,
        varlikListe: kutListe,
        varlikResim: kutResim,
        yayinVarlik: kutYayin,
        kutHata: kutHata,
        tetik: btn,
        sec: medyaSecildi
      });
    }
    medyaSecBtn.addEventListener('click', function () { medyaAc('studyo', medyaSecBtn); });
    medyaDegistir.addEventListener('click', function () { medyaAc('studyo', medyaDegistir); });
    medyaYukleBtn.addEventListener('click', function () { medyaAc('yukle', medyaYukleBtn); });
    medyaOnizYaz(); // taslaktan/stüdyodan gelen medya ilk açılışta görünsün

    // Gün ve saat
    var z = zamanAlanlari('kq-form', job ? msAl(job.run_at) : (/^\d{4}-\d{2}-\d{2}$/.test(gunOn) ? yerelMs(gunOn, '10:00') : NaN),
      { degisti: function () { dokunuldu = true; ozetTazele(); } }); // ykux14: hızlı çip alanları doldurur (alan olayı çıkmaz)
    if (!job && /^\d{4}-\d{2}-\d{2}$/.test(gunOn)) { z.gun.value = gunOn; z.saat.value = ''; z.cihazYaz(); }
    var zamanGrup = h('fieldset', { class: 'secim-grup kq-zaman-grup' }, [
      h('legend', { text: L('Ne zaman yayınlansın?', 'When should it be published?') }),
      h('p', { class: 'ipucu', text: L('Onaya göndermek için gün ve saat gerekli; taslakta boş kalabilir.', 'A day and time are needed to send for approval; a draft can leave them empty.') }),
      z.kap
    ]);

    /* ykux13 (A-1.2): ≤860'ta birincil sıra (.kq-dugmeler-ana) alt sekme çubuğunun üstüne yapışır: birincil + Taslak, altında tek satır
       dipnot. Vazgeç yapışkan sıranın dışında, formun sonunda (üstteki "←" bağlantısıyla aynı yere gider); geniş ekranda tek sıra */
    var dugmeler = h('div', { class: 'kq-dugmeler' });
    var dugmeAna = h('div', { class: 'kq-dugmeler-ana' });
    // ykux8 (A-3.2): planlı işi kaydetmek onayı kaldırır; düğme bunu söyler (planlıda dipnot yok: bilgi notu aynı şeyi söylüyor)
    var planliDuzenle = duzenle && job.state === 'planlandi';
    var dipnot = planliDuzenle ? null : h('p', { class: 'ipucu kq-dipnot', id: 'kq-dipnot', text: L('Onaylamadan hiçbir şey yayınlanmaz.', 'Nothing is published until you approve it.') });
    var anaBtn = h('button', { type: 'submit', class: 'btn btn-ana', 'data-eylem': duzenle ? 'kaydet' : 'onaya', 'aria-describedby': planliDuzenle ? 'kq-duzenle-not' : 'kq-dipnot',
      text: duzenle ? (planliDuzenle ? L('Kaydet ve onaya gönder', 'Save and send for approval') : L('Kaydet', 'Save')) : L('Onaya gönder', 'Send for approval') });
    dugmeAna.appendChild(anaBtn);
    var taslakBtn = null;
    if (!duzenle) {
      taslakBtn = h('button', { type: 'submit', class: 'btn btn-cizgi', 'data-eylem': 'taslak', text: L('Taslak olarak kaydet', 'Save as draft') });
      dugmeAna.appendChild(taslakBtn);
    }
    add(dugmeAna, dipnot);
    var vazgec = h('a', { class: 'btn btn-metin', href: lnk(duzenle ? 'is=' + job.id : 'liste'), text: L('Vazgeç', 'Cancel') });
    add(dugmeler, [dugmeAna, vazgec]);
    /* ykux13 (inceleme): < 360 px'te iki düğme alt alta yapışınca sabit şerit ekranın üçte birini kaplıyordu; orada Taslak yapışkan
       sıranın dışına, Vazgeç'in yanına iner (yapışkan kalan: birincil + dipnot). DOM sırası = görsel sıra = Tab sırası (O8); odak korunur */
    var darMq = taslakBtn && window.matchMedia ? window.matchMedia('(width < 360px)') : null;
    function taslakYerlestir() {
      if (!form.isConnected) { if (darMq.removeEventListener) darMq.removeEventListener('change', taslakYerlestir); return; }
      var odak = document.activeElement === taslakBtn;
      if (darMq.matches) { if (taslakBtn.parentNode !== dugmeler) dugmeler.insertBefore(taslakBtn, vazgec); }
      else if (taslakBtn.parentNode !== dugmeAna) dugmeAna.insertBefore(taslakBtn, dipnot);
      if (odak && document.activeElement !== taslakBtn) taslakBtn.focus();
    }

    /* ykux13 (A-1.4): boş ya da hatalı gönderimde 2+ alan işaretlenirse formun başında bağlantılı özet (kit ck-uyari--hata) */
    var ozet = h('div', { class: 'kq-hata-ozet-kap' });

    /* ykux13 (A-1.5): ≥1024'te solda metin, sağda tek sütun ve sabit sıra: Biçim / Medya türü → Medya → Kanal ayarları → Zaman.
       Dar ekranda aynı DOM sırası: Kanal → Metin → (sağ sütun) */
    var sag = h('div', { class: 'kq-form-sag' }, [
      bicimGrup,
      turGrup,
      liGrup,
      medyaAlan,
      gorselAlan,
      ogelerAlan,
      liBaslikAlan,
      ttPanel,
      ytPanel,
      zamanGrup
    ]);
    add(form, [
      ozet,
      kanalBlok,
      h('div', { class: 'alan-k kq-metin-alan' }, [metinEtiket, metin, sayac, metinNot, metinHata]),
      sag,
      formHata,
      dugmeler
    ]);
    kok.appendChild(form);
    kanalYaz();
    if (darMq) { taslakYerlestir(); if (darMq.addEventListener) darMq.addEventListener('change', taslakYerlestir); }

    /* ykux14 (A-1.7): kirli form koruması. Kullanıcı bir alana dokunduysa (alan olayı, medya seçimi, Kaldır, hızlı çip) ve değerler açılıştakinden
       farklıysa form kirlidir. Sayfa içi bağlantılar (Vazgeç, "←" bağlantısı, köke düşen öteki bağlantılar) onay penceresi açar
       (cikisKoru, Başlat bölümü), sayfadan çıkışta tarayıcının beforeunload onayı. Başarılı kayıt ya da gönderimden sonra koruma kalkar.
       TikTok hesabı okununca seçenekler değişir: kullanıcı dokunmadıysa açılış imzası yenilenir (kendiliğinden değişim kirletmez) */
    function imza() {
      return Array.prototype.map.call(form.querySelectorAll('input,textarea,select'), function (e) {
        var t = e.getAttribute('type');
        return t === 'checkbox' || t === 'radio' ? (e.checked ? '1' : '0') : String(e.value);
      }).join('\u0001');
    }
    var ilkImza = imza(), kayitBitti = false;
    form.addEventListener('input', function () { dokunuldu = true; });
    form.addEventListener('change', function () { dokunuldu = true; });
    formKoru = {
      form: form,
      kirliMi: function () { return form.isConnected && !kayitBitti && dokunuldu && imza() !== ilkImza; },
      metin: duzenle ? L('Çıkarsan bu formdaki değişiklikler kaybolur. Saklamak için düzenlemeye dön ve kaydet.', 'If you leave, the changes in this form are lost. To keep them, go back and save.')
        : L('Çıkarsan bu formdaki değişiklikler kaybolur. Saklamak için düzenlemeye dön ve taslak olarak kaydet.', 'If you leave, the changes in this form are lost. To keep them, go back and save as a draft.')
    };
    koruDinle();

    // ykux13 (A-1.4): 2+ hatalı alanda özet; her satır alanın adı, bağlantı alana odak verir (adres değişmez). Alan düzeldikçe satırı
    // kalkar; tek satır kalınca da özet durur, hiç kalmayınca kalkar
    function ozetBaslik(n) { return L('Düzeltmen gereken ' + n + ' alan var', 'Fix ' + n + (n === 1 ? ' field' : ' fields')); }
    function ozetYaz(liste) {
      bosalt(ozet);
      if (liste.length < 2) return;
      var ul = h('ul', { class: 'kq-hata-ozet-liste' });
      liste.forEach(function (x) {
        // satır, ilgili alanların (gün + saat gibi) hepsi düzelene kadar kalır; bağlantı ilk hatalı alana gider
        ul.appendChild(h('li', { 'data-kq-alan': (x.ilgili || [x.el]).map(function (e) { return e.getAttribute('id'); }).join(' ') }, h('a', { href: '#' + (x.odak || x.el).getAttribute('id'), text: x.ad,
          onclick: function (e) { e.preventDefault(); var o = x.odak || x.el; acikYap(o); o.focus(); } })));
      });
      ozet.appendChild(uyariKutu('hata', null, { baslik: ozetBaslik(liste.length), a: { class: 'kq-hata-ozet', role: 'alert' }, ek: [ul] }));
    }
    // ykux13 (inceleme): toplu gönderimde (2+ hata) alan altı metinler sessiz yazılır (role=alert geçici kalkar): duyuruyu özet yapar,
    // odaklanan alan kendi hatasını aria-describedby ile okur. Metni boşalan alanın rolü hemen, kalanların bir sonraki gönderimde döner
    function sessizAc(hepsi) {
      Array.prototype.forEach.call(form.querySelectorAll('[data-kq-sessiz]'), function (y) {
        if (hepsi || !y.textContent) { y.setAttribute('role', 'alert'); y.removeAttribute('data-kq-sessiz'); }
      });
    }
    function ozetTazele() {
      sessizAc(false);
      var kutu = ozet.querySelector('.kq-hata-ozet');
      if (!kutu) return;
      var kalan = 0;
      Array.prototype.forEach.call(kutu.querySelectorAll('li[data-kq-alan]'), function (x) {
        var hala = x.getAttribute('data-kq-alan').split(' ').some(function (id) {
          var el = document.getElementById(id);
          return el && el.getAttribute('aria-invalid') === 'true';
        });
        if (hala) kalan++;
        else x.parentNode.removeChild(x);
      });
      if (!kalan) bosalt(ozet);
      else kutu.querySelector('.ck-uyari__baslik').textContent = ozetBaslik(kalan);
    }
    form.addEventListener('input', ozetTazele);
    form.addEventListener('change', ozetTazele);

    var sonEylem = null;
    [anaBtn, taslakBtn].forEach(function (bt) { if (bt) bt.addEventListener('click', function () { sonEylem = bt.getAttribute('data-eylem'); }); });
    var mesgul = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (mesgul) return;
      sessizAc(true);
      // ykux2: yeni iş 403 plan_required aldıysa düğmeler pasif (aynı istek yine 403); mesaj ve "Planları gör" yerinde kalır
      if (!duzenle && planKilitli()) { sonEylem = null; odakla(formHata); return; }
      var eylem = sonEylem || anaBtn.getAttribute('data-eylem');
      sonEylem = null;
      bosalt(formHata);
      // ykux13 (A-1.4): toplu doğrulama. Her alan kendi ilk hatasıyla işaretlenir (aria-invalid + alan altı metin); ayar gruplarında
      // (TikTok, YouTube) gruptaki bütün hatalı alanlar işaretlenir, ortak satır ilk mesajı gösterir. Bu sırada odak verilmez; sonra
      // odak DOM sırasındaki ilk hatalı alana gider ve 2+ hatada formun başında bağlantılı özet çıkar
      kontrolEylem = eylem;
      var hatalar = [], yazilan = [];
      // odak (ykux14 inceleme 3): alan kapalı kutudayken odak ve özet bağlantısı ana yola (seçme düğmesi) gider; işaret alanda kalır
      function isaretle(el, yer, t, ad, ilgili, odak) {
        el.setAttribute('aria-invalid', 'true');
        if (yer && yazilan.indexOf(yer) < 0) { if (t) yer.textContent = t; yazilan.push(yer); }
        if (!hatalar.some(function (x) { return x.el === el; })) hatalar.push({ el: el, ad: ad, ilgili: ilgili, odak: odak });
        return false;
      }
      function etiketAd(et) { return et.textContent.replace(/\s*\([^)]*\)\s*$/, ''); }
      var tx = metin.value, n = uzunluk(tx), lim = LIMITS[platform];
      var ig = platform === 'instagram', hikaye = ig && bicim === 'story', karusel = ig && bicim === 'carousel';
      var li = platform === 'linkedin', liCok = li && liSecim === 'multi_image', liYok = li && liSecim === 'yok';
      // Metin: Hikâye'de metin paylaşılmaz; boş bırakılabilir
      (function () {
        var ad = L('Gönderi metni', 'Post text');
        if (!tx.trim() && !hikaye) return isaretle(metin, metinHata, L('Gönderi metnini yaz.', 'Write the post text.'), ad);
        if (n > lim) return isaretle(metin, metinHata, L('Metin ' + n + ' karakter; ' + KANAL[platform] + ' için en çok ' + lim + ' karakter olabilir.', 'The text is ' + n + ' characters; ' + KANAL[platform] + ' allows at most ' + lim + '.'), ad);
        var ytAk = platform === 'youtube' ? ytAciklamaKod(tx) : null;
        if (ytAk) return isaretle(metin, metinHata, ytAk === 'too_long' ? L('Açıklama ' + bayt(tx) + ' bayt; YouTube en çok ' + lim + ' bayt kabul eder.', 'The description is ' + bayt(tx) + ' bytes; YouTube allows at most ' + lim + '.') : HATA.yt_description, ad);
      })();
      // Medya: bağlantı ya da satır listesi seçili biçime uymalı
      var url = karusel || liCok || liYok ? '' : gorsel.value.trim(), ogeList = null;
      (function () {
        function ogeHata(t) { return isaretle(ogeler, ogelerHata, t, etiketAd(ogelerEtiket)); }
        function gHata(t) { return isaretle(gorsel, gorselHata, t, etiketAd(gorselEtiket)); }
        if (karusel || liCok) {
          ogeList = ogeListe();
          var bozuk = -1;
          ogeList.forEach(function (u, i) {
            var ok = false;
            try { ok = new URL(u).protocol === 'https:' && u.length <= MAX_MEDIA; } catch (er) { ok = false; }
            // LinkedIn çoklu görsel yalnız JPG/PNG/GIF (publish.js cleanLiOpts ile aynı kural)
            if (ok && liCok && !LI_GORSEL.test(urlYol(u))) ok = false;
            if (!ok && bozuk < 0) bozuk = i;
          });
          if (bozuk >= 0) {
            return ogeHata(liCok ? L((bozuk + 1) + '. bağlantı geçersiz; her satıra https:// ile başlayan bir JPG, PNG ya da GIF bağlantısı yaz.', 'Link ' + (bozuk + 1) + ' is invalid; put one JPG, PNG or GIF link that starts with https:// on each line.')
              : L((bozuk + 1) + '. bağlantı geçersiz; her satıra https:// ile başlayan bir bağlantı yaz.', 'Link ' + (bozuk + 1) + ' is invalid; put one link that starts with https:// on each line.'));
          }
          if (ogeList.length < KARUSEL_MIN || ogeList.length > KARUSEL_MAX) {
            return ogeHata(liCok ? L('Çoklu görsel için 2 ile 10 arası görsel gerekli; şu an ' + ogeList.length + ' tane var.', 'Multiple images need 2 to 10 images; there are ' + ogeList.length + ' now.')
              : L('Karusel için 2 ile 10 arası bağlantı gerekli; şu an ' + ogeList.length + ' tane var.', 'A carousel needs 2 to 10 links; there are ' + ogeList.length + ' now.'));
          }
          url = ogeList[0];
        } else if (url) {
          var gecerli = false;
          try { gecerli = new URL(url).protocol === 'https:' && url.length <= MAX_MEDIA; } catch (er) { gecerli = false; }
          if (!gecerli) return gHata(L('https:// ile başlayan geçerli bir bağlantı gir.', 'Enter a valid link that starts with https://.'));
        } else if (((platform === 'instagram' || platform === 'tiktok' || platform === 'youtube') && eylem === 'onaya') || (li && !liYok)) {
          // LinkedIn'de Yok dışındaki biçim taslakta da medya ister (worker biçimi medyasız kabul etmez).
          // ykux14 (inceleme 3): bağlantı kapalı kutudaysa ana yol seçmek: hata düğmelerin altında, odak "Stüdyodan ya da geçmişten seç"te,
          // kutu açılmaz (özet satırı medyanın adıyla)
          if (bagKapali() && !bagDetay.open) {
            return isaretle(gorsel, medyaHata, li && liSecim === 'document' ? L('PDF belge seç ya da bağlantı yapıştır. Medyasız paylaşmak için Medya türü\'nde Yok\'u seç.', 'Pick a PDF document or paste a link. To post without media, choose None under Media type.')
              : li && liSecim !== 'video' ? L('Görsel seç ya da bağlantı yapıştır. Medyasız paylaşmak için Medya türü\'nde Yok\'u seç.', 'Pick an image or paste a link. To post without media, choose None under Media type.')
              : li ? L('Video seç ya da bağlantı yapıştır. Medyasız paylaşmak için Medya türü\'nde Yok\'u seç.', 'Pick a video or paste a link. To post without media, choose None under Media type.')
              : L('Video seç ya da bağlantı yapıştır.', 'Pick a video or paste a link.'), etiketAd(medyaEtiket), null, medyaSecBtn);
          }
          return gHata(li ? L('Bu medya türü için bağlantı gerekli; bağlantı gir, dosya seç ya da Medya türü\'nde Yok\'u seç.', 'This media type needs a link; enter a link, pick a file or choose None under Media type.')
            : platform === 'tiktok' ? L('TikTok için video bağlantısı gerekli.', 'TikTok needs a video link.') : platform === 'youtube' ? L('YouTube için video bağlantısı gerekli.', 'YouTube needs a video link.') : L('Instagram için görsel ya da video bağlantısı gerekli.', 'Instagram needs an image or video link.'));
        }
        if (platform === 'tiktok' && url && uzantiTur(url) === 'image') return gHata(L('Bu bağlantı bir görsel. TikTok\'ta yalnız video yayınlanır; video bağlantısı (.mp4/.mov) gir.', 'This link is an image. Only video is published on TikTok; enter a video link (.mp4/.mov).'));
        if (platform === 'youtube' && url && uzantiTur(url) === 'image') return gHata(L('Bu bağlantı bir görsel. YouTube\'da yalnız video yayınlanır; video bağlantısı (.mp4/.mov) gir.', 'This link is an image. Only video is published on YouTube; enter a video link (.mp4/.mov).'));
        if (ig && bicim === 'post' && uzantiTur(url) === 'video') return gHata(L('Bu bağlantı bir video. Gönderi görselle yayınlanır; görsel bağlantısı gir ya da Reels\'i seç.', 'This link is a video. A post uses an image; enter an image link or choose Reels.'));
        if (ig && bicim === 'reels' && uzantiTur(url) === 'image') return gHata(L('Bu bağlantı bir görsel. Reels videoyla yayınlanır; video bağlantısı gir ya da Gönderi\'yi seç.', 'This link is an image. Reels uses a video; enter a video link or choose Post.'));
        // LinkedIn: bağlantı seçili biçime uymalı (video yalnız MP4, belge yalnız PDF, görsel ne video ne PDF)
        if (li && url && !liCok) {
          var liUyum = liSecim === 'video' ? (/\.mp4$/i.test(urlYol(url)) ? '' : L('LinkedIn videosu yalnız MP4 olur; .mp4 ile biten bir bağlantı gir.', 'A LinkedIn video must be MP4; enter a link that ends in .mp4.'))
            : liSecim === 'document' ? (pdfMi(url) ? '' : L('PDF belge için .pdf ile biten bir bağlantı gir.', 'A PDF document needs a link that ends in .pdf.'))
            : pdfMi(url) || turTahmin(url) === 'video' ? L('Bu bağlantı görsel değil. Görsel bağlantısı (JPG, PNG, GIF) gir ya da Medya türü\'nde Video ya da PDF belge\'yi seç.', 'This link is not an image. Enter an image link (JPG, PNG, GIF) or choose Video or PDF document under Media type.')
            : LI_GORSEL.test(urlYol(url)) ? '' : L('LinkedIn görseli JPG, PNG ya da GIF olur; .jpg, .png ya da .gif ile biten bir bağlantı gir.', 'A LinkedIn image must be JPG, PNG or GIF; enter a link that ends in .jpg, .png or .gif.');
          if (liUyum) return gHata(liUyum);
        }
      })();
      // LinkedIn belge/video başlığı
      var liBaslikDeger = li ? liBaslik.value.trim() : '';
      if (li && (liSecim === 'document' || liSecim === 'video')) (function () {
        var liBaslikHataYaz = function (t) { return isaretle(liBaslik, liBaslikHata, t, etiketAd(liBaslikEtiket)); };
        if (liSecim === 'document' && !liBaslikDeger) return liBaslikHataYaz(L('Belge başlığını yaz.', 'Enter the document title.'));
        if (/[<>]/.test(liBaslikDeger)) return liBaslikHataYaz(hataMetni('li_title'));
        if (uzunluk(liBaslikDeger) > LI_BASLIK_MAX) return liBaslikHataYaz(L('Başlık en çok ' + LI_BASLIK_MAX + ' karakter olabilir.', 'The title can be at most ' + LI_BASLIK_MAX + ' characters.'));
      })();
      // TikTok paylaşım ayarları (süre aşımı bağlantı alanını işaretler; metin TikTok hata satırında)
      if (platform === 'tiktok') {
        if (eylem === 'onaya' && ttMax > 0 && ttAyarlar().duration_sec > ttMax) { ttSureYaz(); isaretle(gorsel, ttHata, '', etiketAd(gorselEtiket)); }
        ttKontrol(eylem).forEach(function (x) { isaretle(x.el, ttHata, x.t, x.ad); });
      }
      // YouTube ayarları
      if (platform === 'youtube') ytKontrol(eylem).forEach(function (x) { isaretle(x.el, ytHata, x.t, x.ad); });
      // Gün ve saat (zamanDogrula odak vermez; ilk yanlış alan işaretli; özet satırı ikisi de düzelene kadar kalır)
      var ms = zamanDogrula(z.gun, z.saat, z.hata, eylem === 'onaya', true);
      if (ms === false) isaretle(z.gun.getAttribute('aria-invalid') === 'true' ? z.gun : z.saat, z.hata, '', L('Gün ve saat', 'Day and time'), [z.gun, z.saat]);
      if (hatalar.length > 1) {
        yazilan.forEach(function (y) { if (y.getAttribute('role') === 'alert' && y.textContent) { y.removeAttribute('role'); y.setAttribute('data-kq-sessiz', ''); } });
      }
      ozetYaz(hatalar);
      bagYerlestir(); // ykux14: hatalı bağlantı kapalı "Bağlantı yapıştır" içinde kalmaz
      if (hatalar.length) { var ilkHata = hatalar[0].odak || hatalar[0].el; acikYap(ilkHata); ilkHata.focus(); return; }
      // Karuselde tür ilk öğeden (sunucu da items[0]'dan çıkarır)
      var mt = platform === 'tiktok' || platform === 'youtube' ? 'video' : li ? (liSecim === 'video' ? 'video' : 'image') : karusel ? turTahmin(url) : url && ig ? medyaTur : 'image';
      var videoVar = mt === 'video' || !!(karusel && ogeList.some(function (u) { return turTahmin(u) === 'video'; }));
      // Instagram biçimi: Hikâye/Karusel platform_opts ile gider; Gönderi/Reels eski istekle birebir aynı (platform_opts yok).
      // Hikâye/Karusel olan bir iş Gönderi/Reels'e çevrilirse biçim açıkça gönderilir (sunucu null'a çevirir)
      var igOpts = !ig ? null : hikaye ? { format: 'story' } : karusel ? { format: 'carousel', items: ogeList }
        : duzenle && job.platform_opts ? { format: bicim } : null;
      // LinkedIn biçimi: Yok → opts yok (yalnız metin); Görsel her zaman format:'image' (JPG/PNG/GIF yukarıda denetlendi;
      // biçimsiz iş worker'da metin olarak gider, o yüzden görsel seçimi asla biçimsiz gönderilmez)
      var liOpts = !li || liYok ? null
        : liCok ? { format: 'multi_image', items: ogeList }
        : liSecim === 'document' ? { format: 'document', title: liBaslikDeger }
        : liSecim === 'video' ? (liBaslikDeger ? { format: 'video', title: liBaslikDeger } : { format: 'video' })
        : { format: 'image' };
      var runAt = ms == null ? '' : ist(ms).gun + 'T' + ist(ms).saat + ':00+03:00';

      mesgul = true;
      var btn = eylem === 'taslak' ? taslakBtn : anaBtn;
      btn.setAttribute('aria-busy', 'true');
      // Video göndermeden önce worker desteği bilinmiyorsa liste yanıtından öğrenilir: eski worker media_type'ı yok sayıp
      // videoyu görsel diye gönderirdi
      var destekSor = videoVar && ig && videoDestek !== true ? api('GET', '/publish/jobs') : Promise.resolve(null);
      var gonderilen = null; // hesap-1: yeni gönderide sunucuya giden gövde
      var istek = destekSor.then(function (r) {
        if (r) {
          if (!r.data || !r.data.ok) return r;
          destekYaz(r.data);
          if (!videoDestek) return { status: 400, data: { ok: false, error: 'video_unsupported' } };
        }
        var govde = duzenle
          ? { body: tx, media_url: url, media_type: mt, run_at: runAt }
          : { rid: rid, platform: platform, body: tx, media_url: url || null, media_type: mt, run_at: runAt || null };
        if (platform === 'tiktok') govde.platform_opts = ttAyarlar();
        else if (platform === 'youtube') govde.platform_opts = ytAyarlar();
        else if (igOpts) govde.platform_opts = igOpts;
        // Düzenlemede LinkedIn anahtarı hep gider: null eski biçimi temizler (anahtarsız PUT eski seçeneği yeniden denetler)
        else if (li && (duzenle || liOpts)) govde.platform_opts = liOpts;
        gonderilen = govde;
        return duzenle ? api('PUT', '/publish/jobs/' + job.id, govde) : api('POST', '/publish/jobs', govde);
      }).then(function (res) {
        // hesap-1: ilk denemenin yanıtı yolda kaybolduysa aynı rid var olan işi döndürür (dup). Form o arada değiştiyse önce o iş
        // güncellenir; güncellenemezse onaya gitmez. İkinci iş açılmaz.
        var j = !duzenle && res.data && res.data.ok && res.data.dup ? res.data.job : null;
        if (!j || gonderiAyni(j, gonderilen)) return res;
        if (j.platform !== platform) return { status: 409, data: { ok: false, error: 'platform' }, kayitli: j };
        var g = { body: tx, media_url: url, media_type: mt, run_at: runAt };
        if (gonderilen.platform_opts) g.platform_opts = gonderilen.platform_opts;
        else if (li) g.platform_opts = null;
        else if (ig && j.platform_opts) g.platform_opts = { format: bicim };
        return api('PUT', '/publish/jobs/' + j.id, g).then(function (r2) {
          return r2.data && r2.data.ok && r2.data.job ? { status: r2.status, data: { ok: true, dup: true, job: r2.data.job }, guncel: j.state }
            : { status: r2.status, data: r2.data, kayitli: j };
        });
      });
      istek.then(function (res) {
        if (!res.data || !res.data.ok || !res.data.job) return res;
        var j = res.data.job;
        if (duzenle) {
          bekleyenNot = { tur: 'ok', onaya: job.state === 'planlandi', metin: job.state === 'planlandi' ? L('Kaydedildi ve onaya gönderildi. Yayınlanması için yeniden onayla.', 'Saved and sent for approval. Approve it again to publish it.') : L('Kaydedildi.', 'Saved.') };
          return { git: j.id };
        }
        if (eylem !== 'onaya' || j.state !== 'taslak') {
          // Güncelleme önceki onayı düşürür (sunucu onay_bekliyor'a çeker): onayın yeniden gerektiği yazılır
          var onayDustu = res.guncel === 'planlandi' && j.state === 'onay_bekliyor';
          bekleyenNot = { tur: 'ok', onaya: onayDustu, metin: onayDustu ? L('Bu gönderi zaten kaydedilmişti; son değişikliklerinle güncellendi. Yayınlanması için yeniden onayla.', 'This post was already saved; it now has your latest changes. Approve it again to publish it.') : res.guncel ? L('Bu gönderi zaten kaydedilmişti; son değişikliklerinle güncellendi.', 'This post was already saved; it now has your latest changes.') : res.data.dup ? L('Bu gönderi zaten kaydedilmişti.', 'This post was already saved.') : L('Taslak kaydedildi. Hazır olduğunda onaya gönder.', 'Draft saved. Send it for approval when it is ready.') };
          return { git: j.id };
        }
        return api('POST', '/publish/jobs/' + j.id + '/submit', {}).then(function (r2) {
          bekleyenNot = r2.data && r2.data.ok
            ? { tur: 'ok', onaya: true, metin: L('Onaya gönderildi. Şimdi onaylarsan seçtiğin saatte yayınlanır.', 'Sent for approval. Approve it now and it is published at the time you picked.') }
            : { tur: 'hata', metin: L('Taslak kaydedildi ama onaya gönderilemedi: ', 'The draft was saved but could not be sent for approval: ') + hataMetni(hataKodu(r2), r2 && r2.status) };
          return { git: j.id };
        });
      }).then(function (son) {
        mesgul = false;
        btn.removeAttribute('aria-busy');
        if (son && son.git) { kayitBitti = true; git('is=' + son.git); return; }
        var kod = hataKodu(son);
        if (kod === 'not_ready' || kod === 'auth') return sayfaHata(son, tur);
        var tt = platform === 'tiktok' || platform === 'youtube', yt = platform === 'youtube';
        // Instagram'da tür hatası seçili biçimin alanına düşer: Karusel → liste, Gönderi/Reels → biçim, Hikâye → tür radyosu
        var turAlan = tt || (li && !liCok) ? gorsel : karusel || liCok ? ogeler : ig && !hikaye ? bicimRadyo[bicim] : turRadyo[medyaTur];
        var turYer = tt || (li && !liCok) ? gorselHata : karusel || liCok ? ogelerHata : ig && !hikaye ? bicimHata : turHata;
        var alan = { body: metin, too_long: metin, media_url: karusel || liCok ? ogeler : gorsel, media_type: turAlan, video_unsupported: turAlan, run_at: z.gun, tt_opts: ttSec, platform_opts: ig ? bicimRadyo[bicim] : li ? liRadyo[liSecim] : yt ? ytBaslik : ttSec, li_opts: liRadyo[liSecim], li_items: ogeler, li_title: liBaslik, tt_branded_private: ttSec, ig_items: ogeler, yt_opts: ytBaslik, yt_title: ytBaslik, yt_description: metin }[kod];
        var hataYer = { body: metinHata, too_long: metinHata, media_url: karusel || liCok ? ogelerHata : gorselHata, media_type: turYer, video_unsupported: turYer, run_at: z.hata, tt_opts: ttHata, platform_opts: ig ? bicimHata : li ? liHata : yt ? ytHata : ttHata, li_opts: liHata, li_items: ogelerHata, li_title: liBaslikHata, tt_branded_private: ttHata, ig_items: ogelerHata, yt_opts: ytHata, yt_title: ytHata, yt_description: metinHata }[kod];
        // hesap-1: ilk deneme önceki hâliyle kayıtlıysa ne olduğu gönderinin durumuna göre yazılır; yanıt kaybolduysa kesin konuşulmaz
        var kayitliMetin = function () {
          var d = son.kayitli.state;
          if (kod === 'network' || kod === 'json' || son.status >= 500) return L('Bu gönderi önceden kaydedilmişti; son değişikliklerinin kaydedilip kaydedilmediği doğrulanamadı ve onaya gönderilmedi. ', 'This post was saved earlier; we could not confirm whether your latest changes were saved, and it was not sent for approval. ');
          if (d === 'yayinlandi') return L('Bu gönderi önceki hâliyle yayınlandı; son değişikliklerin eklenmedi. ', 'This post was published in its earlier version; your latest changes were not included. ');
          if (d === 'yayinlaniyor') return L('Bu gönderi önceki hâliyle yayınlanıyor; son değişikliklerin eklenmedi. ', 'This post is being published in its earlier version; your latest changes are not included. ');
          if (d === 'iptal') return L('Bu gönderi iptal edilmişti; son değişikliklerin kaydedilmedi ve onaya gönderilmedi. ', 'This post was canceled; your latest changes were not saved and it was not sent for approval. ');
          return L('Bu gönderi önceki hâliyle kayıtlı; son değişikliklerin kaydedilmedi ve onaya gönderilmedi. ', 'This post is saved in its earlier version; your latest changes were not saved and it was not sent for approval. ');
        };
        var kayitliBag = function () { return h('a', { href: lnk('is=' + son.kayitli.id), text: L('Kayıtlı gönderiyi aç', 'Open the saved post') }); };
        var kayitliKutu = function (parcalar) { add(formHata, h('p', { class: 'bildirim bildirim-hata' }, parcalar)); };
        // Faz 4: alana eşlenen hata yalnız alanın altında (aria-invalid + aria-describedby zaten bağlı), girilen değerler korunur
        if (son && son.kayitli && kod !== 'plan_required' && (!alan || kod === 'platform')) {
          // hesap-1: ilk deneme önceki hâliyle kayıtlı; ne olduğu açıkça yazılır, metin formda kalır
          var eskiKanal = kod === 'platform', eskiAd = KANAL[son.kayitli.platform] || son.kayitli.platform;
          if (eskiKanal) rid = rastgeleRid(); // kayıtlı işin kanalı değişmez: yeniden gönderirse bilerek ayrı gönderi açar
          kayitliKutu([eskiKanal
            ? L('Bu gönderi ilk denemede ' + eskiAd + ' için kaydedilmişti; kanalı değiştirilemez ve onaya gönderilmedi. ' + KANAL[platform] + ' için ayrı bir gönderi açmak istersen yeniden gönder. ', 'Your first attempt was saved for ' + eskiAd + '; its channel cannot be changed and it was not sent for approval. To create a separate post for ' + KANAL[platform] + ', send again. ')
            : kayitliMetin() + (kod === 'state' ? '' : formHataMetni(son, kod) + kodEk(kod) + ' '),
            kayitliBag(),
            eskiKanal || kod === 'state' ? null : ' ', eskiKanal || kod === 'state' ? null : tekrarDugme(function () { if (btn.isConnected && !mesgul) btn.click(); })]);
          odakla(formHata);
          return;
        }
        if (alan) { alan.setAttribute('aria-invalid', 'true'); hataYer.textContent = hataMetni(kod === 'platform_opts' && ig ? 'ig_opts' : kod === 'platform_opts' && li ? 'li_opts' : kod);
          if (son.kayitli) kayitliKutu([kayitliMetin(), kayitliBag()]);
          acikYap(alan); alan.focus(); return; }
        if (kod === 'rid') rid = rastgeleRid();
        var bagla = kod === 'not_connected' || kod === 'reconnect_required';
        // ykux2 (D-6.2): 403 plan_required'da "Tekrar dene" yok (aynı istek yine 403 döner); yerine "Planları gör", kilit oturumda kalır
        var plan = son && son.status === 403 && kod === 'plan_required';
        if (plan) {
          planKilitYaz(son);
          if (!duzenle) [anaBtn, taslakBtn].forEach(function (bt) { if (bt) { bt.setAttribute('aria-disabled', 'true'); bt.setAttribute('aria-describedby', 'kq-form-plan'); } });
        }
        var izinsiz = son && son.status === 403 && (kod === 'forbidden' || plan);
        add(formHata, h('p', { class: 'bildirim bildirim-hata', id: plan ? 'kq-form-plan' : null }, [formHataMetni(son, kod) + kodEk(kod), bagla || plan ? ' ' : null,
          bagla ? (kod === 'not_connected' ? bagLink('Hesap bağla', 'Connect account') : bagLink('Bağlı hesaplar', 'Connected accounts')) : plan ? planBag() : null,
          bagla || izinsiz ? null : ' ', bagla || izinsiz ? null : tekrarDugme(function () { if (btn.isConnected && !mesgul) btn.click(); })]));
        if (son && son.kayitli) kayitliKutu([kayitliMetin(), kayitliBag()]);
        odakla(formHata);
      });
    });
    bitti(b);
  }

  /* ---- Ayrıntı ---- */
  function isYukle(idStr, my, duzenleKip) {
    var id = parseInt(idStr, 10);
    yukleniyor();
    if (!(id > 0)) return sayfaHata({ status: 404, data: { error: 'not_found' } }, my);
    // ykux2 (Y-6): ayrıntıya doğrudan gelindiyse plan kapısı henüz bilinmez; liste yanıtı bir kez, paralel sorulur (hata sessiz)
    var planSor = planGerek === undefined && !ORNEK ? api('GET', '/publish/jobs').then(function (r) { if (r.data && r.data.ok) destekYaz(r.data); }) : null;
    Promise.all([api('GET', '/publish/jobs/' + id), planSor]).then(function (ikili) {
      var res = ikili[0];
      if (my !== tur) return;
      if (!res.data || !res.data.ok || !res.data.job) return sayfaHata(res, my, null, { gonderi: true });
      var j = res.data.job;
      if (duzenleKip) {
        if (j.state === 'taslak' || j.state === 'onay_bekliyor' || j.state === 'planlandi') return formGoster(j, '', my);
        bekleyenNot = { tur: 'uyari', metin: L('Bu durumdaki gönderi düzenlenemez.', 'A post in this status cannot be edited.') };
      }
      ayrintiGoster(j, Array.isArray(res.data.events) ? res.data.events : []);
      hesapOku();
    });
  }
  function yenile(id) { git('is=' + id); }

  /* ---- ykux1: ayrıntıda canlı durum (sessiz tazeleme, §2-O9) ----
     Geçişteki iş (planlandi ve saati ≤ 10 dk, yayinlaniyor, platform işliyor) açıkken GET /publish/jobs/:id 20 sn'de bir sorulur;
     yalnız sekme görünürken. Saat 1 dk'dan uzaksa istek atılmaz, saatin 1 dk öncesine tek zamanlayıcı kurulur (yeniden denemede
     next_try_at). Tavan: bir geçiş penceresi 10 dk, ayrıntı başına 30 otomatik istek. Terminal durumda (yayinlandi, basarisiz,
     kontrol, iptal) durur; sayfa değişince (tur) temizlenir. Görünen durum yalnız saatle değişince (Planlandı → Sırada, saati geçti)
     istek atılmaz, o ana ayrı bir yerel zamanlayıcı kurulur (pencere ya da tavan dolsa da "saati geçti" uyarısı açık sayfada çıkar).
     Anlamlı değişiklik (görünen durum ya da saati geçti): kullanıcı bir şeyle uğraşıyorsa (iptal grubu açık, onay kutusu işaretli, odak
     eylem kartında, video oynuyor) yeniden çizilmez, "Durum değişti: … [Göster]" uyarısı çıkar; uğraşmıyorsa yerinde çizilir (odak
     ve kaydırma korunur). Her iki yolda tek duyuru. Yalnız sunucu imzası (updated_at, attempts) değiştiyse duyurusuz yerinde çizim,
     uğraşı varken çizim yok. Hata sessiz geçer (sayfaHata yok), sonraki tura kalır. Saatler sabit +03:00 (İstanbul; yaz saati yok). */
  var TAZE_MS = 20000, TAZE_SURE = 10 * DK_MS, TAZE_N = 30, ZAMAN_TAVAN = 2147483647;
  function gecisteMi(j, an) {
    if (!j) return false;
    if (j.state === 'yayinlaniyor' || isleniyor(j)) return true;
    var r = msAl(j.run_at);
    return j.state === 'planlandi' && isFinite(r) && r <= an + GECIS_MS;
  }
  // Etkin zaman: yeniden denemede next_try_at (cron COALESCE(next_try_at, run_at) ile alır)
  function hedefMs(j) { var r = msAl(j && j.run_at), t = msAl(j && j.next_try_at); return isFinite(t) && !(t <= r) ? t : r; }
  // ykux7: ayrıntıda held (bekletme nedeni) de imzaya girer (yalnız doluyken: liste ve eski sunucu imzası aynı kalır)
  function isImza(j) { return [j.state, j.last_error || '', j.updated_at || '', j.attempts || 0].join('|') + (j.held ? '|' + j.held : ''); }
  // Anlamlı değişikliğin anahtarı: görünen durum (+ saati geçti). Cron'un işleme döngüsü (planlandi → yayinlaniyor → planlandi) ve
  // yalnız hata kodunun değişmesi bunu değiştirmez (duyurusuz yerinde çizim)
  // ykux7: ayrıntıda kira engeli (held; busy değil) de anahtara girer ('#kod'): engel gelir ya da kalkarsa değişiklik duyurulur (liste ve eski
  // sunucuda held yok: anahtar eskisi gibi)
  function gorunenAnahtar(j, an) { var g = gorunenDurum(j, an), e = heldEngelKod(j, g); return g.kod + (g.gecikti ? '!' : '') + (e ? '#' + e : ''); }
  // Saf: bekleyen planlı işte (Planlandı / Sırada / Yeniden denenecek) sunucunun held kodu; engelKod: busy dışı bilinen engel ya da ''
  function heldKod(j, gd) { return j && j.state === 'planlandi' && (gd.kod === 'planlandi' || gd.kod === 'sirada' || gd.kod === 'yeniden') ? j.held : null; }
  function heldEngelKod(j, gd) { var k = heldKod(j, gd); return k === 'not_connected' || k === 'no_scope' || k === 'breaker' ? k : ''; }
  /* Saf kural: sonraki bakışa kalan ms; -1 = dur. n: bu ayrıntıda atılan otomatik istek, bas: geçiş penceresinin ilk isteği (0 = yok),
     aralik: geçişteki bakış aralığı (ayrıntı 20 sn; liste ykux5 30 sn). */
  function tazeleGecikme(j, an, n, bas, aralik) {
    if (!j || (j.state !== 'planlandi' && j.state !== 'yayinlaniyor')) return -1;
    if (n >= TAZE_N) return -1;
    if (j.state === 'planlandi' && !isleniyor(j)) {
      var hd = hedefMs(j);
      if (!isFinite(hd)) return -1;
      if (hd - an > DK_MS) return Math.min(hd - DK_MS - an, ZAMAN_TAVAN);
    }
    if (bas && an - bas >= TAZE_SURE) return -1;
    return aralik || TAZE_MS;
  }
  /* Saf kural: görünen durumun yalnız saatle değişeceği ana kalan ms (Planlandı → Sırada; Sırada/Yeniden denenecek → saati geçti);
     -1 = yok. Bu bakış istek atmaz. */
  function saatSiniri(j, an) {
    if (!j || j.state !== 'planlandi') return -1;
    var g = gorunenDurum(j, an), r = msAl(j.run_at), hd = hedefMs(j);
    if (g.gecikti || !isFinite(hd)) return -1;
    if (g.kod === 'planlandi') return !j.last_error && isFinite(r) && r > an ? r - an : -1;
    if (g.kod === 'sirada' || g.kod === 'yeniden') return hd + GECIS_MS + 1000 - an;
    return -1;
  }
  var TAZE = null;
  function tazeleDur() { if (TAZE) { if (TAZE.zam) clearTimeout(TAZE.zam); if (TAZE.saatZam) clearTimeout(TAZE.saatZam); } TAZE = null; }
  function gorunurMu() { return document.visibilityState !== 'hidden'; }
  // hesap-2: onaylanan içerik + saat; durum aynı kalıp bunlar başka ekranda değişirse de uyarılır
  function icerikImza(j) { return JSON.stringify([j.body || '', j.media_url || '', j.media_type || '', j.platform_opts || null, j.run_at || '']); }
  function tazeleKur(j, events) {
    var t = TAZE && TAZE.id === j.id && TAZE.my === tur ? TAZE : null;
    if (!t) { tazeleDur(); t = TAZE = { id: j.id, my: tur, n: 0, bas: 0, zam: 0, saatZam: 0, ucus: false, son: simdi(), zorla: false, dugmeler: [] }; }
    t.j = j; t.ev = events; t.imza = isImza(j); t.cizili = gorunenAnahtar(j, simdi()); t.uyarilan = ''; t.bekleyen = false;
    t.icerik = icerikImza(j); t.uyarilanIcerik = '';
    tazelePlan();
  }
  function tazelePlan() {
    var t = TAZE;
    if (!t) return;
    if (t.zam) { clearTimeout(t.zam); t.zam = 0; }
    if (t.saatZam) { clearTimeout(t.saatZam); t.saatZam = 0; }
    if (ORNEK || !gorunurMu()) return;
    var an = simdi(), ms = tazeleGecikme(t.j, an, t.n, t.bas), sn = saatSiniri(t.j, an), anl = gorunenAnahtar(t.j, an);
    // çizilen görünüm saatle şimdiden eskidiyse (sekme dönüşü, uzun uyku) hemen bakılır; işlenmiş değişiklik yeniden ele alınmaz
    if (anl !== t.cizili && anl !== t.uyarilan) sn = 0;
    if (sn >= 0) {
      t.saatZam = setTimeout(function () {
        t.saatZam = 0;
        if (TAZE !== t || t.my !== tur || !gorunurMu() || t.ucus) return;
        degisimUygula(t, false, false);
      }, Math.min(sn, ZAMAN_TAVAN));
    }
    if (ms < 0) return;
    if (ms > TAZE_MS) t.bas = 0; // uzun bekleme: saat gelince yeni geçiş penceresi
    t.zam = setTimeout(function () {
      t.zam = 0;
      if (TAZE !== t || t.my !== tur || !gorunurMu()) return;
      var an = simdi();
      // uzun zamanlayıcı tavandan erken uyandıysa istek atmadan yeniden kurulur
      if (t.j.state === 'planlandi' && !isleniyor(t.j) && hedefMs(t.j) - an > DK_MS) { tazelePlan(); return; }
      if (!t.bas) t.bas = an;
      sessizTazele(false);
    }, ms);
  }
  // Uğraşıyor mu: iptal/reddet grubu ya da "yeniden dene" bloğu açık, onay kutusu işaretli, odak eylem kartında (Yenile hariç),
  // önizlemedeki video/ses oynuyor ya da odakta (yeniden çizim oynatmayı keserdi)
  function ugrasiyor() {
    var a = document.activeElement;
    if (kok.querySelector('.kq-iptal [role="group"]:not([hidden]), div.kq-tekrar:not([hidden]), .kq-onay-kutu:checked')) return true;
    var oy = kok.querySelectorAll('video, audio');
    for (var i = 0; i < oy.length; i++) if (!oy[i].paused && !oy[i].ended) return true;
    if (a && a.closest && a.closest('video, audio')) return true;
    return !!(a && a.closest && a.closest('.kq-eylem') && !a.hasAttribute('data-kq-yenile'));
  }
  // Sessiz yeniden çizim: odak aynı öğeye (anahtar ya da aynı tür + metin) döner; kökteki odak kaybolursa başlığa; kaydırma yerinde
  function yerindeCiz(j, events) {
    var a = document.activeElement, kokte = !!(a && a !== kok && kok.contains(a));
    var es = kokte ? { tag: a.tagName, metin: (a.textContent || '').trim(), anahtar: a.getAttribute('data-odak-anahtar') } : null;
    var y = window.scrollY;
    ayrintiGoster(j, events, { sessiz: true });
    if (es) {
      var hedef = es.anahtar ? kok.querySelector('[data-odak-anahtar="' + es.anahtar + '"]') : null;
      if (!hedef) hedef = Array.prototype.filter.call(kok.querySelectorAll(es.tag), function (e) { return (e.textContent || '').trim() === es.metin && !e.closest('[hidden]'); })[0];
      if (hedef) { try { hedef.focus({ preventScroll: true }); } catch (x) { hedef.focus(); } } else odakla(kok.querySelector('.kq-ayrinti-bas .kq-h2'));
    }
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  }
  function degisimUyari(metin) {
    var u = kok.querySelector('.kq-degisti');
    if (!u) {
      u = h('div', { class: 'ck-uyari kq-degisti' }, [
        h('div', { class: 'ck-uyari__govde' }, h('p', { class: 'ck-uyari__metin' })),
        h('div', { class: 'ck-uyari__eylem' }, h('button', { type: 'button', class: 'btn btn-cizgi btn-kucuk', text: L('Göster', 'Show'), onclick: degisikligiGoster }))
      ]);
      var bas = kok.querySelector('.kq-ayrinti-bas');
      if (bas && bas.parentNode) bas.parentNode.insertBefore(u, bas.nextSibling); else kok.insertBefore(u, kok.firstChild);
    }
    u.querySelector('.ck-uyari__metin').textContent = metin;
  }
  function degisikligiGoster() {
    var t = TAZE;
    if (!t || t.my !== tur) return;
    ayrintiGoster(t.j, t.ev, { sessiz: true });
    odakla(kok.querySelector('.kq-ayrinti-bas .kq-h2'));
  }
  function degisimMetni(j, an) { return L('Durum değişti: ', 'Status changed: ') + gorunenDurum(j, an).ad + '.'; }
  // ykux7: kira engeli varsa duyurunun sonuna neden eklenir (kutudaki cümleyle aynı; ekran okuyucu kutuyu aramadan duyar)
  function heldDuyuru(j, an) { var g = gorunenDurum(j, an); return heldEngelKod(j, g) ? ' ' + L('Bekletiliyor: ', 'On hold: ') + heldEngel(j, g).neden : ''; }
  // kontrol'e geçiş (D-2.2) ve saati geçti ayrı duyurulur; öteki geçişler "Durum değişti: …"
  function degisimDuyurusu(j, an) {
    if (j.state === 'kontrol') return L('Sonuç belirsiz, kontrol et.', 'The result is unclear; please check.');
    var g = gorunenDurum(j, an);
    if (g.gecikti) return (g.kod === 'yeniden' ? L('Sıradaki deneme gecikti.', 'The next attempt is overdue.') : L('Saati geçti ama henüz yayınlanmadı.', 'The time has passed but it has not been published yet.')) + heldDuyuru(j, an);
    return degisimMetni(j, an) + heldDuyuru(j, an);
  }
  function guncelMetni(j, an) { return L('Durum güncel: ', 'Status is up to date: ') + gorunenDurum(j, an).ad + '.' + heldDuyuru(j, an); }
  /* Son veriyi (t.j) ekrana uygular. zorla: Yenile (uğraşı beklenmez, sonuç her durumda duyurulur). imzaDegisti: sunucu satırı değişti.
     Anlamlı değişiklik: uğraşı ya da bekleyen [Göster] varsa uyarı + tek duyuru (aynı değişiklik ikinci kez duyurulmaz), yoksa yerinde
     çizim + tek duyuru. Planlandı → Sırada yalnız saatle olduysa duyurusuz. hesap-2: durum aynı, içerik ya da saat değiştiyse de böyle. Yalnız imza değiştiyse duyurusuz yerinde çizim. */
  function degisimUygula(t, zorla, imzaDegisti) {
    var an = simdi(), j = t.j, anl = gorunenAnahtar(j, an);
    if (anl !== t.cizili) {
      // imza aynıysa held de aynı: yalnız saatle Planlandı → Sırada (engel eki ikisinde aynı) duyurusuz
      var sessiz = !imzaDegisti && t.cizili.split('#')[0] === 'planlandi' && anl.split('#')[0] === 'sirada';
      if (!zorla && (t.bekleyen || ugrasiyor())) {
        if (anl !== t.uyarilan) {
          t.uyarilan = anl;
          if (!sessiz) { t.bekleyen = true; degisimUyari(gorunenDurum(j, an).gecikti ? degisimDuyurusu(j, an) : degisimMetni(j, an)); duyur(degisimDuyurusu(j, an)); }
        }
        tazelePlan();
        return;
      }
      yerindeCiz(j, t.ev);
      if (zorla || !sessiz) duyur(degisimDuyurusu(j, an));
      return;
    }
    var ic = icerikImza(j);
    if (ic !== t.icerik) {
      var im = L('Bu gönderi başka bir ekranda değişti.', 'This post was changed on another screen.');
      if (!zorla && (t.bekleyen || ugrasiyor())) {
        if (ic !== t.uyarilanIcerik) { t.uyarilanIcerik = ic; t.bekleyen = true; degisimUyari(im); duyur(im); }
        tazelePlan();
        return;
      }
      yerindeCiz(j, t.ev);
      duyur(zorla ? im + ' ' + guncelMetni(j, an) : im);
      return;
    }
    if (zorla ? (t.bekleyen || imzaDegisti) : (imzaDegisti && !t.bekleyen && !ugrasiyor())) {
      yerindeCiz(j, t.ev);
      if (zorla) duyur(guncelMetni(j, an));
      return;
    }
    if (zorla) duyur(guncelMetni(j, an));
    tazelePlan();
  }
  /* zorla: Yenile düğmesi (sayılmaz); dugme istek sürerken aria-busy taşır. Uçuşta bir okuma varsa Yenile ona bağlanır
     (düğme meşgul görünür, sonuç gelince duyurulur); ikinci istek atılmaz. */
  function sessizTazele(zorla, dugme) {
    var t = TAZE;
    if (!t) return;
    if (zorla) { t.zorla = true; if (dugme) { dugme.setAttribute('aria-busy', 'true'); t.dugmeler.push(dugme); } }
    if (t.ucus) return;
    if (!zorla) t.n++;
    t.ucus = true;
    api('GET', '/publish/jobs/' + t.id).then(function (res) {
      var z = t.zorla, dl = t.dugmeler;
      t.ucus = false; t.zorla = false; t.dugmeler = [];
      dl.forEach(function (b) { b.removeAttribute('aria-busy'); });
      if (TAZE !== t || t.my !== tur) return;
      t.son = simdi();
      if (!res || !res.data || !res.data.ok || !res.data.job) {
        if (z) duyur(hataMetni(hataKodu(res), res && res.status));
        tazelePlan();
        return;
      }
      var j = res.data.job, imzaDegisti = isImza(j) !== t.imza;
      t.j = j; t.ev = Array.isArray(res.data.events) ? res.data.events : []; t.imza = isImza(j);
      degisimUygula(t, z, imzaDegisti);
    });
  }
  // Görünürlük dönüşünde (sekme ya da geri/ileri önbelleği) bitmemiş işte tek okuma; yeni geçiş penceresi. Gizlenince zamanlayıcı durur.
  function tazeleDonus() {
    var t = TAZE;
    if (!t || ORNEK || t.my !== tur || !gorunurMu()) return;
    if (!t.j || TERMINAL[t.j.state] || t.n >= TAZE_N || simdi() - t.son < 5000) { tazelePlan(); return; }
    t.bas = 0;
    sessizTazele(false);
  }
  function tazeleUyut() {
    if (!TAZE) return;
    if (TAZE.zam) { clearTimeout(TAZE.zam); TAZE.zam = 0; }
    if (TAZE.saatZam) { clearTimeout(TAZE.saatZam); TAZE.saatZam = 0; }
  }
  /* ---- ykux5: liste ve takvimde canlı durum (§2-O9; ykux1 çekirdeği: tazeleGecikme, saatSiniri, hedefMs, isImza, gorunenAnahtar) ----
     Liste ya da takvim açıkken geçişte iş varsa (ayrıntıdaki kural: saati ≤ 1 dk kalan ya da geçmiş planlandi, yayinlaniyor, platform
     işliyor) 30 sn'de bir sessiz GET /publish/jobs; yalnız sekme görünürken. Geçiş penceresi iş başına 10 dk (anahtar: iş + etkin saat;
     yeniden planlanınca ya da sıradaki deneme saati değişince yeni pencere), görünüm başına en çok LISTE_N istek. Uzaktaki işte saatin
     1 dk öncesine tek zamanlayıcı; görünen durum yalnız saatle değişince (Planlandı → Sırada) istek atılmaz, rozet yerinde değişir.
     Yanıtta yalnız anahtarı (imza + görünen durum) değişen satır / kart yerinde değişir (odak üstündeyse yeni satıra geçer). İş yer
     değiştirirse (bölüm, gün, yeni ya da silinen iş, açık iş sayısı sıfıra iner/çıkar) görünüm sessizce yeniden çizilir: odak aynı işe,
     açılır bölümler ve kaydırma yerinde. Bitişe geçen iş (yayınlandı, yayınlanamadı, belirsiz) tek duyuru. Hata sessiz geçer. */
  var LISTE_MS = 30000, LISTE_N = 120, LTAZE = null;
  var LISTE_DUYURU = { yayinlandi: 1, basarisiz: 1, kontrol: 1 };
  function listeAnahtar(j, an) { return isImza(j) + '|' + gorunenAnahtar(j, an); }
  // Satırın yeri: listede bölüm + planlanan zaman (gün ve sıra), takvimde planlanan zaman (gün)
  // ykux11: sinir = listedeki kapalı bölüm sınırı (listeSinir; satır bütçesi): bir işin bölümü öteki işlere de bağlı
  function bolumAl(j, an, kip, sinir) {
    var r = String(j.run_at || '');
    if (kip === 'takvim') return r;
    return (DIKKAT[j.state] ? 'dikkat' : BITTI[j.state] ? (yeniYayinMi(j, an) ? 'yeni' : 'bitti') : uzakMi(j, an, sinir) ? 'uzak' : 'plan') + '|' + r;
  }
  function listeIz(jobs, an, kip) {
    var o = {}, sinir = kip === 'takvim' ? null : listeSinir(jobs, an);
    jobs.forEach(function (j) { o[j.id] = { k: listeAnahtar(j, an), b: bolumAl(j, an, kip, sinir), s: j.state }; });
    // tas2-kuyruk: sıradaki iş kendi yerinde; iş, günü ya da etiketi (Bugün/Yarın) değişirse görünüm yeniden çizilir
    var ilk = kip === 'takvim' ? null : siraSec(jobs, an);
    if (ilk) o[ilk.id].b = 'sira|' + ilk.state + '|' + ilk.run_at + '|' + siraBaslik(isMs(ilk));
    return o;
  }
  function acikSay(jobs) { return jobs.filter(function (j) { return !BITTI[j.state] && !DIKKAT[j.state]; }).length; }
  function pencereAnahtar(j) { return j.id + '@' + hedefMs(j); }
  /* Saf kural: { ms: sonraki okumaya kalan (-1 = yok), sn: görünenin yalnız saatle değişeceği ilk ana kalan (-1 = yok) }.
     bas: pencere anahtarı → o pencerenin ilk okuması. sn yayınlananın 24 saat sınırını da kapsar (satır aşağı iner; istek yok). */
  function listeGecikme(jobs, an, bas) {
    var ms = -1, sn = -1;
    jobs.forEach(function (j) {
      var g = tazeleGecikme(j, an, 0, bas[pencereAnahtar(j)] || 0, LISTE_MS), s = saatSiniri(j, an);
      if (yeniYayinMi(j, an)) { var y = yayinAni(j) + GUN_MS - an; if (s < 0 || y < s) s = y; }
      if (g >= 0 && (ms < 0 || g < ms)) ms = g;
      if (s >= 0 && (sn < 0 || s < sn)) sn = s;
    });
    return { ms: ms, sn: sn };
  }
  function listeTazeleDur() { listeUyut(); LTAZE = null; }
  function listeUyut() { var t = LTAZE; if (t) { clearTimeout(t.zam); clearTimeout(t.saatZam); clearTimeout(t.kalanZam); t.zam = t.saatZam = t.kalanZam = 0; } }
  /* tas2-kuyruk: sıradaki gönderinin "11 saat sonra" yazısı bayatlamaz: dakikada bir yerinde yenilenir (istek ve duyuru yok). Gün
     dönünce (Yarın → Bugün) görünüm listeUygula ile yeniden çizilir. */
  function kalanYaz(t) {
    var el = t.kip === 'liste' ? kok.querySelector('[data-kq-kalan]') : null;
    if (!el) return;
    var an = simdi(), m = siraAlt(Number(el.getAttribute('data-kq-kalan')), an);
    if (el.textContent !== m) el.textContent = m;
  }
  function kalanPlan(t) {
    if (t.kip !== 'liste' || !kok.querySelector('[data-kq-kalan]')) return;
    var an0 = simdi();
    t.kalanZam = setTimeout(function () {
      t.kalanZam = 0;
      if (LTAZE !== t || t.my !== tur || !gorunurMu() || simdi() - an0 < DK_MS / 2) return;
      var ilk = siraSec(t.jobs, simdi()), iz = ilk && t.iz[ilk.id];
      if (iz && iz.b.split('|')[3] !== siraBaslik(isMs(ilk)) && !t.ucus) { listeUygula(t, t.jobs); return; }
      kalanYaz(t); kalanPlan(t);
    }, DK_MS);
  }
  function listeTazeleKur(jobs, kip, hafta) {
    listeTazeleDur();
    LTAZE = { my: tur, kip: kip, hafta: hafta, jobs: jobs, iz: listeIz(jobs, simdi(), kip), n: 0, bas: {}, zam: 0, saatZam: 0, kalanZam: 0, ucus: false, son: simdi() };
    listeTazelePlan();
  }
  function listeTazelePlan() {
    var t = LTAZE;
    if (!t) return;
    listeUyut();
    if (ORNEK || !gorunurMu()) return;
    kalanYaz(t); kalanPlan(t);
    if (t.n >= LISTE_N) return;
    // Zamanlayıcı süresinin yarısı geçmeden uyanırsa (eşzamanlı koşturan ortam) kendini yeniden kurmaz: kurulum döngüsü olmaz
    var an0 = simdi(), g = listeGecikme(t.jobs, an0, t.bas);
    if (g.sn >= 0) {
      var ds = Math.min(g.sn, ZAMAN_TAVAN);
      t.saatZam = setTimeout(function () {
        t.saatZam = 0;
        if (LTAZE !== t || t.my !== tur || !gorunurMu() || t.ucus || simdi() - an0 < ds / 2) return;
        listeUygula(t, t.jobs); // istek yok: yalnız saatle değişen rozetler (ve yayınlananın 24 saati)
      }, ds);
    }
    if (g.ms < 0) return;
    t.zam = setTimeout(function () {
      t.zam = 0;
      if (LTAZE !== t || t.my !== tur || !gorunurMu() || simdi() - an0 < g.ms / 2) return;
      // uzun zamanlayıcı tavandan erken uyandıysa istek atılmaz
      if (listeGecikme(t.jobs, simdi(), t.bas).ms > LISTE_MS) { listeTazelePlan(); return; }
      listeOku();
    }, g.ms);
  }
  function listeOku() {
    var t = LTAZE;
    if (!t || t.ucus) return;
    if (t.n >= LISTE_N) { listeTazelePlan(); return; }
    var an = simdi();
    // geçişteki işlerin penceresi (henüz açılmadıysa) bu okumayla açılır; 10 dk bu andan sayılır. LISTE_N güvenlik tavanı pencere
    // başınadır: yeni pencere sayacı sıfırlar (uzun açık sayfada sonradan geçişe giren iş yine izlenir)
    t.jobs.forEach(function (j) { var k = pencereAnahtar(j); if (!t.bas[k] && tazeleGecikme(j, an, 0, 0, LISTE_MS) === LISTE_MS) { t.bas[k] = an; t.n = 0; } });
    t.n++; t.ucus = true;
    api('GET', '/publish/jobs').then(function (res) {
      t.ucus = false;
      if (LTAZE !== t || t.my !== tur) return;
      t.son = simdi();
      if (!res || !res.data || !res.data.ok || !Array.isArray(res.data.jobs)) { listeTazelePlan(); return; }
      listeUygula(t, res.data.jobs);
    });
  }
  // Yeni veriyi ekrana uygular: değişen satır yerinde, yer değiştiren iş varsa sessiz yeniden çizim; bitişe geçen iş tek duyuru
  function listeUygula(t, jobs) {
    var an = simdi(), yeni = listeIz(jobs, an, t.kip), eski = t.iz, ids = Object.keys(yeni), byId = {}, degisen = [], biten = [];
    var tasindi = ids.length !== Object.keys(eski).length || (t.kip === 'liste' && !acikSay(jobs) !== !acikSay(t.jobs));
    jobs.forEach(function (j) { byId[j.id] = j; });
    ids.forEach(function (id) {
      var e = eski[id], y = yeni[id];
      if (!e || e.b !== y.b) tasindi = true;
      else if (e.k !== y.k) degisen.push(byId[id]);
      if (e && e.s !== y.s && LISTE_DUYURU[y.s]) biten.push(byId[id]);
    });
    t.jobs = jobs; t.iz = yeni;
    if (tasindi) listeYerindeCiz(t, jobs);
    else if (degisen.length) {
      degisen.forEach(function (j) { satirYenile(j, t.kip); });
      var say = t.kip === 'liste' ? kok.querySelector('#kq-plan-b .kq-bolum-say') : null;
      if (say) say.textContent = String(acikSay(jobs) - (siraSec(jobs, an) ? 1 : 0));
    }
    if (biten.length) duyur(listeDuyurusu(biten));
    listeTazelePlan();
  }
  function listeDuyurusu(biten) {
    if (biten.length > 1) return L(biten.length + ' gönderinin durumu değişti.', biten.length + ' posts changed status.');
    var j = biten[0], k = KANAL[j.platform] || String(j.platform || '');
    if (j.state === 'yayinlandi') return L(k + ' gönderisi yayınlandı.', k + ' post published.');
    if (j.state === 'basarisiz') return L(k + ' gönderisi yayınlanamadı.', k + ' post could not be published.');
    return L(k + ' gönderisinin sonucu belirsiz, kontrol et.', 'The result of the ' + k + ' post is unclear; please check.');
  }
  /* Tek satırı (listede) ya da kartı (takvimde) yerinde değiştirir. Görünen aynıysa (yalnız imza değişti: cron döngüsü, updated_at)
     DOM'a dokunulmaz. Değiştiyse aynı kap ve bağlantı kalır, yalnız sınıf ve içerik yenilenir: odak bağlantıda kalır, yeniden
     odaklanmaz (ekran okuyucu satırı yeniden okumaz; duyuru tek kalır). */
  function satirYenile(j, kip) {
    var eski = kok.querySelector('[data-kq-is="' + j.id + '"]');
    if (!eski || !eski.parentNode) return;
    var yeni = kip === 'takvim' ? cip(j) : /(^| )tq-kart-kap( |$)/.test(eski.className) ? siraKart(j) : satir(j, !!eski.closest('.kq-liste-tarihli'));
    var ea = eski.querySelector('a'), ya = yeni.querySelector('a');
    if (!ea || !ya || ea.getAttribute('href') !== ya.getAttribute('href')) {
      var a = document.activeElement, odak = !!(a && eski.contains(a));
      eski.parentNode.insertBefore(yeni, eski);
      eski.remove();
      if (odak) odakVer(yeni.querySelector('a'));
      if (window.ckKesik) window.ckKesik(yeni);
      return;
    }
    if (eski.className === yeni.className && gorunus(ea) === gorunus(ya)) return;
    if (eski.className !== yeni.className) eski.className = yeni.className;
    if (ea.className !== ya.className) ea.className = ya.className;
    bosalt(ea);
    while (ya.firstChild) ea.appendChild(ya.firstChild);
    if (window.ckKesik) window.ckKesik(eski);
  }
  // Görünenin izi: etiket, sınıf ve metin (ckKesik'in eklediği title gibi öznitelikler sayılmaz)
  function gorunus(el) {
    if (!el.tagName) return el.textContent;
    var c = el.childNodes;
    return el.tagName + '.' + (el.getAttribute ? el.getAttribute('class') || '' : '') + (c.length ? '[' + Array.prototype.map.call(c, gorunus).join(',') + ']' : '"' + el.textContent + '"');
  }
  function odakVer(el) { if (!el) return; try { el.focus({ preventScroll: true }); } catch (x) { el.focus(); } }
  // Kapalı bölümün içindeki öğe görünmez (özeti hariç): odak oraya verilmez
  function acikta(el) { var d = el && el.closest('details'); return !!el && (!d || d.hasAttribute('open') || el.tagName === 'SUMMARY'); }
  /* Odaktaki öğenin yeniden çizimden sonra bulunacağı iz: odak anahtarı (satır, özet, not, hafta okları; ykux12: Bu hafta ve gün
     başlığındaki Ekle de), yoksa id (bölüm başlıkları), yoksa etiket + bağlantı + metin (sekmeler, Gönderi ekle, Geçmişten seç, takvim
     başlığı) */
  function odakIzi(el) {
    return { k: el.getAttribute('data-odak-anahtar'), id: el.getAttribute('id'), tag: el.tagName, href: el.getAttribute('href'), m: el.textContent };
  }
  function odakBul(iz) {
    if (iz.k) return kok.querySelector('[data-odak-anahtar="' + iz.k + '"]');
    if (iz.id) return kok.querySelector('[id="' + iz.id + '"]');
    var l = kok.querySelectorAll(iz.tag);
    for (var i = 0; i < l.length; i++) if (l[i].getAttribute('href') === iz.href && l[i].textContent === iz.m) return l[i];
    return null;
  }
  function listeYerindeCiz(t, jobs) {
    var a = document.activeElement, kokte = !!(a && a !== kok && kok.contains(a)), iz = kokte ? odakIzi(a) : null;
    var acik = {}, y = window.scrollY, kay = ['.tq-sahne', '.tq-panel'].map(function (q) { var e = kok.querySelector(q); return [q, e ? e.scrollTop : 0]; });
    Array.prototype.forEach.call(kok.querySelectorAll('details[data-kq-bolum]'), function (d) { acik[d.getAttribute('data-kq-bolum')] = d.hasAttribute('open'); });
    if (t.kip === 'takvim') takvimGoster(jobs, t.hafta, true); else listeGoster(jobs, acik);
    kay.forEach(function (k) { var e = k[1] ? kok.querySelector(k[0]) : null; if (e) e.scrollTop = k[1]; });
    if (kokte) {
      var hedef = odakBul(iz);
      // iş kapalı bölüme indiyse odak o bölümün özetine; öğe artık yoksa ilk başlığa
      if (hedef && !acikta(hedef)) hedef = hedef.closest('details').querySelector('summary');
      if (hedef) odakVer(hedef); else odakla(kok.querySelector('h2'));
    }
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  }
  /* Görünürlük dönüşünde (sekme ya da geri/ileri önbelleği) geçişte iş varsa tek okuma. Pencereler korunur: süresi dolmuş (takılı) iş
     dönüşte yeni 10 dk almaz, bu tek okumadan sonra yine durur. Okuma yoksa gizliyken geçen saat sınırları (Planlandı → Sırada,
     yayınlananın 24 saati) istek atmadan uygulanır. Gizlenince zamanlayıcı uyur. */
  function listeDonus() {
    var t = LTAZE;
    if (!t || ORNEK || t.my !== tur || !gorunurMu() || t.ucus) return;
    var an = simdi(), gecis = t.jobs.some(function (j) { return tazeleGecikme(j, an, 0, 0, LISTE_MS) === LISTE_MS; });
    if (gecis && an - t.son >= 5000 && t.n < LISTE_N) { listeOku(); return; }
    listeUygula(t, t.jobs);
  }

  /* ykux7 (D-1.4): planlı işin ayrıntısında sunucunun held alanı — kira bu işi şu an neden almıyor (publish.js HELD_SQL). Alan yoksa (eski
     sunucu; liste yanıtı) ya da null ise eski genel metin kalır. Yalnız bekleyen planlı işte (Planlandı / Sırada / Yeniden denenecek); platform
     işlerken (Yayınlanıyor) okunmaz. neden: küçük harfle başlayan yan cümle; eylem: ne yapmalı + Bağlı hesaplar bağlantısı. busy (hesapta
     başka gönderi yayınlanıyor) engel değil, sıradır: yalnız saati gelmiş işte bilgi cümlesi. */
  function heldNeden(j, gd) {
    var k = heldKod(j, gd);
    // not_connected: hesap yok, hata durumunda (yeniden yetki) ya da başka kimlik bağlı; cümle üçüne de uyar
    if (k === 'not_connected') return { kod: k, neden: L('bu kanalda çalışan bir hesap bağlantın yok.', 'there is no working account connection for this channel.'), eylem: [L('Hesabını bağla ya da yeniden bağla: ', 'Connect or reconnect your account: '), bagLink('Bağlı hesaplar', 'Connected accounts'), '.'] };
    if (k === 'no_scope') return { kod: k, neden: L('bağlı hesabın paylaşım izni yok.', 'the connected account has no posting permission.'), eylem: [L('Hesabı yeniden bağlayıp paylaşım izni ver: ', 'Reconnect it and allow posting: '), bagLink('Bağlı hesaplar', 'Connected accounts'), '.'] };
    if (k === 'breaker') return { kod: k, neden: L('bu hesaptaki son 3 gönderi üst üste yayınlanamadı, sonrakiler bu yüzden bekletiliyor.', 'the last 3 posts on this account failed in a row, so the next ones are on hold.'),
      eylem: [L('Hesap bağlantını kontrol et (', 'Check your account connection ('), bagLink('Bağlı hesaplar', 'Connected accounts'), L('), sonra bu gönderiyi düzenleyip yeniden onayla.', '), then edit this post and approve it again.')] };
    if (k === 'busy') return { kod: k, mesgul: true };
    return null;
  }
  // Engel (busy dışı held): eylem kartı "Sıradaki adım" olur, olağan planda da uyarı kutusu çıkar
  function heldEngel(j, gd) { var n = heldNeden(j, gd); return n && !n.mesgul ? n : null; }
  /* §2-O2 eylem metni: planlandi işin geçiş kutusu (kit ck-uyari; bilgi = varsayılan ton). Olağan planda null (ykux7: held engeli varsa uyarı).
     Kod yalnız ayrı satırda (ck-durum__kod); deneme tavanı sabit sayı olarak yazılmaz. */
  function gecisKutusu(j, gd) {
    var ton = '', metin = [], kod = '', hn = heldNeden(j, gd), engel = hn && !hn.mesgul ? hn : null;
    if (gd.kod === 'yayinlaniyor') {
      metin.push(j.platform === 'tiktok'
        ? L('TikTok videoyu işliyor; hazır olunca kendiliğinden yayınlanır.', 'TikTok is processing the video; it will be published automatically when ready.')
        : j.platform === 'linkedin' && ISLEME_KOD[j.last_error] ? sonHata(j.last_error)
        : L('Instagram medyayı işliyor; hazır olunca kendiliğinden yayınlanır.', 'Instagram is processing the media; it will be published automatically when ready.'));
    } else if (gd.kod === 'yeniden') {
      var t = msAl(j.next_try_at), st = ist(t), sa = st.gun === ist(simdi()).gun ? st.saat : kisaTarih(t);
      ton = ' ck-uyari--uyari';
      metin.push((j.last_error ? L('Bir deneme olmadı: ', 'One attempt did not go through: ') + kutuHata(j.last_error) : L('Bir deneme olmadı.', 'One attempt did not go through.')) + ' ');
      if (engel) metin.push.apply(metin, [L('Sıradaki deneme yapılamaz: ', 'The next attempt can\'t run: ') + engel.neden + ' '].concat(engel.eylem));
      else if (gd.gecikti) metin.push(L('Sıradaki deneme gecikti. Hesap bağlantını kontrol et: ', 'The next attempt is overdue. Check your account connection: '), bagLink('Bağlı hesaplar', 'Connected accounts'), '.');
      else if (t <= simdi()) metin.push(L('Sıradaki deneme birkaç dakika içinde.', 'The next attempt will happen within a few minutes.'));
      else metin.push(L('Sıradaki deneme ' + sa + saatEk(st.saat) + '.', 'The next attempt is at ' + sa + '.'));
      kod = j.last_error ? String(j.last_error) : '';
    } else if (gd.kod === 'sirada' && engel) {
      ton = ' ck-uyari--uyari';
      metin.push.apply(metin, [(gd.gecikti ? L('Saati geçti ama henüz yayınlanmadı: ', 'The time has passed but it has not been published yet: ') : L('Saati geldi ama şu hâliyle yayınlanamaz: ', 'It\'s time to post, but it can\'t be published as things stand: ')) + engel.neden + ' '].concat(engel.eylem));
    } else if (gd.kod === 'sirada' && hn && hn.mesgul) {
      // sıra: hesapta başka gönderi yayınlanıyor (kira hesap başına tek iş). Saati çoktan geçtiyse uyarı tonu
      if (gd.gecikti) ton = ' ck-uyari--uyari';
      metin.push(gd.gecikti ? L('Saati geçti; bu hesapta başka bir gönderi hâlâ yayınlanıyor. O bitince sıra buna gelir.', 'The time has passed; another post on this account is still being published. This one is next.')
        : L('Saati geldi; bu hesapta başka bir gönderi şu an yayınlanıyor. O bitince sıra buna gelir.', 'It\'s time to post; another post on this account is being published right now. This one is next.'));
    } else if (gd.kod === 'sirada' && gd.gecikti) {
      ton = ' ck-uyari--uyari';
      metin.push(L('Saati geçti ama henüz yayınlanmadı. Hesap bağlantını kontrol et: ', 'The time has passed but it has not been published yet. Check your account connection: '), bagLink('Bağlı hesaplar', 'Connected accounts'), '.');
    } else if (gd.kod === 'sirada') {
      metin.push(L('Saati geldi; birkaç dakika içinde yayınlanır.', 'It\'s time to post; it will be published within a few minutes.'));
    } else if (gd.kod === 'planlandi' && engel) {
      ton = ' ck-uyari--uyari';
      metin.push.apply(metin, [L('Şu hâliyle saatinde yayınlanmaz: ', 'As things stand, it won\'t be published on time: ') + engel.neden + ' '].concat(engel.eylem));
    } else return null;
    var govde = h('div', { class: 'ck-uyari__govde' }, h('p', { class: 'ck-uyari__metin' }, metin));
    if (kod) govde.appendChild(kodSatiri(kod));
    return h('div', { class: 'ck-uyari kq-gecis' + ton, 'data-gecis': gd.kod + (gd.gecikti ? '-gecikti' : ''), 'data-held': hn ? hn.kod : null }, govde);
  }
  // ykux9 (A-8.2): hata kodu kutunun altında ayrı satırda (ck-durum__kod); "dismissed:" öneki ve geçersiz kod yazılmaz
  function kodGecerli(kod) {
    var k = String(kod || '');
    if (k.indexOf(KALDIR_ONEK) === 0) k = k.slice(KALDIR_ONEK.length);
    return /^[a-z0-9_:]{1,80}$/i.test(k) ? k : '';
  }
  function kodSatiri(kod) {
    var k = kodGecerli(kod);
    return k ? h('p', { class: 'ck-durum__kod', text: L('Kod: ', 'Code: ') + k }) : null;
  }
  // ykux9 inceleme 1: kod satırı çizilen kutuda metin kodu parantezle bir daha yazmaz ("(Instagram kodu …)", "Bilinmeyen hata (x)");
  // kod satırı çizilemiyorsa (tanınmayan biçim) kod metinde kalır
  function kutuHata(kod) { return sonHata(kod, !!kodGecerli(kod)); }
  // ykux10 inceleme 3: kalıntı kutusunda neden yeniden deneme sözü olmadan ("…; sonra yeniden denenir." → "….")
  function nedenKisa(kod) {
    return kutuHata(kod).replace(/; (?:(?:sonra|bir saat sonra|baştan) )?yeniden denenir\.$/, '.').replace(/; it will be retried(?: later| in an hour| from the start)?\.$/, '.');
  }
  function yenileDugmesi() {
    var b = h('button', { type: 'button', class: 'btn btn-cizgi', 'data-kq-yenile': '', 'data-odak-anahtar': 'kq-yenile', text: L('Yenile', 'Refresh') });
    b.addEventListener('click', function () { if (b.getAttribute('aria-busy') !== 'true') sessizTazele(true, b); });
    return b;
  }

  function onizleme(j) {
    var lim = LIMITS[j.platform] || 3000, n = uzunluk(j.body);
    var ust = h('div', { class: 'kq-kimlik' }, [
      h('span', { class: 'kq-avatar', 'aria-hidden': 'true' }, kanalIkon(j.platform)),
      h('span', { class: 'kq-kimlik-ad' }, [hesapEl(j, isHesapAd(j), ''), h('span', { class: 'kq-kimlik-alt', text: KANAL[j.platform] })])
    ]);
    var govde = h('p', { class: 'kq-metin', text: j.body || '' });
    var kart;
    if (j.platform === 'instagram') {
      var bicim = igBicim(j), ogeler = igOgeler(j);
      var gorsel;
      if (bicim === 'carousel' && ogeler.length) {
        // Karusel: öğeler sırasıyla, her biri türü + bağlantısıyla
        var liste = h('ol', { class: 'kq-karusel-liste' });
        ogeler.forEach(function (u) {
          liste.appendChild(h('li', null, [h('span', { class: 'kq-gorsel-et', text: igTurAd(j, turTahmin(u)) }), h('span', { class: 'kq-gorsel-url', text: u })]));
        });
        gorsel = h('div', { class: 'kq-gorsel kq-gorsel-karusel' }, [h('span', { class: 'kq-gorsel-et', text: igBicimAd(j) }), liste]);
      } else {
        gorsel = j.media_url
          ? h('div', { class: 'kq-gorsel' + (isTur(j) === 'video' ? ' kq-gorsel-video' : '') + (bicim === 'story' ? ' kq-gorsel-hikaye' : '') }, [h('span', { class: 'kq-gorsel-et', text: igTurAd(j, isTur(j)) }), h('span', { class: 'kq-gorsel-url', text: j.media_url })])
          : h('div', { class: 'kq-gorsel kq-gorsel-yok' }, h('span', { class: 'rozet rozet-uyari', text: L('Görsel ya da video gerekli', 'Image or video required') }));
      }
      var bicimSatir = h('p', { class: 'kq-tt-ozet kq-ig-bicim' }, [h('span', { text: L('Biçim: ', 'Format: ') + igBicimAd(j) })]);
      // Hikâye'de metin paylaşılmaz: önizlemede metin yerine not
      kart = bicim === 'story'
        ? h('div', { class: 'kq-onizleme kq-ig' }, [ust, gorsel, bicimSatir, h('p', { class: 'ipucu', text: L('Hikâyede metin paylaşılmaz; yalnız görsel ya da video görünür.', 'Story text is not posted; only the image or video is shown.') })])
        : h('div', { class: 'kq-onizleme kq-ig' }, [ust, gorsel, govde, bicimSatir]);
    } else if (j.platform === 'tiktok') {
      // TikTok: dikey video alanı + açıklama + paylaşım ayarı özeti
      var tto = ttAyar(j);
      // TikTok kuralı: kullanıcı yayınlanacak videoyu onaydan önce görebilmeli; yalnız üst veri yüklenir, oynatınca iner
      var video = j.media_url && /^https:\/\//.test(j.media_url)
        ? h('div', { class: 'kq-gorsel kq-gorsel-video kq-tt-video' }, [
          h('video', { class: 'kq-tt-oynat', src: j.media_url, controls: true, preload: 'metadata', playsinline: true, 'aria-label': L('Yayınlanacak video', 'Video to be posted') }),
          h('span', { class: 'kq-gorsel-url', text: j.media_url })
        ])
        : h('div', { class: 'kq-gorsel kq-gorsel-yok kq-tt-video' }, h('span', { class: 'rozet rozet-uyari', text: L('Video gerekli', 'Video required') }));
      var ozet = h('p', { class: 'kq-tt-ozet' }, [
        TT_GIZLILIK[tto.privacy_level]
          ? h('span', { text: L('Görünürlük: ', 'Visibility: ') + TT_GIZLILIK[tto.privacy_level] })
          : h('span', { class: 'rozet rozet-uyari', text: L('Görünürlük seçilmedi', 'Visibility not chosen') })
      ]);
      kart = h('div', { class: 'kq-onizleme kq-tt' }, [ust, video, govde, ozet]);
    } else if (j.platform === 'youtube') {
      // YouTube (Shorts): dikey video + başlık + açıklama (gönderi metni) + ayar özeti
      var yto = ttAyar(j);
      var ytVideo = j.media_url && /^https:\/\//.test(j.media_url)
        ? h('div', { class: 'kq-gorsel kq-gorsel-video kq-tt-video' }, [
          h('video', { class: 'kq-tt-oynat', src: j.media_url, controls: true, preload: 'metadata', playsinline: true, 'aria-label': L('Yüklenecek video', 'Video to be uploaded') }),
          h('span', { class: 'kq-gorsel-url', text: j.media_url })
        ])
        : h('div', { class: 'kq-gorsel kq-gorsel-yok kq-tt-video' }, h('span', { class: 'rozet rozet-uyari', text: L('Video gerekli', 'Video required') }));
      var ytBas = yto.title ? h('p', { class: 'kq-kalin', text: String(yto.title) }) : h('p', null, h('span', { class: 'rozet rozet-uyari', text: L('Başlık yok', 'No title') }));
      var ytOzet = h('p', { class: 'kq-tt-ozet' }, [
        h('span', { text: L('Görünürlük: ', 'Visibility: ') + (YT_GIZLILIK[yto.privacy_status] || YT_GIZLILIK.public) }),
        ' · ',
        typeof yto.made_for_kids === 'boolean'
          ? h('span', { text: L('Çocuklara özel: ', 'Made for kids: ') + ytCocukAd(yto.made_for_kids) })
          : h('span', { class: 'rozet rozet-uyari', text: L('Çocuklara özel seçilmedi', 'Made for kids not chosen') })
      ]);
      kart = h('div', { class: 'kq-onizleme kq-tt kq-yt' }, [ust, ytVideo, ytBas, govde, ytOzet]);
    } else {
      // LinkedIn: biçim adı + medya (çoklu görselde sıralı liste, belge/videoda başlık)
      var lb = liBicim(j), lo = ttAyar(j), liMedya = null;
      if (lb === 'multi_image' && igOgeler(j).length) {
        var liListe = h('ol', { class: 'kq-karusel-liste' });
        igOgeler(j).forEach(function (u) { liListe.appendChild(h('li', null, [h('span', { class: 'kq-gorsel-et', text: TUR_AD.image }), h('span', { class: 'kq-gorsel-url', text: u })])); });
        liMedya = h('div', { class: 'kq-gorsel kq-gorsel-karusel' }, [h('span', { class: 'kq-gorsel-et', text: liBicimAd(j) }), liListe]);
      } else if (j.media_url && lb !== 'yok') {
        liMedya = h('div', { class: 'kq-gorsel kq-gorsel-genis' + (lb === 'video' ? ' kq-gorsel-video' : '') }, [h('span', { class: 'kq-gorsel-et', text: LI_BICIM_AD[lb] }), h('span', { class: 'kq-gorsel-url', text: j.media_url })]);
      }
      // Biçimsiz eski iş: bağlantı saklı ama gönderilmez; medyayla paylaşmak için düzenleyip Medya türü seçilmeli
      else if (j.media_url) liMedya = h('p', { class: 'ipucu', text: L('Bu işte medya türü seçili değil; gönderi yalnız metinle yayınlanır. Medyayla paylaşmak için düzenle ve Medya türü seç.', 'No media type is set on this job, so the post goes out with text only. To post with media, edit it and choose a media type.') });
      var liBas = (lb === 'document' || lb === 'video') && typeof lo.title === 'string' && lo.title ? h('p', { class: 'kq-kalin', text: lo.title }) : null;
      var liSatir = h('p', { class: 'kq-tt-ozet kq-li-bicim' }, [h('span', { text: L('Medya türü: ', 'Media type: ') + liBicimAd(j) })]);
      kart = h('div', { class: 'kq-onizleme kq-li' }, [ust, govde, liBas, liMedya, liSatir]);
    }
    return h('section', { class: 'sheet kq-onizleme-kap', 'aria-labelledby': 'kq-oniz-b' }, [
      h('h3', { id: 'kq-oniz-b', text: L('Önizleme', 'Preview') }),
      kart,
      h('p', { class: 'kq-sayac' + (n > lim ? ' kq-asim' : ''), text: n + ' / ' + lim + L(' karakter', ' characters') }),
      h('p', { class: 'ipucu', text: j.platform === 'youtube'
        ? L('Önizleme yaklaşıktır. Gönderi metni videonun açıklaması olur. Videoyu onaylamadan önce buradan oynatıp kontrol et; açılmıyorsa bağlantının herkese açık olduğunu kontrol et.', 'The preview is approximate. The post text becomes the video description. Play the video here to check it before approving; if it does not open, check that the link is public.')
        : j.platform === 'tiktok'
        ? L('Önizleme yaklaşıktır; TikTok metni farklı kesebilir. Videoyu onaylamadan önce buradan oynatıp kontrol et; açılmıyorsa bağlantının herkese açık olduğunu kontrol et.', 'The preview is approximate; TikTok may cut the text differently. Play the video here to check it before approving; if it does not open, check that the link is public.')
        : L('Önizleme yaklaşıktır; ' + KANAL[j.platform] + ' metni farklı kesebilir. Görsel ya da video bu sayfada yüklenmez, yalnız bağlantısı gösterilir.', 'The preview is approximate; ' + KANAL[j.platform] + ' may cut the text differently. The image or video is not loaded on this page; only its link is shown.') })
    ]);
  }

  // Düğme sırası: boş kalırsa çizilmez (ör. metni boşalmış işte yalnız kopyala varsa)
  function dugmeSira(kids) {
    kids = kids.filter(function (k) { return k != null && k !== false; });
    return kids.length ? h('div', { class: 'kq-dugmeler' }, kids) : null;
  }
  function kopyalaDugmesi(j) {
    // ykux4: 90 günden eski biten işin metni sunucuda boşaltılır; boş metin kopyalanmaz, düğme çizilmez
    if (!metinVar(j)) return null;
    var not = h('p', { class: 'kq-kopya-not', role: 'status' });
    var bt = h('button', {
      type: 'button', class: 'btn btn-cizgi', text: L('Metni kopyala', 'Copy text'), onclick: function () {
        var bitir = function (ok) {
          not.textContent = ok ? L('Metin kopyalandı.', 'Text copied.') : L('Kopyalanamadı; önizlemedeki metni seçip elle kopyala.', 'Could not copy; select the text in the preview and copy it by hand.');
        };
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(j.body || '').then(function () { bitir(true); }, function () { bitir(false); });
          else bitir(false);
        } catch (e) { bitir(false); }
      }
    });
    return h('div', { class: 'kq-kopya' }, [bt, not]);
  }

  // ykux4 (A-7.2): düzenlenemeyen (iptal / başarısız) işin metni ve medyasıyla yeni gönderi formu. Bağlantı #yeni'ye gider; içerik
  // kopyaOn ile yalnız o geçişte taşınır (sayfa yenilenirse boş form). Kilitliyken yeni iş kapalı, metin yoksa düğme yok
  function yeniMetinle(j) {
    if (planKilitli() || !metinVar(j)) return null;
    return h('a', { class: 'btn btn-cizgi', href: lnk('yeni'), text: L('Bu metinle yeni gönderi', 'New post with this text'), onclick: function (e) {
      // yeni sekme / pencere (Ctrl, ⌘, Shift, orta tık) bu sekmede geçiş yapmaz: içerik taşınmaz, sonraki #yeni boş kalır
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return;
      var o = { kopya: j.id, platform: j.platform, body: j.body, media_url: j.media_url || '', media_type: j.media_type };
      if (j.platform === 'linkedin') o.li_bicim = liBicim(j);
      if (j.platform === 'instagram') o.bicim = igBicim(j);
      if (igOgeler(j).length) o.items = igOgeler(j).slice();
      var lb = ttAyar(j).title;
      if (j.platform === 'linkedin' && typeof lb === 'string') o.li_baslik = lb;
      kopyaOn = o;
    } });
  }

  // İptal / reddet / kuyruktan kaldır: onay grubu; Vazgeç odağı açan düğmeye geri verir.
  // kaldir (ykux4): başarısız işi kaldırma; başarıda listeye dönülür ve not orada okunur
  function iptalAkis(j, acKelime, soru, evet, surer, kaldir) {
    var kap = h('div', { class: 'kq-iptal' });
    var acan = h('button', { type: 'button', class: 'btn btn-cizgi kq-tehlike-cizgi', 'aria-expanded': 'false', text: acKelime });
    var hata = h('p', { class: 'alan-hata', role: 'alert' });
    var vazgec = h('button', { type: 'button', class: 'btn btn-cizgi', text: L('Vazgeç', 'Keep it') });
    var evetBtn = h('button', { type: 'button', class: 'btn btn-tehlike', text: evet });
    // ykux8: satır içi onay kit uyarı tonunda (O5 deseni aynı; amber yok)
    var grup = uyariKutu('uyari', soru, { a: { class: 'kq-iptal-onay', role: 'group', 'aria-label': acKelime, hidden: true }, ek: [h('div', { class: 'kq-dugmeler' }, [evetBtn, vazgec]), hata] });
    acan.addEventListener('click', function () {
      grup.hidden = false; acan.setAttribute('aria-expanded', 'true'); vazgec.focus();
      // Esc: Vazgeç yolu (kapatır, odak açan düğmeye döner)
      var O = window.ckOdak;
      if (O && O.aciklik) O.aciklik(acan, grup, { kapat: function () { if (!grup.hidden) vazgec.click(); } });
    });
    grup.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !grup.hidden && !(window.ckOdak && window.ckOdak.aciklik)) { e.preventDefault(); e.stopPropagation(); vazgec.click(); }
    });
    vazgec.addEventListener('click', function () { grup.hidden = true; acan.setAttribute('aria-expanded', 'false'); hata.textContent = ''; acan.focus(); });
    evetBtn.addEventListener('click', function () {
      if (evetBtn.getAttribute('aria-busy') === 'true') return;
      evetBtn.setAttribute('aria-busy', 'true');
      // Faz 12: istek sürerken durum duyurulur (Reddet yolunda "Reddediliyor…"); meşgul düğmenin etiketi DEĞİŞMEZ (Faz 4 K2,
      // genişlik oynamaz). Yanıt gelince duyuru boşalır: başarıda bekleyen not, hatada alan-hata (role=alert) konuşur
      duyur(surer || L('İptal ediliyor…', 'Cancelling…'));
      api('POST', '/publish/jobs/' + j.id + '/cancel', {}).then(function (res) {
        evetBtn.removeAttribute('aria-busy'); duyur('');
        if (res.data && res.data.ok) {
          var yj = res.data.job || {};
          if (kaldir) {
            // ykux4: sayfa eskiyken iş bu arada yeniden planlandıysa sunucu düz iptal yazar (dismissed yok); "kaldırıldı" denmez
            if (res.data.job && !kaldirildiMi(yj)) {
              bekleyenNot = { tur: 'uyari', metin: L('Bu gönderi bu arada yeniden planlanmıştı; planı iptal edildi, yayınlanmayacak.', 'This post had been scheduled again in the meantime; its schedule was cancelled and it will not be published.') };
              return yenile(j.id);
            }
            bekleyenNot = { tur: 'ok', bittiAc: true, metin: L('Kuyruktan kaldırıldı. Metnine “Yayınlanan ve iptal edilenler” bölümünden ulaşabilirsin.', 'Removed from the queue. You can still find its text under “Published and cancelled”.') };
            return git('liste');
          }
          // ykux4: sayfa eskiyken iş bu arada başarısız olduysa sunucu iptali kaldırma olarak yazar; düz "İptal edildi" denmez
          if (kaldirildiMi(yj)) {
            var neden = sonHata(yj.last_error);
            bekleyenNot = { tur: 'uyari', metin: L('Bu gönderi bu arada yayınlanamamıştı; kuyruktan kaldırıldı.', 'This post had failed to publish in the meantime; it was removed from the queue.') + (neden ? ' ' + L('Nedeni: ', 'Reason: ') + neden : '') };
            return yenile(j.id);
          }
          bekleyenNot = { tur: 'ok', metin: L('İptal edildi. Bu gönderi yayınlanmayacak.', 'Cancelled. This post will not be published.') };
          return yenile(j.id);
        }
        var kod = hataKodu(res);
        if (kod === 'not_ready' || kod === 'auth') return sayfaHata(res, tur);
        hata.textContent = hataMetni(kod, res && res.status);
      });
    });
    add(kap, [acan, grup]);
    return kap;
  }

  // Onay bloğu: kutu asla önceden işaretli değil; cümle seçilen zamana göre yeniden yazılır.
  // secenek.retry: yeniden dene (Hemen / Kayıtlı saat / Yeni gün ve saat); secenek.kontrol: kontrol cümlesi eklenir;
  // secenek.yan: onay düğmesinin yanına konacak ikincil düğme (ör. Düzenle)
  var onaySayac = 0;
  function onayBlok(j, secenek) {
    secenek = secenek || {};
    var no = ++onaySayac, onek = 'kq-onay' + no;
    var kayitli = msAl(j.run_at), now = simdi();
    var kayitliGecerli = isFinite(kayitli) && kayitli >= now - PAY_MS && kayitli <= now + MAX_GUN * GUN_MS;
    var secimler = [];
    if (secenek.retry) {
      if (kayitliGecerli && kayitli > now) secimler.push(['kayitli', L('Kayıtlı saatte', 'At the saved time') + ' (' + zamanMetni(kayitli) + ')']);
      secimler.push(['simdi', L('Hemen', 'Right away')]);
      secimler.push(['yeni', L('Yeni gün ve saat', 'New day and time')]);
    } else {
      secimler.push(kayitliGecerli ? ['kayitli', zamanMetni(kayitli)] : ['yeni', L('Yeni gün ve saat', 'New day and time')]);
      if (kayitliGecerli) secimler.push(['yeni', L('Başka gün ve saat', 'Another day and time')]);
    }
    var secili = secimler[0][0];
    // ykux14: hızlı çip alanları doldurunca cümle kesin zamanı yazar ve kutu boşalır (alan change'iyle aynı)
    var z = zamanAlanlari(onek, kayitliGecerli ? kayitli : NaN, { degisti: function () { degisti(); } });
    var kutu = h('input', { type: 'checkbox', id: onek + '-k', class: 'kq-onay-kutu' });
    // ykux8 (A-5.3): kit ck-onay; satırın tamamı tıklanır, cümle düğmenin açıklaması (aria-describedby)
    var cumle = h('span', { class: 'kq-cumle', id: onek + '-c' });
    // ykux8 inceleme 1: kit aria-disabled düğmedeki tıklamayı yakalama aşamasında durdurur (bilesenler.md); pasifliğin nedeni basınca
    // değil, düğmenin altında görünür ipucuyla söylenir ve düğmenin açıklamasına (aria-describedby) bağlanır
    var neden = h('p', { class: 'ipucu kq-onay-neden', id: onek + '-n', text: L('Onaylamak için önce kutuyu işaretle.', 'Tick the box above to approve.') });
    // TikTok (Direct Post arayüz kuralları): onaydan önce paylaşılacak hesap (@kullanıcı), seçilen ayarların özeti ve
    // Müzik Kullanım / Markalı İçerik rızası görünür; hesap okunamazsa ya da seçilen görünürlük artık yoksa onay kilitli.
    var tt = j.platform === 'tiktok', ttHesap = '', ttHazir = !tt;
    var ttBilgi = tt ? h('div', { class: 'kq-tt-onay', id: onek + '-tt', 'aria-live': 'polite' }) : null;
    // YouTube: onaydan önce başlık, görünürlük ve çocuklara özel beyanı görünür (ayarlar onay özetine dahil)
    var yt = j.platform === 'youtube';
    if (yt) {
      var yo = ttAyar(j);
      ttBilgi = h('div', { class: 'kq-tt-onay' }, h('ul', { class: 'kq-tt-ozet-liste' }, [
        h('li', { text: L('Başlık: ', 'Title: ') + (yo.title ? String(yo.title) : L('yok', 'none')) }),
        h('li', { text: L('Görünürlük: ', 'Visibility: ') + (YT_GIZLILIK[yo.privacy_status] || YT_GIZLILIK.public) }),
        h('li', { text: L('Çocuklara özel: ', 'Made for kids: ') + ytCocukAd(yo.made_for_kids) })
      ]));
    }
    function ttOzet() {
      var o = ttAyar(j), izin = [];
      if (o.disable_comment === false) izin.push(L('yorum', 'comments'));
      if (o.disable_duet === false) izin.push('Duet');
      if (o.disable_stitch === false) izin.push('Stitch');
      var et = [];
      if (o.brand_organic_toggle) et.push(L('Tanıtım içeriği', 'Promotional content'));
      if (o.brand_content_toggle) et.push(L('Ücretli ortaklık', 'Paid partnership'));
      if (o.is_aigc) et.push(L('Yapay zekâ ile üretildi', 'AI-generated'));
      return h('ul', { class: 'kq-tt-ozet-liste' }, [
        h('li', { text: L('Görünürlük: ', 'Visibility: ') + (TT_GIZLILIK[o.privacy_level] || L('seçilmedi', 'not chosen')) }),
        h('li', { text: L('İzin verilenler: ', 'Allowed: ') + (izin.length ? izin.join(', ') : L('yok', 'none')) }),
        h('li', { text: L('Etiketler: ', 'Labels: ') + (et.length ? et.join(', ') : L('yok', 'none')) })
      ]);
    }
    function ttRizaEl() {
      var o = ttAyar(j);
      var muzik = h('a', { href: 'https://www.tiktok.com/legal/page/global/music-usage-confirmation/en', target: '_blank', rel: 'noopener', text: L('Müzik Kullanım Onayı', 'Music Usage Confirmation') });
      var bc = o.brand_content_toggle ? h('a', { href: 'https://www.tiktok.com/legal/page/global/bc-policy/en', target: '_blank', rel: 'noopener', text: L('Markalı İçerik Politikası', 'Branded Content Policy') }) : null;
      return h('p', { class: 'ipucu kq-tt-riza' }, EN
        ? ['By approving, you agree to TikTok\'s ', bc, bc ? ' and ' : null, muzik, '.']
        : ['Onaylayarak TikTok\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.']);
    }
    function ttKilitle(metin, ek) {
      ttHazir = false;
      dugmeDurum();
      bosalt(ttBilgi);
      add(ttBilgi, uyariKutu('uyari', [metin, ek ? ' ' : null, ek || null]));
    }
    function ttOku() {
      bosalt(ttBilgi);
      ttHazir = false;
      dugmeDurum();
      ttBilgi.appendChild(h('p', { class: 'ipucu', text: L('TikTok hesabı okunuyor…', 'Reading the TikTok account…') }));
      api('GET', '/publish/tiktok/creator').then(function (res) {
        var d = res.data;
        if (!d || !d.ok || !d.creator) {
          var kod = hataKodu(res);
          if (kod === 'not_ready' || kod === 'auth') return ttKilitle(hataMetni(kod));
          var bag = kod === 'not_found' || kod === 'not_connected' || kod === 'reconnect_required';
          return ttKilitle(bag ? hataMetni(kod === 'reconnect_required' ? kod : 'not_connected')
            : kod === 'tt_cannot_post_now' ? hataMetni(kod)
            : L('TikTok hesap bilgisi alınamadı; hesap okunmadan onaylanamaz.', 'The TikTok account details could not be loaded; the post cannot be approved until they are.'),
            bag ? bagLink('Bağlı hesaplar', 'Connected accounts')
              : h('button', { type: 'button', class: 'btn btn-metin', text: L('Yeniden dene', 'Try again'), onclick: ttOku }));
        }
        var cr = d.creator, o = ttAyar(j);
        ttHesap = String(cr.username || cr.nickname || '');
        var liste = Array.isArray(d.privacy_options) ? d.privacy_options : [];
        var mx = Number(d.max_duration_sec), sure = Number(o.duration_sec);
        if (liste.indexOf(o.privacy_level) < 0) {
          ttKilitle(sonHata('tt_privacy_unavailable'), h('a', { href: lnk('duzenle=' + j.id), text: L('Düzenle', 'Edit') }));
        } else if (mx > 0 && sure > mx) {
          ttKilitle(L('Video ' + Math.round(sure) + ' saniye; bu TikTok hesabı en çok ' + mx + ' saniyelik video paylaşabilir.', 'The video is ' + Math.round(sure) + ' seconds; this TikTok account can post videos up to ' + mx + ' seconds.'), h('a', { href: lnk('duzenle=' + j.id), text: L('Düzenle', 'Edit') }));
        } else {
          ttHazir = true;
          dugmeDurum();
          bosalt(ttBilgi);
        }
        ttBilgi.insertBefore(h('p', { class: 'kq-tt-hesap' }, [L('Paylaşılacak TikTok hesabı: ', 'Posting to TikTok account: '), h('strong', { text: String(cr.nickname || cr.username || '') }), cr.username ? ' (@' + cr.username + ')' : '']), ttBilgi.firstChild);
        ttBilgi.appendChild(ttOzet());
        ttBilgi.appendChild(ttRizaEl());
        degisti();
      });
    }
    function hedefMs() {
      if (secili === 'kayitli') return kayitli;
      if (secili === 'simdi') return null;
      var g = z.gun.value, s = z.saat.value;
      return /^\d{4}-\d{2}-\d{2}$/.test(g) && /^\d{2}:\d{2}$/.test(s) ? yerelMs(g, s) : NaN;
    }
    function cumleYaz() {
      var ms = hedefMs(), k = KANAL[j.platform];
      var on = secenek.kontrol ? L('Gönderinin ' + KANAL_DA[j.platform] + ' yayında olmadığını kontrol ettim. ', 'I checked that the post is not live on ' + k + '. ') : '';
      var zm;
      if (ms === null) zm = L('hemen', 'right away');
      else if (!isFinite(ms)) zm = L('seçeceğim gün ve saatte (İstanbul)', 'on the day and time I pick (Istanbul)');
      else zm = onayZamani(ms);
      var hs = ttHesap ? ' (@' + ttHesap.replace(/^@/, '') + ')' : '';
      cumle.textContent = on + (tt
        ? (EN ? 'I approve posting this video on the TikTok account' + hs + ' ' + zm + '.' : 'Bu videonun TikTok hesabında' + hs + ' ' + zm + ' paylaşılmasını onaylıyorum.')
        : yt ? (EN ? 'I approve uploading this video to the YouTube channel ' + zm + '.' : 'Bu videonun YouTube kanalına ' + zm + ' yüklenmesini onaylıyorum.')
        : (EN ? 'I approve publishing this text on the ' + k + ' account ' + zm + '.' : 'Bu metnin ' + k + ' hesabında ' + zm + ' yayınlanmasını onaylıyorum.'));
    }
    function degisti() { kutu.checked = false; cumleYaz(); dugmeDurum(); }
    // ykux8 (A-5.3): kutu işaretlenmeden (ya da TikTok hesabı okunmadan) düğme aria-disabled; odaklanabilir kalır, nedeni görünür.
    // aria-disabled düğme birincil sayılmaz (panel.js): kutu işaretlenene dek sayfada dolgulu vurgu yok.
    // Neden: hesap okunmadıysa TikTok bilgi alanı (kilit notu orada), okunduysa kutu boşken ipucu; ikisi aynı anda görünmez.
    function dugmeDurum() {
      if (!btn) return;
      var acik = kutu.checked && ttHazir;
      if (acik) btn.removeAttribute('aria-disabled'); else btn.setAttribute('aria-disabled', 'true');
      neden.hidden = !ttHazir || kutu.checked;
      btn.setAttribute('aria-describedby', onek + '-c' + (acik ? '' : ttHazir ? ' ' + onek + '-n' : ' ' + onek + '-tt'));
    }
    var kap = h('div', { class: 'kq-onay' });
    if (secimler.length > 1) {
      var sira = h('div', { class: 'secim-sira' });
      secimler.forEach(function (sc) {
        var id = onek + '-' + sc[0];
        sira.appendChild(h('span', { class: 'secim' }, [h('input', { type: 'radio', name: onek + '-z', id: id, value: sc[0], checked: sc[0] === secili }), h('label', { for: id, text: sc[1] })]));
      });
      sira.addEventListener('change', function (e) {
        if (!e.target || e.target.type !== 'radio') return;
        secili = e.target.value; z.kap.hidden = secili !== 'yeni'; degisti();
      });
      kap.appendChild(h('fieldset', { class: 'secim-grup' }, [h('legend', { text: L('Ne zaman?', 'When?') }), sira]));
    }
    z.kap.hidden = secili !== 'yeni';
    [z.gun, z.saat].forEach(function (e) { e.addEventListener('change', degisti); });
    if (ttBilgi) kap.appendChild(ttBilgi);
    kap.appendChild(z.kap);
    kap.appendChild(h('label', { class: 'ck-onay kq-onay-sira', for: onek + '-k' }, [kutu, cumle]));
    kutu.addEventListener('change', dugmeDurum);
    var btn = h('button', { type: 'button', class: 'btn btn-ana', 'aria-disabled': 'true', text: secenek.retry ? L('Onayla ve yeniden dene', 'Approve and retry') : L('Onayla ve planla', 'Approve and schedule') });
    var sonuc = h('div', { class: 'kq-onay-sonuc' });
    kap.appendChild(h('div', { class: 'kq-dugmeler' }, [btn, secenek.yan || null]));
    kap.appendChild(neden);
    kap.appendChild(sonuc);
    cumleYaz();
    dugmeDurum();
    if (tt) ttOku();
    btn.addEventListener('click', function () {
      // kit pasif (aria-disabled) tıklamayı zaten durdurur; kit yüklenmediyse de kutu boşken ya da hesap okunmadan istek gitmez
      if (btn.getAttribute('aria-busy') === 'true' || !kutu.checked || !ttHazir) return;
      bosalt(sonuc);
      var govde = {};
      if (secili === 'yeni') {
        var ms = zamanDogrula(z.gun, z.saat, z.hata, true);
        if (ms === false || ms == null) return;
        govde.run_at = ist(ms).gun + 'T' + ist(ms).saat + ':00+03:00';
      } else if (secili === 'simdi') {
        govde.run_at = isoAl(simdi());
      }
      // hesap-2: ekranda görünen işin özeti ve saati; başka ekranda değiştiyse sunucu 409 changed döner (eski sunucuda ozet yok, alan gitmez)
      if (j.ozet) govde.gorulen = { ozet: j.ozet, run_at: j.run_at || null };
      btn.setAttribute('aria-busy', 'true');
      api('POST', '/publish/jobs/' + j.id + (secenek.retry ? '/retry' : '/approve'), govde).then(function (res) {
        btn.removeAttribute('aria-busy');
        if (res.data && res.data.ok && res.data.job) {
          var ms2 = msAl(res.data.job.run_at);
          // ykux1 (D-1.6): saati 5 dk içindeyse (Hemen dahil) cron aralığı söylenir; sayfa kendini günceller (sessiz tazeleme)
          bekleyenNot = { tur: 'ok', metin: isFinite(ms2) && ms2 <= simdi() + PAY_MS
            ? L('Onaylandı. Birkaç dakika içinde yayınlanır; bu sayfa kendini günceller.', 'Approved. It will be published within a few minutes; this page updates itself.')
            : L('Onaylandı. Gönderi ', 'Approved. The post is scheduled for ') + zamanMetni(ms2) + L(' (İstanbul) için planlandı.', ' (Istanbul).') };
          return yenile(j.id);
        }
        var kod = hataKodu(res);
        if (kod === 'not_ready' || kod === 'auth') return sayfaHata(res, tur);
        // hesap-2: güncel hâl yeniden çizilir (onay kutusu boş), odak nottadır
        if (kod === 'changed') { bekleyenNot = { tur: 'uyari', metin: hataMetni(kod) }; return yenile(j.id); }
        // Yüklenen dosyalar ~7 gün saklanır: worker uzak tarihi run_at + max_days ile reddeder (yalnız sayı okunur)
        var gunS = kod === 'run_at' && res.data ? Math.floor(Number(res.data.max_days)) : 0;
        var p = uyariKutu('hata', [gunS > 0 && gunS < 100
          ? L('Yüklenen dosyalar ' + gunS + ' gün saklanır; bu gönderi en geç ' + gunS + ' gün sonrasına planlanabilir. Daha yakın bir gün seç.', 'Uploaded files are kept for ' + gunS + ' days; this post can be scheduled at most ' + gunS + ' days ahead. Pick an earlier day.')
          : hataMetni(kod)], { a: { tabindex: '-1' } });
        var pm = p.querySelector('.ck-uyari__metin');
        if (kod === 'not_connected') add(pm, [' ', bagLink('Hesap bağla', 'Connect account')]);
        if (kod === 'plan_required') { planKilitYaz(res); add(pm, [' ', planBag()]); } // ykux2: plan bu arada düştü
        if (kod === 'state') add(pm, [' ', h('button', { type: 'button', class: 'btn btn-cizgi btn-kucuk', text: L('Yenile', 'Refresh'), onclick: function () { yenile(j.id); } })]);
        if (kod === 'media_url' || kod === 'media_type' || /^li_/.test(kod)) add(pm, [' ', h('a', { href: lnk('duzenle=' + j.id), text: L('Düzenle', 'Edit') })]);
        if (kod === 'run_at' && secili !== 'yeni') {
          var yeniRadyo = kap.querySelector('input[value="yeni"]');
          if (yeniRadyo) { yeniRadyo.checked = true; secili = 'yeni'; z.kap.hidden = false; degisti(); }
        }
        sonuc.appendChild(p);
        odakla(p);
      });
    });
    return kap;
  }

  // o.sessiz (ykux1): yerinde çizim — odak ve yükleme işaretine dokunulmaz (yerindeCiz yönetir)
  function ayrintiGoster(j, events, o) {
    var sessiz = !!(o && o.sessiz);
    // ykux9: yerinde çizimde açılmış "Teknik ayrıntılar" kapanmaz
    var teknikAcik = sessiz && !!kok.querySelector('details.kq-teknik[open]');
    bosalt(kok);
    var ms = isMs(j), kanal = KANAL[j.platform] || j.platform, gd = gorunenDurum(j, simdi());
    kok.appendChild(h('p', { class: 'kq-geri' }, h('a', { href: lnk('liste'), 'data-odak-anahtar': 'kq-geri', text: L('← Kuyruğa dön', '← Back to the queue') })));
    // ykux14 (A-5.4): tarihsiz taslağın başlığı "Taslak · tarih seçilmedi" ("Tarih yok" yerine); durum başlıkta yazdığı için dar ekran rozeti çizilmez
    var tarihsizTaslak = j.state === 'taslak' && !isFinite(ms);
    var basZaman = tarihsizTaslak ? h('span', { text: L('Taslak · tarih seçilmedi', 'Draft · no date chosen') }) : zamanEl(ms, zamanMetni(ms));
    var b = h('h2', { tabindex: '-1', class: 'kq-h2' }, [(j.platform === 'instagram' ? L('Instagram gönderisi', 'Instagram post') : j.platform === 'tiktok' ? L('TikTok gönderisi', 'TikTok post') : j.platform === 'youtube' ? L('YouTube gönderisi', 'YouTube post') : L('LinkedIn gönderisi', 'LinkedIn post')), h('span', { class: 'kq-h2-ayrac', text: ' · ' }),
      basZaman]);
    // ykux9 (A-4.2): başlık rozeti yalnız dar ekranda görünür (kq-bas-rozet); geniş ekranda durum eylem kartının başında
    function basRozetYap() { var r = durumRozet(j); if (r) r.classList.add('kq-bas-rozet'); return r; }
    var basRozet = tarihsizTaslak ? null : basRozetYap();
    var basSon = h('span', { class: 'kq-satir-son' }, [ornekRozet(), basRozet]);
    kok.appendChild(h('div', { class: 'kq-ayrinti-bas' }, [b, basSon]));
    var not = null, notOnaya = false;
    if (bekleyenNot) {
      not = uyariKutu(bekleyenNot.tur, bekleyenNot.metin, { a: { tabindex: '-1' } });
      notOnaya = !!bekleyenNot.onaya;
      bekleyenNot = null;
      kok.appendChild(not);
    }

    // Eylemler. ykux8 (A-4.3): eylem isteyen durumda "Sıradaki adım"; bekleyen ve biten durumda "Durum". Biten işte kart vurgusuz.
    // ykux9 (ykux8 inceleme 6): saati geçmiş planlı iş (Sırada / Yeniden denenecek + gecikti) bağlantı kontrolü istediği için "Sıradaki adım"
    // ykux7: kira engeli (held: hesap bağlı değil, izin yok, kesici) de eylem ister
    var adimMi = !!EYLEM_ISTER[j.state] || (j.state === 'planlandi' && (gd.gecikti || !!heldEngel(j, gd))), bittiMi = !!BITTI[j.state];
    var eylem = h('section', { class: 'sheet kq-eylem' + (bittiMi ? ' kq-eylem-sakin' : ''), 'aria-labelledby': 'kq-eylem-b' }, [h('h3', { id: 'kq-eylem-b', text: adimMi ? L('Sıradaki adım', 'Next step') : L('Durum', 'Status') })]);
    // ykux9 (A-4.2): durum başlığı h3'ün hemen altında; cümlesi dallarda belirlenir (basCumle, basSessiz). hataGosterildi: son hata
    // eylem kartında bir kutuda okunduysa Teknik ayrıntılar'da tekrar yazılmaz (A-8.2: hata metni kutu + Geçmiş)
    var basCumle = null, basSessiz = false, hataGosterildi = false;
    var tiktok = j.platform === 'tiktok', youtube = j.platform === 'youtube';
    var igGorselsiz = (j.platform === 'instagram' || tiktok || youtube) && !j.media_url;
    // TikTok: görünürlük (privacy_level) seçilmeden onaylanamaz; varsayılan yok
    var ttAyarsiz = tiktok && !TT_GIZLILIK[ttAyar(j).privacy_level];
    // YouTube: başlık ve çocuklara özel beyanı olmadan onaylanamaz
    var ytAyarsiz = youtube && !ytHazir(j);
    var medyaGerekMetni = tiktok
      ? L('TikTok için önce video bağlantısı ekle (Düzenle).', 'Add a video link first for TikTok (Edit).')
      : youtube ? L('YouTube için önce video bağlantısı ekle (Düzenle).', 'Add a video link first for YouTube (Edit).')
      : L('Instagram için önce görsel ya da video bağlantısı ekle (Düzenle).', 'Add an image or video link first for Instagram (Edit).');
    var duzenleLink = function (metin) { return h('a', { class: 'btn btn-cizgi', href: lnk('duzenle=' + j.id), text: metin || L('Düzenle', 'Edit') }); };
    var kilit = planKilitli(); // ykux2: gönderme, onay ve yeniden deneme kapalı; düzenleme, iptal, işaretleme açık
    if (j.state === 'taslak') {
      // ykux2: kilitliyken gönderme kapalı; "Gönderdiğinde…" cümlesi kapalı eylemi önermesin diye çizilmez. ykux9: durum adı başlıkta, cümle onun altında
      basCumle = kilit ? L('Henüz onaya gönderilmedi.', 'Not sent for approval yet.')
        : L('Henüz onaya gönderilmedi. Gönderdiğinde onayını bekler; onaylamadan yayınlanmaz.', 'Not sent for approval yet. Once sent it waits for your approval; it is not published without it.');
      var gHata = h('p', { class: 'alan-hata', id: 'kq-gonder-h', role: 'alert' });
      var gonder = h('button', { type: 'button', class: 'btn btn-ana', 'aria-disabled': igGorselsiz ? 'true' : null, 'aria-describedby': igGorselsiz ? 'kq-gonder-h' : null, text: L('Onaya gönder', 'Send for approval') });
      if (igGorselsiz) gHata.textContent = medyaGerekMetni;
      /* ykux14 (A-5.4): tarihsiz taslakta gün ve saat (hızlı çiplerle) eylem kartında; "Onaya gönder" önce zamanı kaydeder (PUT yalnız run_at),
         sonra gönderir. Formdaki kural: onaya göndermek için gün ve saat gerekli. Kilitliyken ya da medyası eksikken alan çıkmaz */
      var zt = tarihsizTaslak && !kilit && !igGorselsiz ? zamanAlanlari('kq-gonder', NaN) : null;
      function gonderAt() {
        return api('POST', '/publish/jobs/' + j.id + '/submit', {});
      }
      function basZamanYaz(zms) {
        var yeni = zamanEl(zms, zamanMetni(zms));
        b.insertBefore(yeni, basZaman); b.removeChild(basZaman); basZaman = yeni;
        if (!basSon.querySelector('.kq-bas-rozet')) add(basSon, [basRozetYap()]);
      }
      gonder.addEventListener('click', function () {
        if (gonder.getAttribute('aria-disabled') === 'true') { gHata.textContent = ''; setTimeout(function () { gHata.textContent = medyaGerekMetni; }, 30); return; }
        if (gonder.getAttribute('aria-busy') === 'true') return;
        var zms = zt ? zamanDogrula(zt.gun, zt.saat, zt.hata, true) : null;
        if (zms === false) return;
        gHata.textContent = '';
        gonder.setAttribute('aria-busy', 'true');
        // ykux14 (inceleme 9): zaman kaydedilip gönderim düşerse başlık yerinde kayıtlı zamanı yazar (sayfa yenilenmeden; hata metni kalır)
        var zamanKaydi = false;
        (zt ? api('PUT', '/publish/jobs/' + j.id, { run_at: ist(zms).gun + 'T' + ist(zms).saat + ':00+03:00' }).then(function (r) { if (r.data && r.data.ok) { zamanKaydi = true; return gonderAt(); } return r; }) : gonderAt()).then(function (res) {
          gonder.removeAttribute('aria-busy');
          if (zamanKaydi && !(res.data && res.data.ok) && basZaman.parentNode === b) basZamanYaz(zms);
          if (res.data && res.data.ok) { bekleyenNot = { tur: 'ok', onaya: true, metin: L('Onaya gönderildi. Şimdi onaylayabilirsin.', 'Sent for approval. You can approve it now.') }; return yenile(j.id); }
          var kod = hataKodu(res);
          if (kod === 'not_ready' || kod === 'auth') return sayfaHata(res, tur);
          if (zt && kod === 'run_at') { zt.gun.setAttribute('aria-invalid', 'true'); zt.hata.textContent = hataMetni(kod, res && res.status); zt.gun.focus(); return; }
          gHata.textContent = hataMetni(kod, res && res.status);
          if (kod === 'plan_required') { planKilitYaz(res); add(gHata, [' ', planBag()]); }
        });
      });
      var ztGrup = zt ? h('fieldset', { class: 'secim-grup kq-zaman-grup kq-gonder-zaman' }, [
        h('legend', { text: L('Ne zaman yayınlansın?', 'When should it be published?') }),
        h('p', { class: 'ipucu', text: L('Onaya göndermek için gün ve saat gerekli.', 'A day and time are needed to send for approval.') }),
        zt.kap
      ]) : null;
      // ykux2 (O7): kilitliyken "Onaya gönder" yerine kilit kutusu; Düzenle ve iptal açık
      add(eylem, [kilit ? planKilitUyari() : null, ztGrup, h('div', { class: 'kq-dugmeler' }, [kilit ? null : gonder, duzenleLink()]), kilit ? null : gHata,
        iptalAkis(j, L('Taslağı iptal et', 'Cancel draft'), L('Bu taslak iptal edilsin mi? Geri alınamaz.', 'Cancel this draft? This cannot be undone.'), L('İptal et', 'Cancel draft'))]);
    } else if (j.state === 'onay_bekliyor') {
      if (j.last_error === 'account_changed') { eylem.appendChild(uyariKutu('uyari', sonHata('account_changed') + (kilit ? '' : ' ' + L('Yeniden onayla.', 'Approve again.')))); hataGosterildi = true; }
      // ykux2: cron'un düşürdüğü işte not aynı; kilitliyken sonuna "Planları gör" eklenir ve ayrı kilit kutusu çizilmez (tek mesaj)
      var planNotu = j.last_error === 'plan_required';
      if (planNotu) { eylem.appendChild(uyariKutu('uyari', [sonHata('plan_required') + ' ' + L('Pro plana geçince yeniden onayla.', 'Approve again after you move to Pro.'), kilit ? ' ' : null, kilit ? planBag() : null])); hataGosterildi = true; }
      // ykux9: "Onayını bekliyor." durum başlığında; kilitliyken cümle yok (kilit kutusu anlatır)
      if (!kilit) basCumle = L('Onaylarsan seçilen saatte yayınlanır; onaylamazsan hiçbir şey yayınlanmaz.', 'If you approve, it is published at the chosen time; otherwise nothing is published.');
      if (kilit) {
        add(eylem, [planNotu ? null : planKilitUyari(), h('div', { class: 'kq-dugmeler' }, duzenleLink())]);
      } else if (igGorselsiz) {
        add(eylem, [uyariKutu('uyari', tiktok
          ? L('TikTok için video bağlantısı gerekli. Önce gönderiyi düzenle.', 'TikTok needs a video link. Edit the post first.')
          : youtube ? L('YouTube için video bağlantısı gerekli. Önce gönderiyi düzenle.', 'YouTube needs a video link. Edit the post first.')
          : L('Instagram için görsel ya da video bağlantısı gerekli. Önce gönderiyi düzenle.', 'Instagram needs an image or video link. Edit the post first.')), h('div', { class: 'kq-dugmeler' }, duzenleLink())]);
      } else if (ttAyarsiz) {
        add(eylem, [uyariKutu('uyari', hataMetni('tt_opts')), h('div', { class: 'kq-dugmeler' }, duzenleLink())]);
      } else if (ytAyarsiz) {
        add(eylem, [uyariKutu('uyari', hataMetni('yt_opts')), h('div', { class: 'kq-dugmeler' }, duzenleLink())]);
      } else {
        eylem.appendChild(onayBlok(j, { yan: duzenleLink() }));
      }
      eylem.appendChild(iptalAkis(j, L('Reddet', 'Reject'), L('Bu gönderi reddedilsin mi? İptal edilir ve yayınlanmaz.', 'Reject this post? It is cancelled and will not be published.'), L('Reddet', 'Reject'), L('Reddediliyor…', 'Rejecting…')));
    } else if (j.state === 'planlandi' && tiktok && j.uploaded) {
      // ykux9: "Yayınlanıyor" + işleme cümlesi durum başlığında (onay zamanı Bilgiler'de)
      basCumle = hataMetni('tt_uploading'); hataGosterildi = true;
      eylem.appendChild(h('div', { class: 'kq-dugmeler' }, [kopyalaDugmesi(j), yenileDugmesi()]));
    } else if (j.state === 'planlandi') {
      // ykux1: geçişte (Sırada / Yayınlanıyor / Yeniden denenecek) durum kutusu O2 eylem metniyle. ykux9: bilgi tonundaki geçiş cümlesi
      // (Saati geldi…, platform işliyor) durum başlığının cümlesi olur; uyarı tonundaki kutu (saati geçti, yeniden denenecek) kalır
      var gKutu = gecisKutusu(j, gd), olagan = gd.kod === 'planlandi';
      // ykux7: olağan planda kutu yalnız held engeliyse çıkar (son hatayı okumaz; kalıntı kutusu o zaman çizilmez, kod Teknik ayrıntılar'da)
      if (gKutu && !olagan) hataGosterildi = true;
      if (gKutu && !/ck-uyari--/.test(gKutu.className)) { basCumle = gKutu.querySelector('.ck-uyari__metin').textContent; gKutu = null; }
      else if (olagan && !gKutu) basCumle = L('Saati gelince kendiliğinden yayınlanır.', 'It is published automatically at the scheduled time.'); // §2-O1: planlandi nötr
      // ykux10 (ykux9 inceleme 5; ykux10 inceleme 3): yalnız tutarsız veriye karşı koruma — sunucu planlandı işte last_error'u ya
      // next_try_at ile birlikte yazar (finish; o zaman "Yeniden denenecek" geçiş kutusu çıkar) ya da onayda siler. last_error dolu ama
      // next_try_at boş gelirse hata Teknik ayrıntılar'da gömülü kalmasın: O2 "Bir deneme olmadı" uyarı tonunda bir kez, kod ayrı satırda.
      // Yeniden deneme saati olmadığı için nedenin "yeniden denenir" sözü atılır (başlıktaki "saati gelince yayınlanır" ile çelişmez).
      var kalinti = olagan && !gKutu && kodGecerli(j.last_error) ? uyariKutu('uyari', L('Bir deneme olmadı: ', 'One attempt did not go through: ') + nedenKisa(j.last_error), { a: { class: 'kq-gecis', 'data-kq-kalinti': '' }, ek: [kodSatiri(j.last_error)] }) : null;
      if (kalinti) hataGosterildi = true;
      add(eylem, [
        gKutu, kalinti,
        tiktok && olagan ? h('p', { class: 'ipucu', text: L('TikTok videoyu yükledikten sonra işler; paylaşım birkaç dakika sürebilir.', 'TikTok processes the video after upload; posting can take a few minutes.') }) : null,
        youtube && olagan ? h('p', { class: 'ipucu', text: L('Video seçilen saatte YouTube kanalına Shorts olarak yüklenir; YouTube işlerken görünmesi birkaç dakika sürebilir.', 'The video is uploaded to the YouTube channel as a Short at the chosen time; it can take a few minutes to appear while YouTube processes it.') }) : null,
        h('div', { class: 'kq-dugmeler' }, [kopyalaDugmesi(j), duzenleLink(), gecisteMi(j, simdi()) ? yenileDugmesi() : null]),
        iptalAkis(j, L('Planı iptal et', 'Cancel schedule'), L('Bu plan iptal edilsin mi? Gönderi yayınlanmaz; yeniden planlamak için yeni gönderi eklemen gerekir.', 'Cancel this schedule? The post will not be published; to schedule it again you need to add a new post.'), L('İptal et', 'Cancel schedule'))
      ]);
    } else if (j.state === 'yayinlaniyor') {
      basCumle = L('Sonuç birkaç dakika içinde burada görünür.', 'The result appears here within a few minutes.') + (tiktok ? ' ' + L('TikTok videoyu işlerken paylaşım birkaç dakika sürebilir.', 'While TikTok processes the video, posting can take a few minutes.') : '');
      eylem.appendChild(h('div', { class: 'kq-dugmeler' }, yenileDugmesi()));
    } else if (j.state === 'yayinlandi') {
      var urn = /^urn:li:(share|ugcPost|activity):\d+$/.test(j.remote_id || '') ? j.remote_id : null;
      var ytId = youtube && /^[A-Za-z0-9_-]{6,64}$/.test(j.remote_id || '') ? j.remote_id : null;
      // ykux9 (D-3.1): yayın anı olaylardan (yayinlandi'ya geçen son olay); updated_at sonradan değişebilir. Elle işaretlenen iş ayrı söylenir
      var yev = null;
      events.some(function (e) { if (e && e.to_state === 'yayinlandi') { yev = e; return true; } return false; });
      var yms = yev ? msAl(yev.at) : msAl(j.updated_at), elle = !!(yev && yev.note === 'user_done');
      var yon = elle ? L('Elle işaretlendi', 'Marked as published by hand') : L((KANAL_DA[j.platform] || kanal) + ' yayına girdi', 'Went live on ' + kanal);
      basCumle = isFinite(yms) ? [yon + ': ', zamanEl(yms, goreliTarih(yms)), '.'] : yon + '.';
      if (j.last_error === 'yt_private_locked') hataGosterildi = true;
      add(eylem, [
        // YouTube gizliliği "Özel"e kilitlediyse (denetimsiz uygulama) video var ama herkese açık değil
        j.last_error === 'yt_private_locked' ? uyariKutu('uyari', sonHata('yt_private_locked')) : null,
        dugmeSira([
          urn ? h('a', { class: 'btn btn-cizgi', href: 'https://www.linkedin.com/feed/update/' + urn + '/', target: '_blank', rel: 'noopener noreferrer', text: L('LinkedIn\'de aç', 'Open on LinkedIn') }) : null,
          ytId ? h('a', { class: 'btn btn-cizgi', href: 'https://www.youtube.com/shorts/' + encodeURIComponent(ytId), target: '_blank', rel: 'noopener noreferrer', text: L('YouTube\'da aç', 'Open on YouTube') }) : null,
          kopyalaDugmesi(j)
        ])
      ]);
    } else if (j.state === 'basarisiz') {
      var bagla = yenidenBaglaGerek(j.last_error);
      var adimlar = kilit ? null : h('ol', { class: 'kq-adimlar' });
      if (adimlar) {
        if (bagla) adimlar.appendChild(h('li', null, [L('Hesabını yeniden bağla: ', 'Reconnect your account: '), bagLink('Bağlı hesaplar', 'Connected accounts')]));
        adimlar.appendChild(h('li', { text: L('Ne zaman yayınlanacağını seç.', 'Choose when it should be published.') }));
        adimlar.appendChild(h('li', { text: L('Yeniden onayla.', 'Approve again.') }));
      }
      // ykux9 (A-8.2): durum başlığı "Başarısız" (ayrı cümle yok: nedeni hemen altındaki kutu söyler, "yayınlanamadı" iki kez yazılmaz);
      // kutuda neden + ayrı satırda kod (Bilgiler'de Son hata yok)
      hataGosterildi = true;
      add(eylem, [
        uyariKutu('hata', kutuHata(j.last_error) || L('Neden bilinmiyor.', 'Reason unknown.'), { ek: [kodSatiri(j.last_error)] }),
        adimlar,
        // ykux2: kilitliyken yeniden deneme bloğu ve adımlar yerine kilit kutusu
        kilit ? planKilitUyari() : igGorselsiz || ttAyarsiz || ytAyarsiz ? uyariKutu('uyari', tiktok
          ? L('TikTok için video bağlantısı ve görünürlük gerekli; bu gönderi düzenlenemez, yeni gönderi ekle.', 'TikTok needs a video link and a visibility setting; this post cannot be edited, add a new post.')
          : youtube ? L('YouTube için video bağlantısı, başlık ve çocuklara özel beyanı gerekli; bu gönderi düzenlenemez, yeni gönderi ekle.', 'YouTube needs a video link, a title and the made-for-kids choice; this post cannot be edited, add a new post.')
          : L('Instagram için görsel ya da video bağlantısı gerekli; bu gönderi düzenlenemez, yeni gönderi ekle.', 'Instagram needs an image or video link; this post cannot be edited, add a new post.')) : onayBlok(j, { retry: true }),
        // ykux4: düzenlenemeyen işte "Bu metinle yeni gönderi" kopyalamanın yanında
        dugmeSira([kopyalaDugmesi(j), !kilit && (igGorselsiz || ttAyarsiz || ytAyarsiz) ? yeniMetinle(j) : null]),
        // ykux4 (B1 a, O5): başarısız işi kuyruktan kaldır; satır içi onay, geri alma yok (B8). kontrol dalında yok
        iptalAkis(j, L('Kuyruktan kaldır', 'Remove from queue'), L('Bu gönderi kuyruktan kaldırılsın mı? Yayınlanmadı; metni kopyalayıp yeniden ekleyebilirsin.', 'Remove this post from the queue? It was not published; you can copy the text and add it again.'), L('Kaldır', 'Remove'), L('Kaldırılıyor…', 'Removing…'), true)
      ]);
    } else if (j.state === 'kontrol') {
      var tekrarKap = h('div', { class: 'kq-tekrar', hidden: true });
      var tekrarAc = h('button', { type: 'button', class: 'btn btn-cizgi', 'aria-expanded': 'false', text: L('Yayında değil, yeniden dene', 'Not live, retry') });
      tekrarAc.addEventListener('click', function () {
        if (!tekrarKap.firstChild) tekrarKap.appendChild(onayBlok(j, { retry: true, kontrol: true }));
        tekrarKap.hidden = false; tekrarAc.setAttribute('aria-expanded', 'true');
        odakla(tekrarKap.querySelector('input'));
        var O = window.ckOdak;
        if (O && O.aciklik) O.aciklik(tekrarAc, tekrarKap, { kapat: tekrarKapat });
      });
      // Esc: açılan onay bloğunu kapatır, odak düğmeye döner (yeni metin yok)
      function tekrarKapat() { if (tekrarKap.hidden) return; tekrarKap.hidden = true; tekrarAc.setAttribute('aria-expanded', 'false'); tekrarAc.focus(); }
      tekrarKap.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !(window.ckOdak && window.ckOdak.aciklik)) { e.preventDefault(); e.stopPropagation(); tekrarKapat(); }
      });
      var dHata = h('p', { class: 'alan-hata', role: 'alert' });
      var yayinda = h('button', { type: 'button', class: 'btn btn-ana', text: L('Yayında, işaretle', 'It is live, mark it') });
      yayinda.addEventListener('click', function () {
        if (yayinda.getAttribute('aria-busy') === 'true') return;
        yayinda.setAttribute('aria-busy', 'true');
        api('POST', '/publish/jobs/' + j.id + '/done', {}).then(function (res) {
          yayinda.removeAttribute('aria-busy');
          if (res.data && res.data.ok) { bekleyenNot = { tur: 'ok', metin: L('Yayınlandı olarak işaretlendi.', 'Marked as published.') }; return yenile(j.id); }
          var kod = hataKodu(res);
          if (kod === 'not_ready' || kod === 'auth') return sayfaHata(res, tur);
          dHata.textContent = hataMetni(kod, res && res.status);
        });
      });
      // ykux9: "Sonuç belirsiz" durum başlığının cümlesi; kutuda neden (varsa) + kontrol cümlesi + kod
      basCumle = L('Sonuç belirsiz: gönderi yayınlanmış olabilir.', 'Result unclear: the post may have been published.'); hataGosterildi = true;
      add(eylem, [
        uyariKutu('uyari', kutuHata(j.last_error) || null, { ek: [
          // ykux2: kilitliyken yeniden deneme kapalı; yalnız kontrol + işaretle kısmı kalır
          h('p', { class: 'ck-uyari__metin', text: kilit ? L('Önce ' + kanal + ' hesabını kontrol et. Gönderi oradaysa işaretle.', 'Check your ' + kanal + ' account first. If the post is there, mark it.')
            : L('Önce ' + kanal + ' hesabını kontrol et. Gönderi oradaysa işaretle; yoksa yeniden dene. Kontrol etmeden yeniden denersen gönderi iki kez çıkabilir.', 'Check your ' + kanal + ' account first. If the post is there, mark it; if not, retry. Retrying without checking may publish it twice.') }),
          kodSatiri(j.last_error)
        ] }),
        // ykux2: kilitliyken "Yayında değil, yeniden dene" yerine kilit kutusu; "Yayında, işaretle" açık
        h('div', { class: 'kq-dugmeler' }, [yayinda, kilit ? null : tekrarAc]),
        dHata,
        kilit ? planKilitUyari() : tekrarKap
      ]);
    } else if (j.state === 'iptal') {
      // ykux4 (Y-3): kuyruktan kaldırılan başarısız iş ayrı anlatılır; metin varsa "Bu metinle yeni gönderi", yoksa boş form bağlantısı
      var yeniK = yeniMetinle(j);
      // ykux9: "İptal edildi" durum başlığında; cümle sessiz tonda (§2-O1)
      basCumle = kaldirildiMi(j, events) ? L('Kuyruktan kaldırıldı; yayınlanamamıştı.', 'Removed from the queue; it had not been published.') : L('Bu gönderi yayınlanmayacak.', 'This post will not be published.');
      basSessiz = true;
      add(eylem, [
        dugmeSira([kopyalaDugmesi(j), yeniK || (kilit ? null : h('a', { class: 'btn btn-metin', href: lnk('yeni'), text: L('Yeni gönderi ekle', 'Add a new post') }))])
      ]);
    }
    // F18-2 Videoya çevir: bu gönderinin metni (ve görseli 1. sahne arka planı önerisi) AI Video brifine (?kaynak=j:<id>, EN ?source=).
    // Metin boşsa ya da örnek kipteyse yok; yalnız /gen/quota aivideo_posttan:true iken görünür (hak-cip.js [data-avpt])
    if (!ORNEK && /^[1-9]\d{0,11}$/.test(String(j.id)) && typeof j.body === 'string' && j.body.trim()) {
      var avH = window.smcHak, avpt = h('a', { class: 'btn btn-cizgi', href: (EN ? '/en/ai-video?source=j:' : '/ai-video?kaynak=j:') + j.id, text: L('Videoya çevir', 'Turn into video') });
      var avK = h('div', { class: 'kq-dugmeler' }, avpt);
      avK.setAttribute('data-avpt', ''); avK.hidden = !(avH && typeof avH.avpt === 'function' && avH.avpt());
      eylem.appendChild(avK);
    }

    // ykux9 (A-4.2): durum başlığı eylem kartının başında (h3'ün altında), dallar kutularını ekledikten sonra
    eylem.insertBefore(durumBasi(gd, basCumle, basSessiz), eylem.firstChild.nextSibling);
    /* ykux14 (A-5.1, B5 beklenirken geçici adım): onaya gönderince başarı notu eylem kartında onay bloğunun hemen üstüne iner; odak notta,
       sayfa onay düğmesi görünene kadar kaydırılır (not + blok aynı kartta). Onay bloğu yoksa (kilit, eksik medya/ayar) not eski yerinde */
    var onayKap = not && notOnaya && j.state === 'onay_bekliyor' ? eylem.querySelector('.kq-onay') : null;
    if (onayKap) onayKap.parentNode.insertBefore(not, onayKap);

    // Bilgiler. ykux9 (A-4.4): yalnız önizlemede olmayanlar (kanal, biçim, medya, YouTube ayarları ve TikTok görünürlüğü önizlemede);
    // Durum satırı yok (durum eylem kartında). Kimlik, iş no, deneme ve oluşturulma "Teknik ayrıntılar" içinde (kapalı). Zamanlar <time>
    var dl = h('dl', { class: 'dokum' }), tdl = h('dl', { class: 'dokum' });
    function satirEkle(dt, dd, hedef) { (hedef || dl).appendChild(h('div', null, [h('dt', { text: dt }), typeof dd === 'string' ? h('dd', { text: dd }) : h('dd', null, dd)])); }
    var cs = cihazSaati(ms);
    satirEkle(L('Gün ve saat', 'Day and time'), isFinite(ms) ? [zamanEl(ms, zamanMetni(ms)), L(' (İstanbul)', ' (Istanbul)'), cs ? h('span', { class: 'kq-cihaz-saat', text: cs }) : null] : L('Seçilmedi', 'Not chosen'));
    if (j.approved_at) { var oms = msAl(j.approved_at); satirEkle(L('Onaylandı', 'Approved'), [zamanEl(oms, goreliTarih(oms))]); }
    // ykux1 (D-1.3): yeniden denenecek işte sıradaki deneme zamanı (tavan sayısı yazılmaz)
    // ykux7: kira engeli varken deneme o saatte yapılamaz; saat "(bekletiliyor)" ile yazılır (eylem kartıyla çelişmesin)
    if (gd.kod === 'yeniden') { var nms = msAl(j.next_try_at); satirEkle(L('Sıradaki deneme', 'Next attempt'), [zamanEl(nms, goreliTarih(nms)), heldEngelKod(j, gd) ? L(' (bekletiliyor)', ' (on hold)') : null]); }
    if (tiktok) {
      var tto = ttAyar(j);
      var acik = function (kapali) { return kapali === false ? L('açık', 'on') : L('kapalı', 'off'); };
      satirEkle(L('Kullanıcı izinleri', 'User permissions'), L('Yorum ', 'Comments ') + acik(tto.disable_comment) + ', Duet ' + acik(tto.disable_duet) + ', Stitch ' + acik(tto.disable_stitch));
      var etiket = [];
      if (tto.brand_organic_toggle) etiket.push(L('Tanıtım içeriği', 'Promotional content'));
      if (tto.brand_content_toggle) etiket.push(L('Ücretli ortaklık', 'Paid partnership'));
      satirEkle(L('İçerik açıklaması', 'Content disclosure'), etiket.length ? etiket.join(', ') : L('Yok', 'None'));
      satirEkle(L('Yapay zekâ etiketi', 'AI-generated label'), tto.is_aigc ? L('Var', 'Yes') : L('Yok', 'No'));
    }
    // Teknik ayrıntılar (A-7.1: Instagram'ın ham gönderi kimliği burada). Son hata yalnız eylem kartında ya da Geçmiş'te okunmadıysa (A-8.2)
    if (j.remote_id) satirEkle(L('Gönderi kimliği', 'Post ID'), String(j.remote_id), tdl);
    satirEkle(L('İş no', 'Job no.'), '#' + j.id, tdl);
    if (j.attempts) satirEkle(L('Deneme', 'Attempts'), String(j.attempts), tdl);
    var cms = msAl(j.created_at);
    satirEkle(L('Oluşturuldu', 'Created'), [zamanEl(cms, goreliTarih(cms))], tdl);
    var hm = sonHata(j.last_error);
    if (hm && !hataGosterildi && !events.some(function (e) { return e && e.note && e.to_state !== 'yayinlandi' && sonHata(e.note) === hm; })) satirEkle(L('Son hata', 'Last error'), hm, tdl);
    var teknik = h('details', { class: 'kq-teknik' }, [h('summary', { text: L('Teknik ayrıntılar', 'Technical details') }), tdl]);
    if (teknikAcik) teknik.open = true;
    var bilgi = h('section', { class: 'sheet kq-bilgi', 'aria-labelledby': 'kq-bilgi-b' }, [h('h3', { id: 'kq-bilgi-b', text: L('Bilgiler', 'Details') }), dl, teknik]);

    // Geçmiş
    var NOT = {
      created: L('Oluşturuldu', 'Created'), submitted: L('Onaya gönderildi', 'Sent for approval'), edited: L('Düzenlendi', 'Edited'),
      approved: L('Onaylandı', 'Approved'), retry: L('Yeniden denemeye onaylandı', 'Approved for retry'), cancelled: L('İptal edildi', 'Cancelled'),
      user_done: L('Elle yayınlandı olarak işaretlendi', 'Marked as published by hand'), claimed: L('Yayın başladı', 'Publishing started'),
      dismissed: L('Kuyruktan kaldırıldı', 'Removed from the queue') // ykux4 (O5, Ç3)
    };
    var gec = h('ol', { class: 'kq-gecmis' });
    events.forEach(function (e) {
      var ne = NOT[e.note] || (e.note && e.to_state !== 'yayinlandi' ? sonHata(e.note) : '') ||
        ((e.from_state ? (DURUM_AD[e.from_state] || e.from_state) + ' → ' : '') + (DURUM_AD[e.to_state] || e.to_state || ''));
      gec.appendChild(h('li', null, [
        h('span', { class: 'kq-gecmis-zaman' }, zamanEl(msAl(e.at), goreliTarih(msAl(e.at)))), // ykux9 (A-4.5): göreli kısa
        h('span', { text: ne + (e.by === 'system' ? L(' (sistem)', ' (system)') : '') })
      ]));
    });
    var gecmisKap = h('section', { class: 'sheet kq-gecmis-kap', 'aria-labelledby': 'kq-gecmis-b' }, [
      h('h3', { id: 'kq-gecmis-b', text: L('Geçmiş', 'History') }),
      events.length ? gec : h('p', { class: 'ipucu', text: L('Kayıt yok.', 'No entries.') })
    ]);

    // ykux9 (A-4.1, Ç4, §2-O8): DOM sırası = görsel sıra = Tab sırası: başlık + durum → eylem kartı → önizleme → bilgiler → geçmiş.
    // ≥ 1024'te önizleme ızgara alanıyla solda (CSS order yok); dar ekranda birincil eylem ilk ekranda
    kok.appendChild(h('div', { class: 'kq-ayrinti' }, [eylem, onizleme(j), bilgi, gecmisKap]));
    if (sessiz) { kok.removeAttribute('aria-busy'); if (window.ckKesik) window.ckKesik(kok); }
    else if (not) {
      bootKaldir(); kok.removeAttribute('aria-busy'); ilkGorunum = false; odakla(not); duyur(not.textContent);
      if (onayKap) { var od = onayKap.querySelector('.kq-dugmeler'); try { if (od && od.scrollIntoView) od.scrollIntoView({ block: 'nearest' }); } catch (e) { /* kaydırma yok */ } }
    }
    else bitti(b);
    tazeleKur(j, events);
  }

  /* ---- Taslaktan planla (?taslak=<id>) ---- */
  // publish.js iş açarken draft_id almaz; taslak metni GET /app/drafts?before=<id+1> ile okunur (ilk satır id ise o taslak).
  var ORNEK_TASLAK = {
    id: 2117, platform: 'linkedin',
    body: L('Satış ekibimizin bu çeyrekte öğrendiği 3 şey\n\n1. İlk görüşmede fiyat konuşmak güven veriyor.\n2. Kısa demo, uzun demodan daha çok soru getiriyor.\n3. Teklifi aynı gün göndermek kapanışı hızlandırıyor.\n\nSizde hangisi işe yaradı?',
      '3 things our sales team learned this quarter\n\n1. Talking about price in the first call builds trust.\n2. A short demo brings more questions than a long one.\n3. Sending the proposal the same day speeds up closing.\n\nWhich one worked for you?')
  };
  // Geçmişten seç örnek listesi (yalnız ÖRNEK kipinde)
  var ORNEK_TASLAKLAR = [
    { id: 2117, platform: 'linkedin', created_at: '2026-11-22 10:14:00', topic: L('Satış ekibinin bu çeyrekte öğrendikleri', 'What our sales team learned this quarter'), body: ORNEK_TASLAK.body, meta: null },
    { id: 2116, platform: 'instagram', created_at: '2026-11-22 09:40:00', topic: L('Ofiste bir gün', 'A day at the office'),
      body: L('Ofiste bir gün: sabah planlama, öğlen müşteri görüşmesi, akşam ekip yemeği.\n\nSizin gününüz nasıl geçiyor? 👇', 'A day at the office: planning in the morning, a client call at noon, team dinner in the evening.\n\nHow does your day go? 👇'),
      meta: { media: { photos: [{ src: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg' }] } } },
    { id: 2115, platform: 'video', created_at: '2026-11-21 16:05:00', topic: L('30 saniyede teklif hazırlama', 'A proposal in 30 seconds'),
      body: L('Sahne 1: Boş bir teklif şablonu\nSahne 2: Üç alan doldurulur\nSahne 3: Teklif gönderilir\n\nTeklif hazırlamak 30 saniye sürebilir. Nasıl mı? Videoda. #satış', 'Scene 1: An empty proposal template\nScene 2: Three fields are filled\nScene 3: The proposal is sent\n\nA proposal can take 30 seconds. How? Watch the video. #sales'),
      meta: { kind: 'video', media: { videos: [{ src: 'https://videos.pexels.com/video-files/3209828/3209828-uhd_2560_1440_25fps.mp4' }] } } },
    { id: 2114, platform: 'video', created_at: '2026-11-21 11:30:00', topic: L('Müşteri kazanmanın 5 adımı', '5 steps to win a customer'),
      body: L('Kart 1: Dinle\nKart 2: Sor\nKart 3: Göster\n\nMüşteri kazanmanın 5 adımı. Kaydet, sonra dön. #b2b', 'Card 1: Listen\nCard 2: Ask\nCard 3: Show\n\n5 steps to win a customer. Save it for later. #b2b'),
      meta: { kind: 'carousel', media: { photos: [{ src: 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg' }] } } },
    { id: 2113, platform: 'blog', created_at: '2026-11-20 14:00:00', topic: L('Blog yazısı', 'Blog post'), body: L('Blog taslağı', 'Blog draft'), meta: null },
    { id: 2112, platform: 'linkedin', created_at: '2026-11-20 08:55:00', topic: L('Yeni ekip arkadaşımız', 'Our new teammate'),
      body: L('Ekibimize yeni katılan Deniz\'e hoş geldin diyoruz! Satış operasyonlarını o yönetecek.', 'Welcome to Deniz, who joins our team to run sales operations!'), meta: null }
  ];
  // Taslaktaki ilk görsel/video adresi (yalnız https)
  function medyaAl(x, tur) {
    var m = x && x.meta && x.meta.media;
    var a = m && (tur === 'video' ? m.videos : m.photos);
    if (!Array.isArray(a)) return '';
    for (var i = 0; i < a.length; i++) {
      var u = a[i] && typeof a[i].src === 'string' ? a[i].src : '';
      if (/^https:\/\//.test(u)) return u;
    }
    return '';
  }
  // Taslaktaki tüm https görsel/video adresleri (sırayla, tekil)
  function medyaHepsi(x, tur) {
    var m = x && x.meta && x.meta.media;
    var a = m && (tur === 'video' ? m.videos : m.photos), cik = [];
    if (!Array.isArray(a)) return cik;
    a.forEach(function (o) {
      var u = o && typeof o.src === 'string' ? o.src : '';
      if (/^https:\/\//.test(u) && u.length <= MAX_MEDIA && cik.indexOf(u) < 0) cik.push(u);
    });
    return cik;
  }
  // Video/karusel taslağı: gövde "sahne satırları\n\naçıklama" (generate.js draftBody; sahne satırı tek satır), açıklama Instagram'a.
  function taslakOn(id, x) {
    var body = x ? String(x.body || '') : '';
    var on;
    if (x && x.platform === 'video') {
      var i = body.indexOf('\n\n');
      body = i < 0 ? '' : body.slice(i + 2);
      if (!body.trim()) return { id: id, yok: true };
      // video taslağı Reels (video) olarak, karusel taslağı görsel olarak kuyruğa gelir
      var mt = x.meta && x.meta.kind === 'carousel' ? 'image' : 'video';
      on = { id: id, platform: 'instagram', body: body, kaynak: 'video', media_type: mt };
      // Karusel taslağı: 2+ kare varsa hepsi Instagram karuseline (ve LinkedIn çoklu görsele) öğe olur
      var kareler = mt === 'image' ? medyaHepsi(x, 'image').slice(0, KARUSEL_MAX) : [];
      if (kareler.length >= KARUSEL_MIN) {
        on.items = kareler; on.bicim = 'carousel'; on.media_url = kareler[0];
        return on;
      }
      var u = medyaAl(x, mt);
      if (!u && mt === 'video') { u = medyaAl(x, 'image'); if (u) on.media_type = 'image'; }
      if (u) on.media_url = u;
      return on;
    }
    if (!(x && LIMITS[x.platform] && body.trim())) return { id: id, yok: true };
    on = { id: id, platform: x.platform, body: body };
    var g = medyaAl(x, 'image'); // önce ilk görsel; görsel yoksa video (LinkedIn yalnız MP4)
    if (g) { on.media_url = g; on.media_type = 'image'; return on; }
    var v = medyaAl(x, 'video');
    if (v && (x.platform !== 'linkedin' || /\.mp4$/i.test(urlYol(v)))) {
      on.media_url = v; on.media_type = 'video';
      if (x.platform === 'linkedin') on.li_bicim = 'video';
    }
    return on;
  }

  /* ---- Geçmişten seç (#gecmis) ---- */
  function gecmisSec(my) {
    yukleniyor();
    api('GET', '/publish/jobs').then(function (res) {
      if (my !== tur) return;
      if (!res.data || !res.data.ok) return sayfaHata(res, my);
      destekYaz(res.data);
      if (planKilitli()) return kilitSayfa(my); // ykux2: yeni iş kapalı, seçim listesi yerine kilit kartı
      bosalt(kok);
      var filtre = '', ara = '', zaman = 0, istekNo = 0, ilk = true;
      var b = h('h2', { class: 'kq-h2', tabindex: '-1', text: L('Geçmişten seç', 'Pick from history') });
      var sonuc = h('div', { class: 'kq-gs-sonuc' });
      var FILTRE = [['', L('Tümü', 'All')], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['video', L('Video ve karusel', 'Video & carousel')]];
      var dugmeler = FILTRE.map(function (f) {
        return h('button', { type: 'button', 'aria-pressed': f[0] === filtre ? 'true' : 'false', text: f[1], onclick: function () {
          filtre = f[0];
          dugmeler.forEach(function (d, k) { d.setAttribute('aria-pressed', FILTRE[k][0] === filtre ? 'true' : 'false'); });
          yukle(null);
        } });
      });
      var kutu = h('input', { type: 'search', class: 'kutu kq-gs-ara', placeholder: L('Konu ya da metinde ara', 'Search topic or text'), 'aria-label': L('Taslaklarda ara', 'Search drafts'), maxlength: '80', oninput: function () {
        clearTimeout(zaman);
        zaman = setTimeout(function () { ara = kutu.value.trim(); yukle(null); }, 300);
      } });
      add(kok, [
        h('p', { class: 'kq-geri' }, h('a', { href: lnk('liste'), text: L('← Kuyruğa dön', '← Back to the queue') })),
        h('section', { class: 'kq-gs' }, [
          b,
          h('p', { class: 'kq-gs-not', text: L('Stüdyo\'da ürettiğin son 3 günün taslakları. Birini seç; metni ve görseli forma dolar, sen sadece gün ve saati seçersin.', 'Drafts you made in Studio in the last 3 days. Pick one; its text and image fill the form, you only pick the day and time.') }),
          h('div', { class: 'kq-gs-arac' }, [h('div', { class: 'kq-gs-filtre', role: 'group', 'aria-label': L('Kanal', 'Channel') }, dugmeler), kutu]),
          sonuc
        ])
      ]);
      bitti(b);
      var liste = null;
      function satir(x) {
        var on = taslakOn(Number(x.id), x);
        if (on.yok) return null;
        var kanal = x.platform === 'video'
          ? h('span', { class: 'kq-kanal kq-kanal-instagram', text: x.meta && x.meta.kind === 'carousel' ? L('Karusel', 'Carousel') : 'Reels' })
          : h('span', { class: 'kq-kanal kq-kanal-' + on.platform, text: KANAL[on.platform] });
        var baslik = String(x.topic || '').trim() || ilkSatir(on.body);
        return h('li', null, h('button', { type: 'button', class: 'kq-gs-satir', onclick: function () {
          var m2 = ++tur;
          on.secim = true;
          formGoster(null, '', m2, on);
        } }, [
          kanal,
          h('span', { class: 'kq-gs-metin' }, [h('b', { 'data-ck-kes': '', text: baslik }), h('span', { 'data-ck-kes': '', text: ilkSatir(on.body) })]),
          h('span', { class: 'kq-gs-tarih' }, [
            on.media_url ? h('span', { class: 'kq-gs-gorsel', text: on.media_type === 'video' ? L('Videolu', 'Video') : L('Görselli', 'Image') }) : null,
            kisaTarih(msAl(x.created_at))
          ])
        ]));
      }
      function yukle(once) {
        var no = ++istekNo;
        var q = [];
        if (filtre) q.push('platform=' + filtre);
        if (ara) q.push('q=' + encodeURIComponent(ara));
        if (once) q.push('before=' + encodeURIComponent(once));
        if (!once) { bosalt(sonuc); sonuc.appendChild(h('p', { class: 'kq-gs-yuk', role: 'status', text: L('Taslaklar yükleniyor…', 'Loading drafts…') })); }
        api('GET', '/app/drafts' + (q.length ? '?' + q.join('&') : '')).then(function (r) {
          if (my !== tur || no !== istekNo) return;
          var eski = sonuc.querySelector('.kq-gs-daha');
          if (eski) eski.remove();
          if (!r.data || !r.data.ok || !Array.isArray(r.data.drafts)) {
            if (!once) bosalt(sonuc);
            var gsMetin = L('Taslaklar alınamadı. Bağlantını kontrol edip yeniden dene.', 'Could not load drafts. Check your connection and try again.');
            /* Faz 10: ortak hata satırı (liste yeniden yükleme → Tekrar dene); ckHata yoksa yerel kutu */
            var H = window.ckHata;
            if (H && H.satir) { H.satir(sonuc, { mesaj: gsMetin, kod: r.status >= 400 ? r.status : 0, tekrar: function () { yukle(once); } }); return; }
            sonuc.appendChild(h('div', { class: 'bildirim bildirim-hata', role: 'alert' }, [
              h('p', { text: gsMetin }),
              h('button', { type: 'button', class: 'btn btn-cizgi', text: L('Yeniden dene', 'Try again'), onclick: function () { this.parentNode.remove(); yukle(once); } })
            ]));
            return;
          }
          if (!once) { bosalt(sonuc); liste = h('ul', { class: 'kq-liste kq-gs-liste' }); sonuc.appendChild(h('div', { class: 'kq-tablo' }, liste)); }
          var n = 0;
          r.data.drafts.forEach(function (x) { var li = satir(x); if (li) { liste.appendChild(li); n++; } });
          if (window.ckKesik) window.ckKesik(liste);
          var toplam = liste.children.length;
          if (!toplam && !r.data.next) {
            bosalt(sonuc);
            sonuc.appendChild(h('div', { class: 'kq-gs-bos' }, [
              h('p', { class: 'kq-kalin', text: filtre || ara ? L('Bu aramaya uyan taslak yok.', 'No drafts match this search.') : L('Son 3 günde taslak yok.', 'No drafts in the last 3 days.') }),
              h('p', { text: filtre || ara ? L('Filtreyi “Tümü” yap ya da aramayı temizle.', 'Set the filter to “All” or clear the search.') : L('Stüdyo\'da bir gönderi üret; burada hazır olur. Metni kendin de yazabilirsin.', 'Write a post in Studio and it shows up here. You can also write the text yourself.') }),
              h('div', { class: 'kq-dugmeler' }, [
                h('a', { class: 'btn btn-ana', href: YOL.masa, text: L('Stüdyo\'ya git', 'Go to Studio') }),
                h('a', { class: 'btn btn-cizgi', href: lnk('yeni'), text: L('Kendim yazacağım', 'I will write it') })
              ])
            ]));
            if (!ilk) duyur(L('Uyan taslak yok', 'No matching drafts'));
            ilk = false;
            return;
          }
          if (r.data.next) {
            var nx = r.data.next;
            sonuc.appendChild(h('button', { type: 'button', class: 'btn btn-cizgi kq-gs-daha', text: L('Daha eski taslaklar', 'Older drafts'), onclick: function () { this.disabled = true; yukle(nx); } }));
          }
          if (!ilk || once) duyur(once ? L(n + ' taslak daha eklendi', n + ' more drafts added') : L(toplam + ' taslak', toplam + ' drafts'));
          ilk = false;
        });
      }
      yukle(null);
    });
  }
  /* ---- Stüdyo dosyasıyla planla (?ek=<id>, ?taslak=<id>&ek=<id>) ---- */
  var EK_TUR_AD = {
    video: L('video', 'video'), karusel: L('karusel', 'carousel'), belge: L('PDF belge', 'PDF document'), gorsel: L('görsel', 'image')
  };
  var EK_HATA = {
    ek_yok: L('Stüdyo dosyası bu tarayıcıda bulunamadı (silinmiş ya da başka bir cihazda üretilmiş olabilir). "Stüdyodan ya da geçmişten seç" ile yeniden seçebilirsin.', 'The Studio file was not found in this browser (it may have been deleted or made on another device). You can pick it again with "Pick from Studio or history".'),
    secici: L('Medya seçici yüklenemedi; sayfayı yenileyip yeniden dene.', 'The media picker didn\'t load; refresh the page and try again.'),
    not_ready: L('Yükleme şu an kapalı; stüdyo dosyası eklenemedi. Medya bağlantısını yapıştırabilirsin.', 'Uploading is off right now, so the Studio file couldn\'t be added. You can paste a media link instead.'),
    size: L('Stüdyo dosyası 25 MB\'den büyük; eklenemedi.', 'The Studio file is larger than 25 MB, so it couldn\'t be added.'),
    media_type: L('Stüdyo dosyasının türü yüklenemiyor; eklenemedi.', 'The Studio file\'s type can\'t be uploaded, so it wasn\'t added.'),
    empty: L('Stüdyo dosyası boş görünüyor; eklenemedi.', 'The Studio file looks empty, so it wasn\'t added.'),
    donusum: L('Stüdyo görseli JPEG\'e çevrilemedi; eklenemedi.', 'The Studio image couldn\'t be converted to JPEG, so it wasn\'t added.')
  };
  function ekNot(on) {
    if (on.ekHata) {
      var t = EK_HATA[on.ekHata] || L('Stüdyo dosyası yüklenemedi: ', 'The Studio file couldn\'t be uploaded: ') + hataMetni(on.ekHata, on.ekDurum);
      return uyariKutu('uyari', t);
    }
    var ad = EK_TUR_AD[on.ekTur] || EK_TUR_AD.gorsel, n = Array.isArray(on.items) ? on.items.length : 0;
    if (on.ekWebm) {
      return uyariKutu('uyari', L('Stüdyo videosu WebM olarak yüklendi ve forma eklendi. LinkedIn ve Instagram yalnız MP4 kabul eder; bu video yalnız TikTok ya da YouTube\'da yayınlanabilir. LinkedIn ya da Instagram için videoyu Chrome ya da Safari\'de MP4 olarak yeniden dışa aktar.', 'The Studio video was uploaded as WebM and added to the form. LinkedIn and Instagram only accept MP4, so this video can only go to TikTok or YouTube. For LinkedIn or Instagram, export the video again as MP4 in Chrome or Safari.'));
    }
    return uyariKutu('bilgi', on.ekTur === 'karusel' && n >= KARUSEL_MIN
      ? L('Stüdyo\'daki karusel (' + n + ' görsel) yüklendi ve forma eklendi. Metni gözden geçir, gün ve saat seç, onaya gönder.', 'The Studio carousel (' + n + ' images) was uploaded and added to the form. Review the text, pick a day and time, and send it for approval.')
      : L('Stüdyo\'daki dosya (' + ad + ') yüklendi ve forma eklendi. Metni gözden geçir, gün ve saat seç, onaya gönder.', 'The Studio file (' + ad + ') was uploaded and added to the form. Review the text, pick a day and time, and send it for approval.'));
  }
  // smc-ek kaydını okur, POST /publish/media ile yükler, öneri nesnesine (on) yazar. Hata olursa form yine açılır, not düşer.
  function ekEkle(on) {
    var MS = window.Studyo && window.Studyo.medyaSec, id = ekBekliyor;
    ekBekliyor = '';
    on = on || {};
    on.ek = true;
    if (!MS || !MS.ekOku || !MS.hazirla) { on.ekHata = 'secici'; return Promise.resolve(on); }
    if (!medyaYukle) { on.ekHata = 'not_ready'; return Promise.resolve(on); }
    return MS.ekOku(id).then(function (k) {
      if (!k) { on.ekHata = 'ek_yok'; return on; }
      // JPEG iki kanalda da geçer (Instagram JPEG ister); LinkedIn çoklu görsel .jpg uzantısını kabul eder
      return MS.hazirla(k, { jpeg: true, yukle: medyaGonder }).then(function (r) {
        var s = r && r.ok && Array.isArray(r.sonuc) ? r.sonuc.filter(function (x) { return x && /^https:\/\//.test(x.url); }) : [];
        if (!s.length) { on.ekHata = (r && r.kod) || 'server'; on.ekDurum = r && r.res ? r.res.status : 0; return on; }
        on.ekTur = k.tur;
        delete on.items; delete on.bicim; delete on.li_bicim;
        on.media_url = s[0].url;
        if (k.tur === 'karusel' && s.length >= KARUSEL_MIN) {
          on.items = s.slice(0, KARUSEL_MAX).map(function (x) { return x.url; });
          on.bicim = 'carousel'; on.li_bicim = 'multi_image'; on.media_type = 'image';
        } else if (k.tur === 'belge') {
          on.platform = 'linkedin'; on.media_type = 'image'; on.li_bicim = 'document';
          var bas = String(k.ad || '').replace(/[<>]/g, '').replace(/\.pdf$/i, '').trim().slice(0, LI_BASLIK_MAX);
          if (bas) on.li_baslik = bas;
        } else if (k.tur === 'video') {
          on.media_type = 'video'; on.li_bicim = 'video';
          // WebM (Firefox dışa aktarımı): LinkedIn ve Instagram MP4 ister; kanal TikTok/YouTube'a geçer, not düşer
          if (!/\.mp4$/i.test(urlYol(on.media_url))) on.ekWebm = true;
        } else {
          on.media_type = 'image'; on.li_bicim = 'image';
        }
        if (!on.platform || !LIMITS[on.platform]) on.platform = 'linkedin';
        // TikTok/YouTube yalnız video alır; görsel/belge gelirse metin LinkedIn'e geçer
        if ((on.platform === 'tiktok' || on.platform === 'youtube') && on.media_type !== 'video') on.platform = 'linkedin';
        if (on.ekWebm && (on.platform === 'linkedin' || on.platform === 'instagram')) on.platform = ttAcik() ? 'tiktok' : ytAcik() ? 'youtube' : on.platform;
        return on;
      });
    }).then(null, function () { on.ekHata = on.ekHata || 'ek_yok'; return on; });
  }
  // Adresten yalnız ek= parametresini atar (öteki parametreler kalır)
  function ekAdresTemizle() {
    var q = location.search.replace(/([?&])ek=[^&#]*(&|$)/, function (m, a, b) { return b ? a : ''; });
    if (q === '?') q = '';
    try { history.replaceState(null, '', location.pathname + q + location.hash); } catch (e) { /* adres aynı kalır */ }
  }
  function ekYukle(my) {
    yukleniyor();
    api('GET', '/publish/jobs').then(function (res) {
      if (my !== tur) return null;
      if (!res.data || !res.data.ok) { sayfaHata(res, my); return null; }
      destekYaz(res.data);
      // ykux2: kilitliyken form açılmaz; dosya POST /publish/media'ya gönderilmez (o da 403 döner), formGoster kilit kartını çizer
      if (planKilitli()) { ekBekliyor = ''; return {}; }
      return ekEkle(null);
    }).then(function (on) {
      if (!on || my !== tur) return;
      ekAdresTemizle();
      formGoster(null, '', my, on);
    });
  }
  /* ---- Kütüphaneden planla (?kutuphane=<id>) ---- */
  function kutAdresTemizle() {
    var q = location.search.replace(/([?&])kutuphane=[^&#]*(&|$)/, function (m, a, b) { return b ? a : ''; });
    if (q === '?') q = '';
    try { history.replaceState(null, '', location.pathname + q + location.hash); } catch (e) { /* adres aynı kalır */ }
  }
  // Izgaranın bıraktığı yayın yanıtı: aynı id, https url, en çok 10 dk önce. Okununca silinir (yenilemede yeniden kullanılmaz).
  function kutOku(id) {
    var x = null;
    try { x = JSON.parse(window.sessionStorage.getItem('smc-kut-yayin') || 'null'); } catch (e) { x = null; }
    try { window.sessionStorage.removeItem('smc-kut-yayin'); } catch (e) { /* kapalı */ }
    var yas = x ? Date.now() - Number(x.t) : NaN;
    if (!x || typeof x !== 'object' || String(x.id) !== String(id) || typeof x.url !== 'string' || !/^https:\/\//.test(x.url) || x.url.length > MAX_MEDIA || !(yas >= 0 && yas < 600000)) return null;
    return x;
  }
  function kutOn(x) {
    var on = { kut: true };
    if (!x) { on.kutHata = true; return on; }
    var mime = String(x.mime || x.type || '').toLowerCase(), video = x.tur === 'video' || /^video/.test(mime); // lint-izin: MIME ASCII anahtar
    on.media_url = x.url;
    on.media_type = video ? 'video' : 'image';
    on.li_bicim = video ? 'video' : 'image';
    on.kutAd = String(x.ad || '').slice(0, 120);
    on.platform = 'linkedin';
    // WebM: LinkedIn ve Instagram MP4 ister; kanal TikTok/YouTube'a geçer (?ek= ile aynı kural)
    if (video && mime !== 'video/mp4' && !/\.mp4$/i.test(urlYol(x.url))) { on.kutWebm = true; on.platform = ttAcik() ? 'tiktok' : ytAcik() ? 'youtube' : 'linkedin'; }
    return on;
  }
  function kutNot(on) {
    if (on.kutHata) return uyariKutu('uyari', L('Kütüphane dosyası forma aktarılamadı (sayfa yenilendi ya da 10 dakikadan eski). Kütüphanede yeniden Yayınla\'ya bas ya da Medya seç › Kütüphanem sekmesini kullan.', 'The library file couldn\'t be added to the form (the page was refreshed or it is older than 10 minutes). Press Publish in the Library again, or use Choose media › My library.'));
    if (on.kutWebm) return uyariKutu('uyari', L('Kütüphanedeki WebM video forma eklendi. LinkedIn ve Instagram yalnız MP4 kabul eder; bu video yalnız TikTok ya da YouTube\'da yayınlanabilir.', 'The WebM video from your library was added to the form. LinkedIn and Instagram only accept MP4, so this video can only go to TikTok or YouTube.'));
    var ad = on.kutAd || L('dosya', 'file');
    return uyariKutu('bilgi', L('Kütüphanedeki “' + ad + '” yayına hazırlandı ve forma eklendi. Metni yaz, gün ve saat seç, onaya gönder.', '“' + ad + '” from your library is ready to publish and was added to the form. Write the text, pick a day and time, and send it for approval.'));
  }
  function kutYukle(my) {
    yukleniyor();
    api('GET', '/publish/jobs').then(function (res) {
      if (my !== tur) return;
      if (!res.data || !res.data.ok) { sayfaHata(res, my); return; }
      destekYaz(res.data);
      var id = kutBekliyor;
      kutBekliyor = '';
      var on = kutOn(kutOku(id));
      kutAdresTemizle();
      formGoster(null, '', my, on);
    });
  }
  function taslakYukle(id, my) {
    aktifTaslak = id;
    yukleniyor();
    api('GET', '/publish/jobs').then(function (res) {
      if (my !== tur) return null;
      if (!res.data || !res.data.ok) { sayfaHata(res, my); return null; }
      destekYaz(res.data);
      // ykux2: kilitliyken form açılmaz; taslak okunmaz, ?ek dosyası yüklenmez, adres temizlenir, kilit kartı çizilir
      if (planKilitli()) {
        taslakBekliyor = 0; aktifTaslak = 0; ekBekliyor = '';
        try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* adres aynı kalır */ }
        kilitSayfa(my);
        return null;
      }
      if (ORNEK) return { d: ORNEK_TASLAK };
      return api('GET', '/app/drafts?before=' + (id + 1)).then(function (r2) {
        var x = r2.data && r2.data.ok && Array.isArray(r2.data.drafts) ? r2.data.drafts[0] : null;
        return { d: x && Number(x.id) === id ? x : null };
      });
    }).then(function (s) {
      if (!s || my !== tur) return;
      var on = taslakOn(id, s.d);
      taslakBekliyor = 0;
      return (ekBekliyor ? ekEkle(on) : Promise.resolve(on)).then(function (on2) {
        aktifTaslak = 0;
        if (my !== tur) return;
        try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* adres aynı kalır */ }
        formGoster(null, '', my, on2);
      });
    });
  }

  /* ---- ykux14 (A-1.7): kirli formdan çıkış ----
     Köke düşen bağlantı tıklaması (Vazgeç, "← Kuyruğa dön", "İçerik geçmişinden seç", "Bağlı hesaplar" …) form kirliyken durur ve kit
     onay penceresi açılır: "Değişiklikler kaydedilmedi", odak "Düzenlemeye dön"de (kit iptal düğmesi). "Çık" bağlantının gideceği yere
     götürür, koruma o çıkış için kalkar. Yeni sekmede açılan bağlantılar ve kendi tıklamasını durduran bağlantılar (hata özeti) geçer.
     Sayfadan çıkışta (ray, yenileme, sekme kapama) tarayıcının beforeunload onayı; ray bağlantılarının kendi penceresi kabuk fazında */
  var cikisSerbest = false;
  function cikisSor(k) {
    var o = { baslik: L('Değişiklikler kaydedilmedi', 'Unsaved changes'), metin: k.metin, tamam: L('Çık', 'Leave'), iptal: L('Düzenlemeye dön', 'Keep editing'), tehlike: true };
    var O = window.ckOdak, ck = window.ck;
    if (O && typeof O.onayDialog === 'function' && ck && typeof ck.onayla === 'function') return O.onayDialog(o);
    if (ck && typeof ck.onayla === 'function') return ck.onayla(o);
    return Promise.resolve(true); // kit yoksa tarayıcının yerel penceresi kullanılmaz: eski davranış (bağlantı gider)
  }
  if (kok) kok.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    var k = formKoru;
    if (!a || !k || !k.kirliMi() || (a.getAttribute('target') || '') === '_blank' || !/^(#|\/|https?:)/.test(a.getAttribute('href') || '')) return;
    e.preventDefault();
    var hedef = a.getAttribute('href');
    cikisSor(k).then(function (cik) {
      if (!cik || formKoru !== k || !k.form.isConnected) return;
      cikisSerbest = true;
      if (hedef.charAt(0) === '#') { formKoru = null; cikisSerbest = false; if (location.hash === hedef) rota(true); else location.hash = hedef; }
      else location.href = hedef;
    });
  });
  // ykux14 (inceleme 8): beforeunload dinleyicisi ilk form açılınca bir kez kurulur; örnek kipte kurulmaz (kabuktaki ORNEK_KIP kuralı).
  // Form açılmayan ziyarette (liste, takvim, ayrıntı) dinleyici yok
  var koruDinliyor = false;
  function koruDinle() {
    if (koruDinliyor || ORNEK) return;
    koruDinliyor = true;
    window.addEventListener('beforeunload', function (e) {
      if (cikisSerbest || !formKoru || !formKoru.kirliMi()) return;
      e.preventDefault();
      e.returnValue = '';
    });
  }

  /* ---- Başlat ---- */
  window.addEventListener('hashchange', function () { rota(false); });
  // ykux1: görünürlük dönüşünde (sekme ya da geri/ileri önbelleği) ayrıntı okunur; gizlenince tazeleme uyur
  document.addEventListener('visibilitychange', function () { if (gorunurMu()) tazeleDonus(); else tazeleUyut(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) tazeleDonus(); });
  // ykux5: aynı kural liste ve takvim için
  document.addEventListener('visibilitychange', function () { if (gorunurMu()) listeDonus(); else listeUyut(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) listeDonus(); });
  rota(true);
})();
