// kaux8b — Stüdyo sayfalarında /gen/quota <head>'de başlar; istek gövdesi ve seçenekleri tek kaynaktan.
// 1) giris-kapisi.js (GK) window.smcHakIstek(belirteç, kimlik) → {govde, secenek}; GK'nin erken isteği, hak-cip.js (HC) ve studyo-kabuk.js (K) aynı
//    tarifi kullanır. Anonim kimlik anahtarı 'smc-anon' ve UUID kuralı değişmedi; eksik/bozuksa üretilip aynı anahtara yazılır.
// 2) 18 Stüdyo sayfası data-erken="me quota"; K'nin ilk sorgusu sözü alır, ikinci fetch atmaz. Sayfa başına kabuk isteği yine 2.
// 3) Söz tek atımlık: çıkış, hesap değişimi, bfcache dönüşü ve load temizliğinden sonra eski yanıt kullanılmaz; Tekrar dene/online/bfcache yeni istek.
// 4) hesap/admin.html (kapısı yok): HC aynı biçimi kendisi kurar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const GK = oku("assets/giris-kapisi.js"), HC = oku("assets/hak-cip.js"), K = oku("assets/studyo-kabuk.js"), UH = oku("assets/ust-hesap.js");
const kes = (k, bas, son) => { const i = k.indexOf(bas), j = k.indexOf(son, i); assert.ok(i >= 0 && j > i, bas); return k.slice(i, j + son.length); };
const API = "https://api.socialmediacorner.co";
const TOK = "a".repeat(43), TOK2 = "B".repeat(43), ANON = "0b6c1f43-2d6e-4b7a-9d1c-8a4e2f6b1c3d";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const duz = (x) => JSON.parse(JSON.stringify(x));

/* ---------- sahte sayfa: GK + K + HC aynı pencerede, tek ağ kaydı ---------- */
function depo(o = {}, { yazilmaz = false } = {}) { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (yazilmaz) throw new Error("QuotaExceeded"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; }
class AC { constructor() { const s = this; this.signal = { aborted: false, l: [], addEventListener: (t, f) => { if (t === "abort") s.signal.l.push(f); } }; } abort() { if (this.signal.aborted) return; this.signal.aborted = true; this.signal.l.forEach((f) => f()); } }
const yanit = (s, j) => ({ status: s, ok: s >= 200 && s < 300, text: () => Promise.resolve(JSON.stringify(j)), json: () => Promise.resolve(duz(j)) });
function sayfa({ yerel = { "smc-oturum": TOK, "smc-anon": ANON }, erken = "me quota", kapi = true, host = "app.socialmediacorner.co", hash = "", yazilmaz = false } = {}) {
  const cagri = [], dinle = {}, zaman = [];
  const w = { location: { hostname: host, pathname: "/", search: "", hash, replace() {} }, sessionStorage: depo(), localStorage: depo(yerel, { yazilmaz }), URLSearchParams, Promise, JSON, Uint8Array, crypto: globalThis.crypto,
    AbortController: AC, addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); },
    fetch: (u, o = {}) => new Promise((ok, red) => { const c = { u, o, ok, red }; cagri.push(c); if (o.signal) o.signal.addEventListener("abort", () => { c.iptal = true; red(Object.assign(new Error("x"), { name: "AbortError" })); }); }),
    setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {},
    document: { currentScript: { getAttribute: (k) => (k === "data-erken" ? erken : null) }, querySelector: () => ({ getAttribute: () => API }) } };
  w.window = w; vm.createContext(w);
  if (kapi) vm.runInContext(GK, w);
  /* K: gerçek dilimler (oturumJeton, depo yolu, anonAl, post, onAl, hakSor) kendi kapsamında */
  const k = vm.runInContext("(function(){var API=" + JSON.stringify(API) + ",D={};" + kes(K, "function uuid(){", "\n") + kes(K, "function oturumJeton(){", "\n  return null}") + "\n" + kes(K, "var JETON_YOL", ";") + "\n"
    + kes(K, "function depo(k,v){", "\n") + kes(K, "function anonAl(){", "return(D.anon=a)}") + kes(K, "function post(yol,govde,ms,kalici,dis,hz){", "\n}\n") + kes(K, "function onAl(k,tok,govde){", "return s}") + "\n" + kes(K, "var hakSoruldu=false;", ":null})}") + "\nreturn {hakSor:hakSor,anonAl:anonAl,post:post}})()", w);
  const hc = vm.runInContext("(function(){var API=" + JSON.stringify(API) + ";" + kes(HC, "function tok(){", "return r}") + "\n" + kes(HC, "var YED;", "}}return a}") + "\n" + kes(HC, "function onAl(k,tok,govde){", "return s}") + "\n" + kes(HC, "var SORULDU;", "return r})}") + "\nreturn {sor:sor,hakIstek:hakIstek}})()", w);
  const kota = () => cagri.filter((c) => c.u.endsWith("/gen/quota"));
  return { w, k, hc, cagri, kota, dinle, zaman, olay: (t, e) => (dinle[t] || []).forEach((f) => f(e)) };
}
const sinyalsiz = (o) => { const x = { ...o }; delete x.signal; const h = {}; for (const [a, v] of Object.entries(x.headers)) h[a.toLowerCase()] = v; return duz({ ...x, headers: h }); };

