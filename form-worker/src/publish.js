// Yayın kuyruğu (A7 TEKNIK-PLAN §2, §3, §6, §7): onaylı LinkedIn/Instagram/TikTok/YouTube gönderilerinin zamanlanmış yayını.
// KAPALI başlar: PUBLISH_ENABLED "1" değilse /publish/* uçları 503 not_ready döner, 5 dakikalık cron dalı (publishTick)
// D1'e ve dışarıya hiç dokunmaz. Kapılar: 1-3 kodda (bayrak, PUBLISH_SITES, PUBLISH_PLATFORMS), 4-6 kira SQL'inde (yazma
// kapsamı, onay + aynı metin özeti, bağlı ve aynı hesap). Ekip modu yok: işi onaylayan sahibidir.
// Durum geçişleri yalnız bu dosyada: koşullu UPDATE + aynı batch'te publish_events (changes() > 0 ise). Tablo dışı geçiş 409.
// Saatler UTC, SQLite biçimi ('YYYY-MM-DD HH:MM:SS'); API ISO (…Z) döner, yerel saat girişi Europe/Istanbul sayılır.
// Token, metin ve sağlayıcı yanıtı log'a ve olaylara yazılmaz; yalnız kısa kodlar.

import { decrypt, encrypt, refreshToken, ProviderError, errText, WRITE_SCOPE, hasWriteScope, ttOnizleme, ytOnizleme, istemciEnv, SENKRON_VADE_SQL, SENKRON_LISTE_SQL } from "./oauth.js";
import { platformSite, sessionUser } from "./platform.js";
import { queueAllowed, QUEUE_PLANS } from "./plans.js";
import { PROVIDERS, COST, PREP_TIMEOUT, TT_PRIVACY, YT_PRIVACY, tiktokCreator, liCost } from "./publish-providers.js";
import { mediaUpload, kvMedia, selfMediaKey, MEDIA_PLAN_DAYS } from "./publish-media.js";

export const PUBLISH_CRON = "*/5 * * * *"; // wrangler.toml ikinci cron; saatlik iş "17 * * * *" aynen kalır
// TikTok (0027): yalnız PUBLISH_PLATFORMS'ta "tiktok" varsa ve kullanıcı TT_ONIZLEME listesindeyse (boşsa herkes) açılır.
// TikTok işi yalnız video, paylaşım ayarları platform_opts'ta (JSON); 0027 uygulanmadan LinkedIn/Instagram SQL'i o sütuna
// hiç dokunmaz (TikTok'a özel INSERT/UPDATE ayrı).
// YouTube (0033): TikTok gibi; PUBLISH_PLATFORMS'ta "youtube" ve kullanıcı YT_ONIZLEME listesinde (boşsa herkes). Yalnız video
// (Shorts dikey kısa video; ayrı işlem yok), metin açıklamadır, başlık/gizlilik/çocuklara özel platform_opts'ta (JSON).
export const PLATFORMS = ["linkedin", "instagram", "tiktok", "youtube"];
// DOĞRULANMALI: LinkedIn commentary 3000, IG caption 2200, TikTok post_info.title 2200; YouTube snippet.description 5000
export const LIMITS = { linkedin: 3000, instagram: 2200, tiktok: 2200, youtube: 5000 };
// Önizleme kapısı: TikTok/YouTube platformu bu kullanıcıya açık mı (liste, iş açma, onay, creator ucu; kira SQL'i aynı listeyi okur)
const platformOpen = (env, p, userId) =>
  p === "tiktok" ? ttOnizleme(env, userId) : p === "youtube" ? ytOnizleme(env, userId) : true;
const ttList = env => String(env?.TT_ONIZLEME ?? "").split(",").map(x => x.trim()).filter(Boolean);
const ytList = env => String(env?.YT_ONIZLEME ?? "").split(",").map(x => x.trim()).filter(Boolean);
// Yazma kapsamları (kapı 4) oauth.js'te: OAuth onları yalnız kuyruk o site/platform için açıkken ister (writeScope).
// Kapsamsız token'la onay/yeniden deneme 409 reconnect_required (hesap yeniden bağlanmalı). DOĞRULANMALI: kapsam adları.
export { WRITE_SCOPE };
// Planlı sitelerde (app.socialmediacorner.co; src/plans.js QUEUE_PLANS) kuyruğa iş açma, gönderme, onay ve yeniden deneme
// yalnız pro/enterprise'ta: değilse 403 plan_required {plan:"pro"}. Liste, görüntüleme, düzenleme, iptal ve "yayınlandı"
// işareti her planda açık (eski işler görülür ve iptal edilebilir). brandcorner.co'da plan yok, davranış değişmez.
// Cron'da da (planDropBatch): plan düşünce planlandi işler kiralanmaz, onay_bekliyor'a döner (onay silinir, plan_required).
const PLAN_SITES = ["app.socialmediacorner.co"], UPGRADE_PLAN = "pro";
const planGated = c => PLAN_SITES.includes(c.site) && !queueAllowed(c.user);
const needPlan = c => { if (planGated(c)) throw new Bad("plan_required", 403, { plan: UPGRADE_PLAN }); };
// K6 (varlik.js POST /app/varlik/:id/yayin): /publish/media ile aynı kapı + plan denetimi. Kapılar kapalı, site listede yok ya da
// MEDYA yoksa 503 not_ready; plan yetmezse needPlan'ın 403 plan_required { plan }'ı; geçerse null. Hata biçimi publish()'in
// Bad yanıtıyla aynı: { ...extra, ok: false, error }.
export function mediaKapi(env, site, user) {
  const g = gates(env);
  if (!g || !g.sites.includes(site) || !env.MEDYA) return [503, { ok: false, error: "not_ready" }];
  try { needPlan({ env, site, user }); } catch (e) { if (e instanceof Bad) return [e.status, { ...e.extra, ok: false, error: e.code }]; throw e; }
  return null;
}
export const MAX_PER_RUN = 6, MAX_ATTEMPTS = 5;
// Çağrı başına D1 ifadesi (her batch ifadesi ayrı sayılır): boşta yoklaması 1 (cron5), hazırlık 9 (batch 7 + plan düşüşü batch'i 2), kira 1,
// iş başına en çok 6 (token oku, yenileme yazımı ×2 (eskimiş + 401 sonrası), konteyner, sonuç + olay), bırakma batch'i 2.
// 1 + 9 + 1 + 6×6 + 2 = 49 ≤ 50.
export const IDLE_D1 = 1, PREP_D1 = 9, JOB_D1 = 6, RELEASE_D1 = 2;
// Yeni işe yalnız turun ilk 20 sn'sinde başlanır (IG yoklama beklemesi iş başına ~3 sn). DOĞRULANMALI: cron duvar süresi.
export const DEADLINE_MS = 20000;
const MAX_BODY = 16000, MAX_OPEN = 100, MAX_MEDIA = 1000, MAX_DAYS = 180, PAST_GRACE_MS = 5 * 60 * 1000;
const OPEN_STATES = ["taslak", "onay_bekliyor", "planlandi", "yayinlaniyor"];
const EDITABLE = ["taslak", "onay_bekliyor", "planlandi"];

// İzinli geçişler (§2). Sistem geçişleri (kira, sonuç, hazırlık) aşağıda kendi koşullu SQL'leriyle.
const MOVES = {
  taslak: ["onay_bekliyor", "iptal"],
  onay_bekliyor: ["planlandi", "iptal"],
  planlandi: ["onay_bekliyor", "iptal", "yayinlaniyor", "basarisiz"],
  yayinlaniyor: ["yayinlandi", "basarisiz", "kontrol", "planlandi"],
  // ykux3 (B1 a): başarısız iş kuyruktan kaldırılabilir (iptal, olay notu 'dismissed'). kontrol'de iptal yok: iş yayınlanmış olabilir
  basarisiz: ["planlandi", "iptal"],
  kontrol: ["planlandi", "yayinlandi"],
};
// ykux3 (B2 a): kaldırma kesiciyi sıfırlamaz. Kaldırılan işte updated_at (hata anı) korunur, last_error 'dismissed:' önekini alır;
// kira kesicisi bu işleri hâlâ başarısız sayar (DISMISSED_SQL, HATA_SQL). Öneki yalnız bu yol yazar.
const DISMISSED = "dismissed:";
export const canMove = (from, to) => !!MOVES[from]?.includes(to);

