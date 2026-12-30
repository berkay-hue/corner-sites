// node --test src/aivideo-f13-puan-istemci.test.mjs — F13-1 istemci: AI Video puanlama arayüzü (aivideo-puan.js) + yönetim Puanlar bölümü:
//   1) yıldız grubu: radiogroup + 5 radio, TR/EN aria-label, roving tabindex, oklar sarar, Home/End; seçili yıldıza tekrar basmak = 0 (sil)
//   2) gövde sözleşmesi: sahne_i yalnız sahnede, not sahnede hiç yok, yildiz 0'da etiket/not yok, not 280 kod noktasına kırpılır
//   3) kart akışı (sahte fetch + elle saat): Bearer + omit + no-store, art arda tıklama tek istek, aynı yıldız = sil, çip en çok 6
//   4) sahne: Beğendim (5) / Beğenmedim (1), aynı düğme = 0, etiketler oy yönüne göre süzülür
//   5) depo.yukle: puanlar yanıtı film/istem/sahne alanlarını doldurur; bekleyen istem puanı yalnız sunucuda yoksa gönderilir
//   6) hata durumları (503/429/404/ağ/413): kibar mesaj, son kayıtlı duruma geri dönüş, hiçbir istisna sızmaz
//   7) aivideo.js bağlantısı (≤900 satır, tek fetch), CSS yalnız token, ?v sabitleri ve betik sırası
//   8) yönetim Puanlar: iki grup (yönetim önce), not yalnız düz metin, 503 sessiz not
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PUAN_ETIKET } from "./aivideo-puan-etiket.js";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/";
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const PU = req(KOK + "assets/aivideo-puan.js");
const ET = req(KOK + "assets/aivideo-puan-etiket.js");
const PUJS = oku("assets/aivideo-puan.js");
const JS = oku("assets/aivideo.js");
const CSS = oku("assets/aivideo.css");

