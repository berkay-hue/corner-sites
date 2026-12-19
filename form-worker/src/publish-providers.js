// Yayın kuyruğunun yazma bağdaştırıcıları (A7 TEKNIK-PLAN §4, §7). Her biri tek işi dener ve bir SONUÇ döner, istisna atmaz:
//   { to: "yayinlandi", remote_id, code? }            gönderi oluştu
//   { to: "planlandi", after, code, attempt }         istek işlenmedi (açık ret ya da hazırlık çağrısı); after sn sonra yeniden
//                                                     (null: üstel bekleme), attempt: deneme sayılır mı
//   { to: "basarisiz", code }                         kalıcı ret (403, 400/422, konteyner hatası)
//   { to: "kontrol", code }                           yazma isteği gitmiş olabilir, sonuç bilinmiyor (5xx, zaman aşımı, ağ)
//   { auth: true }                                    401 / geçersiz token: çağıran karar verir (LinkedIn: basarisiz, IG: bir yenileme)
// Yazma çağrısı (LinkedIn POST /rest/posts, IG media_publish) yalnız açık retle (401, 429) tekrar edilir; hazırlık çağrıları
// (yayın sınırı, konteyner, durum) 5xx/ağda tekrar edilebilir: yayınlanmamış konteyner gönderi değildir.
// Gerçek uçlar bu dilimde hiç çağrılmadı; testler fakeProvider ile. Uç, sürüm, alan ve hata kodları DOĞRULANMALI.
// Token yalnız istekte kullanılır; sonuç kodlarına, log'a ve olaylara yazılmaz.

export const LI = "https://api.linkedin.com", LI_VERSION = "202610";
export const IG_API = "https://graph.instagram.com/v23.0";
export const WRITE_TIMEOUT = 15000, PREP_TIMEOUT = 8000;
// En kötü durumda iş başına dış istek (yenileme dahil): LinkedIn 9 (yenileme yok; metin 1, video yükleme turu medya GET + init
// + ≤6 parça + finalize; çoklu görsel bundan pahalı olabilir: liCost), IG yenileme + sınır + konteyner + 2 yoklama
// + media_publish = 6 (TEKNIK-PLAN §3). Video (Reels) da aynı: ilk yoklamadan önceki bekleme dış istek değildir. publishTick kirayı ve 401 sonrası ikinci denemeyi buna göre sınırlar.
// TikTok: yenileme + creator_info + medya GET + video/init + PUT + 2 durum yoklaması = 7.
// YouTube: yenileme + medya GET (KV'de 0) + yükleme oturumu (init) + PUT = 4.
// IG karusel bundan pahalıdır: + öğe başına 1 (oluşturma ya da yoklama); publish.js jobCost.
export const COST = { linkedin: 9, instagram: 6, tiktok: 7, youtube: 4 };

