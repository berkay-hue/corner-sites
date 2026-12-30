// node --test src/smc-kabuk-gbux11.test.mjs — gbux11 kabuk: komut paleti düzeltmeleri (gbux/YOL.md §1 gbux11; HZ-4.2 + HZ-4.4). Ağ yok.
// 1) Boş sorgu sırası (palet-veri.js GRUP.bos + palet.js ciz): boş sorguda Eylemler → Sayfalar → Buradasınız, ilk seçili satır bir
//    eylem (birincil düğme varsa "Birincil eyleme git"; Enter sayfadan çıkarmaz); sorgu yazılınca bugünkü sıra (Buradasınız eşleşirse
//    önde). vm + küçük sahte DOM.
// 2) Kapat (palet.js + panel.css): arama satırının sağında .st-rail-kapat deseninde 44×44 düğme; tek dokunuşla kapanır ve odak açan
//    öğeye döner; Esc zinciri aynen. Görünürken Tab ve Shift+Tab arama ile Kapat arasında döner; görünmezken ya da veri hatasında
//    bugünkü Tab davranışı. CSS: masaüstünde gizli, ≤560 ve kaba işaretçide görünür; ikon arama ikonu kuralına takılmaz.
// 3) Korunanlar: mobil ray/çekmece açıkken "/" ve Ctrl/⌘K paleti açmaz (#980), Kütüphane "/" araması (defaultPrevented, #981).
// 4) ?v zinciri: palet-veri f9 → palet.js f23 → ust-hesap.js f30 (43 sayfa); panel.css f20 → panel.js f22 (gömülü yedek) → theme.js f22.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const PV = oku("assets/palet-veri.js"), PL = oku("assets/palet.js"), PC = oku("assets/panel.css"), UH = oku("assets/ust-hesap.js");
const PJ = oku("assets/panel.js"), TEMA = oku("assets/theme.js"), TOK = oku("assets/tokens.css");

