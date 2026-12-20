// F12-7f §2E kabuk geri bildirimli tek tekrar — istemci: ortak karar modülü (aivideo-kabuk-tekrar.js) + aivideo-ozel.js önizleme akışı.
// Karar modülü koşum aracıyla (canli-uret-f12-7.mjs) ortaktır; eşikler burada sabitlenir ki ikisi ayrışmasın.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KT = req("../../sites/app.socialmediacorner.co/assets/aivideo-kabuk-tekrar.js");
const OZ = req("../../sites/app.socialmediacorner.co/assets/aivideo-ozel.js");
const KT_KAYNAK = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-kabuk-tekrar.js", import.meta.url), "utf8");

const gec = (ms) => new Promise((r) => setTimeout(r, ms));
function yanitYap(s, y) { return { ok: s >= 200 && s < 300, status: s, json: () => Promise.resolve(y) }; }
function topla(degerler) { const d = KT.yeni(); degerler.forEach((v) => KT.ekle(d, { atlanan_oge: v, kural: 0 })); return d; }

test("F12-7f karar modülü: sabitler, HATA_KODU ile aynı kod, DOM/ağ yok", () => {
  assert.equal(KT.HATA, "kabuk:atlanan");
  assert.ok(OZ.HATA_KODU.includes(KT.HATA), "istemci beyaz listesi sunucuyla aynı kodu taşır");
  assert.equal(KT.KARE_ESIK, 0.25);
  assert.equal(KT.POZ_MIN, 2);
  assert.equal(KT.KARE_YETER, 12);
  assert.equal(KT.ORNEK_SAYI, 12);
  assert.ok(!/\b(document|fetch|XMLHttpRequest|setTimeout|localStorage)\b/.test(KT_KAYNAK.replace(/\/\*[\s\S]*?\*\//g, "")), "saf modül");
});

test("F12-7f deger: atlanan_oge − kural; atlanan_oge yoksa atlanan − kural; ölçüm yoksa null; negatif 0", () => {
  assert.equal(KT.deger({ atlanan_oge: 5, kural: 2, atlanan: 40 }), 3);
  assert.equal(KT.deger({ atlanan: 4, kural: 1 }), 3);
  assert.equal(KT.deger({ atlanan: 4 }), 4);
  assert.equal(KT.deger({ atlanan_oge: 1, kural: 3 }), 0);
  assert.equal(KT.deger({ atlanan_oge: 2, kural: -5 }), 2, "negatif kural sayılmaz");
  assert.equal(KT.deger({ atlanan_oge: Infinity, atlanan: 2 }), 2);
  assert.equal(KT.deger({}), null);
  assert.equal(KT.deger(null), null);
  assert.equal(KT.deger("x"), null);
  const d = KT.yeni();
  KT.ekle(d, {}); KT.ekle(d, null);
  assert.equal(d.kare, 0, "ölçümsüz kare sayılmaz");
  KT.ekle(d, { atlanan_oge: 3 }); KT.ekle(d, { atlanan_oge: 0 });
  assert.deepEqual(d, { kare: 2, pozitif: 1, top: 3, netMax: 3 });
});

test("F12-7f karar: 12 kareden önce bekle; pozitif ≥ max(2, ceil(0,25·kare)) → tekrar; altı → yok", () => {
  assert.equal(KT.esik(1), 2);
  assert.equal(KT.esik(8), 2);
  assert.equal(KT.esik(12), 3);
  assert.equal(KT.esik(13), 4);
  assert.equal(KT.esik(40), 10);
  assert.equal(KT.karar(topla(Array(11).fill(5))), "bekle", "giriş kareleri tek başına karar vermez");
  assert.equal(KT.karar(null), "bekle");
  assert.equal(KT.karar(topla([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0])), "tekrar", "12 karede 3 pozitif = %25");
  assert.equal(KT.karar(topla([9, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), "yok", "2/12 kalıcı değil (geçici sıçrama)");
  assert.equal(KT.karar(topla([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), "yok", "13 karede eşik 4");
  assert.equal(KT.karar(topla(Array(12).fill(0))), "yok");
  assert.equal(KT.kalici(topla([1, 1])), true, "az kare: en az 2 pozitif");
  assert.equal(KT.kalici(topla([1, 0])), false);
  assert.equal(KT.kalici(KT.yeni()), false);
});

test("F12-7f iyiMi: yalnız kalıcı atlama azaldıysa yeni kod tutulur; eşitlik eskide kalır; ölçümsüz yeni kod tutulmaz", () => {
  const kotu = topla([2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0]);
  assert.ok(KT.kaliciDeger(kotu) > 0);
  assert.equal(KT.iyiMi(kotu, topla(Array(12).fill(0))), true);
  assert.equal(KT.iyiMi(kotu, topla([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), true, "kalıcılık eşiğinin altı = 0");
  assert.equal(KT.iyiMi(kotu, topla([2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0])), false, "eşitlik: eski kalır");
  assert.equal(KT.iyiMi(kotu, topla([3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0])), false, "daha kötü");
  assert.equal(KT.iyiMi(kotu, topla([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0])), true, "aynı oran, daha az öğe");
  assert.equal(KT.iyiMi(kotu, KT.yeni()), false, "yeni kod ölçülemediyse eski kalır");
  assert.equal(KT.iyiMi(null, topla([0])), false);
  assert.deepEqual(KT.ozet(kotu), { kare: 12, pozitif: 6, top: 12, net: 1, netMax: 2, deger: 1 });
  assert.equal(KT.ozet(null), null);
});

test("F12-7f oynat: koşum aracı aynası istemci izle() adımlarıyla aynı (ekle → karar, ilk 'tekrar' karesi)", () => {
  const seri = [0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1].map((v) => ({ atlanan_oge: v, atlanan: v + 5, kural: 0 }));
  const el = KT.yeni();
  let ilk = -1;
  seri.forEach((ol, i) => { KT.ekle(el, ol); if (ilk < 0 && KT.karar(el) === "tekrar") ilk = i; });
  const o = KT.oynat(seri);
  assert.deepEqual(o.d, el);
  assert.equal(o.tetik, ilk);
  assert.equal(o.tetik, 11, "12. karede (KARE_YETER) 5/12 pozitif ≥ eşik 3");
  assert.equal(KT.oynat(Array(30).fill({ atlanan_oge: 0, kural: 0 })).tetik, -1);
  assert.equal(KT.oynat(null).tetik, -1);
  assert.equal(KT.oynat([{ atlanan: 3, kural: 2 }, { kural: 1 }]).d.kare, 1, "atlanan_oge yoksa atlanan − kural; ölçümsüz kare sayılmaz");
  const once = topla([2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0]), sonra = topla([1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  const yeniden = (z) => ({ kare: z.kare, pozitif: z.pozitif, top: z.top, netMax: z.netMax });
  assert.equal(KT.iyiMi(yeniden(KT.ozet(once)), yeniden(KT.ozet(sonra))), KT.iyiMi(once, sonra), "olay özetinden iyiMi birebir");
});

test("F12-7f adlar: grup türü + anlamlı ad, işlem kayıtları 'çizim'; tekil, ≤8, ≤24 karakter, tırnak/denetim karakteri yok", () => {
  assert.deepEqual(KT.adlar([
    { yer: "metin", tur: "ikon", ad: "yildiz" },
    { yer: "metin", tur: "ikon", ad: "yildiz" },
    { yer: "disi", tur: "daire", ad: "daire" },
    { yer: "disi", tur: "kutu", ad: "?" },
    { yer: "metin", tur: "fillRect", ad: "x" },
    { yer: "metin", tur: "arc", ad: "y" },
    { yer: "metin", tur: "sekil", ad: "o\"k<b>\u0007\n" },
  ]), ["ikon yildiz", "daire", "kutu", "çizim", "sekil okb"]);
  const cok = Array.from({ length: 30 }, (_, i) => ({ tur: "ikon", ad: "a" + i }));
  assert.equal(KT.adlar(cok).length, KT.AD_MAX);
  assert.ok(KT.adlar([{ tur: "halka", ad: "ş".repeat(80) }])[0].length <= 24);
  assert.deepEqual(KT.adlar(null), []);
  assert.deepEqual(KT.adlar([null, 3, "x", { tur: 5, ad: {} }]), ["çizim"]);
});

test("F12-7f zamanlar: eşit aralıklı, fps'e yuvarlı, tekil, sahne süresinin içinde", () => {
  const t = KT.zamanlar(4, 30, 12);
  assert.equal(t.length, 12);
  assert.ok(t.every((x) => x >= 0 && x < 4 && Math.abs(x * 30 - Math.round(x * 30)) < 1e-9));
  assert.ok(t.every((x, i) => i === 0 || x > t[i - 1]));
  assert.deepEqual(KT.zamanlar(0, 30, 12), [0]);
  assert.ok(KT.zamanlar(0.1, 30, 12).length <= 3, "kısa sahne: tekil kareler");
  assert.ok(KT.zamanlar(0.1, 30, 12).every((x) => x < 0.1));
  assert.equal(KT.zamanlar(4, NaN, 0).length, KT.ORNEK_SAYI);
});

/* ---------- aivideo-ozel.js önizleme akışı (sahte kabuk) ---------- */
function eleman(at) {
  const a = { ...at };
  return { textContent: "", a, setAttribute(k, v) { a[k] = String(v); }, removeAttribute(k) { delete a[k]; }, getAttribute(k) { return a[k] ?? null; } };
}
function kurulum({ cevap, eskiDeger = 2, yeniDeger = 0, yeniHazir = "hazir", film: filmVer }) {
  const gonderilen = [], kayitlar = [], olcler = [];
  const w = {
    console: { warn() {}, info(m) { kayitlar.push(m); } },
    TextEncoder, AbortController, crypto: globalThis.crypto,
    localStorage: { getItem: () => null, setItem() {} },
    SmcAvKabukTekrar: KT,
    fetch(url, o) {
      const g = JSON.parse(o.body);
      if (url.endsWith("/gen/quota")) return Promise.resolve(yanitYap(200, {}));
      gonderilen.push(g);
      return Promise.resolve(cevap(g));
    },
  };
  const c = {
    w, EN: false, T: (tr) => tr, el: () => { throw new Error("DOM yok"); }, uid: (p) => p + "1",
    sayi: (v) => (typeof v === "number" && Number.isFinite(v) ? v : null), duyur() {}, hataYazi: (e) => String(e && e.kod),
    HATA: {}, aiAcik: () => true, api: "https://api.example", jeton: () => "tok", ornek: false,
    S: { OZEL_KOD_MAX: 12288, TEKNIK_RE: /^[a-z]{2,3}$/, ozelId: (s, i) => "s" + i + "_" + s.ozel.kod_id },
    M: { olcuSec: () => ({ w: 1080, h: 1920 }) }, FPS: 30,
  };
  const dinle = {};
  let yuklemeler = 0;
  const durumlar = {};
  w.SmcAvSahne = {
    ac: () => Promise.resolve(),
    yukle: (l) => { yuklemeler++; const r = {}; l.forEach((x) => { r[x.id] = { ok: true }; durumlar[x.id] = "hazir"; }); return Promise.resolve(r); },
    on: (t, f) => { dinle[t] = f; return () => { delete dinle[t]; }; },
    kapat() {},
    sahnelerYap: (f) => f.sahneler.map((s, i) => ({ id: "s" + i + "_" + s.ozel.kod_id, i, sure: 4, kod: s.ozel.kod })),
    projeYap: () => ({ film: 1 }),
    /* yeniHazir: "hazir" | "yedek" (host yeni kodu yedeğe düşürdü) | "sure" (13 sn bekleme doldu; host durumu değişmedi) */
    durum: (id) => (id.endsWith("_600") && yeniHazir !== "hazir" ? (yeniHazir === "sure" ? "bekliyor" : "yedek") : durumlar[id]),
    hazirBekle: () => Promise.resolve(yeniHazir === "sure" ? "yedek" : yeniHazir),
    olc: (id, t, en, boy, opt) => {
      olcler.push({ id, t, en, boy, den: !!(opt && opt.denetim) });
      const v = id.endsWith("_600") ? yeniDeger : eskiDeger;
      return Promise.resolve({ olcum: { atlanan_oge: v, kural: 0, atlanan: v * 3 }, atlamalar: opt && opt.denetim ? [{ yer: "metin", tur: "ikon", ad: "yildiz" }, { yer: "disi", tur: "fillRect", ad: "" }] : [] });
    },
  };
  const rozet = eleman({ "data-ozel-rozet": "s0_10" }), not = eleman({ "data-ozel-id": "s0_10" });
  const liste = { querySelector(sel) {
    const m = /^\[(data-ozel-(?:rozet|id))="([^"]+)"\]$/.exec(sel);
    return m ? [rozet, not].find((e) => e.a[m[1]] === m[2]) || null : null;
  } };
  const o = OZ.kur(c);
  o.ayarla({ kalan: 0 });
  const film = filmVer || { sahneler: [{ tur: "ozel", ozel: { kod_id: 10, kod: "eski", teknik: "cv" } }, { tur: "ozel", ozel: { kod_id: 11, kod: "diger", teknik: "cv" } }] };
  const P = { id: "pk", film, oran: "9:16" };
  const N = o.onizleme({ P: () => P, oy: () => ({ cal: true }), liste: () => liste, ciz() {} });
  return { N, film, dinle, gonderilen, kayitlar, olcler, rozet, not, yuklemeler: () => yuklemeler };
}
async function bekle(n = 60) { for (let j = 0; j < n; j++) await gec(0); }
async function kareler(k, id, v, n) { for (let j = 0; j < n; j++) k.dinle.kare({ id, olcum: { atlanan_oge: v, kural: 0 } }); await bekle(); }
const sahneIstek = (k) => k.gonderilen.filter((g) => g.mod === "sahne");
const sonuclar = (k) => k.gonderilen.filter((g) => g.mod === "sahne_sonuc").map((g) => [g.kod_id, g.ok, g.hata]);
const olaylar = (k) => k.kayitlar.filter((m) => m.startsWith("[kalite] ")).map((m) => JSON.parse(m.slice(9)));

test("F12-7f akış: kalıcı atlama → eski kod örneklenir → tek tekrar (onceki_hata + adlar, onceki_kod yok) → yeni kod daha iyi → tutulur", async () => {
  const k = kurulum({ cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: true, kod_id: 600, kod: "yeni", teknik: "cv" } : { ok: true }) });
  k.N.yukle();
  await bekle();
  assert.deepEqual(sonuclar(k), [[10, true, undefined], [11, true, undefined]]);
  await kareler(k, "s0_10", 2, 11);
  assert.equal(sahneIstek(k).length, 0, "12 kareden önce karar yok");
  await kareler(k, "s1_11", 0, 30);
  assert.equal(sahneIstek(k).length, 0, "atlaması olmayan sahne tekrar istemez");
  k.dinle.kare({ id: "s0_10", olcum: { atlanan_oge: 2, kural: 0 } });
  assert.equal(k.rozet.textContent, "Düzeltiliyor…");
  assert.equal(k.rozet.a["aria-busy"], "true");
  await bekle(120);
  const t = sahneIstek(k);
  assert.equal(t.length, 1, "sahne başına tek tekrar");
  assert.deepEqual(t[0], { mod: "sahne", kabuk: 3, proje_id: "pk", sahne_i: 0, tekrar: true, onceki_hata: "kabuk:atlanan", onceki_adlar: ["ikon yildiz", "çizim"] });
  assert.ok(!("onceki_kod_id" in t[0]) && !("onceki_kod" in t[0]));
  const eski = k.olcler.filter((x) => x.id === "s0_10"), yeni = k.olcler.filter((x) => x.id === "s0_600");
  assert.equal(eski.length, 12);
  assert.deepEqual(yeni.map((x) => x.t), eski.map((x) => x.t), "eski ve yeni kod aynı anlarda ölçülür");
  assert.ok(eski.every((x) => x.en === 1080 && x.boy === 1920));
  assert.equal(eski.filter((x) => x.den).length, 1, "ad dökümü adlar bulunana dek");
  assert.equal(k.film.sahneler[0].ozel.kod, "yeni");
  assert.equal(k.film.sahneler[0].ozel.kod_id, 600);
  assert.deepEqual(sonuclar(k).slice(2), [[600, true, undefined]], "yeni kod karşılaştırmadan SONRA ok:true yazılır (bir kez)");
  const ev = olaylar(k);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].ev, "tekrar");
  assert.equal(ev[0].tut, true);
  assert.equal(ev[0].once.pozitif, 12);
  assert.equal(ev[0].sonra.pozitif, 0);
  assert.equal(k.rozet.a["aria-busy"], undefined);
  assert.equal(k.rozet.a["data-ozel-rozet"], "s0_600", "rozet yeni sahne kimliğine taşınır");
  assert.equal(k.not.a["data-ozel-id"], "s0_600");
  assert.notEqual(k.rozet.textContent, "Düzeltiliyor…");
  /* yeni kod da atlasa bile ikinci tekrar YOK */
  await kareler(k, "s0_600", 5, 40);
  await bekle(60);
  assert.equal(sahneIstek(k).length, 1, "asla iki kez");
  k.N.kapat();
});

test("F12-7f akış: yeni kod iyileştirmezse eski koda dönülür (sahne_sonuc ok:false kabuk:geri), ikinci tekrar yok", async () => {
  const k = kurulum({ yeniDeger: 2, cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: true, kod_id: 600, kod: "yeni", teknik: "sv" } : { ok: true }) });
  k.N.yukle();
  await bekle();
  await kareler(k, "s0_10", 3, 12);
  await bekle(150);
  assert.equal(sahneIstek(k).length, 1);
  assert.equal(k.film.sahneler[0].ozel.kod, "eski");
  assert.equal(k.film.sahneler[0].ozel.kod_id, 10);
  assert.equal(k.film.sahneler[0].ozel.teknik, "cv");
  assert.deepEqual(sonuclar(k).filter((x) => x[0] === 600), [[600, false, "kabuk:geri"]], "yeni satır sunucuda 'hata' olur; önbellek eski kodu verir");
  const ev = olaylar(k);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tut, false);
  assert.ok(k.yuklemeler() >= 3, "ilk + yeni kod + eski koda dönüş");
  assert.equal(k.rozet.a["data-ozel-rozet"], "s0_10");
  await kareler(k, "s0_10", 3, 30);
  await bekle(60);
  assert.equal(sahneIstek(k).length, 1, "dönülen eski kod yeniden tekrar istemez");
  k.N.kapat();
});

test("F12-7f akış: örnekleme kalıcılığı doğrulamazsa istek yok; sunucu tekrarı başarısızsa eski kod kalır; yeni kod hazır olmazsa geri dönülür", async () => {
  /* a) olay akışı kalıcı dedi ama aynı anlardaki örnekleme demedi */
  const a = kurulum({ eskiDeger: 0, cevap: () => yanitYap(200, { ok: true }) });
  a.N.yukle(); await bekle();
  await kareler(a, "s0_10", 2, 12);
  await bekle(60);
  assert.equal(sahneIstek(a).length, 0);
  assert.equal(olaylar(a)[0].neden, "dogrulanmadi");
  assert.equal(a.rozet.a["aria-busy"], undefined);
  await kareler(a, "s0_10", 2, 30);
  assert.equal(sahneIstek(a).length, 0, "doğrulanmayan sahne de bir kez denenir");
  a.N.kapat();
  /* b) sunucu tekrarı LLM hatası: yedeğe düşmez, eski kod kalır */
  const b = kurulum({ cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: false, error: "llm_hata", yedek: false, kabuk_tekrar: true } : { ok: true }) });
  b.N.yukle(); await bekle();
  const y0 = b.yuklemeler();
  await kareler(b, "s0_10", 2, 12);
  await bekle(80);
  assert.equal(sahneIstek(b).length, 1);
  assert.equal(b.film.sahneler[0].ozel.kod, "eski");
  assert.equal(b.yuklemeler(), y0, "yeniden yükleme yok");
  assert.equal(olaylar(b)[0].neden, "llm_hata");
  b.N.kapat();
  /* c) yeni kod kabukta hazır olmadı (yedek) → eski koda dönülür */
  const cc = kurulum({ yeniHazir: "yedek", cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: true, kod_id: 600, kod: "yeni", teknik: "cv" } : { ok: true }) });
  cc.N.yukle(); await bekle();
  await kareler(cc, "s0_10", 2, 12);
  await bekle(150);
  assert.equal(cc.film.sahneler[0].ozel.kod_id, 10);
  assert.deepEqual(sonuclar(cc).filter((x) => x[0] === 600), [[600, false, "kabuk:geri"]]);
  assert.equal(olaylar(cc)[0].neden, "yedek");
  cc.N.kapat();
});

