// SMC AX19: Pro bilgisini tarayıcıda (localStorage) saklayıp yeni sekmede /ai-video şerit kaymasını gider (Berkay onayı 24.12).
// - hak-cip.js vp(): /gen/quota aivideo_pro alanı → sessionStorage + localStorage smc-viralpro "1"; alan yok → ikisinden de silinir;
//   hata (null) bayrağa ve görünürlüğe dokunmaz. Yalnız '1' bayrağı yazılır (kişisel veri, token, e-posta yok).
// - Yeni sekme (oturum ipucu yok): localStorage bayrağı + oturum jetonu varsa şerit iskelet kipinde açılır (vpOn: [data-vp-on] +
//   inert + aria-hidden): gerçek şeridin yerini tutar, Pro sekmesi tıklanmaz/odak almaz. Yanıt (hata dahil) kipi kaldırır; Pro yoksa
//   şerit kapanır ve bayrak düzelir. Oturum ipucu (smc-viralpro + smc-aivideo) yolu değişmedi.
// - Çıkış/oturum bitişi/hesap değişimi: smc-viralpro smc-hesap.js + ust-hesap.js YEREL_TAM'da (iki depodan da silinir).
// - aivideo.css AX19 bölümü: iskelet kipi kit .ck-iskelet görünümü (token'lar + ck-parilti), seçili çizgi yok, hareket azaltma, forced-colors.
// - Viral bayrağı, kilitliMi, vp-kapi geçiş kuralları değişmez: vp-kapi ipucu yalnız sessionStorage'dan okunur.
// - İnceleme: vp-kapi kokRol iskelet şeridi ([data-vp-on]) sekme saymaz + smc:viralpro olayında yenilenir (hata yanıtında sahipsiz
//   tabpanel yok); forced-colors iskelette sekme alt çizgisi Canvas.
// ?v: hak-cip.js f27→f29, ust-hesap.js f26→f28, smc-hesap.js f37→f39 (TR + EN, tüm sayfalar), aivideo.css f65→f67, aivideo-vp-kapi.js p33→p34 (ai-video TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HAK = oku("assets/hak-cip.js"), UST = oku("assets/ust-hesap.js"), HESAP = oku("assets/smc-hesap.js"), AVCSS = oku("assets/aivideo.css"), VPK = oku("assets/aivideo-vp-kapi.js");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let d = 0, j = src.indexOf("{", i), q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; continue; }
    if (c === "{") d++; else if (c === "}" && --d === 0) break;
  }
  return src.slice(i, j + 1);
}
function depo(ilk = {}) { const m = { ...ilk }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
/* [data-viralpro] öğesi: hidden + öznitelikler */
function serit() {
  const a = { hidden: true, at: {} };
  a.getAttribute = (k) => (k in a.at ? a.at[k] : null); a.setAttribute = (k, v) => { a.at[k] = String(v); };
  a.removeAttribute = (k) => { delete a.at[k]; }; a.hasAttribute = (k) => k in a.at;
  return a;
}
const TOK = "a".repeat(43);
function baglam({ ss = {}, ls = {}, oge = serit() } = {}) {
  const olaylar = [];
  const d = { querySelectorAll: (s) => { assert.equal(s, "[data-viralpro]"); return [oge]; }, dispatchEvent: (e) => { olaylar.push(e); } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }
  const c = { d, H: {}, sessionStorage: depo(ss), localStorage: depo(ls), CustomEvent, olaylar, oge };
  vm.createContext(c);
  const satir = (re) => { const m = HAK.match(re); assert.ok(m, String(re)); return m[0]; };
  vm.runInContext([satir(/^var VPK='smc-viralpro';$/m), "var AVK='smc-aivideo';", kes(HAK, "function vpLink("), kes(HAK, "function vpOn("), kes(HAK, "function vp("), kes(HAK, "function tok(")].join("\n"), c);
  return c;
}
const PRO = { aivideo: true, aivideo_pro: { bicim: ["ikili_sec"], hak: 2 } };

test("AX19 hak-cip vp(): Pro alanı → şerit + iki depoda '1'; Pro yok → gizli + iki depodan silinir; hata (null) → değişmez", () => {
  const c = baglam();
  c.vp(PRO);
  assert.equal(c.oge.hidden, false);
  assert.equal(c.sessionStorage.m["smc-viralpro"], "1");
  assert.equal(c.localStorage.m["smc-viralpro"], "1", "yeni sekme için kalıcı bayrak");
  c.vp(null);
  assert.equal(c.oge.hidden, false); assert.equal(c.localStorage.m["smc-viralpro"], "1", "hata bayrağı silmez");
  for (const r of [{}, { aivideo: true }, { aivideo_pro: true }, { aivideo_pro: null }, { plan: "basic", aivideo: true, aivideo_kredi: { viral: { kilitli: true } } }]) {
    c.localStorage.m["smc-viralpro"] = "1"; c.sessionStorage.m["smc-viralpro"] = "1"; c.oge.hidden = false;
    c.vp(r);
    assert.equal(c.oge.hidden, true, JSON.stringify(r));
    assert.ok(!("smc-viralpro" in c.localStorage.m), "Pro'suz yanıt kalıcı bayrağı düzeltir: " + JSON.stringify(r));
    assert.ok(!("smc-viralpro" in c.sessionStorage.m));
  }
  assert.deepEqual(Object.keys(c.localStorage.m), [], "localStorage'a başka bir şey yazılmaz");
  /* yalnız bayrak: vp() içinde localStorage'a tek yazım '1' */
  const g = kes(HAK, "function vp(");
  assert.deepEqual(g.match(/localStorage\.setItem\([^)]*\)/g), ["localStorage.setItem(VPK,'1')"]);
});

