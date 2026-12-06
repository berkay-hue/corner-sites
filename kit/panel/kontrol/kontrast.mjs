#!/usr/bin/env node
// Corner Panel Kiti — kontrast denetimi.
// tokens.css (+ marka/*.css) içinden iki temanın token değerlerini çözer, tanımlı çiftlerin WCAG 2.2 oranını ölçer.
// Kullanım:  node kontrol/kontrast.mjs                 → nötr + tüm marka dosyaları
//            node kontrol/kontrast.mjs marka/marka-sales.css   → yalnız o marka
//            --ayrinti  tüm çiftleri tablo olarak yazar (yalnız ihlaller değil)
// Çıkış kodu: AA ihlali varsa 1.
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dosyaOku, birlestir, coz, renk, oran, apca } from './tokenlar.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const ayrinti = args.includes('--ayrinti');
const dosyaArg = args.filter((a) => !a.startsWith('--'));

// Tur 2: --ck-hover-raised (menü/modal öğesi üzerine gelme) ve --ck-seg-thumb (segment seçili zemini) da metin zeminidir.
const YUZEY = ['--ck-bg', '--ck-surface', '--ck-surface-2', '--ck-surface-3', '--ck-raised', '--ck-hover', '--ck-sel', '--ck-hover-raised', '--ck-seg-thumb', '--ck-ust-bg'];
const KART = ['--ck-surface', '--ck-surface-2', '--ck-raised'];
// [ön, [arkalar], eşik, tür]
const CIFTLER = [
  ['--ck-fg', YUZEY, 4.5, 'metin'],
  ['--ck-fg-2', YUZEY, 4.5, 'metin'],
  ['--ck-mute', YUZEY, 4.5, 'metin'],
  ['--ck-brand-text', [...YUZEY, '--ck-brand-soft'], 4.5, 'metin'],
  ['--ck-link', [...KART, '--ck-bg', '--ck-hover'], 4.5, 'metin'],
  ['--ck-brand-ink', ['--ck-brand', '--ck-brand-hover'], 4.5, 'dolgu metni'],
  ['--ck-btn-fg', ['--ck-btn-bg', '--ck-btn-bg-hover'], 4.5, 'düğme metni'],
  ['--ck-brand-on-soft', ['--ck-brand-soft'], 4.5, 'metin'],
  ['--ck-fg', ['--ck-brand-soft'], 4.5, 'metin'],
  // Durum metni seçili/hover/çizgili satırda da okunur (Tur 1 bulgu 27).
  ['--ck-ok', [...YUZEY], 4.5, 'durum metni'],
  ['--ck-warn', [...YUZEY], 4.5, 'durum metni'],
  ['--ck-bad', [...YUZEY], 4.5, 'durum metni'],
  ['--ck-info', [...YUZEY], 4.5, 'durum metni'],
  ['--ck-link', ['--ck-sel', '--ck-brand-soft'], 4.5, 'bağlantı (seçili satır / yumuşak zemin)'],
  ['--ck-mute', ['--ck-brand-soft', '--ck-ok-soft', '--ck-warn-soft', '--ck-bad-soft', '--ck-info-soft'], 4.5, 'ikincil metin yumuşak zeminde'],
  ['--ck-brand-on-soft', ['--ck-brand-soft-hover'], 4.5, 'metin (yumuşak hover)'],
  ['--ck-ok', ['--ck-ok-soft', '--ck-ok-soft-hover'], 4.5, 'durum metni yumuşak zeminde'],
  ['--ck-warn', ['--ck-warn-soft', '--ck-warn-soft-hover'], 4.5, 'durum metni yumuşak zeminde'],
  ['--ck-bad', ['--ck-bad-soft', '--ck-bad-soft-hover'], 4.5, 'durum metni yumuşak zeminde'],
  ['--ck-info', ['--ck-info-soft', '--ck-info-soft-hover'], 4.5, 'durum metni yumuşak zeminde'],
  ['--ck-ok-on-soft', ['--ck-ok-soft-hover'], 4.5, 'rozet metni (hover)'],
  ['--ck-warn-on-soft', ['--ck-warn-soft-hover'], 4.5, 'rozet metni (hover)'],
  ['--ck-bad-on-soft', ['--ck-bad-soft-hover'], 4.5, 'rozet metni (hover)'],
  ['--ck-info-on-soft', ['--ck-info-soft-hover'], 4.5, 'rozet metni (hover)'],
  ['--ck-ok-on-soft', ['--ck-ok-soft'], 4.5, 'rozet metni'],
  ['--ck-warn-on-soft', ['--ck-warn-soft'], 4.5, 'rozet metni'],
  ['--ck-bad-on-soft', ['--ck-bad-soft'], 4.5, 'rozet metni'],
  ['--ck-info-on-soft', ['--ck-info-soft'], 4.5, 'rozet metni'],
  ['--ck-fg', ['--ck-ok-soft', '--ck-warn-soft', '--ck-bad-soft', '--ck-info-soft'], 4.5, 'uyarı kutusu gövdesi'],
  ['--ck-danger-fg', ['--ck-danger-bg', '--ck-danger-bg-hover'], 4.5, 'dolgu metni'],
  ['--ck-toast-fg', ['--ck-toast-bg'], 4.5, 'toast metni'],
  ['--ck-toast-ok', ['--ck-toast-bg'], 3, 'toast başarı ikonu (1.4.11)'],
  ['--ck-toast-bad', ['--ck-toast-bg'], 3, 'toast hata ikonu (1.4.11)'],
  ['--ck-toast-bg', ['--ck-toast-bad', '--ck-toast-ok'], 4.5, 'toast rozet glifi (! / ✓ rozet dolgusu üstünde, Tur 3 #17)'],
  ['--ck-line-strong', ['--ck-surface', '--ck-surface-2', '--ck-surface-3', '--ck-raised', '--ck-bg'], 3, 'kontrol kenarı'],
  ['--ck-focus', YUZEY, 3, 'odak halkası'],
  ['--ck-brand-mark', ['--ck-surface', '--ck-surface-2', '--ck-surface-3', '--ck-sel', '--ck-bg'], 3, 'seçili işaret'],
  ['--ck-brand-mark', ['--ck-seg-thumb'], 3, 'segment seçili alt çizgisi (renk dışı ipucu, Tur 2 #12)'],
  ['--ck-brand-mark', ['--ck-surface-2'], 3, 'marka rozeti noktası (Tur 2 #19)'],
  // Düğme sınırı çifti 1.1.0'da kaldırıldı: WCAG 1.4.11 metin içeren düğmede sınır istemez
  // (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, "Active User Interface
  // Components" — tanımlayıcı metin yeterli). Sınır artık dolguyla aynı renk (--ck-btn-edge = --ck-btn-bg).
  ['--ck-toast-fg', ['--ck-toast-bg'], 3, 'toast odak (halka = toast-fg)'],
];
// Bilgi çiftleri: raporlanır, kapıyı düşürmez. Halka outline-offset 2px ile dolgudan ayrık çizilir;
// bitişik renk zemindir (yukarıdaki --ck-focus/YUZEY çifti). Dolgulu öğede inset/0-offset halka
// lint 'ic-halka' kuralıyla yasak (Tur 1 bulgu 27).
const BILGI = [
  ['--ck-focus', ['--ck-brand', '--ck-btn-bg', '--ck-danger-bg'], 3, 'odak / dolgu (bilgi)'],
];

