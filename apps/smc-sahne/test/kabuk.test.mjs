// smc-sahne kabuk k2 birim testleri (node:test + vm). Kabuğun <script>'i ayrı bir vm bağlamında (ayrı realm) çalışır;
// tarayıcı nesneleri (document, parent, OffscreenCanvas, zamanlayıcılar) bağlamın İÇİNDE sahte olarak kurulur ki
// sahne kodu ana realm'e (node process) hiçbir nesne üzerinden ulaşamasın. Gerçek tarayıcı güvenliği: test/guvenlik.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.dirname(fileURLToPath(import.meta.url));
const HTML = fs.readFileSync(path.join(KOK, '..', 'public', 'k2.html'), 'utf8');
const KAYNAK = HTML.match(/<script>([\s\S]*?)<\/script>/)[1];
const EBEVEYN = 'https://app.socialmediacorner.co';
const STATIK_SATIR = "if (YASAK_RE.test(kod) || YASAK_BICIM.test(kod)) return 'yasak';";

// Bağlam içi tarayıcı taklidi. Ana realm'den hiçbir fonksiyon/nesne içeri verilmez.
const ONSOZ = `
var window = globalThis;
(function () {
  var g = globalThis, _ev = eval, dinle = { message: [], error: [] };
  g.__giden = []; g.__araliklar = []; g.__gecikmeler = []; g.__yuklenen = [];
  g.parent = { postMessage: function (m, hedef, aktar) { g.__giden.push({ m: m, hedef: hedef, aktar: aktar }); } };
  g.addEventListener = function (t, f) { if (dinle[t]) dinle[t].push(f); };
  g.removeEventListener = function (t, f) { if (dinle[t]) dinle[t] = dinle[t].filter(function (x) { return x !== f; }); };
  g.setInterval = function (f, ms) { g.__araliklar.push({ f: f, ms: ms }); return g.__araliklar.length; };
  g.clearInterval = function (id) { if (g.__araliklar[id - 1]) g.__araliklar[id - 1].iptal = true; };
  g.setTimeout = function (f, ms) { g.__gecikmeler.push({ f: f, ms: ms }); return g.__gecikmeler.length; };
  g.requestAnimationFrame = function () { return 1; };
  g.performance = { now: function () { return 123; } };
  g.navigator = { sendBeacon: function () { return true; } };
  ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'SharedWorker', 'importScripts', 'open', 'postMessage', 'Image',
    'RTCPeerConnection'].forEach(function (k) { g[k] = function () { g.__kacti = 'kapatilmamis:' + k; }; });
  function norm(v) {
    if (typeof v === 'number') return Math.round(v * 1e4) / 1e4;
    if (typeof v === 'string' || typeof v === 'boolean' || v == null) return v;
    return 'nesne';
  }
  function yeniCtx(tuval) {
    var ops = [], hedef = { canvas: tuval, __ops: ops };
    var ozel = {
      measureText: function (s) { ops.push(['measureText', String(s)]); return { width: String(s).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; },
      createLinearGradient: function () { return { addColorStop: function () {} }; },
      createRadialGradient: function () { return { addColorStop: function () {} }; },
      createConicGradient: function () { return { addColorStop: function () {} }; },
      createPattern: function () { return {}; },
      getImageData: function () { return { data: new Uint8ClampedArray(4) }; },
      getTransform: function () { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; },
      isPointInPath: function () { return false; }
    };
    return new Proxy(hedef, {
      get: function (t, p) {
        if (typeof p !== 'string') return undefined;
        if (p in t) return t[p];
        if (ozel[p]) return ozel[p];
        return function () { ops.push([p].concat(Array.prototype.map.call(arguments, norm))); };
      },
      set: function (t, p, v) { if (typeof p === 'string') ops.push(['=' + p, norm(v)]); t[p] = v; return true; }
    });
  }
  var bmpNo = 0;
  g.OffscreenCanvas = function OffscreenCanvas(w, h) {
    var ben = this, ctx = null;
    this.width = w; this.height = h;
    this.getContext = function () { return ctx || (ctx = yeniCtx(ben)); };
    this.transferToImageBitmap = function () { return { bmp: ++bmpNo, w: ben.width, h: ben.height, ops: ctx ? ctx.__ops.splice(0) : [] }; };
  };
  g.createImageBitmap = undefined;
  var govde = {
    appendChild: function (s) {
      g.__yuklenen.push(s.textContent);
      try { _ev(s.textContent); } catch (e) { dinle.error.slice().forEach(function (f) { f({ error: e, preventDefault: function () {} }); }); }
      return s;
    },
    removeChild: function (s) { return s; }
  };
  g.document = {
    fonts: null, body: govde, documentElement: govde,
    createElement: function (tag) { return { tagName: tag, textContent: '' }; },
    implementation: { createHTMLDocument: function () { return { createElement: function () { return {}; } }; } }
  };
  g.__gonder = function (json, kaynak, koken) {
    var d = JSON.parse(json, function (k, v) { return v === '__INF__' ? Infinity : v === '__NAN__' ? NaN : v; });
    var olay = { data: d, origin: koken, source: kaynak === 'ust' ? g.parent : kaynak === 'baska' ? {} : null };
    dinle.message.slice().forEach(function (f) { f(olay); });
  };
  g.__dinleyiciSay = function (t) { return dinle[t].length; };
})();
`;

