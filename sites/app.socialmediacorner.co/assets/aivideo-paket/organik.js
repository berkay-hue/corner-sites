/* aivideo-paket/organik.js — organik hareket paketi (PAKETLER.md §organik): sinüs yumuşatma, kelime kelime süzülerek giriş
   (words), rise'da dalgalı kenarlı soldan sağa açılma, giriş bitince ±u*0.3 nefes dalgası (kapakta durgun), odak satırı altına
   elle çizilmiş eğri vurgu. Arka: 2–3 yavaş nefes alan blob (orta noktalardan geçen kapalı quadratic eğri; ellipse yok);
   üst: önceden üretilmiş hafif kâğıt grenı. Yerleşimler: blob-arkasi, kenar-blob, dalga-alt, cerceve-el. */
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
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : Math.sin((p * Math.PI) / 2));
  const VARYANT = [
    Object.freeze({ ad: 'blob-arkasi', hiza: 'orta', olcek: 0.95, kutu: Object.freeze({ x: 0.06, y: 0.3, w: 0.88, h: 0.4 }) }),
    Object.freeze({ ad: 'kenar-blob', hiza: 'sol', olcek: 1, kutu: Object.freeze({ x: 0.02, y: 0.34, w: 0.94, h: 0.4 }) }),
    Object.freeze({ ad: 'dalga-alt', hiza: 'sol', olcek: 0.9, kutu: Object.freeze({ x: 0.04, y: 0.2, w: 0.92, h: 0.44 }) }),
    Object.freeze({ ad: 'cerceve-el', hiza: 'orta', olcek: 0.85, kutu: Object.freeze({ x: 0.1, y: 0.3, w: 0.8, h: 0.4 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];

  /* Kapalı yumuşak blob: k nokta, yarıçap faz ile hafifçe nefes alır; eğri komşu orta noktalardan geçer. */
  function blob(ctx, cx, cy, r, k, faz, t) {
    const pt = [];
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2, rr = r * (1 + 0.14 * Math.sin(faz + i * 2.1 + t * 0.6));
      pt.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    ctx.beginPath();
    const ort = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = ort(pt[k - 1], pt[0]);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < k; i++) {
      const m = ort(pt[i], pt[(i + 1) % k]);
      ctx.quadraticCurveTo(pt[i][0], pt[i][1], m[0], m[1]);
    }
    ctx.closePath();
  }

  function arka(ctx, d) {
    const { w, h, u, P, kutu } = d, yer = d.yer || {}, r0 = d.mulberry32((d.tohum >>> 0) + 977);
    const t = d.kapak ? 0 : d.yt, m = Math.min(w, h);
    const yerler = yer.ad === 'kenar-blob'
      ? [[w * 1.02, h * 0.3, m * 0.5], [-w * 0.05, h * 0.82, m * 0.42]]
      : yer.ad === 'dalga-alt'
        ? [[w * 0.86, h * 0.12, m * 0.32]]
        : [[w * 0.5, h * 0.5, m * 0.46], [w * 0.15, h * 0.18, m * 0.22], [w * 0.88, h * 0.86, m * 0.26]];
    const renk = [d.rgba(P.vurgu, 0.12), d.rgba(P.ikincil || P.vurgu, 0.14), d.rgba(P.metin, 0.05)];
    yerler.forEach((b, i) => {
      const dx = Math.sin(t * 0.35 + i * 1.7) * u * 1.2, dy = Math.cos(t * 0.3 + i * 2.3) * u * 1.2;
      ctx.fillStyle = renk[i % renk.length];
      blob(ctx, b[0] + dx, b[1] + dy, b[2], 6, r0() * 6.28, t);
      ctx.fill();
    });
    if (yer.ad === 'dalga-alt') {
      /* alttan yükselen iki yumuşak sinüs dalgası */
      for (let j = 0; j < 2; j++) {
        const taban = h * (0.82 + j * 0.06), gen = u * (2.2 - j * 0.6);
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 1; x += w / 24) ctx.lineTo(x, taban + Math.sin(x / w * Math.PI * 3 + t * 0.8 + j * 1.3) * gen);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = d.rgba(j ? P.vurgu : P.ikincil || P.vurgu, j ? 0.14 : 0.1);
        ctx.fill();
      }
    } else if (yer.ad === 'cerceve-el' && d.s.tur === 'kinetic') {
      /* metin kutusunun çevresinde el çizimi gibi titrek yuvarlak çerçeve */
      const pay = u * 3, q = d.kapak ? 1 : d.clamp(d.yt / 0.8, 0, 1);
      ctx.strokeStyle = d.rgba(P.vurgu, 0.55 * q);
      ctx.lineWidth = Math.max(1, u * 0.35);
      const cx = kutu.x + kutu.w / 2, cy = kutu.y + kutu.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale((kutu.w / 2 + pay) / 100, (kutu.h / 2 + pay) / 100);
      blob(ctx, 0, 0, 100, 8, r0() * 6.28, t * 0.5);
      ctx.restore();
      ctx.stroke();
    }
  }

  function ust(ctx, d) {
    const a = d.parlaklik(d.P.zemin) < 0.2 ? 0.05 : 0.04, s = 64;
    const desen = d.desen(ctx, 'organik-kagit-' + a, s, (x, b) => {
      const r = d.mulberry32(4242);
      x.fillStyle = 'rgba(128,110,90,' + a + ')';
      for (let i = 0; i < 90; i++) x.fillRect(Math.floor(r() * b), Math.floor(r() * b), 1 + Math.floor(r() * 2), 1);
    });
    if (desen) { ctx.fillStyle = desen; ctx.fillRect(0, 0, d.w, d.h); }
  }

  /* Elle çizilmiş vurgu eğrisi: odak satırının altında soldan sağa e oranında uzar. */
  function vurguEgri(ctx, x0, y, gw, e, d) {
    if (e <= 0) return;
    const u = d.u, son = x0 + gw * e;
    ctx.strokeStyle = d.P.vurgu;
    ctx.lineWidth = Math.max(1, u * 0.45);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    const adim = Math.max(1, Math.ceil(e * 4));
    for (let k = 1; k <= adim; k++) {
      const xa = x0 + ((son - x0) * (k - 0.5)) / adim, xb = x0 + ((son - x0) * k) / adim;
      ctx.quadraticCurveTo(xa, y + (k % 2 ? -u * 0.6 : u * 0.6), xb, y);
    }
    ctx.stroke();
  }

  function metinGiris(ctx, s, p, kutu, rnd, d) {
    const u = d.u, t = d.kapak ? 0 : d.yt;
    const gw = d.genislik(ctx, s.metin, s.agirlik, s.aile, s.iz) * s.px;
    ctx.font = d.font(s.agirlik, s.px, s.aile);
    const x0 = s.hiza === 'left' ? s.x : s.hiza === 'right' ? s.x - gw : s.x - gw / 2;
    /* giriş bitince hafif nefes dalgası */
    const nefes = p >= 1 && !d.kapak ? Math.sin(t * 1.4 + s.i * 0.9) * u * 0.3 : 0;
    const odak = !s.ilk && s.i === (s.mod === 'chapter' && s.n > 1 ? 1 : 0) && s.mod !== 'words';
    const a0 = ctx.globalAlpha, renk = ctx.fillStyle;
    if (p >= 1) {
      ctx.fillText(s.metin, s.x, s.tabanY + nefes);
    } else if (s.mod === 'words') {
      /* kelime kelime süzülerek: her kelime aşağıdan yükselir, şeffaftan belirir */
      const kel = [], re = /\S+/g;
      let m;
      while ((m = re.exec(s.metin))) kel.push(m);
      const n = kel.length, dl = n > 1 ? Math.min(0.22, 0.6 / (n - 1)) : 0;
      ctx.textAlign = 'left';
      kel.forEach((k, j) => {
        const q = d.clamp((p - j * dl) / Math.max(0.2, 1 - dl * (n - 1)), 0, 1), e = yumusat(q);
        if (q <= 0) return;
        const kx = x0 + d.genislik(ctx, s.metin.slice(0, k.index), s.agirlik, s.aile, s.iz) * s.px;
        ctx.font = d.font(s.agirlik, s.px, s.aile);
        ctx.globalAlpha = a0 * e;
        ctx.fillText(k[0], kx, s.tabanY + (1 - e) * u * 2.5);
      });
      ctx.globalAlpha = a0;
    } else {
      /* dalgalı kenarlı soldan sağa açılma + hafif yükselme */
      const e = yumusat(p), sx = x0 - u + (gw + u * 4) * e, ust = s.tabanY - s.px * 1.1, alt = s.tabanY + s.px * 0.4;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0 - u * 2, ust);
      ctx.lineTo(sx, ust);
      ctx.quadraticCurveTo(sx + u * 1.6, ust + (alt - ust) * 0.25, sx, (ust + alt) / 2);
      ctx.quadraticCurveTo(sx - u * 1.6, ust + (alt - ust) * 0.75, sx, alt);
      ctx.lineTo(x0 - u * 2, alt);
      ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = a0 * Math.min(1, e * 1.5);
      ctx.fillText(s.metin, s.x, s.tabanY + (1 - e) * u * 1.5);
      ctx.restore();
    }
    ctx.fillStyle = renk;
    if (odak) vurguEgri(ctx, x0, s.tabanY + s.px * 0.26 + nefes, gw, d.clamp((p - 0.4) / 0.6, 0, 1), d);
    return true;
  }

  return {
    ad: 'organik', surum: 1,
    yumusat,
    girisSure: 0.6,
    gecikme: 1.2,
    kose: 2.4,
    tipo: Object.freeze({ agirlik: 600, ilkAgirlik: 500, buyuk: false, hiza: 'sol', iz: 0, aile: null, olcek: 0.95 }),
    arka, ust, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kutu', isaret: 'nokta', kose: 2.4 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ust', eksen: 'cizgi', kose: 2.4 }),
    adim: 'nokta',
    gecis: 'leke',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 5, max: 9 }, tur: { kinetic: 3, diagram: 2, grid: 2, data: 1, kapanis: 1 }, acilis: ['soru', 'rakam'], kapanis: ['hap', 'cta', 'sessiz'],
      doruk: [0.4, 0.6], bpm: [88, 110], ritim: [0.58, 0.8],
      giris: { yukselme: 3, solma: 2, buyume: 2, donme: 1 }, cikis: { yukari_cik: 2, solma: 2, kuculerek: 1 },
      egri: { geri: 3, icDis: 2, elastik: 1 }, kamera: { nefes: 3, dikey_kay: 2, egim: 1 },
      gecis: { flash: 'capraz', flip: 'leke', flood: 'flood', iris: 'leke', whip: 'kaydir', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['flood', 'push', 'iris'], kamera: ['kay', 'yaklas'], efekt: ['sarkac', 'halka', 'yok'], mod: ['rise', 'words'] }),
  };
});
