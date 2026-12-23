// 23.12 Stüdyo L11 [ortak] — studyo.css görsel dil (liux YOL §1 L11).
// A1-4: ≥5 seçenekli çip (Sektör) seçili durumu nötr (amber yalnız sayfanın birincili); A1-6: konu alanı her genişlikte 16/24;
// N4 + C1-5 kalanı: forced-colors'ta seçili segment/çip Highlight (önceki kural sonraki zemin kuralına yeniliyordu);
// B9-3 + A6-1 (tipografi): duvar dökümü etiketleri cümle düzeni, orantılı yazı. Kabuk JS ve token değerleri değişmez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const kokU = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const KOK = fileURLToPath(kokU);
const oku = (p) => readFileSync(new URL(p, kokU), 'utf8');
const CSS = oku('assets/studyo.css');
const COK = ':is(.cip-sira,.ses-cipler):has(.cip:nth-of-type(5))';

/* @media (forced-colors:active){…} bloklarını (iç içe süslü parantezle) sırayla döndürür */
function forcedBloklar(src) {
  const out = []; let i = 0; const bas = '@media (forced-colors:active){';
  while ((i = src.indexOf(bas, i)) >= 0) {
    let d = 0, j = i + bas.length - 1;
    for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
    out.push({ i, j, metin: src.slice(i, j + 1) }); i = j + 1;
  }
  return out;
}
/* forced bloklarının dışındaki metin (forced kuralları sayılmadan kaskad sırası için) */
function forcedDisi(src) {
  let s = src; for (const b of forcedBloklar(src).reverse()) s = s.slice(0, b.i) + ' '.repeat(b.j - b.i + 1) + s.slice(b.j + 1);
  return s;
}

