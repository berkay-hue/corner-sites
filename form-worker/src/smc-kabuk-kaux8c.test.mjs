// kaux8c — AI Video açılışında tek POST /gen/quota; hesap/admin kimliği.
// 1) giris-kapisi.js (GK): data-erken'de "paylas" yazan sayfada (yalnız AI Video TR + EN) açılış yanıtı smcHakIstek.ilk(belirteç) ile okunur.
//    Kabuk sözü bugünkü gibi alır; aivideo-viral / aivideo-ozel / aivideo-vp-kapi İLK sorularında aynı yanıtı paylaşır, sıra önemli değil.
// 2) Paylaşım yok sayılır: belirteç/kimlik değişti, istek düştü, yanıt eski, bfcache dönüşü. O zaman her betik kendi isteğini atar.
// 3) Ödeme dönüşü (20 sn) ve hatadan sonraki sorular hep taze istek.
// 4) hak-cip.js: 'smc-anon' yoksa ya da bozuksa geçerli UUID üretilip saklanır (sunucu boş kimliğe 400 döner).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const GK = oku("assets/giris-kapisi.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js");
const VIR = oku("assets/aivideo-viral.js"), OZ = oku("assets/aivideo-ozel.js"), VP = oku("assets/aivideo-vp-kapi.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const API = "https://api.socialmediacorner.co", TOK = "a".repeat(43), TOK2 = "B".repeat(43), ANON = "0b6c1f43-2d6e-4b7a-9d1c-8a4e2f6b1c3d", ANON2 = "11111111-2222-4333-8444-555555555555";
const duz = (x) => JSON.parse(JSON.stringify(x));
const dur = () => new Promise((r) => setTimeout(r, 0));
const KOTA = { ok: true, left: 7, aivideo_kredi: { birim: 10, kalan: 80 } };

function depo(o = {}, yazilmaz) { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (yazilmaz) throw new Error("QuotaExceeded"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; }
class AC { constructor() { const s = this; this.signal = { aborted: false, l: [], addEventListener: (t, f) => { if (t === "abort") s.signal.l.push(f); } }; } abort() { if (this.signal.aborted) return; this.signal.aborted = true; this.signal.l.forEach((f) => f()); } }
/* gövdesi gerçekteki gibi bir kez okunur: clone() olmadan ikinci okuma düşer */
function yanit(s, j, metin) { let okundu = false; const m = metin ?? JSON.stringify(j); const al = () => { if (okundu) return Promise.reject(new TypeError("body used")); okundu = true; return Promise.resolve(m); };
  return { status: s, ok: s >= 200 && s < 300, text: al, json: () => al().then(JSON.parse), clone: () => { if (okundu) throw new TypeError("body used"); return yanit(s, j, metin); } }; }

function sayfa({ yerel = { "smc-oturum": TOK, "smc-anon": ANON }, erken = "me quota paylas", kapi = true } = {}) {
  const cagri = [], dinle = {}, zaman = [], saat = { t: 1e12 };
  const w = { location: { hostname: "app.socialmediacorner.co", pathname: "/ai-video", search: "", hash: "", replace() {} }, sessionStorage: depo(), localStorage: depo(yerel), URLSearchParams, Promise, JSON, Uint8Array, Error, crypto: globalThis.crypto,
    Date: { now: () => saat.t }, AbortController: AC, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); },
    fetch: (u, o = {}) => new Promise((ok, red) => { const c = { u, o, ok, red }; cagri.push(c); if (o.signal) o.signal.addEventListener("abort", () => { c.iptal = true; red(Object.assign(new Error("x"), { name: "AbortError" })); }); }),
    setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {} };
  w.document = { currentScript: { getAttribute: (k) => (k === "data-erken" ? erken : null) }, querySelector: () => ({ getAttribute: () => API }) };
  w.window = w; vm.createContext(w);
  if (kapi) vm.runInContext(GK, w);
  /* gerçek dilimler */
  const k = vm.runInContext("(function(){var API=" + JSON.stringify(API) + ",D={};" + kes(K, "function uuid(){", "\n") + kes(K, "function oturumJeton(){", "\n  return null}") + "\n" + kes(K, "var JETON_YOL", ";") + "\n"
    + kes(K, "function depo(k,v){", "\n") + kes(K, "function anonAl(){", "return(D.anon=a)}") + kes(K, "function post(yol,govde,ms,kalici,dis,hz){", "\n}\n") + kes(K, "function onAl(k,tok,govde){", "return s}") + "\n" + kes(K, "var hakSoruldu=false;", ":null})}") + "\nreturn hakSor})()", w);
  const vir = vm.runInContext("(function(w){function jeton(w){return w.localStorage.getItem('smc-oturum')||''}function anon(w){return w.localStorage.getItem('smc-anon')||''}\n"
    + kes(VIR, "var QS = null", "\n") + "\n" + kes(VIR, "function quotaYaz(q)", "\n") + "\n" + kes(VIR, "function quotaAl(w) {", "    return QS;\n  }") + "\nreturn {al:function(){return quotaAl(w)},sifirla:function(){QS=null},son:function(){return SON_Q}}})(window)", w);
  const oz = vm.runInContext("(function(w){var soz=null,KREDI=null,c={api:" + JSON.stringify(API) + ",jeton:function(){return w.localStorage.getItem('smc-oturum')||''}};function ayarla(k){KREDI=k}\n" + kes(OZ, "function anonKimlik() {", "\n    }\n") + kes(OZ, "function oku() {", "return soz;\n    }") + "\nreturn oku})(window)", w);
  const vp = () => vm.runInContext("(function(w){var soruldu=false,yuklendi=false,gordu=false,R={y:null,h:null};function meta(){return " + JSON.stringify(API) + "}function jeton(){return w.localStorage.getItem('smc-oturum')||''}function yanit(r){R.y=r}function hata(k){R.h=k}\n"
    + kes(VP, "function sor() {", "sekme açıksa hata bloğu\n  }") + "\nsor();return R})(window)", w);
  return { w, k, vir, oz, vp, saat, zaman, cagri, kota: () => cagri.filter((c) => c.u.endsWith("/gen/quota")), olay: (t, e) => (dinle[t] || []).forEach((f) => f(e)) };
}
const kim = (c) => c.o.headers.Authorization;

