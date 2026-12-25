// node --test src/editor-ai-onarim.test.mjs — 25.12 Editör AI "kullanılabilir bir kurgu çıkaramadı" (ai_bos) düzeltmesi:
// - olay-log.js: tek satır JSON olay, kişisel veri süzgeci (yasak alan adları, kod biçimli olmayan değerler), kimliksiz rota anahtarı.
// - editor-ai.js temizleyicileri: her ai_bos nedeni (iz.neden) ve deterministik onarımlar (kaynak yazımı / sıra adı / revize id'si,
//   milisaniye, tahmini sıra eşlemesi ve süre dışı kaydırma yalnız aksi hâlde boş kalırken, revize'de süzgece takılan metnin korunması).
// - Canlı proje 2'nin yapısında (1 kilitsiz klip + 3 kilitsiz metin, 25.12'deki iki revize çağrısı) olası dallar.
// Gerçek ağ / LLM yok; yalnız saf fonksiyonlar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

await import("./platform.js"); // editor.js ↔ editor-ai.js döngüsü: diğer editör testleri gibi önce platform
const { olayLog, olaySatiri, yolAnahtar } = await import("./olay-log.js");
const { editorAiGirdi, editorAiTemizle, editorRevizeGirdi, editorRevizeTemizle } = await import("./editor-ai.js");

