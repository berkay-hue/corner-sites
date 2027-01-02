// node --test src/smc-kabuk-kabukek1.test.mjs — kabukek1 (28.12): kaux1/kaux6/kaux7/ktux9 "Sonraki iş" notlarından dört küçük iş.
// Ağ yok; kaynak okunur, betikler vm'de sahte DOM ile çalışır. Yeni dize yok, metin değişmedi (8. test tabanla karşılaştırır).
// 1) Menü meşgul kuralı: .st-menu [aria-busy] (0,2,0) taban satır kuralınca (0,2,1) eziliyordu; ikinci seçici (0,3,1) tabanı ve :hover'ı
//    geçer. Çıkış yap (#cikis/[data-cikis], 1,1,0) meşgulken de --danger kalır.
// 2) panel.js'teki panel.css yedeği HTML'lerin bağladığı sürümle aynı (kaux1'de f20'de kalmıştı); theme.js'teki panel.js yedeği de aynı.
// 3) CLS: kabuk ipucu (localStorage smc-kabuk-ipucu, oturum anahtarının izine bağlı). ust-hesap.js yazar (ray bağlantıları av/ku/ed,
//    doğrulama uyarısı ve Üret notu yüksekliği, yol|genişlik başına); theme.js ilk boyamadan önce okur (bağlantıları açar,
//    html[data-on-dogrula(-not)] + --on-dogrula(-not)); studyo.css yeri ayırır, uyarı/not gelince ayrılan yer kalkar. Misafirde, başka
//    oturumda ve doğrulanmış üyede hiçbir şey yapılmaz.
// 4) Marka kiti: 2 renk varken "Kaldır" ikisini birden kaldırır (kural hiç ya da 2–5); o durumda Kaldır kural ipucunu okutur.
// İnceleme: (1) uyarının gelmeyeceği yollarda (misafir dalları, 401, ağ/5xx, hesap sayfasında kullanıcısız kutu) ayrılan yer bırakılır;
// (2) kilitli ray bağlantısı ipucuna yazılmaz (theme.js rozetsiz açmaz); (4) 2→0'da durum bölgesi var olan cümleyi duyurur;
// (7) zorunlu renklerde meşgul satır GrayText (Çıkış hariç).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const SC = oku("assets/studyo.css"), PJ = oku("assets/panel.js"), TM = oku("assets/theme.js"), UH = oku("assets/ust-hesap.js"), VK = oku("assets/varlik-kit.js");
const yorumsuz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");

/* basit özgüllük: #id, .sınıf / [öznitelik] / :sözde, etiket; :is()/:not() en yüksek argüman */
function ozgulluk(sec) {
  let a = 0, b = 0, c = 0, s = sec;
  const ic = (x) => x.split(",").map((y) => ozgulluk(y.trim())).reduce((m, v) => (v[0] * 1e6 + v[1] * 1e3 + v[2] > m[0] * 1e6 + m[1] * 1e3 + m[2] ? v : m), [0, 0, 0]);
  for (;;) {
    const m = /:(is|not|where|has)\(/.exec(s); if (!m) break;
    let j = m.index + m[0].length, d = 1; for (; j < s.length && d; j++) { if (s[j] === "(") d++; else if (s[j] === ")") d--; }
    if (m[1] !== "where") { const v = ic(s.slice(m.index + m[0].length, j - 1)); a += v[0]; b += v[1]; c += v[2]; }
    s = s.slice(0, m.index) + " " + s.slice(j);
  }
  s = s.replace(/\[[^\]]*\]/g, () => { b++; return " "; });
  s = s.replace(/::[a-z-]+/g, () => { c++; return " "; });
  s = s.replace(/#[\w-]+/g, () => { a++; return " "; }).replace(/\.[\w-]+/g, () => { b++; return " "; }).replace(/:[a-z-]+/g, () => { b++; return " "; });
  c += (s.match(/(^|[\s>+~])[a-z][\w-]*/g) || []).length;
  return [a, b, c];
}
const buyuk = (x, y) => x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2];

