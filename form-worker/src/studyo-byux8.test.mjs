// node --test src/studyo-byux8.test.mjs — 27.12 Blog yazısı byux8 (byux YOL §1 byux8): SEO kontrolü listesi, Diğer menüsü, görsel araç satırı. Yalnız istemci.
// a) blog.html + en/blog.html: araç çubuğunda iki görünür eylem (Markdown kopyala btn-ana, HTML kopyala btn-cizgi) + "Diğer" (kit ck-acilir,
//    data-ck-acilir-liste): .md indir, .html indir, Meta açıklamayı kopyala, ayraç, Videoya dönüştür (MP4); eski "bosluk" ve btn-hafif yok.
//    Kart adı "SEO kontrolü" (Google önizlemesi alt satırda), ölçerlerin altında #bl-kontrol (özet + liste). ?v studyo-blog.js, studyo-blog.css (4 sayfa) güncel sürümde (byux8'de f25/f35; sonraki fazlar yükseltir).
//    CSS: kurallar .bl-sayfa altında (.bo-* yok); panel masaüstünde yukarı, dar ekranda aşağı açılır; dar ekranda çubuk tek satır; görsel künyesi ve düğmeler tek satır,
//    düğmeler --kontrol (32/44), künye bağlantıları --hedef-pay ile ≥ 24.
// b) studyo-blog.js (vm + küçük sahte DOM): kontrol listesi (başlık, meta, ara başlık, kelime/hedef, alt metin yalnız görselli, doğrulanmalı); özet "N kontrolden M'i tamam"
//    (TR iyelik eki) / "M of N checks pass"; 172 kelimelik yanıtta "Kelime sayısı hedefin altında" bilgi rozeti; uzunluk bilinmezse kelime satırı yok;
//    eylemler alana / ilk işarete götürür; satırlar yerinde güncellenir. .html indir = htmlTam bayt bayt; meta kopyası = st.meta; boş metada neden + alana odak;
//    menü öğesinden sonra odak "Diğer" düğmesinde; video etiketi "Videoya dönüştür (MP4|WebM)"; görsel düğmeleri btn-cizgi btn-kucuk.
// c) inceleme düzeltmeleri: 320'de panel çubuğa bağlı (sola taşmaz); görsel yüklenemeyince liste yenilenir; boş metada çubuk notu yok (alan söyler);
//    tolerans bandı "hedefe yakın"; bilgi satırı özete katılmaz; alt metin satırında "Görsele git"; video sürerken ilerleme kutusu "Diğer"e de bağlı;
//    aside adı görünür başlıktan (çift ad yok).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const H = oku("blog.html"), HE = oku("en/blog.html");
const B = oku("assets/studyo-blog.js"), Y = oku("assets/studyo-blog-yayin.js"), SB = oku("assets/studyo-blog.css");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM (byux1/byux4 ile aynı; olay nesnesi özellikleri taşır, preventDefault işaretlenir) ---------- */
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
  replaceChild(y, e) { this.insertBefore(y, e); return this.removeChild(e); }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { ...ev, target: this, defaultPrevented: false, preventDefault() { o.defaultPrevented = true; } }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return o; }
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
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}


