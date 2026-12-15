/* aivideo-paket/brutal.js — brutal hareket paketi (PAKETLER.md §brutal): 4 adımlı (step) yumuşatma, ara kare yok; büyük harf
   kalın sıkı yazı, ilk satır vurgu bloğunun üstünde, satırlar yandan sert kayarak çakılır; köşesiz (kose 0) çubuk/hap; tam
   genişlik vurgu şeridi + [03/07] sayacı, kalın kenar çerçevesi; kamera adım adım. Gradyan, daire, parıltı yok. */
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
  const ADIM = 4;
  const yumusat = p => (p >= 1 ? 1 : Math.floor(p * ADIM) / ADIM);
  /* serit: G'nin kesri (y, h) — tam genişlik vurgu şeridi */
  const VARYANT = [
    Object.freeze({ ad: 'blok-ust', hiza: 'sol', olcek: 1.1, kutu: Object.freeze({ x: 0, y: 0.06, w: 1, h: 0.5 }), serit: Object.freeze({ y: 0.72, h: 0.14 }) }),
    Object.freeze({ ad: 'tam-tasma', hiza: 'sol', olcek: 1.35, kutu: Object.freeze({ x: 0, y: 0.04, w: 1, h: 0.8 }), serit: Object.freeze({ y: 0.9, h: 0.08 }) }),
    Object.freeze({ ad: 'sag-blok', hiza: 'sag', olcek: 1, kutu: Object.freeze({ x: 0, y: 0.4, w: 1, h: 0.56 }), serit: Object.freeze({ y: 0.24, h: 0.14 }) }),
    Object.freeze({ ad: 'alt', hiza: 'sol', olcek: 1.05, kutu: Object.freeze({ x: 0, y: 0.48, w: 1, h: 0.5 }), serit: Object.freeze({ y: 0.24, h: 0.14 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  const iki = n => String(n).padStart(2, '0');
  const adimla = x => Math.floor(Math.min(1, Math.max(0, x)) * ADIM) / ADIM;

  function arka(ctx, d) {
    const { w, u, G, P } = d, yer = d.yer || {};
    const q = d.kapak ? 1 : adimla(d.yt / Math.max(0.2, d.vurus));
    if (d.s.tur !== 'kinetic' || !yer.serit) {
      /* metin dışı sahneler: güvenli alanın üstünde adım adım uzayan vurgu çubuğu */
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(0, 0, w * q, Math.max(u * 1.5, G.y * 0.4));
      return;
    }
    const sy = G.y + G.h * yer.serit.y, sh = G.h * yer.serit.h;
    const sag = yer.hiza === 'sag';
    ctx.fillStyle = P.vurgu;
    ctx.fillRect(sag ? w * (1 - q) : 0, sy, w * q, sh);
    if (q < 1) return;
    const yazi = '[' + iki(d.i + 1) + '/' + iki(d.n) + ']';
    const px = Math.min(sh * 0.5, u * 7);
    ctx.font = d.font(800, px);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = sag ? 'left' : 'right';
    ctx.fillStyle = P.vurguUstu;
    ctx.fillText(yazi, sag ? G.x : G.x + G.w, sy + sh / 2 + px * 0.36);
  }

  /* kalın kenar çerçevesi (metin renginde) */
  function ust(ctx, d) {
    const { w, h, u, P } = d, b = Math.max(2, u * 1.2);
    ctx.fillStyle = P.metin;
    ctx.fillRect(0, 0, w, b);
    ctx.fillRect(0, h - b, w, b);
    ctx.fillRect(0, 0, b, h);
    ctx.fillRect(w - b, 0, b, h);
  }

  /* Çakılan satır: önce blok (ilk satır), sonra yazı; yandan u*12'den adım adım sert kayma. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    if (p <= 0) return true;
    const e = yumusat(p), u = d.u, pad = u * 1.2;
    const yon = s.hiza === 'right' ? 1 : -1;
    /* blok dolgusu güvenli alanın dışına taşmasın: tüm satırlar dolgu kadar içeri (hiza bozulmaz) */
    const ic = s.hiza === 'right' ? -pad : s.hiza === 'center' ? 0 : pad;
    ctx.translate(yon * (1 - e) * u * 12 + ic, 0);
    /* e = 0 (ilk adım) iken hiçbir şey çizilmez: içi boş blok kalmaz; blok yazıyla aynı adımda, adım adım genişleyerek gelir */
    if (e <= 0) return true;
    const blok = s.ilk || s.i === 0;
    if (blok) {
      const gw = d.genislik(ctx, s.metin, s.agirlik, s.aile, s.iz) * s.px;
      ctx.font = d.font(s.agirlik, s.px, s.aile);
      const x0 = s.hiza === 'right' ? s.x - gw : s.hiza === 'center' ? s.x - gw / 2 : s.x;
      const bw = (gw + pad * 2) * e, bx = s.hiza === 'right' ? x0 - pad + (gw + pad * 2) * (1 - e) : x0 - pad;
      ctx.fillStyle = d.P.vurgu;
      ctx.fillRect(bx, s.tabanY - s.px * 0.8 - pad, bw, s.px * 0.8 + pad * 1.8);
      ctx.fillStyle = d.P.vurguUstu;
      if (e < 1) { ctx.save(); ctx.beginPath(); ctx.rect(bx, s.tabanY - s.px * 1.2 - pad, bw, s.px * 1.6 + pad * 3); ctx.clip(); ctx.fillText(s.metin, s.x, s.tabanY); ctx.restore(); return true; }
    } else {
      ctx.fillStyle = s.renk;
    }
    ctx.fillText(s.metin, s.x, s.tabanY);
    return true;
  }

  /* kamera: yaklaş/kay adım adım; sars sahne başında yumuşatmasız 3 kare sert sarsıntı; sabit → motor */
  function kamera(ctx, d) {
    const k = d.s.kamera, q = adimla(d.p), cx = d.w / 2, cy = d.h / 2;
    if (k === 'yaklas') { const s = 1 + 0.05 * q; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); return true; }
    if (k === 'kay') { ctx.translate((0.5 - q) * d.u * 4, 0); return true; }
    if (k === 'sars') {
      if (d.yt < 3 / d.fps) {
        const r = d.mulberry32(d.tohum + d.kare * 31);
        ctx.translate((r() < 0.5 ? -1 : 1) * d.u * 1.4, (r() < 0.5 ? -1 : 1) * d.u * 0.8);
      }
      return true;
    }
    return false;
  }

  return {
    ad: 'brutal', surum: 1,
    yumusat,
    girisSure: 0.2,
    kose: 0,
    tipo: Object.freeze({ agirlik: 800, ilkAgirlik: 800, buyuk: true, hiza: 'sol', iz: -0.02, aile: null, olcek: 1.15 }),
    arka, ust, metinGiris, kamera,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kutu', isaret: 'kare', kose: 0, golge: 1.2, cizgi: 0.5 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ic', eksen: 'cizgi', kose: 0 }),
    adim: 'kare',
    gecis: 'kesme',
    /* kalın kenar çerçevesi (1,2u) */
    ustYuk: 2,
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 6, max: 10 }, tur: { kinetic: 5, grid: 2, data: 1, kapanis: 1 }, acilis: ['sert', 'rakam'], kapanis: ['cta', 'sessiz'],
      doruk: [0.3, 0.45], bpm: [120, 150], ritim: [0.45, 0.55],
      giris: { kuculme: 3, dusme: 3, soldan: 1, sagdan: 1 }, cikis: { asagi_cik: 2, kuculerek: 2, sola_kay: 1, saga_kay: 1 },
      egri: { basamak: 3, dogrusal: 2, geri: 1 }, kamera: { sars: 4, egim: 1 },
      gecis: { flash: 'kesme', flip: 'flip', flood: 'flood', iris: 'iris', whip: 'kaydir', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['cut', 'flash'], kamera: ['sabit', 'sars'], efekt: ['maske', 'yok'], mod: ['slam', 'chapter'] }),
  };
});