/* ---------- küçük sahte DOM (yalnız bileşenin kullandığı yüzey) ---------- */
class Dugum {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.childNodes = []; this.attr = {}; this.dinle = {}; this.className = ""; this._t = ""; this.hidden = false; this.parentNode = null; this.value = ""; }
  appendChild(x) { if (x.parentNode) x.parentNode.childNodes.splice(x.parentNode.childNodes.indexOf(x), 1); x.parentNode = this; this.childNodes.push(x); return x; }
  setAttribute(k, v) { this.attr[k] = String(v); }
  getAttribute(k) { return k in this.attr ? this.attr[k] : null; }
  removeAttribute(k) { delete this.attr[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tetikle(t, e = {}) { (this.dinle[t] || []).forEach((f) => f(e)); }
  click() { this.tetikle("click"); }
  tus(key) { let onlendi = false; this.tetikle("keydown", { key, preventDefault() { onlendi = true; } }); return onlendi; }
  focus() { Dugum.odak = this; }
  set textContent(v) { this._t = String(v); this.childNodes = []; }
  get textContent() { return this._t + this.childNodes.map((c) => c.textContent).join(""); }
  get isConnected() { return true; }
  tum(f, l = []) { this.childNodes.forEach((c) => { if (f(c)) l.push(c); c.tum(f, l); }); return l; }
  sinif(s) { return this.tum((c) => (" " + c.className + " ").includes(" " + s + " ")); }
}
const d = { createElement: (t) => new Dugum(t) };

/* elle saat: kur() kuyruğa alır, akit() hepsini çalıştırır */
function saat() {
  let n = 0; const q = new Map();
  return { kur(f) { q.set(++n, f); return n; }, sil(t) { q.delete(t); }, bekleyen: () => q.size,
    akit() { const l = [...q.values()]; q.clear(); l.forEach((f) => f()); } };
}
const bekle = () => new Promise((r) => setTimeout(r, 0));
async function sindir() { for (let i = 0; i < 6; i++) await bekle(); }

/* sahte fetch: yanit(govde) → {s, y} | "ag" */
function ortam({ yanit = () => ({ s: 200, y: { ok: true, puan: {} } }), EN = false, jeton = "tok123" } = {}) {
  const cagri = [];
  const w = {
    document: d, TextEncoder, AbortController,
    setTimeout: () => 0, clearTimeout() {},
    fetch(url, o) {
      const g = JSON.parse(o.body); cagri.push({ url, o, g });
      const r = yanit(g);
      if (r === "ag") return Promise.reject(new TypeError("Failed to fetch"));
      return Promise.resolve({ status: r.s, json: () => Promise.resolve(r.y) });
    },
  };
  const Z = saat();
  const P = PU.kur({ w, d, api: "https://api.ornek.test", jeton: () => jeton, EN, E: ET, zaman: Z });
  return { P, Z, cagri, w };
}

/* ---------- 1) yıldız grubu ---------- */
test("yıldız: radiogroup, 5 radio, TR/EN aria-label, roving tabindex, oklar sarar, Home/End, aynı yıldız = 0", () => {
  const { P } = ortam();
  const degerler = [];
  const Y = P.yildizlar("Video puanı", (n) => degerler.push(n));
  assert.equal(Y.kok.getAttribute("role"), "radiogroup");
  assert.equal(Y.kok.getAttribute("aria-label"), "Video puanı");
  assert.equal(Y.dugmeler.length, 5);
  Y.dugmeler.forEach((b, i) => {
    assert.equal(b.getAttribute("role"), "radio");
    assert.equal(b.type, "button");
    assert.equal(b.getAttribute("aria-label"), `${i + 1} yıldız`);
    assert.equal(b.getAttribute("aria-checked"), "false");
    assert.ok(b.className.includes("av-puan-y"));
  });
  // boşken yalnız ilk yıldız sekme sırasında
  assert.deepEqual(Y.dugmeler.map((b) => b.tabIndex), [0, -1, -1, -1, -1]);
  Y.dugmeler[3].click();
  assert.equal(Y.oku(), 4);
  assert.deepEqual(Y.dugmeler.map((b) => b.getAttribute("aria-checked")), ["false", "false", "false", "true", "false"]);
  assert.deepEqual(Y.dugmeler.map((b) => b.getAttribute("data-dolu")), ["1", "1", "1", "1", "0"]);
  assert.deepEqual(Y.dugmeler.map((b) => b.tabIndex), [-1, -1, -1, 0, -1]);
  // oklar: sağ/yukarı artırır, 5'ten 1'e sarar; sol/aşağı azaltır, 1'den 5'e sarar; odak seçilene geçer
  assert.ok(Y.dugmeler[3].tus("ArrowRight")); assert.equal(Y.oku(), 5); assert.equal(Dugum.odak, Y.dugmeler[4]);
  Y.dugmeler[4].tus("ArrowUp"); assert.equal(Y.oku(), 1);
  Y.dugmeler[0].tus("ArrowLeft"); assert.equal(Y.oku(), 5);
  Y.dugmeler[4].tus("ArrowDown"); assert.equal(Y.oku(), 4);
  Y.dugmeler[3].tus("Home"); assert.equal(Y.oku(), 1);
  Y.dugmeler[0].tus("End"); assert.equal(Y.oku(), 5);
  assert.equal(Y.dugmeler[4].tus("a"), false, "başka tuş yok sayılır");
  assert.equal(Y.oku(), 5);
  // seçili yıldıza tekrar basmak = 0 (sil), sekme sırası ilk yıldıza döner
  Y.dugmeler[4].click();
  assert.equal(Y.oku(), 0);
  assert.ok(Y.dugmeler.every((b) => b.getAttribute("aria-checked") === "false" && b.getAttribute("data-dolu") === "0"));
  assert.deepEqual(Y.dugmeler.map((b) => b.tabIndex), [0, -1, -1, -1, -1]);
  assert.deepEqual(degerler, [4, 5, 1, 5, 4, 1, 5, 0]);
  // EN etiketleri
  const E = ortam({ EN: true }).P.yildizlar("Video rating", () => {});
  assert.deepEqual(E.dugmeler.map((b) => b.getAttribute("aria-label")), ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"]);
});

/* ---------- 2) gövde sözleşmesi ---------- */
test("gövde: sahne_i yalnız sahnede, not sahnede yok, yildiz 0'da etiket/not yok, not 280 kod noktası", () => {
  const { P } = ortam();
  assert.deepEqual(P.govdeKur(7, "istem", null, { yildiz: 4, etiketler: ["brif_iyi"], not: "  güzel  " }),
    { mod: "puan", proje_id: 7, hedef: "istem", yildiz: 4, etiketler: ["brif_iyi"], not: "güzel" });
  assert.deepEqual(P.govdeKur(7, "film", null, { yildiz: 3, etiketler: [], not: "" }),
    { mod: "puan", proje_id: 7, hedef: "film", yildiz: 3, etiketler: [], not: "" });
  assert.deepEqual(P.govdeKur(7, "sahne", 2, { yildiz: 1, etiketler: ["metin_binmis"], not: "gizli kalmalı" }),
    { mod: "puan", proje_id: 7, hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis"] });
  // sil: yalnız kimlik + yildiz 0
  assert.deepEqual(P.govdeKur(7, "film", null, { yildiz: 0, etiketler: ["renk_guzel"], not: "x" }), { mod: "puan", proje_id: 7, hedef: "film", yildiz: 0 });
  assert.deepEqual(P.govdeKur(7, "sahne", 0, { yildiz: 0, etiketler: [] }), { mod: "puan", proje_id: 7, hedef: "sahne", sahne_i: 0, yildiz: 0 });
  // en çok 6 etiket; not 280 kod noktası (emoji tek sayılır)
  const g = P.govdeKur(1, "film", null, { yildiz: 2, etiketler: ["a", "b", "c", "d", "e", "f", "g"], not: "😀".repeat(300) });
  assert.equal(g.etiketler.length, 6);
  assert.equal(Array.from(g.not).length, 280);
  assert.equal(PU.GOVDE_MAX, 1024);
  assert.ok(Object.isFrozen(PU));
});

test("etiket kopyası: worker listesiyle kod/hedef/yön sırası birebir, her etikette TR+EN ad", () => {
  assert.deepEqual(ET.ETIKETLER.map((x) => [x.kod, [...x.hedef], x.yon]), PUAN_ETIKET.map((x) => [x.kod, [...x.hedef], x.yon]));
  assert.ok(ET.ETIKETLER.every((x) => x.ad_tr && x.ad_en && ET.ad(x.kod, "tr") === x.ad_tr && ET.ad(x.kod, "en") === x.ad_en));
  for (const h of ["istem", "film", "sahne"]) assert.ok(ET.hedefIcin(h).length > 0, h);
  assert.equal(ET.ETIKET_MAX, 6); assert.equal(ET.NOT_MAX, 280);
});

/* ---------- 3) kart akışı ---------- */
test("film kartı: yıldız → 700 ms sonra tek istek (Bearer, omit, no-store); aynı yıldız = sil; ek alanlar yıldızla açılır", async () => {
  const { P, Z, cagri } = ortam({ yanit: (g) => ({ s: 200, y: g.yildiz ? { ok: true, puan: g } : { ok: true, silindi: true } }) });
  const K = P.kart({ hedef: "film", pid: () => 42 });
  assert.equal(K.kok.tagName, "SECTION");
  assert.equal(K.kok.getAttribute("data-hedef"), "film");
  const h = K.kok.childNodes[0];
  assert.equal(h.tagName, "H3"); assert.equal(h.textContent, "Bu video nasıl?");
  assert.equal(K.kok.getAttribute("aria-labelledby"), h.id);
  const ek = K.kok.sinif("av-puan-ek")[0], dur = K.kok.sinif("av-puan-durum")[0];
  assert.equal(ek.hidden, true, "puan yokken etiket/not gizli");
  assert.equal(dur.getAttribute("role"), "status");
  assert.equal(K.not.getAttribute("maxlength"), "280");
  assert.ok(K.not.getAttribute("aria-describedby"));
  // art arda iki tıklama tek isteğe birleşir
  K.Y.dugmeler[1].click(); K.Y.dugmeler[3].click();
  assert.equal(ek.hidden, false);
  assert.equal(cagri.length, 0, "hemen gönderilmez");
  Z.akit(); await sindir();
  assert.equal(cagri.length, 1);
  const c = cagri[0];
  assert.equal(c.url, "https://api.ornek.test/gen/aivideo");
  assert.equal(c.o.method, "POST");
  assert.equal(c.o.headers.Authorization, "Bearer tok123");
  assert.equal(c.o.credentials, "omit"); assert.equal(c.o.cache, "no-store");
  assert.deepEqual(c.g, { mod: "puan", proje_id: 42, hedef: "film", yildiz: 4, etiketler: [], not: "" });
  assert.equal(dur.textContent, "Kaydedildi.", "UX bölüm 8: tek duyuru");
  // etiket + not; Yorumu kaydet hemen gönderir (F15: çip kendiliğinden kaydetmez)
  const cip = K.C.dugmeler.find((b) => b.getAttribute("data-kod") === "renk_guzel");
  assert.equal(cip.getAttribute("aria-pressed"), "false");
  cip.click(); assert.equal(cip.getAttribute("aria-pressed"), "true");
  K.not.value = "Renkler çok iyi";
  const kd = K.kok.tum((x) => x.tagName === "BUTTON" && x.textContent === "Yorumu kaydet")[0];
  kd.click(); await sindir();
  assert.equal(cagri.length, 2);
  assert.deepEqual(cagri[1].g, { mod: "puan", proje_id: 42, hedef: "film", yildiz: 4, etiketler: ["renk_guzel"], not: "Renkler çok iyi" });
  assert.equal(Z.bekleyen(), 0, "Yorumu kaydet bekleyen saati iptal eder");
  // aynı yıldız = sil: etiket/not temizlenir, ek alan kapanır, gövde yalnız yildiz 0
  K.Y.dugmeler[3].click();
  assert.equal(K.Y.oku(), 0); assert.equal(ek.hidden, true); assert.equal(K.not.value, ""); assert.deepEqual(K.C.oku(), []);
  Z.akit(); await sindir();
  assert.deepEqual(cagri[2].g, { mod: "puan", proje_id: 42, hedef: "film", yildiz: 0 });
  assert.equal(dur.textContent, "Puan silindi.");
  // değişiklik yoksa istek yok
  K.Y.dugmeler[2].click(); K.Y.dugmeler[2].click(); Z.akit(); await sindir();
  assert.equal(cagri.length, 3, "kayıtlı ile aynı durum gönderilmez");
});

test("çipler: en çok 6, yedincide uyarı ve diğerleri aria-disabled; olumlu/olumsuz iki etiketli grup", () => {
  const { P } = ortam();
  const K = P.kart({ hedef: "film", pid: () => 1 });
  K.Y.dugmeler[2].click();
  const gruplar = K.kok.sinif("av-puan-grup");
  assert.equal(gruplar.length, 2);
  gruplar.forEach((g) => { assert.equal(g.getAttribute("role"), "group"); assert.equal(g.getAttribute("aria-labelledby"), g.childNodes[0].id); });
  assert.deepEqual(gruplar.map((g) => g.childNodes[0].textContent), ["İyi olan", "Sorunlu olan"]);
  const B = K.C.dugmeler;
  assert.ok(B.every((b) => b.className === "btn btn-cizgi btn-kucuk av-puan-cip"));
  assert.ok(B.length > 6);
  B.slice(0, 6).forEach((b) => b.click());
  assert.equal(K.C.oku().length, 6);
  assert.ok(B.slice(6).every((b) => b.getAttribute("aria-disabled") === "true"));
  B[6].click();
  assert.equal(K.C.oku().length, 6, "aria-disabled çip seçilmez (klavyeyle de)");
  assert.equal(B[6].getAttribute("aria-pressed"), "false");
  assert.match(K.kok.sinif("av-puan-durum")[0].textContent, /En çok 6 etiket/);
  B[0].click();
  assert.ok(B.every((b) => b.getAttribute("aria-disabled") === null));
});

test("istem kartı proje yokken: istek yok, 'video oluşturulunca' notu; durum() bekleyen puanı verir", async () => {
  const { P, Z, cagri } = ortam();
  const K = P.kart({ hedef: "istem", pid: () => null });
  assert.equal(K.kok.childNodes[0].textContent, "Bu istem nasıl?");
  assert.equal(K.durum(), null);
  K.Y.dugmeler[4].click();
  K.C.dugmeler.find((b) => b.getAttribute("data-yon") === "arti").click();
  Z.akit(); await sindir();
  assert.equal(cagri.length, 0);
  assert.match(K.kok.sinif("av-puan-durum")[0].textContent, /video oluşturulunca/);
  const p = K.durum();
  assert.equal(p.yildiz, 5); assert.equal(p.etiketler.length, 1);
  assert.ok(ET.bul(p.etiketler[0]).hedef.includes("istem"));
  K.sifirla(); assert.equal(K.durum(), null); assert.equal(K.Y.oku(), 0);
});

/* ---------- 4) sahne ---------- */
test("sahne: Beğendim 5 / Beğenmedim 1 (aria-pressed), aynı düğme = 0; etiketler oy yönüne göre; gövdede sahne_i var, not yok", async () => {
  const { P, Z, cagri } = ortam({ yanit: (g) => ({ s: 200, y: g.yildiz ? { ok: true, puan: g } : { ok: true, silindi: true } }) });
  const S = P.sahne({ i: 2, pid: () => 9 });
  assert.equal(S.kok.getAttribute("role"), "group");
  assert.equal(S.kok.getAttribute("aria-label"), "Sahne 3 puanı");
  assert.equal(S.up.getAttribute("data-oy"), "5"); assert.equal(S.dn.getAttribute("data-oy"), "1");
  assert.equal(S.up.getAttribute("aria-pressed"), "false");
  assert.equal(S.ay.tagName, "DETAILS"); assert.equal(S.ay.hidden, true, "oy yokken etiket paneli gizli");
  S.up.click();
  assert.equal(S.up.getAttribute("aria-pressed"), "true"); assert.equal(S.dn.getAttribute("aria-pressed"), "false");
  assert.equal(S.ay.hidden, false);
  const grup = S.C.kok.childNodes;
  assert.deepEqual(grup.map((g) => g.hidden), [false, true], "beğenide yalnız olumlu etiketler");
  S.C.dugmeler.find((b) => b.getAttribute("data-kod") === "renk_guzel").click();
  Z.akit(); await sindir();
  assert.deepEqual(cagri[0].g, { mod: "puan", proje_id: 9, hedef: "sahne", sahne_i: 2, yildiz: 5, etiketler: ["renk_guzel"] });
  // yön değişince uymayan etiket düşer
  S.dn.click();
  assert.deepEqual(grup.map((g) => g.hidden), [true, false]);
  assert.deepEqual(S.C.oku(), []);
  S.C.dugmeler.find((b) => b.getAttribute("data-kod") === "metin_binmis").click();
  Z.akit(); await sindir();
  assert.deepEqual(cagri[1].g, { mod: "puan", proje_id: 9, hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis"] });
  // aynı düğme = sil
  S.dn.click();
  assert.equal(S.dn.getAttribute("aria-pressed"), "false"); assert.equal(S.ay.hidden, true);
  Z.akit(); await sindir();
  assert.deepEqual(cagri[2].g, { mod: "puan", proje_id: 9, hedef: "sahne", sahne_i: 2, yildiz: 0 });
  assert.ok(cagri.every((c) => !("not" in c.g)));
  // EN
  const E = ortam({ EN: true }).P.sahne({ i: 0, pid: () => 1 });
  assert.equal(E.up.textContent, "Liked it"); assert.equal(E.dn.getAttribute("aria-label"), "Scene 1: didn't like it");
});

/* ---------- 5) depo.yukle ---------- */
test("depo.yukle: puanlar film/istem/sahne alanlarını doldurur; sunucuda istem varsa bekleyen gönderilmez", async () => {
  const puanlar = [
    { hedef: "film", sahne_i: null, yildiz: 3, etiketler: ["renk_guzel", "metin_kucuk"], not: "Fena değil" },
    { hedef: "istem", sahne_i: null, yildiz: 2, etiketler: [], not: null },
    { hedef: "sahne", sahne_i: 1, yildiz: 1, etiketler: ["bos_kare"], not: null },
    { hedef: "sahne", sahne_i: 4, yildiz: 5, etiketler: [], not: null },
    null, { hedef: "sahne", sahne_i: "x", yildiz: 5 },
  ];
  const { P, cagri } = ortam({ yanit: (g) => (g.mod === "puanlar" ? { s: 200, y: { ok: true, puanlar } } : { s: 200, y: { ok: true, puan: g } }) });
  const D = P.depo({ pid: 77, bekleyen: { yildiz: 5, etiketler: [], not: "" } });
  assert.equal(D.kok.className, "av-puan-kap");
  assert.equal(D.istem.kok.hidden, false, "bekleyen istem puanı görünür");
  assert.equal(D.istem.Y.oku(), 5);
  const s1 = D.sahne(1);
  await D.yukle(); await sindir();
  assert.deepEqual(cagri.map((c) => c.g), [{ mod: "puanlar", proje_id: 77 }], "sunucuda istem var: bekleyen gönderilmez");
  assert.equal(D.film.Y.oku(), 3);
  assert.deepEqual(D.film.C.oku(), ["renk_guzel", "metin_kucuk"]);
  assert.equal(D.film.not.value, "Fena değil");
  assert.equal(D.istem.Y.oku(), 2, "sunucudaki istem puanı kalır");
  // önce kurulmuş sahne kartı yanıtla güncellenir; sonra kurulan kart depodan başlar
  assert.equal(s1.getAttribute ? s1.sinif("av-puan-oy")[1].getAttribute("aria-pressed") : null, "true");
  const s4 = D.sahne(4);
  assert.equal(s4.sinif("av-puan-oy")[0].getAttribute("aria-pressed"), "true");
  assert.equal(D.sahne(64).className, "av-puan-sahne-yok", "64 ve üstü sahnede puan yok");
  assert.deepEqual(Object.keys(D.durum()).sort(), ["1", "4"]);
});

test("depo.yukle: sunucuda istem puanı yoksa bekleyen istem puanı hemen kaydedilir; bekleyen yoksa istem kartı gizli", async () => {
  const { P, cagri } = ortam({ yanit: (g) => (g.mod === "puanlar" ? { s: 200, y: { ok: true, puanlar: [] } } : { s: 200, y: { ok: true, puan: g } }) });
  const D = P.depo({ pid: 5, bekleyen: { yildiz: 4, etiketler: ["brif_iyi"], not: "net" } });
  await D.yukle(); await sindir();
  assert.equal(cagri.length, 2);
  assert.deepEqual(cagri[1].g, { mod: "puan", proje_id: 5, hedef: "istem", yildiz: 4, etiketler: ["brif_iyi"], not: "net" });
  const B = ortam().P.depo({ pid: 5, bekleyen: null });
  assert.equal(B.istem.kok.hidden, true);
  assert.equal(B.istem.kok.childNodes[0].textContent, "İstem nasıldı?");
});

/* ---------- 6) hata durumları ---------- */
test("hatalar: 503/429/404/ağ/413 kibar mesaj, son kayıtlı duruma dönüş, istisna yok", async () => {
  const durumlar = [
    [{ s: 503, y: { error: "migration_pending" } }, /bakımda/],
    [{ s: 429, y: { error: "daily_limit", max: 300 } }, /sınırına ulaştın \(300\)/],
    [{ s: 404, y: { error: "not_found" } }, /kaydedilemiyor/],
    [{ s: 400, y: { error: "invalid", field: "not" } }, /Not çok uzun/],
    [{ s: 400, y: { error: "invalid", field: "etiketler" } }, /seçimini değiştirip/],
    [{ s: 500, y: null }, /şu an kaydedilemedi/],
    ["ag", /Bağlantı kurulamadı/],
  ];
  for (const [r, re] of durumlar) {
    const { P, Z } = ortam({ yanit: () => r });
    const K = P.kart({ hedef: "film", pid: () => 3 });
    K.yaz({ yildiz: 2, etiketler: [], not: "" });
    K.Y.dugmeler[4].click();
    Z.akit(); await sindir();
    const dur = K.kok.sinif("av-puan-durum")[0];
    assert.match(dur.textContent, re, JSON.stringify(r));
    assert.ok(dur.className.includes("av-puan-hata"));
    assert.equal(K.Y.oku(), 2, "hata: son kayıtlı yıldıza dönüş");
  }
  // 413: gövde 1024 baytı aşarsa istek hiç gitmez
  const { P, Z, cagri } = ortam();
  const K = P.kart({ hedef: "film", pid: () => 3 });
  K.Y.dugmeler[0].click(); K.not.value = "😀".repeat(280);
  Z.akit(); await sindir();
  assert.equal(cagri.length, 0);
  assert.match(K.kok.sinif("av-puan-durum")[0].textContent, /Not çok uzun/);
  // EN metinleri
  const E = ortam({ EN: true }).P;
  assert.match(E.hataMetni({ kod: "migration_pending", durum: 503 }), /maintenance/);
  assert.match(E.hataMetni({ kod: "daily_limit", durum: 429 }), /limit \(300\)/);
  assert.match(E.hataMetni({ kod: "not_found", durum: 404 }), /can't be saved/);
  // oturum yoksa istek yok
  const O = ortam({ jeton: "" });
  await assert.rejects(O.P.gonder({ mod: "puan" }), (e) => e.kod === "oturum");
  assert.equal(O.cagri.length, 0);
  // puanlar 503: sayfa bozulmaz, film kartında sessiz mesaj
  const Y = ortam({ yanit: () => ({ s: 503, y: { error: "migration_pending" } }) });
  const D = Y.P.depo({ pid: 1, bekleyen: { yildiz: 3 } });
  assert.equal(await D.yukle(), null);
  assert.match(D.film.kok.sinif("av-puan-durum")[0].textContent, /bakımda/);
  // kapalı (fetch yok) → sessiz
  const Kp = PU.kur({ w: { document: d }, d, api: "", jeton: () => "t", E: ET });
  assert.equal(Kp.acik(), false);
  assert.equal(await Kp.depo({ pid: 1 }).yukle(), null);
});

/* ---------- 7) aivideo.js bağlantısı + güvenlik + CSS + ?v ---------- */
test("aivideo.js bağlantısı: ≤900 satır, tek fetch; puan bileşeni tek fetch, innerHTML/eval/depolama yok", () => {
  assert.ok(JS.split("\n").length <= 900, "aivideo.js satır " + JS.split("\n").length);
  assert.equal((JS.match(/fetch\(/g) || []).length, 1);
  for (const s of [
    "var PU=w.SmcAvPuan&&typeof w.SmcAvPuan.kur==='function'?w.SmcAvPuan.kur({w:w,d:d,api:API,jeton:oturumJeton,EN:EN}):null;",
    "var puIst=PU&&aiAcik()?PU.kart({hedef:'istem',satir:true,pid:function(){return null}}):null;",
    "if(puIst){puIst.sifirla();puIst.kok.hidden=false}",
    "ip:puIst?puIst.durum():null})",
    "P.pu=PU&&aiAcik()?PU.depo({pid:P.id,bekleyen:o.ip}):null;if(P.pu)on.appendChild(P.pu.kok);",
    "if(P.pu)li.appendChild(P.pu.sahne(i));",
    "if(P.pu)P.pu.yukle();",
  ]) assert.ok(JS.includes(s), s);
  assert.equal((PUJS.match(/fetch\(/g) || []).length, 1);
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\beval\(|new Function|localStorage|sessionStorage|XMLHttpRequest|\balert\(|\bconfirm\(|\bprompt\(/.test(PUJS));
  assert.ok(!/https?:\/\//.test(PUJS));
});

test("aivideo.css puan kuralları: yalnız token; odak görünür; [hidden] gizler; zorunlu renk kipi", () => {
  const i = CSS.indexOf(".av-puan-kap");
  assert.ok(i > 0);
  const P = CSS.slice(CSS.lastIndexOf("/*", i));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|z-index|url\(/.test(P));
  assert.match(P, /\.av-puan-y:focus-visible/);
  assert.match(P, /\.av-puan-y\[data-dolu="1"\]/);
  assert.match(P, /\.av-puan-cip\[aria-pressed="true"\]/);
  assert.match(P, /\[hidden\]\{display:none\}/);
  assert.match(P, /forced-colors/);
  assert.match(P, /min-(width|height):var\(--dokunma\)/);
});

test("?v: ai-video (TR+en) puan-etiket f1 → puan f11 → aivideo f79, css f60 (AX14); admin.html etiket kataloğu smc-admin a41'den önce", () => {
  for (const f of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(f);
    const a = h.indexOf('/assets/aivideo-puan-etiket.js?v=f1" defer'), b = h.indexOf('/assets/aivideo-puan.js?v=f13" defer'), c = h.indexOf('/assets/aivideo.js?v=f101" defer');
    assert.ok(a > 0 && b > a && c > b, f);
    assert.ok(h.includes('/assets/aivideo.css?v=f73"'), f);
    assert.ok(h.indexOf("/assets/studyo-kurgu-yayin.js?v=") < a, f);
  }
  const A = oku("hesap/admin.html");
  const e = A.indexOf('/assets/aivideo-puan-etiket.js?v=f1" defer'), s = A.indexOf('/assets/smc-admin.js?v=a49" defer'), g = A.indexOf('/assets/aivideo-gorsel-dil.js?v=f1" defer');
  assert.ok(g > 0 && e > g && s > e);
  assert.ok(A.includes('/assets/smc-admin.css?v=f23"'));
  assert.ok(!A.includes("aivideo-puan.js"), "yönetimde puan bileşeni yok, yalnız katalog");
  // Puanlar bölümü Yaratıcı kartından sonra; dönem seçimi etiketli
  const y = A.indexOf('<div id="ad-m-yaratici"></div>'), p = A.indexOf('id="ad-m-puan"');
  assert.ok(y > 0 && p > y);
  assert.match(A, /<label class="etiket" for="ad-m-puan-gun">Dönem<\/label><select class="kutu" id="ad-m-puan-gun"><option value="7">Son 7 gün<\/option><option value="30" selected>Son 30 gün<\/option><option value="92">Son 92 gün<\/option><\/select>/);
});

/* ---------- 8) yönetim Puanlar ---------- */
test("yönetim Puanlar: iki grup (yönetim önce), etiket adı katalogdan, not düz metin, 503 sessiz, maliyet yüklenince çağrılır", async () => {
  const ADM = oku("assets/smc-admin.js");
  const b = ADM.indexOf("  /* F13-1 AI video puanları"), e = ADM.indexOf("  /* kullanıcı tablosu", b);
  assert.ok(b > 0 && e > b);
  const dilim = ADM.slice(b, e);
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML/.test(dilim));
  assert.ok(ADM.includes("yuklendi.maliyet=true;MH.j=j;maliyetCiz(j);sekmeTaze('maliyet');puanYukle();"));
  const dugum = (tag, cls, txt) => ({ tag, className: cls || "", _t: txt == null ? "" : String(txt), cocuk: [], attr: {}, dinle: {},
    get textContent() { return this._t; }, set textContent(v) { this._t = String(v); this.cocuk = []; },
    appendChild(x) { this.cocuk.push(x); return x; }, setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; },
    addEventListener(t, f) { this.dinle[t] = f; } });
  const sayi = (n) => (n == null || n === "") ? "—" : Number(n).toLocaleString("tr-TR");
  const tablolar = [];
  const tablo = (kap, kol, satir, bos) => { kap.cocuk = []; if (!satir.length) { kap.appendChild(dugum("p", "ad-bos", bos)); tablolar.push({ bos }); return null; }
    tablolar.push({ kol: kol.map((k) => k.b), satir: satir.map((r) => kol.map((k) => k.v(r))) }); return {}; };
  const kap = dugum("div"), sec = dugum("select"); sec.value = "7";
  let yanit = null; const istekler = [];
  const istek = (u) => { istekler.push(u); return Promise.resolve(yanit); };
  const $ = (q) => (q === "#ad-m-puan" ? kap : q === "#ad-m-puan-gun" ? sec : null);
  const F = new Function("sayi", "el", "tablo", "$", "istek", "mHata", "ondalik", "zamanTz", "window",
    dilim + "\nreturn {puanCiz, puanYukle};")(sayi, dugum, tablo, $, istek, (j) => "hata " + j._s, (v) => (v == null ? "—" : String(v)), (ms) => "Z" + ms, { SmcAvPuanEtiket: ET });
  assert.equal(typeof sec.dinle.change, "function", "dönem değişince yeniden yükler");
  const grup = (n) => ({ hesap: n, uygun_hesap: 1,
    hedef: [{ hedef: "film", n: 4, ort: 3.5, hesap: n }], surum: [{ hedef: "film", kip: "yaratici", surum: "av1.4-y5", n: 4, ort: 3.5 }],
    etiket: [{ kod: "metin_binmis", yon: "eksi", n: 3 }, { kod: "renk_guzel", yon: "arti", n: 1 }],
    notlar: [{ proje_id: 11, hedef: "film", yildiz: 2, not: '<img src=x onerror="alert(1)">', user_id: 6, uygun: 1, updated_at: 1765900000000 }],
    dusuk_sahneler: [{ proje_id: 11, sahne_i: 0, kod_id: 99, yildiz: 1, etiketler: ["bos_kare"], user_id: 8, uygun: 0, updated_at: 1765900000001 }] });
  yanit = { _s: 200, ok: true, from: "2026-11-17", to: "2026-12-16", gun: 30, gruplar: { yonetim: grup(1), diger: { hesap: 0, uygun_hesap: 0 } } };
  F.puanYukle(); await bekle();
  assert.deepEqual(istekler, ["/app/admin/puan?gun=7"]);
  const gr = kap.cocuk.filter((x) => x.tag === "section");
  assert.deepEqual(gr.map((x) => x.cocuk[0].textContent), ["Yönetim hesabı (asıl sinyal)", "Diğer hesaplar"]);
  assert.equal(gr[0].cocuk[1].textContent, "1 hesap · 1 uygun hesap");
  // yönetim: 5 tablo; diğer: hepsi boş (eksik alanlar boş dizi sayılır)
  assert.equal(tablolar.length, 10);
  assert.deepEqual(tablolar[0], { kol: ["Hedef", "Puan", "Ortalama", "Hesap"], satir: [["Film", "4", "3.5", "1"]] });
  assert.deepEqual(tablolar[1].satir, [["Film", "yaratici", "av1.4-y5", "4", "3.5"]]);
  assert.deepEqual(tablolar[2].satir, [["Metinler üst üste", "Sorunlu", "3"], ["Renkler güzel", "İyi", "1"]]);
  assert.deepEqual(tablolar[3].kol, ["Zaman", "Hedef", "Yıldız", "Not", "Hesap", "Proje"]);
  assert.deepEqual(tablolar[3].satir[0], ["Z1765900000000", "Film", "2", '<img src=x onerror="alert(1)">', "Kullanıcı #6 · uygun", "11"]);
  assert.deepEqual(tablolar[4].satir[0], ["Z1765900000001", "11", "1", "99", "Beğenmedi", "Boş kare", "Kullanıcı #8"]);
  assert.ok(tablolar.slice(5).every((t) => t.bos));
  const dip = kap.cocuk[kap.cocuk.length - 1];
  assert.equal(dip.className, "ad-m-dipnot");
  assert.ok(dip.cocuk.some((li) => /hiçbir AI istemine girmez/.test(li.textContent)));
  // 503 → sessiz not; diğer hata → mHata
  yanit = { _s: 503, error: "migration_pending" }; sec.value = "30";
  F.puanYukle(); await bekle();
  assert.equal(kap.cocuk.length, 1); assert.match(kap.cocuk[0].textContent, /henüz yok/);
  yanit = { _s: 404, error: "not_found" }; sec.value = "kotu";
  F.puanYukle(); await bekle();
  assert.equal(istekler[2], "/app/admin/puan?gun=30", "geçersiz dönem 30'a düşer");
  assert.equal(kap.cocuk[0].textContent, "hata 404");
});

/* ---------- 9) F15: "Yorumu kaydet" (yalnız film/istem kartı; sahne kartı aynen) ---------- */
const kdBul = (K) => K.kok.sinif("av-puan-kaydet")[0];
const kirliBul = (K) => K.kok.sinif("av-puan-kirli")[0];

test("F15 Yorumu kaydet: yıldız 700 ms'de tek istek (o anki çip+not ile) → Kaydedildi ✓; çip/not yalnız düğmeyle; Ctrl/Cmd+Enter", async () => {
  const { P, Z, cagri } = ortam({ yanit: (g) => ({ s: 200, y: g.yildiz ? { ok: true, puan: g } : { ok: true, silindi: true } }) });
  const K = P.kart({ hedef: "film", pid: () => 8 });
  const kd = kdBul(K), ky = kirliBul(K);
  assert.equal(kd.textContent, "Yorumu kaydet");
  assert.equal(kd.getAttribute("aria-disabled"), "true", "temiz+boş: etkisiz");
  assert.equal(kd.hidden, false); assert.equal(ky.hidden, true);
  kd.click(); Z.akit(); await sindir();
  assert.equal(cagri.length, 0, "aria-disabled iken tıklama istek göndermez");
  // yıldız: düğme kirli, 700 ms sonra tek istek
  K.Y.dugmeler[3].click();
  assert.equal(kd.getAttribute("aria-disabled"), null); assert.equal(ky.hidden, false);
  assert.equal(ky.textContent, "Kaydedilmemiş değişiklik var.");
  Z.akit(); await sindir();
  assert.equal(cagri.length, 1);
  assert.equal(kd.textContent, "Kaydedildi ✓"); assert.equal(kd.getAttribute("aria-disabled"), "true"); assert.equal(ky.hidden, true);
  assert.equal(kd.getAttribute("aria-busy"), null);
  // çip: 700 ms sonra istek YOK, bekleyen saat yok; düğme etkin
  const cA = K.C.dugmeler.find((b) => b.getAttribute("data-kod") === "renk_guzel");
  const cB = K.C.dugmeler.find((b) => b.getAttribute("data-yon") === "eksi");
  cA.click(); cB.click();
  assert.equal(Z.bekleyen(), 0, "çip kendiliğinden kaydetmez (K3)");
  Z.akit(); await sindir();
  assert.equal(cagri.length, 1);
  assert.equal(kd.textContent, "Yorumu kaydet"); assert.equal(kd.getAttribute("aria-disabled"), null);
  // not girişi + Ctrl+Enter = tek istek; gövdede kullanıcı sırası (sıralanmamış)
  K.not.value = "İyi ama yazı küçük";
  K.not.tetikle("input");
  let onlendi = false;
  K.not.tetikle("keydown", { key: "Enter", ctrlKey: true, preventDefault() { onlendi = true; } });
  assert.ok(onlendi);
  assert.equal(kd.textContent, "Kaydediliyor…"); assert.equal(kd.getAttribute("aria-busy"), "true"); assert.equal(kd.getAttribute("aria-disabled"), "true");
  await sindir();
  assert.equal(cagri.length, 2);
  assert.deepEqual(cagri[1].g.etiketler, ["renk_guzel", cB.getAttribute("data-kod")]);
  assert.equal(cagri[1].g.not, "İyi ama yazı küçük");
  assert.equal(kd.textContent, "Kaydedildi ✓");
  // aynı küme farklı sırada + sondaki boşluk → temiz, istek yok
  K.goster({ yildiz: 4, etiketler: [cB.getAttribute("data-kod"), "renk_guzel"], not: "İyi ama yazı küçük  " });
  assert.equal(kd.getAttribute("aria-disabled"), "true"); assert.equal(kd.textContent, "Kaydedildi ✓");
  K.Y.dugmeler[3].tus("End"); K.Y.dugmeler[4].tus("ArrowLeft"); Z.akit(); await sindir();
  assert.equal(cagri.length, 2, "aynı küme, farklı sıra/boşluk: istek yok");
  // Meta+Enter da çalışır; düz Enter değil
  K.not.value = "değişti"; K.not.tetikle("input");
  K.not.tetikle("keydown", { key: "Enter", preventDefault() {} }); await sindir();
  assert.equal(cagri.length, 2);
  K.not.tetikle("keydown", { key: "Enter", metaKey: true, preventDefault() {} }); await sindir();
  assert.equal(cagri.length, 3);
  // EN
  const E = ortam({ EN: true }).P.kart({ hedef: "film", pid: () => 1 });
  assert.equal(kdBul(E).textContent, "Save feedback");
  E.Y.dugmeler[1].click();
  assert.equal(kirliBul(E).textContent, "You have unsaved changes.");
});

test("F15 hata: yalnız yıldız kayıtlıya döner, not ve çipler korunur, ek görünür, düğme etkin; email_unverified metni", async () => {
  const { P, Z } = ortam({ yanit: () => ({ s: 403, y: { error: "email_unverified" } }) });
  const K = P.kart({ hedef: "film", pid: () => 3 });
  K.yaz({ yildiz: 2, etiketler: [], not: "" });
  const kd = kdBul(K), ek = K.kok.sinif("av-puan-ek")[0];
  assert.equal(kd.textContent, "Kaydedildi ✓");
  const cip = K.C.dugmeler[0]; cip.click();
  K.not.value = "kaybolmasın"; K.not.tetikle("input");
  kd.click(); await sindir();
  assert.equal(K.Y.oku(), 2);
  assert.equal(K.not.value, "kaybolmasın");
  assert.deepEqual(K.C.oku(), [cip.getAttribute("data-kod")]);
  assert.equal(ek.hidden, false);
  assert.equal(kd.getAttribute("aria-disabled"), null, "hata sonrası kirli: etkin");
  assert.equal(K.kok.sinif("av-puan-durum")[0].textContent, "Puanı kaydetmek için e-postanı doğrula.");
  // sıfır yıldızlı kayıtta yıldız silinip hata gelirse yazılan not yine görünür kalır
  const K2 = P.kart({ hedef: "film", pid: () => 3 });
  K2.Y.dugmeler[2].click(); K2.not.value = "not"; K2.not.tetikle("input");
  Z.akit(); await sindir();
  assert.equal(K2.Y.oku(), 0); assert.equal(K2.not.value, "not");
  assert.equal(K2.kok.sinif("av-puan-ek")[0].hidden, false);
  assert.equal(ortam({ EN: true }).P.hataMetni({ kod: "email_unverified", durum: 403 }), "Verify your email to save your rating.");
});

test("F15 pid yokken düğme gizli, aktar sonrası görünür; sahne kartında çip hâlâ 700 ms'de kaydeder", async () => {
  let pid = null;
  const { P, Z, cagri } = ortam();
  const K = P.kart({ hedef: "istem", pid: () => pid });
  K.Y.dugmeler[4].click();
  assert.equal(kdBul(K).hidden, true); assert.equal(kirliBul(K).hidden, true);
  pid = 12; K.aktar({ yildiz: 5, etiketler: [], not: "" });
  assert.equal(kdBul(K).hidden, false);
  await sindir();
  assert.equal(cagri.length, 1); assert.equal(kdBul(K).textContent, "Kaydedildi ✓");
  const S = P.sahne({ i: 0, pid: () => 12 });
  S.up.click(); Z.akit(); await sindir();
  S.C.dugmeler.find((b) => b.getAttribute("data-yon") === "arti").click();
  assert.equal(Z.bekleyen(), 1, "sahne kartı değişmedi: çip 700 ms'de kaydeder");
  Z.akit(); await sindir();
  assert.equal(cagri.length, 3);
});

/* ---------- AX14 (A 7.4c, 9.1, 9.2): geri bildirim satırı, ☆/★ biçim farkı, zorunlu renkler ---------- */
const STUDYO_CSS = oku("assets/studyo.css");
test("AX14 yıldız biçimi: boş ☆, dolu ★ (renkten bağımsız); seçim/silme/ok tuşları biçimi de günceller; aria ve data-dolu aynı", () => {
  const { P } = ortam();
  const Y = P.yildizlar("Video puanı", () => {});
  const bicim = () => Y.dugmeler.map((b) => b.textContent).join("");
  assert.equal(bicim(), "☆☆☆☆☆", "ilk durumda hepsi boş");
  Y.dugmeler[2].click();
  assert.equal(bicim(), "★★★☆☆");
  assert.deepEqual(Y.dugmeler.map((b) => b.getAttribute("data-dolu")), ["1", "1", "1", "0", "0"], "renk kancası aynı (F13)");
  assert.equal(Y.dugmeler[2].getAttribute("aria-checked"), "true");
  Y.dugmeler[2].tus("End"); assert.equal(bicim(), "★★★★★");
  Y.dugmeler[4].click(); assert.equal(bicim(), "☆☆☆☆☆", "aynı yıldız = 0: hepsi boş");
  Y.yaz(2); assert.equal(bicim(), "★★☆☆☆", "sunucudan gelen puan da biçimle");
  assert.equal(Y.dugmeler[0].getAttribute("aria-label"), "1 yıldız", "ad glif değil aria-label");
  /* renk ve zorunlu renk kuralları F13'teki gibi (dolu = vurgu / Highlight) */
  assert.ok(CSS.includes('.av-puan-y{display:inline-flex;align-items:center;justify-content:center;min-width:var(--dokunma);min-height:var(--dokunma);padding:0;border:0;border-radius:var(--ck-r-full);background:transparent;color:var(--ink3);font:var(--t-20);line-height:1;cursor:pointer}'));
  assert.ok(CSS.includes('.av-puan-y[data-dolu="1"]{color:var(--accent-strong)}'), "yıldız rengi değişmedi");
  assert.ok(CSS.includes('@media (forced-colors:active){.av-puan-y[data-dolu="1"],.av-puan-cip[aria-pressed="true"],.av-puan-oy[aria-pressed="true"]{color:Highlight;border-color:Highlight}}'));
  assert.ok(PUJS.includes("x.textContent = n <= deger ? '\\u2605' : '\\u2606';"));
});

test("AX14 film kartı: yıldızlar .av-puan-satir içinde, yanında boş .av-puan-yan yuvası (Beğen için); istem kartında ve satır kipinde yuva yok", () => {
  const { P } = ortam();
  const B = P.depo({ pid: "p1234567890", bekleyen: null });
  const fk = B.film.kok, sat = fk.sinif("av-puan-satir");
  assert.equal(sat.length, 1);
  assert.equal(fk.childNodes[0].tagName, "H3"); assert.equal(fk.childNodes[0].textContent, "Bu video nasıl?", "başlık AX9 ile aynı");
  assert.equal(fk.childNodes[1], sat[0], "başlığın hemen altında");
  assert.equal(sat[0].childNodes[0].getAttribute("role"), "radiogroup");
  assert.equal(sat[0].childNodes[1].className, "av-puan-yan"); assert.equal(sat[0].childNodes[1].childNodes.length, 0, "yuva boş gelir");
  assert.equal(B.istem.kok.sinif("av-puan-yan").length, 0);
  assert.equal(P.kart({ hedef: "istem", satir: true, pid: () => null }).kok.sinif("av-puan-yan").length, 0);
  assert.equal(P.kart({ hedef: "film", pid: () => null }).kok.sinif("av-puan-yan").length, 0, "yalnız depo (düzenleyici) açar");
  assert.ok(PUJS.includes("var film = kart({ hedef: 'film', pid: pid, yan: true });"));
});

test("AX14 bütünleşik: Beğen puan satırına yerleşir; yıldız Beğen'i işaretlemez, Beğen yıldızı değiştirmez (iki ayrı sinyal, istek ayrı)", async () => {
  const eski = globalThis.document;
  globalThis.document = { createElement: (t) => new Dugum(t), createElementNS: (ns, t) => new Dugum(t) };
  try {
    const AR = req(KOK + "assets/aivideo-arayuz.js");
    const giden = [];
    const { P, Z, cagri } = ortam();
    const B = P.depo({ pid: "p1234567890", bekleyen: null });
    const V = AR.turev({ EN: false, istek: (g) => { giden.push(g); return Promise.resolve({ ok: true }); }, fiyat: () => ({ gelistir: 15, benzer: 20 }), kap: new Dugum("div") });
    const b = V.bar({ id: "p1234567890", baslik: "x", begeni: false, gelistir: () => {}, benzer: () => {} });
    const yan = B.film.kok.sinif("av-puan-yan")[0];
    assert.equal(b.yuvala(yan), true);
    assert.equal(yan.childNodes[0].className, "ck-ipucu-kap av-begen-kap");
    assert.equal(yan.childNodes[0].childNodes[0], b.dugme);
    assert.equal(b.kok.childNodes[1].textContent, "Bu projeden yeni video");
    B.film.Y.dugmeler[4].click(); Z.akit(); await sindir();
    assert.equal(b.dugme.getAttribute("aria-pressed"), "false", "5 yıldız Beğen'i işaretlemez (§4-B2)");
    assert.equal(b.benzer.disabled, true, "Benzerini yap yalnız Beğen'e bağlı");
    assert.equal(cagri.length, 1); assert.equal(cagri[0].g.mod, "puan"); assert.equal(giden.length, 0);
    b.dugme.click(); await sindir();
    assert.equal(giden.length, 1); assert.equal(giden[0].mod, "begen");
    assert.equal(B.film.Y.oku(), 5, "Beğen yıldızı değiştirmez"); assert.equal(cagri.length, 1, "Beğen puan isteği atmaz");
    assert.equal(b.benzer.disabled, false);
  } finally { globalThis.document = eski; }
});

test("AX14 A 9.2: seçili segment alt yazısı zorunlu renklerde HighlightText (kabuk L11 kuralı, AV'de ezilmez); yalnız kilitli seçenek GrayText", () => {
  assert.ok(STUDYO_CSS.includes(".cip input:checked+label small,.st-bolum .cip input:checked+label small{color:HighlightText}"), "kabuk kuralı");
  assert.ok(STUDYO_CSS.includes("forced-color-adjust:none;background:Highlight;color:HighlightText"), "seçili segment zemini Highlight");
  /* aivideo.css zorunlu renk bloklarında segment alt yazısının rengini HighlightText dışına çeken kural yok (pasif kip hariç) */
  const bloklar = CSS.match(/@media \(forced-colors:active\)\{[\s\S]*?\}\s*\}/g) || [];
  assert.ok(bloklar.length > 3);
  for (const b of bloklar) for (const k of b.split("}")) {
    const sec = k.split("{").slice(-2, -1)[0] || "";
    if (/\.av-segment/.test(sec) && /small/.test(sec) && /color:/.test(k)) assert.match(sec, /av-kip-pasif/, k);
  }
});