/* ---------- a) HTML + CSS ---------- */
const bolum = (h, bas, son) => { const i = h.indexOf(bas); assert.ok(i >= 0, bas); return h.slice(i, h.indexOf(son, i)); };
test("a1) araç çubuğu: iki görünür eylem + Diğer (ck-acilir, data-ck-acilir-liste); menüde 4 öğe + ayraç, sıra ve metinler (TR + EN); eski düğmeler yok", () => {
  for (const [h, en] of [[H, false], [HE, true]]) {
    const ar = bolum(h, '<div class="st-arac" role="group"', '<p class="not not-ok" id="kayit-not"');
    const ust = ar.replace(/<div class="ck-acilir__panel"[\s\S]*$/, "");
    assert.ok(/<button type="button" class="btn btn-ana" id="bl-kopya-md">.*?<span>(Markdown kopyala|Copy Markdown)<\/span><\/button>/.test(ust));
    assert.ok(/<button type="button" class="btn btn-cizgi" id="bl-kopya-html">.*?<span>(HTML kopyala|Copy HTML)<\/span><\/button>/.test(ust));
    assert.ok(ust.includes(`<div class="ck-acilir bl-diger"><button type="button" class="btn btn-cizgi bl-diger-ac" id="bl-diger-ac" data-ck-acilir data-ck-acilir-liste aria-controls="bl-diger-panel" aria-expanded="false"><span>${en ? "More" : "Diğer"}</span>`));
    assert.equal((ar.match(/class="btn /g) || []).length, 3, "çubukta 3 düğme (2 görünür eylem + Diğer)");
    assert.ok(!/bosluk|btn-hafif/.test(ar), "eski ayraç ve hafif düğme yok");
    assert.ok(ar.includes('<div class="ck-acilir__panel" id="bl-diger-panel" hidden>'));
    const ogeler = [...ar.matchAll(/<li><button type="button" class="ck-acilir__oge" id="([\w-]+)"><svg class="ikon"[^>]*>.*?<\/svg><span>([^<]+)<\/span><\/button><\/li>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(ogeler, en
      ? [["bl-indir", "Download .md"], ["bl-indir-html", "Download .html"], ["bl-kopya-meta", "Copy meta description"], ["bl-video", "Convert to video (MP4)"]]
      : [["bl-indir", ".md indir"], ["bl-indir-html", ".html indir"], ["bl-kopya-meta", "Meta açıklamayı kopyala"], ["bl-video", "Videoya dönüştür (MP4)"]]);
    assert.ok(ar.indexOf('id="bl-kopya-meta"') < ar.indexOf('<hr class="ck-acilir__ayrac">') && ar.indexOf('<hr class="ck-acilir__ayrac">') < ar.indexOf('id="bl-video"'), "video ayraçtan sonra");
    assert.ok(!/style=/.test(ar));
    /* sonuç bölümünde tek btn-ana (O1/O2: sayfanın tek amberi Markdown kopyala) */
    assert.equal((bolum(h, '<div class="st-sonuc" id="d-sonuc"', '<div class="st-yuzey st-durum-k" id="d-hata"').match(/btn-ana/g) || []).length, 1);
  }
});

test("a2) SEO kontrolü kartı: ad, Google önizlemesi alt satırı, en üstte özet + liste; aside etiketi (TR + EN)", () => {
  for (const [h, en] of [[H, false], [HE, true]]) {
    /* inceleme 9: ad görünür başlıktan tek kez (aside aria-labelledby; section adsız, iç içe ikinci bölge yok) */
    assert.ok(/<aside class="bl-yan" id="bl-seo" aria-labelledby="bl-snip-ad">\s*<section class="bl-snip">/.test(h), "byux12b: adım şeridinin SEO çapası #bl-seo");
    assert.ok(!h.includes('aria-label="SEO kontrolü"') && !h.includes('aria-label="SEO check"'));
    const k = bolum(h, '<section class="bl-snip"', "</section>");
    assert.ok(k.includes(en ? '<b id="bl-snip-ad">SEO check</b><small>Google preview: approximate; Google may shorten the text.</small>' : '<b id="bl-snip-ad">SEO kontrolü</b><small>Google önizlemesi: yaklaşık görünüm; Google metni kısaltabilir.</small>'));
    assert.ok(k.includes('<div class="bl-kontrol" id="bl-kontrol" role="group" aria-labelledby="bl-kontrol-ozet"><p class="bl-kontrol-ozet" id="bl-kontrol-ozet"></p><ul class="bl-kontrol-liste" id="bl-kontrol-liste"></ul></div>'));
    /* tas2-blog: karar listesi kartın başında (1280×800'de listenin yarısı ekran dışındaydı); alanlar altında */
    assert.ok(k.indexOf('id="bl-kontrol"') < k.indexOf('id="bl-snip-ad"') && k.indexOf('id="bl-snip-ad"') < k.indexOf('id="bl-baslik-girdi"'), "liste önizleme ve alanların üstünde");
    assert.ok(!/style=/.test(k));
  }
});

test("a3) ?v: studyo-blog.js (TR + EN), studyo-blog.css (4 sayfa) güncel sürümde; eski sürüm hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let sb = 0, bj = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f([1-9]|[12][0-9]|3[0-4])"|\/assets\/studyo-blog\.js\?v=f([1-9]|1[0-9]|2[0-4])"/, p);
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f57"/g) || []).length; bj += (h.match(/\/assets\/studyo-blog\.js\?v=f44"/g) || []).length;
  }
  assert.deepEqual([sb, bj], [4, 2]);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<script src="/assets/studyo-blog.js?v=f44" defer></script>'), p);
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f57">'), p);
});

test("a4) CSS: byux8 kuralları .bl-sayfa altında (.bo-* yok, --accent yok); panel yukarı (masaüstü) / aşağı (dar); dar ekranda çubuk tek satır; görsel satırı ızgara, düğme --kontrol, künye --hedef-pay", () => {
  const kurallar = SB.split("\n").filter((x) => x.includes("{") && /bl-diger|bl-kontrol|bl-gorsel(>|\{| )|bl-gorsel-arac|figcaption a|st-arac>/.test(x) && !x.trim().startsWith("/*") && !x.trim().startsWith("@media"));
  assert.ok(kurallar.length >= 15, String(kurallar.length));
  for (const s of kurallar) assert.ok(/^\s*\.bl-sayfa /.test(s) && !/\.bo-/.test(s) && !/var\(--(accent|on-accent)/.test(s), s);
  assert.ok(SB.includes(".bl-sayfa .bl-dok .bl-diger>.ck-acilir__panel{top:auto;bottom:calc(100% + var(--s1));transform-origin:bottom right}"));
  const d0 = SB.indexOf("@media (max-width:768px){"), dar = SB.slice(d0, SB.indexOf("\n}", d0));
  // tas2-blog: ≥1024 satır panelin dibinde, panel yukarı; <1024 yazının üstünde, panel aşağı ve çubuğa bağlı
  const TB = oku("assets/tasarim-blog.css");
  assert.ok(TB.includes("#icerik .bl-diger>.ck-acilir__panel{inset:auto 0 calc(100% + var(--s2)) auto}") && TB.includes("#icerik .bl-diger>.ck-acilir__panel{inset:calc(100% + var(--s1)) 0 auto auto}"));
  /* inceleme 1: dar ekranda panel çubuğa bağlı (Diğer position:static, çubuk relative), sağ kenarı Diğer'le hizalı; Diğer alt satırda tam genişlik */
  assert.ok(dar.includes(".bl-sayfa .bl-dok .bl-diger>.ck-acilir__panel{top:calc(100% + var(--s1));bottom:auto;inset-inline-end:var(--s1b);transform-origin:top right}"));
  assert.match(TB, /#icerik \.bl-dok \.st-arac:has\(#bl-kopya-md\)\{position:relative;/);
  assert.ok(dar.includes(".bl-sayfa .bl-dok .st-arac>.btn{flex:1 1 auto;min-width:0;padding-inline:var(--s3)}") && dar.includes(".bl-sayfa .bl-dok .st-arac>.bl-diger{flex:1 0 auto;position:static}"));
  assert.ok(dar.includes(".bl-sayfa .bl-dok .bl-diger>.bl-diger-ac{flex:1 1 auto}"));
  assert.ok(!SB.includes(".bosluk{"), "inceleme 8: ölü .bosluk kuralı yok");
  assert.ok(!dar.includes("calc(50% - 6px)"), "eski iki satırlık ızgara yok");
  assert.ok(SB.includes(".bl-sayfa .bl-makale .bl-gorsel{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:var(--s3)}"));
  assert.ok(SB.includes(".bl-sayfa .bl-makale .bl-gorsel>.bl-gorsel-arac .btn{min-height:var(--kontrol)}"));
  assert.ok(SB.includes(".bl-sayfa .bl-makale .bl-gorsel figcaption a{display:inline-block;padding-block:max(0px,calc(0px - var(--hedef-pay,0px)));margin-block:min(0px,var(--hedef-pay,0px))}"));
  assert.ok(!SB.includes(".bl-sayfa .bl-gorsel-arac .btn{min-height:var(--kontrol-k)}"), "28 px kural kalktı");
  assert.doesNotMatch(SB, /!important/);
});

/* ---------- b) studyo-blog.js ---------- */
function kurB({ en = false, motor = null } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  ekle(doc, b, "button#uret", ["span"]); ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  const olc = (ad) => [`div#bl-olc-${ad}.bl-olc`, [["div.bl-olc-ust", ["label", `span#bl-${ad}-sayi.bl-olc-sayi`]], `textarea#bl-${ad}-girdi.st-girdi.bl-alan`, ["div.bl-cubuk", ["span"]], `p#bl-${ad}-durum.bl-olc-durum`, [`button#bl-${ad}-oneri.btn.btn-metin.bl-oneri`, ["span"]]]];
  ekle(doc, b, "div.st-sonuc", [["p#bl-bilgi.bl-bilgi"], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["div.ck-acilir.bl-diger", [["button#bl-diger-ac.btn.btn-cizgi", ["span"]], ["div#bl-diger-panel.ck-acilir__panel", [["ul.ck-acilir__liste", [
      ["li", [["button#bl-indir.ck-acilir__oge", ["span"]]]], ["li", [["button#bl-indir-html.ck-acilir__oge", ["span"]]]], ["li", [["button#bl-kopya-meta.ck-acilir__oge", ["span"]]]]]], "hr.ck-acilir__ayrac", ["ul.ck-acilir__liste", [["li", [["button#bl-video.ck-acilir__oge", ["span"]]]]]]]]]]]]]]]],
  ["aside.bl-yan", [["section.bl-snip", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf", ["div.bl-olcer", [olc("baslik"), olc("meta")]], ["div#bl-kontrol.bl-kontrol", ["p#bl-kontrol-ozet.bl-kontrol-ozet", "ul#bl-kontrol-liste.bl-kontrol-liste"]]]]]]]);
  for (const id of ["#bl-baslik-oneri", "#bl-meta-oneri"]) b.querySelector(id).hidden = true;
  const k = { toast: [], durum: [], pano: [], ind: [], son: 0, medya: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() { k.son++; }, medyaKaydet(id, m) { k.medya.push([id, m]); }, olay() {},
    depo: () => null, toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.pano.push(t); ok(); },
    oturumJeton: () => null, al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: (f) => (f && f.src && f.src.medium) || "", stokDurum: () => "acik",
    stokKunye: () => el("p", "st-stok-kunye", "Fotoğraf: Pexels"), stokKunyeHtml: () => "Pexels", stokKunyeMd: () => "Pexels",
  };
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: { createObjectURL: (x) => { k.ind.push(x); return "blob:x"; }, revokeObjectURL() {} }, TextEncoder,
    setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx; if (motor) ctx.SmcMotor = motor;
  ctx.ck = { toast(o) { k.toast.push(o.metin); return { el: { isConnected: true }, kapat() {} }; } };
  vm.createContext(ctx); vm.runInContext(B, ctx);
  const $ = (s) => b.querySelector(s);
  const yaz = (sec, v) => { const g = $(sec); g.value = v; g.dispatchEvent({ type: "input" }); };
  const domListe = () => b.querySelectorAll("#bl-kontrol-liste li").map((li) => ({ k: li.getAttribute("data-k"), d: li.getAttribute("data-d"), rozet: li.firstChild.className, sr: li.firstChild.querySelector(".sr").textContent, t: li.querySelector(".bl-kontrol-metin").textContent, e: li.querySelector("button") ? li.querySelector("button").textContent : null, li }));
  /* tas2-blog: liste artık önce sorunları gösterir (uyarı › bilgi › tamam). Sıra burada her okumada denetlenir; testler satırlara sabit anahtar sırasıyla bakar */
  const ANAHTAR = ["baslik", "meta", "kw-baslik", "kw-meta", "kw-giris", "kw-h2", "h2", "kelime", "alt", "isaret"], DURUM = ["uyari", "bilgi", "ok"];
  const liste = () => {
    const l = domListe(), s = l.map((x) => DURUM.indexOf(x.d)), a = l.map((x) => ANAHTAR.indexOf(x.k));
    assert.ok(!a.includes(-1) && !s.includes(-1), "bilinmeyen satır: " + l.map((x) => x.k + ":" + x.d));
    assert.ok(l.every((x, i) => !i || s[i] > s[i - 1] || (s[i] === s[i - 1] && a[i] > a[i - 1])), "önce sorunlar, içinde sabit sıra: " + l.map((x) => x.k + ":" + x.d));
    return l.sort((x, y) => ANAHTAR.indexOf(x.k) - ANAHTAR.indexOf(y.k));
  };
  return { doc, S, k, cfg: () => cfg, $, yaz, liste, ozet: () => $("#bl-kontrol-ozet").textContent, basla() { cfg.basla(); } };
}
/* TASLAK: 172 kelime değil ama kısa (hedefin altında); 3 H2 */
const METIN = "## Giriş\n\nİlk paragraf burada.\n\n## Yöntem\n\nİkinci bölüm.\n\n## Sonuç\n\nSon söz.";
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "Müşteri kaybını azaltmanın yolları ve ilk 30 gün", meta: "B2B ekipleri için kısa, uygulanabilir bir müşteri kaybı rehberi; ilk 30 gün, kullanım verisi ve erken temas birlikte anlatılıyor.", text: METIN, ...o }], draft_ids: [9] });
const sozcuk = (n) => Array.from({ length: n }, (_, i) => "kelime" + i).join(" ");

