// node --test src/aivideo-pro-liste.test.mjs — vpux213 (G7/GX5.1 sunucu, Y6, N4.1 kalıcı): Viral Pro Projeler listesi (/pro/liste),
// silme (/pro/sil: vpux22 saklamasıyla aynı alanlar, durum 'silindi' → her uçta 404), yeni işte kabuk sürümü (girdi.kabuk; istemci KAYNAK
// paritesi) ve /pro/is girdi_bicim + kabuk. D1 yerine node:sqlite; gerçek ağ/LLM yok, göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butceOlc } from "./test-sure.mjs";
import { readFileSync } from "node:fs";
import { freshDb, d1, call, sahteFetch, akis, sahneAkis, isEkle, isOku, hepsiKod, ikili, KOD, F18, png, ozet, callHam, PALET } from "./aivideo-pro-test-ortam.mjs";
// ortam cloudflare:* saplarını kurduktan sonra
const { genCleanup, PRO_SAKLAMA_GUN, proSilIfadeleri } = await import("./generate.js");
const { LISTE_SAYFA, SIL_DURUM, LISTE_BAYAT_UST } = await import("./aivideo-pro-is.js");
const { denetimOzeti, SAHIP_SQL, arizaYaz, PRO_KILIT_MS } = await import("./aivideo-pro.js");
const { proDenetle, PRO_SINIR } = await import("./aivideo-pro-sema.js");
const { PRO_KABUK, PRO_KABUK_V, PRO_KABUK_KAYIT } = await import("./aivideo-pro-kutuphane-doc.js");
const { imzala } = await import("./aivideo-pro-sayfa.js");

const GUN = 864e5;
const LISTE = "/gen/aivideo/pro/liste", SIL = "/gen/aivideo/pro/sil", IS = "/gen/aivideo/pro/is", YONET = "/gen/aivideo/pro/yonet";
const SAHNE = "/gen/aivideo/pro/sahne", IMZA = "/gen/aivideo/pro/imza", GERI = "/gen/aivideo/pro/geri";
const GOVDE = { istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 };
const yas = (db, isId, ms) => db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(ms, isId);
const satirlar = (db, tablo, isId) => db.prepare(`SELECT * FROM ${tablo} WHERE is_id = ? ORDER BY 1, 2, 3`).all(isId).map(r => ({ ...r }));
// İş + bağımlı satırlar (aivideo-pro-saklama.test.mjs dolu() ile aynı kurgu)
function dolu(db, { kullanici = 2, durum = "bitti", neden = "esik", ...o } = {}) {
  const isId = isEkle(db, { kullanici, durum, tur_no: 2, usd: 41000, kodlar: { ...hepsiKod(), kapanis: null }, ...o });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = ? WHERE is_id = ?").run(durum === "taslak" ? neden : null, isId);
  for (const [tur, adim, sonuc, musd] of [[2, "elestiri", { puan: 7, notlar: "Halka küçük." }, 12000], [0, "sahne:kapak:0", { kod: KOD }, 3000],
    [2, "yama", { uygulanan: [0], hatalar: ["kapak: Halka küçük."], teslim: 7, geri: 0 }, 0], [2, "kurallar", { kareler: ["kapak"] }, 0]])
    db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, ?, ?, ?, ?)").run(isId, tur, adim, JSON.stringify(sonuc), musd, Date.now());
  db.prepare("INSERT INTO aivideo_pro_geri (is_id, kullanici, puan, notu, zaman, guncelleme) VALUES (?, ?, 4, 'Kapak çok kalabalık, Ayşe Hanım beğenmedi', ?, ?)")
    .run(isId, kullanici, Date.now(), Date.now());
  return isId;
}
const liste = (db, body = {}, o = {}) => call(db, body, { path: LISTE, ...o });

// ---- /pro/liste ----
test("liste: sahibin bitti/taslak işleri + vpux34 süren işler (yonetmen/sahne/tur), yeniden eskiye; arızalı, silinmiş ve başkasının işi yok; satır alanları", async () => {
  const db = freshDb();
  const now = Date.now();
  const bitti = dolu(db), taslak = dolu(db, { durum: "taslak", neden: "tur", kaynak_is: "f".repeat(32) });
  yas(db, bitti, now - 2 * GUN); yas(db, taslak, now - GUN);
  const suren = {};
  for (const [i, durum] of ["yonetmen", "sahne", "tur", "ariza", "silindi"].entries()) { const id = isEkle(db, { durum, tur_no: durum === "tur" ? 2 : 0 }); yas(db, id, now - i * 1000); suren[durum] = id; }
  yas(db, isEkle(db, { kullanici: 3, durum: "bitti" }), now);   // başkasının
  const r = await liste(db);
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.imlec, null);
  assert.equal(r.body.saklama_gun, PRO_SAKLAMA_GUN);
  assert.equal(r.body.tur_max, 4, "vpux34: rozet 'n/m' için tur sınırı (sunucu ayarı)");
  assert.deepEqual(r.body.isler.map(x => x.is_id), [suren.yonetmen, suren.sahne, suren.tur, taslak, bitti], "yeniden eskiye; ariza/silindi yok");
  assert.deepEqual(r.body.isler.slice(0, 3).map(x => [x.durum, x.tur_no]), [["yonetmen", 0], ["sahne", 0], ["tur", 2]]);
  assert.deepEqual(r.body.isler[3], {
    is_id: taslak, durum: "taslak", taslak_neden: "tur", bicim: "oto", proje_bicim: "ikili_sec", sure: 30, baslik: "1–4 arası bir kutu seç",
    olusturma: now - GUN, kaynak_is: "f".repeat(32), kabuk: null, tur_no: 2,
  });
  assert.equal((await liste(db, {}, { env: { AIVIDEO_F18: F18({ acik: "", tur: 2 }) } })).body.tur_max, 2);
  assert.equal(r.body.isler[4].taslak_neden, null);
  // istem, proje metni, sahne kodu listeye sızmaz
  const metin = JSON.stringify(r.body);
  for (const yok of ["Pazarlama için", "Kutu 1", "seslendirme", "palet", KOD.slice(0, 40)]) assert.ok(!metin.includes(yok), yok);
});

test("liste: 30 günlük saklama ile aynı sınır — 31 günlük iş (temizlik henüz koşmamış olsa da) yok, 29 günlük iş var", async () => {
  const db = freshDb();
  const eski = dolu(db), yeni = dolu(db);
  yas(db, eski, Date.now() - 31 * GUN); yas(db, yeni, Date.now() - 29 * GUN);
  assert.notEqual(isOku(db, eski).proje, null, "temizlik koşmadı: proje hâlâ dolu");
  const r = await liste(db);
  assert.deepEqual(r.body.isler.map(x => x.is_id), [yeni]);
});

