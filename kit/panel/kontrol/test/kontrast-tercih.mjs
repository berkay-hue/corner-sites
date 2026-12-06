#!/usr/bin/env node
/**
 * kontrast-tercih.mjs — prefers-contrast: more bloğunun her temada gerçekten kazandığını kanıtlar (Tur 1 #19/#50).
 *
 *   node kit/panel/kontrol/test/kontrast-tercih.mjs
 *
 * Tarayıcı gerekmez: tokens.css statik ayrıştırılır, <html> öğesi için özel özellik basamaklanması
 * (medya koşulu → özgüllük → kaynak sırası) dört senaryoda hesaplanır, var() zinciri çözülür:
 *   açık (öznitelik yok, sistem açık) · elle açık · elle koyu · sistem koyu (öznitelik yok)
 * Beklenen (kontrast isteği AÇIK): --ck-mute = o temanın --ck-fg-2'si, --ck-line ve --ck-line-ctrl =
 * --ck-line-strong, --ck-focus-w = 3px. Beklenen (KAPALI): --ck-mute ≠ --ck-fg-2 (blok etkisizken fark var).
 * Ayrıca marka/ ve alias/ dosyaları bu dört token'ı yeniden tanımlamamalı: sonraki katman özgüllükten
 * bağımsız kazanır (CSS Cascade 5 §6.4), tanımlarsa kontrast isteği o markada sessizce kaybolur.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HEDEF = ['--ck-mute', '--ck-line', '--ck-line-ctrl', '--ck-focus-w'];

/* ---------- küçük CSS ayrıştırıcı: kurallar + bağlam (@media koşulları) ---------- */
function ayristir(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const kurallar = [];
  let sira = 0;
  function blok(metin, medya) {
    let i = 0;
    while (i < metin.length) {
      const ac = metin.indexOf('{', i);
      if (ac < 0) break;
      const bas = metin.slice(i, ac).trim();
      // eşleşen kapanış
      let d = 1, j = ac + 1;
      while (j < metin.length && d) { if (metin[j] === '{') d++; else if (metin[j] === '}') d--; j++; }
      const ic = metin.slice(ac + 1, j - 1);
      const basTemiz = bas.replace(/^[^{}]*;/, '').trim(); // önceki @layer a, b; bildirimini at
      if (basTemiz.startsWith('@media')) blok(ic, [...medya, basTemiz.slice(6).trim()]);
      else if (basTemiz.startsWith('@layer') || basTemiz.startsWith('@supports')) blok(ic, medya);
      else if (!basTemiz.startsWith('@')) {
        const bild = {};
        for (const m of ic.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) bild[m[1]] = m[2].trim();
        kurallar.push({ secici: basTemiz.split(',').map((s) => s.trim()), medya, bild, sira: sira++ });
      }
      i = j;
    }
  }
  blok(css, []);
  return kurallar;
}

/* ---------- seçici eşleme + özgüllük (yalnız html/:root biçimleri) ---------- */
function ozgulluk(s) {
  let a = 0, b = 0, c = 0;
  const not = [...s.matchAll(/:not\(([^)]*)\)/g)];
  for (const n of not) { const o = ozgulluk(n[1]); a += o[0]; b += o[1]; c += o[2]; }
  const govde = s.replace(/:not\([^)]*\)/g, '');
  b += (govde.match(/\[[^\]]*\]/g) || []).length + (govde.match(/:(?!not)[\w-]+/g) || []).length;
  c += (govde.match(/(^|[\s>+~])html\b/g) || []).length;
  return [a, b, c];
}
function eslesir(s, oz) {
  if (/[\s>+~]/.test(s.trim())) return false; // yalnız tek öğe seçicileri (html'i hedefleyenler)
  const govde = s.replace(/:not\([^)]*\)/g, '');
  if (!/^(html|:root)/.test(govde)) return false;
  for (const m of govde.matchAll(/\[([\w-]+)="([^"]*)"\]/g)) if (oz[m[1]] !== m[2]) return false;
  for (const n of s.matchAll(/:not\(\[([\w-]+)="([^"]*)"\]\)/g)) if (oz[n[1]] === n[2]) return false;
  return true;
}
function medyaTutar(kosullar, ortam) {
  return kosullar.every((k) => {
    const m = k.match(/\(\s*([\w-]+)\s*:\s*([\w-]+)\s*\)/);
    if (!m) return false;
    return ortam[m[1]] === m[2];
  });
}
const buyuk = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

function hesapla(kurallar, oz, ortam) {
  const kazanan = {};
  for (const k of kurallar) {
    if (!medyaTutar(k.medya, ortam)) continue;
    const es = k.secici.filter((s) => eslesir(s, oz));
    if (!es.length) continue;
    const oz2 = es.map(ozgulluk).sort(buyuk).pop();
    for (const [ad, deger] of Object.entries(k.bild)) {
      const onceki = kazanan[ad];
      if (!onceki || buyuk(oz2, onceki.oz) > 0 || (buyuk(oz2, onceki.oz) === 0 && k.sira > onceki.sira)) {
        kazanan[ad] = { deger, oz: oz2, sira: k.sira, secici: es.join(', ') };
      }
    }
  }
  const coz = (ad, derinlik = 0) => {
    const d = kazanan[ad]?.deger;
    if (d == null || derinlik > 20) return undefined;
    return d.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_, v, yedek) => coz(v, derinlik + 1) ?? yedek ?? 'GECERSIZ');
  };
  return { kazanan, coz };
}

