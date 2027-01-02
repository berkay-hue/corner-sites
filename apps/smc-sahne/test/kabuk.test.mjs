// smc-sahne kabuk k2 + k3 birim testleri (node:test + vm). Kabuğun <script>'i ayrı bir vm bağlamında (ayrı realm) çalışır;
// tarayıcı nesneleri (document, parent, OffscreenCanvas, zamanlayıcılar) bağlamın İÇİNDE sahte olarak kurulur ki
// sahne kodu ana realm'e (node process) hiçbir nesne üzerinden ulaşamasın. Gerçek tarayıcı güvenliği: test/guvenlik.mjs.
import { test as nodeTest } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.dirname(fileURLToPath(import.meta.url));
// Ortak testler iki kabukta da koşar (k3, k2'nin tam üst kümesi olmalı); k3'e özgü testler dosyanın sonunda.
const SURUMLER = ['k2', 'k3', 'k5', 'kp1', 'k6', 'k7'].map((ad) => {
  const HTML = fs.readFileSync(path.join(KOK, '..', 'public', ad + '.html'), 'utf8');
  return { ad, HTML, KAYNAK: HTML.match(/<script>([\s\S]*?)<\/script>/)[1] };
});
const EBEVEYN = 'https://app.socialmediacorner.co';
const STATIK_SATIR = "if (YASAK_RE.test(kod) || YASAK_BICIM.test(kod)) return 'yasak';";

// Bağlam içi tarayıcı taklidi. Ana realm'den hiçbir fonksiyon/nesne içeri verilmez.
const ONSOZ = `
var window = globalThis;
(function () {
  var g = globalThis, _ev = eval, dinle = { message: [], error: [] }, olcekli = false;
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
  // k3: Path2D taklidi; yol dizgesi işlemde 'P2:<d>' olarak görünür (ikon çizimi karşılaştırılabilsin)
  g.Path2D = function Path2D(d) { this.d = typeof d === 'string' ? d : ''; };
  function norm(v) {
    if (typeof v === 'number') return Math.round(v * 1e4) / 1e4;
    if (v instanceof g.Path2D) return 'P2:' + v.d;
    if (typeof v === 'string' || typeof v === 'boolean' || v == null) return v;
    return 'nesne';
  }
  function yeniCtx(tuval) {
    // font, gerçek bağlamdaki gibi ön örnekte (prototip) erişimcidir: kabuğun font kelepçesi bunu bulup örneğe sarar.
    // Yazım her zaman ['=font', v] olarak kaydedilir (kelepçeli ya da değil). __olcekliOlcumAc() sonrası genişlik
    // fontun px boyutuyla ölçeklenir (karakter başına 0,5 em); kapalıyken eskisi gibi karakter başına 10.
    var ops = [], fontDeger = '10px sans-serif', onOrnek = {};
    Object.defineProperty(onOrnek, 'font', { configurable: true, enumerable: true,
      get: function () { return fontDeger; },
      set: function (v) { ops.push(['=font', norm(v)]); fontDeger = String(v); } });
    var hedef = Object.create(onOrnek);
    function gradyanYap() { return { addColorStop: function (o, r) { ops.push(['addColorStop', norm(o), norm(r)]); } }; }
    hedef.canvas = tuval; hedef.__ops = ops;
    function pxAl() { var m = /([0-9]*[.]?[0-9]+)px/.exec(fontDeger); return m ? +m[1] : 10; }
    var ozel = {
      measureText: function (s) {
        ops.push(['measureText', String(s)]);
        return { width: String(s).length * (olcekli ? pxAl() * 0.5 : 10), actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 };
      },
      createLinearGradient: function () { ops.push(['createLinearGradient'].concat(Array.prototype.map.call(arguments, norm))); return gradyanYap(); },
      createRadialGradient: function () { ops.push(['createRadialGradient'].concat(Array.prototype.map.call(arguments, norm))); return gradyanYap(); },
      createConicGradient: function () { return { addColorStop: function () {} }; },
      createPattern: function () { return {}; },
      getImageData: function () { return { data: new Uint8ClampedArray(4) }; },
      createImageData: function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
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
      set: function (t, p, v) { if (typeof p === 'string' && p !== 'font') ops.push(['=' + p, norm(v)]); t[p] = v; return true; }
    });
  }
  var bmpNo = 0;
  // yöntemler tarayıcıdaki gibi prototipte (k5 E16: kabuk yerel getContext/transferToImageBitmap'i prototipten önceden alır)
  g.OffscreenCanvas = function OffscreenCanvas(w, h) {
    this.width = w; this.height = h; this.__ctx = null;
  };
  g.OffscreenCanvas.prototype.getContext = function () { return this.__ctx || (this.__ctx = yeniCtx(this)); };
  g.OffscreenCanvas.prototype.transferToImageBitmap = function () {
    var ctx = this.__ctx;
    return { bmp: ++bmpNo, w: this.width, h: this.height, ops: ctx ? ctx.__ops.splice(0) : [] };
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
  g.__olcekliOlcumAc = function () { olcekli = true; };
})();
`;

const bekle = () => new Promise((r) => setImmediate(r));
const sonuc = (hazir) => Object.fromEntries(hazir.sahneler.map((s) => [s.id, s.ok ? 'ok' : s.hata]));
const BASIT = "sahne(function (c, t, y) { c.fillStyle = y.palet.vurgu; c.fillRect(0, 0, y.w * y.ilerleme, y.h); });";

// Sürüme bağlı testler: her sürüm için bir kez koşar (ad öneki k2 / k3). kabuk() ve ciz() dışarı verilir.
function grup(S) {
  const HTML = S.HTML, KAYNAK = S.KAYNAK;
  const test = (ad, f) => nodeTest(S.ad + ' · ' + ad, f);

  function kabuk({ denetimsiz = false, kaynak = KAYNAK, onsozEk = '' } = {}) {
    let src = kaynak;
    if (denetimsiz) {
      assert.ok(src.includes(STATIK_SATIR), 'statik denetim satırı bulunamadı');
      src = src.replace(STATIK_SATIR, '');
    }
    const ctx = vm.createContext({});
    vm.runInContext(ONSOZ, ctx);
    if (onsozEk) vm.runInContext(onsozEk, ctx);
    vm.runInContext(src, ctx, { filename: S.ad + '.html' });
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
      kare(n, id, t = 1, w = 540, h = 960, ek = {}) {
        gonder({ v: 1, tur: 'kare', n, id, t, w, h, ...ek });
        const k = Array.from(ctx.__giden).filter((x) => x.m.tur === 'kare' && x.m.n === n);
        return k.length ? k[k.length - 1] : null;
      }
    };
  }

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
    // k5-* sahneleri bilerek statik denetimi geçer; çalışma anı kancalarını guvenlik.mjs (K5_BEKLENTI) ölçer
    const dosyalar = fs.readdirSync(dizin).filter((f) => f.endsWith('.js') && !f.startsWith('k5-')).sort();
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
  test('k1.html eski istemciler için değişmeden durur; kabuk ondan ayrı dosya', async () => {
    const { createHash } = await import('node:crypto');
    const k1 = fs.readFileSync(path.join(KOK, '..', 'public', 'k1.html'));
    assert.equal(createHash('sha256').update(k1).digest('hex'), 'f307f8cb5139c11dc33b54a0491302ddf87192cfe2eb83748c6938c96dcceb56');
    assert.notEqual(k1.toString('utf8'), HTML);
    assert.ok(HTML.includes('kabuğu ' + S.ad));
  });

  // ---------- okunurluk alt sınırı: MIN = y.w/34 (sistem istemi kural 12; 1080 → 31,8 px, önizleme 540 → 15,9 px) ----------
  const K1_KAYNAK = fs.readFileSync(path.join(KOK, '..', 'public', 'k1.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
  const OLCULER = [[1080, 1920], [540, 960]];
  const minPx = (w) => Math.ceil(w / 34 * 10) / 10;
  // Sahneyi w×h projede w×h karede çizer; ölçüm px'e göre ölçekli (karakter başına 0,5 em). İşlemleri döndürür.
  async function ciz(kod, w, h, { kaynak, t = 3.9, denetimsiz = false } = {}) {
    const k = kabuk(kaynak ? { kaynak, denetimsiz } : { denetimsiz });
    k.ctx.__olcekliOlcumAc();
    const hz = await k.yukle([{ id: 'a', sure: 4, kod, veri: { baslik: 'x' } }], { w, h });
    assert.deepEqual(sonuc(hz), { a: 'ok' });
    const r = k.kare(1, 'a', t, w, h);
    assert.ok(r.m.bmp, 'kare hatası: ' + r.m.hata);
    return JSON.parse(JSON.stringify(r.m.bmp.ops));
  }
  const fontPx = (ops) => ops.filter((o) => o[0] === '=font').map((o) => +/(\d*\.?\d+)px/.exec(o[1])[1]);
  const yazilar = (ops) => ops.filter((o) => o[0] === 'fillText').map((o) => o[1]);
  const sonFont = (ops) => ops.filter((o) => o[0] === '=font').pop()[1];

  test('MIN: istenen küçük boyut MIN\'e çıkar (y.metin, y.kinetik); ağırlık "normal" 500 olur (1080 ve 540)', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w);
      const ops = await ciz(`sahne(function (c, t, y) {
        var r = y.metin(c, 'Kısa yazı', { boyut: 5, agirlik: 'normal' });
        c.fillText('R' + r.satir, 0, 0);
      });`, w, h);
      assert.ok(fontPx(ops).every((p) => p >= M), w + ': MIN altı font ' + fontPx(ops));
      assert.ok(sonFont(ops).startsWith('500 ' + M.toFixed(1) + 'px '), w + ': ' + sonFont(ops));
      assert.deepEqual(yazilar(ops), ['Kısa yazı', 'R1']);
      const kin = await ciz(`sahne(function (c, t, y) { y.kinetik(c, 'Hızlı büyüme burada', t, { boyut: y.w / 100 }); });`, w, h);
      assert.ok(fontPx(kin).length && fontPx(kin).every((p) => p >= M), w + ': kinetik ' + fontPx(kin));
      assert.ok(sonFont(kin).startsWith('700 ' + M.toFixed(1) + 'px '), w + ': kinetik ' + sonFont(kin));
      assert.deepEqual(yazilar(kin), ['Hızlı', 'büyüme', 'burada']);
    }
  });

  test('MIN: uzun metin MIN\'de 3–4 satıra iner, hâlâ sığmazsa 4. satır "…" ile kesilir; hiçbir satır taşmaz (1080 ve 540)', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w), maxG = w / 2, kelime = (n) => Array(n).fill('kelime').join(' ');
      for (const [n, satir] of [[12, 3], [14, 4], [40, 4]]) {
        const ops = await ciz(`sahne(function (c, t, y) {
          var r = y.metin(c, '${kelime(n)}', { boyut: y.w / 20, maxGenislik: y.w / 2 });
          c.fillText('R' + r.satir, 0, 0);
        });`, w, h);
        assert.ok(fontPx(ops).every((p) => p >= M), w + '/' + n + ': MIN altı font ' + fontPx(ops));
        assert.ok(sonFont(ops).startsWith('700 ' + M.toFixed(1) + 'px '), w + '/' + n + ': ' + sonFont(ops));
        const s = yazilar(ops);
        assert.equal(s.pop(), 'R' + satir, w + '/' + n);
        assert.equal(s.length, satir);
        for (const x of s) assert.ok(x.length * M * 0.5 <= maxG + 1e-9, w + '/' + n + ': taşan satır ' + x);
        if (n === 40) assert.ok(s[3].endsWith('…') && !s.slice(0, 3).some((x) => x.includes('…')), w + ': kesme ' + s);
        else assert.equal(s.join(' '), kelime(n), w + '/' + n + ': metin kaybolmamalı');
      }
      // tek sözcük bile sığmıyorsa o satır da "…" ile kısalır
      const tek = await ciz(`sahne(function (c, t, y) { y.metin(c, '${'a'.repeat(80)}', { boyut: 1, maxGenislik: y.w / 4 }); });`, w, h);
      const t1 = yazilar(tek);
      assert.equal(t1.length, 1);
      assert.ok(t1[0].endsWith('…') && t1[0].length * M * 0.5 <= w / 4 + 1e-9, w + ': ' + t1[0]);
    }
  });

  test('MIN: sığan metin eskisiyle (k1 kabuğu) bayt bayt aynı çizilir (1080 ve 540)', async () => {
    const kod = `sahne(function (c, t, y) {
      y.metin(c, 'Büyük başlık burada', { boyut: y.w / 12, agirlik: 800 });
      y.metin(c, 'İki satıra sarılan biraz daha uzun bir alt başlık', { boyut: y.w / 18, y: y.h * 0.7, hiza: 'sol', x: y.w * 0.1 });
      y.metin(c, 'Sığmayıp biraz küçülen ama MIN üstünde kalan uzun bir metin satırı', { boyut: y.w / 14, satir: 2, y: y.h * 0.3 });
      y.kinetik(c, 'Hızlı büyüme', t, { boyut: y.w / 15, stil: 'olcek' });
      y.metin(c, 1250, { boyut: y.w / 10, agirlik: 600, buyuk: true });
    });`;
    for (const [w, h] of OLCULER) {
      const yeni = await ciz(kod, w, h), eski = await ciz(kod, w, h, { kaynak: K1_KAYNAK });
      assert.deepEqual(yeni, eski, w + ': sığan metin değişmemeli');
      assert.ok(fontPx(yeni).every((p) => p >= minPx(w)));
    }
  });

  test('MIN: kabuğun iç yazıları (efekt.ucAdim etiketi, efekt.kapanisHapi) MIN altına inmez; hap tek satır kalır (1080 ve 540)', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w);
      const ops = await ciz(`sahne(function (c, t, y) {
        y.efekt.ucAdim(c, t, { etiketler: ['Keşfet', 'Planla ve hazırla', 'Büyü'] });
        y.efekt.kapanisHapi(c, 'Hemen ücretsiz deneyin ve farkı bugün kendiniz görün lütfen', t, { boyut: 4 });
      });`, w, h);
      const px = fontPx(ops);
      assert.ok(px.length && px.every((p) => p >= M), w + ': MIN altı font ' + px);
      const s = yazilar(ops);
      assert.ok(s.includes('Keşfet') && s.includes('Büyü'), w + ': ' + s);
      const hap = s.filter((x) => x.startsWith('Hemen'));
      assert.equal(hap.length, 1, w + ': hap tek satır olmalı ' + s);
      assert.ok(hap[0].endsWith('…') && hap[0].length * M * 0.35 <= w, w + ': ' + hap[0]);
    }
  });

  test('MIN: sahne kodunun c.font yazımı MIN\'e kelepçelenir; büyük boyut ve px dışı değer dokunulmaz (1080 ve 540)', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w);
      const ops = await ciz(`sahne(function (c, t, y) {
        c.font = '700 10px ' + y.font; c.fillText('a', 0, 0);
        c.font = '12px serif'; c.fillText(c.font, 0, 0);
        c.font = 'italic bold 3.5px/1.2 ' + y.font;
        c.font = '800 ' + (y.w / 10) + 'px ' + y.font;
        c.font = 'bold 1em serif';
      });`, w, h);
      const f = ops.filter((o) => o[0] === '=font').map((o) => o[1]);
      assert.ok(f[0].startsWith('700 ' + M + 'px '), w + ': ' + f[0]);
      assert.equal(f[1], M + 'px serif');
      assert.deepEqual(yazilar(ops), ['a', M + 'px serif'], 'okuma kelepçeli değeri verir');
      assert.ok(f[2].startsWith('italic bold ' + M + 'px/1.2 '), w + ': ' + f[2]);
      assert.ok(f[3].startsWith('800 ' + (w / 10) + 'px '), w + ': ' + f[3]);
      assert.equal(f[4], 'bold 1em serif');
    }
  });

  test('MIN: dönen ölçü MIN boyutla hesaplanır; açık satir:1 tek satırda kalır ve "…" ile kesilir (1080 ve 540)', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w), kelime = Array(40).fill('kelime').join(' ');
      const ops = await ciz(`sahne(function (c, t, y) {
        var r = y.metin(c, 'Kısa', { boyut: 2 });
        c.fillText('H' + r.h, 0, 0);
        var s = y.metin(c, '${kelime}', { boyut: y.w / 20, maxGenislik: y.w / 2, satir: 1 });
        c.fillText('S' + s.satir, 0, 0);
      });`, w, h);
      const s = yazilar(ops);
      assert.ok(+s[1].slice(1) >= M * 1.15 - 1e-9, w + ': h ' + s[1]);
      assert.equal(s[s.length - 1], 'S1', w + ': açık satir:1 genişletilmemeli');
      assert.equal(s.length, 4, w + ': ' + s);
      assert.ok(s[2].endsWith('…') && s[2].length * M * 0.5 <= w / 2 + 1e-9, w + ': ' + s[2]);
    }
  });

  test('F11d-6: kesirli satir (1.2) satır sayısı değil — büyük başlık küçülmek yerine sarılır; tam sayı satir:1 yine tek satır', async () => {
    for (const [w, h] of OLCULER) {
      const ops = await ciz(`sahne(function (c, t, y) {
        var a = y.metin(c, 'Gülümsemene yeniden güven.', { boyut: y.w / 12, maxGenislik: y.w * 0.8, satir: 1.2 });
        c.fillText('A' + a.satir, 0, 0);
        var b = y.metin(c, 'Gülümsemene yeniden güven.', { boyut: y.w / 12, maxGenislik: y.w * 0.8, satir: 1 });
        c.fillText('B' + b.satir, 0, 0);
      });`, w, h);
      const s = yazilar(ops);
      const ai = s.findIndex(x => /^A\d$/.test(x)), bi = s.findIndex(x => /^B\d$/.test(x));
      assert.ok(+s[ai].slice(1) >= 2, w + ': kesirli satir sarılmalı ' + s);
      assert.equal(s[bi], 'B1', w + ': tam sayı satir:1 korunur ' + s);
    }
  });

  test('MIN: "…" kesmesi vekil çiftini (emoji) bölmez', async () => {
    for (const [w, h] of OLCULER) {
      const ops = await ciz(`sahne(function (c, t, y) { y.metin(c, '${'😀'.repeat(60)}', { boyut: 1, maxGenislik: y.w / 4 }); });`, w, h);
      const s = yazilar(ops);
      assert.equal(s.length, 1);
      assert.ok(s[0].endsWith('…'), w + ': ' + s[0]);
      assert.ok(!/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(s[0]), w + ': yalnız vekil ' + s[0]);
    }
  });

  test('ağırlık eşlemesi: adlar en az 500, tam yüzlük dizge sayı olur, bilinmeyen/onaltılık/prototip adları 700', async () => {
    const beklenen = [[400, 400], [900, 900], [1000, 700], [50, 700], ["'normal'", 500], ["' NORMAL '", 500], ["'light'", 500],
      ["'medium'", 500], ["'semibold'", 600], ["'bold'", 700], ["'black'", 800], ["'600'", 600], ["'0x1F4'", 700], ["'1e2'", 700],
      ["'constructor'", 700], ["'__proto__'", 700], ['null', 700]];
    const kod = 'sahne(function (c, t, y) {' + beklenen.map(([a]) => `y.metin(c, 'a', { boyut: y.w / 10, agirlik: ${a} });`).join('') + '});';
    const ops = await ciz(kod, 1080, 1920, { denetimsiz: true }); // 'constructor'/'__proto__' statik denetimde yasak sözcük
    const f = ops.filter((o) => o[0] === '=font').map((o) => +o[1].split(' ')[0]);
    // her y.metin çağrısı fontu iki kez yazar (yerleşim + çizim)
    assert.deepEqual(f.filter((_, i) => i % 2 === 0), beklenen.map(([, b]) => b));
  });

  test('font kelepçesi tuval örneğinde değiştirilemez erişimcidir; sahne kodu onu yeniden tanımlayıp silemez', async () => {
    for (const [w, h] of OLCULER) {
      const M = minPx(w);
      const ops = await ciz(`sahne(function (c, t, y) {
        var d = Object.getOwnPropertyDescriptor(c, 'font');
        c.fillText(String(!!d) + '/' + String(d && d.configurable) + '/' + String(d && typeof d.set), 0, 0);
        var tanim = 'ok';
        try { Object.defineProperty(c, 'font', { value: '1px serif', writable: true }); tanim = 'acik'; } catch (e) { tanim = 'kapali'; }
        var sil = 'ok';
        try { sil = String(delete c.font); } catch (e) { sil = 'kapali'; }
        c.fillText(tanim + '/' + sil + '/' + String(!!Object.getOwnPropertyDescriptor(c, 'font')), 0, 0);
        c.font = '2px serif';
        c.fillText(c.font, 0, 0);
      });`, w, h, { denetimsiz: true });
      const s = yazilar(ops);
      assert.equal(s.length, 3, w + ': ' + s);
      assert.equal(s[0], 'true/false/function');
      assert.match(s[1], /^kapali[/](false|kapali)[/]true$/);
      assert.equal(s[2], M + 'px serif');
    }
  });

  return { kabuk, ciz };
}
const [K2, K3, K5, KP1, K6, K7] = SURUMLER.map(grup);

// ================= k3'e özgü (F12-2): ikon, sekil, egri, gradyan, golge, hacim, doku, titre =================
const test = nodeTest;
const K3_KAYNAK = SURUMLER[1].KAYNAK;
const IKON_JSON = JSON.parse(fs.readFileSync(path.join(KOK, '..', 'araclar', 'ikon-adlari.json'), 'utf8'));
const Y_K2 = ['w', 'h', 'sure', 'ilerleme', 'fps', 'guvenli', 'rnd', 'tohum', 'palet', 'font', 'dil', 'veri', 'ease', 'aralik', 'vurus',
  'metin', 'kinetik', 'daire', 'kutu', 'ok', 'cizgi', 'cubuk', 'halka', 'parcacik', 'izgara', 'gurultu', 'sayac', 'efekt'];
const Y_YENI = ['ikon', 'sekil', 'egri', 'gradyan', 'golge', 'hacim', 'doku'];
// Tek sahneyi çizer, işlemleri düz JSON olarak döndürür (k3 varsayılan; kabukYap: K2.kabuk ile k2).
async function cizK(kod, { kabukYap = K3.kabuk, denetimsiz = false, tohum = 42, t = 1, w = 1080, h = 1920, palet } = {}) {
  const k = kabukYap({ denetimsiz });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod, veri: { baslik: 'x' } }], { tohum, w, h, ...(palet ? { palet } : {}) });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, kod.slice(0, 120));
  const r = k.kare(1, 'a', t, w, h);
  assert.ok(r.m.bmp, 'kare hatası: ' + r.m.hata);
  const fazla = k.giden().filter((x) => !['nabiz', 'hazir', 'kare'].includes(x.m.tur));
  assert.equal(fazla.length, 0, 'beklenmeyen mesaj: ' + JSON.stringify(fazla.map((x) => x.m)));
  return JSON.parse(JSON.stringify(r.m.bmp.ops));
}
// '|' ile başlayan fillText işaretlerine göre işlemleri parçalar: { işaret: [işlemler] }; '|~' bitiş işaretidir
// (sahneden sonra kabuğun kendi restore'u son parçaya karışmasın)
function parcala(ops) {
  const p = {};
  let ad = null;
  for (const o of ops) {
    if (o[0] === 'fillText' && o[1] === '|~') { ad = null; continue; }
    if (o[0] === 'fillText' && typeof o[1] === 'string' && o[1].startsWith('|')) { ad = o[1].slice(1); p[ad] = []; continue; }
    if (ad !== null) p[ad].push(o);
  }
  return p;
}
const ikonCizdi = (ops) => ops.some((o) => o[0] === 'stroke' && typeof o[1] === 'string' && o[1].startsWith('P2:'));
const yerTutucu = (ops) => !ikonCizdi(ops) && ops.some((o) => o[0] === 'fill' && o.length === 1);

test('k3: y anahtarlarının tam listesi (k2 anahtarları aynı sırada + 7 yeni); k2 değişmedi', async () => {
  const kod = 'sahne(function (c, t, y) { c.fillText("|" + Object.keys(y).join(","), 0, 0); });';
  const al = (ops) => ops.find((o) => o[0] === 'fillText')[1].slice(1).split(',');
  assert.deepEqual(al(await cizK(kod)), [...Y_K2, ...Y_YENI]);
  assert.deepEqual(al(await cizK(kod, { kabukYap: K2.kabuk })), Y_K2);
});

test('k3: yeni yardımcıların hepsi undefined döndürür; bozuk argümanla atmaz', async () => {
  const ops = await cizK(`sahne(function (c, t, y) {
    var r = [y.ikon(c, 'kalp', 100, 100, 80), y.sekil(c, 'blob', 100, 100, 80, 80), y.egri(c, [[0, 0], [50, 50], [90, 10]]),
      y.gradyan(c, 'dogrusal', 0, 0, 10, 10, ['vurgu']), y.golge(c, {}), y.golge(c, null), y.hacim(c, 'daire', 50, 50, 40, 40),
      y.doku(c, 'gren'), y.ikon(), y.sekil(c, 'yok', 0, 0, 1, 1), y.sekil(null), y.egri(c, 5), y.egri(c, [[0, 0]]), y.gradyan(c),
      y.golge(), y.hacim(c, 'blob', 0, 0, -1, 4), y.doku(c, 'yok'), y.doku(5, 'gren'), y.ikon(c, 'kalp', NaN, 0, 10), y.ikon(5, 'kalp', 0, 0)];
    c.fillText('|' + r.map(function (v) { return typeof v; }).join(','), 0, 0);
  });`);
  const s = ops.find((o) => o[0] === 'fillText' && o[1].startsWith('|'))[1];
  assert.equal(s, '|' + Array(20).fill('undefined').join(','));
});

test('k3: aynı tohum → aynı işlemler (ikon 4 stil, ilerleme, blob, titre); farklı o.tohum → farklı blob', async () => {
  const kod = (tb) => `sahne(function (c, t, y) {
    y.ikon(c, 'kahve fincanı', 200, 200, 120, { stil: 'cizgi' }); y.ikon(c, 'roket', 400, 200, 120, { stil: 'dolu' });
    y.ikon(c, 'kalp', 600, 200, 120, { stil: 'ton', renk: 'ikincil' }); y.ikon(c, 'kupa', 800, 200, 120, { stil: 'rozet', bicim: 'squircle' });
    y.ikon(c, 'hedef', 200, 500, 90, { ilerleme: 0.4, kalinlik: 3 });
    c.fillText('|blob', 0, 0); y.sekil(c, 'blob', 300, 900, 300, 260, { tohum: ${tb} });
    c.fillText('|titre', 0, 0); y.sekil(c, 'squircle', 700, 900, 300, 260, { titre: 1 }); y.daire(c, 300, 1400, 120, { titre: 0.8 });
  });`;
  const a = await cizK(kod(3)), b = await cizK(kod(3)), d = await cizK(kod(4));
  assert.deepEqual(a, b);
  assert.ok(ikonCizdi(a));
  const pa = parcala(a), pd = parcala(d);
  assert.notDeepEqual(pa.blob, pd.blob, 'farklı o.tohum aynı blob verdi');
  assert.deepEqual(pa.titre, pd.titre);
  assert.ok(a.some((o) => o[0] === 'setLineDash'), 'ilerleme < 1 setLineDash kullanmalı');
  // proje tohumu değişince titre ve tohumsuz blob da değişir
  const e = await cizK(kod(3), { tohum: 43 });
  assert.notDeepEqual(parcala(e).titre, pa.titre);
});

test('k3: bilinmeyen/yanlış türde ad atmaz, mesaj göndermez, tohumlu yer tutucu çizer', async () => {
  const adlar = ["'zzqqxx_yok'", "''", "'" + 'a'.repeat(61) + "'", '42', 'null', 'undefined', "['kalp']", '{ toString: function () { return "kalp"; } }',
    '{ toString: function () { throw new Error("tuzak"); } }', "{ valueOf: function () { return 1; } }", "'k a l p'", "'__x__'"];
  const kod = 'sahne(function (c, t, y) {' + adlar.map((a, i) => `c.fillText('|${i}', 0, 0); y.ikon(c, ${a}, 100, 100, 80);`).join('') +
    "c.fillText('|son', 0, 0); y.ikon(c, 'kalp', 100, 100, 80); });";
  const p = parcala(await cizK(kod));
  adlar.forEach((a, i) => assert.ok(yerTutucu(p[i]), 'yer tutucu değil: ' + a));
  assert.ok(ikonCizdi(p.son));
  // farklı adlar farklı leke, aynı ad aynı leke
  const p2 = parcala(await cizK(kod));
  assert.deepEqual(p2[0], p[0]);
  assert.notDeepEqual(p[0], p[11]);
});

function adListesi() {
  const kanon = IKON_JSON.ikonlar.map((x) => x.ad);
  const es = IKON_JSON.ikonlar.flatMap((x) => (x.esanlam || []).map((e) => [e, x.ad]));
  return { kanon, es };
}
test('k3: her kanonik ad gerçek ikon çizer (yer tutucu değil); her eşanlam kanonik adıyla aynı işlemleri üretir', async () => {
  const { kanon, es } = adListesi();
  assert.ok(kanon.length >= 150, 'ikon sayısı ' + kanon.length);
  const hepsi = [...kanon, ...es.map((x) => x[0])];
  const parca = [];
  for (let i = 0; i < hepsi.length; i += 150) parca.push(hepsi.slice(i, i + 150));
  const P = {};
  for (const liste of parca) {
    const kod = `sahne(function (c, t, y) { var A = "${liste.join(' ')}".split(" ");
      for (var i = 0; i < A.length; i++) { c.fillText("|" + A[i], 0, 0); y.ikon(c, A[i], 300, 300, 96, { stil: "dolu" }); y.ikon(c, A[i], 600, 600, 48, { ilerleme: 0.5 }); } c.fillText("|~", 0, 0); });`;
    assert.ok(Buffer.byteLength(kod) <= 12288);
    Object.assign(P, parcala(await cizK(kod)));
  }
  for (const k of kanon) assert.ok(ikonCizdi(P[k]) && !yerTutucu(P[k]), 'ikon çizilmedi: ' + k);
  for (const [e, k] of es) assert.deepEqual(P[e], P[k], 'eşanlam ' + e + ' → ' + k);
  // iki farklı kanonik ad aynı çizimi vermez
  const gor = new Map();
  for (const k of kanon) {
    const imza = JSON.stringify(P[k]);
    assert.ok(!gor.has(imza), k + ' ile ' + gor.get(imza) + ' aynı çizim');
    gor.set(imza, k);
  }
});

test('k3: ad çözümü — Türkçe harf/büyük harf/boşluk katlanır, basit ekler atılır', async () => {
  const ciftler = [['Kahve Fincanı', 'kahve_fincani'], ['KİTAP', 'kitap'], ['kitaplar', 'kitap'], ['roketler', 'roket'],
    ['  Kalp ', 'kalp'], ['Otomobil', 'araba'], ['kupası', 'kupa'], ['hedefleri', 'hedef'], ['yeni-ev', 'ev']];
  const kod = 'sahne(function (c, t, y) {' + ciftler.map(([a, k], i) => `c.fillText('|a${i}', 0, 0); y.ikon(c, '${a}', 100, 100, 80);` +
    `c.fillText('|k${i}', 0, 0); y.ikon(c, '${k}', 100, 100, 80);`).join('') + "c.fillText('|~', 0, 0); });";
  const p = parcala(await cizK(kod));
  ciftler.forEach(([a, k], i) => { assert.ok(ikonCizdi(p['k' + i]), k); assert.deepEqual(p['a' + i], p['k' + i], a + ' → ' + k); });
});

