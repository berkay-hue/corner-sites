// F13-2a AI Video puandan öğrenme: temel veri yardımcıları (isteme etkisi YOK). Plan ~/smc-ai-video/F13-2-PLAN.md §2–3.
// Bu dosya yaprak modüldür: hiçbir proje modülünü içe aktarmaz (aivideo.js TAVAN_SQL'i modül yüklenirken PUAN_BAYRAK_SQL'i okur;
// döngüsel içe aktarımda TDZ olmasın). Saf işlevler + SQL parçaları; D1'e kendisi gitmez.
//
// Bayraklar (llm_ayar, yönetim Maliyet › Ayarlar; varsayılan hepsi 0 = kapalı):
//   puan_kutuphane, puan_ornek, puan_agirlik: 0 kapalı, 1 gölge, 2 yalnız yönetim, 3 herkes · puan_rapor: 0/1 ·
//   puan_kontrol_pay: 0..50 (varsayılan 20) — kontrol kolu (k) payı; kolda bütün F13-2 etkileri kapalıdır.
// Okuma tavanDurum'un TAVAN_SQL sorgusundaki alt sorgularla yapılır (fazladan sorgu yok). Geçersiz/okunamayan değer = kapalı (0);
// kontrol payında geçersiz değer varsayılan 20 (kontrol kolu güvenli taraf).
// Bayrağı okuyan yollar: puan_rapor (2b haftalık cron) · puan_kutuphane (2c kütüphane sıralaması, aşağıda) · puan_kontrol_pay (kol).
//
// Serbest not (not_metin) bu dosyadaki hiçbir SQL'e ve işleve girmez (plan §1.1).

export const PUAN_BAYRAKLARI = ["puan_kutuphane", "puan_ornek", "puan_agirlik", "puan_rapor", "puan_kontrol_pay"];
export const KONTROL_PAY_VARSAYILAN = 20, KONTROL_PAY_MAX = 50;
const UST = { puan_kutuphane: 3, puan_ornek: 3, puan_agirlik: 3, puan_rapor: 1 };

// TAVAN_SQL'e eklenen alt sorgular (llm_ayar PK araması; anahtar sabit, kullanıcı girdisi yok)
export const PUAN_BAYRAK_SQL = PUAN_BAYRAKLARI.map(k => `(SELECT deger FROM llm_ayar WHERE anahtar = '${k}') AS ${k}`).join(", ");

const tamsayi = v => {
  if (v === null || v === undefined || v === "" || typeof v === "boolean") return null;
  const s = String(v).trim();
  return /^-?\d{1,3}$/.test(s) ? Number(s) : null;
};
// r: TAVAN_SQL satırı (ya da {}). Her zaman tam nesne döner; hiçbir değer aralık dışına çıkmaz.
export function puanBayrak(r) {
  const o = {};
  for (const k of Object.keys(UST)) {
    const n = tamsayi(r?.[k]);
    o[k] = n !== null && n >= 0 && n <= UST[k] ? n : 0;
  }
  const p = tamsayi(r?.puan_kontrol_pay);
  o.puan_kontrol_pay = p === null ? KONTROL_PAY_VARSAYILAN : Math.min(KONTROL_PAY_MAX, Math.max(0, p));
  return o;
}
// yönetim AYAR_KURAL (platform.js): yalnız tamsayı (dizgi değil), aralıkta
export const BAYRAK_KURAL = {
  puan_kutuphane: v => Number.isInteger(v) && v >= 0 && v <= 3,
  puan_ornek: v => Number.isInteger(v) && v >= 0 && v <= 3,
  puan_agirlik: v => Number.isInteger(v) && v >= 0 && v <= 3,
  puan_rapor: v => v === 0 || v === 1,
  puan_kontrol_pay: v => Number.isInteger(v) && v >= 0 && v <= KONTROL_PAY_MAX,
};

