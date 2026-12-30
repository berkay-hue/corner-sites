// node --test src/smc-editor-e6c-istemci.test.mjs — Editör E6c (önizleme/kayıt geçişleri + aralıklı ses çözme) istemci testleri.
// H9: editor-oynat.js havuzPlan/slotAta — aynı kaynaktan ardışık parça öbür yuvaya önceden yüklenir (anahtar "kaynak#sıra").
// H10: editor-disa.js akisKarar — klip sırası değişince SAPMA'dan bağımsız (kayma > SINIR_ESIK) seek, hedefteyse 'sira'; klip içinde SAPMA.
// H4: editor-disa.js aralıklı çözme — sinirDenetle/klipUyari kuralı (destekli: klip süresi, desteksiz: kaynak süresi, E6a aynen),
//     sesAraliklari, ornekSec, bayParcalari, moovBul (Range), sesIzi (AivideoMux ile kurulmuş MP4), aralikCoz (sahte AudioDecoder:
//     yerleşim + başarı/iptal/hata yolunda close), aralikSes / sesHazirla uçtan uca ve eski yola dönüş (bellek koruması).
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
const O = req(fileURLToPath(new URL('assets/editor-oynat.js', kok)));
const X = req(fileURLToPath(new URL('assets/aivideo-mux.js', kok)));
const DISA_SRC = oku('assets/editor-disa.js');

const vid = (id, sure) => C.klipYap({ id, tur: 'video', sure });
const parca = (id, sure, bas, bit) => Object.assign(vid(id, sure), { bas, bit });

/* ---------------- H9 ---------------- */
test('H9 havuzPlan: aynı kaynaktan ardışık parçalar [A0-5, A5-10, A10-15, B] → sıradaki parça öbür yuvaya; slotAta src korur', () => {
  const A = vid(1, 15).kaynak, B = vid(2, 5).kaynak;
  const L = [parca(1, 15, 0, 5), parca(1, 15, 5, 10), parca(1, 15, 10, 15), vid(2, 5)];
  assert.deepEqual(O.havuzPlan(L, 0), [A + '#0', A + '#1']);
  assert.deepEqual(O.havuzPlan(L, 1), [A + '#1', A + '#2']);
  assert.deepEqual(O.havuzPlan(L, 2), [A + '#2', B + '#3']);
  assert.deepEqual(O.havuzPlan(L, 3), [B + '#3']);
  // geçişte: 1. parça yuvası boşalır, aynı kaynaklı 3. parça oraya gider (yeniden yükleme değil, yalnız konumlama)
  assert.deepEqual(O.slotAta([A + '#0', A + '#1'], [A + '#1', A + '#2']), [A + '#2', A + '#1']);
  assert.equal(O.anahtarYap(A, 2), A + '#2');
  // baştan sona yürüt: en çok HAVUZ yuva, şimdiki parça hep yüklü; kaynak değişimi (gerçek yükleme) yalnız B için
  let yuva = ['', ''], yukleme = 0;
  for (let i = 0; i < L.length; i++) {
    const h = O.slotAta(yuva, O.havuzPlan(L, i));
    assert.ok(h.filter(Boolean).length <= O.HAVUZ);
    assert.ok(h.includes(O.anahtarYap(L[i].kaynak, i)));
    for (let s = 0; s < 2; s++) if (h[s] && O.anahtarKaynak(h[s]) !== O.anahtarKaynak(yuva[s])) yukleme++;
    yuva = h;
  }
  assert.equal(yukleme, 3, 'A iki yuvaya bir kez + B bir kez');
});

/* ---------------- H10 ---------------- */
test('H10 akisKarar: başka öğe → baslat; aynı öğe + klip sırası değişti → kayma > 0,05 ise seek, değilse sira; klip içinde SAPMA (0,3)', () => {
  const el = {}, el2 = {};
  assert.equal(D.akisKarar({ el: null, index: -1 }, { el, index: 0, cur: 0, hedef: 0, seeking: false }), 'baslat');
  assert.equal(D.akisKarar({ el: el2, index: 0 }, { el, index: 1, cur: 0, hedef: 0, seeking: false }), 'baslat');
  // [A0-5][A5.2-10]: sınırda cur 5,0, hedef 5,2 → fark 0,2 < SAPMA; eski kural null verirdi (0,2 sn kayma kalırdı)
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5, hedef: 5.2, seeking: false }), 'seek');
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5, hedef: 5.2, seeking: true }), 'seek', 'sınırda seek sürse de');
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5.1, hedef: 5, seeking: false }), 'seek', 'geride de');
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5.06, hedef: 5, seeking: false }), 'seek', '~2 kare kayma kalmaz');
  // kesintisiz bölme [A0-5][A5-10]: öğe zaten hedefte → gereksiz seek yok (kare donmaz), yalnız sıra güncellenir
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5, hedef: 5, seeking: false }), 'sira');
  assert.equal(D.akisKarar({ el, index: 0 }, { el, index: 1, cur: 5.03, hedef: 5, seeking: false }), 'sira', '1 kare içinde');
  assert.equal(D.akisKarar({ el, index: 1 }, { el, index: 1, cur: 5, hedef: 5.2, seeking: false }), null);
  assert.equal(D.akisKarar({ el, index: 1 }, { el, index: 1, cur: 5, hedef: 5.5, seeking: false }), 'seek');
  assert.equal(D.akisKarar({ el, index: 1 }, { el, index: 1, cur: 5, hedef: 5.5, seeking: true }), null, 'seek sürerken tekrar yok');
  // akisCiz kararı akisKarar'dan alır; seek ve sira'da aktifIndex'i günceller, sira'da currentTime'a dokunmaz
  const i = DISA_SRC.indexOf('function akisCiz(');
  const govde = DISA_SRC.slice(i, DISA_SRC.indexOf('const r = await K.kodlaSonuc', i));
  assert.ok(/akisKarar\(\{ el: aktifVideo, index: aktifIndex \}/.test(govde));
  assert.ok(/karar === 'seek'\) \{\s*aktifIndex = e\.index;/.test(govde));
  assert.ok(/karar === 'sira'\) aktifIndex = e\.index;/.test(govde));
  assert.ok(!/SAPMA|SINIR_ESIK/.test(govde), 'eşikler yalnız akisKarar içinde');
});

