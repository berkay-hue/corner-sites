// node --test src/aivideo-pro-arayuz.test.mjs — F19-9: Viral Pro arayüzü, kapı yükleyicisi ve /gen/quota aivideo_pro alanı.
// Kapı: Pro varlıkları yalnız sunucu aivideo_pro döndürdüğünde (proGorunur → bugün yalnız yönetim) yüklenir; HTML'de Pro dosya adı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { freshDb, call, F18 } from "./aivideo-pro-test-ortam.mjs";
import { PRO_BICIM } from "./aivideo-pro-sema.js";
import { PRO_SURE_SN } from "./aivideo-pro-istem.js";

const require = createRequire(import.meta.url);
const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, SITE), "utf8");
const A = require(new URL("assets/aivideo-pro-arayuz.js", SITE).pathname);
const ANON = "11111111-2222-4333-8444-555555555555";

// ---- /gen/quota: aivideo_pro yalnız yönetim hesabında ----
const quota = (db, who, env = {}) => call(db, { anon: ANON }, { path: "/gen/quota", who, env });

test("quota: yönetim hesabı (B) aivideo_pro alır; biçim sırası #49, test beta, hak 0", async () => {
  const db = freshDb();
  const r = await quota(db, "B");
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.ok(r.body.aivideo, "standart AI Video alanları korunur");
  const p = r.body.aivideo_pro;
  assert.deepEqual(p, { bicim: [...PRO_BICIM], beta: ["test"], sure_sn: [...PRO_SURE_SN], tur_max: 4, gunluk: 10, hak: 0 });
  assert.equal(p.bicim[0], "ikili_sec");
});

test("quota: üye (A), pro planlı (P), anonim ve pro:false → aivideo_pro yok, diğer alanlar aynı", async () => {
  const db = freshDb();
  const a = await quota(db, "A"), p = await quota(db, "P"), anon = await quota(db, null);
  for (const r of [a, p, anon]) { assert.equal(r.status, 200); assert.equal("aivideo_pro" in r.body, false); }
  assert.ok(a.body.aivideo && p.body.aivideo);
  const kapali = await quota(db, "B", { AIVIDEO_F18: F18(false) });
  assert.equal(kapali.status, 200);
  assert.equal("aivideo_pro" in kapali.body, false);
  // Yönetim hesabında Pro alanı dışında yanıt aynı biçimde: aivideo alanları kapalı/açık Pro ile değişmez
  const acik = await quota(db, "B");
  const { aivideo_pro, ...gerisi } = acik.body;
  assert.ok(aivideo_pro);
  assert.deepEqual(Object.keys(gerisi).sort(), Object.keys(kapali.body).sort());
});

test("quota: tur_max ve gunluk sunucu ayarından", async () => {
  const db = freshDb();
  const r = await quota(db, "B", { AIVIDEO_F18: F18({ acik: "", tur: 2, gunluk: 3 }) });
  assert.equal(r.body.aivideo_pro.tur_max, 2);
  assert.equal(r.body.aivideo_pro.gunluk, 3);
});

// ---- metinler ----
test("arayüz: METIN tr/en anahtar paritesi, boş metin yok; BICIM_SIRA = PRO_BICIM", () => {
  const tr = Object.keys(A.METIN.tr).sort(), en = Object.keys(A.METIN.en).sort();
  assert.deepEqual(tr, en);
  assert.ok(tr.length >= 30);
  for (const dil of ["tr", "en"]) for (const k of tr) {
    const v = A.METIN[dil][k];
    assert.ok(typeof v === "string" && v.trim().length > 0, `${dil}.${k}`);
  }
  for (const b of PRO_BICIM) assert.ok(A.METIN.tr["b_" + b] && A.METIN.en["b_" + b], b);
  assert.deepEqual([...A.BICIM_SIRA], [...PRO_BICIM]);
});

