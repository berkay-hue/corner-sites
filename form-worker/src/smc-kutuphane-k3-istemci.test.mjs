// SMC Kütüphane K3 (21.12): stüdyo istemcisi — yalnız ön yüz; statik + vm denetimi.
// a) Bayrak kapalı (smcHak.kutuphane.acik !== true) → yeni arayüz yok: Kütüphanem düğmeleri, "Kütüphanemi kullan" kutusu, gövdede kutuphane yok.
// b) varlikId / varlikRef / varlikSrc saf mantık (varlik.js blob: önbelleği taklit edilir; blob: dışı adres ve bozuk başvuru reddedilir).
// c) Silinmiş dosya: kırık görsel yok, renk + "Görsel kütüphaneden silindi" (TR/EN) uyarısı.
// d) Kayıt biçimi (medyaAl): kütüphane fotoğrafı {kaynak:"varlik",id,src:"varlik:<id>"}; Pexels url/photographer yok; marka.logo / marka.bg_image.
// e) /gen/video yanıtı: temizle varlik_id yalnız pozitif tam sayı; taslakVarlik yalnız boş sahneye koyar.
// f) ?v sabitleri (4 sayfa + tembel modül sürümleri).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KURGU = oku("assets/studyo-kurgu.js");
const EK = oku("assets/studyo-kurgu-ek.js");
const DEGIS = oku("assets/kurgu-degis.js");
const MEDYA = oku("assets/studyo-medya.js");
const SECICI = oku("assets/kutuphane-secici.js");
const CSS = oku("assets/studyo-kurgu.css");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "/" && src[j + 1] === "^") { let s = false; for (j++; j < src.length; j++) { const r = src[j]; if (r === "\\") { j++; continue } if (r === "[") s = true; else if (r === "]") s = false; else if (r === "/" && !s) break } continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const satir = (src, bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, "bulunamadı: " + bas); return src.slice(i, src.indexOf("\n", i)) };

/* küçük sahte DOM: el / querySelector (.sınıf, #id, virgüllü liste) */
class E {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.hidden = false; this.parentNode = null; this.id = "" }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  set textContent(v) { this._t = String(v); this.children = [] }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c }
  insertBefore(c, r) {
    if (r == null) return this.appendChild(c);
    const i = this.children.indexOf(r); if (i < 0) throw new Error("NotFoundError");
    c.parentNode = this; this.children.splice(i, 0, c); return c;
  }
  get firstChild() { return this.children[0] || null }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v) }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
  addEventListener() {}
  get classList() { const e = this; return { add: (...c) => { e.className = (e.className + " " + c.join(" ")).trim() }, contains: (c) => e.className.split(/\s+/).includes(c) } }
  uyar(sel) { return sel.split(",").some((s) => { s = s.trim(); if (s[0] === "#") return this.id === s.slice(1); if (s[0] === ".") return s.slice(1).split(".").every((c) => this.classList.contains(c)); return this.tagName === s.toUpperCase() }) }
  querySelectorAll(sel) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.uyar(sel)) o.push(c); gez(c) }); gez(this); return o }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null }
}
const el = (t, c, icerik) => { const e = new E(t); if (c) e.className = c; if (icerik != null) e.textContent = icerik; return e };
const Tf = (en) => (a, b) => (en ? b : a);

/* ---------- a) bayrak kapalıyken yeni arayüz yok ---------- */
function medyaKur(hak, en = false) {
  const fs = el("fieldset"); fs.id = "gorsel-secim";
  const n = el("p", "ipucu"); n.id = "gorsel-not"; fs.appendChild(el("div", "cip")); fs.appendChild(n);
  const c = { window: { smcHak: hak }, $: (s) => (s === "#gorsel-secim" ? fs : null), el, T: Tf(en), KIND: "video", MOD: "video" }; // gkux16: govde MOD'a bakar (Görsel'de tek görsel yükleme metni)
  vm.createContext(c);
  vm.runInContext([kes(MEDYA, "function kutAcik()"), "var KUT=null;", kes(MEDYA, "function kutSira()"), kes(MEDYA, "function kutIste()"),
    "var govde=" + satir(MEDYA, "govde:function(q)").replace(/^\s*govde:/, "").replace(/,\s*$/, "") + ";"].join("\n"), c);
  return { c, fs };
}

test("a1) studyo-medya: bayrak kapalı/bilinmiyorken form ve gövde aynen", () => {
  for (const hak of [undefined, {}, { kutuphane: null }, { kutuphane: { acik: false } }, { kutuphane: { acik: null } }, { kutuphane: { acik: "true" } }]) {
    const { c, fs } = medyaKur(hak);
    c.kutSira();
    assert.equal(fs.children.length, 2, JSON.stringify(hak));
    assert.equal(fs.querySelector("#st-kutuphane"), null);
    const q = { goal: "x", topic: "t" }; c.govde(q);
    assert.deepEqual(q, { kind: "video", topic: "t" }, "eski gövde: " + JSON.stringify(hak));
  }
});

