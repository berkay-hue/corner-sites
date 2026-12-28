// brandcorner sosyal hesap bağlama: yalnızca resmi OAuth (Instagram API, TikTok, YouTube Data API,
// LinkedIn Community Management API). Kazıma yok, şifre istenmez. Client id/secret Worker secret'ı; eksikse platform
// "yapılandırılmadı" görünür. LinkedIn'de üyenin kendi takipçisi ve gönderi toplamları (gösterim, erişim, tepki,
// yorum, paylaşım) okunur; gönderi listesi aktarılmaz. X ve Twitch bağlanamaz ("veri yok"). METRICS_ENABLED
// kapalıyken bağlanılamaz.
// Bağlı hesabın tek kaynağı social_accounts (0001_metrics.sql); 0002_oauth.sql akış durumu ve token'ları tutar.
// Token'lar OAUTH_TOKEN_KEY (base64, 32 bayt) ile AES-GCM şifreli saklanır.
// POSTS_ENABLED "1" ise senkron (Instagram, TikTok, YouTube) son gönderileri (Instagram ve YouTube'da en çok 200, TikTok'ta
// 100) panelin Gönderiler kaydına (posts/post_snaps, 0007 posts.account_id) aktarır; bağ koparılınca ya da platformda başka
// hesap bağlanınca bu gönderiler silinir.
// Akış: POST /app/connect → sağlayıcı → GET /oauth/<platform>/callback (index.js; OAUTH_REDIRECT_BASE yoksa
// worker'ın kendi adresi) → panel /panel?oauth=<p>&result=pending#ticket=<bilet> → POST /app/connect/finish.
// (/panel brandcorner.co'nun dönüş yolu; diğer hesap siteleri src/sites.js backPath.)
// Token takası yalnızca bileti getiren oturum akışı başlatan kullanıcıysa yapılır; callback'i açan tarayıcı
// başka birinin olsa bile (RFC 6749 §10.12) hesap ona bağlanmaz.
import { metricsEnabled, parseAudience } from "./metrics.js";
import { backPath } from "./sites.js";

export const NOT_CONFIGURED = "yapılandırılmadı", NO_DATA = "veri yok";
// OAUTH: bağlanabilen (OAuth akışı var). SYNCED: metrikleri senkronlanan. LISTED: bağlantı listesi (sıra).
// CONNECTABLE: rolün bağlayabildiği; üç rolde de SYNCED.
export const OAUTH = ["instagram", "tiktok", "youtube", "linkedin"];
export const SYNCED = ["instagram", "tiktok", "youtube", "linkedin"];
export const LISTED = ["instagram", "tiktok", "youtube", "x", "linkedin", "twitch"];
export const CONNECTABLE = { influencer: [...SYNCED], brand: [...SYNCED], agency: [...SYNCED] };
// 0012 tabloları (post_edits, perm_log) bu isolate'te yok mu: ilk "no such table" hatasında true olur, sonraki yazımlar tabloya
// hiç değinmez ve tekrar denenmez (testler sıfırlar). batchOr: build(true) tabloya değinen, build(false) değinmeyen ifadeler;
// tablo yoksa bir kez onsuz tekrarlanır. fits(n) tekrarın n ifadesi bütçeye sığmıyorsa false döner, o zaman hata atılır.
export const MISSING = { post_edits: false, perm_log: false, last_sync_at: false };
export async function batchOr(env, table, build, fits = () => true) {
  if (MISSING[table]) return env.DB.batch(build(false));
  try { return await env.DB.batch(build(true)); }
  catch (e) {
    if (!new RegExp(`no such table: ${table}\\b`, "i").test(String(e?.message))) throw e;
    MISSING[table] = true;
    console.log("no table", table);
    const again = build(false);
    if (!fits(again.length)) throw e;
    return env.DB.batch(again);
  }
}
// hsux12: göçle eklenen sütun (0061 social_accounts.last_sync_at) uygulanmadan yüklenen worker düşmesin: run(true) sütunlu yolu dener,
// ilk "no such column"da MISSING[kolon] isolate boyunca true olur ve run(false) sütunsuz yolu koşar. fits: yeniden denemenin bütçesi
// (syncDue D1 payı); false ise ilk hata atılır
// SQLite tablo önekli de yazabilir ("no such column: social_accounts.last_sync_at", upsert'te eski satıra başvuru)
export const kolonYok = (e, kolon) => new RegExp(`no such column: (?:\\w+\\.)?${kolon}\\b`, "i").test(String(e?.message));
export async function kolonOr(kolon, run, fits = () => true) {
  try { return await run(!MISSING[kolon]); }
  catch (e) {
    if (MISSING[kolon] || !kolonYok(e, kolon)) throw e;
    MISSING[kolon] = true;
    console.log("no column", kolon);
    if (!fits()) throw e;
    return run(false);
  }
}
const STATE_MINUTES = 10, TICKET_MINUTES = 5, SAMPLE = 12; // ortalama (ve Instagram insights'ı) için son 12 gönderi
// Gönderi listesi sayfa boyu ve en çok sayfa: Instagram ve YouTube 4 × 50, TikTok 5 × 20 (TikTok'ta sayfa en çok 20)
const IG_PAGE = 50, IG_PAGES = 4, TT_PAGE = 20, TT_PAGES = 5, YT_PAGE = 50, YT_PAGES = 4;
// Daha eski gönderiler (fetchOlderPosts): tıklama başına en çok OLDER yeni gönderi, liste en çok OLDER_PAGES sayfa yürünür
export const OLDER = 200;
const OLDER_PAGES = 24;
// Gönderi başına kitle (YouTube): senkronda video raporlarına en çok YT_VIDEO_CALLS çağrı (en yeni 2 video + sırayla
// eskiler); kanalın en çok izlenen YT_TOP videosu tek raporda; YT_NEW_DAYS günden yeni videoda rapor yok (veri gecikir)
const YT_VIDEO_CALLS = 16, YT_TOP = 200, YT_NEW_DAYS = 3;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/; // 32 rastgele baytın base64url'i (state ve bilet)

const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0));
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

const IG = "https://graph.instagram.com", IG_API = `${IG}/v23.0`;
const TT = "https://open.tiktokapis.com/v2", YT = "https://www.googleapis.com/youtube/v3";
const LI = "https://api.linkedin.com", LI_VERSION = "202610";
// LinkedIn gönderi toplamları: [totals anahtarı, queryType]; metric_snapshots sütunu total_<anahtar> (ilk beşi 0008, kalanı 0013)
export const LI_TOTALS = [["impressions", "IMPRESSION"], ["reach", "MEMBERS_REACHED"], ["reactions", "REACTION"], ["comments", "COMMENT"], ["reshares", "RESHARE"],
  ["saves", "POST_SAVE"], ["sends", "POST_SEND"], ["link_clicks", "LINK_CLICKS"], ["follows", "FOLLOWER_GAINED_FROM_CONTENT"],
  ["profile_views", "PROFILE_VIEW_FROM_CONTENT"]];
// Elle eklenen LinkedIn gönderisinin ölçümü: [post_snaps alanı, queryType]. İlk tür gönderi kimliğini de sınar.
// Senkronda en çok LI_POSTS gönderi; gönderi başına en kötü LI_POST_CALLS çağrı (etkinlik kimliğinde share + ugcPost denemesi).
const LI_POST_METS = [["views", "IMPRESSION"], ["reach", "MEMBERS_REACHED"], ["likes", "REACTION"], ["comments", "COMMENT"]];
export const LI_POSTS = 5;
const LI_POST_CALLS = LI_POST_METS.length + 1;
// Yönetici olunan şirket sayfaları (organizationAcls, ADMINISTRATOR): en çok LI_ORGS sayfanın en yeni LI_ORG_POSTS
// gönderisi aktarılır. Sayfa başına en kötü LI_ORG_CALLS çağrı: gönderi listesi + takipçi + istatistik (share ve ugcPost
// listeleri ayrı, LI_STAT_CHUNK kimlik bir istekte). Bunlara ek 2 çağrı: yetki listesi + sayfa adları.
export const LI_ORGS = 2, LI_ORG_POSTS = 100;
const LI_STAT_CHUNK = 50;
const LI_ORG_CALLS = 2 + Math.ceil(LI_ORG_POSTS / LI_STAT_CHUNK) + 1;
// synctik2: senkron parçasında bir şirket sayfasının gönderi listesi LI_DILIM'lik dilimlerle (posts finder start/count): sayfa başına
// LI_DILIM_SAYI dilim. Dilimin en kötü çağrısı: liste + istatistik (share ve ugcPost ayrı, LI_STAT_CHUNK kimlik bir istekte); sayfanın ilk
// diliminde + takipçi (LI_ORG_CALLS gibi). Ölçümde (PR.md) parçanın süresi gönderi sayısına çok az bağlı (25'lik dilim 50'likten
// ucuz değil): dilim sayısı 2'de kalır
export const LI_DILIM = 50, LI_DILIM_SAYI = LI_ORG_POSTS / LI_DILIM;
const LI_DILIM_CALLS = 1 + Math.ceil(LI_DILIM / LI_STAT_CHUNK) + 1;
// synctik3: gönderiler açıkken LinkedIn toplamları LI_TOPLAM_N'lik gruplarla (o ilk grup + takipçi, ob/oc… sonrakiler); canlı 26.12'de tek
// parçada 12 istek 17–22 ms CPU idi (ölçüm PR.md). Grup g: LI_TOTALS'ın [g × N, (g + 1) × N) dilimi
export const LI_TOPLAM_N = 5, LI_TOPLAM_SAYI = Math.ceil(LI_TOTALS.length / LI_TOPLAM_N);
export const liToplamGrup = g => LI_TOTALS.slice(g * LI_TOPLAM_N, (g + 1) * LI_TOPLAM_N);
const YTA = "https://youtubeanalytics.googleapis.com/v2", YT_AUDIENCE = "https://www.googleapis.com/auth/yt-analytics.readonly";

// refresh: süresi bu kadar içinde dolacak token yenilenir (Instagram 60 gün, TikTok 1 gün, YouTube 1 saat geçerli).
// LinkedIn'de refresh yok: token 60 gün geçerli ve yenilenmez; süresi dolunca senkron "no_refresh" hatası yazar,
// kullanıcı yeniden bağlar. Community Management ürünü başka ürünle aynı uygulamada olamaz (OpenID yok): kimlik
// r_basicprofile ile /v2/me'den.
const PROVIDERS = {
  instagram: {
    id: "INSTAGRAM_CLIENT_ID", secret: "INSTAGRAM_CLIENT_SECRET", refresh: "+7 days",
    authorize: "https://www.instagram.com/oauth/authorize",
    scope: "instagram_business_basic,instagram_business_manage_insights",
  },
  tiktok: {
    id: "TIKTOK_CLIENT_KEY", secret: "TIKTOK_CLIENT_SECRET", idParam: "client_key", refresh: "+10 minutes",
    authorize: "https://www.tiktok.com/v2/auth/authorize/", token: `${TT}/oauth/token/`,
    scope: "user.info.basic,user.info.profile,user.info.stats,video.list",
  },
  youtube: {
    id: "YOUTUBE_CLIENT_ID", secret: "YOUTUBE_CLIENT_SECRET", refresh: "+10 minutes", pkce: true,
    authorize: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token",
    scope: "https://www.googleapis.com/auth/youtube.readonly",
    // include_granted_scopes yok: eski bir youtube.upload izni sonraki (salt okuma) bağlantının token'ına karışmasın
    params: { access_type: "offline", prompt: "consent" },
  },
  linkedin: {
    id: "LINKEDIN_CLIENT_ID", secret: "LINKEDIN_CLIENT_SECRET",
    authorize: "https://www.linkedin.com/oauth/v2/authorization", token: "https://www.linkedin.com/oauth/v2/accessToken",
    scope: "r_basicprofile r_member_postAnalytics r_member_profileAnalytics r_organization_social rw_organization_admin",
  },
};

export class ProviderError extends Error {
  constructor(code, detail = null) { super(code); this.code = String(code).slice(0, 120); this.detail = detail; }
}
// Beklenmeyen hata için güvenli log metni: ad + mesaj, tek satır, ≤160. Tırnak içindeki parçalar (ör. JSON ayrıştırma
// hatasındaki gövde kesiti) ve 24+ karakterlik token benzeri diziler maskelenir.
export const errText = e => `${e?.name || "Error"}: ${String(e?.message ?? e)}`.replace(/\s+/g, " ")
  .replace(/"[^"]*"|'[^']*'/g, "\"…\"").replace(/[A-Za-z0-9_\-.~+/=]{24,}/g, "…").slice(0, 160);

// synctik2: çözülmüş anahtar yalıtım başına bir kez (aynı OAUTH_TOKEN_KEY için); oauthReady platform başına çağırır (senkron vade
// listesinde 4 kez), soğuk yalıtımda base64 çözme her seferinde ≈ 0,1 ms idi. Dönen dizi değiştirilmez (importKey kopyalar)
let anahtarOnbellek = null;
function tokenKey(env) {
  const h = String(env?.OAUTH_TOKEN_KEY || "").trim();
  if (anahtarOnbellek?.h !== h) {
    let k = null;
    try { const b = unb64u(h); k = b.length === 32 ? b : null; } catch { /* geçersiz anahtar: hazır değil */ }
    anahtarOnbellek = { h, k };
  }
  return anahtarOnbellek.k;
}

export const oauthReady = (env, p) => OAUTH.includes(p) && !!env?.[PROVIDERS[p].id] && !!env?.[PROVIDERS[p].secret] && !!tokenKey(env);
const missing = e => /no such table/i.test(e?.message || ""); // migration uygulanmamış
const ACCOUNT = "SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?";

export const redirectUri = (env, api, p) => `${String(env?.OAUTH_REDIRECT_BASE || api).replace(/\/+$/, "")}/oauth/${p}/callback`;

// Bağlantı durumu: no_api ("veri yok"), not_configured ("yapılandırılmadı"), available, connected, error.
// label görünen Türkçe metin; label_code panelin çevirebileceği sabit kod ("no_data", "not_configured", yoksa null).
// configured: bu rol bu platformu bağlayabilir ve secret'lar tam (METRICS_ENABLED'dan bağımsız).
// Kaynak social_accounts: "connected" (son senkron hatalıysa "error") ya da "error"; pending/revoked → available.
// "error" satırında reason: reauth_required | account_changed | sync (ytreauth).
// Bağlı satır platform yapılandırılmamış ya da rol artık bağlayamıyor olsa da connected/error döner: kullanıcı
// bağı koparabilmeli. Tablo yoksa (0001 uygulanmamış) bağlı satır yoktur.
// site verilirse bağlı Instagram/LinkedIn/TikTok/YouTube satırına izin: { yayin|dm: { acik, verildi } } eklenir (yalnız bu sitede açılabilen
// ya da token'da zaten verilmiş ek kapsamlar): acik = bayraklar bu sitede kapsamı istemeye izin veriyor (writeScope/botScope),
// verildi = token'ın scope metninde var. Panel "izin ver" düğmesini buna göre çizer (connect izin: ["yayin"|"dm"]).
// Bağlı olmayan (available) TikTok ve YouTube satırına da yalnız açık kapılar eklenir (verildi hep false).
// hsux12: last_sync_at = bu bağlantının son BİTEN senkron turu (syncDue bitir; 0061). updated_at'i eşitleme dışındaki olaylar da yazar
// (bağlama, hata, uyuşmazlık sayacı, koparma), o yüzden panel "Son eşitleme"yi buradan okur; hiç bitmemişse null. Başka hesap
// bağlanınca (ya da koparılmış bağ yeniden kurulunca) finishOAuth alanı sıfırlar; aynı hesap yeniden bağlanınca (ör. izin vermek için)
// önceki tur kalır, çünkü ölçümleri de kalır. Sütun yoksa (göç uygulanmamış, MISSING.last_sync_at) alan hiç dönmez: panel bugünkü
// gibi updated_at'e düşer. updated_at yanıtta kalır (geri uyum)
export async function listConnections(env, userId, role = "influencer", site = null) {
  let rows = new Map();
  if (env?.DB) {
    try {
      const { results = [] } = await kolonOr("last_sync_at", son => env.DB.prepare(
        `SELECT platform, handle, status, error, updated_at, connected_at, created_at${son ? ", last_sync_at" : ""} FROM social_accounts WHERE user_id = ? AND status IN ('connected', 'error')`,
      ).bind(userId).all());
      rows = new Map(results.map(r => [r.platform, r]));
    } catch (e) {
      if (!missing(e)) throw e;
    }
  }
  const scopes = new Map();
  if (site && env?.DB && rows.size) {
    try {
      const { results = [] } = await env.DB.prepare("SELECT platform, scope FROM oauth_tokens WHERE user_id = ?").bind(userId).all();
      for (const t of results) scopes.set(t.platform, t.scope);
    } catch (e) {
      if (!missing(e)) throw e;
    }
  }
  return LISTED.map(p => {
    const configured = !!(CONNECTABLE[role]?.includes(p) && oauthReady(env, p));
    const row = (status, label, label_code, r = null) =>
      ({ platform: p, status, configured, handle: r?.handle ?? null, label, label_code, updated_at: r?.updated_at ?? null,
        ...(MISSING.last_sync_at ? {} : { last_sync_at: r?.last_sync_at ?? null }), connected_at: r?.connected_at ?? r?.created_at ?? null });
    const r = OAUTH.includes(p) ? rows.get(p) : null;
    if (r) {
      const status = r.status === "error" || r.error ? "error" : "connected";
      const out = SYNCED.includes(p) ? row(status, null, null, r) : row(status, NO_DATA, "no_data", r);
      // ytreauth: hatalı satırda neden (panel metni): reauth_required (kalıcı yetki hatası, eski kayıtlı kod da: 400:invalid_grant…),
      // account_changed ya da sync (son senkron geçici olarak başarısız, kendiliğinden yeniden denenir). Ham sağlayıcı kodu dönmez.
      // Instagram (alt kod 459/464) ve TikTok (ilk invalid_grant, IKI_TUR) bağlı satırda kalıcı görünen kod bıraktıysa sunucu hâlâ deniyor: "sync"
      if (status === "error") {
        out.reason = r.error === "account_changed" ? "account_changed"
          : kaliciYetki(p, r.error) && (r.status === "error" || !["instagram", ...IKI_TUR].includes(p)) ? REAUTH : "sync";
      }
      const iz = site ? izinDurum(env, site, p, scopes.get(p), userId) : null;
      if (iz) out.izin = iz;
      return out;
    }
    if (!CONNECTABLE[role]?.includes(p)) return row("no_api", NO_DATA, "no_data");
    if (!configured) return row("not_configured", NOT_CONFIGURED, "not_configured");
    const out = row("available", null, null);
    // Bağlı olmayan TikTok satırında da yayın kapısı açıksa izin döner: smc paneli TikTok kartını yalnız o zaman çizer
    // (TikTok yalnız yayın kuyruğu için bağlanır; kapı kapalıyken kart görünmez). YouTube da aynı (Shorts yayını kartı).
    // Öteki platformlarda değişiklik yok.
    const iz = site && (p === "tiktok" || p === "youtube") ? izinDurum(env, site, p, null, userId) : null;
    if (iz) out.izin = iz;
    return out;
  });
}

// challenge: PKCE S256 (RFC 7636), yalnız pkce: true olan sağlayıcıda (YouTube). TikTok'un web Login Kit'i PKCE'yi
// belgelemiyor (yalnız mobil ve masaüstü), Instagram Login de; ikisine gönderilmez.
// YT_ANALYTICS "1" ise YouTube'dan kitle raporu izni de istenir (yt-analytics.readonly). GCP'de YouTube Analytics API
// açılmadan ve izin onay ekranına eklenmeden istenirse Google bağlanan herkese uyarı gösterebilir; o yüzden bayrakla.
// write: yayın kuyruğunun yazma kapsamı (writeScope); verilirse sağlayıcının ayırıcısıyla (IG ",", LinkedIn " ") eklenir.
export function authorizeUrl(env, p, state, redirect, challenge = null, write = null) {
  const cfg = PROVIDERS[p], u = new URL(cfg.authorize);
  let scope = p === "youtube" && env?.YT_ANALYTICS === "1" ? `${cfg.scope} ${YT_AUDIENCE}` : cfg.scope;
  if (write) scope = `${scope}${cfg.scope.includes(",") ? "," : " "}${write}`;
  const q = { [cfg.idParam || "client_id"]: env[cfg.id], redirect_uri: redirect, response_type: "code", scope, state, ...cfg.params };
  if (challenge) Object.assign(q, { code_challenge: challenge, code_challenge_method: "S256" });
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  return u.toString();
}

// Dönüş adresi ham Origin'den değil doğrulanmış siteden kurulur: https, port yok, yol ve kullanıcı yok.
// platform() yalnız alan adını denetler; http ya da başka port gelirse bilet o adrese gitmesin. DEV_ORIGINS birebir.
export function returnBase(env, origin, site) {
  if ((env.DEV_ORIGINS || "").split(",").includes(origin)) return origin;
  try {
    const u = new URL(origin);
    if (u.protocol === "https:" && !u.port && u.origin === origin) return u.origin;
  } catch {}
  return `https://${site}`;
}

// Tek kullanımlık state üretir, sağlayıcının onay sayfası adresini döndürür. c: {api, origin, site, user, body}
// origin platform()'un izin verdiği site (brandcorner.co, ACCOUNTS_ENABLED açıkken app.socialmediacorner.co ya da
// önizlemeleri); dönüş adresi returnBase + sitenin sabit dönüş yolu (src/sites.js backPath; brandcorner /panel). Yolun dili
// hsux2 (VE-7): gövdedeki lang yalnız "tr"/"en" ise o (bağlanılan sayfanın dili), değilse kullanıcının kayıtlı dili. lang yalnız
// sabit tablodan iki yoldan birini seçer; yol istekten alınmaz, callback yalnız burada kaydedilen adrese yönlendirir (açık yönlendirme yok).
// PKCE'li sağlayıcıda code_verifier şifreli olarak state satırına yazılır, takasta (finishOAuth) gönderilir.
// izin (isteğe bağlı): undefined → eski davranış, bayrağın açtığı ek kapsamların hepsi istenir (brandcorner paneli).
// Dizi → yalnız istenenler ("yayin" yazma, "dm" chatbot DM; yine bayrak kapısından geçerse) + token'da zaten verilmiş ek
// kapsamlar (yeniden bağlama verilmiş izni düşürmesin). Boş dizi = temel bağlantı (App Review öncesi herkes bağlanabilsin).
export async function startOAuth(env, userId, p, { api, origin, site, user, body }, izin = undefined) {
  const state = b64u(crypto.getRandomValues(new Uint8Array(32))), redirect = redirectUri(env, api, p);
  const dil = body?.lang === "tr" || body?.lang === "en" ? body.lang : user?.lang;
  const verifier = PROVIDERS[p].pkce ? b64u(crypto.getRandomValues(new Uint8Array(32))) : null;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM oauth_states WHERE expires_at <= datetime('now')"),
    env.DB.prepare(
      "INSERT INTO oauth_states (state_hash, user_id, platform, return_to, redirect_uri, code_verifier, expires_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))",
    ).bind(await sha256(state), userId, p, `${returnBase(env, origin, site)}${backPath(site, dil)}`, redirect,
      verifier && await encrypt(env, verifier), `+${STATE_MINUTES} minutes`),
  ]);
  // Ek kapsamlar (yayın yazma + chatbot DM) yalnız Instagram'da birlikte olabilir; sağlayıcının ayırıcısıyla (IG ",")
  const kapi = ekKapi(env, site, p, userId);
  // TikTok ve YouTube'da yazma izni yalnız açık istekle (opt-in): izin verilmezse temel bağlantı (brandcorner yalnız okuma kalır)
  if (izin === undefined && (p === "tiktok" || p === "youtube")) izin = [];
  let ekler = Object.values(kapi).filter(Boolean);
  if (izin !== undefined) {
    const istek = new Set(Array.isArray(izin) ? izin : []);
    const verilen = await verilenKapsam(env, userId, p);
    ekler = [...new Set([
      ...Object.keys(kapi).filter(k => istek.has(k) && kapi[k]).map(k => kapi[k]),
      ...Object.values(ekKapsam(p)).filter(x => verilen.includes(x)),
    ])];
  }
  const extra = ekler.join(PROVIDERS[p].scope.includes(",") ? "," : " ") || null;
  return authorizeUrl(istemciEnv(env, userId, p), p, state, redirect, verifier && await pkceChallenge(verifier), extra);
}

