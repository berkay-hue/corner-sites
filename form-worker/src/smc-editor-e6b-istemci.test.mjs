// node --test src/smc-editor-e6b-istemci.test.mjs — Editör E6b (görsel zaman çizelgesi) istemci testleri.
// Saf geometri (editor-cizelge.js): izDuzen, pxSn/snPx, izKonum/izZaman, yapis, kirpTutamak, olcekSigdir/olcekSinirla, cokluSil;
// 10 dk kurguda 0,1 sn hassasiyet; "Cut" senaryosu. editor.js: iptal edilebilir yükleme (sahte XHR + sahte varlik.js).
// editor-iz.js: yasaklar, window = module.exports, TR/EN M eşliği, metin yardımcıları, seçim, sıra hesabı. Sayfa betik sırası, CSS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const C = req(fileURLToPath(new URL('assets/editor-cizelge.js', kok)));
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const I = req(fileURLToPath(new URL('assets/editor-iz.js', kok)));
const IZ_SRC = oku('assets/editor-iz.js');
const IZ_KOD = IZ_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const CSS = oku('assets/editor-e6.css');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

const v = (bas, bit, ek) => Object.assign({ kaynak: 'varlik:1', tur: 'video', bas, bit, sure: 60 }, ek || {});
const g = (bit) => ({ kaynak: 'varlik:2', tur: 'gorsel', bas: 0, bit });

/* ---------- geometri ---------- */
test('E6b pxSn / snPx: ters işlem, geçersiz girişte 0', () => {
  assert.equal(C.snPx(2.5, 40), 100);
  assert.equal(C.pxSn(100, 40), 2.5);
  for (const o of [0, -1, NaN, Infinity, '40', null]) {
    assert.equal(C.snPx(1, o), 0);
    assert.equal(C.pxSn(1, o), 0);
  }
  assert.equal(C.snPx(NaN, 40), 0);
  assert.equal(C.pxSn('x', 40), 0);
});

test('E6b izDuzen: genişlik süreyle orantılı, en dar blok 24 px, x birikimli, bas çizelge saniyesi', () => {
  const kl = [v(0, 4), v(10, 10.1), g(3)];
  const d = C.izDuzen(kl, 40);
  assert.equal(d.length, 3);
  assert.deepEqual(d[0], { x: 0, w: 160, bas: 0, sure: 4 });
  // 0,1 sn * 40 = 4 px < 24 -> en dar blok kuralı
  assert.equal(d[1].w, C.IZ.EN_KUCUK);
  assert.equal(d[1].x, 160);
  assert.equal(d[1].bas, 4);
  assert.equal(d[2].x, 184);
  assert.equal(d[2].w, 120);
  assert.equal(d[2].bas, 4.1);
  assert.equal(C.izGenislik(d), 304);
  // orantı ±1 px (en dar kural dışı)
  for (const b of d) if (b.sure * 40 >= 24) assert.ok(Math.abs(b.w - b.sure * 40) <= 1);
  // enKucukPx elle; geçersiz ölçek 1 px/sn
  assert.equal(C.izDuzen(kl, 40, 0)[1].w, 4);
  assert.equal(C.izDuzen([v(0, 2)], 0, 0)[0].w, 2);
  assert.deepEqual(C.izDuzen(null, 40), []);
  assert.equal(C.izGenislik([]), 0);
  assert.equal(C.izGenislik(null), 0);
});

test('E6b izKonum / izZaman: ters, uçlar, en dar blok içinde doğrusal', () => {
  const d = C.izDuzen([v(0, 4), v(10, 10.1), g(3)], 40);
  assert.equal(C.izKonum(d, 0), 0);
  assert.equal(C.izKonum(d, 2), 80);
  assert.equal(C.izKonum(d, 4), 160);
  assert.ok(Math.abs(C.izKonum(d, 4.05) - 172) < 1e-9); // en dar bloğun ortası
  assert.equal(C.izKonum(d, 999), 304); // sondan sonrası son kenar
  assert.equal(C.izKonum(d, -1), 0);
  assert.equal(C.izKonum([], 3), 0);
  assert.equal(C.izKonum(d, NaN), 0);
  assert.equal(C.izZaman(d, 80), 2);
  assert.equal(C.izZaman(d, 172), 4.05);
  assert.equal(C.izZaman(d, 9999), 7.1);
  assert.equal(C.izZaman(d, -5), 0);
  assert.equal(C.izZaman(null, 10), 0);
  for (const t of [0.5, 1.25, 3.9, 5, 6.6]) assert.equal(C.izZaman(d, C.izKonum(d, t)), t);
});