/* ================= 1) tek istek ================= */
test("1a) dört betik açılışta tek /gen/quota paylaşır; çağrı sırası ne olursa olsun, yanıttan önce ya da sonra", async () => {
  const ad = ["k", "vir", "oz", "vp"], cag = { k: (s) => s.k(), vir: (s) => s.vir.al(), oz: (s) => s.oz(), vp: (s) => s.vp() };
  const sira = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => sira([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
  for (const d of sira(ad)) for (let bol = 0; bol <= 4; bol++) {
    const s = sayfa(), R = {};
    for (let i = 0; i < 4; i++) { if (i === bol) { s.kota()[0].ok(yanit(200, KOTA)); await dur(); } R[d[i]] = cag[d[i]](s); }
    if (bol === 4) s.kota()[0].ok(yanit(200, KOTA));
    await dur(); await dur();
    const iz = d.join(">") + " bol " + bol;
    assert.equal(s.kota().length, 1, iz); assert.ok(!s.kota()[0].iptal, iz);
    assert.deepEqual(duz(await R.k), KOTA, iz); assert.deepEqual(duz(await R.vir), KOTA, iz); assert.deepEqual(duz(await R.oz), KOTA.aivideo_kredi, iz); assert.deepEqual(duz(R.vp.y), KOTA, iz); assert.equal(R.vp.h, null, iz);
  }
});

test("1b) her çağıran kendi kopyasını alır: birinin değişikliği ötekine geçmez", async () => {
  const s = sayfa(), a = s.w.smcHakIstek.ilk(TOK), b = s.w.smcHakIstek.ilk(TOK); s.kota()[0].ok(yanit(200, KOTA));
  const x = await a, y = await b; x.aivideo_kredi.kalan = 0; assert.equal(y.aivideo_kredi.kalan, 80); assert.equal((await s.w.smcHakIstek.ilk(TOK)).aivideo_kredi.kalan, 80);
});

test("1c) \"paylas\" yazmayan sayfada ya da kapı yüklenmediyse hiçbir şey değişmez: betikler kendi isteğini atar (gövde ve başlık aynı)", async () => {
  for (const o of [{ erken: "me quota" }, { erken: "" }, { kapi: false }]) {
    const s = sayfa(o), n = s.kota().length; if (o.kapi !== false) assert.equal(s.w.smcHakIstek.ilk(TOK), null);
    s.vir.al(); s.oz(); s.vp(); assert.equal(s.kota().length, n + 3);
    for (const c of s.kota()) { assert.equal(c.o.body, JSON.stringify({ anon: ANON })); assert.equal(kim(c), "Bearer " + TOK); }
  }
});

test("1d) load temizliği kabuğun almadığı sözü bırakır ama bekleyen betik yanıtını yine alır", async () => {
  const s = sayfa(), p = s.vir.al(); s.olay("load"); assert.ok(!s.kota()[0].iptal, "bekleyen var: istek kesilmez");
  s.kota()[0].ok(yanit(200, KOTA)); assert.deepEqual(duz(await p), KOTA); assert.equal(s.kota().length, 1);
  const b = sayfa(); b.olay("load"); assert.ok(b.kota()[0].iptal, "bekleyen yok: bugünkü gibi kesilir"); b.vir.al(); assert.equal(b.kota().length, 2);
});

/* ================= 2) paylaşım yok sayılır ================= */
test("2a) belirteç ya da kimlik değiştiyse paylaşılan yanıt kullanılmaz (istek öncesi)", () => {
  const t = sayfa(); t.w.localStorage.setItem("smc-oturum", TOK2); t.vir.al(); assert.equal(kim(t.kota()[1]), "Bearer " + TOK2);
  const a = sayfa(); a.w.localStorage.setItem("smc-anon", ANON2); a.vir.al(); assert.equal(a.kota()[1].o.body, JSON.stringify({ anon: ANON2 }));
  assert.equal(sayfa().w.smcHakIstek.ilk(""), null); assert.equal(sayfa().w.smcHakIstek.ilk(TOK2), null);
});

test("2b) belirteç beklerken değiştiyse eski hesabın yanıtı atılır, güncel hesapla sorulur; çıkış yapıldıysa istek yok", async () => {
  const s = sayfa(), v = s.vir.al(), o = s.oz(), p = s.vp(); s.w.localStorage.setItem("smc-oturum", TOK2);
  s.kota()[0].ok(yanit(200, { ...KOTA, left: 999 })); await dur(); assert.equal(s.kota().length, 4);
  for (const c of s.kota().slice(1)) { assert.equal(kim(c), "Bearer " + TOK2); c.ok(yanit(200, { ...KOTA, left: 1 })); }
  assert.equal((await v).left, 1); assert.equal((await o).kalan, 80); await dur(); assert.equal(p.y.left, 1);
  const c = sayfa(), cv = c.vir.al(), co = c.oz(), cp = c.vp(); c.w.localStorage.removeItem("smc-oturum"); c.kota()[0].ok(yanit(200, KOTA));
  assert.equal(await cv, null); assert.equal(await co, null); await dur(); assert.equal(c.kota().length, 1); assert.equal(cp.h, "vp_hak"); assert.equal(c.vir.son(), null);
});

test("2c) paylaşılan istek düşerse (401, 500, 503, bozuk gövde, ağ) her betik kendi isteğiyle toparlanır; kabuk bugünkü hatayı görür", async () => {
  const yol = { 401: (c) => c.ok(yanit(401, { ok: false })), 500: (c) => c.ok(yanit(500, { ok: false })), 503: (c) => c.ok(yanit(503, { ok: false, error: "not_ready" })), bozuk: (c) => c.ok(yanit(200, null, "<html>")), ag: (c) => c.red(new TypeError("ag")) };
  for (const [ad, f] of Object.entries(yol)) {
    const s = sayfa(), k = s.k().then((x) => ({ ok: x }), (e) => ({ kod: e.kod, status: e.status })), v = s.vir.al(), o = s.oz(), p = s.vp(); f(s.kota()[0]); await dur(); await dur();
    const e = sayfa({ erken: "" }), ke = e.k().then((x) => ({ ok: x }), (h) => ({ kod: h.kod, status: h.status })); f(e.kota()[0]);
    assert.deepEqual(duz(await k), duz(await ke), ad);
    assert.equal(s.kota().length, 4, ad); s.kota().slice(1).forEach((c) => c.ok(yanit(200, KOTA)));
    assert.equal((await v).left, 7, ad); assert.equal((await o).kalan, 80, ad); await dur(); assert.equal(p.y.left, 7, ad); assert.equal(p.h, null, ad);
    // düşen paylaşım sonradan sorana da verilmez
    if (ad !== "bozuk") assert.equal(s.w.smcHakIstek.ilk(TOK), null, ad);
  }
});

test("2d) ikinci istek de düşerse beklemede kalan olmaz: viral null, özel null, Pro 'vp_hak'", async () => {
  const s = sayfa(), v = s.vir.al(), o = s.oz(), p = s.vp(); s.kota()[0].red(new TypeError("ag")); await dur(); s.kota().slice(1).forEach((c, i) => (i ? c.red(new TypeError("ag")) : c.ok(yanit(500, {}))));
  assert.equal(await v, null); assert.equal(await o, null); await dur(); assert.equal(p.h, "vp_hak"); assert.equal(p.y, null);
});

test("2e) kabuğun 10 sn sınırı: kabuk bugünkü gibi düşer; bekleyen betik varsa istek sürer ve geç yanıtı alır, yoksa istek kesilir", async () => {
  const s = sayfa(), k = s.k(), v = s.vir.al(); assert.equal(s.zaman.at(-1).ms, 10000); s.zaman.at(-1).f(); await assert.rejects(k); assert.ok(!s.kota()[0].iptal);
  s.kota()[0].ok(yanit(200, KOTA)); assert.equal((await v).left, 7); assert.equal(s.kota().length, 1);
  const b = sayfa(), kb = b.k(); b.zaman.at(-1).f(); await assert.rejects(kb); assert.ok(b.kota()[0].iptal); b.vir.al(); assert.equal(b.kota().length, 2, "kesilen istek paylaşılmaz");
});

test("2f) bayat kredi yok: 10 sn'den eski yanıt ve bfcache dönüşü paylaşımı bitirir; ilk pageshow (persisted=false) dokunmaz", async () => {
  const s = sayfa(); s.k(); s.kota()[0].ok(yanit(200, KOTA)); await dur();
  s.saat.t += 9999; assert.ok(s.w.smcHakIstek.ilk(TOK)); s.saat.t += 2; assert.equal(s.w.smcHakIstek.ilk(TOK), null); s.oz(); assert.equal(s.kota().length, 2);
  const b = sayfa(); b.k(); b.kota()[0].ok(yanit(200, KOTA)); await dur(); b.olay("pageshow", { persisted: false }); assert.ok(b.w.smcHakIstek.ilk(TOK));
  b.olay("pageshow", { persisted: true }); assert.equal(b.w.smcHakIstek.ilk(TOK), null); b.vir.al(); assert.equal(b.kota().length, 2);
});

/* ================= 3) yeniden sorgular taze ================= */
test("3a) ödeme dönüşü (bekliyor, 20 sn) ve hatadan sonraki viral sorusu paylaşımı kullanmaz", async () => {
  assert.match(VIR, /QS = null; quotaAl\(w\)\.then\(function \(q\) \{ if \(q\) ciz\(w, q\); \}, function \(\) \{\}\); \}, 20000\);/);
  const s = sayfa(), a = s.vir.al(); s.kota()[0].ok(yanit(200, KOTA)); await a; s.vir.sifirla(); const b = s.vir.al(); assert.equal(s.kota().length, 2);
  s.kota()[1].ok(yanit(200, { ...KOTA, left: 12 })); assert.equal((await b).left, 12); assert.equal(s.vir.son().left, 12);
  const h = sayfa(), p = h.vir.al(); h.kota()[0].red(new TypeError("ag")); await dur(); h.kota()[1].red(new TypeError("ag")); assert.equal(await p, null); h.vir.al(); assert.equal(h.kota().length, 3);
});

