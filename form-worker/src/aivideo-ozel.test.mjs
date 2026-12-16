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
  assert.deepEqual(OZ.SONUC_HATA, ["yasak", "derleme", "calisma", "zaman", "boyut"]);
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
  assert.equal(adim[0], "Özel sahneler çiziliyor (1/2)…");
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
  assert.equal(adim[0], "Drawing custom scenes (1/2)…");
  assert.equal(adim.at(-1), "Preview ready");
  assert.equal((await o.oku()).kalan, 35, "30 + sahne iadesi 5; plan iadesi 5 yeniden eklenmez");
  assert.match(not, /1 scene|This scene/);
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
    ["'Yaratıcı için '", "'Creative needs '"], ["'Kalan: '", "'Left: '"]]) {
    assert.ok(KAYNAK.includes("T(" + tr) && KAYNAK.includes(en), tr + " / " + en);
  }
  assert.match(KAYNAK, /if \(!K\.acik \|\| !sayi\(K\.yaratici\)\) \{[^}]*kap\.hidden = true; return; \}/, "bayrak kapalıysa seçici gizli");
  assert.match(KAYNAK, /if \(K\.kalan < yr\) \{[^}]*r1\.disabled = true;/, "kredi yetmezse Yaratıcı pasif");
});

/* ---------- F11c (§3.1): seçici kalkar, metin değişir, kapanış da özel ---------- */
const AV_JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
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
  assert.deepEqual(Object.keys(k).sort(), ["kok", "yaratici"], "kip() → { kok, yaratici() }; sayi() yok");
  assert.ok(segmentler.length >= 1);
  for (const sg of segmentler) assert.deepEqual(sg.liste.map((x) => x[0]), ["standart", "yaratici"], "her çizimde yalnız Standart / Yaratıcı segmenti");
  assert.equal(k.kok.childNodes.length, 3, "kip kökünde segment + kredi notu + kalan; sayı seçicisi yok");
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
