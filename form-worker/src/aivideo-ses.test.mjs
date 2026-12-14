// aivideo-ses.js (SmcAvSes) — ses düzeyi ölçümü, normalize + sınırlayıcı, kırpma/döngü, magic bayt denetimi,
// bpm kilidi, belirlenimlilik. Saf fonksiyonlar Node'da; OfflineAudioContext gerektirenler taklitle sınanır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const Sema = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-ses.js");

globalThis.fetch = () => { throw new Error("ağ isteği yasak"); };

const SR = 48000;
const film = (tarz = "kinetik", bpm = 120, sablon = "duyuru", sure = 30, dil = "tr") => {
  const r = Sema.sablonUret(sablon, {}, { dil, sure, tarz });
  assert.ok(r.ok, sablon);
  return { ...r.film, bpm };
};
const sinus = (sn, f, genlik, sr = SR) => {
  const n = Math.round(sn * sr), k = new Float32Array(n);
  for (let i = 0; i < n; i++) k[i] = genlik * Math.sin(2 * Math.PI * f * i / sr);
  return k;
};
const gurultu = (sn, genlik, tohum = 7, sr = SR) => {
  const r = S.mulberry32(tohum), n = Math.round(sn * sr), k = new Float32Array(n);
  for (let i = 0; i < n; i++) k[i] = genlik * (r() * 2 - 1);
  return k;
};
const tepeLin = K => { let m = 0; for (const k of K) for (let i = 0; i < k.length; i++) m = Math.max(m, Math.abs(k[i])); return m; };
const bayt = (...dizi) => { const b = new Uint8Array(16); dizi.forEach((v, i) => { b[i] = typeof v === "string" ? v.charCodeAt(0) : v; }); return b; };
const ascii = (s, o = 0, b = new Uint8Array(16)) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); return b; };

test("olcum: sinüs RMS = tepe − 3,01 dB; sessizlik -Infinity", () => {
  const m = S.olcum(sinus(1, 1000, 0.5));
  assert.ok(Math.abs(m.tepeDb - 20 * Math.log10(0.5)) < 0.01);
  assert.ok(Math.abs(m.rmsDb - (20 * Math.log10(0.5) - 3.0103)) < 0.01);
  const s = S.olcum([new Float32Array(100), new Float32Array(100)]);
  assert.equal(s.rmsDb, -Infinity);
  assert.equal(s.tepeDb, -Infinity);
});

test("normalizeEt: farklı sinyallerde RMS −18 ±1 dB, tepe ≤ −1 dBFS", () => {
  const sinyaller = {
    sessizSinus: [sinus(2, 440, 0.01)],
    yuksekSinus: [sinus(2, 220, 0.99), sinus(2, 330, 0.99)],
    gurultu: [gurultu(2, 0.05), gurultu(2, 0.05, 9)],
    darbeli: [(() => { const k = sinus(2, 110, 0.05); for (let i = 0; i < k.length; i += 12000) k[i] = 0.95; return k; })()],
  };
  for (const [ad, K] of Object.entries(sinyaller)) {
    const once = S.olcum(K);
    const Y = S.normalizeEt(K, { ornekHizi: SR });
    const m = S.olcum(Y);
    assert.ok(Math.abs(m.rmsDb - S.HEDEF_RMS_DB) <= 1, `${ad} rms ${m.rmsDb}`);
    assert.ok(m.tepeDb <= S.TEPE_DB + 1e-6, `${ad} tepe ${m.tepeDb}`);
    assert.deepEqual(S.olcum(K), once, `${ad} girdi değişmemeli`);
  }
});

test("normalizeEt: tek Float32Array → Float32Array; sessiz giriş değişmez; AudioBuffer benzeri yerinde", () => {
  const k = sinus(1, 440, 0.1);
  const y = S.normalizeEt(k);
  assert.ok(y instanceof Float32Array && y !== k);
  const sifir = [new Float32Array(480)];
  assert.equal(S.olcum(S.normalizeEt(sifir)).rmsDb, -Infinity);
  const kanal = [sinus(1, 440, 0.02), sinus(1, 660, 0.02)];
  const buf = { sampleRate: SR, numberOfChannels: 2, length: SR, getChannelData: c => kanal[c] };
  assert.equal(S.normalizeEt(buf), buf);
  assert.ok(Math.abs(S.olcum(buf).rmsDb + 18) <= 1);
});

