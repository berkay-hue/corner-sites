// node --test src/aivideo-mux.test.mjs — F6 bağımlılıksız MP4 yazıcı (sites/app.socialmediacorner.co/assets/aivideo-mux.js):
// sahte H.264 (AVCC) + sahte AAC örnekleriyle ftyp/moov/mdat sırası (faststart), avc1/avcC/mp4a/esds, mvhd süresi, stss,
// stco/co64 ofsetlerinin mdat içindeki gerçek örnek baytlarına işaret etmesi, sesli/sessiz mod, büyük dosya ve incele() geri okuma.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = "../../sites/app.socialmediacorner.co/assets/aivideo-mux.js";
const X = req(YOL);

// AVCDecoderConfigurationRecord: High 4.0 (64 00 28), 4 bayt NAL uzunluğu, 1 SPS + 1 PPS
const SPS = Uint8Array.from([0x67, 0x64, 0x00, 0x28, 0xac, 0xd9, 0x40, 0x44, 0x02, 0x27, 0xe5, 0x84]);
const PPS = Uint8Array.from([0x68, 0xeb, 0xe3, 0xcb, 0x22, 0xc0]);
const AVCC = Uint8Array.from([1, 0x64, 0x00, 0x28, 0xff, 0xe1, 0, SPS.length, ...SPS, 1, 0, PPS.length, ...PPS]);

function videoOrnegi(i, anahtar, boy = 200 + (i * 37) % 300) {
  // AVCC: 4 bayt uzunluk + NAL başlığı (IDR 0x65 / P 0x41) + i'yi taşıyan yük
  const b = new Uint8Array(boy);
  const dv = new DataView(b.buffer);
  dv.setUint32(0, boy - 4);
  b[4] = anahtar ? 0x65 : 0x41;
  dv.setUint32(5, i);
  for (let k = 9; k < boy; k++) b[k] = (i * 31 + k * 7) & 0xff;
  return b;
}
function sesOrnegi(i) {
  const boy = 180 + (i * 13) % 200;
  const b = new Uint8Array(boy);
  b[0] = 0x21; b[1] = 0xaa;
  new DataView(b.buffer).setUint32(2, 0x5e500000 + i);
  for (let k = 6; k < boy; k++) b[k] = (i * 17 + k * 3) & 0xff;
  return b;
}

function film({ sn = 5, fps = 30, gop = 30, sesli = true, hz = 48000, avcSonra = false, ofset64 = false, boyFn } = {}) {
  const m = X.olustur({
    video: { codec: "avc", genislik: 1080, yukseklik: 1920, fps, avcC: avcSonra ? undefined : AVCC },
    ses: sesli ? { codec: "aac", ornekHizi: hz, kanal: 2 } : null,
  }, { ofset64 });
  const v = [], s = [];
  const nV = Math.round(sn * fps);
  const nS = Math.ceil(sn * hz / 1024);
  let iV = 0, iS = 0;
  // kodlayıcı gibi karışık sırada besle (ses ve video zaman sırasında iç içe)
  while (iV < nV || iS < nS) {
    const tV = iV < nV ? Math.round(iV * 1e6 / fps) : Infinity;
    const tS = sesli && iS < nS ? Math.round(iS * 1024 * 1e6 / hz) : Infinity;
    if (tV === Infinity && tS === Infinity) break;
    if (tV <= tS) {
      const k = iV % gop === 0;
      const veri = boyFn ? videoOrnegi(iV, k, boyFn(iV)) : videoOrnegi(iV, k);
      v.push(veri);
      m.videoEkle(veri, tV, Math.round(1e6 / fps), k, avcSonra && iV === 0 ? AVCC : undefined);
      iV++;
    } else {
      const veri = sesOrnegi(iS);
      s.push(veri);
      m.sesEkle(veri, tS, Math.round(1024 * 1e6 / hz));
      iS++;
    }
  }
  return { m, v, s, buf: m.bitir() };
}

