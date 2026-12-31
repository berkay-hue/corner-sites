// li2ux6: ekli medya (DZ-18..DZ-23). DOM'suz: gerçek işlev gövdeleri kesilip sahte öğelerle koşulur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html'), EN = oku('en/index.html');
const islev = (ad) => { const a = LI.indexOf('function ' + ad + '('); assert.ok(a > -1, ad); const n = LI.indexOf('\n', a); const tek = LI.slice(a, n); return /\}$/.test(tek) && !/\{$/.test(tek) && tek.split('{').length === tek.split('}').length ? tek : LI.slice(a, LI.indexOf('\n}\n', a) + 2); };

function el(tag, cls, text) {
  const s = new Set((cls || '').split(' ').filter(Boolean));
  return { tagName: tag.toUpperCase(), cocuk: [], o: {}, dinle: {}, hidden: false, textContent: text ?? '', odak: 0,
    classList: { contains: (x) => s.has(x), add: (x) => s.add(x), remove: (x) => s.delete(x), toggle: (x, v) => (v ? s.add(x) : s.delete(x)) },
    get className() { return [...s].join(' '); },
    appendChild(c) { this.cocuk.push(c); return c; }, insertBefore(c, r) { this.cocuk.splice(r ? this.cocuk.indexOf(r) : this.cocuk.length, 0, c); return c; }, get firstChild() { return this.cocuk[0] || null; },
    setAttribute(k, v) { this.o[k] = String(v); }, getAttribute(k) { return this.o[k] ?? null; }, removeAttribute(k) { delete this.o[k]; },
    addEventListener(k, f) { (this.dinle[k] ||= []).push(f); }, focus() { this.odak++; } };
}
const hepsi = (n) => [n, ...n.cocuk.flatMap(hepsi)];
const metin = (n) => hepsi(n).map((x) => x.textContent).filter(Boolean);

function ortam(en) {
  const alan = el('div', 'li-ek'), alt = el('div', 'li-ek-alt');
  alan.clientWidth = 356;
  alan.querySelector = (s) => hepsi(alan).find((x) => (s === '[data-ek="tam"]' ? x.o['data-ek'] === 'tam' : x.tagName === 'VIDEO' || x.tagName === 'IMG')) || null;
  const im = el('img');
  const c = { el, window: {}, T: (a, b) => (en ? b : a), $: (s) => ({ '#li-ek-alan': alan, '#li-ek-alt': alt })[s] || null, d: { createElement: (t) => el(t) }, sinir: '224px', getComputedStyle: () => ({ maxHeight: c.sinir }), parseFloat,
    ekUrl: () => 'blob:x', ekOzet: () => 'Video · 0:12 · 61 KB', ekKarusel: () => { const k = el('div', 'li-ek-kar'); k.appendChild(im); k.querySelector = () => im; return k; },
    ekBelge: () => el('div'), eBtn: (ne, yazi, sinif) => { const b = el('button', 'btn btn-kucuk ' + (sinif || 'btn-cizgi'), yazi); b.setAttribute('data-ek', ne); return b; }, kural: [], kuralSatir: () => c.kural, SAF: { sureMetin: () => '0:12' }, ek: {} };
  vm.createContext(c);
  vm.runInContext(['uyariKutu', 'ekTurAd', 'ekCubuk', 'ekTamYaz', 'ekTamOlc', 'ekTamBoyut', 'ekTamDugme', 'ekAltYaz', 'ekCiz'].map(islev).join('\n'), c);
  return { c, alan, alt, im };
}
const video = { tur: 'video', ad: 'cok-uzun-dosya-adi.mp4', sure: 12 };

