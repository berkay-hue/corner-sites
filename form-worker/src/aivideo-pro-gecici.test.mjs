// vpux36: Viral Pro eleştiri kuyruğunun geçici temas sayfası deposu (aivideo-pro-gecici.js) — cron temizliği (45 dk yaş süzgeci, listeleme
// sınırı, D1 yok), cron bağlantısı (index.js), /pro/sil ve hesap silmede (platform.js purgeUser) işin anahtarlarının silinmesi,
// Kütüphane anahtarlarına (v/<uid>/…) dokunulmaması. Sahte R2 (aivideo-pro-test-ortam.mjs r2Sahte); gerçek ağ/LLM yok, göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
// cloudflare: şemalı içe aktarmalar kancadan sonra çözülsün diye yerel modüller dinamik yüklenir
const { freshDb, d1, call, isEkle, tok, r2Sahte, VARLIK_ANAHTAR, png } = await import("./aivideo-pro-test-ortam.mjs");
const { GECICI_ONEK, GECICI_OMUR_MS, GECICI_LISTE, GECICI_SAYFA_UST, geciciAnahtar, geciciAnahtarlar, geciciTemizle, geciciYaz, geciciOku, geciciHazir } = await import("./aivideo-pro-gecici.js");
const { PRO_TUR_UST } = await import("./aivideo-pro.js");
const { platform } = await import("./platform.js");
const worker = (await import("./index.js")).default;
const SAAT = 3600 * 1000, OMUR = 45 * 60 * 1000;

test("vpux36 gecici: anahtar biçimi, işin bütün anahtarları (tur 1…PRO_TUR_UST), hazır kapısı (VARLIK + biçimli ana sır), SSE-C ile yaz/oku ve başka hesabın anahtarıyla okunamaz", async () => {
  assert.equal(geciciAnahtar("abc", 3), "gecici/avpro/abc/3.png");
  assert.equal(GECICI_ONEK, "gecici/avpro/");
  assert.equal(GECICI_OMUR_MS, OMUR, "inceleme 2: eşik 45 dk + 5 dk'lık cron = D4 'en çok 1 saat'");
  assert.deepEqual(geciciAnahtarlar("x"), Array.from({ length: PRO_TUR_UST }, (_, i) => `gecici/avpro/x/${i + 1}.png`));
  const R2 = r2Sahte();
  assert.equal(geciciHazir({ VARLIK: R2, VARLIK_ANAHTAR }), true);
  assert.equal(geciciHazir({ VARLIK: R2 }), false);
  assert.equal(geciciHazir({ VARLIK: R2, VARLIK_ANAHTAR: "kisa" }), false);
  assert.equal(geciciHazir({ VARLIK_ANAHTAR }), false);
  const env = { VARLIK: R2, VARLIK_ANAHTAR }, p = png(2000, 3);
  await geciciYaz(env, "is1", 1, 7, p, "f".repeat(64));
  const o = await geciciOku(env, "is1", 1, 7);
  assert.deepEqual(Buffer.from(o.png), Buffer.from(p));
  assert.equal(o.sha, "f".repeat(64));
  await assert.rejects(geciciOku(env, "is1", 1, 8), /SSE-C/);
  assert.equal(await geciciOku(env, "is1", 2, 7), null);
});