/* ---------- küçük sahte DOM (yalnız palet.js'in kullandığı kadar) ---------- */
function dom() {
  const d = { activeElement: null };
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.attrs = {}; this.childNodes = []; this.parentNode = null; this.ls = {}; this._t = ""; this.rects = 1; this.open = false; this.value = ""; }
    get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = String(v); }
    get className() { return this.attrs.class || ""; } set className(v) { this.attrs.class = String(v); }
    get hidden() { return "hidden" in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
    get firstChild() { return this.childNodes[0] || null; }
    get children() { return this.childNodes; }
    get isConnected() { for (let x = this; x; x = x.parentNode) if (x === d.body) return true; return false; }
    get textContent() { return this._t + this.childNodes.map((c) => c.textContent).join(""); }
    set textContent(v) { this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; this._t = String(v); }
    get classList() { const el = this; return { contains: (c) => el.className.split(/\s+/).includes(c) }; }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
    removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
    setAttribute(k, v) { if (k === "class") this.className = v; else this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); }
    yay(t, ek = {}) { const e = { type: t, target: this, defaultPrevented: false, ...ek }; e.preventDefault = () => { e.defaultPrevented = true; }; e.stopPropagation = () => {};
      for (let x = this; x; x = x.parentNode) (x.ls[t] || []).forEach((f) => f.call(x, e)); return e; }
    click() { return this.yay("click"); }
    focus() { d.activeElement = this; } blur() { if (d.activeElement === this) d.activeElement = d.body; }
    contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
    eslesir(sel) { return sel.split(",").some((s) => { s = s.trim(); if (s[0] === ".") return this.classList.contains(s.slice(1)); if (s[0] === "[") return this.hasAttribute(s.slice(1, -1)); return false; }); }
    closest(sel) { for (let x = this; x && x.nodeType === 1; x = x.parentNode) if (x.eslesir(sel)) return x; return null; }
    querySelectorAll(sel) { const l = []; const yuru = (n) => n.childNodes.forEach((c) => { if (c.eslesir(sel)) l.push(c); yuru(c); }); yuru(this); return l; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getClientRects() { return this.rects ? [{}] : []; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 100, bottom: 100 }; }
    scrollIntoView() {}
    showModal() { this.open = true; }
    close() { this.open = false; this.yay("close"); }
  }
  d.documentElement = new El("html"); d.body = new El("body"); d.documentElement.appendChild(d.body); d.activeElement = d.body;
  d.createElement = (t) => new El(t); d.createElementNS = (ns, t) => new El(t);
  d.querySelector = (s) => (s.startsWith("#") || s.startsWith(".") ? d.body.querySelector(s) : null);
  d.querySelectorAll = () => [];
  return { d, El };
}
async function paletKur({ en = false, yol = en ? "/en/overview" : "/genel-bakis", veriHata = false, birincil = false } = {}) {
  const { d, El } = dom();
  let bd = null;
  if (birincil) { /* main [data-ck-birincil] — sahte DOM seçici desteklemediği için doğrudan verilir */
    bd = new El("button"); bd.setAttribute("aria-label", en ? "Generate" : "Oluştur"); bd.setAttribute("data-ck-birincil", ""); d.body.appendChild(bd);
    const qs = d.querySelector; d.querySelector = (s) => (s === "main [data-ck-birincil]" ? bd : qs(s));
  }
  const tema = [];
  d.documentElement.setAttribute("lang", en ? "en" : "tr");
  const gidilen = [];
  const location = { href: "https://app.socialmediacorner.co" + yol, origin: "https://app.socialmediacorner.co", hostname: "app.socialmediacorner.co", hash: "", assign: (u) => gidilen.push(u) };
  /* kbtakip: palet.js açılıştan sonraki 400 ms'deki işaretçi tıklamasını yok sayar (çift tık); burada her okuma 1 sn ilerler: dokunuşlar insan hızında */
  const saat = { t: 0 };
  const ctx = { document: d, location, URL, sessionStorage: { getItem: () => null }, matchMedia: () => ({ matches: true }), ckTema: { kaydet: (t) => tema.push(t) },
    performance: { now: () => (saat.t += 1000) } };
  ctx.window = ctx;
  ctx.ckModulAl = (ad, v) => { ctx.istenen = [ad, v]; if (veriHata) return Promise.reject(new Error("module_load")); vm.runInContext(PV, ctx); return Promise.resolve(); };
  vm.createContext(ctx);
  vm.runInContext(PL, ctx);
  const acan = new El("button"); acan.id = "hesap-dugme"; d.body.appendChild(acan);
  ctx.smcPalet.ac(acan);
  await new Promise((r) => setImmediate(r));
  const dlg = d.body.childNodes.find((c) => c.tagName === "DIALOG");
  const q = dlg.querySelector(".pal-q"), kb = dlg.querySelector(".pal-kapat");
  const gruplar = () => dlg.querySelectorAll(".pal-g").map((g) => g.querySelector(".pal-h").textContent);
  const secili = () => { const o = dlg.querySelectorAll(".pal-o").find((x) => x.getAttribute("aria-selected") === "true"); return o && { ad: o.querySelector(".pal-ot").textContent, grup: o.parentNode.parentNode.querySelector(".pal-h").textContent }; };
  const yaz = (s) => { q.value = s; q.yay("input"); };
  return { ctx, d, dlg, q, kb, acan, bd, tema, gidilen, gruplar, secili, yaz };
}

/* ---------- 1) boş sorgu sırası ---------- */
test("PV: GRUP.sira bugünkü (sorgulu) sıra, GRUP.bos boş sorgu sırası — Eylemler önde, Buradasınız en sonda", () => {
  const ctx = { window: null, sessionStorage: { getItem: () => null }, location: { href: "https://a.b/genel-bakis", origin: "https://a.b" }, URL };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(PV, ctx);
  const V = ctx.ckModul["palet-veri"].kur({ T: (t) => t, EN: false, ORNEK: false, az: () => true, kapat() {}, metin: String, $: () => null, $$: () => [] });
  assert.deepEqual(Object.fromEntries(Object.entries(V.GRUP).map(([k, g]) => [k, [g.sira, g.bos]])), { burada: [0, 2], sayfa: [1, 1], eylem: [2, 0] });
});

