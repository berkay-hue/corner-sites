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
const SURUMLER = ['k2', 'k3'].map((ad) => {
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

  function kabuk({ denetimsiz = false, kaynak = KAYNAK } = {}) {
    let src = kaynak;
    if (denetimsiz) {
      assert.ok(src.includes(STATIK_SATIR), 'statik denetim satırı bulunamadı');
      src = src.replace(STATIK_SATIR, '');
    }
    const ctx = vm.createContext({});
    vm.runInContext(ONSOZ, ctx);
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
      kare(n, id, t = 1, w = 540, h = 960) {
        gonder({ v: 1, tur: 'kare', n, id, t, w, h });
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
const [K2, K3] = SURUMLER.map(grup);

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
  assert.ok(SURUMLER[1].HTML.includes('Tabler') && SURUMLER[1].HTML.includes('MIT'), 'Tabler MIT lisans notu');
});
