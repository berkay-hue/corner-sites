// node --test src/smc-editor-e1b-istemci.test.mjs — SMC Editör E1b istemci (21.12): cihazda MP4 dışa aktarma + metin katmanı.
// sites/app.socialmediacorner.co/assets/editor-disa.js (window.smcEditorDisa) + editor-cizelge.js metin işlevleri + editor-oynat metinCiz.
// - Sınırlar (kod sabiti): kaynak klip ≤ 3 dk, çıktı ≤ 3 dk, ≤ 40 klip, ≤ 1080p; aşımda TR/EN uyarı ve dışa aktarma BAŞLAMAZ (ağ yok).
// - Çıktı anı → klip (sıra) + kaynak anı (kesim): kareEsle ve aktar içindeki gerçek seek hedefleri.
// - Metin katmanı yarı açık zaman penceresi [bas, bas+sure), doğrulama, ekle/güncelle/sil, sunucu varlık taramasına takılmama.
// - Varlık denetimi: dışa aktarma başında her varlık için taze imza; 404/403/410'da klip numaralı uyarı, kodlama başlamaz, klip atlanmaz.
// - İptal: AbortController; kodlama ortasında iptal → tüm <video>/<img> öğeleri bırakılır (src kaldırılır + load()), AudioContext kapanır.
// - Hata metni ham ayrıntı sızdırmaz; güvenli dosya adı; indirme objectURL'yi geri alır; TR/EN sözlük eşliği; kaynak + sayfa denetimleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const A = '../../sites/app.socialmediacorner.co/';
const D = req(A + 'assets/editor-disa.js');
const C = req(A + 'assets/editor-cizelge.js');
const O = req(A + 'assets/editor-oynat.js');
const K = req(A + 'assets/video-kodla.js');
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const DISA = oku('assets/editor-disa.js');
const ED = oku('assets/editor.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

const vk = (id, bas, bit, sure) => ({ kaynak: 'varlik:' + id, tur: 'video', bas, bit, sure });
const gk = (id, bit) => ({ kaynak: 'varlik:' + id, tur: 'gorsel', bas: 0, bit });
const proje = (klipler, ek) => Object.assign({ surum: 1, oran: '9:16', klipler }, ek || {});

/* ---------- sınırlar ---------- */
test('sınır sabitleri: 3 dk klip, 3 dk çıktı, 40 klip, 1080p', () => {
  assert.deepEqual({ ...D.SINIR }, { KLIP_SN: 180, CIKTI_SN: 180, KLIP_MAX: 40, KISA: 1080 });
  assert.ok(Object.isFrozen(D.SINIR));
});

test('sınır uyarıları: boş, klip sayısı, klip kaynağı, çıktı süresi, çözünürlük; sınırda geçer', () => {
  assert.deepEqual(D.sinirDenetle(proje([]), C), { kod: 'bos' });
  assert.deepEqual(D.sinirDenetle(null, C), { kod: 'bos' });
  const kirk = Array.from({ length: 40 }, (_, i) => vk(i + 1, 0, 1, 1));
  assert.equal(D.sinirDenetle(proje(kirk), C), null);
  assert.deepEqual(D.sinirDenetle(proje(kirk.concat([vk(99, 0, 1, 1)])), C), { kod: 'sinir_klip_sayi', p: { n: 41, m: 40 } });
  // kaynak dosya 181 sn (kesim kısa olsa da: ses tüm dosyadan çözülür)
  assert.deepEqual(D.sinirDenetle(proje([vk(1, 0, 2, 2), vk(2, 0, 5, 181)]), C), { kod: 'sinir_klip_sure', p: { n: 2, s: 181, m: 180 } });
  assert.equal(D.sinirDenetle(proje([vk(1, 0, 5, 180)]), C), null);
  // sure yoksa bit
  assert.equal(D.sinirDenetle(proje([{ kaynak: 'varlik:1', tur: 'video', bas: 179, bit: 181 }]), C).kod, 'sinir_klip_sure');
  // çıktı 181 sn (her kaynak ≤ 180)
  const uzun = [vk(1, 0, 90, 90), vk(2, 0, 91, 91)];
  assert.deepEqual(D.sinirDenetle(proje(uzun), C), { kod: 'sinir_cikti', p: { s: 181, m: 180 } });
  assert.equal(D.sinirDenetle(proje([vk(1, 0, 90, 90), vk(2, 0, 90, 90)]), C), null);
  // görsel klip: ekranda kalma süresi sayılır
  assert.equal(D.kaynakSure(gk(3, 4), C), 4);
  // çözünürlük
  assert.deepEqual(D.sinirDenetle(proje([vk(1, 0, 1, 1)]), C, 1440), { kod: 'sinir_cozunurluk', p: { m: 1080 } });
  assert.equal(D.sinirDenetle(proje([vk(1, 0, 1, 1)]), C, 1080), null);
  assert.equal(D.sinirDenetle(proje([vk(1, 0, 1, 1)]), C, 720), null);
  for (const oran of ['9:16', '1:1', '16:9']) {
    const o = C.oranBoyut(oran, 1080);
    assert.equal(Math.min(o.w, o.h), 1080, oran);
    assert.equal(D.sinirDenetle(proje([vk(1, 0, 1, 1)], { oran }), C), null, oran);
  }
});

test('sınır uyarı metinleri TR/EN: süreler okunur biçimde, "başlamadı" açıkça söylenir', () => {
  const tr = D.uyariMetin('sinir_klip_sure', { n: 2, s: 181, m: 180 }, 'tr');
  const en = D.uyariMetin('sinir_klip_sure', { n: 2, s: 181, m: 180 }, 'en');
  assert.equal(tr, '2. klibin kaynağı 3 dk 1 sn; bu tarayıcıda videonun tamamı okunduğu için kaynak video en çok 3 dk olabilir, kırpmak yetmez. Videonun 3 dk altındaki bir sürümünü yükle. Dışa aktarma başlamadı.');
  assert.equal(en, 'The source of clip 2 is 3 min 1 s; this browser reads the whole video, so sources can be at most 3 min per clip and trimming will not help. Upload a version under 3 min. Export did not start.');
  assert.match(D.uyariMetin('sinir_cikti', { s: 200.2, m: 180 }, 'tr'), /3 dk 21 sn.*en çok 3 dk/);
  assert.match(D.uyariMetin('sinir_cikti', { s: 200.2, m: 180 }, 'en'), /3 min 21 s long; at most 3 min/);
  assert.match(D.uyariMetin('sinir_klip_sayi', { n: 41, m: 40 }, 'tr'), /41 klip.*en çok 40 klip.*başlamadı/);
  assert.match(D.uyariMetin('sinir_klip_sayi', { n: 41, m: 40 }, 'en'), /41 clips.*at most 40.*did not start/);
  assert.match(D.uyariMetin('sinir_cozunurluk', { m: 1080 }, 'tr'), /1080p/);
  assert.match(D.uyariMetin('sinir_cozunurluk', { m: 1080 }, 'en'), /1080p/);
  assert.equal(D.sureYaz(45, 'tr'), '45 sn');
  assert.equal(D.sureYaz(44.2, 'en'), '45 s');
  assert.equal(D.sureYaz(120, 'tr'), '2 dk');
  assert.equal(D.sureYaz(125, 'en'), '2 min 5 s');
  // bilinmeyen dil TR'ye düşer
  assert.equal(D.metin('de', 'hazir'), D.metin('tr', 'hazir'));
});

test('sınır aşımında aktar ağ ve kodlama olmadan durur', async () => {
  const iz = { imza: 0, kodla: 0 };
  const V = { imzaYenile: async () => { iz.imza++; return { url: 'x' }; }, imza: async () => ({ url: 'x' }) };
  const Kd = { ...sahteKodla(), kodlaSonuc: async () => { iz.kodla++; } };
  const kl = Array.from({ length: 41 }, (_, i) => vk(i + 1, 0, 1, 1));
  await assert.rejects(D.aktar({ json: proje(kl), C, O, V, Kodla: Kd, belge: sahteBelge().belge, g: {}, env: env() }),
    (e) => e.kod === 'sinir_klip_sayi' && e.p.n === 41);
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1)]), kisa: 2160, C, O, V, Kodla: Kd, belge: sahteBelge().belge, g: {}, env: env() }),
    (e) => e.kod === 'sinir_cozunurluk');
  assert.deepEqual(iz, { imza: 0, kodla: 0 });
});

