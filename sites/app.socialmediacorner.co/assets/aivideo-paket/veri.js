/* aivideo-paket/veri.js — veri hareket paketi (PAKETLER.md §veri, F9S): ölçülü easeOutCubic, sola hizalı sıkı yazı, satırın
   önünde ölçek çentiği. Arka plan: tohumlu ızgara, nokta ağı, eksen çerçevesi ya da soluk sütunlar. Kart: kontur + numara;
   grafik: içte etiket, ızgara eksen; geçiş: dikey şeritler sırayla iner. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const paket = kur();
  if (node) module.exports = paket;
  else if (kok && kok.AVPaket) kok.AVPaket.kaydet(paket);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  /* F10 U3: yapi derin dondurulur (kompozitör yalnız okur) */
  const dondur = o => { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') dondur(o[k]); return Object.freeze(o); };
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - Math.pow(1 - p, 3));
  const VARYANT = [
    Object.freeze({ ad: 'izgara', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.04, y: 0.3, w: 0.92, h: 0.42 }) }),
    Object.freeze({ ad: 'nokta', hiza: 'sol', olcek: 1, kutu: Object.freeze({ x: 0.04, y: 0.36, w: 0.92, h: 0.4 }) }),
    Object.freeze({ ad: 'eksen', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.1, y: 0.26, w: 0.86, h: 0.44 }) }),
    Object.freeze({ ad: 'sutun', hiza: 'sol', olcek: 1, kutu: Object.freeze({ x: 0.04, y: 0.2, w: 0.92, h: 0.42 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];

  function arka(ctx, d) {
    const { w, h, u, G, P } = d, yer = d.yer || {};
    const q = d.kapak ? 1 : yumusat(d.clamp(d.yt / 0.8, 0, 1));
    const ad = u * 10, ince = Math.max(1, u * 0.12);
    if (yer.ad === 'nokta') {
      ctx.fillStyle = d.rgba(P.metin, 0.12);
      for (let x = ad / 2; x < w; x += ad) for (let y = ad / 2; y < h * q; y += ad) ctx.fillRect(x - ince, y - ince, ince * 2, ince * 2);
    } else if (yer.ad === 'eksen') {
      /* sol ve alt eksen, çentikli; çizgiler sahne başında uzar */
      ctx.fillStyle = d.rgba(P.metin, 0.35);
      const x0 = G.x + G.w * 0.04, y0 = G.y + G.h * 0.94;
      ctx.fillRect(x0, y0 - G.h * 0.8 * q, ince * 1.5, G.h * 0.8 * q);
      ctx.fillRect(x0, y0, G.w * 0.92 * q, ince * 1.5);
      for (let k = 1; k <= 6; k++) ctx.fillRect(x0 - u, y0 - G.h * 0.8 * k / 6 * q, u, ince);
    } else if (yer.ad === 'sutun') {
      /* altta soluk tohumlu sütunlar (dekor veri) yukarı büyür */
      const r = d.mulberry32((d.tohum ^ 0x7e11) + d.i * 37), n = 7, sw = G.w / n;
      ctx.fillStyle = d.rgba(P.vurgu, 0.12);
      for (let k = 0; k < n; k++) {
        const sh = G.h * (0.12 + 0.22 * r()) * yumusat(d.clamp(q * 1.4 - k * 0.06, 0, 1));
        ctx.fillRect(G.x + k * sw + sw * 0.15, G.y + G.h - sh, sw * 0.7, sh);
      }
    } else {
      ctx.strokeStyle = d.rgba(P.ikincil, 0.55);
      ctx.lineWidth = ince;
      ctx.beginPath();
      for (let x = ad; x < w; x += ad) { ctx.moveTo(x, 0); ctx.lineTo(x, h * q); }
      for (let y = ad; y < h * q; y += ad) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    }
  }

  /* Yukarı kayarak giriş + satır önünde vurgu çentiği (ölçek işareti); words kipinde motor çizer. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    const u = d.u;
    ctx.globalAlpha *= e;
    ctx.fillText(s.metin, s.x, s.tabanY + (1 - e) * u * 3);
    if (s.hiza === 'left' && !s.ilk && s.son !== false && s.x - u * 2.2 >= kutu.x - u * 3) {
      ctx.fillStyle = d.P.vurgu;
      ctx.fillRect(s.x - u * 2.2, s.tabanY - s.px * 0.62, u * 1.1 * e, Math.max(1, u * 0.5));
    }
    return true;
  }

  return {
    ad: 'veri', surum: 1,
    yumusat,
    girisSure: 0.4,
    kose: 0.5,
    tipo: Object.freeze({ agirlik: 700, ilkAgirlik: 600, buyuk: false, hiza: 'sol', iz: -0.005, aile: null, olcek: 0.95 }),
    arka, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kontur', isaret: 'numara', kose: 0.5, cizgi: 0.2 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ic', eksen: 'izgara', kose: 0.3 }),
    adim: 'kare',
    gecis: 'serit',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 6, max: 9 }, tur: { kinetic: 2, data: 4, diagram: 2, grid: 2, kapanis: 1 }, acilis: ['rakam', 'soru'], kapanis: ['hap', 'cta'],
      doruk: [0.45, 0.6], bpm: [96, 120], ritim: [0.55, 0.75],
      giris: { yukselme: 3, maske_silme: 2, buyume: 1, soldan: 1 }, cikis: { yukari_cik: 3, solma: 2, maske_kapan: 1 },
      egri: { expoOut: 3, icDis: 2, dogrusal: 1 }, kamera: { yatay_kay: 3, dikey_kay: 1, yaklas: 1 },
      gecis: { flash: 'capraz', flip: 'flip', flood: 'serit', iris: 'serit', whip: 'kaydir', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['push', 'flip', 'cut'], kamera: ['sabit', 'kay'], efekt: ['sayac', 'halka', 'uc_adim'], mod: ['rise', 'chapter'] }),
  };
});
