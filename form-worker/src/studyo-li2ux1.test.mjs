// li2ux1: LinkedIn gönderisi 2. tur, faz 1 (birincil düğme görünür, form sade).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const TR = oku('index.html'), EN = oku('en/index.html'), SAYFA = [['TR', TR], ['EN', EN]];
const LI = oku('assets/studyo-linkedin.js'), KABUK = oku('assets/studyo-kabuk.js');
const CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[\s\S]*?\*\//g, '');
const win = {}; vm.runInNewContext(LI, { window: win }); const SAF = win.SmcLiSaf;
function govde(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, bas);
  let n = 0;
  for (let j = src.indexOf('{', i); j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}' && !--n) return src.slice(i, j + 1); }
  throw new Error(bas);
}
const etiket = (s, id) => s.match(new RegExp(`<[a-z]+ [^>]*id="${id}"[^>]*>`))[0];
const P = '#icerik:not(:has(.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="hata"],[data-gorunum="duvar"])))';
const YAPISIK = P + ' #form:not(:has(#st-kota-uyari:not([hidden]))) .li-gonder-dugme';
const ortam = (max) => CSS.split(`@media (max-width:${max}px){\n`).slice(1).map((x) => x.slice(0, x.indexOf('\n}'))).join('\n');

test('BAS-1: yapışık düğmenin alt payı tek değişkenden gelir; ≤860 Menü çubuğu payı hiçbir seçiciyle yarışmaz', () => {
  assert.ok(ortam(1023).includes(YAPISIK + '{position:sticky;bottom:calc(var(--li-alt-pay,0px) + var(--cerez-h,0px));'));
  assert.ok(ortam(860).includes('#form{--li-alt-pay:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px))}'));
  // düğmeye bottom yazan tek kural: ikinci bir kural önek ağırlığı yüzünden sessizce ezilirdi (asıl hata buydu)
  assert.equal([...CSS.matchAll(/\.li-gonder-dugme(?:\[[^\]]+\])?\{([^}]*)\}/g)].filter((m) => /(^|;)bottom:/.test(m[1])).length, 1);
});

test('BAS-1: üst çizgi ve forced-colors çizgisi yapışma kuralıyla aynı önekte (saydam kenarı ezer); kota uyarısı istisnası yerinde', () => {
  assert.ok(CSS.includes(YAPISIK + '[data-ck-sabit]{border-top-color:var(--line)}'));
  assert.ok(CSS.includes(YAPISIK + '[data-ck-sabit]{border-top-color:CanvasText}'));
  assert.ok(!CSS.includes(P + ' #form .li-gonder-dugme'), 'eki eksik eski önek kalmadı');
});

