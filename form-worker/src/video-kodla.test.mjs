// node --test src/video-kodla.test.mjs — E1b adım 1: sites/app.socialmediacorner.co/assets/video-kodla.js (SmcVideoKodla).
// aivideo-disa.js'in kodlayıcı + mux + ses kısmı filmden bağımsız kodla()'ya ayrıldı; davranış aynı kalmalı. Sahte VideoEncoder /
// AudioEncoder / AudioData / VideoFrame / OffscreenCanvas / AivideoMux / MediaRecorder ile: kare sayısı = ceil(sure·fps), zaman
// damgaları, anahtar kare aralığı, ses parçaları, ilerleme tekdüze, iptal, hata kodları, 25 MB yeniden kodlama, MediaRecorder yolu
// ve AI Video'nun (aivideo-disa.aktar) bu modüle yaslandığı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KYOL = "../../sites/app.socialmediacorner.co/assets/video-kodla.js";
const K = req(KYOL);
const D = req("../../sites/app.socialmediacorner.co/assets/aivideo-disa.js");
const KAYNAK = readFileSync(new URL(KYOL, import.meta.url), "utf8");
const DISA = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-disa.js", import.meta.url), "utf8");

const ADLAR = ["VideoEncoder", "AudioEncoder", "AudioData", "VideoFrame", "OffscreenCanvas", "AivideoMux", "MediaStream", "MediaRecorder", "document"];

/* ortam(o) → sahte tarayıcı API'leri globalThis'e kurulur; iz kayıtları döner; geri() eski değerleri koyar. */
function ortam(o = {}) {
  const eski = {};
  for (const a of ADLAR) eski[a] = Object.prototype.hasOwnProperty.call(globalThis, a) ? { v: globalThis[a] } : null;
  const iz = { olay: [], kare: [], vconf: [], aconf: [], ses: [], mv: [], ms: [], mux: [], enc: [], tuval: [], bitir: 0 };
  class VideoEncoder {
    constructor(i) { this.i = i; this.state = "unconfigured"; this.encodeQueueSize = 0; iz.enc.push(this); }
    configure(c) { iz.vconf.push(c); this.state = "configured"; }
    encode(vf, opt) {
      iz.olay.push("v" + iz.kare.length);
      iz.kare.push({ ts: vf.timestamp, dur: vf.duration, key: opt.keyFrame, son: vf.kaynak.ctx.son });
      if (o.videoHata && iz.kare.length === o.videoHata) { this.i.error(new Error("donanım")); return; }
      this.i.output({ byteLength: 4, copyTo: (b) => b.set([0, 0, 0, 1]), timestamp: vf.timestamp, duration: vf.duration, type: opt.keyFrame ? "key" : "delta" },
        iz.kare.length === 1 ? { decoderConfig: { description: new Uint8Array([1, 100]) } } : undefined);
    }
    async flush() { iz.olay.push("vflush"); }
    close() { this.state = "closed"; }
  }
  class AudioEncoder {
    constructor(i) { this.i = i; this.state = "unconfigured"; this.encodeQueueSize = 0; iz.enc.push(this); }
    configure(c) { iz.aconf.push(c); this.state = "configured"; }
    encode(ad) {
      iz.olay.push("a");
      iz.ses.push({ ts: ad.o.timestamp, n: ad.o.numberOfFrames, ch: ad.o.numberOfChannels, ilk: ad.o.data[0] });
      this.i.output({ byteLength: 2, copyTo: (b) => b.set([9, 9]), timestamp: ad.o.timestamp, duration: Math.round(ad.o.numberOfFrames * 1e6 / ad.o.sampleRate) },
        iz.ses.length === 1 ? { decoderConfig: { description: new Uint8Array([18, 16]) } } : undefined);
    }
    async flush() { iz.olay.push("aflush"); }
    close() { this.state = "closed"; }
  }
  class AudioData { constructor(x) { this.o = { ...x, data: Float32Array.from(x.data) }; } close() { this.kapali = true; } }
  class VideoFrame { constructor(kaynak, x) { this.kaynak = kaynak; this.timestamp = x.timestamp; this.duration = x.duration; } close() { } }
  class OffscreenCanvas {
    constructor(w, h) {
      this.width = w; this.height = h; this.ctx = { son: -1, kanvas: this }; iz.tuval.push(this);
      if (o.akis) this.captureStream = (fps) => { iz.olay.push("akis" + fps); return { getVideoTracks: () => [{ requestFrame: () => iz.olay.push("rf"), stop() { } }] }; };
    }
    getContext() { return this.ctx; }
  }
  const AivideoMux = {
    olustur(cfg) {
      iz.mux.push(cfg);
      return {
        videoEkle: (b, ts, dur, key, avcC) => iz.mv.push({ ts, dur, key, avcC: !!avcC }),
        sesEkle: (b, ts, dur, asc) => iz.ms.push({ ts, dur, asc: !!asc }),
        bitir: () => { iz.bitir++; const n = typeof o.boyut === "function" ? o.boyut(iz.bitir) : (o.boyut || 1000); return new Uint8Array(n).buffer; },
      };
    },
    incele: () => {
      const fps = iz.vconf.length ? iz.vconf[iz.vconf.length - 1].framerate : 30;
      const kareler = iz.mv.length / iz.bitir;
      return { yollar: ["ftyp", "moov", "mdat"], izler: [{ tur: "video" }].concat(iz.ms.length ? [{ tur: "ses" }] : []), sureSn: o.sureSn != null ? o.sureSn : kareler / fps };
    },
  };
  class MediaStream { constructor(t) { this.t = t || []; } addTrack(x) { this.t.push(x); } getTracks() { return this.t; } }
  class MediaRecorder {
    constructor(akis, ayar) { this.ayar = ayar; this.state = "inactive"; this.d = {}; iz.kayitAyar = ayar; }
    addEventListener(a, f) { (this.d[a] = this.d[a] || []).push(f); }
    start(ms) { this.state = "recording"; iz.olay.push("start" + ms); }
    stop() {
      if (this.state === "inactive") return;
      this.state = "inactive"; iz.olay.push("stop");
      setTimeout(() => { (this.d.dataavailable || []).forEach((f) => f({ data: new Blob(["xyz"]) })); (this.d.stop || []).forEach((f) => f()); }, 0);
    }
    pause() { } resume() { }
  }
  Object.assign(globalThis, { VideoEncoder, AudioEncoder, AudioData, VideoFrame, OffscreenCanvas, AivideoMux, MediaStream, MediaRecorder });
  delete globalThis.document;
  iz.geri = () => { for (const a of ADLAR) { if (eski[a]) globalThis[a] = eski[a].v; else delete globalThis[a]; } };
  return iz;
}