async function hex256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// IP izi: ağ öneki (platform.js ipNet: IPv4 /24, IPv6 /48) + tuz (env.GEN_SALT; yeni secret yok) + etiket 'puan-ip-iz-v1' →
// SHA-256, ilk 12 hane. Ham IP hiçbir yere yazılmaz; önek çözülemezse ya da tuz yoksa null (puan yine yazılır, eşiğe girmez).
// 92 gün sonra cron NULL yapar (puanOgrenTemizlik).
export const IP_IZ_ETIKET = "puan-ip-iz-v1";
export async function ipIz(env, net) {
  const tuz = env?.GEN_SALT;
  if (typeof net !== "string" || !net || tuz === undefined || tuz === null || tuz === "") return null;
  return (await hex256(`${tuz}|${IP_IZ_ETIKET}|${net}`)).slice(0, 12);
}

// h16: SHA-256'nın ilk 16 hanesi (64 bit) → BigInt. Kol: h16(proje_id) % 100 < pay ? 'k' (kontrol) : 'o' (öğrenme). Deterministik.
export async function h16(s) {
  return BigInt("0x" + (await hex256(String(s))).slice(0, 16));
}
export async function kol(proje, pay = KONTROL_PAY_VARSAYILAN) {
  return (await h16(proje)) % 100n < BigInt(pay) ? "k" : "o";
}

// surum.kabuk: istemcinin bildirdiği sahne kabuğu, beyaz liste (k3 / k5 / k7); başka her şey null (400 değil: puan yine yazılır)
const KABUK = new Map([[3, "k3"], [5, "k5"], [7, "k7"], ["k3", "k3"], ["k5", "k5"], ["k7", "k7"]]);
export const kabukAd = v => KABUK.get(v) ?? null;

// ---- Genişletilmiş uygunluk (plan §2 "Uygun hesap"; hepsi gerekir) ----
// e-posta doğrulanmış · ücretli plan ya da ≥7 günlük hesap (aivideo-turev.js uygun ile aynı) · en az 2 farklı günde AI Video üretimi
// (llm_usage aivideo_* günleri) · hesap kapalı değil (disabled_at) · bu hesaba bağlı IP yasağı yok (ip_bans.user_id) · yönetim değil.
export const UCRETLI_PLAN = ["basic", "pro", "enterprise"], UYGUN_GUN = 7, URETIM_GUN_MIN = 2;
const GUN_MS = 86400000;
const utcMs = s => {
  if (typeof s !== "string" || !s) return null;
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s.replace(" ", "T") : s.replace(" ", "T") + "Z");
  return Number.isFinite(t) ? t : null;
};
// row: { email_verified, plan, created_at, uretim_gun, disabled_at, yasak, yonetim }
export function uygunGenis(row, now = Date.now()) {
  if (!row || Number(row.email_verified) !== 1) return false;
  if (row.disabled_at !== null && row.disabled_at !== undefined) return false;
  if (Number(row.yasak) || Number(row.yonetim)) return false;
  const t = utcMs(row.created_at);
  if (!(UCRETLI_PLAN.includes(row.plan) || (t !== null && now - t >= UYGUN_GUN * GUN_MS))) return false;
  return (Number(row.uretim_gun) || 0) >= URETIM_GUN_MIN;
}
// Aynı kural SQL'de (users takma adı u; 1/0 döner). Saatlik cron toplamaları (2b) bunu WHERE/SELECT içinde kullanır.
export const UYGUN_GENIS_SQL = `(u.email_verified = 1 AND u.disabled_at IS NULL
  AND (u.plan IN (${UCRETLI_PLAN.map(p => `'${p}'`).join(", ")}) OR julianday('now') - julianday(u.created_at) >= ${UYGUN_GUN})
  AND NOT EXISTS (SELECT 1 FROM ip_bans b WHERE b.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_perms pm WHERE pm.user_id = u.id AND pm.perm = 'admin')
  AND (SELECT COUNT(DISTINCT l.day) FROM llm_usage l WHERE l.user_id = u.id AND l.feature LIKE 'aivideo\\_%' ESCAPE '\\') >= ${URETIM_GUN_MIN})`;

// ---- Bağımsız kaynak (plan §2) ----
// Ortak hesap (0028): aynı platform hesabı (platform:external_id) birden çok Corner hesabına bağlıysa o hesaplar tek kaynak.
export const KAYNAK_SOSYAL_SQL = `SELECT user_id, platform || ':' || external_id AS anahtar FROM social_accounts
  WHERE external_id IS NOT NULL AND user_id IN (SELECT value FROM json_each(?))`;