function kabuk({ denetimsiz = false } = {}) {
  let src = KAYNAK;
  if (denetimsiz) {
    assert.ok(src.includes(STATIK_SATIR), 'statik denetim satırı bulunamadı');
    src = src.replace(STATIK_SATIR, '');
  }
  const ctx = vm.createContext({});
  vm.runInContext(ONSOZ, ctx);
  vm.runInContext(src, ctx, { filename: 'k2.html' });
  const gonder = (d, { kaynak = 'ust', koken = EBEVEYN } = {}) => {
    const json = JSON.stringify(d, (k, v) => (v === Infinity ? '__INF__' : Number.isNaN(v) ? '__NAN__' : v));
    ctx.__gonder(json, kaynak, koken);
  };
  return {
    ctx,
    gonder,
    giden: () => Array.from(ctx.__giden),
    turler: (tur) => Array.from(ctx.__giden).filter((x) => x.m.tur === tur),
    temizle: () => { ctx.__giden.length = 0; },
    async yukle(sahneler, proje = {}) {
      gonder({ v: 1, tur: 'yukle', proje: { w: 1080, h: 1920, fps: 30, tohum: 42, dil: 'tr', ...proje }, sahneler });
      await bekle();
      const h = Array.from(ctx.__giden).filter((x) => x.m.tur === 'hazir');
      return h.length ? h[h.length - 1].m : null;
    },
    kare(n, id, t = 1, w = 540, h = 960) {
      gonder({ v: 1, tur: 'kare', n, id, t, w, h });
      const k = Array.from(ctx.__giden).filter((x) => x.m.tur === 'kare' && x.m.n === n);
      return k.length ? k[k.length - 1] : null;
    }
  };
}
const bekle = () => new Promise((r) => setImmediate(r));
const sonuc = (hazir) => Object.fromEntries(hazir.sahneler.map((s) => [s.id, s.ok ? 'ok' : s.hata]));
const BASIT = "sahne(function (c, t, y) { c.fillStyle = y.palet.vurgu; c.fillRect(0, 0, y.w * y.ilerleme, y.h); });";

test('açılışta nabız t:0 ebeveyn kökenine gider, 500 ms aralık kurulur', () => {
  const k = kabuk();
  const g = k.giden();
  assert.equal(g.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(g[0].m)), { v: 1, tur: 'nabiz', t: 0 });
  assert.equal(g[0].hedef, EBEVEYN);
  assert.equal(k.ctx.__araliklar.length, 1);
  assert.equal(k.ctx.__araliklar[0].ms, 500);
  k.ctx.__araliklar[0].f(); k.ctx.__araliklar[0].f();
  assert.deepEqual(k.turler('nabiz').map((x) => x.m.t), [0, 1, 2]);
});