test('A1-4: ≥5 seçenekli çipte seçili durum nötr — mürekkep kenar + iç çizgi, amber yok', () => {
  const kural = CSS.match(new RegExp(COK.replace(/[.*+?^${}()|[\]\\:]/g, '\\$&') + ' \\.cip input:checked\\+label\\{([^}]*)\\}'));
  assert.ok(kural, 'seçili hap kuralı');
  const g = kural[1];
  assert.equal(g, 'background:var(--ck-surface-3);border-color:var(--sel-mark);color:var(--ink);box-shadow:inset 0 0 0 1px var(--sel-mark)');
  assert.ok(!/accent/.test(g), 'seçili hapta amber yok');
  // ağırlık temel .cip seçili kuralından (600) gelir; kenar 1 px + iç çizgi = 2 px görünüm, kutu ölçüsü değişmez (yer kaymaz)
  assert.match(CSS, /\n\.cip input:checked\+label\{[^}]*font-weight:var\(--w-600\)/);
  assert.ok(!/border-width:2px/.test(g));
  // odakta seçili hap: iç çizgi korunur, kit halkası eklenir
  assert.ok(CSS.includes(`${COK} .cip input:checked:focus-visible+label{box-shadow:inset 0 0 0 1px var(--sel-mark),var(--odak-halka)}`));
  assert.ok(CSS.includes(`${COK} .cip input:focus-visible+label{box-shadow:var(--odak-halka)}`));
  // kaskadda kazanan temel seçili kural (dosyadaki son .cip input:checked+label{…}; :295'teki eski amber kuralını ezer) amber taşımaz
  const disi = forcedDisi(CSS);
  const sonTemel = disi.slice(disi.lastIndexOf('\n.cip input:checked+label{'));
  assert.match(sonTemel, /^\n\.cip input:checked\+label\{background:var\(--segment-secili\);border-color:transparent;color:var\(--ink\);font-weight:var\(--w-600\)/);
  assert.ok(disi.lastIndexOf('\n.cip input:checked+label{') > disi.indexOf('\n.cip input:checked+label{background:var(--accent)'), 'eski amber temel kural sonra gelen nötr kuralla ezilir');
});

test('A1-6: konu alanı (textarea.st-konu) her genişlikte 16 px / 24 satır; ≤860 kuralında 16 px istisnası kalmadı (TK1: marka sesi seçicisi de .st-girdi, her genişlikte 16 px)', () => {
  assert.match(CSS, /\ntextarea\.st-konu\{min-height:var\(--s-px120\);padding:var\(--s2b\);font-size:var\(--fs-16\);line-height:var\(--ck-lh-16\)\}/);
  assert.ok(!/textarea\.st-konu[^{]*\{[^}]*font-size:var\(--fs-14\)/.test(CSS), '14 px kalmadı');
  assert.ok(!/\.ses-sec\{/.test(CSS), 'TK1: eski .ses-sec seçici kuralı kalktı; marka sesi seçicisi .st-girdi (16 px) kullanır');
  assert.ok(!/@media \(max-width:860px\),\(pointer:coarse\)\{[^@]*textarea\.st-konu/.test(CSS), 'dar ekran istisnası kalktı');
  // sayfa kuralları konu yazı boyutunu ezmez (yalnız yükseklik/yeniden boyutlandırma)
  for (const f of ['assets/studyo-blog.css', 'assets/studyo-gorsel.css', 'assets/studyo-video.css', 'assets/studyo-linkedin.css']) {
    const c = oku(f);
    assert.ok(!/(st-konu|#konu)[^{]*\{[^}]*font(-size)?:/.test(c), f + ' konu yazı boyutunu ezmez');
  }
});

test('N4 + C1-5: forced-colors — seçili çip/segment Highlight, kural dosyadaki son seçili zemin kuralından sonra', () => {
  const bloklar = forcedBloklar(CSS);
  const son = bloklar.find((b) => b.metin.includes('L11 N4/C1-5'));
  assert.ok(son, 'L11 forced bloğu');
  const fc = son.metin;
  assert.ok(fc.includes(`  .cip input:checked+label,${COK} .cip input:checked+label{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight;box-shadow:none}`));
  assert.ok(fc.includes('  .cip input:checked+label small,.st-bolum .cip input:checked+label small{color:HighlightText}'));
  assert.ok(fc.includes('  .cip label,:is(.cip-sira,.ses-cipler,.st-bolum) .cip label{border-color:CanvasText}'), 'seçilmemiş seçenek Canvas üstünde CanvasText kenarlı');
  assert.ok(fc.includes('  .cip input:focus-visible+label{outline:var(--odak-kalin) solid CanvasText;outline-offset:calc(-1 * var(--odak-kalin))}'), 'gölge silinince odak çizgisi, içe çizilir (rayda komşuya taşmaz)');
  assert.ok(!/ButtonText/.test(fc), 'ButtonText yok (Canvas zeminde eşleşmeyebilir)');
  // kaskad sırası: forced dışındaki son ".cip input:checked+label{" (zemin --segment-secili) bu bloktan önce
  const disi = forcedDisi(CSS);
  const sonZemin = Math.max(disi.lastIndexOf('\n.cip input:checked+label{'), disi.lastIndexOf(`\n${COK} .cip input:checked+label{`), disi.lastIndexOf('\n.st-bolum .cip input:checked+label small{'));
  assert.ok(sonZemin > 0 && sonZemin < son.i, 'forced kuralı zemin kurallarından sonra (aynı özgüllükte kazanır)');
  // eski (yenilen) yer: ilk forced bloğunda .cip seçili kuralı yok, yan menü/sekme kuralı aynen
  const ilk = bloklar[0].metin;
  assert.ok(!ilk.includes('.cip input:checked+label'), 'ilk blokta tekrar yok');
  assert.ok(ilk.includes('  .st-link[aria-current="page"],.st-sekmeler [role="tab"][aria-selected="true"]{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight}'));
  // .st-gorsel kilitli seçenek (GrayText) daha özgül kalır
  assert.ok(CSS.includes('@media (forced-colors:active){.st-gorsel .cip input[aria-disabled="true"]+label{color:GrayText;border-color:GrayText}}'));
});

test('B9-3 + A6-1: duvar dökümü etiketleri cümle düzeni, orantılı yazı, --ink2 (büyük harf ve mono yok)', () => {
  const dt = CSS.match(/\n\.st-dokum dt\{([^}]*)\}/);
  assert.ok(dt);
  assert.equal(dt[1], 'font:var(--t-13-o);color:var(--ink2)');
  assert.ok(!/\.st-dokum dt\{[^}]*(uppercase|--f-ust|--ls-ust|--sayi)/.test(CSS));
  assert.match(CSS, /\n\.st-dokum dd\{margin-top:var\(--s1\);font:var\(--t-14-k\);color:var\(--ink\)\}/, 'değer satırı aynen');
  // metinler kabukta cümle düzeninde ("Yenilenme", "Deneme bitişi"); L12'de giriş/plan bağlantı hücreleri ("Yeni misin?", "Planlar") düğmeye taşındı
  const K = oku('assets/studyo-kabuk.js');
  for (const t of ["T('Yenilenme','Renews')", "T('Deneme bitişi','Trial ends')", "T('Senden istenen','Asked of you')"]) assert.ok(K.includes(t), t);
});

test('L11 kuralları: satır içi stil yok, ham renk yok, z-index var() yedeği yok, token değeri eklenmedi', () => {
  const yeni = CSS.split('\n').filter((l) => /L11|sel-mark\)|CanvasText\}|odak-kalin\)\)\}|--ck-lh-16\)\}/.test(l));
  assert.ok(yeni.length >= 6, 'L11 satırları bulundu');
  for (const l of yeni) {
    assert.ok(!/#[0-9a-f]{3,8}\b/i.test(l.replace(/\/\*.*?\*\//g, '')), 'ham hex yok: ' + l);
    assert.ok(!/z-index:var\([^)]*,/.test(l), 'z-index var() yedeği yok');
  }
  assert.ok(!/^\s*--[a-z0-9-]+:/m.test(CSS.slice(CSS.indexOf('L11 A1-4'), CSS.indexOf('L11 A1-4') + 600)), 'yeni token tanımı yok');
});

function htmlDosyalari(d) {
  const out = [];
  for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) out.push(...htmlDosyalari(p)); else if (f.endsWith('.html')) out.push(p); }
  return out;
}
test('?v: studyo.css taşıyan TÜM sayfalar (TR + EN) tek ve güncel sürümle (f29, C2 modal kökü), eski sürüm kalmadı', () => {
  const sayfalar = htmlDosyalari(KOK).filter((p) => readFileSync(p, 'utf8').includes('/assets/studyo.css'));
  assert.ok(sayfalar.length >= 50, sayfalar.length + ' sayfa');
  for (const p of sayfalar) {
    const hepsi = readFileSync(p, 'utf8').match(/\/assets\/studyo\.css\?v=[a-z0-9]+/g) || [];
    assert.deepEqual(hepsi, ['/assets/studyo.css?v=f33'], p);
  }
  for (const s of ['index.html', 'en/index.html', 'blog.html', 'en/blog.html', 'gorsel.html', 'en/visual.html', 'video.html', 'en/video.html',
    'instagram-aciklama-uretici.html', 'en/instagram-caption-generator.html', 'reels-kanca-uretici.html', 'en/reels-hook-generator.html', 'seo-analizi.html', 'en/seo-analysis.html']) {
    assert.ok(oku(s).includes('/assets/studyo.css?v=f33'), s);
  }
});