// puanlar: [{ user_id, ip_iz, yonetim }], sosyal: [{ user_id, anahtar }] → Map(user_id → kaynak).
//   Yönetim hesapları (1 ve 6) birlikte tek kaynak 'y'. Yönetim dışı: ip_iz'i boş satırlar sayılmaz; hiç dolu ip_iz'i olmayan hesap
//   Map'te yer almaz (eşiğe girmez). Aynı ip_iz ya da aynı sosyal anahtar paylaşanlar birleşir; kaynak adı 'k' + bileşenin en küçük
//   user_id'si (deterministik). Yönetimle aynı ağdaki müşteri yönetime katılmaz (yönetim ayrı sayılır).
export function kaynakAnahtar(puanlar, sosyal = []) {
  // Birleşim-bul tamsayı düğümlerle (F13-2b CPU: haftalık özet adımı ≤ 8 ms). Düğüm anahtarı: hesap = sayı, iz/sosyal = önekli metin.
  const ata = [], dugum = new Map();
  const no = k => { let i = dugum.get(k); if (i === undefined) { i = ata.length; ata.push(i); dugum.set(k, i); } return i; };
  const bul = x => { let r = x; while (ata[r] !== r) r = ata[r]; while (ata[x] !== r) { const n = ata[x]; ata[x] = r; x = n; } return r; };
  const bag = (a, b) => { const ra = bul(a), rb = bul(b); if (ra !== rb) { if (ra < rb) ata[rb] = ra; else ata[ra] = rb; } };
  const yon = new Set(), musteri = new Map();
  for (const p of puanlar || []) {
    const uid = Number(p.user_id);
    if (!Number.isInteger(uid)) continue;
    if (Number(p.yonetim)) { yon.add(uid); continue; }
    if (typeof p.ip_iz !== "string" || !p.ip_iz) continue;
    let u = musteri.get(uid);
    if (u === undefined) musteri.set(uid, u = no(uid));
    bag(u, no("i:" + p.ip_iz));
  }
  for (const s of sosyal || []) {
    const u = musteri.get(Number(s.user_id));
    if (u !== undefined && !yon.has(Number(s.user_id)) && typeof s.anahtar === "string" && s.anahtar) bag(u, no("s:" + s.anahtar));
  }
  const enKucuk = new Map();
  for (const [uid, u] of musteri) {
    if (yon.has(uid)) continue;
    const r = bul(u), m = enKucuk.get(r);
    if (m === undefined || uid < m) enKucuk.set(r, uid);
  }
  const out = new Map();
  for (const uid of yon) out.set(uid, "y");
  for (const [uid, u] of musteri) if (!yon.has(uid)) out.set(uid, "k" + enKucuk.get(bul(u)));
  return out;
}

// ---- Temizlik (index.js saatlik dal; 3 deyim, D1 bütçesine sayılır) ----
// ip_iz 92 gün sonra NULL · 365 günden eski ve yetim (hesabı silinmiş) aivideo_puan silinir · aivideo_ornek_iz 90 gün.
// Tablo/sütun yoksa (0042 öncesi) çağıran sessizce geçer. Sayılar ms epoch (updated_at/created_at aivideo_puan'da ms).
export const IP_IZ_GUN = 92, PUAN_SAKLA_GUN = 365, ORNEK_IZ_GUN = 90;
export const PUAN_TEMIZLIK = [
  ["UPDATE aivideo_puan SET ip_iz = NULL WHERE ip_iz IS NOT NULL AND updated_at < ?", IP_IZ_GUN],
  ["DELETE FROM aivideo_puan WHERE updated_at < ? OR NOT EXISTS (SELECT 1 FROM users u WHERE u.id = aivideo_puan.user_id)", PUAN_SAKLA_GUN],
  ["DELETE FROM aivideo_ornek_iz WHERE created_at < ?", ORNEK_IZ_GUN],
];
export const puanTemizlikDeyim = (db, now = Date.now()) => PUAN_TEMIZLIK.map(([sql, gun]) => db.prepare(sql).bind(now - gun * GUN_MS));