// Kapılar 1-3. Biri kapalıysa null: çağıran hiçbir şeye dokunmaz.
export function gates(env) {
  if (String(env?.PUBLISH_ENABLED ?? "") !== "1") return null;
  const list = v => String(v ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const sites = list(env.PUBLISH_SITES), platforms = list(env.PUBLISH_PLATFORMS).filter(p => PLATFORMS.includes(p));
  if (!sites.length || !platforms.length) return null;
  const n = Math.floor(Number(env.PUBLISH_PER_RUN));
  return { sites, platforms, perRun: Number.isFinite(n) && n >= 1 ? Math.min(n, MAX_PER_RUN) : 3 };
}

// Üstel bekleme (sn): 60 × 2^deneme, en çok 6 sa, + iş kimliğinden sabit 0-59 sn sapma (işler aynı anda dönmesin)
export const backoff = (attempts, id) => Math.min(60 * 2 ** attempts, 21600) + (Number(id) * 37) % 60;

// ---- saat ----
// cron17 inceleme 2: modül düzeyinde kalır (tembel yapılmadı). Saat dilimli biçimleyicinin ilk kurulumu (≈ 11 ms, Node) aslında isolate
// başına bir kez ICU tarih/sayı biçimleme verisinin yüklenmesidir; tembel yapılırsa bu yük yerel saatli run_at içeren ilk /publish isteğine
// biner (ücretsiz planda istek başı 10 ms CPU), cron'a kazancı ise kanıtsız (açılışın olayın cpuTime'ına sayıldığı doğrulanmadı).
const IST = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Istanbul", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const wall = ms => {
  const p = Object.fromEntries(IST.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
};
export const toSql = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const fromSql = s => Date.parse(String(s).replace(" ", "T") + "Z");
const iso = s => (s ? String(s).replace(" ", "T") + "Z" : null);

// run_at: mutlak ISO (Z ya da ±hh:mm) ya da bölgesiz yerel saat (Europe/Istanbul) → SQLite UTC metni. Olmayan saat 400.
export function parseRunAt(v) {
  const m = typeof v === "string" && v.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/);
  if (!m) throw new Bad("run_at");
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(x => Number(x || 0));
  const target = Date.UTC(y, mo - 1, d, h, mi, s);
  const t0 = new Date(target);
  if (t0.getUTCFullYear() !== y || t0.getUTCMonth() !== mo - 1 || t0.getUTCDate() !== d || h > 23 || mi > 59 || s > 59) throw new Bad("run_at");
  let t;
  if (m[7]) t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || "00"}${m[7]}`);
  else {
    t = target;
    for (let i = 0; i < 3; i++) t = target - (wall(t) - t); // yerel = UTC + fark; fark yaz saatine göre değişir
    if (wall(t) !== target) throw new Bad("run_at"); // yaz saati geçişinde olmayan yerel saat
  }
  if (!Number.isFinite(t)) throw new Bad("run_at");
  return toSql(Math.floor(t / 1000) * 1000);
}

// ---- HTTP ----
class Bad extends Error {
  constructor(code, status = 400, extra = null) { super(code); this.code = code; this.status = status; this.extra = extra; }
}
const reply = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }) },
});
const enc = new TextEncoder();
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
// Görsel işlerin özeti eski biçimde kalır (0026 öncesi onaylar düşmez); video yalnız sona "\nvideo" ekler. TikTok'ta paylaşım
// ayarları da özete girer: onaydan sonra gizlilik/izin değişirse yeniden onay gerekir. Instagram'da biçim (Hikâye/Karusel)
// yalnız opts null değilse "\nig:<opts>" ekler: biçimsiz (Gönderi/Reels) işlerin özeti eskisiyle birebir aynı.
// YouTube'da başlık/gizlilik/çocuklara özel de özete girer ("\nyoutube:<opts>"): onaydan sonra değişirse yeniden onay.
// LinkedIn'de biçim (görsel/çoklu görsel/video/belge) yalnız opts null değilse "\nli:<opts>" ekler: eski metin/görsel işlerin
// özeti değişmez.
const bodyHash = (platform, body, media, mediaType, opts = null) =>
  sha256(`${platform}\n${body}\n${media ?? ""}${mediaType === "video" ? "\nvideo" : ""}${platform === "tiktok" ? `\ntiktok:${opts ?? ""}` : ""}${platform === "instagram" && opts != null ? `\nig:${opts}` : ""}${platform === "youtube" ? `\nyoutube:${opts ?? ""}` : ""}${platform === "linkedin" && opts != null ? `\nli:${opts}` : ""}`);
const parseOpts = s => { try { const o = JSON.parse(s ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; } };

// ozet: içeriğin özeti (onayda ekrandaki hâli tanımak için; istemci aynen geri gönderir, anlamına bakmaz)
const view = j => ({
  id: j.id, rid: j.rid, platform: j.platform, state: j.state, body: j.body, media_url: j.media_url, media_type: j.media_type || "image", run_at: iso(j.run_at),
  approved_at: iso(j.approved_at), attempts: j.attempts, next_try_at: iso(j.next_try_at), last_error: j.last_error,
  remote_id: j.remote_id, created_at: iso(j.created_at), updated_at: iso(j.updated_at), kaynak: j.kaynak ?? null, ozet: j.body_hash,
  ...(j.platform === "tiktok" && { platform_opts: parseOpts(j.platform_opts), uploaded: !!j.container_id }),
  ...(j.platform === "instagram" && { platform_opts: parseOpts(j.platform_opts) }),
  ...(j.platform === "youtube" && { platform_opts: parseOpts(j.platform_opts) }),
  ...(j.platform === "linkedin" && { platform_opts: parseOpts(j.platform_opts) }),
});
// TikTok'ta publish_id kayıtlıysa video TikTok'a yüklenmiş olabilir: düzenleme/iptal kimliği atar ve yeni yükleme çift
// gönderi olurdu. Bu işte metin/ayar/zaman değişmez, iptal edilmez; sonuç yoklamayla gelir (yayinlandi/kontrol/basarisiz).
const ttUploading = j => j.platform === "tiktok" && !!j.container_id && ["planlandi", "yayinlaniyor"].includes(j.state);

// allowEmpty: Instagram Hikâye'de metin gönderilmez (yalnız not); boş/yok gövde "" olarak saklanır
function cleanBody(v, platform, allowEmpty = false) {
  if (allowEmpty && v == null) return "";
  if (typeof v !== "string" || (!allowEmpty && !v.trim())) throw new Bad("body");
  if ([...v].length > LIMITS[platform]) throw new Bad("too_long"); // SQLite length() gibi kod noktası sayar
  if (platform === "youtube") {
    // YouTube açıklaması 5000 bayt (UTF-8) sınırlı ve < > kabul etmez: yükleme 400 vermeden burada durur
    if (enc.encode(v).length > LIMITS.youtube) throw new Bad("too_long");
    if (/[<>]/.test(v)) throw new Bad("yt_description");
  }
  return v;
}
function cleanMedia(v) {
  if (v == null || v === "") return null;
  if (typeof v !== "string" || v.length > MAX_MEDIA) throw new Bad("media_url");
  let u;
  try { u = new URL(v); } catch { throw new Bad("media_url"); }
  if (u.protocol !== "https:") throw new Bad("media_url"); // IG image_url herkese açık https olmalı (DOĞRULANMALI)
  return v;
}
// media_type: image | video. Verilmezse media_url yolunun uzantısından çıkarılır (.mp4/.mov/.m4v → video, gerisi image);
// media_url yoksa her zaman image. Video Instagram'da (Reels), TikTok'ta, YouTube'da ve LinkedIn'de (yalnız .mp4, cleanLiOpts).
// TikTok ve YouTube yalnız video: açık image ya da görsel uzantılı medya 400 media_type; medyasız taslak da video sayılır.
export const MEDIA_TYPES = ["image", "video"];
// Panelin dosya seçicisi (POST /publish/media kabul listesi; publish-media.js TYPES ile aynı)
export const MEDIA_MIMES = ["video/mp4", "video/webm", "image/jpeg", "image/png", "application/pdf"];
const VIDEO_EXT = /\.(mp4|mov|m4v)$/;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp|tiff?)$/;
const guessType = media => {
  if (!media) return "image";
  try { return VIDEO_EXT.test(new URL(media).pathname.toLowerCase()) ? "video" : "image"; } catch { return "image"; }
};
function cleanMediaType(v, media, platform) {
  if (v != null && !MEDIA_TYPES.includes(v)) throw new Bad("media_type");
  if (platform === "tiktok" || platform === "youtube") {
    let path = "";
    try { path = media ? new URL(media).pathname.toLowerCase() : ""; } catch { /* cleanMedia denetledi */ }
    if (v === "image" || IMAGE_EXT.test(path)) throw new Bad("media_type");
    return "video";
  }
  const vid = platform === "instagram" || platform === "linkedin";
  if (v === "video" && !vid) throw new Bad("media_type"); // açık ret: medyasız da olsa
  const t = media ? v ?? guessType(media) : "image";
  if (t === "video" && !vid) throw new Bad("media_type");
  return t;
}
const optRunAt = v => (v == null || v === "" ? null : parseRunAt(v));

// kaynak (0038): işin nereden açıldığı. Yalnız "aivideo" (AI Video düzenleyicisi); yok/null = eski akış (Video/Görsel/elle).
// Başka her değer (boş metin dahil) 400 kaynak. Yalnız oluşturmada yazılır: düzenleme (PUT) gövdedeki kaynak'ı yok sayar,
// onay/cron dokunmaz; özete (bodyHash) girmez ve sağlayıcıya gitmez (publish-providers.js işin yalnız bilinen alanlarını okur).
export const KAYNAKLAR = ["aivideo"];
const cleanKaynak = v => { if (v == null) return null; if (!KAYNAKLAR.includes(v)) throw new Bad("kaynak"); return v; };
// 0038 uygulanmadan sütun yok: kaynaklı INSERT bu hatayla düşer, kaynaksız yedek INSERT'e geçilir
const noKaynakCol = e => /no (such )?column( named)?:? kaynak/i.test(String(e?.message || e));

// TikTok paylaşım ayarları (platform_opts) → kanonik JSON (özet sabit sırayla). privacy_level'ın varsayılanı yok: taslakta
// boş kalabilir, onayda zorunlu (tt_opts). Yorum/Duet/Stitch kapalı başlar (disable_* true). Markalı içerik (ücretli
// ortaklık) "Sadece ben" ile paylaşılamaz (TikTok kuralı): 400 tt_branded_private. duration_sec: arayüzün okuduğu video
// süresi (isteğe bağlı), yayın anında creator_info'nun max_video_post_duration_sec'iyle karşılaştırılır.
export function cleanOpts(v) {
  if (v == null) return null;
  if (typeof v !== "object" || Array.isArray(v)) throw new Bad("platform_opts");
  const pl = v.privacy_level == null || v.privacy_level === "" ? null : v.privacy_level;
  if (pl !== null && !TT_PRIVACY.includes(pl)) throw new Bad("platform_opts");
  const bool = (k, d) => { if (v[k] == null) return d; if (typeof v[k] !== "boolean") throw new Bad("platform_opts"); return v[k]; };
  const o = {
    privacy_level: pl,
    disable_comment: bool("disable_comment", true), disable_duet: bool("disable_duet", true), disable_stitch: bool("disable_stitch", true),
    brand_organic_toggle: bool("brand_organic_toggle", false), brand_content_toggle: bool("brand_content_toggle", false),
    is_aigc: bool("is_aigc", false),
  };
  // F18-15: ai_uretim (gerçekçi üretken AI medya; aivideo-platform.js aiUretimMi) is_aigc'i zorla açar. Yalnız true iken kanonik
  // JSON'a girer: false/yok iken çıktı (ve body_hash) öncekiyle bayt bayt aynı.
  const aiU = bool("ai_uretim", false);
  if (aiU) o.is_aigc = true;
  if (o.brand_content_toggle && pl === "SELF_ONLY") throw new Bad("tt_branded_private");
  if (v.duration_sec != null && v.duration_sec !== "") {
    const d = Number(v.duration_sec);
    if (!Number.isFinite(d) || d <= 0 || d > 36000) throw new Bad("platform_opts");
    o.duration_sec = Math.round(d * 10) / 10;
  }
  if (aiU) o.ai_uretim = true;
  return JSON.stringify(o);
}

// YouTube ayarları (platform_opts): { title, privacy_status, made_for_kids, ai_uretim? } → kanonik JSON (sabit sıra) ya da null.
// title 1–100 karakter, < ve > içeremez (YouTube reddeder: 400 yt_title); taslakta boş kalabilir, gönderme/onayda zorunlu
// (yt_opts). privacy_status varsayılanı "public". made_for_kids'in varsayılanı yok (COPPA beyanı): onayda zorunlu.
export const YT_TITLE_MAX = 100;
export function cleanYtOpts(v) {
  if (v == null) return null;
  if (typeof v !== "object" || Array.isArray(v)) throw new Bad("platform_opts");
  let title = null;
  if (v.title != null) {
    if (typeof v.title !== "string") throw new Bad("platform_opts");
    title = v.title.trim() || null;
    if (title && [...title].length > YT_TITLE_MAX) throw new Bad("platform_opts");
    if (title && /[<>]/.test(title)) throw new Bad("yt_title");
  }
  const ps = v.privacy_status == null || v.privacy_status === "" ? "public" : v.privacy_status;
  if (!YT_PRIVACY.includes(ps)) throw new Bad("platform_opts");
  if (v.made_for_kids != null && typeof v.made_for_kids !== "boolean") throw new Bad("platform_opts");
  // F18-15: ai_uretim → yüklemede status.containsSyntheticMedia: true. Yalnız true iken kanonik JSON'a girer (false/yok → eski çıktı).
  if (v.ai_uretim != null && typeof v.ai_uretim !== "boolean") throw new Bad("platform_opts");
  return JSON.stringify({ title, privacy_status: ps, made_for_kids: v.made_for_kids ?? null, ...(v.ai_uretim === true ? { ai_uretim: true } : {}) });
}
// Gönderme ve onay için: başlık ve çocuklara özel beyanı dolu mu
const ytReady = opts => { const o = parseOpts(opts); return !!(o && typeof o.title === "string" && o.title && typeof o.made_for_kids === "boolean"); };

// Instagram biçimi (platform_opts): { format: "post"|"reels"|"story"|"carousel", items?: [https URL…] } → kanonik JSON ya da
// null. post/reels null'a kanonikleşir (eski iş = görsel gönderi / video Reels; özet değişmez); post video, reels görsel
// medyayla 400 media_type. story: görsel ya da video, metin gönderilmez. carousel: 2–10 öğe (her biri cleanMedia kuralı,
// yoksa 400 ig_items); media_url her zaman items[0], media_type onun uzantısından.
export const IG_FORMATS = ["post", "reels", "story", "carousel"];
export const IG_ITEMS_MIN = 2, IG_ITEMS_MAX = 10;
const igFormatOf = v => (v && typeof v === "object" && !Array.isArray(v) ? v.format : undefined);
export function cleanIgItems(items) {
  if (!Array.isArray(items) || items.length < IG_ITEMS_MIN || items.length > IG_ITEMS_MAX) throw new Bad("ig_items");
  return items.map(u => {
    let m;
    try { m = cleanMedia(u); } catch { throw new Bad("ig_items"); }
    if (!m) throw new Bad("ig_items");
    return m;
  });
}
// F18-15: ai_uretim (gerçekçi üretken AI medya) Instagram/LinkedIn doğrudan kanalında beyan edilemez: Instagram'ın AI etiketi
// alanı (is_ai_generated) Meta App Review bitene kadar bağlı değil, LinkedIn API'sinde alan yok; iş cron ile API'den etiketsiz
// yayımlanırdı. Bu yüzden 400 ai_uretim_dogrudan: bu içerik yalnız hızlı paylaşla (uygulamada etiket elle açılarak) paylaşılır.
const aiDogrudanYok = v => { if (v && typeof v === "object" && !Array.isArray(v) && v.ai_uretim === true) throw new Bad("ai_uretim_dogrudan"); };
export function cleanIgOpts(v, media, mediaType) {
  if (v == null) return { opts: null, media, mediaType };
  if (typeof v !== "object" || Array.isArray(v)) throw new Bad("platform_opts");
  aiDogrudanYok(v);
  if (v.format == null) return { opts: null, media, mediaType }; // {} ya da biçimsiz nesne (ör. TikTok ayarı) → yok sayılır
  if (!IG_FORMATS.includes(v.format)) throw new Bad("platform_opts");
  if (v.format === "post") {
    if (mediaType === "video") throw new Bad("media_type");
    return { opts: null, media, mediaType };
  }
  if (v.format === "reels") {
    if (media && mediaType !== "video") throw new Bad("media_type");
    return { opts: null, media, mediaType };
  }
  if (v.format === "story") return { opts: JSON.stringify({ format: "story" }), media, mediaType };
  const items = cleanIgItems(v.items);
  return { opts: JSON.stringify({ format: "carousel", items }), media: items[0], mediaType: guessType(items[0]) };
}

// LinkedIn biçimi (platform_opts): { format: "text"|"image"|"multi_image"|"video"|"document", items?, title?, alt? } → kanonik
// JSON (format, items, title, alt sırası) ya da null. null/biçimsiz = eski iş (metin ya da tek görsel/video; özet değişmez).
// text: medya atılır. image: jpg/png/gif. multi_image: 2–10 görsel (yoksa 400 li_items), media_url = items[0]. video: yalnız
// .mp4 (LinkedIn yalnız MP4 kabul eder), başlık isteğe bağlı. document: .pdf, başlık zorunlu (LinkedIn belge gönderisi ister;
// taslakta da: yoksa 400 li_title). alt (erişilebilirlik metni) yalnız image/multi_image. Medyasız biçim 400 media_url.
export const LI_FORMATS = ["image", "multi_image", "video", "document"];
export const LI_ITEMS_MIN = 2, LI_ITEMS_MAX = 10, LI_TITLE_MAX = 200, LI_ALT_MAX = 300;
const LI_IMAGE_EXT = /\.(jpe?g|png|gif)$/;
const pathOf = u => { try { return u ? new URL(u).pathname.toLowerCase() : ""; } catch { return ""; } }; // lint-izin: ASCII uzantı denetimi (URL yolu)
export function cleanLiItems(items) {
  if (!Array.isArray(items) || items.length < LI_ITEMS_MIN || items.length > LI_ITEMS_MAX) throw new Bad("li_items");
  return items.map(u => {
    let m;
    try { m = cleanMedia(u); } catch { throw new Bad("li_items"); }
    if (!m || !LI_IMAGE_EXT.test(pathOf(m))) throw new Bad("li_items");
    return m;
  });
}
const liTitle = (v, required) => {
  if (v == null || v === "") { if (required) throw new Bad("li_title"); return null; }
  if (typeof v !== "string") throw new Bad("li_title");
  const t = v.trim();
  if (!t) { if (required) throw new Bad("li_title"); return null; }
  if ([...t].length > LI_TITLE_MAX || /[<>]/.test(t)) throw new Bad("li_title");
  return t;
};
export function cleanLiOpts(v, media, mediaType) {
  const legacy = () => {
    // Biçimsiz iş eski yoldur: yalnız metin paylaşılır (media_url saklanır, gönderilmez; publish-providers liFormat).
    // Biçimsiz video eskisi gibi, belge (pdf) de reddedilir; LinkedIn'de medyalı gönderi için format zorunlu.
    if (media && (mediaType === "video" || pathOf(media).endsWith(".pdf"))) throw new Bad("media_type");
    return { opts: null, media, mediaType };
  };
  if (v == null) return legacy();
  if (typeof v !== "object" || Array.isArray(v)) throw new Bad("li_opts");
  aiDogrudanYok(v);
  if (v.format == null) return legacy(); // {} ya da biçimsiz nesne (ör. TikTok ayarı) → yok sayılır
  if (v.format === "text") return { opts: null, media: null, mediaType: "image" };
  if (!LI_FORMATS.includes(v.format)) throw new Bad("li_opts");
  let alt = null;
  if (v.alt != null && v.alt !== "") {
    if (typeof v.alt !== "string" || [...v.alt].length > LI_ALT_MAX) throw new Bad("li_opts");
    alt = v.alt.trim() || null;
  }
  const out = (o, m, t) => ({ opts: JSON.stringify(o), media: m, mediaType: t });
  if (v.format === "multi_image") {
    const items = cleanLiItems(v.items);
    return out({ format: "multi_image", items, ...(alt && { alt }) }, items[0], "image");
  }
  if (!media) throw new Bad("media_url");
  const p = pathOf(media);
  if (v.format === "image") {
    if (!LI_IMAGE_EXT.test(p)) throw new Bad("media_type");
    return out({ format: "image", ...(alt && { alt }) }, media, "image");
  }
  if (v.format === "video") {
    if (!p.endsWith(".mp4")) throw new Bad("media_type");
    const title = liTitle(v.title, false);
    return out({ format: "video", ...(title && { title }) }, media, "video");
  }
  if (!p.endsWith(".pdf")) throw new Bad("media_type");
  return out({ format: "document", title: liTitle(v.title, true) }, media, "image");
}

// Bir işin bu turdaki en kötü dış istek sayısı: IG karusel yenileme 1 + sınır 1 + öğe başına oluşturma/yoklama 1 + ebeveyn 1
// + 2 yoklama + yayın 1 = 6 + öğe; LinkedIn biçime ve ilerlemeye göre (liCost: metin 1, çoklu görsel 3 × kalan öğe + 1, video
// yükleme turu COST.linkedin); öteki her şey COST[platform]. publishTick iş başı kontrolü ve 401 sonrası ikinci deneme.
// min: işin bu turda ilerleyebilmesi için gereken en az istek (LinkedIn görsel(ler)i öğe öğe bütçeye bakıp kısmi ilerler:
// bir öğe 3 + son öğeyse gönderi 1); tam maliyeti peşin istemek 10 görselli işi ve arkasındaki işleri her tur bırakırdı.
export function jobCost(job, min = false) {
  if (job?.platform === "linkedin") return liCost(job, min);
  if (job?.platform === "instagram") {
    const o = parseOpts(job.platform_opts);
    if (o?.format === "carousel" && Array.isArray(o.items)) return COST.instagram + o.items.length;
  }
  return COST[job?.platform];
}

// /publish/jobs, /publish/jobs/:id, /publish/jobs/:id/(submit|approve|cancel|retry|done); GET /publish/tiktok/creator
const ROUTE = /^\/publish\/jobs(?:\/(\d{1,12}))?(?:\/(submit|approve|cancel|retry|done))?$/;

export async function publish(req, url, env, origin, f = fetch) {
  const site = platformSite(env, origin);
  if (!site) return reply({ ok: false, error: "origin" }, 403, origin); // origin index.js süzgecinden: izinli değilse null
  const g = gates(env);
  if (!g || !g.sites.includes(site)) return reply({ ok: false, error: "not_ready" }, 503, origin); // 0 D1
  try {
    // Video yükleme (publish-media.js): gövde ham video, JSON okunmaz (req.text() 25 MB'ı belleğe alırdı). Yol birebir eşlenir:
    // e-posta kapısı (index.js GATED) da birebir eşler, sondaki eğik çizgi 404. GET/HEAD /publish/media/<key> index.js'te.
    if (url.pathname === "/publish/media" || url.pathname.startsWith("/publish/media/")) return await mediaPost(req, url, env, origin, site);
    let body = {};
    if (req.method === "POST" || req.method === "PUT") {
      const text = await req.text();
      if (text.length > MAX_BODY) throw new Bad("size", 413);
      try { body = text ? JSON.parse(text) : {}; } catch { throw new Bad("json"); }
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Bad("json");
    }
    const token = (req.headers.get("authorization") || "").match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    // Oturum platform.js ile aynı yoldan: rolü sitede kabul edilmeyen (pasif) hesap 401 auth (src/sites.js roles)
    const user = await sessionUser(env, token, site);
    if (!user) throw new Bad("auth", 401);
    const path = url.pathname.replace(/\/+$/, "");
    const c = { env, origin, site, g, user, body };
    if (path === "/publish/tiktok/creator") {
      if (req.method !== "GET") throw new Bad("not_found", 404);
      needPlan(c);
      return await creator(c, url, f);
    }
    const m = path.match(ROUTE);
    if (!m) throw new Bad("not_found", 404);
    const id = m[1] ? Number(m[1]) : null, act = m[2];
    if (!id) {
      if (act) throw new Bad("not_found", 404);
      if (req.method === "GET") return url.searchParams.get("ozet") === "1" ? await summary(c) : await list(c);
      if (req.method === "POST") { needPlan(c); return await create(c); }
      throw new Bad("not_found", 404);
    }
    const job = await own(c, id);
    if (!act) {
      if (req.method === "GET") return await show(c, job);
      if (req.method === "PUT") return await edit(c, job);
      throw new Bad("not_found", 404);
    }
    if (req.method !== "POST") throw new Bad("not_found", 404);
    if (act === "submit" || act === "approve" || act === "retry") needPlan(c);
    // Kullanıcı eylemleri tablonun yalnız kendi kısmını kullanır: gönder yalnız taslaktan, "yayınlandı" işareti yalnız
    // kontrol'den (yayinlaniyor'daki iş cron'undur; planlandi → onay_bekliyor yalnız düzenlemeyle, onay silinerek)
    if (act === "submit") {
      // YouTube: başlık ve çocuklara özel beyanı olmadan onaya gönderilmez (taslakta boş kalabilir)
      if (job.platform === "youtube" && job.state === "taslak" && !ytReady(job.platform_opts)) throw new Bad("yt_opts");
      await move(env, job.state === "taslak" ? job : { ...job, state: "-" }, "onay_bekliyor", user.id, "submitted");
    }
    else if (act === "approve") await approve(c, job, false);
    else if (act === "retry") await approve(c, job, true);
    else if (act === "cancel") {
      if (ttUploading(job)) throw new Bad("tt_uploading", 409);
      // ykux3: başarısız işi kaldırma = aynı iki ifade (UPDATE + olay); updated_at yerinde, hata kodu önekle saklanır
      if (job.state === "basarisiz") await move(env, job, "iptal", user.id, "dismissed", `, idem_key = NULL, last_error = '${DISMISSED}' || COALESCE(last_error, '')`, [], "", [], false);
      else await move(env, job, "iptal", user.id, "cancelled", ", idem_key = NULL");
    }
    else if (act === "done") await move(env, job.state === "kontrol" ? job : { ...job, state: "-" }, "yayinlandi", user.id, "user_done");
    return ok(c, { job: view(await own(c, id)) });
  } catch (e) {
    if (e instanceof Bad) return reply({ ...e.extra, ok: false, error: e.code }, e.status, origin);
    console.error(errText(e));
    return reply({ ok: false, error: "server" }, 500, origin);
  }
}

const ok = (c, body) => reply({ ok: true, ...body }, 200, c.origin);

// POST /publish/media: oturum + Pro planı; MEDYA (KV) bağlaması yoksa 503 not_ready (istemci yedek yola geçer)
async function mediaPost(req, url, env, origin, site) {
  if (url.pathname !== "/publish/media" || req.method !== "POST") throw new Bad("not_found", 404);
  if (!env.MEDYA) throw new Bad("not_ready", 503);
  const token = (req.headers.get("authorization") || "").match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
  const user = await sessionUser(env, token, site);
  if (!user) throw new Bad("auth", 401);
  needPlan({ env, origin, site, user });
  const [status, body] = await mediaUpload(env, req, url, user);
  return reply(body, status, origin);
}

// Başkasının işi yokmuş gibi: 404
async function own(c, id) {
  const job = await c.env.DB.prepare("SELECT * FROM publish_jobs WHERE id = ? AND user_id = ?").bind(id, c.user.id).first();
  if (!job) throw new Bad("not_found", 404);
  return job;
}

// ykux7 (Y-1): kuyruk ekranı açık işlerin hepsini görür (ACIK_STATES: OPEN_STATES + basarisiz + kontrol), bitmiş işlerin (yayinlandi,
// iptal) yalnız son BITTI_LIMIT tanesini. Eski "son 100 iş" (ORDER BY id DESC LIMIT 100) 100'den çok işi olan hesapta eski bir planlandi işi
// ekrandan ve Genel bakış sayısından düşürüyordu; cron onu yine yayınlardı (habersiz yayın). Tek D1 çağrısı, iki SELECT (UNION ALL); ikisi de
// publish_user (user_id, id) dizinini kullanır (göç yok). Açık kümede güvenlik tavanı ACIK_LIMIT: dolarsa önce en eski başarısızlar düşer
// (planlandi/taslak/onay/kontrol hiç düşmez; MAX_OPEN 100 açık iş). Özet aynı açık alt sorguyu sayar (ekranla birebir).
// done_limit: istemci "son N yayınlanan ve iptal edilen" ipucunu buna göre yazar (alan yoksa eski sunucu: son 100 iş kuralı).
// Bilinen maliyet: (user_id, state) dizini yok; açık küme publish_user ile kullanıcının TÜM iş satırlarını tarar (bitmiş işler silinmez), yani D1
// okunan satır sayısı ve sorgu süresi iş geçmişiyle büyür (worker CPU'su değil; eski LIMIT 100 sabitti). Öneri: göç 0061
// publish_user_state (user_id, state, id) — ayrı iş. Özet (OZET_SQL) aynı alt sorguyu kullanır.
export const ACIK_STATES = [...OPEN_STATES, "basarisiz", "kontrol"];
export const BITTI_STATES = ["yayinlandi", "iptal"];
export const BITTI_LIMIT = 50;
const ACIK_LIMIT = 300;
const ACIK_SQL = (cols = "*") => `SELECT ${cols} FROM publish_jobs WHERE user_id = ? AND state IN (${ACIK_STATES.map(() => "?").join(", ")})
  ORDER BY state = 'basarisiz', id DESC LIMIT ${ACIK_LIMIT}`;
export const LIST_SQL = `SELECT * FROM (${ACIK_SQL()})
UNION ALL SELECT * FROM (SELECT * FROM publish_jobs WHERE user_id = ? AND state IN (${BITTI_STATES.map(() => "?").join(", ")}) ORDER BY id DESC LIMIT ${BITTI_LIMIT})
ORDER BY id DESC`;
// li2ux9 (CK-8): paylaş kartı gönderinin hangi LinkedIn hesabında yayınlanacağını düğmeye basmadan yazar. Yalnız oturum sahibinin kendi satırı
// (user_id = c.user.id; istekten kimlik okunmaz), yalnız ad ve durum: belirteç, kapsam ve kimlikler yanıta girmez. Kararlar iş açma ve onayla
// aynı: bağlı satır + external_id yoksa "yok" (not_found / not_connected), yazma kapsamı yoksa "yeniden" (reconnect_required). Düşen bağlantı
// (status error) ve yenilenemeyecek süresi bitmiş belirteç de "yeniden". Okunamazsa alan hiç gelmez, liste yine döner (istemci eskisi gibi çalışır).
export const LI_HESAP_SQL = `SELECT a.handle, a.status, a.external_id IS NOT NULL AS kimlikli, t.scope,
  (t.refresh_token IS NULL AND t.expires_at IS NOT NULL AND t.expires_at <= datetime('now')) AS bitti
