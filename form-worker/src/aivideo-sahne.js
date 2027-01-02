// AI Video F11 — yaratıcı kip: kredi, özel sahne ataması, sahne kodu üretimi (mod "sahne"), çizim sonucu (mod "sahne_sonuc"),
// paylaşılan kütüphane. Tek uç /gen/aivideo içinde; kapılar (oturum, köken, deneme, demo, gövde boyutu) aivideoRoute'ta.
//
// Kredi: aylık video_gorsel hakkı (gen_month vg) birim kredisi AV_KREDI_BIRIM ile gösterilir. Standart plan vg_std, yaratıcı plan
// vg_yar düşer (varsayılan 5/20 kredi = 1/4 vg). Aynı gün aynı proje: standart sonra yaratıcı farkı öder, yaratıcı sonra her şey bedava.
// Özel sahnelerin hiçbiri çizilemezse fark (vg_yar − vg_std) bir kez iade edilir (aivideo_yaratici.iade).
//
// Kütüphane: müşteri metni taşımayan (denetle → aday) ve istemcide çizilebilen kod aday olarak kaydedilir; başka kullanıcılara yalnız
// yönetim 'onayli' yaptıktan sonra verilir. Çizim hatası çoğalan (en az 3 ayrı kullanıcı) onaylı kod kendiliğinden gizlenir.

import { json, fail, sha, decr, noTable, batchLater, olcum, keyOf, reserve, genDay } from "./generate.js";
import { llmJson, LlmError } from "./llm.js";
import { AV, PROJE_RE, mulberry, bayrakAcik, tavanDurum, sahteMi, SURE_SAHNE, yonetimMi, SINIRSIZ } from "./aivideo.js";
import { SAHNE_ISTEM_SURUM, SAHNE_YAR_SURUM, SAHNE_YAR2_SURUM, SAHNE_BRIF_MAX, SAHNE_SISTEM_BLOK, SAHNE_SISTEM_YAR_BLOK, SAHNE_SISTEM_YAR3_BLOK, SAHNE_KOD_SEMA, TEKNIK, TEKNIK_KOD, teknikBul, sahneMesaji, sahneMesajiYar, sahneMesajiYarBloklar, sahteKod, YASAK_SOZ, SAHNE_YARK_SURUM, SAHNE_SISTEM_YARK_BLOK, SAHNE_SISTEM_YAR7_BLOK, SAHNE_SISTEM_YARK7_BLOK, sahteKodKlip, ONB_1SA, kabukAdlar } from "./aivideo-sahne-istem.js";
import { denetleOnar, izCikar, ikonBilinmeyen, k3Kod, klipDenetle, klipGecerli, maskele, varlikKlipGecerli } from "./aivideo-sahne-kontrol.js";
import { K7_KABUK, K7_SAHNE_SURUM, K7_KLIP_SURUM, k7Damga, k7Kod, k7Isaret, k7Veriler, kisiler, kisiKodlari, katla } from "./aivideo-k7.js";
import { ikonEsle } from "./aivideo-ikon-esle.js";
import { varlikKlipDogrula } from "./varlik.js";
import { GORSEL_KOD, semaEksik, aileSirala, SEKIL_AILE, SEKIL_DILI_AILE } from "./aivideo-gorsel-dil.js";
import { kol as puanKol, kutuphaneKip, kutuphaneP, kutuphaneCarpan, KUTUPHANE_PUAN_JOIN, KUTUPHANE_PUAN_SUTUN, kutuphaneIkiHavuz, ozetYok, ozetYokIsaretle } from "./aivideo-puan-ogren.js";

// Madde 10: sahne çağrılarında sistem bloğu Anthropic istem önbelleğine girer (aivideo-istem.js SISTEM_BLOK kalıbı). Sabit metinler
// aivideo-sahne-istem.js'de dizgi kalır (hash/uzunluk testleri); dizi yalnız çağrı yerinde, modül yüklenirken bir kez dondurulur.
// F12-7d 3b: yalnız k3 (klipsiz) sistem bloğu 1 saat (ONB_1SA); B1 de 1 saat, B2 5 dk (sahneMesajiYarBloklar). Öteki üç blok 5 dk, aynen.
const onbBlok = (text, cc = Object.freeze({ type: "ephemeral" })) => Object.freeze([Object.freeze({ type: "text", text, cache_control: cc })]);
export const SAHNE_SISTEM_ONB = onbBlok(SAHNE_SISTEM_BLOK), SAHNE_SISTEM_YAR_ONB = onbBlok(SAHNE_SISTEM_YAR_BLOK),
  SAHNE_SISTEM_YAR3_ONB = onbBlok(SAHNE_SISTEM_YAR3_BLOK, ONB_1SA), SAHNE_SISTEM_YARK_ONB = onbBlok(SAHNE_SISTEM_YARK_BLOK),
  SAHNE_SISTEM_YAR7_ONB = onbBlok(SAHNE_SISTEM_YAR7_BLOK, ONB_1SA), SAHNE_SISTEM_YARK7_ONB = onbBlok(SAHNE_SISTEM_YARK7_BLOK);

// F11c (§2.4 [D#14]) mod "sahne" onceki_hata beyaz listesi: denetim:* sunucunun önceki yanıtındaki kural; calisma/zaman/derleme host
// çizim hatası (istemci eşlemesi aivideo-ozel.js HOST_HATA). Listede olmayan değer 400 {field:"onceki_hata"} (doğrulamayı B yazar).
const MESGUL_BEKLE_MS = 2000;  // §2.5 ilk meşgulde istemciye önerilen bekleme (istemci üstel artırır, en çok 5 sn)
export const HATA_KODU = Object.freeze(["denetim:bicim", "denetim:boyut", "denetim:yasak", "denetim:kacis", "calisma", "zaman", "derleme"]);
// F11d §3: onceki_hata kabul listesi = HATA_KODU + "denetim:bicim_son" (yalnız yaratıcı yolda sunucu üretir: biçim reddi + 'son:' ayrıntısı,
// yani kod yarıda kaldı / `});` ile bitmedi). HATA_KODU değişmez (site ve öteki testler onu birebir bekler).
// F12-7d 2c: "denetim:ikon" (kodDenetim ikon döngüsü, yalnız ilk deneme reddi) da kabul edilir
// F12-7f 2E (karar 23): "kabuk:atlanan" = önizlemede k6 kabuğu öğeleri kalıcı atladı; yalnız tekrar:true + kabuk:3 + klipsiz yaratıcı sahne,
// sahne başına plan turunda bir kez ('avsk' max 1, avsd yerine). Gövde onceki_adlar (dizi/dizgi) kabukAdlar ile ≤60 karaktere süzülür.
export const KABUK_HATA = "kabuk:atlanan";
export const ONCEKI_HATA_KABUL = Object.freeze([...HATA_KODU, "denetim:bicim_son", "denetim:ikon", KABUK_HATA]);
// F12-3: kabuk kapısı. İstemci mod "sahne" gövdesinde kabuk:3 gönderirse k3 istemi (y.ikon/y.sekil/y.hacim…) kullanılır ve kod
// SAHNE_YAR_SURUM ile damgalanır. Başka her değer (yok, 2, metin) k2 sayılır: eski istem birebir, k3 damgalı kod (önbellek, ebeveyn,
// kütüphane kaynağı) k2 istemciye hiç verilmez (k2 kabukta y.ikon yok, sahne çöker). k2 kodu k3 kabukta çizilir (geriye uyumlu).
export const K3_SURUM = SAHNE_YAR_SURUM;
// F12-5 inceleme: k3 istemi her sürüm artışında yeni damga alır (F12-3 av-sahne7-y, F12-4 av-sahne8-y, F12-5 av-sahne9-y, F12-8d av-sahne10-y, F12-7 8b av-sahne11-y, F12-7c av-sahne12-y, F12-7d av-sahne13-y, F12-7e av-sahne14-y, F12-7g av-sahne15-y…); eski k3 damgalı
// satırlar da k3'tür. Kapı tek damgaya değil bu listeye bakar; k3 sürümü artınca yeni damga listeye kendiliğinden girer (eskiler elle kalır).
// av-sahne4..6-y k2 damgalarıdır, listeye girmez.
export const K3_DAMGA = Object.freeze([...new Set(["av-sahne7-y", "av-sahne8-y", "av-sahne9-y", "av-sahne10-y", "av-sahne11-y", "av-sahne12-y", "av-sahne13-y", "av-sahne14-y", "av-sahne15-y", K3_SURUM])]);
// F14-3: klip damgalı kod (av-sahne10-yk) da k3'tür (k3 bloğundan türer); K3_DAMGA listesi birebir kalır (F12-5 testi), kapı K3_TUM'e bakar
// video3 F6: k7 damgaları da k2 istemciye verilmez (K3_TUM) ve ayrıca kabuk 3 istemciye verilmez (K7_TUM). Klip ayrımı iki damgaya bakar.
const K7_TUM = Object.freeze([K7_SAHNE_SURUM, K7_KLIP_SURUM]), KLIP_TUM = Object.freeze([SAHNE_YARK_SURUM, K7_KLIP_SURUM]);
const klipDamga = x => KLIP_TUM.includes(x);
const K3_TUM = Object.freeze([...K3_DAMGA, SAHNE_YARK_SURUM, ...K7_TUM]);
const k3Damga = x => K3_TUM.includes(x);
const K3_YER = K3_TUM.map(() => "?").join(", ");
const K3_KUTUPHANE_SQL = `SELECT 1 FROM aivideo_kutuphane k JOIN aivideo_sahne_kod sk ON sk.id = k.kaynak_kod_id WHERE k.id = ? AND sk.istem_surum IN (${K3_YER})`;
// İnceleme: hesap silmede kaynak_kod_id NULL'lanır, damga zinciri kopar; k3 olup olmadığı ayrıca koddan (k3Kod: k3 yardımcı adı geçer mi) okunur.
const k3Kutuphane = async (db, id) => !!id && !!(await db.prepare(K3_KUTUPHANE_SQL).bind(id, ...K3_TUM).first());
const k3Satir = async (db, k) => !!k && (k3Damga(k.istem_surum) || k3Kod(k.kod) || await k3Kutuphane(db, k.kutuphane_id));

// ---- kredi ----
const KREDI_VARSAYILAN = { AV_KREDI_BIRIM: 5, AV_KREDI_STANDART: 5, AV_KREDI_YARATICI: 20, AV_KREDI_GELISTIR: 15, AV_KREDI_BENZER: 20 };
function krediSayi(env, ad) {
  const ham = env[ad];
  if (ham === undefined || ham === null || ham === "") return KREDI_VARSAYILAN[ad];
  const n = Number(ham);
  if (Number.isInteger(n) && n >= 1) return n;
  console.warn("aivideo kredi ayarı geçersiz", ad);
  return KREDI_VARSAYILAN[ad];
}
// → { birim, standart, yaratici, vg_std, vg_yar, gelistir, benzer, vg_gel, vg_ben } (vg_yar ≥ vg_std ≥ 1; vg_gel ≥ 1; vg_ben ≥ vg_std)
// F11b: AV_KREDI_GELISTIR (Geliştir, varsayılan 10) ve AV_KREDI_BENZER (Benzerini yap, varsayılan 15); wrangler.toml'a var eklenmez.
export function krediAyar(env) {
  const birim = krediSayi(env, "AV_KREDI_BIRIM"), standart = krediSayi(env, "AV_KREDI_STANDART"), yaratici = krediSayi(env, "AV_KREDI_YARATICI");
  const gel = krediSayi(env, "AV_KREDI_GELISTIR"), ben = krediSayi(env, "AV_KREDI_BENZER");
  const vg_std = Math.max(1, Math.round(standart / birim));
  const vg_yar = Math.max(vg_std, Math.round(yaratici / birim));
  const vg_gel = Math.max(1, Math.round(gel / birim));
  const vg_ben = Math.max(vg_std, Math.round(ben / birim));
  return { birim, standart: vg_std * birim, yaratici: vg_yar * birim, vg_std, vg_yar, gelistir: vg_gel * birim, benzer: vg_ben * birim, vg_gel, vg_ben };
}

// AIVIDEO_YARATICI: "" yalnız yönetim, "1" herkes, "3,7" bu kullanıcılar + yönetim. AI Video kapalıysa çağıran zaten 404 verir.
export const yaraticiAcik = (c, uid) => bayrakAcik(c, uid, "AIVIDEO_YARATICI");

// ---- plan: özel sahne ataması ----
const VERI_TUR = new Set(["data", "diagram"]);
const ENUM_ALAN = new Set(["tur", "bolum", "gecis", "kamera", "efekt", "mod", "palet", "tarz", "dil", "ruh", "tip", "imza", "kip", "gorsel_dil"]);

// filmdeki müşteri metinleri (izCikar girdisi): enum alanları hariç tüm dizgiler
function metinTopla(x, out, anahtar) {
  if (typeof x === "string") { if (!ENUM_ALAN.has(anahtar)) out.push(x); return out; }
  if (Array.isArray(x)) { for (const y of x) metinTopla(y, out, anahtar); return out; }
  if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) metinTopla(y, out, k);
  return out;
}

