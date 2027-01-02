// F19-4: aivideo-pro.js (SmcAvPro, yalnız yönetim) — kp1 kaynağı, Pro sınırları, temas sayfası (sahte host + sahte tuval),
// F19-7 kancaları (yamaUygula, dongu), ağ isteği yok, yalnız hesap/admin.html yükler.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const SITE = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const YOL = join(SITE, "assets/aivideo-pro.js");
const P = require(YOL);
const KAYNAK_METIN = readFileSync(YOL, "utf8");

const kod = (n, c = "a") => "sahne(function (c, t, y) { /*" + c.repeat(Math.max(0, n - 35)) + "*/ });";
const sahne = (id, sure = 4, ek = {}) => Object.assign({ id, sure, kod: "sahne(function (c, t, y) { c.fillRect(0, 0, 1, 1); });" }, ek);

test("pro istemci: sabitler — kp1?v=6 (video3 kp6), Pro sınırları, 1080×2560 sayfa 3×4 × 360×640", () => {
  assert.equal(P.KAYNAK, "https://smc-sahne.pages.dev/kp1?v=6");
  assert.equal(P.SURUM, "pro1");
  assert.deepEqual([P.PRO_SAHNE_MAX, P.AKTIF_IFRAME, P.VERI_MAX, P.KOD_MAX, P.TOPLAM_MAX], [24, 3, 16384, 12288, 40960]);
  assert.deepEqual({ ...P.SAYFA }, { w: 1080, h: 2560, sutun: 3, satir: 4, kw: 360, kh: 640 });
  assert.equal(P.KARE_SAYI, 12);
  assert.equal(P.SAYFA.sutun * P.SAYFA.kw, P.SAYFA.w);
  assert.equal(P.SAYFA.satir * P.SAYFA.kh, P.SAYFA.h);
  assert.ok(Object.isFrozen(P) && Object.isFrozen(P.SAYFA));
});

test("pro istemci: zamanlar — 12 an (k+0,5)/12, doğru sahne, 1/30 sn yuvarlama, sahne sonunu aşmaz; geçersiz → []", () => {
  const Z = P.zamanlar([6, 6]);
  assert.equal(Z.length, 12);
  Z.forEach((z, k) => {
    assert.equal(z.k, k);
    assert.ok(Math.abs(z.t - (k + 0.5) / 12 * 12) < 1e-9);
    assert.equal(z.sahne, k < 6 ? 0 : 1);
    assert.ok(Math.abs(z.yerel * 30 - Math.round(z.yerel * 30)) < 1e-9);
    assert.ok(z.yerel >= 0 && z.yerel < 6);
  });
  assert.equal(Z[0].yerel, 0.5);
  assert.equal(Z[6].yerel, 0.5);
  // tek kısa sahne: tüm anlar aynı sahnede, sınırın altında
  const K = P.zamanlar([0.1]);
  assert.ok(K.every((z) => z.sahne === 0 && z.yerel <= 2 / 30));
  // çok sahne: her sahne sırası artan, 24 sahnede 12 örnek
  const C = P.zamanlar(Array(24).fill(1));
  assert.deepEqual(C.map((z) => z.sahne), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23]);
  assert.equal(P.zamanlar([2, 2], 4).length, 4);
  for (const bozuk of [[], null, [0], [-1, 2], [NaN], ["3"]]) assert.deepEqual(P.zamanlar(bozuk), []);
});

test("pro istemci: hucre — satır satır, soldan sağa", () => {
  assert.deepEqual(P.hucre(0), { x: 0, y: 0, w: 360, h: 640 });
  assert.deepEqual(P.hucre(2), { x: 720, y: 0, w: 360, h: 640 });
  assert.deepEqual(P.hucre(3), { x: 0, y: 640, w: 360, h: 640 });
  assert.deepEqual(P.hucre(11), { x: 720, y: 1920, w: 360, h: 640 });
});

test("pro istemci: sahnelerDenetle — 25. sahne, 40 KB toplam, 12 KB sahne, 16 KB veri, biçim; sessiz kesme yok", () => {
  const L = Array.from({ length: 25 }, (_, i) => sahne("s" + i));
  const D = P.sahnelerDenetle(L);
  assert.equal(D.tamam.length, 24);
  assert.deepEqual(D.red, [{ id: "s24", hata: "sinir" }]);
  // tek sahne kodu 12 KB üstü → boyut
  const B = P.sahnelerDenetle([sahne("b", 4, { kod: kod(12289) })]);
  assert.deepEqual(B.red, [{ id: "b", hata: "boyut" }]);
  assert.equal(P.sahnelerDenetle([sahne("b", 4, { kod: kod(12288) })]).tamam.length, 1);
  // toplam 40 KB: 4 × 10 KB = 40 KB kabul, 5. sahne sinir
  const T = P.sahnelerDenetle(Array.from({ length: 5 }, (_, i) => sahne("t" + i, 4, { kod: kod(10240) })));
  assert.equal(T.tamam.length, 4);
  assert.equal(T.toplam, 40960);
  assert.deepEqual(T.red, [{ id: "t4", hata: "sinir" }]);
  // çok baytlı karakterler UTF-8 ile sayılır
  assert.equal(P.utf8("ğüş"), 6);
  assert.equal(P.utf8("😀"), 4);
  // veri: 16 KB üstü, dizi, serileşmez → veri
  const V = P.sahnelerDenetle([
    sahne("v1", 4, { veri: { m: "x".repeat(16400) } }),
    sahne("v2", 4, { veri: [1] }),
    sahne("v3", 4, { veri: { n: 1n } }),
    sahne("v4", 4, { veri: { m: "ok" } }),
  ]);
  assert.deepEqual(V.red.map((r) => r.hata), ["veri", "veri", "veri"]);
  assert.deepEqual(V.tamam[0].veri, { m: "ok" });
  // biçim: id yok/yinelenen/geçersiz, kod yok
  const F = P.sahnelerDenetle([{ kod: "x" }, sahne("a"), sahne("a"), sahne("a b"), { id: "k" }, null]);
  assert.deepEqual(F.tamam.map((s) => s.id), ["a"]);
  assert.ok(F.red.every((r) => r.hata === "bicim") && F.red.length === 5);
  // süre: geçersiz → 4, 120 üstü → 4
  assert.deepEqual(P.sahnelerDenetle([sahne("x", -1), sahne("y", 500), sahne("z", 2.5)]).tamam.map((s) => s.sure), [4, 4, 2.5]);
});

test("pro istemci: yamaUygula — tam bir kez eşleşme, yok/cok/boyut/sinir/sahne/bicim/kod_boyut; girdi değişmez", () => {
  const L = [sahne("a", 4, { kod: "sahne(function (c, t, y) { c.fillRect(0, 0, 10, 10); c.fillRect(0, 0, 10, 10); var r = 1; });" }), sahne("b")];
  const once = JSON.stringify(L);
  const Y = P.yamaUygula(L, [
    { sahne: "a", eski: "var r = 1;", yeni: "var r = 2;" },
    { sahne: "a", eski: "c.fillRect(0, 0, 10, 10);", yeni: "" },
    { sahne: "a", eski: "yokyok", yeni: "x" },
    { sahne: "z", eski: "a", yeni: "b" },
    { sahne: "a", eski: "x".repeat(2000), yeni: "y".repeat(100) },
    { sahne: "a", eski: "", yeni: "x" },
    { sahne: "b", eski: "c.fillRect", yeni: "c.fillRect" + " ".repeat(1900) + "" },
  ]);
  assert.deepEqual(Y.uygulanan, [0, 6]);
  assert.deepEqual(Y.hatalar.map((h) => [h.i, h.hata]), [[1, "cok"], [2, "yok"], [3, "sahne"], [4, "boyut"], [5, "bicim"]]);
  assert.ok(Y.sahneler[0].kod.includes("var r = 2;"));
  assert.equal(JSON.stringify(L), once, "girdi değişmedi");
  // 8'den fazla yama → sinir
  const cok = Array.from({ length: 10 }, (_, i) => ({ sahne: "b", eski: "fillRect", yeni: "fillRect" }));
  const S = P.yamaUygula([sahne("b")], cok);
  assert.equal(S.uygulanan.length, 8);
  assert.deepEqual(S.hatalar.map((h) => h.hata), ["sinir", "sinir"]);
  // kod 12 KB'ı aşarsa yama geri alınır
  const buyuk = sahne("g", 4, { kod: kod(12000, "q") + "/*SON*/" });
  const G = P.yamaUygula([buyuk], [{ sahne: "g", eski: "/*SON*/", yeni: "/*" + "w".repeat(1500) + "*/" }]);
  assert.deepEqual(G.hatalar.map((h) => h.hata), ["kod_boyut"]);
  assert.equal(G.sahneler[0].kod, buyuk.kod);
  // toplam 40 KB'ı aşarsa geri alınır
  const dort = Array.from({ length: 4 }, (_, i) => sahne("t" + i, 4, { kod: kod(10200) + "/*S*/" }));
  const T = P.yamaUygula(dort, [{ sahne: "t0", eski: "/*S*/", yeni: "/*" + "e".repeat(200) + "*/" }]);
  assert.deepEqual(T.hatalar.map((h) => h.hata), ["kod_boyut"]);
  assert.deepEqual(P.yamaUygula(null, null), { sahneler: [], uygulanan: [], hatalar: [] });
});