/* sahte AudioBuffer: iki kanal, örnek değeri = indeks (kanal 1'de negatif) */
function sesTampon(sn, sr = 48000) {
  const n = Math.round(sn * sr), K = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { K[0][i] = i; K[1][i] = -i; }
  return { sampleRate: sr, numberOfChannels: 2, length: n, duration: n / sr, getChannelData: (c) => K[c] };
}

/* kareCiz: her karede bir mikrogörev bekler, sonra ctx.son = k (VideoFrame bu değeri görmeli = kare beklendi) */
function ciziciKaydi() {
  const cagri = [];
  const kareCiz = async (ctx, t, b) => { cagri.push({ t, k: b.k, gz: b.gercekZaman }); await Promise.resolve(); await null; ctx.son = b.k; };
  return { cagri, kareCiz };
}

async function kod(p) { try { await p; } catch (e) { return e; } assert.fail("hata bekleniyordu"); }

test("kareSayisi: ceil(sure·fps), kayan nokta artığı yukarı yuvarlanmaz; sıfır/negatif → 0", () => {
  assert.equal(K.kareSayisi(1.1, 30), 33);
  assert.equal(K.kareSayisi(15, 30), 450);
  assert.equal(K.kareSayisi(2.0001, 30), 61);
  assert.equal(K.kareSayisi(1 / 30, 30), 1);
  assert.equal(K.kareSayisi(0.5, 24), 12);
  assert.equal(K.kareSayisi(0, 30), 0);
  assert.equal(K.kareSayisi(-2, 30), 0);
  assert.equal(K.kareSayisi("x", 30), 0);
});