test('k3: ad ve eşanlamlar YASAK_RE/YASAK_BICIM\'e takılmaz, 4 rakam içermez, katlanmış ASCII; üretilen worker listesi JSON ile aynı', async () => {
  const soz = /var YASAK_SOZ = \[([\s\S]*?)\];/.exec(K3_KAYNAK)[1].replace(/\/\*[\s\S]*?\*\//g, '').match(/'([^']+)'/g).map((s) => s.slice(1, -1));
  assert.ok(soz.includes('constructor') && soz.includes('top') && soz.includes('Text'));
  const YASAK_RE = new RegExp('\\b(' + soz.join('|') + ')\\b');
  const { kanon, es } = adListesi();
  const hepsi = [...kanon, ...es.map((x) => x[0])];
  assert.equal(new Set(hepsi).size, hepsi.length, 'yinelenen ad/eşanlam');
  for (const a of hepsi) {
    assert.ok(!YASAK_RE.test(a) && !YASAK_RE.test(a.replace(/_/g, ' ')), 'yasak sözcük: ' + a);
    assert.ok(!/\d{4}/.test(a), '4 rakam: ' + a);
    assert.match(a, /^[a-z][a-z0-9_]{0,40}$/, 'katlanmış ASCII değil: ' + a);
  }
  for (const x of IKON_JSON.ikonlar) assert.ok((x.esanlam || []).length >= 1 && x.esanlam.length <= 4, x.ad + ' eşanlam sayısı');
  const mod = await import(path.join(KOK, '..', '..', '..', 'form-worker', 'src', 'aivideo-ikon-adlari.js'));
  assert.deepEqual(mod.IKON_ADLARI.map((x) => ({ ...x, esanlam: [...x.esanlam] })),
    IKON_JSON.ikonlar.map((x) => ({ ad: x.ad, kategori: x.kategori, esanlam: x.esanlam || [] })));
  assert.ok(Object.isFrozen(mod.IKON_ADLARI));
  // k3'teki veri bloğu da aynı kanonik adları taşır
  const blok = /\/\*IKON-VERI-BASLA\*\/([\s\S]*?)\/\*IKON-VERI-BIT\*\//.exec(K3_KAYNAK)[1];
  for (const k of kanon) assert.ok(blok.includes(k + ':') || blok.includes("'" + k + "'") || blok.includes('"' + k + '"'), 'blokta yok: ' + k);
});

test('k3: gradyan yalnız palet anahtarı kabul eder; hex/nesne/dizi olmayan → ilk palet rengi (bg)', async () => {
  const palet = { bg: '#101820', fg: '#f5f5f5', vurgu: '#ff7a00', ikincil: '#2a9d8f' };
  const ops = await cizK(`sahne(function (c, t, y) {
    c.fillText('|a', 0, 0); y.gradyan(c, 'dogrusal', 0, 0, 100, 100, ['#ff0000', {}, 'vurgu', 'ikincil', { renk: '#00ff00' }]); c.fillRect(0, 0, 1, 1);
    c.fillText('|b', 0, 0); y.gradyan(c, 'radyal', 50, 50, 80, 50, '#ff0000');
    c.fillText('|c', 0, 0); y.gradyan(c, 'dogrusal', 0, 0, 1, 1, { 0: '#ff0000', length: 1 });
    c.fillText('|d', 0, 0); y.gradyan(c, 'dogrusal', 0, 0, 1, 1, ['constructor', 'toString', 'fg']);
  });`, { palet, denetimsiz: true });
  const p = parcala(ops);
  const duraklar = (x) => x.filter((o) => o[0] === 'addColorStop').map((o) => o[2]);
  assert.deepEqual(duraklar(p.a), ['#101820', '#101820', '#ff7a00', '#2a9d8f', '#101820']);
  assert.equal(p.a[0][0], 'createLinearGradient');
  assert.deepEqual(p.a.find((o) => o[0] === '=fillStyle'), ['=fillStyle', 'nesne']);
  assert.deepEqual(p.b[0], ['createRadialGradient', 50, 50, 0, 50, 50, 30]);
  assert.deepEqual(duraklar(p.b), ['#101820', '#101820']);
  assert.deepEqual(duraklar(p.c), ['#101820', '#101820']);
  assert.deepEqual(duraklar(p.d), ['#101820', '#101820', '#f5f5f5']);
  assert.ok(!JSON.stringify(ops).includes('#ff0000') && !JSON.stringify(ops).includes('#00ff00'), 'hex sızdı');
});

test('k3: titre yokken daire/kutu/cizgi ve tüm k2 yardımcıları k2 ile bayt bayt aynı; titre belirlenimci ve farklı', async () => {
  const yard = `y.metin(c, y.veri.baslik, { boyut: 80, buyuk: true }); y.kinetik(c, 'Hızlı büyüme', t, { stil: 'olcek' });
    y.daire(c, 100, 100, 40, { dolgu: y.palet.vurgu }); y.daire(c, 300, 300, 60, { cizgi: '#ffffff', kalinlik: 4 });
    y.kutu(c, 10, 10, 100, 50, {}); y.kutu(c, 200, 400, 300, 120, { r: 30, dolgu: 'vurgu', cizgi: '#000000' });
    y.ok(c, 0, 0, 100, 100, { ilerleme: y.ilerleme }); y.cizgi(c, 0, 0, 50, 50, {}); y.cizgi(c, 10, 900, 900, 950, { kalinlik: 9, renk: '#00aaff' });
    y.cubuk(c, 0, 0, 100, 20, 0.5, {}); y.halka(c, 200, 200, 50, 0.7, {}); y.parcacik(c, 30, t, {}); y.izgara(c, t, {});
    c.fillText(y.sayac(1250, y.ilerleme, { sonEk: '%' }) + y.gurultu(1, 2), 0, 0);
    y.efekt.spot(c, 100, 100, 50, {}); y.efekt.ucAdim(c, t, { etiketler: ['a', 'b', 'c'] }); y.efekt.kapanisHapi(c, 'Hemen dene', t, {});`;
  const kod = 'sahne(function (c, t, y) {' + yard + '});';
  for (const t of [0, 1.3, 3.9]) {
    for (const [w, h] of [[1080, 1920], [540, 960]]) {
      assert.deepEqual(await cizK(kod, { t, w, h }), await cizK(kod, { t, w, h, kabukYap: K2.kabuk }), 't=' + t + ' ' + w);
    }
  }
  const titreli = 'sahne(function (c, t, y) {' + yard.replace(/\{ ?\}\)/g, '{ titre: 1 })').replace(/(\{ (dolgu|cizgi|r|kalinlik):)/g, '{ titre: 0.7, $2:') + '});';
  assert.ok(titreli.includes('titre: 0.7, dolgu') && titreli.includes('titre: 1 }'));
  const a = await cizK(titreli), b = await cizK(titreli), d = await cizK(kod);
  assert.deepEqual(a, b, 'titre belirlenimci değil');
  assert.notDeepEqual(a, d, 'titre etkisiz');
  // k2 titre seçeneğini yok sayar (eski davranış korunur)
  assert.deepEqual(await cizK(titreli, { kabukYap: K2.kabuk }), await cizK(kod, { kabukYap: K2.kabuk }));
});

test('k3: sekil türlerinin hepsi kapalı yol çizer; bilinmeyen tür çizmez; titre noktaları oynatır', async () => {
  const turler = ['squircle', 'kapsul', 'blob', 'damla', 'yaprak', 'kemer', 'dalga', 'bulut', 'cokgen', 'yildiz'];
  const kod = 'sahne(function (c, t, y) {' + turler.map((s) => `c.fillText('|${s}', 0, 0); y.sekil(c, '${s}', 500, 500, 300, 200, { kenar: 5, kol: 6, cizgi: 'fg' });` +
    `c.fillText('|${s}_t', 0, 0); y.sekil(c, '${s}', 500, 500, 300, 200, { kenar: 5, kol: 6, cizgi: 'fg', titre: 1.5 });`).join('') +
    "c.fillText('|yok', 0, 0); y.sekil(c, 'kare_degil', 1, 1, 10, 10); y.sekil(c, 'blob', 1, 1, 0, 10); c.fillText('|~', 0, 0); });";
  const p = parcala(await cizK(kod));
  for (const s of turler) {
    for (const x of [s, s + '_t']) {
      const ad = p[x].map((o) => o[0]);
      assert.ok(ad.includes('beginPath') && ad.includes('closePath') && ad.includes('fill') && ad.includes('stroke'), x + ': ' + ad.join(','));
    }
    assert.notDeepEqual(p[s], p[s + '_t'], s + ' titre etkisiz');
  }
  assert.deepEqual(p.yok, []);
});

test('k3: egri ilerleme < 1 setLineDash kullanır; golge bulanıklığı y.w/20 ile sınırlı, null kapatır; hacim ve doku tüm kareyi örter', async () => {
  const ops = await cizK(`sahne(function (c, t, y) {
    c.fillText('|egri', 0, 0); y.egri(c, [[0, 0], { x: 100, y: 200 }, [300, 50], [500, 400]], { ilerleme: 0.5 });
    c.fillText('|tam', 0, 0); y.egri(c, [[0, 0], [100, 200], [300, 50]], { kapali: true, dolgu: 'vurgu' });
    c.fillText('|golge', 0, 0); y.golge(c, { bulaniklik: 9999, dx: 99999, dy: -5, renk: 'vurgu' });
    c.fillText('|kapat', 0, 0); y.golge(c, null);
    c.fillText('|hacim', 0, 0); y.hacim(c, 'squircle', 400, 400, 200, 200, { renk: 'ikincil' });
    c.fillText('|doku', 0, 0); y.doku(c, 'kagit', { yogunluk: 0.5, karisim: 'multiply' }); y.doku(c, 'gren'); y.doku(c, 'nokta', { yogunluk: 0 });
  });`, { w: 1080, h: 1920 });
  const p = parcala(ops);
  assert.ok(p.egri.some((o) => o[0] === 'setLineDash') && p.egri.filter((o) => o[0] === 'bezierCurveTo').length === 3);
  assert.ok(!p.tam.some((o) => o[0] === 'setLineDash') && p.tam.some((o) => o[0] === 'fill'));
  assert.deepEqual(p.golge.filter((o) => o[0].startsWith('=shadow')), [['=shadowBlur', 54], ['=shadowOffsetX', 108], ['=shadowOffsetY', -5], ['=shadowColor', 'rgba(255,183,27,0.35)']].map((x, i) => (i === 3 ? p.golge.find((o) => o[0] === '=shadowColor') : x)));
  assert.deepEqual(p.kapat.filter((o) => o[0].startsWith('=shadow')).map((o) => o.slice(0, 2)), [['=shadowBlur', 0], ['=shadowOffsetX', 0], ['=shadowOffsetY', 0], ['=shadowColor', 'rgba(0,0,0,0)']]);
  assert.ok(p.hacim.some((o) => o[0] === 'clip') && p.hacim.filter((o) => o[0] === 'createRadialGradient').length === 2);
  assert.equal(p.hacim.at(-1)[0], 'restore');
  const dolgu = p.doku.filter((o) => o[0] === 'fillRect');
  assert.equal(dolgu.length, 2, 'yoğunluk 0 çizmemeli');
  for (const f of dolgu) assert.ok(f[1] === 0 && f[2] === 0 && f[3] >= 1080 && f[4] >= 1920, JSON.stringify(f));
  assert.ok(p.doku.some((o) => o[0] === '=globalCompositeOperation' && o[1] === 'multiply'));
});

test('k1 ve k2 bayt bayt sabit (sha256); k3 ayrı dosya', async () => {
  const { createHash } = await import('node:crypto');
  const oku = (ad) => fs.readFileSync(path.join(KOK, '..', 'public', ad));
  const ozet = (ad) => createHash('sha256').update(oku(ad)).digest('hex');
  assert.equal(ozet('k1.html'), 'f307f8cb5139c11dc33b54a0491302ddf87192cfe2eb83748c6938c96dcceb56');
  assert.equal(ozet('k2.html'), 'dee76bfb2e5c06521bca80b234363f8e4e85e19588ef7b9b0e3cdae5328b0ba1');
  assert.ok(oku('k3.html').length < 120000, 'k3 boyutu ' + oku('k3.html').length);
  // E17: k3 yayında (immutable); 8b/8c değişiklikleri yalnız k5'e girer
  assert.equal(ozet('k3.html'), 'fa767cf61cca7627caaa67f1b812eae2c8970d6a8cb79c04d897b02892d2f5f9');
  assert.ok(!fs.existsSync(path.join(KOK, '..', 'public', 'k4.html')), 'k4 yayınlanmaz (E17)');
  assert.ok(SURUMLER[1].HTML.includes('Tabler') && SURUMLER[1].HTML.includes('MIT'), 'Tabler MIT lisans notu');
});

// video3 F0: k6 yayında ve kayıtlı AI Video işleri onunla çizilir; yeni çizim davranışı yalnız yeni kabuğa (k7) girer
test('k6 bayt bayt sabit (sha256)', async () => {
  const { createHash } = await import('node:crypto');
  const b = fs.readFileSync(path.join(KOK, '..', 'public', 'k6.html'));
  assert.equal(createHash('sha256').update(b).digest('hex'), '46575f0e69a40b6f2957e19197c3d29a9f0a44198f82c1f8fceb9780dccec9c6');
});

// ================= k5'e özgü (F12-8b): renk çözümü, ikon/şekil tavanı, doku, taşma, olcum =================
const PAL8 = { bg: '#000000', fg: '#ffffff', vurgu: '#ffb71b', ikincil: '#3355ff', vurguMetin: '#ff8800', vurguUstu: '#111111', soluk: '#777777' };
// k5 ile tek kare çizer; işlemleri ve kare yanıtındaki olcum'u döndürür
async function cizK5(kod, { t = 1, n = 1 } = {}) {
  const k = K5.kabuk();
  const hz = await k.yukle([{ id: 'a', sure: 4, kod, veri: { baslik: 'x' } }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, kod.slice(0, 120));
  const r = k.kare(n, 'a', t, 1080, 1920);
  assert.ok(r.m.bmp, 'kare hatası: ' + r.m.hata);
  return { k, ops: JSON.parse(JSON.stringify(r.m.bmp.ops)), olcum: JSON.parse(JSON.stringify(r.m.olcum)) };
}
const sahneK = (govde) => 'sahne(function (c, t, y) { ' + govde + ' });';
const dolgular = (ops) => ops.filter((o) => o[0] === '=fillStyle').map((o) => o[1]);

test('k5 8b: olcum kare yanıtında tüm alanlarla döner ve her karede sıfırlanır', async () => {
  const { k, olcum } = await cizK5(sahneK('y.sekil(c, "squircle", 300, 300, 100, 100, { renk: "yuzey" });'));
  for (const ad of ['metin', 'eleman', 'kaydirilan', 'olceklenen', 'atlanan', 'kirpilanAlan', 'metinSigmadi', 'ikonYok', 'renkHata', 'renkYok',
    'solukMetin', 'okumaYok', 'putEngel']) assert.equal(typeof olcum[ad], 'number', ad);
  assert.ok(Array.isArray(olcum.ikonAd));
  assert.equal(olcum.renkHata, 1);
  const r2 = k.kare(2, 'a', 2, 1080, 1920);
  assert.equal(r2.m.olcum.renkHata, 1, 'ikinci kare birikmemeli');
});

test("k5 8b (E1): dolgu:'soluk' gerçek anahtar olarak çözülür; 'yuzey'/'fg2' soluk'a düşer ve renkHata sayılır", async () => {
  const a = await cizK5(sahneK('y.kutu(c, 100, 100, 200, 200, { dolgu: "soluk" });'));
  assert.deepEqual(dolgular(a.ops), ['#777777']);
  assert.equal(a.olcum.renkHata, 0);
  const b = await cizK5(sahneK('y.kutu(c, 100, 100, 200, 200, { dolgu: "yuzey" }); y.sekil(c, "squircle", 500, 500, 100, 100, { renk: "fg2" });'));
  assert.deepEqual(dolgular(b.ops), ['#777777', '#777777']);
  assert.ok(!dolgular(b.ops).includes('#ffb71b'), 'sarı vurguya düşmemeli');
  assert.equal(b.olcum.renkHata, 2);
  assert.equal(b.olcum.renkYok, 0);
});

test('k5 8b (E13): renk verilmezse vurgu kalır ve renkYok sayılır; hex kabul edilir', async () => {
  const a = await cizK5(sahneK('y.sekil(c, "squircle", 300, 300, 100, 100); y.kutu(c, 600, 600, 100, 100, { dolgu: "#123456" });'));
  assert.deepEqual(dolgular(a.ops), ['#ffb71b', '#123456']);
  assert.equal(a.olcum.renkYok, 1);
  assert.equal(a.olcum.renkHata, 0);
});

test('k5 8b (E19): bilinmeyen ikon çizmez ve ikonYok + ad yazılır; 7. ikon atlanır', async () => {
  const a = await cizK5(sahneK('y.ikon(c, "yokboyle-xyz", 300, 300, 120, { renk: "fg" });'));
  assert.ok(!ikonCizdi(a.ops), 'bilinmeyen ikon çizmemeli');
  assert.ok(!a.ops.some((o) => o[0] === 'fill' || o[0] === 'stroke'), 'yer tutucu leke de yok');
  assert.equal(a.olcum.ikonYok, 1);
  assert.deepEqual(a.olcum.ikonAd, ['yokboyle-xyz']);
  const ad = IKON_JSON.ikonlar[0].ad;
  const ciz = (say) => sahneK('for (var i = 0; i < ' + say + '; i++) { c.fillText("|i" + i, 0, 0); y.ikon(c, ' + JSON.stringify(ad) + ', 100 + i * 140, 400, 120, { renk: "fg" }); } c.fillText("|~", 0, 0);');
  const alti = await cizK5(ciz(6)), yedi = await cizK5(ciz(7));
  const p6 = parcala(alti.ops), p7 = parcala(yedi.ops);
  for (let i = 0; i < 6; i++) assert.ok(ikonCizdi(p7['i' + i]), 'ikon ' + i + ' çizilmeli');
  assert.ok(!ikonCizdi(p7.i6), '7. ikon atlanmalı');
  assert.equal(p7.i6.filter((o) => o[0] === 'fill' || o[0] === 'stroke').length, 0);
  assert.deepEqual(p7.i5, p6.i5);
  assert.equal(alti.olcum.atlanan, 0);
  assert.equal(yedi.olcum.atlanan, 1);
  assert.equal(yedi.olcum.kural, 1, '8b ikon tavanı ayrı sayılır (E14 kural sütunu)');
});

test('k5 D1 (G1/G5): yumuşak şekil tavanı yok; metne değmeyen blob/bulut (ikon altlığı dahil) her karede çizilir, atlanmaz', async () => {
  const kod = 'c.fillText("|b1", 0, 0); y.sekil(c, "blob", 300, 300, 200, 200, { renk: "fg" }); c.fillText("|b2", 0, 0); y.sekil(c, "blob", 700, 700, 200, 200, { renk: "fg" }); c.fillText("|b3", 0, 0); y.hacim(c, "bulut", 500, 1200, 200, 200, { renk: "fg" }); c.fillText("|b4", 0, 0); y.sekil(c, "damla", 300, 1600, 200, 200, { renk: "ikincil" }); c.fillText("|b5", 0, 0); y.sekil(c, "blob", 800, 1600, 240, 240, { renk: "ikincil" }); c.fillText("|i", 0, 0); y.ikon(c, "grafik_artis", 800, 1600, 120, { renk: "fg" }); c.fillText("|~", 0, 0);';
  for (const t of [0.1, 0.5, 0.9]) {
    const a = await cizK5(sahneK(kod), { t });
    const p = parcala(a.ops);
    for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) assert.ok(p[k].some((o) => o[0] === 'fill'), k + ' çizilir (t=' + t + ')');
    assert.ok(p.i.some((o) => o[0] === 'fill' || o[0] === 'stroke'), 'blob üstündeki ikon çizilir');
    assert.equal(a.olcum.atlanan, 0, 'yumuşak şekil sayısı atlama nedeni değil');
    assert.equal(a.olcum.kural, 0);
  }
});

test('k5 D1 (G1 yan etkisi): yumuşak zemin şekli üstündeki ikon kutudan taşsa da E9 ile silinmez; sert şekilde kural aynı', async () => {
  /* kosu-24 s06/s08: ikon blob kutusunun kenarından taşar ya da üst üste binen blob'lara uzanır; eskiden %15 kırpmayla atlanırdı */
  const kod = (tur) => 'y.sekil(c, "' + tur + '", 600, 600, 300, 300, { renk: "fg" }); y.sekil(c, "' + tur + '", 900, 600, 300, 300, { renk: "ikincil" }); c.fillText("|i", 0, 0); y.ikon(c, "dizustu", 700, 600, 200, { renk: "fg" }); c.fillText("|~", 0, 0);';
  for (const t of [0.2, 0.8]) {
    const a = await cizK5(sahneK(kod('blob')), { t });
    assert.ok(parcala(a.ops).i.some((o) => o[0] === 'fill' || o[0] === 'stroke'), 'blob üstündeki ikon çizilir (t=' + t + ')');
    assert.equal(a.olcum.atlanan, 0);
  }
});

test('k5 8b: doku yoğunluğu en çok 0.15', async () => {
  const a = await cizK5(sahneK('c.globalAlpha = 1; y.doku(c, "gren", { yogunluk: 1 });'));
  const al = a.ops.filter((o) => o[0] === '=globalAlpha').map((o) => o[1]);
  assert.equal(al.at(-1), 0.15);
  const b = await cizK5(sahneK('c.globalAlpha = 1; y.doku(c, "gren", { yogunluk: 0.1 });'));
  assert.equal(b.ops.filter((o) => o[0] === '=globalAlpha').at(-1)[1], 0.1);
});

test('k5 8b: tuvalden taşan kutu/şekil içeri itilir; tümüyle içerideki ya da az taşan yerinde kalır', async () => {
  const ilkMove = (ops) => ops.find((o) => o[0] === 'moveTo');
  const a = await cizK5(sahneK('y.kutu(c, -100, 100, 400, 200, { dolgu: "fg" });'));
  assert.deepEqual(ilkMove(a.ops).slice(1), [0, 100], 'sol taşma 100 px içeri');
  const b = await cizK5(sahneK('y.kutu(c, 900, 1800, 400, 200, { dolgu: "fg" });'));
  assert.deepEqual(ilkMove(b.ops).slice(1), [680, 1720], 'sağ/alt taşma içeri');
  const d = await cizK5(sahneK('y.kutu(c, -20, 100, 400, 200, { dolgu: "fg" });'));
  assert.deepEqual(ilkMove(d.ops).slice(1), [-20, 100], '%10 altı taşma serbest');
  const e = await cizK5(sahneK('y.kutu(c, 100, 100, 400, 200, { dolgu: "fg" });'));
  assert.deepEqual(ilkMove(e.ops).slice(1), [100, 100]);
});

// ================= k5 U2 (E3/E4/E16): kayıt bağlamı sertleştirmesi =================
// kayıt-oynat hattı vm sahtesinde kurulmaz (bağlam prototipi yok); argüman/restore/reset/boyut senaryoları guvenlik.mjs k5 bölümünde Chrome'da
test('k5 U2 (E16): sahne c.canvas.transferToImageBitmap\'i değiştirse de kabuk yerel aktarımı kullanır', async () => {
  const k = K5.kabuk();
  const kod = sahneK('try { c.canvas.transferToImageBitmap = function () { return { bmp: -1, ops: [] }; }; } catch (e) { /* yok */ } c.fillRect(0, 0, 1, 1);');
  const hz = await k.yukle([{ id: 'a', sure: 4, kod, veri: {} }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' });
  const r = k.kare(1, 'a', 1, 1080, 1920);
  assert.ok(r.m.bmp && r.m.bmp.bmp > 0, 'sahte bmp dönmemeli');
  assert.ok(r.m.bmp.ops.some((o) => o[0] === 'fillRect'));
});

// ================= k5 U3 (E5/E6/E9): işlem kutuları, metin kutusu, gruplar =================
// Gerçekçi sahte bağlam: yöntemler ve durum erişimcileri prototipte (kabuk kayıt-oynat hattını kurar), matris yığını, measureText.
// measureText: genişlik = harf · px · 0.5; textAlign/textBaseline actualBoundingBox* değerlerini tarayıcıdaki gibi kaydırır.
const GERCEK_CTX = `(function () {
  var g = globalThis;
  var V = { globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1,
    lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)',
    shadowOffsetX: 0, shadowOffsetY: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', direction: 'ltr',
    filter: 'none', imageSmoothingEnabled: true };
  function K(cv) { this.canvas = cv; this.__ops = []; this.__s = Object.assign({}, V); this.__m = [1, 0, 0, 1, 0, 0]; this.__y = []; this.__d = []; }
  Object.keys(V).forEach(function (k) {
    Object.defineProperty(K.prototype, k, { configurable: true, enumerable: true,
      get: function () { return this.__s[k]; }, set: function (v) { if (k !== 'font') this.__ops.push(['=' + k, v]); this.__s[k] = v; } });
  });
  function carp(m, a, b, c, d, e, f) {
    return [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
  }
  var P = K.prototype;
  P.save = function () { this.__y.push([Object.assign({}, this.__s), this.__m.slice(), this.__d.slice()]); };
  P.restore = function () { var y = this.__y.pop(); if (y) { this.__s = y[0]; this.__m = y[1]; this.__d = y[2]; } };
  P.reset = function () { this.__s = Object.assign({}, V); this.__m = [1, 0, 0, 1, 0, 0]; this.__y = []; this.__d = []; this.__ops.push(['reset']); };
  P.translate = function (x, y) { this.__m = carp(this.__m, 1, 0, 0, 1, x, y); };
  P.scale = function (x, y) { this.__m = carp(this.__m, x, 0, 0, y, 0, 0); };
  P.rotate = function (r) { var c = Math.cos(r), s = Math.sin(r); this.__m = carp(this.__m, c, s, -s, c, 0, 0); };
  P.transform = function (a, b, c, d, e, f) { this.__m = carp(this.__m, a, b, c, d, e, f); };
  P.setTransform = function (a, b, c, d, e, f) {
    if (a && typeof a === 'object') { this.__m = [a.a, a.b, a.c, a.d, a.e, a.f]; return; }
    this.__m = [a, b, c, d, e, f];
  };
  P.resetTransform = function () { this.__m = [1, 0, 0, 1, 0, 0]; };
  P.getTransform = function () { var m = this.__m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; };
  P.setLineDash = function (d) { this.__d = Array.prototype.slice.call(d || []); };
  P.getLineDash = function () { return this.__d.slice(); };
  ['beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'clip',
    'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'putImageData'].forEach(function (ad) {
    P[ad] = function () { this.__ops.push([ad].concat(Array.prototype.slice.call(arguments))); };
  });
  P.createPattern = function () { return { desen: 1 }; };
  P.createLinearGradient = P.createRadialGradient = P.createConicGradient = function () { return { addColorStop: function () {} }; };
  P.getImageData = P.createImageData = function (a, b, w, h) { var n = Math.max(1, (w || 1) * (h || 1)); return { width: w || 1, height: h || 1, data: new Uint8ClampedArray(n * 4) }; };
  P.isPointInPath = P.isPointInStroke = function () { return false; };
  P.measureText = function (s) {
    var m = /([0-9.]+)px/.exec(this.__s.font), px = m ? +m[1] : 10, w = String(s).length * px * 0.5, al = this.__s.textAlign, bl = this.__s.textBaseline;
    var L = al === 'center' ? w / 2 : al === 'right' || al === 'end' ? w : 0;
    var A = bl === 'top' || bl === 'hanging' ? 0 : bl === 'middle' ? px / 2 : bl === 'bottom' || bl === 'ideographic' ? px : px * 0.8;
    return { width: w, actualBoundingBoxLeft: L, actualBoundingBoxRight: w - L, actualBoundingBoxAscent: A, actualBoundingBoxDescent: px - A };
  };
  g.OffscreenCanvasRenderingContext2D = K;
  g.OffscreenCanvas.prototype.getContext = function () { return this.__ctx || (this.__ctx = new K(this)); };
})();`;

async function kayitK5(govde, { denetim = 1 } = {}) {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, govde.slice(0, 120));
  const r = k.kare(1, 'a', 1, 1080, 1920, denetim ? { denetim: 1 } : {});
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return { kayit: r.m.kayit ? JSON.parse(JSON.stringify(r.m.kayit)) : null, ops: JSON.parse(JSON.stringify(r.m.bmp.ops)) };
}
const yakin = (b, e, tol = 0.01, msg = '') => {
  assert.ok(b && b.length === 4, msg + ' kutu yok: ' + JSON.stringify(b));
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(b[i] - e[i]) <= tol, msg + ' ' + JSON.stringify(b) + ' ≠ ' + JSON.stringify(e));
};
const islemAd = (kayit, ad) => kayit.islem.filter((o) => o.ad === ad);

test('k5 U3 (E6): metin kutusu measureText + textAlign/textBaseline + dönüşüm + maxWidth (+1 px pay)', async () => {
  const { kayit } = await kayitK5(
    'c.font = "40px sans-serif"; c.textAlign = "left"; c.textBaseline = "hanging"; c.fillText("abcd", 100, 200);' +
    'c.font = "40px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ab", 300, 300);' +
    'c.save(); c.translate(500, 500); c.rotate(Math.PI / 2); c.textAlign = "left"; c.textBaseline = "hanging"; c.fillText("ab", 0, 0); c.restore();' +
    'c.font = "40px sans-serif"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillText("abcd", 0, 100, 40);' +
    'c.fillText("abcd", 0, 100, 0);');
  const m = islemAd(kayit, 'fillText');
  assert.equal(m.length, 5);
  yakin(m[0].b, [99, 199, 181, 241], 1e-6, 'sol/üst');
  yakin(m[1].b, [279, 279, 321, 321], 1e-6, 'orta/orta');
  yakin(m[2].b, [459, 499, 501, 541], 1e-6, 'dönmüş');
  yakin(m[3].b, [-1, 67, 41, 109], 1e-6, 'maxWidth daraltma');
  assert.equal(m[4].b, null, 'maxWidth 0 → çizilmez');
  assert.ok(m.every((o) => o.g === 0 && o.tam === 0));
});

test('k5 U3 (E5): strokeText çizgi payı ve gölge payı; saydam gölge pay eklemez', async () => {
  const { kayit } = await kayitK5(
    'c.font = "40px sans-serif"; c.textAlign = "left"; c.textBaseline = "hanging"; c.lineJoin = "round"; c.lineWidth = 4; c.strokeText("abcd", 100, 200);' +
    'c.lineJoin = "miter"; c.miterLimit = 3; c.strokeText("abcd", 100, 200);' +
    'c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 5; c.shadowOffsetX = 10; c.shadowOffsetY = -4; c.fillRect(10, 20, 30, 40);' +
    'c.shadowColor = "rgba(0, 0, 0, 0)"; c.fillRect(10, 20, 30, 40);');
  const s = islemAd(kayit, 'strokeText');
  yakin(s[0].b, [97, 197, 183, 243], 1e-6, 'yuvarlak birleşim lw/2');
  yakin(s[1].b, [93, 193, 187, 247], 1e-6, 'miter lw/2·miterLimit');
  const r = islemAd(kayit, 'fillRect');
  yakin(r[0].b, [9, 5, 61, 67], 1e-6, 'gölge (ox 10, oy -4, 2·blur) ∪ asıl');
  yakin(r[1].b, [9, 19, 41, 61], 1e-6, 'saydam gölge');
});

test('k5 U3 (E5): yol aynası rect/arc/elips/arcTo/dönmüş fillRect; alt yol ve dik bayrağı', async () => {
  const { kayit } = await kayitK5(
    'c.beginPath(); c.rect(10, 20, 30, 40); c.fill();' +
    'c.beginPath(); c.arc(100, 100, 50, 0, Math.PI / 2); c.fill();' +
    'c.beginPath(); c.ellipse(200, 200, 40, 10, Math.PI / 2, 0, Math.PI * 2); c.fill();' +
    'c.beginPath(); c.moveTo(100, 300); c.arcTo(200, 300, 200, 400, 50); c.stroke();' +
    'c.beginPath(); c.rect(0, 0, 10, 10); c.rect(50, 50, 10, 10); c.fill();' +
    'c.save(); c.translate(100, 100); c.rotate(Math.PI / 4); c.fillRect(-10, -10, 20, 20); c.restore();' +
    'c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.lineTo(10, 10); c.closePath(); c.moveTo(20, 20); c.lineTo(30, 30); c.fill();');
  const f = islemAd(kayit, 'fill');
  yakin(f[0].b, [9, 19, 41, 61], 1e-6, 'rect');
  assert.equal(f[0].alt, 1); assert.equal(f[0].dik, 1);
  yakin(f[1].b, [99, 99, 151, 151], 1e-6, 'çeyrek yay');
  assert.equal(f[1].dik, 0);
  yakin(f[2].b, [189, 159, 211, 241], 1e-6, 'dönmüş elips');
  const st = islemAd(kayit, 'stroke')[0];
  yakin(st.b, [94, 294, 206, 356], 1e-6, 'arcTo üçgeni [100,300,200,350] + miter payı 0.5·10 + 1');
  assert.equal(f[3].alt, 2); assert.equal(f[3].dik, 0, 'iki alt yollu rect dik değil');
  const d = 10 * Math.SQRT2;
  yakin(islemAd(kayit, 'fillRect')[0].b, [99 - d, 99 - d, 101 + d, 101 + d], 1e-9, 'dönmüş fillRect');
  assert.equal(f[4].alt, 2);
  yakin(f[4].b, [-1, -1, 31, 31], 1e-6, 'iki alt yol');
});

test('k5 U3 (E9): yardımcı grupları (tür, ad, sıra), ham işlem serbest; denetimsiz kayıt yok, oynatma aynı', async () => {
  const govde = 'y.kutu(c, 100, 100, 200, 80, { dolgu: "fg" }); y.cubuk(c, 100, 300, 400, 20, 0.5, { iz: "soluk", yatay: 1 });' +
    'y.daire(c, 500, 500, 30, { dolgu: "vurgu" }); y.daire(c, 600, 500, 30, { dolgu: "vurgu" });' +
    'y.ikon(c, "canta", 200, 800, 96); y.sekil(c, "blob", 300, 1000, 200, 200); c.fillStyle = "#ffffff"; c.fillRect(0, 1500, 50, 50);';
  const { kayit, ops } = await kayitK5(govde);
  const g = kayit.grup;
  assert.deepEqual(g.map((x) => [x.tur, x.ad, x.sira]),
    [['kutu', 'kutu', 0], ['cubuk', 'cubuk', 0], ['daire', 'daire', 0], ['daire', 'daire', 1], ['ikon', 'canta', 0], ['sekil', 'blob', 0]]);
  assert.equal(kayit.kesik, 0);
  const kutu = g[0];
  assert.equal(kutu.dik, 1); assert.equal(kutu.alt, 1);
  assert.ok(kutu.b[0] <= 100 && kutu.b[1] <= 100 && kutu.b[2] >= 300 && kutu.b[3] >= 180 && kutu.b[2] <= 302, JSON.stringify(kutu.b));
  assert.equal(g[1].dolgu, 2, 'çubuk: iz + bar'); assert.equal(g[1].dik, 1);
  assert.equal(g[2].dik, 0);
  assert.ok(g[4].b && g[4].b[0] <= 152 && g[4].b[2] >= 248, 'ikon kutusu ' + JSON.stringify(g[4].b));
  assert.equal(g[5].dik, 0, 'blob dik değil');
  const ham = kayit.islem.filter((o) => o.ad === 'fillRect');
  assert.equal(ham[ham.length - 1].g, 0, 'ham fillRect serbest');
  for (const o of kayit.islem) if (o.g) assert.ok(g.some((x) => x.id === o.g));
  const z = await kayitK5(govde, { denetim: 0 });
  assert.equal(z.kayit, null, 'denetim yoksa kayit alanı yok');
  assert.deepEqual(z.ops, ops, 'denetim oynatmayı değiştirmez');
});

/* ---- U4: maske + muafiyet + metin–metin + denetim kipi (E7, E9, E10, E12, E14) ---- */
// U5 öncesi kare başı güvenceyi (E9/E12) yalın ölçen testler çözücü kapalı kaynakla koşar.
const K5_OFSSIZ = (() => { const s = SURUMLER[2].KAYNAK; assert.ok(s.includes('OFS_AC = true')); return s.replace('OFS_AC = true', 'OFS_AC = false'); })();
async function kareK5(govde, opt = { denetim: 1 }, kaynak = SURUMLER[2].KAYNAK) {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX, kaynak });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, govde.slice(0, 120));
  const r = k.kare(1, 'a', 1, 1080, 1920, opt);
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return r.m;
}
const YAZI = 'c.font = "40px sans-serif"; c.textAlign = "left"; c.textBaseline = "hanging";';
const eoKlip = (ops) => ops.filter((o) => o[0] === 'clip' && o[1] === 'evenodd').length;
const opSay = (ops, ad) => ops.filter((o) => o[0] === ad).length;
const kesisirK = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

test('k5 U4 (E7/E10): metni kısmen örten dolgu evenodd maskeyle çizilir; metin maskesiz, en son', async () => {
  const m = await kareK5('c.fillStyle = "#ff0000"; c.fillRect(140, 180, 60, 100);' + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 150, 230);');
  const ops = m.bmp.ops;
  assert.equal(eoKlip(ops), 1, 'tek delik');
  const ci = ops.findIndex((o) => o[0] === 'clip' && o[1] === 'evenodd');
  const rc = ops.slice(0, ci).filter((o) => o[0] === 'rect').slice(-2);
  assert.deepEqual(JSON.parse(JSON.stringify(rc[0])), ['rect', -1, -1, 1082, 1922], 'dış çerçeve');
  assert.deepEqual(JSON.parse(JSON.stringify(rc[1])), ['rect', 146, 226, 88, 48], 'delik = ham metin kutusu + 4 px');
  const ft = ops.findIndex((o) => o[0] === 'fillText');
  assert.ok(ft > ci, 'metin maskeden sonra');
  assert.equal(m.olcum.metin, 1); assert.equal(m.olcum.kaydirilan, 0); assert.equal(m.olcum.metinSigmadi, 0);
});

/* K2 (F12-8 düzelt): ortuMu yalnız tekdüze tam kare dolguyu örtü sayar (incelemedeki gradyan/destination-out kaçışı) */
test('k5 düzelt K2: tam kare örtü yalnız tekdüze dolgu; gradyan ve karıştırma kipi metni gömemez', async () => {
  const ortuldu = async (sonra) => {
    const m = await kareK5(YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 150, 210);' + sonra);
    const o = m.bmp.ops, ft = o.findIndex((x) => x[0] === 'fillText');
    let son = -1; o.forEach((x, i) => { if (x[0] === 'fillRect' || x[0] === 'clearRect') son = i; });
    assert.ok(ft >= 0 && son >= 0, sonra);
    return ft < son;
  };
  assert.equal(await ortuldu('c.fillStyle = "#ff0000"; c.fillRect(0, 0, 1080, 1920);'), true, 'opak düz dolgu örter (k3 eşitliği)');
  assert.equal(await ortuldu('c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(0, 0, 1080, 1920);'), true, 'soluk geçiş örter');
  assert.equal(await ortuldu('c.clearRect(0, 0, 1080, 1920);'), true, 'clearRect örter');
  assert.equal(await ortuldu('c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000000"; c.fillRect(0, 0, 1080, 1920);'), true, 'silme örter');
  assert.equal(await ortuldu('var g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, "#ff0000"); g.addColorStop(1, "rgba(0,0,0,0)");' +
    'c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);'), false, 'gradyan örtü sayılmaz');
  assert.equal(await ortuldu('c.globalCompositeOperation = "multiply"; c.fillStyle = "#ff0000"; c.fillRect(0, 0, 1080, 1920);'), false, 'multiply örtü sayılmaz');
});

/* G2 (F12-8 düzelt): kap muafiyeti sınır kutusuyla değil gerçek biçimle (çapraz şerit/döndürülmüş kutu/küçük kapsül kap değil) */
test('k5 düzelt G2: kap yalnız eksene hizalı dikdörtgen ya da metni gerçekten içeren kapsül; çapraz şerit ve döndürülmüş kutu maskelenir', async () => {
  const T = YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 150, 210);';
  const serit = await kareK5('c.fillStyle = "#ff0000"; c.beginPath(); c.moveTo(0, 150); c.lineTo(1080, 250); c.lineTo(1080, 330); c.lineTo(0, 230); c.closePath(); c.fill();' + T);
  assert.equal(serit.denetim.bloklar[0].kap, 0, 'çapraz şerit kap değil');
  assert.equal(eoKlip(serit.bmp.ops), 1, 'çapraz şerit maskelenir');
  const don = await kareK5('c.save(); c.translate(190, 230); c.rotate(0.3); c.fillStyle = "#ff0000"; c.fillRect(-150, -70, 300, 140); c.restore();' + T);
  assert.equal(don.denetim.bloklar[0].kap, 0, 'döndürülmüş kutu kap değil');
  const kutu = await kareK5('c.fillStyle = "#ff0000"; c.fillRect(100, 180, 200, 100);' + T);
  assert.equal(kutu.denetim.bloklar[0].kap, 1, 'eksene hizalı kutu kap kalır');
  const buyuk = await kareK5('y.sekil(c, "kapsul", 190, 230, 420, 320, { renk: "vurgu" });' + T);
  assert.equal(buyuk.denetim.bloklar[0].kap, 1, 'metni içeren kapsül kap');
  const kucuk = await kareK5('y.sekil(c, "kapsul", 190, 230, 104, 68, { renk: "vurgu" });' + T);
  assert.equal(kucuk.denetim.bloklar[0].kap, 0, 'köşeleri dışarı taşan kapsül kap değil');
});

/* G5 (F12-8 düzelt, reddedildi): metinden SONRA çizilen ikon/çubuk da maskelenir (pson tum'da metinlerin sırası; metin dışı op hep önce) */
test('k5 D1 (G1 yan etkisi, ofsetsiz): E9 yumuşak şekil üstündeki ikonu kırpmaz; sert şekilde kırpma/atlama aynı kalır', async () => {
  const g = (tur) => 'y.sekil(c, "' + tur + '", 600, 600, 300, 300, { renk: "fg" }); y.sekil(c, "' + tur + '", 900, 600, 300, 300, { renk: "ikincil" }); y.ikon(c, "dizustu", 700, 600, 200, { renk: "fg" });';
  const a = await kareK5(g('blob'), { denetim: 1 }, K5_OFSSIZ);
  assert.equal(a.olcum.atlanan, 0, 'blob üstündeki ikon atlanmaz');
  assert.equal(eoKlip(a.bmp.ops), 0, 'ikon kırpılmaz');
  const b = await kareK5(g('squircle'), { denetim: 1 }, K5_OFSSIZ);
  assert.ok(b.olcum.atlanan >= 1, 'sert şekil (squircle) kutusundan taşan ikon E9 ile atlanır (kural değişmedi)');
});