/* sahte host + sahte tuval */
function sahteHost(o = {}) {
  const kayit = { ac: [], yukle: [], kare: [], kapat: 0 };
  return {
    kayit,
    ac: async (x) => { kayit.ac.push(x); },
    // gerçek host gibi: yukle yalnız ilk aktifMax (3) sahneyi bekler; kalanlar sonuçta YOK ('bekliyor', kare tembel açar)
    yukle: async (liste) => {
      kayit.yukle.push(liste);
      const r = {}, aktif = o.aktif === undefined ? 3 : o.aktif;
      liste.forEach((s, i) => {
        if (o.red && o.red.includes(s.id)) r[s.id] = { ok: false, hata: "yasak" };
        else if (i < aktif) r[s.id] = { ok: true };
      });
      return r;
    },
    kare: async (id, t, w, h) => {
      kayit.kare.push([id, t, w, h]);
      if (o.red && o.red.includes(id)) return null;   // gerçek host: yedek/reddedilen sahnede null
      if (o.bos && o.bos.includes(id)) return null;
      if (o.hata && o.hata.includes(id)) throw new Error("kare");
      return { bmp: id, t };
    },
    kapat: () => { kayit.kapat++; },
  };
}
function sahteTuval() {
  const cagri = [];
  const ctx = {
    set fillStyle(v) { cagri.push(["fillStyle", v]); },
    fillRect: (...a) => cagri.push(["fillRect", ...a]),
    drawImage: (...a) => cagri.push(["drawImage", ...a]),
  };
  const cv = { width: 0, height: 0, getContext: (t) => (t === "2d" ? ctx : null), convertToBlob: async (o) => ({ type: o.type, size: 4321 }) };
  return { cagri, tuval: (w, h) => { cv.width = w; cv.height = h; return cv; }, cv };
}

test("pro istemci: temasSayfasi — sahte host ile 12 kare doğru hücrelere, 360×640 istek, yer tutucu, PNG, host kapatılmaz", async () => {
  const H = sahteHost({ bos: ["c"], red: ["d"] }), T = sahteTuval(), ilerleme = [];
  const L = [sahne("a", 3), sahne("b", 3), sahne("c", 3), sahne("d", 3)];
  const proje = { w: 1080, h: 1920, fps: 30, tohum: 7 };
  const S = await P.temasSayfasi(proje, L, { host: H, tuval: T.tuval, ilerleme: (x) => ilerleme.push(x) });
  assert.deepEqual(H.kayit.ac, [{ proje }]);
  assert.deepEqual(H.kayit.yukle[0].map((s) => s.id), ["a", "b", "c", "d"]);
  assert.equal(T.cv.width, 1080);
  assert.equal(T.cv.height, 2560);
  assert.deepEqual(T.cagri.slice(0, 2), [["fillStyle", "#16181d"], ["fillRect", 0, 0, 1080, 2560]]);
  const ciz = T.cagri.filter((c) => c[0] === "drawImage");
  assert.equal(ciz.length, 6, "a ve b: 3'er kare");
  for (const c of ciz) assert.equal(c[1].bmp === "a" || c[1].bmp === "b", true);
  assert.deepEqual(ciz.map((c) => c.slice(2)), [0, 1, 2, 3, 4, 5].map((k) => [P.hucre(k).x, P.hucre(k).y, 360, 640]));
  const yer = T.cagri.filter((c) => c[0] === "fillRect").slice(1);
  assert.deepEqual(yer.map((c) => c.slice(1)), [6, 7, 8, 9, 10, 11].map((k) => [P.hucre(k).x + 8, P.hucre(k).y + 8, 344, 624]));
  assert.ok(H.kayit.kare.every(([, , w, h]) => w === 360 && h === 640));
  assert.ok(!H.kayit.kare.some(([id]) => id === "d"), "reddedilen sahneye kare istenmez");
  assert.deepEqual(S.kareler.map((k) => k.durum), [...Array(6).fill("ok"), ...Array(6).fill("yedek")]);
  assert.deepEqual(S.blob, { type: "image/png", size: 4321 });
  assert.equal(S.boyut, 4321);
  assert.equal(ilerleme.length, 12);
  assert.equal(ilerleme[11], 1);
  assert.equal(H.kayit.kapat, 0, "verilen host kapatılmaz");
});

test("vpux44 pro istemci: temasSayfasi sahne başı kp1 ölçümünü toplar (host 'kare' olcum en kötü değer, 'yedek' nedeni); yalnız sorunlu sahneler; dinleyiciler bırakılır; on() yoksa boş", async () => {
  const H = sahteHost({ bos: ["c"] }), T = sahteTuval();
  const dinle = { kare: [], yedek: [] };
  let birakilan = 0;
  H.on = (ad, fn) => { dinle[ad].push(fn); return () => { birakilan++; }; };
  const kare0 = H.kare;
  const OL = { a: [{ metin: 3, metinSigmadi: 1, kirpilanAlan: 50, ikonYok: 0, atlanan: 0, eleman: 4, ikonAd: [] }, { metinSigmadi: 2, kirpilanAlan: 10, ikonYok: 1, eleman: 5, ikonAd: ["roket", "roket", "kalkan"] }],
    b: [{ metinSigmadi: 0, kirpilanAlan: 0, ikonYok: 0, eleman: 0 }, { eleman: 0 }, { eleman: 0 }] };
  const say = {};
  H.kare = async (id, ...r) => { const b = await kare0(id, ...r); const i = say[id] = (say[id] ?? -1) + 1; const o = OL[id] && OL[id][Math.min(i, OL[id].length - 1)];
    if (b) for (const f of dinle.kare) f({ id, olcum: o || { eleman: 3 } }); return b; };
  H.yukle0 = H.yukle;
  H.yukle = async (l) => { const r = await H.yukle0(l); for (const f of dinle.yedek) f({ id: "c", neden: "calisma" }); return r; };
  const L = [sahne("a", 3), sahne("b", 3), sahne("c", 3), sahne("d", 3)];
  const S = await P.temasSayfasi({ w: 1080, h: 1920 }, L, { host: H, tuval: T.tuval });
  assert.deepEqual([...S.olcum].sort((x, y) => (x.s < y.s ? -1 : 1)), [
    { s: "a", kare: 3, ms: 2, ka: 50, iy: 1, ad: ["roket", "kalkan"], at: 0, bos: 0, n: "", kd: 0, uc: 0, ck: 0 },
    { s: "b", kare: 3, ms: 0, ka: 0, iy: 0, ad: [], at: 0, bos: 1, n: "", kd: 0, uc: 0, ck: 0 },
    { s: "c", kare: 0, ms: 0, ka: 0, iy: 0, ad: [], at: 0, bos: 0, n: "calisma", kd: 0, uc: 0, ck: 0 },
  ], "d temiz: listede yok (vpux45: kd/uc/ck alanları 0)");
  assert.equal(birakilan, 2, "kare + yedek dinleyicisi bırakıldı");
  const H2 = sahteHost(), S2 = await P.temasSayfasi({ w: 1080, h: 1920 }, L, { host: H2, tuval: sahteTuval().tuval });
  assert.deepEqual(S2.olcum, [], "eski host (on yok)");
});

