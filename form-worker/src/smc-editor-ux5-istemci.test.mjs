// node --test src/smc-editor-ux5-istemci.test.mjs — Editör UX adım 5 (YOL E5, D07; O3).
// A) Yayın kuyruğu boş durumu (studyo-kuyruk.js bosGoster): Editör bayrağı açıkken (smcHak.editor, bilinmiyorsa sessionStorage
//    smc-editor === '1'; 'k' kilitli = kapalı) kutunun SONUNDA ayrı satır: Editör cümlesi + ikincil "Editörü aç" (/editor, EN /en/editor).
//    Üç düğmelik ana grup (tek birincil) her iki hâlde aynı; kapalıyken kutu bugünkü hâliyle. Bayrak kutu çizildikten sonra gelirse
//    (smc:editor) yalnız alttaki satır eklenir/kalkar, birincil yerinden oynamaz (inceleme bulgusu 2/3). CSS studyo-kuyruk.css "E5" bölümü.
// B) editor.js ?yeni=1: açılışta bir kez okunur, adresten hemen silinir (replaceState); ilk liste yanıtı 200 ise "Yeni proje" akışı
//    (POST /app/editor) bir kez başlar; kapalı / kilitli / liste hatası / ?proje= varken hiçbir şey açılmaz.
// C) ?v: studyo-kuyruk.js f29 / .css f26, editor.js f29 — TR + EN sayfada tek, eski sürüm yok.
// Ağ yok: sahte DOM + vm; gerçek istek, AI üretimi, kredi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const E = req(A + 'assets/editor.js');
const C = req(A + 'assets/editor-cizelge.js');
const O = req(A + 'assets/editor-oynat.js');
const ED_SRC = oku('assets/editor.js');
const KY = oku('assets/studyo-kuyruk.js');
const KCSS = oku('assets/studyo-kuyruk.css');
const PALET = oku('assets/palet-veri.js');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* ---------- genel sahte DOM (yalnız bu testin dokunduğu yüzey) ---------- */
class Dugum {
  constructor(tag) { this.tagName = String(tag || 'div').toUpperCase(); this.children = []; this.parentNode = null; this.attr = {}; this.dinle = {}; this.hidden = false; this._text = ''; this.className = ''; this.style = { setProperty() {}, removeProperty() {} }; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get classList() {
    const o = this;
    const l = () => o.className.split(/\s+/).filter(Boolean);
    return { add: (...k) => { o.className = [...new Set([...l(), ...k])].join(' '); }, remove: (...k) => { o.className = l().filter((x) => !k.includes(x)).join(' '); },
      toggle: (k, z) => { const v = z === undefined ? !l().includes(k) : !!z; if (v) o.classList.add(k); else o.classList.remove(k); return v; }, contains: (k) => l().includes(k) };
  }
  setAttribute(k, v) { this.attr[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k) ? this.attr[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k); }
  removeAttribute(k) { delete this.attr[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  removeEventListener(t, f) { this.dinle[t] = (this.dinle[t] || []).filter((g) => g !== f); }
  focus() {}
  closest() { return null; }
  getBoundingClientRect() { return { width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 }; }
  getClientRects() { return []; }
  canPlayType() { return ''; }
  hepsi() { return [this, ...this.children.flatMap((c) => (c.hepsi ? c.hepsi() : []))]; }
  querySelector(sec) { return this.querySelectorAll(sec)[0] || null; }
  querySelectorAll(sec) {
    const m = /^\.([\w-]+)$/.exec(sec);
    if (!m) return [];
    return this.hepsi().slice(1).filter((x) => x.classList && x.classList.contains(m[1]));
  }
}

/* ---------- A) kuyruk boş durumu: bosGoster + bosEditorYaz + edAcik (kaynaktan çıkarılıp vm'de) ---------- */
function islevAl(src, ad) {
  const i = src.indexOf('  function ' + ad + '(');
  assert.ok(i > 0, ad + ' yok');
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } }
  return src.slice(i, j + 1);
}
function kuyrukKur({ en = false, hak, oturum } = {}) {
  const belgeDinle = {};
  const kok = new Dugum('div');
  const ss = { getItem: (k) => (k === 'smc-editor' && oturum !== undefined ? oturum : null) };
  const win = { smcHak: hak, sessionStorage: ss };
  const document = { createElement: (t) => new Dugum(t), createElementNS: (ns, t) => new Dugum(t), createTextNode: (t) => ({ textContent: String(t) }),
    addEventListener: (t, f) => { (belgeDinle[t] = belgeDinle[t] || []).push(f); } };
  const hKod = islevAl(KY, 'add') + islevAl(KY, 'h');
  // ykux10: boş kart kit ck-durum; ikon durumIkon('takvim') (DURUM_IKON tablosundan)
  const ikon = KY.slice(KY.indexOf('  var DURUM_IKON = {'), KY.indexOf('\n  };', KY.indexOf('  var DURUM_IKON = {')) + 5) + '\n' + islevAl(KY, 'durumIkon');
  const kod = [hKod, ikon, islevAl(KY, 'edAcik'), islevAl(KY, 'bosEditorYaz'),
    KY.slice(KY.indexOf("  document.addEventListener('smc:editor'"), KY.indexOf('\n', KY.indexOf("  document.addEventListener('smc:editor'"))),
    islevAl(KY, 'bosGoster'), 'globalThis.bosGoster = bosGoster;'].join('\n');
  const ctx = { window: win, document, kok, EN: en, L: (tr, e) => (en ? e : tr), lnk: (q) => '#' + q,
    YOL: en ? { masa: '/en/' } : { masa: '/' } };
  vm.runInNewContext(kod, ctx);
  return { ctx, win, kok, belgeDinle, bos: () => { kok.children = []; ctx.bosGoster(kok); return kok.children[0]; } };
}
const dugmeler = (sec) => sec.querySelector('.kq-dugmeler').children;

test('A1 kuyruk boş, Editör bayrağı açık: ana grup aynı (3 düğme, tek birincil); sonda Editör satırı (cümle + ikincil Editörü aç → /editor, EN /en/editor)', () => {
  for (const en of [false, true]) {
    const k = kuyrukKur({ en, hak: { editor: { acik: true } } });
    const sec = k.bos();
    assert.ok(sec.classList.contains('kq-bos'));
    assert.ok(sec.hasAttribute('data-kq-editor'));
    assert.equal(sec.children.filter((x) => x.tagName === 'P').length, 1, 'neden metni tek, değişmedi');
    const d = dugmeler(sec);
    assert.deepEqual(d.map((x) => x.textContent), en ? ['Pick from history', 'Write a post', 'Write a draft in Studio'] : ['Geçmişten seç', 'Gönderi yaz', 'Stüdyo\'da taslak üret'], 'ykux10 G-3.1 adları');
    assert.deepEqual(d.map((x) => x.className), ['btn btn-ana', 'btn btn-cizgi', 'btn btn-cizgi'], 'tek birincil, gerisi ikincil');
    const ed = sec.querySelector('.kq-bos-editor');
    assert.equal(ed.tagName, 'DIV');
    assert.equal(sec.children[sec.children.length - 1], ed, 'Editör satırı kutunun sonunda (birincil yerinden oynamaz)');
    assert.equal(sec.children.indexOf(sec.querySelector('.kq-dugmeler')), sec.children.length - 2);
    const [p, a] = ed.children;
    assert.equal(p.tagName, 'P');
    assert.equal(p.textContent, en ? 'To add a video from the Editor, export it and use Publish / Share.' : 'Editör\'de dışa aktardığın videoyu Yayınla / Paylaş ile ekle.');
    assert.equal(a.tagName, 'A');
    assert.equal(a.className, 'btn btn-cizgi kq-editor-ac', 'ikincil');
    assert.equal(a.textContent, en ? 'Open the Editor' : 'Editörü aç');
    assert.equal(a.getAttribute('href'), en ? '/en/editor' : '/editor');
  }
  // smcHak henüz yokken son bilinen durum sessionStorage'dan
  const s = kuyrukKur({ oturum: '1' }).bos();
  assert.ok(s.querySelector('.kq-editor-ac'));
  assert.equal(dugmeler(s).length, 3);
});

test('A2 kuyruk boş, Editör bayrağı kapalı / kilitli / bilinmiyor: kutu bugünkü hâliyle (3 düğme, tek birincil, Editör cümlesi yok)', () => {
  for (const o of [{ hak: { editor: { acik: false } } }, { hak: { editor: { acik: false, kilit: true } }, oturum: 'k' }, { oturum: 'k' }, {}, { hak: { editor: { acik: false } }, oturum: '1' }]) {
    const sec = kuyrukKur(o).bos();
    assert.ok(!sec.hasAttribute('data-kq-editor'), JSON.stringify(o));
    assert.equal(sec.querySelector('.kq-bos-editor'), null);
    assert.equal(sec.children.filter((x) => x.tagName === 'P').length, 1);
    const d = dugmeler(sec);
    assert.deepEqual(d.map((x) => x.textContent), ['Geçmişten seç', 'Gönderi yaz', 'Stüdyo\'da taslak üret']);
    assert.deepEqual(d.map((x) => x.className), ['btn btn-ana', 'btn btn-cizgi', 'btn btn-cizgi']);
  }
});

test('A3 bayrak kutu çizildikten sonra gelirse (smc:editor) yalnız sondaki Editör satırı eklenir/kalkar; ana grup yerinde; çift eklenmez', () => {
  const k = kuyrukKur({});
  const sec = k.bos();
  const grup = sec.querySelector('.kq-dugmeler'), yer = sec.children.indexOf(grup);
  assert.equal(dugmeler(sec).length, 3);
  const ol = k.belgeDinle['smc:editor'];
  assert.equal(ol.length, 1, 'tek dinleyici');
  k.win.smcHak = { editor: { acik: true } };
  ol[0]({ detail: { acik: true } });
  assert.ok(sec.querySelector('.kq-bos-editor'));
  assert.equal(sec.children.indexOf(grup), yer, 'birincil grubu yerinden oynamaz');
  assert.equal(dugmeler(sec).length, 3);
  ol[0]({ detail: { acik: true } });
  assert.equal(sec.querySelectorAll('.kq-bos-editor').length, 1, 'ikinci olay çift eklemez');
  assert.equal(sec.querySelectorAll('.kq-editor-ac').length, 1);
  k.win.smcHak = { editor: { acik: false } };
  ol[0]({ detail: { acik: false } });
  assert.equal(sec.querySelector('.kq-bos-editor'), null);
  assert.equal(sec.querySelector('.kq-editor-ac'), null);
  assert.ok(!sec.hasAttribute('data-kq-editor'));
  assert.equal(sec.children.indexOf(grup), yer);
  assert.equal(dugmeler(sec).length, 3);
  // boş kutu yokken olay sessiz geçer
  k.kok.children = [];
  ol[0]({ detail: { acik: true } });
});

test('A4 kaynak: kuyruk metni textContent ile, innerHTML yok; bayrak kaynağı palet-veri.js edAcik ile aynı anahtar; CSS E5 bölümü sonda, renksiz', () => {
  const kod = yorumsuz(KY);
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|outerHTML/);
  assert.match(PALET, /sessionStorage\.getItem\(\s*'smc-editor'\s*\)\s*===\s*'1'/, 'palet edAcik aynı anahtar');
  assert.match(kod, /sessionStorage\.getItem\(\s*'smc-editor'\s*\)\s*===\s*'1'/);
  // CSS: yeni kurallar dosyanın son bölümünde E5 başlığıyla; renk verilmez (kabuk belirteçleri)
  const i = KCSS.indexOf('/* ---------- E5 · boş kuyruk');
  assert.ok(i > 0 && KCSS.indexOf('/* ----------', i + 1) < 0, 'E5 bölümü sonda');
  const b = KCSS.slice(i);
  assert.match(b, /\.kq-bos-editor\{/);
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|--accent|--warn|--danger|style=/.test(b), 'renk verilmez');
});

