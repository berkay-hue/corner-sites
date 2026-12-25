// F13-2b AI Video haftalık puan özeti + onay eşiği + çarpan + rapor (plan ~/smc-ai-video/F13-2-PLAN.md §2, §4 "F13-2b").
// YALNIZ GÖRÜNÜR RAPOR: bu dosyanın yazdığı tablolar (aivideo_puan_ozet, aivideo_puan_rapor) hiçbir istem, seçim ya da kütüphane
// yolunda okunmaz (2c+ okuyacak, kendi bayraklarıyla). Bayrak puan_rapor = 0 (varsayılan) iken cron hiçbir şey yazmaz.
// Serbest not (aivideo_puan.not_metin) yalnız RAPOR_NOT_SQL ile rapora (yönetim paneli) girer; özet/örnek/aday tablolarına girmez.
//
// Cron (index.js saatlik dal "17 * * * *"): Pazartesi UTC 03–14 saatleri. Her çağrıda yalnız sıradaki eksik adım çalışır
// (adim sütunu kaldığı yeri tutar): 03:17 adım 1 (bağımsız kaynak + çeşitlilik), 04:17 adım 2 (haftalık tekil oylar → ara paket),
// 05:17 adım 3 (özet + çarpanlar), 06:17 adım 4 (örnek havuzu sayıları), 07:17 adım 5 (rapor JSON); 08–14 ertelenen/kaçan adımı
// tamamlar. Adım n en erken UTC saat n+2'de çalışır.
// Ücretsiz plan: her adım ≤ PUAN_RAPOR_D1_MAX D1 ifadesi (kapı sorgusu dahil), toplama SQL'de (GROUP BY, json_each), JS yalnız
// birleştirir; tek adım paketli worker'da soğuk ≤ 5 ms (F13-2b düzeltme: eski adım 1 üçe bölündü). Turun toplam CPU'sunu bağlama çağrısı
// sayısı belirler (cron17: canlıda çağrı başı ≈ 0,5 ms; eski yorumdaki 8 ms tur hedefi tutmuyordu, 25.12 tail 17–32 ms gösterdi).
// index.js kalan D1 bütçesini ve aynı turda ağır iş (senkron/radar/ödeme alt isteği) çalışıp çalışmadığını verir: bütçe
// PUAN_RAPOR_D1_MAX'tan azsa ya da ağır iş çalıştıysa adım o saat ertelenir (0 ifade), sonraki saat dener.
//
// Yaprak modül: yalnız aivideo-puan-ogren.js, aivideo-puan-etiket.js, aivideo-gorsel-dil.js içe aktarılır.
import { puanBayrak, kaynakAnahtar, UYGUN_GENIS_SQL } from "./aivideo-puan-ogren.js";
import { etiketYon } from "./aivideo-puan-etiket.js";
import { GORSEL_DIL } from "./aivideo-gorsel-dil.js";

export const PUAN_RAPOR_D1_MAX = 10;              // bir adımın en çok D1 ifadesi (kapı dahil); index.js hata halinde bunu düşer
export const RAPOR_MAX_BAYT = 16384;              // bitmiş rapor (adim = 5) veri ≤ 16 KB; adım 2 ara paketi (oy) bundan büyük olabilir
export const RAPOR_SAAT_ILK = 3, RAPOR_SAAT_SON = 14;  // Pazartesi UTC (03–07 beş adım, 08–14 erteleme payı)
export const RAPOR_ADIM_SON = 5;                  // son adım: rapor JSON (adim = 5 → tamam)
export const ONAY_GUN = 28, CARPAN_HAFTA = 12, HAFTA_TAVAN = 30, KAYNAK_MIN = 3, KARSI_MAX = 0.25;
export const YONETIM_AGIRLIK = 3, CARPAN_MIN = 0.7, CARPAN_MAX = 1.3, CARPAN_ADIM = 0.2, YUMUSAK = 0.7, N_MIN = 5;
export const CESIT_MIN_ORNEK = 30, CESIT_ENTROPI = 0.85, CESIT_ENTROPI_DUSUS = 0.05, CESIT_FARKLI = 0.9;
export const OZET_MAX = 600, OY_SATIR_MAX = 800, KAYNAK_SATIR_MAX = 800, NOT_MAX = 20, NOT_BOY = 280;
const GUN_MS = 864e5, HAFTA_MS = 7 * GUN_MS, IST_MS = 3 * 3600e3;

// ---- Takvim (İstanbul günü; ISO hafta) ----
export const istGun = (now = Date.now()) => new Date(now + IST_MS).toISOString().slice(0, 10);
export const gunEkle = (g, d) => new Date(Date.parse(g + "T00:00:00Z") + d * GUN_MS).toISOString().slice(0, 10);
const haftaGunu = g => (new Date(g + "T00:00:00Z").getUTCDay() + 6) % 7;  // Pazartesi 0 … Pazar 6
// SQL eşi: date(day, '-3 days', 'weekday 4') (haftanın Perşembesi; ISO yılı ve hafta numarası buradan)
export const persembe = g => gunEkle(g, 3 - haftaGunu(g));
export const PERSEMBE_SQL = d => `date(${d}, '-3 days', 'weekday 4')`;
export function isoHafta(g) {
  const t = persembe(g), yil = t.slice(0, 4);
  const no = Math.floor((Date.parse(t + "T00:00:00Z") - Date.parse(yil + "-01-01T00:00:00Z")) / GUN_MS / 7) + 1;
  return `${yil}-W${String(no).padStart(2, "0")}`;
}
export const HAFTA_RE = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
// Raporlanan hafta: bugünün (İstanbul) haftasından bir önceki, yani biten ISO hafta. bas Pazartesi, son Pazar (İstanbul günleri),
// basMs/sonMs aivideo_gorsel.created_at (ms) için yarı açık aralık [Pazartesi 00:00 İstanbul, sonraki Pazartesi 00:00).
export function raporHafta(now = Date.now()) {
  const bugun = istGun(now), pzt = gunEkle(bugun, -haftaGunu(bugun));
  const bas = gunEkle(pzt, -7), son = gunEkle(pzt, -1);
  const basMs = Date.parse(bas + "T00:00:00Z") - IST_MS;
  return { hafta: isoHafta(bas), bas, son, thu: persembe(bas), basMs, sonMs: basMs + HAFTA_MS };
}
// Cron koşulu: Pazartesi UTC 03..14. Dönen değer o saatte çalışabilecek en büyük adım (0 = çalışma).
export function raporSaat(now = Date.now()) {
  const d = new Date(now), h = d.getUTCHours();
  if (d.getUTCDay() !== 1 || h < RAPOR_SAAT_ILK || h > RAPOR_SAAT_SON) return 0;
  return Math.min(RAPOR_ADIM_SON, h - 2);
}

