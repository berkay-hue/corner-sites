/* aivideo-paket/pop.js — pop hareket paketi (PAKETLER.md §pop): back/elastik aşırı salınım, harf harf (words'te kelime kelime) sekme,
   kenarlarda tohumlu renkli şekiller (daire, yuvarlak kare, zikzak; ±6° sallanır; vurgu + tümleyeni), hafif konfeti (efekt
   parcacik değilse). yumusat monoton (kıstırılmış back); salınım metinGiris'te. Yerleşimler: sekme-orta, etiket (−4°), yigin
   (hap satırlar), balon. */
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
  const geri = p => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
  const elastik = p => (p >= 1 ? 1 : p <= 0 ? 0 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : Math.min(1, geri(p)));
  const VARYANT = [
    Object.freeze({ ad: 'sekme-orta', hiza: 'orta', olcek: 1, kutu: Object.freeze({ x: 0.04, y: 0.3, w: 0.92, h: 0.4 }) }),
    Object.freeze({ ad: 'etiket', hiza: 'orta', olcek: 0.9, kutu: Object.freeze({ x: 0.08, y: 0.34, w: 0.84, h: 0.34 }) }),
    Object.freeze({ ad: 'yigin', hiza: 'sol', olcek: 0.85, kutu: Object.freeze({ x: 0.02, y: 0.3, w: 0.9, h: 0.44 }) }),
    Object.freeze({ ad: 'balon', hiza: 'orta', olcek: 0.88, kutu: Object.freeze({ x: 0.08, y: 0.3, w: 0.84, h: 0.34 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];
  /* şekil çapaları (G kesri): üst köşeler kulp/rozete bırakılır */
  const CAPA = [[0.05, 0.17], [0.95, 0.15], [0.04, 0.86], [0.95, 0.9], [0.5, 0.97], [0.03, 0.55], [0.97, 0.5], [0.8, 0.98], [0.2, 0.97]];
  const ACI = 6 * Math.PI / 180;
  /* ters(hex) → 180° tümleyen ton */
  const tersHex = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), t = Math.max(...c) + Math.min(...c); return '#' + c.map(x => (t - x).toString(16).padStart(2, '0')).join(''); };
  const ters = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), t = Math.max(...c) + Math.min(...c); return 'rgb(' + c.map(x => t - x) + ')'; };

  function sekil(ctx, d, tur, r) {
    const u = d.u;
    if (tur === 0) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); return; }
    if (tur === 1) { d.yuvarlak(ctx, -r, -r, r * 2, r * 2, r * 0.45); ctx.fill(); return; }
    ctx.lineWidth = Math.max(1, u * 0.9);
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) { const x = -r + k * r / 2, y = k % 2 ? -r * 0.35 : r * 0.35; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  }

  function arka(ctx, d) {
    const { u, G, P, kutu } = d, yer = d.yer || {}, t = d.kapak ? 0 : d.yt;
    const r = d.mulberry32((d.tohum ^ 0x5eed) + d.i * 977);
    const renk = [P.vurgu, ters(P.vurgu), d.rgba(P.metin, 0.18), P.vurgu];
    const giris = d.kapak ? 1 : d.clamp(t / 0.45, 0, 1);
    /* konuşma balonu (kinetik): kuyruk sol altta, geri salınımla açılır */
    if (yer.ad === 'balon' && d.s.tur === 'kinetic') {
      const b = giris >= 1 ? 1 : Math.max(0, geri(giris));
      const cx = kutu.x + kutu.w / 2, cy = kutu.y + kutu.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(b, b);
      ctx.fillStyle = d.rgba(P.metin, 0.08);
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = Math.max(1, u * 0.5);
      d.yuvarlak(ctx, -kutu.w / 2 - u * 2, -kutu.h / 2, kutu.w + u * 4, kutu.h, u * 6);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-kutu.w * 0.3, kutu.h / 2 - ctx.lineWidth);
      ctx.lineTo(-kutu.w * 0.36, kutu.h / 2 + u * 5);
      ctx.lineTo(-kutu.w * 0.18, kutu.h / 2 - ctx.lineWidth);
      ctx.fillStyle = P.vurgu;
      ctx.fill();
      ctx.restore();
    }
    /* 3–5 şekil: metin kutusunun dışında kalan çapalardan tohumla seçilir */
    const say = 3 + Math.floor(r() * 3), bos = CAPA.slice();
    for (let k = 0; k < say && bos.length; k++) {
      const [fx, fy] = bos.splice(Math.floor(r() * bos.length), 1)[0];
      const R = u * (2.2 + r() * 2.6), x = G.x + fx * G.w, y = G.y + fy * G.h;
      const tur = Math.floor(r() * 3), faz = r() * 6.283, gec = 0.12 * k;
      const m = u * 3;
      if (x + R > kutu.x - m && x - R < kutu.x + kutu.w + m && y + R > kutu.y - m && y - R < kutu.y + kutu.h + m) continue;
      const q = d.kapak ? 1 : d.clamp((t - gec) / 0.45, 0, 1);
      if (q <= 0) continue;
      const b = q >= 1 ? 1 : Math.max(0, geri(q));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ACI * Math.sin(faz + t * 2.4));
      ctx.scale(b, b);
      ctx.fillStyle = ctx.strokeStyle = renk[k % renk.length];
      sekil(ctx, d, tur, R);
      ctx.restore();
    }
    /* konfeti: 16 dikdörtgen düşer + döner; efekt parcacik ise motorunki yeter */
    if (d.s.efekt === 'parcacik') return;
    const c = d.mulberry32(d.tohum + 303 + d.i);
    const pw = u * 0.9, ph = u * 0.45;
    for (let k = 0; k < 16; k++) {
      const x = c() * d.w, hiz = 0.03 + c() * 0.05, faz = c() * 6.283;
      const y = (((c() + t * hiz) % 1) + 1) % 1 * d.h;
      ctx.fillStyle = renk[k % 3];
      ctx.globalAlpha = 0.55;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(faz + t * 1.7);
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* Birimler (harf/kelime) soldan sağa sırayla seker: u*4 aşağıdan, 0.6→1 ölçek, back salınım.
     p ≥ 1 → satır tek fillText (birebir konum). Önek genişliği ölçülerek yerleşir (harf aralığı dahil). */
  function sekme(ctx, s, p, d, x0) {
    const kelime = s.mod === 'words';
    const birim = [];
    if (kelime) { const re = /\S+/g; let m; while ((m = re.exec(s.metin))) birim.push([m.index, m[0]]); }
    else { let i = 0; for (const ch of s.metin) { if (ch.trim()) birim.push([i, ch]); i += ch.length; } }
    const k = birim.length;
    if (!k) return;
    const dl = k > 1 ? Math.min(kelime ? 0.18 : 0.06, 0.6 / (k - 1)) : 0, uz = 1 - (k - 1) * dl;
    const xs = birim.map(b => x0 + d.genislik(ctx, s.metin.slice(0, b[0]), s.agirlik, s.aile, s.iz) * s.px);
    const bw = birim.map(b => d.genislik(ctx, b[1], s.agirlik, s.aile, s.iz) * s.px);
    ctx.font = d.font(s.agirlik, s.px, s.aile);
    ctx.textAlign = 'left';
    const a0 = ctx.globalAlpha;
    for (let j = 0; j < k; j++) {
      const q = d.clamp((p - j * dl) / uz, 0, 1);
      if (q <= 0) break;
      const b = geri(q), cx = xs[j] + bw[j] / 2;
      ctx.save();
      ctx.globalAlpha = a0 * Math.min(1, q * 4);
      ctx.translate(cx, s.tabanY + (1 - b) * d.u * 4);
      ctx.scale(0.6 + 0.4 * b, 0.6 + 0.4 * b);
      ctx.fillText(birim[j][1], xs[j] - cx, 0);
      ctx.restore();
    }
  }

  function metinGiris(ctx, s, p, kutu, rnd, d) {
    const P = d.P, u = d.u, yer = d.yer || {};
    const odak = !s.ilk && s.i === (s.mod === 'chapter' && s.n > 1 ? 1 : 0);
    const kutulu = d.s.tur === 'kinetic' && ((yer.ad === 'etiket' && odak) || (yer.ad === 'yigin' && !s.ilk));
    const gw = Math.min(s.maxW, d.genislik(ctx, s.metin, s.agirlik, s.aile, s.iz) * s.px);
    ctx.font = d.font(s.agirlik, s.px, s.aile);
    let x = s.x;
    const x0 = () => (s.hiza === 'left' ? x : s.hiza === 'right' ? x - gw : x - gw / 2);
    if (kutulu) {
      /* etiket/hap kutusu: geri salınımla açılır; yazı kutunun üstünde vurguUstu */
      const pad = u * 1.6, kh = s.px * 1.18, b = p >= 1 ? 1 : Math.max(0, geri(d.clamp(p * 1.3, 0, 1)));
      if (b <= 0) return true;
      if (s.hiza === 'left') x += pad;
      else if (s.hiza === 'right') x -= pad;
      const bx = x0() - pad, by = s.tabanY - s.px * 0.96, cx = bx + gw / 2 + pad, cy = by + kh / 2;
      const ikinci = yer.ad === 'yigin' && s.i % 2 === 1;
      ctx.translate(cx, cy);
      if (yer.ad === 'etiket') ctx.rotate(-4 * Math.PI / 180);
      ctx.scale(b, b);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = ikinci ? P.metin : P.vurgu;
      d.yuvarlak(ctx, bx, by, gw + pad * 2, kh, yer.ad === 'yigin' ? kh / 2 : u * 0.8);
      ctx.fill();
      ctx.fillStyle = ikinci ? P.zemin : P.vurguUstu;
      if (p < 1) sekme(ctx, s, p, d, x0());
      else { ctx.textAlign = s.hiza; ctx.fillText(s.metin, x, s.tabanY); }
      return true;
    }
    if (p >= 1) { ctx.fillText(s.metin, s.x, s.tabanY); return true; }
    if (s.mod === 'slam' && !s.ilk) {
      /* slam: elastik iniş, satır ortası çevresinde 1.5→1 */
      const el = elastik(p), k = 1 + 0.5 * (1 - el), cx = x0() + gw / 2;
      ctx.globalAlpha *= Math.min(1, p * 4);
      ctx.translate(cx, s.tabanY - s.px * 0.35);
      ctx.scale(k, k);
      ctx.translate(-cx, -(s.tabanY - s.px * 0.35));
      ctx.fillText(s.metin, s.x, s.tabanY);
      return true;
    }
    sekme(ctx, s, p, d, x0());
    return true;
  }

  return {
    ad: 'pop', surum: 1,
    yumusat,
    girisSure: 0.5,
    kose: 1.6,
    tipo: Object.freeze({ agirlik: 800, ilkAgirlik: 700, buyuk: 'slam', hiza: 'orta', iz: 0.01, aile: null, olcek: 1 }),
    arka, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kutu', isaret: 'nokta', kose: 1.6, golge: 1 }),
    grafik: Object.freeze({ dolgu: 'duz', etiket: 'ic', eksen: 'cizgi', kose: 1.6 }),
    adim: 'nokta',
    gecis: 'zipla',
    /* renkli sahne ritmi: tek numaralı sahneler vurgu zeminde, tümleyen ton vurgu (paletOnar karşıtlığı garanti eder) */
    palet(P, d) {
      if (d.i % 2 !== 1 || d.s.tur === 'kapanis') return null;
      return d.paletOnar({ zemin: P.vurgu, vurgu: tersHex(P.vurgu) });
    },
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 7, max: 11 }, tur: { kinetic: 4, grid: 2, data: 1, diagram: 1, kapanis: 1 }, acilis: ['sert', 'soru'], kapanis: ['cta'],
      doruk: [0.35, 0.55], bpm: [120, 136], ritim: [0.48, 0.66],
      giris: { buyume: 3, donme: 2, dusme: 2, sagdan: 1 }, cikis: { buyuyerek: 2, kuculerek: 2, saga_kay: 1, dagilma: 1 },
      egri: { elastik: 3, sekme: 3, geri: 2 }, kamera: { egim: 2, yaklas: 2, sars: 1 },
      gecis: { flash: 'flash', flip: 'flip', flood: 'flood', iris: 'zipla', whip: 'whip', push: 'zoom' },
    }),
    tercih: Object.freeze({ gecis: ['flip', 'whip', 'push', 'flash'], kamera: ['yaklas', 'sars'], efekt: ['parcacik', 'halka', 'sarkac'], mod: ['words', 'slam'] }),
  };
});
