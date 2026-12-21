// S fazı izleme: yönetim paneli "Kütüphane kullanımı" (GET /app/admin/kutuphane, yalnız okuma; platform.js costRoute ile yalnız
// yönetici + SMC; tablo yoksa 503 migration_pending). Kaynak: marka_varlik (0050 + 0054 + 0055), gen_usage "vy" günlük yükleme sayacı
// (0014; anahtar kullanıcı kimliğinin özeti, kimin olduğu çıkarılamaz), editor_proje (0052, yoksa null).
// Tek D1 batch'i (5 toplu ifade) + editör için 1 ifade; satır başına iş yok, sonuç en çok 7 + 5 satır (CPU 10 ms kapısı).
// Not: marka_varlik.created_at dizinli değil; toplamlar sitenin tüm satırlarını tarar (K0 kotası kullanıcı başı ≤250 satır).
// Çöp kutusu (0055 silindi_at): toplam, en büyük 5 ve kotaya yakın yalnız canlı dosyaları sayar (çöp kotaya sayılmaz, varlik.js
// KOTA_SQL ile aynı); çöpteki dosyalar ayrı "cop" alanında. Günlük seri yükleme etkinliğidir: çöptekiler de sayılır, kalıcı silinen
// (30 gün sonra temizlik, kalıcı silme) görünmez. Küçük resimler (kucuk) MB'a girmez (kota da saymaz). 0055 yoksa "no such column" → 503.
import { VARLIK_MAX_ADET, VARLIK_MAX_BAYT, VARLIK_GUN } from "./varlik.js";

const GUN_SAYI = 7;
const TOP_N = 5;
export const KUTUPHANE_ESIK = 0.8; // K0 kotasının %80'i "yaklaşan"
const OFFSET = 3 * 3600e3; // Europe/Istanbul (UTC+3, yaz saati yok); generate.js genDay ile aynı gün

