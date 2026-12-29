// node --test src/smc-editor-ux7-istemci.test.mjs — Editör UX adım 7 (YOL E7) istemci testleri.
// 1) editor-ses f3 acilirKur: denetçideki yerel <select>'lerin yerine kit 1.3.1 açılır listesi; select sözleşmesi (value, change),
//    erişilebilirlik öznitelikleri, gruplu liste, odak dönüşü, kit yokken yedek davranış. Kaynakta yerel <select> kalmadı.
// 2) editor-iz f2 metinSerit (saf): 0/1/3 metin, çakışmada alt satır, en çok 3 satır, toplam süreye kırpma, şerit DOM'u.
// 3) editor.js f43 güvenli alan kılavuzu: yalnız 9:16 + klip varken, odak/fare/dokunma bağları, TR/EN metinler.
// 4) editor-e6.css f8 E7 bölümü dosya sonunda; ≤320 px kuralı, hareket azaltma ve zorunlu renkler. Sayfalar: kit 1.3.1 + ?v.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const SES = req(fileURLToPath(new URL('assets/editor-ses.js', kok)));
const C = req(fileURLToPath(new URL('assets/editor-cizelge.js', kok)));
const I = req(fileURLToPath(new URL('assets/editor-iz.js', kok)));
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const SES_KOD = yorumsuz(oku('assets/editor-ses.js'));
const IZ_KOD = yorumsuz(oku('assets/editor-iz.js'));
const ED_KOD = yorumsuz(oku('assets/editor.js'));
const CSS = oku('assets/editor-e6.css');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

/* sahte DOM (smc-editor-ux4 kalıbı; contains/closest eklendi) */
class El {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ''; this._t = ''; this.hidden = false; this.parentNode = null; this.id = ''; this._l = {}; this._doc = doc; this.disabled = false; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
  closest(sec) { const s = sec.replace(/^\./, ''); let n = this; while (n && n.className !== undefined) { if (String(n.className).split(/\s+/).includes(s)) return n; n = n.parentNode; } return null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }
  removeEventListener() {}
  dispatchEvent(e) { if (!e.target) e.target = this; (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); if (e.bubbles !== false && this.parentNode) this.parentNode.dispatchEvent(e); return true; }
  click() { if (!this.disabled) this.dispatchEvent({ type: 'click', stopPropagation() {} }); }
  focus() { if (this._doc && !this.disabled) this._doc.activeElement = this; }
  tum(sinif) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.className && String(c.className).split(/\s+/).includes(sinif)) o.push(c); gez(c); }); gez(this); return o; }
  tumEtiket(t) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.tagName === t.toUpperCase()) o.push(c); gez(c); }); gez(this); return o; }
}
function belge() {
  const d = {};
  d.createElement = (t) => new El(t, d);
  d.body = new El('body', d); d.activeElement = d.body;
  d.getElementById = () => null; d.querySelector = () => null;
  return d;
}
const LISTE = [['', 'Müzik yok'], ['kahve', 'Lo-fi Kahve'], ['ufuk', 'Ambient Ufuk']];
function liste(ck) {
  const d = belge(), s = SES.acilirKur(d, 'ed-e2-muzik', ck, 'Arka plan müziği');
  d.body.appendChild(s.dom); s.kur(LISTE);
  const olay = []; s.addEventListener('change', (e) => olay.push(s.value + '|' + (e && e.target === s)));
  return { d, s, olay, oge: () => s.panel.tum('ck-acilir__oge') };
}

