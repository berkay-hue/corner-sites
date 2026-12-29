// node --test src/smc-kutuphane-kt2ux2.test.mjs — Kütüphane kt2ux2 (29.12): beklemeden silme ve geri alma, birlikte açılış, yerinde kalan liste.
// Yalnız istemci (varlik-sayfa.js f45). Sunucu, varlik.js, varlik.css, varlik-cop.js (f10), varlik-kit.js (f5) değişmez.
// 1 HI-1/HI-9 iyimser silme + geri al, geri sarma, yarışlar, kota var/yok · 2 HI-2 birlikte açılış · 3 HI-7 dolu listede hata toast'u
// · 4 HI-8 5 sn yavaş bağlantı · 5 HI-10 pageshow · 6 VE-6 metin · 7 UX-1 giriş cümlesi · 8 boşaltmada 0 · ?v
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KOD = oku("assets/varlik-sayfa.js").replace(/\/\*[\s\S]*?\*\//g, "");
const js = (x) => JSON.parse(JSON.stringify(x));
const bekle = (ms = 5) => new Promise((c) => setTimeout(c, ms));
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const fn = (...l) => l.map((x) => kes(KOD, "function " + x + "(")).join("\n");

/* ---------- sahne: gerçek sıra/uzlaşma/silme/geri alma kodu, sahte ızgara ve elle çözülen istekler ---------- */
function sahne({ en = false, n = 4 } = {}) {
  const k = { istek: [], toast: [], bildir: [], kota: 0, liste: 0, kotaCiz: 0, cizim: 0 };
  const varlik = (id) => ({ id: String(id), ad: "d" + id + ".png", tur: "gorsel", durum: "hazir", boyut: 1 });
  const dug = { aktif: null };
  const h = { ad: "h", focus() { dug.aktif = h; } };
  const izgara = { cocuk: [], contains: (x) => izgara.cocuk.some((c) => c.dugme === x) };
  const kart = (v) => {
    const o = { id: v.id, hidden: false, getAttribute: () => v.id, contains: (x) => x === o.dugme,
      remove() { izgara.cocuk = izgara.cocuk.filter((c) => c !== o); if (dug.aktif === o.dugme) dug.aktif = null; },
      replaceWith(y) { izgara.cocuk[izgara.cocuk.indexOf(o)] = y; } };
    o.dugme = { ad: v.id, focus() { dug.aktif = o.dugme; } };
    return o;
  };
  const ertele = (tur, id) => new Promise((coz) => k.istek.push({ tur, id, coz }));
  const ctx = vm.createContext({ Map, Set, Promise, setTimeout, Infinity,
    L: (tr, e) => (en ? e : tr), DIL: en ? "en" : "tr", str: (x) => (x == null ? "" : String(x)),
    d: { get activeElement() { return dug.aktif; }, body: {} }, $: (s) => (s === "#h-kutuphane" ? h : null),
    S: { ogeler: [], secili: new Set(), secKip: false, kitIds: [], gorunum: "ana", sirala: "yeni", tur: "", ara: "", araHam: "", sonraki: null, kota: { adet: 9 } },
    VC: { copeTasi: (id) => ertele("sil", id), geriAl: (id) => ertele("geri", id), toplu: () => false },
    V: { hataMesaj: (j, dil) => "mesaj-" + dil, metin: (x) => "metin:" + x }, a: { bosMu: () => false, mesgul: () => () => {}, bildir: (m, t) => k.bildir.push([m, t]) },
    CK: { toast: (o) => k.toast.push(o) }, izgara, kart,
    kartTak: (li, once) => { const i = once ? izgara.cocuk.indexOf(once) : -1; izgara.cocuk.splice(i < 0 ? izgara.cocuk.length : i, 0, li); },
    kartBul: (id) => izgara.cocuk.find((c) => c.id === String(id)) || null, bul: (id) => ctx.S.ogeler.find((v) => v.id === String(id)) || null,
    birincil: (li) => li.dugme, yerinde: () => true, izgaraSonra() {}, ciz: () => k.cizim++, suz: (l) => l, seciliGuncelle() {}, secKipAyarla() {},
    kotaCiz: () => k.kotaCiz++, kotaTazele: () => k.kota++, copSayac() {}, kitTazele() {}, yukleListe: () => { k.liste++; return Promise.resolve(true); },
    proMu: (j) => !!j && j._s === 402, hataYaz: (j) => k.bildir.push(["KART", j]), kilitGoster() {}, silSor() {}, secDonus: () => null, gorunurMu: () => true,
    kucukIz: new Map(), durum: { textContent: "" }, topluSil: {}, topluUzun: {}, topluMesgul: false, istekNo: 1 });
  /* gorunurKartlar DOM sorgusunun karşılığı: gizlenmeyen kartlar */
  ctx.$$ = () => izgara.cocuk.filter((c) => !c.hidden);
  vm.runInContext("var islem=new Map(),kotaNo=0,copSira=Promise.resolve(),KIT_COP_M='';" +
    fn("gizliMi", "kalir", "gorunen", "gorunurKartlar", "sonrakiKart", "ogeGizle", "ogeCikar", "geriGoster", "listeUzlas", "donenleriKat", "durumSessiz", "siraKarsilastir", "yerBul", "ogeEkle", "ogeDegistir",
      "kotaYeni", "tasiHataYaz", "siraya", "copOzet", "copeTasiCalis", "geriHata", "donusOdak", "erkenBitir", "geriAlCalis"), ctx);
  ctx.S.ogeler = Array.from({ length: n }, (_, i) => varlik(1000 - i));
  ctx.S.ogeler.forEach((v) => izgara.cocuk.push(kart(v)));
  const gorunur = () => izgara.cocuk.filter((c) => !c.hidden).map((c) => c.id);
  const coz = async (yanit) => { const i = k.istek.find((x) => !x.bitti); i.bitti = true; i.coz(typeof yanit === "function" ? yanit(i) : yanit); await bekle(); return i; };
  /* gerçek yukleListe'nin uzlaşma adımları: istek numarası başta, yanıt sonra */
  const listeBasla = () => ++ctx.istekNo;
  const listeBitir = (no, idler) => { ctx.S.ogeler = js(ctx.listeUzlas(no, idler.map(varlik))); ctx.donenleriKat(); izgara.cocuk = ctx.gorunen().map(kart); };
  return { ctx, k, dug, h, gorunur, coz, varlik, listeBasla, listeBitir };
}
const silOk = (kota) => ({ ok: true, silindi: true, cop: true, budanan: 0, ...(kota ? { kota } : {}) });
const geriOk = (t, kota) => (i) => ({ ok: true, varlik: t.varlik(i.id), ...(kota ? { kota } : {}) });

test("1 HI-1: kart yanıt gelmeden gizlenir, odak aynı sıradaki karta geçer; Geri al da beklemez, kart eski yerine döner", async () => {
  for (const en of [false, true]) {
    const t = sahne({ en });
    t.ctx.copeTasiCalis(["999"], null);
    assert.deepEqual(t.gorunur(), ["1000", "998", "997"], "istek sürerken gizli"); assert.equal(t.dug.aktif.ad, "998");
    await bekle(); assert.equal(t.k.toast.length, 0, "başarı yanıttan önce söylenmez");
    await t.coz(silOk({ adet: 3 }));
    assert.equal(t.k.toast[0].metin, en ? "“d999.png” moved to trash." : "“d999.png” çöp kutusuna taşındı.");
    assert.equal(t.dug.aktif.ad, "998"); assert.equal(t.ctx.izgara.cocuk.length, 3, "yanıttan sonra DOM'dan çıkar");
    t.k.toast[0].eylemFn();
    assert.deepEqual(t.gorunur(), ["1000", "999", "998", "997"], "geri alma yanıtı beklenmez");
    await bekle(); assert.equal(t.dug.aktif.ad, "999");
    await t.coz(geriOk(t, { adet: 4 }));
    assert.deepEqual(t.gorunur(), ["1000", "999", "998", "997"]);
    assert.equal(t.k.istek.length, 2); assert.equal(t.k.liste, 0); assert.equal(t.k.kota, 0);
    assert.deepEqual(js(t.ctx.S.kota), { adet: 4 });
  }
});
test("1 HI-9: yanıtta kota varsa kullanılır; yoksa (eski sunucu) kotaTazele — silme ve geri almada", async () => {
  for (const kota of [{ adet: 5 }, null]) {
    const t = sahne();
    t.ctx.copeTasiCalis(["1000"], null); await bekle(); await t.coz(silOk(kota));
    assert.equal(t.k.kota, kota ? 0 : 1); assert.equal(t.k.kotaCiz, kota ? 1 : 0);
    t.k.toast[0].eylemFn(); await bekle(); await t.coz(geriOk(t, kota));
    assert.equal(t.k.kota, kota ? 0 : 2); assert.equal(t.ctx.S.kota.adet, kota ? 5 : 9);
  }
});
test("1 HI-1: silme düşerse kart aynı yere döner, tek hata toast'u (kod yok, sayfa başı kartı yok)", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); await bekle(); await t.coz({ ok: false, _s: 503 });
  assert.deepEqual(t.gorunur(), ["1000", "999", "998", "997"]);
  assert.deepEqual(js(t.k.toast), [{ metin: "mesaj-tr", tur: "hata" }]); assert.deepEqual(t.k.bildir, []);
  assert.equal(vm.runInContext("islem.size", t.ctx), 0, "bekleyen kayıt kalmaz");
  /* oturum/hak yanıtları var olan yoldan */
  const y = sahne(); y.ctx.copeTasiCalis(["999"], null); await bekle(); await y.coz({ ok: false, _s: 401 });
  assert.equal(y.k.toast.length, 0); assert.equal(y.k.bildir[0][0], "KART");
});
test("1 HI-1: geri alma düşerse kart yine çıkar ve hata söylenir", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); await bekle(); await t.coz(silOk({ adet: 3 }));
  t.k.toast[0].eylemFn(); assert.ok(t.gorunur().includes("999"));
  await bekle(); await t.coz({ ok: false, _s: 409, error: "kota" });
  assert.deepEqual(t.gorunur(), ["1000", "998", "997"]); assert.match(t.k.bildir[0][0], /^Kota dolu/);
});
test("1 yarış: art arda iki silme — ikisi de hemen gizlenir, istekler sırayla gider; ikincisi düşerse yalnız o döner", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); t.ctx.copeTasiCalis(["998"], null); t.ctx.copeTasiCalis(["998"], null);
  assert.deepEqual(t.gorunur(), ["1000", "997"]); assert.equal(t.dug.aktif.ad, "997");
  await bekle(); assert.equal(t.k.istek.length, 1, "ikinci istek birinciyi bekler");
  await t.coz(silOk({ adet: 3 })); assert.equal(t.k.istek.length, 2, "aynı karta ikinci tık istek üretmez");
  await t.coz({ ok: false, _s: 503 });
  assert.deepEqual(t.gorunur(), ["1000", "998", "997"]); assert.equal(t.k.toast.length, 2);
});
test("1 yarış: başka silme sürerken Geri al — kart hemen döner, istek sıraya girer, son liste doğru", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); await bekle(); await t.coz(silOk({ adet: 3 }));
  t.ctx.copeTasiCalis(["998"], null); t.k.toast[0].eylemFn();
  assert.deepEqual(t.gorunur(), ["1000", "999", "997"]);
  await bekle(); assert.deepEqual(t.k.istek.map((x) => x.tur + x.id), ["sil999", "sil998"]);
  await t.coz(silOk({ adet: 2 })); await t.coz(geriOk(t, { adet: 3 }));
  assert.deepEqual(t.k.istek.map((x) => x.tur + x.id), ["sil999", "sil998", "geri999"]);
  assert.deepEqual(t.gorunur(), ["1000", "999", "997"]); assert.equal(t.ctx.S.kota.adet, 3);
});
test("1 yarış: silme sürerken gelen liste kartı geri getirmez; eski liste yanıtı da; sonraki liste sunucuya uyar", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); await bekle();
  let no = t.listeBasla(); t.listeBitir(no, [1000, 999, 998, 997]);
  assert.deepEqual(t.gorunur(), ["1000", "998", "997"], "silme sürüyor");
  no = t.listeBasla(); await t.coz(silOk({ adet: 3 }));
  t.listeBitir(no, [1000, 999, 998, 997]);
  assert.deepEqual(t.gorunur(), ["1000", "998", "997"], "silmeden önce çıkmış liste isteği");
  no = t.listeBasla(); t.listeBitir(no, [1000, 999, 998, 997]);
  assert.deepEqual(t.gorunur(), ["1000", "999", "998", "997"], "silmeden sonra istenen liste geçerli (başka sekmede geri alındı)");
});
test("1 yarış: liste silme sürerken yenilenip silme düşerse kart kaybolmaz; geri alırken gelen eski liste kartı düşürmez", async () => {
  const t = sahne();
  t.ctx.copeTasiCalis(["999"], null); await bekle();
  t.listeBitir(t.listeBasla(), [1000, 999, 998, 997]); await t.coz({ ok: false, _s: 503 });
  assert.deepEqual(t.gorunur(), ["1000", "999", "998", "997"]);
  const y = sahne();
  y.ctx.copeTasiCalis(["999"], null); await bekle(); await y.coz(silOk({ adet: 3 }));
  y.k.toast[0].eylemFn(); await bekle();
  y.listeBitir(y.listeBasla(), [1000, 998, 997]);
  assert.deepEqual(y.gorunur(), ["1000", "999", "998", "997"]);
  await y.coz(geriOk(y, { adet: 4 })); assert.deepEqual(y.gorunur(), ["1000", "999", "998", "997"]);
});

