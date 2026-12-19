/* aivideo-platform.js — SmcAvPlatform: AI Video F18-6 platform × kural tablosunun istemci kopyası (tek kaynak sunucuda:
   form-worker/src/aivideo-platform.js; kaynak URL'leri ve kontrol tarihi orada). Eşlik testi: aivideo-platform.test.mjs ›
   "sunucu ve istemci tabloları eşit". Bayrak okuyucu (AIVIDEO_F18.platform) yalnız sunucuda.
   Kullanım: paylaş kartı (studyo-kurgu-yayin.js) açıklama sınırı, hashtag tavanı, etkileşim yemi uyarısı, AI etiketi hatırlatması;
   guvenliAlan/altyaziY yalnız dışa açık (F18-1 kelime altyazısı ana dala gelince kompozitör kullanır).
   Klasik <script defer>; tek genel ad window.SmcAvPlatform; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvPlatform) kok.SmcAvPlatform = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const d = o => Object.freeze(o);

  // Güvenli alan px değerleri her platformun KENDİ çözünürlüğüne göredir (cozunurluk; LinkedIn 1080×1350 → %5 = 68/54); guvenliAlan başka boyuta ölçekler.
  const TABLO = d({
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
  const PLATFORM = d(Object.keys(TABLO));
  const ETIKET_VARSAYILAN = 8;  // platform yokken aivideoTemizle tavanı (SISTEM metnindeki "etiketler ≤8"; değişmez)

  const KISA = d({ instagram: "instagram", ig: "instagram", reels: "instagram", tiktok: "tiktok", tt: "tiktok", youtube: "youtube", yt: "youtube", shorts: "youtube", linkedin: "linkedin", li: "linkedin" });
  // Geçersiz/boş → "" (çağıran sessizce düşürür; 400 yok)
  function platformKod(p) {
    if (typeof p !== "string") return "";
    const k = p.trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(KISA, k) ? KISA[k] : "";
  }
  const etiketSiniri = p => { const k = platformKod(p); return k ? Math.min(ETIKET_VARSAYILAN, TABLO[k].hashtag_max) : ETIKET_VARSAYILAN; };

  // ---- istem uyarlaması: kullanıcı mesajında <brif> DIŞINDA; yalnız tablodaki sabit metin + tam sayı girer. Platform yoksa "" (istem bayt bayt aynı) ----
  function platformSatiri(p) {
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
  const YEM_KAYNAK = YEM_RE.source;  // eşlik testi: iki kopyadaki desen birebir aynı olmalı
  function yemBul(metin) {
    if (typeof metin !== "string" || !metin) return [];
    // TR katlama "I"yı "ı" yapar (SUBSCRIBE → subscrıbe); İngilizce ifadeler için kök katlama da taranır, sonuç birleşir
    const t = metin.replace(/\s+/g, " "), m = [...yemTara(t.toLocaleLowerCase("tr")), ...yemTara(t.toLowerCase())];
    return [...new Set(m)];
  }

  // ---- güvenli alan (yalnız yardımcı; F18-1 kelime altyazısı ana dala gelince kompozitör/dışa aktarım kullanır) ----
  // Tablodaki px değerleri platformun kendi çözünürlüğüne göredir (LinkedIn 1080×1350); w×h verilmezse o çözünürlük.
  // w×h tuvaline ölçeklenmiş kenar boşlukları { ust, alt, sag, sol } (px, tam sayı). Platform yoksa null.
  function guvenliAlan(p, w, h) {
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
  function altyaziY(p, w, h) {
    const k = platformKod(p), g = guvenliAlan(k, w, h);
    if (!g) return null;
    if (h === undefined) h = TABLO[k].cozunurluk[1];
    const a = TABLO[k].altyazi;
    return a.konum === "alt_yuzde" ? Math.round(h * (1 - a.yuzde / 100)) : h - g.alt;
  }

  // ---- F18-15 uyum: ai_uretim (platform AI beyanı; publish_jobs.platform_opts içinde taşınır, yeni sütun yok) ----
  // Gerçekçi üretken medya (AI görsel / AI klip / avatar) üreten bir adım filmde çalıştıysa true. BUGÜN HİÇBİRİ YOK (karar 28/29/30/32
  // HAYIR, 19.12: fal.ai, Veo/Kling, avatar, müzik yok): standart, yaratıcı ve viral filmler tuval çizimidir, Pexels klipleri gerçek çekim
  // stok videodur → hepsi false. İleride üretken bir adım eklenirse o adım sahneye uretim: "<kaynak>" yazar ve kaynak adı
  // AI_URETIM_KAYNAKLARI'na eklenir (ör. "fal", "veo", "kling", "flux", "heygen"); beyan o zaman YouTube status.containsSyntheticMedia ve
  // TikTok post_info.is_aigc ile gider, Instagram/LinkedIn için paylaş kartında zorunlu hatırlatma çıkar. Girdi: film ya da { film }.
  const AI_URETIM_KAYNAKLARI = d([]);
  function aiUretimMi(proje) {
    const f = proje && typeof proje === "object" ? (proje.film && typeof proje.film === "object" ? proje.film : proje) : null;
    const s = f && Array.isArray(f.sahneler) ? f.sahneler : [];
    return s.some(x => !!x && typeof x.uretim === "string" && AI_URETIM_KAYNAKLARI.includes(x.uretim));
  }

  return Object.freeze({ TABLO, PLATFORM, ETIKET_VARSAYILAN, platformKod, etiketSiniri, platformSatiri, yemBul, YEM_KAYNAK, guvenliAlan, altyaziY, AI_URETIM_KAYNAKLARI, aiUretimMi });
});
