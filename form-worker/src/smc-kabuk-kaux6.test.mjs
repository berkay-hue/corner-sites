// node --test src/smc-kabuk-kaux6.test.mjs — kaux6 (kaux/YOL.md '### kaux6' madde 1–4; UX-4, UX-13, OZ-4/UX-8, UX-7). Ağ yok, sahte DOM.
// 1) "Buradasın": Ayarlar/Settings menüsünde Ayarlar, Ödeme/Checkout menüsünde Planlar aria-current="page" (sayfada tek); menü metinleri ve
//    sırası değişmedi; hesap kabuğu başlığında (data-hesap yok) hesap düğmesi nötr seçili (--ck-surface-2 + altta ortalı düz --sel-mark çubuk,
//    amber değil; Planlar başlığı hariç), açık menüde satır surface-2 + sol çubuk; forced-colors'ta çubuklar CanvasText. Teklif al'dan yeni sekmeye
//    gidince odak hesap düğmesine döner.
// 2) Hesap düğmesinde ilk ad (ust-hesap.js hesapAd): name'in ilk sözcüğü, yoksa e-postanın yerel kısmı; textContent; misafirde "Hesap"/"Account";
//    erişilebilir ad görünen adı içerir; Stüdyo durum ve hesap sayfası (smc-uye → menuUye) aynı fonksiyon; ≥561 görünür, ≤560 gizli, 16ch kırpma.
// 3) Boş palet: Tema ×3, Yoğunluk ×2, Dil boş sorguda yok, sorguda bulunur; boş sorguda eylem ≤ 2, ilk seçili satır eylem (birincil yoksa ve ilk
//    satır sayfadan çıkarıyorsa ön seçim yok); seçili tema/yoğunluk satırı ✓ (aria-hidden) + aria-current="true".
// 4) Teklif al tek dinleyici (ust-hesap.js teklifKur): #teklif varsa studyo-kabuk.js açıcısı (smcTeklif), yoksa yeni sekme (target=_blank,
//    rel=noopener, ↗ aria-hidden, sr " (yeni sekmede açılır)"); dış adres değişmez; studyo-kabuk.js'te belge dinleyicisi kalktı.
// 5) ?v: ust-hesap.js f45 (43), studyo-kabuk.js f66 (20), studyo.css f46 (53), palet.js f27 + palet-veri.js f11 (ust-hesap.js/palet.js); eski yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), K = oku("assets/studyo-kabuk.js"), SC = oku("assets/studyo.css"), PV = oku("assets/palet-veri.js"), PL = oku("assets/palet.js");
const J = oku("assets/smc-hesap.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");

/* ---------- 1) buradasın ---------- */
const menu = (h) => { const i = h.indexOf('<div class="st-menu" id="hesap-menu"'); assert.ok(i > 0); return h.slice(i, h.indexOf("</p></div>", h.indexOf('<p class="st-menu-yasal">', i)) + 10); };
const menuMetin = (m) => [...m.matchAll(/>([^<>]+)</g)].map((x) => x[1].trim()).filter(Boolean);
const ISARET = [["hesap/ayarlar.html", '<a href="/hesap/ayarlar" aria-current="page">Ayarlar</a>', "genel-bakis.html"],
  ["en/hesap/settings.html", '<a href="/en/hesap/settings" aria-current="page">Settings</a>', "en/overview.html"],
  ["odeme.html", '<a href="/fiyatlar" aria-current="page">Planlar</a>', "genel-bakis.html"],
  ["en/checkout.html", '<a href="/en/pricing" aria-current="page">Plans</a>', "en/overview.html"]];
