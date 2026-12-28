/* fyux7 — Fiyatlar: düzen ve erişilebilirlik (yalnız HTML öznitelikleri + fiyat-plan.css). Fiyat, plan, hak, KDV, not ve tablo
   metni bayt bayt aynı kalır; bu dosya hem yeni kuralları hem de içeriğin değişmediğini sabitler.
   1 HI-5 dönem seçici HTML'de görünür doğar, JS yoksa CSS gizler · 2 HI-6 Viral notu açıkken ≥769 iki sütun, Viral altta tam genişlik (≤768 DOM sırası)
   3 OZ-4 ≤560 caption blok + boş çerçeve yok · 4 HI-15 forced-colors Pro sütunu ve rozetler · 5 UX-8 PRO başlığı nötr
   6 OZ-5 kayıt/deneme bağlantıları yalnız misafire. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), 'utf8');
const SAYFA = { tr: oku('fiyatlar.html'), en: oku('en/pricing.html') };
const FC = oku('assets/fiyat-plan.css');
const KAYIT = { tr: '/hesap/kayit', en: '/en/hesap/register' };

const bolge = (html, bas, son) => { const i = html.indexOf(bas); const j = html.indexOf(son, i); assert.ok(i >= 0 && j >= 0, bas); return html.slice(i, j + son.length); };
const ana = (html) => bolge(html, '<main', '</main>');
/* @media bloğunun gövdesi (iç içe süslü parantez sayılarak) */
function medya(css, kosul) {
  const i = css.indexOf('@media ' + kosul + '{'); assert.ok(i >= 0, '@media ' + kosul);
  let d = 0, j = css.indexOf('{', i);
  for (let k = j; k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}' && --d === 0) return css.slice(j + 1, k); }
  throw new Error('kapanmayan @media ' + kosul);
}
/* ≥769 blokları (üçlü şerit + Viral düzeni ayrı bloklarda) birlikte */
const genisBloklar = () => FC.split('@media (min-width:769px){').slice(1).map((b) => b.slice(0, b.indexOf('\n}'))).join('\n');
const medyaDisi = (css) => css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');

/* İçerik özeti: KDV satırı, kartlar, notlar ve tablo — etiketler atılmış metin + href/aria-label/data-etiket değerleri.
   fyux7 öncesi (origin/main 6ee53a56) değerleri; yalnız sınıf/öznitelik eklendiği için aynı kalmalı. Bu değerler fiyat,
   plan, hak ya da tablo metni bilerek değiştiğinde (Berkay kararı) güncellenir. */
const OZET = {
  tr: 'f7bca226713418b0b8edbb805541a3a53e23912c0805bf3f241c4dd25d43cb94',
  en: 'a630d24d4938bb97daf1e523db05c796142e1ee3431a0717e37b12a766416590',
};
function icerikOzeti(html) {
  const p = [bolge(html, '<p class="pl-kdv">', '</p>'), bolge(html, '<ul class="pl-kartlar">', '\n  </ul>'), bolge(html, '<div class="pl-notlar">', '\n  </div>'), bolge(html, '<table', '</table>')].join('\n');
  const metin = p.replace(/<[^>]*>/g, '\u0000').split('\u0000').map((s) => s.trim()).filter(Boolean).join('\n');
  const at = [...p.matchAll(/\b(href|aria-label|data-etiket)="([^"]*)"/g)].map((x) => x[1] + '=' + x[2]).join('\n');
  return createHash('sha256').update(metin + '\n--\n' + at).digest('hex');
}

