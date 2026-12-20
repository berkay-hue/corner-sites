// node --test src/aivideo-sahne-host.test.mjs — F11 özel sahne host modülü (sites/app.socialmediacorner.co/assets/aivideo-sahne-host.js):
// sahte saat + sahte pencere/belge/iframe + sahte ImageBitmap ile: iframe öznitelikleri (sandbox allow-scripts, allow=""), mesaj
// süzgeci (kaynak, köken "null", v, tür, n, id, bitmap türü/ölçüsü), bekçi (ilk nabız 5 sn, hazir 5 sn, nabız 3 sn, kare 2 sn),
// F11c havuz: sahne başına iframe, en çok 3 canlı, bekçi yalıtımı, ceil(N/2) düşüşte sinir_video, N>16 'sinir', iki boyut tek yukle;
// 3 çalışma hatası → yedek, LRU + piksel bütçesi + bitmap kapatma, ozelKaynak, motoraBagla, şema süzgeci.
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
    simdi: () => simdi,
  };
  async function ilerle(ms) {
    const hedef = simdi + ms;
    for (;;) {
      let en = null;
      for (const [id, z] of zamanlar) if (z.t <= hedef && (!en || z.t < en[1].t || (z.t === en[1].t && id < en[0]))) en = [id, z];
      if (!en) break;
      zamanlar.delete(en[0]); simdi = Math.max(simdi, en[1].t); en[1].f();
      await bosalt();
    }
    simdi = hedef;
    await bosalt();
  }
  /* sayfa askıda: saat ilerler, zamanlayıcı tetiklenmez (örtülü pencere / App Nap); sonraki ilerle geç tetikleri işler */
  function askida(ms) { simdi += ms; }
  const dinleyiciler = new Set();
  const pencere = {
    addEventListener(t, f) { if (t === "message") dinleyiciler.add(f); },
    removeEventListener(t, f) { if (t === "message") dinleyiciler.delete(f); },
  };
  const iframeler = [];
  let seq = 0;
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
        contentWindow: { postMessage(m, hedef) { giden.push({ m: structuredClone(m), hedef, s: ++seq }); } },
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
  /* tüm iframe'lerin giden mesajları gönderim sırasıyla: [{ m, el }] */
  const tum = tur => iframeler.flatMap(el => el.giden.filter(x => x.m.tur === tur).map(x => ({ m: x.m, el, s: x.s }))).sort((a, b) => a.s - b.s);
  const canli = () => iframeler.filter(el => el.parentNode);
  const sahneEl = id => canli().find(el => el.giden.some(x => x.m.tur === "yukle" && x.m.sahneler[0].id === id)) || null;
  return { host, zaman, ilerle, askida, pencere, belge, iframeler, son, mesaj, giden, tum, canli, sahneEl, dinleyiciler, bekleyenZaman: () => zamanlar.size };
}

const PROJE = { w: 1080, h: 1920, fps: 30, tohum: 7, palet: { bg: "#101010", fg: "#FFFFFF", kotu: "red" }, dil: "tr" };
const sahne = (id, kod = "kayit(function(){})") => ({ id, sure: 3, veri: { baslik: "B" }, kod });

/* kabuk tarafı: yeni açılan (henüz yanıt vermemiş, takılı) her iframe nabız + kendi tek sahnesi için hazir(ok) yollar */
async function kabuklar(E, ok = true) {
  for (const el of E.iframeler.slice()) {
    if (el.yanit || !el.parentNode) continue;
    el.yanit = true;
    await E.mesaj({ v: 1, tur: "nabiz", t: 0 }, { source: el.contentWindow });
    const y = E.giden("yukle", el).at(-1);
    if (y) await E.mesaj({ v: 1, tur: "hazir", sahneler: y.sahneler.map(s => ({ id: s.id, ok })) }, { source: el.contentWindow });
  }
}
/* hazır kurulum: ac → yukle (havuz ilk 3 sahnenin iframe'ini açar) → her iframe nabız + hazir(ok) */
async function hazir(E, ids = ["s0"]) {
  await E.host.ac({ proje: PROJE });
  const y = E.host.yukle(ids.map(id => sahne(id)));
  await bosalt();
  await kabuklar(E);
  return y;
}
/* canlı iframe'lerin hepsinden nabız (bekçiyi besler) */
async function nabizlar(E, t = 1) { for (const el of E.canli()) await E.mesaj({ v: 1, tur: "nabiz", t }, { source: el.contentWindow }); }
/* kabuk tarafı: en son kare isteğine (hangi iframe'e gittiyse oradan) yanıt */
async function kareYanit(E, ek = {}, el) {
  const x = el ? { m: E.giden("kare", el).at(-1), el } : E.tum("kare").at(-1);
  const k = x.m;
  await E.mesaj(Object.assign({ v: 1, tur: "kare", n: k.n, id: k.id }, "bmp" in ek || "hata" in ek ? {} : { bmp: new Bmp(k.w, k.h) }, ek), { source: x.el.contentWindow });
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
  assert.equal(H.KAYNAK, "https://smc-sahne.pages.dev/k6?v=2");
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
  await E2.host.ac({ proje: PROJE });
  assert.equal(E2.iframeler.length, 0, "ac iframe açmaz; havuz tembel");
  E2.host.yukle([sahne("s0")]);
  await bosalt();
  await E2.mesaj({ v: 1, tur: "nabiz", t: "x" });
  assert.equal(E2.host._ic().canli, false);
  await E2.mesaj({ v: 1, tur: "nabiz", t: 1 }, { origin: "https://kotu.example" });
  assert.equal(E2.host._ic().canli, false);
  await E2.mesaj({ v: 1, tur: "nabiz", t: 1 });
  assert.equal(E2.host._ic().canli, true);
});