/* ---------- kare zamanı → klip / kaynak zamanı ---------- */
test('kareEsle: kesim + sıra (aynı varlık iki kez, görsel arada)', () => {
  const kl = [vk(1, 2, 4, 10), gk(7, 1.5), vk(2, 1, 2, 5), vk(1, 5, 6, 10)];
  const b = (t) => { const e = D.kareEsle(kl, t, C); return e && [e.index, e.id, e.tur, e.kaynakT]; };
  assert.deepEqual(b(0), [0, 1, 'video', 2]);
  assert.deepEqual(b(1.999), [0, 1, 'video', 3.999]);
  assert.deepEqual(b(2), [1, 7, 'gorsel', 0]);
  assert.deepEqual(b(3.4), [1, 7, 'gorsel', 1.4]);
  assert.deepEqual(b(3.5), [2, 2, 'video', 1]);
  assert.deepEqual(b(4.25), [2, 2, 'video', 1.75]);
  assert.deepEqual(b(4.5), [3, 1, 'video', 5]);
  assert.deepEqual(b(5.2), [3, 1, 'video', 5.7]);
  // sondan sonra son klibin sonu; boşta null
  assert.deepEqual(b(99), [3, 1, 'video', 6]);
  assert.equal(D.kareEsle([], 0, C), null);
  // 30 fps kare damgaları: her kare tam bir klibe düşer, kaynak anı kesim aralığında kalır
  const sure = C.toplamSure(kl), n = K.kareSayisi(sure, K.FPS);
  assert.equal(n, Math.ceil(sure * 30));
  for (let i = 0; i < n; i++) {
    const t = i / K.FPS, e = D.kareEsle(kl, t, C), k = kl[e.index];
    assert.ok(e.kaynakT >= k.bas - 1e-9 && e.kaynakT < k.bit + 1e-9, 'kare ' + i);
  }
});

/* ---------- metin katmanı ---------- */
test('metin katmanı: yarı açık zaman penceresi [bas, bas+sure)', () => {
  const m = [{ metin: 'A', konum: 'ust', bas: 1, sure: 2 }, { metin: 'B', konum: 'alt', bas: 2.5, sure: 1 }];
  const ad = (t) => C.aktifMetinler(m, t).map((x) => x.metin).join('');
  assert.equal(ad(0.999), '');
  assert.equal(ad(1), 'A');
  assert.equal(ad(2.5), 'AB');
  assert.equal(ad(2.999), 'AB');
  assert.equal(ad(3), 'B');
  assert.equal(ad(3.5), '');
  assert.deepEqual(C.aktifMetinler(undefined, 1), []);
});

