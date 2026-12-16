// F11b AI Video türev işleri (plan §2–§4): Geliştir (gelistir), Benzerini yap (benzer), Beğen (begen), Beğendiklerim (begeniler).
// Tek uç /gen/aivideo; kapılar (görünürlük 404, oturum 401, gövde 400/413, deneme bitti 403, demo 402) aivideoRoute'ta. Burada ilk
// kapı yaratıcı bayrağıdır (AIVIDEO_YARATICI; kapalıysa dört uç da 404, F10/F11 davranışı değişmez).
//
// Beğen: kredi, Turnstile ve LLM yok. gorsel_dil her zaman sunucu satırından (aivideo_gorsel) gelir; gövdedeki değer okunmaz.
// Kütüphane sıralama sinyali (aivideo_kutuphane_begenen) kod başına TEKİL beğenen hesaptır, sayaç değil: aç-kapa şişirmez.
// Yalnız uygun hesap (ücretli plan ya da ≥ AV.BEGENI_SINYAL_GUN günlük hesap) sinyal yazar; deneme hesabının beğenisi yalnız kendi
// listesine girer. Şema eksikse (0040 uygulanmamış) 503 migration_pending.
import { json, fail, sha, reserve, keyOf, genDay } from "./generate.js";
import { parseUtc } from "./plans.js";
import { AV, PROJE_RE, TARZ, metin } from "./aivideo.js";
import { yaraticiAcik } from "./aivideo-sahne.js";
import { gorselBul, semaEksik } from "./aivideo-gorsel-dil.js";

// Plan §1.4 son imza biçimi (8. alan g:<kart>). aivideo.js IMZA_RE A2'de bu biçime genişler; burada yerel kopya (birebir).
export const IMZA_TAM_RE = /^[kdrgco]{1,40}\|[cfpoiwu]{1,40}\|[koms-]{1,40}\|(sakin|orta|hizli)\|(soru|rakam|sert)\|(cta|hap|sessiz)(\|(-|[a-z]{2,3}(,[a-z]{2,3}){0,2})(\|g:[a-z]{2})?)?$/;
// imzanın kart alanı (yoksa null)
export const imzaKart = s => typeof s === "string" && IMZA_TAM_RE.test(s) ? (/\|g:([a-z]{2})$/.exec(s)?.[1] ?? null) : null;

const UCRETLI = new Set(["basic", "pro", "enterprise"]);
const GUN_MS = 864e5;
// Sinyal uygunluğu (plan §4.4): { ucretli, uygun }. ucretli = plan deneme/ücretsiz değil; uygun = ucretli ya da hesap yaşı ≥ 7 gün.
export function uygun(user, now = Date.now()) {
  const ucretli = UCRETLI.has(user?.plan);
  const t = parseUtc(user?.created_at);
  return { ucretli, uygun: ucretli || (t !== null && now - t >= AV.BEGENI_SINYAL_GUN * GUN_MS) };
}

const BEGENI_SAYFA = 50, KOD_MAX = 6, TEKNIK_MAX = 3, SEKTOR_MAX = 40;
const sema = (e, origin) => semaEksik(e) ? fail("migration_pending", 503, origin) : null;
const jsonDizi = s => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };

const yerTutucu = async (c, a) => (await yaraticiAcik(c, a.user.id)) ? fail("not_implemented", 501, c.origin) : fail("not_found", 404, c.origin);

export async function gelistir(c, a) { return yerTutucu(c, a); }
export async function benzer(c, a) { return yerTutucu(c, a); }

// ---- Beğen (§4.2) ----
// kod satırları: bu kullanıcının bu projede çizilmiş (durum='cizildi') kodları ≤6; kid = kütüphane eşlemesi (§4.4): kaynak
// 'kutuphane' → kutuphane_id, 'llm' → o koddan doğan kütüphane satırı (aday dahil).
const KOD_SQL = `SELECT k.id, k.teknik, COALESCE(k.kutuphane_id, (SELECT l.id FROM aivideo_kutuphane l WHERE l.kaynak_kod_id = k.id ORDER BY l.id LIMIT 1)) kid
  FROM aivideo_sahne_kod k WHERE k.user_id = ? AND k.proje_id = ? AND k.durum = 'cizildi' ORDER BY k.sahne_i, k.id LIMIT ${KOD_MAX}`;