test('DZ-19: sığmayan medyada "Tam boy gör" çıkar; açar, küçültür; sığan medyada gizli (TR + EN)', () => {
  for (const [en, ac, kapat] of [[false, 'Tam boy gör', 'Küçült'], [true, 'View full size', 'Show less']]) {
    const { c, alan, alt } = ortam(en);
    c.ekCiz(video, { dosya: {} }, alan, alt);
    const b = alan.querySelector('[data-ek="tam"]'), v = alan.querySelector('video');
    assert.equal(alan.firstChild, b, 'düğme medyadan önce (odak sırası)');
    assert.equal(b.hidden, true, 'ölçü bilinmeden düğme yok');
    v.videoWidth = 360; v.videoHeight = 640; v.dinle.loadedmetadata.forEach((f) => f());
    assert.equal(b.hidden, false); assert.equal(b.textContent, ac);
    c.ekTamYaz(true);
    assert.ok(alan.classList.contains('li-ek--tam')); assert.equal(b.textContent, kapat);
    c.ekTamYaz(false);
    assert.ok(!alan.classList.contains('li-ek--tam')); assert.equal(b.textContent, ac);
    assert.equal(b.o['aria-expanded'], undefined, 'durumu etiket söyler; ikinci durum bildirimi yok');
    v.videoWidth = 1280; v.videoHeight = 720; c.ekTamOlc();
    assert.equal(b.hidden, true, 'yatay video sınıra sığar: düğme yok');
  }
  const k = ortam(false); k.c.sinir = '320px'; k.im.naturalWidth = 540; k.im.naturalHeight = 675;
  k.c.ekCiz({ tur: 'karusel', sayfa: 5, ad: 'k' }, {}, k.alan, k.alt);
  assert.equal(k.alan.querySelector('[data-ek="tam"]').hidden, false, 'karusel de açılır');
});