// ---- Saf hesaplar ----
const kis = (x, a, b) => Math.min(b, Math.max(a, x));
const yuv3 = x => Math.round(x * 1000) / 1000;
// Wilson alt sınırı (z = 1,96): art olumlu, n toplam
export function wilsonAlt(art, n, z = 1.96) {
  if (!(n > 0)) return 0;
  const p = art / n, z2 = z * z;
  return Math.max(0, (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / (1 + z2 / n));
}
// Çarpan: p = (A+2)/(A+E+4) → c_hesap = clamp(0,5+p; 0,7; 1,3) → c = 0,7·eski + 0,3·c_hesap, haftalık değişim ±0,2, sonuç [0,7; 1,3].
// Onaysız birim ya da A+E < 5 → 1 (etkisiz). A/E yönetim ×3 ağırlıklı, son 12 hafta.
export function carpanHesap(A, E, eski = 1, onayli = true) {
  if (!onayli || !(A + E >= N_MIN)) return 1;
  const e = kis(Number.isFinite(Number(eski)) ? Number(eski) : 1, CARPAN_MIN, CARPAN_MAX);
  const p = (A + 2) / (A + E + 4), h = kis(0.5 + p, CARPAN_MIN, CARPAN_MAX);
  return yuv3(kis(kis(YUMUSAK * e + (1 - YUMUSAK) * h, e - CARPAN_ADIM, e + CARPAN_ADIM), CARPAN_MIN, CARPAN_MAX));
}

// Bir birimin onay kararı. oylar: o birim için haftalık tekilleştirilmiş oylar [{src, thu, d (+1/-1), gmin, gmax, son}]
// (src 'y' yönetim, 'kN' müşteri kaynağı). raporThu: raporlanan haftanın Perşembesi.
// sinir: { s4, s12 } önceden hesaplanmış pencere başları (ozetHesapla birim başına tarih hesabı yapmasın diye; CPU)
export const onaySinir = raporThu => ({ s4: gunEkle(raporThu, -7 * (ONAY_GUN / 7 - 1)), s12: gunEkle(raporThu, -7 * (CARPAN_HAFTA - 1)) });
export function onayKarar(oylar, raporThu, sinir = onaySinir(raporThu)) {
  const { s4, s12 } = sinir;
  let yArtSon = 0, yEksSon = 0, yVar = false;
  for (const o of oylar) if (o.src === "y" && o.thu >= s12 && o.thu <= raporThu) {
    yVar = true;
    if (o.d > 0) yArtSon = Math.max(yArtSon, o.son || 1); else yEksSon = Math.max(yEksSon, o.son || 1);
  }
  const yonSon = !yVar ? 0 : (yArtSon > yEksSon ? 1 : -1);
  // Ağırlıklı A/E (12 hafta). Yönetimin son oyu olumsuzsa müşteri olumluları sayılmaz (yönetim reddi geçer).
  let A = 0, E = 0;
  for (const o of oylar) {
    if (o.thu < s12 || o.thu > raporThu) continue;
    const w = o.src === "y" ? YONETIM_AGIRLIK : 1;
    if (o.d > 0) { if (o.src !== "y" && yonSon === -1) continue; A += w; } else E += w;
  }
  // Çoklu yol (28 gün): kaynak başına yön = o kaynağın haftalık oylarının çoğunluğu (eşitlik sayılmaz)
  const kay = new Map();
  for (const o of oylar) {
    if (o.src === "y" || o.thu < s4 || o.thu > raporThu) continue;
    const k = kay.get(o.src) || { t: 0, l: [] };
    k.t += o.d; k.l.push(o); kay.set(o.src, k);
  }
  let kArt = 0, kEks = 0;
  const gun = { 1: [], [-1]: [] };
  for (const k of kay.values()) {
    const d = Math.sign(k.t);
    if (!d) continue;
    if (d > 0) kArt++; else kEks++;
    for (const o of k.l) if (o.d === d) gun[d].push(o.gmin, o.gmax);
  }
  const yayik = d => { const g = gun[d].filter(Boolean); return g.length > 0 && g.some(x => x !== g[0]); };
  const top = kArt + kEks;
  let coklu = 0;
  if (kArt >= KAYNAK_MIN && kEks / top <= KARSI_MAX && yayik(1) && yonSon !== -1) coklu = 1;
  else if (kEks >= KAYNAK_MIN && kArt / top <= KARSI_MAX && yayik(-1)) coklu = -1;
  return { A, E, kArt, kEks, yonSon, yonetim: yVar, coklu, onayli: yVar || coklu !== 0 };
}

// Ham gruplu satırlardan (OZET_OY_SQL) birim → haftalık tekil oylar. Kaynak çoğunluğu: aynı kaynağın birden çok hesabı aynı
// haftada aynı birime oy verdiyse sayılar toplanır, yön çoğunluktur (eşitlik düşer).
const kucuk = (x, y) => (x === null ? y : y === null || y === undefined ? x : x < y ? x : y);
const buyuk = (x, y) => (x === null ? y : y === null || y === undefined ? x : x > y ? x : y);
export function haftalikOylar(satir, kaynak) {
  const birim = new Map();
  for (const r of satir) {
    const src = Number(r.yonetim) ? "y" : kaynak.get(Number(r.user_id));
    if (!src || r.deger === null || r.deger === undefined || r.deger === "") continue;
    const k = `${r.tur}\u0001${r.deger}\u0001${r.aile ?? ""}`;
    let m = birim.get(k);
    if (!m) birim.set(k, m = new Map());
    const ks = `${src}\u0001${r.thu}`;
    const o = m.get(ks) || { src, thu: r.thu, a: 0, e: 0, amin: null, amax: null, emin: null, emax: null, ason: 0, eson: 0 };
    o.a += Number(r.a) || 0; o.e += Number(r.e) || 0;
    o.amin = kucuk(o.amin, r.amin ?? null); o.amax = buyuk(o.amax, r.amax ?? null);
    o.emin = kucuk(o.emin, r.emin ?? null); o.emax = buyuk(o.emax, r.emax ?? null);
    o.ason = Math.max(o.ason, Number(r.ason) || 0); o.eson = Math.max(o.eson, Number(r.eson) || 0);
    m.set(ks, o);
  }
  const out = new Map();
  for (const [k, m] of birim) {
    const l = [];
    for (const o of m.values()) {
      const d = Math.sign(o.a - o.e);
      if (!d) continue;
      l.push({ src: o.src, thu: o.thu, d, gmin: d > 0 ? o.amin : o.emin, gmax: d > 0 ? o.amax : o.emax, son: d > 0 ? o.ason : o.eson });
    }
    if (l.length) out.set(k, l);
  }
  return out;
}

// Çeşitlilik (plan §4 F13-2f kapısı; 2b ölçer ve raporlar): sayim [{w (0..4, 4 = raporlanan hafta), gorsel_dil, n}].
// Ölçüler: farklı kart, en sık kart payı (≤ max(2/N; %15) ve ≤ 1,5/N), normalize entropi H/ln N (≥ 0,85 ve tabanın %5'inden fazla
// düşmez), farklı kart ≥ önceki 4 hafta ortalamasının %90'ı. Keşif payı 2f'ye kadar ölçülmez (null). N = katalog (en az kullanılan).
// Örnek < 30 ise ölçülemez: güvenli taraf, ihlal sayılır (çarpanlar 1). Bozulma → bütün çarpanlar 1, raporda kırmızı uyarı.
export function cesitlilik(sayim, katalogN = GORSEL_DIL.length) {
  const hafta = [0, 1, 2, 3, 4].map(() => new Map());
  for (const r of sayim || []) {
    const w = Number(r.w), n = Number(r.n) || 0;
    if (w >= 0 && w <= 4 && n > 0 && r.gorsel_dil) hafta[w].set(r.gorsel_dil, (hafta[w].get(r.gorsel_dil) || 0) + n);
  }
  const kullanilan = new Set(hafta.flatMap(m => [...m.keys()]));
  const N = Math.max(katalogN, kullanilan.size, 2);
  const olc = m => {
    let t = 0, ust = 0, H = 0;
    for (const n of m.values()) { t += n; ust = Math.max(ust, n); }
    for (const n of m.values()) { const p = n / t; H -= p * Math.log(p); }
    return { toplam: t, farkli: m.size, en_sik_pay: t ? yuv3(ust / t) : 0, entropi: t ? yuv3(H / Math.log(N)) : 0 };
  };
  const bu = olc(hafta[4]);
  const onceki = hafta.slice(0, 4).map(olc).filter(x => x.toplam >= CESIT_MIN_ORNEK);
  const taban = onceki.length ? {
    entropi: yuv3(onceki.reduce((a, x) => a + x.entropi, 0) / onceki.length),
    farkli: yuv3(onceki.reduce((a, x) => a + x.farkli, 0) / onceki.length), hafta: onceki.length,
  } : null;
  const ihlaller = [];
  const payUst = yuv3(Math.min(Math.max(2 / N, 0.15), 1.5 / N));
  if (bu.toplam < CESIT_MIN_ORNEK) ihlaller.push("yetersiz_ornek");
  else {
    if (bu.en_sik_pay > payUst) ihlaller.push("en_sik_pay");
    if (bu.entropi < CESIT_ENTROPI || (taban && bu.entropi < taban.entropi * (1 - CESIT_ENTROPI_DUSUS))) ihlaller.push("entropi");
    if (taban && bu.farkli < taban.farkli * CESIT_FARKLI) ihlaller.push("farkli_kart");
  }
  return { ...bu, N, pay_ust: payUst, taban, kesif_pay: null, ihlaller, ihlal: ihlaller.length > 0 };
}

// Özet satırları (aivideo_puan_ozet). eski: Map(anahtar → {carpan, carpan_eski, hafta}). Aynı hafta yeniden hesaplanırsa (adım
// yarıda kesilip tekrar) eski değer o satırın carpan_eski'sidir: sonuç aynı kalır (idempotent).
// Kara sahne (deger) bazındadır (F13-2c ONAY 12): kutuphane/kod birimlerinde bir deger'in TÜM ailelerindeki en son yönetim oyu
// olumsuzsa (onayKarar ile aynı eşitlik kuralı: art son > eks son değilse) o deger'in bütün satırları kara olur; olumluysa hiçbiri.
// Dönüş: Set(`${tur}\u0001${deger}`).
export function karaDeger(oylar, raporThu, sinir = onaySinir(raporThu)) {
  const m = new Map();
  for (const [k, l] of oylar) {
    const i = k.indexOf("\u0001"), tur = k.slice(0, i);
    if (tur !== "kutuphane" && tur !== "kod") continue;
    const td = k.slice(0, k.indexOf("\u0001", i + 1));
    for (const o of l) if (o.src === "y" && o.thu >= sinir.s12 && o.thu <= raporThu) {
      const z = m.get(td) || { a: 0, e: 0 };
      if (o.d > 0) z.a = Math.max(z.a, o.son || 1); else z.e = Math.max(z.e, o.son || 1);
      m.set(td, z);
    }
  }
  const kara = new Set();
  for (const [td, z] of m) if (!(z.a > z.e)) kara.add(td);
  return kara;
}

export function ozetHesapla({ oylar, raporThu, hafta, eski = new Map(), ihlal = false }) {
  const satir = [], sinir = onaySinir(raporThu), karaS = karaDeger(oylar, raporThu, sinir);
  for (const [k, l] of oylar) {
    const [tur, deger, aile] = k.split("\u0001");
    const r = onayKarar(l, raporThu, sinir);
    if (tur === "kod" && !r.yonetim) continue;          // tek kod birimleri yalnız yönetim oyuyla tutulur (tablo boyu)
    if (!r.A && !r.E && !r.onayli) continue;
    const e = eski.get(k);
    const ce = e ? kis(Number(e.hafta === hafta ? e.carpan_eski : e.carpan) || 1, CARPAN_MIN, CARPAN_MAX) : 1;
    const c = ihlal ? 1 : carpanHesap(r.A, r.E, ce, r.onayli);
    const kara = (tur === "kutuphane" || tur === "kod") && karaS.has(`${tur}\u0001${deger}`) ? 1 : 0;
    satir.push([tur, deger, aile, r.A, r.E, r.kArt, r.kEks, r.yonSon === 1 ? 1 : 0, r.yonSon === -1 ? 1 : 0, c, yuv3(ce), r.onayli ? 1 : 0, kara]);
  }
  satir.sort((a, b) => b[11] - a[11] || (b[3] + b[4]) - (a[3] + a[4]) || (a[0] + a[1] + a[2] < b[0] + b[1] + b[2] ? -1 : 1));
  return satir.slice(0, OZET_MAX);
}

// ---- SQL ----
// Oy filtresi: film/sahne puanı; yönetim ya da (ip_iz dolu VE genişletilmiş uygun hesap). Müşteri hesabı haftada en çok 30 puan
// (ilk yazılanlar; yönetim tavansız). Yön: sahne 5 = +, 1 = −; film 4–5 = +, 1–2 = −, 3 nötr (düşer). İstem puanı birime girmez.
// aile: klip istem sürümü (-yk) → 'klip', yoksa surum.kabuk (k3/k5), o da yoksa ''. not_metin bu sorguda YOKTUR.
const AILE_SQL = `CASE WHEN COALESCE(k.istem_surum, CASE WHEN json_valid(p.surum) THEN json_extract(p.surum, '$.SAHNE_YAR_SURUM') END) LIKE '%-yk%' THEN 'klip'
  ELSE COALESCE(CASE WHEN json_valid(p.surum) THEN json_extract(p.surum, '$.kabuk') END, '') END`;
const UYGUN_CTE = `uygun AS (SELECT u.id FROM users u WHERE u.id IN (SELECT DISTINCT user_id FROM aivideo_puan WHERE day >= ?1 AND day <= ?2
    AND yonetim = 0 AND ip_iz IS NOT NULL) AND ${UYGUN_GENIS_SQL})`;
export const OZET_OY_SQL = `WITH ${UYGUN_CTE},
  p0 AS (SELECT p.user_id, p.proje_id, p.hedef, p.sahne_i, p.yildiz, p.gorsel_dil, p.kod_id, p.surum, p.yonetim, p.day, p.created_at, p.updated_at,
      ${PERSEMBE_SQL("p.day")} thu FROM aivideo_puan p
    WHERE p.day >= ?1 AND p.day <= ?2 AND p.hedef IN ('film', 'sahne')
      AND (p.yonetim = 1 OR (p.ip_iz IS NOT NULL AND p.user_id IN (SELECT id FROM uygun)))),
  p1 AS (SELECT p0.*, ROW_NUMBER() OVER (PARTITION BY user_id, thu ORDER BY created_at, proje_id, hedef, sahne_i) rn FROM p0),
  b AS (SELECT p.user_id, p.yonetim, p.thu, p.day, p.updated_at, p.proje_id, p.hedef, p.sahne_i, p.gorsel_dil, p.kod_id,
      CASE WHEN p.hedef = 'sahne' THEN CASE p.yildiz WHEN 5 THEN 1 WHEN 1 THEN -1 END
        ELSE CASE WHEN p.yildiz >= 4 THEN 1 WHEN p.yildiz <= 2 THEN -1 END END yon,
      k.teknik, k.kaynak, k.kutuphane_id, ${AILE_SQL} aile
    FROM p1 p LEFT JOIN aivideo_sahne_kod k ON p.hedef = 'sahne' AND k.id = p.kod_id
    WHERE p.yonetim = 1 OR p.rn <= ${HAFTA_TAVAN}),
  bir AS (
    SELECT 'kart' tur, gorsel_dil deger, aile, user_id, yonetim, thu, day, updated_at, yon FROM b WHERE gorsel_dil IS NOT NULL
    UNION ALL SELECT 'teknik', teknik, aile, user_id, yonetim, thu, day, updated_at, yon FROM b WHERE hedef = 'sahne' AND teknik IS NOT NULL
    UNION ALL SELECT 'kutuphane', CAST(kutuphane_id AS TEXT), aile, user_id, yonetim, thu, day, updated_at, yon FROM b
      WHERE kaynak = 'kutuphane' AND kutuphane_id IS NOT NULL
    UNION ALL SELECT 'kod', CAST(kod_id AS TEXT), aile, user_id, yonetim, thu, day, updated_at, yon FROM b WHERE hedef = 'sahne' AND kod_id IS NOT NULL
    UNION ALL SELECT 'sekil_aile', json_extract(s.value, '$.sa'), b.aile, b.user_id, b.yonetim, b.thu, b.day, b.updated_at, b.yon
      FROM b JOIN aivideo_yaratici y ON y.user_id = b.user_id AND y.proje_id = b.proje_id AND json_valid(y.atama)
        AND y.day = (SELECT MAX(y2.day) FROM aivideo_yaratici y2 WHERE y2.user_id = b.user_id AND y2.proje_id = b.proje_id)
      JOIN json_each(y.atama, '$.s') s ON json_extract(s.value, '$.sahne_i') = b.sahne_i
      WHERE b.hedef = 'sahne' AND json_extract(s.value, '$.sa') IS NOT NULL)
  SELECT tur, deger, aile, user_id, MAX(yonetim) yonetim, thu, SUM(yon = 1) a, SUM(yon = -1) e,
    MIN(CASE WHEN yon = 1 THEN day END) amin, MAX(CASE WHEN yon = 1 THEN day END) amax,
    MIN(CASE WHEN yon = -1 THEN day END) emin, MAX(CASE WHEN yon = -1 THEN day END) emax,
    MAX(CASE WHEN yon = 1 THEN updated_at END) ason, MAX(CASE WHEN yon = -1 THEN updated_at END) eson
  FROM bir WHERE yon IS NOT NULL AND deger IS NOT NULL GROUP BY tur, deger, aile, user_id, thu
  ORDER BY thu DESC, tur, deger LIMIT ${OY_SATIR_MAX}`;
// Bağımsız kaynak girdileri (kaynakAnahtar): dönemde puan veren yönetim ve iz'li müşteri hesapları + ortak hesap anahtarları
export const OZET_KAYNAK_SQL = `SELECT DISTINCT user_id, ip_iz, yonetim FROM aivideo_puan
  WHERE day >= ?1 AND day <= ?2 AND hedef IN ('film', 'sahne') AND (yonetim = 1 OR ip_iz IS NOT NULL)
  ORDER BY yonetim DESC, user_id LIMIT ${KAYNAK_SATIR_MAX}`;
export const OZET_SOSYAL_SQL = `SELECT user_id, platform || ':' || external_id AS anahtar FROM social_accounts
  WHERE external_id IS NOT NULL AND user_id IN (SELECT DISTINCT user_id FROM aivideo_puan WHERE day >= ?1 AND day <= ?2
    AND yonetim = 0 AND ip_iz IS NOT NULL) ORDER BY user_id LIMIT ${KAYNAK_SATIR_MAX}`;
// Yalnız 1'den farklı çarpanlar okunur (ikisi de 1 ise önceki değer zaten 1); CPU için satır sınırı
export const OZET_ESKI_SQL = `SELECT tur, deger, aile, carpan, carpan_eski, hafta FROM aivideo_puan_ozet
  WHERE carpan <> 1 OR carpan_eski <> 1 ORDER BY updated_at DESC LIMIT ${OZET_MAX}`;
// Kart kullanım sayıları, 5 hafta (w 4 = raporlanan hafta); hafta sınırı Pazartesi 00:00 İstanbul
export const CESIT_SQL = `SELECT CAST((created_at - ?1) / ${HAFTA_MS} AS INTEGER) w, gorsel_dil, COUNT(*) n FROM aivideo_gorsel
  WHERE created_at >= ?1 AND created_at < ?2 AND gorsel_dil IS NOT NULL GROUP BY w, gorsel_dil`;
// Tek deyimlik toplu yazım (satır başına ifade yok: D1 bütçesi)
export const OZET_YAZ_SQL = `INSERT INTO aivideo_puan_ozet (tur, deger, aile, art, eks, kaynak_art, kaynak_eks, yon_art, yon_eks, carpan, carpan_eski,
    onayli, kara, hafta, updated_at)
  SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'),
    json_extract(value, '$[4]'), json_extract(value, '$[5]'), json_extract(value, '$[6]'), json_extract(value, '$[7]'),
    json_extract(value, '$[8]'), json_extract(value, '$[9]'), json_extract(value, '$[10]'), json_extract(value, '$[11]'),
    json_extract(value, '$[12]'), ?2, ?3 FROM json_each(?1) WHERE true
  ON CONFLICT (tur, deger, aile) DO UPDATE SET art = excluded.art, eks = excluded.eks, kaynak_art = excluded.kaynak_art,
    kaynak_eks = excluded.kaynak_eks, yon_art = excluded.yon_art, yon_eks = excluded.yon_eks, carpan = excluded.carpan,
    carpan_eski = excluded.carpan_eski, onayli = excluded.onayli, kara = excluded.kara, hafta = excluded.hafta, updated_at = excluded.updated_at`;
// Bu hafta oy almayan eski satırlar etkisizleşir (çarpan 1; önceki çarpan carpan_eski'de kalır)
export const OZET_SIFIRLA_SQL = `UPDATE aivideo_puan_ozet SET carpan_eski = carpan, carpan = 1, onayli = 0, kara = 0, art = 0, eks = 0, kaynak_art = 0,
  kaynak_eks = 0, yon_art = 0, yon_eks = 0, hafta = ?1, updated_at = ?2 WHERE hafta <> ?1`;
export const RAPOR_YAZ_SQL = `INSERT INTO aivideo_puan_rapor (hafta, veri, adim, created_at) VALUES (?1, ?2, ?3, ?4)
  ON CONFLICT (hafta) DO UPDATE SET veri = excluded.veri, adim = excluded.adim`;
export const KAPI_SQL = `SELECT (SELECT deger FROM llm_ayar WHERE anahtar = 'puan_rapor') AS puan_rapor,
  (SELECT adim FROM aivideo_puan_rapor WHERE hafta = ?1) AS adim, (SELECT veri FROM aivideo_puan_rapor WHERE hafta = ?1) AS veri`;
// Adım 4: örnek havuzu ve örnek izi sayıları (havuz yenileme 2d ile gelir; 2b yalnız sayar)
export const ORNEK_SAY_SQL = `SELECT
  (SELECT COUNT(*) FROM aivideo_puan_ornek WHERE durum = 'aktif') aktif, (SELECT COUNT(*) FROM aivideo_puan_ornek WHERE durum = 'gizli') gizli,
  (SELECT COUNT(*) FROM aivideo_puan_ornek WHERE eklendi >= ?1 AND eklendi < ?2) eklenen,
  (SELECT COALESCE(SUM(kullanim), 0) FROM aivideo_puan_ornek) kullanim, (SELECT MAX(boyut) FROM aivideo_puan_ornek) boyut_max,
  (SELECT COUNT(*) FROM aivideo_ornek_iz WHERE created_at >= ?1 AND created_at < ?2) iz,
  (SELECT COUNT(*) FROM aivideo_ornek_iz WHERE created_at >= ?1 AND created_at < ?2 AND jaccard >= 0.8) kopya`;
// Adım 5 okumaları (raporlanan hafta: ?1 bas, ?2 son İstanbul günü; özet ve aday sorgularında ?1 hafta etiketi)
const SURUM_SQL = `CASE WHEN NOT json_valid(surum) THEN NULL WHEN hedef = 'sahne' THEN json_extract(surum, '$.SAHNE_YAR_SURUM')
  WHEN hedef = 'film' THEN CASE WHEN kip = 'yaratici' THEN json_extract(surum, '$.YAR_SURUM') ELSE json_extract(surum, '$.ISTEM_SURUM') END
  ELSE json_extract(surum, '$.ISTEM_FIKIR_SURUM') END`;
export const RAPOR_HESAP_SQL = `SELECT COALESCE(SUM(y = 1), 0) yonetim, COALESCE(SUM(y = 0 AND g = 1), 0) uygun, COALESCE(SUM(y = 0 AND g = 0), 0) diger
  FROM (SELECT p.user_id, MAX(p.yonetim) y, COALESCE((SELECT ${UYGUN_GENIS_SQL} FROM users u WHERE u.id = p.user_id), 0) g
    FROM aivideo_puan p WHERE p.day >= ?1 AND p.day <= ?2 GROUP BY p.user_id)`;
export const RAPOR_KOL_SQL = `SELECT COALESCE(CASE WHEN json_valid(surum) THEN json_extract(surum, '$.kol') END, '-') kol, hedef, ${SURUM_SQL} srm,
  CASE WHEN json_valid(surum) AND json_extract(surum, '$.SAHNE_YAR_SURUM') LIKE '%-yk%' THEN 'klip'
    ELSE COALESCE(CASE WHEN json_valid(surum) THEN json_extract(surum, '$.kabuk') END, '') END aile,
  COUNT(*) n, SUM(CASE WHEN hedef = 'sahne' THEN yildiz = 5 ELSE yildiz >= 4 END) art,
  SUM(CASE WHEN hedef = 'sahne' THEN yildiz = 1 ELSE yildiz <= 2 END) eks, AVG(yildiz) ort
  FROM aivideo_puan WHERE day >= ?1 AND day <= ?2 GROUP BY kol, hedef, srm, aile ORDER BY kol, hedef, n DESC LIMIT 60`;
export const RAPOR_OZET_SQL = `SELECT tur, deger, aile, art, eks, kaynak_art, kaynak_eks, yon_art, yon_eks, carpan, carpan_eski, onayli, kara
  FROM (SELECT o.*, ROW_NUMBER() OVER (PARTITION BY tur ORDER BY onayli DESC, art + eks DESC, deger) rn FROM aivideo_puan_ozet o WHERE hafta = ?1)
  WHERE rn <= 15 ORDER BY tur, rn`;
export const RAPOR_ETIKET_SQL = `SELECT j.value kod, SUM(p.day >= ?1) bu, SUM(p.day < ?1) onceki
  FROM aivideo_puan p, json_each(CASE WHEN json_valid(p.etiketler) THEN p.etiketler ELSE '[]' END) j
  WHERE p.day >= date(?1, '-7 days') AND p.day <= ?2 GROUP BY j.value`;
export const RAPOR_LLM_SQL = `SELECT feature, SUM(n) n, SUM(n_fail) n_fail FROM llm_usage
  WHERE day >= ?1 AND day <= ?2 AND feature LIKE 'aivideo\\_%' ESCAPE '\\' GROUP BY feature ORDER BY feature LIMIT 20`;
export const RAPOR_TUREV_SQL = "SELECT tur, durum, COUNT(*) n FROM aivideo_turev WHERE day >= ?1 AND day <= ?2 GROUP BY tur, durum";
export const RAPOR_ADAY_SQL = "SELECT id, etiket, yon, hedef, aile, durum FROM aivideo_kural_aday WHERE hafta = ?1 ORDER BY id LIMIT 20";
// Serbest notlar: YALNIZ bu sorgu not_metin okur; rapor JSON'u yalnız yönetim panelinde gösterilir, hiçbir isteme girmez.
export const RAPOR_NOT_SQL = `SELECT hedef, yildiz, yonetim, day, substr(not_metin, 1, ${NOT_BOY}) not_metin FROM aivideo_puan
  WHERE day >= ?1 AND day <= ?2 AND not_metin IS NOT NULL AND not_metin <> '' ORDER BY updated_at DESC LIMIT ${NOT_MAX}`;
// [sql, hafta etiketiyle mi bağlanır]
const RAPOR_OKU = [[RAPOR_HESAP_SQL], [RAPOR_KOL_SQL], [RAPOR_OZET_SQL, 1], [RAPOR_ETIKET_SQL], [RAPOR_LLM_SQL], [RAPOR_TUREV_SQL], [RAPOR_ADAY_SQL, 1], [RAPOR_NOT_SQL]];

// ---- Rapor JSON ----
const bayt = s => new TextEncoder().encode(s).length;
const ort2 = x => (x == null ? null : Math.round(Number(x) * 100) / 100);
const parse = s => { try { const o = JSON.parse(s || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } };
// rapor ≤ 16 KB: sığmazsa listeler sondan kırpılır (önce notlar, sonra kırılım ve birim tabloları); kirpildi = true
export function raporSigdir(r, max = RAPOR_MAX_BAYT) {
  let s = JSON.stringify(r);
  const listeler = [["notlar"], ["kol"], ["birim", "kod"], ["birim", "kutuphane"], ["birim", "sekil_aile"], ["birim", "teknik"], ["birim", "kart"], ["etiket", "eksi"], ["etiket", "arti"], ["aday"], ["llm"]];
  for (const yol of listeler) {
    while (bayt(s) > max) {
      const l = yol.reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), r);
      if (!Array.isArray(l) || !l.length) break;
      l.pop(); r.kirpildi = true; s = JSON.stringify(r);
    }
  }
  if (bayt(s) > max) { r = { hafta: r.hafta, bas: r.bas, son: r.son, kirpildi: true, hata: "rapor_buyuk" }; s = JSON.stringify(r); }
  return s;
}
export function raporKur({ zaman, ara, hesap, kol, ozet, etiket, llm, turev, aday, notlar }) {
  const birim = {};
  for (const r of ozet || []) {
    const n = (Number(r.art) || 0) + (Number(r.eks) || 0);
    (birim[r.tur] ||= []).push({ deger: r.deger, aile: r.aile || "", n, oran: n ? yuv3(r.art / n) : null, wilson: yuv3(wilsonAlt(Number(r.art) || 0, n)),
      kaynak_art: r.kaynak_art, kaynak_eks: r.kaynak_eks, yon: r.yon_art ? 1 : r.yon_eks ? -1 : 0, eski: r.carpan_eski, yeni: r.carpan,
      onayli: r.onayli ? 1 : 0, kara: r.kara ? 1 : 0 });
  }
  const et = (etiket || []).map(r => ({ kod: r.kod, yon: etiketYon(r.kod), bu: Number(r.bu) || 0, onceki: Number(r.onceki) || 0 }))
    .map(r => ({ ...r, degisim: r.bu - r.onceki }));
  const ilk5 = y => et.filter(r => r.yon === y && r.bu > 0).sort((a, b) => b.bu - a.bu || (a.kod < b.kod ? -1 : 1)).slice(0, 5);
  const L = (llm || []).map(r => ({ feature: r.feature, n: Number(r.n) || 0, n_fail: Number(r.n_fail) || 0 }));
  const lt = L.reduce((a, r) => ({ n: a.n + r.n, f: a.f + r.n_fail }), { n: 0, f: 0 });
  const h = hesap?.[0] || {};
  return {
    hafta: zaman.hafta, bas: zaman.bas, son: zaman.son, surum: "f13-2b-1",
    hesap: { yonetim: Number(h.yonetim) || 0, uygun: Number(h.uygun) || 0, diger: Number(h.diger) || 0 },
    kol: (kol || []).map(r => ({ kol: r.kol, hedef: r.hedef, surum: r.srm || null, aile: r.aile || "", n: r.n, art: r.art, eks: r.eks, ort: ort2(r.ort),
      oran: r.hedef === "sahne" && r.n ? yuv3(r.art / r.n) : null })),
    ozet: ara?.ozet || null, cesitlilik: ara?.cesitlilik || null, ornek: ara?.ornek || null,
    birim,
    etiket: { eksi: ilk5("eksi"), arti: ilk5("arti") },
    hata: { cagri: lt.n, hata: lt.f, oran: lt.n ? yuv3(lt.f / lt.n) : 0 }, llm: L,
    gelistir: (turev || []).map(r => ({ tur: r.tur, durum: r.durum, n: r.n })),
    aday: (aday || []).map(r => ({ id: r.id, etiket: r.etiket, yon: r.yon, hedef: r.hedef, aile: r.aile, durum: r.durum })),
    notlar: (notlar || []).map(r => ({ hedef: r.hedef, yildiz: r.yildiz, yonetim: r.yonetim ? 1 : 0, day: r.day, not: String(r.not_metin ?? "").slice(0, NOT_BOY) })),
  };
}