test("liste: sayfa 30, imleçle ikinci/üçüncü sayfa; aynı milisaniyedeki işler is_id ile ayrılır, tekrar/atlama yok; boş liste", async () => {
  const db = freshDb();
  assert.deepEqual((await liste(db)).body, { ok: true, isler: [], imlec: null, saklama_gun: 30, tur_max: 4 });
  assert.equal(LISTE_SAYFA, 30);
  const t0 = Date.now() - 5 * GUN, idler = [];
  for (let i = 0; i < 65; i++) { const id = isEkle(db, { durum: i % 3 ? "bitti" : "taslak" }); yas(db, id, t0 + Math.floor(i / 4) * 1000); idler.push(id); }
  const beklenen = db.prepare("SELECT is_id FROM aivideo_pro_is ORDER BY olusturma DESC, is_id DESC").all().map(r => r.is_id);
  const s1 = await liste(db);
  assert.equal(s1.body.isler.length, 30);
  assert.match(s1.body.imlec, /^\d+_[0-9a-f]{32}$/);
  const s2 = await liste(db, { imlec: s1.body.imlec });
  assert.equal(s2.body.isler.length, 30);
  const s3 = await liste(db, { imlec: s2.body.imlec });
  assert.equal(s3.body.isler.length, 5);
  assert.equal(s3.body.imlec, null);
  assert.deepEqual([...s1.body.isler, ...s2.body.isler, ...s3.body.isler].map(x => x.is_id), beklenen, "sıra ve kapsam");
  // tam 30 iş: imleç yok (boş üçüncü istek gerekmez)
  const db2 = freshDb();
  for (let i = 0; i < 30; i++) isEkle(db2, { durum: "bitti" });
  assert.equal((await liste(db2)).body.imlec, null);
  // gövdesiz istek ve imlec null/"" ilk sayfa
  assert.equal((await liste(db, { imlec: null })).body.isler.length, 30);
  assert.equal((await liste(db, { imlec: "" })).body.isler.length, 30);
});

test("liste: bozuk imleç 400 field imlec; dizi gövde 400; üye (pro kapalı) ve oturumsuz 404; 0047 yoksa 503", async () => {
  const db = freshDb();
  for (const imlec of ["abc", 5, "1_xyz", `1_${"a".repeat(31)}`, `${"9".repeat(17)}_${"a".repeat(32)}`, { a: 1 }]) {
    const r = await liste(db, { imlec });
    assert.equal(r.status, 400, String(imlec));
    assert.equal(r.body.field, "imlec");
  }
  assert.equal((await liste(db, [])).status, 400);
  assert.equal((await liste(db, {}, { who: "A" })).status, 404);
  assert.equal((await liste(db, {}, { who: null })).status, 404);
  // gölge liste: kullanıcı 3 yalnız kendi işini görür
  const env = { AIVIDEO_F18: F18({ acik: "3" }) };
  const onun = isEkle(db, { kullanici: 3, durum: "bitti" });
  isEkle(db, { kullanici: 2, durum: "bitti" });
  assert.deepEqual((await liste(db, {}, { who: "P", env })).body.isler.map(x => x.is_id), [onun]);
  const g = await liste(freshDb({ is: false }));
  assert.equal(g.status, 503);
  assert.equal(g.body.error, "migration_pending");
});

test("liste: denetim taslağının başlığı /pro/is ile aynı kuralla (denetimOzeti) — bağlantılı, etiketli, uzun başlık ve büyük proje null", async () => {
  const db = freshDb();
  const p = (baslik, ek = {}) => ({ ...ikili(), baslik, ...ek });
  const durumlar = {
    temiz: p("Hangi kutu senin?"),
    baglanti: p("Kutunu seç: https://ornek.test"),
    etiket: p("<b>Kutu</b> seç"),
    uzun: p("K".repeat(PRO_SINIR.BASLIK_MAX + 1)),
    bos: p(""),
    sayi: p(42),
    buyuk: p("Hangi kutu senin?", { aciklama: "x".repeat(PRO_SINIR.VERI_MAX) }),
  };
  const idler = {};
  for (const [ad, proje] of Object.entries(durumlar)) {
    idler[ad] = isEkle(db, { durum: "taslak", proje });
    db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'denetim' WHERE is_id = ?").run(idler[ad]);
  }
  const r = await liste(db);
  const gelen = Object.fromEntries(r.body.isler.map(x => [x.is_id, x.baslik]));
  for (const [ad, proje] of Object.entries(durumlar)) {
    const o = denetimOzeti(proje, proDenetle(proje, { bicim: "oto", dil: "tr" })).proje;
    assert.equal(gelen[idler[ad]], o.baslik || null, `${ad}: liste = /pro/is denetim özeti`);
  }
  assert.equal(gelen[idler.temiz], "Hangi kutu senin?");
  assert.equal(gelen[idler.baglanti], null);
  assert.equal(gelen[idler.buyuk], null);
  // bozuk JSON'lu satır sorguyu düşürmez
  const bozuk = isEkle(db, { durum: "bitti" });
  db.prepare("UPDATE aivideo_pro_is SET girdi = '{bozuk', proje = 'nope' WHERE is_id = ?").run(bozuk);
  const r2 = await liste(db);
  assert.equal(r2.status, 200);
  const b = r2.body.isler.find(x => x.is_id === bozuk);
  assert.deepEqual([b.bicim, b.sure, b.baslik, b.proje_bicim, b.kabuk], [null, null, null, null, null]);
});

