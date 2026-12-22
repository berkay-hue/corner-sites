// node --test src/smc-editor-ux6-istemci.test.mjs — Editör UX adım 6.
// A) E5-ek (#995'te ertelendi, karar: yol a): komut paletinde "Yeni Editör projesi" (EN "New Editor project") eylemi → /editor?yeni=1
//    (EN /en/editor?yeni=1). Mevcut 'ed' deseniyle yalnız Editör bayrağı açık görülmüşse (sessionStorage smc-editor === '1', edAcik);
//    kapalı / kilitli ('k') / bilinmiyorsa satır yok. Eş anlamlılar "yeni proje video kurgu montaj" / "new project video edit".
//    Zincirleme ?v: palet-veri.js f5 → f6 (palet.js ve ust-hesap.js sabitleri), palet.js f19 → f20 (ust-hesap.js sabitleri),
//    ust-hesap.js f23 → f24 (onu yükleyen bütün sayfalar + pin testleri).
// Ağ yok: vm + sahte pencere; gerçek istek, AI üretimi, kredi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const A = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const PALET = oku('assets/palet-veri.js');
const PALET_JS = oku('assets/palet.js');
const UST = oku('assets/ust-hesap.js');

/* ---------- A) palet satırı (vm) ---------- */
function paletKur({ en = false, bayrak = null, depoHata = false } = {}) {
  const gidilen = [];
  const kapatildi = [];
  const depo = { getItem: (k) => { if (depoHata) throw new Error('SecurityError'); return k === 'smc-editor' ? bayrak : null; } };
  const location = { href: 'https://app.socialmediacorner.co' + (en ? '/en/overview' : '/genel-bakis'), origin: 'https://app.socialmediacorner.co', hash: '', assign: (u) => gidilen.push(u) };
  const pencere = { sessionStorage: depo, location, URL };
  pencere.window = pencere;
  vm.runInNewContext(PALET, pencere);
  const T = (tr, e) => (en ? e : tr);
  const metin = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
  const V = pencere.ckModul['palet-veri'].kur({ T, EN: en, ORNEK: false, az: () => true, kapat: (x) => kapatildi.push(!!x), metin, $: () => null, $$: () => [] });
  return { V, gidilen, kapatildi };
}
const yeniSatir = (V) => V.eylemler().find((o) => /Yeni Editör projesi|New Editor project/.test(o.ad));

test('A1 palet: bayrak açıkken TR "Yeni Editör projesi" Eylemler grubunda, /editor?yeni=1 açar, palet kapanır', () => {
  const { V, gidilen, kapatildi } = paletKur({ bayrak: '1' });
  const o = yeniSatir(V);
  assert.ok(o, 'satır var');
  assert.equal(o.ad, 'Yeni Editör projesi');
  assert.equal(o.grup, 'eylem');
  assert.ok(o.aciklama.length > 0 && !/undefined/.test(o.aciklama));
  assert.equal(o.es, 'yeni proje video kurgu montaj');
  o.calis();
  assert.deepEqual(gidilen, ['/editor?yeni=1']);
  assert.deepEqual(kapatildi, [true], 'odak geri verilmeden kapanır (gezinme)');
});

test('A2 palet: EN "New Editor project" → /en/editor?yeni=1, eş anlamlılar EN', () => {
  const { V, gidilen } = paletKur({ en: true, bayrak: '1' });
  const o = yeniSatir(V);
  assert.ok(o);
  assert.equal(o.ad, 'New Editor project');
  assert.equal(o.es, 'new project video edit');
  o.calis();
  assert.deepEqual(gidilen, ['/en/editor?yeni=1']);
});

test('A3 palet: bayrak kapalı / kilitli (k) / bilinmiyor / depo hatası → satır yok (iki dilde)', () => {
  for (const en of [false, true]) {
    for (const bayrak of [null, '0', 'k', '']) assert.equal(yeniSatir(paletKur({ en, bayrak }).V), undefined, `${en ? 'EN' : 'TR'} bayrak=${bayrak}`);
    assert.equal(yeniSatir(paletKur({ en, bayrak: '1', depoHata: true }).V), undefined, 'depo hatası');
  }
});

