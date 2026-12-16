/* aivideo-palet.js — SmcAvPalet: AI Video adlı paletleri + "marka" paleti; WCAG karşıtlığı ve paleti onarma (saf fonksiyonlar).
   Rol adları: zemin (arka plan), metin (gövde yazısı), vurgu (marka/öne çıkan), ikincil (yüzey/şekil).
   Türetilenler: vurguMetin (zemin üstünde vurgu rengiyle yazılacak yazı; vurgu 4.5:1 tutmazsa metin), vurguUstu (vurgu dolgusu
   üstündeki yazı), soluk (ikincil yazı; zemin üstünde ≥4.5:1). Fikir kaynağı AI-Video-Factory fixPalette/figureOn (MIT, bkz.
   assets/aivideo/LISANSLAR.txt); kod yeniden yazıldı. Klasik <script defer>; tek genel ad window.SmcAvPalet; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvPalet) kok.SmcAvPalet = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const HEX_RE = /^#[0-9a-f]{6}$/;
  const SIYAH = '#000000', BEYAZ = '#ffffff', ESIK = 4.5;

  const PALETLER = Object.freeze({
    'smc-amber': Object.freeze({ zemin: '#15120e', metin: '#fbf6ee', vurgu: '#ffb71b', ikincil: '#3a3127' }),
    gece: Object.freeze({ zemin: '#0b1020', metin: '#eef2ff', vurgu: '#8aa6ff', ikincil: '#26304d' }),
    kagit: Object.freeze({ zemin: '#f6f1e7', metin: '#1d1b17', vurgu: '#b4360b', ikincil: '#e2d8c5' }),
    okyanus: Object.freeze({ zemin: '#062a33', metin: '#e8fbff', vurgu: '#2ee6c9', ikincil: '#0f4b59' }),
    orman: Object.freeze({ zemin: '#0f1f17', metin: '#f0f7ee', vurgu: '#9be15d', ikincil: '#23402f' }),
    mono: Object.freeze({ zemin: '#0d0d0d', metin: '#f5f5f5', vurgu: '#d9d9d9', ikincil: '#2e2e2e' }),
  });

  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = a => '#' + a.map(x => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('');
  const kanal = c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };

  /* parlaklik('#rrggbb') → WCAG göreli parlaklık 0..1 */
  function parlaklik(h) { const [r, g, b] = hexRgb(h); return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b); }
  /* karsitlik(a, b) → 1..21 */
  function karsitlik(a, b) { const x = parlaklik(a), y = parlaklik(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* karistir(a, b, t) → a'dan b'ye t oranında */
  function karistir(a, b, t) { const p = hexRgb(a), q = hexRgb(b); return rgbHex(p.map((x, i) => x + (q[i] - x) * t)); }
  /* enIyi(zemin, adaylar) → zemin üstünde en yüksek karşıtlıklı aday */
  const enIyi = (zemin, adaylar) => adaylar.reduce((a, c) => (karsitlik(c, zemin) > karsitlik(a, zemin) ? c : a));
  /* siyahBeyaz(zemin) → siyah ya da beyazdan hangisi daha okunaklıysa (her zeminde ≥4.58:1) */
  const siyahBeyaz = zemin => (karsitlik(SIYAH, zemin) >= karsitlik(BEYAZ, zemin) ? SIYAH : BEYAZ);
  const hex = v => { const s = typeof v === 'string' ? v.trim().toLocaleLowerCase('en-US') : ''; return HEX_RE.test(s) ? s : null; };

  /* paletOnar(p) → { zemin, metin, vurgu, ikincil, vurguMetin, vurguUstu, soluk } — metin/zemin ≥4.5:1 garanti. */
  function paletOnar(p) {
    const ham = p && typeof p === 'object' ? p : {};
    const v = PALETLER['smc-amber'];
    const zemin = hex(ham.zemin) || v.zemin;
    let metin = hex(ham.metin) || siyahBeyaz(zemin);
    if (karsitlik(metin, zemin) < ESIK) metin = siyahBeyaz(zemin);
    const vurgu = hex(ham.vurgu) || metin;
    const ikincil = hex(ham.ikincil) || karistir(zemin, vurgu, 0.22);
    const vurguMetin = karsitlik(vurgu, zemin) >= ESIK ? vurgu : metin;
    let vurguUstu = enIyi(vurgu, [zemin, metin]);
    if (karsitlik(vurguUstu, vurgu) < ESIK) vurguUstu = siyahBeyaz(vurgu);
    let soluk = karistir(metin, zemin, 0.32);
    if (karsitlik(soluk, zemin) < ESIK) soluk = metin;
    return { zemin, metin, vurgu, ikincil, vurguMetin, vurguUstu, soluk };
  }

  /* markaPaleti(renkler: 2–5 '#rrggbb') → onarılmış palet. İlk renk vurgu; çok koyu/açık renk varsa zemin, yoksa vurgudan koyu zemin. */
  function markaPaleti(renkler) {
    const r = [];
    for (const x of Array.isArray(renkler) ? renkler : []) { const h = hex(x); if (h && !r.includes(h)) r.push(h); if (r.length >= 5) break; }
    if (r.length < 2) return paletOnar(PALETLER['smc-amber']);
    const vurgu = r[0], diger = r.slice(1);
    const uc = diger.filter(h => { const L = parlaklik(h); return L < 0.06 || L > 0.8; });
    const zemin = uc.length ? uc.reduce((a, c) => (karsitlik(c, vurgu) > karsitlik(a, vurgu) ? c : a)) : karistir(vurgu, SIYAH, 0.86);
    const kalan = r.filter(h => h !== zemin);
    const okur = kalan.filter(h => karsitlik(h, zemin) >= ESIK);
    const metin = okur.length ? enIyi(zemin, okur) : siyahBeyaz(zemin);
    const ikincil = kalan.find(h => h !== vurgu && h !== metin) || karistir(zemin, vurgu, 0.22);
    return paletOnar({ zemin, metin, vurgu, ikincil });
  }

  /* paletCoz(film) → film.palet adına (marka ise film.renkler) göre onarılmış palet. */
  function paletCoz(film) {
    const ad = film && typeof film.palet === 'string' ? film.palet : 'smc-amber';
    if (ad === 'marka') return markaPaleti(film.renkler);
    return paletOnar(PALETLER[ad] || PALETLER['smc-amber']);
  }

  /* HSL yardımcıları (0..360, 0..1, 0..1) — paletVaryant için. */
  function hsl(h) {
    const [r, g, b] = hexRgb(h).map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, L];
    const S = L > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const H = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [H * 60, S, L];
  }
  function hslHex(H, S, L) {
    const k = n => (n + H / 30) % 12, a = S * Math.min(L, 1 - L);
    const f = n => L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return rgbHex([f(0), f(8), f(4)].map(x => x * 255));
  }
  const kis = x => Math.min(1, Math.max(0, x));
  const sayi = x => (typeof x === 'number' && isFinite(x) ? Math.max(-100, Math.min(100, x)) : 0);

  /* F11b A6 — paletVaryant(p, v) → görsel dil kartının palet_varyant'ı uygulanmış, onarılmış palet. Yalnız var olan roller
     değişir (yeni renk yok): bg_L zemin açıklığını % (açık zeminde beyaza uzaklık ölçeklenir; eksi hep koyulaştırır), bg_hue zemin tonunu derece, vurgu_S vurgu doygunluğunu %, kontrast metni
     zeminden % uzaklaştırır (eksi: yaklaştırır). Sonuç paletOnar'dan geçer (metin/zemin ≥4.5:1). v yoksa/boşsa p onarılmış döner. */
  function paletVaryant(p, v) {
    const ham = paletOnar(p), d = v && typeof v === 'object' ? v : {};
    let { zemin, metin, vurgu } = ham;
    const bgL = sayi(d.bg_L), bgH = sayi(d.bg_hue), vS = sayi(d.vurgu_S), kt = sayi(d.kontrast);
    if (bgL || bgH) { const [H, S, L] = hsl(zemin); zemin = hslHex((H + bgH + 360) % 360, S, kis(L <= 0.5 ? L * (1 + bgL / 100) : 1 - (1 - L) * (1 - bgL / 100))); }
    if (vS) { const [H, S, L] = hsl(vurgu); vurgu = hslHex(H, kis(S * (1 + vS / 100)), L); }
    if (kt || bgL || bgH) { const z = hsl(zemin)[2], [H, S, L] = hsl(metin); metin = hslHex(H, S, kis(L + (L - z) * kt / 100)); }
    return paletOnar({ zemin, metin, vurgu, ikincil: ham.ikincil });
  }

  return { PALETLER, ESIK, parlaklik, karsitlik, karistir, paletOnar, fixPalette: paletOnar, markaPaleti, paletCoz, paletVaryant };
});