test("limitle: tepe tavanın altında, kazanç sürekli (kırpma/düz tepe yok)", () => {
  const k = sinus(1, 100, 0.3);
  for (let i = 20000; i < 20480; i++) k[i] = 1.8 * Math.sin(2 * Math.PI * 100 * i / SR); // ani aşırı yüksek parça
  const K = [k];
  const ham = Float32Array.from(k);
  const tavan = Math.pow(10, -1 / 20);
  const g = S.limitle(K, SR, tavan);
  assert.ok(tepeLin(K) <= tavan, `tepe ${tepeLin(K)}`);
  for (let i = 1; i < g.length; i++) {
    assert.ok(g[i] > 0 && g[i] <= 1);
    assert.ok(Math.abs(g[i] - g[i - 1]) < 0.01, `kazanç sıçraması ${i}`);
  }
  // sert kırpma ardışık örnekleri aynı değerde (düz tepe) bırakırdı
  let duz = 0;
  for (let i = 1; i < k.length; i++) if (Math.abs(k[i]) > tavan * 0.5 && Math.abs(k[i]) === Math.abs(k[i - 1])) duz++;
  assert.equal(duz, 0, `düz tepe ${duz}`);
  // sınır gerekmeyen bölge dokunulmaz
  assert.equal(k[1000], ham[1000]);
  const sessiz = [sinus(0.1, 440, 0.2)];
  assert.ok(S.limitle(sessiz, SR, tavan).every(v => v === 1));
});

test("uyarla: kırpma ve döngü uzunluğu film süresine eşit; döngü dikişi sabit genlikli", () => {
  const f = film("kinetik", 120);
  const sure = Sema.filmSuresi(f);
  const N = Math.round(sure * SR);
  const uzun = S.uyarla([sinus(sure + 7, 440, 0.5)], N, { ornekHizi: SR });
  assert.equal(uzun.kanallar.length, 2);
  for (const k of uzun.kanallar) assert.equal(k.length, N);
  assert.ok(uzun.kirpildi && !uzun.donguldu);
  const kisa = S.uyarla([sinus(3, 440, 0.5), sinus(3, 440, 0.5)], N, { ornekHizi: SR });
  for (const k of kisa.kanallar) assert.equal(k.length, N);
  assert.ok(kisa.donguldu && !kisa.kirpildi);
  // sabit (DC) sinyalde çapraz geçiş toplamı 1 kalmalı: açılış/söndürme dışında genlik 0,5
  const dc = new Float32Array(SR * 2).fill(0.5);
  const d = S.uyarla([dc], SR * 9, { ornekHizi: SR, kanal: 1, girisSn: 0, cikisSn: 0 });
  assert.equal(d.kanallar.length, 1);
  for (let i = 0; i < SR * 9; i += 97) assert.ok(Math.abs(d.kanallar[0][i] - 0.5) < 1e-5, `dikiş ${i}`);
  // dongu=false → sessizlikle doldurur
  const sd = S.uyarla([dc], SR * 3, { ornekHizi: SR, kanal: 1, dongu: false, girisSn: 0, cikisSn: 0 });
  assert.ok(sd.kanallar[0][SR * 2 + 10] === 0);
  // söndürme: son örnek 0
  assert.ok(kisa.kanallar[0][N - 1] === 0);
});