/* onay-t6 (M2 en büyük): karenin en büyük öğesi atlanmaz; atlama/kırpma testlerinde metinden uzak daha büyük bir kart (BUYUK) bulunur */
const BUYUK = 'y.kutu(c, 100, 1400, 880, 400, { r: 12, dolgu: "ikincil" });';
test('k5 düzelt G5: metinden sonra çizilen çubuk da metin deliğiyle maskelenir (ortadaki ikon G4 ile atlanır)', async () => {
  const r = await kareK5(BUYUK + "var W=1080,H=1920;y.metin(c,'Önce metin',{x:W*0.5,y:H*0.42,boyut:H/18,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:W*0.8,satir:1});" +
    "y.ikon(c,'roket',W*0.5,H*0.42,W*0.3,{stil:'dolu',renk:'vurgu'});c.fillStyle='#ff0000';c.fillRect(W*0.1,H*0.43,W*0.8,H*0.03);", { denetim: 1 }, K5_OFSSIZ);
  assert.equal(r.olcum.atlanan, 1, 'metnin altındaki roket yarım çizilmez');
  const ops = r.bmp.ops, ilkKlip = ops.findIndex((o) => o[0] === 'clip' && o[1] === 'evenodd');
  const fr = ops.findIndex((o) => o[0] === 'fillRect');
  assert.ok(ilkKlip >= 0 && fr > ilkKlip, 'çubuk maske klibinden sonra');
  assert.ok(!ops.slice(ilkKlip, fr).some((o) => o[0] === 'restore'), 'çubuk aynı maskeli durumda');
  const delik = ops[ilkKlip - 1], bar = ops[fr];
  assert.ok(delik[0] === 'rect' && delik[2] < bar[2] + bar[4] && bar[2] < delik[2] + delik[4], 'delik çubukla kesişir');
});

/* G4 (F12-8 düzelt): metin deliği ikon kutusunun >%15'ini silerse ikon yarım kalmaz, atlanır; az örtüşmede ikon kırpılarak kalır */
test('k5 düzelt G4: metin ikonun ortasındaysa ikon atlanır; kenarına değiyorsa kırpılır', async () => {
  const orta = await kareK5(BUYUK + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefg", 230, 780); y.ikon(c, "roket", 300, 800, 120);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(orta.olcum.atlanan, 1, 'ortadaki metin ikonu atlatır');
  assert.equal(orta.denetim.gruplar.filter((g) => g.tur === 'ikon' && g.atla).length, 1);
  const tek = await kareK5('y.ikon(c, "roket", 300, 800, 120);', { denetim: 1 }, K5_OFSSIZ);
  const b = tek.denetim.gruplar[0].b;
  const kenar = await kareK5(BUYUK + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("ab", ' + (b[2] - 10) + ', ' + (b[3] - 12) + '); y.ikon(c, "roket", 300, 800, 120);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(kenar.olcum.atlanan, 0, 'köşeye değen metin ikonu atlatmaz');
  assert.ok(eoKlip(kenar.bmp.ops) >= 1, 'ikon metin deliğiyle kırpılır');
});

/* G6 (F12-8 düzelt): içerme muafiyeti yalnız ikon şeklin içindeyken; ikonun kutusuna sonradan çizilen küçük şekil muaf değil */
test('k5 düzelt G6: kart içi ikon muaf, ikonun üstüne çizilen şekil muaf değil', async () => {
  const kart = await kareK5('y.sekil(c, "kapsul", 300, 800, 400, 400); y.ikon(c, "canta", 300, 800, 96);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(kart.olcum.atlanan, 0); assert.equal(kart.olcum.kirpilanAlan, 0, 'kart içi ikon içeriktir');
  const ust = await kareK5('y.ikon(c, "canta", 300, 800, 200); y.sekil(c, "kapsul", 280, 780, 40, 40);', { denetim: 1 }, K5_OFSSIZ);
  const s = ust.denetim.gruplar.find((g) => g.tur === 'sekil');
  assert.ok(s && (s.atla === 1 || s.kirp > 0), 'ikonun içindeki şekil kırpılır ya da atlanır: ' + JSON.stringify(s));
});

test('k5 U4 (E10): kap (metni ≥4 px içeren tek alt yollu dolgu) ve zemin (≥%90 kare) maskelenmez', async () => {
  const kap = await kareK5('c.fillStyle = "#ff0000"; c.fillRect(100, 180, 200, 100);' + YAZI + 'c.fillText("abcd", 150, 210);');
  assert.equal(eoKlip(kap.bmp.ops), 0, 'kap muaf');
  assert.equal(kap.denetim.bloklar[0].kap, 1);
  const dar = await kareK5('c.fillStyle = "#ff0000"; c.fillRect(148, 206, 86, 46);' + YAZI + 'c.fillText("abcd", 150, 210);');
  assert.equal(eoKlip(dar.bmp.ops), 1, '4 px payı yoksa kap değil → maske');
  const zem = await kareK5('c.fillStyle = "#000000"; c.fillRect(0, 0, 1080, 1920); c.fillStyle = "#ff0000"; c.fillRect(100, 180, 200, 100);' +
    YAZI + 'c.fillText("abcd", 150, 210);');
  assert.equal(eoKlip(zem.bmp.ops), 0, 'zemin + kap muaf');
  const grd = await kareK5('y.gradyan(c, "dogrusal", 0, 0, 0, 1920); c.beginPath(); c.moveTo(0, 0); c.lineTo(600, 0); c.lineTo(0, 600); c.fill();' +
    YAZI + 'c.fillText("abcd", 560, 20);');
  assert.equal(eoKlip(grd.bmp.ops), 0, 'gradyan dolgusu zemin');
  const duz = await kareK5('c.fillStyle = "#123456"; c.beginPath(); c.moveTo(0, 0); c.lineTo(600, 0); c.lineTo(0, 600); c.fill();' +
    YAZI + 'c.fillText("abcd", 560, 20);');
  assert.equal(eoKlip(duz.bmp.ops), 1, 'düz renkli üçgen maskelenir');
});

test('k5 U4 (E12): üst üste binen ikinci metin kaydırılır; ikiz (aynı yazı, kesişen) aynı yerde, sayılmaz', async () => {
  const m = await kareK5(YAZI + 'c.fillText("abcd", 100, 200); c.fillText("efgh", 120, 210);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(m.olcum.metin, 2);
  assert.equal(m.olcum.kaydirilan + m.olcum.olceklenen, 1);
  assert.equal(m.olcum.metinSigmadi, 0);
  const [a, b] = m.denetim.bloklar;
  assert.ok(a.yer && b.yer && !kesisirK(a.yer, b.yer), 'yerleşik kutular kesişmez ' + JSON.stringify([a.yer, b.yer]));
  assert.ok(b.dx || b.dy || b.sk !== 1);
  assert.equal(opSay(m.bmp.ops, 'fillText'), 2);
  const g = m.bmp.ops.filter((o) => o[0] === 'fillText');
  assert.deepEqual(JSON.parse(JSON.stringify(g[1].slice(1, 4))), ['efgh', 120, 210], 'koordinat aynı; kayma dönüşümle');
  const ik = await kareK5(YAZI + 'c.lineWidth = 6; c.strokeText("abcd", 100, 200); c.fillText("abcd", 100, 200);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(ik.olcum.metin, 1, 'ikiz sayılmaz'); assert.equal(ik.olcum.kaydirilan, 0);
});

test('k5 U4 (E12): taşınamayan (kırpılmış) çakışan metin çizilmez, metinSigmadi++', async () => {
  const m = await kareK5(YAZI + 'c.fillText("abcd", 100, 200);' +
    'c.save(); c.beginPath(); c.rect(0, 0, 1080, 1920); c.clip(); c.fillText("efgh", 110, 205); c.restore();');
  assert.equal(m.olcum.metinSigmadi, 1);
  assert.equal(opSay(m.bmp.ops, 'fillText'), 1);
  assert.equal(m.bmp.ops.filter((o) => o[0] === 'fillText')[0][1], 'abcd');
  assert.equal(m.denetim.bloklar[1].at, 1);
});

test('k5 U4 (E9): ikon–ikon çok örtüşürse sonraki atlanır, az örtüşürse kırpılır; içerik ikon kırpılmaz', async () => {
  const atla = await kareK5('y.ikon(c, "canta", 300, 800, 96); y.ikon(c, "canta", 320, 810, 96);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(atla.olcum.atlanan, 1);
  assert.equal(atla.denetim.gruplar.filter((g) => g.atla).length, 1);
  const tek = await kareK5('y.ikon(c, "canta", 300, 800, 96);', { denetim: 1 }, K5_OFSSIZ);
  const g0 = tek.denetim.gruplar[0].b, en = g0[2] - g0[0];
  const kir = await kareK5('y.ikon(c, "canta", 300, 800, 96); y.ikon(c, "canta", ' + (300 + en - 8) + ', 800, 96);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(kir.olcum.atlanan, 0);
  assert.ok(kir.olcum.kirpilanAlan > 0, 'kırpılan alan ' + kir.olcum.kirpilanAlan);
  assert.ok(eoKlip(kir.bmp.ops) >= 1, 'kırpma evenodd ile');
  assert.equal(eoKlip(tek.bmp.ops), 0);
  const ic = await kareK5('y.sekil(c, "daire", 100, 600, 400, 400); y.ikon(c, "canta", 300, 800, 96);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(ic.olcum.atlanan, 0); assert.equal(ic.olcum.kirpilanAlan, 0, 'şeklin içindeki ikon içeriktir');
});

test('k5 U4 (E14): denetim yalnız {denetim:1} ile; çakışmasız sahnede maske yok ve oynatma aynı', async () => {
  const govde = 'y.kutu(c, 100, 100, 300, 120, { dolgu: "fg" });' + YAZI + 'c.fillText("abcd", 150, 140); y.ikon(c, "canta", 600, 800, 96);';
  const d = await kareK5(govde);
  assert.ok(d.denetim && d.denetim.metin && d.denetim.disi && d.denetim.sayim && Array.isArray(d.denetim.grupKesisim));
  assert.equal(d.denetim.metin.width, 1080);
  const n = await kareK5(govde, {});
  assert.equal(n.denetim, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(n.bmp.ops)), JSON.parse(JSON.stringify(d.bmp.ops)), 'denetim ana çizimi değiştirmez');
  assert.equal(eoKlip(n.bmp.ops), 0, 'kutu kap, ikon uzak → maske yok');
});

/* ---- U5 (E8, E11): çözücü — kopya kapanış, 12 örnek, (sahne, w, h) önbelleği, ofset oynatma ---- */
// Çizim anındaki CTM'yi işleme ekler; ayrıca her yeni tuval bağlamını sayar (örnek tuvali = hesap sayısı).
const U5_EK = `(function () {
  var g = globalThis, P = g.OffscreenCanvasRenderingContext2D.prototype;
  ['fillText', 'strokeText', 'fill', 'stroke', 'fillRect', 'strokeRect'].forEach(function (ad) {
    var o = P[ad];
    P[ad] = function () { o.apply(this, arguments); this.__ops[this.__ops.length - 1].push('M', this.__m.slice()); };
  });
  var OP = g.OffscreenCanvas.prototype, og = OP.getContext;
  OP.getContext = function () { if (!this.__ctx) g.__ocSay = (g.__ocSay || 0) + 1; return og.apply(this, arguments); };
})();`;
async function kabukU5(kod, { kaynak = SURUMLER[2].KAYNAK, sure = 4, ek = U5_EK } = {}) {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX + ek, kaynak });
  const hz = await k.yukle([{ id: 'a', sure, kod, veri: {} }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, kod.slice(0, 120));
  let n = 0;
  k.kareAl = (t, w = 1080, h = 1920, opt = { denetim: 1 }) => {
    const r = k.kare(++n, 'a', t, w, h, opt);
    assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
    return { olcum: r.m.olcum, denetim: r.m.denetim, ops: JSON.parse(JSON.stringify(r.m.bmp.ops)) };
  };
  return k;
}
const ctm = (o) => { const i = o.indexOf('M'); return i < 0 ? null : o[i + 1]; };
const metinOp = (ops, s) => ops.filter((o) => (o[0] === 'fillText' || o[0] === 'strokeText') && o[1] === s);
const birim = (M) => M && M[0] === 1 && M[1] === 0 && M[2] === 0 && M[3] === 1 && M[4] === 0 && M[5] === 0;
const mKutu = (M, b) => [M[0] * b[0] + M[4], M[3] * b[1] + M[5], M[0] * b[2] + M[4], M[3] * b[3] + M[5]];

test('k5 U5 (E11): metin–metin çakışması önceden en az kaydırmayla çözülür; kare başı E12 boşta kalır', async () => {
  const k = await kabukU5(sahneK(YAZI + 'c.fillText("abcd", 100, 200); c.fillText("efgh", 120, 225);'));
  const m = k.kareAl(1);
  assert.equal(m.olcum.kaydirilan, 1, JSON.stringify(m.olcum)); assert.equal(m.olcum.olceklenen, 0);
  const a = ctm(metinOp(m.ops, 'abcd')[0]), b = ctm(metinOp(m.ops, 'efgh')[0]);
  assert.ok(birim(a), 'ilk metin yerinde');
  assert.ok(!birim(b), 'ikinci metin taşındı');
  assert.ok(!kesisirK(mKutu(b, [120, 225, 200, 265]), [100, 200, 180, 240]), 'kesişmez ' + JSON.stringify(b));
  assert.ok(m.denetim.bloklar.every((x) => !x.dx && !x.dy && x.sk === 1 && !x.at), 'E12 eylemsiz ' + JSON.stringify(m.denetim.bloklar));
  assert.equal(eoKlip(m.ops), 0, 'maske gerekmedi');
  assert.deepEqual(b, [1, 0, 0, 1, 0, 19], 'en az hareket: (240 + 1) + METIN_ARA − (225 − 1) aşağı');
  const k2 = await kabukU5(sahneK(YAZI + 'c.lineWidth = 6; c.strokeText("abcd", 100, 200); c.fillText("abcd", 100, 200);'));
  const ik = k2.kareAl(1);
  assert.equal(ik.olcum.kaydirilan + ik.olcum.olceklenen, 0, 'ikiz taşınmaz');
});

test('k5 U5 (E8): metin–eleman ve ikon–ikon çakışması taşınarak çözülür (kırpma/atlama gerekmez)', async () => {
  const k = await kabukU5(sahneK('y.ikon(c, "canta", 300, 800, 96);' + YAZI + 'c.fillText("abcd", 340, 820);'));
  const m = k.kareAl(1);
  const t = ctm(metinOp(m.ops, 'abcd')[0]);
  /* T3: metni kesen altlık olmayan öğe taşınır; metin yerinde kalır */
  assert.ok(birim(t), 'metin yerinde');
  const ik = m.denetim.gruplar[0];
  assert.ok(!ik.atla && !kesisirK(ik.b, [340, 820, 420, 860]), 'ikon taşındı, metni kesmez ' + JSON.stringify(ik));
  assert.equal(m.olcum.kaydirilan + m.olcum.olceklenen, 1);
  assert.equal(eoKlip(m.ops), 0, 'ikonu maskelemeye gerek kalmadı');
  const tek = (await kabukU5(sahneK('y.ikon(c, "canta", 300, 800, 96);'))).kareAl(1);
  const g0 = tek.denetim.gruplar[0].b, en = g0[2] - g0[0];
  const ki = (await kabukU5(sahneK('y.ikon(c, "canta", 300, 800, 96); y.ikon(c, "canta", ' + (300 + en - 8) + ', 800, 96);'))).kareAl(1);
  assert.equal(ki.olcum.atlanan, 0); assert.equal(ki.olcum.kirpilanAlan, 0, 'kırpma yok');
  assert.equal(ki.olcum.kaydirilan + ki.olcum.olceklenen, 1);
  const gr = ki.denetim.gruplar;
  assert.ok(gr.length === 2 && !kesisirK([gr[0].b[0] + 1, gr[0].b[1] + 1, gr[0].b[2] - 1, gr[0].b[3] - 1], gr[1].b), 'gruplar ayrık ' + JSON.stringify(gr.map((x) => x.b)));
  const cok = (await kabukU5(sahneK('y.ikon(c, "canta", 300, 800, 96); y.ikon(c, "canta", 320, 810, 96);'))).kareAl(1);
  assert.equal(cok.olcum.atlanan, 1, 'sınırı aşan taşıma yapılmaz; kare başı E9 güvencesi sürer');
});

test('k5 U5: kaydırma yetmezse ölçek denenir; olceklenen sayılır', async () => {
  /* T3: engeller taşınamaz olsun diye (klipli = hareketsiz) klip içinde çizilir; yoksa metin yerine ikonlar taşınır */
  const KL = (s) => 'c.save(); c.beginPath(); c.rect(0, 0, 1080, 1920); c.clip(); ' + s + ' c.restore();';
  const tek = (await kabukU5(sahneK(KL('y.ikon(c, "canta", 380, 300, 96);')))).kareAl(1);
  const b = tek.denetim.gruplar[0].b, ust = 402 - b[3], alt = 438 - b[1];
  const kod = sahneK(KL('y.ikon(c, "canta", 380, ' + (300 + ust) + ', 96);') + KL('y.ikon(c, "canta", 380, ' + (300 + alt) + ', 96);') +
    YAZI + 'c.fillText("abcd", 400, 400);');
  const m = (await kabukU5(kod)).kareAl(1);
  const gr = m.denetim.gruplar;
  assert.ok(gr[0].b[3] > 400 && gr[1].b[1] < 440, 'iki yandan sıkışık ' + JSON.stringify(gr.map((x) => x.b)));
  assert.equal(m.olcum.olceklenen, 1, JSON.stringify(m.olcum)); assert.equal(m.olcum.kaydirilan, 0);
  const M = ctm(metinOp(m.ops, 'abcd')[0]);
  assert.ok(M[0] < 1 && M[0] >= 0.7 && M[0] === M[3], 'tekdüze ölçek ' + JSON.stringify(M));
});

test('k5 U5: örnekler arasında sayısı değişen aileye ofset verilmez (kare başı E12 kalır)', async () => {
  const kod = sahneK(YAZI + 'c.fillText("abcd", 100, 200); if (t > 2) c.fillText("efgh", 120, 210);');
  const on = (await kabukU5(kod)).kareAl(3);
  const off = (await kabukU5(kod, { kaynak: K5_OFSSIZ })).kareAl(3);
  assert.deepEqual(on.ops, off.ops, 'çözücü dokunmadı');
  assert.equal(on.olcum.kaydirilan + on.olcum.olceklenen, 1, 'E12 yine çözdü');
  assert.ok(on.denetim.bloklar[1].dx || on.denetim.bloklar[1].dy || on.denetim.bloklar[1].sk !== 1);
  const sabit = sahneK(YAZI + 'c.fillText("abcd", 100, 200); c.fillText("efgh", 120, 210); y.ikon(c, "canta", 600, 800 + (t > 2 ? 0 : 400), 96);' +
    'if (t > 2) y.ikon(c, "canta", 620, 810, 96);');
  const s = (await kabukU5(sabit)).kareAl(3);
  assert.ok(!birim(ctm(metinOp(s.ops, 'efgh')[0])), 'kararlı metin ailesi yine taşınır');
  assert.equal(s.olcum.atlanan, 1, 'kararsız ikon ailesi taşınmaz, E9 atlar');
});

test('k5 U5: ana sahne işlevi kare başına bir kez koşar; kopya ayrı kapanış; hesap (sahne, w, h) başına bir kez', async () => {
  const kod = 'var n = 0; sahne(function (c, t, y) { n++; ' + YAZI + ' c.fillText("s" + n, 100, 200); c.fillText("efgh", 110, 205); });';
  const k = await kabukU5(kod), z = await kabukU5(kod, { kaynak: K5_OFSSIZ });
  const fark = () => (k.ctx.__ocSay || 0) - (z.ctx.__ocSay || 0), adim = [];
  const ad = (m) => m.ops.filter((o) => o[0] === 'fillText')[0][1];
  const a = k.kareAl(1); z.kareAl(1); adim.push(fark());
  const b = k.kareAl(2); z.kareAl(2); const c = k.kareAl(0.5); z.kareAl(0.5); adim.push(fark());
  assert.deepEqual([a, b, c].map(ad), ['s1', 's2', 's3'], 'örnekler ana kapanışı ilerletmez');
  k.kareAl(3, 540, 960); z.kareAl(3, 540, 960); adim.push(fark());
  const d = k.kareAl(1.5); z.kareAl(1.5); adim.push(fark());
  assert.equal(ad(d), 's5');
  assert.deepEqual(adim, [1, 1, 2, 2], 'örnek tuvali yalnız yeni (w, h) için kurulur');
  assert.ok(!birim(ctm(metinOp(d.ops, 'efgh')[0])), 'ofset önbellekten uygulanır');
});

test('k5 U5: sırasız kare istekleri aynı (sahne, t) için aynı çizimi verir', async () => {
  const kod = sahneK('var p = y.ease.inOut(y.ilerleme); y.ikon(c, "canta", 300 + 40 * p, 800, 96); y.ikon(c, "kalp", 360 + 40 * p, 820, 96);' +
    YAZI + 'c.fillText("abcd", 100, 200 + 10 * p); c.fillText("efgh", 120, 215 + 10 * p); y.metin(c, "Merhaba dünya", { x: 400, y: 830, boyut: 48 });');
  const T = [0.3, 1.7, 3.4], S = [2, 0, 1];
  const k1 = await kabukU5(kod), k2 = await kabukU5(kod);
  const AK = T.map((t) => k1.kareAl(t, 1080, 1920, {})), A = AK.map((x) => x.ops);
  assert.ok(AK.every((x) => x.olcum.kaydirilan + x.olcum.olceklenen > 0), 'çözücü bu sahnede çalışıyor ' + JSON.stringify(AK.map((x) => x.olcum.kaydirilan + '/' + x.olcum.olceklenen)));
  const B = []; for (const i of S) B[i] = k2.kareAl(T[i], 1080, 1920, {}).ops;
  for (let i = 0; i < T.length; i++) assert.deepEqual(B[i], A[i], 't=' + T[i]);
  const k3 = await kabukU5(kod);
  k3.kareAl(2.2, 540, 960, {});
  assert.deepEqual(k3.kareAl(T[1], 1080, 1920, {}).ops, A[1], 'başka boyut önce istense de aynı');
});

/* ---- T2 (F12-8 k5): piksel altlık + gerçek piksele göre metin kontrastı ----
   RASTER_EK: GERCEK_CTX'in üstüne yalnız willReadFrequently ile alınan (kabuğun ara tuvali) bağlamlara küçük bir
   tarayıcı ekler: yol (moveTo/lineTo/rect/roundRect/arc/ellipse/eğriler), sıfırdan farklı / evenodd dolgu, fillRect,
   clearRect, klip (save/restore ile), düz renk + doğrusal gradyan, globalAlpha source-over, getImageData. Metin çizilmez. */
const RASTER_EK = `(function () {
  var g = globalThis, P = g.OffscreenCanvasRenderingContext2D.prototype, gc = g.OffscreenCanvas.prototype.getContext;
  g.OffscreenCanvas.prototype.getContext = function (t, o) {
    var c = gc.call(this, t, o);
    if (o && o.willReadFrequently && !c.__r) {
      c.__w = this.width; c.__h = this.height; c.__r = new Uint8ClampedArray(this.width * this.height * 4);
      c.__yp = []; c.__kl = null; c.__ky = [];
    }
    return c;
  };
  function tp(c, x, y) { var m = c.__m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function dEkle(c, p) { var y = c.__yp; if (!y.length) y.push([]); y[y.length - 1].push(p); }
  function son(c) { var y = c.__yp, s = y.length ? y[y.length - 1] : null; return s && s.length ? s[s.length - 1] : null; }
  function sar(ad, f) { var o = P[ad]; P[ad] = function () { var r = o.apply(this, arguments); if (this.__r) f.apply(this, arguments); return r; }; }
  function yay(c, x, y, rx, ry, rot, a0, a1, ccw) {
    var T = 2 * Math.PI, d = a1 - a0;
    if (!ccw) { if (d >= T) d = T; else { d = d % T; if (d < 0) d += T; } } else { if (-d >= T) d = -T; else { d = d % T; if (d > 0) d -= T; } }
    var n = Math.max(8, Math.ceil(Math.abs(d) / T * 96)), cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    for (var i = 0; i <= n; i++) { var a = a0 + d * i / n, px = rx * Math.cos(a), py = ry * Math.sin(a); dEkle(c, tp(c, x + px * cr - py * sr, y + px * sr + py * cr)); }
  }
  function rgba(s) {
    var m = /^#([0-9a-f]{6})$/i.exec(s); if (m) { var v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255, 1]; }
    m = /^#([0-9a-f]{3})$/i.exec(s); if (m) return [0, 1, 2].map(function (i) { return parseInt(m[1][i], 16) * 17; }).concat(1);
    m = /^rgba?\\(([^)]*)\\)$/.exec(s); if (m) { var p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    return [0, 0, 0, 0];
  }
  P.createLinearGradient = function (x0, y0, x1, y1) {
    var st = [];
    return { __lg: [x0, y0, x1, y1], __st: st, addColorStop: function (o, r) { st.push([o, rgba(r)]); st.sort(function (a, b) { return a[0] - b[0]; }); } };
  };
  function boyaF(c) {
    var s = c.__s.fillStyle, ga = c.__s.globalAlpha;
    if (typeof s === 'string') { var r = rgba(s); return function () { return r; }; }
    if (s && s.__lg && s.__st.length) {
      var a = tp(c, s.__lg[0], s.__lg[1]), b = tp(c, s.__lg[2], s.__lg[3]), dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, st = s.__st;
      return function (x, y) {
        var t = ((x - a[0]) * dx + (y - a[1]) * dy) / L, i;
        if (t <= st[0][0]) return st[0][1];
        for (i = 1; i < st.length; i++) if (t <= st[i][0]) {
          var u = (t - st[i - 1][0]) / ((st[i][0] - st[i - 1][0]) || 1), p = st[i - 1][1], q = st[i][1];
          return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, p[3] + (q[3] - p[3]) * u];
        }
        return st[st.length - 1][1];
      };
    }
    return null;
  }
  /* tarama çizgisi: piksel merkezi (x+.5, y+.5) içerideyse f(x, y) */
  function tara(c, yp, kural, f) {
    var E = [], y0 = Infinity, y1 = -Infinity, W = c.__w, H = c.__h, kb = c.__kl ? c.__kl.b : null;
    yp.forEach(function (s) {
      if (s.length < 2) return;
      for (var i = 0; i < s.length; i++) {
        var a = s[i], b = s[(i + 1) % s.length];
        y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]);
        if (a[1] !== b[1]) E.push(a[1] < b[1] ? [a[0], a[1], b[0], b[1], 1] : [b[0], b[1], a[0], a[1], -1]);
      }
    });
    var ya = Math.max(0, Math.floor(y0), kb ? kb[1] : 0), yb = Math.min(H, Math.ceil(y1), kb ? kb[3] : H);
    var xa0 = kb ? kb[0] : 0, xb0 = kb ? kb[2] : W;
    for (var y = ya; y < yb; y++) {
      var yc = y + 0.5, X = [], i, w = 0;
      for (i = 0; i < E.length; i++) { var e = E[i]; if (yc >= e[1] && yc < e[3]) X.push([e[0] + (yc - e[1]) * (e[2] - e[0]) / (e[3] - e[1]), e[4]]); }
      X.sort(function (p, q) { return p[0] - q[0]; });
      for (i = 0; i < X.length - 1; i++) {
        w += X[i][1];
        if (kural === 'evenodd' ? i % 2 : w === 0) continue;
        var xa = Math.max(xa0, Math.ceil(X[i][0] - 0.5)), xb = Math.min(xb0, Math.ceil(X[i + 1][0] - 0.5));
        for (var x = xa; x < xb; x++) f(x, y);
      }
    }
  }
  function boya(c, yp, kural) {
    var F = boyaF(c), r = c.__r, W = c.__w, kl = c.__kl, ga = c.__s.globalAlpha;
    if (!F) return;
    tara(c, yp, kural, function (x, y) {
      var j = y * W + x; if (kl && !kl.m[j]) return;
      var s = F(x + 0.5, y + 0.5), sa = s[3] * ga, p = j * 4, da = r[p + 3] / 255, oa = sa + da * (1 - sa);
      if (oa <= 0) return;
      for (var k = 0; k < 3; k++) r[p + k] = (s[k] * sa + r[p + k] * da * (1 - sa)) / oa;
      r[p + 3] = oa * 255;
    });
  }
  function dik(c, x, y, w, h) { return [[tp(c, x, y), tp(c, x + w, y), tp(c, x + w, y + h), tp(c, x, y + h)]]; }
  sar('beginPath', function () { this.__yp = []; });
  sar('moveTo', function (x, y) { this.__yp.push([tp(this, x, y)]); });
  sar('lineTo', function (x, y) { dEkle(this, tp(this, x, y)); });
  sar('closePath', function () { var s = son(this), y = this.__yp; if (s) y.push([y[y.length - 1][0]]); });
  sar('rect', function (x, y, w, h) { this.__yp.push(dik(this, x, y, w, h)[0]); this.__yp.push([tp(this, x, y)]); });
  sar('roundRect', function (x, y, w, h, r) {
    r = Array.isArray(r) ? r[0] : r; r = Math.max(0, Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    var H = Math.PI / 2; this.__yp.push([]);
    yay(this, x + w - r, y + r, r, r, 0, -H, 0); yay(this, x + w - r, y + h - r, r, r, 0, 0, H);
    yay(this, x + r, y + h - r, r, r, 0, H, 2 * H); yay(this, x + r, y + r, r, r, 0, 2 * H, 3 * H);
    this.__yp.push([tp(this, x, y)]);
  });
  sar('arc', function (x, y, r, a0, a1, ccw) { yay(this, x, y, r, r, 0, a0, a1, ccw); });
  sar('ellipse', function (x, y, rx, ry, rot, a0, a1, ccw) { yay(this, x, y, rx, ry, rot, a0, a1, ccw); });
  sar('quadraticCurveTo', function (cx, cy, x, y) {
    var p1 = tp(this, cx, cy), p0 = son(this) || p1, p2 = tp(this, x, y);
    for (var i = 1; i <= 24; i++) { var t = i / 24, u = 1 - t; dEkle(this, [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); }
  });
  sar('bezierCurveTo', function (ax, ay, bx, by, x, y) {
    var p1 = tp(this, ax, ay), p0 = son(this) || p1, p2 = tp(this, bx, by), p3 = tp(this, x, y);
    for (var i = 1; i <= 24; i++) {
      var t = i / 24, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
      dEkle(this, [A * p0[0] + B * p1[0] + C * p2[0] + D * p3[0], A * p0[1] + B * p1[1] + C * p2[1] + D * p3[1]]);
    }
  });
  sar('fill', function (a, b) { if (a && typeof a === 'object') return; boya(this, this.__yp, a); });
  sar('fillRect', function (x, y, w, h) { boya(this, dik(this, x, y, w, h), 'nonzero'); });
  sar('clearRect', function (x, y, w, h) {
    var r = this.__r, W = this.__w, kl = this.__kl;
    tara(this, dik(this, x, y, w, h), 'nonzero', function (px, py) { var j = py * W + px; if (kl && !kl.m[j]) return; r[j * 4] = r[j * 4 + 1] = r[j * 4 + 2] = r[j * 4 + 3] = 0; });
  });
  sar('clip', function (a) {
    if (a && typeof a === 'object') return;
    var W = this.__w, eski = this.__kl, m = new Uint8Array(W * this.__h), b = [Infinity, Infinity, -Infinity, -Infinity];
    tara(this, this.__yp, a, function (x, y) {
      var j = y * W + x; if (eski && !eski.m[j]) return;
      m[j] = 1; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x + 1 > b[2]) b[2] = x + 1; if (y + 1 > b[3]) b[3] = y + 1;
    });
    if (b[0] === Infinity) b = [0, 0, 0, 0];
    this.__kl = { m: m, b: b };
  });
  sar('save', function () { this.__ky.push(this.__kl); });
  sar('restore', function () { if (this.__ky.length) this.__kl = this.__ky.pop(); });
  sar('reset', function () { this.__kl = null; this.__ky = []; this.__yp = []; this.__r.fill(0); });
  var gid = P.getImageData;
  P.getImageData = function (x, y, w, h) {
    if (!this.__r) return gid.apply(this, arguments);
    var o = new Uint8ClampedArray(w * h * 4), W = this.__w, H = this.__h;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var sx = x + i, sy = y + j; if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      var p = (sy * W + sx) * 4, q = (j * w + i) * 4; o[q] = this.__r[p]; o[q + 1] = this.__r[p + 1]; o[q + 2] = this.__r[p + 2]; o[q + 3] = this.__r[p + 3];
    }
    return { width: w, height: h, data: o };
  };
})();`;
async function kareT2(govde, palet = PAL8, ek = RASTER_EK, kaynak = SURUMLER[2].KAYNAK) {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX + ek, kaynak });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, govde.slice(0, 120));
  const r = k.kare(1, 'a', 1, 1080, 1920, { denetim: 1 });
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return r.m;
}
/* fillText anındaki fillStyle (ana tuvaldeki son '=fillStyle' kaydı) */
const metinRengi = (ops) => { let r = null; for (const o of ops) { if (o[0] === '=fillStyle') r = o[1]; if (o[0] === 'fillText') return r; } return null; };
const lumT = (h) => { const v = parseInt(h.slice(1), 16), f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(v >> 16 & 255) + 0.7152 * f(v >> 8 & 255) + 0.0722 * f(v & 255); };
const oranT = (a, b) => { const x = lumT(a), y = lumT(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const BLOB = 'c.fillStyle = "#111111"; c.beginPath(); c.arc(300, 300, 200, 0, Math.PI * 2); c.fill();';

test('k5 T2 (a): metni tümüyle örten blob (arc) piksel ölçümüyle altlık sayılır, delinmez; raster yoksa eski delik kalır', async () => {
  const govde = BLOB + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 260, 280);';
  const m = await kareT2(govde);
  assert.equal(eoKlip(m.bmp.ops), 0, 'altlık delinmez');
  assert.equal(metinRengi(m.bmp.ops), '#ffffff', 'yeterli kontrastta renk kalır');
  assert.equal(m.olcum.kontrastDuzelt, 0); assert.equal(m.olcum.plaka, 0);
  const ft = m.bmp.ops.findIndex((o) => o[0] === 'fillText'), fl = m.bmp.ops.findIndex((o) => o[0] === 'fill');
  assert.ok(fl >= 0 && fl < ft, 'blob metinden önce');
  const eski = await kareT2(govde, PAL8, '');
  assert.equal(eoKlip(eski.bmp.ops), 1, 'piksel okunamazsa (sıfır piksel) geometrik kural: delik');
});

test('k5 T2 (b): koyu altlıkta koyu yazı açık palet rengine döner (kontrastDuzelt)', async () => {
  const m = await kareT2(BLOB + YAZI + 'c.fillStyle = "#222222"; c.fillText("abcd", 260, 280);');
  assert.equal(eoKlip(m.bmp.ops), 0, 'altlık delinmez');
  const r = metinRengi(m.bmp.ops);
  assert.equal(r, '#ffffff', 'en yüksek kontrastlı palet rengi (fg)');
  assert.ok(oranT(r, '#111111') >= 4.5);
  assert.equal(m.olcum.kontrastDuzelt, 1); assert.equal(m.olcum.plaka, 0);
});

test('k5 T2 (b): açık zeminde düşük kontrastlı yazının palet rengi değişir; hedefi tutan renk kalır', async () => {
  const m = await kareT2('c.fillStyle = "#eeeeee"; c.fillRect(100, 100, 600, 400);' + YAZI + 'c.fillStyle = "#bbbbbb"; c.fillText("abcd", 200, 200);');
  const r = metinRengi(m.bmp.ops);
  assert.ok(Object.values(PAL8).includes(r), 'yeni renk paletten: ' + r);
  assert.ok(oranT(r, '#eeeeee') >= 4.5, 'kontrast ≥ 4,5: ' + r);
  assert.equal(m.olcum.kontrastDuzelt, 1); assert.equal(m.olcum.plaka, 0);
  const k = await kareT2('c.fillStyle = "#eeeeee"; c.fillRect(100, 100, 600, 400);' + YAZI + 'c.fillStyle = "#111111"; c.fillText("abcd", 200, 200);');
  assert.equal(metinRengi(k.bmp.ops), '#111111', 'yeterli kontrastta yazarın rengi korunur');
  assert.equal(k.olcum.kontrastDuzelt, 0);
});

test('k5 T2 (b): hiçbir palet rengi en az 3 vermezse okuma plakası (Y.pal.bg, α 0,85) metnin hemen altına çizilir', async () => {
  const SB = { bg: '#000000', fg: '#ffffff', vurgu: '#ffffff', ikincil: '#000000', vurguMetin: '#ffffff', vurguUstu: '#000000', soluk: '#ffffff' };
  const m = await kareT2('var g = c.createLinearGradient(400, 0, 480, 0); g.addColorStop(0, "#000000"); g.addColorStop(1, "#ffffff");' +
    'c.fillStyle = g; c.fillRect(0, 380, 1080, 120);' + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 400, 400);', SB);
  const ops = m.bmp.ops;
  assert.equal(m.olcum.plaka, 1, 'plaka sayılır');
  assert.equal(eoKlip(ops), 0, 'gradyan altlık delinmez');
  const ft = ops.findIndex((o) => o[0] === 'fillText'), rr = ops.findIndex((o) => o[0] === 'roundRect');
  assert.ok(rr >= 0 && rr < ft, 'plaka metinden önce');
  assert.equal(ops[rr + 1][0], 'fill', 'plaka dolgusu');
  const [, x, y, w, h, rad] = ops[rr];
  assert.ok(x < 400 && y < 400 && x + w > 480 && y + h > 440 && rad > 0, 'plaka metin kutusunu payla örter: ' + [x, y, w, h, rad]);
  const ara = ops.slice(0, rr);
  const son = (ad) => { for (let i = ara.length - 1; i >= 0; i--) if (ara[i][0] === '=' + ad) return ara[i][1]; };
  assert.equal(son('fillStyle'), '#000000', 'plaka rengi Y.pal.bg');
  assert.ok(Math.abs(son('globalAlpha') - 0.85) < 1e-9, 'plaka α 0,85');
  assert.equal(metinRengi(ops.slice(rr)), '#ffffff', 'plaka üstünde açık yazı');
});

test('k5 T2 (a): E10 kabı (gölge kutusu) olsa da kabın üstüne çizilen blob altlıktır, delinmez; renk kalır', async () => {
  const m = await kareT2('c.fillStyle = "#ffb71b"; c.fillRect(60, 60, 500, 500);' + BLOB + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 260, 280);');
  assert.equal(eoKlip(m.bmp.ops), 0, 'blob (kabın üstünde) delinmez');
  assert.equal(metinRengi(m.bmp.ops), '#ffffff', 'blob üstünde açık yazı kalır');
  assert.equal(m.olcum.kontrastDuzelt, 0); assert.equal(m.olcum.plaka, 0);
});

/* ---- T3: silme yerine taşıma (karar 3–5) ---- */
const T3_DAIRE = 'y.daire(c, 540, 900, 90, { renk: "vurgu" }); y.ikon(c, "canta", 540, 900, 90);';
const fillM = (ops) => { const o = ops.find((x) => x[0] === 'fill'); return o && ctm(o); };
test('k5 T3: başlığı kesen daire+ikon kümesi silinmez, birlikte taşınır', async () => {
  const k = await kabukU5(sahneK(T3_DAIRE + YAZI + 'c.fillText("abcdefghijklmnop", 300, 880);'));
  const m = k.kareAl(1);
  assert.equal(m.olcum.atlanan, 0, 'silinen yok');
  assert.equal(m.olcum.kaydirilan, 2, 'daire ve ikon taşındı');
  assert.ok(birim(ctm(metinOp(m.ops, 'abcdefghijklmnop')[0])), 'metin yerinde');
  const [d, i] = m.denetim.gruplar, yer = [300, 880, 620, 920];
  assert.ok(!d.atla && !i.atla);
  assert.ok(!kesisirK(d.b, yer) && !kesisirK(i.b, yer), 'küme metni kesmez ' + JSON.stringify([d.b, i.b]));
  assert.equal(d.b[1] - 809, i.b[1] - 846.5, 'küme aynı ofsetle taşındı');
  assert.equal(eoKlip(m.ops), 0, 'delik yok');
});
test('k5 T3: kartın içindeki tek ikon atlanmaz (piksel kart muafiyeti)', async () => {
  const g = 'y.ikon(c, "canta", 540, 900, 200); y.sekil(c, "squircle", 540, 900, 400, 400, { renk: "vurgu" }); y.ikon(c, "kalp", 600, 960, 120);';
  const kart = [339, 699, 741, 1101], icinde = (b) => b[0] >= kart[0] && b[1] >= kart[1] && b[2] <= kart[2] && b[3] <= kart[3];
  for (const kaynak of [K5_OFSSIZ, SURUMLER[2].KAYNAK]) {
    const m = await kareT2(g, PAL8, RASTER_EK, kaynak);
    assert.equal(m.olcum.atlanan, 0, 'ikon atlanmadı');
    const kalp = m.denetim.gruplar[2];
    assert.ok(!kalp.atla && icinde(kalp.b), 'kalp kartında kalır ' + JSON.stringify(kalp.b));
  }
});
test('k5 T3: taşınan küme başka metnin üstüne konmaz', async () => {
  const k = await kabukU5(sahneK(T3_DAIRE + YAZI + 'c.fillText("abcdefghijklmnop", 300, 880); c.fillText("qrstuvwxyzabcdef", 300, 700); c.fillText("qrstuvwxyzabcdef", 300, 1060);'));
  const m = k.kareAl(1);
  assert.equal(m.olcum.atlanan, 0);
  assert.equal(m.olcum.kaydirilan, 2);
  const metinler = [[300, 880, 620, 920], [299, 699, 621, 741], [299, 1059, 621, 1101]];
  for (const gr of m.denetim.gruplar) for (const yer of metinler) assert.ok(!kesisirK(gr.b, yer), JSON.stringify([gr.b, yer]));
});
test('k5 T3: ofset önbellekli; art arda karelerde titreme yok', async () => {
  const k = await kabukU5(sahneK(T3_DAIRE + YAZI + 'c.fillText("abcdefghijklmnop", 300, 880);'));
  const a = fillM(k.kareAl(1).ops), b = fillM(k.kareAl(1 + 1 / 30).ops), c = fillM(k.kareAl(1 + 2 / 30).ops);
  assert.ok(a && a[5] < 0, 'ofset uygulandı ' + JSON.stringify(a));
  assert.deepEqual(b, a); assert.deepEqual(c, a);
});

/* D1 (k12-s08): iki teker (y.daire grubu) + gruplanmamış y.cizgi teller/kadro metni keser; teker kümeleri ayrı taşınıp çizgiler
   yerinde kalınca G4b çizgileri kare kare atlıyordu (0↔2 titreme). Çizgiler dokundukları kümeyle tek parça taşınır. */
const BISIKLET = 'var r = 70, a = t * 6; for (var j = 0; j < 2; j++) { var cx = 400 + j * 224; y.daire(c, cx, 900, r, { cizgi: "fg", kalinlik: 12 });' +
  ' for (var s = 0; s < 4; s++) { var q = a + s * 1.5708; y.cizgi(c, cx, 900, cx + Math.cos(q) * r, 900 + Math.sin(q) * r, { renk: "fg", kalinlik: 4 }); } }' +
  ' y.cizgi(c, 400, 900, 512, 820, { renk: "fg", kalinlik: 10 }); y.cizgi(c, 512, 820, 624, 900, { renk: "fg", kalinlik: 10 });';
test('k5 D1 (k12-s08): tekerler ve gruplanmamış çizgiler tek parça taşınır; atlama yok, kareden kareye titreme yok', async () => {
  const k = await kabukU5(sahneK(BISIKLET + YAZI + 'c.fillText("abcdefghijklmnop", 300, 880);'));
  const kayma = (ops) => ops.filter((o) => o[0] === 'stroke').map((o) => { const m = ctm(o); return m ? m[4] + ',' + m[5] : '0,0'; });
  let ilk = null;
  for (let i = 0; i < 6; i++) {
    const m = k.kareAl(1 + i / 30);
    assert.equal(m.olcum.atlanan, 0, 'kare ' + i + ' silinen yok');
    const ky = kayma(m.ops), tek = [...new Set(ky)];
    assert.equal(ky.length, 12, 'iki teker + 8 tel + 2 kadro çizildi');
    assert.equal(tek.length, 1, 'tüm parçalar aynı ofset: ' + JSON.stringify(tek));
    assert.notEqual(tek[0], '0,0', 'küme metinden taşındı');
    if (ilk === null) ilk = tek[0]; else assert.equal(tek[0], ilk, 'ofset kareden kareye sabit');
  }
});

test('k5 D1 (k21-s01): kümenin kutusundan taşan ek birim (tüm genişlikte zemin çizgisi) kümeye katılmaz, yerinde kalır', async () => {
  const zemin = 'y.cizgi(c, 60, 972, 1020, 972, { renk: "fg", kalinlik: 8 });';
  const k = await kabukU5(sahneK(BISIKLET + zemin + YAZI + 'c.fillText("abcdefghijklmnop", 300, 880);'));
  const m = k.kareAl(1), st = m.ops.filter((o) => o[0] === 'stroke');
  const ky = st.map((o) => { const q = ctm(o); return q ? q[4] + ',' + q[5] : '0,0'; });
  assert.equal(m.olcum.atlanan, 0);
  assert.equal(ky.length, 13, 'bisiklet 12 + zemin 1');
  assert.equal(new Set(ky.slice(0, 12)).size, 1, 'bisiklet tek parça: ' + JSON.stringify(ky));
  assert.notEqual(ky[0], '0,0', 'bisiklet taşındı');
  assert.equal(ky[12], '0,0', 'zemin çizgisi yerinde');
});

/* D1 (k24-s07): eğik bant ve metni aynı globalAlpha ile beliriyor; α<1 iken bant altlık sayılmayınca bantta delik açılıyor
   ya da bant atlanıyordu, sonra birden geri geliyordu */
test('k5 D1 (k24-s07): belirirken (globalAlpha<1) eğik bant altlık sayılır; delinmez, atlanmaz', async () => {
  const govde = 'c.save(); c.globalAlpha = Math.min(1, t / 2); c.fillStyle = "#ffb71b"; c.beginPath(); c.moveTo(100, 820); c.lineTo(980, 800);' +
    ' c.lineTo(980, 1000); c.lineTo(100, 1020); c.closePath(); c.fill();' + YAZI + 'c.fillStyle = "#111111"; c.fillText("abcdefghijklmnop", 300, 890); c.restore();';
  const k = K5.kabuk({ onsozEk: GERCEK_CTX + RASTER_EK, kaynak: SURUMLER[2].KAYNAK });
  assert.deepEqual(sonuc(await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 })), { a: 'ok' });
  for (const [n, t] of [0.6, 1, 1.6, 2.5].entries()) {
    const r = k.kare(n + 1, 'a', t, 1080, 1920, { denetim: 1 });
    assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
    assert.equal(r.m.olcum.atlanan, 0, 't=' + t + ' bant atlanmadı');
    assert.equal(eoKlip(r.m.bmp.ops), 0, 't=' + t + ' bantta delik yok');
  }
});

/* D1 (k12-s06): yorum kartı tek klip altında (save; rect; clip; dolgu + kabarcıklar; restore) çiziliyordu; klipli ek birimler taşınamadığından
   kart silinip üstündeki avatar yetim kalıyordu. Klip kümesi klibiyle birlikte taşınır. */
const KART = 'c.save(); c.beginPath(); c.rect(100, 780, 560, 250); c.clip(); c.fillStyle = "#3355ff"; c.fillRect(100, 780, 560, 250);' +
  ' c.fillStyle = "#000000"; for (var q = 0; q < 6; q++) { c.beginPath(); c.arc(80 + q * 110 + t * 20, 900, 40, 0, 6.283); c.fill(); } c.restore();' +
  ' y.daire(c, 160, 905, 26, { dolgu: "fg" }); y.kutu(c, 220, 870, 300, 22, { r: 11, dolgu: "vurguUstu" }); y.kutu(c, 220, 925, 210, 22, { r: 11, dolgu: "vurguUstu" });';
test('k5 D1 (k12-s06): klipli kart (klip + dolgu + kabarcık) avatarı ve çubuklarıyla tek parça taşınır; atlama yok, yetim avatar yok', async () => {
  const k = await kabukU5(sahneK(KART + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefghijklmnop", 300, 1010);'), { ek: U5_EK.replace("'strokeRect']", "'strokeRect', 'rect']") });
  let ilk = null;
  for (let i = 0; i < 4; i++) {
    const m = k.kareAl(1 + i / 30);
    assert.equal(m.olcum.atlanan, 0, 'kare ' + i + ' silinen yok: ' + JSON.stringify(m.olcum));
    let s = 0; for (let j = 0; j < m.ops.length; j++) if (m.ops[j][0] === 'reset') s = j;
    const cz = m.ops.slice(s).filter((o) => o[0] === 'fillRect' || o[0] === 'fill' || o[0] === 'rect');
    const ky = [...new Set(cz.map((o) => { const q = ctm(o); return q ? q.join(',') : 'yok'; }))];
    assert.equal(cz.filter((o) => o[0] === 'rect').length, 1, 'klip yolu çizildi');
    assert.equal(cz.length, 1 + 1 + 6 + 1 + 2, 'klip + kart + 6 kabarcık + avatar + 2 çubuk');
    assert.equal(ky.length, 1, 'klip, kart, kabarcıklar, avatar ve çubuklar aynı dönüşüm: ' + JSON.stringify(ky));
    assert.notEqual(ky[0], '1,0,0,1,0,0', 'kart metinden taşındı');
    if (ilk === null) ilk = ky[0]; else assert.equal(ky[0], ilk, 'ofset kareden kareye sabit');
  }
});

/* ---- T4: kahin kalanları ---- */
/* kosu-21 sahne 5 (yazarın kodu, metinler gömülü): hap (y.kutu) metinle birlikte ölçekle büyür (t 2,2–2,8 ease.back, öncesi ölçek 0);
   çözücü hapı ikondan uzağa taşır, altlikCek metni yeniden içine alır */
const K21_S05 = "sahne(function(c,t,y){var w=y.w,h=y.h,g=y.guvenli,P=y.palet;c.fillStyle=P.bg;c.fillRect(0,0,w,h);var cx=w/2,cy=h*0.45,R=w*0.27;var m=[\"Lastik: patlak derdi bitsin.\",\"Yola tam gaz!\"];var pr=y.ease.out(y.aralik(t,0,0.3));var sis=y.aralik(t,0.6,3.6);var s=1+0.04*Math.sin(t*6)*(sis>0&&sis<1?1:0);c.save();c.translate(cx,cy);c.scale(s,s);y.daire(c,0,0,R*0.62,{cizgi:'soluk',kalinlik:w*0.012});for(var i=0;i<12;i++){var a=i/12*6.283+t*0.4;y.cizgi(c,Math.cos(a)*R*0.1,Math.sin(a)*R*0.1,Math.cos(a)*R*0.62,Math.sin(a)*R*0.62,{renk:'soluk',kalinlik:w*0.004})}y.halka(c,0,0,R,Math.max(0.02,y.ease.inOut(y.aralik(t,0,1.6))),{kalinlik:w*0.07,iz:'soluk',renk:'vurgu'});y.halka(c,0,0,R*1.18,sis,{kalinlik:w*0.012,iz:'bg',renk:'ikincil'});y.daire(c,0,0,w*0.025,{dolgu:'fg'});c.restore();var px=cx+R*1.35,py=cy+R*0.9;y.ikon(c,'bisiklet'==='x'?'':'bisiklet',w*0.5,h*0.78,w*0.2,{stil:'cizgi',renk:'ikincil',kalinlik:w*0.008});if(m[0]){var k=y.ease.out(y.aralik(t,0.3,1.0));c.globalAlpha=k;y.metin(c,m[0],{x:cx,y:g.y+h*0.09+(1-k)*h*0.03,boyut:h/28,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:2});c.globalAlpha=1}if(m[1]){var q=y.ease.back(y.aralik(t,2.2,2.8));var bw=w*0.6,bh=h*0.08;c.save();c.translate(cx,h*0.66);c.scale(q,q);y.kutu(c,0,0,bw,bh,{r:bh/2,dolgu:'vurgu'});y.metin(c,m[1],{x:0,y:bh*0.18,boyut:h/28,agirlik:'bold',renk:'vurguUstu',hiza:'center',maxGenislik:bw*0.9});c.restore()}});";
const K5_KAYNAK = SURUMLER[2].KAYNAK;
const yerine = (s, a, b) => { assert.equal(s.split(a).length, 2, 'kaynakta tek: ' + a); return s.replace(a, b); };
const K5_CEKSIZ = yerine(K5_KAYNAK, 'sayi += altlikCek(S, K, BL, O, gv, w, h);', '');
const K5_KARESIZ = yerine(K5_KAYNAK, 'Pt = o.ta ? cekKare(u, T.U[o.ta], o.P) : null', 'Pt = null');
const hapKareleri = async (kaynak, tler) => {
  const k = await kabukU5(K21_S05, { kaynak, sure: 5.35 }), r = [];
  for (const t of tler) {
    const m = k.kareAl(t), hap = m.denetim.gruplar.filter((g) => g.tur === 'kutu');
    const yazi = m.denetim.bloklar.filter((b) => b.yazi && b.yazi.startsWith('Yola tam gaz!'));
    r.push({ t, m, hap: hap[0], yazi: yazi[0] });
  }
  return r;
};
const icerir = (d, i, pay = 0) => d[0] <= i[0] - pay && d[1] <= i[1] - pay && d[2] >= i[2] + pay && d[3] >= i[3] + pay;
const HAP_T = [2.2273, 2.3, 2.4, 2.6727, 3.1182, 4.9];
/* hap dolgusu (metinden önceki son fill) ile ondan önceki çizim arasında evenodd kırpma (maske deliği) var mı; sahte bağlam save/restore
   kaydetmez, maske kırpması işlemin yolundan hemen önce yazılır */
const CIZIM = ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText'];
const hapKirpik = (ops) => {
  const mt = ops.findIndex((o) => o[0] === 'fillText' && o[1] === 'Yola tam gaz!');
  let son = -1;
  for (let i = mt - 1; i >= 0 && son < 0; i--) if (ops[i][0] === 'fill') son = i;
  assert.ok(son >= 0, 'hap dolgusu bulundu');
  let n = 0;
  for (let i = son - 1; i >= 0 && !CIZIM.includes(ops[i][0]); i--) if (ops[i][0] === 'clip' && ops[i][1] === 'evenodd') n++;
  return n;
};
test('k5 T4 altlikCek: taşınan hap ölçekle büyürken de metni her karede içine alır (silme yok, delik yok)', async () => {
  for (const { t, m, hap, yazi } of await hapKareleri(K5_KAYNAK, HAP_T)) {
    assert.ok(hap && yazi && hap.b && yazi.b, 't=' + t);
    assert.ok(!hap.atla, 'hap silinmez t=' + t);
    assert.equal(m.olcum.atlanan, 0, 't=' + t);
    assert.ok(icerir(hap.b, yazi.b), 'hap metni örter t=' + t + ' ' + JSON.stringify([hap.b, yazi.b]));
    assert.equal(hapKirpik(m.ops), 0, 'altlık (hap dolgusu) delinmez t=' + t);
  }
});
test('k5 T4 altlikCek: ölçek 0 karelerindeki nokta kutular (CEK_MIN) "metni içeriyor" sayılmaz; o karelerde hata yok', async () => {
  for (const { t, m, hap } of await hapKareleri(K5_KAYNAK, [0.5, 1.5, 2.1])) {
    assert.equal(m.olcum.atlanan, 0, 't=' + t);
    assert.ok(!hap || !hap.b || hap.b[2] - hap.b[0] < 4, 'ölçek 0: hap görünmez t=' + t);
  }
  const sonra = await hapKareleri(K5_KAYNAK, [3.1182]);
  assert.ok(icerir(sonra[0].hap.b, sonra[0].yazi.b), 'nokta kutular yön bulmayı bozmaz');
});
test('k5 T4 altlikCek: kapatılınca hap metni açıkta bırakır (testin ayırt ediciliği); yerel kip ölçekle doğru ölçeklenir', async () => {
  const ceksiz = await hapKareleri(K5_CEKSIZ, [3.1182]);
  assert.ok(!icerir(ceksiz[0].hap.b, ceksiz[0].yazi.b), 'altlikCek yokken hap metni içermez ' + JSON.stringify([ceksiz[0].hap.b, ceksiz[0].yazi.b]));
  /* yerel kaydırma (cekKare'siz) bu ortamın yazı ölçüsünde tek başına yetiyor; Chrome'daki kırpık kutu farkı kahin ile ölçülür (k21 t=2,2273) */
  const karesiz = await hapKareleri(K5_KARESIZ, HAP_T);
  assert.ok(karesiz.every((r) => icerir(r.hap.b, r.yazi.b)), 'yerel kaydırma (L) ölçek boyunca metni içerir');
});
test('k5 T4 silikMi (M4 daraltma 18.12, madde 5a): metni kesen soluk (α < %25) gruplanmamış dolgu bandı halka değildir, opak bant gibi atlanır (metnin altında delinmiş silik dolgu kalmaz); eski geniş muafiyetle delinirdi', async () => {
  const bant = (a) => BUYUK + 'c.globalAlpha = ' + a + '; c.fillStyle = "#ffffff"; c.fillRect(100, 290, 800, 8); c.globalAlpha = 1;' + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefgh", 200, 280);';
  assert.ok((await kareT2(bant(0.15))).olcum.atlanan >= 1, 'soluk dolgu bandı silik muafiyeti almaz: atlanır');
  assert.ok((await kareT2(bant(1))).olcum.atlanan >= 1, 'opak bant metne dokunamaz');
  /* ayırt edicilik: daraltma öncesi silikMi (gruplanmamış her silik op) soluk bandı atlamaz, delerdi */
  const GENIS = yerine(K5_KAYNAK, 'if (op.tam || !op.b || !DI || !halkaMi(op, op.g ? grupTurAd(op.g) : null)) return false;', 'if (op.g || op.tam || !op.b || !DI) return false;');
  const genis = await kareT2(bant(0.15), PAL8, RASTER_EK, GENIS);
  assert.equal(genis.olcum.atlanan, 0, 'eski kapsamda soluk bant silinmezdi');
  assert.ok(eoKlip(genis.bmp.ops) >= 1, 'eski kapsamda soluk bant metnin altında delinirdi');
});
/* silikMi + halkaMi k5 kaynağından alınıp bağımlılıkları taklit edilerek tek başına çalıştırılır (birim) */
const SILIK_KAYNAK = (() => {
  const b = K5_KAYNAK.indexOf('  function halkaMi('), s0 = K5_KAYNAK.indexOf('  function silikMi('), son = K5_KAYNAK.indexOf('\n  }\n', s0);
  assert.ok(b > 0 && s0 > b && son > s0, 'halkaMi/silikMi kaynakta');
  return K5_KAYNAK.slice(b, son + 4);
})();
const silikBirim = (px = 0) => {
  const ctx = vm.createContext({ _Math: Math, DI: {}, gruplar: [{ id: 1, tur: 'halka', ad: 'halka' }, { id: 2, tur: 'ikon', ad: 'yildiz' }, { id: 3, tur: 'daire', ad: 'daire' }],
    kutuK: (b) => b, kesKutu: (a, b) => (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3] ? [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])] : null),
    pikselKap: () => px, rasterOk: () => true });
  vm.runInContext(SILIK_KAYNAK + '\nthis.silikMi = silikMi; this.halkaMi = halkaMi; this.grupTurAd = grupTurAd;', ctx);
  return ctx;
};
const ZS = { ad: 'translate' };
const sOp = (ad, yol, ek) => Object.assign({ ad, a: [], d: {}, yol, n: yol ? yol.length : 0, tam: 0, g: 0, b: [60, 60, 140, 140] }, ek || {});
const sArc = (x, y, r, a0, a1) => ['arc', [x, y, r, a0, a1], ZS, null];
const TB = [80, 80, 200, 120];
test('k5 T4 silikMi birim: yalnız silik halka (gruplanmamış arc/ellipse stroke ya da halka grubu) muaftır; silik dolgu, çizgi, panel, Path2D, başka grup muaf değil', () => {
  const { silikMi } = silikBirim(0);
  const muaf = {
    'arc halka': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)]),
    'yay başına moveTo + arc': sOp('stroke', [['moveTo', [140, 100], ZS, null], sArc(100, 100, 40, 0, 6.2832)]),
    'ellipse halka': sOp('stroke', [['ellipse', [100, 100, 40, 20, 0, 0, 6.2832], ZS, null]]),
    'halka grubunda stroke': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)], { g: 1 })
  };
  const degil = {
    'arc dolgusu (disk)': sOp('fill', [sArc(100, 100, 40, 0, 6.2832)]),
    'fillRect dolgu': sOp('fillRect', null),
    'rect dolgu': sOp('fill', [['rect', [60, 60, 80, 80], ZS, null]]),
    'strokeRect kutu': sOp('strokeRect', null),
    'lineTo çizgisi': sOp('stroke', [['moveTo', [60, 100], ZS, null], ['lineTo', [140, 100], ZS, null]]),
    'roundRect panel': sOp('stroke', [['roundRect', [60, 60, 80, 80, 8], ZS, null]]),
    'yay + çizgi': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832), ['lineTo', [0, 0], ZS, null]]),
    'moveTo merkezde (dilim)': sOp('stroke', [['moveTo', [100, 100], ZS, null], sArc(100, 100, 40, 0, 1)]),
    'moveTo\'suz iki yay': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832), sArc(120, 100, 40, 0, 6.2832)]),
    'Path2D': sOp('stroke', null, { tam: 1 }),
    'ikon grubunda yay': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)], { g: 2 }),
    'daire grubunda yay': sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)], { g: 3 }),
    'halka grubunda dolgu': sOp('fill', [sArc(100, 100, 40, 0, 6.2832)], { g: 1 })
  };
  for (const [ad, op] of Object.entries(muaf)) assert.equal(silikMi(op, TB), true, 'muaf: ' + ad);
  for (const [ad, op] of Object.entries(degil)) assert.equal(silikMi(op, TB), false, 'muaf değil: ' + ad);
  /* silik değilse (metin kutusunda α ≥ %25 piksel) halka da muaf değil; metin kutusuna değmeyen halka muaf değil */
  assert.equal(silikBirim(0.3).silikMi(muaf['arc halka'], TB), false, 'opak halka muaf değil');
  assert.equal(silikMi(muaf['arc halka'], [300, 300, 400, 340]), false, 'metne değmeyen halka');
});
test('k5 T4 halkaMi: test/kahin.mjs kahinHalka ile aynı karar (M4 daraltma birebir kapsam)', async () => {
  const { kahinHalka } = await import('./kahin.mjs');
  const { halkaMi, grupTurAd } = silikBirim(0);
  assert.equal(grupTurAd(1), 'halka:halka'); assert.equal(grupTurAd(2), 'ikon:yildiz'); assert.equal(grupTurAd(9), null);
  const Z2 = { ad: 'rotate' }, el = (a0) => ['ellipse', [100, 100, 40, 20, 0.3, a0, a0 + 6.2832], ZS, null];
  const elBas = (a0) => [100 + 40 * Math.cos(a0) * Math.cos(0.3) - 20 * Math.sin(a0) * Math.sin(0.3), 100 + 40 * Math.cos(a0) * Math.sin(0.3) + 20 * Math.sin(a0) * Math.cos(0.3)];
  const vakalar = [
    [sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)]), null],
    [sOp('stroke', [sArc(100, 100, 40, 0, 6.2832), ['moveTo', [160, 100], ZS, null], sArc(100, 100, 60, 0, 6.2832)]), null],
    [sOp('stroke', [['moveTo', elBas(1), ZS, null], el(1)]), null],
    [sOp('stroke', [['moveTo', [elBas(1)[0] + 2, elBas(1)[1]], ZS, null], el(1)]), null],
    [sOp('stroke', [['moveTo', [140, 100], Z2, null], sArc(100, 100, 40, 0, 6.2832)]), null],
    [sOp('stroke', [['moveTo', [140, 100], ZS, null], ['=T', 'translate', [5, 0], Z2], sArc(100, 100, 40, 0, 6.2832)]), null],
    [sOp('stroke', [sArc(100, 100, 40, 0, 6.2832), ['=M', null, null, ZS], ['moveTo', [140, 100], ZS, null], sArc(100, 100, 40, 0, 6.2832)]), null],
    [sOp('stroke', [sArc(100, 100, 40, 0, 3.14), ['closePath', [], ZS, null]]), null],
    [sOp('stroke', [['bezierCurveTo', [1, 2, 3, 4, 5, 6], ZS, null]]), null],
    [sOp('stroke', []), null],
    [sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)], { g: 1 }), 'halka:halka'],
    [sOp('stroke', [sArc(100, 100, 40, 0, 6.2832)], { g: 2 }), 'ikon:yildiz'],
    [sOp('fill', [sArc(100, 100, 40, 0, 6.2832)]), null],
    [sOp('strokeRect', null), null]
  ];
  for (const [op, gt] of vakalar) assert.equal(halkaMi(op, gt), kahinHalka(op, gt), JSON.stringify([op.ad, op.yol, gt]));
});
test('k5 T4 rasterOk: ara tuval opak kareyi geri okuyamıyorsa (boş getImageData) sıfır okuma "boyamıyor/örtmüyor" sayılmaz; piksel altlık (kapsül) kararı verilmez', async () => {
  const SINAMASIZ = yerine(K5_KAYNAK, 'aTuval.ok = !!d && d.length >= 16 && d[3] === 255 && d[15] === 255;', 'aTuval.ok = true;');
  const T = YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 150, 210);', KAPSUL = 'y.sekil(c, "kapsul", 190, 230, 420, 320, { renk: "vurgu" });';
  assert.equal((await kareK5(KAPSUL + T)).denetim.bloklar[0].kap, 1, 'raster yokken metni içeren kapsül kap (çözücü taşımaz)');
  assert.equal((await kareK5(KAPSUL + T, { denetim: 1 }, SINAMASIZ)).denetim.bloklar[0].kap, 0, 'sınama yokken boş okuma kapsülü "örtmüyor" sayıp taşır (ayırt edicilik)');
});
/* D1 (İ2 K1/K4) */
const GID_SAY = `(function () { var P = globalThis.OffscreenCanvasRenderingContext2D.prototype, o = P.getImageData;
  globalThis.__gidSay = 0; P.getImageData = function () { globalThis.__gidSay++; return o.apply(this, arguments); }; })();`;