// sahnenin y.veri şekli: içerik değil yalnız adet/uzunluk (istemde müşteri metni yok)
function veriSekli(s, baslik) {
  const metinler = (s.satirlar || []).slice(0, 6).map(m => String(m).length);
  const noktalar = s.grafik?.noktalar || [];
  const etiketler = [...noktalar.map(p => String(p.e ?? "").length), ...(s.dugumler || []).map(d => String(d.e ?? "").length),
    ...(s.kartlar || []).map(k => String(k.b ?? "").length)].slice(0, 8);
  return { baslik: String(baslik || "").length, metinler, sayilar: Math.min(8, noktalar.length), etiketler };
}

async function sonTeknikler(db, uid, n) {
  const r = await db.prepare("SELECT teknik FROM aivideo_sahne_kod WHERE user_id = ? ORDER BY id DESC LIMIT ?").bind(uid, n).all();
  return (r.results || []).map(x => x.teknik);
}

// Tekniği tohumla seç: sahne türüne uygun, kullanıcının son 8 tekniği ve bu videonun diğer teknikleri hariç; kalmazsa yalnız son 4 hariç.
export function teknikSec(rnd, tur, son, kullanilan) {
  const uygun = TEKNIK.filter(t => t.uygun.includes(tur) && !kullanilan.has(t.kod));
  const havuz = [uygun.filter(t => !son.slice(0, 8).includes(t.kod)), uygun.filter(t => !son.slice(0, 4).includes(t.kod)), uygun,
    TEKNIK.filter(t => !kullanilan.has(t.kod)), TEKNIK];
  const h = havuz.find(x => x.length);
  return h[Math.floor(rnd() * h.length) % h.length].kod;
}

// Kütüphaneden en çok bir sahne (%50 tohumla): onaylı, türe uygun kod. F11b (plan §4.4): havuz en az kullanılan 30 kod; kullanıcının son
// 20 kullanımı hariç (10'dan az aday kalırsa son 10'a gevşer). Puan JS'te: b = 2·sektör beğenisi + genel beğeni,
// puan = max(0,1; 1 + ln(1 + b) − kullanim/10) × (oran eşit ? 1,5 : 1) × (kart eşit ? 1,5 : 1); tohumlu ağırlıklı çekiliş (tek rnd()).
// Sektör brand_voice.sector'dan (küçük harf, kırpılmış, ≤40), yoksa '' ve sb = 0. 0040 yokken F11 sıralamasına düşer.
export const KUTUPHANE_HAVUZ = 30, KUTUPHANE_HEDEF = 10;
export function kutuphanePuan(x, oran, gd) {
  const b = 2 * (Number(x.sb) || 0) + (Number(x.gb) || 0);
  return Math.max(0.1, 1 + Math.log(1 + b) - (Number(x.kullanim) || 0) / 10) * (x.oran === oran ? 1.5 : 1) * (gd && x.gorsel_dil === gd ? 1.5 : 1);
}
export function agirlikliCek(l, puanlar, rnd) {
  const top = puanlar.reduce((a, b) => a + b, 0);
  let x = rnd() * top;
  for (let i = 0; i < l.length; i++) { x -= puanlar[i]; if (x < 0) return l[i]; }
  return l[l.length - 1];
}
// F13-2c (plan §F13-2c): kb = { b: puan_kutuphane 1..3, k: kol 'k'|'o', yon, rndG: gölge tohumu }. kb yoksa ya da b = 0 → eski yol
// (SQL metni ve sonuç birebir). b ≥ 1: eski sorgunun havuzu (WHERE/ORDER) + aivideo_puan_ozet LEFT JOIN; tek sorguda iki havuz döner
// (kutuphaneIkiHavuz): eski = ilk 30 (karalar dahil, eski LIMIT 30 ile aynı), yeni = kara olmayanların ilk 30'u (ONAY 12/2: kara havuza ve
// taze sayımına girmez). Sıra: dışlama listeleri (son 20/10, SQL) → kara liste → ağırlıklı çekiliş. Uygulanan kipin seçimi ana rnd ile,
// ötekisi rndG ile kendi havuzundan hesaplanır → kb.kg = { b, k, u: 'e'|'y', e: eski id, y: yeni id } kipten bağımsız aynı anlamı taşır.
// Ana rnd her kipte eski yolla aynı sayıda (havuz doluysa tam bir kez) tüketilir. 0042 yoksa (tablo/sütun eksik) eski yola düşer ve
// eksiklik kısa süre önbelleğe alınır (ONAY 12/4).
export async function kutuphaneSec(db, uid, tur, oran, rnd, gd, kb) {
  const b = Number.isInteger(kb?.b) && kb.b >= 1 && kb.b <= 3 ? kb.b : 0;
  if (!b || ozetYok(db)) return kutuphaneSecEski(db, uid, tur, oran, rnd, gd);   // ONAY 12/4: 0042 eksik önbellekte → doğrudan eski yol
  const kip = kutuphaneKip(b, kb.k, kb.yon);
  const uygun = TEKNIK.filter(t => t.uygun.includes(tur)).map(t => t.kod);
  if (!uygun.length) return null;
  const tk = uygun.map(() => "?").join(","), son = n => `SELECT kutuphane_id FROM aivideo_kutuphane_kullanim WHERE user_id = ? ORDER BY created_at DESC LIMIT ${n}`;
  let r;
  try {
    r = await db.prepare(`WITH s AS (SELECT COALESCE((SELECT substr(lower(trim(sector)), 1, 40) FROM brand_voice WHERE user_id = ?), '') AS v),
      h AS (SELECT k.id, k.teknik, k.oran, k.gorsel_dil, k.kullanim, (k.id IN (${son(20)})) AS son20,
        (SELECT COUNT(*) FROM aivideo_kutuphane_begenen b, s WHERE b.kutuphane_id = k.id AND s.v <> '' AND b.sektor = s.v) AS sb,
        (SELECT COUNT(*) FROM aivideo_kutuphane_begenen b WHERE b.kutuphane_id = k.id) AS gb, ${KUTUPHANE_PUAN_SUTUN}
      FROM aivideo_kutuphane k ${KUTUPHANE_PUAN_JOIN} WHERE k.durum = 'onayli' AND k.teknik IN (${tk}) AND k.id NOT IN (${son(10)})),
      ${kutuphaneIkiHavuz(KUTUPHANE_HAVUZ)}`).bind(uid, uid, ...uygun, uid).all();
  } catch (e) {
    if (!semaEksik(e)) throw e;
    ozetYokIsaretle(db);
    return kutuphaneSecEski(db, uid, tur, oran, rnd, gd);
  }
  const satir = r.results || [];
  const havuz = ok => { const h = satir.filter(ok), taze = h.filter(x => !x.son20); return taze.length >= KUTUPHANE_HEDEF ? taze : h; };
  const le = havuz(x => Number(x.rn_e) <= KUTUPHANE_HAVUZ), ly = havuz(x => Number(x.temiz) === 1 && Number(x.rn_y) <= KUTUPHANE_HAVUZ);
  const g = typeof kb.rndG === "function" ? kb.rndG : () => 0;
  const eski = rr => (le.length ? agirlikliCek(le, le.map(x => kutuphanePuan(x, oran, gd)), rr) : null);
  const yeni = rr => {
    if (!ly.length) { if (le.length) rr(); return null; }  // tüm havuz kara: rnd eski yoldaki gibi yine bir kez tüketilir
    return agirlikliCek(ly, ly.map(x => kutuphanePuan(x, oran, gd) * kutuphaneCarpan(kutuphaneP(x))), rr);
  };
  const ek = kip === "yeni" ? yeni(rnd) : eski(rnd), gk = kip === "yeni" ? eski(g) : yeni(g);
  const se = kip === "yeni" ? gk : ek, sy = kip === "yeni" ? ek : gk;
  kb.kg = { b, k: kb.k === "k" ? "k" : "o", u: kip === "yeni" ? "y" : "e", e: se ? se.id : null, y: sy ? sy.id : null };
  return ek;
}
async function kutuphaneSecEski(db, uid, tur, oran, rnd, gd) {
  const uygun = TEKNIK.filter(t => t.uygun.includes(tur)).map(t => t.kod);
  if (!uygun.length) return null;
  const tk = uygun.map(() => "?").join(","), son = n => `SELECT kutuphane_id FROM aivideo_kutuphane_kullanim WHERE user_id = ? ORDER BY created_at DESC LIMIT ${n}`;
  let l;
  try {
    const r = await db.prepare(`WITH s AS (SELECT COALESCE((SELECT substr(lower(trim(sector)), 1, 40) FROM brand_voice WHERE user_id = ?), '') AS v)
      SELECT k.id, k.teknik, k.oran, k.gorsel_dil, k.kullanim, (k.id IN (${son(20)})) AS son20,
        (SELECT COUNT(*) FROM aivideo_kutuphane_begenen b, s WHERE b.kutuphane_id = k.id AND s.v <> '' AND b.sektor = s.v) AS sb,
        (SELECT COUNT(*) FROM aivideo_kutuphane_begenen b WHERE b.kutuphane_id = k.id) AS gb
      FROM aivideo_kutuphane k WHERE k.durum = 'onayli' AND k.teknik IN (${tk}) AND k.id NOT IN (${son(10)})
      ORDER BY son20 ASC, k.kullanim ASC, k.id ASC LIMIT ${KUTUPHANE_HAVUZ}`).bind(uid, uid, ...uygun, uid).all();
    const hepsi = r.results || [], taze = hepsi.filter(x => !x.son20);
    l = taze.length >= KUTUPHANE_HEDEF ? taze : hepsi;
  } catch (e) {
    if (!semaEksik(e)) throw e;
    const r = await db.prepare(`SELECT id, teknik, kullanim FROM aivideo_kutuphane WHERE durum = 'onayli' AND teknik IN (${tk})
      AND id NOT IN (${son(20)}) ORDER BY (oran = ?) DESC, kullanim ASC, id ASC LIMIT 8`).bind(...uygun, uid, oran).all();
    const f = r.results || [];
    if (!f.length) return null;
    const en = f.filter(x => x.kullanim === f[0].kullanim);
    return en[Math.floor(rnd() * en.length) % en.length];
  }
  if (!l.length) return null;
  return agirlikliCek(l, l.map(x => kutuphanePuan(x, oran, gd)), rnd);
}

// F13-2c: tavanDurum.bayrak + yönetim → kutuphaneSec'in kb'si. Bayrak 0/okunamaz → null (eski yol). Kol ve gölge tohumu SHA ile (D1 yok);
// gölge ayrı tohum (…|kutuphane-golge) → ana rnd akışı kaymaz.
export async function kutuphaneKb(bayrak, yon, uid, proje, day) {
  const b = bayrak?.puan_kutuphane;
  if (!(Number.isInteger(b) && b >= 1 && b <= 3)) return null;
  return { b, k: await puanKol(proje, bayrak.puan_kontrol_pay), yon: !!yon,
    rndG: mulberry(parseInt((await sha(`${uid}|${proje}|${day}|kutuphane-golge`)).slice(0, 8), 16) >>> 0) };
}

// Benzer (plan §3.2-8): tercihTeknik ebeveynin teknikleri (kod dizisi ya da {teknik, yedek_tur}); k. özel sahne için tercih[k] türe uygun,
// kullanılmamış ve (verildiyse) yedek_tur aynıysa önce o seçilir. Geçersiz tercih tohumlu seçime düşer.
function tercihAl(tercih, k, tur, kullanilan) {
  const x = Array.isArray(tercih) ? tercih[k] : null;
  const kod = typeof x === "string" ? x : x && typeof x === "object" ? x.teknik : null;
  if (typeof kod !== "string" || !TEKNIK_KOD.has(kod) || kullanilan.has(kod)) return null;
  if (x && typeof x === "object" && x.yedek_tur !== undefined && x.yedek_tur !== tur) return null;
  return teknikBul(kod).uygun.includes(tur) ? kod : null;
}
const HASH_RE = /^[0-9a-f]{64}$/;
// F11c: planın sahne başı görsel tarifi (A §1.2 `gorsel`); kontrol karakterleri boşluğa, ≤200 karakter
export const gorselTarif = sh => String(sh?.gorsel ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 200);
// F11d §2c: sahnenin okunacak metni (satirlar " / " ile, kontrol karakteri boşluk, ≤200); yaratıcı istemde <sahne_metni> VERİ etiketine gider
export const sahneMetni = sh => (Array.isArray(sh?.satirlar) ? sh.satirlar : []).map(x => String(x ?? "")).filter(Boolean).join(" / ")
  .replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 200);

// F12-1: yaratıcı sahne brifi. Etiketli satırlar, sıra konu | rakam | kitle | amaç | ton; boş alanın satırı yazılmaz. Toplam (etiket +
// satır sonları dahil, kod noktası) ≤ SAHNE_BRIF_MAX. Fazlaysa sondan kesilir: ton, amaç, kitle, rakam, en son konu; kesilince 12 kod
// noktasından kısa kalacak alanın satırı düşer (konu hariç). Plan sınırlarında (konu ≤300, rakam ≤600, kitle ≤120) konu ve rakam satırı kalır.
const BRIF_ETIKET = [["konu", "konu"], ["rakam", "rakam"], ["kitle", "kitle"], ["amac", "amaç"], ["ton", "ton"]];
const BRIF_OKUR = { tanitim: "tanıtım", egitim: "eğitim" };
export function sahneBrif(b) {
  const tek = x => String(x ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/ {2,}/g, " ").trim();
  const alan = BRIF_ETIKET.map(([k, et]) => { const d = tek(b?.[k]); return { et, d: Array.from(k === "amac" ? BRIF_OKUR[d] || d : d) }; }).filter(a => a.d.length);
  const boy = () => alan.reduce((t, a) => t + a.et.length + 2 + a.d.length, 0) + Math.max(0, alan.length - 1);
  for (const et of ["ton", "amaç", "kitle", "rakam", "konu"]) {
    const fazla = boy() - SAHNE_BRIF_MAX;
    if (fazla <= 0) break;
    const a = alan.find(x => x.et === et);
    if (!a) continue;
    const kalan = a.d.length - fazla;
    if (kalan >= 12 || (et === "konu" && kalan > 0)) a.d = a.d.slice(0, kalan);
    else alan.splice(alan.indexOf(a), 1);
  }
  return alan.map(a => `${a.et}: ${a.d.join("").trim()}`).join("\n");
}