test('Alanlar sessiz kesmez: konu, amaç ve örnek metinde maxlength yok; aşımı kabuk söyler ve gönderimi durdurur', () => {
  for (const [ad, s] of SAYFA) for (const id of ['konu', 'hedef', 'stil']) assert.doesNotMatch(etiket(s, id), /maxlength/, ad + ' ' + id);
  assert.match(KABUK, /KONU_MAX=300;/);
  assert.match(KABUK, /function konuAsimYaz\(/, 'hazır aşım cümlesi (K değişmez)');
  assert.match(LI, /hedefMax:200/);
});

test("Sayaçlar yalnız sınırın %80'inden sonra (240 / 160 / 2400): başta gizli, gizliyken aria-describedby'da da yok", () => {
  for (const [ad, s] of SAYFA) for (const id of ['konu', 'hedef', 'stil']) assert.match(etiket(s, id + '-sayac'), / hidden>$/, ad + ' ' + id);
  assert.ok(CSS.includes(':is(#konu-sayac,#hedef-sayac,#stil-sayac)[hidden]{display:none}'), '.sayac display kuralı hidden\'ı ezmesin');
  class A { constructor(id, a) { this.id = id; this.value = ''; this.hidden = true; this.a = a; } getAttribute() { return this.a ?? null; } setAttribute(_, v) { this.a = v; } removeAttribute() { this.a = null; } }
  const o = {}; for (const id of ['konu', 'hedef', 'stil']) { o['#' + id] = new A(id, `${id}-sayac ${id}-hata`); o[`#${id}-sayac`] = new A(id + '-sayac'); }
  const c = { SAF, $: (x) => o[x] || null }; vm.createContext(c);
  vm.runInContext(['sayacGoster', 'konuSayacYaz', 'ayarSayacYaz'].map((f) => govde(LI, `function ${f}(`)).join('\n'), c);
  for (const [id, sinir] of [['konu', 300], ['hedef', 200], ['stil', 3000]]) {
    const yaz = (n) => { o['#' + id].value = 'a'.repeat(n); c.konuSayacYaz(); c.ayarSayacYaz(); return [o[`#${id}-sayac`].hidden, o['#' + id].a]; };
    assert.deepEqual(yaz(sinir * 0.8 - 1), [true, id + '-hata'], id);
    assert.deepEqual(yaz(sinir * 0.8), [false, `${id}-sayac ${id}-hata`], id);
    assert.deepEqual(yaz(sinir + 200), [false, `${id}-sayac ${id}-hata`], id + ': aşımda görünür');
    assert.deepEqual(yaz(0), [true, id + '-hata'], id);
  }
  const kur = govde(LI, 'function l10Kur(');
  assert.match(kur, /\['hedef','stil'\]\.forEach\([\s\S]*?addEventListener\('input',ayarSayacYaz\)[\s\S]*?new MO\(ayarSayacYaz\)/, 'yazma + kabuğun doldurması (geçmiş, aktarım)');
});

test('Yükleme metni: dokunmatikte "Cihazdan dosya seç"; aynı anda tek metin görünür (TR + EN)', () => {
  for (const [s, ince, kaba] of [[TR, 'Dosya sürükle ya da seç', 'Cihazdan dosya seç'], [EN, 'Drag a file here or choose one', 'Choose a file from your device']])
    assert.ok(s.includes(`<b><span class="li-mk-ince">${ince}</span><span class="li-mk-kaba">${kaba}</span></b>`), kaba);
  assert.ok(CSS.includes('.li-mk-kaba{display:none}'));
  assert.ok(CSS.includes('@media (pointer:coarse){.li-mk-ince{display:none}.li-mk-kaba{display:inline}}'));
  assert.ok(CSS.includes('.li-mk-birak>span{'), 'ikincil metin biçimi başlıktaki span\'lara inmez');
});

test('Medya listesi: formda ≤1023 2 satır, geniş ekranda ve pencerede 4; gizlenecek tek satırsa hepsi görünür', () => {
  assert.deepEqual([1, 2, 3, 4, 9].map((n) => SAF.medyaGorunen(n, 2)), [1, 2, 3, 2, 2]);
  assert.deepEqual([4, 5, 6].map((n) => SAF.medyaGorunen(n, 4)), [4, 5, 4]);
  assert.match(LI, /MEDYA_ILK=4,MEDYA_ILK_DAR=2,DAR=window\.matchMedia\?window\.matchMedia\('\(max-width:1023px\)'\):null;/);
  const c = { MEDYA_ILK: 4, MEDYA_ILK_DAR: 2, DAR: { matches: true } }; vm.createContext(c); vm.runInContext(govde(LI, 'function medyaIlk('), c);
  assert.equal(c.medyaIlk({ id: 'li-mk-liste' }), 2); assert.equal(c.medyaIlk({ id: 'li-ek-liste' }), 4);
  c.DAR = { matches: false }; assert.equal(c.medyaIlk({ id: 'li-mk-liste' }), 4);
  c.DAR = null; assert.equal(c.medyaIlk({ id: 'li-mk-liste' }), 4, 'matchMedia yoksa eski davranış');
  assert.match(govde(LI, 'function mkKur('), /DAR\.addEventListener\('change',mkGenislik\)/, 'ekran dönünce sınır yeniden uygulanır');
});

test('Dar ekran: (tas3) açılışta örnek gönderi formun üstünde; liste doluyken hazır konu çipleri gizli', () => {
  assert.ok(!/\.st-onizle:has\(>#d-bos:not\(\[hidden\]\)\)\{display:none\}/.test(CSS), 'tas3: açılış önizlemesi gizlenmez');
  assert.ok(CSS.includes('#icerik#icerik:not(:has(#d-bos[hidden])) .st-izgara>.st-onizle{order:-1;min-height:var(--lk-sahne-boy);padding:0;background:var(--ck-surface-3)}'));
  assert.ok(CSS.includes('@media (max-width:1023px){#form:has(#li-mk:not([hidden]) #li-mk-sec:not([hidden]) #li-mk-liste:not([hidden])) .li-ornek-sira{display:none}}'), 'seçim yapılınca seçici kapanır: çipler geri gelir');
  for (const [ad, s] of SAYFA) assert.match(s, /id="li-mk-sec">[\s\S]*?id="li-mk-liste"[\s\S]*?id="li-mk-dosya"/, ad + ': liste seçicinin içinde');
});

test('Hata kartı sola hizalı, satır en çok 64ch; hata cümleleri değişmez', () => {
  assert.match(CSS, /#d-hata\{[^}]*align-items:flex-start;text-align:left;/);
  assert.ok(CSS.includes('#d-hata>p{max-width:64ch}'));
});

test('Bekleme listesi açılırında ok: kapalı aşağı, açık yukarı; metin aynen', () => {
  assert.match(CSS, /#bekleme details>summary::after\{content:"";[^}]*transform:rotate\(45deg\)\}/);
  assert.match(CSS, /#bekleme details\[open\]>summary::after\{[^}]*transform:rotate\(-135deg\)\}/);
  assert.ok(TR.includes('<summary>Ad ve rol ekle (isteğe bağlı)</summary>'));
});

/* ---------- inceleme turu ---------- */
test('Konu sayacı kabuğun gösterdiği sayıya göre görünür (boşluklar tek sayılır), ham uzunluğa göre değil', () => {
  const k = { value: 'a' + ' '.repeat(250) + 'b', getAttribute: () => 'konu-hata', setAttribute() {}, removeAttribute() {} }, s = { id: 'konu-sayac', hidden: true, textContent: '3 / 300' };
  const c = { SAF, $: (x) => ({ '#konu': k, '#konu-sayac': s })[x] || null }; vm.createContext(c); vm.runInContext(govde(LI, 'function sayacGoster('), c);
  c.sayacGoster('konu', 300); assert.equal(s.hidden, true, '3 / 300 görünmez');
  s.textContent = '240 / 300'; c.sayacGoster('konu', 300); assert.equal(s.hidden, false);
});

test('Amaç hatası: metin 200 ve altına inince silinir (kabuk kuralı: boşluklar tek, uçlar kırpılır); aşım sürerken kalır', () => {
  const h = { value: '', a: 'true', removeAttribute(n) { assert.equal(n, 'aria-invalid'); this.a = null; } }, e = { hidden: false, textContent: 'Amaç en çok 200 karakter olabilir.' };
  const c = { $: (x) => ({ '#hedef': h, '#hedef-hata': e })[x] || null }; vm.createContext(c); vm.runInContext(govde(LI, 'function hedefHataSil('), c);
  h.value = 'b'.repeat(201); c.hedefHataSil(); assert.deepEqual([e.hidden, h.a], [false, 'true']);
  h.value = '  ' + 'b'.repeat(100) + '   ' + 'b'.repeat(99) + ' '; c.hedefHataSil(); assert.deepEqual([e.hidden, e.textContent, h.a], [true, '', null]);
  assert.match(govde(LI, 'function l10Kur('), /h\.addEventListener\('input',hedefHataSil\)/);
  assert.match(KABUK, /hedef\.value\.replace\(\/\\s\+\/g,' '\)\.trim\(\)\.length>cfg\.hedefMax/, 'kabukla aynı ölçü');
  assert.match(KABUK, /stilHataEl&&!stilHataEl\.hidden&&stil\.value\.trim\(\)\.length<=STIL_MAX\)alanHata\(stil,stilHataEl,''\)/, 'örnek metinde kabuk zaten siler');
});

test('Amaç hatası kapalı açılırda kalmaz: görünür olunca "Sektör ve amaç" açılır', () => {
  const kap = { open: false }, e = { hidden: true, closest: (x) => (x === 'details' ? kap : null) };
  const c = { $: (x) => (x === '#hedef-hata' ? e : null) }; vm.createContext(c); vm.runInContext(govde(LI, 'function hedefHataAc('), c);
  c.hedefHataAc(); assert.equal(kap.open, false);
  e.hidden = false; c.hedefHataAc(); assert.equal(kap.open, true);
  assert.match(govde(LI, 'function l10Kur('), /new MO\(hedefHataAc\)\.observe\(hh,\{attributes:true,attributeFilter:\['hidden'\]\}\)/);
});

test('Medya listesi: pencere daralınca odaklı satır gizlenmez', () => {
  const li = () => ({ hidden: false, contains(x) { return x === this; }, querySelector: () => null }), l = Array.from({ length: 6 }, li);
  const kur = (odak) => { const c = { SAF, MEDYA_ILK: 4, MEDYA_ILK_DAR: 2, DAR: { matches: true }, T: (a) => a, d: { activeElement: odak, getElementById: () => ({ hidden: false }) } };
    vm.createContext(c); vm.runInContext(govde(LI, 'function medyaIlk(') + govde(LI, 'function tumuYaz('), c); c.tumuYaz({ id: 'li-mk-liste', children: l }, 'li-mk-tumu', false); return l.map((x) => x.hidden); };
  assert.deepEqual(kur(l[3]), Array(6).fill(false));
  assert.deepEqual(kur(l[0]), [false, false, true, true, true, true]);
});

test('Yazdırma: birincil düğme yapışma kuralıyla aynı önekte static (eksik önek ezilirdi)', () => {
  const b = CSS.slice(CSS.lastIndexOf('@media print{')); assert.ok(b.includes(YAPISIK + '{position:static}'));
});
