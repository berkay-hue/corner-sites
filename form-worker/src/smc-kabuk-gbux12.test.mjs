// node --test src/smc-kabuk-gbux12.test.mjs — gbux12 kabuk: üst çubukta "Ara" düğmesi ve kbd (gbux/YOL.md §1 gbux12; HZ-4.1). Ağ yok.
// 1) HTML: raylı 41 sayfanın .st-ust-orta'sında ray düğmesinden hemen sonra kitin .ck-ara düğmesi (BL §2): ikon + "Sayfa ya da araç ara"
//    (EN "Search pages or tools") + <kbd>/</kbd>, aria-keyshortcuts="/", aria-haspopup="dialog", ad aria-label'da (görünür metinle aynı).
//    Kütüphane ve İçerik geçmişi (TR + EN): "/" sayfa araması (#981, igux8) olduğu için kbd ve kısayol Ctrl/⌘K (data-kisayol="k").
//    Raysız sayfalarda düğme yok.
// 2) Genel bakış (TR + EN): "Oluştur" başlığının sağında arama ikonu + "Tüm araçlar <kbd>/</kbd>" (btn-metin, data-palet; ikon dokunmatikte
//    kbd gizliyken düğme olduğunu gösterir) — tek amber değişmez.
// 3) ust-hesap.js (vm): değeri boş data-palet taşıyan <button> tıklaması belge düzeyinde paleti açar; açan öğe düğmenin kendisi (menü
//    satırında hesap düğmesi); AI Video renk çipleri (data-palet="a"), düğme olmayan data-palet="" ve defaultPrevented tıklama açmaz.
//    Kütüphane kbd'si Mac'te ⌘K, ötekinde Ctrl K; yazılınca data-kisayol-hazir (o zamana dek kbd görünmez).
//    "/" metin alanında, açık modalda (#980) ve defaultPrevented'da (#981) tetiklenmez; gövdede açar.
// 4) CSS: studyo.css .st-ara (≤560 ve 561–860'ta orta alan dar ise yalnız ikon, --kb-kontrol kare, sağa yaslı; orta alan ikondan dar
//    olmaz, ≤560 tam ikon genişliği (hap 320/414'te en çok iki satır); editörde proje açıkken <600 gizli; kbd ince işaretçide, Kütüphane
//    kbd'si JS yazana dek gizli; dokunmatik :hover zemini kitin zemini), smc-hesap.css .gb-olustur-bas.
// 5) ?v: ust-hesap.js f34 (43 sayfa), studyo.css f42 (53), smc-hesap.css f59 (12); eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const UH = oku("assets/ust-hesap.js"), SC = oku("assets/studyo.css"), SH = oku("assets/smc-hesap.css");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = son ? k.indexOf(son, i) : k.length; assert.ok(i > 0 && j > i, bas); return k.slice(i, j); };
const html = [];
const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
gez("");
const rayli = html.filter((p) => oku(p).includes('<div class="st-ust-orta">'));
const IK = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';

/* ---------- 1) üst çubuk HTML ---------- */
/* "/" sayfa araması olan sayfalar: Kütüphane (varlik-sayfa.js, #981) ve İçerik geçmişi (smc-hesap.js igux8) — Ara düğmesi Ctrl/⌘K bildirir */
const SAYFA_ARA = ["kutuphane.html", "en/library.html", "hesap/gecmis.html", "en/hesap/history.html"];
test("raylı 41 sayfa: .st-ust-orta = ray düğmesi + Ara (kit .ck-ara); TR/EN ad, kbd /, aria-keyshortcuts /, aria-haspopup dialog", () => {
  assert.equal(rayli.length, 41);
  for (const p of rayli) {
    const h = oku(p), en = p.startsWith("en/"), kut = SAYFA_ARA.includes(p);
    const ad = en ? "Search pages or tools" : "Sayfa ya da araç ara";
    const b = `<button type="button" class="ck-ara st-ara" data-palet aria-haspopup="dialog" aria-keyshortcuts="${kut ? "Control+K" : "/"}"${kut ? ' data-kisayol="k"' : ""} aria-label="${ad}">${IK}<span class="ck-ara__metin">${ad}</span><kbd class="ck-kbd" aria-hidden="true">${kut ? "Ctrl K" : "/"}</kbd></button>`;
    const orta = kes(h, '<div class="st-ust-orta">\n', '  <div class="st-ust-sag">').slice('<div class="st-ust-orta">\n'.length);
    const satir = orta.split("\n").filter(Boolean);
    assert.equal(satir.length, 3, p);
    assert.match(satir[0], /^    <button type="button" class="pn-menu" id="pn-menu" aria-controls="st-rail"/, p);
    assert.equal(satir[1], "    " + b, p);
    assert.equal(satir[2], "  </div>", p);
    assert.equal((h.match(/class="ck-ara st-ara"/g) || []).length, 1, p);
    assert.ok(!/style=/.test(satir[1]), p);
  }
});