for (const [sure, fps] of [[1.1, 30], [0.5, 24], [1.01, 10], [2, 30]]) {
  test(`kodla WebCodecs ${sure} sn @ ${fps} fps: kare sayısı = ceil(sure·fps), damga round(k·1e6/fps), anahtar 2 sn, her kare beklenir`, async () => {
    const iz = ortam();
    try {
      const c = ciziciKaydi();
      const blob = await K.kodla({ w: 64, h: 112, fps, sure, kareCiz: c.kareCiz, ses: null, codec: "avc1.42e01f" });
      const n = Math.ceil(Math.round(sure * fps * 1e6) / 1e6);
      assert.ok(blob instanceof Blob);
      assert.equal(blob.type, "video/mp4");
      assert.equal(blob.size, 1000);
      assert.equal(iz.kare.length, n);
      assert.equal(c.cagri.length, n);
      iz.kare.forEach((x, k) => {
        assert.equal(x.ts, Math.round(k * 1e6 / fps), "damga " + k);
        assert.equal(x.dur, Math.round(1e6 / fps));
        assert.equal(x.key, k % (fps * 2) === 0, "anahtar " + k);
        assert.equal(x.son, k, "kare " + k + " çizimi beklenmeden kodlandı");
      });
      c.cagri.forEach((x, k) => assert.deepEqual(x, { t: k / fps, k, gz: false }));
      assert.equal(iz.mv.length, n);
      assert.ok(iz.mv[0].avcC && !iz.mv[1].avcC, "avcC ilk parçadan mux'a");
      assert.deepEqual(iz.vconf, [{ codec: "avc1.42e01f", width: 64, height: 112, bitrate: K.bitHizi(n / fps), framerate: fps, avc: { format: "avc" }, latencyMode: "quality" }]);
      assert.deepEqual(iz.mux[0], { video: { codec: "avc", genislik: 64, yukseklik: 112, fps }, ses: null });
      assert.equal(iz.tuval[0].width, 64);
      assert.equal(iz.tuval[0].height, 112);
      assert.ok(iz.enc.every((e) => e.state === "closed"), "kodlayıcılar kapandı");
    } finally { iz.geri(); }
  });
}

test("kodla: kareSayisi verilirse süreden önce gelir; fps verilmezse 30; codec yoksa AVC[0]", async () => {
  const iz = ortam();
  try {
    await K.kodla({ w: 8, h: 8, sure: 99, kareSayisi: 7, kareCiz: () => {} });
    assert.equal(iz.kare.length, 7);
    assert.equal(iz.vconf[0].framerate, 30);
    assert.equal(iz.vconf[0].codec, K.AVC[0]);
    assert.equal(iz.vconf[0].bitrate, K.bitHizi(7 / 30));
  } finally { iz.geri(); }
});

test("ses: önce tüm AAC (1024 örneklik parçalar, damga round(i·1e6/sr), son parça kısa), sonra video; mux oncu 1024", async () => {
  const iz = ortam();
  try {
    const r = await K.kodlaSonuc({ w: 16, h: 16, fps: 30, sure: 1.1, kareCiz: () => {}, ses: sesTampon(2), codec: "avc1.42e01f" });
    const n = Math.round(1.1 * 48000);      // ses video süresine kırpılır (2 sn tampon → 1,1 sn)
    const parca = Math.ceil(n / 1024);
    assert.equal(iz.ses.length, parca);
    iz.ses.forEach((x, j) => {
      assert.equal(x.ts, Math.round(j * 1024 * 1e6 / 48000));
      assert.equal(x.ch, 2);
      assert.equal(x.n, j < parca - 1 ? 1024 : n - (parca - 1) * 1024);
      assert.equal(x.ilk, j * 1024, "planar: kanal 0 verisi parçanın başında");
    });
    assert.deepEqual(iz.aconf, [{ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000, aac: { format: "aac" } }]);
    assert.deepEqual(iz.mux[0].ses, { codec: "aac", ornekHizi: 48000, kanal: 2, oncu: 1024 });
    assert.equal(iz.ms.length, parca);
    assert.ok(iz.ms[0].asc && !iz.ms[1].asc, "ASC ilk parçadan");
    const sonA = iz.olay.lastIndexOf("a"), ilkV = iz.olay.indexOf("v0");
    assert.ok(sonA < iz.olay.indexOf("aflush") && iz.olay.indexOf("aflush") < ilkV, "ses önce, flush, sonra video");
    assert.equal(r.sesVar, true);
    assert.equal(r.uzanti, "mp4");
    assert.equal(r.tur, "video/mp4");
    assert.equal(r.boyut, 1000);
    assert.equal(r.deneme, 0);
    assert.equal(r.sure, 33 / 30);
    assert.equal(r.bitHizi, K.bitHizi(33 / 30));
    assert.ok(r.inceleme && r.inceleme.yollar.includes("moov"));
  } finally { iz.geri(); }
});