// LinkedIn "little text" biçiminde ayrılmış karakterler ters bölüyle kaçırılır (#484 kuralı: panel yalnız çözüyordu).
// Tek karakter sınıfı, niceleyici yok: doğrusal, geri izleme yok. DOĞRULANMALI: @ ve # kaçınca anma/etiket bağlantıya
// dönmez, düz metin kalır (bu dilimde bilinçli; anma URN'leri A7-2+).
export const liEscape = s => String(s).replace(/[\\|{}@[\]()<>#*_~]/g, "\\$&");

// Retry-After: saniye ya da HTTP tarihi; [1, 6 sa] aralığına kırpılır, yoksa/okunamazsa null (üstel bekleme)
export function retryAfter(res, now = Date.now()) {
  const v = res?.headers?.get?.("retry-after");
  if (v == null || String(v).trim() === "") return null;
  let s = /^\s*\d+\s*$/.test(v) ? Number(v) : Math.ceil((Date.parse(v) - now) / 1000);
  if (!Number.isFinite(s)) return null;
  return Math.min(Math.max(s, 1), 21600);
}

// Hata yanıtını sonuca çevirir. pre: kod öneki (li/ig), write: yazma çağrısı mı (5xx → kontrol, tekrar yok).
// Graph API (IG) hataları çoğu zaman 400 + error.code ile gelir: 190 geçersiz token, 4/17/32/613 oran sınırı, 9 yayın
// sınırı, 10/200 izin, is_transient geçici. DOĞRULANMALI (Instagram API with Instagram Login hata kodları).
async function classify(res, pre, write) {
  const body = await res.json().catch(() => null);
  const ge = body?.error && typeof body.error === "object" ? body.error : null;
  if (res.status === 401 || ge?.code === 190) return { auth: true };
  if (res.status === 429 || [4, 17, 32, 613].includes(ge?.code)) return { to: "planlandi", after: retryAfter(res), code: `${pre}_429`, attempt: false };
  if (ge?.code === 9) return { to: "planlandi", after: 3600, code: `${pre}_quota`, attempt: false };
  if (res.status >= 500 || ge?.is_transient === true) {
    return write ? { to: "kontrol", code: `${pre}_${res.status}` } : { to: "planlandi", after: null, code: `${pre}_${res.status}`, attempt: true };
  }
  if (res.status === 403 || ge?.code === 10 || ge?.code === 200) return { to: "basarisiz", code: `${pre}_forbidden` };
  return { to: "basarisiz", code: `${pre}_${res.status}` }; // 400/404/422: metin ya da medya reddedildi
}

// ---- LinkedIn: Posts API (Community Management API, Standard Tier) ----
// DOĞRULANMALI: POST https://api.linkedin.com/rest/posts, başlıklar LinkedIn-Version (YYYYMM) ve X-Restli-Protocol-Version
// 2.0.0, gövde alanları ve 201 + x-restli-id yanıtı; kapsam w_member_social (bugün OAuth'ta yok, A7-2). Yazar yalnız üye
// (urn:li:person); kurum yazarı (w_organization_social) sonraki dilim.
// Medya (Images / Documents / Videos API): LinkedIn dış adres kabul etmez; bayt yüklenir, gönderi URN ile atılır. Biçim
// job.platform_opts'ta (publish.js cleanLiOpts); opts yoksa (eski işler) medya olsa da yalnız metin (istek birebir eskisi). İlerleme container_id'de: "li:i:<urn>,<urn>…" (yüklenmiş görseller, sırayla), "li:d:<urn>" (belge),
// "li:v:<urn>" (finalize edilmiş video). Yükleme yazma sayılmaz (gönderi değildir; yarım varlık sahipsiz kalır); yazma yalnız
// POST /rest/posts. Belge ve video yüklendiği turda gönderilmez: sonraki turda durum okunur (AVAILABLE ya da okunamıyor → gönderi).
// DOĞRULANMALI: üye token'ı (w_member_social) belge/video durumunu okuyabiliyor mu (403 → yine gönderilir); işlenmemiş medyayla
// gönderi 400/422 verirse yalnız yanıt "işleniyor/hazır değil" diyorsa sonraki turda yeniden denenir (deneme sayılır, URN'ler
// korunur); öteki 400/422 kalıcıdır (liPost).
export const LI_PART = 4_194_304, LI_PART_MAX = 6;
export const LI_VIDEO_MAX = LI_PART * LI_PART_MAX; // 25.165.824 bayt (MEDIA_MAX üstü): tek turda en çok 6 parça PUT
export const LI_FILE_MAX = 100_000_000;            // görsel/belge tek PUT. DOĞRULANMALI (belge ≤ 100 MB)
export const LI_ITEM_WINDOW = 30000;               // çoklu görselde yeni öğeye yalnız işin ilk 30 sn'sinde başlanır (kira 4 dk)
export const LI_VIDEO_MIN = 75 * 1024;             // LinkedIn videosu en az 75 KB (Videos API); küçüğü init'te belirsiz 400 alırdı
export const LI_PROCESSING_MAX = 2 * 3600000;      // belge/video işleme beklemesi planlanan saatten en çok 2 sa (sonra basarisiz)
const LI_URN = { i: /^urn:li:image:[A-Za-z0-9_-]{1,120}$/, d: /^urn:li:document:[A-Za-z0-9_-]{1,120}$/, v: /^urn:li:video:[A-Za-z0-9_-]{1,120}$/ };
const liHeaders = token => ({ authorization: `Bearer ${token}`, "content-type": "application/json", "linkedin-version": LI_VERSION, "x-restli-protocol-version": "2.0.0" });
const liOpts = job => { try { const o = JSON.parse(job?.platform_opts ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; } };
const LI_BAD = () => ({ to: "planlandi", after: null, code: "li_bad_response", attempt: true });
const LI_PROGRESS = () => ({ to: "planlandi", after: null, code: "li_progress", attempt: true, clear: true });

// İşin LinkedIn biçimi: opts.format; yoksa metin. Biçimsiz iş (bu sürümden önce oluşturulmuş ya da onaylanmış) media_url
// taşısa da eskisi gibi yalnız metin paylaşır: onaylanmış özet (bodyHash) değişmediği için medyaya geçmek yeni onaysız
// davranış değişikliği olurdu (desteklenmeyen biçim/uzantı, sessiz basarisiz).
export function liFormat(job) {
  const fmt = liOpts(job)?.format;
  return typeof fmt === "string" && fmt ? fmt : "text";
}

// Bu turdaki en kötü dış istek sayısı (publish.js jobCost). Metin 1. Görsel öğe başına medya GET (KV'de 0) + init + PUT = 3,
// + gönderi 1. Belge 3 (yükleme turu), video COST.linkedin (GET + init + ≤6 parça + finalize); yüklendiyse durum + gönderi = 2.
// min: görsel(ler)de yalnız ilk öğe + (tek öğe kaldıysa) gönderi; liImages sonraki öğelerde bütçeye kendisi bakar.
export function liCost(job, min = false) {
  const fmt = liFormat(job), saved = String(job?.container_id ?? "");
  if (fmt === "text") return 1;
  if (fmt === "video" || fmt === "document") return saved.startsWith(fmt === "video" ? "li:v:" : "li:d:") ? 2 : fmt === "video" ? COST.linkedin : 3;
  const items = liOpts(job)?.items;
  const n = fmt === "multi_image" ? (Array.isArray(items) ? items.length : 0) : 1;
  const rem = Math.max(n - (saved.startsWith("li:i:") ? saved.slice(5).split(",").length : 0), 0);
  return rem ? (min ? 3 + (rem === 1 ? 1 : 0) : 3 * rem + 1) : 1;
}

export async function linkedin({ job, token, f, saveContainer = async () => {}, onWrite = () => {}, media = null, budget = () => Infinity, now = Date.now }) {
  const fmt = liFormat(job);
  if (fmt === "text") return liPost({ job, token, f, onWrite, content: null });
  if (!job.media_url) return { to: "basarisiz", code: "li_no_media" };
  const opts = liOpts(job) ?? {}, owner = `urn:li:person:${job.account_external_id}`;
  const saved = job.container_id == null ? "" : String(job.container_id);
  const ctx = { job, token, f, saveContainer, onWrite, media, owner, saved };
  if (fmt === "image" || fmt === "multi_image") {
    const items = fmt === "image" ? [job.media_url] : opts.items;
    if (!Array.isArray(items) || items.length < (fmt === "image" ? 1 : 2) || items.length > 20 || !items.every(u => typeof u === "string")) return { to: "basarisiz", code: "li_opts" };
    const alt = typeof opts.alt === "string" && opts.alt ? opts.alt : null;
    return liImages({ ...ctx, items, alt, multi: fmt === "multi_image", budget, now });
  }
  if (fmt === "document" || fmt === "video") {
    const title = typeof opts.title === "string" && opts.title ? opts.title : null;
    if (fmt === "document" && !title) return { to: "basarisiz", code: "li_title" };
    return liAsset({ ...ctx, video: fmt === "video", title, now });
  }
  return { to: "basarisiz", code: "li_opts" };
}

// Gönderi (tek yazma çağrısı). content null: yalnız metin, gövde eskisiyle birebir aynı.
async function liPost({ job, token, f, onWrite, content }) {
  onWrite();
  let res;
  try {
    res = await f(`${LI}/rest/posts`, {
      method: "POST",
      headers: liHeaders(token),
      body: JSON.stringify({
        author: `urn:li:person:${job.account_external_id}`,
        commentary: liEscape(job.body),
        visibility: "PUBLIC",
        distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false,
        ...(content && { content }),
      }),
      signal: AbortSignal.timeout(WRITE_TIMEOUT),
    });
  } catch { return { to: "kontrol", code: "li_network" }; }
  if (res.status === 201 || res.status === 200) {
    const id = res.headers.get("x-restli-id");
    // Gönderi oluştu; kimlik gelmediyse de yeniden denenmez (çift gönderi)
    return id ? { to: "yayinlandi", remote_id: id.slice(0, 200) } : { to: "yayinlandi", remote_id: null, code: "li_no_id" };
  }
  if (res.status !== 400 && res.status !== 422) return classify(res, "li", true);
  // 400/422 gönderi oluşmadı demektir. Yalnız medyalı gönderide ve yanıt "medya henüz işleniyor/hazır değil" diyorsa URN'lerle
  // sonra yeniden (deneme sayılır); öteki her şey kalıcıdır (alan uzunluğu, geçersiz/başkasının URN'si, yinelenen içerik):
  // hemen basarisiz, LinkedIn'in hata kodu iz olarak eklenir (li_400:FIELD_LENGTH_TOO_LONG). DOĞRULANMALI: hata gövdesi alanları.
  const b = await res.json().catch(() => null);
  const msg = `${typeof b?.message === "string" ? b.message : ""} ${typeof b?.code === "string" ? b.code : ""}`;
  if (content && /processing|not (yet )?(ready|available)|waiting_upload/i.test(msg) && !/processing_failed/i.test(msg)) {
    return { to: "planlandi", after: 120, code: `li_post_${res.status}`, attempt: true };
  }
  const d = liErrCode(b);
  return { to: "basarisiz", code: d ? `li_${res.status}:${d}` : `li_${res.status}` };
}

// LinkedIn hata gövdesinden kısa, güvenli bir kod: ilk alan hatası (errorDetails.inputErrors[0].code), yoksa üst code /
// serviceErrorCode. Yalnız [A-Za-z0-9_], en çok 48 karakter; ham mesaj yazılmaz.
function liErrCode(b) {
  const ie = b?.errorDetails?.inputErrors;
  const c = (Array.isArray(ie) && ie[0]?.code) || b?.code || b?.serviceErrorCode;
  const v = typeof c === "string" || Number.isSafeInteger(c) ? String(c).replace(/[^A-Za-z0-9_]/g, "").slice(0, 48) : "";
  return v || null;
}

// Görsel(ler): öğe başına kaynak + init + PUT; tur başına en çok bir saveContainer. Süre (LI_ITEM_WINDOW) ya da istek bütçesi
// biterse yüklenenler kaydedilir, sonraki turda kalan öğelerden devam (li_uploading, deneme sayılmaz).
async function liImages({ job, token, f, saveContainer, onWrite, media, owner, saved, items, alt, multi, budget, now }) {
  let urns = [];
  if (saved) {
    if (!saved.startsWith("li:i:")) return LI_PROGRESS();
    urns = saved.slice(5).split(",");
    if (urns.length > items.length || !urns.every(u => LI_URN.i.test(u))) return LI_PROGRESS();
  }
  const prev = urns.length, t0 = now();
  const flush = async out => {
    if (!out?.auth && urns.length > prev) await saveContainer(`li:i:${urns.join(",")}`);
    return out;
  };
  for (let i = prev; i < items.length; i++) {
    if (i > prev && (now() - t0 > LI_ITEM_WINDOW || budget() < 3 + (i === items.length - 1 ? 1 : 0))) {
      return flush({ to: "planlandi", after: 60, code: "li_uploading", attempt: false });
    }
    const r = await limited((ac, setLimit) => liUpload({ kind: "images", url: items[i], owner, token, f, media, ac, setLimit }));
    if (r.out) return flush(r.out);
    urns.push(r.urn);
  }
  await flush(null);
  const img = id => ({ id, ...(alt && { altText: alt }) });
  return liPost({ job, token, f, onWrite, content: multi ? { multiImage: { images: urns.map(img) } } : { media: img(urns[0]) } });
}

// Belge / video: yükleme turunda URN kaydedilir ve beklenir; sonraki turda durum okunur, hazırsa gönderi.
async function liAsset({ job, token, f, saveContainer, onWrite, media, owner, saved, video, title, now }) {
  const k = video ? "v" : "d", kind = video ? "videos" : "documents";
  if (!saved) {
    return limited(async (ac, setLimit) => {
      const r = video ? await liVideo({ job, owner, token, f, media, ac, setLimit }) : await liUpload({ kind, url: job.media_url, owner, token, f, media, ac, setLimit });
      if (r.out) return r.out;
      await saveContainer(`li:${k}:${r.urn}`);
      return { to: "planlandi", after: 60, code: "li_processing", attempt: false };
    });
  }
  const urn = saved.startsWith(`li:${k}:`) ? saved.slice(5) : "";
  if (!LI_URN[k].test(urn)) return LI_PROGRESS();
  let res;
  try { res = await f(`${LI}/rest/${kind}/${encodeURIComponent(urn)}`, { headers: liHeaders(token), signal: AbortSignal.timeout(PREP_TIMEOUT) }); } catch { return { to: "planlandi", after: null, code: "li_network", attempt: true }; }
  if (res.ok) {
    const status = String((await res.json().catch(() => null))?.status ?? "");
    if (status === "PROCESSING_FAILED") return { to: "basarisiz", code: "li_processing_failed", clear: true };
    // İşleniyor: deneme sayılmaz (uzun video dakikalar sürer; 5 deneme sınırını yemez). Üst sınır planlanan saatten
    // LI_PROCESSING_MAX (yeniden deneme run_at'i şimdiye çeker); 24 sa bayatlama da ayrıca geçerli. AVAILABLE ya da
    // okunamayan durum → gönderi denenir.
    if (status === "PROCESSING" || status === "WAITING_UPLOAD") {
      const at = Date.parse(String(job.run_at ?? "").replace(" ", "T") + "Z");
      if (Number.isFinite(at) && now() - at > LI_PROCESSING_MAX) return { to: "basarisiz", code: "li_processing_timeout", clear: true };
      return { to: "planlandi", after: 60, code: "li_processing", attempt: false };
    }
  } else if (res.status === 404) {
    drop(res);
    return { to: "planlandi", after: null, code: "li_asset_404", attempt: true, clear: true }; // varlık yok: yeniden yüklenir
  } else if (res.status === 403) drop(res); // durum okunamıyor (üye token'ı): gönderi denenir
  else return classify(res, "li", false);
  return liPost({ job, token, f, onWrite, content: { media: { ...(title && { title }), id: urn } } });
}

// Medya baytları: kendi depomuz (KV, dış istek değil) ya da dış adres (GET). Başlıklara kadar PREP_TIMEOUT, gövde akarken
// UPLOAD_TIMEOUT (aynı sinyal PUT'ları da keser). Boyut zorunlu (init ve Content-Length için).
async function liSource(reader, url, f, ac, setLimit, max, min = 0) {
  const kv = reader ? await kvSource(reader, url, "li") : null;
  if (kv?.out) return kv;
  let body, size;
  if (kv) ({ media: { body }, size } = kv);
  else {
    let res;
    try { res = await f(url, { signal: ac.signal }); } catch { return { out: { to: "planlandi", after: null, code: "li_media_network", attempt: true } }; }
    if (!res.ok) {
      drop(res);
      return { out: res.status >= 500 ? { to: "planlandi", after: null, code: `li_media_${res.status}`, attempt: true } : { to: "basarisiz", code: `li_media_${res.status}` } };
    }
    body = res.body;
    size = Number(res.headers.get("content-length"));
  }
  setLimit(UPLOAD_TIMEOUT);
  if (!Number.isSafeInteger(size) || size <= 0 || !body) { drop({ body }); return { out: { to: "basarisiz", code: "li_media_length" } }; }
  if (size > max) { drop({ body }); return { out: { to: "basarisiz", code: "li_too_large" } }; }
  if (size < min) { drop({ body }); return { out: { to: "basarisiz", code: "li_too_small" } }; }
  return { body, size };
}

// Bir yükleme için zaman sınırlı AbortController (TikTok deseni)
async function limited(fn) {
  const ac = new AbortController();
  let timer = setTimeout(() => ac.abort(), PREP_TIMEOUT);
  try {
    return await fn(ac, ms => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), ms); });
  } finally { clearTimeout(timer); }
}

