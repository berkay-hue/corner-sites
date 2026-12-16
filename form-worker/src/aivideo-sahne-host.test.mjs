// node --test src/aivideo-sahne-host.test.mjs — F11 özel sahne host modülü (sites/app.socialmediacorner.co/assets/aivideo-sahne-host.js):
// sahte saat + sahte pencere/belge/iframe + sahte ImageBitmap ile: iframe öznitelikleri (sandbox allow-scripts, allow=""), mesaj
// süzgeci (kaynak, köken "null", v, tür, n, id, bitmap türü/ölçüsü), bekçi (ilk nabız 5 sn, hazir 5 sn, nabız 3 sn, kare 2 sn),
// en çok 2 yeniden kurulum, 3 çalışma hatası → yedek, LRU + piksel bütçesi + bitmap kapatma, ozelKaynak, motoraBagla, şema süzgeci.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = "../../sites/app.socialmediacorner.co/assets/aivideo-sahne-host.js";
const H = req(YOL);
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const KAYNAK = readFileSync(new URL(YOL, import.meta.url), "utf8");

class Bmp { constructor(w, h) { this.width = w; this.height = h; this.kapali = false; } close() { this.kapali = true; } }
const bosalt = () => new Promise(r => setImmediate(r));

/* sahte ortam: saat, pencere (message dinleyicisi), belge (iframe), her iframe'in contentWindow'u gönderilen mesajları kaydeder */
function ortam(opt = {}) {
  let simdi = 0, sira = 0;
  const zamanlar = new Map();
  const zaman = {
    kur(f, ms) { const id = ++sira; zamanlar.set(id, { f, t: simdi + ms }); return id; },
    sil(id) { zamanlar.delete(id); },
  };
  async function ilerle(ms) {
    const hedef = simdi + ms;
    for (;;) {
      let en = null;
      for (const [id, z] of zamanlar) if (z.t <= hedef && (!en || z.t < en[1].t || (z.t === en[1].t && id < en[0]))) en = [id, z];
      if (!en) break;
      zamanlar.delete(en[0]); simdi = en[1].t; en[1].f();
      await bosalt();
    }
    simdi = hedef;
    await bosalt();
  }
  const dinleyiciler = new Set();
  const pencere = {
    addEventListener(t, f) { if (t === "message") dinleyiciler.add(f); },
    removeEventListener(t, f) { if (t === "message") dinleyiciler.delete(f); },
  };
  const iframeler = [];
  const body = {
    cocuk: new Set(),
    appendChild(el) { el.parentNode = body; body.cocuk.add(el); },
    removeChild(el) { body.cocuk.delete(el); el.parentNode = null; },
  };
  const belge = {
    hidden: false, body,
    createElement(ad) {
      assert.equal(ad, "iframe");
      const giden = [];
      const el = {
        attrs: {}, className: "", parentNode: null, giden, olay: {},
        setAttribute(k, v) { this.attrs[k] = String(v); },
        addEventListener(t, f) { (this.olay[t] = this.olay[t] || []).push(f); },
        tetikle(t) { for (const f of this.olay[t] || []) f({ type: t }); },
        contentWindow: { postMessage(m, hedef) { giden.push({ m: structuredClone(m), hedef }); } },
      };
      iframeler.push(el);
      return el;
    },
  };
  const motor = opt.motor || null;
  const host = H.olustur({ pencere, belge, zaman, ImageBitmap: Bmp, motor: () => motor });
  const son = () => iframeler[iframeler.length - 1];
  /* kabuktan mesaj: varsayılan kaynak = son iframe'in contentWindow'u, köken "null" */
  async function mesaj(data, o = {}) {
    const ev = { data, source: "source" in o ? o.source : son().contentWindow, origin: "origin" in o ? o.origin : "null" };
    for (const f of [...dinleyiciler]) f(ev);
    await bosalt();
  }
  const giden = (tur, el = son()) => el.giden.filter(x => x.m.tur === tur).map(x => x.m);
  return { host, zaman, ilerle, pencere, belge, iframeler, son, mesaj, giden, dinleyiciler, bekleyenZaman: () => zamanlar.size };
}

const PROJE = { w: 1080, h: 1920, fps: 30, tohum: 7, palet: { bg: "#101010", fg: "#FFFFFF", kotu: "red" }, dil: "tr" };
const sahne = (id, kod = "kayit(function(){})") => ({ id, sure: 3, veri: { baslik: "B" }, kod });

