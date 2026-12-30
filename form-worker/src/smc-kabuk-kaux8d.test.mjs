// kaux8d — hak hapının ilk değeri, kabuk betiği (studyo-kabuk.js) inmeden açılış yanıtından.
// 1) hak-cip.js erkenCiz: giris-kapisi.js'in açılıştaki tek /gen/quota yanıtını (smcHakIstek.ilk) alır, kabukla aynı işlevle (durumAl → yaz) çizer.
// 2) Kabuğun yanıttan önceki "bilinmiyor" çizimi sayıyı iskelete çevirmez; yanıtı işleyince aynı metin durur.
// 3) Misafir, deneme bitti, hak bitti, hata, geç yanıt, değişen belirteç, AI Video: erken çizim yok, bugünkü yol.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const GK = oku("assets/giris-kapisi.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const API = "https://api.socialmediacorner.co", TOK = "a".repeat(43), TOK2 = "B".repeat(43), ANON = "0b6c1f43-2d6e-4b7a-9d1c-8a4e2f6b1c3d";
const dur = () => new Promise((r) => setTimeout(r, 0));
const AY = (l, v) => ({ linkedin_blog: { used: 8 - l, limit: 8 }, video_gorsel: { used: 6 - v, limit: 6 } });
const UYE = { ok: true, left: 9, cap: 20, plan: "basic", month: AY(5, 2), reset_at: "" };

function oge(id) {
  const o = { id, dinle: {}, hidden: false, cocuk: [], attrs: {}, _t: "", yazim: 0, parentNode: null, className: "", classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
    setAttribute(k, v) { o.attrs[k] = String(v); }, getAttribute: (k) => o.attrs[k] ?? null, hasAttribute: (k) => k in o.attrs, removeAttribute(k) { delete o.attrs[k]; },
    addEventListener(t, f) { (o.dinle[t] ||= []).push(f); }, contains: (x) => x === o, querySelector: () => null, querySelectorAll: () => [], matches: () => false, getClientRects: () => [1], focus() {},
    appendChild(c) { o.cocuk.push(c); c.parentNode = o; return c; }, insertBefore: (c) => o.appendChild(c),
    get textContent() { return o._t + o.cocuk.map((c) => c.data ?? c.textContent).join(""); }, set textContent(v) { o._t = String(v); o.cocuk = []; o.yazim++; } };
  return o;
}
function sayfa({ yerel = { "smc-oturum": TOK, "smc-anon": ANON }, erken = "me quota paylas", govde = {}, dil = "tr", kapi = true } = {}) {
  const m = new Map(Object.entries(yerel)), cagri = [], saat = { t: 1.8e12 }, E = {};
  for (const id of ["hak-k", "hak", "hak-yazi", "hak-balon", "st-form-alt"]) E[id] = oge(id);
  E["st-form-alt"].isConnected = true; E["st-form-alt"].hidden = true; E["st-form-alt"].yazim = 0;
  const body = oge("body"); Object.entries(govde).forEach(([k, v]) => body.setAttribute(k, v));
  class Saat extends Date { constructor(...a) { if (a.length) super(...a); else super(saat.t); } static now() { return saat.t; } }
  const depo = (x) => ({ getItem: (k) => (x.has(k) ? x.get(k) : null), setItem: (k, v) => x.set(k, String(v)), removeItem: (k) => x.delete(k) });
  const w = { location: { hostname: "app.socialmediacorner.co", pathname: "/gorsel", search: "", hash: "", replace() {} }, sessionStorage: depo(new Map()), localStorage: depo(m), URLSearchParams, Promise, JSON, Math, Uint8Array, Error, Intl, Date: Saat, crypto: globalThis.crypto,
    AbortController, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } }, addEventListener() {}, setTimeout: () => 1, clearTimeout() {},
    fetch: (u, o = {}) => new Promise((ok, red) => cagri.push({ u, o, ok: (s, j) => { const y = () => ({ status: s, ok: s < 300, json: async () => JSON.parse(JSON.stringify(j)), text: async () => JSON.stringify(j), clone: y }); ok(y()); }, red })) };
  w.document = { documentElement: { lang: dil }, body, activeElement: null, currentScript: { getAttribute: (k) => (k === "data-erken" ? erken : null) }, visibilityState: "visible",
    getElementById: (id) => E[id] || null, querySelectorAll: () => [], createElement: (t) => Object.assign(oge(), { tagName: t.toUpperCase() }), createTextNode: (data) => ({ nodeType: 3, data }), addEventListener() {}, dispatchEvent() {},
    querySelector: (s) => (s.includes("studyo-kabuk.js") ? {} : s.includes("api-base") ? { getAttribute: () => API } : null) };
  w.window = w; vm.createContext(w);
  if (kapi) vm.runInContext(GK, w);
  const hap = () => ({ metin: E["hak-yazi"].textContent, veri: E.hak.getAttribute("data-hak"), mesgul: E.hak.getAttribute("aria-busy"), balon: E["hak-balon"].textContent, gizli: E["hak-k"].hasAttribute("data-hak-yok"), alt: E["st-form-alt"].textContent });
  return { w, m, E, saat, hap, hc: () => vm.runInContext(HC, w), H: () => w.smcHak, kota: () => cagri.filter((c) => c.u.endsWith("/gen/quota")) };
}
/* kabuğun yanıtı işlemesi: aynı daraltma (durumAl, gerçek kod) ile durum → av + yaz (studyo-kabuk.js quotaSor sırası) */
const durum = (() => { const c = { Math }; vm.runInNewContext("var EN=false,YON='',KISA={},AD={};function sinirsiz(n){return n>=1e6}" + kes(HC, "function ayAl(ay,tur){", "kisa:KISA[tur]}}") + kes(HC, "function durumAl(r,tur){", "\n  return st}") + "\nthis.f=durumAl", c); return c.f; })();
const kabuk = (s, r, tur) => { s.H().av(r); s.H().yaz(durum(r, tur)); };
const sayi = /\d/;

