// node --test src/smc-kabuk-gbux10.test.mjs — gbux10 kabuk: açılış perdesi ve hak hapı/balon yerleşimi (gbux/YOL.md §1 gbux10). Ağ yok.
// 1) panel.js perdeBekle (vm, sahte DOM + sahte saat): body[data-korumali]'da perde oturum çözülünce kalkar ([data-oturum] açılır ya da
//    #icerik aria-busy kalkar); gecikmede 2,5 sn'de içerik alanında görünür öğe varsa kalkar, içerik boşsa boş kabuk gösterilmez, 3,5 sn'de
//    (boot.css --acilis-guvenlik) kalkar; korumasız sayfada ve oturum zaten açıksa hemen kalkar; MutationObserver yoksa yoklama.
// 2) panel.js smcBalonYer (vm): balon birincili örtmüyorsa öznitelik yok; örtüyorsa ≤520 "alt", geniş "yan"; yeni yer de örtüyor ya da
//    ekrana sığmıyorsa varsayılan; birincil yoksa dokunmaz; dokunma/tıklama/odak/fare ile ölçülür.
// 3) studyo.css: ≤560 hap sınırı kapsayıcının kalan yeri (46vw yok), A3 kırılma yedeği yerinde; balon inset-inline-end + ekrana sığan
//    genişlik; data-balon-yer kuralları medya kapsamlı. hak-cip.js'e dokunulmadı (metin/mantık; ?v f29).
// 4) ?v: panel.js f22, theme.js f22 (gbux11; ve theme.js'in yedek yüklediği panel.js?v=f26), studyo.css f40 tüm sayfalarda; eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const PJ = oku("assets/panel.js"), SC = oku("assets/studyo.css"), HC = oku("assets/hak-cip.js"), TEMA = oku("assets/theme.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = son ? k.indexOf(son, i) : k.length; assert.ok(i > 0 && j > i, bas); return k.slice(i, j); };
const PERDE = kes(PJ, "/* gbux10 perde:", "/* gbux10 perde son */");
const BALON = kes(PJ, "/* gbux10 balon:", "(function(){\n  'use strict';\n  if(window.smcBirincil)return;");

/* ---------- 1) perde ---------- */
function perdeKur({ korumali = true, oturumGizli = true, mesgul = true, icerik = false, mo = true, perde = true } = {}) {
  let saat = 0; const zam = []; let sira = 0;
  const T = {
    setTimeout: (f, ms) => { const id = ++sira; zam.push({ id, t: saat + ms, f }); return id; },
    clearTimeout: (id) => { const i = zam.findIndex((z) => z.id === id); if (i >= 0) zam.splice(i, 1); },
    setInterval: (f, ms) => { const id = ++sira; const z = { id, t: saat + ms, f, her: ms }; zam.push(z); return id; },
    clearInterval: (id) => T.clearTimeout(id),
  };
  const ilerle = (ms) => { const son = saat + ms; for (;;) { zam.sort((a, b) => a.t - b.t); const z = zam[0]; if (!z || z.t > son) break; saat = z.t; if (z.her) z.t += z.her; else zam.shift(); z.f(); } saat = son; };
  const gozcu = [];
  const oge = (ozn = {}) => ({ ozn: { ...ozn }, get hidden() { return "hidden" in this.ozn; }, set hidden(v) { if (v) this.ozn.hidden = ""; else delete this.ozn.hidden; gozcu.forEach((g) => g.tetik(this, "hidden")); },
    getAttribute(k) { return this.ozn[k] ?? null; }, setAttribute(k, v) { this.ozn[k] = String(v); gozcu.forEach((g) => g.tetik(this, k)); }, removeAttribute(k) { delete this.ozn[k]; gozcu.forEach((g) => g.tetik(this, k)); },
    hasAttribute(k) { return k in this.ozn; } });
  const oturum = oge(oturumGizli ? { hidden: "" } : {});
  const ic = oge(mesgul ? { "aria-busy": "true" } : {});
  const gorunur = { getBoundingClientRect: () => ({ width: 120, height: 24 }) }, gizli = { getBoundingClientRect: () => ({ width: 0, height: 0 }) }, sr = { getBoundingClientRect: () => ({ width: 1, height: 1 }) };
  ic.querySelectorAll = () => (icerik ? [gizli, sr, gorunur] : [gizli, sr]);
  const acl = oge({ "aria-busy": "true" });
  const sinif = new Set();
  const r = { classList: { add: (c) => sinif.add(c), contains: (c) => sinif.has(c) } };
  const body = oge(korumali ? { "data-korumali": "" } : {});
  const tuslar = new Set();
  const d = { body, getElementById: (id) => (id === "icerik" ? ic : null),
    addEventListener: (t, f, c) => { if (t === "keydown" && c === true) tuslar.add(f); }, removeEventListener: (t, f, c) => { if (t === "keydown" && c === true) tuslar.delete(f); },
    querySelector: (s) => (s === ".st-ust [data-oturum]" || s === "[data-oturum]" ? oturum : s === ".pn-acilis" ? (perde ? acl : null) : null) };
  class MO { constructor(f) { this.f = f; this.h = []; gozcu.push(this); } observe(n, o) { this.h.push([n, o.attributeFilter]); } disconnect() { this.h = []; }
    tetik(n, k) { if (this.h.some(([x, a]) => x === n && a.includes(k))) this.f([]); } }
  const window = { performance: { now: () => saat }, ...(mo ? { MutationObserver: MO } : {}) };
  const ctx = vm.createContext({ d, r, window, performance: window.performance, ...(mo ? { MutationObserver: MO } : {}), ...T });
  vm.runInContext(PERDE + "\nthis.perdeBekle=perdeBekle;", ctx);
  return { bekle: () => ctx.perdeBekle(), kalkti: () => sinif.has("pn-hazir"), acl, oturum, ic, ilerle, saatAyarla: (t) => { saat = t; }, zam, tuslar, tus: () => [...tuslar].forEach((f) => f({ key: "Tab" })) };
}