test("2 HI-2: hak açıkken kit ve çöp durumu listeyle birlikte istenir; kapalı ya da bilinmeyende ek istek yok", () => {
  for (const [acik, gorunum, bek] of [[true, "ana", ["kit", "cop", "liste"]], [false, "ana", ["liste"]], [undefined, "ana", ["liste"]], [true, "cop", ["liste"]]]) {
    const c = [];
    const ctx = vm.createContext({ clearTimeout, a: {}, S: {}, kilitK: {}, bekZ: 0, basladi: false, bekleKip() {}, urlOku() { ctx.S.gorunum = gorunum; }, gorunumAyarla() {}, yukleListe: () => c.push("liste"),
      VC: { destek: () => null, durumAl: () => { c.push("cop"); return Promise.resolve(); } }, copOn: null });
    ctx.window = { smcKit: { yukle: () => { c.push("kit"); return Promise.resolve(); } } };
    vm.runInContext(fn("baslat", "ondenIste"), ctx); ctx.baslat(acik); ctx.baslat(acik);
    assert.deepEqual(c, bek, String(acik) + "/" + gorunum);
  }
  assert.ok(KOD.includes("(copOn||VC.durumAl()).then("), "önden giden istek yeniden kullanılır");
  assert.match(KOD, /if\(r\.kilit===true\)\{clearTimeout\(bekZ\);kilitGoster\(\);return\}/);
});

