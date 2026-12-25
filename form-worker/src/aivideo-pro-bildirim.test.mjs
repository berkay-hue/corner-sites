// node --test src/aivideo-pro-bildirim.test.mjs — vpux38 (vpux3/YOL.md §1(b) vpux38): Viral Pro kabuk bildirimi (assets/aivideo-pro-bildirim.js).
// Dosya vm'de sahte pencere/belge/zamanlayıcıyla çalışır; ağ yok. Yoklama yalnız POST /gen/aivideo/pro/liste {ozet:1} (görünürken 20 sn,
// gizliyken 60 sn), süren iş kalmayınca durur ve kaydı "sakin" işaretler; Pro kapalı (404) sessiz; hazır iş bir kez duyurulur (sekme gizliyse
// "Hazır · " başlığı + her durumda eylemli kit toast'u); Genel bakış kartının ilk özeti sessiz (kart zaten gösteriyor). Web Notification API yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const KAYNAK = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro-bildirim.js", import.meta.url), "utf8");
const IMZA = "1767000000000";
const oz = (suruyor, hazir, hazir_son = null) => ({ _s: 200, ok: true, suruyor, hazir, hazir_son });

function kur({ dil = "tr", gizli = false, bil = null, ck = true } = {}) {
  let now = 1767000100000, sira = 1;
  const zam = new Map(), depoV = {}, istekler = [], tostlar = [], gidilen = [], olay = {}, degisen = [];
  if (bil) depoV["smc-avpro-bil"] = bil;
  let yanitlar = [];
  const belge = { title: "Genel bakış · Social Media Corner", visibilityState: gizli ? "hidden" : "visible", addEventListener: (t, f) => { (olay[t] = olay[t] || []).push(f); } };
  const pencere = {
    localStorage: { getItem: (k) => (k in depoV ? depoV[k] : null), setItem: (k, v) => { depoV[k] = String(v); }, removeItem: (k) => { delete depoV[k]; } },
    location: { assign: (u) => gidilen.push(u) },
    ck: ck ? { toast: (o) => { const t = { o, kapali: false, kapat() { this.kapali = true; } }; tostlar.push(t); return t; } } : undefined,
  };
  const ctx = {
    window: pencere, document: belge, JSON, Number, String, Object, Array,
    Date: { now: () => now },
    setTimeout: (f, ms) => { const id = sira++; zam.set(id, { f, ms, an: now + ms }); return id; },
    clearTimeout: (id) => { zam.delete(id); },
  };
  vm.runInNewContext(KAYNAK, ctx);
  const B = pencere.SmcAvProBildirim;
  const istek = (yol, yontem, govde) => { istekler.push([yol, yontem, JSON.stringify(govde)]); const y = yanitlar.shift(); return y === "red" ? Promise.reject(new Error("x")) : Promise.resolve(y ?? oz(1, 0)); };
  const bekle = () => new Promise((r) => setImmediate(r));
  const S = {
    B, belge, depoV, istekler, tostlar, gidilen, degisen,
    yanit: (...y) => { yanitlar.push(...y); },
    basla: (o = {}) => B.kur({ istek, dil, imza: IMZA, href: dil === "en" ? "/en/ai-video?tab=viral-pro" : "/ai-video?sekme=viral-pro", degisti: (p) => degisen.push(p), ...o }),
    zamanlayici: () => [...zam.values()].map((x) => x.ms),
    /* sıradaki zamanlayıcıyı çalıştır (zaman ilerler) */
    ilerle: async () => { const [id, z] = [...zam.entries()].sort((a, b) => a[1].an - b[1].an)[0] || []; if (!z) return false; zam.delete(id); now = z.an; z.f(); await bekle(); await bekle(); return true; },
    gec: (ms) => { now += ms; },
    gorunurluk: async (g) => { belge.visibilityState = g ? "hidden" : "visible"; (olay.visibilitychange || []).forEach((f) => f()); await bekle(); await bekle(); },
    isaret: () => JSON.parse(depoV["smc-avpro-bil"] || "null"),
    bekle,
  };
  return S;
}

test("vpux38 bildirim: ilk özet yoksa hemen bir istek — yalnız POST /gen/aivideo/pro/liste {ozet:1} (/pro/is değil: açmak sayılır, gorulmedi'yi siler)", async () => {
  const S = kur(); S.yanit(oz(1, 0));
  assert.equal(S.basla(), true);
  await S.bekle(); await S.bekle();
  assert.deepEqual(S.istekler, [["/gen/aivideo/pro/liste", "POST", '{"ozet":1}']]);
  assert.deepEqual(S.zamanlayici(), [20000], "görünür sekmede 20 sn sonra yeniden");
  assert.equal(S.tostlar.length, 0);
  assert.equal(S.basla(), false, "ikinci kur yok sayılır");
  assert.equal(S.istekler.length, 1);
});