test("perde: korumalı sayfada oturum çözülene kadar kalır; hesap düğmesi açılınca hemen kalkar", () => {
  const P = perdeKur({ icerik: true });
  P.ilerle(120); P.bekle();
  assert.equal(P.kalkti(), false, "hazir() anında kalkmaz");
  P.ilerle(800); assert.equal(P.kalkti(), false, "0,9 sn: oturum yok, perde yerinde");
  P.oturum.hidden = false;
  assert.equal(P.kalkti(), true, "oturumKur [data-oturum] açınca kalkar");
  assert.equal(P.acl.getAttribute("aria-busy"), "false");
  P.ilerle(200); assert.equal(P.acl.hidden, true, "150 ms solma sonrası hidden");
  assert.equal(P.zam.length, 0, "zamanlayıcılar temizlendi");
  assert.equal(P.tuslar.size, 0, "keydown dinleyicisi kaldırıldı");
});

test("perde: perde dururken ilk tuş (Tab) perdeyi kaldırır; odak perdenin arkasında kalmaz (WCAG 2.4.11)", () => {
  const P = perdeKur({ icerik: false });
  P.ilerle(120); P.bekle();
  assert.equal(P.tuslar.size, 1, "yakalama evresinde keydown dinler");
  P.ilerle(780); assert.equal(P.kalkti(), false, "0,9 sn: tuş yok, perde yerinde");
  P.tus(); assert.equal(P.kalkti(), true, "ilk tuş perdeyi kaldırdı");
  P.ilerle(200); assert.equal(P.tuslar.size, 0); assert.equal(P.zam.length, 0);
  const Q = perdeKur({ korumali: false }); Q.bekle(); assert.equal(Q.tuslar.size, 0, "hemen kalkan sayfada dinleyici eklenmez");
});

test("perde: bir durum ekranı çizilince (#icerik aria-busy kalkar: kapalı, hata) kalkar", () => {
  const P = perdeKur();
  P.bekle(); assert.equal(P.kalkti(), false);
  P.ic.removeAttribute("aria-busy");
  assert.equal(P.kalkti(), true);
});

test("perde: oturum gecikirse 2,5 sn'de içerik alanında görünür öğe (iskelet) varsa kalkar", () => {
  const P = perdeKur({ icerik: true });
  P.ilerle(150); P.bekle();
  P.ilerle(2300); assert.equal(P.kalkti(), false, "2,45 sn");
  P.ilerle(100); assert.equal(P.kalkti(), true, "2,55 sn: iskelet görünür, perde kalktı");
});

