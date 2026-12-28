/* fyux8 — Fiyatlar: davranış. Fiyat, plan, hak, KDV, not, tablo ve yasal metin bayt bayt aynı kalır; yeni görünür dize yalnız
   özet satırı ("Tüm özellikleri karşılaştır" / "Compare all features") ve gizli dönem duyurusu ("Yıllık/Aylık fiyatlar gösteriliyor." /
   "Showing yearly/monthly prices.").
   1 OZ-3/UX-5 tablo <details open> içinde, ≤560'ta fiyat-plan.js açılışta kapatır · 2 HI-9 Satın al yarışı (fiyat-plan-odeme.test.mjs)
   3 HI-11 tablo yalnız kayarken sekme durağı + bölge adı · 4 HI-12 dönem duyurusu · ek: fyux7 inceleme 3 seçici hazır işareti. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, KOK), 'utf8');
const SAYFA = { tr: oku('fiyatlar.html'), en: oku('en/pricing.html') };
const FJ = oku('assets/fiyat-plan.js');
const FC = oku('assets/fiyat-plan.css');
const PIN = readFileSync(new URL('./studyo-deneme-kilit.test.mjs', import.meta.url), 'utf8');
const medyaDisi = (css) => css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
function medya(css, kosul) {
  const i = css.indexOf('@media ' + kosul + '{'); assert.ok(i >= 0, '@media ' + kosul);
  let d = 0, j = css.indexOf('{', i);
  for (let k = j; k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}' && --d === 0) return css.slice(j + 1, k); }
  throw new Error('kapanmayan @media ' + kosul);
}

const OZET = { tr: 'Tüm özellikleri karşılaştır', en: 'Compare all features' };
const DUYURU = { tr: { ay: 'Aylık fiyatlar gösteriliyor.', yil: 'Yıllık fiyatlar gösteriliyor.' }, en: { ay: 'Showing monthly prices.', yil: 'Showing yearly prices.' } };
const BOLGE_AD = { tr: 'Plan karşılaştırma tablosu, yatay kaydırılabilir', en: 'Plan comparison table, scrolls horizontally' };

/* <main> metni (özet satırı hariç) + href/aria-label/data-etiket/data-ad değerleri. Değerler origin/main 38646873 (fyux8 öncesi)
   sayfalarından; o zaman bölge adı aria-label'daydı, şimdi data-ad'de (aynı dize, aynı sıra). Fiyat, plan, hak, KDV, not, tablo
   ya da yasal metin bilerek değişirse (Berkay kararı) güncellenir. */
const ANA_OZET = {
  tr: '5b36a8677b23b464863821311a3ae1c2673705493e04045c3575c8b06217ba0c',
  en: '7547de62823712e01dd99177af71fdba00e8bbd6e6a9be771427ae3ad323927a',
};
function anaOzeti(html) {
  const m = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<summary>[^<]*<\/summary>/g, '');
  const t = m.replace(/<[^>]*>/g, '\u0000').split('\u0000').map((s) => s.trim()).filter(Boolean).join('\n');
  const at = [...m.matchAll(/\b(href|aria-label|data-etiket|data-ad)="([^"]*)"/g)].map((x) => x[2]).join('\n');
  return createHash('sha256').update(t + '\n--\n' + at).digest('hex');
}

