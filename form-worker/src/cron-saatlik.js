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
// cron17c (26.12 canlı 02:17 UTC turu: faz 2, CPU 21 ms, duvar 4706 ms, kayıt boş): ağır olan faz 2 temizliği değil, aynı turdaki
// Instagram hesap senkronuydu (canlı D1: hesap 15'in ölçümü 02:17:49'da yazılmış; başarılı senkron kayıt yazmaz). Yerel workerd soğuk:
// boş tur faz 0/1/2 = 2,45 / 2,44 / 2,19 ms; aynı tur Instagram senkronuyla 12,3 ms (22 dış istek + JSON + token çözme + gönderi yazımı;
// canlı/yerel ≈ 1,7). Düzeltme: hesap senkronu saatlik turdan */5 dalına taşındı (index.js; saatte iki tik, UTC dakika SENKRON_DKLAR,
// yayın kuyruğu ve blog tiki o tur dış iş yapmadıysa); saatlik tur temizlik/e-posta/ödeme/radar ile sınırlı ve senkronun CPU'su onlarla
// aynı çağrıya binmez. Senkron turunun kendisi tek çağrıda yerelde ≈ 12 ms (canlıda ≈ 20 ms) kalır: bölmek ara durum ister (ayrı iş).
// synctik: senkron tiki artık bir hesabın bir parçası (oauth.js fetchParca; imleç next_sync_at'te); tik sayısı saatte 2'den 5'e çıktı.
// Gözlem: kayda değer bir şey olan saatlik turda tek satır (saatlikIz), senkron denenen */5 turunda tek satır (senkronSatir).
//
// Plan (UTC saat; scheduledTime'dan):
//   her saat : bekleyen e-posta okuması (eski dalın ilk sorgusu), keepDays (3 gün taslak / blog gövdesi), aivideo_sonuc (24 saat önbellek),
//              SAKLAMA_30'un saat % 6 sırası (30 gün; eskisi gibi), marka_varlik seçimi (1 gün yarım yükleme / 30 gün çöp),
//              ytRetention (YouTube 29 gün; METRICS_ENABLED kapansa da) ve giriş denemeleri (1 gün): gizlilik metnindeki iki süre
//              ("YouTube verileri en fazla 29 gün", "giriş denemeleri 1 gün") eskisi gibi en çok 1 saat gecikmeyle tutulur (inceleme 3)
//   saat%3=0 : cleanup'ın kalanı (oturum, sıfırlama, OAuth state, e-posta doğrulama) + smcRetention (12 ay form kaydı)
//   saat%3=1 : gen sayaçları (2 gün / 13 ay)
//   saat%3=2 : botCleanup (90 gün mesaj/konuşma, 365 gün lead, 13 ay kota) + puan saklama (92/365/90 gün)
//   her saat (cron17b): yoklama (ödeme + radar işi var mı, tek SELECT): okuyan ifade; sonucu index.js'te işi olmayan adımları (odemeCron,
//              radarTick) bağlama çağrısı yapmadan atlatır. (cron17b'nin senkron vade listesi cron17c'de kalktı: senkron */5 dalında.)
// Gecikme: her saatlik iş en çok 1 saat (bir tur atlanırsa 2), gruptakiler en çok 3 saat (atlanırsa 6). Gruptaki süreler gün/ay ölçeğinde;
// okuyan sorgular süreyi zaten kendisi süzer (oturum, sıfırlama, OAuth, doğrulama, önbellek), silme yalnız saklama sözü içindir.
// Batch başarısızsa (ör. bir tablo/sütun yok, D1 geçici hatası) aynı ifadeler tek tek koşar: eski adımların hata toleransı (tablo/sütun yok →
// sessiz, başka hata → kayıt ve sonraki ifade sürer); o saat çağrı sayısı 1 + ifade sayısı olur, D1 bütçesinden 2 × ifade düşülür.
import { CLEANUP_SQL, keepDaysDeyim, smcRetentionDeyim } from "./platform.js";
import { ytRetentionDeyim } from "./oauth.js";
import { GEN_SAYAC_SQL, genSaatlikSql } from "./generate.js";
import { varlikTemizSec } from "./varlik.js";
import { botCleanupDeyim } from "./chatbot.js";
import { puanTemizlikDeyim } from "./aivideo-puan-ogren.js";
import { liListe } from "./radar.js";

