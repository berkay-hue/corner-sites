// node --test src/aivideo-pro-metin.test.mjs — vpux216 (GX3.4): Viral Pro "Metni düzelt" sunucusu (POST /gen/aivideo/pro/metin).
// Ücretsiz, LLM'siz: proje JSON'unda yalnız ekran metinleri değişir (durum, puan, sahne kodu, yapı aynı); sınır min(şema, ⌈özgün × 1,15⌉);
// metin güvenliği yönetmen çıktısıyla aynı kural (proDenetle: bağlantı, kod, etiket, kontrol, burç işareti, "sonraki video" kapanışı);
// sahiplik (başkasının işi 404), yalnız bitmiş iş; özgüne dönünce "düzenlendi" kalkar; /pro/is + /pro/liste düzeltilmiş metni verir;
// tekrar/revize girdi.metin'i taşımaz; silme/saklama alanı düşürür; CPU ≤ 10 ms. D1 yerine node:sqlite; gerçek ağ/LLM yok, göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok, ozet } from "./test-sure.mjs";
import { freshDb, d1, call, sahteFetch, akis, isEkle, isOku, hepsiKod, ikili, PALET } from "./aivideo-pro-test-ortam.mjs";
const { genCleanup } = await import("./generate.js");
const { metinAlan, metinSinir, METIN_ALAN_MAX, ozgunBoy } = await import("./aivideo-pro-metin.js");
const { proDenetle, PRO_SINIR } = await import("./aivideo-pro-sema.js");
const { proSahneVeri } = await import("./aivideo-pro-sahne.js");