// ---- Cron ----
// Adım 1 → 2 ara kaydı: kaynak Map'i düz dizi [uid, temsil, …] (temsil 0 = yönetim 'y', yoksa 'k' + temsil uid). Bozuksa null.
export function kaynakPaketle(m) {
  const a = [];
  for (const [u, k] of m) a.push(u, k === "y" ? 0 : Number(k.slice(1)));
  return a;
}
export function kaynakAc(a) {
  if (!Array.isArray(a) || a.length % 2) return null;
  const m = new Map();
  for (let i = 0; i < a.length; i += 2) {
    const u = a[i], k = a[i + 1];
    if (!Number.isInteger(u) || !Number.isInteger(k) || k < 0) return null;
    m.set(u, k === 0 ? "y" : "k" + k);
  }
  return m;
}
// Adım 2 → 3 ara kaydı: haftalikOylar çıktısı (birim → [{src, thu, d, gmin, gmax, son}]) sıkıştırılmış biçimde.
// { t: [thu günleri], g: [oy günleri], b: [[birim anahtarı, s, ti, d, gi_min, gi_max, son, …], …] }; s 0 = yönetim ('y'), yoksa
// kaynak uid ('k' + s); ti/gi t/g dizinleri (gi -1 = yok); son yalnız yönetim oyunda kullanılır (müşteride 0). Bozuksa null.
export function oyPaketle(oylar) {
  const t = [], ti = new Map(), g = [], gi = new Map(), b = [];
  const dz = (l, m, x) => { if (x === null || x === undefined || x === "") return -1; let i = m.get(x); if (i === undefined) { i = l.length; l.push(x); m.set(x, i); } return i; };
  for (const [k, l] of oylar) {
    const a = [k];
    for (const o of l) a.push(o.src === "y" ? 0 : Number(o.src.slice(1)), dz(t, ti, o.thu), o.d, dz(g, gi, o.gmin), dz(g, gi, o.gmax), o.src === "y" ? Number(o.son) || 0 : 0);
    b.push(a);
  }
  return { t, g, b };
}
export function oyAc(p) {
  if (!p || typeof p !== "object" || !Array.isArray(p.t) || !Array.isArray(p.g) || !Array.isArray(p.b)) return null;
  const { t, g } = p;
  for (const x of t) if (typeof x !== "string") return null;
  for (const x of g) if (typeof x !== "string") return null;
  const tsay = t.length, gsay = g.length, out = new Map();
  const tam = (x, ust) => Number.isInteger(x) && x >= -1 && x < ust;
  for (const a of p.b) {
    if (!Array.isArray(a) || typeof a[0] !== "string" || a.length < 7 || (a.length - 1) % 6) return null;
    const l = [];
    for (let i = 1; i < a.length; i += 6) {
      const s = a[i], ix = a[i + 1], d = a[i + 2], g1 = a[i + 3], g2 = a[i + 4], son = a[i + 5];
      if (!Number.isInteger(s) || s < 0 || !tam(ix, tsay) || ix < 0 || (d !== 1 && d !== -1) || !tam(g1, gsay) || !tam(g2, gsay)
        || !Number.isFinite(son)) return null;
      l.push({ src: s === 0 ? "y" : "k" + s, thu: t[ix], d, gmin: g1 < 0 ? null : g[g1], gmax: g2 < 0 ? null : g[g2], son });
    }
    out.set(a[0], l);
  }
  return out;
}

