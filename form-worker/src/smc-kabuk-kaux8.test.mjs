// node --test src/smc-kabuk-kaux8.test.mjs — kaux8 (kaux/YOL.md '### kaux8'; HI-1b). Ağ yok, sahte pencere.
// 1) giris-kapisi.js (GK): oturum varken /auth/me ve /gen/quota <head>'de başlar; hangisi betik etiketinin data-erken'i ("me quota" hesap
//    sayfaları, "me" Stüdyo sayfaları — studyo-kabuk.js'in /gen/quota gövdesi farklı, onu kendisi sorar). İstek alan betiğin attığının aynısı
//    (belirteç, Authorization, yöntem, başlık, gövde). Misafir, örnek kip (#ornek, yerelde #oturum), api-base yok, data-erken yok → istek yok.
// 2) window.smcOnIstek tek kullanımlık: alan betik anahtarını siler, ikisi alınınca nesne silinir; belirteç/gövde tutmazsa söz iptal, betik
//    kendisi ister; alınmayan söz load'da, bfcache dönüşünde (pageshow persisted) iptal edilip silinir. Nesnede yanıt gövdesi ve belirteç yok.
// 3) smc-hesap.js (J): yalnız korumaliBasla'nın ilk yokla'sı sözü alır; istek() sözle fetch atmaz, 8 sn sınırı sözün isteğini de iptal eder,
//    yanıt işleme (_s, 401/5xx/ağ/kapalı dalları) aynı. Yeniden dene, online, smcOturumTazele yeni istek.
// 4) ust-hesap.js (UH): studyoBasla sözü alır (12 sn sınırı aynı); meTazele/uyelikYokla almaz.
// 5) hak-cip.js (HC): yalnız ilk sor() sözü alır (gövde birebir); tazeleme yeni istek; 10 sn sınırı sözü de iptal eder.
// 6) Uçtan uca: GK + J/UH/HC tüketimi → sayfa başına kabuk isteği 2 (Stüdyo'da /gen/quota K'den), çift istek 0, sonra smcOnIstek undefined.
// kaux8b: /gen/quota gövdesi ve seçenekleri tek kaynaktan (GK window.smcHakIstek); Stüdyo da "me quota", sözü K alır (smc-kabuk-kaux8b.test.mjs).
// 7) HTML: 22 hesap + 18 Stüdyo sayfası data-erken="me quota"; kapı <head>'de, kabuk betiklerinden önce. CSP aynı. Metin yok.
// 8) ?v: güncel sürümler testin V tablosunda.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const GK = oku("assets/giris-kapisi.js"), J = oku("assets/smc-hesap.js"), UH = oku("assets/ust-hesap.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const TOK = "kaux8TeStBeLiRtEc0123456789abcdefghijklmnop".slice(0, 43), TOK2 = "B".repeat(43), ANON = "0b6c1f43-2d6e-4b7a-9d1c-8a4e2f6b1c3d";
assert.equal(TOK.length, 43);

/* ---------- sahte pencere ---------- */
function depo(o = {}) { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
class AC { constructor() { const s = this; this.signal = { aborted: false, l: [], addEventListener: (t, f) => { if (t === "abort") s.signal.l.push(f); } }; } abort() { if (this.signal.aborted) return; this.signal.aborted = true; this.signal.l.forEach((f) => f()); } }
function yanit(s, j) { const x = JSON.stringify(j); return { status: s, ok: s >= 200 && s < 300, text: () => Promise.resolve(x), json: () => Promise.resolve(JSON.parse(x)) }; }
/* fetch: her çağrı kaydedilir; yanıt elle çözülür (cevapla) ya da sinyal kesilince AbortError ile düşer */
function agKur() {
  const cagri = [];
  const fetch = (u, o = {}) => new Promise((ok, red) => {
    const c = { u, o, ok, red }; cagri.push(c);
    if (o.signal && o.signal.addEventListener) o.signal.addEventListener("abort", () => { c.iptal = true; const e = new Error("aborted"); e.name = "AbortError"; red(e); });
  });
  return { cagri, fetch };
}
function gkPencere({ yerel = {}, oturum = {}, erken = "me quota", api = "https://api.socialmediacorner.co", host = "app.socialmediacorner.co", hash = "", yol = "/genel-bakis" } = {}) {
  const ag = agKur(), git = [], dinle = {};
  const script = { getAttribute: (k) => (k === "data-erken" ? erken : null) };
  const w = { location: { hostname: host, pathname: yol, search: "", hash, replace: (u) => git.push(u) }, sessionStorage: depo(oturum), localStorage: depo(yerel), URLSearchParams, Promise, JSON,
    AbortController: AC, crypto: globalThis.crypto, Uint8Array, fetch: ag.fetch, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); },
    document: { currentScript: erken == null ? { getAttribute: () => null } : script, querySelector: (s) => (s === 'meta[name="api-base"]' && api != null ? { getAttribute: () => api } : null) } };
  w.window = w;
  vm.runInNewContext(GK, w);
  return { w, ag, git, dinle };
}