test("vpux45 pro istemci: temasSayfasi kp1?v=4 ölçüm eklerini toplar (kontrastDusuk → kd, ustCakisma → uc, ctaKucuk → ck; karelerin en kötüsü); yalnız bunlarda sorunlu sahne de listede; eski kp1 (alan yok) 0", async () => {
  const H = sahteHost(), T = sahteTuval();
  const dinle = { kare: [], yedek: [] };
  H.on = (ad, fn) => { dinle[ad].push(fn); return () => {}; };
  const kare0 = H.kare;
  const OL = { kapak: [{ eleman: 4, kontrastDusuk: 1 }, { eleman: 4, kontrastDusuk: 2 }, { eleman: 4, kontrastDusuk: 0 }],
    an_1: [{ eleman: 6, ustCakisma: 1 }, { eleman: 6, ustCakisma: 0 }], kapanis: [{ eleman: 3, ctaKucuk: 1, kontrastDusuk: -3 }],
    eski: [{ eleman: 3, metinSigmadi: 0 }] };
  const say = {};
  H.kare = async (id, ...r) => { const b = await kare0(id, ...r); const i = say[id] = (say[id] ?? -1) + 1; const o = OL[id] && OL[id][Math.min(i, OL[id].length - 1)];
    if (b) for (const f of dinle.kare) f({ id, olcum: o || { eleman: 3 } }); return b; };
  const L = [sahne("kapak", 3), sahne("an_1", 3), sahne("kapanis", 3), sahne("eski", 3)];
  const S = await P.temasSayfasi({ w: 1080, h: 1920 }, L, { host: H, tuval: T.tuval });
  const by = Object.fromEntries(S.olcum.map(x => [x.s, x]));
  assert.deepEqual(Object.keys(by).sort(), ["an_1", "kapak", "kapanis"], "eski kp1 ölçümü (alan yok) temiz: listede yok");
  assert.deepEqual([by.kapak.kd, by.kapak.uc, by.kapak.ck], [2, 0, 0]);
  assert.deepEqual([by.an_1.kd, by.an_1.uc, by.an_1.ck], [0, 1, 0]);
  assert.deepEqual([by.kapanis.kd, by.kapanis.uc, by.kapanis.ck], [0, 0, 1], "eksi sayı 0");
});

test("vpux45 inceleme: kd yalnız sahnenin orta bölümündeki karelerde sayılır (yerel süre %20–%80); giriş/çıkış karesindeki soluk yazı ihlal değil, uc/ck her karede", async () => {
  const H = sahteHost(), T = sahteTuval();
  const dinle = { kare: [], yedek: [] };
  H.on = (ad, fn) => { dinle[ad].push(fn); return () => {}; };
  const kare0 = H.kare, zaman = [];
  // 4 sahne × 3 sn, 12 an: her sahnede yerel 0,5 / 1,5 / 2,5 sn (oran 0,17 / 0,5 / 0,83) → yalnız ortadaki kd sayılır
  const OL = { giris: [{ eleman: 4, kontrastDusuk: 3 }, { eleman: 4, kontrastDusuk: 0 }, { eleman: 4, kontrastDusuk: 4 }],
    orta: [{ eleman: 4, kontrastDusuk: 0 }, { eleman: 4, kontrastDusuk: 1 }, { eleman: 4, kontrastDusuk: 0 }],
    uc: [{ eleman: 4, ustCakisma: 1, kontrastDusuk: 2 }, { eleman: 4 }, { eleman: 4, ctaKucuk: 1 }] };
  const say = {};
  H.kare = async (id, t, ...r) => { const b = await kare0(id, t, ...r); const i = say[id] = (say[id] ?? -1) + 1; zaman.push([id, t]);
    const o = OL[id] && OL[id][Math.min(i, OL[id].length - 1)];
    if (b) for (const f of dinle.kare) f({ id, olcum: o || { eleman: 3 } });
    // başka sahnenin (aynı host'u kullanan önizleme gibi) kare olayı: an penceresi yalnız istenen sahneye uygulanır
    if (b && id === "giris" && i === 0) for (const f of dinle.kare) f({ id: "baska", olcum: { eleman: 2, kontrastDusuk: 1 } });
    return b; };
  const L = [sahne("giris", 3), sahne("orta", 3), sahne("uc", 3), sahne("temiz", 3)];
  const S = await P.temasSayfasi({ w: 1080, h: 1920 }, L, { host: H, tuval: T.tuval });
  assert.deepEqual(zaman.filter(([id]) => id === "giris").map(([, t]) => t), [0.5, 1.5, 2.5]);
  const by = Object.fromEntries(S.olcum.map(x => [x.s, x]));
  assert.deepEqual(Object.keys(by).sort(), ["baska", "orta", "uc"], "giris yalnız giriş/çıkış karesinde soluk: listede yok");
  assert.equal(by.orta.kd, 1);
  assert.deepEqual([by.uc.kd, by.uc.uc, by.uc.ck], [0, 1, 1], "uc/ck kenar karelerde de sayılır; kd kenarda atlanır");
  assert.equal(by.baska.kd, 1, "istenmeyen sahnenin olayı eskisi gibi");
});

test("pro istemci: temasSayfasi — 24 sahnede yalnız gereken ≤ 12 sahne yüklenir; kare hatası yer tutucuya düşer; sahne yoksa hata", async () => {
  const H = sahteHost({ hata: ["s1"] }), T = sahteTuval();
  const L = Array.from({ length: 24 }, (_, i) => sahne("s" + i, 1));
  const S = await P.temasSayfasi({ w: 1080, h: 1920 }, L, { host: H, tuval: T.tuval });
  assert.deepEqual(H.kayit.yukle[0].map((s) => s.id), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23].map((i) => "s" + i));
  assert.equal(S.kareler[0].durum, "yedek");
  assert.equal(S.kareler.filter((k) => k.durum === "ok").length, 11);
  assert.ok(H.kayit.kare.some(([id]) => id === "s23"), "yukle'nin beklemediği (aktifMax sonrası) sahneye de kare istenir");
  assert.deepEqual(S.kareler.slice(3).map((k) => k.durum), Array(9).fill("ok"), "4. sahneden sonrası yer tutucu kalmaz");
  await assert.rejects(P.temasSayfasi({}, [], { host: H, tuval: T.tuval }), /sahne/);
});

test("pro istemci: temasSayfasi — host verilmezse SmcAvSahne.olustur({kaynak: kp1, motor}) açılır ve sonunda kapanır (hatada da)", async () => {
  const eski = globalThis.SmcAvSahne;
  const acilan = [];
  globalThis.SmcAvSahne = { olustur: (o) => { const h = sahteHost({}); acilan.push({ o, h }); return h; } };
  try {
    const T = sahteTuval();
    await P.temasSayfasi({ w: 1080, h: 1920 }, [sahne("a", 2)], { tuval: T.tuval });
    assert.equal(acilan.length, 1);
    assert.equal(acilan[0].o.kaynak, "https://smc-sahne.pages.dev/kp1?v=6");
    assert.equal(acilan[0].o.motor(), null, "motor bağlanmaz (k5 varsayılan örneğine dokunulmaz)");
    assert.equal(acilan[0].o.sahneMax, 24, "Pro hattı 24 sahne ister (host yalnız 24'ü tanır)");
    assert.equal(acilan[0].h.kayit.kapat, 1);
    const T2 = sahteTuval();
    T2.cv.convertToBlob = async () => { throw new Error("blob"); };
    await assert.rejects(P.temasSayfasi({ w: 1080, h: 1920 }, [sahne("a", 2)], { tuval: T2.tuval }), /blob/);
    assert.equal(acilan[1].h.kayit.kapat, 1, "hatada da kapanır");
  } finally {
    if (eski === undefined) delete globalThis.SmcAvSahne; else globalThis.SmcAvSahne = eski;
  }
});

