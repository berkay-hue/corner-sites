// node --test src/aivideo-ozel.test.mjs — F11 Yaratıcı mod istemcisi (sites/app.socialmediacorner.co/assets/aivideo-ozel.js):
// sahte fetch ile (ücretli çağrı yok): kredi okuma/yanıt/iade, istek sözleşmesi (200, 503+yedek, 402 ret), isaretle,
// kodlar ilerleme + paralel istek + iade (plan iadesi iki kez sayılmaz), sahne_sonuc kod_id başına bir kez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = "../../sites/app.socialmediacorner.co/assets/aivideo-ozel.js";
const OZ = req(YOL);
const KAYNAK = readFileSync(new URL(YOL, import.meta.url), "utf8");

function yanitYap(s, y) { return { ok: s >= 200 && s < 300, status: s, json: () => Promise.resolve(y) }; }

function kurulum({ EN = false, cevap, ai = true, kota = {}, anon = null } = {}) {
  const gonderilen = [];
  const bellek = new Map(anon ? [["smc-anon", anon]] : []);
  const depo = { getItem: (k) => (bellek.has(k) ? bellek.get(k) : null), setItem: (k, v) => bellek.set(k, String(v)) };
  const w = {
    console: { warn() {} },
    TextEncoder,
    AbortController,
    crypto: globalThis.crypto,
    localStorage: depo,
    fetch(url, o) {
      const g = JSON.parse(o.body);
      // sunucu gibi: /gen/quota gövdesinde anon UUID yoksa 400 bad_input
      if (url.endsWith("/gen/quota") && !(typeof g.anon === "string" && /^[0-9a-f-]{36}$/.test(g.anon))) return Promise.resolve(yanitYap(400, { ok: false, error: "bad_input", field: "anon" }));
      if (kota && url.endsWith("/gen/quota")) return Promise.resolve(yanitYap(200, kota));
      gonderilen.push({ url, g, o });
      return Promise.resolve(cevap(url, g, gonderilen.length));
    },
  };
  const duyurular = [];
  const c = {
    w, EN,
    T: (tr, en) => (EN ? en : tr),
    el: () => { throw new Error("DOM bu testte kullanılmaz"); },
    uid: (p) => p + "1",
    sayi: (v) => (typeof v === "number" && Number.isFinite(v) ? v : null),
    duyur: (m) => duyurular.push(m),
    hataYazi: (e) => "hata:" + e.kod,
    HATA: { busy: ["Yoğun", "Busy"], kredi_yetersiz: ["Kredi yok", "No credits"] },
    aiAcik: () => ai,
    api: "https://api.example",
    jeton: () => "tok",
    ornek: false,
    S: { OZEL_KOD_MAX: 12288, TEKNIK_RE: /^[a-z]{2,3}$/ },
    M: { olcuSec: () => ({ w: 1080, h: 1920 }) },
    FPS: 30,
  };
  return { o: OZ.kur(c), gonderilen, duyurular, c, w, bellek };
}

test("kredi: /gen/quota gövdesi anon UUID taşır (yoksa üretip smc-anon'a yazar, varsa aynısını yollar)", async () => {
  const UU = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  let g1 = null;
  const a = kurulum({ kota: null, cevap: (u, g) => { g1 = g; return yanitYap(200, { aivideo_kredi: { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true } }); } });
  const K = await a.o.oku();
  assert.match(g1.anon, UU);
  assert.equal(a.bellek.get("smc-anon"), g1.anon, "üretilen anon saklanır");
  assert.equal(K.acik, true, "anon ile kota okunur, seçici açılabilir");
  const VAR = "0f8fad5b-d9cb-469f-a165-70867728950e";
  let g2 = null;
  const b = kurulum({ anon: VAR, kota: null, cevap: (u, g) => { g2 = g; return yanitYap(200, { aivideo_kredi: { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true } }); } });
  await b.o.oku();
  assert.equal(g2.anon, VAR, "kayıtlı anon kullanılır");
});

