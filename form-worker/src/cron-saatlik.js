// cron17: saatlik cron'un ("17 * * * *", index.js scheduled) temizlik planı ve tek D1 batch'i.
//
// Neden: ücretsiz planda çağrı başına 10 ms CPU. 25.12 canlı tail saatlik turu 17–32 ms gösterdi. CPU'yu JS değil bağlama çağrısı sayısı
// belirliyor: yerel workerd'de ayrı bir D1 çağrısı ≈ 0,29 ms, 10 ifadelik tek batch ≈ 0,5 ms, 20 ifadelik ≈ 0,7 ms (ifade başı ≈ 0,02 ms);
// canlıda çağrı başı ≈ 0,5 ms (30 çağrılık boş tur 17 ms). Eski dal boş turda 30 bağlama çağrısı yapıyordu, 23'ü saklama temizliğiydi.
// Bu modül saklama temizliğini her saat TEK batch çağrısına indirir ve ağır temizlikleri UTC saatine göre 3 gruba böler.
//
// Plan (UTC saat; scheduledTime'dan):
//   her saat : bekleyen e-posta okuması (eski dalın ilk sorgusu), keepDays (3 gün taslak / blog gövdesi), aivideo_sonuc (24 saat önbellek),
//              SAKLAMA_30'un saat % 6 sırası (30 gün; eskisi gibi), marka_varlik seçimi (1 gün yarım yükleme / 30 gün çöp)
//   saat%3=0 : cleanup (oturum, deneme, sıfırlama, OAuth state, e-posta doğrulama) + smcRetention (12 ay form kaydı)
//   saat%3=1 : ytRetention (YouTube 29 gün; 30 güne 1 gün pay; METRICS_ENABLED kapansa da) + gen sayaçları (2 gün / 13 ay)
//   saat%3=2 : botCleanup (90 gün mesaj/konuşma, 365 gün lead, 13 ay kota) + puan saklama (92/365/90 gün)
// Gecikme: her saatlik iş en çok 1 saat (bir tur atlanırsa 2), gruptakiler en çok 3 saat (atlanırsa 6). Bütün süreler gün/ay ölçeğinde;
// okuyan sorgular süreyi zaten kendisi süzer (oturum, sıfırlama, OAuth, doğrulama, önbellek), silme yalnız saklama sözü içindir.
// Batch başarısızsa (ör. bir tablo/sütun yok, D1 geçici hatası) aynı ifadeler tek tek koşar: eski adımların hata toleransı (tablo/sütun yok →
// sessiz, başka hata → kayıt ve sonraki ifade sürer); o saat çağrı sayısı 1 + ifade sayısı olur, D1 bütçesinden 2 × ifade düşülür.
import { cleanupDeyim, keepDaysDeyim, smcRetentionDeyim } from "./platform.js";
import { ytRetentionDeyim } from "./oauth.js";
import { GEN_SAYAC_SQL, genSaatlikSql } from "./generate.js";
import { varlikTemizSec } from "./varlik.js";
import { botCleanupDeyim } from "./chatbot.js";
import { puanTemizlikDeyim } from "./aivideo-puan-ogren.js";

export const SAATLIK_DONUS = 3;
// Senkron (oauth.js syncDue) saatlik turda en çok bu kadar hesap: bir hesabın senkronu 7–30 dış istek + yanıt JSON'u (CPU); 25.12 öncesi
// D1 payı da fiilen tek hesaba yetiyordu (index.js)
export const SYNC_TUR = 1;
export const saatGrubu = saat => ((Math.trunc(Number(saat) || 0) % SAATLIK_DONUS) + SAATLIK_DONUS) % SAATLIK_DONUS;
// scheduledTime → UTC saat (sayı değilse şimdiki saat)
export const cronSaat = ms => new Date(Number.isFinite(ms) ? ms : Date.now()).getUTCHours();