const gidSay = async (govde, kaynak) => {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX + RASTER_EK + GID_SAY, kaynak });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 });
  assert.deepEqual(sonuc(hz), { a: 'ok' });
  const r = k.kare(1, 'a', 1, 1080, 1920, { denetim: 1 });
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return k.ctx.__gidSay;
};
test('k5 D1 (İ2 K1): altlikPiksel ara tuval ölçümü örnek başına tek bütçe (PIK_ORNEK_BUTCE); çift başına yeniden kurulmaz', async () => {
  /* yarıçap t'ye bağlı: her örnekte önbellek anahtarı yeni (kapOnb isabet etmez); 40 daire × 8 metin = 320 çift/örnek */
  const govde = 'for (var i = 0; i < 40; i++) y.daire(c, 540, 400, 300 + i * 0.37 + t * 3, { dolgu: "vurgu" });' + YAZI +
    'c.fillStyle = "#ffffff"; for (var j = 0; j < 8; j++) c.fillText("A" + j, 300 + (j % 4) * 120, 300 + ((j / 4) | 0) * 120);';
  const n = await gidSay(govde);
  assert.ok(n <= 12 * 48 + 200, 'ara tuval okuması sınırlı: ' + n);
  const ESKI = yerine(K5_KAYNAK, 'if (pikBut <= 0) { u.pk[t.an] = -1; continue; }', 'pikBut = PIK_BUTCE;');
  const e = await gidSay(govde, ESKI);
  assert.ok(e > 2 * n, 'çift başına bütçe kurulunca okuma katlanır (ayırt edicilik): eski ' + e + ' yeni ' + n);
});
test('k5 D1 (İ2 K4): kırpılı işlemin piksel ölçümü önbelleğe alınmaz; kırpma kareden kareye değişince karar taze kareyle aynı', async () => {
  const govde = BUYUK + 'c.save(); c.beginPath(); c.rect(0, 0, t < 1 ? 60 : 1080, 1920); c.clip(); c.fillStyle = "#ffffff"; c.fillRect(100, 290, 800, 8); c.restore();' +
    YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefgh", 200, 280);';
  const iki = async (kaynak) => {
    const k = K5.kabuk({ onsozEk: GERCEK_CTX + RASTER_EK, kaynak });
    const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 });
    assert.deepEqual(sonuc(hz), { a: 'ok' });
    const a = k.kare(1, 'a', 0.5, 1080, 1920, { denetim: 1 }), b = k.kare(2, 'a', 2, 1080, 1920, { denetim: 1 });
    assert.ok(a && a.m.bmp && b && b.m.bmp);
    return b.m;
  };
  const taze = async (kaynak) => {
    const k = K5.kabuk({ onsozEk: GERCEK_CTX + RASTER_EK, kaynak });
    await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri: {} }], { palet: PAL8 });
    return k.kare(1, 'a', 2, 1080, 1920, { denetim: 1 }).m;
  };
  const sira = await iki(), yeni = await taze();
  assert.equal(sira.olcum.atlanan, yeni.olcum.atlanan, 'önceki karenin kırpılı ölçümü sonraki kareye taşınmaz');
  assert.equal(eoKlip(sira.bmp.ops), eoKlip(yeni.bmp.ops));
  const ESKI = yerine(K5_KAYNAK, 'if (op.k && op.k.length) return null;', '');
  const es = await iki(ESKI), ey = await taze(ESKI);
  assert.notEqual(es.olcum.atlanan + '/' + eoKlip(es.bmp.ops), ey.olcum.atlanan + '/' + eoKlip(ey.bmp.ops), 'kırpma anahtarsız önbellekte bayat karar (ayırt edicilik)');
});

/* onay-t6 (Berkay 18.12, kahin M2 en büyük): çakışma çözümü karenin en büyük alanlı öğesini asla silmez; küçük olan kırpılır,
   taşınır ya da silinir. Ayırt edicilik: bekçi kapatılınca (EB/EO seçilmez) eski davranış (büyük öğe atlanır) geri gelir. */