test("AX19 yeni sekme: localStorage bayrağı + oturum → şerit iskelet kipi (inert, aria-hidden, tıklanmaz); Pro onayı → gerçek şerit", () => {
  const geri = HAK.match(/^try\{if\(!\(sessionStorage\.getItem\(VPK\)==='1'&&sessionStorage\.getItem\(AVK\)==='1'\)&&localStorage\.getItem\(VPK\)==='1'&&tok\(\)\)vpOn\(true\)\}catch\(e\)\{\}.*$/m);
  assert.ok(geri, "yeni sekme satırı");
  assert.ok(HAK.indexOf(geri[0]) < HAK.indexOf("if(KABUK)return;"), "stüdyo sayfalarında da (KABUK dönüşünden önce) çalışır");
  assert.match(HAK, /\nfunction tok\(\)\{/, "tok() IIFE düzeyinde bildirim (yukarı taşınır)");
  const kos = (o) => { const c = baglam(o); vm.runInContext(geri[0], c); return c; };
  /* yer tutar ama tıklanmaz */
  const c = kos({ ls: { "smc-viralpro": "1", "smc-oturum": TOK } });
  assert.equal(c.oge.hidden, false, "şerit yeri ilk çizimde var");
  assert.deepEqual(c.oge.at, { "data-vp-on": "", "aria-hidden": "true", inert: "" }, "iskelet kipi: inert + aria-hidden");
  c.vp(PRO);
  assert.equal(c.oge.hidden, false); assert.deepEqual(c.oge.at, {}, "Pro onaylanınca gerçek şerit (kip kalkar)");
  /* Pro'suz yanıt: alan kapanır, bayrak düzelir */
  const p = kos({ ls: { "smc-viralpro": "1", "smc-oturum": TOK } });
  p.vp({ aivideo: true });
  assert.equal(p.oge.hidden, true); assert.deepEqual(p.oge.at, {}); assert.ok(!("smc-viralpro" in p.localStorage.m));
  /* /gen/quota düştü: iskelet asılı kalmaz, şerit açılmaz, bayrak korunur */
  const h = kos({ ls: { "smc-viralpro": "1", "smc-oturum": JSON.stringify({ token: TOK }) } });
  assert.equal(h.oge.hidden, false);
  h.vp(null);
  assert.equal(h.oge.hidden, true); assert.deepEqual(h.oge.at, {}); assert.equal(h.localStorage.m["smc-viralpro"], "1");
  /* kip yalnız bayrak + oturumla; oturum ipucu varsa eski yol (gerçek şerit, kip yok) */
  for (const o of [{ ls: { "smc-viralpro": "1" } }, { ls: { "smc-viralpro": "1", "smc-oturum": "kisa" } }, { ls: { "smc-oturum": TOK } }, { ls: { "smc-viralpro": "0", "smc-oturum": TOK } }]) {
    const k = kos(o);
    assert.equal(k.oge.hidden, true, JSON.stringify(o)); assert.deepEqual(k.oge.at, {}, JSON.stringify(o));
  }
  const s = kos({ ss: { "smc-viralpro": "1", "smc-aivideo": "1" }, ls: { "smc-viralpro": "1", "smc-oturum": TOK } });
  assert.deepEqual(s.oge.at, {}, "oturum ipucu varken iskelet kipi yok (şerit eski satırda gerçek açılır)");
  /* vpOn(false) iskelet kipinde olmayan şeride dokunmaz (oturum ipucuyla açılmış şerit hata yanıtında açık kalır) */
  const g = baglam(); g.oge.hidden = false; g.vp(null);
  assert.equal(g.oge.hidden, false);
});

test("AX19 vp-kapi ve Viral kuralları değişmedi: ipucu yalnız sessionStorage; localStorage bayrağı Pro'yu açmaz", () => {
  assert.equal(/localStorage[^;]*smc-viralpro/.test(VPK), false, "vp-kapi kalıcı bayrağı okumaz (Pro paneli yalnız sunucu yanıtıyla)");
  assert.ok(VPK.includes("w.sessionStorage.getItem('smc-viralpro') === '1' && w.sessionStorage.getItem('smc-aivideo') === '1'"));
  assert.equal((HAK.match(/vpOn\(true\)/g) || []).length, 1, "iskelet kipi tek yerden açılır");
  assert.ok(kes(HAK, "function vp(").includes("vpOn(false);"), "her yanıtta (hata dahil) kip kalkar");
});

/* İnceleme 1–2: iskelet şerit (data-vp-on) sekme sayılmaz; hak-cip iskeleti kaldırınca (hata yanıtı dahil) smc:viralpro → kokRol */
function kapiBaglam() {
  const oge = serit(); oge.hidden = true;
  const kok = serit(), panel = serit(); const dinle = {};
  const d = { querySelector: (s) => (s === ".av-serit" ? oge : null), getElementById: (i) => ({ "aivideo-kok": kok, "avp-panel": panel })[i] || null,
    querySelectorAll: () => [oge], dispatchEvent: (e) => { (dinle[e.type] || []).forEach((f) => f(e)); }, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }
  const c = { d, H: {}, sessionStorage: depo(), localStorage: depo({ "smc-viralpro": "1", "smc-oturum": TOK }), CustomEvent, oge, kok, panel, dinle };
  vm.createContext(c);
  const satir = (re) => { const m = HAK.match(re); assert.ok(m, String(re)); return m[0]; };
  vm.runInContext([satir(/^var VPK='smc-viralpro';$/m), "var AVK='smc-aivideo';", kes(HAK, "function vpLink("), kes(HAK, "function vpOn("), kes(HAK, "function vp("), kes(HAK, "function tok("),
    kes(VPK, "function seritEl("), kes(VPK, "function kokRol("),
    "d.addEventListener('DOMContentLoaded', kokRol); d.addEventListener('smc:viralpro', kokRol);"].join("\n"), c);
  return c;
}
test("AX19 inceleme: iskelet şeritte kök sekme paneli değil; hata yanıtında iskelet kalkınca kökte rol/tabindex kalmaz; Pro onayında rol gelir", () => {
  assert.ok(VPK.includes("d.addEventListener('smc:viralpro', kokRol);"), "vp-kapi smc:viralpro olayında kök rolünü yeniler");
  assert.ok(kes(VPK, "function kokRol(").includes("n.hasAttribute('data-vp-on')"), "iskelet şerit görünür sayılmaz");
  /* iskelet: DOMContentLoaded'da kök tabpanel değil (sahipsiz panel ve Tab durağı yok) */
  const c = kapiBaglam();
  c.vpOn(true); c.kok.at = { role: "tabpanel", "aria-labelledby": "avs-ai-video", tabindex: "0" };   // kit ilk bağlamada koymuş olsun
  c.d.dispatchEvent({ type: "DOMContentLoaded" });
  assert.deepEqual(c.kok.at, {}, "iskelet sırasında kök sekme paneli değil");
  assert.equal(c.panel.at["aria-label"], "Viral Pro");
  /* /gen/quota 500: hak-cip vp(null) iskeleti kaldırır + olay → kök temiz */
  c.vp(null);
  assert.equal(c.oge.hidden, true); assert.deepEqual(c.kok.at, {}, "hata yolunda kökte rol/aria-labelledby/tabindex yok");
  assert.equal(c.localStorage.m["smc-viralpro"], "1", "hata bayrağa dokunmaz");
  /* hata önce iskelet DOMContentLoaded'dan sonra kalkarsa da (kit rol koymuş olsa bile) olay temizler */
  const h = kapiBaglam(); h.vpOn(true); h.kok.at = { role: "tabpanel", "aria-labelledby": "avs-ai-video", tabindex: "0" };
  h.vp(null);
  assert.deepEqual(h.kok.at, {});
  /* Pro onayı: gerçek şerit → kök sekme paneli */
  const p = kapiBaglam(); p.vpOn(true); p.d.dispatchEvent({ type: "DOMContentLoaded" });
  p.vp(PRO);
  assert.equal(p.oge.hidden, false); assert.deepEqual(p.oge.at, {});
  assert.deepEqual(p.kok.at, { role: "tabpanel", "aria-labelledby": "avs-ai-video", tabindex: "0" });
  assert.deepEqual(p.panel.at, { role: "tabpanel", "aria-labelledby": "avs-viral-pro", tabindex: "0" });
  /* Pro'suz yanıt: şerit kapanır, kök temiz */
  const n = kapiBaglam(); n.vpOn(true); n.vp({ aivideo: true });
  assert.equal(n.oge.hidden, true); assert.deepEqual(n.kok.at, {});
});

test("AX19 çıkış: smc-viralpro iki YEREL_TAM'da; yerelTemizle iki depodan da siler", () => {
  for (const [ad, src] of [["smc-hesap.js", HESAP], ["ust-hesap.js", UST]]) {
    const m = src.match(/var YEREL_ON=(\[[^\]]*\]),YEREL_TAM=(\[[^\]]*\]);/);
    assert.ok(m, ad);
    assert.ok(vm.runInNewContext(m[2]).includes("smc-viralpro"), ad);
    const anahtar = (o) => { return { get length() { return Object.keys(o.m).length; }, key: (i) => Object.keys(o.m)[i] ?? null, removeItem: o.removeItem, getItem: o.getItem }; };
    const l = depo({ "smc-viralpro": "1", "smc-oturum": TOK, "smc-anon": "x" }), s = depo({ "smc-viralpro": "1", "smc-aivideo": "1" });
    const window = { localStorage: anahtar(l), sessionStorage: anahtar(s) };
    vm.runInNewContext(m[0] + "\n" + kes(src, "function yerelTemizle(){") + "\n" + kes(src, "function depo(k){") + "\nyerelTemizle();", { window });
    assert.ok(!("smc-viralpro" in l.m), ad + " localStorage");
    assert.ok(!("smc-viralpro" in s.m), ad + " sessionStorage");
    assert.equal(l.m["smc-anon"], "x", "anonim kimlik kalır");
  }
});