// Günlük e-posta tavanını aşmış kayıtlar (error 'mail_cap') tekrar denenmez
export const BEKLEYEN_SQL = "SELECT * FROM submissions WHERE emailed = 0 AND (error IS NULL OR error <> 'mail_cap') ORDER BY id LIMIT 50";

// ad → { okur (SELECT: sonucu kullanılır), deyim(db, saat, now) → hazırlanmış ifadeler }
const IS = {
  bekleyen: { okur: true, deyim: db => [db.prepare(BEKLEYEN_SQL)] },
  keepDays: { deyim: db => keepDaysDeyim(db) },
  genSaatlik: { deyim: (db, saat) => genSaatlikSql(saat).map(sql => db.prepare(sql)) },
  varlikSec: { okur: true, deyim: db => [varlikTemizSec(db)] },
  cleanup: { deyim: db => cleanupDeyim(db) },
  smcRetention: { deyim: db => smcRetentionDeyim(db) },
  ytRetention: { deyim: db => ytRetentionDeyim(db) },
  genSayac: { deyim: db => GEN_SAYAC_SQL.map(sql => db.prepare(sql)) },
  botCleanup: { deyim: db => botCleanupDeyim(db) },
  puanSaklama: { deyim: (db, saat, now) => puanTemizlikDeyim(db, now) },
};
export const SAATLIK_HER = Object.freeze(["bekleyen", "keepDays", "genSaatlik", "varlikSec"]);
export const SAATLIK_GRUP = Object.freeze([
  Object.freeze(["cleanup", "smcRetention"]),
  Object.freeze(["ytRetention", "genSayac"]),
  Object.freeze(["botCleanup", "puanSaklama"]),
]);
export const saatlikIsler = saat => [...SAATLIK_HER, ...SAATLIK_GRUP[saatGrubu(saat)]];

// → [{ ad, okur, st: [ifadeler] }] bu saatin sırasıyla (bekleyen okuması ilk: eski dalda da ilk sorguydu)
export const saatlikPlan = (db, saat, now = Date.now()) =>
  saatlikIsler(saat).map(ad => ({ ad, okur: !!IS[ad].okur, st: IS[ad].deyim(db, saat, now) }));

const semaYok = e => /no such (table|column)/i.test(String(e?.message ?? e));
const sonucSatir = r => (Array.isArray(r?.results) ? r.results : []);

// → { bekleyen: [satır], varlik: [satır], d1: harcanan D1 ifadesi, cagri: D1 çağrısı (1 = batch tuttu), toplu: bool, isler: [ad] }
export async function saatlikTemizlik(env, saat, now = Date.now()) {
  const db = env.DB;
  const plan = saatlikPlan(db, saat, now);
  const hepsi = plan.flatMap(p => p.st);
  let sonuc, toplu = true;
  try {
    sonuc = await db.batch(hepsi);
  } catch (e) {
    toplu = false;
    console.log("saatlik toplu", String(e?.message ?? e).slice(0, 80));
    sonuc = [];
    for (const p of plan) for (const st of p.st) {
      try { sonuc.push(p.okur ? await st.all() : await st.run()); }
      catch (e2) { sonuc.push(null); if (!semaYok(e2)) console.log("saatlik", p.ad, String(e2?.message ?? e2).slice(0, 80)); }
    }
  }
  // Bütçe: başarısız batch'in ifadeleri de sayılmış olabilir (D1 hata anına kadar koşar), tek tek koşu ayrıca sayılır → 2n (temkinli)
  const out = { bekleyen: [], varlik: [], d1: toplu ? hepsi.length : 2 * hepsi.length, cagri: toplu ? 1 : 1 + hepsi.length, toplu, isler: plan.map(p => p.ad) };
  let i = 0;
  for (const p of plan) {
    if (p.ad === "bekleyen") out.bekleyen = sonucSatir(sonuc?.[i]);
    if (p.ad === "varlikSec") out.varlik = sonucSatir(sonuc?.[i]);
    i += p.st.length;
  }
  return out;
}
