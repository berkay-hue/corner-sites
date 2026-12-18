/* aivideo-klip.js — SmcAvKlip (F14-4): yaratıcı filmin özel sahnelerinde Pexels gerçek video klibini <canvas>'a çizer.
   SAYFAYA BAĞLI DEĞİL: k5 birleştirmesinde ai-video.html + en/ai-video.html'e motordan ÖNCE defer ile eklenir
   (bkz. ~/smc-ai-video/F14-DURUM.md "Birleştirmede yapılacak"). Yüklenmediyse motor/disa kancaları hiçbir şey yapmaz.
   Kayıt: kur(liste) — /gen/aivideo yanıtının `klip` dizisi [{ sahne_i, id, url, w, h, sure, yazar, yazar_url, pexels_url, hd?, kisi? }].
     Yalnız https://videos.pexels.com/ URL'si ve sonlu id kabul edilir (worker klipGecerli ile aynı kural), video başına ≤3 klip,
     kapak (sahne 0) klip almaz. Film sahnesi yalnız `klip` sorgusunu taşır; kayıt burada, sahne_i ile tutulur.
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
   Tek genel ad window.SmcAvKlip; Node'da module.exports (test: sahte video/tuval, ayarla({ olustur })). */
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
  const URL_RE = /^https:\/\/videos\.pexels\.com\//;

  let kayit = new Map();    // sahne_i → kayıt
  const havuz = new Map();  // sahne_i → { i, v, k, hata }
  const ayar = { belge: null, olustur: null, kirli: null };
  let disa = 0, izin = false, bekleyenKur = null; // F14-6: dışa aktarma kilidi (sayaç) + disaCiz içindeyiz

  const sonlu = x => typeof x === 'number' && Number.isFinite(x);
  const metin = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const httpsUrl = x => typeof x === 'string' && /^https:\/\//.test(x) && x.length <= 500 ? x : '';

  function temizKayit(k) {
    if (!k || typeof k !== 'object') return null;
    const i = k.sahne_i, id = typeof k.id === 'string' ? Number(k.id) : k.id;
    if (!Number.isInteger(i) || i < 1 || !sonlu(id)) return null;
    if (typeof k.url !== 'string' || k.url.length > 2000 || !URL_RE.test(k.url)) return null;
    return {
      sahne_i: i, id, url: k.url,
      w: sonlu(k.w) && k.w > 0 ? k.w : 0, h: sonlu(k.h) && k.h > 0 ? k.h : 0,
      sure: sonlu(k.sure) && k.sure > 0 ? k.sure : 0,
      yazar: metin(k.yazar, 120), yazar_url: httpsUrl(k.yazar_url), pexels_url: httpsUrl(k.pexels_url),
      kisi: k.kisi === true, bozuk: false,
    };
  }

  /* kur(liste, o?) → kayıtlı klip sayısı. Her yeni film/yanıtta çağrılır; kur([]) temizler. Eski videolar bırakılır.
     Dışa aktarma sürerken ertelenir (eski kayıt sayısı döner); disaBitir'de uygulanınca o.uygulandi() çağrılır. */
  function kur(liste, o) {
    /* F14-6: dışa aktarma sürerken kayıt yeniden kurulmaz (aktarma eski film kopyasının videolarını kullanır); son istek disaBitir'de uygulanır */
    if (disa > 0) { bekleyenKur = [liste, o]; return kayit.size; }
    birak();
    kayit = new Map();
    kOnbellek = { film: null, imza: '', K: null };
    if (o) ayarla(o);
    for (const x of Array.isArray(liste) ? liste : []) {
      if (kayit.size >= AZAMI_KLIP) break;
      const k = temizKayit(x);
      if (k && !kayit.has(k.sahne_i)) kayit.set(k.sahne_i, k);
    }
    return kayit.size;
  }

  /* ayarla({ belge, olustur, kirli }) — olustur(): sahte video (test); kirli(): önizlemede seeked/loadeddata sonrası yeniden çiz */
  function ayarla(o) {
    for (const a of ['belge', 'olustur', 'kirli']) if (o && a in o) ayar[a] = o[a] || null;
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
  /* hedefZaman(t, sure) → seek hedefi: klipZaman + ILERI, [0, etkin süre] içinde */
  function hedefZaman(t, sure) {
    const D = etkinSure(sure);
    return Math.min(D, klipZaman(t, D) + ILERI);
  }
  const sureAl = g => (sonlu(g.v.duration) && g.v.duration > 0 ? g.v.duration : g.k.sure);

  function videoYap() {
    if (ayar.olustur) return ayar.olustur();
    const b = ayar.belge || kok.document;
    return b && typeof b.createElement === 'function' ? b.createElement('video') : null;
  }

  function serbest(i) {
    const g = havuz.get(i);
    if (!g) return;
    havuz.delete(i);
    try { g.v.pause(); } catch (e) { /* yok */ }
    try { g.v.removeAttribute('src'); g.v.load(); } catch (e) { /* yok */ }
  }
  /* birak() — tüm videoları bırakır (film kapanınca, sayfadan çıkınca); kayıt kalır */
  function birak() { for (const i of [...havuz.keys()]) serbest(i); }

  function videoAl(i) {
    if (havuz.has(i)) return havuz.get(i);
    const k = kayit.get(i);
    if (!k || k.bozuk || havuz.size >= AZAMI_VIDEO) return null;
    let v;
    try {
      v = videoYap();
      if (!v) return null;
      const g = { i, v, k, hata: false };
      v.crossOrigin = 'anonymous';
      v.preload = 'metadata';
      v.muted = true;
      v.playsInline = true;
      if (typeof v.setAttribute === 'function') { v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); } // F14-5b inceleme: iOS Safari öznitelik ister
      v.addEventListener('error', () => { g.hata = true; k.bozuk = true; if (havuz.get(i) === g) serbest(i); });
      const kirli = () => { if (ayar.kirli && !disa) try { ayar.kirli(i); } catch (e) { /* yok */ } };
      v.addEventListener('seeked', kirli);
      v.addEventListener('loadeddata', kirli);
      havuz.set(i, g);
      v.src = k.url;
      return g;
    } catch (e) {
      k.bozuk = true;
      if (havuz.has(i)) serbest(i);
      return null;
    }
  }

  /* isit(g) — F14-5b: videoyu tam yüklemeye açar ve ilk kareye (hedefZaman(0)) konumlar; çizim yapmaz. Kare verisi yoksa (readyState < 2)
     seek edilir: preload'u yok sayan tarayıcılarda (mobil Safari) da ilk kare indirilip çözülür.
     F14-5b inceleme: yalnız KONUMLANMAMIŞ videoda bir kez seek (g.konum; klipCiz/tekHazir seek'i de işaretler) — geçişin p < 0,5
     karelerinde önceki sahne çizilirken gelen video geri sarılmaz. readyState 0'da bir kez load() (iOS Safari metadata'yı başlatmaz). */
  function isit(g) {
    const v = g.v;
    if (v.preload !== 'auto') v.preload = 'auto';
    if (!(v.readyState >= 1)) { if (!g.yuk) { g.yuk = true; try { v.load(); } catch (e) { /* yok */ } } return; }
    if (g.konum || v.seeking) return;
    g.konum = true;
    const h = hedefZaman(0, sureAl(g));
    if (Math.abs((Number(v.currentTime) || 0) - h) > ESIK || v.readyState < 2) v.currentTime = h;
  }
  /* kAl(film, fps) → Sema.sahneKareleri, film + fps + bpm + vuruşlar imzasıyla önbellekli (F14-5b inceleme: kare başına yeniden hesap yok) */
  let kOnbellek = { film: null, imza: '', K: null };
  function kAl(film, fps) {
    const imza = film.bpm + '|' + fps + '|' + film.sahneler.map(s => s.vurus).join(',');
    if (kOnbellek.film !== film || kOnbellek.imza !== imza) kOnbellek = { film, imza, K: Sema.sahneKareleri(film, fps) };
    return kOnbellek.K;
  }
  /* kalanSure(film, i, t, j, fps, K?) → sahne i'nin yerel t anından sahne j'nin başına kalan sn */
  function kalanSure(film, i, t, j, fps, K) {
    K = Array.isArray(K) && K[j] ? K : kAl(film, fps);
    return (K[j].bas - K[i].bas) / fps - (sonlu(t) ? t : 0);
  }

  const klipli = (film, i) => {
    const k = kayit.get(i), S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    return !!k && !k.bozuk && !!S[i] && typeof S[i].klip === 'string' && S[i].klip.length > 0;
  };
  /* duzenle(film, i, t, fps?, K?) → tutulacak sahneler (öncelik: şimdiki, geçişte önceki, sıradaki); gerisini bırakır, eksikleri açar.
     F14-5b: sahne i klipsiz olabilir (kapak/AI sahnesi): yalnız önceki (geçişte) + sıradaki tutulur. Sıradaki klipli sahnenin başına
     ≤ ONCEDEN sn kaldıysa ısıtılır; şimdiki klip de tam yüklemeye (preload auto) alınır. Havuz yine ≤ AZAMI_VIDEO.
     F14-5b inceleme (çalkalanma): klipsiz sahne i'nin son GECIS_PAY sn'sinde sıradaki klipli sahne i+1 ise küme duzenle(i+1, 0) ile
     aynıdır (i+1 + ondan sonraki klipli). Motor geçişin p < 0,5 karelerinde önceki sahneyi SON anında çizer; klipHazir gelen sahneyle
     düzenler — iki çağrı aynı kümeyi ister, video kare kare bırakılıp yeniden açılmaz. */
  function duzenle(film, i, t, fps, K) {
    const tut = [], simdi = klipli(film, i), n = film && Array.isArray(film.sahneler) ? film.sahneler.length : 0;
    fps = fps || 30;
    if (simdi) tut.push(i);
    if (t < GECIS_PAY && klipli(film, i - 1)) tut.push(i - 1);
    let sonraki = -1;
    for (let j = i + 1; j < n && tut.length < AZAMI_VIDEO; j++) {
      if (!klipli(film, j)) continue;
      tut.push(j);
      if (sonraki < 0) sonraki = j;
      if (simdi || j !== i + 1) break;
      try { if (kalanSure(film, i, t, j, fps, K) > GECIS_PAY) break; } catch (e) { break; }
    }
    for (const j of [...havuz.keys()]) if (!tut.includes(j)) serbest(j);
    for (const j of tut) videoAl(j);
    if (simdi && havuz.has(i)) { const v = havuz.get(i).v; if (v.preload !== 'auto') v.preload = 'auto'; }
    if (sonraki > 0 && havuz.has(sonraki)) {
      try { if (kalanSure(film, i, t, sonraki, fps, K) <= ONCEDEN) isit(havuz.get(sonraki)); } catch (e) { /* ısıtma isteğe bağlı */ }
    }
    return tut;
  }
  /* acilisK(t, a) → siyahtan açılış katsayısı: yerel an a'dan itibaren ACILIS sn'de 0 → 1 (doğrusal). opt.acilis yoksa rampa yok. */
  const acilisK = (t, a) => Math.min(1, Math.max(0, ((sonlu(t) ? t : 0) - (a > 0 ? a : 0)) / ACILIS));

  function perde(c, tur) {
    const ctx = c.ctx;
    if (tur === 'bitmap') { ctx.globalAlpha = 1; ctx.fillStyle = PERDE_BITMAP; ctx.fillRect(0, 0, c.w, c.h); }
    else if (tur === 'sade') { ctx.globalAlpha = PERDE_SADE_ALFA; ctx.fillStyle = c.P && c.P.zemin || '#000'; ctx.fillRect(0, 0, c.w, c.h); }
  }

  /* klipCiz(c, sahne, t, opt) → bool. Senkron; asla fırlatmaz. ctx durumu (globalAlpha/fillStyle) save/restore ile korunur.
     F14-5b: klipsiz sahnede de (kayıt varsa) havuzu düzenler ve sıradakini ısıtır, ama çizmez (false). */
  function klipCiz(c, sahne, t, opt) {
    try {
      if (!c || !c.ctx || !kayit.size) return false;
      if (disa > 0 && !izin) return false; // F14-6: dışa aktarma sürerken önizleme havuza dokunmaz
      duzenle(c.film, sahne, t, c.fps, c.K);
      if (!klipli(c.film, sahne)) return false;
      const g = havuz.get(sahne);
      if (!g || g.hata) return false;
      const v = g.v, hedef = hedefZaman(t, sureAl(g));
      if (v.readyState >= 1 && !v.seeking && Math.abs((Number(v.currentTime) || 0) - hedef) > ESIK) { g.konum = true; v.currentTime = hedef; }
      if (!(v.readyState >= 2)) return false;
      const r = kapak(v.videoWidth, v.videoHeight, c.w, c.h);
      if (!r) return false;
      const ctx = c.ctx, k = opt && sonlu(opt.acilis) ? acilisK(t, opt.acilis) : 1;
      ctx.save();
      try {
        ctx.globalAlpha = 1;
        if (k < 1) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.w, c.h); ctx.globalAlpha = k; }
        ctx.drawImage(v, r.sx, r.sy, r.sw, r.sh, 0, 0, c.w, c.h);
        ctx.globalAlpha = 1;
        perde(c, opt && opt.perde);
      } finally { ctx.restore(); }
      return true;
    } catch (e) { return false; }
  }

  /* hazirListe(film, t, o) → [{ i, t }] bu karede çizilebilecek klipli sahneler (motor.ozelKareler ile aynı küme; yoksa sahneBul) */
  function hazirListe(film, t, o) {
    const fps = o.fps || 30, M = o.motor || kok.SmcAvMotor;
    let L;
    if (M && typeof M.ozelKareler === 'function') L = M.ozelKareler(film, t, fps).map(x => ({ i: x.i, t: x.t }));
    else { const b = Sema.sahneBul(film, t, fps, kAl(film, fps)); L = [{ i: b.i, t: b.yerel }]; }
    return L.filter(x => klipli(film, x.i));
  }

  function tekHazir(i, yt, ms) {
    const g = havuz.get(i);
    if (!g || g.hata) return Promise.resolve(false);
    const v = g.v;
    return new Promise(coz => {
      let bitti = false, istendi = false, zam = null;
      const olaylar = ['loadedmetadata', 'loadeddata', 'canplay', 'seeked', 'error'];
      const son = ok => {
        if (bitti) return;
        bitti = true;
        if (zam) clearTimeout(zam);
        for (const a of olaylar) v.removeEventListener(a, dinle);
        if (ok && g.k) g.k.asim = 0;
        coz(ok);
      };
      function dinle(e) {
        if (g.hata || (e && e.type === 'error')) return son(false);
        if (v.readyState < 1) return;
        if (istendi && e && e.type === 'seeked') return son(v.readyState >= 2);
        const hedef = hedefZaman(yt, sureAl(g));
        if (!v.seeking && v.readyState >= 2 && Math.abs((Number(v.currentTime) || 0) - hedef) <= ILERI) return son(true);
        if (!v.seeking && !istendi) { istendi = g.konum = true; v.currentTime = hedef; }
      }
      for (const a of olaylar) v.addEventListener(a, dinle);
      zam = setTimeout(() => {
        son(false);
        if (havuz.get(i) !== g) return; /* video başka çağrıyla bırakıldı: klibin suçu değil, sayılmaz */
        g.k.asim = (g.k.asim || 0) + 1;
        if (g.k.asim >= ZAMAN_ASIMI) { g.hata = true; g.k.bozuk = true; if (havuz.get(i) === g) serbest(i); }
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
      duzenle(film, son.i, son.t, fps, kAl(film, fps));
      const r = await Promise.all(L.map(x => tekHazir(x.i, x.t, o.sure || BEKLE_MS)));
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
    return k ? { sahne_i: i, yazar: k.yazar, yazar_url: k.yazar_url, pexels_url: k.pexels_url } : null;
  }
  const atiflar = () => [...kayit.keys()].sort((a, b) => a - b).map(atif);
  const durum = () => ({ kayit: [...kayit.keys()], havuz: [...havuz.keys()], bozuk: [...kayit.values()].filter(k => k.bozuk).map(k => k.sahne_i) });

  return Object.freeze({
    AZAMI_VIDEO, AZAMI_KLIP, ESIK, PAY, ILERI, GECIS_PAY, ZAMAN_ASIMI, ONCEDEN, ACILIS, PERDE_BITMAP, PERDE_SADE_ALFA,
    kur, ayarla, kapak, klipZaman, hedefZaman, klipCiz, klipHazir, birak, atif, atiflar, durum,
    disaBasla, disaBitir, disaCiz, disaMi,
  });
});