// film yerinde değişir (seçilen sahneler tur "ozel" olur). → { atama, ozel } ; atama aivideo_yaratici.atama'ya JSON yazılır.
// F11b: gd (görsel dil kartı, katalogdaysa) atamaya yazılır; mod "sahne" istemine kart yönergesi olarak girer.
// F11b benzer: tercihTeknik (ebeveyn teknikleri), kutuphane:false (bu videoda kütüphane kapalı), ebeveynHashler (her llm öğesine; kopya
// denetimi), eb (ebeveyn proje; sahne() ebeveyn kodlarını Jaccard için okur). Seçenekler yokken çıktı F11b A3 ile aynı.
// F11c (§1.1 [D#16]): hepsi:true → her indeks (0..n-1, kapanış dahil) sırayla özel; ozelAday/ozelSayi yok sayılır, kütüphane kodu
// enjekte edilmez (§2.2), teknikSec yalnız iç etikettir. Her öğe sahnenin `gorsel` tarifini (≤200) taşır. hepsi yokken (Geliştir,
// eski istemci ozel_sayi) eski seçim yolu birebir kalır: ≤ozelSayi sahne, 0 ve kapanış hariç, %50 tohumla bir kütüphane kodu.
// F12-5: sekil { sd?, fh?, go? } (kullanıcının şekil dili / foto hissi / görsel önerileri; plan brifinden). Yalnız hepsi'de atamaya girer.
// Çakışma: yaratıcıda kullanıcının şekil dili kazanır (aileler SEKIL_DILI_AILE[sd] içinden, kart ailelerinin yerine); Benzerini yap'ta (eb)
// kart kazanır → sd ve fh atamaya yazılmaz, aileler kartın; go (içerik nesneleri) iki yolda da kalır.
export async function yaraticiAta(c, { uid, proje, day, film, ozelAday, ozelSayi, oran, dil, brif, gd, tercihTeknik, kutuphane = true, ebeveynHashler, eb, hepsi = false, sekil, kb: bayrak, kyon, k7 }) {
  const sahneler = film.sahneler, n = sahneler.length;
  const uygunMu = i => Number.isInteger(i) && i > 0 && i < n - 1 && sahneler[i].tur !== "kapanis";
  const rnd = mulberry(parseInt((await sha(`${uid}|${proje}|${day}|yaratici`)).slice(0, 8), 16) >>> 0);
  const secilen = hepsi ? [...Array(n).keys()] : [];
  for (const i of !hepsi && Array.isArray(ozelAday) ? ozelAday : []) {
    if (secilen.length >= ozelSayi) break;
    if (uygunMu(i) && !secilen.includes(i)) secilen.push(i);
  }
  if (!hepsi && secilen.length < ozelSayi) {  // tohumlu doldurma: önce rakam/diyagram sahneleri
    const kalan = [];
    for (let i = 1; i < n - 1; i++) if (uygunMu(i) && !secilen.includes(i)) kalan.push(i);
    for (let i = kalan.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kalan[i], kalan[j]] = [kalan[j], kalan[i]]; }
    kalan.sort((a, b) => (VERI_TUR.has(sahneler[a].tur) ? 0 : 1) - (VERI_TUR.has(sahneler[b].tur) ? 0 : 1));
    while (secilen.length < ozelSayi && kalan.length) secilen.push(kalan.shift());
  }
  secilen.sort((a, b) => a - b);
  const son = secilen.length ? await sonTeknikler(c.db, uid, 8) : [];
  const kullanilan = new Set(), s = [];
  let kg = null;
  const kutuphaneSira = hepsi ? -1 : rnd() < 0.5 ? Math.floor(rnd() * Math.max(1, secilen.length)) : -1;
  // F12-4: hepsi'de sahne başına şekil ailesi (sa); ayrı tohum → teknik/kütüphane seçimi (rnd) eskisiyle bayt bayt aynı
  const benzer = typeof eb === "string" && PROJE_RE.test(eb), sk = hepsi ? sekilAl(sekil, benzer) : {};
  const aileler = hepsi ? aileSirala(mulberry(parseInt((await sha(`${uid}|${proje}|${day}|aile`)).slice(0, 8), 16) >>> 0), GORSEL_KOD.has(gd) ? gd : null, secilen.length,
    sk.sd ? SEKIL_DILI_AILE[sk.sd] : undefined) : [];
  const hashler = Array.isArray(ebeveynHashler) ? [...new Set(ebeveynHashler.filter(h => typeof h === "string" && HASH_RE.test(h)))].slice(0, SURE_SAHNE[60][1]) : null;
  const f7 = k7 && hepsi ? k7 : null;  // video3 F6: { abarti, anlati } yalnız k7 planında; atamaya sahne alanları ve k7 kaydı girer
  for (let k = 0; k < secilen.length; k++) {
    const i = secilen[k], sh = sahneler[i], tur = sh.tur;
    let kay = null;
    let kk = null;
    if (kutuphane && k === kutuphaneSira) {
      kk = await kutuphaneKb(bayrak, kyon, uid, proje, day);
      kay = await kutuphaneSec(c.db, uid, tur, oran, rnd, GORSEL_KOD.has(gd) ? gd : null, kk);
    }
    const tercih = kay ? null : tercihAl(tercihTeknik, k, tur, kullanilan), ik = hepsi ? ikonEsle(sh.nesneler) : [];
    const teknik = kay && !kullanilan.has(kay.teknik) ? kay.teknik : tercih || teknikSec(rnd, tur, son, kullanilan);
    if (kay && kay.teknik !== teknik) kay = null;
    if (kk?.kg) kg = { ...kk.kg, s: kay ? kay.id : null };  // F13-2c gölge/fark kaydı: s = teknik denetiminden sonra uygulanan id
    kullanilan.add(teknik);
    s.push({ sahne_i: i, teknik, kaynak: kay ? "kutuphane" : "llm", ...(kay ? { kutuphane_id: kay.id } : {}), yedek_tur: tur, bolum: sh.bolum,
      sure: Math.round((sh.vurus || 4) * 60 / (film.bpm || 120) * 10) / 10, veri: veriSekli(sh, film.baslik), ...(hepsi ? { gorsel: gorselTarif(sh), metin: sahneMetni(sh) } : {}),
      ...(ik.length ? { ik } : {}), ...(aileler[k] ? { sa: aileler[k] } : {}),
      ...(hepsi && typeof sh.klip === "string" && sh.klip ? { klip: sh.klip } : {}),  // F14-3: modelin insansız klip sorgusu (yalnız klip açıkken gelir)
      ...(f7 ? k7Sahne(sh, dil) : {}),
      ...(!kay && hashler ? { ebeveyn_hashler: hashler } : {}) });
    sh.tur = "ozel";
    sh.ozel = { teknik, yedek_tur: tur };
    delete sh.hareket;
  }
  // F12-1: brif nesne { konu, rakam, kitle, amac, ton } (yeni) ya da dizi/metin (eski çağıranlar). iz yalnız kullanıcı metninden
  // (konu/kitle/rakam); amaç/ton enum kodudur, iz'e girmez.
  const nesne = brif && typeof brif === "object" && !Array.isArray(brif);
  const brifler = (nesne ? [brif.konu, brif.kitle, brif.rakam] : Array.isArray(brif) ? brif : [brif]).filter(x => typeof x === "string" && x);
  // F11c (§2.2): hepsi'de sahne görsel tarifleri (kullanıcı metni) izin başına girer → 400 kelime sınırında kesilmez; kodda geçerse aday olmaz.
  const iz = [...izCikar(...brifler, ...(hepsi ? s.map(x => x.gorsel) : []), ...metinTopla(film, [], ""))];
  // F11c (§2.1) + F12-1: yaratıcı sahne istemine giden brif (VERİ). Yalnız hepsi; Geliştir/eski yol atamasında alan yok.
  // Nesne → etiketli satırlar ≤SAHNE_BRIF_MAX (sahneBrif); eski dizi biçimi " · " ile aynı sınırda.
  const brifMetin = !hepsi ? "" : nesne ? sahneBrif(brif) : Array.from(brifler.join(" · ")).slice(0, SAHNE_BRIF_MAX).join("");
  return { atama: { v: 1, oran, dil, iz, s, ...(brifMetin ? { brif: brifMetin } : {}), ...(GORSEL_KOD.has(gd) ? { gd } : {}), ...(benzer ? { eb } : {}), ...sk, ...(f7 ? { k7: k7Film(sahneler, f7, proje) } : {}), ...(kg ? { kg } : {}) }, ozel: s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak })) };
}

// video3 F6: atamadaki k7 alanları. Sahne: kd kadraj, kr karakterler, vl veri listesi. Film: { v, ab abartı, an anlatı, kr kişiler, kk kod adları };
// kk bütün sahnelerde aynı kod adını verir: kabuk aynı kişiyi her sahnede aynı çizer, başka projede başka kişi çıkar.
export const k7Sahne = (sh, dil) => {
  const vl = k7Veriler(sh, dil);
  return { ...(sh.kadraj ? { kd: sh.kadraj } : {}), ...(sh.karakterler?.length ? { kr: sh.karakterler } : {}), ...(vl.length ? { vl } : {}) };
};
export const k7Film = (sahneler, { abarti, anlati } = {}, tohum = "") => {
  const kr = kisiler(sahneler);
  return { v: 1, ...(abarti ? { ab: 1 } : {}), ...(anlati ? { an: anlati } : {}), ...(kr.length ? { kr, kk: kisiKodlari(kr, tohum) } : {}) };
};
const k7At = at => !!at?.k7 && typeof at.k7 === "object" && at.k7.v === 1;
function k7Mesaj(at, s) {
  const sira = (at.k7.kr || []).map(katla);
  return { ...(s.kd ? { kadraj: s.kd } : {}), ...(at.k7.ab ? { abarti: true } : {}), ...(at.k7.an ? { anlati: at.k7.an } : {}),
    karakterler: (s.kr || []).map(k => ({ ...k, kod: at.k7.kk?.[sira.indexOf(katla(k.ad))] })).filter(k => k.kod),
    veriler: (s.vl || []).map(v => ({ id: v.id, etiket: v.etiket, birim: v.birim })) };
}
// Sahne yanıtına giden veri.k7 işareti (istemci veri.k7 olarak kabuğa aynen geçirir); yalnız k7 damgalı kodda
const k7Yanit = (at, s, damga) => k7Damga(damga) ? { k7: k7Isaret({ kart: at.gd, dil: at.dil, veriler: s.vl }) } : {};

// F12-5: atamaya yazılacak sd/fh/go (yalnız geçerli ve varsayılan dışı değerler; benzer'de sd/fh yok)
const GO_MAX = 5, GO_KAR = 50;
export function sekilAl(sekil, benzer) {
  if (!sekil || typeof sekil !== "object") return {};
  const sd = !benzer && Object.hasOwn(SEKIL_DILI_AILE, sekil.sd) ? sekil.sd : null;
  const fh = !benzer && sekil.fh === "his" ? "his" : null;
  const go = Array.isArray(sekil.go) ? sekil.go.filter(x => typeof x === "string" && x).map(x => Array.from(x).slice(0, GO_KAR).join("")).slice(0, GO_MAX) : [];
  return { ...(sd ? { sd } : {}), ...(fh ? { fh } : {}), ...(go.length ? { go } : {}) };
}

