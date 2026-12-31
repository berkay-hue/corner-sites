// node --test src/studyo-li2ux8.test.mjs — 29.12 LinkedIn li2ux8 (li2ux YOL): Ton, Marka sesi ve Örnek metin tek açılırda ("Yazının sesi"),
// kapalıyken üç değer özette; ≤1023'te hak duvarı varken form tek satır. Alan kimlikleri, istek gövdesi, duvar metinleri ve kabuk aynı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), LC = oku('assets/studyo-linkedin.css'), K = oku('assets/studyo-kabuk.js'), SES = oku('assets/smc-ses.js');
const TR = oku('index.html'), EN = oku('en/index.html'), SAYFA = [['TR', TR, false], ['EN', EN, true]];
const govde = (ad, s = LI) => { const i = s.indexOf('\nfunction ' + ad + '('), j = s.indexOf('\n}\n', i); assert.ok(i >= 0 && j > i, ad); return s.slice(i, j + 2); };
const acilir = (s) => { const i = s.indexOf('<details class="st-acilir" id="stil-acilir">'); assert.ok(i > 0); return s.slice(i, s.indexOf('</details>', i)); };
const saf = (ad) => { const i = LI.indexOf('  function ' + ad + '('); assert.ok(i > 0, ad); return LI.slice(i, LI.indexOf('\n', LI.indexOf(ad === 'sesOzetAd' ? "'hazir:'" : 'return', i))); };
const SAF = vm.runInNewContext('(function(){' + saf('sesOzetAd') + '\n' + saf('konuSatir') + '\nreturn {sesOzetAd:sesOzetAd,konuSatir:konuSatir}})()');

/* küçük DOM: öğe + öznitelik + olay + gözlemci */
function dom() {
  const gozcu = [], D = { activeElement: null, querySelector: () => null, addEventListener() {} };
  const oge = (ek) => Object.assign({ a: {}, d: {}, c: [], hidden: false, value: '', textContent: '', setAttribute(k, v) { this.a[k] = v; }, hasAttribute(k) { return k in this.a; },
    removeAttribute(k) { delete this.a[k]; }, toggleAttribute(k) { if (k in this.a) delete this.a[k]; else this.a[k] = ''; }, appendChild(x) { this.c.push(x); }, getAttribute(k) { return k in this.a ? this.a[k] : null; }, querySelector: () => null, insertBefore(x) { this.c.push(x); }, contains(x) { return x === this || this.c.includes(x); },
    addEventListener(t, f) { (this.d[t] = this.d[t] || []).push(f); }, olay(t) { (this.d[t] || []).forEach((f) => f()); }, focus() { D.activeElement = this; }, getClientRects() { return this.kutusuz ? [] : [1]; }, closest: () => null }, ek);
  class MO { constructor(f) { this.f = f; } observe(o, s) { gozcu.push([o, this.f, s]); } }
  D.body = oge();
  return { oge, D, MO, gozcu, tetik: (o) => gozcu.filter((x) => x[0] === o).forEach((x) => x[1]()) };
}