test('DZ-19: Esc yalnız açıkken küçültür ve odağı düğmeye verir; tık ve yeniden çizim bağlı', () => {
  const { c, alan, alt } = ortam(false);
  c.ekCiz(video, { dosya: {} }, alan, alt);
  const kur = islev('ekKur'), a = kur.indexOf("  var alan=$('#li-ek-alan');"), z = kur.indexOf("  if(alt)alt.addEventListener('click'", a);
  assert.ok(a > -1 && z > a);
  c.addEventListener = () => {};
  vm.runInContext('(function(){' + kur.slice(a, z) + '})()', c);
  const b = alan.querySelector('[data-ek="tam"]');
  const esc = () => { const ev = { key: 'Escape', defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; alan.dinle.keydown[0](ev); return ev.defaultPrevented; };
  assert.equal(esc(), false, 'kapalıyken Esc başka işe kalır');
  alan.dinle.click[0]({ target: { closest: (s) => (s === '[data-ek="tam"]' ? b : null) } });
  assert.ok(alan.classList.contains('li-ek--tam'));
  assert.equal(esc(), true); assert.ok(!alan.classList.contains('li-ek--tam')); assert.equal(b.odak, 1);
  assert.match(islev('ekYaz'), /alan\.classList\.remove\('li-ek--tam'\)/, 'yeni medya kısa başlar');
});

test('DZ-19: telefonda sınır görselde ve videoda 520 px (tas6: kart boyunca); açıkken kalkar; masaüstü sınırları aynı', () => {
  const dar = CSS.slice(CSS.indexOf('li2ux6 · Ekli medya'));
  assert.match(dar, /@media \(max-width:520px\)\{\n  \.li-ek:not\(\.li-ek--tam\) \.li-ek-kar img\{max-height:520px\}\n  \.li-ek:not\(\.li-ek--tam\) video\{max-height:520px\}/);
  assert.match(dar, /\.li-ek--tam :is\(video,\.li-ek-kar img\)\{max-height:none\}/);
  assert.match(dar, /\.li-ek-tam:not\(\[hidden\]\)\{[^}]*min-height:var\(--dokunma\)/);
  assert.match(CSS, /@media screen and \(max-width:520px\)\{\s*\.li-ek-tam:not\(\[hidden\]\)\{[^}]*z-index:var\(--ck-z-ust\)/, 'düğme yalnız ekranda, z-index token');
  assert.match(CSS, /\.li-ek video\{[^}]*max-height:520px/); assert.match(CSS, /\.li-ek-kar img\{[^}]*max-height:560px/);
});

test('DZ-20: dosya adı kartın dışında (#li-ek-alt ilk satır), tek satır kırpılmış, tam ad title’da', () => {
  const { c, alan, alt } = ortam(false);
  c.ekCiz(video, { dosya: {} }, alan, alt);
  assert.ok(!hepsi(alan).some((x) => x.classList.contains('li-ek-cubuk')));
  const s = alt.firstChild; assert.ok(s.classList.contains('li-ek-cubuk'));
  assert.equal(s.cocuk[0].title, video.ad); assert.equal(s.cocuk[0].textContent, video.ad);
  assert.match(CSS, /\.li-ek-cubuk b\{[^}]*overflow:hidden;text-overflow:ellipsis;white-space:nowrap/);
  assert.ok(!/\.li-ek-cubuk b,/.test(CSS), 'dar ekranda sarma listesinde değil');
});

test('DZ-21: uymayan medyada başlık + kutunun içinde tek "Değiştir"; yalnız sessiz uyarıda ve uyarısızda düğme sırada', () => {
  for (const [en, tur, bas, dug] of [
    [false, { tur: 'video' }, 'Bu video LinkedIn’e uymayabilir', 'Değiştir'], [true, { tur: 'video' }, 'This video may not fit LinkedIn', 'Replace'],
    [false, { tur: 'belge' }, 'Bu PDF LinkedIn’e uymayabilir', 'Değiştir'], [true, { tur: 'belge' }, 'This PDF may not fit LinkedIn', 'Replace'],
    [false, { tur: 'karusel', sayfa: 4 }, 'Bu karusel LinkedIn’e uymayabilir', 'Değiştir'], [true, { tur: 'karusel', sayfa: 1 }, 'This image may not fit LinkedIn', 'Replace']]) {
    const { c, alt } = ortam(en);
    c.kural = ['neden']; c.ekAltYaz(tur, alt, false, {});
    const kutu = hepsi(alt).find((x) => x.classList.contains('ck-uyari'));
    assert.equal(metin(hepsi(kutu).find((x) => x.classList.contains('ck-uyari__baslik')))[0], bas);
    assert.deepEqual(metin(hepsi(kutu).find((x) => x.classList.contains('ck-uyari__eylem'))), [dug]);
    assert.equal(hepsi(alt).filter((x) => x.o['data-ek'] === 'degis').length, 1, 'tek Değiştir');
  }
  const { c, alt } = ortam(false);
  c.ekAltYaz({ tur: 'video' }, alt, false, {});
  assert.ok(!hepsi(alt).some((x) => x.classList.contains('ck-uyari__baslik')));
  const arac = hepsi(alt).find((x) => x.classList.contains('li-ek-arac'));
  assert.ok(arac.cocuk.some((x) => x.o['data-ek'] === 'degis'));
});

test('DZ-22 + DZ-18: videonun üstünde süre rozeti yok; şerit tam genişlikte, kalın sol kenarsız', () => {
  const { c, alan, alt } = ortam(false);
  c.ekCiz(video, { dosya: {} }, alan, alt);
  assert.ok(!hepsi(alan).some((x) => x.classList.contains('li-ek-sure')) && !/li-ek-video/.test(LI + CSS));
  assert.match(CSS, /#cubuk-not\{width:100%;max-width:none\}\n#cubuk-not\.not-ok\{box-shadow:none\}/);
});

test('DZ-23: menü adı ne yaptığını söyler (TR + EN)', () => {
  for (const [s, ad] of [[TR, 'Bu metinden oluştur'], [EN, 'Create from this text']]) {
    const d = s.slice(s.indexOf('id="li-md-ac"')).split('</button>')[0];
    assert.ok(d.includes('<span>' + ad + '</span>') && !d.includes('aria-label'), ad);
  }
});

test('DZ-19: ekran genişleyip düğme kalkınca açık medya kapanır, düğmedeki odak dosya satırına iner', () => {
  const { c, alan, alt } = ortam(false);
  c.ekCiz(video, { dosya: {} }, alan, alt);
  const b = alan.querySelector('[data-ek="tam"]'); let gorunur = true;
  b.getClientRects = () => (gorunur ? [1] : []);
  c.d.activeElement = b; c.ekTamYaz(true);
  c.ekTamBoyut();
  assert.ok(alan.classList.contains('li-ek--tam'), 'dar kaldıkça açık durur'); assert.equal(alt.odak, 0);
  gorunur = false; c.ekTamBoyut();
  assert.ok(!alan.classList.contains('li-ek--tam')); assert.equal(alt.odak, 1);
  c.d.activeElement = null; c.ekTamBoyut();
  assert.equal(alt.odak, 1, 'odak başka yerdeyse çalınmaz');
  assert.match(islev('ekKur'), /addEventListener\('resize',ekTamBoyut\)/);
});

test('DZ-19 + DZ-21: açıkken düğme yapışkan; çare başlıkla aynı satırda; uymayan video telefonda 168 px', () => {
  assert.match(CSS, /\.li-kart:has\(\.li-ek--tam\)\{overflow:clip\}\n  \.li-ek--tam \.li-ek-tam:not\(\[hidden\]\)\{position:sticky/);
  assert.match(CSS, /\.li-ek-uyari \.ck-uyari__eylem\{grid-column:2;grid-row:1;/);
  assert.match(CSS, /#li-panel:has\(#li-ek-alt \.ck-uyari__baslik\) \.li-ek:not\(\.li-ek--tam\) video\{max-height:168px\}/);
});
