// node --test src/aivideo-titreme.test.mjs — Pexels klibinde siyah/beyaz yanıp sönme (titreme) düzeltmesi:
// (1) isit: konumlanmamış video, konumu zaten ilk kareyse de bir kez seek edilir (hiç seek edilmemiş duran video Chrome'da saydam kare verir);
// (2) sonKareAl: saydam (boş) kare yedeği ezmez, ilk karede de yedek sayılmaz;
// (3) kare verisi yokken (seeking ya da yavaş ağda readyState < 2) zemin yerine son geçerli kare: önce kendi, onceKlip ise öteki/bırakılan video;
// (4) parlakOlc saydam kareyi ölçmez (Y = 0 kalıcı en koyu perde olmaz).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");

let log, videolar, tuvaller;
class SahteVideo {
  constructor(no) { this.no = no; this.readyState = 0; this._ct = 0; this.seeking = false; this.duration = NaN; this.videoWidth = 0; this.videoHeight = 0; this.d = {}; this.attr = {}; this.src = ""; this.bos = false; }
  get currentTime() { return this._ct; }
  set currentTime(x) { this._ct = x; this.seeking = true; log.push(["seek", this.no, x]); }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  removeEventListener(a, f) { this.d[a] = (this.d[a] || []).filter(g => g !== f); }
  yay(a) { for (const f of [...(this.d[a] || [])]) f({ type: a }); }
  setAttribute(a, v) { this.attr[a] = v; }
  removeAttribute() { this.src = ""; }
  load() {}
  pause() {}
  metadata(D = 12, w = 1280, h = 720) { this.duration = D; this.videoWidth = w; this.videoHeight = h; this.readyState = 1; this.yay("loadedmetadata"); }
  veri() { this.readyState = 4; this.yay("loadeddata"); }
  seekBitir() { this.seeking = false; this.readyState = Math.max(this.readyState, 2); this.yay("seeked"); }
}
// sahte tuval: son çizilen kaynak "bos" ise getImageData saydam (alfa 0), değilse gri (Y 150, alfa 255) döner
function tuvalYap(w, h) {
  const t = { no: "tuval" + tuvaller.length, width: w, height: h, cizim: [], bos: true };
  t.getContext = () => ({
    drawImage: (img, ...a) => { t.cizim.push([img.no, ...a]); t.bos = !!img.bos; },
    getImageData: (x, y, gw, gh) => {
      const d = new Uint8ClampedArray(gw * gh * 4);
      if (!t.bos) for (let j = 0; j < d.length; j += 4) { d[j] = d[j + 1] = d[j + 2] = 150; d[j + 3] = 255; }
      return { data: d };
    },
  });
  tuvaller.push(t);
  return t;
}
function ctxYap() {
  const c = { cagri: [], globalAlpha: 1, fillStyle: "#123456", yigin: [] };
  c.save = () => { c.yigin.push([c.globalAlpha, c.fillStyle]); };
  c.restore = () => { [c.globalAlpha, c.fillStyle] = c.yigin.pop(); };
  c.fillRect = (...a) => c.cagri.push(["fillRect", c.fillStyle, c.globalAlpha, ...a]);
  c.drawImage = (img, ...a) => c.cagri.push(["drawImage", c.globalAlpha, img.no, ...a]);
  return c;
}
const URL_ = n => `https://videos.pexels.com/video-files/${n}/${n}-hd_1280_720_30fps.mp4`;
const gk = (i, id) => ({ sahne_i: i, id, url: URL_(id), w: 1280, h: 720, sure: 12, yazar: "Ad", yazar_url: "https://www.pexels.com/@ad", pexels_url: `https://www.pexels.com/video/${id}/` });
// bpm 120, vurus 8 = 4 sn'lik sahneler
const filmYap = (n, klipli) => ({ bpm: 120, sahneler: Array.from({ length: n }, (_, i) => ({ tur: "ozel", vurus: 8, ...(klipli.includes(i) ? { klip: "ocean waves" } : {}) })) });
const cYap = film => ({ ctx: ctxYap(), film, P: { zemin: "#ffffff" }, w: 1080, h: 1920 });
const seekler = no => log.filter(x => x[0] === "seek" && x[1] === no).map(x => x[2]);
const cizimler = c => c.ctx.cagri.filter(x => x[0] === "drawImage");
let idNo = 9100;
const yeniId = () => ++idNo;

beforeEach(() => {
  KL.kur([], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; }, kirli: null, tuval: tuvalYap });
  log = []; videolar = []; tuvaller = [];
});

test("isit: ilk karede duran (currentTime ≈ hedef, readyState 4) hiç seek edilmemiş video da bir kez seek edilir; ikinci kez edilmez", () => {
  const a = yeniId(), b = yeniId(), film = filmYap(2, [0, 1]);
  KL.kur([gk(0, a), gk(1, b)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0.5);
  const v1 = videolar[1];
  assert.ok(v1, "sıradaki klip açıldı");
  v1.metadata(12); v1.veri(); v1._ct = KL.hedefZaman(0, 12); // tarayıcı ilk kareye kendisi konumlandı, ama hiç seek yok
  KL.klipCiz(c, 0, 2.0); // sahne 1'e 2 sn kaldı (≤ ONCEDEN): ısıtma
  assert.equal(seekler(1).length, 1, "konum aynı olsa da bir kez seek (kare çözülsün)");
  v1.seekBitir();
  KL.klipCiz(c, 0, 3.0);
  assert.equal(seekler(1).length, 1, "ısıtılmış videoya tekrar seek yok");
});

test("sonKareAl: saydam kare yedek sayılmaz; seeking sırasında kendi yedeği yoksa ve önceki sahne klipsizse çizim yok (siyah/saydam kare yok)", () => {
  const a = yeniId(), film = filmYap(2, [1]);
  KL.kur([gk(1, a)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 1);
  const v = videolar[0];
  v.metadata(12); v.veri(); v.bos = true; // Chrome: askıya alınmış/çözülmemiş duran video saydam çizilir
  KL.klipCiz(c, 1, 0.5); // seek → öncesinde saydam kare alınmaya çalışılır
  assert.ok(v.seeking);
  v.readyState = 1;
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 1, 0.53, { perde: "bitmap", acilis: 0 }), false, "boş yedek çizilmez");
  assert.deepEqual(c.ctx.cagri, [], "siyah perde de yok");
});