/* ---------- senaryolar ---------- */
const kurallar = ayristir(readFileSync(join(KIT, 'tokens.css'), 'utf8'));
const SENARYO = [
  { ad: 'açık (sistem)', oz: {}, ortam: { 'prefers-color-scheme': 'light' } },
  { ad: 'elle açık, sistem koyu', oz: { 'data-theme': 'acik' }, ortam: { 'prefers-color-scheme': 'dark' } },
  { ad: 'elle koyu', oz: { 'data-theme': 'koyu' }, ortam: { 'prefers-color-scheme': 'light' } },
  { ad: 'elle dark', oz: { 'data-theme': 'dark' }, ortam: { 'prefers-color-scheme': 'light' } },
  { ad: 'sistem koyu', oz: {}, ortam: { 'prefers-color-scheme': 'dark' } },
];

let hata = 0;
const yaz = (tamam, metin) => { if (!tamam) hata++; console.log(`${tamam ? 'TAMAM' : 'HATA '} ${metin}`); };

for (const s of SENARYO) {
  const kapali = hesapla(kurallar, s.oz, s.ortam);
  const acik = hesapla(kurallar, s.oz, { ...s.ortam, 'prefers-contrast': 'more' });
  const fg2 = acik.coz('--ck-fg-2');
  const guclu = acik.coz('--ck-line-strong');
  yaz(acik.coz('--ck-mute') === fg2, `${s.ad}: kontrast isteğinde --ck-mute = --ck-fg-2 (${fg2}) [kazanan: ${acik.kazanan['--ck-mute']?.secici}]`);
  yaz(acik.coz('--ck-line') === guclu && acik.coz('--ck-line-ctrl') === guclu, `${s.ad}: --ck-line ve --ck-line-ctrl = --ck-line-strong (${guclu})`);
  yaz(acik.coz('--ck-focus-w') === '3px', `${s.ad}: --ck-focus-w = 3px`);
  yaz(kapali.coz('--ck-mute') !== kapali.coz('--ck-fg-2'), `${s.ad}: istek yokken --ck-mute (${kapali.coz('--ck-mute')}) ≠ --ck-fg-2 (blok gerçekten bir şey değiştiriyor)`);
}
// koyu temada fg-2 açık temadakinden farklı olmalı: var() html'de, koyu değerle çözülüyor
const acikFg2 = hesapla(kurallar, {}, { 'prefers-color-scheme': 'light', 'prefers-contrast': 'more' }).coz('--ck-mute');
const koyuFg2 = hesapla(kurallar, { 'data-theme': 'koyu' }, { 'prefers-color-scheme': 'light', 'prefers-contrast': 'more' }).coz('--ck-mute');
yaz(acikFg2 !== koyuFg2, `koyu temada --ck-mute koyu --ck-fg-2'ye çözülür (açık ${acikFg2} ≠ koyu ${koyuFg2})`);

// sonraki katmanlar (marka, alias) bu token'ları tanımlamamalı
for (const klasor of ['marka', 'alias']) {
  for (const f of readdirSync(join(KIT, klasor)).filter((x) => x.endsWith('.css'))) {
    const metin = readFileSync(join(KIT, klasor, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const bulunan = HEDEF.filter((t) => new RegExp(`${t}\\s*:`).test(metin));
    yaz(!bulunan.length, `${klasor}/${f}: kontrast token'larını yeniden tanımlamıyor${bulunan.length ? ' → ' + bulunan.join(', ') : ''}`);
  }
}

console.log(`kontrast-tercih: ${hata} hata`);
process.exit(hata ? 1 : 0);
