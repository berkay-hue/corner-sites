// node --test src/smc-editor-e6c-ek-istemci.test.mjs — Editör E6c-ek istemci testleri.
// (1) Uzun klip uyarıları aralıklı ses çözme davranışıyla aynı: aralıklı çözmede (MP4/AAC) uzun kaynaktan kırpılmış klip sorun
//     değil, klip > 180 sn ise "klibi kırp (en çok N)"; desteksiz yolda "kırpmak yetmez, kısa sürüm yükle". TR/EN eşliği.
// (2) WebM kaynak (klip.bicim = 'webm'): aralıklı çözme olmadığı için sınır kaynak süresine uygulanır → ekleme anında klip_webm,
//     E4 ön denetiminde sinir_klip_webm (dışa aktarmanın ortasında ses_aralik_yok yerine). Süre okunamazsa (MediaRecorder WebM:
//     Infinity) sureOku sona seek eder; yine yoksa "süre bilinmiyor" engellemeyen uyarı.
// Ağ yok, sunucu kodu değişmez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const req = createRequire(import.meta.url);
const C = req(fileURLToPath(new URL('assets/editor-cizelge.js', kok)));
const D = req(fileURLToPath(new URL('assets/editor-disa.js', kok)));
const P = req(fileURLToPath(new URL('assets/editor-disa-pencere.js', kok)));
const DISA = oku('assets/editor-disa.js');
const PEN = oku('assets/editor-disa-pencere.js');
const ED = oku('assets/editor.js');
const SAYFA = { tr: oku('editor.html'), en: oku('en/editor.html') };

const vid = (id, sure) => C.klipYap({ id, tur: 'video', sure });
const parca = (id, sure, bas, bit) => Object.assign(vid(id, sure), { bas, bit });
const webm = (k) => Object.assign(k, { bicim: 'webm' });
const proje = (klipler, ek) => Object.assign({ surum: 1, oran: '9:16', klipler }, ek || {});
const ARALIK = { aralik: true }, DESTEKSIZ = { aralik: false };
/* pencere onDenetim, D'yi sec'siz çağırır (tarayıcıda aralikDestek()); Node'da aralıklı yolu sınamak için sarmal */
const DA = Object.assign({}, D, {
  klipUyari: (k, c) => D.klipUyari(k, c, ARALIK),
  sinirDenetle: (j, c, kisa) => D.sinirDenetle(j, c, kisa, ARALIK),
});

/* ---------------- bicimBul / webmMi ---------------- */
test('bicimBul: video/webm (codecs ekli, büyük harf) ve .webm uzantısı → webm; mp4/mov/boş → null; webmMi yalnız video klipte', () => {
  for (const [m, a] of [['video/webm', ''], ['video/webm;codecs=vp9,opus', ''], ['VIDEO/WEBM', ''], ['', 'kayit.webm'], ['', 'Ekran Kaydı.WEBM'], [null, 'a.webm'], ['webm', '']]) {
    assert.equal(D.bicimBul(m, a), 'webm', m + ' ' + a);
  }
  for (const [m, a] of [['video/mp4', 'a.mp4'], ['video/quicktime', 'a.mov'], ['', ''], [null, null], ['video/x-webmx', 'a.webm.mp4'], ['audio/mpeg', 'webm.mp3']]) {
    assert.equal(D.bicimBul(m, a), null, m + ' ' + a);
  }
  assert.equal(D.webmMi(webm(vid(1, 10))), true);
  assert.equal(D.webmMi(vid(1, 10)), false);
  assert.equal(D.webmMi(Object.assign(C.klipYap({ id: 2, tur: 'gorsel' }), { bicim: 'webm' })), false, 'görsel WebM sayılmaz');
  assert.equal(D.webmMi(null), false);
});

