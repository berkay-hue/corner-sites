// node --test src/aivideo-f14-5-arayuz.test.mjs — F14-5 "Gerçek video" arayüzü (sites/app.socialmediacorner.co/assets/aivideo-klip-arayuz.js)
// + kancalar: atıf satırı (yalnız https, rel/target, textContent), anahtar (bayrak + Yaratıcı + işaret), plan yanıtı → düzenleyici eşleşmesi
// (sorgu denetimi, yanlış proje), sahne taşıma/silme/kopya/yerinde değişim sonrası esitle, "Klibi değiştir" dalları + bayat yanıt bekçisi,
// motor kancası modülsüz/modüllü birebir, dışa aktarma bekleme kancası, Yayınla açıklaması (_atifEkle), aivideo.js satır tavanı.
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
function arayuz({ klip = true, EN = false, istek } = {}) {
  const OZ = { K: () => ({ klip }), istek: istek || ((g, ms) => { istekler.push([g, ms]); return cevap(g); }) };
  return A.kur({ d, EN, OZ, KL: KLs, duyur: m => duyular.push(m), hataYazi: e => "genel:" + (e && e.kod) });
}
beforeEach(() => { kurlar = []; istekler = []; duyular = []; cevap = () => Promise.resolve({ ok: false, durum: "yok" }); KL.kur([], { kirli: null }); });

/* ---------- atıf ---------- */
test("atifTekil/atifMetni: yazar başına tek satır, yalnız https adres, kontrol karakteri atılır; boş liste → ''", () => {
  const L = [
    { yazar: "Ali  Veli", yazar_url: "https://www.pexels.com/@ali", pexels_url: "https://www.pexels.com/video/1/" },
    { yazar: "Ali Veli 2", yazar_url: "https://www.pexels.com/@ali", pexels_url: "https://www.pexels.com/video/2/" },
    { yazar: "Ayşe\u0007", yazar_url: "javascript:alert(1)", pexels_url: "http://www.pexels.com/video/3/" },
    { yazar: "ayşe", yazar_url: "", pexels_url: "" },
    { yazar: "", yazar_url: "", pexels_url: "https://www.pexels.com/video/9/" },
    null, "x",
  ];
  const T = A.atifTekil(L);
  assert.deepEqual(T, [
    { yazar: "Ali Veli", yazar_url: "https://www.pexels.com/@ali", pexels_url: "https://www.pexels.com/video/1/" },
    { yazar: "Ayşe", yazar_url: "", pexels_url: "" },
    { yazar: "", yazar_url: "", pexels_url: "https://www.pexels.com/video/9/" },
  ]);
  assert.equal(A.atifMetni(L), "Video: Ali Veli / Pexels\nVideo: Ayşe / Pexels\nVideo: Pexels");
  assert.equal(A.atifMetni([]), "");
  assert.equal(A.atifMetni(null), "");
  for (const u of ["http://a.b", "https://a b", "https://a\"b", "https://<x>", "//a.b", "https://" + "a".repeat(500)]) assert.equal(A.httpsMi(u), false, u);
  assert.equal(A.httpsMi("https://www.pexels.com/@a"), true);
});

