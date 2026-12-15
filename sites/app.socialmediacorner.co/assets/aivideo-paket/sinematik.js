/* aivideo-paket/sinematik.js — sinematik hareket paketi (PAKETLER.md §sinematik): yavaş easeOutQuart, bulanıktan netleşen ve
   harf aralığı daralan geniş izli yazı, yavaşça büyüyen radyal ışık + alt koyu gradyan, letterbox bantları (güvenli alanın
   dışında), önceden üretilmiş gren deseni (kareye bağlı kaydırma, kapakta durgun) + vinyet. */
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
  const yumusat = p => (p >= 1 ? 1 : 1 - Math.pow(1 - p, 4));
  const VARYANT = [
    Object.freeze({ ad: 'jenerik', hiza: 'orta', olcek: 0.85, kutu: Object.freeze({ x: 0, y: 0.3, w: 1, h: 0.4 }) }),
    Object.freeze({ ad: 'alt-yazi', hiza: 'orta', olcek: 0.8, kutu: Object.freeze({ x: 0.04, y: 0.58, w: 0.92, h: 0.34 }) }),
    Object.freeze({ ad: 'sol-isik', hiza: 'sag', olcek: 0.85, kutu: Object.freeze({ x: 0.2, y: 0.5, w: 0.8, h: 0.44 }) }),
    Object.freeze({ ad: 'kararan', hiza: 'orta', olcek: 0.9, kutu: Object.freeze({ x: 0.04, y: 0.36, w: 0.92, h: 0.28 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  const GREN = 128;

  function arka(ctx, d) {
    const { w, h, P } = d, yer = d.yer || {};
    const koyu = d.parlaklik(P.zemin) < 0.2;
    /* sahne boyunca 1→1.15 büyüyen yumuşak ışık ("yavaş yaklaş" hissi) */
    const sol = yer.ad === 'sol-isik';
    const cx = sol ? w * 0.12 : w / 2, cy = sol ? h * 0.12 : h * 0.42;
    const R = Math.max(w, h) * (sol ? 0.75 : 0.55) * (1 + 0.15 * d.p);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, d.rgba(P.vurgu, koyu ? 0.16 : 0.1));
    g.addColorStop(1, d.rgba(P.vurgu, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const a = ctx.createLinearGradient(0, h * 0.55, 0, h);
    a.addColorStop(0, 'rgba(0,0,0,0)');
    a.addColorStop(1, 'rgba(0,0,0,' + (koyu ? 0.45 : 0.08) + ')');
    ctx.fillStyle = a;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
    if (yer.ad === 'kararan' && d.s.tur === 'kinetic') {
      ctx.fillStyle = 'rgba(0,0,0,' + ((koyu ? 0.4 : 0.12) * d.icDis(d.p)).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }

  function ust(ctx, d) {
    const { w, h, G, P } = d;
    const koyu = d.parlaklik(P.zemin) < 0.2;
    /* gren: 128 px gürültü döşemesi bir kez üretilir; kare başına yalnız desen kaydırılır */
    const desen = d.desen(ctx, 'sine-gren', GREN, (x, b) => {
      const r = d.mulberry32(0x5eed1234);
      const im = x.createImageData(b, b), v = im.data;
      for (let k = 0; k < v.length; k += 4) {
        const c = r() < 0.5 ? 0 : 255;
        v[k] = v[k + 1] = v[k + 2] = c;
        v[k + 3] = Math.floor(r() * 30);
      }
      x.putImageData(im, 0, 0);
    });
    if (desen) {
      const ox = d.kapak ? 0 : (d.kare * 53) % GREN, oy = d.kapak ? 0 : (d.kare * 97) % GREN;
      ctx.save();
      ctx.translate(-ox, -oy);
      ctx.fillStyle = desen;
      ctx.fillRect(ox, oy, w, h);
      ctx.restore();
    }
    const R = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, R);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + (koyu ? 0.5 : 0.16) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    /* letterbox: güvenli alanın dışında kalır; filmin ilk 0,6 sn'sinde içeri kayar */
    const bant = Math.min(G.y, h - G.y - G.h, h * 0.08);
    const q = d.kapak || d.i > 0 ? 1 : d.icDis(d.clamp(d.yt / 0.6, 0, 1));
    if (bant > 0 && q > 0) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, bant * q);
      ctx.fillRect(0, h - bant * q, w, bant * q);
    }
  }

  /* Bulanıktan netleşme: blur (destek yoksa iki hayalet kopya) + alfa + harf aralığı 0.12→0.04 em; taşmayı ölçekle önler. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    const ek = 0.08 * (1 - e), ara = 'letterSpacing' in ctx;
    let gw = d.genislik(ctx, s.metin, s.agirlik, s.aile, s.iz) * s.px;
    if (ara && ek > 0) { gw += ek * Array.from(s.metin).length * s.px; ctx.letterSpacing = ((s.iz + ek) * s.px).toFixed(2) + 'px'; }
    ctx.font = d.font(s.agirlik, s.px, s.aile);
    const k = Math.min(1 + 0.06 * (1 - e), gw > 0 ? s.maxW / gw : 1);
    const bulan = (1 - e) * s.px * 0.12;
    ctx.translate(s.x, s.tabanY);
    if (k !== 1) ctx.scale(k, k);
    if (bulan > 0.3 && !('filter' in ctx)) {
      const dy = (1 - e) * d.u * 0.5, a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * e * 0.3;
      ctx.fillText(s.metin, 0, -dy);
      ctx.fillText(s.metin, 0, dy);
      ctx.globalAlpha = a0;
    } else if (bulan > 0.3) ctx.filter = 'blur(' + bulan.toFixed(1) + 'px)';
    ctx.globalAlpha *= e;
    ctx.fillText(s.metin, 0, 0);
    return true;
  }

  return {
    ad: 'sinematik', surum: 1,
    yumusat,
    girisSure: 0.9,
    tipo: Object.freeze({ agirlik: 600, ilkAgirlik: 600, buyuk: true, hiza: 'orta', iz: 0.04, aile: null, olcek: 1 }),
    arka, ust, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kontur', isaret: 'tire', kose: 0.4, cizgi: 0.16 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ust', eksen: 'cizgi', kose: 0.2 }),
    adim: 'ince',
    gecis: 'karart',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 5, max: 8 }, tur: { kinetic: 4, diagram: 1, data: 1, grid: 1, kapanis: 1 }, acilis: ['soru', 'sert'], kapanis: ['sessiz', 'hap'],
      doruk: [0.5, 0.6], bpm: [86, 110], ritim: [0.65, 0.85],
      giris: { bulanik_netles: 3, solma: 3, maske_silme: 1 }, cikis: { bulaniklas: 3, solma: 2 },
      egri: { icDis: 3, dogrusal: 2, expoOut: 1 }, kamera: { uzaklas: 3, yaklas: 2, yatay_kay: 1 },
      gecis: { flash: 'karart', flip: 'capraz', flood: 'karart', iris: 'iris', whip: 'kaydir', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['flood', 'iris', 'push'], kamera: ['yaklas', 'kay'], efekt: ['spot', 'maske'], mod: ['rise', 'chapter'] }),
  };
});