test("bekçi: ilk nabız 5 sn içinde gelmezse o sahnenin iframe'i kaldırılır, sahne yedek (kabuk)", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await E.host.ac({ proje: PROJE });
  assert.equal(E.host._ic().iframe, null, "ac iframe açmaz");
  const r = E.host.yukle([sahne("s0")]);
  await bosalt();
  await E.ilerle(4999);
  assert.ok(E.host._ic().iframe);
  await E.ilerle(1);
  assert.deepEqual(await r, { s0: { ok: false, hata: "kabuk" } });
  assert.equal(E.host._ic().iframe, null);
  assert.equal(E.belge.body.cocuk.size, 0);
  assert.deepEqual(yedekler, [{ id: "s0", neden: "kabuk" }]);
  assert.equal(E.host.durum("s0"), "yedek");
});

test("bekçi: hazir 5 sn içinde gelmezse sahne yedek (hazir); eksik sahne kayit_yok; hata kodu süzülür", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await E.host.ac({ proje: PROJE });
  const y = E.host.yukle([sahne("s0")]);
  await bosalt();
  await E.mesaj({ v: 1, tur: "nabiz", t: 0 });
  for (let i = 1; i <= 4; i++) { await E.ilerle(1000); await E.mesaj({ v: 1, tur: "nabiz", t: i }); }
  await E.ilerle(1000);
  assert.deepEqual(await y, { s0: { ok: false, hata: "hazir" } });
  assert.deepEqual(yedekler, [{ id: "s0", neden: "hazir" }]);

  const E2 = ortam();
  await E2.host.ac({ proje: PROJE });
  const y2 = E2.host.yukle([sahne("a"), sahne("b"), sahne("c")]);
  await bosalt();
  const [ea, eb, ec] = E2.iframeler;
  for (const el of [ea, eb, ec]) await E2.mesaj({ v: 1, tur: "nabiz", t: 0 }, { source: el.contentWindow });
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: false, hata: "yasak" }] }, { source: ea.contentWindow });
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "b", ok: false, hata: "<script>" }] }, { source: eb.contentWindow });
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "zz", ok: true }] }, { source: ec.contentWindow });
  assert.deepEqual(await y2, { a: { ok: false, hata: "yasak" }, b: { ok: false, hata: "derleme" }, c: { ok: false, hata: "kayit_yok" } });
  // ikinci hazir mesajı (kapanmış iframe'den) yok sayılır
  await E2.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "c", ok: true }] }, { source: ec.contentWindow });
  assert.equal(E2.host.durum("c"), "yedek");
});

test("F11c bekçi yalıtımı: nabız 3 sn kesilen iframe yalnız kendi sahnesini yedeğe düşürür; öteki sahneler sürer; gizli sekmede alarm yok", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["s0", "s1", "s2"]);
  const [e0, e1, e2] = E.iframeler;
  await E.ilerle(2000);
  await E.mesaj({ v: 1, tur: "nabiz", t: 2 }, { source: e1.contentWindow });
  await E.mesaj({ v: 1, tur: "nabiz", t: 2 }, { source: e2.contentWindow });
  await E.ilerle(999);
  assert.equal(E.host.durum("s0"), "hazir");
  await E.ilerle(1);
  assert.equal(E.host.durum("s0"), "yedek");
  assert.equal(E.host.durum("s1"), "hazir");
  assert.equal(E.host.durum("s2"), "hazir");
  assert.deepEqual(yedekler, [{ id: "s0", neden: "nabiz" }]);
  assert.equal(e0.parentNode, null);
  assert.ok(e1.parentNode && e2.parentNode);
  assert.equal(E.giden("kapat", e0).length, 1);
  assert.equal(E.giden("kapat", e1).length, 0);
  assert.equal(E.host._ic().sinirVideo, false, "1 düşüş < ceil(3/2)");
  // öteki sahne kare üretmeyi sürdürür
  const p = E.host.kare("s1", 0, 64, 64);
  await bosalt();
  await kareYanit(E);
  assert.ok(await p);
  // kare 2 sn: yalnız o kare yedek (kare_yedek), sahne hazır kalır; üst üste 3 aşım → yalnız o sahne yedek (zaman)
  const ky = [];
  E.host.on("kare_yedek", x => ky.push(x));
  for (let i = 1; i <= 3; i++) {
    await nabizlar(E, 10 + i);
    const q = E.host.kare("s2", i, 64, 64);
    await bosalt();
    await E.ilerle(2000);
    assert.equal(await q, null);
    assert.equal(E.host.durum("s2"), i < 3 ? "hazir" : "yedek");
  }
  assert.equal(ky.length, 3);
  assert.deepEqual(ky[0].id, "s2");
  assert.equal(ky[0].neden, "zaman");
  assert.deepEqual(yedekler.at(-1), { id: "s2", neden: "zaman" });
  assert.equal(e2.parentNode, null);
  assert.equal(E.host.durum("s1"), "hazir");
  // eski (kapanmış) iframe'den gelen mesaj artık geçmez
  await E.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "s0", ok: true }] }, { source: e0.contentWindow });
  assert.equal(E.host.durum("s0"), "yedek");

  const G = ortam();
  await hazir(G);
  G.belge.hidden = true;
  await G.ilerle(9000);
  assert.equal(G.host.durum("s0"), "hazir");
  assert.ok(G.host._ic().iframe);
});

