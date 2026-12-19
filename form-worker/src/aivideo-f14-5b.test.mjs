// node --test src/aivideo-f14-5b.test.mjs — F14-5b deneme videosu iyileştirmeleri:
// (1) klip ön yükleme: sıradaki klipli sahne, önceki (klipsiz kapak dahil) sahne oynarken açılır; başına ≤ ONCEDEN sn kalınca
//     preload auto + ilk kareye seek (ısıtma); havuz yine ≤ 2; dışa aktarmada klipHazir klipsiz karede de önden açar.
// (2) siyahtan açılış: klip katmanı sahnenin ilk ACILIS sn'sinde siyahtan açılır (yalnız klip katmanı; sonda solma yok); motor
//     acilis'i notr geçişin ilk görünen karesine (⌈(N−1)/2⌉/fps) koyar; modül kayıtsızken kare bayt bayt aynı.
// (3) YARK istemi yk3 (inceleme): metin kartı dolgusu bg (metin fg) ya da vurgu (metin vurguUstu), en az biri vurgu + sona dek hareket;
//     YAR3 aynı; sahteKodKlip vurgu dolgulu metin kartı çizer.
// (4) Pexels: insansız adaylarda ekran/klavye kısa adlı klip sona (eleme yok; kişi/iddia kuralı aynı).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const req = createRequire(import.meta.url);
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
const SI = await import("./aivideo-sahne-istem.js");
const { denetleOnar, klipDenetle } = await import("./aivideo-sahne-kontrol.js");
const { klipEsle, klipEkran, klipKisi, klipOut } = await import("./aivideo-klip.js");

const h16 = x => createHash("sha256").update(x).digest("hex").slice(0, 16);

/* ---------- istemci düzeneği (f14-4 ile aynı sahte video; ctx drawImage anındaki globalAlpha'yı da kaydeder) ---------- */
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
  seekBitir() { this.seeking = false; this.readyState = Math.max(this.readyState, 2); log.push(["seeked", this.no]); this.yay("seeked"); }
}
function ctxYap() {
  const c = { cagri: [], globalAlpha: 1, fillStyle: "#123456", yigin: [] };
  c.save = () => { c.yigin.push([c.globalAlpha, c.fillStyle]); c.cagri.push(["save"]); };
  c.restore = () => { [c.globalAlpha, c.fillStyle] = c.yigin.pop(); c.cagri.push(["restore"]); };
  c.fillRect = (...a) => c.cagri.push(["fillRect", c.fillStyle, c.globalAlpha, ...a]);
  c.drawImage = (img, ...a) => c.cagri.push(["drawImage", c.globalAlpha, img.no ?? "bmp", ...a]);
  return c;
}
const URL_ = n => `https://videos.pexels.com/video-files/${n}/${n}-hd_1280_720_30fps.mp4`;
const kayit = i => ({ sahne_i: i, id: 1000 + i, url: URL_(1000 + i), w: 1280, h: 720, sure: 3, yazar: "Ad " + i, yazar_url: "https://www.pexels.com/@ad" + i, pexels_url: "https://www.pexels.com/video/" + (1000 + i) + "/" });
// bpm 120: vurus 4 = 2 sn, vurus 8 = 4 sn
const filmYap = (n, klipli, vurus = 8) => ({ bpm: 120, sahneler: Array.from({ length: n }, (_, i) => ({ tur: "ozel", vurus, ...(klipli.includes(i) ? { klip: "ocean waves" } : {}) })) });
const cYap = film => ({ ctx: ctxYap(), film, P: { zemin: "#101820" }, w: 1080, h: 1920 });
const seekler = no => log.filter(x => x[0] === "seek" && x[1] === no);

beforeEach(() => {
  KL.kur([], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; }, kirli: null });
  log = []; videolar = [];  // önceki testin videoları kur() içinde bırakılır; günlük ondan sonra sıfırlanır
});

