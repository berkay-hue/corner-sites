// node --test src/studyo-byux2.test.mjs — 26.12 Blog yazısı byux2 (byux YOL §1 byux2): okuma, hiyerarşi ve tek amber (ortak CSS). Yalnız istemci.
// a) studyo-blog.css (.bl-* bölgesi; .bo-* değişmez): okuma puntoları studyo.css'ten (gövde 16/400, özet 16 --ink2 + çizgi, H2 20/600, H3 16/600; kitte 18 yok), ölçü 32em, sonuç başlığı 16/600 + düz meta satırı
//    (13 px --ink3 tabular-nums, "·" CSS'te), "Yeni taslak" + ⋯ tek grup, kart ve ölçer adları gövde yazısı (--govde) 13/600, geniş kapta (≥976) kâğıt + SEO yanda yapışkan (metin kâğıtta ortalı),
//    sayfaya özel amber yok (kart kenarı/rozet nötr, gönder btn-cizgi), sonuçta form düğmesi çizgili (.st-uret.btn-ink), forced-colors gönder
//    ButtonFace/ButtonText + pasif GrayText + rozet CanvasText kenar; byux1'den kalanlar: kart içi bağlantı ≥ --hedef, iskelet tek kart + düzeyler,
//    "Aynı konuyla yeniden yaz" ≥ 32 px, gri notta --edge kenar + --surface dolgu.
// b) studyo-blog-yayin.js (vm + küçük sahte DOM): kart .bl-duzen'in ardında (SEO'dan sonra); gönder düğmeleri btn-cizgi; sonuç görünümünde
//    #uret btn-ink alır, "Markdown kopyala" [data-birincil] (tek birincil), öteki görünümlerde #uret birincil kalır. TR + EN.
// c) ?v: studyo-blog.css f30 (4 sayfa), studyo-blog-yayin.js f10 (2 sayfa; byux4 ile artı); eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const SB = oku("assets/studyo-blog.css"), ST = oku("assets/studyo.css"), Y = oku("assets/studyo-blog-yayin.js");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const SBy = yorumsuz(SB);
const bolum1 = SBy.slice(0, SBy.indexOf(".bo-sayfa .ana{")), yayinB = SBy.slice(SBy.indexOf(".bl-sayfa .bl-yayin{display:flex"));
const kural = (css, sec) => { const i = css.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return css.slice(i + sec.length + 1, css.indexOf("}", i)); };
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM: basit seçiciler (etiket, #id, .sınıf, [öz], [öz="d"]) + boşlukla soy ---------- */
function bilesik(s) {
  const m = { etiket: null, id: null, sinif: [], oz: [] };
  const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let x; while ((x = re.exec(s))) { if (x[1]) m.etiket = x[1].toUpperCase(); else if (x[2]) m.id = x[2]; else if (x[3]) m.sinif.push(x[3]); else m.oz.push([x[4], x[5]]); }
  return m;
}
function uyar(e, m) {
  if (e.tagName === "#TEXT") return false;
  if (m.etiket && e.tagName !== m.etiket) return false;
  if (m.id && e.id !== m.id) return false;
  for (const c of m.sinif) if (!e.sinifVar(c)) return false;
  for (const [k, v] of m.oz) { const a = e.getAttribute(k); if (a == null || (v != null && a !== v)) return false; }
  return true;
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; this.checked = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (k) => { if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (k) => { e.className = e.className.split(/\s+/).filter((x) => x !== k).join(" "); }, toggle: (k, v) => { (v ?? !e.sinifVar(k)) ? e.classList.add(k) : e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return String(this.className).split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { type: ev.type, target: this, preventDefault() {} }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return true; }
  click() { this.dispatchEvent({ type: "click" }); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const m = bilesik(sel); for (let x = this; x && x.tagName; x = x.parentNode) if (uyar(x, m)) return x; return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) {
    const parca = sel.trim().split(/\s+/).map(bilesik);
    return this.hepsi().filter((e) => {
      if (!uyar(e, parca[parca.length - 1])) return false;
      let i = parca.length - 2;
      for (let x = e.parentNode; x && i >= 0 && x !== this.parentNode; x = x.parentNode) if (x.tagName && uyar(x, parca[i])) i--;
      return i < 0;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge(en) {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.documentElement = new E("html", doc); doc.documentElement.setAttribute("lang", en ? "en" : "tr");
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (_ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.querySelector("#" + id);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.addEventListener = () => {}; doc.removeEventListener = () => {};
  return doc;
}
const yap = (doc) => (tag, cls, metin) => { const e = new E(tag, doc); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
/* "etiket#id.sınıf" kısa yazımıyla ağaç */
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}

/* ---------- a) studyo-blog.css ---------- */
// tas2-blog: sonuç yerleşimi ve başlık ölçüsü tasarim-blog.css'te
const TB = oku("assets/tasarim-blog.css").replace(/\/\*[\s\S]*?\*\//g, "");
test("a1) okuma: .bl-makale puntoyu geri çekmez (font / max-width:none yok, ölçü 32em ≤ 75 karakter), özet/H2/H3 kopyası yok; studyo.css gövde 16 · özet --fs-18 (= kitte 16) · H2 20 · H3 16/600; başlık kâğıtla ölçeklenir (24–40)", () => {
  assert.equal(kural(bolum1, ".bl-sayfa .bl-makale"), "max-width:32em", "≤ 75 karakter: 32em (gövde yazısında 68ch ~90 karakter); margin studyo.css'ten (0 auto, kâğıtta ortalı)");
  assert.ok(ST.includes(".bl-makale{max-width:68ch;margin:0 auto;"), "metin kâğıtta ortalı");
  for (const s of [".bl-sayfa .bl-makale .bl-ozet{", ".bl-sayfa .bl-makale h2{", ".bl-sayfa .bl-makale h3{"]) assert.ok(!SBy.includes(s), s);
  assert.doesNotMatch(SBy, /\.bl-makale\{[^}]*max-width:none/);
  assert.ok(ST.includes(".bl-makale{max-width:68ch;margin:0 auto;font:var(--t-16);"));
  assert.ok(ST.includes(".bl-makale .bl-ozet{margin-bottom:var(--g4);padding-bottom:var(--g3);border-bottom:1px solid var(--line);font-size:var(--fs-18);"));
  assert.ok(ST.includes(".bl-makale h2{margin:var(--g5) 0 var(--s3);font:var(--t-20-k);") && ST.includes(".bl-makale h3{margin:var(--g4) 0 var(--s2);font:var(--t-16-k)}"));
  // tas2-blog: yazı başlığı sayfanın en büyük yazısı; kâğıdın genişliğiyle ölçeklenir, eski 390 kuralı kalktı (çakışan iki tanım olmaz)
  assert.ok(TB.includes("#icerik :is(.tb-kagit h3,.bl-makale .bl-baslik){margin:0;color:var(--ink);font:700 clamp(1.5rem,1rem + 3cqw,2.5rem)/1.16 var(--baslik)"));
  assert.ok(!SBy.includes(".bl-sayfa .bl-makale .bl-baslik{font-size"), "eski 390 başlık kuralı yok");
});

test("a2) sonuç başlık satırı: h2 16/600; sayılar çerçevesiz düz meta (13 px --ink3 tabular-nums, ayraç '·' okunmaz); Yeni taslak + ⋯ tek grup", () => {
  assert.match(kural(bolum1, ".bl-sayfa .st-sonuc-ust h2"), /^font:var\(--t-16-k\);letter-spacing:0;/);
  const b = kural(bolum1, ".bl-sayfa .st-sonuc-ust .bl-bilgi");
  assert.match(b, /font:var\(--t-13\);font-variant-numeric:tabular-nums;color:var\(--ink3\)/);
  assert.equal(kural(bolum1, ".bl-sayfa .st-sonuc-ust .bl-bilgi span+span::before"), 'content:"·"/"";margin-inline-end:var(--s1b)');
  assert.ok(!/\.bl-bilgi span\{/.test(SBy), "rozet (kenar, hap) kuralı kalktı");
  assert.equal(kural(bolum1, ".bl-sayfa .st-sonuc-ust #yeni-taslak"), "margin-left:auto");
  assert.equal(kural(bolum1, ".bl-sayfa .st-sonuc-ust>#yeni-taslak+.son-menu"), "margin-left:calc(var(--s1) - var(--s3))");
});

test("a3) kart ve ölçer adları gövde yazısı (--govde) 13/600 (büyük harf ve eş aralık yok); sayı tabular-nums", () => {
  assert.equal(kural(bolum1, ".bl-sayfa .bl-snip-ad b,.bl-sayfa .bl-olc-ust>label"),
    "font:var(--w-600) var(--ck-fs-13)/var(--ck-lh-13) var(--govde);letter-spacing:0;text-transform:none;color:var(--ink)");
  assert.equal(kural(bolum1, ".bl-sayfa .bl-olc-sayi"), "font-variant-numeric:tabular-nums");
});

// tas2-blog: kâğıt + yapışkan yan sütun yerine kâğıt solda sahnede, SEO + Yayınla sağ panelde. Korunan kural aynı: SEO yayından önce, listesi
// her yükseklikte erişilir, ölçer dar sütunda tek sıra; kopyalama satırı hiçbir şeyin üstüne binmez
test("a4) SEO yayından önce; ≥1024 kâğıt solda, SEO ve Yayınla sağ panelde tek kayan alanda, kopyalama satırı panelin dibinde sabit", () => {
  for (const p of ["blog.html", "en/blog.html"]) {
    const h = oku(p), s = h.indexOf('id="d-sonuc"'), sira = ['id="bl-kagit"', 'id="tb-kay"', 'id="tb-bas"', 'id="bl-seo"', 'class="bl-dok"'].map((x) => h.indexOf(x, s));
    assert.ok(sira.every((x, i) => x > (i ? sira[i - 1] : s)), p + " sıra: kâğıt › panel (başlık › SEO) › kopyalama satırı " + sira);
  }
  assert.match(oku("assets/studyo-blog-yayin.js"), /\.tb-kay/, "Yayınla kartı panelin kayan alanına, SEO'nun altına eklenir");
  const i = TB.indexOf("@media screen and (min-width:1024px){"), g = TB.slice(i, TB.indexOf("\n}", i));
  assert.ok(i > 0 && g.includes("#icerik .bl-duzen{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr) var(--tm-panel)"));
  assert.match(g, /\.tb-kay\{flex:1 1 0;min-height:0;[^}]*overflow:/, "liste alçak ekranda da kaydırarak erişilir");
  /* tas2-ek: static yerine relative; bandın üst kenarındaki soluklaşma buna oturur, yapışkanlık yine yok */
  assert.ok(g.includes("#icerik .bl-dok{flex:none;position:relative;"), "kopyalama satırı yapışmaz, metnin üstüne binmez");
  assert.ok(TB.includes("#icerik .bl-olcer{grid-template-columns:minmax(0,1fr)"), "ölçer tek sütun");
  assert.ok(!SBy.includes("@container kr (min-width:976px)") && !/\.bl-yan\{[^}]*sticky/.test(SBy + TB), "eski yapışkan yan sütun kalktı");
});

test("a5) tek amber: .bl-* kurallarında --accent yok; kart üst kenarı --line, rozet --ck-surface-3 + --ink; sonuçta form düğmesi çizgili", () => {
  assert.doesNotMatch(bolum1 + yayinB, /var\(--(accent|on-accent)(-hover)?\)/);
  const k = kural(yayinB, ".bl-sayfa .bl-yayin");
  assert.match(k, /border:1px solid var\(--line\);border-radius/); assert.ok(!k.includes("border-top"), "ayrı üst kenar yok");
  assert.match(kural(yayinB, ".bl-sayfa .bl-yayin .bl-yy-rozet"), /background:var\(--ck-surface-3\);color:var\(--ink\)$/);
  assert.ok(!/\.btn\.bl-yy-gonder\{background/.test(yayinB), "sayfaya özel gönder dolgusu yok");
  assert.equal(kural(bolum1, '.bl-sayfa .st-uret.btn-ink:not(:disabled):not([aria-disabled="true"])'), "border:1px solid var(--edge);background:var(--surface);color:var(--ink);box-shadow:none");
});

test("a6) forced-colors: gönder ButtonFace/ButtonText/ButtonText kenar, pasif GrayText; rozet CanvasText kenar", () => {
  const i = SBy.indexOf("@media (forced-colors:active){"), fc = SBy.slice(i, SBy.indexOf("@media print", i));
  assert.ok(fc.includes(".bl-sayfa .bl-yayin .btn.bl-yy-gonder{background:ButtonFace;color:ButtonText;border-color:ButtonText}"));
  assert.ok(fc.includes('.bl-sayfa .bl-yayin .btn.bl-yy-gonder:is(:disabled,[aria-disabled="true"]){color:GrayText;border-color:GrayText}'));
  assert.ok(fc.includes(".bl-sayfa .bl-yayin .bl-yy-rozet{border:1px solid CanvasText}"));
});

test("a7) byux1'den kalanlar: kart içi bağlantı ≥ --hedef; iskelet iç kart değil, düzeyler ayrışır; 'Aynı konuyla yeniden yaz' düğmesinin özel kuralı yok (kabuk notu)", () => {
  assert.equal(kural(yayinB, ".bl-sayfa .bl-yayin .bl-yy-bag", 1), "color:inherit;text-decoration:underline;text-underline-offset:2px");
  assert.ok(yayinB.includes(".bl-sayfa .bl-yayin .bl-yy-bag{display:inline-block;padding-block:max(0px,calc(0px - var(--hedef-pay,0px)));margin-block:min(0px,var(--hedef-pay,0px))}"));
  assert.equal(kural(bolum1, ".bl-sayfa .bl-isk.isk-kart"), "gap:var(--s6);margin-top:var(--s2);padding:0;border:0;border-radius:0");
  assert.match(kural(bolum1, ".bl-sayfa .bl-isk>.isk-satir:first-child .isk-bas"), /height:var\(--s7\)/);
  assert.match(kural(bolum1, ".bl-sayfa .bl-isk>.isk-satir+.isk-satir .isk-bas"), /height:var\(--s5\)/);
  assert.ok(ST.includes(".isk-sat{height:var(--s3)}"), "gövde satırı 12 px (s7 32 > s5 20 > s3 12)");
  assert.ok(!bolum1.includes("#aktarim-not>.btn") && !bolum1.includes("#aktarim-not:not("), "kv2ux9: not kabuğun kit kutusunda; düğme ölçüsü ve hover studyo.css'te");
});

test("a8) kapsam: 1. bölüm ve yayın kartı kuralları yalnız Blog yazısı seçicileri (.bl-*/#uret değil .bo-*); satır içi stil yok", () => {
  for (const blok of [bolum1, yayinB]) {
    for (const m of blok.matchAll(/(^|\})([^{}@]+)\{/g)) {
      const sec = m[2].trim(); if (!sec || /^(from|to|\d)/.test(sec)) continue;
      assert.ok(!sec.includes(".bo-"), sec);
      assert.ok(/\.bl-|\.bl-sayfa/.test(sec), "Blog yazısı kapsamı: " + sec);
    }
  }
  const Yy = yorumsuz(Y); assert.ok(!/style=/.test(Yy) && !/\.style\.(?!setProperty)/.test(Yy) && !/innerHTML/.test(Yy));
});

/* ---------- b) studyo-blog-yayin.js ---------- */
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
async function kurY({ en = false, duzen = true, gorunum = "sonuc", mdPasif = false } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const sayfa = ekle(doc, b, "main.bl-sayfa", ["form#form", "div.st-onizle"]);
  const uret = ekle(doc, sayfa.querySelector("#form"), "button#uret.st-uret");
  const onz = sayfa.querySelector(".st-onizle"); onz.setAttribute("data-gorunum", gorunum);
  const sonuc = ekle(doc, onz, "div#d-sonuc.st-sonuc", duzen ? [["div.bl-duzen", [["div.bl-ana", ["article.bl-okur", ["div.bl-dok", [["div.st-arac", ["button#bl-kopya-md.btn.btn-ana"]]]]]], "aside.bl-yan"]]]
    : [["div.bl-ana", ["article.bl-okur", ["div.bl-dok", [["div.st-arac", ["button#bl-kopya-md.btn.btn-ana"]]]]]]]);
  const md = sonuc.querySelector("#bl-kopya-md"); if (mdPasif) md.setAttribute("aria-disabled", "true");
  const k = { istek: [], birincil: 0, gozcu: [] };
  const kopru = { hazir: () => true, baslik: () => "Başlık", meta: () => "Açıklama", md: () => "# Başlık\n\nMetin", govde: () => "Metin", kapak: () => null, taslakId: () => 5, yenile: null };
  const S = { T: (tr, e) => (en ? e : tr), el, blogKopru: kopru, oturumJeton: () => "t".repeat(43), durum: () => {}, kopyala: (t, ok) => ok() };
  const fetch = (u, o) => { k.istek.push(u); return yanit(200, { ok: true, providers: [], sites: [], posts: [] }); };
  class MO { constructor(f) { this.f = f; } observe(hedef, o) { k.gozcu.push({ f: this.f, hedef, o }); } }
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto, MutationObserver: MO };
  ctx.window = ctx; ctx.smcBirincil = () => { k.birincil++; };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const gorunumYap = (v) => { onz.setAttribute("data-gorunum", v); k.gozcu.forEach((g) => g.f([])); };
  return { k, uret, md, onz, sonuc, kart: doc.getElementById("bl-yayin"), gorunumYap };
}

test("b1) kart .bl-duzen'in ardında (kâğıt › araçlar › SEO › Yayınla); .bl-duzen yoksa eski yer (.bl-dok'tan sonra)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    const dz = y.sonuc.querySelector(".bl-duzen");
    assert.equal(y.kart.parentNode, y.sonuc); assert.equal(dz.nextSibling, y.kart);
    assert.deepEqual(y.sonuc.cocuk.map((c) => c.id || c.className), ["bl-duzen", "bl-yayin"]);
    assert.ok(!y.sonuc.querySelector(".bl-ana").contains(y.kart), "kart .bl-ana içinde değil");
    const y2 = await kurY({ en, duzen: false });
    assert.equal(y2.sonuc.querySelector(".bl-dok").nextSibling, y2.kart, "yedek yer");
  }
});

test("b2) gönder düğmesi ve Instagram bağlantısı btn-cizgi (sayfaya özel amber yok); metinler aynen", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    const g = y.kart.querySelectorAll(".bl-yy-gonder");
    assert.deepEqual(g.map((x) => x.className), ["btn btn-cizgi bl-yy-gonder", "btn btn-cizgi bl-yy-gonder bl-yy-ig"]);
  }
  assert.ok(Y.includes("var gb=dugme('btn-cizgi bl-yy-gonder','gonder',T('Taslak olarak gönder','Send as draft'));"));
  assert.ok(Y.includes("var igSp=el('span',null,T('Görsel stüdyosunda aç','Open in the visual studio'))"));
});

test("b3) tek birincil: sonuçta #uret btn-ink (panel.js aday saymaz), Markdown kopyala [data-birincil]; görünüm değişince geri döner", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    assert.ok(y.md.hasAttribute("data-birincil"), "Markdown kopyala birincil adayı");
    assert.ok(y.uret.sinifVar("btn-ink"), "sonuçta form düğmesi ikincil");
    assert.equal(y.k.birincil, 1, "panel.js yeniden seçer");
    assert.equal(y.k.gozcu.length, 1); assert.equal(JSON.stringify(y.k.gozcu[0].o), '{"attributes":true,"attributeFilter":["data-gorunum"]}'); assert.equal(y.k.gozcu[0].hedef, y.onz);
    for (const v of ["yuk", "hata", "duvar", "bos"]) { y.gorunumYap(v); assert.ok(!y.uret.sinifVar("btn-ink"), v + ": form düğmesi birincil"); }
    y.gorunumYap("sonuc"); assert.ok(y.uret.sinifVar("btn-ink"));
    const say = y.k.birincil; y.gorunumYap("sonuc"); assert.equal(y.k.birincil, say, "değişiklik yoksa yeniden seçim yok");
  }
});

test("b4) Markdown kopyala pasifse ya da görünüm sonuç değilse #uret birincil kalır (sayfa birincilsiz kalmaz)", async () => {
  const a = await kurY({ mdPasif: true }); assert.ok(!a.uret.sinifVar("btn-ink"));
  const b = await kurY({ gorunum: "bos" }); assert.ok(!b.uret.sinifVar("btn-ink")); assert.equal(b.k.birincil, 0);
});

/* ---------- c) ?v ---------- */
test("c) ?v: studyo-blog.css f30 (4 sayfa), studyo-blog-yayin.js f10 (2 sayfa; byux4); eski sürümler hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let sb = 0, yy = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog-yayin\.js\?v=f[1-9]"/, p);
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
    yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f23"/g) || []).length;
  }
  assert.deepEqual([sb, yy], [4, 2]);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<script src="/assets/studyo-blog-yayin.js?v=f23" defer></script>'), p);
});

test("a9) dar ekran (≤768): başlık + Yeni taslak + ⋯ ilk satırda, meta satırı altında tam genişlik; kart SEO'nun ardında 16 px aralıkla", () => {
  const i = SBy.indexOf("@media (max-width:768px){"), dar = SBy.slice(i, SBy.indexOf("@media (prefers-reduced-motion", i));
  assert.ok(dar.includes(".bl-sayfa .st-sonuc-ust .bl-bilgi{order:1;flex:1 1 100%}"));
  assert.match(kural(yayinB, ".bl-sayfa .bl-yayin"), /margin:var\(--s1\) 0 0;/);
  assert.equal(kural(bolum1, ".bl-sayfa .st-sonuc"), "gap:var(--s3)");
});
