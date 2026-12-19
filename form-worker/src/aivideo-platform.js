// aivideo-platform.js — F18-6 platform × kural tablosu (TEK KAYNAK). Yaprak modül: içe aktarma yok (istem, temizleyici, test ve
// istemci kopyası buradan okur). İstemci kopyası: sites/app.socialmediacorner.co/assets/aivideo-platform.js (window.SmcAvPlatform);
// eşlik testi aivideo-platform.test.mjs › "sunucu ve istemci tabloları eşit". Bir hücre değişirse İKİ dosya birlikte değişir.
//
// KAYNAKLAR (kontrol tarihi 2026-12-19; "doğrulanamadı" = resmî belge sessiz, F18 planındaki başlangıç değeri korunur)
// Instagram Reels
//   - süre 3 sn–15 dk, ≤300 MB, MOV/MP4, 23–60 FPS, en/boy 0.01:1–10:1 (9:16 önerilen), genişlik ≤1920, açıklama ≤2200 karakter,
//     ≤30 hashtag, kapak cover_url | thumb_offset, Trial Reels trial_params, is_ai_generated (isteğe bağlı beyan):
//     https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media  (2026-12-19)
//   - güvenli alan: organik Reels için resmî değer yok → doğrulanamadı, başlangıç (üst 250 / alt 420 / sağ 120) korunur. Yalnız reklam
//     için Meta: üst %14, alt %35, yanlar %6 (1080×1920'de ≈269/672/65 px): https://www.facebook.com/business/ads-guide/update/video/instagram-reels (2026-12-19)
//   - açıklama 2200: DB CHECK 0033 (kesin).
// TikTok
//   - MP4/WebM/MOV, H.264/H.265/VP8/VP9, 23–60 FPS, kenar 360–4096 px, ≤10 dk, ≤4 GB:
//     https://developers.tiktok.com/doc/content-posting-api-media-requirements (2026-12-19)
//   - sert üst süre kullanıcıya göre: creator_info max_video_post_duration_sec:
//     https://developers.tiktok.com/doc/content-posting-api-reference-query-creator-info (2026-12-19)
//   - başlık (açıklama) ≤2200 UTF-16, post_info.is_aigc, video_cover_timestamp_ms (yoksa ilk kare):
//     https://developers.tiktok.com/doc/content-posting-api-reference-direct-post (2026-12-19)
//   - güvenli alan: resmî değer yalnız indirilen şablonlarda (https://ads.tiktok.com/help/article/video-ads-specifications), sayı
//     metinde yok → doğrulanamadı, başlangıç (üst 150 / alt 480 / sağ 140) korunur. Açıklama 2200: DB CHECK 0033 (kesin).
// YouTube Shorts
//   - dikey ya da kare, ≤3 dk: https://support.google.com/youtube/answer/15424877 (2026-12-19)
//   - başlık ≤100, açıklama ≤5000 (< > yok), status.containsSyntheticMedia: https://developers.google.com/youtube/v3/docs/videos (2026-12-19)
//   - açıklamadaki hashtaglerden ilk 3'ü başlık yanında gösterilir: https://support.google.com/youtube/answer/6390658 (2026-12-19)
//   - "#Shorts" etiketinin gerekliliği resmî metinde yok → doğrulanamadı (otomatik eklenmez). Dosya boyutu: belge sessiz → doğrulanamadı.
//   - güvenli alan: resmî değer yok → doğrulanamadı, başlangıç (üst 150 / alt 400 / sağ 120). Açıklama 5000 + başlık 100: DB CHECK 0033 (kesin).
// LinkedIn video
//   - 3 sn–30 dk, 75 KB–500 MB, MP4, thumbnail yüklemesi, SRT altyazı:
//     https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/videos-api (2026-12-19)
//   - oran aralığı 16:9 … 9:16 (1:1, 4:5 dahil): https://www.linkedin.com/help/lms/answer/85306 (2026-12-19)
//   - açıklama (commentary) üst sınırı Posts API belgesinde yazılı değil → DB CHECK 0033'teki 3000 (kesin) kullanılır.
//   - güvenli alan "kenar %5" ve altyazı "alt %10": resmî değer yok → doğrulanamadı, başlangıç korunur.
// Viral hedef süre ve hashtag tavanları (IG/TT ≤5, YT/LI ≤3) API sınırı değil, F18 viral önerisidir (bilinçli seçim; belge sessiz).
// Ortak: sol kenar boşluğu planın başlangıç tablosunda yoktu; 60 px başlangıç (doğrulanamadı).

