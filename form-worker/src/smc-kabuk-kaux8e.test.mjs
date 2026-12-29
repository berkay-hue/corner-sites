// kaux8e — açılıştaki yerleşim kayması (CLS).
// 1) Hak hapı: betik inmeden (aria-busy yokken) yazının eni iskeletle aynı; dolunca kural biter.
// 2) AI Video: Viral kartı formla aynı karede gelir; iskeleti önden, açılmış formu sonradan itmez.
// 3) giris-kapisi.js: kabuk açılış yanıtını, gövde öteki betiklere verildikten sonra alır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const CSS = oku("assets/studyo.css"), GK = oku("assets/giris-kapisi.js"), HC = oku("assets/hak-cip.js");
const HTML = (() => { const l = []; const gez = (d) => { for (const a of readdirSync(new URL(d || ".", S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) l.push(p); } }; gez(""); return l; })();
const dur = () => new Promise((r) => setTimeout(r, 0));

/* ================= 1) hak hapı ================= */
test("1a) ilk boyamadaki yazının eni iskeletin eniyle aynı, geniş ekranda da dar ekranda da", () => {
  const en = (re) => CSS.match(re)?.[1];
  const genis = en(/\n\.st-hak\[data-hak="\?"\]:not\(\[aria-busy\]\) #hak-yazi\{width:([\d.]+rem)\}/), isk = en(/\n\.st-hak\[aria-busy="true"\] \.hak-isk\{[^}]*width:([\d.]+rem)/);
  assert.ok(genis); assert.equal(genis, isk);
  const sorgu = "(max-width:520px),(min-width:861px) and (max-width:1180px)";
  const dar = CSS.match(/@media ([^{]+)\{\.st-hak\[data-hak="\?"\]:not\(\[aria-busy\]\) #hak-yazi\{width:([\d.]+rem)\}\}/);
  assert.equal(dar[1], sorgu); assert.equal(dar[2], en(/\n  \.st-hak\[aria-busy="true"\] \.hak-isk\{width:([\d.]+rem)\}/));
  const i = CSS.indexOf('\n  .st-hak[aria-busy="true"] .hak-isk{width:'), m = CSS.lastIndexOf("@media", i);
  assert.ok(CSS.slice(m, i).startsWith("@media " + sorgu + "{"), "iskeletle aynı kırılım");
});

test("1b) kural yalnız betikten önce geçerli: statik hap aria-busy taşımaz, hak-cip.js her çizimde yazar", () => {
  let n = 0;
  for (const p of HTML) { const m = oku(p).match(/<button[^>]*\bid="hak"[^>]*>/); if (!m) continue; n++; assert.ok(m[0].includes('data-hak="?"'), p); assert.ok(!m[0].includes("aria-busy"), p); }
  assert.ok(n >= 40, String(n));
  assert.ok(HC.includes("setAttribute('aria-busy',on?'true':'false')"));
  assert.ok(!/removeAttribute\('aria-busy'\)/.test(HC));
});

/* ================= 2) Viral kartı ================= */
const V = createRequire(import.meta.url)(new URL("assets/aivideo-viral.js", S).pathname);
const VIRAL0 = { ok: true, plan: "basic", aivideo_kredi: { viral: { dahil_kalan: 0, paket_kalan: 0 } } }, VAR = { ...VIRAL0, aivideo_kredi: { viral: { dahil_kalan: 1, paket_kalan: 0 } } };
function sayfa(durum, { gozcu = true } = {}) {
  const el = (t) => { const o = { tagName: t, attrs: {}, cocuk: [], parentNode: null, style: {}, classList: { add() {} }, setAttribute(k, v) { o.attrs[k] = String(v); if (o === kok) gozler.forEach((g) => g.f.length || g.f()); }, getAttribute: (k) => o.attrs[k] ?? null, addEventListener() {},
    appendChild(c) { o.cocuk.push(c); c.parentNode = o; return c; }, insertBefore(c, r) { o.cocuk.splice(o.cocuk.indexOf(r), 0, c); c.parentNode = o; return c; }, removeChild(c) { o.cocuk.splice(o.cocuk.indexOf(c), 1); c.parentNode = null; } }; return o; };
  const gozler = [], ana = el("main"); let kok = null; kok = el("div"); kok.id = "aivideo-kok"; kok.attrs["data-durum"] = durum; ana.appendChild(kok);
  let yanitla; const bul = (o, id) => (o.id === id ? o : o.cocuk?.map((c) => bul(c, id)).find(Boolean) || null);
  const depo = { getItem: (k) => (k === "smc-oturum" ? "a".repeat(43) : k === "smc-anon" ? "0b6c1f43-2d6e-4b7a-9d1c-8a4e2f6b1c3d" : null), setItem() {} };
  const w = { location: { search: "", href: "https://app.socialmediacorner.co/ai-video" }, sessionStorage: depo, localStorage: depo, setTimeout() {},
    fetch: () => new Promise((ok) => { yanitla = (q) => ok({ ok: true, json: async () => q }); }),
    document: { documentElement: { lang: "tr" }, getElementById: (id) => bul(ana, id), createElement: el, createTextNode: (data) => ({ data }), querySelector: (s) => (s.includes("api-base") ? { getAttribute: () => "https://api.ornek.test" } : null) } };
  if (gozcu) w.MutationObserver = class { constructor(f) { this.f = () => queueMicrotask(f); } observe() { gozler.push(this); } disconnect() { gozler.splice(gozler.indexOf(this), 1); } };
  return { w, kok, ana, gozler, yanitla: (q) => yanitla(q), kart: () => bul(ana, "av-viral"), sira: () => ana.cocuk.map((c) => c.id) };
}
/* quotaAl yanıtı modülde bir kez saklar: her sahne taze modülle */
const taze = () => { const m = { exports: {} }; vm.runInNewContext(oku("assets/aivideo-viral.js"), { module: m, Promise, URLSearchParams, URL, JSON, Object, isFinite }); return m.exports; };

test("2a) yanıt formdan önce gelirse kart iskeleti itmez; form açılınca aynı karede (mikro görev) formun üstüne eklenir", async () => {
  const s = sayfa("bekle"), p = taze().calistir(s.w); s.yanitla(VIRAL0); await dur(); await dur();
  assert.equal(s.kart(), null, "iskelet ekrandayken kart yok"); assert.equal(s.gozler.length, 1);
  s.kok.setAttribute("data-durum", "acik"); for (let i = 0; i < 12; i++) await Promise.resolve();
  assert.deepEqual(s.sira(), ["av-viral", "aivideo-kok"]); assert.equal(await p, true); assert.equal(s.gozler.length, 0, "gözcü bırakılır");
});

test("2b) form açıkken ya da gözcüsüz tarayıcıda kart hemen; form açılmazsa (kapalı, hata) da bekleyen kalmaz; hakkı olana kart yok", async () => {
  for (const [d, o] of [["acik", {}], ["bekle", { gozcu: false }]]) { const s = sayfa(d, o), p = taze().calistir(s.w); s.yanitla(VIRAL0); assert.equal(await p, true); assert.ok(s.kart()); }
  for (const son of ["kapali", "hata"]) { const s = sayfa("bekle"), p = taze().calistir(s.w); s.yanitla(VIRAL0); await dur(); s.kok.setAttribute("data-durum", son); assert.equal(await p, true); }
  const h = sayfa("bekle"), p = taze().calistir(h.w); h.yanitla(VAR); await dur(); h.kok.setAttribute("data-durum", "acik"); assert.equal(await p, false); assert.equal(h.kart(), null);
  assert.equal(typeof V.gosterilsinMi, "function"); assert.equal(V.gosterilsinMi(VIRAL0), true); assert.equal(V.gosterilsinMi(VAR), false);
});

/* ================= 3) yanıt sırası ================= */
function kapi() {
  const TOK = "a".repeat(43), m = new Map([["smc-oturum", TOK]]), c = [], depo = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const w = { location: { hostname: "app.socialmediacorner.co", pathname: "/ai-video", search: "", hash: "" }, sessionStorage: { getItem: () => null }, localStorage: depo, URLSearchParams, Promise, JSON, Uint8Array, Error, Date, crypto: globalThis.crypto, AbortController, addEventListener() {},
    fetch: (u) => new Promise((ok, red) => c.push({ u, ok, red })), document: { currentScript: { getAttribute: () => "me quota paylas" }, querySelector: () => ({ getAttribute: () => "https://api.ornek.test" }) } };
  w.window = w; vm.createContext(w); vm.runInContext(GK, w);
  return { w, TOK, q: c.find((x) => x.u.endsWith("/gen/quota")), kabuk: w.smcOnIstek.quota.p };
}
const yanit = (s, metin) => { const y = { status: s, ok: s < 300, clone: () => ({ text: () => metin }) }; return y; };

test("3a) gövde ağır gelse de önce paylaşılan veri okunur, kabuk yanıtı ondan sonra alır", async () => {
  const s = kapi(), iz = []; let ver;
  s.w.smcHakIstek.ilk(s.TOK).then((q) => iz.push("betik" + q.left)); const k = s.kabuk.then((r) => { iz.push("kabuk"); return r; });
  const y = yanit(200, new Promise((r) => { ver = r; })); s.q.ok(y); await dur(); assert.deepEqual(iz, [], "gövde gelmeden form açılmaz");
  ver('{"left":7}'); assert.equal(await k, y); assert.deepEqual(iz, ["betik7", "kabuk"]);
});

test("3b) hata yanıtı, okunamayan gövde ve ağ hatası kabuğa bugünkü gibi ulaşır", async () => {
  const a = kapi(), y = yanit(503, "{}"); a.q.ok(y); assert.equal(await a.kabuk, y);
  const b = kapi(), z = yanit(200, Promise.reject(new TypeError("gövde"))); b.q.ok(z); assert.equal(await b.kabuk, z);
  const c = kapi(), e = new TypeError("ağ"); c.q.red(e); await assert.rejects(c.kabuk, (x) => x === e);
});

/* ================= 4) sürümler ================= */
test("4) ?v: studyo.css f55 (53), giris-kapisi.js g10 (40), aivideo-viral.js f16 (2); eski sürüm yok", () => {
  for (const [ad, v, n] of [["studyo.css", "f55", 53], ["giris-kapisi.js", "g10", 40], ["aivideo-viral.js", "f16", 2]]) {
    const l = HTML.flatMap((p) => [...oku(p).matchAll(new RegExp("/assets/" + ad.replace(".", "\\.") + "\\?v=([a-z0-9]+)", "g"))].map((m) => m[1]));
    assert.equal(l.length, n, ad); assert.deepEqual([...new Set(l)], [v], ad);
  }
});
