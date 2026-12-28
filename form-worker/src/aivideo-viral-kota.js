// F18-8 Viral / Viral Pro kota + hak (20 Ara 2026). Viral üretim kipleri burada YOK (F18-3/F18-4); bu modül yalnız hakkı sayar,
// düşer, iade eder ve elle tanımlar. vg havuzu, MONTH_KIND ve aivideo_kredi.kalan bundan etkilenmez.
//
// Dahil hak (plans.js viralHak): Pro ayda 1 Viral; Enterprise plan_limits.viral (vars. 2) / viral_pro (vars. 0); basic/demo 0.
//   Sayaç gen_usage day "viral:YYYY-MM" (genDay ayı, Europe/Istanbul; ay dönümünde yeni satır = sıfır):
//   Viral key "u:<id>" kind 'vr', Viral Pro key "p:u:<id>" kind 'vp' (PK (day, key) olduğundan iki tür aynı key'i paylaşamaz).
// Paket (0044 aivideo_bakiye): tekli/5'li Viral, tekli/3'lü Viral Pro; 12 ay geçerli. Süresi dolan satır silinmez, atlanır
//   (son_kullanma ms = kullanılamaz olduğu ilk an). Basic paket alabilir; demo (ve deneme süresi biten) kilitli.
// Düşme sırası: önce dahil hak, sonra son kullanması en yakın paket. Proje başına günlük işaret (avy kalıbı): gen_usage
//   day genDay, key keyOf(salt|gün|avv|uid:tur:proje), kind '<tur>?' (işlemde) → '<tur>d' (dahil) | '<tur>p' (paket, n = paket id).
//   Aynı gün aynı proje ikinci kez düşmez (tekrar:true). İşaret genCleanup ile 2 gün sonra silinir: iade o pencerede mümkündür.
// İade (iadeKontrol kalıbı): işaret tek seferde silinir (DELETE … RETURNING), hak işaretin kaynağına döner; ikinci iade 0.
//   Not: karar #39 (F19) Pro iadesini sunucunun doğruladığı hatayla ve ayda en çok 2 ile sınırlar; o sınır çağıran kipte (F18-3/4).
// Bayrak AIVIDEO_F18.viral (aivideo-posttan.js f18Acik ile aynı anlam): ""=yalnız yönetim, "3,7"=bu kullanıcılar + yönetim, "1"=herkes.
import { keyOf, genDay, noTable, sirayla } from "./generate.js";
import { yonetimMi } from "./aivideo.js";
import { viralHak, VIRAL_PAKET, planOf } from "./plans.js";
// F18-14 satin_al: döngüsel içe aktarma (odeme → odeme-paket → bu modül); bağlar yalnız fonksiyon içinde kullanılır.
import { iyzCfg, ENGEL_EK_SQL, ODEME_PARA } from "./odeme.js";
import { proGorunur } from "./aivideo-pro.js";

export const VIRAL_TUR = Object.freeze(["vr", "vp"]);
const AY_KEY = Object.freeze({ vr: id => "u:" + id, vp: id => "p:u:" + id });
const MS_GUN = 86400e3;

export const viralAyi = (now = Date.now()) => "viral:" + genDay(now).slice(0, 7);

export function viralBayrak(env) {
  try {
    const o = JSON.parse(String(env?.AIVIDEO_F18 ?? "") || "{}");
    const v = o && typeof o === "object" ? o.viral : "";
    return typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
  } catch { return ""; }
}
export async function viralAcik(c, uid) {
  const f = viralBayrak(c.env);
  if (f === "1") return true;
  if (f.split(",").map(x => x.trim()).filter(Boolean).includes(String(uid))) return true;
  return yonetimMi(c, uid);
}

export const kilitli = P => !P || P.plan === "demo" || Boolean(P.trial_ended);

// → { dahil_kalan, paket_kalan, pro_dahil_kalan, pro_paket_kalan } (tablolar yoksa 0)
// Kilitli (demo / deneme bitti) hesapta hakDus hiç düşmez: hepsi 0 + kilitli:true (bakiye satırları durur, plan yükselince görünür).
export async function viralDurum(db, user, P, now = Date.now()) {
  if (kilitli(P)) return { dahil_kalan: 0, paket_kalan: 0, pro_dahil_kalan: 0, pro_paket_kalan: 0, kilitli: true };
  const id = user.id, hak = viralHak(user), ay = viralAyi(now);
  const kul = { vr: 0, vp: 0 }, pak = { vr: 0, vp: 0 };
  // kaux12: iki okuma aynı D1 turunda; tablo yoksa ([]) 0 sayılır, öbür hatada sırada ilk olanın hatası atılır (sirayla)
  const tablosuz = e => { if (!noTable(e)) throw e; return {}; };
  const [{ results: ayR = [] }, { results: pakR = [] }] = await sirayla([
    db.prepare("SELECT key, n FROM gen_usage WHERE day = ? AND key IN (?, ?)").bind(ay, AY_KEY.vr(id), AY_KEY.vp(id)).all().catch(tablosuz),
    db.prepare(`SELECT tur, SUM(kalan) AS k FROM aivideo_bakiye WHERE user_id = ? AND tur IN ('vr', 'vp') AND kalan > 0
      AND son_kullanma > ? GROUP BY tur`).bind(id, now).all().catch(tablosuz),
  ]);
  for (const r of ayR) kul[r.key === AY_KEY.vr(id) ? "vr" : "vp"] = Number(r.n) || 0;
  for (const r of pakR) if (r.tur in pak) pak[r.tur] = Number(r.k) || 0;
  return {
    dahil_kalan: Math.max(0, hak.vr - kul.vr), paket_kalan: pak.vr,
    pro_dahil_kalan: Math.max(0, hak.vp - kul.vp), pro_paket_kalan: pak.vp,
  };
}

