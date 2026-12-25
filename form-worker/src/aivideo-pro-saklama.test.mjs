// node --test src/aivideo-pro-saklama.test.mjs — vpux22 (Y1): Viral Pro verisinin 30 günlük saklaması (generate.js genCleanup +
// PRO_SAKLAMA) ve hesap silmede Pro tabloları (platform.js purgeUser). D1 yerine node:sqlite; gerçek ağ/LLM yok, göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { readFileSync } from "node:fs";
import { freshDb, d1, call, callHam, isEkle, isOku, hepsiKod, png, ozet, tok, KOD, HATA_YOK } from "./aivideo-pro-test-ortam.mjs";
// ortam cloudflare:* saplarını kurduktan sonra
const { genCleanup, PRO_SAKLAMA, PRO_SAKLAMA_GUN, SAKLAMA_30 } = await import("./generate.js");
const { platform } = await import("./platform.js");

const GUN = 864e5, YONET = "/gen/aivideo/pro/yonet", ENV_IMZA = { GEN_SALT: "s" };  // ortam ENV ile aynı tuz
const yaslandir = (db, isId, gun) => db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(Date.now() - gun * GUN, isId);
// İş + bağımlı satırlar (sahne kodu, iki adım sonucu, geri bildirim notu)
function dolu(db, { kullanici = 2, gun = 0, durum = "bitti", ...o } = {}) {
  const isId = isEkle(db, { kullanici, durum, tur_no: 2, usd: 41000, kodlar: { ...hepsiKod(), kapanis: null }, ...o });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'esik' WHERE is_id = ?").run(isId);
  for (const [tur, adim, sonuc, musd] of [[2, "elestiri", { puan: 7, notlar: "Halka küçük." }, 12000], [0, "sahne:kapak:0", { kod: KOD }, 3000],
    [2, "yama", { uygulanan: [0], hatalar: ["kapak: Halka küçük."], teslim: 7, geri: 0 }, 0], [2, "kurallar", { kareler: ["kapak"] }, 0]])
    db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, ?, ?, ?, ?, ?)").run(isId, tur, adim, JSON.stringify(sonuc), musd, Date.now());
  db.prepare("INSERT INTO aivideo_pro_geri (is_id, kullanici, puan, notu, zaman, guncelleme) VALUES (?, ?, 4, 'Kapak çok kalabalık, Ayşe Hanım beğenmedi', ?, ?)")
    .run(isId, kullanici, Date.now(), Date.now());
  if (gun) yaslandir(db, isId, gun);
  return isId;
}
const satirlar = (db, tablo, isId) => db.prepare(`SELECT * FROM ${tablo} WHERE is_id = ? ORDER BY 1, 2, 3`).all(isId).map(r => ({ ...r }));
const turla = async db => { for (let s = 0; s < 6; s++) await genCleanup({ DB: d1(db) }, s); };  // 30 günlük sıra: saat % 6

test("saklama: 31 günlük işte istem, proje, sahne kodu, adım sonucu ve not boşalır; ölçüm alanları kalır; 29 günlük iş aynen", async () => {
  assert.equal(PRO_SAKLAMA_GUN, 30, "§4-K10: AI Video aivideo_proje ile aynı süre");
  const db = freshDb();
  const eski = dolu(db, { gun: 31 }), yeni = dolu(db, { gun: 29 });
  const once = Object.fromEntries(["aivideo_pro_is", "aivideo_pro_sahne", "aivideo_pro_adim", "aivideo_pro_geri"].map(t => [t, satirlar(db, t, yeni)]));
  const isOnce = isOku(db, eski);
  await turla(db);
  const is = isOku(db, eski);
  assert.deepEqual(JSON.parse(is.girdi), { bicim: "oto", dil: "tr", sure_sn: 30 });
  assert.equal(is.proje, null);
  for (const k of ["usd", "durum", "tur_no", "taslak_neden", "deneme_hak", "olusturma", "tohum", "kullanici"]) assert.equal(is[k], isOnce[k], k);
  const sahne = satirlar(db, "aivideo_pro_sahne", eski);
  assert.equal(sahne.length, 6);
  assert.ok(sahne.every(s => s.kod === null), "sahne kodları boşaldı");
  for (const s of sahne) assert.equal(s.yedek, s.sahne === "kapanis" ? 1 : 0, `yedek ölçümü kalır: ${s.sahne}`);
  const adim = Object.fromEntries(satirlar(db, "aivideo_pro_adim", eski).map(a => [a.adim, a]));
  // eleştiri/yama yalnız tur puanını tutar (metin gider); öbür adımlar '{}': NULL "adım sürüyor" kilidi olurdu
  assert.deepEqual(JSON.parse(adim.elestiri.sonuc), { puan: 7 }, "eleştiri notu gider, puan kalır");
  assert.deepEqual(JSON.parse(adim.yama.sonuc), { teslim: 7, geri: 0 }, "yama hataları gider, teslim puanı kalır");
  assert.equal(adim["sahne:kapak:0"].sonuc, "{}", "sahne yazımı kodu gider");
  assert.equal(adim.kurallar.sonuc, "{}");
  assert.ok(Object.values(adim).every(a => a.sonuc !== null), "tamamlanmış adım kilide (NULL) dönmez");
  assert.deepEqual(Object.values(adim).map(a => a.musd).sort(), [0, 0, 12000, 3000].sort(), "adım maliyeti kalır");
  // /pro/is puanı boşalmış işte de okunur
  const o = await call(db, { is_id: eski });
  assert.equal(o.status, 200);
  assert.equal(o.body.puan, 7);
  const [geri] = satirlar(db, "aivideo_pro_geri", eski);
  assert.equal(geri.notu, null);
  assert.equal(geri.puan, 4, "puan kalır");
  for (const [t, v] of Object.entries(once)) assert.deepEqual(satirlar(db, t, yeni), v, `29 günlük iş: ${t} aynen`);
});