test("F11c sahne başına iframe havuzu: tek sahne/iframe, en çok 3 canlı, uzak örnek kapanır, dönüşte yeni iframe, tek dinleyici, havuz geneli LRU", async () => {
  const E = ortam();
  const y = await hazir(E, ["s0", "s1", "s2", "s3", "s4"]);
  assert.deepEqual(y, { s0: { ok: true }, s1: { ok: true }, s2: { ok: true } }, "ilk 3 açılır; kalanlar tembel");
  assert.equal(E.iframeler.length, 3);
  assert.equal(E.host.durum("s3"), "bekliyor");
  for (const [i, el] of E.iframeler.entries()) {
    const yk = E.giden("yukle", el);
    assert.equal(yk.length, 1, "iframe başına tek yukle");
    assert.deepEqual(yk[0].sahneler.map(s => s.id), ["s" + i], "iframe başına tek sahne");
  }
  assert.equal(E.dinleyiciler.size, 1, "tek message dinleyicisi");
  assert.ok(H.IFRAME_SAHNE === 1 && H.AKTIF_IFRAME === 3);
  // s3 kare → odaktan en uzak (s0) kapanır, s3 için yeni iframe
  const hz = [];
  E.host.on("hazir", x => hz.push(x));
  const p3 = E.host.kare("s3", 0, 64, 64);
  await bosalt();
  assert.equal(E.iframeler.length, 4);
  assert.equal(E.canli().length, 3);
  assert.equal(E.iframeler[0].parentNode, null, "s0 kapandı");
  assert.equal(E.giden("kapat", E.iframeler[0]).length, 1);
  assert.equal(E.host.durum("s0"), "hazir", "kapanan örneğin sahnesi yedek değil");
  await kabuklar(E);
  assert.deepEqual(hz, [{ id: "s3" }]);
  await kareYanit(E);
  const b3 = await p3;
  assert.ok(b3);
  // kaynak e.source ile bulunur: s1'in iframe'inden gelen, s3'ün isteğine ait kare kabul edilmez
  const p3b = E.host.kare("s3", 1, 64, 64);
  await bosalt();
  const k = E.giden("kare", E.sahneEl("s3")).at(-1);
  const sahte = new Bmp(64, 64);
  await E.mesaj({ v: 1, tur: "kare", n: k.n, id: "s3", bmp: sahte }, { source: E.sahneEl("s1").contentWindow });
  assert.ok(sahte.kapali);
  await kareYanit(E, {}, E.sahneEl("s3"));
  assert.ok(await p3b);
  // s0'a dönüş: YENİ iframe (kapanan bir daha kullanılmaz), yeniden sayacı artar
  const p0 = E.host.kare("s0", 0, 64, 64);
  await bosalt();
  assert.equal(E.iframeler.length, 5);
  assert.equal(E.canli().length, 3);
  assert.equal(E.host._ic().yeniden, 1);
  await kabuklar(E);
  await kareYanit(E);
  assert.ok(await p0);
  assert.equal(E.host._ic().onbellek, 3, "havuz geneli LRU");
  // hazirBekle: bekliyor sahnenin iframe'ini açar, hazir'da 'hazir'; ms dolarsa 'yedek' (durum değişmez)
  const hb = E.host.hazirBekle("s4", 1000);
  await bosalt();
  assert.equal(E.iframeler.length, 6);
  await kabuklar(E);
  assert.equal(await hb, "hazir");
  const E2 = ortam();
  await hazir(E2, ["a", "b", "c", "d"]);
  const hb2 = E2.host.hazirBekle("d", 500);
  await E2.ilerle(500);
  assert.equal(await hb2, "yedek");
  assert.equal(E2.host.durum("d"), "bekliyor");
  assert.equal(await E2.host.hazirBekle("yok"), "yedek");
  // aktif(2): fazlası kapanır; dolu() bekleyen sınırını söyler
  assert.equal(E2.host.aktif(2), 2);
  assert.equal(E2.canli().length, 2);
  assert.equal(E2.host.aktif(9), 3);
  assert.equal(E2.host.dolu(), false);
  // önden açma: boştaki uzak örneği kapatır, odaktakini kapatmaz
  assert.equal(E2.host.onden("yok"), false);
});

test("F11c video üst sınırı: ceil(N/2) iframe düşüşünde sinir_video; yeni iframe açılmaz, bitmap'i olan sahne özel kalır, olmayan yedek", async () => {
  const E = ortam();
  const ol = [], yedekler = [];
  E.host.on("sinir_video", x => ol.push(x));
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["a", "b", "c", "d"]);
  const pb = E.host.kare("b", 0, 64, 64);
  await bosalt();
  await kareYanit(E);
  const bb = await pb;
  assert.ok(bb);
  const ea = E.sahneEl("a"), ec = E.sahneEl("c");
  ea.tetikle("load"); ea.tetikle("load");
  assert.equal(E.host._ic().sinirVideo, false);
  ec.tetikle("load"); ec.tetikle("load");
  assert.equal(E.host._ic().sinirVideo, true);
  assert.deepEqual(ol, [{ dusme: 2, n: 4 }]);
  assert.equal(E.host.durum("b"), "hazir", "bitmap'i olan sahne özel kalır");
  assert.equal(E.host.durum("d"), "yedek");
  assert.deepEqual(yedekler.map(x => x.id + ":" + x.neden), ["a:gezinme", "c:gezinme", "d:sinir_video"]);
  const n = E.iframeler.length;
  assert.equal(await E.host.kare("d", 0, 64, 64), null);
  assert.equal(E.iframeler.length, n, "yeni iframe yok");
  assert.equal(await E.host.kare("b", 0, 64, 64), bb);
  assert.equal(H.YENIDEN_MAX, 2);
  assert.ok(H.CALISMA_MAX === 3 && H.ZAMAN_MAX === 3);
  assert.deepEqual({ ...H.SURE }, { ac: 5000, hazir: 5000, nabiz: 3000, kare: 2000 });
  assert.equal(H.GEC_MAX, 3);
});

test("F11c sınır aşımı görünür: N=17 → 17. sahne 'sinir' ile yedek + 'sinir' olayı; sessiz kesme yok", async () => {
  const E = ortam();
  const ol = [], yedekler = [];
  E.host.on("sinir", x => ol.push(x));
  E.host.on("yedek", x => yedekler.push(x));
  const ids = Array.from({ length: 17 }, (_, i) => "s" + i);
  const y = await hazir(E, ids);
  assert.deepEqual(y.s16, { ok: false, hata: "sinir" });
  assert.equal(Object.keys(y).length, 4, "ilk 3 hazır + sınır dışı 1");
  assert.equal(E.host.durum("s16"), "yedek");
  assert.equal(E.host.durum("s15"), "bekliyor");
  assert.deepEqual(yedekler, [{ id: "s16", neden: "sinir" }]);
  assert.equal(ol.length, 1);
  assert.deepEqual(ol[0].ids, ["s16"]);
  assert.equal(H.VIDEO_SAHNE_MAX, 16);
  assert.equal(E.iframeler.length, 3);
  assert.equal(await E.host.kare("s16", 0, 64, 64), null);
  // toplam kod sınırı da 'sinir' verir (sahne başı 12 KB'tan değil)
  assert.equal(H.VIDEO_KOD_MAX, 196608);
  const r = H.sahnelerTemizle(ids.map(id => sahne(id, "a".repeat(12288))));
  assert.equal(r.tamam.length, 16);
  assert.deepEqual(r.red, [{ id: "s16", hata: "sinir" }]);
});