test('metin katmanı: doğrulama, ekle/güncelle/sil, sunucu varlık taramasına takılmaz', () => {
  const S = C.SABIT;
  assert.equal(S.METIN_MAX, 20);
  assert.equal(S.METIN_UZ, 120);
  assert.deepEqual(S.KONUM, ['ust', 'orta', 'alt']);
  assert.deepEqual(C.metinYap(1.23456, '  Merhaba  ', 'orta', 2), { metin: 'Merhaba', konum: 'orta', bas: 1.235, sure: 2 });
  assert.equal(C.metinYap(0, 'varlik:12', 'alt', 2), null);
  assert.equal(C.metinYap(0, '   ', 'alt', 2), null);
  assert.equal(C.metinYap(0, 'x'.repeat(121), 'alt', 2), null);
  assert.ok(C.metinYap(0, 'ş'.repeat(120), 'alt', 2));
  assert.equal(C.metinYap(0, 'x', 'yan', 2).konum, 'alt');
  assert.equal(C.metinlerDogrula(undefined), null);
  assert.deepEqual(C.metinlerDogrula('x'), { hata: 'metin', index: -1 });
  assert.deepEqual(C.metinlerDogrula([{ metin: 'a', konum: 'ust', bas: 0, sure: 0 }]), { hata: 'metin', index: 0 });
  const yirmi = Array.from({ length: 20 }, (_, i) => C.metinYap(i, 'M' + i, 'alt', 1));
  assert.equal(C.metinlerDogrula(yirmi), null);
  assert.deepEqual(C.metinlerDogrula(yirmi.concat([C.metinYap(0, 'x', 'alt', 1)])), { hata: 'metin_cok', index: 20 });
  assert.equal(C.metinEkle(yirmi, C.metinYap(0, 'x', 'alt', 1)), yirmi);
  let a = C.metinEkle(undefined, C.metinYap(0, 'Bir', 'ust', 3));
  assert.equal(a.length, 1);
  const b = C.metinGuncelle(a, 0, { konum: 'orta', bas: 1 });
  assert.notEqual(b, a);
  assert.deepEqual(b[0], { metin: 'Bir', konum: 'orta', bas: 1, sure: 3 });
  assert.equal(C.metinGuncelle(b, 0, { metin: 'varlik:5' }), b);
  assert.equal(C.metinGuncelle(b, 0, { konum: 'orta' }), b);
  assert.equal(C.metinGuncelle(b, 3, { konum: 'alt' }), b);
  assert.deepEqual(C.metinSil(b, 0), []);
  assert.equal(C.metinSil(b, 5), b);
  // kaydedilen proje: metinler üst düzey alan, serileştirilince korunur
  const p = proje([vk(1, 0, 1, 1)], { metinler: b });
  assert.equal(C.dogrula(p), null);
  assert.deepEqual(JSON.parse(C.serilestir(p)).metinler, b);
});

test('metinCiz: konuma göre satır, boş listede çizim yok', () => {
  const iz = [];
  const ctx = { save() {}, restore() {}, measureText: (s) => ({ width: s.length * 10 }), fillText: (s, x, y) => iz.push([s, x, y]), strokeText() {} };
  assert.equal(O.metinCiz(ctx, 1080, 1920, []), 0);
  assert.equal(O.metinCiz(ctx, 1080, 1920, [{ metin: 'Üst', konum: 'ust' }, { metin: 'Alt', konum: 'alt' }, { metin: 'Orta', konum: 'orta' }]), 3);
  const y = Object.fromEntries(iz.map(([s, , yy]) => [s, yy]));
  assert.ok(y['Üst'] < y['Orta'] && y['Orta'] < y['Alt']);
  assert.ok(iz.every(([, x]) => x === 540));
});

/* ---------- varlık denetimi ---------- */
test('varlikDenetle: benzersiz varlık başına bir taze imza; 404/403/410 → varlik_yok (klip no), ağ → ag, diğer → genel', async () => {
  const kl = [vk(1, 0, 1, 1), vk(2, 0, 1, 1), vk(1, 1, 2, 2), gk(3, 2)];
  const cagri = [];
  const V = (durum) => ({ imzaYenile: async (id) => { cagri.push(id); if (durum[id] != null) throw { _s: durum[id] }; return { url: 'https://r2.test/' + id }; } });
  const ok = await D.varlikDenetle(kl, C, V({}));
  assert.equal(ok.ok, true);
  assert.deepEqual(cagri, [1, 2, 3]);
  assert.deepEqual([...ok.url], [[1, 'https://r2.test/1'], [2, 'https://r2.test/2'], [3, 'https://r2.test/3']]);
  for (const s of [404, 403, 410]) assert.deepEqual(await D.varlikDenetle(kl, C, V({ 2: s })), { ok: false, kod: 'varlik_yok', p: { n: 2 } });
  assert.deepEqual(await D.varlikDenetle(kl, C, V({ 3: 404 })), { ok: false, kod: 'varlik_yok', p: { n: 4 } });
  assert.deepEqual(await D.varlikDenetle(kl, C, V({ 1: 0 })), { ok: false, kod: 'ag', p: { n: 1 } });
  assert.deepEqual(await D.varlikDenetle(kl, C, V({ 1: 500 })), { ok: false, kod: 'genel', p: { n: 1 } });
  // kaynağı olmayan klip atlanmaz
  assert.deepEqual(await D.varlikDenetle([vk(1, 0, 1, 1), { kaynak: 'https://dis.test/a.mp4', tur: 'video', bas: 0, bit: 1 }], C, V({})),
    { ok: false, kod: 'varlik_yok', p: { n: 2 } });
  // iptal
  const ac = new AbortController(); ac.abort();
  await assert.rejects(D.varlikDenetle(kl, C, V({}), ac.signal), (e) => e.kod === 'iptal');
});

test('varlık 404: aktar kodlamadan ve öğe oluşturmadan durur; uyarı klip numarasını TR/EN söyler', async () => {
  const kb = sahteBelge();
  const iz = { kodla: 0 };
  const V = { imzaYenile: async (id) => { if (id === 2) throw { _s: 404 }; return { url: 'u' + id }; }, imza: async (id) => ({ url: 'u' + id }) };
  const Kd = { ...sahteKodla(), kodlaSonuc: async () => { iz.kodla++; return {}; } };
  const asama = [];
  let hata;
  try {
    await D.aktar({ json: proje([vk(1, 0, 1, 2), vk(2, 0, 1, 2), vk(3, 0, 1, 2)]), C, O, V, Kodla: Kd, belge: kb.belge, g: {}, env: env(), ilerleme: (r, a) => asama.push(a) });
  } catch (e) { hata = e; }
  assert.equal(hata.kod, 'varlik_yok');
  assert.deepEqual(hata.p, { n: 2 });
  assert.equal(iz.kodla, 0);
  assert.equal(kb.ogeler.length, 0);
  assert.deepEqual(asama, ['denetim']);
  assert.equal(D.hataMetin(hata, 'tr'), '2. klibin dosyasına artık erişilemiyor (silinmiş ya da hazır değil). Klibi çizelgeden çıkar ya da değiştir; dışa aktarma başlamadı.');
  assert.equal(D.hataMetin(hata, 'en'), 'The file for clip 2 is no longer available (deleted or not ready). Remove or replace the clip; export did not start.');
});