// Yaratıcı plan satırı. Aynı gün aynı projeye yeni (bedava) plan: atama ve sayaçlar yenilenir, vg birikir, iade bayrağı sıfırlanır
// (iade vg'yi de düşürdüğü için toplam iade hiçbir zaman ödenen farkı aşmaz).
// F11b: yaraticiDeyim bağlanmış deyimi döndürür (aivideo_gorsel yazımıyla aynı batch'e girer); yaraticiKaydet onu çalıştırır.
// tur 'gelistir' | 'benzer' yalnız INSERT'te yazılır (0040 sütunu); UPSERT tur'u DEĞİŞTİRMEZ. tur yok/'plan' → F11 deyimi (sütun
// varsayılanı 'plan'; 0040 yokken de çalışır). ozel_plan = kaynak "ebeveyn" olmayan öğe sayısı (ebeveyn öğesi sayaçlara girmez).
export const yaraticiKaydet = (db, o) => yaraticiDeyim(db, o).run();
export const YARATICI_TUR = new Set(["plan", "gelistir", "benzer"]);
export function yaraticiDeyim(db, { uid, proje, day, vg, atama, tur }) {
  const turlu = tur === "gelistir" || tur === "benzer";
  const plan = atama.s.filter(x => x.kaynak !== "ebeveyn").length;
  return db.prepare(`INSERT INTO aivideo_yaratici (user_id, proje_id, day, vg, ozel_plan, ozel_ok, ozel_hata, iade, atama, created_at${turlu ? ", tur" : ""})
    VALUES (?, ?, ?, ?, ?, 0, 0, 0, ?, ?${turlu ? ", ?" : ""}) ON CONFLICT(user_id, proje_id, day) DO UPDATE SET vg = vg + excluded.vg, ozel_plan = excluded.ozel_plan,
    ozel_ok = 0, ozel_hata = 0, iade = 0, atama = excluded.atama, created_at = excluded.created_at`)
    .bind(uid, proje, day, vg, plan, JSON.stringify(atama), Date.now(), ...(turlu ? [tur] : []));
}
// önbellek isabeti: bugünkü satır (yoksa null)
export async function yaraticiBugun(db, uid, proje, day) {
  return db.prepare("SELECT atama FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, day).first();
}
// Bugünkü atama bu filme uyuyorsa (her özel sahnenin yedek türü filmdekiyle aynı) filme uygula → ozel listesi; uymuyorsa null (film değişmez).
export function atamaUygula(film, r) {
  const at = r && atamaOku(r), sahneler = film?.sahneler;
  if (!at || !Array.isArray(sahneler)) return null;
  for (const x of at.s) {
    const sh = sahneler[x.sahne_i];
    if (!sh || sh.tur !== x.yedek_tur || !TEKNIK_KOD.has(x.teknik)) return null;  // F11c: kapanış da özel olabilir (§1.1)
  }
  for (const x of at.s) {
    const sh = sahneler[x.sahne_i];
    sh.tur = "ozel"; sh.ozel = { teknik: x.teknik, yedek_tur: x.yedek_tur }; delete sh.hareket;
  }
  return at.s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak }));
}

// SELECT *: 0040 sonrası tur sütunu da gelir (yoksa satırda yok → 'plan').
const sonSatir = (db, uid, proje) => db.prepare(`SELECT * FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? ORDER BY day DESC LIMIT 1`).bind(uid, proje).first();

// İade tavanı/tabanı (vg) tura göre (plan §2.3): plan vg_yar/vg_std, gelistir vg_gel/0 (tam iade), benzer vg_ben/(vg_std + 1).
// Benzer tabanı: plan §3.4 sonucu "1 vg (5 kredi) iade, net 10 = standart + 5" (kabul tablosu "net 10"); §3.4'teki min(vg − vg_std, …)
// yazımı varsayılanlarda 2 vg iade ederdi, sonuç cümlesi esas alındı (taban vg_ben'i aşmaz).
export function iadeSinir(K, tur) {
  if (tur === "gelistir") return { tavan: K.vg_gel, taban: 0 };
  if (tur === "benzer") return { tavan: K.vg_ben, taban: Math.min(K.vg_ben, K.vg_std + 1) };
  return { tavan: K.vg_yar, taban: K.vg_std };
}

// Hiçbir özel sahne çizilemediyse farkı bir kez iade et. → iade edilen kredi (0 = yok)
// F11b: ozel_plan = 0 iken iade YOK (F11'de koşul boş atamada yanlışlıkla doğruydu). Tek istisna, plan() içindeki boş atama yolu
// ({ bos: true }): yaratıcı plan özel sahne atayamadıysa fark F11'deki gibi hemen iade edilir.
// 23.12 lim (planın aylık vg sınırı; yöneticide yok): iade generate.js decr ile taşmayı ek hak bakiyesine çevirir (hak-ek.js EK_TASMA)
export async function iadeKontrol(c, uid, proje, { bos = false, lim } = {}) {
  const K = krediAyar(c.env), r = await sonSatir(c.db, uid, proje);
  if (!r || r.iade || r.ozel_ok > 0 || r.ozel_hata < r.ozel_plan) return 0;
  if (r.ozel_plan <= 0 && !bos) return 0;
  const { tavan, taban } = iadeSinir(K, YARATICI_TUR.has(r.tur) ? r.tur : "plan");
  const miktar = Math.max(0, Math.min(r.vg - taban, tavan - taban));
  const u = await c.db.prepare(`UPDATE aivideo_yaratici SET iade = 1, vg = vg - ? WHERE user_id = ? AND proje_id = ? AND day = ? AND iade = 0 AND vg = ?
    AND ozel_ok = 0 AND ozel_hata >= ozel_plan`).bind(miktar, uid, proje, r.day, r.vg).run();
  if (!u.meta?.changes) return 0;
  if (miktar > 0) await c.db.batch(decr(c.db, r.day, [{ month: r.day.slice(0, 7), user: uid, kind: "vg", inc: miktar, ...(Number.isFinite(lim) && { lim }) }]));
  return miktar * K.birim;
}

// ---- kopya denetimi (F11b) ----
// Token kümesi: tanımlayıcı, sayı, dizgi ve işleç belirteçleri; boşluk ve yorum atılır. Eşikler aivideo-vektor-f11b.json'da sabit:
// Geliştir yeni kodu eski koda ≥0,97 (küçük düzenleme serbest, birebir kopya değil), Benzer çocuk kodu ebeveyn kodlarına ≥0,95
// (F11d §10: 0,9 aynı görsel dili paylaşan meşru çocukları da reddediyordu; yalnız neredeyse birebir kopya red).
export const KOPYA_ESIK = Object.freeze({ gelistir: 0.97, benzer: 0.95 });
const TOKEN_RE = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|[A-Za-z_$][\w$]*|\d*\.?\d+(?:[eE][+-]?\d+)?|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|[^\s\w]+/g;
export function kodTokenlar(kod) {
  const t = new Set();
  for (const m of String(kod ?? "").matchAll(TOKEN_RE)) if (!m[0].startsWith("//") && !m[0].startsWith("/*")) t.add(m[0]);
  return t;
}
export function jaccard(a, b) {
  if (!a.size && !b.size) return 1;
  let ortak = 0;
  for (const x of a) if (b.has(x)) ortak++;
  return ortak / (a.size + b.size - ortak);
}
// → true: yeni kod eski kodun (gelistir) ya da ebeveyn kodlarının (benzer) kopyası
async function kopyaMi(db, uid, at, s, eski, kod) {
  const hs = Array.isArray(s.ebeveyn_hashler) ? s.ebeveyn_hashler : [];
  const ebMi = typeof at.eb === "string" && PROJE_RE.test(at.eb);
  if (!eski && !hs.length && !ebMi) return false;
  const h = await sha(kod), t = kodTokenlar(kod);
  if (eski && (h === await sha(eski.kod) || jaccard(t, kodTokenlar(eski.kod)) >= KOPYA_ESIK.gelistir)) return true;
  if (hs.includes(h)) return true;
  if (ebMi) {
    // F11c (§2): ebeveyn ≤14 özel sahneli olabilir; birebir kopya 14 hash'le (hs) yakalanır, yakın kopya (Jaccard) indekse göre: aynı
    // sahne_i'nin son çizilen ebeveyn kodu. 14 × 12 KB tokenleme sahne yolunda ~5 ms CPU (ücretsiz plan 10 ms), tek karşılaştırma ~0,4 ms.
    const x = await db.prepare("SELECT kod FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? AND durum = 'cizildi' ORDER BY id DESC LIMIT 1").bind(uid, at.eb, s.sahne_i).first();
    if (typeof x?.kod === "string" && jaccard(t, kodTokenlar(x.kod)) >= KOPYA_ESIK.benzer) return true;
  }
  return false;
}

// ---- mod "sahne" ----
const sahneIdGecerli = i => Number.isInteger(i) && i >= 0 && i < AV.SAHNE;

function atamaOku(r) {
  try { const a = JSON.parse(r.atama || "{}"); return a && Array.isArray(a.s) ? a : null; } catch { return null; }
}

// [D#8] kullanıcının bugünkü aivideo_sahne maliyeti (µUSD, TAVAN_SQL ile aynı fiyat birleşimi; llm_usage PK önekiyle tek satır grubu)
const KULLANICI_SAHNE_SQL = `SELECT SUM(l.tok_in * p.in_per_m + l.tok_out * p.out_per_m + l.cache_read * p.cr_per_m + l.cache_w5m * p.cw5_per_m + l.cache_w1h * p.cw1h_per_m) AS musd
  FROM llm_usage l JOIN llm_price p ON p.model = l.model AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
  WHERE l.day = ? AND l.user_id = ? AND l.feature = 'aivideo_sahne'`;
async function kullaniciSahneUsd(db, day, uid) {
  return Number((await db.prepare(KULLANICI_SAHNE_SQL).bind(day, uid).first())?.musd) || 0;
}

