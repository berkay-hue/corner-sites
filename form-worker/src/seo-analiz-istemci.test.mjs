// node --test src/seo-analiz-istemci.test.mjs — SEO analizi istemcisi (seo-analiz.js + seo-analizi.html / en/seo-analysis.html).
// dtux7 (Ç4 tek yerleşim): rapor başlığında "Blog yazısına dönüştür" (Yeni analiz yok, alttaki ikincil), sıkı puan kartı (≤768 halka
// 96 px, döküm kapalı), sorun → önerilen metin bağlantısı (yalnız kural maddeleri, başlık ve meta), anahtar kelime tablosu tam satır
// kart + odaklanabilir bölge + cümle düzeninde başlık, Blog köprüsünde konu + anahtar. Davranış: gerçek HTML küçük sahte DOM'a
// ayrıştırılır, seo-analiz.js vm'de çalışır, /gen/seo sahte fetch ile yanıtlanır (ağ yok). Kural maddeleri seo.js ruleIssues'tan gelir.
// dtux8: teknik etiketler (page_info.tech), içerik derinliği kademesi, ana kelime kaynağı, ince HTML uyarısı (warn), yönlendirme notu,
// analiz zamanı, Markdown kaynak satırı ve sekmede (sessionStorage) kalıcılık: aynı depolarla yeniden kurmak = sayfa yenileme.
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
/* sayfayı kur (seo-analiz.js çalışır). dtux8: aynı ss/ls ile yeniden kurmak = sayfa yenileme; search = ?url= */
function kur(sayfa, dil, yanit, { dar = false, ss = depo(), ls = null, search = "", tok = TOK, fetchFn = null } = {}) {
  const doc = belge(oku(sayfa), dil), istekler = [], pano = [];
  if (!ls) { ls = depo(); ls.setItem("smc-oturum", tok); }
  const ctx = {
    document: doc, console, setTimeout, clearTimeout, setInterval, clearInterval, URL, URLSearchParams, AbortController, Promise, JSON,
    performance: { now: () => 0 }, requestAnimationFrame: (f) => setTimeout(() => f(0), 0),
    navigator: { clipboard: { writeText: (t) => { pano.push(t); return Promise.resolve(); } } },
    location: { search, pathname: "/" + sayfa, assign() {} }, sessionStorage: ss, localStorage: ls,
    matchMedia: (q) => ({ matches: /reduce/.test(q) || (/max-width:\s*768px/.test(q) && dar) }),
    fetch: (url, o) => { istekler.push([url, JSON.parse(o.body)]); if (fetchFn) return fetchFn(url, o); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(structuredClone(yanit)) }); },
  };
  ctx.window = ctx;
  vm.runInNewContext(SJ, ctx, { filename: "seo-analiz.js" });
  const $ = (s) => doc.querySelector(s);
  return { doc, $, istekler, ss, ls, pano };
}
/* sayfayı kur, adresi yazıp gönder, sahte /gen/seo yanıtını bekle */
async function calistir(sayfa, dil, yanit, o = {}) {
  const k = kur(sayfa, dil, yanit, o), { $ } = k;
  $("#sa-url").value = o.girdi || "ornek.com/blog/icerik-takvimi";
  $("#sa-form").dispatchEvent(olay("submit"));
  for (let i = 0; i < 10 && $("#sa-sonuc").hidden; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal($("#sa-sonuc").hidden, false, sayfa + ": sonuç görünür");
  return k;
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
    assert.match(h, /seo-analiz\.css\?v=f21/, p); assert.match(h, /seo-analiz\.js\?v=f24/, p);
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

/* ---------- dtux8: rapor doğruluğu ve kalıcılığı ---------- */
const alt = ($, ad) => $("#sa-cubuklar").children.find((li) => li.querySelector(".sa-cubuk-ad").textContent === ad)?.querySelector(".sa-cubuk-alt").textContent;
const SAYFA_TR = ["seo-analizi.html", "tr"], SAYFA_EN = ["en/seo-analysis.html", "en"];
/* fikstürün page_info'suna dtux5 alanları (tech) ve öteki yanıt alanları */
const yanitla = (dil, { tech, words, ...ek } = {}) => { const r = fikstur(dil); if (tech !== undefined) r.page_info.tech = tech; if (words !== undefined) r.page_info.word_count = words; return { ...r, ...ek }; };
const TUM = { canonical: true, og_title: true, ld_json: true, viewport: true };

test("dtux8 teknik etiketler (OZ-12, VE-11): tech varsa eksikler adıyla ya da 'Dördü de var'; tech yoksa (eski yanıt) 'Kontrol edilenler' (TR + EN)", async () => {
  const B = { tr: "Teknik etiketler", en: "Technical tags" };
  const bek = {
    tr: ["Eksik: canonical, JSON-LD", "Eksik: og:title", "Dördü de var: canonical, og:title, JSON-LD, viewport", "Kontrol edilenler: canonical, og:title, JSON-LD, viewport"],
    en: ["Missing: canonical, JSON-LD", "Missing: og:title", "All four present: canonical, og:title, JSON-LD, viewport", "Checked: canonical, og:title, JSON-LD, viewport"] };
  for (const [sayfa, dil] of [SAYFA_TR, SAYFA_EN]) {
    const durumlar = [{ ...TUM, canonical: false, ld_json: false }, { ...TUM, og_title: false }, TUM, undefined];
    for (let i = 0; i < durumlar.length; i++) {
      const { $ } = await calistir(sayfa, dil, yanitla(dil, { tech: durumlar[i] }));
      assert.equal(alt($, B[dil]), bek[dil][i], dil + " " + i);
    }
  }
});

test("dtux8 içerik derinliği (VE-10): alt yazı sunucunun kademesini söyler (1.500+ tam puan), binlik ayraçlı; kelime satırı aynı biçim", async () => {
  const durumlar = [[1120, "1.120 kelime · tam puan için 1.500+", "1,120 words · 1,500+ for full score", "1.120", "1,120"],
    [640, "640 kelime · tam puan için 1.500+", "640 words · 1,500+ for full score", "640", "640"],
    [1500, "1.500 kelime · tam puan", "1,500 words · full score", "1.500", "1,500"],
    [0, "0 kelime · tam puan için 1.500+", "0 words · 1,500+ for full score", "0", "0"]];
  for (const [w, tr, en, ktr, ken] of durumlar) {
    for (const [[sayfa, dil], b, k] of [[SAYFA_TR, tr, ktr], [SAYFA_EN, en, ken]]) {
      const { $ } = await calistir(sayfa, dil, yanitla(dil, { words: w }));
      assert.equal(alt($, dil === "en" ? "Content depth" : "İçerik derinliği"), b, dil + " " + w);
      const dt = $("#sa-sayfa").children.find((x) => /^(Kelime sayısı|Word count)$/.test(x.textContent));
      assert.equal(dt.parentNode.children[dt.parentNode.children.indexOf(dt) + 1].textContent, k, dil + " kelime satırı " + w);
    }
  }
  /* eşik sunucuyla aynı: seo.js scoreSeo 1500'de tam puan */
  assert.match(readFileSync(new URL("./seo.js", import.meta.url), "utf8"), /const content_depth = w >= 1500 \? 20 :/);
});

test("dtux8 ana kelime kaynağı (VE-12): yoğunluk alt yazısı kelimenin yapay zekâ seçimi olduğunu söyler; kelime yoksa eski metin", async () => {
  const tr = await calistir(...SAYFA_TR, yanitla("tr"));
  assert.equal(alt(tr.$, "Anahtar kelime yoğunluğu"), "Yapay zekânın seçtiği ana kelime: “içerik takvimi” · %0,42 · hedef %0,5–2,5");
  const en = await calistir(...SAYFA_EN, yanitla("en"));
  assert.equal(alt(en.$, "Keyword density"), "Main keyword picked by the AI: “içerik takvimi” · 0.42% · target 0.5–2.5%");
  const r = yanitla("tr"); r.seo_score = { ...r.seo_score, keyword: null };
  assert.equal(alt((await calistir(...SAYFA_TR, r)).$, "Anahtar kelime yoğunluğu"), "Ana anahtar kelime yok");
});

test("dtux8 ince HTML (VE-13): HTML'de puanın üstünde kit uyarısı (ck-uyari--uyari, role=status, gizli); kısa sayfa ve tarayıcıda yüklenen metin birlikte anılır (TR + EN)", () => {
  for (const [p, dil] of SAYFA) {
    const h = oku(p), b = dil === "en" ? "We found very little text on this page" : "Sayfada çok az metin bulduk";
    const m = h.match(/<div class="ck-uyari ck-uyari--uyari sa-ince" id="sa-ince" role="status" hidden><svg class="ck-ikon"[^>]*>[\s\S]*?<\/svg><div class="ck-uyari__govde"><p class="ck-uyari__baslik" id="sa-ince-b">([^<]+)<\/p><p class="ck-uyari__metin">([^<]+)<\/p><\/div><\/div>/);
    assert.ok(m, p + ": uyarı yapısı");
    assert.equal(m[1], b, p);
    assert.match(m[2], dil === "en" ? /very short.*load later in the browser/ : /çok kısa.*tarayıcıda sonradan yükleniyor/, p + ": iki durum birlikte");
    const i = (s) => h.indexOf(s);
    assert.ok(i('class="st-sonuc-ust sa-rapor-ust"') < i('id="sa-ince"') && i('id="sa-ince"') < i("sa-puan-k"), p + ": rapor başlığıyla puan arasında");
    assert.equal((h.match(/btn-ana/g) || []).length, 1, p + ": tek btn-ana");
  }
});

test("dtux8 ince HTML davranış: warn=thin_html → uyarı görünür ve bitiş duyurusuna eklenir; uyarısız yanıtta gizli", async () => {
  for (const [sayfa, dil] of [SAYFA_TR, SAYFA_EN]) {
    const a = await calistir(sayfa, dil, yanitla(dil, { warn: "thin_html", words: 12 }));
    assert.equal(a.$("#sa-ince").hidden, false, dil + ": uyarı görünür");
    await new Promise((r) => setTimeout(r, 40));
    assert.ok(a.$("#sa-canli").textContent.endsWith(" " + a.$("#sa-ince-b").textContent + "."), dil + ": duyuru: " + a.$("#sa-canli").textContent);
    const b = await calistir(sayfa, dil, yanitla(dil));
    assert.equal(b.$("#sa-ince").hidden, true, dil + ": uyarısız gizli");
  }
});

test("dtux8 yönlendirme notu (VE-16): girilen ile analiz edilen adres farklıysa not; sondaki /, http→https, #parça ve alan adı sonundaki nokta fark sayılmaz", async () => {
  const durum = [["ornek.com/blog", "https://www.ornek.com/blog/yeni", true], ["http://ornek.com/blog/", "https://ornek.com/blog", false],
    ["ornek.com/blog/icerik-takvimi", "https://ornek.com/blog/icerik-takvimi", false], ["https://ornek.com/a", "https://ornek.com/b", true],
    /* sunucu #parçayı ve sondaki noktayı atar (seo.js normUrl): yönlendirme değil */
    ["ornek.com/blog/icerik-takvimi#araclar", "https://ornek.com/blog/icerik-takvimi", false], ["ornek.com./blog", "https://ornek.com/blog", false],
    ["HTTPS://Ornek.com/blog?x=1#y", "https://ornek.com/blog?x=1", false], ["ornek.com/blog?x=1", "https://ornek.com/blog?x=2", true]];
  for (const [[sayfa, dil], on] of [[SAYFA_TR, "Yönlendirildi:"], [SAYFA_EN, "Redirected:"]]) {
    for (const [g, u, var_] of durum) {
      const { $ } = await calistir(sayfa, dil, yanitla(dil, { url: u }), { girdi: g });
      assert.equal($("#sa-yonlendi").hidden, !var_, dil + " " + g + " → " + u);
      if (var_) {
        assert.equal($("#sa-yonlendi").textContent, on + " " + new URL(/^https?:/.test(g) ? g : "https://" + g).href + " → " + u);
        assert.ok($("#sa-yonlendi").parentNode.classList.contains("sa-rapor-bas"), "adres satırının altında");
      }
    }
  }
  assert.match(SC, /\.sa-adres,\.sa-yonlendi\{font:var\(--t-12\);color:var\(--ink3\);overflow-wrap:anywhere\}/, "sönük not, uzun adres sarar");
});

test("dtux8 analiz zamanı (OZ-13): adres satırında <time datetime>; bugünse 'bugün SS:DD', değilse '27 Ara 14:20' (yerel saat)", async () => {
  const iso = "2026-12-27T11:20:00.000Z";
  for (const [sayfa, dil] of [SAYFA_TR, SAYFA_EN]) {
    const { $ } = await calistir(sayfa, dil, yanitla(dil, { analyzed_at: iso }));
    const t = $("#sa-adres time");
    assert.equal(t.getAttribute("datetime"), iso);
    const dl = dil === "en" ? "en-GB" : "tr-TR", ssb = new Intl.DateTimeFormat(dl, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
    /* tarih ve saat ayrı biçimlenir, boşlukla birleşir: EN de virgülsüz ("27 Dec 14:20"), TR ile aynı düzen */
    const bek = new Intl.DateTimeFormat(dl, { day: "numeric", month: "short" }).format(new Date(iso)) + " " + ssb;
    assert.doesNotMatch(bek, /,/, dil + ": virgül yok");
    const bugun = new Date().toDateString() === new Date(iso).toDateString();
    if (!bugun) assert.equal(t.textContent, bek, dil);
    assert.ok($("#sa-adres").textContent.endsWith(" · " + t.textContent), dil + ": adres · zaman");
    /* ayraç zamanla aynı kırılmaz sarmalayıcıda: dar ekranda "·" satır sonunda tek kalmaz */
    assert.equal(t.parentNode.className, "sa-zaman"); assert.equal(t.parentNode.textContent, "· " + t.textContent);
    const simdi = new Date().toISOString(), b = await calistir(sayfa, dil, yanitla(dil, { analyzed_at: simdi }));
    const ss = new Intl.DateTimeFormat(dil === "en" ? "en-GB" : "tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date(simdi));
    assert.equal(b.$("#sa-adres time").textContent, (dil === "en" ? "today " : "bugün ") + ss, dil + ": bugün");
    const c = await calistir(sayfa, dil, yanitla(dil, { analyzed_at: "bozuk" }));
    assert.equal(c.$("#sa-adres time"), null, dil + ": geçersiz zamanda time yok");
  }
});

test("dtux8 Tümünü kopyala: Markdown sonunda 'Kaynak: <url> · <tarih>' satırı (yıl dahil)", async () => {
  const iso = "2026-12-27T11:20:00.000Z";
  for (const [sayfa, dil] of [SAYFA_TR, SAYFA_EN]) {
    const { $, pano } = await calistir(sayfa, dil, yanitla(dil, { analyzed_at: iso }));
    $("#sa-kopya-hepsi").click(); await new Promise((r) => setTimeout(r, 0));
    assert.equal(pano.length, 1);
    const dl = dil === "en" ? "en-GB" : "tr-TR";
    const z = new Intl.DateTimeFormat(dl, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)) + " " + new Intl.DateTimeFormat(dl, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
    assert.ok(pano[0].startsWith("# İçerik Takvimi"), dil);
    assert.ok(pano[0].endsWith("\n\n" + (dil === "en" ? "Source: " : "Kaynak: ") + "https://ornek.com/blog/icerik-takvimi · " + z + "\n"), dil + ": " + JSON.stringify(pano[0].slice(-80)));
  }
});

test("dtux8 kalıcılık: son rapor yalnız bu sekmede (sessionStorage); yenilemede istek atmadan geri gelir, odak/duyuru yok; hak alanı saklanmaz", async () => {
  for (const [sayfa, dil] of [SAYFA_TR, SAYFA_EN]) {
    const r = yanitla(dil, { tech: TUM, words: 1120, warn: "thin_html", url: "https://www.ornek.com/blog/yeni" });
    const a = await calistir(sayfa, dil, r, { girdi: "ornek.com/blog" });
    const kayit = JSON.parse(a.ss.getItem("studyo-son-seo-rapor"));
    assert.equal(kayit.v, 1); assert.equal(kayit.l, dil); assert.equal(kayit.g, "https://ornek.com/blog");
    assert.deepEqual(Object.keys(kayit.r).sort(), ["analyzed_at", "generated_content", "issues", "keywords", "page_info", "seo_score", "url", "warn"]);
    assert.equal(JSON.stringify(kayit).includes(TOK), false, "belirteç saklanmaz");
    assert.equal(a.ls.getItem("studyo-son-seo-rapor"), null, "localStorage'a yazılmaz");
    /* yenileme: aynı sekme depoları, form boş */
    const b = kur(sayfa, dil, null, { ss: a.ss, ls: a.ls });
    assert.equal(b.istekler.length, 0, "istek 0");
    assert.equal(b.$("#sa-sonuc").hidden, false, "rapor geri geldi");
    assert.equal(b.$("#sa-url").value, "https://ornek.com/blog", "girilen adres girdide");
    assert.equal(b.$("#sa-yonlendi").hidden, false, "yönlendirme notu da geri gelir");
    assert.equal(b.$("#sa-ince").hidden, false, "ince uyarısı da geri gelir");
    assert.equal(alt(b.$, dil === "en" ? "Technical tags" : "Teknik etiketler"), dil === "en" ? "All four present: canonical, og:title, JSON-LD, viewport" : "Dördü de var: canonical, og:title, JSON-LD, viewport");
    assert.ok(b.$("#sa-adres time"), "zaman da geri gelir");
    await new Promise((x) => setTimeout(x, 40));
    assert.equal(b.$("#sa-canli").textContent, "", "yenilemede duyuru yok");
    assert.equal(b.doc.activeElement.localName, "body", "yenilemede odak taşınmaz");
    b.$("#sa-kopya-hepsi").click(); await new Promise((x) => setTimeout(x, 0));
    assert.match(b.pano[0], /(Kaynak|Source): https:\/\/www\.ornek\.com\/blog\/yeni · /, "kopya geri gelen raporla çalışır");
  }
});

test("dtux8 kalıcılık: yeni analiz başlayınca kayıt silinir; başka oturum, başka dil ya da başka ?url= adresinde eski rapor açılmaz", async () => {
  const [sayfa, dil] = SAYFA_TR;
  const a = await calistir(sayfa, dil, yanitla(dil));
  assert.ok(a.ss.getItem("studyo-son-seo-rapor"));
  /* yeni analiz: istek yolda iken kayıt çoktan silinmiş olmalı; hata gelirse de geri yazılmaz */
  let bitir; const b = kur(sayfa, dil, null, { ss: a.ss, ls: a.ls, fetchFn: () => new Promise((r) => { bitir = r; }) });
  assert.equal(b.$("#sa-sonuc").hidden, false);
  b.$("#sa-url").value = "ornek.com/baska"; b.$("#sa-form").dispatchEvent(olay("submit"));
  assert.equal(b.ss.getItem("studyo-son-seo-rapor"), null, "yeni analiz başlayınca silindi");
  bitir({ ok: false, status: 422, json: () => Promise.resolve({ ok: false, error: "fetch_failed", reason: "http_404" }) });
  for (let i = 0; i < 10 && b.$("#sa-hata").hidden; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(b.$("#sa-hata").hidden, false); assert.equal(b.ss.getItem("studyo-son-seo-rapor"), null, "hata kaydı yazılmaz");
  const c = kur(sayfa, dil, null, { ss: b.ss, ls: b.ls });
  assert.equal(c.$("#sa-sonuc").hidden, true, "silinen rapor yenilemede gelmez");
  /* başka hesap (başka belirteç): açılmaz ve kayıt silinir */
  const d = await calistir(sayfa, dil, yanitla(dil));
  const e = kur(sayfa, dil, null, { ss: d.ss, tok: "b".repeat(43) });
  assert.equal(e.$("#sa-sonuc").hidden, true, "başka oturumda açılmaz"); assert.equal(e.ss.getItem("studyo-son-seo-rapor"), null, "başka oturumda silinir");
  /* oturum yoksa açılmaz */
  const f = await calistir(sayfa, dil, yanitla(dil)), bos = depo();
  assert.equal(kur(sayfa, dil, null, { ss: f.ss, ls: bos }).$("#sa-sonuc").hidden, true, "oturumsuz açılmaz");
  /* TR kaydı EN sayfada açılmaz (kayıt kalır) */
  const g = await calistir(sayfa, dil, yanitla(dil));
  assert.equal(kur(...SAYFA_EN, null, { ss: g.ss, ls: g.ls }).$("#sa-sonuc").hidden, true, "başka dilde açılmaz");
  assert.ok(g.ss.getItem("studyo-son-seo-rapor"), "dil farkında kayıt kalır");
  /* ?url= başka adresi istiyorsa eski rapor yerine o adres girdide */
  const h = kur(sayfa, dil, null, { ss: g.ss, ls: g.ls, search: "?url=https%3A%2F%2Fbaska.com%2Fx" });
  assert.equal(h.$("#sa-sonuc").hidden, true); assert.equal(h.$("#sa-url").value, "https://baska.com/x");
  /* ?url= aynı adresse rapor gelir */
  const i = kur(sayfa, dil, null, { ss: g.ss, ls: g.ls, search: "?url=ornek.com%2Fblog%2Ficerik-takvimi%2F" });
  assert.equal(i.$("#sa-sonuc").hidden, false, "aynı adreste rapor gelir"); assert.equal(i.istekler.length, 0);
  /* ?url= aynı adresin #parçalı biçimiyse de rapor gelir (sunucu #parçayı atar) */
  const i2 = kur(sayfa, dil, null, { ss: g.ss, ls: g.ls, search: "?url=ornek.com%2Fblog%2Ficerik-takvimi%23x" });
  assert.equal(i2.$("#sa-sonuc").hidden, false, "#parçalı aynı adreste rapor gelir"); assert.equal(i2.istekler.length, 0);
  /* bozuk kayıt sessizce silinir */
  const j = depo(); j.setItem("studyo-son-seo-rapor", "{bozuk");
  assert.equal(kur(sayfa, dil, null, { ss: j }).$("#sa-sonuc").hidden, true);
});

test("dtux8 değişmeyenler: KVKK satırı ve hak hapı aynı; ?v f21 (TR + EN)", () => {
  for (const [p, dil] of SAYFA) {
    const h = oku(p);
    assert.ok(h.includes(dil === "en" ? '<p class="st-kvkk">The page’s public text is sent to an AI provider (USA) for the analysis; the report is not saved. <a href="/en/privacy">KVKK privacy notice</a></p>'
      : '<p class="st-kvkk">Sayfanın herkese açık metni analiz için yapay zekâ sağlayıcısına (ABD) iletilir; rapor kaydedilmez. <a href="/kvkk">KVKK Aydınlatma Metni</a></p>'), p + ": KVKK satırı bayt bayt aynı (K8)");
    assert.ok(h.includes('<div class="st-hak-k" id="hak-k"><button type="button" class="st-hak" id="hak" data-hak="?"'), p + ": hak hapı aynı (K2)");
    assert.match(h, /seo-analiz\.css\?v=f21/); assert.match(h, /seo-analiz\.js\?v=f24/);
    assert.doesNotMatch(h, /seo-analiz\.(css|js)\?v=(f1[0-9]|f20)\b/);
  }
  assert.doesNotMatch(SJ, /localStorage\.setItem/, "rapor localStorage'a yazılmaz");
});

test("dtux8 kalıcılık: rapor anahtarı çıkışta silinir (ust-hesap + smc-hesap YEREL_ON 'studyo-son-' öneki); veri indirme izin listesinde", () => {
  const K = (SJ.match(/RAPOR_K='([^']+)'/) || [])[1];
  assert.equal(K, "studyo-son-seo-rapor");
  for (const ad of ["ust-hesap.js", "smc-hesap.js"]) {
    const src = oku("assets/" + ad), m = src.match(/var YEREL_ON=(\[[^\]]*\]),YEREL_TAM=(\[[^\]]*\]);/);
    assert.ok(m, ad + ": YEREL_ON yok");
    const on = JSON.parse(m[1].replace(/'/g, '"')), tam = JSON.parse(m[2].replace(/'/g, '"'));
    assert.ok(tam.includes(K) || on.some((o) => K.startsWith(o)), ad + ": çıkışta silinir");
  }
  /* Ayarlar › verilerini indir: bu tarayıcıdaki panel kayıtları (IZINLI_ON) raporu da içerir */
  const iz = oku("assets/smc-hesap.js").match(/IZINLI_ON=(\[[^\]]*\])/);
  assert.ok(iz && JSON.parse(iz[1].replace(/'/g, '"')).some((o) => K.startsWith(o)), "veri indirmede");
});

/* ---------- ek2 (tek amber): birincil bağlantılı hata kartında ve sonuçta form düğmesi ikincil + btn-ink ----------
   panel.js smcBirincil (SIRA + aday) aynı sahte DOM'da çalışır: btn-ink'li .st-uret aday değildir, sayfanın tek data-ck-birincil'i sıradaki
   [data-birincil] olur (kartın bağlantısı / Blog yazısına dönüştür). Tekrar denenebilir hatada ve yeni analiz sürerken form düğmesi birincil. */
const PJ = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/panel.js", import.meta.url), "utf8");
const PJ_SEC = PJ.slice(PJ.indexOf("  var SIRA=['.st-uret'"), PJ.indexOf("  var plan=false;", PJ.indexOf("  var SIRA=['.st-uret'")));
const birincilBul = (doc) => { const ctx = { d: doc }; vm.runInNewContext(PJ_SEC + "\nthis.sonuc=isaretle();", ctx); return ctx.sonuc; };
test("ek2 tek amber: e-posta doğrulama ve hak/plan hatasında form düğmesi ikincil (btn-ink, panel.js aday saymaz) ve kartın bağlantısı birincil; tekrar denenebilir hatada ve yeni analizde düğme birincil; sonuçta Blog yazısına dönüştür birincil (TR + EN)", async () => {
  assert.ok(PJ_SEC.includes("var SIRA=['.st-uret','[data-birincil]',") && PJ_SEC.includes("x.classList.contains('btn-ink')&&!x.hasAttribute('data-birincil-yedek')"), "panel.js sözleşmesi aynen");
  assert.ok(SJ.includes("var ik=k==='sonuc'||(k==='hata'&&!!hata.querySelector('[data-birincil]'));btn.classList.toggle('sa-uret-ikincil',ik);btn.classList.toggle('btn-ink',ik)}"));
  for (const [sayfa, dil] of SAYFA) {
    const en = dil === "en", HESAP = en ? "/en/hesap/settings" : "/hesap/ayarlar", PLAN = en ? "/en/pricing" : "/fiyatlar";
    let bitir = null;
    const sira = [[403, { ok: false, error: "email_unverified" }], [500, { ok: false, error: "llm_fail" }], [403, { ok: false, error: "seo_limit", limit: 10 }], [403, { ok: false, error: "trial_ended" }], null];
    const k = kur(sayfa, dil, null, { fetchFn: () => { const x = sira.shift(); return x ? Promise.resolve({ ok: false, status: x[0], json: () => Promise.resolve(x[1]) }) : new Promise((r) => { bitir = r; }); } });
    const { $, doc } = k, btn = $("#sa-uret");
    const gonder = async (bekle = true) => { $("#sa-url").value = "ornek.com/blog/icerik-takvimi"; $("#sa-form").dispatchEvent(olay("submit"));
      for (let i = 0; bekle && i < 10 && $("#sa-hata").hidden; i++) await new Promise((r) => setTimeout(r, 0)); };
    const ikincil = () => btn.classList.contains("sa-uret-ikincil") && btn.classList.contains("btn-ink");
    assert.equal(ikincil(), false, dil + ": açılışta düğme birincil"); assert.equal(birincilBul(doc), btn);
    /* e-posta doğrulanmadı (403): kartın "Ayarlar sayfasına git" bağlantısı sayfanın tek birincili */
    await gonder();
    let a = $("#sa-hata-a").querySelector("a[data-birincil]");
    assert.ok(a && a.href === HESAP && a.textContent === (en ? "Go to Settings" : "Ayarlar sayfasına git"), dil + ": doğrulama bağlantısı");
    assert.equal(ikincil(), true, dil + ": doğrulama hatasında düğme ikincil");
    assert.equal(birincilBul(doc), a, dil + ": tek data-ck-birincil kartın bağlantısı");
    assert.equal(doc.querySelectorAll("[data-ck-birincil]").length, 1); assert.equal(btn.hasAttribute("data-ck-birincil"), false);
    /* tekrar denenebilir hata (llm_fail): bağlantı yok → düğme yine birincil */
    await gonder();
    assert.equal($("#sa-hata-a").querySelector("a[data-birincil]"), null);
    assert.equal(ikincil(), false, dil + ": tekrar denenebilir hatada düğme birincil"); assert.equal(birincilBul(doc), btn);
    /* hak doldu / deneme bitti (403): Planları gör birincil */
    for (const ad of ["seo_limit", "trial_ended"]) {
      await gonder();
      a = $("#sa-hata-a").querySelector("a[data-birincil]");
      assert.ok(a && a.href === PLAN, dil + " " + ad); assert.equal(ikincil(), true, dil + " " + ad); assert.equal(birincilBul(doc), a, dil + " " + ad);
    }
    /* yeni analiz başlayınca hata kalkar, düğme birincile döner (istek yolda) */
    await gonder(false);
    assert.equal($("#sa-hata").hidden, true); assert.equal($("#sa-yuk").hidden, false);
    assert.equal(ikincil(), false, dil + ": yeni analizde düğme birincil"); assert.equal(birincilBul(doc), btn, dil + ": meşgul düğme yine aday (aria-busy)");
    bitir({ ok: false, status: 500, json: () => Promise.resolve({ ok: false, error: "llm_fail" }) });
    for (let i = 0; i < 10 && $("#sa-hata").hidden; i++) await new Promise((r) => setTimeout(r, 0));
    assert.equal($("#sa-hata").hidden, false); assert.equal(ikincil(), false);
    /* sonuç: Blog yazısına dönüştür birincil, analiz düğmesi ikincil (eskiden panel.js .st-uret'i seçip sayfayı ambersiz bırakıyordu) */
    const s = await calistir(sayfa, dil, fikstur(dil));
    assert.ok(s.$("#sa-uret").classList.contains("sa-uret-ikincil") && s.$("#sa-uret").classList.contains("btn-ink"));
    assert.equal(birincilBul(s.doc), s.$("#sa-blog-ust"), dil + ": sonuçta tek birincil Blog yazısına dönüştür");
  }
  /* görünüm: ikincil kural id'li (btn-ink'in kendi dolgusunu ezer); metinler aynen */
  assert.ok(SC.includes(".st-icerik .sa-form #sa-uret.sa-uret-ikincil{background:var(--surface);border:1px solid var(--edge);color:var(--ink)}"));
  assert.ok(SJ.includes("aks.push(['a',T('Ayarlar sayfasına git','Go to Settings'),HESAP,true]);tekrar=false}"));
});
