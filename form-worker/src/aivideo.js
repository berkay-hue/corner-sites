// AI Video F3: POST /gen/aivideo (plan + revize). Bayrak AIVIDEO_ENABLED: "" yalnız yönetici, "6,12" önizleme listesi + yönetici,
// "1" herkes; kapalıysa 404. Kapı (index.js GATED): oturum + doğrulanmış e-posta; ayrıca Turnstile. Model çağrısı llm.js llmJson
// (ham fetch, output_config.format json_schema, effort low, tek deneme). Modelin çıktısı tek temizleyiciden (aivideoTemizle) geçer.
//
// Plan: aylık video_gorsel hakkı (gen_month 'vg') LLM'den ÖNCE ayrılır; aynı (kullanıcı, proje_id, gün) ikinci kez düşmez (avi
// anahtarı). Günlük: plan 6 (enterprise 20, 'avp'), GEN_USER_PER_DAY ('u') ve IP 40 ('avip'). Revize aylık haktan düşmez:
// kullanıcı günde 30 ('avr'), proje başına 12 (aivideo_proje, 0037). Aynı istem 24 saat önbellekte (aivideo_sonuc, 0037): isabet
// LLM çağırmaz, hak düşmez. Günlük USD tavanı (llm_ayar.gunluk_usd_tavan) aivideo_* satırlarının bugünkü maliyetiyle karşılaştırılır,
// %90'a varınca 503; fiyatı olmayan modelde çıkış token tavanı (gunluk_cikis_token_tavani, varsayılan 2.000.000) kullanılır.
// 0037 yoksa önbellek atlanır, revize 503 migration_pending; 0036 yoksa iki mod da 503 migration_pending.
// F9B İstem: kısa fikirden brif (konu, kitle, amaç, ton, tarz). Aylık haktan ve 'u'dan düşmez; kullanıcı günde 30 ('avs') + IP 60
// ('avsip', plan/revize'nin 'avip'inden ayrı). Ölçüm aivideo_istem; USD tavanının en çok %20'si (alt tavan; dolunca yalnız istem
// 503). Önbellek proje_id "~istem" (aivideo_sonuc mod CHECK plan|revize olduğundan mod='plan' yazılır: istatistikte
// proje_id != '~istem' süz; sıradaki göçte CHECK'e 'istem' eklenip yazım mod='istem' yapılacak). Turnstile yok.
// F11 yaratıcı kip (bayrak AIVIDEO_YARATICI, göç 0039): plan kip "yaratici" vg_yar düşer (standart vg_std; AV_KREDI_* ile kredi
// gösterimi), 1–3 sahne "ozel" olur. mod "sahne" o sahnenin çizim kodunu üretir (günlük 'avs2', plan başına ozel_plan+2 deneme,
// USD tavanının %50 alt tavanı), mod "sahne_sonuc" istemcinin çizim sonucunu alır (hiç çizilemezse fark bir kez iade). Ayrıntı aivideo-sahne.js.

import { sayiDuzelt } from "./aivideo-sayi.js";
export { sayiDuzelt };
import { K7_KABUK, K7_YAR_SURUM, K7_VIRAL_YAR_SURUM, K7_FIKIR_SURUM, KADRAJ, k7Acik, k7Semalar, k7Kayit, k7Son, icNotSil, k7KulMetin, k7Palet, karakterIstegi, konuAgirlik, anlatiTemiz, sahneK7Temizle } from "./aivideo-k7.js";  // F6: yalnız v.k7 yolunda
import { ISTEM_SURUM, ISTEM_FIKIR_SURUM, SISTEM_BLOK, SISTEM_YAR_BLOK, SISTEM_YAR7_BLOK, istemSistemiYar7, ORNEK_FILM_1, planMesaji, planMesajiYar, revizeMesaji, revizeMesajiYar, istemSistemi, istemSistemiYar, istemMesaji } from "./aivideo-istem.js";
import { yonetimMetinden } from "./aivideo-yonetim.js";
import { llmJson, LlmError } from "./llm.js"; import { tavanOzellikSql } from "./llm-usage.js";  // günlük USD tavanı süzgeci (aivideo_* + editor_ai)
import { siteConf } from "./sites.js";
import { SINIRSIZ, yoneticiMi } from "./plans.js"; import { hakKalemleri, hakIade, ayKalan, ekSonra } from "./hak-ek.js";  // 23.12 yönetici + ek hak
import { AIVIDEO_MODELLER } from "./platform.js";
import {
  json, fail, int, sha, counts, decr, noTable, trialOut, batchLater, turnstile, account, olcum,
  keyOf, genDay, ipPrefix, reserve, planCounts, sirayla,
} from "./generate.js";
import { OZEL_KOD_MAX, utf8Boy } from "./aivideo-sahne-kontrol.js";
import { kutuphanePlan, varlikSahneSuz, semaVarlik } from "./varlik.js";  // K5: yaratıcı planda kütüphane (mantık varlik.js / varlik-blok.js)
import { krediAyar, yaraticiAcik, yaraticiAta, yaraticiDeyim, yaraticiBugun, atamaUygula, iadeKontrol, sahne, sahneSonuc } from "./aivideo-sahne.js";
import { gelistir, benzer, begen, begeniler } from "./aivideo-turev.js";
import { klipYanit, klipAcik, klipDegistir, klipOku, klipGosterilir, KLIP_DEG_BODY } from "./aivideo-klip.js"; import { posttan, f18Acik } from "./aivideo-posttan.js";  // F18-2
import { puan, puanlar } from "./aivideo-puan.js"; import { PUAN_BAYRAK_SQL, puanBayrak } from "./aivideo-puan-ogren.js"; import { platformKod, etiketSiniri } from "./aivideo-platform.js";  // F13-2a bayraklar, F18-6 platform tablosu (yaprak modüller)
import { semaEksik, SEKIL_DILI, FOTO_HISSI, GORSEL_KOD, gorselBul, gorselSec, gorselTohum, gorselYaz, sonGorseller, konuIz } from "./aivideo-gorsel-dil.js"; import { viralKredi } from "./aivideo-viral-kota.js";  // F18-8
import { VIRAL_ISTEM_SURUM, VIRAL_YAR_SURUM, SISTEM_VIRAL_BLOK, planMesajiViral, planMesajiYarViral, SAHTE_KANCA, viralYapi, viralDus, viralIade, viralKanca, viralIsaretle, viralYanit, viralRed } from "./aivideo-viral-kanca.js"; import { viralPuan } from "./aivideo-viral-puan.js";  // F18-3 + F18-4 viral puanı (mod viralpuan)

// ---- sabitler ----
export const PALET = ["smc-amber", "gece", "kagit", "okyanus", "orman", "mono", "marka"];
// F9D1 hareket paketleri: sıra ve adlar sabit (istemci aivideo-sema.js ile birebir; ilk üçü eski projelerin tarzı).
export const TARZ = ["kinetik", "veri", "kurumsal", "neon", "editoryal", "brutal", "minimal", "pop", "sinematik", "retro", "organik"];
// Plan girdisinde ek değer: model katalogdan seçer (çıktı şemasında yok; film.tarz her zaman TARZ'dan biridir).
export const TARZ_OTO = "oto";
export const RUH = ["sakin", "enerjik", "kurumsal", "gerilim", "neseli"];
export const TUR = ["kinetic", "data", "diagram", "grid", "kapanis"];
export const BOLUM = ["hook", "build", "stop", "peak", "resolve"];
export const GECIS = ["cut", "flash", "flip", "flood", "iris", "whip", "push"];
export const KAMERA = ["sabit", "yaklas", "kay", "sars"];
export const EFEKT = ["yok", "sarkac", "spot", "uc_adim", "kapanis_hapi", "parcacik", "maske", "sayac", "halka"];
export const MOD = ["slam", "rise", "words", "chapter"];
export const GRAFIK = ["bars", "line", "count", "ring"];
export const AMAC = ["tanitim", "egitim", "duyuru", "kampanya", "marka"];
export const TON = ["samimi", "kurumsal", "enerjik", "sakin", "esprili"];
export const SURE = [15, 30, 45, 60];
export const ORAN = ["9:16", "1:1", "16:9"];
export const DIL = ["tr", "en"];
// F11 plan kipi: standart (hazır türler) | yaratici (seçilen sahneler özel kodla çizilir; kredi farkı)
export const KIP = ["standart", "yaratici", "viral"];  // F18-3 viral: yalnız plan yolu (f18Acik "viral"); revize standart gibi davranır

export const AV = Object.freeze({
  PLAN_GUN: 6, PLAN_GUN_ENT: 20, REVIZE_GUN: 30, REVIZE_PROJE: 12, IP_GUN: 40,
  PLAN_BODY: 4096, PLAN_YAR_BODY: 6144, MAX_TOK_PLAN: 4000, MAX_TOK_REVIZE: 1200, T_PLAN: 90000, T_REVIZE: 60000,
  ISTEM_GUN: 30, ISTEM_IP_GUN: 60, ISTEM_TAVAN_ORAN: 0.2, ISTEM_BODY: 2048, MAX_TOK_ISTEM: 1000, T_ISTEM: 30000,
  ONBELLEK_MS: 24 * 3600e3, TAVAN_ORAN: 0.9, USD_VARSAYILAN: 10, TOK_VARSAYILAN: 2000000,
  SAHNE: 40, SAHNE_HAM: 80, SATIR: 4, SATIR_KAR: 48, FLASH: 2,
  // F11 yaratıcı kip: sahne kodu çağrıları USD tavanının en çok yarısı; kullanıcı günde en çok SAHNE_GUN sahne kodu ('avs2'; F11c 30 → 120)
  SAHNE_TAVAN_ORAN: 0.5, SAHNE_GUN: 120, MAX_TOK_SAHNE: 2500, T_SAHNE: 60000, SAHNE_BODY: 1024, SONUC_BODY: 512, OZEL_SAYI: 3,
  // F11b: Geliştir günlük sınırı + gövde; beğeni listesi tavanı, kütüphane beğeni sinyali için hesap yaşı (gün), begen gövdesi
  GELISTIR_GUN: 20, GELISTIR_BODY: 8192, BEGENI_MAX: 200, BEGENI_SINYAL_GUN: 7, BEGEN_BODY: 1024,
  PUAN_GUN: 300, PUAN_BODY: 1024,  // F13-1 puanlama: kullanıcı başı günlük yazım (silme dahil; yönetim sınırsız), gövde sınırı
  // F11c (§2.3): yaratıcı planda tüm sahneler özel. SAHNE_GUN 'avs2' tavanı (etkin max = min(SAHNE_GUN, SAHNE_VIDEO × 'avyu'));
  // SAHNE_DENEME sahne başı deneme ('avsd'); YAR_YENIDEN ücretsiz yeniden plan proje/gün ('avyt'); SAHNE_KULLANICI_ORAN kullanıcı
  // başı sahne alt tavanı payı; SAHNE_USD_TAHMIN plan anı kapasite rezervasyonu (USD/sahne). OZEL_SAYI 3 yalnız Geliştir + eski istemci.
  MAX_TOK_PLAN_YAR: 6000, SAHNE_DENEME: 2, SAHNE_VIDEO: 20, YAR_YENIDEN: 1, SAHNE_KULLANICI_ORAN: 0.25, SAHNE_USD_TAHMIN: 0.06,
  // F11d §5: süre düzeltme yeniden çağrısı ilk plan çağrısıyla birlikte T_PLAN içinde kalır (istemci isteği 95 sn'de keser);
  // ilk çağrıdan sonra bu kadar süre kalmadıysa yeniden çağrı yapılmaz (kod sabiti; wrangler değişkeni değil)
  SURE_DUZELT_MIN_MS: 20000,
  YONETIM_TAVAN_KAT: 2,  // Berkay 18.12 "benimkini 2x, bu hesaba özel": yönetim (user_perms admin) ayrı günlük havuz, USD + token tavanı × 2 (tavanDurum)
});
// F11c: yaratıcı plan istem sürümü (yaratıcı önbellek anahtarına girer; standart ISTEM_SURUM "av1.3" değişmez)
// F11d: av1.3-y4 (sade yaratıcı şema; tur/bolum/tarz sunucuda). Eski y3 önbellek anahtarları kendiliğinden ıskalar.
// F11d-7: av1.3-y5 (Güvenlik: kullanıcının yazdığı iddia/garanti ifadeleri aynen kullanılır; yeni iddia uydurulmaz).
// F12-3: av1.3-y6 (yaratıcı şemada isteğe bağlı nesneler: sahnede çizilecek ≤3 somut nesne/kişi; sunucu ikon adına eşler).
// F12-5: av1.3-y7 (<brif> isteğe bağlı ana_mesajlar / zorunlu_ifadeler / gorsel_oneriler; gorsel kuralı 1–2 cümle + somut ana nesne).
export const YAR_SURUM = "av1.3-y7";
const VURUS0 = { kinetic: 4, data: 6, diagram: 6, grid: 6, kapanis: 4 };
const TUREV_MOD = new Map([["gelistir", gelistir], ["benzer", benzer], ["begen", begen], ["begeniler", begeniler]]);
export const PROJE_RE = /^[A-Za-z0-9_-]{8,64}$/;
const SABLON_RE = /^[a-z0-9-]{1,32}$/, HEX_RE = /^#[0-9a-f]{6}$/;
// F10 U3: kompozitör alanları (isteğe bağlı; istemci aivideo-sema.js ile birebir). FILM_SEMA'ya girmez (model üretmez).
export const H_GIRIS = ["solma", "yukselme", "dusme", "soldan", "sagdan", "buyume", "kuculme", "maske_silme", "harf_harf", "donme", "bulanik_netles"];
export const H_CIKIS = ["solma", "yukari_cik", "asagi_cik", "sola_kay", "saga_kay", "buyuyerek", "kuculerek", "maske_kapan", "dagilma", "bulaniklas"];
export const H_EGRI = ["dogrusal", "expoOut", "icDis", "geri", "elastik", "sekme", "basamak"];
export const H_KAMERA = ["yaklas", "uzaklas", "yatay_kay", "dikey_kay", "nefes", "egim", "sars"];
export const YONETIM = Object.freeze({ tempo: ["sakin", "orta", "hizli"], ton: ["ciddi", "samimi", "enerjik", "ilham"], vurgu: ["rakam", "urun", "fiyat", "musteri", "cta"],
  acilis: ["oto", "soru", "rakam", "sert"], kapanis: ["oto", "cta", "hap", "sessiz"] });
// tarzın kendi bpm aralığı (paket yapi.bpm ile aynı). Sema sınırı = [min(88, alt), max(140, üst)]; güvenli genel sınır 80–150.
export const TARZ_BPM = Object.freeze({ kinetik: [116, 140], veri: [96, 120], kurumsal: [86, 108], neon: [124, 148], editoryal: [84, 104], brutal: [120, 150],
  minimal: [80, 100], pop: [120, 136], sinematik: [86, 110], retro: [100, 124], organik: [88, 110] });
export const BPM_SINIR = Object.freeze([80, 150]);
// F11: tür harfi 'o' (özel sahne) + isteğe bağlı 7. alan: özel teknik kodları ("-" ya da en çok 3, virgüllü)
export const IMZA_RE = /^[kdrgco]{1,40}\|[cfpoiwu]{1,40}\|[koms-]{1,40}\|(sakin|orta|hizli)\|(soru|rakam|sert)\|(cta|hap|sessiz)(\|(-|[a-z]{2,3}(,[a-z]{2,3}){0,2})(\|g:[a-z]{2})?)?$/;
// F11 özel sahne: teknik kodu (aivideo-sahne-istem.js TEKNIK) ve sunucunun verdiği kod_id
const TEKNIK_RE = /^[a-z]{2,3}$/, KOD_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const kodIdGecerli = v => (Number.isSafeInteger(v) && v > 0) || (typeof v === "string" && KOD_ID_RE.test(v));

// ---- çıktı şeması (claude-api tool-use-concepts.md Structured Outputs: her nesnede additionalProperties:false; min/max/uzunluk
// kısıtları desteklenmez → sınırlar temizleyicide; oneOf/anyOf kullanılmaz) ----
const S = { type: "string" }, I = { type: "integer" }, N = { type: "number" }, B = { type: "boolean" };
const E = list => ({ type: "string", enum: list });
const O = (properties, required = Object.keys(properties)) => ({ type: "object", properties, required, additionalProperties: false });
const A = items => ({ type: "array", items });
const SAHNE_SEMA = O({
  tur: E(TUR), bolum: E(BOLUM), vurus: I, gecis: E(GECIS), kamera: E(KAMERA), efekt: E(EFEKT), satirlar: A(S), mod: E(MOD),
  grafik: O({ tip: E(GRAFIK), birim: S, noktalar: A(O({ e: S, d: N })), kaynakli: B }),
  dugumler: A(O({ e: S })), baglar: A(A(I)), kartlar: A(O({ b: S, a: S })), not: S,
}, ["tur", "bolum", "vurus", "gecis", "kamera", "efekt", "satirlar", "mod"]);
export const FILM_SEMA = O({
  v: I, baslik: S, dil: E(DIL), bpm: I, palet: E(PALET), tarz: E(TARZ), muzik: O({ ruh: E(RUH) }), renkler: A(S),
  sahneler: A(SAHNE_SEMA), aciklama: S, etiketler: A(S),
}, ["v", "baslik", "dil", "bpm", "palet", "tarz", "muzik", "sahneler", "aciklama", "etiketler"]);
export const FILM_SEMA_VIRAL = O({ ...FILM_SEMA.properties, kancalar: A(S) }, [...FILM_SEMA.required, "kancalar"]);  // F18-3 (FILM_SEMA baytları aynı)
// F11c yaratıcı kip: her sahne özel çizilir (seçim yok, ozel_aday kalktı); model sahne başına yazılana göre ne anlatıp
// göstereceğini tek cümleyle yazar (gorsel, sunucu ≤200 karaktere kırpar). additionalProperties:false korunur.
// F11d §4a: yaratıcı şema SAHNE_SEMA'dan türemez, sade: { satirlar, gorsel, vurus, veri? }. tur/bolum/gecis/kamera/efekt/mod ve
// film tarz/muzik/renkler modele gösterilmez; yedek çizim için sunucu yaraticiTamamla ile deterministik doldurur. veri isteğe bağlı
// (iç alanları da): grafik/dugumler+baglar/kartlar yedek türü belirler. Standart SAHNE_SEMA/FILM_SEMA/REVIZE_SEMA aynen kalır.
const VERI_SEMA_YAR = O({
  grafik: O({ tip: E(GRAFIK), birim: S, noktalar: A(O({ e: S, d: N })), kaynakli: B }), dugumler: A(O({ e: S })), baglar: A(A(I)), kartlar: A(O({ b: S, a: S })),
}, []);
// F12-3: nesneler isteğe bağlı (≤3 kısa ad); sunucu yalnız TR+EN eş anlam sözlüğüyle gerçek ikon adına eşler (aivideo-ikon-esle.js).
export const SAHNE_SEMA_YAR = O({ satirlar: A(S), gorsel: S, vurus: I, veri: VERI_SEMA_YAR, nesneler: A(S) }, ["satirlar", "gorsel", "vurus"]);
export const FILM_SEMA_YAR = O({ v: I, baslik: S, dil: E(DIL), bpm: I, palet: E(PALET), sahneler: A(SAHNE_SEMA_YAR), aciklama: S, etiketler: A(S) });
// F14-3 (bayrak arkasında, yalnız klip açık plan): sahne başına zorunlu klip = altta oynayacak stok video için insansız İngilizce sorgu
// (≤4 kelime; sahneTemizle küçültür/kırpar). Klip kapalıyken FILM_SEMA_YAR birebir gider.
export const SAHNE_SEMA_YARK = O({ satirlar: A(S), gorsel: S, vurus: I, veri: VERI_SEMA_YAR, nesneler: A(S), klip: S }, ["satirlar", "gorsel", "vurus", "klip"]);
export const FILM_SEMA_YARK = O({ v: I, baslik: S, dil: E(DIL), bpm: I, palet: E(PALET), sahneler: A(SAHNE_SEMA_YARK), aciklama: S, etiketler: A(S) });
export const FILM_SEMA_YAR_VIRAL = O({ ...FILM_SEMA_YAR.properties, kancalar: A(S) }, [...FILM_SEMA_YAR.required, "kancalar"]);  // Yaratıcı + Viral (YAR/YARK baytları aynı)
export const FILM_SEMA_YARK_VIRAL = O({ ...FILM_SEMA_YARK.properties, kancalar: A(S) }, [...FILM_SEMA_YARK.required, "kancalar"]);
export const REVIZE_SEMA = O({ sahneler: A(O({ i: I, sahne: SAHNE_SEMA })) });
export const REVIZE_SEMA_YAR = O({ sahneler: A(O({ i: I, sahne: SAHNE_SEMA_YAR })) });
export const { FILM_SEMA_YAR7, FILM_SEMA_YARK7, FILM_SEMA_YAR7_VIRAL, FILM_SEMA_YARK7_VIRAL, REVIZE_SEMA_YAR7 } = k7Semalar({ FILM_SEMA_YAR, FILM_SEMA_YARK, FILM_SEMA_YAR_VIRAL, FILM_SEMA_YARK_VIRAL, REVIZE_SEMA_YAR });  // F6
// İstem: enum'lar tek yerden (TARZ/AMAC/TON genişleyince şema ve sistem istemi kendiliğinden uyar)
export const ISTEM_SEMA = O({ konu: S, kitle: S, amac: E(AMAC), ton: E(TON), tarz: E(TARZ) });
export const ISTEM_SISTEM_BLOK = istemSistemi({ TARZ, AMAC, TON });
// F12-5: yaratıcı istem ayrı şema + ayrı blok (standart ISTEM_SEMA / ISTEM_SISTEM_BLOK bayt bayt aynı). Alanların hepsi zorunlu
// (structured outputs); sınırlar şemada değil istemTemizle/brifEkTemizle'de.
export const ISTEM_SEMA_YAR = O({
  konu: S, kitle: S, amac: E(AMAC), ton: E(TON), tarz: E(TARZ), ana_mesajlar: A(S), zorunlu_ifadeler: A(S), gorsel_oneriler: A(S), sekil_dili: E(SEKIL_DILI), foto_hissi: E(FOTO_HISSI),
});
export const ISTEM_SISTEM_YAR_BLOK = istemSistemiYar({ TARZ, AMAC, TON, SEKIL_DILI, FOTO_HISSI });
export const ISTEM_SISTEM_YAR7_BLOK = istemSistemiYar7({ TARZ, AMAC, TON, SEKIL_DILI, FOTO_HISSI });
const ISTEM_PROJE = "~istem";  // önbellek satırının proje_id'si (PROJE_RE ile hiç eşleşmez, gerçek projeyle çakışmaz)