test("b1) 172 kelimelik yanıt (Orta): 'Kelime sayısı hedefin altında' bilgi rozeti (özete katılmaz); görselsizde alt metin satırı yok; özet TR/EN", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla();
    b.cfg().goster(TASLAK({ text: "## A\n\n" + sozcuk(57) + "\n\n## B\n\n" + sozcuk(57) + "\n\n## C\n\n" + sozcuk(55) }), { topic: "x", length: "medium" });
    const l = b.liste();
    assert.deepEqual(l.map((x) => x.k), ["baslik", "meta", "h2", "kelime", "isaret"], "alt satırı yok (görselsiz)");
    assert.deepEqual(l.map((x) => x.d), ["ok", "ok", "ok", "bilgi", "ok"]);
    const kl = l[3];
    assert.equal(kl.rozet, "ck-rozet ck-rozet--bilgi"); assert.equal(kl.e, null, "bilgi satırında eylem yok (O12)");
    assert.equal(kl.t, en ? "Word count is below the target: 172 words (target Medium 800–1050)" : "Kelime sayısı hedefin altında: 172 kelime (hedef Orta 800–1050)");
    assert.ok(kl.t.startsWith(en ? "Word count is below the target" : "Kelime sayısı hedefin altında"));
    assert.equal(b.ozet(), en ? "All 4 checks pass" : "4 kontrolün hepsi tamam", "inceleme 6: bilgi satırı kontrol sayılmaz");
    assert.equal(l[0].sr, en ? "Done: " : "Tamam: ");
    assert.equal(l[0].rozet, "ck-rozet ck-rozet--ok");
    assert.equal(l[2].t, en ? "3 section headings" : "3 ara başlık var");
  }
});