test("vpux36 temizlik: yalnız 45 dk'dan eski geçici nesneler silinir; taze olan ve Kütüphane (v/…) nesneleri kalır; listeleme ön ekli ve en çok 2 sayfa; VARLIK yoksa sessiz", async () => {
  let saat = 0;
  const R2 = r2Sahte({ t: () => saat });
  const now = 10 * SAAT;
  saat = now - OMUR - 1; await R2.put("gecici/avpro/a/1.png", png(10));
  saat = now - OMUR; await R2.put("gecici/avpro/a/2.png", png(10));
  saat = now - OMUR + 1; await R2.put("gecici/avpro/b/1.png", png(10));
  saat = 0; await R2.put("v/2/eski", png(10));
  const r = await geciciTemizle({ VARLIK: R2 }, now);
  assert.deepEqual(r, { liste: 1, silinen: 2, sil: 1 });
  assert.deepEqual([...R2.m.keys()].sort(), ["gecici/avpro/b/1.png", "v/2/eski"]);
  assert.deepEqual(R2.ops.filter(x => x[0] === "list"), [["list", GECICI_ONEK]]);
  // sınır: 2 sayfadan fazlası sonraki saate kalır
  const R = r2Sahte({ t: () => 0 });
  const n = GECICI_LISTE * GECICI_SAYFA_UST + 7;
  for (let i = 0; i < n; i++) await R.put(`gecici/avpro/i${String(i).padStart(5, "0")}/1.png`, png(8));
  const sil = [];
  const sayan = { ...R, delete: async k => { sil.push(k.length); return R.delete(k); } };
  const r2 = await geciciTemizle({ VARLIK: sayan }, SAAT * 5);
  assert.equal(r2.liste, GECICI_SAYFA_UST);
  assert.equal(r2.silinen, GECICI_LISTE * GECICI_SAYFA_UST);
  assert.deepEqual(sil, Array(GECICI_SAYFA_UST).fill(GECICI_LISTE), "listeleme başına bir toplu silme (≤ 1000)");
  assert.equal(R.m.size, 7, "kalanı sonraki tura");
  assert.deepEqual(await geciciTemizle({}, now), { liste: 0, silinen: 0, sil: 0 });
  // 5 dk'lık dal: tek sayfa; silinecek yoksa silme çağrısı yok
  const T = r2Sahte({ t: () => 0 });
  for (let i = 0; i < GECICI_LISTE + 3; i++) await T.put(`gecici/avpro/t${String(i).padStart(5, "0")}/1.png`, png(8));
  assert.deepEqual(await geciciTemizle({ VARLIK: T }, SAAT, 1), { liste: 1, silinen: GECICI_LISTE, sil: 1 });
  assert.deepEqual(await geciciTemizle({ VARLIK: r2Sahte() }, SAAT, 1), { liste: 1, silinen: 0, sil: 0 });
});

test("vpux36 cron: saatlik görev (17 * * * *) ve inceleme 2 ile 5 dakikalık cron da geçici temizliği çalıştırır (45 dk eşiği; taze olana ve Kütüphane'ye dokunmaz); 5 dk dalı alt istek payını cmsTick'ten düşer; temizlik hatası öbür işleri durdurmaz", async () => {
  const kos = async (cron, R2) => {
    const db = freshDb();
    const log = console.log;
    console.log = () => {};
    try { await worker.scheduled({ cron, scheduledTime: Date.now() }, { DB: d1(db), VARLIK: R2 }); } finally { console.log = log; }
  };
  const eski = r2Sahte({ t: () => Date.now() - OMUR - 60000 });
  await eski.put("gecici/avpro/z/1.png", png(10));
  await eski.put("v/9/kalir", png(10));
  const taze = r2Sahte({ t: () => Date.now() - 60000 });
  await taze.put("gecici/avpro/y/1.png", png(10));
  await kos("*/5 * * * *", taze);
  assert.equal(taze.m.has("gecici/avpro/y/1.png"), true, "45 dk'dan taze: kalır");
  await kos("*/5 * * * *", eski);
  assert.equal(eski.m.has("gecici/avpro/z/1.png"), false, "5 dk'lık cron eskiyi siler");
  assert.equal(eski.m.has("v/9/kalir"), true);
  assert.deepEqual(eski.ops.filter(x => x[0] === "list").length, 1, "5 dk dalında tek listeleme");
  await eski.put("gecici/avpro/z/2.png", png(10));
  await kos("17 * * * *", eski);
  assert.equal(eski.m.has("gecici/avpro/z/2.png"), false);
  assert.equal(eski.m.has("v/9/kalir"), true);
  const bozuk = { ...r2Sahte(), list: async () => { throw new Error("R2 list failed"); } };
  await kos("17 * * * *", bozuk);
  await kos("*/5 * * * *", bozuk);
  const src = readFileSync(new URL("./index.js", import.meta.url), "utf8");
  assert.ok(src.includes('import { geciciTemizle } from "./aivideo-pro-gecici.js";'));
  const yayin = src.slice(src.indexOf("if (event?.cron === PUBLISH_CRON)"), src.indexOf("return;\n    }"));
  assert.ok(yayin.includes("geciciTemizle(env, Date.now(), 1)"), "5 dk dalı tek sayfa");
  assert.ok(yayin.indexOf("geciciTemizle(") > yayin.indexOf("publishTick(env)") && yayin.indexOf("geciciTemizle(") < yayin.indexOf("cmsTick(env"),
    "yayından sonra, cms'ten önce (payı cms'ten düşer)");
  assert.match(yayin, /if \(50 - used\.sub >= 2\)/);
  assert.ok(src.indexOf("geciciTemizle(env, Date.now());") > src.indexOf("return;\n    }"), "saatlik dalda da");
  const wr = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.match(wr, /crons = \["17 \* \* \* \*", "\*\/5 \* \* \* \*"\]/);
});