test("pro istemci: dongu — eleştiri dışarıdan; yama uygulanır, bitti/tur_max/durdu; turMax ≤ 6", async () => {
  const H = sahteHost({}), T = sahteTuval();
  const L = [sahne("a", 2, { kod: "sahne(function (c, t, y) { var r = 0; });" })];
  await assert.rejects(P.dongu({}, L, { host: H, tuval: T.tuval }), /elestir/);
  let n = 0;
  const elestir = async (sayfa, b) => {
    n++;
    assert.equal(sayfa.kareler.length, 12);
    return { yamalar: [{ sahne: "a", eski: "var r = " + (b.tur - 1) + ";", yeni: "var r = " + b.tur + ";" }] };
  };
  const turlar = [];
  const R = await P.dongu({}, L, { host: H, tuval: T.tuval, elestir, turMax: 99, onTur: (k) => turlar.push(k.tur) });
  assert.equal(R.durum, "tur_max");
  assert.equal(n, 6);
  assert.deepEqual(turlar, [1, 2, 3, 4, 5, 6]);
  assert.ok(R.sahneler[0].kod.includes("var r = 6;"));
  assert.ok(L[0].kod.includes("var r = 0;"), "girdi değişmez");
  const B = await P.dongu({}, L, { host: H, tuval: T.tuval, elestir: async () => ({ yamalar: [], bitti: false }) });
  assert.equal(B.durum, "bitti");
  assert.equal(B.turlar.length, 1);
  const B2 = await P.dongu({}, L, { host: H, tuval: T.tuval, elestir: async () => ({ yamalar: [{ sahne: "a", eski: "var r = 0;", yeni: "var r = 9;" }], bitti: true }) });
  assert.equal(B2.durum, "bitti");
  assert.ok(B2.sahneler[0].kod.includes("var r = 9;"));
  const D = await P.dongu({}, L, { host: H, tuval: T.tuval, elestir, dur: () => true });
  assert.equal(D.durum, "durdu");
  assert.equal(D.turlar.length, 0);
  const V = await P.dongu({}, L, { host: H, tuval: T.tuval, elestir: async () => ({ yamalar: [{ sahne: "a", eski: "var r = 0;", yeni: "var r = 1;" }] }) });
  assert.equal(V.turlar.length, 2, "varsayılan turMax 3; ikinci turda eşleşme yok → bitti");
  assert.equal(V.durum, "bitti");
});

test("pro istemci: sayfaOzet — SHA-256 onaltılık", async () => {
  const blob = new Blob(["abc"]);
  assert.equal(await P.sayfaOzet(blob), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  await assert.rejects(P.sayfaOzet(null), /ozet/);
});

test("pro istemci: ağ isteği yok, eval yok; yalnız hesap/admin.html yükler (?v=p2, sahne host'tan sonra)", () => {
  const govde = KAYNAK_METIN.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  for (const yasak of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\beval\s*\(/, /new Function/, /innerHTML/, /importScripts/]) {
    assert.ok(!yasak.test(govde), String(yasak));
  }
  const html = [];
  const gez = (d) => {
    for (const ad of readdirSync(d)) {
      const y = join(d, ad);
      if (statSync(y).isDirectory()) gez(y);
      else if (ad.endsWith(".html") && readFileSync(y, "utf8").includes("aivideo-pro.js")) html.push(y.slice(SITE.length));
    }
  };
  gez(SITE);
  assert.deepEqual(html, ["hesap/admin.html"]);
  const A = readFileSync(join(SITE, "hesap/admin.html"), "utf8");
  const h = A.indexOf('<script src="/assets/aivideo-sahne-host.js?v=f16" defer></script>');
  const p = A.indexOf('<script src="/assets/aivideo-pro.js?v=p23" defer></script>');
  assert.ok(h > 0 && p > h);
  for (const ad of ["ai-video.html", "en/ai-video.html"]) assert.ok(!readFileSync(join(SITE, ad), "utf8").includes("aivideo-pro"), ad);
});

test("pro istemci: host (f12) — veri.pro düz nesnesi geçer, yoksa çıktı aynı; sahneMax yalnız 24 tanınır, varsayılan 16", () => {
  const H = require(join(SITE, "assets/aivideo-sahne-host.js"));
  assert.equal(H.PRO_SAHNE_MAX, 24);
  assert.equal(H.VIDEO_SAHNE_MAX, 16);
  const eski = { baslik: "b", metinler: ["m"], sayilar: [1], etiketler: ["e"] };
  assert.deepEqual(H.veriTemizle(eski), { baslik: "b", metinler: ["m"], sayilar: [1], etiketler: ["e"] });
  assert.ok(!("pro" in H.veriTemizle(eski)));
  const pro = { mesajlar: ["a", { yazi: "b", ben: true }], puan: 3 };
  assert.deepEqual(H.veriTemizle({ ...eski, pro }).pro, pro);
  for (const bozuk of [[1], "x", 3, null]) assert.ok(!("pro" in H.veriTemizle({ pro: bozuk })), String(bozuk));
  const L = Array.from({ length: 25 }, (_, i) => ({ id: "s" + i, sure: 1, kod: "sahne(function (c, t, y) {});" }));
  assert.equal(H.sahnelerTemizle(L).tamam.length, 16);
  assert.equal(H.sahnelerTemizle(L, 24).tamam.length, 24);
  assert.equal(H.sahnelerTemizle(L, 30).tamam.length, 16);
  assert.equal(H.sahnelerTemizle(L, 24).red.length, 1);
});

test("pro istemci: F19-11 BICIMLER — sunucu PRO_BICIM_BILGI ile birebir (id, tr, en, beta), donuk; bicimBilgi", async () => {
  const { PRO_BICIM, PRO_BICIM_BILGI, PRO_BICIM_BETA } = await import("./aivideo-pro-sema.js");
  assert.deepEqual(P.BICIMLER.map((b) => ({ ...b })), PRO_BICIM_BILGI.map((b) => ({ ...b })));
  assert.deepEqual(P.BICIMLER.map((b) => b.id), [...PRO_BICIM]);
  assert.deepEqual(P.BICIMLER.filter((b) => b.beta).map((b) => b.id), [...PRO_BICIM_BETA]);
  assert.deepEqual([...PRO_BICIM_BETA], ["burc_izgara", "ilk_ne_gordun", "test"]);
  assert.ok(Object.isFrozen(P.BICIMLER) && P.BICIMLER.every((b) => Object.isFrozen(b)));
  assert.equal(P.bicimBilgi("burc_izgara").beta, true);
  assert.equal(P.bicimBilgi("ikili_sec").beta, false);
  assert.equal(P.bicimBilgi("yok"), null);
});

test("vpux25 Y7 yeni biçim kontrol listesi: PRO_BICIM = PRO_BICIM_BILGI (sure dahil) = istemci BICIMLER = arayüz BICIM_SIRA + METIN b_/y_/ornek_ (TR/EN) = istem §1 satırı = bicimKurallari dalı", async () => {
  const { PRO_BICIM, PRO_BICIM_BILGI, PRO_SURE_SN } = await import("./aivideo-pro-sema.js");
  const { PRO_SISTEM_BLOK } = await import("./aivideo-pro-istem.js");
  const A = require(join(SITE, "assets/aivideo-pro-arayuz.js"));
  // matris: istemci ↔ sunucu birebir, donuk, PRO_SURE_SN (/gen/quota sure_sn) alt kümesi
  assert.deepEqual(P.BICIMLER.map((b) => [b.id, [...b.sure]]), PRO_BICIM_BILGI.map((b) => [b.id, [...b.sure]]));
  for (const b of P.BICIMLER) {
    assert.ok(Object.isFrozen(b.sure), b.id);
    assert.ok(b.sure.length && b.sure.every((s) => PRO_SURE_SN.includes(s)), b.id);
  }
  assert.deepEqual([...P.bicimBilgi("burc_izgara").sure], [30, 45, 60]);
  assert.deepEqual([...P.bicimBilgi("test").sure], [15, 30, 45]);
  // vpux31a: form sırası Konu odaklı başta (UX kararı), küme sunucuyla birebir; sunucu sırası (PRO_BICIM) sonda konu
  assert.deepEqual([...A.BICIM_SIRA], ["konu", "sohbet", "ikili_sec", "ilk_ne_gordun", "burc_izgara", "test"]);   // video3 F1: oyun biçimleri sonda
  assert.deepEqual([...A.BICIM_SIRA].sort(), [...PRO_BICIM].sort());
  const sema = readFileSync(new URL("./aivideo-pro-sema.js", import.meta.url), "utf8");
  const kural = sema.slice(sema.indexOf("function bicimKurallari"));
  PRO_BICIM.forEach((b, i) => {
    for (const dil of ["tr", "en"]) for (const on of ["b_", "y_", "ornek_"]) assert.ok(typeof A.METIN[dil][on + b] === "string" && A.METIN[dil][on + b].trim(), `${dil} ${on}${b}`);
    assert.ok(PRO_SISTEM_BLOK.split("\n").some((x) => /^\d\) /.test(x) && x.slice(3).startsWith(`${b} `)), `istem §1 satırı: ${b}`);
    assert.ok(kural.includes(`obj.bicim === "${b}"`), `bicimKurallari dalı: ${b}`);
  });
});