/* ---------- aktar: seek hedefleri, metin, iptal ---------- */
test('aktar: her kare kaynak <video> seek → çiz → metin; kesim/sıra doğru, son kullanılan öğe bırakılır, sonunda hepsi bırakılır', async () => {
  const kb = sahteBelge();
  const kl = [vk(1, 2, 4, 10), vk(2, 1, 2, 5), vk(1, 5, 6, 10)];
  const metinler = [{ metin: 'Başlık', konum: 'ust', bas: 0.5, sure: 1 }];
  const V = { imzaYenile: async (id) => ({ url: 'https://r2.test/v' + id + '.mp4' }), imza: async (id) => ({ url: 'https://r2.test/v' + id + '.mp4' }) };
  const cizimler = [];
  let kodlaO;
  const Kd = {
    ...sahteKodla(),
    async kodlaSonuc(o) {
      kodlaO = o;
      for (const t of [0, 0.5, 1.5, 2.5, 3.25, 3.75]) {
        const ctx = sahteCtx();
        await o.kareCiz(ctx, t, { gercekZaman: false });
        cizimler.push({ t, ciz: ctx.iz.ciz, metin: ctx.iz.metin, canli: kb.ogeler.filter((e) => e.src).map((e) => e.src) });
      }
      o.ilerleme(1, 'yaziliyor');
      return { blob: { size: 9 }, uzanti: 'mp4', tur: 'video/mp4', boyut: 9, sure: o.sure, sesVar: !!o.ses };
    },
  };
  const g = sesOrtam();
  const r = await D.aktar({ json: proje(kl, { metinler }), ad: 'Yaz Kampanyası #1', C, O, V, Kodla: Kd, belge: kb.belge, g, env: env(), getir: g.getir, seekMs: 500 });
  assert.equal(kodlaO.w, 1080); assert.equal(kodlaO.h, 1920); assert.equal(kodlaO.sure, 4); assert.equal(kodlaO.yol, 'webcodecs');
  assert.equal(kodlaO.codec, 'avc1.640028'); assert.equal(kodlaO.onek, 'editor-disa'); assert.equal(kodlaO.fps, 30);
  const yol = (c) => c.ciz.map(([src, t]) => [src.replace('https://r2.test/', ''), Math.round(t * 1000) / 1000]);
  assert.deepEqual(cizimler.map(yol), [
    [['v1.mp4', 2]], [['v1.mp4', 2.5]], [['v1.mp4', 3.5]], [['v2.mp4', 1.5]], [['v1.mp4', 5.25]], [['v1.mp4', 5.75]],
  ]);
  assert.deepEqual(cizimler.map((c) => c.metin), [[], ['Başlık'], [], [], [], []]);
  // v2 son kullanımı klip 2 (index 1): klip 3 çizilince bırakıldı; v1 sonuna kadar canlı
  assert.deepEqual(cizimler[4].canli, ['https://r2.test/v1.mp4']);
  // taze imza dışa aktarma başında alındı, havuz o URL'yi kullandı (ikinci imza yok)
  assert.equal(kb.ogeler.length, 2);
  assert.ok(kb.ogeler.every((e) => e.birakildi && e.yuklendi >= 1 && !e.src));
  assert.equal(r.ad, 'yaz-kampanyasi-1.mp4');
  assert.equal(r.yol, 'webcodecs');
  assert.equal(r.sesVar, true);
  // ses: 4 sn × 48 kHz, kesim/sıraya göre yerleşti
  assert.equal(kodlaO.ses.length, 4 * 48000);
  assert.equal(g.getirildi.join(','), 'https://r2.test/v1.mp4,https://r2.test/v2.mp4');
});

test('iptal kaynakları bırakır: kodlama ortasında abort → tüm öğeler src\'siz + load(), AudioContext kapanır, sonuç iptal', async () => {
  const kb = sahteBelge();
  const kl = [vk(1, 0, 1, 2), vk(2, 0, 1, 2), gk(3, 1)];
  const V = { imzaYenile: async (id) => ({ url: 'u' + id }), imza: async (id) => ({ url: 'u' + id }) };
  const ac = new AbortController();
  const Kd = {
    ...sahteKodla(),
    async kodlaSonuc(o) {
      await o.kareCiz(sahteCtx(), 0, {});
      await o.kareCiz(sahteCtx(), 1.2, {});
      await o.kareCiz(sahteCtx(), 2.5, {});
      assert.ok(kb.ogeler.length === 3);
      ac.abort();
      assert.equal(o.sinyal.aborted, true);
      const e = new Error('x'); e.kod = 'iptal'; throw e;
    },
  };
  const g = sesOrtam();
  // MediaRecorder yolu: AudioContext açılır, iptalde kapanmalı
  const envMr = { VideoEncoder: undefined, AudioEncoder: undefined, MediaRecorder: { isTypeSupported: (t) => t === 'video/mp4;codecs=avc1,mp4a' }, canvasAkis: true };
  const uyarilar = [];
  await assert.rejects(
    D.aktar({ json: proje(kl), C, O, V, Kodla: Kd, belge: kb.belge, g, env: envMr, getir: g.getir, sinyal: ac.signal, uyari: (k) => uyarilar.push(k), seekMs: 500 }),
    (e) => e.kod === 'iptal');
  assert.ok(kb.ogeler.length === 3);
  for (const e of kb.ogeler) { assert.equal(e.src, '', e.tag); assert.ok(e.birakildi, e.tag); assert.ok(e.yuklendi >= 1, e.tag); }
  assert.equal(g.baglamlar.length, 1);
  assert.equal(g.baglamlar[0].kapandi, true);
  assert.deepEqual(uyarilar, ['gercek_zaman']);
  assert.equal(D.hataMetin({ kod: 'iptal' }, 'tr'), 'Dışa aktarma iptal edildi.');
  assert.equal(D.hataMetin({ kod: 'iptal' }, 'en'), 'Export cancelled.');
});

