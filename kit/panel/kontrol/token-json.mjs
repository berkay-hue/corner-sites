#!/usr/bin/env node
// Corner Panel Kiti — token dışa aktarımı (CSS → JSON). Mobil (Flutter/RN) ve e-posta için tek kaynak.
// Kullanım:  node kontrol/token-json.mjs                          → nötr tema, stdout
//            node kontrol/token-json.mjs marka/marka-sales.css    → kit + Sales markası
//            --cikti <dosya>   JSON'u dosyaya yazar (ör. ../kit-tokens.sales.json)
// Çıktı: { surum, marka, acik:{ad:değer}, koyu:{ad:değer}, olcu:{ad:değer} }
//   acik/koyu: yalnız renk token'ları, var() çözülmüş, #rrggbb ya da rgba() biçiminde.
//   olcu: boyut, tip, köşe, hareket token'ları (temadan bağımsız; px/rem/ms olduğu gibi).
import { writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dosyaOku, birlestir, coz, renk, hex } from './tokenlar.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const ci = args.indexOf('--cikti');
const cikti = ci >= 0 ? args[ci + 1] : null;
const markaYol = args.find((a, i) => !a.startsWith("--") && (ci < 0 || i !== ci + 1)) || null;

const tokensCss = dosyaOku(join(KOK, 'tokens.css'));
const dosyalar = [tokensCss];
if (markaYol) dosyalar.push(dosyaOku(markaYol.startsWith('/') ? markaYol : join(process.cwd(), markaYol)));
const { acik, koyu } = birlestir(dosyalar);
const surum = (tokensCss.match(/sürüm\s+(\d+\.\d+\.\d+)/) || [])[1] || '0.0.0';

const renkBicim = (v) => {
  const k = renk(v);
  if (!k) return null;
  return k.a >= 1 ? hex(k) : `rgba(${k.r}, ${k.g}, ${k.b}, ${Math.round(k.a * 1000) / 1000})`;
};

function ayir(harita) {
  const renkler = {}, olcu = {};
  for (const ad of Object.keys(harita).sort()) {
    if (!ad.startsWith('--ck-')) continue;
    const deger = coz(harita, harita[ad]).trim();
    const r = renkBicim(deger);
    const kisa = ad.slice(5);
    if (r) renkler[kisa] = r;
    else olcu[kisa] = deger;
  }
  return { renkler, olcu };
}

const a = ayir(acik), k = ayir(koyu);
const json = {
  surum,
  marka: markaYol ? basename(markaYol, '.css').replace(/^marka-/, '') : 'notr',
  acik: a.renkler,
  koyu: k.renkler,
  olcu: a.olcu,
};
const metin = JSON.stringify(json, null, 2) + '\n';
if (cikti) {
  writeFileSync(cikti, metin);
  console.log(`token-json: ${Object.keys(json.acik).length} renk + ${Object.keys(json.olcu).length} ölçü → ${cikti}`);
} else {
  process.stdout.write(metin);
}
