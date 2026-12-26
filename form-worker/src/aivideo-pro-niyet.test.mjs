// node --test src/aivideo-pro-niyet.test.mjs — vpux220 (NX3 sunucu): Viral Pro niyet ucu POST /gen/aivideo/pro/niyet.
// Biçim önerisi + en çok 2 netleştirme sorusu (sabit enum), plan özeti yok; enum dışı yanıt reddi; önbellek isabeti modele gitmez ve sayaç
// artırmaz; kullanıcı başı 20/gün (21. istek 429) + IP sayacı, yönetim sınırsız; REZ_AL kullanılmaz (rezerv satırı yok, günlük Pro adedi ve
// açık iş kilidi değişmez); havuz ön kontrolü proTavan; ölçüm avpro_niyet (Pro havuzuna girer); kişisel veri yalnız llm_usage + önbellek;
// CPU ≤ 10 ms. Sahte LLM (kayıtlı biçimli Anthropic yanıtı); gerçek ağ/LLM yok, göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok, ozet } from "./test-sure.mjs";
import { readFileSync } from "node:fs";
import { freshDb, d1, call, sahteFetch, HATA_YOK, F18, kullanim, IP } from "./aivideo-pro-test-ortam.mjs";
const N = await import("./aivideo-pro-niyet.js");
const { PRO_NIYET_SORU, NIYET_FARK_ETMEZ } = await import("./aivideo-pro-istem.js");
const { PRO_BICIM, proOtoIzinli } = await import("./aivideo-pro-sema.js");
const { proTavan, rezervAl, PRO_VARSAYILAN } = await import("./aivideo-pro.js");
const { keyOf, genDay, ipPrefix } = await import("./generate.js");

const YOL = "/gen/aivideo/pro/niyet";
const GOVDE = { istem: "Müşteri tipleri indirim gününde ne yapar", dil: "tr", sure_sn: 30 };
const IZIN = ["ikili_sec", "sohbet"];   // varsayılan oto listesi (beta kapalı, 30 sn)
// model biçimi: sorular soru kimliği başına dizi (boş = sorulmadı); yanıt biçimi: [{ id, secenekler }] tablo sırasıyla
const S = (o = {}) => ({ kitle: [], ton: [], secenek_sayisi: [], ...o });
const IYI = { bicim: "oto", guven: 0.42, aday: ["sohbet", "ikili_sec"], sorular: S({ kitle: ["musteri", "ekip", "genel"] }), neden_kod: "coklu_bicim" };
const YANIT = { ...IYI, sorular: [{ id: "kitle", secenekler: ["musteri", "ekip", "genel"] }] };
// Anthropic Messages (akışsız) yanıtı; usage Sonnet: 1500×2 + 120×10 = 4200 µUSD
const msj = (obj, o = {}) => ({ status: 200, govde: { id: "msg_niyet", type: "message", role: "assistant", model: "claude-sonnet-5-5", stop_reason: "end_turn",
  content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj) }], usage: { input_tokens: 1500, output_tokens: 120 }, ...o } });