test("b2) kelime satırı: hedef içinde ok, %85 altında 'altında', üst sınırın %15 üstünde 'üstünde'; uzunluk bilinmezse satır yok; Kısa / Uzun adları", () => {
  const kur = (n, length, en = false) => { const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK({ text: "## A\n\n## B\n\n## C\n\n" + sozcuk(n - 3) }), /* 3 ara başlık da sayılır */ length ? { topic: "x", length } : { topic: "x" }); return b; };
  let b = kur(900, "medium"); assert.equal(b.liste()[3].t, "Kelime sayısı hedefe uygun: 900 kelime (Orta 800–1050)"); assert.equal(b.liste()[3].d, "ok"); assert.equal(b.ozet(), "5 kontrolün hepsi tamam");
  b = kur(680, "medium"); assert.equal(b.liste()[3].d, "ok", "%85 ve üstü tamam (680 ≥ 680)");
  /* inceleme 5: tolerans bandında "uygun" değil "yakın" (yine tamam); aralık içi "uygun" */
  assert.equal(b.liste()[3].t, "Kelime sayısı hedefe yakın: 680 kelime (hedef Orta 800–1050)"); assert.equal(b.ozet(), "5 kontrolün hepsi tamam");
  b = kur(800, "medium"); assert.equal(b.liste()[3].t, "Kelime sayısı hedefe uygun: 800 kelime (Orta 800–1050)");
  b = kur(1050, "medium"); assert.equal(b.liste()[3].t, "Kelime sayısı hedefe uygun: 1050 kelime (Orta 800–1050)");
  b = kur(1150, "medium", true); assert.equal(b.liste()[3].t, "Word count is close to the target: 1150 words (target Medium 800–1050)"); assert.equal(b.liste()[3].d, "ok");
  b = kur(679, "medium"); assert.equal(b.liste()[3].d, "bilgi"); assert.equal(b.ozet(), "4 kontrolün hepsi tamam");
  b = kur(1300, "medium"); assert.equal(b.liste()[3].t, "Kelime sayısı hedefin üstünde: 1300 kelime (hedef Orta 800–1050)");
  b = kur(500, "short"); assert.equal(b.liste()[3].t, "Kelime sayısı hedefe uygun: 500 kelime (Kısa 450–600)");
  b = kur(500, "long", true); assert.equal(b.liste()[3].t, "Word count is below the target: 500 words (target Long 1250–1600)");
  b = kur(500, null); assert.deepEqual(b.liste().map((x) => x.k), ["baslik", "meta", "h2", "isaret"]); assert.equal(b.ozet(), "4 kontrolün hepsi tamam");
  b = kur(500, "bilinmeyen"); assert.ok(!b.liste().some((x) => x.k === "kelime"));
});

