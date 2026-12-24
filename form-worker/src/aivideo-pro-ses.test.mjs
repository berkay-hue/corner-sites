// node --test src/aivideo-pro-ses.test.mjs — vpux217 (GX6.1a): Viral Pro "Ses: Yok · Müzik" uyarlayıcısı (assets/aivideo-pro-ses.js).
// Müzik AI Video'nun SmcAvSes sentezi (aivideo-ses.js içi değişmez): biçime göre sabit tarz/tempo, belirlenimli, ~−16 LUFS (RMS −18 dBFS),
// AudioContext yalnız jestte (hazirla kurmaz), AAC kodlaması video süresine kırpılır, segment kit ck-seg + tercih hatırlanır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, SITE), "utf8");
const PS = require(new URL("assets/aivideo-pro-ses.js", SITE).pathname);
const SES = require(new URL("assets/aivideo-ses.js", SITE).pathname);
const A = require(new URL("assets/aivideo-pro-arayuz.js", SITE).pathname);

const is = (bicim, sureler, baslik = "Kahve mi çay mı") => ({ proje: { baslik, bicim }, sahneler: sureler.map((s, i) => ({ id: "s" + i, sure: s, veri: {}, kod: "sahne(function(){})" })) });

test("vpux217 filmYap: biçime göre sabit tarz/tempo; bilinmeyen biçim GENEL; süre arayüzün zamanla() kuralı (yoksa 3 sn, en az 0,1 sn)", () => {
  assert.deepEqual(Object.keys(PS.TARZ).sort(), [...A.BICIM_SIRA].sort(), "her Pro biçiminin tarzı var");
  for (const b of A.BICIM_SIRA) {
    const f = PS.filmYap(is(b, [4, 5, 5, 4]));
    assert.equal(f.tarz, PS.TARZ[b].tarz, b); assert.equal(f.bpm, PS.TARZ[b].bpm, b); assert.deepEqual(f.muzik, { ruh: PS.TARZ[b].ruh }, b);
    assert.ok(SES.TARZLAR.includes(f.tarz), "AI Video'nun tarzlarından " + b);
    assert.equal(f.sure, 18, b);
  }
  assert.deepEqual([PS.filmYap(is("ikili_sec", [1])).tarz, PS.filmYap(is("sohbet", [1])).tarz, PS.filmYap(is("test", [1])).tarz], ["kinetik", "kurumsal", "veri"], "üç biçim üç farklı doku");
  const g = PS.filmYap(is("yeni_bicim", [2]));
  assert.deepEqual([g.tarz, g.bpm], [PS.GENEL.tarz, PS.GENEL.bpm]);
  assert.equal(PS.filmYap({ proje: {}, sahneler: [{ sure: 0 }, { sure: "x" }, { sure: 0.01 }, { sure: 2 }] }).sure, 3 + 3 + 0.1 + 2, "zamanla kuralı");
  assert.deepEqual(PS.filmYap(null).sahneler, []);
});

test("vpux217 filmYap: sahne sınırları vuruş ızgarasına birikimli (her sınır gerçek zamanın ≤ yarım vuruş yakınında, sapma birikmez); whoosh/hit yok; ilk kurulum, son çözülme", () => {
  const sureler = [3.3, 4.7, 2.2, 6.1, 1.4, 5.9, 3.3];
  for (const b of ["ikili_sec", "sohbet", "test"]) {
    const f = PS.filmYap(is(b, sureler)), vs = 60 / f.bpm;
    let gercek = 0, vurus = 0;
    f.sahneler.forEach((s, i) => {
      gercek += sureler[i]; vurus += s.vurus;
      assert.ok(Number.isInteger(s.vurus) && s.vurus >= 1, b);
      assert.ok(Math.abs(vurus * vs - gercek) <= vs / 2 + 1e-9, `${b} sınır ${i}: ${vurus * vs} ~ ${gercek}`);
      assert.equal(s.gecis, "cut"); assert.equal(s.efekt, "yok");
    });
    assert.deepEqual(f.sahneler.map(s => s.bolum), ["build", "ana", "ana", "ana", "ana", "ana", "resolve"], b);
    const Z = SES.zamanlama(f, { sure: f.sure });
    assert.equal(Z.sure, f.sure, "müzik süresi video süresi");
    const ef = SES.olayPlani(f, { sure: f.sure }).olaylar.filter(o => o.tur === "whoosh" || o.tur === "hit");
    assert.equal(ef.length, 0, "vuruşa oturmayan kesmede kayık efekt yok " + b);
  }
  assert.deepEqual(PS.filmYap(is("sohbet", [5])).sahneler.map(s => s.bolum), ["ana"], "tek sahne tam doku");
});

