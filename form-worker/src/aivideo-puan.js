// F13-1 AI Video puanlama: puan (yaz / güncelle / sil) ve puanlar (bu projedeki kendi puanların). Tek uç /gen/aivideo.
// Kapılar (görünürlük 404, oturum 401, gövde 400, 413 AV.PUAN_BODY) aivideoRoute'ta. Puanlama HERKESE açıktır (Berkay 16.12): deneme
// bitmiş ve demo hesap da puan verir; yaratıcı bayrağı (AIVIDEO_YARATICI) sorulmaz. Kredi, Turnstile ve LLM yok.
//
// F13-1 toplama + yönetim özetidir (GET /app/admin/puan, platform.js). F13-2a yalnız veri ekler (ip_iz, surum.kabuk/kol; bayraklar
// aivideo-puan-ogren.js, varsayılan 0). F13-2b haftalık cron (aivideo-puan-rapor.js, puan_rapor bayrağı) özet/rapor tablolarını yazar.
// F13-2c: kütüphane seçimi (puan_kutuphane ≥ 1) özeti okur; yönetimin kütüphane koduna Beğenmedim'i burada kara = 1 yazar (karaYaz). Serbest not hiçbir zaman LLM istemine girmez. Her satır yonetim (user_perms admin) ve uygun (ücretli ya da ≥7 günlük hesap; aivideo-turev.js uygun)
// bayraklarını ve puan anındaki istem sürümlerini taşır; F13-2 kuralı: yönetim puanı asıl sinyal, öteki hesapların puanı ancak birden
// çok bağımsız uygun hesap aynı yönde olunca sayılır.
//
// Sahiplik: proje_id çağıranın aivideo_gorsel satırı olmalı; yoksa standart plan yedeği SAHIP_SQL (aivideo_sonuc / aivideo_proje /
// önceki puan); hiçbiri yoksa 404. Hedef sahne: aivideo_sahne_kod'da o sahne varsa kod_id
// saklanır (çizilmiş olan önce, sonra en yeni), yoksa NULL ve puan yine yazılır. Şema eksikse (0041 uygulanmamış) 503
// migration_pending; tablo yoklaması sayaçtan ÖNCE yapılır, günlük hak harcanmaz.
import { json, fail, reserve, keyOf, genDay } from "./generate.js";
import { AV, PROJE_RE, YAR_SURUM, yonetimMi, SINIRSIZ } from "./aivideo.js";
import { uygun } from "./aivideo-turev.js";
import { semaEksik } from "./aivideo-gorsel-dil.js";
import { ISTEM_SURUM, ISTEM_FIKIR_SURUM, GELISTIR_SURUM } from "./aivideo-istem.js";
import { SAHNE_YAR_SURUM } from "./aivideo-sahne-istem.js";
import { PUAN_HEDEF, etiketBul, etiketUyar } from "./aivideo-puan-etiket.js";
import { ipNet } from "./platform.js";
import { K7_FIKIR_SURUM, K7_YAR_SURUM, K7_SAHNE_SURUM, K7_GELISTIR_SURUM, K7_KLIP_SURUM } from "./aivideo-k7.js";
import { ipIz, kol, kabukAd, puanBayrak, KUTUPHANE_KARA_SQL, KUTUPHANE_KARA_SIL_SQL, ozetYok, ozetYokIsaretle } from "./aivideo-puan-ogren.js";
import { raporHafta } from "./aivideo-puan-rapor.js";
// Not: aivideo.js ↔ bu dosya döngüsel içe aktarım; AV, PROJE_RE, YAR_SURUM, ipNet yalnız işlev içinde okunur (modül yüklenirken yok).

export const PUAN_SAHNE_MAX = 63, PUAN_ETIKET_MAX = 6, PUAN_NOT_MAX = 280;
const SAHNE_YILDIZ = new Set([0, 1, 5]);
const sema = (e, origin) => semaEksik(e) ? fail("migration_pending", 503, origin) : null;
const gecersiz = (field, origin) => fail("invalid", 400, origin, { field });

// Not temizliği (aivideo-turev.js duz ile aynı kural): NFC, kontrol/satır ayırıcı → boşluk, görünmez/yön biçimlendirici silinir,
// boşluk sıkıştırılır. Sınır kod noktası sayısıyla (emoji 1 sayılır).
const BOSLUK_YAP = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
const SIL = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
export const notTemizle = s => s.normalize("NFC").replace(BOSLUK_YAP, " ").replace(SIL, "").replace(/\s+/g, " ").trim();

