// node --test src/aivideo-f14-4-klip-istemci.test.mjs — F14-4 istemci klip motoru (sites/app.socialmediacorner.co/assets/aivideo-klip.js):
// cover kırpma matematiği, kayıt süzgeci, ≤2 video havuzu + bırakma, önizleme sapma eşiği, dışa aktarma seek → seeked → çizim sırası,
// ping-pong zaman eşlemesi, perde sırası (zemin → klip → perde → bitmap), hata/zaman aşımı dalları (sessizce klipsiz). Sahte video/tuval.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");

let log, videolar;
class SahteVideo {
  constructor(no) { this.no = no; this.readyState = 0; this._ct = 0; this.seeking = false; this.duration = NaN; this.videoWidth = 0; this.videoHeight = 0; this.d = {}; this.attr = {}; this.src = ""; }
  get currentTime() { return this._ct; }
  set currentTime(x) { this._ct = x; this.seeking = true; log.push(["seek", this.no, x]); }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  removeEventListener(a, f) { this.d[a] = (this.d[a] || []).filter(g => g !== f); }
  yay(a) { for (const f of [...(this.d[a] || [])]) f({ type: a }); }
  setAttribute(a, v) { this.attr[a] = v; }
  removeAttribute(a) { if (a === "src") this.src = ""; log.push(["src-bos", this.no]); }
  load() { log.push(["load", this.no]); }
  pause() {}
  metadata(D = 3, w = 1280, h = 720) { this.duration = D; this.videoWidth = w; this.videoHeight = h; this.readyState = 1; this.yay("loadedmetadata"); }
  veri() { this.readyState = 2; this.yay("loadeddata"); }
  seekBitir() { this.seeking = false; this.readyState = Math.max(this.readyState, 2); log.push(["seeked", this.no]); this.yay("seeked"); }
}
function ctxYap() {
  const c = { cagri: [], globalAlpha: 1, fillStyle: "#000", yigin: [] };
  c.save = () => { c.yigin.push([c.globalAlpha, c.fillStyle]); c.cagri.push(["save"]); };
  c.restore = () => { [c.globalAlpha, c.fillStyle] = c.yigin.pop(); c.cagri.push(["restore"]); };
  c.fillRect = (...a) => { c.cagri.push(["fillRect", c.fillStyle, c.globalAlpha, ...a]); log.push(["fill", c.fillStyle]); };
  c.drawImage = (img, ...a) => { c.cagri.push(["drawImage", img, ...a]); log.push(["draw", img.no ?? "bmp"]); };
  return c;
}
const URL = n => `https://videos.pexels.com/video-files/${n}/${n}-hd_1280_720_30fps.mp4`;
const kayit = i => ({ sahne_i: i, id: 1000 + i, url: URL(1000 + i), w: 1280, h: 720, sure: 3, yazar: "Ad " + i, yazar_url: "https://www.pexels.com/@ad" + i, pexels_url: "https://www.pexels.com/video/" + (1000 + i) + "/" });
const filmYap = (n = 6, klipli = [1, 2, 3]) => ({ bpm: 120, sahneler: Array.from({ length: n }, (_, i) => ({ tur: "ozel", vurus: 4, ...(klipli.includes(i) ? { klip: "ocean waves" } : {}) })) });
const cYap = (film, w = 1080, h = 1920) => ({ ctx: ctxYap(), film, P: { zemin: "#101820" }, w, h });

beforeEach(() => {
  log = []; videolar = [];
  KL.kur([], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; }, kirli: null });
});

test("kapak: cover kırpma — ortadan, en-boy korunur, geçersiz ölçü null", () => {
  assert.deepEqual(KL.kapak(1280, 720, 1080, 1920), { sx: 437.5, sy: 0, sw: 405, sh: 720 });
  assert.deepEqual(KL.kapak(720, 1280, 1920, 1080), { sx: 0, sy: 437.5, sw: 720, sh: 405 });
  assert.deepEqual(KL.kapak(1280, 720, 1920, 1080), { sx: 0, sy: 0, sw: 1280, sh: 720 });
  const r = KL.kapak(1280, 720, 1080, 1350); // 4:5
  assert.ok(Math.abs(r.sw / r.sh - 1080 / 1350) < 1e-9 && r.sy === 0 && Math.abs(r.sx * 2 + r.sw - 1280) < 1e-9);
  for (const a of [[0, 720, 1, 1], [1280, 0, 1, 1], [1280, 720, 0, 1], [NaN, 1, 1, 1]]) assert.equal(KL.kapak(...a), null);
});

