// node --test src/seo-analiz-istemci.test.mjs — SEO analizi istemcisi (seo-analiz.js + seo-analizi.html / en/seo-analysis.html).
// dtux7 (Ç4 tek yerleşim): rapor başlığında "Blog yazısına dönüştür" (Yeni analiz yok, alttaki ikincil), sıkı puan kartı (≤768 halka
// 96 px, döküm kapalı), sorun → önerilen metin bağlantısı (yalnız kural maddeleri, başlık ve meta), anahtar kelime tablosu tam satır
// kart + odaklanabilir bölge + cümle düzeninde başlık, Blog köprüsünde konu + anahtar. Davranış: gerçek HTML küçük sahte DOM'a
// ayrıştırılır, seo-analiz.js vm'de çalışır, /gen/seo sahte fetch ile yanıtlanır (ağ yok). Kural maddeleri seo.js ruleIssues'tan gelir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { registerHooks } from "node:module";

/* seo.js zinciri cloudflare: modüllerini içe aktarır (seo.test.mjs ile aynı saplama); burada yalnız ruleIssues kullanılır */
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
const { ruleIssues } = await import("./seo.js");

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const SJ = oku("assets/seo-analiz.js"), SC = oku("assets/seo-analiz.css");
const SAYFA = [["seo-analizi.html", "tr"], ["en/seo-analysis.html", "en"]];