// ---- metin ----
const BOSLUK_YAP = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
const SIL = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const duz = v => String(v).normalize("NFC").replace(BOSLUK_YAP, " ").replace(SIL, "").replace(/\s+/g, " ").trim();
// Çıktı metni: kod noktasıyla max'a kesilir, mümkünse kelime sınırında (kesilen kısmın ≥%60'ı kalıyorsa)
export function metin(v, max) {
  if (typeof v !== "string" && typeof v !== "number") return "";
  const s = duz(v), cp = [...s];
  if (cp.length <= max) return s;
  const k = cp.slice(0, max);
  const sp = k.lastIndexOf(" ");
  return (sp >= max * 0.6 ? k.slice(0, sp) : k).join("").trim();
}
// Girdi metni: kesilmez; sınır dışıysa null
function girdi(v, min, max) {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") return null;
  const s = duz(v), n = [...s].length;
  return n >= min && n <= max ? s : null;
}
const sec = (v, list, d = null) => {
  if (typeof v !== "string") return d;
  const s = v.normalize("NFC").trim().toLowerCase();
  return list.includes(s) ? s : d;
};
const kelime = s => (String(s).match(/\S+/g) || []).length;
// bpmSinir(tarz) → [alt, üst]: bilinmeyen tarzda bugünkü 88–140
export const bpmSinir = t => {
  const r = TARZ.includes(t) ? TARZ_BPM[t] : null;
  return r ? [Math.min(88, r[0]), Math.max(140, r[1])] : [88, 140];
};
// hareket adları büyük/küçük harf duyarlı (expoOut, icDis)
const ad = (v, list) => (typeof v === "string" && list.includes(v) ? v : null);
export function hareketTemizle(h) {
  if (!h || typeof h !== "object" || Array.isArray(h)) return null;
  const o = {}, g = ad(h.giris, H_GIRIS), c = ad(h.cikis, H_CIKIS), e = ad(h.egri, H_EGRI), k = ad(h.kamera_stil, H_KAMERA);
  if (g) o.giris = g;
  if (c) o.cikis = c;
  if (e) o.egri = e;
  if (k) o.kamera_stil = k;
  if (typeof h.ritim === "number" && Number.isFinite(h.ritim)) o.ritim = Math.round(clamp(h.ritim, 0.45, 0.85) * 100) / 100;
  return Object.keys(o).length ? o : null;
}
export function yonetimTemizle(y) {
  if (!y || typeof y !== "object" || Array.isArray(y)) return null;
  const o = {};
  for (const k of ["tempo", "ton"]) { const v = sec(y[k], YONETIM[k]); if (v) o[k] = v; }
  const vg = [];
  for (const x of Array.isArray(y.vurgu) ? y.vurgu.slice(0, 16) : []) { const v = sec(x, YONETIM.vurgu); if (v && !vg.includes(v)) vg.push(v); }
  if (vg.length) o.vurgu = vg;
  if (Number.isInteger(y.sahne_sayisi) && y.sahne_sayisi >= 4 && y.sahne_sayisi <= 14) o.sahne_sayisi = y.sahne_sayisi;
  for (const k of ["acilis", "kapanis"]) { const v = sec(y[k], YONETIM[k]); if (v) o[k] = v; }
  return Object.keys(o).length ? o : null;
}
export const tohumAl = v => (Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? v : null);

// ---- F10 U4: tohumlu yapı arketipi (istemdeki YAPI KURALLARI satırı) ----
// Tarz başına iskelet: paket yapi'nin (assets/aivideo-paket/<tarz>.js) sahne/acilis/kapanis/doruk alanlarıyla birebir
// (aivideo-yonetim.test.mjs denetler). doruk: peak merkezinin film oranı aralığı.
export const TARZ_YAPI = Object.freeze({
  kinetik: { sahne: [7, 11], acilis: ["sert", "rakam"], kapanis: ["cta", "hap"], doruk: [0.4, 0.55] },
  veri: { sahne: [6, 9], acilis: ["rakam", "soru"], kapanis: ["hap", "cta"], doruk: [0.45, 0.6] },
  kurumsal: { sahne: [5, 8], acilis: ["soru", "rakam"], kapanis: ["cta", "hap"], doruk: [0.4, 0.6] },
  neon: { sahne: [7, 12], acilis: ["sert"], kapanis: ["cta", "sessiz"], doruk: [0.35, 0.5] },
  editoryal: { sahne: [5, 8], acilis: ["soru", "rakam"], kapanis: ["hap", "sessiz"], doruk: [0.45, 0.6] },
  brutal: { sahne: [6, 10], acilis: ["sert", "rakam"], kapanis: ["cta", "sessiz"], doruk: [0.3, 0.45] },
  minimal: { sahne: [4, 7], acilis: ["soru"], kapanis: ["sessiz", "hap"], doruk: [0.45, 0.6] },
  pop: { sahne: [7, 11], acilis: ["sert", "soru"], kapanis: ["cta"], doruk: [0.35, 0.55] },
  sinematik: { sahne: [5, 8], acilis: ["soru", "sert"], kapanis: ["sessiz", "hap"], doruk: [0.5, 0.6] },
  retro: { sahne: [6, 10], acilis: ["rakam", "sert"], kapanis: ["cta", "hap"], doruk: [0.35, 0.55] },
  organik: { sahne: [5, 9], acilis: ["soru", "rakam"], kapanis: ["hap", "cta", "sessiz"], doruk: [0.4, 0.6] },
});
// süre → [en az, en çok] sahne. F11c: dışa açık (yaraticiYapi, Benzer ebeveyn sınırı ≤ SURE_SAHNE[60][1]); değerler F10 ile aynı.
export const SURE_SAHNE = Object.freeze({ 15: Object.freeze([4, 6]), 30: Object.freeze([5, 9]), 45: Object.freeze([6, 12]), 60: Object.freeze([7, 14]) });
// mulberry32: tohumdan deterministik dizi (Math.random/Date.now yok)
export const mulberry = t => () => {
  t = (t + 0x6d2b79f5) >>> 0;
  let x = Math.imul(t ^ (t >>> 15), 1 | t);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
// F11c (§1.2) yaratıcı sahne sayısı: [alt, ust] = SURE_SAHNE[sure] (bilinmeyen süre → 30). yonetim.sahne_sayisi (yonetimTemizle 4..14)
// varsa [alt, ust]'e kıstırılır; yoksa tohumlu alt + floor(r × (ust − alt + 1)). Saf ve deterministik. → { sahne, alt, ust }
export function yaraticiYapi(tohum, yonetim, sure) {
  const [alt, ust] = SURE_SAHNE[sure] || SURE_SAHNE[30];
  const ss = yonetim && typeof yonetim === "object" && Number.isInteger(yonetim.sahne_sayisi) ? yonetim.sahne_sayisi : null;
  const sahne = ss !== null ? Math.min(ust, Math.max(alt, ss)) : alt + Math.floor(mulberry(tohumAl(tohum) ?? 0)() * (ust - alt + 1));
  return { sahne, alt, ust };
}
// F11c (§1.2) model üst sınırdan fazla sahne döndürürse kırpma (aivideoTemizle'den ÖNCE): ilk ve son (kapanış) sahne korunur,
// fazlalık sondan ikinciden geriye doğru atılır; uyarı sahne_sayisi_kirpildi. Girdi değişmez, yeni dizi döner.
export function yaraticiKirp(sahneler, ust, uyarilar) {
  if (!Array.isArray(sahneler)) return sahneler;
  const n = sahneler.length;
  if (!Number.isInteger(ust) || ust < 2 || n <= ust) return sahneler.slice();
  uyarilar.push({ kod: "sahne_sayisi_kirpildi", gelen: n, ust });
  return [...sahneler.slice(0, ust - 1), sahneler[n - 1]];
}
// arketipSec(tohum, yonetim, tarz, sure, rakamVar) → { sahne, acilis, doruk:[%a,%b], kapanis, tempo?, bpm?, vurgu?, ton? }. Saf ve
// deterministik: rastgele seçimler hep aynı sırayla çekilir, yonetim yalnız üzerine yazar (aynı tohum = aynı iskelet). Sahne sayısı
// tarz aralığı ∩ süre aralığı (kesişim boşsa süre aralığı); açılış/kapanış tarz setinden (oto tarzda tüm set); brifte sayı yoksa
// rakam açılışı seçilmez. tempo/vurgu/ton yalnız yonetim'den; tempo bpm'i tarz aralığının üçte biri (istemci kompozitörüyle aynı formül).
export function arketipSec(tohum, yonetim, tarz, sure, rakamVar = true) {
  const r = mulberry(tohumAl(tohum) ?? 0), yn = yonetim && typeof yonetim === "object" ? yonetim : {}, ty = TARZ_YAPI[tarz] || null;
  const al = list => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
  const ss = SURE_SAHNE[sure] || SURE_SAHNE[30];
  const lo = ty ? Math.max(ss[0], ty.sahne[0]) : ss[0], hi = ty ? Math.min(ss[1], ty.sahne[1]) : ss[1];
  const [a, b] = lo <= hi ? [lo, hi] : ss;
  const sahne = a + Math.min(b - a, Math.floor(r() * (b - a + 1)));
  let ac = (ty ? ty.acilis : ["soru", "rakam", "sert"]).filter(x => rakamVar || x !== "rakam");
  if (!ac.length) ac = ["soru"];
  const acilis = al(ac), kapanis = al(ty ? ty.kapanis : ["cta", "hap", "sessiz"]);
  const d = ty ? ty.doruk : [0.35, 0.55], m = d[0] + r() * (d[1] - d[0]);
  const yuz = x => Math.round(clamp(x, 0.3, 0.6) * 20) * 5;
  const y = {
    sahne: yn.sahne_sayisi ?? sahne, acilis: yn.acilis && yn.acilis !== "oto" ? yn.acilis : acilis,
    doruk: [yuz(m - 0.08), yuz(m + 0.08)], kapanis: yn.kapanis && yn.kapanis !== "oto" ? yn.kapanis : kapanis,
  };
  const k = YONETIM.tempo.indexOf(yn.tempo);
  if (k >= 0) {
    y.tempo = yn.tempo;
    const bb = TARZ_BPM[tarz];
    if (bb) { const u = (bb[1] - bb[0]) / 3; y.bpm = [Math.ceil(bb[0] + k * u), Math.floor(bb[0] + (k + 1) * u - (k < 2 ? 1e-9 : 0))]; }
  }
  if (yn.vurgu?.length) y.vurgu = yn.vurgu.slice();
  if (yn.ton) y.ton = yn.ton;
  return y;
}

// Oto tarz yedeği: model geçerli tarz döndürmezse temizlenmiş filmin metninden deterministik paket (hep kinetik'e düşmez).
// FNV-1a 32; istemci aivideo-sema.js otoTarz ile birebir. kacin'dakiler (son kullanılanlar) mümkünse atlanır.
export function otoTarz(baslik, sahneler, kacin) {
  const k = Array.isArray(kacin) ? kacin : [];
  const aday = TARZ.filter(x => !k.includes(x));
  const liste = aday.length ? aday : TARZ;
  const s = String(baslik || "") + "|" + sahneler.map(x => x.satirlar.join(" ")).join("|");
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return liste[h % liste.length];
}

// Film tarzı: kullanıcı seçtiyse o; oto'da modelinki, ama model kacin'deki (son kullanılan) bir tarzı döndürdüyse ve başka aday
// varsa otoTarz (çeşitlilik sunucuda güvence; istemdeki not yalnız öneri). İstemci aivideo-sema.js filmTarz ile birebir.
export function filmTarz(hedef, raw, baslik, sahneler) {
  const t = sec(hedef.tarz, TARZ);
  if (t) return t;
  const k = Array.isArray(hedef.kacin) ? hedef.kacin : [];
  const m = sec(raw.tarz, TARZ);
  if (m && !(k.includes(m) && TARZ.some(x => !k.includes(x)))) return m;
  return otoTarz(baslik, sahneler, k);
}

// ---- sahne ----
const sayi = v => {
  const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+([.,]\d+)?$/.test(v.trim()) ? Number(v.trim().replace(",", ".")) : NaN;
  return Number.isFinite(n) ? Math.round(clamp(n, -1e12, 1e12) * 100) / 100 : null;
};
function satirlar(v, tr) {
  const a = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  const out = [];
  for (const x of a.slice(0, 16)) {
    const s = metin(x, AV.SATIR_KAR);
    if (s) out.push(tr ? metin(sayiDuzelt(s), AV.SATIR_KAR) : s);
    if (out.length >= AV.SATIR) break;
  }
  return out;
}
const tm = (v, max, tr) => { const s = metin(v, max); return tr && s ? metin(sayiDuzelt(s), max) : s; };

// x: modelin ham sahnesi. opt: { tr, kaynakli (brifte kaynaklı rakam var mı), ozelKapanis (F11c D: yaratıcı revizede kapanış özel kalır) }. Geçersizse null.
export function sahneTemizle(x, opt = {}) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  // F11 özel sahne (istemciden gelir; model üretmez): yedek türle temizlenir, ozel { teknik, yedek_tur, kod_id?, kod? } korunur.
  // Teknik geçersizse ya da yedek kapanışsa düz yedek sahne döner. kod yalnız istemci yuvarlaması için; sunucu modele/çıktıya koymaz.
  if (sec(x.tur, ["ozel"])) {
    const o = x.ozel && typeof x.ozel === "object" && !Array.isArray(x.ozel) ? x.ozel : {};
    const s = sahneTemizle(Object.assign({}, x, { tur: sec(o.yedek_tur, TUR, "kinetic"), ozel: undefined }), opt);
    if (!s) return null;
    const teknik = typeof o.teknik === "string" ? o.teknik.trim().toLocaleLowerCase("en-US") : "";
    if (!TEKNIK_RE.test(teknik) || (s.tur === "kapanis" && !opt.ozelKapanis)) return s;
    const oz = { teknik, yedek_tur: s.tur };
    if (kodIdGecerli(o.kod_id)) oz.kod_id = o.kod_id;
    if (typeof o.kod === "string" && o.kod && utf8Boy(o.kod) <= OZEL_KOD_MAX) oz.kod = o.kod;
    s.tur = "ozel"; s.ozel = oz; delete s.hareket;
    return s;
  }
  const tur0 = sec(x.tur, TUR);
  if (!tur0) return null;
  const v = Number(x.vurus);
  const s = {
    tur: tur0, bolum: sec(x.bolum, BOLUM, "build"),
    vurus: Number.isFinite(v) && v > 0 ? clamp(Math.round(v), 1, 32) : VURUS0[tur0],
    gecis: sec(x.gecis, GECIS, "push"), kamera: sec(x.kamera, KAMERA, "sabit"), efekt: sec(x.efekt, EFEKT, "yok"),
    satirlar: satirlar(x.satirlar, opt.tr), mod: sec(x.mod, MOD, "rise"),
  };
  if (tur0 === "data") {
    const g = x.grafik && typeof x.grafik === "object" && !Array.isArray(x.grafik) ? x.grafik : {};
    const noktalar = [];
    for (const p of Array.isArray(g.noktalar) ? g.noktalar.slice(0, 16) : []) {
      if (!p || typeof p !== "object") continue;
      const e = tm(p.e, 16, opt.tr), d = sayi(p.d);
      if (e && d !== null) noktalar.push({ e, d });
      if (noktalar.length >= 8) break;
    }
    if (noktalar.length) {
      const birim = metin(g.birim, 8);
      s.grafik = { tip: sec(g.tip, GRAFIK, "bars"), birim, noktalar, kaynakli: g.kaynakli === true && opt.kaynakli !== false };
    } else s.tur = "kinetic";
  } else if (tur0 === "diagram") {
    // baglar modelin dizinlerini gösterir: boş düğüm atılınca eski → yeni dizin eşlemesiyle çevrilir; atılan düğüme bağ düşer
    const dug = [], yeni = new Map(), ham = Array.isArray(x.dugumler) ? x.dugumler.slice(0, 16) : [];
    for (let j = 0; j < ham.length && dug.length < 5; j++) {
      const d = ham[j], e = d && typeof d === "object" ? tm(d.e, 24, opt.tr) : "";
      if (e) { yeni.set(j, dug.length); dug.push({ e }); }
    }
    if (dug.length >= 2) {
      const bag = [], gor = new Set();
      for (const b of Array.isArray(x.baglar) ? x.baglar.slice(0, 32) : []) {
        if (!Array.isArray(b) || b.length !== 2) continue;
        const p = Number.isInteger(b[0]) ? yeni.get(b[0]) : undefined, q = Number.isInteger(b[1]) ? yeni.get(b[1]) : undefined;
        if (p === undefined || q === undefined || p === q) continue;
        const k = p < q ? `${p}-${q}` : `${q}-${p}`;
        if (gor.has(k)) continue;
        gor.add(k); bag.push([p, q]);
        if (bag.length >= 8) break;
      }
      s.dugumler = dug; s.baglar = bag;
    } else s.tur = "kinetic";
  } else if (tur0 === "grid") {
    const kart = [];
    for (const k of Array.isArray(x.kartlar) ? x.kartlar.slice(0, 16) : []) {
      if (!k || typeof k !== "object") continue;
      const b = tm(k.b, 24, opt.tr), a = tm(k.a, 60, opt.tr);
      if (b) kart.push({ b, a });
      if (kart.length >= 4) break;
    }
    if (kart.length) s.kartlar = kart; else s.tur = "kinetic";
  }
  if ((s.tur === "kinetic" || s.tur === "kapanis") && !s.satirlar.length) return null;
  if (s.tur !== tur0 && !s.satirlar.length) return null;
  const not = metin(x.not, 200);
  if (not) s.not = not;
  const gorsel = metin(x.gorsel, 200); // F11c yaratıcı: sahnenin yazılana göre anlamı (boşsa alan yok; standart şemada hiç gelmez)
  if (gorsel) s.gorsel = gorsel;
  // F12-3 yaratıcı: çizilecek somut nesneler (yalnız dizgi, ≤24 kod noktası, boşlar atılır, en çok 3). İstemde serbest metin olarak
  // asla geçmez; sahne() bunları ikonEsle ile gerçek ikon adına çevirir, eşleşmeyen sessizce düşer.
  const nes = (Array.isArray(x.nesneler) ? x.nesneler.slice(0, 8) : []).filter(v => typeof v === "string").map(v => metin(v, 24)).filter(Boolean).slice(0, 3);
  if (nes.length) s.nesneler = nes;
  // F14-3 (yalnız klip açık planda gelir): stok klip sorgusu; küçük harf [a-z0-9], ≤4 kelime, ≤40 karakter (sözcük bütün). İstemci birebir.
  const kq = typeof x.klip === "string" ? x.klip.slice(0, 200).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).slice(0, 4) : [];
  while (kq.length && kq.join(" ").length > 40) kq.pop();
  if (kq.length) s.klip = kq.join(" ");
  if (opt.varlik === true && Number.isSafeInteger(x.varlik_id) && x.varlik_id > 0) s.varlik_id = x.varlik_id;  // K5: yalnız biçim; sahiplik/tür plan() varlikSahneSuz
  if (opt.k7 === true) sahneK7Temizle(x, s);  // F6: kadraj + karakterler; karakterli sahnede klip düşer
  const h = hareketTemizle(x.hareket);
  if (h) s.hareket = h;
  return s;
}