/* ================= 1) GK ================= */
test("1a) GK hesap sayfası (data-erken=\"me quota\"): iki istek <head>'de; alan betiğin isteğiyle birebir (J/UH /auth/me, HC /gen/quota)", () => {
  const { w, ag, git } = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } });
  assert.deepEqual(git, [], "oturum var: yönlendirme yok");
  assert.equal(ag.cagri.length, 2);
  const [me, q] = ag.cagri;
  assert.equal(me.u, "https://api.socialmediacorner.co/auth/me");
  assert.deepEqual(JSON.parse(JSON.stringify({ ...me.o, signal: !!me.o.signal })), { method: "GET", headers: { Accept: "application/json", Authorization: "Bearer " + TOK }, credentials: "omit", cache: "no-store", mode: "cors", signal: true });
  assert.equal(q.u, "https://api.socialmediacorner.co/gen/quota");
  assert.deepEqual(JSON.parse(JSON.stringify({ ...q.o, signal: !!q.o.signal })), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + TOK }, body: JSON.stringify({ anon: ANON }), credentials: "omit", cache: "no-store", signal: true });
  assert.deepEqual(Object.keys(w.smcOnIstek).sort(), ["me", "quota"]);
  for (const k of ["me", "quota"]) assert.deepEqual(Object.keys(w.smcOnIstek[k]).sort(), ["ayni", "iptal", "p"]);
  // J istek() ile UH istek() /auth/me seçenekleri (kaynak): aynı başlık, credentials, cache, mode
  assert.ok(J.includes("var h={'Accept':'application/json'},tok=tokenAl(),o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;"));
  assert.ok(UH.includes("var tok=tokenAl(),h={'Accept':'application/json'},o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;"));
  // HC sor(): gövde ve seçenekler GK'nin tarifinden (kaux8b), sözle birebir
  assert.ok(HC.includes("function hakIstek(t){if(typeof window.smcHakIstek==='function')return window.smcHakIstek(t);"));
  assert.ok(HC.includes("(on?on.p:fetch(API+'/gen/quota',o))"));
});

test("1b) GK data-erken=\"me\": yalnız /auth/me (istek listesi sayfanın özniteliğinden)", () => {
  const { w, ag } = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON }, erken: "me", yol: "/" });
  assert.deepEqual(ag.cagri.map((c) => c.u), ["https://api.socialmediacorner.co/auth/me"]);
  assert.deepEqual(Object.keys(w.smcOnIstek), ["me"]);
});

test("1c) GK istek yok: misafir (yönlendirir), data-erken yok, api-base yok, örnek kip #ornek / yerelde #oturum; boş data-erken", () => {
  const m = gkPencere({});
  assert.equal(m.ag.cagri.length, 0); assert.equal(m.w.smcOnIstek, undefined); assert.equal(m.git.length, 1, "misafir kayda/girişe gider");
  for (const o of [{ erken: null }, { erken: "" }, { api: null }, { api: "" }, { host: "localhost", hash: "#ornek" }, { host: "localhost", hash: "#oturum" }, { host: "x.pages.dev", hash: "#oturum" }]) {
    const r = gkPencere({ yerel: { "smc-oturum": TOK }, ...o });
    assert.equal(r.ag.cagri.length, 0, JSON.stringify(o)); assert.equal(r.w.smcOnIstek, undefined, JSON.stringify(o)); assert.equal(r.git.length, 0);
  }
  // canlı alan adında #oturum örnek kip değildir (UH ORNEK yalnız yerelde) → istek başlar
  assert.equal(gkPencere({ yerel: { "smc-oturum": TOK }, hash: "#oturum" }).ag.cagri.length, 2);
});