/* hazır kurulum: ac → nabız → yukle → hazir(ok) */
async function hazir(E, ids = ["s0"]) {
  const a = E.host.ac({ proje: PROJE });
  await bosalt();
  await E.mesaj({ v: 1, tur: "nabiz", t: 0 });
  await a;
  const y = E.host.yukle(ids.map(id => sahne(id)));
  await bosalt();
  await E.mesaj({ v: 1, tur: "hazir", sahneler: ids.map(id => ({ id, ok: true })) });
  return y;
}
/* kabuk tarafı: son kare isteğine yanıt */
async function kareYanit(E, ek = {}, el) {
  const k = E.giden("kare", el).at(-1);
  await E.mesaj(Object.assign({ v: 1, tur: "kare", n: k.n, id: k.id }, "bmp" in ek || "hata" in ek ? {} : { bmp: new Bmp(k.w, k.h) }, ek), el ? { source: el.contentWindow } : {});
  return k;
}

test("iframe: sandbox yalnız allow-scripts, allow boş, no-referrer, kaynak sabit; kod DOM'a hiç yazılmaz", async () => {
  const E = ortam();
  await hazir(E);
  const el = E.son();
  assert.equal(el.attrs.sandbox, "allow-scripts");
  assert.ok(!/allow-same-origin|allow-top|allow-popups|allow-forms|allow-modals/.test(el.attrs.sandbox));
  assert.equal(el.attrs.allow, "");
  assert.equal(el.attrs.referrerpolicy, "no-referrer");
  assert.equal(el.attrs.src, H.KAYNAK);
  assert.equal(H.KAYNAK, "https://smc-sahne.pages.dev/k1.html?v=1");
  assert.equal(el.className, "av-sahne-kabuk");
  assert.ok(!JSON.stringify(el.attrs).includes("kayit("));
  const y = E.giden("yukle");
  assert.equal(y.length, 1);
  assert.equal(y[0].v, 1);
  assert.equal(y[0].sahneler[0].kod, "kayit(function(){})");
  assert.deepEqual(y[0].proje.palet, { bg: "#101010", fg: "#ffffff" });
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|textContent\s*=|\beval\s*\(|new Function/.test(KAYNAK));
});

test("akış: yukle → hazir sonucu; kare → bitmap; aynı kare önbellekten (yeni mesaj yok); son kare", async () => {
  const E = ortam();
  const sonuc = await hazir(E);
  assert.deepEqual(sonuc, { s0: { ok: true } });
  assert.equal(E.host.durum("s0"), "hazir");
  const p = E.host.kare("s0", 0.5, 540, 960);
  await bosalt();
  const k = E.giden("kare").at(-1);
  assert.deepEqual({ id: k.id, t: k.t, w: k.w, h: k.h, v: k.v }, { id: "s0", t: 0.5, w: 540, h: 960, v: 1 });
  const b = new Bmp(540, 960);
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s0", bmp: b });
  assert.equal(await p, b);
  assert.equal(await E.host.kare("s0", 0.5, 540, 960), b);
  assert.equal(E.giden("kare").length, 1);
  assert.equal(E.host.son("s0"), b);
  // aynı anahtar iki kez istenirse tek istek
  const p1 = E.host.kare("s0", 1, 540, 960), p2 = E.host.kare("s0", 1, 540, 960);
  await bosalt();
  assert.equal(E.giden("kare").length, 2);
  await kareYanit(E);
  assert.equal(await p1, await p2);
  // geçersiz ölçü / zaman → istek yok
  assert.equal(await E.host.kare("s0", -1, 540, 960), null);
  assert.equal(await E.host.kare("s0", NaN, 540, 960), null);
  assert.equal(await E.host.kare("s0", 0, 8, 960), null);
  assert.equal(await E.host.kare("yok", 0, 540, 960), null);
  assert.equal(E.giden("kare").length, 2);
});