// Yayın kuyruğunun yazma kapsamları (publish.js kapı 4: kira SQL'i ve onay bunları token'ın scope'unda arar). OAuth bunları
// yalnız kuyruk o site ve platform için açıkken ister (PUBLISH_ENABLED "1", site PUBLISH_SITES'ta, platform
// PUBLISH_PLATFORMS'ta; publish.js gates ile aynı okuma): kapalıyken izin ekranı değişmez. Açmadan önce izinlerin
// sağlayıcıda onaylı olması gerekir (Meta: instagram_business_content_publish; LinkedIn: w_member_social ürünü).
// TikTok: video.publish (Content Posting API, Direct Post; DOĞRULANMALI: kapsam adı ve TikTok'ta "Content Posting API" ürünü +
// Direct Post onayı). TikTok'ta yazma kapsamı yalnız kullanıcı "Paylaşım izni ver"e basınca istenir (izin ["yayin"]):
// brandcorner paneli (izin undefined) TikTok'u yine yalnız okuma kapsamlarıyla bağlar (startOAuth).
// YouTube: youtube.upload (Data API v3 videos.insert); TikTok gibi yalnız izin ["yayin"] ile istenir, brandcorner yalnız okuma kalır.
// Google kapsamları boşlukla ayrılır (authorizeUrl ayırıcıyı sağlayıcının temel kapsamından seçer).
export const WRITE_SCOPE = Object.freeze({
  linkedin: "w_member_social", instagram: "instagram_business_content_publish", tiktok: "video.publish",
  youtube: "https://www.googleapis.com/auth/youtube.upload",
});
export function writeScope(env, site, p) {
  if (!Object.hasOwn(WRITE_SCOPE, p) || String(env?.PUBLISH_ENABLED ?? "") !== "1") return null;
  const list = v => String(v ?? "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  return list(env.PUBLISH_SITES).includes(site) && list(env.PUBLISH_PLATFORMS).includes(p) ? WRITE_SCOPE[p] : null;
}

// Chatbot Instagram DM kapsamı (src/chatbot-ig.js §8: kanal açma ve webhook cevabı token'ın scope'unda bunu arar). Yalnız
// app.socialmediacorner.co'da ve BOT_ENABLED + BOT_IG_ENABLED "1" iken istenir; kapalıyken izin ekranı değişmez. Açmadan önce
// izin Meta'da onaylı olmalı (App Review: instagram_business_manage_messages). Mevcut bağlı hesaplar izni yeniden bağlayınca alır.
export const BOT_DM_SCOPE = "instagram_business_manage_messages";
export function botScope(env, site, p) {
  return p === "instagram" && site === "app.socialmediacorner.co" && env?.BOT_ENABLED === "1" && env?.BOT_IG_ENABLED === "1"
    ? BOT_DM_SCOPE : null;
}
// App Review öncesi önizleme: IG_ONIZLEME doluysa (virgüllü kullanıcı id'leri) Instagram ek kapsamları (yayın + DM) ve IG bot
// kanalı yalnız listedekilere açılır. Meta izinleri onaylanmadan rolü olmayan kullanıcı izin ekranında hata görmesin diye;
// boşsa kısıt yok (onaydan sonra boşaltılır). Yalnız açmayı kısar: verilmiş kapsam yeniden bağlamada korunur.
export function igOnizleme(env, userId) {
  const l = String(env?.IG_ONIZLEME ?? "").split(",").map(x => x.trim()).filter(Boolean);
  return !l.length || l.includes(String(userId ?? ""));
}
// TikTok önizlemesi (TT_ONIZLEME, IG_ONIZLEME ile aynı biçim): TikTok Direct Post denetimi (audit) bitmeden yayın izni ve
// TikTok kuyruğu yalnız listedeki kullanıcı id'lerine açılır; boşsa kısıt yok. publish.js de liste, onay ve kirada okur.
export function ttOnizleme(env, userId) {
  const l = String(env?.TT_ONIZLEME ?? "").split(",").map(x => x.trim()).filter(Boolean);
  return !l.length || l.includes(String(userId ?? ""));
}
// YouTube önizlemesi (YT_ONIZLEME, TT_ONIZLEME ile aynı biçim): Google doğrulaması ve YouTube API denetimi bitmeden yayın izni
// ve YouTube kuyruğu yalnız listedeki kullanıcı id'lerine açılır; boşsa kısıt yok. publish.js de liste, onay ve kirada okur.
export function ytOnizleme(env, userId) {
  const l = String(env?.YT_ONIZLEME ?? "").split(",").map(x => x.trim()).filter(Boolean);
  return !l.length || l.includes(String(userId ?? ""));
}
// TikTok sandbox anahtarı (TT_SANDBOX, virgüllü kullanıcı id'leri; boş = kimse): Direct Post denetimi için demo kaydı
// sandbox uygulamasıyla çekilir (üretim uygulaması video.publish'i denetimden sonra alır). Yalnız listedeki kullanıcıda ve
// TIKTOK_SANDBOX_CLIENT_KEY + _SECRET ikisi de varsa TikTok'un onayı, takası, yenilemesi ve iptali sandbox anahtarıyla
// yapılır; başka herkes ve başka platformlar env'i olduğu gibi alır. TT_ONIZLEME'den ayrı: o boşken herkes demek.
// Listeden çıkarılan kullanıcının token'ı sandbox'a ait kalır; TikTok'u yeniden bağlaması gerekir.
export function ttSandbox(env, userId) {
  if (!env?.TIKTOK_SANDBOX_CLIENT_KEY || !env?.TIKTOK_SANDBOX_CLIENT_SECRET) return false;
  const l = String(env?.TT_SANDBOX ?? "").split(",").map(x => x.trim()).filter(Boolean);
  return userId != null && l.includes(String(userId));
}
export function istemciEnv(env, userId, p) {
  if (p !== "tiktok" || !ttSandbox(env, userId)) return env;
  return Object.assign(Object.create(env), {
    TIKTOK_CLIENT_KEY: env.TIKTOK_SANDBOX_CLIENT_KEY, TIKTOK_CLIENT_SECRET: env.TIKTOK_SANDBOX_CLIENT_SECRET,
  });
}
// Bayrak + önizleme kapısından geçen ek kapsamlar: { yayin, dm } (kapalıysa null)
export function ekKapi(env, site, p, userId) {
  if (p === "instagram" && !igOnizleme(env, userId)) return { yayin: null, dm: null };
  if (p === "tiktok" && !ttOnizleme(env, userId)) return { yayin: null, dm: null };
  if (p === "youtube" && !ytOnizleme(env, userId)) return { yayin: null, dm: null };
  return { yayin: writeScope(env, site, p), dm: botScope(env, site, p) };
}
// Platformun isteğe bağlı ek kapsamları: { yayin?, dm? }
export const IZINLER = Object.freeze(["yayin", "dm"]);
export const ekKapsam = p => ({
  ...(Object.hasOwn(WRITE_SCOPE, p) ? { yayin: WRITE_SCOPE[p] } : {}),
  ...(p === "instagram" ? { dm: BOT_DM_SCOPE } : {}),
});
const kapsamlar = scope => String(scope ?? "").split(/[\s,]+/).filter(Boolean);
async function verilenKapsam(env, userId, p) {
  try {
    return kapsamlar((await env.DB.prepare("SELECT scope FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(userId, p).first())?.scope);
  } catch (e) {
    if (!missing(e)) throw e;
    return [];
  }
}
// listConnections için: { yayin|dm: { acik, verildi } }; hiçbiri yoksa null
export function izinDurum(env, site, p, scope, userId) {
  const var_ = kapsamlar(scope), kapi = ekKapi(env, site, p, userId);
  const out = {};
  for (const [k, sc] of Object.entries(ekKapsam(p))) {
    const acik = !!kapi[k], verildi = var_.includes(sc);
    if (acik || verildi) out[k] = { acik, verildi };
  }
  return Object.keys(out).length ? out : null;
}
// Token'ın scope metninde (virgül ya da boşluk ayrılı) yazma kapsamı var mı
export const hasWriteScope = (scope, p) =>
  Object.hasOwn(WRITE_SCOPE, p) && String(scope ?? "").split(/[\s,]+/).includes(WRITE_SCOPE[p]);
export const pkceChallenge = async verifier => b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(verifier))));

// Bağı koparır: token silinir, hesabın ölçümleri (metric_snapshots) ve hesaptan aktarılan gönderiler (posts,
// post_snaps; elle girilenler kalır) silinir, link ölçümlerinin hesap bağı kopar, social_accounts "revoked" olur
// ve platform kimliği (Instagram'da uygulamaya özel kimlik de, 0011) boşalır (hesap başka kullanıcıya bağlanabilir).
// Platform yapılandırılmamış olsa da çalışır; 0002 uygulanmamışsa (oauth_tokens yok) silinecek token yoktur,
// bağ yine koparılır; 0001 de yoksa yapılacak bir şey yoktur. Ardından sağlayıcıda izin geri alınmaya
// çalışılır (TikTok, Google); olmazsa yine de bağ kopmuştur. Instagram'ın ve LinkedIn'in iptal ucu yok, kullanıcı
// izni platformun ayarlarından kaldırır. Aynı platform hesabı başka bir kullanıcıya da bağlıysa (öbür sitede, 0028)
// sağlayıcıda iptal yapılmaz: Google'ın iptali uygulamanın o hesaptaki tüm iznini kaldırır, TikTok'ta da öbür
// sitenin bağı kopabilir; yalnız bu kullanıcının bağı ve verisi silinir.
export async function disconnectOAuth(env, userId, p, f = fetch) {
  let row = null, tokens = true, ext = null;
  try {
    ext = (await env.DB.prepare("SELECT external_id FROM social_accounts WHERE user_id = ? AND platform = ?").bind(userId, p).first())?.external_id ?? null;
  } catch (e) {
    if (!missing(e)) throw e;
  }
  try {
    row = await env.DB.prepare("SELECT access_token, refresh_token FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(userId, p).first();
  } catch (e) {
    if (!missing(e)) throw e;
    tokens = false;
  }
  // 0006 ya da 0007 uygulanmamışsa (tablo ya da sütun yok) aktarılmış gönderi de yoktur
  try {
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM post_snaps WHERE post_id IN (SELECT id FROM posts WHERE account_id IN (${ACCOUNT}))`).bind(userId, p),
      env.DB.prepare(`DELETE FROM posts WHERE account_id IN (${ACCOUNT})`).bind(userId, p),
    ]);
  } catch (e) {
    if (!/no such (table|column)/i.test(e?.message || "")) throw e;
  }
  try {
    await env.DB.batch([
      ...(tokens ? [env.DB.prepare("DELETE FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(userId, p)] : []),
      env.DB.prepare(`DELETE FROM metric_snapshots WHERE account_id IN (${ACCOUNT})`).bind(userId, p),
      env.DB.prepare(`UPDATE link_snapshots SET account_id = NULL WHERE account_id IN (${ACCOUNT})`).bind(userId, p),
      env.DB.prepare("UPDATE social_accounts SET status = 'revoked', external_id = NULL, error = NULL, updated_at = datetime('now') WHERE user_id = ? AND platform = ?")
        .bind(userId, p),
    ]);
  } catch (e) {
    if (tokens || !missing(e)) throw e;
    return;
  }
  // 0011 uygulanmamışsa sütun yoktur
  if (p === "instagram") {
    try {
      await env.DB.prepare("UPDATE social_accounts SET scoped_id = NULL WHERE user_id = ? AND platform = ?").bind(userId, p).run();
    } catch (e) {
      if (!/no such (table|column)/i.test(e?.message || "")) throw e;
    }
    // Hesap koptu: chatbot'un Instagram kanalı da kapanır ve hesap kimliği bırakılır (0022 yoksa tablo yoktur)
    try {
      await env.DB.prepare("UPDATE chatbots SET ig_aktif = 0, ig_hesap = NULL WHERE user_id = ? AND (ig_aktif = 1 OR ig_hesap IS NOT NULL)").bind(userId).run();
    } catch (e) {
      if (!/no such (table|column)/i.test(e?.message || "")) throw e;
    }
  }
  if (!row || !REVOKE[p] || !oauthReady(env, p)) return;
  if (ext) {
    const shared = await env.DB.prepare("SELECT COUNT(*) AS n FROM social_accounts WHERE platform = ? AND external_id = ? AND user_id <> ?")
      .bind(p, ext, userId).first();
    if (Number(shared?.n) > 0) {
      console.log("oauth revoke", p, "shared");
      return;
    }
  }
  try {
    const [url, init] = REVOKE[p](istemciEnv(env, userId, p), await decrypt(env, row.access_token), await decrypt(env, row.refresh_token));
    const res = await f(url, init);
    if (!res.ok) throw new ProviderError(`revoke:${res.status}`);
  } catch (e) {
    console.log("oauth revoke", p, e instanceof ProviderError ? e.code : "error");
  }
}

// YouTube API saklama kuralı (developers.google.com/youtube/terms/developer-policies III.E.4): istatistik 30 günden
// uzun tutulabilir ama yetki 30 günde bir doğrulanmalı; başka API verisi (başlık, kapak, kitle) en çok 30 gün durur,
// sonra silinir ya da yenilenir. Kullanıcı izni Google'ın ayarlarından kaldırırsa veri 30 gün içinde silinmeli (III.D.2.c.ii).
// Taramaya giren gönderi en geç 7 günde bir ölçülür (syncAccount), bu yüzden son ölçümü YT_RETAIN_DAYS günden eski
// API gönderisi taramadan çıkmıştır: ölçümleriyle silinir. Ölçümü olmayan gönderide aktarım tarihi esas alınır. Hesabın
// son YT_RETAIN_DAYS gününde başarılı senkronu (metric_snapshots satırı) yoksa yetki doğrulanamamıştır, hesap ölçümleri
// silinir; hesap ve bağ durumu olduğu gibi kalır. Elle girilen gönderiler (account_id NULL) API verisi değildir, dokunulmaz.
// Saatlik cron ve senkron gecikmesi için 30 güne bir gün pay bırakılır. Tablo ya da sütun yoksa (0001, 0006, 0007
// uygulanmamış) o adımda silinecek veri yoktur, diğer adım yine çalışır.
export const YT_RETAIN_DAYS = 29;
// cron17: beş ifade ytRetentionDeyim'de; saatlik dal (cron-saatlik.js) bunları her saat öbür temizliklerle tek D1 batch'inde koşar (29 gün
// + en çok 1 saat, bir tur atlanırsa 2 saat: gizlilik metnindeki "en fazla 29 gün" eskisi gibi). ytRetention() artık yalnız testlerde
// (batch düşünce cron-saatlik aynı ifadeleri tek tek koşar): ifade grupları eskisi gibi (0001/0006/0007 yoksa o grup atlanır)
export function ytRetentionDeyim(db) {
  const age = `-${YT_RETAIN_DAYS} days`;
  const stale = `SELECT id FROM posts p WHERE p.platform = 'youtube' AND p.account_id IS NOT NULL
    AND COALESCE((SELECT MAX(at) FROM post_snaps s WHERE s.post_id = p.id) < date('now', ?1), p.created_at < datetime('now', ?1))`;
  return [
    db.prepare(`DELETE FROM post_snaps WHERE post_id IN (${stale})`).bind(age),
    db.prepare(`DELETE FROM posts WHERE id IN (${stale})`).bind(age),
    db.prepare(
      `DELETE FROM metric_snapshots WHERE account_id IN (SELECT id FROM social_accounts WHERE platform = 'youtube')
         AND account_id NOT IN (SELECT account_id FROM metric_snapshots WHERE taken_at >= datetime('now', ?1))`,
    ).bind(age),
    // Gönderi başına kitle (posts.audience): ölçüm günü (at) YT_RETAIN_DAYS günden eski izlenme özeti, kaynak ve kırılım
    // silinir (sonraki senkron ya da gönderi açılınca yenilenir); demo kaydı olmayan eski kırılım da. Kanal kaynakları da öyle.
    db.prepare(`UPDATE posts SET audience = json_remove(audience,
         CASE WHEN json_extract(audience, '$.watch.at') < date('now', ?1) THEN '$.watch' ELSE '$.__keep' END,
         CASE WHEN json_extract(audience, '$.sources.at') < date('now', ?1) THEN '$.sources' ELSE '$.__keep' END,
         CASE WHEN json_extract(audience, '$.demo.at') < date('now', ?1) THEN '$.demo' ELSE '$.__keep' END,
         CASE WHEN COALESCE(json_extract(audience, '$.demo.at') < date('now', ?1), 1) THEN '$.viewers' ELSE '$.__keep' END)
       WHERE platform = 'youtube' AND json_valid(audience) AND (json_extract(audience, '$.watch.at') < date('now', ?1)
         OR json_extract(audience, '$.sources.at') < date('now', ?1) OR json_extract(audience, '$.demo.at') < date('now', ?1)
         OR (json_type(audience, '$.viewers') IS NOT NULL AND COALESCE(json_extract(audience, '$.demo.at') < date('now', ?1), 1)))`).bind(age),
    db.prepare(`UPDATE metric_snapshots SET audience = json_remove(audience, '$.sources')
       WHERE taken_at < datetime('now', ?1) AND json_valid(audience) AND json_type(audience, '$.sources') IS NOT NULL
         AND account_id IN (SELECT id FROM social_accounts WHERE platform = 'youtube')`).bind(age),
  ];
}
export async function ytRetention(env) {
  const skip = e => { if (!/no such (table|column)/i.test(e?.message || "")) throw e; };
  const [snaps, posts, olcum, kitle, kaynak] = ytRetentionDeyim(env.DB);
  try { await env.DB.batch([snaps, posts]); } catch (e) { skip(e); }
  try { await olcum.run(); } catch (e) { skip(e); }
  try { await env.DB.batch([kitle, kaynak]); } catch (e) { skip(e); }
}

// Sağlayıcıda izni geri alma. Google'da refresh token iptali uygulamanın bu hesaptaki tüm iznini kaldırır.
const REVOKE = {
  tiktok: (env, access) => [`${TT}/oauth/revoke/`, form({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, token: access })],
  youtube: (env, access, refresh) => ["https://oauth2.googleapis.com/revoke", form({ token: refresh || access })],
};

// ---- Sağlayıcı çağrıları (f: fetch; testte sahtesi verilir) ----

async function json(f, url, init) {
  const res = await f(url, init);
  const body = await res.json().catch(() => null);
  const err = body?.error;
  if (!res.ok || !body || typeof err === "string" || (err && typeof err === "object" && err.code && err.code !== "ok")) {
    // detail yalnız log için: adresin yolu (sorgudaki token yazılmaz), alt kod ve maskelenmiş sağlayıcı mesajı
    let path = "";
    try { path = new URL(url).pathname; } catch { /* yol yoksa boş */ }
    const msg = (typeof err === "object" && err?.message) || body?.error_message || body?.error_description || "";
    const sub = typeof err === "object" && err?.error_subcode ? ` sub=${err.error_subcode}` : "";
    throw new ProviderError(`${res.status}:${typeof err === "string" ? err : err?.code ?? err?.type ?? body?.error_type ?? "http"}`,
      errText(`${path}${sub} ${msg}`).replace(/^Error: /, ""));
  }
  return body;
}
const form = obj => ({ method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(obj) });
const bearer = token => ({ headers: { authorization: `Bearer ${token}` } });
// LinkedIn REST (/rest/...) sürümlü: Rest.li 2.0 ve aylık API sürümü başlığı zorunlu
const liRest = token => ({ headers: { ...bearer(token).headers, "x-restli-protocol-version": "2.0.0", "linkedin-version": LI_VERSION } });
// synctik: sorgu dizgisi elle (URLSearchParams workerd'de istek başına ≈ 0,05 ms CPU: senkron parçası 10–20 istek); sunucu için eşdeğer
// (boşluk %20, ötekiler encodeURIComponent)
const qs = q => Object.keys(q).map(k => `${k}=${encodeURIComponent(q[k])}`).join("&");
const igUrl = (path, q) => `${IG_API}/${path}?${qs(q)}`;
// Sayfalı liste: get(imleç) → {items, next}. İlk sayfanın hatası yukarı çıkar; sonraki sayfa hata verirse o ana kadar
// gelenler kalır. En çok `max` sayfa ya da enough(liste) doğru olunca durur; aynı kimlik bir kez (sayfalar arasında kayan
// liste), kimliksiz öğe elenmez. Dönen dizinin `more` alanı: liste sürüyor mu (sonraki sayfa alınamadıysa da doğru).
async function paged(get, max, id, enough = () => false) {
  const out = [], seen = new Set();
  let page = await get(null);
  for (let n = 1; ; n++) {
    for (const x of Array.isArray(page?.items) ? page.items : []) {
      const k = x && id(x);
      if (x && !seen.has(k)) { if (k != null) seen.add(k); out.push(x); }
    }
    if (n >= max || !page?.next || enough(out)) return Object.assign(out, { more: !!page?.next });
    page = await get(page.next).catch(() => null);
    if (!page) return Object.assign(out, { more: true });
  }
}

// Dönüş: {access_token, refresh_token, expires_in, scope}. verifier: PKCE code_verifier (yalnız YouTube).
export async function exchangeCode(env, p, code, redirect, f = fetch, verifier = null) {
  const cfg = PROVIDERS[p], id = env[cfg.id], secret = env[cfg.secret];
  if (p === "instagram") {
    const b = await json(f, "https://api.instagram.com/oauth/access_token",
      form({ client_id: id, client_secret: secret, grant_type: "authorization_code", redirect_uri: redirect, code }));
    const short = Array.isArray(b.data) ? b.data[0] : b;
    if (!short?.access_token) throw new ProviderError("token");
    // Kısa ömürlü (1 saat) token 60 günlük token'la değiştirilir
    const long = await json(f, `${IG}/access_token?${new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: secret, access_token: short.access_token })}`);
    return { access_token: long.access_token, refresh_token: null, expires_in: long.expires_in, scope: [].concat(short.permissions ?? []).join(",") || cfg.scope };
  }
  const b = await json(f, cfg.token, form({
    [cfg.idParam || "client_id"]: id, client_secret: secret, grant_type: "authorization_code", redirect_uri: redirect, code,
    ...(verifier ? { code_verifier: verifier } : {}),
  }));
  if (!b.access_token) throw new ProviderError("token");
  return { access_token: b.access_token, refresh_token: b.refresh_token ?? null, expires_in: b.expires_in, scope: b.scope ?? cfg.scope };
}

export async function refreshToken(env, p, { access_token, refresh_token }, f = fetch) {
  const cfg = PROVIDERS[p];
  if (!cfg.refresh) throw new ProviderError("no_refresh");
  if (p === "instagram") {
    const b = await json(f, `${IG}/refresh_access_token?${new URLSearchParams({ grant_type: "ig_refresh_token", access_token })}`);
    return { access_token: b.access_token, refresh_token: null, expires_in: b.expires_in };
  }
  if (!refresh_token) throw new ProviderError("no_refresh_token");
  const b = await json(f, cfg.token, form({ [cfg.idParam || "client_id"]: env[cfg.id], client_secret: env[cfg.secret], grant_type: "refresh_token", refresh_token }));
  if (!b.access_token) throw new ProviderError("token");
  return { access_token: b.access_token, refresh_token: b.refresh_token ?? null, expires_in: b.expires_in };
}

// Gizli ya da gelmeyen değer null; ortalamaya yalnızca gelen değerler girer
const num = v => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const avg = list => {
  const xs = list.map(num).filter(x => x !== null);
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
};

// Kitle dağılımı: [[değer, yüzde]] (bir ondalık); yaş ve cinsiyet sabit sırayla, ülke ve şehir en büyük AUD_TOP.
// Bilinmeyen yaş/cinsiyet değeri, boş anahtar ve 0 ya da sayı olmayan değer atılır.
const AGES = ["13-17", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"], GENDERS = ["F", "M", "U"], AUD_TOP = 10;
const sumOf = pairs => pairs.reduce((a, [, v]) => a + (num(v) || 0), 0);
// total: yüzdenin paydası, kırılımın kendi toplamından büyükse (yalnız ilk 45 değeri gelen ülke ve şehirde bütün kitle)
function shares(pairs, { order = null, total = 0 } = {}) {
  const by = new Map();
  for (const [k, v] of pairs) {
    const key = typeof k === "string" ? k.trim().slice(0, 80) : "", n = num(v);
    if (key && n) by.set(key, (by.get(key) || 0) + n);
  }
  const base = Math.max(sumOf([...by]), total);
  const list = order ? order.filter(k => by.has(k)).map(k => [k, by.get(k)]) : [...by].sort((a, b) => b[1] - a[1]).slice(0, AUD_TOP);
  return base ? list.map(([k, v]) => [k, Math.round((v / base) * 1000) / 10]) : [];
}
// Boş kırılımlar atılır; hiçbiri yoksa null
const section = s => {
  const o = Object.fromEntries(Object.entries(s).filter(([, l]) => l.length));
  return Object.keys(o).length ? o : null;
};
// Instagram kırılımı: data[0].total_value.breakdowns[0].results[{dimension_values, value}]. dimension_keys başta
// "timeframe" taşıyabilir: kırılımın kendi sırası alınır, bulunamazsa son değer.
function igBreakdown(b, key) {
  const br = b?.data?.[0]?.total_value?.breakdowns?.[0];
  const i = Array.isArray(br?.dimension_keys) ? br.dimension_keys.indexOf(key) : -1;
  return (Array.isArray(br?.results) ? br.results : []).map(r => {
    const d = Array.isArray(r?.dimension_values) ? r.dimension_values : [];
    return [d[i >= 0 ? i : d.length - 1], r?.value];
  });
}
// YouTube Analytics raporu: satırlar columnHeaders adlarıyla nesneye çevrilir
function ytRows(b) {
  const names = (Array.isArray(b?.columnHeaders) ? b.columnHeaders : []).map(c => c?.name);
  return (Array.isArray(b?.rows) ? b.rows : []).filter(Array.isArray).map(r => Object.fromEntries(names.map((n, i) => [n, r[i]])));
}
const YT_GENDER = { female: "F", male: "M", user_specified: "U" };
// YouTube Analytics raporu. Alınamazsa nedeni ayrılır (panel ne yapılacağını yazar): no_scope (bağlantıda izin yok:
// Google onay ekranında YouTube Analytics kutusu işaretlenmemiş), api_off (GCP projesinde API kapalı), error (diğer).
// Hata atmaz: {rows} ya da {reason, status}.
// Bu senkronun video raporları (audience, videoKitle): yayından YT_NEW_DAYS gün geçmiş ve izlenmesi 0 olmayan videolardan en yeni 2 +
// günden güne kayan eskiler, en çok YT_VIDEO_CALLS çağrı. Kanalın kırılımı yoksa (few) videoya yalnız trafik ve cihaz (2 çağrı, 8
// video), varsa 4 çağrı (4 video); liste dışı videoda kırılım yok (2 çağrı)
function ytSecim(vids, few, newDay) {
  const due = vids.filter(x => x.post.date <= newDay && x.post.audience?.watch?.views !== 0);
  const old = due.slice(2), k = old.length ? (Math.floor(Date.now() / 864e5) * (few ? 6 : 2)) % old.length : 0;
  let calls = YT_VIDEO_CALLS;
  return [...due.slice(0, 2), ...old.slice(k), ...old.slice(0, k)].filter(x => {
    const n = x.unlisted || few ? 2 : 4;
    if (n > calls) return false;
    calls -= n;
    return true;
  });
}
// Seçilen videoların raporları: x.kitle (gelen anahtarlar) ve x.post.audience'a birleşimi
async function ytVideolar(f, token, pick, few, endDate, at) {
  await Promise.all(pick.map(async x => {
    const a = await ytVideo(f, token, x.id, prev(x.post.date), endDate, at, x.unlisted || few);
    if (a.demo) a.demo.views = x.post.audience?.watch?.views ?? null;
    x.kitle = a;
    x.post.audience = { ...(x.post.audience || {}), ...a };
  }));
}
async function ytReport(f, token, q) {
  const res = await f(`${YTA}/reports?${qs(q)}`, bearer(token)).catch(() => null);
  const body = res ? await res.json().catch(() => null) : null;
  if (res?.ok && body && !body.error) return { rows: ytRows(body) };
  const e = body?.error && typeof body.error === "object" ? body.error : {};
  const why = [...(Array.isArray(e.errors) ? e.errors : []), ...(Array.isArray(e.details) ? e.details : [])].map(x => x?.reason);
  const reason = why.includes("insufficientPermissions") || why.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT")
    || (res?.status === 403 && /insufficient authentication scopes/i.test(String(e.message ?? ""))) ? "no_scope"
    : why.includes("accessNotConfigured") || why.includes("SERVICE_DISABLED") ? "api_off" : "error";
  return { reason, status: res?.status ?? 0 };
}
// İzleyici kırılımı: yaş ve cinsiyet yüzdesi (YouTube yalnız oturum açmış izleyicileri sayar) ve ülkeye göre izlenme payı
// (bilinmeyen ZZ paydada kalır, listede yok); boşsa null
function ytViewers(demo, geo) {
  const age = demo.map(r => [typeof r.ageGroup === "string" ? r.ageGroup.replace(/^age/, "").replace(/-$/, "+") : null, r.viewerPercentage]);
  const views = geo.map(r => [r.country, r.views]);
  return section({
    age: shares(age, { order: AGES }), gender: shares(demo.map(r => [YT_GENDER[r.gender], r.viewerPercentage]), { order: GENDERS }),
    country: shares(views.filter(([c]) => c !== "ZZ"), { total: sumOf(views) }),
  });
}

// Aktarılan gönderi: platform.js postIn kurallarıyla aynı (platform.js bu dosyayı içe aktardığı için kopya).
// Bağlantı https ve platformun kendi adresi (YouTube'da yalnız watch?v=<kimlik>), tarih YYYY-MM-DD, kapak https
// (ilk uygun aday), metin en çok 2200, ölçüm 0+ tam sayı.
// Bağlantısı, tarihi ya da hiç ölçümü olmayan gönderi aktarılmaz (ortalamaya yine girer).
const MAX_POSTS = 1000; // platform.js ile aynı: kullanıcı başına gönderi sınırı
const POST_URL = {
  instagram: /^https:\/\/(www\.)?instagram\.com\/[^\s"'<>]+$/,
  tiktok: /^https:\/\/(www\.)?tiktok\.com\/[^\s"'<>]+$/,
  youtube: /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{1,64}$/,
  linkedin: /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(share|ugcPost):\d{10,22}\/$/,
};
const okThumb = s => typeof s === "string" && /^https:\/\/[^\s"'<>]{4,2000}$/.test(s);
const whole = v => { const n = num(v); return n !== null && Number.isInteger(n) && n < 1e12 ? n : null; };
// UTC gün: day(0) bugün, day(1) dün; prev bir gün öncesi
const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const prev = d => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
// Rapor satırlarından [anahtar, izlenme] listesi, çoktan aza en çok 12; rapor alınamazsa null
const top12 = (r, key) => r.rows ? r.rows.map(x => [x[key], whole(x.views)])
  .filter(([k, v]) => typeof k === "string" && k && v !== null).sort((a, b) => b[1] - a[1]).slice(0, 12) : null;
const ytSources = (traffic, device, at, from, to) => traffic || device
  ? { at, from, to, ...(traffic ? { traffic } : {}), ...(device ? { device } : {}) } : null;
// İzlenme özeti (bir rapor satırı): izlenme, izlenen dakika, ortalama süre (sn) ve oran (%, 100'ü geçebilir), kazanılan abone
function ytWatch(r, at, from, to) {
  const w = { at, from, to, views: whole(r.views) ?? 0, minutes: whole(r.estimatedMinutesWatched) ?? 0 };
  const s = num(r.averageViewDuration), p = num(r.averageViewPercentage), subs = whole(r.subscribersGained);
  if (s !== null) w.avg_s = Math.round(s);
  if (p !== null) w.avg_pct = Math.round(p * 10) / 10;
  if (subs !== null) w.subs = subs;
  return w;
}
// Bir videonun raporları (yayından bir gün önceden düne): trafik kaynağı ve cihaz (sources); liste dışı değilse yaş,
// cinsiyet ve ülke (viewers + demo). Kırılım eşiğin altında boş gelirse demo.ok false (eski viewers silinir); rapor
// yarım kalırsa ikisi de yazılmaz (D1'deki kalır). En çok 4 çağrı.
async function ytVideo(f, token, id, from, to, at, unlisted) {
  const q = (dimensions, metrics) => ytReport(f, token, { ids: "channel==MINE", startDate: from, endDate: to, dimensions, metrics, filters: `video==${id}` });
  const [traffic, device, demo, geo] = await Promise.all([
    q("insightTrafficSourceType", "views"), q("deviceType", "views"),
    ...(unlisted ? [] : [q("ageGroup,gender", "viewerPercentage"), q("country", "views")]),
  ]);
  const a = {}, src = ytSources(top12(traffic, "insightTrafficSourceType"), top12(device, "deviceType"), at, from, to);
  if (src) a.sources = src;
  if (demo?.rows && geo?.rows) {
    const v = ytViewers(demo.rows, geo.rows);
    if (v?.age || v?.gender) { a.viewers = v; a.demo = { at, ok: true }; } else a.demo = { at, ok: false };
  }
  return a;
}
// Instagram gönderi insights'ı: türüne göre ölçüm listesi (hikâyede çağrı yok). Basamaklar: yeni ölçümlü liste (IG_INS) →
// reposts/reels_skip_rate'siz temel liste (IG_BASE) → IG_SHORT. Basamak reddedilirse (400) o gönderi bir alttakiyle yeniden istenir
// ve tür senkron boyunca alt basamakta kalır (her tekrar ortak bütçeden, en çok IG_RETRY: 2 tür × 2 basamak). Alınamayan gönderi {}.
const IG_BASE = {
  FEED: "reach,views,likes,comments,saved,shares,total_interactions,follows,profile_visits",
  REELS: "reach,views,likes,comments,saved,shares,total_interactions,ig_reels_avg_watch_time,ig_reels_video_view_total_time",
};
const IG_INS = { FEED: `${IG_BASE.FEED},reposts`, REELS: `${IG_BASE.REELS},reposts,reels_skip_rate` };
const IG_SHORT = "views,reach", IG_RETRY = 4;
const IG_STEPS = Object.fromEntries(Object.keys(IG_INS).map(k => [k, [IG_INS[k], IG_BASE[k], IG_SHORT]]));
// Gönderi kitlesi (audience.ig): insights adı → kayıt adı
const IG_AUD = { reach: "reach", views: "views", saved: "saved", shares: "shares", follows: "follows", profile_visits: "profile_visits",
  total_interactions: "interactions", ig_reels_avg_watch_time: "avg_watch_ms", ig_reels_video_view_total_time: "watch_ms", reposts: "reposts" };
const igKind = m => m.media_product_type === "REELS" ? "REELS" : m.media_product_type === "STORY" ? null : "FEED";
async function igInsights(token, f, list) {
  const get = (m, metric) => json(f, igUrl(`${m.id}/insights`, { metric, access_token: token }))
    .then(b => Object.fromEntries((Array.isArray(b.data) ? b.data : []).map(d => [d?.name, d?.total_value?.value ?? d?.values?.[0]?.value ?? null])));
  const lvl = { FEED: 0, REELS: 0 };
  let retries = IG_RETRY;
  const one = async (m, kind) => {
    for (let i = lvl[kind]; ; i++) {
      try { return await get(m, IG_STEPS[kind][i]); } catch (e) {
        if (!IG_STEPS[kind][i + 1] || retries <= 0 || !(e instanceof ProviderError && e.code.startsWith("400:"))) return {};
        lvl[kind] = Math.max(lvl[kind], i + 1); retries--;
      }
    }
  };
  const out = list.map(() => ({}));
  await Promise.all(Object.keys(IG_INS).map(async kind => {
    const idx = list.map((m, i) => igKind(m) === kind ? i : -1).filter(i => i >= 0);
    if (!idx.length) return;
    out[idx[0]] = await one(list[idx[0]], kind); // ilk gönderi listeyi dener, kalanlar sonra birlikte
    await Promise.all(idx.slice(1).map(async i => { out[i] = await one(list[i], kind); }));
  }));
  return out;
}
function toPost(p, { url, date, type, caption, thumbs, likes, comments, views, reach = null }) {
  if (typeof url !== "string" || url.length > 2000 || !POST_URL[p].test(url) || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const post = {
    url, type, date, caption: typeof caption === "string" ? caption.slice(0, 2200) : "", thumb: thumbs.find(okThumb) || "",
    likes: whole(likes), comments: whole(comments), views: whole(views), reach: whole(reach),
  };
  return (post.likes ?? post.comments ?? post.views ?? post.reach ?? null) === null ? null : post;
}
const IG_TYPE = { IMAGE: "photo", VIDEO: "video", CAROUSEL_ALBUM: "carousel" };
function igPost(m, ins) {
  return toPost("instagram", {
    url: typeof m.permalink === "string" ? m.permalink.trim() : "", date: typeof m.timestamp === "string" ? m.timestamp.slice(0, 10) : "",
    type: m.media_product_type === "REELS" ? "reel" : m.media_product_type === "STORY" ? "story" : IG_TYPE[m.media_type] || "photo",
    // Videoda media_url videonun kendisi, kapak thumbnail_url; fotoğraf ve albümde kapak media_url
    caption: m.caption, thumbs: [m.thumbnail_url, m.media_type === "VIDEO" ? null : m.media_url],
    likes: m.like_count, comments: m.comments_count, views: ins.views, reach: ins.reach,
  });
}
// Olamayacak 0 ölçülmemiş sayılır (null): yorumları kapalı gönderinin 0 yorumu ve erişimi olan gönderinin 0 izlenmesi
// (Instagram eski gönderilerde izlenmeyi 0 döner; erişilen her hesap gönderiyi en az bir kez görmüştür). Gönderi kitlesi
// (audience): insights ölçümleri (ig), yorumların kapalı olduğu (comments_off, biliniyorsa) ve medya kimliği (mid)
function igItem(m, n = {}) {
  const off = typeof m.is_comment_enabled === "boolean" ? !m.is_comment_enabled : null;
  const mm = off && num(m.comments_count) === 0 ? { ...m, comments_count: null }
    : m.comments_count == null && off === false && n.comments != null ? { ...m, comments_count: n.comments } : m;
  const it = num(n.views) === 0 && num(n.reach) > 0 ? { ...n, views: null } : n;
  const post = igPost(mm, it);
  if (post) {
    // Geçme oranı (ilk 3 sn) yüzde: kesirli olabilir, 0–100 dışı atılır, tek ondalığa yuvarlanır
    const skip = num(it.reels_skip_rate);
    const ig = Object.fromEntries([...Object.entries(IG_AUD).map(([k, to]) => [to, whole(it[k])]),
      ["skip_pct", skip !== null && skip <= 100 ? Math.round(skip * 10) / 10 : null]].filter(([, v]) => v !== null));
    post.audience = { ...(off === null ? {} : { comments_off: off }), ...(typeof m.id === "string" ? { mid: m.id } : {}),
      ...(Object.keys(ig).length ? { ig: { at: day(0), ...ig } } : {}) };
  }
  return { views: it.views ?? null, likes: mm.like_count, comments: mm.comments_count, post };
}
// TikTok paylaşım bağlantısının sorgusu (izleme parametreleri) atılır. Kapak adresi ~6 saat geçerli: günlük senkronda
// tazelenir, arada süresi dolunca panel kapak yerine kutu gösterir (son videolardan çıkan videonun kapağı tazelenmez)
function ttPost(v) {
  let url = "";
  try { const u = new URL(v.share_url); url = u.origin + u.pathname; } catch {}
  const at = num(v.create_time), d = at ? new Date(at * 1000) : null;
  return toPost("tiktok", {
    url, date: d && Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : "", type: "video",
    caption: v.video_description || v.title, thumbs: [v.cover_image_url], likes: v.like_count, comments: v.comment_count, views: v.view_count,
  });
}
// Bağlantının /video/<kimlik> kısmı: kullanıcı adı değişse de aynı kalır (ttRename SQL'de aynı kesimi yapar)
const ttVid = u => POST_URL.tiktok.test(u) && u.includes("/video/") ? u.slice(u.indexOf("/video/")) : null;
function ytPost(v) {
  const s = v.snippet || {}, th = s.thumbnails || {}, st = v.statistics || {};
  return toPost("youtube", {
    url: typeof v.id === "string" ? `https://www.youtube.com/watch?v=${v.id}` : "", date: typeof s.publishedAt === "string" ? s.publishedAt.slice(0, 10) : "",
    type: "video", caption: s.title, thumbs: [th.medium?.url, th.high?.url, th.default?.url],
    likes: st.likeCount, comments: st.commentCount, views: st.viewCount,
  });
}