/* ---------- küçük sahte DOM ---------- */
const BOS_ETIKET = new Set(["meta", "link", "input", "br", "img", "hr", "source", "wbr"]);
const VARLIK = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: "\u00a0" };
const cozVarlik = (s) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => VARLIK[k]);
function bilesik(sec) {
  const m = /^([a-zA-Z0-9]+|\*)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\])*)$/.exec(sec.trim());
  if (!m) throw new Error("seçici desteklenmiyor: " + sec);
  const parca = [...(m[2] || "").matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)];
  return (e) => {
    if (e.nodeType !== 1) return false;
    if (m[1] && m[1] !== "*" && e.localName !== m[1].toLowerCase()) return false;
    return parca.every((p) => (p[1] ? e.id === p[1] : p[2] ? e.classList.contains(p[2]) : p[4] != null ? e.getAttribute(p[3]) === p[4] : e.hasAttribute(p[3])));
  };
}
function eslesir(e, sec) {
  return sec.split(",").some((s) => {
    const zincir = s.trim().split(/\s+/).map(bilesik);
    if (!zincir.at(-1)(e)) return false;
    let i = zincir.length - 2;
    for (let p = e.parentNode; p && i >= 0; p = p.parentNode) if (p.nodeType === 1 && zincir[i](p)) i--;
    return i < 0;
  });
}
class Dugum { constructor(doc) { this.ownerDocument = doc; this.parentNode = null; this.childNodes = []; } }
class Metin extends Dugum {
  constructor(doc, t) { super(doc); this.nodeType = 3; this.data = t; }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
}
class Parca extends Dugum {
  constructor(doc) { super(doc); this.nodeType = 11; }
  appendChild(n) { return Oge.prototype.appendChild.call(this, n); }
}
class Oge extends Dugum {
  constructor(doc, tag) { super(doc); this.nodeType = 1; this.localName = tag.toLowerCase(); this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.dinle = {};
    this.style = { setProperty: (k, v) => { this.style[k] = v; } }; this._deger = ""; }
  getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  hasAttribute(n) { return this.attrs.has(n); }
  removeAttribute(n) { this.attrs.delete(n); }
  bayrak(n, v) { if (v) this.setAttribute(n, ""); else this.removeAttribute(n); }
  get id() { return this.getAttribute("id") || ""; } set id(v) { this.setAttribute("id", v); }
  get className() { return this.getAttribute("class") || ""; } set className(v) { this.setAttribute("class", v); }
  get href() { return this.getAttribute("href") || ""; } set href(v) { this.setAttribute("href", v); }
  get content() { return this.getAttribute("content") || ""; }
  get lang() { return this.getAttribute("lang") || ""; }
  set tabIndex(v) { this.setAttribute("tabindex", v); } get tabIndex() { return Number(this.getAttribute("tabindex") ?? -1); }
  get hidden() { return this.hasAttribute("hidden"); } set hidden(v) { this.bayrak("hidden", v); }
  get open() { return this.hasAttribute("open"); } set open(v) { this.bayrak("open", v); }
  get disabled() { return this.hasAttribute("disabled"); } set disabled(v) { this.bayrak("disabled", v); }
  get value() { return this._deger; } set value(v) { this._deger = String(v); }
  get classList() {
    const e = this, liste = () => e.className.split(/\s+/).filter(Boolean);
    return { contains: (c) => liste().includes(c), add: (...c) => { e.className = [...new Set([...liste(), ...c])].join(" "); },
      remove: (...c) => { e.className = liste().filter((x) => !c.includes(x)).join(" "); },
      toggle(c, z) { const var_ = liste().includes(c), ol = z === undefined ? !var_ : !!z; if (ol) this.add(c); else this.remove(c); return ol; } };
  }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get rows() { return this.children.filter((n) => n.localName === "tr"); }
  get cells() { return this.children.filter((n) => n.localName === "td" || n.localName === "th"); }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
  set textContent(v) { this.childNodes.forEach((n) => { n.parentNode = null; }); this.childNodes = []; if (v !== "" && v != null) this.appendChild(new Metin(this.ownerDocument, String(v))); }
  appendChild(n) {
    if (n.nodeType === 11) { [...n.childNodes].forEach((c) => this.appendChild(c)); return n; }
    if (n.parentNode) n.parentNode.childNodes = n.parentNode.childNodes.filter((x) => x !== n);
    n.parentNode = this; this.childNodes.push(n); return n;
  }
  get alt() { const o = []; const gez = (e) => e.children.forEach((c) => { o.push(c); gez(c); }); gez(this); return o; }
  querySelectorAll(s) { return this.alt.filter((e) => eslesir(e, s)); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  matches(s) { return eslesir(this, s); }
  closest(s) { for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (eslesir(e, s)) return e; return null; }
  addEventListener(t, f, o) { (this.dinle[t] = this.dinle[t] || []).push({ f, once: !!(o && o.once) }); }
  dispatchEvent(ev) {
    ev.target = ev.target || this;
    for (let e = this; e && e.nodeType === 1; e = e.parentNode) {
      const l = e.dinle[ev.type] || []; e.dinle[ev.type] = l.filter((x) => !x.once); l.forEach((x) => x.f.call(e, ev));
    }
    return !ev.defaultPrevented;
  }
  click() { return this.dispatchEvent(olay("click")); }
  focus() { const d = this.ownerDocument, eski = d.activeElement; if (eski && eski !== this) eski.dispatchEvent(olay("blur")); d.activeElement = this; }
  select() {}
  scrollIntoView() {}
  getClientRects() { return [{}]; }
}
const olay = (type) => ({ type, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });
function belge(html, lang) {
  const doc = { activeElement: null };
  doc.createElement = (t) => new Oge(doc, t);
  doc.createElementNS = (_, t) => new Oge(doc, t);
  doc.createTextNode = (t) => new Metin(doc, t);
  doc.createDocumentFragment = () => new Parca(doc);
  const kok = new Oge(doc, "html"); kok.setAttribute("lang", lang); doc.documentElement = kok;
  const bas = kok.appendChild(new Oge(doc, "head")), govde = kok.appendChild(new Oge(doc, "body"));
  const api = bas.appendChild(new Oge(doc, "meta")); api.setAttribute("name", "api-base"); api.setAttribute("content", "https://api.socialmediacorner.co");
  const body = html.slice(html.indexOf(">", html.indexOf("<body")) + 1, html.indexOf("</body>"));
  let ust = govde;
  for (const m of body.matchAll(/<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^\s=>\/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
    if (m[1]) { assert.equal(ust.localName, m[1].toLowerCase(), "kapanış etiketi"); ust = ust.parentNode; }
    else if (m[2]) {
      const e = ust.appendChild(new Oge(doc, m[2]));
      for (const a of (m[3] || "").matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], cozVarlik(a[2] ?? ""));
      if (!m[4] && !BOS_ETIKET.has(e.localName)) ust = e;
    } else if (m[5] && m[5].trim()) ust.appendChild(new Metin(doc, cozVarlik(m[5])));
  }
  assert.equal(ust, govde, "etiketler dengeli");
  doc.querySelector = (s) => kok.querySelector(s);
  doc.querySelectorAll = (s) => kok.querySelectorAll(s);
  doc.getElementById = (id) => kok.querySelector("#" + id);
  doc.activeElement = govde;
  return doc;
}
const TOK = "a".repeat(43);
function depo() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
/* sayfayı kur, adresi yazıp gönder, sahte /gen/seo yanıtını bekle */
async function calistir(sayfa, dil, yanit, { dar = false } = {}) {
  const doc = belge(oku(sayfa), dil), istekler = [];
  const ls = depo(); ls.setItem("smc-oturum", TOK);
  const ctx = {
    document: doc, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, URLSearchParams, AbortController, Promise, JSON,
    performance: { now: () => 0 }, requestAnimationFrame: (f) => setTimeout(() => f(0), 0), navigator: {},
    location: { search: "", pathname: "/" + sayfa, assign() {} }, sessionStorage: depo(), localStorage: ls,
    matchMedia: (q) => ({ matches: /reduce/.test(q) || (/max-width:\s*768px/.test(q) && dar) }),
    fetch: (url, o) => { istekler.push([url, JSON.parse(o.body)]); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(structuredClone(yanit)) }); },
  };
  ctx.window = ctx;
  vm.runInNewContext(SJ, ctx, { filename: "seo-analiz.js" });
  const $ = (s) => doc.querySelector(s);
  $("#sa-url").value = "ornek.com/blog/icerik-takvimi";
  $("#sa-form").dispatchEvent(olay("submit"));
  for (let i = 0; i < 10 && $("#sa-sonuc").hidden; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal($("#sa-sonuc").hidden, false, sayfa + ": sonuç görünür");
  return { doc, $, istekler };
}