test("F11c aynı iframe iki boyut: tek tam yukle; 540 ve 1080 kare aynı iframe'den; ikinci yukle yok; LRU anahtarı boyutu içerir", async () => {
  const E = ortam();
  await hazir(E);
  const el = E.son();
  const p1 = E.host.kare("s0", 0.5, 540, 960);
  await bosalt();
  await kareYanit(E);
  const b1 = await p1;
  const p2 = E.host.kare("s0", 0.5, 1080, 1920);
  await bosalt();
  await kareYanit(E);
  const b2 = await p2;
  assert.equal(E.iframeler.length, 1);
  assert.equal(E.giden("yukle", el).length, 1, "ikinci yukle yok");
  assert.deepEqual(E.giden("yukle", el)[0].proje.w, 1080, "yukle tam çözünürlük");
  assert.deepEqual(E.giden("kare", el).map(k => k.w), [540, 1080]);
  assert.notEqual(b1, b2);
  assert.equal(b1.width, 540);
  assert.equal(b2.width, 1080);
  assert.equal(await E.host.kare("s0", 0.5, 540, 960), b1);
  assert.equal(await E.host.kare("s0", 0.5, 1080, 1920), b2);
  assert.equal(E.giden("kare", el).length, 2, "ikisi de önbellekten");
  assert.equal(E.host._ic().onbellek, 2);
});

test("gezinme: iframe ikinci kez yüklenirse (kendi kendine gezindi) yalnız o iframe kalkar, sahnesi yedek, yeniden kurulmaz", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["a", "b", "c"]);
  const el = E.sahneEl("a");
  el.tetikle("load");                                     // ilk yükleme: olağan
  assert.ok(el.parentNode);
  const p = E.host.kare("a", 0, 64, 64);
  await bosalt();
  el.tetikle("load");                                     // ikinci yükleme: location= / meta refresh
  assert.equal(await p, null);
  assert.equal(el.parentNode, null);
  assert.equal(E.iframeler.length, 3, "yeniden kurulmamalı");
  assert.deepEqual(yedekler, [{ id: "a", neden: "gezinme" }]);
  assert.equal(E.host.durum("a"), "yedek");
  assert.equal(E.host.durum("b"), "hazir");
  // gezinilen belgenin "null" kökenli mesajları artık hiçbir şey yapmaz
  await E.mesaj({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: true }] }, { source: el.contentWindow });
  assert.equal(E.host.durum("a"), "yedek");
  // yeni yukle yeni çerçeve kurar; eski çerçevenin load olayı yenisini etkilemez
  const y = E.host.yukle([sahne("a")]);
  await bosalt();
  assert.equal(E.iframeler.length, 4);
  assert.equal(E.canli().length, 1);
  el.tetikle("load");
  E.son().tetikle("load");
  await kabuklar(E);
  assert.deepEqual(await y, { a: { ok: true } });
  assert.equal(E.host.durum("a"), "hazir");
});

test("çalışma hatası: tek hata son iyi kareyi verir; üst üste 3 → yedek (calisma); kayit_yok → hemen yedek", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E, ["s0", "s1", "s2"]);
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
  const n = E.tum("kare").length;
  assert.equal(await E.host.kare("s1", 9, 64, 64), null);
  assert.equal(E.tum("kare").length, n);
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