// Her sağlayıcı: profile → {external_id, handle, followers, ...}; recent → [{views, likes, comments, post?}]
const API = {
  instagram: {
    async profile(token, f) {
      const me = await json(f, igUrl("me", { fields: "user_id,id,username,followers_count", access_token: token }));
      return { external_id: me.user_id ?? me.id, scoped_id: me.id, handle: me.username, followers: me.followers_count };
    },
    // Medya listesi (en yeni önce), en çok `pages` sayfa. Sonraki sayfa imleçle kendi adresimizden istenir (paging.next
    // adresi açılmaz). is_comment_enabled reddedilirse (400) liste onsuz istenir (sonraki sayfalar da); o zaman yorum
    // sayısı geldiği gibi kalır.
    media(token, f, pages, enough) {
      const base = "id,like_count,comments_count,permalink,timestamp,media_type,media_product_type,caption,media_url,thumbnail_url";
      let fields = `${base},is_comment_enabled`;
      const page = (list, after) => json(f, igUrl("me/media", { fields: list, limit: IG_PAGE, ...(after ? { after } : {}), access_token: token }));
      return paged(async after => {
        const b = await page(fields, after).catch(e => {
          if (after || fields === base || !(e instanceof ProviderError && e.code.startsWith("400:"))) throw e;
          fields = base;
          return page(fields, after);
        });
        const next = b.paging?.next && b.paging?.cursors?.after;
        return { items: b.data, next: typeof next === "string" && next ? next : null };
      }, pages, m => m.id, enough);
    },
    async recent(token, f) {
      const items = await API.instagram.media(token, f, IG_PAGES);
      // İzlenme, erişim ve gönderi kitlesi yalnızca gönderi insights'ında (son SAMPLE gönderi, igInsights); alınamayan
      // gönderi (eski, reklam vb.) ortalamaya girmez
      const ins = await igInsights(token, f, items.slice(0, SAMPLE));
      return items.map((m, i) => igItem(m, ins[i]));
    },
    // Daha eski gönderiler: liste baştan yürünür, aktarılmamış gönderiler `want` olunca durulur (insights yok)
    async older(token, f, prof, { known, want }) {
      const fresh = list => list.map(m => igItem(m).post).filter(x => x && !known.has(x.url));
      const items = await API.instagram.media(token, f, OLDER_PAGES, list => fresh(list).length >= want);
      const posts = fresh(items).slice(0, want);
      return { posts, more: posts.length > 0 && items.more };
    },
    // Kitle: takipçiler (follower_demographics) ve bu ay etkileşenler (engaged_audience_demographics), kırılım
    // başına bir çağrı (Instagram tek kırılım kabul eder, timeframe zorunlu). 100'den az takipçide ya da etkileşimde
    // Instagram boş döner; hata da boş sayılır. Ülke ve şehrin yalnız ilk 45 değeri gelir: payda cinsiyet toplamı.
    // yetki (synctik4, kimliksiz k parçası): kalıcı yetki hatası (190) boş sayılmaz, yukarı çıkar (kimlik isteği yokken token'ın düştüğünü
    // ilk o görür; yoksa bugünün kitlesi boşla ezilirdi)
    async audience(token, f, { yetki = false } = {}) {
      const get = (metric, breakdown) => json(f, igUrl("me/insights", {
        metric, period: "lifetime", timeframe: "this_month", metric_type: "total_value", breakdown, access_token: token,
      })).then(b => igBreakdown(b, breakdown), e => { if (yetki && yetkiHatasi("instagram", e)) throw e; return []; });
      const one = async metric => {
        const [age, gender, country, city] = await Promise.all(["age", "gender", "country", "city"].map(k => get(metric, k)));
        const total = sumOf(gender);
        return section({ age: shares(age, { order: AGES }), gender: shares(gender, { order: GENDERS }), country: shares(country, { total }), city: shares(city, { total }) });
      };
      const [followers, engaged] = await Promise.all([one("follower_demographics"), one("engaged_audience_demographics")]);
      return followers || engaged ? { followers, engaged } : null;
    },
    // synctik liste parçası: listenin k. dilimi (n gönderi, en yeni önce). Önceki (k − 1)·n gönderi yalnız kimlik alanıyla (küçük yanıt,
    // IG_PAGE'lik sayfalar, en çok PARCA_COST'taki kadar istek) atlanır, dilim oradan tam alanla istenir (is_comment_enabled reddinde onsuz,
    // media gibi). Sayfa istenenden az dönerse eksik kalan atlanmaz: dilim bir öncekiyle örtüşür (gönderi yazımı aynı bağlantıda tazeler),
    // boşluk kalmaz. Liste daha erken biterse boş. → { items, more, bas }: more = liste sürüyor ve tavana (IG_PAGES × IG_PAGE) gelinmedi;
    // bas (synctik5) = dilimin listedeki gerçek başı (atlanan gönderi sayısı; kısa sayfada (k − 1)·n'den küçük, örtüşme)
    async dilim(token, f, k, n) {
      const tavan = IG_PAGE * IG_PAGES;
      let after = null, atla = (k - 1) * n;
      for (let i = Math.ceil(atla / IG_PAGE); i > 0 && atla > 0; i--) {
        const b = await json(f, igUrl("me/media", { fields: "id", limit: Math.min(atla, IG_PAGE), ...(after ? { after } : {}), access_token: token }));
        const c = b.paging?.next && b.paging?.cursors?.after;
        if (typeof c !== "string" || !c) return { items: [], more: false };
        after = c; atla -= Array.isArray(b.data) ? b.data.length : 0;
      }
      const base = "id,like_count,comments_count,permalink,timestamp,media_type,media_product_type,caption,media_url,thumbnail_url";
      const page = list => json(f, igUrl("me/media", { fields: list, limit: Math.max(1, Math.min(n, tavan - (k - 1) * n)), ...(after ? { after } : {}), access_token: token }));
      const b = await page(`${base},is_comment_enabled`).catch(e => {
        if (!(e instanceof ProviderError && e.code.startsWith("400:"))) throw e;
        return page(base);
      });
      const next = b.paging?.next && b.paging?.cursors?.after;
      return { items: (Array.isArray(b.data) ? b.data : []).filter(Boolean), more: typeof next === "string" && !!next && k * n < tavan, bas: (k - 1) * n - atla };
    },
    // synctik ölçüm parçası: son SAMPLE gönderi yalnız ölçüm için gereken alanlarla (metin ve medya adresi yok: yanıt küçük) + insights
    // (igInsights, recent gibi) → igItem listesi (ortalama, gönderi kitlesi ve günün izlenme/erişimi). secim(m, i): insights'ı istenecek
    // gönderiler (verilmezse hepsi; ötekiler insights'sız igItem)
    async son(token, f, secim = null) {
      const base = "id,like_count,comments_count,permalink,timestamp,media_type,media_product_type";
      const page = list => json(f, igUrl("me/media", { fields: list, limit: SAMPLE, access_token: token }));
      const b = await page(`${base},is_comment_enabled`).catch(e => {
        if (!(e instanceof ProviderError && e.code.startsWith("400:"))) throw e;
        return page(base);
      });
      const items = (Array.isArray(b.data) ? b.data : []).filter(Boolean).slice(0, SAMPLE);
      const idx = items.map((m, i) => i).filter(i => !secim || secim(items[i], i));
      const alt = await igInsights(token, f, idx.map(i => items[i]));
      const ins = items.map(() => ({}));
      idx.forEach((i, j) => { ins[i] = alt[j]; });
      return items.map((m, i) => igItem(m, ins[i]));
    },
  },
  tiktok: {
    async profile(token, f) {
      const b = await json(f, `${TT}/user/info/?fields=open_id,username,display_name,follower_count`, bearer(token));
      const u = b.data?.user || {};
      return { external_id: u.open_id, handle: u.username || u.display_name, followers: u.follower_count };
    },
    // Video listesi (en yeni önce). İmleç milisaniye cinsinden zaman: verilirse ondan önce yayımlanan videolar gelir.
    list(token, f, pages, enough, start = null) {
      const fields = "id,create_time,share_url,cover_image_url,title,video_description,view_count,like_count,comment_count";
      return paged(async next => {
        const cursor = next ?? start;
        const b = await json(f, `${TT}/video/list/?fields=${fields}`, {
          method: "POST", headers: { ...bearer(token).headers, "content-type": "application/json" },
          body: JSON.stringify(cursor === null ? { max_count: TT_PAGE } : { max_count: TT_PAGE, cursor }),
        });
        return { items: b.data?.videos, next: b.data?.has_more && Number.isFinite(b.data?.cursor) ? b.data.cursor : null };
      }, pages, v => v.id, enough);
    },
    async recent(token, f) {
      const vs = await API.tiktok.list(token, f, TT_PAGES);
      return vs.map(v => ({ views: v.view_count, likes: v.like_count, comments: v.comment_count, post: ttPost(v) }));
    },
    // Daha eski gönderiler: bu hesaptan aktarılmış en eski gönderinin gün sonundan geriye (o günün aktarılmışları elenir;
    // kullanıcı adı değiştiyse bağlantıları da değişmiştir, bu yüzden video kimliğiyle de elenir). Aynı bağlantıyla elle
    // girilmiş video (adopt) elenmez, sahiplenilir (videosu aktarılmış başka bir satırda değilse); başka bağlantıyla elle
    // girilmiş video eskisi gibi kimliğiyle elenir
    async older(token, f, prof, { known, adopt, want, oldest }) {
      const vid = s => new Set([...s].map(ttVid).filter(Boolean)), vids = vid(known), hand = vid(adopt);
      const fresh = list => list.map(ttPost).filter(x => x && !known.has(x.url) && !vids.has(ttVid(x.url))
        && (adopt.has(x.url) || !hand.has(ttVid(x.url))));
      const vs = await API.tiktok.list(token, f, OLDER_PAGES, list => fresh(list).length >= want, oldest ? Date.parse(oldest) + 864e5 : null);
      const posts = fresh(vs).slice(0, want);
      return { posts, more: posts.length > 0 && vs.more };
    },
    // synctik liste parçası: k. sayfa (TT_PAGE video). Önceki sayfalar yalnız kimlik ve zaman alanıyla yürünür (imleç), sayfa tam alanla.
    // → { items, more }: more = has_more ve tavana (TT_PAGES) gelinmedi
    async dilim(token, f, k) {
      const ist = (fields, cursor) => json(f, `${TT}/video/list/?fields=${fields}`, {
        method: "POST", headers: { ...bearer(token).headers, "content-type": "application/json" },
        body: JSON.stringify(cursor === null ? { max_count: TT_PAGE } : { max_count: TT_PAGE, cursor }),
      });
      let cursor = null;
      for (let i = 1; i < k; i++) {
        const b = await ist("id,create_time", cursor);
        if (!b.data?.has_more || !Number.isFinite(b.data?.cursor)) return { items: [], more: false };
        cursor = b.data.cursor;
      }
      const b = await ist("id,create_time,share_url,cover_image_url,title,video_description,view_count,like_count,comment_count", cursor);
      const items = (Array.isArray(b.data?.videos) ? b.data.videos : []).filter(Boolean);
      return { items, more: !!b.data?.has_more && Number.isFinite(b.data?.cursor) && k < TT_PAGES };
    },
    // synctik ölçüm parçası: son SAMPLE video yalnız sayılarla → [{ views, likes, comments }]
    async son(token, f) {
      const b = await json(f, `${TT}/video/list/?fields=id,view_count,like_count,comment_count`, {
        method: "POST", headers: { ...bearer(token).headers, "content-type": "application/json" }, body: JSON.stringify({ max_count: SAMPLE }),
      });
      return (Array.isArray(b.data?.videos) ? b.data.videos : []).filter(Boolean).slice(0, SAMPLE)
        .map(v => ({ views: v.view_count, likes: v.like_count, comments: v.comment_count }));
    },
  },
  youtube: {
    async profile(token, f) {
      const b = await json(f, `${YT}/channels?part=snippet,statistics,contentDetails&mine=true`, bearer(token));
      const ch = b.items?.[0];
      if (!ch) throw new ProviderError("no_channel");
      const st = ch.statistics || {};
      return {
        external_id: ch.id, handle: ch.snippet?.customUrl || ch.snippet?.title,
        followers: st.hiddenSubscriberCount ? null : st.subscriberCount, uploads: ch.contentDetails?.relatedPlaylists?.uploads,
        since: typeof ch.snippet?.publishedAt === "string" ? ch.snippet.publishedAt.slice(0, 10) : null,
      };
    },
    // Yükleme listesindeki video kimlikleri (en yeni önce). Videosu olmayan kanalda liste 404 dönebilir: boş. fields
    // yalnız kullanılan alanları ister (yanıt küçük kalır; alan adları YouTube şemasında olmalı, yoksa istek 400 döner).
    async uploads(token, f, prof, pages, enough) {
      if (!prof.uploads) return [];
      const pf = encodeURIComponent("nextPageToken,items/contentDetails/videoId");
      return paged(async pageToken => {
        const b = await json(f, `${YT}/playlistItems?part=contentDetails&maxResults=${YT_PAGE}&fields=${pf}&playlistId=${encodeURIComponent(prof.uploads)}`
          + (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""), bearer(token));
        const next = b.nextPageToken;
        return {
          items: (Array.isArray(b.items) ? b.items : []).map(i => i?.contentDetails?.videoId).filter(v => typeof v === "string" && v),
          next: typeof next === "string" && next ? next : null,
        };
      }, pages, v => v, enough).catch(() => []);
    },
    async recent(token, f, prof) {
      return API.youtube.videos(token, f, await API.youtube.uploads(token, f, prof, YT_PAGES));
    },
    // Daha eski gönderiler: yükleme listesi baştan yürünür, aktarılmamış `want` video olunca durulur
    async older(token, f, prof, { known, want }) {
      const fresh = list => list.filter(id => !known.has(`https://www.youtube.com/watch?v=${id}`));
      const ids = await API.youtube.uploads(token, f, prof, OLDER_PAGES, list => fresh(list).length >= want);
      const posts = (await API.youtube.videos(token, f, fresh(ids).slice(0, want))).map(x => x.post).filter(Boolean);
      return { posts, more: posts.length > 0 && !!ids.more };
    },
    // synctik liste parçası: yükleme listesinin kimlikleri (küçük yanıt; dilime yetecek kadar sayfa, en çok YT_PAGES) ve k. dilimin
    // (n video) ayrıntısı (videos). → { items, more }: more = listede sonrası var ve tavana (YT_PAGES × YT_PAGE) gelinmedi
    async dilim(token, f, prof, k, n) {
      const ids = await API.youtube.uploads(token, f, prof, Math.min(YT_PAGES, Math.ceil((k * n) / YT_PAGE)));
      const dilim = ids.slice((k - 1) * n, k * n);
      return { items: await API.youtube.videos(token, f, dilim), more: dilim.length > 0 && (k * n < ids.length || !!ids.more) && k * n < YT_PAGE * YT_PAGES };
    },
    // synctik ölçüm parçası: son SAMPLE videonun yalnız sayıları (özel ve izlenemeyen video da ortalamaya girer, recent gibi) →
    // [{ views, likes, comments }]. Kimlik listesi alınamazsa boş; video listesi hatası yukarı çıkar
    async son(token, f, prof) {
      if (!prof.uploads) return [];
      const pf = encodeURIComponent("items/contentDetails/videoId");
      const ids = await json(f, `${YT}/playlistItems?part=contentDetails&maxResults=${SAMPLE}&fields=${pf}&playlistId=${encodeURIComponent(prof.uploads)}`, bearer(token))
        .then(b => (Array.isArray(b.items) ? b.items : []).map(i => i?.contentDetails?.videoId).filter(v => typeof v === "string" && v).slice(0, SAMPLE), () => []);
      if (!ids.length) return [];
      const vf = encodeURIComponent("items(id,statistics(viewCount,likeCount,commentCount))");
      const b = await json(f, `${YT}/videos?part=statistics&fields=${vf}&id=${ids.map(encodeURIComponent).join(",")}`, bearer(token));
      const by = new Map((Array.isArray(b.items) ? b.items : []).filter(v => v && typeof v.id === "string").map(v => [v.id, v.statistics || {}]));
      return ids.filter(id => by.has(id)).map(id => { const st = by.get(id); return { views: st.viewCount, likes: st.likeCount, comments: st.commentCount }; });
    },
    async videos(token, f, ids) {
      if (!ids.length) return [];
      // Videolar 50'şer (videos.list sınırı); ilk parçanın hatası yukarı çıkar, sonrakiler gelmezse eksik kalır
      const vf = encodeURIComponent("items(id,snippet(publishedAt,title,thumbnails),statistics(viewCount,likeCount,commentCount),status(privacyStatus,uploadStatus))");
      const parts = await Promise.all(Array.from({ length: Math.ceil(ids.length / YT_PAGE) }, (_, k) => {
        const q = json(f, `${YT}/videos?part=snippet,statistics,status&fields=${vf}&id=${ids.slice(k * YT_PAGE, (k + 1) * YT_PAGE).map(encodeURIComponent).join(",")}`, bearer(token));
        return k ? q.catch(() => ({ items: [] })) : q;
      }));
      const by = new Map(parts.flatMap(b => Array.isArray(b.items) ? b.items : []).filter(v => v && typeof v.id === "string").map(v => [v.id, v]));
      // Yükleme listesi sırasıyla (en yeni önce). Özel video ve izlenemeyen video (reddedilmiş, yüklemesi başarısız,
      // silinmiş) ortalamaya girer ama gönderi olarak aktarılmaz (TikTok da yalnız herkese açık videoları döner)
      return ids.map(id => by.get(id)).filter(Boolean).map(v => {
        const s = v.statistics || {};
        const hidden = v.status?.privacyStatus === "private" || ["rejected", "failed", "deleted"].includes(v.status?.uploadStatus);
        const post = hidden ? null : ytPost(v), unlisted = v.status?.privacyStatus === "unlisted";
        if (post) post.audience = { unlisted }; // liste dışı videonun yaş/cinsiyet raporu alınmaz
        return { id: v.id, views: s.viewCount, likes: s.likeCount, comments: s.commentCount, post, unlisted };
      });
    },
    // Kitle (dünden geriye 90 gün): izleyici kırılımı (ytViewers), trafik kaynağı ve cihaz (sources). Şehir raporu okunur
    // ad vermez, alınmaz. Rapor alınamazsa {reason} (ytReport). Küçük kanalda 90 günün yaş ve cinsiyeti YouTube'un gizlilik
    // eşiğinin altında kalıp boş gelir: o zaman kanalın açıldığı günden (yoksa en eski videodan) düne bakılır, gelirse
    // {viewers, range: "all"}. Yine boşsa {reason: "few", views}: aynı aralığın toplam izlenmesi (0 ise YouTube Analytics
    // bu kanalda henüz izlenme görmüyor, 0'dan büyükse kırılım eşiğin altında; alınamazsa null); panel nedeni yazar.
    // Gönderi başına kitle (post.audience, D1'de kalır): kanalın en çok izlenen YT_TOP videosunun izlenme özeti (watch) ve
    // abonelerden gelen izlenmesi (sub_views) her senkronda; trafik, cihaz ve yaş/cinsiyet/ülke (ytVideo) en yeni 2 video
    // ve sırayla eskilerde, en çok YT_VIDEO_CALLS çağrı.
    // videolar (synctik): false ise video raporları alınmaz (YouTube ölçümünün v1/v2 parçaları, videoKitle)
    async audience(token, f, prof, items = [], { videolar = true } = {}) {
      const at = day(0), endDate = day(1), from = day(91);
      // Rapor alınamazsa ve gelen de boşsa alınamayanın {reason}'ı; biri alınamazsa gelenle sürer (partial): kanal
      // yarım kırılımı gösterir
      const viewers = async q => {
        const [demo, geo] = await Promise.all([
          ytReport(f, token, { ids: "channel==MINE", endDate, ...q, dimensions: "ageGroup,gender", metrics: "viewerPercentage" }),
          ytReport(f, token, { ids: "channel==MINE", endDate, ...q, dimensions: "country", metrics: "views" }),
        ]);
        const v = ytViewers(demo.rows || [], geo.rows || []), bad = demo.reason ? demo : geo.reason ? geo : null;
        return bad && !v ? bad : { viewers: v, partial: !!bad };
      };
      let ch = await viewers({ startDate: from }), range = null;
      if (ch.reason) {
        console.log("yt audience", ch.reason, ch.status);
        return { reason: ch.reason };
      }
      const first = prof?.since || items.map(x => x.post?.date).filter(Boolean).sort()[0];
      const start = first && first < from ? first : from;
      const ch90 = dimensions => ytReport(f, token, { ids: "channel==MINE", startDate: from, endDate, dimensions, metrics: "views", sort: "-views" });
      const top = q => ytReport(f, token, { ids: "channel==MINE", startDate: prev(start), endDate, dimensions: "video", sort: "-views", maxResults: YT_TOP, ...q });
      const [all, best, subs, traffic, device] = await Promise.all([
        !(ch.viewers?.age || ch.viewers?.gender) && start < from ? viewers({ startDate: start }) : null,
        top({ metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained" }),
        top({ metrics: "views", filters: "subscribedStatus==SUBSCRIBED" }),
        ch90("insightTrafficSourceType"), ch90("deviceType"),
      ]);
      if (all?.viewers && (all.viewers.age || all.viewers.gender || !ch.viewers)) [ch, range] = [all, "all"];
      // İzlenme özeti: raporda olmayan video 0 izlenmeli sayılır, yalnız rapor tam geldiyse (YT_TOP'tan az satır)
      const vids = items.filter(x => typeof x.id === "string" && x.post), newDay = day(YT_NEW_DAYS);
      const rows = new Map((best.rows || []).map(r => [r.video, r])), subv = new Map((subs.rows || []).map(r => [r.video, whole(r.views)]));
      const allBest = best.rows && best.rows.length < YT_TOP, allSubs = subs.rows && subs.rows.length < YT_TOP;
      for (const x of vids) {
        const r = rows.get(x.id);
        if (!r && !(allBest && x.post.date <= newDay)) continue;
        const w = ytWatch(r || {}, at, prev(x.post.date), endDate);
        if (subv.has(x.id) || allSubs) w.sub_views = subv.get(x.id) ?? 0;
        x.post.audience = { ...(x.post.audience || {}), watch: w };
      }
      const few = !ch.viewers;
      if (videolar) await ytVideolar(f, token, ytSecim(vids, few, newDay), few, endDate, at);
      const sources = ytSources(top12(traffic, "insightTrafficSourceType"), top12(device, "deviceType"), at, from, endDate);
      const src = sources ? { sources } : {};
      if (ch.viewers) return { viewers: ch.viewers, ...(range ? { range } : {}), ...src };
      const tot = await ytReport(f, token, { ids: "channel==MINE", startDate: start, endDate, metrics: "views" });
      return { reason: "few", views: tot.rows ? num(tot.rows[0]?.views) ?? 0 : null, ...src };
    },
    // synctik v1/v2: video raporları (kanal ölçümünden sonra, ayrı parça). items: D1'deki videolar (post.date, izlenme özetinin views'i);
    // seçim audience'takiyle aynı (ytSecim), yari 1 ilk YT_VIDEO_YARIM çağrı, 2 kalanı. → { secilen: [{ post, kitle }], more: ikinci
    // yarıda video var }
    async videoKitle(token, f, items, { few = false, yari = 1 } = {}) {
      const at = day(0), endDate = day(1), newDay = day(YT_NEW_DAYS);
      const pick = ytSecim(items.filter(x => typeof x.id === "string" && x.post), few, newDay);
      let n = 0;
      const ilk = pick.filter(x => (n += x.unlisted || few ? 2 : 4) <= YT_VIDEO_YARIM), ikinci = pick.slice(ilk.length);
      const secilen = yari === 1 ? ilk : ikinci;
      await ytVideolar(f, token, secilen, few, endDate, at);
      return { secilen: secilen.map(x => ({ post: x.post, kitle: x.kitle })), more: yari === 1 && ikinci.length > 0 };
    },
  },
  // Kimlik /v2/me (r_basicprofile): id uygulamaya özel kalıcı kimlik, ad + soyad görünen ad. Gönderi listesi yok;
  // stats: takipçi (memberFollowersCount) ve tüm gönderilerin toplamları (memberCreatorPostAnalytics, aggregation
  // TOTAL, tarih aralığı yok). Takipçi hatası yukarı çıkar; toplamlar tür başına ayrı istek, gelmeyen tür null,
  // hiçbiri gelmezse ilkinin hatası yukarı çıkar.
  linkedin: {
    async profile(token, f) {
      const u = await json(f, `${LI}/v2/me`, bearer(token));
      return { external_id: u.id, handle: [u.localizedFirstName, u.localizedLastName].filter(v => typeof v === "string").join(" "), followers: null };
    },
    // synctik3 grup (gönderiler açıkken LinkedIn o/ob parçaları): yalnız o grubun toplamları (liToplamGrup); takipçi ve "hiçbiri gelmezse
    // hata" yalnız ilk grupta (grup verilmezse eskisi gibi hepsi). Sonraki grupta gelmeyen tür null (tek istekteki gibi)
    async stats(token, f, grup = null) {
      const list = grup == null ? LI_TOTALS : liToplamGrup(grup);
      const total = type => json(f, `${LI}/rest/memberCreatorPostAnalytics?${qs({ q: "me", queryType: type, aggregation: "TOTAL" })}`, liRest(token))
        .then(b => ({ v: whole(b.elements?.[0]?.count) }), err => ({ err }));
      const [fol, ...tot] = await Promise.all([
        grup ? null : json(f, `${LI}/rest/memberFollowersCount?q=me`, liRest(token)),
        ...list.map(([, type]) => total(type)),
      ]);
      if (!grup && tot.every(x => x.err)) throw tot[0].err;
      // synctik4: sonraki grupta (ob, kimliksiz) bütün türler kalıcı yetki hatasıyla düştüyse (401) hata yukarı çıkar: toplamlar null'la ezilmez
      if (grup && tot.every(x => x.err && yetkiHatasi("linkedin", x.err))) throw tot[0].err;
      return {
        ...(grup ? {} : { followers: fol.elements?.[0]?.memberFollowersCount }),
        totals: Object.fromEntries(list.map(([k], i) => [k, tot[i].err ? null : tot[i].v])),
      };
    },
    // Elle eklenen gönderiler [{id, url}] → bulunanların ölçümü [{id, views, reach, likes, comments}] (aggregation TOTAL,
    // tarih aralığı yok: gönderinin tüm ömrü). Etkinlik kimliği (urn:li:activity) share, olmazsa ugcPost olarak denenir;
    // ikisi de hata verirse ya da hiçbir tür gelmezse gönderi atlanır. Hata yukarı çıkmaz (toplamlar zaten yazılır).
    async postStats(token, f, posts) {
      const q = (ent, type) => json(f, `${LI}/rest/memberCreatorPostAnalytics?q=entity&entity=${ent}&queryType=${type}&aggregation=TOTAL`, liRest(token))
        .then(b => whole(b.elements?.[0]?.count));
      const one = async p => {
        const ref = liPostRef(p.url);
        if (!ref) return null;
        let ent = null, first = null;
        for (const kind of ref.kind === "activity" ? ["share", "ugcPost"] : [ref.kind]) {
          const e = `(${kind === "share" ? "share" : "ugc"}:${encodeURIComponent(`urn:li:${kind}:${ref.id}`)})`;
          try { first = await q(e, LI_POST_METS[0][1]); ent = e; break; } catch { /* sonraki tür */ }
        }
        if (!ent) return null;
        const vals = [first, ...await Promise.all(LI_POST_METS.slice(1).map(([, type]) => q(ent, type).catch(() => null)))];
        return vals.every(v => v == null) ? null : { id: p.id, ...Object.fromEntries(LI_POST_METS.map(([k], i) => [k, vals[i] ?? null])) };
      };
      return (await Promise.all(posts.map(p => one(p).catch(() => null)))).filter(Boolean);
    },
    // Yönetici olunan şirket sayfaları (r_organization_social + rw_organization_admin): ilk LI_ORGS sayfanın adı,
    // takipçisi ve en yeni LI_ORG_POSTS yayımlanmış gönderisi (taslak, silinmiş ve akışta görünmeyen reklam gönderisi
    // hariç) ömür boyu organik istatistikle. → {orgs: [{id, name, vanity, followers, posts}], posts: [toPost], err?}.
    // Yetki listesi alınamazsa (eski bağda kapsam yok: 403) hata yukarı çıkar; sayfa başına hata o sayfayı atlar,
    // istatistiği alınamayan gönderi bu senkronda aktarılmaz.
    // sira (synctik, LinkedIn s1/s2 parçaları): yalnız o sıradaki sayfa; sayfanın hatası atılmaz, { err } döner (öteki parça sürer).
    // Dönüşte n: yönetilen sayfa sayısı (en çok LI_ORGS)
    // dilim (synctik2, sira ile): gönderi listesinin yalnız o sıradaki LI_DILIM'lik dilimi (start = dilim × LI_DILIM, count = LI_DILIM);
    // ayıklama ve istatistik tek istekteki gibi, dilim başına (iki dilimin birleşimi count = LI_ORG_POSTS'luk tek listeyle aynı gönderiler).
    // İlk dilim sayfanın adını ve takipçisini de alır; sonraki dilim yalnız gönderileri (org: { id, posts }, ad ve takipçi isteği yok).
    // Dönüşte dolu: dilim tam geldi (ham öğe sayısı LI_DILIM ya da yanıtta sonraki sayfa; sonraki dilimde gönderi olabilir)
    // synctik3: sira kipinde (gönderi dilimleri s/sb/s2/s2b) ad ve takipçi hiç istenmez (sayfa künyesi ayrı parçada, kunye); her dilim
    // org: { id, posts }; sayfanın hatasında { err, id } (fetchParca ilk dilimde sayfayı kitleden düşürür)
    async orgs(token, f, { sira = null, dilim = null } = {}) {
      const hepsi = await liSayfalar(token, f);
      const ids = sira == null ? hepsi : hepsi.slice(sira, sira + 1), n = hepsi.length;
      if (!ids.length) return { orgs: [], posts: [], n };
      const ek = sira != null;
      const names = ek ? {} : await json(f, `${LI}/rest/organizations?ids=List(${ids.join(",")})`, liRest(token)).then(b => b.results || {}, () => ({}));
      const finder = { headers: { ...liRest(token).headers, "x-restli-method": "FINDER" } };
      const sayfa = sira != null && dilim != null ? `count=${LI_DILIM}&start=${dilim * LI_DILIM}` : `count=${LI_ORG_POSTS}`;
      let dolu = false;
      const one = async id => {
        const urn = encodeURIComponent(`urn:li:organization:${id}`);
        const [list, net] = await Promise.all([
          json(f, `${LI}/rest/posts?author=${urn}&q=author&${sayfa}&sortBy=CREATED`, finder),
          ek ? null : json(f, `${LI}/rest/networkSizes/${urn}?edgeType=COMPANY_FOLLOWED_BY_MEMBER`, liRest(token)).catch(() => null),
        ]);
        // synctik2 inceleme 3: LinkedIn listeyi süzüp (gizli/silinmiş) istenenden az öğe döndürse de sonraki konumlarda gönderi olabilir:
        // ham öğe sayısı dilim kadarsa ya da yanıt sonraki sayfayı söylüyorsa (paging.links rel next, paging.total) dilim tam sayılır.
        // Yanlış "tam" yalnız boş bir sonraki dilim demek (en çok LI_DILIM_SAYI)
        const pg = list.paging || {};
        dolu = (list.elements || []).length >= LI_DILIM || (Array.isArray(pg.links) && pg.links.some(l => l?.rel === "next"))
          || (Number.isFinite(pg.total) && pg.total > ((dilim || 0) + 1) * LI_DILIM);
        const items = (list.elements || []).filter(x => typeof x?.id === "string" && /^urn:li:(share|ugcPost):\d{10,22}$/.test(x.id)
          && x.lifecycleState === "PUBLISHED" && x.distribution?.feedDistribution !== "NONE").slice(0, LI_ORG_POSTS);
        const stats = new Map();
        const chunks = [];
        for (const kind of ["share", "ugcPost"]) {
          const of = items.filter(x => x.id.startsWith(`urn:li:${kind}:`)).map(x => x.id);
          for (let i = 0; i < of.length; i += LI_STAT_CHUNK) chunks.push([kind, of.slice(i, i + LI_STAT_CHUNK)]);
        }
        await Promise.all(chunks.map(([kind, list]) => json(f, `${LI}/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${urn}&${kind === "share" ? "shares" : "ugcPosts"}=List(${list.map(encodeURIComponent).join(",")})`, liRest(token))
          .then(b => {
            // Yanıtta olmayan gönderi (henüz etkileşim yok) sıfır sayılır
            for (const u of list) stats.set(u, {});
            for (const e of b.elements || []) { const u = e.share || e.ugcPost; if (stats.has(u)) stats.set(u, e.totalShareStatistics || {}); }
          }, () => { /* bu parçanın gönderileri bu senkronda aktarılmaz */ })));
        const posts = items.filter(x => stats.has(x.id)).map(x => liOrgPost(x, stats.get(x.id))).filter(Boolean);
        return { org: ek ? { id, posts: posts.length } : liKunye(id, names[id], net, posts.length), posts };
      };
      const got = await Promise.all(ids.map(id => one(id).catch(err => ({ err }))));
      const ok = got.filter(x => !x.err);
      if (!ok.length && sira != null) return { orgs: [], posts: [], n, id: ids[0], err: got[0].err instanceof ProviderError ? got[0].err.code : "error" };
      if (!ok.length) throw got[0].err;
      // synctik3: tarih "YYYY-AA-GG" (ya da boş): kod noktası karşılaştırması localeCompare'la aynı sırayı verir; localeCompare soğuk yalıtımda
      // ilk çağrıda ICU sıralayıcısını kurar (yerel ölçümde ≈ 0,7 ms, 30 gönderili s2 parçası; PR.md)
      return { orgs: ok.map(x => x.org), posts: ok.flatMap(x => x.posts).sort((a, b) => (a.date < b.date) - (a.date > b.date)), n, dolu };
    },
    // synctik3 şirket sayfası künyesi (gönderiler açıkken LinkedIn sk parçası): yetki listesindeki ilk LI_ORGS sayfanın adı ve takipçisi,
    // gönderi sayısı 0 (gönderi dilimleri ekler). fetchMetrics'teki sayfa nesnesiyle aynı alanlar (liKunye). Yetki listesi alınamazsa hata
    // yukarı çıkar; ad ya da takipçi alınamazsa o alan boş (tek listedeki gibi). → { orgs, n }
    async kunye(token, f) {
      const ids = await liSayfalar(token, f);
      if (!ids.length) return { orgs: [], n: 0 };
      const [names, ...nets] = await Promise.all([
        json(f, `${LI}/rest/organizations?ids=List(${ids.join(",")})`, liRest(token)).then(b => b.results || {}, () => ({})),
        ...ids.map(id => json(f, `${LI}/rest/networkSizes/${encodeURIComponent(`urn:li:organization:${id}`)}?edgeType=COMPANY_FOLLOWED_BY_MEMBER`, liRest(token)).catch(() => null)),
      ]);
      return { orgs: ids.map((id, i) => liKunye(id, names[id], nets[i], 0)), n: ids.length };
    },
  },
};

// Yönetici olunan şirket sayfaları (yetki listesi, ilk LI_ORGS; tekrarsız). Alınamazsa hata yukarı çıkar
async function liSayfalar(token, f) {
  const acl = await json(f, `${LI}/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&count=10`, liRest(token));
  return [...new Set((acl.elements || []).map(e => String(e.organization || e.organizationTarget || "").match(/^urn:li:organization:(\d{1,20})$/)?.[1]).filter(Boolean))].slice(0, LI_ORGS);
}
// Kitledeki şirket sayfası: { id, name, vanity, followers, posts } (n: organizations yanıtındaki sayfa, net: networkSizes yanıtı)
const liKunye = (id, n = {}, net = null, posts = 0) => ({
  id, name: cleanHandle(n?.localizedName), vanity: typeof n?.vanityName === "string" && /^[\w-]{1,100}$/.test(n.vanityName) ? n.vanityName : null,
  followers: whole(net?.firstDegreeSize), posts,
});

// Şirket sayfası gönderisi → toPost. Tür: video → video, çoklu görsel ya da belge → carousel, diğerleri photo.
// Ölçüm: izlenme = gösterim, erişim = tekil gösterim; tarih yayımlanma (yoksa oluşturulma) günü (UTC).
function liOrgPost(x, s) {
  const at = Number.isFinite(x.publishedAt) ? x.publishedAt : x.createdAt;
  const c = x.content || {}, media = typeof c.media?.id === "string" ? c.media.id : "";
  return toPost("linkedin", {
    url: `https://www.linkedin.com/feed/update/${x.id}/`, date: Number.isFinite(at) ? new Date(at).toISOString().slice(0, 10) : "",
    type: media.startsWith("urn:li:video:") ? "video" : c.multiImage || media.startsWith("urn:li:document:") ? "carousel" : "photo",
    caption: x.commentary, thumbs: [],
    likes: s.likeCount ?? 0, comments: s.commentCount ?? 0, views: s.impressionCount ?? 0, reach: s.uniqueImpressionsCount ?? 0,
  });
}

// LinkedIn gönderi bağlantısındaki kimlik: urn:li:(activity|share|ugcPost):<rakam> (feed/update, embed) ya da
// /posts/<ad>_<başlık>-(activity|share|ugcPost)-<rakam>-<kod>. Bulunamazsa null.
export function liPostRef(u) {
  let x, path;
  try { x = new URL(u); path = decodeURIComponent(x.pathname); } catch { return null; }
  if (x.protocol !== "https:" || !/(^|\.)linkedin\.com$/i.test(x.hostname)) return null;
  const m = path.match(/(?:urn:li:|[-_/])(activity|share|ugcPost)[:-](\d{10,22})(?!\d)/);
  return m ? { kind: m[1], id: m[2] } : null;
}

// Görünen ad: kontrol, satır/paragraf ayırıcı ve biçim karakterleri silinir (ZWNJ/ZWJ kalır, emoji bozulmasın),
// en çok 60 kod noktası; boşsa null.
// synctik: yazdırılabilir ASCII adda (en sık durum) Unicode sınıflı düzenli ifade hiç kurulmaz (soğuk yalıtımda derlemesi CPU); sonuç
// aynı: bu aralıkta silinecek karakter yok, kod noktası = karakter
// Hızlı yol: yazdırılabilir ASCII + Latin-1 ekinin harf/simgeleri (U+00A0–U+00AC, U+00AE–U+00FF; U+00AD yumuşak tire Cf, U+0080–U+009F Cc
// hariç) + Latin Genişletilmiş-A/B (U+0100–U+024F; Türkçe ğ, ı, ş, İ dahil). Bu aralıkta Cc/Cf/Zl/Zp yok ve hepsi BMP: yavaş yolla birebir
// aynı sonuç (kod birimi = kod noktası). synctik2: yavaş yolun Unicode özellik sınıfları soğuk yalıtımda ilk kullanımda ≈ 0,27 ms derleniyordu
// (LinkedIn'de her parçanın kimlik isteğindeki ad Türkçe karakterli; ölçüm PR.md)
const ASCII_AD = /^[\x20-\x7e\u00a0-\u00ac\u00ae-\u024f]*$/;
export const cleanHandle = v => typeof v === "string" && ASCII_AD.test(v) ? v.trim().slice(0, 60).trim() || null : [...(typeof v === "string" ? v : "").replace(/[\p{Cc}\p{Zl}\p{Zp}]|(?![\u200c\u200d])\p{Cf}/gu, "").trim()]
  .slice(0, 60).join("").trim() || null;
// Platform kimliği: yalnız metin ya da sayı, boş değil, en çok 128 karakter; değilse "no_id".
const extId = v => {
  const id = typeof v === "string" || (typeof v === "number" && Number.isFinite(v)) ? String(v).trim() : "";
  if (!id || id.length > 128) throw new ProviderError("no_id");
  return id;
};
// Uygulamaya özel kimlik (scoped_id, 0011): yalnız sağlayıcı veriyorsa döner (Instagram), geçersizse null; diğer
// platformların çıktısı değişmez. Meta geri çağrısında (metaCallback) eşleştirme için.
const scoped = pr => pr.scoped_id === undefined ? {} : { scoped_id: (() => { try { return extId(pr.scoped_id); } catch { return null; } })() };

export async function fetchProfile(p, token, f = fetch) {
  const pr = await API[p].profile(token, f);
  return { external_id: extId(pr.external_id), ...scoped(pr), handle: cleanHandle(pr.handle), followers: num(pr.followers) };
}

// Takipçi + son SAMPLE gönderinin ortalama izlenme, beğeni ve yorumu; posts: aktarılacak gönderiler (en yeni önce),
// posts_recent: bunlardan kaçı son SAMPLE gönderiden (posts'un ilk posts_recent kadarı); audience: kitle dağılımı
// (Instagram ve YouTube), alınamazsa null (YouTube'da nedeniyle {reason}); ölçümü bozmaz. Instagram ve YouTube
// gönderileri audience taşır (gönderi başına kitle: izlenme özeti, kaynaklar, kırılım, Instagram insights'ı).
// LinkedIn'de kişisel gönderi listesi ve ortalama yok (r_member_social kısıtlı); totals: tüm gönderilerin toplamları
// (LI_TOTALS anahtarları); posts: yönetici olunan şirket sayfalarının gönderileri (API.linkedin.orgs), audience:
// {orgs: [{id, name, vanity, followers, posts}]} ya da alınamadıysa {orgs_err};
// liPosts ([{id, url}], elle eklenen gönderiler) verilirse li_posts: bulunanların ölçümü, li_tried: denenenlerin kimliği.
export async function fetchMetrics(p, token, f = fetch, { liPosts = [] } = {}) {
  if (!SYNCED.includes(p)) throw new ProviderError("no_api");
  const pr = await API[p].profile(token, f);
  if (API[p].stats) {
    const st = await API[p].stats(token, f);
    const tried = liPosts.filter(x => liPostRef(x.url));
    // Şirket sayfaları ayrı: alınamazsa (eski bağda kapsam yok) kişisel ölçüm yine yazılır, kitlede orgs_err kalır
    const org = API[p].orgs ? await API[p].orgs(token, f).catch(e => ({ err: e instanceof ProviderError ? e.code : "error" })) : null;
    const orgPosts = org?.posts || [];
    return {
      external_id: extId(pr.external_id), handle: cleanHandle(pr.handle), followers: num(st.followers),
      avg_views: null, avg_likes: null, avg_comments: null, posts_sampled: 0, posts: orgPosts, posts_recent: Math.min(orgPosts.length, SAMPLE),
      totals: st.totals, audience: org ? (org.err ? { orgs_err: org.err } : { orgs: org.orgs }) : null,
      ...(tried.length ? { li_tried: tried.map(x => x.id), li_posts: await API[p].postStats(token, f, tried) } : {}),
    };
  }
  const all = await API[p].recent(token, f, pr), last = all.slice(0, SAMPLE);
  const audience = API[p].audience ? await API[p].audience(token, f, pr, all).catch(() => null) : null;
  return {
    external_id: extId(pr.external_id), ...scoped(pr), handle: cleanHandle(pr.handle), followers: num(pr.followers),
    avg_views: avg(last.map(x => x.views)), avg_likes: avg(last.map(x => x.likes)), avg_comments: avg(last.map(x => x.comments)),
    posts_sampled: last.length, posts: all.map(x => x.post).filter(Boolean), posts_recent: last.filter(x => x.post).length, audience,
  };
}

// ---- synctik: senkronun parçaları (syncDue tik başına bir parça) ----
// Neden (synctik ölçümü, PR.md): */5 senkron tiki bir Instagram hesabında yerelde ≈ 12,4 ms (canlıda ≈ 20 ms; sınır 10). Maliyetin çoğu
// hesap başına sabit (tik çerçevesi, kira, token çözme, ilk dış istek, gözlem satırı); gönderiye göre büyüyen kısım liste yanıtının
// ayrıştırılması, gönderi dönüşümü ve gönderi yazımı (32 gönderide ≈ 2,8 ms; 200 gönderide hepsi tek çağrıda olurdu); her ek dış istek
// ≈ 0,2–0,3 ms. Bu yüzden parça hem gönderi sayısını hem istek sayısını sınırlar (en kötü parça ≈ 20 istek). Parçalar:
//   liste k (Instagram, TikTok, YouTube; POSTS_ENABLED "1"): profil + listenin k. dilimi (PARCA_N gönderi) → posts/post_snaps (postWrites;
//            TikTok'ta ad değişikliği). Ortalama, insights, kitle ve ölçüm yazılmaz; hesabın hiç ölçümü yoksa l1 profilin takipçisiyle geçici
//            bir ölçüm satırı yazar (yeni bağlanan hesapta panel turun sonunu beklemez; ölçüm parçası o günün satırının yerine geçer).
//            Liste sürüyorsa sıradaki dilim, bitince ölçüm.
//   ölçüm   : profil + son SAMPLE gönderi (yalnız sayılar) + kitle → metric_snapshots → kira NEXT.ok ("tam senkron bitti"). TikTok ve
//            gönderisiz kipte tek parça; ötekilerde (gönderiler açıkken) bölünür, her biri ≤ 20 istek:
//            Instagram (synctik5) o1, o1b, o1c son 12 + IG_UCTE'şer (4) insights (gönderi kitlesi ve günün ölçümü), o2 son 12 + ölçüm
//              (insights yok: 12'sinin izlenmesi D1'den, igGunlukDeyim; D1'de olmayan yeniden istenir; kitle k'ye kadar bir öncekinden),
//              k kitle (8 kırılım) → turun ölçümüne.
//            YouTube o kanal: son 12 + kanalın kitle raporları (≤ 9) → ölçüm + videoların izlenme özeti (watch); v1/v2 video raporları
//              (YT_VIDEO_CALLS'ın iki yarısı; seçim D1'deki izlenme özetinden ve kanalın kırılımından, ytSecim) → video kitlesi.
//            LinkedIn o toplamlar (takipçi + LI_TOTALS) → ölçüm (kitle s'ye kadar bir öncekinden), s ilk şirket sayfası → gönderileri ve
//              ölçümün kitlesi ({orgs}), ikinci sayfa varsa s2 → gönderileri, kitleye eklenir; elle eklenen gönderi varsa li.
//              synctik2: şirket sayfası parçası gönderi listesinin bir dilimi (LI_DILIM gönderi; s/s2 ilk dilim + sayfanın adı ve takipçisi,
//              sb ve s2b sonraki dilim → gönderileri, kitledeki sayfanın gönderi sayısına eklenir; dilim tam gelmezse
//              sayfa biter). 100 gönderili sayfa tek parçada yerelde logsuz ≈ 10–11 ms idi (sınır 10).
//              synctik3 (canlı 26.12: o 12 istek 17–22 ms, s 5 istek 12–19 ms, s2 7 istek 18 ms): o yalnız ilk toplam grubu + takipçi,
//              ob sonraki grup (LI_TOPLAM_N); sk iki sayfanın künyesi (ad + takipçi, gönderi sayısı 0) → ölçümün kitlesi; s/s2 de yalnız
//              gönderi dilimi (künyesiz). Parça başına en çok 7 istek.
//   y       : (synctik3, TikTok) bayat token yalnız yenilenir; parça sonraki tikte aynı imleçle.
//   li      : LinkedIn elle eklenen gönderilerin ölçümü (liDueDeyim, en çok LI_POSTS) → kira NEXT.ok.
// Her parça kendi profil isteğiyle kimliği doğrular (withToken: kimlik uyuşmazlığı, kalıcı yetki hatası, karşılaştır-yaz aynen).
// synctik4: turun ortasındaki parçalar (KIMLIKSIZ: Instagram l2+, o1, o1b, k; TikTok l2+; LinkedIn ob, sk, s/s2/sb/s2b) profil istemez,
// kimlik satırdakidir (turun ilk parçası doğruladı; yeniden bağlama next_sync_at'i NULL yapar). Kalıcı yetki hatası bu parçaların kendi
// isteğinde yutulmaz, parçayı düşürür (REAUTH aynen); takipçi ve ad isteyen parçalar (IG l1/o2, TT l1/o, LI o/li, YouTube) kimlikli kalır.
// Başarılı parçanın hesap işareti (hata silme, ad, uyuşmazlık sayacı) ayrı D1 çağrısı değil, yazım batch'inde (isaretDeyim).
// Parça imleci next_sync_at'in milisaniye hanesinde: "YYYY-MM-DD HH:MM:SS.kkk" (göç yok). Parçalar arası değer turun başladığı an (− 1 sn)
// + sıradaki parça (hep vadeli; tur bitince ok vadesi turun başından sayılır, günlük senkron kaymaz). Kira değeri o an + 15 dk + parça +
// KIRA_EK: süresi dolmuş kira (parça yarıda kaldı: yalıtım CPU sınırında öldü ya da D1 hatası) devam imlecinden ayrılır, tur NEXT.fail
// ile baştan (sonsuz yeniden deneme yok). İmleçsiz değer (NULL, düz vade, NEXT.*) baştan başlar; yeniden bağlama next_sync_at'i NULL
// yaptığı için yarım tur yeni bağa taşınmaz.
// synctik5 (canlı 28.12 ig l1>l2 11 ms, l1>o1 14 ms; yerel soğuk 15'lik dilimde ≈ 1 ms çöp toplama: metinli ve kapaklı 15 gönderinin yanıtı,
// dönüşümü ve gönderi JSON'u soğuk yalıtımın genç alanını taşırıyordu; 10'da toplama yok, ölçüm PR.md): Instagram dilimi 15 → 10. Tura
// parça ekler (60 gönderide 4 → 6); son gönderiler (SAMPLE) l1 + l2'ye yayılır (posts_recent dilimin başından). Eski imleçler (15'lik l<k>)
// yeni kodda daha önceki bir gönderiden sürer: örtüşür (gönderi yazımı aynı bağlantıda tazeler), boşluk yok. Geri almada 10'luk l<k> eski
// kodda daha ileriden sürer (o gün aradaki en çok 5·(k − 1) gönderi tazelenmez, haftalık ölçümleri ertesi gün), l15+ eski kodda l1'e düşer
export const PARCA_N = Object.freeze({ instagram: 10, tiktok: TT_PAGE, youtube: 15 });
const LISTE_TAVAN = { instagram: IG_PAGE * IG_PAGES, tiktok: TT_PAGE * TT_PAGES, youtube: YT_PAGE * YT_PAGES };
export const PARCA_OLCUM = 50, PARCA_LI = 51, PARCA_O2 = 52, PARCA_KITLE = 53, PARCA_V1 = 54, PARCA_V2 = 55;
// synctik3 LinkedIn (gönderiler açıkken): toplam grubu g ≥ 1 → PARCA_TOPLAM + g (60 ob, …; g 0 = o, PARCA_OLCUM), şirket sayfası künyesi
// (ad + takipçi, iki sayfa) PARCA_KUNYE (62 sk), gönderi dilimleri k = PARCA_SIRKET + 2 × dilim + sıra (63 s, 64 s2, 65 sb, 66 s2b;
// LI_DILIM_SAYI'ya göre); { tur: "sirket" | "sirket2", k, d } (ilk dilimde d yok).
// Eski imleçler (#1158, synctik2): 56–59 (s/s2 = künye + ilk dilim, sb/s2b) künyeden yeniden başlar: kitlenin sayfa listesini ve gönderi
// sayısını künye sıfırdan kurar (eski s'nin yazdığı kitlenin üstüne dilim eklemek sayıyı çiftlerdi); gönderi yazımı aynı url'ye upsert
// (çift kayıt yok). Bu koddaki imleçler eski kodda (geri alma) 60–66 → "toplam": tur baştan, kayıp yok
export const PARCA_TOPLAM = 59, PARCA_KUNYE = 62, PARCA_SIRKET = 63, PARCA_SIRKET2 = 64, PARCA_SIRKET_ESKI = 56;
export const sirketParca = (sira, d = 0) => PARCA_SIRKET + 2 * d + sira;
// Dilim harfi: 1 → b, 2 → c, … Gözlem satırının kod kümesi (cron-saatlik.js PARCA_KODLAR; synctik4 öncesi PARCA_IZ ifadesi: s2?b?, ob,
// o1b) yalnız LI_DILIM_SAYI ve LI_TOPLAM_SAYI 2'yi tanır (bilinmeyen kod satırda "?"); LI_DILIM ya da LI_TOPLAM_N küçülürse PARCA_KODLAR
// ve testteki kopyası birlikte genişletilir (synctik2 inceleme 6)
const dilimHarf = d => String.fromCharCode(97 + d);
export const KIRA_EK = 500;
// Instagram ölçümü (gönderiler açıkken; synctik3) üç parça: o1 son 12 + ilk yarının insights'ı, o2 son 12 + kalanların insights'ı
// + ölçüm (metric_snapshots; ilk yarının izlenmesi D1'den, o1'in gönderi kitlesi yamasından), k kitle (8 kırılım) → ölçümün kitlesi.
// synctik4 (canlı 27.12 o1>o2 13–22 ms, o2>k 11–15 ms): insights üçe bölünür, IG_UCTE'şer: o1 ilk üçte bir, o1b (PARCA_O1B) ikinci üçte
// bir, o2 son üçte bir + ölçüm (önceki iki parçanın izlenmesi D1'den; alınamayan yeniden istenir). o2'nin numarası (52) ve anlamı (ölçüm
// parçası) aynı: synctik3'ün yarım turu (o1 ilk 6'yı yazmış, imleç 52) yeni kodda o2'den sürer, ilk sekizin D1'de olmayan izlenmesi (6, 7)
// o2'de istenir. Geri almada 67 eski kodda liste l1'e düşer (tur baştan, kayıp yok)
// synctik5 (canlı 28.12 o1b>o2 16 ms, o2>k 10 ms; yerel soğuk o2 Instagram parçalarının en ağırı, 6,4 ms): o2'nin üçte biri de ayrı parça,
// o1c (PARCA_O1C). Sıra o1 → o1b → o1c → o2 → k; her o1 parçası IG_UCTE insights, o2 yalnız ölçüm (bugünkü izlenmesi D1'de olmayanı yeniden
// ister, ortalama tek parçadaki gibi 12 gönderiden). Eski imleçler aynı anlamda: synctik4'ün yarım turu (o1b bitmiş, imleç 52) yeni kodda
// o2'den sürer, son üçte bir D1'de olmadığı için o2'de istenir (eski o2'nin aynısı). Geri almada 68 eski kodda liste l1'e düşer (tur
// baştan, kayıp yok)
const IG_UCTE = SAMPLE / 3;
export const PARCA_O1B = 67, PARCA_O1C = 68;
// YouTube video raporları iki parça: v1 seçimin ilk YT_VIDEO_YARIM çağrısı, v2 kalanı (seçim iki parçada aynı: ytSecim)
const YT_VIDEO_YARIM = YT_VIDEO_CALLS / 2;
export const LISTE_PARCA_EN_COK = p => Math.ceil(LISTE_TAVAN[p] / PARCA_N[p]);
// next_sync_at → imleç (0 = imleç yok; ≥ KIRA_EK kira)
export const parcaNo = v => { const m = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.(\d{3})$/.exec(String(v ?? "")); return m ? Number(m[1]) : 0; };
// (platform, parça no, gönderiler açık mı) → { tur, k }. Geçersiz ya da imleçsiz → platformun ilk parçası
export function parcaOf(p, k, posts = true) {
  if (p === "linkedin") {
    if (!posts) return { tur: "olcum", k: PARCA_OLCUM };
    if (k === PARCA_LI) return { tur: "li", k };
    if (k === PARCA_KUNYE || (k >= PARCA_SIRKET_ESKI && k < PARCA_SIRKET_ESKI + 4)) return { tur: "kunye", k: PARCA_KUNYE };
    const g = k - PARCA_TOPLAM;
    if (g >= 1 && g < LI_TOPLAM_SAYI) return { tur: "toplam", k, g };
    const j = k - PARCA_SIRKET, d = j >> 1;
    return j >= 0 && j < 2 * LI_DILIM_SAYI ? { tur: j % 2 ? "sirket2" : "sirket", k, ...(d ? { d } : {}) } : { tur: "toplam", k: PARCA_OLCUM };
  }
  if (p === "instagram" && posts && k === PARCA_OLCUM) return { tur: "olcum1", k };
  if (p === "instagram" && posts && k === PARCA_O1B) return { tur: "olcum1", k, d: 1 };
  if (p === "instagram" && posts && k === PARCA_O1C) return { tur: "olcum1", k, d: 2 };
  if (p === "instagram" && posts && k === PARCA_O2) return { tur: "olcum2", k };
  if (p === "instagram" && posts && k === PARCA_KITLE) return { tur: "kitle", k };
  if (p === "youtube" && posts && k === PARCA_OLCUM) return { tur: "kanal", k };
  if (p === "youtube" && posts && k === PARCA_V1) return { tur: "video1", k };
  if (p === "youtube" && posts && k === PARCA_V2) return { tur: "video2", k };
  if (!posts || k === PARCA_OLCUM || !PARCA_N[p]) return { tur: "olcum", k: PARCA_OLCUM };
  return { tur: "liste", k: k >= 1 && k <= LISTE_PARCA_EN_COK(p) ? k : 1 };
}
const KOD = { olcum: "o", olcum1: "o1", olcum2: "o2", kitle: "k", kanal: "o", video1: "v1", video2: "v2", toplam: "o", kunye: "sk", sirket: "s", sirket2: "s2", li: "li" };
// Dilim harfi: şirket gönderi dilimi d (sb, s2b), LinkedIn toplam grubu g (ob, oc)
export const parcaKod = pc => (pc.tur === "liste" ? `l${pc.k}` : (KOD[pc.tur] || "x") + ((pc.d || pc.g) && KOD[pc.tur] ? dilimHarf(pc.d || pc.g) : ""));
// Parça bitince sıradaki parça numarası (null: tur bitti → NEXT.ok). liste: sonraki dilim ya da ölçüm; Instagram (synctik5) o1 → o1b →
// o1c → o2 → k; YouTube
// o → v1 → (seçimin ikinci yarısı varsa) v2; LinkedIn (synctik3) o → ob (toplam grupları) → sk (şirket sayfası künyesi) → (sayfa varsa) s →
// (dilim tam geldiyse) sb → (ikinci şirket sayfası varsa) s2 → (dilim tam geldiyse) s2b → (ölçülecek elle eklenen gönderi varsa) li.
// LinkedIn'de more: künyede sayfa var, dilimde dilim tam geldi (sonraki dilimde gönderi olabilir); ikinci: ikinci şirket sayfası var (ilk
// sayfanın dilimlerinde)
export const sonrakiParca = (pc, { more = false, li = false, ikinci = false } = {}) => pc.tur === "liste" ? (more ? pc.k + 1 : PARCA_OLCUM)
  : pc.tur === "olcum1" ? (pc.d === 2 ? PARCA_O2 : pc.d ? PARCA_O1C : PARCA_O1B) : pc.tur === "olcum2" ? PARCA_KITLE : pc.tur === "kanal" ? PARCA_V1 : pc.tur === "video1" && more ? PARCA_V2
    : pc.tur === "toplam" ? ((pc.g || 0) + 1 < LI_TOPLAM_SAYI ? PARCA_TOPLAM + (pc.g || 0) + 1 : PARCA_KUNYE)
      : pc.tur === "kunye" && more ? sirketParca(0)
        : (pc.tur === "sirket" || pc.tur === "sirket2") && more && (pc.d || 0) + 1 < LI_DILIM_SAYI ? pc.k + 2
          : pc.tur === "sirket" && ikinci ? PARCA_SIRKET2 : (pc.tur === "kunye" || pc.tur === "sirket" || pc.tur === "sirket2") && li ? PARCA_LI : null;

// Parçanın sağlayıcı çağrıları (withToken'ın `use`'u). liste → { external_id, handle, followers, posts, posts_recent, more }; ölçüm →
// fetchMetrics biçimi (posts yok; LinkedIn s hariç) + yama (Instagram: son gönderilerin günlük ölçümü ve kitlesi, YouTube: video kitlesi);
// YouTube v1/v2 → { yama, more }; LinkedIn o → toplamlar (kitle yok), s → { posts, posts_recent, audience: {orgs} }; li →
// { external_id, handle, li_tried, li_posts }. ytItems: YouTube ölçümünde D1'deki aktarılmış videolar ({ url, date, unlisted[, wv, kanal] },
// ytItemsDeyim); igGunluk: Instagram o2'de bugünkü izlenmeler ({ mid, views }, igGunlukDeyim).
const ytId = u => String(u).slice(String(u).indexOf("?v=") + 3);
// synctik4: turun ortasındaki parçalar kimlik (profil) isteği yapmaz: kimliği turun ilk veri parçası doğrular (Instagram l1, TikTok l1 ve
// o, LinkedIn o; uyuşmazlık sayacı, ad tazeleme orada), ortadakiler kira batch'inde okunan kimlikle (token satırının external_id'si) yazar.
// Güvenlik aynı: her yazım kira + hesap bağlı + kimlik koşullu (OWN); yeniden bağlama next_sync_at'i NULL yapar (kira düşer), eski bağın
// token'ıyla alınan veri yeni bağa yazılmaz. Takipçi gereken parçalar (Instagram o2, TikTok o, l1'in geçici ölçümü) ve YouTube (değişmez)
// kimlikle kalır. Canlı 27.12: tik başına sabit pay baskın (1 istekli tt y>l1 11 ms); bir dış istek yerelde ≈ 0,25 ms
const KIMLIKSIZ = {
  instagram: pc => (pc.tur === "liste" && pc.k > 1) || pc.tur === "olcum1" || pc.tur === "kitle",
  tiktok: pc => pc.tur === "liste" && pc.k > 1,
  linkedin: pc => (pc.tur === "toplam" && pc.g > 0) || pc.tur === "kunye" || pc.tur === "sirket" || pc.tur === "sirket2",
};
// Kimliksiz parçada sağlayıcı hatasını yutan çağrılar (Instagram kitle, LinkedIn ob/sk/s) kalıcı yetki hatasını yukarı atar: token düştüyse
// parça eskiden kimlik isteğinde düşerdi (withToken: REAUTH), şimdi o çağrıda düşer; veri boşla ezilmez. li (elle eklenen gönderiler; seyrek,
// bütün hataları yutar) kimlikle kalır.
// synctik4 inceleme 2: yutulan hata kalıcı yetki hatası değilse (500, 429, Instagram checkpoint/hız sınırı…) bu parçalar kimliği o an yoklar
// (yokla: profil isteği, yalnız parçanın bir isteği başarısız döndüyse; mutlu yolda istek yok). Sağlayıcı bütünüyle düştüyse yoklama da
// düşer, parça eskisi gibi başarısız olur (NEXT.fail, veri ve hata işareti yerinde); kimlik isteği geçerse davranış synctik3'teki gibi
// (yalnız o isteğin verisi boş; ör. kapsamsız bağda orgs_err, 429'lu yetki listesinde sayfa sırası). Bütçe (PARCA_COST) yoklamanın
// isteğini zaten sayar. Başarısızlık HTTP durumundan okunur (Instagram ve LinkedIn hatayı 2xx dışı durumla verir)
const yetkiHatasi = (p, e) => e instanceof ProviderError && kaliciYetki(p, e.code, { yenileme: false, detail: e.detail });
export const kimliksizMi = (p, pc) => !!KIMLIKSIZ[p]?.(pc);
// kimlik (synctik4, syncDue): token satırının external_id'si; verilmezse (null) her parça kimlik ister (eski yol)
export async function fetchParca(p, token, f, pc, { liPosts = [], ytItems = [], igGunluk = [], kimlik = null } = {}) {
  if (!SYNCED.includes(p)) throw new ProviderError("no_api");
  const kimsiz = kimlik != null && kimliksizMi(p, pc);
  let hata = false;
  const fk = kimsiz ? (u, i) => f(u, i).then(r => { if (!r.ok) hata = true; return r; }, e => { hata = true; throw e; }) : f;
  if (p === "linkedin") {
    if (pc.tur === "olcum") return fetchMetrics(p, token, f);
    const kimOf = pr => ({ external_id: extId(pr.external_id), handle: cleanHandle(pr.handle) });
    let kim = kimsiz ? { external_id: extId(kimlik), handle: null } : kimOf(await API.linkedin.profile(token, f));
    const yokla = async () => { if (hata) kim = kimOf(await API.linkedin.profile(token, f)); };
    if (pc.tur === "toplam") {
      // synctik3: o ilk toplam grubu + takipçi → ölçüm (öbür grupların toplamları ve kitle bir öncekinden), ob… sonraki grup → turun ölçümüne
      const st = await API.linkedin.stats(token, fk, pc.g || 0);
      await yokla();
      if (pc.g) return { ...kim, totals: st.totals };
      return { ...kim, followers: num(st.followers), avg_views: null, avg_likes: null, avg_comments: null, posts_sampled: 0, posts: [], posts_recent: 0, totals: st.totals, audience: null };
    }
    if (pc.tur === "kunye") {
      // synctik3 sk: şirket sayfalarının künyesi → ölçümün kitlesi ({orgs}, gönderi sayıları 0; dilimler ekler). Yetki listesi alınamazsa (eski
      // bağda kapsam yok) orgs_err (fetchMetrics'teki gibi) ve gönderi dilimi yok
      // synctik4: kalıcı yetki hatası (401) künyede boş kitle sayılmaz, yukarı çıkar (kimliksiz parça; eskiden kimlik isteği düşürürdü)
      const k = await API.linkedin.kunye(token, fk).catch(e => { if (yetkiHatasi(p, e)) throw e; return { err: e instanceof ProviderError ? e.code : "error" }; });
      await yokla();
      return { ...kim, audience: k.err ? { orgs_err: k.err } : { orgs: k.orgs }, more: !k.err && k.n > 0 };
    }
    if (pc.tur === "sirket" || pc.tur === "sirket2") {
      // Gönderi dilimi (synctik2; synctik3: ilk dilim de künyesiz): s/s2 sayfanın ilk dilimi, sb/s2b sonraki → gönderileri + kitledeki sayfanın
      // gönderi sayısına eklenir (org_say). Son gönderiler (günlük ölçüm) ilk dilimin ilk SAMPLE'ı; sonrakiler haftalık. Dilim düşerse o ve
      // sonraki dilimlerin gönderileri bu tur aktarılmaz (sayfa orada biter); ilk dilim düşerse sayfa kitleden çıkar (org_sil; tek listede
      // alınamayan sayfa listelenmez)
      const sira = pc.tur === "sirket" ? 0 : 1;
      const org = await API.linkedin.orgs(token, fk, { sira, dilim: pc.d || 0 }).catch(e => { if (yetkiHatasi(p, e)) throw e; return { err: e instanceof ProviderError ? e.code : "error", n: 0 }; });
      await yokla();
      const orgPosts = org.posts || [];
      // synctik3 inceleme 4: yetki listesi düştüyse (ör. 429; sayfa kimliği yok) hangi sayfa olduğu sk'nin kitlesinden sırayla bilinir: o sayfanın
      // gönderi sayısı "alınamadı" (null; 0 değil) ve ikinci sayfa olabilir (s2 denenir; tek sayfa varsa boş döner, yazım yok)
      const acl = !!org.err && !org.id;
      return {
        ...kim, posts: orgPosts, posts_recent: pc.d ? 0 : Math.min(orgPosts.length, SAMPLE), org_say: org.orgs?.[0]?.posts ? org.orgs[0] : null,
        org_sil: !pc.d && org.err && org.id ? { id: org.id, err: org.err } : null, org_belirsiz: !pc.d && acl ? sira : null,
        more: !org.err && !!org.dolu, ikinci: pc.tur === "sirket" && (org.n > 1 || acl),
      };
    }
    const tried = liPosts.filter(x => liPostRef(x.url));
    return { ...kim, li_tried: tried.map(x => x.id), li_posts: tried.length ? await API.linkedin.postStats(token, f, tried) : [] };
  }
  const pr = kimsiz ? { followers: null } : await API[p].profile(token, f);
  const kimOf = x => ({ external_id: extId(x.external_id), ...scoped(x), handle: cleanHandle(x.handle) });
  const kim = kimsiz ? { external_id: extId(kimlik), handle: null } : kimOf(pr);
  if (pc.tur === "liste") {
    const { items, more, bas = (pc.k - 1) * PARCA_N[p] } = await API[p].dilim(token, f, ...(p === "youtube" ? [pr, pc.k, PARCA_N[p]] : [pc.k, PARCA_N[p]]));
    const rows = p === "instagram" ? items.map(m => igItem(m)) : p === "tiktok" ? items.map(v => ({ post: ttPost(v) })) : items;
    // Listenin ilk SAMPLE öğesi "son gönderiler" (günde bir ölçüm, postWrites recent). synctik5: Instagram dilimi (10) SAMPLE'dan (12) küçük,
    // son gönderiler l1 ve l2'ye düşer: dilimin listedeki başından (bas) SAMPLE'a kadar olanlar. PARCA_N ≥ SAMPLE olan TikTok/YouTube'da ve
    // l1'de eskisinin aynısı (l1: ilk SAMPLE, sonrakiler 0)
    return { ...kim, followers: num(pr.followers), posts: rows.map(x => x.post).filter(Boolean), posts_recent: rows.slice(0, Math.max(0, SAMPLE - bas)).filter(x => x.post).length, more };
  }
  if (pc.tur === "video1" || pc.tur === "video2") {
    // Kanalın kırılımı (kanal: "v" var, "few" eşiğin altında, "" rapor alınamadı → video raporu yok) ve izlenme özeti (wv) o parçasının
    // D1'e yazdığından; seçim iki yarıda aynı (ytSecim)
    const kanal = ytItems[0]?.kanal || "";
    const items = ytItems.map(r => ({ id: ytId(r.url), unlisted: !!r.unlisted, post: { url: r.url, date: r.date, audience: r.wv == null ? {} : { watch: { views: r.wv } } } }));
    const v = kanal ? await API.youtube.videoKitle(token, f, items, { few: kanal === "few", yari: pc.tur === "video1" ? 1 : 2 }) : { secilen: [], more: false };
    return { ...kim, yama: v.secilen.map(x => ({ url: x.post.url, audience: x.kitle })), more: v.more };
  }
  if (pc.tur === "kitle") {
    const audience = await API.instagram.audience(token, fk, { yetki: kimsiz }).catch(e => { if (kimsiz && yetkiHatasi(p, e)) throw e; return null; });
    // synctik4 inceleme 2: kitle isteklerinden biri düştüyse kimlik yoklanır (yetkiHatasi'nın üstündeki not)
    return { ...(hata ? kimOf(await API[p].profile(token, f)) : kim), audience };
  }
  if (pc.tur === "olcum1" || pc.tur === "olcum2") {
    // synctik4: o1 ilk IG_UCTE gönderinin insights'ı, o1b sonraki IG_UCTE; o2 kalanlar + önceki iki parçadan bugünkü izlenmesi D1'de
    // olmayanlar (o1/o1b'de alınamadı, gönderi olarak aktarılmadı ya da gün döndü: yeniden istenir, ortalama tek parçadaki gibi).
    // synctik5: o1c son IG_UCTE; o2'de önceki üç parçanın (12 gönderinin hepsi) izlenmesi D1'den, olmayanı yeniden istenir
    const gun = new Map(igGunluk.map(r => [r.mid, r.views]));
    const bas = pc.tur === "olcum1" ? (pc.d || 0) * IG_UCTE : 0, son = bas + IG_UCTE, once = 3 * IG_UCTE;
    const last = await API.instagram.son(token, f, pc.tur === "olcum1" ? (m, i) => i >= bas && i < son : (m, i) => i >= once || !gun.has(m.id));
    const yeni = pc.tur === "olcum1" ? last.slice(bas, son) : last.filter((x, i) => i >= once || !gun.has(x.post?.audience?.mid));
    const yama = yeni.filter(x => x.post).map(x => ({ url: x.post.url, likes: x.post.likes, comments: x.post.comments, views: x.post.views, reach: x.post.reach, audience: x.post.audience }));
    if (pc.tur === "olcum1") return { ...kim, yama };
    const views = last.map((x, i) => (i < once && gun.has(x.post?.audience?.mid) ? gun.get(x.post.audience.mid) : x.views));
    return {
      ...kim, followers: num(pr.followers), avg_views: avg(views), avg_likes: avg(last.map(x => x.likes)), avg_comments: avg(last.map(x => x.comments)),
      posts_sampled: last.length, posts: [], posts_recent: 0, audience: null, yama,
    };
  }
  const last = await (p === "youtube" ? API.youtube.son(token, f, pr) : API[p].son(token, f));
  let audience = null, yama = [];
  if (p === "instagram") {
    audience = await API.instagram.audience(token, f).catch(() => null);
    yama = last.filter(x => x.post).map(x => ({ url: x.post.url, likes: x.post.likes, comments: x.post.comments, views: x.post.views, reach: x.post.reach, audience: x.post.audience }));
  } else if (p === "youtube") {
    const items = ytItems.map(r => ({ id: ytId(r.url), unlisted: !!r.unlisted, post: { url: r.url, date: r.date, audience: { unlisted: !!r.unlisted } } }));
    // o (kanal): video raporları v1/v2'de; gönderisiz kipte (tek parça) video listesi boş
    audience = await API.youtube.audience(token, f, pr, items, { videolar: pc.tur !== "kanal" }).catch(() => null);
    yama = items.map(x => { const { unlisted, ...a } = x.post.audience; return Object.keys(a).length ? { url: x.post.url, audience: a } : null; }).filter(Boolean);
  }
  return {
    ...kim, followers: num(pr.followers), avg_views: avg(last.map(x => x.views)), avg_likes: avg(last.map(x => x.likes)), avg_comments: avg(last.map(x => x.comments)),
    posts_sampled: last.length, posts: [], posts_recent: 0, audience, yama,
  };
}

// ---- Token şifreleme: "v1.<iv>.<şifreli>" (AES-GCM, 12 bayt iv) ----

// synctik: anahtar yalıtım başına bir kez içe aktarılır (aynı OAUTH_TOKEN_KEY için aynı CryptoKey); her senkron tiki bir token çözer
let aesOnbellek = null;
const aesKey = env => {
  const raw = tokenKey(env);
  if (!raw) throw new Error("token_key");
  const h = String(env.OAUTH_TOKEN_KEY).trim();
  if (aesOnbellek?.h !== h) {
    const k = crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"])
      .catch(e => { if (aesOnbellek?.k === k) aesOnbellek = null; throw e; });
    aesOnbellek = { h, k };
  }
  return aesOnbellek.k;
};

export async function encrypt(env, plain) {
  if (plain == null) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(env), enc.encode(String(plain))));
  return `v1.${b64u(iv)}.${b64u(ct)}`;
}