test('E6b 10 dk kurgu: IZ.MAX ölçekte 0,1 sn = 20 px, tutamak 0,1 sn hassasiyetle konumlanır', () => {
  const kl = [];
  for (let i = 0; i < 10; i++) kl.push(v(0, 60));
  assert.equal(C.toplamSure(kl), 600);
  const o = C.IZ.MAX;
  assert.equal(C.snPx(0.1, o), 20);
  const d = C.izDuzen(kl, o);
  assert.equal(C.izGenislik(d), 600 * o);
  for (let t = 0; t <= 600; t += 37.3) {
    const r = Math.round(t * 10) / 10;
    assert.equal(C.izZaman(d, C.izKonum(d, r)), r);
  }
  // sığdırma: 10 dk, 1000 px -> en az IZ.MIN
  assert.equal(C.olcekSigdir(600, 1000), Math.max(C.IZ.MIN, 1000 / 600));
});

test('E6b yapis: eşik içinde en yakın hedef, dışında t, eşitlikte önce gelen, geçersizde t', () => {
  assert.equal(C.yapis(4.95, [0, 5, 10], 0.2), 5);
  assert.equal(C.yapis(4.5, [0, 5, 10], 0.2), 4.5);
  assert.equal(C.yapis(5, [4.9, 5.1], 0.2), 4.9);
  assert.equal(C.yapis(5.04, [5.1, 5], 0.2), 5);
  assert.equal(C.yapis(3, [NaN, 'x', 3.1], 0.2), 3.1);
  assert.equal(C.yapis(3, [3.1], 0), 3);
  assert.equal(C.yapis(3, null, 0.2), 3);
  assert.ok(Number.isNaN(C.yapis(NaN, [1], 1)));
  // 8 px mıknatıs, 40 px/sn -> 0,2 sn
  assert.equal(C.yapis(2.15, [2], C.pxSn(C.IZ.YAPIS_PX, 40)), 2);
});

test('E6b kirpTutamak: video bas/bit sınırları, kaynak süresi, görsel, geçersiz giriş', () => {
  const k = v(2, 8, { sure: 10 });
  assert.deepEqual(C.kirpTutamak(k, 'bas', 3.5), { bas: 3.5, bit: 8 });
  assert.deepEqual(C.kirpTutamak(k, 'bas', -2), { bas: 0, bit: 8 });
  assert.deepEqual(C.kirpTutamak(k, 'bas', 9), { bas: 7.9, bit: 8 });
  assert.deepEqual(C.kirpTutamak(k, 'bit', 9.5), { bas: 2, bit: 9.5 });
  assert.deepEqual(C.kirpTutamak(k, 'bit', 50), { bas: 2, bit: 10 });
  assert.deepEqual(C.kirpTutamak(k, 'bit', 1), { bas: 2, bit: 2.1 });
  assert.deepEqual(C.kirpTutamak(k, 'bit', 50, 12), { bas: 2, bit: 12 });
  assert.deepEqual(C.kirpTutamak({ kaynak: 'varlik:1', tur: 'video', bas: 0, bit: 5 }, 'bit', 500), { bas: 0, bit: 500 });
  assert.deepEqual(C.kirpTutamak(g(3), 'bit', 7.25), { bas: 0, bit: 7.25 });
  assert.deepEqual(C.kirpTutamak(g(3), 'bit', 0), { bas: 0, bit: 0.1 });
  assert.deepEqual(C.kirpTutamak(g(3), 'bit', 900), { bas: 0, bit: 60 });
  assert.deepEqual(C.kirpTutamak(g(3), 'bas', 1), { bas: 0, bit: 3 });
  assert.deepEqual(C.kirpTutamak(k, 'orta', 4), { bas: 2, bit: 8 });
  assert.deepEqual(C.kirpTutamak(k, 'bas', NaN), { bas: 2, bit: 8 });
  assert.deepEqual(C.kirpTutamak(null, 'bas', 1), { bas: 0, bit: 0 });
  // 3 ondalık
  assert.deepEqual(C.kirpTutamak(k, 'bas', 3.123456), { bas: 3.123, bit: 8 });
});

