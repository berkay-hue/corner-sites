// Yayın kuyruğu için video, görsel ve PDF barındırma (KV bağlaması MEDYA). Panel videoyu, JPEG/PNG görseli ya da PDF belgeyi
// POST /publish/media ile yükler, dönen herkese açık https adresi işin media_url'i (karuselde items[i]) olur: Meta (video_url /
// image_url) oradan çeker; TikTok, YouTube ve LinkedIn sağlayıcıları KV'den okur. IG image_url yalnız JPEG kabul eder
// (DOĞRULANMALI; panel IG için PNG'yi JPEG'e çevirir); PNG ve PDF LinkedIn içindir (görsel / belge gönderisi).
// MEDYA bağlaması yoksa (KV namespace henüz kurulmadı) yükleme 503 not_ready, liste media_upload:false, GET 404 değil 503.
// Bayt JS'e kopyalanmaz: istek gövdesi KV'ye, KV akışı yanıta doğrudan akar (ücretsiz planda 10 ms CPU).
// KV ücretsiz planda günde 1000 yazma: yükleme başına 2 yazma (sayaç + dosya) → günde en çok ~500 yükleme (tüm kullanıcılar).
// Kullanıcı başına 60 (10 görselli karusel tek seferde yüklenir): 8 yoğun kullanıcı günlük KV yazma sınırını doldurabilir.

