// node --test src/aivideo-pro-sayfa.test.mjs — F19-6 + F19-7: imzalı ham PNG yükleme (/pro/imza + /pro/sayfa), eleştiri (Opus,
// görsel blok), sunucuda yama uygulama + geri alma, kalite kapısı (bitti / taslak), idempotent tekrar. Gerçek ağ/LLM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  freshDb, d1, call, callHam, sahteFetch, HATA_YOK, akis, RED, F18, isEkle, isOku, kullanim, hepsiKod, png, ozet, KOD, OPUS_MUSD,
} from "./aivideo-pro-test-ortam.mjs";
// ortam cloudflare:* saplarını kurduktan sonra (statik içe aktarma bağlamada çözülürdü)
const { b64, pngMi, imzala } = await import("./aivideo-pro-sayfa.js");

const IMZA = "/gen/aivideo/pro/imza";
const sahneKod = (db, isId, s) => db.prepare("SELECT kod FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = ?").get(isId, s).kod;
const elestiri = (o = {}) => akis({ bitti: false, puan: 6, notlar: "Halka küçük; sayı artsın.", yamalar: [], ...o });
const YAMALAR = [
  { sahne: "kapak", eski: "var n=12", yeni: "var n=16" },          // uygulanır
  { sahne: "cevap_1", eski: "var n=12", yeni: "var n=window.fetch" }, // denetimden geçmez → geri alınır
  { sahne: "kapak", eski: "yok-boyle-bir-metin", yeni: "x" },        // eşleşmez
];
const turIs = (db, o = {}) => isEkle(db, { durum: "tur", kodlar: hepsiKod(), ...o });
async function imzaAl(db, isId, tur, bayt, o = {}) {
  const r = await call(db, { is_id: isId, tur_no: tur, sha256: ozet(bayt), ...(o.govde || {}) }, { path: IMZA, ...o });
  return r;
}

test("imza: yalnız sıradaki tur; durum 'tur' değilse 409; bozuk alanlar 400; başkasının işi / üye 404", async () => {
  const db = freshDb();
  const isId = turIs(db), p = png();
  const r = await imzaAl(db, isId, 1, p);
  assert.equal(r.status, 200);
  assert.match(r.body.imza, /^[0-9a-f]{64}$/);
  assert.equal(r.body.imza, await imzala({ GEN_SALT: "s" }, isId, 1, ozet(p)));
  assert.notEqual(r.body.imza, await imzala({ GEN_SALT: "baska" }, isId, 1, ozet(p)));
  const s = await imzaAl(db, isId, 2, p);
  assert.equal(s.status, 409);
  assert.equal(s.body.error, "tur_sira");
  const sahneDe = isEkle(db, { durum: "sahne" });
  assert.equal((await imzaAl(db, sahneDe, 1, p)).body.error, "durum");
  assert.equal((await call(db, { is_id: isId, tur_no: 1, sha256: "zz" }, { path: IMZA })).body.field, "sha256");
  assert.equal((await call(db, { is_id: isId, tur_no: 0, sha256: ozet(p) }, { path: IMZA })).body.field, "tur_no");
  assert.equal((await call(db, { is_id: isId, tur_no: 1, sha256: ozet(p), kurallar: "x" }, { path: IMZA })).body.field, "kurallar");
  const onun = turIs(db, { kullanici: 3 });
  assert.equal((await imzaAl(db, onun, 1, p)).status, 404);
  assert.equal((await imzaAl(db, isId, 1, p, { who: "A" })).status, 404);
  // tur sınırı ayardan: tur=1 iken tur 1 olur, tur_no=1 iş için tur 2 olmaz
  const env = { AIVIDEO_F18: F18({ acik: "", tur: 1 }) };
  const bir = turIs(db, { tur_no: 1 });
  assert.equal((await imzaAl(db, bir, 2, p, { env })).body.error, "tur_sira");
});