// Puan anındaki istem sürümleri (üretim anındaki değil: F13-1 üretim sürümünü proje başına saklamaz). Anahtar sırası sabit.
// İnceleme (F12-3): sahne hedefinde SAHNE_YAR_SURUM puanlanan kodun damgasıdır (k2 istemci kodu av-sahne6-y, k3 av-sahne7-y, F12-4 sonrası av-sahne8-y); damgasız
// (kütüphane) ya da standart kodda sabit kalır. F13-2a: ek = { kabuk, kol } sonda (kabuk k3/k5/null beyaz liste, kol k/o; ek yoksa eski biçim).
const SAHNE_YAR_RE = /^av-sahne\d+-y(?:k\d*)?$/;  // F14-3: klip damgası (av-sahne10-yk) da yaratıcı sahne sürümü; F14-5b: yk2, yk3…
// video3 F6: ek.k7 (film k7 istemiyle üretildi) → k7 sürümleri; yoksa çıktı bayt bayt eski.
export const puanSurum = (sahne, ek) => JSON.stringify({ ISTEM_SURUM, ISTEM_FIKIR_SURUM: ek?.k7 ? K7_FIKIR_SURUM : ISTEM_FIKIR_SURUM, YAR_SURUM: ek?.k7 ? K7_YAR_SURUM : YAR_SURUM,
  SAHNE_YAR_SURUM: typeof sahne === "string" && SAHNE_YAR_RE.test(sahne) ? sahne : ek?.k7 ? K7_SAHNE_SURUM : SAHNE_YAR_SURUM, GELISTIR_SURUM: ek?.k7 ? K7_GELISTIR_SURUM : GELISTIR_SURUM,
  ...(ek ? { kabuk: kabukAd(ek.kabuk), kol: ek.kol === "k" ? "k" : "o" } : {}) });
// Kontrol payı (puan yolu, üretim değil): okunamazsa varsayılan 20
const kontrolPay = async db => {
  try { return puanBayrak({ puan_kontrol_pay: (await db.prepare("SELECT deger FROM llm_ayar WHERE anahtar = 'puan_kontrol_pay'").first())?.deger }).puan_kontrol_pay; }
  catch { return puanBayrak({}).puan_kontrol_pay; }
};

// Saf doğrulama (DB yok): { v:{ proje, hedef, sahne_i, yildiz, etiketler, not } } | { field }
export function puanGirdi(b) {
  if (typeof b.proje_id !== "string" || !PROJE_RE.test(b.proje_id)) return { field: "proje_id" };
  if (!PUAN_HEDEF.includes(b.hedef)) return { field: "hedef" };
  const sahneMi = b.hedef === "sahne";
  let sahne_i = -1;
  if (sahneMi) {
    if (!Number.isInteger(b.sahne_i) || b.sahne_i < 0 || b.sahne_i > PUAN_SAHNE_MAX) return { field: "sahne_i" };
    sahne_i = b.sahne_i;
  } else if (b.sahne_i !== undefined && b.sahne_i !== null) return { field: "sahne_i" };
  const y = b.yildiz;
  if (!Number.isInteger(y) || y < 0 || y > 5 || (sahneMi && !SAHNE_YILDIZ.has(y))) return { field: "yildiz" };
  let etiketler = [];
  if (b.etiketler !== undefined && b.etiketler !== null) {
    if (!Array.isArray(b.etiketler) || b.etiketler.length > PUAN_ETIKET_MAX) return { field: "etiketler" };
    for (const k of b.etiketler) if (!etiketBul(k) || !etiketUyar(k, b.hedef)) return { field: "etiketler" };
    etiketler = [...new Set(b.etiketler)];
  }
  let not = null;
  if (b.not !== undefined && b.not !== null) {
    if (typeof b.not !== "string") return { field: "not" };
    const t = notTemizle(b.not);
    if ([...t].length > PUAN_NOT_MAX) return { field: "not" };
    if (t && sahneMi) return { field: "not" };  // sahne puanı yalnız beğendim/beğenmedim + etiket
    not = t || null;
  }
  return { v: { proje: b.proje_id, hedef: b.hedef, sahne_i, yildiz: y, etiketler, not } };
}

const puanOut = r => ({
  hedef: r.hedef, sahne_i: r.hedef === "sahne" ? Number(r.sahne_i) : null, yildiz: Number(r.yildiz),
  etiketler: Array.isArray(r.etiketler) ? r.etiketler : jsonDizi(r.etiketler), not: r.not_metin ?? r.not ?? null,
});
const jsonDizi = s => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; } catch { return []; } };

