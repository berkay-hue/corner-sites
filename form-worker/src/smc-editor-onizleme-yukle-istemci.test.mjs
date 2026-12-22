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
  vm.runInNewContext(['secIndeksler', 'degNeden', 'pasif', 'ekleCiz', 'ekleOdak', 'degPasifDinle'].map((a) => islev(ED, a)).join('\n') + '\nvar degPasifKur=false;', ctx);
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
    ikon: () => new Dg('svg'), dosyalarEkle: (f, k) => eklenen.push([f, k]) };
  ctx.el = (tag, cls, txt) => { const x = new Dg(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
  ctx.kaplamaEl = null;
  Dg.prototype.querySelector = function () { return this.children[0] && this.children[0].children[1]; };
  vm.runInNewContext(['kaplamaGoster', 'editorGizli', 'dlgAcik'].map((a) => islev(ED, a)).join('\n') + islevImza(ED, 'function birak(dosyalar,konum){'), ctx);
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
  // alan içindeki sürükleme iletisi mevcut kaplama metni
  assert.ok(ciplak.includes("bosO.appendChild(el('p','ed-oniz-bos-m',T('kaplama'),{'aria-hidden':'true'}));"));
});

/* ---------- Klibi değiştir uygulama: sıra/katman korunur, kesim sıfırlanır, tek Geri al ---------- */
function degOrtam(klipler, ek = {}) {
  const duyuru = [], bildirim = [], uyar = [];
  const ctx = { S: { proje: { json: { surum: 1, oran: '9:16', klipler, metinler: [{ metin: 'Merhaba', konum: 'alt', bas: 0, sure: 2 }], muzik: { kaynak: 'varlik:50' } } }, sec: 0 },
    T: T('tr'), a: { bildir: (m, t) => bildirim.push([m, t]) }, duyur: (m) => duyuru.push(m), eklemeUyar: (k, h) => uyar.push([k, h]),
    degisti: () => { ctx.degisti_n = (ctx.degisti_n || 0) + 1; }, silGizle: () => {}, AI: null, aiYaziyor: false, YY: E.yerelYigin(),
    yerelKaydet: E.yerelKaydet, kopya: (o, e) => Object.assign({}, o, e), klipDegistir: E.klipDegistir, aiSon: { a: null, t: 0 }, Date, ...ek };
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
});