/* ---------- 1) açılır liste ---------- */
test('E7 acilirKur: kit sözleşmesi (data-ck-acilir + data-ck-acilir-liste, .ck-acilir__panel/__oge), etiket "etiket değer"', () => {
  const { s } = liste(null);
  const b = s.dugme, p = s.panel;
  assert.equal(b.tagName, 'BUTTON'); assert.equal(b.getAttribute('type'), 'button');
  assert.equal(b.id, 'ed-e2-muzik'); assert.equal(s.id, 'ed-e2-muzik');
  assert.equal(b.getAttribute('data-ck-acilir'), ''); assert.equal(b.getAttribute('data-ck-acilir-liste'), '');
  assert.equal(b.getAttribute('aria-controls'), 'ed-e2-muzik-p'); assert.equal(b.getAttribute('aria-expanded'), 'false');
  assert.equal(b.getAttribute('aria-labelledby'), 'ed-e2-muzik-e ed-e2-muzik-d');
  assert.match(b.className, /\bbtn\b/); assert.match(b.className, /\bbtn-cizgi\b/);
  assert.doesNotMatch(b.className, /btn-birincil|data-ck-birincil/);
  assert.equal(b.getAttribute('data-ck-birincil'), null, 'amber yalnız tek birincil düğmede');
  assert.match(s.dom.className, /\bck-acilir\b/);
  assert.match(p.className, /\bck-acilir__panel\b/); assert.equal(p.id, 'ed-e2-muzik-p'); assert.equal(p.hidden, true);
  const ul = p.tumEtiket('ul'); assert.equal(ul.length, 1); assert.equal(ul[0].getAttribute('aria-label'), 'Arka plan müziği');
  const o = p.tum('ck-acilir__oge');
  assert.deepEqual(o.map((x) => x.getAttribute('data-deger')), ['', 'kahve', 'ufuk']);
  assert.ok(o.every((x) => x.tagName === 'BUTTON' && x.getAttribute('type') === 'button'));
  assert.equal(b.tum('ed-e2-acilir-m')[0].id, 'ed-e2-muzik-d');
  assert.equal(b.tum('ed-e2-acilir-ok')[0].getAttribute('aria-hidden'), 'true');
});

test('E7 acilirKur: select sözleşmesi — doldurunca ilk öğe; value yaz/oku; olmayan değer boş; change yalnız değişince ve tek kez', () => {
  const { s, olay, oge } = liste(null);
  assert.equal(s.value, '');
  assert.equal(s.dugme.textContent, 'Müzik yok');
  assert.deepEqual(oge().map((x) => x.getAttribute('aria-current')), ['true', null, null]);
  assert.ok(oge().every((x) => x.getAttribute('aria-pressed') === null), 'tekli seçim: geçiş düğmesi gibi okunmaz');
  s.value = 'ufuk';
  assert.equal(s.value, 'ufuk'); assert.equal(s.dugme.textContent, 'Ambient Ufuk');
  assert.deepEqual(oge().map((x) => x.getAttribute('aria-current')), [null, null, 'true']);
  assert.deepEqual(olay, [], 'programla yazmak change tetiklemez (select gibi)');
  s.value = 'yok-boyle'; assert.equal(s.value, ''); s.value = null; assert.equal(s.value, '');
  oge()[1].click();
  assert.deepEqual(olay, ['kahve|true']);
  oge()[1].click();
  assert.deepEqual(olay, ['kahve|true'], 'aynı değer yeniden seçilince change gelmez');
  oge()[0].click();
  assert.deepEqual(olay, ['kahve|true', '|true']);
});

test('E7 acilirKur: seçimden sonra odak tetikleyiciye döner; kit yokken yedek aç/kapa ve Esc', () => {
  const { d, s, oge } = liste(null);
  s.dugme.click();
  assert.equal(s.panel.hidden, false); assert.equal(s.dugme.getAttribute('aria-expanded'), 'true');
  oge()[2].focus(); oge()[2].click();
  assert.equal(s.panel.hidden, true); assert.equal(s.dugme.getAttribute('aria-expanded'), 'false');
  assert.equal(d.activeElement, s.dugme);
  s.dugme.click(); oge()[0].focus();
  s.dom.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(s.panel.hidden, true); assert.equal(d.activeElement, s.dugme);
});

