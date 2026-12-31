// node --test src/studyo-dalga1e.test.mjs — 30.12 LinkedIn dalga1e: ≤1023'te sonuç hazırken konu formu tek satır ("Konu ve ayarlar").
// Yeni üretim, geçmişten ve son taslaktan dönüş kapalı başlar; hata ve üretim sürerken form açık; hak duvarı li2ux8'deki gibi; geniş ekran aynı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), LC = oku('assets/studyo-linkedin.css'), K = oku('assets/studyo-kabuk.js');
const SAYFA = [['TR', oku('index.html')], ['EN', oku('en/index.html')]];
const govde = (ad) => { const i = LI.indexOf('\nfunction ' + ad + '('), j = LI.indexOf('\n}\n', i); assert.ok(i >= 0 && j > i, ad); return LI.slice(i, j + 2); };
const SAF = { konuSatir: (k, en) => (k ? (en ? 'Your topic: ' : 'Konun duruyor: ') + k : (en ? 'Your topic form is right here.' : 'Konu formu burada duruyor.')) };

function sayfa(en, deger, gorunum = 'bos') {
  const gozcu = [], dis = {}, D = { activeElement: null, querySelector: () => null, addEventListener(t, f, y) { (dis[t] = dis[t] || []).push(f); if (y) f.yakala = y; } };
  const oge = (ek) => Object.assign({ a: {}, d: {}, c: [], hidden: false, value: '', textContent: '', setAttribute(k, v) { this.a[k] = v; }, getAttribute(k) { return k in this.a ? this.a[k] : null; },
    hasAttribute(k) { return k in this.a; }, removeAttribute(k) { delete this.a[k]; }, toggleAttribute(k) { if (k in this.a) delete this.a[k]; else this.a[k] = ''; }, appendChild(x) { this.c.push(x); }, querySelector: () => null, insertBefore(x) { this.c.push(x); }, contains(x) { return x === this || this.c.some((y) => y.contains(x)); },
    addEventListener(t, f, y) { (this.d[t] = this.d[t] || []).push([f, y]); }, olay(t, e) { (this.d[t] || []).forEach(([f]) => f(e || {})); }, focus() { D.activeElement = this; }, getClientRects() { return this.kutusuz ? [] : [1]; } }, ek);
  class MO { constructor(f) { this.f = f; } observe(o, s) { gozcu.push([o, this.f, s]); } }
  const tetik = (o) => gozcu.filter((x) => x[0] === o).forEach((x) => x[1]());
  D.body = oge();
  const bas = oge(), db = oge(), gm = oge({ matches: false }), form = oge({ querySelector: (x) => (x === '.st-sayfa-bas' ? bas : null) }), du = oge({ hidden: true }), ko = oge({ value: deger }), sy = oge(), an = oge({ hidden: true });
  let uy = null; const ub = oge();
  let bekle = false; const sira = [];
  const o = oge(); o.a['data-gorunum'] = gorunum;
  vm.runInNewContext(govde('formKatla') + '\nformKatla();', { $: (x) => ({ '#form': form, '#d-duvar': du, '#konu': ko, '#konu-sayac': sy, '#duvar-baslik': db, '.st-onizle': o, '#aktarim-not': an, '#st-kota-uyari': uy, '#st-kota-uyari-b': uy && ub })[x] || null, SAF, EN: en, T: (t, e) => (en ? e : t), d: D,
    window: { MutationObserver: MO, matchMedia: () => gm, scrollTo() {} }, MutationObserver: MO, setTimeout: (f) => { if (bekle) sira.push(f); else f(); }, el: (t, c) => oge({ t, className: c }), simge: () => oge(), telKur: () => null, bekleYaz: () => {} });
  const satir = bas.c[0];
  return { D, get sn() { return bas.c[1] || { hidden: true }; }, du,
    /* kabuk: önce studyo:hak, aynı görevde uyarı kurulur ya da gizlenir; setTimeout burada elle akar */
    hak(hata, baslik) { sira.length = 0; bekle = true; (dis['studyo:hak'] || []).forEach((f) => f()); if (hata && !uy) uy = oge({ hidden: true }); if (uy) { uy.hidden = !hata; ub.textContent = baslik || ''; tetik(uy); } bekle = false; sira.splice(0).forEach((f) => f()); },
    form, ko, o, db, gm, an, bas, me: satir.c[0], dg: satir.c[1], acik: () => form.hasAttribute('data-sonuc-acik'),
    /* kabuk goster(): görünüm eşzamanlı yazılır, gözlemci sonra çalışır */
    git(v) { o.a['data-gorunum'] = v; const h = du.hidden; du.hidden = v !== 'duvar'; if (h !== du.hidden) tetik(du); tetik(o); },
    not() { an.hidden = false; tetik(an); }, tikla(id) { dis.click.forEach((f) => f({ target: { closest: (s) => (s.split(',').includes(id) ? {} : null) } })); }, dis };
}