/* ---------- B) editor.js ?yeni=1 ---------- */
test('B1 yeniIstekOku / yeniTemizle: yalnız tam yeni=1; proje= önce gelir; temizlik öteki parametreleri sırasıyla korur', () => {
  for (const s of ['?yeni=1', '?a=b&yeni=1', '?yeni=1&a=b']) assert.equal(E.yeniIstekOku(s), true, s);
  for (const s of ['', '?yeni=0', '?yeni=', '?yeni', '?yeni=11', '?xyeni=1', '?yeni=1&proje=7', '?proje=7&yeni=1', null, undefined]) assert.equal(E.yeniIstekOku(s), false, String(s));
  assert.equal(E.yeniTemizle('?yeni=1'), '');
  assert.equal(E.yeniTemizle('?proje=7&yeni=1'), '?proje=7');
  assert.equal(E.yeniTemizle('?a=1&yeni=1&b=2'), '?a=1&b=2');
  assert.equal(E.yeniTemizle('?yeni&yeni=0&yenix=3'), '?yenix=3');
  assert.equal(E.yeniTemizle(''), '');
  assert.equal(E.yeniTemizle(null), '');
});

function editorKur({ hak, search = '?yeni=1', liste = { _s: 200, projeler: [] }, ornek = false, moduller = true } = {}) {
  const istekler = [], adres = [], bekleyen = [];
  const elems = {};
  const d = { createElement: (t) => new Dugum(t), createElementNS: (_, t) => new Dugum(t), createTextNode: (t) => ({ textContent: String(t) }),
    getElementById: (id) => elems[id] || null, addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    body: new Dugum('body'), documentElement: new Dugum('html') };
  elems['ed-kok'] = new Dugum('div'); elems['ed-kapali'] = new Dugum('div'); elems['ed-kilit'] = new Dugum('div');
  elems['ed-kapali'].hidden = true; elems['ed-kilit'].hidden = true;
  const win = { document: d, smcHak: hak, location: { search, pathname: '/editor', hash: '' },
    history: { replaceState: (_, __, u) => { adres.push(u); const q = u.indexOf('?'); win.location.search = q < 0 ? '' : u.slice(q); } },
    addEventListener() {}, removeEventListener() {}, setTimeout: () => 0, clearTimeout() {}, fetch() {}, innerHeight: 800 };
  if (moduller) Object.assign(win, { smcEditorCizelge: C, smcEditorOynat: O, smcVarlik: {} });
  win.window = win;
  vm.runInNewContext(ED_SRC, { window: win, setTimeout: () => 0, clearTimeout() {}, Intl, Promise, Map, URL });
  win.smcEditorBasla({
    istek: (yol, yontem) => { istekler.push([yol, yontem]); if (yol === '/app/editor' && yontem === 'GET') return Promise.resolve(liste);
      return new Promise((coz) => bekleyen.push(coz)); },
    bildir() {}, genelHata() {}, mesgul: () => () => {}, bosMu: () => false, dlgAc() {}, ORNEK: ornek, dil: 'tr', kullanici: null,
  });
  return { istekler, adres, win, elems };
}
const tik = () => new Promise((r) => setImmediate(r));