test("1d) GK belirteç kuralı: /auth/me yalnız düz değer (J/UH tokenAl, önce sessionStorage); /gen/quota {token} biçimini de alır (HC tok)", () => {
  const a = gkPencere({ oturum: { "smc-oturum": TOK2 }, yerel: { "smc-oturum": TOK } });
  assert.equal(a.ag.cagri[0].o.headers.Authorization, "Bearer " + TOK2, "sessionStorage önce");
  const j = gkPencere({ oturum: { "smc-oturum": JSON.stringify({ token: TOK2 }) } });
  assert.deepEqual(j.ag.cagri.map((c) => c.u.replace(/^https:\/\/[^/]+/, "")), ["/gen/quota"], "eski biçim: J/UH belirteç görmez, /auth/me başlamaz");
  assert.equal(j.ag.cagri[0].o.headers.Authorization, "Bearer " + TOK2);
  const k = gkPencere({ oturum: { "smc-oturum": JSON.stringify({ token: TOK2 }) }, yerel: { "smc-oturum": TOK } });
  assert.equal(k.ag.cagri[0].o.headers.Authorization, "Bearer " + TOK, "/auth/me: düz değer localStorage'dan (J ile aynı)");
  assert.equal(k.ag.cagri[1].o.headers.Authorization, "Bearer " + TOK2, "/gen/quota: HC gibi sessionStorage {token}");
  // smc-anon yoksa üretilir ve aynı anahtara yazılır (kaux8b; sunucu UUID ister, boş anon 400 dönerdi)
  const y = gkPencere({ yerel: { "smc-oturum": TOK } }), ya = JSON.parse(y.ag.cagri[1].o.body).anon;
  assert.match(ya, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); assert.equal(y.w.localStorage.getItem("smc-anon"), ya);
});

test("1e) GK güvenlik: nesnede belirteç/yanıt gövdesi yok; ayni yalnız aynı belirteç+gövdede; load'da alınmayan söz iptal+silinir; pageshow persisted da siler", async () => {
  const { w, ag, dinle } = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } });
  const O = w.smcOnIstek;
  assert.ok(!JSON.stringify(O).includes(TOK), "belirteç nesnede yazılı değil");
  assert.ok(!/\.json\(|\.text\(|\.body/.test(kes(GK, "function erken(){", "\n  }\n")), "GK yanıtı okumaz");
  assert.equal(O.me.ayni(TOK, undefined), true); assert.equal(O.me.ayni(TOK2, undefined), false); assert.equal(O.me.ayni(TOK, "{}"), false);
  assert.equal(O.quota.ayni(TOK, JSON.stringify({ anon: ANON })), true); assert.equal(O.quota.ayni(TOK, '{"anon":""}'), false);
  // reddedilen söz işlenmemiş ret bırakmaz (GK p.then(null, …) bağlar)
  assert.ok(GK.includes("p.then(null,function(){});"));
  // load: hiçbiri alınmadıysa ikisi de iptal ve nesne silinir
  dinle.load.forEach((f) => f());
  assert.equal(w.smcOnIstek, undefined); assert.ok(ag.cagri.every((c) => c.iptal));
  await Promise.allSettled([O.me && O.me.p, O.quota && O.quota.p].filter(Boolean));
  // pageshow (persisted): bfcache dönüşünde eski söz kalmaz
  const b = gkPencere({ yerel: { "smc-oturum": TOK } });
  b.dinle.pageshow.forEach((f) => f({ persisted: false })); assert.equal(typeof b.w.smcOnIstek, "object", "ilk gösterim silmez");
  b.dinle.pageshow.forEach((f) => f({ persisted: true })); assert.equal(b.w.smcOnIstek, undefined); assert.ok(b.ag.cagri.every((c) => c.iptal));
  // alınmış söz load'da iptal edilmez
  const c = gkPencere({ yerel: { "smc-oturum": TOK } }); const al = onAlKur(c.w); assert.ok(al("me", TOK)); c.dinle.load.forEach((f) => f());
  assert.ok(!c.ag.cagri[0].iptal); assert.ok(c.ag.cagri[1].iptal, "alınmayan quota iptal");
  assert.equal(c.w.smcOnIstek, undefined);
});