test("PV: \"Yeni Editör projesi\" sayfadan çıkaracaksa eylemlerin sonunda (Dil'den sonra), Editör listesinde (#ed-yeni) birincilden hemen sonra", () => {
  const kur = (edYeni) => {
    const ctx = { window: null, sessionStorage: { getItem: (k) => (k === "smc-editor" ? "1" : null) }, location: { href: "https://a.b/kutuphane", origin: "https://a.b", assign() {} }, URL,
      ckTema: { kaydet() {} } };
    ctx.window = ctx; vm.createContext(ctx); vm.runInContext(PV, ctx);
    const dl = { href: "https://a.b/en/library", textContent: "English", getAttribute: (k) => (k === "lang" ? "en" : null) };
    const $ = (s) => (s === "#ed-yeni" ? edYeni : s === "#hesap-menu a[hreflang]" ? dl : null);
    return ctx.ckModul["palet-veri"].kur({ T: (t) => t, EN: false, ORNEK: false, az: () => true, kapat() {}, metin: (x) => String(x == null ? "" : x).trim(), $, $$: () => [] }).eylemler().map((o) => String(o.ad)).slice();
  };
  const disari = kur(null);
  assert.equal(disari[0], "Tema: Açık", "boş sorguda ilk eylem sayfadan çıkarmaz");
  assert.deepEqual([...disari.slice(-2)], ["English", "Yeni Editör projesi"]);
  const yerinde = kur({ getClientRects: () => [1], getAttribute: () => null, disabled: false, click() {} });
  assert.equal(yerinde[0], "Yeni Editör projesi", "Editör listesinde düğme yerinde çalışır, önde kalır");
  assert.equal(yerinde.at(-1), "English");
});

for (const en of [false, true]) {
  const L = en ? "EN" : "TR";
  /* kaux6 (OZ-4/UX-8): boş sorguda Tema/Yoğunluk/Dil listelenmez; birincil düğme yoksa eylem satırı kalmaz ve ilk satır sayfadan
     çıkardığı için ön seçim yapılmaz: Enter sayfadan çıkarmaz, tema değiştirmez (gbux11 kuralının özü korunur) */
  test(`${L} boş sorgu: gruplar Sayfalar → Buradasınız (ayar satırları yok); birincil yoksa ön seçim yok, Enter sayfadan çıkarmaz`, async () => {
    const P = await paletKur({ en });
    assert.equal(P.ctx.istenen.join(" "), "palet-veri.js f11");
    assert.deepEqual(P.gruplar(), en ? ["Pages", "You are here"] : ["Sayfalar", "Buradasınız"]);
    assert.equal(P.secili(), undefined);
    assert.equal(P.q.getAttribute("aria-activedescendant"), null);
    const e = P.q.yay("keydown", { key: "Enter" });
    assert.ok(e.defaultPrevented);
    assert.deepEqual(P.gidilen, [], "Enter boşta sayfadan çıkarmaz");
    assert.deepEqual(P.tema, []);
    assert.equal(P.dlg.open, true);
    P.q.yay("keydown", { key: "ArrowDown" });
    assert.equal(P.secili().grup, en ? "Pages" : "Sayfalar", "↓ ilk satıra gider");
    P.q.yay("keydown", { key: "Escape" });
    assert.equal(P.d.activeElement, P.acan, "odak açan öğeye döner");
  });

  test(`${L} boş sorgu, birincil düğmeli sayfa: ilk seçili satır "Birincil eyleme git", Enter odağı birincile taşır`, async () => {
    const P = await paletKur({ en, birincil: true });
    assert.deepEqual(P.secili(), en ? { ad: "Go to main action", grup: "Actions" } : { ad: "Birincil eyleme git", grup: "Eylemler" });
    P.q.yay("keydown", { key: "Enter" });
    assert.equal(P.dlg.open, false);
    assert.equal(P.d.activeElement, P.bd, "odak birincil düğmede, açan öğeye geri alınmaz");
    assert.deepEqual(P.gidilen, []);
    assert.deepEqual(P.tema, []);
  });

  test(`${L} sorgu yazılınca bugünkü sıra: Buradasınız eşleşirse önde; yalnız boşluk boş sorgu sayılır`, async () => {
    const P = await paletKur({ en });
    P.yaz(en ? "o" : "ge");
    const g = P.gruplar();
    assert.equal(g[0], en ? "You are here" : "Buradasınız");
    assert.ok(g.length >= 2, JSON.stringify(g));
    assert.equal(P.secili().ad, en ? "Overview" : "Genel bakış");
    P.yaz("   ");
    assert.equal(P.gruplar().at(-1), en ? "You are here" : "Buradasınız");
    P.yaz("");
    assert.equal(P.secili(), undefined, "kaux6: birincil yoksa boş sorguda ön seçim yok");
  });
}

test("Buradasınız satırı olmayan sayfada da boş sorguda ilk grup Eylemler (Planlar yedek listesi; kaux6: birincil eylem, ayar satırı yok)", async () => {
  const P = await paletKur({ yol: "/fiyatlar", birincil: true });
  assert.deepEqual(P.gruplar(), ["Eylemler", "Sayfalar"]);
  assert.deepEqual(P.secili(), { ad: "Birincil eyleme git", grup: "Eylemler" });
});