const ozetKlip = (id, sure = 20) => ({ kaynak: `varlik:${id}`, sure, en: 1080, boy: 1920, not: "", sessiz: [], sahne: [] });
const g3 = () => editorAiGirdi({ surum: 1, not: { amac: "Yeni ürün", hedef_sn: 30, ton: "samimi", platform: "instagram" }, klipler: [ozetKlip(7), ozetKlip(8), ozetKlip(9, 8.5)] });
const kurguCikti = klipler => ({ klipler, metinler: [], gecisler: [], baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" } });

// ---- olay-log.js ----
test("olayLog: tek satır JSON, olay/kod önde; sayı, mantıksal ve kod biçimli dizge yazılır", () => {
  const satir = [], eski = console.log;
  console.log = s => satir.push(s);
  try {
    const o = olayLog("ai_bos", { oz: "editor_revize", neden: "degismedi", model: "claude-sonnet-5-5", mk: 1, oran: 0.33333, var: true });
    assert.deepEqual(o, { olay: "hata", kod: "ai_bos", oz: "editor_revize", neden: "degismedi", model: "claude-sonnet-5-5", mk: 1, oran: 0.333, var: true });
    olayLog("editor_ai_onarim", { on_id: 1 }, "onarim");
  } finally { console.log = eski; }
  assert.equal(satir.length, 2);
  assert.ok(!satir[0].includes("\n"));
  assert.deepEqual(JSON.parse(satir[0]).kod, "ai_bos");
  assert.deepEqual(JSON.parse(satir[1]), { olay: "onarim", kod: "editor_ai_onarim", on_id: 1 });
});

test("olayLog: KİŞİSEL VERİ YOK — yasak alan adları, e-posta, serbest metin, kimlik ve uzun dizge satıra düşmez", () => {
  const o = olaySatiri("ai_bos", {
    uid: 42, user_id: 42, kullanici: 42, eposta: "a@b.co", email: "a@b.co", metin: "Merhaba", istem: "x", not: "y", istek: "kısalt", ad: "Berkay",
    ip: "10.0.0.1", anahtar: "k", token: "t", prompt: "p", body: "b",
    alan1: "a@b.co", alan2: "merhaba dünya", alan3: "Kısa", alan4: "x".repeat(81), alan5: { ic: 1 }, alan6: [1], alan7: NaN, alan8: Infinity,
    "Buyuk": 1, "bosluk alan": 1, olay: "x", kod: "y", neden: "degismedi", sayi: 3,
  });
  assert.deepEqual(o, { olay: "hata", kod: "ai_bos", neden: "degismedi", sayi: 3 });
  const s = JSON.stringify(o);
  for (const yasak of ["@", "Merhaba", "Berkay", "10.0.0.1", "kısalt", "dünya", "42"]) assert.ok(!s.includes(yasak), yasak);
  // kod / olay da kod biçiminde olmalı
  assert.equal(olaySatiri("serbest metin kodu", {}).kod, "gecersiz");
  assert.equal(olaySatiri("x", {}, "a b").olay, "hata");
});

test("yolAnahtar: kimlik içeren parça :id, sorgu atılır, kısa", () => {
  assert.equal(yolAnahtar("/app/editor/123/ai"), "/app/editor/:id/ai");
  assert.equal(yolAnahtar("/publish/media/ab12cd34ef"), "/publish/media/:id");
  assert.equal(yolAnahtar("/gen/aivideo"), "/gen/aivideo");
  assert.equal(yolAnahtar("/app/varlik/ç@x/sil?e=a@b.co"), "/app/varlik/:id/sil");
  assert.equal(yolAnahtar("/" + "a".repeat(30)), "/:id");
  assert.ok(yolAnahtar("/a/b/c/d/e/f/g/h/i/j").split("/").length <= 9);
});

// ---- E3 kurgu: ai_bos nedenleri ----
test("kurgu nedenleri: nesne_degil, klip_yok, kaynak_eslesmedi, aralik_gecersiz, sure_kirpma", () => {
  const g = g3();
  const neden = (obj, gg = g) => { const iz = {}; assert.equal(editorAiTemizle(obj, gg, iz), null); return iz.neden; };
  assert.equal(neden(null), "nesne_degil");
  assert.equal(neden("[]"), "nesne_degil");
  assert.equal(neden(kurguCikti([])), "klip_yok");
  assert.equal(neden({ klipler: [1, "x", null] }), "kaynak_eslesmedi");
  assert.equal(neden(kurguCikti([{ kaynak: "varlik:7", araliklar: [] }, { kaynak: "varlik:8", araliklar: [[5, 2]] }])), "aralik_gecersiz");
  // hedef süre kırpması (girdi denetimini atlayan el yapımı g: hedef 0) hepsini siler
  assert.equal(neden(kurguCikti([{ kaynak: "varlik:7", araliklar: [[0, 3]] }]), { ...g, not: { ...g.not, hedef_sn: 0 } }), "sure_kirpma");
});

// ---- E3 kurgu: kesin onarımlar ----
test("kurgu onarımı: kaynak yazımı (Varlık: 8, varlik_9, 7) ve sıra adı (k1 / klip 2, k0 varsa sıfırdan)", () => {
  const g = g3();
  const iz = {};
  const k = editorAiTemizle(kurguCikti([
    { kaynak: "Varlık: 8", araliklar: [[0, 3]] }, { kaynak: "varlik_9", araliklar: [[0, 2]] }, { kaynak: " 7 ", araliklar: [[1, 4]] },
  ]), g, iz);
  assert.deepEqual(k.klipler.map(x => x.kaynak), ["varlik:8", "varlik:9", "varlik:7"]);
  assert.equal(iz.on_ad, 3);
  assert.equal(iz.neden, undefined);
  const s1 = editorAiTemizle(kurguCikti([{ kaynak: "k1", araliklar: [[0, 3]] }, { kaynak: "Klip 3", araliklar: [[0, 2]] }]), g);
  assert.deepEqual(s1.klipler.map(x => x.kaynak), ["varlik:7", "varlik:9"]);
  const s0 = editorAiTemizle(kurguCikti([{ kaynak: "k0", araliklar: [[0, 3]] }, { kaynak: "k2", araliklar: [[0, 2]] }]), g);
  assert.deepEqual(s0.klipler.map(x => x.kaynak), ["varlik:7", "varlik:9"]);
  // tam eşleşen kaynak her zaman önce; onarım aynı kaynağı ikinci kez veremez
  const ayni = editorAiTemizle(kurguCikti([{ kaynak: "varlik:7", araliklar: [[0, 3]] }, { kaynak: "7", araliklar: [[5, 8]] }]), g);
  assert.deepEqual(ayni.klipler, [{ kaynak: "varlik:7", araliklar: [[0, 3]] }]);
});

test("kurgu onarımı: milisaniye yalnız saniye olarak hiç klip / metin kalmıyorsa saniyeye çevrilir; saniye taşması kıstırılır", () => {
  const g = g3();
  const iz = {};
  const k = editorAiTemizle({
    ...kurguCikti([{ kaynak: "varlik:7", araliklar: [[1500, 6500]] }, { kaynak: "varlik:8", araliklar: [[8000, 12000]] }]),
    metinler: [{ t_bas: 500, t_bit: 3000, metin: "Yeni ürün" }, { t_bas: 4000, t_bit: 7000, metin: "Hemen dene" }],
  }, g, iz);
  assert.deepEqual(k.klipler.map(x => x.araliklar), [[[1.5, 6.5]], [[8, 12]]]);
  assert.deepEqual(k.metinler, [{ t_bas: 0.5, t_bit: 3, metin: "Yeni ürün" }, { t_bas: 4, t_bit: 7, metin: "Hemen dene" }]);
  assert.equal(iz.on_ms, 2);
  assert.equal(iz.on_metin_ms, 1);
  // başka geçerli klip varken milisaniye görünen klip onarılmaz (atılır; eski davranış)
  const karma = editorAiTemizle(kurguCikti([{ kaynak: "varlik:7", araliklar: [[1500, 6500]] }, { kaynak: "varlik:9", araliklar: [[0, 4]] }]), g, {});
  assert.deepEqual(karma.klipler, [{ kaynak: "varlik:9", araliklar: [[0, 4]] }]);
  // 8,5 sn'lik klipte [0, 15] saniye taşmasıdır (ms değil): kıstırılır
  const t = editorAiTemizle(kurguCikti([{ kaynak: "varlik:9", araliklar: [[0, 15]] }]), g, {});
  assert.deepEqual(t.klipler[0].araliklar, [[0, 8.5]]);
  const t2 = editorAiTemizle(kurguCikti([{ kaynak: "varlik:7", araliklar: [[15, 99]] }]), g, {});
  assert.deepEqual(t2.klipler[0].araliklar, [[15, 20]]);
});

// İnceleme B1: süreyi taşan saniye ya da "sona kadar" 999 milisaniye sayılmaz (eskisi gibi kıstırılır; aralıklar 1000'e bölünmez)
test("kurgu B1: taşan saniye / 999 kıstırılır — [[30,120]] 45 sn, [[0,5],[10,15],[40,999]] 60 sn, metin t_bit 999", () => {
  const g = editorAiGirdi({ surum: 1, not: { amac: "Yeni ürün", hedef_sn: 60, ton: "samimi", platform: "instagram" }, klipler: [ozetKlip(7, 45), ozetKlip(8, 60)] });
  const iz1 = {};
  assert.deepEqual(editorAiTemizle(kurguCikti([{ kaynak: "varlik:7", araliklar: [[30, 120]] }]), g, iz1).klipler, [{ kaynak: "varlik:7", araliklar: [[30, 45]] }]);
  assert.equal(iz1.on_ms, 0);
  const iz2 = {};
  const k2 = editorAiTemizle({
    ...kurguCikti([{ kaynak: "varlik:8", araliklar: [[0, 5], [10, 15], [40, 999]] }]),
    metinler: [{ t_bas: 0, t_bit: 4, metin: "Bir" }, { t_bas: 4, t_bit: 8, metin: "İki" }, { t_bas: 20, t_bit: 999, metin: "Üç" }],
  }, g, iz2);
  assert.deepEqual(k2.klipler[0].araliklar, [[0, 5], [10, 15], [40, 60]]);
  assert.deepEqual(k2.metinler, [{ t_bas: 0, t_bit: 4, metin: "Bir" }, { t_bas: 4, t_bit: 8, metin: "İki" }, { t_bas: 20, t_bit: 30, metin: "Üç" }]);
  assert.equal(iz2.on_ms, 0);
  assert.equal(iz2.on_metin_ms, 0);
});

// ---- E3 kurgu: tahmini onarım yalnız aksi hâlde boşken ----
test("kurgu tahmini onarım: hiç kaynak eşlenmezse sıra eşlemesi; tamamen süre dışı aralık klibin sonuna kaydırılır; başka geçerli klip varsa ikisi de yapılmaz", () => {
  const g = g3();
  const iz = {};
  const k = editorAiTemizle(kurguCikti([{ kaynak: "varlik:1001", araliklar: [[0, 3]] }, { kaynak: "varlik:1002", araliklar: [[2, 5]] }]), g, iz);
  assert.deepEqual(k.klipler.map(x => x.kaynak), ["varlik:7", "varlik:8"]);
  assert.equal(iz.on_sira, 2);
  const izK = {};
  const kay = editorAiTemizle(kurguCikti([{ kaynak: "varlik:9", araliklar: [[10, 14]] }]), g, izK);
  assert.deepEqual(kay.klipler, [{ kaynak: "varlik:9", araliklar: [[4.5, 8.5]] }]);
  assert.equal(izK.on_kaydir, 1);
  // geçerli bir klip varken: yabancı kaynak atılır, süre dışı aralık kaydırılmaz (eski davranış)
  const karma = editorAiTemizle(kurguCikti([
    { kaynak: "varlik:7", araliklar: [[0, 3]] }, { kaynak: "varlik:1001", araliklar: [[0, 3]] }, { kaynak: "varlik:9", araliklar: [[10, 14]] },
  ]), g, {});
  assert.deepEqual(karma.klipler, [{ kaynak: "varlik:7", araliklar: [[0, 3]] }]);
});

// ---- E4 revize ----
const rgovde = (o = {}) => ({
  kip: "revize", surum: 1, istek: "Metinleri daha enerjik yap",
  klipler: [ozetKlip(7, 8.53)],
  kurgu: {
    klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]] }],
    metinler: [{ id: "k2", t_bas: 0, t_bit: 3, metin: "Yeni sezon geldi" }, { id: "k3", t_bas: 3, t_bit: 6, metin: "Hemen keşfet" }, { id: "k4", t_bas: 6, t_bit: 8.5, metin: "Profilimize uğra!" }],
    gecisler: [], baslik: "Yeni sezon tanıtımı", muzik_onerisi: { ruh_hali: "enerjik", tempo: "orta" },
  },
  ...o,
});
// canlı proje 2'nin yapısı: 1 kilitsiz klip [0, 8.5] + 3 kilitsiz metin, başlık, müzik (metinler örnek; canlı metin okunmadı)
const g2 = () => editorRevizeGirdi(rgovde());
const ayniCikti = () => { const k = rgovde().kurgu; return { ...k, klipler: k.klipler.map(x => ({ ...x })), metinler: k.metinler.map(x => ({ ...x })) }; };