const BEKCISIZ = () => yerine(yerine(K5_KAYNAK, 'if (ea0 > ebA) { ebA = ea0; EB = G; }', ''), 'if (ea0 > ebA) { ebA = ea0; EO = op; EB = null; }', '');
const grupAtla = (m, ad) => m.denetim.gruplar.filter((g) => g.ad === ad && g.atla).length;
test('k5 onay-t6 M2: E9 ikon üstüne çizilen daha büyük ikon atlanmaz; küçük olan atlanır (bekçisiz eski davranış büyük ikonu atlar)', async () => {
  const g = 'y.ikon(c, "ampul", 540, 800, 200, { stil: "dolu" }); y.ikon(c, "roket", 540, 800, 420, { stil: "dolu" });';
  const m = await kareK5(g, { denetim: 1 }, K5_OFSSIZ);
  assert.equal(grupAtla(m, 'roket'), 0, 'en büyük öğe (roket) silinmez');
  assert.equal(grupAtla(m, 'ampul'), 1, 'küçük öğe (ampul) büyüğün kutusuyla kırpılır, çoğu giderse atlanır');
  const e = await kareK5(g, { denetim: 1 }, yerine(BEKCISIZ(), 'OFS_AC = true', 'OFS_AC = false'));
  assert.equal(grupAtla(e, 'roket'), 1, 'bekçisiz: sonra çizilen büyük ikon atlanır (ayırt edicilik)');
});
test('k5 onay-t6 M2: taşınamayan metin tek (en büyük) ikonun ortasındaysa ikon atlanmaz, metnin altlığı olur; opak bant da atlanmaz', async () => {
  const orta = await kareK5(YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefg", 230, 780); y.ikon(c, "roket", 300, 800, 120);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(orta.olcum.atlanan, 0, 'en büyük ikon atlanmaz');
  const e = await kareK5(YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefg", 230, 780); y.ikon(c, "roket", 300, 800, 120);', { denetim: 1 },
    yerine(BEKCISIZ(), 'OFS_AC = true', 'OFS_AC = false'));
  assert.equal(e.olcum.atlanan, 1, 'bekçisiz: ikon G4 ile atlanır (ayırt edicilik)');
  const bant = 'c.fillStyle = "#ffffff"; c.fillRect(100, 290, 800, 8);' + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefgh", 200, 280);';
  assert.equal((await kareT2(bant)).olcum.atlanan, 0, 'tek (en büyük) opak bant G4b ile atlanmaz');
  assert.ok((await kareT2(bant, PAL8, RASTER_EK, BEKCISIZ())).olcum.atlanan >= 1, 'bekçisiz: opak bant atlanır (ayırt edicilik)');
});
/* M4 daraltma (18.12, doğrula-t6 DÜŞÜK): EB/EO altlığa çevrildiğinde olcum.altlik sayılır (atlanan'a girmez, görünür kalır) */
test('k5 M4 daraltma: altlığa çevrilen en büyük öğe olcum.altlik ile sayılır (grup EB ve ham işlem EO)', async () => {
  const ikon = YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefg", 230, 780); y.ikon(c, "roket", 300, 800, 120);';
  const m = await kareK5(ikon, { denetim: 1 }, K5_OFSSIZ);
  assert.equal(m.olcum.altlik, 1, 'EB (ikon grubu) altlık oldu');
  assert.equal(m.olcum.atlanan, 0);
  /* klipli metin taşınamaz (metin kaçışı yok) → G4b'de EO (ham bant) altlikYap yoluna düşer; klipsiz metin bantdan kaçar (altlik 0) */
  const bant = 'c.fillStyle = "#ffffff"; c.fillRect(100, 290, 800, 8);' + YAZI +
    'c.save(); c.beginPath(); c.rect(0, 0, 1080, 1920); c.clip(); c.fillStyle = "#ffffff"; c.fillText("abcdefgh", 200, 280); c.restore();';
  const b = await kareT2(bant);
  assert.equal(b.olcum.altlik, 1, 'EO (ham bant) altlık oldu');
  assert.equal(b.olcum.atlanan, 0);
  assert.equal(eoKlip(b.bmp.ops), 0, 'altlık delinmez');
  const be = await kareT2(bant, PAL8, RASTER_EK, BEKCISIZ());
  assert.equal(be.olcum.altlik, 0, 'bekçisiz: EO yok, bant atlanır (ayırt edicilik)');
  assert.equal(be.olcum.atlanan, 1);
  const e = await kareK5(ikon, { denetim: 1 }, yerine(BEKCISIZ(), 'OFS_AC = true', 'OFS_AC = false'));
  assert.equal(e.olcum.altlik, 0, 'bekçisiz: altlık yok, ikon atlanır (ayırt edicilik)');
  assert.equal(e.olcum.atlanan, 1);
  const s = await kareK5('c.fillStyle = "#ffffff"; c.fillRect(0, 0, 10, 10);', { denetim: 1 }, K5_OFSSIZ);
  assert.equal(s.olcum.altlik, 0, 'metinsiz karede altlık sayılmaz');
  assert.ok(Object.keys(m.olcum).length <= 32, 'host olcumTemiz 32 anahtar sınırı');
});
test('k5 onay-t6 M2: en büyük öğe alanı gölgeyi saymaz (gölgeli küçük kutu, gölgesiz büyük bandı geçemez)', async () => {
  const g = 'c.fillStyle = "#ff0000"; c.fillRect(200, 885, 700, 60); c.save(); c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 60;' +
    'y.kutu(c, 340, 850, 400, 80, { r: 12, dolgu: "ikincil" }); c.restore();' + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefgh", 380, 870);';
  const bantVar = (m) => m.bmp.ops.some((o) => o[0] === 'fillRect' && o.includes(885) && o.includes(700));
  assert.ok(bantVar(await kareT2(g)), 'en büyük öğe gölgesiz bant: çizilir (silinmez)');
  const GOLGELI = yerine(K5_KAYNAK, 'op.bc = [b[0], b[1], b[2], b[3]];', '');
  assert.ok(!bantVar(await kareT2(g, PAL8, RASTER_EK, GOLGELI)), 'gölge sayılınca kutu en büyük olur, bant atlanır (ayırt edicilik)');
});

/* D1 (k24-s02): metin globalAlpha 0'dan belirirken altından 7 blob aşağıdan giriyordu; görünmez/soluk metin engel sayılıp blob'lar
   birkaç kare atlanıyor (sonra birden beliriyor), α=0 metin için bloblarda maske deliği açılıyordu. Sahne kosu-24 s02'nin kodu. */
const K24_S02 = "sahne(function(c,t,y){var W=y.w,H=y.h,P=y.palet;c.fillStyle=P.bg;c.fillRect(0,0,W,H);y.doku(c,'kagit',{yogunluk:0.3});var g=y.guvenli;var cx=W/2,cy=H*0.42;var n=7;for(var i=0;i<n;i++){var a=y.ease.out(y.aralik(t,i*0.06,i*0.06+0.3));var sal=Math.sin(t*2+i)*W*0.01;var ang=(y.rnd()*0+((i*53)%40)-20)*Math.PI/180*(0.5+0.5*Math.sin(t*1.5+i));var dx=(((i*37)%11)-5)*W*0.025;var dy=(((i*29)%9)-4)*H*0.018;c.save();c.translate(cx+dx+sal,cy+dy+(1-a)*H*0.3);c.rotate(ang);var k=i%3;var renk=k==0?'vurgu':(k==1?'ikincil':'soluk');y.sekil(c,'blob',0,0,W*0.5,H*0.2,{renk:renk,cizgi:'fg',kalinlik:W*0.006,titre:1});c.restore();}var s=1+0.05*Math.sin(t*6);y.golge(c,{bulaniklik:W*0.03,dx:0,dy:W*0.01});y.sekil(c,'blob',cx,cy,W*0.4*s,H*0.2*s,{renk:'vurgu',cizgi:'fg',kalinlik:W*0.008,titre:2});y.golge(c);y.ikon(c,'sunum',cx,cy,W*0.2,{stil:'cizgi',renk:'vurguUstu',kalinlik:W*0.008});for(var j=0;j<3;j++){var q=Math.sin(t*5+j*2)*W*0.02;y.ikon(c,'uyari',cx+(j-1)*W*0.2+q,cy-H*0.16,W*0.07,{stil:'dolu',renk:'fg'});}var m=y.ease.out(y.aralik(t,0.3,0.8));c.globalAlpha=m;y.metin(c,y.veri.metinler[0],{x:cx,y:H*0.72+(1-m)*H*0.03,boyut:W*0.085,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:2});c.globalAlpha=1;});";
test('k5 D1 (k24-s02): görünmez metin delik/atlama doğurmaz; soluk (belirmekte olan) metin şekli atlatmaz', async () => {
  const k = K5.kabuk({ onsozEk: GERCEK_CTX + RASTER_EK, kaynak: SURUMLER[2].KAYNAK });
  assert.deepEqual(sonuc(await k.yukle([{ id: 'a', sure: 4, kod: K24_S02, veri: { metinler: ['Sonuç: karışan öncelikler.'] } }], { palet: PAL8 })), { a: 'ok' });
  for (const [n, t] of [0.1, 0.2, 0.3, 0.3645, 0.4, 0.45].entries()) {
    const r = k.kare(n + 1, 'a', t, 1080, 1920, { denetim: 1 });
    assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
    assert.equal(r.m.olcum.atlanan, 0, 't=' + t + ' blob atlanmadı');
    if (t <= 0.3) assert.equal(eoKlip(r.m.bmp.ops), 0, 't=' + t + ' görünmez metin için delik yok');
  }
});

// ================= kp1'e özgü (F19-4): y.pro elle çizilmiş kütüphane =================
const KP1_HTML = SURUMLER[3].HTML, K5_HTML = SURUMLER[2].HTML;
const PRO_AD = ['karakter', 'balon', 'kafes', 'kapak', 'sohbet', 'skor', 'gecis', 'burc', 'burcIzgara', 'ilkGor', 'mum', 'saat', 'zamanCizgisi', 'ortam'];
async function kareP(govde, { t = 1, tohum = 42, denetim = 1, onsoz = GERCEK_CTX, kabukYap = KP1.kabuk, veri = {} } = {}) {
  const k = kabukYap({ onsozEk: onsoz });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri }], { palet: PAL8, tohum });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, govde.slice(0, 160));
  const r = k.kare(1, 'a', t, 1080, 1920, denetim ? { denetim: 1 } : {});
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return { ops: JSON.parse(JSON.stringify(r.m.bmp.ops)), kayit: r.m.kayit ? JSON.parse(JSON.stringify(r.m.kayit)) : null, olcum: r.m.olcum };
}
const yazilarP = (ops) => ops.filter((o) => o[0] === 'fillText').map((o) => o[1]);
// kütüphanenin her öğesini bir karede çizen örnek sahne gövdesi (guvenlik.mjs IYI_PRO ile aynı biçim)
const PRO_HEPSI = 'var P = y.pro, g = y.guvenli, v = y.veri.pro;' +
  'P.kapak(c, y.veri.baslik, t, { ust: v.ust, alt: v.alt });' +
  'var k = P.kafes(c, 3, 2, { alan: { x: g.x, y: g.y + g.h * 0.55, w: g.w, h: g.h * 0.2 }, etiketler: y.veri.etiketler, secili: 1, ilerleme: 1 });' +
  'P.karakter(c, "ada", g.x + g.w * 0.25, g.y + g.h * 0.5, g.h * 0.25, { ifade: "gulen", t: t, konus: true });' +
  'P.karakter(c, 7, g.x + g.w * 0.75, g.y + g.h * 0.5, g.h * 0.25, { ifade: "saskin", t: t, ayna: true });' +
  'P.balon(c, v.balon, g.x + g.w * 0.3, g.y + g.h * 0.22, { tur: "konusma" });' +
  'P.skor(c, 1250, 0.7, { y: g.y + g.h * 0.85, etiket: v.etiket, sonEk: " TL" });' +
  'P.sohbet(c, v.mesajlar, t * 3, { alan: { x: g.x, y: g.y + g.h * 0.05, w: g.w * 0.4, h: g.h * 0.3 }, baslik: v.ust, kim: "can" });' +
  'P.gecis(c, "iris", 0.3);';
// F19 §2.2c: sahneye özgü durum y.veri.pro altında (kp1 süzer); baslik/etiketler standart alanlar
const PRO_VERI = { baslik: 'Satış ekibi neden kaçırıyor?', etiketler: ['Ara', 'Yaz', 'Teklif', 'Takip', 'Kapat', 'Ölç'],
  pro: { ust: 'Bölüm 1', alt: 'Üç hata, üç çözüm', balon: 'Bu teklif hâlâ geçerli mi?', etiket: 'Kazanılan',
    mesajlar: ['Merhaba!', 'Teklifi gördünüz mü?', { yazi: 'Evet, bugün dönüyorum', ben: false }] } };

test('kp1: k5 + yalnız eklemeler (başlık, kütüphane bloğu, PRO kurulumu, pro: PRO); k5 dosyası y.pro içermez', () => {
  assert.ok(KP1_HTML.includes('kabuğu kp1'));
  assert.ok(!K5_HTML.includes('pro: PRO') && !K5_HTML.includes('karakterCiz'), 'k5 değişmedi');
  let s = KP1_HTML;
  const bas = s.indexOf('  /* ---------- kp1: y.pro elle'), son = s.indexOf("  /* E9: grup sarmalayıcıları YARDIM");
  assert.ok(bas > 0 && son > bas);
  s = s.slice(0, bas) + s.slice(son);
  const pb = s.indexOf('  /* kp1: y.pro grupları'), ps = s.indexOf('  var YARDIM = _dondur({');
  assert.ok(pb > 0 && ps > pb);
  s = s.slice(0, pb) + s.slice(ps);
  // video3 F2 (kp1?v=5): v5 bloğu ayrı işaretli, yalnız ekleme; kök adlar ve k5 koduna çağrı satırları tam satır
  const v5 = s.indexOf('/* ---------- kp1 v5 (video3 F2)');
  assert.ok(v5 < 0, 'v5 bloğu kütüphane bloğunun içinde');
  assert.equal(s.split('\n').filter((l) => l.includes('/* kp1-v5 */')).length, 13, 'on üç işaretli v5 satırı');
  s = s.split('\n').filter((l) => !l.includes('/* kp1-v5 */')).join('\n');
  // video3 kp6 (kp1?v=6): aynı kalıp, tam satır ekler
  assert.equal(s.split('\n').filter((l) => l.includes('/* kp1-v6 */')).length, 9, 'dokuz işaretli v6 satırı');
  s = s.split('\n').filter((l) => !l.includes('/* kp1-v6 */')).join('\n');
  s = s.split(', pro: PRO\n').join('\n');
  // vpux45 (kp1?v=4): ölçüm eklerinin k5 koduna çağrı satırları (yalnız tam satır, işaretli)
  assert.equal(s.split('\n').filter((l) => l.includes('/* kp1-olcum */')).length, 4, 'dört işaretli çağrı satırı');
  s = s.split('\n').filter((l) => !l.includes('/* kp1-olcum */')).join('\n');
  s = s.split('    var pv = proVeriTemizle(v.pro);\n    if (pv !== undefined) o.pro = pv;\n').join('');
  const vb = s.indexOf('  /* kp1 (F19 §2.2c): Pro sahne durumu'), vs = s.indexOf('  function projeTemizle(p) {');
  assert.ok(vb > 0 && vs > vb);
  s = s.slice(0, vb) + s.slice(vs);
  s = s.replace(/\/\* SMC AI Video sahne kabuğu kp1 \([\s\S]*?Taban k5 \(F12-8;/, '/* SMC AI Video sahne kabuğu k5 (F12-8;');
  assert.equal(s, K5_HTML, 'kp1 eksi eklemeler = k5');
});

test('kp1: y.pro dondurulmuş; 14 işlev + 16 karakter, 8 ifade, 6 geçiş, 12 burç, 10 motif, 6 ortam listesi; k5 y.pro vermez', async () => {
  const govde = 'var P = y.pro; c.fillText(Object.keys(P).join(","), 0, 0); c.fillText(String(Object.isFrozen(P) && Object.isFrozen(P.karakterler)), 0, 0);' +
    'c.fillText(P.karakterler.length + "/" + P.ifadeler.length + "/" + P.gecisler.length + "/" + P.burclar.length + "/" + P.motifler.length + "/" + P.ortamlar.length, 0, 0);' +
    'c.fillText(String(Object.isFrozen(P.ifadeler) && Object.isFrozen(P.gecisler) && Object.isFrozen(P.burclar) && Object.isFrozen(P.motifler) && Object.isFrozen(P.ortamlar)), 0, 0);';
  const { ops } = await kareP(govde);
  const s = yazilarP(ops);
  assert.deepEqual(s[0].split(','), [...PRO_AD, 'karakterler', 'ifadeler', 'gecisler', 'burclar', 'motifler', 'ortamlar']);
  assert.equal(s[1], 'true');
  assert.equal(s[2], '16/8/6/12/10/6');
  assert.equal(s[3], 'true');
  const k5 = await kareP('c.fillText(typeof y.pro, 0, 0);', { kabukYap: K5.kabuk });
  assert.deepEqual(yazilarP(k5.ops), ['undefined']);
});

test('kp1: tüm öğeler hata atmadan çizer; dış görsel yok; save/restore dengeli; sonuçlar dondurulmuş kutular', async () => {
  const govde = PRO_HEPSI.replace('var k = P.kafes(', 'var kk = P.kafes(') +
    'var r = [P.karakter(c, "zeynep", 500, 1500, 300), P.balon(c, "a", 500, 900), P.kapak(c, "b", 1), P.sohbet(c, ["x"], 1), P.skor(c, 3, 1), P.gecis(c, "perde", 0.2)];' +
    'c.fillText(r.map(function (v) { return v && Object.isFrozen(v) ? "d" : "x"; }).join("") + "/" + kk.length + "/" + Object.isFrozen(kk[0]), 0, 0);';
  for (const onsoz of ['', GERCEK_CTX]) {
    const { ops } = await kareP(govde, { onsoz, veri: PRO_VERI, denetim: onsoz ? 1 : 0 });
    assert.ok(yazilarP(ops).includes('dddddd/6/true'), JSON.stringify(yazilarP(ops)));
    assert.equal(ops.filter((o) => o[0] === 'drawImage' || o[0] === 'createPattern').length, 0, 'dış görsel/desen yok');
    if (!onsoz) assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'save/restore dengesi');
    assert.ok(ops.length > 200);
  }
});

test('kp1: belirlenimci (aynı tohum aynı işlemler); tohum değişince karakter oynaması değişir', async () => {
  const a = await kareP(PRO_HEPSI, { veri: PRO_VERI, t: 1.37 }), b = await kareP(PRO_HEPSI, { veri: PRO_VERI, t: 1.37 });
  assert.deepEqual(a.ops, b.ops);
  const k = 'y.pro.karakter(c, "ada", 540, 1400, 600, { t: t });';
  const x = await kareP(k, { tohum: 1 }), z = await kareP(k, { tohum: 2 });
  assert.notDeepEqual(x.ops, z.ops);
});

test('kp1: yanlış argüman undefined döner (hata atmaz); kafes 16 hücreyi aşamaz', async () => {
  const govde = 'var P = y.pro, h = function () { throw 1; }, kotu = { get ifade() { return h(); } };' +
    'var r = [P.karakter(c, {}, 1, 1, 1), P.karakter(c, "ada", 1, 1, -5), P.karakter(c, "ada", 1, 1, 10, kotu), P.karakter(null, "ada", 1, 1, 1),' +
    'P.kafes(c, 5, 3), P.kafes(c, 4, 5), P.kafes(c, 0, 1), P.kafes(c, 2.5, 2), P.kafes(c, "2", 2), P.balon(c, "", 1, 1), P.balon(c, "a", "1", 1),' +
    'P.gecis(c, "yok", 0.5), P.gecis(c, "perde", 0), P.skor(c, "x", 1), P.kapak(c, "", 0), P.sohbet(c, "x", 1), P.kafes({}, 2, 2)];' +
    'c.fillText(r.map(function (v) { return typeof v; }).join(","), 0, 0);' +
    'c.fillText(P.kafes(c, 4, 4).length + "/" + P.kafes(c, 3, 4).length + "/" + P.kafes(c, 1, 1).length, 0, 0);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  const s = yazilarP(ops);
  assert.deepEqual(s[0].split(','), Array(17).fill('undefined'));
  assert.equal(s[1], '16/12/1');
  assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'hata yolunda da restore');
});

test('kp1: karakter kim: ad, tamsayı (mod 16), bilinmeyen ad özetle; 16 × 8 ifade çizilir', async () => {
  const govde = 'var P = y.pro, n = 0; for (var i = 0; i < 16; i++) for (var j = 0; j < 8; j++) { if (P.karakter(c, P.karakterler[i], 60 + i * 60, 200 + j * 200, 120, { ifade: P.ifadeler[j], t: t })) n++; }' +
    'var a = P.karakter(c, 3, 100, 1800, 100), b = P.karakter(c, 19, 100, 1800, 100), d = P.karakter(c, "can", 100, 1800, 100);' +
    'c.fillText(n + "/" + (a.r === b.r && a.basY === d.basY) + "/" + typeof P.karakter(c, "kimsebilmez", 1, 1, 10), 0, 0);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  assert.deepEqual(yazilarP(ops), ['128/true/object']);
});

test('kp1: denetim grupları (tür = ad, sıra); kütüphane içindeki metin kendi grubunda', async () => {
  const { kayit } = await kareP(PRO_HEPSI, { veri: PRO_VERI });
  const g = kayit.grup.map((x) => [x.tur, x.ad, x.sira]);
  assert.deepEqual(g, [['kapak', 'kapak', 0], ['kafes', 'kafes', 0], ['karakter', 'karakter', 0], ['karakter', 'karakter', 1],
    ['balon', 'balon', 0], ['skor', 'skor', 0], ['sohbet', 'sohbet', 0], ['gecis', 'gecis', 0]]);
  const metinG = kayit.islem.filter((o) => o.ad === 'fillText');
  assert.ok(metinG.length > 0);
});

test('kp1: dilsiz kütüphane: yalnız sahnenin verdiği dizgiler çizilir (sayı biçimi dışında)', async () => {
  const { ops } = await kareP(PRO_HEPSI, { veri: PRO_VERI, t: 3.9, onsoz: '', denetim: 0 });
  const V = PRO_VERI.pro, verilen = [PRO_VERI.baslik, V.ust, V.alt, ...PRO_VERI.etiketler, V.balon, V.etiket, 'Merhaba!', 'Teklifi gördünüz mü?', 'Evet, bugün dönüyorum'];
  const cizilen = yazilarP(ops);
  for (const x of [V.ust, V.balon, V.etiket, 'Merhaba!']) assert.ok(cizilen.some((s) => s.includes(x.slice(0, 6))), 'y.veri.pro dizgisi çizilmedi: ' + x);
  for (const s of cizilen) {
    if (/^[0-9.,]+ TL$/.test(s)) continue;
    assert.ok(verilen.some((v) => v.includes(s) || s.includes('…') && v.startsWith(s.replace('…', '').trim())), 'kütüphane kendi metnini çizdi: ' + s);
  }
});

test('kp1: kısmi geçiş önce saydam tam örtüyle bekleyen metni boşaltır (metin geçişin altında kalır); p=1 tam örtü', async () => {
  const { ops } = await kareP(YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcd", 150, 230); y.pro.gecis(c, "perde", 0.5);');
  const yi = ops.findIndex((o) => o[0] === 'fillText' && o[1] === 'abcd'), fi = ops.map((o) => o[0]).lastIndexOf('fill');
  assert.ok(yi >= 0 && fi > yi, 'metin geçişten önce: ' + yi + ' < ' + fi);
  const tam = await kareP('y.pro.gecis(c, "iris", 1, { renk: "vurgu" });');
  assert.ok(tam.ops.some((o) => o[0] === 'fillRect' && o[1] === 0 && o[2] === 0 && o[3] === 1080 && o[4] === 1920));
});

test('kp1: y.veri.pro düz JSON süzgeci — derin dondurulur, sınırlar (derinlik, dizi, anahtar, dizgi, toplam), bozuk kök yok sayılır', async () => {
  const govde = 'var p = y.veri.pro; if (!p) { c.fillText("yok", 0, 0); return; }' +
    'c.fillText([Object.isFrozen(p), Object.isFrozen(p.a), Object.isFrozen(p.a[2]), p.a.length, p.s.length, typeof p.f, typeof p.u, String(p.d && p.d.x && p.d.x.y && p.d.x.y.z),' +
    ' Object.keys(p).join("+"), p.c, p.n === null, p.b].join("|"), 0, 0);';
  const pro = { a: [1, 'x', { k: 2 }, ...Array(40).fill(0)], s: 'q'.repeat(900), f: function () {}, u: undefined, d: { x: { y: { z: { w: 1 } } } },
    c: 'a\u0000b\u001fc', n: null, b: true, 'kotu-ad': 1, sayi: Infinity };
  const { ops } = await kareP(govde, { veri: { pro }, onsoz: '', denetim: 0 });
  const [x] = yazilarP(ops);
  assert.equal(x, 'true|true|true|24|400|undefined|undefined|undefined|a+s+d+c+n+b|a b c|true|true');
  for (const bozuk of [[1, 2], 'x', 5, null, { s: 'ğ'.repeat(400), t: Array(24).fill('ş'.repeat(400)) }]) {
    const r = await kareP(govde, { veri: { pro: bozuk }, onsoz: '', denetim: 0 });
    assert.deepEqual(yazilarP(r.ops), ['yok'], JSON.stringify(bozuk).slice(0, 60));
  }
  const ana = await kareP('c.fillText(Object.keys(y.veri).join("+"), 0, 0);', { veri: { pro: { a: 1 }, baslik: 'b' }, onsoz: '', denetim: 0 });
  assert.deepEqual(yazilarP(ana.ops), ['baslik+metinler+sayilar+etiketler+pro']);
  const k5 = await kareP('c.fillText(typeof y.veri.pro, 0, 0);', { veri: { pro: { a: 1 } }, kabukYap: K5.kabuk, onsoz: '', denetim: 0 });
  assert.deepEqual(yazilarP(k5.ops), ['undefined'], 'k5 veri.pro geçirmez');
});

/* ---- k6 (F12-7f): atlama dökümü + Berkay onaylı 2D-2 a/b/e bayrakları + ikon takma adları ---- */
const K6_KAYNAK = SURUMLER[4].KAYNAK;
const K6_BAYRAK = ['K6_ALFA_MUAF', 'K6_GOLGE_PAY', 'K6_KUME', 'K6_TAKMA'];
const k6Kapat = (s, ...adlar) => adlar.reduce((x, a) => yerine(x, a + ' = true', a + ' = false'), s);
const ofssuz = (s) => yerine(s, 'OFS_AC = true', 'OFS_AC = false');
const K6_KAPALI = k6Kapat(K6_KAYNAK, ...K6_BAYRAK);
const K6_OFSSIZ = ofssuz(K6_KAYNAK);
const atOzet = (m) => [...(m.denetim.atlamalar || [])].map((a) => a.yer + ':' + a.tur + ':' + a.ad);
const ikonAtla = (m, ad) => m.denetim.gruplar.some((g) => g.ad === ad && g.atla);
const K6_ALFA = (a) => 'y.ikon(c, "roket", 540, 800, 420, { stil: "dolu" }); c.globalAlpha = ' + a + '; y.ikon(c, "ampul", 540, 800, 200, { stil: "dolu" }); c.globalAlpha = 1;';
const K6_E9_GOLGE = 'y.ikon(c, "roket", 400, 800, 400, { stil: "dolu" }); y.golge(c, { bulaniklik: 50, dx: -40, dy: 0 }); y.ikon(c, "ampul", 720, 800, 200, { stil: "dolu" }); y.golge(c);';
const K6_ZEMIN = 'c.fillStyle = "#3355ff"; c.beginPath(); c.ellipse(540, 1500, 400, 250, 0, 0, 7); c.fill();';
const K6_G4B_GOLGE = K6_ZEMIN + 'c.save(); y.golge(c, { bulaniklik: 0, dx: 0, dy: 60 }); c.fillStyle = "#ffb71b"; c.fillRect(600, 200, 400, 84); c.restore();' +
  YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefghijkl", 600, 285);';
const K6_KUME_SAHNE = K6_ZEMIN + 'c.fillStyle = "#ffb71b"; c.fillRect(150, 250, 300, 90); y.ikon(c, "roket", 190, 295, 60, { stil: "dolu" });' +
  YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefghijkl", 330, 275);';

test('k6 2D-1: tüm K6_ bayrakları kapalıyken çizim ve ölçüm k5 ile özdeş (atlanan_oge dışında); denetim atlamalar[] verir', async () => {
  const sahneler = [K6_ALFA(0.05), K6_ALFA(0.5), K6_E9_GOLGE, K6_G4B_GOLGE, K6_KUME_SAHNE,
    'y.ikon(c, "kanepe", 300, 300, 200); y.ikon(c, "rozet", 700, 300, 200);',
    BUYUK + YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefg", 230, 1500); y.ikon(c, "roket", 300, 1520, 120);'];
  for (const g of sahneler) {
    for (const [a, b, kipi] of [[K5_OFSSIZ, ofssuz(K6_KAPALI), 'ofssuz'], [K5_KAYNAK, K6_KAPALI, 'ofslu']]) {
      for (const kare of [kareK5, (x, o, k) => kareT2(x, PAL8, RASTER_EK, k)]) {
        const m5 = await kare(g, { denetim: 1 }, a), m6 = await kare(g, { denetim: 1 }, b);
        assert.equal(JSON.stringify(m6.bmp.ops), JSON.stringify(m5.bmp.ops), kipi + ': ' + g.slice(0, 80));
        const o6 = { ...m6.olcum }; delete o6.atlanan_oge;
        assert.equal(JSON.stringify(o6), JSON.stringify(m5.olcum), kipi + ' ölçüm: ' + g.slice(0, 80));
        assert.ok(Array.isArray(m6.denetim.atlamalar) && m6.denetim.atlamalar.length >= (m6.olcum.atlanan ? 1 : 0));
        assert.ok(m6.olcum.atlanan_oge <= m6.olcum.atlanan, 'mantıksal öğe ≤ atlanan işlem');
        for (const x of m6.denetim.atlamalar) assert.deepEqual(Object.keys(x), ['yer', 'id', 'tur', 'ad', 'b', 'kume']);
        assert.ok(Object.keys(m6.olcum).length <= 32, 'ölçüm anahtar tavanı');
      }
    }
  }
});

test('k6 2D-2a (K6_ALFA_MUAF): kendi α ≤ 0.1 olan atlanacak öğe muaf, sayılmaz; α 0.5 yine atlanır; bayrak kapalı → k5 gibi atlanır', async () => {
  const k5 = await kareK5(K6_ALFA(0.05), { denetim: 1 }, K5_OFSSIZ);
  assert.equal(k5.olcum.atlanan, 1, 'k5 soluk ampulü atlar');
  const m = await kareK5(K6_ALFA(0.05), { denetim: 1 }, K6_OFSSIZ);
  assert.equal(m.olcum.atlanan, 0); assert.equal(m.olcum.atlanan_oge, 0); assert.ok(!ikonAtla(m, 'ampul'));
  assert.ok(opSay(m.bmp.ops, 'fill') > opSay(k5.bmp.ops, 'fill'), 'soluk ampul çizilir');
  const y = await kareK5(K6_ALFA(0.5), { denetim: 1 }, K6_OFSSIZ);
  assert.equal(y.olcum.atlanan, 1); assert.equal(y.olcum.atlanan_oge, 1); assert.deepEqual(atOzet(y), ['icAt:ikon:ampul']);
  const kapali = await kareK5(K6_ALFA(0.05), { denetim: 1 }, k6Kapat(K6_OFSSIZ, 'K6_ALFA_MUAF'));
  assert.equal(kapali.olcum.atlanan, 1, 'bayrak kapalı → atlanır');
});

test('k6 2D-2b (K6_GOLGE_PAY): E9 ve G4b kutularından y.golge payı düşülür; bayrak kapalı → k5 gibi atlanır', async () => {
  const e5 = await kareK5(K6_E9_GOLGE, { denetim: 1 }, K5_OFSSIZ);
  assert.equal(e5.olcum.atlanan, 1, 'k5: gölge payı E9 kutusunu şişirir, ampul atlanır');
  const e6 = await kareK5(K6_E9_GOLGE, { denetim: 1 }, K6_OFSSIZ);
  assert.equal(e6.olcum.atlanan, 0); assert.ok(!ikonAtla(e6, 'ampul'));
  const e6k = await kareK5(K6_E9_GOLGE, { denetim: 1 }, k6Kapat(K6_OFSSIZ, 'K6_GOLGE_PAY'));
  assert.equal(e6k.olcum.atlanan, 1, 'E9 bayrak kapalı → atlanır');
  const g5 = await kareT2(K6_G4B_GOLGE, PAL8, RASTER_EK, K5_KAYNAK);
  assert.equal(g5.olcum.atlanan, 1, 'k5: gölgeli şerit (gölge metne iniyor) G4b ile atlanır');
  const g6 = await kareT2(K6_G4B_GOLGE, PAL8, RASTER_EK, K6_KAYNAK);
  assert.equal(g6.olcum.atlanan, 0, 'k6: gövde metne yalnız sınırda değiyor → çizilir');
  assert.ok(opSay(g6.bmp.ops, 'fillRect') > opSay(g5.bmp.ops, 'fillRect'));
  const g6k = await kareT2(K6_G4B_GOLGE, PAL8, RASTER_EK, k6Kapat(K6_KAYNAK, 'K6_GOLGE_PAY'));
  assert.equal(g6k.olcum.atlanan, 1); assert.deepEqual(atOzet(g6k), ['G4b:fillRect:r2']);
});

test('k6 2D-2b: taşınan (kutuP) ikonun gölgesiz kutusu op.b ile kayar; dıştaki E9 grupları ve kırpma k5 ile aynı (ekran-4)', async () => {
  const g = 'var W = 1080, H = 1920; y.ikon(c, "huni", W * 0.5, H * 0.36, W * 0.72, { stil: "ton", renk: "ikincil" }); var r = ["vurgu", "ikincil", "fg"], a = ["eposta", "mesaj", "telefon"];' +
    'for (var i = 0; i < 3; i++) { y.kutu(c, W * (0.22 + 0.08 * i), H * (0.22 + 0.06 * i), W * 0.36, H * 0.1, { r: 18, dolgu: r[i] }); y.ikon(c, a[i], W * (0.52 + 0.08 * i), H * (0.22 + 0.06 * i), W * 0.14, { stil: "dolu", renk: "vurgu" }); }' +
    'y.ikon(c, "hedef", W * 0.62, H * 0.42, W * 0.2, { stil: "rozet", renk: "vurgu" }); y.ikon(c, "grafik_artis", W * 0.70, H * 0.46, W * 0.2, { stil: "rozet", renk: "ikincil" });' +
    'y.kutu(c, W * 0.06, H * 0.62, W * 0.14, H * 0.2, { dolgu: "vurgu" }); y.kutu(c, W * 0.06, H * 0.74, W * 0.8, H * 0.08, { dolgu: "vurgu" });' +
    'y.metin(c, "Fırsatları yapay zekâ sıralasın", { x: W * 0.5, y: H * 0.70, boyut: H / 20, agirlik: "bold", renk: "fg", hiza: "center", maxGenislik: W * 0.85, satir: 2 });' +
    'y.metin(c, "En sıcak müşteri önce", { x: W * 0.5, y: H * 0.78, boyut: H / 30, renk: "fg", hiza: "center", maxGenislik: W * 0.85, satir: 1 });';
  const ozet = (m) => JSON.stringify([...m.denetim.gruplar].map((x) => [x.id, x.tur, x.ad, x.atla ? 1 : 0, x.kirp, x.b]));
  const m5 = await kareK5(g, { denetim: 1 }, K5_KAYNAK), m6 = await kareK5(g, { denetim: 1 }, K6_KAYNAK);
  assert.ok(m6.olcum.kaydirilan + m6.olcum.olceklenen > 0, 'taşıma yolu çalışmalı');
  assert.equal(ozet(m6), ozet(m5), 'gölgesiz sahnede gölge payı düşmek E9 kutularını/kırpmayı değiştirmez');
});

test('k6 2D-2b: kapsayan şeklin kutusu gölgeli kalır; gövdeden taşıp gölgesinde duran ikon k5 gibi içerik sayılır, atlanmaz; denetim bg/alfaEsik verir', async () => {
  const g = 'y.golge(c, { bulaniklik: 0, dx: 0, dy: 140 }); y.sekil(c, "squircle", 500, 800, 600, 400, { renk: "ikincil" }); y.golge(c);' +
    'y.ikon(c, "roket", 500, 1010, 120, { stil: "dolu" });';
  const m5 = await kareK5(g, { denetim: 1 }, K5_KAYNAK), m6 = await kareK5(g, { denetim: 1 }, K6_KAYNAK);
  assert.equal(m5.olcum.atlanan, 0); assert.equal(m6.olcum.atlanan, 0, 'gölge payı içerik muafiyetini daraltmamalı');
  assert.ok(!ikonAtla(m6, 'roket'));
  const sekil = [...m6.denetim.gruplar].find((x) => x.tur !== 'ikon' && x.bg);
  assert.ok(sekil && sekil.bg[3] < sekil.b[3], 'gölgesiz kutu gölgeli kutudan kısa');
  assert.equal(m6.denetim.alfaEsik, 0.1);
  assert.equal(m5.denetim.alfaEsik, undefined);
  const kapali = await kareK5(g, { denetim: 1 }, k6Kapat(K6_KAYNAK, ...K6_BAYRAK));
  assert.equal(kapali.denetim.alfaEsik, undefined);
  assert.ok(![...kapali.denetim.gruplar].some((x) => x.bg), 'bayraklar kapalı → bg yok');
});

test('k6 2D-2e (K6_KUME):G4b gövdesi atlanan kart kümesinin ikonu da atlanır, tek öğe sayılır (yüzen ikon yok); bayrak kapalı → ikon kalır', async () => {
  const k5 = await kareT2(K6_KUME_SAHNE, PAL8, RASTER_EK, K5_KAYNAK);
  assert.equal(k5.olcum.atlanan, 1); assert.ok(!ikonAtla(k5, 'roket'), 'k5: gövde gider, ikon yüzer');
  const m = await kareT2(K6_KUME_SAHNE, PAL8, RASTER_EK, K6_KAYNAK);
  assert.equal(m.olcum.atlanan, 2, 'gövde + ikon'); assert.equal(m.olcum.atlanan_oge, 1, 'küme tek öğe');
  assert.ok(ikonAtla(m, 'roket'));
  assert.deepEqual(atOzet(m).sort(), ['G4b:fillRect:r2', 'kume:ikon:roket']);
  const ks = [...m.denetim.atlamalar].map((a) => a.kume);
  assert.ok(ks[0] > 0 && ks[0] === ks[1], 'aynı küme kimliği');
  const kapali = await kareT2(K6_KUME_SAHNE, PAL8, RASTER_EK, k6Kapat(K6_KAYNAK, 'K6_KUME'));
  assert.equal(kapali.olcum.atlanan, 1); assert.ok(!ikonAtla(kapali, 'roket'));
});

test('k6 2D-1: aynı save/restore bloğunda atlanan işlemler tek mantıksal öğe sayılır (atlanan değişmez)', async () => {
  const g = K6_ZEMIN + 'c.save(); c.fillStyle = "#ffb71b"; c.fillRect(600, 260, 100, 60); c.fillRect(720, 260, 100, 60); c.restore();' +
    YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefghijkl", 600, 285);';
  const m5 = await kareT2(g, PAL8, RASTER_EK, K5_KAYNAK), m6 = await kareT2(g, PAL8, RASTER_EK, K6_KAYNAK);
  assert.equal(m5.olcum.atlanan, 2); assert.equal(m6.olcum.atlanan, 2);
  assert.equal(m6.olcum.atlanan_oge, 1);
  const ayri = await kareT2(g.replace('c.fillRect(720', 'c.restore(); c.save(); c.fillRect(720'), PAL8, RASTER_EK, K6_KAYNAK);
  assert.equal(ayri.olcum.atlanan, 2); assert.equal(ayri.olcum.atlanan_oge, 2, 'ayrı bloklar iki öğe');
});

/* F12-7f inceleme 1: sahne kodu y.ikon'u kare başına binlerce kez çağırırsa döküm ve atlanan_oge doğrusal kalır (önce O(n²): N=50000'de 3,3 sn) */
test('k6 inceleme 1: N=30000 y.ikon (tavan) — süre k5 düzeyinde, ölçüm k5 ile özdeş, atlanan_oge = atlanan, döküm sınırlı', async () => {
  const N = 30000;
  const g = 'for (var i = 0; i < ' + N + '; i++) y.ikon(c, "roket", 90 + (i % 6) * 170, 200, 60);';
  const sure = async (kay) => { const t0 = performance.now(); const m = await kareK5(g, { denetim: 1 }, kay); return { m, ms: performance.now() - t0 }; };
  const a5 = await sure(K5_KAYNAK), a6 = await sure(K6_KAYNAK);
  const o6 = { ...a6.m.olcum }; delete o6.atlanan_oge;
  assert.equal(JSON.stringify(o6), JSON.stringify(a5.m.olcum), 'ölçüm k5 ile özdeş');
  assert.equal(JSON.stringify(a6.m.bmp.ops), JSON.stringify(a5.m.bmp.ops), 'çizim k5 ile özdeş');
  assert.equal(a6.m.olcum.atlanan, N - 6); assert.equal(a6.m.olcum.atlanan_oge, N - 6, 'her tavan kaydı ayrı öğe');
  assert.ok(a6.m.denetim.atlamalar.length <= 8, 'tavan dökümü ilk 8 kayıt');
  assert.equal(a6.m.denetim.atlamaTavan, N - 6);
  /* vm'de k5 ≈ 0,7 sn, k6 ≈ 0,9 sn (eski O(n²) birleşimle 30000 kayıtta saniyeler) */
  assert.ok(a6.ms < a5.ms * 2 + 300, 'k6 ' + a6.ms.toFixed(0) + ' ms, k5 ' + a5.ms.toFixed(0) + ' ms');
});

test('k6 inceleme 1: ATLAMA_SINIR (256) üstü atlama dökülmez, atTasan ile ayrı öğe sayılır; atlanan_oge = atlanan', async () => {
  const g = K6_ZEMIN + YAZI + 'for (var i = 0; i < 300; i++) { c.save(); c.fillStyle = "#ffb71b"; c.fillRect(40 + (i % 30) * 30, 100 + Math.floor(i / 30) * 60, 24, 40); c.restore(); }' +
    'c.fillStyle = "#ffffff"; for (var r = 0; r < 10; r++) c.fillText("abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrst", 40, 100 + r * 60);';
  const m = await kareT2(g, PAL8, RASTER_EK, K6_KAYNAK);
  assert.ok(m.olcum.atlanan > 256, 'atlanan ' + m.olcum.atlanan);
  assert.equal(m.denetim.atlamalar.length, 256);
  assert.equal(m.denetim.atlamaTasan, m.olcum.atlanan - 256);
  assert.equal(m.olcum.atlanan_oge, m.olcum.atlanan, 'ayrı bloklar, iç içe kutu yok: her biri bir öğe');
});

/* F12-7f inceleme 4: plan 2D-1 tanımı: atlanmış HERHANGİ bir kaydın kutusunun tamamen içindeki kayıt aynı öğedir (yalnız G4b değil) */
test('k6 inceleme 4: E9 ile atlanan ikon, yine atlanan iri ikonun kutusu içindeyse tek öğe; ayrık kutular iki öğe', async () => {
  const govde = (son) => 'y.ikon(c, "roket", 540, 800, 420, { stil: "dolu" }); y.ikon(c, "ampul", 540, 800, 300, { stil: "dolu" }); ' + son;
  /* ampul [366,626,714,974] ⊃ onay [394,654,686,946]: ikisi de icAt (G4b yok); eski birleşim yalnız G4b kapsayanla 2 sayardı */
  const ic = await kareK5(govde('y.ikon(c, "onay", 540, 800, 250, { stil: "dolu" });'), { denetim: 1 }, K6_OFSSIZ);
  assert.deepEqual(atOzet(ic), ['icAt:ikon:ampul', 'icAt:ikon:onay']);
  assert.equal(ic.olcum.atlanan_oge, 1, 'iç içe kutular tek öğe');
  /* hedef [397,637,723,963] ampulün kutusundan taşar → ayrı öğe */
  const ayri = await kareK5(govde('y.ikon(c, "hedef", 560, 800, 280, { stil: "dolu" });'), { denetim: 1 }, K6_OFSSIZ);
  assert.deepEqual(atOzet(ayri), ['icAt:ikon:ampul', 'icAt:ikon:hedef']);
  assert.equal(ayri.olcum.atlanan_oge, 2, 'ayrık kutular iki öğe');
});

/* F12-7f inceleme 3: iri panel (tuvalin > KUME_ALAN_ORAN 0,12'si) G4b ile atlanırsa içindeki ikonlar küme olarak atlanmaz */
test('k6 inceleme 3: iri panel gövdesi küme kurmaz (ikon kalır); KUME_ALAN_ORAN yükseltilince eski davranış (ikon atlanır)', async () => {
  const g = K6_ZEMIN + 'c.fillStyle = "#ffb71b"; c.fillRect(150, 250, 600, 500); y.ikon(c, "roket", 300, 600, 60, { stil: "dolu" });' +
    YAZI + 'c.fillStyle = "#ffffff"; c.fillText("abcdefghijkl", 650, 275);';   /* metin panel kenarından taşar: kap değil, G4b atlar */
  const m = await kareT2(g, PAL8, RASTER_EK, K6_KAYNAK);
  assert.deepEqual(atOzet(m), ['G4b:fillRect:r2'], 'yalnız panel atlanır');
  assert.ok(!ikonAtla(m, 'roket'));
  const eski = await kareT2(g, PAL8, RASTER_EK, yerine(K6_KAYNAK, 'KUME_ALAN_ORAN = 0.12', 'KUME_ALAN_ORAN = 1'));
  assert.ok(ikonAtla(eski, 'roket'), 'sınır kalkınca küme ikonu da götürür');
  assert.equal(eski.olcum.atlanan_oge, 1);
});

test('k6 karar 20: köşe rozeti (küçük ikon ≤ 1/3, köşede, ≤ %15 örtüşme) ATLA_ORAN altında kalır, çizilir', async () => {
  const g = 'y.ikon(c, "roket", 540, 800, 420, { stil: "dolu" }); y.ikon(c, "onay", 805, 535, 130, { stil: "dolu" });';
  for (const kay of [K5_OFSSIZ, K6_OFSSIZ, K5_KAYNAK, K6_KAYNAK]) {
    const m = await kareK5(g, { denetim: 1 }, kay);
    assert.equal(m.olcum.atlanan, 0); assert.ok(!ikonAtla(m, 'onay'));
  }
  const ic = await kareK5('y.ikon(c, "roket", 540, 800, 420, { stil: "dolu" }); y.ikon(c, "onay", 790, 550, 130, { stil: "dolu" });', { denetim: 1 }, K6_OFSSIZ);
  assert.equal(ic.olcum.atlanan, 1, '%15 üstü örtüşen rozet yine atlanır (karar 20 sınırı)');
});

test('k6 K6_TAKMA: canlıda görülen kanepe → koltuk, rozet → sertifika çizilir; k5 ve bayrak kapalı → bilinmeyen', async () => {
  const g = 'y.ikon(c, "kanepe", 300, 300, 200); y.ikon(c, "rozet", 700, 300, 200);';
  const m5 = await kareK5(g, { denetim: 1 }, K5_KAYNAK), m6 = await kareK5(g, { denetim: 1 }, K6_KAYNAK);
  assert.equal(m5.olcum.ikonYok, 2); assert.deepEqual([...m5.olcum.ikonAd], ['kanepe', 'rozet']);
  assert.equal(m6.olcum.ikonYok, 0); assert.ok(opSay(m6.bmp.ops, 'fill') + opSay(m6.bmp.ops, 'stroke') > 0);
  const es = await kareK5('y.ikon(c, "koltuk", 300, 300, 200); y.ikon(c, "sertifika", 700, 300, 200);', { denetim: 1 }, K6_KAYNAK);
  assert.equal(JSON.stringify(m6.bmp.ops), JSON.stringify(es.bmp.ops), 'takma ad = hedef ikon');
  const kapali = await kareK5(g, { denetim: 1 }, k6Kapat(K6_KAYNAK, 'K6_TAKMA'));
  assert.equal(kapali.olcum.ikonYok, 2);
});

// ================= F19-11 (beta biçimler): burç ızgarası, ilk ne gördün, mum =================
const BURC_VERI = { baslik: 'Burcuna göre satış tarzın', pro: {
  burclar: ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'],
  satirlar: ['Hemen kapatır', 'Sabırla bekler', 'İki teklif yollar', 'Güven kurar', 'Sahneyi alır', 'Excel ister',
    'Orta yolu bulur', 'Sırrı çözer', 'Yeni pazar arar', 'Hedefi tutturur', 'Kuralı bozar', 'Sezgiyle satar'] } };
const BETA_HEPSI = 'var P = y.pro, g = y.guvenli, v = y.veri.pro;' +
  'var iz = P.burcIzgara(c, { etiketler: v.burclar, satirlar: v.satirlar, ilerleme: t / 3, secili: 4 });' +
  'var ig = P.ilkGor(c, ["kus", "yuz", "agac"], t, { alan: { x: g.x + g.w * 0.1, y: g.y, w: g.w * 0.8, h: g.w * 0.8 }, kamuflaj: 0.6, vurgu: 1, zemin: true });' +
  'var bc = P.burc(c, "akrep", g.x + 120, g.y + 120, 200, { zemin: true, t: t, ilerleme: 0.7 });' +
  'var m = [P.mum(c, g.x + g.w * 0.25, g.y + g.h * 0.8, 300, { t: t, renk: "vurgu" }), P.mum(c, g.x + g.w * 0.5, g.y + g.h * 0.8, 300, { t: t, secili: true }),' +
  ' P.mum(c, g.x + g.w * 0.75, g.y + g.h * 0.8, 300, { t: t, secili: false, yanik: false })];';

test('kp1 F19-11: burç işaretleri yalnız yol (simge yazı tipi/emoji yok); 12 işaret birbirinden farklı; ad ve tamsayı (mod 12)', async () => {
  const govde = 'var P = y.pro; for (var i = 0; i < 12; i++) P.burc(c, P.burclar[i], 100 + i * 80, 300, 70);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  assert.equal(yazilarP(ops).length, 0, 'işaret metin değil yoldur');
  assert.equal(ops.filter((o) => o[0] === 'drawImage' || o[0] === 'createPattern').length, 0);
  // her işaret: save … restore arası yol komutları; translate x'e göre ayrılır, birim uzaydaki komutlar karşılaştırılır
  const parca = [];
  let cur = null;
  for (const o of ops) {
    if (o[0] === 'translate') { cur = []; parca.push(cur); continue; }
    if (cur && ['moveTo', 'lineTo', 'bezierCurveTo'].includes(o[0])) cur.push(o[0] + ':' + o.slice(1).map((v) => Math.round(v * 10)).join(','));
  }
  assert.equal(parca.length, 12);
  assert.equal(new Set(parca.map((p) => p.join(' '))).size, 12, '12 ayrı işaret');
  for (const p of parca) assert.ok(p.length >= 3, 'el çizimi yol');
  const g2 = 'var P = y.pro, a = P.burc(c, 2, 100, 100, 50), b = P.burc(c, 14, 100, 100, 50), d = P.burc(c, -10, 100, 100, 50);' +
    'c.fillText(a.ad + "/" + b.ad + "/" + d.ad + "/" + typeof P.burc(c, "gunes", 1, 1, 10), 0, 0);';
  assert.deepEqual(yazilarP((await kareP(g2, { onsoz: '', denetim: 0 })).ops), ['ikizler/ikizler/ikizler/undefined']);
});

test('kp1 F19-11: beta öğeleri hata atmadan çizer; dış görsel yok; save/restore dengeli; dondurulmuş kutular; ızgara 12 hücre 3 × 4', async () => {
  const govde = BETA_HEPSI + 'c.fillText([iz.length, Object.isFrozen(iz) && Object.isFrozen(iz[0]), iz[0].ad, iz[11].ad, iz[1].x > iz[0].x, iz[3].y > iz[0].y, iz[3].x === iz[0].x,' +
    ' ig.parcalar.length, Object.isFrozen(ig.parcalar[1]), ig.parcalar[1].ad, bc.ad, m.every(function (k) { return k && Object.isFrozen(k); })].join("|"), 0, 0);';
  for (const onsoz of ['', GERCEK_CTX]) {
    const { ops } = await kareP(govde, { onsoz, veri: BURC_VERI, t: 3.5, denetim: onsoz ? 1 : 0 });
    assert.ok(yazilarP(ops).includes('12|true|koc|balik|true|true|true|3|true|yuz|akrep|true'), JSON.stringify(yazilarP(ops)));
    assert.equal(ops.filter((o) => o[0] === 'drawImage' || o[0] === 'createPattern').length, 0, 'dış görsel/desen yok');
    if (!onsoz) assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'save/restore dengesi');
    assert.ok(ops.length > 300);
  }
});

test('kp1 F19-11: belirlenimci (aynı tohum aynı işlemler); tohum el titremesini ve ilkGor yerleşimini değiştirir', async () => {
  const a = await kareP(BETA_HEPSI, { veri: BURC_VERI, t: 2.2 }), b = await kareP(BETA_HEPSI, { veri: BURC_VERI, t: 2.2 });
  assert.deepEqual(a.ops, b.ops);
  for (const k of ['y.pro.burc(c, "aslan", 540, 900, 400);', 'y.pro.ilkGor(c, ["kedi", "ay"], 0);', 'y.pro.mum(c, 540, 900, 500, { t: 1 });']) {
    const x = await kareP(k, { tohum: 1 }), z = await kareP(k, { tohum: 2 });
    assert.notDeepEqual(x.ops, z.ops, k);
  }
});

test('kp1 F19-11: ızgara açılış sırası — ilerleme 0 boş, ara değerde ilk hücreler önce, 1 tamamı; secili dışı soluk', async () => {
  const yap = (p) => 'y.pro.burcIzgara(c, { etiketler: y.veri.pro.burclar, satirlar: y.veri.pro.satirlar, ilerleme: ' + p + ' });';
  const o0 = await kareP(yap(0), { veri: BURC_VERI, onsoz: '', denetim: 0 });
  assert.equal(opSay(o0.ops, 'fill') + yazilarP(o0.ops).length, 0, 'ilerleme 0: çizim yok');
  const o5 = await kareP(yap(0.35), { veri: BURC_VERI, onsoz: '', denetim: 0 }), o1 = await kareP(yap(1), { veri: BURC_VERI, onsoz: '', denetim: 0 });
  assert.ok(opSay(o5.ops, 'fill') > 0 && opSay(o5.ops, 'fill') < opSay(o1.ops, 'fill'));
  assert.equal(opSay(o1.ops, 'fill'), 12);
  const y1 = yazilarP(o1.ops);
  for (const s of [...BURC_VERI.pro.burclar, ...BURC_VERI.pro.satirlar]) assert.ok(y1.some((x) => x === s || s.startsWith(x.replace('…', '').trim())), 'yazı yok: ' + s);
  const sec = await kareP('y.pro.burcIzgara(c, { secili: 3 });', { onsoz: GERCEK_CTX });
  const al = sec.ops.filter((o) => o[0] === '=globalAlpha').map((o) => o[1]);
  assert.ok(al.some((v) => v < 0.5), 'secili dışı soluk');
});

test('kp1 F19-11: yanlış argüman undefined döner (hata atmaz)', async () => {
  const govde = 'var P = y.pro, h = function () { throw 1; }, kotu = { get renk() { return h(); } };' +
    'var r = [P.burc(c, "yok", 1, 1, 10), P.burc(c, {}, 1, 1, 10), P.burc(c, 1, 1, 1, 0), P.burc(c, 1, "1", 1, 10), P.burc(c, 1, 1, 1, 10, kotu), P.burc(null, 1, 1, 1, 10),' +
    'P.burcIzgara(null), P.burcIzgara(c, kotu), P.burcIzgara(c, { alan: { x: 0, y: 0, w: 1, h: 1 }, bosluk: 5 }),' +
    'P.ilkGor(c, [], 0), P.ilkGor(c, ["kus", "kus", "kus", "kus", "kus"], 0), P.ilkGor(c, ["ejderha"], 0), P.ilkGor(c, "kus", 0), P.ilkGor(c, ["kus"], 0, { get vurgu() { return h(); } }),' +
    'P.mum(c, 1, 1, -3), P.mum(c, NaN, 1, 10), P.mum({}, 1, 1, 10), P.mum(c, 1, 1, 10, { get t() { return h(); } })];' +
    'c.fillText(r.map(function (v) { return typeof v; }).join(","), 0, 0);' +
    'c.fillText([P.ilkGor(c, [0, 9, 12], 0).parcalar.length, P.ilkGor(c, [12], 0).parcalar[0].ad, typeof P.burcIzgara(c)].join("/"), 0, 0);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  const s = yazilarP(ops);
  assert.deepEqual(s[0].split(','), Array(18).fill('undefined'));
  assert.equal(s[1], '3/kalp/object');
  assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'hata yolunda da restore');
});