/* ================= 1) erken çizim ================= */
test("1a) rozet kabuktan önce açılış yanıtıyla dolar; istek sayısı 1; yanıt betikten önce de sonra da gelse aynı", async () => {
  for (const once of [true, false]) for (const dil of ["tr", "en"]) {
    const s = sayfa({ dil, govde: { "data-studyo": "gorsel" } });
    if (once) { s.kota()[0].ok(200, UYE); await dur(); }
    s.hc(); assert.ok(!sayi.test(s.hap().metin)); assert.equal(s.hap().mesgul, "true");
    if (!once) s.kota()[0].ok(200, UYE);
    await dur(); await dur();
    assert.match(s.hap().metin, dil === "tr" ? /^Bu ay 2\/6 kaldı/ : /^2\/6 left this month/); assert.equal(s.hap().mesgul, "false"); assert.equal(s.kota().length, 1);
  }
});

test("1b) devir: kabuğun yanıttan önceki 'bilinmiyor' çizimi sayıyı silmez; yanıtla gelen çizim birebir aynı, form altı satırı bir kez yazılır", async () => {
  for (const [govde, tur] of [[{ "data-studyo": "gorsel" }, "video_gorsel"], [{}, "linkedin_blog"]]) {
    const s = sayfa({ govde }); s.hc(); s.kota()[0].ok(200, UYE); await dur(); await dur();
    const a = s.hap(), n = s.E["st-form-alt"].yazim; assert.match(a.metin, sayi); assert.match(a.alt, sayi);
    s.H().yaz({ bel: true, tur }); assert.deepEqual(s.hap(), a);
    kabuk(s, UYE, tur); assert.deepEqual(s.hap(), a); assert.equal(s.E["st-form-alt"].yazim, n, "aria-live ikinci kez yazılmaz"); assert.equal(s.kota().length, 1);
  }
});

test("1c) erken çizim ile yalnız kabuğun çizimi aynı: ücretli, ek hak, deneme, yönetici, sınırsız, günlük sınır dar, plana dahil değil", async () => {
  const L = { ucretli: UYE, ek: { ...UYE, month: { ...AY(5, 2), video_gorsel: { used: 4, limit: 6, ek: 3 } } }, deneme: { ...UYE, plan: "demo", trial_ends_at: "2027-01-05T00:00:00Z" },
    yonetici: { ...UYE, left: 1e6, yonetici: true, unlimited: true, month: { linkedin_blog: { used: 3, limit: null, sinirsiz: true }, video_gorsel: { used: 1, limit: null, sinirsiz: true } } },
    sinirsiz: { ...UYE, left: 1e6, month: { linkedin_blog: { used: 3, limit: 1e6 }, video_gorsel: { used: 1, limit: 1e6 } } }, gunluk: { ...UYE, left: 1 } };
  for (const [ad, r] of Object.entries(L)) for (const [govde, tur] of [[{ "data-studyo": "video" }, "video_gorsel"], [{ "data-studyo": "blog" }, "linkedin_blog"]]) {
    const e = sayfa({ govde }); e.hc(); e.kota()[0].ok(200, r); await dur(); await dur();
    const b = sayfa({ govde, erken: "me quota" }); b.hc(); b.H().yaz({ bel: true, tur }); assert.equal(b.hap().mesgul, "true"); kabuk(b, r, tur);
    assert.equal(e.hap().mesgul, "false", ad); assert.deepEqual(e.hap(), b.hap(), ad + " " + tur);
  }
});