export async function decrypt(env, box) {
  if (box == null) return null;
  const [v, iv, ct] = String(box).split(".");
  if (v !== "v1" || !iv || !ct) throw new Error("token_format");
  return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) }, await aesKey(env), unb64u(ct)));
}

const expiry = t => (num(t.expires_in) === null ? null : `+${Math.floor(num(t.expires_in))} seconds`);

// Bağlı hesabın güncel metrikleri; süresi dolmak üzere olan token önce yenilenir.
// Sonuç social_accounts'a yazılır (hata kodu ya da güncel kullanıcı adı); ölçümleri syncDue metric_snapshots'a
// yazar.
// Okuma ile yazma arasında hesap yeniden bağlanabilir ya da token başka bir senkronla yenilenebilir. Yazımlar
// okunan token'a ve platform kimliğine bağlı (karşılaştır-yaz): eski hesabın token'ı ya da kullanıcı adı yenisinin
// üstüne yazılmaz. Hata yazımı da o an geçerli token'a bağlı: başka bir senkron token'ı yenilediyse ya da hesap
// koparılıp yeniden bağlandıysa eski token'ın hatası yeni bağa düşmez. Böyle bir çakışmada (bağ koparılması dahil)
// "changed" atılır, hesaba hata yazılmaz; çağıran bu ölçümleri kaydetmez.
// Sağlayıcı bu token için kayıtlı external_id'den farklı bir kimlik döndürürse bu bir yarış değil, kalıcı bir
// uyuşmazlıktır: art arda CHANGE_LIMIT. seferde hesap 'error' olur ("account_changed"), saatlik deneme durur.
// Ondan önceki seferler "changed" atar (~1 saat sonra yeniden). Başarılı senkron ve yeniden bağlama sayacı sıfırlar.
export const CHANGE_LIMIT = 3;
// Kalıcı yetki hatası (ytreauth, 26.12): sağlayıcı bu bağın yetkisini geri çekti ya da süresi doldu; yeniden denemek düzeltmez,
// kullanıcı yeniden bağlamalı. Hesap 'error' olur (error REAUTH): syncDue artık seçmez (status = 'connected' koşulu), yayın kuyruğu
// bu hesaba kira vermez (LEASE_SQL) ve zamanı gelen işi 'reconnect' hatasıyla düşürür (publish.js STALE), panel "Yeniden bağla" der.
// Yeniden bağlama (finishOAuth) status'u 'connected', error'u NULL yapar. Kanıt (sağlayıcı belgeleri):
// - Google (YouTube) token ucu: iptal, 6 ay kullanılmama, oturum süresi ve Testing durumundaki uygulamada 7 günlük refresh token
//   dolunca "invalid_grant" (developers.google.com/identity/protocols/oauth2, "Refresh token expiration").
// - TikTok token ucu: "invalid_grant" = refresh token geçersiz, süresi dolmuş ya da iptal (developers.tiktok.com/doc/oauth-error-handling).
//   İkisi yalnız yenileme sırasında (token ucu) kalıcı sayılır; ölçüm uçlarının 401'i değil (erişim token'ı yalnız bayatlamış olabilir,
//   sonraki senkronun yenilemesi karar verir).
// - Instagram (Meta Graph): kod 190 "Access token has expired" → "Get a new access token" (alt kod 463/467: süresi doldu, iptal).
//   Instagram'da erişim token'ı kendisiyle yenilendiği için hem yenilemede hem ölçümde kalıcı; yalnız 459/464 (kullanıcı Facebook'a
//   girip sorunu çözmeli, token yeniden geçerli olabilir) geçici (developers.facebook.com/docs/graph-api/guides/error-handling).
// - LinkedIn: yenileme yok; 401 = geçersiz, süresi dolmuş ya da üyece iptal edilmiş token, "the member has to re-authenticate"
//   (learn.microsoft.com/linkedin/shared/api-guide/concepts/error-handling). Süresi dolan token'da ağa çıkmadan "no_refresh".
// - no_refresh_token: refresh token gerektiren platformda kayıtlı refresh token yok; hiç yenilenemez.
// 5xx, 429, ağ hatası, "token" (yanıtta token yok), invalid_client (bizim yapılandırmamız) ve öteki her şey geçicidir: eski yol (+355 dk).
// code: ProviderError kodu ya da social_accounts.error'da kayıtlı eski kod (listConnections; yenileme bilgisi yok, invalid_grant yalnız
// token ucundan gelir). detail: ProviderError.detail ("… sub=459 …").
export const REAUTH = "reauth_required";
// TikTok yenilemede refresh token'ı döndürür (eskisi geçersizleşir): yayın kuyruğu aynı anda yenilemiş ama D1'ye henüz yazmamışsa
// senkronun eski refresh token'ı invalid_grant alır, karşılaştır-yaz bunu göremez. Bu yüzden TikTok'ta token ucunun invalid_grant'ı
// ancak art arda ikinci turda (kayıtlı hata aynı kod) hesabı düşürür; ilkinde geçici yol (kod yazılır, +355 dk). (ytreauth inceleme B4)
export const IKI_TUR = ["tiktok"];
export function kaliciYetki(p, code, { yenileme = true, detail = "" } = {}) {
  const c = String(code ?? "");
  if (c === REAUTH || c === "no_refresh" || c === "no_refresh_token") return true;
  if (p === "instagram" && /^\d{3}:190$/.test(c)) return !/\bsub=(459|464)\b/.test(String(detail ?? ""));
  if (p === "linkedin" && /^401:/.test(c)) return true;
  return yenileme && /^\d{3}:invalid_grant$/.test(c);
}
// opts.parca (synctik, syncDue): yalnız o parçanın çağrıları (fetchParca); yoksa bütün ölçüm (fetchMetrics). opts.row: syncDue'nun kira
// batch'inde okuduğu token satırı (tokenDeyim; ayrı D1 çağrısı yok); undefined ise burada okunur.
// opts.yenile (synctik3, syncDue): token bayatsa yalnız yenilenir ({ yenilendi: true }; sağlayıcıya başka istek ve son senkron işareti yok),
// bayat değilse parça her zamanki gibi
// synctik4 (syncDue): opts.isaretSonra → başarıda son senkron işareti burada yazılmaz, çağıran yazım batch'ine koyar (isaretDeyim; ayrı D1
// çağrısı yok); opts.devamY(enc) → ayrı tikteki yalnız-yenilemede token yazımıyla aynı batch'e girecek devam ifadesi (yeni token'ın şifrelisi)
export async function syncAccount(env, userId, p, f = fetch, opts = {}) {
  return withToken(env, userId, p, f, access => opts.parca ? fetchParca(p, access, f, opts.parca, opts) : fetchMetrics(p, access, f, opts), opts.row, !!opts.yenile,
    { isaretSonra: !!opts.isaretSonra, devamY: opts.devamY || null });
}
// Bağlı hesabın token satırı (withToken). Yenilemesi olmayan platformda (LinkedIn) token yalnız süresi dolunca bayat; refreshToken
// "no_refresh" atar
const tokenDeyim = (env, userId, p) => env.DB.prepare(
  `SELECT t.access_token, t.refresh_token, (t.expires_at IS NOT NULL AND t.expires_at <= datetime('now', ?)) AS stale, a.external_id, a.error
   FROM oauth_tokens t JOIN social_accounts a ON a.user_id = t.user_id AND a.platform = t.platform AND a.status = 'connected'
   WHERE t.user_id = ? AND t.platform = ?`,
).bind(PROVIDERS[p].refresh || "+0 minutes", userId, p);
// syncAccount'un gövdesi: token (gerekirse yenilenir) `use`'a verilir; `use` {external_id, handle, ...} döner. onceden: önceden okunmuş
// token satırı (null = satır yok); undefined ise okunur
// synctik3 inceleme 3: ayrı tikte yalnız yenileme için yeni token'ın en az ömrü: bayat eşiği (PROVIDERS refresh, 10 dk) + bir saat (senkron
// tikleri arası ≥ 10 dk; TikTok token'ı 24 saat)
export const YENILE_AYRI_SN = 70 * 60;
async function withToken(env, userId, p, f, use, onceden = undefined, yalnizYenile = false, { isaretSonra = false, devamY = null } = {}) {
  if (!SYNCED.includes(p)) throw new ProviderError("no_api");
  if (!oauthReady(env, p)) throw new ProviderError("not_configured");
  const row = onceden !== undefined ? onceden : await tokenDeyim(env, userId, p).first();
  if (!row) throw new ProviderError("not_connected");
  let cur = row.access_token;
  const mark = (error, handle = null, scopedId = null) => env.DB.prepare(
    `UPDATE social_accounts SET error = ?, handle = COALESCE(?, handle), scoped_id = COALESCE(?, scoped_id), updated_at = datetime('now'),
       sync_changes = CASE WHEN ? IS NULL THEN 0 ELSE sync_changes END
     WHERE user_id = ? AND platform = ? AND status = 'connected' AND external_id = ?
       AND EXISTS (SELECT 1 FROM oauth_tokens WHERE user_id = ? AND platform = ? AND access_token = ?)`,
  ).bind(error, handle, scopedId, error, userId, p, row.external_id, userId, p, cur).run();
  // Kalıcı kimlik uyuşmazlığını say; aynı bağ ve aynı token'a bağlı (yarışta 0 satır: sayılmaz, "changed")
  const mismatch = async () => {
    const r = await env.DB.prepare(
      `UPDATE social_accounts SET sync_changes = sync_changes + 1, updated_at = datetime('now'),
         status = CASE WHEN sync_changes + 1 >= ? THEN 'error' ELSE status END,
         error = CASE WHEN sync_changes + 1 >= ? THEN 'account_changed' ELSE error END
       WHERE user_id = ? AND platform = ? AND status = 'connected' AND external_id = ?
         AND EXISTS (SELECT 1 FROM oauth_tokens WHERE user_id = ? AND platform = ? AND access_token = ?)
       RETURNING status`,
    ).bind(CHANGE_LIMIT, CHANGE_LIMIT, userId, p, row.external_id, userId, p, cur).first();
    return r?.status === "error" ? "account_changed" : "changed";
  };
  // Kalıcı yetki hatası (kaliciYetki): hesap 'error' / REAUTH; mark ile aynı karşılaştır-yaz (bağ ve token aynıysa), yarışta 0 satır
  const koptu = () => env.DB.prepare(
    `UPDATE social_accounts SET status = 'error', error = ?, updated_at = datetime('now')
     WHERE user_id = ? AND platform = ? AND status = 'connected' AND external_id = ?
       AND EXISTS (SELECT 1 FROM oauth_tokens WHERE user_id = ? AND platform = ? AND access_token = ?)`,
  ).bind(REAUTH, userId, p, row.external_id, userId, p, cur).run();
  let yenileme = false;
  try {
    let access = await decrypt(env, row.access_token);
    if (row.stale) {
      const rt = await decrypt(env, row.refresh_token);
      yenileme = true;
      const t = await refreshToken(istemciEnv(env, userId, p), p, { access_token: access, refresh_token: rt }, f);
      yenileme = false;
      const next = await encrypt(env, t.access_token);
      const yaz = env.DB.prepare(
        "UPDATE oauth_tokens SET access_token = ?, refresh_token = COALESCE(?, refresh_token), expires_at = datetime('now', ?), updated_at = datetime('now') WHERE user_id = ? AND platform = ? AND access_token = ?",
      ).bind(next, await encrypt(env, t.refresh_token), expiry(t), userId, p, row.access_token);
      // synctik3 inceleme 3: yeni token bir sonraki senkron tikinde de bayat sayılacak kadar kısa ömürlüyse (expires_in ≤ YENILE_AYRI_SN) yalnız
      // yenileyip durmak turu kilitlerdi (her tik yeniler, imleç yerinde): parça bu tikte, eski satır içi yoldaki gibi koşar
      const ayri = yalnizYenile && !(num(t.expires_in) !== null && num(t.expires_in) <= YENILE_AYRI_SN);
      // synctik4: ayrı tikteki yenilemede token yazımı ve devam imleci tek batch'te (bir D1 çağrısı az). Devam ifadesi yeni token'a bağlı
      // (devamY: oauth_tokens'ta bu şifreli değer var mı): token yazılamadıysa imleç de ilerlemez, "changed" eskisi gibi (kira NEXT.changed)
      const [r, d] = ayri && devamY ? await env.DB.batch([yaz, devamY(next)]) : [await yaz.run(), null];
      if (!r.meta?.changes) throw new ProviderError("changed");
      cur = next;
      access = t.access_token;
      if (ayri) return { yenilendi: true, ...(d ? { devam: !!d.meta?.changes } : {}) };
    }
    const m = await use(access);
    if (m.external_id !== row.external_id) throw new ProviderError(await mismatch());
    // synctik4: syncDue işareti yazım batch'inde yazar (isaretDeyim, kira + kimlik koşullu; ayrı D1 çağrısı yok)
    if (isaretSonra) return m;
    if (!(await mark(null, m.handle, m.scoped_id ?? null)).meta?.changes) throw new ProviderError("changed");
    return m;
  } catch (e) {
    if (e instanceof ProviderError && (e.code === "changed" || e.code === "account_changed")) throw e;
    // Kalıcıysa hesap düşer; atılan hata REAUTH (detail: sağlayıcının kodu, log için; PII yok)
    if (e instanceof ProviderError && kaliciYetki(p, e.code, { yenileme, detail: e.detail })
      && !(IKI_TUR.includes(p) && /:invalid_grant$/.test(e.code) && row.error !== e.code)) {
      if (!(await koptu()).meta?.changes) throw new ProviderError("changed");
      throw new ProviderError(REAUTH, e.code);
    }
    if (!(await mark(e instanceof ProviderError ? e.code : "sync")).meta?.changes) throw new ProviderError("changed");
    throw e;
  }
}

