// node --test src/aivideo-f16-arka.test.mjs — F16 arka plan sürekliliği (QrwEB2Ljc4w9E8CK teşhisi: yaratıcı videoda sahneler arası
// "karanlık olup açılma"). Sunucu (aivideo-klip.js): tüm sahneler klip alır, ≤3 farklı video ardışık gruplara bölünür, gruptaki sahneler
// aynı videoyu kayıkla (bas) sürdürür; aday azsa en yakın komşunun videosu; iddialı sahneye insanlı klip asla.
// İstemci (assets/aivideo-klip.js): sahne 0 kabul, sınır farklı video id sayısı, paylaşılan video tek öğe, bas hedef zamanı, kapak t = 0,
// geçişte önceki sahne + gelen yerel an, onceKlip → rampa/dolgu yok, dolgu zemin rengi (siyah değil), parlaklığa göre perde, seek'te son kare.
// Motor (assets/aivideo-motor.js): iki yan klipliyse geçiş dibi GECIS_KLIP (0,2), değilse 0,45; önceki sahneye klipEk; klipsiz filmde
// her kare modülsüz kareyle bayt bayt aynı (klipsiz videoların çizimi değişmez kilidi).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

await import("./aivideo.js");
const { klipEsle, klipIddia, klipSahneler, KLIP_MAX, KLIP_BAS_MAX } = await import("./aivideo-klip.js");

const req = createRequire(import.meta.url);
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");

/* ---------- sunucu: eşleme ---------- */
const dosya = (w, h, id) => ({ id: id * 10, quality: "hd", file_type: "video/mp4", width: w, height: h, fps: 30, link: `https://videos.pexels.com/video-files/${id}/x_${w}_${h}_30fps.mp4` });
const video = (id, ad = "ocean-waves", sure = 12) => ({
  id, width: 1080, height: 1920, duration: sure, url: `https://www.pexels.com/video/${ad}-${id}/`, image: "https://images.pexels.com/x.jpg",
  user: { name: "Yazar " + id, url: `https://www.pexels.com/@y${id}` }, video_files: [dosya(720, 1280, id)],
});
// canlı proje biçimi: 7 sahne, 30 sn (3/4/4/4/5/5/5)
const SURE7 = [3, 4, 4, 4, 5, 5, 5];
const sahne7 = (o = {}) => SURE7.map((sure, sahne_i) => ({ sahne_i, sure, veri: { sayilar: 0 }, metin: "", ...(o[sahne_i] || {}) }));
const ozet = e => e.map(k => [k.sahne_i, k.id, k.bas || 0]);

test("F16 eşleme: 7 sahne → hepsi klipli, 3 ardışık grup (süreye göre dengeli), grup içinde bas = önceki sahnelerin süresi", () => {
  const e = klipEsle(sahne7(), [video(11), video(13), video(14)], "9:16");
  assert.deepEqual(ozet(e), [[0, 11, 0], [1, 11, 3], [2, 11, 7], [3, 13, 0], [4, 13, 4], [5, 14, 0], [6, 14, 5]]);
  assert.ok(new Set(e.map(k => k.id)).size <= KLIP_MAX);
  assert.ok(e.every(k => !("bas" in k) || k.bas > 0), "bas 0 ise alan yazılmaz (eski kayıt biçimi)");
  // klipSahneler kapak (0) ve kapanışı da seçer → eşleme 0..n−1
  const atama = { s: sahne7().map(x => ({ ...x, yedek_tur: x.sahne_i === 6 ? "kapanis" : "kinetic" })) };
  assert.deepEqual(klipSahneler(7, atama).map(x => x.sahne_i), [0, 1, 2, 3, 4, 5, 6]);
});

