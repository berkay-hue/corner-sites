#!/usr/bin/env node
/**
 * lint-test.mjs — lint.mjs için gerileme kapısı.
 *
 *   node kit/panel/kontrol/lint-test.mjs
 *
 * kontrol/test/ altındaki her örnek dosya lint.mjs --json ile taranır; kural başına bulgu sayısı
 * aşağıdaki BEKLENEN haritasıyla birebir karşılaştırılır. ihlal.* dosyaları bilinen atlatma
 * yollarını (tırnaksız style=, el.style[...], srcset, @import "https://…", lint-izin ile §0 kuralını
 * susturma denemesi…) içerir; temiz.* dosyaları 0 bulgu vermelidir (yanlış pozitif kapısı).
 * Bir kural zayıflar ya da aşırı yakalarsa sayı kayar → çıkış kodu 1.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));
const LINT = join(BURASI, 'lint.mjs');

/** dosya → { kurallar: {kural: adet} (hata), uyari?: {kural: adet}, izin: {kural: adet} } */
const BEKLENEN = {
  'ihlal.js': {
    // yerel-diyalog 4: biri lint-izin taşır ama §0 kuralı susturulamaz → yine hata
    kurallar: { 'yerel-diyalog': 4, 'stil-yazimi': 5, 'html-enjeksiyon': 2, 'dis-istek': 4, eval: 2, 'ham-hata': 2, 'tr-locale': 6, 'ham-govde': 2 },
    izin: {},
  },
  'ihlal-modul.mjs': { kurallar: { 'dis-istek': 1 }, izin: {} },
  'ihlal.html': {
    kurallar: {
      'html-lang': 1, viewport: 1, 'satir-ici-stil': 1, 'satir-ici-betik': 1, 'satir-ici-olay': 1,
      'dis-kaynak': 2, 'title-ipucu': 1, 'img-alt': 1, 'button-type': 1, 'a-href': 1, 'girdi-etiket': 1, 'h1-tek': 1,
    },
    izin: {},
  },
  'ihlal.css': {
    // dis-kaynak 3: url(https…) + @import url(https…) satırında hem @import hem url() yakalanır
    kurallar: { important: 1, 'dis-kaynak': 3, 'z-sabit': 1, 'renk-sabit': 2, 'tip-sabit': 2, 'ic-halka': 1 },
    izin: { 'renk-sabit': 1 },
  },
  // Tur 3 (lint 1.3): ham-hata çıkış izleme, çalışma anı <style>/<script>/on*, CDN alanı, dış adres, ASCII Türkçe
  'ihlal-tur3.js': {
    kurallar: { 'ham-hata': 3, 'style-etiketi': 1, 'dinamik-betik': 1, 'satir-ici-olay': 1, 'dis-istek': 3, 'tr-ascii': 2 },
    uyari: { 'dis-adres': 2 },
    izin: {},
  },
  // z-index calc()/takma ad, data: URI %23 renk, 2 tanımlı koyu blok (tema-bos)
  'ihlal-tur3.css': { kurallar: { 'z-sabit': 2, 'renk-sabit': 1, 'tema-bos': 1 }, izin: {} },
  // eksik tema seçici (2/3), fill="#…", <font color>, ASCII başlık
  'ihlal-tur3.html': { kurallar: { 'tema-secici': 1, 'renk-sabit': 2, 'tr-ascii': 1 }, izin: {} },
  'temiz.js': { kurallar: {}, izin: { 'tr-locale': 1 } },
  'temiz.css': { kurallar: {}, izin: {} },
};

const say = (dizi) => dizi.reduce((h, b) => ((h[b.kural] = (h[b.kural] || 0) + 1), h), {});
const esit = (a, b) => {
  const k = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...k].every((x) => (a[x] || 0) === (b[x] || 0));
};
const fark = (bek, gel) => {
  const k = [...new Set([...Object.keys(bek), ...Object.keys(gel)])].sort();
  return k.filter((x) => (bek[x] || 0) !== (gel[x] || 0)).map((x) => `${x}: beklenen ${bek[x] || 0}, gelen ${gel[x] || 0}`);
};

let basarisiz = 0;
for (const [ad, bek] of Object.entries(BEKLENEN)) {
  const yol = join(BURASI, 'test', ad);
  const r = spawnSync(process.execPath, [LINT, '--json', yol], { encoding: 'utf8' });
  let d;
  try {
    d = JSON.parse(r.stdout);
  } catch {
    console.log(`HATA  ${ad}: lint çıktısı okunamadı (çıkış ${r.status})`);
    basarisiz++;
    continue;
  }
  const hataBulgu = d.bulgular.filter((b) => b.duzey === 'hata');
  const uyariBulgu = d.bulgular.filter((b) => b.duzey !== 'hata');
  const gel = say(hataBulgu);
  const gelIzin = say(d.izinler);
  const sorun = [...fark(bek.kurallar, gel), ...fark(bek.uyari || {}, say(uyariBulgu)).map((s) => 'uyarı ' + s), ...fark(bek.izin, gelIzin).map((s) => 'izin ' + s)];
  // lint çıkış kodu: hata varsa 1, yoksa 0
  const beklenenCikis = Object.values(bek.kurallar).reduce((a, b) => a + b, 0) > 0 ? 1 : 0;
  if (r.status !== beklenenCikis) sorun.push(`çıkış kodu ${r.status}, beklenen ${beklenenCikis}`);
  if (sorun.length || !esit(bek.kurallar, gel)) {
    basarisiz++;
    console.log(`HATA  ${ad}\n      ${sorun.join('\n      ')}`);
  } else {
    console.log(`TAMAM ${ad}  (${hataBulgu.length} hata, ${uyariBulgu.length} uyarı, ${d.izinler.length} izin)`);
  }
}
console.log(`lint-test: ${Object.keys(BEKLENEN).length} örnek, ${basarisiz} başarısız`);
process.exit(basarisiz ? 1 : 0);
