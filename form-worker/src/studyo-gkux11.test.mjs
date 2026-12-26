// node --test src/studyo-gkux11.test.mjs — 26.12 Görsel ve karusel gkux11 [ortak: studyo-kurgu.js]
// Panel sırası, tek oran denetimi, gezinici (AK-A3-3, GR-A3-4 tek yer kısmı, GR-A3-8 ve AK-G-gezinici JS kısmı, DG-M1 ve DG-M3'ün KU kısmı).
// a) Panel sırası: Slaytlar (her genişlikte açık) → Tasarım (kapalı) → Marka → [Görsel kaynakları] → Gönderi açıklaması; Video'da aynı sıra
//    ("Sahneler" açık → Ses → Tasarım kapalı → Marka → Gönderi açıklaması). Yayınla kartı panelin sonunda (YY değişmedi).
// b) Tasarım özeti "Kart · Mercan" (şablon · palet; oran yok), meta satırı oranı söylemeye devam eder.
// c) Tek oran denetimi (O11): Tasarım'daki 4 oran kartı yok; oran yalnız önizleme altındaki select ile; oran notu satırın altında.
// d) Noktalar: <600'de gizli ("‹ 1 / 7 ›" ve film şeridi kalır), 12'den fazla slaytta gizli; genişlik değişince yeniden bakılır.
// e) Metin: "…birini sil."; karusel kipinde "kart" → "slayt" (sahne Video'da kalır). f) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js");
const T = (tr) => tr;
const TEN = (tr, en) => en;

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.open = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus() { this.doc.activeElement = this; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => (k === e.tagName.toLowerCase()) || e.sinifVar(k)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge() { const doc = { activeElement: null }; doc.body = new E("body", doc); return doc; }
const elF = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
/* tek fonksiyon / blok: bildirimden "\n}\n"e kadar */
const fn = (bas) => { const a = KU.indexOf(bas); assert.ok(a >= 0, bas); return KU.slice(a, KU.indexOf("\n}\n", a) + 2); };
const satir = (bas) => { const a = KU.indexOf(bas); assert.ok(a >= 0, bas); return KU.slice(a, KU.indexOf("\n", a) + 1); };
const arasi = (bas, son) => { const a = KU.indexOf(bas), b = KU.indexOf(son, a); assert.ok(a >= 0 && b > a, bas + " … " + son); return KU.slice(a, b + son.length); };

/* ---------- a) panel sırası ---------- */
function panel({ vid = false, en = false, w = 390 } = {}) {
  const doc = belge(), el = elF(doc), R = {};
  const kutu = (cls) => () => el("div", cls);
  const g = {
    el, R, T: en ? TEN : T, VID: vid, ikon: (ad) => { const s = el("svg", "ikon"); s.ad = ad; return s; }, iz: el("div", "kr-izgara"), arac: null, st: {},
    kok: { getBoundingClientRect: () => ({ width: w }) }, window: { innerWidth: w },
    sahnelerKur: kutu("sahneler"), tasarimKur: kutu("tasarim"), markaKur: kutu("marka"), aciklamaKur: kutu("aciklama"),
    kaynakKur: () => { const k = el("div", "kr-kaynak"); k.hidden = true; return k; }, sesKartKur: () => { const k = el("details", "st-acilir kr-grup"); k.setAttribute("data-grup", "ses"); return k; },
    seslerAl: () => ({ then() {} }), sesYaz() {}, sesOto() {},
  };
  vm.runInNewContext(fn("function grup(") + arasi("  var pn=el('div','kr-panel');iz.appendChild(pn);", "pn.appendChild(grup('aciklama',T('Gönderi açıklaması','Post caption'),ac,false));") + "\nthis.pn=pn;", g);
  return g.pn.cocuk.map((c) => ({ ad: c.getAttribute("data-grup") || c.className, acik: c.open, baslik: c.tagName === "DETAILS" && c.cocuk[0] ? (c.cocuk[0].cocuk[1] || {}).textContent : null, gizli: c.hidden }));
}
test("a1) Görsel: Slaytlar (açık) → Tasarım (kapalı) → Marka (kapalı) → Görsel kaynakları → Gönderi açıklaması; 390 ve 1280'de aynı", () => {
  for (const w of [390, 1280]) {
    const p = panel({ w });
    assert.deepEqual(p.map((x) => x.ad), ["sahne", "tasarim", "marka", "kr-kaynak", "aciklama"], "genişlik " + w);
    assert.deepEqual(p.map((x) => x.acik), [true, false, false, false, false], "yalnız Slaytlar açık — genişlik " + w);
    assert.deepEqual(p.filter((x) => x.baslik).map((x) => x.baslik), ["Slaytlar", "Tasarım", "Marka", "Gönderi açıklaması"]);
    assert.equal(p[3].gizli, true, "Pexels yokken kaynak bloğu gizli (kaynakYaz açar)");
  }
  assert.deepEqual(panel({ en: true }).filter((x) => x.baslik).map((x) => x.baslik), ["Slides", "Design", "Brand", "Post caption"]);
  assert.ok(!/var genis=/.test(KU), "Slaytlar artık genişliğe bağlı değil");
});
test("a2) Video aynı sıra: Sahneler (açık) → Ses → Tasarım (kapalı) → Marka → Görsel kaynakları (kvux13) → Gönderi açıklaması; Yayınla kartı panelin sonunda (YY)", () => {
  for (const w of [390, 1280]) {
    const p = panel({ vid: true, w });
    assert.deepEqual(p.map((x) => x.ad), ["sahne", "ses", "tasarim", "marka", "kr-kaynak", "aciklama"], "kvux13: Görsel kaynakları Görsel'deki gibi açıklamanın önünde");
    assert.deepEqual(p.map((x) => x.acik), [true, false, false, false, false, false]);
    assert.equal(p[4].gizli, true, "Pexels yokken kaynak bloğu gizli");
    assert.equal(p[0].baslik, "Sahneler");
  }
  const YY = oku("assets/studyo-kurgu-yayin.js");
  assert.ok(YY.includes("function kartBul(){var p=c.R&&c.R.kr&&c.R.kr.isConnected?c.R.kr.querySelector('.kr-panel'):null;return p?{p:p,k:p.querySelector('.kr-yayin')}:null}"), "kart panelde (YY değişmedi)");
});

/* ---------- b) Tasarım özeti ---------- */
function ozet({ vid = false, en = false, aspect = "4:5", template = "kart", palette = "", secildi = false } = {}) {
  const doc = belge(), el = elF(doc);
  const R = { oz_tasarim: el("span"), oz_marka: el("span"), oz_sahne: el("span"), oz_aciklama: el("span"), meta: el("p") };
  const M = { templates: [{ id: "kart", name_tr: "Kart", name_en: "Card", palette: "mercan" }, { id: "kinetik", name_tr: "Kinetik", name_en: "Kinetic", palette: "mor" }],
    palettes: [{ id: "mercan", name_tr: "Mercan", name_en: "Coral" }, { id: "mor", name_tr: "Marka moru", name_en: "Brand purple" }, { id: "gece", name_tr: "Gece", name_en: "Night" }],
    aspects: { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] } };
  const st = { t: { template, aspect, palette, paletSecildi: secildi, ad: "" }, sahneler: Array.from({ length: vid ? 5 : 7 }, () => ({})), toplam: 15, aciklama: "abc" };
  const g = { R, M, st, VID: vid, EN: en, T: en ? TEN : T, el, marka: {}, baslangiclar() {}, sesYaz() {}, sn: (x) => x + " sn", indirYaz() {}, kaynakYaz() {}, aktarBilgiYaz() {} };
  vm.runInNewContext(["function tekMi(", "function birim(", "function bul(", "function tplO(", "function adi(", "function paletId("].map(satir).join("") + fn("function ozetYaz("), g);
  vm.runInNewContext("ozetYaz()", g);
  return { tasarim: R.oz_tasarim.textContent, meta: R.meta.textContent };
}
test("b1) Tasarım özeti 'Kart · Mercan' (şablon · palet, oran yok); meta satırı oranı söyler; seçilen palet ve EN", () => {
  assert.deepEqual(ozet(), { tasarim: "Kart · Mercan", meta: "7 slayt · 4:5 · 1080×1350" });
  assert.deepEqual(ozet({ aspect: "1:1" }), { tasarim: "Kart · Mercan", meta: "7 slayt · 1:1 · 1080×1080" }, "oran değişince özet aynı, meta değişir");
  assert.equal(ozet({ palette: "gece", secildi: true }).tasarim, "Kart · Gece");
  assert.deepEqual(ozet({ en: true }), { tasarim: "Card · Coral", meta: "7 slides · 4:5 · 1080×1350" });
  assert.deepEqual(ozet({ vid: true, template: "kinetik", aspect: "9:16" }), { tasarim: "Kinetik · Marka moru", meta: "5 sahne · 15 sn · 9:16 · 1080×1920" }, "Video'da da (kvux13: oran ve çözünürlük .kr-meta-ek parçasında; ≤600'de gizli)");
  assert.ok(KU.includes("R.oz_tasarim.textContent=adi(tplO(st.t.template))+' · '+adi(bul(M.palettes,paletId()));"));
});