for (const dil of ['tr', 'en']) {
  const H = SAYFA[dil];

  test(`fyux8 ${dil}: <main> metni ve bağlantıları bayt bayt aynı (yeni görünür dize yalnız özet satırı)`, () => {
    assert.equal(anaOzeti(H), ANA_OZET[dil]);
    const ozetler = [...H.matchAll(/<summary>([^<]*)<\/summary>/g)].map((x) => x[1]);
    assert.deepEqual(ozetler, [OZET[dil]]);
  });

  test(`fyux8 ${dil} (OZ-3, UX-5): tablo <details open> içinde; başlık ve tablo sırası aynı`, () => {
    const s = H.slice(H.indexOf('<section class="pl-tablo-k"'), H.indexOf('</section>', H.indexOf('<section class="pl-tablo-k"')));
    assert.match(s, /^<section class="pl-tablo-k" aria-labelledby="pl-tablo-b">\s*<h2 id="pl-tablo-b">[^<]+<\/h2>\s*<details class="st-acilir pl-karsilastir" open data-pl-karsilastir>\s*<summary>[^<]+<\/summary>\s*<div class="pl-kaydir"[^>]*>\s*<table class="pl-tablo ck-tablo--kart">/);
    assert.match(s, /<\/table>\s*<\/div>\s*<\/details>\s*$/);
    assert.equal((H.match(/<details\b/g) || []).length, 1);
  });

  test(`fyux8 ${dil} (HI-11): kaydırma kabında HTML'de sekme durağı ve bölge rolü yok; ad data-ad'de`, () => {
    const k = H.match(/<div class="pl-kaydir"[^>]*>/)[0];
    assert.ok(!/tabindex|role=|aria-label/.test(k), k);
    assert.ok(k.includes('data-pl-kaydir'));
    assert.ok(k.includes(`data-ad="${BOLGE_AD[dil]}"`));
  });

  test(`fyux8 ${dil} (HI-12): seçicinin altında gizli role="status", boş doğar; metinler data-ay / data-yil`, () => {
    const sec = H.slice(H.indexOf('<div class="pl-secim">'), H.indexOf('<p class="pl-kdv">'));
    const p = sec.match(/<\/div>\s*(<p [^>]*data-pl-duyuru[^>]*>)<\/p>\s*$/);
    assert.ok(p, 'pl-donem grubundan hemen sonra, KDV satırından önce');
    assert.equal(p[1], `<p class="ck-gizli" role="status" data-pl-duyuru data-ay="${DUYURU[dil].ay}" data-yil="${DUYURU[dil].yil}">`);
  });
}