const d = o => Object.freeze(o);

// Güvenli alan px değerleri her platformun KENDİ çözünürlüğüne göredir (cozunurluk; LinkedIn 1080×1350 → %5 = 68/54); guvenliAlan başka boyuta ölçekler.
export const TABLO = d({
  instagram: d({
    ad: "Instagram Reels", sure_hedef: d([15, 30]), sure_max_sn: 900, oran: "9:16", cozunurluk: d([1080, 1920]), oran_kabul: d(["9:16", "1:1", "4:5"]),
    boyut_max_mb: 300, guvenli: d({ ust: 250, alt: 420, sag: 120, sol: 60 }), altyazi: d({ konum: "guvenli_alt" }),
    aciklama_max: 2200, baslik_max: null, hashtag_max: 5, hashtag_api_max: 30,
    ai_etiket: d({ mekanizma: "api_beyan", alan: "is_ai_generated" }), kapak: "cover_url | thumb_offset", ab: "trial_params",
  }),
  tiktok: d({
    ad: "TikTok", sure_hedef: d([15, 30]), sure_max_sn: 600, oran: "9:16", cozunurluk: d([1080, 1920]), oran_kabul: d(["9:16", "1:1"]),
    boyut_max_mb: 4096, guvenli: d({ ust: 150, alt: 480, sag: 140, sol: 60 }), altyazi: d({ konum: "guvenli_alt" }),
    aciklama_max: 2200, baslik_max: null, hashtag_max: 5, hashtag_api_max: null,
    ai_etiket: d({ mekanizma: "api_beyan", alan: "post_info.is_aigc" }), kapak: "video_cover_timestamp_ms", ab: null,
  }),
  youtube: d({
    ad: "YouTube Shorts", sure_hedef: d([15, 35]), sure_max_sn: 180, oran: "9:16", cozunurluk: d([1080, 1920]), oran_kabul: d(["9:16", "1:1"]),
    boyut_max_mb: null, guvenli: d({ ust: 150, alt: 400, sag: 120, sol: 60 }), altyazi: d({ konum: "guvenli_alt" }),
    aciklama_max: 5000, baslik_max: 100, hashtag_max: 3, hashtag_api_max: null,
    ai_etiket: d({ mekanizma: "api_beyan", alan: "status.containsSyntheticMedia" }), kapak: "otomatik", ab: null,
  }),
  linkedin: d({
    ad: "LinkedIn video", sure_hedef: d([20, 45]), sure_max_sn: 1800, oran: "4:5", cozunurluk: d([1080, 1350]), oran_kabul: d(["4:5", "1:1", "9:16", "16:9"]),
    boyut_max_mb: 500, guvenli: d({ ust: 68, alt: 68, sag: 54, sol: 54 }), altyazi: d({ konum: "alt_yuzde", yuzde: 10 }),
    aciklama_max: 3000, baslik_max: null, hashtag_max: 3, hashtag_api_max: null,
    ai_etiket: d({ mekanizma: "hatirlatma", alan: null }), kapak: "thumbnail yüklemesi", ab: null,
  }),
});
export const PLATFORM = d(Object.keys(TABLO));
export const ETIKET_VARSAYILAN = 8;  // platform yokken aivideoTemizle tavanı (SISTEM metnindeki "etiketler ≤8"; değişmez)

