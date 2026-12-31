// li2ux3 · "Kartın altı: tek hiza, düz zemin" (LinkedIn gönderisi): DZ-1/DZ-8 sıra, hiza, yapışkanlık; DZ-2 zemin; DZ-28 araç düğmeleri;
// DZ-3 "Konuyu değiştir"; DZ-4 hesap adı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[^]*?\*\//g, '');
const SAYFA = [['TR', oku('index.html')], ['EN', oku('en/index.html')]];
const govde = (s, bas) => { const i = s.indexOf(bas); assert.ok(i >= 0, bas); return s.slice(i, s.indexOf('\n}', i) + 2); };
/* açılışın kapanışına kadar olan div bloğu */
const blok = (s, ac) => {
  const i = s.indexOf(ac); assert.ok(i >= 0, ac);
  let n = 0; for (const m of s.slice(i).matchAll(/<(\/?)div\b/g)) { n += m[1] ? -1 : 1; if (!n) return s.slice(i, i + m.index); }
  assert.fail(ac + ' kapanmıyor');
};

test('DZ-1/DZ-8: .li-metin kart + ölçü + araçlar + not + durum tutar; medya kabın dışında, panelin içinde (TR + EN)', () => {
  for (const [ad, s] of SAYFA) {
    assert.equal(s.split('class="li-metin"').length - 1, 1, ad);
    const m = blok(s, '<div class="li-metin">'), p = blok(s, s.match(/<div[^>]*id="li-panel"[^>]*>/)[0]);
    const yer = ['class="li-kart"', 'id="li-olcu"', 'id="li-arac"', 'id="li-arac-not"', 'id="li-arac-durum"'].map((x) => m.indexOf(x));
    assert.ok(yer.every((y, i) => y > (i ? yer[i - 1] : 0)), ad + ' ' + yer);
    for (const x of ['id="li-gorsel-alt"', 'id="li-ek-alt"', 'id="li-medya"']) { assert.ok(!m.includes(x), ad + ' ' + x); assert.ok(p.includes(x), ad + ' ' + x); }
    assert.ok(!p.includes('id="cubuk-not"'), ad + ': paylaş kartının yeri panelin dışında');
  }
});
test('DZ-1 CSS: ölçü solda, araçlar sağda tek satır; not ve durum tam genişlik; dar ekranda satırlar tam genişlik', () => {
  assert.match(CSS, /\.li-metin\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s2\)\}/);
  assert.match(CSS, /\.li-metin>:is\(\.li-kart,\.li-arac-not,\.li-arac-durum\)\{flex:0 0 100%\}/);
  assert.match(CSS, /#icerik #li-olcu\{flex:1 1 0;[^}]*align-items:flex-start;[^}]*text-align:start\}/);
  /* tas6: <1024'te çubuk ya yapışık (ekranın altı) ya da kendi satırında */
  assert.match(CSS, /\n  #li-arac\{flex:0 0 100%;flex-wrap:wrap;gap:var\(--s2\)\}/);
  assert.ok(!/#li-arac\{[^}]*align-self:center/.test(CSS) && !/li-arac-not\{[^}]*(?:align-self|text-align):center/.test(CSS), 'ortalama kalmadı');
  assert.ok(!CSS.includes('#d-sonuc>.li-arac'), 'eski üst öğe seçicisi kalmadı');
});
test('DZ-2: (tas3) sahne zemini her durumda düz --ck-surface-3, nokta deseni yok', () => {
  assert.ok(CSS.includes('\n#icerik .st-onizle{display:flex;flex-direction:column;padding:var(--lk-k);background:var(--ck-surface-3)}'), 'background kısaltması deseni de kaldırır');
  assert.ok(!/\.st-onizle[^{}]*\{[^}]*(?:radial-gradient|background-image)/.test(CSS));
});
test('DZ-28: araç düğmeleri dinlenmede çerçevesiz; hover, odak ve açık menüde belirir', () => {
  assert.match(CSS, /#li-arac \.btn-cizgi:not\(:hover,:focus-visible,\[aria-expanded="true"\]\)\{border-color:transparent\}/);
  assert.match(CSS, /#li-arac \.btn-cizgi:is\(:focus-visible,\[aria-expanded="true"\]\)\{background:var\(--yuzey-hover\)\}/);
});
test('DZ-3: "Konuyu değiştir" / "Change topic"; simge geri oku, yenileme değil', () => {
  for (const [ad, s] of SAYFA) {
    const b = s.match(/<button[^>]*id="yeni-taslak"[^]*?<\/button>/)[0];
    assert.ok(b.includes(`<span>${ad === 'TR' ? 'Konuyu değiştir' : 'Change topic'}</span>`), ad);
    assert.ok(b.includes('<path d="M19 12H5M11 6l-6 6 6 6"/>'), ad);
    assert.ok(!/<span>(?:Yeni taslak|New draft)<\/span>/.test(s), ad);
  }
});

function kart(profil, uye, en) {
  const e = { '#li-ad': {}, '#li-av': {} };
  const c = { window: { smcUye: uye }, profil: () => profil, $: (s) => e[s], $$: (s) => s.split(',').map((x) => e[x]).filter(Boolean), T: (a, b) => (en ? b : a), basHarf: (a) => (a ? a.split(/\s+/).map((x) => x[0]).join('') : en ? 'YN' : 'AD') };
  vm.createContext(c); vm.runInContext(govde(LI, 'function kartBas(') + '\nkartBas()', c);
  return [e['#li-ad'].textContent, e['#li-av'].textContent];
}
test('DZ-4: önce ses profili, yoksa hesap adı ve baş harfi, o da yoksa bugünkü ad; hesap sonradan gelince kart yenilenir', () => {
  assert.deepEqual(kart({ name: 'Ece Su' }, { name: 'Deniz Kaya' }), ['Ece Su', 'ES']);
  assert.deepEqual(kart(null, { name: ' Deniz Kaya ' }), ['Deniz Kaya', 'DK']);
  for (const u of [undefined, {}, { name: null }, { name: '  ' }]) assert.deepEqual(kart(null, u), ['Senin adın', 'AD']);
  assert.deepEqual(kart(null, undefined, true), ['Your name', 'YN']);
  assert.match(LI, /d\.addEventListener\('smc-uye',kartBas\);/);
});

/* çubuk 50 px, pay 16 px, pencere 800: yapıştığı yer 734–784 */
function serbest(ust, onceden, menu, panel) {
  const kls = new Set(onceden ? ['li-arac--serbest'] : []);
  const a = { hasAttribute: () => false, offsetHeight: 50, getBoundingClientRect: () => ({ bottom: 0 }), querySelector: (x) => (menu && x === '[aria-expanded="true"]' ? {} : null), classList: { remove: (x) => kls.delete(x), toggle: (x, v) => { if (v) kls.add(x); else kls.delete(x); } } };
  const m = ust === null ? { getClientRects: () => [] } : { getClientRects: () => [1], getBoundingClientRect: () => ({ top: ust }) };
  /* tas3: ≥1024'te metin sütunu (#li-panel) kendi içinde kayar; alt sınır o zaman pencere değil sütun */
  const p = panel && { scrollHeight: 900, clientHeight: 500, getBoundingClientRect: () => ({ top: 57, bottom: panel }) };
  const c = { $: (x) => (x === '#li-panel' ? p : a), $$: () => [m], window: { innerHeight: 800 }, getComputedStyle: (x) => (x === p && p ? { overflowY: 'auto', paddingBottom: '24px' } : { bottom: kls.size ? 'auto' : '16px' }) };
  vm.createContext(c); vm.runInContext(LI.match(/\nfunction kaydirAlt\(.*\n/)[0] + govde(LI, 'function aracSerbest(') + '\naracSerbest()', c);
  return kls.has('li-arac--serbest');
}
test('DZ-8: kart içi medya çubuğun yapıştığı yere değince çubuk bırakır, geri çıkınca yeniden yapışır', () => {
  assert.deepEqual([900, 784, 783, 740, 100, -500].map((y) => serbest(y)), [false, false, true, true, true, true]);
  assert.deepEqual([600, 560, 559, 100].map((y) => serbest(y, false, false, 600)), [false, false, true, true], 'tas3: sınır sütunun içi (600 - 24 - 16)');
  assert.equal(serbest(783, true), true, 'serbestken pay sınıfsız okunur');
  assert.equal(serbest(900, true), false);
  assert.equal(serbest(null, true), false, 'görünür medya yoksa çubuk yapışkan');
  assert.match(CSS, /#li-arac\.li-arac--serbest\{position:relative;bottom:auto\}/);
  assert.match(govde(LI, 'function aracIzle('), /passive:true,capture:true/);
  assert.match(govde(LI, 'function kur('), /aracIzle\(\);/);
});
test('DZ-8: açık "Metni ayarla" menüsü varken çubuk yer değiştirmez (menü ekrandan kaçmaz); kapanınca kural sürer', () => {
  assert.equal(serbest(100, false, true), false, 'yapışıkken açık menü: yapışık kalır');
  assert.equal(serbest(900, true, true), true, 'yerindeyken açık menü: yerinde kalır');
  assert.equal(serbest(100, false, false), true);
});
test('?v: studyo-linkedin.css f64, .js f59; eski sürüm kalmadı (TR + EN)', () => {
  for (const [ad, s] of SAYFA) {
    assert.ok(s.includes('studyo-linkedin.css?v=f71') && s.includes('studyo-linkedin.js?v=f68'), ad);
    assert.ok(!/studyo-linkedin\.(?:css\?v=f4[0-4]|js\?v=f4[0-3])\b/.test(s), ad);
  }
});