/* ---------- fikstür: kural maddeleri sunucunun kendi ruleIssues çıktısı ---------- */
const SAYFA_BILGI = (o = {}) => ({ title: "İçerik takvimi nasıl hazırlanır? | Örnek", meta: "KOBİ’ler için adım adım içerik takvimi.", h1s: ["İçerik takvimi rehberi"], words: 640,
  canonical: false, og_title: true, ld_json: false, viewport: true, ...o });
const PUAN = { keyword: { term: "içerik takvimi", count: 3, density: 0.42 } };
const MODEL = { tr: "Görsellerin alt metni eksik; her görsele kısa bir açıklama ekle.", en: "Images are missing alt text; add a short description to each image." };
function fikstur(dil, p = SAYFA_BILGI(), { gen = {}, tablo = true } = {}) {
  return { ok: true, charged: true, url: "https://ornek.com/blog/icerik-takvimi", analyzed_at: "2026-12-27T11:20:00.000Z",
    seo_score: { total: 62, level: "Geliştirilmeli", color: "amber", breakdown: { title_quality: 16, meta_desc_quality: 8, h1_quality: 20, content_depth: 10, keyword_density: 6, bonus_points: 2 }, keyword: PUAN.keyword },
    page_info: { title: p.title, meta_description: p.meta, h1: p.h1s[0] || "", h2s: ["Neden takvim?"], word_count: p.words },
    keywords: { primary: ["içerik takvimi & plan"], secondary: ["sosyal medya planı"], long_tail: ["kobi için içerik takvimi"],
      table: tablo ? [{ keyword: "içerik takvimi", volume: "1.000–10.000", competition: "high", intent: "informational" }] : [] },
    issues: [...ruleIssues(p, PUAN, dil), MODEL[dil]],
    generated_content: { seo_title: "İçerik Takvimi Nasıl Hazırlanır? 7 Adım", meta_description: "KOBİ’ler için içerik takvimi hazırlama rehberi: hedef, sıklık, araçlar ve hazır şablonla 7 adımda planlı paylaşım.",
      slug: "icerik-takvimi", content: { intro: "Giriş.", sections: [] }, internal_link_suggestions: [], ...gen } };
}
const sorunSatirlari = ($) => $("#sa-sorunlar").children.map((li) => ({ m: li.querySelector(".sa-sorun-m")?.textContent, a: li.querySelector("a.sa-sorun-git") }));