test('iptal: başlamadan iptal edilmiş sinyalde imza istenmez; ses/denetim sırasında iptal → iptal, öğe kalmaz', async () => {
  const ac = new AbortController(); ac.abort();
  let imza = 0;
  const V = { imzaYenile: async () => { imza++; return { url: 'u' }; }, imza: async () => ({ url: 'u' }) };
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1)]), C, O, V, Kodla: sahteKodla(), belge: sahteBelge().belge, g: {}, env: env(), sinyal: ac.signal }),
    (e) => e.kod === 'iptal');
  assert.equal(imza, 0);
  // ses indirilirken iptal
  const ac2 = new AbortController();
  const kb = sahteBelge();
  const g = sesOrtam();
  const getir = async (u, o) => { ac2.abort(); assert.equal(o.signal, ac2.signal); assert.equal(o.credentials, 'omit'); throw new Error('AbortError'); };
  let kodla = 0;
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1)]), C, O, V, Kodla: { ...sahteKodla(), kodlaSonuc: async () => { kodla++; } }, belge: kb.belge, g, env: env(), getir, sinyal: ac2.signal }),
    (e) => e.kod === 'iptal');
  assert.equal(kodla, 0);
  assert.equal(kb.ogeler.length, 0);
});

test('klip okunamazsa (yükleme hatası, iki deneme) dışa aktarma klip numarasıyla durur, atlanmaz', async () => {
  const kb = sahteBelge({ hataSrc: /bozuk/ });
  const V = { imzaYenile: async (id) => ({ url: id === 2 ? 'bozuk2' : 'u' + id }), imza: async (id) => ({ url: 'u' + id }) };
  const Kd = { ...sahteKodla(), async kodlaSonuc(o) { await o.kareCiz(sahteCtx(), 0, {}); await o.kareCiz(sahteCtx(), 1.5, {}); return {}; } };
  const g = sesOrtam();
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1), vk(2, 0, 1, 1)]), C, O, V, Kodla: Kd, belge: kb.belge, g, env: env(), getir: g.getir, yukleMs: 200 }),
    (e) => e.kod === 'klip_hata' && e.p.n === 2);
  assert.ok(kb.ogeler.every((e) => !e.src));
  assert.match(D.hataMetin({ kod: 'klip_hata', p: { n: 2 } }, 'tr'), /^2\. klip okunamadı/);
  assert.match(D.hataMetin({ kod: 'klip_hata', p: { n: 2 } }, 'en'), /^Clip 2 could not be read/);
});

test('gerçek zamanlı (MediaRecorder) yol: klip yüklenemezse klip_hata ile durur (donmuş kareyle "bitti" yok); imza seli yok', async () => {
  const kb = sahteBelge({ hataSrc: /bozuk/ });
  const imza = { 1: 0, 2: 0 };
  const V = {
    imzaYenile: async (id) => { imza[id]++; return { url: id === 2 ? 'bozuk2' : 'u' + id }; },
    imza: async (id) => { imza[id]++; return { url: id === 2 ? 'bozuk2' : 'u' + id }; },
  };
  let kare = 0;
  const Kd = {
    ...sahteKodla(),
    // video-kodla kayitAktar taklidi: ilk kare beklenir, sonra kareCiz senkron; senkron hata döngüyü bitirir
    async kodlaSonuc(o) {
      await o.kareCiz(sahteCtx(), 0, { k: 0, gercekZaman: false });
      for (let k = 1; k < 60; k++) {
        o.kareCiz(sahteCtx(), k / 30, { k, gercekZaman: true });
        kare++;
        await new Promise((s) => setTimeout(s, 2));
      }
      return { blob: {}, uzanti: 'mp4', tur: 'video/mp4', boyut: 1, sure: 2, sesVar: false, gercekZaman: true };
    },
  };
  const envMr = { VideoEncoder: undefined, AudioEncoder: undefined, MediaRecorder: { isTypeSupported: (t) => t === 'video/mp4;codecs=avc1,mp4a' }, canvasAkis: true };
  const g = sesOrtam();
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1), vk(2, 0, 1, 1)]), C, O, V, Kodla: Kd, belge: kb.belge, g, env: envMr, getir: g.getir, yukleMs: 200 }),
    (e) => e.kod === 'klip_hata' && e.p.n === 2);
  assert.ok(kare < 59, 'döngü sonuna kadar sürmedi');
  // denetimde 1 + havuzda en çok 1 yeniden deneme; sonraki karelerde yeniden yükleme yok
  assert.ok(imza[2] <= 2, 'id 2 için imza isteği: ' + imza[2]);
  assert.ok(kb.ogeler.every((e) => !e.src));
});

test('havuz: başarısız id kalıcı hata; sonraki al() hemen aynı klip_hata ile reddeder, yeniden imza/öğe yok; hataBul', async () => {
  const kb = sahteBelge({ hataSrc: /bozuk/ });
  let yenile = 0;
  const kl = [vk(1, 0, 1, 1), vk(2, 0, 1, 1)];
  const H = D.havuz({ belge: kb.belge, V: { imza: async () => ({ url: 'bozuk' }), imzaYenile: async () => { yenile++; return { url: 'bozuk' }; } }, C, klipler: kl, yukleMs: 100 });
  assert.equal(H.hataBul(2), null);
  const e1 = await H.al(1).catch((e) => e);
  assert.equal(e1.kod, 'klip_hata'); assert.equal(e1.p.n, 2);
  const oge = kb.ogeler.length, y = yenile;
  for (let i = 0; i < 20; i++) assert.equal(await H.al(1).catch((e) => e), e1);
  assert.equal(kb.ogeler.length, oge);
  assert.equal(yenile, y);
  assert.equal(H.hataBul(2), e1);
  assert.equal(H.hazir(2), null);
});