test('1.1) Ton, Marka sesi ve Örnek metin yalnız "Yazının sesi" açılırında; alan ad ve kimlikleri aynı (TR + EN)', () => {
  for (const [ad, s] of SAYFA) {
    const g = acilir(s), sira = ['name="tone"', 'id="ses-satir"', 'id="stil-ses"', 'id="stil" name="style"'].map((x) => g.indexOf(x));
    assert.ok(sira.every((x) => x > 0), ad + ' ' + sira); assert.deepEqual([...sira].sort((a, b) => a - b), sira, ad + ': Ton, Marka sesi, Örnek metin');
    assert.equal((g.match(/name="tone"/g) || []).length, (s.match(/name="tone"/g) || []).length, ad);
    for (const k of ['stil-acilir', 'ses-satir', 'ses-sec', 'ses-ac', 'ses-not', 'stil', 'stil-hata', 'stil-ozet', 'hedef', 'hedef-ozet', 'konu']) assert.equal(s.split('id="' + k + '"').length, 2, ad + ' ' + k);
    const ilk = s.slice(s.indexOf('<details class="st-acilir"', s.indexOf('id="form"')), s.indexOf('id="stil-acilir"'));
    assert.ok(ilk.includes('name="sector"') && ilk.includes('id="hedef"') && !ilk.includes('name="tone"'), ad + ': ilk açılır sektör + amaç');
    assert.ok(!/<details[^>]* open/.test(ilk + g), ad + ': ikisi de kapalı başlar');
    assert.ok(!/ style="/.test(ilk + g), ad);
  }
  assert.ok(acilir(TR).includes('Yazının sesi') && acilir(EN).includes('Writing voice'));
});

test('1.1) SAF.sesOzetAd: hesap, tarayıcı profili, hazır ses; seçim yoksa boş (TR + EN)', () => {
  const o = SAF.sesOzetAd;
  assert.equal(o('hesap:', 'Hesabındaki marka sesi', false), 'hesabındaki ses'); assert.equal(o('hesap:', 'x', true), 'account voice');
  assert.equal(o('yerel:', 'Bu tarayıcıdaki profil · Kuzey  Yazılım', false), 'Kuzey Yazılım');
  assert.equal(o('yerel:', 'Bu tarayıcıdaki profil', false), 'tarayıcı profili'); assert.equal(o('yerel:', 'Profile in this browser · ', true), 'browser profile');
  assert.equal(o('hazir:teknik', ' Teknik uzman ', false), 'Teknik uzman');
  for (const v of ['yok:', 'yeni:', '', null]) assert.equal(o(v, 'Yok', false), '', String(v));
  for (const v of ['hesap:', 'yerel:', 'hazir:', 'yok:', 'yeni:']) assert.ok(SES.includes(v.slice(0, -1)), 'smc-ses.js değeri: ' + v);
});

function grup(en) {
  const { oge, D, MO, gozcu, tetik } = dom();
  const kap = { hidden: false }, sec = oge({ options: [{ textContent: 'Yok' }, { textContent: 'Teknik uzman' }, { textContent: 'Yeni marka sesi ekle…' }], selectedIndex: 0, value: 'yok:', closest: () => kap });
  const o = { '#ses-sec': sec, '#ses-ozet': oge({ hidden: true }), '#stil': oge(), '#ornek-ozet': oge({ hidden: true }), '#stil-ozet': oge(), '#ses-sec-ozet': oge(),
    '#ses-not': oge({ hidden: true, sinif: '', matches(x) { return x.split(',').includes('.' + this.sinif); }, classList: { contains: (x) => o['#ses-not'].sinif === x } }), '#stil-acilir': { open: false }, '#ses-ac': oge() };
  const pencere = oge({ MutationObserver: MO });
  vm.runInNewContext(govde('sesGrupYaz') + govde('sesNotAc') + govde('sesGrupKur') + '\nsesGrupKur();', { $: (x) => o[x] || null, SAF, EN: en, window: pencere, MutationObserver: MO });
  return { o, sec, kap, D, tetik, gozcu, pencere, sesSec(v, i) { sec.value = v; sec.selectedIndex = i; sec.olay('change'); } };
}
test('1.1) özet: seçili ses ve örnek metin yazılır, boşalınca gizlenir; "Yeni marka sesi ekle…" özeti değiştirmez', () => {
  const x = grup(false), so = x.o['#ses-ozet'], oo = x.o['#ornek-ozet'];
  assert.deepEqual([so.hidden, oo.hidden], [true, true]);
  x.sesSec('hazir:teknik', 1); assert.deepEqual([so.hidden, so.textContent], [false, ' · Teknik uzman']);
  x.sesSec('yeni:', 2); assert.deepEqual([so.hidden, so.textContent], [false, ' · Teknik uzman']);
  x.kap.hidden = true; x.sesSec('hazir:teknik', 1); assert.equal(so.hidden, true, 'marka sesi kapalıysa özet de susar'); x.kap.hidden = false;
  x.sesSec('yok:', 0); assert.deepEqual([so.hidden, so.textContent], [true, '']);
  x.o['#stil'].value = '  '; x.o['#stil'].olay('input'); assert.equal(oo.hidden, true);
  x.o['#stil'].value = 'Örnek'; x.o['#stil'].olay('input'); assert.equal(oo.hidden, false);
});
test('1.1) geçmişten dönüş: alanı kod doldurunca (olay yok) özet kabuğun özet yazımıyla ve pageshow ile doğru', () => {
  const x = grup(true); x.sec.value = 'hesap:'; x.o['#stil'].value = 'Past post';
  assert.equal(x.o['#ornek-ozet'].hidden, true);
  x.tetik(x.o['#stil-ozet']);
  assert.deepEqual([x.o['#ses-ozet'].textContent, x.o['#ornek-ozet'].hidden], [' · account voice', false]);
  x.sec.value = 'yok:'; x.o['#stil'].value = ''; x.pencere.olay('pageshow');
  assert.deepEqual([x.o['#ses-ozet'].hidden, x.o['#ornek-ozet'].hidden], [true, true]);
  for (const k of ['#ses-sec', '#ses-sec-ozet', '#stil-ozet']) { const g = x.gozcu.filter((q) => q[0] === x.o[k]); assert.equal(g.length, 1, k); assert.ok(g[0][2].childList && g[0][2].characterData, k); }
  assert.match(govde('ozetYaz', K), /\[data-ozet\]/);
});

test('1.1) hatalı alan kapalı gruptaysa grup açılır: örnek metin (kabuk) ve marka sesi (hata odağı düğmeye, uyarı odağı taşımaz)', () => {
  assert.match(K, /\$\('#stil-acilir'\)|#stil-acilir/, 'kabuk örnek metin hatasında bu kimliği açar');
  const kur = () => { const x = grup(false), n = x.o['#ses-not'], a = x.o['#stil-acilir']; return { x, n, a }; };
  let { x, n, a } = kur(); n.hidden = false; n.sinif = 'not-hata'; x.tetik(n);
  assert.equal(a.open, true); assert.equal(x.D.activeElement, x.o['#ses-ac']);
  ({ x, n, a } = kur()); x.o['#ses-ac'].kutusuz = true; n.hidden = false; n.sinif = 'not-hata'; x.tetik(n);
  assert.equal(x.D.activeElement, x.sec, 'düğme gizliyse seçim');
  ({ x, n, a } = kur()); n.hidden = false; n.sinif = 'not-uyari'; x.tetik(n);
  assert.deepEqual([a.open, x.D.activeElement], [true, null]);
  ({ x, n, a } = kur()); n.hidden = false; n.sinif = 'not-ok'; x.tetik(n); assert.equal(a.open, false, 'başarı notu grubu açmaz');
  ({ x, n, a } = kur()); a.open = true; n.hidden = false; n.sinif = 'not-hata'; x.tetik(n); assert.equal(x.D.activeElement, null, 'grup zaten açıksa odak smc-ses.js’in');
});
test('1.1) CSS: özet kesilmez, sığmazsa alt satıra iner', () => {
  const m = LC.match(/\n#stil-acilir>summary \.st-ozet\{([^}]*)\}/); assert.ok(m);
  for (const p of ['white-space:normal', 'overflow:visible', 'max-width:none', 'min-width:0']) assert.ok(m[1].includes(p), p);
});

function duvar(en, deger) {
  const { oge, D, MO, tetik } = dom();
  const bas = oge(), db = oge(), gm = oge({ matches: false }), form = oge({ querySelector: (x) => (x === '.st-sayfa-bas' ? bas : null) }), du = oge({ hidden: true }), ko = oge({ value: deger }), sy = oge();
  vm.runInNewContext(govde('formKatla') + '\nformKatla();', { $: (x) => ({ '#form': form, '#d-duvar': du, '#konu': ko, '#konu-sayac': sy, '#duvar-baslik': db })[x] || null, SAF, EN: en, T: (t, e) => (en ? e : t), d: D, window: { MutationObserver: MO, matchMedia: (q) => (gm.q = q, gm) }, MutationObserver: MO, setTimeout: (f) => f(), el: (t, c) => oge({ t, className: c }), simge: () => oge(), telKur: () => null });
  const satir = bas.c[0];
  return { bas, db, gm, form, ko, D, satir, me: satir.c[0], dg: satir.c[1], ac(h) { du.hidden = !h; tetik(du); }, sayac() { tetik(sy); } };
}
test('7.1) satır konuyu söyler, düğme formu açar kapar (TR + EN)', () => {
  const x = duvar(false, ' Sepet  terkini\nazalt '); x.ac(true);
  assert.equal(x.bas.c.length, 1); assert.equal(x.me.textContent, 'Konun duruyor: Sepet terkini azalt');
  assert.deepEqual([x.dg.t, x.dg.type, x.dg.a['aria-controls'], x.dg.a['aria-describedby']], ['button', 'button', 'form', 'duvar-baslik']);
  assert.ok(x.dg.className.split(' ').includes('btn') && !/birincil|amber/.test(x.dg.className));
  assert.deepEqual([x.dg.c[1].textContent, x.dg.a['aria-expanded']], ['Formu göster', 'false']);
  x.dg.olay('click'); assert.ok(x.form.hasAttribute('data-form-acik')); assert.deepEqual([x.dg.c[1].textContent, x.dg.a['aria-expanded']], ['Formu gizle', 'true']);
  x.dg.olay('click'); assert.ok(!x.form.hasAttribute('data-form-acik'));
  assert.deepEqual([duvar(false, '').me.textContent, duvar(true, '').me.textContent, duvar(true, 'Cart').me.textContent], ['Konu formu burada duruyor.', 'Your topic form is right here.', 'Your topic: Cart']);
  assert.equal(duvar(true, '').dg.c[1].textContent, 'Show form');
});
test('7.1) duvar kalkınca form açılır, konu aynen durur, odak satırdaysa konuya geçer; kodla yazılan konu satırda yenilenir', () => {
  const x = duvar(false, 'Konu'); x.ac(true); x.dg.olay('click'); x.dg.focus(); x.ac(false);
  assert.ok(!x.form.hasAttribute('data-form-acik')); assert.equal(x.D.activeElement, x.ko); assert.equal(x.ko.value, 'Konu');
  const y = duvar(false, 'Eski'), baska = {}; y.ac(true); y.ko.value = 'Yeni'; y.sayac(); assert.equal(y.me.textContent, 'Konun duruyor: Yeni');
  y.D.activeElement = baska; y.ac(false); assert.equal(y.D.activeElement, baska);
});
test('7.1) ekran 1024’ü geçince satır kalkar: düğmedeki odak duvar başlığına geçer (tarayıcı odağı olaydan önce de sonra da bıraksa); kullanıcı çıktıysa dokunulmaz', () => {
  const kur = () => { const x = duvar(false, 'Konu'); x.ac(true); x.dg.focus(); x.dg.olay('focus'); return x; };
  let x = kur(); assert.equal(x.gm.q, '(min-width:1024px)');
  x.gm.olay('change'); assert.equal(x.D.activeElement, x.dg, 'satır görünürken odak yerinde');
  x.dg.kutusuz = true; x.gm.olay('change'); assert.equal(x.D.activeElement, x.db, 'olay önce');
  x = kur(); x.dg.kutusuz = true; x.D.activeElement = x.D.body; x.dg.olay('blur'); assert.equal(x.D.activeElement, x.db, 'odak önce düştü');
  x = kur(); x.D.activeElement = x.D.body; x.dg.olay('blur'); x.dg.kutusuz = true; x.gm.olay('change'); assert.equal(x.D.activeElement, x.D.body, 'kullanıcı kendisi çıktı');
  x = kur(); x.dg.olay('blur'); x.dg.kutusuz = true; x.D.activeElement = x.D.body; x.gm.olay('change'); assert.equal(x.D.activeElement, x.db, 'pencere değişti, odak düğmede kaldı');
  x = duvar(false, 'Konu'); x.ac(true); x.D.activeElement = x.dg; x.dg.kutusuz = true; x.gm.olay('change'); assert.equal(x.D.activeElement, x.db, 'pencere odaksız: focus olayı yok');
  x = kur(); x.dg.kutusuz = true; x.D.activeElement = x.ko; x.gm.olay('change'); assert.equal(x.D.activeElement, x.ko);
});
test('7.1) CSS: duvar gelince sayfa başa kayar (konu satırı üst çubuğun altında kalmaz), yalnız ≤1023, ≥640 yükseklik ve form kapalıyken', () => {
  assert.ok(LC.includes('@media (max-width:1023px) and (min-height:640px){\n  .st-izgara>#form:has(.li-konu-satir):not([data-form-acik])~.st-onizle #duvar-baslik{scroll-margin-top:100vh}\n}'));
});
test('7.1) satır, kabuğun duvarda inert yapmadığı tek form parçasında; metin ve düğme kalıbı Görsel ile aynı', () => {
  assert.match(govde('formDuvar', K), /st-sayfa-bas/);
  for (const [ad, s] of SAYFA) { const f = s.slice(s.indexOf('id="form"')); assert.ok(f.indexOf('st-sayfa-bas') > 0 && f.indexOf('st-sayfa-bas') < f.indexOf('id="konu"'), ad); assert.equal(s.split('id="duvar-baslik"').length, 2, ad); }
  const MD = oku('assets/studyo-medya.js');
  for (const m of ['Konun duruyor: ', 'Your topic: ', 'Konu formu burada duruyor.', 'Your topic form is right here.', "'Formu göster','Show form'", "'Formu gizle','Hide form'"]) assert.ok(LI.includes(m) && MD.replace(/"/g, "'").includes(m.replace(/"/g, "'")), m);
});
test('7.1) CSS: form yalnız ≤1023 + duvar + satır varken + kapalıyken gizli; geniş ekranda satır yok; düğme 44 px', () => {
  const i = LC.indexOf('.li-konu-satir{display:none}'), b = LC.slice(i, LC.indexOf('/* ================= tas3 · Sahne önde')); assert.ok(i > 0);
  assert.ok(b.startsWith('.li-konu-satir{display:none}\n@media (max-width:1023px){\n'));
  const g = b.split('\n').filter((l) => l.includes(':not(.st-sayfa-bas){display:none}')); assert.equal(g.length, 1);
  for (const p of [':has(>.st-onizle>#d-duvar:not([hidden]))', ':has(.li-konu-satir)', ':not([data-form-acik])']) assert.ok(g[0].includes(p), p);
  assert.match(b, /\.li-konu-ac\{[^}]*min-height:var\(--dokunma\)/);
});
test('kurulum: iki iş de kur() içinde, l10Kur’dan sonra, birer kez; satır içi stil ve HTML dizesi yok', () => {
  assert.match(govde('kur'), /l10Kur\(\);sesGrupKur\(\);formKatla\(\);/);
  for (const f of ['sesGrupYaz', 'sesNotAc', 'sesGrupKur', 'formKatla']) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\b/.test(govde(f)), f);
});
test('?v: studyo-linkedin.css f64, .js f59 (TR + EN tek sürüm, eskisi yok)', () => {
  for (const [ad, s] of SAYFA) { assert.deepEqual(s.match(/studyo-linkedin\.(?:css|js)\?v=\w+/g), ['studyo-linkedin.css?v=f71', 'studyo-linkedin.js?v=f68'], ad); }
});
