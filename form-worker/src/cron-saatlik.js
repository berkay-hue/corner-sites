// cron17: saatlik cron'un ("17 * * * *", index.js scheduled) temizlik planı ve tek D1 batch'i.
//
// Neden: ücretsiz planda çağrı başına 10 ms CPU. 25.12 canlı tail saatlik turu 17–32 ms gösterdi. CPU'yu JS değil bağlama çağrısı sayısı
// belirliyor: yerel workerd'de ayrı bir D1 çağrısı ≈ 0,29 ms, 10 ifadelik tek batch ≈ 0,5 ms, 20 ifadelik ≈ 0,7 ms (ifade başı ≈ 0,02 ms);
// canlıda çağrı başı ≈ 0,5 ms (30 çağrılık boş tur 17 ms). Eski dal boş turda 30 bağlama çağrısı yapıyordu, 23'ü saklama temizliğiydi.
// Bu modül saklama temizliğini her saat TEK batch çağrısına indirir ve ağır temizlikleri UTC saatine göre 3 gruba böler.
//
// cron17b (26.12 canlı: boş saatlik tur 11 ms, */5 turu p50 3 ms; yerel workerd + V8 profili, ölçüm PR.md'de): boş turun kalanı üç kaynaktan:
// (1) bağlama çağrısı sayısı (batch + R2 listesi + odemeCron 6 + senkron vade listesi + radar seçimi = 10), (2) saatlik yolun kodu
// yalıtımda saatte bir koştuğu için hep "soğuk" (ilk çalışmada derlenir; yerel soğuk 12–15 ms, aynı tur sıcak 3 ms), (3) yalıtımın ilk
// console.log'u ("sync deferred 2", yerelde ≈ 5 ms). Modül değerlendirmesi değil: paketin (1,9 MB) Node'da açılışı ≈ 65 ms, canlı tur bunun altında.
// Düzeltme: batch'e iki okuyan ifade (yoklama + senkron vade listesi); işi olmayan adım çağrılmaz, olağan erteleme kaydı yok.
//
// Plan (UTC saat; scheduledTime'dan):
//   her saat : bekleyen e-posta okuması (eski dalın ilk sorgusu), keepDays (3 gün taslak / blog gövdesi), aivideo_sonuc (24 saat önbellek),
//              SAKLAMA_30'un saat % 6 sırası (30 gün; eskisi gibi), marka_varlik seçimi (1 gün yarım yükleme / 30 gün çöp),
//              ytRetention (YouTube 29 gün; METRICS_ENABLED kapansa da) ve giriş denemeleri (1 gün): gizlilik metnindeki iki süre
//              ("YouTube verileri en fazla 29 gün", "giriş denemeleri 1 gün") eskisi gibi en çok 1 saat gecikmeyle tutulur (inceleme 3)
//   saat%3=0 : cleanup'ın kalanı (oturum, sıfırlama, OAuth state, e-posta doğrulama) + smcRetention (12 ay form kaydı)
//   saat%3=1 : gen sayaçları (2 gün / 13 ay)
//   saat%3=2 : botCleanup (90 gün mesaj/konuşma, 365 gün lead, 13 ay kota) + puan saklama (92/365/90 gün)
//   her saat (cron17b): yoklama (ödeme + radar işi var mı, tek SELECT) ve senkron vade listesi (METRICS_ENABLED + hazır platform varsa):
//              okuyan ifadeler; sonuçları index.js'te işi olmayan adımları (odemeCron, radarTick, syncDue) bağlama çağrısı yapmadan atlatır
// Gecikme: her saatlik iş en çok 1 saat (bir tur atlanırsa 2), gruptakiler en çok 3 saat (atlanırsa 6). Gruptaki süreler gün/ay ölçeğinde;
// okuyan sorgular süreyi zaten kendisi süzer (oturum, sıfırlama, OAuth, doğrulama, önbellek), silme yalnız saklama sözü içindir.
// Batch başarısızsa (ör. bir tablo/sütun yok, D1 geçici hatası) aynı ifadeler tek tek koşar: eski adımların hata toleransı (tablo/sütun yok →
// sessiz, başka hata → kayıt ve sonraki ifade sürer); o saat çağrı sayısı 1 + ifade sayısı olur, D1 bütçesinden 2 × ifade düşülür.
import { CLEANUP_SQL, keepDaysDeyim, smcRetentionDeyim } from "./platform.js";
import { ytRetentionDeyim, syncDueDeyim } from "./oauth.js";
import { GEN_SAYAC_SQL, genSaatlikSql } from "./generate.js";
import { varlikTemizSec } from "./varlik.js";
import { botCleanupDeyim } from "./chatbot.js";
import { puanTemizlikDeyim } from "./aivideo-puan-ogren.js";
import { metricsEnabled } from "./metrics.js";
import { liListe } from "./radar.js";