/* ---------------- klipUyari ---------------- */
test('klipUyari WebM: aralik açık olsa da kaynak süresi sayılır (600 sn kaynaktan 10 sn klip → webm); desteksiz → genel kaynak yolu (webm bayrağı yok, sinirDenetle ile aynı); ≤ 180 sn kaynak → uyarı yok', () => {
  const u = D.klipUyari(webm(parca(1, 600, 100, 110)), C, ARALIK);
  assert.deepEqual(u, { kod: 'klip_uzun', p: { s: 600, m: 180, d: 3, webm: 1 } });
  assert.deepEqual(D.klipUyari(webm(parca(1, 600, 100, 110)), C, DESTEKSIZ), { kod: 'klip_uzun', p: { s: 600, m: 180, d: 3 } }, 'desteksiz: webm bayrağı yok');
  assert.equal(D.sinirDenetle(proje([webm(parca(1, 600, 100, 110))]), C, 1080, DESTEKSIZ).kod, 'sinir_klip_sure', 'pencere ile aynı metin ailesi');
  assert.equal(D.klipUyari(webm(vid(1, 180)), C, ARALIK), null, 'tam 180 sn sınırda');
  assert.equal(D.klipUyari(webm(vid(1, 120)), C, ARALIK), null);
  // ikinci bağımsız değişken sayıysa kaynak süresi o
  assert.equal(D.klipUyari(webm(vid(1, 10)), 200, ARALIK).p.s, 200);
  // aynı klip MP4 olsaydı aralıklı yolda uyarı yoktu (kırpılmış klip sorun değil)
  assert.equal(D.klipUyari(parca(1, 600, 100, 110), C, ARALIK), null);
});

test('klipUyari WebM süre okunamadı: sure yok/Infinity/0 ve klip ≤ 180 → bilinmiyor (engellemez); klip > 180 → klip sonu ile webm', () => {
  for (const sure of [undefined, Infinity, 0, NaN]) {
    const k = Object.assign(webm(parca(1, 60, 0, 60)), { sure });
    assert.deepEqual(D.klipUyari(k, C, ARALIK), { kod: 'klip_uzun', p: { m: 180, d: 3, bilinmiyor: 1 } }, String(sure));
    assert.deepEqual(D.klipUyari(k, C, DESTEKSIZ), { kod: 'klip_uzun', p: { m: 180, d: 3, bilinmiyor: 1 } }, 'desteksiz ' + String(sure));
  }
  const uzun = Object.assign(webm(parca(1, 300, 0, 200)), { sure: Infinity });
  assert.deepEqual(D.klipUyari(uzun, C, ARALIK), { kod: 'klip_uzun', p: { s: 200, m: 180, d: 3, webm: 1 } });
  const gec = Object.assign(webm(parca(1, 300, 190, 200)), { sure: null });
  assert.deepEqual(D.klipUyari(gec, C, ARALIK), { kod: 'klip_uzun', p: { s: 200, m: 180, d: 3, webm: 1 } }, 'kısa klip ama 180 sn sonrası: kaynak en az bit');
});

test('klipUyari WebM olmayan: aralik açık → klip süresi + kirp; desteksiz → kaynak süresi (değişmedi)', () => {
  assert.deepEqual(D.klipUyari(parca(1, 600, 0, 200), C, ARALIK), { kod: 'klip_uzun', p: { s: 200, m: 180, d: 3, kirp: 1 } });
  assert.equal(D.klipUyari(parca(1, 600, 0, 180), C, ARALIK), null);
  assert.deepEqual(D.klipUyari(parca(1, 600, 0, 10), C, DESTEKSIZ), { kod: 'klip_uzun', p: { s: 600, m: 180, d: 3 } });
  assert.equal(D.klipUyari(C.klipYap({ id: 3, tur: 'gorsel' }), C, ARALIK), null);
});