test("vpux38 bildirim: Genel bakış kartının ilk özeti sessiz (kart gösteriyor; toast yok, istek yok), hazır anı işaretlenir; sonraki yoklamada yeni hazır iş bir kez duyurulur", async () => {
  const S = kur();
  S.basla({ ilk: oz(1, 1, 1767000050000) });
  assert.equal(S.istekler.length, 0, "ikinci istek yok");
  assert.equal(S.tostlar.length, 0);
  assert.deepEqual(S.isaret(), { i: "", s: 1767000050000 });
  assert.deepEqual(S.zamanlayici(), [20000]);
  S.yanit(oz(1, 1, 1767000050000));
  await S.ilerle();
  assert.equal(S.tostlar.length, 0, "aynı hazır an: yinelenmez");
  assert.equal(S.degisen.length, 0, "sayılar değişmedi: kart yeniden çizilmez");
  S.yanit(oz(0, 2, 1767000120000));
  await S.ilerle();
  assert.equal(S.tostlar.length, 1);
  assert.deepEqual([S.tostlar[0].o.metin, S.tostlar[0].o.eylem], ["2 Viral Pro videon izlenmeye hazır.", "Aç"]);
  assert.equal(S.belge.title, "Genel bakış · Social Media Corner", "sekme görünürken başlık değişmez");
  assert.equal(S.degisen.length, 1); assert.equal(S.degisen[0].hazir, 2);
  assert.deepEqual(S.isaret(), { i: IMZA, s: 1767000120000 }, "süren iş kalmadı: sakin işaret (aynı kayıtla bir daha yüklenmez)");
  assert.deepEqual(S.zamanlayici(), [], "durdu");
  S.tostlar[0].o.eylemFn();
  assert.deepEqual(S.gidilen, ["/ai-video?sekme=viral-pro"], "Aç Viral Pro sekmesine götürür");
});

test("vpux38 bildirim: ilk özette süren iş yoksa hemen durur ve sakin işaretler (istek yok)", async () => {
  const S = kur();
  S.basla({ ilk: oz(0, 1, 1767000050000) });
  assert.equal(S.istekler.length, 0); assert.deepEqual(S.zamanlayici(), []);
  assert.deepEqual(S.isaret(), { i: IMZA, s: 1767000050000 });
});

test("vpux38 bildirim: sekme gizliyken 60 sn arayla; hazır olunca başlığın başında 'Hazır · ' + toast; sekmeye dönünce başlık geri gelir", async () => {
  const S = kur({ gizli: true }); S.yanit(oz(1, 0));
  S.basla(); await S.bekle(); await S.bekle();
  assert.deepEqual(S.zamanlayici(), [60000]);
  S.yanit(oz(0, 1, 1767000200000));
  await S.ilerle();
  assert.equal(S.belge.title, "Hazır · Genel bakış · Social Media Corner");
  assert.deepEqual([S.tostlar[0].o.metin, S.tostlar[0].o.eylem], ["Viral Pro videon izlenmeye hazır.", "Aç"]);
  assert.doesNotMatch(S.tostlar[0].o.metin, /kalite kontrol/i, "dürüstlük kuralı: turlar sürüyor olabilir");
  await S.gorunurluk(false);
  assert.equal(S.belge.title, "Genel bakış · Social Media Corner");
});

test("vpux38 bildirim (EN): metin ve eylem; tek video", async () => {
  const S = kur({ dil: "en", gizli: true }); S.yanit(oz(0, 1, 1767000200000));
  S.basla(); await S.bekle(); await S.bekle();
  assert.deepEqual([S.tostlar[0].o.metin, S.tostlar[0].o.eylem], ["Your Viral Pro video is ready to watch.", "Open"]);
  assert.equal(S.belge.title, "Ready · Genel bakış · Social Media Corner");
  S.tostlar[0].o.eylemFn(); assert.deepEqual(S.gidilen, ["/en/ai-video?tab=viral-pro"]);
});

test("vpux38 bildirim: görünür sekmeye dönüşte süre dolduysa hemen yoklar; gizlenince aralık 60 sn olur", async () => {
  const S = kur(); S.yanit(oz(1, 0));
  S.basla(); await S.bekle(); await S.bekle();
  await S.gorunurluk(true);
  assert.deepEqual(S.zamanlayici(), [60000], "gizlenince 60 sn");
  S.gec(25000); S.yanit(oz(1, 0));
  await S.gorunurluk(false);
  assert.equal(S.istekler.length, 2, "20 sn'den eski: dönüşte hemen");
  assert.deepEqual(S.zamanlayici(), [20000]);
  await S.gorunurluk(true); await S.gorunurluk(false);
  assert.equal(S.istekler.length, 2, "yeni yoklamadan hemen sonra dönüşte istek yok");
});