test('mesaj süzgeci: yanlış köken, yanlış kaynak, v≠1, nesne olmayan veri yok sayılır', async () => {
  const k = kabuk();
  const y = { v: 1, tur: 'yukle', proje: { w: 1080, h: 1920 }, sahneler: [{ id: 'a', kod: BASIT }] };
  k.gonder(y, { koken: 'https://kotu.example' });
  k.gonder(y, { koken: 'null' });
  k.gonder(y, { kaynak: 'baska' });
  k.gonder(y, { kaynak: 'yok' });
  k.gonder({ ...y, v: 2 });
  k.gonder('yukle');
  k.gonder(null);
  await bekle();
  assert.equal(k.turler('hazir').length, 0);
  k.gonder(y);
  await bekle();
  assert.equal(k.turler('hazir').length, 1);
  assert.equal(k.turler('hazir')[0].hedef, EBEVEYN);
});

test('yukle yalnız bir kez kabul edilir; yukle öncesi kare yok sayılır', async () => {
  const k = kabuk();
  k.gonder({ v: 1, tur: 'kare', n: 1, id: 'a', t: 0, w: 100, h: 100 });
  assert.equal(k.turler('kare').length, 0);
  const h1 = await k.yukle([{ id: 'a', kod: BASIT }]);
  assert.deepEqual(sonuc(h1), { a: 'ok' });
  k.temizle();
  const h2 = await k.yukle([{ id: 'b', kod: BASIT }]);
  assert.equal(h2, null, 'ikinci yukle hazir üretmemeli');
  assert.equal(k.kare(2, 'b').m.hata, 'kayit_yok');
});

test('geçersiz proje yukle sayılmaz (sonra geçerli yukle çalışır)', async () => {
  const k = kabuk();
  k.gonder({ v: 1, tur: 'yukle', proje: { w: 8, h: 1920 }, sahneler: [] });
  k.gonder({ v: 1, tur: 'yukle', proje: { w: 1080, h: 1920 }, sahneler: 'x' });
  await bekle();
  assert.equal(k.turler('hazir').length, 0);
  assert.deepEqual(sonuc(await k.yukle([{ id: 'a', kod: BASIT }])), { a: 'ok' });
});

test('boyut: boş kod, dizge olmayan kod ve 12288 baytı aşan kod reddedilir; sınırda geçer', async () => {
  const k = kabuk();
  const dolgu = (n) => BASIT + '\n//' + 'ş'.repeat(Math.ceil(n / 2));
  const tam = BASIT + '\n//' + 'a'.repeat(12288 - Buffer.byteLength(BASIT + '\n//'));
  assert.equal(Buffer.byteLength(tam), 12288);
  const h = await k.yukle([{ id: 'a', kod: '' }, { id: 'b', kod: dolgu(12300) }, { id: 'c', kod: tam }]);
  assert.deepEqual(sonuc(h), { a: 'boyut', b: 'boyut', c: 'ok' });
  const k2 = kabuk();
  assert.deepEqual(sonuc(await k2.yukle([{ id: 'a', kod: 42 }])), { a: 'boyut' });
});