/* ---------------- H4: kural ---------------- */
test('H4 kural: 600 sn kaynaktan 10 sn klip destekli bayrakla geçer, desteksiz bayrakla eski uyarı/hata (E6a aynen)', () => {
  const k = parca(1, 600, 100, 110), json = { oran: '9:16', klipler: [k] };
  assert.equal(D.sinirDenetle(json, C, 1080, { aralik: true }), null);
  assert.equal(D.klipUyari(k, C, { aralik: true }), null);
  const s = D.sinirDenetle(json, C, 1080, { aralik: false });
  assert.equal(s.kod, 'sinir_klip_sure'); assert.deepEqual(s.p, { n: 1, s: 600, m: 180 });
  const u = D.klipUyari(k, C, { aralik: false });
  assert.deepEqual(u, { kod: 'klip_uzun', p: { s: 600, m: 180, d: 3 } }, 'kirp yok: eski metin');
  // Node'da (window yok) varsayılan desteksiz → E6a davranışı
  assert.equal(D.aralikDestek(), false);
  assert.equal(D.sinirDenetle(json, C).kod, 'sinir_klip_sure');
  assert.equal(D.klipUyari(k, C).p.kirp, undefined);
  assert.equal(D.klipUyari(k, 600).kod, 'klip_uzun', 'sayı (kaynak süresi) ile eski kural');
  // destekli: klip > 180 → kırp uyarısı / sinir_klip_kirp; tam 180 geçer
  const uzun = parca(1, 600, 0, 200);
  const s2 = D.sinirDenetle({ oran: '9:16', klipler: [vid(2, 5), uzun] }, C, 1080, { aralik: true });
  assert.equal(s2.kod, 'sinir_klip_kirp'); assert.deepEqual(s2.p, { n: 2, s: 200, m: 180 });
  assert.deepEqual(D.klipUyari(uzun, C, { aralik: true }), { kod: 'klip_uzun', p: { s: 200, m: 180, d: 3, kirp: 1 } });
  assert.equal(D.klipUyari(parca(1, 600, 0, 180), C, { aralik: true }), null);
  assert.equal(D.klipUyari(uzun, null, { aralik: true }).p.s, 200, 'C yoksa bit − bas');
  // görsel ve çıktı sınırı aynen
  assert.equal(D.klipUyari(C.klipYap({ id: 3, tur: 'gorsel' }), C, { aralik: true }), null);
  const kl = [parca(1, 600, 0, 100), parca(1, 600, 100, 190)];
  assert.equal(D.sinirDenetle({ oran: '9:16', klipler: kl }, C, 1080, { aralik: true }).kod, 'sinir_cikti');
  assert.equal(D.kaynakSure(k, C, true), 10);
  assert.equal(D.kaynakSure(k, C, false), 600);
});

test('H4 metinler: klip_kirp / sinir_klip_kirp TR+EN; desteksiz yolda kırpmanın yetmediği söylenir (E6c-ek); TR-EN anahtar eşliği', () => {
  const kirp = D.klipUyari(parca(1, 600, 0, 200), C, { aralik: true }), eski = D.klipUyari(vid(1, 600), C, { aralik: false });
  assert.equal(D.metin('tr', 'klip_uzun', kirp.p), 'Bu klip 3 dakikadan uzun; dışa aktarmak için klibi kırp (en çok 3 dk). Çoğu MP4’te videonun tamamı değil, yalnız kullandığın bölüm sayılır.');
  assert.equal(D.metin('en', 'klip_uzun', kirp.p), 'This clip is longer than 3 minutes; to export, trim the clip (at most 3 min). In most MP4s only the part you use counts, not the whole video.');
  assert.equal(D.metin('tr', 'klip_uzun', eski.p), 'Bu video 3 dakikadan uzun; bu tarayıcıda videonun tamamı okunduğu için kırpmak yetmez. Dışa aktarmak için videonun 3 dakikadan kısa bir sürümünü yükle ya da bu klibi sil.');
  assert.equal(D.metin('en', 'klip_uzun', eski.p), 'This video is longer than 3 minutes; this browser reads the whole video, so trimming will not help. To export, upload a version under 3 minutes or delete this clip.');
  assert.equal(D.metin('tr', 'klip_uzun_rozet', kirp.p), 'Kırp ≤ 3 dk');
  assert.equal(D.metin('tr', 'klip_uzun_rozet', eski.p), '3 dk üstü');
  assert.equal(D.uyariMetin('sinir_klip_kirp', { n: 2, s: 200, m: 180 }, 'tr'), '2. klip 3 dk 20 sn uzunluğunda; dışa aktarma klip başına en çok 3 dk destekler. Klibi kırp (en çok 3 dk); çoğu MP4’te yalnız kullandığın bölüm sayılır. Dışa aktarma başlamadı.');
  assert.equal(D.uyariMetin('sinir_klip_kirp', { n: 2, s: 200, m: 180 }, 'en'), 'Clip 2 is 3 min 20 s long; export supports at most 3 min per clip. Trim the clip (at most 3 min); in most MP4s only the part you use counts. Export did not start.');
  assert.ok(D.hataMetin(Object.assign(new Error('x'), { kod: 'sinir_klip_kirp', p: { n: 1, s: 200, m: 180 } }), 'tr').includes('Klibi kırp'));
  assert.deepEqual(Object.keys(D.M.tr).sort(), Object.keys(D.M.en).sort());
  for (const k of ['klip_kirp', 'sinir_klip_kirp']) {
    assert.ok(D.M.tr[k] && D.M.en[k], k);
    assert.deepEqual((D.M.tr[k].match(/\{\w+\}/g) || []).sort(), (D.M.en[k].match(/\{\w+\}/g) || []).sort(), k + ' yer tutucular');
  }
});