// TikTok bağlantısında kullanıcı adı var (@ad/video/<kimlik>): ad değişince bu hesaptan aktarılmış aynı video yeni
// bağlantıya taşınır, ölçüm geçmişi aynı satırda sürer (yoksa her video yeni satır olarak çiftlenir, eskisi donardı).
// Yeni bağlantı kullanıcıda zaten varsa satıra dokunulmaz; elle girilmiş satır (account_id yok) taşınmaz.
// Gönderi yazımıyla aynı batch'te ve aynı koşullarla (hesap bağlı, platform kimliği aynı, kira bizde), ondan önce.
function ttRename(env, a, externalId, leaseAt, posts) {
  const vid = c => `substr(${c}, instr(${c}, '/video/'))`;
  return env.DB.prepare(
    `UPDATE posts SET url = n.url FROM (SELECT json_extract(value, '$.url') AS url FROM json_each(?)) n
     WHERE posts.user_id = ? AND posts.account_id = ? AND posts.platform = 'tiktok' AND instr(n.url, '/video/') > 0
       AND posts.id = (SELECT MIN(q.id) FROM posts q WHERE q.user_id = posts.user_id AND q.account_id = posts.account_id
         AND q.platform = 'tiktok' AND instr(q.url, '/video/') > 0 AND ${vid("q.url")} = ${vid("n.url")})
       AND NOT EXISTS (SELECT 1 FROM posts q WHERE q.user_id = posts.user_id AND q.url = n.url)
       AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?)`,
  ).bind(posts, a.user_id, a.id, a.id, externalId, leaseAt);
}

