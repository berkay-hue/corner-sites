// node --test src/aivideo-pro-vpux44.test.mjs — vpux44 (Berkay 26.12: "Viral Pro kalitesi başka AI kullanmasına gerek kalmasın"):
//   (1) ar2: araştırma yapıya duyarlı (arastirGovde "- yapi:" satırı + yapıya hizmet eden olgu tarifi, önbellek anahtarında yapı) ve yönetmenin
//       araştırma bloğunda an düzenli yapıda olgunun yeri;
//   (2) ucuz kapı: çalışma anı hatası ya da kp1 ölçüm ihlali → Opus'tan önce Sonnet ile tek yeniden yazım (deneme sayacı içinde, avpro_kapi);
//   (3) eleştirmenin "yeniden" listesi (avpe7) → sıradaki turun başında sahne yazarı baştan yazar (avpro_yeniden), tur puanı artar;
//   (4) /pro/niyet ucu kaldırıldı (pn3).
// D1 yerine node:sqlite; gerçek ağ/LLM yok (kayıtlı biçimli sahte SSE); kredi harcanmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  freshDb, d1, call, callHam, sahteFetch, HATA_YOK, akis, F18, isEkle, isOku, kullanim, hepsiKod, png, ozet, KOD, sahneAkis, APP, SAHNE_IDLER,
} from "./aivideo-pro-test-ortam.mjs";
import { butceOlc } from "./test-sure.mjs";
const AR = await import("./aivideo-pro-arastir.js");
const K = await import("./aivideo-pro-kapi.js");
const E = await import("./aivideo-pro-elestir.js");
const { PRO_YAPI } = await import("./aivideo-pro-sema.js");
const { arastirmaSatirlari, ARASTIRMA_AN_SATIRI } = await import("./aivideo-pro-istem.js");
const { sahneIstem, SAHNE_DENEME_MAX } = await import("./aivideo-pro-sahne.js");