function ornekleriDenetle(buf, iz, kaynak) {
  const b = new Uint8Array(buf);
  assert.equal(iz.ornekOfsetleri.length, kaynak.length);
  iz.ornekOfsetleri.forEach((o, i) => {
    assert.equal(iz.ornekBoyutlari[i], kaynak[i].length, `boyut #${i}`);
    assert.ok(o + kaynak[i].length <= b.length, `ofset taşması #${i}`);
    assert.deepEqual(b.subarray(o, o + kaynak[i].length), kaynak[i], `bayt #${i} @${o}`);
  });
}
function mdatAraligi(buf) {
  const dv = new DataView(buf);
  let k = 0;
  while (k < buf.byteLength) {
    let boy = dv.getUint32(k), bas = 8;
    const tip = String.fromCharCode(...new Uint8Array(buf, k + 4, 4));
    if (boy === 1) { boy = dv.getUint32(k + 8) * 2 ** 32 + dv.getUint32(k + 12); bas = 16; }
    if (tip === "mdat") return [k + bas, k + boy];
    k += boy;
  }
  return null;
}

test("aivideo-mux: sesli 5 sn — kutu sırası faststart, avc1/avcC/mp4a/esds, süre, stss", () => {
  const { buf, v, s } = film();
  const r = X.incele(buf, { ayrinti: true });
  assert.deepEqual(r.kutular, ["ftyp", "moov", "mdat"]);
  for (const y of ["moov/mvhd", "moov/trak/tkhd", "moov/trak/mdia/mdhd", "moov/trak/mdia/hdlr",
    "moov/trak/mdia/minf/vmhd", "moov/trak/mdia/minf/smhd", "moov/trak/mdia/minf/dinf/dref",
    "moov/trak/mdia/minf/stbl/stsd/avc1/avcC", "moov/trak/mdia/minf/stbl/stsd/mp4a/esds",
    "moov/trak/mdia/minf/stbl/stts", "moov/trak/mdia/minf/stbl/stss", "moov/trak/mdia/minf/stbl/stsc",
    "moov/trak/mdia/minf/stbl/stsz", "moov/trak/mdia/minf/stbl/stco"]) assert.ok(r.yollar.includes(y), y);
  assert.ok(!r.yollar.some(y => y.endsWith("/ctts") || y.endsWith("/co64")));
  assert.ok(Math.abs(r.sureSn - 5) <= 0.1, "mvhd " + r.sureSn);
  assert.equal(r.izler.length, 2);
  const [iv, is] = r.izler;
  assert.deepEqual([iv.tur, iv.codec, iv.ornekSayisi, iv.codecAdi], ["video", "avc1", 150, "avc1.640028"]);
  assert.deepEqual([is.tur, is.codec, is.ornekSayisi, is.codecAdi], ["ses", "mp4a", s.length, "mp4a.40.2"]);
  assert.deepEqual(iv.anahtarlar, [1, 31, 61, 91, 121]);
  assert.equal(is.anahtarlar, undefined, "seste stss yok");
  assert.equal(iv.olcek, 90000);
  assert.deepEqual(iv.stts, [[150, 3000]], "30 fps → tek stts girdisi");
  assert.equal(is.olcek, 48000);
  assert.deepEqual(is.stts, [[s.length, 1024]]);
  assert.ok(Math.abs(iv.sureSn - 5) < 1e-9);
  // ofsetler gerçek baytlara işaret eder ve hepsi mdat içinde
  ornekleriDenetle(buf, iv, v);
  ornekleriDenetle(buf, is, s);
  const [m0, m1] = mdatAraligi(buf);
  assert.equal(Math.min(iv.parcaOfsetleri[0], is.parcaOfsetleri[0]), m0, "ilk parça mdat verisinin başında");
  for (const o of [...iv.ornekOfsetleri, ...is.ornekOfsetleri]) assert.ok(o >= m0 && o < m1);
  // örnekler mdat'ı boşluksuz ve çakışmasız doldurur
  const araliklar = [...iv.ornekOfsetleri.map((o, i) => [o, iv.ornekBoyutlari[i]]), ...is.ornekOfsetleri.map((o, i) => [o, is.ornekBoyutlari[i]])]
    .sort((a, b) => a[0] - b[0]);
  let k = m0;
  for (const [o, n] of araliklar) { assert.equal(o, k); k += n; }
  assert.equal(k, m1);
  // serpiştirme: ~0,5 sn parçalar, iki izde de birden çok parça
  assert.ok(iv.parcaSayisi >= 10 && is.parcaSayisi >= 10);
  // avcC baytları aynen
  const b = new Uint8Array(buf);
  const ai = Buffer.from(b).indexOf(Buffer.from([0x61, 0x76, 0x63, 0x43]));
  assert.deepEqual(b.subarray(ai + 4, ai + 4 + AVCC.length), AVCC);
});