const niyet = (db, body = GOVDE, o = {}) => call(db, body, { path: YOL, ...o });
const sayac = (db, kind) => db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = ?").get(kind).n;
const satir = (db, t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
const onbellek = db => db.prepare("SELECT * FROM aivideo_sonuc WHERE proje_id = '~proniyet'").all().map(r => ({ ...r }));
const UYE = { AIVIDEO_F18: F18({ acik: "3" }) };   // kullanıcı 3 (P) gölge listede, yönetici değil

// ---- saf ----
test("saf: niyetTemizle geçerli yanıtı istemci biçiminde verir; aday'dan bicim ve tekrar düşer; bicim_disi → neden_kod bicim_disi; guven 2 basamak", () => {
  assert.deepEqual(N.niyetTemizle(IYI, IZIN), { ok: true, niyet: YANIT });
  assert.deepEqual(N.niyetTemizle({ ...IYI, bicim: "ikili_sec", aday: ["ikili_sec", "sohbet", "sohbet"], guven: 0.876 }, IZIN).niyet,
    { ...YANIT, bicim: "ikili_sec", aday: ["sohbet"], guven: 0.88 });
  assert.equal(N.niyetTemizle({ ...IYI, bicim: "bicim_disi", neden_kod: "genel" }, IZIN).niyet.neden_kod, "bicim_disi");
  assert.deepEqual(N.niyetTemizle({ ...IYI, sorular: S(), aday: [] }, IZIN).niyet.sorular, []);
  // tablo sırası (kitle, ton, secenek_sayisi); 16'lı ızgara seçilebilir
  const iki = S({ secenek_sayisi: ["4", "6", "8", "16"], kitle: ["musteri", "genel"] });
  assert.deepEqual(N.niyetTemizle({ ...IYI, sorular: iki }, IZIN).niyet.sorular,
    [{ id: "kitle", secenekler: ["musteri", "genel"] }, { id: "secenek_sayisi", secenekler: ["4", "6", "8", "16"] }]);
  for (const g of [0, 1]) assert.equal(N.niyetTemizle({ ...IYI, guven: g }, IZIN).ok, true, String(g));
  // eksik soru kimliği boş sayılır; önbellek biçimi (niyetHam) yeniden temizlenince aynı sonuç (eşgüçlü)
  assert.deepEqual(N.niyetTemizle({ ...IYI, sorular: { kitle: ["musteri", "ekip", "genel"] } }, IZIN).niyet, YANIT);
  const t = N.niyetTemizle({ ...IYI, bicim: "sohbet", neden_kod: "bicim_disi", sorular: iki }, IZIN).niyet;
  assert.deepEqual(N.niyetTemizle(N.niyetHam(t), IZIN).niyet, t);
});

test("saf: biçim–soru uyumu — gerçek biçimde neden_kod bicim_disi → genel; seçeneksiz biçimde seçenek sayısı sorusu, test'te 8'den büyük sayı düşer", () => {
  const iz = proOtoIzinli({ oto_beta: true }, 30);
  const t = o => N.niyetTemizle({ ...IYI, ...o }, iz).niyet;
  for (const b of ["sohbet", "ikili_sec", "oto"]) assert.equal(t({ bicim: b, neden_kod: "bicim_disi" }).neden_kod, "genel", b);
  assert.equal(t({ bicim: "sohbet", neden_kod: "ton_eksik" }).neden_kod, "ton_eksik");
  const sayi = S({ secenek_sayisi: ["4", "8", "16"], ton: ["esprili", "ciddi"] });
  for (const b of ["sohbet", "burc_izgara", "ilk_ne_gordun"]) assert.deepEqual(t({ bicim: b, sorular: sayi }).sorular, [{ id: "ton", secenekler: ["esprili", "ciddi"] }], b);
  assert.deepEqual(t({ bicim: "test", sorular: sayi }).sorular, [{ id: "ton", secenekler: ["esprili", "ciddi"] }, { id: "secenek_sayisi", secenekler: ["4", "8"] }]);
  assert.deepEqual(t({ bicim: "test", sorular: S({ secenek_sayisi: ["8", "16"] }) }).sorular, [], "≥ 2 kalmazsa soru düşer");
  for (const b of ["ikili_sec", "oto", "bicim_disi"]) assert.deepEqual(t({ bicim: b, sorular: sayi }).sorular.at(-1).secenekler, ["4", "8", "16"], b);
});

test("saf: enum dışı / izinli liste dışı / sınır aşan yanıt reddedilir (yanıtın tamamı)", () => {
  const red = (o, neden) => assert.deepEqual(N.niyetTemizle(o, IZIN), { ok: false, neden }, JSON.stringify(o));
  red(null, "shape"); red([IYI], "shape"); red("oto", "shape");
  red({ ...IYI, bicim: "liste" }, "bicim");
  red({ ...IYI, bicim: "burc_izgara" }, "bicim");            // beta kapalı: izinli listede yok
  red({ ...IYI, bicim: undefined }, "bicim");
  red({ ...IYI, guven: 1.5 }, "guven"); red({ ...IYI, guven: -0.1 }, "guven"); red({ ...IYI, guven: "0.5" }, "guven"); red({ ...IYI, guven: NaN }, "guven"); red({ ...IYI, guven: 80 }, "guven");
  red({ ...IYI, aday: ["test"] }, "aday"); red({ ...IYI, aday: ["serbest"] }, "aday"); red({ ...IYI, aday: "sohbet" }, "aday");
  red({ ...IYI, aday: ["sohbet", "ikili_sec", "sohbet", "ikili_sec"] }, "aday");
  red({ ...IYI, sorular: S({ kitle: ["musteri", "ekip"], ton: ["esprili", "ciddi"], secenek_sayisi: ["4", "6"] }) }, "sorular");
  red({ ...IYI, sorular: [{ id: "kitle", secenekler: ["musteri", "ekip"] }] }, "sorular");   // eski dizi biçimi
  red({ ...IYI, sorular: null }, "sorular");
  red({ ...IYI, sorular: S({ renk: ["kirmizi", "mavi"] }) }, "soru");
  red({ ...IYI, sorular: S({ kitle: "musteri" }) }, "secenek");
  red({ ...IYI, sorular: S({ kitle: ["musteri"] }) }, "secenek");
  red({ ...IYI, sorular: S({ secenek_sayisi: ["4", "6", "8", "16", "4"] }) }, "secenek");
  red({ ...IYI, sorular: S({ kitle: ["musteri", "esprili"] }) }, "secenek");   // başka sorunun seçeneği (şema zaten engeller)
  red({ ...IYI, sorular: S({ kitle: ["musteri", "musteri"] }) }, "secenek");
  red({ ...IYI, sorular: S({ ton: ["esprili", "Esprili ve sıcak"] }) }, "secenek");   // serbest metin
  red({ ...IYI, sorular: S({ kitle: ["musteri", NIYET_FARK_ETMEZ] }) }, "secenek");   // "Fark etmez" istemcinin
  red({ ...IYI, sorular: S({ secenek_sayisi: [4, 6] }) }, "secenek");   // değerler metin
  red({ ...IYI, neden_kod: "belirsiz" }, "neden_kod"); red({ ...IYI, neden_kod: undefined }, "neden_kod");
  // oto_beta açıkken beta biçim izinli listede: geçer
  assert.equal(N.niyetTemizle({ ...IYI, bicim: "burc_izgara" }, proOtoIzinli({ oto_beta: true }, 30)).ok, true);
});

test("saf: şema ve sistem bloğu — enum'lar tablodan, plan alanı yok, Sonnet low ≤ 600 token; sistem bloğu her enum'u anar, değişken içermez", () => {
  const p = N.NIYET_SEMA.properties;
  assert.deepEqual(Object.keys(p).sort(), ["aday", "bicim", "guven", "neden_kod", "sorular"]);
  assert.deepEqual(N.NIYET_SEMA.required.sort(), ["aday", "bicim", "guven", "neden_kod", "sorular"]);
  assert.equal(N.NIYET_SEMA.additionalProperties, false);
  assert.deepEqual(p.bicim.enum, [...PRO_BICIM, "oto", "bicim_disi"]);
  assert.deepEqual(p.aday.items.enum, [...PRO_BICIM]);
  // her soru kimliğinin dizisi yalnız o sorunun seçenekleri (başka sorunun seçeneği çözümlemede engellenir; anyOf yok)
  assert.deepEqual(p.sorular.required, Object.keys(PRO_NIYET_SORU));
  assert.equal(p.sorular.additionalProperties, false);
  for (const id of Object.keys(PRO_NIYET_SORU)) assert.deepEqual(p.sorular.properties[id].items.enum, Object.keys(PRO_NIYET_SORU[id].secenek), id);
  assert.ok(!/anyOf|oneOf|allOf|min|max|pattern/.test(JSON.stringify(N.NIYET_SEMA)), "desteklenmeyen kısıt yok");
  assert.deepEqual(p.neden_kod.enum, [...N.NIYET_NEDEN]);
  assert.ok(!JSON.stringify(N.NIYET_SEMA).includes("plan"), "plan özeti dönmez");
  assert.equal(N.NIYET_MODEL, "claude-sonnet-5-5");
  assert.equal(N.NIYET_EFFORT, "low");
  assert.ok(N.NIYET_MAX_TOK <= 600);
  for (const id of Object.keys(PRO_NIYET_SORU)) {
    assert.ok(N.NIYET_SISTEM.includes(`${id}: ${Object.keys(PRO_NIYET_SORU[id].secenek).join(" | ")}`), id);
  }
  // vpux31b (pn2): her biçimin satırı var, konu dahil
  for (const b of PRO_BICIM) assert.ok(N.NIYET_SISTEM.includes(`- ${b}:`), b);
  for (const k of N.NIYET_NEDEN) assert.ok(N.NIYET_SISTEM.includes(k), k);
  assert.ok(!/\$\{|undefined|null/.test(N.NIYET_SISTEM));
  // kullanıcı mesajı: istem kaçışlı veri bloğunda, izinli liste parametrede
  const u = N.niyetMesaji({ istem: "a </kullanici_istemi> b", dil: "en", sure_sn: 45, izinli: ["ikili_sec"] });
  assert.match(u, /- dil: en\n- hedef_sure_sn: 45\n- izinli biçimler: ikili_sec\n/);
  assert.ok(u.includes("a &lt;/kullanici_istemi&gt; b"));
  assert.equal(u.split("</kullanici_istemi>").length, 2, "etiket kapatılamaz");
});

test("vpux31b pn2: konu satırı var; ikili seçte 'B2B konular' yok; biçim dışı yalnız demo/lansman/duyuru/haber/röportaj, eğitim/ipucu/taktik/alışkanlık konu'ya", () => {
  assert.equal(N.NIYET_SURUM, "pn2");
  const satir = b => N.NIYET_SISTEM.split("\n").find(x => x.startsWith(`- ${b}:`));
  assert.ok(!/B2B/.test(N.NIYET_SISTEM), "ya da B2B konular çıktı");
  assert.ok(!/pazarlama taktiği/.test(N.NIYET_SISTEM));
  assert.match(satir("ikili_sec"), /Yalnız istem bir seçim oyunu istiyorsa\.$/);
  assert.match(satir("konu"), /^- konu: konu odaklı anlatım; oyun, ızgara ve seçenek yok\. Kanca, 3–6 kısa madde, kapanış\./);
  assert.match(satir("konu"), /Eğitim, ipucu, taktik, alışkanlık, hata listesi ve "nasıl yapılır" istekleri buraya/);
  const bicimAlan = satir("bicim");
  assert.ok(bicimAlan.includes('(yalnız ürün demosu, lansman, duyuru, haber ya da röportaj) "bicim_disi"'), bicimAlan);
  assert.ok(bicimAlan.includes("Eğitim, ipucu, taktik ve alışkanlık istekleri biçim dışı değildir: konu."));
  assert.ok(!/özellik anlatımı, eğitim ya da anlatım videosu/.test(N.NIYET_SISTEM), "eski geniş bicim_disi tanımı yok");
  // sıra: konu satırı test satırından sonra, "# Alanlar"dan önce (biçim listesinin sonu)
  const i = N.NIYET_SISTEM.indexOf("- konu:");
  assert.ok(N.NIYET_SISTEM.indexOf("- test:") < i && i < N.NIYET_SISTEM.indexOf("# Alanlar"));
});

test("vpux31b uç: niyet ucu bekçinin daralttığı listeyi değil tam oto listesini görür (gölge ölçüm için); pn1 önbelleği pn2'de isabet etmez", async () => {
  const db = freshDb();
  const { istekler, f } = sahteFetch(msj(IYI), msj(IYI));
  const B2B = { ...GOVDE, istem: "LinkedIn'de DM ile müşteri bulmanın 5 yolu" };
  const r = await niyet(db, B2B, { f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.surum, "pn2");
  assert.match(istekler[0].body.messages[0].content, /- izinli biçimler: ikili_sec, sohbet, konu\n/);
  assert.deepEqual(proOtoIzinli({}, 30), ["ikili_sec", "sohbet", "konu"]);
  // önbellek anahtarı sürümü taşır: pn2 satırının anahtarı pn1 ile kurulan anahtardan farklı
  const satirlar = onbellek(db);
  assert.equal(satirlar.length, 1);
  const { sha } = await import("./generate.js");
  const { istemTemizle } = await import("./aivideo-pro-istem.js");
  const anahtar = v => sha(`${v}|niyet|claude-sonnet-5-5|${JSON.stringify([istemTemizle(B2B.istem), "tr", 30, proOtoIzinli({}, 30)])}`);
  assert.equal(satirlar[0].istem_hash, await anahtar("pn2"));
  assert.notEqual(satirlar[0].istem_hash, await anahtar("pn1"));
});

// ---- uç ----
test("uç: yönetici → 200 öneri; istek Sonnet/low/600/akışsız/json_schema; ölçüm avpro_niyet; önbellek satırı; rezerv ve iş satırı YOK", async () => {
  const db = freshDb();
  const { istekler, f } = sahteFetch(msj(IYI));
  const r = await niyet(db, GOVDE, { f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, ...YANIT, surum: N.NIYET_SURUM, charged: false });
  assert.equal(istekler.length, 1);
  const b = istekler[0].body;
  assert.equal(b.model, "claude-sonnet-5-5");
  assert.equal(b.max_tokens, 600);
  assert.equal(b.stream, false);
  assert.equal(b.output_config.effort, "low");
  assert.equal(b.output_config.format.type, "json_schema");
  assert.deepEqual(b.output_config.format.schema, JSON.parse(JSON.stringify(N.NIYET_SEMA)));
  assert.equal(b.system, N.NIYET_SISTEM);
  assert.ok(b.messages[0].content.includes(`<kullanici_istemi>\n${GOVDE.istem}\n</kullanici_istemi>`));
  assert.ok(b.messages[0].content.includes("- izinli biçimler: ikili_sec, sohbet"));
  const k = kullanim(db, "avpro_niyet");
  assert.equal(k.length, 1);
  assert.deepEqual([k[0].user_id, k[0].model, k[0].n, k[0].n_fail, k[0].tok_in, k[0].tok_out], [2, "claude-sonnet-5-5", 1, 0, 1500, 120]);
  assert.equal(onbellek(db).length, 1);
  assert.equal(satir(db, "aivideo_pro_rezerv"), 0, "REZ_AL/REZ_ADIM yok");
  assert.equal(satir(db, "aivideo_pro_is"), 0, "iş açılmaz");
  assert.equal(sayac(db, "avpn"), 1);
  assert.equal(sayac(db, "avpnip"), 1);
});

test("uç: ölçüm Pro havuzuna girer (proTavan avpro_niyet'i sayar)", async () => {
  const db = freshDb();
  const once = (await proTavan({ db: d1(db) }, {})).usd;
  assert.equal((await niyet(db, GOVDE, { f: sahteFetch(msj(IYI)).f })).status, 200);
  const sonra = (await proTavan({ db: d1(db) }, {})).usd;
  // llm_price satırı yok → YEDEK_FIYAT (Opus liste fiyatı, temkinli): 1500×4 + 120×20 = 8400 µUSD
  assert.equal(Math.round((sonra - once) * 1e6), 8400);
});

test("uç: önbellek isabeti LLM'e gitmez, sayaç artmaz, onbellek:true; boşluk farkı aynı anahtar; süre/dil/izinli liste farklı anahtar", async () => {
  const db = freshDb();
  assert.equal((await niyet(db, GOVDE, { f: sahteFetch(msj(IYI)).f })).status, 200);
  const r = await niyet(db, GOVDE, { f: HATA_YOK });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, ...YANIT, surum: N.NIYET_SURUM, charged: false, onbellek: true });
  assert.equal((await niyet(db, { ...GOVDE, istem: `  ${GOVDE.istem.replace(/ /g, "   ")}\n` }, { f: HATA_YOK })).body.onbellek, true);
  assert.equal(sayac(db, "avpn"), 1);
  assert.equal(kullanim(db, "avpro_niyet")[0].n, 1);
  for (const [b, env] of [[{ ...GOVDE, sure_sn: 45 }, {}], [{ ...GOVDE, dil: "en" }, {}], [GOVDE, { AIVIDEO_F18: F18({ acik: "", oto_beta: true }) }]]) {
    const { istekler, f } = sahteFetch(msj(IYI));
    assert.equal((await niyet(db, b, { f, env })).status, 200, JSON.stringify(b));
    assert.equal(istekler.length, 1, JSON.stringify(b));
  }
  assert.equal(sayac(db, "avpn"), 4);
  // başka kullanıcının önbelleği paylaşılmaz
  const { istekler, f } = sahteFetch(msj(IYI));
  assert.equal((await niyet(db, GOVDE, { who: "P", env: UYE, f })).status, 200);
  assert.equal(istekler.length, 1);
  // 24 saatten eski önbellek kullanılmaz
  db.prepare("UPDATE aivideo_sonuc SET created_at = ? WHERE proje_id = '~proniyet'").run(Date.now() - 25 * 3600e3);
  const s = sahteFetch(msj(IYI));
  assert.equal((await niyet(db, GOVDE, { f: s.f })).body.onbellek, undefined);
  assert.equal(s.istekler.length, 1);
});

test("uç: bozulmuş önbellek satırı (enum dışı) isabet sayılmaz → model yeniden çağrılır ve satır düzelir", async () => {
  const db = freshDb();
  assert.equal((await niyet(db, GOVDE, { f: sahteFetch(msj(IYI)).f })).status, 200);
  db.prepare("UPDATE aivideo_sonuc SET sonuc = ? WHERE proje_id = '~proniyet'").run(JSON.stringify({ ...IYI, bicim: "liste" }));
  const { istekler, f } = sahteFetch(msj(IYI));
  const r = await niyet(db, GOVDE, { f });
  assert.equal(r.status, 200);
  assert.equal(r.body.onbellek, undefined);
  assert.equal(istekler.length, 1);
  assert.equal(JSON.parse(onbellek(db)[0].sonuc).bicim, "oto");
});

test("uç: enum dışı model yanıtı → 422 invalid_output, faturalı ölçüm (n_fail 1), önbelleğe yazılmaz, sayaç kalır", async () => {
  const db = freshDb();
  for (const [i, bozuk] of [{ ...IYI, bicim: "liste" }, { ...IYI, sorular: S({ renk: ["a", "b"] }) }, { ...IYI, guven: 2 }, "{bozuk json", { ...IYI, plan: { baslik: "x" }, bicim: "burc_izgara" }].entries()) {
    const r = await niyet(db, { ...GOVDE, istem: `${GOVDE.istem} ${i}` }, { f: sahteFetch(msj(bozuk)).f });
    assert.equal(r.status, 422, JSON.stringify(bozuk));
    assert.deepEqual(r.body, { ok: false, error: "invalid_output", charged: false });
  }
  const k = kullanim(db, "avpro_niyet")[0];
  assert.deepEqual([k.n, k.n_fail], [5, 5]);
  assert.equal(onbellek(db).length, 0);
  assert.equal(sayac(db, "avpn"), 5);
});

test("uç: LLM hataları — 429/5xx llm_busy 503 ve 400 llm_fail 502 faturasız (sayaç geri, ölçüm yok); ret refused 422 faturalı; max_tokens kesimi invalid_output", async () => {
  const db = freshDb();
  const durum = async (y, kod, st) => {
    const r = await niyet(db, GOVDE, { f: sahteFetch(y).f });
    assert.equal(r.status, st, kod);
    assert.equal(r.body.error, kod);
    assert.equal(r.body.charged, false);
  };
  await durum({ status: 429 }, "llm_busy", 503);
  await durum({ status: 529 }, "llm_busy", 503);
  await durum({ status: 400 }, "llm_fail", 502);
  assert.equal(sayac(db, "avpn"), 0, "faturasız hatada sayaç geri");
  assert.equal(kullanim(db, "avpro_niyet").length, 0);
  await durum(msj(IYI, { stop_reason: "refusal" }), "refused", 422);
  await durum(msj(IYI, { stop_reason: "max_tokens" }), "invalid_output", 422);
  assert.equal(sayac(db, "avpn"), 2);
  assert.equal(kullanim(db, "avpro_niyet")[0].n_fail, 2);
  assert.equal(onbellek(db).length, 0);
});

test("uç: kullanıcı başı günde 20 — 21. istek 429 daily_limit scope niyet (model çağrılmaz); yönetici sınırsız", async () => {
  const db = freshDb();
  for (let i = 0; i < N.NIYET_GUN; i++) {
    const r = await niyet(db, { ...GOVDE, istem: `${GOVDE.istem} ${i}` }, { who: "P", env: UYE, f: sahteFetch(msj(IYI)).f });
    assert.equal(r.status, 200, `${i}: ${JSON.stringify(r.body)}`);
  }
  assert.equal(N.NIYET_GUN, 20);
  const r = await niyet(db, { ...GOVDE, istem: `${GOVDE.istem} 21` }, { who: "P", env: UYE, f: HATA_YOK });
  assert.equal(r.status, 429);
  assert.deepEqual(r.body, { ok: false, error: "daily_limit", charged: false, scope: "niyet" });
  // önbellekteki istem sınırda da döner (model yok, sayaç yok)
  assert.equal((await niyet(db, { ...GOVDE, istem: `${GOVDE.istem} 3` }, { who: "P", env: UYE, f: HATA_YOK })).body.onbellek, true);
  assert.equal(sayac(db, "avpn"), 20);
  // yönetici: aynı gün 100 sayaçla yine geçer
  const day = genDay(), k = await keyOf({ GEN_SALT: "s" }, day, "avpn", 2);
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'avpn', 100)").run(day, k);
  assert.equal((await niyet(db, { ...GOVDE, istem: "Yönetici denemesi" }, { f: sahteFetch(msj(IYI)).f })).status, 200);
});