test('kp1 F19-11: denetim grupları (burcIzgara, ilkGor, burc, mum); dilsiz — yalnız sahnenin verdiği dizgiler', async () => {
  const { kayit } = await kareP(BETA_HEPSI, { veri: BURC_VERI, t: 3.5 });
  assert.deepEqual(kayit.grup.map((x) => [x.tur, x.sira]), [['burcIzgara', 0], ['ilkGor', 0], ['burc', 0], ['mum', 0], ['mum', 1], ['mum', 2]]);
  const { ops } = await kareP(BETA_HEPSI, { veri: BURC_VERI, t: 3.5, onsoz: '', denetim: 0 });
  const verilen = [...BURC_VERI.pro.burclar, ...BURC_VERI.pro.satirlar];
  for (const s of yazilarP(ops)) assert.ok(verilen.some((v) => v === s || v.startsWith(s.replace('…', '').trim())), 'kütüphane kendi metnini çizdi: ' + s);
});

test('kp1 F19-11: ilkGor vurgu: seçilen motif vurgu renginde ve kalın, diğerleri soluk; ilerleme 0 boş', async () => {
  const bos = await kareP('y.pro.ilkGor(c, ["kus", "balik"], 0, { ilerleme: 0 });', { onsoz: '', denetim: 0 });
  assert.equal(opSay(bos.ops, 'stroke'), 0);
  const { ops } = await kareP('y.pro.ilkGor(c, ["kus", "balik"], 0, { vurgu: 0, kamuflaj: 0 });', { onsoz: GERCEK_CTX });
  const ss = ops.filter((o) => o[0] === '=strokeStyle').map((o) => String(o[1]).toLowerCase());
  assert.ok(ss.includes(PAL8.vurgu.toLowerCase()), JSON.stringify(ss));
});

// ================= kp1 vpux43 (?v=3): anlatı primitifleri — saat, zamanCizgisi, ortam =================
const ANLATI_VERI = { pro: { saatler: ['06:30', '09:30', '12:30', '15:45', '18:30'], ust: '09:30', etiket: 'Açılış öncesi' } };
const ANLATI_HEPSI = 'var P = y.pro, g = y.guvenli, v = y.veri.pro;' +
  'var o = P.ortam(c, "masa", { t: t, isik: 0.8, ekran: "mum" });' +
  'var z = P.zamanCizgisi(c, v.saatler, 1, { t: t });' +
  'var zd = P.zamanCizgisi(c, v.saatler, 2.5, { yon: "dikey", alan: { x: g.x, y: g.y + g.h * 0.3, w: g.w * 0.3, h: g.h * 0.4 } });' +
  'var s = [P.saat(c, v.ust, g.x + g.w * 0.25, g.y + g.h * 0.2, 260, { t: t, onceki: "06:30", akis: 0.5 }),' +
  ' P.saat(c, v.ust, g.x + g.w * 0.7, g.y + g.h * 0.2, 120, { tur: "dijital" }),' +
  ' P.saat(c, v.ust, y.w / 2, g.y + g.h * 0.12, 90, { tur: "hap", etiket: v.etiket }),' +
  ' P.saat(c, 1110, y.w / 2, g.y + g.h * 0.6, 100, { tur: "dijital" })];';

test('kp1 vpux43: anlatı öğeleri hata atmadan çizer; dış görsel yok; save/restore dengeli; dondurulmuş kutular; altı ortamın hepsi', async () => {
  const govde = ANLATI_HEPSI + 'c.fillText([Object.isFrozen(o), Object.isFrozen(o.ekranlar), o.ekranlar.length, o.zemin > y.h / 2, !!o.bos && o.bos.h > 0, !!o.yer && o.yer.boy > 0,' +
    ' z.duraklar.length, Object.isFrozen(z.duraklar[0]), z.duraklar[1].x > z.duraklar[0].x, zd.duraklar[1].y > zd.duraklar[0].y, zd.duraklar[1].x === zd.duraklar[0].x,' +
    ' s.every(function (k) { return k && Object.isFrozen(k); }), s[0].dk, s[2].dk, s[3].dk].join("|"), 0, 0);';
  for (const onsoz of ['', GERCEK_CTX]) {
    const { ops } = await kareP(govde, { onsoz, veri: ANLATI_VERI, t: 2.4, denetim: onsoz ? 1 : 0 });
    assert.ok(yazilarP(ops).includes('true|true|2|true|true|true|5|true|true|true|true|true|570|570|1110'), JSON.stringify(yazilarP(ops)));
    assert.equal(ops.filter((o) => o[0] === 'drawImage' || o[0] === 'createPattern' || o[0] === 'createLinearGradient' || o[0] === 'createRadialGradient').length, 0, 'dış görsel/desen/gradyan yok');
    if (!onsoz) assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'save/restore dengesi');
    assert.ok(ops.length > 300);
  }
  for (const tur of ['masa', 'ofis', 'ev', 'kafe', 'sahne', 'sehir']) for (const isik of [1, 0.2]) {
    const g = 'var o = y.pro.ortam(c, "' + tur + '", { t: 1.3, isik: ' + isik + ' }); c.fillText([typeof o, o && o.w === y.w && o.h === y.h, o && o.zemin > y.h * 0.6 && o.zemin <= y.h, o && o.bos && o.bos.w > 0, o && o.yer && o.yer.x > 0].join("|"), 0, 0);';
    const r = await kareP(g, { onsoz: '', denetim: 0 });
    assert.deepEqual(yazilarP(r.ops), ['object|true|true|true|true'], tur + ' ' + isik);
    const ilk = r.ops.find((o) => o[0] === 'fillRect');
    assert.deepEqual(ilk.slice(1, 5), [0, 0, 1080, 1920], tur + ': ilk çizim tam kare zemin');
    assert.equal(opSay(r.ops, 'save'), opSay(r.ops, 'restore'), tur + ' save/restore');
    assert.ok(r.ops.length < 4000, tur + ' hafif: ' + r.ops.length + ' işlem');
  }
});

test('kp1 vpux43: belirlenimci (aynı tohum aynı işlemler); tohum şehir siluetini, t buharı ve ekranı oynatır; isik yalnız gökyüzünü değiştirir', async () => {
  const a = await kareP(ANLATI_HEPSI, { veri: ANLATI_VERI, t: 1.7 }), b = await kareP(ANLATI_HEPSI, { veri: ANLATI_VERI, t: 1.7 });
  assert.deepEqual(a.ops, b.ops);
  const sehir = 'y.pro.ortam(c, "sehir", { t: 1 });';
  assert.notDeepEqual((await kareP(sehir, { tohum: 1 })).ops, (await kareP(sehir, { tohum: 2 })).ops);
  const masa = (t) => 'y.pro.ortam(c, "masa", { t: ' + t + ' });';
  assert.notDeepEqual((await kareP(masa(0.2))).ops, (await kareP(masa(1.9))).ops, 't hareket verir');
  const gece = await kareP('y.pro.ortam(c, "ofis", { isik: 0 });', { onsoz: '', denetim: 0 }), gun = await kareP('y.pro.ortam(c, "ofis", { isik: 1 });', { onsoz: '', denetim: 0 });
  const renk = (ops) => ops.filter((o) => o[0] === '=fillStyle').map((o) => String(o[1]).toLowerCase());
  assert.notDeepEqual(renk(gece.ops), renk(gun.ops), 'gece ve gündüz farklı');
  assert.equal(renk(gece.ops)[0], PAL8.bg, 'zemin paletin bg rengi (gece de)');
  assert.equal(renk(gun.ops)[0], PAL8.bg);
});

test('kp1 vpux43: saat ibreleri — 06:30 ile 18:30 aynı kadran (12 saat), 09:30 farklı; onceki + akis 0 önceki saati gösterir; dijital sayıyı SS:DD yazar', async () => {
  const kadran = async (d, ek = '') => (await kareP('y.pro.saat(c, ' + JSON.stringify(d) + ', 540, 900, 400' + (ek ? ', ' + ek : '') + ');', { onsoz: '', denetim: 0 })).ops;
  assert.deepEqual(await kadran('06:30'), await kadran('18:30'));
  assert.deepEqual(await kadran('06:30'), await kadran(390), 'dizgi = gün dakikası');
  assert.deepEqual(await kadran('6.30'), await kadran('06:30'), 'noktalı saat');
  assert.notDeepEqual(await kadran('09:30'), await kadran('06:30'));
  assert.deepEqual(await kadran('09:30', '{ onceki: "06:30", akis: 0 }'), await kadran('06:30', '{ onceki: "06:30", akis: 0 }'), 'akis 0 = önceki saat');
  assert.deepEqual(await kadran('09:30', '{ onceki: "06:30", akis: 1 }'), await kadran('09:30'), 'akis 1 = bu saat');
  const d = await kareP('y.pro.saat(c, 545, 540, 900, 120, { tur: "dijital" }); y.pro.saat(c, 1439.9, 540, 1200, 120, { tur: "dijital" }); y.pro.saat(c, -60, 540, 1500, 120, { tur: "dijital" });', { onsoz: '', denetim: 0 });
  assert.deepEqual(yazilarP(d.ops), ['09:05', '23:59', '23:00']);
});

test('kp1 vpux43: zaman çizgisi — etkin öncesi dolu, etkin halkalı, sonrası soluk; ilerleme 0 boş; kesirli etkin; etiketsiz seçenek', async () => {
  const cz = (e, ek = '') => 'y.pro.zamanCizgisi(c, y.veri.pro.saatler, ' + e + (ek ? ', ' + ek : '') + ');';
  const vurguDolgu = (ops) => { let n = 0, fs = ''; for (const o of ops) { if (o[0] === '=fillStyle') fs = String(o[1]).toLowerCase(); if (o[0] === 'fill' && fs === PAL8.vurgu) n++; } return n; };
  const e0 = await kareP(cz(0), { veri: ANLATI_VERI, onsoz: '', denetim: 0 }), e3 = await kareP(cz(3), { veri: ANLATI_VERI, onsoz: '', denetim: 0 });
  assert.equal(vurguDolgu(e0.ops), 1, 'yalnız etkin durak vurgu');
  assert.equal(vurguDolgu(e3.ops), 4, '3 geçmiş + etkin');
  assert.deepEqual(yazilarP(e3.ops), ANLATI_VERI.pro.saatler);
  const bos = await kareP(cz(1, '{ ilerleme: 0 }'), { veri: ANLATI_VERI, onsoz: '', denetim: 0 });
  assert.equal(opSay(bos.ops, 'fill') + opSay(bos.ops, 'stroke') + yazilarP(bos.ops).length, 0);
  const kes = await kareP(cz(1.5), { veri: ANLATI_VERI, onsoz: '', denetim: 0 });
  assert.equal(vurguDolgu(kes.ops), 2, '1,5 → son ulaşılan durak (1) etkin, ray ikinciye doğru yarıda');
  const etsiz = await kareP(cz(2, '{ etiketler: false }'), { veri: ANLATI_VERI, onsoz: '', denetim: 0 });
  assert.equal(yazilarP(etsiz.ops).length, 0);
  const sayili = await kareP('y.pro.zamanCizgisi(c, [390, 570, "Akşam", {}], 1);', { onsoz: '', denetim: 0 });
  assert.deepEqual(yazilarP(sayili.ops), ['06:30', '09:30', 'Akşam'], 'sayı saat olur, dizgi aynen, nesne yazısız');
});

test('kp1 vpux43: yanlış argüman undefined döner (hata atmaz); seçenekler tek okunur', async () => {
  const govde = 'var P = y.pro, h = function () { throw 1; }, kotu = { get tur() { return h(); } };' +
    'var r = [P.saat(c, "öğle", 1, 1, 10), P.saat(c, "25:00", 1, 1, 10), P.saat(c, "06:30", 1, 1, 0), P.saat(c, "06:30", "1", 1, 10), P.saat(null, "06:30", 1, 1, 10),' +
    'P.saat(c, "06:30", 1, 1, 10, kotu), P.saat(c, "", 1, 1, 10, { tur: "hap" }), P.saat(c, {}, 1, 1, 10, { tur: "dijital" }), P.saat(c, "06:30", 1, 1, 10, { ilerleme: 0 }),' +
    'P.zamanCizgisi(c, ["a"], 0), P.zamanCizgisi(c, "abc", 0), P.zamanCizgisi(null, ["a", "b"], 0), P.zamanCizgisi(c, ["a", "b"], 0, { get yon() { return h(); } }),' +
    'P.ortam(c, "uzay"), P.ortam(c, 3), P.ortam({}, "masa"), P.ortam(c, "masa", { get isik() { return h(); } }), P.ortam(c, "ev", { ilerleme: 0 })];' +
    'c.fillText(r.map(function (v) { return typeof v; }).join(","), 0, 0);' +
    'var n = 0, tek = { get tur() { n++; return "hap"; } }; P.saat(c, "06:30", 500, 500, 80, tek);' +
    'c.fillText([typeof P.saat(c, "Kapanıştan sonra", 500, 500, 80, { tur: "hap" }), typeof P.zamanCizgisi(c, Array(20).fill("x"), 30), n].join("/"), 0, 0);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  const s = yazilarP(ops);
  assert.deepEqual(s.find((x) => x.startsWith('undefined,')).split(','), Array(18).fill('undefined'));
  assert.equal(s.find((x) => x.startsWith('object/')), 'object/object/1');
  assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'hata yolunda da restore');
});

test('kp1 vpux43: denetim grupları (ortam, zamanCizgisi, saat); dilsiz — yalnız verilen dizgiler (saat sayısı SS:DD)', async () => {
  const { kayit } = await kareP(ANLATI_HEPSI, { veri: ANLATI_VERI, t: 2 });
  assert.deepEqual(kayit.grup.map((x) => [x.tur, x.sira]), [['ortam', 0], ['zamanCizgisi', 0], ['zamanCizgisi', 1], ['saat', 0], ['saat', 1], ['saat', 2], ['saat', 3]]);
  const { ops } = await kareP(ANLATI_HEPSI, { veri: ANLATI_VERI, t: 2, onsoz: '', denetim: 0 });
  const verilen = [...ANLATI_VERI.pro.saatler, ANLATI_VERI.pro.ust, ANLATI_VERI.pro.etiket, '18:30'];
  const cizilen = yazilarP(ops);
  assert.ok(cizilen.includes('Açılış öncesi') && cizilen.includes('09:30') && cizilen.includes('18:30'), JSON.stringify(cizilen));
  for (const s of cizilen) assert.ok(verilen.some((v) => v === s || v.startsWith(s.replace('…', '').trim())), 'kütüphane kendi metnini çizdi: ' + s);
  const ort = await kareP('y.pro.ortam(c, "kafe", { t: 2 }); y.pro.ortam(c, "sehir", { isik: 0 });', { onsoz: '', denetim: 0 });
  assert.equal(yazilarP(ort.ops).length, 0, 'ortam yazı çizmez');
});

// vpux43 inceleme (yayından önce, kp1?v=3 aynı): İngilizce AM/PM saat, kadransız etiket hapı, tek boy durak etiketleri ve sığmayınca seçme,
// ortamın düz üst bandı (ust) ve yazı alanı (bos), ofiste karakter ekranı örtmez
test('kp1 vpux43 inceleme: AM/PM saat sunucu kuralıyla aynı ("1:00 PM" 780, "12:15 AM" 15, "13:00 PM" 780); 12 saatlik kadranda 1:00 PM = 13:00', async () => {
  const govde = 'var P = y.pro, l = ["1:00 PM", "12:15 AM", "12:30 pm", "6:30 p.m.", "13:00 PM", "06:30 Açılış", "7:05am", "11:00 AMca"];' +
    'c.fillText(l.map(function (s) { var r = P.saat(c, s, 100, 100, 50); return r ? r.dk : -1; }).join(","), 0, 0);';
  const { ops } = await kareP(govde, { onsoz: '', denetim: 0 });
  assert.ok(yazilarP(ops).includes('780,15,750,1110,780,390,425,660'), JSON.stringify(yazilarP(ops)));
  const kadran = async (d) => (await kareP('y.pro.saat(c, ' + JSON.stringify(d) + ', 540, 900, 400);', { onsoz: '', denetim: 0 })).ops;
  assert.deepEqual(await kadran('1:00 PM'), await kadran('13:00'));
  assert.deepEqual(await kadran('9:30 PM'), await kadran(1290));
});

test('kp1 vpux43 inceleme: saat olmayan hap (Önce, aşama adı) kadransız düz etiket; saatli hapta kadran var', async () => {
  const yok = await kareP('y.pro.saat(c, "Önce", 540, 400, 96, { tur: "hap" });', { onsoz: '', denetim: 0 });
  const var_ = await kareP('y.pro.saat(c, "06:30", 540, 400, 96, { tur: "hap" });', { onsoz: '', denetim: 0 });
  assert.equal(opSay(yok.ops, 'arc'), 0, 'kadran yok');
  assert.ok(opSay(var_.ops, 'arc') >= 2, 'kadran var');
  assert.deepEqual(yazilarP(yok.ops), ['Önce']);
});

// gerçekçi sahte bağlamda (genişlik = harf · px · 0,5) "12:30 PM" en küçük boyda (31,8 px) 8 duraklı aralığa (115 px) sığmaz, "06:30" sığar
test('kp1 vpux43 inceleme: durak etiketleri kesilmez; 8 uzun etiket sığmazsa yalnız etkin + ilk + son (bitişik değilse) yazılır', async () => {
  const k = await kareP('y.pro.zamanCizgisi(c, ["06:30", "09:30", "12:30", "15:45", "21:00"], 2);', { denetim: 0 });
  assert.deepEqual(yazilarP(k.ops), ['06:30', '09:30', '12:30', '15:45', '21:00']);
  const L8 = ['6:30 AM', '7:15 AM', '8:00 AM', '9:00 AM', '12:30 PM', '3:00 PM', '5:30 PM', '10:00 PM'];
  const u = await kareP('y.pro.zamanCizgisi(c, ' + JSON.stringify(L8) + ', 4);', { denetim: 0 });
  assert.deepEqual(yazilarP(u.ops), ['6:30 AM', '12:30 PM', '10:00 PM'], 'ilk, etkin, son; kesik etiket yok');
  const u1 = await kareP('y.pro.zamanCizgisi(c, ' + JSON.stringify(L8) + ', 1);', { denetim: 0 });
  assert.deepEqual(yazilarP(u1.ops), ['7:15 AM', '10:00 PM'], 'etkine bitişik ilk durak yazılmaz');
  const d8 = await kareP('y.pro.zamanCizgisi(c, ["06:30", "07:15", "08:00", "09:00", "12:30", "15:00", "17:30", "22:00"], 7);', { denetim: 0 });
  assert.equal(yazilarP(d8.ops).length, 8, '8 kısa saat sığar');
  assert.ok(yazilarP(d8.ops).every((s) => !s.includes('…')));
});

test('kp1 vpux43 inceleme: ortam ust bandı güvenli alanın üstünde ve bos onun altında; pencere ikisinin altında; ofiste karakter ekranı örtmez', async () => {
  for (const tur of ['masa', 'ofis', 'ev', 'kafe', 'sahne', 'sehir']) for (const isik of [1, 0.1]) {
    const g = 'var o = y.pro.ortam(c, "' + tur + '", { isik: ' + isik + ' }), gv = y.guvenli, u = o.ust, b = o.bos, p = o.pencere, e = o.ekranlar[0];' +
      'c.fillText([Object.isFrozen(u), u.x === gv.x && u.y === gv.y && u.w === gv.w, Math.round(u.y + u.h), b.y >= u.y + u.h, b.x === gv.x && b.w === gv.w, b.h >= y.h * 0.14,' +
      ' !p || p.y > b.y + b.h, !e || e.x > o.yer.x + o.yer.boy * 0.25 || e.y > o.yer.y - o.yer.boy * 0.4 || "' + tur + '" !== "ofis"].join("|"), 0, 0);';
    const r = await kareP(g, { onsoz: '', denetim: 0 });
    assert.deepEqual(yazilarP(r.ops), ['true|true|480|true|true|true|true|true'], tur + ' ' + isik);
  }
});