/* ---------------- H4: saf hesaplar ---------------- */
test('H4 sesAraliklari: kaynak başına birleştirme (boşluk ≤ 2 sn), sessiz klip atlanır, birleşik ≤ KLIP_SN; başka kaynak/görsel yok', () => {
  const kl = [parca(1, 600, 10, 20), parca(2, 60, 0, 5), parca(1, 600, 21, 30), parca(1, 600, 25, 26), parca(1, 600, 100, 110),
    C.klipYap({ id: 1, tur: 'gorsel' })];
  const sessiz = (k, i) => (i === 3 ? 0 : 1);
  const id = C.varlikId(kl[0].kaynak);
  assert.deepEqual(D.sesAraliklari(kl, id, C, sessiz), [{ bas: 10, bit: 30, klipler: [0, 2] }, { bas: 100, bit: 110, klipler: [4] }]);
  assert.deepEqual(D.sesAraliklari(kl, id, C, null).map(a => a.klipler), [[0, 2, 3], [4]]);
  assert.deepEqual(D.sesAraliklari(kl, id, C, sessiz, 0).length, 3, 'birleştirme eşiği 0');
  // sırası ters klipler kaynak saniyesine göre sıralanır; 0-100 + 101-190 birleşirse 190 > 180 → ayrı
  const kl2 = [parca(1, 600, 101, 190), parca(1, 600, 0, 100)];
  assert.deepEqual(D.sesAraliklari(kl2, id, C, null), [{ bas: 0, bit: 100, klipler: [1] }, { bas: 101, bit: 190, klipler: [0] }]);
  // her aralık ≤ KLIP_SN (aralık tamponu belleği eski yolun üst sınırını aşmaz)
  for (const a of D.sesAraliklari([parca(1, 600, 0, 90), parca(1, 600, 91, 180), parca(1, 600, 181, 270)], id, C, null)) assert.ok(a.bit - a.bas <= 180);
});

test('H4 ornekSec: t = (dts − kayma)/ölçek + gecikme; ön/arka yük; aralık dışı null', () => {
  const iz = { olcek: 48000, stts: [[300, 1024]], ornekSayisi: 300, kayma: 1024, gecikme: 0 };
  const beklenen = (bas, bit, on, ard) => {
    const r = [];
    for (let i = 0; i < 300; i++) { const t = (i * 1024 - 1024) / 48000, s = 1024 / 48000; if (t + s > bas - on && t < bit + ard) r.push(i); }
    return r;
  };
  const s = D.ornekSec(iz, 2, 3);
  const b = beklenen(2, 3, D.ARALIK.ON_YUK, D.ARALIK.ARD_YUK);
  assert.equal(s.ilk, b[0]); assert.equal(s.son, b[b.length - 1]); assert.equal(s.zaman.length, b.length);
  assert.ok(Math.abs(s.zaman[0] - (s.ilk * 1024 - 1024) / 48000) < 1e-12);
  assert.ok(s.zaman[0] <= 2 - D.ARALIK.ON_YUK + 1024 / 48000, 'ön yük');
  const s0 = D.ornekSec(iz, 2, 3, 0, 0), b0 = beklenen(2, 3, 0, 0);
  assert.deepEqual([s0.ilk, s0.son], [b0[0], b0[b0.length - 1]]);
  assert.equal(D.ornekSec(iz, 0, 0.01, 0, 0).ilk, 1, 'kayma (ön dolgu): 0. örnek [−21 ms, 0) aralığında, atlanır; 1. örnek t=0');
  assert.equal(D.ornekSec(iz, 0, 0.01).ilk, 0, 'ön yükle ön dolgu örneği de çözücüye gider');
  assert.equal(D.ornekSec(Object.assign({}, iz, { kayma: 0, gecikme: 1 }), 0, 0.5, 0, 0), null, 'gecikme (boş düzenleme) 1 sn: ilk 1 sn örnek yok');
  assert.equal(D.ornekSec(iz, 100, 110), null, 'kaynak sonrası');
  // değişken stts
  const iz2 = { olcek: 1000, stts: [[2, 100], [2, 400]], ornekSayisi: 4, kayma: 0, gecikme: 0 };
  assert.deepEqual(D.ornekSec(iz2, 0.25, 0.5, 0, 0).zaman, [0.2]);
  assert.deepEqual(D.ornekSec(iz2, 0.65, 0.7, 0, 0).zaman, [0.6]);
});