// burc_izgara: 12 karakter, kapakta 12'si; ardından 6 grup sahnesi (aivideo-pro-sema.test.mjs burc() ile aynı kurgu)
function burc(baslik) {
  const k = Array.from({ length: 12 }, (_, i) => `tip_${i + 1}`);
  return {
    sema: "pro1", bicim: "burc_izgara", dil: "en", baslik, sure_ms: 30000, tohum: 99, palet: { ...PALET },
    karakterler: k.map((id, i) => ({ id, ad: `Type ${i + 1}`, rol: "shopper", ifade: "excited" })),
    secenekler: k.map((id, i) => ({ id: `s_${i + 1}`, etiket: `Type ${i + 1}`, karakter: id })),
    sahneler: [
      { id: "kapak", duzen: "izgara", sure_ms: 4000, metinler: [{ rol: "baslik", metin: "Which one are you?" }], karakterler: [...k], secenekler: k.map((_, i) => `s_${i + 1}`), yonerge: "", seslendirme: "" },
      ...[0, 1, 2, 3, 4, 5].map(g => ({ id: `grup_${g}`, duzen: "karakter", sure_ms: 3500, metinler: [{ rol: "balon", metin: `Group ${g + 1} reacts` }], karakterler: k.slice(g * 2, g * 2 + 2), secenekler: [], yonerge: "", seslendirme: "" })),
      { id: "son", duzen: "kapanis", sure_ms: 5000, metinler: [{ rol: "cta", metin: "Tag a friend who is type 7." }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    ],
    kapanis: "Follow for more.", aciklama: "", etiketler: ["sale"],
  };
}
const BURC_GIRDI = JSON.stringify({ istem: "Indirim gunu musteri tipleri", bicim: "burc_izgara", dil: "en", sure_sn: 30 });

test("liste (inceleme): denetim taslağının başlığı her durumda /pro/is ile aynı — burç işareti/emoji (biçim kuralı), girdi uyuşmazlığı, oto", async () => {
  const db = freshDb();
  const durumlar = {
    burc_temiz: [burc("Customer types on sale day"), BURC_GIRDI],
    burc_isaret: [burc("\u2648 Customer types on sale day"), BURC_GIRDI],
    burc_emoji: [burc("Customer types \u{1F389} on sale day"), BURC_GIRDI],
    burc_oto: [burc("\u2648 Customer types on sale day"), null],     // isEkle girdisi oto/tr → dil hatası, proDenetle biçim kuralını koşmaz
    ikili_emoji: [{ ...ikili(), baslik: "Hangi kutu \u{1F389} senin?" }, null],
    bozuk_proje: ["{bozuk", null],
  };
  const idler = {};
  for (const [ad, [proje, girdi]] of Object.entries(durumlar)) {
    idler[ad] = isEkle(db, { durum: "taslak", proje: typeof proje === "string" ? {} : proje });
    db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'denetim' WHERE is_id = ?").run(idler[ad]);
    if (girdi) db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(girdi, idler[ad]);
    if (typeof proje === "string") db.prepare("UPDATE aivideo_pro_is SET proje = ? WHERE is_id = ?").run(proje, idler[ad]);
  }
  const gelen = Object.fromEntries((await liste(db)).body.isler.map(x => [x.is_id, x.baslik]));
  for (const [ad, id] of Object.entries(idler)) {
    const r = await call(db, { is_id: id });
    assert.equal(r.status, 200, ad);
    assert.equal(gelen[id], r.body.proje?.baslik || null, `${ad}: liste = /pro/is`);
  }
  assert.equal(gelen[idler.burc_temiz], "Customer types on sale day");
  assert.equal(gelen[idler.burc_isaret], null, "burç işareti: denetim başlığı düşürür, liste de göstermez");
  assert.equal(gelen[idler.burc_emoji], null);
  assert.equal(gelen[idler.burc_oto], null, "öteki hatalar yüzünden biçim kuralı koşmasa da burç işaretli başlık iki uçta da gizli");
  assert.equal(gelen[idler.ikili_emoji], "Hangi kutu \u{1F389} senin?", "burç dışı biçimde emoji başlığı düşürmez");
  assert.equal(gelen[idler.bozuk_proje], null);
});

test("liste CPU (inceleme): 30 satırın hepsi en büyük burç denetim taslağı (≈16 KB proje; ayrıştırma yok) — medyan ≤ 10 ms", async () => {
  const db = freshDb();
  const buyuk = burc("\u2648 Customer types on sale day");
  buyuk.aciklama = "x".repeat(PRO_SINIR.ACIKLAMA_MAX);
  for (const s of buyuk.sahneler) { s.yonerge = "y".repeat(PRO_SINIR.YONERGE_MAX); s.seslendirme = "s".repeat(PRO_SINIR.SESLENDIRME_MAX); }
  // grup sahnelerine en uzun balon metinleri (ekran metni: her biri burç işareti taramasından da geçer), 16 KB sınırının hemen altına kadar
  for (let k = 0; JSON.stringify(buyuk).length + 200 < PRO_SINIR.VERI_MAX; k++) {
    const sh = buyuk.sahneler[1 + (k % 6)];
    if (sh.metinler.length >= PRO_SINIR.METIN_SAHNE_MAX) break;
    sh.metinler.push({ rol: "balon", metin: "b".repeat(PRO_SINIR.METIN_MAX) });
  }
  const boy = JSON.stringify(buyuk).length;
  assert.ok(boy <= PRO_SINIR.VERI_MAX && boy > PRO_SINIR.VERI_MAX * 0.95, `proje ${boy} bayt`);
  assert.deepEqual(proDenetle(buyuk, { bicim: "burc_izgara", dil: "en" }).hatalar.map(h => h.kod), ["burc_isaret"], "geçerli burç projesi, yalnız başlıkta işaret");
  for (let i = 0; i < 31; i++) {
    const id = isEkle(db, { durum: "taslak", proje: buyuk });
    db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'denetim', girdi = ? WHERE is_id = ?").run(BURC_GIRDI, id);
  }
  // süreç CPU'su (process.cpuUsage), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  let son;
  const { medyan } = await butceOlc(async () => { son = await liste(db); assert.equal(son.body.isler.length, 30); }, { saat: "surec", isinma: 10, ornek: 30, kosul: s => s.medyan <= 10 });
  assert.ok(medyan <= 10, `medyan ${medyan.toFixed(2)} ms`);
  assert.ok(son.body.isler.every(x => x.baslik === null), "burç işaretli başlık gizli");
});

test("liste: girdi alanları yalnız bilinen değerlerle döner (biçim, süre, kabuk dışı değer null)", async () => {
  const db = freshDb();
  const id = isEkle(db, { durum: "bitti", proje: { ...ikili(), bicim: "bilinmez" } });
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ istem: "x", bicim: "<script>", dil: "tr", sure_sn: 31, kabuk: "https://kotu.test/kp1" }), id);
  const [x] = (await liste(db)).body.isler;
  assert.deepEqual([x.bicim, x.sure, x.kabuk, x.proje_bicim], [null, null, null, null]);
});