/* ---------- vpux27 (N1.3/N3.3): yerel niyet süzgeci — 20 TR + 20 EN istem, her dilde doğru biçim ≥ 18/20 ---------- */
const NIYET_TR = [
  ["1–8 arası bir kutu seç: bu hafta işine yarayacak pazarlama taktiği", "ikili_sec"],
  ["1–6 arası bir fincan seç: bu hafta ofiste hangi tipsin?", "ikili_sec"],
  ["Satış ekibinin pazartesi sabahı yaptığı 3 hata", "konu"],
  ["Bir kapı seç, arkasında hangi satış hatası var?", "ikili_sec"],
  ["Müşteriyle destek ekibi arasında komik bir yazışma: “Kargom nerede?”", "sohbet"],
  ["Satış müdürüyle stajyer arasında WhatsApp mesajlaşması", "sohbet"],
  ["Müşteri indirim gününde satış ekibine DM atıyor", "sohbet"],
  ["Patronla çalışan arasında komik bir sohbet ekranı", "sohbet"],
  ["Burçlar pazartesi sabahı ofise gelince ne yapar?", "burc_izgara"],
  ["Her burcun toplantıda söylediği cümle", "burc_izgara"],
  ["Ofisteki 12 karakter tipi indirim gününde", "burc_izgara"],
  ["İlk ne gördün: kuş mu, ağaç mı, yüz mü?", "ilk_ne_gordun"],
  ["Bu resimde ilk gördüğün şey senin liderlik tarzını söylüyor", "ilk_ne_gordun"],
  ["Göz yanılsaması: resimde ne görüyorsun?", "ilk_ne_gordun"],
  ["Bir mum seç: kırmızı, mavi ya da yeşil. Anlamı sonraki videoda.", "test"],
  ["Bir kart seç, cevabı bir sonraki videoda vereceğiz", "test"],
  ["Yeni CRM ürünümüzün 3 özelliğini anlatan bir tanıtım videosu", "bicim_disi"],
  ["Uygulamamız nasıl kullanılır, adım adım anlat", "bicim_disi"],
  ["Yılbaşı kampanyamızın duyurusu", "bicim_disi"],
  ["Haftalık satış raporlarını tek ekranda toplayan panel", null],
];
const NIYET_EN = [
  ["Pick a box from 1 to 8: the marketing tactic you need this week", "ikili_sec"],
  ["Pick a cup from 1 to 6: what kind of office type are you?", "ikili_sec"],
  ["Coffee or tea at the office?", "ikili_sec"],
  ["Choose a door: which sales mistake is behind it?", "ikili_sec"],
  ["A funny chat between a customer and support: “Where is my package?”", "sohbet"],
  ["A WhatsApp conversation between a sales manager and an intern", "sohbet"],
  ["A customer sends a DM to the sales team on Black Friday", "sohbet"],
  ["Text messages between a boss and an employee who is late", "sohbet"],
  ["What each zodiac sign does on Monday morning at the office", "burc_izgara"],
  ["Your star sign as a project manager", "burc_izgara"],
  ["12 personalities in every team meeting", "burc_izgara"],
  ["What did you see first: a bird, a tree or a face?", "ilk_ne_gordun"],
  ["The first thing you see in this picture reveals your leadership style", "ilk_ne_gordun"],
  ["An optical illusion for marketers", "ilk_ne_gordun"],
  ["Pick a candle: red, blue or green. The meaning comes in the next video.", "test"],
  ["Choose a card; the answers are in the next video", "test"],
  ["A product launch video explaining the 3 key features of our new CRM", "bicim_disi"],
  ["How to set up your account, step by step", "konu"],   // vpux33: genel anlatım konuya (biçim dışı yalnız kendi ürün/marka tanıtımı)
  ["Announce our holiday sale with a short promo", "bicim_disi"],
  ["A dashboard that puts weekly sales reports on one screen", null],
];
const niyetSonuc = s => { const r = P.niyetIpucu(s); return r ? (r.bicim_disi ? "bicim_disi" : r.bicim) : null; };
/* inceleme 1-2 (vpux27): kuralın kendi örnekleri dışında gerçek tanıtım istekleri — zayıf biçim işareti (or…?, candle, sms, part 2, 12 farklı)
   biçim dışını ezmemeli; "mi … mi" soru işaretsiz de seçim oyunudur. Hepsi doğru olmalı (eşik yok). */
const NIYET_YANLIS_POZITIF = [
  ["Promo video for our candle shop", "bicim_disi"],
  ["Should we do a product demo or a tutorial?", "konu"],   // vpux33 inceleme 3: konu işareti (tutorial) + iyeliksiz demo → konu (zayıf "or…?" yine kazanmaz)
  ["Which launch video for our app or website?", "bicim_disi"],
  ["SMS kampanyamızı duyuran video", "bicim_disi"],
  ["12 farklı ürün özelliğini anlatan video", "bicim_disi"],
  ["Part 2 of our brand story", "bicim_disi"],
  ["A conversation-style explainer about our new features", "bicim_disi"],
  ["Sohbet botumuzun tanıtım videosu", "bicim_disi"],
  ["Kediler mi köpekler mi daha iyi?", "ikili_sec"],
  ["Mumlarımızın yeni koleksiyon lansmanı", "bicim_disi"],
];

test("vpux27 niyetIpucu: 20 TR + 20 EN istemde doğru biçim ≥ 18/20 (biçim, biçim dışı, öneri yok) + yanlış pozitif listesi tam; yanıt biçimi { bicim, neden } | { bicim_disi, neden }", () => {
  for (const [dil, L] of [["tr", NIYET_TR], ["en", NIYET_EN]]) {
    assert.equal(L.length, 20, dil);
    // vpux33: konu biçimi yerel süzgeçte (YOL vpux3 §1 vpux33-2); tabloda her sonuç türü, konu dahil
    for (const b of [...P.BICIMLER.map(x => x.id), "bicim_disi", null]) assert.ok(L.some(x => x[1] === b), "her sonuç türü tabloda " + dil + " " + b);
    const yanlis = L.filter(([s, b]) => niyetSonuc(s) !== b).map(([s, b]) => `${s} → ${niyetSonuc(s)} (beklenen ${b})`);
    assert.ok(L.length - yanlis.length >= 18, dil + " doğru " + (L.length - yanlis.length) + "/20: " + yanlis.join(" | "));
  }
  const yp = NIYET_YANLIS_POZITIF.filter(([s, b]) => niyetSonuc(s) !== b).map(([s, b]) => `${s} → ${niyetSonuc(s)} (beklenen ${b})`);
  assert.deepEqual(yp, [], "yanlış pozitif listesi (inceleme 1)");
  assert.deepEqual(P.niyetIpucu("Müşteriyle WhatsApp yazışması"), { bicim: "sohbet", neden: "sohbet", guclu: false, celiski: false }, "vpux33: çıplak 'whatsapp' + 'yazışma' zayıf");
  assert.deepEqual(P.niyetIpucu("Müşteriyle destek arasında WhatsApp mesajlaşması"), { bicim: "sohbet", neden: "sohbet", guclu: true, celiski: false });
  assert.deepEqual(P.niyetIpucu("Yeni ürünümüzün tanıtım videosu"), { bicim_disi: true, neden: "anlatim" });
});

test("vpux27 niyetIpucu: büyük harf / Türkçe harf / aksan farkı sonucu değiştirmez; boş, kısa ve bozuk girdi null; biçimin açık işareti biçim dışından önce gelir", () => {
  assert.equal(niyetSonuc("BURÇLAR PAZARTESİ SABAHI"), "burc_izgara");
  assert.equal(niyetSonuc("İLK NE GÖRDÜN?"), "ilk_ne_gordun");
  assert.equal(niyetSonuc("ilk ne gordun"), "ilk_ne_gordun", "Türkçe harfsiz yazım");
  assert.equal(niyetSonuc("Müşteri yazışması"), niyetSonuc("Musteri yazismasi"));
  for (const x of [null, undefined, "", "   ", "ab", "!!", 42, {}, []]) assert.equal(P.niyetIpucu(x), null, String(x));
  assert.equal(niyetSonuc("Ürün tanıtımı ama WhatsApp yazışması gibi"), "bicim_disi", "vpux33: zayıf işaret (whatsapp, çıplak yazışma) biçim dışını ezmez");
  assert.equal(niyetSonuc("Ürün tanıtımı ama komik bir yazışma ekranı gibi"), "sohbet", "güçlü biçim işareti biçim dışından önce");
  assert.equal(niyetSonuc("Bir kart seç, cevap sonraki videoda"), "test", "cevap sonraki videoda → test (ikili seçten önce)");
  assert.equal(niyetSonuc("Bir mum seç"), "test");
  assert.equal(niyetSonuc("Annem için hediye fikri: pick a gift for your mum"), "ikili_sec", "İngilizce 'mum' (anne) mum seç testi sayılmaz");
});