test("F16 eşleme: tek aday → 7 sahne aynı video, kesintisiz kayık (0,3,7,11,15,20,25); bas ≤ KLIP_BAS_MAX, 1 ondalık", () => {
  assert.deepEqual(ozet(klipEsle(sahne7(), [video(11)], "9:16")), [[0, 11, 0], [1, 11, 3], [2, 11, 7], [3, 11, 11], [4, 11, 15], [5, 11, 20], [6, 11, 25]]);
  // iki aday: üçüncü grup en yakın komşunun (önceki) videosunu sürdürür
  const iki = ozet(klipEsle(sahne7(), [video(11), video(13)], "9:16"));
  assert.equal(iki.length, 7);
  assert.equal(new Set(iki.map(x => x[1])).size, 2);
  assert.deepEqual(iki.slice(5), [[5, 13, 9], [6, 13, 14]]);
  // uzun sahneler: kayık tavanlı ve tek ondalık
  const uzun = [0, 1, 2].map(i => ({ sahne_i: i, sure: 400.04 }));
  const u = klipEsle(uzun, [video(11)], "9:16");
  assert.deepEqual(u.map(k => k.bas || 0), [0, 400, KLIP_BAS_MAX]);
  // aday yok → hiç kayıt yok
  assert.deepEqual(klipEsle(sahne7(), [], "9:16"), []);
});

test("F16 eşleme: iddialı sahneye insanlı klip asla (grup ve yeniden kullanım dahil); sabit kayıtlar bütçeden düşer", () => {
  const sahneler = sahne7({ 3: { veri: { sayilar: 2 } }, 5: { metin: "%40 daha hızlı" } });
  assert.ok(klipIddia(sahneler[3]) && klipIddia(sahneler[5]));
  // yalnız insanlı adaylar: iddialı sahneler klipsiz kalır, diğerleri insanlı videoyu alır
  const e = klipEsle(sahneler, [video(21, "woman-working"), video(22, "team-meeting")], "9:16");
  assert.ok(e.every(k => k.kisi === true));
  assert.ok(!e.some(k => k.sahne_i === 3 || k.sahne_i === 5), JSON.stringify(ozet(e)));
  assert.equal(e.length, 5);
  // karışık: iddialı sahne insansız videoyu (yeniden kullanımla da olsa) alır
  const k = klipEsle(sahneler, [video(21, "woman-working"), video(11)], "9:16");
  const byI = new Map(k.map(x => [x.sahne_i, x]));
  for (const i of [3, 5]) assert.ok(byI.has(i) && !byI.get(i).kisi, "sahne " + i);
  // sabit: 2 farklı video zaten var → yalnız 1 yeni video; sabit kayıtlar dönmez
  const sabit = [{ sahne_i: 0, id: 90 }, { sahne_i: 1, id: 91 }];
  const s = klipEsle(sahne7(), [video(11), video(13)], "9:16", sabit);
  assert.ok(!s.some(x => x.sahne_i <= 1));
  assert.deepEqual([...new Set(s.map(x => x.id))], [11]);
  assert.ok(new Set([...sabit, ...s].map(x => x.id)).size <= KLIP_MAX);
});