test('B2 ?yeni=1 + bayrak açık: adres hemen temizlenir; liste gelince POST /app/editor TEK kez (Yeni proje akışı); ikinci liste çizimi yeniden açmaz', async () => {
  const r = editorKur({ hak: { editor: { acik: true } } });
  assert.deepEqual(r.adres[0], '/editor', 'yeni=1 açılışta silinir');
  await tik(); await tik();
  const post = r.istekler.filter(([y, m]) => y === '/app/editor' && m === 'POST');
  assert.equal(post.length, 1, 'tek yeni proje');
  assert.deepEqual(r.istekler.slice(0, 2), [['/app/editor', 'GET'], ['/app/editor', 'POST']], 'önce liste, sonra yeni proje');
  // aynı sayfada yeni yeni=1 yok → ikinci POST yok (yenileme senaryosu: adreste artık yeni=1 kalmadı)
  const r2 = editorKur({ hak: { editor: { acik: true } }, search: r.win.location.search });
  await tik(); await tik();
  assert.equal(r2.istekler.filter(([, m]) => m === 'POST').length, 0, 'yenilemede ikinci proje açılmaz');
  assert.equal(r2.adres.filter((u) => u !== '/editor').length, 0);
});

test('B3 ?yeni=1 + bayrak kapalı / kilitli: hiçbir istek yok, yine de adres temizlenir', async () => {
  for (const hak of [{ editor: { acik: false } }, { editor: { acik: false, kilit: true } }]) {
    const r = editorKur({ hak });
    await tik();
    assert.equal(r.istekler.length, 0, JSON.stringify(hak));
    assert.deepEqual(r.adres, ['/editor']);
  }
});