// F13-2a: ip_iz (IP öneki izi, ham IP yok) 17. sütun; 0042 uygulanmamışsa (sütun yok) eski 16 sütunlu yazıma düşülür.
const upsertSql = iz => `INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, etiketler, not_metin, kip, gorsel_dil, kod_id, surum,
  yonetim, uygun, day, created_at, updated_at${iz ? ", ip_iz" : ""}) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?${iz ? ",?" : ""})
  ON CONFLICT (user_id, proje_id, hedef, sahne_i) DO UPDATE SET yildiz = excluded.yildiz, etiketler = excluded.etiketler,
  not_metin = excluded.not_metin, kip = excluded.kip, gorsel_dil = excluded.gorsel_dil, kod_id = excluded.kod_id, surum = excluded.surum,
  yonetim = excluded.yonetim, uygun = excluded.uygun, day = excluded.day, updated_at = excluded.updated_at${iz ? ", ip_iz = excluded.ip_iz" : ""}`;
const UPSERT_IZ = upsertSql(true), UPSERT = upsertSql(false);
// Standart plan (yaratıcı bayrağı kapalı hesap) aivideo_gorsel yazmaz: sahiplik yedeği aynı hesabın plan önbelleği (aivideo_sonuc,
// 1 gün), revize sayacı (aivideo_proje, 30 gün) ya da bu projeye daha önce yazdığı puan. Kart yoksa kip "standart" sayılır.
const SAHIP_SQL = `SELECT 1 FROM aivideo_sonuc WHERE user_id = ? AND proje_id = ? AND mod = 'plan'
  UNION ALL SELECT 1 FROM aivideo_proje WHERE user_id = ? AND proje_id = ?
  UNION ALL SELECT 1 FROM aivideo_puan WHERE user_id = ? AND proje_id = ? LIMIT 1`;
const K7_SQL = "SELECT 1 FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND istem_surum IN (?, ?) LIMIT 1";
// sahnenin kodu: çizilmiş kod önce, sonra en yeni (aynı sahne yeniden üretildiyse son hâli)
const KOD_SQL = "SELECT id, istem_surum, kaynak, kutuphane_id FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? ORDER BY durum = 'cizildi' DESC, id DESC LIMIT 1";

// F13-2c: yönetimin kütüphane kodlu sahneye "Beğenmedim"i (yıldız 1) → ozet (tur 'kutuphane') kara = 1, tek UPSERT; "Beğendim" (5) → kara = 0.
// Yalnız yönetim, yalnız hedef kütüphane kodu (aivideo_sahne_kod.kaynak = 'kutuphane'). Kütüphane durumu (onayli/gizli) DEĞİŞMEZ; kod
// yalnız seçim havuzundan çıkar (puan_kutuphane ≥ 2, kol 'o'). aile rapordaki AILE_SQL'in aynısı (istem_surum '-yk' → klip, yoksa kabuk).
// 0042 yoksa sessizce geçer. Silme (yıldız 0) kara'ya dokunmaz; haftalık cron kara'yı son yönetim oyundan yeniden türetir.
async function karaYaz(db, v, k, body, now) {
  const kid = Number(k?.kutuphane_id);
  if (v.hedef !== "sahne" || k?.kaynak !== "kutuphane" || !Number.isSafeInteger(kid) || kid <= 0 || (v.yildiz !== 1 && v.yildiz !== 5)) return;
  const ist = typeof k.istem_surum === "string" ? k.istem_surum : SAHNE_YAR_SURUM;
  const aile = /-yk/i.test(ist) ? "klip" : kabukAd(body?.kabuk) ?? "";
  if (ozetYok(db, now)) return;                       // ONAY 12/4: 0042 eksikliği bu istekte/kısa süre önce görüldü → sorgu yok
  try {
    if (v.yildiz === 1) await db.prepare(KUTUPHANE_KARA_SQL).bind(String(kid), aile, raporHafta(now).hafta, now).run();
    else await db.prepare(KUTUPHANE_KARA_SIL_SQL).bind(now, String(kid)).run();
  } catch (e) { if (!semaEksik(e)) throw e; ozetYokIsaretle(db, now); }
}