test("sahiplik (D): kare() bitmap'i host önbelleğinin; yönetim önizlemesi (smc-admin.js sahneOniz) onu kapatmaz", async () => {
  // host önbellekten aynı nesneyi döner: çağıran kapatırsa önbellek/son kare kapalı bitmap tutar (döngünün ikinci turunda boş kare)
  const E = ortam();
  await hazir(E);
  const p = E.host.kare("s0", 0.25, 540, 960);
  await bosalt();
  const b = new Bmp(540, 960);
  await E.mesaj({ v: 1, tur: "kare", n: E.giden("kare").at(-1).n, id: "s0", bmp: b });
  assert.equal(await p, b);
  assert.equal(await E.host.kare("s0", 0.25, 540, 960), b, "ikinci tur aynı nesne");
  assert.equal(b.kapali, false);
  const ADM = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/smc-admin.js", import.meta.url), "utf8");
  const bas = ADM.indexOf("function sahneOniz("), son = ADM.indexOf("function sahneKarar(", bas);
  assert.ok(bas > 0 && son > bas);
  const govde = ADM.slice(bas, son);
  assert.match(govde, /H\.kare\(/);
  assert.ok(!/\.close\s*\(/.test(govde), "sahneOniz host'un bitmap'ini kapatmamalı");
});

test("süzgeç: yanlış kaynak/köken/v/tür/n/id yok sayılır; sahte ya da yanlış ölçülü bitmap kapatılır ve kabul edilmez", async () => {
  const E = ortam();
  await hazir(E);
  const p = E.host.kare("s0", 0, 100, 200);
  await bosalt();
  const k = E.giden("kare").at(-1);
  const coz = { v: false };
  p.then(() => { coz.v = true; });
  const yabanci = new Bmp(100, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s0", bmp: yabanci }, { source: {} });
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s0", bmp: new Bmp(100, 200) }, { origin: "https://smc-sahne.pages.dev" });
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s0", bmp: new Bmp(100, 200) }, { origin: "https://app.socialmediacorner.co" });
  const v2 = new Bmp(100, 200);
  await E.mesaj({ v: 2, tur: "kare", n: k.n, id: "s0", bmp: v2 });
  await E.mesaj({ v: 1, tur: 5, n: k.n, id: "s0" });
  await E.mesaj("metin");
  await E.mesaj(null);
  const yanlisN = new Bmp(100, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k.n + 99, id: "s0", bmp: yanlisN });
  const yanlisId = new Bmp(100, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s1", bmp: yanlisId });
  await E.mesaj({ v: 1, tur: "kare", n: String(k.n), id: "s0", bmp: new Bmp(100, 200) });
  assert.equal(coz.v, false, "hiçbiri isteği çözmemeli");
  assert.ok(v2.kapali && yanlisN.kapali && yanlisId.kapali, "kabul edilmeyen gerçek bitmap kapatılır");
  // yanlış ölçü: kapatılır, istek null ile biter (son kare yok)
  const kucuk = new Bmp(99, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s0", bmp: kucuk });
  assert.equal(await p, null);
  assert.ok(kucuk.kapali);
  // ImageBitmap olmayan nesne bitmap sayılmaz
  const p2 = E.host.kare("s0", 1, 100, 200);
  await bosalt();
  await kareYanit(E, { bmp: { width: 100, height: 200, close() {} } });
  assert.equal(await p2, null);
  // nabız: t sayı değilse bekçi kurulmaz/canlı olmaz (yeni kabukta)
  const E2 = ortam();
  E2.host.ac({ proje: PROJE });
  await bosalt();
  await E2.mesaj({ v: 1, tur: "nabiz", t: "x" });
  assert.equal(E2.host._ic().canli, false);
  await E2.mesaj({ v: 1, tur: "nabiz", t: 1 }, { origin: "https://kotu.example" });
  assert.equal(E2.host._ic().canli, false);
  await E2.mesaj({ v: 1, tur: "nabiz", t: 1 });
  assert.equal(E2.host._ic().canli, true);
});

test("bekçi: ilk nabız 5 sn içinde gelmezse kabuk kaldırılır, sahneler yedek (kabuk)", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  const a = E.host.ac({ proje: PROJE });
  await E.ilerle(4999);
  assert.ok(E.host._ic().iframe);
  await E.ilerle(1);
  await a;
  assert.equal(E.host._ic().iframe, null);
  assert.equal(E.belge.body.cocuk.size, 0);
  const r = E.host.yukle([sahne("s0")]);
  // yukle yeni kabuk kurar; o da 5 sn sessiz kalırsa sahne yedek (kabuk)
  await E.ilerle(5000);
  assert.deepEqual(await r, { s0: { ok: false, hata: "kabuk" } });
  assert.deepEqual(yedekler, [{ id: "s0", neden: "kabuk" }]);
  assert.equal(E.host.durum("s0"), "yedek");
});

test("bekçi: hazir 5 sn içinde gelmezse sahne yedek (hazir); eksik sahne kayit_yok; hata kodu süzülür", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  const a = E.host.ac({ proje: PROJE });
  await bosalt();
  await E.mesaj({ v: 1, tur: "nabiz", t: 0 });
  await a;
  const y = E.host.yukle([sahne("s0")]);
  await bosalt();
  for (let i = 1; i <= 4; i++) { await E.ilerle(1000); await E.mesaj({ v: 1, tur: "nabiz", t: i }); }
  await E.ilerle(1000);
  assert.deepEqual(await y, { s0: { ok: false, hata: "hazir" } });
  assert.deepEqual(yedekler, [{ id: "s0", neden: "hazir" }]);

  const E2 = ortam();
  const a2 = E2.host.ac({ proje: PROJE });
  await bosalt();
  await E2.mesaj({ v: 1, tur: "nabiz", t: 0 });
  await a2;
  const y2 = E2.host.yukle([sahne("a"), sahne("b"), sahne("c")]);
  await bosalt();
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: false, hata: "yasak" }, { id: "b", ok: false, hata: "<script>" }, { id: "zz", ok: true }] });
  assert.deepEqual(await y2, { a: { ok: false, hata: "yasak" }, b: { ok: false, hata: "derleme" }, c: { ok: false, hata: "kayit_yok" } });
  // ikinci hazir mesajı yok sayılır
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "c", ok: true }] });
  assert.equal(E2.host.durum("c"), "yedek");
});