test("sihir: MP3/AAC/WAV/M4A/OGG imzası kabul, sahteler ret", () => {
  assert.equal(S.sihir(ascii("ID3\x04")), "mp3");
  assert.equal(S.sihir(bayt(0xff, 0xfb, 0x90, 0x64)), "mp3");
  assert.equal(S.sihir(bayt(0xff, 0xf3, 0x90, 0x64)), "mp3");
  assert.equal(S.sihir(bayt(0xff, 0xf1, 0x50, 0x80)), "aac");
  assert.equal(S.sihir(bayt(0xff, 0xf9, 0x50, 0x80)), "aac");
  const wav = ascii("RIFF"); ascii("WAVE", 8, wav);
  assert.equal(S.sihir(wav), "wav");
  const avi = ascii("RIFF"); ascii("AVI ", 8, avi);
  assert.equal(S.sihir(avi), null);
  const m4a = ascii("ftypM4A ", 4); m4a[3] = 0x20;
  assert.equal(S.sihir(m4a), "m4a");
  assert.equal(S.sihir(ascii("OggS")), "ogg");
  assert.equal(S.sihir(bayt(0x89, "P", "N", "G")), null);
  assert.equal(S.sihir(ascii("<html>")), null);
  assert.equal(S.sihir(bayt(0xff, 0xd8, 0xff, 0xe0)), null); // JPEG
  assert.equal(S.sihir(bayt(0xff, 0xe9, 0, 0)), null); // ayrılmış MPEG sürümü
  assert.equal(S.sihir(new Uint8Array(2)), null);
});

test("dosyaDenetle: 15 MB sınırı, boş dosya, MIME ↔ imza uyumu", () => {
  const mp3 = ascii("ID3\x03");
  assert.deepEqual(S.dosyaDenetle({ size: S.AZAMI_BAYT, type: "audio/mpeg" }, mp3), { ok: true, tur: "mp3" });
  assert.deepEqual(S.dosyaDenetle({ size: S.AZAMI_BAYT + 1, type: "audio/mpeg" }, mp3), { ok: false, kod: "boyut" });
  assert.deepEqual(S.dosyaDenetle({ size: 0, type: "audio/mpeg" }, mp3), { ok: false, kod: "bos" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "video/mp4" }, mp3), { ok: false, kod: "tur" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "image/png" }), { ok: false, kod: "tur" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "audio/mpeg" }), { ok: true });
  // MIME mp3 ama içerik WAV → ret; boş MIME → imzaya güvenilir
  const wav = ascii("RIFF"); ascii("WAVE", 8, wav);
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "audio/mpeg" }, wav), { ok: false, kod: "tur" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "" }, wav), { ok: true, tur: "wav" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "audio/x-m4a" }, ascii("ftypM4A ", 4)), { ok: true, tur: "m4a" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "audio/mp4; codecs=mp4a.40.2" }, ascii("ftypM4A ", 4)), { ok: true, tur: "m4a" });
  assert.deepEqual(S.dosyaDenetle({ size: 10, type: "audio/mpeg" }, ascii("<html>")), { ok: false, kod: "tur" });
});

test("kullaniciSes: büyük/sahte dosya okunmadan ya da çözülmeden reddedilir; destek yoksa 'destek'", async () => {
  const kod = async (p, beklenen) => { await assert.rejects(p, h => h.kod === beklenen); };
  const buyuk = { size: S.AZAMI_BAYT + 1, type: "audio/mpeg", slice() { throw new Error("okunmamalı"); }, arrayBuffer() { throw new Error("okunmamalı"); } };
  await kod(S.kullaniciSes(buyuk, { sure: 10 }), "boyut");
  await kod(S.kullaniciSes(new File([ascii("<html><body>")], "a.mp3", { type: "audio/mpeg" }), { sure: 10 }), "tur");
  await kod(S.kullaniciSes(new File([], "a.mp3", { type: "audio/mpeg" }), { sure: 10 }), "bos");
  await kod(S.kullaniciSes(new File([ascii("ID3\x03")], "a.mp3", { type: "audio/mpeg" }), { sure: 10 }), "destek");
});