async function hataSay(c, uid, proje, r, lim) {
  await c.db.prepare("UPDATE aivideo_yaratici SET ozel_hata = ozel_hata + 1 WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, r.day).run();
  return iadeKontrol(c, uid, proje, { lim });
}

// F11b: gorsel_dil (atama kartı) + kod_hash (sha256 hex) yazılır; 0040 yoksa F11 INSERT'üne düşer.
async function kodKaydet(db, o) {
  const ortak = [o.uid, o.proje, o.sahne_i, o.teknik, o.kaynak, o.kutuphane_id ?? null, o.istem_surum ?? null, o.model ?? null, o.kod, o.boyut, o.aday ? 1 : 0, Date.now()];
  try {
    return await db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, model, kod, boyut, aday, durum, created_at,
      gorsel_dil, kod_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uretildi', ?, ?, ?)`).bind(...ortak, GORSEL_KOD.has(o.gorsel_dil) ? o.gorsel_dil : null, await sha(o.kod)).run();
  } catch (e) { if (!semaEksik(e)) throw e; }
  return db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, istem_surum, model, kod, boyut, aday, durum, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uretildi', ?)`).bind(...ortak).run();
}

// F11c (§2.1): yaratıcı sahne mesajı girdisi. Komşu sahnelerin tarifi k5 kompozisyon çeşitliliği için (yalnız atamadaki hepsi öğeleri).
// F11d §2b–c: rol (tur/bolum) gitmez, kapanış yalnız i === n-1; sahnenin metni (atamadaki `metin`, eski atamada yok) <sahne_metni>'ne.
// F12-5: atamadaki şekil dili / foto hissi / görsel fikirler → sahneMesajiYar alanları (yalnız k3 çağrısında eklenir)
export const sekilMesaj = at => ({ ...(typeof at.sd === "string" ? { sekilDili: at.sd } : {}), ...(at.fh === "his" ? { fotoHissi: true } : {}),
  ...(Array.isArray(at.go) && at.go.length ? { gorselFikir: at.go } : {}) });
// F12-8d §4: k3 sahne kodu denetim sayaçları (yalnız günlük; hiçbiri reddetmez, F12-8e'ye kadar). F12-7d 2c dar istisna (B-2): ikonDongu
// (aşağıda) yalnız ilk denemede 'denetim:ikon' ile reddeder; son denemede yalnız günlük (yedek şablona düşmektense k5'in ilk 6 tavanı). Saf, sınırlı regex sayımları (kod ≤12 KB;
// çağrı penceresi ≤240/400 karakter, geri izleme karesel büyümez). Eşik uygulanmaz: §9 ortalama ölçütü (ikon ≤4 ort.) ham sayıyı ister.
// ikonSay y.ikon( çağrısı; susSekil blob/damla/bulut/yildiz dizgisi (y.ikon'un ad argümanı hariç; değişkene atanıp y.sekil'e verilse de) ve
// sahne metni o kavramı anmıyor; dokuYuksek y.doku yogunluk >0.15 ya da yogunluk yok (kabuk varsayılanı 0.35); alfaDusuk globalAlpha
// 0..0.3x atanıp ARDINDAN 1'e (1, 1.0) dönmüyor ya da c.restore gelmiyor; disAtama y.<alan>= / ++ / -- (kareler arası durum; sahne( dışı
// kod BICIM_RE + tekCagri ile zaten reddedilir); paletDisi renk/dolgu/cizgi/iz ya da fillStyle/strokeStyle'da 7 anahtar, 'mevcut' (sekil
// renk:'mevcut' geçerli) ve hex dışı dizgi; anahtarRenk renkAl'lı yardımcıda (metin/kinetik/daire/kutu/cizgi/ok/cubuk/halka/parcacik/izgara/
// efekt) düz palet anahtarı: k3 renkAl yalnız hex kabul eder, anahtar varsayılan renge (çoğu vurgu sarısı) düşer; istem y.palet.<ad> öğretir.
// ikonYok bilinmeyen ikon adı. Müşteri metni günlüğe girmez: yalnız sayılar.
const DENETIM_PALET = new Set(["bg", "fg", "vurgu", "ikincil", "vurguMetin", "vurguUstu", "soluk", "mevcut"]);
const SUS_KAVRAM = { blob: /blob|leke/, damla: /damla|\bsu\b|yağmur/, bulut: /bulut/, yildiz: /yıldız|yildiz/ };
const RENKAL_YARDIMCI = new Set(["metin", "kinetik", "daire", "kutu", "cizgi", "ok", "cubuk", "halka", "parcacik", "izgara", "efekt"]);
const ANAHTAR_RENK_RE = /\b(?:renk|dolgu|cizgi|iz)\s*:\s*['"](?:bg|fg|vurgu|ikincil|vurguMetin|vurguUstu|soluk)['"]/g;
const ALFA_DUSUK_RE = /globalAlpha\s*=\s*0?\.[0-3]/g, ALFA_GERI_RE = /globalAlpha\s*=\s*1(?:\.0*)?(?![\d.])|\.restore\s*\(/g;
export function kodDenetim(kod, metin) {
  const d = { ikonSay: 0, susSekil: 0, dokuYuksek: 0, alfaDusuk: 0, disAtama: 0, paletDisi: 0, anahtarRenk: 0, ikonYok: 0 };
  if (typeof kod !== "string" || !kod || kod.length > 12288) return d;
  const m = typeof metin === "string" ? metin.toLocaleLowerCase("tr-TR") : "";
  d.ikonSay = (kod.match(/\by\.ikon\s*\(/g) || []).length;
  if (/\by\.(?:sekil|hacim)\s*\(/.test(kod))
    for (const x of kod.matchAll(/(\by\.ikon\s*\(\s*[\w$]+\s*,\s*)?['"](blob|damla|bulut|yildiz)['"]/g)) if (!x[1] && !SUS_KAVRAM[x[2]].test(m)) d.susSekil++;
  for (const x of kod.matchAll(/\by\.doku\s*\(([^)]{0,240})/g)) {
    const y = /yogunluk\s*:\s*([^,}\s]{1,24})/.exec(x[1]), u = /^[^,]*,[^,]*,\s*(\S)/.exec(x[1]);
    if (y ? /^[0-9]*\.?[0-9]+$/.test(y[1]) && Number(y[1]) > 0.15 : !u || u[1] === "{") d.dokuYuksek++;  // değişken seçenek: bilinmez, sayılmaz
  }
  const geri = [...kod.matchAll(ALFA_GERI_RE)].map(x => x.index);
  for (const x of kod.matchAll(ALFA_DUSUK_RE)) if (!geri.some(i => i > x.index)) d.alfaDusuk++;
  d.disAtama = (kod.match(/\by\.[A-Za-z_$][\w$]*\s*(?:[-+*/]?=(?!=)|\+\+|--)/g) || []).length;
  for (const x of kod.matchAll(/(?:\b(?:renk|dolgu|cizgi|iz)\s*:|(?:fill|stroke)Style\s*=)\s*['"]([^'"\n]{0,40})['"]/g)) if (!DENETIM_PALET.has(x[1]) && !/^#[0-9a-f]{3,8}$/i.test(x[1])) d.paletDisi++;
  const anahtar = new Set();  // iç içe çağrıda aynı eşleşme bir kez sayılır
  for (const x of kod.matchAll(/\by\.([A-Za-z_$][\w$]*)(?:\.[A-Za-z_$][\w$]*)?\s*\(/g)) {
    if (!RENKAL_YARDIMCI.has(x[1])) continue;
    let i = x.index + x[0].length, der = 1;
    for (const son = Math.min(kod.length, i + 400); i < son && der; i++) der += kod[i] === "(" ? 1 : kod[i] === ")" ? -1 : 0;
    for (const a of kod.slice(x.index, i).matchAll(ANAHTAR_RENK_RE)) anahtar.add(x.index + a.index);
  }
  d.anahtarRenk = anahtar.size;
  d.ikonYok = ikonBilinmeyen(kod).length;
  return d;
}

// F12-7d 2c: kare başı y.ikon çağrısı üst sınırı (k5.html:1337 kare başı ilk 6 ikonu çizer, sonrakileri atlar; sahne-02'de 4x6 soluk
// kalabalık odak ikonlarını yedi). Dizgi/yorum örtülü kodda for döngüleri bulunur; sınır yalnız sayı değişmezli klasik for (i = a; i < / <= / > / >= b;
// i++ / i-- / i += k / i -= k) ya da dizi değişmezi üstünde for…of ise statiktir. dongu: en az bir döngü içindeki ve bütün çevreleyen döngüleri
// statik çağrıların döngü çarpımları toplamı; duz: döngü/geri çağırım dışı çağrılar; statikDisi: statik olmayan döngü (forEach/map/… dahil)
// içindeki çağrı sayısı (toplama girmez, ret doğurmaz). asim: dongu > 0 ve dongu + duz > IKON_KARE. Koşullu (if) çağrı da sayılır (üst sınır).
export const IKON_KARE = 6;
const GERI_CAGIRIM_RE = /\.\s*(?:forEach|map|flatMap|filter|reduce|reduceRight|some|every|find|findIndex|sort)\s*\(/g;
function kapanis(m, i, ac, kp) {  // m[i] === ac; eşleşen kapanışın dizini (yoksa m.length - 1)
  let d = 0;
  for (let j = i; j < m.length; j++) { if (m[j] === ac) d++; else if (m[j] === kp && --d === 0) return j; }
  return m.length - 1;
}
function forSayi(bas) {
  const k = /^\s*(?:let|var|const)?\s*([\p{L}_$][\p{L}\p{N}_$]*)\s*=\s*(-?\d+(?:\.\d+)?)\s*;\s*\1\s*(<=?|>=?)\s*(-?\d+(?:\.\d+)?)\s*;\s*(?:\1\s*(\+\+|--|[+-]=\s*(\d+(?:\.\d+)?))|(\+\+|--)\s*\1)\s*$/u.exec(bas);
  if (k) {
    const a = Number(k[2]), b = Number(k[4]), op = k[3], adim = k[5] === "++" || k[7] === "++" ? 1 : k[5] === "--" || k[7] === "--" ? -1
      : k[5]?.startsWith("+") ? Number(k[6]) : -Number(k[6]);
    if (!adim || !Number.isFinite(adim)) return null;
    const ileri = op[0] === "<";
    if (ileri !== adim > 0) return null;
    const fark = (b - a) / adim, n = op.length === 2 ? Math.floor(fark + 1e-9) + 1 : Math.ceil(fark - 1e-9);
    return Math.max(0, Math.min(n, 1e6));
  }
  const o = /^\s*(?:let|var|const)?\s*[\p{L}_$][\p{L}\p{N}_$]*\s+of\s*\[([^[\]]*)\]\s*$/u.exec(bas);
  if (o && !o[1].includes("...")) {
    // dizi değişmezi: üst düzey virgül sayısı (iç parantez/süslü içindekiler sayılmaz)
    let d = 0, n = o[1].trim() ? 1 : 0;
    for (const ch of o[1]) { if (ch === "(" || ch === "{") d++; else if (ch === ")" || ch === "}") d--; else if (ch === "," && d === 0) n++; }
    if (/,\s*$/.test(o[1])) n--;
    return n;
  }
  return null;
}
// for döngüsü bölgeleri (maskeli kodda): { a: 'for' dizini, b: gövde sonu, n: statik yineleme sayısı ya da null }
function forBolge(m) {
  const bolge = [];
  for (const x of m.matchAll(/(?<![\p{L}\p{N}_$.])for\s*\(/gu)) {
    const ha = x.index + x[0].length - 1, hb = kapanis(m, ha, "(", ")");
    let i = hb + 1;
    while (i < m.length && /\s/.test(m[i])) i++;
    const b = m[i] === "{" ? kapanis(m, i, "{", "}") : (() => { const j = m.indexOf(";", i); return j < 0 ? m.length - 1 : j; })();
    bolge.push({ a: x.index, b, n: forSayi(m.slice(ha + 1, hb)) });
  }
  return bolge;
}
export function ikonDongu(kod) {
  const r = { dongu: 0, duz: 0, statikDisi: 0, asim: false };
  if (typeof kod !== "string" || !kod || kod.length > 12288) return r;
  const m = maskele(kod), bolge = forBolge(m);  // { a, b, n }  n null = statik değil
  for (const x of m.matchAll(GERI_CAGIRIM_RE)) { const ha = x.index + x[0].length - 1; bolge.push({ a: x.index, b: kapanis(m, ha, "(", ")"), n: null }); }
  for (const x of m.matchAll(/\by\.ikon\s*\(/g)) {
    const ic = bolge.filter(z => z.a < x.index && x.index <= z.b);
    if (!ic.length) r.duz++;
    else if (ic.some(z => z.n === null)) r.statikDisi++;
    else r.dongu += ic.reduce((c, z) => Math.min(c * z.n, 1e6), 1);
  }
  r.asim = r.dongu > 0 && r.dongu + r.duz > IKON_KARE;
  return r;
}

// F12-7e 2B: yalnız günlük sayaçları (reddetmez, onarmaz; 2A istem maddelerinin canlı etkisini ölçer). Tanım worker'ındır; 19.12 taraması
// (atlama-iz/ozellik.mjs) kaba regex'ti, §6.3 karşılaştırmasının tabanı aynı fonksiyonla kayıtlı 44 sahneden alınır (atlama-iz/yol-taban.mjs).
// ham_yol: moveTo/lineTo/fill/fillRect/arc/bezierCurveTo/quadraticCurveTo çağrısı (ozellik.mjs ile aynı küme; alıcı y. dışı tanımlayıcı);
// dongu_yol: bunların for gövdesindekiler; ikon_dongu: for gövdesindeki y.ikon çağrısı; ikon_iri: y.ikon boyut argümanında (5.) y.w*K
// (ya da W/w takma adı, K*y.w) K > 0.5 olan çağrı (2A-2 sınırını aşan; s/S gibi yerel boyut değişkenleri çözülmez). Dizgi/yorum maskeli koddan
// sayılır; kod ≤12 KB. kodDenetim çıktısı birebir kalır.
const HAM_YOL_RE = /(?<![\w$.])(?!y\s*\.)[A-Za-z_$][\w$]*\s*\.\s*(?:moveTo|lineTo|fill|fillRect|arc|bezierCurveTo|quadraticCurveTo)\s*\(/g;  // alıcı tanımlayıcı (Array(n).fill sayılmaz)
const IKON_IRI_RE = /(?<![\w$.])(?:y\s*\.\s*w|W|w)\s*\*\s*(\d*\.?\d+)(?![\d.])|(?<![\w$.])(\d*\.?\d+)\s*\*\s*(?:y\s*\.\s*w|W|w)(?![\w$])/g;
export function yolDenetim(kod) {
  const r = { ikon_iri: 0, ham_yol: 0, dongu_yol: 0, ikon_dongu: 0 };
  if (typeof kod !== "string" || !kod || kod.length > 12288) return r;
  const m = maskele(kod), bolge = forBolge(m), ic = i => bolge.some(z => z.a < i && i <= z.b);
  for (const x of m.matchAll(HAM_YOL_RE)) { r.ham_yol++; if (ic(x.index)) r.dongu_yol++; }
  for (const x of m.matchAll(/\by\.ikon\s*\(/g)) {
    if (ic(x.index)) r.ikon_dongu++;
    const ha = x.index + x[0].length - 1, hb = kapanis(m, ha, "(", ")"), arg = [];
    let d = 0, bas = ha + 1;
    for (let i = ha + 1; i <= hb; i++) {
      const ch = m[i];
      if (ch === "(" || ch === "[" || ch === "{") d++;
      else if ((ch === ")" || ch === "]" || ch === "}") && d > 0) d--;
      else if ((ch === "," && d === 0) || i === hb) { arg.push(m.slice(bas, i)); bas = i + 1; }
    }
    if (arg.length > 4 && [...arg[4].matchAll(IKON_IRI_RE)].some(k => Number(k[1] ?? k[2]) > 0.5)) r.ikon_iri++;
  }
  return r;
}

export function yarMesajVeri(at, s, onceki) {
  const i = s.sahne_i, n = at.s.length, komsu = j => at.s.find(x => x.sahne_i === j)?.gorsel;
  return { i, n, sure: s.sure, oran: at.oran, dil: at.dil, veri: s.veri, metin: typeof s.metin === "string" ? s.metin : "", brif: at.brif, gorsel: s.gorsel,
    gd: at.gd, komsu: { once: komsu(i - 1), sonra: komsu(i + 1) }, ...(onceki ? { onceki } : {}),
    ...(typeof at.eb === "string" && PROJE_RE.test(at.eb) ? { kart: true } : {}) };  // Benzer: kart bağlayıcı (§1.5)
}
// F11d §1: biçim reddi günlük izi. Dizgi ve yorum içerikleri 'x' ile maskelenir (tırnak ve yorum işaretleri kalır; kapanmamış dizgi satır/kod
// sonuna dek), teknik/aciklama'da harf ve rakam 'x' olur (noktalama kalır: kod sızması görünür); kullanıcı metni günlüğe girmez.
// son_n aivideo-sahne-kontrol sonEki ile aynı: son "})"dan sonra kalan karakter (yoksa -1). Tek geçiş (kod ≤12 KB).
const DIZGI_RE = /(["'])(?:(?!\1)[^\\\n]|\\.)*(?:\1|(?=\n)|$)|`(?:[^`\\]|\\[\s\S])*(?:`|$)|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g;
const dizgiMaske = m => m.startsWith("//") ? "//" + "x".repeat(m.length - 2)
  : m.startsWith("/*") ? "/*" + "x".repeat(Math.max(0, m.length - (m.length > 3 && m.endsWith("*/") ? 4 : 2))) + (m.length > 3 && m.endsWith("*/") ? "*/" : "")
  : m.length < 2 ? m : m[0] + "x".repeat(m.length - 2) + (m.at(-1) === m[0] ? m[0] : "x");
const izKirp = x => String(x ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 40).replace(/[^\s(){}[\];,.:'"`/*=<>+-]/g, "x");
export function bicimIz(kod, obj) {
  const k = typeof kod === "string" ? kod : "", t = k.trimEnd(), j = t.lastIndexOf("})");
  const maske = k.replace(DIZGI_RE, dizgiMaske);
  return { len: k.length, son40: maske.slice(-40), cift: (k.match(/"/g) || []).length, son_n: j < 0 ? -1 : t.length - j - 2,
    teknik_len: typeof obj?.teknik === "string" ? obj.teknik.length : -1, teknik40: izKirp(obj?.teknik),
    aciklama_len: typeof obj?.aciklama === "string" ? obj.aciklama.length : -1, aciklama40: izKirp(obj?.aciklama) };
}
// F11c (§2.1 teknik etiketi): yanıttaki etiket TEKNIK_KOD'daysa o; değilse atamadaki iç teknik (hiçbir zaman 'oz'), serbest etiket loglanır.
export function teknikEtiket(yanit, atanan) {
  if (typeof yanit === "string" && TEKNIK_KOD.has(yanit)) return yanit;
  if (typeof yanit === "string" && yanit) console.log("aivideo sahne serbest teknik", yanit.slice(0, 24));
  return TEKNIK_KOD.has(atanan) ? atanan : TEKNIK[0].kod;
}

export async function sahne(c, a) {
  const { env, db, body, origin } = c, uid = a.user.id;
  const proje = body.proje_id, sahne_i = body.sahne_i, tekrar = body.tekrar === true, k7Kabuk = body.kabuk === K7_KABUK, k3 = body.kabuk === 3 || k7Kabuk;
  if (typeof proje !== "string" || !PROJE_RE.test(proje)) return fail("bad_input", 400, origin, { field: "proje_id" });
  if (!sahneIdGecerli(sahne_i)) return fail("bad_input", 400, origin, { field: "sahne_i" });
  if (body.tekrar !== undefined && typeof body.tekrar !== "boolean") return fail("bad_input", 400, origin, { field: "tekrar" });
  // F11c §2.4 [D#14]: onceki_hata yalnız beyaz listeden (serbest metin isteme asla girmez); F11d: + denetim:bicim_son (ONCEKI_HATA_KABUL)
  const oncekiHata = body.onceki_hata;
  // F14-3: denetim:klip yalnız klip sahnesinde kabul (aşağıda, atama okununca); ONCEKI_HATA_KABUL birebir kalır
  if (oncekiHata !== undefined && !ONCEKI_HATA_KABUL.includes(oncekiHata) && oncekiHata !== "denetim:klip") return fail("bad_input", 400, origin, { field: "onceki_hata" });
  if (!(await yaraticiAcik(c, uid))) return fail("not_found", 404, origin);
  let r;
  try { r = await sonSatir(db, uid, proje); } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (!r) return fail("yaratici_yok", 404, origin);  // F11b: 403 → 404 (plan §2.4)
  // F11c §2.4 [D#7]: iade edilmiş projede sahne yok (açık kalan sekme hem iade hem özel sahne alamaz). LLM, sayaç, bitti, hataSay yok.
  if (r.iade) return json({ ok: false, error: "iade", yedek: true }, 200, origin);
  const at = atamaOku(r), s = at?.s.find(x => x.sahne_i === sahne_i);
  if (!s) return fail("bad_input", 400, origin, { field: "sahne_i" });
  // video3 F6: k7 istemi yalnız kabuk:7 gönderen istemcide ve k7 ile planlanmış projede. Ayar (AIVIDEO_F18.k7) plan anında sorulur, burada değil:
  // ayar sonradan kapanırsa bu projeler üretilmeye ve düzeltilmeye devam eder. kabuk:3 gönderen açık sekme bugünkü istemi ve damgayı alır.
  const k7 = k7Kabuk && k7At(at);
  // F14-3 (bayrak arkasında): klip sahnesi = k3 + atamada geçerli klip_<sahne_i> (klipYanit yazar; bayrak kapalıyken hiç yok). Klipte zemin
  // çizilmez: YARK istemi, av-sahne10-yk damgası, kütüphane/önbellek/ebeveyn klipsiz kodla karışmaz, kod aday olmaz.
  // K5: kütüphane varlığı zeminli sahne ({kaynak:"varlik"}) da klip sahnesi gibi zeminsiz çizilir (altta kullanıcının görseli/videosu); kisi yok.
  // Varlık kaydı tüketim anında yeniden doğrulanır (kütüphane kapısı + sahiplik + hazir + tür): plandan sonra silinmiş varlık, kapanmış
  // bayrak ya da Geliştir çocuğuna kalıtılmış kayıt boş zemin bırakmasın → geçersizse sahne zeminli (YAR3) çizilir. Sorgu yalnız varlık kaydında.
  const klipAt = at["klip_" + sahne_i];
  const klip = k3 && (klipGecerli(klipAt) || (varlikKlipGecerli(klipAt) && (await varlikKlipDogrula(c, a.user, a.site, [{ sahne_i, id: klipAt.id }])).length > 0)), klipKisi = klip && klipAt.kisi === true;
  if (oncekiHata === "denetim:klip" && !klip) return fail("bad_input", 400, origin, { field: "onceki_hata" });
  // F12-7f 2E: kabuk tekrarı yalnız klipsiz k3 yaratıcı sahnede ve tekrar:true ile (kodu zaten çizilmiş sahne; önbellek/kütüphane atlanır)
  const kabukTekrar = oncekiHata === KABUK_HATA;
  // İnceleme: Geliştir'de değişmeyen (ebeveyn) sahnede tekrar ebeveynin aynı kodunu döndürürdü; kabuk:geri ebeveyn satırını bozmasın diye 400
  if (kabukTekrar && (!tekrar || !k3 || klip || typeof s.gorsel !== "string" || s.kaynak === "ebeveyn")) return fail("bad_input", 400, origin, { field: "onceki_hata" });
  if (body.onceki_adlar !== undefined && typeof body.onceki_adlar !== "string" && !Array.isArray(body.onceki_adlar)) return fail("bad_input", 400, origin, { field: "onceki_adlar" });

  // F11b Geliştir, değişmeyen özel sahne: ebeveynin kodu (sahiplik kontrollü) döner. LLM yok, yeni satır yok, ozel_ok/ozel_hata yok;
  // 429 sınırından ve günlük sahne sayacından ÖNCE (bedava). Bu kod_id'ye gelen sahne_sonuc no-op (durum zaten 'cizildi').
  if (s.kaynak === "ebeveyn") {
    const k = Number.isSafeInteger(s.kod_id) && s.kod_id > 0
      ? await db.prepare("SELECT id, kod, teknik, istem_surum, kutuphane_id FROM aivideo_sahne_kod WHERE id = ? AND user_id = ?").bind(s.kod_id, uid).first() : null;
    if (!k) return fail("not_found", 404, origin);
    // F12-3: k3 ebeveyn kodu k2 istemciye verilmez; şablona düşer (LLM, sayaç, hataSay yok). İnceleme: kütüphaneden gelen (damgasız) ebeveyn
    // de kaynak kütüphane satırına ve kodun kendisine bakılarak elenir.
    if (!k3 && await k3Satir(db, k)) return json({ ok: false, error: "kabuk", yedek: true }, 200, origin);
    if (!k7Kabuk && k7Damga(k.istem_surum)) return json({ ok: false, error: "kabuk", yedek: true }, 200, origin);  // k7 kodu k6 kabukta çizilmez
    if (klipDamga(k.istem_surum) !== klip) return json({ ok: false, error: "klip", yedek: true }, 200, origin);  // F14-3
    return json({ ok: true, kod_id: k.id, kod: k.kod, teknik: k.teknik, kaynak: "ebeveyn", ...k7Yanit(at, s, k.istem_surum) }, 200, origin);
  }

  if (!tekrar) {  // aynı plan için üretilmiş, hatasız son kod bedava döner
    // F12-7f 2E inceleme 2: sıra yalnız id DESC (hata satırları süzülür); 'cizildi' önceliği elle yeniden üretilen, onayı henüz yazılamamış
    // daha yeni kodu eski onaylı kodla gölgelerdi. Kabuk tekrarında elenen kod kabuk:geri ile 'hata' olur (bir kez yeniden denenir).
    // F12-3: k2 istemciye k3 damgalı kod ve k3 kaynaklı kütüphane kodu önbellekten dönmez (en yeni uygun satır döner ya da yeniden üretilir)
    // video3 F6: klipte izinli, klipsizde dışlanan damgalar; kabuk 3 istemciye k7 damgalı kod hiç dönmez
    const kDamga = k7Kabuk ? KLIP_TUM : klip ? [SAHNE_YARK_SURUM] : [SAHNE_YARK_SURUM, ...K7_TUM], yer = l => l.map(() => "?").join(", ");
    const eski = await db.prepare(`SELECT id, kod, teknik, kaynak, istem_surum FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? AND durum != 'hata'
      AND created_at >= ?${k3 ? (klip ? ` AND istem_surum IN (${yer(kDamga)})` : ` AND (istem_surum IS NULL OR istem_surum NOT IN (${yer(kDamga)}))`) : ` AND (istem_surum IS NULL OR istem_surum NOT IN (${K3_YER})) AND (kutuphane_id IS NULL OR NOT EXISTS (SELECT 1 FROM aivideo_kutuphane k
      JOIN aivideo_sahne_kod sk ON sk.id = k.kaynak_kod_id WHERE k.id = aivideo_sahne_kod.kutuphane_id AND sk.istem_surum IN (${K3_YER})))`} ORDER BY id DESC LIMIT 1`)
      .bind(uid, proje, sahne_i, r.created_at, ...(k3 ? kDamga : [...K3_TUM, ...K3_TUM])).first();
    // İnceleme: SQL damga/kütüphane zinciriyle eler; zinciri kopmuş (NULL kaynak_kod_id) k3 kod içerikle elenir, yeniden üretime düşer
    if (eski && (k3 || !k3Kod(eski.kod))) return json({ ok: true, kod_id: eski.id, kod: eski.kod, teknik: eski.teknik, kaynak: eski.kaynak, onbellek: true, ...k7Yanit(at, s, eski.istem_surum) }, 200, origin);
  }
  // F11b Geliştir: değiştirilecek eski kod (kullanıcının kendi kodu; başkasınınki 404). Ebeveynde standart olan sahnede eski kod yok.
  let eski = null;
  if (s.eski_kod_id !== undefined && s.eski_kod_id !== null) {
    eski = Number.isSafeInteger(s.eski_kod_id) && s.eski_kod_id > 0
      ? await db.prepare("SELECT id, kod, istem_surum FROM aivideo_sahne_kod WHERE id = ? AND user_id = ?").bind(s.eski_kod_id, uid).first() : null;
    if (!eski) return fail("not_found", 404, origin);
  }
  // F12-3: k2 istemcide k3 eski kod istemde örnek olmaz (y.ikon kopyalanırdı); kopya denetimi yine eski kodla yapılır
  const eskiIstem = eski && (k3 ? klipDamga(eski.istem_surum) === klip && (k7 || !k7Damga(eski.istem_surum)) : (!k3Damga(eski.istem_surum) && !k3Kod(eski.kod))) ? eski : null;  // F14-3: klip/klipsiz örnek karışmaz
  const gelistirme = s.yonerge && typeof s.yonerge === "object" ? { yonerge: s.yonerge, ...(eskiIstem ? { kod: eskiIstem.kod } : {}) } : null;
  // F11c D (inceleme F1): sahne başı 'avsd'/'avsh'/'avsb' sayaçları plan günü r.day'de tutulur ve genCleanup 2 gün sonra siler; daha eski
  // planda sınır sıfırlanır, bedava LLM olurdu. Yeni kod yalnız bugün/dün planlanan projeye; eskisi şablona düşer (önbellek + ebeveyn yukarıda).
  if (r.day !== genDay() && r.day !== genDay(Date.now() - 864e5)) return json({ ok: false, error: "eski", yedek: true }, 200, origin);
  // F12-7f 2E: kabuk tekrarı yalnız bu plan turunda çizilmiş (hatasız) kodu olan sahneye; yoksa üçüncü LLM denemesine kapı olmaz
  if (kabukTekrar && !(await db.prepare("SELECT 1 FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? AND created_at >= ? AND durum != 'hata' LIMIT 1")
    .bind(uid, proje, sahne_i, r.created_at).first())) return fail("bad_input", 400, origin, { field: "onceki_hata" });
  // F11c §2.3–2.4: sahne başı deneme 'avsd' (plan günü r.day, anahtarda r.created_at → yeniden plan sayaçları sıfırlar [D#6]) proje +2 sınırının
  // yerine; günlük 'avs2' etkin max = min(SAHNE_GUN, SAHNE_VIDEO × bugün ödenen yaratıcı video 'avyu') [D#9]. avyu en az 1 sayılır:
  // dün planlanıp bugün çizilen proje de 20 sahne alır.
  const day = genDay(), sahneAnahtar = `${uid}|${proje}|${r.created_at}|${sahne_i}`;
  const [sK, dK, yuK, hK, bK] = await Promise.all([keyOf(env, day, "avs2", uid), keyOf(env, r.day, "avsd", sahneAnahtar), keyOf(env, day, "avyu", `${uid}`),
    keyOf(env, r.day, "avsh", sahneAnahtar), keyOf(env, r.day, "avsb", sahneAnahtar)]);
  const yu = await db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").bind(day, yuK).first();
  const yon = await yonetimMi(c, uid);  // yönetim test hesabı: günlük sahne ve kullanıcı USD payı sınırı yok (18.12: tavan kendi havuzunda, × YONETIM_TAVAN_KAT)
  const sMax = yon ? SINIRSIZ : Math.min(AV.SAHNE_GUN, AV.SAHNE_VIDEO * Math.max(1, Number(yu?.n) || 0));
  // F12-7f 2E: kabuk tekrarı avsd yerine 'avsk' (aynı sahne anahtarı, max 1): sahnenin hata tekrar hakkından bağımsız, tam bir kez. avs2 günlük
  // sayaç ve USD tavanları (tavanDurum, kullaniciSahneUsd, llm_usage feature aivideo_sahne) aynen sayar.
  const sayac = [kabukTekrar ? { name: "k", kind: "avsk", key: await keyOf(env, r.day, "avsk", sahneAnahtar), inc: 1, max: 1, day: r.day }
    : { name: "d", kind: "avsd", key: dK, inc: 1, max: AV.SAHNE_DENEME, day: r.day }, { name: "s", kind: "avs2", key: sK, inc: 1, max: sMax }];
  const g = await reserve(db, day, sayac);
  if (!g.ok) return g.failed.includes("d") || g.failed.includes("k") ? fail("sahne_limit", 429, origin, { yedek: true }) : fail("daily_limit", 429, origin, { scope: "sahne" });
  // F12-7f 2E: kabuk tekrarının 'avsk' sayacı geri alınmaz (meşgul/tavan sonrası da tam bir kez); avs2 her zamanki gibi iade olur
  const geriAl = () => batchLater(c.ctx, db, decr(db, day, sayac.filter(x => x.name !== "k")));  // LLM'e gitmeyen hata: avs2 + avsd (her biri kendi günüyle)
  // F11c §2.5: hataSay yalnız sahnenin bu plan turundaki İLK kesin hatasında ('avsh' max 1): ozel_hata = kesin başarısız AYRI sahne sayısı,
  // N=14'te 7 sahne × 2 deneme erken iade etmez. Kesin: son deneme hatası, tavan/kullanici_tavan/limit/faturasız, aynı sahnede ikinci meşgul.
  // F12-7f 2E: kabuk tekrarında sahnenin çizilmiş kodu durur; tekrarın hatası kesin hata değildir (hataSay/iade yok)
  const kesin = async () => kabukTekrar ? 0 : (await reserve(db, r.day, [{ name: "h", kind: "avsh", key: hK, inc: 1, max: 1 }])).ok ? hataSay(c, uid, proje, r, a.P?.yonetici ? undefined : a.P?.video_gorsel) : 0;
  const iadeAlan = iade => iade ? { iade: { kredi: iade } } : {};
  // [D#11] ozel_ok yalnız sahnenin bu plan turundaki İLK kodunda artar (kodKaydet'ten önce bakılır)
  const ilkKod = async () => !(await db.prepare("SELECT 1 FROM aivideo_sahne_kod WHERE user_id = ? AND proje_id = ? AND sahne_i = ? AND created_at >= ? LIMIT 1")
    .bind(uid, proje, sahne_i, r.created_at).first());
  // F11c D (inceleme F2): ozel_ok artışı iade = 0 koşullu ve kod kaydından ÖNCE. İade bu sırada araya girdiyse (changes 0) kod verilmez:
  // aynı projede hem iade hem özel sahne olmaz. İlk olmayan kodda +0 yalnız iade kontrolüdür.
  const bitti = async ilk => !!(await db.prepare("UPDATE aivideo_yaratici SET ozel_ok = ozel_ok + ? WHERE user_id = ? AND proje_id = ? AND day = ? AND iade = 0")
    .bind(ilk ? 1 : 0, uid, proje, r.day).run()).meta?.changes;
  const iadeYanit = () => json({ ok: false, error: "iade", yedek: true }, 200, origin);

  if (s.kaynak === "kutuphane" && s.kutuphane_id && !tekrar && !klip) {  // F14-3: klip sahnesi kütüphaneyi atlar (kütüphane kodu zemin çizer)
    let k = await db.prepare("SELECT id, kod, teknik FROM aivideo_kutuphane WHERE id = ? AND durum = 'onayli'").bind(s.kutuphane_id).first();
    // F12-3: kaynağı k3 damgalı kütüphane kodu k2 istemciye verilmez; aday LLM üretimine düşer (kütüphane kodu yokmuş gibi).
    // İnceleme: kaynak zinciri kopmuşsa koddan okunur; k3 kütüphane kodu kullanıcı satırına K3_SURUM damgasıyla yazılır (zincir orada sürer)
    if (k && !k7Kabuk && k7Kod(k.kod)) k = null;  // k7 yardımcısı kullanan kod k6 kabukta çizilmez (bugün aday olmaz; ek güvence)
    const kK3 = !!k && (k3Kod(k.kod) || await k3Kutuphane(db, k.id));
    if (k && !k3 && kK3) k = null;
    if (k) {
      const ilk = await ilkKod();
      if (!(await bitti(ilk))) return iadeYanit();
      const ins = await kodKaydet(db, { uid, proje, sahne_i, teknik: k.teknik, kaynak: "kutuphane", kutuphane_id: k.id, kod: k.kod, boyut: new TextEncoder().encode(k.kod).length, aday: false, gorsel_dil: at.gd, ...(kK3 ? { istem_surum: K3_SURUM } : {}) });
      const now = Date.now();
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO aivideo_kutuphane_kullanim (user_id, kutuphane_id, created_at) VALUES (?, ?, ?)").bind(uid, k.id, now),
        db.prepare("UPDATE aivideo_kutuphane SET kullanim = kullanim + 1 WHERE id = ?").bind(k.id),
      ]);
      return json({ ok: true, kod_id: ins.meta.last_row_id, kod: k.kod, teknik: k.teknik, kaynak: "kutuphane" }, 200, origin);
    }
  }

  let t, ku;
  try { [t, ku] = await Promise.all([tavanDurum(c, day, yon), kullaniciSahneUsd(db, day, uid)]); } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (t.sahneDolu) {
    await geriAl();
    return json({ ok: false, error: "busy", yedek: true, ...iadeAlan(await kesin()) }, 503, origin);
  }
  // [D#8] kullanıcı alt tavanı: tek kullanıcı sahne alt tavanının en çok SAHNE_KULLANICI_ORAN'ını yer (µUSD)
  if (!yon && ku >= AV.SAHNE_KULLANICI_ORAN * AV.SAHNE_TAVAN_ORAN * t.tavan * 1e6) {
    await geriAl();
    return json({ ok: false, error: "kullanici_tavan", yedek: true, ...iadeAlan(await kesin()) }, 503, origin);
  }
  let teknik = teknikBul(s.teknik) ? s.teknik : TEKNIK[0].kod;
  // F11c (§2.1): yaratıcı öğe (atama hepsi → `gorsel` taşır) ayrı sistem bloğu + sahneMesajiYar; TEKNİK/son teknik yok.
  // F11d: yaratıcı ebeveynin Geliştir öğesi de `gorsel` taşır (turev) → yaratıcı istem + GELİŞTİRME bloğu. Standart Geliştir (gorsel yok) aynı yol.
  const yar = typeof s.gorsel === "string";
  let o, err, d;
  const sahte = sahteMi(env);
  // F11c §2.4 ÖNCEKİ DENEME: kural cümlesi (istem dosyasındaki tablo); onceki_kod_id doğrulanırsa (aynı kullanıcı/proje/sahne, durum='hata')
  // önceki kod da gider. Uymayan kimlik yok sayılır (400 yok). denetim:* kodu DB'ye yazılmadığından yalnız kural cümlesi.
  let onceki = null;
  if (yar && oncekiHata) {
    onceki = { hata: oncekiHata };
    const kid = body.onceki_kod_id;
    // F12-7f 2E: kabuk tekrarında onceki_kod gönderilmez (istem_token <1000); yalnız süzülmüş adlar
    if (kabukTekrar) {
      onceki.adlar = kabukAdlar(body.onceki_adlar);
      console.log("aivideo sahne kabuk_tekrar", sahne_i, Array.from(onceki.adlar).length);
    } else if (!oncekiHata.startsWith("denetim:") && Number.isSafeInteger(kid) && kid > 0) {
      const ok = await db.prepare("SELECT kod, istem_surum FROM aivideo_sahne_kod WHERE id = ? AND user_id = ? AND proje_id = ? AND sahne_i = ? AND durum = 'hata'")
        .bind(kid, uid, proje, sahne_i).first();
      if (typeof ok?.kod === "string" && (k3 ? klipDamga(ok.istem_surum) === klip && (k7 || !k7Damga(ok.istem_surum)) : (!k3Damga(ok.istem_surum) && !k3Kod(ok.kod)))) onceki.kod = ok.kod;  // F12-3: k3 kodu k2 istemine örnek olmaz
    }
    // F11d §3b: biçim reddinde reddedilen kodun son 300 karakteri atamada (kuyruk_<sahne_i>) durur; tekrar istemine <onceki_kuyruk> olarak gider
    const kuy = at["kuyruk_" + sahne_i];
    if (oncekiHata.startsWith("denetim:bicim") && typeof kuy === "string" && kuy) onceki.kuyruk = kuy.slice(-300);
    // F11d-3: yasak reddinde tutan kelime atamada (yasak_<sahne_i>); yalnız sabit listedeyse tekrar istemine adıyla gider
    const yk = at["yasak_" + sahne_i];
    if (oncekiHata === "denetim:yasak" && YASAK_SOZ.has(yk)) onceki.yasak = yk;
  }
  try {
    if (sahte) o = { obj: { kod: klip ? sahteKodKlip : sahteKod, teknik, aciklama: "sahte" }, usage: { input_tokens: 0, output_tokens: 0 }, model: "fake", ms: 0 };
    else if (yar) {
      o = await llmJson(env, c.io.fetch, {
        // F12-3: kabuk:3 → k3 bloğu + ÖNERİLEN İKONLAR (atamadaki ik, yalnız gerçek ikon adı); k2 → eski blok ve mesaj birebir
        system: k7 ? (klip ? SAHNE_SISTEM_YARK7_ONB : SAHNE_SISTEM_YAR7_ONB) : klip ? SAHNE_SISTEM_YARK_ONB : k3 ? SAHNE_SISTEM_YAR3_ONB : SAHNE_SISTEM_YAR_ONB, schema: SAHNE_KOD_SEMA, maxTokens: AV.MAX_TOK_SAHNE, timeout: AV.T_SAHNE, model: t.model, tekDeneme: true,
        // F12-7c: klipsiz k3 → üç content bloğu (sabit + video-ortak önbellekli, sahne kuyruğu sonda); k2 ve klip tek dizgi, birebir
        user: (k3 && !klip ? sahneMesajiYarBloklar : sahneMesajiYar)({ ...yarMesajVeri(at, s, onceki), ...(gelistirme ? { gelistirme } : {}), ...(k3 && Array.isArray(s.ik) ? { ikonlar: s.ik } : {}),
          ...(k3 && Object.hasOwn(SEKIL_AILE, s.sa) ? { aile: s.sa, onceAile: at.s.find(x => x.sahne_i === s.sahne_i - 1)?.sa } : {}),  // F12-4: k3 + atamada sa
          ...(k3 ? { ...sekilMesaj(at), k3: true } : {}),  // F12-5: k3 + atamada sd/fh/go; F12-8d: k3 KOMŞU "ana şekli" demez (k2 birebir)
          ...(klip ? { klip: true, fotoHissi: false, ...(klipKisi ? { klipKisi: true } : {}) } : {}),
          ...(k7 ? { k7: k7Mesaj(at, s) } : {}) }),  // F14-3: KLİP satırı, foto hissi (doku) yok
      });
    } else {
      const son = gelistirme ? [] : await sonTeknikler(db, uid, 5);  // Geliştir yapıyı korur: "son tekniklere benzeme" satırı yok
      o = await llmJson(env, c.io.fetch, {
        system: SAHNE_SISTEM_ONB, schema: SAHNE_KOD_SEMA, maxTokens: AV.MAX_TOK_SAHNE, timeout: AV.T_SAHNE, model: t.model, tekDeneme: true,
        user: sahneMesaji({ tur: s.yedek_tur, bolum: s.bolum, sure: s.sure, oran: at.oran, dil: at.dil, teknik, veri: s.veri, son, gd: at.gd,
          ...(gelistirme ? { gelistirme } : {}) }),
      });
    }
  } catch (e) {
    err = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error");
  }
  if (o) {
    // dizgi içi çıplak satır sonu ölçülü onarılır (denetleOnar); biçim hatasının alt nedeni (ayrinti) yanıta ve günlüğe gider
    d = denetleOnar(o.obj?.kod, new Set(at.iz || []), { k7 });
    if (d.onarim) { o.obj.kod = d.kod; console.log("aivideo sahne onarim", d.onarim, sahne_i); }
    if (d.ciplak) console.log("aivideo sahne onar:ciplak", d.ciplak, sahne_i);  // F12-7d 2b: çıplak yardımcıya y. öneki
    if (!d.ok) {
      err = new LlmError("fail", `denetim:${d.hata}`, o.usage, { model: o.model, ms: o.ms });
      // F11d §1: biçim reddi günlüğü (yanıt, şema ve istem değişmez): dizgileri maskeli son 40 karakter, " sayısı, son ekin n'i, teknik/aciklama
      if (d.ayrinti) { err.ayrinti = d.ayrinti; console.log("aivideo sahne bicim", sahne_i, d.ayrinti, JSON.stringify(bicimIz(o.obj?.kod, o.obj))); }
      // F11d §3b: yaratıcı biçim reddinde kuyruk atamaya yazılır (göç yok; json_set). Yazılamazsa tekrar yalnız kural cümlesiyle gider.
      // F11d-3: yasak reddinde tutan kelime günlüğe (sabit liste, müşteri metni değil) ve yaratıcıda atamaya (yasak_<sahne_i>) yazılır
      if (d.hata.startsWith("yasak:")) {
        const yk = d.hata.slice(6);
        console.log("aivideo sahne yasak", sahne_i, yk);
        if (yar && YASAK_SOZ.has(yk)) {
          try {
            await db.prepare("UPDATE aivideo_yaratici SET atama = json_set(atama, ?, ?) WHERE user_id = ? AND proje_id = ? AND day = ?")
              .bind(`$.yasak_${sahne_i}`, yk, uid, proje, r.day).run();
          } catch (e) { console.log("aivideo sahne yasak yaz", e?.message?.slice(0, 60)); }
        }
      }
      if (yar && d.hata === "bicim" && typeof o.obj?.kod === "string") {
        try {
          // yol JS'de kurulur: sayı REAL bağlanırsa '$.kuyruk_' || 2 → '$.kuyruk_2.0' (iç içe nesne) olurdu; sahne_i doğrulanmış tamsayı
          await db.prepare("UPDATE aivideo_yaratici SET atama = json_set(atama, ?, ?) WHERE user_id = ? AND proje_id = ? AND day = ?")
            .bind(`$.kuyruk_${sahne_i}`, o.obj.kod.slice(-300), uid, proje, r.day).run();
        } catch (e) { console.log("aivideo sahne kuyruk", e?.message?.slice(0, 60)); }
      }
    }
    // F11b kopya denetimi (sahte LLM sabit kod döndürdüğü için yerel geliştirmede atlanır); "+2 tekrar" hakkı F11'deki gibi
    else if (!sahte && await kopyaMi(db, uid, at, s, eski, o.obj.kod)) err = new LlmError("fail", "denetim:kopya", o.usage, { model: o.model, ms: o.ms });
    // F14-3: klip sahnesinde belirlenimci denetim (tam kare dolgu/doku yok, her metinden önce kart, kişili klipte rakam/iddia yok) → denetim:klip
    if (!err && klip) {
      const kh = klipDenetle(o.obj.kod, { kisi: klipKisi });
      if (kh) { err = new LlmError("fail", `denetim:${kh}`, o.usage, { model: o.model, ms: o.ms }); console.log("aivideo sahne klip_red", sahne_i, kh); }
    }
    // F12-3: bilinmeyen y.ikon adı yalnız günlüğe (kabuk leke çizer, kod reddedilmez); ad ≤24 karakter
    if (!err) for (const ad of ikonBilinmeyen(o.obj.kod)) console.log("aivideo ikon_bilinmeyen", sahne_i, ad.slice(0, 24));
    // F12-8d §4: k3 yaratıcı kodda denetim sayaçları yalnız günlüğe (yalnız sıfır olmayanlar; reddetmez, göç yok); F12-7e 2B yol sayaçları da
    if (!err && yar && k3) {
      const dn = Object.fromEntries(Object.entries({ ...kodDenetim(o.obj.kod, s.metin), ...yolDenetim(o.obj.kod) }).filter(([, n]) => n));
      if (Object.keys(dn).length) console.log("aivideo sahne denetim", sahne_i, JSON.stringify(dn));
      // F12-7d 2c (B-2): statik ikon döngüsü kare başı 6'yı aşarsa yalnız ilk denemede ret (tekrar ONCEKI_CUMLE "denetim:ikon" ile gider);
      // son denemede kod kabul edilir, yalnız günlük (yedek şablona düşmez, k5 ilk 6'yı çizer)
      const ik = ikonDongu(o.obj.kod);
      if (ik.asim && g.n.d === 1 && g.n.d < AV.SAHNE_DENEME) {
        err = new LlmError("fail", "denetim:ikon", o.usage, { model: o.model, ms: o.ms });
        console.log("aivideo sahne ikon_red", sahne_i, ik.dongu, ik.duz);
      } else if (ik.asim) console.log("aivideo sahne ikon_asim", sahne_i, ik.dongu, ik.duz);
    }
  }
  await olcum(c, "aivideo_sahne", uid, o, err);
  if (err) {
    const denetim = err.why?.startsWith?.("denetim:");
    const kod = denetim ? "denetim" : err.kind === "busy" || err.kind === "limit" ? "llm_busy" : err.why === "timeout" ? "llm_timeout" : "llm_fail";
    if (err.kind === "busy" || err.kind === "limit" || err.faturasiz) await geriAl();
    // F12-7f 2E: kabuk tekrarı başarısız → istemci eski kodu korur; ikinci tekrar, avsb/hataSay/iade yok
    if (kabukTekrar) return json({ ok: false, error: kod, yedek: false, kabuk_tekrar: true }, 200, origin);
    // [D#10] Anthropic aşırı yükü geçici: sahnenin ilk meşgulü kesin hata değil (sayaçlar geri alındı), istemci bekleyip yeniden ister
    if (err.kind === "busy" && (await reserve(db, r.day, [{ name: "b", kind: "avsb", key: bK, inc: 1, max: 1 }])).ok)
      return json({ ok: false, error: kod, yedek: true, tekrar_var: true, bekle_ms: MESGUL_BEKLE_MS }, 200, origin);
    // tekrar edilebilir ilk hata (denetim, zaman aşımı, faturalı fail): son deneme değilse hataSay yok, kural istemciye döner
    if (err.kind !== "busy" && err.kind !== "limit" && !err.faturasiz && g.n.d < AV.SAHNE_DENEME) {
      // F11d §3a: yaratıcıda 'son:' ayrıntılı biçim reddi ayrı kural (denetim:bicim_son, kendi düzeltme cümlesi); standart yol aynı
      const kural = !denetim ? null : yar && err.why === "denetim:bicim" && String(err.ayrinti || "").startsWith("son:") ? "denetim:bicim_son"
        : "denetim:" + err.why.slice(8).split(":")[0];
      return json({ ok: false, error: kod, hata: kural || kod, yedek: true, tekrar_var: true, ...(kural ? { kural } : {}), ...(err.ayrinti ? { ayrinti: err.ayrinti } : {}) }, 200, origin);
    }
    // F14-3: klip denetimi son denemede de tutmadıysa şablon yerine sahteKodKlip (zeminsiz kart + metin); hataSay yok, aday değil
    if (klip && String(err.why).startsWith("denetim:klip")) {
      const ilk = await ilkKod();
      if (!(await bitti(ilk))) return iadeYanit();
      const ins = await kodKaydet(db, { uid, proje, sahne_i, teknik, kaynak: "llm", istem_surum: k7 ? K7_KLIP_SURUM : SAHNE_YARK_SURUM, model: o?.model, kod: sahteKodKlip,
        boyut: new TextEncoder().encode(sahteKodKlip).length, aday: false, gorsel_dil: at.gd });
      console.log("aivideo sahne klip_yedek", sahne_i);
      return json({ ok: true, kod_id: ins.meta.last_row_id, kod: sahteKodKlip, teknik, kaynak: "llm", klip_yedek: true, ...(k7 ? k7Yanit(at, s, K7_KLIP_SURUM) : {}) }, 200, origin);
    }
    return json({ ok: false, error: kod, yedek: true, ...(err.ayrinti ? { ayrinti: err.ayrinti } : {}), ...iadeAlan(await kesin()) }, 200, origin);
  }
  if (yar && !sahte) teknik = teknikEtiket(o.obj?.teknik, teknik);
  const ilk = await ilkKod();
  if (!(await bitti(ilk))) return iadeYanit();
  const damga = k7 && yar ? (klip ? K7_KLIP_SURUM : K7_SAHNE_SURUM) : klip ? SAHNE_YARK_SURUM : yar ? (k3 ? SAHNE_YAR_SURUM : SAHNE_YAR2_SURUM) : SAHNE_ISTEM_SURUM;
  // video3 F6: k7 yardımcısı kullanan kod filmin kişilerine bağlıdır ve k6 kabukta çizilmez → kütüphane adayı olmaz
  const ins = await kodKaydet(db, { uid, proje, sahne_i, teknik, kaynak: "llm", istem_surum: damga, model: o.model, kod: o.obj.kod, boyut: d.boyut, aday: klip || (k7 && k7Kod(o.obj.kod)) ? false : d.aday, gorsel_dil: at.gd });
  return json({ ok: true, kod_id: ins.meta.last_row_id, kod: o.obj.kod, teknik, kaynak: "llm", ...k7Yanit(at, s, damga) }, 200, origin);
}

// ---- mod "sahne_sonuc" ----
export async function sahneSonuc(c, a) {
  const { db, body, origin } = c, uid = a.user.id;
  const id = body.kod_id;
  if (!Number.isSafeInteger(id) || id < 1) return fail("bad_input", 400, origin, { field: "kod_id" });
  if (typeof body.ok !== "boolean") return fail("bad_input", 400, origin, { field: "ok" });
  if (body.hata !== undefined && (typeof body.hata !== "string" || body.hata.length > 200)) return fail("bad_input", 400, origin, { field: "hata" });
  let k;
  try {
    k = await db.prepare("SELECT id, proje_id, teknik, kaynak, kutuphane_id, kod, aday, durum, istem_surum FROM aivideo_sahne_kod WHERE id = ? AND user_id = ?").bind(id, uid).first();
  } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (!k) return fail("not_found", 404, origin);
  // İnceleme: k3 kodu k2 kabukta (eski sekme, geri alınmış istemci) çizilemez; bu beyan kodu 'hata' yapmaz ve kütüphane hata sayacına
  // girmez (sağlam k3 kütüphane kodu k2 beyanlarıyla gizlenmesin). Yeni istemci kabuk:3 gönderir; ok:true beyanı her zaman sayılır.
  if (!body.ok && body.kabuk !== K7_KABUK && (body.kabuk === 3 ? k7Damga(k.istem_surum) : await k3Satir(db, k))) {
    console.log("aivideo sahne kabuk_uyumsuz", id);
    return json({ ok: true }, 200, origin);
  }
  const u = await db.prepare("UPDATE aivideo_sahne_kod SET durum = ? WHERE id = ? AND durum = 'uretildi'").bind(body.ok ? "cizildi" : "hata", id).run();
  if (!u.meta?.changes) return json({ ok: true }, 200, origin);  // ikinci bildirim sayılmaz
  // İstemcinin ok:false beyanı yalnız kodu 'hata' yapar (önbellekten dönmez, yeniden üretilebilir) ve günlüğe düşer.
  // Kredi sayaçlarına (ozel_ok/ozel_hata) ve iadeye DOKUNMAZ: kodu zaten almış istemci beyanla fark iadesi alamaz;
  // iade yalnız sunucunun gördüğü hatalardan (LLM, denetim, tavan → hataSay) doğar.
  if (!body.ok && body.hata) console.log("aivideo sahne cizim hatasi", id, body.hata.slice(0, 80));
  if (k.kaynak === "llm" && k.aday && body.ok && TEKNIK_KOD.has(k.teknik) && !klipDamga(k.istem_surum)) {  // F14-3: klip kodu aday olmaz
    const r = await sonSatir(db, uid, k.proje_id);
    const at = r && atamaOku(r), oran = at?.oran || null, gd = GORSEL_KOD.has(at?.gd) ? at.gd : null;
    const deger = [k.kod, await sha(k.kod), k.teknik, oran, k.id, uid, Date.now()];
    let yazildi = false;
    if (gd) {  // F11b: aday kartını taşır (kutuphaneSec aynı kartı öne alır); 0040 yoksa F11 INSERT'ü
      try {
        await db.prepare(`INSERT OR IGNORE INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kaynak_kod_id, kaynak_user_id, created_at, gorsel_dil)
          VALUES (?, ?, ?, ?, 'aday', ?, ?, ?, ?)`).bind(...deger, gd).run();
        yazildi = true;
      } catch (e) { if (!semaEksik(e)) throw e; }
    }
    if (!yazildi) await db.prepare(`INSERT OR IGNORE INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, kaynak_kod_id, kaynak_user_id, created_at)
      VALUES (?, ?, ?, ?, 'aday', ?, ?, ?)`).bind(...deger).run();
  }
  if (k.kaynak === "kutuphane" && k.kutuphane_id) {
    await db.batch([
      db.prepare(`UPDATE aivideo_kutuphane SET ${body.ok ? "cizim_ok = cizim_ok + 1" : "cizim_hata = cizim_hata + 1"} WHERE id = ?`).bind(k.kutuphane_id),
      // Kendiliğinden gizleme istemci beyanına dayanır: tek hesabın tekrarlı ok:false'u yetmesin, en az 3 ayrı kullanıcı gereksin.
      db.prepare(`UPDATE aivideo_kutuphane SET durum = 'gizli', karar_at = ?, karar_admin = 0 WHERE id = ? AND durum = 'onayli' AND cizim_hata >= 3
        AND cizim_hata > cizim_ok AND (SELECT COUNT(DISTINCT user_id) FROM aivideo_sahne_kod WHERE kutuphane_id = ? AND durum = 'hata') >= 3`)
        .bind(Date.now(), k.kutuphane_id, k.kutuphane_id),
    ]);
  }
  return json({ ok: true }, 200, origin);
}