export const SAATLIK_DONUS = 3;
// Senkron (oauth.js syncDue) tikte en çok bu kadar hesap ve hesabın en çok bu kadar parçası (synctik: SYNC_PARCA 1; bir parça = liste
// dilimi ya da ölçüm, oauth.js fetchParca). cron17c: senkron tiki */5 dalında, saatlik turla (dakika 17) ve geçici temizlik turlarıyla
// (dakika 5, 15, …, 55; aivideo-pro-gecici.js geciciTuru) çakışmaz. synctik: bir hesabın turu birkaç parça (synctik5: Instagram 10'ar
// gönderilik dilimler + 5 ölçüm parçası (o1, o1b, o1c, o2, k), 60 gönderide 11 tik, 200'de 25; TikTok 1 sayfa + ölçüm, …) olduğu için saatte 5 tik: UTC dakika
// 10, 20, 30, 40, 50 (dakika 0 değil: blog tikinin temizlik adımı (cmsPurge)
// dakika 0–4'te, cms.js). Günde 120 tik; tik yayın/blog işi yüzünden atlanırsa parça sonraki tike kalır. Vadeli hesap yoksa (synctik2)
// senkron dalı D1'e hiç gitmez: yayın kuyruğunun boşta yoklaması (publish.js IDLE_SQL s, oauth.js SENKRON_VADE_SQL) bunu zaten söyler;
// yoklama yoksa (yayın kapalı) 1 vade sorgusu.
// synctik5 inceleme 2 (günlük parça bütçesi): günde en çok 120 parça (tik başına 1), tüm hesapların turları bunu paylaşır; yarım tur
// (imleçli değer) önde gider (oauth.js vadeAnahtar). 200 gönderili Instagram turu 25 parça (synctik4'te 18): günlük kapasitenin %21'i,
// günde en çok ≈ 4,8 böyle tur (önce ≈ 6,7). Aynı anda vadeye giren büyük Instagram hesaplarında ikincisi 25 tik ≈ 5 saat bekler (önce
// 18 ≈ 3,6), üçüncüsü 50 tik ≈ 10 saat (önce 36 ≈ 7,2): SYNC_GECIKME_MS (6 saat) eşiğini üç büyük hesapta aşar, "sync deferred …
// gecikmis" kaydı düşer (synctik4'te de üçüncüde aşıyordu). 60 gönderili hesapta tur 11 parça (önce 8): üç hesap 22 tik ≈ 4,4 saat, eşik
// altında. Atlanan tikler (yayın/blog işi) süreyi uzatır. Bugünkü canlı yükte (2 IG, 1 TT, 1–2 LI hesabı) eşik aşılmaz
export const SYNC_TUR = 1;
export const SYNC_PARCA = 1;
export const SENKRON_DKLAR = Object.freeze([10, 20, 30, 40, 50]);
export const senkronTuru = ms => SENKRON_DKLAR.includes(5 * Math.floor(new Date(cronAn(ms)).getUTCMinutes() / 5));
// cmsTick (cms.js) bu tur dışarı iş yaptı mı: istek = cmsTick'e verilen sayanFetch'in saydığı gerçek alt istek (gönderim sağlayıcıları ve
// üretim/stok görseli bu fetch'ten geçer; yeniden denenecek gönderim hatası sayaç artırmaz, bu yüzden sayaç tek başına yetmez), e-posta
// (SMTP, ayrı yol) sayaçlardan. Yaptıysa senkron o tik koşmaz (inceleme 2: ağır iki iş aynı çağrıya binmez; çağrı CPU yüzünden kesilirse
// blog işi senkronla gitmez). Dönüş yoksa (hata) koşmuş sayılır
const CMS_DIS = ["pushed", "push_failed", "produced", "produce_failed", "mailed", "mail_skipped"];
export const cmsBosta = (o, istek = 0) => !!o && typeof o === "object" && !(Number(istek) > 0) && CMS_DIS.every(k => !(Number(o[k]) > 0));
export const saatGrubu = saat => ((Math.trunc(Number(saat) || 0) % SAATLIK_DONUS) + SAATLIK_DONUS) % SAATLIK_DONUS;
// cronpzt: turun anı = scheduledTime (sayı değilse şimdiki an); saatlik dalda saat ve haftalık puan raporu penceresi aynı kaynaktan okunur
export const cronAn = ms => (Number.isFinite(ms) ? ms : Date.now());
// scheduledTime → UTC saat (sayı değilse şimdiki saat)
export const cronSaat = ms => new Date(cronAn(ms)).getUTCHours();

