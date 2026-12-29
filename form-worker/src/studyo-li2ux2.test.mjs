// li2ux2 · "Eylemden sonra doğru birincil" (LinkedIn gönderisi): 3000 aşımı (DZ-15/DZ-16) ve ölçü/düğme biçimi. Kartın davranış testleri
// studyo-linkedin-l6.test.mjs sonunda (tam kart düzeneği orada), "Düzenle" kutusu studyo-linkedin-l2.test.mjs içinde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[^]*?\*\//g, '');
const govde = (s, bas) => { const i = s.indexOf(bas); assert.ok(i >= 0, bas); return s.slice(i, s.indexOf('\n}', i) + 2); };

function olcu(n, en) {
  const kls = new Set(), o = { textContent: '', appendChild() {}, classList: { toggle: (x, v) => { if (v) kls.add(x); else kls.delete(x); } } };
  const c = { document: { querySelector: () => o, getElementById: () => o }, $: () => o, el: () => ({ appendChild() {} }), T: (a, b) => (en ? b : a), EN: en, LI_MAX: 3000, metin: () => 'a'.repeat(c.n), n, aracYaz() {}, kopruYenile() {}, KAT: 210 };
  vm.createContext(c);
  vm.runInContext(['function katla(', 'function olcuSayi(', 'function olcuYaz('].map((f) => govde(LI, f)).join('\n'), c);
  return (m) => { c.n = m; c.olcuYaz(); return kls.has('li-olcu--asim'); };
}
test('DZ-16: ölçü yalnız sınır aşılınca tehlike sınıfı alır, altına inince bırakır', () => {
  const y = olcu(3001);
  assert.deepEqual([3001, 3000, 3310, 10].map(y), [true, false, true, false]);
  assert.match(CSS, /#icerik #li-olcu\.li-olcu--asim\{color:var\(--danger\)\}/);
});
test('DZ-15: uyarı farkı söyler (EN tekil dahil); "Düzenle" yalnız aşımda birincil, öteki kutu eylemleri ikincil', () => {
  assert.match(LI, /T\(olcuSayi\(fark\)\+' karakter fazla',olcuSayi\(fark\)\+\(fark===1\?' character over':' characters over'\)\)/);
  assert.equal(LI.split('birincil:true').length - 1, 1);
  const k = govde(LI, 'function kutuYaz(');
  assert.match(k, /o\.eylem\.birincil\?'btn btn-ana':'btn btn-cizgi btn-kucuk'/);
  assert.match(k, /if\(o\.eylem\.birincil\)b\.setAttribute\('data-birincil',''\)/);
});
test('CSS: gizli birincil gerçekten gizlenir; yeni birinciller dokunma ölçüsünde, dar ekranda sığar; amber kuralı eklenmedi', () => {
  assert.match(CSS, /\.li-yayin \.li-yy-eylem>\.btn\[hidden\]\{display:none\}/);
  assert.match(CSS, /\.li-yayin \.btn\.li-yy-bir\{min-height:var\(--dokunma\)/);
  assert.match(CSS, /@media \(max-width:768px\)\{\.li-yayin \.li-yy-eylem>\.btn\.li-yy-bir\{flex:1 1 0;min-width:0;white-space:normal\}\}/);
  assert.match(CSS, /@media \(max-width:360px\)\{\.li-yayin \.li-yy-eylem>\.btn\.li-yy-yeniden\{flex-basis:100%\}\}/);
  assert.match(CSS, /\.li-metin>\.li-arac-durum \.btn-ana\{min-height:var\(--dokunma\)\}/);
  for (const m of CSS.matchAll(/[^{}]*li-yy-bir[^{}]*\{([^}]*)\}/g)) assert.ok(!/background|--accent/.test(m[1]));
});