const tokens = dosyaOku(join(KOK, 'tokens.css'));
let markalar;
if (dosyaArg.length) markalar = dosyaArg.map((d) => (existsSync(d) ? d : join(KOK, d)));
else {
  const md = join(KOK, 'marka');
  markalar = [null, ...(existsSync(md) ? readdirSync(md).filter((f) => f.endsWith('.css')).sort().map((f) => join(md, f)) : [])];
}

let ihlal = 0, toplam = 0;
const bilgi = [];
const satirlar = [];
for (const m of markalar) {
  const ad = m ? basename(m, '.css') : 'nötr (yalnız tokens.css)';
  const dosyalar = m ? [tokens, dosyaOku(m)] : [tokens];
  const { acik, koyu } = birlestir(dosyalar);
  for (const [tema, h] of [['açık', acik], ['koyu', koyu]]) {
    for (const [on, arkalar, esik, tur] of CIFTLER) {
      for (const arka of arkalar) {
        const a = renk(coz(h, h[arka])), o = renk(coz(h, h[on]));
        toplam++;
        if (!a || !o) { ihlal++; satirlar.push({ ad, tema, on, arka, esik, tur, r: NaN, lc: NaN, hata: 'çözülemedi' }); continue; }
        const r = oran(o, a), lc = apca(o, a);
        const gec = r + 1e-9 >= esik;
        if (!gec) ihlal++;
        if (!gec || ayrinti) satirlar.push({ ad, tema, on, arka, esik, tur, r, lc, onHex: coz(h, h[on]), arkaHex: coz(h, h[arka]), gec });
      }
    }
    for (const [on, arkalar, esik, tur] of BILGI) {
      for (const arka of arkalar) {
        const a = renk(coz(h, h[arka])), o = renk(coz(h, h[on]));
        if (!a || !o) continue;
        const r = oran(o, a);
        bilgi.push({ ad, tema, on, arka, esik, r, gec: r + 1e-9 >= esik });
      }
    }
  }
}

console.log(`# Kontrast denetimi — ${markalar.length} marka × 2 tema, ${toplam} çift`);
if (satirlar.length) {
  console.log('| Marka | Tema | Ön | Arka | Değerler | Oran | Eşik | APCA Lc | Durum |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const s of satirlar) {
    console.log(`| ${s.ad} | ${s.tema} | ${s.on} | ${s.arka} | ${s.onHex ?? ''} / ${s.arkaHex ?? ''} | ${isNaN(s.r) ? '—' : s.r.toFixed(2) + ':1'} | ${s.esik}:1 (${s.tur}) | ${isNaN(s.lc) ? '—' : s.lc.toFixed(0)} | ${s.hata ?? (s.gec === false || !ayrinti ? 'İHLAL' : 'geçti')} |`);
  }
}
const bilgiDusuk = bilgi.filter((b) => !b.gec);
if (bilgiDusuk.length) {
  console.log(`\n## Bilgi (kapıyı düşürmez): odak rengi dolguyla < 3:1 — ${bilgiDusuk.length}/${bilgi.length}`);
  console.log('Bu dolgularda halka outline-offset ≥ 2px ile çizilmeli (lint: ic-halka).');
  for (const b of bilgiDusuk) console.log(`- ${b.ad} ${b.tema}: ${b.on} / ${b.arka} = ${b.r.toFixed(2)}:1`);
}
console.log(`\nSonuç: ${ihlal} AA ihlali / ${toplam} çift.`);
process.exit(ihlal ? 1 : 0);