/* ---------------- metin eşlemesi ---------------- */
test('metin: klip_uzun p bayraklarına göre — kirp / webm / bilinmiyor / desteksiz; TR + EN tam metin ve rozetler', () => {
  const kirp = { s: 200, m: 180, d: 3, kirp: 1 }, w = { s: 600, m: 180, d: 3, webm: 1 }, b = { m: 180, d: 3, bilinmiyor: 1 }, e = { s: 600, m: 180, d: 3 };
  assert.equal(D.metin('tr', 'klip_uzun', kirp), 'Bu klip 3 dakikadan uzun; dışa aktarmak için klibi kırp (en çok 3 dk). Çoğu MP4’te videonun tamamı değil, yalnız kullandığın bölüm sayılır.');
  assert.equal(D.metin('en', 'klip_uzun', kirp), 'This clip is longer than 3 minutes; to export, trim the clip (at most 3 min). In most MP4s only the part you use counts, not the whole video.');
  assert.equal(D.metin('tr', 'klip_uzun', w), 'Bu WebM video 3 dakikadan uzun; WebM’de kullandığın bölüm tek başına okunamadığı için kırpmak yetmez. Dışa aktarmak için videonun MP4 ya da 3 dakikadan kısa bir sürümünü yükle veya bu klibi sil.');
  assert.equal(D.metin('en', 'klip_uzun', w), 'This WebM video is longer than 3 minutes; the part you use cannot be read on its own from WebM, so trimming will not help. To export, upload an MP4 version or one under 3 minutes, or delete this clip.');
  assert.equal(D.metin('tr', 'klip_uzun', b), 'Bu WebM videonun süresi okunamadı; 3 dakikadan uzunsa dışa aktarma tamamlanmayabilir. Sorun olursa videonun MP4 sürümünü yükle.');
  assert.equal(D.metin('en', 'klip_uzun', b), 'The length of this WebM video could not be read; if it is longer than 3 minutes, export may not finish. If that happens, upload an MP4 version.');
  assert.match(D.metin('tr', 'klip_uzun', e), /kırpmak yetmez.*3 dakikadan kısa bir sürümünü yükle/);
  assert.match(D.metin('en', 'klip_uzun', e), /trimming will not help.*under 3 minutes/);
  // rozetler
  assert.equal(D.metin('tr', 'klip_uzun_rozet', kirp), 'Kırp ≤ 3 dk');
  assert.equal(D.metin('en', 'klip_uzun_rozet', kirp), 'Trim ≤ 3 min');
  assert.equal(D.metin('tr', 'klip_uzun_rozet', w), '3 dk üstü');
  assert.equal(D.metin('en', 'klip_uzun_rozet', w), 'Over 3 min');
  assert.equal(D.metin('tr', 'klip_uzun_rozet', b), 'Kaynak süresi bilinmiyor');
  assert.equal(D.metin('en', 'klip_uzun_rozet', b), 'Source length unknown');
  assert.equal(D.metin('tr', 'klip_uzun_rozet', e), '3 dk üstü');
  // gerçek klipUyari çıktısıyla uçtan uca
  assert.match(D.metin('tr', 'klip_uzun', D.klipUyari(webm(parca(1, 600, 0, 10)), C, ARALIK).p), /^Bu WebM video 3 dakikadan uzun/);
});

/* ---------------- sinirDenetle ---------------- */
test('sinirDenetle: aralik açık + WebM kaynak > 180 → sinir_klip_webm (kırpılmış klip olsa da); MP4 → geçer; desteksiz → sinir_klip_sure', () => {
  const w = proje([vid(2, 5), webm(parca(1, 600, 100, 110))]);
  assert.deepEqual(D.sinirDenetle(w, C, 1080, ARALIK), { kod: 'sinir_klip_webm', p: { n: 2, s: 600, m: 180 } });
  assert.equal(D.sinirDenetle(proje([vid(2, 5), parca(1, 600, 100, 110)]), C, 1080, ARALIK), null, 'MP4 kırpılmış klip geçer');
  assert.equal(D.sinirDenetle(w, C, 1080, DESTEKSIZ).kod, 'sinir_klip_sure');
  assert.equal(D.sinirDenetle(proje([webm(vid(1, 170))]), C, 1080, ARALIK), null);
  // süresi okunamamış WebM: kaynak = bit (≤ 180) → engellemez
  assert.equal(D.sinirDenetle(proje([Object.assign(webm(parca(1, 60, 0, 60)), { sure: null })]), C, 1080, ARALIK), null);
  // MP4 klip > 180 → sinir_klip_kirp (değişmedi)
  assert.equal(D.sinirDenetle(proje([parca(1, 600, 0, 200)]), C, 1080, ARALIK).kod, 'sinir_klip_kirp');
});