test("a2) studyo-medya: bayrak açık → kutu #gorsel-not'tan önce; işaretliyse kutuphane:true; kapanınca gizli + işaretsiz", () => {
  const hak = { kutuphane: { acik: true } };
  const { c, fs } = medyaKur(hak);
  c.kutSira(); c.kutSira();
  assert.equal(fs.querySelectorAll(".st-kut-sira").length, 1, "tek kez eklenir");
  const sira = fs.querySelector(".st-kut-sira"), cb = fs.querySelector("#st-kutuphane");
  assert.equal(fs.children[fs.children.indexOf(sira) + 1].id, "gorsel-not");
  assert.equal(cb.type, "checkbox"); assert.equal(cb.name, undefined, "form alanı adı yok");
  assert.match(sira.textContent, /^Kütüphanemi kullanTaslak sahnelerinde kendi görsellerin öncelikli$/);
  let q = {}; c.govde(q); assert.equal(q.kutuphane, undefined, "işaretsiz → alan yok");
  cb.checked = true; q = {}; c.govde(q); assert.equal(q.kutuphane, true);
  hak.kutuphane.acik = false; c.kutSira();
  assert.equal(sira.hidden, true); assert.equal(cb.checked, false);
  q = {}; c.govde(q); assert.equal(q.kutuphane, undefined);
  const en = medyaKur({ kutuphane: { acik: true } }, true); en.c.kutSira();
  assert.match(en.fs.querySelector(".st-kut-sira").textContent, /^Use my libraryYour own images come first in draft scenes$/);
});

