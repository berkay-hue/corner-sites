// node --test src/smc-kabuk-kbtakip.test.mjs — iki sahipsiz kabuk maddesi (gbux12 PR.md bulgu 3; byux13 PR.md Sonraki iş). Ağ yok.
// 1) palet.js: paleti açan tıklamanın çift tık / çift dokunuştaki ikinci yarısı (modal açıldığı için arka plana, Kapat'a ya da bir satıra düşer)
//    paleti kapatmaz, satır çalıştırmaz, odak aramada kalır. Pencere: açılıştan sonraki 400 ms ya da açılışı yapan çoklu tıklama (detail > 1,
//    1,5 sn içinde, açan tıklamanın yerinde). Pencere yalnız işaretçiyle açılışta (Ctrl/⌘K, "/", klavye tıklamasında yok). Klavyeyle
//    tetiklenen tıklama (detail 0), Esc, sonraki tek tıklama ve odak dönüşü aynen. vm + küçük sahte DOM.
// 2) aivideo.js ptYerel: "Videoya çevir" (?kaynak=d:<id>) Blog'da bu tarayıcıda düzenlenmiş gövdeyi (kabuk son kaydı studyo-son-blog) brife
//    govde olarak yollar; başka taslak/dil, eski kayıt, düzenlenmemiş ya da bozuk kayıtta '' (Geçmiş'teki ilk hâl). Eski sunucu 413'te govde'siz
//    yeniden istenir. Sunucu tarafı aivideo-posttan.test.mjs "kbtakip" testlerinde.
// 3) ?v: palet.js f25 → ust-hesap.js f34 (43 sayfa); aivideo.js f88 (TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const PV = oku("assets/palet-veri.js"), PL = oku("assets/palet.js"), UH = oku("assets/ust-hesap.js"), AV = oku("assets/aivideo.js");
const SB = oku("assets/studyo-blog.js"), SK = oku("assets/studyo-kabuk.js");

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
async function paletKur({ en = false } = {}) {
  const { d, El } = dom();
  d.documentElement.setAttribute("lang", en ? "en" : "tr");
  const saat = { t: 10000 }, gidilen = [], tema = [];
  const location = { href: "https://app.socialmediacorner.co/genel-bakis", origin: "https://app.socialmediacorner.co", hostname: "app.socialmediacorner.co", hash: "", assign: (u) => gidilen.push(u) };
  const ctx = { document: d, location, URL, sessionStorage: { getItem: () => null }, matchMedia: () => ({ matches: true }), ckTema: { kaydet: (t) => tema.push(t) },
    performance: { now: () => saat.t } };
  ctx.window = ctx;
  ctx.ckModulAl = () => { vm.runInContext(PV, ctx); return Promise.resolve(); };
  vm.createContext(ctx);
  vm.runInContext(PL, ctx);
  const acan = new El("button"); acan.id = "hesap-dugme"; d.body.appendChild(acan);
  /* varsayılan: açılış (500, 30)'daki fare tıklamasıyla (window.event); ev null → olay yok (soğuk açılış) */
  const ac = async (ev = { type: "click", detail: 1, clientX: 500, clientY: 30 }) => { ctx.event = ev || undefined; ctx.smcPalet.ac(acan); ctx.event = undefined; await new Promise((r) => setImmediate(r)); };
  await ac();
  const dlg = d.body.childNodes.find((c) => c.tagName === "DIALOG");
  const q = dlg.querySelector(".pal-q"), kb = dlg.querySelector(".pal-kapat");
  /* sahte dikdörtgen 0..100: (500, 30) arka plandır */
  const arka = (detail = 1) => { const m = dlg.yay("mousedown", { detail, clientX: 500, clientY: 30 }); const c = dlg.yay("click", { detail, clientX: 500, clientY: 30 }); return { m, c }; };
  /* kaux6: boş sorguda Tema satırları listelenmez (yalnız aramada); "tema" yazılınca ilk satır Tema: Açık (sayfadan çıkarmayan satır) */
  const ilkSatir = () => { q.value = "tema"; q.yay("input"); return dlg.querySelectorAll(".pal-o")[0]; };
  return { ctx, d, dlg, q, kb, acan, saat, gidilen, tema, ac, arka, ilkSatir };
}

