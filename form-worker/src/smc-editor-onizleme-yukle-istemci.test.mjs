// node --test src/smc-editor-onizleme-yukle-istemci.test.mjs — Editör: önizlemeden yükle + Klibi değiştir (Berkay 22.12, YOL E8-1).
// A) Boş projede (0 klip) siyah önizleme alanının kendisi yükleme alanı: simge, "Videolarını buraya bırak", birincil "Bilgisayardan seç"
//    (boş projede sayfanın tek birincili; Kaydet kirli olsa da ikincil), ikincil "Kütüphaneden seç", biçim/boyut + Kütüphane notu.
//    Alanın boş yerine tıklama dosya seçiciyi açar (düğmeler kendi işini yapar), sürüklerken alan vurgulanır (sayfa kaplaması yok),
//    bırakma yüklemeye gider. Çizelgedeki büyük kesikli kutu kalktı: ince şerit + tek satır (dışa aktarma nedeni aynı satırda).
//    Boş projede oynat satırı ve alttaki ekle grubu gizli.
// B) Klip varken alt grup: "Bilgisayardan ekle" · "Kütüphaneden ekle" · "Klibi değiştir" (kit açılır paneli). Değiştir yalnız tek klip
//    seçiliyken etkin; değilse aria-disabled + nedeni (title + aria-describedby). Kaynak değişir; sıra, metin/ses katmanları, geçiş
//    korunur; kesim yeni dosyaya sıfırlanır; tek Geri al adımı. Yükleme ve Kütüphane akışı ekleme ile aynı (dosyalarEkle / secAc).
// Ağ yok: vm + sahte DOM; gerçek istek, AI üretimi, kredi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const A = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const req = createRequire(import.meta.url);
const E = req(A + 'assets/editor.js');
const Cz = req(A + 'assets/editor-cizelge.js');
const ED = oku('assets/editor.js');
const ECSS = oku('assets/editor.css');
const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

class Dg {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.attr = {}; this.dinle = {}; this.hidden = false; this._t = ''; this.className = ''; this.tikla = 0; this.odak = 0; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get title() { return this.attr.title || ''; }
  set title(v) { this.attr.title = String(v); }
  get classList() {
    const o = this, l = () => o.className.split(/\s+/).filter(Boolean);
    return { add: (k) => { if (!l().includes(k)) o.className = (o.className + ' ' + k).trim(); }, remove: (k) => { o.className = l().filter((x) => x !== k).join(' '); },
      toggle: (k, z) => { const v = z === undefined ? !l().includes(k) : !!z; if (v) o.classList.add(k); else o.classList.remove(k); return v; }, contains: (k) => l().includes(k) };
  }
  setAttribute(k, v) { this.attr[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k) ? this.attr[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k); }
  removeAttribute(k) { delete this.attr[k]; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { this.tikla++; (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus() { this.odak++; }
  closest(q) { for (let n = this; n; n = n.parentNode) if (q === 'button' && n.tagName === 'BUTTON') return n; return null; }
}
function islev(src, ad) {
  const m = new RegExp('\\n[ \\t]*function ' + ad + '\\(').exec(src);
  assert.ok(m, ad + ' yok');
  let i = m.index + 1, d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } }
  return src.slice(i, j + 1);
}
// aynı adlı iç içe işlev varsa imzayla (ör. sayfa düzeyi bırakma "function birak(dosyalar,konum)")
function islevImza(src, imza) {
  const i = src.indexOf(imza);
  assert.ok(i > 0, imza + ' yok');
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } }
  return src.slice(i, j + 1);
}
const T = (dil) => (k, p) => E.metin(dil, k, p);
const vk = (id, bas, bit, sure, ek = {}) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure, ...ek });

/* ---------- B) klipDegistir (saf) ---------- */
test('klipDegistir: yalnız seçili klibin kaynağı/türü/kesimi/süresi/biçimi değişir; sıra ve öbür alanlar (ses, ai+geçiş, etiket) kalır', () => {
  const k = [vk(1, 0, 4, 6), vk(2, 1.5, 3, 8, { bicim: 'webm', ses: { duzey: 0.5 }, ai: { gecis: 'solma', kilit: true }, etiket: 'Sahne 2', ozel: 7 }), vk(3, 0, 2, 2)];
  const yeni = Cz.klipYap({ id: 9, tur: 'video', sure: 12.5 });
  const y = E.klipDegistir(k, 1, yeni);
  assert.notEqual(y, k, 'yeni dizi (kirli sayılır)');
  assert.equal(y.length, 3);
  assert.equal(y[0], k[0]); assert.equal(y[2], k[2], 'öbür klipler aynı başvuru');
  assert.deepEqual(y[1], { kaynak: 'varlik:9', tur: 'video', bas: 0, bit: 12.5, sure: 12.5, ses: { duzey: 0.5 }, ai: { gecis: 'solma', kilit: true }, etiket: 'Sahne 2', ozel: 7 });
  assert.ok(!('bicim' in y[1]), 'MP4 ile değişince eski WebM biçimi kalkar');
  assert.equal(k[1].kaynak, 'varlik:2', 'girdi değişmez');
  // görsel: varsayılan görsel süresi, kaynak süresi alanı kalkar
  const g = E.klipDegistir(k, 0, Cz.klipYap({ id: 4, tur: 'gorsel' }));
  assert.deepEqual(g[0], { kaynak: 'varlik:4', tur: 'gorsel', bas: 0, bit: Cz.SABIT.GORSEL_SURE });
  // WebM'e değişince biçim yazılır
  const w = E.klipDegistir(k, 2, { ...Cz.klipYap({ id: 5, tur: 'video', sure: 3 }), bicim: 'webm' });
  assert.equal(w[2].bicim, 'webm');
  // geçersiz girdi → aynı dizi
  for (const [i, x] of [[-1, yeni], [3, yeni], [1.5, yeni], [1, null], [1, {}], [1, { kaynak: '' }]]) assert.equal(E.klipDegistir(k, i, x), k, JSON.stringify([i, x]));
  assert.equal(E.klipDegistir(null, 0, yeni), null);
  assert.deepEqual(E.DEGISIR_ALAN, ['kaynak', 'tur', 'bas', 'bit', 'sure', 'bicim']);
  // sunucu doğrulaması (bas < bit, kaynak varlik:<id>) değişmeden geçer
  assert.equal(Cz.dogrula({ surum: 1, oran: '9:16', klipler: y }), null);
});

/* ---------- ekleCiz: boş proje ↔ klip var, Klibi değiştir etkinliği ---------- */
function ekleOrtam({ dil = 'tr', klipler = [], sec = -1, secler = null } = {}) {
  const yeni = (t) => new Dg(t);
  const U = { bosO: yeni('div'), tk: yeni('div'), oy: yeni('div'), ekle: yeni('div'), degB: yeni('button'), degN: yeni('span'), bosPc: yeni('button'), pcB: yeni('button'), kutB: yeni('button') };
  U.bosO.hidden = true;
  const bildirim = [];
  const ctx = { U, S: { proje: { json: { klipler } }, sec, secler }, T: T(dil), a: { bildir: (m, t) => bildirim.push([m, t]) }, kok: { addEventListener: (t, f, y) => { ctx.pencere = f; } } };
  ctx.kl = () => ctx.S.proje.json.klipler;
  vm.runInNewContext(['secIndeksler', 'degNeden', 'pasif', 'ekleCiz', 'bosYukCiz', 'ekleOdak', 'degPasifDinle'].map((a) => islev(ED, a)).join('\n') + '\nvar degPasifKur=false;', ctx);
  return { ctx, U, bildirim, cagir: (k) => vm.runInNewContext(k, ctx) };
}