test("3 HI-7: dolu listede hata yalnız toast (Yeniden dene bir istek); ızgara gizlenmez; ilk açılışta hata kartı sürer", () => {
  for (const en of [false, true]) {
    const t = [], l = [];
    const ctx = vm.createContext({ L: (tr, e) => (en ? e : tr), DIL: en ? "en" : "tr", durum: { textContent: "x" }, listeToast: null, listeToastKapat() {}, a: {}, V: { hataMesaj: () => "m" }, CK: { toast: (o) => { t.push(o); return {}; } }, yukleListe: (...x) => l.push(x) });
    vm.runInContext(fn("tazeleHata"), ctx); ctx.tazeleHata({ _s: 500 }, true);
    assert.equal(t.length, 1); assert.equal(t[0].metin, "m"); assert.equal(t[0].tur, "hata"); assert.equal(t[0].eylem, en ? "Try again" : "Yeniden dene");
    t[0].eylemFn(); assert.deepEqual(l, [[false, true]]);
  }
  const y = kes(KOD, "function yukleListe(");
  assert.ok(y.indexOf("if(listeYuklendi&&!ana.hidden){tazeleHata(j,sessiz);return}") < y.indexOf("listeHata(j,'ana')"));
});

test("4 HI-8: 5 sn geçince tek 'Bağlantı yavaş' satırı; yanıt gelince ya da eski istekte yazılmaz", () => {
  for (const en of [false, true]) {
    const z = [], ctx = vm.createContext({ L: (tr, e) => (en ? e : tr), setTimeout: (f, ms) => { z.push({ f, ms }); return z.length; }, clearTimeout: (i) => { if (z[i - 1]) z[i - 1].f = () => {}; }, istekNo: 1, S: { gorunum: "ana" }, durum: { textContent: "" } });
    vm.runInContext("var yavasZ=0,yavasAcik=false;" + fn("yavasBitir", "yavasKur"), ctx);
    ctx.yavasKur(1); assert.equal(z[0].ms, 5000); z[0].f();
    assert.equal(ctx.durum.textContent, en ? "Slow connection, still loading…" : "Bağlantı yavaş, bekleniyor…");
    ctx.yavasBitir(); assert.equal(ctx.durum.textContent, "");
    ctx.yavasKur(1); ctx.yavasBitir(); z[1].f(); assert.equal(ctx.durum.textContent, "", "hızlı yanıtta hiç görünmez");
    ctx.yavasKur(1); ctx.istekNo = 2; z[2].f(); assert.equal(ctx.durum.textContent, "", "yerine yeni istek geçti");
  }
});