export const SAATLIK_DONUS = 3;
// Senkron (oauth.js syncDue) saatlik turda en çok bu kadar hesap: bir hesabın senkronu 7–30 dış istek + yanıt JSON'u (CPU); 25.12 öncesi
// D1 payı da fiilen tek hesaba yetiyordu (index.js)
export const SYNC_TUR = 1;
export const saatGrubu = saat => ((Math.trunc(Number(saat) || 0) % SAATLIK_DONUS) + SAATLIK_DONUS) % SAATLIK_DONUS;
// scheduledTime → UTC saat (sayı değilse şimdiki saat)
export const cronSaat = ms => new Date(Number.isFinite(ms) ? ms : Date.now()).getUTCHours();

// D1 bütçesi (ücretsiz plan çağrı başına 50 D1 ifadesi; batch'teki her ifade ayrı sayılır): en kalabalık saatin batch'i (SAATLIK_EN_COK
// ifade) + varlık silmesi (VARLIK_SIL_D1) + e-posta başına 1 işaret ≤ 50 olmalı. Batch artık deliver döngüsünden ÖNCE koştuğu için sınır
// aşılırsa düşen, e-postası gitmiş satırın işareti olurdu (çift e-posta + istisna turu keser; inceleme 1) → bekleyen okuması en çok
// BEKLEYEN_EN_COK satır; kalanı sonraki saat. Test (cron-saatlik.test.mjs) eşitliği plandan sayarak doğrular.
// cron17b: + yoklama (1) + senkron vade listesi (1) = 21 → bekleyen okuması en çok 27 satır
export const SAATLIK_EN_COK = 21;
export const VARLIK_SIL_D1 = 2;
export const BEKLEYEN_EN_COK = 50 - SAATLIK_EN_COK - VARLIK_SIL_D1;
// Günlük e-posta tavanını aşmış kayıtlar (error 'mail_cap') tekrar denenmez
export const BEKLEYEN_SQL = `SELECT * FROM submissions WHERE emailed = 0 AND (error IS NULL OR error <> 'mail_cap') ORDER BY id LIMIT ${BEKLEYEN_EN_COK}`;
// Bu turda işaretlenebilecek e-posta sayısı: batch düşüp ifadeler tek tek koştuysa (d1 = 2 × ifade, temkinli) pay daralır; seçilip bu
// turda gönderilmeyen satırlar emailed = 0 kalır, sonraki saat gelir
export const epostaPayi = harcanan => Math.max(0, Math.min(BEKLEYEN_EN_COK, 50 - (Number(harcanan) || 0) - VARLIK_SIL_D1));

// auth_attempts (1 gün) her saat; cleanup'ın öbür ifadeleri 3 saatte bir
const denemeMi = sql => /\bauth_attempts\b/.test(sql);
const GIRIS_DENEME_SQL = CLEANUP_SQL.filter(denemeMi);
const CLEANUP_KALAN_SQL = CLEANUP_SQL.filter(sql => !denemeMi(sql));