/* ---------- 2) Kapat ---------- */
for (const en of [false, true]) {
  test(`${en ? "EN" : "TR"} Kapat: arama satırının sağında, st-rail-kapat deseni, ikon gizli; tek dokunuşla kapanır, odak açan öğeye döner`, async () => {
    const P = await paletKur({ en });
    const ara = P.q.parentNode;
    assert.equal(ara.className, "pal-ara");
    assert.equal(P.kb.parentNode, ara);
    assert.deepEqual(ara.childNodes.map((c) => c.tagName + "." + c.className), ["SVG.ikon pal-ik", "INPUT.pal-q", "BUTTON.st-rail-kapat pal-kapat"]);
    assert.equal(P.kb.type, "button");
    assert.equal(P.kb.getAttribute("aria-label"), en ? "Close command palette" : "Komut paletini kapat");
    const svg = P.kb.firstChild;
    assert.equal(svg.getAttribute("aria-hidden"), "true"); assert.equal(svg.getAttribute("focusable"), "false"); assert.equal(svg.className, "ikon");
    assert.equal(svg.firstChild.getAttribute("d"), "M6 6l12 12M18 6 6 18", "Menü çekmecesiyle aynı ×");
    assert.equal(P.kb.textContent, "", "görünür metin yok, ad aria-label'da");
    assert.equal(P.d.activeElement, P.q);
    P.kb.click();
    assert.equal(P.dlg.open, false);
    assert.equal(P.d.activeElement, P.acan, "odak açan öğeye (hesap düğmesi) döner");
    assert.deepEqual(P.gidilen, []);
  });
}

test("Esc zinciri aynen: aramada Esc kapatır, olayı durdurur, odak açan öğeye; Kapat odaktayken dialog cancel da kapatır", async () => {
  const P = await paletKur();
  const e = P.q.yay("keydown", { key: "Escape" });
  assert.ok(e.defaultPrevented);
  assert.equal(P.dlg.open, false);
  assert.equal(P.d.activeElement, P.acan);
  P.ctx.smcPalet.ac(P.acan);
  P.kb.focus();
  const c = P.dlg.yay("cancel");
  assert.ok(c.defaultPrevented); assert.equal(P.dlg.open, false); assert.equal(P.d.activeElement, P.acan);
});

test("Tab: Kapat görünürken aramadan Kapat'a (varsayılan), Kapat'tan aramaya döner; Shift+Tab aramadan Kapat'a; Kapat gizliyken bugünkü tuzak", async () => {
  const P = await paletKur();
  P.kb.rects = 1;
  assert.equal(P.q.yay("keydown", { key: "Tab" }).defaultPrevented, false, "Tab Kapat'a gider");
  P.q.focus();
  assert.equal(P.q.yay("keydown", { key: "Tab", shiftKey: true }).defaultPrevented, true);
  assert.equal(P.d.activeElement, P.kb, "Shift+Tab aramadan Kapat'a (iki öğeli döngü)");
  P.kb.focus();
  const t = P.kb.yay("keydown", { key: "Tab" });
  assert.equal(t.defaultPrevented, true); assert.equal(P.d.activeElement, P.q, "Kapat'tan Tab aramaya döner");
  P.kb.focus();
  assert.equal(P.kb.yay("keydown", { key: "Tab", shiftKey: true }).defaultPrevented, false, "Shift+Tab doğal sırayla aramaya");
  P.kb.rects = 0;
  P.q.focus();
  assert.equal(P.q.yay("keydown", { key: "Tab" }).defaultPrevented, true, "masaüstünde (Kapat gizli) Tab aramada kalır");
  assert.equal(P.q.yay("keydown", { key: "Tab", shiftKey: true }).defaultPrevented, true, "masaüstünde Shift+Tab da aramada kalır");
  assert.equal(P.d.activeElement, P.q);
});

test("veri yüklenemezse Tab bugünkü gibi Yeniden dene yoluna serbest; Kapat yine kapatır", async () => {
  const P = await paletKur({ veriHata: true });
  P.kb.rects = 1;
  assert.equal(P.q.yay("keydown", { key: "Tab" }).defaultPrevented, false);
  assert.equal(P.kb.yay("keydown", { key: "Tab" }).defaultPrevented, false, "hata kipinde Kapat'tan sonra Yeniden dene");
  P.kb.click(); assert.equal(P.dlg.open, false);
});