test('yasak: her yasak sözcük ve biçim (ters tırnak, \\u, ["x"], onclick=) reddedilir', async () => {
  const sozler = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'import', 'require', 'eval', 'Function',
    'constructor', '__proto__', 'prototype', 'parent', 'top', 'opener', 'window', 'self', 'globalThis', 'document', 'cookie',
    'localStorage', 'sessionStorage', 'indexedDB', 'postMessage', 'Worker', 'setTimeout', 'setInterval', 'requestAnimationFrame',
    'location', 'navigator', 'open', 'Image', 'while', 'do', 'with', 'debugger', 'async', 'await', 'class', 'this', 'frames',
    'addEventListener', 'currentTarget', 'srcElement', 'target', 'ownerDocument', 'defaultView', 'prepareStackTrace',
    'captureStackTrace', 'getThis', 'getFunction', 'Option', 'Audio', 'Text', 'Comment', 'DocumentFragment', 'Range', 'StaticRange',
    'Document', 'DOMParser', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'createContextualFragment', 'click', 'clientInformation'];
  const bicimler = ['var a = `x`;', 'var a = "\\u0041";', 'var a = "\\x41";', 'var a = c["fill"];', "var a = c[ 'fill'];",
    'var a = c.measureText("x")["width"];', 'var a = [c][0]["fill"];', 'var a = y.veri\n  ["baslik"];', 'c.onclick = 1;', 'c.onload=1;', 'c . onerror = 1;'];
  const kodlar = [...sozler.map((s) => 'var _ = "' + s + '";\n' + BASIT), ...bicimler.map((b) => b + '\n' + BASIT)];
  for (let i = 0; i < kodlar.length; i += 3) {
    const k = kabuk();
    const parca = kodlar.slice(i, i + 3).map((kod, j) => ({ id: 's' + j, kod }));
    const h = await k.yukle(parca);
    for (const s of h.sahneler) assert.equal(s.hata, 'yasak', 'reddedilmedi: ' + parca.find((p) => p.id === s.id).kod.split('\n')[0]);
  }
  // yanlış pozitif olmamalı: karşılaştırma (==) ve sözcük içi geçişler serbest
  const k = kabuk();
  const h = await k.yukle([{ id: 'a', kod: 'var onay = 1; if (onay == 1) {}\nvar topla = 2, dongu = 3, yeniden = 4;\n' +
    'var e = ["a", \'b\'], f = [ "c" ]; function g() { return ["x"][0]; } var u = typeof ["y"]; var k0 = {}; if (k0.on == 1) {}\n' +
    'function z0(c) { c.fillText("a", 0, 0); return c.measureText("a").width; } var clicks = 1, ranged = 2;\n' + BASIT }]);
  assert.deepEqual(sonuc(h), { a: 'ok' });
});

test('derleme hatası ve sahne() çağırmayan kod', async () => {
  const k = kabuk();
  const h = await k.yukle([
    { id: 'a', kod: 'sahne(function (c) { c.fillRect(0,0 ; });' },
    { id: 'b', kod: 'var x = 1;' },
    { id: 'c', kod: 'throw new Error("yukleme");' }
  ]);
  assert.deepEqual(sonuc(h), { a: 'derleme', b: 'kayit_yok', c: 'derleme' });
  assert.equal(k.ctx.__dinleyiciSay('error'), 0, 'hata dinleyicisi yükleme sonrası kaldırılmalı');
  assert.equal(k.ctx.kayit, undefined, 'kayit küresel yükleme sonrası silinmeli');
});

test('sahne yalnız kendi kimliğiyle ve bir kez kaydolur', async () => {
  const k = kabuk();
  const h = await k.yukle([
    { id: 'a', kod: 'sahne(function (c) { c.fillRect(1, 1, 1, 1); }); sahne(function (c) { c.fillRect(2, 2, 2, 2); });' },
    { id: 'b', kod: 'sahne(1);' }
  ]);
  assert.deepEqual(sonuc(h), { a: 'ok', b: 'kayit_yok' });
  const ops = k.kare(1, 'a').m.bmp.ops.filter((o) => o[0] === 'fillRect');
  assert.deepEqual(JSON.parse(JSON.stringify(ops)), [['fillRect', 1, 1, 1, 1]]);
});

test('kimlik süzgeci: geçersiz/yinelenen kimlik atlanır, en çok 3 sahne', async () => {
  const k = kabuk();
  const h = await k.yukle([
    { id: 'a b', kod: BASIT }, { id: 'a', kod: BASIT }, { id: 'a', kod: BASIT }, { id: 'x'.repeat(41), kod: BASIT }
  ]);
  assert.deepEqual(Array.from(h.sahneler, (s) => s.id), ['a']);
  const k2 = kabuk();
  const h2 = await k2.yukle(['a', 'b', 'c', 'd'].map((id) => ({ id, kod: BASIT })));
  assert.deepEqual(Array.from(h2.sahneler, (s) => s.id), ['a', 'b', 'c']);
});