// Gönderi kitlesi birleşimi: gelen nesnedeki watch/sources/viewers/demo/ig eskisinin yerine bütün geçer (demo gelince
// eski viewers da silinir), gelmeyen anahtar kalır, tek değerler (unlisted, comments_off, mid) değişir; eski bozuksa yenisi.
// synctik: aynı değerle gelen anahtar silinip yeniden eklenmez (yerinde kalır): YouTube'da izlenme özeti (o) ile video raporları
// (v1/v2) ayrı parçalarda yazıldığı için silip eklemek anahtar sırasını her gün değiştirir, metin karşılaştırması (aynı kitle satırı
// güncellemez) boşa yazım sayardı. İçerik eskisiyle aynı: aynı nesneyi kendisiyle birleştirmek onu değiştirmez.
const WHOLE = ["watch", "sources", "viewers", "demo", "ig"];
const patchAud = (old, neu) => `CASE WHEN ${neu} IS NULL THEN ${old}
  WHEN ${old} IS NULL OR NOT json_valid(${old}) THEN json_patch('{}', ${neu})
  ELSE json_patch(json_remove(${old}, ${WHOLE.map(k => `CASE WHEN json_type(${neu}, '$.${k}') IS NULL OR json_extract(${old}, '$.${k}') IS json_extract(${neu}, '$.${k}') THEN '$.__keep' ELSE '$.${k}' END`).join(", ")},
    CASE WHEN json_type(${neu}, '$.demo') IS NOT NULL AND json_type(${neu}, '$.viewers') IS NULL THEN '$.viewers' ELSE '$.__keep' END), ${neu}) END`;
const AUD = patchAud("posts.audience", "excluded.audience");
const mergeAud = (old, neu) => {
  const o = { ...(old || {}), ...neu };
  if ("demo" in neu && !("viewers" in neu)) delete o.viewers;
  for (const k in o) if (o[k] === null) delete o[k];
  return o;
};

// Gönderiler tek JSON parametresiyle (D1'de sorgu başına en çok 100 parametre). Bu hesaptan aktarılmış gönderinin
// türü, metni ve kapağı değiştiyse tazelenir (Instagram ve TikTok kapak adresleri süreli). Aynı bağlantıyla elle girilmiş
// (account_id NULL) aynı platformdaki gönderi sahiplenilir: hesaba bağlanır, türü, tarihi, metni, kapağı ve kitlesi
// senkrondan yazılır; aynı batch'teki ölçüm yazımı onu görür (o günün ölçümü ilk senkronda yazılır), eski elle ölçümleri
// kalır. Bundan sonra aktarılmış gönderidir (düzeltme yetkisi, bağ koparılınca silinme, ytRetention). Başka hesaptan
// aktarılmış gönderiye dokunulmaz. Kullanıcının MAX_POSTS gönderisi varsa yenisi eklenmez (sınır sorgu başında
// sayılır: bir senkron aşabilir); var olan gönderi sınırda da tazelenir.
// Kitle (audience) anahtar anahtar birleşir (patchAud): gelen watch/sources/viewers/demo/ig eskisinin yerine geçer, gelmeyen anahtar kalır.
// Yeni satıra null'suz yazılır; var olan satırda ham değer birleşir (null anahtar silinir).
// Ölçüm son SAMPLE gönderide günde bir (aynı gün tekrar senkronlanırsa üzerine yazılır), daha eskilerde haftada bir.
// Gelmeyen izlenme ve erişim (Instagram insights'ı yalnız son SAMPLE gönderide) son ölçülen değerle sürer.
// Hesap (a: id, user_id, platform) yalnız hâlâ bağlıysa, platform kimliği aynıysa ve kira (leaseAt) hâlâ bizdeyse yazılır.
// recent: gönderilerin ilk kaçı son SAMPLE gönderiden (bunların ölçümü günde bir).
// edits: o günün ölçümü elle düzeltilmişse (aynı post_id ve snap_at için post_edits satırı) ezilmez; false yalnız tablo yoksa (batchOr).
const OWN = "EXISTS (SELECT 1 FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?)";
// snaps (synctik): gönderi ölçümü ifadesinin JSON'u (yalnız url ve ölçüm alanları yeter; liste parçası metin/kapak taşımayan küçük
// kopyayı verir, D1 isteği küçülür). Verilmezse posts.
function postWrites(env, a, externalId, leaseAt, posts, recent, edits = true, snaps = posts) {
  const own = OWN;
  return [
    env.DB.prepare(
      `INSERT INTO posts (user_id, url, platform, type, date, caption, thumb, account_id, audience)
       SELECT ?, json_extract(j.value, '$.url'), ?, json_extract(j.value, '$.type'), json_extract(j.value, '$.date'),
         json_extract(j.value, '$.caption'), json_extract(j.value, '$.thumb'), ?,
         CASE WHEN json_extract(j.value, '$.audience') IS NULL OR EXISTS (SELECT 1 FROM posts q WHERE q.user_id = ? AND q.url = json_extract(j.value, '$.url'))
           THEN json_extract(j.value, '$.audience') ELSE json_patch('{}', json_extract(j.value, '$.audience')) END
       FROM json_each(?) j
       WHERE ${own} AND ((SELECT COUNT(*) FROM posts WHERE user_id = ?) < ${MAX_POSTS}
         OR EXISTS (SELECT 1 FROM posts q WHERE q.user_id = ? AND q.url = json_extract(j.value, '$.url')))
       ON CONFLICT (user_id, url) DO UPDATE SET account_id = excluded.account_id, type = excluded.type,
         date = CASE WHEN posts.account_id IS NULL THEN excluded.date ELSE posts.date END,
         caption = excluded.caption, thumb = excluded.thumb, audience = ${AUD}
         WHERE (posts.account_id IS NULL AND posts.platform = excluded.platform)
           OR (posts.account_id = excluded.account_id
             AND (posts.type <> excluded.type OR posts.caption <> excluded.caption OR posts.thumb <> excluded.thumb
               OR (excluded.audience IS NOT NULL AND (${AUD}) IS NOT posts.audience)))`,
    ).bind(a.user_id, a.platform, a.id, a.user_id, posts, a.id, externalId, leaseAt, a.user_id, a.user_id),
    env.DB.prepare(
      `INSERT INTO post_snaps (post_id, at, likes, comments, views, reach)
       SELECT p.id, date('now'), json_extract(j.value, '$.likes'), json_extract(j.value, '$.comments'),
         COALESCE(json_extract(j.value, '$.views'),
           (SELECT s.views FROM post_snaps s WHERE s.post_id = p.id AND s.views IS NOT NULL ORDER BY s.at DESC LIMIT 1)),
         COALESCE(json_extract(j.value, '$.reach'),
           (SELECT s.reach FROM post_snaps s WHERE s.post_id = p.id AND s.reach IS NOT NULL ORDER BY s.at DESC LIMIT 1))
       FROM json_each(?) j JOIN posts p ON p.user_id = ? AND p.url = json_extract(j.value, '$.url') AND p.account_id = ?
       WHERE ${own}
         AND (j.key < ? OR NOT EXISTS (SELECT 1 FROM post_snaps s WHERE s.post_id = p.id AND s.at > date('now', '-7 days')))
       ON CONFLICT (post_id, at) DO UPDATE SET likes = excluded.likes, comments = excluded.comments, views = excluded.views,
         reach = excluded.reach${edits ? `
         WHERE NOT EXISTS (SELECT 1 FROM post_edits e WHERE e.post_id = post_snaps.post_id AND e.snap_at = post_snaps.at)` : ""}`,
    ).bind(snaps, a.user_id, a.id, a.id, externalId, leaseAt, recent),
  ];
}
const olcumJson = posts => JSON.stringify(posts.map(x => ({ url: x.url, likes: x.likes, comments: x.comments, views: x.views, reach: x.reach })));
// synctik ölçüm parçası: aktarılmış gönderilerin kitlesine yama ([{url, audience}]; patchAud, postWrites'taki birleşimin aynısı: gelen
// watch/sources/viewers/demo/ig bütün geçer, gelmeyen anahtar kalır, demo gelince eski viewers silinir). Yalnız bu hesabın gönderisi,
// kira bizdeyse (OWN) ve kitle değişiyorsa; aktarılmamış gönderiye dokunulmaz (satır eklemez).
function audYama(env, a, externalId, leaseAt, list) {
  const yeni = patchAud("posts.audience", "n.audience");
  return env.DB.prepare(
    `UPDATE posts SET audience = ${yeni}
     FROM (SELECT json_extract(value, '$.url') AS url, json_extract(value, '$.audience') AS audience FROM json_each(?)) n
     WHERE posts.user_id = ? AND posts.account_id = ? AND posts.url = n.url AND n.audience IS NOT NULL AND (${yeni}) IS NOT posts.audience AND ${OWN}`,
  ).bind(list, a.user_id, a.id, a.id, externalId, leaseAt);
}
// YouTube ölçüm parçaları için bu hesaptan aktarılmış videolar (en yeni önce; kitle raporunun video listesi, fetchParca ytItems). Yalnız
// hâlâ taramada olanlar: son 7 günde ölçülmüş (liste dilimleri son SAMPLE videoyu her gün, eskileri haftada bir ölçer; özel yapılan ya
// da silinen video listede gelmez, ölçülmez: en geç 7 günde düşer, ytRetention 29 günde siler). video (v1/v2): + izlenme özetinin
// views'i (wv, o'nun yazdığı) ve kanalın son ölçümündeki kırılım durumu (kanal: "v" kırılım var, "few" eşiğin altında, "" rapor
// alınamadı ya da ölçüm yok). Kira batch'inde (ayrı D1 çağrısı yok)
const ytItemsDeyim = (env, a, video = false) => env.DB.prepare(
  `SELECT url, date, CASE WHEN json_valid(audience) THEN json_extract(audience, '$.unlisted') END AS unlisted${video ? `,
     CASE WHEN json_valid(audience) THEN json_extract(audience, '$.watch.views') END AS wv,
     (SELECT CASE WHEN NOT json_valid(m.audience) THEN '' WHEN json_type(m.audience, '$.viewers') IS NOT NULL THEN 'v'
        WHEN json_extract(m.audience, '$.reason') = 'few' THEN 'few' ELSE '' END
      FROM metric_snapshots m WHERE m.account_id = ?3 AND m.source = 'oauth' ORDER BY m.id DESC LIMIT 1) AS kanal` : ""}
   FROM posts p WHERE user_id = ?1 AND account_id = ?2 AND platform = 'youtube'
     AND EXISTS (SELECT 1 FROM post_snaps s WHERE s.post_id = p.id AND s.at >= date('now', '-7 days'))
   ORDER BY date DESC, id DESC LIMIT ${YT_PAGE * YT_PAGES}`,
).bind(a.user_id, a.id, ...(video ? [a.id] : []));
// Instagram o2 için bu hesaptan aktarılmış gönderilerin bugünkü izlenmesi (o1'in yazdığı audience.ig; mid = medya kimliği; bugün ölçülen
// gönderi az: son 12 ve panelden istenen gönderi kitlesi). Kira batch'inde
const igGunlukDeyim = (env, a) => env.DB.prepare(
  `SELECT mid, views FROM (SELECT CASE WHEN json_valid(audience) THEN json_extract(audience, '$.mid') END AS mid,
     CASE WHEN json_valid(audience) THEN json_extract(audience, '$.ig.views') END AS views,
     CASE WHEN json_valid(audience) THEN json_extract(audience, '$.ig.at') END AS at
   FROM posts WHERE user_id = ? AND account_id = ? AND platform = 'instagram')
   WHERE mid IS NOT NULL AND at = date('now') LIMIT ${IG_PAGE * IG_PAGES}`,
).bind(a.user_id, a.id);

// Elle eklenen LinkedIn gönderilerinden ölçülecekler (şirket sayfasından aktarılanlar, account_id dolu, hariç: onlar
// organizationalEntityShareStatistics ile ölçülür): kimliği okunabilen, en uzun süredir denenmeyen (synced_at, 0013)
// en çok n gönderi [{id, url}]. Kimliği okunamayanlar sırada kalır ama ilk LI_SCAN satırda atlanır.
const LI_SCAN = 50;
const liDueDeyim = (env, userId) => env.DB.prepare(
  `SELECT id, url FROM posts WHERE user_id = ? AND platform = 'linkedin' AND account_id IS NULL ORDER BY synced_at IS NOT NULL, synced_at, id DESC LIMIT ${LI_SCAN}`,
).bind(userId);
// LinkedIn gönderi ölçümü: denenen gönderilerin synced_at'i bugüne çekilir, bulunanların o günkü ölçümü yazılır (aynı gün
// tekrar senkronlanırsa üzerine; gelmeyen alan son ölçülen değerle sürer). Yalnız hesap hâlâ bağlıysa, kimlik aynıysa ve
// kira bizdeyse; gönderi hesaba bağlanmaz (account_id NULL kalır, bağ koparılınca silinmez). edits: postWrites'taki gibi.
function liPostWrites(env, a, externalId, leaseAt, tried, stats, edits = true) {
  const last = k => `COALESCE(json_extract(j.value, '$.${k}'),
           (SELECT s.${k} FROM post_snaps s WHERE s.post_id = p.id AND s.${k} IS NOT NULL ORDER BY s.at DESC LIMIT 1))`;
  return [
    env.DB.prepare(
      `UPDATE posts SET synced_at = datetime('now')
       WHERE user_id = ? AND platform = 'linkedin' AND id IN (SELECT value FROM json_each(?)) AND ${OWN}`,
    ).bind(a.user_id, JSON.stringify(tried), a.id, externalId, leaseAt),
    ...(stats.length ? [env.DB.prepare(
      `INSERT INTO post_snaps (post_id, at, likes, comments, views, reach)
       SELECT p.id, date('now'), ${["likes", "comments", "views", "reach"].map(last).join(", ")}
       FROM json_each(?) j JOIN posts p ON p.id = json_extract(j.value, '$.id') AND p.user_id = ? AND p.platform = 'linkedin'
       WHERE ${OWN}
       ON CONFLICT (post_id, at) DO UPDATE SET likes = excluded.likes, comments = excluded.comments, views = excluded.views,
         reach = excluded.reach${edits ? `
         WHERE NOT EXISTS (SELECT 1 FROM post_edits e WHERE e.post_id = post_snaps.post_id AND e.snap_at = post_snaps.at)` : ""}`,
    ).bind(JSON.stringify(stats), a.user_id, a.id, externalId, leaseAt)] : []),
  ];
}