test("bekçi: nabız 3 sn kesilirse tüm sahneler yedek ve kabuk kalkar; gizli sekmede alarm yok", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  await E.ilerle(2999);
  assert.equal(E.host.durum("s0"), "hazir");
  await E.ilerle(1);
  assert.equal(E.host.durum("s0"), "yedek");
  assert.equal(E.host.durum("s1"), "yedek");
  assert.equal(E.host._ic().iframe, null);
  assert.equal(E.giden("kapat", E.iframeler[0]).length, 1);

  const G = ortam();
  await hazir(G);
  G.belge.hidden = true;
  await G.ilerle(9000);
  assert.equal(G.host.durum("s0"), "hazir");
  assert.ok(G.host._ic().iframe);
});

test("bekçi: kare 2 sn içinde gelmezse sahne yedek (zaman), kabuk yeniden kurulur, öteki sahne yeniden yüklenir ve bekleyen isteği yeniden gider", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["s0", "s1"]);
  const p0 = E.host.kare("s0", 0, 100, 200);
  const p1 = E.host.kare("s1", 0, 100, 200);
  await bosalt();
  await E.ilerle(1000); await E.mesaj({ v: 1, tur: "nabiz", t: 1 });
  await E.ilerle(1000);
  assert.equal(await p0, null);
  assert.deepEqual(yedekler, [{ id: "s0", neden: "zaman" }]);
  assert.equal(E.iframeler.length, 2, "yeni kabuk");
  assert.equal(E.host._ic().yeniden, 1);
  assert.ok(!E.belge.body.cocuk.has(E.iframeler[0]));
  // eski kabuktan gelen mesaj artık geçmez
  await E.mesaj({ v: 1, tur: "nabiz", t: 2 }, { source: E.iframeler[0].contentWindow });
  assert.equal(E.host._ic().canli, false);
  await E.mesaj({ v: 1, tur: "nabiz", t: 2 });
  const y = E.giden("yukle");
  assert.equal(y.length, 1);
  assert.deepEqual(y[0].sahneler.map(s => s.id), ["s1"]);
  await E.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "s1", ok: true }] });
  const k = E.giden("kare");
  assert.equal(k.length, 1);
  assert.equal(k[0].id, "s1");
  const b = new Bmp(100, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k[0].n, id: "s1", bmp: b });
  assert.equal(await p1, b);
  assert.equal(E.host.durum("s0"), "yedek");
  assert.equal(E.host.durum("s1"), "hazir");
});