test("ses: webcodecs-sessiz yolunda ve ses:null iken AudioEncoder kurulmaz", async () => {
  for (const o of [{ yol: "webcodecs-sessiz", ses: sesTampon(1) }, { ses: null }]) {
    const iz = ortam();
    try {
      const r = await K.kodlaSonuc({ w: 8, h: 8, fps: 30, sure: 0.5, kareCiz: () => {}, ...o });
      assert.equal(iz.ses.length, 0);
      assert.equal(iz.aconf.length, 0);
      assert.equal(iz.mux[0].ses, null);
      assert.equal(r.sesVar, false);
    } finally { iz.geri(); }
  }
});

test("ilerleme: tekdüze artan, her 6 karede 'kodlama', sonda (1, 'yaziliyor')", async () => {
  const iz = ortam();
  try {
    const il = [];
    await K.kodla({ w: 8, h: 8, fps: 30, sure: 1.1, kareCiz: () => {}, ilerleme: (oran, asama) => il.push([oran, asama]) });
    assert.equal(il.length, Math.ceil(33 / 6) + 1);
    for (let i = 1; i < il.length; i++) assert.ok(il[i][0] >= il[i - 1][0], "tekdüze değil: " + JSON.stringify(il));
    assert.ok(il.slice(0, -1).every(([o, a], i) => a === "kodlama" && o === (i * 6) / 33));
    assert.deepEqual(il[il.length - 1], [1, "yaziliyor"]);
    assert.ok(il.every(([o]) => o >= 0 && o <= 1));
  } finally { iz.geri(); }
});

test("iptal: kodlama ortasında AbortSignal → kod 'iptal', kodlayıcılar kapanır, denemeBitir bir kez; sonraki kareler çizilmez", async () => {
  const iz = ortam();
  try {
    const ac = new AbortController(), olay = [];
    let ciz = 0;
    const e = await kod(K.kodla({
      w: 8, h: 8, fps: 30, sure: 2, sinyal: ac.signal, ses: sesTampon(2), onek: "deneme",
      denemeBasla: (d) => olay.push("bas" + d), denemeBitir: () => olay.push("bit"),
      kareCiz: () => { if (++ciz === 10) ac.abort(); },
    }));
    assert.equal(e.kod, "iptal");
    assert.equal(e.message, "deneme: iptal");
    assert.equal(ciz, 10);
    assert.equal(iz.kare.length, 10, "iptal edilen kare kodlanır, sonraki döngü durur");
    assert.deepEqual(olay, ["bas0", "bit"]);
    assert.ok(iz.enc.length === 2 && iz.enc.every((x) => x.state === "closed"));
  } finally { iz.geri(); }
});

test("iptal: baştan iptal edilmiş sinyal → 'iptal', hiç kodlayıcı/kare yok; ses kodlarken iptal de 'iptal'", async () => {
  const iz = ortam();
  try {
    const ac = new AbortController(); ac.abort();
    let ciz = 0;
    const e = await kod(K.kodla({ w: 8, h: 8, sure: 1, sinyal: ac.signal, kareCiz: () => { ciz++; } }));
    assert.equal(e.kod, "iptal");
    assert.equal(e.message, "video-kodla: iptal", "varsayılan önek");
    assert.equal(ciz, 0);
    assert.equal(iz.enc.length, 0);
    /* ses döngüsünde: AudioEncoder.encode içinden iptal */
    const ac2 = new AbortController();
    const asil = globalThis.AudioEncoder.prototype.encode;
    globalThis.AudioEncoder.prototype.encode = function (ad) { asil.call(this, ad); if (iz.ses.length === 3) ac2.abort(); };
    const e2 = await kod(K.kodla({ w: 8, h: 8, sure: 1, sinyal: ac2.signal, ses: sesTampon(1), kareCiz: () => { ciz++; } }));
    assert.equal(e2.kod, "iptal");
    assert.equal(iz.ses.length, 3);
    assert.equal(ciz, 0, "video başlamadı");
  } finally { iz.geri(); }
});