// okuma süresi: max(1,5 sn; 0,5 + 0,3 × kelime) → vuruş (60/bpm sn); satır + kart + düğüm kelimeleri
const sahneKelime = s => s.satirlar.reduce((n, x) => n + kelime(x), 0)
  + (s.kartlar || []).reduce((n, k) => n + kelime(k.b) + kelime(k.a || ""), 0) + (s.dugumler || []).reduce((n, d) => n + kelime(d.e), 0);
export const enAzVurus = (s, bpm) => clamp(Math.ceil(Math.max(1.5, 0.5 + 0.3 * sahneKelime(s)) * bpm / 60 - 1e-9), 1, 32);
const topla = a => a.reduce((x, y) => x + y, 0);
// Filmin okunan toplam kelimesi (enAzVurus ile aynı sayım); F11d süre düzeltme satırına girer
export const planKelime = film => topla((film?.sahneler || []).map(s => (Array.isArray(s?.satirlar) ? sahneKelime(s) : 0)));

// Vuruşları toplam hedef'e orantılı ölçekler (bpm sabit): her sahne [min[i], 32] içinde; yuvarlama farkı sondan başa birer vuruşla
// kapatılır (≤ 64 tur). zamanla'nın son aşaması ve yaratıcı süre kapısı ortak kullanır. Saf; yeni dizi döner.
export function vurusOlcekle(v0, min, hedef) {
  const B = topla(v0);
  const v = v0.map((x, i) => clamp(Math.round(x * hedef / B), min[i], 32));
  let fark = hedef - topla(v);
  for (let tur = 0; fark !== 0 && tur < 64; tur++) {
    let oldu = false;
    for (let i = v.length - 1; i >= 0 && fark !== 0; i--) {
      if (fark > 0 && v[i] < 32) { v[i]++; fark--; oldu = true; } else if (fark < 0 && v[i] > min[i]) { v[i]--; fark++; oldu = true; }
    }
    if (!oldu) break;
  }
  return v;
}

// Süre: önce enaz vuruşlar; hedefin ±%10'unda değilse bpm, sonra vuruş ölçeklemesi. { bpm, vurus[] }
function zamanla(sahneler, bpm0, T, uyarilar, sinir) {
  const ham = sahneler.map(s => s.vurus);
  const uygula = bpm => sahneler.map((s, i) => Math.max(ham[i], enAzVurus(s, bpm)));
  const icinde = (v, bpm) => !T || Math.abs(topla(v) * 60 / bpm - T) <= 0.1 * T + 1e-9;
  let bpm = bpm0, v = uygula(bpm);
  if (!icinde(v, bpm)) {
    const b2 = clamp(Math.round(topla(v) * 60 / T), sinir[0], sinir[1]);
    const v2 = uygula(b2);
    bpm = b2; v = v2;
    if (!icinde(v, bpm)) v = vurusOlcekle(v, sahneler.map(s => enAzVurus(s, bpm)), Math.round(T * bpm / 60));
  }
  if (!icinde(v, bpm)) uyarilar.push({ kod: "sure_hedef_disi", sure: Math.round(topla(v) * 60 / bpm * 10) / 10 });
  return { bpm, v };
}

// Doruk: tek peak, merkezi filmin %30–%60'ında. Birden çoksa %45'e en yakını kalır; dışındaysa aralıktaki en yakın sahneye taşınır.
function doruk(sahneler, uyarilar) {
  const B = topla(sahneler.map(s => s.vurus));
  let bas = 0;
  const m = sahneler.map(s => { const c = (bas + s.vurus / 2) / B; bas += s.vurus; return c; });
  const ok = i => m[i] >= 0.3 - 1e-9 && m[i] <= 0.6 + 1e-9;
  const yakin = list => list.reduce((a, i) => a < 0 || Math.abs(m[i] - 0.45) < Math.abs(m[a] - 0.45) ? i : a, -1);
  const pk = sahneler.map((s, i) => s.bolum === "peak" ? i : -1).filter(i => i >= 0);
  let p = pk.length ? (pk.some(ok) ? yakin(pk.filter(ok)) : yakin(pk)) : -1;
  for (const i of pk) if (i !== p) sahneler[i].bolum = i < p ? "build" : "resolve";
  if (p >= 0 && ok(p)) return;
  const aday = yakin(sahneler.map((s, i) => i).filter(i => i > 0 && sahneler[i].tur !== "kapanis" && ok(i)));
  if (aday < 0) { uyarilar.push({ kod: "doruk_disi" }); return; }
  if (p >= 0) sahneler[p].bolum = p < aday ? "build" : "resolve";
  sahneler[aday].bolum = "peak";
}

// Akış kuralları: ilk sahne hook + cut; en çok 2 flash; art arda parcacik yok
function akis(sahneler, i0 = 0, flash = 0) {
  sahneler.forEach((s, k) => {
    if (i0 + k === 0) { s.gecis = "cut"; s.bolum = "hook"; }
    if (s.gecis === "flash" && ++flash > AV.FLASH) s.gecis = "push";
    if (k > 0 && s.efekt === "parcacik" && sahneler[k - 1].efekt === "parcacik") s.efekt = "yok";
  });
}

const temsili = (sahneler, i0 = sahneler.map((_, i) => i)) => sahneler.flatMap((s, k) => s.grafik && !s.grafik.kaynakli ? [{ kod: "temsili_veri", sahne: i0[k] }] : []);

function renkler(v) {
  const out = [];
  for (const x of Array.isArray(v) ? v.slice(0, 16) : []) {
    const r = typeof x === "string" ? x.trim().toLowerCase() : "";
    if (HEX_RE.test(r) && !out.includes(r)) out.push(r);
    if (out.length >= 5) break;
  }
  return out;
}

// ---- F11d §4b: yaratıcı kipte yedek alanlar sunucuda ----
// Yaratıcı şema (SAHNE_SEMA_YAR) tur/bolum/gecis/kamera/efekt/mod ve film tarz/muzik taşımaz; yedek çizim (özel sahne çizilemezse)
// ve zamanlama için bunları sunucu deterministik doldurur. Kanca/doruk/CTA zorlaması YOK (akis/doruk/filmTarz yalnız standartta).
const VERI_ALAN = ["grafik", "dugumler", "baglar", "kartlar"];
const doluDizi = v => Array.isArray(v) && v.length > 0;
// Ham yaratıcı sahne → sahneTemizle'nin okuduğu biçim. tur'u zaten olan sahne (eski av1.3-y3 kaydı, şablon, özel) aynen geçer.
// veri.{grafik,dugumler,baglar,kartlar} üst düzeye açılır; tür: son sahne (satırı varsa) kapanış, yoksa verinin biçimi, yoksa kinetic.
// Geçersiz veri sahneTemizle'de kinetic'e düşer (bugünkü kural). Saf; girdi değişmez.
function yaraticiSahne(x, son) {
  if (!x || typeof x !== "object" || Array.isArray(x) || x.tur === "ozel" || TUR.includes(x.tur)) return x;
  const { veri, ...m } = x;
  const vd = veri && typeof veri === "object" && !Array.isArray(veri) ? veri : {};
  for (const k of VERI_ALAN) if (vd[k] !== undefined && vd[k] !== null) m[k] = vd[k];
  const g = m.grafik && typeof m.grafik === "object" && !Array.isArray(m.grafik);
  m.tur = son && doluDizi(m.satirlar) ? "kapanis" : g ? "data" : doluDizi(m.dugumler) ? "diagram" : doluDizi(m.kartlar) ? "grid" : "kinetic";
  return m;
}

// Temizlenmiş yaratıcı filmi tamamlar (yerinde; aynı nesneyi döndürür). Kurallar indeksle, deterministik:
// - son sahne satırı varsa kapanış (veri alanları düşer), sondan önceki kapanışlar kinetic; özel sahnenin türüne dokunulmaz
// - bolum: son sahne resolve, diğerleri build (hook/peak yok); gecis/kamera/efekt/mod nötr: push/sabit/yok/rise
// - film.tarz geçerli TARZ değilse "minimal", muzik.ruh geçerli değilse "kurumsal" (motor ikisini de ister)
export function yaraticiTamamla(film) {
  if (!film || typeof film !== "object" || !Array.isArray(film.sahneler)) return film;
  const n = film.sahneler.length;
  film.sahneler.forEach((s, i) => {
    if (!s || typeof s !== "object") return;
    const son = i === n - 1;
    if (son && s.tur !== "ozel" && doluDizi(s.satirlar)) { s.tur = "kapanis"; for (const k of VERI_ALAN) delete s[k]; }
    else if (!son && s.tur === "kapanis") s.tur = "kinetic";
    s.bolum = son ? "resolve" : "build";
    s.gecis = "push"; s.kamera = "sabit"; s.efekt = "yok"; s.mod = "rise";
  });
  film.tarz = sec(film.tarz, TARZ, "minimal");
  film.muzik = { ruh: sec(film.muzik && typeof film.muzik === "object" ? film.muzik.ruh : null, RUH, "kurumsal") };
  return film;
}

// F11d §5 süre kapısı (yalnız yaratıcı; plan() modeli bir kez yeniden çağırdıktan sonra). Film hâlâ [0,9T; 1,1T] dışındaysa vuruşlar
// vurusOlcekle ile orantılı ölçeklenir (bpm sabit): uzatma serbest (vuruş tavanı 32), kısaltma enAzVurus tabanını korur; tabana
// takılırsa sure_taban uyarısı + log. İçindeyse eski sure_hedef_disi uyarısı düşer. film/uyarilar yerinde değişir; { sure, icinde } döner.
// Not: aivideoTemizle'den geçmiş filmde zamanla aynı ölçeklemeyi (aynı bpm ile) zaten yapmıştır; kapı o filmde pratikte ölçer ve
// uyarıyı (sure_taban) ekler. Ölçekleme, zamanla'dan geçmemiş film (doğrudan çağrı) için güvencedir; kod tek yerde (vurusOlcekle).
export function yaraticiSureKapisi(film, T, uyarilar) {
  const sh = film?.sahneler, bpm = film?.bpm;
  if (!SURE.includes(T) || !Array.isArray(sh) || !sh.length || !(bpm > 0)) return { sure: null, icinde: true };
  const sure = () => topla(sh.map(s => s.vurus)) * 60 / bpm, icinde = () => Math.abs(sure() - T) <= 0.1 * T + 1e-9;
  const temizle = () => { for (let i = uyarilar.length - 1; i >= 0; i--) if (uyarilar[i]?.kod === "sure_hedef_disi") uyarilar.splice(i, 1); };
  if (!icinde()) {
    const v = vurusOlcekle(sh.map(s => s.vurus), sh.map(s => enAzVurus(s, bpm)), Math.round(T * bpm / 60));
    sh.forEach((s, i) => { s.vurus = v[i]; });
  }
  const t = Math.round(sure() * 10) / 10;
  temizle();
  if (icinde()) return { sure: t, icinde: true };
  uyarilar.push({ kod: "sure_hedef_disi", sure: t });
  if (t > T) { uyarilar.push({ kod: "sure_taban", sure: t }); console.log(`aivideo sure_taban ${t}/${T}`); }
  return { sure: t, icinde: false };
}

// Tek temizleyici. raw: modelin film nesnesi; hedef: { sure, dil, palet, tarz ("oto" = modelinki), kacin, renkler, kaynakli, yaratici }.
// F11d: hedef.yaratici === true → sade yaratıcı sahneler (yaraticiSahne), akis/doruk/filmTarz yok, yaraticiTamamla; standart yol aynen.
// → { ok, film, uyarilar } | { ok:false, neden }
export function aivideoTemizle(raw, hedef = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, neden: "bicim" };
  const uyarilar = [], yar = hedef.yaratici === true;
  const dil = sec(hedef.dil, DIL) || sec(raw.dil, DIL, "tr"), tr = dil === "tr";
  const opt = { tr, kaynakli: hedef.kaynakli !== false, ...(hedef.varlik === true ? { varlik: true } : {}), ...(hedef.k7 === true ? { k7: true } : {}) };
  const sahneler = [], ham = Array.isArray(raw.sahneler) ? raw.sahneler.slice(0, AV.SAHNE_HAM) : [];
  for (let k = 0; k < ham.length; k++) {
    const s = sahneTemizle(yar ? yaraticiSahne(ham[k], k === ham.length - 1) : ham[k], opt);
    if (s) sahneler.push(s);
    if (sahneler.length >= AV.SAHNE) break;
  }
  if (!sahneler.length) return { ok: false, neden: "sahne_yok" };
  if (yar) yaraticiTamamla({ sahneler }); else akis(sahneler);
  const T = SURE.includes(hedef.sure) ? hedef.sure : null;
  // başlık ve tarz zamanlamadan önce (satırlara bağlı; zamanlama satır değiştirmez): bpm sınırı tarza göre
  const baslik = tm(raw.baslik, 60, tr) || metin(sahneler[0].satirlar.join(" "), 60) || "AI video";
  // tarz aralığı yalnız kompozitörlü (tohumlu) filmde; tohumsuz (LLM ham çıktısı, şablon, eski proje) bugünkü 88–140
  // F11d: yaratıcıda tarz yalnız yedek çizim içindir: hedefinki, yoksa nötr "minimal" (model/otoTarz yok), bpm 88–140. İstemci
  // aivideo-sema.js ile birebir kalır; F11d-5: plan() yaratıcı girdiyi yaraticiNotr ile tarz "oto" yapar → film.tarz hep "minimal".
  const tarz = yar ? sec(hedef.tarz, TARZ, "minimal") : filmTarz(hedef, raw, baslik, sahneler), th = tohumAl(raw.tohum);
  const sinir = th !== null && !yar ? bpmSinir(tarz) : [88, 140];
  const b0 = Math.round(Number(raw.bpm));
  const { bpm, v } = zamanla(sahneler, clamp(Number.isFinite(b0) ? b0 : 120, sinir[0], sinir[1]), T, uyarilar, sinir);
  sahneler.forEach((s, i) => { s.vurus = v[i]; });
  if (!yar) doruk(sahneler, uyarilar);

  let palet = sec(hedef.palet, PALET) || sec(raw.palet, PALET, "smc-amber");
  let renk = [];
  if (palet === "marka") {
    renk = renkler(Array.isArray(hedef.renkler) && hedef.renkler.length ? hedef.renkler : raw.renkler);
    if (renk.length < 2) { palet = "smc-amber"; renk = []; uyarilar.push({ kod: "marka_renk_yok" }); }
  }
  const etiketler = [], gor = new Set(), eMax = etiketSiniri(hedef.platform);  // F18-6: platform varsa tablodan (≤8), yoksa 8 (eski çıktı)
  for (const x of Array.isArray(raw.etiketler) ? raw.etiketler.slice(0, 32) : []) {
    const e = metin(typeof x === "string" ? x.replace(/^[#\s]+/, "") : "", 24);
    const k = e.toLocaleLowerCase(tr ? "tr" : "en");
    if (e && !gor.has(k)) { gor.add(k); etiketler.push(e); }
    if (etiketler.length >= eMax) break;
  }
  const film = {
    v: 1, baslik, dil, bpm,
    palet, tarz,
    muzik: { ruh: sec(raw.muzik && typeof raw.muzik === "object" ? raw.muzik.ruh : null, RUH, "kurumsal") },
    ...(renk.length && { renkler: renk }),
    sahneler, aciklama: metin(raw.aciklama, 300), etiketler,
  };
  // F10 U3 kompozitör alanları: yalnız geçerliyse (eski projelerde yok; anahtar sırası değişmez)
  const yn = yonetimTemizle(raw.yonetim);
  if (th !== null) film.tohum = th;
  if (yn) film.yonetim = yn;
  if (typeof raw.imza === "string" && IMZA_RE.test(raw.imza)) film.imza = raw.imza;
  // F11b: görsel dil kartı yalnız katalogdaysa (yoksa anahtar eklenmez; sıra değişmez)
  if (typeof raw.gorsel_dil === "string" && GORSEL_KOD.has(raw.gorsel_dil)) film.gorsel_dil = raw.gorsel_dil;
  if (hedef.k7 === true && anlatiTemiz(raw.anlati)) film.anlati = anlatiTemiz(raw.anlati);  // F6
  uyarilar.push(...temsili(sahneler));
  return { ok: true, film, uyarilar };
}

// Revize akış kuralları (out i'ye göre sıralı). Sunucu yalnız gönderilen sahneleri görür; birleşik görünüm = dönen sahne,
// yoksa gönderilenin aslı. i=0 hook + cut (plan akis() ile aynı: başka i'deki hook'a dokunulmaz); tek peak (gönderilip dönmeyen peak öncelikli, yoksa dönenlerin ilki);
// flash en çok AV.FLASH (dönmeyen gönderilenlerin flash'ı önce sayılır); komşu i'lerde art arda parcacik yok.
function revizeAkis(out, gonderilen) {
  const donen = new Map(out.map(x => [x.i, x.sahne]));
  const kalan = [...gonderilen].filter(([i]) => !donen.has(i));
  let peak = kalan.find(([, s]) => s.bolum === "peak")?.[0] ?? out.find(x => x.i !== 0 && x.sahne.bolum === "peak")?.i ?? -1;
  let flash = kalan.filter(([, s]) => s.gecis === "flash").length;
  for (const { i, sahne: s } of out) {
    if (i === 0) { s.gecis = "cut"; s.bolum = "hook"; }
    if (s.bolum === "peak" && i !== peak) s.bolum = i < peak ? "build" : "resolve";
    if (s.gecis === "flash" && ++flash > AV.FLASH) s.gecis = "push";
    const komsu = k => donen.get(k) || gonderilen.get(k);
    if (s.efekt === "parcacik" && (komsu(i - 1)?.efekt === "parcacik" || (!donen.has(i + 1) && gonderilen.get(i + 1)?.efekt === "parcacik"))) s.efekt = "yok";
  }
}

// Revize: yalnız gönderilen i'ler, tekrarsız; vuruş film bpm'inde okuma süresine yükseltilir; akış kuralları revizeAkis'te.
// gonderilen: Map(i → temizlenmiş gönderilen sahne); oz: film_ozet.
// F11d: secenek.yaratici → yanıt REVIZE_SEMA_YAR biçimindedir (tur/bolum/gecis… yok, veri iç içe): yaraticiRevize ile tamamlanır,
// revizeAkis (hook/peak/flash zorlaması) uygulanmaz. Standart çağrı (3 argüman) aynen.
export function revizeTemizle(raw, gonderilen, oz, secenek = {}) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.sahneler)) return { ok: false, neden: "bicim" };
  const yar = secenek.yaratici === true;
  const tr = oz.dil === "tr", out = [], gor = new Set();
  for (const x0 of raw.sahneler.slice(0, AV.SAHNE_HAM)) {
    const x = yar ? yaraticiRevize(x0, gonderilen, oz.sahne_sayisi) : x0;
    if (!x || typeof x !== "object" || !Number.isInteger(x.i) || !gonderilen.has(x.i) || gor.has(x.i)) continue;
    const s = sahneTemizle(x.sahne, { tr, kaynakli: gonderilen.get(x.i)?.grafik?.kaynakli === true, ...(secenek.k7 === true ? { k7: true } : {}) });
    if (!s) continue;
    gor.add(x.i);
    s.vurus = Math.max(s.vurus, enAzVurus(s, oz.bpm));
    out.push({ i: x.i, sahne: s });
  }
  if (!out.length) return { ok: false, neden: "sahne_yok" };
  out.sort((a, b) => a.i - b.i);
  if (!yar) revizeAkis(out, gonderilen);
  return { ok: true, sahneler: out, uyarilar: temsili(out.map(x => x.sahne), out.map(x => x.i)) };
}