test("revize nedenleri: nesne_degil, klip_kalmadi, adaylar_gecmedi, suzgec (başlık / metin), degismedi", () => {
  const neden = (obj, g = g2()) => { const iz = {}; assert.equal(editorRevizeTemizle(obj, g, iz), null); return iz; };
  assert.equal(neden(null).neden, "nesne_degil");
  assert.equal(neden({ klipler: [{ id: "", kaynak: "varlik:7", araliklar: [] }], metinler: [], gecisler: [] }).neden, "klip_kalmadi");
  // kilitli klip kalır, tek kilitsiz aday (aralıksız) geçmez
  const kilitli = editorRevizeGirdi(rgovde({ kurgu: { ...rgovde().kurgu, klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]], kilit: true }] } }));
  assert.equal(neden({ klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]] }, { id: "", kaynak: "varlik:7", araliklar: [] }], metinler: [], gecisler: [] }, kilitli).neden, "adaylar_gecmedi");
  const d = neden(ayniCikti());
  assert.equal(d.neden, "degismedi");
  assert.equal(d.sz, 0);
  assert.equal(neden({ ...ayniCikti(), baslik: "3 adımda yeni sezon" }).neden, "suzgec");
  const m = neden({ ...ayniCikti(), metinler: ayniCikti().metinler.map(x => ({ ...x, metin: `%50 indirim ${x.id}` })) });
  assert.equal(m.neden, "suzgec");
  assert.equal(m.on_metin_geri, 3);
});