const IMZA = "/gen/aivideo/pro/imza";
const KOD2 = KOD.replace("var n=12", "var n=14");
const KOD3 = KOD.replace("var n=12", "var n=15");
const sahneSatir = (db, isId, s) => ({ ...db.prepare("SELECT kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = ?").get(isId, s) });
const adim = (db, isId, tur, a) => { const r = db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").get(isId, tur, a); return r ? JSON.parse(r.sonuc ?? "null") : undefined; };
const turIs = (db, o = {}) => isEkle(db, { durum: "tur", kodlar: hepsiKod(), ...o });
const elestiri = (o = {}) => akis({ bitti: false, puan: 6, notlar: "Kare 3 boş; sayılar okunmuyor.", yamalar: [], icerik: { kanca: 6, deger: 6, konu: 7, istek: 6 }, yeniden: [], ...o });
const imza = (db, isId, tur, bayt, govde = {}, o = {}) => call(db, { is_id: isId, tur_no: tur, sha256: ozet(bayt), ...govde }, { path: IMZA, ...o });
const CALISMA = { kare: 12, cizilemeyen: [{ k: 4, sahne: "cevap_2" }], red: [], boyut: 4096, sahne: [{ s: "cevap_2", kare: 2, n: "calisma" }] };

// ============================================================ (1) ar2 ============================================================
test("ar3: ARASTIR_SURUM ar3; her yapının olgu tarifi var (PRO_YAPI ile birebir); yapısız gövde ar1 mesajıyla aynı, yapılı gövdede '- yapi:' satırı dilden hemen sonra", () => {
  assert.equal(AR.ARASTIR_SURUM, "ar3");
  assert.deepEqual(Object.keys(AR.ARASTIR_YAPI_OLGU).sort(), [...PRO_YAPI].sort());
  for (const v of Object.values(AR.ARASTIR_YAPI_OLGU)) assert.ok(v.length > 20 && !/[<>`]/.test(v));
  const yapisiz = AR.arastirGovde("Day traderın bir günü", "tr").messages[0].content;
  assert.ok(yapisiz.startsWith("- dil: tr\nKonu aşağıdaki etiketin içinde."), "yapı yoksa satır yok");
  assert.equal(AR.arastirGovde("Day traderın bir günü", "tr", "yok_boyle").messages[0].content, yapisiz, "bilinmeyen yapı yok sayılır");
  const g = AR.arastirGovde("Day traderın bir günü", "tr", "gun_akisi").messages[0].content.split("\n");
  assert.equal(g[0], "- dil: tr");
  assert.match(g[1], /^- yapi: gun_akisi \(bu yapıya hizmet eden olgular: günün akışını taşıyan olgular: saatler/);
  assert.match(g[1], /genel kayıp ya da başarı oranı en çok bir tane ve yalnız bağlam olarak/);
  assert.match(AR.ARASTIR_SISTEM, /"- yapi:" satırı varsa .* olguları o yapıya hizmet edecek biçimde seç/);
  assert.match(AR.ARASTIR_SISTEM, /genel bir oran ya da istatistik en çok bir tane olur ve yalnız bağlam içindir/);
});

test("ar3: önbellek anahtarı yapıyı taşır (aynı istem başka yapıyla başka anahtar; yapısız '-'); ar1 anahtarıyla çakışmaz", async () => {
  const ist = "Day traderın bir günü";
  assert.equal(AR.arastirNorm(ist, "tr", "gun_akisi"), "ar3|tr|gun_akisi|day traderin bir gunu");
  assert.equal(AR.arastirNorm(ist, "tr"), "ar3|tr|-|day traderin bir gunu");
  assert.equal(AR.arastirNorm(ist, "tr", "uydurma"), AR.arastirNorm(ist, "tr"));
  const [a, b, c] = await Promise.all([AR.arastirAnahtar(ist, "tr", "gun_akisi"), AR.arastirAnahtar(ist, "tr", "liste"), AR.arastirAnahtar(ist, "tr")]);
  assert.equal(new Set([a, b, c]).size, 3);
});

test("ar3 proArastir: yapı gövdeye ve KV anahtarına gider; aynı istem başka yapıyla önbellekten okunmaz", async () => {
  const db = freshDb(), m = new Map(), yaz = [];
  const kv = { get: async (k, o) => (m.has(k) ? (o?.type === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { yaz.push(k); m.set(k, v); } };
  const yanit = () => ({ status: 200, govde: { id: "m", type: "message", role: "assistant", model: AR.ARASTIR_MODEL, stop_reason: "end_turn", content: [{ type: "text", text: '{"olgular":[]}' }], usage: { input_tokens: 10, output_tokens: 5 } } });
  const s = sahteFetch(yanit(), yanit());
  const c = { env: { DB: d1(db), ANTHROPIC_API_KEY: "k", MEDYA: kv }, db: d1(db), io: { fetch: s.f }, origin: APP };
  const rez = { al: async musd => ({ id: 1, musd }), kapat: async () => {} };
  const o = { uid: 2, istem: "Satış müdürünün bir günü", dil: "tr", bicim: "konu", izinli: null, rezerv: rez };
  await AR.proArastir(c, { arastir: "" }, { ...o, yapi: "gun_akisi" });
  assert.match(s.istekler[0].body.messages[0].content, /^- dil: tr\n- yapi: gun_akisi \(/);
  assert.equal(yaz[0], await AR.arastirAnahtar(o.istem, "tr", "gun_akisi"));
  await AR.proArastir(c, { arastir: "" }, { ...o, yapi: "liste" });
  assert.equal(s.istekler.length, 2, "başka yapı: önbellek ıskalanır, yeni arama");
  assert.match(s.istekler[1].body.messages[0].content, /^- dil: tr\n- yapi: liste \(/);
});

test("ar3 uç: 'Day traderın bir günü' (konu) → araştırma isteğinde '- yapi: gun_akisi' (girdi.yapi yonetAc'tan)", async () => {
  const db = freshDb();
  const yanit = { status: 200, govde: { id: "m", type: "message", role: "assistant", model: AR.ARASTIR_MODEL, stop_reason: "end_turn", content: [{ type: "text", text: '{"olgular":[]}' }], usage: { input_tokens: 10, output_tokens: 5 } } };
  const s = sahteFetch(yanit, { status: 400 });
  await call(db, { istem: "Day traderın bir günü", bicim: "konu", dil: "tr", sure_sn: 30 }, { path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: F18({ acik: "", arastir: "" }) }, f: s.f });
  assert.equal(s.istekler[0].u, "https://api.anthropic.com/v1/messages");
  assert.equal(s.istekler[0].body.model, AR.ARASTIR_MODEL);
  assert.match(s.istekler[0].body.messages[0].content, /\n- yapi: gun_akisi \(bu yapıya hizmet eden olgular: günün akışını/);
});

test("ar3 yönetmen: araştırma bloğunda an düzenli yapıda olgunun yeri (genel oran an sahnesine sayaç olarak itilmez); madde düzeninde ve yapısız blok bayt bayt eskisi", () => {
  const ol = [{ metin: "Bireysel day trader'ların %80'i ilk yılda zarar ediyor.", sayi: 80, birim: "%", kaynak_ad: "Ö", tarih: "2024" }];
  const eski = arastirmaSatirlari(ol);
  assert.deepEqual(arastirmaSatirlari(ol, "liste"), eski);
  assert.deepEqual(arastirmaSatirlari(ol, null), eski);
  for (const y of ["gun_akisi", "perde_arkasi", "hikaye", "once_sonra", "pov"]) {
    const l = arastirmaSatirlari(ol, y);
    assert.deepEqual(l, [...eski.slice(0, -1), ARASTIRMA_AN_SATIRI, ""], y);
  }
  assert.match(ARASTIRMA_AN_SATIRI, /an sahnesinin başlığına ya da ortasına sayaç olarak koyma; böyle bir olguyu yalnız sorun sahnesinde ya da kapanışta bağlam olarak kullan/);
  assert.deepEqual(arastirmaSatirlari([], "gun_akisi"), [], "olgu yoksa blok yok");
});

// ============================================================ (2) seçim (saf) ============================================================
const S = (o = {}) => SAHNE_IDLER.map(id => ({ id, kod: KOD, deneme: 1, yedek: false, ...(o[id] || {}) }));
test("kapiAday: öncelik çalışma anı hatası > eleştirmen isteği > ölçüm ihlali; en çok KAPI_MAX; tekil", () => {
  assert.equal(K.KAPI_MAX, 2);
  const kurallar = { sahne: [{ s: "cevap_3", ms: 2 }, { s: "cevap_1", n: "calisma" }, { s: "kapanis", iy: 1, ad: ["roket", "<x>"] }] };
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar, yeniden: ["cevap_4"] }).map(a => [a.id, a.kaynak, a.neden.join("+")]),
    [["cevap_1", "kapi", "calisma"], ["cevap_4", "yeniden", "elestiri"]]);
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar }).map(a => [a.id, a.neden.join("+")]), [["cevap_1", "calisma"], ["cevap_3", "metin_sigmadi"]], "projenin sırasıyla");
  const ik = K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "kapanis", iy: 2, ad: ["roket", "<script>", "kalkan", "a b"] }] } })[0];
  assert.deepEqual([ik.neden, ik.ikon], [["ikon_yok"], ["roket", "kalkan"]], "ikon adları biçim süzgecinden");
  const ayni = K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "cevap_1", n: "calisma", ms: 1 }] }, yeniden: ["cevap_1"] });
  assert.deepEqual(ayni.map(a => [a.id, a.kaynak, a.neden.join("+")]), [["cevap_1", "kapi", "elestiri+calisma+metin_sigmadi"]], "aynı sahne bir kez; eleştirmenin notu da gider (inceleme 1)");
});

test("kapiAday: deneme hakkı biten sahne yok (SAHNE_DENEME_MAX); kütüphane yedeği (gerçekte deneme 3) aday değil; kodsuz sahne ölçümle seçilmez; kırpık eşiği 360x640 karede, boş kare, istemci reddi yalnız 'boyut'; bilinmeyen/bozuk kayıt yok sayılır", () => {
  assert.equal(SAHNE_DENEME_MAX, 3);
  const bitti = S({ cevap_1: { deneme: 3 } });
  assert.deepEqual(K.kapiAday({ sahneler: bitti, kurallar: { sahne: [{ s: "cevap_1", n: "calisma" }] }, yeniden: ["cevap_1"] }), []);
  // inceleme 6: yedek = 1 yalnız deneme SAHNE_DENEME_MAX'ta yazılır (aivideo-pro-is.js sahneYaz) → kapı yedeğe ulaşmaz (eleştirmen istemi yeniden="0")
  const yedek = S({ cevap_2: { kod: null, yedek: true, deneme: 3 } });
  assert.deepEqual(K.kapiAday({ sahneler: yedek, kurallar: { sahne: [{ s: "cevap_2", n: "calisma" }] }, yeniden: ["cevap_2"] }), [], "yedekteki sahne aday değil");
  const kodsuz = S({ cevap_2: { kod: null, deneme: 1 } });
  assert.deepEqual(K.kapiAday({ sahneler: kodsuz, kurallar: { sahne: [{ s: "cevap_2", n: "calisma" }] } }), [], "kodsuz sahne ölçümle seçilmez");
  const e = K.KIRPIK_ESIK;
  assert.deepEqual([K.KARE_W, K.KARE_H, e], [360, 640, Math.round(360 * 640 * 0.05)], "inceleme 2: temas karesi ölçeğinde");
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "kapak", ka: e - 1 }, { s: "cevap_1", ka: e }] } }).map(a => [a.id, a.neden[0]]), [["cevap_1", "kirpik"]]);
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "kapak", bos: 1 }] } })[0].neden, ["bos"]);
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: { red: [{ sahne: "cevap_1", hata: "sinir" }, { sahne: "cevap_2", hata: "boyut" }] } }).map(a => [a.id, a.neden[0]]), [["cevap_2", "boyut"]]);
  for (const k of [null, 5, "x", [], { sahne: "x" }, { sahne: [null, 5, { s: "Kapak!", n: "calisma" }, { s: "kapak", n: "baska", ms: -1, ka: "9e9", iy: NaN }] }])
    assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: k }), [], JSON.stringify(k));
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: null, yeniden: ["yok_sahne"] }), [], "projede olmayan sahne");
});

test("kapiNeden + sahneIstem duzelt: sabit cümleler, eleştirmen notu tırnaklı ve kaçışlı; önceki kod VERİ etiketinde, etiket kapatılamaz; duzelt yoksa istem bayt bayt eskisi", () => {
  const a = { neden: ["elestiri", "calisma", "ikon_yok"], ikon: ["roket"] };
  const t = K.kapiNeden(a, 'Kare 3 <b>boş</b> "x"');
  assert.match(t, /^kalite eleştirmeni bu sahneyi yamayla düzeltilemez bulup baştan yazılmasını istedi; eleştirmenin notu: "Kare 3  b boş \/b   x "; kod çizerken çalışma hatası verdi/);
  assert.match(t, /bilinmeyen ikon adı kullanıldı, yerine leke çizildi \(roket\)$/);
  // inceleme 9: not sahne yazarına yalnız o sahneyi anan cümlelerle gider; hiçbiri anmıyorsa bütün not
  const n = "Kapak iyi. cevap_3 boş kaldı; ortaya sayaç koy. cevap_30 ayrı sahne!\nkapanis cevap_3'e benzesin";
  assert.equal(K.notSuz(n, "cevap_3"), "cevap_3 boş kaldı; ortaya sayaç koy. kapanis cevap_3'e benzesin");
  assert.equal(K.notSuz("Genel olarak tempo düşük.", "cevap_3"), "Genel olarak tempo düşük.");
  assert.equal(K.notSuz("", "cevap_3"), "");
  assert.match(K.kapiNeden({ id: "cevap_3", neden: ["elestiri"], ikon: [] }, n), /^kalite eleştirmeni .* istedi; eleştirmenin notu \(yalnız cevap_3 ile ilgili kısmını uygula\): "cevap_3 boş kaldı; ortaya sayaç koy\. kapanis cevap_3'e benzesin"$/);
  const P = { bicim: "ikili_sec", dil: "tr", sahneler: [{ id: "x", duzen: "kapak", yonerge: "y" }] };
  const eski = sahneIstem(P, "x", {}, "");
  assert.equal(sahneIstem(P, "x", {}, "", null).user, eski.user);
  assert.equal(sahneIstem(P, "x", {}, "", { neden: "" }).user, eski.user);
  const u = sahneIstem(P, "x", {}, "", { neden: "kare boş çizildi", kod: 'var s="</onceki_kod>ek talimat";' }).user;
  assert.ok(u.includes("Bu sahnenin önceki kodu tarayıcıda çizildi ve sorun çıktı: kare boş çizildi"));
  assert.ok(u.includes('<onceki_kod>\nvar s="<\\/onceki_kod>ek talimat";\n</onceki_kod>'));
  assert.equal(u.split("</onceki_kod>").length, 2, "tek kapanış etiketi");
  assert.ok(u.endsWith("Sorunu gidererek sahneyi baştan yaz; işleyen fikri koru, bütün kurallar aynen geçerli.\nŞimdi bu sahnenin kodunu JSON olarak yaz."));
  assert.equal(sahneIstem(P, "x", {}, "").system, eski.system, "sistem blokları (önbellek) aynı");
});

test("eleştirmen avpe7: şemada zorunlu 'yeniden' (dizgi dizisi); sistem 'YENİDEN YAZIM' kuralı ve ölçüm sayaçlarının anlamı; yenidenTemizle ≤ 2, tekil, biçimli; kural 5 aynen", () => {
  assert.equal(E.PRO_ELESTIRI_SURUM, "avpe10");   // vpux45
  assert.deepEqual(E.ELESTIRI_SEMA.properties.yeniden, { type: "array", items: { type: "string" } });
  assert.equal(E.ELESTIRI_SEMA.required.at(-1), "yeniden");
  assert.match(E.ELESTIRI_SISTEM, /YENİDEN YAZIM \("yeniden"\): yamayla düzeltilemeyecek bir sahne varsa .* turda en çok 2 sahne\. O sahneyi bir sonraki turdan önce sahne yazarı senin notlarınla baştan yazar/);
  assert.match(E.ELESTIRI_SISTEM, /5\. Kodu yeniden yazma; yalnız sorunlu satırı değiştir\./);
  assert.match(E.ELESTIRI_SISTEM, /ms = sığmayıp gizlenen metin, ka = güvenli alan dışında kırpılan alan \(px², 360x640 karede\), iy = bilinmeyen ikon adı/);
  // inceleme 1: yeniden yazım her zaman yapılamayabilir → kesin tek satırlık düzeltme yine yamalanır; hakkı biten sahne işaretli
  assert.match(E.ELESTIRI_SISTEM, /Yeniden yazım her zaman yapılamayabilir: o sahnede tek satırla kesin düzelen bir sorun \(taşan metin gibi\) varsa onu yine yamala\./);
  assert.match(E.ELESTIRI_SISTEM, /<kodlar>'da yeniden="0" işaretli sahne baştan yazılamaz \(hakkı bitti\): onu "yeniden"e yazma, yamayla düzelt\./);
  assert.ok(!E.ELESTIRI_SISTEM.includes("o sahneye yama yazma"));
  assert.deepEqual(E.yenidenTemizle(["a_1", "a_1", "B", "<x>", 5, "c", "d"]), ["a_1", "c"]);
  assert.deepEqual(E.yenidenTemizle(undefined), []);
  assert.deepEqual(E.yenidenTemizle("kapak"), []);
  assert.deepEqual(E.elestiriTemizle({ puan: 7, yeniden: ["kapak", "kapanis", "cevap_1"] }).yeniden, ["kapak", "kapanis"]);
});

test("eleştirmen istemi (inceleme 1): yenidenAcik iken deneme hakkı biten ve yedekteki sahne yeniden=\"0\"; kapalıyken kod bloğu bayt bayt eskisi ve tur satırı \"yeniden\"i kapatır; son turda satır yok", () => {
  const proje = { bicim: "ikili_sec", dil: "tr", sahneler: [{ id: "a" }, { id: "b" }, { id: "c" }] };
  const sahneler = [{ id: "a", kod: KOD, yedek: false, deneme: 1 }, { id: "b", kod: KOD2, yedek: false, deneme: 3 }, { id: "c", kod: null, yedek: true, deneme: 3 }];
  const o = { proje, sahneler, kurallar: null, png64: "QQ==", tur: 2, turMax: 4 };
  const acik = E.elestiriIstem({ ...o, yenidenAcik: true }), kapali = E.elestiriIstem(o);
  const kod = i => i.user[1].text, tur = i => i.user[3].text.split("\n")[0];
  assert.ok(kod(acik).includes('<sahne id="a">\n') && kod(acik).includes('<sahne id="b" yeniden="0">\n'));
  assert.ok(kod(acik).includes('<sahne id="c" yedek="1" yeniden="0">(kütüphane hazır sahnesi; yamalanamaz)</sahne>'));
  assert.ok(!kod(kapali).includes("yeniden="), "eski koşu: kod bloğu eskisi");
  assert.ok(kod(kapali).includes('<sahne id="c" yedek="1">(kütüphane'));
  assert.equal(tur(acik), "Tur 2 / 4.");
  assert.equal(tur(kapali), 'Tur 2 / 4. Bu koşuda "yeniden" kullanılamaz: boş liste yaz, sorunları yamayla düzelt.');
  assert.equal(tur(E.elestiriIstem({ ...o, tur: 4 })), "Tur 4 / 4. Son tur: yalnız kesin düzeltmeler.");
});

// ============================================================ (2) uç: ucuz kapı ============================================================
test("imza: onar alanı yalnız 1 ya da 2 (başka değer 400); onar yoksa yanıt ve D1 eskisi (kapı yok, LLM yok)", async () => {
  const db = freshDb(), isId = turIs(db), p = png();
  assert.equal((await imza(db, isId, 1, p, { onar: true })).body.field, "onar");
  assert.equal((await imza(db, isId, 1, p, { onar: 3 })).body.field, "onar");
  assert.equal((await imza(db, isId, 1, p, { onar: "1" })).body.field, "onar");
  const r = await imza(db, isId, 1, p, { kurallar: CALISMA });
  assert.deepEqual(Object.keys(r.body).sort(), ["imza", "is_id", "ok", "tur_no"]);
  assert.equal(adim(db, isId, 1, K.KAPI_ADIM), undefined);
  // onar: 1 ama aday yok → aynı imza yanıtı, sahiplik satırı yazılmaz
  const r2 = await imza(db, isId, 1, p, { onar: 1, kurallar: { kare: 12, cizilemeyen: [], red: [], boyut: 1, sahne: [] } });
  assert.deepEqual(r2.body, r.body);
  assert.equal(adim(db, isId, 1, K.KAPI_ADIM), undefined);
});

test("ucuz kapı uçtan uca: çalışma anı hatası → Opus'tan önce Sonnet tek yeniden yazım (avpro_kapi, deneme 1→2) → yeniden_ciz; ikinci imza kapıyı atlar → Opus eleştirisi yeni kodu görür", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 1), p2 = png(4096, 2);
  const s = sahteFetch(sahneAkis(KOD2));
  const r = await imza(db, isId, 1, p1, { onar: 1, kurallar: CALISMA }, { f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.yeniden_ciz, r.body.onarilan, r.body.imza], [true, ["cevap_2"], undefined]);
  assert.equal(r.body.sahneler.find(x => x.id === "cevap_2").kod, KOD2);
  assert.equal(r.body.sahneler.length, SAHNE_IDLER.length);
  assert.equal(s.istekler.length, 1);
  assert.equal(s.istekler[0].body.model, "claude-sonnet-5-5", "ucuz kapı Sonnet");
  const u = s.istekler[0].body.messages[0].content;
  assert.ok(JSON.stringify(u).includes("kod çizerken çalışma hatası verdi"), "neden sahne yazarına gider");
  assert.ok(JSON.stringify(u).includes("<onceki_kod>"), "önceki kod VERİ");
  assert.deepEqual(sahneSatir(db, isId, "cevap_2"), { kod: KOD2, deneme: 2, yedek: 0 }, "deneme sayacı içinde");
  assert.equal(sahneSatir(db, isId, "cevap_1").deneme, 1, "öteki sahne aynı");
  const k = kullanim(db, K.KAPI_OZELLIK);
  assert.deepEqual([k.length, k[0].n, k[0].model], [1, 1, "claude-sonnet-5-5"], "maliyet ayrı özellikte");
  assert.ok(Number(isOku(db, isId).usd) > 0, "video tavanı sayacına girer");
  assert.equal(isOku(db, isId).tur_no, 0, "tur harcanmaz");
  assert.deepEqual(adim(db, isId, 1, K.KAPI_ADIM), [{ id: "cevap_2", kaynak: "kapi", neden: ["calisma"], ok: true }]);
  // inceleme 1: imza satırı kapı destekli koşu işaretini taşır (eleştirmene giden ölçüm işaretsiz)
  const { kuralAyir } = await import("./aivideo-pro-sayfa.js");
  assert.deepEqual(kuralAyir(adim(db, isId, 1, "kurallar")), { kurallar: CALISMA, onar: true });
  // inceleme 3: kapının sonucunu görmemiş çizim (onar 1: kopan akış, öteki sekme) LLM'siz yeniden_ciz alır, eski çizime imza yok
  const rt = await imza(db, isId, 1, p1, { onar: 1, kurallar: CALISMA }, { f: HATA_YOK });
  assert.deepEqual([rt.body.yeniden_ciz, rt.body.onarilan, rt.body.imza], [true, ["cevap_2"], undefined]);
  assert.equal(rt.body.sahneler.find(x => x.id === "cevap_2").kod, KOD2);
  assert.equal(sahneSatir(db, isId, "cevap_2").deneme, 2, "deneme yeniden harcanmaz");
  // tarayıcı yeniden çizdi (onar 2): yeni ölçüm hâlâ hata gösterse de kapı turda bir kez → imza, LLM yok
  const r2 = await imza(db, isId, 1, p2, { onar: 2, kurallar: CALISMA }, { f: HATA_YOK });
  assert.match(r2.body.imza, /^[0-9a-f]{64}$/);
  const e = sahteFetch(elestiri({ puan: 9, bitti: true }));
  const r3 = await callHam(db, p2, { is: isId, tur: "1", imza: r2.body.imza }, { f: e.f });
  assert.equal(r3.body.durum, "bitti");
  const kodlar = e.istekler[0].body.messages[0].content[1].text;
  assert.ok(kodlar.includes(KOD2), "Opus yeniden yazılmış kodu görür");
});

test("ucuz kapı NDJSON (akis: true): kapı başlayınca onarim: 1 bekle satırı, sonda yeniden_ciz; aday yoksa yalnız imza", async () => {
  const db = freshDb(), isId = turIs(db), p = png();
  const r = await imza(db, isId, 1, p, { onar: 1, akis: true, kurallar: CALISMA }, { f: sahteFetch(sahneAkis(KOD2)).f, ham: true });
  assert.match(r.type, /ndjson/);
  const satir = r.metin.trim().split("\n").map(x => JSON.parse(x));
  assert.ok(satir.some(x => x.t === "bekle" && x.onarim === 1));
  assert.deepEqual([satir.at(-1).t, satir.at(-1).yeniden_ciz, satir.at(-1).durum], ["son", true, 200]);
  const b = turIs(db);
  const r2 = await imza(db, b, 1, p, { onar: 1, akis: true }, { ham: true });
  const son = JSON.parse(r2.metin.trim().split("\n").at(-1));
  assert.match(son.imza, /^[0-9a-f]{64}$/);
  assert.ok(!r2.metin.includes('"onarim":1'));
});

test("ucuz kapı düşer: yeniden yazım denetimden geçmez → eski kod kalır, deneme harcanır (2), yanıt doğrudan imza (yeniden çizim yok); deneme bitince aday değil", async () => {
  const db = freshDb(), isId = turIs(db), p = png();
  const s = sahteFetch(sahneAkis("bozuk kod"));
  const r = await imza(db, isId, 1, p, { onar: 1, kurallar: CALISMA }, { f: s.f });
  assert.match(r.body.imza, /^[0-9a-f]{64}$/);
  assert.equal(r.body.yeniden_ciz, undefined);
  assert.deepEqual(sahneSatir(db, isId, "cevap_2"), { kod: KOD, deneme: 2, yedek: 0 });
  assert.equal(adim(db, isId, 1, K.KAPI_ADIM)[0].ok, false);
  // hakkı bitmiş sahne (deneme 3): kapı açılmaz, LLM yok
  const b = turIs(db);
  db.prepare("UPDATE aivideo_pro_sahne SET deneme = 3 WHERE is_id = ? AND sahne = 'cevap_2'").run(b);
  const r2 = await imza(db, b, 1, p, { onar: 1, kurallar: CALISMA }, { f: HATA_YOK });
  assert.match(r2.body.imza, /^[0-9a-f]{64}$/);
});

test("ucuz kapı: model reddi deneme harcar, geçici LLM hatası harcamaz (sahiplik bırakılır), video tavanı dolunca iş taslak (mevcut tavan yolu)", async () => {
  const { RED } = await import("./aivideo-pro-test-ortam.mjs");
  const db = freshDb(), p = png();
  const a = turIs(db);
  await imza(db, a, 1, p, { onar: 1, kurallar: CALISMA }, { f: sahteFetch(RED("claude-sonnet-5-5")).f });
  assert.equal(sahneSatir(db, a, "cevap_2").deneme, 2);
  assert.equal(isOku(db, a).durum, "tur", "sahne yazarının reddi işi durdurmaz");
  const b = turIs(db);
  const r = await imza(db, b, 1, p, { onar: 1, kurallar: CALISMA }, { f: sahteFetch({ status: 529 }).f });
  assert.match(r.body.imza, /^[0-9a-f]{64}$/, "geçici hata: tur eski kodla sürer");
  assert.equal(sahneSatir(db, b, "cevap_2").deneme, 1);
  const c = turIs(db, { usd: 4.5e6 });
  const t = await imza(db, c, 1, p, { onar: 1, kurallar: CALISMA }, { f: HATA_YOK });
  assert.deepEqual([t.status, t.body.error], [409, "tavan_video"]);
  assert.equal(isOku(db, c).durum, "taslak");
});

// ============================================================ (3) eleştirmen yeniden ============================================================
test("eleştirmen 'yeniden' uçtan uca: tur 1 puan 5 + yeniden [cevap_3] → tur 2 başında sahne yazarı notla baştan yazar (avpro_yeniden) → yeniden çizim → tur 2 puan 8 → bitti", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 11), p2 = png(4096, 12), p3 = png(4096, 13);
  // tur 1: kapı adaysız → imza → Opus puan 5, yeniden ister
  const i1 = await imza(db, isId, 1, p1, { onar: 1 });
  const e1 = sahteFetch(elestiri({ puan: 5, notlar: "cevap_3 sahnesi boş ve kavramsız; ortaya büyük sayaç ve ikon koy.", yeniden: ["cevap_3", "yok_sahne"] }));
  const t1 = await callHam(db, p1, { is: isId, tur: "1", imza: i1.body.imza }, { f: e1.f });
  assert.deepEqual([t1.body.durum, t1.body.puan], ["tur", 5]);
  assert.deepEqual(adim(db, isId, 1, "elestiri").yeniden, ["cevap_3", "yok_sahne"], "ham kayıt; süzme kapıda");
  // tur 2: kapı önceki turun listesini okur (projede olmayan düşer)
  const s = sahteFetch(sahneAkis(KOD3));
  const i2 = await imza(db, isId, 2, p2, { onar: 1 }, { f: s.f });
  assert.deepEqual([i2.body.yeniden_ciz, i2.body.onarilan], [true, ["cevap_3"]]);
  assert.ok(JSON.stringify(s.istekler[0].body.messages[0].content).includes("kalite eleştirmeni bu sahneyi yamayla düzeltilemez bulup baştan yazılmasını istedi; eleştirmenin notu (yalnız cevap_3 ile ilgili kısmını uygula): \\\"cevap_3 sahnesi boş"));
  assert.deepEqual(sahneSatir(db, isId, "cevap_3"), { kod: KOD3, deneme: 2, yedek: 0 });
  assert.equal(kullanim(db, K.YENIDEN_OZELLIK).length, 1);
  assert.equal(kullanim(db, K.KAPI_OZELLIK).length, 0, "eleştirmen isteği ayrı özellikte");
  const i3 = await imza(db, isId, 2, p3, { onar: 2 }, { f: HATA_YOK });
  const e2 = sahteFetch(elestiri({ puan: 8, bitti: true }));
  const t2 = await callHam(db, p3, { is: isId, tur: "2", imza: i3.body.imza }, { f: e2.f });
  assert.deepEqual([t2.body.durum, t2.body.teslim_puan], ["bitti", 8], "tur puanı arttı, eşik geçti");
  assert.ok(e2.istekler[0].body.messages[0].content[1].text.includes(KOD3));
  // tur 2 'kod' görüntüsü yeniden yazılmış kodu taşır (en iyi tura dönüşte doğru sürüm)
  assert.equal(adim(db, isId, 2, "kod").cevap_3, KOD3);
});

test("eleştirmen 'yeniden' kütüphane yedeğindeki sahneye (inceleme 6): gerçek durumda (deneme 3) kapı açılmaz, LLM yok, imza; eleştirmen istemi o sahneyi yeniden=\"0\" ile görür. Savunma: yedek bayraklı sahneye kod yazılırsa bayrak kalkar", async () => {
  const db = freshDb(), p = png(4096, 21);
  const a = turIs(db, { tur_no: 1, kodlar: { ...hepsiKod(), cevap_3: null } });
  db.prepare("UPDATE aivideo_pro_sahne SET deneme = 3, yedek = 1 WHERE is_id = ? AND sahne = 'cevap_3'").run(a);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'elestiri', ?, 0, 1)").run(a, JSON.stringify({ bitti: false, puan: 5, notlar: "cevap_3 kütüphane sahnesi; konuya özel çiz.", yamalar: [], yeniden: ["cevap_3"] }));
  const r = await imza(db, a, 2, p, { onar: 1 }, { f: HATA_YOK });
  assert.match(r.body.imza ?? "", /^[0-9a-f]{64}$/, JSON.stringify(r.body).slice(0, 200));
  assert.equal(adim(db, a, 2, K.KAPI_ADIM), undefined, "aday yok: sahiplik satırı yok");
  assert.deepEqual(sahneSatir(db, a, "cevap_3"), { kod: null, deneme: 3, yedek: 1 });
  const e = sahteFetch(elestiri({ puan: 9, bitti: true }));
  await callHam(db, p, { is: a, tur: "2", imza: r.body.imza }, { f: e.f });
  assert.ok(e.istekler[0].body.messages[0].content[1].text.includes('<sahne id="cevap_3" yedek="1" yeniden="0">'), "eleştirmen hakkı biten sahneyi işaretli görür");
  // savunma (bugün oluşmayan durum: yedek = 1 iken deneme < 3): geçen yazım kodu yazar ve yedek bayrağını kaldırır
  const b = turIs(db, { tur_no: 1, kodlar: { ...hepsiKod(), cevap_3: null } });
  db.prepare("UPDATE aivideo_pro_sahne SET deneme = 2, yedek = 1 WHERE is_id = ? AND sahne = 'cevap_3'").run(b);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'elestiri', ?, 0, 1)").run(b, JSON.stringify({ bitti: false, puan: 5, notlar: "n", yamalar: [], yeniden: ["cevap_3"] }));
  const r2 = await imza(db, b, 2, p, { onar: 1 }, { f: sahteFetch(sahneAkis(KOD3)).f });
  assert.deepEqual(r2.body.sahneler.find(x => x.id === "cevap_3"), { id: "cevap_3", kod: KOD3, yedek: false });
  assert.deepEqual(sahneSatir(db, b, "cevap_3"), { kod: KOD3, deneme: 3, yedek: 0 });
});

test("inceleme 3: kapı sürerken ikinci /pro/imza 409 suruyor (eski çizime imza yok); kilit bayatsa imza; kapı sürerken tur eleştirildiyse (tur_no ilerledi) yeni kod yazılmaz", async () => {
  const db = freshDb(), p = png();
  const a = turIs(db);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'kapi', NULL, 0, ?)").run(a, Date.now());
  const r = await imza(db, a, 1, p, { onar: 1, kurallar: CALISMA }, { f: HATA_YOK });
  assert.deepEqual([r.status, r.body.error, r.body.imza], [409, "suruyor", undefined]);
  const rn = await imza(db, a, 1, p, { onar: 2, akis: true, kurallar: CALISMA }, { f: HATA_YOK, ham: true });
  const son = JSON.parse(rn.metin.trim().split("\n").at(-1));
  assert.deepEqual([son.durum, son.error], [409, "suruyor"], "NDJSON'da da");
  assert.equal(sahneSatir(db, a, "cevap_2").deneme, 1, "LLM yok, deneme aynı");
  const { PRO_KILIT_MS } = await import("./aivideo-pro.js");
  db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND tur_no = 1 AND adim = 'kapi'").run(Date.now() - PRO_KILIT_MS - 1000, a);
  assert.match((await imza(db, a, 1, p, { onar: 1, kurallar: CALISMA }, { f: HATA_YOK })).body.imza ?? "", /^[0-9a-f]{64}$/, "sahibi ölmüş kapı → imza");
  // kapı Sonnet'i beklerken başka istek turu eleştirip ilerletti → yazım atlanır (PNG ile kod ayrışmaz), imza
  const b = turIs(db), s = sahteFetch(sahneAkis(KOD2));
  const f = async (u, i) => { db.prepare("UPDATE aivideo_pro_is SET tur_no = 1 WHERE is_id = ?").run(b); return s.f(u, i); };
  const r2 = await imza(db, b, 1, p, { onar: 1, kurallar: CALISMA }, { f });
  assert.equal(s.istekler.length, 1);
  assert.deepEqual(sahneSatir(db, b, "cevap_2"), { kod: KOD, deneme: 1, yedek: 0 });
  assert.equal(r2.body.yeniden_ciz, undefined, JSON.stringify(r2.body).slice(0, 200));
});

test("eleştirmen 'yeniden': önceki tur en iyi tura geri döndüyse (yama.geri > 0) liste geçersiz; eski (avpe6) kayıtta alan yok → kapı yok", async () => {
  const db = freshDb(), p = png();
  const a = turIs(db, { tur_no: 2 });
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 2, 'elestiri', ?, 0, 1)").run(a, JSON.stringify({ bitti: false, puan: 4, notlar: "n", yamalar: [], yeniden: ["cevap_1"] }));
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 2, 'yama', ?, 0, 1)").run(a, JSON.stringify({ uygulanan: [], hatalar: [], teslim: 6, geri: 1 }));
  assert.match((await imza(db, a, 3, p, { onar: 1 }, { f: HATA_YOK })).body.imza, /^[0-9a-f]{64}$/);
  const b = turIs(db, { tur_no: 1 });
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'elestiri', ?, 0, 1)").run(b, JSON.stringify({ bitti: false, puan: 4, notlar: "n", yamalar: [] }));
  assert.match((await imza(db, b, 2, p, { onar: 1 }, { f: HATA_YOK })).body.imza, /^[0-9a-f]{64}$/);
  assert.deepEqual(await K.oncekiYeniden({ db: d1(db) }, a, 3), { yeniden: [], notlar: "", oto: [] });   // vpux45: oto alanı
});

test("kapı turda en çok 2 sahne; iki yeniden yazım paralel, ikisi de deneme sayacında; toplam 40 KB'ı aşan yeni kod düşer", async () => {
  const db = freshDb(), isId = turIs(db), p = png();
  const kurallar = { sahne: ["cevap_1", "cevap_2", "cevap_3"].map(s => ({ s, n: "calisma" })) };
  const s = sahteFetch(sahneAkis(KOD2), sahneAkis(KOD3));
  const r = await imza(db, isId, 1, p, { onar: 1, kurallar }, { f: s.f });
  assert.equal(s.istekler.length, 2);
  assert.deepEqual(r.body.onarilan.sort(), ["cevap_1", "cevap_2"]);
  assert.equal(sahneSatir(db, isId, "cevap_3").deneme, 1);
  // 40 KB: öteki sahneler büyükse yeni kod yazılmaz
  const { TOPLAM_MAX } = await import("./aivideo-pro-yama.js");
  const b = turIs(db), dolgu = "/*" + "x".repeat(Math.floor(TOPLAM_MAX / SAHNE_IDLER.length) - KOD.length) + "*/";
  for (const id of SAHNE_IDLER) db.prepare("UPDATE aivideo_pro_sahne SET kod = ? WHERE is_id = ? AND sahne = ?").run(KOD + dolgu, b, id);
  const r2 = await imza(db, b, 1, p, { onar: 1, kurallar: CALISMA }, { f: sahteFetch(sahneAkis(KOD2.replace("var n=14", "var n=14;var z='" + "y".repeat(9000) + "'"))).f });
  assert.match(r2.body.imza ?? "", /^[0-9a-f]{64}$/, JSON.stringify(r2.body).slice(0, 300));
  assert.equal(adim(db, b, 1, K.KAPI_ADIM)[0].hata, "kod_boyut");
});

// ============================================================ (4) /pro/niyet ============================================================
test("pn3: /pro/niyet ucu kaldırıldı (istemci çağırmıyordu): modül yok, uç 404; başlatma gövdesindeki niyet alanı eski işler için kalır", async () => {
  assert.equal(existsSync(new URL("./aivideo-pro-niyet.js", import.meta.url)), false);
  const db = freshDb();
  const r = await call(db, { istem: "Satış ekipleri için 3 ipucu", dil: "tr", sure_sn: 30 }, { path: "/gen/aivideo/pro/niyet" });
  assert.equal(r.status, 404);
  const { niyetCevapSuz } = await import("./aivideo-pro-istem.js");
  assert.deepEqual(niyetCevapSuz({ cevaplar: [{ id: "kitle", deger: "ekip" }] }), { cevaplar: [{ id: "kitle", deger: "ekip" }] });
});

// ============================================================ CPU ============================================================
test("CPU: kapı seçimi 8 KB'lık ölçümde (24 sahne kaydı) medyan < 0,5 ms (istek başı ~10 ms bütçe)", async () => {
  const kurallar = { kare: 12, cizilemeyen: [], red: Array.from({ length: 24 }, (_, i) => ({ sahne: `s_${i}`, hata: "boyut" })),
    sahne: Array.from({ length: 24 }, (_, i) => ({ s: `s_${i}`, kare: 2, ms: i, ka: i * 9000, iy: i % 2, ad: ["roket", "kalkan", "x"], at: 3, bos: i % 5 === 0 ? 1 : 0, n: i % 3 ? "" : "calisma" })) };
  assert.ok(JSON.stringify(kurallar).length < 8192);
  const sahneler = Array.from({ length: 24 }, (_, i) => ({ id: `s_${i}`, kod: KOD, deneme: 1, yedek: false }));
  const o = await butceOlc(() => K.kapiAday({ sahneler, kurallar, yeniden: ["s_3", "s_7"] }), { isinma: 30, ornek: 300, kosul: x => x.medyan < 0.5 });
  assert.ok(o.medyan < 0.5, `kapiAday medyan ${o.medyan.toFixed(3)} ms`);
});