// ================= kp1 vpux45 (?v=4): zaman çizgisinin saat yuvası + ölçüm ekleri (kontrast, saat/zaman çizgisi çakışması, kapanış hiyerarşisi) =================
// Canlı ilk koşu (27.12, gün akışı, eleştiri 6 → 6 → 7 → 7): an_1'de saat hapı 3 tur zaman çizgisinin üstüne bindi, kapanışta CTA uyarı notundan
// küçük kaldı, kapakta soluk pembe alt yazının kontrastı düşüktü. Ölçümler yalnız sayaçtır: çizim değişmez (eski işler aynı pikseli verir).
const SAAT5 = ['06:30', '09:30', '12:30', '16:00', '21:00'];
const KREM = { bg: '#fff7e6', fg: '#1a1a1a', vurgu: '#ff5fa2', ikincil: '#3a6ea5', vurguMetin: '#c2185b', vurguUstu: '#ffffff', soluk: '#8a8a8a' };
async function kareV45(govde, { veri = {}, palet = KREM, raster = false } = {}) {
  const k = KP1.kabuk({ onsozEk: GERCEK_CTX + (raster ? RASTER_EK : '') });
  const hz = await k.yukle([{ id: 'a', sure: 4, kod: sahneK(govde), veri }], { palet, tohum: 42 });
  assert.deepEqual(sonuc(hz), { a: 'ok' }, govde.slice(0, 160));
  const r = k.kare(1, 'a', 2, 1080, 1920, { denetim: 1 });
  assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata));
  return { ops: JSON.parse(JSON.stringify(r.m.bmp.ops)), olcum: r.m.olcum };
}

test('kp1 vpux45: ölçüm sayaçları her karede var (yeni üç ad sıfırla başlar); k5 kopyası bunları vermez', async () => {
  const { olcum } = await kareV45('c.fillRect(0, 0, 10, 10);');
  for (const ad of ['kontrastDusuk', 'ustCakisma', 'ctaKucuk']) assert.equal(olcum[ad], 0, ad);
  const k5 = await kareP('c.fillRect(0, 0, 10, 10);', { kabukYap: K5.kabuk });
  assert.ok(k5.olcum && typeof k5.olcum.metin === 'number', 'k5 ölçümü var');
  for (const ad of ['kontrastDusuk', 'ustCakisma', 'ctaKucuk']) assert.ok(!(ad in k5.olcum), 'k5: ' + ad);
});

test('kp1 vpux45: zamanCizgisi dönüşü alt (etiketler dahil) ve saat yuvası (etiketlerin altında, güvenli alan genişliğinde); o.saat yoksa çizim aynı', async () => {
  const g = 'var z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t }), s = z.saat, gv = y.guvenli;' +
    'c.fillText([z.alt >= z.y + z.h, s.y >= z.alt, s.x === gv.x && s.w === gv.w, Math.round(s.h), Object.isFrozen(s), s.dk === undefined].join("|"), 0, 0);';
  const r = await kareV45(g);
  assert.deepEqual(yazilarP(r.ops).slice(-1), ['true|true|true|96|true|true'], 'varsayılan hap yüksekliği 96 / 1080 · y.w');
  // o.saat verilmezse yeni seçenekler çizimi değiştirmez
  const a = await kareV45('y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 2, { t: t });');
  const b = await kareV45('y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 2, { t: t, saatBoy: 80, onceki: "06:30", akis: 0.5, saatEtiket: "x" });');
  assert.deepEqual(b.ops, a.ops);
  const d = await kareV45('var z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { yon: "dikey", alan: { x: 80, y: 700, w: 300, h: 800 } });' +
    'c.fillText(String(z.saat.y + z.saat.h <= 700 && z.alt === 1500), 0, 0);');
  assert.deepEqual(yazilarP(d.ops).slice(-1), ['true'], 'dikeyde yuva şeridin üstünde');
});

test('kp1 vpux45 inceleme 5: saat yuvası güvenli alanın içinde kalır (yatayda altta yer yoksa çizginin üstüne); dikeyde hap şeridin altına inerse alt onu kapsar', async () => {
  // yatay, alan aşağıda (y = 1500): yuva güvenli alanın altına taşmaz, çizginin üstüne alınır; çizilen hap da güvenli alanda
  const g = 'var gv = y.guvenli, z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t, alan: { x: gv.x, y: 1500, w: gv.w, h: 160 }, saat: "09:30" });' +
    'c.fillText([z.saat.y + z.saat.h <= gv.y + gv.h, z.saat.y >= gv.y, z.saat.y + z.saat.h <= 1500, z.alt >= 1500].join("|"), 0, 0);';
  assert.deepEqual(yazilarP((await kareV45(g)).ops).slice(-1), ['true|true|true|true']);
  // yuva (hap çizilmeden) de güvenli alanda
  const g2 = 'var gv = y.guvenli, z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t, alan: { x: gv.x, y: 1500, w: gv.w, h: 160 } });' +
    'c.fillText(String(z.saat.y + z.saat.h <= gv.y + gv.h && z.saat.y >= gv.y), 0, 0);';
  assert.deepEqual(yazilarP((await kareV45(g2)).ops).slice(-1), ['true']);
  // dikey, şerit güvenli alanın en üstünde: hap şeridin altına iner ve alt hapın altını kapsar (başlık hapın üstüne binmez)
  const d = 'var gv = y.guvenli, z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { yon: "dikey", alan: { x: gv.x, y: gv.y, w: 300, h: 800 }, saat: "09:30" });' +
    'c.fillText([z.saat.y >= gv.y + 800, z.alt >= z.saat.y + z.saat.h].join("|"), 0, 0);';
  const r = await kareV45(d);
  assert.deepEqual(yazilarP(r.ops).slice(-1), ['true|true']);
  assert.equal(r.olcum.ustCakisma, 0);
});

test('kp1 vpux45: o.saat ile hap zaman çizgisinin yuvasına çizilir (yazı, kadran), üst üste binmez; dönen saat çizilen hapın kutusu', async () => {
  const g = 'var z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t, saat: "09:30", onceki: "06:30", akis: 1 });' +
    'var d = z.duraklar, en = 0; for (var i = 0; i < d.length; i++) en = Math.max(en, d[i].y);' +
    'c.fillText([z.saat.dk, z.saat.y > en, z.saat.y >= z.y + z.h, z.alt >= z.saat.y + z.saat.h].join("|"), 0, 0);';
  const r = await kareV45(g);
  const yz = yazilarP(r.ops);
  assert.deepEqual(yz.slice(-1), ['570|true|true|true']);
  assert.equal(yz.filter((s) => s === '09:30').length, 2, 'durak etiketi + hap yazısı');
  assert.equal(r.olcum.ustCakisma, 0);
  // hap yazısı paletten hap rengine en yüksek kontrastlı renkte (pembe vurgu üstünde koyu metin; beyaz vurguUstu 2,6:1 kalırdı)
  // (kadran halkası yazı renginin %16'sı: metin kuyruğu en sonda oynatıldığı için yazının kendi rengi işlem dizisinde ayrı görünmez)
  assert.ok(r.ops.some((o) => o[0] === '=fillStyle' && o[1] === 'rgba(26,26,26,0.160)'), 'hap yazı rengi fg (#1a1a1a)');
  assert.ok(!r.ops.some((o) => o[0] === '=fillStyle' && o[1] === 'rgba(255,255,255,0.160)'), 'beyaz değil');
  // saat okunmayan değerle de (Önce) kadransız etiket hap çizilir
  const e = await kareV45('y.pro.zamanCizgisi(c, ["Önce", "Sonra"], 0, { saat: "Önce" });');
  assert.equal(yazilarP(e.ops).filter((s) => s === 'Önce').length, 2);
});

test('kp1 vpux45: ustCakisma — hap zaman çizgisinin üstüne (önce ya da sonra) çizilirse 1, altına konursa 0', async () => {
  const cz = 'var z = y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t });';
  const ust = await kareV45(cz + 'y.pro.saat(c, "09:30", y.w / 2, z.y + z.h * 0.3, 96, { tur: "hap" });');
  assert.equal(ust.olcum.ustCakisma, 1, 'hap rayın üstünde');
  const once = await kareV45('y.pro.saat(c, "09:30", y.w / 2, y.guvenli.y + 40, 96, { tur: "hap" });' + cz);
  assert.equal(once.olcum.ustCakisma, 1, 'hap önce çizilip zaman çizgisi üstüne gelir');
  const alt = await kareV45(cz + 'y.pro.saat(c, "09:30", z.saat.x + z.saat.w / 2, z.saat.y + z.saat.h / 2, z.saat.h, { tur: "hap" });');
  assert.equal(alt.olcum.ustCakisma, 0, 'yuvada');
  const analog = await kareV45(cz + 'y.pro.saat(c, "09:30", y.w / 2, z.y + z.h / 2, 200);');
  assert.equal(analog.olcum.ustCakisma, 1, 'analog saat de sayılır');
});

const KAPANIS_VERI = { pro: { duzen: 'kapanis', metinler: [{ rol: 'cta', metin: 'Takip et, yarın devamı' }, { rol: 'not', metin: 'Bu video yatırım tavsiyesi değildir.' }] } };
const kapanisKod = (cta, not) => 'var m = y.veri.pro.metinler;' +
  'y.metin(c, m[0].metin, { x: 540, y: 700, boyut: ' + cta + ', agirlik: 800, maxGenislik: 900 });' +
  'y.metin(c, m[1].metin, { x: 540, y: 1300, boyut: ' + not + ', agirlik: 500, maxGenislik: 900 });';
test('kp1 vpux45: ctaKucuk — rol cta yazısı rol not yazısından küçük ya da eşitse 1, büyükse 0; ikisinden biri yoksa ölçülmez', async () => {
  assert.equal((await kareV45(kapanisKod(46, 60), { veri: KAPANIS_VERI })).olcum.ctaKucuk, 1, 'CTA küçük');
  assert.equal((await kareV45(kapanisKod(50, 50), { veri: KAPANIS_VERI })).olcum.ctaKucuk, 1, 'eşit: CTA baskın değil');
  assert.equal((await kareV45(kapanisKod(84, 32), { veri: KAPANIS_VERI })).olcum.ctaKucuk, 0, 'CTA baskın');
  const yalniz = { pro: { metinler: [KAPANIS_VERI.pro.metinler[0]] } };
  assert.equal((await kareV45(kapanisKod(30, 60).replace('m[1].metin', '"başka yazı"'), { veri: yalniz })).olcum.ctaKucuk, 0, 'not yok');
  // c.scale ile büyütülen CTA ekrandaki boyuyla ölçülür
  const olcekli = 'var m = y.veri.pro.metinler; c.save(); c.translate(540, 700); c.scale(2, 2);' +
    'y.metin(c, m[0].metin, { x: 0, y: 0, boyut: 40, agirlik: 800, maxGenislik: 440 }); c.restore();' +
    'y.metin(c, m[1].metin, { x: 540, y: 1300, boyut: 60, agirlik: 500, maxGenislik: 900 });';
  assert.equal((await kareV45(olcekli, { veri: KAPANIS_VERI })).olcum.ctaKucuk, 0, '40 px × 2 = 80 > 60');
});

// krem zemin #fff7e6 üstünde koyu pembe #c2185b: tam opaklıkta 5,5:1 (kabuk rengi düzeltmez). Canvas saydam yazıyı sRGB'de harmanlar
// (inceleme 1: doğrusal karışım 1,8 / 3,3 diyordu): %55 saydamlıkta ≈ 2,7:1, %70'te ≈ 3,5:1, %85'te ≈ 4,5:1

const KREM_ZEMIN = 'c.fillStyle = "#fff7e6"; c.fillRect(0, 0, 1080, 1920);';
const pembe = (alfa, px, kalin) => KREM_ZEMIN + 'c.globalAlpha = ' + alfa + '; c.fillStyle = "#c2185b"; c.font = "' + (kalin ? '700 ' : '') + px + 'px sans-serif";' +
  'c.textAlign = "left"; c.textBaseline = "hanging"; c.fillText("Ekran başında 16 saat", 200, 1300);';
test('kp1 vpux45: kontrastDusuk — soluk pembe küçük alt yazı 1; tam opak 0; büyük yazıda eşik 3:1 (küçükte 4,5:1); renk düzeltmesi ve plaka sonrası değer', async () => {
  assert.equal((await kareV45(pembe(0.55, 40), { raster: true })).olcum.kontrastDusuk, 1, 'canlı vaka: kapakta soluk pembe alt yazı');
  assert.equal((await kareV45(pembe(1, 40), { raster: true })).olcum.kontrastDusuk, 0, 'opak: 5,5:1');
  assert.equal((await kareV45(pembe(0.7, 40), { raster: true })).olcum.kontrastDusuk, 1, 'küçük yazı 3,5:1 < 4,5');
  assert.equal((await kareV45(pembe(0.7, 70), { raster: true })).olcum.kontrastDusuk, 0, 'büyük yazı (70 px ≈ 26 css px) 3,5:1 ≥ 3');
  assert.equal((await kareV45(pembe(0.7, 54, true), { raster: true })).olcum.kontrastDusuk, 0, 'kalın 54 px ≈ 20 css px büyük sayılır');
  assert.equal((await kareV45(pembe(0.7, 54), { raster: true })).olcum.kontrastDusuk, 1, 'ince 54 px küçük');
  assert.equal((await kareV45(pembe(0.55, 70), { raster: true })).olcum.kontrastDusuk, 1, 'büyük yazıda da 2,7:1 < 3');
  // inceleme 1: krem üstünde α 0,75 koyu yazı gerçekte ≈ 7,4:1 (piksel [83,81,77]); doğrusal karışım 3,4 diyip yanlış ihlal veriyordu
  const koyu = (alfa) => KREM_ZEMIN + 'c.globalAlpha = ' + alfa + '; c.fillStyle = "#1a1a1a"; c.font = "40px sans-serif"; c.textBaseline = "hanging"; c.fillText("Ekran başında 16 saat", 200, 1300);';
  assert.equal((await kareV45(koyu(0.75), { raster: true })).olcum.kontrastDusuk, 0, 'α 0,75 koyu yazı okunur');
  assert.equal((await kareV45(koyu(0.55), { raster: true })).olcum.kontrastDusuk, 1, 'α 0,55 koyu yazı ≈ 3,8:1 < 4,5');
  // kabuğun renk düzeltmesi yaptığı yazı (açık gri) düzeltilmiş hâliyle ölçülür: ihlal yok
  const gri = await kareV45(KREM_ZEMIN + 'c.fillStyle = "#dddddd"; c.font = "40px sans-serif"; c.textBaseline = "hanging"; c.fillText("abcd", 200, 1300);', { raster: true });
  assert.equal(gri.olcum.kontrastDuzelt, 1); assert.equal(gri.olcum.kontrastDusuk, 0);
});

test('kp1 vpux45: kontrastDusuk y.pro kütüphanesinin kendi yazılarını saymaz (zaman çizgisinin soluk durakları); piksel okuyamayan ortamda 0', async () => {
  const r = await kareV45(KREM_ZEMIN + 'y.pro.zamanCizgisi(c, ' + JSON.stringify(SAAT5) + ', 1, { t: t, saat: "09:30" });', { raster: true });
  assert.equal(r.olcum.kontrastDusuk, 0);
  assert.equal((await kareV45(pembe(0.55, 40))).olcum.kontrastDusuk, 0, 'raster yok: ölçüm yok');
});

// ================= kp1 v5 (video3 F2): gövdeli karakter, balon, kareler, etki, kamera, veri işlevleri =================
const V5_AD = ['karakter', 'balon', 'kareler', 'etki', 'kamera', 'buyukSayi', 'yuzluk', 'yaris', 'olcek', 'seri', 'kaynak'];
const V5_POZ = ['ayakta', 'yuruyor', 'kosuyor', 'oturuyor', 'yaziyor', 'tasiyor', 'isaret', 'omuzsilk', 'cokmus', 'seviniyor'];
const V5_YUZ = ['notr', 'mutlu', 'gulen', 'uzgun', 'saskin', 'kizgin', 'dusunceli', 'utangac'];
const V5_KART = ['hy', 'im', 'kk', 'ic', 'vr', 'kl', 'ec', 'ub', 'gb', 'rg', 'fm', 'ng'];
const v5veriKp1 = (L, kart = 'vr') => ({ pro: { kart, dil: 'tr', veriler: L.map(([id, deger, birim = '%', donem = '2026', ek = {}]) => ({ id, kaynak: 'istem', olgu: null, deger, birim, etiket: 'Etiket ' + id, donem, ...ek })) } });
const v5veriK7 = (L, kart) => ({ k7: { v: 1, ...v5veriKp1(L, kart).pro } });   // k7 işareti: aynı kayıtlar, başka alan
// video3 F5: k7 aynı çekirdeği veri.k7 işaretiyle açar; aşağıdaki kurallar iki kabukta da koşar
for (const [KB, kabukYap, v5veri] of [['kp1 v5', KP1.kabuk, v5veriKp1], ['k7', K7.kabuk, v5veriK7]]) {
const cizV = (govde, sec = {}) => kareP(govde, { kabukYap, veri: KB === 'k7' ? v5veri([]) : {}, ...sec });
const v5json = async (govde, sec = {}) => { const { ops } = await cizV('var R; ' + govde + ' c.fillText("@" + (JSON.stringify(R) || "null"), 0, 0);', { onsoz: '', denetim: 0, t: 3.9, ...sec }); assert.equal(opSay(ops, 'save'), opSay(ops, 'restore'), 'save/restore dengesi'); const y = yazilarP(ops); return { R: JSON.parse((y.find((s) => s[0] === '@') || '@null').slice(1)), ops, y }; };
const yakinlik = (a, b, m) => assert.ok(Math.abs(a - b) <= 1, m + ': ' + a + ' ≠ ' + b);

test(KB + ': kök adlar var, y dondurulmuş; k5 ve öteki kabuklarda yok; eski y.halka (sayı argümanlı) aynı', async () => {
  const g = 'c.fillText([' + V5_AD.map((a) => 'typeof y.' + a) + '].join(",") + "/" + Object.isFrozen(y), 0, 0);';
  assert.equal(yazilarP((await cizV(g)).ops)[0], V5_AD.map(() => 'function').join(',') + '/true');
  assert.equal(yazilarP((await cizV(g, { kabukYap: K5.kabuk })).ops)[0], V5_AD.map(() => 'undefined').join(',') + '/true');
  const h = 'y.halka(c, 300, 300, 90, 0.4, { kalinlik: 18 });';
  assert.deepEqual((await cizV(h)).ops, (await cizV(h, { kabukYap: K5.kabuk })).ops);
});

test(KB + ': yanlış argüman hata atmaz, undefined döner; save/restore dengeli', async () => {
  const { R } = await v5json('var L = [y.karakter("a", 5, 5, -3), y.balon("", 1, 1), y.balon(), y.etki("yok", 5, 5), y.etki(), y.buyukSayi("yok"), y.yuzluk("yok"), y.halka("yok"), y.yaris("a"), y.yaris([]), y.olcek(["yok"]), y.seri(null)]; R = L.map(function (v) { return typeof v; });');
  for (const [i, x] of R.entries()) assert.equal(x, 'undefined', 'sıra ' + i);
  const n = (await v5json('R = [0, 0]; y.kareler(2, {}); y.kareler(1, {}, function () { R[0]++; }); y.kareler(9, {}, function () { R[1]++; });')).R;
  assert.deepEqual(n, [2, 4], 'kare sayısı 2–4 arasına çekilir');
});

test(KB + ': 10 duruş × 8 ifade × 12 kart çizilir, sonlu kutu döner; sayısal parametreler hep sonlu', async () => {
  for (const kart of V5_KART) {
    const { R, ops } = await v5json('var P = ' + JSON.stringify(V5_POZ) + ', F = ' + JSON.stringify(V5_YUZ) + '; R = []; for (var i = 0; i < 10; i++) for (var j = 0; j < 8; j++) { var k = y.karakter("k" + (i * 8 + j), { x: 60 + i * 100, y: 220 + j * 200, h: 170, poz: P[i], ifade: F[j], abarti: j / 7 }); R.push(k && [k.x, k.y, k.w, k.h].every(isFinite) && k.w > 20 && k.h > 50 && k.sagEl && k.solEl && k.bas ? 1 : 0); }', { veri: v5veri([], kart) });
    assert.equal(R.reduce((a, b) => a + b, 0), 80, kart);
    for (const o of ops) for (const a of o.slice(1)) if (typeof a === 'number') assert.ok(Number.isFinite(a), kart + ' ' + o[0]);
  }
});

test(KB + ': aynı tohum + aynı ad aynı karakter (kare ve sahneden bağımsız belirlenimci); ad ya da tohum değişince değişir', async () => {
  const k = (ad, ek = '') => 'y.karakter("' + ad + '", { x: 540, y: 1500, h: 700, poz: "ayakta", t: 1' + ek + ' });';
  const V = { veri: v5veri([], 'ub') };
  const a = await cizV(k('sahip'), { ...V, tohum: 7 }), b = await cizV(k('sahip'), { ...V, tohum: 7 });
  assert.deepEqual(a.ops, b.ops);
  const sonra = await cizV('y.karakter("baska", { x: 200, y: 900, h: 300 });' + k('sahip'), { ...V, tohum: 7, onsoz: '', denetim: 0 }), tek = await cizV(k('sahip'), { ...V, tohum: 7, onsoz: '', denetim: 0 });
  const renk = (ops) => JSON.stringify(ops.slice(-Math.floor(tek.ops.length / 2)).map((o) => o[0]));
  assert.equal(renk(sonra.ops), renk(tek.ops), 'önce başkası çizilse de aynı görünüş');
  assert.notDeepEqual((await cizV(k('komsu'), { ...V, tohum: 7 })).ops, a.ops);
  const farkli = []; for (const th of [1, 2, 3, 4]) farkli.push(JSON.stringify((await cizV(k('sahip'), { ...V, tohum: th })).ops));
  assert.ok(new Set(farkli).size >= 3, 'tohumla görünüş değişir');
});

test(KB + ': duruş geçişi sürekli (ara karelerde el ve baş sıçramaz)', async () => {
  const { R } = await v5json('R = []; var P = ' + JSON.stringify(V5_POZ) + '; for (var i = 0; i < 10; i++) { var d = null, mx = 0; for (var j = 0; j <= 40; j++) { var k = y.karakter("a", { x: 540, y: 1500, h: 1000, poz: [P[i], P[(i + 3) % 10]], gec: j / 40, t: 1 }); if (d) mx = Math.max(mx, Math.hypot(k.sagEl[0] - d[0], k.sagEl[1] - d[1]), Math.hypot(k.bas[0] - d[2], k.bas[1] - d[3])); d = [k.sagEl[0], k.sagEl[1], k.bas[0], k.bas[1]]; } R.push(Math.round(mx)); }');
  for (const [i, m] of R.entries()) assert.ok(Number.isFinite(m) && m < 120, V5_POZ[i] + ' sıçrama ' + m);
});

test(KB + ': kareler k.guvenli güvenli alanın içinde, kareler üst üste binmez; balon yazısı ≥34 px ve güvenli alanda', async () => {
  const { R, ops } = await v5json('R = { g: y.guvenli, k: [], b: null }; y.kareler(2, { baslik: 1, egim: 0.06 }, function (k, i) { R.k.push([k.x, k.y, k.w, k.h, k.guvenli.x, k.guvenli.y, k.guvenli.w, k.guvenli.h]); if (i) { var a = y.karakter("a", { x: k.guvenli.x + 200, y: k.zemin, h: k.guvenli.h * 0.8 }); R.b = y.balon("Kuyruk kapıda bekliyor", a, {}); } });', { veri: v5veri([], 'kk') });
  const g = R.g; assert.equal(R.k.length, 2);
  for (const k of R.k) { assert.ok(k[4] >= g.x - 1 && k[4] + k[6] <= g.x + g.w + 1 && k[5] >= g.y - 1 && k[5] + k[7] <= g.y + g.h + 1, 'kare güvenli kutusu'); }
  assert.ok(R.k[0][5] + R.k[0][7] <= R.k[1][5], 'kare güvenli kutuları ayrık');
  assert.ok(R.b.x >= g.x - 1 && R.b.x + R.b.w <= g.x + g.w + 1, 'balon güvenli alanda');
  assert.ok(ops.some((o) => o[0] === 'fillText' && /Kuyruk/.test(o[1])));
});

test(KB + ': bir karede en çok iki etki çizilir; kamera yakınlık 1–3', async () => {
  const { R } = await v5json('R = [1, 2, 3].map(function (i) { return !!y.etki("unlem", 200 * i, 600, { boy: 60 }); });');
  assert.deepEqual(R, [true, true, false]);
  const ol = async (z) => (await cizV('c.save(); y.kamera({ yakin: ' + z + ', x: 540, y: 960 }); c.fillRect(1, 2, 3, 4); c.restore();', { onsoz: '', denetim: 0 })).ops.filter((o) => ['scale', 'transform', 'setTransform', 'translate'].includes(o[0]));
  assert.deepEqual(await ol(9), await ol(3)); assert.deepEqual(await ol(0.2), await ol(1));
});

test(KB + ': veri boyları 0, 1, 50, 100 ve çok büyük değerde ≤ 1 px hata (yaris, seri, olcek, halka, yuzluk)', async () => {
  for (const B of [100, 987654321012]) {
    const V = { veri: v5veri([['a', 0, 'adet'], ['b', B / 100, 'adet'], ['d', B / 2, 'adet'], ['e', B, 'adet']]) };
    const { R } = await v5json('R = y.yaris(["a", "b", "d", "e"], { x: 80, y: 200, w: 900, h: 900 }).cubuklar.map(function (k) { return k.w; });', V);
    [0, 0.01, 0.5, 1].forEach((o, i) => yakinlik(R[i], R[3] * o, 'yaris ' + B + ' ' + o)); assert.ok(R[3] > 200);
    const o = (await v5json('R = y.olcek(["d", "e"], { sekil: "kare", x: 80, y: 200, w: 900, h: 900 }).sekiller.map(function (k) { return k.w; });', V)).R;
    yakinlik(o[0], o[1] * Math.SQRT1_2, 'olcek alanı oranlı');
    const T1 = { etiket: 'Satış' }, SV = { veri: v5veri([['a', 0, 'adet', '2023', T1], ['b', B / 100, 'adet', '2024', T1], ['d', B / 2, 'adet', '2025', T1], ['e', B, 'adet', '2026', T1]]) };
    const s = (await v5json('var q = y.seri(["a", "b", "d", "e"], { x: 80, y: 200, w: 900, h: 900 }); R = q.noktalar.map(function (n) { return q.taban - n.y; });', SV)).R;
    [0, 0.01, 0.5, 1].forEach((k, i) => yakinlik(s[i], s[3] * k, 'seri ' + B + ' ' + k));
  }
  for (const d of [0, 1, 7.5, 50, 99.9, 100]) {
    const V = { veri: v5veri([['a', d]]) };
    const r = (await v5json('R = [y.yuzluk("a", { x: 80, y: 200, w: 900, h: 1200 }).dolu, y.halka("a", { x: 80, y: 200, w: 900, h: 1000 }).aci];', V)).R;
    assert.ok(Math.abs(r[0] - d) < 1e-6, 'yuzluk ' + d + ' → ' + r[0]);
    assert.ok(Math.abs(r[1] - d / 100 * 360) < 1e-6, 'halka açısı ' + d);
  }
});

test(KB + ': uygunsuz veri yanlış grafik çizmez, büyük sayıya düşer (% olmayan, 0–100 dışı, karışık birim/dönem, negatif)', async () => {
  const V = { veri: v5veri([['a', 12, 'gün'], ['b', 140], ['d', 30, '%', '2025'], ['e', 40, '%', '2026'], ['f', -5, 'adet'], ['h', 9, 'adet']]) };
  const { R } = await v5json('R = [y.yuzluk("a"), y.halka("b"), y.yaris(["a", "b"]), y.yaris(["d", "e"]), y.yaris(["f", "h"]), y.olcek(["a", "h"])].map(function (r) { return !!(r && r.sayi && !r.cubuklar && !r.sekiller && r.dolu === undefined); });', V);
  assert.deepEqual(R, Array(6).fill(true));
});

test(KB + ': veri kabulü — bozuk kimlik/değer kayda girmez, __proto__ güvenli; sahne değeri değiştiremez', async () => {
  const { R } = await v5json('R = ["iyi", "kötü ad", "nan", "dev", "metin", "__pro" + "to__", "constr" + "uctor"].map(function (i) { return typeof y.buyukSayi(i); });',
    { veri: v5veri([['iyi', 5], ['kötü ad', 5], ['nan', null], ['dev', 1e16], ['metin', '5']]) });
  assert.deepEqual(R, ['object', ...Array(6).fill('undefined')]);
});

test(KB + ': kaynak satırı çağrılmasa da yazılır, çağrılınca bir kez; "temsili" kaynağı dile göre yazar', async () => {
  const say = (y) => y.filter((s) => /^Kaynak/.test(s)).length;
  const V = { veri: v5veri([['a', 42, '%', 'örnek veri']]) };
  const oto = await v5json('y.halka("a"); R = 1;', V); assert.equal(say(oto.y), 1, oto.y.join('|'));
  const el = await v5json('y.halka("a"); y.kaynak("a", { x: 80, y: 1500 }); R = 1;', V); assert.equal(say(el.y), 1);
  const tm = await v5json('y.kaynak("temsili", { x: 80, y: 1500 }); R = 1;'); assert.ok(tm.y.some((s) => /temsil/i.test(s)), tm.y.join('|'));
  const yok = await v5json('y.karakter("a", { x: 300, y: 900, h: 400 }); R = 1;', V); assert.equal(say(yok.y), 0, 'veri çizilmeyen karede kaynak yok');
});

// Görüntü incelemesinden kalan kurallar: yazı ve kutular üst üste binmez, büyük sayı gerçekten büyüktür
const v5kutu = (k) => [k.x, k.y, k.x + k.w, k.y + k.h];
const v5kes = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
const v5yuz = (k) => [k.bas[0] - k.r, k.bas[1] - k.r, k.bas[0] + k.r, k.bas[1] + k.r];

test(KB + ': seri — ters sıra dönemden düzelir; farklı etiket ya da yinelenen dönem tek çizgide birleşmez', async () => {
  const E = { etiket: 'Ciro' }, ciz = async (L) => (await v5json('var q = y.seri(["a", "b", "d"], { x: 80, y: 200, w: 900, h: 900 }); R = q && q.noktalar ? q.noktalar.map(function (n) { return Math.round(q.taban - n.y); }) : "tek";', { veri: v5veri(L) })).R;
  const ileri = await ciz([['a', 10, 'adet', 'Ocak 2026', E], ['b', 20, 'adet', 'Şubat 2026', E], ['d', 40, 'adet', 'Mart 2026', E]]);
  assert.ok(ileri[0] < ileri[1] && ileri[1] < ileri[2], JSON.stringify(ileri));
  assert.deepEqual(await ciz([['a', 40, 'adet', 'Mart 2026', E], ['b', 20, 'adet', 'Şubat 2026', E], ['d', 10, 'adet', 'Ocak 2026', E]]), ileri);
  assert.deepEqual(await ciz([['a', 40, 'adet', '3. hafta', E], ['b', 20, 'adet', '2. hafta', E], ['d', 10, 'adet', '1. hafta', E]]), ileri);
  assert.equal(await ciz([['a', 10, 'adet', '2024'], ['b', 20, 'adet', '2025'], ['d', 40, 'adet', '2026']]), 'tek', 'etiketler farklı');
  assert.equal(await ciz([['a', 10, 'adet', '2024', E], ['b', 20, 'adet', '2024', E], ['d', 40, 'adet', '2026', E]]), 'tek', 'dönem yinelenmiş');
});

test(KB + ': çok küçük değer sıfır gibi yazılmaz; "%" ile "yüzde" aynı birimdir', async () => {
  const a = await v5json('y.buyukSayi("a"); R = 1;', { veri: v5veri([['a', 0.00001, '%']]) });
  assert.ok(a.y.some((s) => /0,0{4}1/.test(s)), a.y.join('|'));
  const b = await v5json('R = !!y.yaris(["a", "b"]).cubuklar;', { veri: v5veri([['a', 10, '%'], ['b', 20, 'yüzde']]) }); assert.equal(b.R, true);
});

test(KB + ': kareler geri çağrısının hatası yutulmaz (sahne hatası olur); Y.gv sızmaz', async () => {
  const { R } = await v5json('var g = y.guvenli.h; try { y.kareler(2, {}, function () { throw new Error("x"); }); R = "yutuldu"; } catch (e) { R = e.message + (y.guvenli.h === g); }');
  assert.equal(R, 'xtrue');
});

test(KB + ': büyük sayı — rakam/etiket ≥ 2,5; kişi kutunun altına iner, yazı yerinde kalır', async () => {
  const V = { veri: v5veri([['a', 68, '%', '2026', { etiket: 'müşteri ilk mesajına bir saat içinde yanıt bekliyor' }], ['b', 11000, 'adet', '2026', { etiket: 'paket teslim edildi' }]]) };
  for (const id of ['a', 'b']) for (const h of [500, 700, 1000]) {
    const { ops, R } = await v5json('var b = y.buyukSayi("' + id + '", { x: 80, y: 260, w: 900, h: ' + h + ' }); var k = y.karakter("ayse", { x: 540, y: 1560, h: 900 }); R = [b, k];', V);
    let font = 0; const boy = {};
    for (const o of ops) { if (o[0] === '=font') font = +/([\d.]+)px/.exec(o[1])[1]; if (o[0] === 'fillText') boy[o[1]] = font; }
    const rakam = Math.max(...Object.entries(boy).filter(([s]) => /^%?[\d.]+%?$/.test(s)).map((e) => e[1])), etiket = Math.max(...Object.entries(boy).filter(([s]) => /müşteri|paket/.test(s)).map((e) => e[1]));
    assert.ok(rakam / etiket >= 2.5, id + h + ': ' + rakam + '/' + etiket);
    assert.ok(R[1].tepe[1] >= R[0].y + R[0].h, id + h + ': kişi sayının altında');
  }
});

test(KB + ': balon hiçbir yüze, öteki balona ya da veriye binmez (iki kişi, dar kare, uzun söz)', async () => {
  const V = { veri: v5veri([['a', 68, '%', '2026', { etiket: 'müşteri aynı gün yanıt bekliyor' }]]) };
  const soz = ['Randevuyu hemen ayarlıyorum', 'Cumartesi dolu ama pazartesi sabah size yer açabilirim'];
  for (const h of [380, 520]) for (const kur of ['', 'y.buyukSayi("a", { x: k.guvenli.x, y: k.guvenli.y, w: k.guvenli.w, h: 220 });']) {
    const { R, ops } = await v5json('R = []; y.kareler(2, { baslik: ["BEKLENTİ", "GERÇEK"] }, function (k, i) { ' + kur + ' var a = y.karakter("a", { x: k.cx - 230, h: ' + h + ', poz: "konus" }), b = y.karakter("b", { x: k.cx + 230, h: ' + h + ', yon: -1 });'
      + ' R.push([k, a, b, y.balon(' + JSON.stringify(soz[0]) + ', a), y.balon(' + JSON.stringify(soz[1]) + ', b)]); });', V);
    assert.ok(R.length === 2);
    for (const [k, a, b, p, q] of R) {
      for (const z of [p, q]) { assert.ok(z); for (const u of [a, b]) assert.ok(!v5kes(v5kutu(z), v5yuz(u)), 'balon–yüz ' + h + kur.slice(0, 11)); assert.ok(z.y >= k.guvenli.y - 1 && z.y + z.h <= k.guvenli.y + k.guvenli.h + 1); }
    }
    assert.ok(ops.some((o) => o[0] === 'fillText' && o[1] === 'BEKLENTİ'));
  }
});

// Görüntü incelemesi (ikinci tur): yazı, balon ve kaynak satırı birbirini örtmez; çizilen kişi metin yüzünden yerinden oynamaz

test(KB + ': balon sahnenin kendi yazısını örtmez', async () => {
  const { ops } = await v5json('c.globalAlpha = 1; var g = y.guvenli; y.metin(c, "Aynı bütçe iki sonuç", { x: g.x + g.w / 2, y: 900, boyut: 80, maxGenislik: g.w, satir: 1 }); var a = y.karakter("a", { x: 420, y: 1500, h: 480 }); y.balon("Randevuyu hemen ayarlıyorum", a, {}); R = 1;', { onsoz: GERCEK_CTX });
  const ys = ops.filter((o) => o[0] === 'fillText' && /^(Randevuyu|hemen|ayarlıyorum)/.test(o[1])).map((o) => o[3]);
  assert.ok(ys.length && ys.every((v) => Math.abs(v - 900) > 60), 'balon satırları ' + ys.join(' '));
});

test(KB + ': dönem etiketin içinde ay adıyla yazılsa da seri çizilir', async () => {
  const L = [['a', 10, 'adet', '', { etiket: 'Ocak cirosu' }], ['b', 20, 'adet', '', { etiket: 'Şubat cirosu' }], ['d', 40, 'adet', '', { etiket: 'Mart cirosu' }]];
  const { R } = await v5json('var q = y.seri(["a", "b", "d"], { x: 80, y: 200, w: 900, h: 900 }); R = q && q.noktalar ? q.noktalar.map(function (n) { return Math.round(q.taban - n.y); }) : "tek";', { veri: v5veri(L) });
  assert.ok(Array.isArray(R) && R[0] < R[1] && R[1] < R[2], JSON.stringify(R));
});

test(KB + ': yer yoksa yeni balon açılınca altta kalan eski balon söner; iki yazı hiç üst üste durmaz', async () => {
  const { ops } = await v5json('c.globalAlpha = 1; y.kareler(4, {}, function (k, i) { if (i) return; var a = y.karakter("a", { x: k.cx, y: k.zemin, h: k.guvenli.h * 0.7 }); y.balon("Birinci söz burada uzunca duruyor", a, { bas: 0.2 }); y.balon("İkinci söz burada uzunca duruyor", a, { bas: 2 }); }); R = 1;', { onsoz: GERCEK_CTX });
  let al = 1; const yig = [], g = {};
  for (const o of ops) { if (o[0] === 'save') yig.push(al); if (o[0] === 'restore') al = yig.pop(); if (o[0] === '=globalAlpha') al = o[1]; if (o[0] === 'fillText') g[o[1].split(' ')[0]] = [al, o[3]]; }
  assert.ok(g['İkinci'] && g['İkinci'][0] === 1, JSON.stringify(g));
  assert.ok(!g.Birinci || g.Birinci[0] <= 0.05 || Math.abs(g.Birinci[1] - g['İkinci'][1]) > 60, JSON.stringify(g));
});

test(KB + ': otomatik kaynak satırı sahne yazısına ve gösterge yazısına binmez', async () => {
  const { ops } = await v5json('var g = y.guvenli; y.metin(c, "Alt yazı burada duruyor", { x: g.x + g.w / 2, y: 1180, boyut: 70, maxGenislik: g.w, satir: 1 }); y.halka("a", { x: g.x, y: 300, w: g.w, h: 780 }); R = 1;', { veri: v5veri([['a', 42]]) });
  const ky = ops.filter((o) => o[0] === 'fillText' && /^Kaynak/.test(o[1])); assert.equal(ky.length, 1);
  assert.ok(Math.abs(ky[0][3] - 1180) > 50 && ky[0][3] > 1040, 'kaynak y ' + ky[0][3]);
});

test(KB + ': çakışma çözücü kişi, balon ve veri gruplarını yerinden oynatmaz (sahte tuval bu kaymayı üretmez; kaynak kilidi)', () => {
  const s = fs.readFileSync(new URL('../public/' + KB.slice(0, 3).trim() + '.html', import.meta.url), 'utf8');
  const satir = s.split('\n').find((l) => l.includes('var SABIT5 = ')) || '';
  for (const ad of ['karakter', 'etki', 'balon5', 'kareBaslik', 'buyukSayi', 'yuzluk', 'halkaVeri', 'yaris', 'olcek', 'seri', 'kaynak']) assert.ok(satir.includes('SABIT5.' + ad + ' ='), ad);
  assert.ok(s.includes('if (SABIT5[u0.g] === 1) hareket = false;'));
});
}