test('B4 ?yeni=1 + liste hatası / plan kilidi (403): yeni proje açılmaz; istek tüketilir (Yeniden dene sonradan proje açmaz)', async () => {
  for (const liste of [{ _s: 500, error: 'server' }, { _s: 429, error: 'rate' }, { _s: 403, error: 'plan_required' }, { _s: 404 }]) {
    const r = editorKur({ hak: { editor: { acik: true } }, liste });
    await tik(); await tik();
    assert.equal(r.istekler.filter(([, m]) => m === 'POST').length, 0, JSON.stringify(liste));
  }
});

test('B5 ?proje=7&yeni=1: proje açılır (GET /app/editor/7), yeni proje açılmaz; adresten yalnız yeni silinir', async () => {
  const r = editorKur({ hak: { editor: { acik: true } }, search: '?proje=7&yeni=1' });
  await tik();
  assert.deepEqual(r.adres[0], '/editor?proje=7');
  assert.deepEqual(r.istekler, [['/app/editor/7', 'GET']]);
});

test('B6 kaynak: Yeni proje düğmesiyle aynı akış (yeniProje(yeniB): düğme + liste + ÖRNEK); başlık f29', () => {
  const k = yorumsuz(ED_SRC);
  // UX adım 9 (E8): üç yol da önce "Yeni video" penceresini açar (yeniAc → LS.yeniAc; modül yoksa doğrudan yeniProje)
  assert.equal((k.match(/yeniAc\(yeniB\)/g) || []).length, 3, 'düğme + liste + ÖRNEK');
  assert.ok(ED_SRC.startsWith('/* editor.js?v=f48 '));
  assert.ok(ED_SRC.includes('   f28 (UX adım 5 / E5, D07): ?yeni=1'));
  assert.ok(ED_SRC.includes('   f29 (UX adım 5 inceleme)'));
});

/* ---------- C) ?v ---------- */
test('C ?v: studyo-kuyruk.js f29 / .css f26 (yayın kuyruğu TR + EN), editor.js f29 (Editör TR + EN) — tek, eski sürüm yok', () => {
  for (const s of ['yayin-kuyrugu.html', 'en/publish-queue.html']) {
    const h = oku(s);
    for (const v of ['/assets/studyo-kuyruk.js?v=f53"', '/assets/studyo-kuyruk.css?v=f45"']) assert.equal(h.split(v).length - 1, 1, s + ' ' + v);
    assert.ok(!/studyo-kuyruk\.js\?v=f2[0-8]"|studyo-kuyruk\.css\?v=f(1\d|2[0-5])"/.test(h), s);
  }
  for (const s of ['editor.html', 'en/editor.html']) {
    const h = oku(s);
    assert.equal(h.split('/assets/editor.js?v=f48"').length - 1, 1, s);
    assert.ok(!/\/editor\.js\?v=f2[0-8]"/.test(h), s);
  }
});