/* ---------- yükleme akışı yeniden kullanılır: dosyalarEkle deg kipi ---------- */
function yukleOrtam(klipler, hazir) {
  const satirlar = [], uygulanan = [], eklenen = [];
  const ctx = { S: { proje: { json: { klipler } } }, ORNEK: false, yerParti: 1, T: T('tr'), a: { bildir: () => {} }, SB: Cz.SABIT, C: Cz,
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
  const ctx = { ORNEK: false, secDlg: {}, secIz: {}, SB: Cz.SABIT, T: T('tr'), a: { dlgAc: (d, b) => acilan.push(b), bildir: (m) => bildirim.push(m) },
    d: { getElementById: (id) => (id === 'ed6-sec-ipucu' ? ipucu : null) }, secYukle: () => {} };
  ctx.kl = () => Array.from({ length: Cz.SABIT.KLIP_MAX }, () => ({}));
  vm.runInNewContext('var secDeg=null,secBasEl=BAS;' + islev(ED, 'secKipYaz') + islev(ED, 'secAc'), Object.assign(ctx, { BAS: baslik }));
  vm.runInNewContext('secAc("dug",{x:1})', ctx);
  assert.deepEqual(acilan, ['dug'], 'klip sınırı doluyken de açılır (sayı değişmez)');
  assert.equal(baslik.textContent, E.M.tr.degistir); assert.equal(ipucu.textContent, E.M.tr.degistir_ipucu);
  vm.runInNewContext('secAc("ekle")', ctx);
  assert.deepEqual(bildirim, [E.M.tr.klip_max.replace('{n}', String(Cz.SABIT.KLIP_MAX))], 'eklemede sınır denetimi sürer');
  vm.runInNewContext('secDeg=null;secKipYaz()', ctx);
  assert.equal(baslik.textContent, E.M.tr.kutuphane); assert.equal(ipucu.textContent, E.M.tr.sec_ipucu);
  // HTML başlığı ekleme kipindeki metinle aynı (kapanışta geri yazılan metin)
  assert.ok(oku('editor.html').includes('id="ed-sec-b" tabindex="-1">' + E.M.tr.kutuphane + '</h2>'));
  assert.ok(oku('en/editor.html').includes('id="ed-sec-b" tabindex="-1">' + E.M.en.kutuphane + '</h2>'));
  // kaynak: tek seçim, çift tık / Enter hemen koyar, birincil metni, kapanışta kip sıfırlanır, değiştirme dalı
  assert.ok(ciplak.includes('else if(secDeg)secSecim=[{x:x,b:b}];'));
  assert.ok(ciplak.includes('if(secDeg){secSecim=[{x:x,b:b}];secCiz();secHepsiEkle();return}'));
  assert.ok(ciplak.includes("secCokB.textContent=secDeg?T(n?'degistir_uygula':'degistir_sec_yok'):"));
  assert.ok(ciplak.includes("secDlg.addEventListener('close',function(){secSira++;secOturum++;if(secDeg){secDeg=null;secKipYaz()}secSifirla();"));
  assert.match(islev(ciplak, 'secHepsiEkleSureli'), /if\(secDeg\)\{[^]*?secDlg\.close\(\);degistirUygula\(dh,dk,/);
});

/* ---------- birincil kuralı ---------- */
test('birincil: boş projede Kaydet kirli olsa da ikincil (önizlemedeki "Bilgisayardan seç" data-birincil); klip varken kirli Kaydet birincil', () => {
  const kb = new Dg('button'); kb.className = 'btn btn-cizgi';
  let birincil = 0;
  const ctx = { U: { kaydetB: kb, kayitDurum: new Dg('span') }, S: { proje: { json: { klipler: [] }, kayitli: 'x', ad: 'a', kayitliAd: 'a' }, kaydedildi: false },
    C: { serilestir: () => 'y' }, T: T('tr'), cikisDinle: true, kok: { addEventListener() {}, removeEventListener() {}, smcBirincil: () => birincil++ } };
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
  assert.ok(i("var bosO=el('div','ed-oniz-bos',null,{id:'ed-oniz-bos',role:'group','aria-labelledby':'ed-oniz-bos-b'});bosO.hidden=true;") < i('tk.appendChild(bosO);'));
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
  assert.ok(pg.includes("bosO.addEventListener('click',function(ev){var t=ev.target;if(t&&t.closest&&t.closest('button'))return;pcB.click()});"));
  assert.ok(!/bosO[^;]*tabindex/.test(pg));
  assert.ok(pg.includes("bosPc.addEventListener('click',function(){pcB.click()});"));
  assert.ok(pg.includes("bosKut.addEventListener('click',function(){secAc(bosKut)});"));
});

test('alan tıklaması (vm): boş yere tıklama dosya seçiciye gider, düğmeye tıklama alanı ikinci kez tetiklemez', () => {
  const pg = islev(ED, 'projeGoster');
  const m = /bosO\.addEventListener\('click',(function\(ev\)\{[^\n]*?pcB\.click\(\)\})\);/.exec(pg);
  assert.ok(m);
  const pcB = new Dg('button');
  const f = vm.runInNewContext('(' + m[1] + ')', { pcB });
  const alan = new Dg('div'), dugme = new Dg('button'), ic = new Dg('span'); alan.appendChild(dugme); dugme.appendChild(ic);
  f({ target: alan }); assert.equal(pcB.tikla, 1);
  f({ target: ic }); f({ target: dugme }); assert.equal(pcB.tikla, 1, 'düğmenin kendi işi');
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
  // mobil alt çubuk "Ekle" #ed-kutuphane'yi tıklar: düğme gizli gruptayken de DOM'da
  assert.ok(oku('assets/editor-disa-pencere.js').includes("if (ad === 'ekle') return $('ed-kutuphane');"));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\./.test(pg));
});

test('metinler: yeni anahtarlar TR + EN dolu, sözlükler eş; TR sen dili, kod yok', () => {
  assert.deepEqual(Object.keys(E.M.tr).sort(), Object.keys(E.M.en).sort());
  for (const k of ['ekle_grup', 'cizelge_bos', 'degistir', 'degistir_pc', 'degistir_kut', 'degistir_neden', 'degistir_tek', 'degistirildi', 'degistir_kayip', 'degistir_ipucu', 'degistir_uygula', 'degistir_sec_yok', 'degistir_sec_neden'])
    for (const dil of ['tr', 'en']) assert.ok(typeof E.M[dil][k] === 'string' && E.M[dil][k].trim() && !/_[a-z]+_|\b[a-z]+_[a-z]+\b/.test(E.M[dil][k]), dil + '.' + k);
  assert.equal(E.M.tr.degistir, 'Klibi değiştir'); assert.equal(E.M.en.degistir, 'Replace clip');
  assert.match(E.M.tr.degistir_ipucu, /seç\./); assert.match(E.M.tr.degistir_ipucu, /metin, ses ve geçişler kalır/);
});

/* ---------- CSS ---------- */
test('CSS (editor.css son bölüm): yükleme alanı tuvalle aynı hücre, koyu zeminde açık metin/odak, sürükleme vurgusu, gizleme kuralları, şerit; yalnız belirteç', () => {
  const bas = '/* ---------------- f18 · Önizlemeden yükle + Klibi değiştir (Berkay 22.12) ---------------- */';
  const b = ECSS.slice(ECSS.indexOf(bas));
  assert.ok(ECSS.indexOf(bas) > 0 && ECSS.lastIndexOf('/* ----------------') === ECSS.indexOf(bas), 'dosya sonunda bölüm başlığıyla');
  assert.ok(b.includes('.ed-tuval-k--bos>.ed-tuval,.ed-tuval-k--bos>.ed-oniz-bos{grid-area:1 / 1}'));
  assert.match(b, /\.ed-oniz-bos\{--focus:var\(--renk-gc-gece-fg\);[^}]*color:var\(--renk-gc-gece-fg\)/);
  assert.ok(b.includes('.ed-oniz-bos-not{max-inline-size:34ch;font:var(--t-13);color:var(--renk-beyaz-60)}'));
  assert.ok(b.includes('.ed-oniz-bos .btn:not([data-ck-birincil]){background:transparent;border-color:var(--renk-beyaz-40);color:var(--renk-gc-gece-fg)}'));
  assert.ok(b.includes('.ed-oniz-bos--surukle>:not(.ed-oniz-bos-m){visibility:hidden}'), 'sürüklerken yükseklik değişmez');
  assert.ok(b.includes('.ed-oynat-sira[hidden],.ed-ekle[hidden],.ed-duzen .ed-ayar>.ed-ekle[hidden]{display:none}'));
  assert.ok(b.includes('@container (max-width:16rem){.ed-oniz-bos-kut{display:none}}'));
  assert.ok(b.includes('.ed-cizelge-bos[hidden]{display:none}'));
  assert.match(b, /@media \(forced-colors:active\)\{[^]*\.ed-oniz-bos,\.ed-cizelge-bos\{border-color:CanvasText;color:CanvasText\}/);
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

test('?v: editor.js f32, editor.css f18 — başlıklar, TR/EN sayfada tek, eski sürüm yok', () => {
  assert.ok(ED.startsWith('/* editor.js?v=f32 '));
  assert.ok(ECSS.startsWith('/* editor.css?v=f18 '));
  for (const f of ['editor.html', 'en/editor.html']) {
    const h = oku(f);
    assert.equal(h.split('/assets/editor.js?v=f32" defer').length - 1, 1, f);
    assert.equal(h.split('/assets/editor.css?v=f18"').length - 1, 1, f);
    assert.ok(!/\/assets\/editor\.js\?v=f3[01]"|\/assets\/editor\.css\?v=f1[67]"/.test(h), f + ' eski ?v');
  }
});