// cron17b: işi olmayan saatlik adımları atlatan tek yoklama. Canlı 26.12: boş saatlik tur 11 ms; çağrıların 6'sı odemeCron'un boş
// okumaları/yazmaları, 1'i radar seçimi, 1'i senkron vade listesi; soğuk yalıtımda bu kodun ilk çalışması (derleme) da CPU'ya sayılır.
// odeme: odemeCron'un (odeme.js) ve paketCron'un (odeme-paket.js) bir satıra dokunacağı ya da iyzico'ya soracağı her koşulun EXISTS'i
// (koşullar oradaki WHERE'lerin aynısı; cron-saatlik.test.mjs kaynaktan karşılaştırır ve davranışla eşdeğerliğini sınar). 0 → odemeCron
// bu saat hiçbir şey yapmazdı: atlanır. radar: radarTick seçiminin (radar.js) WHERE'i (RADAR_KOSUL; 0 ⇔ seçim boş): 0 → atlanır ve
// radar payı senkrondan ayrılmaz. Sonuç gelmezse (batch düştü, tablo yok) iki adım da eskisi gibi koşar.
// Şema bağımlılığı (inceleme 2): yoklama tek SELECT'te abonelik, users, paket_siparis, radar_durum (li_bul sütunu dahil), radar_firma
// tablolarına bakar (göçler 0029 radar, 0031 abonelik, 0049 paket_siparis, 0058 li_bul). Biri yoksa bütün temizlik batch'i her saat düşer ve her saat tek tek yola (1 + ifade
// sayısı çağrı) geçilir: çalışır ama pahalıdır. Canlı D1'de beşi de var (26.12 COUNT); yeni/yerel ortamda önce göçleri uygula.
const IZSIZ = "iyz_odeme_ref IS NULL AND odenen IS NULL";
// radarTick seçiminin (radar.js) WHERE'inin aynısı, JOIN'leri dahil (inceleme 1: yalnız zaman koşulu, site/RSS'siz yalnız IG'li rakipte ya da
// RADAR_LI kapalıyken yalnız LinkedIn'li rakipte her saat 1 dönüyordu; seçim o satırı hiç almadığı için sonraki ilerlemiyor, radar payı her
// saat ayrılıyor ve YouTube yeniden aç kalıyordu). ?2/?3 = liListe(env) bağlaması radarTick'teki gibi; test kaynaktan karşılaştırır.
export const RADAR_KOSUL = "d.sonraki <= ?1 AND d.kilit < ?1 AND (f.web <> '' OR f.feed <> '' OR ((?2 = 1 OR f.user_id IN (SELECT value FROM json_each(?3))) "
  + "AND (f.li LIKE 'https://www.linkedin.com/company/%' OR (f.li = '' AND d.li_bul <> ''))))";
export const YOKLAMA_SQL = `SELECT (
  EXISTS (SELECT 1 FROM abonelik WHERE durum IN ('iptal', 'odenmedi') AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now'))
  OR EXISTS (SELECT 1 FROM abonelik WHERE durum = 'bekliyor' AND created_at < datetime('now', '-7 days'))
  OR EXISTS (SELECT 1 FROM abonelik WHERE durum = 'aktif' AND iyz_abonelik_ref IS NOT NULL AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now'))
  OR EXISTS (SELECT 1 FROM abonelik a JOIN users u ON u.id = a.user_id
      WHERE a.tur = 'viral' AND a.durum IN ('aktif', 'odenmedi') AND a.iyz_abonelik_ref IS NOT NULL AND COALESCE(u.plan, 'demo') = 'demo')
  OR EXISTS (SELECT 1 FROM paket_siparis WHERE durum = 'bekliyor'
        AND ((${IZSIZ} AND created_at <= datetime('now', '-2 days')) OR created_at <= datetime('now', '-30 days')))
  OR EXISTS (SELECT 1 FROM paket_siparis WHERE durum IN ('bekliyor', 'hata') AND ${IZSIZ} AND created_at < datetime('now', '-30 days'))
  OR EXISTS (SELECT 1 FROM paket_siparis WHERE durum = 'bekliyor' AND token_hash IS NOT NULL
      AND created_at < datetime('now', '-10 minutes') AND (created_at > datetime('now', '-2 days') OR NOT (${IZSIZ})))
) AS odeme, EXISTS (SELECT 1 FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id JOIN users u ON u.id = f.user_id
  WHERE ${RADAR_KOSUL}) AS radar`;