// env.DB, now (ms), { d1: index.js'in bu tura kalan D1 bütçesi, agir: aynı turda senkron/radar/ödeme alt isteği çalıştı mı }
//   → { d1: harcanan ifade sayısı, adim: çalışan adım ya da null, ertele?: 'agir' | 'butce', hata? }.
// Pencere dışında 0 ifade. Pencere içinde bütçe < PUAN_RAPOR_D1_MAX ya da agir ise kapı sorgusu bile atılmaz (0 ifade, ertele).
// Hiç atmaz (hata dönüşte); tablo/sütun yoksa sessiz. d1 hiçbir yolda verilen bütçeyi aşmaz (her adım ≤ PUAN_RAPOR_D1_MAX).
export async function puanRaporTick(env, now = Date.now(), { d1: butce = PUAN_RAPOR_D1_MAX, agir = false } = {}) {
  const enCok = raporSaat(now);
  if (!enCok || !env?.DB) return { d1: 0, adim: null };
  if (agir) return { d1: 0, adim: null, ertele: "agir" };
  if (!(butce >= PUAN_RAPOR_D1_MAX)) return { d1: 0, adim: null, ertele: "butce" };
  const db = env.DB, z = raporHafta(now);
  let d1 = 0;
  try {
    d1++;
    const kapi = await db.prepare(KAPI_SQL).bind(z.hafta).first();
    if (puanBayrak(kapi || {}).puan_rapor !== 1) return { d1, adim: null };
    let adim = (Number(kapi?.adim) || 0) + 1;
    if (adim > RAPOR_ADIM_SON || adim > enCok) return { d1, adim: null };
    const ara = parse(kapi?.veri);
    const bas12 = gunEkle(z.bas, -7 * (CARPAN_HAFTA - 1));
    // Adım 2'nin girdisi (adım 1 kaydı: kaynak) ya da adım 3'ün girdisi (adım 2 kaydı: oy paketi) bozuk/eksikse adım 1 yeniden
    // çalışır (aynı hafta, idempotent; adım 2 kaydı kaynak dizisini taşımaz)
    const kaynak = adim === 2 ? kaynakAc(ara.kaynak) : null;
    const oylar = adim === 3 ? oyAc(ara.oy) : null;
    if ((adim === 2 && !kaynak) || (adim === 3 && !oylar)) adim = 1;
    if (adim === 1) {
      // Bağımsız kaynak (birleşim-bul) + çeşitlilik ölçüsü; oy toplama adım 2'de, özet adım 3'te (CPU bölmesi)
      const oku = [db.prepare(OZET_KAYNAK_SQL).bind(bas12, z.son), db.prepare(OZET_SOSYAL_SQL).bind(bas12, z.son),
        db.prepare(CESIT_SQL).bind(z.basMs - 4 * HAFTA_MS, z.sonMs)];
      d1 += oku.length;
      const [kay, sos, ces] = (await db.batch(oku)).map(r => r?.results || []);
      const km = kaynakAnahtar(kay, sos);
      const veri = { hafta: z.hafta, kaynak: kaynakPaketle(km), kaynak_n: new Set(km.values()).size,
        kaynak_kesik: kay.length >= KAYNAK_SATIR_MAX || sos.length >= KAYNAK_SATIR_MAX, cesitlilik: cesitlilik(ces) };
      d1++;
      await db.prepare(RAPOR_YAZ_SQL).bind(z.hafta, JSON.stringify(veri), 1, now).run();
    } else if (adim === 2) {
      // Ham gruplu oy satırları → birim başına haftalık tekil oylar (kaynak çoğunluğu); ara paket olarak saklanır
      d1++;
      const oy = (await db.prepare(OZET_OY_SQL).bind(bas12, z.son).all())?.results || [];
      const veri = { hafta: z.hafta, oy: oyPaketle(haftalikOylar(oy, kaynak)), oy_satir: oy.length, oy_kesik: oy.length >= OY_SATIR_MAX,
        kaynak_n: Number(ara.kaynak_n) || 0, kaynak_kesik: !!ara.kaynak_kesik, cesitlilik: ara.cesitlilik ?? null };
      d1++;
      await db.prepare(RAPOR_YAZ_SQL).bind(z.hafta, JSON.stringify(veri), 2, now).run();
    } else if (adim === 3) {
      d1++;
      const esk = (await db.prepare(OZET_ESKI_SQL).all())?.results || [];
      const eski = new Map(esk.map(r => [`${r.tur}\u0001${r.deger}\u0001${r.aile ?? ""}`, r]));
      const cs = ara.cesitlilik && typeof ara.cesitlilik === "object" ? ara.cesitlilik : null;
      // Çeşitlilik ölçüsü yoksa güvenli taraf: ihlal (bütün çarpanlar 1)
      const satir = ozetHesapla({ oylar, raporThu: z.thu, hafta: z.hafta, eski, ihlal: cs ? cs.ihlal !== false : true });
      const veri = { hafta: z.hafta, ozet: { birim: satir.length, onayli: satir.filter(s => s[11]).length, kara: satir.filter(s => s[12]).length,
        oy_satir: Number(ara.oy_satir) || 0, oy_kesik: !!ara.oy_kesik, kaynak_kesik: !!ara.kaynak_kesik, kaynak: Number(ara.kaynak_n) || 0 }, cesitlilik: cs };
      const yaz = [db.prepare(OZET_YAZ_SQL).bind(JSON.stringify(satir), z.hafta, now), db.prepare(OZET_SIFIRLA_SQL).bind(z.hafta, now),
        db.prepare(RAPOR_YAZ_SQL).bind(z.hafta, JSON.stringify(veri), 3, now)];
      d1 += yaz.length;
      await db.batch(yaz);
    } else if (adim === 4) {
      d1++;
      const o = (await db.prepare(ORNEK_SAY_SQL).bind(z.basMs, z.sonMs).first()) || {};
      ara.ornek = { aktif: Number(o.aktif) || 0, gizli: Number(o.gizli) || 0, eklenen: Number(o.eklenen) || 0, kullanim: Number(o.kullanim) || 0,
        boyut_max: o.boyut_max == null ? null : Number(o.boyut_max), iz: Number(o.iz) || 0, kopya: Number(o.kopya) || 0, yenileme: "2d" };
      d1++;
      await db.prepare(RAPOR_YAZ_SQL).bind(z.hafta, JSON.stringify(ara), 4, now).run();
    } else {
      const oku = RAPOR_OKU.map(([s, h]) => (h ? db.prepare(s).bind(z.hafta) : db.prepare(s).bind(z.bas, z.son)));
      d1 += oku.length;
      const [hesap, kol, ozet, etiket, llm, turev, aday, notlar] = (await db.batch(oku)).map(r => r?.results || []);
      const veri = raporSigdir(raporKur({ zaman: z, ara, hesap, kol, ozet, etiket, llm, turev, aday, notlar }));
      d1++;
      await db.prepare(RAPOR_YAZ_SQL).bind(z.hafta, veri, RAPOR_ADIM_SON, now).run();
    }
    return { d1, adim };
  } catch (e) {
    return { d1, adim: null, hata: String(e?.message ?? e).slice(0, 120) };
  }
}