test('baglamKur: tıklamada senkron kurar + resume çağırır; AudioContext yoksa null; sampleRate desteklenmezse varsayılan', () => {
  const kurulan = [];
  const g = { AudioContext: function (o) { const b = { o, state: 'suspended', rs: 0, resume() { b.rs++; return Promise.resolve(); } }; kurulan.push(b); return b; } };
  const b = D.baglamKur(g);
  assert.ok(b && !(b instanceof Promise));
  assert.deepEqual(b.o, { sampleRate: D.SR });
  assert.equal(b.rs, 1);
  assert.equal(D.baglamKur({}), null);
  const g2 = { webkitAudioContext: function (o) { if (o) throw new Error('NotSupported'); return { state: 'running', resume() { throw new Error('gerekmez'); } }; } };
  assert.equal(D.baglamKur(g2).state, 'running');
});

test('aktar: verilen bağlam (tıklamada kurulmuş) kullanılır, yenisi açılmaz; başarıda da hatada da kapatılır', async () => {
  const envMr = { VideoEncoder: undefined, AudioEncoder: undefined, MediaRecorder: { isTypeSupported: (t) => t === 'video/mp4;codecs=avc1,mp4a' }, canvasAkis: true };
  const V = { imzaYenile: async (id) => ({ url: 'u' + id }), imza: async (id) => ({ url: 'u' + id }) };
  for (const hatali of [false, true]) {
    const g = sesOrtam();
    const bg = { state: 'running', kapandi: 0, close() { bg.kapandi++; bg.state = 'closed'; } };
    let gelen = null;
    const Kd = { ...sahteKodla(), async kodlaSonuc(o) { gelen = o.baglam; if (hatali) { const e = new Error('x'); e.kod = 'kayit'; throw e; } return { blob: {}, uzanti: 'mp4', tur: 'video/mp4', boyut: 1, sure: 1, sesVar: true }; } };
    const p = D.aktar({ json: proje([vk(1, 0, 1, 1)]), C, O, V, Kodla: Kd, belge: sahteBelge().belge, g, env: envMr, getir: g.getir, baglam: bg });
    if (hatali) await assert.rejects(p, (e) => e.kod === 'kayit'); else await p;
    assert.equal(gelen, bg);
    assert.equal(g.baglamlar.length, 0, 'yeni AudioContext açılmadı');
    assert.equal(bg.kapandi, 1);
  }
  // WebCodecs yolunda bağlam kullanılmaz ama yine kapatılır; denetim hatasında da
  const bg2 = { state: 'suspended', kapandi: 0, close() { bg2.kapandi++; bg2.state = 'closed'; } };
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1)]), C, O, V: { imzaYenile: async () => { throw { _s: 404 }; } }, Kodla: sahteKodla(), belge: sahteBelge().belge, g: {}, env: env(), baglam: bg2 }));
  assert.equal(bg2.kapandi, 1);
});