export const MEDIA_MAX = 25_000_000; // KV değer üst sınırı 25 MiB (26.214.400); ondalık 25 MB altında kalır
export const MEDIA_TTL = 7 * 86400; // 7 gün: video bu sürede yayınlanmalı (kuyruk 180 gün ileri kabul eder; daha geç iş tt_media_404 / Meta hatası)
// Kendi depomuzdaki videoyla gelen iş en geç bu kadar ileriye onaylanır (publish.js approve; 1 gün pay: yükleme ile onay arası,
// TikTok/Meta işleme süresi). Panel de planlamayı bu sınırla açar (studyo-kurgu-yayin.js).
export const MEDIA_PLAN_DAYS = MEDIA_TTL / 86400 - 1;
export const MEDIA_PER_DAY = 60; // kullanıcı başına günlük yükleme
const TYPES = { "video/mp4": "mp4", "video/webm": "webm", "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };
const EXT_TYPE = { mp4: "video/mp4", webm: "video/webm", jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" };
export const MEDIA_KEY = /^[0-9a-f]{64}\.(mp4|webm|jpg|png|pdf)$/;
const MEDIA_PATH = /^\/publish\/media\/([^/]+)$/;
// Worker'ın kendi kökleri: özel alan adı + workers.dev (OAUTH_REDIRECT_BASE). Medya adresi bunlardan biriyse KV'den okunur.
const API_BASE = "https://api.socialmediacorner.co";
const httpsOrigin = v => { try { const u = new URL(String(v ?? "")); return u.protocol === "https:" ? u.origin : null; } catch { return null; } };
const selfHosts = env => new Set([API_BASE, httpsOrigin(env?.OAUTH_REDIRECT_BASE)].filter(Boolean).map(o => new URL(o).hostname));

// Gövdeyi bildirilen uzunlukta akıtır: Workers'ta FixedLengthStream (uzunluk tutmazsa akış hata verir, KV yazmaz / yanıt kesilir);
// yoksa (Node testi) akış olduğu gibi. err(): borunun hata nedeni (yoksa null)
function fixed(src, size) {
  if (typeof FixedLengthStream !== "function") return { body: src, err: () => null };
  const { readable, writable } = new FixedLengthStream(size);
  let why = null;
  src.pipeTo(writable).catch(e => { why = e ?? new Error("pipe"); });
  return { body: readable, err: () => why };
}
// FixedLengthStream'in uzunluk hatası mı ("Attempt to write too many bytes through a FixedLengthStream" / "FixedLengthStream did
// not see all expected bytes before close()"); öteki KV hataları (ör. günlük yazma sınırı) 500 kalır
const lengthErr = e => /FixedLengthStream/.test(String(e?.message ?? e ?? ""));
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
const day = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, ""); // UTC gün

// Adres taban kökü: istek worker'ın kendi https köklerinden birine geldiyse (api.socialmediacorner.co ya da OAUTH_REDIRECT_BASE
// workers.dev) o kök, değilse özel alan adı. Meta/TikTok herkese açık https ister; kvMedia de yalnız bu kökleri tanır.
export const mediaBase = (env, url) => (url?.protocol === "https:" && selfHosts(env).has(url.hostname) ? url.origin : API_BASE);

// POST /publish/media (publish.js: oturum, kapılar ve plan denetiminden sonra). [status, body] döner.
export async function mediaUpload(env, req, url, user) {
  const type = String(req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!TYPES[type]) return [415, { ok: false, error: "media_type" }];
  const raw = req.headers.get("content-length");
  if (raw == null || !/^\d{1,12}$/.test(raw.trim())) return [411, { ok: false, error: "length" }];
  const size = Number(raw);
  if (size > MEDIA_MAX) return [413, { ok: false, error: "size", max: MEDIA_MAX }];
  if (size === 0 || !req.body) return [400, { ok: false, error: "empty" }];
  return mediaStore(env, url, user, type, size, req.body);
}

// Türü KV'de barındırılabilir mi (yükleme ve K6 kütüphaneden yayın aynı beyaz liste)
export const mediaTypeOk = type => Object.hasOwn(TYPES, type);

// Ortak kayıt: günlük sayaç + KV yazımı + yanıt biçimi. POST /publish/media (mediaUpload) ve K6 POST /app/varlik/:id/yayin
// (varlik.js, R2 akışı) aynı sayacı, aynı tavanı, aynı hatayı ve aynı { ok, url, type, size } yanıtını paylaşır. Çağıran türü
// (mediaTypeOk) ve boyutu (0 < size ≤ MEDIA_MAX) önceden denetler. body: ReadableStream (belleğe okunmaz). [status, body] döner.
export async function mediaStore(env, url, user, type, size, body) {
  // Günlük sayaç (get + put; yarış durumunda birkaç fazla yükleme geçebilir, kabul). Video yazılmadan önce artar: yarıda kesilen
  // yükleme de sayılır.
  const cnt = `cnt:${user.id}:${day()}`;
  const n = Number(await env.MEDYA.get(cnt)) || 0;
  if (n >= MEDIA_PER_DAY) return [429, { ok: false, error: "rate", limit: MEDIA_PER_DAY }];
  await env.MEDYA.put(cnt, String(n + 1), { expirationTtl: 2 * 86400 });
  const key = `${hex(32)}.${TYPES[type]}`;
  const src = fixed(body, size);
  try {
    await env.MEDYA.put(key, src.body, { expirationTtl: MEDIA_TTL, metadata: { type, size, user: user.id } });
  } catch (e) {
    // Gövde Content-Length'ten kısa/uzun: 400 length (genel 500 değil). Sayaç geri alınmaz: yarıda kalan yükleme de sayılır
    // (yukarıdaki not) ve geri alma bir KV yazması daha harcar.
    if (lengthErr(e) || lengthErr(src.err())) return [400, { ok: false, error: "length" }];
    throw e;
  }
  return [200, { ok: true, url: `${mediaBase(env, url)}/publish/media/${key}`, type, size }];
}

// GET/HEAD /publish/media/<key>: oturumsuz, Origin süzgeci yok (Meta/TikTok sunucuları çeker). index.js IP yasağı ve e-posta
// kapısından ÖNCE çağırır. PUBLISH_ENABLED kapalıysa 503; bağlama yoksa 503; anahtar geçersiz ya da nesne yoksa 404.
export const isMediaGet = (req, url) => (req.method === "GET" || req.method === "HEAD") && MEDIA_PATH.test(url.pathname);
export async function mediaGet(req, url, env) {
  const plain = (status, error) => new Response(JSON.stringify({ ok: false, error }), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  if (String(env?.PUBLISH_ENABLED ?? "") !== "1" || !env?.MEDYA) return plain(503, "not_ready");
  const key = url.pathname.match(MEDIA_PATH)?.[1] ?? "";
  if (!MEDIA_KEY.test(key)) return plain(404, "not_found");
  const r = await env.MEDYA.getWithMetadata(key, { type: "stream" });
  const size = Number(r?.metadata?.size);
  if (!r?.value || !Number.isSafeInteger(size) || size <= 0) {
    try { r?.value?.cancel?.().catch(() => {}); } catch { /* akış yok */ }
    return plain(404, "not_found");
  }
  const type = TYPES[r.metadata.type] ? r.metadata.type : EXT_TYPE[key.split(".").pop()];
  const headers = {
    "content-type": type, "content-length": String(size), "cache-control": "public, max-age=3600",
    "accept-ranges": "none", "x-content-type-options": "nosniff",
    // PDF API kökünde tarayıcıda açılmasın (betik/form çalıştırmasın): indirme + boş yetkili korumalı alan
    ...(type === "application/pdf" && { "content-disposition": 'attachment; filename="belge.pdf"', "content-security-policy": "sandbox; default-src 'none'" }),
  };
  if (req.method === "HEAD") {
    try { r.value.cancel().catch(() => {}); } catch { /* akış kapalı */ }
    return new Response(null, { status: 200, headers });
  }
  return new Response(fixed(r.value, size).body, { status: 200, headers });
}

// TikTok sağlayıcısının medya okuyucusu (publishTick kurar). Adres bizim /publish/media/<key> yolumuz değilse null (eski yol:
// fetch); bizimse KV'den akış: { body, size, type } ya da nesne yoksa { missing: true }. Bağlama yoksa okuyucu da yok (null).
// Workers kendi özel alan adına fetch'te sorun çıkarabilir; KV okuması dış istek bütçesinden düşmez.
// Adres bizim /publish/media/<key> yolumuzsa anahtar, değilse null (bağlamadan bağımsız: adres kalıbı yeter)
export function selfMediaKey(env, mediaUrl, hosts = selfHosts(env)) {
  let u;
  try { u = new URL(String(mediaUrl ?? "")); } catch { return null; }
  if (u.protocol !== "https:" || !hosts.has(u.hostname) || u.search) return null;
  const key = u.pathname.match(MEDIA_PATH)?.[1] ?? "";
  return MEDIA_KEY.test(key) ? key : null;
}
export function kvMedia(env) {
  if (!env?.MEDYA) return null;
  const hosts = selfHosts(env);
  return async mediaUrl => {
    const key = selfMediaKey(env, mediaUrl, hosts);
    if (!key) return null;
    const r = await env.MEDYA.getWithMetadata(key, { type: "stream" });
    if (!r?.value) return { missing: true };
    return { body: r.value, size: Number(r.metadata?.size), type: TYPES[r.metadata?.type] ? r.metadata.type : null };
  };
}