test("liste CPU: 30 satırlık sayfa (D1 sahtesi dahil) medyanı ≤ 10 ms (ısınmadan sonra)", async () => {
  const db = freshDb();
  for (let i = 0; i < 40; i++) dolu(db);
  // süreç CPU'su (process.cpuUsage), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  const { medyan } = await butceOlc(async () => { const r = await liste(db); assert.equal(r.body.isler.length, 30); }, { saat: "surec", isinma: 10, ornek: 30, kosul: s => s.medyan <= 10 });
  assert.ok(medyan <= 10, `medyan ${medyan.toFixed(2)} ms`);
});

// ---- /pro/sil ----
test("sil: vpux22 saklamasıyla aynı alanlar boşalır (girdi, proje, sahne kodu, adım sonucu, not), ölçüm alanları kalır, durum silindi", async () => {
  const db = freshDb();
  const sil = dolu(db, { durum: "taslak", neden: "esik" }), sakla = dolu(db, { durum: "taslak", neden: "esik" });
  const once = isOku(db, sil);
  yas(db, sakla, Date.now() - 31 * GUN);
  for (let s = 0; s < 6; s++) await genCleanup({ DB: d1(db) }, s);   // 30 günlük sıra: saat % 6
  const r = await call(db, { is_id: sil }, { path: SIL });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, is_id: sil, silindi: true });
  const a = isOku(db, sil), b = isOku(db, sakla);
  assert.equal(a.durum, "silindi");
  assert.equal(a.proje, null);
  assert.equal(a.girdi, b.girdi, "girdi saklamadaki gibi");
  assert.deepEqual(JSON.parse(a.girdi), { bicim: "oto", dil: "tr", sure_sn: 30 });
  for (const k of ["usd", "tur_no", "taslak_neden", "deneme_hak", "olusturma", "tohum", "kullanici", "iade", "hata_say"]) assert.equal(a[k], once[k], k);
  const bez = rows => rows.map(({ is_id: _i, zaman: _z, guncelleme: _g, ...x }) => x);
  for (const t of ["aivideo_pro_sahne", "aivideo_pro_adim", "aivideo_pro_geri"]) assert.deepEqual(bez(satirlar(db, t, sil)), bez(satirlar(db, t, sakla)), `${t} saklamadaki gibi`);
  assert.ok(satirlar(db, "aivideo_pro_sahne", sil).every(s => s.kod === null));
  assert.equal(satirlar(db, "aivideo_pro_geri", sil)[0].notu, null);
  assert.equal(satirlar(db, "aivideo_pro_geri", sil)[0].puan, 4, "puan kalır");
  // saklama silinmiş işe ikinci kez dokunmaz (her ifade 0 satır)
  const d = d1(db);
  for (let s = 0; s < 6; s++) await genCleanup({ DB: d }, s);
  assert.deepEqual(isOku(db, sil), a, "saklama turundan sonra aynen");
});

test("sil: silinen iş her uçta 404 (is, sahne, imza, sayfa, geri, revize, tekrar, ikinci sil) ve listede yok", async () => {
  const db = freshDb();
  const isId = dolu(db, { durum: "taslak", deneme_hak: 1 });
  db.prepare("UPDATE aivideo_pro_is SET deneme_hak = 1 WHERE is_id = ?").run(isId);
  const diger = dolu(db);
  assert.equal((await call(db, { is_id: isId }, { path: SIL })).status, 200);
  const bul = async (body, o) => { const r = await call(db, body, o); assert.equal(r.status, 404, `${o?.path || IS} ${JSON.stringify(body).slice(0, 60)}`); assert.equal(r.body.error, "not_found"); };
  await bul({ is_id: isId });
  await bul({ is_id: isId, sahne: "kapak" }, { path: SAHNE });
  await bul({ is_id: isId, tur_no: 1, sha256: "a".repeat(64) }, { path: IMZA });
  await bul({ is_id: isId, puan: 5 }, { path: GERI });
  await bul({ revize: isId, not: "Kapak daha sade olsun" }, { path: YONET });
  await bul({ tekrar: isId }, { path: YONET });
  await bul({ is_id: isId }, { path: SIL });
  // sayfa: imza geçerli olsa da (sunucunun anahtarıyla) iş 404
  const p = png();
  const s = await callHam(db, p, { is: isId, tur: "1", imza: await imzala({ GEN_SALT: "s" }, isId, 1, ozet(p)) });
  assert.equal(s.status, 404);
  assert.equal(s.body.error, "not_found");
  assert.deepEqual((await liste(db)).body.isler.map(x => x.is_id), [diger]);
  // tek sorgu kuralı: silindi hiçbir sahiplik okumasında görünmez
  assert.match(SAHIP_SQL, /durum != 'silindi'/);
});

test("sil: başkasının işi 404 ve dokunulmaz; yonetmen/sahne/arızalı iş 409 durum; bozuk is_id 400; üye 404; 0047 yoksa 503", async () => {
  const db = freshDb();
  assert.deepEqual(SIL_DURUM, ["bitti", "taslak", "tur"], "vpux34: kalite turlarını bekleyen iş de silinir");
  const onun = dolu(db, { kullanici: 3 });
  const once = { is: isOku(db, onun), sahne: satirlar(db, "aivideo_pro_sahne", onun), adim: satirlar(db, "aivideo_pro_adim", onun), geri: satirlar(db, "aivideo_pro_geri", onun) };
  const r = await call(db, { is_id: onun }, { path: SIL });
  assert.equal(r.status, 404);
  assert.deepEqual({ is: isOku(db, onun), sahne: satirlar(db, "aivideo_pro_sahne", onun), adim: satirlar(db, "aivideo_pro_adim", onun), geri: satirlar(db, "aivideo_pro_geri", onun) }, once);
  for (const durum of ["yonetmen", "sahne", "ariza"]) {
    const id = isEkle(db, { durum });
    const s = await call(db, { is_id: id }, { path: SIL });
    assert.equal(s.status, 409, durum);
    assert.equal(s.body.error, "durum");
    assert.equal(s.body.durum, durum);
    assert.equal(isOku(db, id).durum, durum);
    assert.notEqual(isOku(db, id).proje, null);
  }
  const k = await call(db, { is_id: "XYZ" }, { path: SIL });
  assert.equal(k.status, 400);
  assert.equal(k.body.field, "is_id");
  assert.equal((await call(db, [], { path: SIL })).status, 400);
  assert.equal((await call(db, { is_id: onun }, { path: SIL, who: "A" })).status, 404);
  assert.equal((await call(db, { is_id: "a".repeat(32) }, { path: SIL, who: null })).status, 404);
  assert.equal((await call(freshDb({ is: false }), { is_id: "a".repeat(32) }, { path: SIL })).status, 503);
});