test("klipZaman: kısa klipte ping-pong, sürekli (sıçrama yok), hedef = +0,001 ve etkin süreyle sınırlı", () => {
  const D = 2.95;
  assert.equal(KL.klipZaman(1, D), 1);
  assert.equal(KL.klipZaman(D, D), D);
  assert.ok(Math.abs(KL.klipZaman(4, D) - (2 * D - 4)) < 1e-9);
  assert.ok(Math.abs(KL.klipZaman(2 * D, D)) < 1e-9);
  assert.ok(Math.abs(KL.klipZaman(7, D) - (7 - 2 * D)) < 1e-9);
  assert.equal(KL.klipZaman(-1, D), 0);
  assert.equal(KL.klipZaman(5, 0), 0);
  let once = KL.klipZaman(0, D);
  for (let k = 1; k <= 600; k++) { const s = KL.klipZaman(k / 30, D); assert.ok(Math.abs(s - once) <= 1 / 30 + 1e-9, "kare " + k); assert.ok(s >= 0 && s <= D); once = s; }
  assert.ok(Math.abs(KL.hedefZaman(1, 3) - 1.001) < 1e-12);
  assert.equal(KL.hedefZaman(2.95, 3), 2.95, "dönüş noktasında etkin süreyi aşmaz");
  assert.ok(KL.hedefZaman(100, 3) <= 2.95);
});

/* F16: sahne 0 (kapak) artık klip alabilir (arka plan sürekliliği; sınır sahne_i ≥ 0). Eski { ...kayit(0) } reddi yerine negatif ve
   kesirli dizin reddedilir; sahne 0 kabulü aivideo-f16-arka.test.mjs'te. ≤3 artık farklı video id sayısıdır (burada her kayıt ayrı id). */
test("kur: yalnız videos.pexels.com https + sonlu id + tamsayı sahne_i ≥ 0, tekrarsız, ≤3; atif", () => {
  const n = KL.kur([
    kayit(1), { ...kayit(2), url: "http://videos.pexels.com/x.mp4" }, { ...kayit(2), url: "https://evil.example/videos.pexels.com/x.mp4" },
    { ...kayit(2), url: "javascript:alert(1)" }, { ...kayit(2), id: NaN }, { ...kayit(-1) }, { ...kayit(1), sahne_i: 1.5 }, { ...kayit(1), id: 5 }, kayit(2), kayit(3), kayit(4), null, "x",
  ]);
  assert.equal(n, 3);
  assert.deepEqual(KL.durum().kayit, [1, 2, 3]);
  assert.deepEqual(KL.atif(2), { sahne_i: 2, yazar: "Ad 2", yazar_url: "https://www.pexels.com/@ad2", pexels_url: "https://www.pexels.com/video/1002/" });
  assert.equal(KL.atif(4), null);
  assert.equal(KL.atiflar().length, 3);
  KL.kur([{ ...kayit(1), yazar_url: "javascript:x", pexels_url: "http://p" }]);
  assert.deepEqual(KL.atif(1), { sahne_i: 1, yazar: "Ad 1", yazar_url: "", pexels_url: "" });
});