/* ---------- (1) ön yükleme ---------- */
test("ön yükleme: klipsiz kapakta sıradaki klip açılır; ONCEDEN dışında metadata + seek yok, içinde preload auto + ilk kareye tek seek", () => {
  assert.equal(KL.ONCEDEN, 2.5);
  assert.ok(KL.ONCEDEN >= 2, "en az 2 sn önce");
  const film = filmYap(4, [1]);  // sahne 0 kapak 4 sn klipsiz, sahne 1 klipli
  KL.kur([kayit(1)]);
  const c = cYap(film);
  assert.equal(KL.klipCiz(c, 0, 1.0), false, "klipsiz sahne çizilmez");
  assert.deepEqual(c.ctx.cagri, [], "klipsiz sahnede ctx'e dokunulmaz");
  assert.deepEqual(KL.durum().havuz, [1], "sıradaki klip kapakta açıldı");
  const v = videolar[0];
  assert.equal(v.src, URL_(1001));
  assert.equal(v.preload, "metadata", "başına 3 sn var (> ONCEDEN): yalnız metadata");
  // ONCEDEN içinde ama metadata yok: preload auto, seek yok
  KL.klipCiz(c, 0, 1.6);
  assert.equal(v.preload, "auto");
  assert.deepEqual(seekler(0), []);
  v.metadata(3);
  KL.klipCiz(c, 0, 1.7);
  assert.equal(seekler(0).length, 1, "metadata sonrası ilk kareye tek seek");
  assert.ok(Math.abs(seekler(0)[0][2] - KL.hedefZaman(0, 3)) < 1e-12 && Math.abs(seekler(0)[0][2] - 0.001) < 1e-12);
  KL.klipCiz(c, 0, 1.8);
  assert.equal(seekler(0).length, 1, "seeking iken yeni seek yok");
  v.seekBitir();
  KL.klipCiz(c, 0, 3.9);
  assert.equal(seekler(0).length, 1, "ilk karede duruyor: tekrar seek yok");
  assert.deepEqual(c.ctx.cagri, [], "kapak boyunca hiç çizim yok");
  // sahne 1 başlar: ısıtılmış klip yeniden seek yapmadan ilk karede çizilir
  const c2 = cYap(film);
  assert.equal(KL.klipCiz(c2, 1, 0, { perde: "bitmap" }), true);
  assert.equal(seekler(0).length, 1, "ilk karede seek bekleme yok");
  assert.equal(c2.ctx.cagri.filter(x => x[0] === "drawImage").length, 1);
});

test("ön yükleme: 4 sn'lik sahnelerde her klip başlangıcından ≥ 2 sn önce ısıtılır; tüm karelerde havuz ≤ 2, her klip bir kez açılır", () => {
  const film = filmYap(6, [1, 2, 3]), fps = 30, K = S.sahneKareleri(film, fps), son = K[K.length - 1];
  KL.kur([kayit(1), kayit(2), kayit(3)], {
    olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); queueMicrotask(() => {}); return v; },
  });
  const c = { ...cYap(film), fps, K };
  const ilkSeek = new Map(), enCok = { n: 0 };
  const toplam = son.bas + son.kare;
  for (let k = 0; k < toplam; k++) {
    const t = k / fps, b = S.sahneBul(film, t, fps);
    for (const v of videolar) { if (v.src && v.readyState === 0) v.metadata(3); }  // src verilen video bir karede metadata alır
    KL.klipCiz(c, b.i, b.yerel, { perde: "bitmap", acilis: 0 });
    for (const v of videolar) if (v.seeking) { if (!ilkSeek.has(v.no)) ilkSeek.set(v.no, t); v.seekBitir(); }
    enCok.n = Math.max(enCok.n, KL.durum().havuz.length);
    assert.ok(KL.durum().havuz.length <= KL.AZAMI_VIDEO, "kare " + k);
  }
  assert.equal(enCok.n, 2);
  assert.equal(videolar.length, 3, "her klip bir kez açılır");
  for (const [no, j] of [[0, 1], [1, 2], [2, 3]]) {
    const bas = K[j].bas / fps;
    assert.ok(ilkSeek.has(no), "klip " + j + " ısıtıldı");
    assert.ok(bas - ilkSeek.get(no) >= 2 - 1e-9, `sahne ${j} (${bas} sn) klibi ${ilkSeek.get(no)} sn'de ısıtıldı`);
    assert.equal(videolar[no].preload, "auto");
  }
  assert.deepEqual(KL.durum().havuz, [], "son sahne klipsiz: geçiş payından sonra hepsi bırakıldı");
});