test("modül: UMD dışa açık yüzey + güvenlik (innerHTML/eval yok, ağ yalnız API köküne)", () => {
  assert.equal(typeof OZ.kur, "function");
  assert.deepEqual(OZ.SONUC_HATA, ["yasak", "derleme", "calisma", "zaman", "boyut", "kayit_yok"]);
  assert.equal(OZ.kodIdSayi(5), true);
  assert.equal(OZ.kodIdSayi(0), false);
  assert.equal(OZ.kodIdSayi("p1"), false);
  assert.doesNotMatch(KAYNAK, /innerHTML|outerHTML|insertAdjacentHTML|\beval\(|new Function|document\.write/);
  assert.doesNotMatch(KAYNAK, /credentials:\s*'include'/);
  assert.match(KAYNAK, /credentials: 'omit'/);
});

test("kredi: /gen/quota aivideo_kredi bir kez okunur; yanıt ve iade kalanı günceller", async () => {
  let n = 0;
  const { o } = kurulum({ kota: null, cevap: (u) => { n++; assert.equal(u, "https://api.example/gen/quota"); return yanitYap(200, { aivideo_kredi: { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true } }); } });
  const K = await o.oku();
  await o.oku();
  assert.equal(n, 1, "kota bir kez okunur");
  assert.deepEqual({ ...K }, { birim: 5, standart: 5, yaratici: 15, kalan: 40, acik: true });
  o.yanit({ kredi: { kalan: 25 } });
  assert.equal(K.kalan, 25);
  o.yanit({ kalan: { ay: 3 } });
  assert.equal(K.kalan, 15, "standart yanıt: hak × birim");
  o.iade(5);
  assert.equal(K.kalan, 20);
  o.ayarla({ kalan: "x" });
  assert.equal(K.kalan, 20, "sayı olmayan kalan yok sayılır");
});

test("istek: 200 ve 503+yedek çözülür; 402 kredi_yetersiz ve biçimsiz yanıt reddedilir", async () => {
  const sira = [
    yanitYap(200, { ok: true, kod_id: 7, kod: "x", teknik: "cv" }),
    yanitYap(503, { ok: false, error: "busy", yedek: true }),
    yanitYap(402, { error: "kredi_yetersiz", gerek: 15, kalan_kredi: 3 }),
    yanitYap(500, { error: "x" }),
  ];
  const { o, gonderilen } = kurulum({ cevap: () => sira.shift() });
  assert.equal((await o.istek({ mod: "sahne", proje_id: "p", sahne_i: 1 })).kod_id, 7);
  assert.equal((await o.istek({ mod: "sahne", proje_id: "p", sahne_i: 1 })).yedek, true);
  await assert.rejects(o.istek({ mod: "sahne" }), (e) => e.kod === "kredi_yetersiz" && e.durum === 402);
  await assert.rejects(o.istek({ mod: "sahne" }), (e) => e.kod === "x" && e.durum === 500);
  for (const x of gonderilen) {
    assert.equal(x.url, "https://api.example/gen/aivideo");
    assert.equal(x.o.headers.Authorization, "Bearer tok");
    assert.equal(x.o.credentials, "omit");
  }
});

test("isaretle: sunucu ozel[] sahne_i → tur ozel + yer tutucu; sınır dışı ve sayı olmayan dizin atlanır", () => {
  const { o } = kurulum({ cevap: () => yanitYap(200, {}) });
  const film = { sahneler: [{ tur: "kanca" }, { tur: "madde" }, { tur: "kapanis" }] };
  o.isaretle(film, { ozel: [{ sahne_i: 1, teknik: "cv" }, { sahne_i: 9, teknik: "cv" }, { sahne_i: "0" }] });
  assert.equal(film.sahneler[0].tur, "kanca");
  assert.deepEqual(film.sahneler[1], { tur: "ozel", ozel: { teknik: "cv", yedek_tur: "madde", kod_id: "p1" } });
  assert.equal(film.sahneler[2].tur, "kapanis", "listede olmayan kapanış dokunulmaz");
});

test("isaretle: sunucu filmi sahneyi zaten özel işaretlemişse yalnız yer tutucu eklenir; kodlu sahneye dokunulmaz", () => {
  const { o } = kurulum({ cevap: () => yanitYap(200, {}) });
  const film = { sahneler: [{ tur: "kanca" }, { tur: "ozel", ozel: { teknik: "par", yedek_tur: "data" } },
    { tur: "ozel", ozel: { teknik: "ty", yedek_tur: "kinetic", kod_id: 7, kod: "sahne(function(){})" } }, { tur: "kapanis" }] };
  o.isaretle(film, { ozel: [{ sahne_i: 1, teknik: "par" }, { sahne_i: 2, teknik: "ty" }] });
  assert.deepEqual(film.sahneler[1], { tur: "ozel", ozel: { teknik: "par", yedek_tur: "data", kod_id: "p1" } });
  assert.deepEqual(film.sahneler[2].ozel, { teknik: "ty", yedek_tur: "kinetic", kod_id: 7, kod: "sahne(function(){})" });
  assert.equal(film.sahneler[3].tur, "kapanis");
});

function filmYap() {
  return { sahneler: [{ tur: "kanca" }, { tur: "ozel", ozel: { teknik: "cv", yedek_tur: "madde", kod_id: "p1" } }, { tur: "ozel", ozel: { teknik: "sv", yedek_tur: "madde", kod_id: "p2" } }, { tur: "kapanis" }] };
}

test("kodlar: paralel istek, TR ilerleme metinleri, başarıda kod yazılır ve not boş", async () => {
  const { o, gonderilen } = kurulum({ cevap: (u, g) => yanitYap(200, { ok: true, kod_id: 100 + g.sahne_i, kod: "kod" + g.sahne_i, teknik: "cv" }) });
  o.ayarla({ kalan: 25 });
  const film = filmYap(), adim = [];
  const not = await o.kodlar(film, { kredi: { kalan: 25 } }, "pid9", (m) => adim.push(m));
  assert.equal(not, "");
  assert.deepEqual(gonderilen.map((x) => [x.g.mod, x.g.proje_id, x.g.sahne_i]), [["sahne", "pid9", 1], ["sahne", "pid9", 2]]);
  assert.equal(adim[0], "Özel sahneler çiziliyor: 0/2 hazır");
  assert.equal(adim.at(-1), "Önizleme hazır");
  assert.equal(film.sahneler[1].ozel.kod, "kod1");
  assert.equal(film.sahneler[1].ozel.kod_id, 101);
  assert.equal(o.si(film.sahneler[2].ozel, 0), 2, "kod_id → sunucu sahne dizini");
});

test("kodlar: plan iadesi kalan krediye yeniden eklenmez; yalnız sahne iadeleri eklenir (EN metin)", async () => {
  const { o } = kurulum({ EN: true, cevap: (u, g) => (g.sahne_i === 1
    ? yanitYap(200, { ok: true, kod_id: 101, kod: "k", teknik: "cv" })
    : yanitYap(503, { ok: false, error: "llm_hata", yedek: true, iade: { kredi: 5 } })) });
  o.ayarla({ kalan: 30 });
  const adim = [];
  const not = await o.kodlar(filmYap(), { kredi: { kalan: 30 }, iade: { kredi: 5 } }, "p", (m) => adim.push(m));
  assert.equal(adim[0], "Drawing custom scenes: 0/2 ready");
  assert.equal(adim.at(-1), "Preview ready");
  assert.equal((await o.oku()).kalan, 35, "30 + sahne iadesi 5; plan iadesi 5 yeniden eklenmez");
  assert.match(not, /^1 of 2 scenes is shown with a fallback drawing\./);
  assert.match(not, /10 credits refunded\.$/);
});

test("kodlar: hedef yoksa yalnız plan iadesi notu; kalan değişmez", async () => {
  const { o } = kurulum({ cevap: () => { throw new Error("istek beklenmez"); } });
  o.ayarla({ kalan: 12 });
  const not = await o.kodlar({ sahneler: [{ tur: "kanca" }] }, { iade: { kredi: 10 } }, "p", () => {});
  assert.equal(not, "Özel sahneler üretilemedi; 10 kredi iade edildi.");
  assert.equal((await o.oku()).kalan, 12);
});

test("kodlar: yoğunlukta busy metni; ağ hatası şablon notuna düşer", async () => {
  const a = kurulum({ cevap: () => yanitYap(503, { ok: false, error: "busy", yedek: true }) });
  a.o.ayarla({ kalan: 0 });
  assert.equal(await a.o.kodlar(filmYap(), {}, "p", () => {}), "Yoğun");
  const b = kurulum({ cevap: () => Promise.reject(new Error("ağ")) });
  b.o.ayarla({ kalan: 0 });
  assert.equal(await b.o.kodlar(filmYap(), {}, "p", () => {}), "2 sahne şablonla çizildi.");
});

test("onizleme: sahne_sonuc kod_id başına bir kez; istemci kaynaklı hata yazılmaz; istek düşerse yeniden denenebilir", async () => {
  let dus = true;
  const { o, gonderilen, duyurular, w } = kurulum({ cevap: (u, g) => {
    if (g.mod !== "sahne_sonuc") return yanitYap(200, { ok: false });
    if (g.kod_id === 7 && dus) { dus = false; return Promise.reject(new Error("ağ")); }
    return yanitYap(200, { ok: true, iade: g.ok ? undefined : { kredi: 5 } });
  } });
  o.ayarla({ kalan: 0 });
  const film = { sahneler: [{ tur: "ozel", ozel: { kod_id: 5 } }, { tur: "ozel", ozel: { kod_id: 6 } }, { tur: "ozel", ozel: { kod_id: 7 } }, { tur: "ozel", ozel: { kod_id: 8 } }] };
  const sonuc = { a: { ok: true }, b: { ok: false, hata: "derleme" }, c: { ok: false, hata: "calisma" }, d: { ok: false, hata: "kabuk" } };
  const liste = [{ id: "a", i: 0 }, { id: "b", i: 1 }, { id: "c", i: 2 }, { id: "d", i: 3 }];
  w.SmcAvSahne = {
    ac: () => Promise.resolve(),
    yukle: () => Promise.resolve(sonuc),
    on: () => () => {},
    kapat() {},
    sahnelerYap: () => liste,
    projeYap: () => ({ film: 1 }),
  };
  let P = { film, oran: "9:16" };
  const oy = { cal: true };
  const N = o.onizleme({ P: () => P, oy: () => oy, liste: () => null, ciz() {} });
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  N.yukle();
  await bekle(); await bekle(); await bekle();
  const ss = () => gonderilen.filter((x) => x.g.mod === "sahne_sonuc").map((x) => [x.g.kod_id, x.g.ok, x.g.hata]);
  assert.deepEqual(ss(), [[5, true, undefined], [6, false, "derleme"], [7, false, "calisma"]], "kabuk (istemci) hatası yazılmaz");
  assert.ok(gonderilen.filter((x) => x.g.mod === "sahne_sonuc").every((x) => x.g.kabuk === 3), "F12-3 inceleme: sahne_sonuc kabuk:3 taşır");
  assert.equal(N.durum("a"), "hazir");
  assert.equal(N.durum("b"), "yedek");
  assert.equal(duyurular.length, 1, "iade duyurusu");
  /* aynı film yeniden yüklenince: 5 ve 6 tekrar gönderilmez, düşen 7 yeniden denenir */
  N.kapat();
  P = { film, oran: "9:16" };
  N.yukle();
  await bekle(); await bekle(); await bekle();
  assert.deepEqual(ss().map((x) => x[0]), [5, 6, 7, 7]);
  N.kapat();
});

test("kip: TR/EN eşliği — mod, kredi ve yetersiz kredi metinleri iki dilde; Yaratıcı yalnız yaratici_acik ile görünür", () => {
  for (const [tr, en] of [["'Video modu'", "'Video mode'"], ["'Standart · '", "'Standard · '"], ["'Yaratıcı · '", "'Creative · '"],
    ["'Yaratıcı için '", "'Creative needs '"]]) {
    assert.ok(KAYNAK.includes("T(" + tr) && KAYNAK.includes(en), tr + " / " + en);
  }
  /* puan 3: ayrı "Kalan: N kredi" satırı kalktı; kalan kredi üstteki hak satırına (aivideo.js cipYaz → krediEk) krediDegisti ile yazılır */
  assert.ok(!KAYNAK.includes("'Kalan: '") && !KAYNAK.includes("av-kredi"), "ayrı kredi satırı yok");
  assert.match(KAYNAK, /c\.krediDegisti\(KREDI\)/, "kredi değişince çağrılır");
  const AVJ = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
  assert.ok(AVJ.includes("krediDegisti:function(){cipYaz()}") && AVJ.includes("T(' ('+K.kalan+' kredi)',' ('+K.kalan+' credits)')"), "hak satırında kredi TR/EN");
  assert.match(KAYNAK, /if \(K\.kalan > 0 && !anaYb\) \{ yb = el\('a', 'ck-yukselt__bag'/, "kredi yetmezse yükseltme bağlantısı");
  assert.match(KAYNAK, /if \(!K\.acik \|\| !sayi\(K\.yaratici\)\) \{[^}]*kap\.hidden = true; return; \}/, "bayrak kapalıysa seçici gizli");
  assert.match(KAYNAK, /if \(K\.kalan < yr\) \{[^}]*r1\.disabled = true;/, "kredi yetmezse Yaratıcı pasif");
});

/* ---------- F11c (§3.1): seçici kalkar, metin değişir, kapanış da özel ---------- */
const AV_JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
// F12-6: KOD/HATA/GUNLUK/AI_HATA tabloları aivideo-brif.js'e taşındı (aivideo.js ≤900 satır)
const BRIF_JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-brif.js", import.meta.url), "utf8");
const AV_CSS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.css", import.meta.url), "utf8");

/* kip() için en küçük sahte DOM: el(etiket, sınıf, metin) + AR.segment (radyolu seçim) */
function kipKurulum(EN = false, K = { birim: 5, standart: 5, yaratici: 15, kalan: 40, yaratici_acik: true }) {
  const a = kurulum({ EN, kota: { aivideo_kredi: K }, cevap: () => yanitYap(200, {}) });
  const segmentler = [];
  function dugum(etiket, sinif, metin) {
    const n = { etiket, sinif, textContent: metin || "", hidden: false, isConnected: true, childNodes: [], attr: {},
      appendChild(x) { this.childNodes.push(x); return x; }, setAttribute(k, v) { this.attr[k] = String(v); }, addEventListener() {} };
    Object.defineProperty(n, "textContent", { get() { return this._t; }, set(v) { this._t = v; if (v === "") this.childNodes = []; } });
    n.textContent = metin || "";
    return n;
  }
  a.c.el = dugum;
  a.c.AR = { segment(o) { segmentler.push(o); const s = dugum("div", o.sinif); s.value = o.deger; s.radyolar = o.liste.map(() => ({ disabled: false, setAttribute() {} })); return s; } };
  a.o = OZ.kur(a.c);
  return { ...a, segmentler };
}
const bekle0 = () => new Promise((r) => setTimeout(r, 0));

test("F11c seçici kalktı", async () => {
  const { o, segmentler } = kipKurulum();
  const k = o.kip();
  await bekle0(); await bekle0();
  assert.deepEqual(Object.keys(k).sort(), ["kok", "sec", "yaratici"], "kip() → { kok, yaratici(), sec() }; sayi() yok");
  assert.ok(segmentler.length >= 1);
  for (const sg of segmentler) assert.deepEqual(sg.liste.map((x) => x[0]), ["standart", "yaratici"], "her çizimde yalnız Standart / Yaratıcı segmenti");
  assert.equal(k.kok.childNodes.length, 2, "kip kökünde segment + kredi notu (puan 3: ayrı kalan satırı hak çipine taşındı); sayı seçicisi yok");
  assert.equal(k.kok.hidden, false);
  assert.doesNotMatch(KAYNAK, /av-ozel-sayi|ozS|sayi: function \(\)/, "1/2/3 seçicisi kaynakta yok");
  assert.doesNotMatch(AV_JS, /ozel_sayi|kipU\.sayi/, "plan gövdesinde ozel_sayi yok");
  assert.match(AV_JS, /if\(yar\)govde\.kip='yaratici'/, "yalnız kip=yaratici gider");
  assert.doesNotMatch(AV_CSS, /av-ozel-sayi/, "ölü CSS seçici silindi");
  k.kok.childNodes[0].value = "yaratici";
  assert.equal(k.yaratici(), true);
});

test("F11c metin TR/EN", async () => {
  for (const EN of [false, true]) {
    const { o, segmentler } = kipKurulum(EN);
    o.kip();
    await bekle0(); await bekle0();
    const y = segmentler[segmentler.length - 1].liste[1];
    assert.equal(y[1], EN ? "Creative · 15 credits" : "Yaratıcı · 15 kredi", "fiyat satırı aivideo_kredi'den, değişmez");
    assert.equal(y[2], EN ? "Every scene is drawn just for this video." : "Bütün sahneler bu video için özel çizilir.");
  }
  assert.ok(KAYNAK.includes("T('Bütün sahneler bu video için özel çizilir.', 'Every scene is drawn just for this video.')"), "TR/EN aynı T() çağrısında");
  assert.doesNotMatch(KAYNAK, /1–3 sahne|1–3 scenes|Özel sahne sayısı|Custom scenes'/, "eski metinler kalktı");
});

test("F11c isaretle kapanis dahil", () => {
  const { o } = kurulum({ cevap: () => yanitYap(200, {}) });
  const film = { sahneler: [{ tur: "kanca" }, { tur: "madde" }, { tur: "data" }, { tur: "kapanis", cta: "Dene" }] };
  o.isaretle(film, { ozel: [0, 1, 2, 3].map((i) => ({ sahne_i: i, teknik: "cv" })) });
  assert.deepEqual(film.sahneler.map((s) => s.tur), ["ozel", "ozel", "ozel", "ozel"], "her indeks özel, kapanış dahil");
  assert.deepEqual(film.sahneler[3], { tur: "ozel", cta: "Dene", ozel: { teknik: "cv", yedek_tur: "kapanis", kod_id: "p3" } }, "kapanış yedek_tur kapanis");
  /* sunucu kapanışı zaten özel işaretlediyse yalnız yer tutucu */
  const f2 = { sahneler: [{ tur: "kanca" }, { tur: "ozel", ozel: { teknik: "ty", yedek_tur: "kapanis" } }] };
  o.isaretle(f2, { ozel: [{ sahne_i: 1, teknik: "ty" }] });
  assert.deepEqual(f2.sahneler[1].ozel, { teknik: "ty", yedek_tur: "kapanis", kod_id: "p1" });
});

/* ---------- F11c §3.2: kod kuyruğu, otomatik tekrar, host hatası geri bildirimi, iptal/meşgul/429 ---------- */
function ozelFilm(n) { return { sahneler: Array.from({ length: n }, (_, i) => ({ tur: "ozel", ozel: { teknik: "cv", yedek_tur: i === n - 1 ? "kapanis" : "madde", kod_id: "p" + i } })) }; }
const gec = (ms) => new Promise((r) => setTimeout(r, ms));
/* her Date.now() çağrısı 2 sn ilerler: ilerleme kısıtı (1/sn) her k'yı hemen yazar */
function saatIleri(w) { let t = 0; w.Date = { now: () => (t += 2000) }; }

test("F11c kod kuyruğu eşzamanlılık ve sıra", async () => {
  let aktif = 0, enCok = 0;
  const { o, gonderilen, w } = kurulum({ cevap: (u, g) => {
    aktif++; enCok = Math.max(enCok, aktif);
    return gec(3).then(() => { aktif--; return yanitYap(200, { ok: true, kod_id: 100 + g.sahne_i, kod: "k" + g.sahne_i, teknik: "cv" }); });
  } });
  saatIleri(w);
  assert.equal(OZ.ESZAMANLI, 3);
  const film = ozelFilm(6), adim = [];
  const not = await o.kodlar(film, {}, "p6", (m) => adim.push(m));
  assert.equal(not, "");
  assert.equal(enCok, 3, "en çok 3 eşzamanlı istek");
  assert.deepEqual(gonderilen.map((x) => x.g.sahne_i), [0, 5, 1, 2, 3, 4], "sıra: ilk, son (kapanış), sonra ortadakiler");
  assert.deepEqual(adim, ["0/6", "1/6", "2/6", "3/6", "4/6", "5/6"].map((k) => "Özel sahneler çiziliyor: " + k + " hazır").concat(["Önizleme hazır"]), "k/N ilerleme");
  assert.ok(film.sahneler.every((s, i) => s.ozel.kod === "k" + i && s.ozel.kod_id === 100 + i));
  /* kısıt: saat ilerlemezse 1 sn içinde en çok 1 güncelleme */
  const b = kurulum({ cevap: (u, g) => yanitYap(200, { ok: true, kod_id: 200 + g.sahne_i, kod: "k", teknik: "cv" }) });
  b.w.Date = { now: () => 5000 };
  const adim2 = [];
  await b.o.kodlar(ozelFilm(5), {}, "q", (m) => adim2.push(m));
  assert.deepEqual(adim2, ["Özel sahneler çiziliyor: 0/5 hazır", "Önizleme hazır"]);
  /* EN */
  const e = kurulum({ EN: true, cevap: (u, g) => yanitYap(200, { ok: true, kod_id: 300 + g.sahne_i, kod: "k", teknik: "cv" }) });
  const adim3 = [];
  await e.o.kodlar(ozelFilm(2), {}, "r", (m) => adim3.push(m));
  assert.equal(adim3[0], "Drawing custom scenes: 0/2 ready");
});

test("F11c otomatik tekrar tek sahne", async () => {
  const n = {};
  const { o, gonderilen, w } = kurulum({ cevap: (u, g) => {
    n[g.sahne_i] = (n[g.sahne_i] || 0) + 1;
    if (g.sahne_i === 1 && n[1] === 1) return yanitYap(200, { ok: false, hata: "derleme", kural: "denetim:yasak", yedek: true, tekrar_var: true });
    if (g.sahne_i === 2) return yanitYap(200, { ok: false, hata: n[2] === 1 ? "bilinmez" : "zaman", yedek: true, tekrar_var: true });
    if (g.sahne_i === 4 && n[4] === 1) return yanitYap(200, { ok: false, hata: "calisma", yedek: true, tekrar_var: true });
    return yanitYap(200, { ok: true, kod_id: 100 + g.sahne_i + 10 * n[g.sahne_i], kod: "k" + g.sahne_i, teknik: "cv" });
  } });
  saatIleri(w);
  const film = ozelFilm(5);
  const not = await o.kodlar(film, {}, "p", () => {});
  const g = gonderilen.map((x) => x.g);
  assert.deepEqual(g.map((x) => x.sahne_i), [0, 4, 1, 2, 3, 4, 1, 2], "tekrar kuyruğun SONUNA girer");
  const tek = g.filter((x) => x.tekrar);
  assert.deepEqual(tek.map((x) => [x.sahne_i, x.onceki_hata]), [[4, "calisma"], [1, "denetim:yasak"], [2, undefined]], "kural > hata; beyaz liste dışı kod gönderilmez");
  assert.ok(tek.every((x) => x.mod === "sahne" && x.proje_id === "p" && !("onceki_kod_id" in x)));
  assert.equal(n[2], 2, "sahne başına en çok 1 otomatik tekrar");
  assert.equal(film.sahneler[1].ozel.kod, "k1");
  assert.equal(film.sahneler[4].ozel.kod, "k4");
  assert.equal(film.sahneler[2].ozel.kod, undefined, "ikinci hatada yalnız o sahne yedekte");
  assert.equal(film.sahneler[2].ozel.kod_id, "p2");
  assert.equal(not, "5 sahneden 1'i yedek çizimle gösteriliyor.");
  /* TR iyelik eki ve EN çoğul */
  const ek = (m, N, EN = false) => {
    const { o: o2, w: w2 } = kurulum({ EN, cevap: (u, x) => (x.sahne_i < m ? yanitYap(200, { ok: false, error: "llm_hata", yedek: true }) : yanitYap(200, { ok: true, kod_id: 1 + x.sahne_i, kod: "k", teknik: "cv" })) });
    saatIleri(w2);
    return o2.kodlar(ozelFilm(N), {}, "z", () => {});
  };
  assert.equal(await ek(2, 14), "14 sahneden 2'si yedek çizimle gösteriliyor.");
  assert.equal(await ek(3, 14), "14 sahneden 3'ü yedek çizimle gösteriliyor.");
  assert.equal(await ek(6, 14), "14 sahneden 6'sı yedek çizimle gösteriliyor.");
  assert.equal(await ek(9, 14), "14 sahneden 9'u yedek çizimle gösteriliyor.");
  assert.equal(await ek(10, 14), "14 sahneden 10'u yedek çizimle gösteriliyor.");
  assert.equal(await ek(1, 14, true), "1 of 14 scenes is shown with a fallback drawing.");
  assert.equal(await ek(4, 14, true), "4 of 14 scenes are shown with a fallback drawing.");
  assert.equal(await ek(14, 14), "14 sahne sade çizildi.", "F11d: yaratıcı filmde hepsi düşerse sade notu (şablon dili yok)");
});

test("F11c host hatası geri bildirimi", async () => {
  const KODLAR = ["boyut", "yasak", "derleme", "kayit_yok", "calisma", "zaman"];
  /* çapraz test: host'un ürettiği her kod eşleme tablosuyla HATA_KODU içindeki bir değere çevrilir */
  const HOST = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-sahne-host.js", import.meta.url), "utf8");
  for (const k of KODLAR) {
    assert.ok(OZ.SONUC_HATA.includes(k), k + " sahne_sonuc'a yazılır");
    assert.ok(OZ.HATA_KODU.includes(OZ.HOST_HATA[k]), k + " → " + OZ.HOST_HATA[k] + " HATA_KODU içinde");
    assert.ok(HOST.includes("'" + k + "'"), k + " host kaynağında üretilir");
  }
  assert.deepEqual(OZ.HATA_KODU, ["denetim:bicim", "denetim:boyut", "denetim:yasak", "denetim:kacis", "calisma", "zaman", "derleme", "denetim:bicim_son", "denetim:ikon", "kabuk:atlanan"]);  // F12-7d 2b: ikon döngüsü reddi; F12-7f 2E: kabuk geri bildirimli tek tekrar
  const durumlar = [], sira = [];
  const SON = {};
  const { o, gonderilen, w } = kurulum({ cevap: (u, g) => {
    sira.push(g.mod + ":" + (g.kod_id || g.onceki_kod_id || g.sahne_i));
    if (g.mod === "sahne_sonuc") { SON[g.kod_id] = g.ok ? "tamam" : "hata"; durumlar.push(200); return yanitYap(200, { ok: true }); }
    /* sahte sunucu: onceki_kod_id yalnız durum='hata' ile geçerli; onceki_hata beyaz liste dışıysa 400 */
    if (g.onceki_kod_id && SON[g.onceki_kod_id] !== "hata") { durumlar.push(409); return yanitYap(409, { error: "onceki_kod" }); }
    if ("onceki_hata" in g && !OZ.HATA_KODU.includes(g.onceki_hata)) { durumlar.push(400); return yanitYap(400, { error: "bad_input" }); }
    durumlar.push(200);
    return yanitYap(200, { ok: true, kod_id: 500 + g.sahne_i, kod: "yeni" + g.sahne_i, teknik: "cv" });
  } });
  o.ayarla({ kalan: 0 });
  const film = { sahneler: KODLAR.map((k, i) => ({ tur: "ozel", ozel: { kod_id: 10 + i, kod: "eski" } })).concat([{ tur: "ozel", ozel: { kod_id: 20, kod: "eski" } }]) };
  let yuklemeler = 0;
  w.SmcAvSahne = {
    ac: () => Promise.resolve(),
    yukle: (l) => { yuklemeler++; const r = {}; l.forEach((x) => { r[x.id] = x.kod === "eski" ? (x.i < KODLAR.length ? { ok: false, hata: KODLAR[x.i] } : { ok: false, hata: "kabuk" }) : { ok: true }; }); return Promise.resolve(r); },
    on: () => () => {},
    kapat() {},
    sahnelerYap: (f) => f.sahneler.map((s, i) => ({ id: "s" + i, i, kod: s.ozel && s.ozel.kod })),
    projeYap: () => ({ film: 1 }),
  };
  const P = { id: "pp", film, oran: "9:16" };
  const N = o.onizleme({ P: () => P, oy: () => ({ cal: true }), liste: () => null, ciz() {} });
  N.yukle();
  for (let j = 0; j < 30; j++) await gec(0);
  const tek = gonderilen.filter((x) => x.g.mod === "sahne").map((x) => x.g);
  assert.equal(tek.length, KODLAR.length, "kabuk (ortam) hatası tekrar istemez; kod hatası sahne başına 1 tekrar");
  KODLAR.forEach((k, i) => {
    const t = tek.find((x) => x.sahne_i === i);
    assert.deepEqual(t, { mod: "sahne", kabuk: 3, proje_id: "pp", sahne_i: i, tekrar: true, onceki_kod_id: 10 + i, onceki_hata: OZ.HOST_HATA[k] });
    assert.ok(sira.indexOf("sahne_sonuc:" + (10 + i)) < sira.indexOf("sahne:" + (10 + i)), k + ": önce sahne_sonuc ok:false, sonra tekrar");
    assert.equal(film.sahneler[i].ozel.kod, "yeni" + i);
    assert.equal(film.sahneler[i].ozel.kod_id, 500 + i);
  });
  assert.deepEqual(gonderilen.filter((x) => x.g.mod === "sahne_sonuc" && !x.g.ok).map((x) => [x.g.kod_id, x.g.hata]), KODLAR.map((k, i) => [10 + i, k]));
  assert.ok(durumlar.every((d) => d === 200), "sahte sunucu her isteğe 200: " + durumlar.join(","));
  assert.ok(yuklemeler >= 2, "yeni kod gelince yeniden yüklenir");
  /* ikinci yüklemede yeni kodlar çizildi: sahne_sonuc ok:true, ikinci otomatik tekrar YOK */
  assert.deepEqual(gonderilen.filter((x) => x.g.mod === "sahne_sonuc" && x.g.ok).map((x) => x.g.kod_id).sort(), KODLAR.map((k, i) => 500 + i));
  N.kapat();
});

test("F11c tembel havuz: yukle'de olmayan sahnelerin sonucu hazir/yedek olayıyla yazılır; eski yüklemenin olayı yeni koda yazılmaz", async () => {
  const { o, gonderilen, w } = kurulum({ cevap: (u, g) => yanitYap(200, g.mod === "sahne_sonuc" ? { ok: true } : { ok: false }) });
  o.ayarla({ kalan: 0 });
  const film = { sahneler: [0, 1, 2, 3, 4].map((i) => ({ tur: "ozel", ozel: { kod_id: 30 + i, kod: "k" } })) };
  const dinle = {};
  w.SmcAvSahne = {
    ac: () => Promise.resolve(),
    yukle: () => Promise.resolve({ s0: { ok: true }, s1: { ok: true }, s2: { ok: true } }),
    on: (t, f) => { dinle[t] = f; return () => { delete dinle[t]; }; },
    kapat() {},
    sahnelerYap: (f) => f.sahneler.map((s, i) => ({ id: "s" + i, i, kod: s.ozel.kod })),
    projeYap: () => ({ film: 1 }),
  };
  const P = { id: "pt", film, oran: "9:16" };
  const N = o.onizleme({ P: () => P, oy: () => ({ cal: true }), liste: () => null, ciz() {} });
  N.yukle();
  for (let j = 0; j < 10; j++) await gec(0);
  const ss = () => gonderilen.filter((x) => x.g.mod === "sahne_sonuc").map((x) => [x.g.kod_id, x.g.ok, x.g.hata]);
  assert.deepEqual(ss(), [[30, true, undefined], [31, true, undefined], [32, true, undefined]]);
  dinle.hazir({ id: "s3" });
  dinle.hazir({ id: "s0" });                                 // havuzdan çıkıp dönen sahne: ikinci kez yazılmaz
  dinle.yedek({ id: "s4", neden: "sinir" });                  // ortam/sınır nedeni sunucuya yazılmaz
  dinle.yedek({ id: "zz", neden: "derleme" });                // bilinmeyen id atlanır
  for (let j = 0; j < 10; j++) await gec(0);
  assert.deepEqual(ss(), [[30, true, undefined], [31, true, undefined], [32, true, undefined], [33, true, undefined]]);
  assert.equal(N.durum("s3"), "hazir");
  assert.equal(N.durum("s4"), "yedek");
  /* sahne yeni kod aldıysa eski yüklemenin olayı yeni koda yazılmaz */
  film.sahneler[4].ozel.kod_id = 99;
  dinle.hazir({ id: "s4" });
  for (let j = 0; j < 10; j++) await gec(0);
  assert.ok(!ss().some((x) => x[0] === 99));
  N.kapat();
  assert.equal(Object.keys(dinle).length, 0, "kapat abonelikleri bırakır");
});

test("F12-7d 2c ILK_TEK: ilk istek tek başına (önbellek yazımı), yanıt gelince havuz ESZAMANLI'ya açılır; ilk istek hatada da açılır", async () => {
  assert.equal(OZ.ILK_TEK, true);
  for (const ilkHata of [false, true]) {
    let aktif = 0;
    const baslangic = [];
    const { o } = kurulum({ cevap: (u, g) => {
      aktif++; baslangic.push([g.sahne_i, aktif]);
      return gec(3).then(() => { aktif--; return ilkHata && g.sahne_i === 0 ? yanitYap(500, { error: "x" }) : yanitYap(200, { ok: true, kod_id: 300 + g.sahne_i, kod: "k" + g.sahne_i, teknik: "cv" }); });
    } });
    await o.kodlar(ozelFilm(6), {}, "IT" + ilkHata, () => {});
    assert.deepEqual(baslangic[0], [0, 1], "ilk istek tek");
    assert.equal(baslangic[1][1], 1, "ikinci istek ilk yanıt gelince başlar");
    assert.ok(Math.max(...baslangic.map(x => x[1])) === OZ.ESZAMANLI, JSON.stringify(baslangic));
  }
});

test("F11c iptal, meşgul ve k/N", async () => {
  /* 1) istek(govde, ms, signal): önceden kesilmiş ya da yolda kesilen istek vazgec ile reddedilir */
  let fetchSinyal = null;
  const a = kurulum({ cevap: (u, g, n) => gec(20).then(() => yanitYap(200, { ok: true, kod_id: 900 + g.sahne_i, kod: "gec" + g.sahne_i, teknik: "cv" })) });
  const ac0 = new AbortController(); ac0.abort();
  await assert.rejects(a.o.istek({ mod: "sahne" }, 1000, ac0.signal), (e) => e.kod === "vazgec");
  const ac1 = new AbortController();
  const p1 = a.o.istek({ mod: "sahne", proje_id: "x", sahne_i: 0 }, 1000, ac1.signal);
  fetchSinyal = a.gonderilen.at(-1).o.signal;
  ac1.abort();
  await assert.rejects(p1, (e) => e.kod === "vazgec");
  assert.equal(fetchSinyal.aborted, true, "dış signal fetch'e geçen iç denetleyiciyi keser");
  /* 2) yeni plan başlayınca eski kuyruk null ile çözülür; geç gelen eski yanıt eski filme yazılmaz */
  saatIleri(a.w);
  const fA = ozelFilm(4), fB = ozelFilm(2);
  const pA = a.o.kodlar(fA, {}, "A", () => {});
  await gec(0);
  const sinyalA = a.gonderilen.filter((x) => x.g.proje_id === "A").map((x) => x.o.signal);
  assert.equal(sinyalA.length, 1, "F12-7d 2c: ilk istek tek başına yolda (ILK_TEK), A kuyruğundan 1 istek");
  const pB = a.o.kodlar(fB, {}, "B", () => {});
  assert.equal(await pA, null, "iptal edilen kuyruk null (düzenleyici açılmaz)");
  assert.ok(sinyalA.every((s) => s.aborted), "bekleyen A istekleri kesildi");
  assert.equal(await pB, "");
  await gec(30);
  assert.ok(fA.sahneler.every((s) => s.ozel.kod === undefined && /^p\d$/.test(s.ozel.kod_id)), "geç A yanıtı yazılmadı");
  assert.equal(a.gonderilen.filter((x) => x.g.proje_id === "A").length, 1, "iptalden sonra A için yeni istek yok");
  a.o.iptal();
  /* 3) meşgul: bekle_ms (yoksa 2 sn) ile üstel bekleme 2→4→en çok 5 sn; ikinci meşgul kesin */
  const bekler = [], m = {};
  const b = kurulum({ cevap: (u, g) => {
    m[g.sahne_i] = (m[g.sahne_i] || 0) + 1;
    if (g.sahne_i === 3 || m[g.sahne_i] === 1) return yanitYap(200, { ok: false, error: "llm_busy", yedek: true, tekrar_var: true });
    return yanitYap(200, { ok: true, kod_id: 40 + g.sahne_i, kod: "k", teknik: "cv" });
  } });
  saatIleri(b.w);
  b.w.setTimeout = (f, ms) => { if (ms !== 70000) bekler.push(ms); return setTimeout(f, ms === 70000 ? ms : 0); };
  const notB = await b.o.kodlar(ozelFilm(4), {}, "M", () => {});
  assert.deepEqual(bekler, [2000, 4000, 5000, 5000], "üstel bekleme kuyruk geneli, en çok 5 sn");
  assert.deepEqual(m, { 0: 2, 1: 2, 2: 2, 3: 2 }, "meşgul sahne en az 1 kez daha istenir");
  assert.equal(notB, "Yoğun 4 sahneden 1'i yedek çizimle gösteriliyor.");
  const c = kurulum({ cevap: (u, g) => yanitYap(200, { ok: false, error: "llm_busy", yedek: true, tekrar_var: true, bekle_ms: 1500 }) });
  saatIleri(c.w);
  const bek2 = [];
  c.w.setTimeout = (f, ms) => { if (ms !== 70000) bek2.push(ms); return setTimeout(f, ms === 70000 ? ms : 0); };
  assert.equal(await c.o.kodlar(ozelFilm(1), {}, "N", () => {}), "Yoğun");
  assert.deepEqual(bek2, [1500], "sunucunun bekle_ms'i kullanılır");
  /* 4) 429 sahne_limit → havuz 1 (kuyruk sonuna kadar) */
  let akt = 0, gecmis = [];
  const d = kurulum({ cevap: (u, g) => {
    if (g.sahne_i === 0) return yanitYap(429, { error: "sahne_limit" });
    akt++; gecmis.push([g.sahne_i, akt]);
    return gec(3).then(() => { akt--; return yanitYap(200, { ok: true, kod_id: 60 + g.sahne_i, kod: "k", teknik: "cv" }); });
  } });
  saatIleri(d.w);
  const notD = await d.o.kodlar(ozelFilm(6), {}, "L", () => {});
  assert.deepEqual(gecmis.map((x) => x[0]), [5, 1, 2, 3, 4]);
  assert.deepEqual(gecmis.slice(2).map((x) => x[1]), [1, 1, 1], "429 sonrası aynı anda tek istek");
  assert.equal(notD, "6 sahneden 1'i yedek çizimle gösteriliyor.");
  /* 5) 503 tavan: kalan sahneler yine istenir, hepsi düşerse sablonNot */
  const t = kurulum({ cevap: () => yanitYap(503, { ok: false, error: "tavan", yedek: true }) });
  saatIleri(t.w);
  assert.equal(await t.o.kodlar(ozelFilm(3), {}, "T", () => {}), "3 sahne sade çizildi.");   // F11d: yaratıcı film
  assert.equal(t.gonderilen.length, 3);
  /* 6) kart() k/N; aivideo.js signal, iptal ve null bağı */
  assert.doesNotMatch(KAYNAK, /\(1\/1\)/, "sabit (1/1) metni kalktı");
  assert.match(KAYNAK, /onm\.textContent = ilerleMetin\(0, 1\)/);
  assert.match(KAYNAK, /onm\.textContent = ilerleMetin\(1, 1\)/);
  assert.match(AV_JS, /function istek\(govde,ms,sg\)/);
  assert.match(AV_JS, /sg\.addEventListener\('abort',kes\)/);
  assert.match(AV_JS, /if\(mesgul\)return;OZ\.iptal\(\);kaynakUrl/, "yeni plan eski kuyruğu keser"); assert.match(AV_JS, /var k=konuDogru\(\);if\(!k\)return;notGizle\(gonder\);/, "notGizle odak kaybını önler (UX bölüm 4 inceleme: doğrulamadan sonra)");
  assert.match(AV_JS, /addEventListener\('pagehide',function\(\)\{OZ\.iptal\(\)\}\)/, "sayfadan çıkışta kuyruk kesilir");
  assert.match(AV_JS, /\.then\(function\(m\)\{[^}]*if\(m!==null\)ac\(m\)\}\)/);
  assert.match(BRIF_JS, /yaratici_kapasite:\['Yaratıcı kip bugün dolu, standart kiple devam et\.','Creative mode is full today; continue with Standard mode\.'\]/);
  assert.match(AV_JS, /if\(AK\.yaraticiMi\(f\)\)govde\.kip='yaratici';/, "yaratıcı projenin revizesi kip taşır (F11d inceleme F1: ilk/son sahne kuralı, ortada özel sahne standart kalır)");
});

/* ---------- F11d [7]/§3: rozet gerçek durum, yalnız hazır sahne sayılır, yaratıcıda şablon dili yok, bicim_son tekrarda ---------- */
test("F11d rozet: hazır Özel, yedekte yaratıcı filmde Sade, karışık filmde Şablon (TR/EN)", () => {
  const { o } = kurulum({ cevap: () => yanitYap(200, {}) });
  assert.equal(o.rozetMetin(false, true), "Özel");
  assert.equal(o.rozetMetin(true, true), "Sade");
  assert.equal(o.rozetMetin(true, false), "Şablon");
  const e = kurulum({ EN: true, cevap: () => yanitYap(200, {}) });
  assert.deepEqual([e.o.rozetMetin(false, true), e.o.rozetMetin(true, true), e.o.rozetMetin(true, false)], ["Custom", "Plain", "Template"]);
  assert.equal(o.yaraticiFilm(ozelFilm(4)), true);
  assert.equal(o.yaraticiFilm(filmYap()), false, "karışık film yaratıcı sayılmaz");
  assert.equal(o.yaraticiFilm({ sahneler: [] }), false);
  assert.equal(o.yaraticiFilm(null), false);
});

test("F11d ilerleme: yedeğe düşen sahne hazır sayılmaz; yaratıcıda tek sahne düşerse genel not yedek çizim der, şablon demez", async () => {
  const { o, w } = kurulum({ cevap: (u, g) => (g.sahne_i === 2 ? yanitYap(200, { ok: false, error: "llm_hata", yedek: true }) : yanitYap(200, { ok: true, kod_id: 50 + g.sahne_i, kod: "k", teknik: "cv" })) });
  saatIleri(w);
  const adim = [];
  const not = await o.kodlar(ozelFilm(6), {}, "p6", (m) => adim.push(m));
  assert.equal(adim[adim.length - 1], "Önizleme hazır");
  const say = adim.slice(0, -1).map((m) => Number(/(\d+)\/6 hazır$/.exec(m)[1]));
  assert.deepEqual(say, [0, 1, 2, 3, 4], "düşen sahne sayılmaz: pay sahne sayısıyla değil hazır sahneyle artar");
  assert.equal(new Set(adim).size, adim.length, "aynı metin iki kez yazılmaz");
  assert.equal(not, "6 sahneden 1'i yedek çizimle gösteriliyor.");
  assert.doesNotMatch(not, /şablon/);
  /* EN: hepsi düşerse sade */
  const e = kurulum({ EN: true, cevap: () => yanitYap(200, { ok: false, error: "llm_hata", yedek: true }) });
  saatIleri(e.w);
  assert.equal(await e.o.kodlar(ozelFilm(2), {}, "q", () => {}), "2 scenes were drawn plain.");
});

test("F11d §3: bicim_son beyaz listede; tekrar onceki_hata ile gider, kuyruk/kod_id istemciden gitmez (sunucu saklar)", async () => {
  assert.ok(OZ.HATA_KODU.includes("denetim:bicim_son"));
  const n = {};
  const { o, gonderilen, w } = kurulum({ cevap: (u, g) => {
    n[g.sahne_i] = (n[g.sahne_i] || 0) + 1;
    if (g.sahne_i === 1 && n[1] === 1) return yanitYap(200, { ok: false, hata: "denetim:bicim_son", kural: "denetim:bicim_son", ayrinti: "son:-1", yedek: true, tekrar_var: true });
    return yanitYap(200, { ok: true, kod_id: 70 + g.sahne_i + n[g.sahne_i], kod: "k" + g.sahne_i, teknik: "cv" });
  } });
  saatIleri(w);
  const film = ozelFilm(3);
  assert.equal(await o.kodlar(film, {}, "pb", () => {}), "");
  const tek = gonderilen.map((x) => x.g).filter((x) => x.tekrar);
  assert.deepEqual(tek, [{ mod: "sahne", kabuk: 3, proje_id: "pb", sahne_i: 1, tekrar: true, onceki_hata: "denetim:bicim_son" }]);
  assert.equal(film.sahneler[1].ozel.kod, "k1");
  assert.doesNotMatch(KAYNAK, /onceki_kuyruk/);
});
