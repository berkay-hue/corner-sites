/* aivideo-paket/minimal.js — minimal hareket paketi (PAKETLER.md §minimal): çok yavaş sinüs yumuşatma (easeInOutSine), bol boşluk,
   tek odak satırı (öteki satırlar küçük ve soluk), saç teli inceliğinde çizgi vurgu; yazı yalnız alfa + çok küçük yükselişle gelir.
   Arka plan düz zemin + yavaşça uzayan tek ince çizgi; doku, gradyan, parıltı yok. */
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
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : -(Math.cos(Math.PI * p) - 1) / 2);
  const VARYANT = [
    Object.freeze({ ad: 'merkez', hiza: 'orta', olcek: 1, kutu: Object.freeze({ x: 0.1, y: 0.3, w: 0.8, h: 0.4 }) }),
    Object.freeze({ ad: 'alt-ucte-bir', hiza: 'orta', olcek: 0.92, kutu: Object.freeze({ x: 0.08, y: 0.56, w: 0.84, h: 0.3 }) }),
    Object.freeze({ ad: 'sol-alt', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.04, y: 0.55, w: 0.8, h: 0.38 }) }),
    Object.freeze({ ad: 'dikey-eksen', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0.382, y: 0.3, w: 0.6, h: 0.45 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  const ince = u => Math.max(1, u * 0.14);

  /* tek ince çizgi: kinetik sahnede metin bloğunun üstünde soldan sağa (dikey-eksen'de yukarıdan aşağı) 1,6 sn'de uzar */
  function arka(ctx, d) {
    const { u, G, P, kutu } = d, yer = d.yer || {};
    if (d.s.tur !== 'kinetic' && d.s.tur !== 'kapanis') return;
    const q = d.kapak ? 1 : yumusat(d.clamp(d.yt / 1.6, 0, 1));
    if (q <= 0) return;
    ctx.fillStyle = d.rgba(P.metin, 0.2);
    if (yer.ad === 'dikey-eksen' && d.s.tur === 'kinetic') {
      ctx.fillRect(kutu.x - u * 3, kutu.y, ince(u), kutu.h * q);
      return;
    }
    const L = Math.min(G.w * 0.6, u * 20), x = yer.hiza === 'sol' && d.s.tur === 'kinetic' ? kutu.x : G.x + (G.w - L) / 2;
    ctx.fillRect(x, Math.max(G.y + u * 8, kutu.y - u * 2), L * q, ince(u));
  }
  /* efekt: sadelik — parçacık 7 soluk, yavaş nokta; spot çizilmez; öteki efektler motorda */
  function efekt(ctx, d, yer) {
    const e = d.s.efekt;
    if (yer !== 'arka' || (e !== 'parcacik' && e !== 'spot')) return false;
    if (e === 'spot') return true;
    const r = d.mulberry32((d.tohum >>> 0) + 101 + d.i), { w, h, u } = d;
    ctx.fillStyle = d.rgba(d.P.metin, 0.16);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = r() * w, y = (((r() - d.yt * 0.015) % 1) + 1) % 1 * h, b = u * 0.25;
      ctx.moveTo(x + b, y);
      ctx.arc(x, y, b, 0, Math.PI * 2);
    }
    ctx.fill();
    return true;
  }

  /* Odak satırı: chapter'da ilk (etiket) sonrası, öteki kiplerde ilk satır. Ötekiler %82 alfa ve %90 boy (çapadan küçülür → boşluk artar). */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    const u = d.u;
    if (s.ilk) {
      /* etiket: ince, geniş izli, soluk; ölçüyle yeniden sığdırılır */
      const lpx = d.sigdir(ctx, s.metin, 500, s.px * 0.8, s.maxW, s.aile, 0.2);
      ctx.font = d.font(500, lpx, s.aile);
      if ('letterSpacing' in ctx) ctx.letterSpacing = (0.2 * lpx).toFixed(2) + 'px';
      ctx.fillStyle = d.P.soluk;
      ctx.globalAlpha *= e;
      ctx.fillText(s.metin, s.x, s.tabanY - (1 - e) * u * 0.6);
      return true;
    }
    const odak = s.i === (s.mod === 'chapter' && s.n > 1 ? 1 : 0);
    const y = s.tabanY + (1 - e) * u * 0.8;
    /* odak dışı satırlar da okunur kalır: metin renginde, %82 alfa, %90 boy */
    ctx.globalAlpha *= e * (odak ? 1 : 0.82);
    if (!odak) {
      ctx.fillStyle = d.P.metin;
      ctx.translate(s.x, y);
      ctx.scale(0.9, 0.9);
      ctx.fillText(s.metin, 0, 0);
      return true;
    }
    ctx.fillText(s.metin, s.x, y);
    if (s.son === false) return true;
    /* odak satırının (sarılmışsa son parçasının) altında vurgu renginde saç teli; satır girdikten sonra yavaşça uzar */
    const gw = Math.min(s.maxW, d.genislik(ctx, s.metin, s.agirlik, s.aile, s.iz) * s.px);
    const L = Math.min(gw, u * 12) * yumusat(d.clamp(p * 1.4 - 0.4, 0, 1));
    if (L > 0) {
      const x0 = s.hiza === 'left' ? s.x : s.hiza === 'right' ? s.x - L : s.x - L / 2;
      ctx.fillStyle = d.P.vurgu;
      ctx.fillRect(x0, s.tabanY + s.px * 0.28, L, ince(u) * 1.4);
    }
    return true;
  }

  return {
    ad: 'minimal', surum: 1,
    yumusat,
    girisSure: 0.9,
    gecikme: 1.5,
    kose: 0.5,
    tipo: Object.freeze({ agirlik: 500, ilkAgirlik: 500, buyuk: false, hiza: 'orta', iz: 0.01, aile: null, olcek: 0.98 }),
    arka, metinGiris, efekt,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'cizgi', isaret: 'yok', kose: 0.5, cizgi: 0.14 }),
    grafik: Object.freeze({ dolgu: 'kontur', etiket: 'ust', eksen: 'cizgi', kose: 0.3 }),
    adim: 'ince',
    gecis: 'capraz',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 4, max: 7 }, tur: { kinetic: 5, data: 1, kapanis: 1 }, acilis: ['soru'], kapanis: ['sessiz', 'hap'],
      doruk: [0.45, 0.6], bpm: [80, 100], ritim: [0.7, 0.85],
      giris: { solma: 4, yukselme: 2, bulanik_netles: 1 }, cikis: { solma: 4, bulaniklas: 1 },
      egri: { icDis: 3, dogrusal: 2 }, kamera: { nefes: 3, uzaklas: 2 },
      gecis: { flash: 'capraz', flip: 'capraz', flood: 'capraz', iris: 'iris', whip: 'kaydir', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['flood', 'iris', 'push'], kamera: ['sabit', 'yaklas'], efekt: ['yok'], mod: ['rise', 'words'] }),
  };
});