test("hata yolları: destek (boyut/kareCiz/yol), kodlama (kodlayıcı hatası), denetim (süre tutmaz); önek", async () => {
  const iz = ortam();
  try {
    for (const o of [{ w: 0, h: 8, kareCiz: () => {} }, { w: 8, h: 8 }, { w: 8, h: 8, kareCiz: () => {}, yol: "bilinmez" }]) {
      const e = await kod(K.kodla({ sure: 1, onek: "aivideo-disa", ...o }));
      assert.equal(e.kod, "destek");
      assert.equal(e.message, "aivideo-disa: destek");
    }
    assert.equal((await kod(K.kodla())).kod, "destek");
  } finally { iz.geri(); }
  const iz2 = ortam({ videoHata: 4 });
  try {
    const e = await kod(K.kodla({ w: 8, h: 8, fps: 30, sure: 1, kareCiz: () => {} }));
    assert.equal(e.kod, "kodlama");
    assert.equal(e.neden.message, "donanım");
    assert.equal(iz2.kare.length, 4, "hata bir sonraki karenin başında görülür (yeni kare kodlanmaz)");
  } finally { iz2.geri(); }
  const iz3 = ortam({ sureSn: 9 });
  try {
    const e = await kod(K.kodla({ w: 8, h: 8, fps: 30, sure: 1, kareCiz: () => {} }));
    assert.equal(e.kod, "denetim");
  } finally { iz3.geri(); }
  const iz4 = ortam();
  try {
    const e = await kod(K.kodla({ w: 8, h: 8, fps: 30, sure: 1, kareCiz: () => { throw new Error("çizim"); } }));
    assert.equal(e.kod, "kodlama", "kareCiz hatası kodlama olarak sarılır");
    assert.equal(e.neden.message, "çizim");
  } finally { iz4.geri(); }
});

test("25 MB üstü: bir kez %80 bit hızıyla yeniden (deneme 1, 'yeniden' aşaması); ikinci denemede yine büyükse kabul", async () => {
  const iz = ortam({ boyut: (i) => (i === 1 ? K.SINIR + 1 : 2000) });
  try {
    const il = [], olay = [];
    const r = await K.kodlaSonuc({ w: 8, h: 8, fps: 30, sure: 0.4, kareCiz: () => {}, ilerleme: (o, a) => il.push([o, a]),
      denemeBasla: (d) => olay.push("bas" + d), denemeBitir: () => olay.push("bit") });
    const b0 = K.bitHizi(12 / 30);
    assert.deepEqual(iz.vconf.map((c) => c.bitrate), [b0, Math.max(K.ASGARI_BIT, Math.round(b0 * 0.8))]);
    assert.equal(r.deneme, 1);
    assert.equal(r.boyut, 2000);
    assert.equal(r.bitHizi, Math.max(K.ASGARI_BIT, Math.round(b0 * 0.8)));
    assert.deepEqual(olay, ["bas0", "bit", "bas1", "bit"]);
    const y = il.findIndex(([o, a]) => o === 0 && a === "yeniden");
    assert.ok(y > 0 && il[y - 1][1] === "yaziliyor");
    assert.ok(il.slice(y + 1, -1).every(([, a]) => a === "yeniden"));
    assert.equal(iz.kare.length, 24, "iki tam geçiş");
  } finally { iz.geri(); }
  const iz2 = ortam({ boyut: K.SINIR + 5 });
  try {
    const r = await K.kodlaSonuc({ w: 8, h: 8, fps: 30, sure: 0.2, kareCiz: () => {} });
    assert.equal(r.deneme, 1, "yalnız bir yeniden deneme");
  } finally { iz2.geri(); }
});