test("1d) devirden önce haptaki tık: balon açılır, kabuğun 'bilinmiyor' çizimi sayıyı yine silmez, form altı ikinci kez yazılmaz; devirden sonraki tık son durumu yeniden çizer", async () => {
  const s = sayfa({ govde: { "data-studyo": "gorsel" } }); s.hc(); s.kota()[0].ok(200, UYE); await dur(); await dur();
  const a = s.hap(), n = s.E["st-form-alt"].yazim, tik = () => s.E.hak.dinle.click.forEach((f) => f({ target: s.E.hak })); assert.match(a.metin, sayi);
  tik(); assert.equal(s.E.hak.getAttribute("aria-expanded"), "true"); assert.deepEqual(s.hap(), a);
  s.H().yaz({ bel: true, tur: "video_gorsel" }); assert.deepEqual(s.hap(), a, "ara durum yok");
  kabuk(s, UYE, "video_gorsel"); assert.deepEqual(s.hap(), a); assert.equal(s.E["st-form-alt"].yazim, n);
  const y = s.E["hak-yazi"].yazim; tik(); assert.ok(s.E["hak-yazi"].yazim > y, "devirden sonra eski davranış"); assert.deepEqual(s.hap(), a);
});

/* ================= 2) çizmeyen durumlar ================= */
const beklemede = (s, ad) => { assert.ok(!sayi.test(s.hap().metin), ad); assert.equal(s.hap().mesgul, "true", ad); assert.equal(s.hap().alt, "", ad); };
test("2a) duvar görünümleri kabuğundur: misafir, giriş gerekli, deneme bitti, hak bitti, günlük ve genel tavan", async () => {
  const L = { misafir: { ...UYE, plan: "anon", month: null }, giris: { ...UYE, login_required: true }, dbitti: { ...UYE, trial_ended: true }, bitti: { ...UYE, month: AY(0, 0) },
    global: { ...UYE, left: 0, scope: "global" }, user: { ...UYE, left: 0, scope: "user" }, plansiz: { ok: true, left: 5 } };
  for (const [ad, r] of Object.entries(L)) { const s = sayfa({ govde: { "data-studyo": "gorsel" } }); s.hc(); s.kota()[0].ok(200, r); await dur(); await dur(); beklemede(s, ad); }
});

test("2b) hata, bozuk ve geç yanıt: hiçbir şey yazılmaz; kabuk hatası bugünkü gibi hapı gizler", async () => {
  for (const [ad, st, r] of [["401", 401, { ok: false, error: "auth" }], ["500", 500, {}], ["ok:false", 200, { ...UYE, ok: false }], ["left yok", 200, { ok: true, plan: "basic", month: AY(5, 2) }]]) {
    const s = sayfa(); s.hc(); s.kota()[0].ok(st, r); await dur(); await dur(); beklemede(s, ad);
    s.H().av(null); s.H().yaz({ bel: true }); assert.equal(s.hap().gizli, true, ad);
  }
  const a = sayfa(); a.hc(); a.kota()[0].red(new Error("ağ")); await dur(); await dur(); beklemede(a, "ağ");
  const g = sayfa(); g.hc(); g.saat.t += 10001; g.kota()[0].ok(200, UYE); await dur(); await dur(); beklemede(g, "geç");
});

