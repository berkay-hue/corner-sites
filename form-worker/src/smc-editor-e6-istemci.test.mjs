// node --test src/smc-editor-e6-istemci.test.mjs — Editör E6a (temel düzenleme akışı) istemci testleri.
// 7.1: editor-cizelge.js ekleCok / dogalSirala + "Cut" senaryosu (bol/sil/zamanKlip) + sözleşme (200 klip, 64 KB, varlik:N),
//      editor.js yerel geri al yığını (birleştirme 1,5 sn, 60 kırpma olayı = 1 adım, YEREL_MAX), aiAdim (vm ile kesilip sahte saatle),
//      metinAlaniMi H2 gerilemesi (range/checkbox yazı alanı değil), tek tuş / sürükleme / boyut / sayaç yardımcıları, TR-EN M eşliği.
// 7.2: editor-disa.js sesYerlestir (sahte AudioBuffer rampası), kareEsle (30 fps, sınır karesi sonraki klibe), sinirDenetle (41 klip),
//      klipUyari (181 / 179 sn), C.yerlesim sığdır/doldur.
// Ek: editor-e6.css yalnız token kullanır, ?v sabitleri iki sayfada aynı. Sunucu kodu değişmez.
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
const D = req(fileURLToPath(new URL('assets/editor-disa.js', kok)));
const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
const P = req(fileURLToPath(new URL('assets/editor-ai-panel.js', kok)));
const V = req(fileURLToPath(new URL('assets/varlik.js', kok)));
const ED = oku('assets/editor.js');
const E6CSS = oku('assets/editor-e6.css');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}

const vid = (id, sure) => C.klipYap({ id, tur: 'video', sure });

/* ================= 7.1 ================= */

test('ekleCok: boş projeye 2 video sırayla, i konumuna ekleme, değişiklik yoksa aynı başvuru', () => {
  const bos = [];
  const r = C.ekleCok(bos, [vid(1, 5), vid(2, 4)]);
  assert.equal(r.eklenen, 2); assert.equal(r.atlanan, 0);
  assert.deepEqual(r.klipler.map((k) => k.kaynak), ['varlik:1', 'varlik:2']);
  assert.notEqual(r.klipler, bos); assert.equal(bos.length, 0, 'giriş dizisi değişmez');
  const r2 = C.ekleCok(r.klipler, [vid(3, 2)], 1);
  assert.deepEqual(r2.klipler.map((k) => k.kaynak), ['varlik:1', 'varlik:3', 'varlik:2']);
  const r3 = C.ekleCok(r.klipler, [vid(4, 2)], 99);
  assert.equal(r3.klipler[2].kaynak, 'varlik:4', 'i sona kıstırılır');
  const r4 = C.ekleCok(r.klipler, []);
  assert.equal(r4.klipler, r.klipler); assert.equal(r4.eklenen, 0);
  const r5 = C.ekleCok(r.klipler, [null, 'x', 5]);
  assert.equal(r5.klipler, r.klipler); assert.equal(r5.atlanan, 3, 'nesne olmayanlar atlanır');
});

test('ekleCok: KLIP_MAX (200) sınırı; kalan yer kadar eklenir, 200 klipte reddeder', () => {
  const max = C.SABIT.KLIP_MAX;
  assert.equal(max, 200);
  const dolu = Array.from({ length: max - 1 }, (_, i) => vid(i + 1, 1));
  const r = C.ekleCok(dolu, [vid(900, 1), vid(901, 1), vid(902, 1)]);
  assert.equal(r.eklenen, 1); assert.equal(r.atlanan, 2); assert.equal(r.klipler.length, max);
  const r2 = C.ekleCok(r.klipler, [vid(903, 1)]);
  assert.equal(r2.klipler, r.klipler); assert.equal(r2.eklenen, 0); assert.equal(r2.atlanan, 1);
});