FROM social_accounts a LEFT JOIN oauth_tokens t ON t.user_id = a.user_id AND t.platform = a.platform
WHERE a.user_id = ? AND a.platform = 'linkedin'`;
async function liHesap(c) {
  try {
    const r = await c.env.DB.prepare(LI_HESAP_SQL).bind(c.user.id).first();
    const durum = r?.status === "error" ? "yeniden" : r?.status !== "connected" || !r.kimlikli ? "yok"
      : hasWriteScope(r.scope, "linkedin") && !r.bitti ? "bagli" : "yeniden";
    return { li_hesap: { ad: durum === "yok" ? null : String(r.handle ?? "").trim() || null, durum } };
  } catch { return {}; }
}
async function list(c) {
  const { results } = await c.env.DB.prepare(LIST_SQL).bind(c.user.id, ...ACIK_STATES, c.user.id, ...BITTI_STATES).all();
  // platforms: arayüz yalnız bunları gösterir (eski worker bu alanı vermez → arayüzde TikTok yok)
  const platforms = c.g.platforms.filter(p => platformOpen(c.env, p, c.user.id));
  // media_upload: POST /publish/media açık mı (MEDYA bağlaması); false ise istemci videoyu indirip medyasız taslak ekler
  return ok(c, { jobs: results.map(view), enabled: true, media_types: MEDIA_TYPES, media_mimes: MEDIA_MIMES, li_formats: LI_FORMATS, platforms, media_upload: !!c.env.MEDYA, done_limit: BITTI_LIMIT, ...(platforms.includes("linkedin") && await liHesap(c)), ...(PLAN_SITES.includes(c.site) && { plan_required: planGated(c) ? UPGRADE_PLAN : null }) });
}

// GET /publish/jobs?ozet=1 (Genel bakış "Bekleyenler"): eylem bekleyen (onay_bekliyor, basarisiz, kontrol) ve planlanmış
// durumların sayısı; gövde, medya ve platform listesi gönderilmez. Kimlik ve kapılar liste ile aynı (bölüm kapalıysa 503
// not_ready, 0 D1). Plan kapalıysa (SMC basic/deneme) sorgu çalışmaz: { plan_required: "pro", ozet: null } — istemci kilitli
// aracı "boş" gibi göstermesin. ykux7: sayım listenin açık kümesinde (ACIK_SQL; aynı tavan ve sıra): Genel bakış "2 başarısız" derse kuyruk
// ekranı o iki işi gösterir; eski planlı iş artık sayıdan düşmez. (user_id, state) dizini yok; publish_user (user_id, id) ile okunur (göç yok).
export const OZET_STATES = ["onay_bekliyor", "basarisiz", "kontrol", "planlandi"];
export const OZET_SQL = `SELECT state, count(*) AS n FROM (${ACIK_SQL("state, id")}) WHERE state IN (${OZET_STATES.map(() => "?").join(", ")}) GROUP BY state`;
async function summary(c) {
  const plan = PLAN_SITES.includes(c.site) ? { plan_required: planGated(c) ? UPGRADE_PLAN : null } : {};
  if (plan.plan_required) return ok(c, { ...plan, ozet: null });
  const { results } = await c.env.DB.prepare(OZET_SQL).bind(c.user.id, ...ACIK_STATES, ...OZET_STATES).all();
  const ozet = Object.fromEntries(OZET_STATES.map(s => [s, 0]));
  for (const r of results || []) if (r.state in ozet) ozet[r.state] = Number(r.n) || 0;
  return ok(c, { ...plan, ozet });
}

// ykux7: ayrıntıda held (HELD_SQL, heldOf; LEASE_SQL'in yanında)
async function show(c, job) {
  const evq = c.env.DB.prepare(
    "SELECT at, actor, from_state, to_state, note FROM publish_events WHERE job_id = ? ORDER BY id DESC LIMIT 50",
  ).bind(job.id).all();
  const hq = job.state === "planlandi" ? c.env.DB.prepare(HELD_SQL).bind(job.id, c.user.id).first() : null;
  const [{ results }, h] = await Promise.all([evq, hq]);
  return ok(c, { job: { ...view(job), ...(job.state === "planlandi" && { held: heldOf(h) }) }, events: results.map(e => ({ ...e, at: iso(e.at), by: e.actor == null ? "system" : "user", actor: undefined })) });
}

// Hesap sunucuda çözülür: kullanıcının o platformdaki bağlı hesabı. Verilen account_id başkasınınsa ya da farklıysa 404.
async function create(c) {
  const { env, user, body, g } = c;
  const rid = typeof body.rid === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(body.rid) ? body.rid : null;
  if (!rid) throw new Bad("rid");
  if (!g.platforms.includes(body.platform) || !platformOpen(env, body.platform, user.id)) throw new Bad("platform");
  const platform = body.platform;
  const ig = platform === "instagram";
  const text = cleanBody(body.body, platform, ig && igFormatOf(body.platform_opts) === "story"), runAt = optRunAt(body.run_at);
  const kaynak = cleanKaynak(body.kaynak);
  let media = cleanMedia(body.media_url);
  let mediaType = cleanMediaType(body.media_type, media, platform);
  let opts = platform === "tiktok" ? cleanOpts(body.platform_opts) : platform === "youtube" ? cleanYtOpts(body.platform_opts) : null;
  if (ig) ({ opts, media, mediaType } = cleanIgOpts(body.platform_opts, media, mediaType));
  if (platform === "linkedin") ({ opts, media, mediaType } = cleanLiOpts(body.platform_opts, media, mediaType));
  const dup = await env.DB.prepare("SELECT * FROM publish_jobs WHERE rid = ?").bind(rid).first();
  if (dup) {
    if (dup.user_id !== user.id) throw new Bad("rid", 409);
    return ok(c, { job: view(dup), dup: true });
  }
  const open = await env.DB.prepare(`SELECT count(*) AS n FROM publish_jobs WHERE user_id = ? AND state IN (${OPEN_STATES.map(() => "?").join(", ")})`)
    .bind(user.id, ...OPEN_STATES).first();
  if ((open?.n || 0) >= MAX_OPEN) throw new Bad("limit", 409);
  const acc = await env.DB.prepare("SELECT id, external_id FROM social_accounts WHERE user_id = ? AND platform = ? AND status = 'connected'")
    .bind(user.id, platform).first();
  if (!acc || (body.account_id != null && Number(body.account_id) !== acc.id)) throw new Bad("not_found", 404);
  if (!acc.external_id) throw new Bad("not_connected", 409);
  const hash = await bodyHash(platform, text, media, mediaType, opts);
  // platform_opts yalnız TikTok'ta, YouTube'da ve biçimli IG (Hikâye/Karusel) / LinkedIn (görsel/çoklu/video/belge) işinde
  // INSERT'e girer: 0027'siz ortamda biçimsiz LinkedIn ve Instagram işi açılmaya devam eder. kaynak da yalnız verilmişse
  // girer (kaynaksız istek SQL'i birebir eski); 0038'siz ortamda kaynaklı INSERT düşerse kaynaksız yeniden denenir.
  const withOpts = platform === "tiktok" || platform === "youtube" || opts != null;
  const insert = k => {
    const cols = ["user_id", "site", "account_id", "account_external_id", "platform", "body", "media_url", "media_type", "body_hash", "run_at", "rid",
      ...(withOpts ? ["platform_opts"] : []), ...(k ? ["kaynak"] : [])];
    return env.DB.prepare(
      `INSERT INTO publish_jobs (${cols.join(", ")})
       VALUES (${cols.map(() => "?").join(", ")}) ON CONFLICT (rid) DO NOTHING RETURNING *`,
    ).bind(user.id, c.site, acc.id, acc.external_id, platform, text, media, mediaType, hash, runAt, rid, ...(withOpts ? [opts] : []), ...(k ? [k] : [])).first();
  };
  let row;
  try { row = await insert(kaynak); } catch (e) {
    if (!kaynak || !noKaynakCol(e)) throw e;
    row = await insert(null);
  }
  if (!row) { // aynı rid ile eşzamanlı istek
    const again = await env.DB.prepare("SELECT * FROM publish_jobs WHERE rid = ? AND user_id = ?").bind(rid, user.id).first();
    if (!again) throw new Bad("rid", 409);
    return ok(c, { job: view(again), dup: true });
  }
  await env.DB.prepare("INSERT INTO publish_events (job_id, actor, from_state, to_state, note) VALUES (?, ?, NULL, 'taslak', 'created')").bind(row.id, user.id).run();
  return ok(c, { job: view(row) });
}

// Düzenleme yalnız taslak/onay_bekliyor/planlandi'da; özet yeniden hesaplanır, konteyner atılır. planlandi → onay_bekliyor
// (onay ve idem_key silinir): onaylanmamış metin yayınlanmaz.
async function edit(c, job) {
  const { env, user, body: b } = c;
  if (!EDITABLE.includes(job.state)) throw new Bad("state", 409);
  if (ttUploading(job)) throw new Bad("tt_uploading", 409);
  const tt = job.platform === "tiktok", ig = job.platform === "instagram", yt = job.platform === "youtube", li = job.platform === "linkedin";
  // IG biçimi: istekte varsa yeniden temizlenir, yoksa kayıtlı biçim korunur ve yeni medyayla yeniden doğrulanır
  const igRaw = ig ? ("platform_opts" in b ? b.platform_opts : parseOpts(job.platform_opts)) : null;
  const liRaw = li ? ("platform_opts" in b ? b.platform_opts : parseOpts(job.platform_opts)) : null; // LinkedIn de aynı kural
  const text = "body" in b ? cleanBody(b.body, job.platform, ig && igFormatOf(igRaw) === "story") : job.body;
  let media = "media_url" in b ? cleanMedia(b.media_url) : job.media_url;
  // media_type verilmezse: medya değiştiyse uzantıdan yeniden çıkarılır, değişmediyse eski değer kalır
  let mediaType = cleanMediaType("media_type" in b ? b.media_type : media === job.media_url ? job.media_type || "image" : undefined, media, job.platform);
  const runAt = "run_at" in b ? optRunAt(b.run_at) : job.run_at;
  // b.kaynak bilerek okunmaz: kaynak yalnız oluşturmada yazılır, UPDATE o sütuna dokunmaz (silinmez, değişmez)
  // platform_opts TikTok'ta, YouTube'da, Instagram'da ve LinkedIn'de okunur/yazılır
  // F18-15: ai_uretim yapışkan: bir kez beyan edilen gerçekçi AI medya, düzenlemede alan gönderilmese de (kuyruk arayüzü) düşmez
  // platform_opts: null (ayarları sil) da beyanı silmez: { ai_uretim: true } kalır (eksik beyan yerine fazla beyan; plan sapması 4).
  // Nesne olmayan diğer değerler (dizi, metin) olduğu gibi geçer ve cleanOpts/cleanYtOpts 400 platform_opts verir.
  const aiYap = v => !((tt || yt) && parseOpts(job.platform_opts)?.ai_uretim === true) ? v
    : v == null ? { ai_uretim: true } : typeof v === "object" && !Array.isArray(v) ? { ...v, ai_uretim: true } : v;
  let opts = tt ? ("platform_opts" in b ? cleanOpts(aiYap(b.platform_opts)) : job.platform_opts ?? null)
    : yt ? ("platform_opts" in b ? cleanYtOpts(aiYap(b.platform_opts)) : job.platform_opts ?? null) : null;
  if (ig) ({ opts, media, mediaType } = cleanIgOpts(igRaw, media, mediaType));
  if (li) ({ opts, media, mediaType } = cleanLiOpts(liRaw, media, mediaType));
  // IG/LinkedIn'de sütun yalnız biçim varsa ya da vardıysa yazılır (0027'siz ortamda biçimsiz düzenleme çalışmaya devam eder)
  const writeOpts = tt || yt || ((ig || li) && (opts != null || job.platform_opts != null));
  const to = job.state === "planlandi" ? "onay_bekliyor" : job.state;
  const hash = await bodyHash(job.platform, text, media, mediaType, opts);
  const [u] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE publish_jobs SET body = ?, media_url = ?, media_type = ?, run_at = ?, body_hash = ?, container_id = NULL, state = ?, approved_by = NULL,
         approved_at = NULL, approved_hash = NULL, idem_key = NULL, updated_at = datetime('now')${writeOpts ? ", platform_opts = ?" : ""} WHERE id = ? AND user_id = ? AND state = ?`,
    ).bind(text, media, mediaType, runAt, hash, to, ...(writeOpts ? [opts] : []), job.id, user.id, job.state),
    env.DB.prepare("INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT ?, ?, ?, ?, 'edited' WHERE changes() > 0")
      .bind(job.id, user.id, job.state, to),
  ]);
  if (!u.meta.changes) throw new Bad("state", 409);
  return ok(c, { job: view(await own(c, job.id)) });
}