test("klipHazir: klipsiz karede (kapak) sıradaki klibi önden açar/ısıtır, beklemez ve 0 döner; kayıt boşken hiçbir şey açılmaz", async () => {
  const film = filmYap(4, [1]);
  assert.equal(await KL.klipHazir(film, 1.0, {}), 0, "kayıt yok");
  assert.equal(videolar.length, 0);
  KL.kur([kayit(1)]);
  assert.equal(await KL.klipHazir(film, 1.0, {}), 0);
  assert.deepEqual(KL.durum().havuz, [1]);
  assert.equal(videolar[0].preload, "metadata");
  videolar[0].metadata(3);
  assert.equal(await KL.klipHazir(film, 1.6, {}), 0, "ONCEDEN içinde de beklenmez");
  assert.equal(videolar[0].preload, "auto");
  assert.equal(seekler(0).length, 1);
});

test("kayıt boşken: klipCiz ctx'e ve olustur'a dokunmaz (opt.acilis olsa da)", () => {
  const film = filmYap(4, [1, 2]);
  const c = cYap(film);
  for (const [i, t] of [[0, 0], [1, 0], [1, 0.1], [2, 1]]) assert.equal(KL.klipCiz(c, i, t, { perde: "sade", acilis: 0 }), false);
  assert.deepEqual(c.ctx.cagri, []);
  assert.equal(videolar.length, 0);
  assert.deepEqual(log, []);
});

/* ---------- (1b) inceleme: geçişte geri seek yok, dışa aktarmada çalkalanma yok, iOS öznitelikleri, K önbelleği ---------- */
// src atamalarını sayan sahte video (removeAttribute('src') boş atama sayılmaz)
class SayanVideo extends SahteVideo {
  get src() { return this._src; }
  set src(x) { this._src = x; if (x) this.srcSay = (this.srcSay || 0) + 1; }
}
const sayanKur = liste => KL.kur(liste, { olustur: () => { const v = new SayanVideo(videolar.length); videolar.push(v); return v; } });
// gecis 'whip' → yaratıcı kipte notr geçiş (GECIS_NOTR.kare = 8 kare); kapak hariç her sahne geçişli
const gecisliFilm = (n, klipli) => { const f = filmYap(n, klipli); f.sahneler.forEach((s, i) => { if (i) s.gecis = "whip"; }); return f; };
/* disaKare: aivideo-disa.js sırası — await klipHazir (motor.ozelKareler), sonra motor.ciz'in klip kancası: zemin geçişinde
   p = (gk+1)/(N+1) < 0,5 iken önceki sahne SON anında, değilse gelen sahne yerel anında çizilir. */
async function disaKare(film, c, k) {
  const fps = c.fps, t = k / fps, b = S.sahneBul(film, t, fps, c.K);
  const bek = KL.klipHazir(film, t, { fps, motor: M, sure: 1000 });
  for (let r = 0; r < 4; r++) {
    for (const v of videolar) { if (v.src && v.readyState === 0) v.metadata(3); if (v.seeking) v.seekBitir(); }
    await new Promise(coz => setImmediate(coz));
  }
  await bek;
  const N = b.i > 0 ? M.gecisKare(film.sahneler, b.i, true) : 0, gk = b.kare - c.K[b.i].bas;
  if (b.i > 0 && gk < N && (gk + 1) / (N + 1) < 0.5) KL.klipCiz(c, b.i - 1, c.K[b.i - 1].kare / fps, { perde: "bitmap" });
  else KL.klipCiz(c, b.i, b.yerel, { perde: "bitmap" });
  for (const v of videolar) if (v.seeking) v.seekBitir();
}

test("inceleme: geçişin p < 0,5 karelerinde önceki sahne çizilirken gelen klibin currentTime'ı geri gitmez (isit yalnız konumlanmamış videoda)", async () => {
  const film = gecisliFilm(4, [1, 2]), fps = 30, K = S.sahneKareleri(film, fps);
  sayanKur([kayit(1), kayit(2)]);
  const c = { ...cYap(film), fps, K };
  for (let k = K[2].bas - 15; k < K[2].bas + 20; k++) await disaKare(film, c, k);
  const v2 = videolar.find(v => v.src === URL_(1002));
  assert.ok(v2, "sahne 2 klibi açık");
  const s = seekler(v2.no).map(x => x[2]);
  assert.ok(s.length >= 10, "gelen klip kare kare konumlandı: " + s.length);
  for (let j = 1; j < s.length; j++) assert.ok(s[j] >= s[j - 1] - 1e-12, `seek ${j}: ${s[j - 1]} → ${s[j]} geri gitti`);
});