test('E6b olcekSigdir / olcekSinirla', () => {
  assert.equal(C.olcekSigdir(10, 400), 40);
  assert.equal(C.olcekSigdir(0.1, 400), C.IZ.MAX);
  assert.equal(C.olcekSigdir(100000, 400), C.IZ.MIN);
  for (const [t, w] of [[0, 400], [10, 0], [NaN, 400], [10, -1], [null, null]]) assert.equal(C.olcekSigdir(t, w), 40);
  assert.equal(C.olcekSinirla(1000), C.IZ.MAX);
  assert.equal(C.olcekSinirla(0), C.IZ.MIN);
  assert.equal(C.olcekSinirla(NaN), C.IZ.MIN);
  assert.equal(C.olcekSinirla(33), 33);
});

test('E6b cokluSil: sırasız/tekrarlı indeks, geçersizler atlanır, hiçbiri yoksa aynı dizi', () => {
  const kl = [v(0, 1), v(0, 2), v(0, 3), v(0, 4)];
  const y = C.cokluSil(kl, [2, 0, 2, 9, -1, 1.5]);
  assert.deepEqual(y.map((k) => k.bit), [2, 4]);
  assert.equal(kl.length, 4, 'girdi değişmez');
  assert.equal(C.cokluSil(kl, []), kl);
  assert.equal(C.cokluSil(kl, [7, 'a']), kl);
  assert.equal(C.cokluSil(kl, null), kl);
  assert.equal(C.cokluSil(null, [0]), null);
  assert.deepEqual(C.cokluSil(kl, [0, 1, 2, 3]), []);
});

test('E6b "Cut" senaryosu: 20 sn klip, 5 ve 12 sn\'de böl, ortayı sil -> 13 sn', () => {
  let kl = [v(0, 20, { sure: 20 })];
  kl = C.bol(kl, 5);
  kl = C.bol(kl, 12);
  assert.equal(kl.length, 3);
  assert.deepEqual(kl.map((k) => [k.bas, k.bit]), [[0, 5], [5, 12], [12, 20]]);
  kl = C.cokluSil(kl, [1]);
  assert.equal(C.toplamSure(kl), 13);
  const d = C.izDuzen(kl, 10);
  assert.deepEqual(d.map((b) => [b.x, b.w, b.bas]), [[0, 50, 0], [50, 80, 5]]);
});

/* ---------- editor.js: iptal edilebilir yükleme ---------- */
function sahteV(kayit) {
  return {
    hazirla: async (f) => { kayit.push('hazirla'); return { tur: 'video', mime: 'video/mp4', govde: { size: 10 }, sure: 4.04, en: 1080, boy: 1920 }; },
    olustur: async (g) => { kayit.push(['olustur', g]); return { ok: true, id: 42 }; },
    sil: async (id) => { kayit.push(['sil', id]); return { _s: 200 }; },
    kucukPut: async () => ({ _s: 200 }),
  };
}
function sahteXhrSinif(kayit, davranis) {
  return class {
    constructor() { this.upload = {}; this.status = 0; this.responseText = ''; kayit.push(['xhr']); sahteXhrSinif.son = this; }
    open(m, u) { kayit.push(['open', m, u]); }
    setRequestHeader(k, d) { kayit.push(['baslik', k, d]); }
    send() { kayit.push(['send']); if (davranis === 'basari') queueMicrotask(() => { this.status = 200; this.responseText = '{"ok":true}'; this.onload(); }); }
    abort() { kayit.push(['abort']); queueMicrotask(() => this.onabort && this.onabort()); }
  };
}
const bekle = () => new Promise((r) => setTimeout(r, 5));