test("sonKareAl: geçerli yedek varken gelen saydam kare yedeği ezmez; seeking'de geçerli eski kare çizilir", () => {
  const a = yeniId(), film = filmYap(2, [0]);
  KL.kur([gk(0, a)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const v = videolar[0];
  v.metadata(12); v.veri();
  KL.klipCiz(c, 0, 1); v.seekBitir(); // geçerli kare yedeklendi
  v.bos = true;
  KL.klipCiz(c, 0, 2); // saydam kare alınmaya çalışılır, sonra seek
  v.readyState = 1;
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 0, 2.03, { perde: "bitmap" }), true);
  const d = cizimler(c)[0];
  const yedek = tuvaller.find(t => t.no === d[2]);
  assert.ok(yedek && yedek.width !== 8, "yedek tuvalden çizildi");
  assert.equal(yedek.bos, false, "çizilen yedek dolu kare");
});

test("yavaş ağ: seeking değilken readyState < 2 olursa zemin yerine kendi son geçerli karesi çizilir", () => {
  const a = yeniId(), film = filmYap(2, [0]);
  KL.kur([gk(0, a)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const v = videolar[0];
  v.metadata(12); v.veri();
  KL.klipCiz(c, 0, 1); v.seekBitir();
  KL.klipCiz(c, 0, 1.5); v.seekBitir(); // yedek alındı
  v.readyState = 1; v.seeking = false; // veri tamponu boşaldı
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 0, 1.5, { perde: "sade" }), true, "zemine düşmez");
  assert.ok(cizimler(c)[0][2].startsWith("tuval"));
});

test("sahne geçişi: gelen klip kare veremezken önceki sahne klipliyse (onceKlip) önceki videonun son karesi sürer; klipsizden gelişte sürmez", () => {
  const a = yeniId(), b = yeniId(), film = filmYap(3, [0, 1]);
  KL.kur([gk(0, a), gk(1, b)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const [v0, v1] = videolar;
  v0.metadata(12); v0.veri();
  KL.klipCiz(c, 0, 3.0); v0.seekBitir();
  KL.klipCiz(c, 0, 3.5); v0.seekBitir(); // önceki videonun geçerli yedeği
  v1.metadata(12); // gelen video: kare verisi yok
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 1, 0.15, { perde: "bitmap", onceKlip: true }), true, "önceki klibin karesi");
  const d = cizimler(c)[0];
  assert.ok(d[2].startsWith("tuval"));
  assert.equal(d[1], 1, "rampa yok, tam görünür");
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 1, 0.16, { perde: "bitmap", acilis: 0.14 }), false, "onceKlip yokken başka videonun karesi kullanılmaz");
});

test("bırakılan videonun son karesi (sonEkran) onceKlip'te yedek; kur() sıfırlar", () => {
  const a = yeniId(), b = yeniId(), film = filmYap(3, [0, 2]);
  film.sahneler[1].klip = "x"; // sahne 1 klipli ama kaydı yok → klipsiz sayılır; sahne 0 videosu sahne 1 sonunda bırakılır
  KL.kur([gk(0, a), gk(2, b)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const v0 = videolar[0];
  v0.metadata(12); v0.veri();
  KL.klipCiz(c, 0, 2); v0.seekBitir();
  KL.klipCiz(c, 0, 2.5); v0.seekBitir();
  KL.klipCiz(c, 1, 1); // sahne 0 videosu bırakılır
  assert.ok(!KL.durum().video.includes(a), "önceki video bırakıldı");
  const v2 = videolar.find(v => v.src === URL_(b));
  v2.metadata(12);
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 2, 0.1, { onceKlip: true }), true, "bırakılan videonun son karesi");
  KL.kur([gk(0, a), gk(2, b)]);
  const c2 = cYap(film);
  KL.klipCiz(c2, 2, 0.1);
  const v2b = videolar.at(-1);
  v2b.metadata(12);
  c2.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c2, 2, 0.12, { onceKlip: true }), false, "kur() sonrası eski film karesi kullanılmaz");
});

test("parlakOlc: saydam kare ölçülmez (sonra dolu kareyle ölçülür)", () => {
  const a = yeniId(), film = filmYap(1, [0]);
  KL.kur([gk(0, a)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const v = videolar[0];
  v.metadata(12); v.bos = true; v.veri();
  assert.equal(KL.perdeDurum(a).Y, null, "saydam karede Y yazılmadı");
  v.bos = false;
  KL.klipCiz(c, 0, 0);
  assert.equal(Math.round(KL.perdeDurum(a).Y), 150, "dolu karede ölçüldü");
});
