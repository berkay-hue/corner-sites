// Viral Pro eleştiri kuyruğunun geçici temas sayfası deposu (vpux36, vpux3/YOL.md §1(b) vpux36; Berkay kararı D4: en çok 1 saat).
// Temas sayfası PNG'si (≤ 1,5 MB) 128 KB'lık kuyruk mesajına sığmaz: /pro/sayfa (aivideo-pro-sayfa.js) imzayı doğruladıktan sonra R2 VARLIK'a
// gecici/avpro/<is>/<tur>.png anahtarıyla yazar, tüketici (aivideo-pro-arka.js) okur, eleştiriyi çalıştırır ve siler. Yazım yalnız istek
// arka=1 taşıyorsa, bayrak (AIVIDEO_F18.pro.arka) açıksa, kuyruk bağlaması ve şifreli depo hazırsa; değilse bugünkü yol (bu modül hiç çalışmaz).
// - Şifreleme Kütüphane'nin yardımcısıyla (varlik-depo.js: SSE-C, hesap anahtarı HMAC(VARLIK_ANAHTAR, uid + site)); VARLIK_ANAHTAR ve
//   Kütüphane'nin şifreleme davranışı değişmez. Ana sır yoksa yazım yok (geciciHazir false) → bugünkü yol.
// - Nesnenin customMetadata.sha'sı yüklemenin SHA-256'sı (imzayla doğrulanmış): aynı tur için yeni yükleme eskisinin üstüne yazarsa eski mesaj
//   onu kendi sonucu sanmaz (tüketici "eski" der, yeni mesaj işler).
// - Temizlik: tüketici iş bitince siler; /pro/sil ve hesap silme işin anahtarlarını siler; cron GECICI_OMUR_MS'ten (40 dk) eski nesneleri
//   siler (R2 yaşam döngüsü kuralı gün bazlı, 1 saate yetmez). İnceleme 2: yalnız saatlik cron 1 sa eşiğiyle ~2 sa'e dek bıraktığından
//   D4'ün "en çok 1 saat"i tutmuyordu → 5 dakikalık cron da temizler (index.js; cron5'ten beri 10 dk'da bir, geciciTuru). Eşik 40 dk
//   (cron5 inceleme 1; önce 45): nesne en çok ≈ 50 dk, bir temizlik turu atlansa (yayın hatası ya da alt istek bütçesi) ≈ 60 dk kalır.
//   Tüketicinin yeniden denemeleri (max_retries 3, en uzun 310 sn arayla) ≈ 25 dk içinde biter; eşik onları kesmez. Listeleme sınırlı:
//   saatlikte GECICI_SAYFA_UST × GECICI_LISTE, 5 dk dalında en çok 2 × GECICI_LISTE_SEYREK; D1 yok.
// - KV MEDYA kullanılmaz (günde 1000 yazımlık ücretsiz kotayı yayın kuyruğuyla paylaşıyor, publish-media.js).
import { depoYaz, depoOku, depoSil, depoListe, hesapAnahtar, sifreHazir } from "./varlik-depo.js";
import { PRO_TUR_UST } from "./aivideo-pro.js";

export const GECICI_ONEK = "gecici/avpro/";
export const GECICI_OMUR_MS = 40 * 60 * 1000;   // D4 ≤ 1 sa: eşik 40 dk + temizlik aralığı 10 dk (bir tur atlanırsa 20 dk)
export const GECICI_LISTE = 500, GECICI_SAYFA_UST = 2;
// cron5 (25.12, */5 cron CPU'su 7 → 9 ms; ücretsiz plan sınırı 10 ms): 5 dakikalık dal her turda değil, her GECICI_SEYREK. turda listeler
// (UTC dakika 5, 15, 25, 35, 45, 55; cms temizliğinin dakika 0–4 turuna denk gelmez). İki çalışma arası en çok 10 dk, bir tur atlanırsa
// 20 dk: 40 dk eşik + 20 dk ≤ 1 sa, D4 "en çok 1 saat" tek atlamada da korunur (saatlik :17 görevi ayrıca siler).
// Bu dal sayfa başına GECICI_LISTE_SEYREK nesne listeler: R2 listelemesinin CPU'su nesne sayısıyla büyür (yerel workerd: 500 nesne ≈ 3 ms,
// boş ≈ 0,3 ms). Sayfa dolu gelip içinde hiç eski yoksa ve alt istek bütçesi yetiyorsa 2. sayfa da (anahtar sırası yaşa göre değil: ilk 100 taze olabilir);
// uçuştaki temas sayfası (kuyrukta bekleyen eleştiri mesajı başına 1) olağan yükte 100'ün çok altında; 200'ün üstünü saatlik görev (2 × 500) siler.
export const GECICI_SEYREK = 2, GECICI_LISTE_SEYREK = 100;
export const geciciTuru = ms => Math.floor(new Date(Number.isFinite(ms) ? ms : Date.now()).getUTCMinutes() / 5) % GECICI_SEYREK === 1;
const SITE = "app.socialmediacorner.co";   // Viral Pro yalnız SMC uygulamasında; HTTP ve tüketici aynı hesap anahtarını türetir