test("şema süzgeci: id, tekrar, kod ≤12 KB (UTF-8), sahne sayısı kesilmez (≤16, sonrası 'sinir'), süre, veri; proje alanları", () => {
  const uzun = "a".repeat(12288), fazla = "a".repeat(12289);
  const r = H.sahnelerTemizle([
    sahne("ok"), sahne("ok"), sahne("b", fazla),
  ]);
  assert.deepEqual(r.tamam.map(x => x.id), ["ok"]);
  assert.deepEqual(r.red, [{ id: "b", hata: "boyut" }]);
  assert.deepEqual(H.sahnelerTemizle([{ id: "../x", kod: "a" }, { id: "a b", kod: "a" }, null, { id: 5, kod: "a" }]), { tamam: [], red: [] });
  const r2 = H.sahnelerTemizle([sahne("a", uzun), sahne("b", uzun), sahne("c", uzun), sahne("d", "x")]);
  assert.equal(r2.tamam.length, 4, "F11c: dördüncü sahne de alınır (sessiz kesme yok)");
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

/* ---------- F11c D: inceleme düzeltmeleri ---------- */
test("F11c D → F11d yaratıcı film: film başlığı her sahnenin y.veri'sine gider; standart film eskisi gibi her özel sahnede başlık", () => {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const film = structuredClone(r.film), n = film.sahneler.length;
  film.sahneler = film.sahneler.map((s, i) => Object.assign({}, s, { tur: "ozel", ozel: { teknik: "pa", yedek_tur: s.tur, kod_id: "k" + i, kod: "kayit(function(c){})" } }));
  const L = H.sahnelerYap(film, { fps: 30 });
  assert.equal(L.length, n);
  assert.equal(L[0].veri.baslik, "Deneme");
  // F11d §8: yaratıcıda başlık artık her sahneye gider (çizme kararı istemde: "yalnız sahne 0'da çizilir")
  for (const x of L.slice(1)) assert.equal(x.veri.baslik, "Deneme", `sahne ${x.i}`);
  assert.equal(H.sahneVeri(film.sahneler[0], film, 0).baslik, "Deneme");
  assert.equal(H.sahneVeri(film.sahneler[2], film, 2).baslik, "Deneme");
  // standart (sahne 0 özel değil): her özel sahne başlığı alır; i verilmeyen eski çağrı da değişmez
  const st = structuredClone(r.film);
  st.sahneler[1] = Object.assign({}, st.sahneler[1], { tur: "ozel", ozel: { teknik: "pa", yedek_tur: st.sahneler[1].tur, kod_id: "k9", kod: "kayit(function(c){})" } });
  st.sahneler[2] = Object.assign({}, st.sahneler[2], { tur: "ozel", ozel: { teknik: "ty", yedek_tur: st.sahneler[2].tur, kod_id: "k8", kod: "kayit(function(c){})" } });
  assert.deepEqual(H.sahnelerYap(st, { fps: 30 }).map(x => x.veri.baslik), ["Deneme", "Deneme"]);
  assert.equal(H.sahneVeri(film.sahneler[2], film).baslik, "Deneme");
});

/* ---------- F11d §8: sahneVeri gorsel + satirlar ---------- */
test("F11d sahneVeri: yaratıcıda her sahne gorsel ve kendi satirlar'ını alır; standartta alan yok; veriTemizle taşır", () => {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const film = structuredClone(r.film);
  film.sahneler = film.sahneler.map((s, i) => Object.assign({}, s, {
    tur: "ozel", satirlar: ["Satır " + i, "", 5, "İkinci " + i], gorsel: i === 1 ? "mavi\nzemin üstünde " + "x".repeat(300) : undefined,
    ozel: { teknik: "pa", yedek_tur: s.tur, kod_id: "k" + i, kod: "kayit(function(c){})" },
  }));
  const L = H.sahnelerYap(film, { fps: 30 });
  assert.equal(L.length, film.sahneler.length);
  for (const x of L) {
    assert.equal(typeof x.veri.gorsel, "string", `sahne ${x.i} gorsel`);
    assert.deepEqual(x.veri.satirlar, ["Satır " + x.i, "İkinci " + x.i], `sahne ${x.i} satirlar`);
    assert.equal(x.veri.baslik, "Deneme");
  }
  const v1 = H.sahneVeri(film.sahneler[1], film, 1);
  assert.ok(v1.gorsel.startsWith("mavi zemin üstünde "), "kontrol karakteri boşluğa");
  assert.equal(v1.gorsel.length, 200);
  assert.equal(H.sahneVeri(film.sahneler[0], film, 0).gorsel, "");
  // en çok 6 satır, satır başı ≤200
  const uzun = Object.assign({}, film.sahneler[0], { satirlar: Array.from({ length: 9 }, (_, k) => "s" + k + "y".repeat(250)) });
  const vu = H.sahneVeri(uzun, film, 0);
  assert.equal(vu.satirlar.length, 6);
  for (const x of vu.satirlar) assert.equal(x.length, 200);
  // standart film: çıktı şekli eskisi gibi (gorsel/satirlar yok)
  const st = structuredClone(r.film);
  st.sahneler[1] = Object.assign({}, st.sahneler[1], { tur: "ozel", gorsel: "g", ozel: { teknik: "pa", yedek_tur: st.sahneler[1].tur, kod_id: "k9", kod: "kayit(function(c){})" } });
  const vs = H.sahnelerYap(st, { fps: 30 })[0].veri;
  assert.deepEqual(Object.keys(vs), ["baslik", "metinler", "sayilar", "etiketler"]);
  // veriTemizle: yeni alanlar korunur ve kırpılır; yoksa eklenmez
  const t = H.sahnelerTemizle([{ id: "a", kod: "x", veri: { baslik: "B", gorsel: "g".repeat(300), satirlar: ["a", 3, "b", "c", "d", "e", "f", "g"] } }]).tamam[0].veri;
  assert.equal(t.gorsel.length, 200);
  assert.deepEqual(t.satirlar, ["a", "b", "c", "d", "e"]);
  const t2 = H.sahnelerTemizle([{ id: "b", kod: "x", veri: { baslik: "B", gorsel: 7, satirlar: "x" } }]).tamam[0].veri;
  assert.deepEqual(Object.keys(t2), ["baslik", "metinler", "sayilar", "etiketler"]);
});

/* ---------- F11d §8 (gözden geçirme): yaratıcı ölçütü motorla aynı + satirlar da arındırılır ---------- */
test("F11d sahneVeri: ilk sahne şablon + son sahne özel → yaratıcı (motor yaraticiKip ile aynı); satirlar kontrol karakterinden arınır", () => {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const film = structuredClone(r.film), n = film.sahneler.length;
  assert.ok(n >= 3);
  const son = n - 1;
  film.sahneler[son] = Object.assign({}, film.sahneler[son], {
    tur: "ozel", gorsel: "kapanış\tışığı", satirlar: ["Bir\nsatır\u0007", "  \n ", "Son"],
    ozel: { teknik: "pa", yedek_tur: "kapanis", kod_id: "k" + son, kod: "kayit(function(c){})" },
  });
  assert.notEqual(film.sahneler[0].tur, "ozel");
  const L = H.sahnelerYap(film, { fps: 30 });
  assert.equal(L.length, 1);
  assert.equal(L[0].veri.gorsel, "kapanış ışığı");
  assert.deepEqual(L[0].veri.satirlar, ["Bir satır", "Son"]);
  // motor yüklüyse aynı film için aynı karar
  const M = globalThis.SmcAvMotor;
  if (M && typeof M.yaraticiKip === "function") assert.equal(M.yaraticiKip(film), true);
  // yalnız ortadaki sahne özel (standart Geliştir): alan yok
  const st = structuredClone(r.film);
  st.sahneler[1] = Object.assign({}, st.sahneler[1], { tur: "ozel", gorsel: "g", ozel: { teknik: "pa", yedek_tur: st.sahneler[1].tur, kod_id: "k1", kod: "kayit(function(c){})" } });
  assert.deepEqual(Object.keys(H.sahnelerYap(st, { fps: 30 })[0].veri), ["baslik", "metinler", "sayilar", "etiketler"]);
});

test("F12-4c geç tetik: sayfa 160 sn askıda kalınca bekçi yanlış alarm vermez; askı sonrası nabız gelirse sahneler ve bekleyen kare sürer", async () => {
  const E = ortam();
  const yedekler = [], ky = [];
  E.host.on("yedek", x => yedekler.push(x));
  E.host.on("kare_yedek", x => ky.push(x));
  await hazir(E, ["s0", "s1", "s2"]);
  const p = E.host.kare("s1", 0, 64, 64);
  await bosalt();
  assert.equal(E.tum("kare").length, 1);
  E.askida(160000);
  await E.ilerle(0);                                      // nabız + kare bekçileri geç tetiklenir → yeniden kurulur
  for (const id of ["s0", "s1", "s2"]) assert.equal(E.host.durum(id), "hazir");
  assert.deepEqual(yedekler, []);
  assert.deepEqual(ky, []);
  assert.equal(E.host._ic().sinirVideo, false);
  await nabizlar(E, 5);                                   // askı biter, kabuk mesajları kuyruktan gelir
  await kareYanit(E);
  assert.ok(await p, "bekleyen kare çözülür");
  await E.ilerle(2999);
  for (const id of ["s0", "s1", "s2"]) assert.equal(E.host.durum(id), "hazir");
  assert.equal(E.canli().length, 3);
});

test("F12-4c geç tetik: askıdan sonra kabuk sessizse nabız süresi dolunca düşer ('nabiz'); kare de bir kez ertelenir", async () => {
  const E = ortam();
  const yedekler = [], ky = [];
  E.host.on("yedek", x => yedekler.push(x));
  E.host.on("kare_yedek", x => ky.push(x));
  await hazir(E);
  const p = E.host.kare("s0", 0, 64, 64);
  await bosalt();
  E.askida(60000);
  await E.ilerle(0);
  assert.equal(E.host.durum("s0"), "hazir");
  await E.ilerle(1999);
  assert.deepEqual(ky, []);
  await E.ilerle(1);
  assert.equal(await p, null, "ertelenen kare de yanıtsızsa yedek");
  assert.deepEqual(ky.map(x => x.neden), ["zaman"]);
  assert.equal(E.host.durum("s0"), "hazir");
  await E.ilerle(1000);
  assert.equal(E.host.durum("s0"), "yedek");
  assert.deepEqual(yedekler, [{ id: "s0", neden: "nabiz" }]);
});

test("F12-4c geç tetik sınırı: nabızsız üst üste GEC_MAX geç tetik ertelenir, sonraki düşürür; nabız gelince hak sıfırlanır", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await hazir(E);
  for (let i = 0; i < H.GEC_MAX; i++) { E.askida(10000); await E.ilerle(0); }
  assert.equal(E.host.durum("s0"), "hazir");
  await nabizlar(E, 7);                                   // hak sıfırlanır
  for (let i = 0; i < H.GEC_MAX; i++) { E.askida(10000); await E.ilerle(0); }
  assert.equal(E.host.durum("s0"), "hazir");
  E.askida(10000); await E.ilerle(0);
  assert.equal(E.host.durum("s0"), "yedek");
  assert.deepEqual(yedekler, [{ id: "s0", neden: "nabiz" }]);
});

test("F12-4c geç tetik: ilk nabız (ac) ve hazir bekçileri askıda bir kez ertelenir, sonra yine düşürür", async () => {
  const E = ortam();
  const yedekler = [];
  E.host.on("yedek", x => yedekler.push(x));
  await E.host.ac({ proje: PROJE });
  E.host.yukle(["a", "b", "c", "d", "e", "f"].map(id => sahne(id)));
  await bosalt();
  const [ea, eb] = E.iframeler;
  await E.mesaj({ v: 1, tur: "nabiz", t: 0 }, { source: eb.contentWindow });   // b canlı, yukle gitti; a hiç konuşmadı
  assert.equal(E.giden("yukle", eb).length, 1);
  E.askida(120000);
  await E.ilerle(0);
  assert.equal(E.host.durum("a"), "bekliyor");
  assert.equal(E.host.durum("b"), "bekliyor");
  assert.deepEqual(yedekler, []);
  await E.mesaj({ v: 1, tur: "nabiz", t: 1 }, { source: eb.contentWindow });
  await E.ilerle(2500);
  await E.mesaj({ v: 1, tur: "nabiz", t: 2 }, { source: eb.contentWindow });
  await E.ilerle(2500);
  const ol = yedekler.map(x => x.id + ":" + x.neden);
  assert.ok(ol.includes("a:kabuk") && ol.includes("b:hazir"), ol.join(","));
  assert.ok(!ea.parentNode && !eb.parentNode);
});

test("F12-8b kare olcum'u: k5 yanıtındaki olcum 'kare' olayına süzülerek geçer; olcum yoksa olay eskisi gibi yalnız id", async () => {
  const E = ortam();
  const olay = [];
  E.host.on("kare", x => olay.push(x));
  await hazir(E);
  const p = E.host.kare("s0", 0.5, 540, 960);
  await bosalt();
  await kareYanit(E, { olcum: { metin: 3, atlanan: 1, renkHata: 2, kotu: "x", "a-b": 4, sonsuz: Infinity, ikonAd: ["roket", 7, "y".repeat(60), "a", "b", "c", "d", "e", "f", "g"] } });
  assert.ok(await p);
  assert.deepEqual(olay.at(-1), { id: "s0", olcum: { metin: 3, atlanan: 1, renkHata: 2, ikonAd: ["roket", "y".repeat(40), "a", "b", "c", "d", "e"] } });
  const p2 = E.host.kare("s0", 1, 540, 960);
  await bosalt();
  await kareYanit(E);
  assert.ok(await p2);
  assert.deepEqual(olay.at(-1), { id: "s0" });
  const p3 = E.host.kare("s0", 1.5, 540, 960);
  await bosalt();
  await kareYanit(E, { olcum: [1, 2] });
  assert.ok(await p3);
  assert.deepEqual(olay.at(-1), { id: "s0" });
});

/* ---------- F12-7f §2E: ölçüm karesi (olc) + atlanan_oge ---------- */
test("F12-7f olcumTemiz: k6 atlanan_oge 'kare' olayına geçer (alt çizgili tek ad), öteki alt çizgili adlar süzülür", async () => {
  const E = ortam();
  await hazir(E);
  const olay = [];
  E.host.on("kare", x => olay.push(x));
  const p = E.host.kare("s0", 0, 64, 64);
  await kareYanit(E, { olcum: { atlanan: 4, kural: 1, atlanan_oge: 2, atlanan_net: 9, x_y: 1 } });
  await p;
  assert.deepEqual(olay.at(-1), { id: "s0", olcum: { atlanan: 4, kural: 1, atlanan_oge: 2 } });
});

test("F12-7f olc: önbelleği atlar, denetim:1 ister, bitmap kapatılır, 'kare' olayı yok, önbellek/son kare değişmez", async () => {
  const E = ortam();
  await hazir(E);
  const olay = [];
  E.host.on("kare", x => olay.push(x));
  const p0 = E.host.kare("s0", 0, 64, 64);
  await kareYanit(E, { olcum: { atlanan: 0 } });
  const b0 = await p0;
  const on0 = E.host._ic().onbellek;
  assert.equal(olay.length, 1);
  /* aynı anahtar önbellekte olsa da olc kabuğa yeni istek yollar */
  const p = E.host.olc("s0", 0, 64, 64, { denetim: true });
  await bosalt();
  const m = E.tum("kare").at(-1).m;
  assert.equal(m.denetim, 1);
  const bmp = new Bmp(64, 64);
  await kareYanit(E, { bmp, olcum: { atlanan: 3, kural: 0, atlanan_oge: 2 },
    denetim: { metin: { veri: 1 }, atlamalar: [{ yer: "G4", tur: "kutu", ad: "fiyat", b: [0, 0, 1, 1] }, "x", { yer: 7, tur: "fillRect", ad: null }] } });
  const r = await p;
  assert.deepEqual(r, { olcum: { atlanan: 3, kural: 0, atlanan_oge: 2 }, atlamalar: [{ yer: "G4", tur: "kutu", ad: "fiyat" }, { yer: "", tur: "fillRect", ad: "" }] });
  assert.equal(bmp.kapali, true, "ölçüm bitmap'i kapatılır");
  assert.equal(olay.length, 1, "olc 'kare' olayı yaymaz");
  assert.equal(E.host._ic().onbellek, on0);
  assert.equal(E.host.son("s0"), b0, "son kare değişmez");
  /* denetimsiz olc: denetim alanı gitmez, atlamalar boş */
  const p2 = E.host.olc("s0", 0.5, 64, 64);
  await bosalt();
  assert.equal("denetim" in E.tum("kare").at(-1).m, false);
  await kareYanit(E, { olcum: { atlanan: 1 } });
  assert.deepEqual(await p2, { olcum: { atlanan: 1 }, atlamalar: [] });
});

test("F12-7f olc: hata/zaman aşımı yalnız null döner; sahne çalışma/zaman sayacı ve kare_yedek etkilenmez; hazır olmayan sahne null", async () => {
  const E = ortam();
  await hazir(E);
  const ky = [], yd = [];
  E.host.on("kare_yedek", x => ky.push(x));
  E.host.on("yedek", x => yd.push(x));
  for (let i = 0; i < 4; i++) {
    const p = E.host.olc("s0", i / 30, 64, 64);
    await bosalt();
    await kareYanit(E, { hata: "calisma" });
    assert.equal(await p, null);
  }
  for (let i = 0; i < 4; i++) {
    const p = E.host.olc("s0", 1 + i / 30, 64, 64);
    await bosalt();
    await E.ilerle(2000); await nabizlar(E, 2 + i);
    await E.ilerle(2100); await nabizlar(E, 3 + i);
    assert.equal(await p, null);
  }
  assert.equal(E.host.durum("s0"), "hazir", "olc hataları sahneyi yedeğe düşürmez");
  assert.deepEqual(ky, []);
  assert.deepEqual(yd, []);
  /* bilinmeyen sahne, geçersiz boyut → null (istek gitmez) */
  const n0 = E.tum("kare").length;
  assert.equal(await E.host.olc("yok", 0, 64, 64), null);
  assert.equal(await E.host.olc("s0", 0, 8, 64), null);
  assert.equal(E.tum("kare").length, n0);
});

/* F12-7g: son sahne sınırı bos_kare (k25 sn-025, k29 sn-023). Motorun notrGecis'i sınırda önce GELEN sahneyi ısıtır
   (tek arka yuvayı alır), sonra ÖNCEKİ sahneyi t=süre'de ister → ıskalanır, son() (yanlış zamanlı) döner. Eskiden yuva söz
   mikro görevinde boşaldığından 'kare' olayıyla yeniden çizim yuvayı dolu görüyor, önceki sahnenin doğru zamanı hiç istenmiyordu. */
const istekler = E => E.tum("kare").map(x => `${x.m.id}@${x.m.t}`);
test("F12-7g ozelKaynak: sınırda gelen sahne gelince 'kare' olayındaki yeniden çizim önceki sahnenin doğru zamanını ister", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  const ciz = () => [E.host.ozelKaynak("s1", 0, 100, 200), E.host.ozelKaynak("s0", 4, 100, 200)];
  let son = null;
  E.host.on("kare", () => { son = ciz(); });
  ciz();
  await bosalt();
  assert.deepEqual(istekler(E), ["s1@0"], "tek arka yuva: önce gelen sahne");
  assert.deepEqual(E.host._ic().sirada, { id: "s0", t: 4 }, "önceki sahnenin ıskalanan zamanı sırada");
  await kareYanit(E, {}, E.sahneEl("s1"));
  assert.deepEqual(istekler(E), ["s1@0", "s0@4"], "yeniden çizim aynı olayda s0@4'ü açtı");
  assert.equal(E.host._ic().sirada, null);
  assert.equal(E.host._ic().arka, 1);
  const k = await kareYanit(E, {}, E.sahneEl("s0"));
  assert.equal(k.t, 4);
  const [b1, b0] = son;
  assert.ok(b1 && b0 && b0 !== b1, "sınır karesi s0'ın t=4 bitmap'iyle çizildi");
  assert.equal(E.host.ozelKaynak("s0", 4, 100, 200), b0);
  assert.equal(E.host._ic().arka, 0);
});