test("sil: SQL bağımlıları yalnız bu kullanıcıda silindi olan işe dokunur (ilk ifade çevirmezse batch hiçbir şey yazmaz)", async () => {
  const db = freshDb();
  const sahne = dolu(db, { durum: "sahne" }), onun = dolu(db, { kullanici: 3 });
  const D = d1(db);
  for (const [isId, uid] of [[sahne, 2], [onun, 2]]) {
    const once = [satirlar(db, "aivideo_pro_sahne", isId), satirlar(db, "aivideo_pro_adim", isId), satirlar(db, "aivideo_pro_geri", isId), isOku(db, isId)];
    const r = await D.batch(proSilIfadeleri(D, isId, uid, Date.now() - PRO_KILIT_MS));
    assert.deepEqual(r.map(x => x.meta.changes), [0, 0, 0, 0]);
    assert.deepEqual([satirlar(db, "aivideo_pro_sahne", isId), satirlar(db, "aivideo_pro_adim", isId), satirlar(db, "aivideo_pro_geri", isId), isOku(db, isId)], once);
  }
});

// ---- /pro/sil yarışları (inceleme) ----
test("sil (inceleme): eski sekmede sahne adımı sürerken iş taslağa düşüp silinmek istenirse 409 suruyor; adım bitince silinir, kod geri gelmez", async () => {
  const db = freshDb();
  const isId = isEkle(db, { durum: "sahne" });
  let ara = null;
  const s = sahteFetch(sahneAkis());
  const f = async (u, i) => {
    // LLM beklerken başka bir çağrı işi tavanda taslağa düşürdü; kullanıcı Projeler'den siliyor
    db.prepare("UPDATE aivideo_pro_is SET durum = 'taslak', taslak_neden = 'tavan' WHERE is_id = ?").run(isId);
    ara = await call(db, { is_id: isId }, { path: SIL });
    return s.f(u, i);
  };
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r.status, 200);
  assert.equal(ara.status, 409);
  assert.equal(ara.body.error, "suruyor");
  assert.equal(isOku(db, isId).durum, "taslak", "açık adım varken iş çevrilmedi");
  // adım kapandı: silme geçer, kod ve adım sonucu saklamadaki gibi boşalır
  const sil = await call(db, { is_id: isId }, { path: SIL });
  assert.equal(sil.status, 200);
  assert.ok(satirlar(db, "aivideo_pro_sahne", isId).every(x => x.kod === null));
  assert.ok(satirlar(db, "aivideo_pro_adim", isId).every(x => !String(x.sonuc ?? "").includes("kod")), "adım sonucunda kod yok");
});

test("sil (inceleme): bayat adım kilidi (worker yarıda öldü, > PRO_KILIT_MS) silmeyi engellemez; taze kilit engeller", async () => {
  const db = freshDb();
  const bayat = dolu(db), taze = dolu(db);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 3, 'elestiri', NULL, 0, ?)").run(bayat, Date.now() - PRO_KILIT_MS - 1000);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 3, 'elestiri', NULL, 0, ?)").run(taze, Date.now() - 1000);
  assert.equal((await call(db, { is_id: bayat }, { path: SIL })).status, 200);
  const t = await call(db, { is_id: taze }, { path: SIL });
  assert.deepEqual([t.status, t.body.error], [409, "suruyor"]);
  assert.equal(isOku(db, taze).durum, "bitti");
  assert.notEqual(isOku(db, taze).proje, null);
});

test("sil (inceleme): silinen işte geç gelen arıza işi geri getirmez, iade kaydı açmaz; geç sahne kodu yazılmaz", async () => {
  const db = freshDb();
  const isId = dolu(db);
  assert.equal((await call(db, { is_id: isId }, { path: SIL })).status, 200);
  const once = isOku(db, isId);
  assert.equal(await arizaYaz({ db: d1(db) }, isId, 2, "llm_fail"), 0);
  assert.deepEqual(isOku(db, isId), once, "silindi kalır");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade WHERE is_id = ?").get(isId).n, 0);
  // sahne adımı ile sahne kodu yazımı arasındaki dar aralıkta silinen iş: kod satırı yazılmaz
  const yeni = isEkle(db, { durum: "sahne" });
  const s = sahteFetch(sahneAkis());
  const f = async (u, i) => { const y = await s.f(u, i); db.prepare("UPDATE aivideo_pro_is SET durum = 'silindi' WHERE is_id = ?").run(yeni); return y; };
  await call(db, { is_id: yeni, sahne: "kapak" }, { path: SAHNE, f });
  assert.deepEqual(satirlar(db, "aivideo_pro_sahne", yeni), [], "silinen işe sahne kodu yazılmadı");
});

test("geri (inceleme): okuma ile yazım arasında silinen işe not yazılmaz → 404", async () => {
  const db = freshDb();
  const isId = dolu(db);
  db.prepare("DELETE FROM aivideo_pro_geri WHERE is_id = ?").run(isId);
  const D = d1(db);
  // sahiplik okumasından hemen sonra iş silinir (başka sekmede /pro/sil)
  const araya = { ...D, prepare: sql => { const st = D.prepare(sql); if (sql !== SAHIP_SQL) return st;
    const sar = x => ({ ...x, bind: (...a) => sar(x.bind(...a)), first: async () => { const r = await x.first(); db.prepare("UPDATE aivideo_pro_is SET durum = 'silindi' WHERE is_id = ?").run(isId); return r; } });
    return sar(st); } };
  const r = await call(db, { is_id: isId, puan: 5, not: "Kapak çok iyi" }, { path: GERI, env: { DB: araya } });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  assert.deepEqual(satirlar(db, "aivideo_pro_geri", isId), []);
});

// ---- Y6 kabuk sürümü + N4.1 girdi_bicim ----
test("Y6: kabuk sürümü istemcinin KAYNAK adresiyle eş (assets/aivideo-pro.js)", () => {
  const src = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro.js", import.meta.url), "utf8");
  const m = /const KAYNAK = '([^']+)'/.exec(src);
  assert.ok(m, "KAYNAK sabiti bulunamadı");
  assert.equal(PRO_KABUK_KAYIT, `${PRO_KABUK}?v=${PRO_KABUK_V}`);
  assert.ok(m[1].endsWith(`/${PRO_KABUK_KAYIT}`), `${m[1]} ↔ ${PRO_KABUK_KAYIT}: kp1 değişince PRO_KABUK_V de artar`);
});