test("F12-7f inceleme: sunucu aynı kodu (ebeveyn ya da aynı kod_id) döndürürse yeniden yükleme, ölçüm ve kabuk:geri yok", async () => {
  for (const z of [{ ok: true, kod_id: 10, kod: "eski", teknik: "cv", kaynak: "ebeveyn" }, { ok: true, kod_id: 10, kod: "eski", teknik: "cv" }]) {
    const k = kurulum({ cevap: (g) => yanitYap(200, g.mod === "sahne" ? z : { ok: true }) });
    k.N.yukle(); await bekle();
    const y0 = k.yuklemeler();
    await kareler(k, "s0_10", 2, 12);
    await bekle(150);
    assert.equal(sahneIstek(k).length, 1);
    assert.equal(k.yuklemeler(), y0, "yeniden yükleme yok");
    assert.equal(k.olcler.filter((x) => x.id === "s0_10").length, 12, "yalnız eski kodun ölçümü");
    assert.deepEqual(sonuclar(k).filter((x) => x[2] === "kabuk:geri"), [], "ebeveyn satırına kabuk:geri yazılmaz");
    assert.equal(k.film.sahneler[0].ozel.kod_id, 10);
    assert.equal(olaylar(k)[0].neden, "ayni_kod");
    assert.equal(k.rozet.a["aria-busy"], undefined);
    k.N.kapat();
  }
});