/* ---------- c) tek oran denetimi ---------- */
function tasarim({ en = false, vid = false } = {}) {
  const doc = belge(), el = elF(doc), R = {}, S = { durum() {} };
  const M = { templates: [{ id: "kart", name_tr: "Kart", name_en: "Card", palette: "mercan" }, { id: "kinetik", name_tr: "Kinetik", name_en: "Kinetic", palette: "mor" }],
    palettes: [{ id: "mercan", name_tr: "Mercan", name_en: "Coral", bg: "#000", fg: "#fff", accent: "#f60" }, { id: "mor", name_tr: "Marka moru", name_en: "Brand purple", bg: "#000", fg: "#fff", accent: "#80f" }],
    aspects: { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] } };
  const g = { el, R, S, M, MOD: vid ? "video" : "gorsel", VID: vid, EN: en, T: en ? TEN : T, st: { t: { template: "kart", aspect: "4:5", palette: "", vurgu: "" } }, guncelle() {}, tercihYaz() {},
    dugme: (cls, ik, metin) => { const b = el("button", "btn " + cls); if (metin) b.textContent = metin; return b; }, oranSec() { throw new Error("Tasarım oranı değiştirmemeli"); } };
  vm.runInNewContext(["function bul(", "function tplO(", "function adi(", "function paletId(", "function alanGrubu(", "function paletRadyoYaz(", "function sifirYaz("].map(satir).join("") +
    fn("function secim(") + fn("function tasarimKur(") + "\nthis.ic=tasarimKur();", g);
  return { ic: g.ic, R };
}
test("c1) Tasarım'da oran kartı yok: alanlar Şablon + Renk paleti (vurgu ve Sıfırla aynı); şablon ve palet seçenekleri azalmadı (O12)", () => {
  const { ic, R } = tasarim();
  assert.deepEqual(ic.querySelectorAll("legend").map((l) => l.textContent), ["Şablon", "Renk paleti"]);
  const radyo = ic.querySelectorAll("input").filter((i) => i.type === "radio");
  assert.deepEqual([...new Set(radyo.map((i) => i.name))], ["kr-gorsel-sablon", "kr-gorsel-palet"], "oran radyosu yok");
  assert.equal(radyo.filter((i) => i.name.endsWith("-sablon")).length, 2); assert.equal(radyo.filter((i) => i.name.endsWith("-palet")).length, 2);
  assert.ok(R.vurgu && R.sifir, "Kendi vurgu rengin + Sıfırla duruyor");
  assert.equal(R.kirpNot, undefined, "oran notu Tasarım'da kurulmuyor");
  assert.deepEqual(tasarim({ en: true }).ic.querySelectorAll("legend").map((l) => l.textContent), ["Template", "Colour palette"]);
  assert.deepEqual(tasarim({ vid: true }).ic.querySelectorAll("legend").map((l) => l.textContent), ["Şablon", "Renk paleti"], "Video'da da");
  for (const s of ["secim('oran'", "'kr-oranlar'", "'kr-oran-izgara'", "kr-oran-sekil", "'Reels · Hikâye'"]) assert.ok(!KU.includes(s), s);
  assert.ok(KU.includes("M.templates.forEach(function(tp){") && KU.includes("M.palettes.forEach(function(p){"), "seçenekler motorun tam listesinden");
});
test("c2) oran yalnız önizleme altındaki select ile: eylemKur'da tek seçim (dört oran), değişim oranSec'ten geçer; oranSec radyo aramaz", () => {
  const s = fn("function eylemKur(){");
  assert.equal((s.match(/el\('select'/g) || []).length, 1);
  assert.ok(s.includes("ORANLAR.forEach(function(a){var o=el('option',null,a+' · '+T(ORAN_AD[a][0],ORAN_AD[a][1]));o.value=a;se.appendChild(o)});"));
  assert.ok(s.includes("se.addEventListener('change',function(){if(pasifMi(se)){se.value=st.t.aspect;var kn=d.getElementById('kr-'+MOD+'-kayit-neden');if(kn&&!kn.hidden)S.durum(kn.textContent);return}if(se.value!==st.t.aspect){oranSec(se.value);S.durum(oranDuyuru(se.value))}});"), "kvux6: kayıtta pasif seçim geri döner, nedeni duyurulur");
  assert.equal((KU.match(/oranSec\(/g) || []).length, 3, "yalnız tanım + önizleme altındaki select + formdaki #oran-secim çipi (Tasarım kartı yok)");
  /* oranSec çalıştırılır: kök sorgusu (eski radyo eşleme) yok; select ve meta aynı yoldan tazelenir */
  const iz = { guncelle: 0, kirp: 0, oranYaz: 0 }, sel = { value: "4:5" };
  const g = { ORANLAR: ["9:16", "1:1", "4:5", "16:9"], OC: null, S: { depo() {} }, TK: "k", st: { t: { aspect: "4:5" }, oynat: null }, M: { aspects: { "1:1": [1080, 1080], "4:5": [1080, 1350] } },
    R: { oranSel: sel }, kok: { querySelector() { throw new Error("radyo aranmamalı"); } }, oranYaz: () => iz.oranYaz++, guncelle: (o) => { iz.guncelle++; assert.deepEqual(JSON.parse(JSON.stringify(o)), { tercih: true }); }, kirpNot: () => iz.kirp++, vidOranDegis() {}, tercihOku: () => ({}) };
  vm.runInNewContext(fn("function oranSec(") + fn("function oranCipYaz(") + "\noranSec('1:1');", g);
  assert.equal(g.st.t.aspect, "1:1"); assert.equal(sel.value, "1:1"); assert.deepEqual(iz, { guncelle: 1, kirp: 1, oranYaz: 1 });
});
test("c3) oran notu oran satırının altında (eylemKur → durum bloğu (kvux13: iki sayfada) → kirpNotKur); medya kırpılınca görünür; TR + EN, Görsel 'Medyayı değiştir' der", () => {
  const sk = fn("function sahneKur(){");
  const i1 = sk.indexOf("k.appendChild(eylemKur());"), i2 = sk.indexOf("k.appendChild(kirpNotKur());"), i3 = sk.indexOf("  k.appendChild(aktarKur());"), i4 = sk.indexOf("var sr=el('ol','kr-serit')");
  assert.ok(i1 > 0 && i1 < i3 && i3 < i2 && i2 < i4, [i1, i3, i2, i4].join(","));
  const kur = (vid, en) => { const doc = belge(), g = { el: elF(doc), R: {}, VID: vid, MOD: vid ? "video" : "gorsel", T: en ? TEN : T }; vm.runInNewContext(fn("function kirpNotKur(){") + "\nthis.n=kirpNotKur();", g); return g; };
  const a = kur(false, false);
  assert.equal(a.n, a.R.kirpNot); assert.equal(a.n.hidden, true); assert.ok(a.n.sinifVar("ipucu") && a.n.sinifVar("kr-kirp-not")); assert.equal(a.n.tagName, "P");
  assert.equal(a.n.id, "kr-gorsel-kirp-not"); assert.equal(kur(true, false).n.id, "kr-video-kirp-not");
  assert.equal(a.n.textContent, "Oran değişti; fotoğraflar yeni orana göre kırpılır. Gerekirse “Medyayı değiştir”den düzelt.");
  assert.equal(kur(false, true).n.textContent, "Aspect ratio changed; photos are cropped to fit. Fix any with “Swap media” if needed.");
  assert.equal(kur(true, false).n.textContent, "Oran değişti; fotoğraf ve videolar yeni orana göre kırpılır. Gerekirse “Medyayı değiştir”den düzelt.");
  assert.ok(!KU.includes("Gerekirse karttan değiştir") && !KU.includes("Swap one from its card"));
  /* kirpNot görünürlüğü: kırpılan medya varken görünür ve oran seçimini açıklar; medya kalmayınca kapanır, bağ da kalkar */
  const sel = { oz: {}, getAttribute(a) { return this.oz[a] ?? null; }, setAttribute(a, b) { this.oz[a] = String(b); }, removeAttribute(a) { delete this.oz[a]; } };
  const g = { R: { kirpNot: { hidden: true, id: "kr-gorsel-kirp-not" }, oranSel: sel }, st: { ilkOran: "9:16", t: { aspect: "1:1" }, sahneler: [{}, { gorsel: {} }] }, vidKirpilir: () => false };
  const dbyF = KU.slice(KU.indexOf("function dby("), KU.indexOf("\nfunction ", KU.indexOf("function dby(")) + 1);
  vm.runInNewContext(dbyF + fn("function kirpNot(){") + "\nkirpNot();", g); assert.equal(g.R.kirpNot.hidden, false);
  assert.equal(sel.oz["aria-describedby"], "kr-gorsel-kirp-not");
  g.st.sahneler = [{}, {}]; vm.runInNewContext("kirpNot();", g); assert.equal(g.R.kirpNot.hidden, true);
  assert.equal(sel.oz["aria-describedby"], undefined);
  /* taslağın ilk oranına dönülünce kapanır (9:16 → 1:1 → 9:16) */
  g.st.sahneler = [{ gorsel: {} }]; vm.runInNewContext("kirpNot();", g); assert.equal(g.R.kirpNot.hidden, false);
  g.st.t.aspect = "9:16"; vm.runInNewContext("kirpNot();", g); assert.equal(g.R.kirpNot.hidden, true);
  assert.equal(sel.oz["aria-describedby"], undefined);
  /* medya değişince de bakılır: guncelle kirpNot'u çağırır; ilk oran taslak kurulurken saklanır */
  assert.ok(fn("function guncelle(o){").includes("ozetYaz();kucuklerZamanla();kirpNot();"));
  assert.ok(KU.includes("st=durumKur(det);st.konu=aramaMetni(det.body&&det.body.topic);st.ilkOran=st.t.aspect;R={};"));
});
test("c4) oran duyurusu tek: 'Oran: 1:1'; kırpma notu görünürse kısa ek (Görsel fotoğraflar, Video fotoğraf ve videolar); TR + EN", () => {
  const duy = (vid, en, gizli) => { const g = { R: { kirpNot: gizli == null ? null : { hidden: gizli } }, VID: vid, T: en ? TEN : T }; vm.runInNewContext(fn("function oranDuyuru(") + "\nthis.m=oranDuyuru('1:1');", g); return g.m; };
  assert.equal(duy(false, false, true), "Oran: 1:1");
  assert.equal(duy(false, false, null), "Oran: 1:1");
  assert.equal(duy(false, true, true), "Aspect ratio: 1:1");
  assert.equal(duy(false, false, false), "Oran: 1:1. Fotoğraflar kırpılır.");
  assert.equal(duy(false, true, false), "Aspect ratio: 1:1. Photos are cropped.");
  assert.equal(duy(true, false, false), "Oran: 1:1. Fotoğraf ve videolar kırpılır.");
  assert.equal(duy(true, true, false), "Aspect ratio: 1:1. Photos and videos are cropped.");
});

/* ---------- d) noktalar ---------- */
function noktalar({ dar = true, n = 7, vid = false, mm = true } = {}) {
  const doc = belge(), el = elF(doc), mq = { matches: dar, dinle: [], addEventListener(t, f) { this.dinle.push([t, f]); } };
  const window = mm ? { matchMedia: (q) => { mq.q = q; return mq; } } : {};
  const g = { el, window, VID: vid, st: { sahneler: Array.from({ length: n }, () => ({})), slayt: 0 }, R: { noktalar: el("div", "kr-noktalar") }, tekil: (i) => (i + 1) + ". slayt", slaytGit() {} };
  vm.runInNewContext(arasi("function noktaCiz(){", "else if(DAR.addListener)DAR.addListener(noktaGizle)}") + "\nthis.noktaCiz=noktaCiz;", g);
  g.noktaCiz();
  return { g, mq };
}
test("d1) noktalar <600'de gizli (sorgu max-width: 599.98px), ≥600'de görünür, 12'den fazla slaytta gizli; düğmeler yine kurulur (aria-current için)", () => {
  const a = noktalar();
  assert.equal(a.mq.q, "(max-width: 599.98px)"); assert.equal(a.g.R.noktalar.hidden, true); assert.equal(a.g.R.noktalar.cocuk.length, 7);
  assert.equal(noktalar({ dar: false }).g.R.noktalar.hidden, false);
  assert.equal(noktalar({ dar: false, n: 13 }).g.R.noktalar.hidden, true);
  assert.equal(noktalar({ dar: false, n: 12 }).g.R.noktalar.hidden, false);
  assert.equal(noktalar({ mm: false }).g.R.noktalar.hidden, false, "matchMedia yoksa eski davranış");
  const css = oku("assets/studyo-kurgu.css");
  assert.ok(css.includes(".kr-noktalar[hidden]+.kr-saat{flex:1;text-align:center}"), "gizliyken '1 / 7' ortada, oklar uçta (KC değişmedi)");
});
test("d2) genişlik değişince yeniden bakılır (change dinleyicisi); Video'da dinleyici yok; '‹ 1 / 7 ›' ve film şeridi kalır", () => {
  const a = noktalar({ dar: false });
  assert.equal(a.mq.dinle.length, 1); assert.equal(a.mq.dinle[0][0], "change");
  a.mq.matches = true; a.mq.dinle[0][1](); assert.equal(a.g.R.noktalar.hidden, true);
  a.mq.matches = false; a.mq.dinle[0][1](); assert.equal(a.g.R.noktalar.hidden, false);
  a.g.R = {}; a.mq.dinle[0][1](); /* kurgu kapalıyken hata yok */
  assert.equal(noktalar({ vid: true }).mq.dinle.length, 0);
  const sk = fn("function sahneKur(){");
  assert.ok(sk.includes("R.sira=el('span','kr-saat');") && sk.includes("T('Önceki slayt','Previous slide')") && sk.includes("T('Sonraki slayt','Next slide')"));
  assert.ok(sk.includes("seritKur();if(!VID)noktaKur();"));
  const sc = fn("function slaytCiz(){"); assert.ok(sc.includes("R.sira.textContent=(st.slayt+1)+' / '+n;"));
});

/* ---------- e) metin ---------- */
test("e1) '…birini sil.' (sen dili); karuselde 'kart' yerine 'slayt' (Video'da 'sahne'); plan ve hak içeriği aynı", () => {
  assert.ok(KU.includes("T('Listede en çok {n} öğe olabilir; yenisini eklemek için birini sil.','The list holds up to {n} items; delete one to add another.')"));
  assert.ok(!KU.includes("birini silin."));
  for (const s of ["VID?T('Diğer sahnelere görsel Pro planda.','Images for other scenes on Pro.'):T('Diğer slaytlara görsel Pro planda.','Images for other slides on Pro.')",
    "(VID?T('Sahnelerde “Görsel ekle” ile kendin arayabilirsin.','You can search yourself with “Add image” on each scene.'):T('Slaytlarda “Görsel ekle” ile kendin arayabilirsin.','You can search yourself with “Add image” on each slide.'))",
    "function kartAd(n){return VID?T(n+' sahneye',n+(n===1?' scene':' scenes')):T(n+' slayta',n+(n===1?' slide':' slides'))}",
    "T((VID?'İlk sahneye':'İlk slayta')+' deneme görseli eklendi. ','Trial image added to the first '+(VID?'scene':'slide')+'. ')+DENEME_BITTI+'.'"]) assert.ok(KU.includes(s), s);
  for (const s of ["Diğer kartlara", "other cards on Pro", "Kartlarda “Görsel", "on each card.", "' karta'", "'İlk karta'", "the first '+(VID?'scene':'card')"]) assert.ok(!KU.includes(s), s);
  /* kartAd çalışır */
  const g = { VID: false, T }; vm.runInNewContext(satir("function kartAd("), g);
  assert.equal(g.kartAd(3), "3 slayta"); g.T = TEN; assert.equal(g.kartAd(1), "1 slide"); g.VID = true; g.T = T; assert.equal(g.kartAd(2), "2 sahneye");
  /* §4-K6 plan metni gkux3'te (yalnız terim), içerik aynı */
  assert.ok(KU.includes("T('Slaytlara Pexels fotoğrafı ekleme Pro ve Enterprise planlarında.','Adding Pexels photos to slides comes with the Pro and Enterprise plans.')"));
});

/* ---------- f) ?v ---------- */
test("f1) ?v: studyo-kurgu.js f39 Görsel + Video (TR + EN), başka HTML yüklemiyor; tembel modül sürümleri (MV) aynı; eski yok", () => {
  const yukleyen = [];
  const gez = (d) => { for (const f of readdirSync(new URL(d, S), { withFileTypes: true })) { const yol = d + f.name; if (f.isDirectory()) { if (!/^(kit|assets|_|\.)/.test(f.name)) gez(yol + "/"); } else if (f.name.endsWith(".html")) { const h = oku(yol); const m = h.match(/\/assets\/studyo-kurgu\.js\?v=[A-Za-z0-9]+/g); if (m) { assert.deepEqual(m, ["/assets/studyo-kurgu.js?v=f55"], yol); yukleyen.push(yol); } } } };
  gez("");
  assert.deepEqual(yukleyen.sort(), ["en/video.html", "en/visual.html", "gorsel.html", "video.html"]);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f17','kurgu-ses-ui.js':'f3','varlik.js':'f1','kutuphane-secici.js':'f1'}"));
});