test("atifSatiri: <a> yalnız https, rel=noopener nofollow, target=_blank; metin düğümleri; boşsa gizli ve boş", () => {
  const p = A.atifSatiri(d, [
    { yazar: "<b>Ali</b>", yazar_url: "https://www.pexels.com/@ali", pexels_url: "https://www.pexels.com/video/1/" },
    { yazar: "Can", yazar_url: "javascript:x", pexels_url: "" },
  ]);
  assert.equal(p.className, "ipucu av-klip-atif");
  assert.equal(p.hidden, false);
  assert.equal(p.textContent, "Video: <b>Ali</b> / Pexels · Video: Can / Pexels");
  const a = p.childNodes.filter(x => x.tagName === "a");
  assert.equal(a.length, 2, "Can'ın ve ikinci Pexels'in adresi yok → bağlantı değil düz metin");
  for (const x of a) { assert.equal(x.attr.rel, "noopener nofollow"); assert.equal(x.attr.target, "_blank"); assert.match(x.attr.href, /^https:\/\//); }
  assert.equal(a[0].textContent, "<b>Ali</b>");
  assert.equal(a[0].childNodes.length, 0, "ad textContent ile, HTML ayrıştırılmaz");
  // aynı kaba yeniden: önce boşaltılır; boş liste → gizli
  A.atifSatiri(d, [], p);
  assert.equal(p.childNodes.length, 0);
  assert.equal(p.hidden, true);
});

/* ---------- anahtar ---------- */
test("anahtar: bayrak kapalıysa ya da Standart kipte gizli; gövdeye klip yalnız Yaratıcı + bayrak + işaretliyken", () => {
  for (const klip of [false, true]) {
    const U = arayuz({ klip });
    const kap = U.anahtar(), i = kap.bul(x => x.tagName === "input");
    assert.equal(kap.hidden, true, "varsayılan gizli");
    assert.equal(i.type, "checkbox"); assert.equal(i.checked, false, "varsayılan kapalı");
    assert.match(kap.textContent, /Gerçek video \(Pexels\)/);
    U.goster(false); assert.equal(kap.hidden, true);
    U.goster(true); assert.equal(kap.hidden, !klip);
    const g = { mod: "plan" };
    assert.deepEqual(U.govde(g, true), { mod: "plan" }, "işaretsiz → gövde aynen");
    i.checked = true;
    assert.deepEqual(U.govde({ mod: "plan" }, true), klip ? { mod: "plan", klip: true } : { mod: "plan" });
    assert.deepEqual(U.govde({ mod: "plan" }, false), { mod: "plan" }, "Standart kip → klip yok");
    U.goster(false);
    assert.deepEqual(U.govde({ mod: "plan" }, true), { mod: "plan" }, "gizli anahtar → klip yok");
  }
  const E = arayuz({ EN: true }).anahtar();
  assert.match(E.textContent, /Real video \(Pexels\)/);
  // KL yoksa bayrak açık sayılmaz
  const U = A.kur({ d, OZ: { K: () => ({ klip: true }) }, KL: null });
  assert.equal(U.acik(), false);
});

/* ---------- plan yanıtı → düzenleyici ---------- */
const yanitYap = (n, q, kl) => ({ film: { sahneler: sahneler(n, q) }, klip: kl });
const kopyaFilm = y => ({ sahneler: y.film.sahneler.map(s => ({ ...s })) });

test("yanit + ac: sorgusu aynı sahneler eşlenir; temizlik sahneyi kaydırırsa/düşürürse ya da 0. sahne → eşlenmez; atıf satırı kurulur", () => {
  const U = arayuz();
  const y = yanitYap(6, { 1: "ocean", 2: "city", 3: "forest", 4: "desk" }, [kayit(1), kayit(2, 2002, "Ad 2"), kayit(3), kayit(4), kayit(0), kayit(5), { sahne_i: "x" }]);
  U.yanit(y, "p1");
  const film = kopyaFilm(y);
  film.sahneler[3].klip = "tree"; // temizlik sorguyu değiştirdi → video binmez
  const P = { id: "p1", film };
  const at = U.ac(P, null);
  assert.deepEqual(kurlar.at(-1), ["1:1001", "2:2002", "4:1004"]);
  assert.equal(at.hidden, false);
  assert.equal(at.textContent, "Video: Ad 1 / Pexels · Video: Ad 2 / Pexels · Video: Ad 4 / Pexels");
  assert.equal(U.metin(), "Video: Ad 1 / Pexels\nVideo: Ad 2 / Pexels\nVideo: Ad 4 / Pexels");
  // aynı yanıt ikinci kez açılmaz (bekleyen tüketildi)
  const at2 = U.ac({ id: "p1", film: kopyaFilm(y) }, null);
  assert.deepEqual(kurlar.at(-1), []);
  assert.equal(at2.hidden, true);
  assert.equal(U.metin(), "");
});

test("yanit: başka projeye açılan düzenleyici ya da klipsiz yanıt → kur([]), atıf gizli, metin ''", () => {
  const U = arayuz();
  U.yanit(yanitYap(4, { 1: "ocean" }, [kayit(1)]), "p1");
  U.ac({ id: "p2", film: { sahneler: sahneler(4, { 1: "ocean" }) } }, null);
  assert.deepEqual(kurlar.at(-1), []);
  U.yanit(yanitYap(4, { 1: "ocean" }, undefined), "p3");
  const at = U.ac({ id: "p3", film: { sahneler: sahneler(4, { 1: "ocean" }) } }, null);
  assert.deepEqual(kurlar.at(-1), []);
  assert.equal(at.hidden, true);
  // sunucu filmi sorgusuz sahneye kayıt → atılır
  U.yanit(yanitYap(4, {}, [kayit(1)]), "p4");
  U.ac({ id: "p4", film: { sahneler: sahneler(4, { 1: "ocean" }) } }, null);
  assert.deepEqual(kurlar.at(-1), []);
});

test("esitle: yer değiştirme dizini izler; silme düşürür; kopya klipsiz; yerinde yeni nesne (düzenleme) aynı sorguyla yeniden bağlanır", () => {
  const U = arayuz();
  const y = yanitYap(6, { 1: "ocean", 2: "city", 4: "desk" }, [kayit(1), kayit(2), kayit(4)]);
  U.yanit(y, "p");
  const P = { id: "p", film: kopyaFilm(y) };
  U.ac(P, null);
  assert.deepEqual(kurlar.at(-1), ["1:1001", "2:1002", "4:1004"]);
  const n0 = kurlar.length;
  assert.equal(U.esitle(), false, "değişiklik yok → yeniden kurulmaz");
  assert.equal(kurlar.length, n0);
  // 1 ↔ 3 yer değiştir
  const S = P.film.sahneler;
  [S[1], S[3]] = [S[3], S[1]];
  assert.equal(U.esitle(), true);
  assert.deepEqual(kurlar.at(-1), ["2:1002", "3:1001", "4:1004"]);
  // yerinde düzenleme: 2. sahne yeni nesne, sorgu aynı → bağ korunur
  S[2] = { ...S[2], ad: "duzenlendi" };
  assert.equal(U.esitle(), false, "aynı kayıtlar → kur yok");
  // yerinde düzenleme: sorgu değişti → klip düşer
  S[4] = { ...S[4], klip: "other" };
  U.esitle();
  assert.deepEqual(kurlar.at(-1), ["2:1002", "3:1001"]);
  // kopya: aynı sorgulu yeni sahne eklenir → kopya klipsiz, ötekiler kayar
  S.splice(3, 0, { ...S[3] });
  U.esitle();
  assert.deepEqual(kurlar.at(-1), ["2:1002", "4:1001"]);
  // silme: 2. sahne gider → kaydı düşer, öteki dizini izler
  S.splice(2, 1);
  U.esitle();
  assert.deepEqual(kurlar.at(-1), ["3:1001"]);
  // F16: sahne 0'a taşınırsa (kapak/ilk sahne) klip artık korunur (arka plan sürekliliği: kapak da klip alabilir; eski beklenti [] idi)
  const s = S.splice(3, 1)[0]; S.unshift(s);
  U.esitle();
  assert.deepEqual(kurlar.at(-1), ["0:1001"]);
  assert.equal(U.metin(), "Video: Ad 1 / Pexels");
});

test("revize (tüm film yeni nesneler, aynı uzunluk): aynı sorgulu sahneler yeniden bağlanır; farklı uzunluk → düşer", () => {
  const U = arayuz();
  const y = yanitYap(5, { 1: "ocean", 3: "desk" }, [kayit(1), kayit(3)]);
  U.yanit(y, "p");
  const P = { id: "p", film: kopyaFilm(y) };
  U.ac(P, null);
  P.film = kopyaFilm(y); P.film.sahneler[3].klip = "baska";
  U.esitle();
  assert.deepEqual(kurlar.at(-1), ["1:1001"]);
  P.film = { sahneler: [...kopyaFilm(y).sahneler, { tur: "kapanis" }] };
  U.esitle();
  assert.deepEqual(kurlar.at(-1), []);
});

test("kapat → kur([]) ve sonraki esitle sessiz; birak → SmcAvKlip.birak", () => {
  const U = arayuz();
  const y = yanitYap(4, { 2: "ocean" }, [kayit(2)]);
  U.yanit(y, "p"); U.ac({ id: "p", film: kopyaFilm(y) }, null);
  assert.deepEqual(kurlar.at(-1), ["2:1002"]);
  U.kapat();
  assert.deepEqual(kurlar.at(-1), []);
  const n = kurlar.length;
  assert.equal(U.esitle(), false);
  assert.equal(kurlar.length, n);
  assert.equal(U.dugme(2), null);
  assert.doesNotThrow(() => U.birak());
});

/* ---------- Klibi değiştir ---------- */
function hazir(U, opt = {}) {
  const y = yanitYap(6, { 2: "ocean", 4: "desk" }, [kayit(2), kayit(4)]);
  U.yanit(y, "proje-deg-1");
  const P = { id: "proje-deg-1", film: kopyaFilm(y) };
  const kirli = [];
  const at = U.ac(P, i => kirli.push(i));
  return { P, kirli, at, ...opt };
}
const dugmeAl = (U, i) => { const k = U.dugme(i); return k && { k, b: k.bul(x => x.tagName === "button"), not: k.bul(x => x.tagName === "p") }; };

test("dugme: klipsiz sahnede yok; tıklama sunucu dizinini gönderir (sahne taşındıktan sonra da), başarıda kayıt + atıf yenilenir", async () => {
  const U = arayuz();
  const { P, kirli, at } = hazir(U);
  assert.equal(U.dugme(1), null);
  assert.equal(U.dugme(0), null);
  // 2. sahneyi 1'e taşı: düğme şimdiki dizinde, istek sunucu dizinini (2) taşır
  const S = P.film.sahneler; [S[1], S[2]] = [S[2], S[1]]; U.esitle();
  const g = dugmeAl(U, 1);
  assert.ok(g);
  assert.equal(g.b.textContent, "Klibi değiştir");
  assert.equal(g.b.type, "button");
  assert.equal(g.b.className, "btn btn-cizgi btn-kucuk");
  assert.equal(g.not.attr.role, "status");
  cevap = () => Promise.resolve({ ok: true, klip: [kayit(2, 7777, "Yeni Kisi"), kayit(4)] });
  g.b.click();
  assert.equal(g.b.attr["aria-busy"], "true"); assert.equal(g.b.disabled, true);
  g.b.click(); // meşgulken ikinci istek yok
  assert.equal(istekler.length, 1);
  assert.deepEqual(istekler[0], [{ mod: "klip_degistir", klip: true, proje_id: "proje-deg-1", sahne_i: 2 }, 20000]);
  await bekle();
  assert.equal(g.b.attr["aria-busy"], undefined); assert.equal(g.b.disabled, false);
  assert.equal(g.not.textContent, "Klip değiştirildi.");
  assert.deepEqual(duyular, ["Klip değiştirildi."]);
  assert.deepEqual(kurlar.at(-1), ["1:7777", "4:1004"]);
  assert.deepEqual(kirli, [1]);
  assert.equal(at.textContent, "Video: Yeni Kisi / Pexels · Video: Ad 4 / Pexels");
});

test("dugme: sinir / yok / daily_limit / busy / zaman / not_found / öteki hata metinleri (TR + EN)", async () => {
  const vakalar = [
    [() => Promise.resolve({ ok: false, durum: "sinir" }), "Bu sahne için klip değiştirme sınırına ulaşıldı.", "This scene has reached its clip change limit."],
    [() => Promise.resolve({ ok: false, durum: "yok" }), "Bu sahne için başka uygun klip bulunamadı.", "No other suitable clip was found for this scene."],
    [() => Promise.reject({ kod: "daily_limit" }), "Bugünkü gerçek video hakkın bitti; yarın yenilenir.", "Today's real video allowance is used up; it renews tomorrow."],
    [() => Promise.reject({ kod: "busy" }), "Video kaynağına şu an ulaşılamadı; biraz sonra yeniden dene.", "The video source is unavailable right now; try again shortly."],
    [() => Promise.reject({ kod: "zaman" }), "Video kaynağına şu an ulaşılamadı; biraz sonra yeniden dene.", "The video source is unavailable right now; try again shortly."],
    [() => Promise.reject({ kod: "not_found" }), "Bu filmin klip kaydı bulunamadı; videoyu yeniden oluşturman gerekebilir.", "No clip record was found for this video; you may need to create it again."],
    [() => Promise.reject({ kod: "forbidden" }), "genel:forbidden", "genel:forbidden"],
  ];
  for (const [f, tr, en] of vakalar) for (const EN of [false, true]) {
    KL.kur([], { kirli: null }); kurlar = []; duyular = [];
    const U = arayuz({ EN }); hazir(U);
    cevap = f;
    const g = dugmeAl(U, 2);
    g.b.click(); await bekle();
    assert.equal(g.not.textContent, EN ? en : tr);
    assert.deepEqual(duyular, [EN ? en : tr]);
    assert.equal(g.b.disabled, false);
    assert.deepEqual(kurlar.at(-1), ["2:1002", "4:1004"], "başarısızlıkta kayıt aynen");
  }
});

test("dugme: düzenleyici kapanır ya da yeniden açılırsa geç gelen yanıt yok sayılır (bayat bekçi)", async () => {
  for (const son of ["kapat", "ac"]) {
    let coz;
    const U = arayuz({ istek: () => new Promise(r => { coz = r; }) });
    hazir(U);
    const g = dugmeAl(U, 2);
    g.b.click();
    if (son === "kapat") U.kapat(); else U.ac({ id: "baska", film: { sahneler: sahneler(3) } }, null);
    const n = kurlar.length;
    coz({ ok: true, klip: [kayit(2, 9999)] }); await bekle();
    assert.equal(kurlar.length, n, son + ": kur çağrılmaz");
    assert.equal(g.not.textContent, "Yeni klip aranıyor…");
    assert.deepEqual(duyular, []);
  }
});

/* ---------- motor kancası: modül yokken / klipsizken çizim birebir; modül varsa sade dalda zeminin hemen ardından çağrılır ---------- */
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

test("motor: SmcAvKlip yokken ve klipCiz hiçbir şey çizmezken kare birebir; varken sade dalda (perde 'sade', sahne dizini) çağrılır", () => {
  const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
  const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
  const r = S.sablonUret("rakamla-anlat", {}, { dil: "tr", sure: 30, tarz: "retro" });
  assert.ok(r.ok);
  const f = r.film;
  f.sahneler = f.sahneler.map((s, i) => ({ ...s, tur: "ozel", ozel: { teknik: "abc", yedek_tur: s.tur, kod_id: "k" + i } }));
  const K = S.sahneKareleri(f, 30), t = (K[2].bas + Math.floor(K[2].kare / 2)) / 30;
  const eski = globalThis.SmcAvKlip;
  try {
    delete globalThis.SmcAvKlip;
    M.ciz(kayitCtx(1080, 1920), f, t, { w: 1080, h: 1920 }); // ölçü önbelleğini ısıt (yazı ölçüsü ilk karede bir kez yapılır)
    const a = kayitCtx(1080, 1920); M.ciz(a, f, t, { w: 1080, h: 1920 });
    const cagri = [];
    globalThis.SmcAvKlip = { klipCiz: (c, i, yt, o) => { cagri.push([i, typeof yt, o && o.perde, c.ctx === b]); return false; } };
    const b = kayitCtx(1080, 1920); M.ciz(b, f, t, { w: 1080, h: 1920 });
    assert.ok(a.log.length > 10);
    assert.deepEqual(b.log, a.log, "modül çizmezse kare birebir");
    assert.deepEqual(cagri, [[2, "number", "sade", true]]);
    // çizen modül: zeminin fillRect'inden hemen sonra, yazılardan önce
    globalThis.SmcAvKlip = { klipCiz: c => { c.ctx.drawImage({ ad: "klip" }, 0, 0, c.w, c.h); return true; } };
    const e = kayitCtx(1080, 1920); M.ciz(e, f, t, { w: 1080, h: 1920 });
    const k = e.log.findIndex(x => x[0] === "drawImage");
    assert.ok(k > 0);
    assert.equal(e.log[k - 1][0], "fillRect", "klip zeminin hemen üstünde");
    assert.ok(e.log.slice(k).some(x => x[0] === "fillText"), "yazılar klibin üstünde");
    // fırlatan modül de olsa motor fırlatmaz mı? klipCiz sözleşmesi fırlatmamak; burada yalnız çağrı sırası denetlenir
  } finally {
    if (eski === undefined) delete globalThis.SmcAvKlip; else globalThis.SmcAvKlip = eski;
  }
});

/* ---------- dışa aktarma + Yayınla açıklaması ---------- */
test("disa: her ozelAl beklemesinin ardından klipBekle; modül yoksa beklemez; yayinMetni pay ile sınır", async () => {
  const src = kaynak("assets/aivideo-disa.js");
  assert.equal((src.match(/await ozelAl\(/g) || []).length, 3);
  assert.equal((src.match(/await klipBekle\(/g) || []).length, 3);
  const D = req("../../sites/app.socialmediacorner.co/assets/aivideo-disa.js");
  const film = { aciklama: "a".repeat(3000), sahneler: [] };
  const m0 = D.yayinMetni(film, { en: false }), m1 = D.yayinMetni(film, { en: false, pay: 24 + 30 });
  assert.equal(D.yayinMetni(film, { en: false }), D.yayinMetni(film), "pay verilmezse eski davranış");
  assert.ok(Array.from(m1).length <= Array.from(m0).length - 30 + 1);
});

test("studyo-kurgu-yayin _atifEkle: atıf yoksa açıklama birebir; varsa boş satırla sona, kontrol karakterleri atılır", () => {
  const window = { document: { documentElement: { getAttribute: () => "tr" }, querySelector: () => null, querySelectorAll: () => [], createElement: () => { throw new Error("DOM yok"); } } };
  vm.runInNewContext(kaynak("assets/studyo-kurgu-yayin.js"), { window, document: window.document, navigator: {}, location: { pathname: "/ai-video" }, fetch: () => { throw new Error("ağ yasak"); }, setTimeout, clearTimeout, Promise, URL: globalThis.URL, TextEncoder, console });
  const f = window.SmcYayin._atifEkle;
  for (const m of ["Merhaba  ", "", "x\n\n"]) for (const a of [undefined, "", "  ", null, 5]) assert.equal(f(m, a), m);
  assert.equal(f("Merhaba  \n", "Video: Ali / Pexels"), "Merhaba\n\nVideo: Ali / Pexels");
  assert.equal(f("", "Video: Ali / Pexels\nVideo: Pexels"), "Video: Ali / Pexels\nVideo: Pexels");
  assert.equal(f("M", "Video:\u0007 Ali\u0000 / Pexels"), "M\n\nVideo: Ali / Pexels");
});

/* ---------- aivideo.js kancaları + sayfalar (birleştirme sonrası) ---------- */
test("aivideo.js: ≤900 satır, tüm F14-5 kancaları KA ile korunur; ai-video sayfalarında iki klip betiği doğru sırada (birleştirme)", () => {
  const src = kaynak("assets/aivideo.js");
  assert.ok(src.split("\n").length <= 900);
  assert.match(src, /var KA=w\.SmcAvKlipArayuz&&w\.SmcAvKlip&&typeof w\.SmcAvKlipArayuz\.kur==='function'\?/);
  for (const k of ["KA)KA.goster(", "if(KA)KA.govde(govde,yar)", "if(KA)KA.yanit(y,pid)", "KA.ac(P,", "if(KA)KA.kapat()", "if(KA&&KA.esitle())cizKare()", "if(KA)KA.esitle()", "KA.dugme(i)", "if(KA)KA.birak()", "atif:KA?KA.metin():''"]) assert.ok(src.includes(k), k);
  /* birleştirme: iki betik de var, her biri bir kez; klip sema'dan sonra motordan önce, klip-arayuz brif'ten sonra aivideo.js'ten önce */
  for (const s of ["ai-video.html", "en/ai-video.html"]) {
    const h = kaynak(s), yer = (y) => h.indexOf('<script src="/assets/' + y + '" defer></script>');
    assert.equal((h.match(/\/assets\/aivideo-klip\.js/g) || []).length, 1, s);
    assert.equal((h.match(/\/assets\/aivideo-klip-arayuz\.js/g) || []).length, 1, s);
    const sema = yer("aivideo-sema.js?v=f11"), klip = yer("aivideo-klip.js?v=f7"), motor = yer("aivideo-motor.js?v=f12");
    const brif = yer("aivideo-brif.js?v=f14"), ka = yer("aivideo-klip-arayuz.js?v=f52"), av = yer("aivideo.js?v=f101");
    assert.ok(sema > 0 && klip > sema && motor > klip, s + ": sema < klip < motor");
    assert.ok(brif > 0 && ka > brif && av > ka, s + ": brif < klip-arayuz < aivideo.js");
  }
  const ar = kaynak("assets/aivideo-klip-arayuz.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""); // yorumlar hariç
  assert.doesNotMatch(ar, /innerHTML|insertAdjacentHTML|outerHTML|document\.write|fetch\(/);
});

/* ---------- F14-6 inceleme: dışa aktarma sürerken ertelenen kur → atıf + kart düğmeleri kur uygulanınca tazelenir ---------- */
test("F14-6: dışa aktarma sürerken başka proje açılır → eski atıf çizilmez, disaBitir'de yeni atıf + düğmeler gelir", () => {
  const U = arayuz();
  const yA = yanitYap(4, { 1: "ocean" }, [kayit(1, 1101, "Alice")]);
  U.yanit(yA, "pA");
  const atA = U.ac({ id: "pA", film: kopyaFilm(yA) }, null);
  assert.equal(atA.textContent, "Video: Alice / Pexels");
  KL.disaBasla();
  try {
    U.kapat();
    const yB = yanitYap(4, { 2: "city" }, [kayit(2, 2202, "Bob")]);
    U.yanit(yB, "pB");
    const atB = U.ac({ id: "pB", film: kopyaFilm(yB) }, null);
    assert.equal(atB.hidden, true, "kilitte eski filmin atıfı yeni satıra yazılmaz");
    assert.equal(atB.textContent, "");
    const k2 = U.dugme(2);
    assert.ok(k2, "kilitte düğme gizli yer tutucu");
    assert.equal(k2.hidden, true);
    assert.equal(k2.childNodes.length, 0);
    const k1 = U.dugme(1);
    assert.equal(k1.hidden, true);
    KL.disaBitir();
    assert.equal(atB.hidden, false);
    assert.equal(atB.textContent, "Video: Bob / Pexels");
    assert.equal(k2.hidden, false);
    assert.equal(k2.bul(x => x.tagName === "button").textContent, "Klibi değiştir");
    assert.equal(k1.hidden, true, "klipsiz sahnenin yer tutucusu gizli kalır");
    // kilit kalktı: sonraki düğmeler doğrudan
    assert.ok(U.dugme(2) && !U.dugme(2).hidden);
    assert.equal(U.dugme(1), null);
  } finally { while (KL.disaMi()) KL.disaBitir(); }
});

test("F14-6: dışa aktarma sürerken Klibi değiştir → atıf eski kalmaz, disaBitir'de yeni yazar; kapatılan düzenleyiciye geri çağrı dokunmaz", async () => {
  const U = arayuz();
  const { at } = hazir(U);
  assert.equal(at.textContent, "Video: Ad 2 / Pexels · Video: Ad 4 / Pexels");
  const g = dugmeAl(U, 2);
  cevap = () => Promise.resolve({ ok: true, klip: [kayit(2, 8888, "Veli"), kayit(4)] });
  KL.disaBasla();
  try {
    g.b.click();
    await bekle();
    assert.equal(g.not.textContent, "Klip değiştirildi.");
    assert.equal(at.textContent, "Video: Ad 2 / Pexels · Video: Ad 4 / Pexels", "kilitte satır yeniden çizilmez (eski kayıt okunmaz)");
    KL.disaBitir();
    assert.equal(at.textContent, "Video: Veli / Pexels · Video: Ad 4 / Pexels");
    // kapatıldıktan sonra uygulanan ertelenmiş kur eski düzenleyicinin geri çağrısını çalıştırmaz
    const U2 = arayuz();
    const h2 = hazir(U2);
    KL.disaBasla();
    const S = h2.P.film.sahneler; S.splice(2, 1); U2.esitle();
    U2.kapat();
    KL.disaBitir();
    assert.equal(KL.atiflar().length, 0);
    assert.equal(h2.at.textContent, "Video: Ad 2 / Pexels · Video: Ad 4 / Pexels");
  } finally { while (KL.disaMi()) KL.disaBitir(); }
});