/* ================= 2) onAl (J, UH, HC, K aynı) ================= */
const ON_AL = (src) => kes(src, "function onAl(k,tok,govde){", "return s}");
function onAlKur(w, src = J) { const c = { window: w }; vm.runInNewContext(ON_AL(src) + "\nthis.onAl=onAl;", c); return c.onAl; }
test("2a) onAl dört dosyada birebir aynı; tek kullanımlık (anahtar silinir, ikisi alınınca nesne silinir); eşleşmezse iptal + null", () => {
  assert.equal(ON_AL(UH), ON_AL(J)); assert.equal(ON_AL(HC), ON_AL(J)); assert.equal(ON_AL(K), ON_AL(J), "K (kaux8b)");
  const { w, ag } = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } });
  const al = onAlKur(w);
  const me = al("me", TOK);
  assert.ok(me && me.p); assert.equal(w.smcOnIstek.me, undefined); assert.equal(typeof w.smcOnIstek, "object");
  assert.equal(al("me", TOK), null, "ikinci alış yok");
  const q = al("quota", TOK, JSON.stringify({ anon: ANON }));
  assert.ok(q && q.p); assert.equal(w.smcOnIstek, undefined, "ikisi alınınca nesne silindi");
  assert.ok(!("smcOnIstek" in w));
  assert.equal(al("me", TOK), null, "nesne yokken null");
  assert.ok(ag.cagri.every((c) => !c.iptal));
  // belirteç değiştiyse (ör. başka sekmede çıkış/giriş): söz iptal, null → betik kendisi ister
  const b = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } }), al2 = onAlKur(b.w, HC);
  assert.equal(al2("me", TOK2), null); assert.ok(b.ag.cagri[0].iptal);
  assert.equal(al2("quota", TOK, '{"anon":"baska"}'), null, "gövde farklı"); assert.ok(b.ag.cagri[1].iptal);
  assert.equal(b.w.smcOnIstek, undefined);
});

/* ================= 3) J ================= */
function jIstek(w) {
  const c = { window: w, API: "https://api.socialmediacorner.co", fetch: w.fetch, AbortController: AC, SON_HATA: null, zamanlar: [], tokenAl: () => TOK,
    zaman: (f, ms) => { c.zamanlar.push({ f, ms }); return c.zamanlar.length; }, clearTimeout: () => {} };
  vm.runInNewContext(ON_AL(J) + "\n" + kes(J, "function istek(yolu,yontem,govde,sec){", "return j});\n}") + "\nthis.istek=istek;this.onAl=onAl;", c);
  return c;
}
test("3a) J istek(): sec.on varsa fetch atılmaz, yanıt aynı işlenir (_s, gövde); 8 sn sınırı sözün isteğini de iptal eder → _s 0 (ağ dalı)", async () => {
  const { w, ag } = gkPencere({ yerel: { "smc-oturum": TOK } });
  const c = jIstek(w);
  const p = c.istek("/auth/me", "GET", undefined, { sure: 8000, on: c.onAl("me", TOK) });
  assert.equal(ag.cagri.length, 2, "yeni fetch yok (GK'nin 2 isteği)");
  assert.equal(c.zamanlar[0].ms, 8000);
  ag.cagri[0].ok(yanit(200, { ok: true, user: { id: 7 } }));
  const r = await p; assert.equal(r._s, 200); assert.equal(r.user.id, 7);
  // zaman aşımı: J'nin sinyali kesilince GK isteği de kesilir, sonuç bugünkü gibi {error:'network',_s:0}
  const b = gkPencere({ yerel: { "smc-oturum": TOK } }), cb = jIstek(b.w);
  const pb = cb.istek("/auth/me", "GET", undefined, { sure: 8000, on: cb.onAl("me", TOK) });
  cb.zamanlar[0].f();
  assert.ok(b.ag.cagri[0].iptal);
  assert.deepEqual(JSON.parse(JSON.stringify(await pb)), { error: "network", _s: 0 });
  // 401 / 500 / 503 not_ready gövdeleri aynı yoldan
  for (const [s, j] of [[401, { ok: false, error: "auth" }], [500, { ok: false, error: "server" }], [503, { ok: false, error: "not_ready" }]]) {
    const x = gkPencere({ yerel: { "smc-oturum": TOK } }), cx = jIstek(x.w);
    const px = cx.istek("/auth/me", "GET", undefined, { sure: 8000, on: cx.onAl("me", TOK) }); x.ag.cagri[0].ok(yanit(s, j));
    const rx = await px; assert.equal(rx._s, s); assert.equal(rx.error, j.error); assert.deepEqual(JSON.parse(JSON.stringify(cx.SON_HATA)), { s, e: j.error });
  }
  // on yoksa bugünkü fetch
  const d = gkPencere({ yerel: { "smc-oturum": TOK } }), cd = jIstek(d.w); cd.istek("/auth/me", "GET", undefined, { sure: 8000 });
  assert.equal(d.ag.cagri.length, 3); assert.equal(d.ag.cagri[2].o.headers.Authorization, "Bearer " + TOK);
});