// ---- F13-2c kütüphane sıralaması (plan §F13-2c) ----
// İstek yolunda toplama YOK: kutuphaneSec yalnız haftalık cron'un yazdığı aivideo_puan_ozet (tur='kutuphane') satırlarını LEFT JOIN ile
// okur (aynı sorgu, fazladan sorgu yok). Bir kodun birden çok aile satırı olabilir → deger başına birleştirilir:
//   ya = MAX(yon_art), ye = MAX(yon_eks) (yönetimin son oyu), oa/oe = onaylı satırların müşteri bağımsız kaynak sayıları, kara = MAX(kara).
// p = 2·ya − 3·ye + oa − oe; çarpan = clamp(1 + 0,15·p; 0,7; 1,3). kara = 1 olan kod yeni sıralamada hiç seçilmez.
// Kip: kol 'o' ve (bayrak 3 ya da bayrak 2 + yönetim) → yeni sıralama uygulanır; aksi hâlde (1 gölge, 2 müşteri, kol 'k') eski uygulanır,
// öteki ayrı tohumla (…|kutuphane-golge) hesaplanır ve fark atamanın `kg` alanına yazılır (fazladan D1 yazımı yok).
export const KUTUPHANE_KATSAYI = 0.15, KUTUPHANE_CARPAN_MIN = 0.7, KUTUPHANE_CARPAN_MAX = 1.3;
const sayi = x => (Number.isFinite(Number(x)) ? Number(x) : 0);
export const kutuphaneP = z => 2 * (sayi(z?.ya) > 0 ? 1 : 0) - 3 * (sayi(z?.ye) > 0 ? 1 : 0) + sayi(z?.oa) - sayi(z?.oe);
export const kutuphaneCarpan = p => Math.min(KUTUPHANE_CARPAN_MAX, Math.max(KUTUPHANE_CARPAN_MIN, 1 + KUTUPHANE_KATSAYI * sayi(p)));
export const kutuphaneKip = (b, k, yon) => (k === "o" && (b === 3 || (b === 2 && !!yon)) ? "yeni" : "eski");
// kutuphaneSec'te `FROM aivideo_kutuphane k` ardına eklenir (alias k); seçilen sütunlar KUTUPHANE_PUAN_SUTUN.
export const KUTUPHANE_PUAN_JOIN = `LEFT JOIN (SELECT deger, MAX(yon_art) AS ya, MAX(yon_eks) AS ye,
  SUM(CASE WHEN onayli = 1 THEN kaynak_art ELSE 0 END) AS oa, SUM(CASE WHEN onayli = 1 THEN kaynak_eks ELSE 0 END) AS oe, MAX(kara) AS kara
  FROM aivideo_puan_ozet WHERE tur = 'kutuphane' GROUP BY deger) z ON z.deger = CAST(k.id AS TEXT)`;
export const KUTUPHANE_PUAN_SUTUN = "z.ya, z.ye, z.oa, z.oe, z.kara";
// Yönetim "Onay bekleyen" listesi (GET admin/sahne?sira=puan): aday kodlar henüz kütüphanede kullanılmadığı için kaynak kodun
// (k.kaynak_kod_id) 'kod' satırı da okunur. Sıralama: kara en sonda, sonra p (iki kaynağın toplamı) azalan, eşitlikte id azalan.
export const KUTUPHANE_YONETIM_JOIN = `${KUTUPHANE_PUAN_JOIN}
  LEFT JOIN (SELECT deger, MAX(yon_art) AS ya, MAX(yon_eks) AS ye,
  SUM(CASE WHEN onayli = 1 THEN kaynak_art ELSE 0 END) AS oa, SUM(CASE WHEN onayli = 1 THEN kaynak_eks ELSE 0 END) AS oe, MAX(kara) AS kara
  FROM aivideo_puan_ozet WHERE tur = 'kod' GROUP BY deger) zk ON zk.deger = CAST(k.kaynak_kod_id AS TEXT)`;