test("raysız sayfalar (fiyatlar, giriş/kayıt, yasal, 404) Ara düğmesi taşımaz", () => {
  const raysiz = html.filter((p) => !rayli.includes(p));
  assert.ok(raysiz.includes("fiyatlar.html") && raysiz.includes("en/pricing.html") && raysiz.includes("hesap/giris.html"));
  for (const p of raysiz) assert.ok(!oku(p).includes("st-ara"), p);
});

/* ---------- 2) Genel bakış ızgara başlığı ---------- */
for (const [p, bas, ad] of [["genel-bakis.html", "Oluştur", "Tüm araçlar"], ["en/overview.html", "Create", "All tools"]]) {
  test(`${p}: "${bas}" başlığının sağında arama ikonu + "${ad} /" (btn-metin, data-palet); başlık ve ızgara yerinde; tek amber`, () => {
    const h = oku(p);
    assert.ok(h.includes(`      <section class="gb-olustur" id="olustur" aria-labelledby="gb-h-olustur">\n        <div class="gb-olustur-bas"><h2 class="ck-kart__baslik" id="gb-h-olustur">${bas}</h2><button type="button" class="btn btn-metin btn-kucuk gb-tum" data-palet aria-haspopup="dialog" aria-keyshortcuts="/">${IK}${ad} <kbd class="ck-kbd" aria-hidden="true">/</kbd></button></div>\n        <ul class="gb-araclar">`));
    assert.equal((h.match(/data-birincil[ >]/g) || []).length, 1, "tek birincil (amber) değişmedi");
    assert.equal((h.match(/data-palet/g) || []).length, 2, "üst çubuk + ızgara");
  });
}