test('dogalSirala: IMG_2 < IMG_10, büyük/küçük harf duyarsız, eşitlikte giriş sırası', () => {
  const d = [{ name: 'IMG_10.mp4' }, { name: 'img_2.mp4' }, { name: 'IMG_1.mp4' }, { name: 'b.mp4' }, { name: 'a.mp4' }];
  assert.deepEqual(C.dogalSirala(d).map((f) => f.name), ['a.mp4', 'b.mp4', 'IMG_1.mp4', 'img_2.mp4', 'IMG_10.mp4']);
  assert.ok(C.dogalKarsilastir('IMG_2', 'IMG_10') < 0);
  const es = [{ name: 'x', k: 1 }, { name: 'X', k: 2 }];
  // Türkçe yerel küçültme I→ı yapar; dosya adlarında büyük/küçük harf eşit sayılmalı (IMG_1 ile img_2 aynı önek)
  assert.ok(C.dogalKarsilastir('IMG_1', 'img_2') < 0 && C.dogalKarsilastir('img_1', 'IMG_2') < 0);
  assert.deepEqual(C.dogalSirala(es).map((f) => f.k), [1, 2]);
  assert.deepEqual(C.dogalSirala(['v10', 'v9'], (s) => s), ['v9', 'v10']);
});

test('"Cut" senaryosu: 20 sn → bol(5) → bol(12) → ortayı sil → 2 klip, 13 sn; zamanKlip(5) kaynakT=12', () => {
  let k = [vid(7, 20)];
  k = C.bol(k, 5); assert.equal(k.length, 2);
  k = C.bol(k, 12); assert.equal(k.length, 3);
  assert.deepEqual(k.map((x) => [x.bas, x.bit]), [[0, 5], [5, 12], [12, 20]]);
  k = C.sil(k, 1);
  assert.equal(k.length, 2);
  assert.equal(C.toplamSure(k), 13);
  const z = C.zamanKlip(k, 5);
  assert.equal(z.index, 1); assert.equal(z.kaynakT, 12);
});

test('sözleşme: dogrula + boyutDurum 64 KB altında, kaynaklar /^varlik:\\d+$/', () => {
  const p = C.yeniProje ? C.yeniProje('9:16') : { surum: 1, oran: '9:16', klipler: [], metinler: [] };
  const r = C.ekleCok(p.klipler || [], C.dogalSirala([{ name: 'b', id: 2 }, { name: 'a', id: 1 }]).map((f) => vid(f.id, 6)));
  const j = Object.assign({}, p, { klipler: C.bol(r.klipler, 3) });
  assert.equal(C.dogrula(j), null, 'dogrula hatasız');
  const b = C.boyutDurum(j);
  assert.ok(b.bayt < 64 * 1024 && !b.asim && !b.uyari);
  for (const x of j.klipler) assert.match(x.kaynak, /^varlik:\d+$/);
});

test('yerel geri al: aynı anahtar <1,5 sn tek adım, farklı anahtar 2 adım, 60 kırpma olayı 1 adım', () => {
  assert.equal(E.BIRLESTIR_MS, 1500);
  let y = E.yerelYigin();
  assert.equal(E.yerelKaydet(y, { v: 0 }, 'kirp:0:bas', 1000), true);
  assert.equal(E.yerelKaydet(y, { v: 1 }, 'kirp:0:bas', 2000), false);
  assert.equal(y.geri.length, 1);
  assert.equal(E.yerelKaydet(y, { v: 2 }, 'kirp:0:bit', 2100), true);
  assert.equal(y.geri.length, 2);
  // 1,5 sn eşiği: zaman her olayda tazelenir (sürekli sürükleme tek adım), ara > 1,5 sn yeni adım
  y = E.yerelYigin();
  for (let i = 0; i < 60; i++) E.yerelKaydet(y, { v: i }, 'kirp:2:bit', 10000 + i * 100);
  assert.equal(y.geri.length, 1, '60 kırpma olayı = 1 adım');
  assert.deepEqual(y.geri[0], { v: 0 }, 'ilk durumu saklar');
  E.yerelKaydet(y, { v: 99 }, 'kirp:2:bit', 10000 + 59 * 100 + 1500);
  assert.equal(y.geri.length, 2, 'tam 1,5 sn sonra yeni adım');
  // anahtarsız değişiklik hep yeni adım
  y = E.yerelYigin();
  E.yerelKaydet(y, { v: 0 }, null, 1); E.yerelKaydet(y, { v: 1 }, null, 2);
  assert.equal(y.geri.length, 2);
});