test("yeniden kurulum sınırı: en çok 2; sonra her şey yedek ve kabuk yok (video şablonla çıkar)", async () => {
  const E = ortam();
  await hazir(E, ["a", "b", "c"]);
  for (const [i, id] of ["a", "b", "c"].entries()) {
    const p = E.host.kare(id, 0, 64, 64);
    await bosalt();
    await E.ilerle(2000);
    assert.equal(await p, null);
    assert.equal(E.host.durum(id), "yedek");
    if (i < 2) {
      await E.mesaj({ v: 1, tur: "nabiz", t: 0 });
      const kalan = ["a", "b", "c"].slice(i + 1);
      assert.deepEqual(E.giden("yukle").at(-1).sahneler.map(s => s.id), kalan);
      await E.mesaj({ v: 1, tur: "hazir", sahneler: kalan.map(id => ({ id, ok: true })) });
    }
  }
  assert.equal(E.host._ic().yeniden, 2);
  assert.equal(E.iframeler.length, 3);
  assert.equal(E.host._ic().iframe, null);
  assert.ok(H.YENIDEN_MAX === 2 && H.CALISMA_MAX === 3);
  assert.deepEqual({ ...H.SURE }, { ac: 5000, hazir: 5000, nabiz: 3000, kare: 2000 });
});

test("gezinme: kabuk çerçevesi ikinci kez yüklenirse (kendi kendine gezindi) kaldırılır, tüm sahneler yedek, yeniden kurulmaz", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["a", "b"]);
  const el = E.son();
  el.tetikle("load");                                     // ilk yükleme: olağan
  assert.equal(E.host._ic().iframe, el);
  const p = E.host.kare("a", 0, 64, 64);
  await bosalt();
  el.tetikle("load");                                     // ikinci yükleme: location= / meta refresh
  assert.equal(await p, null);
  assert.equal(E.host._ic().iframe, null);
  assert.equal(el.parentNode, null);
  assert.equal(E.iframeler.length, 1, "yeniden kurulmamalı");
  assert.deepEqual(yedekler, [{ id: "a", neden: "gezinme" }, { id: "b", neden: "gezinme" }]);
  assert.equal(E.host.durum("a"), "yedek");
  // gezinilen belgenin "null" kökenli mesajları artık hiçbir şey yapmaz
  await E.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: true }] }, { source: el.contentWindow });
  assert.equal(E.host.durum("a"), "yedek");
  // yeni yukle yeni çerçeve kurar; eski çerçevenin load olayı yenisini etkilemez
  const y = E.host.yukle([sahne("a")]);
  await bosalt();
  assert.equal(E.iframeler.length, 2);
  el.tetikle("load");
  E.son().tetikle("load");
  await E.mesaj({ v: 1, tur: "nabiz", t: 0 });
  await bosalt();
  await E.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: true }] });
  assert.deepEqual(await y, { a: { ok: true } });
  assert.equal(E.host.durum("a"), "hazir");
});

test("çalışma hatası: tek hata son iyi kareyi verir; üst üste 3 → yedek (calisma); kayit_yok → hemen yedek", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["s0", "s1"]);
  const p = E.host.kare("s0", 0, 100, 200);
  await bosalt();
  await kareYanit(E);
  const iyi = await p;
  for (let i = 1; i <= 3; i++) {
    const q = E.host.kare("s0", i, 100, 200);
    await bosalt();
    await kareYanit(E, { hata: "calisma" });
    const r = await q;
    if (i < 3) { assert.equal(r, iyi); assert.equal(E.host.durum("s0"), "hazir"); }
    else { assert.equal(r, null); assert.equal(E.host.durum("s0"), "yedek"); }
  }
  assert.deepEqual(yedekler, [{ id: "s0", neden: "calisma" }]);
  // başarı sayacı sıfırlar
  const q1 = E.host.kare("s1", 0, 64, 64); await bosalt(); await kareYanit(E, { hata: "calisma" }); await q1;
  const q2 = E.host.kare("s1", 1, 64, 64); await bosalt(); await kareYanit(E, { hata: "calisma" }); await q2;
  const q3 = E.host.kare("s1", 2, 64, 64); await bosalt(); await kareYanit(E); await q3;
  const q4 = E.host.kare("s1", 3, 64, 64); await bosalt(); await kareYanit(E, { hata: "calisma" }); await q4;
  assert.equal(E.host.durum("s1"), "hazir");
  const q5 = E.host.kare("s1", 4, 64, 64); await bosalt(); await kareYanit(E, { hata: "kayit_yok" });
  assert.notEqual(await q5, undefined);
  assert.equal(E.host.durum("s1"), "yedek");
  // yedek sahneye istek gitmez
  const n = E.giden("kare").length;
  assert.equal(await E.host.kare("s1", 9, 64, 64), null);
  assert.equal(E.giden("kare").length, n);
});