test('E7 acilirKur (inceleme): klavyeyle açılınca odak seçili öğede; fareyle açılınca tetikleyicide kalır; ↓ kitten sonra seçiliye', () => {
  const { d, s, oge } = liste(null);
  s.value = 'ufuk'; s.dugme.focus();
  s.dugme.dispatchEvent({ type: 'click', detail: 0, stopPropagation() {} });
  assert.equal(s.panel.hidden, false);
  assert.equal(d.activeElement, oge()[2], 'yerel select gibi seçili öğede açılır');
  s.dugme.click(); s.dugme.focus();
  s.dugme.dispatchEvent({ type: 'click', detail: 1, stopPropagation() {} });
  assert.equal(s.panel.hidden, false); assert.equal(d.activeElement, s.dugme, 'fareyle disclosure: odak tetikleyicide');
  assert.match(SES_KOD, /e\.key==='ArrowDown'&&yeniAcik&&!p\.hidden/);
  assert.match(SES_KOD, /e\.detail===0/);
});

test('E7 acilirKur (inceleme): panelde harfle atlama (Türkçe küçük harf), boşluk/kısayol yok sayılır', () => {
  const { d, s, oge } = liste(null);
  s.dugme.click(); oge()[0].focus();
  const tus = (key, ek) => { let dur = false; s.panel.dispatchEvent({ type: 'keydown', key, preventDefault() { dur = true; }, ...ek }); return dur; };
  assert.equal(tus('a'), true); assert.equal(d.activeElement, oge()[2]);
  assert.equal(tus(' '), false); assert.equal(d.activeElement, oge()[2]);
  assert.equal(tus('l', { ctrlKey: true }), false); assert.equal(d.activeElement, oge()[2]);
  const b = liste(null); b.s.dugme.click(); b.oge()[2].focus();
  b.s.panel.dispatchEvent({ type: 'keydown', key: 'M', preventDefault() {} });
  assert.equal(b.d.activeElement, b.oge()[0], 'baştan sarar, büyük harf de eşleşir');
});

test('E7 acilirKur: kit varsa davranış kite bırakılır (ck.baslat kapla çağrılır, yedek dinleyici yok)', () => {
  const cagri = [];
  const { s } = liste({ baslat: (k) => cagri.push(k) });
  assert.equal(cagri.length, 1); assert.equal(cagri[0], s.dom);
  s.dugme.click();
  assert.equal(s.panel.hidden, true, 'kit sahte: açma kitte, yedek açmamalı');
});

test('E7 acilirKur: gruplu liste (ses) başlık + ayraç + aria-labelledby; yeniden doldurmada odak listede kalır', () => {
  const d = belge(), s = SES.acilirKur(d, 'ed-e2-ses', null, 'Ses seç');
  d.body.appendChild(s.dom);
  s.kur([{ baslik: 'Kadın sesleri', ogeler: [['derya', 'Derya'], ['duygu', 'Duygu']] }, { baslik: 'Erkek sesleri', ogeler: [['adam', 'Adam']] }]);
  const p = s.panel;
  assert.equal(p.tum('ck-acilir__ayrac').length, 1, 'iki grup arasında tek ayraç');
  const bas = p.tum('ed-e2-acilir-g');
  assert.deepEqual(bas.map((x) => [x.id, x.textContent]), [['ed-e2-ses-g0', 'Kadın sesleri'], ['ed-e2-ses-g1', 'Erkek sesleri']]);
  assert.deepEqual(p.tumEtiket('ul').map((x) => x.getAttribute('aria-labelledby')), ['ed-e2-ses-g0', 'ed-e2-ses-g1']);
  assert.equal(s.value, 'derya');
  p.tum('ck-acilir__oge')[2].focus();
  s.kur([{ baslik: 'Kadın sesleri', ogeler: [['hope', 'Hope']] }]);
  assert.equal(s.value, 'hope');
  assert.equal(d.activeElement, p.tum('ck-acilir__oge')[0], 'liste içindeyken yeniden kurulunca odak kaybolmaz');
  s.kur([]);
  assert.equal(s.value, ''); assert.equal(s.dugme.textContent, '—');
});