// Günlük senkron (cron, src/index.js */5 dalı, senkron tiki): bağlı hesaplar günde bir senkronlanır, ölçümler metric_snapshots'a yazılır.
// synctik: senkron parçalara bölünür (fetchParca); çağrı başına en çok `parca` parça (cron 1; varsayılan: hesabın bütün parçaları, her
// biri kendi kirasıyla). Ücretsiz planda çağrı başına 50 dış istek ve 50 D1 sorgusu var: bir çalıştırmada en fazla `max` hesap, parça
// başına sağlayıcı çağrılarının en kötü tahmini (PARCA_COST, yenileme dahil) toplamı en fazla `budget` ve D1 ifadeleri (vade listesi,
// parça başına en kötü SYNC_D1, kirası başkasında olan parça başına kira batch'i) en fazla `d1`. Sığmayan sonraki tike kalır.
// Kira: parça 15 dakikalığına alınır (next_sync_at, imleçli), aynı anda tek senkron olur ve iki senkron aynı refresh token'ı harcamaz.
// Kira ve token tek batch'te okunur (bir D1 çağrısı). Yazım yalnızca kira hâlâ bizdeyse, hesap bağlıysa ve platform kimliği aynıysa
// yapılır; hesap yeniden bağlanınca kira düşer (finishOAuth next_sync_at'i NULL yapar), eski hesabın ölçümü yeni hesaba yazılmaz.
// Parça bitince kira sıradaki parçanın imleciyle hemen vadeli bırakılır (değer: turun başladığı an − 1 sn; sonraki tik alır); son parça
// NEXT.ok ile bırakır: "tam senkron bitince ~1 gün", turun başından sayılır (tur birkaç tike yayıldığı için bitişten sayılsa günlük senkron
// her gün tur süresi kadar kayar, bazı UTC günleri ölçülmezdi); en erken NEXT.changed sonra. Hata ve çakışma (NEXT.fail/changed) turu
// baştan başlatır (imleçsiz vade). Süresi dolmuş kira (parça yarıda kaldı) NEXT.fail sayılır, tur baştan.
// POSTS_ENABLED "1" değilse liste ve li parçası yok (yalnız ölçüm, eskisi gibi gönderisiz).
// En kötü istek sayısı (parça): Instagram liste yenileme + profil + atlama sayfaları (yalnız kimlik) + dilim (+ alan reddinde tekrar),
// ölçüm yenileme + profil + son 12 (+ tekrar) + 12 insights + IG_RETRY + 8 kitle (gönderiler açıkken (synctik5) beş parça: o1, o1b, o1c
// yenileme + profil + son 12 (+ tekrar) + IG_UCTE (4) insights + IG_RETRY, o2 aynı + D1'de izlenmesi olmayanların insights'ı (en çok 12),
// k yenileme + profil + 8 kitle); TikTok liste yenileme + profil + önceki sayfalar + sayfa,
// ölçüm 3; YouTube liste yenileme + kanal + YT_PAGES kimlik sayfası + video parçası, ölçüm yenileme + kanal + son 12 kimlik + sayıları
// + kanalın 9 raporu + YT_VIDEO_CALLS video raporu (gönderiler açıkken: o kanal raporlarıyla, v1/v2 yenileme + kanal + video raporlarının
// yarısı); LinkedIn ölçüm kimlik + takipçi + LI_TOTALS + şirket sayfaları (yenileme yok; gönderiler açıkken o kimlik + takipçi + LI_TOTALS,
// s/s2 kimlik + yetki listesi + sayfa adı + takipçi + ilk gönderi diliminin LI_DILIM_CALLS'ı, sonraki dilimler kimlik + yetki listesi +
// LI_DILIM_CALLS),
// li kimlik + gönderi başına LI_POST_CALLS (bütçeden artan kadar, en çok LI_POSTS; sığmayanlar sırada kalır, synced_at).
// synctik4 (inceleme 4): kimliksiz parçalarda da kimlik payı kalır. Instagram k ve LinkedIn ob/sk/s… onu hata yolundaki kimlik yoklamasında
// harcar (fetchParca yokla); Instagram l2+/o1/o1b ve TikTok l2+ için tahmin bir istek fazla (zararsız: parça yine tek başına koşar)
const PARCA_COST = {
  instagram: {
    liste: k => 4 + Math.ceil(((k - 1) * PARCA_N.instagram) / IG_PAGE), olcum: () => 4 + SAMPLE + IG_RETRY + 8,
    olcum1: () => 4 + IG_UCTE + IG_RETRY, olcum2: () => 4 + SAMPLE + IG_RETRY, kitle: () => 2 + 8,
  },
  tiktok: { liste: k => 2 + k, olcum: () => 3 },
  youtube: { liste: () => 3 + YT_PAGES, olcum: () => 4 + 9 + YT_VIDEO_CALLS, kanal: () => 4 + 9, video1: () => 2 + YT_VIDEO_YARIM, video2: () => 2 + YT_VIDEO_YARIM },
  // synctik3: o kimlik + takipçi + ilk grup, ob… kimlik + grup; sk kimlik + yetki listesi + sayfa adları + sayfa başına takipçi; gönderi
  // dilimi (ilki dahil) kimlik + yetki listesi + LI_DILIM_CALLS
  linkedin: {
    olcum: () => 2 + LI_TOTALS.length + 2 + LI_ORGS * LI_ORG_CALLS,
    toplam: k => (k > PARCA_TOPLAM && k < PARCA_TOPLAM + LI_TOPLAM_SAYI ? 1 + liToplamGrup(k - PARCA_TOPLAM).length : 2 + liToplamGrup(0).length),
    kunye: () => 3 + LI_ORGS, sirket: () => 2 + LI_DILIM_CALLS, sirket2: () => 2 + LI_DILIM_CALLS,
    li: () => 1 + LI_POST_CALLS,
  },
};
export const parcaCost = (p, pc) => PARCA_COST[p]?.[pc.tur]?.(pc.k) ?? NaN;
const NEXT = { ok: "+1435 minutes", fail: "+355 minutes", changed: "+55 minutes" }; // ~1 gün, ~6 saat, ~1 saat
export const SYNC_MIN = Math.min(...Object.entries(PARCA_COST).flatMap(([, c]) => Object.values(c).map(fn => fn(1))));
// Parça başına en kötü D1 ifadesi (9): kira batch'i (kira + token = 2; YouTube ölçüm parçalarında + video listesi, LinkedIn s ve li'de +
// elle eklenen gönderiler (synctik3: sk'de de), Instagram o2'de + bugünkü gönderi izlenmeleri = 3), yenileme, son senkron işareti ve yazım batch'i: liste
// TikTok'ta ad değişikliği + gönderiler + gönderi ölçümleri + (hesabın hiç ölçümü yoksa, l1) geçici ölçüm + kira bırakma (5); ölçüm:
// ölçüm + kitle yaması + son gönderi ölçümleri (Instagram) + kira bırakma (≤ 4); k: ölçümün kitlesi + kira bırakma (2); v1/v2: kitle
// yaması + kira bırakma (2); s: ölçümün kitlesi + şirket gönderileri 2 + kira bırakma (4; sonraki dilimlerde kitle yerine sayfanın gönderi
// sayısı);
// li: synced_at + ölçümler + kira bırakma (3). synctik3 LinkedIn: ob grubun toplamları + kira bırakma (2), sk kitle + kira bırakma (2),
// gönderi dilimi gönderiler 2 + (gönderi sayısı ya da, ilk dilim düştüyse, sayfa çıkarma ya da sayı null) + kira bırakma (≤ 4); TikTok y (kira batch'i 2 +
// yenileme + devam imleci; gönderiler açıkken TikTok l1 yenilemesiz 2 + 1 + 5).
// En kötüsü Instagram o2 (kira batch'i 3 + yenileme + işaret + 4): 9. synctik4: işaret yazım batch'inde (isaretDeyim; o2'nin yazım batch'i
// 4 + 1), ayrı işaret çağrısı yalnız YouTube'da (YouTube parçasının en kötüsü ölçüm: kira batch'i 3 + yenileme + işaret + ≤ 4 = 9; tavan
// aynı kalır)
export const SYNC_D1 = 9;
// Kira: o an + 15 dk − 1 sn ve parça imleci + KIRA_EK; − 1 sn: imleçli değer aynı saniyenin düz değerinden büyük olduğu için vade (≤ now)
// ve "kira 15 dakika içinde" (fetchOlderPosts) karşılaştırmaları düz değerdeki gibi kalır. Parçalar arası: turun başı (t0, zaten − 1 sn,
// geçmişte: hep vadeli) ve sıradaki parça
const KIRA = "strftime('%Y-%m-%d %H:%M:%S', 'now', ?, '-1 seconds') || printf('.%03d', ?)";
const KIRA_SURE_MS = 15 * 6e4;
// synctik4: son senkron işareti (withToken'daki mark'ın başarı yolu: hata silinir, ad ve kapsamlı kimlik tazelenir, uyuşmazlık sayacı
// sıfırlanır) parçanın yazım batch'inde, kira bırakmadan önce (ayrı D1 çağrısı yok; canlıda bağlama çağrısı başına ≈ 0,5 ms CPU). Koşulu
// öteki yazımlarınki (kira bizde, hesap bağlı, kimlik aynı); token koşulu yok: kira bizdeyken token'ı yalnız yayın kuyruğu aynı hesap için
// yenileyebilir, ölçüm yine o hesabın. Kimliksiz parçada ad ve kapsamlı kimlik gelmez (null: eskisi kalır)
const isaretDeyim = (env, a, x, L, m) => env.DB.prepare(
  `UPDATE social_accounts SET error = NULL, handle = COALESCE(?, handle), scoped_id = COALESCE(?, scoped_id), updated_at = datetime('now'), sync_changes = 0
   WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?`,
).bind(m.handle ?? null, m.scoped_id ?? null, a.id, x, L);
const sqlSaat = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// Vadesi gelen hesapların sorgusu (hazır platform yoksa null): önce yarım turu olan (imleçli; başlamış tur önce biter, ölçüm ile gönderi
// listesi arası kısa kalır), sonra hiç senkronlanmamış (NULL), sonra en eski vade
const VADELI = "status = 'connected' AND external_id IS NOT NULL AND (next_sync_at IS NULL OR next_sync_at <= datetime('now'))";
const VADE_SIRA = "COALESCE(length(next_sync_at), 0) <> 23, next_sync_at IS NOT NULL, next_sync_at, id";
export const SENKRON_LISTE_N = 20;
export function syncDueDeyim(env, db = env?.DB) {
  const ready = SYNCED.filter(p => oauthReady(env, p));
  if (!ready.length || !db) return null;
  return db.prepare(
    `SELECT id, user_id, platform, next_sync_at, COALESCE(next_sync_at, connected_at, created_at) AS vade FROM social_accounts
     WHERE ${VADELI} AND platform IN (${ready.map(() => "?").join(", ")})
     ORDER BY ${VADE_SIRA} LIMIT ${SENKRON_LISTE_N}`,
  ).bind(...ready);
}
// synctik3: vade listesinin kendisi de yayın kuyruğunun boşta yoklamasında (publish.js IDLE_SQL l): syncDueDeyim'in satırları, aynı sıra ve
// tavan, platform süzgeci yok (hazır platform syncDue'da süzülür). Senkron tiki böylece vade listesi için ayrı D1 çağrısı yapmaz (yerel ölçümde
// bağlama çağrısı başına ≈ 0,3–0,5 ms CPU) ve index.js vadeli hazır hesap olduğunu blog tikinden önce bilir. Satır: [id, user_id, platform,
// next_sync_at, vade] (json_group_array; sıra alt sorgununki, senkronListe yine sıralar)
export const SENKRON_LISTE_SQL = `(SELECT json_group_array(json_array(id, user_id, platform, next_sync_at, vade)) FROM (SELECT id, user_id, platform,
  next_sync_at, COALESCE(next_sync_at, connected_at, created_at) AS vade FROM social_accounts WHERE ${VADELI} ORDER BY ${VADE_SIRA} LIMIT ${SENKRON_LISTE_N}))`;
// IDLE_SQL'in l sütunu → [{ id, user_id, platform, next_sync_at, vade }] (syncDueDeyim satırları gibi, aynı sırada); okunamazsa null
// (index.js/syncDue bugünkü yol: syncDue kendisi sorar)
const vadeAnahtar = r => [String(r.next_sync_at ?? "").length !== 23 ? 1 : 0, r.next_sync_at != null ? 1 : 0, String(r.next_sync_at ?? ""), r.id];
export function senkronListe(l) {
  let a;
  try { a = typeof l === "string" ? JSON.parse(l) : null; } catch { return null; }
  if (!Array.isArray(a) || a.length > SENKRON_LISTE_N) return null;
  const out = [];
  for (const r of a) {
    if (!Array.isArray(r) || !Number.isInteger(r[0]) || !Number.isInteger(r[1]) || typeof r[2] !== "string") return null;
    out.push({ id: r[0], user_id: r[1], platform: r[2], next_sync_at: r[3] ?? null, vade: r[4] ?? null });
  }
  return out.sort((x, y) => { const p = vadeAnahtar(x), q = vadeAnahtar(y); for (let i = 0; i < 4; i++) if (p[i] !== q[i]) return p[i] < q[i] ? -1 : 1; return 0; });
}
// synctik3 inceleme 6: yoklamanın (publish.js publishTick yoklama) vade listesi → senkronListe'nin dönüşü; s 1 iken çözülür, 0 iken boş,
// bilinmiyorsa null (syncDue kendisi sorar). index.js yalnız senkron dakikasında çağırır (öbür tiklerde JSON ayrıştırması yok)
export const senkronYoklama = yk => (yk?.senkron === 1 ? senkronListe(yk.listeHam) : yk?.senkron === 0 ? [] : null);
// Senkron tikinde koşacak hazır vadeli hesap var mı (index.js: varsa blog tiki bu tik koşmaz; liste senkronListe'nin dönüşü)
export const senkronHazir = (env, liste) => Array.isArray(liste) && liste.some(a => oauthReady(env, a.platform));
// synctik2 (boş senkron tiki): vadeli hesap var mı. syncDueDeyim'in koşulunun üst kümesi (platform süzgeci yok: 0 ise vade listesi kesin
// boş; 1 ise syncDue kendi listesini sorar, bugünkü yol). Yayın kuyruğunun */5 boşta yoklamasına (publish.js IDLE_SQL) sütun olarak katılır:
// senkron tikinde vadeli hesap yoksa index.js syncDue'yu hiç çağırmaz (ayrı D1 çağrısı, vade listesi, token anahtarı yok). Kanıt (PR.md):
// boş senkron dalı yerelde soğuk ≈ 0,5–0,9 ms (D1 çağrısı ≈ 0,3, anahtar çözme ×4, ilk derleme), turun kalanı dakika 30/40'ta aynı
export const SENKRON_VADE_SQL = `EXISTS (SELECT 1 FROM social_accounts WHERE ${VADELI})`;
// Ertelenen hesap bu kadar süredir vadesi geçmişse "sync deferred" kaydı düşülür (açlık işareti: hesap hiçbir tikin bütçesine sığmıyor).
// Olağan erteleme (sonraki tik alır) kayıtsız: yalıtılmış sürecin ilk console.log'u soğuk yalıtımda ≈ 1 ms CPU.
// Vade: next_sync_at; NULL ise (yeni bağlanmış ya da yeniden bağlanmış, hiç senkronlanmamış) bağlanma anı (connected_at, yoksa created_at;
// sorgudaki vade sütunu): bütçeye hiç sığmayan yeni hesap da 6 saat sonra kayda düşer. Vade okunamazsa kayıt yok.
export const SYNC_GECIKME_MS = 6 * 36e5;
const vadeMs = v => (v ? Date.parse(String(v).replace(" ", "T") + "Z") : NaN);
const hesapVade = a => vadeMs(a?.vade ?? a?.next_sync_at);
const PL_KOD = { instagram: "ig", tiktok: "tt", youtube: "yt", linkedin: "li" };
// synctik3: LinkedIn şirket sayfası parçaları (künye + gönderi dilimleri; kira batch'inde elle eklenen gönderiler okunur, sonraki li)
const LI_SAYFA = ["kunye", "sirket", "sirket2"];
// synctik3: bayat token'ı parçadan ayrı tikte yenilenen platformlar (gönderiler açıkken). Yalnız TikTok: token 24 saatlik, günlük turun ilk
// parçası her gün yeniler (canlı 26.12 tt l1 14 ms; yerelde yenileme ≈ 1,2 ms). Instagram (60 gün) ve YouTube (ytreauth) aynen
const YENILEME_AYRI = ["tiktok"];
// Dönüş: { synced (turu biten hesap), ara (kaydedilen ara parça), failed, changed, busy, deferred, sub, d1, pl, iz }. sub/d1 (Faz 13):
// harcanan alt istek ve D1 sorgusu. pl: son kiralanan hesabın platform kodu, iz: denenen parçalar "<parça>><sonraki|ok|x>" (gözlem satırı)
// liste (synctik3): yayın kuyruğunun boşta yoklamasında okunmuş vade listesi (senkronListe; ayrı D1 çağrısı yok). Verilmezse ya da
// hazır platformu süzülünce boş kalıp tavanı dolu geldiyse (sığmayan hazır hesap olabilir) syncDue kendisi sorar
export async function syncDue(env, f = fetch, { budget = 40, max = 5, d1 = 50, parca = Infinity, now = Date.now(), liste = null } = {}) {
  const out = { synced: 0, ara: 0, failed: 0, changed: 0, busy: 0, deferred: 0, sub: 0, d1: 0, pl: "", iz: [] };
  if (budget < SYNC_MIN || max < 1 || parca < 1 || d1 < 1 + SYNC_D1) return out;
  let results = Array.isArray(liste) ? liste.filter(a => oauthReady(env, a?.platform)) : null, used = 0;
  if (results && !results.length && liste.length < SENKRON_LISTE_N) return out;
  if (!results?.length) {
    const st = syncDueDeyim(env);
    if (!st) return out;
    ({ results = [] } = await st.all());
    used = 1;
  }
  const posts = env.POSTS_ENABLED === "1";
  let spent = 0, picked = 0, gecikmis = 0;
  const YT_OLCUM = ["kanal", "video1", "video2"];
  // Bir parça: → sıradaki parça numarası ya da null (tur bitti, başarısız, çakıştı ya da meşgul). tur.t0: turun başladığı an (− 1 sn;
  // turun ilk parçasında kiradan kurulur, sonrakiler onu taşır)
  const adim = async (a, pc, cost, ilk, tur) => {
    const ek = !posts ? null : YT_OLCUM.includes(pc.tur) ? ytItemsDeyim(env, a, pc.tur !== "kanal")
      : LI_SAYFA.includes(pc.tur) || pc.tur === "li" ? liDueDeyim(env, a.user_id) : pc.tur === "olcum2" ? igGunlukDeyim(env, a) : null;
    const kira = env.DB.prepare(
      `UPDATE social_accounts SET next_sync_at = ${KIRA}
       WHERE id = ? AND status = 'connected' AND (next_sync_at IS NULL OR next_sync_at <= datetime('now')) RETURNING next_sync_at`,
    ).bind("+15 minutes", pc.k + KIRA_EK, a.id);
    const deyim = [kira, tokenDeyim(env, a.user_id, a.platform), ...(ek ? [ek] : [])];
    used += deyim.length;
    const [kr, tr, er] = await env.DB.batch(deyim);
    const lease = kr?.results?.[0];
    const row = tr?.results?.[0] ?? null;
    // synctik3: TikTok'ta bayat token (24 saatlik; her gün turun ilk parçasında) parçadan ayrı bir tikte yenilenir (y; parça sonraki tikte
    // aynı imleçle). Yenileme hatası withToken'ın aynı yolundan (kaliciYetki, IKI_TUR)
    const yenile = posts && YENILEME_AYRI.includes(a.platform) && !!row?.stale;
    let kod = yenile ? "y" : parcaKod(pc);
    // inceleme 8: kira alınamadıysa yenileme denenmedi → parçanın kodu
    if (!lease) { out.busy++; out.iz.push(`${parcaKod(pc)}>x`); return null; }
    if (ilk) picked++;
    out.pl = PL_KOD[a.platform] || "x";
    spent += cost;
    used += SYNC_D1 - deyim.length;
    if (!tur.t0) tur.t0 = sqlSaat(vadeMs(String(lease.next_sync_at).slice(0, 19)) - KIRA_SURE_MS);
    const release = next => env.DB.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', ?) WHERE id = ? AND next_sync_at = ?")
      .bind(next, a.id, lease.next_sync_at);
    const devam = k => env.DB.prepare("UPDATE social_accounts SET next_sync_at = ? || printf('.%03d', ?) WHERE id = ? AND next_sync_at = ?")
      .bind(tur.t0, k, a.id, lease.next_sync_at);
    // Tur bitti: ok vadesi turun başından (+ 1 sn: t0 − 1 sn idi), en erken NEXT.changed sonra (tur aç kalıp uzadıysa).
    // hsux12: son (0061 var) → aynı UPDATE'te last_sync_at = şimdi (panelin "Son eşitleme"si; ayrı D1 çağrısı yok). Yalnız burada yazılır:
    // turun bütün parçaları başarılı ve kira hâlâ bizde (karşılaştır-yaz); hata, çakışma ve ara parça yazmaz; yeniden bağlama şimdiye çekmez (finishOAuth yalnız korur ya da sıfırlar)
    const bitir = son => env.DB.prepare(`UPDATE social_accounts SET next_sync_at = MAX(datetime(?, ?, '+1 seconds'), datetime('now', ?))${son ? ", last_sync_at = datetime('now')" : ""} WHERE id = ? AND next_sync_at = ?`)
      .bind(tur.t0, NEXT.ok, NEXT.changed, a.id, lease.next_sync_at);
    // synctik2: elle eklenen LinkedIn gönderileri yalnız li parçasında süzülür (adres ayrıştırması); şirket sayfası parçası yalnız "var mı"ya
    // bakar (ilk okunabilen satırda durur)
    let liPosts = [];
    if (pc.tur === "li") {
      liPosts = (er?.results || []).filter(r => liPostRef(r.url)).slice(0, Math.max(1, Math.min(LI_POSTS, Math.floor((budget - spent + cost - 1) / LI_POST_CALLS))));
      spent += Math.max(0, liPosts.length - 1) * LI_POST_CALLS;
    }
    // synctik4: ayrı tikteki yenilemenin devam imleci token yazımıyla aynı batch'te, yeni token'a bağlı (withToken devamY)
    // synctik4 inceleme 3: YouTube'un başarı yolu değişmez (kapsam: YT dilimleri aynen): işareti withToken'daki ayrı mark yazar (token koşullu)
    const isaretBatch = a.platform !== "youtube";
    const devamY = enc => env.DB.prepare(
      `UPDATE social_accounts SET next_sync_at = ? || printf('.%03d', ?) WHERE id = ? AND next_sync_at = ?
         AND EXISTS (SELECT 1 FROM oauth_tokens WHERE user_id = ? AND platform = ? AND access_token = ?)`,
    ).bind(tur.t0, pc.k, a.id, lease.next_sync_at, a.user_id, a.platform, enc);
    let m;
    try {
      m = await syncAccount(env, a.user_id, a.platform, f, {
        parca: pc, liPosts, ytItems: YT_OLCUM.includes(pc.tur) ? er?.results || [] : [],
        igGunluk: pc.tur === "olcum2" ? er?.results || [] : [], row, yenile, isaretSonra: isaretBatch, devamY: yenile ? devamY : null,
        // synctik4: turun ortasındaki kimliksiz parçalar (kimliksizMi) kimlik isteği yerine kira batch'inde okunan kimliği kullanır
        kimlik: row?.external_id ?? null,
      });
    } catch (e) {
      const changed = e instanceof ProviderError && e.code === "changed";
      out[changed ? "changed" : "failed"]++;
      out.iz.push(`${kod}>x`);
      // REAUTH'ta sağlayıcının kodu da (detail, ör. 400:invalid_grant): hesap bundan sonra seçilmez, yeniden bağlanana kadar
      console.log("sync", a.platform, e instanceof ProviderError ? e.code : "error", ...(e?.code === REAUTH ? [e.detail ?? ""] : []));
      await release(changed ? NEXT.changed : NEXT.fail).run();
      return null;
    }
    if (m?.yenilendi) {
      // Yalnız token yenilendi: aynı parça sonraki tikte (devam imleci aynı; yazım yok). synctik4: devam token yazımının batch'inde koştu
      if (!(m.devam ?? (await devam(pc.k).run())?.meta?.changes)) { out.changed++; out.iz.push(`${kod}>x`); return null; }
      out.ara++;
      out.iz.push(`${kod}>${parcaKod(pc)}`);
      return pc.k;
    }
    // Yenilenen token kısa ömürlüyse parça aynı tikte koştu (inceleme 3): satırda parçanın kodu
    kod = parcaKod(pc);
    const sonraki = sonrakiParca(pc, { more: m.more, ikinci: m.ikinci, li: LI_SAYFA.includes(pc.tur) && (er?.results || []).some(r => liPostRef(r.url)) });
    const olcumYaz = ["olcum", "olcum2", "kanal", "toplam"].includes(pc.tur) && !pc.g;
    // Kitlesi sonraki parçada gelen ölçüm (Instagram o2 → k, LinkedIn o → sk): o güne kadar bir önceki ölçümün kitlesini taşır (panel
    // arada boş kitle göstermez) ve o günün oauth satırının yerine geçer (kitle parçası düşüp tur baştan koşunca aynı güne ikinci satır yok).
    // synctik3: LinkedIn o'da sonraki grupların toplamları da bir öncekinden (ob… yazana kadar)
    const kitleSonra = pc.tur === "olcum2" || pc.tur === "toplam";
    const oncekiToplam = k => pc.tur === "toplam" && m.totals && !(k in m.totals);
    const L = lease.next_sync_at, x = m.external_id;
    const gonderi = posts && m.posts?.length ? JSON.stringify(m.posts) : null;
    // post_edits yoksa (0012 uygulanmamış) batch isolate başına bir kez onsuz tekrarlanır; tekrar D1 bütçesine sayılır,
    // sığmazsa hata (failed, kira 15 dakikada düşer, sonraki tik aynı parçayı koşulsuz yazar). hsux12: last_sync_at yoksa (0061
    // uygulanmamış; yalnız turun son parçası sütuna dokunur) aynı biçimde bir kez sütunsuz tekrarlanır (kolonOr), tekrar yine bütçeye sayılır
    const yazFits = n => used + n <= d1 && (used += n, true);
    const deyimler = (ed, son) => [
      // Ölçüm o günün geçici satırının (l1, posts_sampled NULL) ya da kitleSonra'da o günün oauth satırının yerine geçer (aynı id, REPLACE)
      ...(olcumYaz ? [env.DB.prepare(
        `INSERT OR REPLACE INTO metric_snapshots (id, account_id, source, followers, avg_views, avg_likes, avg_comments, posts_sampled, audience,
           ${LI_TOTALS.map(([k]) => `total_${k}`).join(", ")})
         SELECT (SELECT MAX(o.id) FROM metric_snapshots o WHERE o.account_id = social_accounts.id AND o.source = 'oauth'
             AND o.taken_at >= date('now')${kitleSonra ? "" : " AND o.posts_sampled IS NULL"}),
           id, 'oauth', ?, ?, ?, ?, ?, ${kitleSonra ? "(SELECT o.audience FROM metric_snapshots o WHERE o.account_id = social_accounts.id ORDER BY o.id DESC LIMIT 1)" : "?"},
           ${LI_TOTALS.map(([k]) => (oncekiToplam(k) ? `(SELECT o.total_${k} FROM metric_snapshots o WHERE o.account_id = social_accounts.id AND o.source = 'oauth' ORDER BY o.id DESC LIMIT 1)` : "?")).join(", ")}
         FROM social_accounts
         WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?`,
      ).bind(m.followers, m.avg_views, m.avg_likes, m.avg_comments, m.posts_sampled, ...(kitleSonra ? [] : [m.audience ? JSON.stringify(m.audience) : null]),
        ...LI_TOTALS.filter(([k]) => !oncekiToplam(k)).map(([k]) => m.totals?.[k] ?? null), a.id, x, L)] : []),
      // synctik3 LinkedIn ob…: grubun toplamları turun ölçümüne (o'nun yazdığı, hesabın en son oauth ölçümü)
      ...(pc.tur === "toplam" && pc.g && m.totals ? [env.DB.prepare(
        `UPDATE metric_snapshots SET ${Object.keys(m.totals).map(k => `total_${k} = ?`).join(", ")}
         WHERE id = (SELECT MAX(id) FROM metric_snapshots WHERE account_id = ? AND source = 'oauth')
           AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?)`,
      ).bind(...Object.values(m.totals), a.id, a.id, x, L)] : []),
      // Hesabın hiç ölçümü yoksa (yeni bağlanmış) l1 profilin takipçisiyle geçici satır: panel turun sonunu beklemez; ölçüm parçası
      // aynı günse onun yerine geçer
      ...(pc.tur === "liste" && pc.k === 1 && m.followers != null ? [env.DB.prepare(
        `INSERT INTO metric_snapshots (account_id, source, followers)
         SELECT id, 'oauth', ? FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?
           AND NOT EXISTS (SELECT 1 FROM metric_snapshots WHERE account_id = ?)`,
      ).bind(m.followers, a.id, x, L, a.id)] : []),
      // Instagram k, LinkedIn sk: turun ölçümüne (o2/o'nun yazdığı, hesabın en son oauth ölçümü) kitle
      ...(pc.tur === "kitle" || pc.tur === "kunye" ? [env.DB.prepare(
        `UPDATE metric_snapshots SET audience = ?
         WHERE id = (SELECT MAX(id) FROM metric_snapshots WHERE account_id = ? AND source = 'oauth')
           AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?)`,
      ).bind(m.audience ? JSON.stringify(m.audience) : null, a.id, a.id, x, L)] : []),
      // Gönderi dilimleri (synctik2 sb…, s2b…; synctik3: ilk dilim de): dilimin gönderileri kitledeki aynı sayfanın gönderi sayısına eklenir
      // (sk sıfırdan yazar; dilimlerin toplamı tek listedeki sayıyla aynı); sayfa kitlede yoksa (sk orgs_err yazdı) dokunulmaz
      ...(m.org_say ? [env.DB.prepare(
        `UPDATE metric_snapshots SET audience = json_set(audience,
           (SELECT '$.orgs[' || o.key || '].posts' FROM json_each(audience, '$.orgs') o WHERE json_extract(o.value, '$.id') = ?1),
           (SELECT COALESCE(json_extract(o.value, '$.posts'), 0) + ?2 FROM json_each(audience, '$.orgs') o WHERE json_extract(o.value, '$.id') = ?1))
         WHERE id = (SELECT MAX(id) FROM metric_snapshots WHERE account_id = ?3 AND source = 'oauth')
           AND json_valid(audience) AND json_type(audience, '$.orgs') = 'array'
           AND EXISTS (SELECT 1 FROM json_each(audience, '$.orgs') o WHERE json_extract(o.value, '$.id') = ?1)
           AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ?3 AND status = 'connected' AND external_id = ?4 AND next_sync_at = ?5)`,
      ).bind(String(m.org_say.id), m.org_say.posts, a.id, x, L)] : []),
      // synctik3: sayfanın ilk dilimi alınamadı → sayfa kitleden çıkar (tek listede alınamayan sayfa listelenmez); inceleme 4: kitledeki son
      // sayfaysa (her iki sayfa da alınamadı) kitle {orgs_err} olur, tek listede bütün sayfalar düşünce olduğu gibi ("sayfa yok" değil)
      ...(m.org_sil ? [env.DB.prepare(
        `UPDATE metric_snapshots SET audience = CASE WHEN json_array_length(audience, '$.orgs') <= 1 THEN json_object('orgs_err', ?5)
           ELSE json_remove(audience, (SELECT '$.orgs[' || o.key || ']' FROM json_each(audience, '$.orgs') o WHERE json_extract(o.value, '$.id') = ?1)) END
         WHERE id = (SELECT MAX(id) FROM metric_snapshots WHERE account_id = ?2 AND source = 'oauth')
           AND json_valid(audience) AND json_type(audience, '$.orgs') = 'array'
           AND EXISTS (SELECT 1 FROM json_each(audience, '$.orgs') o WHERE json_extract(o.value, '$.id') = ?1)
           AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ?2 AND status = 'connected' AND external_id = ?3 AND next_sync_at = ?4)`,
      ).bind(String(m.org_sil.id), a.id, x, L, String(m.org_sil.err))] : []),
      // synctik3 inceleme 4: ilk dilimde yetki listesi alınamadı → kitlede o sıradaki sayfanın gönderi sayısı null ("alınamadı"; sk'nin 0'ı kalmaz)
      ...(m.org_belirsiz != null ? [env.DB.prepare(
        `UPDATE metric_snapshots SET audience = json_set(audience, ?1 || '.posts', NULL)
         WHERE id = (SELECT MAX(id) FROM metric_snapshots WHERE account_id = ?2 AND source = 'oauth')
           AND json_valid(audience) AND json_type(audience, ?1) = 'object'
           AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ?2 AND status = 'connected' AND external_id = ?3 AND next_sync_at = ?4)`,
      ).bind(`$.orgs[${m.org_belirsiz ? 1 : 0}]`, a.id, x, L)] : []),
      ...(gonderi && a.platform === "tiktok" ? [ttRename(env, a, x, L, gonderi)] : []),
      ...(gonderi ? postWrites(env, a, x, L, gonderi, m.posts_recent, ed, olcumJson(m.posts)) : []),
      // Ölçüm parçası: son gönderilerin kitlesi (Instagram insights'ı, YouTube video kitlesi) ve Instagram'da günün izlenme/erişimi
      ...(posts && m.yama?.length ? [audYama(env, a, x, L, JSON.stringify(m.yama.map(y => ({ url: y.url, audience: y.audience }))))] : []),
      ...(posts && m.yama?.length && a.platform === "instagram" ? [postWrites(env, a, x, L, "[]", m.yama.length, ed, olcumJson(m.yama))[1]] : []),
      ...(m.li_tried?.length ? liPostWrites(env, a, x, L, m.li_tried, m.li_posts, ed) : []),
      ...(isaretBatch ? [isaretDeyim(env, a, x, L, m)] : []),
      sonraki === null ? bitir(son) : devam(sonraki),
    ];
    const yaz = await kolonOr("last_sync_at", son => batchOr(env, "post_edits", ed => deyimler(ed, son && sonraki === null), yazFits),
      () => sonraki === null && yazFits(deyimler(!MISSING.post_edits, false).length));
    // Ölçüm parçasında ölçümün kendisi, ötekilerde kira bırakma: 0 satır = kira başkasına geçti (ölçüm/gönderi yazılmadı)
    if (!(olcumYaz ? yaz[0] : yaz.at(-1))?.meta?.changes) { out.changed++; out.iz.push(`${kod}>x`); return null; }
    out[sonraki === null ? "synced" : "ara"]++;
    out.iz.push(`${kod}>${sonraki === null ? "ok" : parcaKod(parcaOf(a.platform, sonraki, posts))}`);
    return sonraki;
  };
  for (const a of results) {
    let k = parcaNo(a.next_sync_at);
    if (k >= KIRA_EK) {
      // Süresi dolmuş kira: parça yarıda kaldı (yalıtım CPU/süre sınırında öldü ya da D1 hatası). Aynı parçayı hemen yeniden denemek kesin
      // yinelenen bir ölümde sonsuz döngü olurdu: NEXT.fail, tur baştan (karşılaştır-yaz: kira o değerdeyse)
      if (used + 1 > d1) { out.deferred++; continue; }
      used++;
      const pc = parcaOf(a.platform, k - KIRA_EK, posts);
      try {
        const r = await env.DB.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', ?) WHERE id = ? AND next_sync_at = ?")
          .bind(NEXT.fail, a.id, a.next_sync_at).run();
        if (r?.meta?.changes) { out.failed++; out.iz.push(`${parcaKod(pc)}>x`); }
      } catch (e) { console.log("sync", a.platform, "db", e?.message?.slice(0, 80)); }
      continue;
    }
    // Yarım tur (devam imleci): turun başı değerin kendisi; imleçsizse ilk parçanın kirasından
    const tur = { t0: k > 0 ? String(a.next_sync_at).slice(0, 19) : null };
    for (let i = 0; i < parca; i++) {
      const pc = parcaOf(a.platform, k, posts), cost = parcaCost(a.platform, pc), ilk = i === 0;
      if (!Number.isFinite(cost) || (ilk && picked >= max) || spent + cost > budget || used + SYNC_D1 > d1) {
        if (ilk) {
          out.deferred++;
          if (now - hesapVade(a) > SYNC_GECIKME_MS) gecikmis++;
        }
        break;
      }
      let sonraki = null;
      try { sonraki = await adim(a, pc, cost, ilk, tur); } catch (e) {
        out.failed++;
        out.iz.push(`${parcaKod(pc)}>x`);
        console.log("sync", a.platform, "db", e?.message?.slice(0, 80));
      }
      if (sonraki === null) break;
      k = sonraki;
    }
  }
  if (gecikmis) console.log("sync deferred", out.deferred, "gecikmis", gecikmis); // olağan erteleme kayıtsız, sonraki tikte
  out.sub = spent; out.d1 = used;
  return out;
}