test("havuz: en çok 2 video (şimdiki + sıradaki), anonymous + metadata, sahne bitince src boşaltılır + load()", () => {
  const film = filmYap(6, [1, 2, 3]);
  KL.kur([kayit(1), kayit(2), kayit(3)]);
  const c = cYap(film);
  let enCok = 0;
  for (const [i, t] of [[1, 0.6], [1, 1.5], [2, 0.1], [2, 0.6], [3, 0.1], [3, 0.7], [4, 1]]) {
    KL.klipCiz(c, i, t, { perde: "bitmap" });
    enCok = Math.max(enCok, KL.durum().havuz.length);
    assert.ok(KL.durum().havuz.length <= 2);
  }
  assert.equal(enCok, 2);
  assert.equal(videolar.length, 3, "her klip bir kez açılır");
  for (const v of videolar) {
    assert.equal(v.crossOrigin, "anonymous"); assert.equal(v.preload, "auto", "F14-5b: oynayan/ısıtılan klip tam yüklenir (açılışta metadata, f14-5b testi)"); assert.equal(v.muted, true); assert.equal(v.attr.playsinline, "");
  }
  assert.deepEqual(KL.durum().havuz, [], "F14-5b: klipsiz sahne 4'te geçiş payı (0,5 sn) sonrası önceki klip de bırakılır, sıradaki yok");
  // sahne 1, 2 ve 3 bitince bırakıldı: src boş + load()
  for (const no of [0, 1, 2]) { assert.equal(videolar[no].src, ""); assert.ok(log.some(x => x[0] === "load" && x[1] === no)); }
  KL.birak();
  assert.deepEqual(KL.durum().havuz, []);
});

test("havuz: geçişin ilk anında önceki + şimdiki tutulur, sonra önceki bırakılıp sıradaki açılır", () => {
  const film = filmYap(6, [1, 2, 3]);
  KL.kur([kayit(1), kayit(2), kayit(3)]);
  const c = cYap(film);
  KL.klipCiz(c, 1, 1);
  assert.deepEqual(KL.durum().havuz.sort(), [1, 2]);
  KL.klipCiz(c, 2, 0.1);
  assert.deepEqual(KL.durum().havuz.sort(), [1, 2], "geçişte 1 hâlâ tutulur, 3 beklemede");
  KL.klipCiz(c, 2, 0.8);
  assert.deepEqual(KL.durum().havuz.sort(), [2, 3]);
});

test("önizleme: metadata yokken seek/çizim yok; sapma > eşik → tek seek; seeking iken yeni seek yok; eşik içinde seek yok", () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  const c = cYap(film);
  assert.equal(KL.klipCiz(c, 1, 0.5, { perde: "bitmap" }), false);
  assert.equal(log.filter(x => x[0] === "seek").length, 0);
  assert.equal(c.ctx.cagri.length, 0, "çizilmeyen klipte ctx'e dokunulmaz");
  const v = videolar[0];
  v.metadata(3);
  assert.equal(KL.klipCiz(c, 1, 0.5), false, "readyState 1: seek var, kare yok");
  assert.deepEqual(log.filter(x => x[0] === "seek").map(x => x[2]), [0.501]);
  KL.klipCiz(c, 1, 0.6);
  assert.equal(log.filter(x => x[0] === "seek").length, 1, "seeking iken yeni seek yok");
  v.seekBitir();
  assert.equal(KL.klipCiz(c, 1, 0.52), true, "eşik içinde (0,02): seek yok, çizer");
  assert.equal(log.filter(x => x[0] === "seek").length, 1);
  assert.equal(KL.klipCiz(c, 1, 0.6), true, "sapma 0,099 > 0,04 → seek + eldeki kareyi çizer");
  assert.equal(log.filter(x => x[0] === "seek").length, 2);
  const ci = c.ctx.cagri.find(x => x[0] === "drawImage");
  assert.equal(ci[1], v);
  assert.deepEqual(ci.slice(2), [437.5, 0, 405, 720, 0, 0, 1080, 1920]);
  // kirli geri çağrısı seeked/loadeddata'da
  let kirli = 0; KL.ayarla({ kirli: () => kirli++ });
  v.seekBitir(); v.veri();
  assert.equal(kirli, 2);
});