test("kullaniciSes: taklit OfflineAudioContext ile çözer, film süresine döngüler, normalize eder", async () => {
  const eski = globalThis.OfflineAudioContext;
  let cozuldu = 0;
  class Taklit {
    constructor(kanal, n, sr) { this.sampleRate = sr; }
    createBuffer(kanal, n, sr) { const K = Array.from({ length: kanal }, () => new Float32Array(n)); return { sampleRate: sr, length: n, numberOfChannels: kanal, duration: n / sr, getChannelData: c => K[c], copyToChannel: (d, c) => K[c].set(d) }; }
    decodeAudioData(ab) { cozuldu++; assert.ok(ab.byteLength > 0); return Promise.resolve(Object.assign(this.createBuffer(1, SR * 2, SR), {})).then(b => { b.getChannelData(0).set(sinus(2, 440, 0.05)); return b; }); }
  }
  globalThis.OfflineAudioContext = Taklit;
  try {
    const f = film("veri", 110);
    const dosya = new File([ascii("ID3\x03"), new Uint8Array(500)], "parca.mp3", { type: "audio/mpeg" });
    const r = await S.kullaniciSes(dosya, { film: f });
    assert.equal(cozuldu, 1);
    assert.equal(r.tur, "mp3");
    assert.ok(r.donguldu && !r.kirpildi);
    assert.equal(r.buffer.length, Math.round(Sema.filmSuresi(f) * SR));
    assert.equal(r.buffer.numberOfChannels, 2);
    const m = S.olcum(r.buffer);
    assert.ok(Math.abs(m.rmsDb + 18) <= 1 && m.tepeDb <= -1 + 1e-6);
    // çözülemeyen dosya
    Taklit.prototype.decodeAudioData = () => Promise.reject(new Error("x"));
    await assert.rejects(S.kullaniciSes(dosya, { sure: 5 }), h => h.kod === "cozulemedi");
    // hazirla: 'dosya' kaynağı + efektler, 'yok' → null
    const h = await S.hazirla(f, { kaynak: "dosya", dosya: r, efektDuzeyi: 0.8 });
    assert.equal(h.length, r.buffer.length);
    assert.equal(await S.hazirla(f, { kaynak: "yok" }), null);
  } finally {
    if (eski === undefined) delete globalThis.OfflineAudioContext; else globalThis.OfflineAudioContext = eski;
  }
});

test("olayPlani: tüm olaylar bpm ızgarasına kilitli (3 tarz × 4 bpm)", () => {
  for (const tarz of S.TARZLAR) {
    for (const bpm of [88, 100, 120, 140]) {
      const f = film(tarz, bpm);
      const p = S.olayPlani(f);
      const vs = 60 / bpm;
      assert.equal(p.vurusSn, vs);
      assert.ok(Math.abs(p.sure - Sema.filmSuresi(f)) < 1e-9);
      assert.ok(p.olaylar.length > 20, `${tarz}/${bpm}`);
      const sahneBas = []; let c = 0;
      for (const s of f.sahneler) { sahneBas.push(c); c += s.vurus; }
      for (const o of p.olaylar) {
        assert.ok(Number.isInteger(o.vurus * 4), `${tarz}/${bpm} ${o.tur} ${o.vurus}`);
        if (o.tur === "whoosh") {
          assert.ok(Math.abs(o.tepe - o.vurus * vs) < 1e-9);
          assert.ok(sahneBas.includes(o.vurus) && o.vurus > 0);
          assert.ok(o.t >= 0 && o.t < o.tepe);
        } else {
          assert.ok(Math.abs(o.t - o.vurus * vs) < 1e-9);
        }
        if (o.tur === "hit") assert.ok(sahneBas.includes(o.vurus));
        if (o.tur === "kick") assert.ok(Number.isInteger(o.vurus * 2), "kick yarım vuruşta");
        assert.ok(o.t < p.sure);
      }
    }
  }
});