/* ---------- 1) çift tık / çift dokunuş ---------- */
for (const en of [false, true]) {
  test(`${en ? "EN" : "TR"} açılıştan sonraki 400 ms içinde arka plan tıklaması paleti kapatmaz, basış odağı aramadan almaz; sonraki tek tıklama kapatır, odak açana döner`, async () => {
    const P = await paletKur({ en });
    assert.equal(P.dlg.open, true); assert.equal(P.d.activeElement, P.q);
    P.saat.t += 120;
    const { m } = P.arka(1);
    assert.equal(P.dlg.open, true, "çift dokunuşun ikinci yarısı kapatmaz");
    assert.equal(m.defaultPrevented, true, "mousedown odağı aramadan almaz");
    assert.equal(P.d.activeElement, P.q);
    P.saat.t += 400;
    const s = P.arka(1);
    assert.equal(s.m.defaultPrevented, false, "pencere geçtikten sonra basış olağan");
    assert.equal(P.dlg.open, false, "sonraki tek tıklama kapatır");
    assert.equal(P.d.activeElement, P.acan, "odak açan öğeye döner");
  });
}

test("çoklu tıklama: açılışı yapan çift tıklamanın ikinci yarısı (detail 2) yavaş çift tıkta da (400 ms – 1,5 sn) yok sayılır; 1,5 sn'den sonra detail 2 de kapatır", async () => {
  const P = await paletKur();
  P.saat.t += 700;
  P.arka(2);
  assert.equal(P.dlg.open, true, "yavaş çift tık (700 ms) kapatmaz");
  P.arka(3);
  assert.equal(P.dlg.open, true, "üçlü tık da");
  P.saat.t += 1000;
  P.arka(2);
  assert.equal(P.dlg.open, false, "1,5 sn'den sonra arka plan yine kapatır");
});

test("ikinci yarı Kapat'a düşerse kapatmaz, odak aramaya döner; klavyeyle (detail 0) Kapat hemen çalışır; pencereden sonra tek dokunuş kapatır", async () => {
  const P = await paletKur();
  P.saat.t += 100;
  P.kb.focus(); P.kb.yay("click", { detail: 1 });
  assert.equal(P.dlg.open, true); assert.equal(P.d.activeElement, P.q, "odak aramada");
  P.kb.yay("click", { detail: 0 });
  assert.equal(P.dlg.open, false, "klavye tıklaması yok sayılmaz"); assert.equal(P.d.activeElement, P.acan);
  await P.ac(); P.saat.t += 450;
  P.kb.yay("click", { detail: 1 });
  assert.equal(P.dlg.open, false, "pencere geçince tek dokunuş kapatır (gbux11)"); assert.equal(P.d.activeElement, P.acan);
});

test("ikinci yarı bir satıra düşerse satır çalışmaz (tema değişmez, sayfadan çıkılmaz); pencereden sonra tıklama satırı çalıştırır", async () => {
  const P = await paletKur();
  const o = P.ilkSatir();
  assert.ok(o, "satır var");
  P.saat.t += 80;
  o.yay("click", { detail: 2 });
  assert.equal(P.dlg.open, true); assert.deepEqual(P.tema, []); assert.deepEqual(P.gidilen, []);
  P.saat.t += 2000;
  o.yay("click", { detail: 1 });
  assert.equal(P.dlg.open, false, "ilk satır (Tema: Açık) çalıştı");
  assert.deepEqual(P.tema, ["acik"]);
});

test("Esc pencere içinde de kapatır; yeniden açılış pencereyi yeniden başlatır; arama içindeki tıklamaya dokunulmaz", async () => {
  const P = await paletKur();
  P.saat.t += 50;
  const e = P.q.yay("keydown", { key: "Escape" });
  assert.ok(e.defaultPrevented); assert.equal(P.dlg.open, false); assert.equal(P.d.activeElement, P.acan);
  P.saat.t += 5000; await P.ac();
  P.saat.t += 100; P.arka(1);
  assert.equal(P.dlg.open, true, "yeni açılışın penceresi");
  const m = P.q.yay("mousedown", { detail: 1 });
  assert.equal(m.defaultPrevented, false, "arama alanında basış olağan (hedef dialog değil)");
});