/* ---------- istemci düzeneği ---------- */
let log, videolar, tuvaller;
class SahteVideo {
  constructor(no) { this.no = no; this.readyState = 0; this._ct = 0; this.seeking = false; this.duration = NaN; this.videoWidth = 0; this.videoHeight = 0; this.d = {}; this.attr = {}; this.src = ""; }
  get currentTime() { return this._ct; }
  set currentTime(x) { this._ct = x; this.seeking = true; log.push(["seek", this.no, x]); }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  removeEventListener(a, f) { this.d[a] = (this.d[a] || []).filter(g => g !== f); }
  yay(a) { for (const f of [...(this.d[a] || [])]) f({ type: a }); }
  setAttribute(a, v) { this.attr[a] = v; }
  removeAttribute(a) { if (a === "src") this.src = ""; }
  load() {}
  pause() {}
  metadata(D = 12, w = 1280, h = 720) { this.duration = D; this.videoWidth = w; this.videoHeight = h; this.readyState = 1; this.yay("loadedmetadata"); }
  veri() { this.readyState = 2; this.yay("loadeddata"); }
  seekBitir() { this.seeking = false; this.readyState = Math.max(this.readyState, 2); this.yay("seeked"); }
}
// sahte tuval: parlaklık ölçümü (8×8) Y değerinde gri döner; son kare tuvali drawImage'i kaydeder
let olcY = 55;
function tuvalYap(w, h) {
  const t = { no: "tuval" + tuvaller.length, width: w, height: h, cizim: [] };
  t.getContext = () => ({
    drawImage: (img, ...a) => t.cizim.push([img.no, ...a]),
    getImageData: (x, y, gw, gh) => ({ data: new Uint8ClampedArray(gw * gh * 4).fill(olcY) }),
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
// grup kaydı: sahne i, video id, kayık
const gk = (i, id, bas = 0) => ({ sahne_i: i, id, url: URL_(id), w: 1280, h: 720, sure: 12, yazar: "Ad", yazar_url: "https://www.pexels.com/@ad", pexels_url: `https://www.pexels.com/video/${id}/`, ...(bas ? { bas } : {}) });
const filmYap = (n, klipli, vurus = 8) => ({ bpm: 120, sahneler: Array.from({ length: n }, (_, i) => ({ tur: "ozel", vurus, ...(klipli.includes(i) ? { klip: "ocean waves" } : {}) })) });
const cYap = (film, o = {}) => ({ ctx: ctxYap(), film, P: { zemin: "#101820" }, w: 1080, h: 1920, ...o });
const seekler = no => log.filter(x => x[0] === "seek" && x[1] === no).map(x => x[2]);
const yakin = (a, b) => Math.abs(a - b) < 1e-9;
let idNo = 7000;  // parlaklık önbelleği id başına ve kur() ile silinmez → her test yeni id'ler
const yeniId = () => ++idNo;

beforeEach(() => {
  log = []; videolar = []; tuvaller = []; olcY = 55;
  KL.kur([], { olustur: () => { const v = new SahteVideo(videolar.length); videolar.push(v); return v; }, kirli: null, tuval: tuvalYap });
});

test("F16 kur: sahne 0 kabul; sınır farklı video id (aynı id'li 7 kayıt tutulur, 4. farklı id reddedilir); bas temizlenir", () => {
  const a = yeniId(), b = yeniId(), c = yeniId(), d = yeniId();
  const n = KL.kur([gk(0, a), gk(1, a, 3), gk(2, a, 7), gk(3, b), gk(4, b, 4), gk(5, c), gk(6, c, 5), gk(7, d), { ...gk(8, a), bas: -2 }, { ...gk(9, a), bas: "3" }]);
  assert.equal(n, 9);
  assert.deepEqual(KL.durum().kayit, [0, 1, 2, 3, 4, 5, 6, 8, 9], "4. farklı video (sahne 7) yok");
  assert.deepEqual(KL.atif(0).sahne_i, 0);
  assert.equal(KL.AZAMI_KLIP, 3);
});

test("F16 paylaşılan video: aynı id'li sahneler tek video öğesi; her sahne kendi kayığında (bas + t) aranır; geçişte yeniden açılmaz", () => {
  const id = yeniId(), film = filmYap(3, [0, 1, 2]);
  KL.kur([gk(0, id), gk(1, id, 4), gk(2, id, 8)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 1);
  assert.equal(videolar.length, 1);
  const v = videolar[0];
  v.metadata(12);
  KL.klipCiz(c, 0, 1);
  assert.ok(yakin(seekler(0).at(-1), KL.hedefZaman(1, 12, 0)));
  v.seekBitir();
  KL.klipCiz(c, 1, 0.5);
  assert.ok(yakin(seekler(0).at(-1), KL.hedefZaman(0.5, 12, 4)) && yakin(KL.hedefZaman(0.5, 12, 4), 4.501), "sahne 1: 4 + 0,5");
  v.seekBitir();
  KL.klipCiz(c, 2, 1);
  assert.ok(yakin(seekler(0).at(-1), 9.001), "sahne 2: 8 + 1");
  assert.equal(videolar.length, 1, "üç sahne tek öğe");
  assert.deepEqual(KL.durum().video, [id]);
  assert.deepEqual(KL.durum().havuz, [0, 1, 2]);
  // kesintisiz: sahne 0'ın sonu (t = 4) ile sahne 1'in başı (t = 0) aynı video anı
  assert.ok(yakin(KL.hedefZaman(4, 12, 0), KL.hedefZaman(0, 12, 4)));
  // kayık ping-pong ile sınırlı: 11,95'i aşmaz
  assert.ok(KL.hedefZaman(30, 12, 20) <= 12 - KL.PAY + 1e-12);
});

test("F16 inceleme basAl: sunucu bas'ı (0,1 sn yuvarlı) kare süresinden saparsa zincir kare süresiyle sürer; kopuk/farklı videoda kayıtlı bas", async () => {
  // bpm 125, vuruş 5 → sahne 2,4 sn = 72 kare; sunucu süreyi 2,4 sayar ama örnekte yuvarlama farkı 0,06 sn (bas 2,46 / 4,86)
  const a = yeniId(), b = yeniId();
  const film = { bpm: 125, sahneler: Array.from({ length: 5 }, () => ({ tur: "ozel", vurus: 5, klip: "ocean waves" })) };
  KL.kur([gk(0, a), gk(1, a, 2.46), gk(2, a, 4.86), gk(3, b, 1), gk(4, a, 9)]);
  const K = S.sahneKareleri(film, 30), d0 = K[0].kare / 30, d1 = K[1].kare / 30;
  assert.ok(yakin(KL.basAl(film, 0, 30), 0));
  assert.ok(yakin(KL.basAl(film, 1, 30), d0), "sahne 1 = sahne 0'ın kare süresi");
  assert.ok(yakin(KL.basAl(film, 2, 30, K), d0 + d1), "zincir sürer");
  assert.ok(yakin(KL.basAl(film, 3, 30), 1), "farklı video: kayıtlı bas");
  assert.ok(yakin(KL.basAl(film, 4, 30), 9), "önceki farklı video: kayıtlı bas");
  assert.equal(KL.basAl(film, 9, 30), 0, "kayıtsız sahne");
  // uyuşmayan kayık (ZINCIR_PAY dışı) zincir sayılmaz
  KL.kur([gk(0, a), gk(1, a, 2.4 + KL.ZINCIR_PAY + 0.05)]);
  assert.ok(yakin(KL.basAl(film, 1, 30), 2.4 + KL.ZINCIR_PAY + 0.05));
  // geçiş: motor önceki sahneyi K[0].kare/fps + yerel anında ister; aynı videoda iki hedef birebir aynı (tek seek)
  KL.kur([gk(0, a), gk(1, a, 2.46)]);
  const t = K[1].bas / 30 + 0.1;
  const p = KL.klipHazir(film, t, { motor: { ozelKareler: () => [{ i: 0, t: d0 }, { i: 1, t: 0.1 }] }, sure: 50 });
  videolar[0].metadata(12);
  assert.ok(yakin(seekler(0).at(-1), KL.hedefZaman(0.1, 12, d0)), "gelen: etkin bas + 0,1");
  assert.ok(yakin(KL.hedefZaman(d0 + 0.1, 12, 0), KL.hedefZaman(0.1, 12, KL.basAl(film, 1, 30))), "önceki sahne sonu + yerel = gelen");
  videolar[0].seekBitir();
  assert.equal(await p, 1);
  // klipCiz de etkin bas'ı kullanır (c.K/c.fps motordan)
  log.length = 0;
  KL.klipCiz(cYap(film, { fps: 30, K }), 1, 0.5);
  assert.ok(!seekler(0).length || yakin(seekler(0).at(-1), KL.hedefZaman(0.5, 12, d0)));
});

test("F16 onceKlip: rampa ve dolgu yok (alfa 1, t = 0'da bile); onceKlip yoksa dolgu siyah değil zemin (c.Z öncelikli)", () => {
  const id = yeniId(), film = filmYap(3, [1]);
  KL.kur([gk(1, id)]);
  const c = cYap(film);
  KL.klipCiz(c, 1, 0);
  const v = videolar[0];
  v.metadata(12); v.veri();
  KL.klipCiz(c, 1, 0); v.seekBitir();
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 1, 0, { acilis: 0, onceKlip: true }), true);
  const d = c.ctx.cagri.filter(x => x[0] === "drawImage" && x[2] === 0);
  assert.equal(d.length, 1);
  assert.equal(d[0][1], 1, "alfa 1");
  assert.ok(!c.ctx.cagri.some(x => x[0] === "fillRect"), "dolgu yok");
  c.ctx.cagri.length = 0;
  KL.klipCiz(c, 1, 0, { acilis: 0 });
  assert.deepEqual(c.ctx.cagri[0].slice(0, 3), ["fillRect", "#101820", 1], "P.zemin");
  assert.equal(c.ctx.cagri[1][1], 0, "rampa başı alfa 0");
  c.Z = "#203040"; c.ctx.cagri.length = 0;
  KL.klipCiz(c, 1, 0, { acilis: 0 });
  assert.equal(c.ctx.cagri[0][1], "#203040", "c.Z (kabuk zemini) öncelikli");
  assert.ok(!c.ctx.cagri.some(x => x[0] === "fillRect" && /^#0{3}(0{3})?$/.test(x[1])), "siyah dolgu yok");
  assert.equal(c.ctx.globalAlpha, 1); assert.equal(c.ctx.fillStyle, "#123456", "ctx durumu geri geldi");
});

test("F16 klipVar: kayıt + sahnede klip + bozuk değil; geçersiz girdide false (fırlatmaz)", () => {
  const id = yeniId(), film = filmYap(3, [0, 1]);
  KL.kur([gk(0, id), gk(2, id, 4)]);
  assert.equal(KL.klipVar(film, 0), true);
  assert.equal(KL.klipVar(film, 1), false, "kayıt yok");
  assert.equal(KL.klipVar(film, 2), false, "sahnede klip alanı yok");
  for (const x of [null, undefined, {}, { sahneler: null }]) assert.equal(KL.klipVar(x, 0), false);
  assert.equal(KL.klipVar(film, -1), false);
});

test("F16 perde: α = 1 − 70/Y aralığa kırpılır, 0,05'e yuvarlanır; ölçüm yoksa eski sabitler (0,4 / 0,75)", () => {
  assert.equal(KL.PARLAK_ESIK, 70);
  assert.deepEqual([...KL.PERDE_BITMAP_ARALIK], [0.2, 0.6]);
  assert.deepEqual([...KL.PERDE_SADE_ARALIK], [0.6, 0.75]);
  assert.equal(KL.perdeAlfa(55, KL.PERDE_BITMAP_ARALIK), 0.2, "karanlık klip (canlı 13736544, Y≈55) → en hafif perde");
  assert.equal(KL.perdeAlfa(140, KL.PERDE_BITMAP_ARALIK), 0.5);
  assert.equal(KL.perdeAlfa(255, KL.PERDE_BITMAP_ARALIK), 0.6, "parlak klip tavan");
  assert.equal(KL.perdeAlfa(0, KL.PERDE_BITMAP_ARALIK), 0.2);
  assert.equal(KL.perdeAlfa(55, KL.PERDE_SADE_ARALIK), 0.6);
  assert.equal(KL.perdeAlfa(255, KL.PERDE_SADE_ARALIK), 0.75);
  for (const Y of [null, undefined, NaN, "120"]) assert.equal(KL.perdeAlfa(Y, KL.PERDE_BITMAP_ARALIK), null);
  assert.deepEqual(KL.perdeDurum(-12345), { Y: null, bitmap: 0.4, sade: 0.75 });
});

test("F16 perde: ilk karede 8×8 ölçüm (id başına bir kez); karanlık klipte bitmap perdesi 0,2, sade perdesi zemin rengiyle 0,6", () => {
  const id = yeniId(), film = filmYap(2, [0]);
  KL.kur([gk(0, id)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0);
  const v = videolar[0];
  olcY = 55;
  v.metadata(12); v.veri();
  assert.equal(KL.perdeDurum(id).Y, 55);
  const olcum = tuvaller.filter(t => t.width === 8).length;
  assert.equal(olcum, 1);
  KL.klipCiz(c, 0, 0); v.seekBitir();
  c.ctx.cagri.length = 0;
  KL.klipCiz(c, 0, 0, { perde: "bitmap", onceKlip: true });
  assert.deepEqual(c.ctx.cagri.at(-1).slice(0, 3), ["fillRect", "rgba(0,0,0,0.2)", 1]);
  c.ctx.cagri.length = 0;
  KL.klipCiz(c, 0, 0, { perde: "sade", onceKlip: true });
  assert.deepEqual(c.ctx.cagri.at(-1).slice(0, 3), ["fillRect", "#101820", 0.6]);
  olcY = 250;
  v.veri();
  assert.equal(tuvaller.filter(t => t.width === 8).length, olcum, "aynı id yeniden ölçülmez");
  // ölçülemeyen (CORS/tuval yok) klip → eski sabit perde
  const id2 = yeniId();
  KL.kur([gk(0, id2)], { tuval: () => { throw new Error("tuval yok"); } });
  const c2 = cYap(film);
  KL.klipCiz(c2, 0, 0);
  const v2 = videolar.at(-1);
  v2.metadata(12); v2.veri();
  KL.klipCiz(c2, 0, 0); v2.seekBitir();
  c2.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c2, 0, 0, { perde: "bitmap", onceKlip: true }), true);
  assert.deepEqual(c2.ctx.cagri.at(-1).slice(0, 3), ["fillRect", KL.PERDE_BITMAP, 1]);
  assert.deepEqual(KL.perdeDurum(id2), { Y: null, bitmap: 0.4, sade: 0.75 });
});

test("F16 seek titremesi: seek öncesi görünen kare küçük tuvale alınır, kare verisi yokken (seeking) o çizilir; tuval yoksa çizim yok", () => {
  const id = yeniId(), film = filmYap(2, [0]);
  KL.kur([gk(0, id)]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 1);
  const v = videolar[0];
  v.metadata(12); v.veri();
  KL.klipCiz(c, 0, 1); v.seekBitir();
  // her seek'ten önce görünen kare alınır (titreme düzeltmesi: iki tuval sırayla — kare önce yedek olmayan tuvale çizilir, doluysa yer değiştirir)
  KL.klipCiz(c, 0, 3); v.seekBitir();
  const iki = tuvaller.filter(t => t.width !== 8);
  assert.equal(iki.length, 2, "son kare için iki tuval");
  for (const t of iki) assert.ok(t.height <= 540 && t.width === Math.round(1080 * 540 / 1920));
  const tuvalSay = tuvaller.length, cizSay = iki.map(t => t.cizim.length);
  KL.klipCiz(c, 0, 6); // uzak bir ana atla
  assert.equal(tuvaller.length, tuvalSay, "yeni tuval yok");
  const son = iki.find((t, j) => t.cizim.length === cizSay[j] + 1);
  assert.ok(son, "tuvallerden birine çizildi");
  assert.equal(son.cizim.at(-1)[0], 0, "videodan alındı");
  // tarayıcı seek sırasında kare verisini bıraktı
  v.readyState = 1;
  c.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c, 0, 6.03, { onceKlip: true }), true);
  const d = c.ctx.cagri.find(x => x[0] === "drawImage");
  assert.equal(d[2], son.no, "son kare çizildi (boş/siyah kare yok)");
  assert.deepEqual(d.slice(3), [0, 0, son.width, son.height, 0, 0, 1080, 1920]);
  assert.equal(seekler(0).length, 3, "seeking sürerken yeni seek yok");
  // kare verisi ve yedek yoksa çizim yok (dolgu da yok)
  const id2 = yeniId();
  KL.kur([gk(0, id2)], { tuval: () => null });
  const c2 = cYap(film);
  KL.klipCiz(c2, 0, 0);
  const v2 = videolar.at(-1);
  v2.metadata(12);
  KL.klipCiz(c2, 0, 0);
  c2.ctx.cagri.length = 0;
  assert.equal(KL.klipCiz(c2, 0, 0, { acilis: 0 }), false);
  assert.deepEqual(c2.ctx.cagri, []);
});

test("F16 klipHazir: kapak karesi (kare 0) t = 0; geçişte önceki sahne sonu + gelen yerel an; aynı videoda tek hedef (gelen)", async () => {
  const a = yeniId(), b = yeniId(), film = filmYap(3, [0, 1, 2]);
  KL.kur([gk(0, a), gk(1, a, 4), gk(2, b)]);
  // kare 0: motor kapak için sahne sonunu ister; klip t = 0'da beklenir
  let p = KL.klipHazir(film, 0, { motor: { ozelKareler: () => [{ i: 0, t: 3.9 }] }, sure: 50 });
  videolar[0].metadata(12);
  assert.ok(yakin(seekler(0).at(-1), 0.001), "kapak t = 0");
  videolar[0].seekBitir();
  assert.equal(await p, 1);
  // aynı video (sahne 0 → 1 geçişi): tek hedef, gelen sahnenin anı (bas 4 + 0,1)
  log.length = 0;
  p = KL.klipHazir(film, 4.1, { motor: { ozelKareler: () => [{ i: 0, t: 4 }, { i: 1, t: 0.1 }] }, sure: 50 });
  assert.deepEqual(seekler(0).map(x => +x.toFixed(3)), [4.101]);
  videolar[0].seekBitir();
  assert.equal(await p, 1);
  // farklı video (1 → 2): önceki sahne sonu + gelen yerel an (video donmaz), gelen kendi anında
  log.length = 0;
  p = KL.klipHazir(film, 8.1, { motor: { ozelKareler: () => [{ i: 1, t: 4 }, { i: 2, t: 0.1 }] }, sure: 50 });
  const v2 = videolar.find(v => v.src === URL_(b));
  v2.metadata(12);
  assert.ok(yakin(seekler(0).at(-1), KL.hedefZaman(4.1, 12, 4)), "önceki: 4 + 4,1");
  assert.ok(yakin(seekler(v2.no).at(-1), 0.101), "gelen: 0,1");
  videolar[0].seekBitir(); v2.seekBitir();
  assert.equal(await p, 2);
});

/* ---------- motor ---------- */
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
function yaraticiFilm(klipli = []) {
  const r = S.sablonUret("rakamla-anlat", {}, { dil: "tr", sure: 30, tarz: "retro" });
  assert.ok(r.ok);
  const f = r.film;
  f.sahneler = f.sahneler.map((s, i) => ({ ...s, tur: "ozel", ozel: { teknik: "abc", yedek_tur: s.tur, kod_id: "k" + i }, ...(klipli.includes(i) ? { klip: "ocean waves" } : {}) }));
  return f;
}
const globalKlip = fn => {
  const eski = globalThis.SmcAvKlip;
  try { return fn(); } finally { if (eski === undefined) delete globalThis.SmcAvKlip; else globalThis.SmcAvKlip = eski; }
};
const kare = (f, t) => { const a = kayitCtx(1080, 1920); M.ciz(a, f, t, { w: 1080, h: 1920 }); return a.log; };
// notr geçişli ilk sahne ve geçiş kareleri
function gecisli(f) {
  const K = S.sahneKareleri(f, 30);
  for (let i = 1; i < f.sahneler.length; i++) if (M.gecisKare(f.sahneler, i, true) === M.GECIS_NOTR.kare) return { i, K };
  return null;
}
// ortu: save, =globalAlpha a, =fillStyle, fillRect(0,0,w,h), restore — kare sonundaki tam ekran örtünün alfası
const sonOrtu = log => {
  for (let j = log.length - 1; j >= 2; j--) if (log[j][0] === "fillRect" && log[j - 2][0] === "=globalAlpha" && log[j - 1][0] === "=fillStyle" && log[j][3] === 1080 && log[j][4] === 1920) return log[j - 2][1];
  return null;
};

test("F16 motor: GECIS_KLIP = 0,2 dışa açık; GECIS_NOTR.tepe 0,45 değişmedi", () => {
  assert.equal(M.GECIS_KLIP, 0.2);
  assert.equal(M.GECIS_NOTR.tepe, 0.45);
  assert.equal(M.GECIS_NOTR.kare, 8);
});

test("F16 motor: iki yan klipliyse geçiş dibi 0,2 (0,45 × 0,2/0,45), tek yan klipliyse 0,45; klipVar false iken kare modülsüzle aynı", () => {
  const f = yaraticiFilm(), g = gecisli(f);
  assert.ok(g, "notr geçişli sahne var");
  const { i, K } = g, fps = 30;
  globalKlip(() => {
    for (let gk = 0; gk < 8; gk++) {
      const t = (K[i].bas + gk) / fps;
      delete globalThis.SmcAvKlip;
      kare(f, t);
      const yok = kare(f, t);
      globalThis.SmcAvKlip = { klipCiz: () => false, klipVar: () => false };
      assert.deepEqual(kare(f, t), yok, "klipVar false → bayt bayt aynı, gk " + gk);
      globalThis.SmcAvKlip = { klipCiz: () => false, klipVar: (film, j) => j === i };
      assert.deepEqual(kare(f, t), yok, "yalnız gelen klipli → 0,45 aynen, gk " + gk);
      globalThis.SmcAvKlip = { klipCiz: () => false, klipVar: () => true };
      const a0 = sonOrtu(yok), a1 = sonOrtu(kare(f, t));
      assert.ok(a0 > 0 && a1 > 0, `gk ${gk}: ${a0} ${a1}`);
      assert.ok(Math.abs(a1 / a0 - M.GECIS_KLIP / M.GECIS_NOTR.tepe) < 1e-9, `gk ${gk}: ${a1}/${a0}`);
      assert.ok(a1 <= M.GECIS_KLIP + 1e-12);
    }
  });
});

test("F16 motor: kapak karesi klibi t = 0'da ister; geçişte önceki sahne sonu + gelen yerel an (klipEk), sonra sıfırlanır; onceKlip", () => {
  const f = yaraticiFilm(), g = gecisli(f), fps = 30;
  const { i, K } = g;
  globalKlip(() => {
    const cagri = [];
    let klipli = () => true;
    globalThis.SmcAvKlip = { klipCiz: (c, j, t, o) => { cagri.push({ j, t, onceKlip: o && o.onceKlip, acilis: o && o.acilis }); return false; }, klipVar: (film, j) => klipli(j) };
    kare(f, 0);
    const k0 = cagri.find(x => x.j === 0);
    assert.ok(k0 && k0.t === 0 && k0.onceKlip === true, JSON.stringify(cagri));
    // geçişin p < 0,5 karesi (gk = 1): önceki sahne sonu + 1/30
    cagri.length = 0;
    kare(f, (K[i].bas + 1) / fps);
    const o = cagri.find(x => x.j === i - 1);
    assert.ok(o && yakin(o.t, K[i - 1].kare / fps + 1 / fps), JSON.stringify(cagri));
    assert.ok(!cagri.some(x => x.j === i), "gelen sahne henüz çizilmez");
    // geçiş sonrası (gk = 4): gelen sahne kendi yerel anında, onceKlip önceki sahnenin klibine göre
    cagri.length = 0;
    kare(f, (K[i].bas + 4) / fps);
    const s = cagri.find(x => x.j === i);
    assert.ok(s && yakin(s.t, 4 / fps) && s.onceKlip === true);
    klipli = j => j !== i - 1;
    cagri.length = 0;
    kare(f, (K[i].bas + 4) / fps);
    assert.equal(cagri.find(x => x.j === i).onceKlip, false, "önceki klipsiz → açılış rampası");
    // sahne ortası: klipEk sıfırlanmış (yt aynen)
    cagri.length = 0;
    const orta = Math.floor(K[i].kare / 2);
    kare(f, (K[i].bas + orta) / fps);
    assert.ok(yakin(cagri.find(x => x.j === i).t, orta / fps));
  });
});

test("F16 motor (kilit): klipsiz filmde TÜM kareler — modülsüz, gerçek modül kur([]), kayıtlı ama klipsiz film — bayt bayt aynı", () => {
  const f = yaraticiFilm(), K = S.sahneKareleri(f, 30), son = K.at(-1).bas + K.at(-1).kare;
  const anlar = Array.from({ length: son }, (_, k) => k / 30);
  globalKlip(() => {
    delete globalThis.SmcAvKlip;
    for (const t of anlar) kare(f, t); // ilk geçiş ölçü önbelleklerini doldurur (ilk çizim ikinciden farklı olabilir)
    const yok = anlar.map(t => kare(f, t));
    globalThis.SmcAvKlip = KL;
    KL.kur([]);
    assert.ok(anlar.every((t, k) => { const l = kare(f, t); return l.length === yok[k].length && JSON.stringify(l) === JSON.stringify(yok[k]); }), "kayıt boş");
    KL.kur([gk(0, yeniId()), gk(1, yeniId()), gk(2, yeniId())]); // kayıt var, filmde klip alanı yok
    assert.ok(anlar.every((t, k) => JSON.stringify(kare(f, t)) === JSON.stringify(yok[k])), "film klipsiz");
    assert.equal(videolar.length, 0, "video açılmadı");
  });
});