test("perde: içerik alanı boşsa 2,5 sn'de boş kabuk gösterilmez; oturum gelince ya da en geç 3,5 sn'de kalkar", () => {
  const P = perdeKur({ icerik: false });
  P.ilerle(150); P.bekle();
  P.ilerle(2500); assert.equal(P.kalkti(), false, "2,65 sn: içerik boş, perde yerinde");
  P.oturum.hidden = false; assert.equal(P.kalkti(), true, "3 sn gecikmeli oturum: boş kabuk karesi olmadan kalkar");
  const Q = perdeKur({ icerik: false });
  Q.ilerle(150); Q.bekle(); Q.ilerle(3300); assert.equal(Q.kalkti(), false, "3,45 sn");
  Q.ilerle(60); assert.equal(Q.kalkti(), true, "3,5 sn güvenlik sınırı (boot.css --acilis-guvenlik ile aynı)");
});

test("perde: korumasız sayfa, oturumu zaten açık sayfa ve perdesiz sayfa bugünkü gibi hemen", () => {
  for (const o of [{ korumali: false }, { oturumGizli: false }, { perde: false }]) {
    const P = perdeKur(o); P.bekle(); assert.equal(P.kalkti(), true, JSON.stringify(o));
  }
});

test("perde: geç yüklenen panel.js (açılıştan 3 sn sonra) beklemez; MutationObserver yoksa yoklama", () => {
  const P = perdeKur({ icerik: false }); P.saatAyarla(3600); P.bekle(); P.ilerle(0); assert.equal(P.kalkti(), true, "süre dolmuş");
  const Q = perdeKur({ mo: false }); Q.bekle(); Q.ilerle(300); assert.equal(Q.kalkti(), false);
  Q.oturum.hidden = false; Q.ilerle(100); assert.equal(Q.kalkti(), true, "100 ms yoklama");
});

test("perde: hazir() perdeyi perdeBekle'ye bırakır; pn-hazir ve aria-busy yalnız perdeKaldir'da; 2500/3500 sabitleri", () => {
  const H = kes(PJ, "function hazir(){", "function kur(){");
  assert.ok(H.includes("perdeBekle();"));
  assert.ok(!H.includes("pn-hazir") && !H.includes(".pn-acilis"), "hazir() perdeye doğrudan dokunmaz");
  assert.equal(PJ.split("r.classList.add('pn-hazir')").length - 1, 1);
  assert.match(PERDE, /var PERDE_EN=2500,PERDE_SON=3500;/);
  assert.match(oku("assets/boot.css"), /var\(--acilis-guvenlik,3\.5s\)/, "CSS güvenliği 3,5 sn ile aynı");
});

/* ---------- 2) balon yeri ---------- */
function balonKur({ dar = true, birincil = { left: 16, top: 128, right: 173, bottom: 172 }, yerler = {}, vw = 390, vh = 844 } = {}) {
  const dinle = {};
  const k = { ozn: {}, classList: { contains: () => false }, matches: () => false, setAttribute(a, v) { this.ozn[a] = v; }, removeAttribute(a) { delete this.ozn[a]; }, getAttribute(a) { return this.ozn[a] ?? null; },
    addEventListener: (t, f) => { (dinle["k:" + t] = dinle["k:" + t] || []).push(f); } };
  const p = { addEventListener: (t, f) => { (dinle["p:" + t] = dinle["p:" + t] || []).push(f); } };
  const varsayilan = dar ? { left: 16, top: 56, right: 374, bottom: 168 } : { left: 881, top: 46, right: 1161, bottom: 158 };
  const Y = { "": varsayilan, alt: { left: 16, top: 660, right: 374, bottom: 772 }, yan: { left: 655, top: 10, right: 935, bottom: 122 }, ...yerler };
  const b = { getBoundingClientRect: () => Y[k.ozn["data-balon-yer"] || ""] };
  const x = birincil && { getClientRects: () => [1], getBoundingClientRect: () => birincil };
  const document = { readyState: "complete", getElementById: (id) => ({ "hak-k": k, "hak-balon": b, hak: p })[id] || null, querySelector: (s) => (s === "main#icerik [data-ck-birincil]" ? x : null), addEventListener() {} };
  const kare = [];
  const window = { matchMedia: (q) => ({ matches: q === "(max-width:520px)" && dar }), innerWidth: vw, innerHeight: vh, addEventListener: (t, f) => { dinle["w:" + t] = f; },
    requestAnimationFrame: (f) => kare.push(f) };
  const ctx = vm.createContext({ window, document });
  vm.runInContext(BALON, ctx);
  return { yer: () => window.smcBalonYer(), k, dinle, Y, kare: () => { while (kare.length) kare.shift()(); }, ac: () => { k.classList.contains = (c) => c === "acik"; }, birincilAyarla: (r) => { Object.assign(birincil, r); } };
}