test("MediaRecorder yolu: ilk kare beklenir, sonra kareCiz senkron {gercekZaman:true}; webm sonucu", async () => {
  const iz = ortam({ akis: true });
  try {
    const cagri = [];
    let ilkBitti = false;
    const il = [];
    const r = await K.kodlaSonuc({
      w: 8, h: 8, fps: 30, sure: 0.2, yol: "mediarecorder-webm", mime: "video/webm;codecs=vp9,opus", ilerleme: (o, a) => il.push([o, a]),
      kareCiz: (ctx, t, b) => {
        cagri.push({ t, ...b, akisVar: iz.olay.some((x) => x.startsWith("akis")) });
        if (!b.gercekZaman) return (async () => { await new Promise((s) => setTimeout(s, 5)); ilkBitti = true; })();
        assert.ok(ilkBitti);
        return undefined;
      },
    });
    assert.deepEqual(cagri[0], { t: 0, k: 0, gercekZaman: false, akisVar: false }, "ilk kare akış açılmadan beklenir");
    assert.ok(cagri.length >= 2);
    cagri.slice(1).forEach((x) => { assert.equal(x.gercekZaman, true); assert.equal(x.t, x.k / 30); });
    for (let i = 2; i < cagri.length; i++) assert.ok(cagri[i].k > cagri[i - 1].k, "aynı kare iki kez çizilmez");
    assert.ok(iz.olay.includes("akis0") && iz.olay.includes("start1000"));
    assert.deepEqual(iz.kayitAyar, { mimeType: "video/webm;codecs=vp9,opus", videoBitsPerSecond: Math.min(K.AZAMI_BIT, K.bitHizi(6 / 30)), audioBitsPerSecond: K.SES_BIT });
    assert.equal(r.gercekZaman, true);
    assert.equal(r.tur, "video/webm");
    assert.equal(r.uzanti, "webm");
    assert.equal(r.sesVar, false);
    assert.equal(r.boyut, 3);
    assert.deepEqual(il[il.length - 1], [1, "yaziliyor"]);
    for (let i = 1; i < il.length; i++) assert.ok(il[i][0] >= il[i - 1][0]);
  } finally { iz.geri(); }
});

test("MediaRecorder yolu: captureStream yoksa 'destek'; iptal → 'iptal'", async () => {
  const iz = ortam();
  try {
    const e = await kod(K.kodla({ w: 8, h: 8, sure: 0.2, yol: "mediarecorder-mp4", mime: "video/mp4", kareCiz: () => {} }));
    assert.equal(e.kod, "destek");
  } finally { iz.geri(); }
  const iz2 = ortam({ akis: true });
  try {
    const ac = new AbortController();
    const e = await kod(K.kodla({ w: 8, h: 8, sure: 5, yol: "mediarecorder-mp4", mime: "video/mp4", sinyal: ac.signal,
      kareCiz: (c, t, b) => { if (b.gercekZaman && b.k >= 1) ac.abort(); } }));
    assert.equal(e.kod, "iptal");
    assert.ok(iz2.olay.includes("stop"));
  } finally { iz2.geri(); }
});

/* sahte askıdaki AudioContext: resume() hiç çözülmez (Safari, jest dışı) ya da çözülür (cozul:true) */
function askidaBaglam(o = {}) {
  const b = {
    state: "suspended", currentTime: 0, resumeSay: 0,
    resume() { b.resumeSay++; if (o.cozul) { b.state = "running"; return Promise.resolve(); } if (o.red) return Promise.reject(new Error("izin")); return new Promise(() => {}); },
    suspend: () => Promise.resolve(),
    createMediaStreamDestination: () => ({ stream: { getAudioTracks: () => [{ stop() { } }] } }),
    createBufferSource: () => ({ connect() { }, start() { }, stop() { }, disconnect() { } }),
  };
  return b;
}