/* ---------- 3) ust-hesap.js davranışı (vm) ---------- */
const TIK = kes(UH, "/* gbux12 (HZ-4.1): paleti açan düğmeler", "\n/* Faz 11: genel ipucu");
const TUS = kes(UH, "d.addEventListener('keydown',function(e){\n  if(e.defaultPrevented", "if(window.requestIdleCallback)window.requestIdleCallback(paletOnceAl");
function El(tag, ozn = {}, ust = null) {
  const e = { tagName: tag.toUpperCase(), nodeType: 1, ozn: { ...ozn }, parentNode: ust, cocuk: [], textContent: "", disabled: false, isContentEditable: false,
    getAttribute(k) { return k in this.ozn ? this.ozn[k] : null; }, setAttribute(k, v) { this.ozn[k] = String(v); }, hasAttribute(k) { return k in this.ozn; },
    eslesir(s) {
      return s.split(",").some((x) => { x = x.trim();
        if (x === 'button[data-palet=""]') return this.tagName === "BUTTON" && this.ozn["data-palet"] === "";
        if (x[0] === "#") return this.ozn.id === x.slice(1);
        if (x === "input" || x === "textarea" || x === "select") return this.tagName === x.toUpperCase();
        if (x.startsWith("[contenteditable]")) return "contenteditable" in this.ozn && this.ozn.contenteditable !== "false";
        return false; });
    },
    closest(s) { for (let x = this; x; x = x.parentNode) if (x.eslesir && x.eslesir(s)) return x; return null; } };
  if (ust) ust.cocuk.push(e);
  return e;
}
function kur({ mac = false, kut = false, modal = false } = {}) {
  const acilan = [], ls = {};
  const body = El("body");
  const d = { body, activeElement: body, addEventListener: (t, f) => { (ls[t] = ls[t] || []).push(f); },
    querySelector: (s) => (s === "dialog[open],[aria-modal=\"true\"]" ? (modal ? {} : null) : null) };
  const ust = El("header", {}, body), ara = El("button", { class: "ck-ara st-ara", "data-palet": "", "aria-keyshortcuts": kut ? "Control+K" : "/", ...(kut ? { "data-kisayol": "k" } : {}) }, ust);
  const kbd = El("kbd", { class: "ck-kbd" }, ara); kbd.textContent = kut ? "Ctrl K" : "/";
  const ik = El("svg", {}, ara);
  const hd = El("button", { id: "hesap-dugme" }, ust), menu = El("div", { id: "hesap-menu" }, ust), msat = El("button", { "data-palet": "" }, menu), msp = El("span", {}, msat);
  const izg = El("button", { class: "gb-tum", "data-palet": "" }, body), cip = El("div", { class: "av-pcip", "data-palet": "a" }, body), cipIc = El("label", {}, cip);
  const bosDiv = El("div", { "data-palet": "" }, body), bosIc = El("span", {}, bosDiv);
  const girdi = El("input", {}, body), alan = El("textarea", {}, body), ce = El("div", { contenteditable: "" }, body);
  const $ = (s, k) => { if (s === "#hesap-dugme") return hd; if (s === ".ck-kbd" && k) return k.cocuk.find((c) => c.tagName === "KBD") || null; return null; };
  const $$ = (s) => (s === '.st-ara[data-kisayol="k"]' ? [ara].filter((x) => x.ozn["data-kisayol"] === "k") : []);
  const ctx = { d, $, $$, MAC: mac, paletAc: (o) => acilan.push(o), window: {} };
  vm.createContext(ctx);
  vm.runInContext(TIK + TUS, ctx);
  const tikla = (hedef, onceden = false) => { const e = { target: hedef, defaultPrevented: onceden, preventDefault() { this.defaultPrevented = true; } }; (ls.click || []).forEach((f) => f(e)); return e; };
  const tus = (hedef, key, ek = {}) => { const e = { target: hedef, key, defaultPrevented: false, isComposing: false, keyCode: 0, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, repeat: false, preventDefault() { this.defaultPrevented = true; }, ...ek }; (ls.keydown || []).forEach((f) => f(e)); return e; };
  return { d, ara, kbd, ik, hd, msat, msp, izg, cip, cipIc, bosDiv, bosIc, girdi, alan, ce, acilan, tikla, tus };
}

test("tıklama: üst çubuk Ara (ikon dahil) ve ızgara düğmesi paleti tek tıkla açar, açan öğe düğmenin kendisi (Esc/Kapat odağı oraya döner)", () => {
  const K = kur();
  const e = K.tikla(K.ik);
  assert.deepEqual(K.acilan, [K.ara]); assert.ok(e.defaultPrevented);
  K.tikla(K.izg);
  assert.deepEqual(K.acilan, [K.ara, K.izg]);
});

test("tıklama: hesap menüsündeki Komut paleti satırı da aynı dinleyiciyle açar, açan hesap düğmesi (menü kapanır)", () => {
  const K = kur();
  K.tikla(K.msp);
  assert.deepEqual(K.acilan, [K.hd]);
  assert.ok(!UH.includes("pb.addEventListener('click'"), "menü satırının ayrı dinleyicisi yok (çift açılış olmaz)");
  assert.ok(UH.includes("pb.setAttribute('data-palet','')"));
});