test("olayPlani: geçişte whoosh, vurgu efektinde hit, duruşta davul susar", () => {
  const f = film("kinetik", 120);
  f.sahneler = [
    { ...f.sahneler[0], bolum: "hook", vurus: 4, gecis: "cut", efekt: "yok" },
    { ...f.sahneler[0], bolum: "build", vurus: 8, gecis: "whip", efekt: "spot" },
    { ...f.sahneler[0], bolum: "stop", vurus: 4, gecis: "cut", efekt: "yok" },
    { ...f.sahneler[0], bolum: "peak", vurus: 8, gecis: "push", efekt: "yok" },
    { ...f.sahneler[0], bolum: "resolve", vurus: 4, gecis: "flash", efekt: "kapanis_hapi" },
  ];
  const p = S.olayPlani(f);
  const tur = t => p.olaylar.filter(o => o.tur === t);
  assert.deepEqual(tur("whoosh").map(o => o.vurus), [4, 16, 24]);
  assert.deepEqual(tur("hit").map(o => o.vurus), [4, 16, 24]);
  assert.deepEqual(tur("crash").map(o => o.vurus), [16]);
  assert.ok(tur("kabar").some(o => o.vurus === 15));
  const davul = p.olaylar.filter(o => ["kick", "snare", "hat"].includes(o.tur) && o.vurus >= 12 && o.vurus < 16);
  assert.equal(davul.length, 0);
  assert.equal(tur("whoosh")[1].perde, S.WHOOSH.push.perde);
});

test("sentezHam: belirlenimli, tarzlar farklı, film süresinde, müzik −20 dBFS, efekt tepesi −6 dBFS", () => {
  const f = film("veri", 120, "duyuru", 15);
  const a = S.sentezHam(f, { ornekHizi: 24000 });
  const b = S.sentezHam(f, { ornekHizi: 24000 });
  assert.equal(a.n, Math.round(Sema.filmSuresi(f) * 24000));
  assert.deepEqual(a.muzik[0], b.muzik[0]);
  assert.deepEqual(a.efekt[1], b.efekt[1]);
  assert.ok(Math.abs(S.olcum(a.muzik).rmsDb + 20) < 0.01);
  assert.ok(Math.abs(S.olcum(a.efekt).tepeDb + 6) < 0.01);
  const k = S.sentezHam({ ...f, tarz: "kinetik" }, { ornekHizi: 24000 });
  assert.notDeepEqual(k.muzik[0].subarray(0, 24000), a.muzik[0].subarray(0, 24000));
  const mono = S.sentezHam(f, { ornekHizi: 24000, kanal: 1 });
  assert.equal(mono.muzik.length, 1);
});

test("sentezKanallar: 3 tarzda RMS −18 ±1 dB, tepe ≤ −1 dBFS, sonda söndürme", () => {
  for (const tarz of S.TARZLAR) {
    const f = film(tarz, 128, "duyuru", 15);
    const K = S.sentezKanallar(f, { ornekHizi: 24000 });
    const m = S.olcum(K);
    assert.ok(Math.abs(m.rmsDb + 18) <= 1, `${tarz} ${m.rmsDb}`);
    assert.ok(m.tepeDb <= -1 + 1e-6, `${tarz} ${m.tepeDb}`);
    const n = K[0].length;
    assert.ok(K[0][n - 1] === 0);
    assert.ok(S.olcum([K[0].subarray(n - 240)]).tepeDb < -30);
  }
});

test("karistir: düzeyler doğrusal, mono yayılır, en uzun uzunluk; girdi değişmez", () => {
  const m = [new Float32Array([1, 1, 1, 1]), new Float32Array([1, 1, 1, 1])];
  const e = [new Float32Array([1, 1])];
  const K = S.karistir(m, e, { muzikDuzeyi: 0.5, efektDuzeyi: 0.25 });
  assert.equal(K.length, 2);
  assert.deepEqual([...K[0]], [0.75, 0.75, 0.5, 0.5]);
  assert.deepEqual([...K[1]], [0.75, 0.75, 0.5, 0.5]);
  assert.deepEqual([...m[0]], [1, 1, 1, 1]);
  assert.deepEqual([...S.karistir(m, null, { muzikDuzeyi: 0 })[0]], [0, 0, 0, 0]);
  assert.deepEqual(S.karistir(null, null), []);
});