test("vpux27 niyetIpucu tablosu: her BICIMLER biçiminin kuralı var, tablo biçim dışı kimlik taşımaz; dondurulmuş, ağ/LLM yok", () => {
  const ids = P.BICIMLER.map(b => b.id).filter(b => b !== "konu");   // vpux33: konu oyun tablosunda değil, kendi listesi (NIYET_KONU)
  assert.deepEqual([...new Set(P.NIYET.map(k => k.bicim))].sort(), [...ids].sort(), "yeni biçim eklenince süzgeç satırı da açılır (YOL §2-2)");
  assert.equal(P.NIYET.some(k => k.bicim === "konu"), false, "konu oyun işaret tablosunda yok (sıra: güçlü oyun → biçim dışı → konu → zayıf)");
  assert.ok(P.NIYET_KONU instanceof RegExp && !P.NIYET_KONU.global && P.NIYET_DISI instanceof RegExp && !P.NIYET_DISI.global, "konu ve biçim dışı RegExp, g bayrağısız");
  assert.ok(Object.isFrozen(P.NIYET) && P.NIYET.every(k => Object.isFrozen(k) && k.re instanceof RegExp && !k.re.global), "dondurulmuş, g bayrağısız (lastIndex yok)");
  assert.ok(P.NIYET.every(k => k.zayif === null || (k.zayif instanceof RegExp && !k.zayif.global)), "zayıf işaret listesi: RegExp ya da null, g bayrağısız");
  assert.equal(niyetSonuc("Yeni ürün tanıtımı: kahve mi çay mı?"), "bicim_disi", "zayıf işaret (mi … mi) biçim dışından sonra");
  assert.equal(niyetSonuc("WhatsApp yazışmasıyla ürün tanıtımı"), "bicim_disi", "vpux33: zayıf işaret biçim dışından sonra");
  assert.deepEqual(P.niyetIpucu("Ürün tanıtımı: patronla çalışan arasında komik bir sohbet ekranı"), { bicim: "sohbet", neden: "sohbet", guclu: true, celiski: true }, "güçlü işaret biçim dışından önce (çelişki işaretli)");
  const blok = KAYNAK_METIN.slice(KAYNAK_METIN.indexOf("vpux27 (N1.3/N3.3)"), KAYNAK_METIN.indexOf("function niyetIpucu"));
  assert.ok(blok.length > 0 && !/fetch|XMLHttpRequest|sendBeacon/.test(blok), "süzgeç ağ isteği yapmaz");
});

/* ---------- vpux33 (YOL vpux3 §1 vpux33-2): süzgeç konuyu tanır, oyun işaretleri sunucu bekçisinin birebir kopyası, biçim dışı dar ---------- */
const NIYET_33 = [
  ["Day trader bir günde nasıl işlemler almalıdır?", "konu", "D1 gerçek istem"],
  ["day trader'ın gününü değiştirecek şeyler", "konu", "Berkay ifadesi"],
  ["Ürün demomuz için kısa bir video", "bicim_disi", "kendi ürün demosu (vpux33 öncesi kutu çıkmıyordu)"],
  ["Our product tour in 30 seconds", "bicim_disi", "ürün turu"],
  ["Yeni webinarımızı duyuran video", "bicim_disi", "webinar duyurusu"],
  ["1–6 arası bir fincan seç", "ikili_sec", "1–N arası güçlü"],
  ["LinkedIn DM stratejisi", "konu", "dm zayıf, strateji konu"],
  ["LinkedIn'de DM ile müşteri bulmanın 5 yolu", "konu", "sayı + yol"],
  ["How to choose your CRM", "konu", "choose your zayıf, how to konu"],
  ["How to set up your account, step by step", "konu", "eğitim anlatımı konuya geçti"],
  ["Google Ads kampanyasında en sık yapılan 5 hata", "konu", "kampanya kelimesi tek başına biçim dışı değil"],
  ["Remote teams: 4 meeting habits that save hours", "konu", "habits"],
  ["Soğuk e-postada en sık 3 hata", "konu", "vpux33 Dene çipi"],
  ["Satış ekibinin pazartesi hataları", "konu", "vpux33 Dene çipi"],
  ["Uygulamamız nasıl kullanılır, adım adım anlat", "bicim_disi", "kendi uygulaması (iyelik) tanıtım sayılır"],
  // vpux33 inceleme 3: biçim dışı kökü + konu işareti → konu; yalnız iyelikli ürün işareti (NIYET_URUN) biçim dışında kalır
  ["Duyuru e-postalarında 3 hata", "konu", "duyuru + hata"],
  ["Lansmanda yapılan 3 hata", "konu", "lansman + hata"],
  ["Tanıtım videolarında en sık yapılan 5 hata", "konu", "tanıtım + hata"],
  ["Marka hikayesi nasıl yazılır? 5 adım", "konu", "marka hikayesi + nasıl"],
  ["Ürün demosunda en sık yapılan 3 hata", "konu", "iyeliksiz ürün demosu + hata"],
  ["Webinarımıza katılım için 3 ipucu", "konu", "webinarımız + ipucu"],
  ["Google Ads kampanyamızda yaptığımız 5 hata", "konu", "kampanyamız + hata"],
  ["Announcement emails: 3 mistakes", "konu", "EN eşi"],
  ["5 mistakes in product launch videos", "konu", "product launch + mistakes"],
  ["Brand story: 5 steps", "konu", "brand story + steps"],
  ["Ürünümüzün 5 özelliği", "bicim_disi", "iyelikli ürün + konu işareti: biçim dışı kalır"],
  ["Our app: 5 tips for faster onboarding", "bicim_disi", "our app + tips"],
  ["Mumlarımızın yeni koleksiyon lansmanı", "bicim_disi", "konu işaretsiz lansman"],
];
test("vpux33 niyetIpucu tablosu: day trader → konu; 'ürün demomuz' → biçim dışı; '1–6 arası fincan' → ikili seç; 'LinkedIn DM stratejisi' → konu; konu ve zayıf oyun önerisi guclu:false", () => {
  const yanlis = NIYET_33.filter(([s, b]) => niyetSonuc(s) !== b).map(([s, b, n]) => `${s} → ${niyetSonuc(s)} (beklenen ${b}; ${n})`);
  assert.deepEqual(yanlis, []);
  assert.deepEqual(P.niyetIpucu("LinkedIn DM stratejisi"), { bicim: "konu", neden: "konu", guclu: false, celiski: false });
  assert.deepEqual(P.niyetIpucu("1–6 arası bir fincan seç"), { bicim: "ikili_sec", neden: "ikili_sec", guclu: true, celiski: false });
  assert.deepEqual(P.niyetIpucu("Excel mi Notion mı? Küçük ekipler için"), { bicim: "ikili_sec", neden: "ikili_sec", guclu: false, celiski: false }, "mi … mi zayıf: Otomatik'te söz verilmez");
  assert.deepEqual(P.niyetIpucu("Yeni CRM ürünümüzün tanıtımı, 1-6 arası bir kart seç"), { bicim: "ikili_sec", neden: "ikili_sec", guclu: true, celiski: true }, "güçlü oyun + biçim dışı = çelişki");
  assert.deepEqual(P.niyetIpucu("Bir kart seç, cevabı bir sonraki videoda vereceğiz"), { bicim: "test", neden: "test", guclu: true, celiski: false }, "kapsanan biçim (ikili seç) çelişki sayılmaz");
  // sıra: güçlü oyun → biçim dışı → konu → zayıf oyun
  assert.equal(niyetSonuc("Ürün demomuzda en sık yapılan 3 hata"), "bicim_disi", "biçim dışı konudan önce");
  assert.equal(niyetSonuc("Müşteri DM'lerine yanıt verirken 3 hata"), "konu", "konu zayıf oyundan önce");
  assert.equal(niyetSonuc("Burçlara göre satış taktikleri"), "burc_izgara", "güçlü oyun konudan önce");
  // inceleme 1: zayıf sohbet işareti söz vermez (guclu:false; arayüz Otomatik'te "Önerimiz: Sohbet" yazmaz)
  for (const s of ["LinkedIn DM ile müşteri bulmak", "Finding clients through LinkedIn DMs", "WhatsApp Business ile müşteri hizmeti", "Müşteriyle sohbet"])
    assert.equal(P.niyetIpucu(s).guclu, false, s);
});

