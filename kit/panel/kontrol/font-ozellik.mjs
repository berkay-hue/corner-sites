#!/usr/bin/env node
/**
 * font-ozellik.mjs — kit fontlarında OpenType özelliklerinin VAR olduğunu kanıtlar.
 * tokens.css --ck-ff ("cv11","ss01") yalnız font dosyası bu özellikleri taşıyorsa etkilidir;
 * yoksa font-feature-settings sessizce hiçbir şey yapmaz. Bu betik her woff2'yi açar
 * (WOFF2 = brotli sıkıştırılmış tablo akışı; GSUB dönüştürülmez), GSUB FeatureList'i okur.
 *
 * Kullanım: node kontrol/font-ozellik.mjs [--iste cv11,ss01,tnum]
 * Çıkış kodu: istenen özellik bir Inter latin dosyasında yoksa 1. (Tur 3: Inter Tight kaldırıldı; başlık da Inter.)
 * Kaynak: WOFF2 biçimi https://www.w3.org/TR/WOFF2/ §4–5; GSUB https://learn.microsoft.com/typography/opentype/spec/gsub
 */
import { readFileSync, readdirSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
const argIste = process.argv.indexOf('--iste');
const ISTE = (argIste > -1 ? process.argv[argIste + 1] : 'cv11,ss01,tnum').split(',');

// WOFF2 §5.1 bilinen tablo etiketleri (indeks 0–62)
const ETIKET = ('cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill')
  .match(/.{4}\s?/g).map((t) => t.slice(0, 4));

function base128(b, o) {
  let v = 0;
  for (let i = 0; i < 5; i++) {
    const x = b[o.i++];
    v = (v * 128) + (x & 0x7f);
    if (!(x & 0x80)) return v;
  }
  throw new Error('UIntBase128 bozuk');
}

function ozellikler(dosya) {
  const b = readFileSync(dosya);
  if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('woff2 değil');
  const tabloSay = b.readUInt16BE(12);
  const sikiBoy = b.readUInt32BE(20);
  const o = { i: 48 };
  const tablolar = [];
  for (let t = 0; t < tabloSay; t++) {
    const bayrak = b[o.i++];
    const idx = bayrak & 0x3f;
    let etiket;
    if (idx === 63) { etiket = b.toString('latin1', o.i, o.i + 4); o.i += 4; } else etiket = ETIKET[idx];
    const surum = bayrak >> 6;
    const asil = base128(b, o);
    const donusmus = (etiket === 'glyf' || etiket === 'loca') ? surum === 0 : surum !== 0;
    const boy = donusmus ? base128(b, o) : asil;
    tablolar.push({ etiket, boy });
  }
  const akis = brotliDecompressSync(b.subarray(o.i, o.i + sikiBoy));
  let ofs = 0;
  for (const t of tablolar) { t.ofs = ofs; ofs += t.boy; }
  const gsub = tablolar.find((t) => t.etiket === 'GSUB');
  if (!gsub) return new Set();
  const g = akis.subarray(gsub.ofs, gsub.ofs + gsub.boy);
  const fl = g.readUInt16BE(6);
  const say = g.readUInt16BE(fl);
  const set = new Set();
  for (let i = 0; i < say; i++) set.add(g.toString('latin1', fl + 2 + i * 6, fl + 6 + i * 6));
  return set;
}

let eksik = 0;
for (const ad of readdirSync(KOK).filter((f) => f.endsWith('.woff2')).sort()) {
  const s = ozellikler(join(KOK, ad));
  const yok = ISTE.filter((f) => !s.has(f));
  // Rakam ve temel Latin harfleri latin alt kümesinde; latin-ext'te rakam glifi yok → ss01/tnum orada
  // anlamsız (alt küme yalnız kendi gliflerinin özelliklerini taşır). Bu yüzden zorunluluk Inter latin'de.
  const inter = ad.startsWith('inter-') && !ad.startsWith('inter-tight') && !ad.includes('latin-ext');
  if (inter && yok.length) eksik++;
  console.log(`${yok.length ? (inter ? 'EKSİK' : 'bilgi') : 'tamam'}  ${ad}  [${[...s].sort().join(' ')}]${yok.length ? '  yok: ' + yok.join(',') : ''}`);
}
console.log(`\nfont-ozellik: istenen ${ISTE.join(',')}; Inter latin (gövde) dosyalarında eksik: ${eksik}`);
process.exit(eksik ? 1 : 0);