test("F12-7g ozelKaynak: yeniden çizim olmasa da sıradaki istek yuva boşalınca (başarı, hata, zaman aşımı) açılır; son gelen kazanır", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  E.host.ozelKaynak("s1", 0, 100, 200);
  E.host.ozelKaynak("s0", 3, 100, 200);
  E.host.ozelKaynak("s0", 4, 100, 200);       // son gelen kazanır: s0@3 hiç istenmez
  await bosalt();
  await kareYanit(E, {}, E.sahneEl("s1"));
  assert.deepEqual(istekler(E), ["s1@0", "s0@4"]);
  // hata yanıtı da yuvayı boşaltır → sıradaki açılır
  E.host.ozelKaynak("s1", 1, 100, 200);
  await bosalt();
  await kareYanit(E, { hata: "calisma" }, E.sahneEl("s0"));
  assert.deepEqual(istekler(E), ["s1@0", "s0@4", "s1@1"]);
  // zaman aşımı (2 sn) da yuvayı boşaltır
  E.host.ozelKaynak("s0", 5, 100, 200);
  await bosalt();
  assert.deepEqual(E.host._ic().sirada, { id: "s0", t: 5 });
  await E.ilerle(2000);
  assert.deepEqual(istekler(E), ["s1@0", "s0@4", "s1@1", "s0@5"]);
  assert.equal(E.host._ic().sirada, null);
  assert.equal(E.host._ic().arka, 1);
});