for (const dil of ['tr', 'en']) {
  const H = SAYFA[dil];

  test(`fyux7 ${dil}: fiyat, plan, hak, KDV, not ve tablo metni bayt bayt aynı (yalnız öznitelik eklendi)`, () => {
    assert.equal(icerikOzeti(H), OZET[dil]);
  });

  test(`fyux7 ${dil} (HI-5): dönem seçici HTML'de gizli doğmaz; JS yoksa CSS gizler, theme.js head'de eşzamanlı html.js yazar`, () => {
    const g = H.match(/<div class="pl-donem"[^>]*>/);
    assert.ok(g, 'seçici var');
    assert.ok(/\bdata-pl-donem\b/.test(g[0]));
    assert.ok(!/\shidden\b/.test(g[0]), 'seçicide hidden yok (sonradan açılınca kartlar kayıyordu)');
    assert.match(medyaDisi(FC), /html:not\(\.js\) \.pl-donem\{display:none\}/);
    // theme.js <head>'de, defer/async olmadan (ilk boyamadan önce html.js)
    const bas = H.slice(0, H.indexOf('</head>'));
    const t = bas.match(/<script src="\/assets\/theme\.js\?v=[^"]+"([^>]*)><\/script>/);
    assert.ok(t, 'theme.js head içinde');
    assert.ok(!/\b(defer|async)\b/.test(t[1]), 'theme.js eşzamanlı');
    assert.match(oku('assets/theme.js'), /classList\.add\('js'\)/);
  });

  test(`fyux7 ${dil} (OZ-5): kayıt/deneme bağlantıları data-m="misafir"; üyede FC gizler`, () => {
    const m = ana(H);
    const misafir = [...m.matchAll(/<a\b[^>]*\bdata-m="misafir"[^>]*>/g)].map((x) => x[0]);
    assert.equal(misafir.length, 3, 'iki kart "dene" bağlantısı + not içi kayıt bağlantısı');
    assert.ok(misafir.every((a) => a.includes(`href="${KAYIT[dil]}`)), 'yalnız kayıt bağlantıları');
    assert.equal(misafir.filter((a) => /\bpl-dene\b/.test(a)).length, 2);
    // main içindeki her kayıt bağlantısı işaretli (üyeye kayıt çağrısı kalmaz)
    const kayitAll = [...m.matchAll(new RegExp(`<a\\b[^>]*href="${KAYIT[dil].replace(/\//g, '\\/')}[^"]*"[^>]*>`, 'g'))].map((x) => x[0]);
    assert.equal(kayitAll.length, 3);
    assert.ok(kayitAll.every((a) => a.includes('data-m="misafir"')));
    // ust-hesap.js data-hesap yazar; .st-ust main'den önce kardeş
    assert.match(H, /<header class="st-ust" data-hesap="misafir">[\s\S]*<\/header>\s*<main id="icerik" class="ana pl-sayfa"/);
    assert.match(medyaDisi(FC), /\.st-ust\[data-hesap="uye"\]~\.pl-sayfa \[data-m="misafir"\]\{display:none\}/);
    // Satın al ve Enterprise eylemi misafire bağlı değil
    assert.ok(!/<a class="btn[^"]*"[^>]*data-m=/.test(m));
  });

  test(`fyux7 ${dil} (HI-6): not sırası deneme, ses, Viral, blog — ızgara alanları bu sıraya bağlı`, () => {
    const n = bolge(H, '<div class="pl-notlar">', '\n  </div>');
    const p = [...n.matchAll(/\n    <p class="pl-not"([^>]*)>/g)].map((x) => x[1]);
    assert.equal(p.length, 4);
    assert.ok(/data-viral-paket/.test(p[2]) && /\bhidden\b/.test(p[2]), '3. not Viral ve HTML\'de gizli');
    assert.ok(p.filter((x, i) => i !== 2).every((x) => !/data-viral-paket/.test(x)));
    const not = n.split('\n    <p class="pl-not"').slice(1);
    assert.match(not[0], new RegExp(`href="${KAYIT[dil]}"`), '1. not deneme');
    assert.match(not[3], /blog-(otomatik|autopilot)/, '4. not otomatik blog');
  });
}