test("inceleme: dışa aktarmada klipsiz → klipli → klipli dizisinde havuz çalkalanmaz — her video için src en çok bir kez, her klip bir kez açılır", async () => {
  const film = gecisliFilm(5, [2, 3]), fps = 30, K = S.sahneKareleri(film, fps), son = K[K.length - 1];
  sayanKur([kayit(2), kayit(3)]);
  const c = { ...cYap(film), fps, K };
  for (let k = 0; k < son.bas + son.kare; k++) {
    await disaKare(film, c, k);
    assert.ok(KL.durum().havuz.length <= KL.AZAMI_VIDEO, "kare " + k);
  }
  assert.equal(videolar.length, 2, "iki klip, iki video");
  for (const v of videolar) assert.equal(v.srcSay, 1, "video " + v.no + " src sayısı");
  // önizleme sırası da aynı: klipsiz sahnenin son anı ile gelen sahnenin ilk anı aynı kümeyi ister
  sayanKur([kayit(2), kayit(3)]);
  videolar = [];
  const c2 = { ...cYap(film), fps, K };
  for (let k = K[1].bas; k < K[3].bas; k++) {
    const b = S.sahneBul(film, k / fps, fps, K), gk = b.kare - K[b.i].bas, N = M.gecisKare(film.sahneler, b.i, true);
    if (gk < N && (gk + 1) / (N + 1) < 0.5) KL.klipCiz(c2, b.i - 1, K[b.i - 1].kare / fps);
    else KL.klipCiz(c2, b.i, b.yerel);
  }
  assert.equal(videolar.length, 2);
  for (const v of videolar) assert.equal(v.srcSay, 1);
});