test("sentezle: OfflineAudioContext.createBuffer ile AudioBuffer döner; yoksa 'destek' ile reddeder", async () => {
  const eski = globalThis.OfflineAudioContext;
  try {
    delete globalThis.OfflineAudioContext;
    await assert.rejects(S.sentezle(film(), { ornekHizi: 8000 }), h => h.kod === "destek");
    const yaratilan = [];
    globalThis.OfflineAudioContext = class {
      constructor(kanal, n, sr) { yaratilan.push([kanal, n, sr]); }
      createBuffer(kanal, n, sr) { const K = Array.from({ length: kanal }, () => new Float32Array(n)); return { sampleRate: sr, length: n, numberOfChannels: kanal, getChannelData: c => K[c], copyToChannel: (d, c) => K[c].set(d) }; }
    };
    const f = film("kurumsal", 100, "duyuru", 15);
    const buf = await S.sentezle(f, { ornekHizi: 16000, kanal: 2 });
    assert.equal(buf.numberOfChannels, 2);
    assert.equal(buf.length, Math.round(Sema.filmSuresi(f) * 16000));
    assert.deepEqual(yaratilan[0], [2, buf.length, 16000]);
    assert.ok(Math.abs(S.olcum(buf).rmsDb + 18) <= 1);
  } finally {
    if (eski === undefined) delete globalThis.OfflineAudioContext; else globalThis.OfflineAudioContext = eski;
  }
});

test("METIN: TR/EN anahtarları eş, telif uyarısı ve tüm hata kodları var; ses yok seçeneği", () => {
  const anahtar = o => Object.keys(o).sort((a, b) => a.localeCompare(b, "en"));
  assert.deepEqual(anahtar(S.METIN.tr), anahtar(S.METIN.en));
  for (const dil of ["tr", "en"]) {
    for (const k of ["bos", "boyut", "tur", "okunamadi", "cozulemedi", "destek"]) assert.ok(S.METIN[dil].hata[k], `${dil}.${k}`);
    for (const k of S.KAYNAK) assert.ok(S.METIN[dil].kaynak[k]);
    assert.ok(S.METIN[dil].telif.length > 60);
  }
  assert.match(S.METIN.tr.telif, /sunucuya gönderilmez/);
  assert.match(S.METIN.en.telif, /never sent/);
  assert.equal(S.METIN.tr.kaynak.yok, "Ses yok");
  assert.ok(S.KABUL.includes(".mp3") && S.KABUL.includes(".m4a") && S.KABUL.includes(".wav"));
});

test("baglam/oynat: AudioContext yoksa null; varsa tek bağlam yeniden kullanılır ve askıdaysa sürdürülür", () => {
  const eski = globalThis.AudioContext;
  try {
    delete globalThis.AudioContext;
    assert.equal(S.baglam(), null);
    let yeni = 0, surdur = 0;
    globalThis.AudioContext = class {
      constructor() { yeni++; this.state = "suspended"; this.currentTime = 0; this.destination = {}; }
      resume() { surdur++; this.state = "running"; return Promise.resolve(); }
      createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop() {} }; }
    };
    const a = S.baglam(), b = S.baglam();
    assert.equal(a, b);
    assert.equal(yeni, 1);
    assert.equal(surdur, 1);
    const o = S.oynat({ length: 1 });
    assert.equal(typeof o.durdur, "function");
    o.durdur();
  } finally {
    if (eski === undefined) delete globalThis.AudioContext; else globalThis.AudioContext = eski;
  }
});

// ---------- F7 (E1.5): düşük bellekte çözümden hemen sonra kırp, kaynağı bırak ----------
test("tutulacakOrnek: düşük bellekte hedefe kırpar, aksi halde tamamını tutar", () => {
  assert.equal(S.tutulacakOrnek(1000, 500, true), 500);
  assert.equal(S.tutulacakOrnek(1000, 500, false), 1000);
  assert.equal(S.tutulacakOrnek(100, 500, true), 100, "kısa kaynak döngü için tamamen kalır");
  assert.equal(S.tutulacakOrnek(0, 500, true), 0);
});