test('kare: bmp aktarım listesiyle gider; hata → calisma; bilinmeyen kimlik → kayit_yok; geçersiz ölçü yok sayılır', async () => {
  const k = kabuk();
  await k.yukle([{ id: 'a', kod: BASIT }, { id: 'b', kod: 'sahne(function (c, t) { if (t > 1) throw new Error("x"); c.fillRect(0,0,1,1); });' }]);
  const r = k.kare(1, 'a', 2, 540, 960);
  assert.equal(r.hedef, EBEVEYN);
  assert.equal(r.m.id, 'a');
  assert.equal(r.m.bmp.w, 540);
  assert.equal(r.aktar.length, 1);
  assert.equal(r.aktar[0], r.m.bmp);
  assert.equal(k.kare(2, 'b', 0.5).m.bmp ? 'bmp' : 'yok', 'bmp');
  assert.equal(k.kare(3, 'b', 2).m.hata, 'calisma');
  assert.equal(k.kare(4, 'yok').m.hata, 'kayit_yok');
  k.temizle();
  for (const [n, w, h, t] of [[5, 8, 960, 1], [6, 540, 5000, 1], [7, Infinity, 960, 1], [8, 540, 960, NaN]]) {
    k.gonder({ v: 1, tur: 'kare', n, id: 'a', t, w, h });
  }
  k.gonder({ v: 1, tur: 'kare', n: 'x', id: 'a', t: 1, w: 540, h: 960 });
  k.gonder({ v: 1, tur: 'kare', n: 9, id: 'a'.repeat(41), t: 1, w: 540, h: 960 });
  assert.equal(k.turler('kare').length, 0);
});

test('y dondurulmuş; çizim durumu kareler arasında sızmaz (reset/save/restore)', async () => {
  const k = kabuk();
  await k.yukle([{ id: 'a', kod: 'sahne(function (c, t, y) { var d = Object.isFrozen(y) && Object.isFrozen(y.palet) && Object.isFrozen(y.veri); try { y.w = 1; } catch (e) {} c.fillRect(d ? 1 : 0, y.w, 0, 0); c.translate(5, 5); });' }]);
  const ops = k.kare(1, 'a', 1, 540, 960).m.bmp.ops;
  assert.equal(ops[0][0], 'reset');
  assert.deepEqual([...ops.find((o) => o[0] === 'fillRect')], ['fillRect', 1, 540, 0, 0]);
  assert.equal(ops.at(-1)[0], 'restore');
});

test('tohum: aynı proje → aynı çizim; farklı kimlik → farklı rnd; Math.random/Date.now/performance.now sabitlenir', async () => {
  const kod = 'sahne(function (c, t, y) { c.fillRect(y.rnd(), Math.random(), Date.now(), performance.now()); c.fillRect(y.tohum, 0, 0, 0); });';
  const cizim = async (id, tohum) => {
    const k = kabuk();
    await k.yukle([{ id, kod }], { tohum });
    return [...k.kare(1, id, 1.5).m.bmp.ops.filter((o) => o[0] === 'fillRect').map((o) => [...o])];
  };
  const a1 = await cizim('a', 7), a2 = await cizim('a', 7), b = await cizim('b', 7), a3 = await cizim('a', 8);
  assert.deepEqual(a1, a2);
  assert.notEqual(a1[0][1], b[0][1]);
  assert.notEqual(a1[0][1], a3[0][1]);
  assert.equal(a1[0][3], 1500);
  assert.equal(a1[0][4], 1500);
  // her kare rng'yi baştan kurar: aynı t → aynı değer
  const k = kabuk();
  await k.yukle([{ id: 'a', kod }], { tohum: 7 });
  const x1 = k.kare(1, 'a', 1.5).m.bmp.ops.find((o) => o[0] === 'fillRect')[1];
  k.kare(2, 'a', 0.2);
  const x2 = k.kare(3, 'a', 1.5).m.bmp.ops.find((o) => o[0] === 'fillRect')[1];
  assert.equal(x1, x2);
});