test('uyariMetin / hataMetin: sinir_klip_webm, sinir_klip_kirp, sinir_klip_sure TR + EN (süre biçimli, eyleme dönük)', () => {
  const p = { n: 2, s: 600, m: 180 };
  assert.equal(D.uyariMetin('sinir_klip_webm', p, 'tr'), '2. klibin WebM kaynağı 10 dk; WebM’de kullandığın bölüm tek başına okunamadığı için kaynak video en çok 3 dk olabilir, kırpmak yetmez. Videonun MP4 ya da 3 dk altındaki bir sürümünü yükle. Dışa aktarma başlamadı.');
  assert.equal(D.uyariMetin('sinir_klip_webm', p, 'en'), 'The WebM source of clip 2 is 10 min; the part you use cannot be read on its own from WebM, so the source can be at most 3 min and trimming will not help. Upload an MP4 version or one under 3 min. Export did not start.');
  assert.equal(D.uyariMetin('sinir_klip_kirp', { n: 1, s: 181, m: 180 }, 'tr'), '1. klip 3 dk 1 sn uzunluğunda; dışa aktarma klip başına en çok 3 dk destekler. Klibi kırp (en çok 3 dk); çoğu MP4’te yalnız kullandığın bölüm sayılır. Dışa aktarma başlamadı.');
  assert.equal(D.uyariMetin('sinir_klip_kirp', { n: 1, s: 181, m: 180 }, 'en'), 'Clip 1 is 3 min 1 s long; export supports at most 3 min per clip. Trim the clip (at most 3 min); in most MP4s only the part you use counts. Export did not start.');
  assert.match(D.uyariMetin('sinir_klip_sure', p, 'tr'), /kaynak video en çok 3 dk olabilir, kırpmak yetmez\. Videonun 3 dk altındaki bir sürümünü yükle\./);
  assert.match(D.uyariMetin('sinir_klip_sure', p, 'en'), /trimming will not help\. Upload a version under 3 min\./);
  const e = Object.assign(new Error('x'), { kod: 'sinir_klip_webm', p });
  assert.match(D.hataMetin(e, 'tr'), /MP4/);
  assert.match(D.hataMetin(e, 'en'), /MP4/);
});

test('sözlük: TR/EN aynı anahtarlar; yeni anahtarlar ikisinde dolu ve yer tutucuları eş', () => {
  assert.deepEqual(Object.keys(D.M.tr).sort(), Object.keys(D.M.en).sort());
  for (const k of ['sinir_klip_sure', 'sinir_klip_kirp', 'sinir_klip_webm', 'klip_uzun', 'klip_uzun_rozet', 'klip_kirp', 'klip_kirp_rozet', 'klip_webm', 'klip_sure_yok', 'klip_sure_yok_rozet']) {
    assert.ok(D.M.tr[k] && D.M.tr[k].trim() && D.M.en[k] && D.M.en[k].trim(), k);
    assert.deepEqual((D.M.tr[k].match(/\{\w+\}/g) || []).sort(), (D.M.en[k].match(/\{\w+\}/g) || []).sort(), k + ' yer tutucular');
  }
  const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
  if (E && E.M) {
    assert.deepEqual(Object.keys(E.M.tr).sort(), Object.keys(E.M.en).sort());
    assert.ok(E.M.tr.sure_yok_webm && E.M.en.sure_yok_webm);
    assert.equal(E.M.tr.uzun_uyari, '{n}. klip: {m}');
    assert.equal(E.M.en.uzun_uyari, 'Clip {n}: {m}');
  }
});