for (const [p, a, es] of ISARET) {
  test(`1 ${p}: menüde bulunduğun sayfa aria-current="page" (sayfada tek); menü metinleri ve sırası ${es} ile aynı; amber eklenmedi`, () => {
    const h = oku(p), m = menu(h);
    assert.ok(m.includes(a), a);
    assert.equal((h.match(/aria-current=/g) || []).length, 1, "sayfada tek işaret");
    assert.deepEqual(menuMetin(m.replace(' aria-current="page"', "")), menuMetin(menu(oku(es))), "menü metinleri/sırası");
    assert.ok(!/data-ck-birincil|btn-ana|accent/.test(m), "menüde amber yok");
  });
}
test("1 menü bağlantılarının yerleri değişmedi: Ayarlar → Planlar → Teklif al; dış adresler aynen", () => {
  for (const [p] of ISARET) {
    const m = menu(oku(p)), en = p.startsWith("en/");
    const sira = [...m.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].slice(0, 3).map((x) => x[2]);
    assert.deepEqual(sira, en ? ["Settings", "Plans", "Get a quote"] : ["Ayarlar", "Planlar", "Teklif al"], p);
    assert.ok(m.includes(en ? '<a href="https://socialmediacorner.co/en/contact#form" data-teklif="top">Get a quote</a>' : '<a href="https://socialmediacorner.co/iletisim#form" data-teklif="top">Teklif al</a>'), p);
  }
});
test("1 CSS: işaretli menüde hesap düğmesi nötr seçili (surface-2 + altta ortalı düz sel-mark çubuk, gölge/kenar hilali yok, amber yok); üzerine gelince hover zemini; forced-colors çubuk CanvasText", () => {
  const SEL = '.st-ust:not([data-hesap]) .st-hesap-k:has(.st-menu [aria-current="page"]) .st-hesap-d';
  assert.ok(SC.includes(SEL + "{position:relative;background:var(--ck-surface-2);color:var(--ink)}"));
  assert.ok(SC.includes(SEL + '::after{content:"";position:absolute;left:50%;bottom:var(--s0);width:var(--s4);height:var(--s0);margin-left:calc(0px - var(--s2));border-radius:var(--r-2);background:var(--sel-mark)}'));
  assert.ok(SC.includes("@media (max-width:560px){" + SEL + "::after{bottom:var(--s1)}}"), "44 px dairede çubuk kavsin içinde");
  assert.ok(SC.includes(SEL + ':is(:hover,[aria-expanded="true"]){background:var(--yuzey-hover)}'));
  const fc = kes(SC, "@media (forced-colors:active){\n  .st-link[aria-current=\"page\"],", "\n}\n");
  assert.ok(fc.includes(SEL + '::after,.st-menu a[aria-current="page"]::before{forced-color-adjust:none;background:CanvasText}'));
  for (const sat of SC.split("\n").filter((x) => x.includes(".st-hesap-k:has("))) {
    assert.ok(!/accent|amber|box-shadow|border-bottom/.test(sat), sat);
    assert.ok(sat.includes(".st-ust:not([data-hesap]) .st-hesap-k:has("), "kural hesap kabuğu başlığıyla sınırlı: " + sat);
  }
});
test("1 Planlar (fiyatlar/pricing): başlık data-hesap taşır → hesap düğmesi seçili görünmez (misafirde de); işaret üst bağlantıda ve menü satırında", () => {
  for (const p of ["fiyatlar.html", "en/pricing.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<header class="st-ust" data-hesap="misafir">'), p);
    assert.ok(/<a class="st-ust-link" href="\/(en\/)?pricing|<a class="st-ust-link" href="\/fiyatlar" aria-current="page">/.test(h), p);
  }
  for (const p of ["hesap/ayarlar.html", "en/hesap/settings.html", "odeme.html", "en/checkout.html"]) assert.ok(!/<header class="st-ust[^"]*" data-hesap/.test(oku(p)), p + ": hesap kabuğu başlığı data-hesap taşımaz");
});
test("1 CSS: açık menüde bulunduğun satır ayırt edilir: surface-2 zemin (üzerine gelince hover) + solda sel-mark çubuk; amber değil", () => {
  assert.ok(SC.includes('.st-menu a[aria-current="page"]{position:relative;font-weight:var(--w-600)}'));
  assert.ok(SC.includes('.st-menu a[aria-current="page"]:not(:hover){background:var(--ck-surface-2)}'));
  assert.ok(SC.includes('.st-menu a[aria-current="page"]::before{content:"";position:absolute;left:var(--s0);top:50%;width:var(--s0);height:var(--s3b);margin-top:calc(0px - var(--s-px7));border-radius:var(--r-2);background:var(--sel-mark)}'));
  for (const sat of SC.split("\n").filter((x) => x.startsWith('.st-menu a[aria-current="page"]'))) assert.ok(!/accent|amber/.test(sat), sat);
});

/* ---------- 2) ad ---------- */
const AD = kes(UH, "function hesapAd(u){", "\n}\n");
function adKur({ en = false, dugme = true } = {}) {
  const ad = { textContent: en ? "Account" : "Hesap" }, b = { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } };
  const ctx = { EN: en, T: (tr, e) => (en ? e : tr), String, $: (s, k) => (s === "#hesap-dugme" ? (dugme ? b : null) : s === ".st-hesap-ad" && k === b ? ad : null) };
  vm.runInNewContext(AD + "\nthis.hesapAd=hesapAd;", ctx);
  return { f: ctx.hesapAd, ad, b };
}
for (const en of [false, true]) {
  test(`2 ${en ? "EN" : "TR"} hesapAd: ilk sözcük, yoksa e-posta yerel kısmı; misafirde sabit ad; erişilebilir ad görünen adı içerir`, () => {
    const P = adKur({ en }), on = en ? "Account menu: " : "Hesap menüsü: ";
    assert.equal(P.f({ name: "  Deniz   Kaya ", email: "deniz@ornek.com" }), "Deniz");
    assert.equal(P.ad.textContent, "Deniz"); assert.equal(P.b.attrs["aria-label"], on + "Deniz   Kaya");
    P.f({ name: "", email: "deniz.kaya@ornek.com" });
    assert.equal(P.ad.textContent, "deniz.kaya"); assert.equal(P.b.attrs["aria-label"], on + "deniz.kaya", "2.5.3: etiket görünen adı içerir");
    P.f({ name: "Çağla", email: "" });
    assert.equal(P.ad.textContent, "Çağla");
    P.f({ name: "", email: "bozuk" });
    assert.equal(P.ad.textContent, en ? "Account" : "Hesap"); assert.equal(P.b.attrs["aria-label"], en ? "Account menu" : "Hesap menüsü");
    P.f(null);
    assert.equal(P.ad.textContent, en ? "Account" : "Hesap"); assert.equal(P.b.attrs["aria-label"], en ? "Account menu" : "Hesap menüsü");
    const x = '<img src=x onerror="alert(1)">';
    P.f({ name: x + " Kaya" });
    assert.equal(P.ad.textContent, "<img", "metin olarak yazılır (textContent)");
  });
}
test("2 hesapAd kaynak: textContent ile, innerHTML yok; düğme yoksa sessiz; Stüdyo durum (misafir/kullanıcısız) ve menuUye (hesap sayfası smc-uye dahil) aynı fonksiyon", () => {
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(AD));
  assert.ok(AD.includes("s.textContent=ad||T('Hesap','Account')"));
  assert.equal(adKur({ dugme: false }).f({ name: "Deniz" }), "");
  const DUR = kes(UH, "function durum(s,u){", "\n}\n");
  assert.ok(DUR.includes("if(s!=='uye'||!u){hesapAd(null);return}"));
  assert.ok(!DUR.includes("aria-label"), "etiket tek yerde (hesapAd)");
  assert.ok(kes(UH, "function menuUye(u){", "\n}\n").includes("var m=$('#hesap-menu');hesapAd(u);"));
  assert.ok(UH.includes("if(!ust&&$('#hesap-menu')){var uyeOl=function(u){menuUye(u);"), "hesap sayfası: smc-hesap.js oturumKur → smc-uye → menuUye");
  assert.ok(J.includes("window.smcUye=KULLANICI;try{d.dispatchEvent(new CustomEvent('smc-uye',{detail:KULLANICI}))}catch(e){}"), "J oturumKur aynı yolu besler");
  assert.ok(UH.includes("window.smcHesapAd=hesapAd;"));
});
test("2 CSS: ad ≥561'de görünür, ≤560'ta gizli ve düğme yalnız avatar; 16ch kırpma aynen; 1279 eşiği kalktı", () => {
  assert.ok(SC.includes(".st-hesap-ad{max-width:16ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"));
  assert.ok(SC.includes("@media (max-width:560px){\n  .st-hesap-ad{display:none}\n  .st-hesap-d{justify-content:center;width:var(--kb-kontrol);padding:0}\n}"));
  assert.ok(!SC.includes("@media (max-width:1279px){\n  .st-hesap-ad{display:none}"));
  /* yer darsa önce ad kısalır, hak hapı iki satıra kırılmaz (561–700 uzun adla ölçüldü) */
  assert.ok(SC.includes("@media (min-width:561px){\n  .st-hak-k{flex-shrink:0}\n  .st-hesap-k{flex:0 1 auto;min-width:0}\n  .st-hesap-d{max-width:100%}\n}"));
  assert.ok(SC.indexOf("@media (min-width:561px){\n  .st-hak-k{flex-shrink:0}") > SC.indexOf(".st-hak-k{position:relative;flex:0 1 auto;min-width:0}"), "sonra gelir");
});
test("2 HTML: düğmedeki sabit ad değişmedi (misafirde Hesap/Account)", () => {
  let tr = 0, en = 0;
  for (const p of HTML) { const h = oku(p); if (!h.includes('id="hesap-dugme"')) continue;
    if (h.includes('<span class="st-hesap-ad">Hesap</span>')) tr++; else if (h.includes('<span class="st-hesap-ad">Account</span>')) en++; else assert.fail(p); }
  assert.ok(tr >= 20 && en >= 20, `${tr}/${en}`);
});