test("balon: birincili örtmüyorsa varsayılan (öznitelik yok); birincil yoksa dokunmaz", () => {
  const A = balonKur({ birincil: { left: 33, top: 679, right: 141, bottom: 723 } });
  assert.equal(A.yer(), ""); assert.equal(A.k.getAttribute("data-balon-yer"), null);
  const B = balonKur({ birincil: null }); B.k.setAttribute("data-balon-yer", "alt");
  assert.equal(B.yer(), ""); assert.equal(B.k.getAttribute("data-balon-yer"), null, "eski yer temizlenir");
});

test("balon: ≤520'de birincili örtüyorsa 'alt' (alt çubuğun üstü), genişte 'yan' (hapın başı)", () => {
  const A = balonKur(); assert.equal(A.yer(), "alt"); assert.equal(A.k.getAttribute("data-balon-yer"), "alt");
  const B = balonKur({ dar: false, birincil: { left: 1099, top: 79, right: 1256, bottom: 111 }, vw: 1280, vh: 800 });
  assert.equal(B.yer(), "yan"); assert.equal(B.k.getAttribute("data-balon-yer"), "yan");
});

test("balon: yeni yer de birincili örtüyor ya da ekrana sığmıyorsa varsayılan kalır", () => {
  const A = balonKur({ birincil: { left: 16, top: 128, right: 173, bottom: 700 } });
  assert.equal(A.yer(), ""); assert.equal(A.k.getAttribute("data-balon-yer"), null, "alt da örtüyor");
  const B = balonKur({ dar: false, birincil: { left: 900, top: 79, right: 1000, bottom: 111 }, yerler: { yan: { left: -40, top: 10, right: 240, bottom: 122 } }, vw: 600, vh: 800 });
  assert.equal(B.yer(), ""); assert.equal(B.k.getAttribute("data-balon-yer"), null, "yan ekrandan taşıyor");
});

test("balon: dokunma, tıklama, odak ve fare ile ölçülür; boyut/kaydırma yalnız açıkken", () => {
  const A = balonKur();
  for (const o of ["p:pointerdown", "p:click", "p:focus", "k:mouseenter"]) assert.equal(typeof A.dinle[o]?.[0], "function", o);
  assert.equal(typeof A.dinle["w:resize"], "function"); assert.equal(typeof A.dinle["w:scroll"], "function");
  A.dinle["k:mouseenter"][0](); assert.equal(A.k.getAttribute("data-balon-yer"), "alt");
  assert.match(BALON, /function acik\(\)\{[^}]*classList\.contains\('acik'\)\|\|k\.matches\(':hover,:focus-within'\)/);
});

test("balon: açıkken kaydırmada seçilen yer korunur (alt↔üst zıplamaz); yalnız artık örtüyor ya da sığmıyorsa yeniden ölçülür", () => {
  const A = balonKur(); A.ac(); assert.equal(A.yer(), "alt");
  A.birincilAyarla({ top: -122, bottom: -78 }); // 250 px kaydırma: birincil ekrandan çıktı
  A.dinle["w:scroll"](); A.kare();
  assert.equal(A.k.getAttribute("data-balon-yer"), "alt", "birincil görünmese de alt yerinde kalır");
  A.birincilAyarla({ top: 128, bottom: 172 }); A.dinle["w:scroll"](); A.kare();
  assert.equal(A.k.getAttribute("data-balon-yer"), "alt", "başa dönünce de aynı yer");
  A.Y.alt = { left: 16, top: 660, right: 374, bottom: 900 }; A.dinle["w:scroll"](); A.kare();
  assert.equal(A.k.getAttribute("data-balon-yer"), null, "alt ekrana sığmaz olunca yeniden ölçülür (varsayılan)");
  const B = balonKur(); B.ac(); B.birincilAyarla({ top: 600, bottom: 640 }); assert.equal(B.yer(), "");
  B.birincilAyarla({ top: 128, bottom: 172 }); B.dinle["w:scroll"](); B.kare();
  assert.equal(B.k.getAttribute("data-balon-yer"), "alt", "varsayılan yer birincili örtmeye başlarsa yeniden ölçülür");
  assert.match(BALON, /new ResizeObserver\(sonra\(koru\)\)\.observe\(b\)/, "açıkken metin değişince yer denetlenir");
});