test("a3) Kütüphane düğmeleri yalnız kutAcik() arkasında (kurgu, kurgu-ek, kurgu-degis)", () => {
  // studyo-kurgu.js: kutDugme tanım + iki çağrı, ikisi de kutAcik koşulunda
  assert.equal((KURGU.match(/kutDugme\(/g) || []).length, 3);
  assert.match(KURGU, /if\(kutAcik\(\)\)k\.appendChild\(kutDugme\(i\)\);/);
  assert.match(KURGU, /if\(ka\)\{\s*var b=kutDugme\(i,'btn-cizgi'\)/);
  assert.match(KURGU, /var yok=!s\.gorsel&&!s\.bekleyen&&!!s\.varlikYok,ka=kutAcik\(\);\s*if\(!yok&&!ka\)return k;/);
  assert.match(KURGU, /function kutAc\(tur,acan,cb,secili\)\{if\(!kutAcik\(\)\)return;/);
  assert.match(KURGU, /function kutAcik\(\)\{var h=window\.smcHak;return !!\(h&&h\.kutuphane&&h\.kutuphane\.acik===true\)\}/);
  assert.match(MEDYA, /function kutAcik\(\)\{var h=window\.smcHak;return !!\(h&&h\.kutuphane&&h\.kutuphane\.acik===true\)\}/);
  // kurgu-ek: kr-kut-ac yalnız kutKur içinde, kutAcik değilse çıkar; "on" henüz eklenmemişken insertBefore atmaz
  assert.equal((EK.match(/kr-kut-ac/g) || []).length, 1);
  assert.match(EK, /if\(kb\|\|!\(ctx\.kutAcik&&ctx\.kutAcik\(\)\)\)return;\s*kb=dugme\('btn-cizgi btn-kucuk kr-kut-ac'/);
  assert.match(EK, /if\(on\.parentNode===sat\)sat\.insertBefore\(kb,on\);else sat\.appendChild\(kb\);/);
  assert.match(EK, /if\(!kb&&ctx\.kutDurum&&ctx\.kutDurum\(\)!==false\)d\.addEventListener\('smc:kutuphane'/);
  // kurgu-degis: Kütüphanem yalnız bayrak açıkken
  assert.equal((DEGIS.match(/kr-degis-kutuphane/g) || []).length, 1);
  assert.match(DEGIS, /if\(ctx\.kutAcik&&ctx\.kutAcik\(\)\)\{var kb=ek\(dugme\('btn-cizgi kr-degis-kutuphane'/);
  // tembel modül sürümleri yalnız bayrak açıkken kaydedilir
  assert.match(KURGU, /function kutModV\(\)\{var y=window\.ckYukle;if\(kutAcik\(\)&&y&&y\.MOD_V\)/);
});

/* ---------- b) varlikId / varlikRef / varlikSrc ---------- */
function kurguYardim(win) {
  const c = { window: win, MV: { "varlik.js": "f3" }, kirp: (s, n) => String(s == null ? "" : s).slice(0, n), Promise, Error, Number };
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var VR_RE="), kes(KURGU, "function kutAcik()"), kes(KURGU, "function kutDurum()"), kes(KURGU, "function varlikId(v)"),
    kes(KURGU, "function varlikRef(r)"), kes(KURGU, "function altTemiz(a)"), kes(KURGU, "function varlikAl()"), kes(KURGU, "function varlikSrc(ref)"),
    kes(KURGU, "function kutYokMetni()").replace("function kutYokMetni", "var T=function(a,b){return EN?b:a},EN=false;function kutYokMetni")].join("\n"), c);
  return c;
}

test("b1) varlikId / varlikRef", () => {
  const c = kurguYardim({});
  for (const [v, b] of [[7, 7], ["7", 7], ["varlik:42", 42], [0, 0], [-3, 0], [1.5, 0], ["varlik:0", 0], ["varlik:07", 0], ["varlik: 4", 0],
    ["x", 0], [null, 0], [undefined, 0], [2 ** 60, 0], ["varlik:12345678901234567", 0], [NaN, 0], [true, 0]]) assert.equal(c.varlikId(v), b, String(v));
  assert.equal(c.varlikRef({ kaynak: "varlik", id: 9 }), 9);
  assert.equal(c.varlikRef({ kaynak: "varlik", varlik: 8, id: "varlik:9" }), 8);
  assert.equal(c.varlikRef({ kaynak: "pexels", id: 9 }), 0);
  assert.equal(c.varlikRef({ varlik_id: 5 }), 5);
  assert.equal(c.varlikRef({ varlik: "varlik:6" }), 6);
  assert.equal(c.varlikRef("varlik:3"), 3);
  assert.equal(c.altTemiz("Varlik : 5"), "", "sunucu 400 host vermesin");
  assert.equal(c.altTemiz("ürün fotoğrafı"), "ürün fotoğrafı");
});

test("b2) kutDurum: true / false / null (sessionStorage son bilinen açık)", () => {
  const ss = (v) => ({ getItem: (k) => (k === "smc-kutuphane" ? v : null) });
  assert.equal(kurguYardim({}).kutDurum(), false, "smcHak yok");
  assert.equal(kurguYardim({ smcHak: { kutuphane: { acik: true } } }).kutDurum(), true);
  assert.equal(kurguYardim({ smcHak: { kutuphane: { acik: false } }, sessionStorage: ss("1") }).kutDurum(), false);
  assert.equal(kurguYardim({ smcHak: { kutuphane: null }, sessionStorage: ss("1") }).kutDurum(), true);
  assert.equal(kurguYardim({ smcHak: { kutuphane: null }, sessionStorage: ss(null) }).kutDurum(), null);
  assert.equal(kurguYardim({ smcHak: { kutuphane: { acik: true } } }).kutAcik(), true);
  assert.equal(kurguYardim({ smcHak: { kutuphane: null }, sessionStorage: ss("1") }).kutAcik(), false, "yalnız kesin açık");
});

test("b3) varlikSrc: blob: URL döner; blob: dışı, ret ve bozuk başvuru reddedilir", async () => {
  const cagri = [];
  const V = { blobUrl: (id, kucuk) => { cagri.push([id, kucuk]); return id === 404 ? Promise.reject(new Error("not_found")) : Promise.resolve(id === 13 ? "https://x.test/a.png" : "blob:https://app.socialmediacorner.co/" + id) } };
  const c = kurguYardim({ smcVarlik: V });
  const r = await c.varlikSrc("varlik:7");
  assert.equal(r.id, 7); assert.equal(r.url, "blob:https://app.socialmediacorner.co/7");
  assert.deepEqual(cagri[0], [7, false], "tam boy");
  assert.equal((await c.varlikSrc({ kaynak: "varlik", id: 8 })).id, 8);
  await assert.rejects(c.varlikSrc("varlik:13"), /url/);
  await assert.rejects(c.varlikSrc(404), /not_found/);
  await assert.rejects(c.varlikSrc("varlik:abc"), /ref/);
  await assert.rejects(c.varlikSrc({ kaynak: "pexels", id: 3 }), /ref/);
  assert.equal(cagri.length, 4, "bozuk başvuruda varlik.js çağrılmaz");
});

test("b4) varlikAl: modül yüklenemezse ret ve sonraki denemede yeniden yükler", async () => {
  let n = 0; const win = {};
  win.ckModulAl = (a, v) => { n++; assert.equal(a, "varlik.js"); assert.equal(v, "f3"); if (n === 1) return Promise.reject(new Error("ag")); win.smcVarlik = { blobUrl: () => Promise.resolve("blob:x") }; return Promise.resolve() };
  const c = kurguYardim(win);
  await assert.rejects(c.varlikAl());
  await new Promise((r) => setTimeout(r, 0));
  const V = await c.varlikAl();
  assert.equal(typeof V.blobUrl, "function"); assert.equal(n, 2);
});

/* ---------- c) silinmiş dosya ---------- */
test("c1) karusel satırı: bayrak kapalı ve uyarı yokken gorselSatir0 aynen; silinmişte renk + uyarı, kırık görsel yok", () => {
  const yap = (hak, en, k0) => {
    const c = { window: { smcHak: hak }, el, EN: en, VID: false, GS: false, stokVar: () => true, gTercih: () => "stok", sessionStorage: null,
      gorselSatir0: () => k0, kutDugme: () => el("button", "btn-cizgi kr-kut-ac") };
    c.T = Tf(en); vm.createContext(c);
    vm.runInContext([kes(KURGU, "function kutAcik()"), kes(KURGU, "function kutYokMetni()"), kes(KURGU, "function gorselSatir(s,i)")].join("\n"), c);
    return c;
  };
  const k0 = el("div", "kr-so-gorsel");
  const kapali = yap({ kutuphane: { acik: false } }, false, k0);
  assert.equal(kapali.gorselSatir({}, 0), k0); assert.equal(k0.children.length, 0);
  assert.equal(yap({}, false, null).gorselSatir({}, 0), null, "satır yoksa yine yok");
  const acik = yap({ kutuphane: { acik: true } }, false, null);
  const s1 = acik.gorselSatir({ varlikYok: 5 }, 0);
  assert.equal(s1.firstChild.className, "kr-varlik-yok-sat");
  assert.equal(s1.firstChild.textContent, "Görsel kütüphaneden silindi");
  assert.equal(s1.querySelectorAll("img").length, 0);
  assert.ok(s1.querySelector(".kr-kut-ac"), "yeniden seçmek için Kütüphanem");
  const s2 = yap({ kutuphane: { acik: true } }, true, null).gorselSatir({ varlikYok: 5 }, 0);
  assert.equal(s2.firstChild.textContent, "Image was removed from your library");
  // görsel yeniden konunca uyarı yok
  assert.equal(acik.gorselSatir({ varlikYok: 5, gorsel: {} }, 0).querySelector(".kr-varlik-yok-sat"), null);
});

test("c2) video satırı: 'silik' türünde img yok, renk kutusu uyarı sınıflı", () => {
  const c = { window: { smcHak: { kutuphane: { acik: false } } }, el, EN: false, T: Tf(false), ikon: (a) => el("svg", "ik-" + a),
    vidKunye: () => el("span"), kunye: () => el("span"), vidSureSinif: () => 0, dugme: (cl, ik, m) => el("button", cl, m), tekil: (i) => "Sahne " + (i + 1),
    alakasizKapat() {}, degisAc() {}, alakasizEkle() {}, kutDugme: () => el("button", "kr-kut-ac") };
  vm.createContext(c);
  vm.runInContext([kes(KURGU, "function kutAcik()"), kes(KURGU, "function kutYokMetni()"), kes(KURGU, "function medyaTur(s)"), kes(KURGU, "function medyaAd(t)"), kes(KURGU, "function medyaSatir(s,i)")].join("\n"), c);
  const s = { varlikYok: 4 };
  assert.equal(c.medyaTur(s), "silik");
  assert.equal(c.medyaTur({ varlikYok: 4, bekleyen: {} }), "bekle");
  assert.equal(c.medyaTur({ gorsel: { kaynak: "varlik", thumb: "blob:x" } }), "varlik");
  assert.equal(c.medyaTur({}), "yok");
  const k = c.medyaSatir(s, 0);
  assert.equal(k.getAttribute("data-tur"), "silik");
  assert.equal(k.querySelectorAll("img").length, 0, "kırık görsel yok");
  assert.ok(k.querySelector(".kr-medya-renk.kr-varlik-yok"));
  assert.equal(k.querySelector(".kr-medya-tur").textContent, "Görsel kütüphaneden silindi");
  assert.equal(k.querySelector(".kr-kut-ac"), null, "bayrak kapalı → Kütüphanem yok");
  assert.equal(c.medyaAd("varlik"), "Kütüphanenden");
});

test("c3) silinmiş metinleri TR/EN eş; pencere notu ve marka yedeği aynı", () => {
  assert.match(KURGU, /function kutYokMetni\(\)\{return T\('Görsel kütüphaneden silindi','Image was removed from your library'\)\}/);
  assert.match(EK, /T\('Görsel kütüphaneden silindi','Image was removed from your library'\)/);
  assert.match(DEGIS, /T\('Görsel kütüphaneden silindi\. Başka bir görsel seç ya da renkle devam et\.','Image was removed from your library\. Pick another image or continue with color\.'\)/);
  assert.match(DEGIS, /return !!z\.begen\|\|t==='video'\|\|t==='foto'\|\|t==='yerel'\|\|t==='varlik'\}/);
  // varlik blob'u revoke edilmez, varlik.js'e bırakılır
  assert.doesNotMatch(KURGU.slice(KURGU.indexOf("function varlikKoy"), KURGU.indexOf("function kutAc(")), /revokeObjectURL/);
  assert.match(EK, /if\(id\)\{m\[tur\+'Varlik'\]=0;if\(ctx\.varlikBirak\)ctx\.varlikBirak\(id\)\}else if\(m\[tur\+'Url'\]\)URL\.revokeObjectURL/);
  // CSS: uyarı yüzeyi ve satır içi stil yok
  for (const s of [".kr-varlik-yok-sat", ".kr-varlik-yok-not", ".kr-medya-renk.kr-varlik-yok", ".st-kut-sira", ".kr-kut-ac"]) assert.ok(CSS.includes(s), s);
  const k3 = [SECICI, KURGU.slice(KURGU.indexOf("/* K3 (21.12): Kütüphane"), KURGU.indexOf("function kutModV")), EK.slice(EK.indexOf("/* K3: marka"), EK.indexOf("function yukleAlani")),
    MEDYA.slice(MEDYA.indexOf("/* K3 (21.12)"), MEDYA.indexOf("kutSira();\n") + 10)];
  for (const src of k3) { assert.ok(src.length > 200); assert.doesNotMatch(src, /\.style\b|innerHTML|setAttribute\('style'|<script/) }
});

/* ---------- d) kayıt biçimi ---------- */
function medyaAlKur(hak, marka) {
  const c = { window: { smcHak: hak }, VID: true, GS: false, PX: "https://www.pexels.com", MB_HEDEF: 1e6, MEDYA_STR: 2000, marka: marka || {},
    kirp: (s, n) => String(s == null ? "" : s).slice(0, n), pxVid: () => false, pxSrc: (u) => /^https:\/\/images\.pexels\.com\//.test(u || ""),
    pxSayfa: (u) => /^https:\/\/www\.pexels\.com\//.test(u || ""), paletId: () => "p1", sesVarsayilan: () => "a", ridGecerli: () => false,
    boyutB: (o) => JSON.stringify(o).length, JSON, Number };
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var VR_RE="), kes(KURGU, "function kutAcik()"), kes(KURGU, "function kutDurum()"), kes(KURGU, "function varlikId(v)"),
    kes(KURGU, "function varlikRef(r)"), kes(KURGU, "function altTemiz(a)"), kes(KURGU, "function medyaAl(tam)")].join("\n"), c);
  return c;
}
const PXF = { id: 11, src: "https://images.pexels.com/photos/11/a.jpeg", w: 10, h: 20, alt: "a", photographer: "P", url: "https://www.pexels.com/photo/11/" };
const st = (sahneler) => ({ sahneler, t: { template: "t", aspect: "9:16", ad: "Ad", kulp: "k", vurgu: "" }, aciklama: "c" });
const anahtarlar = (o, yol = "", out = []) => { if (o && typeof o === "object") for (const k of Object.keys(o)) { out.push([yol + k, o[k]]); anahtarlar(o[k], yol + k + ".", out) } return out };

test("d1) kütüphane öğesi yokken kayıt bayraktan bağımsız aynı (eski biçim)", () => {
  const sah = () => [{ text: "a", sub: "", secs: 3, gorsel: { ...PXF } }, { text: "b", sub: "", secs: 3 }];
  const kapali = medyaAlKur({ kutuphane: { acik: false } }); kapali.st = st(sah());
  const acik = medyaAlKur({ kutuphane: { acik: true } }); acik.st = st(sah());
  const a = JSON.stringify(kapali.medyaAl()), b = JSON.stringify(acik.medyaAl());
  assert.equal(a, b);
  assert.doesNotMatch(a, /varlik|kaynak|"marka"/);
});

test("d2) kütüphane fotoğrafı + marka: sunucu sözleşmesindeki biçim", () => {
  const c = medyaAlKur({ kutuphane: { acik: true } }, { logo: {}, logoVarlik: 3, arka: {}, arkaVarlik: 4 });
  const g = { kaynak: "varlik", varlik: 7, id: "varlik:7", src: "varlik:7", w: 100, h: 50, alt: "varlik: gizli", url: "", photographer: "", thumb: "blob:x" };
  c.st = st([{ text: "a", sub: "", secs: 3, gorsel: g }, { text: "b", sub: "", secs: 3, gorsel: { ...g, alt: "ürün" } }, { text: "c", sub: "", secs: 3, gorsel: { ...PXF } }]);
  const m = JSON.parse(JSON.stringify(c.medyaAl()));
  assert.deepEqual(m.photos[0], { k: "p1", kaynak: "varlik", id: 7, src: "varlik:7", w: 100, h: 50 }, "url/photographer/alt yok (alt 'varlik:' ile başlıyordu)");
  assert.equal(m.photos.length, 2, "aynı varlık tek fotoğraf");
  assert.deepEqual(m.scenes.map((s) => s.foto), ["p1", "p1", "p2"]);
  assert.equal(m.photos[1].src, PXF.src);
  assert.deepEqual(m.marka, { logo: "varlik:3", bg_image: "varlik:4" });
  assert.equal(m.yerel, undefined, "kütüphane logosu yalnız bu tarayıcıda değil");
  // sunucu: /varlik/i anahtar yalnız varlik|varlik_id|varlikId; "varlik:" metni yalnız url-benzeri anahtarlarda
  for (const [k, v] of anahtarlar(m)) {
    assert.doesNotMatch(k.split(".").pop(), /varlik/i, k);
    if (typeof v === "string" && /^\s*varlik\s*:/.test(v)) assert.match(k, /(^|\.)(src|logo|bg_image)$/, k);
  }
});

test("d3) bayrak kapalıyken kütüphane başvurusu kayda yazılmaz", () => {
  const c = medyaAlKur({ kutuphane: { acik: false } }, { logo: {}, logoVarlik: 3 });
  c.st = st([{ text: "a", sub: "", secs: 3, gorsel: { kaynak: "varlik", varlik: 7, src: "varlik:7", w: 1, h: 1 } }]);
  const m = c.medyaAl();
  assert.equal(m.photos.length, 0); assert.equal(m.scenes[0].foto, undefined); assert.equal(m.marka, undefined);
  assert.doesNotMatch(JSON.stringify(m), /varlik/);
});

test("d3b) bayrak bilinmiyorken (quota hatası, sessionStorage boş) başvuru yazılmaz; son bilinen açık yazılır", () => {
  const g = { kaynak: "varlik", varlik: 7, src: "varlik:7", w: 1, h: 1 };
  const c = medyaAlKur({ kutuphane: { acik: null } }, { logo: {}, logoVarlik: 3 });
  c.window.sessionStorage = { getItem: () => null };
  c.st = st([{ text: "a", sub: "", secs: 3, gorsel: { ...g } }]);
  const m = c.medyaAl();
  assert.equal(m.photos.length, 0); assert.equal(m.marka, undefined);
  assert.doesNotMatch(JSON.stringify(m), /varlik/);
  c.window.sessionStorage = { getItem: () => "1" };
  assert.equal(c.medyaAl().photos[0].src, "varlik:7");
});

test("d3c) yüklenmekte olan (bekleyen) kütüphane görseli kayda yazılmaz ve sahne vrAtla ile işaretlenir; Pexels bekleyen eskisi gibi", () => {
  const c = medyaAlKur({ kutuphane: { acik: true } });
  const s0 = { text: "a", sub: "", secs: 3, bekleyen: { kaynak: "varlik", varlik: 9, src: "varlik:9", alt: "" } };
  const s1 = { text: "b", sub: "", secs: 3, bekleyen: { ...PXF } };
  c.st = st([s0, s1]);
  const m = JSON.parse(JSON.stringify(c.medyaAl()));
  assert.equal(m.scenes[0].foto, undefined);
  assert.equal(s0.vrAtla, 1);
  assert.equal(s1.vrAtla, undefined);
  assert.deepEqual(m.photos.map((f) => f.src), [PXF.src]);
  assert.doesNotMatch(JSON.stringify(m), /varlik/);
});

/* varlikKoy vm: varlikSrc + Image taklidi; KUT_SIRA kuyruğu elle boşaltılır */
function varlikKoyKur(hak, ss, basari) {
  const kayit = [];
  const c = { window: { smcHak: hak, sessionStorage: ss || { getItem: () => null } }, Promise, Error, Number, setTimeout,
    kirp: (s, n) => String(s == null ? "" : s).slice(0, n), yerelBirak() {}, vidBirak() {}, gorselYenile() {}, varlikBirak() {},
    S: { durum() {}, toast() {} }, T: (a) => a, tekil: (i) => "Sahne " + (i + 1), DG: null,
    varlikSrc: (id) => basari ? Promise.resolve({ id, url: "blob:x" }) : Promise.reject(new Error("silindi")),
    Image: class { set src(u) { this.naturalWidth = 10; this.naturalHeight = 5; queueMicrotask(() => this.onload()) } } };
  c.guncelle = () => kayit.push(c.st.geri ? "geri" : "kayit");
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var VR_RE="), kes(KURGU, "function kutDurum()"), kes(KURGU, "function varlikId(v)"), kes(KURGU, "function altTemiz(a)"),
    kes(KURGU, "function varlikKoy(i,id,alt,o)")].join("\n"), c);
  c.st = { sahneler: [{}], geri: false };
  return { c, kayit };
}
const bekle = () => new Promise((r) => setTimeout(r, 5));

test("e4) bayrak bilinmiyorken sıradaki varlık: olay yine null getirirse yüklenmez, bekleyen düşer (eski akış)", async () => {
  const { c, kayit } = varlikKoyKur({ kutuphane: null }, null, true);
  c.varlikKoy(0, 7, "", { geri: true });
  assert.equal(c.st.sahneler[0].bekleyen.src, "varlik:7");
  assert.equal(c.KUT_SIRA.length, 1);
  c.window.smcHak.kutuphane = { acik: null };
  c.KUT_SIRA.forEach((f) => f(null)); await bekle();
  assert.equal(c.st.sahneler[0].bekleyen, null);
  assert.equal(c.st.sahneler[0].gorsel, undefined);
  assert.deepEqual(kayit, []);
  // sessionStorage son bilinen açık → yüklenir
  const b = varlikKoyKur({ kutuphane: null }, { getItem: () => null }, true);
  b.c.varlikKoy(0, 7, "", { geri: true });
  b.c.window.smcHak.kutuphane = { acik: true };
  b.c.KUT_SIRA.forEach((f) => f(true)); await bekle();
  assert.equal(b.c.st.sahneler[0].gorsel.src, "varlik:7");
  assert.match(EK, /if\(ctx\.kutDurum\(\)===true\)markaVarlik\(tur,id,'',\{geri:true\}\)/);
  assert.doesNotMatch(EK + KURGU, /acik!==false/);
});

test("e5) geri yükleme: yükleme sürerken kayıt başvurusuz gittiyse (vrAtla) yüklenince gerçek kayıt; yoksa kayıt tetiklenmez", async () => {
  const a = varlikKoyKur({ kutuphane: { acik: true } }, null, true);
  a.c.varlikKoy(0, 7, "", { geri: true }); await bekle();
  assert.equal(a.c.st.sahneler[0].gorsel.src, "varlik:7");
  assert.deepEqual(a.kayit, ["geri"]);
  const b = varlikKoyKur({ kutuphane: { acik: true } }, null, true);
  b.c.varlikKoy(0, 7, "", { geri: true }); b.c.st.sahneler[0].vrAtla = 1; await bekle();
  assert.deepEqual(b.kayit, ["kayit"]);
  assert.equal(b.c.st.sahneler[0].vrAtla, undefined);
  // silinmiş dosya: yer tutucu, başvuru kayda hiç gitmez
  const s = varlikKoyKur({ kutuphane: { acik: true } }, null, false);
  s.c.varlikKoy(0, 7, "", { geri: true }); await bekle();
  assert.equal(s.c.st.sahneler[0].varlikYok, 7);
  assert.equal(s.c.st.sahneler[0].bekleyen, null);
});

test("d4) geri yükleme: kayıttaki varlik fotoğrafı ve marka başvurusu varlikKoy / markaVarlikKoy'a gider", () => {
  const sv = KURGU.slice(KURGU.indexOf("function sonVer(m)"), KURGU.indexOf("function taslakVarlik("));
  assert.match(sv, /f\.kaynak==='varlik'&&varlikRef\(f\)\)\)ph\[f\.k\]=f/);
  assert.match(sv, /if\(f\.kaynak==='varlik'\)\{varlikKoy\(i,varlikRef\(f\),f\.alt,\{geri:true\}\);return\}/);
  assert.match(sv, /KE\.markaVarlikKoy\('logo',varlikId\(m\.marka\.logo\)\);KE\.markaVarlikKoy\('arka',varlikId\(m\.marka\.bg_image\)\)/);
  assert.match(EK, /markaVarlikKoy:markaVarlikKoy\}/);
});