// ---- kapı: HTML ve varlıklar ----
test("kapı: ai-video sayfaları Pro dosyası yüklemez, yalnız küçük yükleyiciyi aivideo.js'ten sonra çağırır", () => {
  for (const sayfa of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(sayfa);
    assert.equal(h.includes("aivideo-pro"), false, sayfa);
    const i = h.indexOf('<script src="/assets/aivideo.js?v=f32" defer></script>');
    const k = h.indexOf('<script src="/assets/aivideo-vp-kapi.js?v=p2" defer></script>');
    assert.ok(i > 0 && k > i, sayfa);
    assert.equal(h.split("aivideo-vp-kapi.js").length - 1, 1, sayfa);
  }
  const kapi = oku("assets/aivideo-vp-kapi.js");
  assert.equal(kapi.includes("aivideo-pro"), false, "yükleyici dosya adını birleştirerek kurar");
});

test("kapı: yeni varlıklarda satır içi stil/olay özniteliği ve innerHTML yok", () => {
  for (const f of ["aivideo-vp-kapi.js", "aivideo-pro-surucu.js", "aivideo-pro-arayuz.js"]) {
    const s = oku("assets/" + f);
    assert.equal(/style\s*=\s*["']/.test(s), false, f);
    assert.equal(/\.style\./.test(s), false, f);
    assert.equal(/innerHTML|insertAdjacentHTML|document\.write/.test(s), false, f);
    assert.equal(/\son[a-z]+\s*=\s*["']/.test(s), false, f);
  }
  const css = oku("assets/aivideo-pro.css");
  for (const kural of css.match(/^[^{}@/][^{]*\{/gm) || []) {
    for (const sec of kural.replace("{", "").split(",")) assert.ok(/\.avp-|#avp-/.test(sec), `kapsam dışı seçici: ${sec.trim()}`);
  }
});

// ---- yükleyici node:vm içinde (sahte window/document/smcHak/fetch) ----
function ortam({ kok = true, api = "https://api.test", jeton = "J".repeat(43), anon = ANON, hak = {}, yanit = null } = {}) {
  const head = [], body = [], dinle = {}, istek = [];
  const depo = ilk => { const m = new Map(Object.entries(ilk)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
  const document = {
    querySelector: s => (s === 'meta[name="api-base"]' && api ? { getAttribute: () => api } : null),
    getElementById: id => (id === "aivideo-kok" && kok ? {} : null),
    createElement: t => ({ tag: t }),
    head: { appendChild: e => head.push(e) },
    body: { appendChild: e => body.push(e) },
    addEventListener: (ad, fn) => { (dinle[ad] ||= []).push(fn); },
  };
  const fetch = async (url, o) => {
    istek.push({ url, o });
    return { ok: true, json: async () => yanit };
  };
  const window = {
    smcHak: hak, sessionStorage: depo(jeton ? { "smc-oturum": JSON.stringify({ token: jeton }) } : {}),
    localStorage: depo(anon ? { "smc-anon": anon } : {}),
  };
  const ctx = vm.createContext({ window, document, fetch, setTimeout, JSON, Object, Array });
  vm.runInContext(oku("assets/aivideo-vp-kapi.js"), ctx);
  const bekle = () => new Promise(r => setTimeout(r, 5));
  const olay = async detail => { for (const fn of dinle["smc:aivideo"] || []) fn({ detail }); await bekle(); await bekle(); };
  return { window, head, body, istek, olay, bekle };
}
const PRO = { bicim: ["ikili_sec"], beta: ["test"], sure_sn: [15, 30], tur_max: 4, gunluk: 10, hak: 0 };

test("yükleyici: smcHak.av sarılır; aivideo_pro yoksa hiçbir şey eklenmez ve ek istek yok", async () => {
  let cagri = 0;
  const hak = { av: r => { cagri++; return "ok:" + (r && r.x); } };
  const o = ortam({ hak });
  assert.equal(o.window.smcHak.av.__vp, true);
  assert.equal(o.window.smcHak.av({ x: 1, aivideo: { acik: true } }), "ok:1", "özgün dönüş korunur");
  assert.equal(cagri, 1);
  await o.olay({ acik: true });
  assert.equal(o.istek.length, 0, "yanıt görüldü: ek quota isteği yok");
  assert.equal(o.head.length + o.body.length, 0);
  assert.equal(o.window.SmcAvProBilgi, undefined);
});

test("yükleyici: aivideo_pro varsa 1 stil + 3 betik sırayla (async=false), bir kez", () => {
  const hak = { av: () => 0 };
  const o = ortam({ hak });
  o.window.smcHak.av({ aivideo_pro: PRO });
  o.window.smcHak.av({ aivideo_pro: PRO });
  assert.deepEqual(o.head.map(e => [e.tag, e.rel, e.href]), [["link", "stylesheet", "/assets/aivideo-pro.css?v=p2"]]);
  assert.deepEqual(o.body.map(e => [e.tag, e.src, e.async]), [
    ["script", "/assets/aivideo-pro.js?v=p1", false],
    ["script", "/assets/aivideo-pro-surucu.js?v=p2", false],
    ["script", "/assets/aivideo-pro-arayuz.js?v=p2", false],
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(o.window.SmcAvProBilgi)), PRO);
  assert.equal(Object.isFrozen(o.window.SmcAvProBilgi), true);
});

test("yükleyici: #aivideo-kok yoksa veya biçim listesi boşsa yüklemez", () => {
  const o = ortam({ kok: false, hak: { av: () => 0 } });
  o.window.smcHak.av({ aivideo_pro: PRO });
  assert.equal(o.head.length + o.body.length, 0);
  const o2 = ortam({ hak: { av: () => 0 } });
  o2.window.smcHak.av({ aivideo_pro: { ...PRO, bicim: [] } });
  o2.window.smcHak.av({ aivideo_pro: true });
  assert.equal(o2.head.length + o2.body.length, 0);
});

test("yükleyici: yanıt sarmadan önce geldiyse tek quota isteği; jeton/anon/api yoksa istek yok", async () => {
  // smcHak.son zaten varsa doğrudan kullanılır
  const s = ortam({ hak: { son: { aivideo_pro: PRO } } });
  assert.equal(s.body.length, 3);
  assert.equal(s.istek.length, 0);
  // açık AI Video, yanıt görülmemiş → tek istek, yanıttaki aivideo_pro yüklenir
  const o = ortam({ hak: { aivideo: { acik: true } }, yanit: { ok: true, aivideo_pro: PRO } });
  await o.bekle(); await o.bekle();
  assert.equal(o.istek.length, 1);
  assert.equal(o.istek[0].url, "https://api.test/gen/quota");
  assert.equal(o.istek[0].o.method, "POST");
  assert.equal(o.istek[0].o.headers.Authorization, "Bearer " + "J".repeat(43));
  assert.deepEqual(JSON.parse(o.istek[0].o.body), { anon: ANON });
  assert.equal(o.body.length, 3);
  await o.olay({ acik: true });
  assert.equal(o.istek.length, 1, "ikinci istek yok");
  // yanıt aivideo_pro içermiyor → yükleme yok, olay tekrarında yeni istek yok
  const y = ortam({ hak: { aivideo: { acik: true } }, yanit: { ok: true } });
  await y.bekle(); await y.olay({ acik: true });
  assert.equal(y.istek.length, 1);
  assert.equal(y.head.length + y.body.length, 0);
  for (const eksik of [{ jeton: null }, { anon: null }, { api: "" }, { jeton: "kisa" }]) {
    const e = ortam({ hak: { aivideo: { acik: true } }, yanit: { aivideo_pro: PRO }, ...eksik });
    await e.olay({ acik: true });
    assert.equal(e.istek.length, 0, JSON.stringify(eksik));
    assert.equal(e.body.length, 0);
  }
  // smcHak yok, olay açık değil → istek yok
  const z = ortam({ hak: undefined, yanit: { aivideo_pro: PRO } });
  await z.olay({ acik: false });
  assert.equal(z.istek.length, 0);
});

test("yükleyici: anon ilk soruda yoksa 'soruldu' kilitlenmez; anon sonra gelince olayda tek istek atılır", async () => {
  const o = ortam({ anon: null, hak: { aivideo: { acik: true } }, yanit: { ok: true, aivideo_pro: PRO } });
  await o.bekle(); await o.olay({ acik: true });
  assert.equal(o.istek.length, 0, "anon yok: istek yok");
  o.window.localStorage.setItem("smc-anon", ANON);
  await o.olay({ acik: true });
  assert.equal(o.istek.length, 1, "anon geldi: sonraki olayda sorulur");
  assert.deepEqual(JSON.parse(o.istek[0].o.body), { anon: ANON });
  assert.equal(o.body.length, 3);
  await o.olay({ acik: true });
  assert.equal(o.istek.length, 1, "bir kez");
});