test('boş proje: önizleme yükleme alanı görünür, kutu --bos, oynat satırı ve alttaki ekle grubu gizli; klip gelince tersine döner', () => {
  const o = ekleOrtam();
  o.cagir('ekleCiz()');
  assert.equal(o.U.bosO.hidden, false);
  assert.ok(o.U.tk.classList.contains('ed-tuval-k--bos'));
  assert.equal(o.U.oy.hidden, true, 'Oynat / 0:00 satırı boş projede gizli');
  assert.equal(o.U.ekle.hidden, true, 'Kütüphaneden ekle / Bilgisayardan ekle boş projede gizli (aynı iş yukarıda)');
  o.U.bosO.classList.add('ed-oniz-bos--surukle');
  o.ctx.S.proje.json.klipler = [vk(1, 0, 4, 6)];
  o.cagir('ekleCiz()');
  assert.equal(o.U.bosO.hidden, true);
  assert.ok(!o.U.tk.classList.contains('ed-tuval-k--bos'));
  assert.equal(o.U.oy.hidden, false); assert.equal(o.U.ekle.hidden, false);
  assert.ok(!o.U.bosO.classList.contains('ed-oniz-bos--surukle'), 'sürükleme vurgusu kalmaz');
  // son klip silinince yeniden boş durum
  o.ctx.S.proje.json.klipler = [];
  o.cagir('ekleCiz()');
  assert.equal(o.U.bosO.hidden, false); assert.equal(o.U.oy.hidden, true);
});

test('Klibi değiştir: seçim yokken pasif + neden (title + aria-describedby metni), tek seçimde etkin, çoklu seçimde pasif (TR/EN)', () => {
  for (const dil of ['tr', 'en']) {
    const o = ekleOrtam({ dil, klipler: [vk(1, 0, 4, 6), vk(2, 0, 3, 3)], sec: -1 });
    o.cagir('ekleCiz()');
    assert.equal(o.U.degB.getAttribute('aria-disabled'), 'true');
    assert.equal(o.U.degB.title, E.M[dil].degistir_neden);
    assert.equal(o.U.degN.textContent, E.M[dil].degistir_neden, '#ed-degistir-neden (aria-describedby) aynı metin');
    o.ctx.S.sec = 1; o.cagir('ekleCiz()');
    assert.equal(o.U.degB.getAttribute('aria-disabled'), null);
    assert.equal(o.U.degB.hasAttribute('title'), false);
    assert.equal(o.U.degN.textContent, '');
    o.ctx.S.secler = [0, 1]; o.cagir('ekleCiz()');
    assert.equal(o.U.degB.getAttribute('aria-disabled'), 'true');
    assert.equal(o.U.degB.title, E.M[dil].degistir_tek);
  }
  assert.equal(E.M.tr.degistir_neden, 'Değiştirmek için çizelgeden bir klip seç.');
});

test('Klibi değiştir: panel açıkken seçim kalkarsa panel kapanır (tetikleyici etkinken tıklanır), sonra pasifleşir; pasife dokunma nedeni duyurur', () => {
  const o = ekleOrtam({ klipler: [vk(1, 0, 4, 6)], sec: 0 });
  o.cagir('ekleCiz()');
  o.U.degB.setAttribute('aria-expanded', 'true');
  o.ctx.S.sec = -1; o.cagir('ekleCiz()');
  assert.equal(o.U.degB.tikla, 1, 'kit paneli kendi tıklamasıyla kapanır');
  assert.equal(o.U.degB.getAttribute('aria-disabled'), 'true');
  // pencere yakalama dinleyicisi: pasif tetikleyiciye tıklama → neden kabukta (dokunmatikte title görünmez)
  o.cagir('degPasifDinle()');
  assert.equal(typeof o.ctx.pencere, 'function');
  o.ctx.pencere({ target: { closest: (q) => (q === '#ed-degistir' ? o.U.degB : null) } });
  assert.deepEqual(o.bildirim, [[E.M.tr.degistir_neden, 'bilgi']]);
  o.ctx.S.sec = 0; o.cagir('ekleCiz()');
  o.ctx.pencere({ target: { closest: () => o.U.degB } });
  assert.equal(o.bildirim.length, 1, 'etkinken duyuru yok');
});