test("vpux33 inceleme 2: güçlü oyun işaretinin çelişkisi sunucunun listesiyle (NIYET_CELISKI = OTO_DISI); istemci celiski ile sunucunun 'konu başa' kararı aynı", async () => {
  const S = await import("./aivideo-pro-oto.js");
  const L = ["Kampanya fikri: 1–6 arası bir kutu seç, her kutuya bir indirim", "How to: pick a card from 1 to 6", "Adım adım: bir kart seç, her karta bir ipucu",
    "Ürünümüzü tanıtan komik bir yazışma ekranı", "1–6 arası bir fincan seç", "Müşteriyle destek arasında WhatsApp mesajlaşması", "Bir kart seç, cevabı bir sonraki videoda vereceğiz",
    "Pick a cup from 1 to 6: what kind of office type are you this week?", "Yeni CRM ürünümüzün tanıtımı, 1-6 arası bir kart seç", "Burçlara göre satış taktikleri"];
  for (const s of L) {
    const ip = P.niyetIpucu(s), l = S.proOtoIzinliIstem({ acik: true, oto_beta: true }, 30, s);
    assert.equal(ip.guclu, true, s);
    assert.equal(ip.celiski, l[0] === "konu", s + " → " + l.join(","));
  }
  for (const s of L.slice(0, 4)) assert.equal(P.niyetIpucu(s).celiski, true, "çelişki: " + s);
});

test("vpux33 parite (kaynak düzeyi): istemci NIYET satırları sunucu OTO_ISARET ile aynı sırada, aynı kapsar, güçlü ve zayıf desenleri birebir; biçim dışı listesi sunucu OTO_DISI'nin alt kümesi değil, dar küme (eğitim/how to/adım adım yok)", async () => {
  const S = await import("./aivideo-pro-oto.js");
  assert.deepEqual(P.NIYET.map(k => k.bicim), S.OTO_ISARET.map(k => k.bicim), "aynı biçim sırası");
  P.NIYET.forEach((k, i) => {
    const o = S.OTO_ISARET[i];
    assert.deepEqual([...k.kapsar], [...o.kapsar], k.bicim + " kapsar");
    assert.equal(k.re.source, o.guclu.source, k.bicim + " güçlü desen birebir");
    assert.equal(k.zayif && k.zayif.source, o.zayif.source, k.bicim + " zayıf desen birebir");
  });
  for (const s of ["eğitim videosu", "how to set up", "adım adım anlat", "tutorial for beginners", "step-by-step guide", "5 features every CRM needs"])
    assert.equal(P.NIYET_DISI.test(P.niyetMetni ? P.niyetMetni(s) : s.toLowerCase()), false, "biçim dışı değil: " + s);
  for (const s of ["urun demosu", "lansman", "urun turu", "marka filmi", "duyuru", "kampanyamiz", "webinarimiz", "product demo", "brand film", "our webinar"])
    assert.ok(P.NIYET_DISI.test(s), "biçim dışı: " + s);
  assert.equal(P.NIYET_CELISKI.source, S.OTO_DISI.source, "çelişki listesi sunucu OTO_DISI'nin birebir kopyası (inceleme 2)");
  assert.ok(P.NIYET_URUN instanceof RegExp && !P.NIYET_URUN.global && !P.NIYET_CELISKI.global);
  for (const s of ["urun ozellikleri", "demomuz", "urunumuz", "uygulamamiz", "our app", "our new product", "demo of our"]) assert.ok(P.NIYET_URUN.test(s) && P.NIYET_DISI.test(s), "iyelikli ürün: " + s);
});

test("vpux29 Y5: gorulmeyen — temas sayfasının 12 anına düşmeyen sahne sayısı (sahnelerDenetle gibi süre normalize); 18×1,5 sn → 6, 14×2 sn → 2, 4 sahne → 0", () => {
  assert.equal(typeof P.gorulmeyen, "function");
  assert.equal(P.gorulmeyen(Array(18).fill(1.5)), 6, "18 sahneli İkili seç: 6 sahne eleştirmene hiç gösterilmez");
  assert.equal(P.gorulmeyen(Array(14).fill(2)), 2, "14 sahneli burç ızgarası");
  assert.equal(P.gorulmeyen([4, 5, 5, 4]), 0);
  assert.equal(P.gorulmeyen(Array(12).fill(2)), 0, "12 sahne eşit: her biri bir an");
  assert.equal(P.gorulmeyen([]), 0);
  assert.equal(P.gorulmeyen([-1, 500, "x", 4]), 0, "geçersiz/120 üstü süre 4 sn sayılır (sunucudaki ölçümle aynı)");
  // her sahne en az bir ana düşüyorsa 0; sayı zamanlar()'ın örneklemesinden türetilir (aynı kaynak)
  const L = Array(18).fill(1.5), Z = P.zamanlar(L), gor = new Set(Z.map(z => z.sahne));
  assert.equal(P.gorulmeyen(L), L.length - gor.size);
  assert.ok(/gorulmeyen/.test(KAYNAK_METIN.slice(0, KAYNAK_METIN.indexOf("(function"))) || KAYNAK_METIN.includes("zamanlar, gorulmeyen"), "dışa açık");
});

// ---------------------------------------------------------------- vpux42: yerel yapı süzgeci (yapiIpucu) — sunucu yapiIsaret paritesi ----------------------------------------------------------------
// aivideo-pro-vpux41.test.mjs derleminin birebir kopyası (sunucu testi ile aynı istemler; istemci yalnız ipucu verir, karar sunucuda)
const DERLEM41 = [
  ["Day traderın bir günü", "gun_akisi"], ["Bir emlak danışmanının bir günü", "gun_akisi"], ["A day in the life of a SaaS account executive", "gun_akisi"],
  ["Muhasebecinin sabahtan akşama mesaisi", "gun_akisi"], ["My morning routine as a startup founder", "perde_arkasi"],
  ["Bir KOBİ'nin dijitalleşme hikâyesi", "hikaye"], ["How we grew from 0 to 100 customers", "hikaye"],
  ["CRM kullanmadan önce ve sonra satış ekibi", "once_sonra"], ["Before and after: onboarding emails", "once_sonra"],
  ["LinkedIn şirket sayfası nasıl kurulur", "adim"], ["Step-by-step guide to setting up a sales pipeline", "adim"],
  ["Excel mi CRM mi?", "karsilastirma"], ["Spreadsheet vs CRM for small sales teams", "karsilastirma"],
  ["Soğuk arama hakkındaki 5 efsane", "mit_gercek"], ["Cold email myths", "mit_gercek"],
  ["POV: ilk müşteri toplantısına giren yeni SDR", "pov"], ["Through the eyes of a support agent", "pov"],
  ["Bir ajansın perde arkası: kampanya nasıl hazırlanır", "perde_arkasi"], ["Behind the scenes of a product launch", "perde_arkasi"],
  ["Satış ekiplerinin pazartesi sabahı yaptığı 4 hata", "liste"], ["10 tips for better LinkedIn posts", "liste"],
  // yanlış pozitif tuzakları (22–27)
  ["Günlük satış raporu nasıl hazırlanır", "adim"], ["Gün içinde 5 dakikalık mola", null], ["24 saatte teslimat", null],
  ["Day trading için risk yönetimi", null], ["Günümüzde B2B pazarlama", null], ["Bir gün müşteri aradı", null],
];
// vpux41 inceleme (doğruluk Y2, sadakat Y1–Y2): sıfatlı "günü", deyim, rutin işler, tavsiye sorusu ve evet/hayır sorusu yapı açmaz; açık sayılı liste
// gün akışı ve perde arkası işaretini ezer; "sabah/akşam rutini", "bir sabahı/haftası" perde arkasıdır (6 saat şartı yok); sık biçimler tanınır.
const DERLEM41_INCELEME = [
  ["Haftanın en yoğun günü için 5 ipucu", "liste"], ["Müşterinin günü kurtaran 3 cümle", null], ["Günlük rutin işleri otomatikleştirmenin 5 yolu", "liste"],
  ["Sabah rutini olmayan satışçıların 3 hatası", "liste"], ["Muhasebe ekibinin günlük rutin işleri için CRM", null], ["Daily routine tasks you should automate", null],
  ["How to automate your daily routine reports", "adim"], ["Bütün günü toplantıda geçiren yöneticiler", null], ["Black Friday: e-ticaretin en yoğun günü", null],
  ["Sezonun en uzun günü", null], ["Kampanyanın altın günü", null], ["Ben bir pazarlamacı olarak nereden başlamalıyım", null],
  ["Ben bir satışçı olarak ne yapmalıyım", null], ["LinkedIn reklamı işe yarar mı yoksa para kaybı mı", null], ["Doğru mu yanlış mı bilmiyorum ama CRM şart mı", null],
  ["Day trader olarak bir gün", "gun_akisi"], ["Ofiste bir gün", "gun_akisi"], ["Bir pazarlama ajansında 1 gün", "gun_akisi"], ["Yeni bir çalışanın ilk günü", "gun_akisi"],
  ["Bir CFO'nun pazartesisi", "gun_akisi"], ["Kurucu olarak 24 saatim", "gun_akisi"], ["Günlük rutinim", "gun_akisi"], ["My daily routine as a CFO", "gun_akisi"],
  ["Bir yazılımcının sabahı", "perde_arkasi"], ["Bir satış müdürünün haftası", "perde_arkasi"], ["Muhasebeci olmak: bir haftam", "perde_arkasi"],
  ["Bir girişimcinin sabah rutini", "perde_arkasi"], ["Akşam rutinim", "perde_arkasi"],
  ["Bir startup nasıl büyüdü", "hikaye"], ["Kendi gözümden satış", "pov"], ["Ben bir satış temsilcisi olarak", "pov"], ["Excel mi yoksa CRM mi", "karsilastirma"],
  ["Toplantıda bir gün müşteri itiraz etti", null], ["İlk günden sonuç alan 3 taktik", "liste"],
];