test("uç: IP öneki sayacı ('avpnip', 60/gün) dolunca 429 scope ip; anahtar keyOf(GEN_SALT|gün|tür|değer) biçimi (AI Video avs/avsip ile aynı)", async () => {
  const db = freshDb();
  const day = genDay(), k = await keyOf({ GEN_SALT: "s" }, day, "avpnip", ipPrefix(IP));
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'avpnip', ?)").run(day, k, N.NIYET_IP_GUN);
  const r = await niyet(db, GOVDE, { who: "P", env: UYE, f: HATA_YOK });
  assert.equal(r.status, 429);
  assert.equal(r.body.scope, "ip");
  // kullanıcı anahtarı da aynı biçimde yazılır (göç gerekmez: gen_usage.kind TEXT, CHECK yok)
  db.prepare("DELETE FROM gen_usage").run();
  assert.equal((await niyet(db, GOVDE, { who: "P", env: UYE, f: sahteFetch(msj(IYI)).f })).status, 200);
  const uK = await keyOf({ GEN_SALT: "s" }, day, "avpn", 3);
  assert.deepEqual({ ...db.prepare("SELECT kind, n FROM gen_usage WHERE day = ? AND key = ?").get(day, uK) }, { kind: "avpn", n: 1 });
  assert.equal(satir(db, "gen_usage"), 2);
});