// ad → { okur (SELECT: sonucu kullanılır), deyim(db, saat, now, env) → hazırlanmış ifadeler }
const IS = {
  bekleyen: { okur: true, deyim: db => [db.prepare(BEKLEYEN_SQL)] },
  keepDays: { deyim: db => keepDaysDeyim(db) },
  genSaatlik: { deyim: (db, saat) => genSaatlikSql(saat).map(sql => db.prepare(sql)) },
  varlikSec: { okur: true, deyim: db => [varlikTemizSec(db)] },
  girisDeneme: { deyim: db => GIRIS_DENEME_SQL.map(sql => db.prepare(sql)) },
  cleanup: { deyim: db => CLEANUP_KALAN_SQL.map(sql => db.prepare(sql)) },
  smcRetention: { deyim: db => smcRetentionDeyim(db) },
  ytRetention: { deyim: db => ytRetentionDeyim(db) },
  genSayac: { deyim: db => GEN_SAYAC_SQL.map(sql => db.prepare(sql)) },
  botCleanup: { deyim: db => botCleanupDeyim(db) },
  puanSaklama: { deyim: (db, saat, now) => puanTemizlikDeyim(db, now) },
  yoklama: { okur: true, deyim: (db, saat, now, env) => { const L = liListe(env); return [db.prepare(YOKLAMA_SQL).bind(now, L.hepsi ? 1 : 0, JSON.stringify(L.ids))]; } },
  // senkron kapalıysa (METRICS_ENABLED) ya da hazır platform yoksa ifade yok; index.js o durumda syncDue'yu zaten çağırmaz
  senkron: { okur: true, deyim: (db, saat, now, env) => { const st = metricsEnabled(env) ? syncDueDeyim(env, db) : null; return st ? [st] : []; } },
};
export const SAATLIK_HER = Object.freeze(["bekleyen", "keepDays", "genSaatlik", "varlikSec", "ytRetention", "girisDeneme", "yoklama", "senkron"]);
export const SAATLIK_GRUP = Object.freeze([
  Object.freeze(["cleanup", "smcRetention"]),
  Object.freeze(["genSayac"]),
  Object.freeze(["botCleanup", "puanSaklama"]),
]);
export const saatlikIsler = saat => [...SAATLIK_HER, ...SAATLIK_GRUP[saatGrubu(saat)]];

// → [{ ad, okur, st: [ifadeler] }] bu saatin sırasıyla (bekleyen okuması ilk: eski dalda da ilk sorguydu)
// env (cron17b): senkron vade listesi için (yoksa ifade yok); yoklama/senkron okuyan ifadeler en sonda (temizlik sırası eskisi gibi)
export const saatlikPlan = (db, saat, now = Date.now(), env = null) =>
  saatlikIsler(saat).map(ad => ({ ad, okur: !!IS[ad].okur, st: IS[ad].deyim(db, saat, now, env) }));

// { odeme: 0|1, radar: 0|1 } ya da null (satır yok / düşmüş ifade / beklenmedik değer → bilinmiyor)
const bit = v => (v === 0 || v === 1 ? v : v === 0n || v === 1n ? Number(v) : null);
const yoklamaOku = r => {
  const x = Array.isArray(r?.results) ? r.results[0] : null;
  const o = { odeme: bit(x?.odeme), radar: bit(x?.radar) };
  return o.odeme === null || o.radar === null ? null : o;
};
const semaYok = e => /no such (table|column)/i.test(String(e?.message ?? e));
const sonucSatir = r => (Array.isArray(r?.results) ? r.results : []);

// → { bekleyen: [satır], varlik: [satır], yoklama: { odeme, radar } | null, senkron: [vadeli hesap] | null, d1: harcanan D1 ifadesi,
//     cagri: D1 çağrısı (1 = batch tuttu), toplu: bool, isler: [ad] }. yoklama/senkron null = bilinmiyor (ifade yok ya da düştü):
//     index.js o adımı eskisi gibi koşturur
export async function saatlikTemizlik(env, saat, now = Date.now()) {
  const db = env.DB;
  const plan = saatlikPlan(db, saat, now, env);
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
  const out = { bekleyen: [], varlik: [], yoklama: null, senkron: null, d1: toplu ? hepsi.length : 2 * hepsi.length, cagri: toplu ? 1 : 1 + hepsi.length, toplu, isler: plan.map(p => p.ad) };
  let i = 0;
  for (const p of plan) {
    if (p.ad === "bekleyen") out.bekleyen = sonucSatir(sonuc?.[i]);
    if (p.ad === "varlikSec") out.varlik = sonucSatir(sonuc?.[i]);
    if (p.ad === "yoklama" && p.st.length) out.yoklama = yoklamaOku(sonuc?.[i]);
    if (p.ad === "senkron" && p.st.length && Array.isArray(sonuc?.[i]?.results)) out.senkron = sonuc[i].results;
    i += p.st.length;
  }
  return out;
}