test("pencere yalnız işaretçiyle açılışta: Ctrl/⌘K ya da \"/\" (keydown) ve klavye tıklaması (detail 0) ile açılınca hemen gelen tıklama çalışır", async () => {
  for (const ev of [{ type: "keydown", key: "k" }, { type: "click", detail: 0 }]) {
    const P = await paletKur();
    P.dlg.open = false; await P.ac(ev);
    assert.equal(P.dlg.open, true);
    P.saat.t += 100; P.arka(1);
    assert.equal(P.dlg.open, false, `${ev.type}/${ev.detail}: arka plan hemen kapatır`);
    await P.ac(ev); P.saat.t += 100;
    const o = P.ilkSatir(); o.yay("click", { detail: 1, clientX: 50, clientY: 60 });
    assert.deepEqual(P.tema, ["acik"], `${ev.type}/${ev.detail}: satır hemen çalışır`);
  }
});

test("çoklu tıklama yalnız açan tıklamanın yerinde yok sayılır: pencereden sonra bir satıra çift tık (başka yer, detail 2) çalışır", async () => {
  const P = await paletKur();
  P.saat.t += 700;
  P.ilkSatir().yay("click", { detail: 2, clientX: 50, clientY: 60 });
  assert.equal(P.dlg.open, false); assert.deepEqual(P.tema, ["acik"]);
});

test("soğuk açılış (olay yok): açan [data-palet] / hesap düğmesiyse pencere kurulur, konum bilinmediğinden çoklu tıklama her yerde yok sayılır; başka öğeyse kurulmaz", async () => {
  const P = await paletKur();
  P.kb.yay("click", { detail: 0 });
  P.acan.matches = (s) => s === 'button[data-palet=""],#hesap-dugme';
  await P.ac(null); P.saat.t += 700;
  P.ilkSatir().yay("click", { detail: 2, clientX: 50, clientY: 60 });
  assert.equal(P.dlg.open, true, "soğuk açılışta detail 2 yok sayılır"); assert.deepEqual(P.tema, []);
  P.kb.yay("click", { detail: 0 });
  P.acan.matches = () => false;
  await P.ac(null); P.saat.t += 100; P.arka(1);
  assert.equal(P.dlg.open, false, "klavyeyle soğuk açılışta pencere yok");
});

test("palet.js kaynak: erken() tek yerde, arka plan + Kapat + satır tıklamasında; acT showModal'dan hemen sonra; satır içi stil / HTML dizesi yok", () => {
  assert.ok(PL.includes("var ERKEN_MS=400,ERKEN_COK_MS=1500,ERKEN_YAKIN=24;"));
  assert.ok(PL.includes("function erken(e){if(!e||e.detail===0)return false;var t=an()-acT;if(t<ERKEN_MS)return true;"));
  assert.ok(PL.includes("if(v&&v.type)return v.type==='click'&&v.detail>0?v:null;"), "pencere yalnız işaretçi tıklamasıyla açılışta");
  assert.ok(PL.includes("dlg.addEventListener('click',function(e){if(e.target!==dlg||erken(e))return;"));
  assert.ok(PL.includes("dlg.addEventListener('mousedown',function(e){if(e.target===dlg&&erken(e))e.preventDefault()});"));
  assert.ok(PL.includes("kb.addEventListener('click',function(e){if(erken(e)){q.focus();return}kapat()});"));
  assert.ok(PL.includes("if(!o||erken(e))return;var x=GOR[+o.getAttribute('data-i')];if(x)x.calis()"));
  assert.ok(PL.includes("try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}\n  var ia=isaretciAcilis(o);acT=ia?an():-1e9;"));
  assert.equal((PL.match(/erken\(e\)/g) || []).length, 5, "tanım + 4 çağrı");
  assert.ok(!/\.style\.|innerHTML|insertAdjacentHTML/.test(PL));
});