test("AX19 aivideo.css: iskelet kipi kit .ck-iskelet görünümünde, seçili çizgi yok, hareket azaltma + forced-colors; ham renk yok", () => {
  const i = AVCSS.indexOf("/* ---------- AX19: Pro ön bilgisiyle şerit iskeleti (yeni sekme)");
  assert.ok(i > 0);
  const b = AVCSS.slice(i);
  assert.ok(b.includes('.av-serit[data-vp-on] .ck-sekme,.av-serit[data-vp-on] .ck-sekme[aria-selected="true"]{border-bottom-color:transparent}'));
  assert.ok(b.includes(".av-serit[data-vp-on] .av-serit-ad,.av-serit[data-vp-on] .av-serit-not{color:transparent;border-radius:var(--ck-r-sm);background:linear-gradient(90deg,var(--ck-skeleton) 0%,var(--ck-skeleton-hi) 50%,var(--ck-skeleton) 100%);background-size:200% 100%;animation:ck-parilti var(--ck-dongu-parilti) linear infinite}"));
  assert.ok(b.includes("@media (prefers-reduced-motion:reduce){.av-serit[data-vp-on] .av-serit-ad,.av-serit[data-vp-on] .av-serit-not{animation:none}}"));
  assert.ok(b.includes("@media (forced-colors:active){.av-serit[data-vp-on] .av-serit-ad,.av-serit[data-vp-on] .av-serit-not{forced-color-adjust:none;color:GrayText;background:GrayText}.av-serit[data-vp-on] .ck-sekme{forced-color-adjust:none;border-bottom-color:Canvas}}"), "yüksek kontrastta seçili çizgi de yok");
  const kod = b.replace(/\/\*[^]*?\*\//g, "");
  assert.equal(/#[0-9a-fA-F]{3,8}\b|!important|z-index|amber|accent/.test(kod), false);
  assert.equal(/height|margin|padding|display/.test(kod), false, "kip ölçü değiştirmez: şerit gerçek boyunda yer tutar");
  /* kit belirteçleri ve animasyon kitte var */
  const KIT = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8"), TOKS = readFileSync(new URL("../../kit/panel/tokens.css", import.meta.url), "utf8");
  assert.ok(KIT.includes("@keyframes ck-parilti") && KIT.includes("var(--ck-skeleton) 0%, var(--ck-skeleton-hi) 50%"));
  assert.ok(TOKS.includes("--ck-skeleton:") && TOKS.includes("--ck-skeleton-hi:"));
  /* HTML: şerit data-viralpro + hidden ile başlar (iskelet kipi hak-cip'te) */
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.match(oku(p), /<div class="ck-sekmeler av-serit" data-viralpro hidden>/, p);
});

test("AX19 ?v: hak-cip.js, ust-hesap.js, smc-hesap.js tüm sayfalarda; aivideo.css + aivideo-vp-kapi.js ai-video TR + EN; eski sürüm yok", () => {
  const V = { "hak-cip.js": ["f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27"], "ust-hesap.js": ["f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26"], "smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55"], "aivideo.css": ["f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65"], "aivideo-vp-kapi.js": ["p110", "p109", "p108", "p107", "p106", "p105", "p104", "p103", "p102", "p101", "p99", "p98", "p97", "p96", "p95", "p94", "p93", "p92", "p91", "p90", "p89", "p88", "p87", "p86", "p85", "p84", "p83", "p82", "p81", "p80", "p79", "p78", "p77", "p76", "p75", "p74", "p73", "p72", "p71", "p70", "p69", "p68", "p67", "p66", "p65", "p64", "p63", "p62", "p61", "p60", "p59", "p58", "p57", "p56", "p55", "p54", "p53", "p52", "p51", "p50", "p49", "p48", "p47", "p46", "p45", "p44", "p43", "p42", "p41", "p40", "p39", "p38", "p37", "p36", "p35", "p34"] };
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [yeni, ...eskiler]] of Object.entries(V)) {
      const re = (v) => new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=${v}"`, "g");
      for (const eski of eskiler) assert.equal((h.match(re(eski)) || []).length, 0, `${p}: ${f}?v=${eski}`);
      assert.equal((h.match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=`, "g")) || []).length, (h.match(re(yeni)) || []).length, `${p}: ${f} tek sürüm`);
      say[f] = (say[f] || 0) + (h.match(re(yeni)) || []).length;
    }
  }
  assert.ok(say["hak-cip.js"] >= 40 && say["ust-hesap.js"] >= 40 && say["smc-hesap.js"] >= 30, JSON.stringify(say));
  assert.equal(say["aivideo.css"], 2, "aivideo.css yalnız ai-video TR + EN");
  assert.equal(say["aivideo-vp-kapi.js"], 2, "aivideo-vp-kapi.js yalnız ai-video TR + EN");
});