test("vpux38 bildirim: Pro kapalı (404) ve not_ready sessiz durur + sakin işaret; 401/403 durur (işaret yok); geçici hata yoklamayı sürdürür; özetsiz 200 durur", async () => {
  for (const y of [{ _s: 404, error: "not_found" }, { _s: 503, error: "not_ready" }, { _s: 200, ok: true, isler: [] }]) {
    const S = kur(); S.yanit(y); S.basla(); await S.bekle(); await S.bekle();
    assert.deepEqual(S.zamanlayici(), [], JSON.stringify(y)); assert.equal(S.tostlar.length, 0); assert.equal(S.isaret().i, IMZA);
  }
  for (const y of [{ _s: 401, error: "login_required" }, { _s: 403, error: "email_unverified" }]) {
    const S = kur(); S.yanit(y); S.basla(); await S.bekle(); await S.bekle();
    assert.deepEqual(S.zamanlayici(), []); assert.equal(S.isaret(), null, "sakin sayılmaz: oturum düzelince yeniden");
  }
  for (const y of [{ _s: 500, error: "server" }, { _s: 0, error: "network" }, { _s: 503, error: "migration_pending" }, "red"]) {
    const S = kur(); S.yanit(y); S.basla(); await S.bekle(); await S.bekle();
    assert.deepEqual(S.zamanlayici(), [20000], String(y._s)); assert.equal(S.tostlar.length, 0); assert.equal(S.isaret(), null);
  }
  /* Genel bakış kartı 404 aldıysa ilk özet olarak verir: istek yok, sakin */
  const K = kur(); K.basla({ ilk: { _s: 404 } }); assert.equal(K.istekler.length, 0); assert.equal(K.isaret().i, IMZA);
});

test("vpux38 bildirim: başka sekmede/sayfada daha önce duyurulan hazır an yinelenmez; daha yeni an duyurulur ve eski toast kapanır", async () => {
  const S = kur({ bil: JSON.stringify({ i: "", s: 1767000300000 }) });
  S.yanit(oz(1, 1, 1767000300000)); S.basla(); await S.bekle(); await S.bekle();
  assert.equal(S.tostlar.length, 0);
  S.yanit(oz(1, 2, 1767000400000)); await S.ilerle();
  assert.equal(S.tostlar.length, 1);
  S.yanit(oz(1, 3, 1767000500000)); await S.ilerle();
  assert.equal(S.tostlar.length, 2); assert.equal(S.tostlar[0].kapali, true, "tek güncel toast");
  /* kit yoksa sessiz (başlık işareti yine çalışır) */
  const Y = kur({ ck: false, gizli: true }); Y.yanit(oz(0, 1, 1767000600000)); Y.basla(); await Y.bekle(); await Y.bekle();
  assert.equal(Y.belge.title.startsWith("Hazır · "), true);
});

test("vpux38 bildirim kaynağı: Web Notification API, service worker, /pro/is ve satır içi stil/HTML yok", () => {
  const kod = KAYNAK.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(kod, /\bNotification\b|requestPermission|serviceWorker|\/pro\/is|innerHTML|insertAdjacentHTML|\.style\b|setAttribute\('style'/);
  assert.match(kod, /GORUNUR = 20000, GIZLI = 60000/);
});

test("vpux38 inceleme B6: art arda üçüncü geçici hatada yoklama durur (sakin sayılmaz); arada başarılı yanıt sayacı sıfırlar", async () => {
  const S = kur(); S.yanit({ _s: 500, error: "server" }); S.basla(); await S.bekle(); await S.bekle();
  assert.deepEqual(S.zamanlayici(), [20000]);
  S.yanit({ _s: 503, error: "migration_pending" }); await S.ilerle(); assert.deepEqual(S.zamanlayici(), [20000], "iki hata: sürer");
  S.yanit("red"); await S.ilerle(); assert.deepEqual(S.zamanlayici(), [], "üçüncü: durur"); assert.equal(S.isaret(), null, "sakin işaret yok: sonraki sayfa yeniden dener");
  assert.equal(S.istekler.length, 3); assert.equal(S.B.HATA_SINIR, 3);
  const R = kur(); R.yanit({ _s: 500 }); R.basla(); await R.bekle(); await R.bekle();
  R.yanit({ _s: 0, error: "network" }); await R.ilerle();
  R.yanit(oz(1, 0)); await R.ilerle();
  R.yanit({ _s: 500 }); await R.ilerle(); R.yanit({ _s: 500 }); await R.ilerle();
  assert.deepEqual(R.zamanlayici(), [20000], "başarılı yanıt sayacı sıfırladı");
});