test("kullaniciSes {dusuk:true}: uzun kaynak çözülünce film süresine kırpılır, kirpildi ve kaynakSure doğru", async () => {
  const eski = globalThis.OfflineAudioContext;
  class Taklit {
    constructor(kanal, n, sr) { this.sampleRate = sr; }
    createBuffer(kanal, n, sr) { const K = Array.from({ length: kanal }, () => new Float32Array(n)); return { sampleRate: sr, length: n, numberOfChannels: kanal, duration: n / sr, getChannelData: c => K[c], copyToChannel: (d, c) => K[c].set(d) }; }
    decodeAudioData() { const b = this.createBuffer(2, SR * 20, SR); b.getChannelData(0).set(sinus(20, 440, 0.05)); b.getChannelData(1).set(sinus(20, 220, 0.05)); return Promise.resolve(b); }
  }
  globalThis.OfflineAudioContext = Taklit;
  try {
    const dosya = new File([ascii("ID3\x03"), new Uint8Array(500)], "parca.mp3", { type: "audio/mpeg" });
    const r = await S.kullaniciSes(dosya, { sure: 5, dusuk: true });
    assert.equal(r.buffer.length, SR * 5);
    assert.ok(r.kirpildi && !r.donguldu);
    assert.ok(Math.abs(r.kaynakSure - 20) < 1e-9, "kaynak süresi bırakmadan önce okunur");
    const n = await S.kullaniciSes(dosya, { sure: 5 });
    assert.equal(n.buffer.length, SR * 5);
    assert.ok(n.kirpildi);
  } finally {
    if (eski === undefined) delete globalThis.OfflineAudioContext; else globalThis.OfflineAudioContext = eski;
  }
});

// ---------- F8: müzik kitaplığı + seslendirme yardımcıları ----------
test("F8 PARCALAR: 8 benzersiz parça; parcaGecerli yalnız kitaplık kimliklerini kabul eder", () => {
  assert.equal(S.PARCALAR.length, 8);
  const ids = S.PARCALAR.map(p => p.id);
  assert.equal(new Set(ids).size, 8);
  for (const id of ids) assert.ok(S.parcaGecerli(id));
  for (const x of ["oto", "", null, undefined, "toString", "__proto__", 3]) assert.equal(S.parcaGecerli(x), false);
});

test("F8 parçalar: belirlenimli, birbirinden farklı, kırpılmasız; parca 'oto'/yok = eski çıktı", () => {
  const f = film("kurumsal", 112, "duyuru", 15), sr = 8000;
  const eski = S.sentezKanallar(f, { ornekHizi: sr });
  assert.deepEqual(S.sentezKanallar(f, { ornekHizi: sr, parca: "oto" })[0], eski[0]);
  assert.deepEqual(S.sentezKanallar(f, { ornekHizi: sr, parca: null })[0], eski[0]);
  const imza = new Set();
  for (const p of S.PARCALAR) {
    const a = S.sentezKanallar(f, { ornekHizi: sr, parca: p.id });
    const b = S.sentezKanallar(f, { ornekHizi: sr, parca: p.id });
    assert.deepEqual(a[0], b[0], p.id);
    const m = S.olcum(a);
    assert.ok(m.tepeDb <= -1 + 1e-6, `${p.id} tepe ${m.tepeDb}`);
    assert.ok(m.rmsDb > -40, `${p.id} sessiz`);
    imza.add(Array.from(a[0].subarray(sr, sr + 64), v => v.toFixed(4)).join(","));
  }
  assert.equal(imza.size, 8);
});

test("F8 ornek: ~9 sn, önbellekli (aynı nesne), parça ve oto farklı", () => {
  const a = S.ornek("lofi", { ornekHizi: 8000 });
  assert.equal(S.ornek("lofi", { ornekHizi: 8000 }), a);
  assert.ok(Math.abs(a[0].length / 8000 - 9) < 1.5);
  const o = S.ornek("oto", { ornekHizi: 8000, tarz: "kurumsal" });
  assert.notEqual(o, a);
  assert.ok(S.olcum(a).tepeDb <= 0);
});