test("vpux217 sentez: Node'da belirlenimli (aynı iş → bit bit aynı), biçim ve başlık sesi değiştirir; uzunluk süre × örnek hızı; ~−16 LUFS (RMS −18 dBFS), tepe ≤ −1 dBFS", () => {
  const sr = 8000, o = r => { const f = PS.filmYap(r); return SES.sentezKanallar(f, { sure: f.sure, ornekHizi: sr, kanal: 2 }); };
  const r1 = is("ikili_sec", [2, 3, 2]);
  const a = o(r1), b = o(JSON.parse(JSON.stringify(r1)));
  assert.equal(a.length, 2);
  assert.equal(a[0].length, Math.round(7 * sr));
  assert.ok(a.every((k, i) => Buffer.from(k.buffer).equals(Buffer.from(b[i].buffer))), "bit bit aynı");
  const c = o(is("test", [2, 3, 2])), e = o(is("ikili_sec", [2, 3, 2], "Başka başlık"));
  assert.ok(!Buffer.from(a[0].buffer).equals(Buffer.from(c[0].buffer)), "biçim değişince ses değişir");
  assert.ok(!Buffer.from(a[0].buffer).equals(Buffer.from(e[0].buffer)), "başlık tohumu değiştirir");
  for (const bc of A.BICIM_SIRA) {
    const K = o(is(bc, [4, 5, 5, 4])), m = SES.olcum(K);
    assert.ok(Math.abs(m.rmsDb - SES.HEDEF_RMS_DB) <= 1.5, `${bc} RMS ${m.rmsDb.toFixed(2)} dBFS`);
    assert.ok(m.tepeDb <= SES.TEPE_DB + 0.05, `${bc} tepe ${m.tepeDb.toFixed(2)}`);
  }
});

test("vpux217 hazirla: {K, sr, sure} (dilimli sentez), aynı iş önbellekten; SmcAvSes ya da sahne yoksa null; AudioContext KURMAZ, baglam() kurar", async () => {
  const eski = globalThis.AudioContext;
  let kurulan = 0;
  globalThis.AudioContext = class { constructor() { kurulan++; this.state = "running"; } };
  try {
    PS.birak();
    const r = is("sohbet", [0.3, 0.4]);
    const p1 = PS.hazirla(r, { S: SES, ornekHizi: 8000 }), p2 = PS.hazirla(r, { S: SES, ornekHizi: 8000 });
    assert.equal(p1, p2, "aynı iş yeniden sentezlenmez");
    const v = await p1;
    assert.equal(v.sr, 8000); assert.equal(v.K.length, 2); assert.equal(v.K[0].length, Math.round(0.7 * 8000)); assert.ok(Math.abs(v.sure - 0.7) < 1e-9);
    assert.equal(kurulan, 0, "sentez AudioContext kurmaz (yalnız jestte)");
    assert.equal(await PS.hazirla(r, {}), null, "SmcAvSes yok");
    assert.equal(await PS.hazirla({ proje: {}, sahneler: [] }, { S: SES }), null, "sahne yok");
    assert.equal(await PS.hazirla(r, { S: { sentezKanallarDilimli: () => Promise.reject(new Error("x")) }, ornekHizi: 9000 }), null, "sentez düşerse null");
    const c = PS.baglam(SES);
    assert.ok(c); assert.equal(kurulan, 1, "jestte baglam() kurar");
    assert.equal(PS.baglam(null), null); assert.equal(PS.mevcutBaglam(null), null);
  } finally { globalThis.AudioContext = eski; PS.birak(); }
});