test('E6b yukleKur: PUT sırasında iptal XHR abort eder, satır V.sil ile kalkar', async () => {
  const kayit = [];
  const X = sahteXhrSinif(kayit, 'askida');
  const yukle = E.yukleKur({ V: sahteV(kayit), xhr: () => new X(), taban: () => 'https://api.ornek', jeton: () => 'j1' });
  assert.equal(typeof yukle, 'function');
  const adimlar = [];
  const r = yukle({ name: 'a.mp4' }, (a) => adimlar.push(a));
  await bekle();
  assert.ok(kayit.some((k) => k[0] === 'open' && k[1] === 'PUT' && k[2] === 'https://api.ornek/app/varlik/42/dosya'));
  assert.ok(kayit.some((k) => k[0] === 'baslik' && k[1] === 'Authorization' && k[2] === 'Bearer j1'));
  assert.equal(r.iptal(), true);
  assert.equal(r.iptal(), false, 'ikinci iptal yok sayılır');
  const s = await r.p;
  assert.deepEqual(s, { ok: false, iptal: true, id: 42, kaldirildi: true });
  assert.ok(kayit.some((k) => k[0] === 'abort'));
  assert.ok(kayit.some((k) => k[0] === 'sil' && k[1] === 42));
  assert.deepEqual(adimlar.slice(0, 2), ['hazirlik', 'dosya']);
});

test('E6b yukleKur: başarıdan sonra iptal false; hazırlıkta iptal satır açmaz', async () => {
  const kayit = [];
  const X = sahteXhrSinif(kayit, 'basari');
  const yukle = E.yukleKur({ V: sahteV(kayit), xhr: () => new X(), taban: () => 'https://api.ornek', jeton: () => null });
  const r = yukle({ name: 'a.mp4' });
  const s = await r.p;
  assert.deepEqual(s, { ok: true, id: 42, kucuk: false });
  assert.equal(r.iptal(), false);
  assert.ok(!kayit.some((k) => k[0] === 'sil'));
  assert.ok(!kayit.some((k) => k[0] === 'baslik' && k[1] === 'Authorization'));

  const k2 = [];
  const y2 = E.yukleKur({ V: sahteV(k2), xhr: () => new (sahteXhrSinif(k2, 'basari'))(), taban: () => 'https://api.ornek' });
  const r2 = y2({ name: 'b.mp4' });
  assert.equal(r2.iptal(), true);
  assert.deepEqual(await r2.p, { ok: false, iptal: true });
  assert.ok(!k2.some((k) => k[0] === 'olustur'), 'iptalden sonra satır açılmaz');
});

test('E6b yukleKur: önkoşul yoksa null (çağıran V.yukle\'ye düşer); taban yoksa ağ hatası', async () => {
  assert.equal(E.yukleKur(null), null);
  assert.equal(E.yukleKur({ V: null, xhr: () => ({}) }), null);
  assert.equal(E.yukleKur({ V: { hazirla() {}, olustur() {} }, xhr: () => ({}) }), null);
  assert.equal(E.yukleKur({ V: sahteV([]) }), null);
  const kayit = [];
  const y = E.yukleKur({ V: sahteV(kayit), xhr: () => new (sahteXhrSinif(kayit, 'basari'))(), taban: () => '' });
  const s = await y({ name: 'c.mp4' }).p;
  assert.equal(s.ok, false);
  assert.equal(s.hata.error, 'network');
  assert.ok(kayit.some((k) => k[0] === 'sil'), 'açılmış satır kaldırılır');
  assert.equal(E.yukleXhr(null), null);
  assert.equal(E.yukleXhr({}), null);
});

test('E6b yukleGovde: ad temizliği, svg->png, en/boy/süre sınırları', () => {
  const h = { tur: 'gorsel', mime: 'image/png', govde: { size: 99 }, en: 25000, boy: 1080.4 };
  assert.deepEqual(E.yukleGovde(h, { name: ' logo\u0007  son.SVG ' }), { tur: 'gorsel', mime: 'image/png', boyut: 99, ad: 'logo son.png', boy: 1080 });
  const g2 = E.yukleGovde({ tur: 'video', mime: 'video/mp4', govde: { size: 5 }, sure: 4.04 }, { name: 'x'.repeat(300) });
  assert.equal(g2.ad.length, 120);
  assert.equal(g2.sure, 4);
  assert.equal(E.yukleGovde({ tur: 'video', mime: 'video/mp4', govde: { size: 5 } }, null).ad, undefined);
});