test("5 HI-10: pageshow yalnız bellekten dönüşte bir kez sessiz tazeler; kilitli/kapalı/başlamamışta istek yok", () => {
  const bas = KOD.indexOf("window.addEventListener('pageshow'"); const son = KOD.indexOf("});", bas) + 3;
  const kos = (e, ek = {}) => {
    const l = []; let f;
    const ctx = vm.createContext({ a: {}, basladi: true, S: { kilit: false, gorunum: "ana" }, kapaliK: { hidden: true }, copYukle: () => l.push("cop"), yukleListe: (...x) => l.push(x), ...ek });
    ctx.window = { addEventListener: (_, g) => { f = g; } };
    vm.runInContext(KOD.slice(bas, son), ctx); f(e); return js(l);
  };
  assert.deepEqual(kos({ persisted: true }), [[false, true]]); assert.deepEqual(kos({ persisted: false }), []);
  assert.deepEqual(kos({ persisted: true }, { S: { gorunum: "cop" } }), ["cop"]);
  assert.deepEqual(kos({ persisted: true }, { S: { kilit: true, gorunum: "ana" } }), []);
  assert.deepEqual(kos({ persisted: true }, { kapaliK: { hidden: false } }), []); assert.deepEqual(kos({ persisted: true }, { basladi: false }), []);
});