test("dtux7 HTML: rapor başlığında 'Blog yazısına dönüştür' (data-birincil), 'Yeni analiz' yok, alttaki düğme ikincil (TR + EN)", () => {
  for (const [p, dil] of SAYFA) {
    const h = oku(p), blog = dil === "en" ? "/en/blog" : "/blog", ad = dil === "en" ? "Turn into a blog post" : "Blog yazısına dönüştür";
    const ust = h.match(/<div class="st-sonuc-ust sa-rapor-ust">[\s\S]*?<\/a><\/div>/);
    assert.ok(ust, p + ": rapor başlığı");
    assert.match(ust[0], new RegExp(`<a class="btn btn-ana btn-kucuk sa-blog-ust" id="sa-blog-ust" href="${blog}" data-birincil><svg class="ikon"[^>]*>[\\s\\S]*?</svg><span>${ad}</span></a>`), p);
    assert.doesNotMatch(h, /id="sa-yeni"|>Yeni analiz<|>New analysis</, p + ": Yeni analiz kalktı");
    assert.match(h, new RegExp(`<a class="btn btn-cizgi" id="sa-blog" href="${blog}">`), p + ": alttaki ikincil");
    assert.equal((h.match(/btn-ana/g) || []).length, 1, p + ": tek btn-ana");
    assert.doesNotMatch(h, /\sstyle=|\son[a-z]+=/i, p);
  }
  assert.doesNotMatch(SJ, /#sa-yeni/, "SJ Yeni analiz dinleyicisi kalktı");
});

test("dtux7 HTML: puan dökümü açılır (details, özet içinde h3), tablo kendi tam satır kartında odaklanabilir bölge (TR + EN)", () => {
  for (const [p, dil] of SAYFA) {
    const h = oku(p), dokum = dil === "en" ? "Score breakdown" : "Puan dökümü", tablo = dil === "en" ? "Keyword estimates" : "Anahtar kelime tahminleri";
    assert.ok(h.includes(`<details class="sa-puan-sag sa-dokum" id="sa-dokum" open>\n            <summary class="sa-dokum-ac"><h3 id="sa-dokum-b">${dokum}</h3></summary>\n            <ul class="sa-cubuklar" id="sa-cubuklar"></ul>\n          </details>`), p + ": döküm");
    const kw = h.match(/<section class="st-yuzey sa-kutu sa-kw-k"[\s\S]*?<\/section>/)[0];
    assert.doesNotMatch(kw, /<table|sa-tablo-k|class="ipucu"/, p + ": çip kartında tablo yok");
    const kart = h.match(/<section class="st-yuzey sa-kutu sa-tablo-kart" id="sa-tablo-kart" hidden>[\s\S]*?<\/section>/);
    assert.ok(kart, p + ": tablo kartı");
    assert.ok(kart[0].includes(`<h3 id="sa-tablo-b">${tablo}</h3>`), p + ": kart başlığı var olan başlık dizesi");
    assert.ok(kart[0].includes('<div class="sa-tablo-k" id="sa-tablo-k" role="region" aria-labelledby="sa-tablo-b" tabindex="0">'), p + ": kaydırma kabı");
    assert.match(kart[0], /<p class="ipucu">(Hacim ve rekabet|Volume and competition)/, p + ": tahmin notu tabloyla");
    /* inceleme: ad tek bölgede (kaydırma kabı); dış kart adsız, tablo da aynı başlıkla adlanır (caption kalktı) */
    assert.ok(kart[0].includes('<table class="sa-tablo" aria-labelledby="sa-tablo-b">'), p + ": tablonun adı");
    assert.equal((kart[0].match(/role="region"/g) || []).length, 1, p + ": tek bölge");
    /* sıra: puan → sorunlar | çipler → tablo → sayfada bulunanlar → öneri */
    const i = (s) => h.indexOf(s);
    assert.ok(i('class="sa-iki"') < i("sa-tablo-kart") && i("sa-tablo-kart") < i("sa-sayfa-k") && i("sa-puan-k") < i('class="sa-iki"'), p + ": sıra");
    assert.match(h, /seo-analiz\.css\?v=f18/, p); assert.match(h, /seo-analiz\.js\?v=f18/, p);
  }
});

test("dtux7 CSS: ≤768 sıkı puan kartı (halka 96, rozet yanında), tablo başlığı cümle düzeninde, iki kart aynı boy, ≤560 başlık eylemi tam genişlik", () => {
  const m768 = SC.slice(SC.indexOf("@media (max-width:768px)"), SC.indexOf("@media (max-width:560px)"));
  assert.match(m768, /\.sa-halka\{width:96px;height:96px\}/);
  assert.match(m768, /\.sa-puan-sol\{grid-template-columns:auto minmax\(0,1fr\);justify-items:start;align-items:center/);
  assert.match(SC, /\.sa-tablo thead th\{[^}]*text-transform:none/);
  assert.doesNotMatch(SC, /\.sa-tablo thead th\{[^}]*uppercase/);
  assert.match(SC, /\.sa-iki\{[^}]*align-items:stretch\}/);
  assert.match(SC, /\.st-icerik \.sa-tablo-kart/);
  const m560 = SC.slice(SC.indexOf("@media (max-width:560px)"));
  assert.match(m560, /\.sa-rapor-ust>\.btn\{width:100%\}/);
  assert.match(m560, /\.sa-sorun-git\{grid-column:2/);
  /* nötr bağlantı (§1.9): amber yok */
  assert.doesNotMatch(SC.match(/\.sa-sorun-git\{[^}]*\}/)[0], /accent/);
});

test("dtux7 davranış (TR, 390): döküm kapalı; meta kural maddesinde 'Önerilen metin' → alan odakta; model maddesi bağlantısız; köprü konu + anahtar", async () => {
  const { $, doc, istekler } = await calistir("seo-analizi.html", "tr", fikstur("tr"), { dar: true });
  assert.equal(istekler.length, 1);
  assert.equal($("#sa-dokum").open, false, "≤768 döküm kapalı");
  const s = sorunSatirlari($);
  assert.equal(s[0].m, "Meta açıklama 39 karakter; 70–160 karakter arası önerilir.");
  assert.ok(s[0].a, "meta maddesinde bağlantı");
  assert.equal(s[0].a.getAttribute("href"), "#sa-alan-meta");
  assert.equal(s[0].a.textContent, "Önerilen metin");
  assert.equal(s[0].a.getAttribute("aria-label"), "Önerilen metin: Meta açıklama");
  for (const x of s.slice(1)) assert.equal(x.a, null, "eşleşmeyen madde: " + x.m);
  assert.ok(s.some((x) => x.m === MODEL.tr), "model maddesi listede");
  const alan = $("#sa-alan-meta");
  assert.equal(alan.getAttribute("role"), "group"); assert.equal(alan.getAttribute("tabindex"), "-1");
  assert.equal(doc.getElementById(alan.getAttribute("aria-labelledby")).textContent, "Meta açıklama");
  const acik = doc.getElementById(alan.getAttribute("aria-describedby"));
  assert.ok(acik && acik.className === "sa-alan-deger" && acik.textContent.length > 0, "grup önerilen metinle açıklanır");
  assert.equal(s[0].a.click(), false, "varsayılan gezinme engellendi");
  assert.equal(doc.activeElement, alan, "odak önerilen alanda");
  assert.ok(alan.hasAttribute("data-git"), "fareyle gelince de odak halkası");
  $("#sa-alan-baslik").focus();
  assert.equal(alan.hasAttribute("data-git"), false, "alandan çıkınca halka kalkar");
  const hr = "/blog?konu=" + encodeURIComponent("İçerik Takvimi Nasıl Hazırlanır? 7 Adım") + "&anahtar=" + encodeURIComponent("içerik takvimi & plan");
  assert.equal($("#sa-blog-ust").getAttribute("href"), hr);
  assert.equal($("#sa-blog").getAttribute("href"), hr);
  assert.equal($("#sa-tablo-kart").hidden, false, "tablo kartı görünür");
  assert.equal($("#sa-kw-tablo").rows.length, 1);
});

test("dtux7 davranış (EN, geniş): döküm açık; başlık + meta kural maddeleri ayrı alanlara bağlanır; tablo yoksa kart gizli", async () => {
  const p = SAYFA_BILGI({ title: "x".repeat(72), meta: "" });
  const { $, doc } = await calistir("en/seo-analysis.html", "en", fikstur("en", p, { tablo: false }));
  assert.equal($("#sa-dokum").open, true, "geniş ekranda döküm açık");
  const s = sorunSatirlari($).filter((x) => x.a);
  assert.deepEqual(s.map((x) => [x.m, x.a.getAttribute("href"), x.a.textContent, x.a.getAttribute("aria-label")]), [
    ["The title is 72 characters; aim for 30–60.", "#sa-alan-baslik", "Suggested text", "Suggested text: SEO title"],
    ["The page has no meta description.", "#sa-alan-meta", "Suggested text", "Suggested text: Meta description"]]);
  s[0].a.click(); assert.equal(doc.activeElement.id, "sa-alan-baslik");
  assert.equal($("#sa-tablo-kart").hidden, true, "tablo satırı yoksa kart gizli");
  assert.match($("#sa-blog-ust").getAttribute("href"), /^\/en\/blog\?konu=.+&anahtar=/);
});

test("dtux7 eşleme yalnız kural maddeleri: seo.js ruleIssues'ın başlık/meta metinleri eşlenir, öteki kurallar ve model metni eşlenmez; öneri boşsa bağlantı yok", async () => {
  for (const dil of ["tr", "en"]) {
    const sayfa = dil === "en" ? "en/seo-analysis.html" : "seo-analizi.html";
    /* başlık yok + meta uzun + 2 H1 + kısa içerik + eksik etiket + yoğunluk: tüm kural dalları */
    const p = SAYFA_BILGI({ title: "", meta: "m".repeat(170), h1s: ["a", "b"] });
    const { $ } = await calistir(sayfa, dil, fikstur(dil, p));
    const s = sorunSatirlari($), bagli = s.filter((x) => x.a).map((x) => x.a.getAttribute("href"));
    assert.deepEqual(bagli, ["#sa-alan-baslik", "#sa-alan-meta"], dil);
    assert.equal(s.length, ruleIssues(p, PUAN, dil).length + 1, dil + ": tüm maddeler listede");
    /* model aynı konuda serbest metin yazsa da eşlenmez */
    const serbest = { ...fikstur(dil), issues: [dil === "en" ? "Your title could be more specific." : "Başlık daha açıklayıcı olabilir."] };
    const r2 = await calistir(sayfa, dil, serbest);
    assert.equal(sorunSatirlari(r2.$)[0].a, null, dil + ": model metni eşlenmez");
    /* öneride meta açıklama boşsa meta maddesine bağlantı verilmez */
    const r3 = await calistir(sayfa, dil, fikstur(dil, SAYFA_BILGI(), { gen: { meta_description: "" } }));
    assert.equal(sorunSatirlari(r3.$).filter((x) => x.a).length, 0, dil + ": boş alana bağlantı yok");
  }
});