test('fyux8 FC: ≤560 özet satırı tam genişlik dokunma satırı; hazır işareti yoksa seçici görünmez (yer korunur)', () => {
  const dis = medyaDisi(FC);
  assert.ok(dis.includes('html.js .pl-donem:not([data-hazir]){visibility:hidden}'));
  assert.ok(dis.includes('html:not(.js) .pl-donem{display:none}'), 'fyux7 JS kapalı kuralı korunur');
  assert.ok(dis.includes('.pl-sayfa .pl-karsilastir{padding-top:0;border-top:0}'));
  const k = medya(FC, '(max-width:560px)');
  assert.match(k, /\.pl-sayfa \.pl-karsilastir>summary\{justify-content:space-between;min-height:var\(--dokunma\);[^}]*\}/);
  /* .st-acilir görünümü studyo.css'te: ok işareti ve 44 px dokunma */
  const st = readFileSync(new URL('assets/studyo.css', KOK), 'utf8');
  assert.match(st, /\.st-acilir>summary::after\{/);
  assert.match(st, /\.st-acilir\[open\]>summary::after\{/);
});

/* ---- fiyat-plan.js davranışı: küçük DOM taklidi ---- */
function el(at = {}) {
  const e = {
    at: { ...at }, dinle: {}, hidden: false, textContent: '', scrollWidth: 0, clientWidth: 0, degisim: 0,
    getAttribute: (a) => (a in e.at ? e.at[a] : null),
    setAttribute: (a, v) => { e.at[a] = String(v); e.degisim++; },
    removeAttribute: (a) => { if (a in e.at) e.degisim++; delete e.at[a]; },
    hasAttribute: (a) => a in e.at,
    addEventListener: (t, f) => { (e.dinle[t] ||= []).push(f); },
    closest: () => null,
    querySelector: () => null,
  };
  return e;
}
function sayfa(dil, { dar = false, ro = true } = {}) {
  const ay = el({ 'data-secim': 'ay', 'aria-pressed': 'true' }), yil = el({ 'data-secim': 'yil', 'aria-pressed': 'false' });
  ay.closest = yil.closest = (s) => (s === '[data-secim]' ? null : null);
  const grup = el({ 'data-pl-donem': '' });
  const duyuru = el({ 'data-ay': DUYURU[dil].ay, 'data-yil': DUYURU[dil].yil });
  const kars = el({ open: '' });
  const tablo = el();
  const kaydir = el({ 'data-ad': BOLGE_AD[dil] });
  kaydir.querySelector = (s) => (s === 'table' ? tablo : null);
  const donemli = [el({ 'data-donem': 'ay' }), el({ 'data-donem': 'yil' })];
  donemli[1].hidden = true;
  const gozlenen = [], ROlar = [];
  const document = {
    documentElement: { lang: dil },
    querySelectorAll: (s) => ({ '[data-pl-donem]': [grup], '[data-pl-donem] [data-secim]': [ay, yil], '[data-donem]': donemli }[s] || []),
    querySelector: (s) => ({ '[data-pl-duyuru]': duyuru, '[data-pl-karsilastir]': kars, '[data-pl-kaydir]': kaydir }[s] || null),
    activeElement: null,
  };
  const c = {
    document, JSON, setTimeout, clearTimeout,
    matchMedia: (q) => ({ matches: q === '(max-width:560px)' && dar }),
  };
  if (ro) c.ResizeObserver = class { constructor(f) { this.f = f; ROlar.push(this); } observe(x) { gozlenen.push(x); } };
  vm.runInNewContext(FJ, c);
  const tikla = (b) => { for (const f of grup.dinle.click) f({ target: { closest: (s) => (s === '[data-secim]' ? b : null) } }); };
  const boyut = (sw, cw) => { kaydir.scrollWidth = sw; kaydir.clientWidth = cw; for (const r of ROlar) r.f([]); };
  return { ay, yil, grup, duyuru, kars, kaydir, tablo, donemli, gozlenen, tikla, boyut, document };
}

test('fyux8 (fyux7 inceleme 3): fiyat-plan.js bağlanınca seçici data-hazir alır', () => {
  const s = sayfa('tr');
  assert.equal(s.grup.getAttribute('data-hazir'), '');
  assert.equal(s.grup.dinle.click.length, 1);
  /* işaret dinleyiciden sonra yazılır: işaret varsa seçici çalışır */
  assert.ok(FJ.indexOf("g.setAttribute('data-hazir', '')") > FJ.indexOf("g.addEventListener('click'"));
});

for (const dil of ['tr', 'en']) {
  test(`fyux8 ${dil} (HI-12): Yıllık seçilince durum satırı bir kez duyurulur; aynı düğme yeniden duyurmaz; tutar okunmaz`, () => {
    const s = sayfa(dil);
    assert.equal(s.duyuru.textContent, '', 'açılışta duyuru yok');
    s.tikla(s.yil);
    assert.equal(s.duyuru.textContent, DUYURU[dil].yil);
    assert.equal(s.yil.getAttribute('aria-pressed'), 'true');
    assert.equal(s.donemli[0].hidden, true); assert.equal(s.donemli[1].hidden, false);
    s.duyuru.textContent = 'x'; /* değişiklik olmazsa metne dokunulmaz */
    s.tikla(s.yil);
    assert.equal(s.duyuru.textContent, 'x');
    s.tikla(s.ay);
    assert.equal(s.duyuru.textContent, DUYURU[dil].ay);
    assert.ok(!/\d/.test(DUYURU[dil].ay + DUYURU[dil].yil));
  });
}

test('fyux8 (OZ-3): ≤560 açılışta karşılaştırma kapanır; 561+ açık kalır (JS yoksa HTML open)', () => {
  assert.equal(sayfa('tr', { dar: true }).kars.hasAttribute('open'), false);
  assert.equal(sayfa('tr', { dar: false }).kars.hasAttribute('open'), true);
  assert.match(FJ, /matchMedia\('\(max-width:560px\)'\)/);
});

test('fyux8 (HI-11): yalnız tablo kayarken tabindex="0" + role="region" + ad; kaymayınca hepsi kalkar; gereksiz yazım yok', () => {
  const s = sayfa('tr');
  assert.deepEqual(s.gozlenen, [s.kaydir, s.tablo], 'ResizeObserver kap ve tabloyu izler');
  assert.equal(s.kaydir.getAttribute('tabindex'), null, '1280 (kaymıyor): durak yok');
  s.boyut(560, 529); /* 561 px: tablo kayıyor */
  assert.equal(s.kaydir.getAttribute('tabindex'), '0');
  assert.equal(s.kaydir.getAttribute('role'), 'region');
  assert.equal(s.kaydir.getAttribute('aria-label'), BOLGE_AD.tr);
  const n = s.kaydir.degisim;
  s.boyut(560, 529);
  assert.equal(s.kaydir.degisim, n, 'durum aynıyken öznitelik yeniden yazılmaz');
  s.boyut(568, 568);
  assert.equal(s.kaydir.getAttribute('tabindex'), null);
  assert.equal(s.kaydir.getAttribute('role'), null);
  assert.equal(s.kaydir.getAttribute('aria-label'), null);
  s.boyut(0, 0); /* details kapalı */
  assert.equal(s.kaydir.getAttribute('tabindex'), null);
});

test('fyux8 (HI-11, inceleme 3): odaktaki kap kaymayı bırakınca durağı odak çıkana kadar korur (odak gövdeye düşmez)', () => {
  const s = sayfa('tr');
  s.boyut(560, 529);
  s.document.activeElement = s.kaydir; /* Tab ile kaba gelindi */
  s.boyut(568, 568); /* pencere genişledi: tablo artık kaymıyor */
  assert.equal(s.kaydir.getAttribute('tabindex'), '0', 'odaktayken durak kalkmaz');
  assert.equal(s.kaydir.getAttribute('role'), 'region');
  assert.equal(s.kaydir.dinle.blur.length >= 1, true, 'odak çıkınca yeniden ölçülür');
  s.document.activeElement = null;
  for (const f of s.kaydir.dinle.blur) f({});
  assert.equal(s.kaydir.getAttribute('tabindex'), null, 'odak çıkınca durak kalkar');
  assert.equal(s.kaydir.getAttribute('aria-label'), null);
  s.boyut(560, 529);
  assert.equal(s.kaydir.getAttribute('tabindex'), '0', 'yeniden kayınca durak geri gelir');
});

test('fyux8 (HI-11): ResizeObserver yoksa açılıştaki ölçüm yeter, hata yok', () => {
  const s = sayfa('en', { ro: false });
  assert.equal(s.kaydir.getAttribute('tabindex'), null);
});

test('fyux8: değişmeyecekler — fiyat-viral.js ve ödeme sayfası bu fazda değişmez; FJ credentials:omit kalır', () => {
  assert.match(FJ, /credentials: 'omit'/);
  for (const dil of ['tr', 'en']) {
    assert.match(SAYFA[dil], /<script src="\/assets\/fiyat-viral\.js\?v=2" defer><\/script>/);
  }
});

test('fyux8: fiyat-plan.css ve fiyat-plan.js ?v TR, EN ve pin aynı; eski sürüm kalmadı', () => {
  const v = (h, d) => [...h.matchAll(new RegExp(d.replace('.', '\\.') + '\\?v=([\\w.]+)', 'g'))].map((x) => x[1]);
  for (const [d, yeni, eskiler] of [['fiyat-plan.css', 'f19', ['f16', 'f17', 'f18']], ['fiyat-plan.js', 'fp6', ['fp2', 'fp3', 'fp4', 'fp5']]]  /* fyux9 artırdı */) {
    assert.deepEqual(v(SAYFA.tr, d), [yeni], d + ' TR');
    assert.deepEqual(v(SAYFA.en, d), [yeni], d + ' EN');
    assert.equal(PIN.match(new RegExp('"' + d.replace('.', '\\.') + '": "([\\w.]+)"'))[1], yeni, d + ' pin');
    for (const eski of eskiler) assert.ok(!PIN.includes(`"${d}": "${eski}"`));
  }
});
