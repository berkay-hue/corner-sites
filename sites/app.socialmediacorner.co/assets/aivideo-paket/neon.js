/* aivideo-paket/neon.js — neon hareket paketi (PAKETLER.md §neon): kısa expo giriş + tek kare parıltı titreşimi, büyük harf
   kalın ve ortalı yazı, vurgu renginde parıltı (shadowBlur; yoksa iki ince kopya), ufka daralan perspektif ızgara, tarama çizgisi
   deseni + vinyet. Kancalar saftır: rastgelelik yalnız rnd / d.tohum / d.kare; kapakta zamana bağlı her şey durgun. */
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
  const yumusat = p => (p >= 1 ? 1 : 1 - Math.pow(2, -12 * p));
  /* Yerleşim varyantları: kutu G'nin kesri. */
  const VARYANT = [
    Object.freeze({ ad: 'orta-parilti', hiza: 'orta', olcek: 1, kutu: Object.freeze({ x: 0, y: 0.12, w: 1, h: 0.76 }) }),
    Object.freeze({ ad: 'ufuk', hiza: 'orta', olcek: 0.95, kutu: Object.freeze({ x: 0, y: 0.04, w: 1, h: 0.42 }) }),
    Object.freeze({ ad: 'kose', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0, y: 0.04, w: 0.86, h: 0.5 }) }),
    Object.freeze({ ad: 'cerceve', hiza: 'orta', olcek: 0.85, kutu: Object.freeze({ x: 0.08, y: 0.24, w: 0.84, h: 0.52 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  const metinSahnesi = d => d.s.tur === 'kinetic' || d.s.tur === 'kapanis';

  function arka(ctx, d) {
    const { w, h, u, G, P, kutu } = d, yer = d.yer || {};
    const koyu = d.parlaklik(P.zemin) < 0.2;
    /* yumuşak radyal parıltı, metin bloğunun ortasında */
    const cx = kutu.x + kutu.w / 2, cy = kutu.y + kutu.h / 2, R = Math.max(w, h) * 0.6;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, d.rgba(P.vurgu, koyu ? 0.16 : 0.1));
    g.addColorStop(1, d.rgba(P.vurgu, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    /* perspektif ızgara: dikeyler kaçış noktasından, yataylar ufka doğru sıklaşır ve vuruşla akar */
    const ufuk = yer.ad === 'ufuk' ? G.y + G.h * 0.5 : G.y + G.h * 0.7;
    const akis = d.kapak ? 0 : (d.yt / d.vurus) % 1;
    ctx.strokeStyle = d.rgba(P.vurgu, metinSahnesi(d) ? 0.22 : 0.12);
    ctx.lineWidth = Math.max(1, u * 0.15);
    ctx.beginPath();
    for (let k = -10; k <= 10; k++) { ctx.moveTo(w / 2 + k * u * 1.6, ufuk); ctx.lineTo(w / 2 + k * w * 0.16, h); }
    for (let j = 0; j < 10; j++) { const t = (j + akis) / 10, y = ufuk + (h - ufuk) * t * t; ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.fillStyle = d.rgba(P.vurgu, 0.55);
    ctx.fillRect(0, ufuk - u * 0.1, w, Math.max(1, u * 0.2));
    if (!metinSahnesi(d)) return;
    if (yer.ad === 'orta-parilti') {
      /* metnin arkasında vuruşla nabız atan büyük halka */
      const r = Math.min(kutu.w, kutu.h) * 0.46 * (1 + (d.kapak ? 0 : 0.02 * Math.sin(Math.PI * 2 * d.yt / d.vurus)));
      ctx.strokeStyle = d.rgba(P.vurgu, 0.08);
      ctx.lineWidth = u * 2.4;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = d.rgba(P.vurgu, 0.35);
      ctx.lineWidth = Math.max(1, u * 0.4);
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
    } else if (yer.ad === 'cerceve') {
      /* güvenli alanı saran neon çerçeve: üç kat çizgi = ucuz parıltı (shadowBlur'suz) */
      const x = G.x - u * 1.2, y = G.y - u * 1.2, cw = G.w + u * 2.4, ch = G.h + u * 2.4;
      const kat = [[2.6, 0.08], [1.3, 0.2], [0.4, 0.95]];
      for (let k = 0; k < kat.length; k++) {
        ctx.strokeStyle = d.rgba(P.vurgu, kat[k][1]);
        ctx.lineWidth = Math.max(1, u * kat[k][0]);
        d.yuvarlak(ctx, x, y, cw, ch, u * 3);
        ctx.stroke();
      }
    } else if (yer.ad === 'kose') {
      /* sağ altta büyük, sönük sahne numarası */
      const no = String(d.i + 1).padStart(2, '0');
      const px = Math.min(G.h * 0.28, G.w * 0.42 / Math.max(0.01, d.genislik(ctx, no, 800)));
      ctx.font = d.font(800, px);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = d.rgba(P.vurgu, 0.2);
      ctx.fillText(no, G.x + G.w, G.y + G.h - u);
    }
  }

  function ust(ctx, d) {
    const { w, h, u, P } = d;
    const koyu = d.parlaklik(P.zemin) < 0.2;
    /* tarama çizgileri: önceden üretilmiş küçük desen (kare başına piksel işlemi yok) */
    const s = Math.max(3, Math.round(u * 0.4));
    const a = koyu ? 0.28 : 0.08;
    const desen = d.desen(ctx, 'neon-tara-' + s + '-' + a, s, (x, b) => { x.fillStyle = 'rgba(0,0,0,' + a + ')'; x.fillRect(0, 0, b, 1); });
    if (desen) { ctx.fillStyle = desen; ctx.fillRect(0, 0, w, h); }
    const R = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, R);
    g.addColorStop(0, d.rgba(P.zemin, 0));
    g.addColorStop(1, d.rgba(P.zemin, 0.55));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  /* Parıltılı giriş: tek kare sönme (≤ 1 sıçrama / satır), 1.15→1 ölçek, girişin ortasında 1–2 karelik yatay glitch. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    if (s.mod === 'words') return false;
    const e = yumusat(p), r1 = rnd(), r2 = rnd();
    let a = p >= 0.4 ? 1 : Math.min(1, 0.35 + p * 2);
    if (r1 < 0.65 && p >= 0.14 && p < 0.26) a = 0.15;
    if (a <= 0) return true;
    const dx = !d.kapak && p >= 0.45 && p < 0.7 ? (r2 - 0.5) * d.u * 1.2 : 0;
    const k = 1 + 0.15 * (1 - e), y0 = s.px * 0.35;
    ctx.globalAlpha *= a;
    ctx.translate(s.x + dx, s.tabanY - y0);
    ctx.scale(k, k);
    if ('shadowBlur' in ctx) {
      ctx.shadowColor = d.P.vurgu;
      ctx.shadowBlur = s.px * 0.35;
      ctx.fillStyle = d.P.vurgu;
      ctx.fillText(s.metin, 0, y0);
      ctx.shadowBlur = s.px * 0.12;
    } else {
      ctx.fillStyle = d.rgba(d.P.vurgu, 0.35);
      ctx.fillText(s.metin, 0, y0 - d.u * 0.2);
      ctx.fillText(s.metin, 0, y0 + d.u * 0.2);
    }
    ctx.fillStyle = s.renk;
    ctx.fillText(s.metin, 0, y0);
    return true;
  }

  return {
    ad: 'neon', surum: 1,
    yumusat,
    girisSure: 0.22,
    tipo: Object.freeze({ agirlik: 800, ilkAgirlik: 700, buyuk: true, hiza: 'orta', iz: 0.04, aile: null, olcek: 1.05 }),
    arka, ust, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kontur', isaret: 'nokta', kose: 1, cizgi: 0.3 }),
    grafik: Object.freeze({ dolgu: 'kontur', etiket: 'ust', eksen: 'cizgi', kose: 1 }),
    gecis: 'rgb',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 7, max: 12 }, tur: { kinetic: 5, data: 1, grid: 1, kapanis: 1 }, acilis: ['sert'], kapanis: ['cta', 'sessiz'],
      doruk: [0.35, 0.5], bpm: [124, 148], ritim: [0.45, 0.62],
      giris: { bulanik_netles: 3, harf_harf: 2, buyume: 2, kuculme: 2 }, cikis: { dagilma: 3, bulaniklas: 2, buyuyerek: 2 },
      egri: { expoOut: 3, elastik: 2, basamak: 2 }, kamera: { sars: 3, egim: 2, yaklas: 2 },
      gecis: { flash: 'rgb', flip: 'flip', flood: 'flood', iris: 'iris', whip: 'whip', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['flash', 'whip', 'cut'], kamera: ['sars', 'yaklas'], efekt: ['spot', 'halka', 'parcacik'], mod: ['slam', 'words'] }),
  };
});