test("F12-7g ozelKaynak: aynı anahtar doğrudan istenince sıra temizlenir; yolda olan anahtar yuvayı ikinci kez almaz", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  E.host.ozelKaynak("s1", 0, 100, 200);
  E.host.ozelKaynak("s1", 0, 100, 200);       // yolda: sıraya girmez
  assert.equal(E.host._ic().sirada, null);
  E.host.ozelKaynak("s0", 4, 100, 200);
  assert.deepEqual(E.host._ic().sirada, { id: "s0", t: 4 });
  await bosalt();
  await kareYanit(E, {}, E.sahneEl("s1"));
  E.host.ozelKaynak("s0", 4, 100, 200);       // mikro görevden önce senkron: doğrudan açılır, sıra temizlenir
  assert.equal(E.host._ic().sirada, null);
  await bosalt();
  assert.deepEqual(istekler(E), ["s1@0", "s0@4"], "s0@4 tek kez");
});

test("F12-7g ozelKaynak: kapat ve yeni yukle sırayı atar; eski kuşağın isteği açılmaz, yuva sayacı sıfırlanır", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  E.host.ozelKaynak("s1", 0, 100, 200);
  E.host.ozelKaynak("s0", 4, 100, 200);
  await bosalt();
  const y = E.host.yukle([sahne("s0"), sahne("s1")]);
  await bosalt();
  assert.equal(E.host._ic().sirada, null);
  assert.equal(E.host._ic().arka, 0);
  await kabuklar(E);
  await y;
  await bosalt();
  assert.deepEqual(istekler(E), ["s1@0"], "yeni kuşakta eski s0@4 açılmadı");
  E.host.ozelKaynak("s1", 0, 100, 200);
  E.host.ozelKaynak("s0", 4, 100, 200);
  E.host.kapat();
  await bosalt();
  assert.equal(E.host._ic().sirada, null);
  assert.equal(E.host._ic().arka, 0);
  assert.equal(E.host.ozelKaynak("s0", 4, 100, 200), null);
});