test("önbellek: LRU 90; çıkarılan bitmap kapatılır (son kare hariç); piksel bütçesi 48 MP; bekleyen en çok 8", async () => {
  const E = ortam();
  await hazir(E);
  const bmplar = [];
  for (let i = 0; i < 91; i++) {
    const p = E.host.kare("s0", i, 16, 16);
    await bosalt();
    await kareYanit(E);
    bmplar.push(await p);
  }
  assert.equal(E.host._ic().onbellek, 90);
  assert.equal(bmplar[0].kapali, true, "en eski çıkarıldı ve kapatıldı");
  assert.ok(bmplar.slice(1).every(b => !b.kapali));
  assert.equal(E.host.son("s0"), bmplar[90]);
  // piksel bütçesi: 3 × 4096² > 48e6 → en eski çıkar
  const E2 = ortam();
  await hazir(E2);
  const buyuk = [];
  for (let i = 0; i < 3; i++) {
    const p = E2.host.kare("s0", i, 4096, 4096);
    await bosalt();
    await kareYanit(E2);
    buyuk.push(await p);
  }
  assert.equal(E2.host._ic().onbellek, 2);
  assert.ok(E2.host._ic().piksel <= H.PIKSEL_MAX);
  assert.ok(buyuk[0].kapali && !buyuk[1].kapali && !buyuk[2].kapali);
  // bekleyen sınırı
  const E3 = ortam();
  await hazir(E3);
  const ps = [];
  for (let i = 0; i < 9; i++) ps.push(E3.host.kare("s0", i, 16, 16));
  await bosalt();
  assert.equal(E3.giden("kare").length, 8);
  assert.equal(await ps[8], null);
  // kapat: hepsi kapanır, dinleyici kalkar, kapat mesajı gider
  const el = E.son();
  E.host.kapat();
  assert.ok(bmplar.slice(1).every(b => b.kapali));
  assert.equal(E.dinleyiciler.size, 0);
  assert.equal(E.giden("kapat", el).length, 1);
  assert.equal(E.host.durum("s0"), "yedek");
});

test("ozelKaynak: senkron; önbellekte yoksa son kareyi verir ve en çok 1 arka istek açar; gelince kare olayı; zaman fps'e yuvarlanır", async () => {
  const E = ortam();
  await hazir(E);
  const olay = [];
  E.host.on("kare", x => olay.push(x));
  assert.equal(E.host.ozelKaynak("yok", 0, 100, 200), null);
  assert.equal(E.host.ozelKaynak("s0", 0.01, 100, 200), null);
  assert.equal(E.host.ozelKaynak("s0", 0.012, 100, 200), null);
  await bosalt();
  const k = E.giden("kare");
  assert.equal(k.length, 1, "tek arka istek");
  assert.equal(k[0].t, 0);
  const b = new Bmp(100, 200);
  await E.mesaj({ v: 1, tur: "kare", n: k[0].n, id: "s0", bmp: b });
  assert.deepEqual(olay, [{ id: "s0" }]);
  assert.equal(E.host.ozelKaynak("s0", 0.01, 100.4, 199.6), b);
  // yeni zaman: son kareyi verir, arka istek açar
  assert.equal(E.host.ozelKaynak("s0", 1, 100, 200), b);
  await bosalt();
  assert.equal(E.giden("kare").length, 2);
  assert.equal(E.giden("kare")[1].t, 1);
});

test("motoraBagla: ac motorun ozelKaynak'ını bağlar; kapat geri alır; dondurulmuş motora dokunmaz", async () => {
  const motor = { ozelKaynak: null };
  const E = ortam({ motor });
  E.host.ac({ proje: PROJE });
  assert.equal(motor.ozelKaynak, E.host.ozelKaynak);
  E.host.kapat();
  assert.equal(motor.ozelKaynak, null);
  const donuk = Object.freeze({ ozelKaynak: null });
  const E2 = ortam({ motor: donuk });
  E2.host.motoraBagla();
  assert.equal(donuk.ozelKaynak, null);
  // proje geçersizse ac reddedilir
  await assert.rejects(ortam().host.ac({ proje: { w: 5, h: 5 } }));
  await assert.rejects(ortam().host.yukle([sahne("s0")]));
});