test("b3) başlık: kısa/uzun/boş uyarı + 'Başlığı düzenle' (odak alanda); düzelince eylem kalkar; satır yerinde güncellenir (aynı li, sıra aynı)", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x", length: "medium" });
  const li0 = b.liste()[0].li;
  b.yaz("#bl-baslik-girdi", "Kayıp rehberi");
  let x = b.liste()[0];
  assert.equal(x.li, li0, "aynı satır öğesi"); assert.equal(x.d, "uyari"); assert.equal(x.rozet, "ck-rozet ck-rozet--uyari"); assert.equal(x.sr, "Gözden geçir: ");
  assert.equal(x.t, "Başlık kısa (13 karakter; 30–60 önerilir)"); assert.equal(x.e, "Başlığı düzenle");
  assert.equal(x.li.querySelector("button").className, "btn btn-metin btn-kucuk bl-kontrol-eylem");
  b.doc.activeElement = null; x.li.querySelector("button").click(); assert.equal(b.doc.activeElement, b.$("#bl-baslik-girdi"));
  b.yaz("#bl-baslik-girdi", "Müşteri kaybını yarıya indiren yedi adım ve örnekler ile bir rehber metni"); assert.equal(b.liste()[0].t, "Başlık uzun (73 karakter); arama sonucunda kesilebilir");
  b.yaz("#bl-baslik-girdi", ""); assert.equal(b.liste()[0].t, "Başlık boş");
  b.yaz("#bl-baslik-girdi", "Müşteri kaybını azaltmanın yolları ve ilk 30 gün"); x = b.liste()[0];
  assert.equal(x.d, "ok"); assert.equal(x.e, null, "eylem kalktı"); assert.equal(x.li, li0);
  assert.deepEqual(b.liste().map((y) => y.k), ["baslik", "meta", "h2", "kelime", "isaret"]);
});

