// node --test src/aivideo-pro-arayuz.test.mjs — F19-9: Viral Pro arayüzü, kapı yükleyicisi ve /gen/quota aivideo_pro alanı.
// Kapı: Pro varlıkları yalnız sunucu aivideo_pro döndürdüğünde (proGorunur → bugün yalnız yönetim) yüklenir; HTML'de Pro dosya adı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { freshDb, call, F18 } from "./aivideo-pro-test-ortam.mjs";
import { PRO_BICIM, PRO_BICIM_BILGI, PRO_BICIM_BETA, PRO_YAPI } from "./aivideo-pro-sema.js";
import { PRO_SURE_SN } from "./aivideo-pro-istem.js";
import { PRO_SINIR } from "./aivideo-pro-sema.js";
import { PRO_MOTIF } from "./aivideo-pro-kutuphane-doc.js";

const require = createRequire(import.meta.url);
const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, SITE), "utf8");
const A = require(new URL("assets/aivideo-pro-arayuz.js", SITE).pathname);
const SUR = require(new URL("assets/aivideo-pro-surucu.js", SITE).pathname);   // canlı DOM saplaması sürücünün gerçek MESAJ tablosunu taşır
const ANON = "11111111-2222-4333-8444-555555555555";

// ---- /gen/quota: aivideo_pro yalnız yönetim hesabında ----
const quota = (db, who, env = {}) => call(db, { anon: ANON }, { path: "/gen/quota", who, env });

test("quota: yönetim hesabı (B) aivideo_pro alır; biçim sırası #49, beta = burç/ilk ne gördün/test (üst veri), hak 0", async () => {
  const db = freshDb();
  const r = await quota(db, "B");
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.ok(r.body.aivideo, "standart AI Video alanları korunur");
  const p = r.body.aivideo_pro;
  // 23.12: yönetim hesabında kullanıcı başı günlük Pro adedi yok (rezervAl SINIRSIZ) → gunluk null + sinirsiz (yalnız gösterim)
  assert.deepEqual(p, { bicim: [...PRO_BICIM], beta: ["burc_izgara", "ilk_ne_gordun", "test"], yapi: [...PRO_YAPI], sure_sn: [...PRO_SURE_SN], tur_max: 4, gunluk: null, hak: 0, sinirsiz: true });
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
  assert.deepEqual([r.body.aivideo_pro.gunluk, r.body.aivideo_pro.sinirsiz], [null, true], "yönetim: günlük ayar gösterilmez");
  // yönetici olmayan (Pro herkese açık "1"): sunucu ayarı aynen, sinirsiz yok
  const p = await quota(db, "P", { AIVIDEO_F18: F18({ acik: "1", tur: 2, gunluk: 3 }) });
  assert.deepEqual([p.body.aivideo_pro?.gunluk, "sinirsiz" in (p.body.aivideo_pro || {})], [3, false]);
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
  // vpux31a: form sırası "Konu odaklı" başta; küme sunucu PRO_BICIM ile birebir (sunucuda konu sonda)
  assert.deepEqual([...A.BICIM_SIRA], ["konu", "sohbet", "ikili_sec", "ilk_ne_gordun", "burc_izgara", "test"]);   // video3 F1: oyun biçimleri sonda
  assert.deepEqual([...A.BICIM_SIRA].sort(), [...PRO_BICIM].sort());
});

// ---- kapı: HTML ve varlıklar ----
test("kapı: ai-video sayfaları Pro dosyası yüklemez, yalnız küçük yükleyiciyi aivideo.js'ten sonra çağırır", () => {
  for (const sayfa of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(sayfa);
    assert.equal(h.includes("aivideo-pro"), false, sayfa);
    const i = h.indexOf('<script src="/assets/aivideo.js?v=f105" defer></script>');
    const k = h.indexOf('<script src="/assets/aivideo-vp-kapi.js?v=p110" defer></script>');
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
    getElementById: id => (id === "avp-panel" && kok ? {} : null),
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

test("yükleyici: aivideo_pro varsa 1 stil + 6 betik sırayla (async=false), bir kez (vpux215: devam, vpux217: ses arayüzden önce)", () => {
  const hak = { av: () => 0 };
  const o = ortam({ hak });
  o.window.smcHak.av({ aivideo_pro: PRO });
  o.window.smcHak.av({ aivideo_pro: PRO });
  assert.deepEqual(o.head.map(e => [e.tag, e.rel, e.href]), [["link", "stylesheet", "/assets/aivideo-pro.css?v=p59"]]);
  assert.deepEqual(o.body.map(e => [e.tag, e.src, e.async]), [
    ["script", "/assets/aivideo-pro.js?v=p23", false],
    ["script", "/assets/aivideo-pro-surucu.js?v=p56", false],
    ["script", "/assets/aivideo-pro-projeler.js?v=p14", false],
    ["script", "/assets/aivideo-pro-devam.js?v=p14", false],
    ["script", "/assets/aivideo-pro-ses.js?v=p4", false],
    ["script", "/assets/aivideo-pro-arayuz.js?v=p83", false],
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(o.window.SmcAvProBilgi)), PRO);
  assert.equal(Object.isFrozen(o.window.SmcAvProBilgi), true);
});

test("yükleyici: #avp-panel (E2 Viral Pro sekmesi) yoksa veya biçim listesi boşsa yüklemez", () => {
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
  assert.equal(s.body.length, 6);   // vpux217: ses betiği arayüzden önce
  assert.equal(s.istek.length, 0);
  // açık AI Video, yanıt görülmemiş → tek istek, yanıttaki aivideo_pro yüklenir
  const o = ortam({ hak: { aivideo: { acik: true } }, yanit: { ok: true, aivideo_pro: PRO } });
  await o.bekle(); await o.bekle();
  assert.equal(o.istek.length, 1);
  assert.equal(o.istek[0].url, "https://api.test/gen/quota");
  assert.equal(o.istek[0].o.method, "POST");
  assert.equal(o.istek[0].o.headers.Authorization, "Bearer " + "J".repeat(43));
  assert.deepEqual(JSON.parse(o.istek[0].o.body), { anon: ANON });
  assert.equal(o.body.length, 6);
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
  assert.equal(o.body.length, 6);
  await o.olay({ acik: true });
  assert.equal(o.istek.length, 1, "bir kez");
});

// ---- F19-11: beta biçim çipleri (üst veri beta bayrağı) ----
const PRO_CEKIRDEK = require(new URL("assets/aivideo-pro.js", SITE).pathname);

test("F19-11 betaMi: sunucu listesi VEYA üst veri beta bayrağı; bilinmeyen biçim ve bozuk girdi beta değil", () => {
  const ESKI = { beta: ["test"] };   // F19-9 worker'ı yalnız "test" gönderir
  for (const b of PRO_BICIM) {
    const bek = PRO_BICIM_BILGI.find(x => x.id === b).beta;
    assert.equal(A.betaMi(b, ESKI, PRO_CEKIRDEK), bek, b);
    assert.equal(A.betaMi(b, { beta: [...PRO_BICIM_BETA] }, null), bek, b + " (yalnız sunucu)");
    assert.equal(A.betaMi(b, {}, PRO_CEKIRDEK), bek, b + " (yalnız üst veri)");
  }
  assert.equal(A.betaMi("yok", { beta: [] }, PRO_CEKIRDEK), false);
  assert.equal(A.betaMi("burc_izgara", null, null), false);
  assert.equal(A.betaMi("burc_izgara", { beta: "burc_izgara" }, { bicimBilgi: () => { throw new Error("x"); } }), false);
  assert.equal(A.betaMi("ikili_sec", {}, { bicimBilgi: () => ({ beta: "evet" }) }), false, "yalnız beta === true");
});

test("F19-11 biçim adları tek kaynak: arayüz METIN b_<id> = istemci BICIMLER = sunucu PRO_BICIM_BILGI (tr + en)", () => {
  assert.deepEqual([...A.BICIM_SIRA].sort(), [...PRO_BICIM].sort(), "vpux31a: küme aynı, sıra formun (konu başta)");
  for (const b of PRO_BICIM) {
    const u = PRO_BICIM_BILGI.find(x => x.id === b);
    for (const dil of ["tr", "en"]) {
      // YOL §16 (C03-5): arayüz adı sunucu adının cümle düzenindeki hâli (yalnız büyük/küçük harf farkı; "İkili SEÇ" → "İkili seç")
      assert.equal(A.METIN[dil]["b_" + b].toLocaleLowerCase(dil), u[dil].toLocaleLowerCase(dil), `${b} ${dil} (arayüz = sunucu)`);
      assert.equal(PRO_CEKIRDEK.bicimBilgi(b)[dil], u[dil], `${b} ${dil} (istemci üst veri = sunucu)`);
    }
  }
});

// sahte DOM: kur() yalnız giriş formunu kurar (bekleyen iş yok)
function sahteDom(lang, sekmeli = null) {
  const dugum = tag => {
    const n = { tag, children: [], className: "", hidden: false, attrs: {}, _t: "",
      appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      addEventListener() {}, querySelector() { return null; }, focus() {} };
    Object.defineProperty(n, "textContent", {
      get() { return n._t + n.children.map(c => c.textContent).join(""); },
      set(v) { n._t = String(v); n.children = []; },
    });
    return n;
  };
  const panel = dugum("section");   // E2: kur() #avp-panel'in içine kurar (kart çerçevesi ve insertBefore yok)
  panel.id = "avp-panel";
  panel.attrs["aria-label"] = "Viral Pro";
  if (sekmeli) { panel.attrs.role = "tabpanel"; panel.attrs["aria-labelledby"] = "avs-viral-pro"; }   // E1r: HTML'deki sekme paneli
  panel.appendChild(dugum("p"));   // vp-kapi'nin "yükleniyor" satırı
  const document = {
    documentElement: { getAttribute: () => lang }, createElement: dugum,
    querySelector: s => (sekmeli && s === '.av-serit [role="tab"][aria-controls="avp-panel"]' ? sekmeli : null),
    getElementById: id => (id === "avp-panel" ? panel : id === "avp-baslik" ? (panel.children.find(c => c.tag === "div") ? {} : null) : null),
  };
  const depo = { getItem: () => null, setItem() {} };
  const w = {
    document, sessionStorage: depo, localStorage: depo, setTimeout,
    SmcAvProBilgi: Object.freeze({ bicim: [...PRO_BICIM], beta: ["test"], yapi: [...PRO_YAPI], sure_sn: [15, 30], tur_max: 4, gunluk: 10, hak: 0 }),
    SmcAvProSurucu: { olustur: () => ({ bekleyen: () => false }), ADIM: { tr: {}, en: {} }, hataMetni: () => "" },
    SmcAvPro: PRO_CEKIRDEK,
  };
  A.kur(w);
  return panel;
}
const bul = (n, f, out = []) => { if (f(n)) out.push(n); for (const c of n.children || []) bul(c, f, out); return out; };

test("F19-11 → vpux26 → video3 F1 arayüz: dört oyun biçimi sonda, kendi 'Oyun biçimleri' grubunda; 'beta' rozeti yalnız deneme biçiminin kartında, kartın adına karışmaz (TR/EN)", () => {
  for (const [lang, dil] of [["tr", "tr"], ["en", "en"]]) {
    const kart = sahteDom(lang);
    assert.ok(kart && kart.id === "avp-panel", lang);
    assert.equal(kart.children[0].tag, "div", "yükleniyor satırı temizlendi " + lang);
    assert.equal(kart.attrs["aria-labelledby"], "avp-baslik");
    assert.equal(kart.attrs["aria-label"], undefined);
    assert.equal(/ck-kart|av-kart/.test(kart.className), false, "kart çerçevesi yok");
    const fs = bul(kart, n => n.tag === "fieldset" && /avp-bicim/.test(n.className))[0];
    assert.ok(fs, "biçim alanı " + lang);
    const radyo = bul(fs, n => n.tag === "input");
    assert.deepEqual(radyo.map(r => r.value), ["oto", ...A.BICIM_SIRA], "Otomatik ilk, sonra plan #49 sırası (vpux31a: Konu odaklı hazırların başında) " + lang);
    assert.equal(radyo[1].value, "konu", "vpux31a: Otomatik'ten sonra ilk kart Konu odaklı " + lang);
    const gruplar = bul(fs, n => n.attrs.role === "group");
    assert.equal(gruplar.length, 2, lang);
    const [hazir, oyun] = gruplar;
    const ad = g => bul(g, n => n.tag === "input").map(r => r.value);
    assert.deepEqual(ad(hazir), ["konu", "sohbet"], "vpux31a: Konu odaklı hazır grubun başında; video3 F1: oyun yok " + lang);
    assert.deepEqual(ad(oyun), ["ikili_sec", "ilk_ne_gordun", "burc_izgara", "test"], "oyun biçimleri ayrı grupta, sonda " + lang);
    for (const [g, bas] of [[hazir, A.METIN[dil].grupHazir], [oyun, A.METIN[dil].grupOyun]]) {
      const gb = bul(g, n => n.id === g.attrs["aria-labelledby"])[0];
      assert.ok(gb && gb.textContent.startsWith(bas), "grup adı başlıktan (aria-labelledby) " + lang);
      assert.equal(bul(gb, n => n.className === "ck-rozet avp-beta").length, 0, "rozet başlıkta değil: grupta beta olmayan biçim de var " + lang);
    }
    for (const r of radyo) {
      const k = bul(fs, n => n.tag === "label" && n.children.includes(r))[0];
      const roz = bul(k, n => /avp-beta/.test(n.className)), betaMi = r.value !== "oto" && !!PRO_BICIM_BILGI.find(x => x.id === r.value).beta;
      assert.equal(roz.length, betaMi ? 1 : 0, "rozet yalnız deneme biçiminin kartında " + r.value);
      if (betaMi) assert.ok(r.attrs["aria-describedby"].split(" ").includes(roz[0].id), "rozet ekran okuyucuya açıklama olarak gider " + r.value);
      const adS = bul(k, n => n.id === r.attrs["aria-labelledby"])[0];
      assert.equal(adS.textContent, r.value === "oto" ? A.METIN[dil].bicimOto : A.METIN[dil]["b_" + r.value], "kart adı " + r.value + " " + lang);
    }
    assert.equal(A.METIN[dil].beta, "beta");
  }
});

test("E1r-ek arayüz: sekme paneli (role=tabpanel) adını denetleyen sekmeden alır; şerit yoksa yedek #avp-baslik (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const p = sahteDom(lang, { id: "avs-viral-pro" });
    assert.equal(p.attrs["aria-labelledby"], "avs-viral-pro", "sekme adı " + lang);
    assert.equal(p.attrs["aria-label"], undefined);
    assert.ok(bul(p, n => n.id === "avp-baslik").length === 1, "başlık yine kurulur (odak hedefi) " + lang);
    assert.equal(sahteDom(lang, { id: "" }).attrs["aria-labelledby"], "avp-baslik", "id'siz sekme: yedek " + lang);
    assert.equal(sahteDom(lang).attrs["aria-labelledby"], "avp-baslik", "şeritsiz/eski düzen: yedek " + lang);
  }
});

test("F19-11 kapı: ai-video yükleyicisi Pro çekirdeğini yönetim sayfasıyla aynı ?v ile ister (p2)", () => {
  const kapi = oku("assets/aivideo-vp-kapi.js"), adm = oku("hesap/admin.html");
  const vk = kapi.match(/VK = '(p\d+)'/)[1];
  assert.ok(adm.includes(`<script src="/assets/aivideo-pro.js?v=${vk}" defer></script>`), vk);
});

// YOL §17 (C05/C06/C08): dinleyicileri tutan sahte DOM; sürücü sahte, bekleyen iş "devam" ile bekleme ekranını açar
function canliDom(lang, { devam, onay, sekme = true, bekleyen = true, revize, bilgi, baslat, ek } = {}) {
  const dugum = tag => {
    const n = { tag, children: [], className: "", hidden: false, attrs: {}, _t: "", _d: {},
      appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      addEventListener(t, fn) { (this._d[t] = this._d[t] || []).push(fn); }, querySelector() { return null; }, focus() { durum.odak = this; },
      contains(x) { return x === this || this.children.some(c => c && typeof c.contains === "function" && c.contains(x)); },   // vpux210 inceleme 2
      scrollIntoView(o) { durum.kaydir.push({ n: this, o }); },   // AX9: süreç alanı / paylaşım kartı görünür alana
      click() { for (const fn of this._d.click || []) fn({ preventDefault() {}, target: this }); },
      getContext() { return { fillRect() {}, drawImage() {} }; },   // son(): önizleme tuvali (host yok → yedek metin)
      captureStream() { return { getVideoTracks: () => [{ requestFrame() {} }] }; } };   // AX1: İndir (MediaRecorder yedeği) testi
    Object.defineProperty(n, "firstChild", { get() { return n.children[0] || null; } });
    Object.defineProperty(n, "textContent", {
      get() { return n._t + n.children.map(c => c.textContent).join(""); },
      set(v) { n._t = String(v); n.children = []; },
    });
    return n;
  };
  const durum = { olay: null, iptal: 0, temizle: 0, temizleId: [], devam: 0, sorular: [], odak: null, sekmeTik: 0, baslat: [], revize: [], toastlar: [], kaydir: [], geriler: [] };
  const panel = dugum("section");
  panel.id = "avp-panel";
  const avSekme = dugum("a");
  avSekme.attrs.href = lang === "en" ? "/en/ai-video" : "/ai-video";
  avSekme.click = () => { durum.sekmeTik++; };
  const document = {
    documentElement: { getAttribute: () => lang }, createElement: dugum,
    querySelector: s => (sekme && s === '.av-serit [role="tab"][data-av-sekme="ai-video"]' ? avSekme : null),
    getElementById: id => (id === "avp-panel" ? panel : null),
  };
  const depo = { getItem: () => null, setItem() {}, removeItem() {} };
  const w = {
    document, sessionStorage: depo, localStorage: depo, setTimeout, location: { href: "" },
    SmcAvProBilgi: Object.freeze({ bicim: [...PRO_BICIM], beta: ["test"], yapi: [...PRO_YAPI], sure_sn: [15, 30], tur_max: 4, gunluk: 10, hak: 0, ...(bilgi || {}) }),
    SmcAvProSurucu: {
      olustur: o => { durum.olay = o.olay; return { bekleyen: () => (typeof bekleyen === "function" ? bekleyen() : bekleyen), devam: () => { durum.devam++; return (devam || (() => new Promise(() => {})))(); },
        iptal: () => { durum.iptal++; }, temizle: id => { durum.temizle++; durum.temizleId.push(id); }, tekrar: () => new Promise(() => {}),
        baslat: g => { durum.baslat.push(g); return (baslat || (() => new Promise(() => {})))(g); },
        revize: (id, not) => { durum.revize.push([id, not]); if (w.__sira) w.__sira.push("revize"); return (revize || (() => new Promise(() => {})))(id, not); },
        geri: (...a) => { durum.geriler.push(a); if (w.__sira) w.__sira.push("geri"); return w.__geri ? w.__geri(...a) : Promise.resolve({}); } }; },   // vpux210: __geri/__sira test kancaları
      ADIM: { tr: { devam: "Kaldığın yerden sürüyor" }, en: { devam: "Picking up where it left off" } }, MESAJ: SUR.MESAJ, hataMetni: () => "",
    },
    SmcAvPro: PRO_CEKIRDEK,
  };
  if (onay) {
    w.ck = { onayla: () => Promise.resolve(true) };
    w.ckOdak = { onayDialog: o => { durum.sorular.push(o); return Promise.resolve(onay(o)); } };
  }
  if (ek) ek(w, durum);
  A.kur(w);
  durum.panel = panel; durum.w = w; durum.avSekme = avSekme;
  return durum;
}
const sinifli = (n, s) => bul(n, x => (" " + x.className + " ").includes(" " + s + " "));
const tik = () => new Promise(r => setTimeout(r, 0));
const revNot = P => bul(sinifli(P, "avp-revize-not")[0] || P, x => x.tag === "textarea")[0];   // vpux210: revize notu (b) bölümünün kendi alanı
const yazT = (ta, v) => { ta.value = v; for (const fn of ta._d.input || []) fn({ target: ta }); };   // gerçek tarayıcıdaki gibi input olayı
/* vpux210: otomatik kayıt zamanlayıcıları (≥ 700 ms) elle ilerletilir; kısa olanlar gerçek */
const kayitSaati = (w, D) => {
  D.zam = [];
  w.setTimeout = (fn, ms) => { if (ms >= 700) { const t = { fn, ms }; D.zam.push(t); return t; } return setTimeout(fn, ms); };
  w.clearTimeout = t => { const i = D.zam.indexOf(t); if (i >= 0) D.zam.splice(i, 1); else clearTimeout(t); };
  D.ilerlet = () => { const l = D.zam.splice(0); l.forEach(t => t.fn()); };
};

test("YOL §17 C05: bekleme ekranı aşama listesi (ol, etkin aşamada aria-current=step), çubuk yalnız ölçülebilir ilerlemede (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    const ol = sinifli(D.panel, "avp-asamalar");
    assert.equal(ol.length, 1, lang);
    assert.equal(ol[0].tag, "ol");
    assert.equal(ol[0].attrs["aria-label"], M.asamaListe);
    const li = ol[0].children;
    assert.deepEqual(li.map(x => x.tag), ["li", "li", "li", "li"]);
    assert.deepEqual(li.map(x => sinifli(x, "avp-asama-ad")[0].textContent), [M.a_plan, M.a_sahne, M.a_cizim, M.a_inceleme]);
    assert.ok(li.every(x => x.attrs["data-durum"] === "bekliyor" && !("aria-current" in x.attrs)), "devam: henüz aşama yok " + lang);
    const cubuk = sinifli(D.panel, "avp-ilerleme")[0];
    assert.equal(cubuk.tag, "progress");
    assert.equal("data-bos" in cubuk.attrs, true, "değer yokken çubuk gizli " + lang);
    assert.ok(sinifli(D.panel, "avp-kapat")[0].textContent.includes(M.kapatUyari), "kaldığı yerden sürer notu (AX7: ayrı ck-uyari) " + lang);

    D.olay("adim", { adim: "yonet", metin: "x" });
    assert.equal(li[0].attrs["aria-current"], "step");
    assert.equal("data-bos" in cubuk.attrs, true);
    D.olay("adim", { adim: "sahne", metin: "y", sahne_i: 1, sahne_n: 4 });
    assert.deepEqual(li.map(x => x.attrs["data-durum"]), ["bitti", "etkin", "bekliyor", "bekliyor"]);
    assert.deepEqual(li.map(x => x.attrs["aria-current"] || ""), ["", "step", "", ""], "tek aria-current " + lang);
    assert.ok(li[0].textContent.includes(M.asamaBitti), "bitti aşamasında ekran okuyucu eki " + lang);
    assert.ok(/2\D+4/.test(sinifli(li[1], "avp-asama-ek")[0].textContent), "sahne sayacı " + lang);
    assert.equal("data-bos" in cubuk.attrs, false);
    assert.equal(cubuk.max, 4); assert.equal(cubuk.value, 1);
    assert.equal(cubuk.attrs["aria-label"], M.a_sahne);
    D.olay("adim", { adim: "temas", metin: "z" });
    assert.equal("data-bos" in cubuk.attrs, true, "oran gelene kadar gizli " + lang);
    assert.equal(sinifli(li[1], "avp-asama-ek")[0].textContent, "", "geçen aşamada sayaç silinir " + lang);
    D.olay("ilerleme", { adim: "temas", oran: 0.5 });
    assert.equal("data-bos" in cubuk.attrs, false); assert.equal(cubuk.value, 0.5);
    D.olay("adim", { adim: "bekle", metin: "w" });
    assert.equal("data-bos" in cubuk.attrs, false, "bekle olayı çubuğu ve aşamayı değiştirmez " + lang);
    assert.equal(li[2].attrs["aria-current"], "step");
    D.olay("adim", { adim: "onar", metin: "Sorunlu sahneler yeniden yazılıyor" });   // vpux44: kapı adımı = inceleme aşaması
    assert.deepEqual(li.map(x => x.attrs["data-durum"]), ["bitti", "bitti", "bitti", "etkin"], "onar inceleme aşamasında " + lang);
    assert.equal(li[3].attrs["aria-current"], "step");
    D.olay("adim", { adim: "yeniciz", metin: "Yeni sahneler çiziliyor" });   // vpux44 inceleme 4: yeniden çizim de inceleme (liste geri gitmez)
    assert.deepEqual(li.map(x => x.attrs["data-durum"]), ["bitti", "bitti", "bitti", "etkin"], "yeniciz inceleme aşamasında " + lang);
    assert.equal(li[3].attrs["aria-current"], "step");
    D.olay("adim", { adim: "elestiri", metin: "v" });
    assert.deepEqual(li.map(x => x.attrs["data-durum"]), ["bitti", "bitti", "bitti", "etkin"]);
  }
});

test("YOL §17 C05: İptal et ck.onayla ile onay ister; vazgeçilirse iş sürer, onaylanırsa sürücü durur ve form döner", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let cevap = false;
    const D = canliDom(lang, { onay: () => cevap });
    const ib = bul(D.panel, n => n.tag === "button" && n.textContent === M.iptal)[0];
    assert.ok(ib, "iptal düğmesi " + lang);
    ib.click(); await tik();
    assert.equal(D.sorular.length, 1);
    const s = D.sorular[0];
    assert.equal(s.baslik, M.iptalSoru); assert.equal(s.metin, M.iptalMetin);
    assert.equal(s.tamam, M.iptalTamam); assert.notEqual(s.tamam, s.iptal); assert.equal(s.iptal, M.iptalVazgec); assert.equal(s.tehlike, true);
    assert.equal(D.iptal, 0, "vazgeç: sürücü iptal edilmez " + lang);
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 1, "bekleme ekranı yerinde " + lang);
    cevap = true;
    ib.click(); await tik();
    assert.equal(D.iptal, 1, "onay: sürücü iptal " + lang);
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0, "forma dönüldü " + lang);
    assert.ok(D.odak && /\bavp-aciklama\b/.test(D.odak.className), "odak formun açıklama satırında (başlık yalnız ekran okuyucuda, §16 O5) " + lang);
    // §16 inceleme: kit odağı kaldırılan İptal düğmesine geri vermeye çalışıp body'ye düşerse yedek, .sr başlıktan önce açıklama satırı
    const dn = D.sorular[1].donus, ai = dn.indexOf("#avp-panel .avp-aciklama");
    assert.ok(ai >= 0 && ai < dn.findIndex(x => x && x.id === "avp-baslik"), "dönüş: açıklama satırı görünmeyen başlıktan önce " + lang);
  }
  const K = canliDom("tr");   // kit yoksa eski davranış: doğrudan iptal
  bul(K.panel, n => n.tag === "button" && n.textContent === A.METIN.tr.iptal)[0].click();
  assert.equal(K.iptal, 1);
});

test("vpux35a inceleme 2: plan kuyrukta yazılırken İptal onayı işin durduğunu söylemez (Beklemeyi bırak, tehlike yok); onayda bilgi satırı Projeler'i söyler; kuyruk dışı ve plan sonrası eski metin (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const k of ["iptalSoruArka", "iptalMetinArka", "iptalTamamArka", "iptalNotArka"]) assert.ok(typeof M[k] === "string" && M[k].length > 3, k + " " + lang);
    assert.ok(M.iptalMetinArka.includes(lang === "tr" ? "Projeler" : "Projects") && M.iptalNotArka.includes(lang === "tr" ? "Projeler" : "Projects"), lang);
    const dr = { kuyruk: true, adim: "yonet" };
    const ek = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durum: () => dr }); };
    const D = canliDom(lang, { onay: () => true, ek });
    const ib = bul(D.panel, n => n.tag === "button" && n.textContent === M.iptal)[0];
    ib.click(); await tik();
    const s = D.sorular[0];
    assert.deepEqual([s.baslik, s.metin, s.tamam, s.iptal, s.tehlike], [M.iptalSoruArka, M.iptalMetinArka, M.iptalTamamArka, M.iptalVazgec, false], lang);
    assert.equal(D.iptal, 1, "onayda bu sayfanın beklemesi biter " + lang);
    const bk = sinifli(sinifli(D.panel, "avp-form")[0], "ck-uyari")[0];
    assert.equal(sinifli(bk, "ck-uyari__baslik")[0].textContent, M.iptalNotArka, lang);
    // kuyruk dışı ya da plan yazıldıktan sonra (sahne): eski soru, metin ve ton
    for (const d2 of [{ kuyruk: false, adim: "yonet" }, { kuyruk: true, adim: "sahne" }]) {
      const ek2 = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durum: () => d2 }); };
      const E = canliDom(lang, { onay: () => true, ek: ek2 });
      bul(E.panel, n => n.tag === "button" && n.textContent === M.iptal)[0].click(); await tik();
      const t = E.sorular[0];
      assert.deepEqual([t.baslik, t.metin, t.tamam, t.tehlike], [M.iptalSoru, M.iptalMetin, M.iptalTamam, true], JSON.stringify(d2) + " " + lang);
      assert.equal(sinifli(sinifli(sinifli(E.panel, "avp-form")[0], "ck-uyari")[0], "ck-uyari__baslik")[0].textContent, M.iptalNot);
    }
  }
});

test("YOL §17 C06: hata ck-durum--hata + ck-durum__kod; yeniden deneme hakkı yalnız veri varsa; tek birincil eylem (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const kur = ek => { const D = canliDom(lang, { devam: () => Promise.reject({ kod: "ariza", metin: "Sorun.", is_id: "is-1", ek }) }); return tik().then(() => D); };
    const birincil = n => bul(n, x => x.tag === "button" && "data-birincil" in x.attrs);

    let D = await kur({ is_id: "is-1", deneme_hak: 1 });
    let k = sinifli(D.panel, "ck-durum--hata");
    assert.equal(k.length, 1, lang);
    assert.equal(k[0].attrs.role, undefined, "rol kutuda değil, iç sarmalda " + lang);
    const ic = sinifli(k[0], "avp-durum-ic");
    assert.equal(ic.length, 1); assert.equal(ic[0].attrs.role, "alert");
    assert.equal(bul(ic[0], x => x.tag === "button").length, 0, "düğmeler duyuruya girmez " + lang);
    assert.equal(sinifli(ic[0], "ck-durum__kod").length, 0, "kod satırı duyuruya girmez " + lang);
    assert.equal(k[0].attrs["data-kod"], "ariza");
    const hb = sinifli(k[0], "ck-durum__baslik")[0];
    assert.equal(hb.textContent, M.hataBaslik);
    assert.equal(hb.tabIndex, -1); assert.equal(D.odak, hb, "odak kutu başlığında " + lang);
    assert.equal(sinifli(k[0], "ck-durum__kod")[0].textContent, M.kod.replace("{k}", "VP-ARZ"), "AX11 C06-4: görünen kod eşlemden, iç kod data-kod'da " + lang);
    assert.equal(sinifli(k[0], "avp-durum-ek")[0].textContent, M.hakVar.replace("{n}", "1"));
    assert.equal(birincil(k[0]).length, 1, "tek birincil " + lang);
    assert.equal(birincil(k[0])[0].textContent, M.tekrar);
    assert.ok(birincil(k[0])[0].className.includes("btn-ana"));
    assert.equal(bul(D.panel, x => x.id === "avp-baslik")[0].textContent, M.baslik, "h2 tekrar etmez " + lang);

    D = await kur({ is_id: "is-1", deneme_hak: 0 });
    k = sinifli(D.panel, "ck-durum--hata")[0];
    assert.equal(sinifli(k, "avp-durum-ek")[0].textContent, M.hakYok);
    assert.equal(bul(k, x => x.tag === "button" && x.textContent === M.tekrar).length, 0, "hak yoksa yeniden dene yok " + lang);
    assert.equal(birincil(k).length, 1); assert.equal(birincil(k)[0].textContent, M.geri);

    D = await kur(undefined);
    k = sinifli(D.panel, "ck-durum--hata")[0];
    assert.equal(sinifli(k, "avp-durum-ek").length, 0, "hak verisi yoksa satır uydurulmaz " + lang);
    assert.equal(birincil(k).length, 1);

    D = canliDom(lang, { devam: () => Promise.reject({ kod: "server", metin: "Sorun.", ek: { deneme_hak: 1 } }) });   // iş kimliği yok
    await tik();
    k = sinifli(D.panel, "ck-durum--hata")[0];
    assert.equal(sinifli(k, "avp-durum-ek").length, 0, "iş kimliği yoksa hak satırı yok " + lang);
    assert.equal(bul(k, x => x.tag === "button" && x.textContent === M.tekrar).length, 0);
  }
});

test("YOL §17 C08: günlük sınır ck-uyari--uyari (hata değil); kişisel sınır ve kapasite ayrı; sıfırlanma saati; birincil AI Video (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    for (const kod of ["pro_gunluk", "tavan"]) {
      const M = A.METIN[lang], tavan = kod === "tavan";
      const D = canliDom(lang, { devam: () => Promise.reject({ kod, metin: "Sürücü metni." }) });
      await tik();
      assert.equal(sinifli(D.panel, "ck-durum--hata").length, 0, `${lang} ${kod}`);
      const u = sinifli(D.panel, "ck-uyari--uyari");
      assert.equal(u.length, 1);
      const g = sinifli(u[0], "ck-uyari__govde")[0];
      assert.equal(g.attrs.role, undefined, "vpux24 U5.6: kutu rolsüz (gövde yalnız panelin canlı bölgesinden)"); assert.equal(u[0].attrs.role, undefined);
      assert.equal(bul(u[0], x => x.attrs && (x.attrs.role === "status" || x.attrs.role === "alert")).length, 0, "kutuda ikinci canlı bölge yok");
      assert.equal(bul(g, x => x.tag === "button").length, 0, "düğmeler duyuruya girmez");
      assert.equal(u[0].attrs["data-kod"], kod);
      assert.equal(sinifli(u[0], "ck-durum__kod").length, 0, "iç kod uyarıda görünmez");
      assert.ok(!u[0].textContent.includes(kod));
      const hb = sinifli(u[0], "ck-uyari__baslik")[0];
      assert.equal(hb.textContent, tavan ? M.tavanBaslik : M.sinirBaslik);
      assert.equal(D.odak, hb, "odak kutu başlığında");
      const metin = sinifli(g, "ck-uyari__metin").map(x => x.textContent).join(" ");
      assert.ok(metin.includes(tavan ? M.tavanMetin : M.sinirMetin), "kendi metni (sürücü metni tekrar edilmez)");
      assert.ok(!metin.includes("Sürücü metni."));
      assert.ok(metin.includes("00:00") || metin.includes("midnight"), "sıfırlanma saati (sunucu gun() = UTC+3)");
      assert.ok(metin.includes(M.sinirNot), "AI Video yönlendirmesi");
      assert.equal(bul(u[0], x => x.tag === "button" && x.textContent === M.devamDene).length, 0, "iş kimliği yok: devam yok");
      const b = bul(u[0], x => x.tag === "button" && "data-birincil" in x.attrs);
      assert.equal(b.length, 1); assert.equal(b[0].textContent, M.avGec);
      b[0].click();
      assert.equal(D.sekmeTik, 1, "sekme tıklandı");
      assert.equal(D.odak, D.avSekme, "odak sekmede");
      const geri = bul(D.panel, x => x.tag === "button" && x.textContent === M.geri)[0];
      geri.click();
      assert.equal(D.temizle, 1, "baştan sınır: bekleyen iş silinir");
      // AX1 C03-8: forma dönüşte eski .not (role=alert) yok; bildiri formun içinde ck-uyari--uyari kutusunda (başlık + saat)
      assert.equal(bul(D.panel, x => x.tag === "p" && x.attrs.role === "alert").length, 0, "eski .not yok");
      const fu = sinifli(sinifli(D.panel, "avp-form")[0], "ck-uyari--uyari")[0];
      assert.equal(sinifli(fu, "ck-uyari__baslik")[0].textContent, tavan ? M.tavanBaslik : M.sinirBaslik);
      assert.equal(sinifli(fu, "ck-uyari__metin")[0].textContent, tavan ? M.tavanSaat : M.sinirSaat);
    }
    const Y = canliDom(lang, { sekme: false, devam: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) });
    await tik();
    bul(Y.panel, x => x.tag === "button" && "data-birincil" in x.attrs)[0].click();
    assert.equal(Y.w.location.href, lang === "en" ? "/en/ai-video" : "/ai-video", "şeritsiz sayfada adrese gider " + lang);
  }
});

test("YOL §17 C08: işin ortasında kapasite dolarsa iş saklı kalır; Kaldığı yerden dene + Forma dön silmez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { devam: () => Promise.reject({ kod: "tavan", metin: "x", is_id: "is-1" }) });
    await tik();
    const u = sinifli(D.panel, "ck-uyari--uyari")[0];
    assert.equal(sinifli(u, "avp-durum-ek")[0].textContent, M.yarim);
    assert.equal(bul(u, x => x.tag === "button" && "data-birincil" in x.attrs)[0].textContent, M.avGec, "birincil yine AI Video");
    const dv = bul(u, x => x.tag === "button" && x.textContent === M.devamDene)[0];
    assert.ok(dv, "kaldığı yerden dene " + lang);
    assert.equal("data-birincil" in dv.attrs, false);
    assert.equal(D.devam, 1);
    dv.click(); await tik();
    assert.equal(D.devam, 2, "devam yeniden çağrıldı " + lang);
    bul(D.panel, x => x.tag === "button" && x.textContent === M.geri)[0].click();
    assert.equal(D.temizle, 0, "yarım iş silinmez " + lang);
    const B = canliDom(lang, { bekleyen: false, devam: () => Promise.reject({ kod: "tavan", metin: "x", is_id: "is-1" }) });
    await tik();
    assert.equal(bul(B.panel, x => x.tag === "button" && x.textContent === M.devamDene).length, 0, "saklı iş yoksa devam yok " + lang);
  }
});

test("YOL §17 C08: revize sınıra takılırsa önceki sonuç kaybolmaz (Sonuca dön)", async () => {
  const M = A.METIN.tr;
  const D = canliDom("tr", { revize: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) });
  D.olay("son", { durum: "hazir", is_id: "is-1", sahneler: [], proje: { baslik: "Kahve mi çay mı" }, puan: 9, esik: 8 });
  const ta = revNot(D.panel);
  ta.value = "Daha hızlı olsun";
  bul(D.panel, x => x.tag === "button" && x.textContent === M.revize)[0].click();
  await tik();
  const u = sinifli(D.panel, "ck-uyari--uyari")[0];
  assert.ok(u, "sınır uyarısı");
  const sd = bul(u, x => x.tag === "button" && x.textContent === M.sonucaDon)[0];
  assert.ok(sd, "Sonuca dön var");
  sd.click();
  assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "sonuç geri geldi");
});

test("YOL §17: sürücü adım ve bekleme mesajlarında jargon yok (kodlama/mühür/imza)", () => {
  const S = require(new URL("assets/aivideo-pro-surucu.js", SITE).pathname);
  const deger = o => (typeof o === "string" ? [o] : Object.values(o).flatMap(deger));   // anahtarlar (imza) iç ad, yalnız metinler
  const tum = deger([S.ADIM, S.MESAJ, S.MESAJ_BICIM]).join(" | ");   // vpux28: biçime göre sahne mesajları da
  assert.ok(tum.length > 100);
  assert.ok(!/kodlan|mühür|imza|kod alıyor|\bseal|signature|encod/i.test(tum), tum.slice(0, 200));
  assert.equal(S.ADIM.tr.sahne, "Sahneler hazırlanıyor");
  assert.equal(S.ADIM.en.imza, "Checking the frames");
});

// YOL §18 D01–D03: sonuç ekranı — sabit kart, tek adımlı İndir, kademeli geri bildirim, ücretli revize onayı
const sonuc = (D, ek = {}) => D.olay("son", { durum: "hazir", is_id: "is-1", sahneler: [], proje: { baslik: "Kahve mi çay mı" }, puan: 9, esik: 8, tur: 2, tur_max: 4, ...ek });
const dugmeBul = (n, x) => bul(n, y => y.tag === "button" && y.textContent === x);

test("YOL §18 D01: sonuç sabit kartta (details yok), tek birincil İndir, hazırlama adımı yok, değerli ilerleme çubuğu gizli (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D);
    const k = sinifli(D.panel, "avp-sonuc");
    assert.equal(k.length, 1, lang);
    assert.equal(k[0].tag, "section", "açılır panel değil " + lang);
    assert.equal(bul(D.panel, x => x.tag === "summary" && x.className === "avp-sonuc-ozet").length, 0, lang);
    assert.ok(!("hazirla" in M), "Videoyu hazırla metni kalktı " + lang);
    const ind = dugmeBul(D.panel, M.indir);
    assert.equal(ind.length, 1, "tek İndir " + lang);
    assert.ok("data-birincil" in ind[0].attrs && ind[0].className.includes("btn-ana"), lang);
    assert.equal(bul(D.panel, x => "data-birincil" in x.attrs).length, 1, "tek birincil " + lang);
    assert.equal(bul(D.panel, x => x.tag === "a").length, 0, "gizli indirme bağlantısı yok " + lang);
    const ilr = bul(D.panel, x => x.tag === "progress");
    assert.equal(ilr.length, 1, lang);
    assert.ok(ilr[0].className.includes("ck-ilerleme") && ilr[0].max === 100, lang);
    assert.equal(sinifli(D.panel, "avp-disa-surec")[0].hidden, true, "AX9: süreç alanı (çubuk + %n + bilgi) gizli " + lang);
    assert.equal(ilr[0].attrs["aria-label"], M.ilerlemeAd);
    assert.equal(k[0].attrs["aria-labelledby"], sinifli(k[0], "avp-sonuc-ad")[0].id, "kart adı başlıktan " + lang);
  }
});

test("YOL §18 D01/O7: Hazır/Taslak nötr ck-rozet; puan, hedef ve tur yalnız Ayrıntılar'da, jargon yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D);
    const r = sinifli(D.panel, "avp-durum")[0];
    assert.equal(r.className, "ck-rozet avp-durum", lang);
    assert.equal(r.textContent, M.durumHazir);
    assert.equal(sinifli(D.panel, "avp-durum-hazir").length + sinifli(D.panel, "avp-sonuc-bilgi").length, 0, lang);
    const ay = sinifli(D.panel, "avp-ayrinti")[0], dts = bul(ay, x => x.tag === "dt").map(x => x.textContent);
    assert.ok(dts.includes(M.aPuan) && dts.includes(M.aTur), lang);
    const dd = bul(ay, x => x.tag === "dd").map(x => x.textContent);
    assert.ok(dd.includes(M.puanDeger.replace("{p}", "9").replace("{e}", "8")) && dd.includes("2 / 4"), lang);
    const ust = bul(D.panel, x => x.tag !== "dd" && x.tag !== "dt").filter(x => !bul(ay, y => y === x).length);
    assert.ok(!ust.some(x => x._t && /eşik|threshold|eleştirmen|critic|\b9\b/i.test(x._t)), "kart yüzeyinde puan/eşik yok " + lang);
    assert.equal(sinifli(D.panel, "avp-rozet").length, 0, "AX5 inceleme: Pro rozeti öğesi yok " + lang);
    const tum = [M.hazirNeden, M.taslakTavan, M.taslakTur, M.taslakEsik, M.taslakDenetim, M.aTur, M.aYedek, M.taslakKutu, M.aNeden].join(" | ");
    assert.ok(!/eşik|eleştirmen|bütçe|yedek düzen|threshold|critic|budget|fallback/i.test(tum), tum);
  }
});

test("YOL §18 D01 (AX5 D01-3) → vpux210: taslakta tek cümlelik ck-uyari kutusu, neden Ayrıntılar'da; 'Notunla geliştir' birincil değil, 'Notunla yeni sürüm iste' satırını açar, odak revize notunda (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D, { durum: "taslak", taslak_neden: "esik", puan: 6 });
    const u = sinifli(D.panel, "ck-uyari--uyari")[0];
    assert.ok(u, lang);
    assert.equal(sinifli(u, "ck-uyari__baslik")[0].textContent, M.taslakKutu);
    assert.equal(bul(D.panel, x => x._t === M.taslakEsik && x.tag === "dd").length, 1, "neden Ayrıntılar'da " + lang);
    assert.equal(sinifli(D.panel, "avp-durum")[0].textContent, M.durumTaslak);
    const g = dugmeBul(u, M.gelistir)[0];
    assert.ok(g && !("data-birincil" in g.attrs), "taslak eylemi amber değil " + lang);
    const ra = sinifli(D.panel, "avp-revize-ac")[0];
    assert.equal(ra.open, false, "revize satırı kapalı başlar " + lang);
    g.click();
    assert.equal(ra.open, true, "(b) açık geldi " + lang);
    assert.equal(D.odak, revNot(D.panel), "odak revize notunda " + lang);
  }
});
test("YOL §18 D02 → vpux210 GX3.2: önce yalnız yıldızlar; yıldız seçilince çipler + not açılır; Gönder yok, 700 ms sonra kendiliğinden kaydedilir → 'Kaydedildi.' (role=status) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: kayitSaati });
    sonuc(D);
    const ek = sinifli(D.panel, "avp-geri-ek")[0];
    assert.equal(ek.hidden, true, "not + çipler kapalı " + lang);
    assert.ok(bul(ek, x => x.tag === "textarea").length && sinifli(ek, "avp-cipler").length, lang);
    assert.ok(!("gbGonder" in M) && !("gbBos" in M), "Gönder düğmesi ve 'bir yıldız seç' uyarısı kalktı " + lang);
    assert.equal(bul(D.panel, x => x.tag === "button" && /^(Gönder|Send)$/.test(x.textContent)).length, 0, lang);
    bul(D.panel, x => x.attrs.role === "radio")[3].click();
    assert.equal(ek.hidden, false, "yıldız seçilince açıldı " + lang);
    assert.equal(D.geriler.length, 0, "hemen istek yok " + lang);
    assert.deepEqual(D.zam.map(t => t.ms), [700], "yıldız: 700 ms " + lang);
    D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler, [["is-1", 4, ""]], lang);
    const dp = sinifli(D.panel, "avp-geri-durum")[0];
    assert.equal(dp.attrs.role, "status");
    assert.equal(dp.textContent, M.gbTamam);
    assert.ok(/^(Kaydedildi\.|Saved\.)$/.test(M.gbTamam), "tek kısa duyuru " + lang);
    assert.ok(dp.className.includes("avp-geri-tamam"), "görünür biçim " + lang);
    assert.equal(bul(D.panel, x => x.attrs.role === "status" && sinifli(D.panel, "avp-geri")[0] && bul(sinifli(D.panel, "avp-geri")[0], y => y === x).length).length, 1, "bölümde tek status " + lang);
  }
});
test("YOL §18 D03 → vpux210 GX3.1: revize ayrı bölümde ('Değiştirmek ister misin?' h3), kapalı st-acilir 'Notunla yeni sürüm iste'; maliyet notu düğmeden önce, aria-describedby; düğme btn-cizgi, amber değil; maliyet metni aynen (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D);
    const gb = sinifli(D.panel, "avp-geri")[0], rb = sinifli(D.panel, "avp-revize-bolum")[0];
    assert.ok(rb && rb.tag === "section", lang);
    assert.equal(bul(gb, x => x === rb).length, 0, "revize geri bildirim bölümünün dışında " + lang);
    const sag = sinifli(D.panel, "avp-sonuc-sag")[0];
    assert.ok(sag.children.indexOf(gb) >= 0 && sag.children.indexOf(rb) === sag.children.indexOf(gb) + 1 && sag.children.indexOf(sinifli(sag, "avp-ayrinti")[0]) > sag.children.indexOf(rb), "sıra: puan → değiştir → Ayrıntılar " + lang);
    const h = bul(rb, x => x.tag === "h3")[0];
    assert.equal(h.textContent, M.rvBaslik); assert.equal(rb.attrs["aria-labelledby"], h.id);
    const ra = sinifli(rb, "avp-revize-ac")[0];
    assert.ok(ra.tag === "details" && ra.className.includes("st-acilir") && ra.open === false, "kapalı açılır satır " + lang);
    assert.equal(bul(ra, x => x.tag === "summary")[0].textContent, M.rvAc);
    const rk = sinifli(rb, "avp-geri-revize")[0];
    const ml = sinifli(rk, "avp-maliyet")[0], rv = dugmeBul(rk, M.revize)[0];
    assert.ok(rk.children.indexOf(ml) >= 0 && rk.children.indexOf(ml) < rk.children.indexOf(rv), "önce maliyet " + lang);
    assert.equal(rv.attrs["aria-describedby"], ml.id);
    assert.equal(ml.textContent, M.maliyetHakYok + " " + M.maliyetGunluk.replace("{n}", "10"), "hak 0, günlük 10 " + lang);
    assert.ok(rv.className.includes("btn-cizgi") && rv.className.includes("avp-revize") && !rv.className.includes("btn-ink") && !rv.className.includes("btn-ana") && !("data-birincil" in rv.attrs), lang);
    const ta = revNot(D.panel);
    assert.ok(ta && bul(rk, x => x === ta).length === 1 && ta !== bul(gb, x => x.tag === "textarea")[0], "revize notu kendi alanında " + lang);
    assert.equal(bul(rk, x => x.tag === "label" && x.htmlFor === ta.id)[0].textContent, M.rvNot);
  }
  // maliyet/onay metinleri değişmedi (YOL kısıtı)
  assert.equal(A.METIN.tr.maliyetHak, "Revize, notunla yeni bir Pro video başlatır ve {n} AI Video hakkı kullanır.");
  assert.equal(A.METIN.tr.maliyetHakYok, "Revize, notunla yeni bir Pro video başlatır; AI Video hakkından düşmez.");
  assert.equal(A.METIN.tr.revizeSoru, "Notunla yeni bir Pro video başlatılsın mı?");
  assert.equal(A.METIN.en.maliyetHak, "Revising starts a new Pro video with your note and uses {n} AI Video credits.");
  assert.equal(A.METIN.en.revizeTamam, "Start revision");
});
test("YOL §18 D03: revize ck.onayla ile sorulur; Vazgeç → iş başlamaz, onay → bekleme (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const cevap of [false, true]) {
      let rev = 0;
      const D = canliDom(lang, { onay: () => cevap, revize: () => { rev++; return new Promise(() => {}); } });
      sonuc(D);
      bul(D.panel, x => x.attrs.role === "radio")[2].click();
      revNot(D.panel).value = "Daha hızlı olsun";
      dugmeBul(D.panel, M.revize)[0].click();
      await tik(); await tik();
      assert.equal(D.sorular.length, 1, lang);
      const o = D.sorular[0];
      assert.equal(o.baslik, M.revizeSoru); assert.equal(o.tamam, M.revizeTamam); assert.equal(o.iptal, M.revizeVazgec);
      assert.equal(o.tehlike, false);
      assert.ok(o.metin.startsWith(M.maliyetHakYok), "maliyet onayda " + lang);
      assert.equal(rev, cevap ? 1 : 0, "revize " + cevap + " " + lang);
      assert.equal(sinifli(D.panel, "avp-sonuc").length, cevap ? 0 : 1, lang);
      if (cevap) assert.ok(sinifli(D.panel, "avp-asamalar").length, "bekleme " + lang);
    }
    const K = canliDom(lang, { onay: () => true });
    sonuc(K);
    bul(K.panel, x => x.attrs.role === "radio")[0].click();
    revNot(K.panel).value = "ok";
    dugmeBul(K.panel, M.revize)[0].click();
    assert.equal(K.sorular.length, 0, "kısa notta önce alan uyarısı, onay sorulmaz " + lang);
  }
});

test("YOL §18 D03: revize onayı kit diyaloğunda birincil düğme yazısı okunur (studyo.css color:inherit ezilir, varlik.css emsali)", () => {
  assert.ok(oku("assets/aivideo-pro.css").includes("body:has(#avp-panel) .ck-modal .ck-btn:not(:disabled){color:var(--_fg)}"));
});

// İnceleme düzeltmeleri (2. adım): tek duyuru, başarı biçimi sıfırlanır, kit yoksa tarayıcı onayı, sabit düğme adı, revize görsel ayrımı
test("YOL §18 D02 inceleme → vpux210: kayıtta ara metin yok; başarı biçimi değişiklikte kalkar; puan yok ve not boşsa istek atılmaz; değişmeyen durum yeniden yazılmaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let coz = null;
    const D = canliDom(lang, { ek: (w, d) => { kayitSaati(w, d); } });
    sonuc(D);
    const yb = bul(D.panel, x => x.attrs.role === "radio"), dp = sinifli(D.panel, "avp-geri-durum")[0];
    yb[3].click(); D.ilerlet(); await tik(); await tik();
    assert.ok(dp.className.includes("avp-geri-tamam"), lang);
    yb[3].click();   // aynı yıldız: seçim kalkar
    assert.ok(!dp.className.includes("avp-geri-tamam") && dp.textContent === "", "değişince başarı biçimi kalkar " + lang);
    D.ilerlet(); await tik();
    assert.equal(D.geriler.length, 1, "puan 0 ve not boş: istek yok (400/ezme yok) " + lang);
    yb[3].click(); D.ilerlet(); await tik(); await tik();
    assert.equal(D.geriler.length, 1, "kayıtlı durumla aynı: yeniden yazılmaz " + lang);
    assert.ok(!("gbGonderiliyor" in M), lang);
  }
});
test("YOL §18 D03 inceleme: kit diyaloğu yoksa ücretli revize tarayıcı onayıyla sorulur; reddedilirse iş başlamaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const cevap of [false, true]) {
      let rev = 0, soru = "";
      const D = canliDom(lang, { revize: () => { rev++; return new Promise(() => {}); } });
      D.w.confirm = m => { soru = m; return cevap; };
      sonuc(D);
      revNot(D.panel).value = "Daha hızlı olsun";
      dugmeBul(D.panel, M.revize)[0].click();
      await tik();
      assert.ok(soru.startsWith(M.revizeSoru) && soru.includes(M.maliyetHakYok), "soru + maliyet " + lang);
      assert.equal(rev, cevap ? 1 : 0, "revize " + cevap + " " + lang);
    }
  }
});

test("YOL §18 D01 inceleme → vpux210: 'Hazırlanıyor…' sabit (yüzde yalnız çubukta); İndir genişliği sabit; revize çizgili + ↻ (btn-ink/--ink çerçeve kalktı); rozet forced-colors çerçevesi", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(!/%|\{p\}/.test(M.hazirlaniyor), lang);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(!css.includes(".avp-sonuc-arac .avp-indir{min-inline-size:") && css.includes(".avp-sonuc-arac>.avp-indir{flex:1 1 auto}") && css.includes("@media (min-width:861px){.avp-sonuc-arac>.avp-indir{flex-basis:100%}}"), "AX9: İndir genişliği satırdan (390'da tek satır, geniş ekranda tam genişlik)");
  assert.ok(!css.includes("btn-ink.avp-revize") && !oku("assets/aivideo-pro-arayuz.js").includes("btn-ink avp-revize"), "vpux210: --ink kalın çerçeve kalktı");
  assert.ok(css.includes('.avp-revize::before{content:"↻";content:"↻"/"";'), "↻ işareti, ekran okuyucuda okunmaz");
  assert.ok(!/\.avp-revize[^{]*\{[^}]*background:var\(--accent/.test(css), "revize amber değil");
  const fc = css.slice(css.indexOf("@media (forced-colors:active)"));
  assert.ok(fc.includes(".ck-rozet.avp-durum{border:1px solid CanvasText}"), "rozet forced-colors");
  assert.ok(!css.includes("avp-rozet"), "AX5 inceleme: Pro rozeti stili kalmadı");
});
// ---- YOL §16 (C03, C04, C07; O5, O6, O7, O11, O16): Viral Pro formu ----
const formDom = (lang, bilgi) => canliDom(lang, { bekleyen: false, bilgi });
const formu = D => sinifli(D.panel, "avp-form")[0];
const cocukSinif = (n, s) => (" " + n.className + " ").includes(" " + s + " ");

test("YOL §16 C03-1/O11: maliyet + günlük sınır ayrı 14 px satırda, birincil düğmenin hemen üstünde; süre + tur ck-yardim satırında (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const hak of [0, 4]) {
      const D = formDom(lang, { hak, gunluk: 5, tur_max: 3 }), fm = formu(D);
      const i = fm.children.findIndex(n => cocukSinif(n, "avp-form-maliyet"));
      assert.ok(i > 0, "maliyet satırı " + lang + hak);
      const ml = fm.children[i], ey = fm.children[i + 1];
      assert.ok(cocukSinif(ml, "avp-maliyet") && ml.tag === "p", "D03 ile aynı maliyet sınıfı (14 px --ink2)");
      assert.ok(cocukSinif(ey, "av-eylem"), "hemen ardından eylem satırı " + lang + hak);
      const bb = ey.children[0];
      assert.equal(bb.type, "submit"); assert.ok("data-birincil" in bb.attrs);
      assert.equal(bb.attrs["aria-describedby"], ml.id, "düğme maliyet satırını okur " + lang);
      const mal = hak > 0 ? M.notHak.replace("{n}", "4") : M.notHakYok;
      assert.equal(ml.textContent, mal + " " + M.notGunluk.replace("{n}", "5"), "kural ve rakam aynı " + lang + hak);
      const bilgiP = sinifli(fm, "avp-form-bilgi")[0];
      assert.ok(cocukSinif(bilgiP, "ck-yardim"), "bilgi satırı kit yardım metni");
      assert.equal(bilgiP.textContent, M.notSure + " " + M.notTur.replace("{n}", "3"));
      assert.ok(!/ · /.test(fm.textContent), "dört bilgi tek paragrafta '·' ile birleşmez " + lang);
      assert.equal(sinifli(fm, "avp-not").length, 0, "eski 13 px not yok");
    }
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-maliyet{margin:0;color:var(--ink2);font:var(--t-14)}"), "maliyet 14 px --ink2");
});

test("YOL §16 C07-2/O16 → AX11 C03-7: hak 0'da tek kısa cümle 'AI Video hakkından düşmez.', üstteki sayaca gönderme yok (390'da çip LinkedIn+Blog yazmıyor) (TR/EN)", () => {
  assert.equal(A.METIN.tr.notHakYok, "AI Video hakkından düşmez.");
  assert.equal(A.METIN.en.notHakYok, "It doesn’t use your AI Video credits.", "EN 'credits' sözcüğü aynı (§4-B1 kararı beklenir)");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(!/sayaç|counter|LinkedIn|blog|üstteki|at the top/i.test(M.notHakYok), "sayaç göndermesi kalktı " + lang);
    assert.equal(M.notHakYok.split(/[.!?](\s|$)/).filter(x => x && x.trim()).length, 1, "tek cümle " + lang);
  }
});

test("YOL §16 O5: formda 'Viral Pro' başlığı ve rozeti görünmez (h2 ekran okuyucuda kalır); bekleme ekranında başlık yeniden görünür (AX5: rozet orada da gizli)", () => {
  for (const lang of ["tr", "en"]) {
    const D = formDom(lang), ust = sinifli(D.panel, "avp-ust")[0];
    assert.ok(cocukSinif(ust, "sr"), "form: başlık satırı görsel olarak gizli " + lang);
    assert.equal(ust.children[0].tag, "h2"); assert.equal(ust.children[0].id, "avp-baslik");
    assert.equal(sinifli(ust, "avp-rozet").length, 0, "Pro rozeti ekran okuyucuda da tekrar etmez");
    assert.ok(!("rozet" in A.METIN[lang]), "rozet metni kalktı " + lang);
    const ac = sinifli(D.panel, "avp-aciklama")[0];
    assert.equal(ac.tabIndex, -1, "odak hedefi açıklama satırı " + lang);
    const B = canliDom(lang), ub = sinifli(B.panel, "avp-ust")[0];   // bekleyen iş: bekleme ekranı
    assert.ok(!cocukSinif(ub, "sr"), "bekleme: başlık görünür " + lang);
    assert.equal(sinifli(ub, "avp-rozet").length, 0, "AX5 C05-1: Pro rozeti beklemede de yok (sekme 'Viral Pro' diyor) " + lang);
  }
});

test("YOL §16 C03-3/O6/O7 → vpux26: biçim adları cümle düzeninde; seçili kart nötr (amber yok), beta rozeti nötr; kapalı satırın altında seçili biçimin tek satır yardımı (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const b of PRO_BICIM) {
      assert.ok(!/\b\p{Lu}{2,}\b/u.test(M["b_" + b]) && !/\p{Lu}{2,}/u.test(M["b_" + b]), "büyük harf kelime yok: " + M["b_" + b]);
      assert.ok(M["y_" + b] && M["y_" + b].length <= 90, "tek satır yardım " + b + " " + lang);
    }
    assert.ok(M.y_oto.length <= 110, "Otomatik yardımı kısa " + lang);
    const D = formDom(lang, { beta: ["test"] }), fm = formu(D);
    const by = sinifli(fm, "avp-bicim-yardim")[0], bd = sinifli(fm, "avp-bicim-ac")[0];
    assert.ok(cocukSinif(by, "ck-yardim"));
    assert.equal(fm.children.indexOf(by), fm.children.indexOf(bd) + 1, "yardım satırı biçim satırının hemen altında " + lang);
    assert.equal(by.textContent, M.y_oto, "varsayılan Otomatik'in yardımı " + lang);
    assert.equal(bd.children[0].attrs["aria-describedby"], by.id, "özet satırı yardımı okur " + lang);
    radyoSec(D, "test");
    assert.equal(by.textContent, M.y_test, "seçili biçimin yardımı (beta notu grup başlığında) " + lang);
    radyoSec(D, "sohbet");
    assert.equal(by.textContent, M.y_sohbet, lang);
  }
  const css = oku("assets/aivideo-pro.css");
  const secili = css.match(/\.avp-secenek:has\(>input:checked\)\{[^}]*\}/);
  assert.ok(secili, "seçili kart kuralı");
  assert.ok(/var\(--ck-surface-3\)/.test(secili[0]) && /var\(--sel-mark\)/.test(secili[0]) && !/accent/.test(secili[0]), "nötr: --ck-surface-3 + --sel-mark çerçeve");
  const beta = css.match(/\.avp-beta\{[^}]*\}/g) || [];
  assert.ok(beta.length && beta.every(k => !/uppercase|accent/.test(k)), "beta: büyük harf ve amber yok");
  assert.ok(css.includes(".avp-bicim-ac[open]+.avp-bicim-yardim{display:none}"), "liste açıkken yardım satırı gizli (kartlar söyler)");
  assert.ok(/@media \(forced-colors:active\)\{\.avp-secenek\{border-color:CanvasText\}/.test(css), "forced-colors kart");
  assert.equal(/#avp-panel \.avp-bicim \.cip/.test(css), false, "eski seçili çip kuralları kalktı");
});

test("YOL §16 C04-1: istem alanında n / 2000 sayacı (aria-describedby), hata çıkınca ikisi birlikte; sınıra yaklaşınca bir kez duyurulur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = formDom(lang);
    const ta = bul(D.panel, n => n.tag === "textarea")[0], sy = sinifli(D.panel, "avp-istem-sayac")[0];
    assert.equal(ta.maxLength, 2000);
    assert.ok(cocukSinif(sy, "avp-sayac"), "D03 sayaç deseni");
    assert.equal(sy.textContent, M.sayac.replace("{n}", "0").replace("{m}", "2000"));
    assert.equal(ta.attrs["aria-describedby"], sy.id);
    const alan = sinifli(D.panel, "avp-istem")[0];
    assert.deepEqual(alan.children.map(n => n.tag + (cocukSinif(n, "alan-hata") ? ".hata" : cocukSinif(n, "avp-istem-alt") ? ".alt" : "")), ["label", "textarea", "p.hata", "div.alt"], "girdi → hata → sayaç (AX11; vpux27: örnekler alanın altındaki Dene çiplerinde)");
    assert.deepEqual(alan.children[3].children, [sy], "sayaç satırında yalnız sayaç (sağda, CSS) " + lang);
    const yaz = v => { ta.value = v; for (const fn of ta._d.input || []) fn({}); };
    yaz("abcd");
    assert.equal(sy.textContent, M.sayac.replace("{n}", "4").replace("{m}", "2000"));
    const canli = bul(D.panel, n => n.attrs && n.attrs.role === "status" && n.attrs["aria-live"] === "polite")[0];
    yaz("x".repeat(1850)); await new Promise(r => setTimeout(r, 50));
    assert.equal(canli.textContent, M.sayacSinir.replace("{n}", "150"), "sınıra yaklaşınca duyuru " + lang);
    canli.textContent = "";
    yaz("x".repeat(1860)); await new Promise(r => setTimeout(r, 50));
    assert.equal(canli.textContent, "", "her tuşta yeniden duyurmaz " + lang);
    assert.ok(!("data-tam" in sy.attrs), "sınır altında kalın değil");
    yaz(""); yaz("x".repeat(2000)); await new Promise(r => setTimeout(r, 50));
    assert.equal(canli.textContent, M.sayacTam, "sınırı dolduran yapıştırmada '0 kaldı' değil 'Sınıra ulaştın.' " + lang);
    assert.ok("data-tam" in sy.attrs, "sınırda sayaç kalın " + lang);
    yaz("");
    assert.ok(!("data-tam" in sy.attrs));
    const fm = formu(D);
    for (const fn of fm._d.submit || []) fn({ preventDefault() {} });
    const ah = sinifli(alan, "alan-hata")[0];
    assert.equal(ah.hidden, false);
    assert.equal(ta.attrs["aria-describedby"], sy.id + " " + ah.id, "hata + sayaç birlikte " + lang);
  }
});

// ---- AX1: Pro sonucunun kaybolmasını önle (D01-4), geçici hatada yeniden deneme (C06-1), forma dönüş bildirisi (C03-8) ----
const dugmeX = (n, x) => bul(n, y => y.tag === "button" && y.textContent === x);
const birincilX = n => bul(n, x => x.tag === "button" && "data-birincil" in x.attrs);
const gonderForm = (D, ist = "Kahve mi çay mı, iki seçenekli") => {
  const fm = sinifli(D.panel, "avp-form")[0];
  bul(fm, x => x.tag === "textarea")[0].value = ist;
  for (const fn of fm._d.submit || []) fn({ preventDefault() {} });
};
const SONUC = { durum: "bitti", is_id: "is-1", proje: { baslik: "Kahve mi çay mı" }, puan: 9, esik: 8, tur: 2, tur_max: 4,
  sahneler: [{ id: "s1", sure: 0.1, veri: {}, kod: "sahne(function(){})" }] };
/* İndir'i gerçekten çalıştıran ortam: sahte sahne host'u + MediaRecorder yedeği (WebCodecs yok) + toast/pagehide yakalayıcı */
const indirOrtam = (w, D) => {
  w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async () => {}, kare: async () => null, kapat() {} }) };
  w.MediaRecorder = class { static isTypeSupported() { return true; } start() {} stop() { this.ondataavailable({ data: new Blob(["v"]) }); setTimeout(() => this.onstop(), 0); } };
  w.ck = Object.assign(w.ck || {}, { toast: o => { const t = { o, kapali: 0, kapat() { t.kapali++; }, el: null }; D.toastlar.push(t); return t; } });
  w.dinle = {};
  w.addEventListener = (ad, fn) => { (w.dinle[ad] = w.dinle[ad] || []).push(fn); };
};
async function indir(D) {
  dugmeX(D.panel, D.M.indir)[0].click();
  for (let i = 0; i < 100 && !sinifli(D.panel, "avp-yayin")[0].children.length; i++) await new Promise(r => setTimeout(r, 10));
  assert.ok(sinifli(D.panel, "avp-yayin")[0].children.length, "dışa aktarım bitti (paylaşım satırı kuruldu)");
}

test("vpux214 GX1.3 (eski AX1 D01-4 onayı): indirilmemiş sonuçta da 'Yeni Pro video' sormaz; form + 'Önceki video Projeler’e kaydedildi · Geri al', kayıt silme toast kapanana dek ertelenir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { onay: () => true, ek: indirOrtam });   // kit diyaloğu olsa da sorulmaz
    D.olay("son", SONUC);
    const yv = dugmeX(D.panel, M.yeni)[0];
    yv.click(); await tik();
    assert.equal(D.sorular.length, 0, "S11 diyaloğu yok " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 0, lang);
    assert.equal(sinifli(D.panel, "avp-form").length, 1, "form açıldı " + lang);
    assert.equal(D.temizle, 0, "kayıt silme ertelendi " + lang);
    assert.equal(D.toastlar.length, 1, lang);
    assert.equal(D.toastlar[0].o.metin, M.kapatildi); assert.equal(D.toastlar[0].o.eylem, M.geriAl);
    D.toastlar[0].o.eylemFn();
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, SONUC.proje.baslik, "Geri al sonucu getirir " + lang);
  }
  assert.equal(A.METIN.tr.kapatildi, "Önceki video Projeler’e kaydedildi.");
  assert.equal(A.METIN.en.kapatildi, "Previous video saved to Projects.");
  for (const k of ["yeniSoru", "yeniMetin", "yeniTamam", "yeniVazgec"]) for (const dil of ["tr", "en"]) assert.equal(A.METIN[dil][k], undefined, "tehlike diyaloğu metni kalktı: " + dil + "." + k);
  // kit yoksa tarayıcı onayı da yok: sormadan form, yalnız o işin kaydı silinir
  let soruldu = 0;
  const K = canliDom("tr", { ek: w => { w.confirm = () => { soruldu++; return false; }; } });
  K.olay("son", SONUC);
  dugmeX(K.panel, A.METIN.tr.yeni)[0].click();
  assert.equal(soruldu, 0);
  assert.equal(sinifli(K.panel, "avp-form").length, 1); assert.equal(K.temizle, 1);
  assert.deepEqual(K.temizleId, ["is-1"], "temizle(is_id): öteki sekmenin işi kalır");
  const AR = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro-arayuz.js", import.meta.url), "utf8");
  assert.ok(!/yeniSoru|yeniMetin|yeniTamam|yeniVazgec/.test(AR), "yeniSoru/yeniMetin ve tehlike diyaloğu kalktı (AR:126, :792)");
});

test("AX1 D01-4: indirilmiş sonuçta onay yok; 'Önceki video kapatıldı · Geri al' toast'u, kayıt silme ertelenir, Geri al sonucu geri getirir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: () => "is-1", onay: () => true, ek: indirOrtam });
    D.M = M;
    D.devam = 0;
    D.olay("son", SONUC);
    await indir(D);
    dugmeX(D.panel, M.yeni)[0].click(); await tik();
    assert.equal(D.sorular.length, 0, "indirildi: onay sorulmaz " + lang);
    assert.equal(sinifli(D.panel, "avp-form").length, 1, "form açıldı " + lang);
    assert.equal(D.temizle, 0, "kayıt silme ertelendi " + lang);
    assert.equal(D.toastlar.length, 1);
    const t = D.toastlar[0];
    assert.equal(t.o.metin, M.kapatildi); assert.equal(t.o.eylem, M.geriAl);
    assert.ok(t.o.odakGeri && /\bavp-aciklama\b/.test(t.o.odakGeri.className), "toast kapanınca odak formun açıklama satırına " + lang);
    t.o.eylemFn();   // Geri al
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "sonuç geri geldi " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, SONUC.proje.baslik);
    assert.equal(D.temizle, 0, "geri alınınca kayıt silinmez " + lang);
    assert.ok(D.w.dinle.pagehide && D.w.dinle.pagehide.length === 1, "sayfadan çıkışta bekleyen silme tamamlanır");
    D.w.dinle.pagehide[0]();
    assert.equal(D.temizle, 0, "geri alınmış iş sonradan silinmez " + lang);
  }
});

test("AX1 D01-4: toast açıkken sayfadan çıkış ya da yeni koşu ertelenen silmeyi tamamlar; kayıt artık başka işinse dokunulmaz", async () => {
  const M = A.METIN.tr;
  let kayit = "is-1";
  const D = canliDom("tr", { bekleyen: () => kayit, ek: indirOrtam });
  D.M = M;
  D.olay("son", SONUC);
  await indir(D);
  dugmeX(D.panel, M.yeni)[0].click();
  D.w.dinle.pagehide[0]();
  assert.equal(D.temizle, 1, "sayfadan çıkış: kayıt silindi");
  assert.equal(D.toastlar[0].kapali, 1, "toast kapandı");
  D.toastlar[0].o.eylemFn();
  assert.equal(sinifli(D.panel, "avp-sonuc").length, 0, "kapanmış toast'un Geri al'ı etkisiz");

  const Y = canliDom("tr", { bekleyen: () => kayit, ek: indirOrtam });
  Y.M = M;
  Y.olay("son", SONUC);
  await indir(Y);
  dugmeX(Y.panel, M.yeni)[0].click();
  kayit = "is-2";   // bu arada başka iş kaydedildi
  gonderForm(Y);
  assert.equal(Y.baslat.length, 1, "yeni koşu başladı");
  assert.equal(Y.toastlar[0].kapali, 1, "yeni koşu Geri al toast'unu kapatır");
  assert.deepEqual(Y.temizleId, ["is-1"], "vpux214 (Y2): yalnız o işin kaydı silinir (sürücü temizle(is_id)); başka işin kaydına dokunulmaz");
  kayit = "is-1";
  const Z = canliDom("tr", { bekleyen: () => kayit, ek: indirOrtam });
  Z.M = M;
  Z.olay("son", SONUC);
  await indir(Z);
  dugmeX(Z.panel, M.yeni)[0].click();
  gonderForm(Z);
  assert.equal(Z.temizle, 1, "kayıt hâlâ eski işinse yeni koşudan önce silinir");
});

test("AX1 C06-1: geçici hatada (genel, llm_timeout, llm_fail, server, ag, imza, bilinmeyen) birincil 'Yeniden başlat' son girdiyle; not düğmenin altında; Forma dön ikincil (TR/EN; llm_busy vpux24'te ayrı)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const kod of ["genel", "llm_timeout", "llm_fail", "server", "ag", "imza", "quota"]) {
      const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod, metin: "Tekrar dene." }),
        ek: w => { w.SmcAvProSurucu.HATA = { tr: { genel: 1, llm_busy: 1, llm_timeout: 1, llm_fail: 1, server: 1, ag: 1, imza: 1, refused: 1 } }; } });
      gonderForm(D); await tik();
      const k = sinifli(D.panel, "ck-durum--hata")[0];
      assert.ok(k, `${lang} ${kod}`);
      const b = birincilX(k);
      assert.equal(b.length, 1, "tek birincil " + kod);
      assert.equal(b[0].textContent, M.yenidenBaslat, kod);
      assert.ok(b[0].className.includes("btn-ana"));
      const n = sinifli(k, "avp-eylem-not")[0];
      assert.equal(n.textContent, M.yenidenNot); assert.ok(n.className.includes("ck-yardim"));
      assert.equal(b[0].attrs["aria-describedby"], n.id, "not düğmenin açıklaması " + kod);
      assert.ok(!/\d/.test(M.yenidenNot), "rakam yazılmaz");
      const fd = dugmeX(k, M.geri)[0];
      assert.ok(fd && !("data-birincil" in fd.attrs) && fd.className.includes("btn-cizgi"), "Forma dön ikincil " + kod);
      b[0].click(); await tik();
      assert.equal(D.baslat.length, 2, "yeniden başlatıldı " + kod);
      assert.deepEqual(D.baslat[1], D.baslat[0], "son girdiyle " + kod);
      assert.equal(sinifli(D.panel, "ck-durum--hata").length, 1, "ikinci hata yine yeniden başlatılabilir " + kod);
      assert.equal(birincilX(sinifli(D.panel, "ck-durum--hata")[0])[0].textContent, M.yenidenBaslat);
    }
    for (const kod of ["refused", "bad_input", "pro_mesgul", "temas"]) {   // kalıcı hata: yeni iş açmak çözmez
      const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod, metin: "x" }),
        ek: w => { w.SmcAvProSurucu.HATA = { tr: { refused: 1, bad_input: 1, pro_mesgul: 1, temas: 1 } }; } });
      gonderForm(D); await tik();
      const k = sinifli(D.panel, "ck-durum--hata")[0];
      assert.equal(dugmeX(k, M.yenidenBaslat).length, 0, `${lang} ${kod}`);
      // vpux24: ret/geçersiz istemde birincil "İstemi düzenle"; meşgulde (iş başka yerde) amber yok; öteki kalıcı hatada Forma dön
      if (kod === "pro_mesgul") assert.equal(birincilX(k).length, 0, "meşgul: çare yok, amber yok " + lang);
      else assert.equal(birincilX(k)[0].textContent, kod === "temas" ? M.geri : M.istemDuzenle, `${lang} ${kod}`);
      assert.equal(sinifli(k, "avp-eylem-not").length, 0);
    }
  }
});

test("AX1 C06-1: sınır/tavan yolu aynı; açılışta kaldığı yerden süren işte 'Yeniden başlat' yok; saklı işte önce ücretsiz 'Kaldığı yerden dene'", async () => {
  const M = A.METIN.tr;
  for (const kod of ["pro_gunluk", "tavan"]) {
    const D = canliDom("tr", { bekleyen: false, baslat: () => Promise.reject({ kod, metin: "x" }) });
    gonderForm(D); await tik();
    const u = sinifli(D.panel, "ck-uyari--uyari")[0];
    assert.ok(u, kod);
    assert.equal(dugmeX(D.panel, M.yenidenBaslat).length, 0, kod);
    assert.equal(birincilX(u)[0].textContent, M.avGec, kod);
  }
  const A0 = canliDom("tr", { devam: () => Promise.reject({ kod: "server", metin: "x" }) });   // açılışta devam: son girdi yok
  await tik();
  assert.equal(dugmeX(A0.panel, M.yenidenBaslat).length, 0, "girdi yokken yeniden başlat yok");
  // iş kimliği var ve kayıt saklı (iş yarıda koptu): ücretsiz sürdürme birincil, yeni iş açılmaz
  let sakli = false;
  const S3 = canliDom("tr", { bekleyen: () => sakli, baslat: () => { sakli = true; return Promise.reject({ kod: "ag", metin: "x", is_id: "is-1" }); } });
  gonderForm(S3); await tik();
  const k = sinifli(S3.panel, "ck-durum--hata")[0];
  assert.equal(birincilX(k)[0].textContent, M.devamDene, "saklı iş: kaldığı yerden");
  assert.equal(dugmeX(k, M.yenidenBaslat).length, 0, "saklı işte yeni iş önerilmez");
  assert.equal(sinifli(k, "avp-eylem-not").length, 0, "ücretsiz yolda günlük sayı notu yok");
  birincilX(k)[0].click(); await tik();
  assert.equal(S3.devam, 1, "devam çağrıldı");
  assert.equal(S3.baslat.length, 1, "yeni iş başlamadı");
});

test("AX1 C06-1: revize geçici hatada 'Yeniden başlat' aynı notla revizeyi yeniden başlatır; Sonuca dön kalır", async () => {
  const M = A.METIN.tr;
  const D = canliDom("tr", { onay: () => true, revize: () => Promise.reject({ kod: "llm_busy", metin: "x" }) });
  D.olay("son", { ...SONUC, sahneler: [] });
  revNot(D.panel).value = "Daha hızlı olsun";
  dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
  assert.equal(D.revize.length, 1);
  const k = sinifli(D.panel, "ck-durum--hata")[0];
  // vpux24 (U4.4): llm_busy'de hak düşüren Yeniden başlat ikincil; revizede birincil çare Sonuca dön
  assert.equal(birincilX(k)[0].textContent, M.sonucaDon, "llm_busy revize: birincil Sonuca dön");
  const yb = dugmeX(k, M.yenidenBaslat)[0];
  assert.ok(yb && !("data-birincil" in yb.attrs) && yb.className.includes("btn-cizgi"), "Yeniden başlat ikincil");
  yb.click(); await tik();
  assert.equal(D.revize.length, 2);
  assert.deepEqual(D.revize[1], D.revize[0], "aynı iş + aynı not");
  assert.equal(D.baslat.length, 0, "form girdisi değil, revize yeniden başlatıldı");
});

test("AX1 C03-8: forma dönüşte eski .not yok; günlük sınırda başlat aria-disabled + gerekçe aria-describedby, istek gitmez; tavanda etkin (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const kod of ["pro_gunluk", "tavan"]) {
      const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod, metin: "x" }) });
      gonderForm(D); await tik();
      dugmeX(D.panel, M.geri)[0].click();
      const fm = sinifli(D.panel, "avp-form")[0];
      assert.equal(bul(fm, x => / not( |$)|^not /.test(x.className || "")).length, 0, "eski .not yok " + kod);
      const u = sinifli(fm, "ck-uyari--uyari")[0];
      assert.ok(u, "ck-uyari kutusu formda " + kod);
      assert.equal(sinifli(u, "ck-uyari__govde")[0].attrs.role, undefined, "form bildirisi rolsüz: tek duyuru panelin canlı bölgesinden " + kod);
      assert.equal(bul(fm, x => x.attrs && (x.attrs.role === "status" || x.attrs.role === "alert")).length, 0, "formda ikinci canlı bölge yok " + kod);
      const bb = birincilX(fm)[0];
      assert.equal(bb.textContent, M.basla);
      if (kod === "pro_gunluk") {
        assert.equal(bb.attrs["aria-disabled"], "true", lang);
        const gerekce = [sinifli(u, "ck-uyari__baslik")[0].id, sinifli(u, "ck-uyari__metin")[0].id];
        assert.ok(gerekce.every(Boolean) && bb.attrs["aria-describedby"] === gerekce.join(" "), "gerekçe bağlı (başlık + metin) " + lang);
        gonderForm(D);
        assert.equal(D.baslat.length, 1, "pasif başlat istek göndermez " + lang);
      } else {
        assert.equal("aria-disabled" in bb.attrs, false, "tavan: etkin " + lang);
        assert.ok(/avp-form-maliyet/.test(bul(fm, x => x.id === bb.attrs["aria-describedby"])[0].className), "tavan: maliyet satırı " + lang);
        gonderForm(D); await tik();
        assert.equal(D.baslat.length, 2, "tavanda yeniden başlatılabilir " + lang);
      }
      // kutu birincil düğmenin üstünde: maliyet satırı ile düğme arasında değil, ondan önce
      const sira = fm.children.map(c => c.className);
      assert.ok(sira.findIndex(c => /ck-uyari/.test(c)) < sira.findIndex(c => /avp-form-maliyet/.test(c)), "kutu → maliyet → düğme " + lang);
    }
    // iptal sonrası: nötr bilgi kutusu (ck-uyari, --uyari yok), başlat etkin, odak açıklama satırında
    const I = canliDom(lang, { devam: () => Promise.reject({ kod: "iptal", metin: "x" }) });
    await tik();
    const fm = sinifli(I.panel, "avp-form")[0];
    const bk = sinifli(fm, "ck-uyari")[0];
    assert.ok(bk && !/ck-uyari--/.test(bk.className), "bilgi tonu " + lang);
    assert.equal(sinifli(bk, "ck-uyari__baslik")[0].textContent, M.iptalNot);
    assert.equal(bul(I.panel, x => x.attrs && x.attrs.role === "alert").length, 0, "alert yok " + lang);
    assert.equal("aria-disabled" in birincilX(fm)[0].attrs, false);
    assert.ok(I.odak && /\bavp-aciklama\b/.test(I.odak.className), "odak açıklama satırında " + lang);
  }
});

test("AX1: düz kesme işareti yok, yeni metinler TR/EN eşli; durum kutusu SVG/satır içi stil kullanmaz", () => {
  for (const k of ["kapatildi", "geriAl", "yenidenBaslat", "yenidenNot", "projeler", "sonVideon", "silinmis", "acilisYukleniyor"]) {
    for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil][k] && !A.METIN[dil][k].includes("'"), dil + "." + k);
  }
  assert.equal(A.METIN.tr.yenidenNot, "Yeniden başlatmak günlük Pro sayından düşer.");
  assert.equal(A.METIN.en.yenidenNot, "Starting again counts toward your daily Pro limit.");
  const css = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro.css", import.meta.url), "utf8");
  assert.ok(css.includes('.avp-form .av-eylem .btn[data-birincil][aria-disabled="true"]{opacity:1}'), "formdaki pasif başlat soluklaşmaz (kabuğun pasif stili yeter)");
});

/* AX1 inceleme düzeltmeleri */
test("AX1 inceleme 1: Geri al ile dönen indirilmiş sonuçta 'Yeni Pro video' yine onaysız (toast), yanlış 'indirilmedi' onayı açılmaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: () => "is-1", onay: () => true, ek: indirOrtam });
    D.M = M;
    D.olay("son", SONUC);
    await indir(D);
    dugmeX(D.panel, M.yeni)[0].click(); await tik();
    D.toastlar[0].o.eylemFn();   // Geri al
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, lang);
    dugmeX(D.panel, M.yeni)[0].click(); await tik();
    assert.equal(D.sorular.length, 0, "indirilmiş sonuç için onay sorulmaz " + lang);
    assert.equal(D.toastlar.length, 2, "yine Geri al toast'u " + lang);
    assert.equal(sinifli(D.panel, "avp-form").length, 1, lang);
    assert.equal(D.temizle, 0, "silme yine ertelendi " + lang);
  }
});

test("AX1 inceleme 2: ücretsiz tekrar ya da kaldığı yerden deneme de geçici hatayla biterse 'Yeniden başlat' son form girdisiyle kalır", async () => {
  const M = A.METIN.tr;
  const tekrarRed = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { tekrar: () => Promise.reject({ kod: "llm_busy", metin: "x" }) }); };
  const D = canliDom("tr", { bekleyen: false, ek: tekrarRed,
    baslat: () => Promise.reject({ kod: "ariza", metin: "x", is_id: "is-1", ek: { deneme_hak: 1 } }) });
  gonderForm(D); await tik();
  const k = sinifli(D.panel, "ck-durum--hata")[0];
  assert.equal(birincilX(k)[0].textContent, M.tekrar, "önce ücretsiz tekrar");
  birincilX(k)[0].click(); await tik();
  const k2 = sinifli(D.panel, "ck-durum--hata")[0];
  const yb2 = dugmeX(k2, M.yenidenBaslat)[0];
  assert.ok(yb2, "tekrar llm_busy: çıkmaz yok, Yeniden başlat yerinde");
  assert.equal(birincilX(k2)[0].textContent, M.geri, "vpux24 U4.4: llm_busy'de birincil Forma dön, Yeniden başlat ikincil");
  assert.equal(yb2.className.includes("btn-cizgi"), true);
  yb2.click(); await tik();
  assert.equal(D.baslat.length, 2);
  assert.deepEqual(D.baslat[1], D.baslat[0], "son form girdisiyle");
  // kaldığı yerden dene → yine geçici hata (kayıt artık yok): Yeniden başlat
  let sakli = false;
  const S = canliDom("tr", { bekleyen: () => sakli, devam: () => { sakli = false; return Promise.reject({ kod: "llm_timeout", metin: "x" }); },
    baslat: () => { sakli = true; return Promise.reject({ kod: "ag", metin: "x", is_id: "is-1" }); } });
  gonderForm(S); await tik();
  birincilX(sinifli(S.panel, "ck-durum--hata")[0])[0].click(); await tik();
  assert.equal(S.devam, 1);
  assert.equal(birincilX(sinifli(S.panel, "ck-durum--hata")[0])[0].textContent, M.yenidenBaslat, "devam sonrası da Yeniden başlat");
});

test("AX1 inceleme 6: Geri al AI Video sekmesindeyken önce Viral Pro sekmesine geçer, sonuç görünür panele kurulur", async () => {
  const M = A.METIN.tr;
  const D = canliDom("tr", { bekleyen: () => "is-1", ek: (w, X) => {
    indirOrtam(w, X);
    const p = w.document.getElementById("avp-panel"), q = w.document.querySelector;
    p.attrs.role = "tabpanel";
    X.vpSekme = { id: "avs-viral-pro", hidden: false, tik: 0, click() { this.tik++; p.hidden = false; } };
    w.document.querySelector = s => (s === '.av-serit [role="tab"][aria-controls="avp-panel"]' ? X.vpSekme : q(s));
  } });
  D.M = M;
  D.olay("son", SONUC);
  await indir(D);
  dugmeX(D.panel, M.yeni)[0].click(); await tik();
  D.panel.hidden = true;   // kullanıcı AI Video sekmesine geçti, toast açık
  D.toastlar[0].o.eylemFn();
  assert.equal(D.vpSekme.tik, 1, "Viral Pro sekmesine geçildi");
  assert.equal(D.panel.hidden, false);
  assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "sonuç geri geldi");
  // panel zaten görünürse sekmeye dokunulmaz
  dugmeX(D.panel, M.yeni)[0].click(); await tik();
  D.toastlar[1].o.eylemFn();
  assert.equal(D.vpSekme.tik, 1, "görünür panelde sekme tıklanmaz");
});

// ---- AX3 (2. tur YOL): tek ölçü sütunu (C08-1, D03-1, C06-2), 390'da yapışkan birincil (D01-1, C03-3), Ayrıntılar hedefi (D01-6), alan hatası zemini (C03-6) ----
const AX3_CSS = () => oku("assets/aivideo-pro.css");
const ax3Dar = css => { const i = css.indexOf("/* ---------- AX3 (p14)"); assert.ok(i > 0, "AX3 bölümü dosya sonunda"); const b = css.slice(i); const m = b.indexOf("@media (max-width:860px){"); assert.ok(m > 0); return b.slice(m, b.indexOf("\n}", m)); };
const AV_ALT_OFSET = "bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s4)))";

test("AX3 C08-1/D03-1/C06-2: gövde tek --olcu sütunu; form, sonuç kartı, hata ve sınır kutuları gövdenin doğrudan çocuğu (sütunu doldurur) (TR/EN)", async () => {
  const css = AX3_CSS();
  assert.ok(css.includes("#avp-panel>.avp-govde{width:100%;max-width:var(--olcu)}"), "tek ölçü kuralı");
  assert.ok(css.includes(".avp-govde>.avp-sonuc{justify-self:stretch;max-width:var(--olcu)}"), "sonuç kartı sabit genişlik: geri bildirim açılınca büyümez");
  assert.ok(css.includes(".avp-durum-kutu{justify-self:stretch}") && css.includes(".avp-uyari{flex-wrap:wrap;justify-self:stretch}"), "durum/uyarı sütunu doldurur");
  assert.ok(!/\.avp-govde\{[^}]*justify-items:start/.test(css), "gövdede içerik genişliğine büzülme yok");
  for (const lang of ["tr", "en"]) {
    const govdeCocugu = (D, s) => { const g = D.panel.children.find(c => cocukSinif(c, "avp-govde")); assert.ok(g, "gövde panelin doğrudan çocuğu " + lang); return g.children.some(c => cocukSinif(c, s)); };
    assert.ok(govdeCocugu(canliDom(lang, { bekleyen: false }), "avp-form"), "form " + lang);
    const S = canliDom(lang); S.olay("son", SONUC);
    assert.ok(govdeCocugu(S, "avp-sonuc"), "sonuç kartı " + lang);
    const H = canliDom(lang, { devam: () => Promise.reject({ kod: "server", metin: "Sorun." }) }); await tik();
    assert.ok(govdeCocugu(H, "avp-durum-kutu"), "hata kutusu " + lang);
    const U = canliDom(lang, { devam: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) }); await tik();
    assert.ok(govdeCocugu(U, "avp-uyari"), "sınır kutusu " + lang);
  }
});

test("AX3 D03-1: geniş ekranda önizleme sütunu önizlemenin kendi 9:16 genişliği; önizleme yüksekliği ve ızgara sırası değişmez", () => {
  const css = AX3_CSS();
  assert.ok(css.includes("@media (min-width:861px){.avp-sonuc-izgara{grid-template-columns:minmax(0,calc(min(70vh,36rem) * 9 / 16)) minmax(15rem,1fr)}}"), "sağ sütun en az 15rem: beş yıldız + not her yükseklikte sığar; 861 AI Video sınırı");
  assert.ok(!css.includes("@media (min-width:860px){.avp-sonuc-izgara{grid-template-columns:minmax(0,calc("));
  assert.ok(css.includes(".avp-sonuc .avp-tuval{max-height:min(60vh,32rem)}") && css.includes(".avp-sonuc .avp-tuval{max-height:min(70vh,36rem)}"), "önizleme yüksekliği aynı (sütun bu sınırdan türer)");
  const D = canliDom("tr"); D.olay("son", SONUC);
  const izg = sinifli(D.panel, "avp-sonuc-izgara")[0];
  assert.deepEqual(izg.children.map(c => c.className), ["avp-sonuc-sol", "avp-sonuc-sag"], "önizleme (vpux217: sol sütun, altında ses) | sağ sütun");
  assert.equal(sinifli(izg.children[0], "avp-onizleme").length, 1, "önizleme sol sütunda");
  assert.ok(cocukSinif(izg.children[1].children[0], "avp-sonuc-arac"), "İndir + Oynat sağ sütunun başında");
});

test("AX3 D01-1: ≤860'ta İndir + Oynat satırı alt menünün üstüne yapışır (AI Video ile aynı ofset), kart içinde kalır; tek birincil İndir (TR/EN)", () => {
  const css = AX3_CSS(), dar = ax3Dar(css), av = oku("assets/aivideo.css");
  assert.ok(av.includes(".av-cubuk{" + AV_ALT_OFSET + "}"), "AI Video yapışkan çubuğu aynı ofseti kullanıyor");
  assert.ok(dar.includes(".avp-sonuc-arac{position:sticky;" + AV_ALT_OFSET + ";padding-block:var(--s2);background:var(--surface);box-shadow:0 -1px 0 var(--line),calc(-1*var(--s3)) 0 0 var(--surface),var(--s3) 0 0 var(--surface),calc(-1*var(--s3)) -1px 0 var(--line),var(--s3) -1px 0 var(--line)}"), "yapışkan sonuç satırı, kart zemini kartın iç kenarına kadar");
  assert.ok(dar.includes(".avp-sonuc-izgara{display:flex;flex-direction:column;align-items:stretch}") && dar.includes(".avp-sonuc-sag{display:contents}"), "satır önizlemenin üstünde de yapışabilir; sıra aynı");
  assert.ok(dar.includes(".avp-sonuc :not(.avp-sonuc-arac):not(.avp-sonuc-arac *){scroll-margin-bottom:calc(var(--kontrol) + 3*var(--s2))}"), "odaklanan öğe çubuğun altında kalmaz");
  assert.ok(!/z-index\s*:\s*-?\d/.test(css), "sayısal z-index yok");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang); D.olay("son", SONUC);
    const arac = sinifli(D.panel, "avp-sonuc-arac")[0];
    assert.equal(arac.tag, "div");
    assert.deepEqual(arac.children.filter(c => !c.hidden).map(c => c.className.split(" ").pop()), ["avp-indir", "avp-paylas", "avp-sonuc-diger"], "AX9 → vpux29: İndir + Paylaş veya planla + Diğer (Oynat önizlemede) " + lang);
    assert.deepEqual(arac.children.slice(0, 2).map(c => c.textContent), [M.indir, M.paylas], lang);
    assert.equal(sinifli(sinifli(D.panel, "avp-onizleme")[0], "avp-oynat-ust")[0].attrs["aria-label"], M.oynat, lang);
    assert.ok("data-birincil" in arac.children[0].attrs && arac.children.slice(1).every(c => !("data-birincil" in c.attrs)), "amber yalnız İndir " + lang);
    assert.equal(birincilX(D.panel).length, 1, "sayfada tek birincil " + lang);
    assert.ok(bul(sinifli(D.panel, "avp-sonuc")[0], x => x === arac).length === 1, "satır sonuç kartının içinde " + lang);
  }
});

test("AX3 C03-3: ≤860'ta form başlat satırı yapışkan (zemin --bg); yazı alanı odakta ve başlat pasifken akışa döner; scroll-margin (TR/EN)", () => {
  const dar = ax3Dar(AX3_CSS());
  assert.ok(dar.includes(".avp-form>.av-eylem{position:sticky;" + AV_ALT_OFSET + ";padding-block:var(--s2);background:var(--bg);"), "yapışkan, sayfa zemini");
  assert.ok(dar.includes(".avp-form:has(textarea:focus)>.av-eylem,.avp-form:has(>.av-eylem>[data-birincil][aria-disabled=\"true\"])>.av-eylem{position:static;box-shadow:none}"), "odakta ve pasifte statik");
  assert.ok(dar.includes(".avp-form :not(.av-eylem):not(.av-eylem *):not(.avp-form-maliyet){scroll-margin-bottom:calc(var(--kontrol) + 4*var(--s2) + 3*var(--ck-lh-14))}"), "odaklanan öğe çubuk + maliyet satırının altında kalmaz");
  const MAL_OFSET = AV_ALT_OFSET.slice(0, -1) + " + var(--kontrol) + 2*var(--s2))";
  assert.ok(dar.includes(".avp-form>.avp-form-maliyet{position:sticky;" + MAL_OFSET + ";padding-block-start:var(--s2);background:var(--bg);box-shadow:0 -1px 0 var(--line),"), "O11: maliyet satırı çubuğun hemen üstünde birlikte yapışır");
  assert.ok(dar.includes(".avp-form>.avp-form-maliyet+.av-eylem{box-shadow:calc(-1*var(--s4)) 0 0 var(--bg),var(--s4) 0 0 var(--bg)}"), "çizgi maliyetin üstünde, maliyet ile düğme arasında çizgi yok");
  assert.ok(dar.includes(".avp-form:has(textarea:focus)>.avp-form-maliyet,.avp-form:has(>.av-eylem>[data-birincil][aria-disabled=\"true\"])>.avp-form-maliyet{position:static;padding-block-start:0;box-shadow:none}"), "maliyet de odakta ve pasifte akışa döner");
  assert.ok(dar.indexOf(".avp-form>.av-eylem{position:sticky;") < dar.indexOf(".avp-form>.avp-form-maliyet{position:sticky;"), "sıra");
  assert.ok(AX3_CSS().includes("@media (forced-colors:active) and (max-width:860px){.avp-form>.av-eylem,.avp-sonuc-arac{border-top:1px solid CanvasText}.avp-form>.avp-form-maliyet{border-top:1px solid CanvasText}.avp-form>.avp-form-maliyet+.av-eylem{border-top:0}}"), "zorunlu renkte çizgi maliyetin üstünde, maliyet ile düğme arasında değil");
  for (const lang of ["tr", "en"]) {
    const D = formDom(lang), fm = formu(D), ey = fm.children[fm.children.length - 1];
    assert.ok(cocukSinif(ey, "av-eylem"), "eylem satırı formun son çocuğu (:has(>.av-eylem>…) eşleşir) " + lang);
    assert.ok(cocukSinif(fm.children[fm.children.length - 2], "avp-form-maliyet"), "maliyet satırı çubuğun hemen önünde (+.av-eylem eşleşir) " + lang);
    assert.ok("data-birincil" in ey.children[0].attrs && ey.children[0].type === "submit", lang);
    assert.equal(bul(fm, x => x.tag === "textarea").length, 1, "formdaki tek yazı alanı textarea (:has(textarea:focus)) " + lang);
    assert.equal(bul(fm, x => x.tag === "input" && !/radio|checkbox/.test(x.type || "")).length, 0, "başka yazı girdisi yok " + lang);
  }
});

test("AX3 D01-6 + C03-6: Ayrıntılar özeti --kontrol yüksekliğinde (list-item, üçgen kalır); VP alan hatasında pembe zemin yok (TR/EN)", async () => {
  const css = AX3_CSS();
  // vpux29 (U5.2): Ayrıntılar artık details.st-acilir (studyo.css: özet 44 px flex satır, sağda özet yazısı, ›/⌄); yerel üçgen kuralları kalktı
  assert.ok(!css.includes(".avp-ayrinti summary{min-block-size:var(--kontrol);align-content:center}") && !css.includes(".avp-ayrinti summary{cursor:pointer"), "eski üçgenli özet kuralları kalktı");
  assert.ok(oku("assets/studyo.css").includes(".st-acilir>summary{display:flex;align-items:center;gap:var(--s3);min-height:var(--dokunma);"), "st-acilir özeti 44 px");
  assert.ok(css.includes('#avp-panel .alan-k [aria-invalid="true"]{background:var(--surface)}'), "AI Video istisnasının eşi");
  for (const lang of ["tr", "en"]) {
    const D = formDom(lang), fm = formu(D);
    const ta = bul(fm, x => x.tag === "textarea")[0];
    ta.value = "a";
    for (const fn of fm._d.submit || []) fn({ preventDefault() {} });
    assert.equal(ta.attrs["aria-invalid"], "true", lang);
    assert.equal(bul(fm, x => cocukSinif(x, "alan-k") && bul(x, y => y === ta).length === 1).length, 1, "istem alanı .alan-k içinde " + lang);
    const S = canliDom(lang); S.olay("son", SONUC);
    assert.ok(sinifli(S.panel, "avp-geri-not").every(x => cocukSinif(x, "alan-k")), "geri bildirim notu da .alan-k " + lang);
  }
});

// ---- AX5 (2. tur YOL): tek başlık (O5: C05-1, D01-2, Y2), tur etiketi büyük harfsiz (Y3), sonuç başlığı (D01-2), taslak kutusu (D01-3) ----
const AX5_CSS = () => { const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX5 (p16)"); assert.ok(i > 0, "AX5 bölümü dosya sonunda"); return { css, b: css.slice(i) }; };
const basGor = D => { const ust = sinifli(D.panel, "avp-ust")[0]; return { gor: !cocukSinif(ust, "sr"), h2: ust.children[0], tek: ust.children.length === 1 && sinifli(D.panel, "avp-rozet").length === 0 }; };
/* görünür metin: .sr ve [hidden] altı ile kapalı Ayrıntılar (details) içeriği sayılmaz */
const gorunurMetin = (n, out = []) => {
  if (n.hidden || cocukSinif(n, "sr") || n.tag === "details") return out;
  if (n._t) out.push(n._t);
  for (const c of n.children || []) gorunurMetin(c, out);
  return out;
};
const sozSay = (D, re) => (gorunurMetin(D.panel).join(" | ").match(re) || []).length;

test("AX5 C05-1/Y2/D01-2: Pro rozeti hiçbir ekranda yok; h2 yalnız beklemede görünür, form/hata/sınır/sonuçta ekran okuyucuda kalır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const B = canliDom(lang); let b = basGor(B);
    assert.ok(b.gor && b.tek, "bekleme: başlık görünür, rozet yok " + lang);
    assert.equal(b.h2.textContent, M.bekleBaslik);
    assert.equal(bul(B.panel, x => cocukSinif(x, "av-baslik")).length, 1, "beklemede tek başlık sınıfı (adım metni başlık değil) " + lang);
    assert.equal(sinifli(B.panel, "avp-adim").length, 0, lang);
    const ekranlar = [
      ["form", canliDom(lang, { bekleyen: false })],
      ["hata", canliDom(lang, { devam: () => Promise.reject({ kod: "server", metin: "Sorun." }) })],
      ["sınır", canliDom(lang, { devam: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) })],
      ["tavan", canliDom(lang, { devam: () => Promise.reject({ kod: "tavan", metin: "x" }) })],
    ];
    await tik();
    const S = canliDom(lang); S.olay("son", SONUC); ekranlar.push(["sonuç", S]);
    const T = canliDom(lang); T.olay("son", { ...SONUC, durum: "taslak", taslak_neden: "tur" }); ekranlar.push(["taslak", T]);
    for (const [ad, D] of ekranlar) {
      b = basGor(D);
      assert.ok(!b.gor, `${ad}: h2 görsel olarak gizli ${lang}`);
      assert.ok(b.tek, `${ad}: rozet yok ${lang}`);
      assert.equal(b.h2.id, "avp-baslik", `${ad}: h2 ekran okuyucu ve sekme yedek adı için yerinde ${lang}`);
    }
    assert.equal(basGor(ekranlar[1][1]).h2.textContent, M.baslik, "hata: h2 durumu tekrar etmez (kutu başlığı söyler) " + lang);
    assert.equal(basGor(S).h2.textContent, M.sonBaslik, "sonuç: h2 tek durum cümlesi (ekran okuyucuda) " + lang);
    assert.equal(basGor(T).h2.textContent, M.taslakBaslik, lang);
  }
});

test("AX5 C05-1: bekleme ekranında aşama listesinin altında tek durum satırı: aşamanın insan mesajı ya da listede olmayan durum; aşama cümlesi listeyi tekrar etmez, eski aşamanın mesajı kalmaz, aşama değişince satır boş kalmaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const MS = SUR.MESAJ[lang];
    const D = canliDom(lang), bk = sinifli(D.panel, "avp-bekle-sag")[0];   // AX7: yazılar sonuç ızgarasının sağ sütununda
    const sat = sinifli(D.panel, "avp-mesaj");
    assert.equal(sat.length, 1, "tek durum satırı " + lang);
    const sira = bk.children.map(c => c.className.split(" ").pop());
    assert.ok(sira.indexOf("avp-asamalar") < sira.indexOf("avp-ilerleme") && sira.indexOf("avp-ilerleme") < sira.indexOf("avp-mesaj"), "liste → çubuk → durum satırı " + lang);
    assert.ok(!cocukSinif(sat[0], "av-baslik"), "durum satırı başlık biçiminde değil " + lang);
    assert.equal(sat[0].textContent, lang === "en" ? "Picking up where it left off" : "Kaldığın yerden sürüyor", "açılışta devam cümlesi satırda " + lang);
    D.olay("adim", { adim: "yonet", metin: "Plan yazılıyor" });
    assert.equal(sat[0].textContent, MS.yonet[0], "aşama cümlesi satırda tekrar etmez; satıra aşamanın ilk insan mesajı hemen yazılır (90 sn beklenmez) " + lang);
    D.olay("mesaj", { adim: "yonet", metin: "Yönetmen hikâyeyi bölüyor." });
    assert.equal(sat[0].textContent, "Yönetmen hikâyeyi bölüyor.", "insan mesajı adım metninin yerine " + lang);
    D.olay("adim", { adim: "yonet", metin: "Plan yazılıyor" });
    assert.equal(sat[0].textContent, "Yönetmen hikâyeyi bölüyor.", "aynı aşamanın adım olayı mesajı ezmez " + lang);
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 0, sahne_n: 4 });
    assert.equal(sat[0].textContent, MS.sahne[0], "aşama değişti: önceki aşamanın mesajı kalmaz, satır boş kalmaz " + lang);
    D.olay("adim", { adim: "bekle", metin: "Önceki adım bitiyor, bekleniyor" });
    assert.equal(sat[0].textContent, "Önceki adım bitiyor, bekleniyor", "listede olmayan durum satırda " + lang);
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 1, sahne_n: 4 });
    assert.equal(sat[0].textContent, MS.sahne[0], "bekledikten sonra aşamaya dönünce satır yine dolu " + lang);
    D.olay("mesaj", { adim: "sahne", metin: "Karakterler yerleşiyor." });
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 2, sahne_n: 4 });
    assert.equal(sat[0].textContent, "Karakterler yerleşiyor.", "sahne ilerlemesi mesajı ezmez " + lang);
    D.olay("adim", { adim: "bekle", metin: "Önceki adım bitiyor, bekleniyor" });
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 2, sahne_n: 4 });
    assert.equal(sat[0].textContent, "Karakterler yerleşiyor.", "bekle ↔ sahne döngüsünde son gösterilen sahne mesajı silinmez " + lang);
    assert.equal(sinifli(D.panel, "avp-mesaj").length, 1);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, "Sahneler hazırlanıyor", "aşama değişimi yine duyurulur " + lang);
    const Y = canliDom(lang, { ek: w => { delete w.SmcAvProSurucu.MESAJ; } });   // eski sürücü (MESAJ yok): satır boş, hata yok
    Y.olay("adim", { adim: "yonet", metin: "Plan yazılıyor" });
    assert.equal(sinifli(Y.panel, "avp-mesaj")[0].textContent, "", lang);
    Y.olay("mesaj", { adim: "yonet", metin: "Yönetmen hikâyeyi bölüyor." });
    assert.equal(sinifli(Y.panel, "avp-mesaj")[0].textContent, "Yönetmen hikâyeyi bölüyor.", lang);
  }
});

test("AX5 C05-1: revize beklemesinde başlık işin kendisi, durum satırında tekrar etmez; form/hak yolu beklemesinde başlık 'Pro video hazırlanıyor' (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true });
    sonuc(D);
    bul(D.panel, x => x.attrs.role === "radio")[2].click();
    revNot(D.panel).value = "Daha hızlı olsun";
    dugmeBul(D.panel, M.revize)[0].click(); await tik();
    assert.equal(D.revize.length, 1, lang);
    const b = basGor(D);
    assert.ok(b.gor && b.tek, lang);
    assert.equal(b.h2.textContent, M.revizeBaslik);
    assert.equal(sinifli(D.panel, "avp-mesaj")[0].textContent, "", "başlık durum satırında tekrar etmez " + lang);
    const F = canliDom(lang, { bekleyen: false });
    gonderForm(F);
    assert.equal(basGor(F).h2.textContent, M.bekleBaslik, lang);
    assert.equal(sinifli(F.panel, "avp-mesaj")[0].textContent, "", lang);
  }
});

test("AX5 Y3 (O7) → vpux28 U3.2: tur etiketi yalnız tur > 0 iken 'Tur 2 / 4', büyük harf yok; ayrı satır değil, etkin Çizim/İnceleme satırının ekinde (TR/EN)", () => {
  const { css } = AX5_CSS();
  assert.ok(!/uppercase/i.test(css), "Viral Pro stilinde büyük harf dönüşümü yok");
  assert.ok(!/\.avp-tur\{/.test(css), "vpux28: ayrı tur satırının kuralı kalktı");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.equal("turHazirlik" in M, false, lang);
    const D = canliDom(lang), ek = i => sinifli(sinifli(D.panel, "avp-asamalar")[0].children[i], "avp-asama-ek")[0];
    assert.equal(sinifli(D.panel, "avp-tur").length, 0, "ayrı tur satırı yok " + lang);
    D.olay("adim", { adim: "yonet", metin: "x", tur: 0, tur_max: 4 });
    assert.equal(ek(0).textContent, "", "tur 0 yazılmaz " + lang);
    D.olay("adim", { adim: "temas", metin: "z", tur: 2, tur_max: 4 });
    assert.equal(ek(2).textContent, M.tur.replace("{n}", "2").replace("{m}", "4"), "Çizim satırının ekinde " + lang);
    assert.ok(/^(Tur|Round) 2 \/ 4$/.test(ek(2).textContent), "cümle düzeni " + lang);
    D.olay("adim", { adim: "elestiri", metin: "v", tur: 2, tur_max: 4 });
    assert.equal(ek(2).textContent, "", "geçen aşamadan silinir " + lang);
    assert.equal(ek(3).textContent, M.tur.replace("{n}", "2").replace("{m}", "4"), "İnceleme satırının ekinde " + lang);
    D.olay("tur", { tur: 3, tur_max: 4 });
    assert.equal(ek(3).textContent, M.tur.replace("{n}", "3").replace("{m}", "4"), "tur olayı etkin satırı günceller " + lang);
    D.olay("adim", { adim: "elestiri", metin: "w", tur: 3, tur_max: 0 });
    assert.equal(ek(3).textContent, "", "tur_max yoksa yazılmaz " + lang);
    D.olay("adim", { adim: "sahne", metin: "y", tur: 3, tur_max: 4, sahne_i: 1, sahne_n: 4 });
    assert.ok(!/(Tur|Round)/.test(ek(1).textContent), "sahne satırına tur yazılmaz " + lang);
  }
});

test("AX5 D01-2: sonuç kartında tam genişlikte ad (h3), altında tek meta satırı: rozet · süre · kalite notu; odak kart başlığında (TR/EN)", () => {
  const { css, b } = AX5_CSS();
  assert.ok(b.includes(".avp-sonuc-bas{display:grid;gap:var(--s1);min-width:0}"), "sütun düzeni");
  assert.ok(!/\.avp-sonuc-bas\{display:flex/.test(css) && !/\.avp-sonuc-ad\{[^}]*flex:/.test(css), "ad rozetle aynı satırda sıkışmaz");
  assert.ok(b.includes(".avp-sonuc-meta{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s1) var(--s2);margin:0;min-width:0;color:var(--ink2);font:var(--t-13)}"));
  assert.ok(b.includes('.avp-sonuc-meta>*+*::before{content:"·"/", ";'), "ayraç görselde nokta, ekran okuyucuda virgül (alt metin)");
  assert.ok(b.includes(".avp-sonuc-ad:focus{outline:none}") && b.includes(".avp-sonuc-ad:focus-visible{outline:var(--odak-kalin) solid var(--focus)"), "odak halkası klavyede");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D, { sahneler: [{ id: "s1", sure: 18, veri: {}, kod: "x" }] });
    const ub = sinifli(D.panel, "avp-sonuc-bas")[0];
    assert.deepEqual(ub.children.map(c => c.tag + "." + c.className), ["h3.avp-sonuc-ad", "p.avp-sonuc-meta", "button.btn btn-cizgi btn-kucuk avp-sonuc-yeni"], "vpux29 U5.3: Yeni Pro video başlık satırında " + lang);
    const mt = ub.children[1];
    assert.deepEqual(mt.children.map(c => c.textContent), [M.durumHazir, M.ozetSure.replace("{n}", "18"), M.hazirNeden], lang);
    assert.equal(mt.children[0].className, "ck-rozet avp-durum", "nötr rozet " + lang);
    assert.ok(!/[.!]$/.test(M.hazirNeden), "meta satırında nokta yok " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-neden").length, 1, "kalite notu yalnız meta satırında " + lang);
    assert.equal(ub.children[0].tabIndex, -1);
    assert.equal(D.odak, ub.children[0], "odak kart başlığında (h2 görünmüyor) " + lang);
    assert.equal(sozSay(D, lang === "en" ? /\bready\b/gi : /\bhazır\b/gi), 1, "'Hazır' ekranda bir kez " + lang);
    assert.equal(sozSay(D, /\bPro\b/g), 1, "'Pro' yalnız 'Yeni Pro video' düğmesinde " + lang);
    const T = canliDom(lang);
    sonuc(T, { durum: "taslak", taslak_neden: "tur", puan: 6, sahneler: [{ id: "s1", sure: 18, veri: {}, kod: "x" }] });
    const tm = sinifli(T.panel, "avp-sonuc-meta")[0];
    assert.deepEqual(tm.children.map(c => c.className), ["ck-rozet avp-durum", "avp-sonuc-ek"], "taslakta meta: rozet · süre " + lang);
    assert.equal(T.odak, sinifli(T.panel, "avp-sonuc-ad")[0], "taslakta da odak kart başlığında " + lang);
    assert.equal(sozSay(T, lang === "en" ? /\bdraft\b/gi : /\btaslak\b/gi), 1, "'Taslak' ekranda bir kez " + lang);
    assert.equal(sozSay(T, lang === "en" ? /\bready\b/gi : /\bhazır\b/gi), 0, lang);
  }
});

test("AX5 D01-3: taslak kutusu tek cümle, 'Notunla geliştir' yanında; neden Ayrıntılar'ın ilk satırında; nedensiz eski yanıtta satır yok (TR/EN)", async () => {
  const { b } = AX5_CSS();
  assert.ok(b.includes(".avp-uyari.avp-taslak{align-items:center}") && b.includes(".avp-uyari.avp-taslak>.ck-uyari__govde{flex:1 1 14rem}") && b.includes(".avp-uyari.avp-taslak>.ck-uyari__eylem{flex-basis:auto;margin-top:0}"), "düğme cümlenin yanında, sığmazsa altta");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(!("taslakEnIyi" in M) && !("taslakIpucu" in M) && !("taslakNot" in M), lang);
    // vpux23: denetim taslağı video kartı kurmaz (ayrı durum ekranı; "vpux23 Y4" testleri)
    for (const [neden, anahtar] of [["tavan", "taslakTavan"], ["tur", "taslakTur"], ["esik", "taslakEsik"], [undefined, null]]) {
      const D = canliDom(lang);
      sonuc(D, { durum: "taslak", taslak_neden: neden, puan: 6 });
      const k = sinifli(D.panel, "avp-taslak");
      assert.equal(k.length, 1, lang);
      assert.ok(cocukSinif(k[0], "ck-uyari") && cocukSinif(k[0], "ck-uyari--uyari") && cocukSinif(k[0], "avp-uyari"), "kit uyarı kutusu " + lang);
      const g = sinifli(k[0], "ck-uyari__govde")[0];
      assert.deepEqual(g.children.map(c => c.textContent), [M.taslakKutu], "tek cümle " + lang);
      assert.deepEqual(sinifli(k[0], "ck-uyari__eylem")[0].children.map(c => c.textContent), [M.gelistir]);
      const dt = bul(sinifli(D.panel, "avp-ayrinti")[0], x => x.tag === "dt"), dd = bul(sinifli(D.panel, "avp-ayrinti")[0], x => x.tag === "dd");
      if (anahtar) { assert.equal(dt[0].textContent, M.aNeden, `${lang} ${neden}`); assert.equal(dd[0].textContent, M[anahtar]); }
      else assert.equal(dt.some(x => x.textContent === M.aNeden), false, "neden yoksa satır uydurulmaz " + lang);
      assert.ok(!gorunurMetin(D.panel).join(" ").includes(anahtar ? M[anahtar] : "\u0000"), "neden kart yüzeyinde değil " + lang);
    }
    const Y = canliDom(lang);   // iş kimliği yoksa geliştir düğmesi yok, kutu yine tek cümle
    sonuc(Y, { durum: "taslak", taslak_neden: "tur", is_id: undefined });
    assert.equal(sinifli(sinifli(Y.panel, "avp-taslak")[0], "ck-uyari__eylem").length, 0, lang);
    await new Promise(r => setTimeout(r, 40));   // durum bir kez duyurulur: h2 + kutu cümlesi
    const canli = bul(Y.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, M.taslakBaslik + ". " + M.taslakKutu, lang);
  }
});

test("AX5 inceleme: sonuç duyurusu cümle olarak noktayla biter; meta satırı görselde noktasız kalır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, M.sonBaslik + ". " + M.hazirNeden + ".", lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-neden")[0].textContent, M.hazirNeden, lang);
  }
});

/* ---- AX7 (2. tur YOL AX7: C05-3, C05-4) bekleme ekranı: geçen süre, 9:16 iskelet, kapatma uyarısı, "Hazır" olayı ---- */
const AX7_CSS = () => { const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX7 (p18)"), j = css.indexOf("/* ---------- AX9 (p20)"); assert.ok(i > 0 && j > i, "AX7 bölümü, ardından AX9"); return { css, b: css.slice(i, j) }; };
/* sahte saat: w.Date.now + w.setInterval/clearInterval kaydı; ilerle(ms) saati ilerletip aralık geri çağrılarını çalıştırır */
const saatli = (lang, ek, ops) => {
  const S = { t: 1_000_000, araliklar: new Map(), no: 0, temizlenen: [], olaylar: [] };
  const D = canliDom(lang, { ...(ops || {}), ek: (w, durum) => {
    w.Date = { now: () => S.t };
    w.setInterval = (fn, ms) => { S.araliklar.set(++S.no, { fn, ms }); return S.no; };
    w.clearInterval = id => { S.temizlenen.push(id); S.araliklar.delete(id); };
    w.CustomEvent = function (type, o) { this.type = type; this.detail = o && o.detail; };
    w.document.dispatchEvent = e => { S.olaylar.push(e.type); return true; };
    if (ek) ek(w, durum);
  } });
  S.ilerle = ms => { const son = S.t + ms; while (S.t < son) { S.t = Math.min(son, S.t + 1000); for (const a of [...S.araliklar.values()]) a.fn(); } };
  return { D, S };
};

test("AX7 C05-3: geçen süre satırı '1:42 geçti · genelde 4–8 dk' her saniye; aria-hidden, canlı bölgeye yazılmaz; ekran okuyucu sabit süre cümlesini okur (TR/EN, sahte saat)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D, S } = saatli(lang, null, { bekleyen: false });
    gonderForm(D);   // yeni iş: süre işin başından sayılır (kaldığı yerden süren işte satır gizli, aşağıdaki test)
    const p = sinifli(D.panel, "avp-sure");
    assert.equal(p.length, 1, lang);
    const [g, sr] = p[0].children;
    assert.equal(g.attrs["aria-hidden"], "true", "geçen süre yalnız görsel " + lang);
    assert.ok(cocukSinif(sr, "sr") && sr.textContent === M.notSure, "ekran okuyucu: " + M.notSure);
    assert.equal(g.textContent, lang === "en" ? "0:00 elapsed · usually 4–8 min" : "0:00 geçti · genelde 4–8 dk");
    assert.equal(S.araliklar.size, 1); assert.equal([...S.araliklar.values()][0].ms, 1000, "her saniye");
    S.ilerle(102_000);
    assert.equal(g.textContent, lang === "en" ? "1:42 elapsed · usually 4–8 min" : "1:42 geçti · genelde 4–8 dk");
    S.ilerle(1000);
    assert.ok(g.textContent.startsWith("1:43 "), "saniye ilerler " + lang);
    S.t += 600_000; [...S.araliklar.values()][0].fn();   // arka planda seyrekleşen aralık: süre saatten hesaplanır
    assert.ok(g.textContent.startsWith("11:43 "), g.textContent);
    assert.equal(g.textContent, M.sureUzun.replace("{s}", "11:43"), "8 dk aşılınca 'genelde 4–8 dk' yerine 'bu sefer biraz uzun sürüyor' " + lang);
    // ne kendisi ne atası canlı bölge; panelin canlı bölgesi süreyi hiç taşımaz
    for (const x of [g, p[0]]) assert.ok(!("role" in x.attrs) && !("aria-live" in x.attrs), lang);
    assert.ok(!bul(D.panel, x => "aria-live" in x.attrs || x.attrs.role === "status" || x.attrs.role === "alert").some(x => bul(x, y => y === g).length), "süre canlı bölgenin içinde değil " + lang);
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 0, sahne_n: 4 });
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.ok(!/elapsed|geçti/.test(canli.textContent), "duyuru yalnız aşama değişiminde: " + canli.textContent);
    // sayfa sırası: aşama listesi → çubuk → durum satırı → süre → kapatma uyarısı → İptal
    const sag = sinifli(D.panel, "avp-bekle-sag")[0], sira = sag.children.map(c => c.className.split(" ").pop());
    assert.deepEqual(sira, ["avp-asamalar", "avp-ilerleme", "avp-mesaj", "avp-sure", "avp-kapat", "av-eylem"], lang);   // vpux28: tur ayrı satır değil
    // bekleme bitince sayaç durur (son / hata / iptal → form)
    const id = [...S.araliklar.keys()][0];
    sonuc(D);
    assert.ok(S.temizlenen.includes(id) && S.araliklar.size === 0, "sonuçta sayaç durdu " + lang);
    const H = saatli(lang, null, { bekleyen: false });
    gonderForm(H.D);
    assert.equal(H.S.araliklar.size, 1, lang);
    H.D.olay("hata", { kod: "server", metin: "x" });
    assert.equal(H.S.araliklar.size, 0, "hatada sayaç durdu " + lang);
  }
});

test("AX7 inceleme: kaldığı yerden süren işte (bekleyen iş / Kaldığı yerden dene) süre satırı görünmez, sayaç kurulmaz; ekran okuyucu cümlesi kalır; 8:00'da hâlâ 'genelde 4–8 dk' (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D, S } = saatli(lang);   // canliDom varsayılanı: bekleyen iş "devam" ile açılır
    assert.equal(D.devam, 1, lang);
    const [g, sr] = sinifli(D.panel, "avp-sure")[0].children;
    assert.equal(g.hidden, true, "başlangıç anı bilinmez: 0:00'dan sayıp 'genelde 4–8 dk' demez " + lang);
    assert.equal(S.araliklar.size, 0, "sayaç yok " + lang);
    assert.equal(sr.textContent, M.notSure, lang);
    const Y = saatli(lang, null, { bekleyen: false });
    gonderForm(Y.D);
    const y = sinifli(Y.D.panel, "avp-sure")[0].children[0];
    assert.equal(y.hidden, false, lang);
    Y.S.ilerle(480_000);
    assert.equal(y.textContent, M.sureGecti.replace("{s}", "8:00"), "8:00 beklenen aralıkta " + lang);
    Y.S.ilerle(1000);
    assert.equal(y.textContent, M.sureUzun.replace("{s}", "8:01"), lang);
    assert.ok(!/4–8/.test(M.sureUzun) && M.sureUzun.length <= M.sureGecti.length + 16, "kısa, beklenen süreyi tekrar etmez " + lang);
  }
});

test("AX7 C05-3 → vpux28 G16: sol sütunda (dar ekranda yazıların altında) 9:16 levha yerine plan kartının yeri: kartın ölçüsünde ck-iskelet satırları (aria-hidden); sonuç gelince önizleme aynı ızgarada (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const D = canliDom(lang), bk = sinifli(D.panel, "avp-bekle")[0];
    assert.equal(bk.attrs["aria-busy"], "true");
    assert.equal(bk.children.length, 1);
    const izg = bk.children[0];
    assert.ok(cocukSinif(izg, "avp-sonuc-izgara") && cocukSinif(izg, "avp-bekle-izgara"), "sonuçla aynı ızgara sınıfı " + lang);
    const [sag, pk] = izg.children;
    assert.ok(cocukSinif(sag, "avp-bekle-sag"), lang);
    assert.ok(cocukSinif(pk, "avp-plan") && cocukSinif(pk, "avp-plan--bekliyor"), "plan kartının yeri " + lang);
    assert.equal(pk.attrs["aria-hidden"], "true", "iskelet okunmaz " + lang);
    assert.ok(pk.children.length >= 4 && pk.children.every(c => cocukSinif(c, "ck-iskelet") && cocukSinif(c, "avp-plan-isk")), "kit iskelet satırları " + lang);
    assert.equal(pk.textContent, "");
    assert.equal(sinifli(D.panel, "avp-bekle-isk").length, 0, "9:16 levha yok " + lang);
    sonuc(D);   // sonuç gelince plan yeri yok, önizleme aynı ızgarada
    assert.equal(sinifli(D.panel, "avp-plan").length, 0);
    assert.equal(sinifli(sinifli(D.panel, "avp-sonuc-izgara")[0], "avp-onizleme").length, 1);
  }
  const { css, b } = AX7_CSS();
  assert.ok(css.indexOf(b) > 0 && css.slice(css.indexOf(b) + b.length).startsWith("/* ---------- AX9 (p20)"), "AX7 bölümünü yalnız AX9 bölümü izler");
  assert.equal(/\.avp-bekle-isk/.test(css), false, "9:16 iskelet kuralları kalktı");
  assert.ok(css.includes(".avp-sonuc{display:grid;gap:var(--s3);min-width:0;padding:var(--s3);border:1px solid var(--line)"));
  assert.ok(css.includes(".avp-sonuc .avp-tuval{max-height:min(60vh,32rem)}") && css.includes(".avp-sonuc .avp-tuval{max-height:min(70vh,36rem)}"), "sonuç tuvali değişmedi");
  assert.ok(css.includes("@media (min-width:861px){.avp-sonuc-izgara{grid-template-columns:minmax(0,calc(min(70vh,36rem) * 9 / 16)) minmax(15rem,1fr)}}"), "sol sütun genişliği aynı");
  assert.ok(b.includes(".avp-sure{margin:0;color:var(--ink);font:var(--t-14);font-variant-numeric:tabular-nums}"), "vpux28 U3.3: 14 px --ink, tabular-nums");
  assert.equal(/amber|accent|#ffb71b|uppercase/i.test(b.replace(/\/\*[^]*?\*\//g, "")), false);
});

test("AX7 C05-4 → vpux28 U3.3 → vpux34: kapatma uyarısı ayrı satırda, kutu değil tek ck-yardim satırı (rolsüz, duyurulmaz, anlam aynı); 'Hazırlanması 4–8 dakika sürer.' görünür metinde tekrar etmez (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    const k = sinifli(D.panel, "avp-kapat");
    assert.equal(k.length, 1, lang);
    assert.equal(k[0].tag, "p", lang);
    assert.ok(cocukSinif(k[0], "ck-yardim") && !/ck-uyari/.test(k[0].className), "kutu değil yardım satırı " + lang);
    assert.equal(bul(k[0], x => "role" in x.attrs).length, 0, "kalıcı bilgi: rol yok " + lang);
    assert.equal(k[0].textContent, M.kapatUyari, lang);
    /* vpux34 (YOL vpux34-6): "bu tarayıcıda / 24 saat" kalktı — süren iş Projeler'de her cihazdan görünür ve sürer */
    assert.ok(!/24|tarayıcı|browser/.test(M.kapatUyari) && (lang === "en" ? /pauses/.test(M.kapatUyari) && /left off/.test(M.kapatUyari) && /Projects/.test(M.kapatUyari)
      : /duraklar/.test(M.kapatUyari) && /kaldığı yerden/.test(M.kapatUyari) && /Projeler’den/.test(M.kapatUyari)), "anlam: durur, Projeler'den kaldığı yerden " + lang);
    assert.ok(M.kapatUyari.length < (lang === "en" ? 121 : 111), "eski cümleden kısa (eski TR 111, EN 121 karakter) " + lang);
    assert.equal(sinifli(D.panel, "avp-not").length, 0, "eski gövde paragrafı kalktı " + lang);
    assert.equal(gorunurMetin(D.panel).join(" ").includes(M.notSure), false, "süre cümlesi süre satırıyla birleşti " + lang);
  }
});

test("AX7 C05-3: iş bitince document'a 'avp-hazir' olayı (sekme başlığını kapı yönetir); hata olay göndermez", () => {
  const { D, S } = saatli("tr");
  assert.deepEqual(S.olaylar, []);
  sonuc(D);
  assert.deepEqual(S.olaylar, ["avp-hazir"]);
  const H = saatli("tr");
  H.D.olay("hata", { kod: "server", metin: "x" });
  assert.deepEqual(H.S.olaylar, [], "hata 'Hazır' demez");
  const Y = canliDom("tr");   // CustomEvent/dispatchEvent yoksa sessiz
  assert.doesNotThrow(() => sonuc(Y));
});

// ---- AX9 (2. tur YOL: D06-1, D01-5, D03-2): indirme AI Video ile eş, paylaşım baştan görünür, puan kutusu tek görünüm ----
const AX9_CSS = () => { const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX9 (p20)"); assert.ok(i > 0, "AX9 bölümü"); return { css, b: css.slice(i) }; };
const uzunSonuc = (sn = 3) => ({ ...SONUC, sahneler: [{ id: "s1", sure: sn, veri: {}, kod: "sahne(function(){})" }] });
/* İndir/Paylaş ortamı: sahte sahne host'u (kare gecikmeli), MediaRecorder yedeği ya da sahte WebCodecs; indirme bağlantısı, Blob URL,
   SmcYayin kartı ve kaydırma sayaçları. azalt: prefers-reduced-motion */
function ax9Ortam({ webcodecs = false, kareMs = 0, yayin = true, azalt = false } = {}) {
  return (w, D) => {
    D.indirme = 0; D.mr = 0; D.veKapat = 0; D.yayinAc = []; D.url = { olustur: 0, birak: 0 };
    w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async () => {}, kare: () => new Promise(r => setTimeout(() => r({}), kareMs)), kapat() {} }) };
    w.MediaRecorder = class { static isTypeSupported() { return true; } constructor() { D.mr++; } start() {} stop() { this.ondataavailable({ data: new Blob(["v"]) }); setTimeout(() => this.onstop(), 0); } };
    if (webcodecs) {
      w.VideoEncoder = class { static async isConfigSupported() { return { supported: true }; } constructor(o) { this.o = o; this.encodeQueueSize = 0; } configure() {} encode() {} async flush() {} close() { D.veKapat++; } };
      w.VideoFrame = class { close() {} };
      w.AivideoMux = { olustur: () => ({ videoEkle() {}, bitir: () => new Uint8Array(4) }) };
    }
    w.matchMedia = q => ({ matches: azalt && /reduced-motion/.test(q) });
    const ce = w.document.createElement;
    w.document.createElement = t => { const n = ce(t); if (t === "a") n.click = () => { if (n.download) D.indirme++; }; return n; };
    if (yayin) w.SmcYayin = { ac: o => { const h = w.document.createElement("h3"), k = w.document.createElement("section"); k.className = "kr-yayin"; k.appendChild(h); k.querySelector = s => (s === "h3" ? h : null); o.kok.appendChild(k); D.yayinAc.push(o); D.kartBaslik = h; return { kok: k, kapat() {} }; } };
    w.ck = Object.assign(w.ck || {}, { toast: o => { const t = { o, kapali: 0, kapat() { t.kapali++; }, el: null }; D.toastlar.push(t); return t; } });
  };
}
/* global URL sayacı: arayüz URL.createObjectURL/revokeObjectURL'i doğrudan çağırır */
async function urlSay(D, fn) {
  const c0 = URL.createObjectURL, r0 = URL.revokeObjectURL;
  URL.createObjectURL = b => { D.url.olustur++; return c0.call(URL, b); };
  URL.revokeObjectURL = u => { D.url.birak++; return r0.call(URL, u); };
  try { return await fn(); } finally { URL.createObjectURL = c0; URL.revokeObjectURL = r0; }
}
const bekleKos = async (f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 10) await new Promise(r => setTimeout(r, 10)); return f(); };
const parca = D => {
  const arac = sinifli(D.panel, "avp-sonuc-arac")[0];
  return { arac, ind: sinifli(arac, "avp-indir")[0], pay: sinifli(arac, "avp-paylas")[0], ip: sinifli(arac, "avp-disa-iptal")[0],
    sur: sinifli(D.panel, "avp-disa-surec")[0], yz: sinifli(D.panel, "avp-disa-yuzde")[0], ilr: bul(D.panel, x => x.tag === "progress")[0],
    bant: sinifli(D.panel, "avp-disa-bant")[0], dp: sinifli(D.panel, "avp-disa")[0] };
};

test("AX9 D06-1: hazırlanırken İndir meşgul ama solmaz; çubuğun üstünde yalnız görsel '%n'; İptal ikincil; AI Video B07 bilgi kutusu; süreç alanı görünür alana kayar, hareket azaltılmışsa anlık (TR/EN)", async () => {
  const av = oku("assets/aivideo.js");
  for (const lang of ["tr", "en"]) for (const azalt of [false, true]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: ax9Ortam({ kareMs: 2, azalt }) });
    D.olay("son", uzunSonuc(0.3));
    const P = parca(D);
    assert.equal(P.sur.hidden, true, "başta süreç alanı gizli " + lang);
    assert.equal(P.ip.hidden, true, "başta İptal yok " + lang);
    D.kaydir.length = 0;
    await urlSay(D, async () => {
      P.ind.click();
      assert.equal(P.ind.attrs["aria-busy"], "true"); assert.equal(P.ind.attrs["aria-disabled"], "true");
      assert.equal(P.ind.textContent, M.hazirlaniyor, "düğme adı sabit " + lang);
      assert.equal(P.sur.hidden, false, lang);
      assert.equal(P.yz.attrs["aria-hidden"], "true", "%n yalnız görsel " + lang);
      assert.equal(P.yz.textContent, lang === "en" ? "0%" : "%0", lang);
      assert.equal(P.ip.hidden, false, "İptal görünür " + lang);
      assert.ok(P.ip.className.includes("btn-cizgi") && !("data-birincil" in P.ip.attrs), "İptal ikincil " + lang);
      assert.equal(P.ip.textContent, M.disaIptal);
      assert.equal(P.pay.hidden, true, "hazırlanırken Paylaş yerini İptal'e bırakır " + lang);
      assert.equal(birincilX(D.panel).length, 1, "tek amber " + lang);
      assert.ok(cocukSinif(P.bant, "ck-uyari") && !cocukSinif(P.bant, "ck-uyari--uyari"), "bilgi tonu " + lang);
      assert.equal(P.bant.textContent, M.sekmeAcik);
      assert.equal(P.bant.attrs.role, undefined, "rolsüz: tek duyuru " + lang);
      const k = D.kaydir.find(x => x.n === P.sur);
      assert.ok(k, "süreç alanı görünür alana " + lang);
      assert.deepEqual(k.o, { block: "nearest", behavior: azalt ? "auto" : "smooth" }, lang);
      await bekleKos(() => P.ind.textContent === M.indir);
      assert.ok(Number(P.ilr.value) === 0 && P.yz.textContent === "" && P.sur.hidden && P.ip.hidden && !P.pay.hidden, "bitince ilk hâl " + lang);
    });
  }
  assert.ok(av.includes(`T('${A.METIN.tr.sekmeAcik}','${A.METIN.en.sekmeAcik}')`), "bilgi cümlesi AI Video B07 ile aynı (TR/EN)");
  const { css, b } = AX9_CSS();
  assert.ok(css.includes('.avp-govde .btn[aria-disabled="true"]:not([aria-busy="true"]){opacity:.55;cursor:not-allowed}'), "soluk yalnız gerçek pasif");
  assert.ok(!css.includes('.avp-govde .btn[aria-disabled="true"]{opacity'), "eski kural kalmadı");
  assert.ok(b.includes(".avp-disa-yuzde{margin:0;color:var(--ink);font:var(--t-13-o);font-variant-numeric:tabular-nums}"), "yüzde rakamları sabit genişlikte");
  assert.ok(b.includes(".avp-disa-surec[hidden]{display:none}"));
});

test("AX9 D06-1: İptal MediaRecorder döngüsünü durdurur; düğme, çubuk ve süreç alanı ilk hâline döner; Blob URL ve indirme oluşmaz; odak İptal'deyse İndir'e döner (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => false, ek: ax9Ortam() });
    D.olay("son", uzunSonuc(3));   // gerçek zamanlı kayıt ~3 sn
    const P = parca(D);
    await urlSay(D, async () => {
      const t0 = Date.now();
      P.ind.click();
      await new Promise(r => setTimeout(r, 120));
      assert.equal(D.mr, 1, "MediaRecorder yedeği çalışıyor " + lang);
      D.w.document.activeElement = P.ip;
      P.ip.click();
      await bekleKos(() => P.ind.textContent === M.indir);
      assert.ok(Date.now() - t0 < 1500, "döngü erken durdu (3 sn beklenmedi) " + lang);
      assert.ok(!("aria-busy" in P.ind.attrs) && !("aria-disabled" in P.ind.attrs), "İndir serbest " + lang);
      assert.ok(P.sur.hidden && P.ip.hidden && !P.pay.hidden, lang);
      assert.equal(Number(P.ilr.value), 0); assert.equal(P.yz.textContent, "");
      assert.equal(D.odak, P.ind, "odak gizlenen İptal'den İndir'e " + lang);
      assert.equal(D.url.olustur, 0, "Blob URL oluşmadı " + lang);
      assert.equal(D.indirme + D.yayinAc.length, 0, "indirme ve kart yok " + lang);
      await new Promise(r => setTimeout(r, 40));
      assert.equal(P.dp.textContent, M.disaIptalNot, "iptal bildirimi durum satırında " + lang);
      // vpux214 (GX1.3): Yeni Pro video artık hiç sormaz (indirilmiş/indirilmemiş ayrımı yok); burada sonuçta kalınır
      assert.equal(D.sorular.length, 0, lang);
      // yeniden İndir baştan hazırlar ve bu kez indirir
      P.ind.click();
      await bekleKos(() => D.indirme === 1, 6000);
      assert.equal(D.url.olustur, 1, lang);
    });
  }
});

test("AX9 D06-1: İptal WebCodecs döngüsünü de durdurur (kodlayıcı kapanır, MediaRecorder yedeğine düşmez); sonuçtan çıkınca süren hazırlık durur", async () => {
  const M = A.METIN.tr, D = canliDom("tr", { onay: () => true, ek: ax9Ortam({ webcodecs: true, kareMs: 5 }) });
  D.olay("son", uzunSonuc(3));   // 90 kare × 5 ms
  const P = parca(D);
  await urlSay(D, async () => {
    P.ind.click();
    await new Promise(r => setTimeout(r, 40));
    P.ip.click();
    await bekleKos(() => P.ind.textContent === M.indir);
    assert.equal(D.veKapat, 1, "kodlayıcı kapandı");
    assert.equal(D.mr, 0, "iptal yedek kayda düşmedi");
    assert.equal(D.url.olustur + D.indirme, 0);
    // sonuç ekranından çıkış (Yeni Pro video → onay): süren hazırlık iptal edilir, sonradan indirme/kart açılmaz
    P.ind.click();
    await new Promise(r => setTimeout(r, 30));
    dugmeX(D.panel, M.yeni)[0].click(); await tik(); await tik();
    assert.equal(sinifli(D.panel, "avp-form").length, 1);
    await new Promise(r => setTimeout(r, 700));
    assert.equal(D.url.olustur + D.indirme + D.yayinAc.length, 0, "formdayken indirme başlamadı");
  });
});

test("AX9 D01-5: 'Paylaş veya planla' baştan İndir'in yanında (ikincil); aynı hazırlık, indirme yok, kart açılır ve odak kart başlığına; ikinci basış yeniden hazırlamaz; Yeni Pro video sormaz (vpux214) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => false, ek: ax9Ortam() });
    D.olay("son", SONUC);
    const P = parca(D);
    assert.ok(P.pay && !P.pay.hidden, "indirmeden görünür " + lang);
    assert.equal(P.pay.textContent, M.paylas);
    assert.ok(P.pay.className.includes("btn-cizgi") && !("data-birincil" in P.pay.attrs), "ikincil " + lang);
    assert.equal(P.arac.children.indexOf(P.pay), P.arac.children.indexOf(P.ind) + 1, "İndir'in hemen yanında " + lang);
    await urlSay(D, async () => {
      P.pay.click();
      assert.equal(P.pay.textContent, M.hazirlaniyor, "basılan düğme meşgul " + lang);
      assert.equal(P.ind.hidden, true, lang);
      await bekleKos(() => D.yayinAc.length === 1);
      assert.equal(D.indirme, 0, "indirme yok " + lang);
      const o = D.yayinAc[0];
      assert.ok(o.aiEtiketi === true && o.aiUretim === true && o.kaynak === "aivideo" && o.kok === sinifli(D.panel, "avp-yayin")[0], "SmcYayin sözleşmesi aynı " + lang);
      assert.equal(D.odak, D.kartBaslik, "odak kart başlığında " + lang);
      assert.deepEqual(D.kaydir.at(-1), { n: D.kartBaslik, o: { block: "start", behavior: "smooth" } }, lang);
      assert.ok(!P.ind.hidden && P.pay.textContent === M.paylas, "düğmeler ilk hâlinde " + lang);
      assert.equal(sinifli(D.panel, "avp-disa")[0].textContent, "", "indirme cümlesi yazılmaz " + lang);
      // ikinci basış: hazır videoda yeniden kodlanmaz, kart yeniden kurulmaz, odak karta
      D.odak = null;
      P.pay.click();
      assert.equal(D.mr, 1); assert.equal(D.yayinAc.length, 1); assert.equal(D.odak, D.kartBaslik, lang);
      // İndir aynı videoyu yeniden kodlamadan indirir
      P.ind.click();
      assert.equal(D.indirme, 1); assert.equal(D.mr, 1); assert.equal(D.url.olustur, 1, lang);
      // vpux214 (GX1.3): Yeni Pro video hiç sormaz; toast + Geri al
      dugmeX(D.panel, M.yeni)[0].click(); await tik();
      assert.equal(D.sorular.length, 0, "onay yok " + lang);
      assert.equal(D.toastlar.length, 1, lang);
    });
  }
  // kart bileşeni yüklenmediyse uyarı satırı odak alır
  const D = canliDom("tr", { ek: ax9Ortam({ yayin: false }) });
  D.olay("son", SONUC);
  parca(D).pay.click();
  await bekleKos(() => sinifli(D.panel, "not-uyari").length === 1);
  const u = sinifli(D.panel, "not-uyari")[0];
  assert.equal(u.textContent, A.METIN.tr.yayinYok); assert.equal(u.tabIndex, -1); assert.equal(D.odak, u);
});

test("AX9 D03-2: puan kutusu AI Video ile tek görünüm: 'Bu video nasıl?', grup adı 'Video puanı', yıldız .btn değil (çerçevesiz 44 px yuvarlak), dolu yıldız rengi aynı; revize kutusu ayrı (TR/EN)", () => {
  const puan = oku("assets/aivideo-puan.js");
  assert.ok(puan.includes(`T('${A.METIN.tr.gbBaslik}', '${A.METIN.en.gbBaslik}')`), "başlık AI Video film puanıyla aynı");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    sonuc(D);
    const gb = sinifli(D.panel, "avp-geri")[0], h = sinifli(gb, "avp-geri-baslik")[0];
    assert.equal(h.tag, "h3"); assert.equal(h.textContent, M.gbBaslik);
    assert.equal(gb.attrs["aria-labelledby"], h.id);
    assert.equal(sinifli(gb, "avp-geri-etiket").length, 0, "ayrı 'Bu videoyu puanla' satırı yok " + lang);
    const rg = bul(gb, x => x.attrs.role === "radiogroup")[0];
    assert.equal(rg.attrs["aria-label"], M.gbYildiz);
    const ys = bul(rg, x => x.attrs.role === "radio");
    assert.equal(ys.length, 5);
    assert.ok(ys.every(y => y.className === "avp-yildiz" && y.textContent === "☆"), "kabuk .btn çerçevesi yok; AX14: boş yıldız ☆ " + lang);
    ys[2].click();
    assert.deepEqual(ys.map(y => y.className), ["avp-yildiz avp-yildiz-dolu", "avp-yildiz avp-yildiz-dolu", "avp-yildiz avp-yildiz-dolu", "avp-yildiz", "avp-yildiz"]);
    assert.equal(ys.map(y => y.textContent).join(""), "★★★☆☆", "AX14 (AV ile eş): dolu ★ / boş ☆, renkten bağımsız " + lang);
    ys[2].click(); assert.equal(ys.map(y => y.textContent).join(""), "☆☆☆☆☆", "aynı yıldız = 0 " + lang);
    ys[2].click();
    assert.ok(ys[2].attrs["aria-checked"] === "true" && !("aria-pressed" in ys[2].attrs), "yıldız radyo, anahtar değil " + lang);
    const rk = sinifli(D.panel, "avp-revize-bolum")[0];
    assert.ok(rk && !bul(gb, x => x === rk).length && sinifli(rk, "avp-cip").length === 0 && sinifli(rk, "avp-maliyet").length === 1, "vpux210: ücretli revize ayrı bölümde " + lang);
  }
  const { b } = AX9_CSS();
  const avc = oku("assets/aivideo.css");
  assert.ok(avc.includes(".av-puan-y{display:inline-flex;align-items:center;justify-content:center;min-width:var(--dokunma);min-height:var(--dokunma);padding:0;border:0;border-radius:var(--ck-r-full);background:transparent;color:var(--ink3);font:var(--t-20);line-height:1;cursor:pointer}"));
  assert.ok(b.includes(".avp-yildiz{display:inline-flex;align-items:center;justify-content:center;min-width:var(--dokunma);min-height:var(--dokunma);padding:0;border:0;border-radius:var(--ck-r-full);background:transparent;color:var(--ink3);font:var(--t-20);line-height:1;cursor:pointer}"), "AI Video yıldız kutusuyla aynı");
  assert.ok(b.includes(".avp-yildiz-dolu{color:var(--accent-strong)}"), "F13 rengi değişmedi");
  assert.ok(b.includes(".avp-yildiz:focus-visible{outline:var(--odak-kalin) solid var(--focus)"), "odak halkası (.btn'siz)");
  assert.ok(!/\.avp-yildiz\[aria-checked="true"\]\{background/.test(oku("assets/aivideo-pro.css")), "seçili yıldıza ayrıca zemin yok");
});

test("AX9 D03-2 → vpux210: hızlı notlar aria-pressed seçim çipi (btn-cizgi btn-kucuk); metne yazılmaz; seçilenler kaydedilen notun başına cümle olarak eklenir; 'Notumu kullan' birleşik notu revize alanına kopyalar (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(D);
    const nk = dugmeX(D.panel, M.notumuKullan)[0];
    assert.ok(nk && nk.className.includes("btn-metin") && nk.hidden === true, "(a) boşken 'Notumu kullan' görünmez " + lang);
    bul(D.panel, x => x.attrs.role === "radio")[3].click();
    const cg = sinifli(D.panel, "avp-cipler")[0], cs = sinifli(cg, "avp-cip"), ta = bul(sinifli(D.panel, "avp-geri")[0], x => x.tag === "textarea")[0];
    assert.equal(cg.attrs.role, "group"); assert.equal(cg.attrs["aria-label"], M.gbCip);
    assert.ok(cs.every(c => c.attrs["aria-pressed"] === "false" && c.className.includes("btn-cizgi") && c.className.includes("btn-kucuk")), lang);
    cs[0].click(); cs[2].click();
    assert.deepEqual(cs.map(c => c.attrs["aria-pressed"]), ["true", "false", "true", "false"], lang);
    assert.equal(ta.value, "", "çip metne yazılmaz " + lang);
    cs[2].click();
    assert.equal(cs[2].attrs["aria-pressed"], "false", "ikinci basış seçimi kaldırır " + lang);
    yazT(ta, "Kapanış net olsun");
    D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 4, M.cipTempo + ". Kapanış net olsun"], lang);
    assert.equal(nk.hidden, false, "(a) dolu: 'Notumu kullan' görünür " + lang);
    nk.click();
    assert.equal(revNot(D.panel).value, M.cipTempo + ". Kapanış net olsun", "birleşik not kopyalandı " + lang);
    assert.equal(D.odak, revNot(D.panel), "odak revize notunda " + lang);
    dugmeX(D.panel, M.revize)[0].click();
    await tik(); await tik();
    assert.equal(D.sorular.length, 1, "revize yine onayla sorulur " + lang);
    assert.deepEqual(D.revize.at(-1), ["is-1", M.cipTempo + ". Kapanış net olsun"], lang);
  }
  const { b } = AX9_CSS();
  assert.ok(b.includes('.avp-cip[aria-pressed="true"]{background:var(--ck-surface-3);border-color:var(--ink);color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}'), "AI Video seçili çipiyle aynı nötr biçim");
  assert.ok(oku("assets/aivideo.css").includes('.av-puan-cip[aria-pressed="true"]{background:var(--ck-surface-3);border-color:var(--ink);color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}'));
  assert.ok(b.includes('@media (forced-colors:active){.avp-cip[aria-pressed="true"]{border-color:Highlight;color:Highlight}}'));
});
// ---- AX9 inceleme (p22): çipli notta sayaç/uyarı birleşik not, Paylaş hatası doğru düğme, host beklenirken İptal, gerçek zamanlı kayıt bilgisi, 320 düzeni ----
const hostOrtam = ac => (w, D) => { ax9Ortam()(w, D); w.SmcAvSahne = { olustur: () => ({ ac, yukle: async () => {}, kare: async () => null, kapat() {} }) }; };
test("AX9 inceleme → vpux210: çip seçiliyken sayaç ve uyarı kaydedilecek birleşik notu sayar; sınır aşıkken kayıt gitmez; revize kendi alanını ölçer (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(D);
    bul(D.panel, x => x.attrs.role === "radio")[3].click();
    D.ilerlet(); await tik(); await tik();
    const g0 = D.geriler.length;
    const gb = sinifli(D.panel, "avp-geri")[0];
    const cs = sinifli(sinifli(gb, "avp-cipler")[0], "avp-cip"), ta = bul(gb, x => x.tag === "textarea")[0];
    const sy = sinifli(gb, "avp-sayac")[0], ah = sinifli(sinifli(gb, "avp-geri-not")[0], "alan-hata")[0];
    yazT(ta, "a".repeat(490));
    assert.equal(sy.textContent, "490 / 500", lang);
    assert.equal(ah.hidden, true, lang);
    cs[0].click();
    const n = 490 + M.cipTempo.length + 2;
    assert.equal(sy.textContent, n + " / 500", "sayaç birleşik notu sayar " + lang);
    assert.equal(ah.hidden, false, "çip seçilince sınır aşımı hemen söylenir " + lang);
    assert.equal(ah.textContent, M.notUzunCip, lang);
    assert.equal(ta.attrs["aria-invalid"], "true", lang);
    D.ilerlet(); await tik();
    assert.equal(D.geriler.length, g0, "geçersiz not kaydedilmez " + lang);
    cs[0].click();
    assert.equal(sy.textContent, "490 / 500", "çip kalkınca yalnız not " + lang);
    assert.equal(ah.hidden, true, lang);
    yazT(ta, "a".repeat(501));
    assert.equal(ah.textContent, M.notUzun, "çipsiz aşımda eski metin " + lang);
    const rt = revNot(D.panel), rah = sinifli(sinifli(D.panel, "avp-revize-not")[0], "alan-hata")[0];
    rt.value = "a".repeat(501);
    dugmeX(D.panel, M.revize)[0].click(); await tik();
    assert.equal(rah.textContent, M.notUzun, "revize kendi alanında nedeni söyler " + lang);
    assert.equal(D.sorular.length, 0, "sınır aşıkken ücretli onay açılmaz " + lang);
    rt.value = "ok";
    dugmeX(D.panel, M.revize)[0].click(); await tik();
    assert.equal(rah.textContent, M.notKisa, lang);
    assert.equal(D.sorular.length, 0, lang);
  }
});
test("AX9 inceleme: Paylaş'tan başlayan hazırlık hata verirse metin Paylaş'ı söyler; İndir'de eski metin (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) for (const paylas of [true, false]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: hostOrtam(async () => { throw new Error("host"); }) });
    D.olay("son", uzunSonuc(0.3));
    const P = parca(D);
    await tik(); await tik();
    (paylas ? P.pay : P.ind).click();
    await bekleKos(() => P.dp.textContent === (paylas ? M.disaHataPay : M.disaHata));
    assert.equal(P.dp.textContent, paylas ? M.disaHataPay : M.disaHata, lang + " " + paylas);
    assert.ok(P.sur.hidden && P.ip.hidden && !P.ind.hidden && !P.pay.hidden, "ilk hâl " + lang);
  }
  assert.ok(A.METIN.tr.disaHataPay.includes(A.METIN.tr.paylas) && A.METIN.en.disaHataPay.includes(A.METIN.en.paylas));
});
test("AX9 inceleme: önizleme hostu beklenirken basılan İptal hemen döner (host yanıtı beklenmez)", async () => {
  const M = A.METIN.tr, D = canliDom("tr", { ek: hostOrtam(() => new Promise(() => {})) });
  D.olay("son", uzunSonuc(0.3));
  const P = parca(D);
  await urlSay(D, async () => {
    P.ind.click();
    assert.equal(P.ip.hidden, false);
    P.ip.click();
    assert.ok(await bekleKos(() => P.ind.textContent === M.indir, 500), "iptal host'u beklemeden döndü");
    assert.ok(P.sur.hidden && P.ip.hidden && !P.pay.hidden);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(P.dp.textContent, M.disaIptalNot);
    assert.equal(D.url.olustur + D.indirme, 0);
  });
});
test("AX9 inceleme: gerçek zamanlı kayıt (MediaRecorder) yolunda bilgi kutusu AI Video B07 gibi süreyi söyler; sonraki hazırlık kısa metinle başlar (TR/EN)", async () => {
  const av = oku("assets/aivideo.js");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => false, ek: ax9Ortam() });
    D.olay("son", uzunSonuc(3));
    const P = parca(D);
    await urlSay(D, async () => {
      P.ind.click();
      await bekleKos(() => D.mr === 1);
      assert.equal(P.bant.textContent, A.METIN[lang].sekmeKayit.replace("{s}", M.ozetSure.replace("{n}", "3")), lang);
      P.ip.click();
      await bekleKos(() => P.ind.textContent === M.indir);
      P.ind.click();
      assert.equal(P.bant.textContent, M.sekmeAcik, "yeni hazırlık kısa metinle başlar " + lang);
      P.ip.click();
      await bekleKos(() => P.ind.textContent === M.indir);
    });
  }
  assert.ok(av.includes("Bu sekmeyi açık tut: kayıt gerçek zamanlı sürer (") && av.includes("), arka planda duraklar."), "TR kalıp AI Video ile aynı");
  assert.ok(av.includes("Keep this tab open: recording runs in real time (") && av.includes(") and pauses in the background."), "EN kalıp AI Video ile aynı");
});
test("AX9 inceleme: <360 ve meşgul Paylaş'ta satır 1 + 2 düzeni; ölü .avp-disa-ilerleme[hidden] kuralı yok; yeni metinler TR/EN eşli", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX9 inceleme (p21)");
  assert.ok(i > 0 && css.trimEnd().endsWith(css.slice(i).trimEnd()), "inceleme bölümü dosya sonunda");
  const b = css.slice(i);
  assert.ok(b.includes("@media (max-width:359px){.avp-sonuc-arac>.avp-indir{flex-basis:100%}}"));
  assert.ok(b.includes('@media (min-width:861px),(max-width:359px){.avp-sonuc-arac>.avp-paylas[aria-busy="true"]{flex:1 1 100%}}'));
  assert.ok(!css.includes(".avp-disa-ilerleme[hidden]"));
  for (const k of ["notUzunCip", "disaHataPay", "sekmeKayit"]) {
    assert.ok(A.METIN.tr[k] && A.METIN.en[k], k);
    assert.ok(!/'/.test(A.METIN.tr[k]), "TR düz kesme yok " + k);
  }
});
test("AX9: yeni metinler TR/EN eşli, düz kesme yok; CSS bölümü dosya sonunda, sayısal z-index ve satır içi stil yok", () => {
  for (const k of ["paylas", "disaIptal", "disaIptalNot", "sekmeAcik", "yuzde", "gbBaslik", "gbYildiz", "gbCip"]) {
    assert.ok(A.METIN.tr[k] && A.METIN.en[k], k);
    assert.ok(!/'/.test(A.METIN.tr[k]), "TR düz kesme yok " + k);
  }
  assert.equal(A.METIN.tr.paylas, "Paylaş veya planla"); assert.equal(A.METIN.en.paylas, "Share or schedule");
  const js = oku("assets/aivideo-pro-arayuz.js"), { css, b } = AX9_CSS();
  assert.ok(css.trimEnd().endsWith(b.trimEnd()));
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML/.test(js));
  assert.ok(!/z-index\s*:\s*-?\d/.test(b));
  assert.ok(oku("assets/aivideo-paylas.js").includes("baslik:['Paylaş veya planla','Share or schedule']"), "AI Video paylaşım kartıyla aynı ad");
});

// ---- AX11 (2. tur YOL): VP metinleri (C03-4, C03-5, C03-7), durum kutusu ikonları (C06-3, C08-2), görünen kod (C06-4, O16) ----
const ax11Ns = w => { w.document.createElementNS = (ns, t) => { const n = w.document.createElement(t); n.ns = ns; return n; }; };
const radyoSec = (D, v) => { const r = bul(sinifli(D.panel, "avp-bicim")[0], n => n.tag === "input" && n.value === v)[0]; r.checked = true; for (const fn of r._d.change || []) fn({}); };
const istemAlan = D => bul(D.panel, n => n.tag === "textarea")[0];
const ornekDugme = (D, b = "sohbet") => bul(D.panel, n => n.tag === "button" && n.attrs["data-bicim"] === b)[0];   // vpux27: Dene çipi (biçimin örneği)

test("AX11 C03-4 → vpux27 N1.5: açıklama fayda cümlesi Otomatik'e göre (istek önce, biçimi biz ya da sen); 15–60 sn PRO_SURE_SN ile aynı; 'sahne kodlayıcı' jargonu yok (TR/EN)", () => {
  assert.equal(A.METIN.tr.aciklama, "Ne istediğini yaz; uygun viral kalıbı biz seçelim ya da sen seç. AI 15–60 sn’lik dikey videoyu çizer, kontrol eder ve gerekirse düzeltir.");
  assert.equal(A.METIN.en.aciklama, "Describe the video you want; we’ll pick the viral format, or you can. The AI draws a 15–60 s vertical video, checks it and fixes it if needed.");
  assert.ok(!/Seçtiğin viral kalıpla|Pick a viral format/.test(A.METIN.tr.aciklama + A.METIN.en.aciklama), "kişiyi kalıp seçmeye zorlamaz (Otomatik varsayılan)");
  const ar = Math.min(...PRO_SURE_SN) + "–" + Math.max(...PRO_SURE_SN);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(M.aciklama.includes(ar), "aralık sunucu süreleriyle uyumlu " + lang);
    assert.ok(!/kodlayıcı|coder|yönetmen|director|eleştirmen|critic/i.test(M.aciklama), "iç rol adları yok " + lang);
    const D = formDom(lang);
    assert.equal(sinifli(D.panel, "avp-aciklama")[0].textContent, M.aciklama, lang);
  }
});

test("AX11 C03-5: her biçimin kendi örneği (TR/EN); placeholder biçimle değişir; alandaki dokunulmamış örnek yeni biçime uyar, kullanıcı metni kalır", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], on = lang === "en" ? "Example: " : "Örnek: ";
    for (const b of PRO_BICIM) {
      const o = M["ornek_" + b];
      assert.ok(typeof o === "string" && o.length >= 3 && o.length <= 2000, b + " " + lang);
      assert.ok(!o.includes("'"), "düz kesme yok " + b + " " + lang);
    }
    assert.equal(new Set(PRO_BICIM.map(b => M["ornek_" + b])).size, PRO_BICIM.length, "örnekler farklı " + lang);
    const D = formDom(lang), ta = istemAlan(D);
    assert.equal(ta.placeholder, on + M.ornek_konu, "varsayılan (Otomatik) örneği: vpux31a'dan beri konu odaklı " + lang);
    for (const b of ["sohbet", "burc_izgara", "ilk_ne_gordun", "test", "ikili_sec", "konu"]) {
      radyoSec(D, b);
      assert.equal(ta.placeholder, on + M["ornek_" + b], "biçim değişince placeholder " + b + " " + lang);
      assert.equal(ta.value, "", "boş alan boş kalır " + lang);
    }
    ta.value = M.ornek_ikili_sec;
    radyoSec(D, "sohbet");
    assert.equal(ta.value, M.ornek_sohbet, "alandaki örnek yeni biçime uyar " + lang);
    ta.value = "Benim kendi istemim";
    radyoSec(D, "test");
    assert.equal(ta.value, "Benim kendi istemim", "kullanıcı metnine dokunulmaz " + lang);
  }
});

test("AX11 C03-5 → vpux27 U2.1: 'Örnekle doldur' yerine Dene çipleri — alanın altında, her biçimden bir örnek (kısa etiket), btn-cizgi, amber değil; boş alanı sormadan doldurur, sayaç + duyuru + alan hatası temizlenir; çipler biçimi değiştirmez, Otomatik kalır; oyun örneği yok (video3 F1) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { bekleyen: false, onay: () => true }), ta = istemAlan(D), fm = formu(D);
    assert.equal(dugmeX(D.panel, "Örnekle doldur").length + dugmeX(D.panel, "Fill with example").length, 0, "eski düğme yok " + lang);
    const cs = sinifli(fm, "avp-ornek-cipler")[0];
    assert.ok(cs && cocukSinif(cs, "av-ornek-cipler"), "AI Video AX15 görünümü (ortak sınıf, kendi kopyası) " + lang);
    assert.equal(fm.children.indexOf(cs), fm.children.indexOf(sinifli(fm, "avp-istem")[0]) + 1, "istem alanının hemen altında " + lang);
    assert.deepEqual([cs.attrs.role, cs.attrs["aria-label"]], ["group", M.ornekGrup], lang);
    const bas = cs.children[0];
    assert.deepEqual([bas.textContent, bas.attrs["aria-hidden"]], [M.ornekBaslik, "true"], "görünür 'Dene:' ekran okuyucuda tekrar etmez " + lang);
    const cip = cs.children.slice(1);
    assert.deepEqual(cip.map(c => c.attrs["data-bicim"]), ["konu", "konu", "konu", "konu", "konu", "sohbet"], "video3 F1: müşteri işine göre örnekler; oyun çipi yok " + lang);
    assert.deepEqual(cip.map(c => c.attrs["data-ornek"]), A.ORNEK_SIRA.map(o => o.id), "örnek kimliği (aynı biçimin iki örneği ayrışır) " + lang);
    for (const c of cip) {
      assert.ok(cocukSinif(c, "btn") && cocukSinif(c, "btn-cizgi") && cocukSinif(c, "av-ornek-cip") && !cocukSinif(c, "btn-ana") && !("data-birincil" in c.attrs), "çizgi düğme, birincil değil " + lang);
      assert.equal(c.type, "button", "form göndermez");
      assert.equal(c.textContent, M["cip_" + c.attrs["data-ornek"]], "erişilebilir ad = görünür kısa etiket " + lang);
      assert.ok(c.textContent.length <= 26, "kısa etiket " + c.textContent);
    }
    assert.equal(cs.hidden, false, "boş alanda görünür " + lang);
    gonderForm(D, "");   // boş istem: alan hatası
    assert.equal(ta.attrs["aria-invalid"], "true");
    ornekDugme(D, "sohbet").click();
    assert.equal(D.sorular.length, 0, "boş alanda soru yok " + lang);
    assert.equal(ta.value, M.ornek_sohbet, "çipin biçiminin tam örneği " + lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "hazır biçim çipi biçimi değiştirmez: Otomatik kalır " + lang);
    assert.equal(sinifli(D.panel, "avp-istem-sayac")[0].textContent, M.sayac.replace("{n}", String(ta.value.length)).replace("{m}", "2000"), "sayaç güncel");
    assert.equal(ta.attrs["aria-invalid"], undefined, "alan hatası kalktı " + lang);
    assert.equal(sinifli(D.panel, "alan-hata")[0].hidden, true);
    assert.equal(ta.attrs["aria-describedby"], sinifli(D.panel, "avp-istem-sayac")[0].id);
    assert.equal(cs.hidden, false, "alanda dokunulmamış örnek varken çipler kalır (başka örnek denenebilir) " + lang);
    await new Promise(r => setTimeout(r, 50));
    assert.ok(canliMetin(D).startsWith(M.ornekYazildi), "yazıldığı duyurulur " + lang);
    cip[3].click();
    assert.equal(D.sorular.length, 0, "alanda örnek varsa sormaz " + lang);
    assert.equal(ta.value, M.ornek_mit_gercek, lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "hiçbir çip biçimi değiştirmez (video3 F1) " + lang);
    const yaz = v => { ta.value = v; for (const fn of ta._d.input || []) fn({}); };
    yaz("Kendi istemim");
    assert.equal(cs.hidden, true, "kullanıcının kendi metni varken gizli " + lang);
    yaz("   ");
    assert.equal(cs.hidden, false, "alan boşalınca geri gelir " + lang);
  }
  assert.equal("ornekDoldur" in A.METIN.tr || "ornekDoldur" in A.METIN.en, false, "eski düğme metni kalktı");
  const ar = oku("assets/aivideo-pro-arayuz.js");
  assert.equal(/\b(w|kok|window)\.SmcAvArayuz\b|\.ornekCip\(/.test(ar), false, "ortak ornekCip/SmcAvArayuz çağrılmaz (dosya paylaşılmaz)");
  assert.equal(/ORNEK_IK/.test(ar), false, "eski simge kalktı");
});

test("AX11 C03-5 → vpux27: alanda kullanıcı metni varken çip (gizli olsa da) tıklanırsa önce sorar (kit diyaloğu; yoksa tarayıcı onayı); Vazgeç metni korur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const cevap of [false, true]) {
      const D = canliDom(lang, { bekleyen: false, onay: () => cevap }), ta = istemAlan(D);
      ta.value = "Kendi yazdığım istem";
      const od = ornekDugme(D);
      od.click(); await tik(); await tik();
      assert.equal(D.sorular.length, 1, "soru " + lang);
      const q = D.sorular[0];
      assert.deepEqual([q.baslik, q.metin, q.tamam, q.iptal], [M.ornekSoru, M.ornekMetin, M.ornekTamam, M.ornekVazgec], lang);
      assert.equal(q.tehlike, true, "kullanıcının metni geri alınamaz silinir: sitedeki öteki silme onaylarıyla aynı tehlike tonu (AX11 inceleme)");
      assert.ok(Array.isArray(q.donus) && q.donus[0] === od, "odak düğmeye döner");
      assert.equal(ta.value, cevap ? M.ornek_sohbet : "Kendi yazdığım istem", (cevap ? "onay: örnek" : "Vazgeç: metin kalır") + " " + lang);
    }
    for (const cevap of [false, true]) {   // kit yok: tarayıcı onayı
      const sor = [];
      const D = canliDom(lang, { bekleyen: false, ek: w => { w.confirm = m => { sor.push(m); return cevap; }; } }), ta = istemAlan(D);
      ta.value = "Kendi yazdığım istem";
      ornekDugme(D).click();
      assert.deepEqual(sor, [M.ornekSoru + " " + M.ornekMetin], lang);
      assert.equal(ta.value, cevap ? M.ornek_sohbet : "Kendi yazdığım istem", lang);
    }
  }
  for (const k of ["ornekBaslik", "ornekGrup", "ornekSoru", "ornekMetin", "ornekTamam", "ornekVazgec", "ornekYazildi"]) {
    assert.ok(A.METIN.tr[k] && A.METIN.en[k], k);
    assert.ok(!A.METIN.tr[k].includes("'"), "TR düz kesme yok " + k);
  }
  assert.deepEqual([A.METIN.tr.ornekBaslik, A.METIN.en.ornekBaslik], ["Dene:", "Try:"], "AI Video çipleriyle aynı kısa etiket");
});

test("AX11 C03-7: maliyet satırı 'AI Video hakkından düşmez. Günde en çok 5 Pro video başlatabilirsin.'; yöneticide sınır kısmı göstergeyle tutarlı (TR/EN)", () => {
  const bek = { tr: ["AI Video hakkından düşmez. Günde en çok 5 Pro video başlatabilirsin.", "AI Video hakkından düşmez. Günlük Pro video sınırın yok (Sınırsız · yönetici)."],
    en: ["It doesn’t use your AI Video credits. You can start up to 5 Pro videos a day.", "It doesn’t use your AI Video credits. You have no daily Pro video limit (Unlimited · admin)."] };
  for (const lang of ["tr", "en"]) {
    const ml = D => sinifli(D.panel, "avp-form-maliyet")[0].textContent;
    assert.equal(ml(formDom(lang, { hak: 0, gunluk: 5 })), bek[lang][0], "kural ve rakam aynı " + lang);
    assert.equal(ml(formDom(lang, { hak: 0, gunluk: null, sinirsiz: true })), bek[lang][1], "yönetici: 'Günde en çok' yok, 'Sınırsız · yönetici' " + lang);
    assert.equal(ml(formDom(lang, { hak: 4, gunluk: 5 })), A.METIN[lang].notHak.replace("{n}", "4") + " " + A.METIN[lang].notGunluk.replace("{n}", "5"), "hak > 0 değişmedi " + lang);
  }
});

test("AX11 C06-3/C08-2: hata kutusunda kit ikon dairesi (rol dışında), uyarı kutusunda .ck-uyari>.ck-ikon; bilgi kutusu ikonsuz; createElementNS yoksa ikonsuz (TR/EN)", async () => {
  const ikonMu = s => s && s.tag === "svg" && /\bck-ikon\b/.test(s.attrs.class) && s.attrs["aria-hidden"] === "true" && s.attrs.focusable === "false" && s.attrs.viewBox === "0 0 24 24"
    && s.ns === "http://www.w3.org/2000/svg" && s.children.map(p => p.attrs.d).join("|") === "M12 4l9 16H3z|M12 10v4M12 17v.5";
  for (const lang of ["tr", "en"]) {
    let D = canliDom(lang, { ek: ax11Ns, devam: () => Promise.reject({ kod: "ariza", metin: "Sorun.", is_id: "is-1", ek: { is_id: "is-1", deneme_hak: 1 } }) });
    await tik();
    const k = sinifli(D.panel, "ck-durum--hata")[0], dk = k.children[0];
    assert.ok(cocukSinif(dk, "ck-durum__ikon") && dk.tag === "span" && dk.attrs["aria-hidden"] === "true", "ikon dairesi ilk çocuk " + lang);
    assert.ok(ikonMu(dk.children[0]), "kit uyarı üçgeni " + lang);
    assert.equal(bul(sinifli(k, "avp-durum-ic")[0], n => n.tag === "svg").length, 0, "ikon duyurulan sarmalın dışında");
    D = canliDom(lang, { ek: ax11Ns, devam: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) });
    await tik();
    const u = sinifli(D.panel, "ck-uyari--uyari")[0];
    assert.ok(ikonMu(u.children[0]) && cocukSinif(u.children[1], "ck-uyari__govde"), "uyarı: .ck-uyari>.ck-ikon, sonra gövde " + lang);
    bul(u, n => n.tag === "button" && n.textContent === A.METIN[lang].geri)[0].click();
    const fu = sinifli(sinifli(D.panel, "avp-form")[0], "ck-uyari--uyari")[0];
    assert.ok(ikonMu(fu.children[0]), "forma dönüş uyarısında da ikon " + lang);
    D = canliDom(lang, { ek: ax11Ns, devam: () => Promise.reject({ kod: "iptal", metin: "x" }) });
    await tik();
    const bk = sinifli(sinifli(D.panel, "avp-form")[0], "ck-uyari")[0];
    assert.ok(bk && !cocukSinif(bk, "ck-uyari--uyari"), "iptal notu bilgi kutusu " + lang);
    assert.equal(bul(bk, n => n.tag === "svg").length, 0, "bilgi tonunda ikon yok " + lang);
    D = canliDom(lang, { ek: ax11Ns });
    sonuc(D, { durum: "taslak", taslak_neden: "tur", puan: 6 });
    assert.ok(ikonMu(sinifli(D.panel, "avp-taslak")[0].children[0]), "taslak kutusu uyarı ikonlu " + lang);
    D = canliDom(lang, { devam: () => Promise.reject({ kod: "ariza", metin: "Sorun." }) });   // createElementNS yok
    await tik();
    assert.equal(sinifli(D.panel, "ck-durum__ikon").length, 0, "eski ortamda ikonsuz, hata yok " + lang);
  }
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX11 (p22)");
  assert.ok(i > 0 && css.trimEnd().endsWith(css.slice(i).trimEnd()), "AX11 bölümü dosya sonunda");
  const b = css.slice(i);
  assert.ok(b.includes(".avp-uyari:not(.avp-taslak)>.ck-ikon~.ck-uyari__eylem{margin-inline-start:calc(var(--ck-s20) + var(--ck-s12))}"), "düğme satırı metin hizasında");
  assert.ok(b.includes("@media (max-width:560px){.avp-uyari.avp-taslak>.ck-ikon~.ck-uyari__eylem{margin-inline-start:calc(var(--ck-s20) + var(--ck-s12))}}"), "dar ekranda alta inen taslak düğmesi de metin hizasında");
  assert.ok(b.includes(".avp-istem-alt{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s1) var(--s2);min-width:0}"));
  assert.ok(!/z-index|!important|url\(/.test(b), "z-index/important/url yok");
  assert.ok(b.includes("@media (forced-colors:active){.avp-uyari>.avp-ikon{color:CanvasText}}"), "forced-colors'ta uyarı ikonu sistem metin renginde");
});

test("AX11 C06-4 (O16): görünen kod 'Kod: VP-ARZ' biçiminde; iç kod yalnız data-kod'da; bilinmeyen kod VP-000; sürücünün her hata kodunun karşılığı var (TR/EN)", async () => {
  assert.equal(A.KOD.ariza, "VP-ARZ"); assert.equal(A.KOD.server, "VP-500"); assert.equal(A.KOD.ag, "VP-AG");
  assert.equal(A.KOD.quota, "VP-429"); assert.equal(A.KOD.genel, "VP-000");
  const v = Object.values(A.KOD);
  assert.equal(new Set(v).size, v.length, "kodlar tekil");
  for (const x of v) assert.match(x, /^VP-[A-Z0-9]{2,3}$/);
  for (const k of Object.keys(SUR.HATA.tr)) if (k !== "iptal") assert.ok(A.KOD[k], "sürücü kodu eşlemde: " + k);
  assert.equal(A.kodGor("bilinmeyen_kod"), "VP-000"); assert.equal(A.kodGor("constructor"), "VP-000", "nesne ön tanımlı adı kod sayılmaz");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const kod of ["ariza", "server", "ag", "quota", "genel", "llm_busy", "bilinmeyen_kod"]) {
      const D = canliDom(lang, { devam: () => Promise.reject({ kod, metin: "Sorun." }) });
      await tik();
      const k = sinifli(D.panel, "ck-durum--hata")[0], sat = sinifli(k, "ck-durum__kod")[0].textContent;
      assert.equal(k.attrs["data-kod"], kod, "iç kod öznitelikte " + kod);
      assert.equal(sat, M.kod.replace("{k}", A.KOD[kod] || "VP-000"), lang + " " + kod);
      assert.match(sat, /^(Kod|Code): VP-[A-Z0-9]{2,3}$/);
      assert.ok(!k.textContent.includes(kod === "ag" ? "Kod: ag" : kod), "ham iç kod görünmez " + kod);
    }
  }
});

// ---- AX11 inceleme (p23/p24): örnek güncellemesi duyurulur, forma dönüşte örnek varsayılan biçime uyar, eşlemde olmayan kod HTTP durumuyla, CSS ----
test("AX11 inceleme: alandaki örnek biçimle değişince canlı bölgeden duyurulur; boş alanda ve kullanıcı metninde duyuru yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = formDom(lang), ta = istemAlan(D);
    const canli = () => bul(D.panel, n => n.attrs && n.attrs.role === "status" && n.attrs["aria-live"] === "polite")[0];
    radyoSec(D, "sohbet"); await new Promise(r => setTimeout(r, 50));
    assert.notEqual(canli().textContent, M.ornekGuncel, "boş alanda duyuru yok " + lang);
    ta.value = M.ornek_sohbet;
    radyoSec(D, "test"); await new Promise(r => setTimeout(r, 50));
    assert.equal(ta.value, M.ornek_test);
    assert.equal(canli().textContent, M.ornekGuncel, "örnek değişti: duyurulur " + lang);
    assert.ok(A.METIN.tr.ornekGuncel && A.METIN.en.ornekGuncel && !A.METIN.tr.ornekGuncel.includes("'"), "TR/EN eşli, düz kesme yok");
  }
});

test("AX11 inceleme → vpux27: Forma dön ile form yeniden kurulunca alandaki örnek Otomatik'te aynen kalır (Dene çipi her biçimin örneğini yazar, biçim Otomatik'te kalır); kullanıcı metni kalır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const [ist, beklenen] of [[M.ornek_burc_izgara, M.ornek_burc_izgara], ["Benim kendi istemim burada", "Benim kendi istemim burada"]]) {
      const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod: "server", metin: "Sorun." }) });
      gonderForm(D, ist); await tik(); await tik();
      dugmeX(D.panel, M.geri)[0].click();
      const ta = istemAlan(D);
      assert.equal(ta.placeholder, (lang === "en" ? "Example: " : "Örnek: ") + M.ornek_konu, "biçim varsayılan (Otomatik → konu örneği, vpux31a) " + lang);
      assert.equal(ta.value, beklenen, lang + " " + ist);
    }
  }
});

test("AX11 inceleme (O16): eşlemde olmayan kod yanıtın HTTP durumuyla VP-4xx/5xx görünür, durum yoksa VP-000; eşlemdeki kod HTTP'den etkilenmez (TR/EN)", async () => {
  assert.equal(A.kodGor("auth", 401), "VP-401"); assert.equal(A.kodGor("rate", 429), "VP-429"); assert.equal(A.kodGor("banned", 403), "VP-403");
  assert.equal(A.kodGor("bilinmeyen_kod", 0), "VP-000"); assert.equal(A.kodGor("bilinmeyen_kod", 200), "VP-000"); assert.equal(A.kodGor("x", "500"), "VP-000", "yalnız sayı");
  assert.equal(A.kodGor("ariza", 502), "VP-ARZ"); assert.equal(A.kodGor("genel", 500), "VP-000");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { devam: () => Promise.reject({ kod: "not_ready", http: 409, metin: "Sorun." }) });
    await tik();
    const k = sinifli(D.panel, "ck-durum--hata")[0];
    assert.equal(k.attrs["data-kod"], "not_ready");
    assert.equal(sinifli(k, "ck-durum__kod")[0].textContent, M.kod.replace("{k}", "VP-409"), lang);
    assert.ok(!k.textContent.includes("not_ready"), "ham iç kod görünmez " + lang);
  }
});

test("AX11 inceleme (p23): dar ekranda taslak gövdesi ikonun yanında, düğme tam satır; forced-colors'ta yer tutucu GrayText; bölüm dosya sonunda", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- AX11 inceleme (p23)");
  assert.ok(i > 0 && css.trimEnd().endsWith(css.slice(i).trimEnd()) && i > css.indexOf("/* ---------- AX11 (p22)"));
  const b = css.slice(i);
  assert.ok(b.includes("@media (max-width:560px){.avp-uyari.avp-taslak>.ck-uyari__govde{flex:1 1 0;min-width:0}.avp-uyari.avp-taslak>.ck-uyari__eylem{flex-basis:100%}}"));
  assert.ok(b.includes("@media (forced-colors:active){.avp-istem textarea::placeholder{color:GrayText}}"));
  assert.ok(!/z-index|!important|url\(/.test(b));
});

/* ---------- vpux21 (p27/p24): paylaşım kartı doğru girdiyle (G1/G2/GX2.1/GX2.2, U7.1, GX1.4, GX1.5, G10) ---------- */
const DISA_H = require(new URL("assets/aivideo-disa.js", SITE).pathname);
const PLAT_H = require(new URL("assets/aivideo-platform.js", SITE).pathname);
const MAC = { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", platform: "MacIntel", maxTouchPoints: 0, deviceMemory: 8 };
const IPHONE = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", platform: "iPhone", maxTouchPoints: 5 };
const KP1_SAHNE = [{ id: "s1", sure: 4, veri: { metin: "E-posta mı, panel mi?" }, kod: "sahne(function(){})" }, { id: "s2", sure: 5, veri: { metin: "Panel: 2 dk" }, kod: "sahne(function(){})" }];

test("vpux21 G10: dosya adı başlıktan ASCII, ≤ 40 karakter + '-viral-pro.<uzantı>'; boş başlıkta bugünkü 'viral-pro.mp4'", () => {
  assert.equal(A.dosyaAdi("Kahve mi, çay mı? İkisi de güzel!", "mp4"), "kahve-mi-cay-mi-ikisi-de-guzel-viral-pro.mp4");
  assert.equal(A.dosyaAdi("ŞIĞÖÜÇ şığöüç âîû", "mp4"), "sigouc-sigouc-aiu-viral-pro.mp4");
  const uzun = A.dosyaAdi("Bölge müdürlerinin her pazartesi sabahı beş dakikada karar verdiği haftalık satış paneli tanıtımı", "mp4");
  assert.ok(/^[a-z0-9-]+-viral-pro\.mp4$/.test(uzun), uzun);
  assert.ok(uzun.length <= 40 + "-viral-pro.mp4".length, uzun);
  assert.ok(!uzun.includes("--") && !/^-/.test(uzun), "kesilen yerde çift tire yok " + uzun);
  for (const bos of ["", "   ", "!!!", null, undefined, "🙂🙂"]) assert.equal(A.dosyaAdi(bos, "mp4"), "viral-pro.mp4", String(bos));
  assert.equal(A.dosyaAdi("Deneme", "webm"), "deneme-viral-pro.webm");
  assert.equal(A.dosyaAdi("Deneme", "../x"), "deneme-viral-pro.x", "uzantı süzülür");
});

test("vpux21 G1/GX2.2: paylaşım açıklaması = proje.aciklama + #etiketler (SmcAvDisa.yayinMetni); açıklama boşsa başlık; yardımcı yoksa bugünkü başlık", () => {
  const r = { proje: { baslik: "Kahve mi çay mı", aciklama: "Sabah hangisi? Yorumda yaz.", etiketler: ["kahve", "#çay", "kahve", "sabah rutini", 5] }, sahneler: KP1_SAHNE };
  for (const en of [false, true]) {
    const g = A.yayinGirdi(r, "Kahve mi çay mı", DISA_H, PLAT_H, en);
    assert.equal(g.caption, "Sabah hangisi? Yorumda yaz.\n\n#kahve #çay #sabahrutini", "tekrar eden etiket tek, # eklenir, boşluk kalkar " + en);
    assert.equal(g.baslik, "Kahve mi çay mı");
  }
  const bos = A.yayinGirdi({ proje: { baslik: "B", aciklama: "  ", etiketler: ["x"] } }, "B", DISA_H, PLAT_H, false);
  assert.equal(bos.caption, "B\n\n#x", "açıklama boş: gövde başlık");
  assert.equal(A.yayinGirdi({ proje: { baslik: "B" } }, "B", DISA_H, PLAT_H, false).caption, "B", "etiketsiz eski proje: bugünkü başlık");
  assert.equal(A.yayinGirdi(r, "Kahve mi çay mı", null, PLAT_H, false).caption, "Kahve mi çay mı", "yardımcı yok: bugünkü başlık");
  assert.equal(A.yayinGirdi(r, "K", { yayinMetni() { throw new Error("x"); } }, PLAT_H, false).caption, "K", "yardımcı hata: başlık");
  // sınır + "AI ile üretildi" payı yayinMetni'den (2200 − 24 kod noktası); etiketler sığmazsa sondan düşer, gövde kelime sınırında "…"
  const uzun = A.yayinGirdi({ proje: { baslik: "U", aciklama: "kelime ".repeat(800), etiketler: ["a", "b"] } }, "U", DISA_H, PLAT_H, false).caption;
  assert.ok(Array.from(uzun).length <= 2200 - 24, Array.from(uzun).length);
  assert.ok(uzun.endsWith("…\n\n#a #b"), uzun.slice(-20));
  assert.equal(A.yayinGirdi(r, "K", DISA_H, PLAT_H, false).caption.includes("Panel: 2 dk"), false, "sahne yazıları açıklamaya karışmaz");
});

test("vpux21 G2/GX2.1: AI beyanı sabit değil — kp1 tuval sahnelerinde aiUretim false (SmcAvPlatform.aiUretimMi); üretken kaynakta true; yardımcı yoksa/hata verirse true", () => {
  assert.equal(A.yayinGirdi({ proje: {}, sahneler: KP1_SAHNE }, "x", DISA_H, PLAT_H, false).aiUretim, false);
  assert.equal(A.yayinGirdi({ proje: {} }, "x", DISA_H, PLAT_H, false).aiUretim, false, "sahnesiz");
  const sahte = { aiUretimMi: p => p.sahneler.some(s => s.uretim === "fal") };
  assert.equal(A.yayinGirdi({ sahneler: [{ ...KP1_SAHNE[0], uretim: "fal" }] }, "x", DISA_H, sahte, false).aiUretim, true, "üretken adım beyan edilir");
  assert.equal(A.yayinGirdi({ sahneler: KP1_SAHNE }, "x", DISA_H, null, false).aiUretim, true, "yardımcı yok: güvenli taraf");
  assert.equal(A.yayinGirdi({ sahneler: KP1_SAHNE }, "x", DISA_H, { aiUretimMi() { throw new Error("x"); } }, false).aiUretim, true, "hata: güvenli taraf");
  assert.equal(A.yayinGirdi({ sahneler: KP1_SAHNE }, "x", DISA_H, { aiUretimMi: () => "evet" }, false).aiUretim, false, "yalnız true beyan sayılır");
});

test("vpux21 GX1.5: dışa aktarım ölçüsü SmcAvDisa.varsayilanKalite kuralıyla — masaüstü 1080×1920 (~8 Mbps), iOS ve düşük bellekte 720×1280; yardımcı yoksa 720", () => {
  assert.deepEqual({ ...A.disaOlcu(DISA_H, MAC, 30) }, { w: 1080, h: 1920, fps: 30, bit: 8e6 });
  assert.deepEqual({ ...A.disaOlcu(DISA_H, IPHONE, 30) }, { w: 720, h: 1280, fps: 30, bit: 4e6 });
  assert.equal(A.disaOlcu(DISA_H, { ...MAC, maxTouchPoints: 5 }, 30).w, 720, "iPadOS (MacIntel + dokunma)");
  assert.equal(A.disaOlcu(DISA_H, { ...MAC, deviceMemory: 4 }, 61).w, 720, "düşük bellek + 60 sn üstü");
  assert.equal(A.disaOlcu(DISA_H, { ...MAC, deviceMemory: 4 }, 30).w, 720, "düşük bellek: kısa filmde de 720 (1080 kodlama + 1080 kapak birlikte)");
  assert.equal(A.disaOlcu(DISA_H, { ...MAC, deviceMemory: 8 }, 30).w, 1080, "8 GB: 1080");
  assert.equal(A.disaOlcu({ ios: DISA_H.ios, varsayilanKalite: DISA_H.varsayilanKalite }, MAC, 30).w, 720, "dusukBellek yok: güvenli taraf 720");
  assert.equal(A.disaOlcu(null, MAC, 30).w, 720, "yardımcı yok: bugünkü 720");
  assert.equal(A.disaOlcu({ varsayilanKalite() { throw new Error("x"); } }, MAC, 30).w, 720, "hata: 720");
});

/* tam akış: gerçek SmcAvDisa + SmcAvPlatform, sahte WebCodecs (configure ölçüsü kaydı), toBlob'lu tuval (kapak), indirme adı kaydı */
function vpux21Ortam({ nav = MAC, destek = null, toBlob = true } = {}) {
  return (w, D) => {
    ax9Ortam({ webcodecs: true })(w, D);
    D.cfg = []; D.indirAd = []; D.kapakIstek = [];
    w.navigator = nav; w.SmcAvDisa = DISA_H; w.SmcAvPlatform = PLAT_H;
    w.VideoEncoder = class {
      static async isConfigSupported(c) { return { supported: destek ? destek(c) : true }; }
      constructor() { this.encodeQueueSize = 0; } configure(c) { D.cfg.push(c); } encode() {} async flush() {} close() { D.veKapat++; }
    };
    const ce = w.document.createElement;
    w.document.createElement = t => {
      const n = ce(t);
      if (t === "a") n.click = () => { if (n.download) { D.indirme++; D.indirAd.push(n.download); } };
      if (t === "canvas" && toBlob) n.toBlob = (cb, tur, q) => { D.kapakIstek.push({ w: n.width, h: n.height, tur, q }); cb(new Blob(["j"], { type: tur })); };
      return n;
    };
  };
}
const VP21 = { ...SONUC, proje: { baslik: "Kahve mi, çay mı?", aciklama: "Sabah hangisi? Yorumda yaz.", etiketler: ["kahve", "çay"] }, sahneler: KP1_SAHNE.map(s => ({ ...s, sure: 0.1 })) };

test("vpux21 U7.1/G1/G2/GX1.4/GX1.5: Paylaş kartı doğru girdiyle — açıklama + etiketler, aiUretim false, JPEG kapak, 1080×1920 MP4; kart sonuç kartının tam genişlik satırında (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: vpux21Ortam() });
    D.olay("son", VP21);
    const kutu = sinifli(D.panel, "avp-sonuc")[0], yayin = sinifli(D.panel, "avp-yayin")[0], izg = sinifli(kutu, "avp-sonuc-izgara")[0];
    assert.ok(yayin.className.includes("av-yy-kart"), "AI Video kart görünümü " + lang);
    assert.equal(sinifli(sinifli(D.panel, "avp-sonuc-sag")[0], "avp-yayin").length, 0, "sağ sütunda değil " + lang);
    const sira = kutu.children;
    assert.equal(sira.indexOf(yayin), sira.indexOf(izg) + 1, "ızgaranın hemen altında " + lang);
    assert.equal(sira[sira.length - 1], yayin, "vpux29: kartın son satırı (Ayrıntılar sağ sütunda) " + lang);
    assert.equal(sinifli(sinifli(D.panel, "avp-sonuc-sag")[0], "avp-ayrinti").length, 1, lang);
    await urlSay(D, async () => {
      parca(D).pay.click();
      await bekleKos(() => D.yayinAc.length === 1);
      const o = D.yayinAc[0];
      assert.equal(o.caption, "Sabah hangisi? Yorumda yaz.\n\n#kahve #çay", lang);
      assert.equal(o.baslik, "Kahve mi, çay mı?");
      assert.equal(o.aiUretim, false, "tuval çizimi gerçekçi AI görüntü değil " + lang);
      assert.equal(o.aiEtiketi, true, "hesap tercihi aynı " + lang);
      assert.ok(o.kapak instanceof Blob && o.kapak.type === "image/jpeg", "kapak JPEG " + lang);
      assert.deepEqual(D.kapakIstek, [{ w: 1080, h: 1920, tur: "image/jpeg", q: 0.9 }], lang);
      assert.equal(D.cfg.length, 1); assert.equal(D.cfg[0].width, 1080); assert.equal(D.cfg[0].height, 1920); assert.equal(D.cfg[0].bitrate, 8e6);
      assert.equal(o.kok, yayin); assert.equal(D.odak, D.kartBaslik, "odak kart başlığında " + lang);
      assert.equal(D.indirme, 0);
      parca(D).ind.click();
      assert.deepEqual(D.indirAd, ["kahve-mi-cay-mi-viral-pro.mp4"], "indirilen dosyanın adı başlıktan " + lang);
      assert.equal(parca(D).ind.textContent, M.indir);
    });
  }
});

test("vpux21 GX1.5/GX1.4: iOS'ta 720×1280; kodlayıcı 1080'i desteklemezse 720 (yedek kayda düşmez); toBlob yoksa kapaksız kart; yardımcılar yoksa bugünkü girdi", async () => {
  const D1 = canliDom("tr", { ek: vpux21Ortam({ nav: IPHONE }) });
  D1.olay("son", VP21); parca(D1).pay.click();
  await bekleKos(() => D1.yayinAc.length === 1);
  assert.deepEqual([D1.cfg[0].width, D1.cfg[0].height, D1.cfg[0].bitrate], [720, 1280, 4e6]);
  const D2 = canliDom("tr", { ek: vpux21Ortam({ destek: c => c.width <= 720, toBlob: false }) });
  D2.olay("son", VP21); parca(D2).pay.click();
  await bekleKos(() => D2.yayinAc.length === 1);
  assert.deepEqual([D2.cfg[0].width, D2.cfg[0].height], [720, 1280]); assert.equal(D2.mr, 0, "MediaRecorder'a düşmedi");
  assert.equal(D2.yayinAc[0].kapak, null, "kapaksız");
  const D3 = canliDom("en", { ek: (w, D) => { vpux21Ortam()(w, D); delete w.SmcAvDisa; delete w.SmcAvPlatform; } });
  D3.olay("son", VP21); parca(D3).pay.click();
  await bekleKos(() => D3.yayinAc.length === 1);
  assert.equal(D3.yayinAc[0].caption, "Kahve mi, çay mı?"); assert.equal(D3.yayinAc[0].aiUretim, true); assert.equal(D3.cfg[0].width, 720);
});

test("vpux21 GX1.4: kapak hazırlanırken basılan İptal de hazırlığı durdurur; kart açılmaz, indirme yok", async () => {
  let birak = null;
  const D = canliDom("tr", { ek: (w, X) => { vpux21Ortam()(w, X); const ce = w.document.createElement; w.document.createElement = t => { const n = ce(t); if (t === "canvas" && n.toBlob) { const tb = n.toBlob; n.toBlob = (cb, a, b) => { birak = () => tb(cb, a, b); }; } return n; }; } });
  D.olay("son", VP21);
  const P = parca(D);
  P.pay.click();
  await bekleKos(() => birak !== null);
  P.ip.click();
  await bekleKos(() => P.ip.hidden === true);
  birak();
  await tik(); await tik();
  assert.equal(D.yayinAc.length, 0); assert.equal(D.indirme, 0);
  await bekleKos(() => sinifli(D.panel, "avp-disa")[0].textContent === A.METIN.tr.disaIptalNot, 500);
  assert.equal(sinifli(D.panel, "avp-disa")[0].textContent, A.METIN.tr.disaIptalNot, "iptal notu");
  assert.equal(P.pay.textContent, A.METIN.tr.paylas);
});

test("vpux21 GX1.4: kapak karesi 3 sn içinde hazır olmazsa (host takıldı) kart kapaksız açılır; hazırlık %100'de asılı kalmaz", async () => {
  const D = canliDom("tr", { ek: (w, X) => { vpux21Ortam()(w, X); const ce = w.document.createElement; w.document.createElement = t => { const n = ce(t); if (t === "canvas" && n.toBlob) n.toBlob = () => {}; return n; }; } });
  D.olay("son", VP21);
  const P = parca(D);
  P.pay.click();
  assert.ok(await bekleKos(() => D.yayinAc.length === 1, 5000), "süre dolunca kart açıldı");
  assert.equal(D.yayinAc[0].kapak, null, "kapaksız");
  assert.equal(P.ip.hidden, true); assert.equal(P.pay.textContent, A.METIN.tr.paylas);
});

test("vpux21 CSS (p24): kart AI Video görünümünde; iç içe gölge/amber üst çizgi yok; gönder düğmesi çizgili (amber yalnız İndir); forced-colors çerçeve; sayısal z-index/satır içi stil yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux21 (p24)");
  assert.ok(i > 0, "vpux21 bölümü");
  const b = css.slice(i);
  assert.ok(b.includes(".avp-yayin.av-yy-kart>.kr-yayin{border-top-width:1px;border-top-color:var(--line);box-shadow:none}"));
  assert.ok(b.includes('.avp-yayin.av-yy-kart>.kr-yayin .btn.kr-yy-gonder:not(:disabled):not([aria-disabled="true"]){background:transparent;border-color:var(--line);color:var(--ink)}'));
  assert.ok(b.includes("@media (forced-colors:active){.avp-yayin.av-yy-kart>.kr-yayin{border-color:CanvasText}}"));
  assert.ok(b.includes(".avp-yayin.av-yy-kart>.kr-yayin .kr-yy-rozet{background:var(--sunken);color:var(--ink)}"), "adım dairesi nötr (tek amber)");
  assert.ok(!/z-index|!important|url\(|accent/.test(b.replace(/\/\*[^]*?\*\//g, "")));
  assert.ok(oku("assets/aivideo.css").includes(".av-yy-kart:empty,.av-yy-kuyruk[hidden]{display:none}"), "boş kart görünmez (aivideo.css)");
  const kapi = oku("assets/aivideo-vp-kapi.js");
  assert.ok(kapi.includes("VC = 'p59', VA = 'p83'"));
  for (const h of ["ai-video.html", "en/ai-video.html"]) assert.ok(oku(h).includes('<script src="/assets/aivideo-vp-kapi.js?v=p110" defer></script>'), h);
});

// ---- vpux23 (Y4 / B2.1 / B2.2): denetim taslağı güvenli ekran + taslakta ücretsiz deneme ----
const DNT = (ek = {}) => ({ durum: "taslak", taslak_neden: "denetim", is_id: "is-1", deneme_hak: 1, sahneler: [], proje: { bicim: "sohbet" },
  denetim_kodlari: ["baglanti", "etiket", "kod", "secenek_sayisi"], tur: 0, tur_max: 4, puan: null, esik: 8, ...ek });
const tekrarYakala = (w, d) => {
  d.tekrarlar = [];
  const o = w.SmcAvProSurucu.olustur;
  w.SmcAvProSurucu = { ...w.SmcAvProSurucu, olustur: x => ({ ...o(x), tekrar: id => { d.tekrarlar.push(id); return new Promise(() => {}); } }) };
  w.CustomEvent = function (type) { this.type = type; };
  d.hazirOlay = [];
  w.document.dispatchEvent = e => { d.hazirOlay.push(e.type); return true; };
};

test("vpux23 Y4/B2.1: denetim taslağında video kartı yok (önizleme, İndir, Paylaş, puan, Yeni Pro video yok); uyarı kutusu + ilk 2 ihlal + Kod: VP-DNT (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT());
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 0, "video kartı kurulmaz " + lang);
    assert.equal(bul(D.panel, x => x.tag === "canvas").length, 0, "önizleme tuvali yok " + lang);
    for (const x of [M.indir, M.paylas, M.oynat, M.yeni, M.gelistir]) assert.equal(dugmeX(D.panel, x).length, 0, `${lang} ${x}`);
    assert.equal(sinifli(D.panel, "avp-yildiz").length + sinifli(D.panel, "avp-geri").length + sinifli(D.panel, "avp-ayrinti").length, 0, "puan/Ayrıntılar yok " + lang);
    const k = sinifli(D.panel, "avp-dnt");
    assert.equal(k.length, 1, lang);
    assert.ok(["ck-uyari", "ck-uyari--uyari", "avp-uyari"].every(c => cocukSinif(k[0], c)), "kit uyarı tonu " + lang);
    assert.equal(k[0].attrs["data-kod"], "denetim");
    const g = sinifli(k[0], "ck-uyari__govde")[0];
    assert.equal(bul(k[0], x => x.attrs.role).length, 0, "kutu rolsüz (inceleme 5): liste yalnız canlı bölgeden bir kez " + lang);
    assert.equal(sinifli(g, "ck-uyari__baslik")[0].textContent, M.dntBaslik);
    const li = bul(g, x => x.tag === "li").map(x => x.textContent);
    assert.deepEqual(li, [M.dnt_baglanti, M.dnt_karakter], "ilk 2 farklı cümle (etiket/kod aynı cümle) " + lang);
    assert.equal(bul(g, x => x.tag === "ul")[0].className, "ck-uyari__metin avp-dnt-liste");
    const kod = sinifli(k[0], "ck-durum__kod");
    assert.equal(kod.length, 1);
    assert.equal(kod[0].textContent, M.kod.replace("{k}", "VP-DNT"));
    assert.equal(sinifli(g, "ck-durum__kod").length, 0, "kod satırı duyuru dışında " + lang);
    assert.equal(k[0].children.at(-1), kod[0], "kod satırı düğmelerin altında " + lang);
    assert.equal(sinifli(g, "avp-durum-ek").length, 0, "hak varken 'hak bitti' satırı yok " + lang);
    // eylemler: birincil Ücretsiz yeniden dene, ikincil Biçimi değiştir; sayfada tek birincil
    const ey = sinifli(k[0], "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.bicimDegistir]);
    assert.ok(ey[0].className.includes("btn-ana") && "data-birincil" in ey[0].attrs, lang);
    assert.ok(ey[1].className.includes("btn-cizgi") && !("data-birincil" in ey[1].attrs), lang);
    assert.equal(birincilX(D.panel).length, 1);
    assert.equal(D.odak, sinifli(g, "ck-uyari__baslik")[0], "odak kutu başlığında " + lang);
    assert.deepEqual(D.hazirOlay, [], "'Hazır' olayı gitmez " + lang);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, M.dnt_baglanti + " " + M.dnt_karakter, "gövde bir kez duyurulur " + lang);
    assert.equal(/denetim|VP-DNT|baglanti|secenek_sayisi/.test(gorunurMetin(D.panel).filter(x => x !== M.kod.replace("{k}", "VP-DNT")).join(" ")), false, "ham kod görünmez " + lang);
    ey[0].click();
    assert.deepEqual(D.tekrarlar, ["is-1"], "ücretsiz deneme aynı işle " + lang);
    assert.equal(sinifli(D.panel, "avp-bekle").length, 1, "bekleme ekranı " + lang);
  }
});

test("vpux23: hak yoksa birincil 'Biçimi değiştir' + hak bitti satırı; kod gelmezse ya da tanınmazsa tek genel cümle (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const [ek, liste] of [[{ deneme_hak: 2, denetim_kodlari: undefined }, [M.dntGenel]], [{ deneme_hak: 0, denetim_kodlari: ["uydurma", "zzz"] }, [M.dntGenel]],
      [{ deneme_hak: 0, denetim_kodlari: ["uydurma", "kapanis_cta", "sonraki_video_cta"] }, [M.dnt_kapanis, M.dnt_sonraki]],
      // inceleme 2: şema düzeyi kodlar (enum, renk) önce gelse de somut biçim nedenleri düşmez
      [{ deneme_hak: 0, denetim_kodlari: ["enum", "renk", "kapak_baslik", "kapanis_cta"] }, [M.dnt_kapak_baslik, M.dnt_kapanis]],
      [{ deneme_hak: 0, denetim_kodlari: ["enum", "renk", "kapak_baslik"] }, [M.dnt_kapak_baslik]]]) {
      const D = canliDom(lang);
      D.olay("son", DNT(ek));
      const k = sinifli(D.panel, "avp-dnt")[0];
      assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), liste, lang);
      assert.equal(sinifli(k, "avp-durum-ek")[0].textContent, M.hakYok);
      const ey = sinifli(k, "ck-uyari__eylem")[0].children;
      assert.deepEqual(ey.map(b => b.textContent), [M.bicimDegistir]);
      assert.ok(ey[0].className.includes("btn-ana") && "data-birincil" in ey[0].attrs);
      assert.equal(birincilX(D.panel).length, 1);
    }
  }
});

test("vpux23 denetimMetinleri: her tablo kodu TR/EN dolu; aynı cümle bir kez; en çok 2; tabloda olmayan → genel; denetimMi yalnız taslak + denetim", () => {
  for (const dil of ["tr", "en"]) {
    const M = A.METIN[dil];
    for (const [kod, a] of Object.entries(A.DENETIM_KOD)) assert.ok(typeof M[a] === "string" && M[a].trim() && !/'/.test(M[a]), `${dil} ${kod}`);
    assert.deepEqual(A.denetimMetinleri(["kod", "etiket", "kontrol"], M), [M.dnt_karakter]);
    assert.deepEqual(A.denetimMetinleri(["test_sure", "cevap_yok", "burc_isaret"], M), [M.dnt_test_sure, M.dnt_cevap]);
    assert.deepEqual(A.denetimMetinleri(null, M), [M.dntGenel]);
    assert.deepEqual(A.denetimMetinleri([7, "__proto__", "toString"], M), [M.dntGenel]);
    assert.deepEqual(A.denetimMetinleri(["aralik", "bos", "baglanti", "surum", "uzun"], M), [M.dnt_baglanti, M.dnt_uzun], "genel cümle somut nedeni kapmaz");
  }
  // sunucunun biçim kuralı kodlarının hepsi tabloda (yeni biçim eklenince insan dili de eklenir)
  const sema = readFileSync(new URL("./aivideo-pro-sema.js", import.meta.url), "utf8");
  const bicimKodlari = [...sema.slice(sema.indexOf("function bicimKurallari")).matchAll(/kod: "([a-z_]+)"/g)].map(m => m[1]);
  assert.ok(bicimKodlari.length >= 10);
  for (const k of bicimKodlari) assert.ok(k in A.DENETIM_KOD, k);
  assert.equal(A.KOD.denetim, "VP-DNT");
  assert.equal(A.denetimMi({ durum: "taslak", taslak_neden: "denetim" }), true);
  for (const r of [{ durum: "bitti", taslak_neden: "denetim" }, { durum: "taslak", taslak_neden: "tur" }, null]) assert.equal(A.denetimMi(r), false);
});

test("vpux23 → vpux26 N3.2: 'Biçimi değiştir' forma döner — istem korunur, biçim Otomatik'e alınır, biçim satırı açık, odak seçili kartta, rolsüz bilgi kutusu, saklı iş silinir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { bekleyen: false });
    radyoSec(D, "sohbet");
    gonderForm(D, "Müşteriyle komik bir yazışma");
    assert.equal(D.baslat.length, 1);
    assert.equal(D.baslat[0].bicim, "sohbet");
    D.olay("son", DNT());
    const t0 = D.temizle;
    dugmeX(D.panel, M.bicimDegistir)[0].click();
    assert.equal(D.temizle, t0 + 1, "saklı iş kaydı silinir " + lang);
    const fm = sinifli(D.panel, "avp-form")[0];
    assert.ok(fm, "form " + lang);
    assert.equal(bul(fm, x => x.tag === "textarea")[0].value, "Müşteriyle komik bir yazışma", "istem korunur " + lang);
    const r = bul(sinifli(D.panel, "avp-bicim")[0], x => x.tag === "input" && x.checked)[0];
    assert.equal(r.value, "oto", "N3.2: kurala uymayan biçim seçili gelmez, Otomatik " + lang);
    const bd = sinifli(fm, "avp-bicim-ac")[0];
    assert.equal(bd.open, true, "biçim satırı açık (odaklanan kart görünür) " + lang);
    assert.equal(sinifli(bd, "st-ozet")[0].textContent, M.bicimOtoKisa);
    assert.equal(D.odak, r, "odak seçili kartta " + lang);
    const b = sinifli(fm, "ck-uyari")[0];
    assert.ok(b && !cocukSinif(b, "ck-uyari--uyari"), "nötr bilgi kutusu " + lang);
    assert.equal(bul(b, x => x.attrs.role).length, 0, "rolsüz " + lang);
    assert.equal(sinifli(b, "ck-uyari__baslik")[0].textContent, M.dntForm);
    assert.ok(M.dntForm.includes(M.bicimOtoKisa), "bilgi kutusu Otomatik seçimiyle çelişmez (inceleme 1) " + lang);
    assert.equal(sinifli(b, "ck-uyari__metin")[0].textContent, M.dntFormIstem);
    // inceleme 3: kutu biçim satırının hemen üstünde (dar ekranda yapışkan eylem çubuğunun altında kalmaz), tek kutu
    assert.equal(fm.children.indexOf(b) + 1, fm.children.indexOf(bd), "bilgi kutusu biçim satırından hemen önce " + lang);
    assert.equal(sinifli(fm, "ck-uyari").length, 1, lang);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0].textContent, M.dntForm + ". " + M.dntFormIstem);
  }
  // kaldığı yerden açılan denetim taslağı: istem bilinmez, "istemin yerinde" denmez; biçim yine Otomatik
  const M = A.METIN.tr, K = canliDom("tr");
  K.olay("son", DNT({ proje: { bicim: "uydurma" } }));
  dugmeX(K.panel, M.bicimDegistir)[0].click();
  const b = sinifli(sinifli(K.panel, "avp-form")[0], "ck-uyari")[0];
  assert.equal(sinifli(b, "ck-uyari__metin").length, 0);
  assert.equal(bul(sinifli(K.panel, "avp-bicim")[0], x => x.tag === "input" && x.checked)[0].value, "oto");
});

test("vpux23 B2.2: tur/eşik/tavan taslağında hak varsa kutuda ikincil 'Ücretsiz yeniden dene' (amber değil, 'Notunla geliştir'den sonra); vpux214 GX1.3: sormaz, taslak Projeler'de kalır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const neden of ["tur", "esik", "tavan"]) {
      const D = canliDom(lang, { onay: () => true, ek: tekrarYakala });
      sonuc(D, { durum: "taslak", taslak_neden: neden, puan: 6, deneme_hak: 1 });
      const ey = sinifli(sinifli(D.panel, "avp-taslak")[0], "ck-uyari__eylem")[0].children;
      assert.deepEqual(ey.map(b => b.textContent), [M.gelistir, M.tekrar], `${lang} ${neden}`);
      assert.ok(ey[1].className.includes("btn-cizgi") && !("data-birincil" in ey[1].attrs), "ikincil " + lang);
      assert.equal(birincilX(D.panel).length, 1, "tek amber İndir " + lang);
      ey[1].click(); await tik();
      assert.equal(D.sorular.length, 0, "soru yok (taslak sunucuda kalır) " + lang);
      assert.deepEqual(D.tekrarlar, ["is-1"], lang);
      assert.equal(sinifli(D.panel, "avp-bekle").length, 1, lang);
    }
    // hak yok / kullanılmış / hazır sonuç: düğme yok
    for (const ek of [{ durum: "taslak", taslak_neden: "tur", deneme_hak: 0 }, { durum: "taslak", taslak_neden: "esik", deneme_hak: 2 }]) {
      const D = canliDom(lang);
      sonuc(D, ek);
      assert.equal(dugmeX(D.panel, M.tekrar).length, 0, lang);
    }
    const H = canliDom(lang);
    sonuc(H, { deneme_hak: 1 });
    assert.equal(dugmeX(H.panel, M.tekrar).length, 0, "hazır sonuçta yok " + lang);
  }
});

test("vpux23 B2.2 + vpux214: kit diyaloğu yoksa tarayıcı onayı da yok (sormadan başlar); indirilmiş taslakta da sormadan başlar", async () => {
  const M = A.METIN.tr;
  let soru = null;
  const D = canliDom("tr", { ek: (w, d) => { tekrarYakala(w, d); w.confirm = m => { soru = m; return false; }; } });
  sonuc(D, { durum: "taslak", taslak_neden: "tur", deneme_hak: 1 });
  dugmeX(D.panel, M.tekrar)[0].click();
  assert.equal(soru, null);
  assert.deepEqual(D.tekrarlar, ["is-1"]);
  const X = canliDom("tr", { bekleyen: () => "is-1", onay: () => true, ek: (w, d) => { indirOrtam(w, d); tekrarYakala(w, d); } });
  X.M = M;
  X.olay("son", { ...SONUC, durum: "taslak", taslak_neden: "esik", deneme_hak: 1 });
  await indir(X);
  dugmeX(X.panel, M.tekrar)[0].click(); await tik();
  assert.equal(X.sorular.length, 0, "indirildi: sorulmaz");
  assert.deepEqual(X.tekrarlar, ["is-1"]);
});

test("vpux23 CSS (p26): ihlal listesi kit metin ölçüsünde girintili; kod satırı tam satır, ikonun yanındaki metin hizasında; bölüm dosya sonunda, sayısal z-index/satır içi stil yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux23 (p26)");
  assert.ok(i > 0 && i > css.indexOf("/* ---------- vpux21 (p24)"), "bölüm dosya sonunda");
  const b = css.slice(i);
  assert.ok(b.includes(".avp-dnt-liste{margin:0;padding-inline-start:var(--s4)}"));
  assert.ok(b.includes(".avp-uyari>.ck-ikon~.ck-durum__kod{flex-basis:100%;margin-inline-start:calc(var(--ck-s20) + var(--ck-s12))}"));
  assert.ok(b.includes(".avp-dnt-liste+.avp-durum-ek{margin-block-start:var(--s1)}"), "hak bitti satırı listeden ayrık");
  assert.ok(b.includes("@media (max-width:560px){.avp-uyari.avp-taslak>.ck-uyari__eylem>.btn:not(:only-child){flex:1 1 auto}}"), "inceleme 7: iki düğme dar ekranda eşit genişlik");
  assert.ok(!/z-index|!important|url\(|accent/.test(b.replace(/\/\*[^]*?\*\//g, "")));
});

/* ---------- vpux24: hata ve sınır yolları — koda göre başlık, çare eylemleri, kilit kutusu, canlı bölge ---------- */
const v24Hata = (lang, kod, ek, o = {}) => {
  const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod, metin: "Sürücü metni.", ek }), ...o });
  gonderForm(D);
  return tik().then(() => D);
};
const v24Kutu = D => sinifli(D.panel, "ck-durum--hata")[0];
const v24Canli = D => D.panel.children.find(c => c.tag === "p" && c.attrs.role === "status");
const v24Bekle = ms => new Promise(r => setTimeout(r, ms));

test("vpux24 U4.1: başlık koda göre (e-posta, meşgul, ret, geçersiz istem); öteki kodlarda ve not/biçim alanında bugünkü başlık (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const [kod, anahtar] of [["email_unverified", "hbEposta"], ["pro_mesgul", "hbMesgul"], ["refused", "hbRet"], ["bad_input", "hbIstem"]]) {
      const D = await v24Hata(lang, kod, kod === "bad_input" ? { field: "istem" } : undefined);
      const k = v24Kutu(D);
      assert.equal(sinifli(k, "ck-durum__baslik")[0].textContent, M[anahtar], `${lang} ${kod}`);
      assert.notEqual(M[anahtar], M.hataBaslik);
      assert.equal(sinifli(k, "avp-durum-ic")[0].attrs.role, "alert", "role=alert davranışı aynı " + kod);
      assert.equal(D.odak, sinifli(k, "ck-durum__baslik")[0], "odak başlıkta (kullanıcı eylemi sonrası) " + kod);
    }
    for (const [kod, ek] of [["server"], ["ariza"], ["temas"], ["bad_input", { field: "not" }], ["bad_input", { field: "bicim" }]]) {
      const D = await v24Hata(lang, kod, ek);
      assert.equal(sinifli(v24Kutu(D), "ck-durum__baslik")[0].textContent, M.hataBaslik, `${lang} ${kod} ${ek ? ek.field : ""}`);
    }
    const N = await v24Hata(lang, "bad_input", { field: "not" });
    assert.ok(sinifli(v24Kutu(N), "ck-durum__metin")[0].textContent.startsWith(M.notGecersiz), "revize notu geçersiz: metin aynı " + lang);
    assert.equal(dugmeX(v24Kutu(N), M.istemDuzenle).length, 0, "not hatasında İstemi düzenle yok " + lang);
    // inceleme 4: istem dışı alan (biçim/dil/süre/json) hatasında "3–2000 karakter" denmez; istem düzenleme önerilmez
    for (const field of ["bicim", "dil", "sure_sn", "json"]) {
      const Z = await v24Hata(lang, "bad_input", { field });
      assert.equal(sinifli(v24Kutu(Z), "ck-durum__metin")[0].textContent, M.ayarGecersiz, `${lang} ${field}`);
      assert.equal(dugmeX(v24Kutu(Z), M.istemDuzenle).length, 0, field);
    }
  }
  for (const k of ["hbEposta", "hbMesgul", "hbRet", "hbIstem", "hbRetNot", "retNotMetin", "ayarGecersiz", "istemDuzenle", "istemDuruyor", "mesgulSure", "hesabaGit"]) {
    for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil][k] && !A.METIN[dil][k].includes("'"), dil + "." + k);
  }
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("const BASLIK_KOD = { email_unverified: 'hbEposta', pro_mesgul: 'hbMesgul', refused: 'hbRet', bad_input: 'hbIstem' };"));
  assert.ok(AR.includes("hataBaslik: 'Pro video tamamlanamadı'") && AR.includes("hataBaslik: 'The Pro video could not be completed'"), "öteki kodların başlığı aynı");
  assert.ok(AR.includes("if (h && h.kod === 'email_unverified') return M.hbEposta + '. ' + S.hataMetni(h.kod, EN);"), "inceleme 5: geri bildirim alanında e-posta hatası 'önce doğrula' ile");
});

test("vpux24 U4.1: sürücü metni başlığı tekrar etmez (TR/EN) ve e-posta metni AI Video ile eş", () => {
  const brif = oku("assets/aivideo-brif.js");
  for (const [dil, i] of [["tr", 0], ["en", 1]]) {
    const H = SUR.HATA[dil], M = A.METIN[dil];
    for (const [kod, anahtar] of [["email_unverified", "hbEposta"], ["pro_mesgul", "hbMesgul"], ["refused", "hbRet"], ["bad_input", "hbIstem"]]) {
      assert.ok(H[kod] && H[kod].trim(), dil + " " + kod);
      assert.ok(!H[kod].toLocaleLowerCase(dil).includes(M[anahtar].toLocaleLowerCase(dil)), `${dil} ${kod}: başlık metinde tekrar etmez`);
    }
    const av = brif.match(/email_unverified:\['([^']+)','([^']+)'\]/);
    assert.ok(av && av[i + 1].endsWith(H.email_unverified), dil + ": AI Video e-posta cümlesinin ikinci yarısı");
  }
  assert.equal(SUR.HATA.tr.pro_gunluk.includes("00:00"), true, "sınır metinleri aynı");
});

test("vpux24 U4.2 (inceleme 1): meşgulde çare yok — bu tarayıcıda iş kaydı olsa da (kilidi tutan iş kayıtta olamaz) üst sınır cümlesi, amber yok, Forma dön + AI Video'ya geç; Forma dön kaydı silmez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const kayitli of [true, false]) {
      let kayit = null;   // açılışta kayıt yok (yoksa devam açılır); eski işin kaydı meşgul yanıtıyla birlikte duruyor
      const D = await v24Hata(lang, "pro_mesgul", undefined, { bekleyen: () => kayit,
        baslat: () => { if (kayitli) kayit = "is-eski"; return Promise.reject({ kod: "pro_mesgul", metin: "Sürücü metni." }); } });
      const k = v24Kutu(D);
      assert.equal(birincilX(k).length, 0, `çare yok: amber yok ${lang} ${kayitli}`);
      assert.equal(sinifli(k, "ck-durum__metin")[0].textContent, "Sürücü metni. " + M.mesgulSure);
      const ad = bul(k, x => x.tag === "button").map(x => x.textContent);
      assert.deepEqual(ad, [M.geri, M.avGec], lang);
      assert.ok(bul(k, x => x.tag === "button").every(x => x.className.includes("btn-cizgi")));
      assert.equal(D.devam, 0, "eski iş açılmaz " + lang);
      dugmeX(k, M.avGec)[0].click();
      assert.equal(D.sekmeTik, 1, "AI Video sekmesine geçer " + lang);
      dugmeX(k, M.geri)[0].click();
      assert.equal(D.temizle, 0, "Forma dön kaydı silmez (başka sekmede süren işin devam kaydı olabilir) " + lang);
      assert.equal(sinifli(D.panel, "avp-form").length, 1);
    }
  }
  assert.ok(/5/.test(A.METIN.tr.mesgulSure) && /5/.test(A.METIN.en.mesgulSure), "üst sınır (PRO_KILIT_MS 5 dk)");
  assert.equal("sureneDon" in A.METIN.tr || "sureneDon" in A.METIN.en, false, "Süren videoya dön yolu yok");
});

test("vpux24 inceleme 2: revize notu reddedilince başlık nota özel, birincil Sonuca dön; İstemi düzenle ve 'formda duruyor' yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { onay: () => true, revize: () => Promise.reject({ kod: "refused", metin: "Sürücü metni." }) });
    D.olay("son", { ...SONUC, sahneler: [] });
    revNot(D.panel).value = "Daha hızlı olsun";
    dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
    const k = v24Kutu(D);
    assert.equal(sinifli(k, "ck-durum__baslik")[0].textContent, M.hbRetNot, lang);
    assert.equal(sinifli(k, "ck-durum__metin")[0].textContent, M.retNotMetin, lang);
    const b = birincilX(k);
    assert.equal(b.length, 1); assert.equal(b[0].textContent, M.sonucaDon); assert.ok(b[0].className.includes("btn-ana"));
    assert.equal(dugmeX(k, M.istemDuzenle).length, 0, "istem değil not reddedildi " + lang);
    const fd = dugmeX(k, M.geri)[0];
    assert.ok(fd && fd.className.includes("btn-cizgi") && !("data-birincil" in fd.attrs));
    b[0].click();
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "sonuca döner " + lang);
  }
});

test("vpux24 U4.3: e-posta doğrulanmadı → birincil bağlantı 'Ayarlar sayfasına git' (/hesap/ayarlar, EN /en/hesap/settings), ikincil Forma dön (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = await v24Hata(lang, "email_unverified");
    const k = v24Kutu(D);
    const a = bul(k, x => x.tag === "a")[0];
    assert.ok(a, lang);
    assert.equal(a.textContent, M.hesabaGit);
    assert.equal(a.href, lang === "en" ? "/en/hesap/settings" : "/hesap/ayarlar");
    assert.ok(/\bbtn\b/.test(a.className) && a.className.includes("btn-ana") && "data-birincil" in a.attrs, "SMC btn-ana, tek amber " + lang);
    assert.equal(bul(D.panel, x => "data-birincil" in (x.attrs || {})).length, 1);
    assert.equal(bul(sinifli(k, "avp-durum-ic")[0], x => x.tag === "a").length, 0, "bağlantı duyuruya girmez");
    const fd = dugmeX(k, M.geri)[0];
    assert.ok(fd && fd.className.includes("btn-cizgi") && !("data-birincil" in fd.attrs));
    assert.equal(sinifli(k, "ck-durum__kod")[0].textContent, M.kod.replace("{k}", "VP-403"));
  }
});

test("vpux24 U4.4: llm_busy'de 'Yeniden başlat' ikincil (not altında), birincil Forma dön istemi korur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = await v24Hata(lang, "llm_busy", undefined, { ek: w => { w.SmcAvProSurucu.HATA = { tr: { llm_busy: 1 } }; } });
    const k = v24Kutu(D);
    const b = birincilX(k);
    assert.equal(b.length, 1); assert.equal(b[0].textContent, M.geri, lang); assert.ok(b[0].className.includes("btn-ana"));
    const yb = dugmeX(k, M.yenidenBaslat)[0];
    assert.ok(yb && yb.className.includes("btn-cizgi") && !("data-birincil" in yb.attrs), lang);
    const n = sinifli(k, "avp-eylem-not")[0];
    assert.equal(n.textContent, M.yenidenNot, "günlük sayı notu aynen " + lang);
    assert.equal(yb.attrs["aria-describedby"], n.id);
    assert.deepEqual(bul(k, x => x.tag === "button").map(x => x.textContent), [M.geri, M.yenidenBaslat], "birincil önce " + lang);
    b[0].click();
    assert.equal(bul(D.panel, x => x.tag === "textarea")[0].value, "Kahve mi çay mı, iki seçenekli", "istem korunur " + lang);
    assert.equal(D.baslat.length, 1, "Forma dön yeni iş başlatmaz");
    gonderForm(D); await tik();
    dugmeX(v24Kutu(D), M.yenidenBaslat)[0].click(); await tik();
    assert.equal(D.baslat.length, 3, "Yeniden başlat yine çalışır " + lang);
  }
});

test("vpux24 U4.5: ret/geçersiz istemde 'İstemi düzenle' → odak istem alanında, imleç sonda; 'İstemin formda duruyor.' yalnız istem varsa; ret nedeni uydurulmaz (TR/EN)", async () => {
  const secimli = (w, durum) => { const ce = w.document.createElement; w.document.createElement = t => { const n = ce(t); if (t === "textarea") n.setSelectionRange = (a, b) => { durum.secim = [a, b]; }; return n; }; };
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const kod of ["refused", "bad_input"]) {
      const D = await v24Hata(lang, kod, kod === "bad_input" ? { field: "istem" } : undefined, { ek: secimli });
      const k = v24Kutu(D);
      assert.equal(sinifli(k, "ck-durum__metin")[0].textContent, "Sürücü metni. " + M.istemDuruyor, `${lang} ${kod}`);
      const b = birincilX(k);
      assert.equal(b.length, 1); assert.equal(b[0].textContent, M.istemDuzenle);
      assert.equal(dugmeX(k, M.geri).length, 0, "aynı işi gören ikinci düğme yok");
      b[0].click();
      const ta = bul(D.panel, x => x.tag === "textarea")[0];
      assert.equal(D.odak, ta, "odak istem alanında " + kod);
      assert.equal(ta.value, "Kahve mi çay mı, iki seçenekli");
      assert.deepEqual(D.secim, [ta.value.length, ta.value.length], "imleç sonda " + kod);
    }
    // kaldığı yerden süren işte ret: formda istem yok → "Forma dön", cümle yok
    const R = canliDom(lang, { devam: () => Promise.reject({ kod: "refused", metin: "Sürücü metni." }) });
    await tik();
    const k = v24Kutu(R);
    assert.equal(sinifli(k, "ck-durum__metin")[0].textContent, "Sürücü metni.", "istem yokken 'formda duruyor' denmez " + lang);
    assert.equal(birincilX(k)[0].textContent, M.geri);
  }
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(!/gerçek kişi|sağlık|finans|real person|health|finance/i.test(A.METIN.tr.istemDuruyor + A.METIN.en.istemDuruyor + SUR.HATA.tr.refused + SUR.HATA.en.refused), "neden uydurulmaz");
  assert.ok(AR.includes("o.setSelectionRange(n, n)"));
});

test("vpux24 U2.4: günlük sınır kilidinde kutu formun başında (istem alanından önce) + ikincil 'AI Video'ya geç'; başlat pasif, istem açık; tavanda kutu yerinde (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod: "pro_gunluk", metin: "x" }) });
    gonderForm(D); await tik();
    dugmeX(D.panel, M.geri)[0].click();
    const fm = sinifli(D.panel, "avp-form")[0];
    const u = fm.children[0];
    assert.ok(/ck-uyari--uyari/.test(u.className), "kutu formun ilk öğesi " + lang);
    assert.ok(fm.children.findIndex(c => /avp-istem/.test(c.className)) > 0, "istem alanı kutudan sonra");
    assert.equal(sinifli(D.panel, "avp-govde")[0].children[0].className.includes("avp-aciklama"), true, "açıklama satırının hemen altında");
    const av = dugmeX(u, M.avGec)[0];
    assert.ok(av && av.className.includes("btn-cizgi") && !("data-birincil" in av.attrs), "ikincil AI Video'ya geç " + lang);
    assert.equal(bul(fm, x => x.attrs && (x.attrs.role === "status" || x.attrs.role === "alert")).length, 0, "kutu rolsüz");
    const bb = birincilX(fm)[0];
    assert.equal(bb.textContent, M.basla); assert.equal(bb.attrs["aria-disabled"], "true");
    // inceleme 3: gerekçe yalnız başlık + metin; eylem satırı ("AI Video'ya geç") Başlat'ın açıklamasına girmez
    const ids = bb.attrs["aria-describedby"].split(" ");
    assert.deepEqual(ids, [sinifli(u, "ck-uyari__baslik")[0].id, sinifli(u, "ck-uyari__metin")[0].id], lang);
    assert.ok(ids.every(Boolean) && !ids.includes(u.id), lang);
    assert.ok(bul(u, x => ids.includes(x.id)).every(x => x.tag === "p"), "düğme açıklamada yok " + lang);
    assert.equal(bul(D.panel, x => "data-birincil" in (x.attrs || {})).length, 1, "tek amber: başlat");
    assert.equal(bul(fm, x => x.tag === "textarea")[0].disabled, undefined, "istem açık");
    av.click();
    assert.equal(D.sekmeTik, 1);
    const T = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod: "tavan", metin: "x" }) });
    gonderForm(T); await tik();
    dugmeX(T.panel, M.geri)[0].click();
    const ft = sinifli(T.panel, "avp-form")[0];
    const ti = ft.children.findIndex(c => /ck-uyari--uyari/.test(c.className));
    assert.ok(ti > ft.children.findIndex(c => /avp-form-bilgi/.test(c.className)), "tavan bildirisi birincilin üstünde (yerinde) " + lang);
    assert.equal(dugmeX(ft.children[ti], M.avGec).length, 0, "tavanda başlat etkin: ek eylem yok");
  }
});

test("vpux24 U5.6/6: hata, sınır ve sonuç ekranına geçince canlı bölgede eski aşama cümlesi kalmaz; geç duyuru yazılmaz; sınırda gövde tek bölgeden (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const asama = { adim: "yonet", metin: SUR.ADIM[lang].yonet, tur: 0, tur_max: 3 };
    let red = null;
    const yeni = () => canliDom(lang, { devam: () => new Promise((_, r) => { red = r; }) });
    let D = yeni(); await tik();
    D.olay("adim", asama); await v24Bekle(45);
    assert.equal(v24Canli(D).textContent, SUR.ADIM[lang].yonet, "önce aşama duyurulur " + lang);
    D.olay("hata", { kod: "server", metin: "x" });
    assert.equal(v24Canli(D).textContent, "", "hata ekranında boş " + lang);
    await v24Bekle(45);
    assert.equal(v24Canli(D).textContent, "", lang);
    D = yeni(); await tik();
    D.olay("adim", asama);   // 30 ms dolmadan hata: bekleyen duyuru iptal
    D.olay("hata", { kod: "refused", metin: "x" });
    await v24Bekle(45);
    assert.equal(v24Canli(D).textContent, "", "geç duyuru yazılmaz " + lang);
    D = yeni(); await tik();
    D.olay("adim", asama); await v24Bekle(45);
    sonuc(D);
    await v24Bekle(45);
    assert.ok(!v24Canli(D).textContent.includes(SUR.ADIM[lang].yonet), "sonuçta eski aşama yok " + lang);
    D = yeni(); await tik();
    D.olay("adim", asama); await v24Bekle(45);
    red({ kod: "pro_gunluk", metin: "x" }); await tik(); await v24Bekle(45);
    const M = A.METIN[lang];
    assert.ok(v24Canli(D).textContent.startsWith(M.sinirMetin), "sınır gövdesi canlı bölgeden " + lang);
    const u = sinifli(D.panel, "ck-uyari--uyari")[0];
    assert.equal(bul(u, x => x.attrs && (x.attrs.role === "status" || x.attrs.role === "alert")).length, 0, "kutu rolsüz: aynı metin iki bölgeden okunmaz " + lang);
  }
  assert.ok(oku("assets/aivideo-pro-arayuz.js").includes("govde.textContent = ''; G = {};\n      sustur();"), "temizle() canlı bölgeyi boşaltır");
});

// ---- vpux26: biçim ve süre açılır satırları (U2.2/U2.3/B1.4/B1.7/N1.1), bicim_izinsiz insan dili ----
const SURE4 = [15, 30, 45, 60];
const v26 = (lang, ek) => canliDom(lang, { bekleyen: false, bilgi: { sure_sn: SURE4, ...(ek || {}) } });
const sureRadyo = D => bul(sinifli(D.panel, "avp-sure-sec")[0], x => x.tag === "input");
const sureSec = (D, n) => { const r = sureRadyo(D).find(x => x.value === String(n)); const ev = { iptal: false, preventDefault() { ev.iptal = true; } }; for (const fn of r._d.click || []) fn(ev); if (!ev.iptal) { sureRadyo(D).forEach(x => { x.checked = x === r; }); for (const fn of r._d.change || []) fn({}); } return ev.iptal; };
const canliMetin = D => bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0].textContent;
const secili = (D, s) => bul(sinifli(D.panel, s)[0], x => x.tag === "input" && x.checked).map(x => x.value);

test("vpux26 yardımcılar: izinli süre = istemci BICIMLER.sure = sunucu PRO_BICIM_BILGI.sure; Otomatik/bilinmeyen/üst verisiz hepsi; en yakın süre; gerekçe; başlangıç biçimi", () => {
  for (const b of PRO_BICIM) {
    const u = PRO_BICIM_BILGI.find(x => x.id === b);
    assert.deepEqual(A.izinliSure(b, [...PRO_SURE_SN], PRO_CEKIRDEK), [...u.sure], b);
  }
  assert.deepEqual(A.izinliSure("oto", SURE4, PRO_CEKIRDEK), SURE4, "Otomatik: hepsi (sunucu izinli listeyi süreye göre süzer)");
  assert.deepEqual(A.izinliSure("yok", SURE4, PRO_CEKIRDEK), SURE4);
  assert.deepEqual(A.izinliSure("test", SURE4, null), SURE4, "üst verisiz çekirdek: kilit yok");
  assert.deepEqual(A.izinliSure("test", SURE4, { bicimBilgi: () => { throw new Error("x"); } }), SURE4);
  assert.deepEqual(A.izinliSure("test", [60], PRO_CEKIRDEK), [60], "kesişim boşsa sunucu listesi (seçim kilitlenmez)");
  assert.deepEqual(A.izinliSure("test", [15, 30], PRO_CEKIRDEK), [15, 30]);
  assert.equal(A.enYakin(60, [15, 30, 45]), 45); assert.equal(A.enYakin(15, [30, 45, 60]), 30);
  assert.equal(A.enYakin(30, [15, 45]), 15, "eşitlikte kısa olan"); assert.equal(A.enYakin(30, []), 30);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.equal(A.sureNedeni([15, 30, 45], SURE4, M), M.sureEnCok.replace("{n}", "45"), lang);
    assert.equal(A.sureNedeni([30, 45, 60], SURE4, M), M.sureEnAz.replace("{n}", "30"), lang);
    assert.equal(A.sureNedeni([30, 45], SURE4, M), M.sureArasi.replace("{a}", "30").replace("{b}", "45"), lang);
    assert.equal(A.sureNedeni(SURE4, SURE4, M), "", lang);
  }
  assert.equal(A.METIN.tr.sureEnCok.replace("{n}", "45"), "Bu biçim en çok 45 sn.", "plan metni aynen");
  assert.equal(A.baslangicBicim(null, [...PRO_BICIM]), "oto"); assert.equal(A.baslangicBicim("sohbet", [...PRO_BICIM]), "sohbet");
  assert.equal(A.baslangicBicim("burc_izgara", ["ikili_sec", "sohbet"]), "oto", "listede yoksa Otomatik"); assert.equal(A.baslangicBicim("oto", []), "oto");
  assert.equal(A.OTO, "oto");
});

test("vpux26 U2.2/N1.1: 'Biçim · Otomatik ›' details.st-acilir (kapalı), kart listesi: Otomatik (önerilen) ilk ve varsayılan, kartta ad + yardım + izinli süre; gönderimde bicim 'oto' (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang), fm = formu(D);
    const sira = fm.children.map(n => ["avp-istem", "avp-ornek-cipler", "avp-niyet", "avp-bicim-ac", "avp-bicim-yardim", "avp-sure-ac", "avp-form-bilgi", "avp-form-maliyet", "av-eylem"].find(c => cocukSinif(n, c)) || n.tag);
    assert.deepEqual(sira, ["avp-istem", "avp-ornek-cipler", "avp-niyet", "avp-bicim-ac", "avp-bicim-yardim", "avp-sure-ac", "avp-form-bilgi", "avp-form-maliyet", "av-eylem"], "istem → Dene çipleri → (gizli) niyet kutusu → Biçim › → Süre › → bilgi → maliyet → başlat " + lang);
    const bd = sinifli(fm, "avp-bicim-ac")[0];
    assert.equal(bd.tag, "details"); assert.ok(cocukSinif(bd, "st-acilir") && cocukSinif(bd, "avp-secim"));
    assert.equal(!!bd.open, false, "varsayılanlar dolu, satır kapalı " + lang);
    const sm = bd.children[0];
    assert.equal(sm.tag, "summary");
    assert.equal(sinifli(sm, "avp-secim-ad")[0].textContent, M.bicim);
    assert.equal(sinifli(sm, "st-ozet")[0].textContent, M.bicimOtoKisa, "özet: Otomatik " + lang);
    const fs = sinifli(bd, "avp-bicim")[0];
    assert.equal(fs.tag, "fieldset");
    assert.equal(fs.children[0].tag, "legend"); assert.ok(cocukSinif(fs.children[0], "sr"), "legend ekran okuyucuda (özet görünür ad)");
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "Otomatik varsayılan " + lang);
    const radyo = bul(fs, x => x.tag === "input");
    assert.equal(new Set(radyo.map(r => r.name)).size, 1, "tek radyo grubu (oklar listede gezer) " + lang);
    const kartlar = sinifli(fs, "avp-secenek");
    assert.equal(kartlar.length, PRO_BICIM.length + 1);
    const SURE = { oto: "15–60", konu: "15–60", ikili_sec: "15–60", sohbet: "15–60", burc_izgara: "30–60", ilk_ne_gordun: "15–60", test: "15–45" };
    for (const k of kartlar) {
      assert.equal(k.tag, "label", "kart tıklanır alan " + lang);
      const r = k.children[0], adK = sinifli(k, "avp-secenek-ad")[0], roz = sinifli(k, "avp-beta")[0], ad = roz ? adK.children[0] : adK, yd = sinifli(k, "avp-secenek-yardim")[0], su = sinifli(k, "avp-secenek-sure")[0];
      assert.equal(r.tag, "input"); assert.equal(r.type, "radio");
      assert.equal(r.attrs["aria-labelledby"], ad.id, "ad yalnız ad " + r.value);
      assert.equal(r.attrs["aria-describedby"], (roz ? roz.id + " " : "") + yd.id + " " + su.id, "(rozet) + yardım + süre açıklama " + r.value);
      assert.equal(yd.textContent, r.value === "oto" ? M.y_oto : M["y_" + r.value]);
      assert.equal(su.textContent, M.sureAralik.replace("{a}", SURE[r.value].split("–")[0]).replace("{b}", SURE[r.value].split("–")[1]), "izinli süre " + r.value + " " + lang);
    }
    assert.equal(sinifli(kartlar[0], "avp-secenek-ad")[0].textContent, M.bicimOto, "ilk kart Otomatik (önerilen) " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek amber " + lang);
    gonderForm(D);
    assert.equal(D.baslat[0].bicim, "oto", "gönderimde bicim 'oto' " + lang);
    assert.equal(D.baslat[0].sure_sn, 30, "süre varsayılanı 30 " + lang);
  }
  assert.equal(A.METIN.tr.y_oto, "Konuna en uygun biçimi biz seçeriz; hangisini seçtiğimizi plan hazır olunca görürsün.");   // vpux28: plan kartı
});

test("vpux26 B1.4: seçili beta biçim özette rozetle bir kez; hazır biçim ve Otomatik rozetsiz; seçim özeti ve yardımı günceller (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang), oz = sinifli(sinifli(D.panel, "avp-bicim-ac")[0].children[0], "st-ozet")[0];
    radyoSec(D, "burc_izgara");
    assert.equal(oz.textContent, M.b_burc_izgara + M.beta, lang);
    assert.equal(sinifli(oz, "avp-beta").length, 1);
    radyoSec(D, "sohbet");
    assert.equal(oz.textContent, M.b_sohbet); assert.equal(sinifli(oz, "avp-beta").length, 0);
    radyoSec(D, "oto");
    assert.equal(oz.textContent, M.bicimOtoKisa);
    gonderForm(D);
    assert.equal(D.baslat[0].bicim, "oto");
  }
});

test("vpux26 U2.3/B1.2: 'Süre · 30 sn ›' satırı; biçimin izinli olmadığı süre aria-disabled + gerekçe, seçilemez; uymayan seçim en yakına geçer, tek duyuru (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang), fm = formu(D);
    const sd = sinifli(fm, "avp-sure-ac")[0], soz = sinifli(sd.children[0], "st-ozet")[0], neden = sinifli(sd, "avp-sure-neden")[0];
    assert.equal(sd.tag, "details"); assert.equal(!!sd.open, false);
    assert.equal(sinifli(sd.children[0], "avp-secim-ad")[0].textContent, M.sure);
    assert.equal(soz.textContent, M.ozetSure.replace("{n}", "30"));
    assert.equal(neden.hidden, true, "Otomatik'te kısıt yok " + lang);
    assert.equal(sureRadyo(D).filter(r => r.attrs["aria-disabled"]).length, 0);
    assert.equal(sureSec(D, 60), false);
    assert.equal(soz.textContent, M.ozetSure.replace("{n}", "60"));
    radyoSec(D, "test");   // 60 → 45
    const dis = sureRadyo(D).filter(r => r.attrs["aria-disabled"] === "true").map(r => r.value);
    assert.deepEqual(dis, ["60"], "mum seç testinde 60 pasif " + lang);
    assert.equal(sureRadyo(D).find(r => r.value === "60").attrs["aria-describedby"], neden.id, "gerekçe pasif seçeneğe bağlı");
    assert.equal(neden.hidden, false); assert.equal(neden.textContent, M.sureEnCok.replace("{n}", "45"));
    assert.deepEqual(secili(D, "avp-sure-sec"), ["45"], "en yakına geçti " + lang);
    assert.equal(soz.textContent, M.ozetSure.replace("{n}", "45"));
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canliMetin(D), M.sureCekildi.replace("{n}", "45") + " " + M.sureEnCok.replace("{n}", "45"), "tek duyuru " + lang);
    assert.equal(sureSec(D, 60), true, "pasif seçenek tıklanınca seçim iptal " + lang);
    assert.deepEqual(secili(D, "avp-sure-sec"), ["45"]);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canliMetin(D), M.sureCekildi.replace("{n}", "45") + " " + M.sureEnCok.replace("{n}", "45"), "pasif tıkta yeni duyuru yok (gerekçe describedby'dan okunur) " + lang);
    gonderForm(D);
    assert.deepEqual([D.baslat[0].bicim, D.baslat[0].sure_sn], ["test", 45], lang);
    // burç: 15 → 30, en az; sohbet'e dönünce kısıt kalkar, seçim yerinde kalır
    const E = v26(lang);
    sureSec(E, 15); radyoSec(E, "burc_izgara");
    assert.deepEqual(secili(E, "avp-sure-sec"), ["30"]);
    assert.equal(sinifli(E.panel, "avp-sure-neden")[0].textContent, M.sureEnAz.replace("{n}", "30"));
    radyoSec(E, "sohbet");
    assert.deepEqual(secili(E, "avp-sure-sec"), ["30"], "uyumlu seçim değişmez");
    assert.equal(sinifli(E.panel, "avp-sure-neden")[0].hidden, true);
    assert.equal(sureRadyo(E).filter(r => r.attrs["aria-disabled"]).length, 0);
  }
});

test("vpux26 U2.3: biçim değişince örnek ve süre birlikte değişirse tek duyuru; süre uyumluysa yalnız örnek cümlesi (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    ornekDugme(D).click();
    sureSec(D, 60);
    radyoSec(D, "test");
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canliMetin(D), M.ornekGuncel + " " + M.sureCekildi.replace("{n}", "45") + " " + M.sureEnCok.replace("{n}", "45"), lang);
    assert.equal(bul(D.panel, x => x.tag === "textarea")[0].value, M.ornek_test);
    radyoSec(D, "sohbet");
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canliMetin(D), M.ornekGuncel, lang);
  }
});

test("vpux26 B1.7: son biçim ve süre forma dönüşte (iptal, hata) gelir; 'Yeni Pro video' sıfırlar (Otomatik, 30 sn) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    radyoSec(D, "sohbet"); sureSec(D, 45);
    gonderForm(D);
    D.olay("hata", { kod: "iptal" });
    assert.deepEqual(secili(D, "avp-bicim"), ["sohbet"], "iptal sonrası son biçim " + lang);
    assert.deepEqual(secili(D, "avp-sure-sec"), ["45"]);
    assert.equal(sinifli(sinifli(D.panel, "avp-bicim-ac")[0].children[0], "st-ozet")[0].textContent, M.b_sohbet);
    assert.equal(sinifli(sinifli(D.panel, "avp-sure-ac")[0].children[0], "st-ozet")[0].textContent, M.ozetSure.replace("{n}", "45"));
    // geçici hata → Forma dön: yine son seçimler
    radyoSec(D, "test"); sureSec(D, 30);
    gonderForm(D);
    D.olay("hata", { kod: "llm_fail", metin: "x" });
    dugmeX(D.panel, M.geri)[0].click();
    assert.deepEqual([secili(D, "avp-bicim")[0], secili(D, "avp-sure-sec")[0]], ["test", "30"], lang);
    // sonuç → Yeni Pro video (indirilmemiş, kit yok → tarayıcı onayı yok) → sıfır
    gonderForm(D);
    D.olay("son", { ...SONUC });
    dugmeX(D.panel, M.yeni)[0].click();
    assert.deepEqual([secili(D, "avp-bicim")[0], secili(D, "avp-sure-sec")[0]], ["oto", "30"], "Yeni Pro video sıfırlar " + lang);
    assert.equal(bul(D.panel, x => x.tag === "textarea")[0].value, "");
  }
});

test("vpux26: tek biçimli sunucu listesinde biçim satırı yok, gönderimde 'oto'; süre listesi yoksa süre satırı yok (eski davranış)", () => {
  const D = canliDom("tr", { bekleyen: false, bilgi: { bicim: ["ikili_sec"], sure_sn: [] } });
  assert.equal(sinifli(D.panel, "avp-bicim-ac").length, 0);
  assert.equal(sinifli(D.panel, "avp-sure-ac").length, 0);
  gonderForm(D);
  assert.equal(D.baslat[0].bicim, "oto"); assert.equal("sure_sn" in D.baslat[0], false);
});

test("vpux25 devri: denetim kodu bicim_izinsiz insan diliyle (TR/EN), ham kod görünmez", () => {
  assert.equal(A.DENETIM_KOD.bicim_izinsiz, "dnt_bicim_izinsiz");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.deepEqual(A.denetimMetinleri(["bicim_izinsiz"], M), [M.dnt_bicim_izinsiz], lang);
    assert.ok(!/bicim_izinsiz|oto\b/.test(M.dnt_bicim_izinsiz), lang);
  }
  assert.equal(A.METIN.tr.dnt_bicim_izinsiz, "Otomatik seçim, henüz kullanamadığı bir biçimi seçti.");
});

test("vpux26 CSS (p28): satır özeti 44 px, kart listesi nötr (amber yok), liste açıkken yardım gizli, forced-colors; bölüm dosya sonunda, sayısal z-index/satır içi stil yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux26 (p28)"), j = css.indexOf("/* ---------- vpux28 (p30)");
  assert.ok(i > 0 && i > css.indexOf("/* ---------- vpux23 (p26)") && j > i, "bölüm vpux23'ten sonra, ardından yalnız vpux28 bölümü");
  const b = css.slice(i, j);
  assert.ok(b.includes(".avp-secim>summary{min-height:var(--dokunma);"), "özet 44 px");
  assert.ok(b.includes(".avp-grup-kartlar{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,16rem),1fr))"), "geniş ekranda iki sütun, dar ekranda tek");
  assert.ok(b.includes(".avp-sure-neden[hidden]{display:none}"));
  assert.ok(b.includes("#avp-panel .avp-sure-sec>legend.sr{float:none;width:1px;margin:-1px}"), "ölçüm: .cipler legend{width:100%} .sr legend'ı ezip yatay taşma yapıyordu (F06 tasma 279 px)");
  assert.ok(b.includes(".avp-grup-oto{grid-template-columns:minmax(0,1fr)}"), "Otomatik kartı tek başına tam satır");
  assert.ok(b.includes(".avp-secenek-sure{grid-column:3;grid-row:1;align-self:baseline;white-space:nowrap;"), "inceleme 3: izinli süre ad satırının sağında");
  assert.ok(b.includes(".avp-secenek-yardim{grid-column:2/span 2;grid-row:2;"), "yardım ikinci satırda tam genişlik");
  assert.equal(/tabular-nums/.test(b), false, "inceleme 6: süre etiketi yardımla aynı hizadan başlar");
  assert.ok(/@media \(forced-colors:active\)\{\.avp-secenek\{border-color:CanvasText\}/.test(b));
  assert.ok(!/z-index|!important|url\(|accent/.test(b.replace(/\/\*[^]*?\*\//g, "")));
  assert.equal(/\.avp-sure\{/.test(b), false, "bekleme ekranının .avp-sure satırına dokunulmaz (form alanı .avp-sure-sec)");
});

/* ---- vpux28 (G16/N2.1/N2.2/N2.3/U3.1–U3.3): bekleme — plan kartı, Planı değiştir, dikey aşama listesi, biçime göre mesaj ---- */
const VP28_SH = (id, metinler, ms = 4000) => ({ id, duzen: "metin", sure_ms: ms, metinler });
const VP28_PLAN = (ek = {}) => ({ bicim: "sohbet", baslik: "“Kargom nerede?” — destekle yazışma", sure_ms: 40000,
  sahneler: [VP28_SH("k", [{ rol: "not", metin: "iç not" }, { rol: "baslik", metin: "Kargom nerede?" }]), VP28_SH("m1", [{ rol: "gelen", metin: "Siparişim 3 gündür gelmedi" }]),
    VP28_SH("m2", [{ rol: "giden", metin: "Hemen bakıyorum" }]), VP28_SH("son", [{ rol: "cta", metin: "Takip et" }])], ...ek });
const planKutu = D => sinifli(D.panel, "avp-plan")[0];
const planSatirlar = D => sinifli(planKutu(D), "avp-plan-sahne")[0].children;

test("vpux28 planOzeti: satır = sahnenin ilk görünür metni (başlık > cevap > balon > mesaj …, 'not' yok), tek satır ≤ 60 harf; ≤ 6 satır + kalan; süre sure_ms'ten (yoksa toplam); sahnesiz → null", () => {
  const o = A.planOzeti(VP28_PLAN());
  assert.deepEqual(o, { baslik: "“Kargom nerede?” — destekle yazışma", bicim: "sohbet", yapi: "", n: 4, sn: 40, satirlar: ["Kargom nerede?", "Siparişim 3 gündür gelmedi", "Hemen bakıyorum", "Takip et"], daha: 0, kanca: "", kitle: "", aci: "" });
  const uzun = "Çok uzun bir sahne metni ".repeat(5);
  const L = Array.from({ length: 9 }, (_, i) => VP28_SH("s" + i, i === 2 ? [] : i === 3 ? [{ rol: "alt", metin: "alt" }, { rol: "cevap", metin: "cevap" }] : [{ rol: "baslik", metin: i === 1 ? uzun : "  Satır\n" + i + "  " }], 2500));
  const p = A.planOzeti({ bicim: "ikili_sec", baslik: " B ", sahneler: L });
  assert.equal(A.PLAN_SATIR, 6);
  assert.deepEqual([p.n, p.satirlar.length, p.daha, p.sn, p.baslik], [9, 6, 3, 23, "B"], "süre sahne toplamından (22,5 sn → 23)");
  assert.equal(p.satirlar[0], "Satır 0", "boşluk tek satıra iner");
  assert.ok(Array.from(p.satirlar[1]).length <= 60 && p.satirlar[1].endsWith("…"), p.satirlar[1]);
  assert.equal(p.satirlar[2], "", "metinsiz sahne boş (arayüz 'Sahne n' yazar)");
  assert.equal(p.satirlar[3], "cevap", "öncelik sırası: cevap alt yazıdan önce");
  for (const x of [null, {}, { sahneler: [] }, { baslik: "x", bicim: "ikili_sec" }, { sahneler: "x" }]) assert.equal(A.planOzeti(x), null, JSON.stringify(x));
});

test("vpux28 G16/U3.1: 'is' olayı iskeletin kutusunda plan kartını kurar — h3 başlık, meta biçim · n sahne · süre, ol sahne satırları, Planı değiştir; tek duyuru 'Plan hazır: …', ardındaki adım cümlesi bir kez susar (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { bekleyen: false });
    gonderForm(D);
    const k0 = planKutu(D);
    assert.ok(cocukSinif(k0, "avp-plan--bekliyor"), "önce iskelet " + lang);
    D.olay("adim", { adim: "yonet", metin: "Plan yazılıyor" });
    await new Promise(r => setTimeout(r, 40));
    D.olay("is", { is_id: "a".repeat(32), proje: VP28_PLAN(), devam: false, hazir: 0 });
    const k = planKutu(D);
    assert.equal(k, k0, "aynı kutu (yer değişmez, CLS 0) " + lang);
    assert.ok(!cocukSinif(k, "avp-plan--bekliyor") && !("aria-hidden" in k.attrs), "iskelet kalktı, kart okunur " + lang);
    assert.deepEqual(k.children.map(c => c.tag + "." + c.className.split(" ").pop()), ["h3.avp-plan-ad", "p.avp-plan-meta", "ol.avp-plan-sahne", "p.avp-plan-daha", "button.avp-plan-degistir"], lang);
    const [h, mt, ol, dh, pd] = k.children;
    assert.equal(h.textContent, "“Kargom nerede?” — destekle yazışma");
    assert.ok(!("role" in k.attrs) && !("aria-labelledby" in k.attrs), "inceleme 8: rol yok, h3 adı yeter (başlık iki kez okunmaz) " + lang);
    assert.ok(dh.hidden && dh.textContent === "", "kalan sahne yok: '+n' gizli " + lang);
    assert.deepEqual(mt.children.map(c => c.className), ["avp-plan-bicim", "avp-plan-say"], "inceleme 3: meta iki satır " + lang);
    assert.deepEqual([mt.children[0].textContent, ...mt.children[1].children.map(c => c.textContent)], [M.b_sohbet + " " + M.planOto, M.planSahne.replace("{n}", "4"), M.ozetSure.replace("{n}", "40")], "formdan Otomatik: '(otomatik seçildi)' " + lang);
    assert.equal(ol.attrs["aria-label"], M.planListe);
    assert.deepEqual(ol.children.map(li => sinifli(li, "avp-plan-metin")[0].textContent), ["Kargom nerede?", "Siparişim 3 gündür gelmedi", "Hemen bakıyorum", "Takip et"]);
    assert.ok(cocukSinif(pd, "btn-cizgi") && !("data-birincil" in pd.attrs) && pd.textContent === M.planDegistir, "ikincil, amber değil " + lang);
    assert.equal(birincilX(D.panel).length, 0, "beklemede amber yok " + lang);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    const hazir = M.planHazir.replace("{b}", M.b_sohbet).replace("{n}", "4") + " “Kargom nerede?” — destekle yazışma";   // inceleme 7: başlık sonda
    assert.equal(canli.textContent, hazir, lang);
    D.olay("adim", { adim: "sahne", metin: "Sahneler hazırlanıyor", sahne_i: 0, sahne_n: 4 });
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canli.textContent, hazir, "hemen ardındaki adım plan duyurusunu ezmez " + lang);
    D.olay("adim", { adim: "temas", metin: "Sahneler çiziliyor" });
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canli.textContent, "Sahneler çiziliyor", "sonraki adımlar yine duyurulur " + lang);
  }
});

test("vpux28 G16: '(otomatik seçildi)' yalnız bu oturumda Otomatik'le başlatılan işte; elle seçilen biçimde, kaldığı yerden sürmede ve revizede yok; beta biçimde nötr rozet; 7+ sahnede '+n sahne daha' (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const meta0 = D => sinifli(planKutu(D), "avp-plan-meta")[0].children[0];
    const E = canliDom(lang, { bekleyen: false });
    radyoSec(E, "sohbet"); gonderForm(E);
    E.olay("is", { proje: VP28_PLAN(), devam: false });
    assert.equal(meta0(E).textContent, M.b_sohbet, "elle seçilen biçim " + lang);
    const K = canliDom(lang);   // sayfa açılışında sürdürülen iş
    K.olay("is", { proje: VP28_PLAN(), devam: true, hazir: 2 });
    assert.equal(meta0(K).textContent, M.b_sohbet, "kaldığı yerden: bilinmez, yazılmaz " + lang);
    const R = canliDom(lang, { onay: () => true });
    sonuc(R);
    bul(R.panel, x => x.attrs.role === "radio")[2].click();
    revNot(R.panel).value = "Daha hızlı olsun";
    dugmeBul(R.panel, M.revize)[0].click(); await tik();
    R.olay("is", { proje: VP28_PLAN(), devam: false });
    assert.equal(meta0(R).textContent, M.b_sohbet, "revize: biçim önceki sonuçtan " + lang);
    const T = canliDom(lang, { bekleyen: false });
    gonderForm(T);   // Otomatik
    T.olay("is", { proje: VP28_PLAN({ bicim: "burc_izgara", sahneler: Array.from({ length: 13 }, (_, i) => VP28_SH("b" + i, [{ rol: "cevap", metin: "Burç " + i }], 3000)) }) });
    const m = meta0(T);
    assert.equal(m.textContent, M.b_burc_izgara + " " + M.planOto + M.beta, lang);
    assert.equal(sinifli(m, "avp-beta").length, 1, "beta rozeti biçim adının yanında " + lang);
    assert.equal(planSatirlar(T).length, 6, "en çok 6 satır " + lang);
    assert.equal(sinifli(planKutu(T), "avp-plan-daha")[0].textContent, M.planDaha.replace("{n}", "7"), lang);
    const B = canliDom(lang, { bekleyen: false });
    gonderForm(B);
    B.olay("is", { proje: VP28_PLAN({ sahneler: [VP28_SH("a", []), VP28_SH("b", [{ rol: "not", metin: "iç" }])] }) });
    assert.deepEqual(planSatirlar(B).map(li => sinifli(li, "avp-plan-metin")[0].textContent), [M.planSahneNo.replace("{i}", "1"), M.planSahneNo.replace("{i}", "2")], "metinsiz ya da yalnız iç notlu sahne 'Sahne n' (iç not gösterilmez) " + lang);
  }
});

test("vpux28 G16: sahneler hazırlandıkça satırlar ✓ (data-durum bitti + '(tamamlandı)'); sürmede hazır sayısı; sahne aşaması geçince hepsi (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    D.olay("is", { proje: VP28_PLAN(), devam: true, hazir: 1 });
    const dur = () => planSatirlar(D).map(li => li.attrs["data-durum"]);
    assert.deepEqual(dur(), ["bitti", "bekliyor", "bekliyor", "bekliyor"], "sürmede biten sahne " + lang);
    assert.ok(planSatirlar(D)[0].textContent.endsWith("(" + M.asamaBitti + ")"), "ekran okuyucu eki " + lang);
    assert.equal(sinifli(planSatirlar(D)[1], "sr")[0].textContent, "");
    D.olay("adim", { adim: "sahne", metin: "s", sahne_i: 1, sahne_n: 4 });
    D.olay("adim", { adim: "sahne", metin: "s", sahne_i: 3, sahne_n: 4 });
    assert.deepEqual(dur(), ["bitti", "bitti", "bitti", "bekliyor"], lang);
    D.olay("adim", { adim: "bekle", metin: "b" });
    assert.deepEqual(dur(), ["bitti", "bitti", "bitti", "bekliyor"], "bekle değiştirmez " + lang);
    D.olay("adim", { adim: "temas", metin: "t", tur: 1, tur_max: 3 });
    assert.deepEqual(dur(), ["bitti", "bitti", "bitti", "bitti"], "çizim: hepsi hazır " + lang);
    // plan sahne olaylarından sonra gelse de işaret doğru (sahne_i belleği)
    const E = canliDom(lang, { bekleyen: false });
    gonderForm(E);
    E.olay("adim", { adim: "sahne", metin: "s", sahne_i: 2, sahne_n: 4 });
    E.olay("is", { proje: VP28_PLAN(), devam: false, hazir: 0 });
    assert.deepEqual(planSatirlar(E).map(li => li.attrs["data-durum"]), ["bitti", "bitti", "bekliyor", "bekliyor"], lang);
  }
});

test("vpux28 Y4: proje yoksa ya da sahne listesi yoksa (denetim özeti) kart kurulmaz, iskelet kalır; duyuru yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const D = canliDom(lang, { bekleyen: false });
    gonderForm(D);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0], once = canli.textContent;
    for (const proje of [null, { baslik: "", bicim: "ikili_sec" }, { baslik: "www.ornek.com", sahneler: [] }]) D.olay("is", { proje, devam: false });
    assert.ok(cocukSinif(planKutu(D), "avp-plan--bekliyor") && planKutu(D).attrs["aria-hidden"] === "true", lang);
    assert.equal(planKutu(D).textContent, "", lang);
    await new Promise(r => setTimeout(r, 40));
    assert.equal(canli.textContent, once, "duyuru yok " + lang);
  }
});

test("vpux28 N2.2: 'Planı değiştir' iptal onayının aynısını sorar; vazgeçte iş sürer; onayda sürücü durur, form: istem yerinde, planın biçimi seçili, bilgi kutusu 'Önceki plan', günlük sınır cümlesi, odak istemde (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let cevap = false;
    const D = canliDom(lang, { bekleyen: false, onay: () => cevap });
    gonderForm(D, "Müşteri ile kargo yazışması");
    D.olay("is", { proje: VP28_PLAN(), devam: false });
    const pd = dugmeX(D.panel, M.planDegistir)[0];
    pd.click(); await tik();
    const s = D.sorular[0];
    assert.deepEqual([s.baslik, s.metin, s.tamam, s.iptal, s.tehlike], [M.iptalSoru, M.iptalMetin, M.iptalTamam, M.iptalVazgec, true], "iptal onayıyla aynı metin ve ton " + lang);
    assert.equal(s.donus[0], pd, lang);
    assert.equal(D.iptal, 0, "vazgeç: iş sürer " + lang);
    assert.ok(planKutu(D), "kart yerinde " + lang);
    cevap = true;
    pd.click(); await tik();
    assert.equal(D.iptal, 1, "onay: sürücü iptal " + lang);
    const ta = bul(D.panel, x => x.tag === "textarea")[0];
    assert.equal(ta.value, "Müşteri ile kargo yazışması", "istem yerinde " + lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["sohbet"], "planın biçimi seçili " + lang);
    assert.equal(D.odak, ta, "odak istem alanında " + lang);
    const kutu = sinifli(formu(D), "avp-uyari")[0];
    assert.ok(kutu && !/ck-uyari--/.test(kutu.className), "nötr bilgi kutusu " + lang);
    assert.equal(sinifli(kutu, "ck-uyari__baslik")[0].textContent, M.oncekiPlan.replace("{ad}", "“Kargom nerede?” — destekle yazışma").replace("{b}", M.b_sohbet), lang);
    assert.equal(sinifli(kutu, "ck-uyari__metin")[0].textContent, M.yenidenNot, "günlük sınır: mevcut cümle aynen " + lang);
    assert.equal(/iade|refund|geri öde/i.test(kutu.textContent), false, "iade vaadi yok " + lang);
    // geç gelen olaylar formu bozmaz
    D.olay("adim", { adim: "sahne", metin: "x", sahne_i: 1, sahne_n: 4 });
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0, lang);
    // sınırsız yönetici: günlük sınır cümlesi yok; listede olmayan (beta kapalı) biçim → Otomatik
    const Y = canliDom(lang, { bekleyen: false, onay: () => true, bilgi: { bicim: ["ikili_sec", "sohbet"], gunluk: null, sinirsiz: true } });
    gonderForm(Y);
    Y.olay("is", { proje: VP28_PLAN({ bicim: "burc_izgara" }), devam: false });
    dugmeX(Y.panel, M.planDegistir)[0].click(); await tik();
    const ky = sinifli(formu(Y), "avp-uyari")[0];
    assert.equal(sinifli(ky, "ck-uyari__metin").length, 0, "sınırsızda ek cümle yok " + lang);
    assert.deepEqual(secili(Y, "avp-bicim"), ["oto"], "listede olmayan biçim: Otomatik " + lang);
  }
});

test("vpux28 N2.3: aşama değişince satıra yazılan ilk sahne mesajı planın biçiminden (sürücü mesajListe); eski sürücüde genel liste (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const D = canliDom(lang, { ek: w => { w.SmcAvProSurucu.mesajListe = SUR.mesajListe; } });
    D.olay("is", { proje: VP28_PLAN(), devam: true });
    D.olay("adim", { adim: "sahne", metin: "s", sahne_i: 0, sahne_n: 4 });
    assert.equal(sinifli(D.panel, "avp-mesaj")[0].textContent, SUR.MESAJ_BICIM[lang].sohbet[0], lang);
    const E = canliDom(lang);   // mesajListe yok (eski sürücü)
    E.olay("is", { proje: VP28_PLAN(), devam: true });
    E.olay("adim", { adim: "sahne", metin: "s", sahne_i: 0, sahne_n: 4 });
    assert.equal(sinifli(E.panel, "avp-mesaj")[0].textContent, SUR.MESAJ[lang].sahne[0], lang);
  }
});

test("vpux28 metinler: Otomatik yardımı plan kartına göre (Ayrıntılar'a göndermiyor); plan metinleri TR/EN, kod/jargon yok", () => {
  assert.ok(/plan hazır olunca/.test(A.METIN.tr.y_oto) && /once the plan is ready/.test(A.METIN.en.y_oto));
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.equal(/Ayrıntılar|Details/.test(M.y_oto), false, lang);
    for (const k of ["planOto", "planSahne", "planListe", "planDaha", "planSahneNo", "planHazir", "planDegistir", "oncekiPlan"]) assert.ok(M[k] && !/VP-|_/.test(M[k]), k + " " + lang);
  }
});

test("vpux28 CSS (p30): plan kartı sabit yükseklik (iskelet ve kart aynı kutu), başlık 2 satır, sahne satırı tek satır, ✓ biçimle; ≥861 dikey aşama listesi, bitmiş aşama ✓; forced-colors; bölüm dosya sonunda, amber/z-index yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux28 (p30)");
  assert.ok(i > css.indexOf("/* ---------- vpux26 (p28)"), "bölüm dosya sonunda");
  const b = css.slice(i), kod = b.replace(/\/\*[^]*?\*\//g, "");
  assert.ok(b.includes(".avp-plan{display:flex;flex-direction:column;") && /\.avp-plan\{[^}]*block-size:calc\(2\*var\(--s3\) \+ 2px \+ 2\*var\(--ck-lh-16\) \+ 5\*var\(--ck-lh-13\) \+ 7\*var\(--ck-lh-14\) \+ 5\*var\(--s1\) \+ 5\*var\(--s2\) \+ var\(--kontrol\)\)/.test(b), "sabit yükseklik: 2 satır başlık + 3 satır meta (kanca) + 2 satır yorum (vpux33) + 7 satır + düğme");
  assert.ok(/\.avp-plan\{[^}]*overflow:hidden/.test(b));
  assert.ok(/\.avp-plan-ad\{[^}]*-webkit-line-clamp:2/.test(b), "başlık en çok 2 satır");
  assert.ok(/\.avp-plan-metin\{[^}]*text-overflow:ellipsis;white-space:nowrap/.test(b), "sahne satırı tek satır");
  assert.ok(b.includes('.avp-plan-sahne>li[data-durum="bitti"]::before{content:"✓"/"";'), "hazır sahne ✓ (ekran okuyucuda boş alt metin)");
  assert.ok(b.includes(".avp-plan-degistir{flex:none;align-self:flex-start;margin-block-start:auto}"), "düğme kutunun dibinde sabit");
  assert.ok(b.includes("@media (min-width:861px){.avp-bekle-izgara>.avp-plan{grid-column:1;grid-row:1}"), "geniş ekranda sol sütun");
  assert.ok(b.includes("@media (min-width:861px){.avp-asamalar{flex-direction:column;flex-wrap:nowrap;gap:var(--s2)}}"), "U3.2 dikey liste");
  assert.ok(b.includes('.avp-asama[data-durum="bitti"]::before{content:"✓"/"";'), "bitmiş aşama ✓");
  assert.ok(/@media \(forced-colors:active\)\{\.avp-plan\{border-color:CanvasText\}/.test(b));
  assert.ok(!/z-index|!important|url\(|accent|#ffb71b|uppercase/i.test(kod));
  assert.ok(/\.avp-plan-isk\{[^}]*animation-iteration-count:3/.test(b), "iskelet parıltısı üç geçiş");
  // CLS 0 (ölçüm): gizli ilerleme çubuğu yerini kendi ölçüsünde korur (inceleme 10: visibility, kit yüksekliğine bağlı sabit pay yok); dar ekranda aşamalar 2 × 2 eşit sütun
  assert.ok(b.includes(".avp-ilerleme[data-bos]{visibility:hidden}"), "çubuk görününce satırlar kaymaz");
  assert.ok(!css.includes(".avp-ilerleme[hidden]") && !b.includes("margin-block-start:calc(var(--s1) + var(--ck-s2) + var(--s2))"), "eski hidden kuralı ve sabit pay kalktı");
  assert.ok(b.includes("@media (max-width:860px){.avp-asamalar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}"), "dar: ek gelince yan satır kaymaz");
});

/* ---- vpux28 inceleme: sığdırma (2), tekil '+1' (4), revizede Planı değiştir yok (5), çubuk data-bos (10), dar aşama listesi (1) ---- */
test("vpux28 inceleme 2/4: sığmayan sahne satırı yarım kesilmez — sondan tam satır gizlenir, '+n sahne daha' gizlenenleri sayar (tekil EN '+1 more scene'); gözlemci yalnız kart/başlık/meta, ekran değişince kapanır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const ro = [];
    const D = canliDom(lang, { bekleyen: false, ek: w => { w.ResizeObserver = class { constructor(fn) { this.fn = fn; this.izlenen = []; this.kapali = false; ro.push(this); } observe(x) { this.izlenen.push(x); } disconnect() { this.kapali = true; } }; } });
    gonderForm(D);
    const sh = n => Array.from({ length: n }, (_, i) => VP28_SH("s" + i, [{ rol: "cevap", metin: "Sahne metni " + i }], 3000));
    D.olay("is", { proje: VP28_PLAN({ sahneler: sh(7) }), devam: false });
    const dh = () => sinifli(planKutu(D), "avp-plan-daha")[0], gor = () => planSatirlar(D).filter(li => !li.hidden).length;
    assert.equal(dh().textContent, M.planDaha1, "7 sahne: tekil '+1' " + lang);
    assert.equal(M.planDaha1, lang === "en" ? "+1 more scene" : "+1 sahne daha");
    const cipRO = ro.filter(x => x.izlenen.some(y => / avp-ornek-cipler /.test(" " + y.className + " ")));
    assert.equal(cipRO.length, 1, "formda yalnız Dene çiplerinin solma gözlemcisi (vpux27) " + lang);
    assert.ok(cipRO[0].kapali, "form ekranı kalkınca çip gözlemcisi kapandı " + lang);
    ro.splice(0, ro.length, ...ro.filter(x => !cipRO.includes(x)));
    assert.equal(ro.length, 1, lang);
    assert.deepEqual(ro[0].izlenen.map(x => x.className), ["avp-plan", "avp-plan-ad", "avp-plan-meta"], "satırlara bağlı öğe izlenmez (döngü yok) " + lang);
    // ölçü: satır 20 px; ol yüksekliği '+n' görünürken 18 px daralır
    const olc = (bos, dolu) => { const ol = sinifli(planKutu(D), "avp-plan-sahne")[0]; ol.isConnected = true; Object.defineProperty(ol, "scrollHeight", { configurable: true, get: () => 20 * gor() }); Object.defineProperty(ol, "clientHeight", { configurable: true, get: () => dh().hidden ? bos : dolu }); };
    olc(100, 82);
    ro[0].fn();
    assert.equal(gor(), 4, "kesik satır yok: 4 tam satır " + lang);
    assert.equal(dh().textContent, M.planDaha.replace("{n}", "3"), "gizlenenler sayıda (7 − 4) " + lang);
    olc(140, 122); ro[0].fn();
    assert.equal(gor(), 6, "yer açılınca satırlar geri gelir " + lang);
    assert.equal(dh().textContent, M.planDaha1, lang);
    // 4 sahne: '+n' önce gizli; ilk gizlenen satırla görünür ve yerinden bir satır daha düşebilir
    D.olay("is", { proje: VP28_PLAN(), devam: true });
    assert.ok(ro[0].kapali, "yeni kart: eski gözlemci kapandı " + lang);
    olc(70, 52); ro[1].fn();
    assert.equal(gor(), 2, lang);
    assert.ok(!dh().hidden && dh().textContent === M.planDaha.replace("{n}", "2"), lang);
    olc(10, 0); ro[1].fn();
    assert.equal(gor(), 1, "ilk satır hep kalır " + lang);
    D.olay("son", { durum: "hazir", is_id: "is-1", sahneler: [], proje: { baslik: "x" } });
    assert.ok(ro[1].kapali, "ekran değişti: gözlemci kapandı " + lang);
  }
});

test("vpux28 inceleme 5: revize koşusunda 'Planı değiştir' yok (not ve önceki sonuç kaybolmaz); İptal et yerinde (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const R = canliDom(lang, { onay: () => true });
    sonuc(R);
    bul(R.panel, x => x.attrs.role === "radio")[2].click();
    revNot(R.panel).value = "Daha hızlı olsun";
    dugmeBul(R.panel, M.revize)[0].click(); await tik();
    R.olay("is", { proje: VP28_PLAN(), devam: false });
    assert.ok(planKutu(R) && !cocukSinif(planKutu(R), "avp-plan--bekliyor"), "kart kuruldu " + lang);
    assert.equal(dugmeX(R.panel, M.planDegistir).length, 0, lang);
    assert.equal(dugmeX(R.panel, M.iptal).length, 1, lang);
  }
});

test("vpux28 inceleme 10: ilerleme çubuğu hidden değil data-bos ile gizlenir (yer korunur), görününce kalkar; hidden hiç kullanılmaz (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const D = canliDom(lang), c = sinifli(D.panel, "avp-ilerleme")[0];
    assert.ok("data-bos" in c.attrs && c.hidden === false, lang);
    D.olay("adim", { adim: "sahne", metin: "s", sahne_i: 1, sahne_n: 4 });
    assert.ok(!("data-bos" in c.attrs) && c.hidden === false, lang);
    D.olay("adim", { adim: "temas", metin: "t" });
    assert.ok("data-bos" in c.attrs && c.hidden === false && !("value" in c.attrs), lang);
  }
});

test("vpux28 inceleme 1/3/7/9 CSS + metin: aşama adı kelime içinden kırılmaz, ek tek parça, dar ekranda tek sütun; meta iki satır, ayraç öğe sonunda; ölü :focus kuralı yok; duyuruda başlık sonda", () => {
  const css = oku("assets/aivideo-pro.css"), b = css.slice(css.indexOf("/* ---------- vpux28 (p30)"));
  assert.ok(b.includes(".avp-asama-ad{overflow-wrap:normal}") && b.includes(".avp-asama-ek{white-space:nowrap}"));
  assert.ok(/@media \(max-width:22\.4375em\)\{\.avp-asamalar\{grid-template-columns:minmax\(0,1fr\)\}\}/.test(b), "dar ekranda tek sütun");
  assert.ok(b.includes(".avp-plan-meta{flex:none;display:flex;flex-direction:column;"), "meta iki satır");
  assert.ok(b.includes('.avp-plan-say>:not(:last-child)::after{content:"·"/", ";') && !b.includes(".avp-plan-meta>*+*::before"), "satır ayraçla başlamaz");
  assert.ok(b.includes(".avp-plan-sahne>li[hidden],.avp-plan-daha[hidden]{display:none}"), "gizlenen satır yer kaplamaz (li display:flex hidden'ı ezmez)");
  assert.ok(!css.includes(".avp-plan-ad:focus"), "ölü kural yok");
  for (const lang of ["tr", "en"]) assert.ok(!A.METIN[lang].planHazir.includes("{ad}") && A.METIN[lang].planHazir.endsWith("."), lang);
  for (const k of ["planDaha1"]) for (const lang of ["tr", "en"]) assert.ok(A.METIN[lang][k] && !/VP-|_|\{/.test(A.METIN[lang][k]), k + " " + lang);
});

// ---- vpux211 (B2.4b): burç ızgarasının yeni denetim kodları ----
test("vpux211: karakter_eksik ve karakter_sahne_sayisi insan diliyle (TR/EN); denetim ekranında li olarak, ham kod görünmez; onarım adımı aşama listesini değiştirmez", async () => {
  assert.equal(A.DENETIM_KOD.karakter_eksik, "dnt_karakter_eksik");
  assert.equal(A.DENETIM_KOD.karakter_sahne_sayisi, "dnt_karakter_sahne");
  assert.equal(A.METIN.tr.dnt_karakter_eksik, "Bazı seçeneklere karakter bağlanmamıştı.");
  assert.equal(A.METIN.tr.dnt_karakter_sahne, "Karakterlerin tepki verdiği sahne sayısı yetmedi.");
  assert.equal(A.METIN.en.dnt_karakter_eksik, "Some choices weren’t tied to a character.");
  assert.equal(A.METIN.en.dnt_karakter_sahne, "There weren’t enough scenes where the characters react.");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.deepEqual(A.denetimMetinleri(["karakter_eksik", "karakter_sahne_sayisi", "secenek_sayisi"], M), [M.dnt_karakter_eksik, M.dnt_karakter_sahne], lang);
    const D = canliDom(lang);
    D.olay("son", DNT({ proje: { bicim: "burc_izgara" }, denetim_kodlari: ["karakter_sahne_sayisi", "karakter_eksik"] }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_karakter_sahne, M.dnt_karakter_eksik], lang);
    assert.equal(/karakter_|sahne_sayisi/.test(gorunurMetin(D.panel).join(" ")), false, "ham kod görünmez " + lang);
  }
  // bekleme: sürücünün 'onarim' adımı Plan aşamasını etkin bırakır, satıra onarım cümlesi yazılır (aşama listesi değişmez)
  const S = SUR;
  for (const lang of ["tr", "en"]) {
    const en = lang === "en", D = canliDom(lang);
    D.olay("adim", { adim: "yonet", metin: S.ADIM[lang].yonet, tur: 0, tur_max: 4 });
    D.olay("adim", { adim: "onarim", metin: S.ADIM[lang].onarim, tur: 0, tur_max: 4 });
    D.olay("mesaj", { adim: "onarim", metin: S.MESAJ[lang].onarim[0] });
    const li = sinifli(D.panel, "avp-asama");
    assert.equal(li.length, 4, lang);
    assert.deepEqual(li.map(x => x.attrs["data-durum"]), ["etkin", "bekliyor", "bekliyor", "bekliyor"], "Plan etkin kalır " + lang);
    assert.equal(sinifli(D.panel, "avp-mesaj")[0].textContent, S.MESAJ[lang].onarim[0], lang);
    await new Promise(r => setTimeout(r, 40));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, S.ADIM[lang].onarim, "aşama cümlesi bir kez duyurulur " + lang);
    assert.ok(en ? !/[ğüşıöç]/.test(S.MESAJ.en.onarim.join(" ")) : true);
  }
});

/* ---------- vpux27 (p39/p32/p5): istem alanı — metinler, örnek düzeltmeleri, yerel niyet süzgeci, AI Video yönlendirmesi, sonuç meta satırı ---------- */
const SOHBET27 = { tr: "Müşteriyle destek ekibi arasında WhatsApp yazışması: kargom nerede?", en: "A funny WhatsApp chat between a customer and support: where is my package?" };   // vpux33: güçlü işaret (funny whatsapp); çıplak "WhatsApp chat between" zayıf
const BURC27 = { tr: "Burçlar pazartesi sabahı toplantıda ne yapar?", en: "What each zodiac sign does in the Monday meeting" };
const DISI27 = { tr: "Yeni CRM ürünümüzün 3 özelliğini anlatan bir tanıtım videosu.", en: "A product launch video explaining the 3 key features of our new CRM." };
const bekle27 = () => new Promise(r => setTimeout(r, A.NIYET_MS + 60));
const yaz27 = (D, v) => { const ta = istemAlan(D); ta.value = v; for (const fn of ta._d.input || []) fn({}); return ta; };
const niyetK = D => sinifli(D.panel, "avp-niyet")[0];
const yardim27 = D => sinifli(D.panel, "avp-bicim-yardim")[0];

test("vpux27 N1.5/B1.1/B1.5/B1.6 metinler: etiket isteği sorar; İkili seç örneği 4/6/8/16 kuralına uyar (1–6), İlk ne gördün örneği kütüphane motiflerinden; y_test cevap videosunu dürüst söyler; biçim adları (§4-K1/K2) aynı (TR/EN)", () => {
  assert.deepEqual([A.METIN.tr.istem, A.METIN.en.istem], ["Nasıl bir video istiyorsun?", "What kind of video do you want?"]);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const n = (M.ornek_ikili_sec.match(/\b1\s*(?:–|-|to)\s*(\d+)\b/) || [])[1];
    assert.ok(n && PRO_SINIR.IKILI_SECENEK.includes(Number(n)), "İkili seç örneğindeki seçenek sayısı sunucu kuralında (" + n + ") " + lang);
    assert.ok(!/iki seçenek|two-choice|two choices|kahve mi çay mı|coffee or tea/i.test(M.ornek_ikili_sec), "2 seçenekli örnek kalktı " + lang);
    const motif = { tr: ["kuş", "ağaç", "yüz"], en: ["bird", "tree", "face"] }[lang];
    for (const m of motif) assert.ok(M.ornek_ilk_ne_gordun.includes(m), "motif " + m + " " + lang);
    for (const m of ["kus", "agac", "yuz"]) assert.ok(PRO_MOTIF.includes(m), "kütüphanede " + m);
    assert.ok(!/fincan|cup|vazo|vase|iki yüz|two faces|tarz|style/i.test(M.ornek_ilk_ne_gordun), "kütüphanede olmayan motif ve kesin kişilik hükmü yok " + lang);
    assert.ok(/ayrıca başlatırsın|separately/.test(M.y_test) && M.y_test.length <= 90, "y_test: cevap videosu ayrıca (vpux224'e kadar) " + lang);
    for (const b of PRO_BICIM.filter(x => x !== "konu")) {
      const P = PRO_CEKIRDEK.niyetIpucu(M["ornek_" + b]);
      assert.equal(P && P.bicim, b, "örnek kendi biçimine işaret eder (süzgeç çelişki uyarısı çıkarmaz): " + b + " " + lang);
    }
    // vpux33: süzgeçte konu satırı var; iki B2B konu örneği konuya işaret eder (biçim dışı değil, oyun önerisi yok)
    for (const k of ["ornek_konu", "ornek_konu2"]) assert.deepEqual(PRO_CEKIRDEK.niyetIpucu(M[k]), { bicim: "konu", neden: "konu", guclu: false, celiski: false }, k + " " + lang);
  }
  assert.deepEqual(PRO_BICIM.map(b => A.METIN.tr["b_" + b]), ["İkili seç", "Sohbet", "Burç ızgarası", "İlk ne gördün", "Mum seç testi", "Konu odaklı"], "TR adlar değişmedi (§4-K1/K2 Berkay kararı); vpux31a Konu odaklı");
  assert.deepEqual(PRO_BICIM.map(b => A.METIN.en["b_" + b]), ["Pick one", "Chat", "Zodiac grid", "What did you see first", "Candle pick quiz", "Topic-led"]);
  // ad yazımı notu: üst veri "İkili SEÇ" (PJ:37 / sunucu PRO_BICIM_BILGI), arayüz "İkili seç" — yalnız büyük/küçük harf farkı (F19-11 parite testi); tek yazıma çekme §4-K1'de
  assert.equal(PRO_CEKIRDEK.bicimBilgi("ikili_sec").tr, "İkili SEÇ");
  for (const lang of ["tr", "en"]) for (const k of ["niyetOneri", "niyetGec", "disiBaslik", "avAc", "yineDe", "avTasindi", "avKisaldi", "metaOto", ...PRO_BICIM.flatMap(b => ["n_" + b, "gec_" + b, "cip_" + b])]) {
    assert.ok(A.METIN[lang][k] && !A.METIN[lang][k].includes("'"), "düz kesme yok, eşli " + lang + " " + k);
    assert.ok(!/\b(oto|bicim_disi|ikili_sec|burc_izgara|ilk_ne_gordun)\b/.test(A.METIN[lang][k]), "kod/jargon yok " + lang + " " + k);
  }
  for (const b of PRO_BICIM) assert.ok(A.METIN.tr["gec_" + b].startsWith(A.METIN.tr["b_" + b] + "’") && A.METIN.tr["gec_" + b].endsWith(" geç"), "TR ek biçim adına kesmeyle bitişik: " + A.METIN.tr["gec_" + b]);
});

test("vpux27 N1.3: Otomatik'te hazır biçim önerisi biçim satırının yardımında 'Önerimiz: Sohbet · …' (400 ms sonra; duyurulmaz, kutu yok); alan boşalınca Otomatik yardımı geri gelir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    yaz27(D, SOHBET27[lang]);
    assert.equal(yardim27(D).textContent, M.y_oto, "yazarken hemen değişmez (400 ms) " + lang);
    await bekle27();
    assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_sohbet).replace("{n}", M.n_sohbet), lang);
    assert.ok(yardim27(D).textContent.startsWith(lang === "en" ? "Our suggestion: Chat · " : "Önerimiz: Sohbet · "));
    assert.equal(niyetK(D).hidden, true, "Otomatik + hazır biçim: kutu yok " + lang);
    assert.ok(!canliMetin(D).includes(M.n_sohbet), "öneri satırı duyurulmaz (özetin açıklaması) " + lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "öneri biçimi seçmez " + lang);
    yaz27(D, ""); await bekle27();
    assert.equal(yardim27(D).textContent, M.y_oto, lang);
  }
});

test("vpux27 N1.3: elle seçilen biçim öneriyle çelişirse nötr kutu + 'Sohbet’e geç' (btn-cizgi, rolsüz, tek duyuru); aynı istemde yeniden duyurmaz; geçince biçim seçilir, kutu kalkar, odak biçim özetinde, 'Biçim: Sohbet.' (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    radyoSec(D, "ikili_sec");
    yaz27(D, SOHBET27[lang]); await bekle27();
    const k = niyetK(D);
    assert.equal(k.hidden, false, lang);
    const u = k.children[0], bas = M.niyetGec.replace("{n}", M.n_sohbet.charAt(0).toLocaleUpperCase(lang) + M.n_sohbet.slice(1)).replace("{b}", M.b_sohbet);
    assert.ok(cocukSinif(u, "ck-uyari") && !cocukSinif(u, "ck-uyari--uyari") && !cocukSinif(u, "ck-uyari--hata"), "nötr bilgi kutusu " + lang);
    assert.equal(bul(u, x => x.attrs.role === "status" || x.attrs.role === "alert").length, 0, "rolsüz (duyuru tek kaynaktan) " + lang);
    assert.equal(sinifli(u, "ck-uyari__baslik")[0].textContent, bas, lang);
    assert.ok(bas.startsWith(lang === "en" ? "Your prompt sounds like a text conversation; Chat may fit better." : "İstemin bir yazışmaya benziyor; Sohbet daha uygun olabilir."), bas);
    const dg = bul(u, x => x.tag === "button");
    assert.deepEqual(dg.map(x => [x.textContent, cocukSinif(x, "btn-cizgi"), "data-birincil" in x.attrs]), [[M.gec_sohbet, true, false]], "tek çizgi düğme, amber değil " + lang);
    assert.equal(canliMetin(D), bas, "bir kez duyurulur " + lang);
    assert.equal(birincilX(D.panel).length, 1, "amber yalnız Başlat " + lang);
    bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0].textContent = "";
    yaz27(D, SOHBET27[lang] + " "); await bekle27();
    assert.equal(canliMetin(D), "", "aynı öneri yeniden duyurulmaz " + lang);
    dg[0].click(); await new Promise(r => setTimeout(r, 40));
    assert.deepEqual(secili(D, "avp-bicim"), ["sohbet"], lang);
    assert.equal(niyetK(D).hidden, true, "kutu kalktı " + lang);
    assert.equal(yardim27(D).textContent, M.y_sohbet, lang);
    assert.equal(canliMetin(D), M.bicimGecti.replace("{b}", M.b_sohbet), "tek duyuru " + lang);
    assert.ok(D.odak && D.odak.tag === "summary" && bul(D.odak, x => cocukSinif(x, "avp-secim-ad"))[0].textContent === M.bicim, "odak biçim özetinde (basılan düğme kalktı) " + lang);
    assert.equal(istemAlan(D).value, SOHBET27[lang] + " ", "istem değişmez " + lang);
  }
});

test("vpux27 N1.3: öneri deneme aşamasındaki bir biçimse Otomatik'te de kutu (Otomatik onu seçmeyebilir) + 'Burç ızgarası’na geç'; yardım satırı Otomatik'in kendi cümlesi; Dene çipi biçimi değiştirmez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    yaz27(D, BURC27[lang]); await bekle27();
    assert.equal(niyetK(D).hidden, false, lang);
    assert.deepEqual(bul(niyetK(D), x => x.tag === "button").map(x => x.textContent), [M.gec_burc_izgara], lang);
    assert.equal(yardim27(D).textContent, M.y_oto, "beta önerisi 'Önerimiz' satırına yazılmaz " + lang);
    // video3 F1: oyun çipi yok; çip biçimi değiştirmez (Otomatik kalır), kendi örneğimiz "geç" kutusu almaz
    const C = v26(lang);
    ornekDugme(C, "sohbet").click(); await new Promise(r => setTimeout(r, 40));
    assert.deepEqual(secili(C, "avp-bicim"), ["oto"], "çip Otomatik'i değiştirmez " + lang);
    assert.equal(niyetK(C).hidden, true, "hazır biçim örneğinde kutu yok " + lang);
    assert.ok(canliMetin(C).startsWith(M.ornekYazildi), lang);
    assert.ok(yardim27(C).textContent.startsWith(M.niyetOneri.split("{b}")[0]), "Önerimiz satırı " + lang);
    assert.ok(yardim27(C).textContent.endsWith(lang === "en" ? "; final pick in the plan." : "; kesin seçim planda."), "inceleme 6: söz verilmez " + lang);
    // elle seçilen biçime hazır biçim çipi dokunmaz (yalnız çipin kendi seçimi geri alınır)
    const E = v26(lang), elle = v => { bul(sinifli(E.panel, "avp-bicim")[0], n => n.tag === "input").forEach(i => { i.checked = false; }); radyoSec(E, v); };   // tarayıcı radyo grubu gibi
    elle("ikili_sec");
    ornekDugme(E, "sohbet").click(); await new Promise(r => setTimeout(r, 40));
    assert.deepEqual(secili(E, "avp-bicim"), ["ikili_sec"], "elle seçim korunur " + lang);
    assert.equal(niyetK(E).hidden, false, "çelişki kutusu " + lang);
    elle("test");
    ornekDugme(E, "konu").click(); await new Promise(r => setTimeout(r, 40));
    assert.deepEqual(secili(E, "avp-bicim"), ["test"], "elle dokunulan biçim çiple geri alınmaz " + lang);
  }
});

test("vpux27 N3.3: biçim dışı istekte nötr kutu 'AI Video bunu daha iyi yapar' + 'AI Video’da aç' (btn-cizgi) + 'Yine de Viral Pro ile yap' (btn-metin); Başlat engellenmez; 'Yine de' kutuyu bu formda kapatır, odak Başlat'ta, alan boşalınca yeniden açılır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    yaz27(D, DISI27[lang]); await bekle27();
    const k = niyetK(D);
    assert.equal(k.hidden, false, lang);
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.disiBaslik, lang);
    assert.equal(canliMetin(D), M.disiBaslik, "bir kez duyurulur " + lang);
    const dg = bul(k, x => x.tag === "button");
    assert.deepEqual(dg.map(x => [x.textContent, (x.className.match(/btn-(cizgi|metin|ana)/) || [])[0]]), [[M.avAc, "btn-cizgi"], [M.yineDe, "btn-metin"]], lang);
    assert.equal(birincilX(D.panel).length, 1, "amber yalnız Başlat " + lang);
    const bb = birincilX(D.panel)[0];
    assert.equal(bb.attrs["aria-disabled"], undefined, "Başlat engellenmez " + lang);
    dg[1].click();
    assert.equal(niyetK(D).hidden, true, "Yine de: kutu kalktı " + lang);
    assert.equal(D.odak, bb, "odak Başlat'ta " + lang);
    yaz27(D, DISI27[lang] + " Sonda çağrı olsun."); await bekle27();
    assert.equal(niyetK(D).hidden, true, "bu formda kapalı kalır " + lang);
    yaz27(D, ""); await bekle27();
    yaz27(D, DISI27[lang]); await bekle27();
    assert.equal(niyetK(D).hidden, false, "alan boşalınca yeniden açılır " + lang);
    gonderForm(D, DISI27[lang]);
    assert.equal(D.baslat.length, 1, "kutu varken de başlatılır " + lang);
    assert.equal(D.baslat[0].bicim, "oto");
  }
});

test("vpux27 N3.3 'AI Video’da aç': istem AI Video alanına yazılır (input olayı), sekme değişir, odak o alanda, toast 'taşındı'; 300'ü aşarsa kelime sınırında kısaltılır ve söylenir; alanda başka metin varsa önce sorar (Vazgeç: dokunulmaz) (TR/EN)", async () => {
  const kur = (lang, eskiDeger, onay) => {
    const toastlar = [], olaylar = [];
    let t = null;
    const D = canliDom(lang, { bekleyen: false, bilgi: { sure_sn: SURE4 }, onay, ek: w => {
      t = w.document.createElement("textarea"); t.maxLength = 300; t.value = eskiDeger || "";
      t.dispatchEvent = ev => { olaylar.push(ev.type + (ev.bubbles ? ":b" : "")); return true; };
      const q = w.document.querySelector;
      w.document.querySelector = sel => (sel === "#aivideo-kok textarea.av-istem" ? t : q(sel));
      w.Event = class { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles); } };
      w.ck = Object.assign(w.ck || {}, { toast: o => { toastlar.push(o); return { kapat() {} }; } });
      if (!onay) w.ck.onayla = undefined;
    } });
    return { D, t: () => t, toastlar, olaylar };
  };
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let { D, t, toastlar, olaylar } = kur(lang, "");
    yaz27(D, DISI27[lang]); await bekle27();
    dugmeX(D.panel, M.avAc)[0].click(); await tik();
    assert.equal(t().value, DISI27[lang], lang);
    assert.deepEqual(olaylar, ["input:b"], "AI Video kendi sayacını/çiplerini günceller " + lang);
    assert.equal(D.sekmeTik, 1, "AI Video sekmesine geçer " + lang);
    assert.equal(D.odak, t(), "odak AI Video alanında " + lang);
    assert.deepEqual(toastlar.map(x => [x.metin, x.tur]), [[M.avTasindi, "bilgi"]], lang);
    const uzun = (DISI27[lang] + " ").repeat(8).trim();
    ({ D, t, toastlar } = kur(lang, ""));
    yaz27(D, uzun); await bekle27();
    dugmeX(D.panel, M.avAc)[0].click(); await tik();
    assert.ok(t().value.length <= 300 && t().value.length >= 240, "300 sınırı, kelime sınırında " + t().value.length);
    assert.ok(uzun.startsWith(t().value) && /[^\s,;:]$/.test(t().value), "baştan kesilmiş, sonda boşluk/noktalama yok " + lang);
    assert.deepEqual(toastlar.map(x => x.metin), [M.avKisaldi.replace("{n}", "300")], "kısaltıldığı söylenir " + lang);
    for (const cevap of [false, true]) {
      ({ D, t, toastlar } = kur(lang, "AI Video'da yazdığım eski metin", () => cevap));
      yaz27(D, DISI27[lang]); await bekle27();
      const b = dugmeX(D.panel, M.avAc)[0];
      b.click(); await tik(); await tik();
      assert.equal(D.sorular.length, 1, lang);
      assert.deepEqual([D.sorular[0].baslik, D.sorular[0].metin, D.sorular[0].tamam, D.sorular[0].iptal, D.sorular[0].tehlike], [M.avSoru, M.avMetin, M.avTamam, M.ornekVazgec, true], lang);
      assert.equal(D.sorular[0].donus[0], b, "odak düğmeye döner " + lang);
      assert.equal(t().value, cevap ? DISI27[lang] : "AI Video'da yazdığım eski metin", lang);
      assert.equal(D.sekmeTik, cevap ? 1 : 0, "Vazgeç: sekme değişmez " + lang);
    }
  }
  // inceleme 5: alan yoksa (AI Video başka ekranda) sekme değişir, istem panoya kopyalanır ve toast söyler; pano yoksa/izin vermezse "taşıyamadık"
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const pano of ["ok", "red", "yok"]) {
      const toastlar = [], kopya = [];
      const D = canliDom(lang, { bekleyen: false, bilgi: { sure_sn: SURE4 }, ek: w => {
        w.ck = { toast: o => { toastlar.push(o); return { kapat() {} }; } };
        w.navigator = pano === "yok" ? {} : { clipboard: { writeText: x => { kopya.push(x); return pano === "ok" ? Promise.resolve() : Promise.reject(new Error("izin")); } } };
      } });
      yaz27(D, DISI27[lang]); await bekle27();
      dugmeX(D.panel, M.avAc)[0].click(); await tik(); await tik();
      assert.equal(D.sekmeTik, 1, "sekme değişir " + lang + " " + pano);
      assert.deepEqual(kopya, pano === "yok" ? [] : [DISI27[lang]], "istem panoda " + lang + " " + pano);
      assert.deepEqual(toastlar.map(x => [x.metin, x.tur]), [[pano === "ok" ? M.avKopya : M.avTasinmadi, "bilgi"]], "sessiz kalmaz " + lang + " " + pano);
    }
    for (const k of ["avKopya", "avTasinmadi"]) assert.ok(M[k] && !M[k].includes("'") && M[k].length <= 110, k + " " + lang);
  }
});

test("vpux27 avIstem: sığarsa aynen (kırpılmış); sığmazsa ≤ max, vekil çift bölünmez, son %20'de boşluk varsa kelime sınırı, sondaki boşluk/noktalama yok; AV_ISTEM_MAX 300 = aivideo.js alanı", () => {
  assert.deepEqual(A.avIstem("  Kısa istem  "), { metin: "Kısa istem", kisaldi: false, max: 300 });
  assert.equal(A.AV_ISTEM_MAX, 300);
  assert.ok(oku("assets/aivideo.js").includes("var konu=yazi(typeof k0==='string'?k0:g0?g0.konu:'',300,4)"), "AI Video istem alanı 300 karakter");
  const k = A.avIstem("kelime ".repeat(60));
  assert.ok(k.kisaldi && k.metin.length <= 300 && k.metin.endsWith("kelime"), k.metin.length);
  const e = A.avIstem("a".repeat(299) + "😀😀");
  assert.ok(e.metin.length <= 300 && !/[\uD800-\uDBFF]$/.test(e.metin), "vekil çift bölünmez");
  const v = A.avIstem("x".repeat(250) + " son, kelimeler; burada " + "y".repeat(80), 300);
  assert.ok(v.metin.endsWith("burada") || v.metin.endsWith("kelimeler"), v.metin.slice(-20));
  assert.deepEqual(A.avIstem(null), { metin: "", kisaldi: false, max: 300 });
  assert.equal(A.avIstem("abcdefghi jkl", 10).metin, "abcdefghi", "son %20'de boşluk: kelime sınırı");
  assert.equal(A.avIstem("abc def", 5).metin, "abc d", "boşluk uzaktaysa sert kesim (metnin çoğu kaybolmaz)");
  assert.equal(A.NIYET_MS, 400, "plan: 400 ms bekleme");
});

test("vpux27 süzgeç zamanlaması: bekleyen tur ekran değişince çalışmaz (başlatınca canlı bölge eski öneriyi duyurmaz); forma dönüşte kutu sessiz kurulur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v26(lang);
    radyoSec(D, "ikili_sec");
    yaz27(D, SOHBET27[lang]);
    gonderForm(D, SOHBET27[lang]);   // 400 ms dolmadan başlatıldı: bekleme ekranı
    await bekle27();
    assert.ok(!canliMetin(D).includes(M.n_sohbet.slice(1)), "geç kalan öneri duyurulmaz " + lang);
    const R = canliDom(lang, { bekleyen: false, bilgi: { sure_sn: SURE4 }, baslat: () => Promise.reject({ kod: "server", metin: "Sorun." }) });
    radyoSec(R, "ikili_sec");
    gonderForm(R, SOHBET27[lang]); await tik(); await tik();
    dugmeX(R.panel, M.geri)[0].click(); await tik();
    assert.equal(niyetK(R).hidden, false, "forma dönüşte istem + son biçim: kutu hemen kurulur " + lang);
    assert.ok(!canliMetin(R).includes(M.n_sohbet.slice(1)), "dönüşte kutu duyurulmaz (sessiz) " + lang);
  }
});

test("vpux27 N4.1: sonuç meta satırında biçim; bu oturumda Otomatik'le başlatılan işte '(otomatik)'; elle seçilen, kaldığı yerden süren ve revize işte ek yok; biçimsiz projede öğe yok (TR/EN)", async () => {
  const meta = D => sinifli(D.panel, "avp-sonuc-meta")[0];
  const bicimS = D => sinifli(meta(D), "avp-sonuc-bicim").map(x => x.textContent);
  const SON = ek => ({ durum: "hazir", is_id: "is-1", sahneler: [], proje: { baslik: "Kargom nerede?", bicim: "sohbet" }, puan: 9, esik: 8, tur: 1, tur_max: 3, ...ek });
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let D = v26(lang);
    gonderForm(D, "Bir yazışma"); D.olay("is", { proje: VP28_PLAN(), devam: false }); D.olay("son", SON());
    assert.deepEqual(bicimS(D), [M.metaOto.replace("{b}", M.b_sohbet)], "Otomatik: '(otomatik)' " + lang);
    assert.deepEqual(meta(D).children.map(x => x.className.split(" ").find(c => /^avp-(durum|sonuc-ek|sonuc-bicim|sonuc-neden)$/.test(c))).filter(Boolean), ["avp-durum", "avp-sonuc-bicim", "avp-sonuc-neden"], "rozet · biçim · kalite notu (süre yoksa yazılmaz) " + lang);
    D = v26(lang); radyoSec(D, "sohbet");
    gonderForm(D, "Bir yazışma"); D.olay("son", SON());
    assert.deepEqual(bicimS(D), [M.b_sohbet], "elle seçilen: ek yok " + lang);
    D = v26(lang);
    gonderForm(D, "Bir yazışma"); D.olay("is", { proje: VP28_PLAN(), devam: true }); D.olay("son", SON());
    assert.deepEqual(bicimS(D), [M.b_sohbet], "kaldığı yerden süren: ek yok (plan kartıyla aynı kural) " + lang);
    D = v26(lang);
    gonderForm(D, "Bir yazışma"); D.olay("son", SON({ proje: { baslik: "x" } }));
    assert.deepEqual(bicimS(D), [], "biçimsiz projede öğe yok " + lang);
    assert.ok(!meta(D).textContent.includes("undefined"));
    const R = canliDom(lang, { onay: () => true });   // açılışta saklı iş: kosuOto yok
    R.olay("son", SON({ proje: { baslik: "x", bicim: "burc_izgara" } }));
    assert.deepEqual(bicimS(R), [M.b_burc_izgara], "sayfa açılışında süren iş: ek yok " + lang);
    assert.ok(sinifli(R.panel, "avp-ayrinti-liste")[0].textContent.includes(M.b_burc_izgara), "Ayrıntılar'daki biçim satırı kalır " + lang);
  }
});

test("vpux27 CSS (p32, inceleme p33): Dene çipleri geniş ekranda da görünür, tek satır ve sığar (kısa etiket, kit --ck-h-sm) (AI Video'nun kayan satırı; 1280×800'de form kaydırmasız), gizli olan gizli kalır; niyet kutusu boşken yer tutmaz; 'Örnekle doldur' kuralı kalktı; bölüm dosya sonunda, amber/z-index/important/url yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux27 (p32)"), j = css.indexOf("/* ---------- vpux214 (p34)");
  assert.ok(i > 0 && j > i, "bölüm vpux214 (Projeler) bölümünden hemen önce");
  const b = css.slice(i, j);
  assert.ok(b.includes("@media (min-width:1024px){.avp-ornek-cipler:not([hidden]){display:flex}}"));
  assert.ok(!/flex-wrap:wrap/.test(b), "iki satıra sarmaz (dikey yer)");
  assert.ok(b.includes("@media (min-width:1024px){.avp-ornek-cipler>.btn.avp-ornek-cip{min-height:var(--ck-h-sm)}}"), "inceleme 4/7 (p33): geniş ekranda kit küçük düğme yüksekliği (dokunmatikte kit 44 px)");
  // vpux31a inceleme 1: 6. çip (Konu odaklı, başta) uzun etiketlerle 1280'de satırı taşırıyordu (TR 684/598, EN 718/598 px; son çip solmanın
  // altında). Sohbet ve algı testi çipleri kısaldı (Kargo / İlk bakış, Chat / First look): 6 çip TR 585/598, EN 584/598 px ile tek satıra sığar.
  // vpux33: çip satırı biçim başına değil örnek başına (ORNEK_SIRA): iki konu örneği + dört oyun örneği, Burç çipi yok (biçim listesinde kalır)
  assert.equal(A.ORNEK_SIRA.length, 6, "6 çip");
  for (const lang of ["tr", "en"]) assert.ok(A.ORNEK_SIRA.map(o => A.METIN[lang]["cip_" + o.id]).join("").length <= (lang === "en" ? 57 : 56), "inceleme 4 + vpux31a inceleme 1 + vpux33: 6 çip 1280'de tek satıra sığar (karakter toplamı eski ölçülen sınırın altında) " + lang);
  for (const lang of ["tr", "en"]) assert.ok(A.METIN[lang].cip_konu.length <= 14, "konu çipi kısa etiket " + lang);
  assert.ok(b.includes(".avp-niyet[hidden]{display:none}"));
  assert.ok(!/z-index|!important|url\(|accent|amber|#ffb71b/i.test(b));
  assert.equal(css.includes(".avp-istem-alt>.avp-ornek"), false, "ölü kural kalktı");
  const av = oku("assets/aivideo.css");
  assert.ok(av.includes("@media (min-width:1024px){.av-ornek-cipler{display:none}}") && av.includes(".av-ornek-cipler[hidden]{display:none}"), "AI Video kuralları aynı (dosya değişmedi)");
});

/* ---------- vpux214: açılışta biten iş (Y9), kayıt listesi (Y2), Projeler girişi ve açılan sonuç (GX5.1), silinmiş iş (vpux213 b) ---------- */
/* sahte sürücüye vpux214 yüzeyi: bekleyenler / acilis / devam(is_id) / liste; Projeler modülü yerine kur() seçeneklerini yakalayan saplama */
const v214 = (o = {}) => (w, D) => {
  const eski = w.SmcAvProSurucu.olustur;
  D.devamId = []; D.pj = { goster: 0, o: null };
  w.SmcAvProSurucu.olustur = x => Object.assign(eski(x), {
    bekleyenler: () => (typeof o.kayit === "function" ? o.kayit() : o.kayit || []).slice(),
    acilis: o.acilis ? () => o.acilis() : undefined,
    devam: id => { D.devam++; D.devamId.push(id); return new Promise(() => {}); },
    liste: () => new Promise(() => {}),
  });
  if (o.pj !== false) w.SmcAvProProjeler = { kur: k => { D.pj.o = k; return { goster: () => { D.pj.goster++; } }; } };
  if (o.ek) o.ek(w, D);
};

test("vpux214 Y9: açılışta kayıtlı iş bitmişse bekleme ekranı kurulmadan sonuç; görünür üst satır 'Son videon', h2 aynı; İstem satırı yok; devam çağrılmaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let coz;
    const D = canliDom(lang, { ek: v214({ kayit: ["is-1"], acilis: () => new Promise(r => { coz = r; }) }) });
    await tik();
    assert.equal(sinifli(D.panel, "avp-bekle").length, 0, "okuma sürerken bekleme ekranı yok " + lang);
    const yk = sinifli(D.panel, "avp-acilis")[0];
    assert.equal(yk.textContent, M.acilisYukleniyor); assert.equal(yk.attrs.role, "status");
    coz({ tur: "son", sonuc: { ...SONUC, girdi_bicim: "oto", proje: { ...SONUC.proje, bicim: "ikili_sec" } } }); await tik(); await tik();
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, lang);
    assert.equal(sinifli(D.panel, "avp-bekle").length, 0, lang);
    assert.equal(D.devam, 0);
    assert.equal(sinifli(D.panel, "avp-sonuc-ust")[0].textContent, M.sonVideon);
    assert.equal(bul(D.panel, x => x.id === "avp-baslik")[0].textContent, M.sonVideon);
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, SONUC.proje.baslik);
    assert.ok(sinifli(D.panel, "avp-sonuc-bicim")[0].textContent.includes(lang === "tr" ? "otomatik" : "auto"), "N4.1 kalıcı: girdi_bicim oto → (otomatik) " + lang);
    assert.equal(bul(D.panel, x => x.tag === "dt" && x.textContent === M.aIstem).length, 0, "bu oturumun istemi bu işin değil");
    assert.equal(birincilX(D.panel).length, 1, "tek amber İndir " + lang);
  }
});

test("vpux214 Y9/Y2: süren iş varsa devam(o iş), kayıt kalmadıysa sessizce form; eski sürücüde (acilis yok) eski yol; hata 'Kaldığı yerden dene' hatadaki işi sürdürür", async () => {
  const D = canliDom("tr", { ek: v214({ kayit: ["is-9", "is-2"], acilis: () => Promise.resolve({ tur: "devam", is_id: "is-2" }) }) });
  await tik(); await tik();
  assert.deepEqual(D.devamId, ["is-2"]);
  assert.equal(sinifli(D.panel, "avp-bekle").length, 1);
  const Y = canliDom("tr", { ek: v214({ kayit: ["is-3"], acilis: () => Promise.resolve({ tur: "yok" }) }) });
  await tik(); await tik();
  assert.equal(sinifli(Y.panel, "avp-form").length, 1); assert.equal(Y.devam, 0);
  assert.equal(bul(Y.panel, x => x.tag === "p" && /ck-uyari/.test(x.className)).length, 0, "silinen kayıt için uyarı yok");
  const K = canliDom("tr", { ek: v214({ kayit: [] }) });
  assert.equal(sinifli(K.panel, "avp-form").length, 1, "kayıt yoksa hemen form (okuma yok)");
  /* hata: kayıt listesinde olan iş → Kaldığı yerden dene o işi sürdürür */
  let kayit = [];
  const H = canliDom("tr", { bekleyen: false, ek: v214({ kayit: () => kayit }), baslat: () => { kayit = ["is-7", "is-1"]; return Promise.reject({ kod: "ag", metin: "x", is_id: "is-1" }); } });
  gonderForm(H); await tik();
  const k = sinifli(H.panel, "ck-durum--hata")[0];
  assert.equal(birincilX(k)[0].textContent, A.METIN.tr.devamDene);
  birincilX(k)[0].click();
  assert.deepEqual(H.devamId, ["is-1"], "en yeni değil, hatadaki iş");
});

test("vpux213 b: kayıtlı iş başka cihazda silinmişse (iş kimlikli not_found) VP-404 'bu hesapta açık değil' değil, formda yumuşak bilgi (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod: "not_found", metin: "Viral Pro bu hesapta açık değil.", is_id: "is-1" }) });
    gonderForm(D); await tik();
    assert.equal(sinifli(D.panel, "ck-durum--hata").length, 0, lang);
    assert.equal(sinifli(D.panel, "avp-form").length, 1, lang);
    assert.ok(D.panel.textContent.includes(M.silinmis), lang);
    assert.ok(!D.panel.textContent.includes("VP-404"), lang);
    /* iş kimliksiz not_found (Pro kapalı) eskisi gibi hata */
    const K = canliDom(lang, { bekleyen: false, baslat: () => Promise.reject({ kod: "not_found", metin: "x" }) });
    gonderForm(K); await tik();
    assert.equal(sinifli(K.panel, "ck-durum--hata").length, 1, lang);
  }
});

test("vpux214 inceleme 2: ücretsiz tekrar / Geliştir'in kaynağı başka cihazda silinmişse (yonet not_found + kaynak_is) VP-404 değil, formda yumuşak bilgi; kayıt unutulur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], unutulan = [];
    const ek = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), {
      tekrar: id => Promise.reject({ kod: "not_found", metin: "Viral Pro bu hesapta açık değil.", http: 404, kaynak_is: id }), unut: id => { unutulan.push(id); } }); };
    const D = canliDom(lang, { bekleyen: false, ek, baslat: () => Promise.reject({ kod: "ariza", metin: "x", is_id: "is-1", ek: { deneme_hak: 1 } }) });
    gonderForm(D); await tik();
    birincilX(sinifli(D.panel, "ck-durum--hata")[0])[0].click(); await tik();   // ücretsiz tekrar → kaynak silinmiş
    assert.equal(sinifli(D.panel, "ck-durum--hata").length, 0, lang);
    assert.equal(sinifli(D.panel, "avp-form").length, 1, lang);
    assert.ok(D.panel.textContent.includes(M.silinmis), lang);
    assert.ok(!D.panel.textContent.includes("VP-404"), lang);
    assert.deepEqual(unutulan, ["is-1"], lang);
  }
});

test("vpux214 GX5.1: formun üstünde 'Projeler' (btn-cizgi btn-kucuk, amber değil, tek birincil Başlat); basınca istem bellekte kalır ve Projeler açılır; modül/uç yoksa düğme yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: false, ek: v214() });
    const pb = sinifli(D.panel, "avp-projeler-git");
    assert.equal(pb.length, 1, lang);
    assert.equal(pb[0].textContent, M.projeler);
    assert.ok(/\bbtn-cizgi\b/.test(pb[0].className) && /\bbtn-kucuk\b/.test(pb[0].className) && !("data-birincil" in pb[0].attrs));
    assert.equal(birincilX(D.panel).length, 1, "tek amber Başlat " + lang);
    const gv = sinifli(D.panel, "avp-govde")[0];
    const sira = gv.children.map(x => x.className);
    assert.ok(sira.indexOf("avp-form-arac") === sira.indexOf("av-yazi avp-aciklama") + 1 && sira.indexOf("avp-form-arac") < sira.indexOf("avp-form"), "açıklamanın altında, formun üstünde " + lang);
    const ta = bul(D.panel, x => x.tag === "textarea")[0];
    ta.value = "yarım istem";
    pb[0].click();
    assert.equal(D.pj.goster, 1);
    D.pj.o.forma(false);
    assert.equal(bul(D.panel, x => x.tag === "textarea")[0].value, "yarım istem", "Forma dön: istem yerinde " + lang);
    assert.equal(D.pj.o.kaynak, PRO_CEKIRDEK.KAYNAK);
    const Y = canliDom(lang, { bekleyen: false, ek: v214({ pj: false }) });
    assert.equal(sinifli(Y.panel, "avp-projeler-git").length, 0, "modül yoksa giriş yok " + lang);
  }
});

test("vpux214 GX5.1: Projeler'den açılan iş sonuç ekranında '‹ Projeler' dönüşüyle; başlık yedeği liste başlığı (istem değil), İstem satırı yok; Yeni Pro video → Geri al dönüşü korur; denetim taslağında da dönüş (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { bekleyen: false, ek: (w, X) => { v214()(w, X); indirOrtam(w, X); } });
    sonIstemYaz(D, "formda yarım istem");
    D.pj.o.ac({ ...SONUC, proje: { bicim: "ikili_sec" }, liste_baslik: "Listedeki ad" });
    const g = sinifli(D.panel, "avp-projelere");
    assert.equal(g.length, 1, lang); assert.equal(g[0].textContent, M.projeler); assert.ok(/\bbtn-metin\b/.test(g[0].className));
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, "Listedeki ad");
    assert.equal(bul(D.panel, x => x.tag === "dt" && x.textContent === M.aIstem).length, 0);
    assert.equal(sinifli(D.panel, "avp-sonuc-ust").length, 0, "'Son videon' yalnız açılışta");
    g[0].click(); assert.equal(D.pj.goster, 2, "1: formdaki giriş, 2: sonuçtaki dönüş");
    D.pj.o.ac({ ...SONUC });
    dugmeX(D.panel, M.yeni)[0].click(); await tik();
    D.toastlar[0].o.eylemFn();
    assert.equal(sinifli(D.panel, "avp-projelere").length, 1, "Geri al sonrası da Projeler dönüşü " + lang);
    D.pj.o.ac({ durum: "taslak", taslak_neden: "denetim", is_id: "is-4", proje: { bicim: "burc_izgara" }, sahneler: [], denetim_kodlari: ["burc_isaret"] });
    assert.equal(sinifli(D.panel, "avp-dnt").length, 1);
    assert.equal(sinifli(D.panel, "avp-projelere").length, 1, "denetim taslağında da dönüş " + lang);
  }
});
/* form üzerinden sonIstem yazar (gönderim olmadan): Projeler düğmesi istemi belleğe alır */
function sonIstemYaz(D, x) {
  const ta = bul(D.panel, y => y.tag === "textarea")[0];
  ta.value = x;
  sinifli(D.panel, "avp-projeler-git")[0].click();
}

test("vpux214 → vpux33 ?v: vp-kapi V p35 / VC p53 / VA p64 / VK p11 / VJ p6 / VD p7 / VS p4 (Projeler, devam ve ses arayüzden önce), HTML p75; KP'de dosya adı birleştirilerek kalır", () => {
  const kapi = oku("assets/aivideo-vp-kapi.js");
  assert.ok(kapi.includes("var V = 'p56', VC = 'p59', VA = 'p83', VK = 'p23', VJ = 'p14', VD = 'p14', VS = 'p4'"));
  assert.ok(kapi.indexOf("'-ses.js?v=' + VS") > kapi.indexOf("'-devam.js?v=' + VD") && kapi.indexOf("'-ses.js?v=' + VS") < kapi.indexOf("'-arayuz.js?v=' + VA"));
  assert.ok(kapi.indexOf("'-devam.js?v=' + VD") > kapi.indexOf("'-projeler.js?v=' + VJ") && kapi.indexOf("'-devam.js?v=' + VD") < kapi.indexOf("'-arayuz.js?v=' + VA"));
  assert.ok(kapi.indexOf("'-projeler.js?v=' + VJ") > kapi.indexOf("'-surucu.js?v=' + V") && kapi.indexOf("'-projeler.js?v=' + VJ") < kapi.indexOf("'-arayuz.js?v=' + VA"));
  assert.equal(kapi.includes("aivideo-pro"), false);
  for (const h of ["ai-video.html", "en/ai-video.html"]) for (const e of ["p95", "p94", "p93", "p92", "p91", "p90", "p89", "p88", "p87", "p86", "p85", "p84", "p83", "p82", "p81", "p80", "p79", "p78", "p77", "p76", "p75", "p74", "p73", "p72", "p71", "p70", "p69", "p68", "p67", "p66", "p65", "p64", "p63", "p62", "p61", "p60", "p59", "p58", "p57", "p56", "p55", "p54", "p53", "p52", "p51", "p50"]) assert.ok(!oku(h).includes("aivideo-vp-kapi.js?v=" + e + "\""), h + " " + e);
});

// ---------------------------------------------------------------- vpux29: sonuç düzeni ----------------------------------------------------------------
const V29_ID = "0f1e2d3c-4b5a-4697-8877-665544332211";
const V29 = (ek = {}) => ({ ...SONUC, is_id: V29_ID, puan: 8.4, esik: 7.5, tur: 2, tur_max: 3, proje: { baslik: "Kahve mi çay mı", bicim: "ikili_sec" },
  sahneler: [4, 5, 5, 4].map((sure, i) => ({ id: "s" + i, sure, veri: {}, kod: "sahne(function(){})" })), ...ek });
const v29Sahne = (n, sure) => Array.from({ length: n }, (_, i) => ({ id: "s" + i, sure, veri: {}, kod: "sahne(function(){})" }));
const ayrinti = D => sinifli(D.panel, "avp-ayrinti")[0];
const digerOge = D => bul(sinifli(D.panel, "avp-sonuc-diger")[0], x => cocukSinif(x, "ck-acilir__oge"));
const ogeAd = x => (sinifli(x, "avp-diger-ad")[0] || x).textContent;   // inceleme 8: kapak öğesinde ikinci satır (gerekçe) var
const v29Pano = (yaz = () => Promise.resolve()) => (w, D) => {
  ax9Ortam()(w, D); D.pano = [];
  w.navigator = { clipboard: { writeText: x => { D.pano.push(x); return yaz(x); } } };
};

test("vpux29 Y5 ara çözüm: temas örneklemesi dışında sahne kalırsa 'Kalite kontrolünden geçti' yazılmaz — 18 sahneli İkili seç, 14 sahneli burç; 4 sahnede yazılır (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const neden = r => { const D = canliDom(lang); D.olay("son", r); return sinifli(D.panel, "avp-sonuc-neden").map(x => x.textContent); };
    assert.deepEqual(neden(V29()), [M.hazirNeden], "4 sahne: hepsi temas sayfasında " + lang);
    assert.deepEqual(neden(V29({ sahneler: v29Sahne(18, 1.5) })), [], "18 sahneli İkili seç: 6 sahne görülmedi " + lang);
    assert.deepEqual(neden(V29({ proje: { baslik: "Burçlar", bicim: "burc_izgara" }, sahneler: v29Sahne(14, 2) })), [], "14 sahneli burç " + lang);
    assert.deepEqual(neden(V29({ puan: 6 })), [], "eşik altı zaten yazmaz " + lang);
  }
  // çekirdek eskiyse (gorulmeyen yok) iddia edilmez
  const D = canliDom("tr", { ek: w => { w.SmcAvPro = Object.freeze({ ...PRO_CEKIRDEK, gorulmeyen: undefined }); } });
  D.olay("son", V29());
  assert.equal(sinifli(D.panel, "avp-sonuc-neden").length, 0);
  // sunucuya giden ölçüm değişmedi: arayüz yalnız okur
  assert.equal(/gorulmeyen/.test(oku("assets/aivideo-pro-surucu.js")), false, "sürücü (SR) dokunulmadı");
});

test("vpux29 yardımcılar: sayiYaz (TR virgül, en çok bir hane), ayrintiOzet (verisi olan parçalar, tekil), kisaIs, dosyaAdi kapak eki", () => {
  assert.equal(A.sayiYaz(8.4, false), "8,4"); assert.equal(A.sayiYaz(8.4, true), "8.4"); assert.equal(A.sayiYaz(7.55, false), "7,6"); assert.equal(A.sayiYaz(9, false), "9");
  const T = A.METIN.tr, E = A.METIN.en;
  assert.equal(A.ayrintiOzet({ puan: 8.4, tur: 2, tur_max: 3 }, 4, T, false).join(" · "), "Kalite 8,4 · 2 tur · 4 sahne");
  assert.equal(A.ayrintiOzet({ puan: 8.4, tur: 2, tur_max: 3 }, 4, E, true).join(" · "), "Quality 8.4 · 2 rounds · 4 scenes");
  assert.equal(A.ayrintiOzet({ tur: 1, tur_max: 3 }, 1, E, true).join(" · "), E.ayTur1 + " · " + E.aySahne1, "tekil; puan yoksa parça yok");
  assert.deepEqual(A.ayrintiOzet({}, 0, T, false), []);
  assert.equal(A.ayrintiOzet({ tur: 5, tur_max: 3 }, 0, T, false)[0], "3 tur", "tur tavanı aşmaz");
  assert.equal(A.kisaIs(V29_ID), "0f1e2d3c…"); assert.equal(A.kisaIs("is-1"), "is-1"); assert.equal(A.kisaIs(null), "");
  assert.equal(A.dosyaAdi("Kahve mi çay mı?", "jpg", "kapak"), "kahve-mi-cay-mi-viral-pro-kapak.jpg");
  assert.equal(A.dosyaAdi("", "jpg", "kapak"), "viral-pro-kapak.jpg");
  assert.equal(A.dosyaAdi("Kahve", "mp4"), "kahve-viral-pro.mp4", "ek yoksa eski ad");
});

test("vpux29 U5.1/U5.2: Ayrıntılar sağ sütunda yıldızların altında, details.st-acilir + özet 'Kalite 8,4 · 2 tur · 4 sahne' (ayraç okunmaz); ≥861 açık, dar ekranda kapalı (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang);
    D.olay("son", V29());
    const ay = ayrinti(D), sag = sinifli(D.panel, "avp-sonuc-sag")[0];
    assert.equal(ay.tag, "details"); assert.equal(ay.className, "st-acilir avp-ayrinti");
    assert.equal(sag.children[sag.children.length - 1], ay, "sağ sütunun son öğesi " + lang);
    const gbI = sag.children.findIndex(c => cocukSinif(c, "avp-geri")), ayI = sag.children.indexOf(ay);
    assert.ok(gbI >= 0 && gbI < ayI, "geri bildirimin (yıldızlar) altında " + lang);
    const sm = ay.children[0];
    assert.equal(sm.tag, "summary");
    assert.equal(sinifli(sm, "avp-ayrinti-ad")[0].textContent, M.ayrinti);
    const oz = sinifli(sm, "st-ozet")[0];
    assert.equal(oz.textContent, lang === "tr" ? "Kalite 8,4 · 2 tur · 4 sahne" : "Quality 8.4 · 2 rounds · 4 scenes");
    assert.ok(sinifli(oz, "avp-ayrac").every(x => x.attrs["aria-hidden"] === "true") && sinifli(oz, "avp-ayrac").length === 2, "ayraç okunmaz " + lang);
    assert.equal(cocukSinif(ay.children[1], "st-acilir-ic"), true);
    assert.equal(ay.open, false, "matchMedia yok/dar: kapalı " + lang);
    // puan TR ondalık virgülle
    const dd = bul(ay, x => x.tag === "dd").map(x => x.textContent);
    assert.ok(dd.includes(f29(M.puanDeger, { p: lang === "tr" ? "8,4" : "8.4", e: lang === "tr" ? "7,5" : "7.5" })), lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-alt").length, 0, "alttaki Yeni Pro video bloğu kalktı " + lang);
    const G = canliDom(lang, { ek: w => { w.matchMedia = q => ({ matches: /min-width: 861px/.test(q) }); } });
    G.olay("son", V29());
    assert.equal(ayrinti(G).open, true, "geniş ekranda açık başlar (sağ sütun boş kalmaz) " + lang);
  }
  const css = oku("assets/aivideo-pro.css");
  for (const x of [".avp-ayrinti summary{cursor:pointer", ".avp-ayrinti summary:focus-visible", ".avp-ayrinti summary{min-block-size", ".avp-sonuc-alt{margin:0}"]) assert.equal(css.includes(x), false, "eski kural kalktı: " + x);
});
const f29 = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

test("vpux29 GX1.6: İş no kısaltılmış + 'Kopyala' (btn-metin) → panoya tam numara + toast; olmazsa toast numarayı söyler; yedek çizim satırı sayı (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v29Pano() });
    D.olay("son", V29({ sahneler: V29().sahneler.map((s, i) => ({ ...s, yedek: i < 2 })) }));
    const ay = ayrinti(D), dts = bul(ay, x => x.tag === "dt"), dds = bul(ay, x => x.tag === "dd");
    const ii = dts.findIndex(x => x.textContent === M.aIs), idd = dds[ii];
    assert.equal(sinifli(idd, "avp-is-kisa")[0].textContent, "0f1e2d3c…", "kısaltılmış " + lang);
    const kp = sinifli(idd, "avp-is-kopyala")[0];
    assert.equal(kp.textContent, M.kopyala); assert.equal(kp.attrs["aria-label"], M.isKopyala);
    assert.ok(cocukSinif(kp, "btn-metin") && cocukSinif(kp, "btn-kucuk") && !("data-birincil" in kp.attrs), lang);
    kp.click(); await tik(); await tik();
    assert.deepEqual(D.pano, [V29_ID], "panoya tam numara " + lang);
    assert.equal(D.toastlar.at(-1).o.metin, M.kopyalandi);
    const yi = dts.findIndex(x => x.textContent === M.aYedek);
    assert.equal(dds[yi].textContent, "2", "yedek çizim satırı sayı " + lang);
    assert.equal(M.aYedek, lang === "tr" ? "Yedek çizimle tamamlanan sahneler" : "Scenes finished with a backup drawing");
    assert.equal(/Basit düzende/.test(JSON.stringify(A.METIN)), false, "eski ad kalmadı");
    const H = canliDom(lang, { ek: v29Pano(() => Promise.reject(new Error("izin"))) });
    H.olay("son", V29());
    sinifli(H.panel, "avp-is-kopyala")[0].click(); await tik(); await tik();
    assert.equal(H.toastlar.at(-1).o.metin, f29(M.kopyalanmadi, { id: V29_ID }), "kopyalanamadı: numara toast'ta " + lang);
    assert.equal(H.toastlar.at(-1).o.sure, 0, "inceleme 5: kalıcı (6 sn'de kaybolmaz) " + lang);
    assert.equal("sure" in D.toastlar.at(-1).o, false, "başarı toast'u olağan süre " + lang);
  }
});

test("vpux29 U5.3: 'Yeni Pro video' kart başlığının sağında (btn-cizgi btn-kucuk, amber değil), onaysız (vpux214: toast + Geri al); ≤560'ta Diğer menüsünün ilk öğesi (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: indirOrtam });
    D.olay("son", V29());
    const ub = sinifli(D.panel, "avp-sonuc-bas")[0], y = ub.children.at(-1);
    assert.equal(y.textContent, M.yeni); assert.equal(y.className, "btn btn-cizgi btn-kucuk avp-sonuc-yeni");
    assert.equal(birincilX(D.panel).length, 1, "tek birincil İndir " + lang);
    const mo = digerOge(D)[0];
    assert.equal(ogeAd(mo), M.yeni); assert.ok(cocukSinif(mo, "avp-diger-yeni-oge"));
    y.click();
    assert.equal(D.sorular.length, 0, "onay sorulmaz " + lang);
    assert.ok(sinifli(D.panel, "avp-form")[0], "form açıldı " + lang);
    assert.equal(D.toastlar.at(-1).o.eylem, M.geriAl);
    D.toastlar.at(-1).o.eylemFn();
    assert.ok(sinifli(D.panel, "avp-sonuc")[0], "Geri al sonucu getirir " + lang);
    digerOge(D)[0].click();
    assert.equal(D.sorular.length, 0); assert.ok(sinifli(D.panel, "avp-form")[0], "menü öğesi aynı yol " + lang);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes("@media (max-width:560px){.avp-sonuc-bas{grid-template-columns:minmax(0,1fr)}.avp-sonuc-bas>.avp-sonuc-yeni{display:none}.avp-diger-yeni{display:block}}"));
  assert.ok(css.includes(".avp-diger-yeni{display:none}"));
});

test("vpux29 GX1.2: Diğer ▾ — kit ck-acilir + data-ck-acilir-liste (1.3.1), ad 'Diğer işlemler', panel gizli, kit başlatılır; öğeler koşullu (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: v214({ ek: (w, Dd) => { ax9Ortam()(w, Dd); Dd.bas = []; w.ck.baslat = k => Dd.bas.push(k); } }) });
    gonderForm(D, "Kahve mi çay mı, iki seçenekli");
    D.olay("son", V29());
    const k = sinifli(D.panel, "avp-sonuc-diger")[0], b = k.children[0], p = k.children[1];
    assert.equal(k.className, "ck-acilir avp-sonuc-diger");
    assert.equal(b.textContent, M.diger); assert.equal(b.attrs["aria-label"], M.digerAd);
    assert.ok("data-ck-acilir" in b.attrs && "data-ck-acilir-liste" in b.attrs, "kit salt eylem listesi " + lang);
    assert.equal(b.attrs["aria-controls"], p.id); assert.equal(b.attrs["aria-expanded"], "false");
    assert.equal(p.className, "ck-acilir__panel"); assert.equal(p.hidden, true);
    assert.equal(cocukSinif(b, "btn-cizgi") && !("data-birincil" in b.attrs), true, "ikincil " + lang);
    assert.deepEqual(D.bas, [sinifli(D.panel, "avp-sonuc")[0]], "ck.baslat(kart) " + lang);
    assert.deepEqual(digerOge(D).map(ogeAd), [M.yeni, M.kapakIndir, M.kareIndir, M.yatayIndir, M.baskaBicim, M.projeler, M.isKopyala], lang + " (vpux217: kenarlıklı oranlar kapaktan sonra)");
    const arac = sinifli(D.panel, "avp-sonuc-arac")[0];
    assert.deepEqual(arac.children.filter(c => !c.hidden).map(c => c.className.split(" ").pop()), ["avp-indir", "avp-paylas", "avp-sonuc-diger"], "satır: İndir · Paylaş veya planla · Diğer " + lang);
    // Projeler öğesi Projeler ekranını açar
    bul(k, x => cocukSinif(x, "avp-diger-projeler"))[0].click();
    assert.equal(D.pj.goster, 1, lang);
  }
  // istem bu oturumda bilinmiyorsa (açılışta gelen iş) başka biçim yok; tek biçimde yok; Projeler modülü yoksa yok; sahne çizicisi yoksa kapak yok
  const M = A.METIN.tr;
  const a = canliDom("tr"); a.olay("son", V29());
  assert.deepEqual(digerOge(a).map(ogeAd), [M.yeni, M.isKopyala]);
  const t = canliDom("tr", { bekleyen: false, bilgi: { bicim: ["ikili_sec"] } }); gonderForm(t); t.olay("son", V29());
  assert.equal(digerOge(t).some(x => ogeAd(x) === M.baskaBicim), false, "tek biçim");
  const z = canliDom("tr", { bekleyen: false }); gonderForm(z); z.olay("son", V29({ is_id: "" }));
  assert.equal(digerOge(z).some(x => ogeAd(x) === M.isKopyala), false, "iş no yoksa kopyalama yok");
});

test("vpux29 N4.2 + inceleme 1/7: 'Aynı istemle başka biçim' — form istemi korur, ilk somut biçim seçili, önceki biçim ve Otomatik aria-disabled (seçilemez, önerilmez), istek 'oto' değil, biçim satırı açık, rolsüz bilgi kutusu grubun açıklaması, Geri al (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { bekleyen: false, ek: indirOrtam });
    gonderForm(D, "Kahve mi çay mı, iki seçenekli");
    D.olay("son", V29());
    bul(D.panel, x => cocukSinif(x, "avp-diger-bicim"))[0].click();
    assert.equal(D.sorular.length, 0);
    const fm = sinifli(D.panel, "avp-form")[0];
    assert.ok(fm, "form " + lang);
    assert.equal(istemAlan(D).value, "Kahve mi çay mı, iki seçenekli", "istem korunur " + lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["konu"], "ilk seçilebilir hazır biçim (Otomatik aynı biçime düşebilir; vpux31a: Konu odaklı ilk) " + lang);
    const bd = sinifli(fm, "avp-bicim-ac")[0];
    assert.equal(bd.open, true, "biçim satırı açık " + lang);
    const r = bul(sinifli(D.panel, "avp-bicim")[0], x => x.tag === "input" && x.value === "ikili_sec")[0];
    assert.equal(r.attrs["aria-disabled"], "true", "önceki biçim pasif " + lang);
    const kart = bul(fm, x => x.tag === "label" && x.children.includes(r))[0];
    assert.ok("data-pasif" in kart.attrs);
    assert.ok(gorunurMetin(kart).join(" ").includes(M.oncekiBicim), "gerekçe kartta " + lang);
    assert.deepEqual(bul(sinifli(D.panel, "avp-bicim")[0], x => x.tag === "input" && x.attrs["aria-disabled"] === "true").map(x => x.value), ["oto", "ikili_sec"], "önceki biçim + Otomatik " + lang);
    const ro = bul(sinifli(D.panel, "avp-bicim")[0], x => x.tag === "input" && x.value === "oto")[0], ko = bul(fm, x => x.tag === "label" && x.children.includes(ro))[0];
    assert.ok(gorunurMetin(ko).join(" ").includes(M.otoPasif), "Otomatik'in gerekçesi kartta " + lang);
    // tık durdurulur; change gelse bile seçim değişmez
    let dur = false; for (const fn of r._d.click || []) fn({ preventDefault() { dur = true; } });
    assert.equal(dur, true, "tık durdurulur " + lang);
    const b = sinifli(fm, "ck-uyari")[0];
    assert.ok(b && !cocukSinif(b, "ck-uyari--uyari") && bul(b, x => x.attrs.role).length === 0, "rolsüz nötr kutu " + lang);
    assert.equal(sinifli(b, "ck-uyari__baslik")[0].textContent, M.baskaBicimForm);
    const fs = sinifli(D.panel, "avp-bicim")[0], ids = (fs.attrs["aria-describedby"] || "").split(" ");
    assert.ok(ids.length && ids.every(id => bul(b, x => x.id === id).length === 1), "inceleme 7: kutu biçim grubunun açıklaması " + lang);
    assert.equal(D.toastlar.at(-1).o.eylem, M.geriAl, "vpux214 Geri al aynen " + lang);
    // istem niyet süzgeci önceki biçimi önermez
    yaz27(D, lang === "tr" ? "Kahve mi çay mı? İki seçenek, hangisi?" : "Coffee or tea? Two options, which one?");
    await bekle27();
    assert.equal(sinifli(D.panel, "avp-niyet").filter(x => !x.hidden && x.children.length).length, 0, "pasif biçime geç önerisi yok " + lang);
    D.toastlar.at(-1).o.eylemFn();
    assert.ok(sinifli(D.panel, "avp-sonuc")[0], "Geri al sonucu getirir " + lang);
    // düz Yeni Pro video sonrası pasif kart yok
    dugmeX(D.panel, M.yeni)[0].click();
    assert.equal(bul(D.panel, x => x.tag === "input" && x.attrs["aria-disabled"] === "true" && (x.value === "ikili_sec" || x.value === "oto")).length, 0, lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "düz formda Otomatik varsayılan " + lang);
    assert.equal(istemAlan(D).value, "", "Yeni Pro video istemi temizler " + lang);
  }
  // başlatılan istek somut başka biçimle gider ('oto' değil); Dene çipi Otomatik'e döndürmez
  const D = canliDom("tr", { bekleyen: false, ek: indirOrtam });
  gonderForm(D, "Kahve mi çay mı, iki seçenekli");
  D.olay("son", V29());
  bul(D.panel, x => cocukSinif(x, "avp-diger-bicim"))[0].click();
  const fm = sinifli(D.panel, "avp-form")[0];
  for (const fn of fm._d.submit || []) fn({ preventDefault() {} });
  assert.equal(D.baslat.at(-1).bicim, "konu", "istek önceki biçim ya da 'oto' değil (vpux31a: ilk seçilebilir Konu odaklı)");
  assert.equal(D.baslat.at(-1).istem, "Kahve mi çay mı, iki seçenekli");
  const A_ = oku("assets/aivideo-pro-arayuz.js");
  const dol = A_.slice(A_.indexOf("const doldur = o =>"), A_.indexOf("(cipler.length ? cipler"));
  assert.ok(dol.length > 50 && !/bicimSecildi|radyolar|OTO/.test(dol) && !A_.includes("cipSecti"), "çip biçime hiç dokunmaz (video3 F1): Otomatik'e de döndürmez");
});

test("vpux29 Diğer › Kapak görselini indir: paylaşım kartıyla aynı 1080×1920 JPEG, '-viral-pro-kapak.jpg', durum satırı; kapak çıkmazsa tek cümle (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: vpux21Ortam() });
    D.olay("son", V29());
    await urlSay(D, async () => {
      bul(D.panel, x => cocukSinif(x, "avp-diger-kapak"))[0].click();
      await bekleKos(() => D.indirAd.length === 1);
    });
    assert.deepEqual(D.indirAd, ["kahve-mi-cay-mi-viral-pro-kapak.jpg"], lang);
    assert.deepEqual(D.kapakIstek, [{ w: 1080, h: 1920, tur: "image/jpeg", q: 0.9 }]);
    assert.ok(await bekleKos(() => D.toastlar.some(t => t.o.metin === M.kapakIndi && t.o.tur === "basari")), "inceleme 6: toast (Kopyala ile aynı yer) " + lang);
    assert.equal(D.yayinAc.length, 0, "paylaşım kartı açılmaz " + lang);
    const Y = canliDom(lang, { ek: vpux21Ortam({ toBlob: false }) });
    Y.olay("son", V29());
    bul(Y.panel, x => cocukSinif(x, "avp-diger-kapak"))[0].click();
    assert.ok(await bekleKos(() => Y.toastlar.some(t => t.o.metin === M.kapakYok), 4000), lang);
    assert.equal(Y.indirAd.length, 0);
    // inceleme 8: önizleme açılmadı → Oynat gizli, kapak öğesi aria-disabled + görünür gerekçe (ad aria-label'da, gerekçe açıklama)
    const N = canliDom(lang, { ek: vpux21Ortam() });
    N.olay("son", V29({ sahneler: [] }));
    await tik(); await tik();
    const ko = bul(N.panel, x => cocukSinif(x, "avp-diger-kapak"))[0], not = sinifli(ko, "avp-diger-not")[0];
    assert.equal(ko.attrs["aria-disabled"], "true", lang);
    assert.equal(not.hidden, false); assert.equal(not.textContent, M.kapakOnizYok);
    assert.equal(ko.attrs["aria-label"], M.kapakIndir); assert.equal(ko.attrs["aria-describedby"], not.id);
    assert.equal(sinifli(N.panel, "avp-oynat-ust")[0].hidden, true, "Oynat gizli " + lang);
    ko.click();   // kit yüklüyse tık durur; yedek yolda gerekçe toast'ta
    assert.ok(await bekleKos(() => N.toastlar.some(t => t.o.metin === M.kapakOnizYok)), lang);
    // önizleme açıldıysa öğe etkin, gerekçe gizli
    const E = canliDom(lang, { ek: vpux21Ortam() }); E.olay("son", V29()); await tik(); await tik();
    const ke = bul(E.panel, x => cocukSinif(x, "avp-diger-kapak"))[0];
    assert.equal("aria-disabled" in ke.attrs, false); assert.equal(sinifli(ke, "avp-diger-not")[0].hidden, true);
  }
  // inceleme 9: önizlemenin hazır olması da süre yarışında (host yanıt vermezse düğme ölü kalmaz)
  const AR = oku("assets/aivideo-pro-arayuz.js"), i = AR.indexOf("async function kapakIndir"), blok = AR.slice(i, AR.indexOf("\n    }\n", i));
  assert.ok(/Promise\.resolve\(O\.hazir\)\.then[^]*Promise\.race\(\[is, /.test(blok), "hazir yarışın içinde");
});

test("vpux29 GX1.2: Oynat önizlemenin ortasında 56 px yuvarlak düğme; ad aria-label Oynat ↔ Durdur, şekil data-oynuyor; satırda metinli Oynat yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: ax9Ortam() });
    D.olay("son", V29({ sahneler: [{ id: "s1", sure: 0.3, veri: {}, kod: "sahne(function(){})" }] }));
    const on = sinifli(D.panel, "avp-onizleme")[0], b = sinifli(on, "avp-oynat-ust")[0];
    assert.ok(b && b.tag === "button" && cocukSinif(b, "btn-cizgi"), lang);
    assert.equal(b.textContent, "", "metin yok (ad aria-label'da) " + lang);
    assert.equal(b.attrs["aria-label"], M.oynat);
    assert.equal(sinifli(b, "avp-oynat-ikon")[0].attrs["aria-hidden"], "true");
    assert.equal(dugmeX(sinifli(D.panel, "avp-sonuc-arac")[0], M.oynat).length, 0, "satırda metinli Oynat yok " + lang);
    b.click();
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.durdur), "oynarken Durdur " + lang);
    assert.ok("data-oynuyor" in b.attrs);
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.oynat), "bitince Oynat " + lang);
    assert.equal("data-oynuyor" in b.attrs, false);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".btn.avp-oynat-ust{position:absolute;inset-block-start:50%;inset-inline-start:50%;translate:-50% -50%;width:3.5rem;min-width:0;height:3.5rem;"), "56 px, ortada");
  assert.ok(css.includes(".avp-onizleme{position:relative}"));
  assert.ok(css.includes(".avp-oynat-ust[data-oynuyor] .avp-oynat-ikon{"), "şekil değişir (renk değil)");
  assert.ok(css.includes(".btn.avp-oynat-ust[data-oynuyor]{inset-block:auto var(--s2);inset-inline:auto var(--s2);translate:none;width:2.75rem;height:2.75rem}"), "inceleme 4: oynarken köşede, 44 px");
  assert.ok(css.includes(".btn.avp-oynat-ust[hidden]{display:none}"));
});

test("vpux29 inceleme 4: tuvale tık da oynatır/durdurur (düğme klavye yolu) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: ax9Ortam() });
    D.olay("son", V29({ sahneler: [{ id: "s1", sure: 0.3, veri: {}, kod: "sahne(function(){})" }] }));
    const cv = sinifli(D.panel, "avp-tuval")[0], b = sinifli(D.panel, "avp-oynat-ust")[0];
    for (const fn of cv._d.click || []) fn({});
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.durdur), lang);
    for (const fn of cv._d.click || []) fn({});
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.oynat), "ikinci tık durdurur " + lang);
  }
});

test("vpux29 inceleme 2: menuYonu — aşağıda sığmıyor ve yukarıda daha çok yer varsa 'yukari'; ölçü yoksa aşağı; CSS data-yon (≤860 sabit kuralı kalktı)", () => {
  const o = { ph: 200, vh: 844, ustPay: 56, altPay: 72 };
  assert.equal(A.menuYonu({ ...o, ust: 700, alt: 744 }), "yukari", "yapışık satır: yukarı");
  assert.equal(A.menuYonu({ ...o, ust: 300, alt: 344 }), "", "ekranın üst yarısında: aşağı");
  assert.equal(A.menuYonu({ ...o, ust: 120, alt: 164, vh: 300 }), "", "ikisi de dar: daha geniş taraf (aşağı)");
  assert.equal(A.menuYonu({ ...o, ph: 0, ust: 700, alt: 744 }), "", "ölçü yok");
  assert.equal(A.menuYonu(null), "");
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes('.avp-sonuc-diger[data-yon="yukari"]>.ck-acilir__panel{top:auto;bottom:calc(100% + var(--ck-s4));transform-origin:bottom right}'));
  assert.equal(css.includes("@media (max-width:860px){.avp-sonuc-diger>.ck-acilir__panel"), false);
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("attributeFilter: ['aria-expanded']"), "açılınca ölçülür");
});

test("vpux29 inceleme 3: İstem Ayrıntılar'ın sonunda tam genişlikte, 3 satır; kesiliyorsa 'Tamamını göster' ↔ 'Daha az göster' (aria-expanded, aria-controls) (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { bekleyen: false });
    gonderForm(D, "Kahve mi çay mı, iki seçenekli");
    D.olay("son", V29());
    const ay = ayrinti(D), dl = sinifli(ay, "avp-ayrinti-liste")[0];
    const son = dl.children.at(-1), dt = dl.children.at(-2);
    assert.equal(son.className, "avp-ayrinti-istem"); assert.equal(dt.textContent, M.aIstem); assert.equal(dt.className, "avp-ayrinti-istem-ad");
    const sp = sinifli(son, "avp-istem-metin")[0], tg = sinifli(son, "avp-istem-tam")[0];
    assert.equal(sp.textContent, "Kahve mi çay mı, iki seçenekli");
    assert.ok(cocukSinif(tg, "btn-metin") && cocukSinif(tg, "btn-kucuk"), lang);
    assert.equal(tg.hidden, true, "ölçü yokken (kesilmiyor) gizli " + lang);
    assert.equal(tg.attrs["aria-controls"], sp.id); assert.equal(tg.attrs["aria-expanded"], "false");
    // kesiliyor: açılınca ölçülür
    sp.scrollHeight = 120; sp.clientHeight = 60; ay.open = true; for (const fn of ay._d.toggle || []) fn({});
    assert.equal(tg.hidden, false, lang);
    tg.click();
    assert.equal(tg.attrs["aria-expanded"], "true"); assert.equal(tg.textContent, M.istemAz); assert.ok("data-acik" in son.attrs);
    tg.click();
    assert.equal(tg.textContent, M.istemTam); assert.equal("data-acik" in son.attrs, false);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-istem-metin{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;overflow-wrap:anywhere}"));
  assert.ok(css.includes(".avp-ayrinti-liste>.avp-ayrinti-istem-ad,.avp-ayrinti-liste>.avp-ayrinti-istem{grid-column:1/-1}"));
});

test("vpux29 G17: 'Sahne kareleri' Ayrıntılar'da — açılınca bir kez çizilir (her sahne bir tuval, 'Sahne n'), ağ yok; önizleme açılmazsa tek cümle (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: hostOrtam(async () => {}) });
    D.olay("son", V29());
    const ay = ayrinti(D), kol = sinifli(ay, "avp-kare-liste")[0], kbb = sinifli(ay, "avp-kareler-baslik")[0];
    assert.equal(kbb.textContent, M.kareler); assert.equal(kol.attrs["aria-labelledby"], kbb.id);
    assert.equal(kol.tag, "ol");
    assert.equal(kol.children.length, 0, "kapalıyken çizilmez (tembel) " + lang);
    ay.open = true; for (const fn of ay._d.toggle || []) fn({});
    for (const fn of ay._d.toggle || []) fn({});   // ikinci açılış yeniden kurmaz
    const tv = bul(kol, x => x.tag === "canvas");
    assert.equal(tv.length, 4, "her sahne bir kare " + lang);
    assert.deepEqual(tv.map(c => c.attrs["aria-label"]), [1, 2, 3, 4].map(i => f29(M.kareAd, { i })));
    assert.ok(tv.every(c => c.attrs.role === "img" && c.width === 144 && c.height === 256), lang);
    await tik(); await tik();
    assert.equal(sinifli(ay, "avp-kare-yok").length, 0, lang);
    const Y = canliDom(lang);   // sahne çizicisi yok: önizleme açılmaz
    Y.olay("son", V29());
    const ay2 = ayrinti(Y);
    ay2.open = true; for (const fn of ay2._d.toggle || []) fn({});
    assert.ok(await bekleKos(() => sinifli(ay2, "avp-kare-yok").length === 1), lang);
    assert.equal(sinifli(ay2, "avp-kare-yok")[0].textContent, M.kareYok);
    assert.equal(sinifli(ay2, "avp-kare-liste")[0].children.length, 0);
  }
  const AR = oku("assets/aivideo-pro-arayuz.js"), i = AR.indexOf("const kareler = async () => {"), blok = AR.slice(i, AR.indexOf("ay.addEventListener('toggle'", i));
  assert.ok(i > 0 && !/fetch|XMLHttpRequest|sendBeacon|import\(/.test(blok), "kareler ağ isteği yapmaz");
});

test("vpux29 CSS (p37): bölüm dosya sonunda; sayısal z-index/satır içi stil yok, amber yok; Diğer paneli yer yoksa yukarı açılır; st-ozet --ink2; forced-colors", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux29 (p37)");
  assert.ok(i > 0, "bölüm var");
  const b = css.slice(i), kod = b.replace(/\/\*[^]*?\*\//g, "");
  assert.equal(/z-index:\s*\d/.test(kod), false);
  assert.equal(/amber|#ffb71b|--accent|--brand/i.test(kod), false, "amber yalnız İndir");
  assert.ok(b.includes('.avp-sonuc-diger[data-yon="yukari"]>.ck-acilir__panel{top:auto;bottom:calc(100% + var(--ck-s4));transform-origin:bottom right}'));
  assert.ok(b.includes(".avp-ayrinti>summary .st-ozet{"), "özet --ink2");
  assert.ok(b.includes(".avp-secenek[data-pasif]{cursor:not-allowed}"));
  assert.ok(b.includes("@media (forced-colors:active){.avp-oynat-ikon{forced-color-adjust:none;color:ButtonText}"));
  assert.ok(b.includes("@media (pointer:coarse){.avp-ayrinti .btn{min-height:var(--dokunma)}}"), "Kopyala dokunmatikte 44 px");
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.equal(/\.style\.|innerHTML|insertAdjacentHTML/.test(AR), false, "satır içi stil / HTML dizesi yok");
});

/* ---- vpux210: geri bildirim ve revize ayrımı (GX3.1), otomatik kayıt (GX3.2 + Y8), revizede bekleyen kayıt (GX3.3), sürüm seçici (GX3.5) ---- */
const gbAlan = D => bul(sinifli(D.panel, "avp-geri")[0], x => x.tag === "textarea")[0];
test("vpux210 GX3.2 + Y8: yıldız/çip 700 ms, not 1,5 sn duraklamada ya da odak çıkınca; art arda değişiklik tek istek; her istekte puan ve not birlikte (puan değişince not korunur) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: kayitSaati });
    sonuc(D);
    const yb = bul(D.panel, x => x.attrs.role === "radio");
    yb[2].click(); yb[3].click();
    assert.equal(D.zam.length, 1, "önceki zamanlayıcı silinir " + lang);
    D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler, [["is-1", 4, ""]], "tek istek, son yıldız " + lang);
    const ta = gbAlan(D);
    yazT(ta, "İkinci sahne uzun");
    assert.deepEqual(D.zam.map(t => t.ms), [1500], "yazarken 1,5 sn " + lang);
    assert.equal(sinifli(D.panel, "avp-geri-durum")[0].textContent, "", "kaydedilmemiş değişiklikte 'Kaydedildi' görünmez " + lang);
    for (const fn of ta._d.blur) fn({});
    assert.equal(D.zam.length, 0, "odak çıkınca beklemeden " + lang);
    await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 4, "İkinci sahne uzun"], lang);
    yb[1].click(); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 2, "İkinci sahne uzun"], "puan değişince not da gider (sunucu notu NULL'lamaz) " + lang);
    yb[1].click(); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", null, "İkinci sahne uzun"], "yıldız kalkınca not tek başına " + lang);
    assert.equal(D.geriler.length, 4, lang);
    yazT(ta, "ok");
    for (const fn of ta._d.blur) fn({});
    await tik();
    assert.equal(D.geriler.length, 4, "1–2 karakterlik not gönderilmez " + lang);
    const ah = sinifli(sinifli(D.panel, "avp-geri-not")[0], "alan-hata")[0];
    assert.equal(ah.textContent, M.notKisaKayit, "nedeni alanın altında " + lang);
  }
});

test("vpux210 GX3.2: süren kayıt varken gelen değişiklik bitince bir kez daha yazılır; 'Kaydedildi.' yalnız son durumda (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], coz = [];
    const D = canliDom(lang, { ek: (w, d) => { kayitSaati(w, d); w.__geri = () => new Promise(r => coz.push(r)); } });   // geri sözü elle çözülür
    sonuc(D);
    const yb = bul(D.panel, x => x.attrs.role === "radio"), dp = sinifli(D.panel, "avp-geri-durum")[0];
    yb[3].click(); D.ilerlet();
    assert.equal(D.geriler.length, 1, lang);
    yb[4].click(); D.ilerlet();
    assert.equal(D.geriler.length, 1, "süren istek bitmeden ikinci gitmez " + lang);
    coz.shift()({}); await tik(); await tik();
    assert.equal(dp.textContent, "", "ara sonuç duyurulmaz " + lang);
    assert.deepEqual(D.geriler.at(-1), ["is-1", 5, ""], "son durum yazıldı " + lang);
    coz.shift()({}); await tik(); await tik();
    assert.equal(dp.textContent, M.gbTamam, lang);
  }
});

test("vpux210 GX3.2: kayıt hatası kit ck-durum--hata (role=alert) + kod + 'Yeniden dene'; odak çalınmaz; yeniden deneme başarılıysa kutu kalkar (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let bozuk = true;
    const D = canliDom(lang, { ek: (w, d) => { kayitSaati(w, d); w.__geri = () => (bozuk ? Promise.reject({ kod: "server", http: 500, metin: "x" }) : Promise.resolve({})); } });
    sonuc(D);
    bul(D.panel, x => x.attrs.role === "radio")[3].click();
    const odak = D.odak;
    D.ilerlet(); await tik(); await tik(); await tik();
    const gb = sinifli(D.panel, "avp-geri")[0], k = sinifli(gb, "avp-geri-hata")[0];
    assert.ok(k && k.className.includes("ck-durum") && k.className.includes("ck-durum--hata"), lang);
    assert.equal(bul(k, x => x.attrs.role === "alert").length, 1, lang);
    assert.equal(sinifli(k, "ck-durum__baslik")[0].textContent, M.gbHata);
    assert.ok(/^(Kod|Code): VP-/.test(sinifli(k, "ck-durum__kod")[0].textContent) || sinifli(k, "ck-durum__kod")[0].textContent.startsWith(M.kod.replace("{k}", "")), "kod satırı " + lang);
    assert.equal(D.odak, odak, "odak çalınmadı " + lang);
    assert.equal(sinifli(gb, "avp-geri-durum")[0].textContent, "", "hata 'Kaydedildi' demez " + lang);
    bozuk = false;
    const yd = dugmeX(k, M.gbYeniden)[0];
    assert.ok(yd.className.includes("btn-cizgi"), lang);
    yd.click(); await tik(); await tik(); await tik();
    assert.equal(sinifli(gb, "avp-geri-hata").length, 0, "kutu kalktı " + lang);
    assert.equal(sinifli(gb, "avp-geri-durum")[0].textContent, M.gbTamam, lang);
    assert.equal(D.geriler.length, 2, lang);
  }
});

test("vpux210 GX3.3: revize onaylanınca gönderilmemiş puan/not bir kez yazılır (revizeden önce); kayıtlıysa ek istek yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], sira = [];
    const D = canliDom(lang, { onay: () => true, ek: (w, d) => { kayitSaati(w, d); w.__sira = sira; } });
    sonuc(D);
    bul(D.panel, x => x.attrs.role === "radio")[1].click();   // 700 ms dolmadı
    revNot(D.panel).value = "Kancayı hızlandır";
    dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
    assert.deepEqual(D.geriler, [["is-1", 2, ""]], "bekleyen puan yazıldı " + lang);
    assert.deepEqual(sira, ["geri", "revize"], "önce geri bildirim, sonra revize " + lang);
    assert.equal(D.zam.length, 0, "zamanlayıcı kalmadı " + lang);
    const K = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(K);
    bul(K.panel, x => x.attrs.role === "radio")[1].click(); K.ilerlet(); await tik(); await tik();
    revNot(K.panel).value = "Kancayı hızlandır";
    dugmeX(K.panel, M.revize)[0].click(); await tik(); await tik();
    assert.equal(K.geriler.length, 1, "kayıtlı durum yeniden yazılmaz " + lang);
    assert.equal(K.revize.length, 1, lang);
  }
});

test("vpux210 GX3.5: revize sonucu gelince kit segment 'Sürüm 1 · Sürüm 2 (notunla)' kart başlığının altında; seçim kartı o sürümle kurar, odak seçili öğede, tek duyuru; tek sonuçta ve denetim taslağında segment yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(D);
    assert.equal(sinifli(D.panel, "avp-surum").length, 0, "tek sürümde segment yok " + lang);
    revNot(D.panel).value = "Kancayı hızlandır";
    dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
    assert.equal(D.revize.length, 1, lang);
    D.olay("son", { durum: "hazir", is_id: "is-2", sahneler: [], proje: { baslik: "Yeni kanca" }, puan: 9, esik: 8 });
    const sg = sinifli(D.panel, "avp-surum")[0];
    assert.ok(sg && sg.className.includes("ck-seg") && sg.attrs.role === "radiogroup" && sg.attrs["aria-label"] === M.surumGrup, lang);
    const kutu = sinifli(D.panel, "avp-sonuc")[0];
    assert.equal(kutu.children.indexOf(sg), kutu.children.indexOf(sinifli(kutu, "avp-sonuc-bas")[0]) + 1, "başlığın hemen altında " + lang);
    let r = bul(sg, x => x.attrs.role === "radio");
    assert.deepEqual(r.map(x => x.textContent), [M.surum.replace("{n}", "1"), M.surumNotlu.replace("{n}", "2")], lang);
    assert.deepEqual(r.map(x => x.attrs["aria-checked"]), ["false", "true"], lang);
    assert.ok(r.every(x => !/\bbtn\b/.test(x.className)), "kit segment öğesi (SMC .btn değil) " + lang);
    assert.deepEqual(r.map(x => x.tabIndex), [-1, 0], "dolaşan tabindex " + lang);
    // sürüm 2'de puan ver, sürüm 1'e geç, geri dön: puan yerinde
    bul(D.panel, x => x.attrs.role === "radio" && /avp-yildiz/.test(x.className))[4].click();
    r[0].click();
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, "Kahve mi çay mı", "sürüm 1 kartı " + lang);
    r = bul(sinifli(D.panel, "avp-surum")[0], x => x.attrs.role === "radio");
    assert.deepEqual(r.map(x => x.attrs["aria-checked"]), ["true", "false"], lang);
    assert.equal(D.odak, r[0], "odak seçili sürümde " + lang);
    await new Promise(z => setTimeout(z, 40));
    const canli = bul(D.panel, x => x.attrs && x.attrs["aria-live"]).map(x => x.textContent).join("|");
    assert.ok(canli.includes(M.surumGoster.replace("{n}", "1")), "tek duyuru " + lang + " " + canli);
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "tek kart " + lang);
    const yer = sinifli(D.panel, "avp-sonuc")[0];
    r[0].click();
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], yer, "aynı sürüme basış kartı yeniden kurmaz " + lang);
    r[1].click();
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, "Yeni kanca", lang);
    assert.equal(bul(D.panel, x => /avp-yildiz-dolu/.test(x.className)).length, 5, "sürüm 2'nin puanı bellekte " + lang);
    // kit yolu: ok tuşları ck-secim olayıyla
    const sg2 = sinifli(D.panel, "avp-surum")[0];
    for (const fn of sg2._d["ck-secim"]) fn({ detail: { deger: "1" } });
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, "Kahve mi çay mı", "ck-secim ile seçim " + lang);
    // denetim taslağı sürüm olmaz
    const T = canliDom(lang, { onay: () => true });
    sonuc(T);
    revNot(T.panel).value = "Kancayı hızlandır";
    dugmeX(T.panel, M.revize)[0].click(); await tik(); await tik();
    T.olay("son", { durum: "taslak", taslak_neden: "denetim", is_id: "is-3", sahneler: [], denetim_kodlari: ["secenek_sayisi"] });
    assert.equal(sinifli(T.panel, "avp-surum").length, 0, "denetim taslağında segment yok " + lang);
  }
});

test("vpux210 GX3.5: revize beklemesinde 'Sürüm 1 hazır kalıyor' (önizleme açılmadıysa kare yok); form koşusunda yok; geçici hatada Yeniden başlat zinciri korur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let red = true;
    const D = canliDom(lang, { revize: () => (red ? Promise.reject({ kod: "llm_busy", metin: "x" }) : new Promise(() => {})) });
    sonuc(D);
    revNot(D.panel).value = "Kancayı hızlandır";
    dugmeX(D.panel, M.revize)[0].click();
    const fg = sinifli(D.panel, "avp-onceki")[0];
    assert.ok(fg && fg.tag === "figure", "bekleme ekranında önceki sürüm " + lang);
    assert.equal(sinifli(fg, "avp-onceki-not")[0].textContent, M.surumKalir.replace("{n}", "1"), lang);
    assert.equal(bul(fg, x => x.tag === "canvas").length, 0, "önizleme açılmadı: kare yok, cümle var " + lang);
    await tik(); await tik();
    red = false;
    dugmeX(D.panel, M.yenidenBaslat)[0].click();
    assert.equal(sinifli(D.panel, "avp-onceki").length, 1, "Yeniden başlat: kaynak korunur " + lang);
    D.olay("son", { durum: "hazir", is_id: "is-2", sahneler: [], proje: { baslik: "Yeni kanca" }, puan: 9, esik: 8 });
    assert.equal(sinifli(D.panel, "avp-surum").length, 1, "zincir kopmadı " + lang);
    const F = canliDom(lang);
    assert.equal(sinifli(F.panel, "avp-onceki").length, 0, "kaldığı yerden/form beklemesinde yok " + lang);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-onceki-tuval{flex:none;width:2.5rem;height:auto;aspect-ratio:9/16;border-radius:var(--ck-r);background:var(--sunken);opacity:.5}"), "soluk kare");
  assert.ok(css.includes(".avp-revize-bolum>.st-acilir{border-top:0;padding-top:0}"), "çift çizgi yok");
  assert.ok(css.includes('.ck-seg.avp-surum>[role="radio"][aria-checked="true"]{box-shadow:var(--ck-sh-1),var(--ck-seg-ic),inset 0 -2px 0 var(--ink)}'), "segmentte amber yok (tek amber İndir)");
  assert.ok(css.includes(".avp-geri-alt>.avp-sayac{margin-inline-start:auto}"), "durum ve sayaç tek satır");
});

test("vpux210: önizleme açıldıysa revize beklemesindeki kare özgün tuvalden kopyalanır (ağ yok), aria-hidden", async () => {
  const M = A.METIN.tr;
  const D = canliDom("tr", { ek: (w, d) => { w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async () => {}, kare: async () => null, kapat() {} }) }; } });
  D.olay("son", { durum: "hazir", is_id: "is-1", sahneler: [{ id: "s1", sure: 3, veri: {}, kod: "x" }], proje: { baslik: "Kahve" }, puan: 9, esik: 8 });
  for (let i = 0; i < 6; i++) await tik();
  revNot(D.panel).value = "Kancayı hızlandır";
  dugmeX(D.panel, M.revize)[0].click();
  const c = bul(sinifli(D.panel, "avp-onceki")[0], x => x.tag === "canvas")[0];
  assert.ok(c && c.attrs["aria-hidden"] === "true", "kare var, süs");
  assert.equal(c.className, "avp-onceki-tuval");
});

// ---------------------------------------------------------------- vpux210 inceleme ----------------------------------------------------------------
/* inceleme 2: odağı izlemek için sahte document.activeElement (yalnız bu testlerde) + pagehide/visibilitychange yakalayıcı */
const incOrtam = (w, D) => {
  kayitSaati(w, D);
  Object.defineProperty(w.document, "activeElement", { get: () => D.odak, configurable: true });
  D.dinle = {};
  w.addEventListener = (ad, fn) => { (D.dinle[ad] = D.dinle[ad] || []).push(fn); };
  w.document.addEventListener = (ad, fn) => { (D.dinle["d:" + ad] = D.dinle["d:" + ad] || []).push(fn); };
};
const yildizlar = D => bul(D.panel, x => x.attrs.role === "radio" && /avp-yildiz/.test(x.className));
const gbDurum = D => sinifli(D.panel, "avp-geri-durum")[0].textContent;

test("vpux210 inceleme 1+4: sürüm numarası Projeler rozetiyle aynı (liste_surum + zincir); ücretsiz tekrar da zincirde, '(notunla)' yalnız revizede; dar ekranda segment sarılır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(D, { liste_surum: 2 });   // Projeler'den "Sürüm 2" rozetli iş
    revNot(D.panel).value = "Kancayı hızlandır";
    dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
    D.olay("son", { durum: "taslak", taslak_neden: "tur", deneme_hak: 1, is_id: "is-2", sahneler: [], proje: { baslik: "Yeni kanca" }, puan: 6, esik: 8 });
    const ad = () => bul(sinifli(D.panel, "avp-surum")[0], x => x.attrs.role === "radio").map(x => x.textContent);
    assert.deepEqual(ad(), [M.surum.replace("{n}", "2"), M.surumNotlu.replace("{n}", "3")], "Projeler numarasıyla sürer " + lang);
    dugmeX(D.panel, M.tekrar)[0].click();   // taslakta ücretsiz tekrar
    D.olay("son", { durum: "hazir", is_id: "is-3", sahneler: [], proje: { baslik: "Üçüncü" }, puan: 9, esik: 8 });
    assert.deepEqual(ad(), [M.surum.replace("{n}", "2"), M.surumNotlu.replace("{n}", "3"), M.surum.replace("{n}", "4")], "tekrar zincirde, notsuz " + lang);
    const r = bul(sinifli(D.panel, "avp-surum")[0], x => x.attrs.role === "radio");
    r[0].click();
    assert.equal(sinifli(D.panel, "avp-sonuc-ad")[0].textContent, "Kahve mi çay mı", "üç sürümde de dönülür " + lang);
    await new Promise(z => setTimeout(z, 40));
    assert.ok(bul(D.panel, x => x.attrs && x.attrs["aria-live"]).map(x => x.textContent).join("|").includes(M.surumGoster.replace("{n}", "2")), lang);
    // kaynak denetim taslağıysa tekrar sonucu öncülün zincirine bağlanır, numara denetimi de sayar
    const T = canliDom(lang, { onay: () => true, ek: kayitSaati });
    sonuc(T);
    revNot(T.panel).value = "Kancayı hızlandır";
    dugmeX(T.panel, M.revize)[0].click(); await tik(); await tik();
    T.olay("son", { durum: "taslak", taslak_neden: "denetim", deneme_hak: 1, is_id: "is-d", sahneler: [], denetim_kodlari: ["secenek_sayisi"] });
    dugmeX(T.panel, M.tekrar)[0].click();
    T.olay("son", { durum: "hazir", is_id: "is-4", sahneler: [], proje: { baslik: "Dördüncü" }, puan: 9, esik: 8 });
    assert.deepEqual(bul(sinifli(T.panel, "avp-surum")[0], x => x.attrs.role === "radio").map(x => x.textContent),
      [M.surum.replace("{n}", "1"), M.surum.replace("{n}", "3")], "denetim taslağı segmentte yok, numarada sayılır " + lang);
  }
  assert.equal(A.METIN.en.surumNotlu, "Version {n} (with your note)");
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes('@media (max-width:560px){.ck-seg.avp-surum{display:flex;justify-self:stretch}.ck-seg.avp-surum>[role="radio"]{flex:1 1 auto}}'), "dar ekranda sarılır");
  assert.equal(/avp-surum\{[^}]*grid-auto-columns/.test(css), false, "daralan 1fr sütun yok (yazı taşmaz)");
  assert.equal(css.includes(".avp-geri-eylem"), false, "kullanılmayan kural kalktı");
});

test("vpux210 inceleme 2: 'Yeniden dene' istek bitene dek yerinde (aria-disabled + aria-busy); yine hata → odak yeni düğmede; başarı → odak 'Bu video nasıl?' başlığında, body'ye düşmez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], coz = [];
    const D = canliDom(lang, { ek: (w, d) => { incOrtam(w, d); w.__geri = () => new Promise((ok, red) => coz.push({ ok, red })); } });
    sonuc(D);
    yildizlar(D)[3].click(); D.ilerlet();
    coz.shift().red({ kod: "server", http: 500, metin: "x" }); await tik(); await tik(); await tik();
    let yd = dugmeX(sinifli(D.panel, "avp-geri-hata")[0], M.gbYeniden)[0];
    yd.focus(); yd.click();
    assert.equal(yd.attrs["aria-disabled"], "true", "istek sürerken pasif " + lang);
    assert.equal(yd.attrs["aria-busy"], "true", lang);
    assert.equal(sinifli(D.panel, "avp-geri-hata").length, 1, "kutu yerinde " + lang);
    yd.click();
    assert.equal(D.geriler.length, 2, "pasifken ikinci istek yok " + lang);
    coz.shift().red({ kod: "server", http: 500, metin: "x" }); await tik(); await tik(); await tik();
    const yd2 = dugmeX(sinifli(D.panel, "avp-geri-hata")[0], M.gbYeniden)[0];
    assert.notEqual(yd2, yd, lang);
    assert.equal(D.odak, yd2, "yine hata: odak yeni Yeniden dene'de " + lang);
    assert.equal(yd2.attrs["aria-disabled"], undefined, lang);
    yd2.click();
    coz.shift().ok({}); await tik(); await tik(); await tik();
    assert.equal(sinifli(D.panel, "avp-geri-hata").length, 0, lang);
    const hb = sinifli(sinifli(D.panel, "avp-geri")[0], "avp-geri-baslik")[0];
    assert.equal(D.odak, hb, "başarı: odak bölüm başlığında " + lang);
    assert.equal(hb.tabIndex, -1, lang);
    assert.equal(gbDurum(D), M.gbTamam, lang);
    // odak kutuda değilse çalınmaz
    const K = canliDom(lang, { ek: (w, d) => { incOrtam(w, d); let n = 0; w.__geri = () => (n++ ? Promise.resolve({}) : Promise.reject({ kod: "server", http: 500 })); } });
    sonuc(K);
    yildizlar(K)[1].click(); K.ilerlet(); await tik(); await tik(); await tik();
    const ta = gbAlan(K); ta.focus();
    dugmeX(sinifli(K.panel, "avp-geri-hata")[0], M.gbYeniden)[0].click(); await tik(); await tik(); await tik();
    assert.equal(K.odak, ta, "odak başka yerdeyse yerinde kalır " + lang);
  }
});

test("vpux210 inceleme 3: 'Notumu kullan' revize alanı boşsa kopyalar, doluysa yazılanın sonuna ekler, zaten içindeyse eklemez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: kayitSaati });
    sonuc(D);
    yildizlar(D)[3].click();
    yazT(gbAlan(D), "İkinci sahne uzun.");
    const rt = revNot(D.panel), nk = dugmeX(D.panel, M.notumuKullan)[0];
    nk.click();
    assert.equal(rt.value, "İkinci sahne uzun.", "boş alana kopya " + lang);
    yazT(rt, "Benim yazdığım uzun revize notu");
    nk.click();
    assert.equal(rt.value, "Benim yazdığım uzun revize notu. İkinci sahne uzun.", "yazılan silinmez, sona eklenir " + lang);
    nk.click();
    assert.equal(rt.value, "Benim yazdığım uzun revize notu. İkinci sahne uzun.", "ikinci basış tekrar eklemez " + lang);
    yazT(rt, "Kancayı hızlandır!");
    nk.click();
    assert.equal(rt.value, "Kancayı hızlandır! İkinci sahne uzun.", "noktalamadan sonra boşlukla " + lang);
  }
});

test("vpux210 inceleme 5+6: not 1–2 karakterken puan yine kaydedilir (son geçerli notla, sunucudaki not ezilmez) ve nedeni söylenir; puan ve not boşa çekilince istek yok, önceki kaydın durduğu söylenir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: kayitSaati });
    sonuc(D);
    const yb = yildizlar(D);
    yb[2].click(); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 3, ""], lang);
    const ta = gbAlan(D);
    yazT(ta, "ok");
    yb[4].click(); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 5, ""], "puan gitti, kısa not gitmedi " + lang);
    assert.equal(gbDurum(D), M.gbPuanKisa, lang);
    yazT(ta, "Güzel olmuş"); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 5, "Güzel olmuş"], lang);
    yazT(ta, "ok"); yb[3].click(); D.ilerlet(); await tik(); await tik();
    assert.deepEqual(D.geriler.at(-1), ["is-1", 4, "Güzel olmuş"], "son kaydedilen geçerli not korunur " + lang);
    for (const fn of ta._d.blur) fn({});
    assert.equal(sinifli(sinifli(D.panel, "avp-geri-not")[0], "alan-hata")[0].textContent, M.notKisaKayit, lang);
    // inceleme 6
    const K = canliDom(lang, { ek: kayitSaati });
    sonuc(K);
    const kb = yildizlar(K);
    kb[2].click(); K.ilerlet(); await tik(); await tik();
    assert.equal(K.geriler.length, 1, lang);
    kb[2].click(); K.ilerlet(); await tik(); await tik();   // seçili yıldıza tekrar: 0
    assert.equal(K.geriler.length, 1, "puan ve not boş: istek yok (sunucu 400) " + lang);
    assert.equal(gbDurum(K), M.gbKalir, "önceki kayıt duruyor " + lang);
  }
});

test("vpux210 inceleme 7: sekme gizlenince ya da sayfadan çıkarken bekleyen otomatik kayıt keepalive ile hemen gider; bekleyen yoksa istek yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const D = canliDom(lang, { ek: incOrtam });
    sonuc(D);
    assert.equal(D.dinle.pagehide.length, 1, "tek pagehide dinleyicisi " + lang);
    yazT(gbAlan(D), "Son kare güzel");
    assert.equal(D.zam.length, 1, lang);
    D.w.document.visibilityState = "hidden";
    for (const fn of D.dinle["d:visibilitychange"]) fn({});
    assert.deepEqual(D.geriler, [["is-1", null, "Son kare güzel", { keepalive: true }]], "gizlenince gitti " + lang);
    assert.equal(D.zam.length, 0, lang);
    await tik(); await tik();
    D.dinle.pagehide[0]({});
    assert.equal(D.geriler.length, 1, "bekleyen yok: ikinci istek yok " + lang);
    yildizlar(D)[4].click();
    D.dinle.pagehide[0]({});
    assert.deepEqual(D.geriler.at(-1), ["is-1", 5, "Son kare güzel", { keepalive: true }], "sayfadan çıkarken gitti " + lang);
  }
});

// ---------------------------------------------------------------- vpux215: "Bu videoyla devam et" + Kütüphane'ye kaydet (kancalar) ----------------------------------------------------------------
// Grup ve menü öğesi aivideo-pro-devam.js'te (kendi testi aivideo-pro-devam.test.mjs, gerçek Editör aktarımıyla). Burada AR kancaları:
// sağ sütun sırası, Diğer menüsündeki yer, tek amber, İndir'le ortak hazırlık ('hazirla': indirme/kart yok, hazır video yeniden kodlanmaz),
// iptalde AR'nin kendi iptal cümlesi yazılmaz, ekran değişince Editör aktarımı bırakılır, modül yoksa (eski önbellek) hiçbir şey çıkmaz.
const DVM = require(new URL("assets/aivideo-pro-devam.js", SITE).pathname);
const v215Ortam = (o = {}) => (w, D) => {
  ax9Ortam(o.ax9 || { kareMs: 1 })(w, D);
  if (!o.devamYok) w.SmcAvProDevam = DVM;
  D.eda = []; D.yuk = [];
  if (!o.edaYok) w.SmcAvEditore = { kur: x => {   // aivideo-editore.js kur() yüzeyi: seçenekleri yakalar
    const k = w.document.createElement("span"), b = w.document.createElement("button");
    k.className = "av-ed"; b.className = "btn btn-cizgi av-ed-dugme"; b.textContent = "Editör’de düzenle"; k.appendChild(b); x.yer.appendChild(k);
    const e = { x, sonuclar: [], vazgec: 0, birak: 0 }; D.eda.push(e);
    return { kok: k, sonuc: (r, a) => e.sonuclar.push([r, a]), vazgec: () => { e.vazgec++; }, birak: () => { e.birak++; } };
  } };
  w.smcHak = { kutuphane: { acik: true, kilit: false }, editor: { acik: true, kilit: false } };
  w.smcVarlik = { hataMesaj: () => "x", yukle: (f, op) => { D.yuk.push({ f, op }); return Promise.resolve({ ok: true, id: 5 }); } };
};
const v215Sonuc = () => ({ ...SONUC, proje: { baslik: "Kahve mi çay mı", bicim: "ikili_sec", sahneler: [{ id: "s1", metinler: [{ rol: "baslik", metin: "Kahve mi?" }] }, { id: "s2", metinler: [{ rol: "cta", metin: "Takip et" }] }] },
  sahneler: [{ id: "s1", sure: 0.2, veri: {}, kod: "sahne(function(){})" }, { id: "s2", sure: 0.1, veri: {}, kod: "sahne(function(){})" }] });
const sagSira = D => sinifli(D.panel, "avp-sonuc-sag")[0].children.filter(c => !c.hidden).map(c => c.className.split(" ").find(x => x.startsWith("avp-")) || c.className);

test("vpux215 GX1.1: sağ sütun sırası puan → 'Bu videoyla devam et' → 'Değiştirmek ister misin?' → Ayrıntılar; Kütüphane'ye kaydet Diğer'in başında; amber yalnız İndir (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], DM = DVM.METIN[lang], D = canliDom(lang, { ek: v215Ortam() });
    D.olay("son", v215Sonuc());
    const s = sagSira(D), i = x => s.indexOf(x);
    assert.ok(i("avp-geri") >= 0 && i("avp-geri") < i("avp-devam") && i("avp-devam") < i("avp-revize-bolum") && i("avp-revize-bolum") < i("avp-ayrinti"), s.join(" ") + " " + lang);
    assert.ok(i("avp-kut-uyari") > i("avp-disa") && i("avp-kut-uyari") < i("avp-geri"), "Kütüphane uyarısının yeri durum satırının altında " + lang);
    const dv = sinifli(D.panel, "avp-devam")[0];
    assert.equal(bul(dv, x => x.tag === "h3")[0].textContent, DM.devamBaslik);
    assert.equal(sinifli(dv, "av-ed-dugme").length, 1, "Editör'de düzenle grubun içinde " + lang);
    const ogeler = digerOge(D).map(x => x.className.split(" ").find(c => c.startsWith("avp-diger-")));
    assert.deepEqual(ogeler.slice(0, 3), ["avp-diger-yeni-oge", "avp-diger-kutuphane", "avp-diger-kapak"], lang);
    assert.equal(ogeAd(digerOge(D)[1]), DM.kutuphane);
    assert.equal(birincilX(D.panel).length, 1); assert.equal(birincilX(D.panel)[0].textContent, M.indir, "tek birincil İndir " + lang);
    const e = D.eda[0].x;
    assert.equal(e.EN, lang === "en"); assert.equal(e.oran(), "9:16"); assert.equal(e.fps, 30);
    assert.deepEqual(e.film(), { baslik: "Kahve mi çay mı", sahneler: [{ satirlar: ["Kahve mi?"] }, { satirlar: ["Takip et"] }] });
    assert.deepEqual(e.kareler(e.film()), [{ bas: 0, kare: 6 }, { bas: 6, kare: 3 }], "zamanla() ile aynı süreler");
    assert.ok(Math.abs(e.sure(e.film()) - 0.3) < 1e-9);
  }
});

test("vpux215 GX5.2: Editör aktarımı İndir'in hazırlığını kullanır ('hazirla': aynı ilerleme alanı, indirme ve paylaşım kartı yok); sonra İndir yeniden kodlamadan iner, kart o an kurulur", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v215Ortam() });
    D.olay("son", v215Sonuc());
    const P = parca(D), e = D.eda[0];
    assert.equal(e.x.disa(), true, "dışa aktarma başladı");
    await tik();
    assert.equal(P.ind.textContent, M.hazirlaniyor, "İndir'in ilerleme alanı " + lang);
    assert.equal(P.ip.hidden, false); assert.equal(P.sur.hidden, false);
    assert.ok(await bekleKos(() => e.sonuclar.length === 1), "Editör'e video verildi " + lang);
    const [r, anl] = e.sonuclar[0];
    assert.ok(r.blob instanceof Blob); assert.equal(r.uzanti, "webm", "WebCodecs'siz ortam: MediaRecorder yedeği");
    assert.equal(r.sure, 0.3, "süre = kare sayısı / fps");
    assert.equal(anl.oran, "9:16"); assert.equal(anl.film.sahneler.length, 2);
    assert.equal(D.indirme, 0, "indirme yok " + lang); assert.equal(D.yayinAc.length, 0, "paylaşım kartı yok " + lang);
    assert.equal(P.ind.textContent, M.indir); assert.equal(P.sur.hidden, true);
    assert.equal(P.dp.textContent, "", "AR durum satırına 'İndirme başladı' yazılmaz " + lang);
    assert.equal(D.mr, 1);
    P.ind.click(); await tik();
    assert.equal(D.mr, 1, "hazır video yeniden kodlanmadı " + lang);
    assert.equal(D.indirme, 1); assert.equal(D.yayinAc.length, 1, "kart ilk İndir'de kuruldu " + lang);
    e.x.disa();
    assert.ok(await bekleKos(() => e.sonuclar.length === 2));
    assert.equal(e.sonuclar[1][0].blob, r.blob, "ikinci aktarım aynı videoyu alır");
    assert.equal(D.mr, 1);
  }
});

test("vpux215: İndir sürerken Editör aktarımı aynı hazırlığı bekler (ikinci kodlama yok); İptal'de Editör vazgeç alır, AR'nin iptal cümlesi yazılmaz", async () => {
  const D = canliDom("tr", { ek: v215Ortam({ ax9: { kareMs: 3 } }) });
  D.olay("son", { ...v215Sonuc(), sahneler: [{ id: "s1", sure: 0.5, veri: {}, kod: "x" }] });
  const P = parca(D), e = D.eda[0];
  P.ind.click(); await tik();
  e.x.disa();
  assert.ok(await bekleKos(() => e.sonuclar.length === 1));
  assert.equal(D.mr, 1, "tek kodlama"); assert.equal(D.indirme, 1, "İndir kendi indirmesini yaptı");
  const D2 = canliDom("tr", { ek: v215Ortam({ ax9: { kareMs: 5 } }) });
  D2.olay("son", { ...v215Sonuc(), sahneler: [{ id: "s1", sure: 1, veri: {}, kod: "x" }] });
  const P2 = parca(D2), e2 = D2.eda[0];
  e2.x.disa(); await tik(); await tik();
  P2.ip.click();
  assert.ok(await bekleKos(() => e2.vazgec === 1), "Editör vazgeç");
  await new Promise(r => setTimeout(r, 50));
  assert.equal(P2.dp.textContent, "", "AR iptal cümlesi yok (Editör kendi cümlesini yazar)");
  assert.equal(e2.sonuclar.length, 0); assert.equal(D2.indirme, 0);
});

test("vpux215 GX5.3: Diğer › Kütüphane'ye kaydet aynı hazırlıkla yükler (ad + Viral Pro etiketi), toast + Aç; ekran değişince Editör aktarımı bırakılır; denetim taslağında grup yok", async () => {
  for (const lang of ["tr", "en"]) {
    const DM = DVM.METIN[lang], D = canliDom(lang, { ek: v215Ortam() });
    D.olay("son", v215Sonuc());
    const o = digerOge(D)[1];
    o.click(); await tik();
    assert.equal(o.attrs["aria-busy"], "true", "sürerken meşgul " + lang);
    assert.ok(await bekleKos(() => D.toastlar.length === 1), lang);
    assert.equal(D.yuk.length, 1);
    assert.deepEqual(D.yuk[0].op, { ad: "Kahve mi çay mı.webm", etiket: "Viral Pro" });
    assert.equal(D.toastlar[0].o.metin, DM.kutTamam); assert.equal(D.toastlar[0].o.eylem, DM.ac);
    assert.equal(o.attrs["aria-busy"], undefined);
    assert.equal(D.indirme, 0, "Kütüphane'ye kaydet indirmez " + lang);
    assert.equal(sinifli(D.panel, "avp-disa")[0].textContent, "", "durum satırı temizlendi " + lang);
    dugmeX(D.panel, A.METIN[lang].yeni)[0].click(); await tik();
    assert.equal(D.eda[0].birak, 1, "Yeni Pro video: Editör aktarımı bırakıldı " + lang);
    D.olay("son", { durum: "taslak", taslak_neden: "denetim", is_id: "is-9", deneme_hak: 1, sahneler: [], proje: { bicim: "sohbet" }, denetim_kodlari: [] });
    assert.equal(sinifli(D.panel, "avp-devam").length, 0, "denetim taslağı önizlenmez, devam yok " + lang);
  }
});

test("vpux215 inceleme 9/10: Editör aktarımında İptal → odak işi başlatan 'Editör’de düzenle'ye döner (İndir'e değil); 'hazirla'da 'Bu sekmeyi açık tut' panelden duyurulmaz", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v215Ortam({ ax9: { kareMs: 5 } }) });
    D.olay("son", { ...v215Sonuc(), sahneler: [{ id: "s1", sure: 1, veri: {}, kod: "x" }] });
    const P = parca(D), e = D.eda[0], ed = sinifli(D.panel, "av-ed-dugme")[0];
    D.w.document.activeElement = ed;
    e.x.disa(); await tik(); await tik();
    await new Promise(r => setTimeout(r, 50));
    assert.ok(oku("assets/aivideo-pro-arayuz.js").includes("if (!hazirla) duyur(M.sekmeAcik);"), "iki canlı bölge çakışmaz (çağıranın durum satırı okunur)");
    D.w.document.activeElement = P.ip;
    P.ip.click();
    assert.ok(await bekleKos(() => e.vazgec === 1));
    assert.equal(D.odak, ed, "odak Editör’de düzenle'de " + lang);
  }
});

test("vpux215 inceleme 6: ekran değişince (Yeni Pro video) Kütüphane öğesi bırakılır (smc:kutuphane dinleyicisi hazır videoyu tutmaz)", async () => {
  const D = canliDom("tr", { ek: (w, X) => { v215Ortam()(w, X); X.kb = 0;
    w.SmcAvProDevam = { ...DVM, kur: o => { const k = DVM.kur(o); return { ...k, kutuphane: (r, x) => {
      const sp = k.kutuphane(r, x), b = sp.birak; sp.birak = () => { X.kb++; b(); }; return sp; } }; } }; } });
  D.olay("son", v215Sonuc());
  assert.equal(D.kb, 0);
  dugmeX(D.panel, A.METIN.tr.yeni)[0].click(); await tik();
  assert.equal(D.kb, 1, "temizle() Kütüphane öğesini bırakır");
});

test("vpux215: modül yoksa (eski önbellek) grup ve menü öğesi çıkmaz; Editör modülü yoksa yalnız grup çıkmaz; taslak sonuçta grup var", () => {
  const D = canliDom("tr", { ek: v215Ortam({ devamYok: true }) });
  D.olay("son", v215Sonuc());
  assert.equal(sinifli(D.panel, "avp-devam").length, 0);
  assert.equal(sinifli(D.panel, "avp-diger-kutuphane").length, 0);
  const E = canliDom("tr", { ek: v215Ortam({ edaYok: true }) });
  E.olay("son", v215Sonuc());
  assert.equal(sinifli(E.panel, "avp-devam").length, 0);
  assert.equal(sinifli(E.panel, "avp-diger-kutuphane").length, 1, "Kütüphane'ye kaydet Editör'den bağımsız");
  const T = canliDom("tr", { ek: v215Ortam() });
  T.olay("son", { ...v215Sonuc(), durum: "taslak", taslak_neden: "esik", deneme_hak: 0 });
  assert.equal(sinifli(T.panel, "avp-devam").length, 1, "taslak video da indirilebilir: devam grubu var");
});

test("vpux215 CSS (p40): bölüm dosya sonunda; grup 'Bu video nasıl?' bölüm dilinde (üst çizgi), gizliyken yer tutmaz, düğme içeriği kadar; boş Kütüphane uyarısı yer tutmaz; amber/satır içi stil/sayısal z-index yok", () => {
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux215 (p40)");
  assert.ok(i > 0);
  const b = css.slice(i);
  assert.ok(css.trimEnd().endsWith(b.trimEnd()), "bölüm dosya sonunda");
  for (const x of [".avp-devam{display:grid;gap:var(--s2);min-width:0;padding-block-start:var(--s3);border-block-start:1px solid var(--line)}", ".avp-devam[hidden]{display:none}",
    ".avp-devam-sira{display:grid;gap:var(--s1);justify-items:start;min-width:0}", ".avp-kut-uyari:empty{display:none}"]) assert.ok(b.includes(x), x);
  const kod = b.replace(/\/\*[^]*?\*\//g, "");
  assert.equal(/amber|brand|accent|#[0-9a-fA-F]{3,8}\b|z-index|!important/i.test(kod), false);
  assert.ok(oku("assets/aivideo.css").includes(".av-ed{display:inline-flex;flex-wrap:wrap;align-items:center;gap:var(--s2)}"), "Editör düğmesi AI Video stilinden");
});

// ---- vpux212 (B2.5, §2-5): yedek çizim oranı yüksekse sonuç meta satırında nötr not ----
test("vpux212 B2.5: sahnelerin yarısından çoğu yedek çizimle tamamlandıysa meta satırının sonunda nötr not (Ayrıntılar'daki adla aynı), yarı ve altında yok; taslakta da; noktasız, TR/EN", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.equal(M.yedekNot, lang === "tr" ? "Çoğu sahne yedek çizimle tamamlandı" : "Most scenes use a backup drawing");
    assert.ok(!/[.!]$/.test(M.yedekNot), "meta satırı noktasız " + lang);
    assert.ok(/yedek çizim|backup drawing/i.test(M.aYedek) && /yedek çizim|backup drawing/i.test(M.yedekNot), "Ayrıntılar satırıyla aynı ad " + lang);
    assert.equal(/fallback|basit düzen|yedek düzen/i.test(M.yedekNot), false, lang);
    const not = D => sinifli(D.panel, "avp-sonuc-yedek");
    for (const [yedek, var_] of [[3, true], [4, true], [2, false], [0, false]]) {
      const D = canliDom(lang);
      D.olay("son", V29({ sahneler: V29().sahneler.map((s, i) => ({ ...s, yedek: i < yedek })) }));
      assert.equal(not(D).length, var_ ? 1 : 0, `${yedek}/4 yedek ${lang}`);
      if (var_) {
        const mt = sinifli(D.panel, "avp-sonuc-meta")[0];
        assert.equal(mt.children.at(-1), not(D)[0], "meta satırının sonunda " + lang);
        assert.equal(not(D)[0].textContent, M.yedekNot);
        assert.equal(not(D)[0].tag, "span", "rozet/uyarı değil, düz meta parçası " + lang);
        const dts = bul(ayrinti(D), x => x.tag === "dt"), dds = bul(ayrinti(D), x => x.tag === "dd");
        assert.equal(dds[dts.findIndex(x => x.textContent === M.aYedek)].textContent, String(yedek), "sayı Ayrıntılar'da kalır " + lang);
      }
    }
    const T = canliDom(lang);
    T.olay("son", V29({ durum: "taslak", taslak_neden: "tur", sahneler: v29Sahne(3, 5).map(s => ({ ...s, yedek: true })) }));
    assert.equal(not(T).length, 1, "taslakta da " + lang);
    const Y = canliDom(lang);
    Y.olay("son", V29({ sahneler: [] }));
    assert.equal(not(Y).length, 0, "sahnesiz sonuçta not yok " + lang);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.equal(css.includes("avp-sonuc-yedek"), false, "yeni stil yok: meta satırının ayracı ve rengi yeter");
});

/* ---------- vpux216 (GX3.4): "Metni düzelt" kancaları ---------- */
const v216Sonuc = () => ({ ...SONUC, is_id: "is-216-" + Math.random().toString(36).slice(2),
  proje: { baslik: "Kahve mi çay mı", bicim: "ikili_sec", secenekler: [], karakterler: [], sahneler: [{ id: "s1", duzen: "kapak", metinler: [{ rol: "baslik", metin: "Kahve mi?" }] }, { id: "s2", duzen: "kapanis", metinler: [{ rol: "cta", metin: "Takip et" }] }] },
  sahneler: [{ id: "s1", sure: 2, veri: { baslik: "Kahve mi çay mı", metinler: ["Kahve mi?"], sayilar: [], etiketler: [] }, kod: "const v = y.veri; v.metinler;" }, { id: "s2", sure: 1, veri: { baslik: "Kahve mi çay mı", metinler: ["Takip et"], sayilar: [], etiketler: [] }, kod: "ctx.fillText('Takip et')" }] });
const mdGirdi = k => bul(k, x => x.attrs && x.attrs["data-yol"] === "sahneler.0.metinler.0.metin")[0];
const v216Ortam = (o = {}) => (w, D) => {
  v215Ortam()(w, D);
  D.kareler = []; D.metinIstek = [];
  w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async l => { D.yuklenen = l; }, kare: (id, t) => { D.kareler.push([id, t]); return Promise.resolve({}); }, kapat() {} }) };
  const ol = w.SmcAvProSurucu.olustur;
  w.SmcAvProSurucu.olustur = x => Object.assign(ol(x), { metin: (id, l) => { D.metinIstek.push([id, l]); return o.metin ? o.metin(id, l) : Promise.resolve({ duzenlendi: true, metin_duzen: { ozgun: { "sahneler.0.metinler.0.metin": 9 } }, metinler: l }); } });
};

test("vpux216 GX3.4: 'Değiştirmek ister misin?' bölümünün ilk yolu 'Metni düzelt · Ücretsiz' (Notunla yeni sürüm iste'nin üstünde); sürücü ucu yoksa satır yok; revize metni aynen (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], DM = DVM.METIN[lang];
    const D = canliDom(lang, { ek: v216Ortam() });
    D.olay("son", v216Sonuc());
    const rb = sinifli(D.panel, "avp-revize-bolum")[0];
    assert.deepEqual(rb.children.map(c => c.tag + "." + c.className.split(" ").find(x => x.startsWith("avp-"))), ["h3.avp-geri-baslik", "div.avp-metin-yuva", "details.avp-revize-ac"], lang);
    const ac = rb.children[1].children[0];
    assert.equal(ac.tag, "details"); assert.equal(ac.children[0].textContent, DM.mdAc + DM.mdOzet);
    assert.equal(rb.children[2].children[0].textContent, M.rvAc, "revize satırı aynen " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek birincil İndir " + lang);
    const D2 = canliDom(lang, { ek: v215Ortam() });
    D2.olay("son", v216Sonuc());
    assert.equal(sinifli(D2.panel, "avp-metin-ac").length, 0, "eski sürücü (metin ucu yok): satır çıkmaz " + lang);
    assert.equal(sinifli(D2.panel, "avp-metin-yuva")[0].children.length, 0);
  }
});

/* video3f9: ilk kare null → bir kez daha istenir → sahneler bir kez yeniden yüklenir → hata yazılır */
test("video3f9: önizlemenin ilk karesi gelmezse yeniden denenir; düzelirse hata yok, düzelmezse hata yazılır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = lang === "tr" ? "Önizleme açılamadı. Sayfayı yenileyip yeniden dene." : "The preview could not open. Reload the page and try again.";
    for (const [bos, kare, yuk, hata] of [[0, 1, 1, false], [1, 2, 1, false], [2, 3, 2, false], [9, 3, 2, true]]) {
      let nKare = 0, nYuk = 0;
      const D = canliDom(lang, { ek: (w, d) => {
        v216Ortam()(w, d);
        w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async () => { nYuk++; }, kare: async () => (nKare++ < bos ? null : {}), kapat() {} }) };
      } });
      D.olay("son", v216Sonuc());
      for (let i = 0; i < 20; i++) await tik();
      assert.deepEqual([nKare, nYuk], [kare, yuk], `${bos} boş kare ${lang}`);
      assert.equal(bul(D.panel, x => x.textContent === M).length > 0, hata, `hata metni, ${bos} boş kare ${lang}`);
    }
  }
});

test("vpux216 Önizlemede gör: önizleme düzeltilmiş veriyle yeniden kurulur (host'a yeni veri, değişen sahnenin ortası çizilir) ≤300 ms; İndir kayıtlı videoda kalır; not İndir satırının altında (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const DM = DVM.METIN[lang];
    const D = canliDom(lang, { ek: v216Ortam() });
    const r = v216Sonuc();
    D.olay("son", r);
    await tik(); await tik();
    const md = sinifli(D.panel, "avp-metin-ac")[0];
    const g = mdGirdi(md);
    yazT(g, "Çay mı?");
    D.kareler = [];
    const t0 = performance.now();
    dugmeBul(md, DM.mdOnizle)[0].click();
    await bekleKos(() => D.kareler.length > 0);
    assert.ok(performance.now() - t0 < 300, "önizleme ≤300 ms " + lang);
    assert.deepEqual(D.kareler, [["s1", 1]], "s1'in ortası (2 sn / 2) " + lang);
    assert.deepEqual(D.yuklenen.map(x => x.veri.metinler), [["Çay mı?"], ["Takip et"]], "host'a düzeltilmiş veri " + lang);
    assert.equal(r.sahneler[0].veri.metinler[0], "Kahve mi?", "kaydedilmeden sonuç değişmez " + lang);
    assert.equal(D.metinIstek.length, 0);
    const s = sagSira(D);
    assert.equal(s[0], "avp-sonuc-arac"); assert.equal(s[1], "avp-metin-not-yer", s.join(" "));
    assert.equal(sinifli(D.panel, "avp-metin-not").length, 1);
    /* inceleme 3: geniş ekranda (panel uzun) önizleme göz önüne gelir (nearest); odak İndir'in altındaki notta */
    const ky = D.kaydir.filter(x => (" " + x.n.className + " ").includes(" avp-onizleme "));
    assert.deepEqual(ky.map(x => x.o), [{ block: "nearest", behavior: "smooth" }], "önizleme görünür alana " + lang);
    assert.ok(D.odak && (" " + D.odak.className + " ").includes(" ck-uyari__metin "), "odak notta " + lang);
    assert.equal(sinifli(md, "avp-metin-durum")[0].textContent, DM.mdOnizlendi, "panelde de bilgi satırı " + lang);
  }
});

test("vpux216 Kaydet: surucu.metin(is_id, değişenler) → kart yeni metinle yeniden kurulur; meta 'Düzenlendi', 'Kalite kontrolünden geçti' yok; Ayrıntılar 'Metin'; toast + Geri al; odak düzelt satırında (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], DM = DVM.METIN[lang];
    const D = canliDom(lang, { ek: v216Ortam() });
    const r = v216Sonuc();
    D.olay("son", r);
    const ub0 = sinifli(D.panel, "avp-sonuc-meta")[0];
    assert.ok(ub0.children.some(c => c.textContent === M.hazirNeden), lang);
    const md = sinifli(D.panel, "avp-metin-ac")[0];
    yazT(mdGirdi(md), "Çay mı?");
    dugmeBul(md, DM.mdKaydet)[0].click();
    await bekleKos(() => D.toastlar.length > 0);
    assert.deepEqual(D.metinIstek, [[r.is_id, [{ yol: "sahneler.0.metinler.0.metin", metin: "Çay mı?" }]]]);
    assert.equal(r.proje.sahneler[0].metinler[0].metin, "Çay mı?"); assert.equal(r.sahneler[0].veri.metinler[0], "Çay mı?");
    assert.deepEqual(r.metin_duzen, { ozgun: { "sahneler.0.metinler.0.metin": 9 } });
    const mt = sinifli(D.panel, "avp-sonuc-meta")[0];
    assert.deepEqual(mt.children.map(c => c.textContent), [M.durumHazir, M.ozetSure.replace("{n}", "3"), M.b_ikili_sec, M.duzenlendi], lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-neden").length, 0, "'Kalite kontrolünden geçti' yazılmaz " + lang);
    assert.ok(ayrinti(D).textContent.includes(M.aMetin) && ayrinti(D).textContent.includes(M.aMetinDuzen), lang);
    const t = D.toastlar[0].o;
    assert.equal(t.metin, DM.mdTamam); assert.equal(t.eylem, DM.mdGeriAl);
    const yeni = sinifli(D.panel, "avp-metin-ac")[0];
    assert.notEqual(yeni, md, "kart yeniden kuruldu " + lang);
    assert.equal(D.odak, yeni.children[0], "odak yeni 'Metni düzelt' satırında " + lang);
    assert.equal(t.odakGeri, yeni.children[0]);
    assert.equal(birincilX(D.panel).length, 1);
    /* Geri al: önceki metin aynı uçla; düzeltme kalkınca 'Düzenlendi' de kalkar */
    D.w.SmcAvProSurucu.__geri = true;
    const D3 = canliDom(lang, { ek: v216Ortam({ metin: (id, l) => Promise.resolve({ duzenlendi: l[0].metin !== "Kahve mi?", metin_duzen: l[0].metin !== "Kahve mi?" ? { ozgun: {} } : null }) }) });
    const r3 = v216Sonuc();
    D3.olay("son", r3);
    yazT(mdGirdi(sinifli(D3.panel, "avp-metin-ac")[0]), "Çay mı?");
    dugmeBul(sinifli(D3.panel, "avp-metin-ac")[0], DM.mdKaydet)[0].click();
    await bekleKos(() => D3.toastlar.length > 0);
    await D3.toastlar[0].o.eylemFn();
    assert.deepEqual(D3.metinIstek[1][1], [{ yol: "sahneler.0.metinler.0.metin", metin: "Kahve mi?" }]);
    assert.equal(r3.metin_duzen, undefined);
    assert.ok(sinifli(D3.panel, "avp-sonuc-meta")[0].children.every(c => c.textContent !== M.duzenlendi), lang);
  }
});

test("vpux216 Projeler'den açılan düzeltilmiş iş (/pro/is duzenlendi → metin_duzen): meta 'Düzenlendi', kalite notu yok; sınır özgün uzunluktan (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: v216Ortam() });
    D.olay("son", { ...v216Sonuc(), metin_duzen: { ozgun: { "sahneler.0.metinler.0.metin": 20 } } });
    const mt = sinifli(D.panel, "avp-sonuc-meta")[0];
    assert.equal(mt.children.at(-1).textContent, M.duzenlendi); assert.equal(sinifli(D.panel, "avp-sonuc-neden").length, 0);
    const sy = sinifli(sinifli(D.panel, "avp-metin-ac")[0], "avp-sayac")[1];
    assert.equal(sy.textContent, "9 / 23", "sınır ⌈20 × 1,15⌉ " + lang);
  }
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-metin-yuva:empty{display:none}") && css.includes("@media (max-width:860px){\n  .avp-metin-dlg{width:100%"), "dar ekranda alttan açılan sayfa");
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("if (r.metin_duzen) return '';"), "nedenMetni düzeltilmiş işte boş");
});

// ---------------------------------------------------------------- vpux217 (GX6.1a + GX6.3a): Ses: Yok · Müzik + kenarlıklı 1:1 / 16:9 ----------------------------------------------------------------
const PSES = require(new URL("assets/aivideo-pro-ses.js", SITE).pathname);
const SESM = require(new URL("assets/aivideo-ses.js", SITE).pathname);
/* vpux21Ortam + Pro ses: SmcAvSes gerçek sentez (Node'da belirlenimli), baglam/oynat sayılır (AudioContext yalnız jestte);
   aac: sahte AudioEncoder + AudioData; ac: ses bağlamı (MediaStreamDestination) var mı; kare: host bitmap döner, tuval çizimi kaydedilir */
function v217Ortam({ aac = true, ac = false, webcodecs = true, sesYok = false, nav = MAC } = {}) {
  return (w, D) => {
    vpux21Ortam({ nav })(w, D);
    if (!webcodecs) { delete w.VideoEncoder; delete w.VideoFrame; delete w.AivideoMux; }
    D.bag = 0; D.calan = []; D.durdu = 0; D.muxCfg = []; D.sesEkle = 0; D.aeCfg = []; D.cizim = []; D.hostKare = []; D.ve = 0; D.mrOpt = []; D.iz = 0; D.depo = new Map();
    const ctx = { state: "running", resume() {}, createBuffer: (n, len, sr) => ({ n, len, sr, k: Array.from({ length: n }, () => ({ set() {} })), getChannelData(i) { return this.k[i]; } }),
      createMediaStreamDestination: () => ({ stream: { getAudioTracks: () => [{ tur: "ses", stop() {} }] } }),
      createBufferSource: () => ({ connect() {}, start() { D.sesBasla = (D.sesBasla || 0) + 1; }, stop() {}, disconnect() {} }) };
    if (!sesYok) {
      w.SmcAvProSes = PSES;
      w.SmcAvSes = { ...SESM, baglam: () => { D.bag++; return ac ? ctx : { state: "running" }; }, mevcutBaglam: () => (D.bag && ac ? ctx : null),
        oynat: (K, o) => { D.calan.push({ n: K.length, bas: o.bas, sr: o.ornekHizi }); return { durdur() { D.durdu++; } }; } };
    }
    w.localStorage = { getItem: k => (D.depo.has(k) ? D.depo.get(k) : null), setItem: (k, v) => D.depo.set(k, String(v)), removeItem: k => D.depo.delete(k) };
    w.SmcAvSahne = { olustur: () => ({ ac: async () => {}, yukle: async () => {}, kare: async (id, t, kw, kh) => { D.hostKare.push([kw, kh]); return { bmp: id }; }, kapat() {} }) };
    if (webcodecs) {
      const VE0 = w.VideoEncoder;
      w.VideoEncoder = class extends VE0 { constructor(o) { super(o); D.ve++; } };
      w.AivideoMux = { olustur: c => { D.muxCfg.push(c); return { videoEkle() {}, sesEkle() { D.sesEkle++; }, bitir: () => new Uint8Array(4) }; } };
    }
    if (aac) {
      w.AudioEncoder = class { static async isConfigSupported(c) { return { supported: c.codec === "mp4a.40.2" }; }
        constructor(o) { this.o = o; this.encodeQueueSize = 0; } configure(c) { D.aeCfg.push(c); }
        encode(ad) { this.o.output({ byteLength: 2, copyTo() {}, timestamp: ad.timestamp, duration: 0 }, { decoderConfig: { description: new Uint8Array([0x11, 0x90]) } }); }
        async flush() {} close() {} };
      w.AudioData = class { constructor(o) { Object.assign(this, o); } close() {} };
    }
    w.MediaRecorder = class { static isTypeSupported() { return true; } constructor(st, o) { D.mr++; D.mrOpt.push(o); D.izler = st.izler || []; } start() {}
      stop() { this.ondataavailable({ data: new Blob(["v"]) }); setTimeout(() => this.onstop(), 0); } };
    const ce = w.document.createElement;
    w.document.createElement = t => {
      const n = ce(t);
      if (t === "canvas") {
        n.getContext = () => { const c = { fillStyle: "", fillRect: (x, y, a, b) => D.cizim.push(["dolgu", n.width, n.height, x, y, a, b, c.fillStyle]), drawImage: (bm, x, y, a, b) => D.cizim.push(["kare", n.width, n.height, x, y, a, b]) }; return c; };
        n.captureStream = () => { const izler = [{ requestFrame() {}, stop() {} }]; return { izler, getVideoTracks: () => izler.slice(0, 1), addTrack: z => { izler.push(z); D.iz++; }, getAudioTracks: () => izler.slice(1) }; };
      }
      return n;
    };
  };
}
const V217 = (ek = {}) => ({ ...V29(), kabuk: { palet: { bg: "#102030" } }, sahneler: [{ id: "s1", sure: 0.1, veri: {}, kod: "sahne(function(){})" }, { id: "s2", sure: 0.1, veri: {}, kod: "sahne(function(){})" }], ...ek });
const sesSeg = D => sinifli(D.panel, "avp-ses-seg")[0];
const sesSec = (D, v) => bul(sesSeg(D), x => x.attrs["data-deger"] === v)[0].click();
const oranOge = (D, o) => bul(sinifli(D.panel, "avp-sonuc-diger")[0], x => cocukSinif(x, "avp-diger-" + o))[0];

test("vpux217 GX6.3a oranOlcu: 1:1 kısa kenar², 16:9 uzun × kısa; iç 9:16 kare tam yükseklikte ortada; dikey ve bilinmeyen oran iç yok; bit hızı tabanla aynı", () => {
  const D1080 = { w: 1080, h: 1920, fps: 30, bit: 8e6 }, D720 = { w: 720, h: 1280, fps: 30, bit: 4e6 };
  assert.deepEqual([...A.ORAN], ["dikey", "kare", "yatay"]);
  const j = x => JSON.parse(JSON.stringify(x));
  assert.deepEqual(j(A.oranOlcu("kare", D1080)), { w: 1080, h: 1080, fps: 30, bit: 8e6, ic: { x: 236, y: 0, w: 608, h: 1080 } });
  assert.deepEqual(j(A.oranOlcu("yatay", D1080)), { w: 1920, h: 1080, fps: 30, bit: 8e6, ic: { x: 656, y: 0, w: 608, h: 1080 } });
  assert.deepEqual(j(A.oranOlcu("kare", D720)), { w: 720, h: 720, fps: 30, bit: 4e6, ic: { x: 157, y: 0, w: 405, h: 720 } });
  assert.deepEqual(j(A.oranOlcu("yatay", D720)), { w: 1280, h: 720, fps: 30, bit: 4e6, ic: { x: 437, y: 0, w: 405, h: 720 } });
  assert.deepEqual(j(A.oranOlcu("dikey", D1080)), { ...D1080, ic: null });
  assert.deepEqual(j(A.oranOlcu("kare-degil", D1080)), { ...D1080, ic: null });
  assert.equal(A.oranOlcu("kare").w, 720, "taban yoksa 720");
  for (const o of ["kare", "yatay"]) for (const t of [D1080, D720]) {
    const x = A.oranOlcu(o, t);
    assert.ok(Math.abs(x.ic.w / x.ic.h - 9 / 16) < 0.002, "9:16 korunur");
    assert.ok(Math.abs(x.ic.x * 2 + x.ic.w - x.w) <= 1, "ortada");
    assert.ok(x.ic.x + x.ic.w <= x.w && x.ic.h === x.h);
  }
});

test("vpux217 GX6.1a: önizlemenin altında 'Ses: Yok · Müzik' segmenti (sol sütun, Seslendirme yok), varsayılan Yok; seçim hatırlanır; SmcAvProSes yoksa segment yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const P = PSES.METIN[lang], D = canliDom(lang, { ek: v217Ortam() });
    D.olay("son", V217());
    const sol = sinifli(D.panel, "avp-sonuc-sol")[0];
    assert.deepEqual(sol.children.map(c => c.className), ["av-onizleme avp-onizleme", "avp-ses", "avp-yz"], "önizleme, hemen altında ses (vpux32d: altında YZ notu) " + lang);
    const g = sesSeg(D);
    assert.equal(g.attrs.role, "radiogroup");
    assert.equal(bul(D.panel, x => x.id === g.attrs["aria-labelledby"])[0].textContent, P.ad, lang);
    assert.deepEqual(g.children.map(b => [b.textContent, b.attrs["aria-checked"]]), [[P.yok, "true"], [P.muzik, "false"]], lang);
    assert.equal(sinifli(sol, "avp-ses-not")[0].textContent, P.notYok);
    sesSec(D, "muzik");
    assert.equal(D.depo.get(PSES.DEPO), "muzik", "tercih yazıldı " + lang);
    assert.equal(D.bag, 0, "seçim (oynamıyorken) AudioContext kurmaz " + lang);
    const D2 = canliDom(lang, { ek: (w, X) => { v217Ortam()(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D2.olay("son", V217());
    assert.equal(sesSeg(D2).children[1].attrs["aria-checked"], "true", "hatırlanan Müzik " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek amber İndir " + lang);
    const Y = canliDom(lang, { ek: v217Ortam({ sesYok: true }) });
    Y.olay("son", V217());
    assert.equal(sinifli(Y.panel, "avp-ses").length, 0, "ses modülü yoksa segment yok " + lang);
    assert.deepEqual(sinifli(Y.panel, "avp-sonuc-sol")[0].children.map(c => c.className), ["av-onizleme avp-onizleme", "avp-yz"], "vpux32d: YZ notu ses modülünden bağımsız");
  }
});

test("vpux217 GX6.1a: AudioContext jest öncesi kurulmaz; Oynat (Müzik) kurar ve müziği önizlemeyle çalar, Yok'ta çalmaz; durunca durur (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: (w, X) => { v217Ortam()(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217({ sahneler: [{ id: "s1", sure: 0.4, veri: {}, kod: "sahne(function(){})" }] }));
    await tik(); await tik();
    assert.equal(D.bag, 0, "açılışta ve önizleme hazırken AudioContext yok " + lang);
    const b = sinifli(D.panel, "avp-oynat-ust")[0];
    b.click();
    assert.equal(D.bag, 1, "Oynat jestinde kuruldu " + lang);
    assert.ok(await bekleKos(() => D.calan.length === 1), "müzik çaldı " + lang);
    assert.equal(D.calan[0].n, 2); assert.equal(D.calan[0].sr, PSES.ORNEK_HIZI); assert.ok(D.calan[0].bas >= 0 && D.calan[0].bas < 0.4);
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.oynat), "bitti " + lang);
    assert.ok(D.durdu >= 1, "bitince müzik durdu " + lang);
    const Y = canliDom(lang, { ek: v217Ortam() });
    Y.olay("son", V217({ sahneler: [{ id: "s1", sure: 0.2, veri: {}, kod: "sahne(function(){})" }] }));
    sinifli(Y.panel, "avp-oynat-ust")[0].click();
    assert.ok(await bekleKos(() => sinifli(Y.panel, "avp-oynat-ust")[0].attrs["aria-label"] === M.durdur));
    assert.equal(Y.bag, 0, "Yok: bağlam kurulmaz " + lang); assert.equal(Y.calan.length, 0);
    // çalarken Müzik seçilince anında
    sesSec(Y, "muzik");
    assert.equal(Y.bag, 1, "segment jesti bağlamı kurar " + lang);
    assert.ok(await bekleKos(() => Y.calan.length === 1), "çalarken anında müzik " + lang);
    sesSec(Y, "yok");
    assert.ok(Y.durdu >= 1, "Yok'a dönünce susar " + lang);
  }
});

test("vpux217 GX6.1a: Müzik + WebCodecs → MP4'te AAC ses izi (mux ses yapılandırması, sesEkle), AudioContext kurulmaz; Yok → sessiz MP4 (bugünkü yol) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: (w, X) => { v217Ortam()(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217());
    await tik(); await tik();   // inceleme 1: AAC desteği segment kurulurken öğrenildi (kullanıcı basmadan önce)
    await urlSay(D, async () => { parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 1); });
    assert.deepEqual(D.indirAd, ["kahve-mi-cay-mi-viral-pro.mp4"], lang);
    assert.equal(D.muxCfg.length, 1);
    assert.deepEqual(D.muxCfg[0].ses, { codec: "aac", ornekHizi: 48000, kanal: 2, oncu: 1024 }, "ses izi " + lang);
    assert.ok(D.sesEkle >= 1, "AAC parçaları mux'a " + lang);
    assert.equal(D.aeCfg[0].codec, "mp4a.40.2"); assert.equal(D.aeCfg[0].bitrate, 128000);
    assert.equal(D.bag, 0, "WebCodecs yolunda AudioContext gerekmez " + lang);
    assert.equal(D.mr, 0, "kayda düşmedi");
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.indirBasladi), "ek not yok " + lang);
    assert.equal(sesSeg(D).children.some(b => "aria-disabled" in b.attrs), false, "hazırlık bitince segment açık " + lang);
    const Y = canliDom(lang, { ek: v217Ortam() });
    Y.olay("son", V217());
    await urlSay(Y, async () => { parca(Y).ind.click(); await bekleKos(() => Y.indirAd.length === 1); });
    assert.equal(Y.muxCfg[0].ses, null, "Yok: ses izi yok " + lang); assert.equal(Y.sesEkle, 0); assert.equal(Y.aeCfg.length, 0);
  }
});

test("vpux217 GX6.1a: WebCodecs var AAC yok → WebM kaydında AudioContext ses izi (Opus); hiçbiri yoksa video sessiz iner ve tek cümleyle söylenir (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: (w, X) => { v217Ortam({ aac: false, ac: true })(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217());
    await urlSay(D, async () => { parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 1); });
    assert.equal(D.bag, 1, "İndir jestinde bağlam " + lang);
    assert.equal(D.mr, 1, "gerçek zamanlı kayıt " + lang);
    assert.match(D.mrOpt[0].mimeType, /opus/); assert.equal(D.mrOpt[0].audioBitsPerSecond, 128000);
    assert.equal(D.iz, 1, "ses izi akışa eklendi " + lang); assert.equal(D.sesBasla, 1);
    assert.deepEqual(D.indirAd, ["kahve-mi-cay-mi-viral-pro.webm"]);
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.indirBasladi), lang);
    const S = canliDom(lang, { ek: (w, X) => { v217Ortam({ aac: false, webcodecs: false, ac: false })(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    S.olay("son", V217());
    await urlSay(S, async () => { parca(S).ind.click(); await bekleKos(() => S.indirAd.length === 1); });
    assert.equal(S.iz, 0); assert.equal(S.mrOpt[0].mimeType.includes("opus"), false);
    assert.ok(await bekleKos(() => parca(S).dp.textContent === M.sesEklenemedi + " " + M.indirBasladi), "sessiz: tek cümle, başta (inceleme 8) " + lang);
  }
});

test("vpux217 GX6.1a: ses değişince hazır video ve paylaşım kartı bırakılır, durum söyler; sonraki İndir yeni sesle kodlar; hazırlıkta segment kilitli (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v217Ortam() });
    D.olay("son", V217());
    await urlSay(D, async () => {
      parca(D).ind.click();
      assert.ok(sesSeg(D).children.every(b => b.attrs["aria-disabled"] === "true"), "hazırlanırken kilitli " + lang);
      await bekleKos(() => D.indirAd.length === 1);
      assert.equal(sinifli(D.panel, "avp-yayin")[0].children.length > 0, true, "kart kuruldu");
      parca(D).ind.click();
      assert.equal(D.ve, 1, "aynı ses: yeniden kodlanmaz " + lang);
      sesSec(D, "muzik");
      assert.equal(sinifli(D.panel, "avp-yayin")[0].children.length, 0, "eski sesli kart kalktı " + lang);
      assert.ok(await bekleKos(() => parca(D).dp.textContent === M.sesDegistiKart), "kart açıktı: cümle kartı da söyler (inceleme 2) " + lang);
      parca(D).ind.click();
      await bekleKos(() => D.indirAd.length === 3);
      assert.equal(D.ve, 2, "yeni sesle yeniden kodlandı " + lang);
      assert.ok(D.muxCfg[1].ses, "ikinci videoda ses izi " + lang);
    });
    const Y = canliDom(lang, { ek: v217Ortam() });
    Y.olay("son", V217()); sesSec(Y, "muzik");
    assert.ok(await bekleKos(() => true));
    assert.equal(parca(Y).dp.textContent, "", "hazır video yokken duyuru yok " + lang);
  }
});

test("vpux217 GX6.3a: Diğer › Kare (1:1) / Yatay (16:9) indir · kenarlıklı — 720×720 / 1280×720 MP4, 9:16 kare ortada tam yükseklikte, kenarlar palet.bg; '-viral-pro-kare/-yatay'; kart açılmaz; ikinci seçim yeniden kodlamaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v217Ortam({ nav: IPHONE }) });
    D.olay("son", V217());
    await tik(); await tik();
    for (const [o, W, H, x] of [["kare", 720, 720, 157], ["yatay", 1280, 720, 437]]) {
      const oge = oranOge(D, o === "kare" ? "kare" : "yatay");
      assert.equal(ogeAd(oge), o === "kare" ? M.kareIndir : M.yatayIndir, lang);
      assert.equal("aria-disabled" in oge.attrs, false, "önizleme açık: etkin " + lang);
      D.cizim.length = 0; D.hostKare.length = 0;
      const n0 = D.indirAd.length;
      await urlSay(D, async () => { oge.click(); await bekleKos(() => D.indirAd.length === n0 + 1); });
      assert.equal(D.indirAd.at(-1), "kahve-mi-cay-mi-viral-pro-" + o + ".mp4", lang);
      const c = D.cfg.at(-1);
      assert.deepEqual([c.width, c.height], [W, H], o + " " + lang);
      const kareler = D.cizim.filter(z => z[0] === "kare" && z[1] === W && z[2] === H);
      assert.ok(kareler.length >= 1);
      assert.ok(kareler.every(z => z[3] === x && z[4] === 0 && z[5] === 405 && z[6] === 720), "iç kare ortada " + o);
      assert.ok(D.cizim.some(z => z[0] === "dolgu" && z[1] === W && z[3] === 0 && z[4] === 0 && z[5] === W && z[6] === H && z[7] === "#102030"), "kenarlar palet zemini (kabuk.palet.bg) " + o);
      assert.ok(D.hostKare.every(([kw, kh]) => kw === 405 && kh === 720), "sahne 9:16 boyutunda çizilir " + o);
      assert.ok(await bekleKos(() => parca(D).dp.textContent === M.oranBasladi), lang);
    }
    assert.equal(D.yayinAc.length, 0, "kenarlıklı videonun paylaşım kartı yok " + lang);
    assert.equal(D.kapakIstek.length, 0, "kapak hazırlanmaz " + lang);
    const ve0 = D.ve;
    oranOge(D, "kare").click();
    await bekleKos(() => D.indirAd.length === 3);
    assert.equal(D.ve, ve0, "aynı oran + ses yeniden kodlanmaz " + lang);
    // 9:16 İndir ayrı kalır: kenarlıklı video onun yerine geçmez
    await urlSay(D, async () => { parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 4); });
    assert.equal(D.indirAd.at(-1), "kahve-mi-cay-mi-viral-pro.mp4"); assert.deepEqual([D.cfg.at(-1).width, D.cfg.at(-1).height], [720, 1280]);
  }
});

test("vpux217 GX6.3a: 3 biçim × 3 oran çıktı ölçüsü (masaüstü 1080 tabanı); kenarlıklı videoda Müzik ses izi; önizleme açılmadıysa oran öğeleri pasif + gerekçe (TR/EN)", async () => {
  const bicimler = ["ikili_sec", "sohbet", "test"];
  for (const b of bicimler) {
    const D = canliDom("tr", { ek: (w, X) => { v217Ortam()(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217({ proje: { baslik: "Kahve mi çay mı", bicim: b } }));
    await tik(); await tik();
    await urlSay(D, async () => {
      parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 1);
      oranOge(D, "kare").click(); await bekleKos(() => D.indirAd.length === 2);
      oranOge(D, "yatay").click(); await bekleKos(() => D.indirAd.length === 3);
    });
    assert.deepEqual(D.cfg.map(c => [c.width, c.height]), [[1080, 1920], [1080, 1080], [1920, 1080]], b);
    assert.ok(D.muxCfg.every(c => c.ses && c.ses.codec === "aac"), "üç çıktıda da ses izi " + b);
    assert.deepEqual(D.muxCfg.map(c => [c.video.genislik, c.video.yukseklik]), [[1080, 1920], [1080, 1080], [1920, 1080]]);
  }
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], N = canliDom(lang, { ek: v217Ortam() });
    N.olay("son", V217({ sahneler: [] }));
    await tik(); await tik();
    for (const o of ["kare", "yatay"]) {
      const x = oranOge(N, o), not = sinifli(x, "avp-diger-not")[0];
      assert.equal(x.attrs["aria-disabled"], "true", o + " " + lang);
      assert.equal(not.hidden, false); assert.equal(not.textContent, M.oranOnizYok);
    }
  }
});

// ---- vpux217 inceleme ----
test("vpux217 inceleme 1: AudioEncoder var ama AAC yok — Oynat'a basılmadan İndir: jest ses bağlamını kurar, müzik WebM kaydına girer (sessiz MP4 + yanlış cümle yok) (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: (w, X) => { v217Ortam({ aac: true, ac: true })(w, X); w.AudioEncoder.isConfigSupported = async () => ({ supported: false }); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217());
    await tik(); await tik();
    assert.equal(D.bag, 0, "basmadan bağlam yok " + lang);
    await urlSay(D, async () => { parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 1); });
    assert.equal(D.bag, 1, "İndir jestinde bağlam " + lang);
    assert.equal(D.mr, 1, "gerçek zamanlı kayıt " + lang); assert.match(D.mrOpt[0].mimeType, /opus/);
    assert.equal(D.iz, 1); assert.equal(D.sesBasla, 1);
    assert.deepEqual(D.indirAd, ["kahve-mi-cay-mi-viral-pro.webm"], lang);
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.indirBasladi), "müzik eklendi: ek cümle yok " + lang);
    // AAC desteği henüz bilinmiyorsa (hemen basış) da bağlam kurulur: kesin değilse güvenli yol
    const H = canliDom(lang, { ek: (w, X) => { v217Ortam({ aac: true, ac: true })(w, X); w.AudioEncoder.isConfigSupported = () => new Promise(() => {}); X.depo.set(PSES.DEPO, "muzik"); } });
    H.olay("son", V217());
    parca(H).ind.click();
    assert.equal(H.bag, 1, "AAC bilinmiyor: jestte bağlam " + lang);
  }
});

test("vpux217 inceleme 2: ses değişince kart açıksa yazılan açıklama yeni karta taşınır; kart gönderirken ses değişmez, seçim geri alınır ve toast söyler (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v217Ortam() });
    D.olay("son", V217());
    await tik(); await tik();
    await urlSay(D, async () => {
      parca(D).pay.click();
      await bekleKos(() => D.yayinAc.length === 1);
      const yE = sinifli(D.panel, "avp-yayin")[0], ta = { value: D.yayinAc[0].caption + " — benim notum" };
      let mesgul = true;
      yE.querySelector = q => (q === "textarea" ? ta : q === '[aria-busy="true"]' && mesgul ? {} : null);
      sesSec(D, "muzik");
      assert.deepEqual(sesSeg(D).children.map(b => b.attrs["aria-checked"]), ["true", "false"], "gönderim sürerken seçim geri alındı " + lang);
      assert.equal(D.depo.get(PSES.DEPO), "yok", "tercih de geri " + lang);
      assert.equal(D.toastlar.at(-1).o.metin, M.sesPaylasimSurer, lang);
      assert.ok(yE.children.length > 0, "kart yerinde " + lang);
      mesgul = false;
      sesSec(D, "muzik");
      assert.equal(yE.children.length, 0, "kart kalktı " + lang);
      assert.ok(await bekleKos(() => parca(D).dp.textContent === M.sesDegistiKart), lang);
      parca(D).pay.click();
      await bekleKos(() => D.yayinAc.length === 2);
      assert.equal(D.yayinAc[1].caption, ta.value, "yazılan açıklama yeni kartta " + lang);
      assert.ok(D.muxCfg.at(-1).ses, "yeni video müzikli " + lang);
    });
  }
});

test("vpux217 inceleme 5 + 7: önizleme açılmadıysa ses satırı gizli; durdurmak için basış ses bağlamı kurmaz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], N = canliDom(lang, { ek: v217Ortam() });
    N.olay("son", V217({ sahneler: [] }));
    await tik(); await tik();
    assert.equal(sinifli(N.panel, "avp-ses")[0].hidden, true, "önizleme yok: ses satırı gizli " + lang);
    const D = canliDom(lang, { ek: (w, X) => { v217Ortam()(w, X); X.depo.set(PSES.DEPO, "muzik"); } });
    D.olay("son", V217({ sahneler: [{ id: "s1", sure: 2, veri: {}, kod: "sahne(function(){})" }] }));
    await tik(); await tik();
    assert.equal(sinifli(D.panel, "avp-ses")[0].hidden, false, lang);
    const b = sinifli(D.panel, "avp-oynat-ust")[0];
    b.click();
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.durdur), lang);
    b.click();
    assert.equal(D.bag, 1, "durdurma basışı bağlam kurmadı " + lang);
    assert.ok(await bekleKos(() => b.attrs["aria-label"] === M.oynat), "durdu " + lang);
  }
  assert.ok(oku("assets/aivideo-pro.css").includes(".avp-ses[hidden]{display:none}"));
});

test("vpux217 inceleme kaynak: sonuç ekranından çıkınca sentez önbelleği bırakılır; kenarlıklıda İptal odağı Diğer'e; hazırlık yolunda ses notu toast'ta", () => {
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(/function temizle\(araKal\) \{[^]*?if \(PS\) PS\.birak\(\);[^]*?\n {4}\}/.test(AR), "temizle PS.birak");   // vpux37: araKal parametresi
  assert.ok(AR.includes("const geri = (hazirla || oran) && d.activeElement"));
  assert.ok(AR.includes("if (hazirla) { if (sesNot) bildir(sesNot, 'bilgi'); return sonuc; }"));
  assert.ok(AR.includes("const acJ = PS && ses === 'muzik' && !(wc && aacK === true) ? PS.baglam(SA) : null;"));
  for (const lang of ["tr", "en"]) for (const k of ["sesDegistiKart", "sesPaylasimSurer"]) assert.ok(A.METIN[lang][k], lang + " " + k);
});

test("vpux217 kaynak: AI Video ses modülü ve sahne kodları değişmez; Pro ses yalnız aivideo-pro-ses.js'te; satır içi stil yok; CSS bölümü (sol sütun, nötr seçim çizgisi, oran öğeleri)", () => {
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("PS.segment({ el, kimlik, en: EN, depo: depoY, degisti: v => sesDegisti(r, dis, v) })"));
  assert.ok(AR.includes("x: M.kareIndir") && AR.includes("x: M.yatayIndir"));
  assert.ok(!/new (window\.)?AudioContext|webkitAudioContext/.test(AR), "AudioContext yalnız SmcAvSes.baglam ile");
  assert.ok(!/\.style\.|innerHTML/.test(AR.replace(/\/\*[^]*?\*\//g, "")));
  const css = oku("assets/aivideo-pro.css"), i = css.indexOf("/* ---------- vpux217 (p46)");
  assert.ok(i > 0);
  const b = css.slice(i);
  assert.ok(b.includes(".avp-sonuc-sol{display:grid;gap:var(--s2);min-width:0;align-content:start}"));
  assert.ok(b.includes(".avp-sonuc-sol>.avp-onizleme{grid-area:auto}"));
  assert.ok(b.includes('.ck-seg.avp-ses-seg>[role="radio"][aria-checked="true"]{box-shadow:var(--ck-sh-1),var(--ck-seg-ic),inset 0 -2px 0 var(--ink)}'), "seçim çizgisi nötr (tek amber İndir)");
  assert.ok(b.includes('.ck-acilir__oge.avp-diger-oran[aria-disabled="true"]'));
  assert.ok(!/z-index|!important|url\(|accent|#ffb71b/i.test(b.replace(/\/\*[^]*?\*\//g, "")));
});

// ---------------------------------------------------------------- vpux219 (GX4.1 / G11): formda "Ayrıntılar · Marka sesi" ----------------------------------------------------------------
/* Sürücü taklidine markaSesi eklenir: o = özet nesnesi | 'hata' (reddeder) | 'tut' (hiç bitmez); D.markaCagri her çağrının argümanı */
const v219 = (lang, o, ek) => canliDom(lang, { bekleyen: false, bilgi: { sure_sn: SURE4 }, ek: (w, D) => {
  D.markaCagri = [];
  const olustur = w.SmcAvProSurucu.olustur;
  w.SmcAvProSurucu.olustur = x => Object.assign(olustur(x), { markaSesi: s => { D.markaCagri.push(s); return o === "hata" ? Promise.reject(new Error("x")) : o === "tut" ? new Promise(() => {}) : Promise.resolve(o); } });
  if (ek) ek(w, D);
} });
const markaSatir = D => sinifli(D.panel, "avp-marka-ac")[0];
const markaOzetX = D => sinifli(markaSatir(D).children[0], "st-ozet")[0].textContent;
const MK_VAR = { durum: "var", tonlar: ["samimi", "net"], yasak_n: 3 };

test("vpux219 AR: 'Ayrıntılar · Marka sesi açık ›' Süre'nin hemen altında, kapalı details.st-acilir; profil varsa ck-onay varsayılan açık + ck-meta ton/yasak sayısı + Düzenle bağlantısı; gönderimde marka_sesi true, kapatınca false (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = v219(lang, MK_VAR), fm = formu(D);
    const sira = fm.children.map(n => ["avp-istem", "avp-ornek-cipler", "avp-niyet", "avp-bicim-ac", "avp-bicim-yardim", "avp-sure-ac", "avp-marka-ac", "avp-form-bilgi", "avp-form-maliyet", "av-eylem"].find(c => cocukSinif(n, c)) || n.tag);
    assert.deepEqual(sira, ["avp-istem", "avp-ornek-cipler", "avp-niyet", "avp-bicim-ac", "avp-bicim-yardim", "avp-sure-ac", "avp-marka-ac", "avp-form-bilgi", "avp-form-maliyet", "av-eylem"], lang);
    const md = markaSatir(D);
    assert.equal(md.tag, "details"); assert.ok(cocukSinif(md, "st-acilir") && cocukSinif(md, "avp-secim"));
    assert.equal(!!md.open, false, "satır kapalı " + lang);
    assert.equal(sinifli(md.children[0], "avp-secim-ad")[0].textContent, M.ayrinti);
    assert.equal(markaOzetX(D), "", "okunurken özet boş " + lang);
    assert.equal(sinifli(md, "avp-marka-meta")[0].textContent, M.markaOkunuyor);
    await tik();
    assert.equal(markaOzetX(D), M.markaAcik, lang);
    const lb = sinifli(md, "avp-marka-onay")[0], cb = lb.children[0], mt = sinifli(md, "avp-marka-meta")[0], a = sinifli(md, "avp-marka-bag")[0];
    assert.equal(lb.tag, "label"); assert.ok(cocukSinif(lb, "ck-onay"));
    assert.equal(cb.tag, "input"); assert.equal(cb.type, "checkbox"); assert.equal(cb.checked, true, "varsayılan açık " + lang);
    assert.equal(lb.children[1].textContent, M.markaKullan);
    assert.ok(cocukSinif(mt, "ck-meta"));
    assert.equal(cb.attrs["aria-describedby"], mt.id);
    assert.equal(mt.textContent, lang === "tr" ? "Ton: Samimi, Net ve kısa · 3 yasak kelime" : "Tone: Friendly, Short and clear · 3 banned words");
    assert.equal(a.tag, "a"); assert.ok(cocukSinif(a, "btn") && cocukSinif(a, "btn-metin"));
    assert.equal(a.href, lang === "tr" ? "/hesap/kurulum" : "/en/hesap/setup");
    assert.equal(a.textContent, M.markaDuzenle); assert.equal(a.attrs["aria-label"], M.markaDuzenleAd);
    assert.equal(birincilX(D.panel).length, 1, "tek amber " + lang);
    assert.ok(!bul(md, x => "data-birincil" in x.attrs).length);
    assert.deepEqual(D.markaCagri, [undefined], "bir kez, önbellekli okuma " + lang);
    gonderForm(D);
    assert.equal(D.baslat[0].marka_sesi, true, lang);
    // kapatınca: özet "kapalı", gövde false
    const D2 = v219(lang, MK_VAR);
    await tik();
    const cb2 = sinifli(markaSatir(D2), "avp-marka-onay")[0].children[0];
    cb2.checked = false; for (const fn of cb2._d.change || []) fn({});
    assert.equal(markaOzetX(D2), M.markaKapali, lang);
    gonderForm(D2);
    assert.equal(D2.baslat[0].marka_sesi, false, lang);
  }
});

test("vpux219 AR: ton/yasak çeşitleri — tek yasak kelime, ton seçilmemiş, yasak kelime yok (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const metin = async o => { const D = v219(lang, o); await tik(); return sinifli(markaSatir(D), "avp-marka-meta")[0].textContent; };
    assert.equal(await metin({ durum: "var", tonlar: [], yasak_n: 1 }), M.markaTonYok + " · " + M.markaYasakBir);
    assert.equal(await metin({ durum: "var", tonlar: ["veri"], yasak_n: 0 }), M.markaTon.replace("{t}", M.ton_veri) + " · " + M.markaYasakYok);
  }
  for (const t of ["samimi", "kurumsal", "esprili", "ogretici", "ilham", "net", "veri"]) for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil]["ton_" + t], dil + " " + t);
  assert.deepEqual(["samimi", "kurumsal", "esprili", "ogretici", "ilham", "net", "veri"].map(t => A.METIN.tr["ton_" + t]), ["Samimi", "Kurumsal", "Esprili", "Öğretici", "İlham verici", "Net ve kısa", "Veri odaklı"], "Marka sesi sayfasının etiketleri");
});

test("vpux219 AR: profil yok → 'Marka sesi tanımlı değil.' + Tanımla; eksik → 'ton ya da yasak kelime seçilmemiş' + Düzenle; ikisinde onay kutusu yok ve marka_sesi gövdeye girmez (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const [o, ozet, x, bag, ad] of [[{ durum: "yok", tonlar: [], yasak_n: 0 }, M.markaYokOzet, M.markaYok, M.markaTanimla, M.markaTanimlaAd], [null, M.markaYokOzet, M.markaYok, M.markaTanimla, M.markaTanimlaAd],
      [{ durum: "kismi", tonlar: [], yasak_n: 0 }, M.markaEksikOzet, M.markaEksik, M.markaDuzenle, M.markaDuzenleAd]]) {
      const D = v219(lang, o);
      await tik();
      const md = markaSatir(D);
      assert.equal(markaOzetX(D), ozet, lang);
      assert.equal(sinifli(md, "avp-marka-meta")[0].textContent, x);
      assert.equal(bul(md, n => n.tag === "input").length, 0, "onay kutusu yok " + lang);
      const a = sinifli(md, "avp-marka-bag")[0];
      assert.equal(a.textContent, bag); assert.equal(a.attrs["aria-label"], ad);
      assert.equal(a.href, M.markaYol);
      gonderForm(D);
      assert.equal("marka_sesi" in D.baslat[0], false, lang + " " + JSON.stringify(o));
    }
  }
  assert.equal(A.METIN.tr.markaYok, "Marka sesi tanımlı değil.");
  assert.equal(A.METIN.tr.markaEksik, "Marka sesinde ton seçilmemiş, yasak kelime de eklenmemiş.", "inceleme 7: yasak kelime seçilmez, eklenir");
});

test("vpux219 AR: okunamadı → onay kutusu yine var + 'tanımlıysa yine kullanılır' (sunucu profili kendisi okur), gövdede true; okunuyor → yalnız 'okunuyor', gövdede true (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = v219(lang, "hata");
    await tik(); await tik();
    const md = markaSatir(D);
    assert.equal(markaOzetX(D), M.markaAcik);
    assert.equal(sinifli(md, "avp-marka-onay")[0].children[0].checked, true);
    assert.equal(sinifli(md, "avp-marka-meta")[0].textContent, M.markaOkunamadi);
    gonderForm(D);
    assert.equal(D.baslat[0].marka_sesi, true);
    const D2 = v219(lang, "tut");
    await tik();
    assert.equal(markaOzetX(D2), "");
    assert.equal(bul(markaSatir(D2), n => n.tag === "input").length, 0);
    assert.equal(sinifli(markaSatir(D2), "avp-marka-meta")[0].textContent, M.markaOkunuyor);
    gonderForm(D2);
    assert.equal(D2.baslat[0].marka_sesi, true, "seçim varsayılan açık; profil yoksa sunucu blok koymaz " + lang);
  }
});

test("vpux219 AR: sürücüde markaSesi yoksa (eski önbellek) satır çıkmaz, gövdede alan yok; sayfa bfcache'ten dönünce özet yenile:true ile yeniden okunur", async () => {
  const D = v26("tr");
  assert.equal(sinifli(D.panel, "avp-marka-ac").length, 0);
  gonderForm(D);
  assert.equal("marka_sesi" in D.baslat[0], false);
  const dn = {};
  const D2 = v219("tr", MK_VAR, w => { w.addEventListener = (t, fn) => { (dn[t] = dn[t] || []).push(fn); }; });
  await tik();
  assert.equal(dn.pageshow.length, 1);
  dn.pageshow[0]({ persisted: false });
  assert.equal(D2.markaCagri.length, 1, "ilk yükleme sayılmaz");
  dn.pageshow[0]({ persisted: true });
  assert.deepEqual(D2.markaCagri, [undefined, { yenile: true }]);
});

test("vpux219 AR: denetim taslağında yasak_kelime insan diliyle (TR/EN), kod metinde yok", () => {
  assert.equal(A.DENETIM_KOD.yasak_kelime, "dnt_yasak");
  assert.equal(A.METIN.tr.dnt_yasak, "Metinde marka sesindeki yasak kelimelerden biri geçti. Yeniden denemede yine kontrol edilir.");
  assert.equal(A.METIN.en.dnt_yasak, "The text used one of your brand voice’s banned words. It’s checked again when you retry.");
  for (const dil of ["tr", "en"]) assert.deepEqual(A.denetimMetinleri(["yasak_kelime"], A.METIN[dil]), [A.METIN[dil].dnt_yasak]);
});

test("vpux219 CSS: Ayrıntılar satırı Süre'ye bitişik, iç düzen yerel avp-marka-* (amber/z-index/!important yok); yeni METIN anahtarları TR/EN eşli", () => {
  const css = oku("assets/aivideo-pro.css");
  const i = css.indexOf("vpux219 (p48)");
  assert.ok(i > 0);
  const b = css.slice(i).replace(/\/\*[^]*?\*\//g, "");
  assert.ok(b.includes(".avp-sure-ac+.avp-marka-ac{margin-block-start:calc(0px - var(--s3))}"));
  assert.ok(b.includes(".avp-marka-satir{display:flex;flex-wrap:wrap"));
  assert.ok(!/z-index|!important|url\(|accent|#[0-9a-f]{3,6}\b/i.test(b));
  for (const k of Object.keys(A.METIN.tr).filter(k => /^marka|^ton_|^dnt_yasak$/.test(k))) assert.ok(typeof A.METIN.en[k] === "string" && A.METIN.en[k].trim(), k);
  assert.ok(!/<|style=/.test(oku("assets/aivideo-pro-arayuz.js").slice(oku("assets/aivideo-pro-arayuz.js").indexOf("function markaSatiri"), oku("assets/aivideo-pro-arayuz.js").indexOf("/* ---- durum sözleşmesi"))), "HTML dizgisi / satır içi stil yok");
});

// ---------------------------------------------------------------- vpux219 inceleme ----------------------------------------------------------------
/* sekme deposu (sessionStorage) gerçek Map; localStorage boş kalır */
const seDepo = (ilk = {}) => { const m = new Map(Object.entries(ilk)); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
const TASLAK_K = "studyo-son-avp-taslak";

test("vpux219 inceleme 1: Düzenle/Tanımla'ya basınca istem + biçim + süre + marka seçimi sekme deposuna yazılır; yeniden yüklenen sayfa formu onlarla açar ve kaydı siler; 1 saatten eski kayıt yok sayılır; bfcache dönüşü kaydı siler (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const ss = seDepo();
    const D = v219(lang, MK_VAR, w => { w.sessionStorage = ss; });
    await tik();
    const ta = bul(formu(D), x => x.tag === "textarea")[0];
    yazT(ta, "Kahve mi çay mı, iki seçenekli");
    const cb = sinifli(markaSatir(D), "avp-marka-onay")[0].children[0];
    cb.checked = false; for (const fn of cb._d.change || []) fn({});
    sinifli(markaSatir(D), "avp-marka-bag")[0].click();
    const k = JSON.parse(ss.m.get(TASLAK_K));
    assert.equal(k.istem, "Kahve mi çay mı, iki seçenekli", lang);
    assert.equal(k.marka, false, lang);
    assert.equal(typeof k.sure, "number");
    assert.ok(Math.abs(Date.now() - k.t) < 5000);
    // yeniden yükleme: kayıtlı iş olsa bile form istemle açılır, kayıt silinir; marka kapalı gelir
    const ss2 = seDepo({ [TASLAK_K]: JSON.stringify(k) });
    const D2 = canliDom(lang, { bekleyen: true, bilgi: { sure_sn: SURE4 }, ek: w => {
      w.sessionStorage = ss2;
      const o = w.SmcAvProSurucu.olustur;
      w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { markaSesi: () => Promise.resolve(MK_VAR) });
    } });
    await tik();
    assert.equal(bul(formu(D2), x => x.tag === "textarea")[0].value, "Kahve mi çay mı, iki seçenekli", "istem geri geldi " + lang);
    assert.equal(D2.devam, 0, "kaldığı yerden sürme yerine form " + lang);
    assert.equal(ss2.m.has(TASLAK_K), false, "kayıt bir kez okunur " + lang);
    assert.equal(markaOzetX(D2), A.METIN[lang].markaKapali, "marka seçimi geri geldi " + lang);
    gonderForm(D2);
    assert.equal(D2.baslat[0].marka_sesi, false);
    // eski kayıt (1 saatten eski) ve bozuk kayıt yok sayılır, silinir
    for (const x of [JSON.stringify({ ...k, t: Date.now() - 3600001 }), "{bozuk", JSON.stringify({ t: Date.now(), istem: 5 })]) {
      const ss3 = seDepo({ [TASLAK_K]: x });
      const D3 = v219(lang, MK_VAR, w => { w.sessionStorage = ss3; });
      assert.equal(bul(formu(D3), y => y.tag === "textarea")[0].value, "", lang + " " + x);
      assert.equal(ss3.m.has(TASLAK_K), false);
    }
    // bfcache dönüşü: form yerinde, kayıt silinir
    const dn = {}, ss4 = seDepo();
    const D4 = v219(lang, MK_VAR, w => { w.sessionStorage = ss4; w.addEventListener = (t, fn) => { (dn[t] = dn[t] || []).push(fn); }; });
    await tik();
    sinifli(markaSatir(D4), "avp-marka-bag")[0].click();
    assert.equal(ss4.m.has(TASLAK_K), true);
    dn.pageshow[0]({ persisted: true });
    assert.equal(ss4.m.has(TASLAK_K), false, "bfcache: kayıt silindi " + lang);
  }
});

test("vpux219 inceleme 2: Geri dönüşte yeniden çizim odağı kaybetmez — odak bağlantıdaysa yeni bağlantıya, onay kutusundaysa yeni kutuya, o öğe artık yoksa satırın başlığına geçer", async () => {
  const dn = {};
  let o = MK_VAR;
  const D = canliDom("tr", { bekleyen: false, bilgi: { sure_sn: SURE4 }, ek: (w, D) => {
    Object.defineProperty(w.document, "activeElement", { get: () => D.odak, configurable: true });
    w.addEventListener = (t, fn) => { (dn[t] = dn[t] || []).push(fn); };
    const ol = w.SmcAvProSurucu.olustur;
    w.SmcAvProSurucu.olustur = x => Object.assign(ol(x), { markaSesi: () => Promise.resolve(o) });
  } });
  await tik();
  const a1 = sinifli(markaSatir(D), "avp-marka-bag")[0];
  a1.focus();
  dn.pageshow[0]({ persisted: true }); await tik();
  const a2 = sinifli(markaSatir(D), "avp-marka-bag")[0];
  assert.notEqual(a2, a1, "yeniden çizildi");
  assert.equal(D.odak, a2, "odak yeni bağlantıda");
  const c1 = sinifli(markaSatir(D), "avp-marka-onay")[0].children[0];
  c1.focus();
  dn.pageshow[0]({ persisted: true }); await tik();
  const c2 = sinifli(markaSatir(D), "avp-marka-onay")[0].children[0];
  assert.notEqual(c2, c1);
  assert.equal(D.odak, c2, "odak yeni onay kutusunda");
  o = { durum: "yok", tonlar: [], yasak_n: 0 };   // profil silindi: onay kutusu yok
  dn.pageshow[0]({ persisted: true }); await tik();
  assert.equal(D.odak, markaSatir(D).children[0], "kutu yok: odak satır başlığında (summary)");
  // odak satır dışındaysa yeniden çizim odağa dokunmaz
  const ta = bul(formu(D), x => x.tag === "textarea")[0];
  ta.focus();
  dn.pageshow[0]({ persisted: true }); await tik();
  assert.equal(D.odak, ta);
});

/* denetim taslağı ekranı (kayıtlı iş sürüyor: olay "son" gelir) + marka sesi sürücüsü */
const v219d = lang => canliDom(lang, { bilgi: { sure_sn: SURE4 }, ek: (w, D) => {
  const ol = w.SmcAvProSurucu.olustur;
  w.SmcAvProSurucu.olustur = x => Object.assign(ol(x), { markaSesi: () => Promise.resolve(MK_VAR) });
  tekrarYakala(w, D);
} });
test("vpux219 inceleme 3: plan yalnız yasak kelimeye takıldıysa başlık marka sesini söyler, ikinci düğme 'Forma dön' (marka satırı açık, odak onun başlığında, bildiri); başka kodla birlikteyse eski başlık ve 'Biçimi değiştir' (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = v219d(lang);
    D.olay("son", DNT({ denetim_kodlari: ["yasak_kelime", "yasak_kelime"] }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikMarka, lang);
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_yasak]);
    const ey = sinifli(k, "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.geri], lang);
    assert.equal(birincilX(D.panel).length, 1);
    ey[1].click();
    await tik();
    const md = markaSatir(D);
    assert.equal(md.open, true, "marka satırı açık " + lang);
    assert.equal(D.odak, md.children[0], "odak satır başlığında " + lang);
    assert.ok(gorunurMetin(D.panel).includes(M.dntFormMarka), lang);
    // karışık kodlar: biçim sorunu da var
    const D2 = v219d(lang);
    D2.olay("son", DNT({ denetim_kodlari: ["yasak_kelime", "baglanti"] }));
    const k2 = sinifli(D2.panel, "avp-dnt")[0];
    assert.equal(sinifli(k2, "ck-uyari__baslik")[0].textContent, M.dntBaslik);
    assert.deepEqual(sinifli(k2, "ck-uyari__eylem")[0].children.map(b => b.textContent), [M.tekrar, M.bicimDegistir]);
    // hak yoksa "Forma dön" birincil
    const D3 = v219d(lang);
    D3.olay("son", DNT({ deneme_hak: 0, denetim_kodlari: ["yasak_kelime"] }));
    const ey3 = sinifli(sinifli(D3.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey3.map(b => b.textContent), [M.geri]);
    assert.ok(ey3[0].className.includes("btn-ana") && "data-birincil" in ey3[0].attrs);
  }
  for (const k of ["dntBaslikMarka", "dntFormMarka"]) for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil][k], dil + " " + k);
});

test("vpux219 inceleme 6: dar ekranda alta sarılan Düzenle/Tanımla yazısı meta satırıyla hizalı (btn-metin iç boşluğu + kenar kadar)", () => {
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-marka-satir>.avp-marka-bag.btn-metin{margin-inline-start:calc(0px - var(--s2) - 1px)}"));
});

/* ---------- vpux31a: Konu odaklı biçim (hazırların başında, Otomatik örneği, denetim kodları) ---------- */
test("vpux31a AR: 'Konu odaklı' hazır grubun başında, Otomatik ilk ve varsayılan kalır; kart adı/yardımı/süresi; Dene çiplerinin ilki konu; tek amber (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = formDom(lang), fm = formu(D);
    const fs = sinifli(fm, "avp-bicim")[0], radyo = bul(fs, x => x.tag === "input");
    assert.deepEqual(radyo.slice(0, 2).map(r => r.value), ["oto", "konu"], lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "varsayılan Otomatik " + lang);
    const kart = bul(fs, x => x.tag === "label" && x.children[0] === radyo[1])[0];
    assert.equal(sinifli(kart, "avp-secenek-ad")[0].textContent, M.b_konu);
    assert.equal(sinifli(kart, "avp-secenek-yardim")[0].textContent, M.y_konu);
    const cip = sinifli(fm, "avp-ornek-cipler")[0].children.slice(1);
    assert.deepEqual([cip[0].attrs["data-bicim"], cip[0].textContent], ["konu", M.cip_beklenti_gercek], "ilk çip konu: beklenti ve gerçek (video3 F3) " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek amber " + lang);
  }
  assert.deepEqual([A.METIN.tr.b_konu, A.METIN.en.b_konu], ["Konu odaklı", "Topic-led"]);
  assert.deepEqual([A.METIN.tr.cip_konu, A.METIN.en.cip_konu], ["3 hata", "3 mistakes"]);
  assert.ok(!/trader|borsa|hisse|kripto|finans|stock|crypto/i.test(A.METIN.tr.ornek_konu + A.METIN.en.ornek_konu), "vitrin örneği finans konusu değil (YOL §5-20)");
});

test("vpux31a AR: Otomatik'in örneği konu; sunucu konu'yu tanımıyorsa (eski worker, Pages önce) Yazışma örneği (video3 F1: oyun değil) ve konu kartı/çipi yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], on = lang === "en" ? "Example: " : "Örnek: ";
    assert.equal(istemAlan(formDom(lang)).placeholder, on + M.ornek_konu, lang);
    const eski = ["ikili_sec", "sohbet", "burc_izgara", "ilk_ne_gordun", "test"];
    const D = formDom(lang, { bicim: eski }), fm = formu(D);
    assert.equal(istemAlan(D).placeholder, on + M.ornek_sohbet, "eski worker: oyun olmayan örnek " + lang);
    assert.deepEqual(bul(sinifli(fm, "avp-bicim")[0], x => x.tag === "input").map(r => r.value), ["oto", "sohbet", "ikili_sec", "ilk_ne_gordun", "burc_izgara", "test"], "konu kartı yok, oyunlar sonda " + lang);
    assert.equal(sinifli(fm, "avp-ornek-cipler")[0].children.slice(1).some(c => c.attrs["data-bicim"] === "konu"), false, "konu çipi yok " + lang);
  }
});

test("vpux31a AR: denetim taslağında konu kodları insan diliyle (TR/EN), kod metinde yok, her kodun cümlesi ayrı", () => {
  const K = { konu_secenek: "dnt_konu_secenek", madde_sayisi: "dnt_madde_sayisi", madde_baslik: "dnt_madde_baslik", kanit_cok: "dnt_kanit", oyun_kalibi: "dnt_oyun" };
  for (const [kod, a] of Object.entries(K)) assert.equal(A.DENETIM_KOD[kod], a, kod);
  // vpux42: madde sayısı yapıya göre değişir (efsane ve gerçek 2–5, öteki madde yapıları 3–6): cümle sayı söylemez
  assert.equal(A.METIN.tr.dnt_madde_sayisi, "Plandaki madde sayısı bu anlatım için az ya da fazlaydı.");
  // inceleme 3: kural başlıkta da kapak metinlerinde de tetiklenir; cümle "başlık" değil "açılış" der
  assert.equal(A.METIN.tr.dnt_oyun, "Videonun açılışı bir seçim oyunu gibi yazılmıştı; konu odaklı videoda konu doğrudan anlatılır.");
  assert.equal(A.METIN.en.dnt_oyun, "The opening read like a pick-one game; topic-led videos get straight to the topic.");
  for (const dil of ["tr", "en"]) {
    const M = A.METIN[dil], kodlar = Object.keys(K);
    // taslakta en çok DENETIM_GOSTER (2) cümle görünür; her kod tek başına kendi cümlesini verir
    assert.deepEqual(A.denetimMetinleri(kodlar, M), kodlar.slice(0, 2).map(k => M[K[k]]), dil);
    const L = kodlar.map(k => A.denetimMetinleri([k], M)[0]);
    assert.deepEqual(L, Object.values(K).map(a => M[a]), dil);
    assert.equal(new Set(L).size, 5, "ayrı cümleler " + dil);
    for (const t of L) assert.ok(!/_|\bkonu_|\boyun_kalibi\b/.test(t) && !t.includes("'"), "kod/düz kesme yok " + dil + ": " + t);
  }
});

// ---------------------------------------------------------------- vpux32d (YOL §6 D1): kaynaklar, "Yapay zekâ verisidir" notu, rakam kodları ----------------------------------------------------------------
import { kaynakKur } from "./aivideo-pro-olgu.js";
const K32 = (en = false) => ({ baslik: en ? "75% of buyers research first" : "Alıcıların %75'i önce araştırıyor", bicim: "konu", dil: en ? "en" : "tr", kapanis: en ? "Follow." : "Takip et.",
  sahneler: [{ id: "k", duzen: "kapak", metinler: [{ rol: "baslik", metin: "3 hata" }] },
    ...[1, 2, 3].map(i => ({ id: "m" + i, duzen: "madde", metinler: [{ rol: "baslik", metin: i + ". adım" }, { rol: "alt", metin: i === 2 ? (en ? "62% read three posts first." : "Alıcıların %62'si önce üç gönderi okuyor.") : "Kısa" }] })),
    { id: "s", duzen: "kapanis", metinler: [{ rol: "cta", metin: en ? "Follow for more" : "Takip et" }] }],
  kaynaklar: [
    { metin: "B2B alıcıların %75'i önce araştırıyor.", sayi: 75, kaynak_url: "https://www.ornek-arastirma.org/rapor?utm=x", kaynak_ad: "Örnek Araştırma" },
    { metin: "Alıcıların %62'si en az üç gönderi okuyor.", sayi: 62, kaynak_url: "https://istatistik.ornek.gov/b2b", kaynak_ad: "" },
    { metin: "Ekiplerin %41'i haftayı cuma planlıyor.", sayi: 41, kaynak_url: "https://silinen.ornek.org/a", kaynak_ad: "Silinen" },
    { metin: "Sıra numarası kaynağı", sayi: 2, kaynak_url: "https://sira.ornek.org/", kaynak_ad: "Sıra" },
  ] });
const yzKutu = D => bul(sinifli(D.panel, "avp-yz-onay")[0], x => x.tag === "input")[0];
const degistir = cb => { for (const fn of cb._d.change || []) fn({ target: cb }); };
/* v217Ortam + yazı çizen tuval: fillText kaydedilir (not), ölçüm metin uzunluğuyla */
const v32Ortam = (o = {}) => (w, D) => {
  v217Ortam(o)(w, D);
  D.yazi = [];
  const ce = w.document.createElement;
  w.document.createElement = t => {
    const n = ce(t);
    if (t === "canvas") {
      const g0 = n.getContext;
      n.getContext = () => Object.assign(g0(), { save() {}, restore() {}, beginPath() {}, rect() {}, fill() {}, stroke() {}, font: "",
        measureText: s => ({ width: String(s).length * 6 }), fillText: (s, x, y) => D.yazi.push([n.width, n.height, s, Math.round(x), Math.round(y)]) });
    }
    return n;
  };
};

test("vpux32d kaynaklar(): yalnız https (kimlik bilgisiz, ≤ 2048), rakamı görünür metinde geçen kaynak (Metni düzelt ile silinen süzülür), sıra bağlamındaki 1…madde sayılmaz, en çok 8; sunucu kaynakKur ile aynı küme", () => {
  const p = K32();
  const L = A.kaynaklar(p);
  assert.deepEqual(L.map(x => x.url), ["https://www.ornek-arastirma.org/rapor?utm=x", "https://istatistik.ornek.gov/b2b"]);
  assert.deepEqual(L.map(x => x.ad), ["Örnek Araştırma", ""], "ad boşsa boş (arayüz 'Kaynak n' yazar)");
  assert.equal(L[0].metin, "B2B alıcıların %75'i önce araştırıyor.");
  // sunucu kaynakKur (seslendirme yok) aynı kaynakları seçer
  assert.deepEqual(kaynakKur(p, p.kaynaklar).map(x => x.kaynak_url), L.map(x => x.url), "sunucu paritesi");
  const en = K32(true);
  assert.deepEqual(A.kaynaklar(en).map(x => x.url), kaynakKur(en, en.kaynaklar).map(x => x.kaynak_url), "EN paritesi");
  // Metni düzelt: "%62" metinden silinince kaynağı da görünmez
  const d = K32(); d.sahneler[2].metinler[1].metin = "Alıcıların çoğu önce birkaç gönderi okuyor.";
  assert.deepEqual(A.kaynaklar(d).map(x => x.ad), ["Örnek Araştırma"]);
  d.baslik = "Alıcılar önce araştırıyor";
  assert.deepEqual(A.kaynaklar(d), [], "rakam kalmadı: satır yok");
  // https dışı, kimlik bilgili, bozuk, uzun URL bağlantı olmaz (gösterilmez)
  for (const u of ["http://ornek.org/a", "javascript:alert(1)", "https://kul:sifre@ornek.org/", "//ornek.org/a", "ftp://ornek.org", "https://", "https://ornek.org/" + "a".repeat(2050), 42, null])
    assert.equal(A.httpsAdres(u), "", String(u).slice(0, 40));
  assert.equal(A.httpsAdres("https://Ornek.org/a b"), "https://ornek.org/a%20b");
  const x = K32(); x.kaynaklar = [{ ...x.kaynaklar[0], kaynak_url: "http://www.ornek-arastirma.org/" }, null, "metin", { sayi: "75", kaynak_url: "https://a.org" }];
  assert.deepEqual(A.kaynaklar(x), []);
  // en çok 8; bozuk proje
  const c = K32(); c.kaynaklar = Array.from({ length: 12 }, (_, i) => ({ metin: "m", sayi: 75, kaynak_url: "https://o.org/" + i, kaynak_ad: "K" + i }));
  assert.equal(A.kaynaklar(c).length, 8);
  for (const b of [null, undefined, {}, { kaynaklar: "x" }, { kaynaklar: [] }]) assert.deepEqual(A.kaynaklar(b), []);
  // saat, 7/24 ve yıl kaynağı "kullanılmış" saymaz; 10.000 → 10000
  const s = K32(); s.baslik = "09:30'da 7/24 destek"; s.sahneler[2].metinler[1].metin = "10.000 müşteri"; s.kaynaklar = [{ metin: "m", sayi: 9, kaynak_url: "https://a.org/", kaynak_ad: "Saat" }, { metin: "m", sayi: 10000, kaynak_url: "https://b.org/", kaynak_ad: "Bin" }];
  assert.deepEqual(A.kaynaklar(s).map(k => k.ad), ["Bin"]);
  // inceleme 1a: sayı okuma sunucuyla eş — "2000 müşteriye" yıl değil (olgu metnindeki 2000 kullanılmış sayılır), "1999 TL" yıl değil,
  // noktalı saat ("saat 10.00'da") sayı değil; düzenlenmemiş projede istemci sunucunun yazdığı kaynağı düşürmez
  const y = K32(); y.baslik = "2000 müşteriye ulaştık"; y.sahneler[2].metinler[1].metin = "Paket 1999 TL, toplantı saat 10.00'da";
  y.kaynaklar = [{ metin: "Ajans 2000 müşteriye hizmet veriyor.", sayi: 35, kaynak_url: "https://m.org/", kaynak_ad: "Müşteri" },
    { metin: "m", sayi: 1999, kaynak_url: "https://f.org/", kaynak_ad: "Fiyat" }, { metin: "m", sayi: 10, kaynak_url: "https://s.org/", kaynak_ad: "Saat" }];
  assert.deepEqual(A.kaynaklar(y).map(k => k.ad), ["Müşteri", "Fiyat"]);
  assert.deepEqual(A.kaynaklar(y).map(k => k.url), kaynakKur(y, y.kaynaklar).map(x => x.kaynak_url), "sunucu paritesi (yıl/saat kuralı)");
  // inceleme 1b (bilinçli fark): yalnız seslendirmede geçen rakam videoda ne görünür ne duyulur; sunucu yazar, istemci göstermez
  const v = K32(); v.baslik = "Alıcılar önce araştırıyor"; v.sahneler[2].metinler[1].metin = "Kısa"; v.sahneler[1].seslendirme = "Alıcıların yüzde 75'i önce araştırıyor.";
  assert.deepEqual(kaynakKur(v, v.kaynaklar).map(x => x.kaynak_ad), ["Örnek Araştırma"], "sunucu seslendirmeyi tarar");
  assert.deepEqual(A.kaynaklar(v), [], "istemci yalnız görünür metni tarar");
});

const V32 = (ek = {}) => ({ ...V217(), proje: K32(), ...ek });
test("vpux32d Ayrıntılar › Kaynaklar: ad + dış bağlantı (yeni sekme, noopener noreferrer), ad yoksa 'Kaynak n', URL metinde yok, olgu cümlesi altında; tam genişlik İstem'den önce; kaynaksız projede satır yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v32Ortam() });
    D.olay("son", V32());
    const dl = sinifli(D.panel, "avp-ayrinti-liste")[0];
    const dt = sinifli(dl, "avp-ayrinti-kaynak-ad")[0], dd = sinifli(dl, "avp-ayrinti-kaynak")[0];
    assert.equal(dt.textContent, M.aKaynak, lang);
    assert.equal(dl.children.indexOf(dd), dl.children.indexOf(dt) + 1);
    const a = bul(dd, x => x.tag === "a");
    assert.equal(a.length, 2, "silinen ve sıra kaynağı yok " + lang);
    assert.deepEqual(a.map(x => [x.attrs.href, x.attrs.target, x.attrs.rel]), [["https://www.ornek-arastirma.org/rapor?utm=x", "_blank", "noopener noreferrer"], ["https://istatistik.ornek.gov/b2b", "_blank", "noopener noreferrer"]]);
    assert.equal(a[0].textContent, "Örnek Araştırma↗" + M.kaynakYeni);
    assert.equal(a[1].textContent, M.kaynakAd.replace("{n}", "2") + "↗" + M.kaynakYeni, "ad yoksa Kaynak 2 " + lang);
    assert.equal(sinifli(a[0], "avp-kaynak-ok")[0].attrs["aria-hidden"], "true");
    assert.equal(sinifli(a[0], "sr")[0].textContent, M.kaynakYeni, "yeni sekme ekran okuyucuya söylenir " + lang);
    assert.equal(sinifli(dd, "avp-kaynak-metin")[0].textContent, "B2B alıcıların %75'i önce araştırıyor.");
    assert.equal(/https?:|ornek-arastirma|\.gov|\.org/.test(gorunurMetin(dd).join ? gorunurMetin(dd).join(" ") : String(gorunurMetin(dd))), false, "URL metin olarak yok " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek amber İndir " + lang);
    const Y = canliDom(lang, { ek: v32Ortam() });
    Y.olay("son", V217());
    assert.equal(sinifli(Y.panel, "avp-ayrinti-kaynak").length, 0, "kaynaksız (eski) projede satır yok " + lang);
  }
  for (const k of ["aKaynak", "kaynakYeni", "kaynakAd"]) for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil][k], dil + " " + k);
  const css = oku("assets/aivideo-pro.css");
  assert.ok(css.includes(".avp-ayrinti-liste>.avp-ayrinti-kaynak-ad,.avp-ayrinti-liste>.avp-ayrinti-kaynak{grid-column:1/-1}"));
  assert.ok(css.includes("@media (pointer:coarse){.avp-kaynak-bag{min-height:var(--dokunma)}}"), "dokunmatikte 44 px hedef");
});

test("vpux32d denetim taslağı: uydurma_oran / uydurma_rakam insan diliyle; ikisi birlikte tek cümle; yalnız bunlarsa başlık rakamı söyler, öneri Ücretsiz yeniden dene + ne olacağı, ikinci yol Forma dön (istem odakta, ipucu); başka kodla Biçimi değiştir; hak yoksa Forma dön birincil (TR/EN)", async () => {
  assert.equal(A.DENETIM_KOD.uydurma_oran, "dnt_uydurma_oran"); assert.equal(A.DENETIM_KOD.uydurma_rakam, "dnt_uydurma_rakam");
  assert.equal(A.yalnizRakamMi(["uydurma_oran"]), true); assert.equal(A.yalnizRakamMi(["uydurma_oran", "madde_sayisi"]), false); assert.equal(A.yalnizRakamMi([]), false);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.deepEqual(A.denetimMetinleri(["uydurma_oran"], M), [M.dnt_uydurma_oran]);
    assert.deepEqual(A.denetimMetinleri(["uydurma_rakam"], M), [M.dnt_uydurma_rakam]);
    assert.deepEqual(A.denetimMetinleri(["uydurma_rakam", "uydurma_oran"], M), [M.dnt_uydurma_ikisi], "tek birleşik cümle " + lang);
    assert.deepEqual(A.denetimMetinleri(["madde_sayisi", "uydurma_oran", "uydurma_rakam"], M), [M.dnt_madde_sayisi, M.dnt_uydurma_ikisi]);
    for (const k of ["dnt_uydurma_oran", "dnt_uydurma_rakam", "dnt_uydurma_ikisi", "dntBaslikRakam", "dntRakamEk", "dntFormRakam", "dntFormRakamMetin"])
      assert.ok(M[k] && !/_|uydurma|\bkod\b/i.test(M[k]), lang + " " + k);
    assert.ok(M.dntRakamEk.includes(lang === "en" ? "free retry" : "Ücretsiz yeniden deneme"), "öneri ücretsiz deneme " + lang);
    const D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT({ is_id: "is-9", denetim_kodlari: ["uydurma_oran"], proje: { bicim: "konu" } }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikRakam, lang);
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_uydurma_oran]);
    assert.ok(gorunurMetin(k).includes(M.dntRakamEk), "ne olacağı " + lang);
    assert.equal(/uydurma_|VP-DNT.*uydurma/.test(k.textContent), false, "ham kod yok " + lang);
    const ey = sinifli(k, "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.geri], "Biçimi değiştir değil " + lang);
    assert.ok("data-birincil" in ey[0].attrs && ey[0].className.includes("btn-ana") && ey[1].className.includes("btn-cizgi"));
    assert.equal(birincilX(D.panel).length, 1);
    ey[0].click();
    assert.deepEqual(D.tekrarlar, ["is-9"], "öneri ücretsiz tekrar " + lang);
    const F = canliDom(lang, { ek: tekrarYakala });
    F.olay("son", DNT({ denetim_kodlari: ["uydurma_rakam"], proje: { bicim: "konu" } }));
    sinifli(sinifli(F.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children[1].click();
    await tik();
    assert.ok(gorunurMetin(F.panel).includes(M.dntFormRakam) && gorunurMetin(F.panel).includes(M.dntFormRakamMetin), "form bildirisi " + lang);
    assert.equal(F.odak, istemAlan(F), "odak istemde " + lang);
    assert.equal(F.temizle, 1);
    const H = canliDom(lang, { ek: tekrarYakala });
    H.olay("son", DNT({ deneme_hak: 0, denetim_kodlari: ["uydurma_rakam", "uydurma_oran"], proje: { bicim: "konu" } }));
    const kh = sinifli(H.panel, "avp-dnt")[0], eh = sinifli(kh, "ck-uyari__eylem")[0].children;
    assert.deepEqual(eh.map(b => b.textContent), [M.geri]);
    assert.ok(eh[0].className.includes("btn-ana") && "data-birincil" in eh[0].attrs);
    assert.ok(gorunurMetin(kh).includes(M.hakYok) && !gorunurMetin(kh).includes(M.dntRakamEk), "hak yok: deneme vaadi yok " + lang);
    assert.deepEqual(bul(kh, x => x.tag === "li").map(x => x.textContent), [M.dnt_uydurma_ikisi]);
    const X = canliDom(lang, { ek: tekrarYakala });
    X.olay("son", DNT({ denetim_kodlari: ["uydurma_oran", "madde_sayisi"], proje: { bicim: "konu" } }));
    const kx = sinifli(X.panel, "avp-dnt")[0];
    assert.equal(sinifli(kx, "ck-uyari__baslik")[0].textContent, M.dntBaslik, "karışık: biçim başlığı " + lang);
    assert.deepEqual(sinifli(kx, "ck-uyari__eylem")[0].children.map(b => b.textContent), [M.tekrar, M.bicimDegistir]);
  }
});

test("vpux32d 'Yapay zekâ verisidir': sesin altında kit ck-onay, varsayılan kapalı, yardım aria-describedby; açınca kayıt (iş başına), önizleme kapanış sahnesinde notu çizer (videonun dilinde), durum söyler; kapatınca kalkar; yeniden açılışta hatırlanır (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: v32Ortam() });
    D.olay("son", V32());
    await tik(); await tik();
    const sol = sinifli(D.panel, "avp-sonuc-sol")[0], yz = sinifli(sol, "avp-yz")[0];
    assert.equal(sol.children.indexOf(yz), sol.children.indexOf(sinifli(sol, "avp-ses")[0]) + 1, "sesin hemen altında " + lang);
    const lb = sinifli(yz, "avp-yz-onay")[0], cb = yzKutu(D);
    assert.ok(lb.tag === "label" && lb.className.includes("ck-onay") && cb.type === "checkbox", lang);
    assert.equal(cb.checked, false, "varsayılan kapalı " + lang);
    assert.equal(lb.textContent, M.yzEtiket);
    assert.equal(bul(D.panel, x => x.id === cb.attrs["aria-describedby"])[0].textContent, M.yzYardim, lang);
    assert.equal(D.yazi.some(z => z[2] === A.METIN.tr.yzNot || z[2] === A.METIN.en.yzNot), false, "kapalıyken not çizilmez " + lang);
    cb.checked = true; degistir(cb);
    assert.deepEqual(JSON.parse(D.depo.get(A.YZ_DEPO)), [[V29_ID, 1]], "iş başına kayıt " + lang);
    assert.ok(await bekleKos(() => D.yazi.some(z => z[0] === 360 && z[2] === A.METIN.tr.yzNot)), "önizlemede not (proje dili tr) " + lang);
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.yzAcildi), lang);
    const nt = D.yazi.find(z => z[0] === 360 && z[2] === A.METIN.tr.yzNot);
    assert.equal(nt[3], 180, "ortada"); assert.ok(nt[4] > 640 * 0.8 && nt[4] < 640 * (1670 / 1920), "güvenli alanın alt kenarının hemen üstü " + nt[4]);
    D.yazi.length = 0;
    cb.checked = false; degistir(cb);
    assert.deepEqual(JSON.parse(D.depo.get(A.YZ_DEPO)), [[V29_ID, 0]]);
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.yzKapandi), lang);
    assert.equal(D.yazi.some(z => z[2] === A.METIN.tr.yzNot), false, "kapanınca çizilmez " + lang);
    // hatırlanır; EN videoda not İngilizce
    const E = canliDom(lang, { ek: (w, X) => { v32Ortam()(w, X); X.depo.set(A.YZ_DEPO, JSON.stringify([[V29_ID, 1]])); } });
    E.olay("son", V32({ kabuk: { palet: { bg: "#102030" }, dil: "en" } }));
    assert.equal(yzKutu(E).checked, true, "hatırlandı " + lang);
    E.yazi.length = 0;
    sinifli(E.panel, "avp-oynat-ust")[0].click();
    assert.ok(await bekleKos(() => E.yazi.some(z => z[2] === A.METIN.en.yzNot)), "çalarken son sahnede EN not " + lang);
    assert.equal(E.yazi.some(z => z[2] === A.METIN.tr.yzNot), false);
    assert.equal(birincilX(E.panel).length, 1, "tek amber " + lang);
    // inceleme 2: çalarken kapatıp açınca durum "gösteriyor" demez (o an kapanış sahnesi gösterilmiyor), "görünecek" der
    const ecb = yzKutu(E);
    ecb.checked = false; degistir(ecb);
    ecb.checked = true; degistir(ecb);
    assert.ok(await bekleKos(() => parca(E).dp.textContent === M.yzAcildiSonra), "çalarken: görünecek " + lang + " " + parca(E).dp.textContent);
  }
  for (const k of ["yzEtiket", "yzYardim", "yzNot", "yzAcildi", "yzAcildiSonra", "yzKapandi", "yzDegisti", "yzDegistiKart", "yzPaylasimSurer"]) for (const dil of ["tr", "en"]) assert.ok(A.METIN[dil][k], dil + " " + k);
  assert.equal(A.METIN.tr.yzNot, "Yapay zekâ verisidir"); assert.equal(A.METIN.en.yzNot, "AI-generated data");
});

test("vpux32d not dışa aktarımda: açıkken İndir'in kareleri yalnız son (kapanış) sahnede notu taşır; not değişince hazır video bırakılır ve yeniden kodlanır; hazırlıkta onay kutusu kilitli (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { ek: (w, X) => { v32Ortam()(w, X); X.depo.set(A.YZ_DEPO, JSON.stringify([[V29_ID, 1]])); } });
    D.olay("son", V32({ sahneler: [{ id: "s1", sure: 0.2, veri: {}, kod: "sahne(function(){})" }, { id: "s2", sure: 0.2, veri: {}, kod: "sahne(function(){})" }] }));
    await tik(); await tik();
    D.yazi.length = 0;
    await urlSay(D, async () => {
      parca(D).ind.click();
      assert.equal(yzKutu(D).disabled, true, "hazırlanırken kilitli " + lang);
      await bekleKos(() => D.indirAd.length === 1);
    });
    assert.equal(yzKutu(D).disabled, false, "bitince açık " + lang);
    const W = D.cfg.at(-1).width, H = D.cfg.at(-1).height, kare = D.yazi.filter(z => z[0] === W && z[1] === H && z[2] === A.METIN.tr.yzNot);
    const toplam = Math.round(0.4 * 30), son = Math.round(0.2 * 30);
    assert.ok(kare.length >= son - 1 && kare.length <= toplam - son + 1, "yalnız son sahnenin kareleri: " + kare.length);
    const ve = D.ve;
    parca(D).ind.click();
    assert.equal(D.ve, ve, "aynı not: yeniden kodlanmaz " + lang);
    const cb = yzKutu(D); cb.checked = false; degistir(cb);
    assert.ok(await bekleKos(() => parca(D).dp.textContent === M.yzDegistiKart || parca(D).dp.textContent === M.yzDegisti), "hazır video bırakıldı " + lang);
    D.yazi.length = 0;
    await urlSay(D, async () => { parca(D).ind.click(); await bekleKos(() => D.indirAd.length === 3); });
    assert.equal(D.ve, ve + 1, "notsuz yeniden kodlandı " + lang);
    assert.equal(D.yazi.some(z => z[2] === A.METIN.tr.yzNot), false, "notsuz videoda not yok " + lang);
  }
});

test("vpux32d yzOku/yzYaz: kayıt yoksa null, [[id, 0|1]] en çok YZ_MAX, en yenisi sonda, bozuk depo ve geçersiz kimlik yok sayılır; revize sonucu kaynağın açık seçimini alır", async () => {
  const m = new Map(), depo = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  assert.equal(A.yzOku(depo, "a1"), null);
  A.yzYaz(depo, "a1", true); A.yzYaz(depo, "b2", false);
  assert.equal(A.yzOku(depo, "a1"), true); assert.equal(A.yzOku(depo, "b2"), false);
  A.yzYaz(depo, "a1", false);
  assert.deepEqual(JSON.parse(m.get(A.YZ_DEPO)), [["b2", 0], ["a1", 0]], "güncellenen sona geçer");
  for (let i = 0; i < A.YZ_MAX + 5; i++) A.yzYaz(depo, "x" + i, true);
  const l = JSON.parse(m.get(A.YZ_DEPO));
  assert.equal(l.length, A.YZ_MAX); assert.equal(l.at(-1)[0], "x" + (A.YZ_MAX + 4)); assert.equal(A.yzOku(depo, "b2"), null, "en eskisi düştü");
  for (const id of ["", "a b", "<x>", "a".repeat(65), null, 5]) { A.yzYaz(depo, id, true); assert.equal(A.yzOku(depo, id), null, String(id)); }
  m.set(A.YZ_DEPO, "{bozuk"); assert.equal(A.yzOku(depo, "x1"), null);
  m.set(A.YZ_DEPO, JSON.stringify([["ok1", 1], ["kotu", 2], [3, 1], "x"])); assert.equal(A.yzOku(depo, "ok1"), true); assert.equal(A.yzOku(depo, "kotu"), null);
  assert.equal(A.yzOku(null, "ok1"), null); A.yzYaz(null, "ok1", true);
  // revize zinciri: kaynakta açık → yeni sürümde açık (kayıt yazılır)
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], D = canliDom(lang, { onay: () => true, ek: (w, X) => { kayitSaati(w, X); v32Ortam()(w, X); } });
    sonuc(D);
    const cb = yzKutu(D); cb.checked = true; degistir(cb);
    revNot(D.panel).value = "Kancayı hızlandır";
    dugmeX(D.panel, M.revize)[0].click(); await tik(); await tik();
    D.olay("son", { durum: "hazir", is_id: "is-2", sahneler: [], proje: { baslik: "Yeni kanca" }, puan: 9, esik: 8 });
    assert.equal(yzKutu(D).checked, true, "kaynağın seçimi geçti " + lang);
    assert.deepEqual(JSON.parse(D.depo.get(A.YZ_DEPO)), [["is-1", 1], ["is-2", 1]]);
  }
});

test("vpux32d notCiz: zeminle kontrastlı yazı (koyuda beyaz, açıkta #111), hap güvenli alanın alt kenarında ortada, kenarlıklıda iç karede; boş metin ya da bozuk dikdörtgen çizmez", () => {
  const kayit = () => { const L = []; return { L, ctx: { save() {}, restore() {}, beginPath() {}, rect: (...a) => L.push(["rect", ...a.map(Math.round)]), fill() {}, stroke() {}, font: "", fillStyle: "", strokeStyle: "",
    measureText: s => ({ width: s.length * 10 }), fillText(s, x, y) { L.push(["yazi", s, Math.round(x), Math.round(y), this.fillStyle, this.font]); } } }; };
  const a = kayit();
  assert.equal(A.notCiz(a.ctx, { x: 0, y: 0, w: 1080, h: 1920 }, "AI-generated data", "#101418"), true);
  const y = a.L.find(z => z[0] === "yazi"), r = a.L.find(z => z[0] === "rect");
  assert.equal(y[1], "AI-generated data"); assert.equal(y[2], 540); assert.equal(y[4], "#ffffff", "koyu zemin: beyaz");
  assert.match(y[5], /^600 30px "Manrope"/, "1080'de 30 px");
  assert.equal(r[2] + r[4], 1670, "hapın alt kenarı güvenli alanın altında");
  const b = kayit(); A.notCiz(b.ctx, { x: 0, y: 0, w: 1080, h: 1920 }, "Yapay zekâ verisidir", "#fff7e6");
  assert.equal(b.L.find(z => z[0] === "yazi")[4], "#111111", "açık zemin: koyu");
  const c = kayit(); A.notCiz(c.ctx, { x: 236, y: 0, w: 608, h: 1080 }, "AI-generated data", "#101418");
  assert.equal(c.L.find(z => z[0] === "yazi")[2], 540, "kenarlıklı: iç karenin ortası");
  assert.equal(c.L.find(z => z[0] === "rect")[2] + c.L.find(z => z[0] === "rect")[4], Math.round(1080 * 1670 / 1920));
  for (const [k, m] of [[{ x: 0, y: 0, w: 0, h: 10 }, "x"], [null, "x"], [{ x: 0, y: 0, w: 10, h: 10 }, ""]]) assert.equal(A.notCiz(kayit().ctx, k, m, "#000"), false);
  assert.equal(A.notCiz(null, { x: 0, y: 0, w: 10, h: 10 }, "x", "#000"), false);
});

/* ---------- vpux33 (YOL vpux3 vpux33): B2B Dene çipleri önce, süzgeç önerisi sunucuyla tutarlı, plan kartında kanca + yönetmenin yorumu ---------- */
import { proDenetle as proDenetle33 } from "./aivideo-pro-sema.js";
const PAL33 = { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" };
const BOS33 = { karakterler: [], secenekler: [], yonerge: "", seslendirme: "" };
function konu33(dil, maddeler, baslik) {
  return { sema: "pro1", bicim: "konu", dil, baslik, sure_ms: 4000 + maddeler.length * 7000 + 5000, tohum: 1, palet: { ...PAL33 }, karakterler: [], secenekler: [],
    brif: { kitle: dil === "en" ? "B2B sales reps" : "B2B satış ekipleri", sorun: dil === "en" ? "Replies are low" : "Yanıt oranı düşük",
      aci: dil === "en" ? "Small fixes beat new tools" : "Küçük düzeltme yeni araçtan iyi", vaat: dil === "en" ? "More replies this week" : "Bu hafta daha çok yanıt" },
    kanca_tur: "hata",
    sahneler: [{ id: "kapak", duzen: "kapak", sure_ms: 4000, ...BOS33, metinler: [{ rol: "baslik", metin: baslik }] },
      ...maddeler.map((b, i) => ({ id: `m${i + 1}`, duzen: "madde", sure_ms: 7000, ...BOS33, metinler: [{ rol: "baslik", metin: b }, { rol: "alt", metin: dil === "en" ? "One short how-to line." : "Kısa bir nasıl cümlesi." }] })),
      { id: "son", duzen: "kapanis", sure_ms: 5000, ...BOS33, metinler: [{ rol: "cta", metin: dil === "en" ? "Follow for more." : "Daha fazlası için takip et." }] }],
    kapanis: dil === "en" ? "Follow." : "Takip et.", aciklama: "", etiketler: [] };
}
test("vpux33 → video3 F1 AR: Dene çipleri örnek kimliğiyle — beşi müşteri işine göre konu, sonra Yazışma; oyun yok; ornekBicim örnek metninden biçimi bulur (eski örnekler de); çip alanı doldurur, Otomatik kalır (TR/EN)", async () => {
  assert.deepEqual(A.ORNEK_SIRA.map(o => [o.id, o.bicim]), [["beklenti_gercek", "konu"], ["once_sonra", "konu"], ["konu", "konu"], ["mit_gercek", "konu"], ["karsilastirma", "konu"], ["sohbet", "sohbet"]]);
  assert.ok(Object.isFrozen(A.ORNEK_SIRA) && A.ORNEK_SIRA.every(Object.isFrozen));
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const o of A.ORNEK_SIRA) assert.ok(!/trader|borsa|hisse|kripto|finans|stock market|crypto/i.test(M["ornek_" + o.id]), "finans dışı " + o.id + " " + lang);
    for (const eski of ["ornek_konu_eski", "ornek_konu2", "ornek_perde_arkasi"]) assert.equal(A.ornekBicim(M, M[eski]), "konu", "önceki sürümün örneği tanınır " + eski + " " + lang);
    for (const o of A.ORNEK_SIRA) assert.equal(A.ornekBicim(M, M["ornek_" + o.id]), o.bicim, o.id + " " + lang);
    assert.equal(A.ornekBicim(M, M.ornek_burc_izgara), "burc_izgara", "çipi olmayan biçimin örneği de tanınır (placeholder)");
    for (const x of ["", "Kendi istemim", null, 5]) assert.equal(A.ornekBicim(M, x), "", String(x));
    const D = canliDom(lang, { bekleyen: false, onay: () => true }), ta = istemAlan(D), fm = formu(D);
    const c2 = sinifli(fm, "avp-ornek-cipler")[0].children.slice(1).find(c => c.attrs["data-ornek"] === "karsilastirma");
    assert.ok(c2 && c2.attrs["data-bicim"] === "konu" && c2.textContent === M.cip_karsilastirma, lang);
    c2.click();
    assert.equal(ta.value, M.ornek_karsilastirma, lang);
    assert.deepEqual(secili(D, "avp-bicim"), ["oto"], "hazır biçim örneği Otomatik'i değiştirmez " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek amber " + lang);
  }
});

test("vpux33 AR: konu örnekleri (yeni 3 hata; eski 4 ve 3 madde) kendi biçiminin sunucu kuralından geçer (örneğe uyan proje: 3 / 4 / 3 madde, brif + kanca; rakam istemden) (TR/EN)", () => {
  const M = { tr: A.METIN.tr, en: A.METIN.en };
  const P33 = {
    tr: { konu: ["Randevuda 3 hata", ["Hatırlatma yok", "Tek kişide takvim", "Boş saat planı yok"]],
      konu_eski: ["4 satış hatası", ["Gündemsiz toplantı", "Takipsiz teklif", "Yanlış kişiyi aramak", "Fiyatı erken söylemek"]],
      konu2: ["Soğuk e-postada 3 hata", ["Uzun konu satırı", "Kendini anlatmak", "Belirsiz çağrı"]] },
    en: { konu: ["3 appointment mistakes", ["No reminders", "One shared notebook", "No gap plan"]],
      konu_eski: ["4 Monday sales mistakes", ["No agenda", "No follow-up", "Wrong contact", "Price too early"]],
      konu2: ["3 cold email mistakes", ["Long subject line", "Talking about yourself", "Vague ask"]] },
  };
  for (const dil of ["tr", "en"]) for (const k of ["konu", "konu_eski", "konu2"]) {
    const [bas, md] = P33[dil][k];
    const r = proDenetle33(konu33(dil, md, bas), { bicim: "konu", dil, rakam: { istem: M[dil]["ornek_" + k] } });
    assert.deepEqual(r, { ok: true, hatalar: [] }, dil + " " + k + " " + JSON.stringify(r.hatalar));
  }
});

test("vpux33 AR: Otomatik'te 'Önerimiz' yalnız konu ya da çelişkisiz güçlü oyun işaretinde (sohbet de); zayıf sohbet (LinkedIn DM ile …) söz vermez; zayıf işaret (mi … mi) söz vermez; çelişkide söz yok; elle Konu odaklı + zayıf işarette kutu yok; elle oyun + konu isteminde 'Konu odaklı’ya geç'; ürün demosu → AI Video kutusu (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const KON = { tr: "LinkedIn DM stratejisi: müşteri bulmanın 5 yolu", en: "LinkedIn DM strategy: 5 ways to find clients" }[lang];
    const ZAY = { tr: "Excel mi Notion mı? Küçük ekipler için", en: "Coffee or tea for small teams?" }[lang];
    const CEL = { tr: "Yeni CRM ürünümüzün tanıtımı, 1-6 arası bir kart seç", en: "Our product launch: pick a card from 1 to 6" }[lang];
    const DEMO = { tr: "Ürün demomuz için kısa bir video", en: "Our product tour in 30 seconds" }[lang];
    let D = v26(lang);
    yaz27(D, KON); await bekle27();
    // vpux42: istem bir liste ("5 yolu / 5 ways") — neden yapıdan
    assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_konu).replace("{n}", M.ny_liste), "konu önerisi " + lang);
    assert.equal(niyetK(D).hidden, true, lang);
    yaz27(D, ZAY); await bekle27();
    assert.equal(PRO_CEKIRDEK.niyetIpucu(ZAY).guclu, false, "zayıf işaret " + lang);
    assert.equal(yardim27(D).textContent, M.y_oto, "zayıf oyun işareti Otomatik'te söz vermez (sunucu açmaz) " + lang);
    assert.equal(niyetK(D).hidden, true, lang);
    yaz27(D, CEL); await bekle27();
    assert.equal(PRO_CEKIRDEK.niyetIpucu(CEL).celiski, true, lang);
    assert.equal(yardim27(D).textContent, M.y_oto, "çelişkide söz yok " + lang);
    yaz27(D, DEMO); await bekle27();
    assert.equal(niyetK(D).hidden, false, "biçim dışı: AI Video kutusu " + lang);
    assert.ok(niyetK(D).textContent.includes(M.disiBaslik), lang);
    D = v26(lang); radyoSec(D, "konu");
    yaz27(D, ZAY); await bekle27();
    assert.equal(niyetK(D).hidden, true, "elle Konu odaklı + zayıf oyun işareti: kutu yok " + lang);
    D = v26(lang); radyoSec(D, "ikili_sec");
    yaz27(D, KON); await bekle27();
    assert.equal(niyetK(D).hidden, false, lang);
    assert.ok(bul(niyetK(D), x => x.tag === "button" && x.textContent === M.gec_konu).length === 1, "Konu odaklı’ya geç " + lang);
    D = v26(lang); radyoSec(D, "sohbet");
    yaz27(D, ZAY); await bekle27();
    assert.ok(bul(niyetK(D), x => x.tag === "button" && x.textContent === M.gec_ikili_sec).length === 1, "elle başka oyun: zayıf işarette de geç önerisi (Konu odaklı seçili değil) " + lang);
  }
  assert.equal("OTO_HEP" in A, false, "inceleme 1: sohbet her zaman kesin sayılmaz");
  for (const lang of ["tr", "en"]) {   // inceleme 1: zayıf ya da çelişkili sohbet işareti Otomatik'te söz vermez; güçlü ve çelişkisiz verir
    const M = A.METIN[lang];
    const ZS = { tr: ["LinkedIn DM ile müşteri bulmak", "WhatsApp Business ile müşteri hizmeti", "Müşteriyle sohbet", "Ürünümüzü tanıtan komik bir yazışma ekranı"],
      en: ["Finding clients through LinkedIn DMs", "WhatsApp Business for customer service", "Chat with customers", "A funny chat screen for our product launch"] }[lang];
    const D = v26(lang);
    for (const s of ZS) {
      yaz27(D, s); await bekle27();
      assert.equal(yardim27(D).textContent, M.y_oto, "söz yok: " + s);
      assert.equal(niyetK(D).hidden, true, s);
    }
    yaz27(D, M.ornek_sohbet); await bekle27();
    assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_sohbet).replace("{n}", M.n_sohbet), "güçlü sohbet: öneri " + lang);
    for (const s of { tr: ["Kampanya fikri: 1–6 arası bir kutu seç, her kutuya bir indirim", "Adım adım: bir kart seç, her karta bir ipucu"], en: ["How to: pick a card from 1 to 6"] }[lang]) {
      yaz27(D, s); await bekle27();
      assert.equal(yardim27(D).textContent, M.y_oto, "inceleme 2: sunucu çelişkisi → söz yok: " + s);
    }
    for (const s of { tr: ["Duyuru e-postalarında 3 hata", "Lansmanda yapılan 3 hata", "Webinarımıza katılım için 3 ipucu"], en: ["Announcement emails: 3 mistakes", "Brand story: 5 steps"] }[lang]) {
      yaz27(D, s); await bekle27();   // inceleme 3: biçim dışı kökü + konu işareti → konu önerisi, AI Video kutusu yok
      const yp = PRO_CEKIRDEK.yapiIpucu(s).yapi;   // vpux42: liste/adım istemlerinde neden yapıdan
      assert.ok(yp === "liste" || yp === "adim", s);
      assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_konu).replace("{n}", M["ny_" + yp]), s);
      assert.equal(niyetK(D).hidden, true, s);
    }
  }
});

const YRM33 = w => { w.SmcAvProSurucu.yorum = SUR.yorum; };
const PLAN33 = ek => VP28_PLAN({ bicim: "konu", kanca_tur: "hata", brif: { kitle: "B2B satış ekipleri", sorun: "x", aci: "Üç küçük alışkanlık haftayı kurtarır", vaat: "y" }, ...(ek || {}) });
test("vpux33 AR: plan kartı meta 'Konu odaklı (otomatik seçildi)' / 'n sahne · süre' / 'Kanca: Sık hata'; altında 'Kitle: …' ve 'Açı: …' ayrı satır (düzenlenemez, soru yok); brif'siz eski projede ve eski sürücüde yorum satırı ve kanca yok; tek kutu, beklemede amber yok (TR/EN)", async () => {
  assert.deepEqual(A.planOzeti(PLAN33(), SUR.yorum(PLAN33())).kanca, "hata");
  assert.deepEqual([A.planOzeti(PLAN33(), null).kanca, A.planOzeti(PLAN33(), null).kitle], ["", ""], "yorum yoksa boş");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let D = canliDom(lang, { bekleyen: false, ek: YRM33 });
    gonderForm(D);
    const k0 = planKutu(D);
    D.olay("is", { is_id: "a".repeat(32), proje: PLAN33(), devam: false, hazir: 0 });
    const k = planKutu(D);
    assert.equal(k, k0, "aynı kutu (CLS 0) " + lang);
    assert.deepEqual(k.children.map(c => c.tag + "." + c.className.split(" ").pop()), ["h3.avp-plan-ad", "p.avp-plan-meta", "p.avp-plan-yorum", "ol.avp-plan-sahne", "p.avp-plan-daha", "button.avp-plan-degistir"], lang);
    const mt = k.children[1], yr = k.children[2];
    assert.deepEqual([mt.children[0].textContent, ...mt.children[1].children.map(c => c.textContent)],
      [M.b_konu + " " + M.planOto, M.planSahne.replace("{n}", "4"), M.ozetSure.replace("{n}", "40")], lang);
    assert.deepEqual(mt.children.map(c => c.className), ["avp-plan-bicim", "avp-plan-say", "avp-plan-kanca"], "inceleme 7: kanca meta'nın kendi satırında (ayraçsız) " + lang);
    assert.equal(mt.children[2].textContent, M.planKanca.replace("{k}", M.k_hata), lang);
    assert.deepEqual(yr.children.map(c => c.textContent), [M.planKitle.replace("{x}", "B2B satış ekipleri"), M.planAci.replace("{x}", "Üç küçük alışkanlık haftayı kurtarır")], lang);
    assert.equal(bul(k, x => x.tag === "input" || x.tag === "textarea" || x.tag === "select").length, 0, "düzenlenemez " + lang);
    assert.equal(birincilX(D.panel).length, 0, "beklemede amber yok " + lang);
    D = canliDom(lang, { bekleyen: false, ek: YRM33 });   // brif'siz eski proje
    gonderForm(D); D.olay("is", { proje: VP28_PLAN(), devam: false });
    assert.equal(sinifli(planKutu(D), "avp-plan-yorum").length, 0, "brif'siz: yorum satırı yok " + lang);
    assert.equal(sinifli(planKutu(D), "avp-plan-kanca").length, 0, lang);
    D = canliDom(lang, { bekleyen: false });   // eski sürücü (yorum işlevi yok)
    gonderForm(D); D.olay("is", { proje: PLAN33(), devam: false });
    assert.equal(sinifli(planKutu(D), "avp-plan-yorum").length + sinifli(planKutu(D), "avp-plan-kanca").length, 0, "eski sürücü: yorum yok " + lang);
    D = canliDom(lang, { bekleyen: false, ek: YRM33 });   // yalnız kanca, brif yok
    gonderForm(D); D.olay("is", { proje: VP28_PLAN({ kanca_tur: "soru" }), devam: false });
    assert.equal(sinifli(planKutu(D), "avp-plan-yorum").length, 0, lang);
    assert.equal(sinifli(planKutu(D), "avp-plan-kanca")[0].textContent, M.planKanca.replace("{k}", M.k_soru), lang);
  }
  for (const lang of ["tr", "en"]) for (const k of SUR.KANCA_ID) assert.ok(A.METIN[lang]["k_" + k] && !A.METIN[lang]["k_" + k].includes("'") && A.METIN[lang]["k_" + k].length <= 24, "kanca adı " + lang + " " + k);
  assert.equal("k_oyun" in A.METIN.tr || "k_oyun" in A.METIN.en, false, "oyun kancası gösterilmez");
  assert.deepEqual(Object.keys(A.METIN.tr).filter(x => /^k_/.test(x)), Object.keys(A.METIN.en).filter(x => /^k_/.test(x)), "TR/EN eş");
});

test("vpux33 AR: sonuç Ayrıntılar'ında Biçim'den sonra 'Kanca' satırı (bilinen aile); kancasız ya da eski sürücüde satır yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let D = canliDom(lang, { ek: YRM33 });
    D.olay("son", V29({ proje: { baslik: "3 hata", bicim: "konu", kanca_tur: "hata" } }));
    const dl = sinifli(ayrinti(D), "avp-ayrinti-liste")[0], ad = dl.children.map(x => x.textContent);
    const i = ad.indexOf(M.aBicim);
    assert.ok(i >= 0 && ad[i + 2] === M.aKanca && ad[i + 3] === M.k_hata, lang + " " + ad.join(" | "));
    D = canliDom(lang, { ek: YRM33 });
    D.olay("son", V29());
    assert.equal(sinifli(ayrinti(D), "avp-ayrinti-liste")[0].children.some(x => x.textContent === M.aKanca), false, "kancasız proje " + lang);
    D = canliDom(lang);
    D.olay("son", V29({ proje: { baslik: "3 hata", bicim: "konu", kanca_tur: "hata" } }));
    assert.equal(sinifli(ayrinti(D), "avp-ayrinti-liste")[0].children.some(x => x.textContent === M.aKanca), false, "eski sürücü " + lang);
  }
});

test("vpux33 CSS (p54): plan kartında kanca, Kitle ve Açı ayrı tek satır (…; --ink2, t-13), ayraç yok; kart sabit yüksekliği kanca + yorum için büyüdü; amber/z-index/!important yok", () => {
  const css = oku("assets/aivideo-pro.css"), b = css.slice(css.indexOf("/* ---------- vpux33 (p54)"));
  assert.ok(b.length > 0 && b.includes(".avp-plan-yorum{flex:none;display:grid;grid-template-columns:minmax(0,1fr);") && /\.avp-plan-yorum\{[^}]*color:var\(--ink2\)/.test(b) && /\.avp-plan-yorum\{[^}]*font:var\(--t-13\)/.test(b));
  for (const x of [".avp-plan-yorum>span{", ".avp-plan-kanca{"]) assert.ok(b.includes(x + "min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"), "tek satır (…) " + x);
  assert.ok(!/avp-plan-yorum[^{]*::after|-webkit-line-clamp/.test(b), "inceleme 6: ayraç ve iki satır kesme yok");
  assert.ok(!/z-index|!important|url\(|accent|amber|#ffb71b/i.test(b.replace(/\/\*[^]*?\*\//g, "")));
});

test("vpux35b AR: kapatma uyarısı yalnız adımlar sunucuda kuyruktayken 'Sekmeyi kapatabilirsin…' (plan: kuyruk ya da arka; sahne: arka); kuyruk yok, kalite turları ve durgunlukta vpux34 metni; aynı öğe, rolsüz (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(typeof M.kapatUyariArka === "string");
    /* vpux37: son cümle dürüstlük kuralına göre yenilendi (sahneler bitince Projeler'de izlenebilir; turlar sayfa açıkken sürer) */
    assert.ok(lang === "tr" ? /kapatabilirsin/.test(M.kapatUyariArka) && /plan ve sahneler sunucuda sürer/.test(M.kapatUyariArka) && /Projeler’de izlenebilir\. Kalite turları sayfa açıkken sürer\./.test(M.kapatUyariArka)
      : /You can close the tab/.test(M.kapatUyariArka) && /plan and scenes keep going on our server/.test(M.kapatUyariArka) && /ready to watch in Projects\. Quality rounds run while the page is open\./.test(M.kapatUyariArka), lang);
    assert.ok(!/24|tarayıcı|browser|kredi|credit|hak\b/.test(M.kapatUyariArka), "hak/kredi sözü yok " + lang);
    let dr = { kuyruk: false, arka: false, adim: "yonet" };
    const ek = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durum: () => dr }); };
    const D = canliDom(lang, { ek });
    const k = sinifli(D.panel, "avp-kapat");
    assert.equal(k.length, 1);
    const oge = k[0];
    const adim = a => D.olay("adim", { adim: a, metin: "m-" + a, sahne_i: 0, sahne_n: a === "sahne" ? 6 : 0 });
    assert.equal(oge.textContent, M.kapatUyari, "başta (kuyruk bilinmiyor) vpux34 " + lang);
    const yol = [
      [{ kuyruk: true, arka: false, adim: "yonet" }, ["arka", { arka: true }], M.kapatUyariArka, "plan kuyrukta"],
      [{ kuyruk: true, arka: true, adim: "sahne" }, ["adim", "sahne"], M.kapatUyariArka, "sahneler kuyrukta"],
      [{ kuyruk: true, arka: false, adim: "sahne" }, ["arka", { arka: false }], M.kapatUyari, "durgunluk: sürücü tarayıcıya döndü"],
      [{ kuyruk: true, arka: true, adim: "temas" }, ["adim", "temas"], M.kapatUyari, "kalite turları tarayıcıda"],
      [{ kuyruk: false, arka: true, adim: "yonet" }, ["adim", "yonet"], M.kapatUyariArka, "devam: /pro/is arka"],
      [{ kuyruk: false, arka: false, adim: "sahne" }, ["adim", "sahne"], M.kapatUyari, "kuyruk yok"],
    ];
    for (const [d, [tip, v], beklenen, ad] of yol) {
      dr = d;
      if (tip === "adim") adim(v); else D.olay(tip, v);
      const k2 = sinifli(D.panel, "avp-kapat");
      assert.equal(k2.length, 1, ad);
      assert.equal(k2[0], oge, "aynı öğe (yeniden kurulmaz) " + ad);
      assert.equal(k2[0].textContent, beklenen, ad + " " + lang);
      assert.equal(bul(k2[0], x => "role" in x.attrs || "aria-live" in x.attrs).length, 0, "rolsüz, duyurulmaz " + ad);
    }
  }
});

test("vpux35b AR: sahneler kuyruktayken İptal onayı işin durduğunu söylemez ('Beklemeyi bırak', sahneler sunucuda sürer, kalite turları Projeler'den; tehlike yok); onayda bilgi satırı; plan aşaması 35a metni; arka yoksa eski metin (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const k of ["iptalMetinArkaSahne", "iptalNotArkaSahne"]) assert.ok(typeof M[k] === "string" && M[k].includes(lang === "tr" ? "Projeler" : "Projects"), k + " " + lang);
    assert.ok(lang === "tr" ? /Sahneler sunucuda yazılmaya devam eder/.test(M.iptalMetinArkaSahne) && /kalite turlarını/.test(M.iptalMetinArkaSahne)
      : /scenes keep being written on our server/.test(M.iptalMetinArkaSahne) && /quality rounds/.test(M.iptalMetinArkaSahne), lang);
    assert.ok(!/başlatamazsın|can’t start/.test(M.iptalMetinArkaSahne), "sahne aşamasında tek açık iş kilidi yok: söz yok " + lang);
    for (const [dr, metin, not, tehlike] of [
      [{ kuyruk: true, arka: true, adim: "sahne" }, M.iptalMetinArkaSahne, M.iptalNotArkaSahne, false],
      [{ kuyruk: false, arka: true, adim: "sahne" }, M.iptalMetinArkaSahne, M.iptalNotArkaSahne, false],
      [{ kuyruk: true, arka: true, adim: "yonet" }, M.iptalMetinArka, M.iptalNotArka, false],
      [{ kuyruk: true, arka: false, adim: "sahne" }, M.iptalMetin, M.iptalNot, true],
      [{ kuyruk: false, arka: true, adim: "elestiri" }, M.iptalMetin, M.iptalNot, true],
    ]) {
      const ek = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durum: () => dr }); };
      const D = canliDom(lang, { onay: () => true, ek });
      bul(D.panel, n => n.tag === "button" && n.textContent === M.iptal)[0].click(); await tik();
      const s = D.sorular[0];
      assert.deepEqual([s.metin, s.tehlike, s.tamam], [metin, tehlike, tehlike ? M.iptalTamam : M.iptalTamamArka], JSON.stringify(dr) + " " + lang);
      assert.equal(s.baslik, tehlike ? M.iptalSoru : M.iptalSoruArka);
      assert.equal(D.iptal, 1);
      assert.equal(sinifli(sinifli(sinifli(D.panel, "avp-form")[0], "ck-uyari")[0], "ck-uyari__baslik")[0].textContent, not, JSON.stringify(dr) + " " + lang);
    }
  }
});

test("vpux35b inceleme 2: sahneler kuyruktayken 'Planı değiştir' yeni planı sorar ('Yeni plan yazılsın mı?' / 'Yeni plan yaz'; eski video sunucuda tamamlanıp Projeler'e düşer, tehlike yok); onayda bilgi kutusu bunu ve günlük sınır cümlesini söyler; İptal düğmesi ve kuyruksuz plan değişikliği eski metin (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(lang === "tr" ? /Projeler’e düşer/.test(M.planDegisMetinArka) && /yeni bir Pro video/.test(M.planDegisMetinArka)
      : /lands in Projects/.test(M.planDegisMetinArka) && /new Pro video/.test(M.planDegisMetinArka), lang);
    for (const k of ["planDegisSoruArka", "planDegisMetinArka", "planDegisTamamArka", "planDegisNotArka"]) assert.ok(M[k] && !/VP-|_|iade|refund|kredi|credit/i.test(M[k]), k + " " + lang);
    let dr = { kuyruk: true, arka: true, adim: "sahne" };
    const ek = w => { const o = w.SmcAvProSurucu.olustur; w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durum: () => dr }); };
    const D = canliDom(lang, { bekleyen: false, onay: () => true, ek });
    gonderForm(D, "Müşteri ile kargo yazışması");
    D.olay("is", { proje: VP28_PLAN(), devam: false });
    const pd = dugmeX(D.panel, M.planDegistir)[0];
    pd.click(); await tik();
    const s = D.sorular[0];
    assert.deepEqual([s.baslik, s.metin, s.tamam, s.iptal, s.tehlike], [M.planDegisSoruArka, M.planDegisMetinArka, M.planDegisTamamArka, M.iptalVazgec, false], lang);
    assert.equal(s.donus[0], pd, lang);
    assert.equal(D.iptal, 1, "onay: bu sayfadaki bekleme biter (sunucudaki iş ayrı karar) " + lang);
    const kutu = sinifli(formu(D), "avp-uyari")[0];
    assert.equal(sinifli(kutu, "ck-uyari__metin")[0].textContent, M.planDegisNotArka + " " + M.yenidenNot, lang);
    // aynı durumda İptal düğmesi beklemeyi bırakmayı sorar
    const E = canliDom(lang, { onay: () => true, ek });
    bul(E.panel, n => n.tag === "button" && n.textContent === M.iptal)[0].click(); await tik();
    assert.equal(E.sorular[0].baslik, M.iptalSoruArka, lang);
    // kuyruk yokken Planı değiştir: vpux28 metni aynen
    dr = { kuyruk: false, arka: false, adim: "sahne" };
    const F = canliDom(lang, { bekleyen: false, onay: () => true, ek });
    gonderForm(F, "Müşteri ile kargo yazışması");
    F.olay("is", { proje: VP28_PLAN(), devam: false });
    dugmeX(F.panel, M.planDegistir)[0].click(); await tik();
    assert.deepEqual([F.sorular[0].baslik, F.sorular[0].tamam, F.sorular[0].tehlike], [M.iptalSoru, M.iptalTamam, true], lang);
    assert.equal(sinifli(sinifli(formu(F), "avp-uyari")[0], "ck-uyari__metin")[0].textContent, M.yenidenNot, lang);
  }
});

/* ---------- vpux37: dönüşte hazır — izlenebilir sonuç kartı (YOL vpux3 vpux37, §5 not 8) ---------- */
const ARA = (ek = {}) => ({ ...SONUC, durum: "tur", ara: true, arkadan: false, tur: 1, tur_max: 3, puan: 6, esik: 8, taslak_neden: null, ...ek });
const araDom = (lang, ops = {}) => {
  const S = { olaylar: [], durdur: 0 };
  const D = canliDom(lang, { ...ops, ek: (w, durum) => {
    w.CustomEvent = function (type, o) { this.type = type; this.detail = o && o.detail; };
    w.document.dispatchEvent = e => { S.olaylar.push([e.type, e.detail]); return true; };
    Object.defineProperty(w.document, "activeElement", { get: () => durum.odak, configurable: true });
    const o = w.SmcAvProSurucu.olustur;
    w.SmcAvProSurucu.olustur = x => Object.assign(o(x), { durdur: () => { S.durdur++; }, durum: () => S.dr || {} });
    if (ops.ek2) ops.ek2(w, durum, S);
  } });
  return { D, S };
};
const fm = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const h2 = P => bul(P, x => x.tag === "h2")[0];

test("vpux37 AR: 'ara' olayı bekleme ekranının yerine izlenebilir sonuç kartı — başlık 'Pro videon izlenebilir', rozet 'İzlenebilir', tek üst satır 'Kalite turları sürüyor · 2/3' + sekme notu; kalite iddiası yok; önizleme + tek amber İndir + Paylaş + Diğer + Ayrıntılar; puan/revize/Metni düzelt yok; odak kart başlığında (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D } = araDom(lang);
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 1, "önce bekleme ekranı (kaldığı yerden) " + lang);
    D.olay("ara", ARA());
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0, "bekleme ekranı kalktı " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1);
    assert.equal(h2(D.panel).textContent, M.araBaslik);
    assert.equal(sinifli(D.panel, "avp-durum")[0].textContent, M.durumAra);
    const st = sinifli(D.panel, "avp-ara-satir");
    assert.equal(st.length, 1, "tek üst satır " + lang);
    assert.equal(st[0].textContent, lang === "tr" ? "Kalite turları sürüyor · 2/3" : "Quality rounds in progress · 2/3");
    assert.equal(sinifli(D.panel, "avp-ara")[0].attrs["data-durum"], "surer");
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent, M.araNot);
    assert.ok(sinifli(D.panel, "avp-sonuc-bas")[0].children[0] === sinifli(D.panel, "avp-ara")[0], "satır kart başlığının üstünde");
    assert.equal(D.panel.textContent.includes(M.hazirNeden), false, "dürüstlük: 'Kalite kontrolünden geçti' yok " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc-neden").length, 0);
    assert.equal(sinifli(D.panel, "avp-tuval").length, 1, "önizleme");
    const bir = bul(D.panel, x => "data-birincil" in x.attrs);
    assert.equal(bir.length, 1, "tek amber " + lang);
    assert.ok(/\bavp-indir\b/.test(bir[0].className) && /\bbtn-ana\b/.test(bir[0].className));
    assert.equal(sinifli(D.panel, "avp-paylas").length, 1);
    assert.equal(sinifli(D.panel, "avp-sonuc-diger").length, 1);
    assert.equal(sinifli(D.panel, "avp-ayrinti").length, 1);
    for (const c of ["avp-geri", "avp-yildizlar", "avp-revize"]) assert.equal(sinifli(D.panel, c).length, 0, c + " yok (sunucu yalnız biten işte kabul eder) " + lang);
    assert.ok(D.odak && /\bavp-sonuc-ad\b/.test(D.odak.className), "odak kart başlığında " + lang);
    // adım olayları bekleme ekranı kurmaz; satır süren turu söyler
    D.olay("adim", { adim: "devam", metin: "x", tur: 0, tur_max: 3 });
    D.olay("adim", { adim: "temas", metin: "x", tur: 2, tur_max: 3 });
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0);
    assert.equal(st[0].textContent, fm(M.araSurer, { n: 2, m: 3 }), "devam (tur 0) satırı bozmaz");
    D.olay("adim", { adim: "elestiri", metin: "x", tur: 3, tur_max: 3 });
    assert.equal(st[0].textContent, fm(M.araSurer, { n: 3, m: 3 }));
    D.olay("is", { proje: {}, devam: true });
    D.olay("mesaj", { adim: "temas", metin: "y" });
    D.olay("ilerleme", { adim: "temas", oran: 0.4 });
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1, "is/mesaj/ilerleme kartı değiştirmez " + lang);
    // eleştiri kuyruğu açılıp kapansa da not aynı tek cümle (ölçüm: not 1 ↔ 2 satır oynayınca CLS 0,0143 idi)
    D.olay("elestiri", { kuyruk: true });
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent, M.araNot, "kuyrukta not değişmez " + lang);
    D.olay("elestiri", { kuyruk: false });
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent, M.araNot);
  }
});

test("vpux37 AR: tur bitince kart aynı yerde yeni kodlarla — odak kart içindeyse aynı öğeye (İndir) döner, dışındaysa taşınmaz; aynı kodlar yeniden kurmaz; Ayrıntılar'ın hâli korunur; son hâlde 'Kalite turları bitti.' + eşik geçtiyse 'Kalite kontrolünden geçti', puan geri gelir (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D, S } = araDom(lang);
    D.olay("ara", ARA());
    const k1 = sinifli(D.panel, "avp-sonuc")[0];
    D.olay("ara", ARA());
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1, "aynı kodlar: kart yeniden kurulmaz " + lang);
    const ay1 = sinifli(D.panel, "avp-ayrinti")[0]; ay1.open = true;
    const ind1 = sinifli(D.panel, "avp-indir")[0]; ind1.focus();
    D.olay("ara", ARA({ tur: 2, sahneler: [{ ...SONUC.sahneler[0], kod: "sahne(function(){ /* tur 2 */ })" }] }));
    const k2 = sinifli(D.panel, "avp-sonuc")[0];
    assert.notEqual(k2, k1, "yeni kodlar: kart yeniden kuruldu " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 1);
    const ind2 = sinifli(D.panel, "avp-indir")[0];
    assert.notEqual(ind2, ind1);
    assert.equal(D.odak, ind2, "odak aynı öğede (İndir) " + lang);
    assert.equal(sinifli(D.panel, "avp-ayrinti")[0].open, true, "Ayrıntılar açık kaldı " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, fm(M.araSurer, { n: 3, m: 3 }));
    // odak kart dışında: dokunulmaz
    D.odak = D.avSekme;
    D.olay("ara", ARA({ tur: 2, sahneler: [{ ...SONUC.sahneler[0], kod: "sahne(function(){ /* tur 2b */ })" }] }));
    assert.equal(D.odak, D.avSekme, "odak çalınmaz " + lang);
    // son hâl
    sinifli(D.panel, "avp-indir")[0].focus();
    D.olay("son", { ...SONUC, tur: 3, tur_max: 3 });
    assert.equal(h2(D.panel).textContent, M.sonBaslik);
    assert.equal(sinifli(D.panel, "avp-durum")[0].textContent, M.durumHazir);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, M.araBitti, "satır yerinde: turlar bitti " + lang);
    assert.equal(sinifli(D.panel, "avp-ara")[0].attrs["data-durum"], "bitti");
    assert.equal(sinifli(D.panel, "avp-sonuc-neden")[0].textContent, M.hazirNeden, "eşik geçti: dürüst iddia son hâlde " + lang);
    assert.equal(sinifli(D.panel, "avp-geri").length, 1, "puan son hâlde " + lang);
    assert.ok(/\bavp-indir\b/.test(D.odak.className), "son hâlde de odak İndir'de " + lang);
    assert.deepEqual(S.olaylar.map(x => x[0]), ["avp-hazir"], "yalnız son hâlde 'Hazır' (arkadan değil: izlenebilir olayı yok) " + lang);
    // taslak son hâlinde iddia yok
    const T = araDom(lang).D;
    T.olay("ara", ARA());
    T.olay("son", { ...SONUC, durum: "taslak", taslak_neden: "tur", puan: 7, tur: 3, tur_max: 3 });
    assert.equal(T.panel.textContent.includes(M.hazirNeden), false);
    assert.equal(sinifli(T.panel, "avp-ara-satir")[0].textContent, M.araBitti);
  }
});

test("vpux37 AR: kişi videoyla bir şey yaparken (açık Diğer menüsü, oynatma, hazırlık, yazı alanı) yenileme bekler ve bitince kendiliğinden gelir; paylaşım kartı açıksa 'Yeni hâlini göster' / 'Son hâlini göster' (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const { D } = araDom(lang, { ek2: (w, durum) => kayitSaati(w, durum) });
    D.olay("ara", ARA());
    const k1 = sinifli(D.panel, "avp-sonuc")[0];
    const pn = sinifli(D.panel, "ck-acilir__panel")[0];
    pn.hidden = false;   // Diğer menüsü açık
    D.olay("ara", ARA({ tur: 2, sahneler: [{ ...SONUC.sahneler[0], kod: "sahne(function(){ /* tur 2 */ })" }] }));
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1, "menü açıkken kart yerinde " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, fm(M.araSurer, { n: 3, m: 3 }), "satır yine güncel");
    assert.equal(D.zam.length, 1, "1 sn sonra yeniden denenir");
    D.ilerlet();
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1, "menü hâlâ açık " + lang);
    pn.hidden = true;
    D.ilerlet();
    assert.notEqual(sinifli(D.panel, "avp-sonuc")[0], k1, "menü kapanınca yenilendi " + lang);
  }
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("if (dis && dis.kart) return 'sert';"), "paylaşım kartı açıkken kendiliğinden yenilenmez");
  assert.ok(AR.includes("dg = { x: bekleyenSon ? M.araSonGoster : M.araGoster, sinif: 'btn-cizgi btn-kucuk avp-ara-goster'"), "düğme btn-cizgi (amber yalnız İndir)");
  for (const k of ["suren || (dis && (dis.surer || dis.surerEk))", "oniz.caliyor()", "/^(INPUT|TEXTAREA|SELECT)$/i"]) assert.ok(AR.includes(k), k);
});

test("vpux37 AR: turlar durursa kart kalır — 'Kalite turları durdu; video izlenebilir.' + insan dilinde neden (düğmenin üstünde, duyuruda da) + 'Turları sürdür' (btn-cizgi btn-kucuk) + kod ck-durum__kod satırında (inceleme 4); sürdür bekleme ekranı kurmadan devam eder; sürücünün reddi de aynı yol (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    let red = null;
    const { D } = araDom(lang, { devam: () => new Promise((_, r) => { red = r; }) });
    D.olay("ara", ARA());
    const k = sinifli(D.panel, "avp-sonuc")[0];
    D.olay("hata", { kod: "ag", metin: "Bağlantı koptu." });
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k, "kart yerinde (hata ekranı yok) " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, M.araDurdu);
    assert.equal(sinifli(D.panel, "avp-ara")[0].attrs["data-durum"], "durdu");
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent, "Bağlantı koptu.");
    const sb = dugmeBul(D.panel, M.araSurdur);
    assert.equal(sb.length, 1);
    assert.ok(/\bbtn-cizgi\b/.test(sb[0].className) && /\bbtn-kucuk\b/.test(sb[0].className) && !("data-birincil" in sb[0].attrs));
    // inceleme 4: okuma sırası satır → neden → [Turları sürdür][Kod: …]; kod yalnız ck-durum__kod satırında
    const ak = sinifli(D.panel, "avp-ara")[0];
    assert.deepEqual(ak.children.map(x => x.className), ["avp-ara-satir", "ck-yardim avp-ara-not", "avp-ara-eylem"], "neden düğmenin üstünde " + lang);
    const ey = ak.children[2], kd = sinifli(ey, "ck-durum__kod");
    assert.equal(ey.hidden, false);
    assert.equal(kd.length, 1);
    assert.equal(kd[0].hidden, false);
    assert.equal(kd[0].textContent, fm(M.kod, { k: A.kodGor("ag") }), "kod satırı " + lang);
    assert.equal(sinifli(ey, "avp-ara-dugme")[0].children[0], sb[0], "düğme kodun önünde " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent.includes("VP-"), false, "neden metninde kod yok");
    await new Promise(r => setTimeout(r, 60));
    const canli = bul(D.panel, x => x.attrs.role === "status" && cocukSinif(x, "sr"))[0];
    assert.equal(canli.textContent, M.araDurdu + " Bağlantı koptu.", "duyuru nedeni de söyler (kod okunmaz) " + lang);
    const n0 = D.devam;
    sb[0].focus(); sb[0].click();
    assert.equal(D.devam, n0 + 1, "sürücü devam " + lang);
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0, "bekleme ekranı yok " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, fm(M.araSurer, { n: 2, m: 3 }));
    assert.equal(dugmeBul(D.panel, M.araSurdur).length, 0);
    assert.equal(sinifli(D.panel, "avp-ara-kod")[0].hidden, true, "sürünce kod satırı gizli " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-eylem")[0].hidden, true, "eylem satırı boşken yer tutmaz " + lang);
    assert.ok(/\bavp-ara-satir\b/.test(D.odak.className), "düğme kalkınca odak satıra " + lang);
    red({ kod: "server", metin: "Sunucu yanıt vermedi." }); await tik();
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, M.araDurdu, "reddedilen söz de durdu satırı " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k);
  }
});

test("vpux37 AR: izlenebilir karttan çıkınca (Yeni Pro video) süren koşu durdur() ile durur (kayıt kalır, iptal değil); geç 'son' formu ezmez; Geri al kartı geri getirir ve turlar bekleme ekranı olmadan sürer", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const toastlar = [];
    const { D, S } = araDom(lang, { ek2: w => { w.ck = { toast: o => { const t = { o, kapat() {} }; toastlar.push(t); return t; } }; } });
    D.olay("ara", ARA());
    const n0 = D.devam;
    sinifli(D.panel, "avp-sonuc-yeni")[0].click();
    assert.equal(S.durdur, 1, "durdur " + lang);
    assert.equal(D.iptal, 0, "iptal (kayıt silme) yok " + lang);
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 0, "form " + lang);
    D.olay("son", { ...SONUC });
    assert.equal(sinifli(D.panel, "avp-sonuc").length, 0, "geç olay formu ezmez " + lang);
    assert.equal(toastlar.length, 1);
    toastlar[0].o.eylemFn();
    assert.equal(sinifli(D.panel, "avp-ara-satir").length, 1, "Geri al: izlenebilir kart " + lang);
    assert.equal(h2(D.panel).textContent, M.araBaslik);
    assert.equal(D.devam, n0 + 1, "turlar sürdü " + lang);
    assert.equal(sinifli(D.panel, "avp-asamalar").length, 0);
  }
});

test("vpux37 AR: sahneler sunucuda bitince (arkadan) kapıya bir kez 'avp-izlenebilir' { is_id }; kaldığı yerden açılan işte ve 'Hazır' anında yok; denetim taslağı gelirse denetim ekranı (araSon)", () => {
  const { D, S } = araDom("tr");
  D.olay("ara", ARA({ arkadan: true, tur: 0 }));
  assert.deepEqual(S.olaylar, [["avp-izlenebilir", { is_id: "is-1" }]]);
  assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, fm(A.METIN.tr.araSurer, { n: 1, m: 3 }), "tur 0 bitti: 1. tur sürüyor");
  D.olay("ara", ARA({ arkadan: true, tur: 0 }));
  assert.equal(S.olaylar.length, 1, "bir kez");
  const K = araDom("tr");
  K.D.olay("ara", ARA());
  assert.deepEqual(K.S.olaylar, [], "kaldığı yerden: kişi zaten bakıyor");
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("function araSon(v) {\n      if (denetimMi(v)) { son(v); return; }"));
});

test("vpux37 AR: bekleme ekranında kalite turunun incelemesi kuyruktaysa kapatma uyarısı 'Bu turun incelemesi sunucuda tamamlanır; sonraki turlar için sekme açık kalmalı.'; kuyruk bitince vpux34 metni; aynı öğe (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D, S } = araDom(lang);
    assert.equal(M.kapatUyariTur, lang === "tr" ? "Bu turun incelemesi sunucuda tamamlanır; sonraki turlar için sekme açık kalmalı." : "This round’s review finishes on our server; keep the tab open for the next rounds.");
    const oge = sinifli(D.panel, "avp-kapat")[0];
    S.dr = { adim: "elestiri", elestiriArka: true };
    D.olay("elestiri", { kuyruk: true });
    assert.equal(sinifli(D.panel, "avp-kapat")[0], oge);
    assert.equal(oge.textContent, M.kapatUyariTur, lang);
    S.dr = { adim: "elestiri", elestiriArka: false };
    D.olay("elestiri", { kuyruk: false });
    assert.equal(oge.textContent, M.kapatUyari, lang);
    S.dr = { adim: "sahne", arka: true };
    D.olay("adim", { adim: "sahne", metin: "m", sahne_i: 0, sahne_n: 3 });
    assert.equal(oge.textContent, M.kapatUyariArka, "sahneler kuyrukta: vpux35b " + lang);
  }
});

test("vpux37 AR metin + dosya: yeni anahtarlar TR/EN eş ve dolu; izlenebilir metinlerinde kalite iddiası yok; kapatUyariArka dürüst (sahneler bitince Projeler'de izlenebilir, turlar sayfa açıkken); başlık notu ?v=p69; HTML dizesi ve satır içi stil yok", () => {
  const K = ["kapatUyariTur", "araBaslik", "durumAra", "araSurer", "araSurerSayisiz", "araNot", "araAcildi", "araYenilendi", "araDurdu", "araSurdur", "araBitti", "araSonHazir", "araSonGoster", "araGoster", "araSonNot"];
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const k of K) assert.ok(typeof M[k] === "string" && M[k].trim(), k + " " + lang);
    for (const k of ["araBaslik", "durumAra", "araSurer", "araNot", "araAcildi", "araYenilendi", "araDurdu"]) assert.ok(!/Kalite kontrolünden|quality check|geçti\b|passed/.test(M[k]), "iddia yok: " + k + " " + lang);
    assert.ok(!/kredi|credit|hak\b|TL|\$/.test(K.map(k => M[k]).join(" ")), "hak/kredi/fiyat sözü yok " + lang);
  }
  assert.ok(/Sahneler bitince|sahneler bitince/.test(A.METIN.tr.kapatUyariArka) || /Projeler’de izlenebilir/.test(A.METIN.tr.kapatUyariArka));
  assert.equal(/Viral Pro’yu açınca tamamlanır/.test(A.METIN.tr.kapatUyariArka), false, "eski (yanıltıcı) son cümle kalktı");
  const AR = oku("assets/aivideo-pro-arayuz.js");
  assert.ok(AR.includes("vpux37 (?v=p69"));
  assert.ok(AR.includes("const neden = ara ? '' : nedenMetni(r);"));
  const i = AR.indexOf("/* ---- vpux37: dönüşte hazır"), j = AR.indexOf("/* ---- hata (C06)", i);
  assert.ok(i > 0 && j > i);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|insertBefore/.test(AR.slice(i, j)));
});

/* ---------- vpux37 inceleme: odak dönüşü (sınıfsız öğe), en iyi tur, tek sayım, durma, Projeler dönüşü, son hâl notu ---------- */
const kodlu = n => ARA({ tur: n, sahneler: [{ ...SONUC.sahneler[0], kod: `sahne(function(){ /* tur ${n} */ })` }] });

test("vpux37 inceleme 1 AR: tur yenilenince odak, kendi avp-* sınıfı olmayan öğeye de döner — Ayrıntılar özeti, YZ notu kutusu, Editör'de düzenle düğmesi (en yakın avp-* atası + sıra); öğe yoksa satıra (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const { D } = araDom(lang, { ek2: (w, X) => v215Ortam()(w, X) });
    D.olay("ara", ARA());
    const ozet = () => bul(sinifli(D.panel, "avp-ayrinti")[0], x => x.tag === "summary")[0];
    const editor = () => bul(D.panel, x => cocukSinif(x, "av-ed-dugme"))[0];
    const adaylar = [["Ayrıntılar özeti", ozet], ["YZ notu kutusu", () => yzKutu(D)], ["Editör düğmesi", editor]];
    let n = 2;
    for (const [ad, al] of adaylar) {
      const once = al();
      assert.ok(once, ad + " var " + lang);
      assert.equal(/\bavp-/.test(String(once.className || "")), false, ad + " kendi avp-* sınıfı yok (sınama anlamlı) " + lang);
      once.focus();
      const k1 = sinifli(D.panel, "avp-sonuc")[0];
      D.olay("ara", kodlu(n++));
      assert.notEqual(sinifli(D.panel, "avp-sonuc")[0], k1, "kart yeniden kuruldu " + lang);
      const sonra = al();
      assert.notEqual(sonra, once);
      assert.equal(D.odak, sonra, ad + ": odak yeni kartta aynı öğede " + lang);
    }
    // son hâlde de (Ayrıntılar özeti)
    ozet().focus();
    D.olay("son", { ...SONUC, tur: 4, tur_max: 4 });
    assert.equal(D.odak, ozet(), "son hâlde de özet " + lang);
  }
});

test("vpux37 inceleme 2 AR: aynı kodlarla gelen tur (en iyi tur değişmedi) kartı yeniden kurmaz, yalnız satır ilerler; bekleyen yeni hâl düşer (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D } = araDom(lang, { ek2: (w, durum) => kayitSaati(w, durum) });
    D.olay("ara", ARA({ tur_max: 4 }));
    const k1 = sinifli(D.panel, "avp-sonuc")[0];
    D.olay("ara", ARA({ tur: 2, tur_max: 4 }));
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1, "aynı kodlar, yeni tur: kart yerinde " + lang);
    assert.equal(sinifli(D.panel, "avp-ara-satir")[0].textContent, fm(M.araSurer, { n: 3, m: 4 }), "satır ilerledi " + lang);
    // menü açıkken yeni kodlar bekler; ardından en iyi tur yine eskisi (aynı kodlar) → bekleyen düşer, kart kurulmaz
    const pn = sinifli(D.panel, "ck-acilir__panel")[0];
    pn.hidden = false;
    D.olay("ara", kodlu(3));
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1);
    D.olay("ara", ARA({ tur: 3, tur_max: 4 }));
    pn.hidden = true;
    D.ilerlet();
    assert.equal(sinifli(D.panel, "avp-sonuc")[0], k1, "bekleyen düştü: gösterilen yine en iyisi " + lang);
  }
});

test("vpux37 inceleme 3 AR: turlar sürerken Ayrıntılar'da puan, düzeltme turu ve geri dönüş satırı yok, özette de puan/tur yok (tek sayım üst satırda); son hâlde geri gelir (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D } = araDom(lang);
    D.olay("ara", ARA({ puan: 7, geri_tur: 1 }));
    const dt = () => bul(D.panel, x => x.tag === "dt").map(x => x.textContent);
    for (const k of [M.aPuan, M.aTur, M.aGeriTur]) assert.equal(dt().includes(k), false, k + " ara kartta yok " + lang);
    const oz = () => sinifli(sinifli(D.panel, "avp-ayrinti")[0], "st-ozet")[0];
    const ozMetin = oz() ? oz().textContent : "";
    assert.equal(ozMetin.includes(M.ayKalite.split("{p}")[0].trim()), false, "özette kalite yok " + lang);
    assert.equal(/\d+ (tur|rounds?)/.test(ozMetin), false, "özette tur yok " + lang);
    D.olay("son", { ...SONUC, tur: 4, tur_max: 4 });
    assert.ok(dt().includes(M.aPuan) && dt().includes(M.aTur), "son hâlde puan ve tur " + lang);
  }
});

test("vpux37 inceleme 5 AR: Projeler'in Aç'ıyla süren 'tur' işi izlenebilir kartta '‹ Projeler' dönüşünü üstte taşır (Diğer'de tekrarlanmaz), yenilemede ve son hâlde kalır; açılıştaki devamda yok (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const { D } = araDom(lang, { bekleyen: false, ek2: (w, X) => v214()(w, X) });
    D.pj.o.devam("is-1");
    assert.deepEqual(D.devamId, ["is-1"]);
    D.olay("ara", ARA());
    const g = sinifli(D.panel, "avp-projelere");
    assert.equal(g.length, 1, "üstte dönüş " + lang);
    assert.equal(g[0].textContent, M.projeler);
    assert.equal(bul(D.panel, x => cocukSinif(x, "avp-diger-projeler")).length, 0, "Diğer'de tekrar yok " + lang);
    D.olay("ara", kodlu(2));
    assert.equal(sinifli(D.panel, "avp-projelere").length, 1, "yenilemede kalır " + lang);
    D.olay("son", { ...SONUC, tur: 4, tur_max: 4 });
    assert.equal(sinifli(D.panel, "avp-projelere").length, 1, "son hâlde kalır " + lang);
    const Y = araDom(lang).D;   // açılışta kaldığı yerden (Projeler'den değil)
    Y.olay("ara", ARA());
    assert.equal(sinifli(Y.panel, "avp-projelere").length, 0, "açılış devamında üst dönüş yok " + lang);
  }
});

test("vpux37 inceleme 6 AR: son hâlin notu 'Önizleme teslim edilen sürümü gösteriyor.' (geri_tur'la dönen en iyi turla da doğru; taslak kutusuyla çelişmez) (TR/EN)", () => {
  assert.equal(A.METIN.tr.araSonNot, "Önizleme teslim edilen sürümü gösteriyor.");
  assert.equal(A.METIN.en.araSonNot, "The preview shows the delivered version.");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], { D } = araDom(lang);
    D.olay("ara", ARA());
    D.olay("son", { ...SONUC, durum: "taslak", taslak_neden: "tur", puan: 7, tur: 3, tur_max: 3, geri_tur: 2 });
    assert.equal(sinifli(D.panel, "avp-ara-not")[0].textContent, M.araSonNot, lang);
  }
});

test("vpux37 inceleme CSS: durma satırı (neden okunur renkte, eylem satırı düğme + kod), kesik halka; gizli öğeler yer tutmaz; kod kit ck-durum__kod", () => {
  const C = oku("assets/aivideo-pro.css"), K = oku("../../kit/panel/bilesenler.css");
  assert.ok(C.includes('.avp-ara[data-durum="durdu"] .avp-ara-satir::before{border-style:dashed}'));
  assert.ok(C.includes('.avp-ara[data-durum="durdu"] .avp-ara-not{color:var(--ink)}'));
  assert.ok(C.includes(".avp-ara-not[hidden],.avp-ara-eylem[hidden],.avp-ara-kod[hidden]{display:none}"));
  assert.ok(K.includes(".ck-durum__kod"), "kitte var");
});

// ---------------------------------------------------------------- vpux39: kanca ve metin kalite kodları ----------------------------------------------------------------
test("vpux39 denetim taslağı: kanca_giris / kanca_yem / baslik_uzun / deger_uzun / konu_kopuk insan diliyle (TR/EN, ham kod yok); yalnız metin kalitesine (yanında kaynaksız rakam olabilir) takılan planda başlık metni söyler, öneri Ücretsiz yeniden dene + ne olacağı, ikinci yol Forma dön (istem odakta, ipucu); biçim koduyla karışıksa Biçimi değiştir; hak yoksa Forma dön birincil", async () => {
  const YENI = { kanca_giris: "dnt_kanca_giris", kanca_yem: "dnt_kanca_yem", baslik_uzun: "dnt_baslik_uzun", deger_uzun: "dnt_deger_uzun", konu_kopuk: "dnt_konu_kopuk" };
  for (const [kod, a] of Object.entries(YENI)) assert.equal(A.DENETIM_KOD[kod], a, kod);
  // sunucunun kalite listesi ile istemcinin listesi aynı (yeni kod istemcide insan diliyle karşılanmadan eklenemez)
  const { PRO_KALITE_KOD } = await import("./aivideo-pro-sema.js");
  assert.deepEqual([...PRO_KALITE_KOD].sort(), Object.keys(YENI).sort());
  assert.equal(A.yalnizMetinMi(["konu_kopuk"]), true); assert.equal(A.yalnizMetinMi(["baslik_uzun", "uydurma_rakam"]), true);
  assert.equal(A.yalnizMetinMi(["uydurma_rakam"]), false, "yalnız rakam: rakam dalı"); assert.equal(A.yalnizMetinMi(["baslik_uzun", "madde_sayisi"]), false);
  assert.equal(A.yalnizMetinMi([]), false); assert.equal(A.yalnizMetinMi(null), false); assert.equal(A.yalnizMetinMi(["yasak_kelime", "kanca_yem"]), false);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const k of [...Object.values(YENI), "dntBaslikMetin", "dntMetinEk", "dntFormMetin", "dntFormMetinAcik"])
      assert.ok(typeof M[k] === "string" && M[k].trim() && !/_|'|\bkod\b|kanca|konu_/i.test(M[k]), lang + " " + k);
    assert.ok(M.dnt_baslik_uzun.includes("9") && M.dnt_baslik_uzun.includes("60") && M.dnt_deger_uzun.includes("60"), "sınır sayıları " + lang);
    assert.deepEqual(A.denetimMetinleri(["kanca_giris", "baslik_uzun", "deger_uzun"], M), [M.dnt_kanca_giris, M.dnt_baslik_uzun], "en çok 2 " + lang);
    assert.ok(M.dntMetinEk.includes(lang === "en" ? "free retry" : "Ücretsiz yeniden deneme"), "öneri ücretsiz deneme " + lang);
    const D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT({ is_id: "is-39", denetim_kodlari: ["baslik_uzun", "konu_kopuk"], proje: { bicim: "konu", baslik: "Satış ekipleri" } }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikMetin, lang);
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_baslik_uzun, M.dnt_konu_kopuk]);
    assert.ok(gorunurMetin(k).includes(M.dntMetinEk), "ne olacağı " + lang);
    assert.equal(/baslik_uzun|konu_kopuk|kanca_/.test(k.textContent), false, "ham kod yok " + lang);
    const ey = sinifli(k, "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.geri], "Biçimi değiştir değil " + lang);
    assert.ok("data-birincil" in ey[0].attrs && ey[0].className.includes("btn-ana") && ey[1].className.includes("btn-cizgi"));
    assert.equal(birincilX(D.panel).length, 1);
    ey[0].click();
    assert.deepEqual(D.tekrarlar, ["is-39"], "öneri ücretsiz tekrar " + lang);
    const F = canliDom(lang, { ek: tekrarYakala });
    F.olay("son", DNT({ denetim_kodlari: ["kanca_giris"], proje: { bicim: "ikili_sec" } }));
    sinifli(sinifli(F.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children[1].click();
    await tik();
    // inceleme 4: kanca/uzunluk kodunda sorun istemde değil — konuyu netleştirme ipucu yalnız konu_kopuk varken
    assert.ok(gorunurMetin(F.panel).includes(M.dntFormKalite) && gorunurMetin(F.panel).includes(M.dntFormKaliteMetin), "form bildirisi " + lang);
    assert.ok(!gorunurMetin(F.panel).includes(M.dntFormMetinAcik), "konu ipucu yok " + lang);
    assert.equal(F.odak, istemAlan(F), "odak istemde " + lang);
    assert.equal(F.temizle, 1);
    const Fk = canliDom(lang, { ek: tekrarYakala });
    Fk.olay("son", DNT({ denetim_kodlari: ["baslik_uzun", "konu_kopuk"], proje: { bicim: "konu" } }));
    sinifli(sinifli(Fk.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children[1].click();
    await tik();
    assert.ok(gorunurMetin(Fk.panel).includes(M.dntFormMetin) && gorunurMetin(Fk.panel).includes(M.dntFormMetinAcik), "konu_kopuk: netleştirme ipucu " + lang);
    assert.equal(Fk.odak, istemAlan(Fk), "odak istemde " + lang);
    const H = canliDom(lang, { ek: tekrarYakala });
    H.olay("son", DNT({ deneme_hak: 0, denetim_kodlari: ["deger_uzun", "uydurma_rakam"], proje: { bicim: "konu" } }));
    const kh = sinifli(H.panel, "avp-dnt")[0], eh = sinifli(kh, "ck-uyari__eylem")[0].children;
    assert.equal(sinifli(kh, "ck-uyari__baslik")[0].textContent, M.dntBaslikMetin, "metin + rakam: metin başlığı " + lang);
    assert.deepEqual(eh.map(b => b.textContent), [M.geri]);
    assert.ok(eh[0].className.includes("btn-ana") && "data-birincil" in eh[0].attrs);
    assert.ok(gorunurMetin(kh).includes(M.hakYok) && !gorunurMetin(kh).includes(M.dntMetinEk), "hak yok: deneme vaadi yok " + lang);
    assert.deepEqual(bul(kh, x => x.tag === "li").map(x => x.textContent), [M.dnt_deger_uzun, M.dnt_uydurma_rakam]);
    const X = canliDom(lang, { ek: tekrarYakala });
    X.olay("son", DNT({ denetim_kodlari: ["kanca_yem", "madde_sayisi"], proje: { bicim: "konu" } }));
    const kx = sinifli(X.panel, "avp-dnt")[0];
    assert.equal(sinifli(kx, "ck-uyari__baslik")[0].textContent, M.dntBaslik, "karışık: biçim başlığı " + lang);
    assert.deepEqual(sinifli(kx, "ck-uyari__eylem")[0].children.map(b => b.textContent), [M.tekrar, M.bicimDegistir]);
    // eski worker / kuralsız iş: yalnız rakam ve yalnız marka dalları aynen
    const R = canliDom(lang, { ek: tekrarYakala });
    R.olay("son", DNT({ denetim_kodlari: ["uydurma_oran"], proje: { bicim: "konu" } }));
    assert.equal(sinifli(sinifli(R.panel, "avp-dnt")[0], "ck-uyari__baslik")[0].textContent, M.dntBaslikRakam);
  }
});

// ---------------------------------------------------------------- vpux42: sunucu vpux41 anlatı yapıları (istemci) ----------------------------------------------------------------
/* sahte (fixture) gün akışı projesi: kapak + 5 an (ust SS:DD) + kapanış; ana karakter an sahnelerinde */
const GUN42_AN = [["06:30", "Piyasa haberlerini tarıyor"], ["09:15", "Açılış zili, ilk işlem"], ["12:30", "Öğle arası, risk kontrolü"], ["15:45", "Son pozisyonu kapatıyor"], ["18:30", "Günün notlarını yazıyor"]];
const GUN42 = (ek = {}) => ({ bicim: "konu", yapi: "gun_akisi", baslik: "Bir day traderın günü: açılıştan kapanışa", sure_ms: 30000, kanca_tur: "senaryo",
  karakterler: [{ id: "trader", ad: "Deniz", rol: "day trader", ifade: "notr" }],
  sahneler: [{ id: "kapak", duzen: "kapak", sure_ms: 4000, metinler: [{ rol: "baslik", metin: "Bir day traderın günü" }, { rol: "alt", metin: "Açılıştan kapanışa" }] },
    ...GUN42_AN.map(([s, b], i) => ({ id: "an" + (i + 1), duzen: "an", sure_ms: 4400, karakterler: ["trader"], metinler: [{ rol: "ust", metin: s }, { rol: "baslik", metin: b }, { rol: "alt", metin: "Kısa not " + (i + 1) }] })),
    { id: "son", duzen: "kapanis", sure_ms: 4000, metinler: [{ rol: "cta", metin: "Takip et, yarın devamı" }] }], ...ek });
const YAPI_KODLAR42 = ["an_sayisi", "an_saat", "an_saat_sira", "an_kapsam", "an_karakter", "an_once_sonra", "an_beklenti", "yapi_rol", "yapi_sayac", "yapi_istek_disi", "baslik_vaat"];

test("vpux42 (1) denetim: sunucunun yapı kodları (yapiKurallari + yapi_istek_disi + baslik_vaat) tabloda, TR/EN insan diliyle (ham kod, alt çizgi, düz kesme yok, kısa); madde sayısı cümlesi sayı söylemez; taslakta metin görünür, kod adı görünmez (TR/EN)", () => {
  const sema = readFileSync(new URL("./aivideo-pro-sema.js", import.meta.url), "utf8");
  const i = sema.indexOf("function ciftDenetle"), j = sema.indexOf("function bicimKurallari");   // video3 F3: çift denetimi yapiKurallari'nın yardımcısı
  assert.ok(i > 0 && j > i);
  const kodlar = new Set([...sema.slice(i, j).matchAll(/kod: "([a-z_]+)"/g)].map(m => m[1]));
  for (const k of ["yapi_istek_disi", "baslik_vaat"]) { assert.ok(sema.includes(`kod: "${k}"`), k); kodlar.add(k); }
  assert.ok(kodlar.size >= 12, [...kodlar].join());
  for (const k of kodlar) assert.ok(k in A.DENETIM_KOD, "tabloda: " + k);
  for (const k of YAPI_KODLAR42) assert.ok(kodlar.has(k), "sunucu üretir: " + k);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const k of YAPI_KODLAR42) {
      const x = M[A.DENETIM_KOD[k]];
      assert.ok(typeof x === "string" && x.trim() && x.length <= 120, lang + " " + k);
      assert.ok(!/_|'|\bkod\b|\bcode\b|\bust\b|\byapi\b/i.test(x), "insan dili " + lang + " " + k + ": " + x);
      assert.deepEqual(A.denetimMetinleri([k], M), [x], "tek kod kendi cümlesi " + lang + " " + k);
    }
    assert.equal(new Set(YAPI_KODLAR42.map(k => M[A.DENETIM_KOD[k]])).size, YAPI_KODLAR42.length, "her kodun cümlesi ayrı " + lang);
    assert.ok(!/\d/.test(M.dnt_madde_sayisi), "madde sayısı yapıya göre değişir (mit 2–5): sayı yok " + lang);
    assert.ok(M.dnt_an_kapsam.includes("6"), "kapsam sınırı (AN_KAPSAM_DK 360) " + lang);
    // taslak: yapı kodları — anlatım başlığı (inceleme 2), iki cümle, kod adı yok
    const D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT({ denetim_kodlari: ["an_saat_sira", "an_kapsam", "yapi_istek_disi"], proje: { bicim: "konu", baslik: "Bir day traderın günü" } }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikYapi, lang);
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_an_saat_sira, M.dnt_an_kapsam], "en çok 2 cümle " + lang);
    assert.equal(/an_|yapi_|baslik_vaat/.test(k.textContent), false, "ham kod yok " + lang);
    assert.ok(!gorunurMetin(k).includes(M.dntGenel), "somut neden genel cümleye düşmez " + lang);
  }
});

test("vpux42 (2) KALITE_KOD paritesi: istemci listesi = sunucu PRO_KALITE_KOD + PRO_ISTEK_KOD (başlığı gizlemeyen kodlar); yalnız baslik_vaat (yanında rakam olabilir) metin kalitesi dalı: 'Video planının metni…' + Ücretsiz yeniden dene + Forma dön, formda 'Sorun istemde değil' (TR/EN)", async () => {
  const { PRO_KALITE_KOD, PRO_ISTEK_KOD } = await import("./aivideo-pro-sema.js");
  assert.deepEqual([...A.KALITE_KOD].sort(), [...PRO_KALITE_KOD, ...PRO_ISTEK_KOD].sort(), "parite");
  assert.equal(A.yalnizMetinMi(["baslik_vaat"]), true);
  assert.equal(A.yalnizMetinMi(["baslik_vaat", "uydurma_rakam"]), true);
  assert.equal(A.yalnizMetinMi(["baslik_vaat", "an_saat"]), false, "yapı koduyla karışık: genel dal");
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT({ is_id: "is-42", denetim_kodlari: ["baslik_vaat"], proje: { bicim: "konu", baslik: "Seans açılmadan bir dakika önce" } }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikMetin, lang);
    assert.deepEqual(bul(k, x => x.tag === "li").map(x => x.textContent), [M.dnt_baslik_vaat], lang);
    assert.ok(gorunurMetin(k).includes(M.dntMetinEk), lang);
    const ey = sinifli(k, "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.geri], lang);
    assert.equal(birincilX(D.panel).length, 1, "tek birincil " + lang);
    ey[0].click();
    assert.deepEqual(D.tekrarlar, ["is-42"], lang);
    const F = canliDom(lang, { ek: tekrarYakala });
    F.olay("son", DNT({ denetim_kodlari: ["baslik_vaat"], proje: { bicim: "konu" } }));
    sinifli(sinifli(F.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children[1].click();
    await tik();
    assert.ok(gorunurMetin(F.panel).includes(M.dntFormKaliteMetin), "form ipucu: sorun istemde değil " + lang);
  }
});

test("vpux42 inceleme 2: yalnız yapı kodları (an_*, yapi_rol, yapi_sayac, yapi_istek_disi; yanında metin kalitesi ya da rakam olabilir) → 'istediğin anlatıma tam uymadı' + Ücretsiz yeniden dene + Forma dön (Biçimi değiştir değil); hak yokken Forma dön tek birincil; form istemde, anlatımı açık yazma ipucu; karışık biçim kodunda eski dal (TR/EN)", async () => {
  assert.deepEqual([...A.YAPI_KOD].sort(), YAPI_KODLAR42.filter(k => k !== "baslik_vaat").sort(), "yeni yapı kodları (baslik_vaat metin kalitesi dalında)");
  assert.equal(A.yalnizYapiMi(["an_saat_sira"]), true);
  assert.equal(A.yalnizYapiMi(["an_saat", "baslik_vaat", "uydurma_rakam"]), true, "kalite ve rakamla karışık");
  assert.equal(A.yalnizYapiMi(["an_saat", "oyun_kalibi"]), false, "biçim koduyla karışık: genel dal");
  assert.equal(A.yalnizYapiMi(["baslik_vaat"]), false, "yalnız kalite: metin dalı");
  assert.equal(A.yalnizYapiMi([]), false);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const x of [M.dntBaslikYapi, M.dntYapiEk, M.dntFormYapiMetin]) assert.ok(typeof x === "string" && x.trim() && x.length <= 140 && !/_/.test(x), lang + " " + x);
    const D = canliDom(lang, { ek: tekrarYakala });
    D.olay("son", DNT({ is_id: "is-42y", denetim_kodlari: ["an_saat_sira", "yapi_rol"], proje: { bicim: "konu", yapi: "gun_akisi" } }));
    const k = sinifli(D.panel, "avp-dnt")[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, M.dntBaslikYapi, lang);
    assert.ok(gorunurMetin(k).includes(M.dntYapiEk), lang);
    const ey = sinifli(k, "ck-uyari__eylem")[0].children;
    assert.deepEqual(ey.map(b => b.textContent), [M.tekrar, M.geri], lang);
    assert.ok(!gorunurMetin(k).includes(M.bicimDegistir), "biçimi değiştir yok " + lang);
    assert.equal(birincilX(D.panel).length, 1, "tek birincil " + lang);
    ey[0].click();
    assert.deepEqual(D.tekrarlar, ["is-42y"], lang);
    const F = canliDom(lang, { ek: tekrarYakala });
    F.olay("son", DNT({ denetim_kodlari: ["an_kapsam"], proje: { bicim: "konu", yapi: "gun_akisi" } }));
    sinifli(sinifli(F.panel, "avp-dnt")[0], "ck-uyari__eylem")[0].children[1].click();
    await tik();
    assert.ok(gorunurMetin(F.panel).includes(M.dntFormYapiMetin), "form ipucu: anlatımı istemde yaz " + lang);
    const G = canliDom(lang, { ek: tekrarYakala });
    G.olay("son", DNT({ denetim_kodlari: ["an_saat", "oyun_kalibi"], proje: { bicim: "konu" } }));
    const kg = sinifli(G.panel, "avp-dnt")[0];
    assert.equal(sinifli(kg, "ck-uyari__baslik")[0].textContent, M.dntBaslik, "karışık: genel başlık " + lang);
    assert.ok(gorunurMetin(kg).includes(M.bicimDegistir), "karışık: biçimi değiştir " + lang);
  }
});

test("vpux42 (3) planOzeti + plan kartı: konu projesinin yapısı metada ('Konu odaklı · Gün akışı'), an satırı 'SS:DD · başlık', yalnız ust varsa o; yapısız/eski ve konu dışı proje aynen; bilinmeyen yapı adı yok; duyuru yapıyı söyler (TR/EN)", () => {
  const o = A.planOzeti(GUN42());
  assert.equal(o.yapi, "gun_akisi");
  assert.deepEqual(o.satirlar, ["Bir day traderın günü", "06:30 · Piyasa haberlerini tarıyor", "09:15 · Açılış zili, ilk işlem", "12:30 · Öğle arası, risk kontrolü", "15:45 · Son pozisyonu kapatıyor", "18:30 · Günün notlarını yazıyor"]);
  assert.equal(o.daha, 1);
  assert.equal(A.planOzeti({ bicim: "konu", sahneler: [{ duzen: "an", metinler: [{ rol: "ust", metin: "Önce" }] }] }).satirlar[0], "Önce", "yalnız ust");
  const uzun = A.planOzeti({ bicim: "konu", sahneler: [{ duzen: "an", metinler: [{ rol: "ust", metin: "07:30" }, { rol: "baslik", metin: "x".repeat(80) }] }] }).satirlar[0];
  assert.ok(uzun.startsWith("07:30 · ") && Array.from(uzun).length === A.PLAN_SATIR * 10 && uzun.endsWith("…"), "60 harf sınırı birleşik satırda");
  assert.equal(A.planOzeti(GUN42({ yapi: undefined })).yapi, "", "yapısız eski konu projesi");
  assert.equal(A.planOzeti(GUN42({ yapi: "bilinmeyen" })).yapi, "");
  assert.equal(A.planOzeti(GUN42({ bicim: "sohbet" })).yapi, "", "konu dışı biçimde yapı yok");
  assert.deepEqual(A.planOzeti(VP28_PLAN()).satirlar, ["Kargom nerede?", "Siparişim 3 gündür gelmedi", "Hemen bakıyorum", "Takip et"], "eski proje aynen");
  assert.deepEqual([...A.YAPI].sort(), ["adim", "beklenti_gercek", "gun_akisi", "hikaye", "karsilastirma", "liste", "mit_gercek", "once_sonra", "perde_arkasi", "pov"]);
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    for (const y of A.YAPI) for (const p of ["ya_", "yy_", "ny_"]) assert.ok(typeof M[p + y] === "string" && M[p + y].trim() && !/'/.test(M[p + y]), lang + " " + p + y);
    let D = canliDom(lang, { bekleyen: false, ek: YRM33 });
    gonderForm(D, "Day traderın bir günü");
    D.olay("is", { is_id: "a".repeat(32), proje: GUN42(), devam: false, hazir: 0 });
    const k = planKutu(D), mt = sinifli(k, "avp-plan-meta")[0];
    assert.equal(sinifli(mt, "avp-plan-bicim")[0].textContent, M.b_konu + " · " + M.ya_gun_akisi + " " + M.planOto, lang);
    assert.deepEqual(planSatirlar(D).map(li => sinifli(li, "avp-plan-metin")[0].textContent).slice(1, 3), ["06:30 · Piyasa haberlerini tarıyor", "09:15 · Açılış zili, ilk işlem"], lang);
    assert.equal(/gun_akisi|\bust\b/.test(k.textContent), false, "ham ad yok " + lang);
    D = canliDom(lang, { bekleyen: false, ek: YRM33 });
    gonderForm(D); D.olay("is", { proje: GUN42({ yapi: undefined }), devam: false });
    assert.equal(sinifli(planKutu(D), "avp-plan-bicim")[0].textContent, M.b_konu + " " + M.planOto, "yapısız: bugünkü meta " + lang);
  }
  assert.equal(A.METIN.tr.ya_gun_akisi, "Gün akışı"); assert.equal(A.METIN.en.ya_gun_akisi, "Day in the life");
  assert.deepEqual(Object.keys(A.METIN.tr).filter(x => /^(ya|yy|ny)_/.test(x)).sort(), Object.keys(A.METIN.en).filter(x => /^(ya|yy|ny)_/.test(x)).sort(), "TR/EN eş");
});

test("vpux42 (3) sonuç Ayrıntılar'ı: Biçim satırı 'Konu odaklı · Gün akışı'; yapısız konu ve öteki biçimler bugünkü gibi (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const deger = D => { const ad = sinifli(ayrinti(D), "avp-ayrinti-liste")[0].children.map(x => x.textContent); return ad[ad.indexOf(M.aBicim) + 1]; };
    let D = canliDom(lang, { ek: YRM33 });
    D.olay("son", V29({ proje: GUN42() }));
    assert.equal(deger(D), M.b_konu + " · " + M.ya_gun_akisi, lang);
    D = canliDom(lang, { ek: YRM33 });
    D.olay("son", V29({ proje: GUN42({ yapi: undefined }) }));
    assert.equal(deger(D), M.b_konu, "yapısız " + lang);
    D = canliDom(lang, { ek: YRM33 });
    D.olay("son", V29());
    assert.equal(deger(D), M.b_ikili_sec, "öteki biçim " + lang);
  }
});

test("vpux42 (4) y_konu yapıdan bağımsız ('3–6' yok); istemde yapı varsa Konu odaklı'nın yardımı ve kartı yapıya uygun söz; boşalınca yapıdan bağımsız; yardım ≤ 100 harf (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    assert.ok(!/3–6|3-6|madde|points/.test(M.y_konu), "yapıdan bağımsız " + lang);
    assert.ok(M.y_konu.length <= 90, lang);
    for (const y of A.YAPI) assert.ok(M.y_konu_yapi.replace("{x}", M["yy_" + y]).length <= 100, "yapılı yardım kısa " + lang + " " + y);
    const D = v26(lang); radyoSec(D, "konu");
    const kart = () => bul(sinifli(D.panel, "avp-bicim")[0], x => x.tag === "label" && bul(x, i => i.tag === "input" && i.value === "konu").length)[0];
    const ky = () => sinifli(kart(), "avp-secenek-yardim")[0].textContent;
    assert.equal(yardim27(D).textContent, M.y_konu, lang);
    yaz27(D, lang === "en" ? "A day in the life of a SaaS account executive" : "Day traderın bir günü"); await bekle27();
    const bek = M.y_konu_yapi.replace("{x}", M.yy_gun_akisi);
    assert.equal(yardim27(D).textContent, bek, "özet yardımı " + lang);
    assert.equal(ky(), bek, "kart yardımı " + lang);
    assert.equal(niyetK(D).hidden, true, "elle Konu odaklı: kutu yok " + lang);
    yaz27(D, lang === "en" ? "Before and after: onboarding emails" : "CRM kullanmadan önce ve sonra satış ekibi"); await bekle27();
    assert.equal(yardim27(D).textContent, M.y_konu_yapi.replace("{x}", M.yy_once_sonra), lang);
    yaz27(D, ""); await bekle27();
    assert.equal(yardim27(D).textContent, M.y_konu, "boş istem: yapıdan bağımsız " + lang);
    assert.equal(ky(), M.y_konu, lang);
  }
});

test("vpux42 (7) yerel süzgeç: oyun/konu işareti olmayan 'an' yapısı Otomatik'te Konu odaklı önerir (neden yapıdan); POV ve madde yapısı tek başına öneri açmaz; elle sohbet seçiliyken 'Konu odaklı’ya geç'; karar sunucuda (söz 'kesin seçim planda') (TR/EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang];
    const GUN = lang === "en" ? "A day in the life of a SaaS account executive" : "Day traderın bir günü";
    assert.equal(PRO_CEKIRDEK.niyetIpucu(GUN), null, "niyetIpucu değişmedi: işaretsiz " + lang);
    let D = v26(lang);
    yaz27(D, GUN); await bekle27();
    assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_konu).replace("{n}", M.ny_gun_akisi), lang);
    assert.ok(yardim27(D).textContent.includes(lang === "en" ? "final pick in the plan" : "kesin seçim planda"), lang);
    assert.equal(niyetK(D).hidden, true, lang);
    yaz27(D, lang === "en" ? "Through the eyes of a support agent" : "POV: ilk müşteri toplantısına giren yeni SDR"); await bekle27();
    assert.equal(yardim27(D).textContent, M.y_oto, "POV tek başına öneri açmaz (sunucu sohbeti de tutar) " + lang);
    yaz27(D, lang === "en" ? "Behind the scenes of a product launch" : "Bir girişimcinin sabah rutini"); await bekle27();
    if (lang === "tr") assert.equal(yardim27(D).textContent, M.niyetOneri.replace("{b}", M.b_konu).replace("{n}", M.ny_perde_arkasi), "perde arkası " + lang);
    else assert.equal(niyetK(D).hidden, false, "EN: ürün lansmanı biçim dışı kutusu önce gelir (bugünkü kural) " + lang);
    D = v26(lang); radyoSec(D, "sohbet");
    yaz27(D, GUN); await bekle27();
    assert.equal(niyetK(D).hidden, false, lang);
    assert.ok(niyetK(D).textContent.includes(M.niyetGec.replace("{n}", M.ny_gun_akisi.charAt(0).toLocaleUpperCase(lang) + M.ny_gun_akisi.slice(1)).replace("{b}", M.b_konu)), lang);
    assert.equal(bul(niyetK(D), x => x.tag === "button" && x.textContent === M.gec_konu).length, 1, lang);
  }
  // süzgeç yoksa (eski çekirdek) bugünkü davranış
  const D = canliDom("tr", { bekleyen: false, bilgi: { sure_sn: SURE4 }, ek: w => { w.SmcAvPro = Object.assign({}, PRO_CEKIRDEK, { yapiIpucu: undefined }); } });
  yaz27(D, "Day traderın bir günü"); await bekle27();
  assert.equal(yardim27(D).textContent, A.METIN.tr.y_oto, "eski çekirdek: öneri yok");
});

test("vpux42 inceleme 1: 'an' yapısında sohbet işareti (güçlü ya da zayıf) Otomatik'te Sohbet değil Konu odaklı önerir (sunucu otoYapiDaralt); Konu odaklı elle seçiliyken 'Sohbet’e geç' açılmaz; elle Sohbet seçiliyken yazışma istemi kutu açmaz; güçlü oyun işareti daraltmaz (TR/EN)", async () => {
  const OR = { tr: ["Mesajlaşma ekranında bir stajyerin ilk günü", "Bir müşteri temsilcisinin bir günü, WhatsApp yazışması olarak"],
    en: ["A day in the life of a recruiter, told as a chat screen", "A day in the life of a recruiter, told through texting"] };
  for (const lang of ["tr", "en"]) {
    const M = A.METIN[lang], oneri = M.niyetOneri.replace("{b}", M.b_konu).replace("{n}", M.ny_gun_akisi);
    for (const istem of OR[lang]) {
      assert.equal(PRO_CEKIRDEK.otoYapiKonu(istem), "gun_akisi", istem);
      let D = v26(lang);
      yaz27(D, istem); await bekle27();
      assert.equal(yardim27(D).textContent, oneri, "Otomatik: Konu odaklı " + lang + " " + istem);
      assert.equal(niyetK(D).hidden, true, lang);
      D = v26(lang); radyoSec(D, "konu");
      yaz27(D, istem); await bekle27();
      assert.equal(niyetK(D).hidden, true, "Konu odaklı seçili: Sohbet’e geç yok " + lang + " " + istem);
    }
    const D = v26(lang); radyoSec(D, "sohbet");
    yaz27(D, OR[lang][0]); await bekle27();
    assert.equal(niyetK(D).hidden, true, "Sohbet bilerek seçildi: kutu yok " + lang);
  }
  const oyun = "Bir girişimcinin bir günü: ilk ne gördün?";
  assert.equal(PRO_CEKIRDEK.otoYapiKonu(oyun), "", "güçlü oyun işareti daraltmaz");
  assert.equal(PRO_CEKIRDEK.otoYapiKonu("POV: mesajlaşma ekranında ilk müşteri"), "", "POV daraltmaz");
});

test("vpux42 (6) kaynaklar: sıra bağlamındaki 1…n üst sınırı değer sahnesi sayısı (madde + an; sunucu maddeSayisi); an projesinde '3.' sıra numarası kaynağı göstermez, kaynaklı gerçek rakam gösterir", () => {
  const p = GUN42({ kaynaklar: [{ metin: "Sıra", sayi: 3, kaynak_url: "https://example.com/a", kaynak_ad: "A" }, { metin: "Araştırma", sayi: 72, kaynak_url: "https://example.com/b", kaynak_ad: "B" }] });
  p.sahneler.forEach(x => x.metinler.forEach(m => { if (m.rol === "alt") m.metin = "Kısa not"; }));   // sayısız alt metin: yalnız sınanan sayılar kalır
  p.sahneler[3].metinler[1].metin = "3. an: Öğle arası, risk kontrolü";
  p.sahneler[4].metinler[2].metin = "Traderların %72'si zarar eder";
  assert.deepEqual(A.kaynaklar(p).map(x => x.ad), ["B"], "an sayısı (5) sıra sınırı: '3.' sıra, kaynak değil");
  const eski = JSON.parse(JSON.stringify(p)); eski.sahneler.forEach(s => { if (s.duzen === "an") s.duzen = "metin"; });
  assert.deepEqual(A.kaynaklar(eski).map(x => x.ad), ["A", "B"], "değer sahnesi yoksa sınır 1 (bugünkü kural)");
});

test("vpux42 aşama: arayüz planın yapısını sürücünün mesajListe'sine verir (an yapısı → MESAJ_AN, yapısız → konu cümleleri) (TR/EN)", () => {
  for (const lang of ["tr", "en"]) for (const yapi of ["gun_akisi", undefined]) {
    const cagri = [];
    const D = canliDom(lang, { bekleyen: false, ek: w => { YRM33(w); w.SmcAvProSurucu.mesajListe = (...a) => { cagri.push(a); return SUR.mesajListe(...a); }; } });
    gonderForm(D, "Day traderın bir günü");
    D.olay("is", { is_id: "a".repeat(32), proje: GUN42({ yapi }), devam: false, hazir: 0 });
    D.olay("adim", { adim: "sahne", sahne_i: 1, sahne_n: 7, metin: "Sahneler" });
    const son = cagri.filter(a => a[0] === "sahne").pop();
    assert.deepEqual([son[1], son[3] || null], ["konu", yapi || null], lang + " " + yapi);
    assert.deepEqual(SUR.mesajListe(...son), yapi ? SUR.MESAJ_AN[lang] : SUR.MESAJ_BICIM[lang].konu, lang);
    assert.equal(sinifli(D.panel, "avp-mesaj")[0].textContent, (yapi ? SUR.MESAJ_AN[lang] : SUR.MESAJ_BICIM[lang].konu)[0], "satırda listenin ilk cümlesi " + lang);
  }
});

/* ---- video3 ara: yazılmış istem yenilemede geri gelir ---- */
const TAS_K = "studyo-son-avp-taslak";
const gercekDepo = (ilk = {}) => { const m = new Map(Object.entries(ilk)); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem(k, v) { m.set(k, String(v)); }, removeItem(k) { m.delete(k); } }; };
const yenileDom = (lang, ses, yerel, ek) => canliDom(lang, { bekleyen: false, ek: (w, D) => { w.sessionStorage = ses; w.localStorage = yerel; D.gider = []; w.addEventListener = (t, fn) => { if (t === "pagehide") D.gider.push(fn); }; if (ek) ek(w, D); } });
const alanV = D => bul(formu(D), x => x.tag === "textarea")[0];

test("video3 ara: yazı yazarken sekme deposuna girer, yenilemede geri gelir; silince kayıt da gider; başka hesapta gelmez (TR/EN)", () => {
  for (const lang of ["tr", "en"]) {
    const ses = gercekDepo(), yerel = gercekDepo({ "smc-yerel-sahip": "a1" }), D = yenileDom(lang, ses, yerel);
    assert.equal(ses.getItem(TAS_K), null, "boş form kayıt bırakmaz");
    yazT(alanV(D), "Kahve mi çay mı");
    assert.equal(JSON.parse(ses.getItem(TAS_K)).istem, "Kahve mi çay mı", lang);
    const D2 = yenileDom(lang, ses, yerel);
    assert.equal(alanV(D2).value, "Kahve mi çay mı", "yenilemede geri gelir " + lang);
    for (const fn of D2.gider) fn();
    assert.equal(alanV(yenileDom(lang, ses, yerel)).value, "Kahve mi çay mı", "ikinci yenilemede de " + lang);
    yazT(alanV(D2), "   ");
    assert.equal(ses.getItem(TAS_K), null, "silinen yazı geri gelmez");
    yazT(alanV(D2), "A hesabının yazısı");
    yerel.setItem("smc-yerel-sahip", "b2");
    for (const fn of D2.gider) fn();
    assert.equal(ses.getItem(TAS_K), null, "hesap değişince formdaki yazı yazılmaz, kayıt silinir");
    ses.setItem(TAS_K, JSON.stringify({ t: Date.now(), sahip: "a1", istem: "A hesabının yazısı" }));
    assert.equal(alanV(yenileDom(lang, ses, yerel)).value || "", "", "başka hesabın yazısı gelmez " + lang);
  }
});

test("video3 ara: istek gidince kayıt durur, üretim kabul edilince ('arka' ya da 'is') silinir", () => {
  for (const [tip, veri] of [["arka", {}], ["is", { id: "is-1" }]]) {
    const ses = gercekDepo(), D = yenileDom("tr", ses, gercekDepo());
    yazT(alanV(D), "Kahve mi çay mı, iki seçenekli");
    gonderForm(D);
    assert.equal(D.baslat.length, 1);
    assert.ok(ses.getItem(TAS_K), "kabulden önce yazı elde (bağlantı koparsa yenilemede gelir)");
    D.olay(tip, veri);
    assert.equal(ses.getItem(TAS_K), null, tip + ": silindi");
    for (const fn of D.gider) fn();
    assert.equal(ses.getItem(TAS_K), null, tip + ": sayfadan çıkış geri yazmaz");
  }
});

test("video3 ara: depo kapalıysa ya da doluysa form bugünkü gibi çalışır", () => {
  const kapali = () => { throw new Error("SecurityError"); };
  for (const ses of [{ getItem: kapali, setItem: kapali, removeItem: kapali }, { getItem: () => null, setItem: kapali, removeItem() {} }]) {
    const D = yenileDom("tr", ses, ses);
    yazT(alanV(D), "Kahve mi çay mı, iki seçenekli");
    for (const fn of D.gider) fn();
    gonderForm(D);
    assert.equal(D.baslat.length, 1);
  }
});