// D1 bütçesi (ücretsiz plan çağrı başına 50 D1 ifadesi; batch'teki her ifade ayrı sayılır): en kalabalık saatin batch'i (SAATLIK_EN_COK
// ifade) + varlık silmesi (VARLIK_SIL_D1) + e-posta başına 1 işaret ≤ 50 olmalı. Batch artık deliver döngüsünden ÖNCE koştuğu için sınır
// aşılırsa düşen, e-postası gitmiş satırın işareti olurdu (çift e-posta + istisna turu keser; inceleme 1) → bekleyen okuması en çok
// BEKLEYEN_EN_COK satır; kalanı sonraki saat. Test (cron-saatlik.test.mjs) eşitliği plandan sayarak doğrular.
// cron17b: + yoklama (1) + senkron vade listesi (1) = 21 → bekleyen okuması en çok 27 satır
// cron17c: senkron vade listesi kalktı (senkron */5 dalında) → 20, bekleyen okuması en çok 28 satır
export const SAATLIK_EN_COK = 20;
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
// bu saat hiçbir şey yapmazdı: atlanır. radar: radarTick seçiminin (radar.js) WHERE'i (RADAR_KOSUL; 0 ⇔ seçim boş): 0 → atlanır
// (cron17c: senkron ayrı turda, radar payı da kalktı). Sonuç gelmezse (batch düştü, tablo yok) iki adım da eskisi gibi koşar.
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
};
export const SAATLIK_HER = Object.freeze(["bekleyen", "keepDays", "genSaatlik", "varlikSec", "ytRetention", "girisDeneme", "yoklama"]);
export const SAATLIK_GRUP = Object.freeze([
  Object.freeze(["cleanup", "smcRetention"]),
  Object.freeze(["genSayac"]),
  Object.freeze(["botCleanup", "puanSaklama"]),
]);
export const saatlikIsler = saat => [...SAATLIK_HER, ...SAATLIK_GRUP[saatGrubu(saat)]];

// → [{ ad, okur, st: [ifadeler] }] bu saatin sırasıyla (bekleyen okuması ilk: eski dalda da ilk sorguydu)
// env (cron17b): yoklamanın radar bağlaması için (liListe); yoklama okuyan ifade olarak en sonda (temizlik sırası eskisi gibi)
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

// → { bekleyen: [satır], varlik: [satır], yoklama: { odeme, radar } | null, d1: harcanan D1 ifadesi, cagri: D1 çağrısı (1 = batch
//     tuttu), toplu: bool, isler: [ad] }. yoklama null = bilinmiyor (ifade düştü): index.js ödeme ve radar adımlarını eskisi gibi koşturur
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
  const out = { bekleyen: [], varlik: [], yoklama: null, d1: toplu ? hepsi.length : 2 * hepsi.length, cagri: toplu ? 1 : 1 + hepsi.length, toplu, isler: plan.map(p => p.ad) };
  let i = 0;
  for (const p of plan) {
    if (p.ad === "bekleyen") out.bekleyen = sonucSatir(sonuc?.[i]);
    if (p.ad === "varlikSec") out.varlik = sonucSatir(sonuc?.[i]);
    if (p.ad === "yoklama" && p.st.length) out.yoklama = yoklamaOku(sonuc?.[i]);
    i += p.st.length;
  }
  return out;
}