test("surdur: askıdaki bağlamın resume beklemesi iptal ve zaman aşımıyla yarışır (Safari jest dışı resume asılı kalmaz)", async () => {
  const hy = (kod) => { const e = new Error(kod); e.kod = kod; return e; };
  // çözülen resume → tamam
  const b1 = askidaBaglam({ cozul: true });
  await K.surdur(b1, null, 50, hy);
  assert.equal(b1.resumeSay, 1);
  // asılı resume + zaman aşımı → 'kayit'
  const t0 = Date.now();
  assert.equal((await kod(K.surdur(askidaBaglam(), null, 30, hy))).kod, "kayit");
  assert.ok(Date.now() - t0 < 1000);
  // asılı resume + iptal → 'iptal' (zaman aşımını beklemeden)
  const ac = new AbortController();
  const p = K.surdur(askidaBaglam(), ac.signal, 60000, hy);
  setTimeout(() => ac.abort(), 5);
  const t1 = Date.now();
  assert.equal((await kod(p)).kod, "iptal");
  assert.ok(Date.now() - t1 < 1000);
  // baştan iptal → resume çağrılmaz
  const ac2 = new AbortController(); ac2.abort();
  const b2 = askidaBaglam();
  assert.equal((await kod(K.surdur(b2, ac2.signal, 50, hy))).kod, "iptal");
  assert.equal(b2.resumeSay, 0);
  // reddedilen resume → 'kayit'
  assert.equal((await kod(K.surdur(askidaBaglam({ red: true }), null, 50, hy))).kod, "kayit");
  // asılı resume ama zaman aşımında bağlam çalışıyor → tamam
  const b3 = askidaBaglam(); setTimeout(() => { b3.state = "running"; }, 5);
  await K.surdur(b3, null, 30, hy);
});

test("MediaRecorder + ses: askıdaki bağlamda resume asılı kalırsa İptal çalışır, zaman aşımında 'kayit'; kayıt hiç başlamaz", async () => {
  const iz = ortam({ akis: true });
  try {
    const ac = new AbortController();
    const p = K.kodlaSonuc({ w: 8, h: 8, sure: 1, yol: "mediarecorder-mp4", mime: "video/mp4", ses: sesTampon(1), baglam: askidaBaglam(), sinyal: ac.signal, kareCiz: () => {} });
    setTimeout(() => ac.abort(), 20);
    assert.equal((await kod(p)).kod, "iptal");
    assert.ok(!iz.olay.some((x) => x.startsWith("start")), "kayıt başlamadı");
    const e = await kod(K.kodlaSonuc({ w: 8, h: 8, sure: 1, yol: "mediarecorder-mp4", mime: "video/mp4", ses: sesTampon(1), baglam: askidaBaglam(), sesBaslaMs: 30, kareCiz: () => {} }));
    assert.equal(e.kod, "kayit");
    assert.ok(!iz.olay.some((x) => x.startsWith("start")));
  } finally { iz.geri(); }
});

test("AI Video bağlantısı: aivideo-disa sabit/işlevleri video-kodla'nınkilerle aynı nesne; aktar kodlaSonuc'a yaslanır", () => {
  for (const a of ["SINIR", "AZAMI_BIT", "SES_BIT", "AVC", "AAC", "MR_MP4", "MR_WEBM", "AAC_ONCU", "bitHizi", "yenidenKodla", "sesKuyrukSiniri"]) {
    assert.equal(D[a], K[a], a);
  }
  assert.equal(D.FPS, K.FPS);
  assert.equal((DISA.match(/Kodla\.kodlaSonuc\(\{/g) || []).length, 2, "webcodecs + kayıt yolu");
  assert.equal((DISA.match(/onek: 'aivideo-disa'/g) || []).length, 2, "hata öneki aynı kalır");
  assert.match(DISA, /kareSayisi: toplam/);
  assert.doesNotMatch(DISA, /new kok\.(VideoEncoder|AudioEncoder|MediaRecorder|VideoFrame|AudioData)\b/, "kodlayıcı kodu disa'da kalmadı");
  assert.match(DISA, /require\('\.\/video-kodla\.js'\)/);
  assert.match(DISA, /kok\.SmcVideoKodla/);
});

test("kaynak: ağ/eval/DOM yazımı yok; tek genel ad; motor/film bağımlılığı yok", () => {
  assert.doesNotMatch(KAYNAK, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(KAYNAK, /\beval\(|new Function|innerHTML|insertAdjacentHTML|outerHTML/);
  assert.doesNotMatch(KAYNAK, /SmcAvMotor|film\.|sahneler|bpm/);
  assert.match(KAYNAK, /kok\.SmcVideoKodla = api/);
  assert.match(KAYNAK, /'use strict'/);
});