test("b4) meta: Geçmiş'ten metasız kayıtta 'Bu kayıtta meta açıklama yok' + 'Açıklama yaz' (odak meta alanında); kısa / uzun / boş; EN", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK({ meta: "" }), { topic: "x", length: "medium" }, { geri: true });
  let x = b.liste()[1]; assert.equal(x.t, "Bu kayıtta meta açıklama yok"); assert.equal(x.e, "Açıklama yaz"); assert.equal(x.d, "uyari");
  x.li.querySelector("button").click(); assert.equal(b.doc.activeElement, b.$("#bl-meta-girdi"));
  b.yaz("#bl-meta-girdi", "Kısa açıklama."); x = b.liste()[1]; assert.equal(x.t, "Meta açıklama kısa (14 karakter; 70–160 önerilir)"); assert.equal(x.e, "Açıklamayı düzenle");
  const e = kurB({ en: true }); e.basla(); e.cfg().goster(TASLAK({ meta: "x".repeat(170) }), { topic: "x" });
  assert.equal(e.liste()[1].t, "The meta description is long (170 characters); it will be cut off in search results"); assert.equal(e.liste()[1].e, "Edit the description");
  e.yaz("#bl-meta-girdi", ""); assert.equal(e.liste()[1].t, "The meta description is empty"); assert.equal(e.liste()[1].e, "Write a description");
});

test("b5) ara başlık < 3 uyarı (eylemsiz); doğrulanmalı işaret: 'N yer doğrulanmalı' + 'İlk yere git' ilk işarete odaklar; özet ekleri", () => {
  const b = kurB(); b.basla();
  b.cfg().goster(TASLAK({ text: "## Tek\n\nMetin [doğrulanmalı: oran] ve yine [doğrulanmalı: tarih].\n\n## İki\n\nSon." }), { topic: "x" });
  const l = b.liste();
  assert.equal(l[2].t, "2 ara başlık; en az 3 önerilir"); assert.equal(l[2].e, null);
  assert.equal(l[3].k, "isaret"); assert.equal(l[3].t, "2 yer doğrulanmalı"); assert.equal(l[3].e, "İlk yere git");
  assert.equal(b.ozet(), "4 kontrolden 2'si tamam");
  l[3].li.querySelector("button").click();
  assert.equal(b.doc.activeElement && b.doc.activeElement.tagName, "MARK"); assert.ok(b.doc.activeElement.hasAttribute("data-git"));
  const e = kurB({ en: true }); e.basla(); e.cfg().goster(TASLAK({ text: "Düz metin [verify: x]." }), { topic: "x" });
  assert.equal(e.liste()[2].t, "No section headings; at least 3 recommended"); assert.equal(e.liste()[3].t, "1 place to verify"); assert.equal(e.liste()[3].e, "Go to the first one");
  assert.equal(e.ozet(), "2 of 4 checks pass");
});

test("b6) görselli: alt metin satırı yalnız yerleşmiş görsel varken; alt metinsiz görsel sayılır; görsel düğmeleri btn-cizgi btn-kucuk; özet '6 kontrolden 5'i'", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK({ text: "## A\n\n" + sozcuk(900) + "\n\n## B\n\n## C" }), { topic: "x", length: "medium" }, { geri: true });
  assert.ok(!b.liste().some((x) => x.k === "alt"));
  const foto = (id, alt) => ({ id, src: `https://images.pexels.com/photos/${id}/a.jpeg`, w: 100, h: 80, alt, photographer: "Ayşe" });
  b.cfg().sonVer({ photos: [foto(11, "Ofis"), foto(12, "")], blog: { harcandi: true, ist: true, tek: false, yuklu: true, sira: 0, yer: [{ k: -1, f: 11 }, { k: 0, f: 12 }] } });
  const l = b.liste();
  assert.deepEqual(l.map((x) => x.k), ["baslik", "meta", "h2", "kelime", "alt", "isaret"]);
  assert.equal(l[4].t, "1 görselin alt metni yok"); assert.equal(l[4].d, "uyari"); assert.equal(l[4].e, "Görsele git");
  assert.equal(b.ozet(), "6 kontrolden 5'i tamam");
  /* inceleme 7: "Görsele git" alt metinsiz görselin "Başka görsel" düğmesine odaklar (alt metin Pexels'ten gelir, burada yazılmaz) */
  b.doc.activeElement = null; l[4].li.querySelector("button").click();
  const od = b.doc.activeElement; assert.ok(od && od.getAttribute("data-is") === "baska" && od.closest("figure").getAttribute("data-yer") === "1", "ikinci görselin Başka görsel düğmesi");
  const ds = b.$("#bl-makale").querySelectorAll("figure button").map((x) => x.className);
  assert.deepEqual(ds, ["btn btn-cizgi btn-kucuk", "btn btn-cizgi btn-kucuk bl-gorsel-kaldir", "btn btn-cizgi btn-kucuk", "btn btn-cizgi btn-kucuk bl-gorsel-kaldir"]);
  /* kaldırılan görsel sayılmaz; satır içi "Geri ekle" yerinde */
  /* kâğıt dinleyicisi (sahte DOM olayı kabarcıklanmaz): hedef 2. görselin "Kaldır"ı */
  b.$("#bl-makale").dinle.click[0]({ type: "click", target: b.$("#bl-makale").querySelectorAll("figure button")[3] });
  assert.equal(b.liste()[4].t, "Görsellerin alt metni var");
  assert.ok(b.$("#bl-makale").querySelector("div.bl-gorsel-geri button"), "Geri ekle duruyor");
  const e = kurB({ en: true }); e.basla(); e.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  e.cfg().sonVer({ photos: [foto(11, ""), foto(12, "")], blog: { harcandi: true, yer: [{ k: -1, f: 11 }, { k: 0, f: 12 }] } });
  assert.equal(e.liste().find((x) => x.k === "alt").t, "2 images have no alt text"); assert.equal(e.liste().find((x) => x.k === "alt").e, "Go to the image");
});