test("aivideo-mux: sessiz mod — tek video izi, mp4a yok", () => {
  const { buf, v } = film({ sesli: false });
  const r = X.incele(buf, { ayrinti: true });
  assert.deepEqual(r.kutular, ["ftyp", "moov", "mdat"]);
  assert.equal(r.izler.length, 1);
  assert.ok(!r.yollar.some(y => /mp4a|esds|smhd/.test(y)));
  assert.ok(Math.abs(r.sureSn - 5) <= 0.1);
  ornekleriDenetle(buf, r.izler[0], v);
  assert.equal(r.izler[0].ornekOfsetleri[0], mdatAraligi(buf)[0]);
});

test("aivideo-mux: ses izi tanımlı ama örneksiz → sessiz dosya", () => {
  const m = X.olustur({ video: { genislik: 64, yukseklik: 64, fps: 30, avcC: AVCC }, ses: { ornekHizi: 48000, kanal: 2 } });
  m.videoEkle(videoOrnegi(0, true), 0, 33333, true);
  const r = X.incele(m.bitir());
  assert.equal(r.izler.length, 1);
});

test("aivideo-mux: avcC ilk videoEkle'den (decoderConfig.description), 25/24/60 fps ve 44,1 kHz", () => {
  for (const [fps, hz] of [[25, 44100], [24, 48000], [60, 44100]]) {
    const { buf, v, s } = film({ fps, gop: fps, hz, avcSonra: true, sn: 2 });
    const r = X.incele(buf, { ayrinti: true });
    assert.ok(r.yollar.includes("moov/trak/mdia/minf/stbl/stsd/avc1/avcC"));
    assert.ok(Math.abs(r.sureSn - 2) <= 0.1, `${fps}/${hz}: ${r.sureSn}`);
    assert.equal(r.izler[0].stts.length, 1, `${fps} fps sabit delta`);
    assert.equal(r.izler[0].anahtarlar.length, 2);
    assert.equal(r.izler[1].olcek, hz);
    ornekleriDenetle(buf, r.izler[0], v);
    ornekleriDenetle(buf, r.izler[1], s);
  }
});

test("aivideo-mux: büyük dosya (60 sn × 60 fps, ~45 MB) ofsetler tutarlı; co64 zorlanınca aynı veri", () => {
  const boyFn = i => (i % 60 === 0 ? 60000 : 9000 + (i * 101) % 4000);
  const a = film({ sn: 60, fps: 60, gop: 60, boyFn });
  const ra = X.incele(a.buf, { ayrinti: true });
  assert.ok(a.buf.byteLength > 40e6, String(a.buf.byteLength));
  assert.ok(Math.abs(ra.sureSn - 60) <= 0.1);
  assert.equal(ra.izler[0].ornekSayisi, 3600);
  assert.equal(ra.izler[0].anahtarlar.length, 60);
  ornekleriDenetle(a.buf, ra.izler[0], a.v);
  ornekleriDenetle(a.buf, ra.izler[1], a.s);

  const b = film({ sn: 60, fps: 60, gop: 60, boyFn, ofset64: true });
  const rb = X.incele(b.buf, { ayrinti: true });
  assert.ok(rb.yollar.includes("moov/trak/mdia/minf/stbl/co64") && !rb.yollar.includes("moov/trak/mdia/minf/stbl/stco"));
  assert.ok(rb.izler.every(iz => iz.ofsetGenis));
  ornekleriDenetle(b.buf, rb.izler[0], b.v);
  ornekleriDenetle(b.buf, rb.izler[1], b.s);
  // co64 moov'u parça başına 4 bayt büyütür; tüm ofsetler aynı miktar kayar, mdat verisi bayt bayt aynı
  const kayma = (rb.izler[0].parcaSayisi + rb.izler[1].parcaSayisi) * 4;
  assert.equal(b.buf.byteLength - a.buf.byteLength, kayma);
  rb.izler[0].ornekOfsetleri.forEach((o, i) => assert.equal(o - ra.izler[0].ornekOfsetleri[i], kayma));
  const [am0, am1] = mdatAraligi(a.buf), [bm0, bm1] = mdatAraligi(b.buf);
  assert.ok(Buffer.from(a.buf, am0, am1 - am0).equals(Buffer.from(b.buf, bm0, bm1 - bm0)));
});