/* ---------------- E4 ön denetim (pencere) ---------------- */
test('E4 onDenetim: aralıklı yolda kırpılmış WebM → tek hata satırı (klip_webm), sinir_klip_webm tekrarlanmaz; engeller', () => {
  const r = P.onDenetim(proje([vid(2, 5), webm(parca(1, 600, 100, 110))]), C, DA, 1080, 'tr');
  assert.equal(r.engel, true);
  const h = r.satirlar.filter((s) => s.tur === 'hata');
  assert.equal(h.length, 1, JSON.stringify(r.satirlar));
  assert.match(h[0].metin, /^2\. klip: Bu WebM video 3 dakikadan uzun/);
  const en = P.onDenetim(proje([webm(parca(1, 600, 100, 110))]), C, DA, 1080, 'en');
  assert.match(en.satirlar[0].metin, /MP4/);
});

test('E4 onDenetim: aralıklı yolda MP4 klip > 180 → tek satır "klibi kırp" (sinir_klip_kirp tekrarlanmaz); kırpılmış MP4 temiz', () => {
  const r = P.onDenetim(proje([vid(2, 5), parca(1, 600, 0, 200)]), C, DA, 1080, 'tr');
  assert.equal(r.engel, true);
  assert.equal(r.satirlar.length, 1, JSON.stringify(r.satirlar));
  assert.match(r.satirlar[0].metin, /^2\. klip: .*klibi kırp \(en çok 3 dk\)/);
  const t = P.onDenetim(proje([parca(1, 600, 100, 110)]), C, DA, 1080, 'tr');
  assert.equal(t.engel, false);
  assert.equal(t.satirlar[0].tur, 'tamam');
});

test('E4 onDenetim: süresi okunamamış WebM → "uyari" satırı, engellemez, özet satırı yine var', () => {
  const k = Object.assign(webm(parca(1, 60, 0, 60)), { sure: null });
  for (const DD of [D, DA]) {
    const r = P.onDenetim(proje([k]), C, DD, 1080, 'tr');
    assert.equal(r.engel, false);
    assert.deepEqual(r.satirlar.map((s) => s.tur), ['uyari', 'tamam']);
    assert.match(r.satirlar[0].metin, /^1\. klip: Bu WebM videonun süresi okunamadı/);
  }
  assert.match(PEN, /sinir_klip_webm: 1/);
});

/* ---------------- sureOku ---------------- */
function sahteVideo(sure, sec = {}) {
  const dinle = {}, v = {
    duration: sure, kaldirilan: 0, atanan: null,
    addEventListener(a, f) { (dinle[a] = dinle[a] || []).push(f); },
    removeEventListener(a, f) { if (dinle[a]) { dinle[a] = dinle[a].filter((x) => x !== f); v.kaldirilan++; } },
    ates(a) { (dinle[a] || []).slice().forEach((f) => f()); },
    dinleyici() { return Object.values(dinle).reduce((t, l) => t + l.length, 0); },
  };
  Object.defineProperty(v, 'currentTime', {
    get() { return 0; },
    set(x) { if (sec.atHata) throw new Error('seek'); v.atanan = x; if (sec.seekSure != null) { v.duration = sec.seekSure; queueMicrotask(() => v.ates('durationchange')); } },
  });
  return v;
}

test('sureOku: geçerli süre hemen; Infinity → sona seek (1e101) → durationchange ile gerçek süre; dinleyiciler kaldırılır', async () => {
  assert.equal(await D.sureOku(sahteVideo(42.5), 50), 42.5);
  const v = sahteVideo(Infinity, { seekSure: 321.4 });
  assert.equal(await D.sureOku(v, 1000), 321.4);
  assert.equal(v.atanan, 1e101);
  assert.equal(v.dinleyici(), 0);
  // seeked / timeupdate ile de gelir
  const v2 = sahteVideo(Infinity);
  const p2 = D.sureOku(v2, 1000);
  v2.duration = 12; v2.ates('timeupdate');
  assert.equal(await p2, 12);
  assert.equal(v2.dinleyici(), 0);
});