test("perde: bitmap dalında zemin → klip → rgba(0,0,0,0.4) → bitmap; sade dalda P.zemin α 0,75; ctx durumu korunur", () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  const c = cYap(film), ctx = c.ctx;
  KL.klipCiz(c, 1, 0); const v = videolar[0]; v.metadata(3); v.veri();
  // motor bitmap dalının taklidi (birleştirmede eklenecek kanca yerinde)
  ctx.globalAlpha = 1; ctx.fillStyle = c.P.zemin; ctx.fillRect(0, 0, c.w, c.h);
  assert.equal(KL.klipCiz(c, 1, 0, { perde: "bitmap" }), true);
  ctx.drawImage({ no: "bmp" }, 0, 0, c.w, c.h);
  assert.deepEqual(log.filter(x => x[0] === "fill" || x[0] === "draw").map(x => x[1]), ["#101820", 0, "rgba(0,0,0,0.4)", "bmp"]);
  const p = ctx.cagri.filter(x => x[0] === "fillRect")[1];
  assert.equal(p[2], 1);
  assert.deepEqual(p.slice(3), [0, 0, 1080, 1920]);
  assert.equal(ctx.globalAlpha, 1); assert.equal(ctx.fillStyle, "#101820", "restore sonrası çağıranın fillStyle'ı");
  // sade dal
  log.length = 0; ctx.cagri.length = 0;
  ctx.globalAlpha = 1; ctx.fillStyle = "#101820"; ctx.fillRect(0, 0, c.w, c.h);
  assert.equal(KL.klipCiz(c, 1, 0.02, { perde: "sade" }), true);
  const s = ctx.cagri.filter(x => x[0] === "fillRect")[1];
  assert.equal(s[1], "#101820"); assert.equal(s[2], 0.75);
  assert.equal(ctx.globalAlpha, 1);
  assert.deepEqual(ctx.cagri.map(x => x[0]), ["fillRect", "save", "drawImage", "fillRect", "restore"]);
  // perdesiz
  ctx.cagri.length = 0;
  KL.klipCiz(c, 1, 0.02);
  assert.deepEqual(ctx.cagri.map(x => x[0]), ["save", "drawImage", "restore"]);
});

test("dışa aktarma: klipHazir seek → seeked bekler, sonra klipCiz seek etmeden çizer (kare başına sıra)", async () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  const c = cYap(film);
  const motor = { ozelKareler: (f, t) => [{ id: "s1", i: 1, t: t - 2 }] };
  KL.klipCiz(c, 1, 0); const v = videolar[0];
  setTimeout(() => v.metadata(3), 1);
  for (const k of [0, 1, 2, 95]) {
    const t = 2 + k / 30;
    const bek = KL.klipHazir(film, t, { motor, sure: 1000 });
    setTimeout(() => { if (v.seeking) v.seekBitir(); }, 3);
    assert.equal(await bek, 1);
    const once = log.filter(x => x[0] === "seek").length;
    assert.equal(KL.klipCiz(c, 1, t - 2, { perde: "bitmap" }), true);
    assert.equal(log.filter(x => x[0] === "seek").length, once, "çizimde ek seek yok");
  }
  const sira = log.filter(x => ["seek", "seeked", "draw"].includes(x[0])).map(x => x[0]);
  assert.deepEqual(sira, ["seek", "seeked", "draw", "seek", "seeked", "draw", "seek", "seeked", "draw", "seek", "seeked", "draw"]);
  const hedefler = log.filter(x => x[0] === "seek").map(x => x[2]);
  assert.ok(Math.abs(hedefler[3] - (2 * 2.95 - 95 / 30 + 0.001)) < 1e-9, "95. kare ping-pong geri dönüşte");
  // aynı kare ikinci kez: zaten hedefte → seek yok, hemen hazır
  const n = log.filter(x => x[0] === "seek").length;
  assert.equal(await KL.klipHazir(film, 2 + 95 / 30, { motor, sure: 50 }), 1);
  assert.equal(log.filter(x => x[0] === "seek").length, n);
});

test("dışa aktarma: motor yoksa sahneBul yedeği; klipsiz/kapak karesi 0 döner; zaman aşımı reddetmez", async () => {
  const film = filmYap(4, [1]); // bpm 120, vurus 4 → sahne 2 sn
  KL.kur([kayit(1)]);
  assert.equal(await KL.klipHazir(film, 0.5, { sure: 20 }), 0, "sahne 0 (kapak) klipsiz");
  const bas = Date.now();
  assert.equal(await KL.klipHazir(film, 2.5, { sure: 20 }), 0, "video hiç yüklenmedi → zaman aşımı, 0");
  assert.ok(Date.now() - bas < 1000);
  assert.deepEqual(KL.durum().havuz, [1]);
});