test('H4 bayParcalari: ardışık/yakın örnekler tek Range, boşluk ve azami boyutla bölünür', () => {
  const ofs = [0, 10, 20, 1000000, 1000010], boy = [10, 10, 10, 10, 10];
  assert.deepEqual(D.bayParcalari(ofs, boy, 0, 4, 100), [{ bas: 0, son: 30, ornekIlk: 0, ornekSon: 2 }, { bas: 1000000, son: 1000020, ornekIlk: 3, ornekSon: 4 }]);
  assert.deepEqual(D.bayParcalari(ofs, boy, 0, 4).length, 2, 'varsayılan 512 KB boşluk: 1 MB aralık bölünür');
  assert.deepEqual(D.bayParcalari([0, 10, 300000], [10, 10, 10], 0, 2).length, 1, 'varsayılan 512 KB boşluk: 300 KB aralık tek istek');
  assert.deepEqual(D.bayParcalari(ofs, boy, 0, 2, 100, 15).map(p => [p.ornekIlk, p.ornekSon]), [[0, 0], [1, 1], [2, 2]], 'azami 15 bayt');
  assert.deepEqual(D.bayParcalari([50, 0], [10, 10], 0, 1, 100).length, 2, 'geri giden ofset yeni parça');
  assert.deepEqual(D.bayParcalari(ofs, boy, 1, 1, 100), [{ bas: 10, son: 20, ornekIlk: 1, ornekSon: 1 }]);
});

/* ---------------- H4: MP4 + Range ---------------- */
const SN = 6, ORNEK = Math.ceil(SN * 48000 / 1024);
const degerOf = (i) => (i + 1) / 1000;      // sahte çözücü: i. AAC örneği → sabit değer (i + 1)/1000
function mp4Kur(oncu = 1024) {
  const m = X.olustur({ video: { codec: 'avc', genislik: 16, yukseklik: 16, fps: 30, avcC: new Uint8Array([1, 66, 0, 30, 255, 225, 0]) },
    ses: { codec: 'aac', ornekHizi: 48000, kanal: 2, oncu } });
  m.videoEkle(new Uint8Array([0, 0, 0, 1, 101]), 0, SN * 1e6, true);
  for (let i = 0; i < ORNEK; i++) m.sesEkle(new Uint8Array([i & 255, i >> 8, 0xaa, 0xbb, 0xcc, 0xdd]), i * 1024 * 1e6 / 48000, 1024 * 1e6 / 48000);
  return new Uint8Array(m.bitir());
}
/* moov'u sona taşı: ftyp + mdat(dolgu) + moov — offsetler geçersiz olur ama moovBul yalnız kutuları atlar */
function moovSonda(buf, dolgu) {
  const k = []; let i = 0;
  while (i < buf.length) { const n = ((buf[i] << 24) >>> 0) + (buf[i + 1] << 16) + (buf[i + 2] << 8) + buf[i + 3]; k.push(buf.subarray(i, i + n)); i += n; }
  const tip = (b) => String.fromCharCode(b[4], b[5], b[6], b[7]);
  const ftyp = k.find(b => tip(b) === 'ftyp'), moov = k.find(b => tip(b) === 'moov');
  const mdat = new Uint8Array(8 + dolgu); mdat.set([(mdat.length >>> 24) & 255, (mdat.length >>> 16) & 255, (mdat.length >>> 8) & 255, mdat.length & 255, 109, 100, 97, 116]);
  const o = new Uint8Array(ftyp.length + mdat.length + moov.length);
  o.set(ftyp, 0); o.set(mdat, ftyp.length); o.set(moov, ftyp.length + mdat.length);
  return { dosya: o, moov };
}
function sahteGetir(buf, sec = {}) {
  const log = [];
  const getir = async (url, init) => {
    const h = (init && init.headers) || {}, rg = h.Range || h.range;
    log.push(rg || 'tam');
    if (sec.ret) throw new Error('ag');
    const m = rg && /^bytes=(\d+)-(\d+)$/.exec(rg);
    if (!m || sec.aralikYok) {
      return { ok: true, status: 200, headers: { get: () => null }, body: { cancel: () => Promise.resolve() }, arrayBuffer: async () => buf.slice().buffer };
    }
    const a = Number(m[1]), b = Math.min(buf.length - 1, Number(m[2]));
    return { ok: true, status: 206, headers: { get: (k) => (k.toLowerCase() === 'content-range' ? 'bytes ' + a + '-' + b + '/' + buf.length : null) },
      arrayBuffer: async () => buf.slice(a, b + 1).buffer };
  };
  return { getir, log };
}
class SahteChunk { constructor(o) { Object.assign(this, o); this.byteLength = o.data.length; this.ilk = o.data[0] + (o.data[1] << 8); } }
function sahteDecoder(sec = {}) {
  const durum = { kurulan: [], kapanan: 0, cozulen: 0, decoderlar: [] };
  class AD {
    constructor(o) { this.o = o; this.state = 'unconfigured'; this.decodeQueueSize = 0; this.bek = []; durum.decoderlar.push(this); }
    static isConfigSupported(cfg) { return Promise.resolve({ supported: sec.desteksiz ? false : true, config: cfg }); }
    configure(cfg) { this.state = 'configured'; durum.kurulan.push(cfg); }
    decode(ch) {
      durum.cozulen++;
      if (sec.hataNe != null && durum.cozulen === sec.hataNe) { this.o.error(new Error('decode')); return; }
      this.bek.push(ch);
      if (sec.iptal && durum.cozulen === 1) sec.iptal.aborted = true;
    }
    async flush() {
      for (const ch of this.bek.splice(0)) {
        const v = degerOf(ch.ilk);
        this.o.output({ sampleRate: 48000, numberOfChannels: 2, numberOfFrames: 1024, timestamp: ch.timestamp,
          copyTo: (d, x) => d.fill(x.planeIndex === 1 ? -v : v), close() {} });
      }
    }
    close() { this.state = 'closed'; durum.kapanan++; }
  }
  return { AD, durum };
}
function tamponYap(n) {
  const k = [new Float32Array(n), new Float32Array(n)];
  return { sampleRate: 48000, numberOfChannels: 2, length: n, getChannelData: (c) => k[c] };
}