/* ================= 1) tek kaynak ================= */
test("1a) GK, K ve HC'nin /gen/quota isteği aynı: gövde bayt bayt, seçenekler (POST, credentials omit, cache no-store, belirteç) birebir", () => {
  const s = sayfa(); // GK'nin isteği
  const gk = s.kota()[0];
  assert.equal(gk.o.body, JSON.stringify({ anon: ANON }));
  assert.deepEqual(sinyalsiz(gk.o), { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + TOK }, body: JSON.stringify({ anon: ANON }), credentials: "omit", cache: "no-store" });
  const kk = sayfa({ erken: "" }); kk.k.hakSor(); assert.deepEqual(sinyalsiz(kk.kota()[0].o), sinyalsiz(gk.o), "K kendi isteği");
  const hh = sayfa({ erken: "" }); hh.hc.sor(); assert.deepEqual(sinyalsiz(hh.kota()[0].o), sinyalsiz(gk.o), "HC kendi isteği");
  // misafir: belirteç başlığı yok, gövde aynı biçim
  const m = sayfa({ erken: "", yerel: { "smc-anon": ANON } }); m.k.hakSor(); m.hc.sor();
  for (const c of m.kota()) assert.deepEqual(sinyalsiz(c.o).headers, { "content-type": "application/json" });
});

test("1b) anonim kimlik: anahtar 'smc-anon' ve UUID kuralı aynı; geçerliyse dokunulmaz, eksik/bozuksa üretilip yazılır; depo yazılamıyorsa sayfa boyunca tek değer", () => {
  const v = sayfa({ erken: "" }); assert.equal(v.k.anonAl(), ANON); assert.equal(v.w.localStorage.getItem("smc-anon"), ANON);
  for (const bozuk of [undefined, "", "abc", ANON + "0"]) {
    const y = { "smc-oturum": TOK }; if (bozuk !== undefined) y["smc-anon"] = bozuk;
    const s = sayfa({ yerel: y }), a = JSON.parse(s.kota()[0].o.body).anon;
    assert.match(a, UUID); assert.equal(s.w.localStorage.getItem("smc-anon"), a); assert.equal(s.k.anonAl(), a);
    s.k.hakSor(); assert.equal(s.kota().length, 1, "yeni üretilen kimlikte de söz tutar, ikinci istek yok");
  }
  const z = sayfa({ yerel: { "smc-oturum": TOK }, yazilmaz: true }), a = JSON.parse(z.kota()[0].o.body).anon;
  assert.match(a, UUID); assert.equal(z.k.anonAl(), a); z.k.hakSor(); assert.equal(z.kota().length, 1); assert.ok(!z.kota()[0].iptal);
  // crypto.randomUUID yoksa (güvenli olmayan bağlam) yedek de geçerli UUID
  const e = sayfa({ erken: "", yerel: {} }); e.w.crypto = { getRandomValues: (x) => globalThis.crypto.getRandomValues(x) }; assert.match(e.w.smcHakIstek.anon(), UUID);
});