const istGun = now => new Date(now + OFFSET).toISOString().slice(0, 10);
const gunEkle = (g, d) => new Date(Date.parse(g + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
// İstanbul gününün başlangıcı, D1 datetime('now') biçiminde UTC ("YYYY-MM-DD HH:MM:SS")
const gunBasUtc = g => new Date(Date.parse(g + "T00:00:00Z") - OFFSET).toISOString().slice(0, 19).replace("T", " ");
const mb = b => Math.round((Number(b) || 0) / 1e5) / 10; // ondalık MB (kota 500_000_000 bayt = 500 MB)
const sayi = v => Number(v) || 0;
const tabloYok = e => /no such table/i.test(String(e && e.message));

export const KUTUPHANE_ESIKLER = Object.freeze({
  adet: Math.ceil(VARLIK_MAX_ADET * KUTUPHANE_ESIK),
  bayt: Math.ceil(VARLIK_MAX_BAYT * KUTUPHANE_ESIK),
  gun: Math.ceil(VARLIK_GUN * KUTUPHANE_ESIK),
});

export async function kutuphaneKullanim(env, site, now = Date.now()) {
  const db = env.DB, E = KUTUPHANE_ESIKLER;
  const bugun = istGun(now), ilk = gunEkle(bugun, -(GUN_SAYI - 1));
  const [top, gun, buyuk, yakin, vy] = await db.batch([
    db.prepare(`SELECT COALESCE(SUM(silindi_at IS NULL), 0) AS adet, COALESCE(SUM(CASE WHEN silindi_at IS NULL THEN boyut END), 0) AS bayt,
      COUNT(DISTINCT CASE WHEN silindi_at IS NULL THEN user_id END) AS hesap,
      COALESCE(SUM(durum = 'yukleniyor'), 0) AS yukleniyor,
      COALESCE(SUM(durum = 'yukleniyor' AND created_at < datetime('now', '-1 hour')), 0) AS yukleniyor_eski,
      COALESCE(SUM(silindi_at IS NOT NULL), 0) AS cop_adet, COALESCE(SUM(CASE WHEN silindi_at IS NOT NULL THEN boyut END), 0) AS cop_bayt
      FROM marka_varlik WHERE site = ?`).bind(site),
    db.prepare(`SELECT date(created_at, '+3 hours') AS gun, COUNT(*) AS adet, COALESCE(SUM(boyut), 0) AS bayt
      FROM marka_varlik WHERE site = ? AND created_at >= ? GROUP BY gun`).bind(site, gunBasUtc(ilk)),
    db.prepare(`SELECT t.user_id, u.email, t.adet, t.bayt FROM (SELECT user_id, COUNT(*) AS adet, COALESCE(SUM(boyut), 0) AS bayt
      FROM marka_varlik WHERE site = ? AND silindi_at IS NULL GROUP BY user_id ORDER BY bayt DESC, user_id LIMIT ${TOP_N}) t
      LEFT JOIN users u ON u.id = t.user_id ORDER BY t.bayt DESC, t.user_id`).bind(site),
    db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(adet >= ?), 0) AS n_adet, COALESCE(SUM(bayt >= ?), 0) AS n_bayt
      FROM (SELECT COUNT(*) AS adet, COALESCE(SUM(boyut), 0) AS bayt FROM marka_varlik WHERE site = ? AND silindi_at IS NULL GROUP BY user_id)
      WHERE adet >= ? OR bayt >= ?`).bind(E.adet, E.bayt, site, E.adet, E.bayt),
    // Sayaç site ayırmaz (anahtar gün + kullanıcı); açılan satır başına +1, yarışı kaybeden geri alınır
    db.prepare(`SELECT COUNT(*) AS hesap, COALESCE(SUM(n), 0) AS n, COALESCE(SUM(n >= ?), 0) AS yakin
      FROM gen_usage WHERE day = ? AND kind = 'vy'`).bind(E.gun, bugun),
  ]);
  const ilkSatir = r => r?.results?.[0] || {};
  const T = ilkSatir(top), Y = ilkSatir(yakin), V = ilkSatir(vy);
  const gunMap = new Map((gun?.results || []).map(r => [r.gun, r]));
  const gunler = [];
  for (let i = 0; i < GUN_SAYI; i++) {
    const g = gunEkle(ilk, i), r = gunMap.get(g);
    gunler.push({ gun: g, adet: sayi(r?.adet), bayt: sayi(r?.bayt), mb: mb(r?.bayt) });
  }
  let editor = null;
  try {
    const e = await db.prepare(`SELECT COUNT(*) AS proje, COUNT(DISTINCT user_id) AS hesap,
      COALESCE(SUM(created_at >= ?), 0) AS son7 FROM editor_proje WHERE site = ?`).bind(gunBasUtc(ilk), site).first();
    editor = { proje: sayi(e?.proje), hesap: sayi(e?.hesap), son7: sayi(e?.son7) };
  } catch (e) { if (!tabloYok(e)) throw e; }
  return {
    gun: bugun, saat_dilimi: "Europe/Istanbul",
    kota: { adet_max: VARLIK_MAX_ADET, bayt_max: VARLIK_MAX_BAYT, mb_max: mb(VARLIK_MAX_BAYT), gun_max: VARLIK_GUN, esik: KUTUPHANE_ESIK },
    toplam: { adet: sayi(T.adet), bayt: sayi(T.bayt), mb: mb(T.bayt), hesap: sayi(T.hesap), yukleniyor: sayi(T.yukleniyor), yukleniyor_eski: sayi(T.yukleniyor_eski) },
    cop: { adet: sayi(T.cop_adet), bayt: sayi(T.cop_bayt), mb: mb(T.cop_bayt) },
    bugun: { ...gunler[GUN_SAYI - 1], sayac: sayi(V.n), sayac_hesap: sayi(V.hesap) },
    gunler,
    en_buyuk: (buyuk?.results || []).map(r => ({ user_id: r.user_id, email: r.email ?? null, adet: sayi(r.adet), bayt: sayi(r.bayt), mb: mb(r.bayt) })),
    kotaya_yakin: { depo: sayi(Y.n), adet: sayi(Y.n_adet), bayt: sayi(Y.n_bayt), gun: sayi(V.yakin) },
    editor,
  };
}