test('H4 moovBul: moov başta (≤64 KB tek istek) ve sonda (kutular Range ile atlanır); Range desteklenmezse aralik_yok', async () => {
  const buf = mp4Kur();
  const r1 = sahteGetir(buf);
  const moov1 = await D.moovBul(r1.getir, 'u');
  assert.equal(String.fromCharCode(...moov1.subarray(4, 8)), 'moov');
  assert.deepEqual(r1.log, ['bytes=0-65535']);
  const { dosya, moov } = moovSonda(buf, 200000);
  const r2 = sahteGetir(dosya);
  const moov2 = await D.moovBul(r2.getir, 'u');
  assert.deepEqual(Array.from(moov2), Array.from(moov));
  assert.ok(r2.log.length >= 2 && r2.log.length <= 3, 'ilk 64 KB + (gerekirse başlık) + moov: ' + r2.log.join(' '));
  await assert.rejects(D.moovBul(sahteGetir(buf, { aralikYok: true }).getir, 'u'), (e) => e.kod === 'aralik_yok');
  const webm = new Uint8Array(1000); webm.set([0x1a, 0x45, 0xdf, 0xa3]);
  await assert.rejects(D.moovBul(sahteGetir(webm).getir, 'u'), (e) => e.kod === 'aralik_yok', 'MP4 değil');
});

test('H4 sesIzi: AivideoMux MP4 → AAC izi, kayma = oncu (1024), ofset/boyut örnek baytlarını gösterir; ses izi yoksa null', async () => {
  const buf = mp4Kur();
  const moov = await D.moovBul(sahteGetir(buf).getir, 'u');
  const iz = D.sesIzi(moov, X);
  assert.equal(iz.olcek, 48000); assert.equal(iz.ornekSayisi, ORNEK); assert.equal(iz.sr, 48000); assert.equal(iz.kanal, 2);
  assert.equal(iz.codec, 'mp4a.40.2'); assert.equal(iz.kayma, 1024); assert.equal(iz.gecikme, 0);
  assert.deepEqual(Array.from(iz.asc), Array.from(X.ascUret(48000, 2)));
  for (const i of [0, 1, 77, ORNEK - 1]) {
    assert.equal(iz.boy[i], 6);
    assert.deepEqual(Array.from(buf.subarray(iz.ofs[i], iz.ofs[i] + 2)), [i & 255, i >> 8], i + '. örnek');
  }
  assert.equal(D.sesIzi(await D.moovBul(sahteGetir(mp4Kur(0)).getir, 'u'), X).kayma, 0, 'oncu yok');
  const sessiz = X.olustur({ video: { codec: 'avc', genislik: 16, yukseklik: 16, avcC: new Uint8Array([1, 66, 0, 30, 255, 225, 0]) } });
  sessiz.videoEkle(new Uint8Array([1, 2]), 0, 1e6, true);
  const sb = new Uint8Array(sessiz.bitir());
  assert.equal(D.sesIzi(await D.moovBul(sahteGetir(sb).getir, 'u'), X), null);
  assert.throws(() => D.sesIzi(moov, null), (e) => e.kod === 'aralik_yok');
  // ascBilgi / ascAl
  assert.deepEqual(D.ascBilgi(new Uint8Array([0x11, 0x90])), { nesne: 2, sr: 48000, kanal: 2 });
  assert.equal(D.ascAl(new Uint8Array([9, 9, 9])), null);
});