/* ---------- 1) menü meşgul ---------- */
test("1 menü: meşgul satır kuralı taban satırı ve hover'ı geçer (0,3,1, sonra gelir); Çıkış yap (1,1,0) meşgulken de --danger", () => {
  const c = yorumsuz(SC);
  const TABAN = '.st-menu a,.st-menu button:not([role="radio"]){display:flex;';
  const HOVER = '.st-menu a:hover,.st-menu button:not([role="radio"]):hover{background:var(--yuzey-hover);color:var(--ink)}';
  const MESGUL = '.st-menu [aria-busy="true"],.st-menu :is(a,button:not([role="radio"]))[aria-busy="true"]{cursor:progress;color:var(--ink3)}';
  const CIKIS = ".st-menu :is(#cikis,[data-cikis]){color:var(--danger)}";
  for (const k of [TABAN, HOVER, MESGUL, CIKIS]) assert.equal(c.split(k).length - 1, 1, k);
  assert.ok(c.indexOf(TABAN) < c.indexOf(HOVER) && c.indexOf(HOVER) < c.indexOf(MESGUL) && c.indexOf(MESGUL) < c.indexOf(CIKIS), "sıra: taban < hover < meşgul < çıkış");
  assert.deepEqual(ozgulluk('.st-menu button:not([role="radio"])'), [0, 2, 1]);
  assert.deepEqual(ozgulluk('.st-menu [aria-busy="true"]'), [0, 2, 0], "eski tek seçici tabana yeniliyordu");
  const yeni = ozgulluk('.st-menu :is(a,button:not([role="radio"]))[aria-busy="true"]');
  assert.deepEqual(yeni, [0, 3, 1]);
  assert.ok(buyuk(yeni, ozgulluk('.st-menu button:not([role="radio"])')) && buyuk(yeni, ozgulluk(".st-menu a:hover")));
  assert.deepEqual(ozgulluk('.st-menu button:not([role="radio"]):hover'), yeni, "hover ile eşit; meşgul sonra geldiği için kazanır");
  const cikis = ozgulluk(".st-menu :is(#cikis,[data-cikis])");
  assert.deepEqual(cikis, [1, 1, 0]); assert.ok(buyuk(cikis, yeni), "Çıkış yap meşgulken de kırmızı");
  assert.ok(!/:is\(#cikis,\[data-cikis\]\):not\(\[aria-busy/.test(c), "kaux1: meşgulde kırmızı kalır");
  /* menüde amber yok, yeni renk/token yok */
  assert.ok(!/--accent/.test(MESGUL + CIKIS));
  /* inceleme 7: zorunlu renklerde meşgul satır GrayText; Çıkış yap hariç (:not(#cikis,[data-cikis]) → 1,3,1 > 1,1,0) */
  const ZR = '  .st-menu :is(a,button:not([role="radio"]))[aria-busy="true"]:not(#cikis,[data-cikis]){color:GrayText}\n';
  assert.equal(c.split(ZR).length - 1, 1); assert.ok(c.indexOf(CIKIS) < c.indexOf(ZR));
  const fb = c.lastIndexOf("@media (forced-colors:active){", c.indexOf(ZR)); assert.ok(fb > 0 && c.indexOf("\n}", fb) > c.indexOf(ZR), "zorunlu renkler bloğunda");
});

/* ---------- 2) panel.js / theme.js yedek eşliği ---------- */
test("2 eşlik: panel.js panel.css yedeği = HTML'lerin panel.css sürümü; theme.js panel.js yedeği = HTML'lerin panel.js sürümü (TR + EN, hepsi)", () => {
  const surum = (f) => { const s = new Set(); let n = 0; for (const p of HTML) for (const m of oku(p).matchAll(new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g"))) { s.add(m[1]); n++; } return { s: [...s], n }; };
  const pc = surum("panel.css"), pj = surum("panel.js"), tm = surum("theme.js");
  assert.equal(pc.s.length, 1, "panel.css tek sürüm"); assert.equal(pj.s.length, 1); assert.equal(tm.s.length, 1);
  assert.deepEqual([pc.n, pj.n, tm.n], [61, 61, 61]);
  assert.deepEqual(PJ.match(/\/assets\/panel\.css\?v=[a-z0-9]+/g), ["/assets/panel.css?v=" + pc.s[0]]);
  assert.deepEqual(TM.match(/\/assets\/panel\.js\?v=[a-z0-9]+/g), ["/assets/panel.js?v=" + pj.s[0]]);
  assert.deepEqual([pc.s[0], pj.s[0], tm.s[0]], ["f22", "f30", "f30"]); /* dalga1d: panel.js ve theme.js f30 */
});

/* ---------- 3) kabuk ipucu ---------- */
const TOK = "A".repeat(20) + "b_c-" + "9".repeat(19);
const izKod = (src) => { const m = /function iz\(x\)\{[^\n]*?return \(h>>>0\)\.toString\(36\)\}/.exec(src); assert.ok(m, "iz yok"); return m[0]; };
const iz = vm.runInNewContext(izKod(TM) + ";iz");
function depo(ilk = {}) { const m = new Map(Object.entries(ilk)); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), yaz: 0 }; }
const THEME_IPUCU = TM.slice(TM.indexOf("/* kabukek1 CLS:"));

function temaKos({ oturum = TOK, ipucu = null, yol = "/", w = 1280, oturumSession = false } = {}) {
  const ls = depo(), ss = depo();
  if (oturum) (oturumSession ? ss : ls).setItem("smc-oturum", oturum);
  if (ipucu) ls.setItem("smc-kabuk-ipucu", JSON.stringify(ipucu));
  const oz = {}, stil = {}, mo = [], dcl = [];
  const linkler = ["data-aivideo", "data-editor", "data-kutuphane", "data-diger"].map((a) => ({ a, hidden: true }));
  const ray = { nextElementSibling: null, querySelectorAll: (s) => linkler.filter((l) => s.split(",").some((x) => x.includes("[" + l.a + "]"))) };
  const document = { documentElement: { setAttribute: (k, v) => { oz[k] = v; }, style: { setProperty: (k, v) => { stil[k] = v; } } },
    getElementById: (id) => (id === "st-rail" && kos.ray ? ray : null), addEventListener: (t, f) => { if (t === "DOMContentLoaded") dcl.push(f); } };
  class MutationObserver { constructor(f) { this.f = f; this.bagli = false; mo.push(this); } observe() { this.bagli = true; } disconnect() { this.bagli = false; } }
  const kos = { oz, stil, mo, dcl, linkler, ray: false, rayVar() { kos.ray = true; }, rayBitti() { ray.nextElementSibling = {}; } };
  vm.runInNewContext(THEME_IPUCU, { document, window: { innerWidth: w, sessionStorage: ss, localStorage: ls }, sessionStorage: ss, localStorage: ls, location: { pathname: yol }, MutationObserver });
  return kos;
}
test("3a theme.js: ipucu yalnız oturum + eşleşen iz varken; yol|genişlik eşleşirse html[data-on-dogrula(-not)] + --on-dogrula(-not) px", () => {
  const ip = { f: iz(TOK), r: "", d: { "/|1280": 56, "/kutuphane|390": 76.5 }, n: { "/|1280": 76 } };
  let k = temaKos({ ipucu: ip });
  assert.deepEqual(k.oz, { "data-on-dogrula": "", "data-on-dogrula-not": "" });
  assert.deepEqual(k.stil, { "--on-dogrula": "56px", "--on-dogrula-not": "76px" });
  k = temaKos({ ipucu: ip, yol: "/kutuphane", w: 390 }); assert.deepEqual([k.oz, k.stil], [{ "data-on-dogrula": "" }, { "--on-dogrula": "76.5px" }]);
  k = temaKos({ ipucu: ip, oturumSession: true }); assert.ok("data-on-dogrula" in k.oz, "oturum sessionStorage'da da okunur");
  /* misafir (oturum yok), başka oturum (iz tutmaz), başka genişlik/yol, bozuk kayıt, makul olmayan px: hiçbir şey */
  for (const [ad, o] of [["misafir", { oturum: null, ipucu: ip }], ["başka oturum", { oturum: "Z".repeat(43), ipucu: ip }], ["genişlik", { ipucu: ip, w: 1440 }], ["yol", { ipucu: ip, yol: "/hesap/ayarlar" }],
    ["bozuk", { ipucu: null }], ["geçersiz oturum", { oturum: "kisa", ipucu: ip }], ["px", { ipucu: { ...ip, d: { "/|1280": 0 }, n: { "/|1280": 9999 } } }], ["dizgi", { ipucu: { ...ip, d: { "/|1280": "56" }, n: {} } }]]) {
    k = temaKos(o); assert.deepEqual([k.oz, k.stil, k.mo.length], [{}, {}, 0], ad);
  }
});
test("3b theme.js: ray bağlantıları (av/ku/ed) ayrıştırılırken açılır; yalnız ipucundakiler; ray bitince ya da DOMContentLoaded'da gözlemci bırakılır", () => {
  let k = temaKos({ ipucu: { f: iz(TOK), r: "av ed zz" } });
  assert.equal(k.mo.length, 1); assert.equal(k.mo[0].bagli, true);
  k.mo[0].f(); assert.ok(k.linkler.every((l) => l.hidden), "ray henüz yok");
  k.rayVar(); k.mo[0].f();
  assert.deepEqual(k.linkler.map((l) => [l.a, l.hidden]), [["data-aivideo", false], ["data-editor", false], ["data-kutuphane", true], ["data-diger", true]]);
  assert.equal(k.mo[0].bagli, true, "ray bitmeden bırakılmaz"); k.rayBitti(); k.mo[0].f(); assert.equal(k.mo[0].bagli, false);
  k = temaKos({ ipucu: { f: iz(TOK), r: "ku" } }); k.rayVar(); k.dcl.forEach((f) => f());
  assert.deepEqual(k.linkler.filter((l) => !l.hidden).map((l) => l.a), ["data-kutuphane"]); assert.equal(k.mo[0].bagli, false, "DOMContentLoaded'da bırakılır");
  assert.equal(temaKos({ ipucu: { f: iz(TOK), r: "" } }).mo.length, 0, "açılacak yoksa gözlemci yok");
  assert.equal(temaKos({ oturum: null, ipucu: { f: iz(TOK), r: "av" } }).mo.length, 0, "misafirde yok");
  /* yalnız gizli (hidden) ray bağlantısı açılır; kit gizleme kuralını ezen CSS (!important) yok */
  assert.ok(THEME_IPUCU.includes("'.st-rail a.st-link['+A[k]+'][hidden]'"));
  assert.ok(!/!important/.test(yorumsuz(SC).slice(yorumsuz(SC).indexOf("html[data-on-dogrula]"), yorumsuz(SC).indexOf("html[data-on-dogrula]") + 400)));
});

/* ust-hesap.js ipucu yazıcısı: IPUCU tanımından plan bölümüne kadar + ipucuDogrula dinleyicisi */
const UH_IPUCU = UH.slice(UH.indexOf("var IPUCU='smc-kabuk-ipucu'"), UH.indexOf("/* plan tek yerde:"));
function uhKos({ oturum = TOK, ipucu = null, yol = "/", w = 1280, uyari = null, not = null, html = {} } = {}) {
  const ls = depo(); if (ipucu) ls.setItem("smc-kabuk-ipucu", JSON.stringify(ipucu));
  const kok = { oz: { ...html }, stil: {}, hasAttribute(k) { return k in this.oz; }, removeAttribute(k) { delete this.oz[k]; }, style: { removeProperty: (k) => { kok.stil[k] = "silindi"; } } };
  const dinle = {};
  const kutu = (h) => (h == null ? null : { hidden: false, getBoundingClientRect: () => ({ height: h }), getClientRects: () => [1] });
  const uy = kutu(uyari), dn = kutu(not), ic = {}, zam = [];
  const ctx = { tokenAl: () => oturum, depo: (k) => (k === "l" ? ls : null), root: kok, location: { pathname: yol }, window: { innerWidth: w }, setTimeout: (f) => zam.push(f),
    $: (s, k) => (s === "main#icerik" ? ic : s === ".st-dogrula" ? uy : s === "#st-dogrula-not" ? dn : null),
    d: { addEventListener: (t, f) => { dinle[t] = f; } } };
  vm.runInNewContext(UH_IPUCU + ";this.ipucuDogrula=ipucuDogrula;", ctx);
  const oku_ = () => JSON.parse(ls.getItem("smc-kabuk-ipucu") || "null");
  const dog = (u) => { ctx.ipucuDogrula(u); zam.splice(0).forEach((f) => f()); };
  return { ctx, ls, kok, dinle, uy, dn, oku: oku_, dog, zam };
}
test("3c ust-hesap.js: doğrulanmamış üyede uyarı ve not yüksekliği yol|genişlik başına yazılır; doğrulanınca kayıt ve ayrılan yer kalkar", () => {
  assert.equal(izKod(UH), izKod(TM), "iz işlevi iki dosyada aynı");
  let k = uhKos({ uyari: 56, not: 76 });
  k.dog({ email_verified: false });
  assert.deepEqual(k.oku(), { f: iz(TOK), r: "", d: { "/|1280": 56 }, n: { "/|1280": 76 } });
  const once = k.ls.getItem("smc-kabuk-ipucu"); k.ls.setItem = () => assert.fail("değişiklik yokken yazılmaz"); k.dog({ email_verified: false }); assert.equal(k.ls.getItem("smc-kabuk-ipucu"), once);
  /* not, smc-uye dinleyicileri bittikten sonra (zamanlayıcı) ölçülür: studyo-kabuk.js notu aynı olayda sonra çizse de yakalanır */
  k = uhKos({ uyari: 56, not: 76 }); k.ctx.ipucuDogrula({ email_verified: false });
  assert.deepEqual([k.oku().n, k.zam.length], [undefined, 1]); k.zam.splice(0).forEach((f) => f()); assert.deepEqual(k.oku().n, { "/|1280": 76 });
  /* not gizliyse (403 cümlesi #form-not'ta) not yüksekliği yazılmaz */
  k = uhKos({ uyari: 56, not: 76 }); k.dn.hidden = true; k.dog({ email_verified: false }); assert.equal(k.oku().n, undefined);
  /* doğrulandı (true) ya da alan yok: kayıtlar boşalır, html öznitelikleri ve --on-* kalkar */
  for (const u of [{ email_verified: true }, {}]) {
    k = uhKos({ ipucu: { f: iz(TOK), r: "av", d: { "/|1280": 56 }, n: { "/|1280": 76 } }, html: { "data-on-dogrula": "", "data-on-dogrula-not": "" } });
    k.dog(u);
    assert.deepEqual(k.oku(), { f: iz(TOK), r: "av", d: {}, n: {} }); assert.deepEqual(k.kok.oz, {}); assert.deepEqual(k.kok.stil, { "--on-dogrula": "silindi", "--on-dogrula-not": "silindi" });
  }
  /* doğrulanmış üyede kayıt yoksa depoya hiç yazılmaz; oturum yoksa hiçbir şey */
  k = uhKos(); k.dog({ email_verified: true }); assert.equal(k.oku(), null);
  k = uhKos({ oturum: null, uyari: 56 }); k.dog({ email_verified: false }); assert.equal(k.oku(), null);
  /* başka oturumun kaydı yeni izle baştan yazılır (eski px taşınmaz) */
  k = uhKos({ ipucu: { f: "baska", r: "av ku ed", d: { "/x|1": 10 } }, uyari: 56 }); k.dog({ email_verified: false });
  assert.deepEqual(k.oku(), { f: iz(TOK), r: "", d: { "/|1280": 56 } });
  /* en çok 12 kayıt; en eski düşer */
  const d = {}; for (let i = 0; i < 12; i++) d["/s" + i + "|1280"] = 50;
  k = uhKos({ ipucu: { f: iz(TOK), r: "", d }, uyari: 56 }); k.dog({ email_verified: false });
  const sk = Object.keys(k.oku().d); assert.equal(sk.length, 12); assert.ok(!sk.includes("/s0|1280") && sk.includes("/|1280"));
  /* dinleyici: smc-uye her gelişte; üye önceden geldiyse bir kez hemen */
  assert.ok(UH.includes("if(window.smcUye)ipucuDogrula(window.smcUye);d.addEventListener('smc-uye',function(e){ipucuDogrula(e&&e.detail)});"));
});
test("3d ust-hesap.js: ray bağlantıları smc:aivideo/kutuphane/editor sonrasında ipucuna (yalnız açık; kilitli yazılmaz); hata (acik null) değiştirmez", () => {
  const k = uhKos(), ol = (t, x) => k.dinle["smc:" + t]({ detail: x });
  ol("aivideo", { acik: true, kalan: null }); ol("kutuphane", { acik: true, kilit: false }); ol("editor", { acik: true, kilit: false });
  assert.equal(k.oku().r, "av ku ed");
  ol("aivideo", { acik: null }); ol("kutuphane", null); assert.equal(k.oku().r, "av ku ed", "hata son bilineni korur");
  /* inceleme 2: kilitli (Pro rozetli) yazılmaz; theme.js onu rozetsiz açmasın (aynı sekmede hak-cip.js 'k' ile rozetli açar) */
  ol("kutuphane", { acik: false, kilit: true }); assert.equal(k.oku().r, "av ed");
  ol("aivideo", { acik: false }); ol("editor", { acik: false, kilit: true }); assert.equal(k.oku().r, "");
  ol("kutuphane", { acik: true, kilit: false }); assert.equal(k.oku().r, "ku");
  const n = uhKos({ oturum: null }); n.dinle["smc:aivideo"]({ detail: { acik: true } }); assert.equal(n.oku(), null, "misafirde yazılmaz");
  /* kişisel veri yok: yalnız f/r/d/n alanları */
  assert.deepEqual(Object.keys(k.oku()).sort(), ["d", "f", "r"]);
});
test("3f inceleme 1: uyarı gelmeyecekse ayrılan yer kalkar — Stüdyo meIsle misafir dalları, 401 (kayıt da silinir), ağ/5xx; hesap sayfasında kutu kullanıcısız açılınca", () => {
  /* yerBirak kayda dokunmaz; ipucuSil kaydı siler */
  const ip = { f: iz(TOK), r: "av", d: { "/|1280": 56 }, n: { "/|1280": 76 } }, H = { "data-on-dogrula": "", "data-on-dogrula-not": "" };
  const k = uhKos({ ipucu: ip, html: H }); vm.runInContext("yerBirak()", k.ctx);
  assert.deepEqual(k.kok.oz, {}); assert.deepEqual(k.kok.stil, { "--on-dogrula": "silindi", "--on-dogrula-not": "silindi" }); assert.deepEqual(k.oku(), ip, "yerBirak kaydı korur");
  vm.runInContext("ipucuSil()", k.ctx); assert.equal(k.oku(), null, "ipucuSil kaydı siler");
  /* meIsle dalları (kaynak): 401 → yerBirak + ipucuSil (giriş kapısı yönlendirmesinden önce); 403 origin/404/503 → yerBirak; ağ/5xx → yerBirak;
     API ya da oturum yoksa misafir → yerBirak. 200 dalı dokunmaz (ipucuDogrula 'smc-uye' ile karar verir) */
  const ME = UH.slice(UH.indexOf("function meIsle(j){"), UH.indexOf("/* kaux2 (GÜV-1, YENİ-1, VE-1)"));
  assert.ok(ME.includes("if(j._s===401){tokenSil();yerelTemizle();yerBirak();ipucuSil();"));
  assert.ok(ME.includes("j._s===404||(j._s===503&&j.error==='not_ready')){yerBirak();durum('misafir');uyelikYaz('kapali');return}"));
  assert.ok(ME.includes("  yerBirak();meHata=true;\n}"), "ağ/5xx");
  assert.ok(!ME.split("\n")[1].includes("yerBirak"), "200 dalı yer bırakmaz");
  assert.ok(UH.includes("if(!API||!tokenAl()){yerBirak();durum('misafir');uyelikYokla();return}"));
  /* hesap sayfası: [data-oturum] kutusu açılınca doğrulanmamış üye yoksa bırakılır */
  const HB = UH.slice(UH.indexOf("if(!ust&&$('#hesap-menu')&&(root.hasAttribute('data-on-dogrula')"), UH.indexOf("menuKur();teklifKur();studyoBasla();"));
  assert.ok(HB.length > 100 && HB.length < 1200, "hesap bloğu");
  function hesapKos({ html = H, gizli = true } = {}) {
    const kok = { oz: { ...html }, hasAttribute(a) { return a in this.oz; } }; const s = { birak: 0, gozcu: null };
    const kutu = { hidden: gizli };
    class MutationObserver { constructor(f) { this.f = f; s.gozcu = this; } observe(n, o) { this.n = n; this.o = o; this.bagli = true; } disconnect() { this.bagli = false; } }
    const win = {};
    vm.runInNewContext(HB, { ust: null, root: kok, window: win, MutationObserver, yerBirak: () => s.birak++, $: (q) => (q === "#hesap-menu" ? {} : q === "[data-oturum]" ? kutu : null) });
    s.ac = (u) => { win.smcUye = u; kutu.hidden = false; s.gozcu.f(); };
    return s;
  }
  /* kapalı / hata: kutu kullanıcısız açılır → bırakılır */
  let h = hesapKos(); assert.equal(h.gozcu.bagli, true); assert.deepEqual(JSON.parse(JSON.stringify(h.gozcu.o)), { attributes: true, attributeFilter: ["hidden"] });
  h.ac(undefined); assert.deepEqual([h.birak, h.gozcu.bagli], [1, false]);
  /* doğrulanmamış üye: kalır (uyarı gelir); doğrulanmış: bırakılır (yerSil zaten kaldırmıştı) */
  h = hesapKos(); h.ac({ email_verified: false }); assert.equal(h.birak, 0);
  h = hesapKos(); h.ac({ email_verified: true }); assert.equal(h.birak, 1);
  /* kutu baştan açıksa hemen bakılır; ayrılan yer yoksa hiç kurulmaz */
  assert.equal(hesapKos({ gizli: false }).birak, 1);
  assert.equal(hesapKos({ html: {} }).gozcu, null);
});
test("3e studyo.css: yer yalnız html[data-on-dogrula(-not)] altında ayrılır; uyarı/not gelince kalkar; boş not yeri görünmez", () => {
  const c = yorumsuz(SC);
  const A = 'html[data-on-dogrula] main#icerik:not(:has(>.st-dogrula))::before{content:"";display:block;block-size:var(--on-dogrula,0px);margin:0 0 var(--g3)}';
  const N = 'html[data-on-dogrula-not] #form-not:empty:not(#st-dogrula-not+#form-not){display:block;block-size:var(--on-dogrula-not,0px);min-block-size:0;padding:0;border:0;background:none;box-shadow:none}';
  for (const k of [A, N]) assert.equal(c.split(k).length - 1, 1, k);
  assert.ok(c.indexOf(".st-dogrula{margin:0 0 var(--g3)}") < c.indexOf(A), "ayrılan yer uyarıyla aynı alt boşluk");
  assert.equal((c.match(/data-on-dogrula/g) || []).length, 2, "başka yerde kullanılmaz");
  /* ust-hesap.js uyarıyı main#icerik'in ilk çocuğu .st-dogrula, studyo-kabuk.js notu #form-not'tan hemen önce #st-dogrula-not olarak koyar */
  assert.ok(UH.includes("n.className='not not-uyari st-dogrula'") && UH.includes("ic.insertBefore(n,ic.firstChild);"));
  const SK = oku("assets/studyo-kabuk.js");
  assert.ok(SK.includes("dogrulaNotEl.id='st-dogrula-not';") && SK.includes("formNotEl.parentNode.insertBefore(dogrulaNotEl,formNotEl)"));
});

/* ---------- 4) marka kiti: Kaldır ---------- */
function belgeKur(en = false) {
  const d = { activeElement: null };
  function oge(tag) {
    const o = { tagName: String(tag).toUpperCase(), nodeType: 1, hidden: false, ozn: {}, cocuk: [], ust: null, _t: "", dinle: {}, value: "", files: null, tabIndex: 0, odak: 0, sinif: new Set(),
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on === undefined) on = !o.sinif.has(k); if (on) o.sinif.add(k); else o.sinif.delete(k); return on; }, contains: (k) => o.sinif.has(k) },
      setAttribute(k, v) { if (k === "class") o.className = v; else o.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? o.className : (k in o.ozn ? o.ozn[k] : null); },
      removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      toggleAttribute(k, v) { if (v === undefined) v = !(k in o.ozn); if (v) o.ozn[k] = ""; else delete o.ozn[k]; return v; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      insertBefore(x, ref) { if (x.ust) x.remove(); x.ust = o; const i = ref ? o.cocuk.indexOf(ref) : -1; if (i < 0) o.cocuk.push(x); else o.cocuk.splice(i, 0, x); return x; },
      remove() { if (o.ust) { const p = o.ust; p.cocuk = p.cocuk.filter((c) => c !== o); o.ust = null; } },
      get isConnected() { let x = o; while (x.ust) x = x.ust; return x === d.body; },
      get firstChild() { return o.cocuk[0] || null; },
      get nextSibling() { if (!o.ust) return null; const s = o.ust.cocuk; return s[s.indexOf(o) + 1] || null; },
      addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); },
      removeEventListener(t, f) { o.dinle[t] = (o.dinle[t] || []).filter((x) => x !== f); },
      yay(t, e = {}) { const ev = { type: t, target: o, preventDefault() { ev.dp = true; }, stopPropagation() {}, ...e }; (o.dinle[t] || []).slice().forEach((f) => f(ev)); return ev; },
      replaceChild(x, eski) { const i = o.cocuk.indexOf(eski); if (x.ust) x.remove(); x.ust = o; if (i >= 0) { o.cocuk[i] = x; eski.ust = null; } else o.cocuk.push(x); return eski; },
      click() { return o.yay("click"); }, focus() { o.odak++; d.activeElement = o; }, scrollIntoView() {} };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o._t = String(v); o.cocuk.forEach((c) => (c.ust = null)); o.cocuk = []; } });
    return o;
  }
  d.createElement = (t) => oge(t);
  d.createElementNS = (ns, t) => { const o = oge(t); o.ns = ns; return o; };
  d.body = oge("body");
  d.documentElement = { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) };
  d.querySelector = (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : null);
  d.addEventListener = () => {}; d.removeEventListener = () => {};
  return d;
}
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sinifli = (o, s) => ara(o, (x) => x.sinif && x.sinif.has(s));
const metinli = (o, t) => ara(o, (x) => x.tagName === "BUTTON" && x._t === t);
const bekle = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
function vkKur({ en = false, renkler }) {
  const d = belgeKur(en), istek = [], kirliler = [];
  const kit = { logo_id: null, logo_koyu_id: null, renkler, font_baslik: null, font_govde: null, updated_at: "2026-12-28 10:00:00" };
  const win = { document: d, sessionStorage: { getItem: () => "tok" }, localStorage: { getItem: () => null, setItem() {} }, location: { hash: "" }, setTimeout, clearTimeout,
    ck: { toast() {} }, smcBirincil: () => {}, ckModul: {}, smcVarlik: { blobUrl: (id) => Promise.resolve("blob:x/" + id) },
    fetch: (url, o) => { const g = o.body ? JSON.parse(o.body) : null; istek.push({ y: o.method, g });
      const bad = o.method === "PUT" && g && g.renkler && g.renkler.length === 1;
      return Promise.resolve({ ok: !bad, status: bad ? 400 : 200, json: () => Promise.resolve(bad ? { ok: false, error: "bad_input", field: "renkler" } : { kit: o.method === "PUT" ? { ...kit, ...g } : kit, fontlar: ["sans", "serif"] }) }); } };
  win.window = win; vm.createContext(win); vm.runInContext(VK, win);
  const ozet = d.createElement("span"); ozet.className = "vk-kit-ac__ipucu";
  const kk = win.smcKit.kartKur({ ozet, bildir() {}, kirliDegisti: (v) => kirliler.push(v), kitDegisti() {}, korunan: () => [], yukleAc() {}, listeTazele() {} });
  d.body.appendChild(kk.kok);
  return { d, win, kk, istek, kirliler };
}
const kaldirlar = (t, en) => metinli(t.kk.kok, en ? "Remove" : "Kaldır").filter((b) => b.ust && b.ust.sinif.has("vk-kit-renk"));
const hexler = (t) => sinifli(t.kk.kok, "vk-kit-hex").map((x) => x.value);
test("4a kit: 2 renk varken Kaldır ikisini birden kaldırır (hiç renk, geçerli), odak Renk ekle'de, kart kirli; kayıt renkler [] gönderir, kural hatası yok", async () => {
  for (const en of [false, true]) for (const hangi of [0, 1]) {
    const t = vkKur({ en, renkler: ["#FFB71B", "#1B1F24"] }); await bekle();
    assert.deepEqual(hexler(t), ["#FFB71B", "#1B1F24"]);
    kaldirlar(t, en)[hangi].click();
    assert.deepEqual(hexler(t), [], "iki satır birden kalktı");
    assert.equal(t.d.activeElement, metinli(t.kk.kok, en ? "Add color" : "Renk ekle")[0], "odak Renk ekle");
    assert.equal(t.kirliler.at(-1), true);
    assert.equal(t.win.smcKit.renkDenetle(hexler(t)).ok, true);
    metinli(t.kk.kok, en ? "Save" : "Kaydet")[0].click(); await bekle();
    const put = t.istek.filter((x) => x.y === "PUT"); assert.equal(put.length, 1); assert.deepEqual(put[0].g.renkler, []);
    assert.equal(sinifli(t.kk.kok, "vk-kit-hata").filter((x) => !x.hidden).length, 0, "kural hatası yok");
  }
  /* inceleme 4: iki satır birden gidince durum bölgesi (role=status) var olan "Kaydedilmemiş değişiklik var" cümlesini duyurur */
  for (const en of [false, true]) {
    const t = vkKur({ en, renkler: ["#FFB71B", "#1B1F24"] }); await bekle();
    const durum = ara(t.kk.kok, (x) => x.ozn && x.ozn.role === "status")[0];
    kaldirlar(t, en)[0].click(); assert.equal(durum.textContent, en ? "You have unsaved changes" : "Kaydedilmemiş değişiklik var");
    const u = vkKur({ en, renkler: ["#FFB71B", "#1B1F24", "#2F6FED"] }); await bekle();
    const d2 = ara(u.kk.kok, (x) => x.ozn && x.ozn.role === "status")[0]; kaldirlar(u, en)[0].click(); assert.equal(d2.textContent, "", "tek satır silmede duyuru yok");
  }
});
test("4b kit: 3+ renkte Kaldır yalnız o satırı kaldırır; 2'ye inince Kaldır düğmeleri kural ipucunu okutur (aria-describedby), 3'te okutmaz", async () => {
  const t = vkKur({ renkler: ["#FFB71B", "#1B1F24", "#2F6FED"] }); await bekle();
  assert.ok(kaldirlar(t).every((b) => b.getAttribute("aria-describedby") === null), "3 renkte ipucu bağı yok");
  kaldirlar(t)[1].click();
  assert.deepEqual(hexler(t), ["#FFB71B", "#2F6FED"]);
  assert.equal(t.d.activeElement, sinifli(t.kk.kok, "vk-kit-hex")[1], "odak sonraki satırın HEX alanında");
  assert.ok(kaldirlar(t).every((b) => b.getAttribute("aria-describedby") === "vk-kit-renk-ip"), "2 renkte kural ipucu");
  assert.deepEqual(kaldirlar(t).map((b) => b.getAttribute("aria-label")), ["1. rengi kaldır", "2. rengi kaldır"], "etiket aynı (yeni dize yok)");
  metinli(t.kk.kok, "Renk ekle")[0].click(); assert.equal(hexler(t).length, 3);
  assert.ok(kaldirlar(t).every((b) => b.getAttribute("aria-describedby") === null), "3'e çıkınca bağ kalkar");
  /* ipucu metni ve kural aynı */
  assert.ok(VK.includes("L('Ya hiç renk ya da 2–5 renk. HEX biçimi: #FFB71B.','Either no colors or 2–5 colors. HEX format: #FFB71B.'),{id:'vk-kit-renk-ip'}"));
  assert.ok(t.win.smcKit.renkDenetle(["#FFB71B"]).ok === false, "tek renk hâlâ geçersiz (sunucu kuralı)");
});