/* ---------- 3) palet ---------- */
function veri({ en = false, tema = "sistem", sik = false, ed = null, birincil = false, edYeni = null, dil = true } = {}) {
  const ctx = { window: null, sessionStorage: { getItem: (k) => (k === "smc-editor" ? ed : null) }, location: { href: "https://a.b" + (en ? "/en/overview" : "/genel-bakis"), origin: "https://a.b", assign() {} }, URL,
    ckTema: { al: () => tema, kaydet() {} }, ckYogunluk: { sikMi: () => sik, kaydet() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(PV, ctx);
  const dl = { href: en ? "https://a.b/genel-bakis" : "https://a.b/en/overview", textContent: en ? "Türkçe" : "English", getAttribute: (k) => (k === "lang" ? (en ? "tr" : "en") : null) };
  const bd = { getAttribute: (k) => (k === "aria-label" ? (en ? "Generate" : "Oluştur") : null), getClientRects: () => [1] };
  const $ = (s) => (s === "#ed-yeni" ? edYeni : s === "#hesap-menu a[hreflang]" && dil ? dl : s === "main [data-ck-birincil]" && birincil ? bd : null);
  return ctx.ckModul["palet-veri"].kur({ T: (t, e) => (en ? e : t), EN: en, ORNEK: false, az: () => true, kapat() {}, metin: (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim(), $, $$: () => [] });
}
test("3 PV: ayar satırları (Tema ×3, Yoğunluk ×2, Dil) o.ara; seçili tema/yoğunluk o.secili; sayfadan çıkaranlar o.cikar; adlar aynen", () => {
  for (const en of [false, true]) {
    const V = veri({ en, tema: "koyu", sik: true, ed: "1" }), E = Array.from(V.eylemler()), ad = (o) => String(o.ad);
    const ayar = E.filter((o) => o.ara).map(ad);
    assert.deepEqual(ayar, en ? ["Theme: Light", "Theme: Dark", "Theme: System", "Density: Comfortable", "Density: Compact", "Türkçe"] : ["Tema: Açık", "Tema: Koyu", "Tema: Sistem", "Yoğunluk: Rahat", "Yoğunluk: Sık", "English"]);
    assert.deepEqual(E.filter((o) => o.secili).map(ad), en ? ["Theme: Dark", "Density: Compact"] : ["Tema: Koyu", "Yoğunluk: Sık"]);
    assert.deepEqual(E.filter((o) => o.cikar).map(ad), en ? ["Türkçe", "New Editor project"] : ["English", "Yeni Editör projesi"]);
    assert.ok(V.sayfalar().every((o) => o.grup === "burada" ? !o.cikar : o.cikar === true));
  }
  const V2 = veri({ tema: "sistem", sik: false });
  assert.deepEqual(Array.from(V2.eylemler()).filter((o) => o.secili).map((o) => String(o.ad)), ["Tema: Sistem", "Yoğunluk: Rahat"]);
  const V3 = veri({ ed: "1", edYeni: { getClientRects: () => [1], getAttribute: () => null, disabled: false } });
  assert.equal(V3.eylemler().find((o) => /Editör/.test(o.ad)).cikar, undefined, "Editör listesinde yerinde çalışır, sayfadan çıkarmaz");
});
test("3 PV: tema/yoğunluk okunamazsa (al/sikMi yok ya da hata) satırlar yine var, işaret yok", () => {
  const ctx = { window: null, sessionStorage: { getItem: () => null }, location: { href: "https://a.b/genel-bakis", origin: "https://a.b" }, URL,
    ckTema: { kaydet() {} }, ckYogunluk: { sikMi() { throw new Error("x"); }, kaydet() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(PV, ctx);
  const E = ctx.ckModul["palet-veri"].kur({ T: (t) => t, EN: false, ORNEK: false, az: () => true, kapat() {}, metin: String, $: () => null, $$: () => [] }).eylemler();
  assert.equal(E.filter((o) => o.ara).length, 5); assert.equal(E.filter((o) => o.secili).length, 0);
});

/* palet.js çizimi: küçük sahte DOM (gbux11 deseninin kısaltılmışı) */
function dom() {
  const d = { activeElement: null };
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.attrs = {}; this.childNodes = []; this.parentNode = null; this.ls = {}; this._t = ""; this.open = false; this.value = ""; }
    get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = String(v); }
    get className() { return this.attrs.class || ""; } set className(v) { this.attrs.class = String(v); }
    get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
    get firstChild() { return this.childNodes[0] || null; }
    get isConnected() { for (let x = this; x; x = x.parentNode) if (x === d.body) return true; return false; }
    get textContent() { return this._t + this.childNodes.map((c) => c.textContent).join(""); }
    set textContent(v) { this.childNodes = []; this._t = String(v); }
    get classList() { const el = this; return { contains: (c) => el.className.split(/\s+/).includes(c) }; }
    appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
    removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
    setAttribute(k, v) { if (k === "class") this.className = v; else this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); }
    yay(t, ek = {}) { const e = { type: t, target: this, defaultPrevented: false, ...ek }; e.preventDefault = () => { e.defaultPrevented = true; }; e.stopPropagation = () => {};
      for (let x = this; x; x = x.parentNode) (x.ls[t] || []).forEach((f) => f.call(x, e)); return e; }
    focus() { d.activeElement = this; } blur() {}
    contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
    eslesir(sel) { return sel.split(",").some((s) => { s = s.trim(); if (s[0] === ".") return this.classList.contains(s.slice(1)); if (s[0] === "[") return this.hasAttribute(s.slice(1, -1)); return false; }); }
    closest(sel) { for (let x = this; x && x.nodeType === 1; x = x.parentNode) if (x.eslesir(sel)) return x; return null; }
    querySelectorAll(sel) { const l = []; const yuru = (n) => n.childNodes.forEach((c) => { if (c.eslesir(sel)) l.push(c); yuru(c); }); yuru(this); return l; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getClientRects() { return [{}]; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 100, bottom: 100 }; }
    scrollIntoView() {}
    showModal() { this.open = true; }
    close() { this.open = false; this.yay("close"); }
  }
  d.documentElement = new El("html"); d.body = new El("body"); d.documentElement.appendChild(d.body); d.activeElement = d.body;
  d.createElement = (t) => new El(t); d.createElementNS = (ns, t) => new El(t);
  d.querySelectorAll = () => [];
  return { d, El };
}
async function palet({ en = false, birincil = false, tema = "acik", sik = false, ed = null } = {}) {
  const { d, El } = dom();
  d.documentElement.setAttribute("lang", en ? "en" : "tr");
  let bd = null;
  if (birincil) { bd = new El("button"); bd.setAttribute("aria-label", en ? "Generate" : "Oluştur"); d.body.appendChild(bd); }
  d.querySelector = (s) => (s === "main [data-ck-birincil]" ? bd : s.startsWith("#") || s.startsWith(".") ? d.body.querySelector(s) : null);
  const gidilen = [], kayit = [];
  const ctx = { document: d, location: { href: "https://app.socialmediacorner.co" + (en ? "/en/overview" : "/genel-bakis"), origin: "https://app.socialmediacorner.co", hostname: "app.socialmediacorner.co", hash: "", assign: (u) => gidilen.push(u) },
    URL, sessionStorage: { getItem: (k) => (k === "smc-editor" ? ed : null) }, matchMedia: () => ({ matches: true }), performance: { now: () => 1e6 },
    ckTema: { al: () => tema, kaydet: (t) => kayit.push(t) }, ckYogunluk: { sikMi: () => sik, kaydet: (s) => kayit.push(s ? "sik" : "rahat") } };
  ctx.window = ctx;
  ctx.ckModulAl = (ad, v) => { ctx.istenen = ad + " " + v; vm.runInContext(PV, ctx); return Promise.resolve(); };
  vm.createContext(ctx); vm.runInContext(PL, ctx);
  const acan = new El("button"); d.body.appendChild(acan);
  ctx.smcPalet.ac(acan);
  await new Promise((r) => setImmediate(r));
  const dlg = d.body.childNodes.find((c) => c.tagName === "DIALOG"), q = dlg.querySelector(".pal-q");
  const satirlar = () => dlg.querySelectorAll(".pal-o").map((o) => ({ ad: o.querySelector(".pal-ot")._t, cur: o.getAttribute("aria-current"), isaret: o.querySelector(".pal-isaret"), sec: o.getAttribute("aria-selected") === "true",
    grup: o.parentNode.parentNode.querySelector(".pal-h").textContent }));
  const yaz = (s) => { q.value = s; q.yay("input"); };
  return { ctx, d, dlg, q, satirlar, yaz, gidilen, kayit, bd };
}
for (const en of [false, true]) {
  const L = en ? "EN" : "TR", AYAR = en ? /^(Theme|Density):|^Türkçe$/ : /^(Tema|Yoğunluk):|^English$/;
  test(`3 ${L} boş sorgu (birincilli sayfa): ayar satırı yok, eylem ≤ 2, ilk seçili satır "Birincil eyleme git", Sayfalar ikinci grup`, async () => {
    const P = await palet({ en, birincil: true, ed: "1" });
    assert.equal(P.ctx.istenen, "palet-veri.js f11");
    const R = P.satirlar();
    assert.equal(R.filter((r) => AYAR.test(r.ad)).length, 0, "Tema/Yoğunluk/Dil yok");
    const ey = R.filter((r) => r.grup === (en ? "Actions" : "Eylemler")).map((r) => r.ad);
    assert.deepEqual(ey, en ? ["Go to main action", "New Editor project"] : ["Birincil eyleme git", "Yeni Editör projesi"]);
    assert.deepEqual(R.filter((r) => r.sec).map((r) => r.ad), [ey[0]]);
    assert.equal(R[2].grup, en ? "Pages" : "Sayfalar", "Sayfalar'ın ilk satırı 3. sırada (bugün 8.)");
    P.q.yay("keydown", { key: "Enter" });
    assert.deepEqual(P.gidilen, []); assert.equal(P.d.activeElement, P.bd, "Enter birincile götürür, sayfadan çıkarmaz");
  });
  test(`3 ${L} boş sorgu, birincilsiz sayfada Editör bayrağı açık: tek eylem sayfadan çıkarır → ön seçim yok; ↑ son satıra, ↓ ilk satıra`, async () => {
    const P = await palet({ en, ed: "1" });
    const R = P.satirlar();
    assert.equal(R[0].ad, en ? "New Editor project" : "Yeni Editör projesi");
    assert.equal(R.filter((r) => r.sec).length, 0);
    assert.equal(P.q.getAttribute("aria-activedescendant"), null);
    P.q.yay("keydown", { key: "Enter" });
    assert.deepEqual(P.gidilen, [], "Enter sayfadan çıkarmaz");
    P.q.yay("keydown", { key: "ArrowUp" });
    assert.equal(P.satirlar().findIndex((r) => r.sec), R.length - 1);
    P.q.yay("keydown", { key: "ArrowDown" });
    assert.equal(P.satirlar().findIndex((r) => r.sec), 0);
  });
  test(`3 ${L} sorguda ayar satırları bulunur: "${en ? "dark" : "koyu"}" → Tema satırı ilk 3'te; seçili tema ✓ (aria-hidden) + aria-current="true"; Enter kaydeder`, async () => {
    const P = await palet({ en, tema: "koyu", sik: true });
    P.yaz(en ? "dark" : "koyu");
    let R = P.satirlar();
    const i = R.findIndex((r) => r.ad === (en ? "Theme: Dark" : "Tema: Koyu"));
    assert.ok(i >= 0 && i < 3, JSON.stringify(R.map((r) => r.ad)));
    assert.equal(R[i].cur, "true");
    assert.equal(R[i].isaret.textContent, "✓"); assert.equal(R[i].isaret.getAttribute("aria-hidden"), "true");
    P.yaz(en ? "theme" : "tema");
    R = P.satirlar();
    assert.deepEqual(R.map((r) => [r.ad, r.cur]), en ? [["Theme: Light", null], ["Theme: Dark", "true"], ["Theme: System", null]] : [["Tema: Açık", null], ["Tema: Koyu", "true"], ["Tema: Sistem", null]]);
    assert.equal(R[0].sec, true, "sorguda ilk satır seçili (bugünkü gibi)");
    P.yaz(en ? "density" : "yoğunluk");
    assert.deepEqual(P.satirlar().map((r) => [r.ad, r.cur]), en ? [["Density: Comfortable", null], ["Density: Compact", "true"]] : [["Yoğunluk: Rahat", null], ["Yoğunluk: Sık", "true"]]);
    P.yaz(en ? "theme light" : "tema açık");
    P.q.yay("keydown", { key: "Enter" });
    assert.deepEqual(P.kayit, ["acik"]);
  });
}
test("3 palet.js kaynak: ✓ textContent ile, satır içi stil / HTML dizesi yok; ayar satırı yalnız boş sorguda süzülür; CSS .pal-isaret amber değil", () => {
  assert.ok(PL.includes("TUM.forEach(function(o,i){if(bosQ&&o.ara)return;"));
  assert.ok(PL.includes("is.className='pal-isaret';is.setAttribute('aria-hidden','true');is.textContent='✓'"));
  assert.ok(PL.includes("secYap(var_&&!(bosQ&&(GOR[0].grup!=='eylem'||GOR[0].cikar))?0:-1)"));
  assert.ok(!/innerHTML|\.style\.|insertAdjacentHTML/.test(PL));
  assert.ok(SC.includes(".pal-isaret{margin-inline-start:var(--s1b);color:var(--ink2)}"));
});

/* ---------- 4) Teklif al ---------- */
const TK = kes(UH, "function yeniSekme(a){", "\n}\n") + kes(UH, "function teklifKur(){", "\n}\n");
function teklif({ en = false, diyalog = false, acici = true, menude = false } = {}) {
  const ls = {}, d = { addEventListener: (t, f) => { (ls[t] = ls[t] || []).push(f); }, createElement: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } }) };
  const a = { tagName: "A", nodeType: 1, attrs: { href: en ? "https://socialmediacorner.co/en/contact#form" : "https://socialmediacorner.co/iletisim#form", "data-teklif": "top" }, kids: [],
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, appendChild(c) { this.kids.push(c); }, closest() { return this; } };
  const b = { tagName: "BUTTON", nodeType: 1, attrs: { "data-teklif": "limit" }, kids: [], setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, appendChild(c) { this.kids.push(c); }, closest() { return this; } };
  const odak = [], hd = { focus(o) { odak.push(o); } }, hm = { contains: (x) => menude && x === a };
  const cagri = [], acilan = [], zaman = [], window = { open: (...x) => { acilan.push(x); return null; } };
  if (acici) window.smcTeklif = (k, el) => cagri.push([k, el]);
  const ctx = { d, window, setTimeout: (f) => zaman.push(f), T: (tr, e) => (en ? e : tr),
    $: (s) => (s === "#teklif" && diyalog ? {} : s === "#hesap-dugme" ? hd : s === "#hesap-menu" ? hm : null), $$: (s) => (s === "a[data-teklif]" ? [a] : []) };
  vm.runInNewContext(TK + "\nteklifKur();", ctx);
  const tik = (el) => { const e = { target: el, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; (ls.click || []).forEach((f) => f(e)); return e; };
  const bekle = () => { while (zaman.length) zaman.shift()(); };
  return { a, b, tik, cagri, ls, acilan, odak, bekle };
}
for (const en of [false, true]) {
  test(`4 ${en ? "EN" : "TR"} diyalogsuz sayfa (hesap/Planlar/kuyruk/SEO): bağlantı yeni sekmede, rel=noopener, ↗ aria-hidden + sr not; dış adres aynı; tıklama engellenmez`, () => {
    const P = teklif({ en });
    const href = P.a.attrs.href;
    assert.equal(P.a.attrs.target, "_blank"); assert.equal(P.a.attrs.rel, "noopener");
    assert.equal(P.a.kids.length, 2);
    assert.equal(P.a.kids[0].className, "st-dis"); assert.equal(P.a.kids[0].textContent, "↗"); assert.equal(P.a.kids[0].attrs["aria-hidden"], "true");
    assert.equal(P.a.kids[1].className, "sr"); assert.equal(P.a.kids[1].textContent, en ? " (opens in a new tab)" : " (yeni sekmede açılır)");
    const e = P.tik(P.a);
    assert.equal(e.defaultPrevented, false, "varsayılan: yeni sekme"); assert.equal(P.a.attrs.href, href); assert.equal(P.a.kids.length, 2, "ikinci kez eklenmez");
    assert.equal(P.cagri.length, 0, "diyalog yokken açıcı çağrılmaz");
    assert.equal(P.ls.click.length, 1, "tek dinleyici");
  });
}
test("4 Stüdyo (#teklif var): tıklama engellenir, studyo-kabuk.js açıcısı kaynak anahtarıyla çağrılır; bağlantı aynı sekme özniteliksiz kalır; duvar düğmesi de", () => {
  const P = teklif({ diyalog: true });
  assert.equal(P.a.attrs.target, undefined); assert.equal(P.a.kids.length, 0);
  const e = P.tik(P.a);
  assert.equal(e.defaultPrevented, true); assert.deepEqual(P.cagri.map((c) => c[0]), ["top"]);
  P.tik(P.b); assert.deepEqual(P.cagri.map((c) => c[0]), ["top", "limit"]);
});
test("4 Stüdyo ama kabuk henüz yüklenmedi (açıcı yok): o tıklamada yeni sekme (window.open noopener), sayfadan çıkılmaz; bağlantı kalıcı ↗ almaz, kabuk gelince diyalog açar; düğme sessiz", () => {
  const P = teklif({ diyalog: true, acici: false });
  const e = P.tik(P.a);
  assert.equal(e.defaultPrevented, true, "aynı sekmede gidilmez");
  assert.equal(JSON.stringify(P.acilan), JSON.stringify([[P.a.attrs.href, "_blank", "noopener"]]));
  assert.equal(P.a.attrs.target, undefined); assert.equal(P.a.attrs.rel, undefined); assert.equal(P.a.kids.length, 0, "↗ ve not eklenmez");
  const e2 = P.tik(P.b); assert.equal(e2.defaultPrevented, false); assert.equal(P.b.attrs.target, undefined); assert.equal(P.acilan.length, 1);
});
test("4 menüden yeni sekmeye gidince odak hesap düğmesine döner (menü kapandıktan sonra, kaydırmasız); menü dışındaki bağlantı ve diyalog yolu odağa dokunmaz", () => {
  const P = teklif({ menude: true });
  P.tik(P.a); assert.equal(P.odak.length, 0, "eşzamanlı değil"); P.bekle();
  assert.equal(JSON.stringify(P.odak), '[{"preventScroll":true}]');
  P.tik(P.a); P.bekle(); assert.equal(P.odak.length, 2, "ikinci tıklamada da");
  const Q = teklif({}); Q.tik(Q.a); Q.bekle(); assert.equal(Q.odak.length, 0, "menü dışı");
  const R = teklif({ diyalog: true, menude: true }); R.tik(R.a); R.bekle(); assert.equal(R.odak.length, 0, "diyalog açılınca odak diyalogda kalır");
  const U = teklif({ diyalog: true, acici: false, menude: true }); U.tik(U.a); U.bekle(); assert.equal(JSON.stringify(U.odak), '[{"preventScroll":true}]', "erken tık + menü");
});
test("4 kaynak: studyo-kabuk.js'te [data-teklif] belge dinleyicisi yok, açıcı yalnız diyalog kurulunca (ölçüm olayı aynen); ust-hesap.js teklifKur her sayfada; CSS ↗ sağda, amber değil", () => {
  assert.ok(!/addEventListener\('click',function\(e\)\{\s*var b=e\.target\.closest&&e\.target\.closest\('\[data-teklif\]'\)/.test(K));
  const TKUR = kes(K, "function teklifKur(){", "\n}\n");
  assert.ok(TKUR.includes("if(!dlg||!tForm)return;"));
  assert.ok(TKUR.includes("window.smcTeklif=function(k,b){olay('quote_click',KAYNAK[k]||'top');teklifAc(k,b)};"));
  assert.ok(UH.includes("menuKur();teklifKur();studyoBasla();"));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\./.test(TK));
  assert.ok(UH.includes("m.addEventListener('click',function(e){if(e.target.closest('a,button')&&!e.target.closest('[role=\"radiogroup\"]'))setTimeout(function(){ac(false,false)},0)});"), "menü kapanışı odaktan önce sıraya girer");
  assert.ok(SC.includes(".st-menu a .st-dis{margin-inline-start:auto;color:var(--ink2)}"));
});
test("4 yeni sekme notu var olan dizeyle aynı (editor.js yeni_sekme, studyo-blog-yayin.js); yeni görünür metin yok", () => {
  assert.ok(oku("assets/editor.js").includes("yeni_sekme:' (yeni sekmede açılır)'"));
  assert.ok(oku("assets/studyo-blog-yayin.js").includes("T(' (yeni sekmede açılır)',' (opens in a new tab)')"));
  assert.ok(TK.includes("T(' (yeni sekmede açılır)',' (opens in a new tab)')"));
});

/* ---------- 5) ?v ---------- */
test("5 ?v: ust-hesap.js f45 (43), studyo-kabuk.js f66 (20), studyo.css f46 (53); palet.js f27 + palet-veri.js f11 zinciri; eski sürüm yok", () => {
  const V = { "ust-hesap.js": ["f58", 43], "studyo-kabuk.js": ["f80", 20], "studyo.css": ["f62", 53] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of HTML) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  assert.ok(UH.includes("try{p=Y?Y('palet.js','f29'):import('/assets/palet.js?v=f29')}"));
  assert.ok(UH.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f29';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f11';"));
  assert.ok(PL.includes("Y('palet-veri.js','f11')") && PL.includes("ckModulAl('palet.js','f29')"));
  assert.ok(PV.includes("ckModulAl('palet-veri.js','f11')"));
  assert.ok(!/'palet\.js','f2[56]'|palet\.js\?v=f2[56]\b|'palet-veri\.js','f(9|10)'|\]='f(9|10|25|26)'/.test(UH + PL + PV));
});