const METIN = "/gen/aivideo/pro/metin", IS = "/gen/aivideo/pro/is", LISTE = "/gen/aivideo/pro/liste", SIL = "/gen/aivideo/pro/sil", YONET = "/gen/aivideo/pro/yonet";
const GOVDE = { istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 };
const metin = (db, is_id, metinler, o = {}) => call(db, { is_id, metinler }, { path: METIN, ...o });
const proje = (db, id) => JSON.parse(isOku(db, id).proje);
const girdi = (db, id) => JSON.parse(isOku(db, id).girdi);
const bos = { karakterler: [], yonerge: "", seslendirme: "" };
function burc() {
  const ad = ["Koç", "Boğa", "İkizler", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Oğlak", "Kova", "Balık"];
  const k = ad.map((_, i) => `b${i + 1}`);
  return {
    sema: "pro1", bicim: "burc_izgara", dil: "tr", baslik: "Burçlar indirim gününde", sure_ms: 12000, tohum: 1, palet: { ...PALET },
    karakterler: k.map((id, i) => ({ id, ad: ad[i], rol: "", ifade: "" })),
    secenekler: k.map((id, i) => ({ id: `s${i + 1}`, etiket: ad[i], karakter: id })),
    sahneler: [
      { id: "kapak", duzen: "izgara", sure_ms: 3000, ...bos, metinler: [{ rol: "baslik", metin: "Burcun ne alır?" }], karakterler: [...k], secenekler: k.map((_, i) => `s${i + 1}`) },
      ...[0, 1, 2, 3, 4, 5].map(j => ({ id: `ikili_${j + 1}`, duzen: "karakter", sure_ms: 1000, ...bos, metinler: [{ rol: "alt", metin: "Sepet doldu." }], karakterler: k.slice(j * 2, j * 2 + 2), secenekler: [`s${j * 2 + 1}`, `s${j * 2 + 2}`] })),
      { id: "son", duzen: "kapanis", sure_ms: 3000, ...bos, metinler: [{ rol: "cta", metin: "Burcunu yorumlara yaz." }], secenekler: [] },
    ],
    kapanis: "Takip et.", aciklama: "", etiketler: [],
  };
}
function mum() {
  const sec = ["mum_1", "mum_2", "mum_3", "mum_4"];
  return {
    sema: "pro1", bicim: "test", dil: "tr", baslik: "Bir mum seç", sure_ms: 14000, tohum: 8, palet: { ...PALET }, karakterler: [],
    secenekler: sec.map((id, i) => ({ id, etiket: `${i + 1}`, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 5000, ...bos, metinler: [{ rol: "baslik", metin: "Bir mum seç, yorumlara yaz" }], secenekler: [...sec] },
      { id: "sayac", duzen: "sayac", sure_ms: 4000, ...bos, metinler: [{ rol: "alt", metin: "3… 2… 1…" }], secenekler: [...sec] },
      { id: "son", duzen: "kapanis", sure_ms: 5000, ...bos, metinler: [{ rol: "cta", metin: "Cevaplar sonraki videoda, takip et." }], secenekler: [] },
    ],
    kapanis: "Takip et.", aciklama: "", etiketler: [],
  };
}
const bitmis = (db, o = {}) => isEkle(db, { durum: "bitti", tur_no: 2, kodlar: { ...hepsiKod() }, ...o });
const sahneSatir = (db, id) => db.prepare("SELECT sahne, kod, yedek, deneme FROM aivideo_pro_sahne WHERE is_id = ? ORDER BY sahne").all(id).map(r => ({ ...r }));

test("saf: yol tablosu (dört alan türü, şema sınırları), sınır ⌈özgün × 1,15⌉ tamsayıyla, özgün boyları", () => {
  assert.equal(metinAlan("baslik").max, PRO_SINIR.BASLIK_MAX);
  assert.equal(metinAlan("sahneler.3.metinler.15.metin").max, PRO_SINIR.METIN_MAX);
  assert.equal(metinAlan("secenekler.11.etiket").max, PRO_SINIR.SECENEK_ETIKET_MAX);
  assert.equal(metinAlan("karakterler.0.ad").max, PRO_SINIR.AD_MAX);
  for (const y of ["kapanis", "aciklama", "etiketler.0", "sahneler.0.yonerge", "sahneler.0.metinler.0.rol", "palet.zemin", "secenekler.0.id", "sahneler.100.metinler.0.metin", "baslik ", null, 3])
    assert.equal(metinAlan(y), null, String(y));
  assert.deepEqual([20, 100, 60, 1, 3, 7].map(n => metinSinir(n, 999)), [23, 115, 69, 2, 4, 9]);
  assert.equal(metinSinir(110, 120), 120, "şema sınırı aşılmaz");
  assert.equal(metinSinir(0, 40), 1);
  assert.deepEqual(ozgunBoy({ baslik: "Şükür", kapanis: "x", "secenekler.0.etiket": 5 }), { baslik: 5 });
  assert.ok(METIN_ALAN_MAX >= PRO_SINIR.SAHNE_MAX * PRO_SINIR.METIN_SAHNE_MAX + PRO_SINIR.SECENEK_MAX + PRO_SINIR.KARAKTER_MAX + 1);
});

test("kaydet: yalnız verilen ekran metinleri değişir (yapı, durum, puan, sahne kodu, süre aynı); /pro/is yeni veriyi + duzenlendi döner, liste yeni adı", async () => {
  const db = freshDb();
  const id = bitmis(db);
  const once = isOku(db, id), p0 = proje(db, id), kod0 = sahneSatir(db, id);
  const r = await metin(db, id, [
    { yol: "baslik", metin: "1–4 arası bir kutu seç!" },
    { yol: "sahneler.1.metinler.1.metin", metin: "Bu hafta 1. taktiği dene: yorumları öne çıkar." },
    { yol: "secenekler.0.etiket", metin: "Kutu A" },
    { yol: "sahneler.5.metinler.0.metin", metin: "Hangisini seçtin? Yorumlara yaz, kaydet." },   // aynı metin: değişiklik sayılmaz
  ]);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.duzenlendi, true);
  assert.deepEqual(r.body.metin_ozgun, { baslik: [...p0.baslik].length, "sahneler.1.metinler.1.metin": [...p0.sahneler[1].metinler[1].metin].length, "secenekler.0.etiket": 6 });
  assert.deepEqual(r.body.metinler.map(x => x.yol), ["baslik", "sahneler.1.metinler.1.metin", "secenekler.0.etiket"]);
  const p1 = proje(db, id), beklenen = structuredClone(p0);
  beklenen.baslik = "1–4 arası bir kutu seç!";
  beklenen.sahneler[1].metinler[1].metin = "Bu hafta 1. taktiği dene: yorumları öne çıkar.";
  beklenen.secenekler[0].etiket = "Kutu A";
  assert.deepEqual(p1, beklenen, "yalnız üç metin");
  const sonra = isOku(db, id);
  for (const k of ["durum", "tur_no", "usd", "taslak_neden", "deneme_hak", "olusturma", "tohum", "kaynak_is", "son_hash"]) assert.equal(sonra[k], once[k], k);
  assert.deepEqual(sahneSatir(db, id), kod0, "sahne kodu aynı");
  const g = girdi(db, id);
  assert.equal(g.istem, GOVDE.istem, "girdinin öbür alanları korunur");
  assert.deepEqual(g.metin.ozgun, { baslik: p0.baslik, "sahneler.1.metinler.1.metin": p0.sahneler[1].metinler[1].metin, "secenekler.0.etiket": "Kutu 1" });
  assert.ok(Number.isFinite(g.metin.zaman));
  // /pro/is: proSahneVeri yeni projeden (önizleme ve İndir yeni metinle); özgün metnin kendisi dönmez
  const s = await call(db, { is_id: id }, { path: IS });
  assert.equal(s.status, 200);
  assert.equal(s.body.duzenlendi, true);
  assert.deepEqual(s.body.metin_ozgun, r.body.metin_ozgun);
  assert.deepEqual(s.body.sahneler.map(x => x.veri), p1.sahneler.map(x => proSahneVeri(p1, x.id).veri));
  assert.equal(s.body.sahneler[0].veri.etiketler[0], "Kutu A");
  assert.equal(s.body.sahneler[1].veri.metinler[1], "Bu hafta 1. taktiği dene: yorumları öne çıkar.");
  assert.ok(!JSON.stringify(s.body).includes("Bu hafta 1. taktiği dene: müşteri"), "özgün metin dönmez");
  const l = await call(db, {}, { path: LISTE });
  assert.equal(l.body.isler.find(x => x.is_id === id).baslik, "1–4 arası bir kutu seç!");
  // düzeltilmemiş iş: alan yok
  const t = await call(db, { is_id: bitmis(db) }, { path: IS });
  assert.equal("duzenlendi" in t.body, false);
  assert.equal("metin_ozgun" in t.body, false);
});

test("sınır özgün uzunluktan: 6 → en çok 7 (8 → 400 uzun); ikinci düzeltme sınırı büyütmez; şema üst sınırı geçilmez", async () => {
  const db = freshDb();
  const id = bitmis(db);
  const u = await metin(db, id, [{ yol: "secenekler.0.etiket", metin: "Kutu 1ab" }]);
  assert.equal(u.status, 400);
  assert.deepEqual(u.body.error, "bad_input");
  assert.deepEqual([u.body.field, u.body.yol, u.body.kod, u.body.max, u.body.n], ["metin", "secenekler.0.etiket", "uzun", 7, 8]);
  assert.equal((await metin(db, id, [{ yol: "secenekler.0.etiket", metin: "Kutu" }])).status, 200);
  assert.equal((await metin(db, id, [{ yol: "secenekler.0.etiket", metin: "Kutu 1a" }])).status, 200, "kısalttıktan sonra yine özgün × 1,15");
  const v = await metin(db, id, [{ yol: "secenekler.0.etiket", metin: "Kutu 1a!" }]);
  assert.equal(v.body.kod, "uzun");
  assert.equal(v.body.max, 7);
  assert.equal(girdi(db, id).metin.ozgun["secenekler.0.etiket"], "Kutu 1", "özgün ilk düzeltmedeki metin");
  // 110 harflik metin: 126 değil şema sınırı 120
  const p = ikili(); p.sahneler[1].metinler[1].metin = "a".repeat(110);
  const id2 = bitmis(db, { proje: p });
  assert.equal((await metin(db, id2, [{ yol: "sahneler.1.metinler.1.metin", metin: "b".repeat(120) }])).status, 200);
  assert.equal((await metin(db, id2, [{ yol: "sahneler.1.metinler.1.metin", metin: "b".repeat(121) }])).body.max, 120);
});

test("metin güvenliği yönetmenle aynı: bağlantı, kod, etiket, kaçış, kontrol karakteri, boş → 400 (proje değişmez); satır sonu serbest", async () => {
  const db = freshDb();
  const p = ikili(); p.sahneler[1].metinler[1].metin = "Bu hafta bir taktiği dene: müşteri yorumlarını öne çıkar, kaydet ve paylaş.";
  const id = bitmis(db, { proje: p });
  const ham = isOku(db, id).proje;
  const yol = "sahneler.1.metinler.1.metin";
  for (const [v, kod] of [["Ayrıntı için www.ornek.com adresine bak", "baglanti"], ["Ayrıntı: https://ornek.com", "baglanti"], ["Hemen fetch(x) yaz", "kod"],
    ["Hemen document.cookie oku", "kod"], ["Kalın <b>yazı</b> dene", "etiket"], ["Şunu yaz: ${x} hemen", "kod"], ["Yön \u202e hilesi", "kontrol"], ["  ", "bos"], ["", "bos"]]) {
    const r = await metin(db, id, [{ yol, metin: v }]);
    assert.equal(r.status, 400, v);
    assert.deepEqual([r.body.error, r.body.field, r.body.yol, r.body.kod], ["bad_input", "metin", yol, kod], v);
    assert.equal(isOku(db, id).proje, ham, "proje değişmez: " + v);
  }
  // birden çok alanda ilki geçerli olsa da hiçbiri yazılmaz (tek seferde ya hep ya hiç)
  const r = await metin(db, id, [{ yol: "baslik", metin: "Yeni ad" }, { yol, metin: "bak: www.ornek.com" }]);
  assert.equal(r.status, 400);
  assert.equal(isOku(db, id).proje, ham);
  assert.equal(isOku(db, id).girdi.includes('"metin"'), false);
  const s = await metin(db, id, [{ yol, metin: "Bu hafta bir taktiği dene:\nyorumları öne çıkar." }]);
  assert.equal(s.status, 200, "\\n serbest");
});

test("biçim kuralları da geçerli: burç ızgarasında işaret/emoji (burc_isaret), mum testinde kapanış 'sonraki video' demeli; önceden var olan ihlal engellemez", async () => {
  const db = freshDb();
  const b = bitmis(db, { proje: burc() });
  for (const [yol, v] of [["secenekler.0.etiket", "Ko\u2648"], ["karakterler.1.ad", "Bo\u{1F402}"], ["sahneler.0.metinler.0.metin", "Burcun ne alır? \u2728"]]) {
    const r = await metin(db, b, [{ yol, metin: v }]);
    assert.equal(r.status, 400, yol);
    assert.deepEqual([r.body.yol, r.body.kod], [yol, "burc_isaret"]);
  }
  const ok = await metin(db, b, [{ yol: "karakterler.2.ad", metin: "İkizler™" }, { yol: "sahneler.1.metinler.0.metin", metin: "Sepet taştı." }]);
  assert.equal(ok.status, 200, "© ™ gibi tipografik karakterler serbest");
  const m = bitmis(db, { proje: mum() });
  const r = await metin(db, m, [{ yol: "sahneler.2.metinler.0.metin", metin: "Hangisini seçtin? Takip et." }]);
  assert.equal(r.status, 400);
  assert.deepEqual([r.body.yol, r.body.kod], ["sahneler.2", "sonraki_video_cta"]);
  assert.equal((await metin(db, m, [{ yol: "sahneler.2.metinler.0.metin", metin: "Cevap sonraki videoda, takip et." }])).status, 200);
  // önceden var olan ihlal (kural sonradan sıkılaştı): düzeltmeyi engellemez, yeni ihlal yine yakalanır
  const p = ikili(); p.kapanis = "Takip et: www.eski.com";
  assert.deepEqual(proDenetle(p).hatalar.map(h => h.kod), ["baglanti"]);
  const e = bitmis(db, { proje: p });
  assert.equal((await metin(db, e, [{ yol: "secenekler.1.etiket", metin: "Kutu B" }])).status, 200);
  assert.equal((await metin(db, e, [{ yol: "secenekler.1.etiket", metin: "www.x.c" }])).body.kod, "baglanti");
});

test("girdi doğrulaması: bilinmeyen/olmayan/yinelenen yol, metin dizgi değil, boş ya da çok uzun liste → 400; kod/yonerge alanları düzeltilemez", async () => {
  const db = freshDb();
  const id = bitmis(db);
  const ham = isOku(db, id).proje;
  const bekle = async (metinler, field) => { const r = await call(db, { is_id: id, metinler }, { path: METIN }); assert.equal(r.status, 400, JSON.stringify(metinler).slice(0, 80)); assert.equal(r.body.field, field); };
  await bekle([{ yol: "sahneler.0.yonerge", metin: "x" }], "yol");
  await bekle([{ yol: "kapanis", metin: "x" }], "yol");
  await bekle([{ yol: "aciklama", metin: "x" }], "yol");
  await bekle([{ yol: "sahneler.0.metinler.9.metin", metin: "x" }], "yol");   // olmayan metin
  await bekle([{ yol: "karakterler.0.ad", metin: "x" }], "yol");              // ikili'de karakter yok
  await bekle([{ yol: "baslik", metin: "A" }, { yol: "baslik", metin: "B" }], "yol");
  await bekle([{ yol: "baslik", metin: 5 }], "metin");
  await bekle(["baslik"], "yol");
  await bekle([], "metinler");
  await bekle("baslik", "metinler");
  await bekle(Array.from({ length: METIN_ALAN_MAX + 1 }, () => ({ yol: "baslik", metin: "x" })), "metinler");
  assert.equal((await call(db, [], { path: METIN })).body.field, "json");
  assert.equal((await call(db, { is_id: "x", metinler: [{ yol: "baslik", metin: "x" }] }, { path: METIN })).body.field, "is_id");
  assert.equal(isOku(db, id).proje, ham);
  // değişiklik yoksa yazım yok (200, duzenlendi false)
  const r = await metin(db, id, [{ yol: "baslik", metin: proje(db, id).baslik }]);
  assert.deepEqual([r.status, r.body.duzenlendi, r.body.metinler], [200, false, []]);
  assert.equal(girdi(db, id).metin, undefined);
});

test("sahiplik ve durum: başkasının/olmayan/silinmiş iş 404; süren iş ve denetim taslağı 409; eşik taslağı düzeltilebilir; oturumsuz 404", async () => {
  const db = freshDb();
  const L = [{ yol: "baslik", metin: "Yeni ad" }];
  const el = isEkle(db, { kullanici: 3, durum: "bitti" });
  assert.equal((await metin(db, el, L)).status, 404, "başkasının işi");
  assert.equal(JSON.parse(isOku(db, el).proje).baslik, ikili().baslik);
  assert.equal((await metin(db, "f".repeat(32), L)).status, 404);
  for (const durum of ["yonetmen", "sahne", "tur", "ariza"]) {
    const r = await metin(db, isEkle(db, { durum }), L);
    assert.deepEqual([r.status, r.body.error], [409, "durum"], durum);
  }
  const dnt = isEkle(db, { durum: "taslak" });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'denetim' WHERE is_id = ?").run(dnt);
  assert.equal((await metin(db, dnt, L)).status, 409, "denetim taslağının metni hiç istemciye gitmez");
  const es = isEkle(db, { durum: "taslak", kodlar: hepsiKod() });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'esik' WHERE is_id = ?").run(es);
  assert.equal((await metin(db, es, L)).status, 200, "önizlenebilen taslak");
  const sil = bitmis(db);
  assert.equal((await call(db, { is_id: sil }, { path: SIL })).status, 200);
  assert.equal((await metin(db, sil, L)).status, 404);
  assert.equal((await metin(db, bitmis(db), L, { who: null })).status, 404, "oturumsuz: kapı ucun varlığını sızdırmaz");
  // proje boş (saklama boşaltmış) → 409
  const bosId = bitmis(db);
  db.prepare("UPDATE aivideo_pro_is SET proje = NULL WHERE is_id = ?").run(bosId);
  assert.equal((await metin(db, bosId, L)).status, 409);
});

test("iyimser kilit: okuma ile yazım arasında proje değişirse 409, iş silinirse 404 (yarım yazım yok)", async () => {
  const db = freshDb();
  const id = bitmis(db);
  const ara = (sql) => {
    const D = d1(db), hazirla = D.prepare;
    return { ...D, prepare: s => { const st = hazirla(s); if (/^UPDATE aivideo_pro_is SET proje = \?,/.test(s)) { db.prepare(sql).run(id); } return st; } };
  };
  const { generate } = await import("./generate.js");
  const istek = async (DB) => {
    const body = JSON.stringify({ is_id: id, metinler: [{ yol: "baslik", metin: "Yeni ad" }] });
    const req = new Request(`https://forms.test${METIN}`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${"B".repeat(43)}`, "cf-connecting-ip": "203.0.113.7", "content-length": String(body.length) }, body });
    const env = { DB, GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", AIVIDEO_ENABLED: "1", AIVIDEO_F18: JSON.stringify({ pro: { acik: "" } }) };
    const res = await generate(req, new URL(req.url), env, "https://app.socialmediacorner.co", { waitUntil() {} }, { fetch: async () => { throw new Error("ağ yok"); } });
    return { status: res.status, body: await res.json() };
  };
  const r = await istek(ara("UPDATE aivideo_pro_is SET proje = json_set(proje, '$.baslik', 'Başka sekme') WHERE is_id = ?"));
  assert.deepEqual([r.status, r.body.error], [409, "durum"]);
  assert.equal(proje(db, id).baslik, "Başka sekme");
  const r2 = await istek(ara("UPDATE aivideo_pro_is SET durum = 'silindi' WHERE is_id = ?"));
  assert.equal(r2.status, 404);
});

test("Geri al: bütün yollar özgününe dönünce kayıt kalkar (duzenlendi yok); yalnız biri dönerse öbürü kalır", async () => {
  const db = freshDb();
  const id = bitmis(db), p0 = proje(db, id);
  await metin(db, id, [{ yol: "baslik", metin: "Yeni ad" }, { yol: "secenekler.2.etiket", metin: "Kutu C" }]);
  const r = await metin(db, id, [{ yol: "baslik", metin: p0.baslik }]);
  assert.equal(r.body.duzenlendi, true);
  assert.deepEqual(Object.keys(girdi(db, id).metin.ozgun), ["secenekler.2.etiket"]);
  const r2 = await metin(db, id, [{ yol: "secenekler.2.etiket", metin: "Kutu 3" }]);
  assert.deepEqual([r2.status, r2.body.duzenlendi, r2.body.metin_ozgun], [200, false, {}]);
  assert.equal(girdi(db, id).metin, undefined, "girdi.metin kalktı");
  assert.deepEqual(proje(db, id), p0);
  const s = await call(db, { is_id: id }, { path: IS });
  assert.equal("duzenlendi" in s.body, false);
});

test("tekrar girdi.metin'i yeni işe taşımaz; revize düzeltilmiş projeyi önceki proje olarak alır; silme ve 30 günlük saklama alanı düşürür", async () => {
  const db = freshDb();
  const k = isEkle(db, { durum: "taslak", deneme_hak: 1, kodlar: hepsiKod() });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'esik', girdi = ? WHERE is_id = ?").run(JSON.stringify({ ...GOVDE, bicim: "ikili_sec" }), k);
  assert.equal((await metin(db, k, [{ yol: "secenekler.0.etiket", metin: "Kutu A" }])).status, 200);
  const t = await call(db, { tekrar: k }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(t.status, 200);
  assert.equal(girdi(db, t.body.is_id).metin, undefined);
  // revize: yönetmene giden önceki proje düzeltilmiş metni taşır
  const b = bitmis(db);
  assert.equal((await metin(db, b, [{ yol: "secenekler.1.etiket", metin: "Kutu Be" }])).status, 200);
  const s = sahteFetch(akis());
  const v = await call(db, { revize: b, not: "Kapak daha sade olsun" }, { path: YONET, f: s.f });
  assert.equal(v.status, 200);
  assert.ok(JSON.stringify(s.istekler[0].body).includes("Kutu Be"));
  assert.equal(girdi(db, v.body.is_id).metin, undefined);
  // silme: girdi PRO_GIRDI ile yeniden kurulur
  assert.equal((await call(db, { is_id: b }, { path: SIL })).status, 200);
  assert.equal(girdi(db, b).metin, undefined);
  // saklama
  const e = bitmis(db);
  await metin(db, e, [{ yol: "baslik", metin: "Eski ad" }]);
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(Date.now() - 31 * 864e5, e);
  for (let i = 0; i < 6; i++) await genCleanup({ DB: d1(db) }, i);
  assert.equal(girdi(db, e).metin, undefined);
  assert.equal(isOku(db, e).proje, null);
});

test("CPU: en büyük burç projesi (≈16 KB), bütün ekran metinleri tek istekte — medyan ≤ 10 ms (ısınmadan sonra)", async () => {
  const db = freshDb();
  const p = burc();
  p.aciklama = "x".repeat(PRO_SINIR.ACIKLAMA_MAX);
  for (const s of p.sahneler) { s.yonerge = "y".repeat(PRO_SINIR.YONERGE_MAX); s.seslendirme = "s".repeat(PRO_SINIR.SESLENDIRME_MAX); }
  for (let k = 0; JSON.stringify(p).length + 200 < PRO_SINIR.VERI_MAX; k++) {
    const sh = p.sahneler[1 + (k % 6)];
    if (sh.metinler.length >= PRO_SINIR.METIN_SAHNE_MAX) break;
    sh.metinler.push({ rol: "balon", metin: "b".repeat(100) });
  }
  assert.deepEqual(proDenetle(p).hatalar, []);
  const yollar = [];
  p.sahneler.forEach((s, i) => s.metinler.forEach((_, j) => yollar.push(`sahneler.${i}.metinler.${j}.metin`)));
  p.secenekler.forEach((_, i) => yollar.push(`secenekler.${i}.etiket`));
  p.karakterler.forEach((_, i) => yollar.push(`karakterler.${i}.ad`));
  yollar.push("baslik");
  const bir = async () => {
    const id = bitmis(db, { proje: p });
    const L = yollar.map((y, n) => ({ yol: y, metin: (metinAlan(y).oku(p).slice(0, -1) + "z") }));
    let r;
    const d = await blok(async () => { r = await metin(db, id, L); }, "surec");
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return d;
  };
  for (let i = 0; i < 10; i++) await bir();
  // süreç CPU'su (process.cpuUsage), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs); turda 30 istek
  const { medyan } = await butce(async () => { const xs = []; for (let i = 0; i < 30; i++) xs.push(await bir()); return ozet(xs); }, { kosul: s => s.medyan <= 10 });
  assert.ok(medyan <= 10, `medyan ${medyan.toFixed(2)} ms`);
});