test("F8 sikistir/hizUyar: WSOLA uzunluğu ≈ L/oran, oran ≤ 1 aynen döner; hız en çok 1,15", () => {
  const sr = 8000, L = sr * 2, x = new Float32Array(L);
  for (let i = 0; i < L; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * 220 * i / sr);
  assert.equal(S.sikistir(x, sr, 1), x);
  assert.equal(S.sikistir(x, sr, 0.8), x);
  const y = S.sikistir(x, sr, 1.15);
  assert.equal(y.length, Math.floor(L / 1.15));
  assert.ok(Math.abs(S.olcum([y]).rmsDb - S.olcum([x]).rmsDb) < 1.5);
  assert.equal(S.hizUyar(3, 5), 1);
  assert.equal(S.hizUyar(10, 2), 1.15);
  const r = S.hizUyar(4.3, 4.2);
  assert.ok(r > 1 && r <= 1.15);
});

test("F8 alcaltmaZarfi: konuşmada ≈ −10 dB, önden iner, sonra 1'e döner", () => {
  const sr = 8000, m = new Uint8Array(sr * 4);
  m.fill(1, sr, sr * 2);
  const z = S.alcaltmaZarfi(m, sr, -10);
  assert.ok(Math.abs(20 * Math.log10(z[Math.round(sr * 1.5)]) + 10) < 0.2);
  assert.ok(z[Math.round(sr * 0.98)] < 0.9, "önden inmeli");
  assert.ok(z[0] > 0.999);
  assert.ok(z[sr * 4 - 1] > 0.99);
});

test("F8 seslendirmeYerlestir: film sonunda kesilen son klip söner (tık yok); sığan klip kendi sonunda kalır", () => {
  const sr = 8000, n = sr * 3, k = new Float32Array(sr * 2).fill(0.3);
  const r = S.seslendirmeYerlestir([{ bas: 2, K: [k] }], { ornekHizi: sr, kanal: 1, n });
  assert.ok(Math.abs(r.ses[0][n - 1]) < 0.01, "son örnek ~0 olmalı: " + r.ses[0][n - 1]);
  assert.ok(Math.abs(r.ses[0][n - Math.round(sr * 0.02)]) < Math.abs(r.ses[0][sr * 2 + 10]), "son 40 ms rampa");
  assert.ok(Math.abs(r.ses[0][sr * 2 + 10]) > 0);
  const k2 = new Float32Array(sr / 2).fill(0.3);
  const r2 = S.seslendirmeYerlestir([{ bas: 0.5, K: [k2] }], { ornekHizi: sr, kanal: 1, n });
  assert.ok(Math.abs(r2.ses[0][sr - 1]) > 0.1, "sığan klibin sonu kısılmaz");
});

test("F8 parça cızırtısı 4 sn'lik dilimler (dilimli sentez bütçesi); toplam süre filmi kaplar", () => {
  const f = film("kinetik", 80, "duyuru", 30);
  const p = S.parcaPlani(f, "lofi", {});
  const cz = p.olaylar.filter(o => o.tur === "p_cizirti");
  assert.ok(cz.length >= 2);
  assert.ok(cz.every(o => o.sn <= 4 && o.sn > 0));
  assert.ok(Math.abs(cz.reduce((t, o) => t + o.sn, 0) - p.sure) < 1e-6);
});

test("F8 seslendirmeYerlestir: klip sahne başına, zarf alçalır, sığmayan hızlanır; hazirla 'yok' → null", async () => {
  const sr = 8000, n = sr * 6, k = new Float32Array(sr * 2);
  for (let i = 0; i < k.length; i++) k[i] = 0.3 * Math.sin(2 * Math.PI * 300 * i / sr);
  const r = S.seslendirmeYerlestir([{ bas: 1, K: [k] }, { bas: 3.5, bit: 5.2, K: [k] }], { ornekHizi: sr, kanal: 2, n });
  assert.equal(r.ses.length, 2);
  assert.equal(r.ses[0][Math.round(sr * 0.9)], 0);
  assert.ok(Math.abs(r.ses[0][sr + 100]) > 0);
  assert.ok(r.zarf[Math.round(sr * 1.5)] < 0.4);
  assert.equal(r.sure.length, 2);
  assert.equal(r.sure[0].oran, 1);
  assert.equal(r.sure[1].oran, 1.15);
  assert.equal(await S.hazirla(film(), { kaynak: "yok", seslendirme: [{ bas: 0, K: [k] }] }), null);
});