// Daha eski gönderi listesi olan senkron platformları (LinkedIn'de gönderi listesi yok); POST /app/posts/older da bununla
// doğrular, platform reddi istek sınırına sayılmaz
export const OLDER_SYNCED = SYNCED.filter(p => API[p].older);

// Daha eski gönderiler (panelde "Daha eski gönderileri getir"): senkron her hesaptan en yeni ~200 gönderiyi alır; bu
// istek bağlı hesabın listesini baştan yürür (TikTok'ta bu hesaptan aktarılmış en eski gönderinin gününden geriye) ve
// henüz aktarılmamış en çok OLDER gönderiyi (kullanıcının MAX_POSTS sınırına kadar) postWrites ile yazar. Ölçüm ve
// kitle yazılmaz. Senkronla aynı kira: vadesi 15 dakika içindeyse (senkron ya da başka istek sürüyor) "busy"; bitince
// eski vade geri konur, günlük senkron kaymaz. İstek sayısı en kötü: yenileme + profil + OLDER_PAGES liste sayfası
// (Instagram'da + alan reddinde tekrar, YouTube'da + 4 video parçası): Instagram 27, TikTok 26, YouTube 30.
// Aynı platformda aynı bağlantıyla elle girilmiş (account_id NULL) gönderi atlanmaz: listede gelirse postWrites onu
// sahiplenir (yeni satır eklemez, sınıra yaklaştırmaz). Dönüş: {added (yeni eklenen ya da sahiplenilen gönderi sayısı),
// more (listede daha eski var), full (sınıra ulaşıldı)}.
export async function fetchOlderPosts(env, userId, p, f = fetch) {
  if (!OLDER_SYNCED.includes(p)) throw new ProviderError("no_api");
  if (!oauthReady(env, p)) throw new ProviderError("not_configured");
  const acc = await env.DB.prepare(
    `SELECT id, external_id, next_sync_at FROM social_accounts
     WHERE user_id = ? AND platform = ? AND status = 'connected' AND external_id IS NOT NULL`,
  ).bind(userId, p).first();
  if (!acc) throw new ProviderError("not_connected");
  const { results: rows = [] } = await env.DB.prepare("SELECT url, date, account_id, platform FROM posts WHERE user_id = ?").bind(userId).all();
  const want = Math.min(OLDER, MAX_POSTS - rows.length);
  if (want <= 0) throw new ProviderError("full");
  const adopt = new Set(rows.filter(r => r.account_id == null && r.platform === p).map(r => r.url));
  const known = new Set(rows.map(r => r.url).filter(u => !adopt.has(u)));
  const oldest = rows.filter(r => r.account_id === acc.id).map(r => r.date).sort()[0] || null;
  const lease = await env.DB.prepare(
    `UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')
     WHERE id = ? AND status = 'connected' AND next_sync_at IS ?
       AND NOT COALESCE(next_sync_at > datetime('now') AND next_sync_at <= datetime('now', '+15 minutes'), 0)
     RETURNING next_sync_at`,
  ).bind(acc.id, acc.next_sync_at).first();
  if (!lease) throw new ProviderError("busy");
  try {
    const m = await withToken(env, userId, p, f, async access => {
      const pr = await API[p].profile(access, f);
      return { external_id: extId(pr.external_id), handle: cleanHandle(pr.handle), ...(await API[p].older(access, f, pr, { known, adopt, want, oldest })) };
    });
    if (!m.posts.length) return { added: 0, more: false, full: false };
    const [ins] = await batchOr(env, "post_edits", ed => postWrites(env, { id: acc.id, user_id: userId, platform: p }, m.external_id, lease.next_sync_at, JSON.stringify(m.posts), 0, ed));
    const added = ins.meta?.changes || 0;
    if (!added) throw new ProviderError("changed"); // kira düştü (hesap yeniden bağlandı) ya da sınır araya giren aktarımla doldu
    const adopted = m.posts.filter(x => adopt.has(x.url)).length; // satırı zaten rows'ta sayılı
    return { added, more: m.more, full: rows.length + Math.max(0, added - adopted) >= MAX_POSTS };
  } finally {
    await env.DB.prepare("UPDATE social_accounts SET next_sync_at = ? WHERE id = ? AND next_sync_at = ?")
      .bind(acc.next_sync_at, acc.id, lease.next_sync_at).run().catch(() => {});
  }
}

// Gönderinin kendi kitlesi istenince (POST /app/posts/:id/audience) çağrı yapılmayacaksa nedeni: hikâye, elle girilen
// gönderi ve TikTok desteklenmez; YouTube'da YT_NEW_DAYS günden yeni video too_new; dünden beri ölçülmüşse fresh
export function postAudSkip(post, aud) {
  if (!["youtube", "instagram"].includes(post.platform) || post.account_id == null || post.type === "story") return "unsupported";
  const y = day(1);
  if (post.platform === "youtube") {
    if (post.date > day(YT_NEW_DAYS)) return "too_new";
    return aud?.watch?.at >= y && aud?.sources?.at >= y ? "fresh" : null;
  }
  return aud?.ig?.at >= y && typeof aud?.comments_off === "boolean" ? "fresh" : null;
}
// Tek videonun kitlesi: izlenme özeti, abonelerin izlenmesi ve ytVideo raporları; liste dışı olduğu bilinmiyorsa önce
// video durumu sorulur. En çok 7 istek (profil ve yenilemeyle 9). Özet alınamazsa null.
async function ytPostAud(token, f, post, stored, few) {
  const id = new URL(post.url).searchParams.get("v");
  let unlisted = stored?.unlisted;
  if (typeof unlisted !== "boolean") {
    const [v] = await API.youtube.videos(token, f, [id]);
    if (!v?.post) return null;
    unlisted = v.unlisted;
  }
  const at = day(0), from = prev(post.date), to = day(1);
  const q = extra => ytReport(f, token, { ids: "channel==MINE", startDate: from, endDate: to, filters: `video==${id}`, ...extra });
  const [tot, subs, rest] = await Promise.all([
    q({ metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained" }),
    q({ dimensions: "subscribedStatus", metrics: "views" }),
    ytVideo(f, token, id, from, to, at, unlisted || few),
  ]);
  if (!tot.rows) return null;
  const watch = ytWatch(tot.rows[0] || {}, at, from, to);
  if (subs.rows) watch.sub_views = whole(subs.rows.find(r => r.subscribedStatus === "SUBSCRIBED")?.views) ?? 0;
  if (rest.demo) rest.demo.views = watch.views;
  return { unlisted, watch, ...rest };
}
// Tek Instagram gönderisinin kitlesi: medya kimliği kayıtlıysa doğrudan (bağlantısı tutmalı; is_comment_enabled
// reddedilirse onsuz), yoksa liste yürünür; sonra insights (igInsights). Bulunamazsa ya da hikâyeyse null.
const IG_ONE = "id,permalink,media_type,media_product_type,is_comment_enabled,comments_count,like_count,timestamp";
async function igPostAud(token, f, post, stored) {
  const same = m => typeof m?.permalink === "string" && m.permalink.trim() === post.url;
  let m;
  if (typeof stored?.mid === "string" && /^\w{1,64}$/.test(stored.mid)) {
    const one = fields => json(f, igUrl(stored.mid, { fields, access_token: token }));
    m = await one(IG_ONE).catch(e => e instanceof ProviderError && e.code.startsWith("400:") ? one(IG_ONE.replace(",is_comment_enabled", "")) : Promise.reject(e));
    if (!same(m)) return null;
  } else m = (await API.instagram.media(token, f, IG_PAGES, list => list.some(same))).find(same);
  if (!m || !igKind(m)) return null;
  const [n] = await igInsights(token, f, [m]);
  return igItem(m, n).post?.audience ?? null;
}
// Gönderinin kendi kitlesini sağlayıcıdan alıp kayıtlı kitleyle birleştirir (mergeAud). Hesap bağlı ve gönderi o hesabın
// olmalı (yoksa not_connected); senkronla çakışmamak için fetchOlderPosts'un kirası alınır (yoksa busy), bitince eski
// vade geri konur. Yazım kitle, hesap ve kira değişmediyse olur (yoksa changed). Dönüş: birleşmiş kitle.
export async function fetchPostAudience(env, userId, post, f = fetch) {
  const p = post.platform;
  // postAudSkip'teki gibi yalnız YouTube ve Instagram: SYNCED'deki TikTok ve LinkedIn'in gönderi kitlesi yok
  if (!["youtube", "instagram"].includes(p)) throw new ProviderError("no_api");
  if (!oauthReady(env, p)) throw new ProviderError("not_configured");
  const acc = await env.DB.prepare(
    `SELECT id, external_id, next_sync_at FROM social_accounts
     WHERE user_id = ? AND platform = ? AND status = 'connected' AND external_id IS NOT NULL`,
  ).bind(userId, p).first();
  if (!acc || acc.id !== post.account_id) throw new ProviderError("not_connected");
  const lease = await env.DB.prepare(
    `UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')
     WHERE id = ? AND status = 'connected' AND next_sync_at IS ?
       AND NOT COALESCE(next_sync_at > datetime('now') AND next_sync_at <= datetime('now', '+15 minutes'), 0)
     RETURNING next_sync_at`,
  ).bind(acc.id, acc.next_sync_at).first();
  if (!lease) throw new ProviderError("busy");
  try {
    const stored = parseAudience(post.audience);
    // Kanal "few" ise (son ölçüm) yaş/cinsiyet/ülke istenmez
    const few = p === "youtube" && parseAudience((await env.DB.prepare(
      "SELECT audience FROM metric_snapshots WHERE account_id = ? ORDER BY taken_at DESC, id DESC LIMIT 1").bind(acc.id).first())?.audience)?.reason === "few";
    const m = await withToken(env, userId, p, f, async access => {
      const pr = await API[p].profile(access, f);
      const aud = await (p === "youtube" ? ytPostAud : igPostAud)(access, f, post, stored, few).catch(() => null);
      return { external_id: extId(pr.external_id), handle: cleanHandle(pr.handle), aud };
    });
    if (!m.aud) throw new ProviderError("upstream");
    const row = await env.DB.prepare(
      `UPDATE posts SET audience = ? WHERE id = ? AND user_id = ? AND account_id = ? AND audience IS ?
         AND EXISTS (SELECT 1 FROM social_accounts WHERE id = ? AND status = 'connected' AND external_id = ? AND next_sync_at = ?)
       RETURNING audience`,
    ).bind(JSON.stringify(mergeAud(stored, m.aud)), post.id, userId, acc.id, post.audience ?? null, acc.id, m.external_id, lease.next_sync_at).first();
    if (!row) throw new ProviderError("changed");
    return parseAudience(row.audience);
  } finally {
    await env.DB.prepare("UPDATE social_accounts SET next_sync_at = ? WHERE id = ? AND next_sync_at = ?")
      .bind(acc.next_sync_at, acc.id, lease.next_sync_at).run().catch(() => {});
  }
}

// ---- Sağlayıcı dönüşü: GET /oauth/<platform>/callback?code=…&state=… ----

const page = (body, status) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
const redirect = to => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
// hsux2 (VE-7): geçersiz ya da süresi dolmuş dönüş için iki dilli en küçük HTML. Sabit metin: adresten (state, code, error…)
// gelen hiçbir değer yazılmaz; betik ve stil yok (CSP default-src 'none'), renk şeması tarayıcıdan. Sayfa api alan adından
// açıldığı için bağlantılar mutlak: SMC Bağlantılar sayfası (sites.js sabit tablosu, TR + EN). Hangi sitenin akışı olduğu
// bilinmez (state yok ya da süresi dolmuş); brandcorner.co panelinin akışı da aynı sayfayı görür.
const SMC_BACK = "https://app.socialmediacorner.co";
const EXPIRED_HTML = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<title>Bağlanma isteği geçersiz · Connection request no longer valid</title>
</head>
<body>
<main>
<section>
<h1>Bu bağlanma isteği artık geçerli değil</h1>
<p>İsteğin süresi dolmuş ya da daha önce kullanılmış. Hesabını Bağlantılar sayfasından yeniden bağlayabilirsin.</p>
<p><a href="${SMC_BACK}${backPath("app.socialmediacorner.co", "tr")}">Panele dön</a></p>
</section>
<section lang="en">
<h2>This connection request is no longer valid</h2>
<p>It has expired or was already used. You can connect your account again from the Connections page.</p>
<p><a href="${SMC_BACK}${backPath("app.socialmediacorner.co", "en")}">Back to panel</a></p>
</section>
</main>
</body>
</html>
`;
const expired = () => new Response(EXPIRED_HTML, { status: 400, headers: {
  "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
} });
// hsux2 (VE-16): yalnız kullanıcının reddi "denied" (Instagram/Google/TikTok access_denied; LinkedIn iptal kodları). Öbür error
// değerleri (server_error, temporarily_unavailable, invalid_scope …) ve kodsuz dönüş "error": panel "izin vermedin" demesin.
const DENIED = new Set(["access_denied", "user_cancelled_login", "user_cancelled_authorize"]);

// Callback hiçbir hesabı bağlamaz. Sağlayıcının kodunu şifreli saklar, state'i tek kullanımlık bir bilete
// çevirir ve paneli <return_to>?oauth=<p>&result=pending#ticket=<bilet> adresine gönderir (brandcorner /panel; bilet sunucu
// loglarına ve Referer'a düşmesin diye fragment'ta). Red: result=denied; sağlayıcı hatası ya da kodsuz dönüş: result=error.
// State ikinci kez kullanılamaz; geçersiz/süresi dolmuş state iki dilli hata sayfası (expired).
export async function oauthCallback(req, url, env) {
  const p = /^\/oauth\/([a-z]+)\/callback$/.exec(url.pathname)?.[1];
  if (req.method !== "GET" || !OAUTH.includes(p)) return page("Bulunamadı", 404);
  if (!metricsEnabled(env) || !oauthReady(env, p)) return page(NOT_CONFIGURED, 503);
  const state = url.searchParams.get("state") || "";
  if (!TOKEN_RE.test(state)) return expired();
  const hash = await sha256(state), code = url.searchParams.get("code"), error = url.searchParams.get("error");
  const back = (to, result, frag = "") => redirect(`${to}?${new URLSearchParams({ oauth: p, result })}${frag}`);
  // Dönüş adresi istekten değil, başlatırken kaydedilenden gelir.
  if (error || !code) {
    const st = await env.DB.prepare(
      "DELETE FROM oauth_states WHERE state_hash = ? AND platform = ? AND ticket_hash IS NULL AND expires_at > datetime('now') RETURNING return_to",
    ).bind(hash, p).first();
    return st ? back(st.return_to, DENIED.has(error) ? "denied" : "error") : expired();
  }
  const ticket = b64u(crypto.getRandomValues(new Uint8Array(32)));
  const st = await env.DB.prepare(
    `UPDATE oauth_states SET ticket_hash = ?, code = ?, expires_at = datetime('now', ?)
     WHERE state_hash = ? AND platform = ? AND ticket_hash IS NULL AND expires_at > datetime('now') RETURNING return_to`,
  ).bind(await sha256(ticket), await encrypt(env, code), `+${TICKET_MINUTES} minutes`, hash, p).first();
  return st ? back(st.return_to, "pending", `#ticket=${ticket}`) : expired();
}

// ---- Meta geri çağrıları: POST /oauth/instagram/deauthorize, POST /oauth/instagram/delete, GET /oauth/instagram/delete?code=… ----

const DELETE_CODE = /^[A-Za-z0-9_-]{16}$/; // 12 rastgele baytın base64url'i
const jsonOut = body => new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": "no-store" } });

// Meta signed_request: "<imza>.<yük>" (base64url, dolgusuz); imza, yük parçasının Instagram app secret'ıyla HMAC-SHA256'sı.
// Geçerliyse user_id (rakam dizisi), değilse null. user_id sayı gelirse JSON.parse büyük sayıyı yuvarlar; ham metinden okunur.
async function signedUser(env, sr) {
  try {
    const [sig, payload, extra] = String(sr ?? "").split(".");
    if (!sig || !payload || extra !== undefined) return null;
    const key = await crypto.subtle.importKey("raw", enc.encode(env[PROVIDERS.instagram.secret]), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, unb64u(sig), enc.encode(payload)))) return null;
    const raw = dec.decode(unb64u(payload)), data = JSON.parse(raw);
    if (String(data?.algorithm).toUpperCase() !== "HMAC-SHA256") return null;
    const id = typeof data.user_id === "string" ? data.user_id : /"user_id"\s*:\s*(\d+)\s*[,}]/.exec(raw)?.[1] ?? "";
    return /^\d{1,32}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Kullanıcı Instagram'da uygulamanın iznini kaldırınca (deauthorize) ya da verisinin silinmesini isteyince (delete)
// Meta imzalı istek gönderir. user_id hem external_id (profesyonel hesap kimliği) hem scoped_id (uygulamaya özel
// kimlik) ile eşleştirilir; Meta hangisini gönderdiğini yazmıyor. Eşleşen her bağ disconnectOAuth ile koparılır
// (token, ölçüm, kitle ve aktarılan gönderiler silinir); delete'te görünen ad da silinir. delete Meta'nın beklediği
// {url, confirmation_code} ile döner. Her geri çağrı meta_events'e (0012) tür, kod (yalnız delete) ve eşleşen hesap sayısıyla
// yazılır, Meta kullanıcı kimliği yazılmaz; durum sayfası (GET) tabloya bakmaz, silmenin istek anında bittiğini yazar.
// Bilinmeyen user_id de aynı yanıtı alır (hangi hesabın bağlı olduğu dışarıdan anlaşılmasın).
export async function metaCallback(req, url, env, f = fetch) {
  const kind = /^\/oauth\/instagram\/(deauthorize|delete)$/.exec(url.pathname)?.[1];
  if (!kind) return page("Bulunamadı", 404);
  if (req.method === "GET" && kind === "delete") {
    const code = url.searchParams.get("code") || "";
    if (!DELETE_CODE.test(code)) return page("Geçersiz silme kodu.\n\nInvalid deletion code.", 400);
    return page(`Silme isteği ${code} tamamlandı. Corner Group uygulamalarında (Brand Corner, Social Media Corner) bu Instagram hesabına ait gönderi, ölçüm, kitle, bağlantı ve chatbot kanal verisi kalmadı.\n\n`
      + `Deletion request ${code} is complete. Corner Group apps (Brand Corner, Social Media Corner) hold no post, metric, audience, connection or chatbot channel data for this Instagram account.`, 200);
  }
  if (req.method !== "POST") return page("İzin verilmeyen yöntem", 405);
  if (!env?.[PROVIDERS.instagram.secret]) return page(NOT_CONFIGURED, 503);
  // signed_request birkaç yüz bayttır; büyük gövde ayrıştırılmaz
  const body = await req.text();
  const igUser = body.length <= 8192 ? await signedUser(env, new URLSearchParams(body).get("signed_request")) : null;
  if (!igUser) return page("Geçersiz istek", 400);
  const { results = [] } = await env.DB.prepare(
    "SELECT user_id FROM social_accounts WHERE platform = 'instagram' AND (external_id = ? OR scoped_id = ?)",
  ).bind(igUser, igUser).all();
  for (const r of results) {
    await disconnectOAuth(env, r.user_id, "instagram", f);
    if (kind === "delete") {
      await env.DB.prepare("UPDATE social_accounts SET handle = NULL, updated_at = datetime('now') WHERE user_id = ? AND platform = 'instagram'")
        .bind(r.user_id).run();
    }
  }
  console.log("meta", kind, results.length);
  // Yönetim panelinin "Meta silme" listesi; tablo yoksa ya da yazılamazsa Meta yine yanıtını alır
  const code = kind === "delete" ? b64u(crypto.getRandomValues(new Uint8Array(12))) : null;
  try { await env.DB.prepare("INSERT INTO meta_events (kind, code, matched) VALUES (?, ?, ?)").bind(kind, code, results.length).run(); }
  catch (e) { console.error("meta_events", String(e && e.message).slice(0, 80)); }
  if (kind === "deauthorize") return jsonOut({ ok: true });
  const base = String(env?.OAUTH_REDIRECT_BASE || url.origin).replace(/\/+$/, "");
  return jsonOut({ url: `${base}/oauth/instagram/delete?code=${code}`, confirmation_code: code });
}

// Hata kodu ve HTTP durumu; platform.js bunu kendi Bad hatasına çevirir.
export class OAuthFail extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

// POST /app/connect/finish {ticket}: bileti getiren oturum akışı başlatan kullanıcı değilse bilet yine
// yanar ve hiçbir şey bağlanmaz (ticket_owner, 403). Platform hesabı başka kullanıcıya bağlıysa "taken".
// role verilirse bilet platformu o rolün CONNECTABLE listesinde olmalı (bilet yine yanar).
// Yalnız sosyal platform biletleri (OAUTH) yanar: CMS bileti (platform "cms/…") burada "ticket" döner ve
// kendi bitişi (POST /app/cmsoauth/finish) için yerinde kalır.
export async function finishOAuth(env, userId, ticket, f = fetch, role = null) {
  if (typeof ticket !== "string" || !TOKEN_RE.test(ticket)) throw new OAuthFail("ticket");
  const st = await env.DB.prepare(
    `DELETE FROM oauth_states WHERE ticket_hash = ? AND platform IN (${OAUTH.map(() => "?").join(", ")}) AND expires_at > datetime('now') RETURNING user_id, platform, code, redirect_uri, code_verifier`,
  ).bind(await sha256(ticket), ...OAUTH).first();
  if (!st) throw new OAuthFail("ticket");
  if (Number(st.user_id) !== Number(userId)) throw new OAuthFail("ticket_owner", 403);
  const p = st.platform;
  if (role && !CONNECTABLE[role]?.includes(p)) throw new OAuthFail("no_api", 400);
  if (!oauthReady(env, p)) throw new OAuthFail("not_configured", 409);
  try {
    const verifier = st.code_verifier ? await decrypt(env, st.code_verifier) : null;
    const t = await exchangeCode(istemciEnv(env, userId, p), p, await decrypt(env, st.code), st.redirect_uri, f, verifier);
    const prof = await fetchProfile(p, t.access_token, f);
    if (!prof.external_id) throw new ProviderError("no_id");
    // Bir platform hesabı aynı sitede tek kullanıcıya bağlanır; farklı sitelerde (Brand Corner + Social Media Corner)
    // aynı anda bağlı kalabilir (0028: social_accounts.site, tekil indeks platform+external_id+site).
    const other = await env.DB.prepare(
      "SELECT 1 FROM social_accounts WHERE platform = ? AND external_id = ? AND user_id <> ? AND site = (SELECT site FROM users WHERE id = ?)",
    ).bind(p, prof.external_id, userId, userId).first();
    // Sağlayıcıda iptal yapılmaz: Google'da bu, hesabı bağlı tutan diğer kullanıcının iznini de kaldırır.
    if (other) throw new OAuthFail("taken", 409);
    // Upsert social_accounts.id'yi korur. Kullanıcı bu platformda başka bir hesap bağlıyorsa (ya da bağ
    // koparılmışsa) önceki hesabın ölçümleri ve ondan aktarılan gönderiler silinir, link ölçümlerinin hesap bağı
    // kopar; eski hesabın takipçisi ve gönderileri yeni hesapta görünmez. Aynı hesap yeniden bağlanırsa ölçümler
    // kalır. next_sync_at NULL: yeni bağ hemen senkronlanır, süren bir senkronun kirası düşer (syncDue ölçüm yazmaz).
    // Senkronu olmayan platformda token saklanmaz; varsa eski token satırı silinir.
    // hsux12: last_sync_at ("Son eşitleme") yalnız aynı hesap yeniden bağlanınca kalır (ölçümler gibi); başka hesapta ya da koparılmış
    // bağda (external_id NULL) sıfırlanır. SET'teki social_accounts.* eski satırı okur. 0061 yoksa bir kez sütunsuz (kolonOr)
    const old = `${ACCOUNT} AND (external_id IS NULL OR external_id <> ?)`;
    const tok = SYNCED.includes(p) ? [await encrypt(env, t.access_token), await encrypt(env, t.refresh_token)] : null;
    await kolonOr("last_sync_at", son => env.DB.batch([
      env.DB.prepare(`DELETE FROM post_snaps WHERE post_id IN (SELECT id FROM posts WHERE account_id IN (${old}))`).bind(userId, p, prof.external_id),
      env.DB.prepare(`DELETE FROM posts WHERE account_id IN (${old})`).bind(userId, p, prof.external_id),
      env.DB.prepare(`DELETE FROM metric_snapshots WHERE account_id IN (${old})`).bind(userId, p, prof.external_id),
      env.DB.prepare(`UPDATE link_snapshots SET account_id = NULL WHERE account_id IN (${old})`).bind(userId, p, prof.external_id),
      env.DB.prepare(
        `INSERT INTO social_accounts (user_id, platform, handle, external_id, scoped_id, status, connected_at, error, site)
         VALUES (?, ?, ?, ?, ?, 'connected', datetime('now'), NULL, COALESCE((SELECT site FROM users WHERE id = ?), ''))
         ON CONFLICT (user_id, platform) DO UPDATE SET handle = excluded.handle, external_id = excluded.external_id,
           scoped_id = excluded.scoped_id, site = excluded.site,
           status = 'connected', connected_at = excluded.connected_at, error = NULL, next_sync_at = NULL, sync_changes = 0,
           updated_at = datetime('now')${son ? ", last_sync_at = CASE WHEN social_accounts.external_id = excluded.external_id THEN social_accounts.last_sync_at END" : ""}`,
      ).bind(userId, p, prof.handle ?? null, prof.external_id, prof.scoped_id ?? null, userId),
      SYNCED.includes(p)
        ? env.DB.prepare(
          `INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token, expires_at, scope)
           VALUES (?, ?, ?, ?, datetime('now', ?), ?)
           ON CONFLICT (user_id, platform) DO UPDATE SET access_token = excluded.access_token, refresh_token = excluded.refresh_token,
             expires_at = excluded.expires_at, scope = excluded.scope, updated_at = datetime('now')`,
        ).bind(userId, p, ...tok, expiry(t), t.scope ?? null)
        : env.DB.prepare("DELETE FROM oauth_tokens WHERE user_id = ? AND platform = ?").bind(userId, p),
    ]));
    return { platform: p, handle: prof.handle ?? null };
  } catch (e) {
    if (e instanceof OAuthFail) throw e;
    if (/UNIQUE/i.test(e?.message || "")) throw new OAuthFail("taken", 409); // aynı sitede aynı anda iki kullanıcı
    // ProviderError dışı hata (ağ, ayrıştırma, D1): mesaj tek satır, ≤160; tırnak içi ve uzun token benzeri parçalar maskelenir
    if (e instanceof ProviderError) console.log("oauth", p, e.code, e.detail ?? "");
    else console.log("oauth", p, "error", errText(e));
    throw new OAuthFail("provider", 502);
  }
}