test("F12-7f inceleme: kabuk:geri ağ hatasında bir kez yeniden denenir; 4xx yeniden denenmez", async () => {
  for (const [hata, beklenen] of [[() => Promise.reject(new TypeError("ag")), 2], [() => Promise.resolve(yanitYap(404, { error: "not_found" })), 1]]) {
    let geri = 0;
    const k = kurulum({ yeniDeger: 2, cevap: (g) => {
      if (g.mod === "sahne") return yanitYap(200, { ok: true, kod_id: 600, kod: "yeni", teknik: "cv" });
      if (g.hata === "kabuk:geri" && ++geri === 1) return hata();
      return yanitYap(200, { ok: true });
    } });
    k.N.yukle(); await bekle();
    await kareler(k, "s0_10", 3, 12);
    await bekle(150);
    await gec(2200); await bekle();
    assert.equal(k.film.sahneler[0].ozel.kod_id, 10);
    assert.equal(sonuclar(k).filter((x) => x[2] === "kabuk:geri").length, beklenen);
    k.N.kapat();
  }
});

test("F12-7f inceleme 2: sunucu kabuk tekrarını 400/ağ hatasıyla reddederse OTO bırakılır; sonraki host hatası tek otomatik onarımı (hataTekrar) yine tetikler", async () => {
  for (const ret of [() => Promise.resolve(yanitYap(400, { error: "bad_input", field: "onceki_hata" })), () => Promise.reject(new TypeError("ag"))]) {
    let n = 0;
    const k = kurulum({ cevap: (g) => {
      if (g.mod === "sahne" && g.onceki_hata === "kabuk:atlanan") { n++; return ret(); }
      if (g.mod === "sahne") return yanitYap(200, { ok: true, kod_id: 700, kod: "onarim", teknik: "cv" });
      return yanitYap(200, { ok: true });
    } });
    k.N.yukle(); await bekle();
    await kareler(k, "s0_10", 2, 12);
    await bekle(150);
    assert.equal(n, 1);
    assert.equal(k.film.sahneler[0].ozel.kod_id, 10);
    assert.equal(k.rozet.a["aria-busy"], undefined);
    k.dinle.yedek({ id: "s0_10", neden: "zaman" });
    await bekle(150);
    const t = sahneIstek(k);
    assert.equal(t.length, 2, JSON.stringify(t));
    assert.deepEqual(t[1], { mod: "sahne", kabuk: 3, proje_id: "pk", sahne_i: 0, tekrar: true, onceki_kod_id: 10, onceki_hata: "zaman" });
    assert.equal(k.film.sahneler[0].ozel.kod_id, 700, "onarım kodu yazılır");
    /* kabuk tekrarı yine bir kez: yeni kod da atlasa istek yok */
    await kareler(k, "s0_700", 3, 30); await bekle(60);
    assert.equal(sahneIstek(k).filter((g) => g.onceki_hata === "kabuk:atlanan").length, 1);
    k.N.kapat();
  }
});