// koşullu ekleme: kullanıcının beğeni sayısı AV.BEGENI_MAX altındaysa (tek deyim; yarışta tavan aşılmaz). created_at kullanıcı
// başına kesin artan (aynı milisaniyedeki iki beğeni sayfa imlecinde kaybolmaz).
const EKLE_SQL = `INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, imza, tarz, teknikler, kod_idler, kutuphane_idler, sektor, baslik, created_at)
  SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, MAX(?, COALESCE((SELECT MAX(created_at) + 1 FROM aivideo_begeni WHERE user_id = ?), 0))
  WHERE (SELECT COUNT(*) FROM aivideo_begeni WHERE user_id = ?) < ? ON CONFLICT(user_id, proje_id) DO NOTHING`;
const SINYAL_SQL = "INSERT OR IGNORE INTO aivideo_kutuphane_begenen (kutuphane_id, user_id, sektor, ucretli, created_at) VALUES (?, ?, ?, ?, ?)";
// kaldırma: o kullanıcının başka bir beğenisi kodu hâlâ referans ediyorsa sinyal kalır
const SINYAL_SIL_SQL = `DELETE FROM aivideo_kutuphane_begenen WHERE kutuphane_id = ? AND user_id = ? AND NOT EXISTS
  (SELECT 1 FROM aivideo_begeni b, json_each(b.kutuphane_idler) j WHERE b.user_id = ? AND j.value = ?)`;

function begenGirdi(b) {
  if (typeof b.proje_id !== "string" || !PROJE_RE.test(b.proje_id)) return { field: "proje_id" };
  if (typeof b.begen !== "boolean") return { field: "begen" };
  if (b.baslik !== undefined && b.baslik !== null && typeof b.baslik !== "string") return { field: "baslik" };
  if (b.imza !== undefined && b.imza !== null && typeof b.imza !== "string") return { field: "imza" };
  if (b.tarz !== undefined && b.tarz !== null && !TARZ.includes(b.tarz)) return { field: "tarz" };
  return { v: { proje: b.proje_id, begen: b.begen, baslik: b.baslik ? metin(b.baslik, 80) || null : null, imza: b.imza || null, tarz: b.tarz || null } };
}

export async function begen(c, a) {
  const { env, db, body, origin } = c, uid = a.user.id;
  if (!(await yaraticiAcik(c, uid))) return fail("not_found", 404, origin);
  const g = begenGirdi(body);
  if (g.field) return fail("bad_input", 400, origin, { field: g.field });
  const v = g.v;
  try {
    return v.begen ? await begenEkle(c, a, v) : await begenSil(c, a, v);
  } catch (e) {
    const r = sema(e, origin);
    if (r) return r;
    throw e;
  }
}

async function gunluk(c, uid) {
  const day = genDay();
  const r = await reserve(c.db, day, [{ name: "avl", kind: "avl", key: await keyOf(c.env, day, "avl", uid), inc: 1, max: AV.BEGENI_MAX }]);
  return r.ok;
}

async function begenEkle(c, a, v) {
  const { db, origin } = c, uid = a.user.id;
  const satir = await db.prepare("SELECT gorsel_dil, imza FROM aivideo_gorsel WHERE user_id = ? AND proje_id = ?").bind(uid, v.proje).first();
  if (!satir) return fail("not_found", 404, origin);
  if (!(await gunluk(c, uid))) return fail("daily_limit", 429, origin);
  const [kodlar, ses] = await db.batch([
    db.prepare(KOD_SQL).bind(uid, v.proje),
    db.prepare("SELECT sector FROM brand_voice WHERE user_id = ?").bind(uid),
  ]);
  const rows = kodlar.results || [];
  const teknikler = [...new Set(rows.map(r => r.teknik).filter(Boolean))].slice(0, TEKNIK_MAX).join(",") || null;
  const kod_idler = rows.map(r => Number(r.id));
  const kutuphane_idler = [...new Set(rows.map(r => r.kid).filter(x => x !== null && x !== undefined).map(Number))];
  const sektor = String(ses.results?.[0]?.sector ?? "").trim().toLowerCase().slice(0, SEKTOR_MAX);
  // gövde imzası yalnız biçimi geçerli ve kart alanı satırdaki kartla aynıysa satırı günceller
  const yeniImza = v.imza && satir.gorsel_dil && imzaKart(v.imza) === satir.gorsel_dil ? v.imza : null;
  const imza = yeniImza || satir.imza || null;
  const now = Date.now();
  const yaz = [];
  if (yeniImza && yeniImza !== satir.imza) yaz.push(db.prepare("UPDATE aivideo_gorsel SET imza = ? WHERE user_id = ? AND proje_id = ?").bind(yeniImza, uid, v.proje));
  yaz.push(db.prepare(EKLE_SQL).bind(uid, v.proje, satir.gorsel_dil ?? null, imza, v.tarz, teknikler, JSON.stringify(kod_idler),
    JSON.stringify(kutuphane_idler), sektor, v.baslik, now, uid, uid, AV.BEGENI_MAX));
  const res = await db.batch(yaz);
  const yeni = Number(res[res.length - 1]?.meta?.changes || 0) > 0;
  if (!yeni) {
    const var_ = await db.prepare("SELECT 1 FROM aivideo_begeni WHERE user_id = ? AND proje_id = ?").bind(uid, v.proje).first();
    if (!var_) return fail("begeni_dolu", 409, origin, { max: AV.BEGENI_MAX });
    return json({ ok: true, begen: true, proje_id: v.proje, yeni: false }, 200, origin);
  }
  const u = uygun(a.user, now);
  if (u.uygun && kutuphane_idler.length)
    await db.batch(kutuphane_idler.map(id => db.prepare(SINYAL_SQL).bind(id, uid, sektor, u.ucretli ? 1 : 0, now)));
  return json({ ok: true, begen: true, proje_id: v.proje, yeni: true }, 200, origin);
}