async function liInit(f, token, kind, req) {
  let res;
  try {
    res = await f(`${LI}/rest/${kind}?action=initializeUpload`, { method: "POST", headers: liHeaders(token), body: JSON.stringify({ initializeUploadRequest: req }), signal: AbortSignal.timeout(PREP_TIMEOUT) });
  } catch { return { out: { to: "planlandi", after: null, code: "li_network", attempt: true } }; }
  if (!res.ok) return { out: await classify(res, "li", false) };
  const v = (await res.json().catch(() => null))?.value;
  return v && typeof v === "object" ? { value: v } : { out: LI_BAD() };
}

// Yükleme PUT'u reddedildi: süresi dolmuş adres (401), oran ya da sunucu → yeniden; öteki 4xx kalıcı
const liUploadFail = s => (s === 401 || s === 408 || s === 429 || s >= 500
  ? { to: "planlandi", after: null, code: `li_upload_${s}`, attempt: true } : { to: "basarisiz", code: `li_upload_${s}` });

// Görsel / belge: init → uploadUrl'e tek PUT (Bearer). DOĞRULANMALI: value.{uploadUrl, image|document}, PUT 201
async function liUpload({ kind, url, owner, token, f, media, ac, setLimit }) {
  const src = await liSource(media, url, f, ac, setLimit, LI_FILE_MAX);
  if (src.out) return src;
  const init = await liInit(f, token, kind, { owner });
  if (init.out) { drop(src); return init; }
  const urn = String(init.value[kind === "images" ? "image" : "document"] ?? ""), up = String(init.value.uploadUrl ?? "");
  if (!LI_URN[kind === "images" ? "i" : "d"].test(urn) || !/^https:\/\//.test(up)) { drop(src); return { out: LI_BAD() }; }
  let res;
  try {
    res = await f(up, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-length": String(src.size) }, ...streamBody(src.body, src.size), signal: ac.signal });
  } catch { return { out: { to: "planlandi", after: null, code: "li_upload_network", attempt: true } }; }
  drop(res);
  return res.status === 200 || res.status === 201 ? { urn } : { out: liUploadFail(res.status) };
}

// Video: init (fileSizeBytes) → uploadInstructions parçaları sırayla PUT (Authorization YOK, octet-stream, etag) → finalize.
// Parçalar tek kaynak akışından bölünür (kopya yok). DOĞRULANMALI: value.{video, uploadToken, uploadInstructions[{uploadUrl,
// firstByte, lastByte}]}, parça yanıtında etag, finalizeUpload gövdesi.
async function liVideo({ job, owner, token, f, media, ac, setLimit }) {
  const src = await liSource(media, job.media_url, f, ac, setLimit, LI_VIDEO_MAX, LI_VIDEO_MIN);
  if (src.out) return src;
  const init = await liInit(f, token, "videos", { owner, fileSizeBytes: src.size, uploadCaptions: false, uploadThumbnail: false });
  if (init.out) { drop(src); return init; }
  const urn = String(init.value.video ?? ""), uploadToken = init.value.uploadToken == null ? "" : String(init.value.uploadToken);
  const parts = init.value.uploadInstructions;
  if (!LI_URN.v.test(urn) || !Array.isArray(parts) || !parts.length) { drop(src); return { out: LI_BAD() }; }
  if (parts.length > LI_PART_MAX) { drop(src); return { out: { to: "basarisiz", code: "li_too_large" } }; }
  let next = 0;
  for (const p of parts) {
    if (!p || p.firstByte !== next || !Number.isSafeInteger(p.lastByte) || p.lastByte < next || !/^https:\/\//.test(String(p.uploadUrl ?? ""))) { drop(src); return { out: LI_BAD() }; }
    next = p.lastByte + 1;
  }
  if (next !== src.size) { drop(src); return { out: LI_BAD() }; }
  const take = partReader(src.body), etags = [];
  try {
    for (const p of parts) {
      const n = p.lastByte - p.firstByte + 1;
      let res;
      try {
        res = await f(String(p.uploadUrl), { method: "PUT", headers: { "content-type": "application/octet-stream", "content-length": String(n) }, ...streamBody(take(n), n), signal: ac.signal });
      } catch { return { out: { to: "planlandi", after: null, code: "li_upload_network", attempt: true } }; }
      drop(res);
      if (res.status !== 200 && res.status !== 201) return { out: liUploadFail(res.status) };
      const etag = res.headers.get("etag");
      if (!etag) return { out: LI_BAD() };
      etags.push(etag);
    }
  } finally { take.close(); }
  let res;
  try {
    res = await f(`${LI}/rest/videos?action=finalizeUpload`, { method: "POST", headers: liHeaders(token), body: JSON.stringify({ finalizeUploadRequest: { video: urn, uploadToken, uploadedPartIds: etags } }), signal: AbortSignal.timeout(PREP_TIMEOUT) });
  } catch { return { out: { to: "planlandi", after: null, code: "li_network", attempt: true } }; }
  if (!res.ok) return { out: await classify(res, "li", false) };
  drop(res);
  return { urn };
}

// Tek kaynak akışını sıralı parçalara böler: take(n) tam n bayt akıtan bir ReadableStream döner (parçalar art arda tüketilir).
// Parça sınırına düşen öbek subarray ile bölünür, bayt kopyalanmaz.
function partReader(src) {
  const rd = src.getReader();
  let rest = null;
  const take = n => {
    let left = n;
    return new ReadableStream({
      async pull(c) {
        let chunk = rest;
        rest = null;
        if (!chunk) {
          const { done, value } = await rd.read();
          if (done) { c.error(new Error("li_short_media")); return; }
          chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
        }
        if (chunk.byteLength > left) { rest = chunk.subarray(left); chunk = chunk.subarray(0, left); }
        left -= chunk.byteLength;
        if (chunk.byteLength) c.enqueue(chunk);
        if (left <= 0) c.close();
      },
    });
  };
  take.close = () => { rd.cancel().catch(() => {}); };
  return take;
}

// ---- Instagram: content publishing (Instagram API with Instagram Login) ----
// Hazırlık çağrısı: ağ/zaman aşımı → planlandi (deneme sayılır); başarıda gövde
async function prep(f, url, init = {}) {
  let res;
  try { res = await f(url, { ...init, signal: AbortSignal.timeout(PREP_TIMEOUT) }); } catch { return { out: { to: "planlandi", after: null, code: "ig_network", attempt: true } }; }
  if (!res.ok) return { out: await classify(res, "ig", false) };
  const body = await res.json().catch(() => null);
  if (body?.error) return { out: await classify(new Response(JSON.stringify(body), { status: 400 }), "ig", false) };
  return { body };
}
const form = obj => ({ method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(obj) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const IG_QUOTA = 50; // DOĞRULANMALI: config.quota_total gelmezse varsayılan 24 saatlik sınır

// saveContainer(id): konteyner kimliğini işe yazar (tekrar yalnız media_publish'i aynı creation_id ile çağırır).
// Biçim job.platform_opts'ta (publish.js cleanIgOpts): null → eski yol (görsel gönderi / video Reels, birebir aynı);
// {"format":"story"} → Hikâye; {"format":"carousel","items":[…]} → Karusel. Yeni yollarda ERROR/EXPIRED clear:true ile
// konteyneri atar (yeniden denemede baştan kurulur).
const IG_ID = /^[0-9A-Za-z_-]{1,64}$/;
const IG_VIDEO_EXT = /\.(mp4|mov|m4v)$/; // publish.js guessType ile aynı
const isVideoUrl = u => { try { return IG_VIDEO_EXT.test(new URL(u).pathname.toLowerCase()); } catch { return false; } };
const igOpts = s => { try { const o = JSON.parse(s ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; } };
const igNewId = r => { const id = r.body?.id == null ? "" : String(r.body.id); return IG_ID.test(id) ? id : null; };
const IG_BAD_RESPONSE = () => ({ to: "planlandi", after: null, code: "ig_bad_response", attempt: true });
const IG_IN_PROGRESS = () => ({ to: "planlandi", after: 60, code: "ig_in_progress", attempt: false });

export async function instagram({ job, token, f, saveContainer = async () => {}, pollWait = 3000, onWrite = () => {} }) {
  const ig = job.account_external_id;
  if (!job.media_url) return { to: "basarisiz", code: "ig_no_media" };
  const opts = igOpts(job.platform_opts);
  const format = opts?.format === "story" || opts?.format === "carousel" ? opts.format : null;
  if (format === "carousel" && !(Array.isArray(opts.items) && opts.items.length >= 2 && opts.items.length <= 10 && opts.items.every(u => typeof u === "string" && u.startsWith("https://"))))
    return { to: "basarisiz", code: "ig_items" };
  // 1) 24 saatlik yayın sınırı. DOĞRULANMALI: GET /{ig-user-id}/content_publishing_limit?fields=quota_usage,config
  let r = await prep(f, `${IG_API}/${encodeURIComponent(ig)}/content_publishing_limit?${new URLSearchParams({ fields: "quota_usage,config", access_token: token })}`);
  if (r.out) return r.out;
  const q = Array.isArray(r.body?.data) ? r.body.data[0] : null;
  const used = Number(q?.quota_usage), total = Number(q?.config?.quota_total) || IG_QUOTA;
  if (Number.isFinite(used) && used >= total) return { to: "planlandi", after: 3600, code: "ig_quota", attempt: false };

  if (format === "carousel") return igCarousel({ ig, job, items: opts.items, token, f, saveContainer, pollWait, onWrite });

  // 2) Konteyner (yoksa). DOĞRULANMALI: POST /{ig-user-id}/media (image_url, caption) → { id }; video (Reels):
  // media_type=REELS, video_url, share_to_feed (Reels sekmesiyle birlikte akışta da görünür). Hikâye: media_type=STORIES,
  // image_url ya da video_url; caption gönderilmez (Hikâye metin desteklemez).
  const video = job.media_type === "video", story = format === "story";
  let container = job.container_id;
  if (!container) {
    const fields = story
      ? { media_type: "STORIES", [video ? "video_url" : "image_url"]: job.media_url, access_token: token }
      : video
        ? { media_type: "REELS", video_url: job.media_url, caption: job.body, share_to_feed: "true", access_token: token }
        : { image_url: job.media_url, caption: job.body, access_token: token };
    r = await prep(f, `${IG_API}/${encodeURIComponent(ig)}/media`, form(fields));
    if (r.out) return r.out;
    container = igNewId(r);
    if (!container) return IG_BAD_RESPONSE();
    await saveContainer(container);
  }
  return igPollPublish({ ig, container, video, clear: story, token, f, pollWait, onWrite });
}

// 3) Durum, en çok 2 yoklama. DOĞRULANMALI: GET /{container-id}?fields=status_code (FINISHED, IN_PROGRESS, ERROR,
// EXPIRED, PUBLISHED). Video işlenmesi sürer: ilk yoklamadan önce de beklenir; bitmezse 60 sn sonra yeni tur (ig_in_progress).
// Videoda status (ayrıntı metni, ör. "Error: ... 2207026") da istenir; metin kaydedilmez, ERROR'da yalnız sayısal kod
// ig_container_error:<kod> olarak last_error'a gider. Görsel yolu 0026 öncesiyle aynı (yalnız status_code).
// clear: Hikâye/Karusel'de ölü konteyner sonuçla birlikte atılır (eski yolda false: sonuçlar birebir aynı).
async function igPollPublish({ ig, container, video, clear, token, f, pollWait, onWrite }) {
  let r, status = null;
  for (let i = 0; i < 2 && status !== "FINISHED"; i++) {
    if ((i || video) && pollWait) await sleep(pollWait);
    r = await prep(f, `${IG_API}/${encodeURIComponent(container)}?${new URLSearchParams({ fields: video ? "status_code,status" : "status_code", access_token: token })}`);
    if (r.out) return r.out;
    status = String(r.body?.status_code ?? "");
    if (status === "PUBLISHED") return { to: "yayinlandi", remote_id: null, code: "already_published" };
    if (status === "ERROR" || status === "EXPIRED") return igDead(r, status, video, clear);
  }
  if (status !== "FINISHED") return IG_IN_PROGRESS();

  // 4) Yayın (yazma çağrısı). DOĞRULANMALI: POST /{ig-user-id}/media_publish (creation_id) → { id }
  onWrite();
  let res;
  try {
    res = await f(`${IG_API}/${encodeURIComponent(ig)}/media_publish`, { ...form({ creation_id: container, access_token: token }), signal: AbortSignal.timeout(WRITE_TIMEOUT) });
  } catch { return { to: "kontrol", code: "ig_network" }; }
  if (res.ok) {
    const b = await res.json().catch(() => null);
    if (b?.error) return classify(new Response(JSON.stringify(b), { status: 400 }), "ig", true);
    return b?.id != null ? { to: "yayinlandi", remote_id: String(b.id).slice(0, 200) } : { to: "yayinlandi", remote_id: null, code: "ig_no_id" };
  }
  return classify(res, "ig", true);
}
function igDead(r, status, video, clear) {
  const detail = video && status === "ERROR" ? String(r.body?.status ?? "").match(/\b(\d{3,7})\b/)?.[1] : null;
  return { to: "basarisiz", code: `ig_container_${status.toLowerCase()}${detail ? `:${detail}` : ""}`, ...(clear && { clear: true }) };
}

// Karusel. DOĞRULANMALI: öğe konteyneri POST /{ig-user-id}/media (image_url | media_type=VIDEO + video_url, is_carousel_item=true),
// ebeveyn POST /{ig-user-id}/media (media_type=CAROUSEL, children=id1,id2…, caption), sonra eski yoklama + media_publish.
// İlerleme container_id'de: "k:id1,id2…" (oluşturulmuş öğeler, sırayla) ya da düz kimlik (ebeveyn). Tur başına öğe başına en çok
// 1 istek (oluşturma ya da yoklama): bu turda video öğesi oluşturulduysa işlensin diye 60 sn sonra devam (ig_in_progress);
// sonraki turda video öğeleri birer kez yoklanır. Çağrı başına en çok bir saveContainer (D1 bütçesi JOB_D1); 401'de ilerleme
// yazılmaz (ikinci denemede öğeler yeniden oluşturulur, yayınlanmamış konteyner gönderi değildir).
async function igCarousel({ ig, job, items, token, f, saveContainer, pollWait, onWrite }) {
  const vid = items.map(isVideoUrl);
  const saved = job.container_id == null ? "" : String(job.container_id);
  let kids = [], parent = null;
  if (saved.startsWith("k:")) {
    kids = saved.slice(2).split(",");
    if (kids.length > items.length || !kids.every(k => IG_ID.test(k))) return { to: "planlandi", after: null, code: "ig_bad_container", attempt: true, clear: true };
  } else if (saved) {
    if (!IG_ID.test(saved)) return { to: "planlandi", after: null, code: "ig_bad_container", attempt: true, clear: true };
    parent = saved;
  }
  if (!parent) {
    const prev = kids.length;
    const flush = async out => {
      if (!out.auth && kids.length > prev) await saveContainer(`k:${kids.join(",")}`);
      return out;
    };
    let videoNow = false, r;
    for (let i = kids.length; i < items.length; i++) {
      const fields = vid[i]
        ? { media_type: "VIDEO", video_url: items[i], is_carousel_item: "true", access_token: token }
        : { image_url: items[i], is_carousel_item: "true", access_token: token };
      r = await prep(f, `${IG_API}/${encodeURIComponent(ig)}/media`, form(fields));
      if (r.out) return flush(r.out);
      const id = igNewId(r);
      if (!id) return flush(IG_BAD_RESPONSE());
      kids.push(id);
      if (vid[i]) videoNow = true;
    }
    if (videoNow) return flush(IG_IN_PROGRESS());
    // Önceki turlarda oluşturulmuş video öğeleri (bu turda video oluşturulmadı): birer yoklama
    for (let i = 0; i < kids.length; i++) {
      if (!vid[i]) continue;
      r = await prep(f, `${IG_API}/${encodeURIComponent(kids[i])}?${new URLSearchParams({ fields: "status_code,status", access_token: token })}`);
      if (r.out) return flush(r.out);
      const status = String(r.body?.status_code ?? "");
      if (status === "ERROR" || status === "EXPIRED") return igDead(r, status, true, true);
      if (status !== "FINISHED") return flush(IG_IN_PROGRESS());
    }
    r = await prep(f, `${IG_API}/${encodeURIComponent(ig)}/media`, form({ media_type: "CAROUSEL", children: kids.join(","), caption: job.body, access_token: token }));
    if (r.out) return flush(r.out);
    parent = igNewId(r);
    if (!parent) return flush(IG_BAD_RESPONSE());
    await saveContainer(parent);
  }
  return igPollPublish({ ig, container: parent, video: vid.some(Boolean), clear: true, token, f, pollWait, onWrite });
}

// ---- TikTok: Content Posting API, Direct Post, source=FILE_UPLOAD (alan adı doğrulaması gerekmez) ----
// Akış: creator_info (gizlilik seçenekleri + süre sınırı yeniden okunur) → medya GET (Content-Length) → video/init
// (tek parça: chunk_size = video_size, total_chunk_count 1) → upload_url'e PUT (gövde akış olarak geçer, arrayBuffer yok:
// ücretsiz planda 10 ms CPU) → publish_id container_id'ye → status/fetch yoklaması. İşlem bitmezse sonraki turda yalnız
// yoklanır (container_id dolu). DOĞRULANMALI: uçlar, alan adları (publicaly_available_post_id TikTok'un yazımı), hata
// kodları, tek parça üst sınırı (64 MB) ve upload_url'in ömrü (1 sa).
export const TT_API = "https://open.tiktokapis.com/v2";
// 64 MB ondalık okunur (64.000.000): ikili okumada da (67.108.864) sınırın altında kalır. Daha büyük dosya çok parçalı
// yükleme ister (5–64 MB parçalar, total_chunk_count > 1); o zamana kadar tt_too_large.
export const TT_MAX_BYTES = 64_000_000; // DOĞRULANMALI: tek parçalı yükleme üst sınırı (parça en çok 64 MB)
// PUT (medya gövdesi akarken) zaman sınırı. Kira 4 dk; yeni işe yalnız turun ilk 20 sn'sinde başlanır. İşin geri kalanı en
// kötü ~62 sn (yenileme, creator ×2, medya başlığı, init: 8'er sn; iki yoklama 2×(3+8) sn): 20 + 62 + 90 < 240.
export const UPLOAD_TIMEOUT = 90000; // DOĞRULANMALI: cron duvar süresi
export const TT_PRIVACY = ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"];
const TT_TYPES = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" };
const ttJson = token => ({ authorization: `Bearer ${token}`, "content-type": "application/json; charset=UTF-8" });
const ttCode = s => String(s ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 60) || "unknown";

// TikTok hatası → sonuç. TikTok çoğu hatayı HTTP 200/4xx + error.code ile verir ("ok" başarı). write: yazma çağrısı mı.
// DOĞRULANMALI: kod adları (access_token_invalid, scope_not_authorized, rate_limit_exceeded, spam_risk_*,
// reached_active_user_cap, unaudited_client_can_only_post_to_private_accounts, privacy_level_option_mismatch).
export function classifyTT(status, body, res = null, write = false) {
  const code = String(body?.error?.code ?? "");
  if (status === 401 || code === "access_token_invalid") return { auth: true };
  if (code === "scope_not_authorized" || code === "scope_permission_missed") return { to: "basarisiz", code: "tt_no_publish_scope" };
  if (status === 429 || code === "rate_limit_exceeded") return { to: "planlandi", after: retryAfter(res), code: "tt_429", attempt: false };
  if (code === "spam_risk_user_banned_from_posting") return { to: "basarisiz", code: "tt_user_banned" };
  // Yalnız sayı sınırları geçicidir (bir saat sonra yeniden); spam_risk_text ve düz spam_risk içerikten gelir, beklemekle
  // düzelmez: metin düzenlenmeli (basarisiz)
  if (code === "spam_risk_too_many_posts" || code === "reached_active_user_cap") return { to: "planlandi", after: 3600, code: `tt_${code}`, attempt: false };
  if (/^spam_risk/.test(code)) return { to: "basarisiz", code: code === "spam_risk_text" ? "tt_spam_risk_text" : "tt_spam_risk" };
  if (code === "unaudited_client_can_only_post_to_private_accounts") return { to: "basarisiz", code: "tt_unaudited_private" };
  if (code === "privacy_level_option_mismatch") return { to: "basarisiz", code: "tt_privacy_unavailable" };
  if (status >= 500 || code === "internal_error") {
    return write ? { to: "kontrol", code: `tt_${status}` } : { to: "planlandi", after: null, code: `tt_${status}`, attempt: true };
  }
  return { to: "basarisiz", code: code && code !== "ok" ? `tt_${ttCode(code)}` : `tt_${status}` };
}

// JSON çağrısı (hazırlık): ağ → planlandi (deneme sayılır); başarıda data
async function ttPost(f, path, token, payload, write = false) {
  let res;
  try {
    res = await f(`${TT_API}${path}`, { method: "POST", headers: ttJson(token), body: JSON.stringify(payload ?? {}), signal: AbortSignal.timeout(write ? WRITE_TIMEOUT : PREP_TIMEOUT) });
  } catch { return { out: write ? { to: "kontrol", code: "tt_network" } : { to: "planlandi", after: null, code: "tt_network", attempt: true } }; }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || (body.error?.code && body.error.code !== "ok")) return { out: classifyTT(res.status, body, res, write) };
  return { data: body.data ?? {} };
}

// creator_info: paylaşım ekranının ve yayın anı denetiminin kaynağı (normalize). Hata: { out }.
// DOĞRULANMALI: POST /post/publish/creator_info/query/ → data.{creator_avatar_url, creator_username, creator_nickname,
// privacy_level_options, comment_disabled, duet_disabled, stitch_disabled, max_video_post_duration_sec}
export async function tiktokCreator(token, f) {
  const r = await ttPost(f, "/post/publish/creator_info/query/", token, {});
  if (r.out) return r;
  const d = r.data, max = Number(d.max_video_post_duration_sec);
  const privacy = (Array.isArray(d.privacy_level_options) ? d.privacy_level_options : []).filter(x => TT_PRIVACY.includes(x));
  return {
    creator: {
      nickname: String(d.creator_nickname ?? "").slice(0, 100), username: String(d.creator_username ?? "").slice(0, 100),
      avatar: /^https:\/\//.test(d.creator_avatar_url ?? "") ? String(d.creator_avatar_url).slice(0, 1000) : null,
      privacy_options: privacy,
      comment_disabled: d.comment_disabled === true, duet_disabled: d.duet_disabled === true, stitch_disabled: d.stitch_disabled === true,
      max_duration_sec: Number.isFinite(max) && max > 0 ? max : null,
      only_self: privacy.length === 1 && privacy[0] === "SELF_ONLY",
    },
  };
}

const ttOpts = job => {
  try { const o = JSON.parse(job.platform_opts ?? "null"); return o && typeof o === "object" ? o : null; } catch { return null; }
};
const ttType = (res, url) => {
  const h = String(res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (Object.values(TT_TYPES).includes(h)) return h;
  let ext = "";
  try { ext = new URL(url).pathname.toLowerCase().split(".").pop(); } catch { /* uzantı yok */ }
  return TT_TYPES[ext] || "video/mp4";
};
const drop = res => { try { res?.body?.cancel?.().catch(() => {}); } catch { /* gövde zaten kapalı */ } };

// Medya gövdesini PUT'a akıtır. Workers'ta FixedLengthStream + pipeTo (Content-Length ile, chunked değil); yoksa (Node testi)
// gövde doğrudan, duplex "half". Bayt JS'e hiç kopyalanmaz.
function streamBody(src, size) {
  if (typeof FixedLengthStream === "function") {
    const { readable, writable } = new FixedLengthStream(size);
    src.pipeTo(writable).catch(() => {}); // hata PUT yanıtında görünür
    return { body: readable };
  }
  return { body: src, duplex: "half" };
}

// Yoklama: PUBLISH_COMPLETE → yayinlandi; FAILED → basarisiz tt_failed:<fail_reason> (yalnız bu önek yeniden denemede
// publish_id'yi atar: TikTok kesin olarak yayınlamadı); işleniyor → 60 sn sonra yeni tur (deneme sayılmaz; 2 sa üst sınırı
// publish.js hazırlığında). TikTok publish_id'yi tanımıyorsa iş kendiliğinden yeniden yüklenmez (video yine de çıkmış
// olabilir: çift gönderi): kontrol'e düşer, publish_id atılır; kullanıcı TikTok'a bakıp "yeniden dene" derse yeni yükleme.
// DOĞRULANMALI: POST /post/publish/status/fetch/ → data.{status, fail_reason, publicaly_available_post_id}; invalid_publish_id kodu
async function ttPoll(f, token, publishId, pollWait, first) {
  let status = "";
  for (let i = 0; i < 2; i++) {
    if ((i || first) && pollWait) await sleep(pollWait);
    const r = await ttPost(f, "/post/publish/status/fetch/", token, { publish_id: publishId });
    if (r.out?.code === "tt_invalid_publish_id") return { to: "kontrol", code: "tt_upload_missing", clear: true };
    if (r.out) return r.out.auth ? r.out : r.out.to === "basarisiz" ? r.out : { ...r.out, to: "planlandi", attempt: r.out.attempt ?? false };
    status = String(r.data.status ?? "");
    if (status === "PUBLISH_COMPLETE") {
      const ids = Array.isArray(r.data.publicaly_available_post_id) ? r.data.publicaly_available_post_id : [];
      const id = ids.length && ids[0] != null ? String(ids[0]) : publishId;
      return { to: "yayinlandi", remote_id: id.slice(0, 200) };
    }
    if (status === "FAILED") return { to: "basarisiz", code: `tt_failed:${ttCode(r.data.fail_reason || "failed")}` };
  }
  return { to: "planlandi", after: 60, code: "tt_processing", attempt: false };
}

export async function tiktok({ job, token, f, saveContainer = async () => {}, pollWait = 3000, onWrite = () => {}, media = null }) {
  if (job.media_type !== "video" || !job.media_url) return { to: "basarisiz", code: "tt_no_video" };
  // Yükleme yapıldıysa (publish_id kayıtlı) yalnız yoklanır: yeniden yükleme çift gönderi olurdu
  if (job.container_id) return ttPoll(f, token, job.container_id, pollWait, false);
  const opts = ttOpts(job);
  if (!opts || !TT_PRIVACY.includes(opts.privacy_level)) return { to: "basarisiz", code: "tt_opts" };

  // 1) creator_info yayın anında yeniden: seçilen gizlilik hâlâ sunuluyor mu, süre sınırı
  const c = await tiktokCreator(token, f);
  if (c.out) return c.out;
  if (!c.creator.privacy_options.includes(opts.privacy_level)) return { to: "basarisiz", code: "tt_privacy_unavailable" };
  const dur = Number(opts.duration_sec);
  if (c.creator.max_duration_sec && Number.isFinite(dur) && dur > c.creator.max_duration_sec) return { to: "basarisiz", code: "tt_too_long" };

  // 2) Medya: boyut Content-Length'ten (init video_size ister); gövde okunmaz, PUT'a akar. Başlıklar için kısa sınır
  // (PREP_TIMEOUT); aynı sinyal gövdeyi de keser, bu yüzden PUT başlarken sınır UPLOAD_TIMEOUT'a çevrilir.
  const ac = new AbortController();
  let timer = setTimeout(() => ac.abort(), PREP_TIMEOUT);
  try {
    return await ttUpload({ job, token, f, saveContainer, pollWait, onWrite, opts, c, ac, media, setLimit: ms => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), ms); } });
  } finally { clearTimeout(timer); }
}

// Kendi medya depomuz (publish-media.js kvMedia): adres /publish/media/<key> ise akış KV'den okunur, kendi alan adımıza
// fetch atılmaz. null → bizim adresimiz değil (fetch yolu); { missing } → nesne yok/süresi doldu.
// pre: sonuç kodu öneki (tt, yt).
async function kvSource(media, url, pre = "tt") {
  let r;
  try { r = await media(url); } catch { return { out: { to: "planlandi", after: null, code: `${pre}_media_kv`, attempt: true } }; }
  if (!r) return null;
  if (r.missing) return { out: { to: "basarisiz", code: `${pre}_media_404` } };
  return { media: { body: r.body }, size: r.size, type: r.type || ttType({ headers: new Headers() }, url) };
}

async function ttUpload({ job, token, f, saveContainer, pollWait, onWrite, opts, c, ac, media: reader, setLimit }) {
  const kv = reader ? await kvSource(reader, job.media_url) : null;
  if (kv?.out) return kv.out;
  let media, size, type;
  if (kv) ({ media, size, type } = kv);
  else {
    try { media = await f(job.media_url, { signal: ac.signal }); } catch { return { to: "planlandi", after: null, code: "tt_media_network", attempt: true }; }
    if (!media.ok) {
      drop(media);
      return media.status >= 500 ? { to: "planlandi", after: null, code: `tt_media_${media.status}`, attempt: true } : { to: "basarisiz", code: `tt_media_${media.status}` };
    }
    size = Number(media.headers.get("content-length"));
    type = ttType(media, job.media_url);
  }
  setLimit(UPLOAD_TIMEOUT);
  if (!Number.isSafeInteger(size) || size <= 0 || !media.body) { drop(media); return { to: "basarisiz", code: "tt_media_length" }; }
  if (size > TT_MAX_BYTES) { drop(media); return { to: "basarisiz", code: "tt_too_large" }; }

  // 3) video/init. DOĞRULANMALI: POST /post/publish/video/init/ → data.{publish_id, upload_url}
  const init = await ttPost(f, "/post/publish/video/init/", token, {
    post_info: {
      title: job.body, privacy_level: opts.privacy_level,
      disable_comment: c.creator.comment_disabled || opts.disable_comment !== false,
      disable_duet: c.creator.duet_disabled || opts.disable_duet !== false,
      disable_stitch: c.creator.stitch_disabled || opts.disable_stitch !== false,
      brand_organic_toggle: opts.brand_organic_toggle === true, brand_content_toggle: opts.brand_content_toggle === true,
      is_aigc: opts.is_aigc === true || opts.ai_uretim === true, // F18-15: ai_uretim beyanı her zaman AI etiketi açar
    },
    source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: size, total_chunk_count: 1 },
  });
  if (init.out) { drop(media); return init.out; }
  const publishId = String(init.data.publish_id ?? ""), uploadUrl = String(init.data.upload_url ?? "");
  if (!/^[0-9A-Za-z_.~-]{1,128}$/.test(publishId) || !/^https:\/\//.test(uploadUrl)) { drop(media); return { to: "planlandi", after: null, code: "tt_bad_response", attempt: true }; }

  // 4) publish_id PUT'tan ÖNCE kaydedilir: PUT yanıtı kaybolsa da (ağ, 5xx) video TikTok'a ulaşmış olabilir; iş kontrol'e
  // düşer ve yeniden deneme aynı publish_id'yi yoklar (yeni yükleme çift gönderi olurdu). Yükleme kesin olarak ulaşmadıysa
  // (206 eksik parça, 403 upload_url süresi doldu, öteki 4xx) sonuçtaki clear ile publish_id atılır (publish.js finish).
  await saveContainer(publishId);
  onWrite();
  setLimit(UPLOAD_TIMEOUT); // medya gövdesi PUT süresince akar
  let put;
  try {
    put = await f(uploadUrl, {
      method: "PUT",
      headers: { "content-type": type, "content-length": String(size), "content-range": `bytes 0-${size - 1}/${size}` },
      ...streamBody(media.body, size),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
    });
  } catch { return { to: "kontrol", code: "tt_upload_network" }; }
  drop(put);
  if (put.status === 206) return { to: "planlandi", after: null, code: "tt_upload_partial", attempt: true, clear: true };
  if (put.status === 403) return { to: "planlandi", after: null, code: "tt_upload_expired", attempt: true, clear: true };
  if (put.status >= 500) return { to: "kontrol", code: `tt_upload_${put.status}` };
  if (put.status !== 201 && put.status !== 200) return { to: "basarisiz", code: `tt_upload_${put.status}`, clear: true };

  // 5) Durum yoklaması (ilk yoklamadan önce de beklenir: işleme sürer)
  return ttPoll(f, token, publishId, pollWait, true);
}

// YouTube Data API v3, sürdürülebilir (resumable) yükleme: init POST → Location (yükleme oturumu) → PUT ile tek parça.
// Shorts için ayrı uç yok: dikey ve kısa video YouTube tarafında Shorts sayılır.
// DİKKAT: doğrulanmamış Google projesinin yüklediği videolar YouTube API denetimi (audit) geçene kadar privacyStatus ne
// olursa olsun "private" kalır; denetim geçmeden herkese açık yayın beklenmez.
// Yükleme oturumu video değildir (init'te 5xx/ağ → planlandi); PUT gittiyse sonuç belirsizdir (ağ, 5xx → kontrol) ve
// kendiliğinden yeniden yüklenmez: çift video olurdu. Kullanıcı YouTube Studio'ya bakıp "yeniden dene" derse yeni yükleme.
// DOĞRULANMALI: hata gövdesi error.errors[0].reason; kota/sınır nedenleri (quotaExceeded günlük kota, uploadLimitExceeded
// kanalın günlük yükleme sınırı, rateLimitExceeded/userRateLimitExceeded hız).
export const YT_UPLOAD = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";
export const YT_PRIVACY = ["public", "unlisted", "private"];
const YT_RETRY = ["quotaExceeded", "uploadLimitExceeded", "rateLimitExceeded", "userRateLimitExceeded"];
const YT_DAILY = ["quotaExceeded", "uploadLimitExceeded"];

// YouTube hatası → sonuç. write: PUT (medya gönderildi) mi.
export function classifyYT(status, body, res = null, write = false) {
  const reason = String(body?.error?.errors?.[0]?.reason ?? "");
  if (status === 401 && reason === "youtubeSignupRequired") return { to: "basarisiz", code: "yt_youtubesignuprequired" };
  if (status === 401) return { auth: true };
  if (status === 429 || (status === 403 && YT_RETRY.includes(reason))) {
    // Günlük kota/sınır saatlerce sürer: Retry-After yoksa 1 sa sonra; hız sınırında üstel bekleme. Deneme sayılmaz.
    const after = retryAfter(res) ?? (YT_DAILY.includes(reason) ? 3600 : null);
    return { to: "planlandi", after, code: reason ? `yt_${ttCode(reason)}` : "yt_429", attempt: false };
  }
  if (status >= 500) return write ? { to: "kontrol", code: `yt_upload_${status}` } : { to: "planlandi", after: null, code: `yt_${status}`, attempt: true };
  // Kapsam/izin eksik: token yenilemek kapsam eklemez, kalıcı hata da değildir → yeniden bağlan
  if (status === 403 && (reason === "insufficientPermissions" || reason === "forbidden")) return { to: "basarisiz", code: "reconnect" };
  if (status >= 400) return { to: "basarisiz", code: reason ? `yt_${ttCode(reason)}` : `yt_${status}` };
  // 2xx dışı başka yanıt (ör. PUT 308 eksik yükleme): yazmada belirsiz
  return write ? { to: "kontrol", code: `yt_upload_${status}` } : { to: "planlandi", after: null, code: "yt_bad_response", attempt: true };
}

// Yükleme oturumu adresi yalnız Google'ın yükleme alan adında olabilir (token bu adrese gider)
const ytSession = loc => {
  try { const u = new URL(loc); return u.protocol === "https:" && (u.hostname === "www.googleapis.com" || u.hostname.endsWith(".googleapis.com")) ? u.href : null; } catch { return null; }
};

export async function youtube({ job, token, f, onWrite = () => {}, media = null }) {
  if (job.media_type !== "video" || !job.media_url) return { to: "basarisiz", code: "yt_no_video" };
  const opts = ttOpts(job);
  if (!opts || typeof opts.title !== "string" || !opts.title || typeof opts.made_for_kids !== "boolean") return { to: "basarisiz", code: "yt_opts" };
  const ac = new AbortController();
  let timer = setTimeout(() => ac.abort(), PREP_TIMEOUT);
  try {
    return await ytUpload({ job, token, f, onWrite, opts, ac, media, setLimit: ms => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), ms); } });
  } finally { clearTimeout(timer); }
}