/* ---------- editor-iz.js ---------- */
test('E6b editor-iz.js: yasaklı yapı yok', () => {
  for (const y of [/\binnerHTML\b/, /\bouterHTML\b/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/, /new Function/,
    /setTimeout\(\s*['"`]/, /\b(confirm|alert|prompt)\s*\(/, /\.style\.cssText/, /\bfetch\s*\(/, /XMLHttpRequest/,
    /localStorage|sessionStorage/]) assert.ok(!y.test(IZ_KOD), 'yasak: ' + y);
  // satır içi stil yalnız --değişken
  const st = IZ_KOD.match(/\.style\.[a-zA-Z]+/g) || [];
  for (const s of st) assert.ok(s === '.style.setProperty' || s === '.style.removeProperty', 'stil: ' + s);
  for (const m of IZ_KOD.matchAll(/setProperty\('([^']+)'/g)) assert.match(m[1], /^--iz-/);
  assert.ok(IZ_SRC.startsWith('/* editor-iz.js?v=f1'));
});

test('E6b editor-iz.js: window.smcEditorIz anahtarları module.exports ile aynı; C yoksa kur null', () => {
  const pencere = {};
  vm.runInNewContext(IZ_SRC, { window: pencere });
  assert.deepEqual(Object.keys(pencere.smcEditorIz).sort(), Object.keys(I).sort());
  assert.equal(I.kur(null, {}), null);
  assert.equal(I.kur({ createElement() {} }, {}), null);
  assert.equal(I.kur({ createElement() {} }, { C: {} }), null);
});

test('E6b editor-iz.js: TR/EN M anahtarları eş, boş metin yok', () => {
  const tr = Object.keys(I.M.tr).sort(), en = Object.keys(I.M.en).sort();
  assert.deepEqual(tr, en);
  for (const d of ['tr', 'en']) for (const k of tr) assert.ok(String(I.M[d][k]).trim(), d + '.' + k);
  assert.equal(I.metin('en', 'sec_n', { n: 3 }), '3 clips selected');
  assert.equal(I.metin('tr', 'sec_n', { n: 3 }), '3 klip seçili');
  assert.equal(I.metin('xx', 'iz'), 'Zaman çizelgesi');
  assert.equal(I.metin('tr', 'yok_boyle'), 'yok_boyle');
});

test('E6b editor-iz.js: sayı/süre/etiket metinleri', () => {
  assert.equal(I.sayiMetin(7.6, 'tr'), '7,6');
  assert.equal(I.sayiMetin(7.6, 'en'), '7.6');
  assert.equal(I.sayiMetin(NaN, 'tr'), '0,0');
  assert.equal(I.sureMetin(3, 'tr'), '3,0 sn');
  assert.equal(I.sureMetin(3, 'en'), '3.0 s');
  assert.equal(I.blokEtiket(1, 7.6, 'tr', false), '2 · 7,6 sn');
  assert.equal(I.blokEtiket(1, 7.6, 'tr', true), '2');
  assert.equal(I.etiketKisalt('Sahne 3 — Ürün yakın çekim', 8), 'Sahne 3…');
  assert.equal(I.etiketKisalt('  kısa  ', 8), 'kısa');
  assert.equal(I.etiketKisalt(null, 8), '');
  assert.equal(I.etiketKisalt('çğüşöı', 0), 'ç…');
  const a = I.blokAria({ i: 0, n: 3, tur: 'gorsel', bas: 4, sure: 3, dil: 'en', etiket: 'Scene 2', uyari: 'Too long' });
  assert.equal(a, 'Clip 1 of 3, image, starts 4.0, 3.0 seconds, Scene 2. Too long');
  assert.equal(I.blokAria({ i: 1, n: 2, tur: 'video', bas: 1.5, sure: 2 }), 'Klip 2 / 2, video, başlangıç 1,5, 2,0 saniye');
  assert.equal(I.tutMetin('bit', 4.25, 'tr'), 'Bitiş 4,3 saniye');
  assert.equal(I.tutMetin('sure', 3, 'en'), 'Duration 3.0 seconds');
  assert.match(I.balonMetin(1, 3.5, 'en', C), /\(2\.5 s\)$/);
  assert.equal(I.cetvelAdim(200), 0.5);
  assert.equal(I.cetvelAdim(40), 2);
  assert.equal(I.cetvelAdim(0), 600);
  assert.equal(I.cetvelAdim(0.01), 600);
});

test('E6b editor-iz.js: seçim (tek / ekle / aralık), boş kalmaz', () => {
  assert.deepEqual(I.secimGuncelle([], 2, 'tek', null, 5), [2]);
  assert.deepEqual(I.secimGuncelle([1], 3, 'ekle', null, 5), [1, 3]);
  assert.deepEqual(I.secimGuncelle([1, 3], 3, 'ekle', null, 5), [1]);
  assert.deepEqual(I.secimGuncelle([3], 3, 'ekle', null, 5), [3], 'son seçili çıkarılamaz');
  assert.deepEqual(I.secimGuncelle([1], 4, 'aralik', 1, 5), [1, 2, 3, 4]);
  assert.deepEqual(I.secimGuncelle([3], 0, 'aralik', 3, 5), [0, 1, 2, 3]);
  assert.deepEqual(I.secimGuncelle([4, 1, 1, 9], 99, 'tek', null, 5), [1, 4], 'geçersiz i: eski seçim süzülür');
  assert.deepEqual(I.secimGuncelle(null, -1, 'tek', null, 5), []);
});

test('E6b editor-iz.js: bırakma sırası ve taşıma hedefi blok ortasına göre', () => {
  const d = C.izDuzen([v(0, 4), v(0, 2), v(0, 4)], 10); // x: 0/40/60, w: 40/24/40
  assert.equal(I.araSira(d, 0), 0);
  assert.equal(I.araSira(d, 25), 1);
  assert.equal(I.araSira(d, 75), 2);
  assert.equal(I.araSira(d, 500), 3);
  assert.equal(I.araSira(null, 10), 0);
  assert.equal(I.tasimaHedef(d, 500, 0), 2);
  assert.equal(I.tasimaHedef(d, 0, 2), 0);
  assert.equal(I.tasimaHedef(d, 45, 1), 1);
});

/* ---------- sayfa ve CSS ---------- */
test('E6b betik sırası iki sayfada: editor-cizelge < editor-iz < editor.js, iz defer ve tek', () => {
  for (const [dil, s] of Object.entries(SAYFA)) {
    const a = s.indexOf('/assets/editor-cizelge.js?v=f7'), b = s.indexOf('/assets/editor-iz.js?v=f1'), c = s.indexOf('/assets/editor.js?v=f30');
    assert.ok(a > 0 && b > a && c > b, dil + ' sıra');
    assert.equal(s.split('/assets/editor-iz.js').length, 2, dil + ' tek etiket');
    assert.ok(s.includes('<script src="/assets/editor-iz.js?v=f1" defer></script>'), dil + ' defer');
    assert.ok(b < s.indexOf('</head>'), dil + ' head içinde');
    assert.ok(s.includes('/assets/editor-e6.css?v=f6'), dil + ' css');
  }
});

test('E6b editor.js: iz yoksa liste çizimine düşer', () => {
  const ED = oku('assets/editor.js');
  assert.match(ED, /var IZ=kok\.smcEditorIz&&typeof kok\.smcEditorIz\.kur==='function'\?kok\.smcEditorIz:null;/);
  assert.ok(ED.includes('yukleIptalli'), 'iptal edilebilir yükleme bağlı');
});

test('E6b editor-e6.css: iz kuralları, renk sabiti yok, z-index token, reduced-motion + forced-colors', () => {
  const i = CSS.indexOf('E6b görsel zaman çizelgesi');
  assert.ok(i > 0);
  const b = CSS.slice(i);
  for (const s of ['.iz-blok', '.iz-tut', '.iz-oynat', '.iz-kay', '.iz-cetvel', '.iz-balon', '.iz-ekle', '.ed-kesin']) assert.ok(b.includes(s), s);
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(b), 'hex yok');
  assert.ok(!/\brgba?\(|\bhsla?\(/.test(b), 'rgb/hsl yok');
  assert.ok(!/!important/.test(b));
  for (const m of b.matchAll(/z-index:([^;}]+)/g)) assert.match(m[1].trim(), /^var\(--ck-z-[a-z-]+\)$/);
  assert.match(b, /@media \(prefers-reduced-motion:\s*reduce\)/);
  assert.match(b, /@media \(forced-colors:\s*active\)/);
  assert.match(b, /\(pointer:\s*coarse\)/);
  assert.ok(CSS.startsWith('/* editor-e6.css?v=f6'));
});

/* ---------- gözden geçirme düzeltmeleri: işaretçi / dokunma / metin ---------- */
test('E6b editor-iz.js: fare basışı yakalanır, tuşsuz hareket ve yakalama kaybı "aday"ı kapatır', () => {
  // iz dışında bırakılan fare: pointerup k0'a ulaşmazsa st.suruk asılı kalıyordu
  assert.match(IZ_KOD, /if\(!dok\)\{try\{s\.li\.setPointerCapture\(ev\.pointerId\)\}catch\(_\)\{\}\}/);
  assert.match(IZ_KOD, /if\(!s\.dok&&ev\.buttons===0\)\{bitir\(ev,true\);return\}/);
  assert.match(IZ_KOD, /lostpointercapture',function\(ev\)\{var s=st\.suruk;if\(s&&ev\.pointerId===s\.id\)bitir\(/);
});

test('E6b editor-iz.js: "aday" iken touchmove iptal edilmez (blok üstünden yerel kaydırma)', () => {
  assert.match(IZ_KOD, /if\(st\.suruk\)\{if\(st\.suruk\.tip!=='aday'&&ev\.cancelable\)ev\.preventDefault\(\);return\}/);
  assert.ok(!/if\(st\.suruk&&ev\.cancelable\)\{ev\.preventDefault\(\)/.test(IZ_KOD), 'koşulsuz iptal kalktı');
});

test('E6b editor-e6.css: blokta dikey kaydırma serbest, cetvel yatay tarar, dokunmada oynatma başı 44 px', () => {
  const b = CSS.slice(CSS.indexOf('E6b görsel zaman çizelgesi'));
  assert.match(b, /\.iz-blok\{[^}]*touch-action:pan-x pan-y/);
  assert.match(b, /\.iz-cetvel\{[^}]*touch-action:pan-y/);
  const m = b.slice(b.indexOf('@media (pointer:coarse),(max-width:35rem)'));
  assert.match(m.slice(0, m.indexOf('\n}')), /\.iz-cetvel,\.iz-oynat-t\{height:var\(--dokunma\)\}/);
});

test('E6b editor.js: iz varken görünür ipucu tutamak + basılı tut anlatır; çoklu seçimde sil düğmesi sayıyı söyler', () => {
  const ED = oku('assets/editor.js');
  for (const dil of ['tr', 'en']) {
    const s = E.metin ? E.metin(dil, 'cizelge_ipucu_iz') : null;
    if (s != null) assert.ok(s && s !== 'cizelge_ipucu_iz', dil);
  }
  assert.ok(ED.includes("cizelge_ipucu_iz:'Klibe dokun ya da tıkla; kenarlarındaki tutamakları"));
  assert.ok(ED.includes("cizelge_ipucu_iz:'Tap or click a clip, then drag the handles"));
  assert.match(ED, /if\(iz\)\{ol=iz\.ol;U\.iz=iz;kI\.hidden=true;ipP\.textContent=T\('cizelge_ipucu_iz'\);/);
  assert.ok(ED.includes("klip_sil_n:'{n} klibi sil'") && ED.includes("klip_sil_n:'Delete {n} clips'"));
  assert.match(ED, /cokN>1\?T\('klip_sil_n',\{n:cokN\}\):T\('klip_sil'\)/);
  assert.match(ED, /solB\.disabled=i===0\|\|cokN>1;/);
  assert.match(ED, /sagB\.disabled=i>=k\.length-1\|\|cokN>1;/);
});