test("revize: süzgece takılan kilitsiz metin silinmez, girdideki hâli kalır; öbür değişiklik uygulanır", () => {
  const iz = {};
  const c = ayniCikti();
  c.metinler[0] = { ...c.metinler[0], metin: "Yeni sezonda %70 indirim", t_bas: 1, t_bit: 2 };
  c.metinler[1] = { ...c.metinler[1], metin: "Hemen keşfet, kaçırma" };
  const r = editorRevizeTemizle(c, g2(), iz);
  assert.deepEqual(r.kurgu.metinler, [
    { id: "k2", t_bas: 0, t_bit: 3, metin: "Yeni sezon geldi" },
    { id: "k3", t_bas: 3, t_bit: 6, metin: "Hemen keşfet, kaçırma" },
    { id: "k4", t_bas: 6, t_bit: 8.5, metin: "Profilimize uğra!" },
  ]);
  assert.equal(iz.on_metin_geri, 1);
  assert.equal(iz.sz, 1);
});

test("revize onarımı: id'si tanınan klibin bozuk kaynağı, sıra adı, milisaniye; tahmini: konum eşlemesi ve süre dışı kaydırma", () => {
  const id = {};
  const r1 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "k1", araliklar: [[0, 6]] }] }, g2(), id);
  assert.deepEqual(r1.kurgu.klipler, [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 6]] }]);
  assert.equal(id.on_id, 1);
  const ad = {};
  const r2 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "", kaynak: "klip 1", araliklar: [[0, 5]] }] }, g2(), ad);
  assert.deepEqual(r2.kurgu.klipler, [{ id: "ai1", kaynak: "varlik:7", araliklar: [[0, 5]] }]);
  assert.equal(ad.on_ad, 1);
  // kaynak yerine kurgu klibinin id'si (yeni id ile): o klibin kaynağı
  const g5 = editorRevizeGirdi(rgovde({ klipler: [ozetKlip(7, 8.53), ozetKlip(8, 10)], kurgu: { ...rgovde().kurgu, klipler: [{ id: "k1", kaynak: "varlik:8", araliklar: [[0, 4]] }, { id: "k9", kaynak: "varlik:7", araliklar: [[0, 3]] }] } }));
  const idk = {};
  const r6 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "", kaynak: "k9", araliklar: [[1, 5]] }] }, g5, idk);
  assert.deepEqual(r6.kurgu.klipler, [{ id: "ai1", kaynak: "varlik:7", araliklar: [[1, 5]] }]);
  assert.equal(idk.on_id, 1);
  const ms = {};
  const r3 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[1000, 6000]] }] }, g2(), ms);
  assert.deepEqual(r3.kurgu.klipler[0].araliklar, [[1, 6]]);
  assert.equal(ms.on_ms, 1);
  const sira = {};
  const r4 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "", kaynak: "varlik:999", araliklar: [[0, 4]] }] }, g2(), sira);
  assert.deepEqual(r4.kurgu.klipler, [{ id: "ai1", kaynak: "varlik:7", araliklar: [[0, 4]] }]);
  assert.equal(sira.on_sira, 1);
  const kay = {};
  const r5 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[9, 15]] }] }, g2(), kay);
  assert.deepEqual(r5.kurgu.klipler[0].araliklar, [[2.53, 8.53]]);
  assert.equal(kay.on_kaydir, 1);
});