test("tıklama: AI Video renk çipi (data-palet=\"a\"), düğme olmayan data-palet=\"\", defaultPrevented ve devre dışı düğme paleti açmaz", () => {
  const K = kur();
  K.tikla(K.cipIc); K.tikla(K.cip);
  assert.deepEqual(K.acilan, [], "renk çipi");
  const e = K.tikla(K.bosIc); K.tikla(K.bosDiv);
  assert.deepEqual(K.acilan, [], "boş anahtarlı çip (div) de açmaz");
  assert.equal(e.defaultPrevented, false, "radyo seçimi engellenmez");
  K.tikla(K.ara, true);
  assert.deepEqual(K.acilan, [], "defaultPrevented");
  K.ara.disabled = true; K.tikla(K.ara); K.ara.disabled = false;
  assert.deepEqual(K.acilan, [], "devre dışı");
  K.tikla(K.ara);
  assert.deepEqual(K.acilan, [K.ara]);
});

test("Kütüphane / İçerik geçmişi Ara: kbd ve aria-keyshortcuts Mac'te ⌘K / Meta+K, ötekinde Ctrl K / Control+K; öteki sayfalarda / kalır", () => {
  const m = kur({ mac: true, kut: true });
  assert.equal(m.kbd.textContent, "⌘K"); assert.equal(m.ara.getAttribute("aria-keyshortcuts"), "Meta+K");
  assert.ok(m.ara.hasAttribute("data-kisayol-hazir"), "kbd yazıldı, artık görünür");
  const w = kur({ mac: false, kut: true });
  assert.equal(w.kbd.textContent, "Ctrl K"); assert.equal(w.ara.getAttribute("aria-keyshortcuts"), "Control+K");
  const g = kur({ mac: true });
  assert.equal(g.kbd.textContent, "/"); assert.equal(g.ara.getAttribute("aria-keyshortcuts"), "/");
  assert.ok(!g.ara.hasAttribute("data-kisayol-hazir"));
});

test("\"/\" kısayolu: gövdede açar; metin alanında (input, textarea, contenteditable) tetiklenmez; açık modalda (#980) ve defaultPrevented'da (#981) açmaz", () => {
  const K = kur();
  for (const h of [K.girdi, K.alan, K.ce]) { const e = K.tus(h, "/"); assert.equal(e.defaultPrevented, false); }
  assert.deepEqual(K.acilan, [], "metin alanında / yazılır");
  K.tus(K.d.body, "/", { defaultPrevented: true });
  assert.deepEqual(K.acilan, [], "Kütüphane araması önce yakaladıysa dokunulmaz");
  const e = K.tus(K.d.body, "/");
  assert.ok(e.defaultPrevented); assert.equal(K.acilan.length, 1);
  const M = kur({ modal: true });
  M.tus(M.d.body, "/"); M.tus(M.d.body, "k", { ctrlKey: true });
  assert.deepEqual(M.acilan, [], "mobil ray / çekmece açıkken açmaz");
});