/* ---------- 2) Videoya çevir: düzenlenmiş blog gövdesi ---------- */
function ptYerelAl(en = false) {
  const i = AV.indexOf("function ptYerel(pk){"), j = AV.indexOf(".join(''):''}", i);
  assert.ok(i > 0 && j > i, "ptYerel bulunur");
  const kod = AV.slice(i, j + ".join(''):''}".length);
  const depo = {};
  const ctx = { w: { localStorage: { getItem: (k) => (k in depo ? depo[k] : null) } }, EN: en, Date, JSON, Array, String };
  vm.createContext(ctx); vm.runInContext(kod, ctx);
  return { f: (pk) => ctx.ptYerel(pk), depo };
}
const KAYIT = (o = {}) => ({ v: 1, ts: Date.now() - 3600e3, lang: "tr", r: { drafts: [{ title: "Churn", meta: "m", text: "## Yeni\n\nDÜZENLENMİŞ", sunucu: "## Eski\n\nİLK", ...(o.d || {}) }], draft_ids: [555] }, q: {}, media: null, ...o.k });

test("ptYerel: aynı taslak + aynı dil + düzenlenmiş gövde → düzenlenmiş Markdown (kırpılmış); EN sayfada EN kaydı", () => {
  const { f, depo } = ptYerelAl();
  depo["studyo-son-blog"] = JSON.stringify(KAYIT({ d: { text: "  ## Yeni\n\nDÜZENLENMİŞ  " } }));
  assert.equal(f("d:555"), "## Yeni\n\nDÜZENLENMİŞ");
  const E = ptYerelAl(true);
  E.depo["studyo-son-blog"] = JSON.stringify(KAYIT({ k: { lang: "en" } }));
  assert.equal(E.f("d:555"), "## Yeni\n\nDÜZENLENMİŞ");
  E.depo["studyo-son-blog"] = JSON.stringify(KAYIT());
  assert.equal(E.f("d:555"), "", "TR kaydı EN sayfada kullanılmaz");
});

test("ptYerel: kayıt yok / başka taslak / k: ve j: / düzenlenmemiş / ilk hâli yok / eski ya da ileri tarihli / bozuk JSON / v≠1 → '' (Geçmiş'teki ilk hâl)", () => {
  const { f, depo } = ptYerelAl();
  assert.equal(f("d:555"), "", "kayıt yok");
  depo["studyo-son-blog"] = JSON.stringify(KAYIT());
  assert.equal(f("d:556"), "", "başka taslak");
  assert.equal(f("k:555"), ""); assert.equal(f("j:555"), ""); assert.equal(f(""), ""); assert.equal(f(null), "");
  for (const [ad, k] of [
    ["düzenlenmemiş", KAYIT({ d: { text: "## Eski\n\nİLK", sunucu: " ## Eski\n\nİLK " } })],
    ["ilk hâli yok (İlk hâline dön sonrası)", (() => { const x = KAYIT(); delete x.r.drafts[0].sunucu; return x; })()],
    ["boş metin", KAYIT({ d: { text: "   " } })],
    ["3 günden eski", KAYIT({ k: { ts: Date.now() - 3 * 864e5 - 1000 } })],
    ["ileri tarihli", KAYIT({ k: { ts: Date.now() + 120e3 } })],
    ["v 2", KAYIT({ k: { v: 2 } })],
    ["draft_ids yok", KAYIT({ k: { r: { drafts: [{ text: "a", sunucu: "b" }] } } })],
  ]) { depo["studyo-son-blog"] = JSON.stringify(k); assert.equal(f("d:555"), "", ad); }
  depo["studyo-son-blog"] = "{bozuk";
  assert.equal(f("d:555"), "", "bozuk JSON");
  depo["studyo-son-blog"] = JSON.stringify(KAYIT({ k: { r: { drafts: [{ text: "x", sunucu: "y" }], draft_ids: ["555"] } } }));
  assert.equal(f("d:555"), "x", "kimlik dizesi de eşleşir");
});