test("saklama: 30 günlük 6 ifadelik sırada her saat yalnız biri (D1 bütçesi değişmez); ikinci tur 0 satır; bağımlılar ancak işin projesi boşaldıktan sonra", async () => {
  assert.equal(PRO_SAKLAMA.length, 4);
  assert.deepEqual(SAKLAMA_30.slice(2), [...PRO_SAKLAMA]);
  assert.match(SAKLAMA_30[0], /^DELETE FROM aivideo_proje /);
  assert.match(SAKLAMA_30[1], /^DELETE FROM aivideo_kaynak /);
  const db = freshDb();
  const eski = dolu(db, { gun: 31 });
  // saat 3–5 (sahne, adım, geri) iş ifadesinden (saat 2) önce koşarsa bağımlılara dokunulmaz: yarım temizlenmiş iş yeniden üretime girmez
  for (const s of [3, 4, 5]) await genCleanup({ DB: d1(db) }, s);
  assert.ok(satirlar(db, "aivideo_pro_sahne", eski).some(r => r.kod !== null));
  assert.ok(satirlar(db, "aivideo_pro_adim", eski).every(r => /Halka|kod|kareler/.test(r.sonuc ?? "")), "adım sonuçları henüz dolu");
  assert.notEqual(satirlar(db, "aivideo_pro_geri", eski)[0].notu, null);
  await genCleanup({ DB: d1(db) }, 8);  // 8 % 6 = 2 → iş
  assert.equal(isOku(db, eski).proje, null);
  assert.ok(satirlar(db, "aivideo_pro_sahne", eski).some(r => r.kod !== null), "sahne ifadesi henüz koşmadı");
  for (const s of [9, 10, 11]) await genCleanup({ DB: d1(db) }, s);
  assert.ok(satirlar(db, "aivideo_pro_sahne", eski).every(r => r.kod === null));
  assert.ok(satirlar(db, "aivideo_pro_adim", eski).every(r => r.sonuc !== null && !/Halka|"kod"|kareler|hatalar/.test(r.sonuc)));
  assert.equal(satirlar(db, "aivideo_pro_geri", eski)[0].notu, null);
  // kendiliğinden durur: ikinci koşuda 0 satır
  for (const sql of PRO_SAKLAMA) assert.equal(Number(db.prepare(sql).run().changes), 0, sql.slice(0, 40));
  // saat başına D1 ifadesi her saatte aynı (5 sabit + sıradan 1 + varlık seçimi; silme ifadeleri yalnız satır varken hazırlanır)
  const say = [];
  for (let s = 0; s < 24; s++) { const c = { n: 0 }; await genCleanup({ DB: d1Say(db, c) }, s); say.push(c.n); }
  assert.equal(new Set(say).size, 1, `saatlik ifade sayısı sabit: ${say}`);
  assert.equal(say[0], 7, "4 sayaç + sonuç önbelleği + sıradan 1 + varlık seçimi");
  // cron17: saatlik dal sıradan ifadeyi her saat temizlik batch'inde koşar (cron-saatlik.js genSaatlik); bütçe batch'in ifade sayısından
  const src = readFileSync(new URL("./index.js", import.meta.url), "utf8");
  assert.match(src, /let d1 = Math\.max\(0, 50 - tm\.d1 - results\.length - vd1\);/);
  // günde 24 saat: her ifade 4 kez koşar (30 güne en çok 6 saat eklenir)
  const kac = new Map();
  for (let s = 0; s < 24; s++) { const sql = SAKLAMA_30[s % 6]; kac.set(sql, (kac.get(sql) || 0) + 1); }
  assert.deepEqual([...kac.values()], [4, 4, 4, 4, 4, 4]);
});

