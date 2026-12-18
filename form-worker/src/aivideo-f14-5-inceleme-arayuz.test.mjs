// node --test src/aivideo-f14-5-inceleme-arayuz.test.mjs — F14-5 inceleme düzeltmeleri (istemci): yeniden açılışta klip_oku + kart yer
// tutucusu (F3), kişili klip iddia uyarısı + kredi metinleri + OZ.yanit (F4), atıfta yazar adının @/#/adres arındırması (F1),
// aivideo-ozel klip bayrağının tam kota yanıtında sıfırlanması (F6). Düzen aivideo-f14-5-arayuz.test.mjs ile aynı (sahte DOM, ağ yok).
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const A = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip-arayuz.js");
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");
const kaynak = yol => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + yol, import.meta.url), "utf8");

/* ---------- sahte DOM (yalnız createElement/createTextNode; innerHTML tanımsız → kullanılırsa sessizce yok olur, metin testi yakalar) ---------- */
class Dugum {
  constructor(ad) { this.tagName = ad; this.childNodes = []; this.attr = {}; this.className = ""; this.hidden = false; this.d = {}; this._t = ""; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(x) { this.childNodes.push(x); x.parent = this; return x; }
  removeChild(x) { this.childNodes = this.childNodes.filter(y => y !== x); return x; }
  set textContent(v) { this.childNodes = []; this._t = String(v); }
  get textContent() { return this._t + this.childNodes.map(x => x.textContent).join(""); }
  setAttribute(a, v) { this.attr[a] = String(v); }
  getAttribute(a) { return Object.hasOwn(this.attr, a) ? this.attr[a] : null; }
  removeAttribute(a) { delete this.attr[a]; }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  click() { for (const f of this.d.click || []) f({ type: "click" }); }
  bul(fn) { if (fn(this)) return this; for (const c of this.childNodes) { const r = c.bul && c.bul(fn); if (r) return r; } return null; }
}
const d = { createElement: ad => new Dugum(ad), createTextNode: t => ({ nodeType: 3, textContent: String(t) }) };
const bekle = () => new Promise(r => setImmediate(r));

const PURL = n => `https://videos.pexels.com/video-files/${n}/${n}-hd_1280_720_30fps.mp4`;
const kayit = (i, n = 1000 + i, yazar = "Ad " + i) => ({ sahne_i: i, id: n, url: PURL(n), w: 1280, h: 720, sure: 3, yazar, yazar_url: "https://www.pexels.com/@" + yazar.replace(/\s/g, "").toLowerCase(), pexels_url: "https://www.pexels.com/video/" + n + "/" });
const sahneler = (n, q = {}) => Array.from({ length: n }, (_, i) => ({ tur: "ozel", ad: "s" + i, ...(q[i] ? { klip: q[i] } : {}) }));

let kurlar, istekler, cevap, duyular;
const KLs = { ...KL, kur: (l, o) => { kurlar.push(l.map(x => x.sahne_i + ":" + x.id)); return KL.kur(l, o); } };
let yanitlar;
function arayuz({ klip = true, EN = false, istek } = {}) {
  const OZ = { K: () => ({ klip }), yanit: z => yanitlar.push(z), istek: istek || ((g, ms) => { istekler.push([g, ms]); return cevap(g); }) };
  return A.kur({ d, EN, OZ, KL: KLs, duyur: m => duyular.push(m), hataYazi: e => "genel:" + (e && e.kod) });
}
beforeEach(() => { yanitlar = []; kurlar = []; istekler = []; duyular = []; cevap = () => Promise.resolve({ ok: false, durum: "yok" }); KL.kur([], { kirli: null }); });

const OZY = "../../sites/app.socialmediacorner.co/assets/aivideo-ozel.js";
const yanitYap = (n, q, kl) => ({ film: { sahneler: sahneler(n, q) }, klip: kl });
const kopyaFilm = y => ({ sahneler: y.film.sahneler.map(s => ({ ...s })) });
const dugmeAl = (U, i) => { const k = U.dugme(i); return k && { k, b: k.bul(x => x.tagName === "button"), not: k.bul(x => x.tagName === "p" && x.className === "ipucu"), uy: k.bul(x => x.className === "ipucu av-klip-uyari") }; };
function hazir(U, kl = [kayit(2), kayit(4)], q = { 2: "ocean", 4: "desk" }, film) {
  const y = yanitYap(6, q, kl);
  U.yanit(y, "proje-deg-1");
  const P = { id: "proje-deg-1", film: film || kopyaFilm(y) };
  const at = U.ac(P, () => {});
  return { P, at };
}

/* ---------- F1: atıf metni ---------- */
test("atifMetni: yazar adındaki adres/@/# parçaları atılır, ≤60; ad tümüyle düşerse 'Video: Pexels'; aynı satır tekrarlanmaz", () => {
  assert.equal(A.atifMetni([{ yazar: "Ali https://kotu.example/x @ali #kampanya Veli", yazar_url: "", pexels_url: "" }]), "Video: Ali Veli / Pexels");
  assert.equal(A.atifMetni([{ yazar: "www.kotu.example @x #y", yazar_url: "", pexels_url: "" }]), "Video: Pexels");
  assert.equal(A.atifMetni([{ yazar: "@a", yazar_url: "https://www.pexels.com/@a" }, { yazar: "#b", yazar_url: "https://www.pexels.com/@b" }]), "Video: Pexels");
  const uzun = A.atifMetni([{ yazar: "a".repeat(200) }]);
  assert.ok(Array.from(uzun).length <= "Video:  / Pexels".length + 60, uzun.length);
});

/* ---------- F3: yeniden açılış ---------- */
test("ac (bekleyen yanıt yok: taslak/geçmiş/yenileme/Geliştir çocuğu): klip_oku ile okunur, sorgusu uyan sahneler eşlenir", async () => {
  const U = arayuz();
  const P = { id: "proje-deg-1", film: { sahneler: sahneler(6, { 2: "ocean", 3: "city", 4: "desk" }) } };
  cevap = g => Promise.resolve(g.mod === "klip_oku"
    ? { ok: true, klip: [kayit(2), kayit(3), kayit(4), kayit(0)], sorgu: { 2: "ocean", 3: "tree" } } : { ok: false });
  const at = U.ac(P, () => {});
  assert.deepEqual(istekler, [[{ mod: "klip_oku", klip: true, proje_id: "proje-deg-1" }, 20000]]);
  // kartlar istek sürerken çizilir → gizli yer tutucu
  const yer2 = U.dugme(2), yer1 = U.dugme(1);
  assert.ok(yer2 && yer2.hidden === true && yer2.childNodes.length === 0);
  assert.ok(yer1 && yer1.hidden === true);
  await bekle();
  // 3. sahnenin kayıtlı sorgusu farklı → eşlenmez; 4'te sorgu yok (Geliştir çocuğu) → sorgunun varlığı yeter; 0. sahne atılır
  assert.deepEqual(kurlar.at(-1), ["2:1002", "4:1004"]);
  assert.equal(at.hidden, false);
  assert.equal(at.textContent, "Video: Ad 2 / Pexels · Video: Ad 4 / Pexels");
  assert.equal(yer2.hidden, false, "yer tutucu doldu");
  assert.equal(yer2.bul(x => x.tagName === "button").textContent, "Klibi değiştir");
  assert.equal(yer1.hidden, true, "klipsiz sahnenin yeri gizli kalır");
  assert.equal(yer1.childNodes.length, 0);
  // yanıttan sonra kart doğrudan kurulur
  assert.ok(dugmeAl(U, 4).b);
  assert.equal(U.dugme(1), null);
});

test("ac: bekleyen yanıt bu projeninse klip_oku yok; filmde klip sorgusu yoksa istek yok; 404/hata sessiz, yer tutucular gizli kalır", async () => {
  let U = arayuz();
  hazir(U);
  assert.deepEqual(istekler, []);
  U = arayuz();
  U.ac({ id: "p-yok", film: { sahneler: sahneler(4) } }, null);
  assert.deepEqual(istekler, []);
  assert.equal(U.dugme(1), null);
  U = arayuz();
  cevap = () => Promise.reject({ kod: "not_found" });
  const at = U.ac({ id: "p-x", film: { sahneler: sahneler(4, { 1: "ocean" }) } }, null);
  const yer = U.dugme(1);
  await bekle();
  assert.equal(yer.hidden, true);
  assert.equal(at.hidden, true);
  assert.deepEqual(kurlar.at(-1), []);
  assert.equal(U.dugme(1), null, "okuma bitti → yer tutucu yok");
});

test("klip_oku yanıtı geç gelirse: başka film açıldıysa ya da kapatıldıysa atılır", async () => {
  for (const son of ["kapat", "ac"]) {
    let coz;
    const U = arayuz({ istek: () => new Promise(r => { coz = r; }) });
    U.ac({ id: "p1", film: { sahneler: sahneler(4, { 2: "ocean" }) } }, null);
    const yer = U.dugme(2);
    if (son === "kapat") U.kapat(); else U.ac({ id: "p2", film: { sahneler: sahneler(3) } }, null);
    const n = kurlar.length;
    coz({ ok: true, klip: [kayit(2)], sorgu: { 2: "ocean" } }); await bekle();
    assert.equal(kurlar.length, n, son);
    assert.equal(yer.hidden, true, son);
    assert.equal(yer.childNodes.length, 0, son);
  }
});

/* ---------- F4: iddia uyarısı + kredi ---------- */
test("kişili klip + sahne yazısında rakam/iddia → uyarı (TR/EN, textContent); kişisiz ya da yazı temizse uyarı yok", () => {
  const kisili = { ...kayit(2), kisi: true };
  for (const [ek, beklenen] of [
    [{ satirlar: ["Satışlar %40 arttı"] }, true],
    [{ satirlar: ["Ekibimizle tanışın"] }, false],
    [{ kartlar: [{ b: "En iyi hizmet", a: "" }] }, true],
    [{ dugumler: [{ e: "garanti teslim" }] }, true],
    [{ grafik: { tur: "bar" } }, true],
  ]) for (const EN of [false, true]) {
    KL.kur([], { kirli: null });
    const U = arayuz({ EN });
    const y = yanitYap(6, { 2: "ocean", 4: "desk" }, [kisili, kayit(4)]);
    const film = kopyaFilm(y); Object.assign(film.sahneler[2], ek); Object.assign(film.sahneler[4], ek);
    hazir(U, [kisili, kayit(4)], { 2: "ocean", 4: "desk" }, film);
    const g = dugmeAl(U, 2);
    const m = EN ? "This clip shows people; avoid numbers or claims over it." : "Bu klipte insan var; üstüne rakam ya da iddia yazma.";
    assert.equal(g.uy.textContent, beklenen ? m : "", JSON.stringify(ek));
    assert.equal(g.uy.hidden, !beklenen);
    assert.equal(g.uy.childNodes.length, 0);
    const g4 = dugmeAl(U, 4);
    assert.equal(g4.uy.hidden, true, "kişisiz klipte uyarı yok");
  }
});

test("klip değişimi: ücretsiz son hak / kredi kullanıldı metinleri; kredi varsa OZ.yanit; kredi_yetersiz + isleniyor metinleri (TR/EN)", async () => {
  const vakalar = [
    [{ ok: true, klip: [kayit(2, 5001), kayit(4)], charged: false, ucretsiz_kalan: 1 }, "Klip değiştirildi.", "Clip changed.", 0],
    [{ ok: true, klip: [kayit(2, 5002), kayit(4)], charged: false, ucretsiz_kalan: 0 }, "Klip değiştirildi. Bu sahnede sonraki değişimler kredi ister.", "Clip changed. Further changes in this scene use credits.", 0],
    [{ ok: true, klip: [kayit(2, 5003), kayit(4)], charged: true, ucretsiz_kalan: 0, kredi: { harcanan: 5, kalan: 95 } }, "Klip değiştirildi. Kredi kullanıldı.", "Clip changed. Credits used.", 1],
  ];
  for (const [z, tr, en, ny] of vakalar) for (const EN of [false, true]) {
    KL.kur([], { kirli: null }); yanitlar = []; duyular = [];
    const U = arayuz({ EN }); hazir(U);
    cevap = () => Promise.resolve(z);
    const g = dugmeAl(U, 2); g.b.click(); await bekle();
    assert.equal(g.not.textContent, EN ? en : tr);
    assert.equal(yanitlar.length, ny);
    if (ny) assert.deepEqual(yanitlar[0].kredi, { harcanan: 5, kalan: 95 });
  }
  for (const [kod, tr, en] of [
    ["kredi_yetersiz", "Krediniz yetmiyor; her sahnede ilk 2 klip değişimi ücretsiz, sonrası kredi ister.", "Not enough credits; the first 2 clip changes per scene are free, then they use credits."],
    ["isleniyor", "Bu sahne için başka bir değişim sürüyor; biraz sonra yeniden dene.", "Another change is running for this scene; try again shortly."],
  ]) for (const EN of [false, true]) {
    KL.kur([], { kirli: null });
    const U = arayuz({ EN }); hazir(U);
    cevap = () => Promise.reject({ kod });
    const g = dugmeAl(U, 2); g.b.click(); await bekle();
    assert.equal(g.not.textContent, EN ? en : tr);
    assert.deepEqual(kurlar.at(-1), ["2:1002", "4:1004"]);
  }
});

/* ---------- F6: aivideo-ozel klip bayrağı ---------- */
test("aivideo-ozel ayarla: tam kota yanıtında klip_acik yoksa klip false'a düşer; kısmi {kalan} bayrağa dokunmaz", () => {
  const OZ = req(OZY);
  const c = { w: { console: { warn() {} } }, EN: false, T: t => t, el: () => null, uid: p => p, sayi: v => (typeof v === "number" && Number.isFinite(v) ? v : null), duyur() {} };
  const o = OZ.kur(c);
  o.ayarla({ birim: 5, kalan: 40, yaratici_acik: true, klip_acik: true });
  assert.equal(o.K().klip, true);
  o.ayarla({ kalan: 30 });
  assert.equal(o.K().klip, true, "kısmi yanıt bayrağı korur");
  o.ayarla({ birim: 5, kalan: 30, yaratici_acik: true });
  assert.equal(o.K().klip, false, "sunucu bayrağı kapattı → düşer");
  o.ayarla({ birim: 5, kalan: 30, yaratici_acik: true, klip_acik: "1" });
  assert.equal(o.K().klip, false, "yalnız true açar");
  o.ayarla({ birim: 5, kalan: 30, yaratici_acik: false, klip_acik: true });
  assert.equal(o.K().klip, true);
  assert.equal(o.K().acik, false);
});
