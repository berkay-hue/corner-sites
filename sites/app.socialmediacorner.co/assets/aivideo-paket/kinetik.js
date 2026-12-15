/* aivideo-paket/kinetik.js — kinetik hareket paketi (PAKETLER.md §kinetik, F9S): hızlı quint yumuşatma, kalın büyük harf
   slam; satır yatay gerilmiş halde yandan hızla gelir ve oturur. Arka plan: tohumlu çapraz bant, büyük amber daire, hız çizgileri ya da köşe
   üçgeni. Kart: dolu kutu + amber tire; geçişler motorun klasik push/whip/flash hareketi (kinetik'in kimliği). */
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
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - Math.pow(1 - p, 5));
  const VARYANT = [
    Object.freeze({ ad: 'capraz-bant', hiza: 'orta', olcek: 1, kutu: Object.freeze({ x: 0.02, y: 0.3, w: 0.96, h: 0.42 }) }),
    Object.freeze({ ad: 'daire', hiza: 'orta', olcek: 1, kutu: Object.freeze({ x: 0.04, y: 0.28, w: 0.92, h: 0.44 }) }),
    Object.freeze({ ad: 'hiz', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0, y: 0.34, w: 0.96, h: 0.42 }) }),
    Object.freeze({ ad: 'ucgen', hiza: 'sol', olcek: 1.05, kutu: Object.freeze({ x: 0, y: 0.4, w: 1, h: 0.46 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];

  function arka(ctx, d) {
    const { w, h, u, G, P } = d, yer = d.yer || {};
    const q = d.kapak ? 1 : yumusat(d.clamp(d.yt / 0.35, 0, 1));
    if (yer.ad === 'capraz-bant') {
      /* çapraz bant: sahne başında soldan süpürülür, sonra çok yavaş kayar */
      const kay = d.kapak ? 0 : d.p * u * 6;
      ctx.save();
      ctx.translate(w / 2 + kay, h * 0.52);
      ctx.rotate(-12 * Math.PI / 180);
      ctx.fillStyle = d.rgba(P.vurgu, 0.14);
      const L = Math.hypot(w, h);
      ctx.fillRect(-L / 2, -u * 9, L * q, u * 18);
      ctx.fillStyle = d.rgba(P.vurgu, 0.5);
      ctx.fillRect(-L / 2, u * 10, L * q, Math.max(1, u * 0.6));
      ctx.restore();
    } else if (yer.ad === 'hiz') {
      /* hız çizgileri: tohumlu yatay çizgiler sağdan sola akar */
      const r = d.mulberry32((d.tohum ^ 0x6b1e) + d.i * 131);
      ctx.fillStyle = d.rgba(P.metin, 0.1);
      for (let k = 0; k < 9; k++) {
        const y = G.y + G.h * r(), L = u * (10 + 26 * r()), v = 0.4 + r();
        const x = ((r() * w - (d.kapak ? 0 : d.yt) * v * w * 0.5) % (w + L) + (w + L)) % (w + L) - L;
        ctx.fillRect(x, y, L, Math.max(1, u * 0.35));
      }
    } else if (yer.ad === 'ucgen') {
      /* sağ üst köşeden giren vurgu üçgeni */
      ctx.fillStyle = d.rgba(P.vurgu, 0.16);
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w, h * 0.42 * q);
      ctx.lineTo(w - w * 0.62 * q, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      /* büyük soluk daire (eski kinetik süsü), tohumlu yer, yavaşça büyür */
      const r = d.mulberry32(d.tohum + d.i * 7919);
      ctx.fillStyle = d.rgba(P.vurgu, 0.09);
      ctx.beginPath();
      ctx.arc(w * (0.15 + 0.7 * r()), h * (0.15 + 0.7 * r()), u * (35 + 20 * r()) * (0.85 + 0.15 * q + 0.05 * d.p), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* Hız girişi: satır yandan u*14'ten gelir, yatay gerilme %30 → 0 oturur (hareket bulanıklığı izlenimi); words/slam kiplerinde motor çizer. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words' || (s.mod === 'slam' && !s.ilk)) return false;
    const e = yumusat(p);
    if (e <= 0) return true;
    const yon = s.v % 2 ? 1 : -1;
    ctx.globalAlpha *= Math.min(1, p * 3);
    ctx.translate(s.x + yon * (1 - e) * d.u * 14, s.tabanY);
    ctx.scale(1 + 0.3 * (1 - e), 1 - 0.12 * (1 - e));
    ctx.fillText(s.metin, 0, 0);
    return true;
  }

  return {
    ad: 'kinetik', surum: 1,
    yumusat,
    girisSure: 0.3,
    gecikme: 0.8,
    kose: 1,
    tipo: Object.freeze({ agirlik: 800, ilkAgirlik: 600, buyuk: 'slam', hiza: 'orta', iz: -0.01, aile: null, olcek: 1.1 }),
    arka, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kutu', isaret: 'tire', kose: 1 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ust', eksen: 'cizgi', kose: 1 }),
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 7, max: 11 }, tur: { kinetic: 5, data: 1, diagram: 1, grid: 1, kapanis: 1 }, acilis: ['sert', 'rakam'], kapanis: ['cta', 'hap'],
      doruk: [0.4, 0.55], bpm: [116, 140], ritim: [0.45, 0.6],
      giris: { soldan: 3, sagdan: 3, buyume: 2, maske_silme: 1 }, cikis: { sola_kay: 3, saga_kay: 2, buyuyerek: 1, yukari_cik: 1 },
      egri: { expoOut: 4, geri: 2, basamak: 1 }, kamera: { yaklas: 3, yatay_kay: 2, sars: 2 },
      gecis: { flash: 'flash', flip: 'flip', flood: 'flood', iris: 'iris', whip: 'whip', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['cut', 'push', 'whip', 'flash'], kamera: ['yaklas', 'sars'], efekt: ['spot', 'parcacik'], mod: ['slam', 'words'] }),
  };
});