/* ---------- 5) metin değişmedi + ?v ---------- */
/* taban: bu testi ekleyen commit'in atası (commit öncesi HEAD). Yalnız uçtaki commit'lerin hepsi kabukek1'inken (konu satırında
   "kabukek1" ya da "Kabuk ek 1") karşılaştırılır; sonraki işler metinleri bilerek değiştirebilir, o zaman test atlanır (zaman bombası olmaz). */
const AG = fileURLToPath(new URL("../..", import.meta.url));
const git = (...a) => execFileSync("git", ["-C", AG, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });
function tabanBul() {
  try {
    const bas = git("rev-parse", "HEAD").trim(), ekl = git("log", "--diff-filter=A", "--format=%H", "--", "form-worker/src/smc-kabuk-kabukek1.test.mjs").trim().split("\n").pop();
    if (!ekl) return bas; /* henüz commit edilmedi */
    const konular = git("log", "--format=%s", ekl + "^..HEAD").trim().split("\n");
    return konular.every((k) => /kabukek1|Kabuk ek 1/.test(k)) ? ekl + "^" : null;
  } catch { return null; }
}
const TABAN = tabanBul();
function tabanOku(p) { try { return git("show", TABAN + ":sites/app.socialmediacorner.co/" + p); } catch { return null; } }
const dizeler = (src) => [...src.matchAll(/\b(?:T|L)\(('(?:[^'\\]|\\.)*'),('(?:[^'\\]|\\.)*')\)/g)].map((m) => m[1] + "|" + m[2]).sort();
test("5 metin: değişen betiklerde T()/L() dizeleri tabanla aynı (yeni dize yok); HTML'ler ?v dışında bayt bayt aynı (hak/kota/ödeme/yasal dahil)", (t) => {
  if (!TABAN || tabanOku("index.html") == null) { t.skip("kabukek1 commit'i uçta değil ya da git yok"); return; }
  for (const f of ["assets/ust-hesap.js", "assets/varlik-kit.js", "assets/theme.js", "assets/panel.js", "assets/aivideo.js", "assets/editor-ses.js", "assets/studyo-kurgu-ek.js"]) {
    assert.deepEqual(dizeler(oku(f)), dizeler(tabanOku(f)), f);
  }
  const vsiz = (h) => h.replace(/\?v=[a-z0-9.]+/g, "?v=");
  for (const p of HTML) { const eski = tabanOku(p); if (eski != null) assert.equal(vsiz(oku(p)), vsiz(eski), p); }
});
test("6 ?v: değişen dosyalar tüm yükleyicilerde tek ve yeni sürüm; eski sürüm hiçbir HTML'de ve yükleyici sabitinde yok", () => {
  /* [yeni, eski (main ve ilk tur), yükleyen HTML] */
  const V = { "studyo.css": ["f62", ["f49", "f50", "f51", "f52", "f53", "f54", "f55", "f56", "f57", "f58", "f59", "f60", "f61"], 55], "panel.js": ["f30", ["f23", "f24", "f25", "f26", "f27"], 61], "theme.js": ["f30", ["f23", "f24", "f25", "f26", "f27"], 61], "ust-hesap.js": ["f59", ["f51", "f52", "f53", "f54", "f58"], 45], "varlik-kit.js": ["f11", ["f3", "f4", "f5"], 2], "aivideo.js": ["f105", ["f104", "f92", "f93", "f94"], 2], "editor-ses.js": ["f14", ["f6", "f7", "f8"], 2], "studyo-kurgu-ek.js": ["f55", ["f54", "f53", "f52", "f51", "f50", "f49", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f25", "f26", "f27", "f32", "f33"], 4] };
  for (const [f, [y, es, n]] of Object.entries(V)) {
    let say = 0;
    for (const p of HTML) { const m = oku(p).match(new RegExp(`/assets/${f.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || []; if (!m.length) continue; assert.deepEqual(m, [`/assets/${f}?v=${y}`], p + " " + f); say++; }
    assert.equal(say, n, f);
    for (const e of es) assert.ok(!HTML.some((p) => oku(p).includes(`/assets/${f}?v=${e}"`)), f + " eski " + e);
  }
  assert.ok(oku("assets/aivideo.js").includes("var KIT_V='f11';") && oku("assets/studyo-kurgu-ek.js").includes("KIT_V='f11'") && oku("assets/editor-ses.js").includes("Y('varlik-kit.js','f11')"));
  assert.ok(TM.includes("s.src='/assets/panel.js?v=f30'") && PJ.includes("cssLink.href='/assets/panel.css?v=f22'"));
  for (const [f, v] of [["varlik-kit.js", "f11"], ["editor-ses.js", "f14"]]) assert.ok(oku("assets/" + f).startsWith(`/* ${f}?v=${v} `), f + " başlığı");
});