test('H4 aralikCoz: yalnız aralığın örnekleri indirilir/çözülür, tampon baslangic = bas; çözücü başarı, iptal ve hata yolunda kapanır', async () => {
  const buf = mp4Kur(), gt = sahteGetir(buf);
  const iz = D.sesIzi(await D.moovBul(gt.getir, 'u'), X);
  const { AD, durum } = sahteDecoder();
  const g = { AudioDecoder: AD, EncodedAudioChunk: SahteChunk };
  const t = await D.aralikCoz({ getir: gt.getir, url: 'u', iz, bas: 2, bit: 3, g });
  assert.equal(t.baslangic, 2); assert.equal(t.length, 48000); assert.equal(t.numberOfChannels, 2);
  const sec = D.ornekSec(iz, 2, 3);
  assert.equal(durum.cozulen, sec.son - sec.ilk + 1, 'yalnız aralık + ön/arka yük örnekleri çözüldü');
  assert.ok(durum.cozulen < ORNEK / 4);
  assert.equal(durum.kapanan, 1, 'başarıda close');
  assert.equal(durum.kurulan[0].codec, 'mp4a.40.2'); assert.equal(durum.kurulan[0].sampleRate, 48000);
  // kaynak 2,5 sn → örnek floor((2,5·48000 + 1024)/1024) (kayma 1024)
  const i25 = Math.floor((2.5 * 48000 + 1024) / 1024);
  assert.ok(Math.abs(t.getChannelData(0)[24000] - degerOf(i25)) < 1e-6);
  assert.ok(Math.abs(t.getChannelData(1)[24000] + degerOf(i25)) < 1e-6, 'kanal 2 ayrı düzlem');
  assert.ok(Math.abs(t.getChannelData(0)[0] - degerOf(Math.floor((2 * 48000 + 1024) / 1024))) < 1e-6, 'tampon başı = kaynak 2,0 sn');
  assert.ok(gt.log.every(x => x.startsWith('bytes=')), 'tam dosya istenmedi');
  // iptal: örnekler birbirinden uzak (her biri ayrı Range parçası, ESZAMAN grupları) → ilk decode'dan sonra sinyal kesilir,
  // sonraki grupta iptal; close. Sanal 100 MB dosya: her Range isteği sıfır baytla yanıtlanır.
  const sanal = async (u, init) => {
    const m = /^bytes=(\d+)-(\d+)$/.exec(init.headers.Range), a = Number(m[1]), z = Number(m[2]);
    return { status: 206, headers: { get: () => 'bytes ' + a + '-' + z + '/100000000' }, arrayBuffer: async () => new ArrayBuffer(z - a + 1) };
  };
  const izU = Object.assign({}, iz, { stts: [[50, 1024]], ornekSayisi: 50, kayma: 0, ofs: Array.from({ length: 50 }, (_, i) => i * 1000000), boy: Array(50).fill(6) });
  const iptal = { aborted: false }, d2 = sahteDecoder({ iptal });
  await assert.rejects(D.aralikCoz({ getir: sanal, url: 'u', iz: izU, bas: 0, bit: 1, g: { AudioDecoder: d2.AD, EncodedAudioChunk: SahteChunk }, sinyal: iptal }),
    (e) => e.kod === 'iptal');
  assert.equal(d2.durum.cozulen, D.ARALIK.ESZAMAN, 'iptal sonrası yeni grup indirilmez');
  assert.equal(d2.durum.kapanan, 1, 'iptal yolunda close');
  const iptal0 = { aborted: true }, d0 = sahteDecoder();
  await assert.rejects(D.aralikCoz({ getir: gt.getir, url: 'u', iz, bas: 0, bit: 5, g: { AudioDecoder: d0.AD, EncodedAudioChunk: SahteChunk }, sinyal: iptal0 }), (e) => e.kod === 'iptal');
  assert.equal(d0.durum.kapanan, 1, 'baştan iptal: close');
  // çözücü hatası
  const d3 = sahteDecoder({ hataNe: 3 });
  await assert.rejects(D.aralikCoz({ getir: gt.getir, url: 'u', iz, bas: 0, bit: 5, g: { AudioDecoder: d3.AD, EncodedAudioChunk: SahteChunk } }), /decode/);
  assert.equal(d3.durum.kapanan, 1, 'hata yolunda close');
  // Range kırılırsa (200) aralik_yok + close
  const d4 = sahteDecoder();
  await assert.rejects(D.aralikCoz({ getir: sahteGetir(buf, { aralikYok: true }).getir, url: 'u', iz, bas: 0, bit: 5, g: { AudioDecoder: d4.AD, EncodedAudioChunk: SahteChunk } }), (e) => e.kod === 'aralik_yok');
  assert.equal(d4.durum.kapanan, 1);
  // yapılandırma desteklenmiyor → aralik_yok, çözücü hiç kurulmaz
  const d5 = sahteDecoder({ desteksiz: true });
  await assert.rejects(D.aralikCoz({ getir: gt.getir, url: 'u', iz, bas: 0, bit: 5, g: { AudioDecoder: d5.AD, EncodedAudioChunk: SahteChunk } }), (e) => e.kod === 'aralik_yok');
  assert.equal(d5.durum.decoderlar.length, 0);
  assert.equal(await D.aralikCoz({ getir: gt.getir, url: 'u', iz, bas: 100, bit: 101, g }), null, 'aralıkta örnek yok');
});

test('H4 sesHazirla (aralik): 600 sn kaynaktan 2–3 sn klip yalnız Range ile çözülür ve çizelgeye yerleşir', async () => {
  const buf = mp4Kur(), gt = sahteGetir(buf), { AD, durum } = sahteDecoder();
  const k = parca(1, 600, 2, 3), kl = [vid(2, 1), k];
  // 2. kaynak (vid 2) için ayrı dosya: ses izi yok → 0 örnek, sessiz
  const sessiz = X.olustur({ video: { codec: 'avc', genislik: 16, yukseklik: 16, avcC: new Uint8Array([1, 66, 0, 30, 255, 225, 0]) } });
  sessiz.videoEkle(new Uint8Array([1, 2]), 0, 1e6, true);
  const sb = new Uint8Array(sessiz.bitir()), gs = sahteGetir(sb);
  const url = new Map([[C.varlikId(kl[0].kaynak), 'S'], [C.varlikId(k.kaynak), 'A']]);
  const getir = (u, i) => (u === 'A' ? gt.getir(u, i) : gs.getir(u, i));
  const g = { AudioDecoder: AD, EncodedAudioChunk: SahteChunk, AudioBuffer: function (o) { return tamponYap(o.length); } };
  const yedek = [];
  const out = await D.sesHazirla({ klipler: kl, url, C, g, getir, aralik: true, Mux: X, yedek: (id) => yedek.push(id) });
  assert.ok(out, 'ses var');
  assert.deepEqual(yedek, []);
  assert.ok(gt.log.every(x => x.startsWith('bytes=')) && gs.log.every(x => x.startsWith('bytes=')), 'tam dosya indirilmedi');
  assert.equal(out.length, 2 * 48000);
  assert.equal(out.getChannelData(0)[24000], 0, '1. klip (sessiz kaynak) boş');
  const i25 = Math.floor((2.5 * 48000 + 1024) / 1024);
  assert.ok(Math.abs(out.getChannelData(0)[48000 + 24000] - degerOf(i25)) < 1e-6, '2. klibin ortası = kaynak 2,5 sn');
  assert.equal(durum.kapanan, durum.decoderlar.length);
});