test('1) sonuç hazırken form kapalı: satırda konu ve "Konu ve ayarlar"; duvar açıklaması bağlanmaz (TR + EN)', () => {
  for (const [en, satir, ac, gizle] of [[false, 'Konu: İlk stajyer', 'Konu ve ayarlar', 'Formu gizle'], [true, 'Topic: İlk stajyer', 'Topic & settings', 'Hide form']]) {
    const x = sayfa(en, ' İlk\n stajyer '); x.git('sonuc');
    assert.deepEqual([x.acik(), x.me.textContent, x.dg.c[1].textContent, x.dg.a['aria-expanded'], x.dg.hasAttribute('aria-describedby'), x.dg.a['aria-controls']], [false, satir, ac, 'false', false, 'form']);
    x.dg.olay('click'); assert.deepEqual([x.acik(), x.dg.c[1].textContent, x.dg.a['aria-expanded']], [true, gizle, 'true']);
  }
  const b = sayfa(false, ''); b.git('sonuc'); assert.equal(b.me.textContent, 'Konu formu burada duruyor.');
});

test('2) düğme formu açar, odak konuya gider, metin aynı kalır; kapatınca odak düğmede', () => {
  const x = sayfa(false, 'Konu metni'); x.git('sonuc'); x.dg.focus();
  assert.equal(x.me.hidden, false);
  x.dg.olay('click'); assert.equal(x.me.hidden, true, 'dalga3a: form açıkken konu satırı yok'); assert.equal(x.dg.hidden, false); assert.equal(x.D.activeElement, x.ko); assert.equal(x.ko.value, 'Konu metni');
  x.dg.focus(); x.dg.olay('click'); assert.equal(x.me.hidden, false); assert.deepEqual([x.acik(), x.D.activeElement === x.dg, x.ko.value], [false, true, 'Konu metni']);
});

test('1) yeni sonuç, geçmişten ve son taslaktan dönüş kapalı başlar: cfg.goster kabuğun kaydırmasından önce kapatır', () => {
  const i = LI.indexOf('  goster:function(r,q,o){'); assert.ok(i > 0);
  assert.ok(LI.slice(i, LI.indexOf('hataSil();kartBas();', i)).includes("kf.toggleAttribute('data-sonuc-acik',!!(o&&o.geri)&&"));
  assert.match(K, /cfg\.goster\(r,q\);[\s\S]{0,400}?goster\('sonuc',true\)/, 'kabuk: önce cfg.goster, sonra görünüm ve odak');
  assert.match(K, /cfg\.goster\(r,q,\{geri:true\}\)/);
});

test('3) üretim sürerken, hatada ve vazgeçince form açık; hatadan "Son taslağa dön" kapatır', () => {
  const x = sayfa(false, 'k'); x.git('sonuc'); assert.equal(x.acik(), false);
  x.git('yuk'); assert.equal(x.acik(), true);
  x.git('hata'); assert.equal(x.acik(), true);
  x.git('sonuc'); assert.equal(x.acik(), true, 'vazgeç / e-posta doğrulama: konu alanına odak verilebilir');
  for (const id of ['#hata-son', '#duvar-son']) { x.git('yuk'); x.git('hata'); x.tikla(id); assert.equal(x.acik(), false, id); assert.equal(x.dis.click[0].yakala, true, 'yakalama evresi: kabuktan önce'); }
});

test('3) hak duvarı li2ux8 davranışını korur: "Formu göster", kendi özniteliği, duvar başlığına bağlı', () => {
  const x = sayfa(false, 'k'); x.git('sonuc'); x.git('yuk'); x.git('duvar');
  assert.deepEqual([x.dg.c[1].textContent, x.me.textContent, x.dg.a['aria-describedby']], ['Formu göster', 'Konun duruyor: k', 'duvar-baslik']);
  assert.equal(x.me.hidden, false); x.dg.olay('click'); assert.equal(x.me.hidden, true); assert.ok(x.form.hasAttribute('data-form-acik')); assert.notEqual(x.D.activeElement, x.ko, 'duvarda alanlar kilitli: odak taşınmaz');
  x.tikla('#duvar-son'); x.git('sonuc'); assert.deepEqual([x.form.hasAttribute('data-form-acik'), x.acik(), x.dg.c[1].textContent], [false, false, 'Konu ve ayarlar']);
});

test('2) "Konuyu değiştir", alana odak ve yeni not formu açar; satırın düğmesi ya da başka görünüm açmaz', () => {
  let x = sayfa(false, 'k'); x.git('sonuc'); x.tikla('#yeni-taslak'); assert.deepEqual([x.acik(), x.dg.a['aria-expanded']], [true, 'true']);
  x = sayfa(false, 'k'); x.git('sonuc'); x.form.olay('focusin', { target: x.dg }); assert.equal(x.acik(), false); x.form.olay('focusin', { target: x.ko }); assert.equal(x.acik(), true);
  x = sayfa(false, 'k'); x.form.olay('focusin', { target: x.ko }); assert.equal(x.acik(), false);
  x.git('sonuc'); x.not(); assert.equal(x.acik(), true, 'formdaki not kapalı formda kaybolmaz');
});