test("2c) hesap değişti ya da çıkış oldu: eski hak yazılmaz; yazılmışsa kabuğun 'bilinmiyor' çizimi iskelete döner", async () => {
  for (const yeni of [TOK2, null]) {
    const cik = (s) => (yeni ? s.m.set("smc-oturum", yeni) : s.m.delete("smc-oturum"));
    const s = sayfa(); s.hc(); cik(s); s.kota()[0].ok(200, UYE); await dur(); await dur(); beklemede(s, "yanıttan önce");
    const t = sayfa(); t.hc(); t.kota()[0].ok(200, UYE); await dur(); await dur(); assert.match(t.hap().metin, sayi); cik(t); t.H().yaz({ bel: true }); beklemede(t, "çizimden sonra");
  }
});

test("2d) kabuk önce davrandıysa, paylaşım/kapı/belirteç yoksa ya da AI Video'daysa erken çizim yok; ek istek de yok", async () => {
  const a = sayfa(); a.hc(); a.H().av(null); a.H().yaz({ bel: true }); const once = a.hap(); a.kota()[0].ok(200, UYE); await dur(); await dur(); assert.deepEqual(a.hap(), once); assert.equal(once.gizli, true);
  for (const o of [{ erken: "me quota" }, { govde: { "data-studyo": "aivideo" } }, { yerel: { "smc-anon": ANON } }, { kapi: false }]) {
    const s = sayfa(o), n = s.kota().length; s.hc(); s.kota().forEach((c) => c.ok(200, UYE)); await dur(); await dur(); beklemede(s, JSON.stringify(o)); assert.equal(s.kota().length, n);
  }
});

test("2e) devirden sonra eski davranış: üretimde hak belirsizleşirse iskelet, hiç okunamazsa hap gizli", async () => {
  const s = sayfa(); s.hc(); s.kota()[0].ok(200, UYE); await dur(); await dur(); kabuk(s, UYE, "linkedin_blog"); s.H().yaz({ bel: true }); assert.equal(s.hap().mesgul, "true"); assert.equal(s.hap().metin, "Hak bilgin güncelleniyor"); assert.equal(s.hap().gizli, false);
  const b = sayfa(); b.hc(); b.kota()[0].ok(200, UYE); await dur(); await dur(); b.H().av(null); b.H().yaz({ bel: true }); assert.equal(b.hap().gizli, true, "kabuk yanıtı okuyamadı: önceki gibi gizli");
});

/* ================= 3) sayfalar ================= */
const HTML = (() => { const l = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) l.push(p); } }; gez(""); return l; })();
test("3a) paylaşım: AI Video + hak hapı olan 16 Stüdyo sayfası (TR + EN eşit); fiyat sayfasında hap yok, paylaşım da yok", () => {
  const L = HTML.filter((p) => oku(p).includes('data-erken="me quota paylas"'));
  assert.equal(L.length, 18); assert.equal(L.filter((p) => p.startsWith("en/")).length, L.length / 2);
  for (const p of ["fiyatlar.html", "en/pricing.html"]) { assert.ok(!oku(p).includes('id="hak"')); assert.ok(!oku(p).includes("paylas\""), p); }
  for (const p of L) { const h = oku(p); assert.ok(h.includes("/assets/hak-cip.js?v=f46") && h.indexOf("giris-kapisi.js") < h.indexOf("hak-cip.js"), p); }
});

test("3b) tür: sayfa işareti (data-studyo / data-arac) kabuğun AY_TUR'u ile aynı", () => {
  const T = vm.runInNewContext("(" + kes(K, "var AY_TUR=", "};").replace("var AY_TUR=", "").replace(/;$/, "") + ")");
  assert.deepEqual({ ...T }, { "/gen/linkedin": "linkedin_blog", "/gen/blog": "linkedin_blog", "/gen/video": "video_gorsel", "/gen/instagram": "video_gorsel", "/gen/aivideo": "video_gorsel" });
  assert.ok(K.includes("tur:cfg?AY_TUR[cfg.yol]||'':'linkedin_blog'"));
  const bek = { "studyo-medya.js": "video_gorsel", "studyo-araclar.js": "video_gorsel" };
  for (const p of HTML.filter((x) => oku(x).includes('data-erken="me quota paylas"') && !/ai-video/.test(x))) {
    const h = oku(p), g = h.match(/<body[^>]*>/)[0], erken = /data-studyo="(gorsel|video)"|data-arac/.test(g) ? "video_gorsel" : "linkedin_blog";
    const js = Object.keys(bek).find((j) => h.includes("/assets/" + j + "?v="));
    assert.equal(erken, js ? bek[js] : "linkedin_blog", p);
  }
});