test('veri ve proje süzülür: metin kırpılır, sayı olmayanlar düşer, palet hex dışı yok sayılır', async () => {
  const k = kabuk();
  const kod = 'sahne(function (c, t, y) { c.fillText(y.veri.baslik.length + "|" + y.veri.sayilar.length + "|" + y.veri.metinler.length + "|" + y.palet.bg + "|" + y.fps + "|" + y.dil, 0, 0); });';
  k.gonder({ v: 1, tur: 'yukle', proje: { w: 1080, h: 1920, fps: 500, dil: 'de', palet: { bg: 'url(x)', fg: '#fff' } },
    sahneler: [{ id: 'a', kod, veri: { baslik: 'x'.repeat(500), sayilar: [1, 'iki', 3, null], metinler: ['a', 2, 'b', 'c', 'd', 'e', 'f', 'g'] } }] });
  await bekle();
  const op = k.kare(1, 'a').m.bmp.ops.find((o) => o[0] === 'fillText');
  assert.equal(op[1], '120|2|5|#111111|30|tr');
});

test('F11d veri: gorsel ve satirlar düz metin (kontrol karakteri boşluk, ≤200 / ≤6×120); alan yoksa veride de yok', async () => {
  const k = kabuk();
  const kod = 'sahne(function (c, t, y) { var v = y.veri; c.fillText(typeof v.gorsel + "|" + (v.gorsel || "").length + "|" + (v.gorsel || "").slice(0, 7) + "|" + (v.satirlar ? v.satirlar.length + ":" + v.satirlar[0].length + ":" + v.satirlar[1] : "yok"), 0, 0); });';
  const satir0 = 'x'.repeat(300), satirlar = [satir0, 'a\nb\tc', 5, null, 'd', 'e', 'f', 'g', 'h'];
  k.gonder({ v: 1, tur: 'yukle', proje: { w: 1080, h: 1920 }, sahneler: [
    { id: 'a', kod, veri: { gorsel: 'mor\u0000\u001fzemin' + 'y'.repeat(400), satirlar } },
    { id: 'b', kod, veri: { baslik: 'eski', metinler: ['a'] } },
    { id: 'c', kod, veri: { gorsel: 7, satirlar: 'dizi değil' } }] });
  await bekle();
  const yazi = (id, n) => k.kare(n, id).m.bmp.ops.find((o) => o[0] === 'fillText')[1];
  assert.equal(yazi('a', 1), 'string|200|mor zem|4:120:a b c', 'kontrol karakterleri tek boşluk; ilk 6 öğe alınır, dizgi olmayanlar düşer (metinler gibi)');
  assert.equal(yazi('b', 2), 'undefined|0||yok', 'standart veride alan açılmaz');
  assert.equal(yazi('c', 3), 'undefined|0||yok', 'yanlış türler düşer');
});

test('yardımcılar (metin, kinetik, şekiller, efekt) hatasız çizer', async () => {
  const k = kabuk();
  const kod = `sahne(function (c, t, y) {
    y.metin(c, y.veri.baslik, { boyut: 80, buyuk: true });
    y.kinetik(c, 'Hızlı büyüme', t, { stil: 'olcek' });
    y.daire(c, 100, 100, 40, { dolgu: y.palet.vurgu });
    y.kutu(c, 10, 10, 100, 50, {});
    y.ok(c, 0, 0, 100, 100, { ilerleme: y.ilerleme });
    y.cizgi(c, 0, 0, 50, 50, {});
    y.cubuk(c, 0, 0, 100, 20, 0.5, {});
    y.halka(c, 200, 200, 50, 0.7, {});
    y.parcacik(c, 30, t, {});
    y.izgara(c, t, {});
    c.fillText(y.sayac(1250, y.ilerleme, { sonEk: '%' }) + y.gurultu(1, 2), 0, 0);
    y.efekt.spot(c, 100, 100, 50, {}); y.efekt.ucAdim(c, t, { etiketler: ['a', 'b', 'c'] });
    y.efekt.kapanisHapi(c, 'Hemen dene', t, {}); c.fillRect(y.efekt.sarkac(t), y.ease.inOut(0.5), y.aralik(t, 0, 2), y.vurus(t));
  });`;
  const h = await k.yukle([{ id: 'a', kod, veri: { baslik: 'Satışlar' } }]);
  assert.deepEqual(sonuc(h), { a: 'ok' });
  for (const [n, t] of [[1, 0], [2, 1.3], [3, 3.9]]) {
    const r = k.kare(n, 'a', t);
    assert.ok(r.m.bmp, 't=' + t + ' kare hatası: ' + r.m.hata);
  }
});