test("şema süzgeci: id, tekrar, en çok 3 sahne, kod ≤12 KB ve toplam ≤36 KB (UTF-8), süre, veri; proje alanları", () => {
  const uzun = "a".repeat(12288), fazla = "a".repeat(12289);
  const r = H.sahnelerTemizle([
    sahne("ok"), sahne("ok"), sahne("b", fazla),
  ]);
  assert.deepEqual(r.tamam.map(x => x.id), ["ok"]);
  assert.deepEqual(r.red, [{ id: "b", hata: "boyut" }]);
  assert.deepEqual(H.sahnelerTemizle([{ id: "../x", kod: "a" }, { id: "a b", kod: "a" }, null, { id: 5, kod: "a" }]), { tamam: [], red: [] });
  const r2 = H.sahnelerTemizle([sahne("a", uzun), sahne("b", uzun), sahne("c", uzun), sahne("d", "x")]);
  assert.equal(r2.tamam.length, 3, "dördüncü sahne alınmaz");
  const cok = "ş".repeat(6144);
  assert.equal(H.utf8(cok), 12288);
  assert.equal(H.utf8("😀"), 4);
  assert.deepEqual(H.sahnelerTemizle([sahne("a", cok + "x")]).red, [{ id: "a", hata: "boyut" }]);
  assert.deepEqual(H.sahnelerTemizle([sahne("a", "")]).red, [{ id: "a", hata: "boyut" }]);
  const s = H.sahnelerTemizle([{ id: "a", sure: 999, kod: "x", veri: { baslik: "B", metinler: ["m", 5], sayilar: [1, Infinity, NaN, 2], etiketler: ["e"], fazla: "x" } }]).tamam[0];
  assert.equal(s.sure, 4);
  assert.deepEqual(s.veri, { baslik: "B", metinler: ["m"], sayilar: [1, 2], etiketler: ["e"] });
  assert.equal(H.sahnelerTemizle([{ id: "a".repeat(41), kod: "x" }]).tamam.length, 0);
  // proje
  assert.equal(H.projeTemizle({ w: 1080.5, h: 1920 }), null);
  assert.equal(H.projeTemizle({ w: 5000, h: 1920 }), null);
  const p = H.projeTemizle({ w: 1080, h: 1920, fps: 999, tohum: -1, font: '"x"</style><script>', dil: "de", guvenli: { x: 0, y: 0, w: NaN, h: 1 } });
  assert.equal(p.fps, 30);
  assert.equal(p.tohum, 4294967295);
  assert.equal(p.font, H.FONT);
  assert.equal(p.dil, "tr");
  assert.equal(p.guvenli, null);
});

test("film yardımcıları: sahnelerYap yalnız kodlu ozel sahneleri ozelId ile verir; projeYap paleti ve tohumu taşır", () => {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const film = structuredClone(r.film);
  film.tohum = 1234;
  film.sahneler[1] = Object.assign({}, film.sahneler[1], { tur: "ozel", ozel: { teknik: "pa", yedek_tur: film.sahneler[1].tur, kod_id: "k9", kod: "kayit(function(c){})" } });
  film.sahneler[2] = Object.assign({}, film.sahneler[2], { tur: "ozel", ozel: { teknik: "ty", yedek_tur: "kinetic" } }); // kodsuz
  const L = H.sahnelerYap(film, { fps: 30 });
  assert.equal(L.length, 1);
  assert.equal(L[0].id, "s1_k9");
  assert.equal(L[0].id, S.ozelId(film.sahneler[1], 1));
  assert.equal(L[0].i, 1);
  const K = S.sahneKareleri(film, 30);
  assert.equal(L[0].sure, K[1].kare / 30);
  assert.equal(L[0].veri.baslik, "Deneme");
  const p = H.projeYap(film, { w: 540, h: 960, fps: 30 });
  assert.equal(p.tohum, 1234);
  assert.equal(p.w, 540);
  assert.ok(Object.keys(p.palet).length >= 3);
  for (const v of Object.values(p.palet)) assert.match(v, /^#[0-9a-f]{6}$/);
  assert.equal(H.sahnelerYap(null).length, 0);
  // temizlenmiş halde de aynı sonuç (otomatikDuzelt yolu)
  const t = S.sahneTemizle ? S.sahneTemizle(film.sahneler[1]) : null;
  if (t) assert.equal(t.tur, "ozel");
});