/* ---------- e) /gen/video kutuphane:true yanıtı ---------- */
test("e1) temizle: varlik_id yalnız pozitif güvenli tam sayı; yoksa eski şekil", () => {
  const c = { KIND: "video", Number, Math, String, Array };
  vm.createContext(c); vm.runInContext(kes(MEDYA, "function temizle(x)"), c);
  const r = JSON.parse(JSON.stringify(c.temizle({ title: "t", scenes: [
    { text: "a", secs: 3, varlik_id: 5 }, { text: "b", varlik_id: "5" }, { text: "c", varlik_id: 0 }, { text: "d", varlik_id: -1 },
    { text: "e", varlik_id: 1.5 }, { text: "f", varlik_id: 2 ** 60 }, { text: "g" }] })));
  assert.deepEqual(r.scenes[0], { text: "a", sub: "", secs: 3, varlik_id: 5 });
  for (const s of r.scenes.slice(1)) assert.deepEqual(Object.keys(s), ["text", "sub", "secs"]);
});

test("e2) taslakVarlik: yalnız varlik_id'li ve boş sahne; bayrak kapalıyken hiç", () => {
  const yap = (hak) => {
    const koy = [];
    const c = { window: { smcHak: hak }, sessionStorage: null, varlikKoy: (...a) => koy.push(a), Number, Array };
    c.st = { sahneler: [{}, { gorsel: {} }, {}, { bekleyen: {} }, {}] };
    vm.createContext(c);
    vm.runInContext([satir(KURGU, "var VR_RE="), kes(KURGU, "function kutDurum()"), kes(KURGU, "function varlikId(v)"), kes(KURGU, "function taslakVarlik(dr,geri)")].join("\n"), c);
    c.taslakVarlik({ scenes: [{ varlik_id: 3 }, { varlik_id: 4 }, { varlik_id: "x" }, { varlik_id: 6 }, {}, { varlik_id: 9 }] }, false);
    return koy.map((a) => [a[0], a[1], a[3].geri]);
  };
  assert.deepEqual(yap({ kutuphane: { acik: true } }), [[0, 3, false]]);
  assert.deepEqual(yap({ kutuphane: { acik: false } }), []);
  assert.match(KURGU, /try\{kur\(det\);e\.preventDefault\(\);tm=true;taslakVarlik\(det\.draft,!!det\.geri\)\}/);
  assert.match(KURGU, /if\(!\(Array\.isArray\(m\.scenes\)&&m\.scenes\.length\)\)taslakVarlik\(sonDet\.draft,true\);/);
});

