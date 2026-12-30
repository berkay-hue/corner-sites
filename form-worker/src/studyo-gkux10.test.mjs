// node --test src/studyo-gkux10.test.mjs — 26.12 Görsel ve karusel gkux10 [ortak: kurgu-degis.js + studyo-kurgu.css tek satır]
// "Medyayı değiştir" penceresi: slayt dili ve tek kapatma (AK-A3-6, GR-A3b-1, GR-A3b-2, DG-M1'in KD kısmı).
// a) Terim: karuselde pencerenin hiçbir metninde (görünür, aria-label, sr) "sahne/scene" yok; "slayt/slide" var. Video'da "sahne" kalır.
// b) Tek kapatma: başlıkta yalnız ✕ "Kapat" ("Bitti" yok); ayakta sağdaki düğme son slayta kadar "Sonraki" (ilerler), son slaytta
//    "Bitti" (pencereyi kapatır, odak açan düğmeye döner); hiç pasif olmaz (uçta ipucu açıp ilk Esc'i yutan düğme yok);
//    pencerede tek dolgulu düğme: kit ck-btn--birincil (btn-ana yok).
// b5) İnceleme: Bitti'ye dönüşten sonra 400 ms ve çift tıkın ikinci tıkı yok sayılır; son slayta gelişte duyuru "Bitti pencereyi kapatır".
// c) "Bu slaytı beğendim": aria-pressed geçişli btn-cizgi + ✓ (basılıyken); ad sabit, slayt değişmez; şeritte ✓ ona göre.
// c2) İnceleme: düğme ile şerit ✓'si çelişmez — medyası hazır slayt basılı açılır, kapatınca ✓ kalkar, medya değişince geri gelir.
// d) Sayaç: "0/6 sahne hazır" yerine konum ("7 slayttan 3." / "Slide 3 of 7"; Video "5 sahneden 1." / "Scene 1 of 5").
// e) Esc ve cancel pencereyi kapatır, odak açan düğmeye döner. f) Stok seçici metinleri kipe göre.
// b4) KC: .kr-degis .ck-btn kitin yazı rengini alır (taban button{color:inherit} mürekkep zeminde yazıyı 1,06:1 bırakıyordu). g) ?v.
// Dosya vm'de küçük sahte DOM ile çalıştırılır (studyo-gkux7.test.mjs deseni; nitelik seçicileri eklendi).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KU = oku("assets/studyo-kurgu.js");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- sahte DOM (basit seçiciler: .sinif, [nit], [nit="v"], etiket; virgülle birden çok) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  remove() { if (this.parentNode) { this.parentNode.cocuk = this.parentNode.cocuk.filter((x) => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  yay(t, ek = {}) { const e = { target: this, key: ek.key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...ek }; (this.dinle[t] || []).forEach((f) => f(e)); return e; }
  click() { this.yay("click"); }
  focus() { this.doc.activeElement = this; }
  getContext() { return {}; }
  getClientRects() { return [1]; }
  closest(sel) { let x = this; while (x) { if (x.uyar && x.uyar(sel)) return x; x = x.parentNode; } return null; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  uyar(sel) {
    return sel.split(",").some((s) => {
      s = s.trim(); const m = s.match(/^([a-z]*)((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/i); if (!m) throw new Error("seçici: " + s);
      if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
      for (const c of (m[2].match(/\.[\w-]+/g) || [])) if (!this.sinifVar(c.slice(1))) return false;
      for (const a of (m[3].match(/\[[^\]]+\]/g) || [])) { const q = a.slice(1, -1).match(/^([\w-]+)(?:="([^"]*)")?$/); if (!q) throw new Error("nitelik: " + a); if (q[2] === undefined ? !this.hasAttribute(q[1]) : this.getAttribute(q[1]) !== q[2]) return false; }
      return true;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { return this.hepsi().filter((e) => e.uyar(sel)); }
}
class Dlg extends E {
  constructor(doc, cls) { super("dialog", doc, cls); this.open = false; }
  showModal() { this.open = true; }
  close() { if (!this.open) return; this.open = false; this.yay("close"); }
}
function belge() {
  const doc = { activeElement: null };
  doc.body = new E("body", doc); doc.documentElement = new E("html", doc);
  doc.createElement = (t) => (t === "dialog" ? new Dlg(doc) : new E(t, doc));
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  return doc;
}

/* ---------- ortam: pencere modülü + paylaşılan durum ---------- */
function ortam({ vid = false, en = false, n = 7, begen = [] } = {}) {
  const doc = belge(), K = { git: [], durum: [], toast: [], geri: 0, saat: 1e6 };
  const T = en ? (tr, e) => e : (tr) => tr;
  const el = (tag, cls, metin) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
  const ikon = (ad) => { const s = new E("svg", doc, "ikon"); s.setAttribute("data-ikon", ad); s.setAttribute("aria-hidden", "true"); return s; };
  const dugme = (cls, ik, metin, etiket) => { const b = el("button", "btn " + cls); b.type = "button"; if (ik) b.appendChild(ikon(ik)); if (metin) b.appendChild(el("span", null, metin)); if (etiket) { b.setAttribute("aria-label", etiket); b.setAttribute("data-ipucu", etiket); } return b; };
  const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
  const dby = (b, id, on) => { const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };
  const st = { mesgul: false, slayt: 0, oynat: null, t: { aspect: "4:5" }, q: "", konu: "sepet",
    sahneler: Array.from({ length: n }, (_, i) => ({ text: "Metin " + (i + 1), sub: "", begen: begen.includes(i) })) };
  const opener = el("button", "btn btn-cizgi kr-degis-ac"); doc.body.appendChild(opener);
  const ctx = { T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, el, ikon, dugme, pasif, dby, pasifMi: (b) => b.getAttribute("aria-disabled") === "true",
    st, M: { aspects: { "4:5": [4, 5], "9:16": [9, 16] }, drawSlide() {} }, S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) },
    KE: { aktarNot() {}, hataMetni: () => "x", ilerleYaz() {}, mesgul() {}, sure() {}, yerelBirak() {}, vidSekmeVar: () => false },
    R: { liste: null, degisB: opener }, TURLER: ["image/png", "image/jpeg", "image/webp"], MAXB: 5e6, YEREL_N: 0,
    boyut() {}, proje: () => ({}), medyaTur: (s) => (s.gorsel ? "foto" : "yok"), medyaAd: (t) => (t === "foto" ? T("Fotoğraf", "Photo") : T("Görselsiz · renk", "No media · colour")),
    kunye: () => el("p"), vidKunye: () => el("p"), stokVar: () => false, stokKilit: () => false, ilk4: () => "", tekil: (i) => (vid ? T((i + 1) + ". sahne", "Scene " + (i + 1)) : T((i + 1) + ". slayt", "Slide " + (i + 1))), tekilK: (i) => (vid ? T((i + 1) + ". sahne", "Scene " + (i + 1)) : T((i + 1) + ". slayt", "Slide " + (i + 1))).toLocaleLowerCase("en-US"),
    sahneyeGit: (i) => K.git.push(i), slaytGit() {}, oynatYaz() {}, gorselYenile() {}, guncelle() {}, vidBirak() {} };
  const window = { addEventListener() {}, smcGeri: 0 };
  const history = { state: null, pushState(s) { this.state = s; }, back() { K.geri++; this.state = null; } };
  vm.runInNewContext(KD, { window, document: doc, history, Date: { now: () => K.saat }, Promise, setTimeout, clearTimeout, requestAnimationFrame: (f) => setTimeout(f, 0), URL, Image: class {} });
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  const dlg = () => doc.body.querySelector("dialog.kr-degis");
  const q = (s) => dlg().querySelector(s);
  /* pencerenin tüm metni: görünür + aria-label + sr (gizli sr dahil; ekran okuyucu da duyar) */
  const tumMetin = () => { const d = dlg(); return [d.textContent, ...d.querySelectorAll("[aria-label]").map((e) => e.getAttribute("aria-label")), ...d.querySelectorAll("[data-ipucu]").map((e) => e.getAttribute("data-ipucu"))].join(" | "); };
  const konum = () => q(".kr-degis-serit").querySelectorAll(".kr-degis-kare").findIndex((b) => b.hasAttribute("aria-current"));
  return { api, ctx, st, doc, K, opener, dlg, q, tumMetin, konum, ilerle: (ms = 500) => { K.saat += ms; }, ac: (i = 0) => { opener.focus(); api.degisAc(i, opener); } };
}

/* ---------- a) terim ---------- */
test("a1) karusel (TR + EN): pencerenin hiçbir metninde sahne/scene yok; şerit, seçenek başlığı, ipucu, beğen ve konum slayt der", () => {
  const o = ortam(); o.ac(0);
  assert.doesNotMatch(o.tumMetin(), /sahne/i, o.tumMetin());
  assert.equal(o.q(".kr-degis-serit").getAttribute("aria-label"), "Slaytlar");
  assert.equal(o.q(".kr-degis-sec-h").textContent, "Bu slayt için");
  assert.equal(o.q(".kr-degis-ipucu").textContent, "← → ile slaytlar arasında geç · Esc kapatır");
  /* kv2ux7: görünen metin kısa, tam ad aria-label */
  assert.equal(o.q(".kr-degis-begen").textContent.replace("✓", ""), "Beğendim"); assert.equal(o.q(".kr-degis-begen").getAttribute("aria-label"), "Bu slaytı beğendim");
  assert.equal(o.q(".kr-degis-no").textContent, "1. slayt / 7");
  /* gezinince de (orta ve son slayt, beğenili) sahne yok */
  o.q(".kr-degis-snr").click(); o.q(".kr-degis-begen").click(); assert.doesNotMatch(o.tumMetin(), /sahne/i);
  for (let k = 0; k < 6; k++) o.q(".kr-degis-snr").click(); assert.equal(o.konum(), 6); assert.doesNotMatch(o.tumMetin(), /sahne/i);
  const e = ortam({ en: true }); e.ac(0);
  assert.doesNotMatch(e.tumMetin(), /scene/i, e.tumMetin());
  assert.equal(e.q(".kr-degis-serit").getAttribute("aria-label"), "Slides");
  assert.equal(e.q(".kr-degis-sec-h").textContent, "For this slide");
  assert.equal(e.q(".kr-degis-ipucu").textContent, "Use ← → to move between slides · Esc closes");
  /* kv2ux7: görünen metin kısa, tam ad aria-label */
  assert.equal(e.q(".kr-degis-begen").textContent.replace("✓", ""), "Keep"); assert.equal(e.q(".kr-degis-begen").getAttribute("aria-label"), "Keep this slide");
  for (let k = 0; k < 6; k++) e.q(".kr-degis-snr").click(); assert.doesNotMatch(e.tumMetin(), /scene/i);
});

test("a2) Video (TR + EN): aynı pencere sahne der (slayt yok)", () => {
  const o = ortam({ vid: true, n: 5 }); o.ac(0);
  const m = o.tumMetin(); assert.match(m, /sahne/i); assert.doesNotMatch(m, /slayt/i, m);
  assert.equal(o.q(".kr-degis-serit").getAttribute("aria-label"), "Sahneler");
  assert.equal(o.q(".kr-degis-sec-h").textContent, "Bu sahne için");
  assert.equal(o.q(".kr-degis-ipucu").textContent, "← → ile sahneler arasında geç · Esc kapatır");
  /* kv2ux7: görünen metin kısa, tam ad aria-label */
  assert.equal(o.q(".kr-degis-begen").textContent.replace("✓", ""), "Beğendim"); assert.equal(o.q(".kr-degis-begen").getAttribute("aria-label"), "Bu sahneyi beğendim");
  const e = ortam({ vid: true, n: 5, en: true }); e.ac(0);
  assert.doesNotMatch(e.tumMetin(), /slide/i); assert.equal(e.q(".kr-degis-sec-h").textContent, "For this scene");
  /* kv2ux7: görünen metin kısa, tam ad aria-label */
  assert.equal(e.q(".kr-degis-begen").textContent.replace("✓", ""), "Keep"); assert.equal(e.q(".kr-degis-begen").getAttribute("aria-label"), "Keep this scene");
});

/* ---------- b) tek kapatma ---------- */
test("b1) başlıkta yalnız ✕ Kapat; Bitti başlıkta yok; pencerede tek dolgulu düğme (ck-btn--birincil), btn-ana yok", () => {
  for (const vid of [false, true]) {
    const o = ortam({ vid }); o.ac(0);
    const bas = o.q(".kr-degis-bas").querySelectorAll("button");
    assert.equal(bas.length, 1, "başlıkta tek düğme"); assert.equal(bas[0].getAttribute("aria-label"), "Kapat"); assert.ok(bas[0].sinifVar("kr-degis-kapat"));
    assert.doesNotMatch(o.q(".kr-degis-bas").textContent, /Bitti/);
    assert.equal(o.dlg().querySelectorAll(".kr-degis-bitti").length, 0);
    assert.equal(o.dlg().querySelectorAll(".btn-ana").length, 0, "pencerede btn-ana yok");
    const bir = o.dlg().querySelectorAll(".ck-btn--birincil");
    assert.equal(bir.length, 1); assert.ok(bir[0].sinifVar("kr-degis-snr") && bir[0].sinifVar("ck-btn"), "dolgulu tek düğme ayaktaki sağ düğme");
    assert.ok(!bir[0].hasAttribute("data-ck-birincil"), "amber işareti (data-ck-birincil) yalnız sayfada; pencere mürekkep");
    assert.ok(o.q(".kr-degis-onc").sinifVar("btn-cizgi"), "Önceki çizgili kalır");
  }
});

test("b2) ayaktaki sağ düğme: son slayta kadar Sonraki (→, ilerler), sonda Bitti (pasif değil, ipucu yok); Bitti kapatır, odak açan düğmeye", async () => {
  const o = ortam(); o.ac(0); const snr = o.q(".kr-degis-snr");
  for (let k = 0; k < 6; k++) {
    assert.equal(snr.textContent, "Sonraki", "slayt " + (k + 1)); assert.ok(snr.querySelector("svg[data-ikon=\"ileri\"]"), "ok simgesi");
    assert.equal(snr.getAttribute("aria-disabled"), null); assert.equal(snr.getAttribute("data-ipucu"), null);
    snr.focus(); snr.click(); assert.equal(o.konum(), k + 1); assert.equal(o.dlg().open, true);
    assert.equal(o.doc.activeElement, snr, "odak aynı düğmede kalır");
  }
  assert.equal(snr.textContent, "Bitti"); assert.equal(snr.querySelector("svg"), null, "Bitti'de ok yok");
  assert.equal(snr.getAttribute("aria-disabled"), null, "sonda pasif değil"); assert.equal(snr.getAttribute("data-ipucu"), null, "uçta ipucu (ilk Esc'i yutan) yok");
  assert.equal(snr.getAttribute("aria-describedby"), null);
  assert.doesNotMatch(o.tumMetin(), /Zaten son sıradasın/);
  assert.equal(o.dlg().querySelectorAll("[id=\"kr-gorsel-dg-son\"]").length, 0);
  o.ilerle(); snr.click(); assert.equal(o.dlg().open, false, "Bitti pencereyi kapatır"); assert.equal(o.doc.activeElement, o.opener, "odak açan düğmeye döner");
  assert.equal(o.K.geri, 1, "geçmiş kaydı geri alınır");
  /* Önceki ile dönünce yeniden Sonraki olur; ilk slaytta Önceki pasif + neden (ipucu) kalır */
  o.ac(6); assert.equal(o.q(".kr-degis-snr").textContent, "Bitti");
  o.q(".kr-degis-onc").click(); assert.equal(o.q(".kr-degis-snr").textContent, "Sonraki");
  o.ac(0); const onc = o.q(".kr-degis-onc");
  assert.equal(onc.getAttribute("aria-disabled"), "true"); assert.equal(onc.getAttribute("data-ipucu"), "Zaten ilk sıradasın.");
  o.q(".kr-degis-snr").click(); assert.equal(onc.getAttribute("aria-disabled"), null); assert.equal(onc.getAttribute("data-ipucu"), null);
  /* EN + Video */
  const e = ortam({ en: true, vid: true, n: 2 }); e.ac(0); assert.equal(e.q(".kr-degis-snr").textContent, "Next");
  e.q(".kr-degis-snr").click(); assert.equal(e.q(".kr-degis-snr").textContent, "Done"); e.ilerle(); e.q(".kr-degis-snr").click(); assert.equal(e.dlg().open, false);
  await bekle(5);
});

test("b3) tek slaytlı karusel: sağdaki düğme baştan Bitti; ArrowRight sonda bir şey yapmaz", () => {
  const o = ortam({ n: 1 }); o.ac(0);
  assert.equal(o.q(".kr-degis-snr").textContent, "Bitti"); assert.equal(o.q(".kr-degis-onc").getAttribute("aria-disabled"), "true");
  const o2 = ortam({ n: 3 }); o2.ac(2); o2.dlg().yay("keydown", { key: "ArrowRight" }); assert.equal(o2.konum(), 2); assert.equal(o2.dlg().open, true);
  o2.dlg().yay("keydown", { key: "ArrowLeft" }); assert.equal(o2.konum(), 1); assert.equal(o2.q(".kr-degis-snr").textContent, "Sonraki");
});

test("b5) art arda Sonraki pencereyi kapatmaz: Bitti'ye dönüşten sonra 400 ms ve çift tıkın 2. tıkı yok sayılır; son slaytta duyuru", async () => {
  const o = ortam(); o.ac(4); const snr = o.q(".kr-degis-snr");
  snr.click(); assert.equal(o.konum(), 5); assert.equal(snr.textContent, "Sonraki");
  snr.yay("click", { detail: 1 }); assert.equal(o.konum(), 6); assert.equal(snr.textContent, "Bitti");
  snr.yay("click", { detail: 2 }); assert.equal(o.dlg().open, true, "çift tıkın ikinci tıkı kapatmaz");
  o.ilerle(399); snr.click(); assert.equal(o.dlg().open, true, "400 ms içinde gelen tık (ya da Enter) kapatmaz");
  o.ilerle(2); snr.yay("click", { detail: 2 }); assert.equal(o.dlg().open, true, "çift tık sonra da kapatmaz");
  snr.yay("click", { detail: 1 }); assert.equal(o.dlg().open, false, "sonra tek tık kapatır");
  /* son slayta gelişte duyuru Bitti'nin kapattığını söyler (TR / EN / Video); ara slaytlarda yok */
  const durum = (x) => x.dlg().querySelectorAll("p.sr").find((p) => p.getAttribute("role") === "status").textContent;
  const t = ortam(); t.ac(4); t.q(".kr-degis-snr").click(); await bekle(40); assert.doesNotMatch(durum(t), /Son slayt/);
  t.q(".kr-degis-snr").click(); await bekle(40); assert.equal(durum(t), "7. slayt: Metin 7 · Görselsiz · renk. Son slayt; Bitti pencereyi kapatır.");
  const e = ortam({ en: true }); e.ac(5); e.dlg().yay("keydown", { key: "ArrowRight" }); await bekle(40); assert.equal(durum(e), "Slide 7: Metin 7 · No media · colour. Last slide; Done closes this window.");
  const v = ortam({ vid: true, n: 2 }); v.ac(0); v.q(".kr-degis-snr").click(); await bekle(40); assert.match(durum(v), /\. Son sahne; Bitti pencereyi kapatır\.$/);
  /* sonda açılınca da ilk 400 ms tık kapatmaz (açan çift tıkın ikinci tıkı) */
  const a = ortam(); a.ac(6); a.q(".kr-degis-snr").click(); assert.equal(a.dlg().open, true); a.ilerle(); a.q(".kr-degis-snr").click(); assert.equal(a.dlg().open, false);
  /* KC: düğme genişliği sabit, ✕ sağ üstte (sayaç gizlenince de); ölü .kr-degis-bitti kuralı yok */
  const KC = oku("assets/studyo-kurgu.css");
  assert.ok(KC.includes(".kr-degis-snr{min-width:var(--s-px96)}")); assert.ok(KC.includes(".kr-degis-kapat{margin-inline-start:auto}"));
  assert.ok(!KC.includes(".kr-degis-bitti"));
});

/* ---------- c) beğendim ---------- */
test("c1) Bu slaytı beğendim: aria-pressed geçişli btn-cizgi + ✓ (basılıyken); ad sabit, slayt değişmez; şerit ✓ ona göre", () => {
  const o = ortam(); o.ac(2);
  let b = o.q(".kr-degis-begen");
  assert.ok(b.sinifVar("btn-cizgi") && !b.sinifVar("btn-hafif")); assert.equal(b.getAttribute("aria-pressed"), "false");
  assert.equal(b.querySelector(".kr-degis-begen-tik").hidden, true); assert.equal(b.querySelector(".kr-degis-begen-tik").getAttribute("aria-hidden"), "true");
  const kare = () => o.q(".kr-degis-serit").querySelectorAll(".kr-degis-kare")[2];
  assert.equal(kare().querySelector(".kr-degis-tik"), null);
  b.focus(); b.click();
  b = o.q(".kr-degis-begen");
  assert.equal(o.konum(), 2, "slayt değişmez"); assert.equal(o.st.sahneler[2].begen, true);
  assert.equal(b.getAttribute("aria-pressed"), "true"); assert.equal(b.querySelector(".kr-degis-begen-tik").hidden, false);
  assert.equal(b.textContent, "✓Beğendim", "ad sabit; ✓ yalnız görsel işaret"); assert.equal(b.getAttribute("aria-label"), "Bu slaytı beğendim");
  assert.equal(o.doc.activeElement, b, "odak yeniden çizimde aynı düğmede");
  assert.ok(kare().querySelector(".kr-degis-tik"), "şeritte ✓"); assert.match(kare().getAttribute("aria-label"), / · hazır$/);
  b.click(); b = o.q(".kr-degis-begen");
  assert.equal(b.getAttribute("aria-pressed"), "false"); assert.equal(o.st.sahneler[2].begen, false); assert.equal(b.querySelector(".kr-degis-begen-tik").hidden, true);
  assert.equal(kare().querySelector(".kr-degis-tik"), null);
  assert.ok(!/Bitti ile kapat|gözden geçti|Beğenildi/.test(o.tumMetin() + o.K.durum.join(" ")), "eski 'Beğenildi ✓' / 'Bitti ile kapat' yok");
  /* son slaytta da yerinde kalır (eskiden Bitti'ye odak atıyordu) */
  o.ac(6); o.q(".kr-degis-begen").click(); assert.equal(o.dlg().open, true); assert.equal(o.konum(), 6); assert.equal(o.q(".kr-degis-begen").getAttribute("aria-pressed"), "true");
  /* önceden beğenili slayt basılı açılır */
  const p = ortam({ begen: [0] }); p.ac(0); assert.equal(p.q(".kr-degis-begen").getAttribute("aria-pressed"), "true");
});

test("c2) beğendim ile şerit ✓ çelişmez: medyası hazır slayt basılı; kapatınca ✓ kalkar; medya değişince ✓ geri gelir", () => {
  const o = ortam(); o.st.sahneler[1].gorsel = { id: "p1" }; o.ac(1);
  const kare = () => o.q(".kr-degis-serit").querySelectorAll(".kr-degis-kare")[1];
  let b = o.q(".kr-degis-begen");
  assert.equal(b.getAttribute("aria-pressed"), "true", "fotoğraflı slayt basılı açılır"); assert.ok(kare().querySelector(".kr-degis-tik"));
  b.click(); b = o.q(".kr-degis-begen");
  assert.equal(b.getAttribute("aria-pressed"), "false"); assert.equal(kare().querySelector(".kr-degis-tik"), null, "kapatınca şeritte ✓ yok");
  assert.doesNotMatch(kare().getAttribute("aria-label"), /hazır/);
  b.click(); assert.equal(o.q(".kr-degis-begen").getAttribute("aria-pressed"), "true"); assert.ok(kare().querySelector(".kr-degis-tik"));
  o.q(".kr-degis-begen").click(); assert.equal(kare().querySelector(".kr-degis-tik"), null);
  o.st.sahneler[1].gorsel = { id: "p2" }; o.api.degisYaz();
  assert.equal(o.q(".kr-degis-begen").getAttribute("aria-pressed"), "true", "yeni medya: slayt yeniden hazır"); assert.ok(kare().querySelector(".kr-degis-tik"));
});

/* ---------- d) sayaç ---------- */
test("d1) başlık sayacı konum söyler: '7 slayttan 1.' (hazır sayısı yok); EN 'Slide 3 of 7'; Video '5 sahneden 1.' / 'Scene 2 of 5'", () => {
  const o = ortam({ begen: [0, 1] }); o.ac(0);
  assert.equal(o.q(".kr-degis-say").textContent, "7 slayttan 1.");
  o.q(".kr-degis-snr").click(); o.q(".kr-degis-snr").click(); assert.equal(o.q(".kr-degis-say").textContent, "7 slayttan 3.");
  assert.doesNotMatch(o.tumMetin(), /\d+\/\d+ \S+ hazır|\d+\/\d+ (scenes?|slides?) ready/, "x/n hazır sayacı yok");
  const e = ortam({ en: true }); e.ac(2); assert.equal(e.q(".kr-degis-say").textContent, "Slide 3 of 7");
  const v = ortam({ vid: true, n: 5 }); v.ac(0); assert.equal(v.q(".kr-degis-say").textContent, "5 sahneden 1.");
  const ve = ortam({ vid: true, n: 5, en: true }); ve.ac(1); assert.equal(ve.q(".kr-degis-say").textContent, "Scene 2 of 5");
  assert.ok(!KD.includes("sahne hazır") && !KD.includes(" ready'"), "eski sayaç metni kaynakta yok");
});

/* ---------- e) Esc / cancel ---------- */
test("e1) Esc ve cancel pencereyi kapatır, odak açan düğmeye döner (orta ve son slaytta)", () => {
  for (const i of [3, 6]) {
    const o = ortam(); o.ac(i); o.q(".kr-degis-snr").focus();
    const ev = o.dlg().yay("keydown", { key: "Escape" });
    assert.equal(ev.defaultPrevented, true); assert.equal(o.dlg().open, false, "Esc ilk basışta kapatır (slayt " + (i + 1) + ")");
    assert.equal(o.doc.activeElement, o.opener);
    o.ac(i); const c = o.dlg().yay("cancel"); assert.equal(c.defaultPrevented, true); assert.equal(o.dlg().open, false); assert.equal(o.doc.activeElement, o.opener);
    o.ac(i); o.q(".kr-degis-kapat").click(); assert.equal(o.dlg().open, false); assert.equal(o.doc.activeElement, o.opener);
  }
});

/* ---------- f) stok seçici metinleri ---------- */
test("f1) stok seçici: vazgeç, silinmiş slayt ve arama ön değeri notları karuselde slayt, Video'da sahne der", () => {
  const cifler = [
    ["Görsel eklenmedi; sahne görselsiz kalır.", "Görsel eklenmedi; slayt görselsiz kalır.", "No image added; the scene stays without one.", "No image added; the slide stays without one."],
    ["Deneme görseli kullanıldı; sahne silindiği için görsel eklenmedi.", "Deneme görseli kullanıldı; slayt silindiği için görsel eklenmedi.", "Trial image used; the scene was deleted, so no image was added.", "Trial image used; the slide was deleted, so no image was added."],
    ["Arama kutusu bu sahneden dolduruldu; istersen değiştir. ", "Arama kutusu bu slayttan dolduruldu; istersen değiştir. ", "The search is prefilled from this scene; change it if you like. ", "The search is prefilled from this slide; change it if you like. "],
  ];
  for (const [vtr, gtr, ven, gen] of cifler) assert.ok(KD.includes(`VID?T('${vtr}','${ven}'):T('${gtr}','${gen}')`), gtr);
  /* kipe bağlı olmayan "sahne/scene" metni kalmadı: her T(...) içindeki sahne/scene ya VID dalında ya Video'ya özgü */
  const kipsiz = [...KD.matchAll(/(.{0,6})T\('([^']*)','([^']*)'\)/g)].filter((m) => /sahne|scene/i.test(m[2] + m[3]) && !/VID\?$|VID\?\($|\):$/.test(m[1]));
  assert.deepEqual(kipsiz.map((m) => m[2]), [], "kipsiz sahne metni");
});

test("b4) KC: pencere içindeki kit düğmesi kitin yazı rengini alır (taban button{color:inherit} ezmesin; mürekkep zeminde yazı okunur)", () => {
  const KC = oku("assets/studyo-kurgu.css");
  assert.ok(KC.includes(".kr-degis .ck-btn{color:var(--_fg)}"));
  assert.equal((KC.match(/\.kr-degis \.ck-btn\{/g) || []).length, 1);
});

/* ---------- g) ?v ---------- */
test("g1) ?v: tembel kurgu-degis.js f6 (studyo-kurgu.js MV), studyo-kurgu.js f39 + studyo-kurgu.css f13 Görsel + Video (TR + EN); eski yok", () => {
  assert.match(KU, /var MV=\{'kurgu-degis\.js':'f23',/);
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.js?v=f81"], p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.css\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.css?v=f35"], p);
    assert.ok(!h.includes("studyo-kurgu.js?v=f32") && !h.includes("studyo-kurgu.css?v=f7"), p);
  }
});