test('E7 editor-ses: denetçide yerel <select> yok; dört alan acilirKur ile; yer hesabı CSS değişkeniyle (satır içi stil yok)', () => {
  assert.doesNotMatch(SES_KOD, /createElement\(\s*['"]select['"]/);
  assert.doesNotMatch(SES_KOD, /el\(\s*['"]select['"]/);
  assert.doesNotMatch(SES_KOD, /el\(\s*['"]option['"]/);
  for (const id of ['ed-e2-muzik', 'ed-e2-ses', 'ed-e2-konum', 'ed-e2-gecis']) assert.ok(SES_KOD.includes("'" + id + "'"), id);
  assert.doesNotMatch(SES_KOD, /innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)[a-z]+\s*=/i);
  assert.match(SES_KOD, /setProperty\('--ed-ap-max'/);
  assert.match(SES_KOD, /ed-e2-acilir-p--ust/);
  assert.equal(typeof SES.acilirKur, 'function');
});

/* ---------- 2) metin şeridi ---------- */
const v = (bas, bit) => ({ kaynak: 'varlik:1', tur: 'video', bas, bit, sure: 60 });
const DUZEN = () => C.izDuzen([v(0, 4), v(0, 4), v(0, 3)], 40); // 11 sn, 440 px

test('E7 metinSerit: 0 metin / klip yok / geçersiz girişte boş', () => {
  assert.deepEqual(I.metinSerit(DUZEN(), [], C), []);
  assert.deepEqual(I.metinSerit([], [{ bas: 0, sure: 2 }], C), []);
  assert.deepEqual(I.metinSerit(DUZEN(), null, C), []);
  assert.deepEqual(I.metinSerit(DUZEN(), [{ bas: 0, sure: 2 }], null), []);
});

test('E7 metinSerit: 1 metin — başlangıç/bitiş çizelge konumu, satır 0', () => {
  assert.deepEqual(I.metinSerit(DUZEN(), [{ metin: 'a', bas: 0.5, sure: 3 }], C), [{ i: 0, x: 20, w: 120, sira: 0 }]);
});

test('E7 metinSerit: 3 metin — çakışan alt satıra, boşalan satır yeniden kullanılır, sonuç metin sırasıyla', () => {
  const r = I.metinSerit(DUZEN(), [{ bas: 7, sure: 4 }, { bas: 0.5, sure: 3 }, { bas: 2, sure: 3 }], C);
  assert.deepEqual(r, [{ i: 0, x: 280, w: 160, sira: 0 }, { i: 1, x: 20, w: 120, sira: 0 }, { i: 2, x: 80, w: 120, sira: 1 }]);
});

test('E7 metinSerit: toplam süreye kırpma, dışarıdaki/sıfır süreli atlanır, en dar 6 px, en çok 3 satır', () => {
  const d = DUZEN();
  assert.deepEqual(I.metinSerit(d, [{ bas: 10, sure: 5 }], C), [{ i: 0, x: 400, w: 40, sira: 0 }]);
  assert.deepEqual(I.metinSerit(d, [{ bas: 11, sure: 2 }, { bas: 3, sure: 0 }, { bas: 'x', sure: 2 }], C), []);
  assert.equal(I.metinSerit(d, [{ bas: 1, sure: 0.01 }], C)[0].w, 6);
  const dort = I.metinSerit(d, [0, 0.1, 0.2, 0.3].map((b) => ({ bas: b, sure: 5 })), C);
  assert.deepEqual(dort.map((x) => x.sira), [0, 1, 2, 3], '4. metin taşma satırına iner, 1. satırın üstüne binmez');
  assert.equal(dort[3].fazla, undefined, 'tek taşan metin kendi adıyla');
  assert.equal(I.SERIT_SIRA, 3);
});

test('E7 metinSerit (inceleme): taşma satırında çakışanlar tek "+n" parçası; hiçbir parça üst üste binmez', () => {
  const d = DUZEN();
  const r = I.metinSerit(d, [0, 0.1, 0.2, 0.3, 0.4, 8].map((b) => ({ bas: b, sure: 5 })), C);
  assert.deepEqual(r, [{ i: 0, x: 0, w: 200, sira: 0 }, { i: 1, x: 4, w: 200, sira: 1 }, { i: 2, x: 8, w: 200, sira: 2 },
    { i: 3, x: 12, w: 204, sira: 3, fazla: 2 }, { i: 5, x: 320, w: 120, sira: 0 }]);
  const yirmi = I.metinSerit(d, Array.from({ length: 20 }, (_, i) => ({ bas: i * 0.05, sure: 3 })), C);
  for (const a of yirmi) for (const b of yirmi) if (a !== b && a.sira === b.sira) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x, 'üst üste binme');
  assert.ok(Math.max(...yirmi.map((x) => x.sira)) <= I.SERIT_SIRA, 'en çok 4 satır');
  assert.match(IZ_KOD, /'\+'\+x\.fazla/);
  assert.match(IZ_KOD, /classList\.toggle\('iz-metin-b--fazla'/);
});

test('E7 editor-iz: şerit salt görünür (aria-hidden, sürükleme yok), CSS değişkeniyle konum; şema değişmez', () => {
  assert.match(IZ_KOD, /'iz-metin'/);
  assert.match(IZ_KOD, /'aria-hidden'\s*,\s*'true'|'aria-hidden':'true'/);
  assert.match(IZ_KOD, /setProperty\('--iz-sira'/);
  assert.match(IZ_KOD, /setProperty\('--iz-ms'/);
  assert.doesNotMatch(IZ_KOD, /innerHTML|insertAdjacentHTML/);
  assert.match(CSS, /\.iz-metin\{[^}]*pointer-events:none/);
});

/* ---------- 3) güvenli alan kılavuzu ---------- */
test('E7 editor.js: kılavuz yalnız 9:16 ve klip varken; konum segmentine odak/fare/dokunma bağları; aria-describedby', () => {
  assert.match(ED_KOD, /function kilavuz\(ac\)/);
  assert.match(ED_KOD, /oran==='9:16'&&kl\(\)\.length>0/);
  assert.match(ED_KOD, /k\.hidden=!ac/);
  assert.match(ED_KOD, /function kilavuzBagla\(g\)/);
  for (const o of ['focusin', 'focusout', 'pointerenter', 'pointerleave', 'pointerdown']) assert.ok(ED_KOD.includes("g.addEventListener('" + o + "'"), o);
  assert.match(ED_KOD, /'aria-describedby','ed-metin-kilavuz-i'/);
  assert.match(ED_KOD, /kilavuzBagla\(kS\.lastChild\)/);
  for (const n of ['--ed-gx', '--ed-gy', '--ed-gw', '--ed-gh']) assert.ok(ED_KOD.includes("'" + n + "'"), n);
  assert.doesNotMatch(ED_KOD, /innerHTML|insertAdjacentHTML/);
});

test('E7 editor.js (inceleme): odakla açılma yalnız klavyede, dokunma sayacı odaktan bağımsız kapatır, yeniden çizimde kapanır', () => {
  assert.match(ED_KOD, /matches\(':focus-visible'\)/);
  assert.match(ED_KOD, /g\.addEventListener\('focusin',function\(ev\)\{if\(klavye\(ev&&ev\.target\)\)kilavuz\(true\)\}\)/);
  assert.match(ED_KOD, /zam=setTimeout\(function\(\)\{zam=0;kilavuz\(false\)\},2500\)/);
  const i = ED_KOD.indexOf('function metinlerCiz(){'), j = ED_KOD.indexOf('temizle(ul)', i);
  assert.ok(i > 0 && j > i && ED_KOD.slice(i, j).includes('kilavuz(false)'), 'metin listesi temizlenmeden önce kılavuz kapanır');
});

test('E7 metinler TR/EN: güvenli alan adı ve açıklaması, TR "sen" dili', () => {
  assert.equal(E.M.tr.guvenli_alan, 'Güvenli alan');
  assert.equal(E.M.en.guvenli_alan, 'Safe area');
  // inceleme (E7): Üst/Alt metni %8 payla çizilir, çerçevenin dışında kalabilir → söz verilmez, uyarılır
  assert.match(E.M.tr.konum_kilavuz, /dışına taşarsa[\s\S]*altında kalabilir/);
  assert.doesNotMatch(E.M.tr.konum_kilavuz, /binmez|tutarsan|\b(siz|sizin)\b/);
  assert.match(E.M.en.konum_kilavuz, /safe area[\s\S]*may cover it/);
  assert.doesNotMatch(E.M.en.konum_kilavuz, /don.t cover/);
  for (const k of ['guvenli_alan', 'konum_kilavuz']) assert.ok(E.M.tr[k] && E.M.en[k], k);
});

/* ---------- 4) CSS ve sayfalar ---------- */
test('E7 CSS: bölüm dosya sonunda; ≤320 px alanlar; Seslendirme başlığı yalnız görünürken akışta; hareket + zorunlu renk', () => {
  const i = CSS.lastIndexOf('/* ---- YOL E7');
  assert.ok(i > 0); assert.equal(CSS.indexOf('/* ----', i + 5), -1, 'E7 son bölüm');
  const B = CSS.slice(i);
  assert.match(B, /\.ed8-panel :is\(\.ed-metin-alan,\.ed-aralik,\.ed-e2-alan,\.ed-seg,\.ed-e2-seg\),\.ed8-panel textarea\{max-inline-size:320px\}/);
  assert.match(B, /\.ed-e2-acilir\{[^}]*max-inline-size:320px/);
  assert.match(B, /\.ed8-panel \.ed-e2-bas:not\(\.sr\)\{float:inline-start;inline-size:100%\}/);
  assert.match(B, /\.ed-e2-acilir-p\{[^}]*position:fixed[^}]*max-block-size:min\(20rem,var\(--ed-ap-max,50vh\)\)/);
  assert.match(B, /@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*ed-guvenli-gir/);
  assert.match(B, /@media \(forced-colors:active\)\{[\s\S]*\.ed-guvenli-ic\{border-color:CanvasText;box-shadow:none\}/);
  // inceleme (E7): perde yok (Üst/Alt metni karartılmaz), sağ pay düğme sütunu için geniş; seçili öğe aria-current
  assert.match(B, /\.ed-guvenli-ic\{[^}]*inset:14% 12% 20% 6%/);
  assert.doesNotMatch(B, /100vmax/);
  assert.match(B, /\.ed-e2-acilir-oge\[aria-current="true"\]>\.ed-e2-isaret\{visibility:visible\}/);
  assert.doesNotMatch(B, /acilir-oge\[aria-pressed/);
  assert.match(B, /\.iz-metin-b--fazla\{/);
  const BK = B.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(BK, /#[0-9a-f]{3,8}\b|rgba?\(/i, 'renkler belirteçten');
  assert.doesNotMatch(BK, /--accent|amber/i, 'açılır listede amber yok');
});

test('E7 sayfalar TR/EN: kit bilesenler.js 1.3.1, editor ?v (js f46, iz f3, ses f4, e6.css f9)', () => {
  for (const [dil, h] of Object.entries(SAYFA)) {
    assert.match(h, /bilesenler\.js\?v=1\.3\.1"/, dil);
    assert.doesNotMatch(h, /bilesenler\.js\?v=1\.3\.0/, dil);
    for (const p of ['editor\\.js\\?v=f46"', 'editor-iz\\.js\\?v=f3"', 'editor-ses\\.js\\?v=f12"', 'editor-e6\\.css\\?v=f9"']) assert.match(h, new RegExp(p), dil + ' ' + p);
    assert.doesNotMatch(h, /<select\b/, dil);
  }
});