export const KUTUPHANE_YONETIM_SUTUN = `MAX(COALESCE(z.ya, 0), COALESCE(zk.ya, 0)) AS puan_ya, MAX(COALESCE(z.ye, 0), COALESCE(zk.ye, 0)) AS puan_ye,
  COALESCE(z.oa, 0) + COALESCE(zk.oa, 0) AS puan_oa, COALESCE(z.oe, 0) + COALESCE(zk.oe, 0) AS puan_oe,
  MAX(COALESCE(z.kara, 0), COALESCE(zk.kara, 0)) AS puan_kara`;
export const KUTUPHANE_YONETIM_SIRA = "puan_kara ASC, (2 * (puan_ya > 0) - 3 * (puan_ye > 0) + puan_oa - puan_oe) DESC, k.id DESC";
// Yönetim "Beğenmedim" (yıldız 1) kütüphane kodunda: yazma anında tek UPSERT kara = 1 (yalnız yönetim; aynı aile satırı).
// hafta = rapor haftası (raporHafta(now).hafta): cron'un OZET_SIFIRLA'sı (WHERE hafta <> rapor haftası) satırı bir sonraki rapora dek silmez.
// Geri alınabilir: yönetim aynı sahneye "Beğendim" (yıldız 5) verirse KUTUPHANE_KARA_SIL kara = 0 yapar. Kütüphane durumu değişmez.
export const KUTUPHANE_KARA_SQL = `INSERT INTO aivideo_puan_ozet (tur, deger, aile, hafta, updated_at, kara) VALUES ('kutuphane', ?, ?, ?, ?, 1)
  ON CONFLICT (tur, deger, aile) DO UPDATE SET kara = 1, updated_at = excluded.updated_at`;
export const KUTUPHANE_KARA_SIL_SQL = "UPDATE aivideo_puan_ozet SET kara = 0, updated_at = ? WHERE tur = 'kutuphane' AND deger = ? AND kara = 1";
// F13-2c ONAY 12/2 + gölge düzeltmesi: b ≥ 1 sorgusu iki havuzu tek sorguda döndürür. h = eski sorgunun WHERE'i (+ özet JOIN), sırası
// eski ORDER BY. rn_e: eski havuz sırası (rn_e ≤ n = eski LIMIT n, karalar dahil). rn_y: kara olmayanlar içindeki sıra (temiz ve rn_y ≤ n =
// kara elenmiş LIMIT n; karalar havuza ve taze ≥ 10 sayımına girmez). Böylece kip ne olursa olsun eski ve yeni sıralama kendi doğru
// havuzundan hesaplanır: gölgede kg.y karalar LIMIT'i doldurunca null kalmaz, yeni kipte kg.e eskinin kara seçimini de görür.
// Bayrak 0 (kutuphaneSecEski) SQL'i değişmez. Pencere işlevi D1'de (SQLite ≥ 3.25) var; radar/publish/rapor zaten kullanıyor.
export const kutuphaneIkiHavuz = n => `r AS (SELECT h.*, (COALESCE(h.kara, 0) = 0) AS temiz,
        ROW_NUMBER() OVER (ORDER BY son20 ASC, kullanim ASC, id ASC) AS rn_e,
        ROW_NUMBER() OVER (PARTITION BY COALESCE(h.kara, 0) = 0 ORDER BY son20 ASC, kullanim ASC, id ASC) AS rn_y FROM h)
      SELECT * FROM r WHERE rn_e <= ${n} OR (temiz = 1 AND rn_y <= ${n}) ORDER BY son20 ASC, kullanim ASC, id ASC`;
// F13-2c ONAY 12/4: 0042 (aivideo_puan_ozet / aivideo_puan.ip_iz) eksikliği D1 bağlama nesnesi başına kısa süre önbelleğe alınır:
// aynı istekte (ve isolate ömründe OZET_YOK_MS boyunca) 0042'ye bağlı sorgular yeniden denenmez, doğrudan eski yola gidilir.
const OZET_YOK = new WeakMap();
export const OZET_YOK_MS = 60e3;
export const ozetYok = (db, now = Date.now()) => {
  if (!db || typeof db !== "object") return false;
  const t = OZET_YOK.get(db);
  return t !== undefined && now - t >= 0 && now - t < OZET_YOK_MS;
};
export const ozetYokIsaretle = (db, now = Date.now()) => { if (db && typeof db === "object") OZET_YOK.set(db, now); };