test("3b) J yokla: yalnız yokla(true) sözü alır (sec {sure:8000,on}); korumaliBasla ilk denemede true, Yeniden dene/online false; smcOturumTazele yokla()", () => {
  const y = kes(J, "function yokla(ilk){", "\n  });\n}");
  assert.ok(y.includes("sec={sure:8000};\n  if(ilk)sec.on=onAl('me',tokenAl());\n  return istek('/auth/me','GET',undefined,sec)"));
  assert.ok(J.includes("  var ilk=true;\n  (function dene(son){onBasla();var o=ilk;ilk=false;yokla(o).then(function(r){"));
  const tz = kes(J, "window.smcOturumTazele=function T(){", "\n};");
  assert.ok(tz.includes("yokla().then(") && !tz.includes("yokla(true"));
  assert.ok(kes(J, "function acikBasla(){", "\n}\n").includes("yokla().then("), "açık sayfalar (kapısız) almaz");
  assert.equal((J.match(/onAl\('me'/g) || []).length, 1, "J'de tek alış yeri");
  // korumaliBasla: ilk çağrı yokla(true), yeniden deneme yokla(false)
  const L = [], ctx = { L, ORNEK: false, SAYFA: "genel", location: { search: "", replace() {} }, TEKRAR: null, Promise, tokenAl: () => TOK, girisYolu: () => "/hesap/giris",
    oturumBitti() {}, ekran() {}, hataGoster() {}, oturumKur() {}, yukle() {}, avpSonra() {}, cmsBiletAl() {}, donusOku() {}, onBasla() {}, onSil() {}, menuYerTut() {}, menuAc() {}, agDenemeKur() {} };
  ctx.yokla = (ilk) => { L.push(ilk); return Promise.resolve({ d: "hata", kod: "network" }); };
  vm.runInNewContext(kes(J, "function korumaliBasla(){", "\n}\n"), ctx);
  ctx.korumaliBasla();
  return bekle().then(() => { assert.deepEqual(L, [true]); ctx.TEKRAR(null); assert.deepEqual(L, [true, false]); });
});

/* ================= 4) UH ================= */
function uhIstek(w) {
  const c = { window: w, API: "https://api.socialmediacorner.co", fetch: w.fetch, AbortController: AC, zamanlar: [], tokenAl: () => TOK,
    setTimeout: (f, ms) => { c.zamanlar.push({ f, ms }); return c.zamanlar.length; }, clearTimeout: () => {} };
  vm.runInNewContext(ON_AL(UH) + "\n" + kes(UH, "function istek(yol,yontem,on){", "return j});\n}") + "\nthis.istek=istek;this.onAl=onAl;", c);
  return c;
}
test("4) UH: studyoBasla sözü alır; istek() 12 sn sınırı sözün isteğini iptal eder; meTazele, uyelikYokla ve çıkış almaz", async () => {
  assert.ok(kes(UH, "function studyoBasla(){", "\n}\n").includes("istek('/auth/me',undefined,onAl('me',tokenAl())).then(meIsle);"));
  assert.equal((UH.match(/onAl\('me'/g) || []).length, 1);
  assert.ok(UH.includes("function meTazele(){return istek('/auth/me').then(donusMe)}"));
  assert.ok(kes(UH, "function uyelikYokla(){", "\n}\n").includes("istek('/auth/me').then("));
  const { w, ag } = gkPencere({ yerel: { "smc-oturum": TOK }, erken: "me", yol: "/" });
  const c = uhIstek(w);
  const p = c.istek("/auth/me", undefined, c.onAl("me", TOK));
  assert.equal(ag.cagri.length, 1); assert.equal(c.zamanlar[0].ms, 12000); assert.equal(w.smcOnIstek, undefined);
  ag.cagri[0].ok(yanit(200, { ok: true, user: { id: 3 } }));
  const r = await p; assert.equal(r._s, 200); assert.equal(r.user.id, 3);
  const b = gkPencere({ yerel: { "smc-oturum": TOK }, erken: "me", yol: "/" }), cb = uhIstek(b.w);
  const pb = cb.istek("/auth/me", undefined, cb.onAl("me", TOK)); cb.zamanlar[0].f();
  assert.ok(b.ag.cagri[0].iptal); assert.deepEqual({ ...(await pb) }, { _s: 0 });
});

/* ================= 5) HC ================= */
function hcSor(w, anonDeger = ANON) {
  const c = { window: w, API: "https://api.socialmediacorner.co", fetch: w.fetch, AbortController: AC, zamanlar: [], sessionStorage: w.sessionStorage, localStorage: depo({ "smc-oturum": TOK, "smc-anon": anonDeger }), JSON,
    setTimeout: (f, ms) => { c.zamanlar.push({ f, ms }); return c.zamanlar.length; }, clearTimeout: () => {} };
  vm.runInNewContext(kes(HC, "function tok(){", "return r}") + "\n" + kes(HC, "var YED;", "}}return a}") + "\n" + ON_AL(HC) + "\n" + kes(HC, "var SORULDU;", "return r})}") + "\nthis.sor=sor;", c);
  return c;
}
test("5) HC: yalnız ilk sor() sözü alır (gövde birebir); ikinci sor yeni istek; anon farklıysa söz iptal + kendi isteği; 10 sn sınırı sözü de keser", async () => {
  assert.ok(HC.indexOf("var SORULDU;") > HC.indexOf("\ntazele();"), "ilk sor() bildirimden önce çalışır; SORULDU değersiz bildirilir");
  assert.ok(!/var SORULDU\s*=/.test(HC));
  const { w, ag } = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } });
  w.sessionStorage = depo(); w.localStorage = depo({ "smc-oturum": TOK, "smc-anon": ANON });
  const c = hcSor(w);
  c.onAlJ = onAlKur(w); c.onAlJ("me", TOK); // J kendi sözünü aldı
  const p = c.sor();
  assert.equal(ag.cagri.length, 2, "yeni istek yok"); assert.equal(w.smcOnIstek, undefined, "ikisi alındı → nesne silindi");
  assert.equal(c.zamanlar[0].ms, 10000);
  ag.cagri[1].ok(yanit(200, { ok: true, plan: "pro", left: 5 }));
  assert.deepEqual({ ...(await p) }, { ok: true, plan: "pro", left: 5 });
  c.sor(); assert.equal(ag.cagri.length, 3, "tazeleme kendi isteği"); assert.equal(ag.cagri[2].o.body, JSON.stringify({ anon: ANON }));
  // anon başka (GK'den sonra değişti): söz iptal, kendi isteği
  const b = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } }); b.w.sessionStorage = depo(); b.w.localStorage = depo({ "smc-oturum": TOK, "smc-anon": ANON });
  b.w.localStorage.setItem("smc-anon", "11111111-2222-4333-8444-555555555555"); const cb = hcSor(b.w, "11111111-2222-4333-8444-555555555555"); cb.sor();
  assert.ok(b.ag.cagri[1].iptal); assert.equal(b.ag.cagri.length, 3); assert.equal(b.ag.cagri[2].o.body, '{"anon":"11111111-2222-4333-8444-555555555555"}');
  // 10 sn: sözün isteği de kesilir, sonuç null (bugünkü hata dalı)
  const z = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } }); z.w.sessionStorage = depo(); z.w.localStorage = depo({ "smc-oturum": TOK, "smc-anon": ANON });
  const cz = hcSor(z.w); const pz = cz.sor(); cz.zamanlar[0].f();
  assert.ok(z.ag.cagri[1].iptal); assert.equal(await pz, null);
  // 500 ve 503 not_ready → null (bugünkü gibi)
  for (const s of [500, 503]) { const x = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } }); x.w.sessionStorage = depo(); x.w.localStorage = depo({ "smc-oturum": TOK, "smc-anon": ANON });
    const cx = hcSor(x.w); const px = cx.sor(); x.ag.cagri[1].ok(yanit(s, { ok: false, error: s === 503 ? "not_ready" : "server" })); assert.equal(await px, null); }
});