test('kapatılan küreseller undefined, zamanlayıcılar etkisiz, gölgeli adlar sahnede undefined', async () => {
  const k = kabuk({ denetimsiz: true });
  const kod = 'sahne(function (c) { var a = [typeof fetch, typeof XMLHttpRequest, typeof Image, typeof setTimeout, typeof queueMicrotask, typeof Function, typeof kayit, typeof history]; c.fillText(a.join(","), 0, 0); });';
  await k.yukle([{ id: 'a', kod }]);
  assert.equal(k.kare(1, 'a').m.bmp.ops.find((o) => o[0] === 'fillText')[1], 'undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined');
  for (const ad of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'open', 'Image', 'eval', 'RTCPeerConnection',
    'Option', 'Audio', 'Text', 'Comment', 'DocumentFragment', 'Range', 'StaticRange', 'Document', 'DOMParser', 'clientInformation']) {
    assert.equal(k.ctx[ad], undefined, ad + ' kapatılmadı');
  }
  assert.equal(k.ctx.navigator.sendBeacon, undefined);
  assert.equal(k.ctx.setTimeout(() => {}, 1), 0);
  assert.equal(k.ctx.__kacti, undefined);
});

test('kapat: sonraki kareler yanıtlanmaz, nabız durur', async () => {
  const k = kabuk();
  await k.yukle([{ id: 'a', kod: BASIT }]);
  k.gonder({ v: 1, tur: 'kapat' });
  k.temizle();
  assert.equal(k.kare(1, 'a'), null);
  assert.ok(k.ctx.__araliklar[0].iptal);
  k.ctx.__araliklar[0].f();
  assert.equal(k.giden().length, 0);
});

// ---- statik denetim KAPALIYKEN kaçış girişimleri (derinlemesine savunma) ----
const KACIS = {
  diziYapici: "var k = 'con' + 'structor'; var F = [][k][k]; F('return glob' + 'alThis')().__kacti = 'dizi';",
  yardimciYapici: "var k = 'con' + 'structor'; y.metin[k]('return glob' + 'alThis')().__kacti = 'yardimci';",
  tuvalYapici: "var k = 'con' + 'structor'; c[k][k]('return glob' + 'alThis')().__kacti = 'tuval';",
  tuvalSinifi: "var k = 'con' + 'structor'; c.canvas[k][k]('return glob' + 'alThis')().__kacti = 'tuvalSinif';",
  uretec: "var k = 'con' + 'structor'; (function* () {})[k]('yield glob' + 'alThis')().next().value.__kacti = 'uretec';",
  yiginIzi: "Error['prepare' + 'StackTrace'] = function (e, s) { return s; }; var s = new Error('x').stack; s[0]['get' + 'This']().__kacti = 'yigin';",
  zamanlayici: "(0, setTimeout)(function () {}, 0); __kacti = 'zaman';",
  dolayliEval: "var e = (0, [].map)['con' + 'structor']; e('__kacti = 1')();"
};

test('statik denetim kapalıyken: hesaplanmış "constructor"/yığın izi/zamanlayıcı yoluyla küresele ulaşılamaz', async () => {
  for (const [ad, govde] of Object.entries(KACIS)) {
    // çizim anında
    const k = kabuk({ denetimsiz: true });
    const h = await k.yukle([{ id: 'a', kod: 'sahne(function (c, t, y) { ' + govde + ' });' }]);
    assert.deepEqual(sonuc(h), { a: 'ok' }, ad);
    const r = k.kare(1, 'a');
    assert.equal(r.m.hata, 'calisma', ad + ' çizimde hata vermeliydi');
    assert.equal(k.ctx.__kacti, undefined, ad + ' kaçtı (çizim)');
    // yükleme anında (sahne dışında üst düzey kod) — tuval/y yok, yalnız kurucu yolları
    if (/^(diziYapici|uretec|yiginIzi|zamanlayici|dolayliEval)$/.test(ad)) {
      const k2 = kabuk({ denetimsiz: true });
      const h2 = await k2.yukle([{ id: 'a', kod: govde + '\nsahne(function () {});' }]);
      assert.deepEqual(sonuc(h2), { a: 'derleme' }, ad + ' yüklemede');
      assert.equal(k2.ctx.__kacti, undefined, ad + ' kaçtı (yükleme)');
    }
  }
});

