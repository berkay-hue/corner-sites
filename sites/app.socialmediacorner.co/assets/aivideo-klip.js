/* aivideo-klip.js — SmcAvKlip (F14-4): yaratıcı filmin özel sahnelerinde Pexels gerçek video klibini <canvas>'a çizer.
   SAYFAYA BAĞLI DEĞİL: k5 birleştirmesinde ai-video.html + en/ai-video.html'e motordan ÖNCE defer ile eklenir
   (bkz. ~/smc-ai-video/F14-DURUM.md "Birleştirmede yapılacak"). Yüklenmediyse motor/disa kancaları hiçbir şey yapmaz.
   Kayıt: kur(liste) — /gen/aivideo yanıtının `klip` dizisi [{ sahne_i, id, url, w, h, sure, yazar, yazar_url, pexels_url, hd?, kisi? }].
     Yalnız https://videos.pexels.com/ URL'si ve sonlu id kabul edilir (worker klipGecerli ile aynı kural), en çok AZAMI_KLIP (3)
     farklı video; F16: kapak (sahne 0) da klip alabilir. Film sahnesi yalnız `klip` sorgusunu taşır; kayıt burada, sahne_i ile tutulur.
   Çizim: klipCiz(c, sahne, t, opt) → true (klip + perde çizildi) | false (çizilmedi; çağıran zeminle aynen devam eder).
     c = motorun çizim bağlamı ({ ctx, film, P, w, h }), sahne = sahne indeksi, t = sahnenin yerel zamanı (sn),
     opt.perde: 'bitmap' → rgba(0,0,0,0.4) (k5 bitmap dalı), 'sade' → c.P.zemin α 0,75 (yedek sade dal), yoksa perde yok.
     Sıra (plan §7): zemin (çağıran) → klip (cover kırpma) → perde → bitmap / sade metin (çağıran).
     Motor kancası, bitmap dalında zemin fillRect'inden HEMEN SONRA ve drawImage(bmp)'den ÖNCE; sade dalda sadeCiz'in zemin
     fillRect'inden sonra çağrılır. Böylece k3/k5 kodu çökse ya da kare gelmese de (yedek dal) klip + yedek metin görünür.
   Video havuzu: en çok 2 <video> (şimdiki + sıradaki; geçişin ilk GECIS_PAY sn'sinde şimdiki + önceki). DOM'a eklenmez.
     crossOrigin="anonymous" (tuval kirlenmez, VideoFrame çalışır), preload="metadata", muted, playsinline. Sahne bitince
     pause + removeAttribute('src') + load() ile bırakılır.
   Zaman: kısa klipte ping-pong (u = t mod 2D; s = u ≤ D ? u : 2D − u; D = süre − PAY). playbackRate < 0 yok; hep seek.
     Önizleme: video duraklı; |currentTime − hedef| > ESIK ve seeking değilse seek (studyo-motor.js sapma eşiği kalıbı);
     seeked/loadeddata'da ayarla({ kirli }) geri çağrısı yeniden çizim ister. Dışa aktarma: her kareden önce
     await klipHazir(film, t) → currentTime = hedef + seeked bekleme (zaman aşımıyla); sonra klipCiz seek etmeden çizer.
   Hata: yüklenemeyen/CORS'suz/bozuk ya da 2 kez zaman aşımına düşen klip sessizce bozuk işaretlenir, bir daha denenmez; klipCiz false döner (zemin).
   F14-5b ön yükleme: klipCiz/klipHazir klipsiz sahnede (kapak, AI sahnesi) de havuzu düzenler; sıradaki klipli sahne açılır
     (metadata), başlangıcına ONCEDEN sn kala ısıtılır (preload='auto' + ilk kareye konum) — ilk karede yükleme beklemesi olmaz.
   F14-5b açılış: klip sahnenin ilk ACILIS sn'sinde (30 fps'te 8 kare) siyahtan açılır: siyah dolgu + klip globalAlpha 0→1
     (yalnız klip katmanı; perde ve üstteki AI bitmap'i etkilenmez). opt.acilis (sn) rampanın başladığı yerel an: motor zemin
     geçişli sahnede gelen sahnenin ilk görünen karesini verir (dip örtüsünün görünmez ilk yarısında rampa harcanmaz).
     Sahne sonunda solma yok: klip son kareye dek tam görünür, geçiş kesin (ya da motorun 0.45 dip örtüsü).
   Atıf (F14-5): atif(sahne_i) / atiflar() → { yazar, yazar_url, pexels_url } ("Video: Ad / Pexels").
   F14-6 dışa aktarma kilidi: disaBasla()/disaBitir() (sayaç; disa.js aktar/kapak başında/sonunda) arasında yalnız
     disaCiz(fn) içindeki klipCiz havuzu düzenler/çizer; önizlemenin klipCiz'i false döner (duzenle yok, seek yok), kirli geri
     çağrısı susar. Yoksa önizleme (kirli → cizKare → klipCiz → duzenle) dışa aktarmanın videolarını serbest bırakıp her kareyi
     zaman aşımına düşürüyordu (canlı teşhis: sahne 6'da 1136 çağrının 997'si önizlemeden; tüm klipler bozuk). Kilit kalkınca
     kirli bir kez çağrılır (önizleme tazelenir).
   F16 arka plan sürekliliği (sahneler arası "karanlık olup açılma" yok):
     - Kayıt sahne_i ≥ 0 (kapak dahil her sahne klip alabilir); `bas` (sn) aynı videoyu paylaşan ardışık sahnelerde videonun
       kaldığı yer: hedef = klipZaman(bas + t). AZAMI_KLIP artık farklı VİDEO (id) sayısıdır; sahne sayısı sınırsız.
     - Havuz video id'siyle anahtarlanır: aynı videoyu paylaşan sahneler tek <video> öğesini kullanır (AZAMI_VIDEO = 2 öğe).
     - Açılış: önceki sahne de klipliyse (ya da film başı, sahne 0) opt.onceKlip → rampa yok (k = 1); rampa gerekiyorsa
       siyah yerine zemin rengi (c.Z || c.P.zemin) üstünden açılır.
     - Parlaklığa uyan perde: video id başına bir kez (ilk loadeddata, yoksa ilk çizim) 8×8 tuvalde ortalama parlaklık Y (0–255)
       ölçülür, 0,05'e yuvarlanır ve önbelleğe alınır (dışa aktarma aynı değeri kullanır): bitmap α = sınır(1 − 70/Y, 0,2, 0,6);
       sade α = sınır(1 − 70/Y, 0,6, 0,75). Ölçülemezse (CORS, tuval yok) eski sabitler (0,4 / 0,75).
     - Seek titremesi: seek isteğinden hemen önce son geçerli kare küçük bir tuvale alınır; video seeking iken kare verisi yoksa
       (readyState < 2) zemin yerine bu kare çizilir.
   K5 Kütüphane varlığı (kaynak 'varlik'): kur kaydı { sahne_i, kaynak: 'varlik', id (varlık no), tur: gorsel|logo|video, url } —
     url /imza'nın imzalı https://…/v/<id>?s=… adresi (blob DEĞİL); id URL'deki no ile aynı olmalı. Yalnız tur 'ozel' sahnede çizilir.
     Video: Pexels ile aynı seek/cover/ping-pong havuzu (anahtar 'v' + id, AZAMI_KLIP'e sayılmaz). Görsel/logo: <img crossOrigin=anonymous>
     cover kırpma, sahnenin [i−1, i+2] penceresinde tutulur. İmza süresi dolunca (/v/ 403 → error) ayarla({ imza }) ile bir kez yenilenir,
     src yeni URL'ye geçer ve çizim/seek kaldığı yerden sürer; başarılı yüklemeye dek ikinci yenileme yok, kayıt başına en çok YENILE_AZAMI.
     Video imzası ayrıca süresi dolmadan önce yenilenir (kayıt alindi ms + GECERLI_MS ≤ şimdi: klipCiz, tekHazir, stalled/waiting) —
     403 alan Range isteği her tarayıcıda 'error' vermez (Chrome yalnız stalled/waiting verebilir; klip donar, dışa aktarma durur).
     Önden yenileme düşerse video bozulmaz (eski adres sürer, TAZE_BEKLE sonra yeniden denenir); alindi yoksa imza GECERLI_MS'den 3 dk kısa sayılır.
     Yenileme de düşerse bozuk (zemin). Varlıkta atıf yok (atif → null), kisi → null. F14-6 kilidi varlık için de aynen geçerli.
   Tek genel ad window.SmcAvKlip; Node'da module.exports (test: sahte video/tuval, ayarla({ olustur, tuval })). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const api = node ? kur(kok, require('./aivideo-sema.js')) : kur(kok, kok.SmcAvSema);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvKlip) kok.SmcAvKlip = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, Sema) {
  'use strict';

  const AZAMI_VIDEO = 2, AZAMI_KLIP = 3;
  const ESIK = 0.04;        // önizleme sapma eşiği (sn)
  const PAY = 0.05;         // klip sonundan pay: son kareye seek bazı tarayıcılarda boş kare verir
  const ILERI = 0.001;      // F14-1: currentTime = t + 0.001 (kare sınırında bir önceki kareye düşmesin)
  const GECIS_PAY = 0.5;    // notr geçiş 8 kare ≈ 0,27 sn; önceki sahnenin klibi bu süre tutulur
  const BEKLE_MS = 4000;    // dışa aktarmada kare başına en uzun bekleme
  const ZAMAN_ASIMI = 2;     // F14 inceleme 3: bir klip 2 kez zaman aşımına düşerse bozuk sayılır (klip başına en çok 2 × BEKLE_MS)
  const ONCEDEN = 2.5;      // F14-5b: sıradaki klip sahne başlangıcından bu kadar sn önce ısıtılır (preload auto + ilk kare)
  const ACILIS = 0.25;      // F14-5b: siyahtan açılış süresi (sn; 30 fps'te 8 kare: k = 0, 1/7,5 … 1)
  const PERDE_BITMAP = 'rgba(0,0,0,0.4)', PERDE_SADE_ALFA = 0.75;
  const BAS_MAX = 600;      // F16: bas üst sınırı (sn; worker KLIP_BAS_MAX ile aynı)
  const PARLAK_ESIK = 70;   // F16: α = 1 − 70/Y (Y: 0–255 ortalama parlaklık)
  const ZINCIR_PAY = 0.25;  // F16 inceleme: sunucu bas'ı ile kare süresi farkı bu kadarsa sahne öncekinin devamı sayılır (sn)
  const PERDE_BITMAP_ARALIK = Object.freeze([0.2, 0.6]), PERDE_SADE_ARALIK = Object.freeze([0.6, 0.75]);
  const URL_RE = /^https:\/\/videos\.pexels\.com\//;
  const VARLIK_TUR = Object.freeze(['gorsel', 'logo', 'video']); // K5: sunucu VARLIK_SAHNE_TUR ile aynı
  const VARLIK_URL_RE = /^https:\/\/[^/?#\s]+\/v\/([1-9]\d{0,15})\?/; // K5: imzalı /v/<id>?s=…&h=…
  const YENILE_AZAMI = 8;   // K5: kayıt başına en çok imza yenileme (900 sn imza → uzun dışa aktarmada da yeter)
  const GECERLI_MS = 780000; // K5: imza 900 sn geçerli; alındıktan 13 dk sonra video imzası önden yenilenir (2 dk pay)
  const TAZE_BEKLE = 30000;  // K5: önden yenileme düşerse yeniden denemeden önce beklenen süre (ms)

  let kayit = new Map();    // sahne_i → kayıt
  const havuz = new Map();  // F16: video id → { id, i (açan sahne), v, k, hata, konum, yuk, son }
  const resimler = new Map(); // K5: varlık görseli id ('v' + no) → { id, i, v (<img>), k, hata, hazir, dur }
  const parlak = new Map(); // F16: video id → ölçülen ortalama parlaklık Y (0–255; ölçülemediyse null). kur() silmez (aynı video aynı perde)
  const ayar = { belge: null, olustur: null, kirli: null, tuval: null, resim: null, imza: null, simdi: null };
  let sonEkran = null;      // titreme: bırakılan videonun son geçerli karesi { t (tuval), id } — yeni klip kare verene dek yedek
  let disa = 0, izin = false, bekleyenKur = null; // F14-6: dışa aktarma kilidi (sayaç) + disaCiz içindeyiz

  const sonlu = x => typeof x === 'number' && Number.isFinite(x);
  const metin = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const httpsUrl = x => typeof x === 'string' && /^https:\/\//.test(x) && x.length <= 500 ? x : '';
  /* simdi() → ms; test ayarla({ simdi }) ile saati verir */
  function simdi() {
    if (typeof ayar.simdi === 'function') { try { const t = Number(ayar.simdi()); if (sonlu(t)) return t; } catch (e) { /* yok */ } }
    return Date.now();
  }

  /* varlikUrl(u, no) → u yalnız imzalı /v/<no>? adresiyse (no URL'dekiyle aynı), değilse '' */
  function varlikUrl(u, no) {
    if (typeof u !== 'string' || u.length > 2000) return '';
    const m = VARLIK_URL_RE.exec(u);
    return m && Number(m[1]) === no ? u : '';
  }
  function temizKayit(k) {
    if (!k || typeof k !== 'object') return null;
    if (k.kaynak === 'varlik') {
      const i = k.sahne_i, no = k.id;
      if (!Number.isInteger(i) || i < 0 || !Number.isSafeInteger(no) || no <= 0 || !VARLIK_TUR.includes(k.tur)) return null;
      const url = varlikUrl(k.url, no);
      if (!url) return null;
      const t = simdi(), alindi = sonlu(k.alindi) && k.alindi > 0 ? Math.min(k.alindi, t) : t - 600000; // K5: imzanın alındığı an (ms)
      return {
        sahne_i: i, kaynak: 'varlik', vid: no, id: 'v' + no, tur: k.tur, resim: k.tur !== 'video', url, alindi,
        w: 0, h: 0, sure: 0, yazar: '', yazar_url: '', pexels_url: '', kisi: false, bozuk: false, bas: 0, yenilendi: false, yenileSay: 0,
      };
    }
    const i = k.sahne_i, id = typeof k.id === 'string' ? Number(k.id) : k.id;
    if (!Number.isInteger(i) || i < 0 || !sonlu(id)) return null;
    if (typeof k.url !== 'string' || k.url.length > 2000 || !URL_RE.test(k.url)) return null;
    return {
      sahne_i: i, id, url: k.url,
      w: sonlu(k.w) && k.w > 0 ? k.w : 0, h: sonlu(k.h) && k.h > 0 ? k.h : 0,
      sure: sonlu(k.sure) && k.sure > 0 ? k.sure : 0,
      yazar: metin(k.yazar, 120), yazar_url: httpsUrl(k.yazar_url), pexels_url: httpsUrl(k.pexels_url),
      kisi: k.kisi === true, bozuk: false,
      bas: sonlu(k.bas) && k.bas > 0 ? Math.min(BAS_MAX, k.bas) : 0, // F16: paylaşılan videoda sahnenin başladığı yer (sn)
    };
  }

  /* kur(liste, o?) → kayıtlı klip sayısı. Her yeni film/yanıtta çağrılır; kur([]) temizler. Eski videolar bırakılır.
     Dışa aktarma sürerken ertelenir (eski kayıt sayısı döner); disaBitir'de uygulanınca o.uygulandi() çağrılır. */
  function kur(liste, o) {
    /* F14-6: dışa aktarma sürerken kayıt yeniden kurulmaz (aktarma eski film kopyasının videolarını kullanır); son istek disaBitir'de uygulanır */
    if (disa > 0) { bekleyenKur = [liste, o]; return kayit.size; }
    birak();
    sonEkran = null;
    kayit = new Map();
    kOnbellek = { film: null, imza: '', K: null };
    if (o) ayarla(o);
    /* F16: sınır farklı video sayısıdır (aynı videoyu paylaşan sahneler bir sayılır); sahne sayısı sınırsız */
    const idler = new Set();
    for (const x of Array.isArray(liste) ? liste : []) {
      const k = temizKayit(x);
      if (!k || kayit.has(k.sahne_i)) continue;
      if (k.kaynak !== 'varlik') { // K5: kütüphane varlığı Pexels video sınırına sayılmaz
        if (!idler.has(k.id) && idler.size >= AZAMI_KLIP) continue;
        idler.add(k.id);
      }
      kayit.set(k.sahne_i, k);
    }
    return kayit.size;
  }

  /* ayarla({ belge, olustur, kirli, tuval, resim, imza, simdi }) — olustur(): sahte video (test); kirli(): önizlemede seeked/loadeddata sonrası yeniden çiz;
     tuval(w, h): F16 parlaklık ölçümü / son kare için tuval (test; yoksa belge.createElement('canvas') ya da OffscreenCanvas);
     K5 resim(): sahte <img> (test); imza(no) → yeni imzalı URL (dize ya da { url }; Promise olabilir) — süresi dolan varlık için;
     simdi() → ms (test saati; yoksa Date.now) */
  function ayarla(o) {
    for (const a of ['belge', 'olustur', 'kirli', 'tuval', 'resim', 'imza', 'simdi']) if (o && a in o) ayar[a] = o[a] || null;
  }

  /* kapak(vw, vh, w, h) → { sx, sy, sw, sh } kaynak dikdörtgeni: object-fit: cover (ortadan kırp, en-boy korunur) */
  function kapak(vw, vh, w, h) {
    if (!(vw > 0 && vh > 0 && w > 0 && h > 0)) return null;
    const o = Math.max(w / vw, h / vh), sw = w / o, sh = h / o;
    return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
  }

  const etkinSure = D => (D > 2 * PAY ? D - PAY : Math.max(0, D / 2));
  /* klipZaman(t, D) → klip içi zaman: t ≤ D ise t, değilse ping-pong (ileri-geri). D = etkin süre (sondan PAY düşülmüş). */
  function klipZaman(t, D) {
    t = sonlu(t) && t > 0 ? t : 0;
    if (!(D > 0)) return 0;
    if (t <= D) return t;
    const u = t % (2 * D);
    return u <= D ? u : 2 * D - u;
  }
  /* hedefZaman(t, sure, bas?) → seek hedefi: klipZaman(bas + t) + ILERI, [0, etkin süre] içinde.
     F16: bas = aynı videoyu paylaşan sahnenin videodaki başlangıcı (önceki sahnelerin toplam süresi); bas = 0 ise eskisiyle aynı. */
  function hedefZaman(t, sure, bas) {
    const D = etkinSure(sure);
    const b = sonlu(bas) && bas > 0 ? bas : 0;
    return Math.min(D, klipZaman((sonlu(t) && t > 0 ? t : 0) + b, D) + ILERI);
  }
  const sureAl = g => (sonlu(g.v.duration) && g.v.duration > 0 ? g.v.duration : g.k.sure);

  function videoYap() {
    if (ayar.olustur) return ayar.olustur();
    const b = ayar.belge || kok.document;
    return b && typeof b.createElement === 'function' ? b.createElement('video') : null;
  }

  function serbest(id) {
    const g = havuz.get(id);
    if (!g) return;
    havuz.delete(id);
    if (g.sonVar && g.son) sonEkran = { t: g.son, id }; // titreme: öğe bırakılınca son geçerli karesi yedekte kalır
    try { g.v.pause(); } catch (e) { /* yok */ }
    try { g.v.removeAttribute('src'); g.v.load(); } catch (e) { /* yok */ }
  }
  /* birak() — tüm videoları (K5: ve varlık görsellerini) bırakır (film kapanınca, sayfadan çıkınca); kayıt kalır */
  function birak() { for (const id of [...havuz.keys()]) serbest(id); for (const id of [...resimler.keys()]) resimBirak(id); }
  /* bozukYap(id) — F16: bir video bozulunca onu paylaşan tüm sahnelerin kaydı bozuk sayılır */
  function bozukYap(id) { for (const k of kayit.values()) if (k.id === id) k.bozuk = true; }
  /* gAl(i) → sahne i'nin video öğesi (havuzda, id ile; K5 varlık görselinde resimler'de) ya da undefined */
  const gAl = i => { const k = kayit.get(i); return k ? (k.resim ? resimler.get(k.id) : havuz.get(k.id)) : undefined; };

  /* ---------- K5 varlık: görsel öğesi + imza yenileme ---------- */
  const gSahip = g => (g.k.resim ? resimler : havuz).get(g.id) === g;
  /* durBildir(g, ok) — tekHazir bekleyenlerine sonuç (yükleme bitti / düştü) */
  function durBildir(g, ok) { if (g.dur) for (const f of [...g.dur]) try { f(ok); } catch (e) { /* yok */ } }
  function kirliIste(i) { if (ayar.kirli && !disa) try { ayar.kirli(i); } catch (e) { /* yok */ } }
  /* basarili(g) — varlık yüklendi: aynı varlığı paylaşan kayıtlarda yenileme hakkı yeniden açılır (sonraki süre dolumu için) */
  function basarili(g) { g.yeniliyor = false; for (const k of kayit.values()) if (k.id === g.id) k.yenilendi = false; }
  /* bozukDus(g) — varlık yüklenemedi ve yenilenemedi: bozuk (sessizce zemin), öğe bırakılır, bekleyenler false alır */
  function bozukDus(g) {
    g.hata = true; g.yeniliyor = false;
    bozukYap(g.id);
    if (gSahip(g)) { if (g.k.resim) resimBirak(g.id); else serbest(g.id); }
    durBildir(g, false);
    kirliIste(g.i);
  }
  /* yenile(g, uygula) → bool: imza süresi dolmuş (ya da 403) varlık için ayar.imza(no) ile bir kez yeni URL ister; gelince aynı varlığı
     paylaşan kayıtların url'si güncellenir ve öğe hâlâ havuzdaysa uygula(url) (src değişir, kaldığı yerden sürer). Başarılı yüklemeye
     dek ikinci yenileme yok (sonsuz döngü yok); kayıt başına en çok YENILE_AZAMI. false → çağıran bozuk sayar.
     yumusak (önden yenileme): düşerse bozuk sayılmaz (öğe hata vermediyse eski adres sürer), TAZE_BEKLE sonra yeniden denenir.
     g.yp: yenileme bitince (src değişince ya da düşünce) çözülen söz (tekHazir bekler). */
  function yenile(g, uygula, yumusak) {
    const k = g.k;
    if (k.kaynak !== 'varlik' || k.yenilendi || k.yenileSay >= YENILE_AZAMI || typeof ayar.imza !== 'function') return false;
    for (const x of kayit.values()) if (x.id === k.id) { x.yenilendi = true; x.yenileSay = (x.yenileSay || 0) + 1; }
    g.yeniliyor = true;
    const K0 = kayit;
    const dus = () => {
      if (kayit !== K0) return; // film/kayıt değişti: eski öğe zaten bırakıldı
      if (!yumusak || g.hata || g.v && g.v.error) return bozukDus(g);
      g.yeniliyor = false; g.tazeT = simdi() + TAZE_BEKLE;
      for (const x of kayit.values()) if (x.id === k.id) x.yenilendi = false;
    };
    g.yp = new Promise(r => r(ayar.imza(k.vid))).then(x => {
      const u = varlikUrl(x && typeof x === 'object' ? x.url : x, k.vid);
      if (kayit !== K0) return;
      if (!u) return dus();
      const t = simdi();
      for (const y of kayit.values()) if (y.id === k.id) { y.url = u; y.alindi = t; }
      if (gSahip(g) && !g.hata) uygula(u); else g.yeniliyor = false;
    }, dus).then(() => {}, () => {});
    return true;
  }
  /* taze(g) → bool: varlık videosunun imzası dolmak üzereyse (alindi + GECERLI_MS) önden yenilemeyi başlatır (src değişir) */
  function taze(g) {
    const k = g && g.k;
    if (!k || k.kaynak !== 'varlik' || k.resim || g.hata || g.yeniliyor || !g.uygula || havuz.get(g.id) !== g) return false;
    const t = simdi();
    if (!sonlu(k.alindi) || t < k.alindi + GECERLI_MS || (g.tazeT && t < g.tazeT)) return false;
    return yenile(g, g.uygula, true);
  }
  function resimYap() {
    if (ayar.resim) return ayar.resim();
    const b = ayar.belge || kok.document;
    return b && typeof b.createElement === 'function' ? b.createElement('img') : null;
  }
  /* resimAl(i) → sahne i'nin varlık görseli öğesi (id başına bir <img>; crossOrigin anonymous → tuval kirlenmez, VideoFrame çalışır) */
  function resimAl(i) {
    const k = kayit.get(i);
    if (!k || !k.resim) return null;
    if (resimler.has(k.id)) return resimler.get(k.id);
    if (k.bozuk) return null;
    const id = k.id;
    try {
      const v = resimYap();
      if (!v) return null;
      const g = { id, i, v, k, hata: false, hazir: false, dur: new Set() };
      v.crossOrigin = 'anonymous';
      v.decoding = 'async';
      v.addEventListener('load', () => {
        if (!gSahip(g)) return;
        g.hazir = true; basarili(g); parlakOlc(g); durBildir(g, true); kirliIste(i);
      });
      v.addEventListener('error', () => {
        if (!gSahip(g)) return;
        if (yenile(g, u => { v.src = u; })) return;
        bozukDus(g);
      });
      resimler.set(id, g);
      v.src = k.url;
      return g;
    } catch (e) {
      bozukYap(id);
      resimler.delete(id);
      return null;
    }
  }
  function resimBirak(id) {
    const g = resimler.get(id);
    if (!g) return;
    resimler.delete(id);
    try { g.v.removeAttribute('src'); } catch (e) { /* yok */ }
    durBildir(g, false);
  }
  /* boyut(g) → [w, h] kare verisi varsa (video readyState ≥ 2 / görsel yüklü), yoksa null */
  function boyut(g) {
    const v = g.v;
    if (g.k.resim) return g.hazir && v.naturalWidth > 0 && v.naturalHeight > 0 ? [v.naturalWidth, v.naturalHeight] : null;
    return v.readyState >= 2 && v.videoWidth > 0 ? [v.videoWidth, v.videoHeight] : null;
  }

  /* tuvalYap(w, h) → 2B bağlamlı tuval ya da null (F16 parlaklık ölçümü + son kare) */
  function tuvalYap(w, h) {
    try {
      let t = null;
      if (ayar.tuval) t = ayar.tuval(w, h);
      else {
        const b = ayar.belge || kok.document;
        if (b && typeof b.createElement === 'function') t = b.createElement('canvas');
        else if (typeof kok.OffscreenCanvas === 'function') t = new kok.OffscreenCanvas(w, h);
      }
      if (!t) return null;
      t.width = w; t.height = h;
      return t.getContext && t.getContext('2d') ? t : null;
    } catch (e) { return null; }
  }
  /* parlakOlc(g) — F16: video id başına bir kez ortalama parlaklık (Rec. 601 luma, 8×8 küçültme). Kare verisi yoksa ölçmez (sonra yine denenir);
     CORS/tuval hatasında null yazılır (eski sabit perde). */
  function parlakOlc(g) {
    const id = g.k.id, v = g.v;
    if (parlak.has(id) || !boyut(g)) return;
    let Y = null;
    try {
      const t = tuvalYap(8, 8), x = t && t.getContext('2d');
      if (x) {
        x.drawImage(v, 0, 0, 8, 8);
        const d = x.getImageData(0, 0, 8, 8).data;
        let top = 0, n = 0;
        for (let j = 0; j + 3 < d.length; j += 4) if (d[j + 3] > 0) { top += 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]; n++; }
        if (!n) return; // titreme: saydam (çözülmemiş) kare ölçülmez, sonra yine denenir — yoksa Y = 0 kalıcı en koyu perde olur
        Y = top / n;
      }
    } catch (e) { Y = null; }
    parlak.set(id, sonlu(Y) ? Y : null);
  }
  const yuvarla = a => Math.round(a * 20) / 20;
  /* perdeAlfa(Y, aralik) → 1 − 70/Y, aralığa kırpılıp 0,05'e yuvarlanmış; Y yoksa null */
  function perdeAlfa(Y, A) {
    if (!sonlu(Y)) return null;
    const a = Y > 0 ? 1 - PARLAK_ESIK / Y : -Infinity;
    return yuvarla(Math.min(A[1], Math.max(A[0], a)));
  }
  /* doluMu(t) → tuvalin ortası boyalı mı (alfa > 0). Titreme: hiç çözülmemiş / tarayıcının askıya aldığı duran video drawImage'da
     saydam kare verir; bu kare yedek alınırsa seeking boyunca siyah perde görünür. Okuma hatasında (CORS) dolu sayılır. */
  function doluMu(t) {
    try {
      const d = t.getContext('2d').getImageData(t.width >> 1, t.height >> 1, 1, 1).data;
      return !(d && d.length >= 4) || d[3] > 0;
    } catch (e) { return true; }
  }
  /* sonKareAl(g, c) — F16: seek isteğinden önce görünen kare küçük tuvale alınır (en çok 540 px yükseklik; seeking'de yedek).
     Titreme düzeltmesi: kare önce ikinci tuvale çizilir, yalnız doluysa yedekle yer değiştirir — boş kare eski geçerli yedeği ezmez. */
  function sonKareAl(g, c) {
    const v = g.v;
    if (!(v.readyState >= 2) || !(v.videoWidth > 0)) return;
    try {
      const r = kapak(v.videoWidth, v.videoHeight, c.w, c.h);
      if (!r) return;
      const o = Math.min(1, 540 / c.h), w = Math.max(1, Math.round(c.w * o)), h = Math.max(1, Math.round(c.h * o));
      if (!g.yeni || g.yeni.width !== w || g.yeni.height !== h) g.yeni = tuvalYap(w, h);
      if (!g.yeni) return;
      g.yeni.getContext('2d').drawImage(v, r.sx, r.sy, r.sw, r.sh, 0, 0, w, h);
      if (!doluMu(g.yeni)) return;
      const t = g.son; g.son = g.yeni; g.yeni = t && t.width === w && t.height === h ? t : null;
      g.sonVar = true;
    } catch (e) { /* eski yedek kalır */ }
  }

  function videoAl(i) {
    const k = kayit.get(i);
    if (!k) return null;
    if (havuz.has(k.id)) return havuz.get(k.id);
    if (k.bozuk || havuz.size >= AZAMI_VIDEO) return null;
    const id = k.id;
    let v;
    try {
      v = videoYap();
      if (!v) return null;
      const g = { id, i, v, k, hata: false, dur: new Set() };
      v.crossOrigin = 'anonymous';
      v.preload = 'metadata';
      v.muted = true;
      v.playsInline = true;
      if (typeof v.setAttribute === 'function') { v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); } // F14-5b inceleme: iOS Safari öznitelik ister
      g.uygula = u => { g.konum = false; g.yuk = false; v.src = u; }; // K5: yeni imzalı adres → src değişir, seek kaldığı yerden sürer
      v.addEventListener('error', () => {
        if (k.kaynak === 'varlik') { // K5: imza süresi doldu (403) → bir kez yenile
          if (havuz.get(id) === g && g.yeniliyor && !g.hata) return; // önden yenileme sürüyor: yeni src gelir
          if (havuz.get(id) === g && yenile(g, g.uygula)) return;
          g.yeniliyor = false;
          durBildir(g, false);
        }
        g.hata = true; bozukYap(id); if (havuz.get(id) === g) serbest(id);
      });
      const kirli = () => { if (ayar.kirli && !disa) try { ayar.kirli(i); } catch (e) { /* yok */ } };
      v.addEventListener('seeked', kirli);
      v.addEventListener('loadeddata', () => { if (k.kaynak === 'varlik') basarili(g); parlakOlc(g); kirli(); });
      if (k.kaynak === 'varlik') { // K5: 403 Range isteği error yerine yalnız stalled/waiting verebilir → süresi dolduysa yenile
        const tz = () => { if (taze(g)) kirli(); };
        v.addEventListener('stalled', tz);
        v.addEventListener('waiting', tz);
      }
      havuz.set(id, g);
      v.src = k.url;
      return g;
    } catch (e) {
      bozukYap(id);
      if (havuz.has(id)) serbest(id);
      return null;
    }
  }

  /* isit(g) — F14-5b: videoyu tam yüklemeye açar ve ilk kareye (hedefZaman(0)) konumlar; çizim yapmaz. Kare verisi yoksa (readyState < 2)
     seek edilir: preload'u yok sayan tarayıcılarda (mobil Safari) da ilk kare indirilip çözülür.
     F14-5b inceleme: yalnız KONUMLANMAMIŞ videoda bir kez seek (g.konum; klipCiz/tekHazir seek'i de işaretler) — geçişin p < 0,5
     karelerinde önceki sahne çizilirken gelen video geri sarılmaz. readyState 0'da bir kez load() (iOS Safari metadata'yı başlatmaz). */
  function isit(g, bas) {
    const v = g.v;
    if (v.preload !== 'auto') v.preload = 'auto';
    if (!(v.readyState >= 1)) { if (!g.yuk) { g.yuk = true; try { v.load(); } catch (e) { /* yok */ } } return; }
    if (g.konum || v.seeking) return;
    g.konum = true;
    /* titreme: konum zaten ilk kareyse de bir kez seek edilir — hiç seek edilmemiş duran video Chrome'da çizilince saydam kare verir */
    v.currentTime = hedefZaman(0, sureAl(g), bas); // F16: paylaşılan videoda sahnenin başladığı yer
  }
  /* kAl(film, fps) → Sema.sahneKareleri, film + fps + bpm + vuruşlar imzasıyla önbellekli (F14-5b inceleme: kare başına yeniden hesap yok) */
  let kOnbellek = { film: null, imza: '', K: null };
  function kAl(film, fps) {
    const imza = film.bpm + '|' + fps + '|' + film.sahneler.map(s => s.vurus).join(',');
    if (kOnbellek.film !== film || kOnbellek.imza !== imza) kOnbellek = { film, imza, K: Sema.sahneKareleri(film, fps) };
    return kOnbellek.K;
  }
  /* basAl(film, i, fps?, K?) → sahnenin videodaki etkin başlangıcı (sn). F16 inceleme: sunucu bas'ı 0,1 sn'ye yuvarlanmış sahne
     sürelerinin toplamıdır; istemci süreyi karelerle ölçer (Sema.sahneKareleri) — fark sınırların bir kısmında ESIK'i aşıp kesmede/
     geçişte küçük sıçrama ve dışa aktarmada fazladan seek yapıyordu. Önceki sahne AYNI videoyu kullanıyor ve kayıtlı bas önceki sahnenin
     devamıyla (bas₍i−1₎ + kare süresi) ZINCIR_PAY içinde uyuşuyorsa etkin bas = etkin bas₍i−1₎ + K[i−1].kare/fps (iki yan aynı ana düşer;
     motorun geçişteki önceki sahne anı K[i−1].kare/fps + yerel ile birebir). Değilse kayıtlı bas aynen. Kayıt + K başına önbellekli. */
  let basOnbellek = { kayit: null, K: null, B: null };
  function basAl(film, i, fps, K) {
    const k = kayit.get(i);
    if (!k) return 0;
    try {
      fps = fps || 30;
      K = Array.isArray(K) && K.length ? K : kAl(film, fps);
      if (basOnbellek.kayit !== kayit || basOnbellek.K !== K) basOnbellek = { kayit, K, B: new Map() };
      const B = basOnbellek.B;
      if (B.has(i)) return B.get(i);
      let b = k.bas;
      const o = kayit.get(i - 1);
      if (o && o.id === k.id && k.bas > 0 && K[i - 1]) {
        const d = K[i - 1].kare / fps;
        if (Math.abs(k.bas - o.bas - d) <= ZINCIR_PAY) b = Math.min(BAS_MAX, basAl(film, i - 1, fps, K) + d);
      }
      B.set(i, b);
      return b;
    } catch (e) { return k.bas; }
  }
  /* kalanSure(film, i, t, j, fps, K?) → sahne i'nin yerel t anından sahne j'nin başına kalan sn */
  function kalanSure(film, i, t, j, fps, K) {
    K = Array.isArray(K) && K[j] ? K : kAl(film, fps);
    return (K[j].bas - K[i].bas) / fps - (sonlu(t) ? t : 0);
  }

  const klipli = (film, i) => {
    const k = kayit.get(i), S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    if (!k || k.bozuk || !S[i]) return false;
    if (k.kaynak === 'varlik') return S[i].tur === 'ozel'; // K5: varlık sahnesinde klip sorgusu yok; yalnız özel sahne
    return typeof S[i].klip === 'string' && S[i].klip.length > 0;
  };
  /* vidli(film, i) → klipli ve video (Pexels ya da varlık videosu); video havuzu yalnız bunlarla düzenlenir */
  const vidli = (film, i) => klipli(film, i) && !kayit.get(i).resim;
  /* resimDuzenle(film, i) — K5: [i−1, i+2] penceresindeki varlık görselleri tutulur/açılır, gerisi bırakılır */
  function resimDuzenle(film, i) {
    if (!resimler.size && ![...kayit.values()].some(k => k.resim)) return;
    const tut = new Set(), ac = [];
    for (let j = i - 1; j <= i + 2; j++) if (klipli(film, j) && kayit.get(j).resim) { tut.add(kayit.get(j).id); ac.push(j); }
    for (const id of [...resimler.keys()]) if (!tut.has(id)) resimBirak(id);
    for (const j of ac) resimAl(j);
  }
  /* klipVar(film, i) → sahne i'nin kullanılabilir klibi var mı (kayıt + bozuk değil + sahnede klip sorgusu). F16: motor geçiş/açılış kararı. */
  const klipVar = (film, i) => { try { return klipli(film, i); } catch (e) { return false; } };
  /* duzenle(film, i, t, fps?, K?) → tutulacak sahneler (öncelik: şimdiki, geçişte önceki, sıradaki); gerisini bırakır, eksikleri açar.
     F16: sınır farklı video sayısıdır; şimdikiyle aynı videoyu paylaşan sıradaki sahneler yeni öğe açmaz (sıradaki = ilk FARKLI video).
     F14-5b: sahne i klipsiz olabilir (kapak/AI sahnesi): yalnız önceki (geçişte) + sıradaki tutulur. Sıradaki klipli sahnenin başına
     ≤ ONCEDEN sn kaldıysa ısıtılır; şimdiki klip de tam yüklemeye (preload auto) alınır. Havuz yine ≤ AZAMI_VIDEO.
     F14-5b inceleme (çalkalanma): klipsiz sahne i'nin son GECIS_PAY sn'sinde sıradaki klipli sahne i+1 ise küme duzenle(i+1, 0) ile
     aynıdır (i+1 + ondan sonraki klipli). Motor geçişin p < 0,5 karelerinde önceki sahneyi SON anında çizer; klipHazir gelen sahneyle
     düzenler — iki çağrı aynı kümeyi ister, video kare kare bırakılıp yeniden açılmaz. */
  function duzenle(film, i, t, fps, K) {
    const tut = [], idler = [], simdi = vidli(film, i), n = film && Array.isArray(film.sahneler) ? film.sahneler.length : 0;
    const idOf = j => kayit.get(j).id;
    const ekle = j => { if (!idler.includes(idOf(j))) idler.push(idOf(j)); tut.push(j); };
    fps = fps || 30;
    if (simdi) ekle(i);
    if (t < GECIS_PAY && vidli(film, i - 1)) ekle(i - 1);
    let sonraki = -1;
    for (let j = i + 1; j < n && idler.length < AZAMI_VIDEO; j++) {
      if (!vidli(film, j)) continue;
      if (idler.includes(idOf(j))) continue; // F16: aynı video zaten tutuluyor (sahne geçişinde öğe sürer)
      ekle(j);
      if (sonraki < 0) sonraki = j;
      if (simdi || j !== i + 1) break;
      try { if (kalanSure(film, i, t, j, fps, K) > GECIS_PAY) break; } catch (e) { break; }
    }
    for (const id of [...havuz.keys()]) if (!idler.includes(id)) serbest(id);
    for (const j of tut) videoAl(j);
    if (simdi && gAl(i)) { const v = gAl(i).v; if (v.preload !== 'auto') v.preload = 'auto'; }
    if (sonraki >= 0 && gAl(sonraki)) {
      try { if (kalanSure(film, i, t, sonraki, fps, K) <= ONCEDEN) isit(gAl(sonraki), basAl(film, sonraki, fps, K)); } catch (e) { /* ısıtma isteğe bağlı */ }
    }
    resimDuzenle(film, i);
    return tut;
  }
  /* acilisK(t, a) → siyahtan açılış katsayısı: yerel an a'dan itibaren ACILIS sn'de 0 → 1 (doğrusal). opt.acilis yoksa rampa yok. */
  const acilisK = (t, a) => Math.min(1, Math.max(0, ((sonlu(t) ? t : 0) - (a > 0 ? a : 0)) / ACILIS));

  /* perde(c, tur, id) — F16: α videonun ölçülen parlaklığına göre (id başına önbellek); ölçüm yoksa eski sabitler */
  function perde(c, tur, id) {
    const ctx = c.ctx, Y = parlak.get(id);
    if (tur === 'bitmap') {
      const a = perdeAlfa(Y, PERDE_BITMAP_ARALIK);
      ctx.globalAlpha = 1; ctx.fillStyle = a == null ? PERDE_BITMAP : 'rgba(0,0,0,' + a + ')'; ctx.fillRect(0, 0, c.w, c.h);
    } else if (tur === 'sade') {
      const a = perdeAlfa(Y, PERDE_SADE_ARALIK);
      ctx.globalAlpha = a == null ? PERDE_SADE_ALFA : a; ctx.fillStyle = c.P && c.P.zemin || '#000'; ctx.fillRect(0, 0, c.w, c.h);
    }
  }
  /* perdeDurum(id) → { Y, bitmap, sade } (test/teşhis): ölçülen parlaklık ve kullanılacak perde saydamlıkları */
  const perdeDurum = id => {
    const Y = parlak.has(id) ? parlak.get(id) : null, b = perdeAlfa(Y, PERDE_BITMAP_ARALIK), s = perdeAlfa(Y, PERDE_SADE_ARALIK);
    return { Y, bitmap: b == null ? 0.4 : b, sade: s == null ? PERDE_SADE_ALFA : s };
  };

  /* yedekAl(g, once) → { t, id } çizilecek yedek kare ya da null. Kendi geçerli karesi her zaman; başka videonunki yalnız önceki sahne
     klipliyse (klipsiz sahneden gelişte normal siyahtan açılış sürer). */
  function yedekAl(g, once) {
    if (g.sonVar && g.son) return { t: g.son, id: g.id };
    if (!once) return null;
    for (const x of havuz.values()) if (x !== g && x.sonVar && x.son) return { t: x.son, id: x.id };
    return sonEkran && sonEkran.t ? sonEkran : null;
  }
  /* klipCiz(c, sahne, t, opt) → bool. Senkron; asla fırlatmaz. ctx durumu (globalAlpha/fillStyle) save/restore ile korunur.
     F14-5b: klipsiz sahnede de (kayıt varsa) havuzu düzenler ve sıradakini ısıtır, ama çizmez (false).
     F16: opt.onceKlip → açılış rampası yok (önceki sahnenin klibi kesintisiz sürer); rampa varsa altı zemin rengi (c.Z || c.P.zemin).
     Video seeking iken kare verisi yoksa (readyState < 2) seek öncesi alınan son kare çizilir (titreme yok). */
  function klipCiz(c, sahne, t, opt) {
    try {
      if (!c || !c.ctx || !kayit.size) return false;
      if (disa > 0 && !izin) return false; // F14-6: dışa aktarma sürerken önizleme havuza dokunmaz
      duzenle(c.film, sahne, t, c.fps, c.K);
      if (!klipli(c.film, sahne)) return false;
      const g = gAl(sahne);
      if (!g || g.hata) return false;
      const v = g.v;
      let kaynak = null, r = null, pid = g.id;
      if (g.k.resim) { const b = boyut(g); if (b) { kaynak = v; r = kapak(b[0], b[1], c.w, c.h); } } // K5: varlık görseli (cover)
      else {
        taze(g); // K5: imza dolmak üzere → önden yenile (seek yeni src'de sürer)
        const hedef = hedefZaman(t, sureAl(g), basAl(c.film, sahne, c.fps, c.K));
        if (v.readyState >= 1 && !v.seeking && !g.yeniliyor && Math.abs((Number(v.currentTime) || 0) - hedef) > ESIK) {
          sonKareAl(g, c); // F16: seek'ten önce görünen kare (seeking sırasında yedek)
          g.konum = true; v.currentTime = hedef;
        }
        if (v.readyState >= 2) { kaynak = v; r = kapak(v.videoWidth, v.videoHeight, c.w, c.h); }
        else {
          /* titreme: kare verisi yok (seeking ya da yavaş ağda readyState < 2) → zemine düşmek yerine son geçerli kare: önce bu videonun,
             önceki sahne klipliyse (onceKlip) havuzdaki öteki videonun ya da bırakılan son videonun karesi */
          const y = yedekAl(g, opt && opt.onceKlip);
          if (y) { kaynak = y.t; pid = y.id; r = { sx: 0, sy: 0, sw: y.t.width, sh: y.t.height }; }
        }
      }
      if (!kaynak || !r) return false;
      if (kaynak === v) parlakOlc(g); // F16: loadeddata kaçtıysa ilk çizimde (id başına bir kez)
      const ctx = c.ctx, k = opt && opt.onceKlip ? 1 : opt && sonlu(opt.acilis) ? acilisK(t, opt.acilis) : 1;
      ctx.save();
      try {
        ctx.globalAlpha = 1;
        if (k < 1) { ctx.fillStyle = c.Z || c.P && c.P.zemin || '#000'; ctx.fillRect(0, 0, c.w, c.h); ctx.globalAlpha = k; }
        ctx.drawImage(kaynak, r.sx, r.sy, r.sw, r.sh, 0, 0, c.w, c.h);
        ctx.globalAlpha = 1;
        perde(c, opt && opt.perde, pid);
      } finally { ctx.restore(); }
      return true;
    } catch (e) { return false; }
  }

  /* hazirListe(film, t, o) → [{ i, t }] bu karede çizilebilecek klipli sahneler (motor.ozelKareler ile aynı küme; yoksa sahneBul) */
  function hazirListe(film, t, o) {
    const fps = o.fps || 30, M = o.motor || kok.SmcAvMotor;
    let L;
    if (M && typeof M.ozelKareler === 'function') {
      L = M.ozelKareler(film, t, fps).map(x => ({ i: x.i, t: x.t }));
      /* F16: motor klibi kapak karesinde (kare 0) t = 0'da, geçişte önceki sahneyi sonu + gelen sahnenin yerel anında çizer (klipZemin) */
      if (L.length === 1 && L[0].i === 0 && Math.round((sonlu(t) ? t : 0) * fps) === 0) L[0].t = 0;
      else if (L.length === 2 && L[0].i === L[1].i - 1) L[0].t += L[1].t;
    } else { const b = Sema.sahneBul(film, t, fps, kAl(film, fps)); L = [{ i: b.i, t: b.yerel }]; }
    L = L.filter(x => klipli(film, x.i));
    /* F16: aynı videoyu paylaşan iki sahne aynı öğeyi ister; son (gelen) sahne kalır (geçişte iki hedef aynıdır) */
    return L.filter((x, j) => !L.slice(j + 1).some(y => kayit.get(y.i).id === kayit.get(x.i).id));
  }

  /* resimHazir(g, ms) — K5: varlık görseli yüklenene (ya da düşene) dek bekler; zaman aşımı video ile aynı sayılır */
  function resimHazir(g, ms) {
    if (g.hazir) return Promise.resolve(true);
    return new Promise(coz => {
      let zam = null;
      const son = ok => { g.dur.delete(son); if (zam) clearTimeout(zam); if (ok) g.k.asim = 0; coz(!!ok); };
      g.dur.add(son);
      zam = setTimeout(() => {
        son(false);
        if (!gSahip(g) || g.yeniliyor) return;
        g.k.asim = (g.k.asim || 0) + 1;
        if (g.k.asim >= ZAMAN_ASIMI) bozukDus(g);
      }, ms);
    });
  }
  function tekHazir(i, yt, ms, bas) {
    const g = gAl(i);
    if (!g || g.hata) return Promise.resolve(false);
    if (g.k.resim) return resimHazir(g, ms);
    if (taze(g)) return g.yp.then(() => tekHazir(i, yt, ms, bas)); // K5: imza dolmak üzere → önce yenile, yeni src'de bekle
    const v = g.v, id = g.id;
    return new Promise(coz => {
      let bitti = false, istendi = false, zam = null, src0 = v.src;
      const olaylar = ['loadedmetadata', 'loadeddata', 'canplay', 'seeked', 'error'];
      const son = ok => {
        if (bitti) return;
        bitti = true;
        if (zam) clearTimeout(zam);
        for (const a of olaylar) v.removeEventListener(a, dinle);
        if (g.dur) g.dur.delete(son);
        if (ok && g.k) g.k.asim = 0;
        coz(ok);
      };
      function dinle(e) {
        if (g.yeniliyor && !g.hata && e && e.type === 'error') { istendi = false; return; } // K5: imza yenileniyor, yeni src'yi bekle
        if (g.hata || (e && e.type === 'error')) return son(false);
        if (v.src !== src0) { src0 = v.src; istendi = false; } // K5: src yenilendi → konum yeniden istenir
        if (v.readyState < 1) return;
        if (istendi && e && e.type === 'seeked') return son(v.readyState >= 2);
        const hedef = hedefZaman(yt, sureAl(g), bas);
        if (!v.seeking && v.readyState >= 2 && Math.abs((Number(v.currentTime) || 0) - hedef) <= ILERI) return son(true);
        if (!v.seeking && !istendi) { istendi = g.konum = true; v.currentTime = hedef; }
      }
      for (const a of olaylar) v.addEventListener(a, dinle);
      if (g.dur) g.dur.add(son);
      zam = setTimeout(() => {
        son(false);
        if (havuz.get(id) !== g) return; /* video başka çağrıyla bırakıldı: klibin suçu değil, sayılmaz */
        g.k.asim = (g.k.asim || 0) + 1;
        if (g.k.asim >= ZAMAN_ASIMI) { g.hata = true; bozukYap(id); if (havuz.get(id) === g) serbest(id); }
      }, ms);
      dinle(null);
    });
  }

  /* klipHazir(film, t, o?) → Promise<sayı> hazır klip sayısı. Dışa aktarmada her kareden önce beklenir; asla reddetmez.
     o: { fps=30, sure=BEKLE_MS (ms), motor (yoksa window.SmcAvMotor) } */
  async function klipHazir(film, t, o) {
    try {
      o = o || {};
      const fps = o.fps || 30, L = hazirListe(film, t, o);
      if (!L.length) {
        /* F14-5b: klipsiz karede (kapak/AI sahnesi) sıradaki klip önden açılır/ısıtılır; beklenmez */
        if (kayit.size) { const K = kAl(film, fps), b = Sema.sahneBul(film, t, fps, K); duzenle(film, b.i, b.yerel, fps, K); }
        return 0;
      }
      const son = L[L.length - 1];
      const K = kAl(film, fps);
      duzenle(film, son.i, son.t, fps, K);
      const r = await Promise.all(L.map(x => { const g = gAl(x.i); if (g && boyut(g)) parlakOlc(g); return tekHazir(x.i, x.t, o.sure || BEKLE_MS, basAl(film, x.i, fps, K)); }));
      return r.filter(Boolean).length;
    } catch (e) { return 0; }
  }

  /* F14-6 dışa aktarma kilidi. disaBasla/disaBitir iç içe çağrılabilir (sayaç); disaBitir sıfıra inince kirli bir kez çağrılır.
     disaCiz(fn) → fn() sonucu; fn içindeki klipCiz kilitten muaf (dışa aktarmanın kendi kareleri). */
  function disaBasla() { disa++; return disa; }
  function disaBitir() {
    if (disa <= 0) { disa = 0; return 0; }
    disa--;
    if (!disa && bekleyenKur) {
      const b = bekleyenKur; bekleyenKur = null;
      try { kur(b[0], b[1]); } catch (e) { /* yok */ }
      /* ertelenen kur uygulandı: çağıran (klip arayüzü) atıf satırını ve kart düğmelerini yeni kayıtla tazeler */
      const u = b[1] && b[1].uygulandi;
      if (typeof u === 'function') try { u(); } catch (e) { /* yok */ }
    }
    if (!disa && ayar.kirli) try { ayar.kirli(-1); } catch (e) { /* yok */ }
    return disa;
  }
  function disaCiz(fn) {
    const once = izin;
    izin = true;
    try { return fn(); } finally { izin = once; }
  }
  const disaMi = () => disa > 0;

  function atif(i) {
    const k = kayit.get(i);
    if (k && k.kaynak === 'varlik') return null; // K5: kütüphane varlığında atıf yok
    return k ? { sahne_i: i, yazar: k.yazar, yazar_url: k.yazar_url, pexels_url: k.pexels_url } : null;
  }
  const atiflar = () => [...kayit.keys()].sort((a, b) => a - b).map(atif).filter(Boolean);
  /* durum() → { kayit, havuz, bozuk } sahne dizinleriyle. F16: havuz = videosu havuzda olan sahneler (paylaşılan videoda hepsi); video = havuzdaki id'ler */
  const durum = () => ({
    kayit: [...kayit.keys()],
    havuz: [...kayit.values()].filter(k => havuz.has(k.id)).map(k => k.sahne_i).sort((a, b) => a - b),
    bozuk: [...kayit.values()].filter(k => k.bozuk).map(k => k.sahne_i),
    video: [...havuz.keys()],
  });
  /* K5 resimDurum() → açık varlık görsellerinin sahne dizinleri (test/teşhis; durum() biçimi değişmez) */
  const resimDurum = () => [...kayit.values()].filter(k => k.resim && resimler.has(k.id)).map(k => k.sahne_i).sort((a, b) => a - b);

  /* F18-4 K9: kisi(i) → sahne i'nin Pexels klibinde insan etiketi var mı (true/false); kayıt yoksa null ("ölçülemedi") */
  const kisi = i => { const k = kayit.get(i); return k && k.kaynak !== 'varlik' ? k.kisi === true : null; };
  /* K5: kaynak(i) → 'pexels' | 'varlik' | null; varlik(i) → { id, tur } (varlık sahnesi) ya da null */
  const kaynak = i => { const k = kayit.get(i); return k ? (k.kaynak === 'varlik' ? 'varlik' : 'pexels') : null; };
  const varlik = i => { const k = kayit.get(i); return k && k.kaynak === 'varlik' ? { id: k.vid, tur: k.tur } : null; };

  return Object.freeze({
    AZAMI_VIDEO, AZAMI_KLIP, ESIK, PAY, ILERI, GECIS_PAY, ZAMAN_ASIMI, ONCEDEN, ACILIS, PERDE_BITMAP, PERDE_SADE_ALFA,
    PARLAK_ESIK, ZINCIR_PAY, PERDE_BITMAP_ARALIK, PERDE_SADE_ARALIK, VARLIK_TUR, YENILE_AZAMI,
    kur, ayarla, kapak, klipZaman, hedefZaman, basAl, klipCiz, klipHazir, klipVar, birak, atif, atiflar, durum, perdeAlfa, perdeDurum,
    disaBasla, disaBitir, disaCiz, disaMi, kisi, kaynak, varlik, resimDurum,
  });
});