test("uç: REZ_AL kullanılmaz — hiçbir rezerv/iş deyimi koşmaz; niyet çağrılarından sonra günlük Pro adedi ve açık iş kilidi aynen", async () => {
  const db = freshDb();
  const sql = [];
  const ic = d1(db);
  const DB = { prepare: s => { sql.push(s); return ic.prepare(s); }, batch: l => ic.batch(l) };
  for (let i = 0; i < 3; i++) assert.equal((await niyet(db, { ...GOVDE, istem: `${GOVDE.istem} ${i}` }, { who: "P", env: { ...UYE, DB }, f: sahteFetch(msj(IYI)).f })).status, 200);
  assert.ok(sql.length > 0);
  assert.ok(!sql.some(s => /INSERT INTO aivideo_pro_rezerv|UPDATE aivideo_pro_rezerv|aivideo_pro_is/.test(s)), sql.filter(s => /aivideo_pro_(rezerv|is)/.test(s)).join("\n"));
  // aynı kullanıcı hemen yönetmen rezervi alabilir (kilit yok) ve günlük adet 0'dan başlar
  const c = { db: d1(db), env: { AIVIDEO_F18: F18({ acik: "3" }) } };
  const rez = await rezervAl(c, { gunluk: 1 }, 3, 1000);
  assert.ok(rez.id, JSON.stringify(rez));
  assert.deepEqual(await rezervAl(c, { gunluk: 1 }, 3, 1000, Date.now() + 10 * 60e3), { hata: ["pro_gunluk", 429] });
  assert.equal(PRO_VARSAYILAN.gunluk, 10, "günlük Pro adedi değişmedi");
});