test("b7) Diğer › .html indir: htmlTam ile bayt bayt aynı (text/html), dosya adı slug.html, toast; .md indir aynen; odak 'Diğer' düğmesine döner", async () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" });
    b.$("#bl-kopya-html").click(); const html = b.k.pano.pop();
    b.doc.activeElement = b.$("#bl-indir-html"); b.$("#bl-indir-html").click();
    const blob = b.k.ind.pop(); assert.equal(blob.type, "text/html;charset=utf-8"); assert.equal(await blob.text(), html);
    assert.equal(Buffer.byteLength(await blob.text()), Buffer.byteLength(html));
    assert.equal(b.k.toast.pop(), en ? "The .html file has started downloading." : ".html dosyası inmeye başladı.");
    assert.equal(b.doc.activeElement, b.$("#bl-diger-ac"), "odak menü düğmesinde");
    b.$("#bl-kopya-md").click(); const md = b.k.pano.pop();
    b.$("#bl-indir").click(); const mb = b.k.ind.pop(); assert.equal(mb.type, "text/markdown;charset=utf-8"); assert.equal(await mb.text(), md);
    assert.equal(b.k.toast.pop(), en ? "The .md file has started downloading." : ".md dosyası inmeye başladı.");
    assert.equal(b.$("#cubuk-not").textContent, "", "başarı yalnız bildirim (O3)");
  }
  /* sonuç yokken hiçbir şey olmaz */
  const y = kurB(); y.basla(); y.$("#bl-indir-html").click(); y.$("#bl-kopya-meta").click(); assert.equal(y.k.ind.length + y.k.pano.length + y.k.toast.length, 0);
});

test("b8) Diğer › Meta açıklamayı kopyala: st.meta (düzenlenmiş hâl dahil) panoya; boşsa meta alanına odak (alanın durumu nedenini söyler), çubuk notu yok, pano boş", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" });
    b.$("#bl-kopya-meta").click(); assert.equal(b.k.pano.pop(), TASLAK().drafts[0].meta); assert.equal(b.k.toast.pop(), en ? "Meta description copied." : "Meta açıklama kopyalandı.");
    assert.equal(b.doc.activeElement, b.$("#bl-diger-ac"));
    b.yaz("#bl-meta-girdi", "  Yeni  açıklama metni "); b.$("#bl-kopya-meta").click(); assert.equal(b.k.pano.pop(), "Yeni açıklama metni");
    b.yaz("#bl-meta-girdi", ""); const n = b.k.pano.length; b.$("#bl-kopya-meta").click();
    assert.equal(b.k.pano.length, n);
    /* inceleme 4: çubuğa not yazılmaz (yazınca bayat kalırdı); alanın kendi durumu "Boş; … yaz" */
    assert.equal(b.$("#cubuk-not").textContent, ""); assert.equal(b.doc.activeElement, b.$("#bl-meta-girdi"));
    assert.ok(b.$("#bl-meta-durum").textContent.startsWith(en ? "Empty; write" : "Boş; arama sonucunda"), b.$("#bl-meta-durum").textContent);
    b.yaz("#bl-meta-girdi", "Dolu açıklama"); assert.equal(b.$("#cubuk-not").textContent, "");
  }
});

test("b9) video öğesi: 'Videoya dönüştür (MP4)' / '(WebM)' (TR + EN); temizle listeyi boşaltır", () => {
  for (const [ext, tr, en] of [["mp4", "Videoya dönüştür (MP4)", "Convert to video (MP4)"], ["webm", "Videoya dönüştür (WebM)", "Convert to video (WebM)"]]) {
    for (const e of [false, true]) { const b = kurB({ en: e, motor: { videoFormat: () => ({ ext }), exportVideo() { return new Promise(() => {}); } } }); b.basla(); assert.equal(b.$("#bl-video span").textContent, e ? en : tr); }
  }
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }); assert.ok(b.liste().length > 0);
  b.cfg().temizle(); assert.equal(b.liste().length, 0); assert.equal(b.ozet(), "");
});