test("inceleme (iOS Safari): video muted + playsinline özniteliği taşır; ısıtmada readyState 0 iken load() bir kez çağrılır", () => {
  const film = filmYap(4, [1]);
  KL.kur([kayit(1)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 1.0);
  const v = videolar[0];
  assert.equal(v.muted, true);
  assert.equal(v.attr.muted, "");
  assert.equal(v.attr.playsinline, "");
  assert.deepEqual(log.filter(x => x[0] === "load"), [], "ONCEDEN dışında load yok");
  KL.klipCiz(c, 0, 1.6);
  KL.klipCiz(c, 0, 1.7);
  KL.klipCiz(c, 0, 1.8);
  assert.deepEqual(log.filter(x => x[0] === "load"), [["load", 0]], "readyState 0: tek load()");
  v.metadata(3);
  KL.klipCiz(c, 0, 1.9);
  assert.equal(seekler(0).length, 1, "metadata gelince ilk kareye tek seek");
});

test("inceleme: klipHazir ve kalanSure sahne karelerini film + fps başına bir kez hesaplar (vuruş değişince yeniden)", async () => {
  const film = filmYap(4, [2]), asil = S.sahneKareleri;
  let n = 0;
  S.sahneKareleri = (...a) => { n++; return asil(...a); };
  try {
    KL.kur([kayit(2)]);
    for (let k = 0; k < 60; k++) await KL.klipHazir(film, 3 + k / 30, { fps: 30, sure: 20 });
    assert.equal(n, 1, "60 klipsiz karede tek hesap");
    film.sahneler[0].vurus = 4;
    await KL.klipHazir(film, 0.5, { fps: 30, sure: 20 });
    assert.equal(n, 2, "vuruş değişti → yeniden hesap");
  } finally { S.sahneKareleri = asil; }
});

/* ---------- (2) siyahtan açılış ---------- */
function hazirKlip(film, i) {
  KL.kur([kayit(i)]);
  KL.klipCiz(cYap(film), i, 0);
  const v = videolar[videolar.length - 1];
  v.metadata(3); KL.klipCiz(cYap(film), i, 0); v.seekBitir();
  return v;
}
function kareAl(film, i, t, opt) {
  const c = cYap(film);
  const r = KL.klipCiz(c, i, t, opt);
  for (const v of videolar) if (v.seeking) v.seekBitir();
  const d = c.ctx.cagri.findIndex(x => x[0] === "drawImage");
  return { r, c, d, alfa: d >= 0 ? c.ctx.cagri[d][1] : null, siyah: c.ctx.cagri.slice(0, Math.max(0, d)).filter(x => x[0] === "fillRect" && (x[1] === "#000" || x[1] === "#101820")) };
  // F16: açılışın altındaki dolgu siyah değil sahne zemini (c.Z || c.P.zemin; cYap P.zemin "#101820"): "siyah" burada klip katmanının
  // altındaki tam kare dolgudur, ikisi de sayılır (renk ayrıca denetlenir)
}

test("açılış: acilis=0 → t=0 alfa 0 + altında siyah; ACILIS/2 → 0,5; ≥ ACILIS → 1 ve siyah yok; sonda solma yok; ctx durumu geri gelir", () => {
  assert.equal(KL.ACILIS, 0.25);
  const film = filmYap(3, [1], 4);
  hazirKlip(film, 1);
  let k = kareAl(film, 1, 0, { perde: "bitmap", acilis: 0 });
  assert.equal(k.r, true);
  assert.equal(k.alfa, 0);
  assert.equal(k.siyah.length, 1, "klip katmanının altında tam kare dolgu");
  assert.equal(k.siyah[0][1], "#101820", "F16: dolgu siyah değil sahne zemini (P.zemin)");
  assert.deepEqual(k.siyah[0].slice(2), [1, 0, 0, 1080, 1920], "dolgu tam opak, tam kare");
  k = kareAl(film, 1, 0.125, { perde: "bitmap", acilis: 0 });
  assert.ok(Math.abs(k.alfa - 0.5) < 1e-9, String(k.alfa));
  for (const t of [0.25, 0.5, 1.0, 1.9, 1.99]) {
    k = kareAl(film, 1, t, { perde: "bitmap", acilis: 0 });
    assert.equal(k.alfa, 1, "t=" + t);
    assert.equal(k.siyah.length, 0, "t=" + t + " siyah yok");
  }
  // perde rampadan etkilenmez (tam alfa), restore sonrası ctx eski hâlinde
  k = kareAl(film, 1, 0.05, { perde: "bitmap", acilis: 0 });
  const perde = k.c.ctx.cagri.slice(k.d + 1).find(x => x[0] === "fillRect");
  assert.deepEqual(perde.slice(1, 3), [KL.PERDE_BITMAP, 1]);
  assert.equal(k.c.ctx.globalAlpha, 1);
  assert.equal(k.c.ctx.fillStyle, "#123456");
  assert.deepEqual(k.c.ctx.cagri.at(-1), ["restore"]);
});

test("açılış: acilis = 4/30 (notr geçişin ilk görünen karesi) → o karede 0, 8 karede doğrusal 1'e; öncesi 0; opt.acilis yoksa rampa yok", () => {
  const film = filmYap(3, [1], 4), a = 4 / 30;
  hazirKlip(film, 1);
  assert.equal(kareAl(film, 1, 0, { acilis: a }).alfa, 0, "rampadan önce (geçişin örtülü karesi) 0");
  const alfa = [];
  for (let f = 0; f <= 8; f++) alfa.push(kareAl(film, 1, a + f / 30, { perde: "sade", acilis: a }).alfa);
  assert.equal(alfa[0], 0);
  for (let f = 1; f < alfa.length; f++) assert.ok(alfa[f] > alfa[f - 1] || alfa[f] === 1, "artan: " + alfa);
  assert.ok(alfa[7] < 1 && alfa[8] === 1, "≈ 8 kare (0,25 sn): " + alfa);
  assert.ok(Math.abs(kareAl(film, 1, a + 0.125, { acilis: a }).alfa - 0.5) < 1e-9);
  // eski çağrı biçimi (acilis yok) → f14-4 davranışı: siyah yok, alfa 1
  for (const opt of [undefined, {}, { perde: "bitmap" }, { acilis: NaN }, { acilis: "0" }]) {
    const k = kareAl(film, 1, 0, opt);
    assert.equal(k.alfa, 1, JSON.stringify(opt));
    assert.equal(k.siyah.length, 0, JSON.stringify(opt));
  }
});

/* ---------- motor: acilis değeri + modül kayıtsızken bayt bayt aynı ---------- */
function kayitCtx(w, h) {
  const log = [], durum = { globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", font: "", lineWidth: 1, textAlign: "left", textBaseline: "alphabetic", globalCompositeOperation: "source-over", filter: "none", lineCap: "butt", lineJoin: "miter", shadowBlur: 0, shadowColor: "transparent", letterSpacing: "0px", imageSmoothingEnabled: true, imageSmoothingQuality: "low", lineDashOffset: 0, miterLimit: 10, shadowOffsetX: 0, shadowOffsetY: 0, direction: "ltr", fontKerning: "auto" };
  const grad = () => ({ addColorStop(o, c) { log.push(["stop", o, c]); } });
  return new Proxy({ canvas: { width: w, height: h }, log }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k in durum) return durum[k];
      if (k === "measureText") return s => ({ width: String(s).length * 50, actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 10 });
      if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createConicGradient") return (...a) => { log.push([k, ...a]); return grad(); };
      if (k === "createPattern") return () => null;
      if (k === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (k === "getLineDash") return () => [];
      if (typeof k === "symbol" || k === "then") return undefined;
      return (...a) => { log.push([k, ...a.map(x => (x && typeof x === "object" ? "obj" : x))]); };
    },
    set(t, k, v) { durum[k] = v; log.push(["=" + String(k), v]); return true; },
  });
}
function yaraticiFilm() {
  const r = S.sablonUret("rakamla-anlat", {}, { dil: "tr", sure: 30, tarz: "retro" });
  assert.ok(r.ok);
  const f = r.film;
  f.sahneler = f.sahneler.map((s, i) => ({ ...s, tur: "ozel", ozel: { teknik: "abc", yedek_tur: s.tur, kod_id: "k" + i } }));
  return f;
}
const globalKlip = fn => {
  const eski = globalThis.SmcAvKlip;
  try { return fn(); } finally { if (eski === undefined) delete globalThis.SmcAvKlip; else globalThis.SmcAvKlip = eski; }
};