// F11d: yaratıcı revize öğesi ({ i, sahne: { satirlar, gorsel, vurus, veri? } }) → sahneTemizle biçimi. Eksik alanlar gönderilen
// (zaten tamamlanmış) sahneden kalıtılır; model gorsel yazmazsa gönderilenin tarifi kalır. Tür: filmin son sahnesi (n-1) kapanış,
// diğerleri verinin biçimi, yoksa gönderilen tür (kapanışsa kinetic). Yaratıcı Geliştir (aivideo-turev.js yaraticiDoldur) da bunu kullanır. Saf.
export function yaraticiRevize(x, gonderilen, n) {
  if (!x || typeof x !== "object" || !Number.isInteger(x.i) || !gonderilen.has(x.i) || !x.sahne || typeof x.sahne !== "object" || Array.isArray(x.sahne)) return x;
  const g = gonderilen.get(x.i), { veri, ...m } = x.sahne;
  const vd = veri && typeof veri === "object" && !Array.isArray(veri) ? veri : {};
  for (const k of VERI_ALAN) if (vd[k] !== undefined && vd[k] !== null) m[k] = vd[k];
  const veriTur = vd.grafik ? "data" : vd.dugumler ? "diagram" : vd.kartlar ? "grid" : null;
  const tur = x.i === n - 1 ? "kapanis" : TUR.includes(m.tur) && m.tur !== "kapanis" ? m.tur : veriTur || (g.tur !== "kapanis" ? g.tur : "kinetic");
  const sahne = { ...g, ...m, tur };
  if (typeof m.gorsel !== "string" || !m.gorsel.trim()) { if (typeof g.gorsel === "string") sahne.gorsel = g.gorsel; else delete sahne.gorsel; }
  return { ...x, sahne };
}

// ---- girdi doğrulama ----
// kacin: son kullanılan tarzlar (oto seçimde tekrar etmesin); en çok 3, yalnız TARZ, tekrarsız; geçersizler sessizce atılır.
function kacinGirdi(v) {
  const out = [];
  for (const x of Array.isArray(v) ? v.slice(0, 8) : []) {
    const t = sec(x, TARZ);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= 3) break;
  }
  return out;
}

// F11d-5: yaratıcı plan girdisi tarz paketinden bağımsız: tarz oto, kacin boş (kanonda [..., "oto", [], ...]). Saf, yeni nesne.
export const yaraticiNotr = v => ({ ...v, tarz: TARZ_OTO, kacin: [] });