// ---- cron17c gözlem: tur başına tek kayıt satırı (yalnız sayılar ve kısa kodlar; kişisel veri yok) ----
// Log izleyici (~/.smc-log/suz.py) her olayın log dizisini kaydeder; satır onun hata desenindeki sözcükleri (error, warn, hata, fail,
// radar, cleanup, retention, publish, iade, …) içermez, bu yüzden hata sayılmaz. Biçim sabit:
//   saatlik f<faz> tb=<ok|tek> y=o<0|1|?>r<0|1|?> <kod>:<duvar>ms/<alt istek>i/<D1 ifadesi>d … t=<duvar>ms/<alt istek>i/<D1 ifadesi>d
//   faz = UTC saat % 3 (temizlik grubu); tb = temizlik batch'i tuttu (ok) ya da düştü ve ifadeler tek tek koştu (tek); y = yoklama
//   (o ödeme, r rakip radarı; ? = okunamadı, adım temkinli yoldan koştu). Kodlar yalnız koşan adımlar için, koşma sırasıyla:
//   tm temizlik batch'i, ep e-posta gönderimi, vr varlık silme, gc geçici R2 temizliği, od ödeme (odemeCron), rk rakip radarı (radarTick),
//   pr haftalık puan raporu. Duvar süresi Date.now() farkıdır (Workers'ta saat G/Ç'de ilerler: adımın dış bekleyişini gösterir, CPU'yu
//   değil); alt istek (i) ve D1 (d) sayıları adımların bütçe muhasebesidir, gerçek istek sayısı değil (index.js'in 50/50 hesabındaki
//   sayılar: ör. ep için i = gönderilen e-posta, vr için sabit 1). y bitleri aday SAYISI değil, var/yok (YOKLAMA_SQL EXISTS).
// CPU (cron17c ölçümü, yerel workerd, inspector'sız): bir console.log çağrısı sıcak yalıtımda ≈ 2–3 µs, ama yalıtımın İLK console.log'u
// ≈ 1 ms (biçimleyicinin ilk kurulumu; saatlik yol pratikte hep soğuk). Bu yüzden satır yalnız turda kayda değer bir şey olduysa yazılır:
// temizlik batch'i ve geçici R2 listelemesi dışında bir adım koştuysa, geçici temizlik nesne sildiyse ya da birden çok sayfa listelediyse,
// batch düştüyse, tur IZ_ESIK_MS'den ya da tek adım (ör. temizlik batch'i) IZ_ADIM_ESIK_MS'den uzun sürdüyse (inceleme 4: yavaş temizlik
// görünür olur). Boş tur satırsızdır (eskisi gibi 0 kayıt; satır yok = boş ve hızlı tur). Kalan kör nokta: duvarı kısa ama CPU'su yüksek
// boş tur satır yazmaz (Workers'ta CPU kodun içinden okunamaz); onu tail olayının cpu alanı gösterir.
export const IZ_ESIK_MS = 1000;
export const IZ_ADIM_ESIK_MS = 300;
const tamSayi = v => Math.max(0, Math.trunc(Number(v) || 0));
const yBit = v => (v === 0 || v === 1 ? v : "?");
export function saatlikIz(saat, simdi = () => Date.now()) {
  const t0 = simdi(), adimlar = [];
  let sr = 0, d1 = 0, kayda = false;
  return {
    // bas: adımın başladığı an (simdi()); onemli = false yalnız her turun sabit adımları için (tm, boş gc)
    adim(kod, bas, istek = 0, ifade = 0, onemli = true) {
      const i = tamSayi(istek), d = tamSayi(ifade), ms = tamSayi(simdi() - bas);
      adimlar.push(`${kod}:${ms}ms/${i}i/${d}d`);
      sr += i; d1 += d;
      if (onemli || ms >= IZ_ADIM_ESIK_MS) kayda = true;
    },
    // → satır ya da null (boş tur)
    satir({ toplu = true, yoklama = null } = {}) {
      const t = tamSayi(simdi() - t0);
      if (!kayda && toplu && t < IZ_ESIK_MS) return null;
      return `saatlik f${saatGrubu(saat)} tb=${toplu ? "ok" : "tek"} y=o${yBit(yoklama?.odeme)}r${yBit(yoklama?.radar)} ${adimlar.join(" ")} t=${t}ms/${sr}i/${d1}d`;
    },
  };
}

// Senkron turunun (*/5 dalı, senkronTuru) dış isteklerini sayan fetch sarmalayıcısı: n = gerçek alt istek sayısı (syncDue'nun döndürdüğü
// sub en kötü tahmindir, PARCA_COST), pl = ilk isteğin sağlayıcı kodu (yalnız ana makine adından; adres, token, sorgu kaydedilmez).
// synctik: pl istek anında değil okununca çözülür (adres ayrıştırması ve düzenli ifadeler soğuk yalıtımda CPU; senkron satırı syncDue'nun
// platform kodunu kullanır, pl'ye düşmez)
const PL_KOD = [[/(^|\.)instagram\.com$|(^|\.)facebook\.com$/, "ig"], [/(^|\.)tiktokapis\.com$|(^|\.)tiktok\.com$/, "tt"],
  [/(^|\.)googleapis\.com$|(^|\.)google\.com$|(^|\.)youtube\.com$/, "yt"], [/(^|\.)linkedin\.com$/, "li"]];