async function ytUpload({ job, token, f, onWrite, opts, ac, media: reader, setLimit }) {
  // 1) Medya: KV'den ya da fetch ile; boyut Content-Length'ten (init X-Upload-Content-Length ister), gövde PUT'a akar
  const kv = reader ? await kvSource(reader, job.media_url, "yt") : null;
  if (kv?.out) return kv.out;
  let media, size, type;
  if (kv) ({ media, size, type } = kv);
  else {
    try { media = await f(job.media_url, { signal: ac.signal }); } catch { return { to: "planlandi", after: null, code: "yt_media_network", attempt: true }; }
    if (!media.ok) {
      drop(media);
      return media.status >= 500 ? { to: "planlandi", after: null, code: `yt_media_${media.status}`, attempt: true } : { to: "basarisiz", code: `yt_media_${media.status}` };
    }
    size = Number(media.headers.get("content-length"));
    type = ttType(media, job.media_url);
  }
  setLimit(UPLOAD_TIMEOUT);
  if (!Number.isSafeInteger(size) || size <= 0 || !media.body) { drop(media); return { to: "basarisiz", code: "yt_media_length" }; }

  // 2) Yükleme oturumu (video değil). categoryId 22 = People & Blogs.
  const want = YT_PRIVACY.includes(opts.privacy_status) ? opts.privacy_status : "public";
  let init;
  try {
    init = await f(YT_UPLOAD, {
      method: "POST",
      headers: { ...ttJson(token), "x-upload-content-type": type, "x-upload-content-length": String(size) },
      body: JSON.stringify({
        snippet: { title: opts.title, description: job.body ?? "", categoryId: "22" },
        // F18-15: gerçekçi üretken AI medya beyanı (https://developers.google.com/youtube/v3/docs/videos, status.containsSyntheticMedia;
        // 2026-12-19). Yalnız ai_uretim true iken gönderilir: false/yok iken gövde öncekiyle aynı (kullanıcının dışarıda ürettiği
        // videolar için "sentetik değil" beyanı bizim adımıza verilmez; alan verilmezse YouTube beyan yok sayar).
        status: { privacyStatus: want, selfDeclaredMadeForKids: opts.made_for_kids, ...(opts.ai_uretim === true ? { containsSyntheticMedia: true } : {}) },
      }),
      signal: AbortSignal.timeout(PREP_TIMEOUT),
    });
  } catch { drop(media); return { to: "planlandi", after: null, code: "yt_network", attempt: true }; }
  if (!init.ok) {
    const b = await init.json().catch(() => null);
    drop(media);
    return classifyYT(init.status, b, init, false);
  }
  drop(init);
  const loc = ytSession(String(init.headers.get("location") ?? ""));
  if (!loc) { drop(media); return { to: "planlandi", after: null, code: "yt_bad_response", attempt: true }; }

  // 3) PUT: buradan sonra video oluşmuş olabilir
  onWrite();
  let put;
  try {
    put = await f(loc, {
      method: "PUT",
      headers: { authorization: `Bearer ${token}`, "content-type": type, "content-length": String(size) },
      ...streamBody(media.body, size),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
    });
  } catch { return { to: "kontrol", code: "yt_upload_network" }; }
  const b = await put.json().catch(() => null);
  if (put.status === 200 || put.status === 201) {
    const id = String(b?.id ?? "");
    if (!/^[\w-]{1,64}$/.test(id)) return { to: "kontrol", code: "yt_bad_response" };
    // Denetimsiz projede YouTube gizliliği "private"a kilitler: video var (remote_id kalır), not düşülür
    const got = b?.status?.privacyStatus;
    return got && got !== want ? { to: "yayinlandi", remote_id: id, code: "yt_private_locked" } : { to: "yayinlandi", remote_id: id };
  }
  return classifyYT(put.status, b, put, true);
}