test("F12-7g ac: proje değişince sıradaki eski istek yeni projeyle açılmaz (yukle'den önce yeni iframe / yukle mesajı yok)", async () => {
  const E = ortam();
  await hazir(E, ["s0", "s1"]);
  E.host.ozelKaynak("s1", 0, 100, 200);
  E.host.ozelKaynak("s0", 4, 100, 200);
  assert.deepEqual(E.host._ic().sirada, { id: "s0", t: 4 });
  const iframeOnce = E.iframeler.length;
  const yukleOnce = E.tum("yukle").length;
  const kareOnce = E.tum("kare").length;
  let araIframe = -1, araYukle = -1, araKare = -1;
  const y = E.host.ac({ proje: Object.assign({}, PROJE, { tohum: 8 }) }).then(() => {
    araIframe = E.iframeler.length; araYukle = E.tum("yukle").length; araKare = E.tum("kare").length;
    return E.host.yukle([sahne("s9")]);
  });
  await bosalt();
  assert.equal(araIframe, iframeOnce, "ac ile yukle arasında yeni iframe açılmadı");
  assert.equal(araYukle, yukleOnce, "ac ile yukle arasında yukle mesajı gitmedi");
  assert.equal(araKare, kareOnce, "eski s0@4 kare isteği gitmedi");
  assert.equal(E.host._ic().sirada, null);
  assert.equal(E.host._ic().arka, 0);
  await kabuklar(E);
  await y;
  assert.ok(!E.tum("yukle").some(x => x.m.sahneler.some(s => s.id === "s0") && x.m.proje && x.m.proje.tohum === 8), "eski s0 yeni projeyle yüklenmedi");
});