/* ================= 6) uçtan uca sayım ================= */
test("6) sayfa başına kabuk isteği 2, çift istek 0: hesap (GK me+quota → J+HC alır), Stüdyo (GK me+quota → UH+K alır); sonra smcOnIstek yok", async () => {
  // hesap sayfası
  const h = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON } });
  h.w.sessionStorage = depo(); h.w.localStorage = depo({ "smc-oturum": TOK, "smc-anon": ANON });
  const j = jIstek(h.w); j.istek("/auth/me", "GET", undefined, { sure: 8000, on: j.onAl("me", TOK) });
  hcSor(h.w).sor();
  h.dinle.load.forEach((f) => f());
  assert.deepEqual(h.ag.cagri.map((c) => c.u.replace(/^https:\/\/[^/]+/, "")), ["/auth/me", "/gen/quota"]);
  assert.ok(h.ag.cagri.every((c) => !c.iptal)); assert.equal(h.w.smcOnIstek, undefined);
  // Stüdyo: GK me + quota; UH ve K alır (K'nin tüketimi smc-kabuk-kaux8b.test.mjs'de) → toplam 2
  const s = gkPencere({ yerel: { "smc-oturum": TOK, "smc-anon": ANON }, yol: "/" });
  const u = uhIstek(s.w); u.istek("/auth/me", undefined, u.onAl("me", TOK));
  assert.ok(onAlKur(s.w, K)("quota", TOK, JSON.stringify({ anon: ANON })));
  s.dinle.load.forEach((f) => f());
  assert.deepEqual(s.ag.cagri.map((c) => c.u.replace(/^https:\/\/[^/]+/, "")), ["/auth/me", "/gen/quota"]); assert.equal(s.w.smcOnIstek, undefined);
});