test("ptYerel: gövde 4000 kod noktasında kesilir, emoji ortadan bölünmez", () => {
  const { f, depo } = ptYerelAl();
  depo["studyo-son-blog"] = JSON.stringify(KAYIT({ d: { text: "😀".repeat(4100) } }));
  const g = f("d:555");
  assert.equal(Array.from(g).length, 4000); assert.equal(g.length, 8000); assert.ok(!/[\uD800-\uDBFF]$/.test(g));
});

test("aivideo.js posttanDoldur: govde yalnız ptYerel doluysa gider; eski sunucu 413'te bir kez govde'siz yeniden istenir; hata yolu ve Yeniden dene aynen", () => {
  assert.ok(AV.includes("var gv=ptYerel(pk),pg=function(g){var x={mod:'posttan',kaynak:pk,dil:o.dil.value};if(g)x.govde=g;return istek(x,30000)};"));
  assert.ok(AV.includes("pg(gv).catch(function(r){if(gv&&r&&r.kod==='too_large')return pg('');throw r}).then(function(y){bitir();var b=y&&y.brif;"));
  assert.ok(AV.includes("yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)});notOdak(e,gel)});"));
  assert.ok(!AV.includes("istek({mod:'posttan',kaynak:pk,dil:o.dil.value},30000)"), "eski tek çağrı kalmadı");
  assert.ok(AV.includes("+(y.govde===true?T(' Blog’daki düzenlemen kullanıldı.',' Your Blog edits were used.'):''));"), "yalnız sunucu govde: true dediyse başarı şeridine not; eski sunucu yok sayarsa söylenmez");
  assert.ok(AV.includes("kaynakUrl(y.kaynak);gelOk((!n?(an?T('Gönderiden brif hazırlandı; Akış"), "not dört metnin hepsine eklenir (ayraç)");
  assert.ok(AV.split("\n").length <= 889, "istemci aivideo.js satır bütçesi");
});

test("byux13 sınırı korunur: Blog'daki dürüst not ve İlk hâline dön metni aynen, kabuk Videoya çevir bağlantısı aynen (yalnız davranış değişti)", () => {
  const BH = oku("blog.html"), BE = oku("en/blog.html");
  assert.ok(BH.includes("Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli.") || SB.includes("Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli."));
  assert.ok(BE.includes("Your edits are in this browser; the copy in History is the original.") || SB.includes("Your edits are in this browser; the copy in History is the original."));
  assert.ok(SK.includes("a.href=(EN?'/en/ai-video?source=d:':'/ai-video?kaynak=d:')+id;"));
  assert.ok(SK.includes("function sonAnah(){return 'studyo-son-'+(cfg&&cfg.kind||'')}"), "kayıt anahtarı studyo-son-blog");
  assert.ok(SB.includes("function govdeKaydet(){if(!(typeof S.sonMetin==='function'&&S.sonMetin(0,st.md,null,st.ilkMd)))S.sonGuncelle()}"), "yerel kayıt text + sunucu");
});

/* ---------- 3) ?v ---------- */
test("?v: palet.js f27 → ust-hesap.js f45 (43 sayfa, TR + EN); aivideo.js f88 (ai-video TR + EN); eski sürüm yok", () => {
  assert.ok(UH.includes("Y('palet.js','f30'):import('/assets/palet.js?v=f30')"));
  assert.ok(UH.includes("if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f30';"));
  assert.ok(!/palet\.js','f2[34]'|palet\.js\?v=f2[34]\b|\['palet\.js'\]='f2[34]'/.test(UH + PL));
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let uh = 0, av = 0;
  for (const p of html) {
    const h = oku(p);
    assert.ok(!/ust-hesap\.js\?v=f3[123]"/.test(h), p);
    assert.ok(!/aivideo\.js\?v=f8[567]"/.test(h), p);
    uh += (h.match(/\/assets\/ust-hesap\.js\?v=f59"/g) || []).length;
    av += (h.match(/\/assets\/aivideo\.js\?v=f102"/g) || []).length;
  }
  assert.equal(uh, 45); assert.equal(av, 2);
});