test("3b) kabuğun sonraki sorguları (Yeniden dene, çevrimiçi, dönüş) paylaşım açıkken de her seferinde yeni istek", async () => {
  const s = sayfa(); s.k(); s.kota()[0].ok(yanit(200, KOTA)); await dur(); s.k(); s.k(); assert.equal(s.kota().length, 3);
});

/* ================= 4) sayfalar ve yönetim ================= */
const HTML = (() => { const l = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) l.push(p); } }; gez(""); return l; })();
test("4a) paylaşım AI Video TR + EN'de (kaux8d: hak hapı olan öteki Stüdyo sayfalarında da); değişen betikler iki dilde aynı sürümde, kapı hepsinden önce", () => {
  assert.deepEqual(HTML.filter((p) => /data-erken="[^"]*paylas/.test(oku(p))), HTML.filter((p) => { const h = oku(p); return h.includes("/assets/studyo-kabuk.js?v=") && h.includes("id=\"hak\""); }));
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); for (const v of ["aivideo-ozel.js?v=f16", "aivideo-viral.js?v=f18", "aivideo-vp-kapi.js?v=p107", "hak-cip.js?v=f47"]) assert.ok(h.indexOf("/assets/giris-kapisi.js?v=g13") < h.indexOf("/assets/" + v), p + " " + v); }
});