/* ================= 7) HTML, CSP, metin ================= */
const HTML = (() => { const l = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) l.push(p); } }; gez(""); return l; })();
test("7a) HTML: kapı <head>'de ilk betik (tema-boot/theme.js'ten önce), kabuk betiklerinden önce; hesap sayfaları (smc-hesap.js, 22) ve Stüdyo (studyo-kabuk.js, 18) \"me quota\"", () => {
  const say = { hesap: 0, studyo: 0 };
  for (const p of HTML) {
    const h = oku(p); if (!h.includes("giris-kapisi.js")) continue;
    const m = h.match(/<script src="\/assets\/giris-kapisi\.js\?v=g10" data-erken="(me quota)( paylas)?"><\/script>/); assert.ok(m, p); assert.equal(!!m[2], h.includes("/assets/studyo-kabuk.js?v=") && h.includes("id=\"hak\""), p + ": paylaşım AI Video ve hak hapı olan Stüdyo sayfalarında (kaux8d)");
    const hs = h.includes("/assets/smc-hesap.js?v="), st = h.includes("/assets/studyo-kabuk.js?v=");
    assert.ok(hs !== st, p + ": tek kabuk türü");
    say[hs ? "hesap" : "studyo"]++;
    const i = h.indexOf("giris-kapisi.js"); assert.ok(i < h.indexOf("</head>"), p);
    assert.equal(h.indexOf("<script"), h.indexOf('<script src="/assets/giris-kapisi.js'), p + ": kapı ilk eşzamanlı betik (tema betiklerinden önce; istek erken başlar)");
    assert.ok(h.indexOf('<meta name="api-base"') >= 0 && h.indexOf('<meta name="api-base"') < i, p + ": api-base kapıdan önce");
    for (const f of ["smc-hesap.js", "ust-hesap.js", "hak-cip.js", "studyo-kabuk.js"]) { const k = h.indexOf("/assets/" + f); if (k >= 0) assert.ok(i < k, p + " " + f); }
  }
  assert.deepEqual(say, { hesap: 22, studyo: 18 });
});