test("Y6 + N4.1: yeni iş girdi.kabuk yazar; tekrar eski kabuğu taşımaz; revize de yazar; /pro/is girdi_bicim + kabuk döner, istem dönmez", async () => {
  // video3 F2: güncel sayfa kabuğunu bildirir; bildirmeyen istek PRO_KABUK_ESKI yazar (aivideo-pro-video3f2.test.mjs)
  const db = freshDb();
  const y = await call(db, { ...GOVDE, kabuk: PRO_KABUK_KAYIT }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(y.status, 200);
  const g = JSON.parse(isOku(db, y.body.is_id).girdi);
  assert.equal(g.kabuk, PRO_KABUK_KAYIT);
  const r = await call(db, { is_id: y.body.is_id });
  assert.equal(r.body.girdi_bicim, "oto");
  assert.equal(r.body.kabuk, PRO_KABUK_KAYIT);
  assert.ok(!JSON.stringify(r.body).includes(GOVDE.istem), "istem dönmez");
  // eski iş (kabuksuz): kabuk null; seçili biçim aynen
  const eski = isEkle(db, { durum: "bitti" });
  const r2 = await call(db, { is_id: eski });
  assert.equal(r2.body.kabuk, null);
  assert.equal(r2.body.girdi_bicim, "oto");
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ istem: "x", bicim: "sohbet", dil: "tr", sure_sn: 30 }), eski);
  assert.equal((await call(db, { is_id: eski })).body.girdi_bicim, "sohbet");
  // listede de aynı kabuk
  db.prepare("UPDATE aivideo_pro_is SET durum = 'bitti' WHERE is_id = ?").run(y.body.is_id);
  assert.equal((await liste(db)).body.isler.find(x => x.is_id === y.body.is_id).kabuk, PRO_KABUK_KAYIT);
  // tekrar: kaynakta eski sürüm yazılı olsa da yeni iş bugünkü kabuğu yazar
  const k = isEkle(db, { durum: "taslak", deneme_hak: 1 });
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ ...GOVDE, bicim: "ikili_sec", kabuk: "kp1?v=1" }), k);
  const t = await call(db, { tekrar: k, kabuk: PRO_KABUK_KAYIT }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(t.status, 200);
  assert.equal(JSON.parse(isOku(db, t.body.is_id).girdi).kabuk, PRO_KABUK_KAYIT);
  // revize
  const b = isEkle(db, { durum: "bitti" });
  const v = await call(db, { revize: b, not: "Kapak daha sade olsun", kabuk: PRO_KABUK_KAYIT }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(v.status, 200);
  const vg = JSON.parse(isOku(db, v.body.is_id).girdi);
  assert.equal(vg.kabuk, PRO_KABUK_KAYIT);
  assert.equal(vg.revize.kaynak, b);
});

test("Y6: kabuk yönetmen istemine girmez (önbellek öneki ve kullanıcı mesajı kabuksuz/eski kabuklu girdide aynı)", async () => {
  const db = freshDb();
  const k1 = isEkle(db, { durum: "taslak", deneme_hak: 1 }), k2 = isEkle(db, { durum: "taslak", deneme_hak: 1 });
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ ...GOVDE, bicim: "ikili_sec" }), k1);
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ ...GOVDE, bicim: "ikili_sec", kabuk: "kp1?v=1" }), k2);
  const istek = async k => { const s = sahteFetch(akis()); await call(db, { tekrar: k }, { path: YONET, f: s.f }); return s.istekler[0].body; };
  const [a, b] = [await istek(k1), await istek(k2)];
  assert.equal(JSON.stringify(a.system), JSON.stringify(b.system));
  for (const x of [a, b]) assert.equal(JSON.stringify(x).includes("kp1?v"), false, "kabuk istemde yok");
});

// ---- vpux34 (YOL vpux34-3/4): süren işler listede, 'tur' işi silinir ----
const { LISTE_DURUM, ACIK_DURUM } = await import("./aivideo-pro-is.js");
const { PRO_SIL } = await import("./generate.js");

test("vpux34 sil: kalite turlarını bekleyen 'tur' işi silinir (vpux22 alanları boşalır, durum silindi, listede yok); açık eleştiri adımı varken 409 suruyor, bayat adımda silinir", async () => {
  const db = freshDb();
  const id = dolu(db, { durum: "tur" });
  const r = await call(db, { is_id: id }, { path: SIL });
  assert.equal(r.status, 200); assert.equal(r.body.silindi, true);
  const is = isOku(db, id);
  assert.equal(is.durum, "silindi"); assert.equal(is.proje, null); assert.equal(JSON.parse(is.girdi).istem, undefined);
  assert.deepEqual(satirlar(db, "aivideo_pro_sahne", id).map(x => x.kod), Array(satirlar(db, "aivideo_pro_sahne", id).length).fill(null));
  assert.equal(satirlar(db, "aivideo_pro_geri", id)[0].notu, null);
  assert.equal((await liste(db)).body.isler.some(x => x.is_id === id), false);
  assert.equal((await call(db, { is_id: id })).status, 404);
  // eleştiri sürüyor (sonuc NULL, taze kilit) → 409 suruyor; kilit bayatlayınca silinir
  const acik = dolu(db, { durum: "tur" });
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 3, 'elestiri', NULL, 0, ?)").run(acik, Date.now());
  const s1 = await call(db, { is_id: acik }, { path: SIL });
  assert.equal(s1.status, 409); assert.equal(s1.body.error, "suruyor");
  assert.equal(isOku(db, acik).durum, "tur");
  db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ? AND sonuc IS NULL").run(Date.now() - PRO_KILIT_MS - 1, acik);
  assert.equal((await call(db, { is_id: acik }, { path: SIL })).status, 200);
});