test("aivideo-mux: yerleşim seçimi 4 GB sınırında co64 + 64 bit mdat'a geçer", () => {
  const s1 = X._yerlesimSec(32, 1000, 1100, 100e6, false);
  assert.deepEqual([s1.genis, s1.mdat64, s1.veriBasi], [false, false, 32 + 1000 + 8]);
  const s2 = X._yerlesimSec(32, 1000, 1100, 0xffffffff - 32 - 1000 - 8, false);
  assert.deepEqual([s2.genis, s2.mdat64], [false, false], "tam sınır 32 bit");
  const s3 = X._yerlesimSec(32, 1000, 1100, 0xffffffff - 32 - 1000 - 7, false);
  assert.deepEqual([s3.genis, s3.mdat64, s3.veriBasi], [true, false, 32 + 1100 + 8]);
  const s4 = X._yerlesimSec(32, 1000, 1100, 5e9, false);
  assert.deepEqual([s4.genis, s4.mdat64, s4.mdatBas, s4.veriBasi, s4.toplam], [true, true, 16, 32 + 1100 + 16, 32 + 1100 + 16 + 5e9]);
});

test("aivideo-mux: AudioSpecificConfig üretimi ve kod adları", () => {
  assert.deepEqual([...X.ascUret(48000, 2)], [0x11, 0x90]);
  assert.deepEqual([...X.ascUret(44100, 2)], [0x12, 0x10]);
  assert.deepEqual([...X.ascUret(44100, 1)], [0x12, 0x08]);
  const acik = X.ascUret(50000, 2); // tabloda yok → indeks 15 + 24 bit
  assert.equal(acik.length, 5);
  assert.equal(acik[0] >> 3, 2);
  assert.equal(((acik[0] & 7) << 1) | (acik[1] >> 7), 15);
  assert.throws(() => X.ascUret(0, 2));
  assert.equal(X.avcCodecAdi(AVCC), "avc1.640028");
  assert.equal(X.aacCodecAdi(X.ascUret(48000, 2)), "mp4a.40.2");
  // verilen ASC aynen esds'e yazılır
  const asc = Uint8Array.from([0x11, 0x88]);
  const m = X.olustur({ video: { genislik: 64, yukseklik: 64, fps: 30, avcC: AVCC }, ses: { codec: "aac", ornekHizi: 48000, kanal: 1, asc } });
  m.videoEkle(videoOrnegi(0, true), 0, 33333, true);
  m.sesEkle(sesOrnegi(0), 0, 21333);
  const buf = new Uint8Array(m.bitir());
  const i = Buffer.from(buf).indexOf(Buffer.from([0x05, 0x02, 0x11, 0x88]));
  assert.ok(i > 0, "DecoderSpecificInfo = verilen ASC");
});

test("aivideo-mux: kodlayıcının ASC'si (decoderConfig.description) ilk sesEkle ile alınır, sonrakiler yok sayılır", () => {
  const m = X.olustur({ video: { genislik: 64, yukseklik: 64, fps: 30, avcC: AVCC }, ses: { codec: "aac", ornekHizi: 48000, kanal: 2 } });
  m.videoEkle(videoOrnegi(0, true), 0, 33333, true);
  m.sesEkle(sesOrnegi(0), 0, 21333, Uint8Array.from([0x11, 0x90, 0x56, 0xe5, 0x00]).buffer);
  m.sesEkle(sesOrnegi(1), 21333, 21333, Uint8Array.from([0x12, 0x10]));
  const buf = Buffer.from(new Uint8Array(m.bitir()));
  assert.ok(buf.indexOf(Buffer.from([0x05, 0x05, 0x11, 0x90, 0x56, 0xe5, 0x00])) > 0, "esds = kodlayıcının ASC'si");
  assert.equal(buf.indexOf(Buffer.from([0x05, 0x02, 0x12, 0x10])), -1);
  // ASC verilmezse ornekHizi/kanal'dan üretilen yazılır
  const m2 = X.olustur({ video: { genislik: 64, yukseklik: 64, fps: 30, avcC: AVCC }, ses: { codec: "aac", ornekHizi: 48000, kanal: 2 } });
  m2.videoEkle(videoOrnegi(0, true), 0, 33333, true);
  m2.sesEkle(sesOrnegi(0), 0, 21333);
  assert.ok(Buffer.from(new Uint8Array(m2.bitir())).indexOf(Buffer.from([0x05, 0x02, 0x11, 0x90])) > 0);
});