const KISA = d({ instagram: "instagram", ig: "instagram", reels: "instagram", tiktok: "tiktok", tt: "tiktok", youtube: "youtube", yt: "youtube", shorts: "youtube", linkedin: "linkedin", li: "linkedin" });
// Geçersiz/boş → "" (çağıran sessizce düşürür; 400 yok)
export function platformKod(p) {
  if (typeof p !== "string") return "";
  const k = p.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(KISA, k) ? KISA[k] : "";
}
export const etiketSiniri = p => { const k = platformKod(p); return k ? Math.min(ETIKET_VARSAYILAN, TABLO[k].hashtag_max) : ETIKET_VARSAYILAN; };

// ---- F18-15 uyum: ai_uretim (platform AI beyanı; publish_jobs.platform_opts içinde taşınır, yeni sütun yok) ----
// Gerçekçi üretken medya (AI görsel / AI klip / avatar) üreten bir adım filmde çalıştıysa true. BUGÜN HİÇBİRİ YOK (karar 28/29/30/32
// HAYIR, 19.12: fal.ai, Veo/Kling, avatar, müzik yok): standart, yaratıcı ve viral filmler tuval çizimidir, Pexels klipleri gerçek çekim
// stok videodur → hepsi false. İleride üretken bir adım eklenirse o adım sahneye uretim: "<kaynak>" yazar ve kaynak adı
// AI_URETIM_KAYNAKLARI'na eklenir (ör. "fal", "veo", "kling", "flux", "heygen"); beyan o zaman YouTube status.containsSyntheticMedia ve
// TikTok post_info.is_aigc ile gider, Instagram/LinkedIn için paylaş kartında zorunlu hatırlatma çıkar. Girdi: film ya da { film }.
export const AI_URETIM_KAYNAKLARI = d([]);
export function aiUretimMi(proje) {
  const f = proje && typeof proje === "object" ? (proje.film && typeof proje.film === "object" ? proje.film : proje) : null;
  const s = f && Array.isArray(f.sahneler) ? f.sahneler : [];
  return s.some(x => !!x && typeof x.uretim === "string" && AI_URETIM_KAYNAKLARI.includes(x.uretim));
}

// Bayrak: AIVIDEO_F18.platform, aivideo.js içinde f18Acik(c, uid, "platform") ile okunur (aivideo-posttan.js; F18 anahtarlarıyla aynı anlam).

// ---- istem uyarlaması: kullanıcı mesajında <brif> DIŞINDA; yalnız tablodaki sabit metin + tam sayı girer. Platform yoksa "" (istem bayt bayt aynı) ----
export function platformSatiri(p) {
  const k = platformKod(p);
  if (!k) return "";
  const t = TABLO[k];
  return `\nHedef platform: ${t.ad}. Etiketler en çok ${etiketSiniri(k)} (# işaretsiz, konuya özgü). Açıklamada etkileşim yemi yok (beğen, yorum yap, paylaş, kaydet, etiketle, takip et isteme); ilk cümle merak uyandırsın.`;
}

