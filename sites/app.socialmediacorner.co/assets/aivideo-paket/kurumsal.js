/* aivideo-paket/kurumsal.js — kurumsal hareket paketi (PAKETLER.md §kurumsal, F9S): sakin easeOutQuad yumuşatma, sola hizalı ölçülü
   yazı, satırlar soluktan netleşerek hafif yükselir. Arka plan: üstte amber tire + alt çizgi, solda dikey vurgu çubuğu, köşe
   çerçevesi ya da alt panel. Kart: ince alt çizgi + kare işaret; geçiş: yatay jaluzi (perde). */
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
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - (1 - p) * (1 - p));
  const VARYANT = [
    Object.freeze({ ad: 'tire', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.04, y: 0.32, w: 0.92, h: 0.4 }) }),
    Object.freeze({ ad: 'sol-cubuk', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.1, y: 0.3, w: 0.86, h: 0.42 }) }),
    Object.freeze({ ad: 'kose', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0.1, y: 0.3, w: 0.8, h: 0.4 }) }),
    Object.freeze({ ad: 'alt-panel', hiza: 'sol', olcek: 0.92, kutu: Object.freeze({ x: 0.06, y: 0.56, w: 0.88, h: 0.34 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];

  function arka(ctx, d) {
    const { u, G, P, kutu } = d, yer = d.yer || {};
    const q = d.kapak ? 1 : yumusat(d.clamp(d.yt / 1.2, 0, 1)), ince = Math.max(1, u * 0.2);
    /* her sahnede: üstte amber tire (logo bunun altına iner: ustYuk) + altta ince çizgi */
    ctx.fillStyle = P.vurgu;
    ctx.fillRect(G.x, G.y, u * 12 * q, u * 0.7);
    ctx.fillStyle = d.rgba(P.metin, 0.14);
    ctx.fillRect(G.x, G.y + G.h - ince, G.w * q, ince);
    if (d.s.tur !== 'kinetic') return;
    if (yer.ad === 'sol-cubuk') {
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(kutu.x - u * 3.5, kutu.y, Math.max(1, u * 0.6), kutu.h * q);
    } else if (yer.ad === 'kose') {
      /* köşe çerçevesi: sol üst + sağ alt L'ler */
      const L = u * 8 * q, t = Math.max(1, u * 0.35), x0 = kutu.x - u * 3, y0 = kutu.y - u * 3, x1 = kutu.x + kutu.w + u * 3, y1 = kutu.y + kutu.h + u * 2;
      ctx.fillStyle = d.rgba(P.vurgu, 0.9);
      ctx.fillRect(x0, y0, L, t); ctx.fillRect(x0, y0, t, L);
      ctx.fillRect(x1 - L, y1 - t, L, t); ctx.fillRect(x1 - t, y1 - L, t, L);
    } else if (yer.ad === 'alt-panel') {
      ctx.fillStyle = d.rgba(P.ikincil, 0.6);
      d.yuvarlak(ctx, kutu.x - u * 3, kutu.y - u * 2, (kutu.w + u * 6) * q, kutu.h + u * 4, u * 1.2);
      ctx.fill();
    }
  }

  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    ctx.globalAlpha *= 0.15 + 0.85 * e;
    ctx.fillText(s.metin, s.x, s.tabanY + (1 - e) * d.u * 1.6);
    return true;
  }

  return {
    ad: 'kurumsal', surum: 1,
    yumusat,
    girisSure: 0.5,
    gecikme: 1.2,
    kose: 0.6,
    tipo: Object.freeze({ agirlik: 700, ilkAgirlik: 600, buyuk: false, hiza: 'sol', iz: -0.005, aile: null, olcek: 0.95 }),
    arka, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'cizgi', isaret: 'kare', kose: 0.6, cizgi: 0.2 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ust', eksen: 'cizgi', kose: 0.4 }),
    adim: 'ince',
    gecis: 'perde',
    /* üstteki amber tire (G.y, 0,7u) logoyla çakışmasın */
    ustYuk: 1.7,
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 5, max: 8 }, tur: { kinetic: 3, data: 2, diagram: 2, grid: 2, kapanis: 1 }, acilis: ['soru', 'rakam'], kapanis: ['cta', 'hap'],
      doruk: [0.4, 0.6], bpm: [86, 108], ritim: [0.6, 0.8],
      giris: { maske_silme: 3, solma: 2, yukselme: 1 }, cikis: { sola_kay: 3, solma: 2, yukari_cik: 1 },
      egri: { icDis: 4, dogrusal: 1 }, kamera: { yatay_kay: 3, nefes: 2, yaklas: 1 },
      gecis: { flash: 'capraz', flip: 'flip', flood: 'perde', iris: 'serit', whip: 'kaydir', push: 'perde' },
    }),
    tercih: Object.freeze({ gecis: ['push', 'iris', 'flood'], kamera: ['sabit', 'kay'], efekt: ['yok', 'uc_adim', 'kapanis_hapi'], mod: ['rise', 'chapter'] }),
  };
});