test("uç: havuz dolu (proTavan) → 503 tavan, model ve sayaç yok; önbellek isabeti havuz doluyken de döner", async () => {
  const db = freshDb();
  assert.equal((await niyet(db, GOVDE, { f: sahteFetch(msj(IYI)).f })).status, 200);
  const gun = genDay();
  db.prepare(`INSERT INTO llm_usage (day, feature, model, site, user_id, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)
    VALUES (?, 'avpro_yonet', 'claude-opus-5-5', 'smc', 2, 1, 0, 0, 1000000, 0, 0, 0, 0)`).run(gun);   // $20 → dolu
  const r = await niyet(db, { ...GOVDE, istem: "Yeni bir istek" }, { f: HATA_YOK });
  assert.equal(r.status, 503);
  assert.deepEqual(r.body, { ok: false, error: "tavan", charged: false });
  assert.equal(sayac(db, "avpn"), 1);
  assert.equal((await niyet(db, GOVDE, { f: HATA_YOK })).body.onbellek, true);
  // 0046 yoksa (göç öncesi) 503 migration_pending, model yok
  const db2 = freshDb();
  db2.exec("DROP TABLE aivideo_pro_rezerv");
  const m = await niyet(db2, GOVDE, { f: HATA_YOK });
  assert.equal(m.status, 503);
  assert.equal(m.body.error, "migration_pending");
});