test("hata dalı: error olayı → bozuk, bir daha açılmaz, klipCiz false + ctx'e dokunmaz; klipHazir 0", async () => {
  const film = filmYap(4, [1, 2]);
  KL.kur([kayit(1), kayit(2)]);
  const c = cYap(film);
  KL.klipCiz(c, 1, 0);
  const v = videolar[0];
  const bek = KL.klipHazir(film, 2.1, { sure: 500 });
  v.yay("error");
  assert.equal(await bek, 0);
  assert.deepEqual(KL.durum().bozuk, [1]);
  assert.equal(v.src, "", "bozuk video bırakıldı");
  const once = videolar.length;
  assert.equal(KL.klipCiz(c, 1, 0.5, { perde: "bitmap" }), false);
  assert.equal(c.ctx.cagri.length, 0);
  assert.equal(videolar.filter(x => x.src === URL(1001)).length, 0);
  assert.ok(videolar.length <= once + 1, "yalnız sıradaki (2) açılabilir");
});

test("hata dalı: oluşturucu fırlatır / drawImage fırlatır / film sahnesinde klip sorgusu yok → false, asla fırlatmaz", () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)], { olustur: () => { throw new Error("yok"); } });
  const c = cYap(film);
  assert.equal(KL.klipCiz(c, 1, 0), false);
  assert.deepEqual(KL.durum().bozuk, [1]);
  KL.kur([kayit(1)], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; } });
  KL.klipCiz(c, 1, 0); videolar.at(-1).metadata(3); videolar.at(-1).veri();
  c.ctx.drawImage = () => { throw new Error("bozuk kare"); };
  assert.equal(KL.klipCiz(c, 1, 0), false);
  assert.deepEqual(c.ctx.cagri.map(x => x[0]), ["save", "restore"], "fırlatmada da restore");
  const f2 = filmYap(4, []);
  assert.equal(KL.klipCiz(cYap(f2), 1, 0), false, "sahne klip sorgusu taşımıyorsa kayıt olsa da çizilmez");
  assert.equal(KL.klipCiz(null, 1, 0), false);
  assert.equal(KL.klipCiz({ ...cYap(film), ctx: null }, 1, 0), false);
  KL.ayarla({ olustur: null, belge: null });
  KL.kur([kayit(1)]);
  assert.equal(KL.klipCiz(cYap(film), 1, 0), false, "Node'da document yok → sessizce klipsiz");
});

test("kur yeniden çağrılınca eski videolar bırakılır; modül dondurulmuş", () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  KL.klipCiz(cYap(film), 1, 0);
  assert.equal(KL.durum().havuz.length, 1);
  KL.kur([]);
  // F16: durum() havuzdaki video id'lerini de verir (video alanı; havuz id ile anahtarlı, sahneler aynı öğeyi paylaşabilir)
  assert.deepEqual(KL.durum(), { kayit: [], havuz: [], bozuk: [], video: [] });
  assert.equal(videolar[0].src, "");
  assert.ok(Object.isFrozen(KL));
});

test("F14 inceleme 3: aynı klip 2 kez zaman aşımına düşerse bozuk sayılır, bırakılır; sonraki kareler hiç beklemez", async () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  assert.equal(KL.ZAMAN_ASIMI, 2);
  assert.equal(await KL.klipHazir(film, 2.5, { sure: 20 }), 0);
  assert.deepEqual(KL.durum().bozuk, [], "tek zaman aşımı bozuk saymaz (yavaş ilk yükleme)");
  assert.equal(await KL.klipHazir(film, 2.6, { sure: 20 }), 0);
  assert.deepEqual(KL.durum().bozuk, [1], "ikinci zaman aşımı → bozuk");
  assert.deepEqual(KL.durum().havuz, [], "bozuk video bırakıldı");
  assert.equal(videolar[0].src, "");
  const bas = Date.now();
  for (let k = 0; k < 30; k++) assert.equal(await KL.klipHazir(film, 2.7 + k / 30, { sure: 5000 }), 0);
  assert.ok(Date.now() - bas < 500, "bozuk klipte kare başına bekleme yok (900 kare × 4 sn olmaz)");
  assert.equal(KL.klipCiz(cYap(film), 1, 0.5, { perde: "bitmap" }), false);
  KL.kur([kayit(1)]);
  assert.deepEqual(KL.durum().bozuk, [], "yeni kur sayaçları sıfırlar");
});