test("motor: acilis = ⌈(N−1)/2⌉/fps (notr geçişli sahnede 4/30, ilk görünen karede yt = acilis); sahne 0 ve kesmede 0", () => {
  const f = yaraticiFilm(), fps = 30, K = S.sahneKareleri(f, fps);
  globalKlip(() => {
    const cagri = [];
    globalThis.SmcAvKlip = { klipCiz: (c, i, yt, o) => { cagri.push({ i, yt, acilis: o && o.acilis, perde: o && o.perde }); return false; } };
    let gecisli = 0;
    for (let i = 0; i < f.sahneler.length; i++) {
      const N = M.gecisKare(f.sahneler, i, true), bek = i > 0 ? Math.max(0, Math.ceil((N - 1) / 2)) / fps : 0;
      cagri.length = 0;
      M.ciz(kayitCtx(1080, 1920), f, (K[i].bas + Math.floor(K[i].kare / 2)) / fps, { w: 1080, h: 1920 });
      const x = cagri.find(y => y.i === i);
      assert.ok(x, "sahne " + i + " çağrıldı");
      assert.ok(Math.abs(x.acilis - bek) < 1e-12, `sahne ${i}: ${x.acilis} ≠ ${bek}`);
      if (i > 0 && N === M.GECIS_NOTR.kare) {
        gecisli++;
        assert.ok(Math.abs(x.acilis - 4 / 30) < 1e-12);
        // geçişin ilk görünen karesi (gk = 4): gelen sahne yt = 4/30 ile çağrılır → açılış katsayısı tam 0
        cagri.length = 0;
        M.ciz(kayitCtx(1080, 1920), f, (K[i].bas + 4) / fps, { w: 1080, h: 1920 });
        const g = cagri.find(y => y.i === i);
        assert.ok(g && Math.abs(g.yt - 4 / 30) < 1e-9 && Math.abs(g.yt - g.acilis) < 1e-9, JSON.stringify(cagri));
        cagri.length = 0;
        M.ciz(kayitCtx(1080, 1920), f, (K[i].bas + 3) / fps, { w: 1080, h: 1920 });
        assert.ok(!cagri.some(y => y.i === i), "gk = 3'te gelen sahne henüz örtülü (önceki çizilir)");
      }
    }
    assert.ok(gecisli > 0, "en az bir notr geçişli sahne denendi");
  });
});