test("vpux217 AAC: aacVar destek/yok/hata; kodla ses izini video süresine kırpar, 1024'lük f32-planar parçalar, mux.sesEkle; iptal iptalHata atar; muxSes öncü 1024", async () => {
  const AE = (ok) => class { static async isConfigSupported(c) { if (ok === "at") throw new Error("x"); return { supported: ok && c.codec === "mp4a.40.2" && c.numberOfChannels === 2 }; } };
  assert.equal(await PS.aacVar(AE(true), 48000), true);
  assert.equal(await PS.aacVar(AE(false), 48000), false);
  assert.equal(await PS.aacVar(AE("at"), 48000), false);
  assert.equal(await PS.aacVar(undefined), false);
  const D = { cfg: null, parca: [], ekle: [], kapandi: 0 };
  class FakeAE { constructor(o) { this.o = o; this.encodeQueueSize = 0; this.state = "configured"; } configure(c) { D.cfg = c; }
    encode(ad) { D.parca.push({ n: ad.numberOfFrames, ts: ad.timestamp, f: ad.format, ch: ad.numberOfChannels }); this.o.output({ byteLength: 2, copyTo() {}, timestamp: ad.timestamp, duration: 0 }, D.parca.length === 1 ? { decoderConfig: { description: new Uint8Array([0x11, 0x90]) } } : undefined); }
    async flush() {} close() { D.kapandi++; this.state = "closed"; } }
  class FakeAD { constructor(o) { Object.assign(this, o); } close() {} }
  const sr = 48000, ses = { K: [new Float32Array(sr * 2), new Float32Array(sr * 2)], sr, sure: 2 };
  const mux = { sesEkle: (b, ts, sure, asc) => D.ekle.push({ ts, sure, asc: !!asc }) };
  const n = await PS.kodla(mux, ses, { AE: FakeAE, AD: FakeAD, kareSn: 1.5 });
  assert.equal(n, 72000, "video 1,5 sn: ses 1,5 sn'ye kırpılır");
  assert.equal(D.parca.reduce((t, x) => t + x.n, 0), 72000);
  assert.ok(D.parca.every(x => x.f === "f32-planar" && x.ch === 2));
  assert.equal(D.parca[1].ts, Math.round(1024 * 1e6 / sr));
  assert.deepEqual({ codec: D.cfg.codec, sampleRate: D.cfg.sampleRate, numberOfChannels: D.cfg.numberOfChannels, bitrate: D.cfg.bitrate }, { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });
  assert.equal(D.ekle.length, D.parca.length); assert.equal(D.ekle[0].asc, true); assert.ok(D.ekle[0].sure > 0);
  assert.equal(D.kapandi, 1);
  const IP = { iptal: true };
  await assert.rejects(PS.kodla(mux, ses, { AE: FakeAE, AD: FakeAD, kareSn: 1, iptal: () => true, iptalHata: IP }), x => x === IP);
  assert.deepEqual(PS.muxSes(ses), { codec: "aac", ornekHizi: 48000, kanal: 2, oncu: 1024 });
  const vk = oku("assets/video-kodla.js");
  assert.ok(vk.includes("const AAC_ONCU = 1024;") && vk.includes("const SES_PARCA = 1024;") && vk.includes("const SES_BIT = 128000;"), "AI Video kodlayıcısıyla aynı ayar");
});

/* küçük sahte DOM: segment yalnız el/kimlik ister */
function dom() {
  const el = (t, c, x) => {
    const n = { tag: t, className: c || "", attrs: {}, children: [], _d: {}, _t: x == null ? "" : String(x),
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; },
      appendChild(c2) { this.children.push(c2); return c2; }, addEventListener(e, f) { (this._d[e] = this._d[e] || []).push(f); },
      click() { (this._d.click || []).forEach(f => f({})); }, yay(e, d) { (this._d[e] || []).forEach(f => f({ detail: d })); } };
    Object.defineProperty(n, "textContent", { get() { return n._t + n.children.map(c2 => c2.textContent).join(""); }, set(v) { n._t = String(v); n.children = []; } });
    return n;
  };
  let i = 0;
  return { el, kimlik: on => "k-" + on + "-" + (++i) };
}
const depoYap = (v) => { const m = new Map(v ? [[PS.DEPO, v]] : []); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)) }; };