test("7b) CSP kuralı: connect-src API kökenini içerir, script-src satır içi betiğe izin vermez (unsafe-inline/nonce/hash yok); kapı dış dosya; kaux8 dilimleri metin eklemez; kapı metin yazmaz", () => {
  // CSP'nin tamamı sabitlenmez (onaylı bir CSP değişikliği bu testi bozmamalı); kaux8'in dayandığı iki koşul denetlenir.
  const H = oku("_headers"), csp = H.split("\n").filter((x) => /Content-Security-Policy:/.test(x));
  assert.ok(csp.length > 0);
  for (const x of csp) {
    const cs = (x.match(/connect-src([^;]*)/) || [])[1] || "", ss = (x.match(/script-src([^;]*)/) || [])[1] || "";
    assert.ok(cs.includes("https://api.socialmediacorner.co") && cs.includes("https://corner-forms.berkay-999.workers.dev"), "connect-src API kökeni");
    assert.ok(ss.includes("'self'") && !/'unsafe-inline'|'nonce-|'sha(256|384|512)-|'strict-dynamic'/.test(ss), "script-src satır içi betiğe kapalı");
  }
  for (const p of HTML) assert.ok(!/<script>[^<]*smcOnIstek/.test(oku(p)), p);
  // Yalnız bu işin dokunduğu dilimler (onAl, istek, yokla, sor): kullanıcıya görünen dize eklenmez. Dize listesi açık yazılı,
  // düşerse farkı gösterir. Dosyanın geri kalanındaki hak/ödeme/yasal metinler bu testin işi değil (kendi testleri var).
  const fn = (src, ad) => { const i = src.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); let d = 0; for (let k = src.indexOf("{", i); k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } assert.fail(ad); };
  const dizeler = (x) => [...x.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g)].map((m) => m[0]).filter((t) => /[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(t) && / |[^\x00-\x7f]/.test(t.slice(1, -1)));
  const D = {}; for (const [ad, src, ads] of [["J", J, ["onAl", "istek", "yokla"]], ["UH", UH, ["onAl", "istek"]], ["HC", HC, ["onAl", "hakIstek", "sor"]], ["K", K, ["onAl", "hakSor", "anonAl"]]]) for (const a of ads) D[ad + "." + a] = dizeler(fn(src, a));
  assert.deepEqual(D, { "J.onAl": [], "J.istek": ["'Bearer '"], "J.yokla": [], "UH.onAl": [], "UH.istek": ["'Bearer '"], "HC.onAl": [], "HC.hakIstek": ["'Bearer '"], "HC.sor": [], "K.onAl": [], "K.hakSor": [], "K.anonAl": [] });
  assert.deepEqual(dizeler(GK.replace(/\/\*[\s\S]*?\*\//g, "")), ["'Bearer '", "' me '", "'Bearer '", "' quota '", "' paylas '"], "kapıda kullanıcı metni yok (yalnız data-erken belirteçleri ve Bearer)");
  assert.ok(!/textContent|innerHTML|createElement|setAttribute/.test(GK), "kapı ekrana yazmaz");
  // sunucu tarafı yok: kapı yalnız iki uç, başka uç yok
  assert.deepEqual([...GK.matchAll(/'(\/[a-z]+\/[a-z]+)'/g)].map((m) => m[1]).filter((x) => !/^\/(hesap|en)\//.test(x)), ["/auth/me", "/gen/quota"]);
});

/* ================= 8) ?v ================= */
test("8) ?v: kapı ve kabuk betikleri tüm yükleyicilerde tek sürüm (TR + EN); eski yok", () => {
  const V = { "giris-kapisi.js": ["g10", 40], "smc-hesap.js": ["f117", 33], "ust-hesap.js": ["f55", 43], "hak-cip.js": ["f43", 41], "studyo-kabuk.js": ["f71", 20] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g"); let say = 0;
    for (const p of HTML) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  for (const [p, en] of [["genel-bakis.html", "en/overview.html"], ["index.html", "en/index.html"], ["kutuphane.html", "en/library.html"], ["ai-video.html", "en/ai-video.html"], ["hesap/ayarlar.html", "en/hesap/settings.html"]])
    for (const x of [p, en]) assert.match(oku(x), /\/assets\/giris-kapisi\.js\?v=g10" data-erken="me quota( paylas)?"/, x);
});