test("F14-6 kilit: dışa aktarma sürerken önizlemenin klipCiz'i havuza dokunmaz (canlı teşhis: sahne 6 önizlemesi klipleri serbest bırakıyordu)", async () => {
  const film = filmYap(8, [1, 2, 3]); // bpm 120 → sahne 2 sn
  KL.kur([kayit(1), kayit(2), kayit(3)]);
  const c = cYap(film);
  const motor = { ozelKareler: (f, t) => [{ id: "s1", i: 1, t: t - 2 }] };
  // kilitsiz eski davranış: önizleme sahne 6'da çizince havuz boşalır (dışa aktarmanın sahne 1 videosu serbest)
  assert.equal(await KL.klipHazir(film, 2.1, { motor, sure: 20 }), 0);
  assert.ok(KL.durum().havuz.includes(1));
  KL.klipCiz(c, 6, 0.5);
  assert.deepEqual(KL.durum().havuz, [], "kilitsiz önizleme havuzu boşaltır (hata kaynağı)");
  // kilitli: önizleme çağrısı false, duzenle/seek yok; dışa aktarmanın videosu yerinde kalır
  KL.kur([kayit(1), kayit(2), kayit(3)]); log.length = 0; videolar.length = 0;
  assert.equal(KL.disaMi(), false);
  assert.equal(KL.disaBasla(), 1);
  assert.equal(KL.disaMi(), true);
  try {
    const bek = KL.klipHazir(film, 2.1, { motor, sure: 1000 });
    const v = videolar[0];
    v.metadata(3);
    for (let k = 0; k < 50; k++) assert.equal(KL.klipCiz(c, 6, 0.5 + k / 30), false, "önizleme kilitte çizmez");
    assert.deepEqual(KL.durum().havuz, [1, 2], "dışa aktarmanın videoları serbest bırakılmadı");
    assert.ok(!log.some(x => x[0] === "src-bos"), "hiç serbest bırakma yok");
    if (v.seeking) v.seekBitir();
    assert.equal(await bek, 1);
    // dışa aktarmanın kendi çizimi disaCiz içinde çalışır
    assert.equal(KL.disaCiz(() => KL.klipCiz(c, 1, 0.1, { perde: "bitmap" })), true);
    assert.equal(KL.klipCiz(c, 1, 0.1), false, "disaCiz dışında yine kilitli");
  } finally { assert.equal(KL.disaBitir(), 0); }
  assert.equal(KL.disaMi(), false);
  assert.equal(KL.klipCiz(c, 1, 0.1), true, "kilit kalkınca önizleme yine çizer");
});

test("F14-6 kilit: kirli kilitte susar, kilit kalkınca bir kez çağrılır; sayaç iç içe, alttan taşmaz; disaCiz fırlatsa da izin geri alınır", () => {
  const film = filmYap(4, [1]);
  const cagri = [];
  KL.kur([kayit(1)], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; }, kirli: i => cagri.push(i) });
  const c = cYap(film);
  KL.klipCiz(c, 1, 0); const v = videolar[0];
  v.metadata(3); v.veri();
  assert.deepEqual(cagri, [1], "kilitsiz kirli çalışır");
  KL.disaBasla(); KL.disaBasla();
  v.seekBitir(); v.veri();
  assert.deepEqual(cagri, [1], "kilitte kirli yok");
  assert.equal(KL.disaBitir(), 1);
  assert.deepEqual(cagri, [1], "iç içe: dış kilit sürerken yine yok");
  assert.equal(KL.disaBitir(), 0);
  assert.deepEqual(cagri, [1, -1], "son kilit kalkınca bir kez tazele");
  assert.equal(KL.disaBitir(), 0, "alttan taşmaz");
  assert.deepEqual(cagri, [1, -1]);
  KL.disaBasla();
  assert.throws(() => KL.disaCiz(() => { throw new Error("x"); }), /x/);
  assert.equal(KL.klipCiz(c, 1, 0.1), false, "fırlatan disaCiz sonrası izin kalmadı");
  assert.equal(KL.disaCiz(() => KL.disaCiz(() => 7)), 7, "iç içe disaCiz");
  assert.equal(KL.klipCiz(c, 1, 0.1), false);
  KL.disaBitir();
  assert.equal(KL.disaMi(), false);
});