test("panel.css: Kapat masaüstünde gizli, ≤560 ve kaba işaretçide görünür; ikon arama ikonu kuralına takılmaz; 44×44 belirteçten", () => {
  assert.ok(PC.includes(".pal-kapat{display:none}"));
  assert.ok(PC.includes("@media (max-width:560px),(pointer:coarse){.pal-ara{padding-inline-end:var(--s2)}.pal-kapat{display:inline-grid}}"));
  assert.ok(PC.indexOf(".pal-kapat{display:none}") > PC.indexOf(".st-rail-kapat{display:inline-grid"), "gizleme st-rail-kapat tabanından sonra (aynı özgüllük)");
  assert.ok(PC.includes(".pal-ara .pal-ik{flex:none;width:var(--ikon-s);height:var(--ikon-s);color:var(--ink3)}"));
  assert.ok(!PC.includes(".pal-ara .ikon{"), "× ikonu küçülüp soluklaşmaz");
  assert.ok(PC.includes(".st-rail-kapat{width:var(--kb-kontrol,var(--dokunma));height:var(--kb-kontrol,var(--dokunma));"));
  assert.ok(TOK.includes("@media (pointer:coarse){:root{--kb-satir:44px;--kb-kontrol:44px}}"));
  assert.match(TOK, /@media \(max-width:860px\)\{:root\{[^}]*--kb-kontrol:44px/);
  assert.ok(!/style=|\.style\.|innerHTML/.test(PL.slice(PL.indexOf("gbux11 (HZ-4.4)"), PL.indexOf("ara.appendChild(ik)"))), "satır içi stil / HTML dizesi yok");
});

/* ---------- 3) korunanlar ---------- */
test("ust-hesap.js: açık modal (mobil ray, çekmece) varken \"/\" ve Ctrl/⌘K açmaz (#980); defaultPrevented (Kütüphane \"/\") dokunulmaz (#981)", () => {
  const k = UH.slice(UH.indexOf("d.addEventListener('keydown',function(e){\n  if(e.defaultPrevented"), UH.indexOf("if(window.requestIdleCallback)window.requestIdleCallback(paletOnceAl"));
  assert.ok(k.includes("if(e.defaultPrevented||e.isComposing||e.keyCode===229)return;"));
  assert.ok(k.includes("if(d.querySelector('dialog[open],[aria-modal=\"true\"]'))return;"));
  assert.ok(k.includes("if(P&&P.acikMi()){if(cmd){e.preventDefault();P.kapat()}return}"));
});

/* ---------- 4) ?v ---------- */
test("?v zinciri: palet-veri f11 → palet.js f27 → ust-hesap.js f45 (kaux6); panel.css f20 → panel.js f22 → theme.js f22; eski sürüm yok", () => {
  assert.ok(PV.includes("ckModulAl('palet-veri.js','f11')"));
  assert.ok(PL.includes("Y('palet-veri.js','f11')") && PL.includes("ckModulAl('palet.js','f29')") && PL.includes("ckModulAl('palet-veri.js','f11')"));
  assert.ok(UH.includes("Y('palet.js','f29'):import('/assets/palet.js?v=f29')"));
  assert.ok(UH.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f29';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f11';"));
  assert.ok(!/'palet\.js','f2[12]'|palet\.js\?v=f2[12]\b|'palet-veri\.js'\]='f[78]'/.test(UH + PL));
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "panel.css": "f22", "panel.js": "f30", "theme.js": "f30", "ust-hesap.js": "f57" }, say = {};
  /* kabukek1: eşlik geri geldi — panel.js'teki panel.css yedeği ve theme.js'teki panel.js yedeği HTML'lerin bağladığı sürümle aynı */
  assert.deepEqual(PJ.match(/\/assets\/panel\.css\?v=[a-z0-9]+/g), ["/assets/panel.css?v=" + V["panel.css"]]);
  assert.deepEqual(TEMA.match(/\/assets\/panel\.js\?v=[a-z0-9]+/g), ["/assets/panel.js?v=" + V["panel.js"]]);
  for (const p of html) {
    const h = oku(p);
    for (const [f, v] of Object.entries(V)) {
      const m = h.match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || [];
      if (!m.length) continue;
      assert.deepEqual(m, [`/assets/${f}?v=${v}`], p + " " + f);
      say[f] = (say[f] || 0) + 1;
    }
  }
  assert.deepEqual(say, { "panel.css": 59, "panel.js": 59, "theme.js": 59, "ust-hesap.js": 43 });
  assert.ok(html.includes("genel-bakis.html") && html.includes("en/overview.html"));
});