test("6 VE-6: Daha fazla duyurusu — TR 'daha gösteriliyor', EN aynı", () => {
  assert.ok(KOD.includes("L(ek+' dosya daha gösteriliyor, toplam '+n+'.','Loaded '+ek+(ek===1?' more file, ':' more files, ')+n+' in total.')"));
  assert.ok(!KOD.includes("dosya daha yüklendi"));
});

test("7 UX-1: giriş cümlesi yalnız dosya varken — boş, kilit, kapalı, hata ve çöpte gizli", () => {
  const kos = (o) => {
    const g = {}, ctx = vm.createContext({ L: (x) => x, S: { gorunum: o.cop ? "cop" : "ana" }, bosKip: o.bos || "", kilitK: { hidden: !o.kilit }, kapaliK: { hidden: !o.kapali }, hataK: { hidden: !o.hata }, sayfaH1: null, h1Metin: "", copGeri: {}, sayfaGiris: g, belgeAd: "", d: {} });
    vm.runInContext(fn("baslikAyarla"), ctx); ctx.baslikAyarla(); return g.hidden;
  };
  assert.equal(kos({}), false); assert.equal(kos({ bos: "suz" }), false);
  for (const o of [{ bos: "ilk" }, { kilit: 1 }, { kapali: 1 }, { hata: 1 }, { cop: 1 }]) assert.equal(kos(o), true, JSON.stringify(o));
});

test("8 boşaltma: 0 iken sayı söylenmez (ilerleme ve kalan mesajı)", () => {
  const i = KOD.indexOf("if(!p.silinen){copMesajYaz(L('Boşaltılıyor…','Emptying…'));return}");
  assert.ok(i > 0 && i < KOD.indexOf("'Boşaltılıyor… '+p.silinen"));
  const s = KOD.indexOf("else if(r&&r.ok&&!n)copMesajYaz(L('Çöp kutusunda hâlâ dosya var. Tekrar boşalt.','The trash still has files. Empty it again.'))");
  assert.ok(s > 0 && s < KOD.indexOf("n+' dosya silindi; çöp kutusunda hâlâ dosya var"));
});

test("?v: varlik-sayfa f45; varlik-cop f10 ve varlik-kit f5 aynı", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes("varlik-sayfa.js?v=f45")); assert.ok(!h.includes("varlik-sayfa.js?v=f44"));
    assert.ok(h.includes("varlik-cop.js?v=f10")); assert.ok(h.includes("varlik-kit.js?v=f5"));
  }
});