test("sayfa: imza / özet / PNG imzası / boyut / sahiplik denetimleri — hiçbiri LLM çağırmaz", async () => {
  const db = freshDb();
  const isId = turIs(db), p = png();
  const { body: { imza } } = await imzaAl(db, isId, 1, p);
  const q = { is: isId, tur: "1", imza };
  // bozuk imza → 403
  const b = await callHam(db, p, { ...q, imza: "0".repeat(64) });
  assert.equal(b.status, 403);
  assert.equal(b.body.error, "imza");
  // başka PNG (başka özet) aynı imzayla → 403
  assert.equal((await callHam(db, png(4096, 2), q)).status, 403);
  // imza başka tur için → 403
  assert.equal((await callHam(db, p, { ...q, tur: "2" })).status, 403);
  // PNG imzası yok → 400 png
  const duz = p.slice(); duz[0] = 0;
  const d = await callHam(db, duz, q);
  assert.equal(d.status, 400);
  assert.equal(d.body.field, "png");
  // 1,5 MB üstü → 413 (gövde okunmadan, content-length ile)
  assert.equal((await callHam(db, png(1572864 + 1), q)).status, 413);
  // bozuk sorgu alanları
  assert.equal((await callHam(db, p, { ...q, is: "XYZ" })).body.field, "is_id");
  assert.equal((await callHam(db, p, { ...q, tur: "0" })).body.field, "tur");
  assert.equal((await callHam(db, p, { ...q, imza: "kisa" })).body.field, "imza");
  // üye / oturumsuz / başkasının işi → 404
  assert.equal((await callHam(db, p, q, { who: "A" })).status, 404);
  assert.equal((await callHam(db, p, q, { who: null })).status, 404);
  const onun = turIs(db, { kullanici: 3 });
  const oi = await imzala({ GEN_SALT: "s" }, onun, 1, ozet(p));
  assert.equal((await callHam(db, p, { is: onun, tur: "1", imza: oi })).status, 404);
  assert.equal(isOku(db, isId).tur_no, 0);
});