// Tek geçiş yolu (kullanıcı eylemleri): tablo dışı 409; koşullu UPDATE 0 satırsa (yarış) 409.
// touch false: updated_at yazılmaz (ykux3 kaldırma; kesicinin "son hata anı" kaldırma anı olmasın)
async function move(env, job, to, actor, note, set = "", args = [], where = "", whereArgs = [], touch = true) {
  if (!canMove(job.state, to)) throw new Bad("state", 409);
  const [u] = await env.DB.batch([
    env.DB.prepare(`UPDATE publish_jobs SET state = ?${touch ? ", updated_at = datetime('now')" : ""}${set} WHERE id = ? AND user_id = ? AND state = ?${where}`)
      .bind(to, ...args, job.id, job.user_id, job.state, ...whereArgs),
    env.DB.prepare("INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT ?, ?, ?, ?, ? WHERE changes() > 0")
      .bind(job.id, actor, job.state, to, note),
  ]);
  if (!u.meta.changes) throw new Bad("state", 409);
}

// Onay (onay_bekliyor → planlandi) ve yeniden deneme (basarisiz/kontrol → planlandi) taze onaydır: okunan özet onaylanır
// (body_hash = ? koşulu), hesap kimliği o anki bağlı hesaptan yazılır, deneme sayacı sıfırlanır. idem_key çakışırsa 409.
async function approve(c, job, retry) {
  const { env, user, body: b, g } = c;
  if (retry ? !["basarisiz", "kontrol"].includes(job.state) : job.state !== "onay_bekliyor") throw new Bad("state", 409);
  // gorulen {ozet, run_at}: kullanıcının ekranında duran içerik ve saat (GET'in verdiği değerler). İş başka ekranda değiştiyse
  // görülmeyen metin/saat onaylanmaz: 409 changed + güncel iş. Alan yoksa (eski istemci) eski davranış.
  const gorulen = b.gorulen && typeof b.gorulen === "object" ? b.gorulen : null;
  if (gorulen && (gorulen.ozet !== job.body_hash || (gorulen.run_at ?? null) !== iso(job.run_at))) throw new Bad("changed", 409, { job: view(job) });
  if (!g.platforms.includes(job.platform) || !platformOpen(env, job.platform, user.id)) throw new Bad("platform");
  const igOpts = job.platform === "instagram" ? parseOpts(job.platform_opts) : null;
  if (!job.body && igOpts?.format !== "story") throw new Bad("body"); // Hikâye'de metin gönderilmez
  if (igOpts?.format === "carousel") cleanIgItems(igOpts.items);
  if ((job.platform === "instagram" || job.platform === "tiktok" || job.platform === "youtube") && !job.media_url) throw new Bad("media_url");
  // LinkedIn biçimi (görsel/çoklu görsel/video/belge) medyasız onaylanmaz; çoklu görsel ve belge başlığı yeniden denetlenir
  const liOpts = job.platform === "linkedin" ? parseOpts(job.platform_opts) : null;
  // Biçimsiz LinkedIn işi yalnız metin paylaşır (eski yol); biçimsiz video eskisi gibi onaylanmaz
  if (job.platform === "linkedin" && liOpts?.format == null && job.media_type === "video") throw new Bad("media_type");
  if (liOpts?.format != null) {
    if (!LI_FORMATS.includes(liOpts.format)) throw new Bad("li_opts");
    if (!job.media_url) throw new Bad("media_url");
    if (liOpts.format === "multi_image") cleanLiItems(liOpts.items);
    if (liOpts.format === "document") liTitle(liOpts.title, true);
  }
  if (job.platform === "tiktok") {
    if (job.media_type !== "video") throw new Bad("media_type");
    // Ayarsız TikTok işi onaylanamaz: gizlilik kullanıcı seçimi olmalı (varsayılan yok)
    if (!TT_PRIVACY.includes(parseOpts(job.platform_opts)?.privacy_level)) throw new Bad("tt_opts");
  }
  if (job.platform === "youtube") {
    if (job.media_type !== "video") throw new Bad("media_type");
    // Başlık ve çocuklara özel beyanı (varsayılanı yok) olmadan YouTube işi onaylanamaz
    if (!ytReady(job.platform_opts)) throw new Bad("yt_opts");
  }
  const now = Date.now();
  let runAt = optRunAt(b.run_at) || job.run_at;
  if (retry && !optRunAt(b.run_at)) runAt = job.run_at && fromSql(job.run_at) > now ? job.run_at : toSql(now);
  if (!runAt) throw new Bad("run_at");
  const at = fromSql(runAt);
  if (!(at >= now - PAST_GRACE_MS && at <= now + MAX_DAYS * 86400000)) throw new Bad("run_at");
  // Kendi depomuzdaki video 7 günde silinir (publish-media.js MEDIA_TTL): daha ileri onay, saatinde tt_media_404 / Meta 404 olurdu
  // (karusel / çoklu görselde her öğe: ilk öğe dış adres, sonrakiler bizim depodan olabilir)
  const items = (igOpts ?? liOpts)?.items;
  if (at > now + MEDIA_PLAN_DAYS * 86400000 && (selfMediaKey(env, job.media_url) || (Array.isArray(items) && items.some(u => selfMediaKey(env, u)))))
    throw new Bad("run_at", 400, { max_days: MEDIA_PLAN_DAYS });
  const acc = await env.DB.prepare("SELECT external_id FROM social_accounts WHERE id = ? AND user_id = ? AND platform = ? AND status = 'connected'")
    .bind(job.account_id, user.id, job.platform).first();
  if (!acc?.external_id) throw new Bad("not_connected", 409);
  // Kapı 4 onayda da: yazma kapsamı olmayan token'la planlanan iş kiralanmaz ve 24 sa sonra bayatlardı; şimdiden söylenir
  const tok = await env.DB.prepare("SELECT scope FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(user.id, job.platform).first();
  if (!hasWriteScope(tok?.scope, job.platform)) throw new Bad("reconnect_required", 409);
  const idem = await sha256(`${job.account_id}|${job.body_hash}|${runAt}`);
  // Ölü IG konteyneri (ERROR/EXPIRED ya da 24 sa bayat) yeniden denemede atılır: yoksa aynı kimlik yoklanır ve iş hemen
  // yine düşer. Bu konteynerler hiç yayınlanmamıştır; kontrol'de konteyner kalır (çift gönderiyi already_published önler).
  // TikTok: publish_id yalnız TikTok'un kesin FAILED dediği işte atılır (tt_failed:*; video yayınlanmadı). Öteki hatalarda
  // (reconnect, max_attempts, yoklama hataları) video gönderilmiş olabilir: yeniden deneme aynı publish_id'yi yoklar.
  // Yükleme hiç ulaşmadıysa (206/403/4xx PUT) ya da TikTok kimliği tanımıyorsa (invalid_publish_id → kontrol) kimlik
  // zaten finish'te atılmıştır (clear).
  // IG karusel "k:…" kaydı (ebeveyn henüz kurulmadı; ebeveyn kimliği media_publish'ten önce yazılır) her yeniden denemede
  // atılır: görsel öğeler yoklanmaz, 24 saatte süresi geçen öğe ebeveyn POST'unda düz 400 (ig_400) verir ve iş döngüde
  // kalırdı. Yayınlanmamış öğe konteyneri gönderi değildir; çift gönderi riski yok.
  // LinkedIn "li:" kaydı (yüklenmiş görsel/belge/video URN'leri; gönderi değil) her onayda atılır (yalnız yeniden denemede
  // değil): hesap değişince (CHANGED → onay_bekliyor) URN'ler eski üyeye aittir; medya baştan, yeni sahiple yüklenir.
  const dropContainer = (job.platform === "linkedin" && String(job.container_id ?? "").startsWith("li:")) ||
    (retry && ((job.platform === "instagram" && String(job.container_id ?? "").startsWith("k:")) ||
    (job.state === "basarisiz" && (job.platform === "tiktok"
      ? /^tt_failed:/.test(job.last_error || "")
      : /^(ig_container_|stale$|stale_not_connected$)/.test(job.last_error || "")))));
  try {
    await move(env, job, "planlandi", user.id, retry ? "retry" : "approved",
      `, run_at = ?, approved_by = ?, approved_at = datetime('now'), approved_hash = body_hash, idem_key = ?, account_external_id = ?,
         attempts = 0, next_try_at = NULL, last_error = NULL, lease_until = NULL${dropContainer ? ", container_id = NULL" : ""}`,
      [runAt, user.id, idem, acc.external_id], ` AND body_hash = ?${gorulen ? " AND run_at IS ?" : ""}`, [job.body_hash, ...(gorulen ? [job.run_at] : [])]);
  } catch (e) {
    // Denetimden sonra araya giren düzenleme: koşullu UPDATE 0 satır döner; durum aynıysa değişen içerik ya da saattir
    if (gorulen && e instanceof Bad && e.code === "state") {
      const son = await own(c, job.id);
      if (son.state === job.state) throw new Bad("changed", 409, { job: view(son) });
    }
    if (/UNIQUE/i.test(e?.message || "")) throw new Bad("duplicate", 409);
    throw e;
  }
}

// GET /publish/tiktok/creator?account=<id>: TikTok paylaşım ekranının verisi (creator_info; TikTok Direct Post UX kuralları).
// Gizlilik seçenekleri varsayılansız döner; yorum/Duet/Stitch'i hesap kapattıysa arayüz kutuyu kilitler. Metinler arayüzde.
// Token eskiyse ya da süresi geçtiyse önce yenilenir (aynı CAS). Yazma kapsamı yoksa 409 reconnect_required (izin ver).
async function creator(c, url, f) {
  const { env, user, g } = c;
  if (!g.platforms.includes("tiktok") || !platformOpen(env, "tiktok", user.id)) throw new Bad("platform");
  const want = url.searchParams.get("account");
  const acc = await env.DB.prepare("SELECT id, external_id FROM social_accounts WHERE user_id = ? AND platform = 'tiktok' AND status = 'connected'")
    .bind(user.id).first();
  if (!acc || (want != null && want !== "" && Number(want) !== acc.id)) throw new Bad("not_found", 404);
  if (!acc.external_id) throw new Bad("not_connected", 409);
  const tok = await env.DB.prepare(TOKEN_SQL).bind(STALE_AT.tiktok, acc.id, user.id, acc.external_id).first();
  if (!tok) throw new Bad("not_connected", 409);
  if (!hasWriteScope(tok.scope, "tiktok")) throw new Bad("reconnect_required", 409);
  let token;
  try { token = await decrypt(env, tok.access_token); } catch { token = null; }
  if (!token) throw new Bad("reconnect_required", 409);
  if (tok.stale) {
    const r = await renewToken(env, f, "tiktok", user.id, tok, token);
    let fresh = null;
    if (r.fresh) { try { fresh = await decrypt(env, r.fresh); } catch { fresh = null; } }
    if (r.token) token = r.token;
    else if (fresh) token = fresh; // başka yol (cron) az önce yeniledi: onun token'ı kullanılır
    else if (r.fail === "hard") throw new Bad("reconnect_required", 409);
    else if (tok.expired) throw new Bad(r.fail === "changed" ? "retry" : "provider", 503);
  }
  const r = await tiktokCreator(token, f);
  if (r.out) {
    if (r.out.auth || r.out.code === "tt_no_publish_scope") throw new Bad("reconnect_required", 409);
    // Hesap şu an paylaşamıyor (günlük gönderi sınırı / etkin kullanıcı sınırı): arayüz formu kilitler, sonra dene der
    if (r.out.code === "tt_spam_risk_too_many_posts" || r.out.code === "tt_reached_active_user_cap") throw new Bad("tt_cannot_post_now", 429);
    throw new Bad("provider", 502, { code: r.out.code });
  }
  const cr = r.creator;
  return ok(c, {
    creator: { nickname: cr.nickname, username: cr.username, avatar: cr.avatar },
    privacy_options: cr.privacy_options, only_self: cr.only_self,
    comment_disabled: cr.comment_disabled, duet_disabled: cr.duet_disabled, stitch_disabled: cr.stitch_disabled,
    max_duration_sec: cr.max_duration_sec,
  });
}

// ---- cron: publishTick ----

// Hazırlık (kiradan önce; tek batch 7 ifade, ardından plan düşüşü batch'i 2 ifade, toplam PREP_D1): süresi geçen kira →
// kontrol (istek gitmiş olabilir); 24 sa bayat planlandi → basarisiz (yeniden bağlanmalı hesabın zamanı gelen işi de: 'reconnect');
// hesap başka kimlikle yeniden bağlandıysa planlandi → onay_bekliyor (onay silinir); 90 gün saklama. Her geçiş önce olayını yazar (aynı koşul, aynı işlem).
const EXPIRED = "state = 'yayinlaniyor' AND lease_until <= datetime('now')";
// TikTok'ta publish_id kayıtlı iş (video yüklenmiş olabilir) bayatlayınca basarisiz değil kontrol'e düşer (tt_processing_timeout):
// yayınlanmış olabilir, kullanıcı TikTok'ta bakar. Ek olarak onaydan beri 2 sa'tir işleniyor (tt_processing) yoklanan iş de.
const TT_HELD = "platform = 'tiktok' AND container_id IS NOT NULL";
// ytreauth (26.12): hesap kalıcı yetki hatasıyla düştüyse (oauth.js kaliciYetki: status 'error', error 'reauth_required') zamanı gelen
// iş 24 saat bayatlamayı beklemeden basarisiz olur, last_error 'reconnect' (runJob'un yenileme reddiyle aynı kod; kuyruk "yeniden bağla"
// der). Zamanı gelmemiş iş planlandi kalır: o ana kadar yeniden bağlanırsa yayınlanır. TT_HELD hariç (video yüklenmiş olabilir; eski yol).
const REAUTH_DUE = `NOT (${TT_HELD}) AND COALESCE(next_try_at, run_at) <= datetime('now') AND EXISTS (SELECT 1 FROM social_accounts a
  WHERE a.id = publish_jobs.account_id AND a.status = 'error' AND a.error = 'reauth_required')`;
const STALE = `state = 'planlandi' AND (run_at <= datetime('now', '-24 hours') OR (${TT_HELD} AND EXISTS (SELECT 1 FROM publish_events e
  WHERE e.job_id = publish_jobs.id AND e.note = 'tt_processing' AND e.at >= publish_jobs.approved_at AND e.at <= datetime('now', '-2 hours')))
  OR (${REAUTH_DUE}))`;
const STALE_TO = `CASE WHEN ${TT_HELD} THEN 'kontrol' ELSE 'basarisiz' END`;
// ykux7 (D-4.3): 24 sa bayatlayan işin hesabı o an bağlı değilse kod 'stale_not_connected' (neden "hesap bağlı değildi"); bağlıysa eskisi
// gibi 'stale'. Kesici ikisini de saymaz (STALE_KODLAR), yeniden denemede ölü IG konteyneri ikisinde de atılır.
const STALE_NOTE = `CASE WHEN ${TT_HELD} THEN 'tt_processing_timeout' WHEN run_at <= datetime('now', '-24 hours') THEN CASE WHEN NOT EXISTS (SELECT 1
  FROM social_accounts a WHERE a.id = publish_jobs.account_id AND a.status = 'connected') THEN 'stale_not_connected' ELSE 'stale' END ELSE 'reconnect' END`;
const CHANGED = `state = 'planlandi' AND NOT (${TT_HELD}) AND id IN (SELECT j.id FROM publish_jobs j JOIN social_accounts a ON a.id = j.account_id
  WHERE j.state = 'planlandi' AND a.status = 'connected' AND a.external_id IS NOT j.account_external_id)`;
const prepBatch = DB => [
  DB.prepare(`INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT id, NULL, 'yayinlaniyor', 'kontrol', 'lease_expired' FROM publish_jobs WHERE ${EXPIRED}`),
  DB.prepare(`UPDATE publish_jobs SET state = 'kontrol', lease_until = NULL, last_error = 'lease_expired', updated_at = datetime('now') WHERE ${EXPIRED}`),
  DB.prepare(`INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT id, NULL, 'planlandi', ${STALE_TO}, ${STALE_NOTE} FROM publish_jobs WHERE ${STALE}`),
  DB.prepare(`UPDATE publish_jobs SET state = ${STALE_TO}, last_error = ${STALE_NOTE}, updated_at = datetime('now') WHERE ${STALE}`),
  DB.prepare(`INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT id, NULL, 'planlandi', 'onay_bekliyor', 'account_changed' FROM publish_jobs WHERE ${CHANGED}`),
  DB.prepare(`UPDATE publish_jobs SET state = 'onay_bekliyor', approved_by = NULL, approved_at = NULL, approved_hash = NULL, idem_key = NULL,
    last_error = 'account_changed', updated_at = datetime('now') WHERE ${CHANGED}`),
  DB.prepare("UPDATE publish_jobs SET body = '' WHERE state IN ('yayinlandi', 'iptal') AND body <> '' AND updated_at <= datetime('now', '-90 days')"),
];
// Plan düşüşü (HTTP plan kapısının cron karşılığı; cms.js plan_required emsali): planlı sitede sahibinin planı artık
// QUEUE_PLANS'ta değilse (admin düşürdü, deneme bitti, bilinmeyen değer) planlandi iş onay_bekliyor'a döner, onay ve
// idem_key silinir, last_error 'plan_required'. İş yayınlanmaz, kullanıcı görür; Pro'ya geçince yeniden onaylar (onay
// HTTP'de planlıdır). users.plan 0018'de: ayrı batch, çünkü 0018'siz ortamda hata ana hazırlığı (brandcorner) düşürmesin.
const sqlList = a => a.map(v => `'${v}'`).join(", ");
const PLAN_DROP = `state = 'planlandi' AND NOT (${TT_HELD}) AND site IN (${sqlList(PLAN_SITES)})
  AND user_id IN (SELECT id FROM users WHERE COALESCE(plan, '') NOT IN (${sqlList(QUEUE_PLANS)}))`;
const planDropBatch = DB => [
  DB.prepare(`INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT id, NULL, 'planlandi', 'onay_bekliyor', 'plan_required' FROM publish_jobs WHERE ${PLAN_DROP}`),
  DB.prepare(`UPDATE publish_jobs SET state = 'onay_bekliyor', approved_by = NULL, approved_at = NULL, approved_hash = NULL, idem_key = NULL,
    last_error = 'plan_required', updated_at = datetime('now') WHERE ${PLAN_DROP}`),
];

// Boşta yoklaması (cron5, 25.12: */5 cron CPU'su 7 → 9 ms, ücretsiz plan sınırı 10 ms). Workers'ta CPU'yu JS değil bağlama çağrısı
// sayısı belirliyor (yerel workerd ölçümü: çağrı başına ≈ 0,4–0,7 ms, JS ≈ 0,02 ms): kuyruk boşken hazırlık batch'i, plan düşüşü batch'i ve kira
// her 5 dakikada boşuna 3 çağrıydı. Tek ifade iki kümeyi sorar: a = planlandi/yayinlaniyor iş (kira, bayatlama, kira süresi, hesap değişimi,
// plan düşüşü yalnız bunlara dokunur), b = 90 günlük gövde boşaltmasının adayı. İkisi de yoksa tur 1 ifadeyle biter; biri varsa bugünkü
// yol aynen çalışır. Koşullar hazırlık ifadelerinin üst kümesi (yanlış "boş" yok); satır okunamazsa (beklenmeyen biçim) bugünkü yol.
// synctik2: s = vadeli senkron hesabı var mı (oauth.js SENKRON_VADE_SQL; yayın kuyruğu kullanmaz, publishTick'in yoklama nesnesine senkron
// olarak yazılır ve index.js'e geçer: 0 ise o turun senkron dalı D1'e hiç gitmez). Bu turun yayın davranışını ve dönüşünü değiştirmez
export const IDLE_SQL = `SELECT EXISTS (SELECT 1 FROM publish_jobs WHERE state IN ('planlandi', 'yayinlaniyor')) AS a,
  EXISTS (SELECT 1 FROM publish_jobs WHERE state IN ('yayinlandi', 'iptal') AND body <> '' AND updated_at <= datetime('now', '-90 days')) AS b,
  ${SENKRON_VADE_SQL} AS s, ${SENKRON_LISTE_SQL} AS l`;
const isIdle = row => !!row && Number(row.a) === 0 && Number(row.b) === 0;
// 0 | 1 | null (satır yok ya da beklenmeyen değer: bilinmiyor, index.js senkronu bugünkü gibi dener)
const senkronBit = row => (row?.s === 0 || row?.s === 1 ? row.s : null);
// synctik3: l = vade listesinin kendisi (oauth.js SENKRON_LISTE_SQL; syncDue ayrı D1 çağrısı yapmaz). Ham metin olarak geçer; inceleme 6: JSON
// ayrıştırması yalnız senkron dakikasında (index.js, oauth.js senkronYoklama)

// Kira (TEKNIK-PLAN §3 SQL'i + platform eşleşmesi, yazma kapsamı ve art arda 3 başarısızlık kesicisi). Kapılar 4-6 burada;
// hesap başına turda en çok 1 iş ve hesapta yayinlaniyor iş varken yenisi yok. Kesici: hesabın son 3 sonuçlanmış işi
// (bayat hariç) basarisiz ise, o son hatadan önce onaylanmış işler beklemede kalır; sahibin yeni onayı/yeniden denemesi açar.
// ykux3 (B2 a): kuyruktan kaldırılan başarısız iş (iptal + 'dismissed:<kod>') kesicide basarisiz gibi sayılır, sayılmaz kuralı
// öneksiz kodla bakar (kaldırılan bayat iş yine sayılmaz); updated_at kaldırmada korunduğu için pencere sırası ve son hata anı aynı kalır.
// Kodsuz (NULL) başarısız iş kaldırılınca 'dismissed:' kalır; NULLIF onu yine NULL'a çevirir, böylece sayılmaz kuralı kaldırmadan önceki gibi işler.
// Sayım yalnız 3'lük pencerenin içinde yapılır (pencere satırı yayinlandi değilse FAILED'dır: aynı SAYILMAZ ve aynı durum kümesi). Eski biçim
// (FAILED satırları × "id IN pencere") her başarısız satır için pencereyi yeniden kuruyordu; iptal satırları eklenince kira sorgusu ağırlaşırdı.
// ytreauth: hesabın son bağlanma anından (connected_at) önce 'reconnect' ile düşen işler de sayılmaz: kopuk hesapta birden çok iş
// aynı anda düşer (STALE REAUTH_DUE), yeniden bağlanınca bekleyen iş bu eski hatalara takılmamalı. Bağlandıktan sonraki 'reconnect' sayılır.
// Bağlar: ?1 siteler (JSON), ?2 platformlar (JSON), ?3 ve ?4 TT_ONIZLEME listesi (JSON, boşsa TikTok herkese), ?5 ve ?6
// YT_ONIZLEME listesi (JSON, boşsa YouTube herkese), ?7 LIMIT.
const DISMISSED_SQL = x => `(${x}.state = 'iptal' AND ${x}.last_error LIKE '${DISMISSED}%')`;
const HATA_SQL = x => `CASE WHEN ${DISMISSED_SQL(x)} THEN NULLIF(substr(${x}.last_error, ${DISMISSED.length + 1}), '') ELSE ${x}.last_error END`;
const STALE_KODLAR = ["stale", "stale_not_connected"];
const SAYILMAZ = x => `COALESCE(${HATA_SQL(x)}, '') NOT IN (${sqlList(STALE_KODLAR)})
  AND NOT (${HATA_SQL(x)} = 'reconnect' AND ${x}.updated_at <= COALESCE(a.connected_at, ''))`;
const FAILED = `(c.state = 'basarisiz' OR ${DISMISSED_SQL("c")}) AND ${SAYILMAZ("c")}`;
// Kesici (j: iş, a: hesabı): LEASE_SQL ve ykux7 HELD_SQL aynı koşulu kullanır. kul: HELD_SQL'de pencere ve son hata sorgularına eklenen
// "c.user_id = j.user_id" (iş ve hesabı aynı kullanıcının; sonuç değişmez, okuma publish_user dizinine iner). Kirada boş: LEASE_SQL metni aynen.
const kesiciSql = (kul = false) => `((SELECT count(*) FROM (SELECT c2.state FROM publish_jobs c2
          WHERE ${kul ? "c2.user_id = j.user_id AND " : ""}c2.account_id = j.account_id AND (c2.state IN ('yayinlandi', 'basarisiz') OR ${DISMISSED_SQL("c2")}) AND ${SAYILMAZ("c2")}
          ORDER BY c2.updated_at DESC, c2.id DESC LIMIT 3) w WHERE w.state <> 'yayinlandi') >= 3
      AND j.approved_at <= (SELECT max(c.updated_at) FROM publish_jobs c WHERE ${kul ? "c.user_id = j.user_id AND " : ""}c.account_id = j.account_id AND ${FAILED}))`;
// Yazma kapsamı (kapı 4; t: kullanıcının o platformdaki token satırı): LEASE_SQL ve HELD_SQL aynı metni kullanır
const KAPSAM_SQL = `instr(' ' || replace(COALESCE(t.scope, ''), ',', ' ') || ' ',
      ' ' || CASE j.platform WHEN 'linkedin' THEN '${WRITE_SCOPE.linkedin}' WHEN 'tiktok' THEN '${WRITE_SCOPE.tiktok}'
        WHEN 'youtube' THEN '${WRITE_SCOPE.youtube}' ELSE '${WRITE_SCOPE.instagram}' END || ' ') > 0`;
export const LEASE_SQL = `UPDATE publish_jobs SET state = 'yayinlaniyor', lease_until = datetime('now', '+4 minutes'), updated_at = datetime('now')
WHERE state = 'planlandi' AND id IN (SELECT id FROM (SELECT j.id, j.run_at, ROW_NUMBER() OVER (PARTITION BY j.account_id ORDER BY j.run_at, j.id) AS rn
  FROM publish_jobs j
  JOIN social_accounts a ON a.id = j.account_id AND a.user_id = j.user_id AND a.platform = j.platform
  JOIN oauth_tokens t ON t.user_id = j.user_id AND t.platform = j.platform
  WHERE j.state = 'planlandi' AND j.approved_at IS NOT NULL AND j.approved_hash = j.body_hash
    AND a.status = 'connected' AND a.external_id = j.account_external_id
    AND ${KAPSAM_SQL}
    AND j.site IN (SELECT value FROM json_each(?)) AND j.platform IN (SELECT value FROM json_each(?))
    AND (j.platform <> 'tiktok' OR NOT EXISTS (SELECT 1 FROM json_each(?)) OR CAST(j.user_id AS TEXT) IN (SELECT value FROM json_each(?)))
    AND (j.platform <> 'youtube' OR NOT EXISTS (SELECT 1 FROM json_each(?)) OR CAST(j.user_id AS TEXT) IN (SELECT value FROM json_each(?)))
    AND COALESCE(j.next_try_at, j.run_at) <= datetime('now') AND j.run_at > datetime('now', '-24 hours')
    AND NOT EXISTS (SELECT 1 FROM publish_jobs b WHERE b.account_id = j.account_id AND b.state = 'yayinlaniyor')
    AND NOT ${kesiciSql()})
  WHERE rn = 1 ORDER BY run_at LIMIT ?) RETURNING *`;

// ykux7 (D-1.4): planlandi işin ayrıntısında isteğe bağlı held — kira bu işi şu an neden almaz: not_connected (hesap bağlı değil ya da başka
// kimlikle), no_scope (yazma izni yok), breaker (kesici: hesabın son 3 sonucu başarısız ve iş son hatadan önce onaylandı), busy (hesapta yayınlanan
// başka iş var); engel yoksa null. Sıra bu: ilk engel yazılır. Koşullar LEASE_SQL'deki metinle aynı (KAPSAM_SQL, kesiciSql; burada
// kullanıcı süzgeciyle); kira değişmez.
// Tek ek okuma, yalnız planlandi işte (öteki durumlarda alan yok, sorgu yok). Liste ve eylem yanıtlarında alan yok; eski istemci yok sayar.
export const HELD_SQL = `SELECT COALESCE(a.status = 'connected' AND a.external_id = j.account_external_id, 0) AS bagli, ${KAPSAM_SQL} AS izin,
  ${kesiciSql(true)} AS kesici, EXISTS (SELECT 1 FROM publish_jobs b WHERE b.account_id = j.account_id AND b.state = 'yayinlaniyor') AS mesgul
  FROM publish_jobs j LEFT JOIN social_accounts a ON a.id = j.account_id AND a.user_id = j.user_id AND a.platform = j.platform
  LEFT JOIN oauth_tokens t ON t.user_id = j.user_id AND t.platform = j.platform WHERE j.id = ? AND j.user_id = ?`;
export const HELD = ["not_connected", "no_scope", "breaker", "busy"];
const heldOf = r => !r ? null : !Number(r.bagli) ? HELD[0] : !Number(r.izin) ? HELD[1] : Number(r.kesici) ? HELD[2] : Number(r.mesgul) ? HELD[3] : null;

// Token: kiradaki hesapla aynı kişi ve aynı platform kimliği (yeniden bağlama yarışında eski token kullanılmaz).
// İlk bağ: "eskimiş" eşiği (STALE_AT). IG uzun ömürlü token (60 gün) son 7 günde, TikTok access token'ı (24 sa;
// DOĞRULANMALI) ve Google access token'ı (1 sa) son 10 dakikada yenilenir. LinkedIn yenilenmez (eşik okunmaz).
const STALE_AT = { instagram: "+7 days", tiktok: "+10 minutes", youtube: "+10 minutes", linkedin: "+0 seconds" };
const TOKEN_SQL = `SELECT t.access_token, t.refresh_token, t.scope,
  (t.expires_at IS NOT NULL AND t.expires_at <= datetime('now')) AS expired,
  (t.expires_at IS NOT NULL AND t.expires_at <= datetime('now', ?)) AS stale
  FROM oauth_tokens t JOIN social_accounts a ON a.user_id = t.user_id AND a.platform = t.platform
  WHERE a.id = ? AND a.user_id = ? AND a.status = 'connected' AND a.external_id = ?`;
// Yenilenen token karşılaştır-yaz (oauth.js düzeni): okunan şifreli token değiştiyse 0 satır → "token_changed"
const CAS_SQL = `UPDATE oauth_tokens SET access_token = ?, refresh_token = COALESCE(?, refresh_token), expires_at = datetime('now', ?),
  updated_at = datetime('now') WHERE user_id = ? AND platform = ? AND access_token = ?`;
const expiry = t => { const n = Number(t?.expires_in); return t?.expires_in != null && Number.isFinite(n) && n >= 0 ? `+${Math.floor(n)} seconds` : null; };
const PRE = { instagram: "ig", tiktok: "tt", youtube: "yt", linkedin: "li" };

// Token yenileme + karşılaştır-yaz (oauth.js refreshToken). IG uzun ömürlü token'ı kendisiyle yenilenir; TikTok refresh_token'ı
// her yenilemede döner (eskisi geçersizleşir, DOĞRULANMALI): yeni refresh_token aynı CAS ile yazılır, yarışta 0 satır.
// Google (YouTube) yenilemede refresh_token döndürmez: COALESCE eskisini korur.
// Dönüş: { token } ya da { fail: "hard" (yeniden bağlanmalı) | "soft" (geçici) | "changed" (başka yol yeniledi; 4xx
// sonrası okunduysa fresh: yeni şifreli access_token) }.
async function renewToken(env, f, platform, userId, tok, token, onD1 = () => {}) {
  let t;
  try {
    const rt = platform === "instagram" ? null : await decrypt(env, tok.refresh_token);
    if (platform !== "instagram" && !rt) return { fail: "hard" };
    t = await refreshToken(istemciEnv(env, userId, platform), platform, { access_token: token, refresh_token: rt }, f);
    if (!t?.access_token) throw new ProviderError("token");
  } catch (e) {
    if (!(e instanceof ProviderError && /^4\d\d/.test(e.code))) return { fail: "soft" };
    // 4xx: refresh_token başka yolun (HTTP/cron) yenilemesiyle geçersizleşmiş olabilir. Token satırı değiştiyse yeniden bağlanma
    // değil "changed" (fresh: yeni şifreli token); değişmediyse gerçekten geçersiz.
    onD1();
    const row = await env.DB.prepare("SELECT access_token FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(userId, platform).first();
    if (row?.access_token && row.access_token !== tok.access_token) return { fail: "changed", fresh: row.access_token };
    return { fail: "hard" };
  }
  const box = await encrypt(env, t.access_token);
  onD1();
  const r = await env.DB.prepare(CAS_SQL).bind(box, await encrypt(env, t.refresh_token), expiry(t), userId, platform, tok.access_token).run();
  if (!r?.meta?.changes) return { fail: "changed" };
  tok.access_token = box;
  return { token: t.access_token };
}

// Bir işi dener; sonuç nesnesi döner (publish-providers.js biçimi), istisna atmaz.
async function runJob(env, job, f, st, pollWait, log, media = null) {
  let wrote = false, refreshed = false, token;
  const onWrite = () => { wrote = true; };
  try {
    st.d1++;
    const tok = await env.DB.prepare(TOKEN_SQL).bind(STALE_AT[job.platform] ?? "+0 seconds", job.account_id, job.user_id, job.account_external_id).first();
    if (!tok) return { to: "planlandi", after: null, code: "not_connected", attempt: true };
    try { token = await decrypt(env, tok.access_token); } catch { return { to: "planlandi", after: null, code: "token", attempt: true }; }
    if (!token) return { to: "planlandi", after: null, code: "token", attempt: true };
    if (job.platform === "linkedin" && tok.expired) return { to: "basarisiz", code: "reconnect" }; // LinkedIn'de yenileme yok (§5)

    // Token yenilemesi (IG, TikTok ve YouTube; oauth.js refreshToken). null: devam, nesne: iş sonucu.
    const renewable = job.platform === "instagram" || job.platform === "tiktok" || job.platform === "youtube", pre = PRE[job.platform];
    const refresh = async afterAuth => {
      refreshed = true;
      const r = await renewToken(env, f, job.platform, job.user_id, tok, token, () => { st.d1++; });
      if (r.token) { token = r.token; return null; }
      if (r.fail === "changed") return { to: "planlandi", after: 60, code: "token_changed", attempt: false };
      if (afterAuth || tok.expired) return r.fail === "hard" ? { to: "basarisiz", code: "reconnect" } : { to: "planlandi", after: null, code: `${pre}_refresh`, attempt: true };
      return null; // eski token hâlâ geçerli
    };
    if (renewable && tok.stale) {
      const o = await refresh(false);
      if (o) return o;
    }
    const saveContainer = async id => {
      st.d1++;
      await env.DB.prepare("UPDATE publish_jobs SET container_id = ? WHERE id = ? AND state = 'yayinlaniyor' AND lease_until = ?").bind(id, job.id, job.lease_until).run();
      job.container_id = id;
    };
    const call = () => PROVIDERS[job.platform]({ job, token, f, saveContainer, pollWait, onWrite, media, budget: () => st.sub - st.used });
    let out = await call();
    if (out.auth) {
      if (!renewable || refreshed) return { to: "basarisiz", code: "reconnect" };
      if (st.sub - st.used < jobCost(job, true)) return { to: "planlandi", after: null, code: `${pre}_auth_budget`, attempt: false };
      const o = await refresh(true);
      if (o) return o;
      out = await call();
      if (out.auth) return { to: "basarisiz", code: "reconnect" };
    }
    return out;
  } catch (e) {
    log(JSON.stringify({ ev: "publish_error", job: job.id, err: errText(e) }));
    return wrote ? { to: "kontrol", code: "error" } : { to: "planlandi", after: null, code: "error", attempt: true };
  }
}

// Sonucu yazar: yalnız kira hâlâ bizdeyse (state + lease_until). planlandi: deneme sayılırsa attempts+1, 5'te basarisiz.
async function finish(env, job, out) {
  let to = out.to, code = out.code ?? null, attempts = job.attempts, wait = null;
  if (!["yayinlandi", "planlandi", "basarisiz", "kontrol"].includes(to)) { to = "kontrol"; code = "bad_result"; }
  if (to === "planlandi") {
    if (out.attempt) attempts++;
    if (attempts >= MAX_ATTEMPTS) { to = "basarisiz"; code = `max_attempts:${code}`; }
    else wait = `+${out.after ?? backoff(job.attempts, job.id)} seconds`;
  }
  code = code == null ? null : String(code).slice(0, 80);
  const [u] = await env.DB.batch([
    env.DB.prepare(`UPDATE publish_jobs SET state = ?, lease_until = NULL, updated_at = datetime('now'), last_error = ?, remote_id = COALESCE(?, remote_id),
      attempts = ?, next_try_at = datetime('now', ?), container_id = CASE WHEN ? THEN NULL ELSE container_id END
      WHERE id = ? AND state = 'yayinlaniyor' AND lease_until = ?`)
      .bind(to, code, out.remote_id ?? null, attempts, wait, out.clear ? 1 : 0, job.id, job.lease_until),
    env.DB.prepare("INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT ?, NULL, 'yayinlaniyor', ?, ? WHERE changes() > 0")
      .bind(job.id, to, code),
  ]);
  return { to, code, written: !!u?.meta?.changes };
}

// 5 dakikalık cron. sub/d1: bu çağrıya kalan alt istek ve D1 bütçesi. Kapı kapalıysa 0 D1, 0 istek.
// yoklama (synctik2, isteğe bağlı nesne): boşta yoklamasının vadeli senkron hesabı biti yoklama.senkron'a yazılır (0 | 1 | null);
// synctik3: vade listesinin ham metni yoklama.listeHam'a (oauth.js senkronYoklama çözer)
export async function publishTick(env, f = fetch, { sub = 50, d1 = 50, clock = Date.now, deadlineMs = DEADLINE_MS, pollWait = 3000, log = console.log, yoklama = null } = {}) {
  const g = gates(env);
  if (!g) return { skipped: true };
  const t0 = clock();
  const st = { sub, used: 0, d1: IDLE_D1 };
  const bos = await env.DB.prepare(IDLE_SQL).first();
  if (yoklama) { yoklama.senkron = senkronBit(bos); yoklama.listeHam = bos?.l ?? null; }
  if (isIdle(bos)) return { leased: 0, done: [], released: 0, sub: 0, d1: st.d1, idle: true };
  await env.DB.batch(prepBatch(env.DB));
  // Plan düşüşü okunamazsa (0018 yok ya da hata) planlı siteler bu tur kiralanmaz: HTTP kapısı gibi kapalı kalır
  let sites = g.sites;
  try { await env.DB.batch(planDropBatch(env.DB)); } catch (e) {
    sites = sites.filter(s => !PLAN_SITES.includes(s));
    if (sites.length < g.sites.length) log(JSON.stringify({ ev: "publish_plan_check", err: errText(e) }));
  }
  st.d1 += PREP_D1;
  // Kira sayısı platform maliyetiyle (karusel daha pahalı: iş başı kontrol jobCost ile, sığmazsa "budget" ile geri bırakılır)
  const maxCost = Math.max(...g.platforms.map(p => COST[p]));
  const limit = Math.min(g.perRun, Math.floor(sub / maxCost), Math.floor((d1 - IDLE_D1 - PREP_D1 - 1 - RELEASE_D1) / JOB_D1));
  if (limit < 1) return { leased: 0, done: [], released: 0, sub: 0, d1: st.d1 };
  st.d1++;
  const tt = JSON.stringify(ttList(env)), yt = JSON.stringify(ytList(env));
  const { results: jobs } = await env.DB.prepare(LEASE_SQL).bind(JSON.stringify(sites), JSON.stringify(g.platforms), tt, tt, yt, yt, limit).all();
  // RETURNING sırası tanımsız: en erken saatli iş önce denensin (süre/bütçe yetmezse geri bırakılan sonrakiler olur)
  jobs.sort((a, b) => (a.run_at === b.run_at ? a.id - b.id : a.run_at < b.run_at ? -1 : 1));
  // Sayan fetch: her dış istek bütçeden düşer; sinyal verilmemişse hazırlık zaman aşımı
  const cf = (url, init = {}) => {
    if (st.used >= st.sub) throw new Error("subrequest_budget");
    st.used++;
    return f(url, init.signal ? init : { ...init, signal: AbortSignal.timeout(PREP_TIMEOUT) });
  };
  // Kendi medya depomuzdaki dosyalar KV'den okunur (TikTok, YouTube, LinkedIn; kvMedia, alt istek bütçesinden düşmez). Bağlama yoksa null
  const media = kvMedia(env);
  const done = [];
  let rest = [], why = null;
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    why = clock() - t0 > deadlineMs ? "deadline"
      : st.sub - st.used < jobCost(job, true) || d1 - st.d1 - RELEASE_D1 < JOB_D1 ? "budget" : null;
    if (why) { rest = jobs.slice(i); break; }
    const t1 = clock();
    const out = await runJob(env, job, cf, st, pollWait, log, media);
    st.d1 += 2;
    const r = await finish(env, job, out);
    log(JSON.stringify({ ev: "publish", job: job.id, platform: job.platform, from: "yayinlaniyor", to: r.to, ms: clock() - t1, code: r.code }));
    done.push({ id: job.id, to: r.to, code: r.code });
  }
  // Kirası alınıp hiç istek gitmemiş işler planlandi'ya döner (deneme sayılmaz)
  if (rest.length) {
    const ids = JSON.stringify(rest.map(j => j.id)), lease = rest[0].lease_until;
    st.d1 += RELEASE_D1;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO publish_events (job_id, actor, from_state, to_state, note) SELECT id, NULL, 'yayinlaniyor', 'planlandi', ? FROM publish_jobs WHERE id IN (SELECT value FROM json_each(?)) AND state = 'yayinlaniyor' AND lease_until = ?")
        .bind(why, ids, lease),
      env.DB.prepare("UPDATE publish_jobs SET state = 'planlandi', lease_until = NULL, updated_at = datetime('now') WHERE id IN (SELECT value FROM json_each(?)) AND state = 'yayinlaniyor' AND lease_until = ?")
        .bind(ids, lease),
    ]);
  }
  return { leased: jobs.length, done, released: rest.length, sub: st.used, d1: st.d1 };
}