test("motor: gerçek SmcAvKlip kur([]) ve klipsiz filmde kayıtlıyken kare, modülsüz kareyle bayt bayt aynı", () => {
  const f = yaraticiFilm(), K = S.sahneKareleri(f, 30);
  const anlar = [0, (K[1].bas + 2) / 30, (K[1].bas + 5) / 30, (K[2].bas + Math.floor(K[2].kare / 2)) / 30, (K[K.length - 1].bas + 1) / 30];
  globalKlip(() => {
    delete globalThis.SmcAvKlip;
    for (const t of anlar) M.ciz(kayitCtx(1080, 1920), f, t, { w: 1080, h: 1920 }); // ölçü önbelleği
    const yok = anlar.map(t => { const a = kayitCtx(1080, 1920); M.ciz(a, f, t, { w: 1080, h: 1920 }); return a.log; });
    globalThis.SmcAvKlip = KL;
    KL.kur([]);
    const bos = anlar.map(t => { const a = kayitCtx(1080, 1920); M.ciz(a, f, t, { w: 1080, h: 1920 }); return a.log; });
    assert.deepEqual(bos, yok, "kayıt boş");
    KL.kur([kayit(1), kayit(2)]);  // kayıt var ama filmde klip alanı yok → klipli değil
    const klipsiz = anlar.map(t => { const a = kayitCtx(1080, 1920); M.ciz(a, f, t, { w: 1080, h: 1920 }); return a.log; });
    assert.deepEqual(klipsiz, yok, "film klipsiz");
    assert.equal(videolar.length, 0, "video açılmadı");
    assert.ok(yok.every(l => l.length > 10));
  });
});