test('inceleme O1: plan bilgisi alınamayınca kapalı formda satırın altında kısa durum; form açılınca, düzelince ve duvarda yok (TR + EN)', () => {
  for (const [en, bas, metin] of [[false, 'Plan bilgisi alınamadı', 'Plan bilgisi alınamadı. “Konu ve ayarlar”ı açıp yeniden dene.'], [true, 'We couldn’t check your plan', 'We couldn’t check your plan. Open “Topic & settings” to try again.']]) {
    const x = sayfa(en, 'k'); x.git('sonuc'); assert.equal(x.sn.hidden, true);
    x.hak(true, bas); assert.deepEqual([x.sn.hidden, x.sn.textContent, x.dg.a['aria-describedby'], x.sn.id, x.acik()], [false, metin, 'li-konu-not', 'li-konu-not', false]);
    x.dg.olay('click'); assert.deepEqual([x.sn.hidden, x.dg.hasAttribute('aria-describedby')], [true, false], 'uyarının kendisi formda görünür');
    x.dg.olay('click'); assert.equal(x.sn.hidden, false); x.hak(false); assert.deepEqual([x.sn.hidden, x.dg.hasAttribute('aria-describedby')], [true, false]);
    x.hak(true, bas); x.git('duvar'); assert.deepEqual([x.sn.hidden, x.dg.a['aria-describedby']], [true, 'duvar-baslik']);
  }
  const y = sayfa(false, 'k'); y.hak(true, 'Bağlantı yok'); y.git('sonuc'); assert.equal(y.sn.textContent, 'Bağlantı yok. “Konu ve ayarlar”ı açıp yeniden dene.', 'hata sonuçtan önce geldiyse de');
});

test('inceleme O2: geç gelen taslak, alanda yazan kullanıcının formunu kapatmaz; yeni üretim her zaman kapatır', () => {
  const k = LI.slice(LI.indexOf('/* dalga1e: ≤1023'), LI.indexOf('st.i=0;st.acik=false;geriHepsiKapat()')); assert.ok(k.length > 50 && k.length < 900);
  const kos = (geri, odak) => { const ko = {}, dg = {}, disari = {}, b = { contains: (x) => x === dg }, a = {}; const f = { contains: (x) => x === ko || x === dg, querySelector: () => b, toggleAttribute: (n, v) => { a[n] = v; }, setAttribute: (n) => { a[n] = true; }, removeAttribute: (n) => { a[n] = false; } };
    vm.runInNewContext(k, { $: () => f, o: geri ? { geri: true } : undefined, d: { activeElement: { ko, dg, disari }[odak] } }); return a['data-sonuc-acik']; };
  assert.deepEqual([kos(true, 'ko'), kos(true, 'dg'), kos(true, 'disari'), kos(false, 'ko')], [true, false, false, false]);
});

test('inceleme D4: görünen notun metni değişince de form açılır', () => {
  assert.match(govde('formKatla'), /observe\(an,\{attributes:true,attributeFilter:\['hidden'\],childList:true\}\)/);
});

test('ekran 1024’ü geçince satırdaki odak konuya geçer', () => {
  const x = sayfa(false, 'k'); x.git('sonuc'); x.dg.focus(); x.dg.olay('focus'); x.dg.kutusuz = true; x.gm.olay('change'); assert.equal(x.D.activeElement, x.ko);
});

test('CSS: kapanma yalnız ≤1023 + sonuç görünümü + satır varken; geniş ekran kuralı yok', () => {
  const i = LC.indexOf('dalga1e'); assert.ok(i > 0); const b = LC.slice(i, LC.indexOf('/* ================= tas3 · Sahne önde')), g = b.split('\n').filter((l) => l.includes('data-sonuc-acik'));
  assert.equal(g.length, 1); for (const p of [':has(>.st-onizle[data-gorunum="sonuc"])', ':has(.li-konu-satir)', ':not([data-sonuc-acik])', 'display:none']) assert.ok(g[0].includes(p), p);
  assert.match(b, /@media \(max-width:1023px\)\{\n/); assert.ok(!/\(min-width/.test(b));
  assert.equal((LC.match(/data-sonuc-acik/g) || []).length, 1);
  assert.match(LC, /\n\.li-konu-not\{display:none\}\n/); assert.match(b, /#form \.li-konu-not:not\(\[hidden\]\)\{display:block/);
});

test('formKatla: satır içi stil ve HTML dizesi yok; ?v TR + EN tek sürüm', () => {
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\b/.test(govde('formKatla')));
  for (const [ad, s] of SAYFA) assert.deepEqual(s.match(/studyo-linkedin\.(?:css|js)\?v=\w+/g), ['studyo-linkedin.css?v=f72', 'studyo-linkedin.js?v=f69'], ad);
});
