/* aivideo-motor.js — SmcAvMotor: SMC-AV v1 filmini <canvas> 2D bağlamına kare kare çizer (bağımlılık yok; Remotion/ffmpeg yok).
   ciz(ctx, film, t, olcu) saf çizimdir: aynı (film, t, olcu) → aynı kare (mulberry32 tohumu filmden). DOM'a dokunmaz.
   Sahne dilleri: kinetic, data, diagram, grid, kapanis. Geçişler: cut, flash, flip, flood, iris, whip, push (görünüm adları
   GECIS_GORUNUM: bunlar + paket stilleri + zoom, kaydir).
   Kameralar: sabit, yaklas, kay, sars. Tarzlar: aivideo-paket/ kaydındaki paketler (kayıtta olmayan tarz motorun yedek dallarıyla çizilir). Efektler: sarkac, spot, uc_adim, kapanis_hapi,
   parcacik, maske, sayac, halka. Yerleşim kısa kenarın yüzdesiyle (9:16, 4:5, 1:1, 16:9); yazı güvenli alanın içinde.
   Kaynaklı olmayan grafikte "Temsili veri" rozeti her karede çizilir. Kare 0 kapaktır (kanca sahnesi oturmuş hâliyle).
   Zamanlama ve hareket fikirleri AI-Video-Factory (MIT) ve claude-animated-shorts (MIT) projelerinden uyarlanıp yeniden
   yazıldı; bkz. assets/aivideo/LISANSLAR.txt. Yükleme sırası: aivideo-palet.js, aivideo-sema.js, aivideo-paket/kayit.js,
   aivideo-paket/<ad>.js (×N), aivideo-hareket.js, aivideo-motor.js (defer). Tek genel ad window.SmcAvMotor; Node'da module.exports.
   Paketler (F9D2, sözleşme PAKETLER.md): window.AVPaket kaydındaki tarz paketi çizim anında aranır; kanca yoksa yedek davranış.
   F9S: kinetik/veri/kurumsal da paket (aivideo-paket/kinetik|veri|kurumsal.js); kart/grafik/geçiş/palet/adım kancaları orta sahneleri
   ve geçişleri tarza göre değiştirir; paketli kancada uzun satır 2–3 dengeli satıra sarılır (kanca 9:16'da küçülmesin).
   F10 U2: sahne.hareket {giris, cikis, egri, kamera_stil, ritim} (isteğe bağlı) SmcAvHareket kütüphanesiyle çizilir; alan yoksa ya da
   kütüphane yüklenmediyse çıktı birebir eskisi. Hareketli sahnede paket.yapi.gecis eşlemi geçiş görünümünü seçer.
   F11: tur 'ozel' sahne, yalıtılmış kabukta (smc-sahne, aivideo-sahne-host.js) çizilmiş ImageBitmap'i zeminin üstüne basar.
   Kare kaynağı: olcu.ozel { [ozelId]: bitmap } (dışa aktarma, kareden önce beklenmiş) ya da yoksa api.ozelKaynak(id, t, w, h)
   (önizleme; senkron, önbellekten). Kare yoksa ya da çizilemezse sahne ozel.yedek_tur şablonuyla çizilir (hata → şablon sahne).
   Bitmap'lerin sahibi host'tur: motor kapatmaz. 'ozel' DILLER'de değildir (dil değil, kaynak).
   F11b A6: film.gorsel_dil bilinen bir kartsa (SmcAvGorselDil yüklüyse) palet kartın palet_varyant'ıyla kaydırılır (yalnız var
   olan roller, ardından paletOnar), giriş süresi kartın hareket karakteriyle ölçeklenir (keskin ×0.8, akışkan ×1.25) ve zeminin
   üstüne doku katmanı çizilir (grain/izgara/cizgi/vinyet; duz = yok). Kart yoksa çizim birebir eskisi. Yükleme: aivideo-gorsel-dil.js
   motordan önce. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const kayitNode = () => { try { return require('./aivideo-paket/kayit.js'); } catch (e) { return null; } };
  const hareketNode = () => { try { return require('./aivideo-hareket.js'); } catch (e) { return null; } };
  const gdNode = () => { try { return require('./aivideo-gorsel-dil.js'); } catch (e) { return null; } };
  const api = node ? kur(require('./aivideo-sema.js'), require('./aivideo-palet.js'), kayitNode, hareketNode, () => null, gdNode, () => kok.SmcAvKlip || null)
    : kur(kok.SmcAvSema, kok.SmcAvPalet, () => kok.AVPaket || null, () => kok.SmcAvHareket || null, () => kok.SmcAvSahne || null, () => kok.SmcAvGorselDil || null, () => kok.SmcAvKlip || null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvMotor) kok.SmcAvMotor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Sema, Palet, paketKaydi, hareketKaydi, sahneKaydi, gorselKaydi, klipKaydi) {
  'use strict';

  const FPS = 30;
  const GIRIS = 0.34;
  /* Referans ölçüler ve güvenli alan (piksel, referans ölçüde): ust/alt = y aralığı, yan = sol/sağ boşluk. */
  const ORANLAR = Object.freeze({
    '9:16': Object.freeze({ w: 1080, h: 1920, ust: 180, alt: 1670, yan: 72 }),
    '4:5': Object.freeze({ w: 1080, h: 1350, ust: 90, alt: 1260, yan: 72 }),
    '1:1': Object.freeze({ w: 1080, h: 1080, ust: 72, alt: 1008, yan: 72 }),
    '16:9': Object.freeze({ w: 1920, h: 1080, ust: 60, alt: 1020, yan: 120 }),
  });
  const GECIS_KARE = Object.freeze({ cut: 0, flash: 7, flip: 6, flood: 11, iris: 10, whip: 8, push: 9 });
  /* F11c [D#1] — yaratıcı filmde (özel sahnesi olan) paket geçişi yok: 'cut' (ya da bilinmeyen) kesme, ötekiler 8 karelik zemin geçişi
     (F11d-4: iki sahne hiçbir karede birlikte görünmez; notrGecis). tepe = zemin örtüsünün en yüksek saydamlığı (kare hiç düz zemin olmaz).
     F12-8a: tepe 0.85 → 0.45 (geçişte kare gözle görülür kararmasın; kosu-24 sn-013 parlaklığı sahne ortasının ~%63'ü idi). */
  const GECIS_NOTR = Object.freeze({ ad: 'zemin', kare: 8, tepe: 0.45 });
  /* F16: iki yanı da klipli geçişte dip tepesi 0.45 → 0.2 (arka plan video sürer; "karanlık olup açılma" kalmasın). Klipsiz filmde
     GECIS_NOTR.tepe değişmez (çizim birebir eskisi). */
  const GECIS_KLIP = 0.2;
  const gecisKare = (S, i, yaratici) => { const g = S[i] && S[i].gecis; return yaratici ? (GECIS_KARE[g] ? GECIS_NOTR.kare : 0) : GECIS_KARE[g] || 0; };
  const FONT = '"Manrope","Manrope Yedek",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const ROZET = { tr: 'Temsili veri', en: 'Illustrative data' };
  /* "Temsili veri" rozetinin yüksekliği (u cinsinden: px = u·2,6, yükseklik = px·1,9) — aivideo-disa.js logo yerleşimi de bunu okur. */
  const ROZET_YUK = 2.6 * 1.9;
  const HIZA = Object.freeze({ sol: 'left', orta: 'center', sag: 'right' });

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const expoOut = p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const icDis = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  /* mulberry32(tohum) → () => [0,1) */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ozet(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }

  /* oranBul(w, h) → en yakın oran anahtarı */
  function oranBul(w, h) {
    const r = w / h;
    let en = '9:16', fark = Infinity;
    for (const k of Object.keys(ORANLAR)) { const o = ORANLAR[k], f = Math.abs(Math.log(r / (o.w / o.h))); if (f < fark) { fark = f; en = k; } }
    return en;
  }
  /* guvenliAlan(w, h) → { x, y, w, h, oran } — oranın referans güvenli alanı ölçeklenmiş */
  function guvenliAlan(w, h) {
    const k = oranBul(w, h), o = ORANLAR[k], sx = w / o.w, sy = h / o.h;
    return { x: o.yan * sx, y: o.ust * sy, w: w - 2 * o.yan * sx, h: (o.alt - o.ust) * sy, oran: k };
  }

  /* fontlarHazir() → Promise<boolean>; çizimden önce beklenir (Manrope latin + latin-ext; Türkçe harflerle). */
  let fontSoz = null;
  function fontlarHazir() {
    if (fontSoz) return fontSoz;
    if (typeof document === 'undefined' || !document.fonts || typeof document.fonts.load !== 'function') return Promise.resolve(false);
    const ornek = 'AaÇçĞğİıÖöŞşÜü0123456789%';
    const yukle = Promise.all([800, 700, 600, 500].map(w => document.fonts.load(w + ' 64px "Manrope"', ornek)))
      .then(() => true, () => false);
    fontSoz = Promise.race([yukle, new Promise(r => setTimeout(() => r(false), 4000))]).then(x => { fontDegisti(); return x; });
    return fontSoz;
  }
  /* F10 U1: ölçü önbelleği font sürümüne bağlı. Font geç gelirse (loadingdone) yedek fontla alınan ölçüler atılır;
     sayfa aynı olayla bir kez yeniden çizer. */
  let fontSurum = 0;
  function fontDegisti() { fontSurum++; OLCU.clear(); return fontSurum; }
  if (typeof document !== 'undefined' && document.fonts && typeof document.fonts.addEventListener === 'function') {
    try { document.fonts.addEventListener('loadingdone', fontDegisti); } catch (_) { /* eski tarayıcı */ }
  }

  /* ---------- yardımcılar ---------- */
  const OLCU = new Map();
  /* genislik(ctx, metin, wt, aile?, iz?) → 1 px yazı boyunda genişlik. aile/iz (harf aralığı, em) yalnız paketlerden gelir;
     yoksa anahtar ve ölçüm eskisiyle aynı. iz yalnız ctx.letterSpacing destekleniyorsa eklenir (çizimle tutarlı). */
  function genislik(ctx, metin, wt, aile, iz) {
    const k = fontSurum + '|' + (aile || iz ? wt + '|' + (aile || '') + '|' + (iz || 0) + '|' + metin : wt + '|' + metin);
    let v = OLCU.get(k);
    if (v === undefined) {
      if (OLCU.size > 2000) OLCU.clear();
      const f0 = ctx.font;
      ctx.font = font(wt, 100, aile);
      const ara = 'letterSpacing' in ctx;
      const ls = ara ? ctx.letterSpacing : '';
      if (ara && ls && ls !== '0px') ctx.letterSpacing = '0px';
      v = ctx.measureText(metin).width / 100;
      if (ara && ls && ls !== '0px') ctx.letterSpacing = ls;
      if (iz && ara) v += iz * Array.from(metin).length;
      ctx.font = f0;
      OLCU.set(k, v);
    }
    return v;
  }
  /* font(wt, px, aile?) — aile (serif vb.) paket tipografisidir; yığın her zaman Manrope ile biter. */
  const font = (wt, px, aile) => wt + ' ' + Math.max(1, px).toFixed(1) + 'px ' + (aile ? aile + ',' : '') + FONT;
  /* sigdir → maxPx'i aşmadan maxW'a sığan yazı boyu */
  const sigdir = (ctx, metin, wt, maxPx, maxW, aile, iz) => { const g = genislik(ctx, metin, wt, aile, iz); return g > 0 ? Math.min(maxPx, maxW / g) : maxPx; };
  const RGBA = new Map();
  function rgba(hex, a) {
    const k = hex + a.toFixed(3);
    let v = RGBA.get(k);
    if (!v) {
      if (RGBA.size > 500) RGBA.clear();
      v = 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a.toFixed(3) + ')';
      RGBA.set(k, v);
    }
    return v;
  }
  function yuvarlak(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  const SAYI_BIC = new Map();
  function sayiYaz(n, dil, kesir) {
    const k = dil + kesir;
    let f = SAYI_BIC.get(k);
    if (!f) { f = new Intl.NumberFormat(dil === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: kesir, minimumFractionDigits: 0 }); SAYI_BIC.set(k, f); }
    return f.format(n);
  }
  function degerYaz(n, birim, dil, kesir) {
    const s = sayiYaz(n, dil, kesir);
    if (!birim) return s;
    if (birim === '%') return dil === 'tr' ? '%' + s : s + '%';
    return s + ' ' + birim;
  }
  const ondalik = noktalar => (noktalar.some(p => Math.round(p.d) !== p.d) ? 1 : 0);
  const buyuk = (s, dil) => s.toLocaleUpperCase(dil === 'tr' ? 'tr-TR' : 'en-US');

  /* ---------- film durumu (önbellek; film değişirse imza değişir) ---------- */
  /* F10 U3: film.tohum (kompozitörün 32 bit tohumu) varsa o; yoksa (eski projeler) başlık özeti — eski videolar birebir. */
  const DURUM = new WeakMap();
  const filmTohum = film => (Number.isInteger(film.tohum) && film.tohum >= 0 && film.tohum <= 0xffffffff ? film.tohum >>> 0 : ozet(film.baslik || 'smc'));
  /* F11b A6: kartAl(film) → görsel dil kartı | null (kayıt yüklü değilse ya da kod bilinmiyorsa null: eski çizim) */
  function kartAl(film) {
    if (typeof film.gorsel_dil !== 'string' || typeof gorselKaydi !== 'function') return null;
    try { const G = gorselKaydi(); return G && typeof G.bul === 'function' ? G.bul(film.gorsel_dil) : null; } catch (e) { return null; }
  }
  function durum(film, fps) {
    const kart = kartAl(film);
    const imza = film.bpm + '|' + fps + '|' + film.palet + '|' + (film.renkler || []).join(',') + '|'
      + film.sahneler.map(s => s.vurus).join(',') + '|' + (film.baslik || '') + '|' + film.tohum + (kart ? '|' + kart.kod : '');
    let d = DURUM.get(film);
    if (!d || d.imza !== imza) {
      const P0 = Palet.paletCoz(film);
      const P = kart && typeof Palet.paletVaryant === 'function' ? Palet.paletVaryant(P0, kart.palet_varyant) : P0;
      d = { imza, P, Z: P0.zemin, K: Sema.sahneKareleri(film, fps), tohum: filmTohum(film), kart };
      DURUM.set(film, d);
    }
    return d;
  }

  /* giris(c, k, n) → k. öğenin giriş ilerlemesi 0..1; n öğe sahnenin %70'ine kadar girer (E12). */
  /* c.gs (giriş süresi), c.gecikme (satır arası çarpanı), c.yumusat paketten gelir; eski tarzlarda GIRIS, 1, expoOut. */
  function girisBas(c, k, n, hiz) {
    const son = Math.max(0, ((c.hk && c.hk.ritim) || 0.7) * c.sure - c.gs);
    const adim = n > 1 ? Math.min(c.vurus * (hiz || 1) * c.gecikme, son / (n - 1)) : 0;
    return k * adim;
  }
  /* girisHam → doğrusal ilerleme 0..1 (kapakta 1); paket metinGiris'ine bu verilir, yumuşatmayı paket uygular. */
  function girisHam(c, k, n, hiz) {
    if (c.kapak) return 1;
    return clamp((c.yt - girisBas(c, k, n, hiz)) / c.gs, 0, 1);
  }
  function giris(c, k, n, hiz) {
    if (c.kapak) return 1;
    const x = clamp((c.yt - girisBas(c, k, n, hiz)) / c.gs, 0, 1);
    if (c.hk && c.hk.egri) return clamp(c.hk.egri(x), 0, 1);
    return c.yumusat ? clamp(c.yumusat(x), 0, 1) : expoOut(x);
  }
  /* F10 U2: egriE(c, x) → kıstırılmamış eğri değeri (geri/elastik aşar; hareket uygulayıcıları konumda kullanır). */
  function egriE(c, x) {
    if (c.kapak) return 1;
    return c.hk && c.hk.egri ? c.hk.egri(x) : c.yumusat ? c.yumusat(x) : expoOut(x);
  }

  /* ---------- arka plan + tarz ---------- */
  function arkaPlan(c) {
    const { ctx, P, w, h, G, u } = c;
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.zemin;
    ctx.fillRect(0, 0, w, h);
    if (c.paket && c.paket.arka) { ctx.save(); const ok = kanca(c, 'arka', () => { c.paket.arka(ctx, c.d); return true; }); ctx.restore(); if (ok) return; }
    if (c.tarz === 'veri') {
      ctx.strokeStyle = rgba(P.ikincil, 0.55);
      ctx.lineWidth = Math.max(1, u * 0.12);
      ctx.beginPath();
      const ad = u * 10;
      for (let x = ad; x < w; x += ad) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = ad; y < h; y += ad) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    } else if (c.tarz === 'kurumsal') {
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(G.x, G.y, u * 12, u * 0.7);
      ctx.fillStyle = rgba(P.metin, 0.14);
      ctx.fillRect(G.x, G.y + G.h - u * 0.2, G.w, Math.max(1, u * 0.2));
    } else {
      const r = mulberry32(c.tohum + c.i * 7919);
      ctx.fillStyle = rgba(P.vurgu, 0.08);
      ctx.beginPath();
      ctx.arc(w * (0.15 + 0.7 * r()), h * (0.15 + 0.7 * r()), u * (35 + 20 * r()), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- kamera ---------- */
  function kamera(c) {
    const { ctx, w, h, u } = c, cx = w / 2, cy = h / 2;
    if (c.kapak) return;
    if (c.hk && c.hk.kamera) {
      c.hk.kamera(ctx, { x: 0, y: 0, w, h, u, p: clamp(c.yt / c.sure, 0, 1), yt: c.yt, r: mulberry32(c.tohum + c.kare * 31) });
      return;
    }
    if (c.paket && c.paket.kamera && kanca(c, 'kamera', () => c.paket.kamera(ctx, c.d))) return;
    const k = c.s.kamera, p = clamp(c.yt / c.sure, 0, 1);
    if (k === 'yaklas') {
      const s = 1 + 0.07 * p;
      ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    } else if (k === 'kay') {
      ctx.translate((0.5 - p) * u * 4, 0);
    } else if (k === 'sars') {
      const d = 1 - expoOut(clamp(c.yt / 0.25, 0, 1));
      const s = 1 + 0.06 * d;
      const r = mulberry32(c.tohum + c.kare * 31);
      ctx.translate(cx + (r() - 0.5) * u * 1.6 * d, cy + (r() - 0.5) * u * 1.6 * d);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
    }
  }

  /* ---------- efektler ---------- */
  function efektArka(c) {
    const { ctx, P, w, h, G, u } = c, e = c.s.efekt;
    if (c.paket && c.paket.efekt && kanca(c, 'efekt', () => c.paket.efekt(ctx, c.d, 'arka'))) return;
    if (e === 'spot') {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
      g.addColorStop(0, rgba(P.vurgu, 0.22));
      g.addColorStop(1, rgba(P.vurgu, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (e === 'parcacik') {
      const r = mulberry32(c.tohum + 101 + c.i);
      ctx.fillStyle = rgba(P.vurgu, 0.45);
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const x = r() * w, hiz = 0.04 + r() * 0.08, boy = u * (0.3 + r() * 0.7);
        const y = (((r() - c.yt * hiz) % 1) + 1) % 1 * h;
        ctx.moveTo(x + boy, y);
        ctx.arc(x, y, boy, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (e === 'halka') {
      const faz = c.kapak ? 0.5 : (c.yt / c.vurus) % 1;
      ctx.strokeStyle = rgba(P.vurgu, 0.5 * (1 - faz));
      ctx.lineWidth = u * 0.6;
      ctx.beginPath();
      ctx.arc(w / 2, G.y + G.h / 2, u * (8 + 40 * faz), 0, Math.PI * 2);
      ctx.stroke();
    } else if (e === 'sarkac') {
      const a = c.kapak ? 0 : 0.5 * Math.sin(Math.PI * c.yt / c.vurus) * Math.exp(-0.15 * c.yt);
      const px = w / 2, py = G.y + u * 2, L = u * 14;
      const x = px + Math.sin(a) * L, y = py + Math.cos(a) * L;
      ctx.strokeStyle = rgba(P.metin, 0.4);
      ctx.lineWidth = u * 0.3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = P.vurgu;
      ctx.beginPath(); ctx.arc(x, y, u * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  function efektOn(c) {
    const { ctx, P, G, u } = c;
    if (c.paket && c.paket.efekt && kanca(c, 'efekt', () => c.paket.efekt(ctx, c.d, 'on'))) return;
    if (c.s.efekt === 'uc_adim') {
      const aktif = c.kapak ? 3 : 1 + Math.min(2, Math.floor(3 * c.yt / c.sure));
      const bw = u * 8, ar = u * 1.5, y = G.y + u * 2;
      const x0 = G.x + G.w / 2 - (3 * bw + 2 * ar) / 2;
      const A = c.paket && c.paket.adim;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < aktif ? P.vurgu : rgba(P.metin, 0.2);
        const x = x0 + i * (bw + ar);
        /* paket.adim: nokta | kare | ince — yoksa yuvarlak çubuk */
        if (A === 'nokta') { ctx.beginPath(); ctx.arc(x + bw / 2, y + u * 0.45, u, 0, Math.PI * 2); ctx.fill(); continue; }
        if (A === 'kare') { ctx.fillRect(x + bw / 2 - u * 0.8, y - u * 0.35, u * 1.6, u * 1.6); continue; }
        if (A === 'ince') { ctx.fillRect(x, y + u * 0.3, bw, Math.max(1, u * 0.3)); continue; }
        yuvarlak(ctx, x, y, bw, u * 0.9, u * 0.45 * c.kose);
        ctx.fill();
      }
    }
  }

  /* ---------- metin ---------- */
  /* Büyük harf: paket tipo.buyuk (true | false | 'slam'); eski tarzlarda yalnız kinetik + slam/chapter ('slam' kuralı). */
  function satirMetni(c, s) {
    const B = c.tipo ? c.tipo.buyuk : c.tarz === 'kinetik' ? 'slam' : false;
    const buyukHarf = B === true || (B === 'slam' && (c.s.mod === 'slam' || c.s.mod === 'chapter'));
    return buyukHarf ? buyuk(s, c.dil) : s;
  }
  function sayacli(c, s, p) {
    if (c.s.efekt !== 'sayac' || p >= 1) return s;
    return s.replace(/\d+(?:[.,]\d+)?/g, m => {
      const sep = m.includes(',') ? ',' : m.includes('.') ? '.' : '';
      const n = Number(m.replace(',', '.'));
      if (!Number.isFinite(n)) return m;
      const k = sep ? m.split(sep)[1].length : 0;
      const v = (n * p).toFixed(k);
      return sep ? v.replace('.', sep) : v;
    });
  }

  /* sarBol(ctx, metin, wt, b, maxW, aile, iz) → [parça…]: tek satırda punto b'nin %70'inin altına inecekse kelime sınırından
     2–3 dengeli parçaya böler (en geniş parçayı en küçük yapan bölme; en büyük puntoyu veren parça sayısı seçilir). Bölmek
     puntoyu en az %15 büyütmüyorsa tek parça kalır. Yalnız paket metinlerinde kullanılır (eski çizim birebir kalsın). */
  function sarBol(ctx, metin, wt, b, maxW, aile, iz) {
    const tek = sigdir(ctx, metin, wt, b, maxW, aile, iz);
    const kel = metin.split(/\s+/).filter(Boolean);
    if (tek >= b * 0.7 || kel.length < 2) return [metin];
    const g = (a, z) => genislik(ctx, kel.slice(a, z).join(' '), wt, aile, iz);
    let enIyi = [metin], enPx = tek;
    for (let r = 2; r <= Math.min(3, kel.length); r++) {
      let bolum = null, enDar = Infinity;
      if (r === 2) {
        for (let a = 1; a < kel.length; a++) { const m = Math.max(g(0, a), g(a, kel.length)); if (m < enDar) { enDar = m; bolum = [a]; } }
      } else {
        for (let a = 1; a < kel.length - 1; a++) for (let z = a + 1; z < kel.length; z++) {
          const m = Math.max(g(0, a), g(a, z), g(z, kel.length)); if (m < enDar) { enDar = m; bolum = [a, z]; }
        }
      }
      if (!bolum || !(enDar > 0)) continue;
      const px = Math.min(b, maxW / enDar);
      if (px > enPx * 1.15) {
        const sinir = [0].concat(bolum, [kel.length]);
        enIyi = sinir.slice(1).map((z, k) => kel.slice(sinir[k], z).join(' '));
        enPx = px;
      }
    }
    return enIyi;
  }

  /* Satırlar bloğu: hizalı, ortalanmış; mod = slam | rise | words | chapter; son satır kapanış hapı olabilir.
     Paket varsa uzun satırlar önce sarılır (sarBol, en çok 6 görsel satır); küçültme yalnız sarma yetmezse. Sarılan satırın
     parçaları aynı kaynak sırasını (i) taşır, giriş zamanlaması görsel sıraya (v) göredir. */
  function satirBlok(c, satirlar, kutu, opt) {
    const { ctx, P, u } = c;
    opt = opt || {};
    const n = satirlar.length;
    if (!n) return;
    /* Paket (c.tipo) varsa ağırlık/boy/hiza/aile/iz ondan ve yerleşim varyantından (opt.yer) gelir; yoksa eski kurallar. */
    const T = c.tipo, yer = opt.yer || null, aile = c.aile, iz = T ? T.iz || 0 : 0;
    const mod = c.s.mod;
    const hz = opt.orta ? 'center' : T ? HIZA[(yer && yer.hiza) || T.hiza] || 'left' : c.tarz !== 'kinetik' ? 'left' : 'center';
    const sol = hz === 'left', sag = hz === 'right';
    const wt = T ? T.agirlik : c.tarz === 'kinetik' ? 800 : 700;
    const ilkWt = T ? T.ilkAgirlik || 600 : 600;
    const temel = T ? (opt.boy || u * 10) * (T.olcek || 1) * ((yer && yer.olcek) || 1)
      : opt.boy || (c.tarz === 'kinetik' ? u * 11 : c.tarz === 'veri' ? u * 9 : u * 8.4);
    const hap = opt.hap && n >= 1;
    const kaynak = satirlar.map(s => satirMetni(c, s));
    /* parcalar: { m, k (kaynak satır no), son (kaynağın son parçası) } */
    const parcalar = [];
    kaynak.forEach((m, k) => {
      const ilk = mod === 'chapter' && n > 1 && k === 0, hapSatir = hap && k === n - 1;
      const kalan = n - 1 - k;
      const bol = T && !ilk && !hapSatir && parcalar.length + kalan < 6
        ? sarBol(ctx, m, wt, temel, kutu.w * 0.94, aile, iz).slice(0, Math.max(1, 6 - parcalar.length - kalan)) : [m];
      bol.forEach((q, j) => parcalar.push({ m: q, k, son: j === bol.length - 1 }));
    });
    const N = parcalar.length;
    const metinler = parcalar.map(q => q.m);
    const boylar = parcalar.map(q => {
      const ilk = mod === 'chapter' && n > 1 && q.k === 0;
      const b = ilk ? temel * 0.42 : temel;
      const pad = hap && q.k === n - 1 ? u * 8 : 0;
      return hap && q.k === n - 1 && T ? sigdir(ctx, q.m, 700, b, kutu.w * 0.94 - pad, aile, iz)
        : sigdir(ctx, q.m, ilk ? ilkWt : wt, b, kutu.w * 0.94 - pad, aile, iz);
    });
    /* Aynı kaynağın parçaları tek punto taşır (en küçüğü). */
    for (let v = 0; v < N; v++) if (parcalar[v].k !== (v ? parcalar[v - 1].k : -1)) {
      let z = v, en = boylar[v];
      while (z + 1 < N && parcalar[z + 1].k === parcalar[v].k) en = Math.min(en, boylar[++z]);
      for (let j = v; j <= z; j++) boylar[j] = en;
    }
    const satirAra = boylar.map((b, v) => b * (v + 1 < N && parcalar[v + 1].k === parcalar[v].k ? 1.06 : 1.18));
    let top = satirAra.reduce((a, b) => a + b, 0) + (hap ? u * 4 : 0);
    let olcek = 1;
    if (top > kutu.h) { olcek = kutu.h / top; top = kutu.h; }
    let y = kutu.y + (kutu.h - top) / 2;
    const xs = sol ? kutu.x : sag ? kutu.x + kutu.w : kutu.x + kutu.w / 2;
    ctx.textAlign = hz;
    ctx.textBaseline = 'alphabetic';
    let kelimeNo = 0;
    const toplamKelime = mod === 'words' ? metinler.reduce((a, m) => a + (m.match(/\S+/g) || []).length, 0) : N;
    for (let v = 0; v < N; v++) {
      const i = parcalar[v].k;
      const px = boylar[v] * olcek, ara = satirAra[v] * olcek;
      const ilk = mod === 'chapter' && n > 1 && i === 0;
      const satWt = ilk ? ilkWt : wt;
      const tabanY = y + px * 1.18 * 0.82;
      const p = mod === 'words' ? 1 : giris(c, v, N);
      const m = sayacli(c, metinler[v], c.kapak ? 1 : clamp(c.yt / 0.9, 0, 1));
      ctx.save();
      if (iz && 'letterSpacing' in ctx) ctx.letterSpacing = (iz * px).toFixed(2) + 'px';
      const renk = ilk ? P.vurguMetin : (i === 0 && c.s.bolum === 'peak' && n > 1 ? P.vurguMetin : P.metin);
      if (c.s.efekt === 'maske' && !c.kapak) {
        const gw = genislik(ctx, m, satWt, aile, iz) * px, pay = px * 0.15;
        const x0 = sol ? xs - pay : sag ? xs - gw - pay : xs - gw / 2 - pay;
        ctx.beginPath();
        ctx.rect(x0, tabanY - px * 1.05 - pay, (gw + 2 * pay) * expoOut(clamp((c.yt - v * 0.12) / 0.6, 0, 1)), px * 1.35 + 2 * pay);
        ctx.clip();
      }
      if (hap && i === n - 1) {
        const gw = genislik(ctx, m, 700, aile, iz) * px * 0.8, hy = u * 2.6, hw = gw + u * 7, hh = px * 0.8 + hy * 2;
        const hx = sol ? xs : sag ? xs - hw : xs - hw / 2, hyTop = tabanY - px * 0.8 - hy + u * 2;
        ctx.globalAlpha *= p;
        ctx.translate(0, (1 - p) * u * 5);
        ctx.fillStyle = P.vurgu;
        yuvarlak(ctx, hx, hyTop, hw, hh, hh / 2 * c.kose);
        ctx.fill();
        ctx.fillStyle = P.vurguUstu;
        ctx.font = font(700, px * 0.8, aile);
        ctx.textAlign = 'center';
        ctx.fillText(m, hx + hw / 2, hyTop + hy + px * 0.8 * 0.8);
        ctx.restore();
        y += ara + u * 4;
        continue;
      }
      ctx.fillStyle = renk;
      ctx.font = font(satWt, px, aile);
      /* F10 U2: sahne.hareket.giris paket metinGiris'inin ve mod varsayılanının önüne geçer. */
      if (c.hk && c.hk.giris) {
        satirHareket(c, { m, v, N, px, xs, tabanY, satWt, aile, iz, sol, sag, ilk, mod, kelimeNo, toplamKelime });
        if (mod === 'words') kelimeNo += (m.match(/\S+/g) || []).length;
        ctx.restore();
        y += ara;
        continue;
      }
      /* Paket metin girişi: p doğrusal ilerleme (kapakta 1), rnd satıra özgü sabit tohumlu; true dönerse varsayılan çizim atlanır. */
      if (c.paket && c.paket.metinGiris) {
        const satir = { metin: m, i, n, px, x: xs, tabanY, renk, agirlik: satWt, aile, iz, hiza: hz, ilk, mod, maxW: kutu.w * 0.94, son: parcalar[v].son, v, N };
        if (kanca(c, 'metinGiris', () => c.paket.metinGiris(ctx, satir, girisHam(c, v, N), kutu, mulberry32(c.tohum + c.i * 7919 + v * 131), c.d))) {
          ctx.restore();
          y += ara;
          continue;
        }
      }
      if (mod === 'words') {
        const kel = m.match(/\S+/g) || [];
        const bos = genislik(ctx, ' ', satWt, aile, iz) * px;
        const gw = kel.map(k => genislik(ctx, k, satWt, aile, iz) * px);
        const tw = gw.reduce((a, b) => a + b, 0) + bos * Math.max(0, kel.length - 1);
        let x = sol ? xs : sag ? xs - tw : xs - tw / 2;
        /* genislik() önbellekte yoksa ctx.font'u 100 px ölçüm yazısına çevirir; kelimeler o boyla çizilmesin (ilk kare kayması) */
        ctx.font = font(satWt, px, aile);
        ctx.textAlign = 'left';
        for (let j = 0; j < kel.length; j++) {
          const q = giris(c, kelimeNo++, toplamKelime, 0.5);
          ctx.globalAlpha = c.a0 * q;
          ctx.fillText(kel[j], x, tabanY + (1 - q) * u * 3);
          x += gw[j] + bos;
        }
      } else if (mod === 'slam' && !ilk) {
        const s = 1 + 0.6 * (1 - p);
        let dx = 0;
        const inis = girisBas(c, v, N) + c.gs * 0.6;
        if (!c.kapak && c.yt >= inis && c.yt < inis + 3 / c.fps) dx = (mulberry32(c.tohum + c.kare)() - 0.5) * u * 1.2;
        ctx.globalAlpha *= Math.min(1, p * 3);
        ctx.translate(xs + dx, tabanY - px * 0.35);
        ctx.scale(s, s);
        ctx.fillText(m, 0, px * 0.35);
      } else {
        ctx.globalAlpha *= p;
        ctx.fillText(m, xs, tabanY + (1 - p) * u * 6);
        if (ilk) {
          ctx.fillStyle = P.vurgu;
          const bw = u * 10 * p;
          ctx.fillRect(sol ? xs : sag ? xs - bw : xs - bw / 2, tabanY + u * 1.4, bw, u * 0.6);
        }
      }
      ctx.restore();
      y += ara;
    }
  }

  /* F10 U2 — satirHareket(c, o): satırı hareket kütüphanesinin girişiyle çizer (satirBlok'un açık save'i içinde, font/renk kurulu).
     words: kelime kelime (kelime sırasıyla gecikmeli); harf_harf: harf harf (konumlar önek genişliğinden, kerning korunur);
     öteki girişler: tek parça. Kutu = satırın mürekkep kutusu; r satıra özgü tohumlu. */
  function satirHareket(c, o) {
    const { ctx, u, hk } = c, r = mulberry32(c.tohum + c.i * 7919 + o.v * 131 + 17);
    const gen = t => genislik(ctx, t, o.satWt, o.aile, o.iz) * o.px;
    const kutu = (x, w) => ({ x, y: o.tabanY - o.px * 1.0, w, h: o.px * 1.3 });
    const tam = gen(o.m), x0 = o.sol ? o.xs : o.sag ? o.xs - tam : o.xs - tam / 2;
    const ham = girisHam(c, o.v, o.N), parca = [];
    if (o.mod === 'words') {
      const kel = o.m.match(/\S+/g) || [], bos = gen(' '), gw = kel.map(gen);
      const tw = gw.reduce((a, b) => a + b, 0) + bos * Math.max(0, kel.length - 1);
      let x = o.sol ? o.xs : o.sag ? o.xs - tw : o.xs - tw / 2;
      kel.forEach((t, j) => { parca.push({ t, x, w: gw[j], e: egriE(c, girisHam(c, o.kelimeNo + j, o.toplamKelime, 0.5)) }); x += gw[j] + bos; });
    } else if (hk.girisAd === 'harf_harf') {
      const H = Array.from(o.m), L = H.length;
      let on = '';
      H.forEach((t, j) => {
        const x = x0 + (on ? gen(on) : 0);
        on += t;
        if (/\S/.test(t)) parca.push({ t, x, w: gen(t), h: true, e: egriE(c, clamp((ham * (L + 3) - j) / 3, 0, 1)) });
      });
    } else parca.push({ t: o.m, x: x0, w: tam, e: egriE(c, ham) });
    /* genislik() ölçüm için ctx.font'u değiştirebilir: çizimden önce satır fontuna dön */
    ctx.font = font(o.satWt, o.px, o.aile);
    ctx.textAlign = 'left';
    for (const q of parca) {
      ctx.save();
      if (q.h) { ctx.globalAlpha *= clamp(q.e, 0, 1); ctx.translate(0, (1 - q.e) * u * 2); }
      else hk.giris(ctx, q.e, kutu(q.x, q.w), u, r);
      ctx.fillText(q.t, q.x, o.tabanY);
      ctx.restore();
    }
    if (o.ilk) {
      const p = clamp(egriE(c, ham), 0, 1), bw = u * 10 * p;
      ctx.fillStyle = c.P.vurgu;
      ctx.fillRect(o.sol ? o.xs : o.sag ? o.xs - bw : o.xs - bw / 2, o.tabanY + u * 1.4, bw, u * 0.6);
    }
  }

  /* ---------- sahne dilleri ---------- */
  function baslikAl(c) {
    const s = c.s, G = c.G, u = c.u;
    if (!s.satirlar.length) return G;
    const h = Math.min(G.h * 0.24, u * 22), ust = u * 7;
    satirBlok(c, s.satirlar.slice(0, 2), { x: G.x, y: G.y + ust, w: G.w, h }, { boy: u * 6.4 });
    return { x: G.x, y: G.y + ust + h + u * 3, w: G.w, h: G.h - h - ust - u * 3 };
  }

  /* yerKutu(c) → paketin yerleşim varyantının kutusu (G'nin kesirleri); varyant yoksa G. */
  function yerKutu(c) {
    const y = c.yer && c.yer.kutu, G = c.G;
    if (!y) return G;
    return { x: G.x + G.w * y.x, y: G.y + G.h * y.y, w: G.w * y.w, h: G.h * y.h };
  }
  function kinetic(c) {
    const hap = c.s.efekt === 'kapanis_hapi';
    satirBlok(c, c.s.satirlar, yerKutu(c), { hap, yer: c.yer });
  }
  function kapanis(c) {
    const n = c.s.satirlar.length;
    satirBlok(c, c.s.satirlar, c.G, { hap: n > 1 || c.s.efekt === 'kapanis_hapi', orta: true, boy: c.u * 9 });
  }

  function data(c) {
    const { ctx, P, u, dil } = c, g = c.s.grafik;
    const A = baslikAl(c);
    const nk = g.noktalar, kes = ondalik(nk);
    const sayP = c.kapak ? 1 : expoOut(clamp((c.yt - c.gs) / 0.9, 0, 1));
    ctx.textBaseline = 'alphabetic';
    if (g.tip === 'count' || g.tip === 'ring') {
      const son = nk[nk.length - 1];
      const deger = son.d * sayP;
      const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
      if (g.tip === 'ring') {
        const R = Math.min(A.w, A.h) * 0.36, lw = u * 3.2;
        const tavan = g.birim === '%' ? 100 : Math.max(...nk.map(p => Math.abs(p.d)), 1);
        const oran = clamp(Math.abs(son.d) / tavan, 0, 1) * sayP;
        ctx.lineWidth = lw;
        ctx.strokeStyle = P.ikincil;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = P.vurgu;
        ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oran); ctx.stroke();
      }
      const yaz = degerYaz(deger, g.birim, dil, kes);
      const tam = degerYaz(son.d, g.birim, dil, kes);
      const px = sigdir(ctx, tam, 800, g.tip === 'ring' ? u * 13 : u * 24, A.w * (g.tip === 'ring' ? 0.5 : 0.92), c.aile);
      ctx.textAlign = 'center';
      ctx.fillStyle = P.vurguMetin;
      ctx.font = font(800, px, c.aile);
      ctx.fillText(yaz, cx, cy + px * 0.35);
      const lp = sigdir(ctx, son.e, 600, u * 5, A.w * 0.9, c.aile);
      ctx.fillStyle = P.soluk;
      ctx.font = font(600, lp, c.aile);
      ctx.globalAlpha = c.a0 * giris(c, 1, 2);
      ctx.fillText(son.e, cx, cy + px * 0.35 + lp * 1.8 + (g.tip === 'ring' ? Math.min(A.w, A.h) * 0.2 : 0));
      ctx.globalAlpha = c.a0;
      return;
    }
    const n = nk.length;
    const ust = u * 7, alt = u * 7;
    const gx = A.x + u * 2, gw = A.w - u * 4;
    let gy = A.y + ust, gh = Math.max(u * 10, A.h - ust - alt);
    const maks = Math.max(...nk.map(p => Math.abs(p.d)), 1e-9);
    const aralik = gw / n;
    const etPx = Math.min(u * 3.6, Math.min(...nk.map(p => sigdir(ctx, p.e, 600, u * 3.6, aralik * 0.92, c.aile))));
    const dPx = Math.min(u * 4.4, Math.min(...nk.map(p => sigdir(ctx, degerYaz(p.d, g.birim, dil, kes), 700, u * 4.4, aralik * 0.92, c.aile))));
    /* Kaynaksız grafikte sağ üstte "Temsili veri" rozeti var: en yüksek değerin etiketi rozetin altında kalsın (alan aşağıdan kısalır). */
    if (!g.kaynakli) {
      const tavan = c.G.y + u * (ROZET_YUK + 3) + dPx * 0.8;
      if (gy < tavan) { gh = Math.max(u * 6, gh - (tavan - gy)); gy = tavan; }
    }
    /* paket.grafik {dolgu: duz | tarama | kontur, etiket: ust | ic, eksen: cizgi | izgara, kose (çubuk köşe çarpanı)} */
    const GR = c.paket && c.paket.grafik || {};
    ctx.strokeStyle = rgba(P.metin, 0.25);
    ctx.lineWidth = Math.max(1, u * 0.2);
    ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh);
    if (GR.eksen === 'izgara') for (let k = 1; k <= 3; k++) { const yy = gy + gh - gh * k / 3; ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); }
    ctx.stroke();
    ctx.textAlign = 'center';
    if (g.tip === 'line') {
      const pts = nk.map((p, i) => [gx + aralik * (i + 0.5), gy + gh - gh * Math.abs(p.d) / maks]);
      const ilerle = c.kapak ? 1 : clamp((c.yt - 0.1) / Math.max(0.3, ((c.hk && c.hk.ritim) || 0.7) * c.sure - 0.1), 0, 1);
      const son = ilerle * (n - 1);
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = u * 0.9;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n && i - 1 < son; i++) {
        const f = clamp(son - (i - 1), 0, 1);
        ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
      }
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const q = clamp(son - i + 1, 0, 1);
        ctx.globalAlpha = c.a0 * q;
        ctx.fillStyle = P.vurgu;
        ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], u * 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = P.vurguMetin;
        ctx.font = font(700, dPx, c.aile);
        ctx.fillText(degerYaz(nk[i].d * q, g.birim, dil, kes), pts[i][0], pts[i][1] - u * 2.4);
        ctx.fillStyle = P.soluk;
        ctx.font = font(600, etPx, c.aile);
        ctx.fillText(nk[i].e, pts[i][0], gy + gh + etPx * 1.6);
      }
      ctx.globalAlpha = c.a0;
      return;
    }
    const bw = aralik * 0.62, ic = GR.etiket === 'ic';
    /* F10 U2: çubuk girişi (sahne.hareket.giris ya da paket.ogeGiris) varsa her çubuk kendi save'inde, son boyuyla çizilir */
    const oge = !c.kapak && ((c.hk && c.hk.giris) || (c.paket && c.paket.ogeGiris));
    for (let i = 0; i < n; i++) {
      let p = giris(c, i, n), a0 = c.a0, acik = !!oge;
      const pY = p, x = gx + aralik * i + (aralik - bw) / 2, son = i === n - 1;
      if (oge) {
        const tamH = gh * Math.abs(nk[i].d) / maks;
        ctx.save();
        ctx.globalAlpha = c.a0;
        if (ogeGir(c, { tur: 'cubuk', k: i, n, x, y: gy + gh - tamH, w: bw, h: tamH }, girisHam(c, i, n))) { p = 1; a0 = ctx.globalAlpha; }
      }
      const bh = gh * Math.abs(nk[i].d) / maks * p;
      const r = Math.min(u * 1.2, bw / 4) * (typeof GR.kose === 'number' ? GR.kose : c.kose);
      ctx.fillStyle = son || ic ? P.vurgu : rgba(P.vurgu, 0.55);
      if (!son && (GR.dolgu === 'tarama' || GR.dolgu === 'kontur')) ctx.fillStyle = rgba(P.vurgu, GR.dolgu === 'tarama' ? 0.14 : 0.1);
      yuvarlak(ctx, x, gy + gh - bh, bw, Math.max(bh, 0.01), r);
      ctx.fill();
      if (!son && bh > 1 && (GR.dolgu === 'tarama' || GR.dolgu === 'kontur')) {
        ctx.save();
        if (GR.dolgu === 'tarama') {
          ctx.clip();
          ctx.strokeStyle = rgba(P.vurgu, 0.8);
          ctx.lineWidth = Math.max(1, u * 0.3);
          ctx.beginPath();
          for (let k = -bh; k < bw; k += u * 1.5) { ctx.moveTo(x + k, gy + gh); ctx.lineTo(x + k + bh, gy + gh - bh); }
          ctx.stroke();
          yuvarlak(ctx, x, gy + gh - bh, bw, bh, r);
        }
        ctx.strokeStyle = P.vurgu;
        ctx.lineWidth = Math.max(1, u * 0.4);
        ctx.stroke();
        ctx.restore();
      }
      if (ic && son && bh > 1) { ctx.strokeStyle = P.metin; ctx.lineWidth = Math.max(1, u * 0.5); ctx.stroke(); }
      /* kırpan girişte değer ve kategori çubuk kutusunun dışında kalır: kırpma kapatılır, yazı kendi ilerlemesiyle belirir */
      if (acik && c.hk && c.hk.kirpan) { ctx.restore(); acik = false; a0 = c.a0 * pY; }
      ctx.globalAlpha = a0 * p;
      const iceri = ic && bh > dPx * 1.8;
      ctx.fillStyle = iceri ? P.vurguUstu : P.vurguMetin;
      ctx.font = font(700, dPx, c.aile);
      ctx.fillText(degerYaz(nk[i].d * p, g.birim, dil, kes), x + bw / 2, iceri ? gy + gh - bh + dPx * 1.2 : gy + gh - bh - u * 1.6);
      ctx.fillStyle = P.soluk;
      ctx.font = font(600, etPx, c.aile);
      ctx.fillText(nk[i].e, x + bw / 2, gy + gh + etPx * 1.6);
      ctx.globalAlpha = c.a0;
      if (acik) ctx.restore();
    }
  }
  /* F10 U2 — ogeGir(c, oge, ham): kart/düğüm/çubuk girişi. Önce sahne.hareket.giris, yoksa paket.ogeGiris(ctx, oge, ham, d)
     (oge = {tur: 'kart'|'dugum'|'cubuk', k, n, x, y, w, h}, ham doğrusal 0..1). true → işlendi: çağıran öğeyi son konumunda çizer.
     Çağıranın açık save'i içinde çağrılır; paket kancası hata atarsa varsayılan girişe düşülür. */
  function ogeGir(c, oge, ham) {
    if (c.hk && c.hk.giris) {
      if (!c.kapak) c.hk.giris(c.ctx, egriE(c, ham), oge, c.u, mulberry32(c.tohum + c.i * 7919 + oge.k * 131 + 29));
      return true;
    }
    if (c.paket && typeof c.paket.ogeGiris === 'function') return kanca(c, 'ogeGiris', () => c.paket.ogeGiris(c.ctx, oge, ham, c.d)) === true;
    return false;
  }

  /* kartCiz(c, x, y, kw, kh, r, cerceveli) — madde kartı / akış düğümü. paket.kart {dolgu: kutu | kontur | cizgi | yok, kose (r çarpanı),
     golge (u, vurgu renkli kaydırılmış gölge), cizgi (u, kontur kalınlığı)}; kart yoksa yedek görünüm (ikincil dolgu, düğümde vurgu kontur). */
  function kartCiz(c, x, y, kw, kh, r, cerceveli) {
    const { ctx, P, u } = c, K = c.paket && c.paket.kart;
    if (!K) {
      ctx.fillStyle = P.ikincil;
      yuvarlak(ctx, x, y, kw, kh, r);
      ctx.fill();
      if (cerceveli) { ctx.strokeStyle = P.vurgu; ctx.lineWidth = u * 0.4; ctx.stroke(); }
      return;
    }
    const R = typeof K.kose === 'number' ? Math.min(r * K.kose, kw / 2, kh / 2) : r;
    const lw = Math.max(1, u * (K.cizgi > 0 ? K.cizgi : 0.35));
    if (K.golge > 0 && K.dolgu !== 'yok') {
      ctx.fillStyle = P.vurgu;
      yuvarlak(ctx, x + u * K.golge, y + u * K.golge, kw, kh, R);
      ctx.fill();
    }
    if (K.dolgu === 'kontur') {
      ctx.fillStyle = rgba(P.ikincil, 0.45);
      yuvarlak(ctx, x, y, kw, kh, R);
      ctx.fill();
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = lw;
      ctx.stroke();
    } else if (K.dolgu === 'cizgi') {
      /* yalnız ince çizgiler: üstte vurgu, altta silik */
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(x, y, kw, lw);
      ctx.fillStyle = rgba(P.metin, 0.22);
      ctx.fillRect(x, y + kh - lw, kw, lw);
    } else if (K.dolgu !== 'yok') {
      ctx.fillStyle = P.ikincil;
      yuvarlak(ctx, x, y, kw, kh, R);
      ctx.fill();
      if (K.cizgi > 0 || cerceveli) { ctx.strokeStyle = K.cizgi > 0 ? P.metin : P.vurgu; ctx.lineWidth = lw; ctx.stroke(); }
    }
  }
  /* isaretCiz(c, x, y, i) — kartın sol üst işareti: paket.kart.isaret tire | numara | nokta | kare | imlec | yok (yedek: tire). */
  function isaretCiz(c, x, y, i) {
    const { ctx, P, u } = c, t = c.paket && c.paket.kart && c.paket.kart.isaret || 'tire';
    if (t === 'yok') return;
    if (t === 'numara' || t === 'imlec') {
      ctx.fillStyle = P.vurguMetin;
      ctx.font = font(800, u * 2.4, c.aile);
      ctx.textAlign = 'left';
      ctx.fillText(t === 'numara' ? (i + 1 < 10 ? '0' : '') + (i + 1) : '>_', x + u * 3, y + u * 4.4);
      return;
    }
    ctx.fillStyle = P.vurgu;
    if (t === 'nokta') { ctx.beginPath(); ctx.arc(x + u * 3.9, y + u * 3.4, u * 0.9, 0, Math.PI * 2); ctx.fill(); return; }
    if (t === 'kare') { ctx.fillRect(x + u * 3, y + u * 2.6, u * 1.6, u * 1.6); return; }
    ctx.fillRect(x + u * 3, y + u * 3, u * 5, u * 0.7);
  }

  function diagram(c) {
    const { ctx, P, u } = c, s = c.s;
    const A = baslikAl(c);
    const n = s.dugumler.length, dikey = A.h > A.w * 1.2;
    const kw = dikey ? Math.min(A.w * 0.72, u * 70) : Math.min(A.w / n * 0.8, u * 36);
    const kh = dikey ? Math.min(A.h / n * 0.62, u * 14) : Math.min(A.h * 0.36, u * 16);
    const merkez = s.dugumler.map((_, i) => dikey
      ? [A.x + A.w / 2, A.y + A.h * (i + 0.5) / n]
      : [A.x + A.w * (i + 0.5) / n, A.y + A.h / 2]);
    const pd = s.dugumler.map((_, i) => giris(c, i, n + 1));
    ctx.strokeStyle = rgba(P.vurgu, 0.9);
    ctx.lineWidth = u * 0.5;
    for (const [a, b] of s.baglar) {
      const q = Math.min(pd[a], pd[b]);
      if (q <= 0) continue;
      const [x1, y1] = merkez[a], [x2, y2] = merkez[b];
      ctx.globalAlpha = c.a0 * q;
      ctx.beginPath();
      if (Math.abs(a - b) === 1) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (x2 - x1) * q, y1 + (y2 - y1) * q);
      } else {
        const kx = dikey ? A.x + A.w / 2 + kw * 0.75 : (x1 + x2) / 2, ky = dikey ? (y1 + y2) / 2 : A.y + A.h / 2 + kh * 1.4;
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(kx, ky, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = c.a0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const p = pd[i];
      const [x, y] = merkez[i];
      const tutar = (c.hk && c.hk.giris) || (c.paket && c.paket.ogeGiris);
      if (p <= 0 && !tutar) continue;
      ctx.save();
      ctx.globalAlpha = c.a0;
      if (tutar && ogeGir(c, { tur: 'dugum', k: i, n, x: x - kw / 2, y: y - kh / 2, w: kw, h: kh }, girisHam(c, i, n + 1))) ctx.translate(x, y);
      else if (p <= 0) { ctx.restore(); continue; }
      else { ctx.globalAlpha = c.a0 * p; ctx.translate(x, y + (1 - p) * u * 4); }
      kartCiz(c, -kw / 2, -kh / 2, kw, kh, u * 2 * c.kose, true);
      const e = s.dugumler[i].e, px = sigdir(ctx, e, 700, Math.min(u * 6, kh * 0.42), kw * 0.7, c.aile);
      ctx.fillStyle = P.metin;
      ctx.font = font(700, px, c.aile);
      ctx.fillText(e, 0, px * 0.35);
      ctx.restore();
    }
  }

  function grid(c) {
    const { ctx, P, u } = c, k = c.s.kartlar;
    const A = baslikAl(c);
    const n = k.length;
    let sut;
    if (c.G.oran === '16:9') sut = n;
    else if (c.G.oran === '9:16') sut = n === 4 ? 2 : 1;
    else sut = n <= 2 ? n : 2;
    const sat = Math.ceil(n / sut), ara = u * 2.4;
    const kw = (A.w - ara * (sut - 1)) / sut, kh = Math.min((A.h - ara * (sat - 1)) / sat, u * 40);
    const y0 = A.y + (A.h - (kh * sat + ara * (sat - 1))) / 2;
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const p = giris(c, i, n);
      const x = A.x + (i % sut) * (kw + ara), y = y0 + Math.floor(i / sut) * (kh + ara);
      ctx.save();
      ctx.globalAlpha = c.a0;
      if (!ogeGir(c, { tur: 'kart', k: i, n, x, y, w: kw, h: kh }, girisHam(c, i, n))) { ctx.globalAlpha = c.a0 * p; ctx.translate(0, (1 - p) * u * 6); }
      kartCiz(c, x, y, kw, kh, u * 2.2 * c.kose, false);
      isaretCiz(c, x, y, i);
      const ic = kw - u * 6, bpx = sigdir(ctx, k[i].b, 800, Math.min(u * 6.4, kh * 0.3), ic, c.aile);
      ctx.textAlign = 'left';
      ctx.fillStyle = P.metin;
      ctx.font = font(800, bpx, c.aile);
      const by = k[i].a ? y + u * 5 + bpx * 1.1 : y + kh / 2 + bpx * 0.35;
      ctx.fillText(k[i].b, x + u * 3, by);
      if (k[i].a) {
        const apx = sigdir(ctx, k[i].a, 500, Math.min(u * 3.8, kh * 0.18), ic, c.aile);
        ctx.fillStyle = P.soluk;
        ctx.font = font(500, apx, c.aile);
        ctx.fillText(k[i].a, x + u * 3, by + apx * 1.8);
      }
      ctx.restore();
    }
  }

  const DILLER = { kinetic, data, diagram, grid, kapanis };

  /* F11 — özel sahne. yedekSahne(s): ozel.yedek_tur şablonuyla çizilecek kopya (sahne başına bir kez; hareket yok).
     ozelKare(c, s, i, yt) → çizilebilir bitmap | null: önce olcu.ozel haritası, yoksa ozelKaynak (önizleme); hata → null. */
  const YEDEK = new WeakMap(), YEDEK_SADE = new WeakMap();
  function yedekSahne(s) {
    let y = YEDEK.get(s);
    if (!y) {
      y = Object.assign({}, s, { tur: s.ozel && DILLER[s.ozel.yedek_tur] ? s.ozel.yedek_tur : 'kinetic' });
      delete y.ozel; delete y.hareket;
      YEDEK.set(s, y);
    }
    return y;
  }
  /* F11d [6b] — yaratıcı kipte yedek kopya: standart yedek_tur dili okunmaz; kapanışta 'kapanis', ötekilerde nötr düzen (tur yalnız
     işaret; sade çizim DILLER'e gitmez). Kamera/efekt/hareket/mod/çıkış alanları atılır. */
  function yedekSahneSade(s, son) {
    let y = YEDEK_SADE.get(s);
    if (!y) {
      y = Object.assign({}, s, { tur: son ? 'kapanis' : 'kinetic' });
      delete y.ozel; delete y.hareket; delete y.kamera; delete y.efekt; delete y.mod;
      YEDEK_SADE.set(s, y);
    }
    return y;
  }
  /* F11d — yaratıcı kip: ilk ya da son sahne özel (standart Geliştir 0. sahneyi ve kapanışı özel yapamaz, F11b §2; yaratıcıda
     hepsi özel, F11c M2). Karışık standart film (yalnız ortadaki sahneler özel) eski yedek şablon yolunda kalır. */
  function yaraticiKip(film) {
    const S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    return S.length > 0 && !!((S[0] && S[0].tur === 'ozel') || (S[S.length - 1] && S[S.length - 1].tur === 'ozel'));
  }
  /* F11d [6a] sadeCiz(c) — yaratıcı kipte yedeğe düşen sahne: paletin zemini + ortalı, nötr metin düzeni (paket, tarz süsü, doku,
     kamera, efekt, sayaç, hareket ve üst katman yok). Satırlar güvenli alanda ortalanır; uzun satır kelimeden 2–3 parçaya sarılır.
     Giriş yalnız yumuşak saydamlık + küçük kayma (kapakta tam). Kapanışta ilk satır biraz büyük. Logo çizimin dışındadır (dışa aktarma). */
  /* sadeSatirlar(s) → sade düzenin metinleri: sahnenin kendi satırları; satırsız veri/ızgara/diyagram sahnesinde grafik noktaları,
     kartlar ya da düğümler düz metne çevrilir (en çok 5); grafik/kart çizimi yok */
  function sadeSatirlar(s) {
    const temiz = a => a.filter(m => typeof m === 'string' && m.trim());
    let L = temiz(Array.isArray(s.satirlar) ? s.satirlar : []);
    if (!L.length && s.grafik && Array.isArray(s.grafik.noktalar)) {
      const b = typeof s.grafik.birim === 'string' ? s.grafik.birim.trim() : '';
      L = temiz(s.grafik.noktalar.map(p => p && typeof p.e === 'string' && Number.isFinite(p.d) ? p.e + ' ' + p.d + b : ''));
    }
    if (!L.length && Array.isArray(s.kartlar)) L = temiz(s.kartlar.map(k => k && k.b));
    if (!L.length && Array.isArray(s.dugumler)) L = temiz(s.dugumler.map(d => d && d.e));
    return L.slice(0, 5);
  }
  /* F14-5: gerçek video klibi (SmcAvKlip yüklüyse; aivideo-klip.js motordan önce) zeminin üstüne + perde. Modül yoksa ya da sahnenin
     klibi yoksa hiçbir şey yapmaz (çizim birebir eskisi). klipCiz senkron, fırlatmaz; ctx durumunu save/restore ile korur.
     F14-5b acilis: klibin siyahtan açılışı gelen sahnenin ilk görünen karesinden başlar (yaratıcıda notrGecis p ≥ 0.5 → gk ≥ ⌈(N−1)/2⌉;
     N = 8 → 4. kare); dip örtüsüyle çift karartma olmaz. Sahne sonunda solma yok (kesin geçiş / 0.45 dip korunur).
     F16 arka plan sürekliliği: (1) filmin ilk sahnesi ya da önceki sahnesi klipli olan sahne siyahtan/zeminden açılmaz (onceKlip);
     (2) kapak karesi (kare 0) klibi t = 0'da çizer (sahne sonunun karesi değil); (3) notrGecis önceki sahneyi çizerken c.klipEk =
     gelen sahnenin yerel anı: önceki sahnenin videosu geçişte donmaz, aynı videoyu paylaşan sahnelerde iki yan aynı ana düşer. */
  function klipZemin(c, perde) {
    const KL = klipKaydi && klipKaydi();
    if (!KL || typeof KL.klipCiz !== 'function') return;
    const N = c.yaratici && c.i > 0 ? gecisKare(c.film.sahneler, c.i, true) : 0;
    const onceKlip = c.i === 0 || (typeof KL.klipVar === 'function' && KL.klipVar(c.film, c.i - 1));
    const t = c.kapak ? 0 : c.yt + (c.klipEk || 0);
    KL.klipCiz(c, c.i, t, { perde, acilis: Math.max(0, Math.ceil((N - 1) / 2)) / c.fps, onceKlip });
  }
  function sadeCiz(c) {
    const { ctx, P, G, u } = c;
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.zemin;
    ctx.fillRect(0, 0, c.w, c.h);
    klipZemin(c, 'sade');
    const S = sadeSatirlar(c.s);
    const n = S.length;
    if (!n) return;
    const son = c.s.tur === 'kapanis', maxW = G.w * 0.9;
    const parcalar = [];
    S.forEach((m, k) => {
      const wt = k === 0 ? 800 : 600, b = u * (k === 0 ? (son ? 10 : 9) : 6.2);
      sarBol(ctx, m, wt, b, maxW).forEach(q => parcalar.push({ m: q, k, wt, px: sigdir(ctx, q, wt, b, maxW) }));
    });
    const N = parcalar.length;
    let top = parcalar.reduce((a, q, v) => a + q.px * (v + 1 < N && parcalar[v + 1].k !== q.k ? 1.5 : 1.22), 0);
    const olcek = top > G.h ? G.h / top : 1;
    top *= olcek;
    let y = G.y + (G.h - top) / 2;
    const x = G.x + G.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (let v = 0; v < N; v++) {
      const q = parcalar[v], px = q.px * olcek;
      const p = c.kapak ? 1 : expoOut(clamp((c.yt - q.k * 0.12) / c.gs, 0, 1));
      ctx.globalAlpha = p;
      ctx.fillStyle = P.metin;
      ctx.font = font(q.wt, px);
      ctx.fillText(q.m, x, y + px * 0.95 + (1 - p) * u * 2);
      y += px * (v + 1 < N && parcalar[v + 1].k !== q.k ? 1.5 : 1.22);
    }
    ctx.globalAlpha = 1;
  }
  const cizilir = b => !!b && typeof b === 'object' && b.width > 0 && b.height > 0;
  function ozelKare(c, s, i, yt) {
    const id = Sema.ozelId(s, i);
    let b = null;
    try {
      if (c.ozelHarita) b = has(c.ozelHarita, id) ? c.ozelHarita[id] : null;
      else {
        const host = sahneKaydi && sahneKaydi();
        const f = typeof api.ozelKaynak === 'function' ? api.ozelKaynak : host && typeof host.ozelKaynak === 'function' ? host.ozelKaynak : null;
        b = f ? f(id, yt, c.w, c.h) : null;
      }
    } catch (e) { b = null; }
    return cizilir(b) ? b : null;
  }

  /* sahneCiz(c, i, yerel, sure, kapak) — sahneyi zemininden itibaren çizer (kamera + efekt + dil). */
  function sahneCiz(c, i, yt, sure, kapak) {
    let s = c.film.sahneler[i], bmp = null, sade = false;
    if (s && s.tur === 'ozel') {
      bmp = ozelKare(c, s, i, yt);
      sade = !!c.sade; // F11d [6]: yaratıcı kipte yedek sade düzen (standart yedek_tur/tarz paketi yok)
      s = sade ? yedekSahneSade(s, i === c.film.sahneler.length - 1) : yedekSahne(s);
    }
    c.i = i; c.s = s; c.yt = yt; c.sure = sure; c.kapak = !!kapak;
    c.hk = bmp || sade ? null : hareketCoz(c, s);
    const ctx = c.ctx;
    /* F11c [D#1]: özel sahnenin bitmap'i olduğu gibi çizilir (paket, arka plan, üst katman yok); paket yalnız yedeğe düşen sahnede */
    if (bmp) {
      paketKur(c, null);
      ctx.globalAlpha = 1; ctx.fillStyle = c.P.zemin; ctx.fillRect(0, 0, c.w, c.h);
      klipZemin(c, 'bitmap');
      try { ctx.drawImage(bmp, 0, 0, c.w, c.h); return; } catch (e) { /* kapanmış ya da bozuk bitmap → şablon sahne */ }
    }
    if (sade) { paketKur(c, null); sadeCiz(c); return; }
    if (c.yaratici) paketKur(c, c.yedekPaket);
    if (c.paket) paketGorunum(c);
    arkaPlan(c);
    if (c.doku) dokuCiz(c);
    ctx.save();
    kamera(c);
    efektArka(c);
    ctx.globalAlpha = 1;
    /* F10 U2: çıkış sahnenin son %15'inde içerik katmanına uygulanır (kapakta ve son sahnede yok); dagilma parça parça çizer. */
    const q = c.hk && c.hk.cikis && !c.kapak && i < c.film.sahneler.length - 1 ? clamp((yt - 0.85 * sure) / (0.15 * sure), 0, 1) : 0;
    if (q > 0) {
      const n = c.hk.cikisParca, k = { x: 0, y: 0, w: c.w, h: c.h };
      for (let j = 0; j < n; j++) {
        ctx.save();
        c.hk.cikis(ctx, icDis(q), k, c.u, mulberry32(c.tohum + i * 7919 + j * 97 + 41), j, n);
        c.a0 = ctx.globalAlpha;
        const ciz = DILLER[s.tur] || kinetic, bl = c.hk.cikisBulanik ? c.hk.cikisBulanik(icDis(q), c.u) : 0;
        if (!(bl > 0 && bulanikKatman(c, bl, ciz))) {
          if (bl > 0.05 && 'filter' in ctx) ctx.filter = 'blur(' + bl.toFixed(2) + 'px)'; // katman yoksa (eski tarayıcı) tek süzgeç
          ciz(c);
        }
        c.a0 = 1;
        ctx.restore();
      }
    } else (DILLER[s.tur] || kinetic)(c);
    ctx.globalAlpha = 1;
    efektOn(c);
    ctx.restore();
    if (c.yaratici) { ctx.globalAlpha = 1; ustCiz(c); } // F11c: yedek sahnenin paket üst katmanı sahneyle birlikte (nötr geçişte birlikte solar)
  }
  /* paket üst katmanı (kanca korumalı); c.ctx üzerine — nötr geçişte katman tuvali */
  function ustCiz(c) {
    const ctx = c.ctx;
    if (!(c.paket && c.paket.ust && c.d)) return;
    ctx.save();
    kanca(c, 'ust', () => c.paket.ust(ctx, c.d));
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* bulanikKatman(c, b, ciz) → bool: içerik 1/2 ya da 1/4 tuvale bir kez çizilir, orada tek süzgeçle bulanıklaşır ve asıl tuvale
     büyütülür; öğe başına tam boy süzgeç yok. Bulanıklık küçükken (b < 2) ya da ortam desteklemiyorsa false: çağıran düz çizer. */
  const KATMAN = [null, null]; // 0-1 bulanıklık
  function katman(i, w, h) {
    let x = KATMAN[i];
    if (!x) {
      let cv = null;
      if (typeof OffscreenCanvas === 'function') cv = new OffscreenCanvas(w, h);
      else if (typeof document !== 'undefined' && document.createElement) cv = document.createElement('canvas');
      x = KATMAN[i] = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!x) return null;
    }
    x.canvas.width = w; x.canvas.height = h; // ölçü yazmak tuvali ve tüm çizim durumunu sıfırlar
    return x;
  }
  function bulanikKatman(c, b, ciz) {
    if (!(b >= 2) || !('filter' in c.ctx) || typeof c.ctx.drawImage !== 'function') return false;
    const ctx = c.ctx, a0 = c.a0, s = b >= 8 ? 0.25 : 0.5, w = Math.ceil(c.w * s), h = Math.ceil(c.h * s);
    let x, y;
    try { x = katman(0, w, h); y = x && katman(1, w, h); } catch (e) { y = null; }
    if (!y) return false;
    x.scale(w / c.w, h / c.h);
    x.lineCap = ctx.lineCap; x.lineJoin = ctx.lineJoin; x.textAlign = ctx.textAlign; x.textBaseline = ctx.textBaseline; x.direction = ctx.direction;
    c.ctx = x; c.a0 = 1;
    try { ciz(c); } finally { c.ctx = ctx; c.a0 = a0; }
    y.filter = 'blur(' + (b * s).toFixed(2) + 'px)';
    y.drawImage(x.canvas, 0, 0);
    ctx.drawImage(y.canvas, 0, 0, c.w, c.h);
    return true;
  }

  /* F11b A6: dokuCiz(c) — kartın doku katmanı, zeminin (ve paket arkasının) üstünde, içeriğin altında. Düşük opaklık, tohumsuz
     (her karede aynı: titreşmez); desen/gradyan desteklemeyen ortamda o katman atlanır. */
  const GS_KART = { keskin: 0.8, akiskan: 1.25, yayli: 1 };
  function grenDoseme(x, n) {
    const r = mulberry32(0x6772616e);
    for (let i = 0; i < n * n / 6; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)';
      x.fillRect(Math.floor(r() * n), Math.floor(r() * n), 1, 1);
    }
  }
  function dokuCiz(c) {
    const { ctx, P, w, h, u } = c;
    ctx.save();
    ctx.globalAlpha = 1;
    if (c.doku === 'grain') {
      const d = desen.call({ tarz: 'gd' }, ctx, 'gd-gren', 128, grenDoseme);
      if (d) { ctx.globalAlpha = 0.1; ctx.fillStyle = d; ctx.fillRect(0, 0, w, h); }
    } else if (c.doku === 'izgara' || c.doku === 'cizgi') {
      ctx.strokeStyle = rgba(P.metin, c.doku === 'izgara' ? 0.06 : 0.05);
      ctx.lineWidth = Math.max(1, u * 0.1);
      ctx.beginPath();
      if (c.doku === 'izgara') {
        const ad = u * 8;
        for (let x = ad; x < w; x += ad) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
        for (let y = ad; y < h; y += ad) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      } else {
        const ad = u * 6;
        for (let x = -h; x < w; x += ad) { ctx.moveTo(x, h); ctx.lineTo(x + h, 0); }
      }
      ctx.stroke();
    } else if (c.doku === 'vinyet' && typeof ctx.createRadialGradient === 'function') {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  /* hareketCoz(c, s) → çözülmüş sahne.hareket | null (alan yoksa ya da kütüphane yüklenmediyse null: eski çizim). */
  function hareketCoz(c, s) {
    if (!s || !s.hareket || !c.H) return null;
    try { return c.H.coz(s.hareket); } catch (e) { return null; }
  }

  /* ---------- paketler ---------- */
  /* desen(ctx, anahtar, boyut, cizici) → küçük döşeme deseni (gren, tarama çizgisi). Döşeme bir kez üretilir (OffscreenCanvas
     ya da gizli canvas), desen ctx başına önbelleklenir; kare başına piksel işlemi yok. Ortam desteklemiyorsa null (paket yedeğe düşer). */
  const DOSEME = new Map();
  const DESEN = typeof WeakMap === 'function' ? new WeakMap() : null;
  function doseme(anahtar, boyut, cizici) {
    let cv = DOSEME.get(anahtar);
    if (cv !== undefined) return cv;
    cv = null;
    try {
      if (typeof OffscreenCanvas === 'function') cv = new OffscreenCanvas(boyut, boyut);
      else if (typeof document !== 'undefined' && document.createElement) { cv = document.createElement('canvas'); cv.width = boyut; cv.height = boyut; }
      const x = cv && cv.getContext ? cv.getContext('2d') : null;
      if (x) cizici(x, boyut); else cv = null;
    } catch (e) { cv = null; }
    if (DOSEME.size > 32) DOSEME.clear();
    DOSEME.set(anahtar, cv);
    return cv;
  }
  /* F10 U1: anahtarlar tarz + döşeme boyutu (DESEN'de ayrıca tuval ölçüsü) içerir; iki paket aynı adı kullansa ya da tuval
     yeniden boyutlansa bile bayat desen dönmez. Desen önbelleği ctx başına (WeakMap): her çizim bağlamı kendi desenini taşır. */
  function desen(ctx, anahtar, boyut, cizici) {
    if (!ctx || typeof ctx.createPattern !== 'function' || !DESEN) return null;
    let m = DESEN.get(ctx);
    if (!m) { m = new Map(); DESEN.set(ctx, m); }
    const tarz = this && typeof this.tarz === 'string' ? this.tarz : '', cv0 = ctx.canvas || {};
    const dk = tarz + '|' + boyut + '|' + anahtar;
    const k = dk + '|' + (cv0.width || 0) + 'x' + (cv0.height || 0);
    let d = m.get(k);
    if (d !== undefined) return d;
    const cv = doseme(dk, boyut, cizici);
    try { d = cv ? ctx.createPattern(cv, 'repeat') : null; } catch (e) { d = null; }
    if (m.size > 32) m.clear();
    m.set(k, d);
    return d;
  }
  /* Paket kancalarına verilen salt-okunur yardımcılar (d'nin prototipi). */
  const YARDIM = Object.freeze({ rgba, mulberry32, font, genislik, sigdir, buyuk, clamp, yuvarlak, expoOut, icDis, desen, parlaklik: Palet.parlaklik, paletOnar: Palet.paletOnar, karistir: Palet.karistir });
  /* Paket palet kancasının döndürdüğü palet: 7 anahtar da #rrggbb olmalı, değilse yok sayılır (temel palet kalır). */
  const PALET_ANAHTAR = ['zemin', 'metin', 'vurgu', 'ikincil', 'vurguMetin', 'vurguUstu', 'soluk'];
  const paletGecerli = q => !!q && typeof q === 'object' && PALET_ANAHTAR.every(k => typeof q[k] === 'string' && /^#[0-9a-f]{6}$/i.test(q[k]));
  /* paketGorunum(c) → c.yer (sahnenin yerleşim varyantı, film tohumu + sahne no'dan), c.d (kanca görünümü) ve
     c.P (paket.palet(temel, d) kancası varsa sahneye özel palet; deterministik olmalı, temel palet c.P0'da durur). */
  function paketGorunum(c) {
    const pk = c.paket;
    c.P = c.P0;
    c.yer = typeof pk.yerlesim === 'function' ? kanca(c, 'yerlesim', () => pk.yerlesim((c.tohum + c.i * 7919) >>> 0)) || null : null;
    const d = Object.create(YARDIM);
    d.w = c.w; d.h = c.h; d.u = c.u; d.G = c.G; d.P = c.P; d.fps = c.fps; d.kare = c.kare; d.tohum = c.tohum;
    d.dil = c.dil; d.tarz = c.tarz; d.vurus = c.vurus; d.i = c.i; d.s = c.s; d.yt = c.yt; d.sure = c.sure;
    d.kapak = c.kapak; d.p = c.kapak ? 1 : clamp(c.yt / c.sure, 0, 1); d.yer = c.yer; d.n = c.film.sahneler.length;
    d.kutu = yerKutu(c);
    if (typeof pk.palet === 'function') {
      let q = null;
      try { q = pk.palet(c.P0, d); } catch (e) { uyar(c.tarz, 'palet', e); q = null; }
      if (paletGecerli(q)) { c.P = Object.freeze(Object.assign({}, q)); d.P = c.P; }
    }
    c.d = d;
  }
  /* F10 U1 — kanca yalıtımı. kanca(c, ad, fn): paket kancasını çağırır; hata atarsa paket+kanca başına tek console.warn,
     ctx'in çizim durumu (filtre, gölge, saydamlık, harf aralığı, hizalar, dönüşüm) kancadan önceki hâline döner ve undefined
     döner (çağıran varsayılan çizime düşer). Başarılı yolda hiçbir şey eklenmez (çıktı birebir aynı). Kancanın açık bıraktığı
     save düzeyleri ciz() sonunda toplanır. */
  const UYARILAN = new Set();
  function uyar(tarz, ad, e) {
    const k = tarz + '.' + ad;
    if (UYARILAN.has(k)) return;
    UYARILAN.add(k);
    if (typeof console !== 'undefined' && typeof console.warn === 'function') console.warn('[aivideo] paket kancası hata verdi: ' + k + ' (varsayılan çizime düşüldü)', e);
  }
  const DURUM_ALAN = ['filter', 'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'globalCompositeOperation', 'globalAlpha',
    'letterSpacing', 'textAlign', 'textBaseline', 'font', 'fillStyle', 'strokeStyle', 'lineWidth'];
  function durumAl(ctx) {
    const o = {};
    for (const k of DURUM_ALAN) if (k in ctx) o[k] = ctx[k];
    return { o, m: typeof ctx.getTransform === 'function' ? ctx.getTransform() : null };
  }
  function durumVer(ctx, z) {
    for (const k in z.o) { try { ctx[k] = z.o[k]; } catch (_) { /* salt-okunur ortam */ } }
    if (z.m && typeof ctx.setTransform === 'function') {
      try { ctx.setTransform(z.m); } catch (_) { const m = z.m; ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); }
    }
  }
  function kanca(c, ad, fn) {
    const ctx = c.ctx, z = durumAl(ctx);
    try { return fn(); } catch (e) { uyar(c.tarz, ad, e); durumVer(ctx, z); return undefined; }
  }
  /* paketBul(tarz) → kayıttaki paket ya da null (kayıtta yoksa motor yedek dallarıyla çizer). */
  function paketBul(tarz) {
    if (typeof paketKaydi !== 'function') return null;
    const K = paketKaydi();
    const p = K && typeof K.al === 'function' ? K.al(tarz) : null;
    return p && typeof p === 'object' ? p : null;
  }

  /* ---------- geçişler ---------- */
  /* Paket geçiş stilleri (paket.gecis: tek stil adı ya da {push: 'perde', …} eşlemi; cut her zaman kesme, adı bilinmeyen stil yedeğe düşer).
     Hepsi yalnız p, film tohumu ve kare no'ya bağlı (deterministik). o = önceki sahne, s = yeni sahne çizici. */
  const ortu = (ctx, renk, a, w, h) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = renk; ctx.fillRect(0, 0, w, h); ctx.restore(); };
  const GECIS_STIL = Object.freeze({
    /* capraz: zemin rengine yumuşak çözülme (minimal) */
    capraz(c, p, o, s) { const { ctx, P, w, h } = c; if (p < 0.5) { o(); ortu(ctx, P.zemin, icDis(p * 2), w, h); } else { s(); ortu(ctx, P.zemin, 1 - icDis((p - 0.5) * 2), w, h); } },
    /* karart: siyaha iniş + çıkış, ortada kısa siyah (sinematik) */
    karart(c, p, o, s) { const { ctx, w, h } = c; if (p < 0.45) { o(); ortu(ctx, '#000000', p / 0.45, w, h); } else if (p < 0.55) ortu(ctx, '#000000', 1, w, h); else { s(); ortu(ctx, '#000000', 1 - (p - 0.55) / 0.45, w, h); } },
    /* sayfa: eski sahne soldan sağa sayfa gibi çekilir, kenarda ince çizgi + gölge (editoryal) */
    sayfa(c, p, o, s) {
      const { ctx, P, w, h, u } = c, x = w * (1 - icDis(p));
      s();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x, h); ctx.clip(); o(); ctx.restore();
      ctx.fillStyle = rgba('#000000', 0.18); ctx.fillRect(x, 0, u * 2.4, h);
      ctx.fillStyle = rgba(P.metin, 0.6); ctx.fillRect(x - Math.max(1, u * 0.15), 0, Math.max(1, u * 0.3), h);
    },
    /* perde: 6 yatay jaluzi açılır (kurumsal) */
    perde(c, p, o, s) {
      const { ctx, w, h } = c, e = icDis(p), n = 6, sh = h / n;
      o();
      ctx.save(); ctx.beginPath();
      for (let k = 0; k < n; k++) ctx.rect(0, k * sh, w, sh * clamp(e * 1.25 - k * 0.05, 0, 1));
      ctx.clip(); s(); ctx.restore();
    },
    /* kesme: vurgu bloğu 4 adımda soldan süpürür, arkasından yeni sahne (brutal) */
    kesme(c, p, o, s) {
      const { ctx, P, w, h } = c;
      if (p < 0.5) { o(); ctx.fillStyle = P.vurgu; ctx.fillRect(0, 0, w * Math.ceil(p * 8) / 4, h); }
      else { s(); ctx.fillStyle = P.vurgu; const q = Math.ceil((p - 0.5) * 8) / 4; ctx.fillRect(w * q, 0, w * (1 - q), h); }
    },
    /* rgb: dijital bozulma — yatay kaymalı şeritler + renk saçılması (neon) */
    rgb(c, p, o, s) {
      const { ctx, P, w, h, u } = c, r = mulberry32(c.tohum + c.kare * 13), k = Math.sin(Math.PI * p);
      ctx.save(); ctx.translate((r() - 0.5) * u * 4 * k, 0); if (p < 0.5) o(); else s(); ctx.restore();
      for (let i = 0; i < 6; i++) {
        const y = r() * h, hh = u * (0.6 + r() * 3.4), dx = (r() - 0.5) * u * 10 * k;
        ctx.fillStyle = rgba(i % 2 ? P.vurgu : P.metin, (i % 2 ? 0.45 : 0.22) * k);
        ctx.fillRect(dx, y, w, hh);
      }
    },
    /* leke: tohumlu dalgalı daire büyür, içinde yeni sahne (organik) */
    leke(c, p, o, s) {
      const { ctx, P, w, h, u } = c, r = mulberry32(c.tohum + 7);
      const cx = w * (0.3 + 0.4 * r()), cy = h * (0.3 + 0.4 * r()), R = Math.max(0.5, icDis(p) * Math.hypot(w, h) * 0.75), f = r() * 6.283;
      o();
      const yol = (ek) => { ctx.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, rr = (R + ek) * (1 + 0.09 * Math.sin(a * 3 + f + p * 4)); if (k) ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); };
      yol(u * 2.5); ctx.fillStyle = rgba(P.vurgu, 0.35); ctx.fill();
      ctx.save(); yol(0); ctx.clip(); s(); ctx.restore();
    },
    /* vhs: dikey kayma + parlak tarama bandı + yırtık şerit (retro) */
    vhs(c, p, o, s) {
      const { ctx, P, w, h, u } = c, k = Math.sin(Math.PI * p), ciz = p < 0.5 ? o : s;
      ctx.save(); ctx.translate(0, (p < 0.5 ? -1 : 1) * k * h * 0.04); ciz(); ctx.restore();
      const yb = (p * 1.7 % 1) * h;
      ctx.save(); ctx.beginPath(); ctx.rect(0, yb, w, u * 5); ctx.clip(); ctx.translate(u * 5 * k, 0); ciz(); ctx.restore();
      ctx.fillStyle = rgba(P.metin, 0.25 * k); ctx.fillRect(0, yb, w, u * 0.8);
    },
    /* zipla: vurgu dairesi açılır, arkasından yeni sahne salınımla (pop) */
    zipla(c, p, o, s) {
      const { ctx, P, w, h } = c, D = Math.hypot(w, h) / 2;
      const r1 = expoOut(clamp(p * 1.6, 0, 1)) * D, q = clamp((p - 0.3) / 0.7, 0, 1);
      const r2 = (q >= 1 ? 1 : 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2)) * D;
      o();
      ctx.fillStyle = P.vurgu; ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(0.5, r1), 0, Math.PI * 2); ctx.fill();
      if (r2 > 0.5) { ctx.save(); ctx.beginPath(); ctx.arc(w / 2, h / 2, r2, 0, Math.PI * 2); ctx.clip(); s(); ctx.restore(); }
    },
    /* serit: 5 dikey sütun sırayla aşağı iner (veri) */
    serit(c, p, o, s) {
      const { ctx, w, h } = c, n = 5, sw = w / n;
      o();
      ctx.save(); ctx.beginPath();
      for (let k = 0; k < n; k++) ctx.rect(k * sw, 0, sw + 0.5, h * icDis(clamp((p - k * 0.08) / 0.68, 0, 1)));
      ctx.clip(); s(); ctx.restore();
    },
  });
  /* gecisStili(c, g) → paket stili fonksiyonu | null */
  function gecisStili(c, g) {
    const G = c.paket && c.paket.gecis;
    if (!G || g === 'cut') return null;
    const ad = typeof G === 'string' ? G : G[g];
    return typeof ad === 'string' && Object.prototype.hasOwnProperty.call(GECIS_STIL, ad) ? GECIS_STIL[ad] : null;
  }
  /* F10 U2 — gecisGorunum(c, i, g) → görünüm adı. Gelen sahnede hareket varsa paket.yapi.gecis[g] (GECIS_GORUNUM'dan bir ad)
     önce gelir; yoksa (ya da ad bilinmiyorsa) paket.gecis stili, o da yoksa g. Hareketsiz filmde sonuç eskisiyle aynıdır. */
  const YERLESIK = ['flash', 'flip', 'flood', 'iris', 'whip', 'push'], HG = ['zoom', 'kaydir'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const gorunumVar = ad => typeof ad === 'string' && (has(GECIS_STIL, ad) || YERLESIK.includes(ad) || HG.includes(ad));
  function gecisGorunum(c, i, g) {
    const Y = c.paket && c.paket.yapi && c.paket.yapi.gecis;
    if (Y && typeof Y === 'object' && g !== 'cut' && has(Y, g) && gorunumVar(Y[g]) && hareketCoz(c, c.film.sahneler[i])) return Y[g];
    return null;
  }
  /* F11c [D#1] + F11d-4 notrGecis(c, b, gk, N) — yaratıcı filmde zemin üzerinden geçiş (dip): iki sahne hiçbir karede birlikte
     çizilmez. p < 0.5: yalnız önceki sahnenin son anı, üstüne zemin örtüsü artar; p ≥ 0.5: yalnız gelen sahne, örtü azalır. Örtü rengi
     kabuğun y.palet.bg'si (paletCoz zemini, kart varyantsız; c.Z), saydamlığı en çok GECIS_NOTR.tepe, icDis ile; ilk/son karede ~0.
     Paket/hareket geçişi kullanılmaz. ozelKareler geçişte iki sahneyi de ister (üst küme; çizilmeyen kare önden ısınmadır).
     Önizlemede (ozelHarita yok) p < 0.5 iken gelen özel sahnenin karesi de istenir ama çizilmez: host isteği önden başlatır,
     p ≥ 0.5'te gelen sahne şablon yedeğine düşmeden hazır olur.
     F16: iki yan da klipliyse (SmcAvKlip.klipVar) tepe GECIS_KLIP; önceki sahne çizilirken c.klipEk = b.yerel (klipZemin). */
  function notrGecis(c, b, gk, N) {
    const ctx = c.ctx, K = c.K, p = clamp((gk + 1) / (N + 1), 0, 1), once = p < 0.5;
    if (once && !c.ozelHarita) { const s = c.film.sahneler[b.i]; if (s && s.tur === 'ozel') ozelKare(c, s, b.i, b.yerel); }
    ctx.save();
    if (once) {
      c.klipEk = b.yerel;
      try { sahneCiz(c, b.i - 1, K[b.i - 1].kare / c.fps, K[b.i - 1].kare / c.fps, false); } finally { c.klipEk = 0; }
    } else sahneCiz(c, b.i, b.yerel, b.sure, false);
    ctx.restore();
    ortu(ctx, c.Z || c.P0.zemin, notrOrtu(p, klipliGecis(c.film, b.i) ? GECIS_KLIP : GECIS_NOTR.tepe), c.w, c.h);
  }
  /* notrOrtu(p, tepe) → zemin örtüsünün saydamlığı: 0 → tepe (p = 0.5) → 0, icDis ile simetrik (tepe verilmezse GECIS_NOTR.tepe). */
  const notrOrtu = (p, tepe = GECIS_NOTR.tepe) => tepe * (p < 0.5 ? icDis(clamp(p * 2, 0, 1)) : 1 - icDis(clamp((p - 0.5) * 2, 0, 1)));
  /* F16 klipliGecis(film, i) → i − 1 ve i sahnelerinin ikisi de klipli mi (SmcAvKlip yoksa / klip yoksa false). */
  function klipliGecis(film, i) {
    const KL = klipKaydi && klipKaydi();
    return !!(KL && typeof KL.klipVar === 'function' && i > 0 && KL.klipVar(film, i - 1) && KL.klipVar(film, i));
  }
  function gecisCiz(c, b, gk, N) {
    const { ctx, P, w, h, u } = c, K = c.K;
    const g = c.film.sahneler[b.i].gecis;
    const p = clamp((gk + 1) / (N + 1), 0, 1), e = icDis(p);
    const onceki = () => sahneCiz(c, b.i - 1, K[b.i - 1].kare / c.fps, K[b.i - 1].kare / c.fps, false);
    const simdi = () => sahneCiz(c, b.i, b.yerel, b.sure, false);
    let ad = gecisGorunum(c, b.i, g), stil = ad ? (has(GECIS_STIL, ad) ? GECIS_STIL[ad] : null) : gecisStili(c, g);
    if (HG.includes(ad)) stil = c.H && c.H.GECIS && c.H.GECIS[ad] || null;
    if (!ad || (HG.includes(ad) && !stil)) ad = HG.includes(ad) ? 'push' : g;
    ctx.save();
    if (stil) {
      ctx.fillStyle = P.zemin; ctx.fillRect(0, 0, w, h);
      stil(c, p, onceki, simdi);
    } else if (ad === 'flash') {
      simdi();
      ctx.globalAlpha = Math.pow(1 - p, 2) * 0.9;
      ctx.fillStyle = P.metin;
      ctx.fillRect(0, 0, w, h);
    } else if (ad === 'flood') {
      if (p < 0.5) {
        onceki();
        ctx.fillStyle = P.vurgu;
        const hh = h * icDis(p * 2);
        ctx.fillRect(0, h - hh, w, hh);
      } else {
        simdi();
        ctx.fillStyle = P.vurgu;
        ctx.fillRect(0, 0, w, h * (1 - icDis((p - 0.5) * 2)));
      }
    } else if (ad === 'flip') {
      ctx.fillStyle = P.zemin;
      ctx.fillRect(0, 0, w, h);
      const sx = Math.max(0.001, Math.abs(Math.cos(Math.PI * p)));
      ctx.translate(w / 2, 0); ctx.scale(sx, 1); ctx.translate(-w / 2, 0);
      if (p < 0.5) onceki(); else simdi();
    } else if (ad === 'iris') {
      onceki();
      const R = e * Math.hypot(w, h) / 2;
      ctx.save();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(0.5, R), 0, Math.PI * 2); ctx.clip();
      simdi();
      ctx.restore();
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = u * 0.8;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(0.5, R), 0, Math.PI * 2); ctx.stroke();
    } else if (ad === 'whip') {
      ctx.save(); ctx.translate(-e * w, 0); onceki(); ctx.restore();
      ctx.save(); ctx.translate((1 - e) * w, 0); simdi(); ctx.restore();
      const r = mulberry32(c.tohum + c.kare);
      ctx.fillStyle = rgba(P.metin, 0.12 * Math.sin(Math.PI * p));
      for (let i = 0; i < 6; i++) ctx.fillRect(0, r() * h, w, u * (0.2 + r() * 0.6));
    } else {
      ctx.save(); ctx.translate(0, -e * h); onceki(); ctx.restore();
      ctx.save(); ctx.translate(0, (1 - e) * h); simdi(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- üst katman: rozet, kulp, güvenli alan çerçevesi ---------- */
  /* ust: k7 özel sahnesinde başlık güvenli alanın tepesinden başlar; rozet onun hemen üstünde durur, yazıya binmez. */
  function rozet(c, yazi, ust) {
    const { ctx, P, G, u } = c;
    const px = u * 2.6, wt = 600;
    const gw = genislik(ctx, yazi, wt) * px, pw = gw + u * 3.2, ph = u * ROZET_YUK;  // ROZET_YUK = 2,6·1,9 (dışa aktarma logosu da bunu okur)
    const x = G.x + G.w - pw, y = ust ? Math.max(u, G.y - ph - u * 2) : G.y;
    ctx.fillStyle = rgba(P.zemin, 0.82);
    yuvarlak(ctx, x, y, pw, ph, ph / 2);
    ctx.fill();
    ctx.strokeStyle = rgba(P.metin, 0.35);
    ctx.lineWidth = Math.max(1, u * 0.15);
    ctx.stroke();
    ctx.fillStyle = P.metin;
    ctx.font = font(wt, px);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(yazi, x + pw / 2, y + ph / 2 + px * 0.35);
  }
  function kulp(c, yazi) {
    const { ctx, P, G, u } = c;
    const px = sigdir(ctx, yazi, 600, u * 3, G.w * 0.5);
    ctx.fillStyle = P.soluk;
    ctx.font = font(600, px);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(yazi, G.x, G.y + px);
  }
  function cerceve(c) {
    const { ctx, P, G, u } = c;
    ctx.strokeStyle = rgba(P.metin, 0.35);
    ctx.lineWidth = Math.max(1, u * 0.18);
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([u * 1.4, u * 1.4]);
    ctx.strokeRect(G.x, G.y, G.w, G.h);
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
  }

  /* F15 K5: payliAlan(G, pay?) → alt köşe logosunun payı kadar alttan kısaltılmış güvenli alan (pay tavanı G.h·%30); pay yoksa G aynen */
  function payliAlan(G, p) {
    const a = p && typeof p.alt === 'number' && isFinite(p.alt) && p.alt > 0 ? Math.min(p.alt, G.h * 0.30) : 0;
    return a > 0 ? Object.assign({}, G, { h: G.h - a }) : G;
  }
  /* ciz(ctx, film, t, olcu?) → { sahne, kare, toplamKare, temsili }
     olcu: { w, h (yoksa ctx.canvas), fps=30, onizleme (güvenli alan çerçevesi), kulp ("@hesap" yazısı),
     logoPay ({alt} — F15: açıkça seçili alt köşe logosu; içerik logonun üstünde biter, SmcAvDisa.logoPay) }.
     film: aivideoTemizle çıktısı (SMC-AV v1). t saniye; filmin dışındaysa ilk/son kareye kıstırılır. */
  function ciz(ctx, film, t, olcu) {
    olcu = olcu || {};
    const cv = ctx.canvas || {};
    const w = olcu.w || cv.width || 1080, h = olcu.h || cv.height || 1920, fps = olcu.fps || FPS;
    const D = durum(film, fps);
    const b = Sema.sahneBul(film, t, fps, D.K);
    const G = payliAlan(guvenliAlan(w, h), olcu.logoPay);
    const c = {
      ctx, film, P: D.P, P0: D.P, Z: D.Z, K: D.K, w, h, G, u: Math.min(w, h) / 100, fps, kare: b.kare, tohum: D.tohum,
      dil: film.dil === 'en' ? 'en' : 'tr', tarz: film.tarz || 'kinetik', vurus: 60 / film.bpm,
      i: 0, s: null, yt: 0, sure: 1, kapak: false, klipEk: 0, a0: 1, hk: null,
      ozelHarita: olcu.ozel && typeof olcu.ozel === 'object' ? olcu.ozel : null,
    };
    /* F10 U2: hareket kütüphanesi (yüklenmediyse null: sahne.hareket yok sayılır) */
    const H = typeof hareketKaydi === 'function' ? hareketKaydi() : null;
    c.H = H && typeof H.coz === 'function' ? H : null;
    /* Paket alanları; paket yoksa eski değerler (GIRIS, 1, expoOut) — eski tarzların çıktısı birebir aynı.
       F11c [D#1]: yaratıcı filmde (özel sahnesi olan) film düzeyinde paket yok; tarz paketi yalnız yedeğe düşen sahnede (sahneCiz). */
    const pk = paketBul(c.tarz);
    c.yaratici = film.sahneler.some(s => s && s.tur === 'ozel'); c.yedekPaket = pk; c.kart = D.kart || null;
    c.sade = c.yaratici && yaraticiKip(film); // F11d [6]: yaratıcı kipte yedeğe düşen sahne sade (sahneCiz)
    paketKur(c, c.yaratici ? null : pk);
    /* F11b A6: kart varsa doku katmanı açılır (giriş süresi ölçeği paketKur'da); yoksa alanlar eskisi gibi */
    if (D.kart) {
      const GD = gorselKaydi();
      const dk = GD && typeof GD.doku === 'function' ? GD.doku(D.kart.kod) : null;
      c.doku = dk && dk !== 'duz' ? dk : null;
    }
    const sg = film.sahneler[b.i].grafik, temsili = !!(sg && !sg.kaynakli);
    const isaret = kareBasla(ctx);
    try {
      if (b.kare === 0) sahneCiz(c, 0, b.sure, b.sure, true);
      else {
        const N = gecisKare(film.sahneler, b.i, c.yaratici), gk = b.kare - D.K[b.i].bas;
        if (b.i > 0 && gk < N) (c.yaratici ? notrGecis : gecisCiz)(c, b, gk, N);
        else sahneCiz(c, b.i, b.yerel, b.sure, false);
      }
      ctx.globalAlpha = 1;
      if (!c.yaratici) ustCiz(c); // yaratıcıda yedek sahnenin kendi içinde (sahneCiz)
      if (temsili) rozet(c, ROZET[c.dil], film.kabuk === 7 && film.sahneler[b.i].tur === 'ozel');
      if (typeof olcu.kulp === 'string' && olcu.kulp) kulp(c, olcu.kulp);
      if (olcu.onizleme) cerceve(c);
    } finally {
      kareBitir(ctx, isaret);
    }
    return { sahne: b.i, kare: b.kare, toplamKare: b.toplamKare, temsili };
  }
  /* paketKur(c, pk) — paket alanları (pk null: GIRIS, 1, expoOut; P = P0, yerleşim/üst katman yok). F11b A6: kart varsa giriş
     süresi kartın hareket karakteriyle ölçeklenir. Standart filmde ciz başına bir kez; yaratıcıda sahne başına (§3.5). */
  function paketKur(c, pk) {
    c.paket = pk;
    c.tipo = pk && pk.tipo || null;
    c.aile = c.tipo && c.tipo.aile || null;
    c.gs = (pk && pk.girisSure > 0 ? pk.girisSure : GIRIS) * (c.kart ? GS_KART[c.kart.hareket] || 1 : 1);
    c.gecikme = pk && pk.gecikme > 0 ? pk.gecikme : 1;
    c.yumusat = pk && typeof pk.yumusat === 'function' ? x => { try { return pk.yumusat(x); } catch (e) { uyar(c.tarz, 'yumusat', e); return expoOut(x); } } : null;
    c.kose = pk && typeof pk.kose === 'number' ? pk.kose : 1;
    c.P = c.P0; c.yer = null; c.d = null;
  }
  /* F10 U1 — kare yalıtımı. kareBasla: save + kare başı sıfırlama (önceki tarzdan ya da çağırandan sızan filtre/gölge/birleştirme/
     saydamlık/harf aralığı/hiza/dönüşüm bu kareye geçmez; özellik yalnız ctx'te varsa yazılır). Yön (direction) çizimi değiştirmeyen
     bir işaret değeriyle (ltr ↔ inherit; ikisi de LTR çizer) kaydedilir: kareBitir işaret görünür kaldıkça restore eder, böylece hata
     atan ya da save'i kapatmayan bir kanca yığında düzey bırakamaz. direction yoksa (ya da rtl ise) tek restore. */
  const SIFIR = [['filter', 'none'], ['shadowBlur', 0], ['shadowColor', 'rgba(0,0,0,0)'], ['shadowOffsetX', 0], ['shadowOffsetY', 0],
    ['globalCompositeOperation', 'source-over'], ['globalAlpha', 1], ['letterSpacing', '0px'], ['textAlign', 'start'], ['textBaseline', 'alphabetic']];
  function kareBasla(ctx) {
    ctx.save();
    let isaret = null;
    if ('direction' in ctx) {
      const y = ctx.direction;
      isaret = y === 'inherit' ? 'ltr' : y === 'ltr' ? 'inherit' : null;
      if (isaret) { ctx.direction = isaret; if (ctx.direction !== isaret) isaret = null; }
    }
    if (typeof ctx.setTransform === 'function') ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const [k, v] of SIFIR) if (k in ctx && ctx[k] !== v) { try { ctx[k] = v; } catch (_) { /* desteklenmeyen değer */ } }
    return isaret;
  }
  function kareBitir(ctx, isaret) {
    if (!isaret) { ctx.restore(); return; }
    for (let n = 0; n < 64 && ctx.direction === isaret; n++) ctx.restore();
  }

  /* ustBosluk(film, sag) → üst köşedeki logonun güvenli alan üstünden inmesi gereken pay (u = kısa kenar/100 biriminde).
     Kaynaklar: paket.ustYuk (paketin üst süsü: bant, sayaç, çizgi), sağ üstte "Temsili veri" rozeti (ROZET_YUK + 1),
     uc_adim efektinin ortadaki adım çubukları (3,9). Film boyunca sabittir (logo sahneden sahneye zıplamaz). */
  function ustBosluk(film, sag) {
    const S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    /* F11d [6c]: yaratıcı kipte paket yok (özel sahne kendi çizer, yedek sade) → tarz paketinin ustYuk'u sayılmaz */
    const pk = yaraticiKip(film) ? null : paketBul(film && film.tarz || 'kinetik');
    let y = pk && typeof pk.ustYuk === 'number' && pk.ustYuk > 0 ? Math.min(30, pk.ustYuk) : 0;
    if (sag && S.some(s => s && s.grafik && !s.grafik.kaynakli)) y = Math.max(y, ROZET_YUK + 1);
    if (S.some(s => s && s.efekt === 'uc_adim')) y = Math.max(y, 3.9);
    return y;
  }

  /* olcuSec(oran) → { w, h } referans çıktı ölçüsü */
  const olcuSec = oran => { const o = ORANLAR[oran] || ORANLAR['9:16']; return { w: o.w, h: o.h }; };
  const kareSayisi = (film, fps) => { const K = Sema.sahneKareleri(film, fps || FPS), s = K[K.length - 1]; return s.bas + s.kare; };

  /* ozelKareler(film, t, fps) → [{ id, i, t }] — ciz'in bu karede isteyebileceği özel sahne kareleri (kare 0 kapak, geçişte önceki
     sahnenin son anı + gelen sahne, yoksa yalnız sahnenin kendisi; geçiş uzunluğu GECIS_NOTR). Dışa aktarma kareden önce bekler.
     F11d-4: zemin geçişinde ciz yalnız birini çizer (p < 0.5 önceki, p ≥ 0.5 gelen); liste bilerek üst küme kalır: fazla kare
     haritada kullanılmadan durur, gelen sahne ilk görünmeden ısınır, aivideo-disa.js ILERI_GECIS/paralel istek mantığı değişmez. */
  function ozelKareler(film, t, fps) {
    fps = fps || FPS;
    const S = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    if (!S.some(s => s && s.tur === 'ozel')) return [];
    const K = Sema.sahneKareleri(film, fps), b = Sema.sahneBul(film, t, fps, K), L = [];
    const ekle = (i, yt) => { const s = S[i]; if (s && s.tur === 'ozel') L.push({ id: Sema.ozelId(s, i), i, t: yt }); };
    if (b.kare === 0) ekle(0, b.sure);
    else {
      const N = gecisKare(S, b.i, true), gk = b.kare - K[b.i].bas;
      if (b.i > 0 && gk < N) ekle(b.i - 1, K[b.i - 1].kare / fps);
      ekle(b.i, b.yerel);
    }
    return L;
  }

  /* api dondurulmaz: aivideo-sahne-host.js motoraBagla ile ozelKaynak'ı yazar (önizleme kaynağı; null = şablon sahne). */
  const api = {
    FPS, ORANLAR, GECIS_KARE, GECIS_NOTR, GECIS_KLIP, DILLER: Object.keys(DILLER), ciz, guvenliAlan, payliAlan, oranBul, olcuSec, kareSayisi, mulberry32, fontlarHazir,
    ROZET_YUK, ustBosluk, yaraticiKip, GECIS_STILLERI: Object.keys(GECIS_STIL),
    GECIS_GORUNUM: Object.freeze([...YERLESIK, ...Object.keys(GECIS_STIL), ...HG]),
    ozelKaynak: null, ozelKareler, gecisKare,
  };
  return api;
});