test("uç: kişisel veri — istem metni hiçbir tabloda yok; yalnız llm_usage satırı + kullanıcıya bağlı önbellek (enum yanıtı)", async () => {
  const db = freshDb();
  const ISTEM = "Gizli kampanya: Zeynepin pastanesi için mesajlaşma skeci";
  assert.equal((await niyet(db, { ...GOVDE, istem: ISTEM }, { f: sahteFetch(msj({ ...IYI, bicim: "sohbet", aday: [] })).f })).status, 200);
  const tablolar = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name);
  for (const t of tablolar) {
    for (const r of db.prepare(`SELECT * FROM "${t}"`).all()) {
      assert.ok(!JSON.stringify(r).includes("Zeynep") && !JSON.stringify(r).includes("pastane"), `${t}: ${JSON.stringify(r)}`);
    }
  }
  const o = onbellek(db);
  assert.equal(o.length, 1);
  assert.equal(o[0].user_id, 2);
  assert.equal(o[0].mod, "plan");
  assert.deepEqual(Object.keys(JSON.parse(o[0].sonuc)).sort(), ["aday", "bicim", "guven", "neden_kod", "sorular"]);
  assert.match(o[0].istem_hash, /^[0-9a-f]{64}$/);
});

test("kapı ve gövde: pro kapalı / üye / oturumsuz 404, e-posta doğrulanmamış 403; bad_input alanları ve 413 (model çağrılmaz)", async () => {
  const db = freshDb();
  assert.equal((await niyet(db, GOVDE, { env: { AIVIDEO_F18: F18(false) } })).status, 404);
  assert.equal((await niyet(db, GOVDE, { who: "A" })).status, 404);
  assert.equal((await niyet(db, GOVDE, { who: null })).status, 404);
  const durum = async (b, alan) => {
    const r = await niyet(db, b);
    assert.equal(r.status, 400, JSON.stringify(b));
    assert.equal(r.body.error, "bad_input");
    assert.equal(r.body.field, alan, JSON.stringify(b));
  };
  await durum([1], "json");
  await durum({}, "istem");
  await durum({ istem: "ab" }, "istem");
  await durum({ istem: "x".repeat(2001) }, "istem");
  await durum({ ...GOVDE, dil: "de" }, "dil");
  await durum({ ...GOVDE, sure_sn: 20 }, "sure_sn");
  await durum({ ...GOVDE, sure_sn: "30" }, "sure_sn");
  const buyuk = await niyet(db, { ...GOVDE, istem: "x".repeat(13000) });
  assert.equal(buyuk.status, 413);
  // 2000 kod noktası emoji (≈ 8 KB) sınırın içinde kalır
  assert.equal((await niyet(db, { ...GOVDE, istem: "😀".repeat(2000) }, { f: sahteFetch(msj(IYI)).f })).status, 200);
  // dil/süre verilmezse tr/30 (proGovde varsayılanı); biçim alanı yok sayılır
  const { istekler, f } = sahteFetch(msj(IYI));
  assert.equal((await niyet(db, { istem: "Varsayılan dil ve süre", bicim: "test" }, { f })).status, 200);
  assert.match(istekler[0].body.messages[0].content, /- dil: tr\n- hedef_sure_sn: 30\n- izinli biçimler: ikili_sec, sohbet, konu\n/);
  const dv = freshDb();
  dv.exec(readFileSync(new URL("../migrations/0023_email_verify.sql", import.meta.url), "utf8"));
  dv.prepare("UPDATE users SET email_verified = 0 WHERE id = 2").run();
  const e = await niyet(dv, GOVDE, { env: { SMTP_USER: "u", SMTP_PASS: "p" } });
  assert.equal(e.status, 403);
  assert.equal(e.body.error, "email_unverified");
});