const hcAnon = (yerel, ek = {}) => { const c = { localStorage: depo(yerel, ek.yazilmaz), Uint8Array, Array, crypto: "crypto" in ek ? ek.crypto : globalThis.crypto }; vm.runInNewContext(kes(HC, "var YED;", "}}return a}") + "\nthis.anon=anon;", c); return c; };
test("4b) hesap/admin: 'smc-anon' yok, boş ya da bozuksa geçerli UUID üretilir ve saklanır; geçerliyse dokunulmaz; sunucunun kuralını geçer", () => {
  const sunucu = readFileSync(new URL("generate.js", import.meta.url), "utf8");
  assert.match(sunucu, /typeof body\.anon !== "string" \|\| !UUID\.test\(body\.anon\)\) return fail\("bad_input", 400/, "boş kimlik 400");
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const y of [{}, { "smc-anon": "" }, { "smc-anon": "abc" }, { "smc-anon": ANON + "0" }]) { const c = hcAnon(y), a = c.anon(); assert.match(a, UUID); assert.equal(c.localStorage.getItem("smc-anon"), a); assert.equal(c.anon(), a); }
  assert.equal(hcAnon({ "smc-anon": ANON }).anon(), ANON);
  const z = hcAnon({}, { yazilmaz: true }), a = z.anon(); assert.match(a, UUID); assert.equal(z.anon(), a, "depo yazılamazsa sayfa boyunca tek değer");
  assert.match(hcAnon({}, { crypto: { getRandomValues: (x) => globalThis.crypto.getRandomValues(x) } }).anon(), UUID);
  assert.equal(hcAnon({}, { crypto: undefined }).anon(), "", "üretilemezse bugünkü boş kimlik; hap kilitlenmez");
});