test('editor.js: AudioContext dışa aktarma tıklamasında, aktar\'dan önce ve await olmadan kurulur ve aktar\'a verilir', () => {
  const i = ED.indexOf('function disaBaslat(o){');
  const govde = ED.slice(i, ED.indexOf('disaB.addEventListener', i));
  const kur = govde.indexOf('D.baglamKur(kok)'), akt = govde.indexOf('D.aktar(');
  assert.ok(kur > 0 && akt > kur);
  assert.doesNotMatch(govde.slice(0, akt).replace(/\/\*[\s\S]*?\*\//g, ''), /\bawait\b|\.then\(/);
  assert.match(govde, /baglam:bg/);
});

/* ---------- ses yerleşimi ---------- */
test('sesYerlestir: kaynak [bas, bit) çizelgedeki başlangıca; görsel boşluk sessiz; tek kanal iki kanala', () => {
  const SR = 1000;
  const out = sahteBuffer(2, 3 * SR, SR);
  const kaynak = sahteBuffer(1, 10 * SR, SR);
  kaynak.getChannelData(0).forEach((_, i, a) => { a[i] = 1; });
  const kl = [vk(1, 2, 3, 10), gk(9, 1), vk(1, 5, 6, 10)];
  const n = D.sesYerlestir(out, kl, 1, kaynak, C);
  assert.equal(n, 2 * SR);
  const L = out.getChannelData(0), R = out.getChannelData(1);
  assert.ok(L[500] === 1 && R[500] === 1);
  assert.equal(L[1500], 0);
  assert.equal(L[2500], 1);
  assert.equal(L[0], 0); // kenar yumuşatma
});

/* ---------- yol seçimi ---------- */
test('yolSec / yolBul: WebCodecs, MediaRecorder yedeği + uyarılar, 720p düşüşü, destek yok', async () => {
  assert.deepEqual(D.yolSec({ avc: 'a', aac: true }), { yol: 'webcodecs', uyarilar: [] });
  assert.deepEqual(D.yolSec({ avc: 'a', aac: false }, { ses: false }), { yol: 'webcodecs', uyarilar: [] });
  assert.deepEqual(D.yolSec({ avc: 'a', aac: false, mr: { mp4: 'video/mp4' } }), { yol: 'mediarecorder-mp4', mime: 'video/mp4', uyarilar: ['aac_yok'] });
  assert.deepEqual(D.yolSec({ avc: 'a', aac: false }), { yol: 'webcodecs-sessiz', uyarilar: ['ses_eklenemedi'] });
  assert.deepEqual(D.yolSec({ mr: { webm: 'video/webm' } }), { yol: 'mediarecorder-webm', mime: 'video/webm', uyarilar: ['webm'] });
  assert.deepEqual(D.yolSec({}), { yol: 'yok', uyarilar: [] });
  const r = await D.yolBul(env(), K, { oran: '16:9', ses: true }, C);
  assert.deepEqual([r.yol, r.olcu, r.uyarilar], ['webcodecs', { w: 1920, h: 1080 }, []]);
  const r7 = await D.yolBul(env({ en: 720 }), K, { oran: '1:1', ses: true }, C);
  assert.deepEqual([r7.yol, r7.olcu, r7.uyarilar], ['webcodecs', { w: 720, h: 720 }, ['kalite_720']]);
  const mr = await D.yolBul({ MediaRecorder: { isTypeSupported: (t) => t.startsWith('video/webm') }, canvasAkis: true }, K, { oran: '9:16', ses: true }, C);
  assert.deepEqual([mr.yol, mr.uyarilar], ['mediarecorder-webm', ['webm', 'gercek_zaman']]);
  const yok = await D.yolBul({}, K, { oran: '9:16' }, C);
  assert.equal(yok.yol, 'yok');
  await assert.rejects(D.aktar({ json: proje([vk(1, 0, 1, 1)]), C, O, V: { imzaYenile: async () => ({ url: 'u' }) }, Kodla: sahteKodla(), belge: sahteBelge().belge, g: {}, env: {} }),
    (e) => e.kod === 'destek');
  for (const k of ['gercek_zaman', 'aac_yok', 'ses_eklenemedi', 'webm', 'kalite_720', 'destek']) {
    assert.notEqual(D.metin('tr', k), k); assert.notEqual(D.metin('en', k), k);
    assert.notEqual(D.metin('tr', k), D.metin('en', k));
  }
});

/* ---------- hata metni, ad, indirme ---------- */
test('hataMetin ham ayrıntı sızdırmaz; video-kodla kodları eşlenir', () => {
  const ham = new Error('TypeError: secret-token-123 at blob:https://x');
  for (const dil of ['tr', 'en']) {
    const m = D.hataMetin(ham, dil);
    assert.equal(m, D.metin(dil, 'genel'));
    assert.ok(!m.includes('secret') && !m.includes('blob:'));
    assert.equal(D.hataMetin({ kod: 'arkaplan' }, dil), D.metin(dil, 'arkaplan'));
    assert.equal(D.hataMetin({ kod: 'kodlama' }, dil), D.metin(dil, 'genel'));
    assert.equal(D.hataMetin({ kod: 'denetim' }, dil), D.metin(dil, 'denetim_hata'));
    assert.equal(D.hataMetin({ kod: 'kayit' }, dil), D.metin(dil, 'kayit_hata'));
    assert.equal(D.hataMetin({ kod: 'destek' }, dil), D.metin(dil, 'destek'));
    assert.equal(D.hataMetin({ kod: '<b>x</b>' }, dil), D.metin(dil, 'genel'));
    assert.equal(D.hataMetin(null, dil), D.metin(dil, 'genel'));
  }
});

test('guvenliAd: Türkçe harf sadeleşir, yalnız [a-z0-9-], 60 karakter, boşsa editor-video', () => {
  assert.equal(D.guvenliAd('Çığ Öğün Şükür İzmir', 'mp4'), 'cig-ogun-sukur-izmir.mp4');
  assert.equal(D.guvenliAd('../../etc/passwd', 'mp4'), 'etc-passwd.mp4');
  assert.equal(D.guvenliAd('', 'webm'), 'editor-video.webm');
  assert.equal(D.guvenliAd(null), 'editor-video.mp4');
  assert.equal(D.guvenliAd('<script>', 'm"p4'), 'script.mp4');
  const uzun = D.guvenliAd('a'.repeat(59) + ' bbbb', 'mp4');
  assert.ok(uzun.length <= 64 && !/-\./.test(uzun));
  assert.match(D.guvenliAd('Ürün 🎬 tanıtımı', 'mp4'), /^urun-tanitimi\.mp4$/);
});

test('indir: a[download] tıklanır, öğe kaldırılır, objectURL geri alınır', async () => {
  const iz = { tik: 0, geri: [], ekle: 0, cikar: 0 };
  const a = { click() { iz.tik++; }, parentNode: null };
  const belge = {
    createElement: (t) => { assert.equal(t, 'a'); return a; },
    body: { appendChild(x) { iz.ekle++; x.parentNode = this; }, removeChild(x) { iz.cikar++; x.parentNode = null; } },
  };
  const URLs = { createObjectURL: () => 'blob:yerel/1', revokeObjectURL: (u) => iz.geri.push(u) };
  const p = D.indir({ size: 1 }, 'video.mp4', belge, URLs, 0);
  assert.equal(a.download, 'video.mp4'); assert.equal(a.href, 'blob:yerel/1'); assert.equal(a.rel, 'noopener');
  assert.deepEqual([iz.tik, iz.ekle, iz.cikar], [1, 1, 1]);
  assert.deepEqual(iz.geri, []);
  await p;
  assert.deepEqual(iz.geri, ['blob:yerel/1']);
});

/* ---------- TR/EN + kaynak + sayfa ---------- */
test('TR/EN sözlük eşliği ve yer tutucular aynı', () => {
  const tr = Object.keys(D.M.tr), en = Object.keys(D.M.en);
  assert.deepEqual(tr, en);
  for (const k of tr) {
    const yt = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
    assert.equal(yt(D.M.tr[k]), yt(D.M.en[k]), k);
    assert.ok(D.M.tr[k] && D.M.en[k], k);
  }
  // editörün sesi "sen": resmî kalıp yok
  assert.doesNotMatch(Object.values(D.M.tr).join(' '), /deneyin|ekleyin|tutun\b|kısaltın|çıkarın|edin\b/);
});

test('kaynak: ?v başlığı, CSP dostu (innerHTML/eval/on* yok), stil yalnız setProperty, sınırlar kod sabiti', () => {
  assert.match(DISA, /^\/\* editor-disa\.js\?v=f10 /);
  assert.doesNotMatch(DISA, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\.on[a-z]+\s*=|\.style\.[a-z]/i);
  assert.match(DISA, /const SINIR = Object\.freeze\(\{ KLIP_SN: 180, CIKTI_SN: 180, KLIP_MAX: 40, KISA: 1080 \}\)/);
  assert.match(DISA, /credentials: 'omit'/);
  // editör: sınır uyarısı dışa aktarma başlamadan, AbortController ile iptal, indirme (E5: sonuç satırındaki İndir düğmesi) + hata metni
  assert.match(ED, /var s=D\.sinirDenetle\(js,C,kisa\);\s*if\(s\)\{a\.bildir\(D\.uyariMetin\(s\.kod,s\.p,DIL\),'uyari'\);return\}/);
  assert.match(ED, /ac:new kok\.AbortController\(\)/);
  assert.match(ED, /D\.indir\(s\.blob,s\.ad,d,o\.URLs\)/);
  assert.match(ED, /SON=sonucKur\(\{belge:d,kap:U\.disa,r:r,[^}]*D:D,URLs:kok\.URL,/);
  assert.match(ED, /D\.hataMetin\(e,DIL\)/);
  // E10: yerel doğrulama yerel() ile (elle kayıtta bildirir, otomatik kayıtta sessiz bekler)
  assert.match(ED, /if\(C\.metinlerDogrula\(p\.json\.metinler\)\)return yerel\(T\('metin_kayit'\)\);/);
  assert.match(ED, /P\.yukle\(js\.klipler,js\.oran,kipAl\(js\),js\.metinler,E2\?E2\.ek\(\):null\)/);
});

test('sayfalar: ilerleme çubuğu editor.js\'te role=progressbar, dışa aktar düğmesi, betik sırası', () => {
  assert.match(ED, /role:'progressbar'|'role','progressbar'|role="progressbar"/);
  for (const [dil, s] of Object.entries(SAYFA)) {
    assert.match(s, dil === 'tr' ? />MP4 dışa aktar<\/button>/ : />Export MP4<\/button>/, dil);
    const sira = ['aivideo-mux.js?v=f2', 'video-kodla.js?v=f2', 'editor-disa.js?v=f10', 'editor-ses.js?v=f14', 'editor.js?v=f48'].map((x) => s.indexOf('/assets/' + x + '"'));
    assert.ok(sira.every((i) => i > 0), dil + ' ' + sira);
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, dil);
  }
});

/* ---------- sahte ortam ---------- */
function sahteKodla() {
  return { FPS: K.FPS, AVC: K.AVC, AAC: K.AAC, AZAMI_BIT: K.AZAMI_BIT, SES_BIT: K.SES_BIT, MR_MP4: K.MR_MP4, MR_WEBM: K.MR_WEBM, kodlaSonuc: async () => ({}) };
}
function env(o = {}) {
  const en = o.en || 1080;
  return {
    VideoEncoder: { isConfigSupported: async (c) => ({ supported: Math.min(c.width, c.height) <= en && c.codec === K.AVC[0] }) },
    AudioEncoder: { isConfigSupported: async () => ({ supported: true }) },
    MediaRecorder: undefined, canvasAkis: false,
  };
}
function sahteCtx() {
  const iz = { ciz: [], metin: [] };
  return {
    iz, fillRect() {}, save() {}, restore() {}, strokeText() {},
    measureText: (s) => ({ width: s.length * 10 }),
    drawImage: (el) => iz.ciz.push([el.src, el.currentTime]),
    fillText: (s) => iz.metin.push(s),
  };
}
function sahteBuffer(kanal, uzunluk, sampleRate) {
  const v = Array.from({ length: kanal }, () => new Float32Array(uzunluk));
  return { numberOfChannels: kanal, length: uzunluk, sampleRate, getChannelData: (c) => v[c] };
}
function sesOrtam() {
  const g = { getirildi: [], baglamlar: [] };
  g.AudioBuffer = function (o) { return sahteBuffer(o.numberOfChannels, o.length, o.sampleRate); };
  g.OfflineAudioContext = function () {
    return { decodeAudioData: (ab) => { const b = sahteBuffer(1, 10 * 48000, 48000); b.getChannelData(0).fill(0.5); return Promise.resolve(b); } };
  };
  g.AudioContext = function () { const b = { kapandi: false, close() { b.kapandi = true; } }; g.baglamlar.push(b); return b; };
  g.getir = async (u) => { g.getirildi.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  return g;
}
/* sahteBelge: <video>/<img> öğeleri; src atanınca loadeddata/load (ya da hataSrc'de error), currentTime atanınca seeked */
function sahteBelge(o = {}) {
  const ogeler = [];
  class Oge {
    constructor(tag) { this.tag = tag; this.dinle = {}; this._src = ''; this._t = 0; this.readyState = 0; this.seeking = false; this.birakildi = false; this.yuklendi = 0; this.duration = NaN; this.attrs = {}; }
    addEventListener(a, f) { (this.dinle[a] = this.dinle[a] || []).push(f); }
    removeEventListener(a, f) { this.dinle[a] = (this.dinle[a] || []).filter((x) => x !== f); }
    ates(a) { for (const f of (this.dinle[a] || []).slice()) f(); }
    setAttribute(k, v) { this.attrs[k] = v; }
    removeAttribute(k) { if (k === 'src') { this._src = ''; this.birakildi = true; } }
    load() { this.yuklendi++; }
    pause() {}
    play() { return Promise.resolve(); }
    get src() { return this._src; }
    set src(u) {
      this._src = u;
      setTimeout(() => {
        if (o.hataSrc && o.hataSrc.test(u)) { this.ates('error'); return; }
        this.readyState = 4; this.duration = 10; this.videoWidth = this.naturalWidth = 1920; this.videoHeight = this.naturalHeight = 1080;
        this.ates(this.tag === 'video' ? 'loadeddata' : 'load');
      }, 0);
    }
    get currentTime() { return this._t; }
    set currentTime(t) { this._t = t; this.seeking = true; setTimeout(() => { this.seeking = false; this.ates('seeked'); }, 0); }
  }
  const belge = { createElement: (t) => { const e = new Oge(t); ogeler.push(e); return e; } };
  return { belge, ogeler };
}