test("uç: izinli liste süreye ve oto_beta'ya göre (test ≤ 45 sn, burç ≥ 30 sn); listede olmayan öneri reddedilir", async () => {
  const db = freshDb();
  const env = { AIVIDEO_F18: F18({ acik: "", oto_beta: true }) };
  const s15 = sahteFetch(msj({ ...IYI, bicim: "test", aday: ["ikili_sec"] }));
  assert.equal((await niyet(db, { ...GOVDE, sure_sn: 15 }, { env, f: s15.f })).body.bicim, "test");
  assert.match(s15.istekler[0].body.messages[0].content, /- izinli biçimler: ikili_sec, sohbet, ilk_ne_gordun, test, konu\n/);
  const r60 = await niyet(db, { ...GOVDE, sure_sn: 60 }, { env, f: sahteFetch(msj({ ...IYI, bicim: "test" })).f });
  assert.equal(r60.status, 422, "60 sn'de test izinsiz");
});

test("sahte sağlayıcı (GEN_PROVIDER fake + DEV_ORIGINS): model çağrılmaz, sabit belirsiz yanıt; ölçüm yazılmaz; önbellek anahtarı gerçekten ayrı", async () => {
  const db = freshDb();
  const r = await niyet(db, GOVDE, { env: { GEN_PROVIDER: "fake", DEV_ORIGINS: "http://localhost:8788" }, f: HATA_YOK });
  assert.equal(r.status, 200);
  assert.deepEqual([r.body.bicim, r.body.aday, r.body.sorular.map(s => s.id)], ["oto", IZIN, ["kitle"]]);
  assert.equal(kullanim(db, "avpro_niyet").length, 0);
  // aynı veritabanında gerçek sağlayıcıya geçince sahte yanıt önbellekten dönmez
  const { istekler, f } = sahteFetch(msj({ ...IYI, bicim: "sohbet" }));
  const g = await niyet(db, GOVDE, { f });
  assert.deepEqual([g.body.bicim, g.body.onbellek, istekler.length], ["sohbet", undefined, 1]);
});

test("CPU: 2000 kod noktası istem + iki soru — istek başına medyan ≤ 10 ms (ısınmadan sonra; ağ/D1 dahil)", async () => {
  const db = freshDb();
  const iki = { ...IYI, sorular: S({ kitle: ["musteri", "ekip", "genel"], secenek_sayisi: ["4", "6", "8"] }) };
  let i = 0;
  const bir = async () => {
    const istem = `${i++} ` + "Müşteri tipleri indirim gününde ne yapar? ".repeat(48).slice(0, 1990);
    const { f } = sahteFetch(msj(iki));
    let r;
    const d = await blok(async () => { r = await niyet(db, { ...GOVDE, istem }, { f }); }, "surec");
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return d;
  };
  for (let k = 0; k < 10; k++) await bir();
  // süreç CPU'su (process.cpuUsage), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs); turda 30 istek (her istem farklı)
  const { medyan } = await butce(async () => { const xs = []; for (let k = 0; k < 30; k++) xs.push(await bir()); return ozet(xs); }, { kosul: s => s.medyan <= 10 });
  assert.ok(medyan <= 10, `medyan ${medyan.toFixed(2)} ms`);
});