test("aivideo-mux: ilk damga 0 değilken de parçalar ~0,5 sn (iz başına ~10 parça / 5 sn)", () => {
  const t0 = 1e6, fps = 30, hz = 48000;
  const m = X.olustur({ video: { genislik: 64, yukseklik: 64, fps, avcC: AVCC }, ses: { codec: "aac", ornekHizi: hz, kanal: 2 } });
  for (let i = 0; i < 5 * fps; i++) m.videoEkle(videoOrnegi(i, i % 30 === 0), t0 + Math.round(i * 1e6 / fps), Math.round(1e6 / fps), i % 30 === 0);
  for (let i = 0; i < Math.ceil(5 * hz / 1024); i++) m.sesEkle(sesOrnegi(i), t0 + Math.round(i * 1024 * 1e6 / hz), Math.round(1024 * 1e6 / hz));
  const [iv, is] = X.incele(m.bitir()).izler;
  assert.ok(iv.parcaSayisi >= 9 && iv.parcaSayisi <= 11, "video parça " + iv.parcaSayisi);
  assert.ok(is.parcaSayisi >= 9 && is.parcaSayisi <= 11, "ses parça " + is.parcaSayisi);
  assert.ok(Math.abs(iv.sureSn - 5) < 1e-6);
});

test("aivideo-mux: hatalı kullanım reddedilir", () => {
  const yeni = (ek = {}) => X.olustur({ video: { codec: "avc", genislik: 64, yukseklik: 64, fps: 30, ...ek }, ses: null });
  assert.throws(() => X.olustur({}), /video/);
  assert.throws(() => X.olustur({ video: { codec: "vp9", genislik: 64, yukseklik: 64 } }), /avc/);
  assert.throws(() => X.olustur({ video: { genislik: 0, yukseklik: 64 } }), /boyut/);
  assert.throws(() => X.olustur({ video: { genislik: 64, yukseklik: 64 }, ses: { codec: "opus", ornekHizi: 48000 } }), /aac/);
  let m = yeni();
  assert.throws(() => m.videoEkle(videoOrnegi(0, false), 0, 1, false), /anahtar/);
  m.videoEkle(videoOrnegi(0, true), 0, 33333, true);
  assert.throws(() => m.bitir(), /avcC/, "avcC yoksa");
  m = yeni({ avcC: AVCC });
  m.videoEkle(videoOrnegi(0, true), 100000, 33333, true);
  assert.throws(() => m.videoEkle(videoOrnegi(1, false), 50000, 33333, false), /geri/);
  assert.throws(() => m.videoEkle(new Uint8Array(0), 200000, 33333, false), /boş/);
  assert.throws(() => m.videoEkle("x", 200000, 33333, false), /Uint8Array/);
  assert.throws(() => m.sesEkle(sesOrnegi(0), 0, 1), /ses izi/);
  const r = X.incele(m.bitir());
  assert.ok(Math.abs(r.sureSn - 0.033) < 0.002, "iz ilk damgadan 0'a çekilir: " + r.sureSn);
  assert.throws(() => m.videoEkle(videoOrnegi(1, false), 200000, 33333, false), /bitir/);
  assert.throws(() => m.bitir(), /bir kez/);
  assert.throws(() => yeni({ avcC: AVCC }).bitir(), /video örneği yok/);
});

test("aivideo-mux: çağıranın tamponu sonradan değişse de çıktı etkilenmez; çıktı belirlenimci", () => {
  const tampon = videoOrnegi(0, true);
  const yap = () => {
    const m = X.olustur({ video: { genislik: 64, yukseklik: 64, fps: 30, avcC: AVCC }, ses: null });
    m.videoEkle(tampon, 0, 33333, true);
    return m;
  };
  const m1 = yap();
  const kopya = tampon.slice();
  tampon.fill(0);
  const r = X.incele(m1.bitir(), { ayrinti: true });
  assert.equal(r.izler[0].ornekSayisi, 1);
  tampon.set(kopya);
  const a = Buffer.from(yap().bitir()), b = Buffer.from(yap().bitir());
  assert.ok(a.equals(b));
  assert.ok(Buffer.from(a).includes(Buffer.from(kopya)));
});

test("aivideo-mux: incele bozuk girdiyi reddeder", () => {
  const { buf } = film({ sn: 1, sesli: false });
  assert.throws(() => X.incele(buf.slice(0, buf.byteLength - 10)), /bozuk|artık|kesik/);
  const b = new Uint8Array(buf.slice(0));
  new DataView(b.buffer).setUint32(0, 3); // ftyp boyutu < 8
  assert.throws(() => X.incele(b), /bozuk/);
});