test('A4 palet: arama — "yeni" ad başı (0), "editör" sözcük başı (1), "montaj"/"kurgu" eş anlamlı (3); ilgisiz sorgu eşleşmez', () => {
  const { V } = paletKur({ bayrak: '1' });
  const o = yeniSatir(V);
  const p = (q) => { const n = V.norm(q); return V.puan(o, n, V.sozcuk(n)); };
  assert.equal(p('yeni'), 0);
  assert.equal(p('editör'), 1);
  assert.equal(p('montaj'), 3);
  assert.equal(p('kurgu'), 3);
  assert.equal(p('fatura'), -1);
  const en = paletKur({ en: true, bayrak: '1' }).V;
  const oe = yeniSatir(en);
  const pe = (q) => { const n = en.norm(q); return en.puan(oe, n, en.sozcuk(n)); };
  assert.equal(pe('new'), 0);
  assert.equal(pe('editor'), 1);
  assert.equal(pe('edit'), 1, '"edit" → "editor" sözcük başı');
  assert.equal(pe('video'), 3);
});

test('A5 palet: satır Sayfalar grubunu değiştirmez (ray yedeği aynı), tek satır, kaynak edAcik ile korunur', () => {
  const ac = paletKur({ bayrak: '1' }).V, kapali = paletKur({ bayrak: null }).V;
  assert.equal(ac.eylemler().filter((o) => /Yeni Editör projesi/.test(o.ad)).length, 1);
  // sayfa listesi: Editör sayfası bayrakla gelir, "yeni" eylemi sayfa olarak eklenmez
  assert.ok(ac.sayfalar().some((o) => o.yol === '/editor'));
  assert.ok(!ac.sayfalar().some((o) => /yeni=1/.test(o.yol) || /Yeni Editör/.test(o.ad)));
  assert.ok(!kapali.sayfalar().some((o) => o.yol === '/editor'));
  assert.match(PALET, /if\(edAcik\(\)\)\{var ye=oge\(T\('Yeni Editör projesi','New Editor project'\)/);
  assert.ok(PALET.includes("git(EN?'/en/editor?yeni=1':'/editor?yeni=1')"));
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(PALET));
});

/* ---------- A) zincirleme ?v ---------- */
function htmlDosyalar(on = '') {
  const kok = new URL(A, import.meta.url);
  const l = [];
  for (const f of readdirSync(new URL(on || '.', kok), { withFileTypes: true })) {
    if (f.isDirectory()) { if (!f.name.startsWith('_') && f.name !== 'assets' && f.name !== 'kit') l.push(...htmlDosyalar(on + f.name + '/')); }
    else if (f.name.endsWith('.html')) l.push(on + f.name);
  }
  return l;
}

test('A6 ?v: palet-veri f6 (palet.js yükleyici + başlık notları), palet.js f20 ve palet-veri f6 (ust-hesap.js), eski sürüm yok', () => {
  assert.ok(PALET.includes("ckModulAl('palet-veri.js','f6')"), 'palet-veri başlık notu');
  assert.ok(PALET_JS.includes("Y('palet-veri.js','f6')"));
  assert.ok(PALET_JS.includes("ckModulAl('palet.js','f20')") && PALET_JS.includes("ckModulAl('palet-veri.js','f6')"), 'palet.js başlık notu');
  assert.ok(!/'palet-veri\.js','f5'|'palet\.js','f19'/.test(PALET_JS));
  assert.ok(UST.includes("Y('palet.js','f20'):import('/assets/palet.js?v=f20')"));
  assert.ok(UST.includes("Y.MOD_V['palet.js']='f20';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f6';"));
  assert.ok(UST.includes("ckModulAl('palet.js','f20')"), 'ust-hesap başlık notu');
  assert.ok(!/'palet\.js','f19'|palet\.js\?v=f19|'palet-veri\.js'\]='f5'/.test(UST));
});

test('A7 ?v: ust-hesap.js\'i yükleyen her sayfa f24 (TR + EN), tek bağlantı, f23 kalmadı', () => {
  const l = htmlDosyalar().filter((f) => oku(f).includes('/assets/ust-hesap.js?v='));
  assert.ok(l.length >= 40, 'sayfa sayısı ' + l.length);
  assert.ok(l.includes('editor.html') && l.includes('en/editor.html') && l.includes('genel-bakis.html') && l.includes('en/overview.html'));
  for (const f of l) {
    const s = oku(f);
    assert.equal(s.split('/assets/ust-hesap.js?v=').length - 1, 1, f + ' tek bağlantı');
    assert.ok(s.includes('/assets/ust-hesap.js?v=f24"'), f + ' f24');
  }
});