test('fyux7 (HI-6): Viral notu açıkken ızgara — ≤768 DOM sırası (sekme = ekran); ≥769 iki sütun, Viral tam genişlik, ayraçlar tutarlı', () => {
  const V = '.pl-sayfa .pl-notlar:has(>[data-viral-paket]:not([hidden]))';
  // tek sütunda alan adı yok: deneme, ses, Viral, blog DOM sırasıyla akar (inceleme 1, WCAG 2.4.3/1.3.2)
  assert.ok(!medyaDisi(FC).includes(V), 'Viral ızgarası medya dışında yok');
  // adlı alan yalnız Viral durumunda (şablonsuz ızgarada adlı alan örtük satır açar)
  const yorumsuz = FC.replace(/\/\*[\s\S]*?\*\//g, '');
  const ga = [...yorumsuz.matchAll(/([^{}]+)\{[^{}]*grid-area:/g)];
  assert.equal(ga.length, 4);
  for (const m of ga) assert.ok(m[1].trim().startsWith(V), 'grid-area yalnız :has kapsamında: ' + m[1].trim());
  const genis = genisBloklar();
  assert.ok(genis.includes(`${V}{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"deneme blog" "ses blog" "viral viral"}`));
  assert.ok(genis.includes(`${V}>.pl-not:nth-child(1){grid-area:deneme}`));
  assert.ok(genis.includes(`${V}>.pl-not:nth-child(2){grid-area:ses}`));
  // Viral tam genişlik ama satır --olcu (70ch) ölçüsünde kırılır (inceleme 6); ayraç çerçevesi tam genişlik kalır
  assert.ok(genis.includes(`${V}>[data-viral-paket]{grid-area:viral;padding-inline-end:max(var(--s4),calc(100% - var(--olcu)))}`));
  assert.ok(genis.includes(`${V}>.pl-not:last-child{grid-area:blog}`));
  assert.ok(genis.includes(`${V}>.pl-not{border:0}`));
  assert.ok(genis.includes(`${V}>.pl-not:nth-child(2),${V}>[data-viral-paket]{border-top:1px solid var(--line)}`));
  assert.ok(genis.includes(`${V}>.pl-not:last-child{border-left:1px solid var(--line)}`));
});

test('fyux7 (OZ-5): yan yana kartlarda deneme satırının yeri ayrılır — üyede bağlantı gizlenince liste kaymaz', () => {
  const genis = genisBloklar();
  assert.ok(genis.includes('.pl-sayfa .pl-eylem{grid-template-rows:auto minmax(var(--s6),auto)}'));
  // .pl-dene ≥769'da --s6 yüksekliğinde (ayrılan satırla aynı)
  assert.match(medyaDisi(FC), /\.pl-sayfa \.pl-kart \.pl-dene\{[^}]*min-height:var\(--s6\)/);
});

test('fyux7 (OZ-4, UX-7): ≤560 kart kipinde caption blok ve tam genişlik; çevrede boş çerçeve yok', () => {
  const k = medya(FC, '(max-width:560px)');
  assert.match(k, /\.pl-sayfa \.pl-tablo\.ck-tablo--kart caption\{display:block;inline-size:100%;[^}]*\}/);
  assert.match(k, /\.pl-sayfa \.pl-kaydir:has\(>\.ck-tablo--kart\)\{[^}]*border:0;[^}]*background:none\}/);
  // caption metni ve yeri (K10) aynı: tablonun ilk çocuğu
  for (const dil of ['tr', 'en']) assert.match(SAYFA[dil], /<table class="pl-tablo ck-tablo--kart">\s*<caption>[^<]+<\/caption>/);
});

test('fyux7 (HI-15): forced-colors — Pro sütunu Highlight çerçeveli, rozetler (Yakında, Pro’da var, Önerilen, %14 indirim) CanvasText kenarlı', () => {
  const f = medya(FC, '(forced-colors:active)');
  assert.ok(f.includes('.pl-sayfa .pl-tablo .pl-sutun-one{outline:1px solid Highlight;outline-offset:-1px}'));
  assert.ok(f.includes('.pl-sayfa .pl-et,.pl-sayfa .pl-isaret,.pl-sayfa .pl-indirim{border:1px solid CanvasText}'));
  // önceki iki kural korunur
  assert.ok(f.includes('.pl-sayfa .pl-donem-d[aria-pressed="true"]{outline:2px solid Highlight;outline-offset:-2px}'));
  assert.ok(f.includes('.pl-sayfa .pl-kart-one{border-color:Highlight;box-shadow:none}'));
});

test('fyux7 (UX-8): tablo PRO başlığı nötr metin, işaret yalnız 2 px çizgi', () => {
  const r = medyaDisi(FC).match(/\.pl-sayfa \.pl-tablo thead \.pl-sutun-one\{([^}]*)\}/);
  assert.ok(r);
  assert.match(r[1], /color:var\(--ink\)/);
  assert.match(r[1], /box-shadow:inset 0 2px 0 var\(--accent-isaret\)/);
  assert.ok(!/accent-strong/.test(r[1]));
});

test('fyux7: fiyat-plan.css ?v TR, EN ve pin (studyo-deneme-kilit) aynı', () => {
  const v = (h) => h.match(/fiyat-plan\.css\?v=([\w.]+)/)[1];
  const pin = readFileSync(new URL('./studyo-deneme-kilit.test.mjs', import.meta.url), 'utf8').match(/"fiyat-plan\.css": "([\w.]+)"/)[1];
  /* fyux8'den beri sürüm sabit yazılmaz (f16 → f17); üçünün eşliği yeter, eski sürümün kalmaması fiyat-fyux8.test.mjs'te */
  assert.equal(v(SAYFA.en), v(SAYFA.tr));
  assert.equal(pin, v(SAYFA.tr));
});