test("F14-6 inceleme: kilitte kur ertelenir (aktarmanın videoları kalır), son istek kilit kalkınca uygulanır, sonra kirli", async () => {
  const film = filmYap(8, [1, 2, 3]);
  const cagri = [];
  const olustur = () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; };
  KL.kur([kayit(1), kayit(2)], { olustur, kirli: i => cagri.push([i, KL.durum().kayit.join(",")]) });
  const motor = { ozelKareler: (f, t) => [{ id: "s1", i: 1, t: t - 2 }] };
  KL.disaBasla();
  const bek = KL.klipHazir(film, 2.1, { motor, sure: 1000 });
  videolar[0].metadata(3);
  log.length = 0;
  assert.equal(KL.kur([kayit(3)]), 2, "kilitte kur eski kayıt sayısını döndürür");
  assert.equal(KL.kur([kayit(5)], { olustur, kirli: i => cagri.push([i, KL.durum().kayit.join(",")]) }), 2);
  assert.deepEqual(KL.durum().kayit, [1, 2], "kayıt yeniden kurulmadı");
  assert.ok(KL.durum().havuz.includes(1), "aktarmanın videosu yerinde");
  assert.ok(!log.some(x => x[0] === "src-bos"), "hiç serbest bırakma yok");
  if (videolar[0].seeking) videolar[0].seekBitir();
  assert.equal(await bek, 1);
  assert.equal(KL.disaBitir(), 0);
  assert.deepEqual(KL.durum().kayit, [5], "son bekleyen kur uygulandı");
  assert.deepEqual(KL.durum().havuz, [], "eski videolar kilit kalkınca bırakıldı");
  assert.deepEqual(cagri.at(-1), [-1, "5"], "kirli yeni kayıtla bir kez");
  // kur([], {kirli:null}) kilitte: kilit kalkınca temizlenir, kirli çağrılmaz
  cagri.length = 0;
  KL.disaBasla(); KL.kur([], { kirli: null }); assert.deepEqual(KL.durum().kayit, [5]);
  KL.disaBitir();
  assert.deepEqual(KL.durum().kayit, []);
  assert.deepEqual(cagri, []);
  // kilitsiz kur hemen uygulanır
  KL.kur([kayit(2)]); assert.deepEqual(KL.durum().kayit, [2]);
});

test("F14-6 inceleme: video başka çağrıyla bırakılınca zaman aşımı sayılmaz; başarı sayacı sıfırlar (iki ayrı yavaşlık bozuk saymaz)", async () => {
  const film = filmYap(4, [1]);
  const motor = { ozelKareler: (f, t) => [{ id: "s1", i: 1, t: t - 2 }] };
  KL.kur([kayit(1)]);
  for (let k = 0; k < 3; k++) {
    const bek = KL.klipHazir(film, 2.1, { motor, sure: 20 });
    KL.birak(); // ör. kapak/önizleme videoyu bıraktı: klibin suçu değil
    assert.equal(await bek, 0);
  }
  assert.deepEqual(KL.durum().bozuk, [], "bırakılan videonun zaman aşımı sayılmadı");
  // bir zaman aşımı → başarı → bir zaman aşımı: bozuk değil
  assert.equal(await KL.klipHazir(film, 2.2, { motor, sure: 20 }), 0);
  const v = videolar.at(-1);
  const bek = KL.klipHazir(film, 2.3, { motor, sure: 1000 });
  v.metadata(3);
  if (v.seeking) v.seekBitir();
  assert.equal(await bek, 1);
  assert.equal(await KL.klipHazir(film, 3.9, { motor, sure: 20 }), 0);
  assert.deepEqual(KL.durum().bozuk, [], "başarı sayacı sıfırladı");
  assert.equal(await KL.klipHazir(film, 3.95, { motor, sure: 20 }), 0);
  assert.deepEqual(KL.durum().bozuk, [1], "art arda iki zaman aşımı yine bozuk");
});