test('sureOku: süre gelmezse ms sonunda null; seek atanamazsa null; öğe yoksa null; SURE_MS varsayılan', async () => {
  const v = sahteVideo(Infinity), t0 = Date.now();
  assert.equal(await D.sureOku(v, 30), null);
  assert.ok(Date.now() - t0 >= 25);
  assert.equal(v.dinleyici(), 0);
  const z = sahteVideo(0);
  const pz = D.sureOku(z, 1000);
  z.ates('durationchange');           // hâlâ 0 → beklemeye devam
  z.duration = NaN; z.ates('seeked');
  z.duration = 7; z.ates('seeked');
  assert.equal(await pz, 7);
  assert.equal(await D.sureOku(sahteVideo(Infinity, { atHata: true }), 1000), null);
  assert.equal(await D.sureOku(null), null);
  assert.equal(typeof D.SURE_MS, 'number');
  assert.ok(D.SURE_MS >= 1000);
});

/* ---------------- sesHazirla: WebM'de Range denenmez ---------------- */
function tamponYap(n) {
  const k = [new Float32Array(n), new Float32Array(n)];
  return { sampleRate: 48000, numberOfChannels: 2, length: n, getChannelData: (c) => k[c] };
}
function kayitGetir() {
  const log = [];
  const getir = async (url, init) => {
    const h = (init && init.headers) || {};
    log.push(h.Range || h.range || 'tam');
    return { ok: true, status: 200, headers: { get: () => null }, body: { cancel: () => Promise.resolve() }, arrayBuffer: async () => new Uint8Array(8).buffer };
  };
  return { getir, log };
}

test('sesHazirla (aralik): WebM kaynakta Range isteği atılmaz; ≤ 180 sn → yedek + tam dosya; > 180 sn → ağsız ses_aralik_yok', async () => {
  let cozuldu = 0;
  const g = { AudioBuffer: function (o) { return tamponYap(o.length); }, OfflineAudioContext: function () {
    return { decodeAudioData: () => { cozuldu++; const t = tamponYap(100 * 48000); t.getChannelData(0).fill(0.5); return Promise.resolve(t); } };
  } };
  const kisa = webm(parca(1, 100, 10, 12)), url = new Map([[C.varlikId(kisa.kaynak), 'W']]), yedek = [];
  const k1 = kayitGetir();
  const out = await D.sesHazirla({ klipler: [kisa], url, C, g, getir: k1.getir, aralik: true, yedek: (id) => yedek.push(id) });
  assert.deepEqual(k1.log, ['tam'], 'Range yok, yalnız tam dosya');
  assert.deepEqual(yedek, [C.varlikId(kisa.kaynak)]);
  assert.equal(cozuldu, 1);
  assert.equal(out.getChannelData(0)[48000], 0.5);
  const uzun = webm(parca(1, 600, 100, 110)), k2 = kayitGetir();
  await assert.rejects(D.sesHazirla({ klipler: [uzun], url: new Map([[C.varlikId(uzun.kaynak), 'W']]), C, g, getir: k2.getir, aralik: true }),
    (e) => e.kod === 'ses_aralik_yok' && e.p.s === 600 && e.p.n === 1);
  assert.deepEqual(k2.log, [], 'uzun WebM: hiç istek yok');
});