// /gen/quota aivideo_kredi.viral: bayrak kapalıyken null (alan yok, yanıt F18 öncesiyle aynı). pro_dahil_kalan yalnız > 0 iken
// (yalnız Enterprise plan_limits.viral_pro verebilir; hiçbir plan Viral Pro içermez).
export async function viralKredi(c, a, now = Date.now()) {
  if (!(await viralAcik(c, a.user.id))) return null;
  // kaux12: durum ve satın alma okuması aynı D1 turunda (salt okuma; durumun hatası sırada önce)
  const [d, sa] = await sirayla([viralDurum(c.db, a.user, a.P, now), satinAl(c, a)]);
  const v = { dahil_kalan: d.dahil_kalan, paket_kalan: d.paket_kalan, pro_paket_kalan: d.pro_paket_kalan };
  if (d.pro_dahil_kalan > 0) v.pro_dahil_kalan = d.pro_dahil_kalan;
  if (d.kilitli) v.kilitli = true;
  if (sa) v.satin_al = sa;
  return v;
}

// F18-14: ödeme açıkken satın alma seçenekleri → { paket: [...], ek: bool, para: [...] } | null (alan yok → istemci iletişim yedeği).
// Sandbox anahtarlarıyla (yalnız ?test=1 akışı) düğme gösterilmez. vp paketleri yalnız Viral Pro kapısı açıkken.
// ek = ek paket plan ref'i var + ana plan basic/pro + açık/ödenmemiş ek abonelik yok (+1 D1 sorgusu, yalnız bayrak açık kullanıcıda).
export async function satinAl(c, a) {
  const cfg = iyzCfg(c.env);
  if (!cfg || cfg.sandbox) return null;
  const paket = ["vr_tekli", "vr_besli"];
  if (await proGorunur(c).catch(() => false)) paket.push("vp_tekli", "vp_uclu");
  let ek = ODEME_PARA.some(p => cfg.para.includes(p) && cfg.ek?.[p]) && ["basic", "pro"].includes(planOf(a.user));
  if (ek) {
    try { ek = !(await c.db.prepare(ENGEL_EK_SQL).bind(a.user.id).first()); }
    catch (e) { if (!noTable(e)) throw e; ek = false; }
  }
  return { paket, ek, para: [...cfg.para] };
}

const isaretKey = (env, day, uid, tur, proje) => keyOf(env, day, "avv", `${uid}:${tur}:${proje}`);