test("saklama: revize işinde revize.kaynak kalır (ücretsiz deneme kuralı), not silinir; bozuk girdi '{}' olur ve ikinci turda değişmez; girdiye eklenen yeni alanlar düşer", async () => {
  const db = freshDb();
  const kaynak = dolu(db, { gun: 40 });
  const rv = dolu(db, { gun: 31, kaynak_is: kaynak });
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?")
    .run(JSON.stringify({ istem: "gizli istem", bicim: "ikili_sec", dil: "en", sure_sn: 45, marka: "Ayşe Kozmetik", revize: { kaynak, not: "Ayşe'nin adı geçsin" } }), rv);
  const bozuk = dolu(db, { gun: 31 }), dizi = dolu(db, { gun: 31 }), kaynaksiz = dolu(db, { gun: 31 });
  db.prepare("UPDATE aivideo_pro_is SET girdi = '{bozuk' WHERE is_id = ?").run(bozuk);
  db.prepare("UPDATE aivideo_pro_is SET girdi = '[1,2]' WHERE is_id = ?").run(dizi);
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify({ istem: "x", bicim: "test", revize: { not: "y" } }), kaynaksiz);
  await turla(db);
  assert.deepEqual(JSON.parse(isOku(db, rv).girdi), { bicim: "ikili_sec", dil: "en", sure_sn: 45, revize: { kaynak } });
  assert.equal(isOku(db, bozuk).girdi, "{}");
  assert.equal(isOku(db, dizi).girdi, "{}", "nesne olmayan girdi");
  assert.deepEqual(JSON.parse(isOku(db, kaynaksiz).girdi), { bicim: "test" }, "boş alanlar ve kaynaksız revize atılır");
  // uç durumlar dahil ikinci tur 0 satır yazar
  for (const sql of PRO_SAKLAMA) assert.equal(Number(db.prepare(sql).run().changes), 0, sql.slice(0, 40));
  const { ilkIsMi } = await import("./aivideo-pro.js");
  assert.equal(ilkIsMi(isOku(db, rv)), true, "revize işi hâlâ ilk iş sayılır (TASLAK_SET aynı karar)");
});

test("saklama: Pro tabloları yoksa (0047/0048 öncesi) genCleanup atmaz; öbür temizlikler sürer", async () => {
  const db = freshDb({ is: false });
  await turla(db);
});

test("boşalmış iş: {tekrar} 409 deneme_yok, imza ve eleştiri sayfası 404 sahne_yok — LLM çağrısı yok, kredi yok", async () => {
  const db = freshDb();
  const k = dolu(db, { gun: 31, durum: "taslak", deneme_hak: 1 });
  const t = dolu(db, { gun: 31, durum: "tur", tur_no: 0, kodlar: hepsiKod() });
  await turla(db);
  const r = await call(db, { tekrar: k }, { path: YONET, f: HATA_YOK });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "deneme_yok");
  assert.equal(isOku(db, k).deneme_hak, 1, "hak düşmez");
  const p = png();
  // imza: istemcinin kuralları boşalmış işe yazılmaz
  const im = await call(db, { is_id: t, tur_no: 1, sha256: ozet(p), kurallar: { kareler: ["kapak"] } }, { path: "/gen/aivideo/pro/imza" });
  assert.equal(im.status, 404);
  assert.equal(im.body.error, "sahne_yok");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM aivideo_pro_adim WHERE is_id = ? AND adim = 'kurallar' AND tur_no = 1").get(t).n, 0);
  // eski bir imzayla gelen sayfa da LLM'e gitmez (imza sunucuda üretilir: boşalmadan önce alınmış olabilir)
  const { imzala } = await import("./aivideo-pro-sayfa.js");
  const s = await callHam(db, p, { is: t, tur: "1", imza: await imzala(ENV_IMZA, t, 1, ozet(p)) }, { f: HATA_YOK });
  assert.equal(s.status, 404);
  assert.equal(s.body.error, "sahne_yok");
  assert.equal(isOku(db, t).tur_no, 0);
  // /pro/is boşalmış işi atmadan okur (proje null, sahneler boş)
  const o = await call(db, { is_id: k });
  assert.equal(o.status, 200);
  assert.equal(o.body.proje, null);
  assert.deepEqual(o.body.sahneler, []);
});