/* ---------- 4) CSS ---------- */
test("studyo.css: .st-ara kabuk kuralları — 320 px'e kadar, ray düğmesi boyu; dar yerde yalnız ikon, --kb-kontrol kare, sağa yaslı; orta alan ikondan dar olmaz, ≤560 tam ikon genişliği; editör mobil çubuğunda gizli; kbd ince işaretçide; JS yoksa gizli", () => {
  const k = kes(SC, "/* gbux12 (HZ-4.1)", "/* tema düğmesi:");
  assert.ok(k.includes(".st-ara{flex:0 1 var(--s-px320);width:auto;min-width:0;min-height:var(--kb-kontrol);gap:var(--s2);color:var(--ink3);font:var(--t-13)}"));
  assert.ok(k.includes(".st-ara>.ikon{width:var(--ikon-s);height:var(--ikon-s)}"));
  assert.ok(k.includes("html:not(.js) .st-ara{display:none}"));
  assert.ok(k.includes("@media (hover:none){.st-ara:hover{background:var(--ck-surface-2)}}"), "dokunmatikte basılı kalan hover zemini kitin .ck-ara zemini");
  assert.ok(!k.includes("--yuzey-2"));
  assert.ok(k.includes('.st-ara[data-kisayol="k"]:not([data-kisayol-hazir]) .ck-kbd{visibility:hidden}'), "Mac'te ilk boyamada Ctrl K görünmez");
  assert.ok(k.includes("@media (max-width:599.98px){body.ed-mb-acik .st-ust-orta>.st-ara{display:none}}"), "editörde proje açıkken (<600) ortada ray düğmesi + hap; Ara hapın altına girmez");
  assert.ok(k.includes("@media (max-width:560px),(pointer:coarse){.st-ara .ck-kbd{display:none}}"));
  assert.ok(k.includes("@media (max-width:860px){.st-ust-orta{min-width:calc(var(--kb-kontrol) + var(--s2b))}}"), "320'de ikon hapın üstüne binmez");
  assert.ok(k.includes("@media (min-width:561px) and (max-width:860px){.st-ust-orta{container-type:inline-size}}"));
  const ikon = ".st-ust-orta>.st-ara{flex:none;width:var(--kb-kontrol);height:var(--kb-kontrol);margin-inline-start:auto;";
  const m560 = kes(k, "@media (max-width:560px){", "@media (max-width:560px) and (hover:none)");
  const kap = kes(k, "@container (max-width:12.5rem){");
  assert.ok(m560.includes(ikon + "color:var(--ink2)}") && m560.includes(".st-ara>.ikon{width:var(--ikon-m);height:var(--ikon-m)}"));
  assert.ok(m560.includes(".st-ust-orta:has(>.st-ara){min-width:var(--kb-kontrol);padding-left:0}"), "≤560 orta alan tam ikon: Video/Görsel hapı 320 ve 414'te üç satıra inmez");
  assert.ok(kap.includes(ikon + "padding:0;justify-content:center;border-color:transparent;color:var(--ink2)}"));
  assert.ok(kap.includes(".st-ara>.ck-ara__metin,.st-ara>.ck-kbd{display:none}") && kap.includes(".st-ara>.ikon{width:var(--ikon-m);height:var(--ikon-m)}"));
  assert.ok(k.includes("@media (max-width:560px) and (hover:none){.st-ust-orta>.st-ara:hover{background:transparent}}"));
  assert.ok(!k.includes("forced-colors"), "zorlanmış renklerde kenar ve ikon sistem renginden (ilk forced-colors bloğu yerinde kalır, studyo-l11)");
  assert.ok(!/#[0-9a-f]{3,6}\b|\d+px(?![\w-])/i.test(k.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(max|min)-width:[\d.]+px/g, "")), "yalnız belirteç");
});

test("smc-hesap.css: ızgara başlığı satırı genel kapsamlı; Tüm araçlar metni ızgara kenarına hizalı; kbd ince işaretçide", () => {
  assert.ok(SH.includes('body[data-sayfa="genel"] .gb-olustur-bas{display:flex;align-items:center;justify-content:space-between;gap:var(--s3);min-width:0}'));
  assert.ok(SH.includes('body[data-sayfa="genel"] .gb-tum{flex:none;margin-inline-end:calc(0px - var(--s2) - 1px)}'));
  assert.ok(SH.includes('@media (max-width:560px),(pointer:coarse){body[data-sayfa="genel"] .gb-tum>.ck-kbd{display:none}}'));
});

test("ust-hesap.js gbux12 bölümü: satır içi stil ve HTML dizesi yok", () => {
  assert.ok(!/style=|\.style\.|innerHTML|insertAdjacentHTML/.test(TIK));
});

/* ---------- 5) ?v ---------- */
test("?v: ust-hesap.js f34 (43 sayfa), studyo.css f42 (53), smc-hesap.css f59 (12); eski sürüm yok", () => {
  const V = { "ust-hesap.js": "f36", "studyo.css": "f42", "smc-hesap.css": "f72" }, say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, v] of Object.entries(V)) {
      const m = h.match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || [];
      if (!m.length) continue;
      assert.deepEqual(m, [`/assets/${f}?v=${v}`], p + " " + f);
      say[f] = (say[f] || 0) + 1;
    }
  }
  assert.deepEqual(say, { "ust-hesap.js": 43, "studyo.css": 53, "smc-hesap.css": 12 });
});