test("vpux36 /pro/sil: iş silinince geçici anahtarları da silinir (başka işinkine dokunulmaz); R2 hatası silmeyi bozmaz", async () => {
  const db = freshDb();
  const R2 = r2Sahte();
  const a = isEkle(db, { kullanici: 2, durum: "tur" }), b = isEkle(db, { kullanici: 2, durum: "tur" });
  await R2.put(geciciAnahtar(a, 1), png(10)); await R2.put(geciciAnahtar(a, 3), png(10)); await R2.put(geciciAnahtar(b, 1), png(10));
  const env = { VARLIK: R2, VARLIK_ANAHTAR };
  const r = await call(db, { is_id: a }, { path: "/gen/aivideo/pro/sil", env });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([...R2.m.keys()], [geciciAnahtar(b, 1)]);
  const bozuk = { ...r2Sahte(), delete: async () => { throw new Error("R2 delete failed"); } };
  const log = console.log; console.log = () => {};
  try { assert.equal((await call(db, { is_id: b }, { path: "/gen/aivideo/pro/sil", env: { VARLIK: bozuk } })).status, 200); } finally { console.log = log; }
  // başkasının işi: 404, R2'ye dokunulmaz
  const c = isEkle(db, { kullanici: 3, durum: "tur" });
  await R2.put(geciciAnahtar(c, 1), png(10));
  assert.equal((await call(db, { is_id: c }, { path: "/gen/aivideo/pro/sil", env })).status, 404);
  assert.equal(R2.m.has(geciciAnahtar(c, 1)), true);
});

test("vpux36 hesap silme: son 3 saatte teması olan işlerin geçici anahtarları silinir; başka kullanıcınınki kalır; VARLIK yoksa ya da R2 hata verirse hesap yine silinir", async () => {
  const b64u = b => Buffer.from(b).toString("base64url");
  const hazirla = () => {
    const db = freshDb();
    const salt = Buffer.alloc(16, 5);
    db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync("parola-12345", salt, 10000, 32, "sha256"))}`);
    return db;
  };
  const sil = async (db, ek) => {
    const req = new Request("https://forms.test/app/account/delete", { method: "POST", headers: { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` }, body: JSON.stringify({ password: "parola-12345" }) });
    return platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ...ek }, "https://app.socialmediacorner.co", async () => {});
  };
  const db = hazirla(), R2 = r2Sahte();
  const benim = isEkle(db, { kullanici: 1, durum: "tur" }), eskiIs = isEkle(db, { kullanici: 1, durum: "bitti" }), baska = isEkle(db, { kullanici: 3, durum: "tur" });
  db.prepare("UPDATE aivideo_pro_is SET temas = ? WHERE is_id IN (?, ?)").run(Date.now() - 60000, benim, baska);
  db.prepare("UPDATE aivideo_pro_is SET temas = ? WHERE is_id = ?").run(Date.now() - 5 * SAAT, eskiIs);
  for (const k of [geciciAnahtar(benim, 1), geciciAnahtar(benim, 4), geciciAnahtar(baska, 1)]) await R2.put(k, png(10));
  const r = await sil(db, { VARLIK: R2 });
  assert.equal(r.status, 200, await r.clone().text());
  assert.deepEqual([...R2.m.keys()], [geciciAnahtar(baska, 1)]);
  const silinen = R2.ops.filter(x => x[0] === "delete").map(x => x[1]);
  assert.ok(silinen.includes(geciciAnahtar(benim, PRO_TUR_UST)));
  assert.ok(!silinen.some(k => k.includes(eskiIs)), "3 saatten eski temas: nesnesi olamaz (cron ≤ 1 sa siler), anahtar üretilmez");
  // VARLIK yok
  const db2 = hazirla(); isEkle(db2, { kullanici: 1, durum: "tur" });
  assert.equal((await sil(db2, {})).status, 200);
  // R2 silme hatası
  const db3 = hazirla();
  const x = isEkle(db3, { kullanici: 1, durum: "tur" });
  db3.prepare("UPDATE aivideo_pro_is SET temas = ? WHERE is_id = ?").run(Date.now(), x);
  const log = console.log; console.log = () => {};
  try { assert.equal((await sil(db3, { VARLIK: { ...r2Sahte(), delete: async () => { throw new Error("R2 delete failed"); } } })).status, 200); } finally { console.log = log; }
  assert.equal(db3.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_is WHERE kullanici = 1").get().n, 0);
});