export const PROVIDERS = { linkedin, instagram, tiktok, youtube };

// Test sahtesi: sıralı yanıt listesi ([{status, headers, body} | {throw: "timeout"|"network"}]) ya da (url, init) → yanıt
// işlevi. Her çağrı calls'a yazılır (url, method, body metni). Gerçek ağa hiç çıkmaz.
export function fakeProvider(responses) {
  const calls = [];
  const f = async (url, init = {}) => {
    // Akış gövdesi (TikTok PUT) okunur: kaydedilen metin gerçekten akan baytlardır
    const body = init.body == null ? null : init.body instanceof ReadableStream ? await new Response(init.body).text() : String(init.body);
    calls.push({ url: String(url), method: init.method || "GET", body, headers: init.headers || {} });
    const r = typeof responses === "function" ? await responses(String(url), init, calls.length - 1) : responses.shift();
    if (!r) throw new Error("fakeProvider: yanıt kalmadı");
    if (r.throw) {
      const e = new Error(r.throw === "timeout" ? "The operation was aborted due to timeout" : "fetch failed");
      e.name = r.throw === "timeout" ? "TimeoutError" : "TypeError";
      throw e;
    }
    const status = r.status ?? 200;
    const text = r.body === undefined || status === 204 ? null : typeof r.body === "string" ? r.body : JSON.stringify(r.body);
    return new Response(text, { status, headers: r.headers });
  };
  f.calls = calls;
  return f;
}
