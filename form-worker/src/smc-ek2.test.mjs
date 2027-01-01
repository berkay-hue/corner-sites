// node --test src/smc-ek2.test.mjs — ek2 (küçük artıklar; yeni dize yok). Ağ yok, sahte DOM.
// 1) SEO analizi tek amber: davranış testi seo-analiz-istemci.test.mjs "ek2 tek amber" (panel.js smcBirincil aynı sahte DOM'da). Burada kaynak sözleşmesi.
// 2) Otomatik blog: ≤768 px'te site kartının eylem satırındaki düğmeler metninden dar küçülmez (390'da TR "Doğruladım, devam ettir" kenara
//    dayanıyordu); sığmazsa satır kırılır. Düğme 44 px, iç boşluk --s2b; masaüstünde satır tek (nowrap) aynen.
// 3) Komut paleti: satırlar var ama seçili satır yoksa (birincilsiz sayfada boş palet: Enter bir şey yapmaz) alttaki klavye ipucu gizli; ↓/↑ ya da
//    fareyle seçim olunca ve sorgu yazılınca görünür; birincilli sayfada ve "Eşleşen sonuç yok"ta eskisi gibi görünür. İpucu metni aynen.
// 4) Dizeler bayt bayt aynı (bu turda değişen JS dosyalarında T/L çiftlerinin özeti tabanla aynı; değişmeyen cms.js sabitlenmez — ileride onaylı metin değişikliği ek2 testini düşürmesin); ?v: seo-analiz.js f25, studyo-blog.css f56, palet.js f29 (ust-hesap.js yükler),
//    ust-hesap.js f53 (43 HTML); eski sürüm hiçbir HTML'de ve yükleyicide yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), PV = oku("assets/palet-veri.js"), PL = oku("assets/palet.js"), SJ = oku("assets/seo-analiz.js"), SB = oku("assets/studyo-blog.css"), CJ = oku("assets/cms.js"), PCSS = oku("assets/panel.css");
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");