// ---- etkileşim yemi: platformlar "beğen/yorum yap/etiketle" isteyen metni düşük dağıtır. Bulunan ifadeler (küçük harf, tekrarsız) ----
// Geriye bakış (lookbehind) yok: eski Safari istemci kopyasında sözdizimi hatası vermesin; ön sınır yakalanır, ifade 1. gruptan okunur
const SINIR_ONCE = "(?:^|[^\\p{L}\\p{N}])", SINIR_SONRA = "(?![\\p{L}\\p{N}])";
const YEM_TR = [
  // Yalın emir yalnız "beğen(in)" (B2B metninde başka anlamı yok); kaydet/paylaş/takip et/abone ol/etiketle ürün dilinde de geçer
  // ("tek tıkla kaydedin", "raporu paylaş", "siparişi takip et", "plana abone olun", "ürünleri etiketle") → yalnız çağrı kalıbı.
  "beğen(?:in)? ve paylaş(?:ın)?", "beğen(?:in)?", "beğenmeyi unutma(?:yın)?", "beğeni bırak(?:ın)?", "yorum(?:a|lara)? (?:yaz|yap|bırak)(?:ın)?",
  "kaydetmeyi unutma(?:yın)?", "(?:kaydet|kaydedin) ki kaybolmasın", "(?:bu )?(?:gönderiyi|videoyu|postu) (?:kaydet|kaydedin)",
  "paylaşmayı unutma(?:yın)?", "(?:bu )?(?:gönderiyi|videoyu|postu) paylaş(?:ın)?", "arkadaşların(?:ız)?la paylaş(?:ın)?",
  "(?:arkadaşını|arkadaşınızı|arkadaşlarını|arkadaşlarınızı|birini) etiketle(?:yin)?",
  "takip etmeyi unutma(?:yın)?", "(?:bizi|beni) takip (?:et|edin)", "daha fazlası için takip (?:et|edin)",
  "abone olmayı unutma(?:yın)?", "kanal(?:ım|ımız)?a abone ol(?:un)?",
];
const YEM_EN = [
  // Yalın "like this", "subscribe", "tag your" sıradan cümlede de geçer → yalnız emir bağlamı
  "like (?:this (?:post|video|reel)|if you|and (?:share|subscribe|follow|comment)|for (?:more|part|like))", "(?:drop|leave) a (?:comment|like)",
  "comment (?:below|down|if you)", "tag (?:a friend|someone (?:who|that)|your (?:friends?|bestie|bff|partner))",
  "share (?:this (?:post|video|reel)|with (?:your )?friends|if you)", "follow (?:for (?:more|part)|me for|us for)", "smash (?:that|the) like",
  "save (?:this (?:post|video|reel)|this for later|for later)", "subscribe (?:for more|now|to (?:my|our) channel)",
  "don['’]?t forget to (?:like|comment|share|subscribe|follow|save)",
];
const YEM_RE = new RegExp(`${SINIR_ONCE}(${[...YEM_TR, ...YEM_EN].join("|")})${SINIR_SONRA}`, "gu");
const yemTara = t => Array.from(t.matchAll(YEM_RE), x => x[1]);
export const YEM_KAYNAK = YEM_RE.source;  // eşlik testi: iki kopyadaki desen birebir aynı olmalı
export function yemBul(metin) {
  if (typeof metin !== "string" || !metin) return [];
  // TR katlama "I"yı "ı" yapar (SUBSCRIBE → subscrıbe); İngilizce ifadeler için kök katlama da taranır, sonuç birleşir
  const t = metin.replace(/\s+/g, " "), m = [...yemTara(t.toLocaleLowerCase("tr")), ...yemTara(t.toLowerCase())];
  return [...new Set(m)];
}

// ---- güvenli alan (yalnız yardımcı; F18-1 kelime altyazısı ana dala gelince kompozitör/dışa aktarım kullanır) ----
// Tablodaki px değerleri platformun kendi çözünürlüğüne göredir (LinkedIn 1080×1350); w×h verilmezse o çözünürlük.
// w×h tuvaline ölçeklenmiş kenar boşlukları { ust, alt, sag, sol } (px, tam sayı). Platform yoksa null.
export function guvenliAlan(p, w, h) {
  const k = platformKod(p);
  if (!k) return null;
  const [bw, bh] = TABLO[k].cozunurluk;
  if (w === undefined) w = bw;
  if (h === undefined) h = bh;
  if (!(w > 0) || !(h > 0)) return null;
  const g = TABLO[k].guvenli, sx = w / bw, sy = h / bh;
  return { ust: Math.round(g.ust * sy), alt: Math.round(g.alt * sy), sag: Math.round(g.sag * sx), sol: Math.round(g.sol * sx) };
}
// Altyazı kutusunun ALT kenarının y'si (px): "guvenli_alt" → güvenli alanın alt sınırının hemen üstü; "alt_yuzde" → yüksekliğin %N üstü.
export function altyaziY(p, w, h) {
  const k = platformKod(p), g = guvenliAlan(k, w, h);
  if (!g) return null;
  if (h === undefined) h = TABLO[k].cozunurluk[1];
  const a = TABLO[k].altyazi;
  return a.konum === "alt_yuzde" ? Math.round(h * (1 - a.yuzde / 100)) : h - g.alt;
}