test("vpux217 segment: kit ck-seg radiogroup 'Ses' (Yok · Müzik), varsayılan Yok, seçime göre yardım satırı (grubun açıklaması); tercih hatırlanır; ck-secim ve tıklama; kilit aria-disabled (TR/EN)", () => {
  assert.deepEqual(Object.keys(PS.METIN.tr).sort(), Object.keys(PS.METIN.en).sort());
  for (const dil of ["tr", "en"]) for (const k of Object.keys(PS.METIN.tr)) assert.ok(PS.METIN[dil][k].trim(), dil + k);
  assert.ok(!/seslendirme|voiceover|voice/i.test(JSON.stringify(PS.METIN)), "Seslendirme seçeneği yok (YOL §4-K5)");
  for (const en of [false, true]) {
    const M = PS.METIN[en ? "en" : "tr"], { el, kimlik } = dom(), depo = depoYap(), deg = [];
    const s = PS.segment({ el, kimlik, en, depo, degisti: v => deg.push(v) });
    const [ad, g, not] = s.kok.children;
    assert.equal(s.kok.className, "avp-ses");
    assert.equal(ad.className, "ck-meta avp-ses-ad"); assert.equal(ad.textContent, M.ad);
    assert.equal(g.className, "ck-seg avp-ses-seg"); assert.equal(g.attrs.role, "radiogroup"); assert.equal(g.attrs["aria-labelledby"], ad.id); assert.equal(g.attrs["aria-describedby"], not.id);
    assert.deepEqual(g.children.map(b => [b.tag, b.attrs.role, b.attrs["data-deger"], b.textContent, b.type]), [["button", "radio", "yok", M.yok, "button"], ["button", "radio", "muzik", M.muzik, "button"]]);
    assert.deepEqual(g.children.map(b => [b.attrs["aria-checked"], b.tabIndex]), [["true", 0], ["false", -1]], "varsayılan Yok");
    assert.equal(not.className, "ck-yardim avp-ses-not"); assert.equal(not.textContent, M.notYok);
    assert.equal(s.deger(), "yok");
    g.children[1].click();
    assert.equal(s.deger(), "muzik"); assert.deepEqual(deg, ["muzik"]); assert.equal(depo.m.get(PS.DEPO), "muzik", "tercih yazılır");
    assert.equal(not.textContent, M.notMuzik);
    g.yay("ck-secim", { deger: "muzik" });
    assert.deepEqual(deg, ["muzik"], "kitin aynı değeri ikinci kez bildirmez");
    g.yay("ck-secim", { deger: "yok" });
    assert.deepEqual(deg, ["muzik", "yok"]);
    g.yay("ck-secim", { deger: "seslendirme" });
    assert.equal(s.deger(), "yok", "bilinmeyen değer yok sayılır");
    s.kilit(true);
    assert.ok(g.children.every(b => b.attrs["aria-disabled"] === "true"));
    g.children[1].click();
    assert.equal(s.deger(), "yok", "kilitliyken tıklama seçmez");
    s.kilit(false);
    assert.ok(g.children.every(b => !("aria-disabled" in b.attrs)));
    const s2 = PS.segment({ el, kimlik, en, depo: depoYap("muzik") });
    assert.equal(s2.deger(), "muzik", "hatırlanan seçim");
    assert.equal(PS.segment({ el, kimlik, en, depo: depoYap("bozuk") }).deger(), "yok");
    assert.equal(PS.segment({ el, kimlik, en, depo: { getItem() { throw new Error("x"); }, setItem() { throw new Error("y"); } } }).deger(), "yok", "depo yoksa varsayılan");
  }
  assert.equal(PS.tercih(null), "yok");
});

test("vpux217 dosya: satır içi stil/HTML dizesi yok, ağ yok, AI Video ses modülü içi değişmez; seçenekler yalnız yok/muzik", () => {
  const k = oku("assets/aivideo-pro-ses.js");
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|fetch\(|XMLHttpRequest|new AudioContext|webkitAudioContext/.test(k), "DOM metinle, ağ yok, AudioContext yalnız SmcAvSes.baglam ile");
  assert.deepEqual([...PS.SECENEK], ["yok", "muzik"]);
  assert.equal(PS.VARSAYILAN, "yok");
  const s = oku("assets/aivideo-ses.js");
  assert.ok(s.includes("function sentezKanallarDilimli(film, opt)") && s.includes("function baglam()"), "kullanılan dışa açık yardımcılar yerinde");
});