// ---- F12-5: yaratıcı brif alanları (İstemi geliştir avf4 + plan gövdesi brif_ek) ----
// [adet, karakter]: model çıktısında da istemci gövdesinde de aynı temizleyici (fazlası kesilir/atılır, 400 yalnız tip/enum hatasında).
export const BRIF_SINIR = Object.freeze({ ana_mesajlar: [3, 80], zorunlu_ifadeler: [4, 48], gorsel_oneriler: [5, 50] });
const katla = s => duz(s).toLocaleLowerCase("tr");
// Kullanıcı ifadeleri (F11d-7) aynen: madde kaynak metnin (fikir/konu) alt dizgisi değilse atılır (Türkçe büyük/küçük harf duyarsız);
// eşleşirse kaynaktaki yazımıyla döner. Uzunluk katlamada değişirse (tr dışı özel harf) maddenin kendisi kalır.
function kaynaktaBul(m, kaynak) {
  const d = duz(kaynak), km = katla(m), kd = d.toLocaleLowerCase("tr");
  if (!km) return null;
  const i = kd.indexOf(km);
  if (i < 0) return null;
  return kd.length === d.length && km.length === m.length ? d.slice(i, i + m.length) : m;
}
// Liste birleştir: katlanmış hâliyle başka bir maddenin içinde geçen madde atılır (uzun olan kalır), en çok n.
function tekil(liste, n) {
  const out = [];
  for (const x of liste) {
    const k = katla(x);
    if (!k || out.some(o => katla(o).includes(k))) continue;
    for (let i = out.length - 1; i >= 0; i--) if (k.includes(katla(out[i]))) out.splice(i, 1);
    out.push(x);
  }
  return out.slice(0, n);
}
// Sunucu tarafı zorunlu ifade çıkarımı (modelden bağımsız). İki sınıf; önce güçlüler, kalan yere zayıflar (en çok 4 × 48):
//  güçlü: tırnak içi ifade; anahtar kelime ("ağrısız"; ücretsiz/bedava + sonraki kelime; garanti + önceki ≤2 kelime: "ömür boyu garanti");
//         %/para birimli sayı ("%20 indirim", "500 TL", "₺99"); sayı + anahtar isim ("3 taksit", "10 yıl garanti"); telefon (≥7 rakamlı dizi)
//  zayıf: sayı + sıradan kelime ("15 dakikada", "3 şube"); bağlaç/edat ("7 ve", "42 ile") sayılmaz
//  atılır: yalın sayı, yıl ("2025 yılında"), video/kitle meta birimi ("30 saniyelik", "25-35 yaş", "5 sahne")
// Sonuç hep kaynağın alt dizgisi (dizin aralığından kesilir). Tek tırnak yalnız kelime sınırında açılır/kapanır (İstanbul'da, Ali'nin ekleri tırnak sayılmaz).
const TIRNAK_RE = /["“”«»„]([^"“”«»„\n]{2,48})["“”«»„]|(?<![\p{L}\p{N}])[‘’']((?:[^‘’'\n]|(?<=[\p{L}\p{N}])['’](?=\p{L})){2,48}?)[‘’'](?![\p{L}\p{N}])/gu;
const TOK_RE = /%\s?\d+(?:[.,]\d+)*|\d+(?:[.,]\d+)*(?:\s?%)?|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)?|[^\s\p{L}\p{M}\d]/gu;
const KELIME_RE = /^[\p{L}\p{M}]/u, ZSAYI_RE = /^[%\d]/;
const TEL_RE = /(?<![\p{L}\p{N}])(?:\(|\+)?\d(?:[\d \-().]*\d)?(?![\p{L}\p{N}])/gu;
// telefon: ≥10 rakam ya da +/0/444 ile başlayan ≥7 rakam ("0212 555 12 34", "444 1 234"); "1.000.000" ve "2025-2026" telefon değildir
const telMi = s => { const r = s.replace(/\D/g, ""); return r.length >= 10 || (r.length >= 7 && /^(?:\(?\+|\(?0|444)/u.test(s)); };
const ANAHTAR_TEK = /^(?:ağrısız|acısız|sızısız|ücretsiz|bedava|garantili|sınırsız|kalıcı)$/u;
const ANAHTAR_ISIM = /^(?:garanti|garantisi|iade|indirim|indirimi|taksit|hediye|ücretsiz|bedava)$/u;
const PARA_RE = /^(?:tl|₺|lira|liraya|liradan|dolar|euro|avro|usd|eur|try|\$|€)$/u;
const META_RE = /^(?:saniye\p{L}*|sn|sahne\p{L}*|yaş\p{L}*|kare|fps|px|piksel)$/u;
const YIL_RE = /^(?:19|20)\d\d$/u;
// bağlaç/edat: "7 ve", "42 ile" zayıf ifade olmaz (yalın sayı gibi atılır)
const BAG_RE = /^(?:ve|veya|ya|ile|ila|ama|için|gibi|de|da|ki|mi|bir|bu|şu|o|en|daha|her|olan|olarak|kadar|arası|üzeri|altı)$/u;
function zorunluSinif(kaynak) {
  const guclu = [], zayif = [];
  if (typeof kaynak !== "string") return { guclu, zayif };
  const d = duz(kaynak);
  const ekle = (l, a, b) => { const x = d.slice(a, b).trim(); if ([...x].length >= 2 && [...x].length <= BRIF_SINIR.zorunlu_ifadeler[1]) l.push(x); };
  for (const m of d.matchAll(TIRNAK_RE)) { const g = m[1] ?? m[2], a = m.index + m[0].indexOf(g); ekle(guclu, a, a + g.length); }
  // telefon tek parça (boşluk/tire/parantezli); içindeki sayı belirteçleri ayrıca değerlendirilmez
  const tel = [];
  for (const m of d.matchAll(TEL_RE)) if (telMi(m[0])) { tel.push([m.index, m.index + m[0].length]); ekle(guclu, m.index, m.index + m[0].length); }
  const t = [...d.matchAll(TOK_RE)].map(m => ({ s: m[0], a: m.index, b: m.index + m[0].length, k: m[0].toLocaleLowerCase("tr") }))
    .filter(x => !tel.some(([a, b]) => x.a >= a && x.b <= b));
  const kelime = j => j >= 0 && j < t.length && KELIME_RE.test(t[j].s);
  const sayi = j => j >= 0 && j < t.length && ZSAYI_RE.test(t[j].s);
  for (let i = 0; i < t.length; i++) {
    if (sayi(i)) {
      let bas = i, son = i;
      // aralık: "25-35", "%20-30"
      if (t[i + 1] && /^[-–]$/u.test(t[i + 1].s) && t[i + 1].a === t[i].b && sayi(i + 2) && t[i + 2].a === t[i + 1].b) son = i + 2;
      const yuzde = t.slice(bas, son + 1).some(x => x.s.includes("%"));
      const once = t[i - 1] && PARA_RE.test(t[i - 1].k) && t[i - 1].b === t[i].a;  // "₺99", "$5"
      if (once) bas = i - 1;
      const j = son + 1;
      if (kelime(j) && META_RE.test(t[j].k)) { i = j; continue; }  // meta birim
      const para = t[j] && PARA_RE.test(t[j].k.split(/['’]/u)[0]);  // "2000 TL'ye"
      if (para) { ekle(guclu, t[bas].a, t[j].b); i = j; continue; }
      if (kelime(j) && ANAHTAR_ISIM.test(t[j].k)) { ekle(guclu, t[bas].a, t[j].b); i = j; continue; }
      if (kelime(j) && kelime(j + 1) && ANAHTAR_ISIM.test(t[j + 1].k)) { ekle(guclu, t[bas].a, t[j + 1].b); i = j + 1; continue; }
      if (yuzde || once) { ekle(guclu, t[bas].a, t[kelime(j) ? j : son].b); i = kelime(j) ? j : son; continue; }
      if (YIL_RE.test(t[i].s) && YIL_RE.test(t[son].s)) { i = son; continue; }  // yıl ("2025 yılında", "2025-2026"); "2000 TL" yukarıda para
      if (kelime(j) && !BAG_RE.test(t[j].k)) { ekle(zayif, t[bas].a, t[j].b); i = j; continue; }
      i = son;  // yalın sayı atılır
    } else if (ANAHTAR_TEK.test(t[i].k)) ekle(guclu, t[i].a, t[/^(?:ücretsiz|bedava)$/u.test(t[i].k) && kelime(i + 1) ? i + 1 : i].b);  // "ücretsiz kargo"
    else if (/^garanti/.test(t[i].k)) {
      let bas = i;
      while (bas > i - 2 && kelime(bas - 1) && !ANAHTAR_TEK.test(t[bas - 1].k)) bas--;
      ekle(guclu, t[bas].a, t[i].b);
    }
  }
  return { guclu, zayif };
}
export function zorunluCikar(kaynak) {
  const { guclu, zayif } = zorunluSinif(kaynak);
  return tekil([...guclu, ...zayif], BRIF_SINIR.zorunlu_ifadeler[0]);
}
const metinListe = (l, [n, max], min = 2) => {
  const out = [];
  for (const x of l) { const m = metin(x, max); if ([...m].length >= min) out.push(m); }
  return tekil(out, n);
};
// Görsel öneri: rakam içeren kelime (ve ardından gelen birim: "3 adet", "%50", "3D") silinir; 3 harften azı kalan madde atılır;
// logo / marka / gülen yüz (ve TR/EN eş anlamları) içeren madde atılır
const GORSEL_YASAK_RE = /logo|marka|brand|gülen\s*yüz|gulen\s*yuz|gülümseyen\s*yüz|smil|happy\s*face|emoji|emoticon|surat/u;
const GORSEL_BIRIM_RE = /^(?:%|tl|₺|\$|€|x|adet|tane|kg|gr?|ml|lt?|cm|mm|m)$/u;
export function gorselOnerTemizle(l) {
  const out = [];
  for (const x of Array.isArray(l) ? l : []) {
    if (typeof x !== "string") continue;
    const kel = duz(x).split(" "), kalan = [];
    for (let i = 0; i < kel.length; i++) {
      if (!/\p{Nd}/u.test(kel[i])) { kalan.push(kel[i]); continue; }
      if (kel[i + 1] && GORSEL_BIRIM_RE.test(kel[i + 1].toLocaleLowerCase("tr"))) i++;
    }
    const s = kalan.join(" ");
    if ((s.match(/\p{L}/gu) || []).length < 3 || GORSEL_YASAK_RE.test(s.toLocaleLowerCase("tr"))) continue;
    out.push(s);
  }
  return metinListe(out, BRIF_SINIR.gorsel_oneriler);
}
// Ortak temizleyici (istem çıktısı ve plan brif_ek): { ana_mesajlar, zorunlu_ifadeler, gorsel_oneriler, sekil_dili, foto_hissi }.
// zorunlu: önce sunucunun güçlü çıkarımı (garanti, %, para, tırnak…), sonra kaynakta geçen gelen maddeler (kaynak yazımıyla),
// en son zayıf çıkarım (sayı + sıradan kelime); en çok 4.
export function brifAlanTemizle(o, kaynak) {
  const liste = k => (Array.isArray(o?.[k]) ? o[k].filter(x => typeof x === "string") : []);
  const gelen = liste("zorunlu_ifadeler").map(x => metin(x, 200)).map(x => kaynaktaBul(x, kaynak)).filter(Boolean)
    .filter(x => [...x].length <= BRIF_SINIR.zorunlu_ifadeler[1]);
  const { guclu, zayif } = zorunluSinif(kaynak);
  return {
    ana_mesajlar: metinListe(liste("ana_mesajlar"), BRIF_SINIR.ana_mesajlar, 3),
    zorunlu_ifadeler: tekil([...guclu, ...gelen, ...zayif], BRIF_SINIR.zorunlu_ifadeler[0]),
    gorsel_oneriler: gorselOnerTemizle(liste("gorsel_oneriler")),
    sekil_dili: sec(o?.sekil_dili, SEKIL_DILI, "oto"), foto_hissi: sec(o?.foto_hissi, FOTO_HISSI, "yok"),
  };
}
const BRIF_EK_LISTE = ["ana_mesajlar", "zorunlu_ifadeler", "gorsel_oneriler"];
// Plan gövdesi brif_ek (yalnız yaratıcı; F12-6 istemcisi gönderir): yok/null → null. Nesne değilse, liste alanı dizi değilse ya da
// string olmayan madde içeriyorsa, sekil_dili/foto_hissi enum dışıysa → false (400 brif_ek). Bilinmeyen anahtar sessizce düşer,
// fazla/uzun maddeler brifAlanTemizle ile kesilir. Liste tavanı 4× (PLAN_YAR_BODY zaten sınırlar).
export function brifEkTemizle(b, konu) {
  if (b === undefined || b === null) return null;
  if (typeof b !== "object" || Array.isArray(b)) return false;
  for (const k of BRIF_EK_LISTE) {
    const l = b[k];
    if (l === undefined || l === null) continue;
    if (!Array.isArray(l) || l.length > BRIF_SINIR[k][0] * 4 || !l.every(x => typeof x === "string")) return false;
  }
  for (const [k, L] of [["sekil_dili", SEKIL_DILI], ["foto_hissi", FOTO_HISSI]]) {
    if (b[k] !== undefined && b[k] !== null && !L.includes(b[k])) return false;
  }
  return brifAlanTemizle(b, konu);
}
// plan(): yaratıcı v'ye brif alanları (brif_ek yoksa yalnız konudan zorunlu ifadeler; boş liste/oto/yok alan olarak eklenmez)
export function brifYar(v) {
  const t = v.brif_ek || { ...brifAlanTemizle({}, v.konu) };
  const o = { ...v };
  for (const k of BRIF_EK_LISTE) { if (t[k]?.length) o[k] = t[k]; else delete o[k]; }
  if (t.sekil_dili && t.sekil_dili !== "oto") o.sekil_dili = t.sekil_dili; else delete o.sekil_dili;
  if (t.foto_hissi === "his") o.foto_hissi = "his"; else delete o.foto_hissi;
  return o;
}
// Sadakat: her zorunlu ifade TEK bir sahnenin satırlarında (satırlar boşlukla birleşir) geçiyor mu (Türkçe katlamalı alt dizgi).
// Sahneler arası birleştirilmez: "10 yıl" sahne 1'de, "garanti" sahne 2'de ise ifade ekranda bütün görünmez → eksik.
export function sadakat(film, zorunlu) {
  const z = Array.isArray(zorunlu) ? zorunlu : [];
  const sahne = (film?.sahneler || []).map(s => katla((Array.isArray(s?.satirlar) ? s.satirlar : []).filter(x => typeof x === "string").join(" ")));
  const eksik = z.filter(x => { const k = katla(x); return !sahne.some(m => m.includes(k)); });
  return { gecen: z.length - eksik.length, toplam: z.length, eksik };
}
const brifYanit = (v, film) => (v.zorunlu_ifadeler?.length ? { brif: { zorunlu: v.zorunlu_ifadeler, sadakat: sadakat(film, v.zorunlu_ifadeler) } } : {});
const sekilAta = v => ({ ...(v.sekil_dili ? { sd: v.sekil_dili } : {}), ...(v.foto_hissi ? { fh: v.foto_hissi } : {}), ...(v.gorsel_oneriler?.length ? { go: v.gorsel_oneriler } : {}) });

function planGirdi(b) {
  const konu = girdi(b.konu, 3, 300);
  if (konu === null) return { field: "konu" };
  const kitle = girdi(b.kitle, 0, 120);
  if (kitle === null) return { field: "kitle" };
  const kaynakli_rakam = girdi(b.kaynakli_rakam, 0, 600);
  if (kaynakli_rakam === null) return { field: "kaynakli_rakam" };
  const en = (k, list, d) => b[k] === undefined || b[k] === null || b[k] === "" ? d : list.includes(b[k]) ? b[k] : undefined;
  // F11d §4c: yaratıcı kipte amaç/ton seçilmediyse boş kalır (varsayılan "tanitim"/"samimi" modele dayatılmaz); geçersiz değer yine 400
  const yarK = b.kip === "yaratici";
  const v = {
    konu, kitle, amac: en("amac", AMAC, yarK ? "" : "tanitim"), ton: en("ton", TON, yarK ? "" : "samimi"), kaynakli_rakam,
    sablon: b.sablon === undefined || b.sablon === null || b.sablon === "" ? "" : typeof b.sablon === "string" && SABLON_RE.test(b.sablon) ? b.sablon : undefined,
    sure: SURE.includes(b.sure) ? b.sure : undefined, oran: en("oran", ORAN, "9:16"), dil: en("dil", DIL, "tr"),
    tarz: b.tarz === undefined || b.tarz === null || b.tarz === "" || b.tarz === TARZ_OTO ? TARZ_OTO : sec(b.tarz, TARZ) || undefined, kacin: kacinGirdi(b.kacin), palet: en("palet", PALET, "smc-amber"),
    renkler: b.renkler === undefined || b.renkler === null ? [] : Array.isArray(b.renkler) && b.renkler.length <= 5 && b.renkler.every(r => typeof r === "string" && HEX_RE.test(r.trim().toLowerCase())) ? renkler(b.renkler) : undefined,
    // F10 U4: isteğe bağlı; geçersiz enum/sayı sessizce düşer (400 yok, eski istemci etkilenmez)
    // Konuya yazılan kurgu isteği ("hızlı, 5 sahne") de yonetim olur; formdaki açık seçim üstündür.
    yonetim: yonetimTemizle({ ...yonetimMetinden(konu), ...yonetimTemizle(b.yonetim) }), tohum: tohumAl(b.tohum),
    // F11: kip standart|yaratici (yok = standart). F11c [D#16]: ozel_sayi artık gönderilmez; gelirse gövde eski istemcidir
    // (eski sekme ≤3 özel sahne çizebilir): 400 yok, 1..OZEL_SAYI'ya kıstırılır (çöp → OZEL_SAYI), eski seçim yolu + ayrı önbellek.
    kip: b.kip === undefined || b.kip === null || b.kip === "" ? "standart" : KIP.includes(b.kip) ? b.kip : undefined,
    ...(b.ozel_sayi === undefined || b.ozel_sayi === null ? {} : {
      eski: true, ozel_sayi: Number.isInteger(b.ozel_sayi) ? Math.min(AV.OZEL_SAYI, Math.max(1, b.ozel_sayi)) : AV.OZEL_SAYI,
    }),
    // F11b: istemcinin son kartları (localStorage smc-av-dil); katalog dışı kod sessizce düşer, 400 yok, anahtara girmez
    gecmis_dil: Array.isArray(b.gecmis_dil) ? b.gecmis_dil.filter(k => GORSEL_KOD.has(k)).slice(0, 5) : [],
    ...(platformKod(b.platform) ? { platform: platformKod(b.platform) } : {}),  // F18-6: isteğe bağlı hedef platform; geçersiz sessizce düşer, yoksa v'ye anahtar girmez
  };
  for (const k of ["amac", "ton", "sablon", "sure", "oran", "dil", "tarz", "palet", "renkler", "kip"]) if (v[k] === undefined) return { field: k };
  // Yaratıcı + Viral: viral yalnız boolean, true yalnız yaratici/viral kiple; v'ye yalnız yaratıcıda girer (standart/düz viral kanonu aynı)
  if (b.viral !== undefined && b.viral !== null && (typeof b.viral !== "boolean" || (b.viral && !yarK && v.kip !== "viral"))) return { field: "viral" };
  if (yarK && b.viral === true) v.viral = true;
  // F6: "palet seçilmedi" işareti; marka rengi ya da açıkça seçilmiş palet varsa yok sayılır (k7 yoksa plan() siler, kanon aynı)
  if (yarK && b.paletSec === true && v.palet === "smc-amber" && !v.renkler.length) v.paletSec = true;
  // F12-5: brif_ek yalnız yaratıcıda okunur (standartta yok sayılır, v'ye anahtar girmez → standart kanon/istem aynı)
  if (yarK) {
    const be = brifEkTemizle(b.brif_ek, konu);
    if (be === false) return { field: "brif_ek" };
    if (be) v.brif_ek = be;
  }
  return { v };
}

// F11: revize yanıtında özel sahneyi geri sar (yeni tür yedek olur; kapanışa dönen sahne düz kalır). ozel: Map(i → { teknik, kod_id?, kapanis? })
// F11c D (inceleme F3): yaratıcı revizede (kapanis: true) kapanış da özel geri sarılır; standartta F11 gibi düz kalır.
export function ozelGeri(sahneler, ozel) {
  if (!ozel?.size) return sahneler;
  return sahneler.map(({ i, sahne: s }) => {
    const o = ozel.get(i);
    if (!o || (s.tur === "kapanis" && !o.kapanis)) return { i, sahne: s };
    const y = { ...s, tur: "ozel", ozel: { teknik: o.teknik, yedek_tur: s.tur, ...(o.kod_id ? { kod_id: o.kod_id } : {}) } };
    delete y.hareket;
    return { i, sahne: y };
  });
}

function revizeGirdi(b) {
  // F11c §1.4: kip isteğe bağlı; yoksa standart, bilinmeyen değer 400. Standart v'ye kip anahtarı girmez (kanon F10 ile aynı kalır).
  const kip = b.kip === undefined || b.kip === null || b.kip === "" ? "standart" : KIP.includes(b.kip) ? b.kip : null;
  if (kip === null) return { field: "kip" };
  const talimat = girdi(b.talimat, 1, 300);
  if (talimat === null) return { field: "talimat" };
  const o = b.film_ozet;
  if (!o || typeof o !== "object" || Array.isArray(o)) return { field: "film_ozet" };
  const baslik = girdi(o.baslik, 0, 60);
  const oz = {
    baslik, bpm: Number.isInteger(o.bpm) && o.bpm >= BPM_SINIR[0] && o.bpm <= BPM_SINIR[1] ? o.bpm : null, sure: SURE.includes(o.sure) ? o.sure : null,
    dil: DIL.includes(o.dil) ? o.dil : null, palet: PALET.includes(o.palet) ? o.palet : null, tarz: TARZ.includes(o.tarz) ? o.tarz : null,
    sahne_sayisi: Number.isInteger(o.sahne_sayisi) && o.sahne_sayisi >= 1 && o.sahne_sayisi <= AV.SAHNE ? o.sahne_sayisi : null,
  };
  if (Object.values(oz).some(x => x === null)) return { field: "film_ozet" };
  if (!Array.isArray(b.sahneler) || !b.sahneler.length || b.sahneler.length > AV.SAHNE) return { field: "sahneler" };
  // F6: k7 projesi sahnesinden tanınır (filmK7Duzelt her k7 sahnesine kadraj yazar); ayar sonradan kapansa da k7 istemiyle düzelir,
  // eski proje eski istem, şema ve damgayla kalır.
  const k7 = kip === "yaratici" && b.sahneler.some(x => KADRAJ.includes(x?.sahne?.kadraj));
  const gonderilen = new Map(), sahneler = [], ozel = new Map();
  for (const x of b.sahneler) {
    if (!x || typeof x !== "object" || !Number.isInteger(x.i) || x.i < 0 || x.i >= oz.sahne_sayisi || gonderilen.has(x.i)) return { field: "sahneler" };
    const s = sahneTemizle(x.sahne, { tr: oz.dil === "tr", kaynakli: x.sahne?.grafik?.kaynakli === true, ozelKapanis: kip === "yaratici", ...(k7 ? { k7: true } : {}) });
    if (!s) return { field: "sahneler" };
    delete s.hareket; // kompozitör alanı modele gitmez (istemci düzeltilen sahnede eski hareketi korur)
    // F11: özel sahne modele yedek türüyle gider (kod ne modele ne önbellek anahtarına girer); yanıtta ozelGeri ile geri sarılır
    if (s.tur === "ozel") {
      ozel.set(x.i, { teknik: s.ozel.teknik, ...(s.ozel.kod_id ? { kod_id: s.ozel.kod_id } : {}), ...(kip === "yaratici" ? { kapanis: true } : {}) });
      s.tur = s.ozel.yedek_tur; delete s.ozel;
    }
    gonderilen.set(x.i, s); sahneler.push({ i: x.i, sahne: s });
  }
  return { v: { talimat, film_ozet: oz, sahneler, ...(kip === "yaratici" ? { kip } : {}), ...(k7 ? { k7: true } : {}) }, gonderilen, ozel };
}

// ---- bayrak, tavan, önbellek ----
// ad: AIVIDEO_ENABLED (özellik) ya da AIVIDEO_YARATICI (F11 yaratıcı kip); ""=yalnız yönetim, "1"=herkes, "3,7"=bu kullanıcılar + yönetim
export async function bayrakAcik(c, uid, ad = "AIVIDEO_ENABLED") {
  const f = String(c.env[ad] ?? "").trim();
  if (f === "1") return true;
  if (f.split(",").map(x => x.trim()).filter(Boolean).includes(String(uid))) return true;
  return yonetimMi(c, uid);
}
// Yönetim test hesabı (user_perms admin; 16.12 Berkay "limit olmasın, deneyebilelim"): kullanıcı başı günlük/aylık AI Video sınırları
// (plan/revize/istem/sahne/geliştir sayaçları, aylık kredi, IP) uygulanmaz. Günlük USD tavanı kalır; 18.12'den beri ayrı havuz (tavanDurum).
export { SINIRSIZ };  // 23.12: değer plans.js'ten
export async function yonetimMi(c, uid) {  // 23.12: oturum satırı (c.acct/c.user) bu kullanıcıysa _yonetici (sessionUser EXISTS) sorgusuz; cron/başka kullanıcı eski sorgu
  for (const u of [c.acct?.user, c.user]) if (u && u.id === uid && u._yonetici !== undefined && u._yonetici !== null) return yoneticiMi(u);
  try {
    return Boolean(await c.db.prepare("SELECT 1 FROM user_perms WHERE user_id = ? AND perm = 'admin'").bind(uid).first());
  } catch (e) {
    if (noTable(e)) return false;
    throw e;
  }
}
// aylık kredi tavanı: yönetimde harcanan + plan büyüklüğü (en az 100) → kalan hiç bitmez, gösterim makul kalır
export const ayTavan = (P, vg, yon) => yon ? (Number(vg) || 0) + Math.max(P.yonetici ? 0 : Number(P.video_gorsel) || 0, 100) : P.video_gorsel;  // 23.12: P.yonetici'de video_gorsel SINIRSIZ → pay 100

// 0036 tabloları: ayarlar + bugünkü aivideo_* ve editor_ai (tavanOzellikSql) maliyeti (µUSD = token × USD/MTok, platform.js costCte ile aynı formül) ve fiyatsız
// modellerin çıkış tokeni. Tablo yoksa atar (çağıran 503 migration_pending). 18.12 kapsam: TAVAN_SQL anahtarı (sabit, ek sorgu/bind yok).
const tavanSql = kosul => `SELECT
  (SELECT deger FROM llm_ayar WHERE anahtar = 'gunluk_usd_tavan') AS tavan,
  (SELECT deger FROM llm_ayar WHERE anahtar = 'gunluk_cikis_token_tavani') AS tok_tavan,
  (SELECT deger FROM llm_ayar WHERE anahtar = 'aivideo_model') AS model, ${PUAN_BAYRAK_SQL},
  m.musd, m.musd_istem, m.musd_sahne, f.tok_fiyatsiz, f.tok_istem, f.tok_sahne
  FROM (SELECT SUM(l.tok_in * p.in_per_m + l.tok_out * p.out_per_m + l.cache_read * p.cr_per_m + l.cache_w5m * p.cw5_per_m + l.cache_w1h * p.cw1h_per_m) AS musd,
          SUM(CASE WHEN l.feature = 'aivideo_istem' THEN l.tok_in * p.in_per_m + l.tok_out * p.out_per_m + l.cache_read * p.cr_per_m + l.cache_w5m * p.cw5_per_m + l.cache_w1h * p.cw1h_per_m END) AS musd_istem,
          SUM(CASE WHEN l.feature = 'aivideo_sahne' THEN l.tok_in * p.in_per_m + l.tok_out * p.out_per_m + l.cache_read * p.cr_per_m + l.cache_w5m * p.cw5_per_m + l.cache_w1h * p.cw1h_per_m END) AS musd_sahne
     FROM llm_usage l JOIN llm_price p ON p.model = l.model AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
     WHERE l.day = ? AND ${tavanOzellikSql("l")}${kosul}) m,
  (SELECT SUM(l.tok_out) AS tok_fiyatsiz, SUM(CASE WHEN l.feature = 'aivideo_istem' THEN l.tok_out END) AS tok_istem,
          SUM(CASE WHEN l.feature = 'aivideo_sahne' THEN l.tok_out END) AS tok_sahne FROM llm_usage l
     WHERE l.day = ? AND ${tavanOzellikSql("l")}${kosul} AND NOT EXISTS (SELECT 1 FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)) f`;
export const TAVAN_SQL = (k => Object.freeze({ ortak: tavanSql(""), yonetim: tavanSql(` AND l.user_id IN ${k}`), diger: tavanSql(` AND l.user_id NOT IN ${k}`) }))("(SELECT up.user_id FROM user_perms up WHERE up.perm = 'admin')");
const sayiAyar = (v, d) => { const n = Number(v); return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : d; };

export async function tavanDurum(c, day, yon) {  // yon: true = yalnız yönetim satırları, tavan/tok × KAT; false = yönetim hariç; yoksa ortak (eski)
  const r = await c.db.prepare(TAVAN_SQL[yon === true ? "yonetim" : yon === false ? "diger" : "ortak"]).bind(day, day).first() || {};
  const kat = yon === true ? AV.YONETIM_TAVAN_KAT : 1, tavan = sayiAyar(r.tavan, AV.USD_VARSAYILAN) * kat, tok = sayiAyar(r.tok_tavan, AV.TOK_VARSAYILAN) * kat;
  const musd = Number(r.musd) || 0, fiyatsiz = Number(r.tok_fiyatsiz) || 0;
  const model = AIVIDEO_MODELLER.includes(r.model) ? r.model : c.env.GEN_MODEL;
  const dolu = tavan <= 0 || musd >= AV.TAVAN_ORAN * tavan * 1e6 || fiyatsiz >= AV.TAVAN_ORAN * tok;
  // İstem alt tavanı: aivideo_istem tavanın en çok ISTEM_TAVAN_ORAN'ını yer (istem çağrıları plan/revize bütçesini bitiremez)
  const istemDolu = dolu || (Number(r.musd_istem) || 0) >= AV.ISTEM_TAVAN_ORAN * tavan * 1e6 || (Number(r.tok_istem) || 0) >= AV.ISTEM_TAVAN_ORAN * tok;
  // F11 sahne kodu alt tavanı: aivideo_sahne en çok SAHNE_TAVAN_ORAN (dolunca istemci hazır türe düşer)
  const sahneDolu = dolu || (Number(r.musd_sahne) || 0) >= AV.SAHNE_TAVAN_ORAN * tavan * 1e6 || (Number(r.tok_sahne) || 0) >= AV.SAHNE_TAVAN_ORAN * tok;
  // F11c [D#8]: sahne alt tavanında kalan USD (aynı sorgudan; plan anı kapasite rezervasyonu)
  const sahneKalanUsd = (AV.SAHNE_TAVAN_ORAN * tavan * 1e6 - (Number(r.musd_sahne) || 0)) / 1e6;
  return { model, dolu, istemDolu, sahneDolu, sahneKalanUsd, musd, fiyatsiz, tavan, tok, bayrak: puanBayrak(r) };  // F13-2c: plan() yaraticiAta'ya geçirir (puan_kutuphane)
}

async function onbellekOku(c, uid, proje, hash) {
  try {
    const r = await c.db.prepare("SELECT sonuc FROM aivideo_sonuc WHERE user_id = ? AND proje_id = ? AND istem_hash = ? AND created_at > ?")
      .bind(uid, proje, hash, Date.now() - AV.ONBELLEK_MS).first();
    return r ? JSON.parse(r.sonuc) : null;
  } catch (e) {
    if (noTable(e) || e instanceof SyntaxError) return null;
    throw e;
  }
}
async function onbellekYaz(c, uid, proje, hash, mod, sonuc) {
  try {
    await c.db.prepare("INSERT OR REPLACE INTO aivideo_sonuc (user_id, proje_id, istem_hash, mod, sonuc, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(uid, proje, hash, mod, JSON.stringify(sonuc), Date.now()).run();
  } catch (e) {
    console.log("aivideo onbellek", e?.message?.slice(0, 80));
  }
}

export const sahteMi = env => env.GEN_PROVIDER === "fake" && Boolean(env.DEV_ORIGINS);
// Yalnız yerel geliştirme (canlıda DEV_ORIGINS yok): model çağrılmaz, örnek film/gönderilen sahneler döner; kaydet "fake"i yazmaz.
function sahte(mod, v) {
  const obj = mod === "plan" ? (v.kip === "viral" || v.viral === true ? { ...structuredClone(ORNEK_FILM_1), kancalar: [...SAHTE_KANCA[v.dil === "en" ? "en" : "tr"]] } : structuredClone(ORNEK_FILM_1)) : mod === "istem"
    ? { konu: v.fikir, kitle: v.dil === "en" ? "Small business owners" : "KOBİ sahipleri", amac: "tanitim", ton: "samimi", tarz: TARZ[0],
      ...(v.yar ? { ana_mesajlar: [v.fikir.slice(0, 80)], zorunlu_ifadeler: [], gorsel_oneriler: [], sekil_dili: "oto", foto_hissi: "yok" } : {}) }
    : { sahneler: v.sahneler };
  if (mod === "plan" && Array.isArray(v.kutuphane) && v.kutuphane.length && obj.sahneler.length > 1) { obj.sahneler[0].varlik_id = v.kutuphane[0].id; obj.sahneler[1].varlik_id = 2147483000; }  // K5: 1. sahne listedeki ilk öğe, 2. uydurma id (süzgeç düşürür)
  return { obj, usage: { input_tokens: 0, output_tokens: 0 }, model: "fake", ms: 0 };
}

// Revize çıktısı gönderilen sahne sayısıyla büyür (sahne başına ~150 token + zarf); 1 sahnede 1200, 40 sahnede plan tavanı 4000.
// thinking parametresi gönderilmez (plan kararı; between_tools yalnız claude-sonnet-5-5'te geçerli, model llm_ayar'dan seçilebilir).
export const revizeTok = k => clamp(200 + 150 * k, AV.MAX_TOK_REVIZE, AV.MAX_TOK_PLAN);

// ms: isteğe bağlı zaman aşımı (yalnız F11d süre düzeltme yeniden çağrısı verir; diğer çağrılarda varsayılanlar aynen)
const filmSemaSec = (v, yv) => v.k7 ? (v.klip === true ? (yv ? FILM_SEMA_YARK7_VIRAL : FILM_SEMA_YARK7) : yv ? FILM_SEMA_YAR7_VIRAL : FILM_SEMA_YAR7)
  : v.klip === true ? (yv ? FILM_SEMA_YARK_VIRAL : FILM_SEMA_YARK) : yv ? FILM_SEMA_YAR_VIRAL : FILM_SEMA_YAR;
async function modelCagir(c, mod, v, model, ms) {
  if (sahteMi(c.env)) return sahte(mod, v);
  if (mod === "istem") {
    return llmJson(c.env, c.io.fetch, {
      system: v.yar ? (v.k7 ? ISTEM_SISTEM_YAR7_BLOK : ISTEM_SISTEM_YAR_BLOK) : ISTEM_SISTEM_BLOK, user: istemMesaji(v), schema: v.yar ? ISTEM_SEMA_YAR : ISTEM_SEMA, maxTokens: AV.MAX_TOK_ISTEM, timeout: AV.T_ISTEM, model, tekDeneme: true,
    });
  }
  const plan = mod === "plan", yar = v.kip === "yaratici";
  if (plan && v.kip === "viral") return llmJson(c.env, c.io.fetch, { system: SISTEM_VIRAL_BLOK, user: planMesajiViral(v), schema: FILM_SEMA_VIRAL, maxTokens: AV.MAX_TOK_PLAN, timeout: ms || AV.T_PLAN, model, tekDeneme: true });  // F18-3 ayrı blok/mesaj/şema
  // F11c §1.4: yaratıcı kip (plan + revize) bağlamsız SISTEM_YAR_BLOK ile gider; standart istek baytları değişmez. yv: Yaratıcı + Viral plan (ek + kancalar)
  const yv = plan && yar && v.viral === true;
  return llmJson(c.env, c.io.fetch, {
    system: yar ? (v.k7 ? SISTEM_YAR7_BLOK : SISTEM_YAR_BLOK) : SISTEM_BLOK, user: plan ? (yv ? planMesajiYarViral(v) : yar ? planMesajiYar(v) : planMesaji(v)) : yar ? revizeMesajiYar(v) : revizeMesaji(v),
    schema: plan ? (yar ? (f => (Array.isArray(v.kutuphane) && v.kutuphane.length ? semaVarlik(f) : f))(filmSemaSec(v, yv)) : FILM_SEMA) : yar ? (v.k7 ? REVIZE_SEMA_YAR7 : REVIZE_SEMA_YAR) : REVIZE_SEMA,
    maxTokens: plan ? (yar ? AV.MAX_TOK_PLAN_YAR : AV.MAX_TOK_PLAN) : revizeTok(v.sahneler.length), timeout: ms || (plan ? AV.T_PLAN : AV.T_REVIZE), model, tekDeneme: true,
  });
}

// LlmError → [hata, durum, iade sınıfı]: "hepsi" faturalanmadı (her şey iade), "hak" faturalı olabilir (aylık hak + proje anahtarı iade)
function hataSinifi(err) {
  if (err.kind === "busy" || err.kind === "limit") return ["llm_busy", 503, "hepsi"];
  if (err.faturasiz) return ["llm_fail", 502, "hepsi"];
  if (err.why === "timeout") return ["llm_timeout", 503, "hak"];
  if (err.kind === "refusal") return ["refused", 422, "hak"];
  return ["invalid_output", 422, "hak"];
}

// ---- uç ----
// Uç bu istek için var mı: oturumlu → bayrak bu kullanıcıya açık ve site uç listesinde; oturumsuz → yalnız bayrak "1" (sonra 401).
// generate() (gövde/kökten/oturum kapılarından önce) ve index.js e-posta kapısı da bunu sorar: kapalı uç her yolda 404 verir.
// c: { env, db, origin, token } (account c.acct'e önbellekler)
export async function aivideoGorunur(c) {
  const a = await account(c);
  if (!a) return String(c.env.AIVIDEO_ENABLED ?? "").trim() === "1";
  return Boolean(siteConf(a.site).routes?.includes("POST /gen/aivideo")) && await bayrakAcik(c, a.user.id);
}

export async function aivideoRoute(c) {
  const { body, origin } = c;
  if (!(await aivideoGorunur(c))) return fail("not_found", 404, origin);
  const a = await account(c);
  if (!a) return fail("login_required", 401, origin);
  if (!a.P) return fail("not_ready", 503, origin);
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("bad_input", 400, origin, { field: "json" });
  if (body.mod === "istem") {
    if (c.size > AV.ISTEM_BODY) return fail("too_large", 413, origin);
    if (a.P.trial_ended) return fail("trial_ended", 403, origin, { plan: a.P.plan, ...trialOut(a.P) });
    if (a.P.plan === "demo" && !a.P.yonetici) return fail("plan", 402, origin, { need: "basic" });
    return istem(c, a);
  }
  if (body.mod === "posttan") return posttan(c, a); if (body.mod === "viralpuan") return viralPuan(c, a);  // F18-2 Posttan videoya: kapı (bayrak 404, 413, 403, 402) aivideo-posttan.js içinde; F18-4 viralpuan aynı kapı aivideo-viral-puan.js içinde
  if (body.mod === "sahne" || body.mod === "sahne_sonuc") {  // F11 yaratıcı kip (Turnstile yok; günlük 'avs2' + plan başına sınır)
    if (c.size > (body.mod === "sahne" ? AV.SAHNE_BODY : AV.SONUC_BODY)) return fail("too_large", 413, origin);
    if (a.P.trial_ended) return fail("trial_ended", 403, origin, { plan: a.P.plan, ...trialOut(a.P) });
    if (a.P.plan === "demo" && !a.P.yonetici) return fail("plan", 402, origin, { need: "basic" });
    return body.mod === "sahne" ? sahne(c, a) : sahneSonuc(c, a);
  }
  if (TUREV_MOD.has(body.mod)) {  // F11b (aivideo-turev.js, B): Geliştir / Benzerini yap / Beğen / Beğendiklerim
    const sinir = body.mod === "gelistir" ? AV.GELISTIR_BODY : body.mod === "benzer" ? AV.PLAN_YAR_BODY : AV.BEGEN_BODY;
    if (c.size > sinir) return fail("too_large", 413, origin);
    if (a.P.trial_ended) return fail("trial_ended", 403, origin, { plan: a.P.plan, ...trialOut(a.P) });
    if (a.P.plan === "demo" && !a.P.yonetici) return fail("plan", 402, origin, { need: "basic" });
    return TUREV_MOD.get(body.mod)(c, a);
  }
  if (body.mod === "puan" || body.mod === "puanlar") {  // F13-1 (aivideo-puan.js): herkese açık; deneme bitmiş/demo hesap da puanlar
    if (c.size > AV.PUAN_BODY) return fail("too_large", 413, origin);
    return body.mod === "puan" ? puan(c, a) : puanlar(c, a);
  }
  if (body.mod === "klip_degistir" || body.mod === "klip_oku") {  // F14-5 (aivideo-klip.js): değiştir = başka Pexels klibi; oku = yeniden açılışta kayıtlı klipler
    if (c.size > KLIP_DEG_BODY) return fail("too_large", 413, origin);
    if (a.P.trial_ended) return fail("trial_ended", 403, origin, { plan: a.P.plan, ...trialOut(a.P) });
    if (a.P.plan === "demo" && !a.P.yonetici) return fail("plan", 402, origin, { need: "basic" });
    return body.mod === "klip_oku" ? klipOku(c, a) : klipDegistir(c, a);
  }
  if (body.mod !== "plan" && body.mod !== "revize") return fail("bad_input", 400, origin, { field: "mod" });
  if (typeof body.proje_id !== "string" || !PROJE_RE.test(body.proje_id)) return fail("bad_input", 400, origin, { field: "proje_id" });
  // F12-5 inceleme: brif_ek yalnız yaratıcıda okunur → 6 KB yalnız yaratıcı (ve hep yaratıcı olan benzer) gövdeye; standart 4 KB kalır
  if (body.mod === "plan" && c.size > (body.kip === "yaratici" ? AV.PLAN_YAR_BODY : AV.PLAN_BODY)) return fail("too_large", 413, origin);
  if (a.P.trial_ended) return fail("trial_ended", 403, origin, { plan: a.P.plan, ...trialOut(a.P) });
  if (a.P.plan === "demo" && !a.P.yonetici) return fail("plan", 402, origin, { need: "basic" });
  return body.mod === "plan" ? plan(c, a) : revize(c, a);
}

async function ortak(c, a, mod, kanon, proje = c.body.proje_id) {
  const day = genDay(), yon = await yonetimMi(c, a.user.id);  // 18.12: tavan havuzu kapsamı; plan/revize bunu yeniden sorgulamaz
  let t;
  try { t = await tavanDurum(c, day, yon); } catch (e) { if (noTable(e)) return { yanit: fail("migration_pending", 503, c.origin) }; throw e; }
  const hash = await sha(`${ISTEM_SURUM}|${mod}|${t.model}|${kanon}`);
  return { day, t, yon, hash, hit: await onbellekOku(c, a.user.id, proje, hash) };
}

// ---- F11b görsel dil kartı (plan §1.3) ----
// Yalnız AIVIDEO_YARATICI açık kullanıcıda, önbellek kontrolünden SONRA (kanon ve önbellek değişmez; kart önbelleğe yazılmaz).
// Projenin kartı varsa o; yoksa tohumlu seçim: sunucunun son 5 projesi ∪ istemci gecmis_dil hariç. 0040 yoksa yalnız istemci geçmişi.
async function kartBelirle(db, uid, proje, day, v) {
  let r = null;
  try { r = await db.prepare("SELECT gorsel_dil FROM aivideo_gorsel WHERE user_id = ? AND proje_id = ?").bind(uid, proje).first(); }
  catch (e) { if (!semaEksik(e)) throw e; }
  if (GORSEL_KOD.has(r?.gorsel_dil)) return r.gorsel_dil;
  const haric = [...await sonGorseller(db, uid, 5, proje), ...(v.gecmis_dil || [])];
  // F11d-5: yaratıcıda tarz verilmez (şablona uygun kart önceliği yok; yalnız çeşitlilik/haric); standartta bugünkü gibi tarz ile.
  // Ek güvence: asıl nötrleştirme plan()'daki yaraticiNotr (v.tarz zaten "oto"; gorselSec oto'yu tarzsız sayar).
  return gorselSec(mulberry(await gorselTohum(uid, proje, day)), v.kip === "yaratici" ? (v.k7 ? { haric, agirlik: konuAgirlik(v.konu) } : { haric }) : { haric, tarz: v.tarz });
}
// aivideo_gorsel UPSERT'ü önceki deyimlerle (yaratıcı satırı) tek batch'te; 0040 yoksa yalnız önceki deyimler yazılır.
// ebeveyn: benzer çocuğunda ebeveyn proje (aivideo_gorsel.ebeveyn_id); imza istemci kompozisyonundan sonra begen ile yazılır.
async function kartKaydet(c, uid, proje, v, film, kart, onceki = [], ebeveyn = null) {
  const gy = gorselYaz(c.db, { uid, proje, gorsel_dil: kart, kip: v.kip === "yaratici" ? "yaratici" : "standart", tohum: Number.isInteger(film?.tohum) ? film.tohum : null,
    konu_iz: await konuIz(v.konu), ...(ebeveyn ? { ebeveyn_id: ebeveyn } : {}) });
  try { await c.db.batch([...onceki, gy]); }
  catch (e) { if (!semaEksik(e)) throw e; if (onceki.length) await c.db.batch(onceki); }
}
const kartYanit = (kod, dil) => { const k = gorselBul(kod); return { gorsel_dil: { kod, ad: dil === "en" ? k.ad_en : k.ad_tr } }; };

async function aylik(c, a, month) {
  try { return await planCounts(c.db, month, a.user.id, a.user, a.P); } catch (e) { if (noTable(e)) return null; throw e; }
}

// F11b Benzerini yap (plan §3.2-8): secenek.benzer doğrulanır (B'nin benzerGirdi'sinden sonra ikinci kapı; geçersizse 400 benzer).
// → { ebeveyn_id, cocuk_id, gorsel_dil, imza, imza6, alan (imza alanları), tarz, yonetim, teknikler, ebeveyn_hashler, uyari } | null
const UYARI_RE = /^[a-z_]{1,24}$/;
function benzerAl(b) {
  if (b === undefined || b === null) return null;
  if (typeof b !== "object" || !PROJE_RE.test(b.ebeveyn_id ?? "") || !PROJE_RE.test(b.cocuk_id ?? "") || b.ebeveyn_id === b.cocuk_id
    || !GORSEL_KOD.has(b.gorsel_dil) || typeof b.imza !== "string" || !IMZA_RE.test(b.imza)) return false;
  const alan = b.imza.split("|");
  return { ebeveyn_id: b.ebeveyn_id, cocuk_id: b.cocuk_id, gorsel_dil: b.gorsel_dil, imza: b.imza, imza6: alan.slice(0, 6).join("|"), alan,
    tarz: TARZ.includes(b.tarz) ? b.tarz : null, yonetim: b.yonetim && typeof b.yonetim === "object" ? b.yonetim : null,
    teknikler: Array.isArray(b.teknikler) ? b.teknikler.slice(0, 8) : [], ebeveyn_hashler: Array.isArray(b.ebeveyn_hashler) ? b.ebeveyn_hashler : [],
    uyari: typeof b.uyari === "string" && UYARI_RE.test(b.uyari) ? b.uyari : null };
}
// F11c §1.1/§1.3: yeni istemcide her sahne özel (hepsi:true, B1); eski istemci [D#16] hepsi olmadan bugünkü seçimle ≤ozel_sayi.
// ozelSayi köprüsü: B1'in hepsi gövdesi gelene kadar yer tutucu seçim yolu bugünkü gibi ≤3 seçer (B1 hepsi'de ozelSayi'yi yok sayar).
const ozelSecim = v => ({ hepsi: !v.eski, ozelSayi: v.ozel_sayi ?? AV.OZEL_SAYI });
const benzerAta = ben => ben ? { tercihTeknik: ben.teknikler, kutuphane: false, ebeveynHashler: ben.ebeveyn_hashler, eb: ben.ebeveyn_id } : {};
const benzerYanit = ben => ben ? { benzer: { ebeveyn_id: ben.ebeveyn_id, gorsel_dil: ben.gorsel_dil, imza: ben.imza }, ...(ben.uyari ? { uyari: ben.uyari } : {}) } : {};
// İskelet ipucu (F10 U7 yapi yolu): imzanın açılış (5.) ve kapanışı (6.), sahne sayısı (1. alan uzunluğu; süre aralığındaysa ve kullanıcı
// sayıyı açıkça istemediyse). v.iskelet = { turler, gecis, giris, tempo }: KURGU İSKELETİ satırı (aivideo-istem.js, B) bunu okur.
function iskeletUygula(v, ben) {
  const [turler, gecis, giris, tempo, acilis, kapanis] = ben.alan, ss = SURE_SAHNE[v.sure] || SURE_SAHNE[30];
  v.yapi.acilis = acilis;
  v.yapi.kapanis = kapanis;
  if (!v.yonetim?.sahne_sayisi && turler.length >= ss[0] && turler.length <= ss[1]) v.yapi.sahne = turler.length;
  v.iskelet = { turler, gecis, giris, tempo };
}

// F11b sözleşmesi (plan §0.3): dışa açık; benzer (aivideo-turev.js) doğrulanmış v ve secenek.benzer = { ebeveyn_id, cocuk_id,
// gorsel_dil, imza, tarz, yonetim, teknikler, ebeveyn_hashler, uyari? } ile çağırır. v verilmezse gövde planGirdi ile doğrulanır.
// benzer: kip zorla yaratıcı; kredi vg_ben, idempotans 'avb' (çocuk proje + gün); kart ebeveynin kartı (son 5 kontrolü yok); yonetim
// ebeveynden (F11d-5: tarz taşınmaz); iskelet ipucu imzadan (v.yapi açılış/kapanış/sahne + v.iskelet); sahne-kod kütüphanesi kapalı (K5 medya kütüphanesi ayrı: kutuphane:true); tercih ebeveyn teknikleri; yaratıcı satırı
// tur='benzer'; aivideo_gorsel.ebeveyn_id. kanon'a { benzer: { gd, imza6 } } yalnız benzer çağrısında eklenir (plan anahtarı değişmez).
// aivideo_turev durumunu (tamam/hata + sonuc) çağıran (B) bu yanıttan yazar.
export async function plan(c, a, v, secenek = {}) {
  const { env, db, body, origin, ip } = c;
  if (v === undefined) {
    const g = planGirdi(body);
    if (g.field) return fail("bad_input", 400, origin, { field: g.field });
    v = g.v;
  }
  const ben = benzerAl(secenek.benzer);
  if (ben === false) return fail("bad_input", 400, origin, { field: "benzer" });
  // F11d-5: benzerde ebeveynin tarzı taşınmaz (yaratıcı şablondan bağımsız); yalnız yonetim ebeveynden
  if (ben) { v = { ...v, kip: "yaratici", yonetim: ben.yonetim ?? v.yonetim }; delete v.viral; }  // benzer viral taşımaz (istem/kanon yaratıcıyla aynı)
  // F11d-5: yaratıcı kip şablon/tarz paketinden bağımsızdır: istemcinin tarz ve kacin'i (son stiller) yok sayılır, kanon, görsel dil
  // kartı (kartBelirle), temizleyici ve film.tarz (yedek çizim için hep "minimal") bunlardan etkilenmez. Standart v'ye dokunulmaz.
  if (v.kip === "yaratici") v = brifYar(yaraticiNotr(v));
  const uid = a.user.id, proje = ben ? ben.cocuk_id : body.proje_id, P = a.P;
  const yar = v.kip === "yaratici", vir = v.kip === "viral" || (yar && !ben && v.viral === true);  // Yaratıcı + Viral: yaratıcı yolu + viral hak/kanca, iki bayrak
  if (yar && !(await yaraticiAcik(c, uid))) return fail("not_found", 404, origin);
  if (vir && !(await f18Acik(c, uid, "viral"))) return fail("not_found", 404, origin);  // F18-3: AIVIDEO_F18.viral
  if (yar && await klipAcik(c, uid)) v = { ...v, klip: true };  // F14-3: klip kapısı (F14-2) açıksa plan şeması/istemi klip sorgusu ister
  // F6: k7 yalnız ayar açık + istemci kabuk 7 çizebiliyor; değilse istem, kanon ve damga bugünküyle bayt bayt aynı
  if (yar && !v.eski && body.kabuk === K7_KABUK && await k7Acik(c, uid, yonetimMi)) v = { ...v, k7: karakterIstegi(v.konu) };
  else if (v.paletSec) { v = { ...v }; delete v.paletSec; }
  const kt = yar ? await kutuphanePlan(c, a.user, a.site, body.kutuphane) : [];  // K5: liste boşsa v'ye hiçbir şey girmez (istek/şema/anahtar aynı)
  if (kt.length) v = { ...v, kutuphane: kt };
  if (v.platform && !(await f18Acik(c, uid, "platform"))) { v = { ...v }; delete v.platform; }  // F18-6: AIVIDEO_F18.platform kapalıysa yok sayılır
  if (vir) v = { ...v, platform: v.platform || "instagram" };  // F18-3: viral platformsuz olmaz (platform bayrağından bağımsız)
  if (yar && v.eski) console.log("aivideo eski_istemci"); // [D#16] uyumluluk dalı: 14 gün görülmezse kaldırılır (llm_usage ayrımı yok)
  // kacin yalnız oto'da istemi değiştirir (planMesaji); sabit tarzda anahtara girmez, önbellek isabeti boşa bölünmez.
  // F10 U4: tohum + yonetim anahtarda; tohumsuz istekte tohum bu özetten türer (aynı gövde = aynı iskelet = önbellek isabeti).
  const kanon = JSON.stringify([v.konu, v.kitle, v.amac, v.ton, v.kaynakli_rakam, v.sablon, v.sure, v.oran, v.dil, v.tarz, v.tarz === TARZ_OTO ? v.kacin : [], v.palet, v.renkler,
    v.tohum, v.yonetim, ...(yar ? (v.eski ? [v.kip, YAR_SURUM, "e"] : [v.kip, v.k7 ? K7_YAR_SURUM : YAR_SURUM]) : []), ...(v.k7 && v.paletSec ? [{ ps: 1 }] : []), ...(yar && v.brif_ek ? [{ be: v.brif_ek }] : []), ...(ben ? [{ benzer: { gd: ben.gorsel_dil, imza6: ben.imza6 } }] : []), ...(v.klip === true ? [{ k: 1 }] : []), ...(v.kutuphane ? [{ kt: v.kutuphane.map(x => [x.id, x.ad, x.etiket, x.tur]) }] : []), ...(vir ? [{ vr: yar ? (v.k7 ? K7_VIRAL_YAR_SURUM : VIRAL_YAR_SURUM) : VIRAL_ISTEM_SURUM }] : []), ...(v.platform ? [{ p: v.platform }] : [])]);  // standart kipte anahtar F10 ile aynı (eski önbellek geçerli)
  const o0 = await ortak(c, a, "plan", kanon, proje);
  if (o0.yanit) return o0.yanit;
  const { day, t, yon, hash } = o0, month = day.slice(0, 7);
  const U = yon ? SINIRSIZ : int(env.GEN_USER_PER_DAY, 40), PG = yon ? SINIRSIZ : P.plan === "enterprise" ? AV.PLAN_GUN_ENT : AV.PLAN_GUN, IPG = yon ? SINIRSIZ : AV.IP_GUN;
  const [uK, avpK, idK, ipK, yK, ytK, yuK, bK] = await Promise.all([keyOf(env, day, "u", uid), keyOf(env, day, "avp", uid), keyOf(env, day, "avi", `u:${uid}:${proje}`),
    keyOf(env, day, "avip", ipPrefix(ip)), keyOf(env, day, "avy", `u:${uid}:${proje}`), keyOf(env, day, "avyt", `${uid}|${proje}`), keyOf(env, day, "avyu", `${uid}`),
    ...(ben ? [keyOf(env, day, "avb", `u:${uid}:${proje}`)] : [])]);
  const pc = await aylik(c, a, month);
  if (!pc) return fail("migration_pending", 503, origin);
  let { m, off, ek } = pc; const mmax = ayTavan(P, m.vg, yon);  // 23.12 ek = ek hak bakiyesi (hak-ek.js; plan kredisi bitince düşer)
  const n = await counts(db, day, { u: uK, avp: avpK, idem: idK, avip: ipK, ...(yar ? { avy: yK } : {}), ...(yar && !ben ? { avyt: ytK } : {}), ...(ben ? { avb: bK } : {}) });
  let odendi = ben ? n.avb >= 1 : n.avy >= 1;  // yaratıcı/benzer bu proje için bugün ödendi mi (isabet ücretsiz)
  let ekK = ek.vg;  // ek bakiye (ayrılınca reserve sonrası kalan)
  const kalan = (vg, nn) => ({ ay: ayKalan(mmax, vg, ekK), gun: Math.max(0, Math.min(PG - nn.avp, U - nn.u)) });
  const K = krediAyar(env);
  const kredi = (harcanan, vg) => ({ kredi: { harcanan: harcanan * K.birim, kalan: ayKalan(mmax, vg, ekK) * K.birim } });
  // F11 yaratıcı: 0039 yoksa LLM'den önce 503 (hak düşmez)
  if (yar) {
    try { await db.prepare("SELECT 1 FROM aivideo_yaratici WHERE user_id = ? AND proje_id = ? AND day = ?").bind(uid, proje, day).first(); }
    catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  }
  // F11c [D#9]: ödenmiş yaratıcı projede (avy) her yeniden plan, isabet dahil, 'avyt' ile sayılır (max YAR_YENIDEN). Hak ayrılamazsa
  // yeniden plan ücretlidir (vg_yar yeniden; avy/avyt'ye dokunmaz, yeni ücretsiz hak açmaz). Standart ve benzer kipte davranış aynı.
  const avytIt = { name: "avyt", kind: "avyt", key: ytK, inc: 1, max: AV.YAR_YENIDEN };
  let yenidenHak = false, ucretliYeniden = false;
  if (yar && !ben && odendi) {
    yenidenHak = n.avyt < AV.YAR_YENIDEN && (await reserve(db, day, [avytIt])).ok;
    if (!yenidenHak) { ucretliYeniden = true; odendi = false; }
  }
  const avytIade = async yanit => { if (yenidenHak) await batchLater(c.ctx, db, decr(db, day, [avytIt])); return yanit; };

  // F11 D: yaratıcı isabet yalnız bu proje için BUGÜN yaratıcı ödendiyse ('avy') ücretsizdir. Önbellek 24 saat, atama satırı güne bağlı:
  // gün dönümünde isabet ödemesiz yeni satır + sahne hakkı açmasın; avy yoksa normal (ücretli) plan yoluna düşer.
  if (o0.hit?.film && (!yar || odendi)) {
    const yanit = { ok: true, film: o0.hit.film, uyarilar: o0.hit.uyarilar || [], ...(o0.hit.yapi ? { yapi: o0.hit.yapi } : {}), kalan: kalan(m.vg, n), charged: false, onbellek: true };
    const d = vir && !yon ? await viralDus(c, a, proje, () => avytIade()) : null;  // F18-3: isabet de proje başına günlük viral hakkı ister (bugün ödendiyse tekrar:true)
    if (d && !d.ok) return viralRed(d.hata, origin, kalan(m.vg, n));  // yaratıcı+viral: ayrılan yeniden plan hakkını viralDus geri verdi (hata/istisnada da)
    if (vir) Object.assign(yanit, { kip: "viral", ...(o0.hit.kanca_b ? { kanca_b: o0.hit.kanca_b } : {}), viral: viralYanit(d) });
    // F11b: isabette de kart seçilir ve yazılır (bayrak kapalıysa yanıt F11 ile aynı)
    const kart = ben ? ben.gorsel_dil : yar || await yaraticiAcik(c, uid) ? await kartBelirle(db, uid, proje, day, v) : null;
    if (!yar) {
      if (!kart) return json(yanit, 200, origin);
      await kartKaydet(c, uid, proje, v, yanit.film, kart);
      yanit.film.gorsel_dil = kart;
      return json({ ...yanit, ...kartYanit(kart, v.dil) }, 200, origin);
    }
    // isabet: bugünkü atama bu filme uyuyorsa aynısı, yoksa yeni atama ücretsiz kaydedilir (vg 0, iade hakkı doğmaz)
    const bugun = await yaraticiBugun(db, uid, proje, day);
    let ozel = bugun ? atamaUygula(yanit.film, bugun) : null;
    const onceki = [];
    if (!ozel) {
      const y = await yaraticiAta(c, { uid, proje, day, film: yanit.film, ...ozelSecim(v), oran: v.oran, dil: v.dil, brif: { konu: v.konu, rakam: v.kaynakli_rakam, kitle: v.kitle, amac: v.amac, ton: v.ton }, gd: kart, ...benzerAta(ben), sekil: sekilAta(v), kb: t?.bayrak, kyon: yon, ...(v.k7 ? { k7: { abarti: v.k7.abarti, anlati: yanit.film.anlati || v.k7.anlati } } : {}) });
      onceki.push(yaraticiDeyim(db, { uid, proje, day, vg: 0, atama: y.atama, ...(ben ? { tur: "benzer" } : {}) }));
      ozel = y.ozel;
    }
    await kartKaydet(c, uid, proje, v, yanit.film, kart, onceki, ben?.ebeveyn_id);
    yanit.film.gorsel_dil = kart;
    const kl = await klipYanit(c, { uid, proje, day, n: yanit.film.sahneler.length, acik: v.klip === true, brif: [v.konu, v.kitle, v.kaynakli_rakam, v.brif_ek, v],
      varlik: v.kutuphane ? await varlikSahneSuz(db, uid, a.site, yanit.film.sahneler) : [] });  // K5: önbellekteki varlık sonradan silinmiş olabilir  // F14-2: kapı kapalıysa {} (yanıt aynı)
    return json({ ...yanit, kip: "yaratici", ozel, ...kredi(0, m.vg), ...kartYanit(kart, v.dil), ...benzerYanit(ben), ...brifYanit(v, yanit.film), ...kl }, 200, origin);
  }
  if (t.dolu) return avytIade(fail("daily_usd_cap", 503, origin));

  // Proje anahtarı (avi) yalnız BAŞARILI faturalı plandan sonra konur: işaret varsa bu proje bugün aylık haktan düşmüştür, plan
  // ücretsizdir. Uçuşta olan bir isteğin işaretine binilmez (o istek reddedilip iade alırsa bu istek bedava kalırdı). İşaretsiz eşzamanlı
  // istekler ayrı ayrı hak ayırır (her biri boş yer ister); işareti ikinci koyan kendi hakkını iade eder → proje başına günde tek düşüm.
  // F11: standart vg_std (bugün bu proje düştüyse 0); yaratıcı vg_yar, bugün standart ödendiyse yalnız fark, yaratıcı ödendiyse 0 ('avy').
  const ayrildi = n.idem >= 1;
  const inc = vir && !yar ? 0 : !yar ? (ayrildi ? 0 : K.vg_std) : odendi ? 0 : ben ? K.vg_ben : ucretliYeniden || !ayrildi ? K.vg_yar : K.vg_yar - K.vg_std;
  const tohum = v.tohum ?? (parseInt(hash.slice(0, 8), 16) >>> 0);
  // F11c §1.2: yaratıcıda arketip yok; sahne sayısı yalnız süreden (yonetim.sahne_sayisi aralığa kıstırılır)
  const yYapi = yar ? (y0 => vir ? viralYapi(y0, v, y0.ust) : y0)(yaraticiYapi(tohum, v.yonetim, v.sure)) : null;  // Yaratıcı + Viral: sahne ≤3 sn, yaratıcı üst sınırı içinde
  // F11c [D#8] kapasite rezervasyonu: ödemeden (kredi + avy/avyu) ÖNCE sahne alt tavanında N sahnelik yer yoksa 503 (aynı tavanDurum okuması)
  if (yar && inc > 0) {
    const N = v.eski ? Math.min(yYapi.sahne, v.ozel_sayi ?? AV.OZEL_SAYI) : yYapi.sahne;
    if (t.sahneDolu || !(t.sahneKalanUsd >= N * AV.SAHNE_USD_TAHMIN)) return fail("yaratici_kapasite", 503, origin, { oneri: "standart" });
  }
  const hakK = () => hakKalemleri({ month, uid, kind: "vg", inc, m: m.vg, off: off.vg, mmax, ek: ek.vg, sinirsiz: yon }); let hk = hakK();  // 23.12: önce plan, bitince ek (karma bölünür); yetmezse 402
  if (inc > 0 && !hk) {
    if (yar) return fail("kredi_yetersiz", 402, origin, { kind: "video_gorsel", gerek: inc * K.birim, kalan_kredi: ayKalan(mmax, m.vg, ek.vg) * K.birim, kalan: kalan(m.vg, n) });
    return fail("quota", 402, origin, { kind: "video_gorsel", kalan: kalan(m.vg, n) });
  }
  const full = n.avp + 1 > PG ? "plan" : n.u + 1 > U ? "user" : n.avip + 1 > IPG ? "ip" : null;
  if (full) return avytIade(fail("daily_limit", 429, origin, { scope: full, kalan: kalan(m.vg, n) }));

  if (!(await turnstile(env, c.io.fetch, body.ts, ip))) return avytIade(fail("bot", 403, origin));

  const it = {
    mo: hk.kalemler[0],  // hak kalemleri (inc 0 ise yok): mo (+ ek)
    avy: { name: "avy", kind: "avy", key: yK, inc: 1, max: 1 },
    avb: { name: "avb", kind: "avb", key: bK, inc: 1, max: 1 },
    avyu: { name: "avyu", kind: "avyu", key: yuK, inc: 1, max: 1e9 },  // kullanıcı başı ödenen yaratıcı video (sınırsız); avs2 tavanı buna bağlı (B)
    idem: { name: "idem", kind: "avi", key: idK, inc: 1, max: 1 },
    avp: { name: "avp", kind: "avp", key: avpK, inc: 1, max: PG },
    u: { name: "u", kind: "u", key: uK, inc: 1, max: U },
    avip: { name: "avip", kind: "avip", key: ipK, inc: 1, max: IPG },
  };
  const hak = inc > 0 ? [...hk.kalemler] : [], gunluk = [it.avp, it.u, it.avip];
  let r = await reserve(db, day, [...hak, ...gunluk]);
  if (!r.ok && inc > 0 && hk.kaynak !== "plan" && r.failed.every(x => x === "mo" || x === "ek")) {  // 23.12 (inceleme #2): ek/karma mo iyimser kilidi araya giren vg üretimiyle düştü → bir kez yeniden oku + kur (producePlan kalıbı)
    const pc2 = await aylik(c, a, month); if (pc2) ({ m, off, ek } = pc2); hk = hakK();
    if (hk) { hak.splice(0, hak.length, ...hk.kalemler); it.mo = hk.kalemler[0]; ekK = ek.vg; r = await reserve(db, day, [...hak, ...gunluk]); }
  }
  if (yenidenHak) hak.push(avytIt);  // LLM hatasında ücretsiz yeniden plan hakkı da iade
  if (!r.ok) {
    await avytIade();
    if (!hk || r.failed.includes("mo") || r.failed.includes("ek")) { ekK = 0;
      if (yar) return fail("kredi_yetersiz", 402, origin, { kind: "video_gorsel", gerek: inc * K.birim, kalan_kredi: 0, kalan: kalan(mmax, n) });
      return fail("quota", 402, origin, { kind: "video_gorsel", kalan: kalan(mmax, n) });
    }
    const scope = r.failed.includes("avp") ? "plan" : r.failed.includes("u") ? "user" : "ip";
    return fail("daily_limit", 429, origin, { scope, kalan: kalan(m.vg, n) });
  }
  let charged = inc > 0, odenen = inc;
  let vg = charged ? r.n.mo + off.vg : m.vg; ekK = ekSonra(r, ek.vg);
  const hakGeri = k => { const g = hakIade(hk.kalemler, k); for (const i of g) if (i.ek) ekK += i.inc; return decr(db, day, g); };  // kısmi/tam kredi iadesi (ek payı önce)
  const nn = { avp: r.n.avp, u: r.n.u };
  const dus = vir && !yon ? await viralDus(c, a, proje, () => batchLater(c.ctx, db, decr(db, day, [...hak, ...gunluk]))) : null;  // F18-3: LLM'den önce (yaratıcı+viral: kredi ve yeniden plan hakkı da geri; düz viralde hak boş)
  if (dus && !dus.ok) return viralRed(dus.hata, origin, kalan(m.vg, n));

  v.yapi = yar ? yYapi : arketipSec(tohum, v.yonetim, v.tarz, v.sure, Boolean(v.kaynakli_rakam) || /\d/.test(v.konu));
  if (vir && !yar) v.yapi = viralYapi(v.yapi, v, AV.SAHNE);  // F18-3 A3: sahne ≤3 sn (yaratıcıda yYapi içinde)
  if (ben) iskeletUygula(v, ben);
  let o, err, temiz;
  const t0 = Date.now();  // F11d §5: süre düzeltme çağrısının kalan süresi bundan ölçülür
  try {
    o = await modelCagir(c, "plan", v, t.model);
  } catch (e) {
    err = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error");
  }
  let olculdu = false, kancaB = null;
  if (o && yar) {
    // F11c §1.2: üst sınırı aşan sahneler temizlemeden ÖNCE kırpılır (ilk ve kapanış korunur); tohum verilmez (bpm 88–140, tarz aralığı
    // bağlam sayılır); modelin tarzı yok sayılır; F11d-5: v.tarz hep oto → film.tarz nötr "minimal" (yalnız yedek çizim/müzik). n < alt kabul edilir, yalnız uyarı.
    // F11d §4b: yaratici: true → sade sahneler (tur/bolum/teknik alanlar sunucuda türer, akis/doruk yok).
    const yTemizle = (oo, ku, ob = v.k7 ? icNotSil(oo.obj, k7KulMetin(v), ku) : oo.obj) => k7Son(v, aivideoTemizle(ob && typeof ob === "object" ? { ...ob, sahneler: yaraticiKirp(ob.sahneler, v.yapi.ust, ku), tarz: undefined, yonetim: v.yonetim } : ob,
      { sure: v.sure, dil: v.dil, palet: v.paletSec ? k7Palet(oo.obj?.palet, v.konu) : v.palet, tarz: v.tarz, kacin: v.kacin, renkler: v.renkler, kaynakli: Boolean(v.kaynakli_rakam), yaratici: true, ...(v.kutuphane ? { varlik: true } : {}), ...(v.k7 ? { k7: true } : {}), platform: v.platform }));
    let ku = [];
    temiz = yTemizle(o, ku);
    if (!temiz.ok) err = new LlmError("fail", temiz.neden, o.usage, { model: o.model, ms: o.ms });
    else {
      // F11d §5 süre kapısı: toplam hedefin ±%10'u dışındaysa plan BİR kez düzeltme mesajıyla yeniden istenir (her çağrı ayrı olcum
      // satırı); hedefe yakın olan tutulur, sonra yaraticiSureKapisi orantılı ölçekler. Yeniden çağrı hatası ilk planı bozmaz.
      const sureOf = f => topla(f.sahneler.map(s => s.vurus)) * 60 / f.bpm, uzak = f => Math.abs(sureOf(f) - v.sure);
      if (SURE.includes(v.sure) && !sahteMi(c.env) && uzak(temiz.film) > 0.1 * v.sure + 1e-9) {  // sahte yanıt hep aynı: yeniden çağrı yok
        await olcum(c, "aivideo_plan_yar", uid, o, null);
        olculdu = true;
        const gelen = Math.round(sureOf(temiz.film));
        // İstemci isteği 95 sn'de keser: iki çağrı birlikte T_PLAN'ı aşmaz (ikinci çağrının zaman aşımı kalan süredir); kalan
        // SURE_DUZELT_MIN_MS'den azsa ya da günlük USD/token tavanı (ilk çağrı ölçüldükten sonra) dolduysa yeniden çağrı yok.
        const kalanMs = AV.T_PLAN - (Date.now() - t0);
        let atla = kalanMs < AV.SURE_DUZELT_MIN_MS ? "sure" : null;
        if (!atla) {
          try { if ((await tavanDurum(c, day, yon)).dolu) atla = "tavan"; }
          catch (e) { console.log("aivideo sure_yeniden tavan", e?.message?.slice(0, 60)); atla = "tavan"; }  // ilk plan geçerli; hata onu bozmaz
        }
        if (atla) console.log(`aivideo sure_yeniden_atla ${atla} ${gelen}/${v.sure}`);
        else {
          let o2 = null, e2 = null;
          try { o2 = await modelCagir(c, "plan", { ...v, sure_duzelt: { gelen, kelime: planKelime(temiz.film) } }, t.model, kalanMs); }
          catch (e) { e2 = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error"); }
          const ku2 = [];
          const t2 = o2 ? yTemizle(o2, ku2) : null;
          if (o2 && !t2.ok) e2 = new LlmError("fail", t2.neden, o2.usage, { model: o2.model, ms: o2.ms });
          await olcum(c, "aivideo_plan_yar", uid, o2, e2);
          console.log(`aivideo sure_yeniden ${gelen}/${v.sure} ${t2?.ok ? Math.round(sureOf(t2.film)) : "hata"}`);
          if (t2?.ok && uzak(t2.film) < uzak(temiz.film)) { temiz = t2; ku = ku2; o = o2; }
        }
      }
      if (vir) {  // Yaratıcı + Viral: hakem kazananı SEÇİLEN planın 1. sahnesine (kancalar ham çıktıda), sonra temizlik yeniden
        const ham = { ...o.obj }, ku3 = [], kb = await viralKanca(c, uid, ham, v, { day, yon, kalanMs: AV.T_PLAN - (Date.now() - t0) }), t3 = yTemizle({ ...o, obj: ham }, ku3);
        if (t3.ok) { temiz = t3; ku = ku3; kancaB = kb; }
      }
      yaraticiSureKapisi(temiz.film, v.sure, temiz.uyarilar);
      temiz.uyarilar.unshift(...ku);
      const gelen = temiz.film.sahneler.length;
      if (gelen < v.yapi.alt || (v.yonetim?.sahne_sayisi && gelen !== v.yapi.sahne)) temiz.uyarilar.push({ kod: "sahne_sayisi", istenen: v.yapi.sahne, gelen });
      if (vir) viralIsaretle(temiz);  // K3 uyarısı + film.kip "viral" (yaratıcı ayrımı sahnelerden, film.kip'ten değil)
    }
  } else if (o) {
    const ham = o.obj && typeof o.obj === "object" ? { ...o.obj, tohum, yonetim: v.yonetim } : o.obj;  // F18-3 A1: hakem kazananı 1. sahneye, ikincisi B
    if (vir) kancaB = await viralKanca(c, uid, ham, v, { day, yon, kalanMs: AV.T_PLAN - (Date.now() - t0) });
    temiz = aivideoTemizle(ham, { sure: v.sure, dil: v.dil, palet: v.palet, tarz: v.tarz, kacin: v.kacin, renkler: v.renkler, kaynakli: Boolean(v.kaynakli_rakam), platform: v.platform });
    if (!temiz.ok) err = new LlmError("fail", temiz.neden, o.usage, { model: o.model, ms: o.ms });
    // istenen sahne sayısına uyulmadıysa ek çağrı yok, yalnız uyarı (kullanıcı sayıyı açıkça istediyse)
    else if (v.yonetim?.sahne_sayisi && temiz.film.sahneler.length !== v.yonetim.sahne_sayisi) {
      temiz.uyarilar.push({ kod: "sahne_sayisi", istenen: v.yonetim.sahne_sayisi, gelen: temiz.film.sahneler.length });
    }
    if (vir && temiz.ok) viralIsaretle(temiz);  // F18-3 A3 K3 uyarısı + film.kip
  }
  if (yar) { if (!olculdu) await olcum(c, "aivideo_plan_yar", uid, o, err); }  // F11c §1.3: yaratıcı plan maliyeti ayrı (TAVAN_SQL LIKE toplamı içerir)
  else if (vir) await olcum(c, "aivideo_plan_viral", uid, o, err);  // F18-3: viral plan maliyeti ayrı satır (tavana girer)
  else await olcum(c, "aivideo_plan", uid, o, err);  // temizleyiciden sonra: geçersiz çıktı faturalı ama n_fail sayılır (gen_* ile aynı)
  if (!err) {
    if (!yar && charged && !(await reserve(db, day, [it.idem])).ok) {  // eşzamanlı başka plan işareti önce koydu: bu hak iade
      await batchLater(c.ctx, db, hakGeri(inc));
      charged = false;  // vg aynı kalır: kendi hakkı iade (−1), işareti koyan istek bu proje için zaten düştü (+1)
    }
    if (ben && charged) {  // benzer işareti (avb) ikinci koyan kendi kredisini iade eder; avy/avi de konur (çocukta yeniden plan bedava)
      if (!(await reserve(db, day, [it.avb])).ok) {
        await batchLater(c.ctx, db, hakGeri(inc));
        charged = false;
      } else await reserve(db, day, [it.avy, it.avyu, ...(ayrildi ? [] : [it.idem])]);
    } else if (yar && charged && ucretliYeniden) {  // ücretli yeniden plan: avy zaten dolu; yalnız ödenen video sayısı (avyu) +1
      await reserve(db, day, [it.avyu]);
    } else if (yar && charged) {  // yaratıcı işareti (avy) ikinci koyan kendi kredisini iade eder; standart işareti (avi) de konur (sonra standart bedava)
      if (!(await reserve(db, day, [it.avy, it.avyu])).ok) {  // ilk ödeme: avyu +1 aynı batch'te (avy dolarsa geri alınır)
        await batchLater(c.ctx, db, hakGeri(inc));
        charged = false;
      } else if (!ayrildi && !(await reserve(db, day, [it.idem])).ok) {
        // F11 D: eşzamanlı standart plan bu proje için vg_std'yi bu arada ödedi ve işareti koydu: bu istek yalnız farkı öder
        // (toplam vg_yar). Fazla vg_std iade edilir; satırdaki vg yine vg_yar (proje için bugün ödenen toplam).
        await batchLater(c.ctx, db, hakGeri(K.vg_std));
        odenen -= K.vg_std;  // vg aynı kalır: kendi fazlası iade (−vg_std), standart istek bu arada vg_std düştü (+vg_std)
      }
    }
    const vl = yar && v.kutuphane ? await varlikSahneSuz(db, uid, a.site, temiz.film.sahneler) : [];  // K5: sahiplik/site/hazır/tür; geçmeyen sahne Pexels/F14'e kalır
    // yapi: istemde istenen açılış/kapanış; kompozitör bunu izler (aksi halde kendi tohum akışından başka arketip çeker)
    const sonuc = { film: temiz.film, uyarilar: temiz.uyarilar, yapi: yar ? { sahne: v.yapi.sahne, alt: v.yapi.alt, ust: v.yapi.ust } : { acilis: v.yapi.acilis, kapanis: v.yapi.kapanis }, ...(vir && kancaB ? { kanca_b: kancaB } : {}) };
    if (!yar) {
      await onbellekYaz(c, uid, proje, hash, "plan", sonuc);
      const vy = vir ? { kip: "viral", viral: viralYanit(dus) } : {};  // F18-3 (standart yanıt aynı)
      const kart = await yaraticiAcik(c, uid) ? await kartBelirle(db, uid, proje, day, v) : null;
      if (!kart) return json({ ok: true, ...sonuc, ...vy, kalan: kalan(vg, nn), charged }, 200, origin);
      await kartKaydet(c, uid, proje, v, sonuc.film, kart);
      sonuc.film.gorsel_dil = kart;  // önbellek yazıldıktan sonra: kart önbelleğe girmez
      return json({ ok: true, ...sonuc, ...vy, kalan: kalan(vg, nn), charged, ...kartYanit(kart, v.dil) }, 200, origin);
    }
    // önbelleğe atamasız film yazılır (isabette atama yeniden kurulur); yanıttaki film özel sahneli
    await onbellekYaz(c, uid, proje, hash, "plan", { ...sonuc, film: structuredClone(temiz.film) });
    const kart = ben ? ben.gorsel_dil : await kartBelirle(db, uid, proje, day, v);
    const y = await yaraticiAta(c, { uid, proje, day, film: sonuc.film, ...ozelSecim(v), oran: v.oran, dil: v.dil, brif: { konu: v.konu, rakam: v.kaynakli_rakam, kitle: v.kitle, amac: v.amac, ton: v.ton }, gd: kart, ...benzerAta(ben), sekil: sekilAta(v), kb: t?.bayrak, kyon: yon, ...(v.k7 ? { k7: { abarti: v.k7.abarti, anlati: sonuc.film.anlati || v.k7.anlati } } : {}) });
    // satırdaki vg = bu proje için bugün ödenen toplam (fark ödendiyse de vg_yar; benzerde vg_ben): iade en çok tavan − taban (iadeSinir)
    await kartKaydet(c, uid, proje, v, sonuc.film, kart, [yaraticiDeyim(db, { uid, proje, day, vg: charged ? (ben ? K.vg_ben : K.vg_yar) : 0, atama: y.atama,
      ...(ben ? { tur: "benzer" } : {}) })], ben?.ebeveyn_id);
    sonuc.film.gorsel_dil = kart;
    // film özel sahneye uygun değilse (çok kısa) fark hemen iade edilir (bos: ozel_plan = 0 korumasının tek istisnası)
    const iade = y.atama.s.length ? 0 : await iadeKontrol(c, uid, proje, { bos: true, ...(!yon && { lim: mmax - off.vg }) });
    if (iade) vg = Math.max(0, vg - iade / K.birim);
    const kl = iade ? {} : await klipYanit(c, { uid, proje, day, n: sonuc.film.sahneler.length, acik: v.klip === true, brif: [v.konu, v.kitle, v.kaynakli_rakam, v.brif_ek, v], varlik: vl });  // F14-2: kapı kapalıysa {} (yanıt aynı)
    return json({ ok: true, ...sonuc, kalan: kalan(vg, nn), charged, kip: "yaratici", ...(vir ? { viral: viralYanit(dus) } : {}), ozel: y.ozel, ...kredi(charged ? odenen - iade / K.birim : 0, vg),
      ...(iade ? { iade: { kredi: iade } } : {}), ...kartYanit(kart, v.dil), ...benzerYanit(ben), ...brifYanit(v, sonuc.film), ...kl }, 200, origin);
  }
  const [kod, durum, sinif] = hataSinifi(err);
  const iade = sinif === "hepsi" ? [...hak, ...gunluk] : hak;
  await batchLater(c.ctx, db, decr(db, day, iade));
  if (iade.includes(it.mo)) vg = Math.max(0, vg - inc);
  for (const i of iade) if (i.ek) ekK += i.inc;
  if (sinif === "hepsi") { nn.avp--; nn.u--; }
  return json({ ok: false, error: kod, charged: charged && !iade.includes(it.mo), kalan: kalan(vg, nn), ...(yar ? kredi(0, vg) : {}), ...(vir ? await viralIade(c, uid, proje, dus) : {}) }, durum, origin);  // F18-3 hak iadesi
}

const PROJE_ART = "INSERT INTO aivideo_proje (user_id, proje_id, revize, created_at, updated_at) VALUES (?, ?, 1, ?, ?)"
  + " ON CONFLICT (user_id, proje_id) DO UPDATE SET revize = aivideo_proje.revize + 1, updated_at = excluded.updated_at"
  + " WHERE aivideo_proje.revize + 1 <= ? RETURNING revize";
const PROJE_GERI = "UPDATE aivideo_proje SET revize = MAX(0, revize - 1) WHERE user_id = ? AND proje_id = ?";

async function revize(c, a) {
  const { env, db, body, origin, ip } = c;
  const g = revizeGirdi(body);
  if (g.field) return fail("bad_input", 400, origin, { field: g.field });
  let v = g.v;
  const uid = a.user.id, proje = body.proje_id, oz = v.film_ozet;
  // yaratıcı bayrağı kapalıysa kip yok sayılır (bayrak kapalıyken davranış F11b ile birebir: standart revize)
  if (v.kip === "yaratici" && !(await yaraticiAcik(c, uid))) {
    const { kip, k7, ...std } = v; v = std;
    for (const o of g.ozel.values()) delete o.kapanis;  // F11c D: kapanış F11b'deki gibi düz döner
  } else if (v.k7) v = await k7Kayit(db, uid, proje, v);
  const o0 = await ortak(c, a, "revize", v.kip === "yaratici" ? JSON.stringify([v, v.kip, v.k7 ? K7_YAR_SURUM : YAR_SURUM]) : JSON.stringify(v));
  if (o0.yanit) return o0.yanit;
  const { day, t, yon, hash } = o0;
  const [rK, ipK] = await Promise.all([keyOf(env, day, "avr", uid), keyOf(env, day, "avip", ipPrefix(ip))]);
  const n = await counts(db, day, { avr: rK, avip: ipK });
  const pc = await aylik(c, a, day.slice(0, 7));
  const RG = yon ? SINIRSIZ : AV.REVIZE_GUN, RP = yon ? SINIRSIZ : AV.REVIZE_PROJE, IPG = yon ? SINIRSIZ : AV.IP_GUN;
  const ay = pc ? ayKalan(ayTavan(a.P, pc.m.vg, yon), pc.m.vg, pc.ek?.vg) : null;  // 23.12 (inceleme #2): plan + ek hak bakiyesi
  let projeN = null;
  try { projeN = Number((await db.prepare("SELECT revize FROM aivideo_proje WHERE user_id = ? AND proje_id = ?").bind(uid, proje).first())?.revize) || 0; }
  catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  const kalan = (avr, pn) => ({ ay, gun: Math.max(0, RG - avr), proje: Math.max(0, RP - pn) });

  if (o0.hit?.sahneler) return json({ ok: true, sahneler: ozelGeri(o0.hit.sahneler, g.ozel), uyarilar: o0.hit.uyarilar || [], kalan: kalan(n.avr, projeN), charged: false, onbellek: true }, 200, origin);
  if (t.dolu) return fail("daily_usd_cap", 503, origin);
  const full = n.avr + 1 > RG ? "revize" : projeN + 1 > RP ? "proje" : n.avip + 1 > IPG ? "ip" : null;
  if (full) return fail("daily_limit", 429, origin, { scope: full, kalan: kalan(n.avr, projeN) });

  if (!(await turnstile(env, c.io.fetch, body.ts, ip))) return fail("bot", 403, origin);

  const it = [{ name: "avr", kind: "avr", key: rK, inc: 1, max: RG }, { name: "avip", kind: "avip", key: ipK, inc: 1, max: IPG }];
  const r = await reserve(db, day, it);
  if (!r.ok) return fail("daily_limit", 429, origin, { scope: r.failed.includes("avr") ? "revize" : "ip", kalan: kalan(r.failed.includes("avr") ? RG : n.avr, projeN) });
  const now = Date.now();
  let pr;
  try { pr = await db.prepare(PROJE_ART).bind(uid, proje, now, now, RP).first(); }
  catch (e) { await db.batch(decr(db, day, it)); if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  if (!pr) { await db.batch(decr(db, day, it)); return fail("daily_limit", 429, origin, { scope: "proje", kalan: kalan(n.avr, RP) }); }
  let avr = r.n.avr, pn = Number(pr.revize);

  let o, err, temiz;
  try {
    o = await modelCagir(c, "revize", v, t.model);
  } catch (e) {
    err = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error");
  }
  if (o) {
    temiz = revizeTemizle(o.obj, g.gonderilen, oz, { yaratici: v.kip === "yaratici", k7: v.k7 === true });  // F11d: yaratıcı revize turu sunucu türetir
    if (!temiz.ok) err = new LlmError("fail", temiz.neden, o.usage, { model: o.model, ms: o.ms });
  }
  await olcum(c, "aivideo_revize", uid, o, err);
  if (!err) {
    const sonuc = { sahneler: temiz.sahneler, uyarilar: temiz.uyarilar };
    await onbellekYaz(c, uid, proje, hash, "revize", sonuc);
    return json({ ok: true, ...sonuc, sahneler: ozelGeri(sonuc.sahneler, g.ozel), kalan: kalan(avr, pn), charged: false }, 200, origin);
  }
  const [kod, durum, sinif] = hataSinifi(err);
  if (sinif === "hepsi") {
    await batchLater(c.ctx, db, [...decr(db, day, it), db.prepare(PROJE_GERI).bind(uid, proje)]);
    avr--; pn--;
  }
  return json({ ok: false, error: kod, charged: false, kalan: kalan(avr, pn) }, durum, origin);
}

// ---- istem (F9B) ----
function istemGirdi(b) {
  const fikir = girdi(b.fikir, 3, 300);
  if (fikir === null) return { field: "fikir" };
  if (!DIL.includes(b.dil)) return { field: "dil" };
  // F12-5: kip "yaratici" yalnız istem() içinde yaraticiAcik ile doğrulanınca yar olur; diğer değerler sessizce standart
  return { v: { fikir, dil: b.dil, koru: istemKoruMu(b.fikir, fikir), ...(b.kip === "yaratici" ? { yarIstek: true } : {}) } };
}

// F12-1 "koru" kipi: kullanıcı fikri zaten ayrıntılıysa (>180 kod noktası, ≥3 cümle ya da satır başında ≥2 madde işareti) model
// konuyu yeniden yazmaz: yanıtta brif.konu = fikir (düzleştirilmiş, 3..300 = plan konu sınırı). Önbellekte modelin brifi saklanır,
// koru yanıt anında uygulanır → anahtar (ISTEM_FIKIR_SURUM) değişmez. Maddeler duz() ile düzleştiği için ham metinde aranır.
const KORU_UZUN = 180, KORU_CUMLE = 3, KORU_MADDE = 2;
const MADDE_RE = /^\s*(?:[-*•·–—▪►✓✔]|\d{1,2}[.)])\s+\S/;
export function istemKoruMu(ham, fikir) {
  if (typeof fikir !== "string" || !fikir) return false;
  if ([...fikir].length > KORU_UZUN) return true;
  if ((fikir.match(/[.!?…]+(?=\s|$)/g) || []).length >= KORU_CUMLE) return true;
  return String(ham ?? "").split(/\r\n|[\r\n\u2028\u2029]/).filter(l => MADDE_RE.test(l)).length >= KORU_MADDE;
}

// Model çıktısı → brif. Metinler kesilir, enum dışı değer varsayılana düşer, tarz yoksa alan eklenmez; konu boşsa geçersiz.
// F12-5: yar (yaratıcı) ise brifAlanTemizle alanları eklenir; zorunlu_ifadeler fikirden (sunucu çıkarımı + fikirde geçen model maddeleri).
export function istemTemizle(o, fikir, yar) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return { ok: false, neden: "shape" };
  const konu = metin(o.konu, 300);
  if ([...konu].length < 3) return { ok: false, neden: "konu" };
  const brif = { konu, kitle: metin(o.kitle, 120), amac: sec(o.amac, AMAC, AMAC[0]), ton: sec(o.ton, TON, TON[0]) };
  const tarz = sec(o.tarz, TARZ);
  if (tarz) brif.tarz = tarz;
  if (yar) Object.assign(brif, brifAlanTemizle(o, fikir));
  return { ok: true, brif };
}

async function istem(c, a) {
  const { env, db, body, origin, ip } = c;
  const g = istemGirdi(body);
  if (g.field) return fail("bad_input", 400, origin, { field: g.field });
  const uid = a.user.id, day = genDay();
  const v = { ...g.v, yar: Boolean(g.v.yarIstek) && await yaraticiAcik(c, uid) };
  delete v.yarIstek;
  if (v.yar && body.kabuk === K7_KABUK && await k7Acik(c, uid, yonetimMi)) v.k7 = true;  // F6
  let t; const yon = await yonetimMi(c, uid);  // 18.12: tavan havuzu kapsamı + aşağıdaki günlük sınırlar (tek sorgu)
  try { t = await tavanDurum(c, day, yon); } catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
  // Anahtarda enum'lar da var (TARZ/AMAC/TON değişince istem metni değişir, eski yanıt kullanılmaz); isabet yine istemTemizle'den geçer
  // F12-5: yaratıcı istem ayrı anahtar (|yar + şekil/foto enum'ları); standart anahtar dizgisi yalnız sürümle (avf4) değişti
  const hash = await sha(`${v.k7 ? K7_FIKIR_SURUM : ISTEM_FIKIR_SURUM}|istem|${t.model}|${JSON.stringify([v.fikir, v.dil, TARZ, AMAC, TON, ...(v.yar ? ["yar", SEKIL_DILI, FOTO_HISSI] : [])])}`);
  const hit = await onbellekOku(c, uid, ISTEM_PROJE, hash);
  // Fikirdeki kurgu isteği modelden geçmez (konu yeniden yazılınca kaybolurdu): forma ayrı alan olarak döner
  // F12-1: koru kipinde konu = fikir (önbellek isabetinde de; önbellekte modelin dokunulmamış brifi durur)
  const yn = yonetimTemizle(yonetimMetinden(v.fikir)), ekle = brif => {
    const b = v.koru ? { ...brif, konu: v.fikir } : brif;
    return yn ? { ...b, yonetim: yn } : b;
  };
  const hitT = hit?.brif ? istemTemizle(hit.brif, v.fikir, v.yar) : null;
  if (hitT?.ok) return json({ ok: true, brif: ekle(hitT.brif), charged: false, onbellek: true }, 200, origin);
  if (t.istemDolu) return fail("daily_usd_cap", 503, origin);

  // IP sayacı ayrı ('avsip'): ucuz istem, plan/revize'nin 'avip' havuzunu yemez
  const [sK, ipK] = await Promise.all([keyOf(env, day, "avs", uid), keyOf(env, day, "avsip", ipPrefix(ip))]);
  const n = await counts(db, day, { avs: sK, avsip: ipK });
  const SG = yon ? SINIRSIZ : AV.ISTEM_GUN, SIP = yon ? SINIRSIZ : AV.ISTEM_IP_GUN;
  const full = n.avs + 1 > SG ? "istem" : n.avsip + 1 > SIP ? "ip" : null;
  if (full) return fail("daily_limit", 429, origin, { scope: full });
  const it = [{ name: "avs", kind: "avs", key: sK, inc: 1, max: SG }, { name: "avsip", kind: "avsip", key: ipK, inc: 1, max: SIP }];
  const r = await reserve(db, day, it);
  if (!r.ok) return fail("daily_limit", 429, origin, { scope: r.failed.includes("avs") ? "istem" : "ip" });

  let o, err, temiz;
  try {
    o = await modelCagir(c, "istem", v, t.model);
  } catch (e) {
    err = e instanceof LlmError ? e : new LlmError("fail", e?.message?.slice(0, 60) || "error");
  }
  if (o) {
    temiz = istemTemizle(o.obj, v.fikir, v.yar);
    if (!temiz.ok) err = new LlmError("fail", temiz.neden, o.usage, { model: o.model, ms: o.ms });
  }
  await olcum(c, "aivideo_istem", uid, o, err);
  if (!err) {
    // 0037 CHECK yalnız plan|revize: göçsüz "plan" (yönetim sorgularında proje_id != '~istem' süz; sıradaki göçte 'istem')
    await onbellekYaz(c, uid, ISTEM_PROJE, hash, "plan", { brif: temiz.brif });
    return json({ ok: true, brif: ekle(temiz.brif), charged: false }, 200, origin);
  }
  const [kod, durum, sinif] = hataSinifi(err);
  if (sinif === "hepsi") await batchLater(c.ctx, db, decr(db, day, it));
  return json({ ok: false, error: kod, charged: false }, durum, origin);
}

async function begeniSay(db, uid) {
  try { return (await db.prepare("SELECT COUNT(*) AS n FROM aivideo_begeni WHERE user_id = ?").bind(uid).first())?.n || 0; }
  catch (e) { if (semaEksik(e)) return 0; throw e; }
}

// /gen/quota ek alanları: bayrak bu kullanıcıya açıksa { aivideo: true, aivideo_kalan: { ay, gun } } (yalnız uç listesinde olan sitede);
// kapalıysa alan eklenmez (yanıt bayraksız hâliyle aynı kalır, arayüz alan yoksa özelliği gizler).
// kaux12: hak = planCounts { m, ek } ya da ona çözülen söz (yalnız ay kalanında beklenir); okumalar tek turda, hata sırası eski (sirayla).
export async function aivideoDurum(c, a, hak, U) {
  if (!siteConf(a.site).routes?.includes("POST /gen/aivideo")) return null;
  const acik = await bayrakAcik(c, a.user.id);
  if (!acik) return null;
  const day = genDay(), uid = a.user.id;
  const yon = await yonetimMi(c, uid);
  const PG = yon ? SINIRSIZ : a.P.plan === "enterprise" ? AV.PLAN_GUN_ENT : AV.PLAN_GUN;
  if (yon) U = SINIRSIZ;
  const [avpK, uK] = await Promise.all([keyOf(c.env, day, "avp", uid), keyOf(c.env, day, "u", uid)]);
  const yarP = yaraticiAcik(c, uid);  // klip ve beğeni yalnız Yaratıcı açıkken sorulur
  const [n, yar, vk, klip, begeni, posttan] = await sirayla([counts(c.db, day, { avp: avpK, u: uK }), yarP, viralKredi(c, a),  // F18-8 vk: { dahil_kalan, paket_kalan, pro_paket_kalan } yalnız AIVIDEO_F18.viral açıkken
    yarP.then(y => y && klipGosterilir(c, yon)), yarP.then(y => y ? begeniSay(c.db, uid) : 0), f18Acik(c, uid, "posttan")]);
  const { m, ek = {} } = (await hak) || {}, demo = !yon && (a.P.plan === "demo" || a.P.trial_ended);
  const ay = demo ? 0 : ayKalan(ayTavan(a.P, m?.vg, yon), m?.vg, ek.vg), K = krediAyar(c.env);  // 23.12: + ek hak bakiyesi
  // F11: kredi gösterimi (ay × birim); yaratıcı seçici yalnız yaratici_acik iken ve kalan ≥ yaratici iken etkin
  const kredi = { birim: K.birim, standart: K.standart, yaratici: K.yaratici, kalan: ay * K.birim, yaratici_acik: yar, ...(vk && { viral: vk }) };
  const r = { aivideo: true, aivideo_kalan: { ay, gun: demo ? 0 : Math.max(0, Math.min(PG - n.avp, U - n.u)), ...(yon && { sinirsiz: true }) }, aivideo_kredi: kredi };
  if (yon && vk && !vk.kilitli) kredi.viral = { ...vk, sinirsiz: true };  // 23.12 yönetici: Viral hakkı düşmez (`vir && !yon`); yalnız gösterim (bayrak/kilitli aynı)
  // F11b alanları yalnız Yaratıcı açıkken: bayrak kapalıyken yanıt F11 ile aynı kalır (begeni sorgusu da çalışmaz)
  if (yar) {
    r.aivideo_kredi = { birim: K.birim, standart: K.standart, yaratici: K.yaratici, gelistir: K.gelistir, benzer: K.benzer, kalan: kredi.kalan, yaratici_acik: true, ...(kredi.viral && { viral: kredi.viral }) };
    if (klip) r.aivideo_kredi.klip_acik = true;  // F14-5: "Gerçek video" anahtarı; kapalıyken alan yok (yanıt aynı)
    if (await k7Acik(c, uid, () => yon)) r.aivideo_kredi.k7_acik = true;  // F6: istemci yalnız bunu görünce kabuk 7 yükler ve gönderir; kapalıyken alan yok
    r.begeni_n = begeni;  // Beğendiklerim sayısı (0040 yoksa 0)
  }
  if (posttan) r.aivideo_posttan = true;  // F18-2: "Videoya çevir" düğmeleri (kapalıyken alan yok)
  return r;
}