test("vpux34 parite: PRO_SIL ilk ifadesinin durum listesi = SIL_DURUM; LISTE_SQL durumları = LISTE_DURUM (bitti, taslak + süren üçlü)", () => {
  const m = /durum IN \(([^)]*)\)/.exec(PRO_SIL[0]);
  assert.deepEqual(m[1].split(",").map(x => x.trim().replace(/'/g, "")), [...SIL_DURUM]);
  assert.deepEqual([...LISTE_DURUM], ["bitti", "taslak", ...ACIK_DURUM]);
  const src = readFileSync(new URL("./aivideo-pro-is.js", import.meta.url), "utf8");
  const l = /WHERE kullanici = \? AND durum IN \(([^)]*)\)/.exec(src);
  assert.deepEqual(l[1].split(",").map(x => x.trim().replace(/'/g, "")), [...LISTE_DURUM]);
});

test("vpux34 liste: süren işin satırı da yalnız bilinen alanlarla (tur_no ≥ 0 tamsayı; istem/proje metni yok); yönetmendeki işin başlığı null", async () => {
  const db = freshDb();
  const y = isEkle(db, { durum: "yonetmen" });
  db.prepare("UPDATE aivideo_pro_is SET proje = NULL WHERE is_id = ?").run(y);
  const t = isEkle(db, { durum: "tur", tur_no: 3 });
  db.prepare("UPDATE aivideo_pro_is SET tur_no = -4 WHERE is_id = ?").run(isEkle(db, { durum: "sahne" }));
  const r = await liste(db);
  const h = Object.fromEntries(r.body.isler.map(x => [x.is_id, x]));
  assert.equal(h[y].baslik, null); assert.equal(h[y].proje_bicim, null); assert.equal(h[y].tur_no, 0);
  assert.equal(h[t].tur_no, 3); assert.equal(h[t].baslik, "1–4 arası bir kutu seç");
  assert.ok(r.body.isler.every(x => Number.isInteger(x.tur_no) && x.tur_no >= 0));
  assert.ok(!JSON.stringify(r.body).includes("Pazarlama için"));
});

// ---- vpux34 inceleme 2: plan aşamasında ölen (kayda hiç girmemiş) yönetmen işi listede "Hazırlanıyor" kalmaz ----
test("vpux34 inceleme 2: liste bayat yönetmeni (projesiz, > 300 sn, rezervsiz) /pro/is ile aynı yolla kapatır (ariza zaman + iade tek kez) ve göstermez; taze, projeli ve rezervli kalır; istek başı en çok 3; imleç kaymaz", async () => {
  assert.equal(LISTE_BAYAT_UST, 3);
  const db = freshDb();
  const now = Date.now();
  const yon = (ms, proje = false) => { const id = isEkle(db, { durum: "yonetmen" }); if (!proje) db.prepare("UPDATE aivideo_pro_is SET proje = NULL WHERE is_id = ?").run(id); yas(db, id, now - ms); return id; };
  const bayat = yon(PRO_KILIT_MS + 5000), taze = yon(60000), projeli = yon(PRO_KILIT_MS + 6000, true);
  const bitti = dolu(db); yas(db, bitti, now - GUN);
  const r = await liste(db);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.isler.map(x => x.is_id), [taze, projeli, bitti], "bayat yönetmen listeden düştü");
  const is = isOku(db, bayat);
  assert.equal(is.durum, "ariza"); assert.equal(is.ariza, "zaman"); assert.equal(is.iade, 1);
  assert.ok(!("projesiz" in r.body.isler[0]), "yardımcı sütun istemciye gitmez");
  await liste(db);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade WHERE is_id = ?").get(bayat).n, 1, "iade tek kez");
  // rezerv (onarım/az önce bitti) varken kapanmaz
  const db2 = freshDb();
  const b2 = (() => { const id = isEkle(db2, { durum: "yonetmen" }); db2.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(now - PRO_KILIT_MS - 9000, id); return id; })();
  db2.prepare("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti, adim) VALUES (2, '2026-12-25', ?, 0, 1, 0)").run(now - 1000);
  assert.deepEqual((await liste(db2)).body.isler.map(x => [x.is_id, x.durum]), [[b2, "yonetmen"]]);
  // istek başı en çok 3 kapanış; kalan bir sonraki listede
  const db3 = freshDb();
  const l3 = [];
  for (let i = 0; i < 5; i++) { const id = isEkle(db3, { durum: "yonetmen" }); db3.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(now - PRO_KILIT_MS - 1000 - i, id); l3.push(id); }
  assert.equal((await liste(db3)).body.isler.length, 2);
  assert.equal((await liste(db3)).body.isler.length, 0);
  // imleç süzülmeden önceki son satırdan (sayfa 30): 31 iş, ilk sayfada bayat var
  const db4 = freshDb();
  for (let i = 0; i < LISTE_SAYFA + 1; i++) yas(db4, isEkle(db4, { durum: "bitti" }), now - 10 * GUN - i * 1000);
  const b4 = isEkle(db4, { durum: "yonetmen" }); db4.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(now - PRO_KILIT_MS - 1000, b4);
  const s1 = await liste(db4);
  assert.equal(s1.body.isler.length, LISTE_SAYFA - 1);
  assert.ok(s1.body.imlec);
  const s2 = await liste(db4, { imlec: s1.body.imlec });
  assert.equal(s2.body.isler.length, 2, "bayatın yer açtığı satır atlanmaz, tekrar edilmez");
  assert.equal(new Set([...s1.body.isler, ...s2.body.isler].map(x => x.is_id)).size, LISTE_SAYFA + 1);
});

test("vpux34 inceleme 2: liste bayat kapanışı göç 0059'dan bağımsız (yeni sütun yok) ve kapanış hatası listeyi düşürmez", async () => {
  const db = freshDb({ arka: false });
  const id = isEkle(db, { durum: "yonetmen" });
  db.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(Date.now() - PRO_KILIT_MS - 1000, id);
  const r = await liste(db);
  assert.equal(r.status, 200); assert.deepEqual(r.body.isler, []);
  assert.equal(isOku(db, id).durum, "ariza");
  const db2 = freshDb();
  const id2 = isEkle(db2, { durum: "yonetmen" });
  db2.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(Date.now() - PRO_KILIT_MS - 1000, id2);
  db2.exec("DROP TABLE aivideo_pro_iade");   // kapanış yarıda hata verir
  const r2 = await liste(db2);
  assert.equal(r2.status, 200);
});

// ---- vpux38: özet ({ ozet: 1 }) — Genel bakış "Bekleyenler" + kabuk bildirimi ----
const { OZET_TEMAS_MS, OZET_ARKA_MS } = await import("./aivideo-pro-is.js");
const kolon = (db, isId, o) => { for (const [k, v] of Object.entries(o)) db.prepare(`UPDATE aivideo_pro_is SET ${k} = ? WHERE is_id = ?`).run(v, isId); };
const ozetAl = (db, o = {}) => liste(db, { ozet: 1 }, o);

test("vpux38 özet: yalnız sayılar — suruyor (taze yönetmen, kuyruktaki ya da tarayıcının dokunduğu sahne) ve hazir (gorulmedi) + hazir_son; liste/başlık/istem yok", async () => {
  const db = freshDb();
  const now = Date.now();
  assert.deepEqual((await ozetAl(db)).body, { ok: true, suruyor: 0, hazir: 0, hazir_son: null }, "iş yokken sıfır");
  const yon = isEkle(db, { durum: "yonetmen" }); kolon(db, yon, { proje: null, olusturma: now - 60000 });          // taze yönetmen: sayılır
  const yonP = isEkle(db, { durum: "yonetmen" }); kolon(db, yonP, { olusturma: now - PRO_KILIT_MS - 9000 });        // projeli yönetmen (bayat değil): sayılır
  const yonB = isEkle(db, { durum: "yonetmen" }); kolon(db, yonB, { proje: null, olusturma: now - PRO_KILIT_MS - 1000 });   // bayat: sayılmaz
  const sKuy = isEkle(db, { durum: "sahne" }); kolon(db, sKuy, { arka: 2, olusturma: now - 10 * 60000 });            // kuyrukta: sayılır
  const sKuyE = isEkle(db, { durum: "sahne" }); kolon(db, sKuyE, { arka: 2, olusturma: now - OZET_ARKA_MS - 1000 }); // kuyrukta ama 30 dk geçti: sayılmaz
  const sTar = isEkle(db, { durum: "sahne" }); kolon(db, sTar, { temas: now - 20000 });                               // tarayıcı yolu, açık sekme: sayılır
  const sTer = isEkle(db, { durum: "sahne" }); kolon(db, sTer, { temas: now - OZET_TEMAS_MS - 1000 });               // sekme kapandı: sayılmaz
  isEkle(db, { durum: "sahne" });                                                                                       // hiç temas yok: sayılmaz
  const turG = isEkle(db, { durum: "tur", tur_no: 1 }); kolon(db, turG, { gorulmedi: now - 5000 });                   // izlenebilir, görülmedi: hazır
  const turE = isEkle(db, { durum: "tur", tur_no: 1 }); kolon(db, turE, { gorulmedi: now - 90000 });
  isEkle(db, { durum: "tur", tur_no: 2 });                                                                              // görülmüş tur: hiçbiri
  const ar = isEkle(db, { durum: "ariza" }); kolon(db, ar, { gorulmedi: now });                                       // arıza/silindi sayılmaz
  const sl = isEkle(db, { durum: "silindi" }); kolon(db, sl, { gorulmedi: now, temas: now });
  const eski = isEkle(db, { durum: "tur" }); kolon(db, eski, { gorulmedi: now - 1000, olusturma: now - 31 * GUN });   // saklama dışı
  const baska = isEkle(db, { kullanici: 3, durum: "tur" }); kolon(db, baska, { gorulmedi: now });                    // başkasının
  const b3 = isEkle(db, { kullanici: 3, durum: "sahne" }); kolon(db, b3, { arka: 1 });
  const r = await ozetAl(db);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, suruyor: 4, hazir: 2, hazir_son: now - 5000 });
  assert.deepEqual(Object.keys(r.body), ["ok", "suruyor", "hazir", "hazir_son"], "satır, başlık, istem, hak alanı yok");
  // okuma yolu: hiçbir satır yazılmaz (bayat yönetmen kapanmaz, gorulmedi/temas değişmez)
  assert.equal(isOku(db, yonB).durum, "yonetmen");
  assert.equal(isOku(db, turG).gorulmedi, now - 5000);
  assert.equal(isOku(db, sTer).temas, now - OZET_TEMAS_MS - 1000);
  // sahibi /pro/is ile açınca hazır düşer
  await call(db, { is_id: turG });
  assert.deepEqual((await ozetAl(db)).body, { ok: true, suruyor: 4, hazir: 1, hazir_son: now - 90000 });
});

test("vpux38 özet: tek ifade (aivideo_pro_is'e bir sorgu, yazım yok); bozuk ozet 400 field ozet; imleç yok sayılır; üye ve oturumsuz 404 (Pro kapalı); 0059 yoksa 503", async () => {
  const db = freshDb();
  for (let i = 0; i < 40; i++) dolu(db);
  const sorgular = [];
  const DB = d1(db), say = { prepare: sql => { sorgular.push(sql); return DB.prepare(sql); }, batch: DB.batch };
  const r = await ozetAl(db, { env: { DB: say } });
  assert.equal(r.status, 200);
  const is = sorgular.filter(s => /aivideo_pro_is\b/.test(s));
  assert.equal(is.length, 1, "tek ifade");
  assert.match(is[0], /^SELECT/, "yazım yok");
  assert.ok(!sorgular.some(s => /\b(UPDATE|INSERT|DELETE)\b/.test(s)), sorgular.join("\n"));
  for (const ozet of [0, 2, "1", true, null, {}]) {
    const b = await liste(db, { ozet });
    assert.equal(b.status, 400, String(ozet)); assert.equal(b.body.field, "ozet");
  }
  assert.deepEqual(Object.keys((await liste(db, { ozet: 1, imlec: "abc" })).body), ["ok", "suruyor", "hazir", "hazir_son"]);
  for (const who of ["A", null]) {
    const y = await ozetAl(db, { who });
    assert.equal(y.status, 404, String(who)); assert.equal(y.body.error, "not_found");
  }
  const g = await ozetAl(freshDb({ arka: false }));
  assert.equal(g.status, 503); assert.equal(g.body.error, "migration_pending");
  const g2 = await ozetAl(freshDb({ is: false }));
  assert.equal(g2.status, 503);
});

test("vpux38 özet CPU (ücretsiz plan 10 ms): 200 işlik hesapta medyan ≤ 5 ms (yanıt yalnız üç sayı)", async () => {
  const db = freshDb();
  const now = Date.now();
  for (let i = 0; i < 200; i++) { const id = dolu(db, { durum: ["bitti", "taslak", "tur"][i % 3] }); if (i % 7 === 0) kolon(db, id, { gorulmedi: now - i }); }
  // süreç CPU'su (process.cpuUsage), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  const { medyan } = await butceOlc(async () => { const r = await ozetAl(db); assert.equal(r.status, 200); }, { saat: "surec", isinma: 10, ornek: 30, kosul: s => s.medyan <= 5 });
  assert.ok(medyan <= 5, `medyan ${medyan.toFixed(2)} ms`);
  assert.equal((await ozetAl(db)).body.hazir, 29);
});