test("vpux42 yapiIpucu: sunucu yapiIsaret ile aynı derlemde aynı sonuç (yapı, güçlü liste, çelişki); düzenli ifade kaynakları ve öncelik sırası birebir; DARALT_YAPI = sunucu an düzenli yapıları − pov; hiç fırlatmaz", async () => {
  const { yapiIsaret, YAPI_ISARET, YAPI_SIRA } = await import("./aivideo-pro-yapi.js");
  const { YAPI_KURAL, PRO_YAPI } = await import("./aivideo-pro-sema.js");
  assert.deepEqual([...P.YAPI_SIRA], [...YAPI_SIRA], "öncelik sırası");
  assert.deepEqual(P.YAPI_ISARET.map(k => [k.yapi, k.re.source, k.re.flags]), YAPI_ISARET.map(k => [k.yapi, k.re.source, k.re.flags]), "düzenli ifadeler birebir");
  const ek = ["", "   ", "Kahve mi çay mı?", "LinkedIn DM stratejisi: müşteri bulmanın 5 yolu", "Ürün demomuz için kısa bir video", "Bir KOBİ'nin hikâyesi, önce ve sonra",
    "POV: bir günüm", "Day trader'ın bir günü", "BİR MUHASEBECİNİN BİR GÜNÜ", "İlk ne gördün? Yorumlara yaz", "x".repeat(5000) + " bir günü"];
  for (const istem of [...DERLEM41, ...DERLEM41_INCELEME].map(x => x[0]).concat(ek)) {
    const s = yapiIsaret(istem), c = P.yapiIpucu(istem);
    assert.deepEqual({ yapi: c.yapi, guclu: [...c.guclu], celiski: c.celiski }, { yapi: s.yapi, guclu: [...s.guclu], celiski: s.celiski }, istem.slice(0, 80));
  }
  for (const [istem, beklenen] of [...DERLEM41, ...DERLEM41_INCELEME]) assert.equal(P.yapiIpucu(istem).yapi, beklenen, istem);
  assert.deepEqual([...P.DARALT_YAPI].sort(), PRO_YAPI.filter(y => YAPI_KURAL[y].duzen === "an" && y !== "pov").sort(), "an yapıları (pov sohbete de uyar: öneri açmaz)");
  assert.equal(P.AN_YAPI, undefined, "inceleme 5: çekirdekte ad daraltmaya özgü (sürücünün AN_YAPI'si pov'u da içerir)");
  for (const x of [null, undefined, 7, {}, [], "\u0000"]) assert.deepEqual(P.yapiIpucu(x).yapi, null, String(x));
  assert.deepEqual(P.niyetIpucu("Day traderın bir günü"), null, "niyetIpucu değişmedi");
  assert.ok(Object.isFrozen(P.YAPI_ISARET) && Object.isFrozen(P.DARALT_YAPI) && Object.isFrozen(P.YAPI_SIRA));
});

test("vpux42 inceleme 1 otoYapiKonu: sunucu otoYapiDaralt(proOtoIzinliIstem(pro, süre, istem), yapiSec(...)) ile aynı derlemde aynı karar (daraltma oldu mu); sohbet işareti (güçlü/zayıf) daraltmayı bozmaz, güçlü oyun işareti bozar; izin listesi dışındaki oyun işareti daraltmayı bozmaz; hiç fırlatmaz", async () => {
  const { proOtoIzinliIstem } = await import("./aivideo-pro-oto.js");
  const { registerHooks } = await import("node:module");
  registerHooks({ resolve(spec, ctx, next) {   // sunucu modülü cloudflare:* içe aktarır; yalnız saf otoYapiDaralt kullanılır (ağ yok)
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  } });
  await import("./generate.js");   // modül çizgesi giriş sırasıyla (aivideo-pro.js doğrudan ilk yüklenirse döngüde rezervTahmin henüz yok)
  const { otoYapiDaralt } = await import("./aivideo-pro.js");
  const { yapiSec } = await import("./aivideo-pro-yapi.js");
  const { proOtoIzinli } = await import("./aivideo-pro-sema.js");
  const ek = ["Mesajlaşma ekranında bir stajyerin ilk günü", "A day in the life of a recruiter, told as a chat screen",
    "Bir müşteri temsilcisinin bir günü, WhatsApp yazışması olarak", "A day in the life of a recruiter, told through texting",
    "Bir girişimcinin bir günü: ilk ne gördün?", "Burcuna göre bir satışçının bir günü", "Bir kart seç: bir CFO'nun bir günü",
    "POV: mesajlaşma ekranında ilk müşteri", "Ürün lansmanında bir günüm", "Bir KOBİ'nin hikâyesi, önce ve sonra", "Before and after: our CRM cleanup chat screen",
    "Behind the scenes of a product launch", "Bir girişimcinin sabah rutini, mum seç", "x".repeat(5000) + " bir günü chat screen", "", "Kahve mi çay mı?"];
  const pros = [[null, 30], [null, 15], [{ oto_beta: ["burc_izgara", "ilk_ne_gordun", "test"] }, 30], [{ oto_beta: ["burc_izgara", "ilk_ne_gordun", "test"] }, 60]];
  let daralan = 0;
  for (const istem of [...DERLEM41, ...DERLEM41_INCELEME].map(x => x[0]).concat(ek)) {
    for (const [pro, sn] of pros) {
      const izinli = proOtoIzinliIstem(pro, sn, istem), sonuc = otoYapiDaralt(izinli, yapiSec({ istem, bicim: "oto" }));
      const sunucu = sonuc !== izinli, c = P.otoYapiKonu(istem, proOtoIzinli(pro, sn));
      assert.equal(!!c, sunucu, istem.slice(0, 80) + " " + JSON.stringify(pro) + " " + sn);
      if (c) { assert.deepEqual(sonuc, ["konu"]); assert.equal(c, yapiSec({ istem, bicim: "oto" })); daralan++; }
    }
  }
  assert.ok(daralan >= 20, "derlemde daralan örnek var: " + daralan);
  assert.equal(P.otoYapiKonu("Mesajlaşma ekranında bir stajyerin ilk günü"), "gun_akisi", "izin verilmezse bütün biçimler");
  for (const x of [null, undefined, 7, {}, [], "\u0000"]) assert.equal(P.otoYapiKonu(x), "", String(x));
});