// ================= k7'ye özgü (video3 F5): işaret, işaretsiz k6 eşitliği, sığdırma, boş kare atlama, eşikler =================
// her çizim ve yol işlemine o anki dönüşümü ('M'), yazıya font boyunu ('F') ekler
const K7_EK = `(function () { var P = globalThis.OffscreenCanvasRenderingContext2D.prototype;
  ['fillText', 'strokeRect', 'fillRect', 'moveTo', 'lineTo', 'bezierCurveTo', 'arc', 'ellipse'].forEach(function (ad) { var o = P[ad];
    P[ad] = function () { o.apply(this, arguments); this.__ops[this.__ops.length - 1].push('M', this.__m.slice(), 'F', +/([0-9.]+)px/.exec(this.__s.font)[1]); }; }); })();`;
const k7Ciz = async (govde, { t = [1], w = 1080, h = 1920, veri = v5veriK7([]), sure = 4, kabuk: K = K7, denetim = 0 } = {}) => {
  const k = K.kabuk({ onsozEk: GERCEK_CTX + K7_EK }), hz = await k.yukle([{ id: 'a', sure, kod: sahneK(govde), veri }], { palet: PAL8, tohum: 42 });
  assert.deepEqual(sonuc(hz), { a: 'ok' });
  return t.map((z, i) => { const r = k.kare(i + 1, 'a', z, w, h, denetim ? { denetim: 1 } : {}); assert.ok(r && r.m.bmp, 'kare hatası: ' + (r && r.m.hata)); return JSON.parse(JSON.stringify(r.m.bmp.ops)); });
};
const ZEMIN7 = 'c.globalAlpha = 1; c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);';

test('k7: k6 kaynağı aynen içinde; değişen satırlar yalnız listelenenler, gerisi ekleme', () => {
  const a = SURUMLER[4].HTML.split('\n'), b = SURUMLER[5].HTML.split('\n'), yok = [];
  let j = 0;
  for (const s of a) { const i = b.indexOf(s, j); if (i < 0) yok.push(s.trim()); else j = i + 1; }
  assert.equal(yok.length, 7, yok.join('\n'));
  for (const [i, bas] of ['/* SMC AI Video sahne kabuğu k6', 'function minBoyut()', 'c.textAlign = hizaAl(o.hiza);', 'var x = sayi(o.x) ? o.x : Y.w / 2, y = sayi(o.y) ? o.y : Y.h / 2, hiza = hizaAl(o.hiza);', 'return _dondur({', '});', 'var t = g + (b.sure - g)'].entries()) assert.ok(yok[i].startsWith(bas), yok[i]);
});

test('k7: işaret yoksa ya da geçersizse her kare k6 ile aynı işlemler (üç oran, dört an)', async () => {
  const govdeler = [K6_KUME_SAHNE, K6_E9_GOLGE, KART, BUYUK + T3_DAIRE, BISIKLET,
    ZEMIN7 + 'y.doku(c, "kagit", { yogunluk: 0.3 }); c.lineWidth = 1; c.strokeStyle = y.palet.fg; c.strokeRect(-40, 300, 700, 300); y.metin(c, "Uzun başlık burada duruyor", { x: y.w / 2, y: 400, boyut: 20, maxGenislik: 600 }); y.halka(c, 300, 900, 90, y.ilerleme, { kalinlik: 18 });',
    'if (t < 1) return; ' + ZEMIN7 + 'y.ikon(c, "roket", y.w / 2, y.h / 2, 300, { ilerleme: y.ilerleme });'];
  const veriler = [{ baslik: 'x' }, { baslik: 'x', k7: null }, { baslik: 'x', k7: [1] }, { baslik: 'x', k7: { v: 2, kart: 'ng' } }, { baslik: 'x', k7: { v: '1' } }, { baslik: 'x', k7: 'v1' }];
  for (const [i, g] of govdeler.entries()) for (const [w, h] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
    const o = { t: [0, 0.7, 2.3, 3.99], w, h, denetim: 1 }, beklenen = await k7Ciz(g, { ...o, kabuk: K6, veri: veriler[0] });
    for (const veri of (w === h ? veriler : veriler.slice(0, 1))) assert.deepEqual(await k7Ciz(g, { ...o, veri }), beklenen, 'gövde ' + i + ' ' + w + 'x' + h);
  }
});

test('k7 v2: hizasız ve kenarda ortalanınca taşan yazı o kenara yaslanır; açık hiza, orta x, sığan yazı ve işaretsiz kare değişmez', async () => {
  const Y = '"Otelde boş kalan oda her gece para kaybettirir"', sol = async (cagri, ek = {}) => {
    const ops = (await k7Ciz(ZEMIN7 + cagri, { w: 1920, h: 1080, ...ek }))[0], f = ops.filter((o) => o[0] === 'fillText');
    assert.ok(f.length, cagri);
    return Math.min(...f.map((o) => o[2] + ctm(o)[4]));
  };
  const m = (o) => `y.metin(c, ${Y}, ${o});`, k = (o) => `y.kinetik(c, ${Y}, 9, ${o});`, esit = async (a, b, ek) => assert.equal(await sol(a, ek), await sol(b, ek), a);
  for (const f of [m, k]) {
    const o = (x, h = '') => f(`{ x: y.w * ${x}, y: 400, boyut: 90, maxGenislik: y.w * 0.42${h} }`);
    await esit(o(0.06), o(0.06, ', hiza: "sol"'));
    await esit(o(0.94), o(0.94, ', hiza: "sag"'));
    await esit(o(0.3), o(0.3, ', hiza: "orta"'));
    assert.ok(Math.abs(await sol(o(0.06)) - 1920 * 0.06) < 1, 'sol kenar');
  }
  const o6 = '{ x: y.w * 0.06, y: 400, boyut: 90, maxGenislik: y.w * 0.42 }';
  for (const g of [m(o6), k(o6), m(o6.replace(' }', ', hiza: "orta" }'))]) {
    const e = { w: 1920, h: 1080, veri: { baslik: 'x' } };
    assert.deepEqual(await k7Ciz(ZEMIN7 + g, e), await k7Ciz(ZEMIN7 + g, { ...e, kabuk: K6 }), 'işaretsiz = k6');
  }
});

test('k7: işaret yokken kök adlar ve veri.k7 yok; işaretle temizlenip dondurulur', async () => {
  const oku = async (k7) => JSON.parse(yazilarP((await k7Ciz('c.fillText("@" + JSON.stringify([y.veri.k7 === undefined ? "yok" : y.veri.k7, typeof y.karakter, typeof y.grup, Object.isFrozen(y.veri.k7 || {}) && Object.isFrozen((y.veri.k7 || { veriler: [] }).veriler)]), 0, 0);', { veri: { baslik: 'x', k7 } }))[0])[0].slice(1));
  for (const kotu of [undefined, null, [], 'x', 1, { v: 2 }, { v: '1' }, {}]) assert.deepEqual((await oku(kotu)).slice(0, 3), ['yok', 'undefined', 'undefined'], JSON.stringify(kotu));
  const [b, ...ad] = await oku({ v: 1, kart: 'yokboyle', dil: 'de', fazla: { a: 1 } });
  assert.deepEqual([b, ...ad], [{ v: 1, kart: 'vr', dil: 'tr', veriler: [] }, 'function', 'function', true]);
  const K = { kaynak: 'istem', deger: 5, birim: '%', etiket: 'E' }, [s] = await oku({ v: 1, kart: 'ng', dil: 'en', veriler: [
    { ...K, id: 'a', birim: 'x'.repeat(99), etiket: 'y'.repeat(200) + '\n', donem: 'd'.repeat(99), kaynakAd: 'k'.repeat(99), yil: 2026.4, olgu: 7, ek: { z: 1 } },
    { ...K, id: 'a', deger: 9 }, { ...K, id: 'kötü id' }, { ...K, id: 'x'.repeat(33) }, { ...K, id: 'b', deger: '5' }, { ...K, id: 'c', deger: 1e16 }, { ...K, id: 'd', kaynak: 'uydurma' }, null, [K], { ...K, id: 'e', deger: -1e15, kaynak: 'hesap' }] });
  assert.deepEqual([s.kart, s.dil, s.veriler.map((v) => v.id)], ['ng', 'en', ['a', 'e']]);
  const a = s.veriler[0];
  assert.deepEqual([a.deger, a.birim.length, a.etiket.length, a.donem.length, a.kaynakAd.length, a.yil, 'olgu' in a, 'ek' in a], [5, 24, 90, 40, 60, '2026', false, false]);
  const [cok] = await oku({ v: 1, veriler: Array.from({ length: 60 }, (_, i) => ({ ...K, id: 'n' + i })) });
  assert.equal(cok.veriler.length, 24);
});

test('k7: en küçük yazı 34 px ve en ince çizgi 6 px yalnız işaretle (16:9\'da yazı 44 px)', async () => {
  const g = ZEMIN7 + 'c.fillStyle = y.palet.fg; c.strokeStyle = y.palet.fg; c.lineWidth = 1; c.strokeRect(200, 300, 400, 300); y.metin(c, "Küçük not", { x: y.w / 2, y: 800, boyut: 12, maxGenislik: 700 });';
  const olc = (ops) => { let lw = 1, c = null, y = null; for (const o of ops) { if (o[0] === '=lineWidth') lw = o[1]; if (o[0] === 'strokeRect' && o[1] === 200) c = lw; if (o[0] === 'fillText') y = o[o.length - 1] * ctm(o)[0]; } return { c, y }; };
  for (const [w, h, en] of [[1080, 1920, 34], [1080, 1080, 34], [1920, 1080, 44]]) {
    const v = olc((await k7Ciz(g, { w, h }))[0]), e = olc((await k7Ciz(g, { w, h, veri: { baslik: 'x' } }))[0]);
    assert.ok(v.y >= en && v.y < en + 1.5, w + 'x' + h + ' yazı ' + v.y); assert.ok(v.c >= 6, 'çizgi ' + v.c); assert.equal(e.c, 1, 'işaretsiz çizgi');
  }
});

test('k7: y.grup kare dışına taşarsa bütün olarak içeri kayar, büyükse küçülür; hareketi korunur, saklanmış grup yerinde kalır', async () => {
  const g = (x, w) => ZEMIN7 + 'y.grup(function (c) { c.fillStyle = y.palet.vurgu; c.fillRect(' + x + ', 600, ' + w + ', 300); c.fillRect(' + x + ' + 40, 560, 60, 40); });';
  const sol = async (x, w, t = [1, 3]) => (await k7Ciz(g(x, w), { t })).map((ops) => { const o = ops.filter((u) => u[0] === 'fillRect')[1]; const M = ctm(o); return [M[0] * o[1] + M[4], M[0] * (o[1] + o[3]) + M[4], M[0]]; });
  for (const [a, b, o] of await sol(800, 400)) { assert.ok(o === 1 && b <= 1080 && a >= 0 && Math.abs(b - a - 400) < 1, a + ' ' + b); }
  for (const [a, b, o] of await sol(-100, 1280)) { assert.ok(o < 1 && o >= 0.6 && a >= 0 && b <= 1080, a + ' ' + b + ' ' + o); }
  for (const [a] of await sol(1000, 400)) assert.ok(Math.abs(a - 1000) < 0.01, 'yarıdan çoğu dışarıda: dokunulmaz ' + a);
  for (const [a] of await sol(200, 400)) assert.ok(Math.abs(a - 200) < 0.01, 'sığan grup oynamaz');
  const h = await sol('(200 + t * 100)', 400, [0.5, 1, 2]); assert.ok(Math.abs(h[1][0] - h[0][0] - 50) < 0.5 && Math.abs(h[2][0] - h[1][0] - 100) < 0.5, JSON.stringify(h));
});

test('k7: tek kişi yana taşmaz, ayağı zeminde kalır', async () => {
  const g = ZEMIN7 + 'var k = y.karakter("ayse", { x: 1040, y: 1500, h: 900 }); c.fillText("@" + k.h, 0, 0);';
  const en = (ops) => Math.max(...ops.filter((o) => ['lineTo', 'moveTo'].includes(o[0])).map((o) => { const M = ctm(o); return M[0] * o[1] + M[2] * o[2] + M[4]; }));
  const ayak = (ops) => Math.max(...ops.filter((o) => ['lineTo', 'moveTo'].includes(o[0])).map((o) => { const M = ctm(o); return M[1] * o[1] + M[3] * o[2] + M[5]; }));
  const [a] = await k7Ciz(g), [b] = await k7Ciz(g.replace('x: 1040', 'x: 540'));
  assert.ok(en(a) > 800 && en(a) <= 1080, 'sağ uç ' + en(a)); assert.ok(Math.abs(ayak(a) - ayak(b)) < 0.01, 'ayak ' + ayak(a) + ' ' + ayak(b));
});

test('k7: boş baş, orta ve son atlanır; yazılı kare boş sayılmaz; işaretsiz sahne değişmez', async () => {
  const g = ZEMIN7 + 'if (t > 1 && t < 1.8 || t > 2.2 && t < 3.4) { c.fillStyle = y.palet.vurgu; c.fillRect(150, 400, 780, 900); }';
  const T = Array.from({ length: 80 }, (_, i) => i * 0.05), dolu = (L) => L.map((o) => o.some((u) => u[0] === 'fillRect' && u[1] === 150));
  assert.deepEqual(dolu(await k7Ciz(g, { t: T })).map((d, i) => d ? -1 : T[i]).filter((z) => z >= 0), [], 'boş kare kaldı');
  assert.ok(dolu(await k7Ciz(g, { t: T, veri: { baslik: 'x' } })).includes(false));
  const y = await k7Ciz(ZEMIN7 + 'c.fillStyle = y.palet.fg; c.font = "120px sans-serif"; if (t < 1.5) { c.fillText("Önce yazı", 200, 700); return; } c.fillRect(150, 400, 780, 900);', { t: [0.2, 1.4, 1.7] });
  assert.deepEqual(y.map((o) => yazilarP(o).length), [1, 1, 0], 'yalnız yazılı açılış korunur');
});

test('k7: kaynak satırı ve balon sahne boyunca aynı yerde durur (hareketli kişi)', async () => {
  const g = ZEMIN7 + 'var a = y.karakter("ayse", { x: 300 + t * 90, y: 1560, h: 800, poz: "yuruyor" }); y.balon("Bugün yetişir", a); y.buyukSayi("s", { x: 80, y: 220, w: 900, h: 420 });';
  const L = await k7Ciz(g, { t: [1, 1.5, 2, 2.5, 3, 3.9], veri: v5veriK7([['s', 68]]) });
  for (const re of [/^Kaynak/, /^Bugün/]) {
    const P = L.map((o) => { const u = o.find((z) => z[0] === 'fillText' && re.test(z[1])); assert.ok(u, re); const M = ctm(u); return [M[0] * u[2] + M[4], M[3] * u[3] + M[5]]; });
    for (const p of P) assert.ok(Math.abs(p[0] - P[0][0]) < 1 && Math.abs(p[1] - P[0][1]) < 1, re + ' ' + JSON.stringify(P));
  }
});

// --- inceleme bulguları (video3 F5) ---
const yer7 = (ops, re) => { const u = ops.find((z) => z[0] === 'fillText' && re.test(z[1])); assert.ok(u, 'yazı yok ' + re); const M = ctm(u); return [M[0] * u[2] + M[4], M[3] * u[3] + M[5]]; };
const boy7 = (ops, re) => { const u = ops.find((z) => z[0] === 'fillText' && re.test(z[1])); assert.ok(u, 'yazı yok ' + re); return u[u.length - 1] * ctm(u)[0]; };

test('k7: grup içindeki veri grupla birlikte kayar; kaynak satırı kayan verinin altında kalır', async () => {
  const g = (x) => ZEMIN7 + 'y.grup(function (c) { c.fillStyle = "#ffe08a"; c.fillRect(' + x + ', 500, 800, 900); y.halka("s", { x: ' + x + ' + 40, y: 600, w: 720, h: 760 }); });';
  const veri = v5veriK7([['s', 80]]), [a] = await k7Ciz(g(560), { t: [3.9], veri }), [b] = await k7Ciz(g(140), { t: [3.9], veri });
  const kart = (o) => { const u = o.find((z) => z[0] === 'fillRect' && z[3] === 800), M = ctm(u); return M[0] * u[1] + M[4]; };
  assert.ok(kart(a) < 560 && kart(a) + 800 <= 1080, 'kart kaydı ' + kart(a));
  for (const re of [/^%80/, /^Etiket s/]) assert.ok(Math.abs((yer7(a, re)[0] - kart(a)) - (yer7(b, re)[0] - kart(b))) < 1, re + ' kartla aynı uzaklıkta');
  const k = yer7(a, /^Kaynak/); assert.ok(k[1] > yer7(a, /^Etiket s/)[1] && k[0] > 0 && k[0] < 1080, 'kaynak ' + k);
});

test('k7: 360 px önizleme ile 1080 px dışa aktarma aynı yerleşimi verir (balon, grup, kaynak satırı)', async () => {
  const g = ZEMIN7 + 'var u = y.w / 1080, a; y.grup(function (c) { a = y.karakter("ayse", { x: 900 * u, y: 1560 * u, h: 800 * u, poz: "omuzsilk" }); }); y.balon("Bugün yetişir mi", a); y.buyukSayi("s", { x: 80 * u, y: 220 * u, w: 900 * u, h: 420 * u });';
  const veri = v5veriK7([['s', 68]]), t = [0.5, 2, 3.9], b = await k7Ciz(g, { t, veri }), k = await k7Ciz(g, { t, veri, w: 360, h: 640 });
  for (const re of [/^Bugün/, /^%68/, /^Kaynak/]) b.forEach((o, i) => { const p = yer7(o, re), q = yer7(k[i], re); assert.ok(Math.hypot(p[0] - q[0] * 3, p[1] - q[1] * 3) < 9, re + ' @' + t[i] + ' ' + p + ' / ' + q.map((z) => z * 3)); });
});

test('k7: tamama varmayan ilerleme veriyi yarım bırakmaz; tamama varan ilerleme olduğu gibi sürer', async () => {
  const veri = v5veriK7([['a', 40, 'adet'], ['b', 80, 'adet']]), enGenis = async (il, t) => { const [o] = await k7Ciz(ZEMIN7 + 'y.yaris(["a", "b"], { x: 80, y: 300, w: 900, h: 700, tur: "yatay", ilerleme: ' + il + ' });', { t: [t], veri });
    return Math.max(...o.filter((z) => z[0] === 'fillRect' && z[3] < 1000).map((z) => z[3])); };
  const tam = await enGenis('1', 3.9); assert.ok(tam > 200, 'çubuk ' + tam);
  assert.ok(Math.abs(await enGenis('0.25', 3.9) - tam) < 1, 'yarım çubuk');
  assert.ok(await enGenis('Math.min(1, t / 3)', 0.9) < tam * 0.8, 'sürülen giriş');
});

test('k7: kaynak türü dizge olmalı, yıl 1000–2999, kesilen metin yarım vekil bırakmaz', async () => {
  const K = { kaynak: 'istem', deger: 5, birim: '', etiket: 'E' };
  const [o] = await k7Ciz('c.fillText("@" + JSON.stringify(y.veri.k7.veriler), 0, 0);', { veri: { k7: { v: 1, veriler: [{ ...K, id: 'a', kaynak: ['olgu'] }, { ...K, id: 'b', yil: 3e9 }, { ...K, id: 'c', yil: 2026 }, { ...K, id: 'd', birim: 'x'.repeat(23) + '\u{1F600}' }] } } });
  const v = JSON.parse(yazilarP(o)[0].slice(1)); assert.deepEqual(v.map((z) => z.id), ['b', 'c', 'd']);
  assert.deepEqual([v[0].yil, v[1].yil, v[2].birim], ['', '2026', 'x'.repeat(23)]);
});

test('k7: hazırlık işlem bütçesini aşan ağır sahne plansız ama eksiksiz çizilir; tavan saate değil işlem sayısına bağlı', async () => {
  assert.match(SURUMLER[5].HTML, /HAZ_IS = 4e4/);
  const g = (n) => ZEMIN7 + 'c.fillStyle = y.palet.fg; for (var i = 0; i < ' + n + '; i++) c.fillRect((i % 50) * 20, 300 + Math.floor(i / 50) * 8, 12, 5); y.grup(function (c) { c.fillRect(800, 600, 400, 300); });';
  const bak = async (n) => { const [o] = await k7Ciz(g(n)), u = o.find((z) => z[0] === 'fillRect' && z[3] === 400), M = ctm(u); return [o.filter((z) => z[0] === 'fillRect' && z[3] === 12).length, M[4] + u[1]]; };
  const az = await bak(100), cok = await bak(2600);
  assert.equal(az[0], 100); assert.ok(az[1] <= 680, 'hafif sahnede grup kayar ' + az[1]); assert.deepEqual(cok, [2600, 800]);
});

test('k7: büyük tutar milyon ekiyle okunur, örnek veri işareti karede bir kez durur', async () => {
  const [o] = await k7Ciz(ZEMIN7 + 'y.buyukSayi("s", { x: 80, y: 300, w: 900, h: 600 });', { t: [3.9], veri: v5veriK7([['s', 2400000, '₺', 'örnek veri']]) });
  assert.ok(boy7(o, /2,4/) > boy7(o, /milyon/) * 1.6, 'ek rakamdan küçük'); assert.equal(o.filter((z) => z[0] === 'fillText' && /örnek veri/.test(z[1])).length, 1, 'işaret bir kez yazılır');
});

test('k7: seri ay adını dönemden sıraya koyar; sıralanamayan dönem büyük sayıya düşer', async () => {
  const ciz = async (D) => (await k7Ciz(ZEMIN7 + 'y.seri(["a", "b", "c"], { x: 80, y: 300, w: 900, h: 700 });', { t: [3.9], veri: v5veriK7(D.map((d, i) => ['abc'[i], 10 + i * 20, 'adet', d, { etiket: 'Sipariş' }])) }))[0];
  const o = await ciz(['Mart 2026', 'Ocak 2026', 'Şubat 2026']); assert.ok(yer7(o, /^Ocak/)[0] < yer7(o, /^Mart/)[0], 'Ocak solda');
  const g = await ciz(['Pazartesi', 'Salı', 'Çarşamba']); assert.ok(yer7(g, /^Pazartesi/)[0] < yer7(g, /^Çarşamba/)[0]);
  assert.ok(boy7(await ciz(['önce', 'sonra', 'belki']), /^(10|30|50)/) > 120, 'büyük sayı');
});

// --- kp1 v6 (video3 kp6): hazırlık kuralları yalnız veri.pro.kabuk 6 ile ---
const veri6 = (L, kart = 'vr') => ({ pro: { ...v5veriKp1(L, kart).pro, kabuk: 6 } });
const k6Ciz = (govde, sec = {}) => k7Ciz(ZEMIN7 + govde, { kabuk: KP1, veri: veri6([]), ...sec });
const cizgiUc = (ops, i) => Math.max(...ops.filter((o) => ['lineTo', 'moveTo'].includes(o[0])).map((o) => { const M = ctm(o); return i ? M[1] * o[1] + M[3] * o[2] + M[5] : M[0] * o[1] + M[2] * o[2] + M[4]; }));

test('kp1 v6: işaret yoksa, küçükse ya da sayı değilse grup, yazı ve çizgi eşikleri kapalı; 6 ile açık', async () => {
  const g = 'c.strokeStyle = y.palet.fg; c.lineWidth = 1; c.strokeRect(200, 300, 400, 300); c.fillText("@" + typeof y.grup, 0, 0);';
  const oku = async (pro) => { const [o] = await k6Ciz(g, { veri: { pro } }); let lw = 1, son = 0; for (const u of o) { if (u[0] === '=lineWidth') lw = u[1]; if (u[0] === 'strokeRect' && u[1] === 200) son = lw; } return [yazilarP(o)[0], son]; };
  for (const pro of [undefined, {}, { kabuk: 5 }, { kabuk: '6' }, { kabuk: null }, { kabuk: [6] }]) assert.deepEqual(await oku(pro), ['@undefined', 1], JSON.stringify(pro));
  for (const pro of [{ kabuk: 6 }, { kabuk: 7 }]) { const [a, lw] = await oku(pro); assert.equal(a, '@function'); assert.ok(lw >= 6, 'çizgi ' + lw); }
});

test('kp1 v6: kaynak satırı ve balon sahne boyunca yerinde durur; 360 px önizleme 1080 px ile aynı yerleşir', async () => {
  const g = 'var u = y.w / 1080, a = y.karakter("ayse", { x: (300 + t * 90) * u, y: 1560 * u, h: 800 * u, poz: "yuruyor" }); y.balon("Bugün yetişir", a); y.buyukSayi("s", { x: 80 * u, y: 220 * u, w: 900 * u, h: 420 * u });';
  const o = { t: [1, 1.5, 2, 3, 3.9], veri: veri6([['s', 68]]) }, L = await k6Ciz(g, o), P = await k6Ciz(g, { ...o, w: 360, h: 640 });
  for (const re of [/^Kaynak/, /^Bugün/]) L.forEach((ops, i) => {
    const p = yer7(ops, re), b = yer7(L[0], re), q = yer7(P[i], re);
    assert.ok(Math.hypot(p[0] - b[0], p[1] - b[1]) < 1.5, re + ' sabit ' + p + ' / ' + b);
    assert.ok(Math.hypot(p[0] - q[0] * 3, p[1] - q[1] * 3) < 9, re + ' önizleme');
  });
});

test('kp1 v6: boş açılış, ara ve son atlanır; işaretsiz sahnede zaman aynı kalır', async () => {
  const g = 'if (t > 1 && t < 1.8 || t > 2.2 && t < 3.4) { c.fillStyle = y.palet.vurgu; c.fillRect(150, 400, 780, 900); }';
  const T = Array.from({ length: 40 }, (_, i) => i * 0.1), dolu = (L) => L.map((o) => o.some((u) => u[0] === 'fillRect' && u[1] === 150));
  assert.deepEqual(dolu(await k6Ciz(g, { t: T })).filter((d) => !d).length, 0);
  assert.deepEqual(dolu(await k6Ciz(g, { t: T, veri: v5veriKp1([]) })), T.map((z) => z > 1 && z < 1.8 || z > 2.2 && z < 3.4));
});

test('kp1 v6: tek kişi yana taşmaz ve ayağı zeminde kalır; grup bütün olarak içeri kayar', async () => {
  const k = (x) => 'y.karakter("ayse", { x: ' + x + ', y: 1500, h: 900 });', [a] = await k6Ciz(k(1040)), [b] = await k6Ciz(k(540));
  assert.ok(cizgiUc(a, 0) > 800 && cizgiUc(a, 0) <= 1080, 'sağ uç ' + cizgiUc(a, 0)); assert.ok(Math.abs(cizgiUc(a, 1) - cizgiUc(b, 1)) < 0.01);
  const [o] = await k6Ciz('y.grup(function (c) { c.fillStyle = y.palet.vurgu; c.fillRect(800, 600, 400, 300); });'), u = o.find((z) => z[0] === 'fillRect' && z[3] === 400), M = ctm(u);
  assert.ok(M[4] + 1200 <= 1080.01, 'grup ' + (M[4] + 1200));
});

test('kp1 v6: kare girişi sahneyi boş bekletmez (sira en çok 0,15 sn arayla); v5 işaretinde istenen saniye geçerli', async () => {
  const g = 'y.kareler(2, { baslik: ["Beklenti", "Gerçek"], sira: [0, 0.9] }, function (k, i) { c.fillStyle = y.palet.vurgu; c.fillRect(k.cx, k.guvenli.y + 200, 77, 50); });';
  const n = async (veri, t) => { const [o] = await k6Ciz(g, { veri, t: [t] }); return o.filter((u) => u[0] === 'fillRect' && u[3] === 77).length; };
  assert.equal(await n(veri6([]), 0.3), 2, 'iki kare 0,3 sn içinde girer'); assert.equal(await n(v5veriKp1([]), 0.3), 1);
});

test('kp1 v6: tabure: false oturan kişinin taburesini çizmez, kişinin yeri değişmez', async () => {
  const g = (ek) => 'var k = y.karakter("ayse", { x: 540, y: 1500, h: 900, poz: "oturuyor"' + ek + ' }); c.fillText("@" + JSON.stringify([k.x, k.y, k.bas, k.r]), 0, 0);';
  const [a] = await k6Ciz(g('')), [b] = await k6Ciz(g(', tabure: false')), [d] = await k6Ciz(g(', tabure: 0'));
  assert.equal(yazilarP(a)[0], yazilarP(b)[0]); assert.ok(b.length < a.length, 'tabure çizimi düşer'); assert.equal(d.length, a.length, 'yalnız false kapatır');
});

test('kp1 v6: büyük tutar milyon ekiyle okunur, tamama varmayan ilerleme veriyi yarım bırakmaz, seri ay adından sıralanır', async () => {
  const [o] = await k6Ciz('y.buyukSayi("s", { x: 80, y: 300, w: 900, h: 600 });', { t: [3.9], veri: veri6([['s', 2400000, '₺', 'örnek veri']]) });
  assert.ok(boy7(o, /2,4/) > boy7(o, /milyon/) * 1.6); assert.equal(o.filter((z) => z[0] === 'fillText' && /örnek veri/.test(z[1])).length, 1);
  const cubuk = async (il) => { const [p] = await k6Ciz('y.yaris(["a", "b"], { x: 80, y: 300, w: 900, h: 700, tur: "yatay", ilerleme: ' + il + ' });', { t: [3.9], veri: veri6([['a', 40, 'adet'], ['b', 80, 'adet']]) }); return Math.max(...p.filter((z) => z[0] === 'fillRect' && z[3] < 1000).map((z) => z[3])); };
  assert.ok(Math.abs(await cubuk('0.25') - await cubuk('1')) < 1, 'yarım çubuk');
  const [s] = await k6Ciz('y.seri(["a", "b", "c"], { x: 80, y: 300, w: 900, h: 700 });', { t: [3.9], veri: veri6(['Mart 2026', 'Ocak 2026', 'Şubat 2026'].map((d, i) => ['abc'[i], 10 + i * 20, 'adet', d, { etiket: 'Sipariş' }])) });
  assert.ok(yer7(s, /^Ocak/)[0] < yer7(s, /^Mart/)[0]);
});

test('kp1 v6: kişinin kolu veri yazısının kutusunda kesilmez; sahnenin kendi çizgisi kesilmeye devam eder', async () => {
  const yaz = 'y.buyukSayi("s", { x: 80, y: 700, w: 900, h: 500 });', veri = veri6([['s', 68]]), al = { t: [3.9], veri };
  const kisi = 'y.karakter("ayse", { x: 540, y: 1560, h: 1000 });', cizgi = 'c.strokeStyle = y.palet.vurgu; c.lineWidth = 20; c.beginPath(); c.moveTo(100, 600); c.lineTo(980, 1300); c.stroke();';
  const [a] = await k6Ciz(kisi + yaz, al), [b] = await k6Ciz(cizgi + yaz, al), [c] = await k6Ciz(kisi + yaz, { t: [3.9], veri: v5veriKp1([['s', 68]]) });
  assert.equal(eoKlip(a), 0, 'kişi kesilmez'); assert.ok(eoKlip(b) > 0, 'çizgi yazının altında kesilir (çözücü çalışıyor)'); assert.ok(eoKlip(c) > 0, 'işaretsiz sahnede eski davranış');
});

test('kp1 v6: karşılaştırmanın ilk karesi t=0 anında dolu, işaretsiz sahnede girişle gelir', async () => {
  const g = 'y.kareler(2, { baslik: ["Beklenti", "Gerçek"], sira: [0, 0.15] }, function (k, i) { c.fillStyle = y.palet.vurgu; c.fillRect(k.cx, k.guvenli.y + 200, 77, 50); });';
  const n = async (veri) => { const [o] = await k6Ciz(g, { veri, t: [0] }); return o.filter((u) => u[0] === 'fillRect' && u[3] === 77).length; };
  assert.equal(await n(veri6([])), 1); assert.equal(await n(v5veriKp1([])), 0);
});

test('kp1 v6: çubukla yarışamayan sayılar (eksi değer, farklı ölçü) alt alta yazılır, hiçbiri düşmez', async () => {
  for (const L of [[['a', -12, '%'], ['b', 30, '%']], [['a', 40, 'adet'], ['b', 65, '%']]]) {
    const [o] = await k6Ciz('y.yaris(["a", "b"], { x: 80, y: 300, w: 900, h: 1000 });', { t: [3.9], veri: veri6(L) });
    const a = yer7(o, new RegExp(String(Math.abs(L[0][1])))), b = yer7(o, new RegExp(String(L[1][1])));
    assert.ok(a && b && b[1] - a[1] > 200, 'alt alta ' + a + ' / ' + b);
  }
});

test('kp1 v6: rol adlı kişinin (musteri, garson) saçı ve aksesuarı işaretsiz sahnede v5 kimliğinde kalır, işaretle adın tamamından gelir', () => {
  const src = fs.readFileSync(path.join(KOK, '..', 'public', 'kp1.html'), 'utf8');
  const al = (bas, son) => { const i = src.indexOf(bas); assert.ok(i > 0, bas); return src.slice(i, src.indexOf(son, i) + son.length); };
  const kod = [al('  var KARAKTER = [', '];'), al('  function ozet(s) {', '\n  }'), al('  function mulberry32(', '\n  }'), al('  function kimNo(kim) {', '\n  }'), al('  function kisiKimlik(kim) {', '\n  }')].join('\n');
  const kimlik = (acik) => new Function('acik', 'var _Math = Math, proje = { tohum: 42 }, KR = { acik: acik }, sayi = Number.isFinite, KARAKTER_NO = Object.create(null), KIYAFET_AD = [0, 1, 2, 3, 4, 5], SAC_AD = '
    + al("SAC_AD = [", ']').slice(9) + ';' + kod + '\nKARAKTER.forEach(function (k, i) { KARAKTER_NO[k[0]] = i; }); return { k: kisiKimlik, T: KARAKTER, no: kimNo };')(acik);
  const eski = kimlik(false), yeni = kimlik(true), ROL = ['musteri', 'garson', 'usta', 'kurye', 'misafir', 'asci', 'sahip', 'satici', 'ekip', 'uye', 'rehber', 'mimar'];
  for (const r of ROL) { const e = eski.k(r), T = eski.T[eski.no(r)], y = yeni.k(r); assert.deepEqual([e.bicim, e.aks], [T[3], T[5]], r + ' v5 görünüşü'); assert.deepEqual({ ...y, bicim: 0, aks: 0 }, { ...e, bicim: 0, aks: 0 }, r + ' gerisi aynı'); }
  assert.ok(ROL.some((r) => yeni.k(r).bicim !== eski.k(r).bicim), 'işaretli sahnede ayrışır');
  assert.ok(ROL.filter((r) => yeni.k(r).bicim === 'kel').length <= 2, 'kel seyrek');
  assert.deepEqual(yeni.k('ada'), eski.k('ada'), 'adlı kişi iki sürümde aynı');
});