test("revize: kilit kuralı onarımla da delinmez (kilitli klibin kaynağı/aralığı modelden gelmez, kopyası atılır)", () => {
  const g = editorRevizeGirdi(rgovde({
    klipler: [ozetKlip(7, 8.53), ozetKlip(8, 10)],
    kurgu: { ...rgovde().kurgu, klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]], kilit: true }, { id: "k5", kaynak: "varlik:8", araliklar: [[0, 4]] }] },
  }));
  const r = editorRevizeTemizle({
    ...ayniCikti(),
    klipler: [{ id: "k1", kaynak: "varlik:8", araliklar: [[0, 1]] }, { id: "", kaynak: "7", araliklar: [[0, 8.5]] }, { id: "k5", kaynak: "k2", araliklar: [[1, 3]] }],
  }, g, {});
  assert.deepEqual(r.kurgu.klipler, [
    { id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]], kilit: true },
    { id: "k5", kaynak: "varlik:8", araliklar: [[1, 3]] },
  ]);
});

// İnceleme B1 (revize): 20 sn'lik klipte k2 [[6,150]] eskisi gibi [6,20] (sessizce silinmez)
test("revize B1: taşan saniye kıstırılır, milisaniye sayılmaz", () => {
  const g = editorRevizeGirdi(rgovde({
    klipler: [ozetKlip(7, 8.53), ozetKlip(8, 20)],
    kurgu: { ...rgovde().kurgu, klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]] }, { id: "k5", kaynak: "varlik:8", araliklar: [[0, 10]] }] },
  }));
  const iz = {};
  const r = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]] }, { id: "k5", kaynak: "varlik:8", araliklar: [[6, 150]] }] }, g, iz);
  assert.deepEqual(r.kurgu.klipler[1], { id: "k5", kaynak: "varlik:8", araliklar: [[6, 20]] });
  assert.equal(iz.on_ms, 0);
});