/* ---------------- editor.js / sayfa bağları (kaynak denetimi) ---------------- */
test('editor.js: klipKur bicim yazar, tüm ekleme yolları klipKur kullanır; WebM süre uyarısı; videoYokla sureOku; uzun_uyari D.metin', () => {
  const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.equal((ciplak.match(/C\.klipYap\(/g) || []).length, 1, 'C.klipYap yalnız klipKur içinde');
  assert.match(ciplak, /function klipKur\(x,sure,mime,ad\)\{\s*var k=C\.klipYap\(\{id:x\.id,tur:x\.tur,sure:sure\}\);\s*if\(k&&k\.tur==='video'&&webmMi\(mime,ad\)\)k\.bicim='webm';/);
  assert.ok((ciplak.match(/klipKur\(/g) || []).length >= 4, 'kütüphane toplu + tek + yükleme yolları');
  assert.match(ciplak, /klipKur\(\{id:y\.id,tur:t\.tur\},r\.sure,t\.mime,f\.name\)/);
  assert.match(ciplak, /'sure_yok_webm':'sure_yok'/);
  assert.match(ciplak, /D\.sureOku\(v,YOKLA_MS\)\.then\(bitir,function\(\)\{bitir\(null\)\}\)/);
  // E6c-ek-4 inceleme: satır metni saf klipUyariSatir'da (D.metin), aracCiz T('uzun_uyari', {n, m}) ile basar
  assert.match(ciplak, /r\.satirlar\.push\(\{n:i\+1,m:D\.metin\(dil,u\.kod,u\.p\)\}\)/);
  assert.match(ciplak, /ku=klipUyariSatir\(k,C,D,DIL,/);
  assert.match(ciplak, /satirlar\.push\(T\('uzun_uyari',s\)\)/);
  assert.match(ciplak, /isFinite\(s\)&&s>0\?Math\.floor\(s\*10\)\/10:null/);
});

test('?v: editor-disa.js f8, editor-disa-pencere.js f3, editor.js f15 — dosya başlıkları ve TR/EN sayfa sırası', () => {
  assert.match(DISA, /^\/\* editor-disa\.js\?v=f10 /);
  assert.match(PEN, /^\/\* editor-disa-pencere\.js\?v=f13 /);
  assert.match(ED, /^\/\* editor\.js\?v=f48 /);
  for (const [dil, H] of Object.entries(SAYFA)) {
    const i = (s) => H.indexOf('/assets/' + s + '" defer></script>');
    for (const s of ['editor-disa.js?v=f10', 'editor-disa-pencere.js?v=f13', 'editor.js?v=f48']) assert.equal(H.split('/assets/' + s + '"').length - 1, 1, dil + ' ' + s);
    assert.ok(i('editor-disa.js?v=f10') > 0 && i('editor-disa.js?v=f10') < i('editor-disa-pencere.js?v=f13') && i('editor-disa-pencere.js?v=f13') < i('editor.js?v=f48'), dil + ' sıra');
    assert.ok(!/editor-disa\.js\?v=f[67]"|editor-disa-pencere\.js\?v=f[12]"|editor\.js\?v=f1[34]"/.test(H), dil + ' eski ?v kalmadı');
  }
});

/* ---------------- E6c-ek-2: inceleme düzeltmeleri ---------------- */
test('E6c-ek-2 yukleKur: hazirla süre vermezse (MediaRecorder WebM) Editörün okuduğu ekSure kayda yazılır; geçersiz ekSure yok sayılır; hazirla süresi önceliklidir', async () => {
  const E = req(fileURLToPath(new URL('assets/editor.js', kok)));
  const kos = async (hsure, ekSure) => {
    const kayit = [];
    const V = {
      hazirla: async () => ({ tur: 'video', mime: 'video/webm', govde: { size: 10 }, sure: hsure, en: 720, boy: 1280 }),
      olustur: async (g) => { kayit.push(g); return { ok: true, id: 7 }; },
      sil: async () => ({ _s: 200 }),
    };
    const X = class { constructor() { this.upload = {}; } open() {} setRequestHeader() {} send() { queueMicrotask(() => { this.status = 200; this.responseText = '{"ok":true}'; this.onload(); }); } abort() {} };
    const r = E.yukleKur({ V, xhr: () => new X(), taban: () => 'https://api.ornek' })({ name: 'kayit.webm' }, null, ekSure);
    assert.equal((await r.p).ok, true);
    return kayit[0];
  };
  assert.equal((await kos(null, 245.37)).sure, 245.4, 'ekSure 0,1 sn yuvarlanır');
  assert.equal((await kos(undefined, 12)).sure, 12);
  for (const x of [undefined, null, NaN, Infinity, 0, -3, '12']) assert.equal((await kos(null, x)).sure, undefined, String(x));
  assert.equal((await kos(30.04, 99)).sure, 30, 'hazirla süresi varsa ekSure kullanılmaz');
  const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.match(ciplak, /yukleIptalli\(f,adimIlerle,r\.sure\)/, 'dosyaHazirla okunan süreyi geçirir');
});

test('E6c-ek-2 secHepsiEkle: WebM süre uyarısı yalnız tek atlanan klip WebM ise (yok===1&&yokW); iki yerde de', () => {
  const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.equal((ciplak.match(/T\(yok===1&&yokW\?'sure_yok_webm':'sure_yok'\)/g) || []).length, 2);
  assert.ok(!/yokW\?'sure_yok_webm'/.test(ciplak.replace(/yok===1&&yokW\?'sure_yok_webm'/g, '')), 'yok===1 koşulsuz kullanım kalmadı');
});

test('E6c-ek-2 pencere: uyarı satırı "i" simgesi + kendi rengi; hata/uyarı satırlarında görünmez önek (TR/EN)', () => {
  assert.match(PEN, /s\.tur === 'tamam' \? '✓' : s\.tur === 'uyari' \? 'i' : '!'/);
  assert.match(PEN, /if \(s\.tur === 'hata' \|\| s\.tur === 'uyari'\) li\.appendChild\(el\('span', 'sr', T\('onek_' \+ s\.tur\)\)\)/);
  assert.equal(P.M.tr.onek_hata, 'Engel: ');
  assert.equal(P.M.tr.onek_uyari, 'Uyarı: ');
  assert.equal(P.M.en.onek_hata, 'Blocking: ');
  assert.equal(P.M.en.onek_uyari, 'Warning: ');
  assert.deepEqual(Object.keys(P.M.tr).sort(), Object.keys(P.M.en).sort());
  assert.match(oku('assets/editor-disa-pencere.css'), /\.ed-dp-s-uyari \.ed-dp-s-i\{background:var\(--warn-on-soft\);color:var\(--warn-soft\)/);
});

/* ---------------- canlı puanlamadan küçük düzeltmeler ---------------- */
test('puanlama: AI paneli Kurgula/Düzelt/Gönder ikincil (btn-cizgi); boş projede PC düğmesi önizleme alanının birincili (f32, Berkay 22.12); boş seçici çubuğu gizli', () => {
  const AP = oku('assets/editor-ai-panel.js');
  for (const s of ['eap-kurgula', 'eap-duzelt', 'eap-gb-gonder']) {
    assert.match(AP, new RegExp("'btn btn-cizgi btn-kucuk " + s + "'"), s);
    assert.ok(!AP.includes("'btn btn-ana btn-kucuk " + s + "'"), s + ' btn-ana kalmadı');
  }
  const ciplak = ED.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.match(ciplak, /bosPc=dugme\('btn btn-ana',T\('pc_sec'\),\{id:'ed6-bos-pc','data-birincil':''\}\)/);
  assert.match(ciplak, /bosKut=dugme\('btn btn-cizgi',T\('kut_sec'\),\{id:'ed6-bos-kut'\}\)/);
  assert.match(ciplak, /if\(secCubuk\)secCubuk\.hidden=!secIz\.children\.length;/);
  assert.match(oku('assets/editor-e6.css'), /\.ed6-sec-cubuk\[hidden\][^{]*\{display:none\}/);
});

test('puanlama: proje adı 16 px (kabuktan); dokunmatikte aralık tutamacı ve AI rozeti en az --dokunma', () => {
  const EC = oku('assets/editor.css'), AC = oku('assets/editor-ai-panel.css');
  // f9: proje adı dahil tüm .kutu metin girdileri 16 px'i kabuk studyo-hesap.css .kutu kuralından alır; editöre özel ezme kalmadı
  assert.match(oku('assets/studyo-hesap.css'), /\.kutu\{[^}]*font:var\(--t-16\)/);
  assert.ok(!/font-size:var\(--ck-fs-16\)/.test(EC.replace(/\/\*[\s\S]*?\*\//g, '')), 'editor.css 16 px ezmesi yok');
  const kaba = EC.slice(EC.indexOf('@media (pointer:coarse),(max-width:560px)'));
  assert.ok(kaba.length > 0 && /\.ed-aralik-i\{min-block-size:var\(--dokunma\)\}/.test(kaba));
  assert.match(AC, /@media \(pointer:coarse\)\{\.eap-rozet\{min-block-size:var\(--dokunma\);min-inline-size:var\(--dokunma\)/);
});