test('H4 sesHazirla eski yola dönüş: Range yoksa kaynak > 180 sn → ses_aralik_yok (tam dosya indirilmez, yeniden deneme yok); ≤ 180 → yedek + decodeAudioData', async () => {
  const buf = mp4Kur(), { AD } = sahteDecoder();
  const gUzun = { AudioDecoder: AD, EncodedAudioChunk: SahteChunk, AudioBuffer: function (o) { return tamponYap(o.length); } };
  const uz = sahteGetir(buf, { aralikYok: true });
  const k = parca(1, 600, 100, 110), url = new Map([[C.varlikId(k.kaynak), 'A']]);
  await assert.rejects(D.sesHazirla({ klipler: [k], url, C, g: gUzun, getir: uz.getir, aralik: true, Mux: X }),
    (e) => e.kod === 'ses_aralik_yok' && e.p.n === 1 && e.p.s === 600 && e.p.m === 180);
  assert.ok(!uz.log.includes('tam'), 'uzun kaynakta tam dosya istenmedi (bellek koruması)');
  assert.equal(uz.log.length, 1, 'yapısal aralik_yok: yeniden denenmez');
  // kısa kaynak: yedek çağrılır, eski yol (tam indirme + decodeAudioData)
  const kisa = parca(1, 100, 10, 12), yedek = [];
  let cozuldu = 0;
  const gKisa = Object.assign({}, gUzun, { OfflineAudioContext: function () {
    return { decodeAudioData: (ab) => { cozuldu++; const t = tamponYap(100 * 48000); t.getChannelData(0).fill(0.25); return Promise.resolve(t); } };
  } });
  const ks = sahteGetir(buf, { aralikYok: true });
  const out = await D.sesHazirla({ klipler: [kisa], url, C, g: gKisa, getir: ks.getir, aralik: true, Mux: X, yedek: (id) => yedek.push(id) });
  assert.deepEqual(yedek, [C.varlikId(kisa.kaynak)]);
  assert.equal(cozuldu, 1);
  assert.ok(ks.log.includes('tam'));
  assert.equal(out.getChannelData(0)[48000], 0.25);
  // aralik kapalı (desteksiz): doğrudan eski yol, Range hiç denenmez
  const es = sahteGetir(buf);
  await D.sesHazirla({ klipler: [kisa], url, C, g: gKisa, getir: es.getir, aralik: false, Mux: X });
  assert.deepEqual(es.log, ['tam']);
  // ağ hatası iptal değilse eski yola; iptal ise iptal
  const iptal = { aborted: true };
  await assert.rejects(D.sesHazirla({ klipler: [kisa], url, C, g: gKisa, getir: es.getir, aralik: true, Mux: X, sinyal: iptal }), (e) => e.kod === 'iptal');
});

test('H4 aralikDestek / aralikYokla: özellik denetimi (AudioDecoder + EncodedAudioChunk + fetch + AivideoMux.incele) ve AAC yoklaması', async () => {
  const f = function () {};
  const tam = { AudioDecoder: f, EncodedAudioChunk: f, fetch: f, AivideoMux: { incele: f } };
  assert.equal(D.aralikDestek(tam), true);
  for (const eksik of ['AudioDecoder', 'EncodedAudioChunk', 'fetch', 'AivideoMux']) {
    const g = Object.assign({}, tam); delete g[eksik];
    assert.equal(D.aralikDestek(g), false, eksik);
  }
  assert.equal(D.aralikDestek(null), false);
  assert.equal(await D.aralikYokla(tam), true, 'isConfigSupported yoksa iyimser');
  const AD = function () {}; AD.isConfigSupported = () => Promise.resolve({ supported: false });
  assert.equal(await D.aralikYokla(Object.assign({}, tam, { AudioDecoder: AD })), false);
  const AD2 = function () {}; AD2.isConfigSupported = () => Promise.reject(new Error('x'));
  assert.equal(await D.aralikYokla(Object.assign({}, tam, { AudioDecoder: AD2 })), false);
  const AD3 = function () {}; AD3.isConfigSupported = (c) => Promise.resolve({ supported: c.codec === 'mp4a.40.2' && c.sampleRate === 48000 });
  assert.equal(await D.aralikYokla(Object.assign({}, tam, { AudioDecoder: AD3 })), true);
  assert.equal(await D.aralikYokla({}), false);
  // aktarIc: o.aralik yoksa tarayıcı denetimi; sinirDenetle ve sesHazirla'ya aynı bayrak
  assert.ok(DISA_SRC.includes("const aralik = o.aralik != null ? !!o.aralik : aralikDestek(g);"));
  assert.ok(DISA_SRC.includes('sinirDenetle(json, C, o.kisa, { aralik })'));
});

test('E6c ?v: editor-oynat f5, editor-disa f6 (iki sayfada aynı); başlıklar eşleşir', () => {
  for (const s of [oku('editor.html'), oku('en/editor.html')]) {
    assert.ok(s.includes('/assets/editor-oynat.js?v=f5"'));
    assert.ok(s.includes('/assets/editor-disa.js?v=f10"'));
  }
  assert.ok(oku('assets/editor-oynat.js').startsWith('/* editor-oynat.js?v=f5'));
  assert.ok(DISA_SRC.startsWith('/* editor-disa.js?v=f10'));
});

