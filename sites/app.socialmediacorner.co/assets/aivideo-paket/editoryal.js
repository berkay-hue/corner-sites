/* aivideo-paket/editoryal.js — editoryal hareket paketi (PAKETLER.md §editoryal): yavaş easeInOutCubic, satırlar alttan maskeyle
   açılır, serif ince yazı (sistem Georgia; yığın Manrope ile biter), chapter üst satırı geniş izli büyük harf kategori etiketi,
   dergi sayfası çizgileri + sahne numarası, durgun kâğıt dokusu. Kancalar saftır (rastgelelik yalnız sabit tohumla). */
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
  const SERIF = 'Georgia,"Times New Roman",serif';
  const yumusat = p => (p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const VARYANT = [
    Object.freeze({ ad: 'kapak-basligi', hiza: 'sol', olcek: 1.1, kutu: Object.freeze({ x: 0, y: 0.08, w: 1, h: 0.48 }) }),
    Object.freeze({ ad: 'iki-sutun', hiza: 'sol', olcek: 0.8, kutu: Object.freeze({ x: 0.42, y: 0.3, w: 0.58, h: 0.6 }) }),
    Object.freeze({ ad: 'alinti', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0.1, y: 0.3, w: 0.86, h: 0.5 }) }),
    Object.freeze({ ad: 'sol-marj', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0.16, y: 0.36, w: 0.84, h: 0.54 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  const iki = n => String(n).padStart(2, '0');

  function arka(ctx, d) {
    const { u, G, P, kutu } = d, yer = d.yer || {};
    const q = d.kapak ? 1 : yumusat(d.clamp(d.yt / 0.9, 0, 1));
    /* üstte ince sayfa çizgisi (kulbun altında) ve altta numaralı sayfa ayağı (grafik sahnelerinde eksen etiketleriyle çakışmasın diye yok) */
    ctx.fillStyle = d.rgba(P.metin, 0.3);
    ctx.fillRect(G.x, G.y + u * 5.5, G.w * q, Math.max(1, u * 0.15));
    if (d.s.tur !== 'kinetic' && d.s.tur !== 'kapanis') return;
    ctx.fillStyle = d.rgba(P.metin, 0.16);
    ctx.fillRect(G.x, G.y + G.h - u * 4.2, G.w, Math.max(1, u * 0.12));
    const npx = u * 2.6;
    ctx.font = d.font(600, npx);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = (npx * 0.16).toFixed(2) + 'px';
    ctx.fillStyle = d.rgba(P.metin, 0.75);
    ctx.fillText(iki(d.i + 1) + ' — ' + iki(d.n), G.x, G.y + G.h - u * 0.6);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (d.s.tur !== 'kinetic') return;
    if (yer.ad === 'iki-sutun') {
      /* sol sütunda büyük serif sahne numarası, ortada ince sütun çizgisi */
      const no = iki(d.i + 1);
      const px = Math.min(G.h * 0.22, G.w * 0.3 / Math.max(0.01, d.genislik(ctx, no, 500, SERIF)));
      ctx.font = d.font(500, px, SERIF);
      ctx.fillStyle = d.rgba(P.vurgu, 0.85);
      ctx.globalAlpha = q;
      ctx.fillText(no, G.x, kutu.y + px * 0.8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = d.rgba(P.metin, 0.22);
      ctx.fillRect(G.x + G.w * 0.37, kutu.y, Math.max(1, u * 0.12), kutu.h * q);
    } else if (yer.ad === 'alinti') {
      const px = Math.min(G.h * 0.2, G.w * 0.3);
      ctx.font = d.font(700, px, SERIF);
      ctx.fillStyle = d.rgba(P.vurgu, 0.4);
      ctx.fillText('“', G.x, kutu.y + px * 0.62);
    } else if (yer.ad === 'sol-marj') {
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(G.x + G.w * 0.08, kutu.y, Math.max(1, u * 0.4), kutu.h * q);
    } else {
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(G.x, kutu.y + kutu.h + u * 1.5, u * 14 * q, u * 0.7);
    }
  }

  /* kâğıt dokusu: tohumlu noktalı küçük döşeme, film boyunca durgun */
  function ust(ctx, d) {
    const renk = d.P.metin;
    const desen = d.desen(ctx, 'edit-kagit-' + renk, 96, (x, b) => {
      const r = d.mulberry32(0x9e3779b1);
      x.fillStyle = d.rgba(renk, 0.07);
      for (let k = 0; k < 220; k++) x.fillRect(Math.floor(r() * b), Math.floor(r() * b), 1, 1);
    });
    if (desen) { ctx.fillStyle = desen; ctx.fillRect(0, 0, d.w, d.h); }
  }

  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    if (s.ilk) {
      /* kategori etiketi: Manrope 600, büyük harf, geniş iz; yavaşça belirir */
      const yazi = d.buyuk(s.metin, d.dil);
      const lpx = d.sigdir(ctx, yazi, 600, s.px * 0.72, s.maxW, null, 0.18);
      ctx.font = d.font(600, lpx);
      if ('letterSpacing' in ctx) ctx.letterSpacing = (0.18 * lpx).toFixed(2) + 'px';
      ctx.fillStyle = d.P.vurguMetin;
      ctx.globalAlpha *= e;
      ctx.fillText(yazi, s.x, s.tabanY);
      return true;
    }
    /* satır maskesi: yazı kendi taban çizgisinin altından yukarı kayarak açılır */
    if (e < 1) {
      ctx.beginPath();
      ctx.rect(kutu.x - s.px, s.tabanY - s.px * 1.1, kutu.w + s.px * 2, s.px * 1.42);
      ctx.clip();
    }
    ctx.globalAlpha *= 0.4 + 0.6 * e;
    ctx.fillText(s.metin, s.x, s.tabanY + (1 - e) * s.px * 1.5);
    return true;
  }

  return {
    ad: 'editoryal', surum: 1,
    yumusat,
    girisSure: 0.7,
    gecikme: 1.6,
    kose: 0,
    tipo: Object.freeze({ agirlik: 500, ilkAgirlik: 600, buyuk: false, hiza: 'sol', iz: -0.01, aile: SERIF, olcek: 0.95 }),
    arka, ust, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'cizgi', isaret: 'numara', kose: 0 }),
    grafik: Object.freeze({ dolgu: 'tarama', etiket: 'ust', eksen: 'cizgi', kose: 0 }),
    adim: 'ince',
    gecis: 'sayfa',
    /* üstteki sayfa çizgisi (G.y + 5,5u) logonun altında kalsın */
    ustYuk: 6.5,
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 5, max: 8 }, tur: { kinetic: 4, grid: 2, diagram: 1, data: 1, kapanis: 1 }, acilis: ['soru', 'rakam'], kapanis: ['hap', 'sessiz'],
      doruk: [0.45, 0.6], bpm: [84, 104], ritim: [0.62, 0.85],
      giris: { maske_silme: 3, harf_harf: 2, yukselme: 2, solma: 1 }, cikis: { maske_kapan: 3, solma: 2, asagi_cik: 1 },
      egri: { icDis: 3, expoOut: 2, dogrusal: 1 }, kamera: { dikey_kay: 3, nefes: 2, uzaklas: 1 },
      gecis: { flash: 'capraz', flip: 'flip', flood: 'capraz', iris: 'perde', whip: 'sayfa', push: 'kaydir' },
    }),
    tercih: Object.freeze({ gecis: ['push', 'flood', 'iris'], kamera: ['kay', 'sabit'], efekt: ['maske', 'yok'], mod: ['chapter', 'rise'] }),
  };
});
