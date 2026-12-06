// Corner Panel Kiti — token ayrıştırıcı (bağımlılıksız). kontrast.mjs, lint.mjs ve token-json.mjs ortak kullanır.
// Yalnız kitin kendi yazım biçimini çözer: :root (açık), html[data-theme=koyu] (elle koyu),
// @media (prefers-color-scheme: dark) html:not([data-theme=acik]) (sistem koyu).
import { readFileSync } from 'node:fs';

export const yorumsuz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// CSS'i iç içe bloklara ayırır: [{secici, govde, ust:[...üst at-kurallar]}]
export function bloklar(css) {
  const t = yorumsuz(css);
  const sonuc = [];
  const yigin = [];
  let bas = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '{') {
      const secici = t.slice(bas, i).trim().split(';').pop().trim();
      yigin.push({ secici, ic: i + 1 });
      bas = i + 1;
    } else if (c === '}') {
      const b = yigin.pop();
      if (!b) continue;
      const govde = t.slice(b.ic, i);
      if (!govde.includes('{')) sonuc.push({ secici: b.secici, govde, ust: yigin.map((y) => y.secici) });
      bas = i + 1;
    } else if (c === ';' && yigin.length === 0) {
      bas = i + 1;
    }
  }
  return sonuc;
}

export function bildirimler(govde) {
  const m = {};
  for (const parca of govde.split(';')) {
    const k = parca.indexOf(':');
    if (k < 0) continue;
    const ad = parca.slice(0, k).trim();
    const deger = parca.slice(k + 1).trim();
    if (ad) m[ad] = deger;
  }
  return m;
}

const sistemKoyu = (b) => b.ust.some((u) => /prefers-color-scheme:\s*dark/.test(u));
const ozelMedya = (b) => b.ust.some((u) => /@media/.test(u) && !/prefers-color-scheme/.test(u));

// Bir dosyayı { acik, koyu, koyuMedya } token haritalarına böler.
export function temaAyir(css) {
  const acik = {}, koyu = {}, koyuMedya = {};
  for (const b of bloklar(css)) {
    if (ozelMedya(b)) continue; // pointer/contrast/motion blokları renk tabanını değiştirmez
    const d = bildirimler(b.govde);
    const s = b.secici.replace(/\s+/g, ' ');
    if (sistemKoyu(b) && /:not\(\[data-theme="?acik"?\]\)/.test(s)) Object.assign(koyuMedya, d);
    else if (/\[data-theme="?koyu"?\]/.test(s)) Object.assign(koyu, d);
    else if (/^:root$/.test(s)) Object.assign(acik, d);
  }
  return { acik, koyu, koyuMedya };
}

export const dosyaOku = (yol) => readFileSync(yol, 'utf8');

// Katman sırasıyla birleştir: kit → marka. Koyu = açık taban + koyu ezme (kit'te olduğu gibi).
export function birlestir(dosyalar) {
  // Katman kuralı: sonraki katmanın :root'u önceki katmanın koyu bloğunu da ezer.
  // Etkin koyu = kit.acik + kit.koyu + marka.acik + marka.koyu (sırayla).
  const acik = {}, koyu = {};
  for (const css of dosyalar) {
    const t = temaAyir(css);
    Object.assign(acik, t.acik);
    Object.assign(koyu, t.acik, t.koyu);
  }
  return { acik, koyu };
}

export function coz(harita, deger, derinlik = 0) {
  if (derinlik > 20 || deger == null) return deger;
  return deger.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_, ad, yedek) => {
    const v = harita[ad];
    return v != null ? coz(harita, v, derinlik + 1) : (yedek ?? '');
  });
}

// ---- Renk ----
export function renk(s) {
  if (!s) return null;
  s = s.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
  }
  if (s === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (s === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  return null;
}
export const ustuneKoy = (on, arka) => on.a >= 1 ? on : {
  r: on.r * on.a + arka.r * (1 - on.a), g: on.g * on.a + arka.g * (1 - on.a), b: on.b * on.a + arka.b * (1 - on.a), a: 1,
};
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const parlaklik = (k) => 0.2126 * lin(k.r) + 0.7152 * lin(k.g) + 0.0722 * lin(k.b);
export function oran(on, arka) {
  const o = ustuneKoy(on, arka);
  const [a, b] = [parlaklik(o), parlaklik(arka)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
// APCA 0.0.98G-4g (bilgi amaçlı; geçme ölçütü WCAG 2.2)
export function apca(on, arka) {
  const Y = (k) => 0.2126729 * (k.r / 255) ** 2.4 + 0.7151522 * (k.g / 255) ** 2.4 + 0.072175 * (k.b / 255) ** 2.4;
  let t = Y(ustuneKoy(on, arka)), b = Y(arka);
  const bt = 0.022, bc = 1.414;
  t = t > bt ? t : t + (bt - t) ** bc; b = b > bt ? b : b + (bt - b) ** bc;
  if (Math.abs(b - t) < 0.0005) return 0;
  if (b > t) { const s = (b ** 0.56 - t ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (b ** 0.65 - t ** 0.62) * 1.14; return s > -0.1 ? 0 : (s + 0.027) * 100;
}
export const hex = (k) => '#' + [k.r, k.g, k.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