test('statik denetim açıkken kaçış örnekleri ya "yasak" olur ya da çizimde hata verir; küresele ulaşamaz', async () => {
  for (const [ad, g] of Object.entries(KACIS)) {
    const k = kabuk();
    const h = await k.yukle([{ id: 'a', kod: 'sahne(function (c, t, y) { ' + g + ' });' }]);
    const s = h.sahneler[0];
    if (s.ok) assert.equal(k.kare(1, 'a').m.hata, 'calisma', ad);
    else assert.equal(s.hata, 'yasak', ad);
    assert.equal(k.ctx.__kacti, undefined, ad + ' kaçtı');
  }
});

test('test/kotu sahnelerinin hepsi statik denetimde reddedilir', async () => {
  const dizin = path.join(KOK, 'kotu');
  const dosyalar = fs.readdirSync(dizin).filter((f) => f.endsWith('.js')).sort();
  assert.ok(dosyalar.length >= 7, 'kotu/ en az 7 sahne içermeli');
  for (const f of dosyalar) {
    const k = kabuk();
    const h = await k.yukle([{ id: 'a', kod: fs.readFileSync(path.join(dizin, f), 'utf8') }]);
    assert.notEqual(h.sahneler[0].ok, true, f + ' statik denetimi geçti');
    assert.ok(['yasak', 'boyut'].includes(h.sahneler[0].hata), f + ': ' + h.sahneler[0].hata);
  }
});

test('_headers: CSP ağ/çerçeve/işçi kapalı, frame-ancestors yalnız ebeveyn; kabuk EBEVEYN ile aynı', () => {
  const h = fs.readFileSync(path.join(KOK, '..', 'public', '_headers'), 'utf8');
  const csp = h.match(/Content-Security-Policy: (.+)/)[1];
  for (const p of ["default-src 'none'", "connect-src 'none'", "worker-src 'none'", "frame-src 'none'", "form-action 'none'",
    "base-uri 'none'", "img-src data: blob:", 'frame-ancestors ' + EBEVEYN]) assert.ok(csp.includes(p), p);
  assert.ok(!/unsafe-eval/.test(csp), 'unsafe-eval olmamalı');
  assert.ok(/X-Content-Type-Options: nosniff/.test(h));
  assert.ok(/Referrer-Policy: no-referrer/.test(h));
  assert.ok(HTML.includes('var EBEVEYN = "' + EBEVEYN + '"'));
  // kabuk harici kaynak yüklemez
  assert.ok(!/<script[^>]+src=|<link[^>]+href=["']?https?:/i.test(HTML));
  for (const f of ['manrope-latin.woff2', 'manrope-latin-ext.woff2']) assert.ok(fs.statSync(path.join(KOK, '..', 'public', 'fonts', f)).size > 1000, f);
});

// F11d inceleme (F3): kabuk değişince yeni ad (k2); immutable önbellek yüzünden k1.html bir sürüm boyunca BAYT BAYT aynı durur
test('k1.html eski istemciler için değişmeden durur; k2 ondan ayrı dosya', async () => {
  const { createHash } = await import('node:crypto');
  const k1 = fs.readFileSync(path.join(KOK, '..', 'public', 'k1.html'));
  assert.equal(createHash('sha256').update(k1).digest('hex'), 'f307f8cb5139c11dc33b54a0491302ddf87192cfe2eb83748c6938c96dcceb56');
  assert.notEqual(k1.toString('utf8'), HTML);
  assert.ok(HTML.includes('kabuğu k2'));
});