/* ---------- 3) studyo.css ---------- */
test("studyo.css: ≤560 hap sınırı kapsayıcının kalan yeri (46vw yok), A3 kırılma yedeği ve kısa ek yerinde", () => {
  assert.ok(SC.includes("@media (max-width:560px){.st-hak{max-width:100%}}"));
  assert.ok(!SC.replace(/\/\*[^]*?\*\//g, "").includes("46vw"));
  assert.ok(SC.includes("#hak-yazi{overflow:visible;padding-block:var(--s0);text-overflow:clip;white-space:normal;overflow-wrap:anywhere;"), "A3: yer kalmazsa iki satır, kırpılmaz");
  assert.ok(SC.includes(".hak-tur-kisa{display:inline;white-space:nowrap}"), "AX17 kısa ek bölünmez");
  assert.ok(SC.includes(".st-hak-k{position:relative;flex:0 1 auto;min-width:0}"), "hap kapsayıcısı daralabilir");
});

test("studyo.css: balon inset-inline-end'e hizalı ve ekrana sığar; data-balon-yer kuralları medya kapsamlı", () => {
  assert.match(SC, /\.st-balon\{position:absolute;inset-inline-end:0;top:calc\(100% \+ var\(--s2\)\);[^}]*max-width:min\(var\(--s-px280\),calc\(100vw - 2 \* var\(--g2\)\)\)/);
  assert.ok(SC.includes(".st-balon{position:absolute;inset-inline:auto var(--g2);top:calc(100% + var(--s2));width:max-content;max-width:calc(100% - 2 * var(--g2))}"), "≤520 bitiş kenarı");
  assert.ok(!/\.st-balon\{[^}]*\bright:0/.test(SC) && !SC.includes("left:var(--g2);right:var(--g2)"), "fiziksel right/left kalmadı");
  assert.ok(SC.includes('@media (min-width:521px){.st-hak-k[data-balon-yer="yan"] .st-balon{top:0;inset-inline-end:calc(100% + var(--s2))}\n'));
  assert.ok(SC.includes('@media (max-width:520px){.st-hak-k[data-balon-yer="alt"] .st-balon{position:fixed;top:auto;bottom:calc(var(--alt-bar) + var(--g2) + var(--cerez-h,0px) + env(safe-area-inset-bottom,0px));inset-inline:var(--g2);width:auto;max-width:none}}'));
  assert.ok(SC.includes('.st-hak-k[data-balon-yer="yan"] .st-balon::after{content:"";position:absolute;inset-block:0;inset-inline-start:100%;inline-size:var(--s2)}'), "yan balon köprüsü (WCAG 1.4.13)");
  assert.ok(SC.includes(".not,.st-toast,.st-balon{border:1px solid CanvasText}"), "zorunlu renklerde balon kenarı");
  assert.equal(/amber|accent|#[0-9a-fA-F]{3,8}\b/i.test(kes(SC, "/* ---------- gbux10", "/* ---------- AX17").replace(/\/\*[^]*?\*\//g, "")), false, "ham renk yok");
});

test("hak-cip.js değişmedi: yer bilgisi yok, metin kalıpları aynı, ?v f29", () => {
  assert.ok(!HC.includes("data-balon-yer") && !HC.includes("smcBalonYer"));
  assert.ok(HC.includes("ust=T('Deneme: '+ay.kalan+'/'+ay.limit+' kaldı','Trial: '+ay.kalan+'/'+ay.limit+' left')"));
  assert.ok(HC.includes("var KISA={linkedin_blog:'LI+Blog',video_gorsel:AD.video_gorsel};"));
});

/* ---------- 4) ?v ---------- */
test("?v: panel.js f22 (gbux11), theme.js f22 (gbux11), studyo.css f42 (gbux12) tüm sayfalarda; theme.js yedeği panel.js?v=f26; eski sürüm yok; hak-cip.js f29", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const V = { "panel.js": "f26", "theme.js": "f26", "studyo.css": "f50", "hak-cip.js": "f43" };
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, v] of Object.entries(V)) {
      const m = h.match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || [];
      if (!m.length) continue;
      assert.deepEqual(m, [`/assets/${f}?v=${v}`], p + " " + f);
      say[f] = (say[f] || 0) + 1;
    }
  }
  assert.ok(say["panel.js"] >= 58 && say["theme.js"] >= 58 && say["studyo.css"] >= 53 && say["hak-cip.js"] >= 40, JSON.stringify(say));
  assert.deepEqual(TEMA.match(/\/assets\/panel\.js\?v=[a-z0-9]+/g), ["/assets/panel.js?v=f26"]);
});