// İnceleme B4: id'si tanınan klipte modelin yazdığı varlık adı eski kaynaktan önce; tanınmayan kaynak "kaynak_geri" (degismedi değil)
test("revize B4: {id:k1, kaynak:'Varlık: 8'} klibi 8'e geçirir; uydurma kaynak eski kaynağa döner ve neden kaynak_geri", () => {
  const g = editorRevizeGirdi(rgovde({ klipler: [ozetKlip(7, 8.53), ozetKlip(8, 10)] }));
  const iz = {};
  const r = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "Varlık: 8", araliklar: [[0, 4]] }] }, g, iz);
  assert.deepEqual(r.kurgu.klipler, [{ id: "k1", kaynak: "varlik:8", araliklar: [[0, 4]] }]);
  assert.equal(iz.on_ad, 1);
  assert.equal(iz.on_id_geri, 0);
  const iz2 = {};
  assert.equal(editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "varlik:99", araliklar: [[0, 8.5]] }] }, g, iz2), null);
  assert.equal(iz2.neden, "kaynak_geri");
  assert.equal(iz2.on_id_geri, 1);
  // kaynak boşsa id'nin kaynağı sessizce kullanılır (on_id), aralık değişikliği uygulanır
  const iz3 = {};
  const r3 = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", araliklar: [[0, 5]] }] }, g, iz3);
  assert.deepEqual(r3.kurgu.klipler, [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 5]] }]);
  assert.equal(iz3.on_id, 1);
});

// İnceleme B5: kilitli klip varken tahmini onarım açılmaz ("kilitsizleri sil" + bozuk klip silinmesi istenen klibi geri getirmez)
test("revize B5: kilitli klip varken bozuk kaynaklı aday tahminle eşlenmez", () => {
  const g = editorRevizeGirdi(rgovde({
    klipler: [ozetKlip(7, 8.53), ozetKlip(8, 10)],
    kurgu: { ...rgovde().kurgu, klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]], kilit: true }, { id: "k5", kaynak: "varlik:8", araliklar: [[0, 4]] }] },
  }));
  const iz = {};
  const r = editorRevizeTemizle({ ...ayniCikti(), klipler: [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]] }, { id: "", kaynak: "varlik:1001", araliklar: [[0, 3]] }] }, g, iz);
  assert.deepEqual(r.kurgu.klipler, [{ id: "k1", kaynak: "varlik:7", araliklar: [[0, 8.5]], kilit: true }]);
  assert.equal(iz.on_sira, 0);
});