test("F12-7f inceleme 2: sunucu tekrarı kabul ettiyse (kabuk_tekrar LLM hatası) host hatası ikinci otomatik tekrar açmaz", async () => {
  const k = kurulum({ cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: false, error: "llm_hata", yedek: false, kabuk_tekrar: true } : { ok: true }) });
  k.N.yukle(); await bekle();
  await kareler(k, "s0_10", 2, 12);
  await bekle(150);
  k.dinle.yedek({ id: "s0_10", neden: "zaman" });
  await bekle(150);
  assert.equal(sahneIstek(k).length, 1, "sahne başına tek otomatik tekrar");
  k.N.kapat();
});

test("F12-7f inceleme 2: sunucu ön koşulu aynası — yaratıcı olmayan filmde ve klipli sahnede ölçüm/istek yok", async () => {
  const standart = { sahneler: [{ tur: "metin", ozel: { kod_id: 9, kod: "x" } }, { tur: "ozel", ozel: { kod_id: 10, kod: "eski", teknik: "cv" } }, { tur: "kapanis", ozel: { kod_id: 12, kod: "y" } }] };
  const klipli = { sahneler: [{ tur: "ozel", klip: "pexels:1", ozel: { kod_id: 10, kod: "eski", teknik: "cv" } }, { tur: "ozel", ozel: { kod_id: 11, kod: "diger", teknik: "cv" } }] };
  for (const [film, id] of [[standart, "s1_10"], [klipli, "s0_10"]]) {
    const k = kurulum({ film, cevap: () => yanitYap(200, { ok: true }) });
    k.N.yukle(); await bekle();
    await kareler(k, id, 3, 20);
    await bekle(80);
    assert.equal(sahneIstek(k).length, 0);
    assert.equal(k.olcler.length, 0, "ölçüm karesi çizilmez");
    assert.equal(olaylar(k).length, 0);
    k.N.kapat();
  }
});

test("F12-7f inceleme 2: yeni kod 13 sn içinde hazır olmazsa (host yedeğe düşürmedi) eski koda dönülür ama satır 'hata' yapılmaz (kabuk:sure)", async () => {
  const k = kurulum({ yeniHazir: "sure", cevap: (g) => yanitYap(200, g.mod === "sahne" ? { ok: true, kod_id: 600, kod: "yeni", teknik: "cv" } : { ok: true }) });
  k.N.yukle(); await bekle();
  await kareler(k, "s0_10", 2, 12);
  await bekle(150);
  assert.equal(k.film.sahneler[0].ozel.kod_id, 10);
  assert.deepEqual(sonuclar(k).filter((x) => x[0] === 600), [], "kabuk:geri yazılmaz");
  assert.equal(olaylar(k)[0].neden, "kabuk:sure");
  assert.equal(k.rozet.a["aria-busy"], undefined);
  k.N.kapat();
});