test("e3) varlikKoy oto-doldurmayı keser (elle) ve bayrak kapalıyken hiçbir şey yapmaz", () => {
  const vk = kes(KURGU, "function varlikKoy(i,id,alt,o)");
  assert.match(vk, /if\(!id\|\|!s\|\|kd===false\)return;/);
  assert.match(vk, /if\(!o\.sec\)\{s\.bekleyen=ham;s\.elle=true\}/);
  assert.match(vk, /s\.bekleyen=null;s\.varlikYok=id;gorselYenile\(j\);kaydet\(\);/);
  assert.match(vk, /if\(im\.naturalWidth>0\)coz/);
});

/* ---------- f) ?v sabitleri ---------- */
test("f1) ?v: 4 stüdyo sayfası + tembel modüller", () => {
  const BEK = { "studyo-kurgu.js": "f108", "studyo-kurgu-ek.js": "f54", "studyo-medya.js": "ap29", "studyo-kurgu.css": "f44" };
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) {
    const h = oku(p);
    for (const [a, v] of Object.entries(BEK)) {
      const m = [...h.matchAll(new RegExp("/assets/" + a.replace(".", "\\.") + "\\?v=([a-z0-9]+)", "g"))].map((x) => x[1]);
      assert.deepEqual(m, [v], p + " " + a);
    }
  }
  const mv = vm.runInNewContext("(" + satir(KURGU, "var MV=").match(/MV=(\{[^}]*\})/)[1] + ")");
  assert.deepEqual({ ...mv }, { "kurgu-degis.js": "f29", "kurgu-ses-ui.js": "f7", "varlik.js": "f3", "kutuphane-secici.js": "f5" });
  for (const p of ["kutuphane.html", "en/library.html"]) assert.match(oku(p), /\/assets\/varlik\.js\?v=f3"/, p);
  assert.ok(existsSync(new URL("assets/kutuphane-secici.js", kok)));
  assert.match(SECICI, /MK\['kutuphane-secici'\]=\{kur:function\(ctx\)\{/);
  assert.match(SECICI, /yb\.href=EN\?'\/en\/library':'\/kutuphane'/);
  for (const p of ["kutuphane.html", "en/library.html"]) assert.ok(existsSync(new URL(p, kok)), p);
});