export async function puan(c, a) {
  const { env, db, body, origin } = c, uid = a.user.id;
  const g = puanGirdi(body);
  if (g.field) return gecersiz(g.field, origin);
  const v = g.v;
  try {
    const sorgu = [
      db.prepare("SELECT gorsel_dil, kip FROM aivideo_gorsel WHERE user_id = ? AND proje_id = ?").bind(uid, v.proje),
      // standart plan yedeği + şema yoklaması (aivideo_puan geçer: 0041 yoksa sayaçtan önce 503)
      db.prepare(SAHIP_SQL).bind(uid, v.proje, uid, v.proje, uid, v.proje),
    ];
    if (v.hedef === "sahne") sorgu.push(db.prepare(KOD_SQL).bind(uid, v.proje, v.sahne_i));
    // F6: film k7 istemiyle mi üretildi (k7 damgalı kodu var mı); yalnız kabuk 7 bildiren istemcide sorulur
    const k7Sor = kabukAd(body.kabuk) === "k7";
    if (k7Sor) sorgu.push(db.prepare(K7_SQL).bind(uid, v.proje, K7_SAHNE_SURUM, K7_KLIP_SURUM));
    const sonuc = await db.batch(sorgu), [gor, sahip] = sonuc, kod = v.hedef === "sahne" ? sonuc[2] : undefined;
    const satir = gor.results?.[0] || (sahip.results?.length ? { kip: "standart", gorsel_dil: null } : null);
    if (!satir) return fail("not_found", 404, origin);
    const yon = await yonetimMi(c, uid);
    const day = genDay();
    const r = await reserve(db, day, [{ name: "avpu", kind: "avpu", key: await keyOf(env, day, "avpu", uid), inc: 1, max: yon ? SINIRSIZ : AV.PUAN_GUN }]);
    if (!r.ok) return fail("daily_limit", 429, origin, { max: AV.PUAN_GUN });
    if (v.yildiz === 0) {
      await db.prepare("DELETE FROM aivideo_puan WHERE user_id = ? AND proje_id = ? AND hedef = ? AND sahne_i = ?").bind(uid, v.proje, v.hedef, v.sahne_i).run();
      return json({ ok: true, silindi: true }, 200, origin);
    }
    const now = Date.now();
    const kod_id = kod?.results?.[0]?.id ?? null;
    const surum = puanSurum(kod?.results?.[0]?.istem_surum, { kabuk: body.kabuk, kol: await kol(v.proje, await kontrolPay(db)), ...(k7Sor && sonuc.at(-1).results?.length ? { k7: true } : {}) });
    const deger = [uid, v.proje, v.hedef, v.sahne_i, v.yildiz, JSON.stringify(v.etiketler), v.not, satir.kip ?? null,
      satir.gorsel_dil ?? null, kod_id === null ? null : Number(kod_id), surum, yon ? 1 : 0, uygun(a.user, now).uygun ? 1 : 0, day, now, now];
    // 0042 öncesi: ip_iz sütunu yoksa iz'siz UPSERT; eksiklik önbelleğe alınır (ONAY 12/4) → karaYaz ve kısa süre içindeki istekler denemez
    if (ozetYok(db, now)) await db.prepare(UPSERT).bind(...deger).run();
    else {
      try { await db.prepare(UPSERT_IZ).bind(...deger, await ipIz(env, ipNet(c.ip))).run(); }
      catch (e) { if (!/ip_iz/.test(String(e?.message ?? e))) throw e; ozetYokIsaretle(db, now); await db.prepare(UPSERT).bind(...deger).run(); }
    }
    if (yon) await karaYaz(db, v, kod?.results?.[0], body, now);
    return json({ ok: true, puan: puanOut(v) }, 200, origin);
  } catch (e) {
    const r = sema(e, origin);
    if (r) return r;
    throw e;
  }
}

// Bu projedeki kendi puanların (istem, film, sonra sahneler sırayla). Başkasının ya da olmayan proje: boş liste (puan zaten
// sahiplik ister; burada yalnız çağıranın satırları okunur).
export async function puanlar(c, a) {
  const { db, body, origin } = c, uid = a.user.id;
  if (typeof body.proje_id !== "string" || !PROJE_RE.test(body.proje_id)) return gecersiz("proje_id", origin);
  let results;
  try {
    ({ results } = await db.prepare(`SELECT hedef, sahne_i, yildiz, etiketler, not_metin FROM aivideo_puan WHERE user_id = ? AND proje_id = ?
      ORDER BY CASE hedef WHEN 'istem' THEN 0 WHEN 'film' THEN 1 ELSE 2 END, sahne_i`).bind(uid, body.proje_id).all());
  } catch (e) {
    const r = sema(e, origin);
    if (r) return r;
    throw e;
  }
  return json({ ok: true, puanlar: (results || []).map(puanOut) }, 200, origin);
}