test("hesap silme: 6 Viral Pro tablosunda kullanıcının satırları silinir, başka kullanıcınınki kalır; tablolar yoksa silme yine çalışır", async () => {
  const b64u = b => Buffer.from(b).toString("base64url");
  const parola = db => {
    const salt = Buffer.alloc(16, 5);
    db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync("parola-12345", salt, 10000, 32, "sha256"))}`);
  };
  const sil = async db => {
    const req = new Request("https://forms.test/app/account/delete", { method: "POST", headers: { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` }, body: JSON.stringify({ password: "parola-12345" }) });
    return platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, "https://app.socialmediacorner.co", async () => {});
  };
  const db = freshDb();
  parola(db);
  const ids = {};
  for (const uid of [1, 3]) {
    ids[uid] = dolu(db, { kullanici: uid });
    db.prepare("INSERT INTO aivideo_pro_iade (is_id, kullanici, ay, neden, durum, zaman) VALUES (?, ?, '2026-12', 'llm_fail', 1, ?)").run(ids[uid], uid, Date.now());
    db.prepare("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti) VALUES (?, '2026-12-24', ?, 0, 1)").run(uid, Date.now());
  }
  const TABLO = { aivideo_pro_is: "kullanici", aivideo_pro_sahne: null, aivideo_pro_adim: null, aivideo_pro_geri: "kullanici", aivideo_pro_iade: "kullanici", aivideo_pro_rezerv: "user_id" };
  const kimin = (t, sut) => sut
    ? db.prepare(`SELECT DISTINCT ${sut} AS u FROM ${t} ORDER BY 1`).all().map(r => r.u)
    : db.prepare(`SELECT DISTINCT i.kullanici AS u FROM ${t} x JOIN aivideo_pro_is i ON i.is_id = x.is_id ORDER BY 1`).all().map(r => r.u);
  for (const [t, sut] of Object.entries(TABLO)) assert.deepEqual(kimin(t, sut), [1, 3], `önce ${t}`);
  const sahneOnce = satirlar(db, "aivideo_pro_sahne", ids[1]).length;
  assert.ok(sahneOnce > 0);
  const res = await sil(db);
  assert.equal(res.status, 200, await res.clone().text());
  for (const [t, sut] of Object.entries(TABLO)) assert.deepEqual(kimin(t, sut), [3], `sonra ${t}`);
  // sahne/adım iş satırı silinmeden önce gitti (yetim satır yok)
  assert.equal(satirlar(db, "aivideo_pro_sahne", ids[1]).length, 0);
  assert.equal(satirlar(db, "aivideo_pro_adim", ids[1]).length, 0);
  // 0047/0048 öncesi D1: yalnız var olan tablolar
  const yok = freshDb({ is: false });
  parola(yok);
  const r2 = await sil(yok);
  assert.equal(r2.status, 200, await r2.clone().text());
  // kaynak sırası: bağımlılar aivideo_pro_is'ten önce
  const src = readFileSync(new URL("./platform.js", import.meta.url), "utf8");
  const yer = t => src.indexOf(`DELETE FROM ${t} `);
  for (const t of ["aivideo_pro_sahne", "aivideo_pro_adim", "aivideo_pro_geri", "aivideo_pro_iade", "aivideo_pro_rezerv"]) assert.ok(yer(t) > 0 && yer(t) < yer("aivideo_pro_is"), t);
});

// Sayan D1 sarmalayıcı (ortamın d1'i sayaç almaz): prepare çağrıları sayılır
function d1Say(db, c) {
  const d = d1(db);
  return { ...d, prepare: sql => { c.n++; return d.prepare(sql); } };
}

test("vpux34: göç 0059 sütunları (temas, arka, gorulmedi) kişisel değil — PRO_SAKLAMA onlara dokunmaz, ifade sayısı aynı; 31 günlük işte değerler kalır, içerik boşalır", async () => {
  assert.equal(PRO_SAKLAMA.length, 4);
  assert.ok(PRO_SAKLAMA.every(s => !/temas|gorulmedi|\barka\b/.test(s)));
  const db = freshDb();
  const id = dolu(db, { gun: 31, durum: "tur" });
  db.prepare("UPDATE aivideo_pro_is SET temas = 111, arka = 2, gorulmedi = 222 WHERE is_id = ?").run(id);
  await turla(db);
  const is = isOku(db, id);
  assert.equal(is.proje, null);
  assert.deepEqual([is.temas, is.arka, is.gorulmedi], [111, 2, 222]);
});