/* ---------- 1) SEO analizi ---------- */
test("1 SEO kaynak: form düğmesi ikincilken btn-ink de alır (panel.js aday saymaz; Blog/LinkedIn .st-uret.btn-ink kalıbı); karar goster()'de tek yerde; satır içi stil yok", () => {
  assert.ok(SJ.includes("function goster(k){yuk.hidden=k!=='yuk';hata.hidden=k!=='hata';sonuc.hidden=k!=='sonuc';\n  var ik=k==='sonuc'||(k==='hata'&&!!hata.querySelector('[data-birincil]'));btn.classList.toggle('sa-uret-ikincil',ik);btn.classList.toggle('btn-ink',ik)}"));
  assert.equal((SJ.replace(/\/\*[\s\S]*?\*\//g, "").match(/btn-ink/g) || []).length, 1, "btn-ink kodda yalnız goster()'de");
  const PJ = oku("assets/panel.js");
  assert.ok(PJ.includes("var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type=\"submit\"]','[data-birincil-yedek]'];"), "panel.js değişmedi (PJ kurulmadı)");
  assert.ok(PCSS.includes(".btn-ana:not([data-ck-birincil]),.btn-ink:not([data-ck-birincil]),.btn-cizgi{background:transparent;border-color:var(--line);color:var(--ink)}"));
  assert.doesNotMatch(SJ, /innerHTML|insertAdjacentHTML|style=/);
});

/* ---------- 2) Otomatik blog eylem satırı ---------- */
test("2 CSS: ≤768'de eylem satırı sığmazsa kırılır, düğme metninden dar küçülmez (min-width:0 yok); 44 px ve --s2b aynen; masaüstü tek satır; ≤360 kopyası kalktı", () => {
  /* tas2-otoblog: bloğun ilk satırı (.ekran-bas boşluğu) kalktı; blok kuralın kendisinden bulunur */
  const i = SB.lastIndexOf("@media (max-width:768px){\n", SB.indexOf("  .bo-sayfa .cms-site>.eylemler .btn{min-height:44px")), j = SB.indexOf("\n}\n", i);
  const b768 = SB.slice(i, j);
  assert.ok(b768.includes("  .bo-sayfa .cms-site>.eylemler .btn{min-height:44px;flex:1 1 auto;justify-content:center}"));
  assert.ok(b768.includes("  .bo-sayfa .cms-site>.eylemler>.btn{padding-inline:var(--s2b)}"));
  assert.doesNotMatch(SB, /\.cms-site>\.eylemler>\.btn\{min-width:0/);
  const k = SB.indexOf("@media (max-width:768px){\n  .bo-sayfa .cms-site>.eylemler{flex-wrap:wrap}\n  .bo-sayfa .cms-site>.eylemler>.btn{min-width:auto}\n}");
  assert.ok(k > j, "kırılma kuralı 768 bloğundan sonra (aynı özgüllükte sonra gelen kazanır)");
  assert.equal((SB.match(/\.bo-sayfa \.cms-site>\.eylemler\{flex-wrap:wrap\}/g) || []).length, 1, "≤360 kopyası yok");
  assert.ok(SB.includes("\n.bo-sayfa .cms-site>.eylemler{flex-wrap:nowrap;"), "masaüstünde tek satır");
  assert.doesNotMatch(SB.slice(k - 600, k + 200), /!important|--accent/);
  /* düğme ve sırası aynen */
  assert.ok(CJ.includes("if(sr0&&sr0.kod==='eposta'){var eb=el('button','btn btn-cizgi btn-kucuk',L('Doğruladım, devam ettir','I’ve verified, resume'),{type:'button','data-eylem':'devam'});"));
});

/* ---------- 3) palet ---------- */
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
const ip = (P) => P.dlg.querySelector(".pal-ipucu");
for (const en of [false, true]) {
  const L = en ? "EN" : "TR";
  test(`3 ${L} birincilsiz sayfa, boş palet: seçili satır yok → klavye ipucu gizli; ↓ ile seçilince görünür; sorgu yazılınca görünür, silinince yine gizli`, async () => {
    const P = await palet({ en, ed: "1" });
    assert.equal(P.satirlar().filter((r) => r.sec).length, 0);
    assert.equal(ip(P).hidden, true, "ön seçim yokken ipucu gizli");
    assert.equal(ip(P).textContent, en ? "↑↓ move · Enter open · Esc close" : "↑↓ seç · Enter aç · Esc kapat", "metin aynen");
    assert.equal(ip(P).getAttribute("aria-hidden"), "true");
    P.q.yay("keydown", { key: "ArrowDown" });
    assert.equal(P.satirlar().findIndex((r) => r.sec), 0); assert.equal(ip(P).hidden, false, "seçim olunca görünür");
    P.yaz(en ? "over" : "genel");
    assert.ok(P.satirlar()[0].sec); assert.equal(ip(P).hidden, false, "sorguda ilk satır seçili, ipucu görünür");
    P.yaz("");
    assert.equal(P.satirlar().filter((r) => r.sec).length, 0); assert.equal(ip(P).hidden, true, "boş sorguya dönünce yine gizli");
    P.yaz("zzzqqq");
    assert.equal(P.satirlar().length, 0); assert.equal(ip(P).hidden, false, "eşleşme yokken eskisi gibi");
  });
  test(`3 ${L} birincilli sayfa: boş palette ilk satır seçili, ipucu görünür (eskisi gibi)`, async () => {
    const P = await palet({ en, birincil: true, ed: "1" });
    assert.ok(P.satirlar()[0].sec); assert.equal(ip(P).hidden, false);
  });
  test(`3 ${L} fareyle satır seçilince (birincilsiz) ipucu görünür`, async () => {
    const P = await palet({ en });
    assert.equal(ip(P).hidden, true);
    const o = P.dlg.querySelectorAll(".pal-o")[1];
    P.dlg.querySelector(".pal-ls").ls.mousemove[0].call(null, { target: o });
    assert.equal(P.satirlar().findIndex((r) => r.sec), 1); assert.equal(ip(P).hidden, false);
  });
}
test("3 palet.js kaynak: ipucu yalnız hidden ile (satır içi stil yok), karar secYap'ta tek yerde; ipucu metni ve panel.css kuralları aynen", () => {
  assert.ok(PL.includes("  if(ip)ip.hidden=GOR.length>0&&i<0;\n}"));
  assert.ok(PL.includes("ip=d.createElement('p');ip.className='pal-ipucu';ip.setAttribute('aria-hidden','true');ip.textContent=T('↑↓ seç · Enter aç · Esc kapat','↑↓ move · Enter open · Esc close');"));
  assert.doesNotMatch(PL, /\.style\.|innerHTML|style=/);
  assert.ok(PCSS.includes(".pal-ipucu{flex:none;margin:0;padding:var(--s2) var(--s4);border-top:1px solid var(--line);color:var(--ink3);font:var(--t-12)}"), "display kuralı yok: hidden çalışır");
});

/* ---------- 4) dizeler + ?v ---------- */
test("4 dizeler bayt bayt aynı: bu turda değişen seo-analiz.js / palet.js / ust-hesap.js T/L çiftlerinin özeti tabanla (origin/main 3d998ddb) aynı", () => {
  const DZ = (s) => [...s.matchAll(/\b[TL]\('((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1] + "\u0001" + m[2]);
  const h = (s) => { const l = DZ(s); return [l.length, crypto.createHash("sha256").update(l.join("\u0002")).digest("hex").slice(0, 16)]; };
  // dalga1d: seo-analiz.js (7) ve ust-hesap.js (1) özetleri yalnız TR dizelerinde "tekrar dene" → "yeniden dene" için yenilendi (EN eşleri ve çift sayısı aynı)
  assert.deepEqual(h(SJ), [103, "c34dd2964a8c2083"]);
  assert.deepEqual(h(PL), [6, "1c6a01c7df8c1502"]);
  assert.deepEqual(h(UH), [18, "4d08c3f585b0d338"]);
});
test("4 ?v: seo-analiz.js f27 (2), studyo-blog.css f56 (4), ust-hesap.js f58 (43); palet.js f29 ust-hesap.js'te (import + MOD_V + başlık notları); eski sürüm yok", () => {
  const V = { "seo-analiz.js": ["f27", "f26", 2], "studyo-blog.css": ["f58", "f57", 4], "ust-hesap.js": ["f59", "f58", 45] }, say = {};
  for (const p of HTML) {
    const h = oku(p);
    for (const [f, [yeni, eski]] of Object.entries(V)) {
      const e = f.replace(/\./g, "\\.");
      assert.equal((h.match(new RegExp(`/assets/${e}\\?v=${eski}"`, "g")) || []).length, 0, p + " " + f);
      assert.equal((h.match(new RegExp(`/assets/${e}\\?v=`, "g")) || []).length, (h.match(new RegExp(`/assets/${e}\\?v=${yeni}"`, "g")) || []).length, p + " " + f + " tek sürüm");
      say[f] = (say[f] || 0) + (h.match(new RegExp(`/assets/${e}\\?v=${yeni}"`, "g")) || []).length;
    }
  }
  assert.deepEqual(Object.values(V).map((x) => x[2]), Object.keys(V).map((f) => say[f]));
  for (const p of ["seo-analizi.html", "en/seo-analysis.html"]) assert.ok(oku(p).includes('<script src="/assets/seo-analiz.js?v=f27" defer></script>'), p);
  assert.ok(UH.includes("try{p=Y?Y('palet.js','f30'):import('/assets/palet.js?v=f30')}"));
  assert.ok(UH.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f30';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f12';"));
  assert.ok(UH.includes("ckModulAl('palet.js','f30')") && PL.includes("ckModulAl('palet.js','f30')") && PL.includes("Y('palet-veri.js','f12')"));
  assert.doesNotMatch(UH + PL, /'palet\.js','f2[78]'|palet\.js\?v=f2[78]|MOD_V\['palet\.js'\]='f2[78]'/);
  const PIN = readFileSync(new URL("./studyo-deneme-kilit.test.mjs", import.meta.url), "utf8");
  assert.match(PIN, /"ust-hesap\.js": "f59"/); assert.match(PIN, /"seo-analiz\.js": "f27"/); assert.match(PIN, /"studyo-blog\.css": "f58"/);
  assert.match(readFileSync(new URL("./hak-yonetici-istemci.test.mjs", import.meta.url), "utf8"), /"ust-hesap\.js": \["f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", /);
});