test('odak dönüşü: boş projede önizlemedeki "Bilgisayardan seç", klip varken Kütüphaneden / Bilgisayardan ekle', () => {
  const o = ekleOrtam();
  o.cagir('ekleOdak()'); assert.equal(o.U.bosPc.odak, 1);
  o.cagir('ekleOdak(true)'); assert.equal(o.U.bosPc.odak, 2);
  o.ctx.S.proje.json.klipler = [vk(1, 0, 4, 6)];
  o.cagir('ekleOdak()'); assert.equal(o.U.kutB.odak, 1);
  o.cagir('ekleOdak(true)'); assert.equal(o.U.pcB.odak, 1);
  // çizelge ve yükleme satırı eski kutB/pcB odak yollarını bu yardımcıyla kullanır (gizli düğmeye odak gitmez)
  assert.ok(!/U\.kutB\.focus\(\)|U\.pcB\.focus\(\)/.test(ciplak));
  assert.match(islev(ciplak, 'cizelgeCiz'), /^\s*function cizelgeCiz\(odakla\)\{\s*ekleCiz\(\);/);
});

/* ---------- sürükle-bırak: boş projede vurgu alanda, bırakma yüklemeye ---------- */
function kaplamaOrtam(klipler) {
  const govde = new Dg('body');
  const belge = { body: govde, createElement: (t) => new Dg(t), createElementNS: (n, t) => new Dg(t), querySelector: () => null };
  const U = { bosO: new Dg('div') };
  U.bosO.hidden = klipler.length > 0;
  const eklenen = [];
  const ctx = { d: belge, U, S: { proje: { json: { klipler } } }, T: T('tr'), kaplamaEl: null, ORNEK: false, kokEl: { hidden: false }, a: { bildir: () => {} },
    ikon: () => new Dg('svg'), dosyalarEkle: (f, k) => eklenen.push([f, k]), kok: { innerHeight: 844 }, gorunurSinir: E.gorunurSinir, gorunurMu: E.gorunurMu };
  ctx.el = (tag, cls, txt) => { const x = new Dg(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
  ctx.kaplamaEl = null;
  Dg.prototype.querySelector = function () { return this.children[0] && this.children[0].children[1]; };
  vm.runInNewContext(['kaplamaGoster', 'bosGorunur', 'editorGizli', 'dlgAcik'].map((a) => islev(ED, a)).join('\n') + islevImza(ED, 'function birak(dosyalar,konum){'), ctx);
  return { ctx, U, eklenen, govde, cagir: (k) => vm.runInNewContext(k, ctx) };
}

test('sürüklerken: boş projede yükleme alanı vurgulanır, sayfa kaplaması açılmaz; klip varken eski kaplama ("Bırak, sona eklensin"); bırakma yüklemeye gider', () => {
  const b = kaplamaOrtam([]);
  b.cagir('kaplamaGoster(true)');
  assert.ok(b.U.bosO.classList.contains('ed-oniz-bos--surukle'));
  assert.equal(b.govde.children.length, 0, 'sayfayı örten kaplama yok');
  b.cagir('kaplamaGoster(false)');
  assert.ok(!b.U.bosO.classList.contains('ed-oniz-bos--surukle'));
  b.cagir('birak([{name:"a.mp4"}],null)');
  assert.equal(JSON.stringify(b.eklenen), JSON.stringify([[[{ name: 'a.mp4' }], null]]), 'açık (boş) projede dosyalar yükleme akışına gider');
  const k = kaplamaOrtam([vk(1, 0, 4, 6)]);
  k.cagir('kaplamaGoster(true)');
  assert.ok(!k.U.bosO.classList.contains('ed-oniz-bos--surukle'));
  assert.equal(k.govde.children.length, 1);
  assert.equal(k.govde.children[0].hidden, false);
  assert.equal(k.govde.children[0].textContent, E.M.tr.kaplama);
  // inceleme: alan görüş alanında değilse (390'da sayfa çizelgeye kaydırılmış) eski sayfa kaplaması açılır
  const a = kaplamaOrtam([]);
  a.U.bosO.getBoundingClientRect = () => ({ top: -500, bottom: -200 });
  a.cagir('kaplamaGoster(true)');
  assert.ok(!a.U.bosO.classList.contains('ed-oniz-bos--surukle'));
  assert.equal(a.govde.children.length, 1); assert.equal(a.govde.children[0].hidden, false);
  a.U.bosO.getBoundingClientRect = () => ({ top: 80, bottom: 400 });
  a.cagir('kaplamaGoster(true)');
  assert.ok(a.U.bosO.classList.contains('ed-oniz-bos--surukle')); assert.equal(a.govde.children[0].hidden, true, 'alan görününce kaplama kapanır');
  a.cagir('kaplamaGoster(false)'); assert.ok(!a.U.bosO.classList.contains('ed-oniz-bos--surukle'));
  // alan içindeki sürükleme iletisi mevcut kaplama metni
  assert.ok(ciplak.includes("bosO.appendChild(el('p','ed-oniz-bos-m',T('kaplama'),{'aria-hidden':'true'}));"));
});

/* ---------- Klibi değiştir uygulama: sıra/katman korunur, kesim sıfırlanır, tek Geri al ---------- */
function degOrtam(klipler, ek = {}) {
  const duyuru = [], bildirim = [], uyar = [];
  const ctx = { S: { proje: { json: { surum: 1, oran: '9:16', klipler, metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 2 }], muzik: { kaynak: 'varlik:50' } } }, sec: 0 },
    T: T('tr'), a: { bildir: (m, t) => bildirim.push([m, t]) }, duyur: (m) => duyuru.push(m), eklemeUyar: (k, h) => uyar.push([k, h]),
    degisti: () => { ctx.degisti_n = (ctx.degisti_n || 0) + 1; }, silGizle: () => {}, AI: null, aiYaziyor: false, YY: E.yerelYigin(),
    yerelKaydet: E.yerelKaydet, kopya: (o, e) => Object.assign({}, o, e), klipDegistir: E.klipDegistir, degBul: E.degBul, aiSon: { a: null, t: 0 }, Date, ...ek };
  ctx.kl = () => ctx.S.proje.json.klipler;
  vm.runInNewContext(['aiAdim', 'jsonKur', 'degistirUygula'].map((a) => islev(ED, a)).join('\n'), ctx);
  return { ctx, duyuru, bildirim, uyar, cagir: (k) => vm.runInNewContext(k, ctx) };
}

test('degistirUygula: hedef klip yerinde değişir (taşındıysa yeni yerinde), metin/müzik katmanı aynı, seçim değişen klipte; tek Geri al eski projeyi getirir', () => {
  const k = [vk(1, 0, 4, 6), vk(2, 1, 3, 8, { ses: { duzey: 0.4 }, ai: { gecis: 'solma' } }), vk(3, 0, 2, 2)];
  const o = degOrtam(k);
  const once = o.ctx.S.proje.json;
  const yeni = Cz.klipYap({ id: 9, tur: 'video', sure: 10 });
  o.ctx.h = { x: k[1] }; o.ctx.yeni = yeni;
  assert.equal(o.cagir('degistirUygula(h,yeni,false)'), true);
  const j = o.ctx.S.proje.json;
  assert.deepEqual(j.klipler.map((x) => x.kaynak), ['varlik:1', 'varlik:9', 'varlik:3'], 'sıra aynı');
  assert.deepEqual([j.klipler[1].bas, j.klipler[1].bit, j.klipler[1].sure], [0, 10, 10], 'kesim yeni dosyanın tamamına sıfırlandı');
  assert.deepEqual(j.klipler[1].ses, { duzey: 0.4 }); assert.deepEqual(j.klipler[1].ai, { gecis: 'solma' });
  assert.equal(j.metinler, once.metinler, 'metin katmanı aynı'); assert.equal(j.muzik, once.muzik, 'ses katmanı aynı');
  assert.equal(o.ctx.S.sec, 1); assert.equal(o.ctx.degisti_n, 1);
  assert.deepEqual(o.duyuru, [E.M.tr.degistirildi.replace('{n}', '2')]);
  assert.equal(o.uyar.length, 1, 'ekleme anı uyarıları (180 sn, HEVC, WebM) aynı yoldan');
  assert.equal(o.ctx.YY.geri.length, 1, 'tek geri al adımı');
  const g = E.yerelGeri(o.ctx.YY, j);
  assert.equal(g.json, once, 'Geri al değiştirmeden önceki projeyi getirir');
  // hedef taşındıysa yeni yerinde değişir
  const t = degOrtam([k[1], k[0], k[2]]);
  t.ctx.h = { x: k[1] }; t.ctx.yeni = yeni; t.cagir('degistirUygula(h,yeni,false)');
  assert.equal(t.ctx.S.proje.json.klipler[0].kaynak, 'varlik:9'); assert.equal(t.ctx.S.sec, 0);
  // hedef silindiyse / başka düzenlemeyle yeni nesneye döndüyse yerine konmaz, söylenir, geri al adımı açılmaz
  const s = degOrtam([k[0], k[2]]);
  s.ctx.h = { x: k[1] }; s.ctx.yeni = yeni;
  assert.equal(s.cagir('degistirUygula(h,yeni,false)'), false);
  assert.deepEqual(s.bildirim, [[E.M.tr.degistir_kayip, 'uyari']]);
  assert.equal(s.ctx.YY.geri.length, 0); assert.equal(s.ctx.degisti_n, undefined);
  // inceleme: AI panelinden geri al / Kaydet eşitlemesi klipleri JSON kopyasıyla yeni nesnelere çevirir; aynı sırada aynı iz bulunur
  const kopyaK = JSON.parse(JSON.stringify(k));
  const c = degOrtam(kopyaK);
  c.ctx.h = { x: k[1], i: 1, iz: E.degIz(k[1]) }; c.ctx.yeni = yeni;
  assert.equal(c.cagir('degistirUygula(h,yeni,false)'), true);
  assert.deepEqual(c.ctx.S.proje.json.klipler.map((x) => x.kaynak), ['varlik:1', 'varlik:9', 'varlik:3']);
  assert.deepEqual(c.ctx.S.proje.json.klipler[1].ses, { duzey: 0.4 });
});

test('degBul / degIz: önce aynı nesne, sonra kayıtlı sırada aynı iz, sonra listede tek eşleşen iz; belirsiz ya da yoksa -1', () => {
  const a = vk(1, 0, 4, 6), b = vk(2, 1, 3, 8), c = vk(3, 0, 2, 2);
  assert.equal(E.degIz(b), 'varlik:2|video|1|3');
  assert.equal(E.degIz(null), '');
  const h = { x: b, i: 1, iz: E.degIz(b) };
  assert.equal(E.degBul([a, b, c], h), 1, 'aynı nesne');
  assert.equal(E.degBul([c, b, a], h), 1, 'nesne taşındıysa yeni yeri');
  const kop = JSON.parse(JSON.stringify([a, b, c]));
  assert.equal(E.degBul(kop, h), 1, 'kopyada aynı sıra + aynı iz');
  assert.equal(E.degBul([kop[1], kop[0], kop[2]], h), 0, 'kopya + taşınmış: tek eşleşen iz');
  assert.equal(E.degBul([kop[0], kop[2]], h), -1, 'silindi');
  assert.equal(E.degBul([kop[0], { ...kop[1], bit: 2.5 }, kop[2]], h), -1, 'kesildi (iz değişti): yerine konmaz');
  assert.equal(E.degBul([kop[0], vk(9, 0, 1, 1), { ...kop[1] }, { ...kop[1] }], h), -1, 'iki eşleşme, sırada başka klip: belirsiz');
  assert.equal(E.degBul([kop[0], { ...kop[1] }, { ...kop[1] }], h), 1, 'iki eşleşme ama kayıtlı sırada olan seçilir');
  assert.equal(E.degBul(null, h), -1); assert.equal(E.degBul([a], null), -1); assert.equal(E.degBul([a], { x: b }), -1, 'iz yoksa yalnız nesne');
  // hedef seçilirken sıra ve iz birlikte tutulur
  assert.ok(ciplak.includes('return s.length===1&&k[s[0]]?{x:k[s[0]],i:s[0],iz:degIz(k[s[0]])}:null'));
  assert.match(islev(ciplak, 'degistirUygula'), /i=h\?degBul\(k,h\):-1/);
});

/* ---------- yükleme akışı yeniden kullanılır: dosyalarEkle deg kipi ---------- */
function yukleOrtam(klipler, hazir) {
  const satirlar = [], uygulanan = [], eklenen = [];
  const ctx = { S: { proje: { json: { klipler } } }, ORNEK: false, yerParti: 1, yukSay: 0, T: T('tr'), a: { bildir: () => {} }, SB: Cz.SABIT, C: Cz, d: { activeElement: null }, U: {},
    V: { TUR_MAX: { video: 50e6 }, boyutYaz: (n) => n + ' B', adTemiz: (n) => n, turBul: (t, n) => ({ tur: /png$/.test(n) ? 'gorsel' : 'video', mime: t }) },
    yerSatir: (ad) => { const r = { ad, iptal: false, durum() {}, hata(m) { r.h = m; }, kaldir() { r.k = true; } }; satirlar.push(r); return r; },
    dosyaHazirla: (q) => Promise.resolve(hazir(q)), hataOzet: () => {}, buyukMu: E.buyukMu,
    degistirUygula: (h, k, hevc) => uygulanan.push([h, k, hevc]), jsonKur: (e) => eklenen.push(e), degisti: () => {}, duyur: () => {}, eklemeUyar: () => {} };
  ctx.kl = () => ctx.S.proje.json.klipler;
  vm.runInNewContext(islev(ED, 'dosyalarEkle'), ctx);
  return { ctx, satirlar, uygulanan, eklenen, cagir: (k) => vm.runInNewContext(k, ctx) };
}

test('Bilgisayardan değiştir: aynı yükleme/doğrulama akışı (yer tutucu satır, tür/boyut denetimi), tek dosya; sonunda eklenmez, degistirUygula çağrılır; klip sınırı doluyken de çalışır', async () => {
  const dolu = Array.from({ length: Cz.SABIT.KLIP_MAX }, (_, i) => vk(i + 1, 0, 1, 1));
  const o = yukleOrtam(dolu, (q) => ({ k: Cz.klipYap({ id: 77, tur: q.t.tur, sure: 5 }), hevc: false }));
  o.ctx.h = { x: dolu[3] };
  await o.cagir('dosyalarEkle([{name:"b.mp4",type:"video/mp4",size:10},{name:"c.mp4",type:"video/mp4",size:10}],null,h)');
  assert.equal(o.satirlar.length, 1, 'yalnız ilk dosya');
  assert.equal(o.satirlar[0].h, undefined, 'klip sınırı değiştirmede engel değil');
  assert.equal(o.uygulanan.length, 1);
  assert.equal(o.uygulanan[0][0], o.ctx.h);
  assert.equal(o.uygulanan[0][1].kaynak, 'varlik:77');
  assert.equal(o.eklenen.length, 0, 'çizelgeye eklenmez');
  // tür hatası: satırda E2 hata dili, değiştirme yok
  const t = yukleOrtam([vk(1, 0, 4, 6)], () => ({ k: null }));
  t.ctx.V.turBul = () => null; t.ctx.h = { x: t.ctx.S.proje.json.klipler[0] };
  await t.cagir('dosyalarEkle([{name:"a.gif",type:"image/gif",size:10}],null,h)');
  assert.equal(t.satirlar[0].h, E.M.tr.tur_yok); assert.equal(t.uygulanan.length, 0);
  // deg verilmezse eski ekleme yolu (ekleCok + jsonKur)
  const e = yukleOrtam([vk(1, 0, 4, 6)], () => ({ k: Cz.klipYap({ id: 8, tur: 'video', sure: 3 }) }));
  await e.cagir('dosyalarEkle([{name:"x.mp4",type:"video/mp4",size:10}])');
  assert.equal(e.uygulanan.length, 0); assert.equal(e.eklenen.length, 1);
  assert.equal(e.eklenen[0].klipler.length, 2);
});

/* ---------- Kütüphaneden değiştir: pencere kipi ---------- */
test('Kütüphaneden değiştir: pencere "Klibi değiştir" başlığı ve ipucuyla açılır, klip sınırı denetlenmez; kapanınca ekleme kipine döner; tek seçim + "Bununla değiştir"', () => {
  const baslik = new Dg('h2'), ipucu = new Dg('p');
  const acilan = [], bildirim = [];
  const ctx = { ORNEK: false, secDlg: new Dg('dialog'), secIz: {}, SB: Cz.SABIT, T: T('tr'), a: { dlgAc: (d, b) => acilan.push(b), bildir: (m) => bildirim.push(m) },
    d: { getElementById: (id) => (id === 'ed6-sec-ipucu' ? ipucu : null) }, secYukle: () => {} };
  ctx.kl = () => Array.from({ length: Cz.SABIT.KLIP_MAX }, () => ({}));
  vm.runInNewContext('var secDeg=null,secBasEl=BAS;' + islev(ED, 'secKipYaz') + islev(ED, 'secAc'), Object.assign(ctx, { BAS: baslik }));
  vm.runInNewContext('secAc("dug",{x:1})', ctx);
  assert.deepEqual(acilan, ['dug'], 'klip sınırı doluyken de açılır (sayı değişmez)');
  assert.equal(baslik.textContent, E.M.tr.degistir); assert.equal(ipucu.textContent, E.M.tr.degistir_ipucu);
  assert.equal(ctx.secDlg.hasAttribute('data-ed-degistir'), true, 'pencere değiştirme kipini taşır (boş tür bloğu okur)');
  vm.runInNewContext('secAc("ekle")', ctx);
  assert.deepEqual(bildirim, [E.M.tr.klip_max.replace('{n}', String(Cz.SABIT.KLIP_MAX))], 'eklemede sınır denetimi sürer');
  vm.runInNewContext('secDeg=null;secKipYaz()', ctx);
  assert.equal(baslik.textContent, E.M.tr.kutuphane); assert.equal(ipucu.textContent, E.M.tr.sec_ipucu);
  assert.equal(ctx.secDlg.hasAttribute('data-ed-degistir'), false);
  // HTML başlığı ekleme kipindeki metinle aynı (kapanışta geri yazılan metin)
  assert.ok(oku('editor.html').includes('id="ed-sec-b" tabindex="-1">' + E.M.tr.kutuphane + '</h2>'));
  assert.ok(oku('en/editor.html').includes('id="ed-sec-b" tabindex="-1">' + E.M.en.kutuphane + '</h2>'));
  // kaynak: tek seçim, çift tık / Enter hemen koyar, birincil metni, kapanışta kip sıfırlanır, değiştirme dalı
  assert.ok(ciplak.includes('else if(secDeg)secSecim=[{x:x,b:b}];'));
  assert.ok(ciplak.includes('if(secDeg){secSecim=[{x:x,b:b}];secCiz();secHepsiEkle();return}'));
  assert.ok(ciplak.includes("secCokB.textContent=secDeg?T(n?'degistir_uygula':'degistir_sec_yok'):"));
  assert.ok(ciplak.includes("secDlg.addEventListener('close',function(){secSira++;secOturum++;if(secDeg){secDeg=null;secKipYaz()}secSifirla();"));
  // inceleme: değiştirmede sıra rozeti yok, seçim metni anlamlı
  assert.ok(ciplak.includes("if(r)r.textContent=i>=0&&!secDeg?String(i+1):'';"));
  assert.ok(ciplak.includes("var sm=secDeg?T(n?'degistir_secildi':'degistir_sec_neden'):(n?T('sec_secildi',{n:n}):T('sec_neden'));"));
  assert.equal(E.M.tr.degistir_secildi, 'Seçtiğin öğe klibin yerine konacak.');
  assert.match(islev(ciplak, 'secHepsiEkleSureli'), /if\(secDeg\)\{[^]*?secDlg\.close\(\);degistirUygula\(dh,dk,/);
});

/* ---------- birincil kuralı ---------- */
test('birincil: boş projede Kaydet kirli olsa da ikincil (önizlemedeki "Bilgisayardan seç" data-birincil); klip varken kirli Kaydet birincil', () => {
  const kb = new Dg('button'); kb.className = 'btn btn-cizgi';
  let birincil = 0;
  const ctx = { U: { kaydetB: kb, kayitDurum: new Dg('span') }, S: { proje: { json: { klipler: [] }, kayitli: 'x', ad: 'a', kayitliAd: 'a' }, kaydedildi: false },
    C: { serilestir: () => 'y' }, T: T('tr'), cikisDinle: true, KY: null, kok: { addEventListener() {}, removeEventListener() {}, smcBirincil: () => birincil++ } };
  ctx.kl = () => ctx.S.proje.json.klipler;
  vm.runInNewContext(islev(ED, 'kirliMi') + islev(ED, 'kirliKur'), ctx);
  vm.runInNewContext('kirliKur()', ctx);
  assert.equal(kb.hasAttribute('data-birincil'), false); assert.ok(kb.classList.contains('btn-cizgi'));
  assert.equal(ctx.U.kayitDurum.textContent, E.M.tr.kaydedilmedi, 'kirli durumu yine yazılı');
  ctx.S.proje.json.klipler = [vk(1, 0, 4, 6)];
  vm.runInNewContext('kirliKur()', ctx);
  assert.equal(kb.hasAttribute('data-birincil'), true); assert.ok(kb.classList.contains('btn-ana')); assert.equal(birincil, 1);
  assert.ok(ciplak.includes("var bosPc=dugme('btn btn-ana',T('pc_sec'),{id:'ed6-bos-pc','data-birincil':''}),bosKut=dugme('btn btn-cizgi',T('kut_sec'),{id:'ed6-bos-kut'});"));
});

/* ---------- yapı (kaynak) ---------- */
test('yapı: yükleme alanı önizleme kutusunun içinde (simge, başlık, iki düğme, iki not, sürükleme iletisi); çizelgede kesikli kutu yok, ince şerit + tek satır', () => {
  const pg = islev(ciplak, 'projeGoster');
  const i = (s) => { const n = pg.indexOf(s); assert.ok(n > 0, s); return n; };
  assert.ok(i("var bosO=el('div','ed-oniz-bos ters',null,{id:'ed-oniz-bos',role:'group','aria-labelledby':'ed-oniz-bos-b'});bosO.hidden=true;") < i('tk.appendChild(bosO);'));
  assert.ok(i('tk.appendChild(bosO);') < i('on.appendChild(tk);'), 'alan önizleme kutusunda, tuvalden sonra');
  assert.ok(pg.includes("bosO.appendChild(el('p','ed-oniz-bos-b',T('birak_b'),{id:'ed-oniz-bos-b'}));"));
  assert.ok(pg.includes("bosE.appendChild(bosPc);bosE.appendChild(bosKut);bosO.appendChild(bosE);"), 'önce Bilgisayardan seç, sonra Kütüphaneden seç');
  assert.ok(pg.includes("bosO.appendChild(el('p','ed-oniz-bos-not',T('birak_not',"));
  assert.ok(pg.includes("bosO.appendChild(el('p','ed-oniz-bos-not ed-oniz-bos-kut',T('kutuphane_not')));"));
  // eski büyük kesikli kutu kalktı
  assert.ok(!/ed6-bos-eylem|ed6-bos-alt|ed6-bos-not|el\('div','ed6-bos'/.test(pg));
  assert.ok(pg.includes("var bosP=el('div','ed-cizelge-bos',null,{id:'ed6-bos'});"));
  assert.ok(pg.includes("bosSatir.appendChild(el('span',null,T('cizelge_bos')));"));
  assert.ok(pg.includes('cb.appendChild(iz?iz.k:ol);cb.appendChild(bosP);cb.appendChild(ipP);bol.appendChild(cb);'), 'şerit iz/listenin yerinde');
  assert.equal(E.M.tr.cizelge_bos, 'Klip ekleyince burada sıralanır.');
  // dışa aktarma nedeni korunur (pasif düğmenin aria-describedby'ı)
  assert.ok(islev(ciplak, 'disaDurum').includes("d.getElementById('ed-disa-neden')"));
  // alanın boş yerine tıklama = Bilgisayardan seç; düğmeye tıklama alanı tetiklemez (çift açılma yok); sekme durağı değil
  assert.ok(pg.includes("tk.addEventListener('click',function(ev){var t=ev.target;if(bosO.hidden||t&&t.closest&&t.closest('button'))return;pcB.click()});"));
  assert.ok(!/bosO[^;]*tabindex/.test(pg));
  assert.ok(pg.includes("bosPc.addEventListener('click',function(){pcB.click()});"));
  assert.ok(pg.includes("bosKut.addEventListener('click',function(){secAc(bosKut)});"));
});

test('alan tıklaması (vm): boş yere tıklama dosya seçiciye gider, düğmeye tıklama alanı ikinci kez tetiklemez', () => {
  const pg = islev(ED, 'projeGoster');
  const m = /tk\.addEventListener\('click',(function\(ev\)\{[^\n]*?pcB\.click\(\)\})\);/.exec(pg);
  assert.ok(m);
  const pcB = new Dg('button'), bosO = new Dg('div');
  const f = vm.runInNewContext('(' + m[1] + ')', { pcB, bosO });
  const kutu = new Dg('div'), alan = new Dg('div'), dugme = new Dg('button'), ic = new Dg('span'); kutu.appendChild(alan); alan.appendChild(dugme); dugme.appendChild(ic);
  f({ target: alan }); assert.equal(pcB.tikla, 1);
  f({ target: kutu }); assert.equal(pcB.tikla, 2, 'inceleme: el imleci çıkan dolgu şeridi de tıklanır');
  f({ target: ic }); f({ target: dugme }); assert.equal(pcB.tikla, 2, 'düğmenin kendi işi');
  bosO.hidden = true; f({ target: kutu }); assert.equal(pcB.tikla, 2, 'klip varken önizlemeye tıklama seçici açmaz');
});

test('yapı: klip varken alt grup — Bilgisayardan ekle · Kütüphaneden ekle · Klibi değiştir (kit açılır paneli); ayrı tek dosyalık seçici; pasifken ok tuşu kitten önce durur', () => {
  const pg = islev(ciplak, 'projeGoster');
  assert.ok(pg.includes("var ekle=el('div','ed-ekle',null,{role:'group','aria-label':T('ekle_grup')});"));
  assert.ok(pg.includes('ekle.appendChild(pcB);ekle.appendChild(kutB);ekle.appendChild(degK);ekle.appendChild(dosyaI);ekle.appendChild(dosyaD);'));
  assert.equal(E.M.tr.bilgisayar, 'Bilgisayardan ekle'); assert.equal(E.M.en.bilgisayar, 'Add from computer');
  assert.equal(E.M.tr.kutuphane, 'Kütüphaneden ekle');
  assert.ok(pg.includes("var degB=dugme('btn btn-cizgi ed-degistir',T('degistir'),{id:'ed-degistir','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'ed-degistir-p','aria-describedby':'ed-degistir-neden'});"));
  assert.ok(pg.includes("var degP=el('div','ck-acilir__panel ck-acilir__panel--sol ed-degistir-p',null,{id:'ed-degistir-p'});degP.hidden=true;"));
  assert.ok(pg.includes("degKut=dugme('ck-acilir__oge',T('degistir_kut'),{id:'ed-degistir-kut','aria-haspopup':'dialog'})"), 'pencere açan öğe paneli kit kuralıyla açık tutar');
  assert.ok(pg.includes("var dosyaD=el('input','ck-gizli',null,{type:'file',tabindex:'-1','aria-label':T('dosya_sec'),accept:KABUL,id:'ed-degistir-dosya'});"));
  assert.ok(!/dosyaD=[^;]*multiple/.test(pg), 'değiştirmede tek dosya');
  const kd = pg.indexOf("degB.addEventListener('keydown'"), kb = pg.indexOf('kok.ck.baslat(ayar)');
  assert.ok(kd > 0 && kb > kd, 'pasif tetikleyicide ok tuşu dinleyicisi kit bağlamasından önce');
  assert.ok(pg.includes("degKut.addEventListener('click',function(){var h=degHedefAl();if(h)secAc(degB,h)});"));
  assert.ok(pg.includes('if(f.length&&h)dosyalarEkle(f.slice(0,1),null,h)'));
  // mobil alt çubuk "Ekle": klip varken #ed-kutuphane; boş projede (grup gizli) önizlemedeki "Kütüphaneden seç" (odak görünür düğmeye döner)
  assert.ok(oku('assets/editor-disa-pencere.js').includes("return kb && kb.closest && kb.closest('[hidden]') && bk && !bk.closest('[hidden]') ? bk : kb;"));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\./.test(pg));
});

test('metinler: yeni anahtarlar TR + EN dolu, sözlükler eş; TR sen dili, kod yok', () => {
  assert.deepEqual(Object.keys(E.M.tr).sort(), Object.keys(E.M.en).sort());
  for (const k of ['ekle_grup', 'cizelge_bos', 'degistir', 'degistir_pc', 'degistir_kut', 'degistir_neden', 'degistir_tek', 'degistirildi', 'degistir_kayip', 'degistir_ipucu', 'degistir_uygula', 'degistir_sec_yok', 'degistir_sec_neden', 'degistir_secildi', 'bos_yuk_1', 'bos_yuk', 'yer_gor'])
    for (const dil of ['tr', 'en']) assert.ok(typeof E.M[dil][k] === 'string' && E.M[dil][k].trim() && !/_[a-z]+_|\b[a-z]+_[a-z]+\b/.test(E.M[dil][k]), dil + '.' + k);
  assert.equal(E.M.tr.degistir, 'Klibi değiştir'); assert.equal(E.M.en.degistir, 'Replace clip');
  assert.match(E.M.tr.degistir_ipucu, /seç\./); assert.match(E.M.tr.degistir_ipucu, /metin, ses ve geçişler kalır/);
});

/* ---------- CSS ---------- */
test('CSS (editor.css son bölüm): yükleme alanı tuvalle aynı hücre, koyu zeminde açık metin/odak, sürükleme vurgusu, gizleme kuralları, şerit; yalnız belirteç', () => {
  const bas = '/* ---------------- f18 · Önizlemeden yükle + Klibi değiştir (Berkay 22.12) ---------------- */';
  const b = ECSS.slice(ECSS.indexOf(bas));
  const bas2 = '/* ---------------- f19 · Önizlemeden yükle inceleme ---------------- */';
  // E10 (UX adım 10) bölümü f19'un ardından gelir (yeni kurallar dosya sonunda bölüm başlığıyla)
  const bas3 = '/* ---------------- UX adım 10 (E10) · güvenli kayıt ---------------- */';
  // UX adım 9 (E9 + E8) bölümü E10'un ardından, dosyanın sonunda
  const bas4 = '/* ---------------- UX adım 9 (E9 + E8) · proje listesi 2.0, Yeni video penceresi ---------------- */';
  assert.ok(ECSS.indexOf(bas) > 0 && ECSS.indexOf(bas2) > ECSS.indexOf(bas) && ECSS.indexOf(bas3) > ECSS.indexOf(bas2) && ECSS.indexOf(bas4) > ECSS.indexOf(bas3) && ECSS.indexOf('/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */') > ECSS.indexOf(bas4) && ECSS.lastIndexOf('/* ----------------') === ECSS.indexOf('/* ---------------- UX adım 11 (E11) · dışa aktarma sonrası ---------------- */'), 'dosya sonunda bölüm başlıklarıyla (UX adım 11 en sonda)');
  assert.ok(b.includes('.ed-tuval-k--bos>.ed-tuval,.ed-tuval-k--bos>.ed-oniz-bos{grid-area:1 / 1}'));
  assert.match(b, /\.ed-oniz-bos\{position:relative;[^}]*color:var\(--renk-gc-gece-fg\)/);
  assert.ok(!/--focus:/.test(b), 'odak halkası kabuk .ters bağlamından (elle --focus yok)');
  assert.match(oku('assets/tokens.css'), /\.ters\{--ck-focus:var\(--sahne-odak\);--focus:var\(--ck-focus\)\}/);
  assert.ok(b.includes('.ed-oniz-bos-not{max-inline-size:34ch;font:var(--t-13);color:var(--renk-beyaz-60)}'));
  assert.ok(b.includes('.ed-oniz-bos .btn:not([data-ck-birincil]){background:transparent;border-color:var(--renk-beyaz-40);color:var(--renk-gc-gece-fg)}'));
  assert.ok(b.includes('.ed-oniz-bos--surukle>:not(.ed-oniz-bos-m){visibility:hidden}'), 'sürüklerken yükseklik değişmez');
  assert.ok(b.includes('.ed-oynat-sira[hidden],.ed-ekle[hidden],.ed-duzen .ed-ayar>.ed-ekle[hidden]{display:none}'));
  assert.ok(b.includes('@container (max-width:16rem){.ed-oniz-bos-kut{display:none}}'));
  assert.ok(b.includes('.ed-cizelge-bos[hidden]{display:none}'));
  assert.match(b, /@media \(forced-colors:active\)\{[^]*\.ed-oniz-bos\{border-color:CanvasText;color:CanvasText\}/);
  // inceleme: boş çizelge şeridi kenarsız (bırakma hedefi gibi okunmaz); yükleme durumu; tek sütun kutu
  assert.match(b, /\.ed-cizelge-bos\{(?![^}]*dashed)[^}]*background:var\(--sunken\)/);
  assert.ok(b.includes('.ed-oniz-bos--yuk>.ed-oniz-bos-b,.ed-oniz-bos--yuk>.ed-oniz-bos-not{display:none}'));
  assert.ok(b.includes('.ed-tuval-k.ed-tuval-k--bos{grid-template-columns:minmax(0,1fr)}'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(b), 'renk sabiti yok');
  assert.ok(!/--(warn|danger|ok)\b|--accent/.test(b), 'uyarı/hata/vurgu rengi verilmez');
  assert.ok(!/ed8-/.test(ECSS), 'editor.css ed8 kuralı taşımaz (E8 testi)');
  // koyu zemin kontrastı: beyaz %60 #0b1622 üstünde ≥ 4.5:1
  const L = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, bb]) => 0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(bb);
  const zemin = [0x0b, 0x16, 0x22], karis = zemin.map((z) => 0.6 * 255 + 0.4 * z);
  assert.ok((lum(karis) + 0.05) / (lum(zemin) + 0.05) >= 4.5);
  assert.match(oku('assets/tokens.css'), /--renk-gc-gece-bg:#0b1622;/);
});

test('?v: editor.js f41, editor.css f27, editor-disa-pencere.js f13 — başlıklar, TR/EN sayfada tek, eski sürüm yok', () => {
  assert.ok(ED.startsWith('/* editor.js?v=f42 '));
  assert.ok(ECSS.startsWith('/* editor.css?v=f27 '));
  assert.ok(oku('assets/editor-disa-pencere.js').startsWith('/* editor-disa-pencere.js?v=f13 '));
  for (const f of ['editor.html', 'en/editor.html']) {
    const h = oku(f);
    assert.equal(h.split('/assets/editor.js?v=f42" defer').length - 1, 1, f);
    assert.equal(h.split('/assets/editor.css?v=f27"').length - 1, 1, f);
    assert.equal(h.split('/assets/editor-disa-pencere.js?v=f13" defer').length - 1, 1, f);
    assert.ok(!/\/assets\/editor\.js\?v=f3[0-3]"|\/assets\/editor\.css\?v=f1[6-9]"|\/assets\/editor-disa-pencere\.js\?v=f1[0-2]"/.test(h), f + ' eski ?v');
  }
});

/* ---------- inceleme turu (f33 / f19 / disa-pencere f12) ---------- */
test('inceleme: boş projede yükleme sürerken alan "N dosya yükleniyor…" + İlerlemeyi gör; başlık/notlar gizli, düğmeler kalır; bitince ya da klip gelince eski hâl', () => {
  const yer = new Dg('ul'), bosO = new Dg('div'), bosY = new Dg('p'), bosYB = new Dg('button');
  bosY.hidden = true; bosYB.hidden = true;
  let satir = [];
  yer.querySelectorAll = (q) => { assert.equal(q, '.ed6-yer-s:not(.ed6-yer-s--son)'); return satir.filter((x) => !x.classList.contains('ed6-yer-s--son')); };
  for (const dil of ['tr', 'en']) {
    const ctx = { U: { bosO, bosY, bosYB, yer }, T: T(dil) };
    vm.runInNewContext(islev(ED, 'bosYukCiz'), ctx);
    const ciz = () => vm.runInNewContext('bosYukCiz()', ctx);
    bosO.hidden = false; satir = []; ciz();
    assert.equal(bosY.hidden, true); assert.equal(bosYB.hidden, true); assert.ok(!bosO.classList.contains('ed-oniz-bos--yuk'));
    const s1 = new Dg('li'), s2 = new Dg('li'); satir = [s1, s2]; ciz();
    assert.equal(bosY.hidden, false); assert.equal(bosYB.hidden, false); assert.ok(bosO.classList.contains('ed-oniz-bos--yuk'));
    assert.equal(bosY.textContent, E.M[dil].bos_yuk.replace('{n}', '2'));
    s1.classList.add('ed6-yer-s--son'); ciz();
    assert.equal(bosY.textContent, E.M[dil].bos_yuk_1, 'bitmiş/hatalı satır sayılmaz');
    bosO.hidden = true; ciz();
    assert.equal(bosY.hidden, true, 'klip gelince (alan gizli) durum kalkar'); assert.ok(!bosO.classList.contains('ed-oniz-bos--yuk'));
  }
  assert.equal(E.M.tr.bos_yuk, '{n} dosya yükleniyor…'); assert.equal(E.M.en.bos_yuk, 'Uploading {n} files…'); assert.equal(E.M.tr.yer_gor, 'İlerlemeyi gör');
  // satır yaşam döngüsü durumu günceller: ekleme, Kaldır'a dönüş (bitti/hata/iptal), kaldırma
  const ys = islev(ciplak, 'yerSatir');
  assert.ok(ys.includes("function kaldirKip(){r.bitti=true;li.classList.add('ed6-yer-s--son');"));
  const ysz = ys.replace(/\s+/g, '');
  assert.ok(ysz.includes("b.setAttribute('aria-label',T('kaldir_ad',{ad:ad}));bosYukCiz()}"), 'Kaldır\'a dönüşte');
  assert.ok(ysz.includes('U.yerK.hidden=true;bosYukCiz()};'), 'kaldırmada');
  assert.ok(ysz.includes('U.yerK.hidden=false}bosYukCiz();returnr;'), 'eklemede');
  // İlerlemeyi gör satırlara kaydırır ve ilk satırın düğmesine odak verir (kaydırmadan)
  const pg = islev(ciplak, 'projeGoster');
  assert.ok(pg.includes("var bosY=el('p','ed-oniz-bos-y','',{role:'status'});bosY.hidden=true;bosO.appendChild(bosY);"));
  assert.ok(pg.includes("var bosYB=dugme('btn btn-cizgi btn-kucuk ed-oniz-bos-yb',T('yer_gor'));bosYB.hidden=true;bosO.appendChild(bosYB);"));
  assert.ok(pg.includes("try{yerK.scrollIntoView({block:'center'})}catch(_){}"));
  assert.ok(pg.includes("var b=yerUl.querySelector('.ed6-yer-iptal');if(b)b.focus({preventScroll:true});"));
  assert.ok(islev(ciplak, 'ekleCiz').includes('bosYukCiz();'));
});

test('inceleme: boş projede ilk eklemeden sonra odak yeni klibe (gizlenen düğmeden sayfa başlığına düşmez)', async () => {
  // Bilgisayardan: odak alandaysa degisti(true) → çizelge yeni klibe odaklar
  const alan = new Dg('div'), dug = new Dg('button'); alan.appendChild(dug);
  alan.contains = (x) => { for (let n = x; n; n = n.parentNode) if (n === alan) return true; return false; };
  const odak = [];
  const ctx = { S: { proje: { json: { klipler: [] } } }, ORNEK: false, yerParti: 1, yukSay: 0, T: T('tr'), a: { bildir: () => {} }, SB: Cz.SABIT, C: Cz,
    d: { activeElement: dug }, U: { bosO: alan },
    V: { TUR_MAX: { video: 50e6 }, boyutYaz: (n) => n + ' B', adTemiz: (n) => n, turBul: (t) => ({ tur: 'video', mime: t }) },
    yerSatir: () => ({ iptal: false, durum() {}, hata() {}, kaldir() {} }), dosyaHazirla: () => Promise.resolve({ k: Cz.klipYap({ id: 5, tur: 'video', sure: 4 }) }),
    hataOzet: () => {}, adOtoUygula: () => {}, buyukMu: E.buyukMu, jsonKur: (e) => { ctx.S.proje.json = { ...ctx.S.proje.json, ...e }; }, degisti: (o) => odak.push(o), duyur: () => {}, eklemeUyar: () => {} };
  ctx.kl = () => ctx.S.proje.json.klipler;
  vm.runInNewContext(islev(ED, 'dosyalarEkle'), ctx);
  await vm.runInNewContext('dosyalarEkle([{name:"a.mp4",type:"video/mp4",size:10}])', ctx);
  assert.deepEqual(odak, [true], 'boş projede alandaki düğmeden eklenince odak yeni klibe');
  await vm.runInNewContext('dosyalarEkle([{name:"b.mp4",type:"video/mp4",size:10}])', ctx);
  assert.deepEqual(odak, [true, false], 'klip varken odak yerinde kalır');
  // Kütüphaneden: pencere kapandıktan hemen sonra eklenince odak yeni klibe (close olayına bağlı değil)
  assert.match(islev(ciplak, 'secHepsiEkleSureli'), /secDlg\.close\(\);adOtoUygula\(ilkAd\);\s*jsonKur\(\{klipler:r\.klipler\}\);S\.sec=k\.length;degisti\(!k\.length\);/);
});

test('inceleme (editor-disa-pencere f12): boş tür bloğu değiştirme kipinde klibi değiştirir; boş projede alt çubuk "Ekle" önizlemedeki Kütüphaneden seç', () => {
  const PEN = oku('assets/editor-disa-pencere.js');
  const PC = PEN.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(PC.includes("pc = $(sd && sd.hasAttribute('data-ed-degistir') ? 'ed-degistir-pc' : 'ed-bilgisayar');"), 'kip pencere kapanmadan okunur');
  const bs = islev(PC, 'bosSec');
  assert.ok(bs.indexOf("sd.hasAttribute('data-ed-degistir')") < bs.indexOf('sd.close()'));
  assert.ok(bs.includes("am = T(deg0 ? 'bos_sec_d_deg' : 'bos_sec_d');"), 'açıklama kipe göre her çizimde');
  assert.match(PEN, /bos_sec_d_deg:'Bilgisayarındaki dosyayı doğrudan seçili klibin yerine koyabilirsin\.'/);
  assert.match(PEN, /bos_sec_d_deg:'You can put a file from your computer straight in place of the selected clip\.'/);
  // hedef('ekle') vm
  const els = {};
  const mk = (id, gizli) => { const x = new Dg('button'); x.id = id; x.closest = (q) => (q === '[hidden]' && gizli ? {} : null); els[id] = x; return x; };
  const ctx = { edKok: null };
  ctx.$ = (id) => els[id] || null;
  vm.runInNewContext(islev(PC, 'hedef'), ctx);
  mk('ed-kutuphane', true); mk('ed6-bos-kut', false);
  assert.equal(vm.runInNewContext('hedef("ekle")', ctx), els['ed6-bos-kut'], 'boş projede görünür düğme');
  mk('ed-kutuphane', false); mk('ed6-bos-kut', true);
  assert.equal(vm.runInNewContext('hedef("ekle")', ctx), els['ed-kutuphane'], 'klip varken alttaki grup');
  delete els['ed6-bos-kut']; mk('ed-kutuphane', true);
  assert.equal(vm.runInNewContext('hedef("ekle")', ctx), els['ed-kutuphane'], 'yedek: eski hedef');
  // editor.js pencere kipini işaretler
  assert.ok(ciplak.includes("if(secDlg){if(secDeg)secDlg.setAttribute('data-ed-degistir','');else secDlg.removeAttribute('data-ed-degistir')}"));
});