async function begenSil(c, a, v) {
  const { db, origin } = c, uid = a.user.id;
  if (!(await gunluk(c, uid))) return fail("daily_limit", 429, origin);
  const { results } = await db.prepare("DELETE FROM aivideo_begeni WHERE user_id = ? AND proje_id = ? RETURNING kutuphane_idler").bind(uid, v.proje).all();
  const ids = [...new Set((results || []).flatMap(r => jsonDizi(r.kutuphane_idler)).filter(Number.isSafeInteger))].slice(0, KOD_MAX);
  if (ids.length) await db.batch(ids.map(id => db.prepare(SINYAL_SIL_SQL).bind(id, uid, uid, id)));
  return json({ ok: true, begen: false, proje_id: v.proje }, 200, origin);
}

// ---- Beğendiklerim (§4.2): 50'lik sayfa, created_at DESC; once = önceki sayfanın sonraki imleci ----
export async function begeniler(c, a) {
  const { db, body, origin } = c, uid = a.user.id;
  if (!(await yaraticiAcik(c, uid))) return fail("not_found", 404, origin);
  const once = body.once ?? null;
  if (once !== null && !(Number.isSafeInteger(once) && once > 0)) return fail("bad_input", 400, origin, { field: "once" });
  const en = body.dil === "en";
  let results;
  try {
    ({ results } = await db.prepare(`SELECT proje_id, baslik, gorsel_dil, tarz, teknikler, created_at FROM aivideo_begeni
      WHERE user_id = ? AND created_at < ? ORDER BY created_at DESC, proje_id DESC LIMIT ?`).bind(uid, once ?? Number.MAX_SAFE_INTEGER, BEGENI_SAYFA + 1).all());
  } catch (e) {
    const r = sema(e, origin);
    if (r) return r;
    throw e;
  }
  const rows = (results || []).slice(0, BEGENI_SAYFA);
  const liste = rows.map(r => {
    const k = gorselBul(r.gorsel_dil);
    return {
      proje_id: r.proje_id, baslik: r.baslik ?? null, gorsel_dil: k ? { kod: k.kod, ad: en ? k.ad_en : k.ad_tr } : null,
      tarz: r.tarz ?? null, teknikler: r.teknikler ? String(r.teknikler).split(",") : [], created_at: Number(r.created_at),
    };
  });
  const sonraki = (results || []).length > BEGENI_SAYFA ? liste[liste.length - 1].created_at : null;
  return json({ ok: true, liste, sonraki }, 200, origin);
}

// ---- ortak: çocuk proje kimliği ve türev satırı (§2.2-0) ----
export async function cocukId(tur, parca) { return "t" + (await sha(`${tur}|${parca}`)).slice(0, 31); }

export function turevYaz(db, { uid, proje, ebeveyn, tur, day, sahneler = null, istek_boy = null }) {
  return db.prepare("INSERT OR IGNORE INTO aivideo_turev (user_id, proje_id, ebeveyn_id, tur, day, vg, iade, durum, sahneler, istek_boy, created_at) VALUES (?,?,?,?,?,0,0,'bekliyor',?,?,?)")
    .bind(uid, proje, ebeveyn, tur, day, sahneler ?? null, istek_boy ?? null, Date.now());
}