test('yerel geri al: geri / yinele, YEREL_MAX kırpma, yeni adım ileri yığını temizler', () => {
  const y = E.yerelYigin();
  E.yerelKaydet(y, { v: 0 }, 'a', 0);
  E.yerelKaydet(y, { v: 1 }, 'b', 10);
  const g = E.yerelGeri(y, { v: 2 });
  assert.deepEqual(g, { json: { v: 1 } });
  assert.deepEqual(E.yerelYinele(y, { v: 1 }), { json: { v: 2 } });
  assert.equal(E.yerelYinele(y, {}), null);
  E.yerelGeri(y, { v: 2 });
  E.yerelKaydet(y, { v: 1 }, 'c', 20);
  assert.equal(y.ileri.length, 0, 'yeni adım ileri yığını boşaltır');
  const z = E.yerelYigin();
  assert.equal(E.yerelGeri(z, {}), null);
  for (let i = 0; i < E.YEREL_MAX + 7; i++) E.yerelKaydet(z, { v: i }, null, i);
  assert.equal(z.geri.length, E.YEREL_MAX);
  assert.deepEqual(z.geri[0], { v: 7 }, 'en eski adımlar düşer');
});

test('aiAdim (vm, sahte saat): panel varken aynı anahtar <1,5 sn tek AI.adim; panel yokken yerel yığına yazar', () => {
  const kaynak = kes(ED, 'function aiAdim(anahtar){');
  const kur = (AI) => {
    const ctx = { AI, aiYaziyor: false, aiSon: { a: null, t: 0 }, S: { proje: { json: { v: 0 } } }, YY: E.yerelYigin(),
      yerelKaydet: E.yerelKaydet, Date: { now: () => ctx.saat }, saat: 5000 };
    vm.createContext(ctx);
    vm.runInContext(kaynak, ctx);
    return ctx;
  };
  const adimlar = [];
  const c1 = kur({ adim: (j) => adimlar.push(j) });
  for (let i = 0; i < 60; i++) { c1.saat = 5000 + i * 50; c1.aiAdim('kirp:0:bit'); }
  assert.equal(adimlar.length, 1, '60 kırpma = 1 AI adımı');
  c1.saat += 100; c1.aiAdim('kirp:1:bas');
  assert.equal(adimlar.length, 2, 'farklı anahtar yeni adım');
  c1.saat += 1600; c1.aiAdim('kirp:1:bas');
  assert.equal(adimlar.length, 3, '1,5 sn sonra yeni adım');
  c1.aiYaziyor = true; c1.aiAdim('x');
  assert.equal(adimlar.length, 3, 'AI yazarken adım yok');

  const c2 = kur(null);
  for (let i = 0; i < 60; i++) { c2.saat = 9000 + i * 50; c2.aiAdim('kirp:0:bit'); }
  assert.equal(c2.YY.geri.length, 1, 'AI paneli yokken de 60 kırpma = 1 yerel adım');
  c2.saat += 10; c2.aiAdim('sil');
  assert.equal(c2.YY.geri.length, 2);
});

test('kırpma geri al anahtarı klip ve uç başına (kirp:sec:uç)', () => {
  assert.ok(ED.includes("'kirp:'+S.sec+':'+an"));
});