test("aivideo-mux: CSP/güvenlik kalıbı — Worker, blob URL, eval, ağ, DOM yok", () => {
  const kod = readFileSync(new URL(YOL, import.meta.url), "utf8");
  for (const yasak of [/new\s+Worker/, /createObjectURL/, /\beval\s*\(/, /new\s+Function/, /WebAssembly/, /\bfetch\s*\(/,
    /XMLHttpRequest/, /innerHTML|outerHTML|insertAdjacentHTML/, /\bdocument\./, /\brequire\s*\(/, /\bimport\s*\(/])
    assert.ok(!yasak.test(kod), String(yasak));
  assert.match(kod, /kok\.AivideoMux = api/);
});

// ---------- F6 #5: AAC ön dolgusu (priming) için ses izinde edts/elst ----------
function oncuFilm(oncu, hz = 48000, sn = 3) {
  const m = X.olustur({
    video: { codec: "avc", genislik: 720, yukseklik: 1280, fps: 30, avcC: AVCC },
    ses: { codec: "aac", ornekHizi: hz, kanal: 2, oncu },
  });
  const nV = sn * 30, nS = Math.ceil(sn * hz / 1024);
  let iV = 0, iS = 0;
  while (iV < nV || iS < nS) {
    const tV = iV < nV ? Math.round(iV * 1e6 / 30) : Infinity;
    const tS = iS < nS ? Math.round(iS * 1024 * 1e6 / hz) : Infinity;
    if (tV <= tS) { m.videoEkle(videoOrnegi(iV, iV % 30 === 0), tV, Math.round(1e6 / 30), iV % 30 === 0); iV++; }
    else { m.sesEkle(sesOrnegi(iS), tS, Math.round(1024 * 1e6 / hz)); iS++; }
  }
  return { buf: m.bitir(), nS };
}

test("aivideo-mux: ses oncu=1024 → ses izinde edts/elst (media_time 1024, süre = medya − ön dolgu), videoda elst yok", () => {
  for (const hz of [48000, 44100]) {
    const { buf, nS } = oncuFilm(1024, hz);
    const r = X.incele(buf, { ayrinti: true });
    assert.ok(r.yollar.includes("moov/trak/edts/elst"), "elst yolu");
    const [iv, is] = r.izler;
    assert.equal(iv.elst, undefined, "video izinde elst yok");
    assert.equal(is.elst.length, 1);
    const e = is.elst[0];
    assert.equal(e.medyaZaman, 1024);
    assert.equal(e.hiz, 1);
    assert.equal(is.olcek, hz);
    const medya = nS * 1024;
    assert.equal(e.sure, Math.round((medya - 1024) * 1000 / hz), "film ölçeğinde (1000) segment süresi");
    // mvhd süresi en uzun sunum süresi: ses kısalınca film süresi videoyu geçmez
    assert.ok(r.sureSn <= Math.max(iv.sureSn, (medya - 1024) / hz) + 0.002, "mvhd " + r.sureSn);
    // ön dolgu örnekleri yine mdat'ta (kayıpsız), örnek sayısı değişmez
    assert.equal(is.ornekSayisi, nS);
    // edts trak içinde tkhd'den sonra, mdia'dan önce
    const b = Buffer.from(new Uint8Array(buf));
    const sesTrak = b.lastIndexOf(Buffer.from("trak"));
    const tk = b.indexOf(Buffer.from("tkhd"), sesTrak), ed = b.indexOf(Buffer.from("edts"), sesTrak), md = b.indexOf(Buffer.from("mdia"), sesTrak);
    assert.ok(tk < ed && ed < md, "tkhd < edts < mdia");
  }
});

test("aivideo-mux: oncu verilmezse ya da 0 ise çıktı eskisiyle bayt bayt aynı (elst yok)", () => {
  const a = oncuFilm(undefined).buf, b = oncuFilm(0).buf;
  assert.deepEqual(new Uint8Array(a), new Uint8Array(b));
  const r = X.incele(a, { ayrinti: true });
  assert.ok(!r.yollar.some(y => y.endsWith("/elst")));
  assert.ok(r.izler.every(iz => iz.elst === undefined));
});

test("aivideo-mux: geçersiz oncu RangeError", () => {
  for (const oncu of [-1, 48001, "abc".length - 10]) {
    assert.throws(() => X.olustur({ video: { codec: "avc", genislik: 720, yukseklik: 1280, fps: 30, avcC: AVCC }, ses: { codec: "aac", ornekHizi: 48000, kanal: 2, oncu } }),
      e => e instanceof RangeError && /oncu/.test(e.message));
  }
});