test("1c) kaynak örnek kipte de var (#ornek; istek atılmaz); K anahtarı yalnız kaynak yüklenmediğinde okur", () => {
  const s = sayfa({ host: "localhost", hash: "#ornek" }); assert.equal(typeof s.w.smcHakIstek, "function"); assert.equal(s.cagri.length, 0);
  const y = kes(K, "function anonAl(){", "return(D.anon=a)}"); assert.ok(y.indexOf("return(D.anon=f.anon())") < y.indexOf("'smc-anon'"), "önce ortak kaynak");
  assert.ok(!K.replace(y, "").replace(/\/\*[\s\S]*?\*\//g, "").includes("'smc-anon'"), "K anahtarı yalnız kaynak yüklenmediğinde, anonAl yedeğinde okur");
  assert.equal((K.match(/anon:anonAl\(\)\},10000/g) || []).length, 1, "K'de yalnız kaynak yüklenmediğinde kullanılan yedek");
});

/* ================= 2) K sözü tüketir ================= */
test("2a) K'nin ilk sorgusu <head>'deki sözü alır: ikinci fetch yok, sonuç aynı işlenir; sayfada tek /gen/quota ve nesnede quota kalmaz", async () => {
  const s = sayfa(); const p = s.k.hakSor();
  assert.equal(s.kota().length, 1); assert.equal(s.w.smcOnIstek.quota, undefined); assert.equal(typeof s.w.smcOnIstek.me, "object", "/auth/me sözü UH'ye kalır");
  assert.equal(s.zaman.at(-1).ms, 10000);
  s.olay("load"); assert.ok(!s.kota()[0].iptal, "alınmış söz load'da kesilmez");
  s.kota()[0].ok(yanit(200, { ok: true, left: 7, cap: 40 })); assert.deepEqual(duz(await p), { ok: true, left: 7, cap: 40 });
});

test("2b) hata yolları aynı: 401, 500, 503 not_ready, bozuk gövde ve ağ hatası bugünkü {kod,status} ile döner; 10 sn sınırı erken isteği de keser", async () => {
  const hata = async (s, coz) => { const p = s.k.hakSor(); coz(s.kota().at(-1), s); try { await p; } catch (e) { return duz({ kod: e.kod, status: e.status }); } assert.fail("hata bekleniyordu"); };
  const yollar = [(c) => c.ok(yanit(401, { ok: false, error: "auth" })), (c) => c.ok(yanit(500, { ok: false, error: "server" })), (c) => c.ok(yanit(503, { ok: false, error: "not_ready" })), (c) => c.ok({ status: 502, ok: false, json: () => Promise.reject(new Error("x")) }), (c) => c.red(new TypeError("ag")), (c, s) => s.zaman.at(-1).f()];
  for (const y of yollar) assert.deepEqual(await hata(sayfa(), y), await hata(sayfa({ erken: "" }), y), String(y));
  const z = sayfa(), p = z.k.hakSor(); z.zaman.at(-1).f(); await assert.rejects(p); assert.ok(z.kota()[0].iptal);
});

test("2c) yalnız ilk sorgu alır: Yeniden dene, çevrimiçi olma ve bfcache tazelemesi her seferinde yeni istek; açılış sorguları hakSor'dan geçer", () => {
  const s = sayfa(); s.k.hakSor(); s.k.hakSor(); s.k.hakSor(); assert.equal(s.kota().length, 3);
  // ilk sorgu söz yokken yapıldıysa sonradan beliren söz de alınmaz
  const g = sayfa({ erken: "" }); g.k.hakSor(); let ip = 0; g.w.smcOnIstek = { quota: { p: Promise.resolve(), ayni: () => true, iptal: () => ip++ } }; g.k.hakSor(); assert.equal(g.kota().length, 2);
  assert.ok(kes(K, "function quotaSor(ilk,donus){", "\n}\n").includes("return D.hakSoz=hakSor().then(")); assert.ok(kes(K, "function hakHafif(donus){", "\n}\n").includes("return hakSor().then("));
  assert.equal((K.match(/onAl\('quota'/g) || []).length, 1);
});

/* ================= 3) çıkış / hesap değişimi / bfcache ================= */
test("3a) çıkış: söz başladıktan sonra oturum silindiyse eski yanıt kullanılmaz; istek kesilir, yenisi belirteçsiz atılır", async () => {
  const s = sayfa(); s.w.localStorage.removeItem("smc-oturum"); const p = s.k.hakSor();
  assert.equal(s.kota().length, 2); assert.ok(s.kota()[0].iptal); assert.equal(sinyalsiz(s.kota()[1].o).headers.authorization, undefined);
  s.kota()[0].ok(yanit(200, { ok: true, left: 999, plan: "pro" })); s.kota()[1].ok(yanit(200, { ok: true, left: 1 }));
  assert.equal((await p).left, 1);
});

test("3b) hesap değişimi: belirteç ya da anonim kimlik değiştiyse söz kesilir, güncel oturumla istenir; yanıt yeni hesabındır (K ve HC)", async () => {
  for (const kim of ["k", "hc"]) {
    const s = sayfa(); s.w.localStorage.setItem("smc-oturum", TOK2); const p = kim === "k" ? s.k.hakSor() : s.hc.sor();
    assert.ok(s.kota()[0].iptal, kim); assert.equal(sinyalsiz(s.kota()[1].o).headers.authorization, "Bearer " + TOK2);
    s.kota()[1].ok(yanit(200, { ok: true, left: 2 })); assert.equal((await p).left, 2);
  }
  const a = sayfa(); a.w.localStorage.setItem("smc-anon", "11111111-2222-4333-8444-555555555555"); a.k.hakSor();
  assert.ok(a.kota()[0].iptal); assert.equal(a.kota()[1].o.body, '{"anon":"11111111-2222-4333-8444-555555555555"}');
});

test("3c) bfcache dönüşü ve load: alınmamış söz kesilip silinir, sonraki sorgu yenidir; ilk pageshow (persisted=false) söze dokunmaz", () => {
  for (const [t, e] of [["pageshow", { persisted: true }], ["load", {}]]) {
    const s = sayfa(); s.olay(t, e); assert.equal(s.w.smcOnIstek, undefined, t); assert.ok(s.kota()[0].iptal, t);
    s.k.hakSor(); assert.equal(s.kota().length, 2, t);
  }
  const i = sayfa(); i.olay("pageshow", { persisted: false }); i.k.hakSor(); assert.equal(i.kota().length, 1);
  // söz alındıktan sonra bfcache: dönüş tazelemesi yeni istek (çözülmüş yanıt ikinci kez kullanılamaz)
  const b = sayfa(); b.k.hakSor(); b.olay("pageshow", { persisted: true }); b.k.hakSor(); assert.equal(b.kota().length, 2);
});

test("3d) kaux2 güvencesi yerinde: UH dönüşte belirteç yoksa ya da başka hesapsa sayfayı baştan yükler, sonra hakkı tazeler", () => {
  const t = kes(UH, "function tazeleBak(){", "\n}\n");
  const i = t.indexOf("if(!tok){if(YUK_TOK||kim)yenidenYukle();return}"), j = t.indexOf("if(tok!==YUK_TOK&&(!kim||sahipOku()!==kim)){yenidenYukle();return}"), h = t.indexOf("H.tazele()");
  assert.ok(i > 0 && j > i && h > j); assert.ok(UH.includes("window.addEventListener('pageshow',donusBak);"));
});

/* ================= 4) sayfalar ================= */
const HTML = (() => { const l = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) l.push(p); } }; gez(""); return l; })();
test("4a) Stüdyo sayfaları (TR + EN, 18): data-erken=\"me quota\", kapı K'den önce; K ile HC aynı sayfada hakkı iki kez istemez", () => {
  const L = HTML.filter((p) => { const h = oku(p); return h.includes("/assets/studyo-kabuk.js?v=") && h.includes("/assets/giris-kapisi.js?v="); });
  assert.equal(L.length, 18); assert.equal(L.filter((p) => p.startsWith("en/")).length, 9);
  for (const p of L) { const h = oku(p); const ek = h.includes("id=\"hak\"") ? " paylas" : ""; /* kaux8c, kaux8d: açılış yanıtı AI Video betikleri ve hak hapıyla paylaşılır */ assert.ok(h.includes('<script src="/assets/giris-kapisi.js?v=g12" data-erken="me quota' + ek + '"></script>'), p); assert.ok(h.indexOf("giris-kapisi.js") < h.indexOf("studyo-kabuk.js"), p); }
  assert.ok(kes(HC, "function tazele(){", "\n}").includes("smcKabukHak"), "HC Stüdyo'da soruyu kabuğa bırakır");
});

test("4b) kapısı olmayan tek hap sayfası hesap/admin.html: HC aynı biçimi kendisi kurar (GK ile birebir)", () => {
  const L = HTML.filter((p) => { const h = oku(p); return h.includes("/assets/hak-cip.js?v=") && !h.includes("/assets/giris-kapisi.js?v="); });
  assert.deepEqual(L, ["hesap/admin.html"]);
  const s = sayfa({ kapi: false }); s.hc.sor(); assert.equal(s.kota().length, 1);
  assert.deepEqual(sinyalsiz(s.kota()[0].o), sinyalsiz(sayfa().kota()[0].o));
  // kapı ağ hatasıyla yüklenemediyse K da çalışır: kayıtlı kimlik korunur, yoksa üretilip aynı anahtara yazılır
  const k = sayfa({ kapi: false }); k.k.hakSor(); assert.equal(k.kota().length, 1); assert.equal(k.kota()[0].o.body, JSON.stringify({ anon: ANON }));
  const y = sayfa({ kapi: false, yerel: {} }); y.k.hakSor(); const a = JSON.parse(y.kota()[0].o.body).anon; assert.match(a, UUID); assert.equal(y.w.localStorage.getItem("smc-anon"), a);
});