test('H4 sesHazirla: geçici hata (ağ, 5xx, yarım gövde) bir kez yeniden denenir; iki kez olursa uzun kaynakta ses_aralik_yok + anlaşılır metin', async () => {
  const buf = mp4Kur(), gt = sahteGetir(buf);
  const k = parca(1, 600, 2, 3), url = new Map([[C.varlikId(k.kaynak), 'A']]);
  const yap = () => { const d = sahteDecoder(); return { d, g: { AudioDecoder: d.AD, EncodedAudioChunk: SahteChunk, AudioBuffer: function (o) { return tamponYap(o.length); } } }; };
  // 1. deneme: ilk istek ağ hatası (TypeError gibi, kod yok) → 2. deneme başarılı, sonuç tek denemeyle aynı (yerleştirme yazar)
  let ilk = true;
  const ag = (u, i) => { if (ilk) { ilk = false; return Promise.reject(new TypeError('Failed to fetch')); } return gt.getir(u, i); };
  const a = yap(), yedek = [];
  const out = await D.sesHazirla({ klipler: [k], url, C, g: a.g, getir: ag, aralik: true, Mux: X, yedek: (id) => yedek.push(id) });
  const b = yap(), ref = await D.sesHazirla({ klipler: [k], url, C, g: b.g, getir: gt.getir, aralik: true, Mux: X });
  assert.deepEqual(yedek, [], 'eski yola düşmedi');
  assert.deepEqual(Array.from(out.getChannelData(0)), Array.from(ref.getChannelData(0)));
  // 5xx hep → iki deneme, sonra ses_aralik_yok (tam dosya istenmez)
  const log = [];
  const s503 = async (u, i) => { log.push((i && i.headers && i.headers.Range) || 'tam'); return { status: 503, headers: { get: () => null }, body: { cancel: () => Promise.resolve() } }; };
  const c = yap();
  await assert.rejects(D.sesHazirla({ klipler: [k], url, C, g: c.g, getir: s503, aralik: true, Mux: X }), (e) => e.kod === 'ses_aralik_yok' && e.p.s === 600);
  assert.equal(log.length, 2, 'bir kez yeniden denendi');
  assert.ok(!log.includes('tam'));
  // yarım gövde → aralik_ag
  const yarim = async (u, i) => { const r = await gt.getir(u, i); return Object.assign({}, r, { arrayBuffer: async () => (await r.arrayBuffer()).slice(1) }); };
  await assert.rejects(D.aralikAl(yarim, 'u', 0, 99), (e) => e.kod === 'aralik_ag');
  // metin: "başlamadı" demez, yeniden dene + kısa sürüm önerir; süreler biçimlenir
  const e = Object.assign(new Error('x'), { kod: 'ses_aralik_yok', p: { n: 2, s: 600, m: 180 } });
  const tr = D.hataMetin(e, 'tr'), en = D.hataMetin(e, 'en');
  assert.ok(/yeniden dene/.test(tr) && !/başlamadı/.test(tr) && tr.includes('2.'), tr);
  assert.ok(/try again/.test(en) && !/did not start/.test(en), en);
  assert.ok(!/\{[nsm]\}/.test(tr + en), 'yer tutucu kalmadı');
});

test('H4 aralikCoz: bir Range isteği hata verince uçuştaki kardeş istekler iç AbortController ile iptal edilir; kullanıcı iptali bağlanır', async () => {
  const buf = mp4Kur(), { AD } = sahteDecoder();
  const moov = await D.moovBul(sahteGetir(buf).getir, 'u'), iz = D.sesIzi(moov, X);
  const izU = Object.assign({}, iz, { stts: [[50, 1024]], ornekSayisi: 50, kayma: 0, ofs: Array.from({ length: 50 }, (_, i) => i * 1000000), boy: Array(50).fill(6) });
  const sinyaller = [];
  let n = 0;
  const getir = (u, i) => {
    const sig = i.signal; sinyaller.push(sig); n++;
    if (n === 1) return Promise.reject(new TypeError('Failed to fetch'));
    return new Promise((ok, red) => { sig.addEventListener('abort', () => red(Object.assign(new Error('abort'), { name: 'AbortError' }))); });
  };
  await assert.rejects(D.aralikCoz({ getir, url: 'u', iz: izU, bas: 0, bit: 1, g: { AudioDecoder: AD, EncodedAudioChunk: SahteChunk } }), /Failed to fetch/);
  assert.equal(sinyaller.length, D.ARALIK.ESZAMAN);
  assert.ok(sinyaller.every(s => s && s.aborted), 'kardeş istekler iptal');
  // kullanıcı iptali (gerçek AbortSignal) iç sinyale geçer
  const ac = new AbortController(), d = sahteDecoder();
  let m = 0;
  const getir2 = (u, i) => new Promise((ok, red) => { m++; if (m === 1) setTimeout(() => ac.abort(), 5); i.signal.addEventListener('abort', () => red(Object.assign(new Error('abort'), { name: 'AbortError' }))); });
  await assert.rejects(D.aralikCoz({ getir: getir2, url: 'u', iz: izU, bas: 0, bit: 1, g: { AudioDecoder: d.AD, EncodedAudioChunk: SahteChunk }, sinyal: ac.signal }));
  assert.equal(d.durum.kapanan, 1, 'iptal yolunda close');
});