/* ---------- (3) YARK istemi yk3 ---------- */
test("YARK yk3: sürüm, kural 11 tek anlamlı (kart bg/fg ya da vurgu/vurguUstu, en az biri vurgu) + sona dek hareket; ≤ 6144 B; YAR3 izi pinli (F12-7 8b)", () => {
  const Y = SI.SAHNE_SISTEM_YARK_BLOK, Y3 = SI.SAHNE_SISTEM_YAR3_BLOK;
  assert.equal(SI.SAHNE_YARK_SURUM, "av-sahne10-yk3");
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne14-y", "YAR3 sürümü (F12-7e)");
  assert.equal(h16(Y3), "708281afc41ff6ae", "YAR3 bloğu (F12-7e; F12-7d F12-7c k17 döngü; YARK aynı kaldı)");
  assert.ok(Buffer.byteLength(Y) <= 6144, String(Buffer.byteLength(Y)));
  const k11 = Y.match(/\n11\.[^\n]*/)[0];
  assert.match(k11, /Kart dolgusu y\.palet\.bg \(metin fg\) ya da y\.palet\.vurgu \(metin vurguUstu\); en az bir kart vurgu dolgulu\./);
  assert.ok(!/şerit/.test(k11), "metinsiz şerit yok (kural 12 bant içine kutu yasağıyla çelişmez)");
  assert.ok(!/dolgu y\.palet\.bg,/.test(k11), "her kart bg zorunluluğu kalktı (vurgu kartla çelişmez)");
  assert.match(Y, /\n12\. [^\n]*istisna: metnin zemin kartı/, "kural 12 aynı");
  assert.match(Y, /hareket sona dek sürer, son %25'te donma yok/);
  assert.ok(!Y.includes("sonda hareket sakinleşir"), "eski kapanış kuralı kalktı");
  assert.ok(Y3.includes("sonda hareket sakinleşir"), "YAR3'te eski kural duruyor (dokunulmadı)");
  assert.ok(!Y.includes("Kavramsız en çok 1 soluk arka plan şekli"), "klipte arka plan şekli kuralı yerine süs yok");
});

test("sahteKodKlip: metin kartı p.vurgu dolgulu, metni p.vurguUstu; metinsiz şerit yok; y.ilerleme ile sona dek hareket; denetimlerden geçer", () => {
  const k = SI.sahteKodKlip;
  assert.match(k, /dolgu:p\.vurgu/);
  assert.match(k, /renk:p\.vurguUstu/);
  assert.ok(!/renk:p\.fg/.test(k), "vurgu kart üstünde fg metin yok");
  assert.equal((k.match(/y\.kutu\(/g) || []).length, 1, "tek kutu = metnin kartı");
  assert.match(k, /y\.ilerleme/);
  assert.ok(k.indexOf("dolgu:p.vurgu") < k.indexOf("y.metin("), "kart metinden önce");
  assert.ok(k.includes('var m=y.veri.metinler[0]||"";'));
  assert.ok(denetleOnar(k).ok, JSON.stringify(denetleOnar(k)));
  assert.equal(klipDenetle(k), "");
  assert.equal(klipDenetle(k, { kisi: true }), "");
});

/* ---------- (4) Pexels ekran/klavye tercihi ---------- */
const dosya = (w, h) => ({ id: w * 10 + h, quality: "hd", file_type: "video/mp4", width: w, height: h, fps: 30, link: `https://videos.pexels.com/video-files/1/x_${w}_${h}_30fps.mp4` });
const video = (id, slug, o = {}) => ({
  id, width: 1080, height: 1920, duration: 12, url: `https://www.pexels.com/video/${slug}-${id}/`, image: "https://images.pexels.com/x.jpg",
  user: { name: "Yazar " + id, url: `https://www.pexels.com/@y${id}` }, video_files: [dosya(1080, 1920), dosya(720, 1280)], ...o,
});

test("klipEkran: kısa addaki klavye/ekran/telefon sözcükleri; tam sözcük eşleşmesi; bozuk girdi false", () => {
  for (const s of ["typing-on-a-keyboard", "laptop-on-desk", "code-on-screen", "smartphone-scrolling", "close-up-of-monitor", "website-design"])
    assert.equal(klipEkran(video(1, s)), true, s);
  for (const s of ["ocean-waves", "warehouse-shelves", "coffee-beans", "screenplay-pages", "keyboardist-on-stage", "city-at-night"])
    assert.equal(klipEkran(video(1, s)), false, s);
  for (const v of [null, {}, { url: 5 }, { url: "https://www.pexels.com/photo/laptop-1/" }]) assert.equal(klipEkran(v), false);
  assert.equal(Object.hasOwn(klipOut(video(1, "laptop-on-desk"), "9:16"), "ekran"), false, "kayıt biçimi aynı (ekran alanı yok)");
});

test("klipEsle: insansız ekransız klip, ekranlı insansızdan önce; ekranlı elenmez; kişi/iddia kuralı ve süre önceliği aynı", () => {
  const sh = (i, o = {}) => ({ sahne_i: i, sure: 4, veri: { sayilar: 0 }, metin: "Raporlar tek ekranda", ...o });
  const ekranli = video(1, "typing-on-laptop"), temiz = video(2, "warehouse-shelves"), kisi = video(3, "woman-smiling"), kisiEkran = video(4, "man-typing-on-keyboard");
  assert.equal(klipKisi(kisiEkran), true);
  // Pexels sırası ekranlı önce gelse de temiz insansız seçilir; ikinci sahne ekranlıyı alır (eleme yok)
  assert.deepEqual(klipEsle([sh(1), sh(2)], [ekranli, temiz], "9:16").map(x => [x.sahne_i, x.id]), [[1, 2], [2, 1]]);
  assert.deepEqual(klipEsle([sh(1)], [ekranli], "9:16").map(x => x.id), [1], "tek aday ekranlıysa yine verilir");
  // insansız (ekranlı da olsa) kişiliden önce
  assert.deepEqual(klipEsle([sh(1)], [kisi, ekranli], "9:16").map(x => x.id), [1]);
  assert.deepEqual(klipEsle([sh(1), sh(2), sh(3)], [kisiEkran, kisi, ekranli, temiz], "9:16").map(x => [x.sahne_i, x.id]), [[1, 2], [2, 1], [3, 4]],
    "temiz → ekranlı insansız → kişili (Pexels sırası)");
  // rakam/iddia taşıyan sahneye kişili (ekranlı ya da değil) verilmez
  assert.deepEqual(klipEsle([sh(1, { veri: { sayilar: 1 } })], [kisiEkran, kisi], "9:16"), []);
  // süre önceliği değişmedi: sahneye yeten ekranlı klip, yetmeyen ekransızdan önce gelir (kısa klip ping-pong yerine)
  const kisa = video(5, "ocean-waves", { duration: 2 });
  assert.deepEqual(klipEsle([sh(1)], [kisa, ekranli], "9:16").map(x => x.id), [1]);
  assert.deepEqual(klipEsle([sh(1, { sure: 1 })], [ekranli, kisa], "9:16").map(x => x.id), [5]);
});