export const saglayiciKod = u => {
  let h = "";
  try { h = new URL(String(u?.url ?? u)).hostname; } catch { return "x"; }
  return (PL_KOD.find(([re]) => re.test(h)) || [null, "x"])[1];
};
export function sayanFetch(f = globalThis.fetch) {
  let ilk;
  const s = { n: 0, get pl() { return ilk === undefined ? "" : saglayiciKod(ilk); } };
  s.f = (u, init) => { s.n++; if (ilk === undefined) ilk = u; return f(u, init); };
  return s;
}
// Senkron turunun tek satırı: yalnız bir parçaya kira denendiyse (kaydedildi, başarısız, değişti ya da meşgul); vade listesi boşsa ya da
// yalnız erteleme olduysa null (o turda CPU'yu ilk console.log'a harcamamak için; olağan erteleme eskisi gibi kayıtsız). Biçim:
//   senkron sn:<duvar>ms/<gerçek alt istek>i/<D1 ifadesi>d/<sağlayıcı> <parça>><sonraki> s<kaydedilen>f<başarısız>c<değişti>b<meşgul>e<ertelenen>
//   synctik: sağlayıcı syncDue'nun platform kodu (ig|tt|yt|li; yoksa ilk isteğin ana makinesinden, yoksa x); parça l<k> liste dilimi, o ölçüm
//   (gönderiler açıkken Instagram'da o1, o2 ve k kitle; YouTube'da o kanal, v1/v2 video raporları; LinkedIn'de o toplamlar, s/s2 şirket
//   sayfaları; synctik2: sb/s2b sayfanın ikinci gönderi dilimi), li LinkedIn elle eklenen gönderiler; sonraki sıradaki parça, ok tur
//   bitti (~1 gün sonra, turun başından), x başarısız/çakıştı/meşgul/süresi dolmuş kira
//   (tur baştan, ~1 ya da ~6 saat sonra); s kaydedilen parça (ara + son). Örnek: senkron sn:612ms/3i/6d/ig l1>l2 s1f0c0b0e0
//   synctik5: e (ertelenen) hata değil: vadeli ama bu tikin hesap tavanına (SYNC_TUR 1) ya da bütçesine sığmayan hesap, sonraki tik alır
//   (canlı 28.12 06:30 "ig k>ok … e1": ikinci Instagram hesabı vadeye girmişti, 06:40'ta l1 ile başladı). CPU sınırında ölen parça satır
//   yazmaz; kirası (15 dk) dolduktan sonraki ilk senkron tikinde "<parça>>x" ve f1 (süresi dolmuş kira) olarak görünür
// synctik2 inceleme 6: s2?b? yalnız 2 dilimi (sb, s2b) tanır; oauth.js LI_DILIM_SAYI artarsa burası ve testteki kopyası birlikte genişler.
// synctik3: LinkedIn ob (ikinci toplam grubu; LI_TOPLAM_SAYI 2), sk (şirket sayfası künyesi), TikTok y (yalnız token yenilemesi; sonraki
// aynı parça, ör. y>l1). Örnek: senkron sn:820ms/6i/6d/li o>ob s1f0c0b0e0
// synctik4: Instagram o1b (ölçümün ikinci üçte biri). İz büyük bir düzenli ifade yerine küme + küçük ifadeyle denetlenir (canlıda her senkron
// tikinde bir kez derlenen alternatifli ifade; yerel ölçümde ≈ 0,1–0,3 ms); kabul edilen kodlar aynı (+ o1b), testteki PARCA_IZ kopyası
// biçimi doğrular
// synctik5: Instagram o1c (ölçümün üçüncü üçte biri)
const PARCA_KODLAR = new Set(["o", "o1", "o1b", "o1c", "o2", "ob", "k", "v1", "v2", "sk", "s", "sb", "s2", "s2b", "li"]), LISTE_KODU = /^l\d{1,2}$/;
const izKodu = (x, sag) => PARCA_KODLAR.has(x) || LISTE_KODU.test(x) || (sag ? x === "ok" || x === "x" : x === "y");
export const izGecerli = x => { const i = typeof x === "string" ? x.indexOf(">") : -1; return i > 0 && izKodu(x.slice(0, i), false) && izKodu(x.slice(i + 1), true); };
const PL_KODLAR = ["ig", "tt", "yt", "li"];
export function senkronSatir(s, ms, fx) {
  const k = ["failed", "changed", "busy", "deferred"].map(a => tamSayi(s?.[a]));
  const kayit = tamSayi(s?.synced) + tamSayi(s?.ara);
  if (!(kayit + k[0] + k[1] + k[2])) return null;
  // İz ve kod yalnız bilinen biçimde (syncDue dışından beklenmedik değer satıra metin taşıyamaz; bilinmeyen parça "?")
  const iz = Array.isArray(s?.iz) && s.iz.length ? ` ${s.iz.slice(0, 8).map(x => (izGecerli(x) ? x : "?")).join(",")}` : "";
  const pl = PL_KODLAR.includes(s?.pl) ? s.pl : fx?.pl || "x";
  return `senkron sn:${tamSayi(ms)}ms/${tamSayi(fx?.n)}i/${tamSayi(s?.d1)}d/${pl}${iz} s${kayit}f${k[0]}c${k[1]}b${k[2]}e${k[3]}`;
}