test("sayfa: PNG Opus'a base64 görsel blok gider; yamalar sunucuda uygulanır, denetimden geçmeyen geri alınır; tekrar ücretsiz", async () => {
  const db = freshDb();
  const isId = turIs(db), p = png(20000, 3);
  const kurallar = { tasma: ["cevap_2"], kontrast: 3.1 };
  const { body: { imza } } = await imzaAl(db, isId, 1, p, { govde: { kurallar } });
  const s = sahteFetch(elestiri({ yamalar: YAMALAR }));
  const r = await callHam(db, p, { is: isId, tur: "1", imza }, { f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const ist = s.istekler[0].body;
  assert.equal(ist.model, "claude-opus-5-5");
  // avpe3 sırası: veri (proje, önbellekli) → kodlar (önbellekli) → görsel → küçük tur metni
  const [veri, kodBlok, gorsel, metin] = ist.messages[0].content;
  assert.equal(veri.type, "text");
  assert.deepEqual(veri.cache_control, { type: "ephemeral", ttl: "1h" });
  assert.match(veri.text, /<proje>/);
  assert.deepEqual(kodBlok.cache_control, { type: "ephemeral", ttl: "1h" });
  assert.match(kodBlok.text, /var n=12/);
  assert.equal(gorsel.type, "image");
  assert.equal(gorsel.source.media_type, "image/png");
  assert.equal(gorsel.source.data, Buffer.from(p).toString("base64"));
  assert.equal(metin.cache_control, undefined);
  assert.match(metin.text, /Tur 1 \/ 4/);
  assert.match(metin.text, /"kontrast":3.1/);
  assert.doesNotMatch(metin.text, /var n=12/);
  // yanıt
  assert.equal(r.body.tur, 1);
  assert.equal(r.body.durum, "tur");
  assert.equal(r.body.puan, 6);
  assert.equal(r.body.esik, 8);
  assert.equal(r.body.surum, "avpe3");
  assert.deepEqual(r.body.uygulanan, [0]);
  assert.deepEqual(r.body.hatalar.map(h => [h.i, h.hata]), [[1, "denetim:yasak:window"], [2, "yok"]]);
  assert.equal(r.body.tekrar, false);
  assert.match(r.body.sahneler.find(x => x.id === "kapak").kod, /var n=16/);
  // DB
  assert.match(sahneKod(db, isId, "kapak"), /var n=16/);
  assert.equal(sahneKod(db, isId, "cevap_1"), KOD);
  const is = isOku(db, isId);
  assert.equal(is.tur_no, 1);
  assert.equal(is.son_hash, ozet(p));
  assert.equal(is.durum, "tur");
  assert.equal(is.usd, OPUS_MUSD);
  assert.equal(kullanim(db, "avpro_elestiri").length, 1);
  // aynı PNG tekrar → kayıtlı sonuç, LLM yok, ücret yok
  const t = await callHam(db, p, { is: isId, tur: "1", imza }, { f: HATA_YOK });
  assert.equal(t.status, 200);
  assert.equal(t.body.tekrar, true);
  assert.deepEqual(t.body.uygulanan, [0]);
  assert.equal(t.body.puan, 6);
  assert.match(t.body.sahneler.find(x => x.id === "kapak").kod, /var n=16/);
  assert.equal(isOku(db, isId).usd, OPUS_MUSD);
  assert.equal(kullanim(db, "avpro_elestiri").length, 1);
  // tur 1 bittikten sonra tur 1 için yeni PNG → 409 (sıra)
  const p2 = png(20000, 4);
  const i2 = await imzala({ GEN_SALT: "s" }, isId, 1, ozet(p2));
  const z = await callHam(db, p2, { is: isId, tur: "1", imza: i2 });
  assert.equal(z.status, 409);
  assert.equal(z.body.error, "tur_sira");
});

test("yarış: aynı (tur, sha) eşzamanlı ikinci istek eski is'i okusa da sahne kodunu iki kez yamalamaz (yazım işareti)", async () => {
  const db = freshDb();
  const isId = turIs(db), p = png(20000, 9);
  const eskiIs = isOku(db, isId);                       // B'nin A commit etmeden önce okuduğu satır (tur_no = 0)
  const { body: { imza } } = await imzaAl(db, isId, 1, p);
  const q = { is: isId, tur: "1", imza };
  // eski metin yeni metnin alt dizesi: ikinci uygulama yine tek eşleşir ve kodu bozardı
  const yama = [{ sahne: "kapak", eski: "var n=12;", yeni: "var n=12;var q=1;" }];
  const a = await callHam(db, p, q, { f: sahteFetch(elestiri({ yamalar: yama })).f });
  assert.equal(a.status, 200, JSON.stringify(a.body));
  assert.equal(a.body.tekrar, false);
  const tekYamali = sahneKod(db, isId, "kapak");
  assert.equal(tekYamali.split("var q=1;").length - 1, 1);
  const yamaKaydi = db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 1 AND adim = 'yama'").get(isId).sonuc;
  // B: isYukle A'dan önceki satırı görür (erken tekrar denetimini geçer); sonrası gerçek DB (A'nın commit'i)
  const gercek = d1(db);
  let bayat = true;
  const DB = {
    batch: gercek.batch,
    prepare: sql => {
      const st = gercek.prepare(sql);
      if (bayat && /^SELECT \* FROM aivideo_pro_is WHERE is_id = \? AND kullanici = \?/.test(sql)) {
        bayat = false;
        return { ...st, bind: (...x) => ({ ...st.bind(...x), first: async () => ({ ...eskiIs }) }) };
      }
      return st;
    },
  };
  const b = await callHam(db, p, q, { env: { DB }, f: HATA_YOK });
  assert.equal(bayat, false, "bayat okuma kullanılmadı");
  assert.equal(b.status, 200, JSON.stringify(b.body));
  assert.equal(b.body.tekrar, true);
  assert.equal(sahneKod(db, isId, "kapak"), tekYamali);
  assert.equal(b.body.sahneler.find(x => x.id === "kapak").kod, tekYamali);
  assert.equal(db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 1 AND adim = 'yama'").get(isId).sonuc, yamaKaydi);
  assert.equal(isOku(db, isId).tur_no, 1);
  assert.equal(isOku(db, isId).usd, OPUS_MUSD);
  assert.equal(kullanim(db, "avpro_elestiri").length, 1);
});

test("kalite kapısı: eşik + bitti → bitti; son turda eşik altı → taslak (iadesiz, 1 ücretsiz deneme hakkı)", async () => {
  const db = freshDb();
  // eşik geçildi + model bitti dedi
  const a = turIs(db), pa = png(5000, 5);
  const ia = (await imzaAl(db, a, 1, pa)).body.imza;
  const ra = await callHam(db, pa, { is: a, tur: "1", imza: ia }, { f: sahteFetch(elestiri({ puan: 9, bitti: true })).f });
  assert.equal(ra.body.durum, "bitti");
  assert.equal(isOku(db, a).durum, "bitti");
  assert.ok(isOku(db, a).bitis > 0);
  // bitmiş işe yeni imza yok
  assert.equal((await imzaAl(db, a, 2, png(5000, 6))).body.error, "durum");
  // model bitti dedi ama eşik altı → taslak
  const b = turIs(db), pb = png(5000, 7);
  const ib = (await imzaAl(db, b, 1, pb)).body.imza;
  const rb = await callHam(db, pb, { is: b, tur: "1", imza: ib }, { f: sahteFetch(elestiri({ puan: 5, bitti: true })).f });
  assert.equal(rb.body.durum, "taslak");
  assert.equal(rb.body.deneme_hak, 1);
  // son tur (4) eşik altı → taslak, deneme hakkı 1
  const c = turIs(db, { tur_no: 3 }), pc = png(5000, 8);
  const ic = (await imzaAl(db, c, 4, pc)).body.imza;
  const rc = await callHam(db, pc, { is: c, tur: "4", imza: ic }, { f: sahteFetch(elestiri({ puan: 7 })).f });
  assert.equal(rc.body.durum, "taslak");
  assert.equal(isOku(db, c).durum, "taslak");
  assert.equal(isOku(db, c).deneme_hak, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 0);
  // son tur eşik üstü (bitti demese de) → bitti
  const d = turIs(db, { tur_no: 3 }), pd = png(5000, 9);
  const id = (await imzaAl(db, d, 4, pd)).body.imza;
  assert.equal((await callHam(db, pd, { is: d, tur: "4", imza: id }, { f: sahteFetch(elestiri({ puan: 8 })).f })).body.durum, "bitti");
  // ara turda eşik üstü ama bitti değil → tur sürer
  const e = turIs(db), pe = png(5000, 10);
  const ie = (await imzaAl(db, e, 1, pe)).body.imza;
  assert.equal((await callHam(db, pe, { is: e, tur: "1", imza: ie }, { f: sahteFetch(elestiri({ puan: 9 })).f })).body.durum, "tur");
  // eşik ayardan
  const env = { AIVIDEO_F18: F18({ acik: "", esik: 10 }) };
  const g = turIs(db), pg = png(5000, 11);
  const ig = (await imzaAl(db, g, 1, pg, { env })).body.imza;
  const rg = await callHam(db, pg, { is: g, tur: "1", imza: ig }, { env, f: sahteFetch(elestiri({ puan: 9, bitti: true })).f });
  assert.equal(rg.body.esik, 10);
  assert.equal(rg.body.durum, "taslak");
});

test("eleştiri reddi → arıza + iade; NDJSON akış; video tavanı taslak", async () => {
  const db = freshDb();
  const a = turIs(db), pa = png(3000, 12);
  const ia = (await imzaAl(db, a, 1, pa)).body.imza;
  const r = await callHam(db, pa, { is: a, tur: "1", imza: ia }, { f: sahteFetch(RED()).f });
  assert.equal(r.status, 422);
  assert.equal(r.body.error, "refused");
  assert.equal(isOku(db, a).durum, "ariza");
  assert.equal(db.prepare("SELECT durum FROM aivideo_pro_iade WHERE is_id = ?").get(a).durum, 1);
  // NDJSON
  const b = turIs(db), pb = png(3000, 13);
  const ib = (await imzaAl(db, b, 1, pb)).body.imza;
  const n = await callHam(db, pb, { is: b, tur: "1", imza: ib, akis: "1" }, { f: sahteFetch(elestiri({ yamalar: [YAMALAR[0]] })).f, ham: true });
  assert.equal(n.status, 200);
  assert.match(n.type, /ndjson/);
  const satirlar = n.metin.trim().split("\n").map(x => JSON.parse(x));
  const son = satirlar.at(-1);
  assert.equal(son.ok, true);
  assert.deepEqual(son.uygulanan, [0]);
  // video tavanı: harcama tavana dayanmış iş → LLM yok, taslak
  const c = turIs(db, { usd: 4.5e6 }), pc = png(3000, 14);
  const ic = (await imzaAl(db, c, 1, pc)).body.imza;
  const t = await callHam(db, pc, { is: c, tur: "1", imza: ic }, { f: HATA_YOK });
  assert.equal(t.status, 409);
  assert.equal(t.body.error, "tavan_video");
  assert.equal(isOku(db, c).durum, "taslak");
});

test("b64: yerel toBase64 ile parçalı btoa aynı; pngMi yalnız 8 baytlık imzaya bakar", () => {
  for (const n of [0, 1, 2, 3, 8, 32768, 32769, 100003]) {
    const u = png(Math.max(n, 8), n).subarray(0, n);
    assert.equal(b64(u, false), Buffer.from(u).toString("base64"));
    if (typeof u.toBase64 === "function") assert.equal(b64(u, true), b64(u, false));
  }
  assert.equal(pngMi(png(8)), true);
  assert.equal(pngMi(png(8).subarray(0, 7)), false);
  assert.equal(pngMi("\x89PNG\r\n\x1a\n"), false);
});