// Hak düş (F18-3/F18-4 çağırır; kip burada yok). a = account() sonucu { user, P }.
// → { ok:true, kaynak:'dahil'|'paket', paket_id?, day } | { ok:true, tekrar:true, kaynak } | { ok:false, hata:'demo_kilit'|'bad_tur'|'islemde'|'hak_yok' }
export async function hakDus(c, a, tur, proje, { now = Date.now() } = {}) {
  if (!VIRAL_TUR.includes(tur)) return { ok: false, hata: "bad_tur" };
  if (kilitli(a.P)) return { ok: false, hata: "demo_kilit" };
  const db = c.db, uid = a.user.id, day = genDay(now), key = await isaretKey(c.env, day, uid, tur, proje);
  const yeni = await db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, 0) ON CONFLICT(day, key) DO NOTHING RETURNING n")
    .bind(day, key, tur + "?").first();
  if (!yeni) {
    const v = await db.prepare("SELECT kind FROM gen_usage WHERE day = ? AND key = ?").bind(day, key).first();
    if (!v || v.kind === tur + "?") return { ok: false, hata: "islemde" };
    return { ok: true, tekrar: true, kaynak: v.kind === tur + "p" ? "paket" : "dahil" };
  }
  const isaretle = (kind, n) => db.prepare("UPDATE gen_usage SET kind = ?, n = ? WHERE day = ? AND key = ?").bind(kind, n, day, key).run();
  const isaretSil = () => db.prepare("DELETE FROM gen_usage WHERE day = ? AND key = ? AND kind IN (?, ?, ?)").bind(day, key, tur + "?", tur + "d", tur + "p").run();
  let dusen = null;  // 'd' | paket id: hata olursa geri alınacak düşüm
  try {
    // 1) dahil hak (tavan 0 iken INSERT yolu koşulsuz yazacağından hiç denenmez)
    const tavan = viralHak(a.user)[tur];
    if (tavan > 0) {
      const r = await db.prepare(`INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, key) DO UPDATE SET n = gen_usage.n + 1
        WHERE gen_usage.n + 1 <= ? RETURNING n`).bind(viralAyi(now), AY_KEY[tur](uid), tur, tavan).first();
      if (r) { dusen = "d"; await isaretle(tur + "d", 1); return { ok: true, kaynak: "dahil", day }; }
    }
    // 2) son kullanması en yakın geçerli paket (süresi dolan atlanır, silinmez)
    let p = null;
    try {
      p = await db.prepare(`UPDATE aivideo_bakiye SET kalan = kalan - 1 WHERE id = (SELECT id FROM aivideo_bakiye WHERE user_id = ? AND tur = ? AND kalan > 0
        AND son_kullanma > ? ORDER BY son_kullanma, id LIMIT 1) AND kalan >= 1 RETURNING id`).bind(uid, tur, now).first();
    } catch (e) { if (!noTable(e)) throw e; }
    if (p) { dusen = p.id; await isaretle(tur + "p", p.id); return { ok: true, kaynak: "paket", paket_id: p.id, day }; }
    await db.prepare("DELETE FROM gen_usage WHERE day = ? AND key = ? AND kind = ?").bind(day, key, tur + "?").run();
    return { ok: false, hata: "hak_yok" };
  } catch (e) {
    // Yarıda kalan işlem: '?' işareti 2 gün "islemde" kilidi bırakmasın, düşülen hak kaybolmasın (en iyi çaba, sonra hata yükselir).
    try { await isaretSil(); } catch {}
    try {
      if (dusen === "d") await db.prepare("UPDATE gen_usage SET n = n - 1 WHERE day = ? AND key = ? AND n >= 1").bind(viralAyi(now), AY_KEY[tur](uid)).run();
      else if (dusen !== null) await db.prepare("UPDATE aivideo_bakiye SET kalan = kalan + 1 WHERE id = ? AND user_id = ? AND kalan < adet").bind(dusen, uid).run();
    } catch {}
    throw e;
  }
}

// İade: day = hakDus'un döndürdüğü gün (vars. bugün). → { iade:true, kaynak } | { iade:false }
export async function hakIade(c, uid, tur, proje, { day = genDay() } = {}) {
  if (!VIRAL_TUR.includes(tur)) return { iade: false };
  const db = c.db, key = await isaretKey(c.env, day, uid, tur, proje);
  const m = await db.prepare("DELETE FROM gen_usage WHERE day = ? AND key = ? AND kind IN (?, ?) RETURNING kind, n").bind(day, key, tur + "d", tur + "p").first();
  if (!m) return { iade: false };
  if (m.kind === tur + "d") {
    await db.prepare("UPDATE gen_usage SET n = n - 1 WHERE day = ? AND key = ? AND n >= 1").bind("viral:" + day.slice(0, 7), AY_KEY[tur](uid)).run();
    return { iade: true, kaynak: "dahil" };
  }
  try {
    await db.prepare("UPDATE aivideo_bakiye SET kalan = kalan + 1 WHERE id = ? AND user_id = ? AND kalan < adet").bind(m.n, uid).run();
  } catch (e) { if (!noTable(e)) throw e; }
  return { iade: true, kaynak: "paket" };
}

// ---- yönetim "Viral hakkı ver" (platform.js POST admin/:id/viral-ver) ----
export const VIRAL_VER_MAX = 100;
export const VIRAL_SK_MAX_AY = 36;
const TARIH_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ayEkle = (y, m, d, k) => {  // takvim ayı ekle; ayın son gününü aşarsa son güne sabitle (31 Oca + 1 → 28/29 Şub)
  const t = new Date(Date.UTC(y, m - 1 + k, 1)), son = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(d, son)));
};
const gunYaz = d => d.toISOString().slice(0, 10);
// YYYY-MM-DD (İstanbul günü, o gün dahil geçerli) → son_kullanma ms (ertesi gün 00:00 +03:00). Geçersiz/geçmiş/çok uzak → null.
export function sonKullanma(deger, now = Date.now()) {
  const bugun = genDay(now), [by, bm, bd] = bugun.split("-").map(Number);
  let gun;
  if (deger === undefined || deger === null || deger === "") gun = gunYaz(ayEkle(by, bm, bd, VIRAL_PAKET.gecerlilik_ay));
  else {
    const m = typeof deger === "string" ? TARIH_RE.exec(deger) : null;
    if (!m) return null;
    const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (gunYaz(t) !== deger) return null;  // 2027-02-30 gibi takvimde olmayan gün
    if (deger < bugun || deger > gunYaz(ayEkle(by, bm, bd, VIRAL_SK_MAX_AY))) return null;
    gun = deger;
  }
  return { gun, ms: Date.parse(gunYaz(new Date(Date.parse(gun + "T00:00:00Z") + MS_GUN)) + "T00:00:00+03:00") };
}