export const geciciAnahtar = (isId, tur) => `${GECICI_ONEK}${isId}/${tur}.png`;
// İşin bütün olası anahtarları (tur 1 … PRO_TUR_UST): /pro/sil ve hesap silme
export const geciciAnahtarlar = isId => Array.from({ length: PRO_TUR_UST }, (_, i) => geciciAnahtar(isId, i + 1));
export const geciciHazir = env => !!env?.VARLIK && sifreHazir(env);

export async function geciciYaz(env, isId, tur, uid, png, sha) {
  const sk = await hesapAnahtar(env, uid, SITE);
  await depoYaz(env, geciciAnahtar(isId, tur), png, "image/png", sk, { sha });
}
// → { png: Uint8Array, sha } | null (nesne yok: silindi ya da süresi doldu)
export async function geciciOku(env, isId, tur, uid) {
  const sk = await hesapAnahtar(env, uid, SITE);
  const o = await depoOku(env, geciciAnahtar(isId, tur), { sk });
  if (!o) return null;
  return { png: new Uint8Array(await o.arrayBuffer()), sha: typeof o.customMetadata?.sha === "string" ? o.customMetadata.sha : null };
}
// Anahtar başına ≤ 1000 (R2 toplu silme sınırı); bağlama yoksa bir şey yapmaz
export async function geciciSil(env, keys) {
  if (!env?.VARLIK || !keys.length) return;
  for (let i = 0; i < keys.length; i += 1000) await depoSil(env, keys.slice(i, i + 1000));
}

// Cron: GECICI_OMUR_MS'ten eski geçici nesneler. En çok `sayfa` listeleme (her biri `limit` nesne) + o kadar toplu silme (D1 yok, CPU küçük).
// eskisizse: sonraki sayfaya yalnız bu sayfada hiç eski yoksa geçilir (5 dk dalı, cron5 inceleme 2: anahtar sırası yaşa göre değil, dolu ilk
// sayfanın hepsi taze olabilir; eski bulunduysa kalanı sonraki tura kalır ve o turun ilk sayfası bu kez boşalmış olur).
// → { liste, silinen, sil } (sil: yapılan toplu silme sayısı; 5 dk'lık cron alt istek bütçesinden düşer)
export async function geciciTemizle(env, now = Date.now(), sayfa = GECICI_SAYFA_UST, limit = GECICI_LISTE, { eskisizse = false } = {}) {
  if (!env?.VARLIK) return { liste: 0, silinen: 0, sil: 0 };
  let cursor, liste = 0, silinen = 0, sil = 0;
  for (let i = 0; i < sayfa; i++) {
    const r = await depoListe(env, { prefix: GECICI_ONEK, limit, ...(cursor && { cursor }) });
    liste++;
    const eski = (Array.isArray(r?.objects) ? r.objects : [])
      .filter(o => typeof o?.key === "string" && o.key.startsWith(GECICI_ONEK) && now - new Date(o.uploaded).getTime() >= GECICI_OMUR_MS).map(o => o.key);
    if (eski.length) { await depoSil(env, eski); silinen += eski.length; sil++; }
    if (!r?.truncated || !r.cursor || (eskisizse && eski.length)) break;
    cursor = r.cursor;
  }
  return { liste, silinen, sil };
}