test("b10) kaynak: innerHTML / satır içi stil yok; liste DOM ile kurulur (HTML dizesi yok); anahtar sözcük kontrolü yalnız byux16 bloğunda (O14 → B3)", () => {
  const i = B.indexOf("/* ---- byux8 (A5-1 Z"), j = B.indexOf("/* ---- byux7 (A4-1a / E2-2)");
  const k = B.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(i > 0 && j > i);
  assert.doesNotMatch(k, /innerHTML|insertAdjacentHTML|\.style\.|style=|<li|<span/);
  /* byux16 (Berkay B3 27.12): anahtar sözcük satırları yalnız byux16 bloğunda (kwSatirlar; taslak anahtar sözcükle üretildiyse); öteki byux8 satırlarında yok */
  const a = B.indexOf("/* ---- byux16 (B3)", i), z = B.indexOf("function kontroller()", a);
  assert.ok(a > i && z > a && z < j);
  assert.doesNotMatch((B.slice(i, a) + B.slice(z, j)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/kwSatirlar\(l\);/, ""), /anahtar s[öo]zc[üu]k|keyword/i);
  assert.doesNotMatch(B.replace(/\/\*[\s\S]*?\*\//g, ""), /\.innerHTML\s*=/);
});

/* ---------- c) inceleme düzeltmeleri ---------- */
test("c1) görsel yüklenemeyince (gImgHata) liste yenilenir: yerine alt metinli foto gelirse 'alt metni var', görsel çıkarsa alt satırı kalkar", () => {
  const foto = (id, alt) => ({ id, src: `https://images.pexels.com/photos/${id}/a.jpeg`, w: 100, h: 80, alt, photographer: "Ayşe" });
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK({ text: "## A\n\n" + sozcuk(900) + "\n\n## B\n\n## C" }), { topic: "x", length: "medium" }, { geri: true });
  b.cfg().sonVer({ photos: [foto(11, "Ofis"), foto(12, ""), foto(13, "Masa")], blog: { harcandi: true, ist: true, tek: false, yuklu: true, sira: 0, yer: [{ k: -1, f: 11 }, { k: 0, f: 12 }] } });
  assert.equal(b.liste().find((x) => x.k === "alt").t, "1 görselin alt metni yok"); assert.equal(b.ozet(), "6 kontrolden 5'i tamam");
  const img = b.$("#bl-makale").querySelector('figure[data-yer="1"] img'); img.dinle.error[0]({ type: "error" });
  assert.equal(b.liste().find((x) => x.k === "alt").t, "Görsellerin alt metni var"); assert.equal(b.ozet(), "6 kontrolün hepsi tamam");
  /* tek fotoğraf (yerine konacak yok): görsel çıkar; kalan tek görselin alt metni varsa satır tamam, hiç görsel kalmazsa satır yok */
  const t = kurB(); t.basla(); t.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  t.cfg().sonVer({ photos: [foto(12, "")], blog: { harcandi: true, ist: true, tek: true, yuklu: true, sira: 0, yer: [{ k: -1, f: 12 }] } });
  assert.ok(t.liste().some((x) => x.k === "alt"));
  t.$("#bl-makale").querySelector('figure[data-yer="0"] img').dinle.error[0]({ type: "error" });
  assert.ok(!t.liste().some((x) => x.k === "alt"), "görsel kalmadı: alt metin satırı yok");
});

test("c2) video sürerken ilerleme kutusu 'Diğer' düğmesine de bağlı (odak orada); bitince/iptalde kalkar", async () => {
  let iptal = null;
  const motor = { videoFormat: () => ({ ext: "mp4" }), exportVideo(_p, o) { return new Promise((_ok, red) => { iptal = () => red({ name: "AbortError" }); if (o && o.signal) o.signal.addEventListener("abort", () => red({ name: "AbortError" })); }); } };
  const b = kurB({ motor }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" });
  b.$("#bl-video").click(); await bekle(5);
  assert.equal(b.doc.activeElement, b.$("#bl-diger-ac"));
  assert.ok(b.$("#bl-mp4"), "ilerleme kutusu kuruldu");
  assert.ok((b.$("#bl-diger-ac").getAttribute("aria-describedby") || "").split(" ").includes("bl-mp4"));
  assert.ok((b.$("#bl-video").getAttribute("aria-describedby") || "").split(" ").includes("bl-mp4"));
  if (iptal) iptal(); await bekle(5);
  assert.ok(!(b.$("#bl-diger-ac").getAttribute("aria-describedby") || "").includes("bl-mp4"));
  /* kaynak: iki bağ da aynı yerde kurulup kaldırılıyor */
  assert.ok(B.includes("dby(dg,'bl-mp4',true)") && B.includes("dby(dg,'bl-mp4',false)"));
});