test('metinAlaniMi (H2 gerilemesi): range/checkbox/radio/button yazı alanı değil; text/textarea/select/contenteditable öyle', () => {
  for (const f of [P.metinAlaniMi, E.metinAlaniYedek]) {
    assert.equal(f({ tagName: 'INPUT', type: 'range' }), false);
    assert.equal(f({ tagName: 'INPUT', type: 'checkbox' }), false);
    assert.equal(f({ tagName: 'INPUT', type: 'radio' }), false);
    assert.equal(f({ tagName: 'INPUT', type: 'button' }), false);
    assert.equal(f({ tagName: 'input', type: 'text' }), true);
    assert.equal(f({ tagName: 'INPUT', type: '' }), true, 'tür yoksa text');
    assert.equal(f({ tagName: 'INPUT', type: 'number' }), true);
    assert.equal(f({ tagName: 'TEXTAREA' }), true);
    assert.equal(f({ tagName: 'SELECT' }), true);
    assert.equal(f({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(f({ tagName: 'DIV' }), false);
    assert.equal(f(null), false);
  }
  // vm ile kesilen kaynak da aynı (e1a kes kalıbı)
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(kes(oku('assets/editor-ai-panel.js'), 'var METIN_INPUT=').split('\n')[0] + kes(oku('assets/editor-ai-panel.js'), 'function metinAlaniMi(t){'), ctx);
  assert.equal(ctx.metinAlaniMi({ tagName: 'INPUT', type: 'range' }), false);
  assert.equal(ctx.metinAlaniMi({ tagName: 'TEXTAREA' }), true);
});

test('kısayollar: tekTus (S böl, Boşluk oynat), kisayolYedek, boslukHedefMi', () => {
  assert.equal(E.tekTus({ key: 's' }), 'bol');
  assert.equal(E.tekTus({ key: 'S' }), 'bol');
  assert.equal(E.tekTus({ key: ' ' }), 'oynat');
  assert.equal(E.tekTus({ key: 'x', code: 'Space' }), 'oynat');
  assert.equal(E.tekTus({ key: 's', metaKey: true }), null);
  assert.equal(E.tekTus({ key: 's', ctrlKey: true }), null);
  assert.equal(E.tekTus({ key: 's', altKey: true }), null);
  assert.equal(E.tekTus({ key: 's', repeat: true }), null);
  assert.equal(E.tekTus({ key: 'a' }), null);
  assert.equal(E.kisayolYedek({ key: 'z', metaKey: true }), 'geri');
  assert.equal(E.kisayolYedek({ key: 'z', metaKey: true, shiftKey: true }), 'yinele');
  assert.equal(E.kisayolYedek({ key: 'y', ctrlKey: true }), 'yinele');
  assert.equal(E.kisayolYedek({ key: 'z' }), null);
  assert.equal(E.kisayolYedek({ key: 'z', ctrlKey: true, altKey: true }), null);
  // panel kisayol ile yedek aynı kararı verir
  for (const ev of [{ key: 'z', metaKey: true }, { key: 'Z', ctrlKey: true, shiftKey: true }, { key: 'y', ctrlKey: true }, { key: 'q', metaKey: true }]) {
    assert.equal(E.kisayolYedek(ev), P.kisayol(ev));
  }
  const at = (rol) => ({ tagName: 'DIV', getAttribute: (k) => (k === 'role' ? rol : null) });
  assert.equal(E.boslukHedefMi(null), true);
  assert.equal(E.boslukHedefMi({ tagName: 'INPUT', type: 'range' }), true, 'kırpma sürgüsünde Boşluk oynatır');
  assert.equal(E.boslukHedefMi({ tagName: 'INPUT', type: 'text' }), false);
  assert.equal(E.boslukHedefMi({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(E.boslukHedefMi({ tagName: 'BUTTON' }), false);
  assert.equal(E.boslukHedefMi({ tagName: 'A' }), false);
  assert.equal(E.boslukHedefMi({ tagName: 'SUMMARY' }), false);
  assert.equal(E.boslukHedefMi({ tagName: 'TEXTAREA' }), false);
  assert.equal(E.boslukHedefMi(at('button')), false);
  assert.equal(E.boslukHedefMi(at(null)), true);
  // klip düğmesi (data-ed6-bosluk="1") Boşluk'ta oynatır; araç çubuğu düğmeleri etkinleşmeye devam eder
  const klipD = { tagName: 'BUTTON', getAttribute: (k) => (k === 'data-ed6-bosluk' ? '1' : null) };
  assert.equal(E.boslukHedefMi(klipD), true);
  assert.equal(E.boslukHedefMi({ tagName: 'BUTTON', getAttribute: () => null }), false);
});

test('Delete/Backspace kısayolu: tekTus "sil"; değiştiricide yok; Sil düğmesi aria-keyshortcuts sözü tutulur', () => {
  assert.equal(E.tekTus({ key: 'Delete' }), 'sil');
  assert.equal(E.tekTus({ key: 'Backspace' }), 'sil');
  assert.equal(E.tekTus({ key: 'Delete', shiftKey: true }), null);
  assert.equal(E.tekTus({ key: 'Delete', ctrlKey: true }), null);
  assert.equal(E.tekTus({ key: 'Backspace', metaKey: true }), null);
  assert.equal(E.tekTus({ key: 'Delete', repeat: true }), null);
  const dinle = kes(ED, 'function tekTusDinle(');
  assert.match(dinle, /k==='sil'/);
  assert.match(dinle, /klipSil\(S\.sec\)/);
  assert.match(dinle, /ev\.currentTarget!==U\.cb/, 'Backspace yalnız çizelge bölümünde');
  assert.match(ED, /ab\('sil','sil_kisa','Delete'/);
});

test('tr-locale: editör yardımcılarında argümansız harf dönüşümü ve lint-izin yok', () => {
  const PS = oku('assets/editor-ai-panel.js');
  for (const [src, ad] of [[ED, 'function metinAlaniYedek('], [ED, 'function boslukHedefMi('], [PS, 'function metinAlaniMi(']]) {
    const f = kes(src, ad);
    assert.ok(!/lint-izin/.test(f), ad + ' lint-izin');
    assert.ok(!/\.to(Upper|Lower)Case\(\)/.test(f), ad + ' argümansız dönüşüm');
  }
});

test('sürükle-bırak ve boyut: dosyaSurukleMi, buyukMu (varlik.js TUR_MAX.video), sinirAsim', () => {
  assert.equal(E.dosyaSurukleMi({ types: ['Files'] }), true);
  assert.equal(E.dosyaSurukleMi({ types: ['text/plain'] }), false);
  assert.equal(E.dosyaSurukleMi({ types: { contains: (t) => t === 'Files' } }), true);
  assert.equal(E.dosyaSurukleMi(null), false);
  assert.equal(E.dosyaSurukleMi({}), false);
  const max = V.TUR_MAX.video;
  assert.equal(max, 50e6);
  assert.equal(E.buyukMu({ size: max + 1 }, max), true);
  assert.equal(E.buyukMu({ size: max }, max), false);
  assert.equal(E.buyukMu({}, max), false);
  assert.equal(E.buyukMu({ size: 1 }, 0), false);
  assert.deepEqual(E.sinirAsim(41, 40), { asim: true, fazla: 1 });
  assert.deepEqual(E.sinirAsim(40, 40), { asim: false, fazla: 0 });
  assert.deepEqual(E.sinirAsim(3, 40), { asim: false, fazla: 0 });
  // 50 MB sabiti editor.js'e yazılmaz (sınır varlik.js'ten okunur)
  assert.ok(!/50e6|52428800|50000000/.test(ED));
});

test('M sözlüğü: TR ve EN aynı anahtarlar, E6a metinleri ikisinde de dolu', () => {
  assert.deepEqual(Object.keys(E.M.tr).sort(), Object.keys(E.M.en).sort());
  assert.deepEqual(Object.keys(D.M.tr).sort(), Object.keys(D.M.en).sort());
  const e6 = ['arac', 'geri_al', 'yinele', 'bol_kisa', 'sil_kisa', 'sayac', 'sinir_asim', 'uzun_uyari', 'birak_b', 'birak_alt', 'pc_sec',
    'kut_sec', 'kaplama', 'video_buyuk', 'cok_eklendi', 'yer_hata', 'sil_geri', 'sec_cok', 'sec_ipucu', 'kisayol_ipucu',
    'sec_yok', 'birak_kapali', 'birak_mesgul', 'yer_iptal', 'yer_iptal_suruyor', 'bolunemez'];
  for (const a of e6) for (const dil of ['tr', 'en']) assert.ok(typeof E.M[dil][a] === 'string' && E.M[dil][a].trim(), dil + '.' + a);
  for (const dil of ['tr', 'en']) assert.ok(D.M[dil].klip_uzun.includes('{d}'));
  // Kütüphane'de kısaltma aracı yok: metin olmayan bir özelliğe yönlendirmez
  const DS = oku('assets/editor-disa.js');
  for (const src of [ED, DS]) assert.ok(!/Kütüphane'de kısalt|Kütüphane\\'de kısalt|trim it in the Library/.test(src));
  for (const dil of ['tr', 'en']) assert.ok(E.M[dil].uzun_uyari.includes('{m}') || E.M[dil].uzun_uyari.includes('{d}') || /\d/.test(E.M[dil].uzun_uyari)); // E6c-ek: {m} = D.metin uyarısı
});

test('bırakma ve yükleme: bekleyen dosyalar yalnız kendi projesine, yükleme satırları çizelgede, eski genel ilerleme yok', () => {
  const kur = kes(ED, 'function projeKur(');
  assert.match(kur, /bekleyen\.id===p\.id|p\.id===bekleyen\.id/);
  assert.match(ED, /cb\.appendChild\(yerK\)/);
  assert.ok(!/function ilerle\(/.test(ED), 'genel ilerleme kaldırıldı');
  assert.match(ED, /T\('birak_kapali'\)/);
  assert.match(ED, /T\('birak_mesgul'\)/);
  assert.match(ED, /yer_iptal_suruyor/);
});

/* ================= 7.2 ================= */

function sahteBuf(sr, uzunluk, kanal, doldur) {
  const v = Array.from({ length: kanal }, () => new Float32Array(uzunluk));
  if (doldur) for (const d of v) for (let i = 0; i < uzunluk; i++) d[i] = doldur(i);
  return { sampleRate: sr, numberOfChannels: kanal, length: uzunluk, getChannelData: (c) => v[c] };
}

test('sesYerlestir: A[0-4] B[2-6] A[8-10] rampası doğru yere düşer (±1 örnek, sınır yumuşatması hariç)', () => {
  const sr = 1000; // örnek değeri = kaynak zamanı (sn)
  const A = sahteBuf(sr, 12 * sr, 1, (i) => i / sr);
  const B = sahteBuf(sr, 8 * sr, 2, (i) => i / sr);
  const kl = [
    Object.assign(vid(1, 12), { bas: 0, bit: 4 }),
    Object.assign(vid(2, 8), { bas: 2, bit: 6 }),
    Object.assign(vid(1, 12), { bas: 8, bit: 10 }),
  ];
  assert.equal(C.toplamSure(kl), 10);
  const out = sahteBuf(sr, 10 * sr, 2);
  D.sesYerlestir(out, kl, C.varlikId('varlik:1'), A, C);
  D.sesYerlestir(out, kl, C.varlikId('varlik:2'), B, C);
  const KENAR = 96, tol = 1 / sr + 1e-6;
  const bolgeler = [[0, 4, 0], [4, 8, 2], [8, 10, 8]]; // [çıktı bas, bit, kaynak bas]
  for (const ch of [0, 1]) {
    const o = out.getChannelData(ch);
    for (const [b, e, kb] of bolgeler) {
      for (let i = b * sr + KENAR + 1; i < e * sr - KENAR - 1; i += 37) {
        const bek = kb + (i - b * sr) / sr;
        assert.ok(Math.abs(o[i] - bek) <= tol, `kanal ${ch} t=${i / sr}: ${o[i]} ≠ ${bek}`);
      }
      // sınırda yumuşatma: klibin ilk örneği 0'a iner (tık yok)
      assert.ok(Math.abs(o[b * sr]) < 1e-6, 'klip başı sessiz');
    }
  }
});

test('kareEsle: 30 fps her kare doğru klip/kaynak zamanına; sınır karesi sonraki klibe ait', () => {
  const kl = [
    Object.assign(vid(1, 12), { bas: 0, bit: 4 }),
    Object.assign(vid(2, 8), { bas: 2, bit: 6 }),
    Object.assign(vid(1, 12), { bas: 8, bit: 10 }),
  ];
  const fps = 30;
  for (let f = 0; f < 10 * fps; f++) {
    const t = f / fps, r = D.kareEsle(kl, t, C);
    const i = t < 4 ? 0 : t < 8 ? 1 : 2;
    const kb = [0, 2, 8][i], cb = [0, 4, 8][i];
    assert.equal(r.index, i, 'kare ' + f);
    assert.equal(r.id, C.varlikId(kl[i].kaynak));
    assert.equal(r.tur, 'video');
    assert.ok(Math.abs(r.kaynakT - (kb + t - cb)) <= 5e-4 + 1e-9, `kare ${f}: ${r.kaynakT}`); // 3 ondalık
  }
  assert.equal(D.kareEsle(kl, 4, C).index, 1, 't=4 sınırı B');
  assert.equal(D.kareEsle(kl, 4, C).kaynakT, 2);
  assert.equal(D.kareEsle(kl, 8, C).index, 2, 't=8 sınırı ikinci A');
});

test('sinirDenetle: 41 klip → sinir_klip_sayi; klipUyari 181 sn uyarı, 179 sn yok, görselde yok', () => {
  const kl = Array.from({ length: 41 }, (_, i) => vid(i + 1, 1));
  const r = D.sinirDenetle({ oran: '9:16', klipler: kl }, C);
  assert.equal(r.kod, 'sinir_klip_sayi');
  assert.deepEqual(r.p, { n: 41, m: 40 });
  assert.equal(D.sinirDenetle({ oran: '9:16', klipler: kl.slice(0, 40) }, C), null);
  assert.equal(D.sinirDenetle({ oran: '9:16', klipler: [] }, C).kod, 'bos');
  assert.equal(D.sinirDenetle({ oran: '9:16', klipler: [vid(1, 181)] }, C).kod, 'sinir_klip_sure');
  const u = D.klipUyari(vid(1, 181), C);
  assert.equal(u.kod, 'klip_uzun'); assert.equal(u.p.m, 180); assert.equal(u.p.d, 3);
  assert.equal(D.klipUyari(vid(1, 179), C), null);
  assert.equal(D.klipUyari(vid(1, 10), 181).kod, 'klip_uzun', 'kaynak süresi sayı olarak verilebilir');
  assert.equal(D.klipUyari(vid(1, 10), 179), null);
  assert.equal(D.klipUyari(C.klipYap({ id: 3, tur: 'gorsel', sure: 3 }), 999), null);
  assert.equal(D.klipUyari(null, C), null);
  // uyarı metni dışa aktarmadan önce çizelgede kullanılır
  assert.ok(ED.includes('klipUyari('), 'editor.js klipUyari kullanır');
  assert.ok(ED.includes('sinirAsim('), 'editor.js sayaçta sinirAsim kullanır');
});

test('C.yerlesim: 1920×1080 ve 1080×1920 kaynak 9:16 (1080×1920) projede sığdır / doldur', () => {
  const o = C.oranBoyut('9:16', 1080);
  assert.deepEqual([o.w, o.h], [1080, 1920]);
  const yatay = C.yerlesim(1920, 1080, 1080, 1920, 'sigdir');
  assert.ok(Math.abs(yatay.w - 1080) < 1e-9 && Math.abs(yatay.h - 607.5) < 1e-9);
  assert.ok(Math.abs(yatay.x) < 1e-9 && Math.abs(yatay.y - 656.25) < 1e-9, 'letterbox ortalı');
  const yd = C.yerlesim(1920, 1080, 1080, 1920, 'kapla');
  assert.ok(Math.abs(yd.h - 1920) < 1e-9 && Math.abs(yd.w - 3413.333333333) < 1e-6);
  assert.ok(Math.abs(yd.x - (1080 - yd.w) / 2) < 1e-9 && Math.abs(yd.y) < 1e-9);
  for (const kip of ['sigdir', 'kapla']) assert.deepEqual(C.yerlesim(1080, 1920, 1080, 1920, kip), { x: 0, y: 0, w: 1080, h: 1920 });
  assert.deepEqual(C.yerlesim(0, 0, 1080, 1920, 'sigdir'), { x: 0, y: 0, w: 1080, h: 1920 });
});

/* ================= sayfa / CSS ================= */

test('editor-e6.css yalnız token: ham renk yok, z-index token, editor.css\'ten sonra iki sayfada ?v=f3', () => {
  const css = E6CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css), 'ham hex renk yok');
  assert.ok(!/\brgba?\(|\bhsla?\(/.test(css), 'ham rgb/hsl yok');
  for (const m of css.matchAll(/z-index\s*:\s*([^;}]+)/g)) assert.match(m[1].trim(), /^var\(--ck-z-[a-z-]+\)$/);
  for (const dil of ['tr', 'en']) {
    const s = SAYFA[dil];
    const i6 = s.indexOf('/assets/editor-e6.css?v=f9'), i0 = s.indexOf('/assets/editor.css?v=');
    assert.ok(i6 > 0 && i0 > 0 && i6 > i0, dil + ': editor-e6.css editor.css\'ten sonra');
    assert.equal(s.split('editor-e6.css').length - 1, 1, dil + ': tek bağlantı');
    for (const v of ['editor-cizelge.js?v=f7', 'editor-iz.js?v=f3', 'editor-disa.js?v=f10', 'editor-ai-panel.js?v=f14', 'editor.js?v=f48']) assert.ok(s.includes(v), dil + ' ' + v);
  }
  assert.ok(ED.startsWith('/* editor.js?v=f48'), 'editor.js başlık sürümü');
});

test('E6a eklemeleri innerHTML kullanmaz', () => {
  assert.ok(!/\.innerHTML\s*=/.test(ED));
});

test('pasif Böl tıklaması görünür bildirim verir: kit document yakalamasından önce window yakalamasında', () => {
  // kit/panel/js/bilesenler.js aria-disabled tıklamasını document yakalama aşamasında durdurur; düğmenin kendi click'i çalışmaz
  const KIT = readFileSync(new URL('../../kit/panel/js/bilesenler.js', import.meta.url), 'utf8');
  assert.match(KIT, /pasifMi\(hedef\)\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); \}/);
  const i = ED.indexOf('function bolPasifDinle(');
  assert.ok(i > 0, 'bolPasifDinle var');
  const g = ED.slice(i, ED.indexOf('function aracKur(', i));
  assert.match(g, /kok\.addEventListener\('click',/);
  assert.match(g, /\},true\);/, 'yakalama aşaması');
  assert.match(g, /bolUyar\(\);\n\s*\},true\);/, 'pasif Böl satır içi notu açar');
  assert.match(ED, /function aracKur\(\)\{\s*bolPasifDinle\(\);/);
  // E8: not araç çubuğunun yanında (sayfa başı afişi değil); sonraki işlemde kalkar
  const u = ED.slice(ED.indexOf('function bolUyar('), ED.indexOf('function aracKur('));
  assert.match(u, /A\.bn\.textContent=T\('bolunemez'\);A\.bn\.hidden=false;duyur\(T\('bolunemez'\)\)/);
  assert.match(u, /function bolGizle\(\)\{var A=U\.arac;if\(A&&!A\.bn\.hidden\)\{A\.bn\.hidden=true;/);
  assert.match(ED, /if\(y===k\)\{bolUyar\(\);return\}/, 'bol() da notu kullanır');
  assert.match(ED, /aracCiz\(true\);bolGizle\(\);/, 'degisti notu kapatır');
  assert.match(ED, /bolGizle\(\);cizelgeCiz\(true\);seciliCiz\(\);/, 'seçim değişimi notu kapatır');
  assert.match(ED, /pasif\(A\.b,!bolOk\);if\(bolOk\)bolGizle\(\);/, 'Böl yeniden mümkün olunca kapanır');
  assert.equal((ED.match(/a\.bildir\(T\('bolunemez'\)/g) || []).length, 1, 'yalnız araç çubuğu yokken yedek');
});
