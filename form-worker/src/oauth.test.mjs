// node --test src/oauth.test.mjs — D1 yerine node:sqlite, sağlayıcılar yerine sahte fetch; gerçek ağ, secret ve deploy yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";

// smtp.js "cloudflare:sockets" içe aktarır; Node'da yok, testte sahte modül verilir.
// Test globalThis.__smtpConnect'i kurarsa bağlantı ona gider, yoksa hata.
registerHooks({
  resolve(spec, ctx, next) {
    return spec === "cloudflare:sockets"
      ? { url: "data:text/javascript,export const connect=(...a)=>(globalThis.__smtpConnect||(()=>{throw new Error('sockets')}))(...a)", shortCircuit: true }
      : next(spec, ctx);
  },
});
const { platform, cleanup, platformSite: siteOf } = await import("./platform.js");
const {
  ytRetention, YT_RETAIN_DAYS,
  NOT_CONFIGURED, NO_DATA, OAUTH, ProviderError, oauthReady, redirectUri, listConnections, authorizeUrl,
  exchangeCode, fetchMetrics, fetchParca, encrypt, decrypt, syncAccount, oauthCallback, finishOAuth, OAuthFail,
  syncDue: syncDueTam, SYNC_MIN, SYNC_D1, parcaCost, parcaNo, parcaOf, parcaKod, PARCA_N, PARCA_OLCUM, PARCA_LI, PARCA_O2, PARCA_O1B, PARCA_O1C, PARCA_KITLE, PARCA_V1, PARCA_V2, PARCA_SIRKET, PARCA_SIRKET2, PARCA_TOPLAM, PARCA_KUNYE, PARCA_SIRKET_ESKI, LI_TOPLAM_SAYI, LI_TOPLAM_N, liToplamGrup, sirketParca, KIRA_EK, sonrakiParca, LISTE_PARCA_EN_COK, pkceChallenge, disconnectOAuth, CHANGE_LIMIT, SYNCED, LISTED, CONNECTABLE, cleanHandle, fetchProfile, refreshToken,
  fetchOlderPosts, OLDER, postAudSkip, fetchPostAudience, MISSING, liPostRef, LI_POSTS, LI_TOTALS: LI_TOTAL_TYPES,
  LI_ORGS, LI_ORG_POSTS, LI_DILIM, LI_DILIM_SAYI, ttSandbox, istemciEnv, kaliciYetki, REAUTH,
} = await import("./oauth.js");
const { LI_KEYS } = await import("./metrics.js");
const { butceOlc } = await import("./test-sure.mjs");
// Faz 13: syncDue dönüşüne harcama alanları (sub, d1) eklendi; sayım testleri eski şekli karşılaştırır, harcama ayrı testte.
// synctik: ara (kaydedilen ara parça), pl ve iz (gözlem satırı) de ayrı testte; synced = turu biten hesap
// Varsayılan bütçe 60: gönderiler açıkken Instagram turu dört parça (l1 4 + o1 14 + o2 20 + k 10 = 48 en kötü istek) tek çağrıda biter
// (cron tik başına bir parça verir, bütçesi 40); bütçe veren test kendi bütçesiyle
// synctik4: Instagram turu 5 parça (o1b) → tam tur için D1 payı 50'den büyük (canlıda tik başına bir parça, payı aşmaz)
// synctik5: Instagram ölçümü 4 parça (o1c) ve 10'luk liste dilimleri: gönderiler açıkken tam Instagram turu (l1 4 + o1/o1b/o1c 12'şer
// + o2 20 + k 10 = 70 en kötü istek, 32 gönderide 9 parça × SYNC_D1) varsayılan payı aşar; tam turu tek çağrıda isteyen testler syncDueTur
// (bütçe 100, D1 100) kullanır, varsayılan (60/80) sınıra yakın senaryoların hassasiyeti için aynı kalır (synctik5 inceleme 7; cron yine
// tik başına bir parça, bütçe 40)
const syncDue = async (env, f, o = {}) => { const { sub, d1, ara, pl, iz, ...r } = await syncDueTam(env, f, { budget: 60, d1: 80, ...o }); return r; };
const syncDueTur = (env, f, o = {}) => syncDue(env, f, { budget: 100, d1: 100, ...o });

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const METRICS = readFileSync(new URL("../migrations/0001_metrics.sql", import.meta.url), "utf8");
const MIGRATION = readFileSync(new URL("../migrations/0002_oauth.sql", import.meta.url), "utf8");
const SYNC = readFileSync(new URL("../migrations/0003_sync.sql", import.meta.url), "utf8");
const CHANGES = readFileSync(new URL("../migrations/0004_sync_changes.sql", import.meta.url), "utf8");
const NOTIFY = readFileSync(new URL("../migrations/0005_notify.sql", import.meta.url), "utf8");
const POSTS = readFileSync(new URL("../migrations/0006_posts.sql", import.meta.url), "utf8");
const SOURCE = readFileSync(new URL("../migrations/0007_post_source.sql", import.meta.url), "utf8");
const LINKEDIN = readFileSync(new URL("../migrations/0008_linkedin.sql", import.meta.url), "utf8");
const AUDIENCE = readFileSync(new URL("../migrations/0009_audience.sql", import.meta.url), "utf8");
const POST_AUD = readFileSync(new URL("../migrations/0010_post_audience.sql", import.meta.url), "utf8");
const SCOPED = readFileSync(new URL("../migrations/0011_meta_scoped.sql", import.meta.url), "utf8");
const LI_POSTS_SQL = readFileSync(new URL("../migrations/0013_linkedin_posts.sql", import.meta.url), "utf8");
const SOCIAL_SITE = readFileSync(new URL("../migrations/0028_social_site.sql", import.meta.url), "utf8");
const LAST_SYNC = readFileSync(new URL("../migrations/0061_social_last_sync.sql", import.meta.url), "utf8");

// Testin ihtiyacı kadar D1: prepare().bind().all/first/run, batch (gerçek D1 gibi atomik), exec
function d1(db) {
  const stmt = (sql, args = []) => ({
    sql,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => {
      const i = db.prepare(sql).run(...args);
      return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
    },
  });
  // Gerçek D1 gibi: batch'teki okuyan ifadenin (SELECT, RETURNING) satırları results'ta (synctik: kira + token tek batch)
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = [];
      for (const s of list) out.push(/^\s*SELECT\b|\bRETURNING\b/i.test(s.sql) ? { ...(await s.all()), success: true, meta: { changes: 0 } } : await s.run());
      db.exec("COMMIT");
      return out;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  return { prepare: sql => stmt(sql), batch, exec: async sql => db.exec(sql) };
}

function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(METRICS);
  db.exec(MIGRATION);
  db.exec(SYNC);
  db.exec(CHANGES);
  db.exec(NOTIFY);
  db.exec(POSTS);
  db.exec(SOURCE);
  db.exec(LINKEDIN);
  db.exec(AUDIENCE);
  db.exec(POST_AUD);
  db.exec(SCOPED);
  db.exec(LI_POSTS_SQL);
  db.exec(SOCIAL_SITE);
  db.exec(LAST_SYNC);
  return db;
}

// Sahte anahtar ve uygulama bilgileri; gerçek secret değil
const KEY = Buffer.alloc(32, 7).toString("base64");
const IG_ENV = { INSTAGRAM_CLIENT_ID: "ig-app-id", INSTAGRAM_CLIENT_SECRET: "ig-gizli-secret" };
const TT_ENV = { TIKTOK_CLIENT_KEY: "tt-client-key", TIKTOK_CLIENT_SECRET: "tt-gizli-secret" };
const YT_ENV = { YOUTUBE_CLIENT_ID: "yt-client-id", YOUTUBE_CLIENT_SECRET: "yt-gizli-secret" };
const ALL = { ...IG_ENV, ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY };
const hash = s => createHash("sha256").update(s).digest("hex");

// routes: [url öneki, [status, gövde] | (url, body) => [status, gövde]]; ilk eşleşen döner, çağrılar kaydedilir
function fakeFetch(routes) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url);
    const body = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url: u, method: init.method || "GET", headers: init.headers || {}, body });
    const hit = routes.find(([prefix]) => u.startsWith(prefix));
    const [status, json] = !hit ? [404, { error: "unrouted" }] : typeof hit[1] === "function" ? hit[1](u, body) : hit[1];
    return new Response(JSON.stringify(json), { status, headers: { "content-type": "application/json" } });
  };
  f.calls = calls;
  return f;
}

const IGV = "https://graph.instagram.com/v23.0";
const igRoutes = (extra = []) => [
  ...extra,
  ["https://api.instagram.com/oauth/access_token", [200, { data: [{ access_token: "ig-kisa", user_id: "1784", permissions: "instagram_business_basic" }] }]],
  ["https://graph.instagram.com/access_token?", [200, { access_token: "ig-uzun-token", token_type: "bearer", expires_in: 5184000 }]],
  [`${IGV}/me?`, [200, { user_id: "1784", username: "inf_ig", followers_count: 5400 }]],
  [`${IGV}/me/media?`, [200, { data: [{ id: "m1", like_count: 100, comments_count: 4 }, { id: "m2", comments_count: 6 }, { id: "m3", like_count: 201, comments_count: 0 }] }]],
  [`${IGV}/m1/insights?`, [200, { data: [{ name: "views", total_value: { value: 1000 } }] }]],
  [`${IGV}/m2/insights?`, [200, { data: [{ name: "views", values: [{ value: 3001 }] }] }]],
  [`${IGV}/m3/insights?`, [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }]],
];

// Gönderi aktarımı: m4'ün bağlantısı instagram.com değil, m6'nın hiç ölçümü yok (ikisi de aktarılmaz, ortalamaya girer)
const IG_REFRESH = ["https://graph.instagram.com/refresh_access_token?", [200, { access_token: "ig-yeni", expires_in: 5184000 }]];
const IG_MEDIA = [
  { id: "m1", like_count: 100, comments_count: 4, permalink: "https://www.instagram.com/p/AAA/", timestamp: "2026-10-20T10:00:00+0000",
    media_type: "IMAGE", media_product_type: "FEED", caption: "İlk gönderi", media_url: "https://cdn.ig.test/m1.jpg" },
  { id: "m2", like_count: 50, comments_count: 2, permalink: "https://www.instagram.com/reel/BBB/", timestamp: "2026-10-21T09:30:00+0000",
    media_type: "VIDEO", media_product_type: "REELS", caption: "Reel", media_url: "https://cdn.ig.test/m2.mp4", thumbnail_url: "https://cdn.ig.test/m2.jpg" },
  { id: "m3", like_count: 10, comments_count: 1, permalink: "https://www.instagram.com/p/CCC/", timestamp: "2026-10-22T08:00:00+0000",
    media_type: "CAROUSEL_ALBUM", media_product_type: "FEED", caption: "x".repeat(2300), media_url: "https://cdn.ig.test/m3.jpg" },
  { id: "m4", like_count: 7, comments_count: 0, permalink: "https://evil.test/p/DDD/", timestamp: "2026-10-22T08:00:00+0000", media_type: "IMAGE" },
  { id: "m5", comments_count: 3, permalink: "https://www.instagram.com/p/EEE/", timestamp: "2026-10-23T07:00:00+0000",
    media_type: "VIDEO", media_product_type: "FEED", media_url: "https://cdn.ig.test/m5.mp4" },
  { id: "m6", permalink: "https://www.instagram.com/p/FFF/", timestamp: "2026-10-23T07:00:00+0000", media_type: "IMAGE" },
];
const IG_POSTS = [
  { url: "https://www.instagram.com/p/AAA/", type: "photo", date: "2026-10-20", caption: "İlk gönderi", thumb: "https://cdn.ig.test/m1.jpg", likes: 100, comments: 4, views: 1000, reach: 800 },
  { url: "https://www.instagram.com/reel/BBB/", type: "reel", date: "2026-10-21", caption: "Reel", thumb: "https://cdn.ig.test/m2.jpg", likes: 50, comments: 2, views: 3000, reach: 2500 },
  { url: "https://www.instagram.com/p/CCC/", type: "carousel", date: "2026-10-22", caption: "x".repeat(2200), thumb: "https://cdn.ig.test/m3.jpg", likes: 10, comments: 1, views: 400, reach: null },
  { url: "https://www.instagram.com/p/EEE/", type: "video", date: "2026-10-23", caption: "", thumb: "", likes: null, comments: 3, views: null, reach: null },
];
const IG_FEED = "reach,views,likes,comments,saved,shares,total_interactions,follows,profile_visits";
const IG_REELS = "reach,views,likes,comments,saved,shares,total_interactions,ig_reels_avg_watch_time,ig_reels_video_view_total_time";
// İlk basamak: yeni ölçümlü listeler (IG_FEED ve IG_REELS ikinci basamak, temel liste)
const IG_FEED_X = `${IG_FEED},reposts`, IG_REELS_X = `${IG_REELS},reposts,reels_skip_rate`;
// Gönderi kitlesi: medya kimliği ve gelen insights (bugün); m5'in insights'ı alınamadı
const IG_OUT = () => {
  const at = new Date().toISOString().slice(0, 10);
  return IG_POSTS.map((p, i) => ({ ...p, audience: [{ mid: "m1", ig: { at, reach: 800, views: 1000 } }, { mid: "m2", ig: { at, reach: 2500, views: 3000 } },
    { mid: "m3", ig: { at, views: 400 } }, { mid: "m5" }][i] }));
};
const igPostRoutes = (extra = [], media = IG_MEDIA) => igRoutes([
  ...extra,
  [`${IGV}/me/media?`, [200, { data: media }]],
  [`${IGV}/m1/insights?`, [200, { data: [{ name: "views", total_value: { value: 1000 } }, { name: "reach", total_value: { value: 800 } }] }]],
  [`${IGV}/m2/insights?`, [200, { data: [{ name: "views", values: [{ value: 3000 }] }, { name: "reach", values: [{ value: 2500 }] }] }]],
  [`${IGV}/m3/insights?`, [200, { data: [{ name: "views", total_value: { value: 400 } }] }]],
  [`${IGV}/m4/insights?`, [200, { data: [{ name: "views", total_value: { value: 50 } }] }]],
  [`${IGV}/m5/insights?`, [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }]],
  [`${IGV}/m6/insights?`, [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }]],
]);

const TT = "https://open.tiktokapis.com/v2";
const ttRoutes = (extra = []) => [
  ...extra,
  [`${TT}/oauth/token/`, (u, b) => [200, b.grant_type === "refresh_token"
    ? { access_token: "tt-yeni-access", refresh_token: "tt-yeni-refresh", expires_in: 86400, open_id: "tt-1" }
    : { access_token: "tt-access", refresh_token: "tt-refresh", expires_in: 86400, open_id: "tt-1", scope: "user.info.basic,video.list" }]],
  [`${TT}/user/info/`, [200, { data: { user: { open_id: "tt-1", username: "inf_tt", display_name: "Inf", follower_count: 12000 } }, error: { code: "ok", message: "" } }]],
  [`${TT}/video/list/`, [200, { data: { videos: [
    { id: "v1", create_time: Date.UTC(2026, 9, 20, 10) / 1000, share_url: "https://www.tiktok.com/@inf_tt/video/v1?utm_campaign=tt4d_open_api&utm_source=x",
      cover_image_url: "https://p16.tiktokcdn.test/v1.jpeg", video_description: "İlk video", title: "", view_count: 5000, like_count: 300, comment_count: 20 },
    { id: "v2", create_time: Date.UTC(2026, 9, 21, 12) / 1000, share_url: "https://www.tiktok.com/@inf_tt/video/v2", title: "Başlık",
      view_count: 7000, like_count: 500, comment_count: 40 },
  ] }, error: { code: "ok" } }]],
];
// Paylaşım bağlantısının izleme sorgusu atılır; açıklama yoksa başlık, kapak yoksa boş; TikTok erişim vermez
const TT_POSTS = [
  { url: "https://www.tiktok.com/@inf_tt/video/v1", type: "video", date: "2026-10-20", caption: "İlk video", thumb: "https://p16.tiktokcdn.test/v1.jpeg", likes: 300, comments: 20, views: 5000, reach: null },
  { url: "https://www.tiktok.com/@inf_tt/video/v2", type: "video", date: "2026-10-21", caption: "Başlık", thumb: "", likes: 500, comments: 40, views: 7000, reach: null },
];

const YT = "https://www.googleapis.com/youtube/v3";
const ytRoutes = (extra = []) => [
  ...extra,
  ["https://oauth2.googleapis.com/token", (u, b) => [200, b.grant_type === "refresh_token"
    ? { access_token: "yt-yeni-access", expires_in: 3599 }
    : { access_token: "yt-access", refresh_token: "yt-refresh", expires_in: 3599, scope: "https://www.googleapis.com/auth/youtube.readonly" }]],
  [`${YT}/channels?`, [200, { items: [{ id: "UC1", snippet: { title: "Inf Kanal", customUrl: "@infyt" }, statistics: { subscriberCount: "8800", hiddenSubscriberCount: false }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] }]],
  [`${YT}/playlistItems?`, [200, { items: [{ contentDetails: { videoId: "a" } }, { contentDetails: { videoId: "b" } }] }]],
  [`${YT}/videos?`, [200, { items: [
    { id: "a", snippet: { publishedAt: "2026-10-19T08:00:00Z", title: "Video A", thumbnails: { default: { url: "https://i.ytimg.test/a/default.jpg" }, medium: { url: "https://i.ytimg.test/a/mqdefault.jpg" },
      high: { url: "https://i.ytimg.test/a/hqdefault.jpg" } } },
      status: { privacyStatus: "public" }, statistics: { viewCount: "900", likeCount: "90", commentCount: "9" } },
    { id: "b", snippet: { publishedAt: "2026-10-22T18:30:00Z", title: "Video B", thumbnails: { default: { url: "https://i.ytimg.test/b/default.jpg" } } },
      status: { privacyStatus: "unlisted" }, statistics: { viewCount: "1100" } },
  ] }]],
];
// Bağlantı watch?v=<kimlik>, kapak önce orta boy; liste dışı video aktarılır (audience.unlisted); YouTube erişim vermez
const YT_POSTS = [
  { url: "https://www.youtube.com/watch?v=a", type: "video", date: "2026-10-19", caption: "Video A", thumb: "https://i.ytimg.test/a/mqdefault.jpg", likes: 90, comments: 9, views: 900, reach: null,
    audience: { unlisted: false } },
  { url: "https://www.youtube.com/watch?v=b", type: "video", date: "2026-10-22", caption: "Video B", thumb: "https://i.ytimg.test/b/default.jpg", likes: null, comments: null, views: 1100, reach: null,
    audience: { unlisted: true } },
];

// ---- yapılandırma ----

test("secret yoksa ya da eksikse 'yapılandırılmadı'; X, Twitch 'veri yok'; DB'ye dokunulmaz", async () => {
  const label = list => Object.fromEntries(list.map(x => [x.platform, [x.status, x.label]]));
  // env.DB yok: yapılandırılmamışken sorgu atılsaydı hata verirdi
  assert.deepEqual(label(await listConnections({}, 1)), {
    instagram: ["not_configured", NOT_CONFIGURED], tiktok: ["not_configured", NOT_CONFIGURED], youtube: ["not_configured", NOT_CONFIGURED],
    linkedin: ["not_configured", NOT_CONFIGURED], x: ["no_api", NO_DATA], twitch: ["no_api", NO_DATA],
  });
  assert.equal(oauthReady({ ...IG_ENV }, "instagram"), false, "anahtar yok");
  assert.equal(oauthReady({ INSTAGRAM_CLIENT_ID: "x", OAUTH_TOKEN_KEY: KEY }, "instagram"), false, "secret yok");
  assert.equal(oauthReady({ ...IG_ENV, OAUTH_TOKEN_KEY: Buffer.alloc(16).toString("base64") }, "instagram"), false, "anahtar 16 bayt");
  assert.equal(oauthReady({ ...IG_ENV, OAUTH_TOKEN_KEY: "%%%" }, "instagram"), false, "anahtar bozuk");
  assert.equal(oauthReady({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY }, "instagram"), true);
  assert.equal(oauthReady({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY }, "tiktok"), false);
  assert.equal(oauthReady({ ...ALL, LINKEDIN_CLIENT_ID: "x", LINKEDIN_CLIENT_SECRET: "y" }, "linkedin"), true);
  assert.equal(oauthReady(ALL, "linkedin"), false);
  assert.deepEqual(OAUTH, ["instagram", "tiktok", "youtube", "linkedin"]);
  assert.deepEqual(SYNCED, ["instagram", "tiktok", "youtube", "linkedin"]);
  assert.deepEqual(LISTED, ["instagram", "tiktok", "youtube", "x", "linkedin", "twitch"]);
  assert.deepEqual(CONNECTABLE, {
    influencer: ["instagram", "tiktok", "youtube", "linkedin"],
    brand: ["instagram", "tiktok", "youtube", "linkedin"],
    agency: ["instagram", "tiktok", "youtube", "linkedin"],
  });
});

test("onay adresi: client id ve state var, secret yok", () => {
  const redirect = p => redirectUri({}, "https://forms.test", p);
  const ig = new URL(authorizeUrl(ALL, "instagram", "S".repeat(43), redirect("instagram")));
  assert.equal(ig.origin + ig.pathname, "https://www.instagram.com/oauth/authorize");
  assert.equal(ig.searchParams.get("client_id"), "ig-app-id");
  assert.equal(ig.searchParams.get("redirect_uri"), "https://forms.test/oauth/instagram/callback");
  assert.equal(ig.searchParams.get("response_type"), "code");
  assert.equal(ig.searchParams.get("state"), "S".repeat(43));
  assert.match(ig.searchParams.get("scope"), /instagram_business_manage_insights/);

  const tt = new URL(authorizeUrl(ALL, "tiktok", "s", redirect("tiktok")));
  assert.equal(tt.searchParams.get("client_key"), "tt-client-key");
  assert.equal(tt.searchParams.has("client_id"), false);
  assert.match(tt.searchParams.get("scope"), /user\.info\.stats/);

  const yt = new URL(authorizeUrl(ALL, "youtube", "s", redirect("youtube")));
  assert.equal(yt.searchParams.get("access_type"), "offline");
  assert.equal(yt.searchParams.get("scope"), "https://www.googleapis.com/auth/youtube.readonly");
  // YT_ANALYTICS "1": kitle raporu izni de istenir; başka platformun izni değişmez
  const yta = new URL(authorizeUrl({ ...ALL, YT_ANALYTICS: "1" }, "youtube", "s", redirect("youtube")));
  assert.equal(yta.searchParams.get("scope"), "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly");
  assert.equal(new URL(authorizeUrl({ ...ALL, YT_ANALYTICS: "1" }, "tiktok", "s", redirect("tiktok"))).searchParams.get("scope"), tt.searchParams.get("scope"));

  for (const u of [ig, tt, yt]) assert.doesNotMatch(u.toString(), /gizli/);
  assert.equal(redirectUri({ OAUTH_REDIRECT_BASE: "https://api.brandcorner.co/" }, "https://forms.test", "tiktok"), "https://api.brandcorner.co/oauth/tiktok/callback");
});

test("TikTok sandbox: istemciEnv yalnız listedeki kullanıcı + iki secret varken TikTok anahtarını değiştirir; takas ve yenileme tutarlı", async () => {
  const SB = { ...ALL, TIKTOK_SANDBOX_CLIENT_KEY: "sb-key", TIKTOK_SANDBOX_CLIENT_SECRET: "sb-gizli", TT_SANDBOX: "6, 8" };
  assert.equal(ttSandbox(ALL, 6), false);
  assert.equal(ttSandbox({ ...SB, TT_SANDBOX: "" }, 6), false);
  assert.equal(ttSandbox({ ...SB, TIKTOK_SANDBOX_CLIENT_SECRET: "" }, 6), false);
  assert.equal(ttSandbox(SB, null), false);
  assert.equal(ttSandbox(SB, 7), false);
  assert.equal(ttSandbox(SB, 8), true);
  assert.equal(istemciEnv(SB, 6, "instagram"), SB);
  assert.equal(istemciEnv(SB, 7, "tiktok"), SB);
  const e = istemciEnv(SB, 6, "tiktok");
  assert.deepEqual([e.TIKTOK_CLIENT_KEY, e.TIKTOK_CLIENT_SECRET, e.INSTAGRAM_CLIENT_ID, e.OAUTH_TOKEN_KEY], ["sb-key", "sb-gizli", "ig-app-id", SB.OAUTH_TOKEN_KEY]);
  assert.equal(SB.TIKTOK_CLIENT_KEY, "tt-client-key"); // asıl env değişmez
  assert.equal(oauthReady(e, "tiktok"), true);
  assert.equal(new URL(authorizeUrl(e, "tiktok", "s", "r")).searchParams.get("client_key"), "sb-key");
  const tt = fakeFetch(ttRoutes());
  await exchangeCode(e, "tiktok", "kod", "r", tt);
  await refreshToken(e, "tiktok", { access_token: "a", refresh_token: "tt-refresh" }, tt);
  for (const c of tt.calls.filter(c => c.url.endsWith("/oauth/token/"))) assert.deepEqual([c.body.client_key, c.body.client_secret], ["sb-key", "sb-gizli"]);
});

// ---- sağlayıcı çağrıları ----

test("kod takası: üç sağlayıcı aynı biçime çevrilir", async () => {
  const ig = fakeFetch(igRoutes());
  const t1 = await exchangeCode(ALL, "instagram", "kod-1", "https://forms.test/oauth/instagram/callback", ig);
  assert.deepEqual(t1, { access_token: "ig-uzun-token", refresh_token: null, expires_in: 5184000, scope: "instagram_business_basic" });
  assert.deepEqual(ig.calls[0].body, {
    client_id: "ig-app-id", client_secret: "ig-gizli-secret", grant_type: "authorization_code",
    redirect_uri: "https://forms.test/oauth/instagram/callback", code: "kod-1",
  });
  const long = new URL(ig.calls[1].url);
  assert.equal(long.searchParams.get("grant_type"), "ig_exchange_token");
  assert.equal(long.searchParams.get("access_token"), "ig-kisa");

  const tt = fakeFetch(ttRoutes());
  const t2 = await exchangeCode(ALL, "tiktok", "kod-2", "r", tt);
  assert.equal(t2.access_token, "tt-access");
  assert.equal(t2.refresh_token, "tt-refresh");
  assert.equal(tt.calls[0].body.client_key, "tt-client-key");
  assert.equal(tt.calls[0].body.client_id, undefined);

  const yt = fakeFetch(ytRoutes());
  const t3 = await exchangeCode(ALL, "youtube", "kod-3", "r", yt);
  assert.deepEqual([t3.access_token, t3.refresh_token, t3.expires_in], ["yt-access", "yt-refresh", 3599]);
  assert.equal(yt.calls[0].body.client_id, "yt-client-id");

  // Sağlayıcı hatası: kısa kodlu ProviderError
  const bad = fakeFetch([["https://oauth2.googleapis.com/token", [400, { error: "invalid_grant", error_description: "x" }]]]);
  await assert.rejects(exchangeCode(ALL, "youtube", "k", "r", bad), e => e instanceof ProviderError && e.code === "400:invalid_grant");
  // TikTok 200 dönse de error.code "ok" değilse hata
  const ttBad = fakeFetch([[`${TT}/user/info/`, [200, { data: {}, error: { code: "access_token_invalid" } }]]]);
  await assert.rejects(fetchMetrics("tiktok", "t", ttBad), e => e.code === "200:access_token_invalid");
});

test("metrikler: takipçi ve son gönderilerin ortalamaları; gizli değer ortalamaya girmez", async t => {
  t.mock.method(console, "log", () => {}); // kitle raporu yolu yok: "yt audience error 404"
  const ig = await fetchMetrics("instagram", "ig-token", fakeFetch(igRoutes()));
  // m2'nin beğenisi gizli, m3'ün izlenmesi alınamadı
  assert.deepEqual(ig, { external_id: "1784", handle: "inf_ig", followers: 5400, avg_views: 2001, avg_likes: 151, avg_comments: 3, posts_sampled: 3, posts: [], posts_recent: 0, audience: null });

  // Bağlantılı gönderiler aktarılacaklar listesine girer: tür, tarih, kapak, metin (2200), izlenme ve erişim
  const igf = fakeFetch(igPostRoutes());
  const igp = await fetchMetrics("instagram", "ig-token", igf);
  assert.deepEqual(igp.posts, IG_OUT());
  assert.deepEqual([igp.avg_views, igp.avg_likes, igp.avg_comments, igp.posts_sampled], [1113, 42, 2, 6]);
  assert.match(new URL(igf.calls[1].url).searchParams.get("fields"), /\bpermalink\b.*\btimestamp\b.*\bthumbnail_url\b/);
  // insights türüne göre (gönderi, reel) yeni ölçümlerle; reddeden (400) m5 ve m6 temel, sonra kısa listeyle (4 tekrar)
  assert.deepEqual(igf.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`))
    .map(c => `${new URL(c.url).pathname.split("/")[2]} ${new URL(c.url).searchParams.get("metric")}`).sort(),
  [`m1 ${IG_FEED_X}`, `m2 ${IG_REELS_X}`, `m3 ${IG_FEED_X}`, `m4 ${IG_FEED_X}`, `m5 ${IG_FEED}`, `m5 ${IG_FEED_X}`, "m5 views,reach",
    `m6 ${IG_FEED}`, `m6 ${IG_FEED_X}`, "m6 views,reach"]);

  const ttf = fakeFetch(ttRoutes());
  assert.deepEqual(await fetchMetrics("tiktok", "tt-token", ttf),
    { external_id: "tt-1", handle: "inf_tt", followers: 12000, avg_views: 6000, avg_likes: 400, avg_comments: 30, posts_sampled: 2, posts: TT_POSTS, posts_recent: 2, audience: null });
  assert.equal(ttf.calls[0].headers.authorization, "Bearer tt-token");
  assert.deepEqual(ttf.calls[1].body, { max_count: 20 });
  assert.match(new URL(ttf.calls[1].url).searchParams.get("fields"), /\bcreate_time\b.*\bshare_url\b.*\bcover_image_url\b/);

  // YouTube sayıları metin döner; eksik beğeni/yorum ortalamaya girmez. Kitle raporu yolu yok (404): kitle nedeniyle döner
  const ytf = fakeFetch(ytRoutes());
  assert.deepEqual(await fetchMetrics("youtube", "yt-token", ytf),
    { external_id: "UC1", handle: "@infyt", followers: 8800, avg_views: 1000, avg_likes: 90, avg_comments: 9, posts_sampled: 2, posts: YT_POSTS, posts_recent: 2, audience: { reason: "error" } });
  assert.match(ytf.calls.findLast(c => c.url.startsWith(`${YT}/videos?`)).url, /part=snippet,statistics,status&fields=[^&]+&id=a,b$/);

  // Gizli abone sayısı ve videosuz kanal (yükleme listesi 404)
  const hidden = fakeFetch(ytRoutes([
    [`${YT}/channels?`, [200, { items: [{ id: "UC2", snippet: { title: "Yeni" }, statistics: { subscriberCount: "0", hiddenSubscriberCount: true }, contentDetails: { relatedPlaylists: { uploads: "UU2" } } }] }]],
    [`${YT}/playlistItems?`, [404, { error: { code: 404, message: "playlistNotFound" } }]],
  ]));
  assert.deepEqual(await fetchMetrics("youtube", "t", hidden),
    { external_id: "UC2", handle: "Yeni", followers: null, avg_views: null, avg_likes: null, avg_comments: null, posts_sampled: 0, posts: [], posts_recent: 0, audience: { reason: "error" } });

  const noChannel = fakeFetch([[`${YT}/channels?`, [200, { items: [] }]]]);
  await assert.rejects(fetchMetrics("youtube", "t", noChannel), e => e.code === "no_channel");
});

// Instagram kitle yanıtı: data[metric][kırılım] = {değer: sayı}; olmayan kırılım 400 (eşiğin altı). dimension_keys
// takipçide başta "timeframe" taşır, etkileşende yalnız kırılımın kendisi
const igAudience = data => [`${IGV}/me/insights?`, u => {
  const q = new URL(u).searchParams, metric = q.get("metric"), k = q.get("breakdown"), d = data[metric]?.[k];
  if (!d) return [400, { error: { message: "Not enough followers", type: "OAuthException", code: 100 } }];
  const tf = metric === "follower_demographics";
  return [200, { data: [{ name: metric, period: "lifetime", total_value: { breakdowns: [{
    dimension_keys: tf ? ["timeframe", k] : [k],
    results: Object.entries(d).map(([v, value]) => ({ dimension_values: tf ? ["this_month", v] : [v], value })),
  }] } }] }];
}];
const IG_AUD = {
  follower_demographics: {
    // "?" bilinmeyen yaş: listede yok, paydada var; boş anahtar ve 0 atılır
    age: { "25-34": 500, "18-24": 300, "45-54": 150, "13-17": 0, "": 30, "?": 50 },
    gender: { M: 600, F: 350, U: 50 },
    // İlk 10; payda cinsiyet toplamı (1000), ülkelerin kendi toplamı (952) değil
    country: { TR: 700, DE: 100, US: 50, NL: 30, GB: 20, FR: 15, AZ: 12, CY: 9, AT: 7, BE: 5, CH: 3, SE: 1 },
    city: { "Ankara, Ankara Province": 123, "Istanbul, Istanbul Province": 400 },
  },
  engaged_audience_demographics: { gender: { F: 1, M: 2 } },
};
const IG_AUD_OUT = {
  followers: {
    age: [["18-24", 30], ["25-34", 50], ["45-54", 15]],
    gender: [["F", 35], ["M", 60], ["U", 5]],
    country: [["TR", 70], ["DE", 10], ["US", 5], ["NL", 3], ["GB", 2], ["FR", 1.5], ["AZ", 1.2], ["CY", 0.9], ["AT", 0.7], ["BE", 0.5]],
    city: [["Istanbul, Istanbul Province", 40], ["Ankara, Ankara Province", 12.3]],
  },
  engaged: { gender: [["F", 33.3], ["M", 66.7]] },
};

test("kitle: Instagram takipçi ve etkileşen dağılımı; yaş ve cinsiyet sabit sırayla, ülke ve şehir ilk 10, yüzde bir ondalık", async () => {
  const f = fakeFetch(igRoutes([igAudience(IG_AUD)]));
  const m = await fetchMetrics("instagram", "ig-token", f);
  assert.deepEqual(m.audience, IG_AUD_OUT);
  assert.equal(m.avg_views, 2001);
  // Kırılım başına bir çağrı, iki metrik
  const qs = f.calls.filter(c => c.url.startsWith(`${IGV}/me/insights?`)).map(c => Object.fromEntries(new URL(c.url).searchParams));
  assert.deepEqual(qs.map(q => `${q.metric}/${q.breakdown}`).sort(),
    ["engaged_audience_demographics", "follower_demographics"].flatMap(x => ["age", "city", "country", "gender"].map(k => `${x}/${k}`)));
  for (const { metric, breakdown, ...rest } of qs) {
    assert.deepEqual(rest, { period: "lifetime", timeframe: "this_month", metric_type: "total_value", access_token: "ig-token" });
  }

  // Etkileşen kitle eşiğin altında (hepsi 400): engaged null; ikisi de boşsa kitle yok
  const only = await fetchMetrics("instagram", "ig-token", fakeFetch(igRoutes([igAudience({ follower_demographics: IG_AUD.follower_demographics })])));
  assert.deepEqual(only.audience, { followers: IG_AUD_OUT.followers, engaged: null });
  assert.equal((await fetchMetrics("instagram", "ig-token", fakeFetch(igRoutes([igAudience({})])))).audience, null);
  // Yalnız 0 değerli sonuç da kitle sayılmaz; kitle hatası ölçümü bozmaz
  const zero = await fetchMetrics("instagram", "ig-token", fakeFetch(igRoutes([igAudience({ follower_demographics: { gender: { F: 0, M: 0 } } })])));
  assert.deepEqual([zero.audience, zero.followers, zero.avg_views], [null, 5400, 2001]);
});

// YouTube Analytics yanıtı: dimensions'a göre columnHeaders + rows (dimensions yoksa toplam izlenme ya da izlenme özeti);
// status 200 değilse o hata (body verilmezse izin hatası). empty: bu raporlarda satır yok, YouTube eşiğin altında rows'u
// hiç göndermez: kırılımda video için filters değeri, kanalın son 90 günü null, 90 günden uzun aralığı "all", toplam
// izlenme "total"; öteki raporlarda "boyut filters" (ör. "video", "deviceType video==a", "watch video==a"). fail: bu raporlar 500
const YTA = "https://youtubeanalytics.googleapis.com/v2/reports?";
const YT_DEMO = {
  columnHeaders: [{ name: "ageGroup" }, { name: "gender" }, { name: "viewerPercentage" }],
  rows: [["age18-24", "female", 20.5], ["age18-24", "male", 14.5], ["age25-34", "female", 30], ["age25-34", "male", 25], ["age65-", "user_specified", 10]],
};
const YT_GEO = { columnHeaders: [{ name: "country" }, { name: "views" }], rows: [["TR", 600], ["ZZ", 200], ["DE", 150], ["US", 50]] };
const YT_TOTAL = { columnHeaders: [{ name: "views" }], rows: [[1000]] };
const YT_VIEWERS = { age: [["18-24", 35], ["25-34", 55], ["65+", 10]], gender: [["F", 50.5], ["M", 39.5], ["U", 10]], country: [["TR", 60], ["DE", 15], ["US", 5]] };
// Üst videolar (b önde), abonelerin izlenmesi (yalnız a), trafik kaynağı, cihaz, abone durumu ve tek videonun izlenme özeti
const YT_BEST = { columnHeaders: ["video", "views", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "subscribersGained"].map(name => ({ name })),
  rows: [["b", 800, 1600, 95.6, 40.04, 2], ["a", 700, 1400, 120.4, 45.26, 7]] };
const YT_SUBS = { columnHeaders: [{ name: "video" }, { name: "views" }], rows: [["a", 300]] };
const YT_TRAFFIC = { columnHeaders: [{ name: "insightTrafficSourceType" }, { name: "views" }], rows: [["SUBSCRIBER", 200], ["EXT_URL", 0], ["YT_SEARCH", 500]] };
const YT_DEVICE = { columnHeaders: [{ name: "deviceType" }, { name: "views" }], rows: [["DESKTOP", 100], ["MOBILE", 600]] };
const YT_SUBST = { columnHeaders: [{ name: "subscribedStatus" }, { name: "views" }], rows: [["UNSUBSCRIBED", 400], ["SUBSCRIBED", 300]] };
const YT_WATCH = { columnHeaders: YT_BEST.columnHeaders.slice(1), rows: [[700, 1400, 120.4, 45.26, 7]] };
const YT_REP = { "ageGroup,gender": YT_DEMO, country: YT_GEO, insightTrafficSourceType: YT_TRAFFIC, deviceType: YT_DEVICE, subscribedStatus: YT_SUBST };
const ytAudience = (status = 200, { body, empty = [], fail = [] } = {}) => [YTA, u => {
  if (status !== 200) return [status, body ?? { error: { code: status, message: "Request had insufficient authentication scopes.", status: "PERMISSION_DENIED" } }];
  const q = new URL(u).searchParams, dim = q.get("dimensions"), fl = q.get("filters"), views = q.get("metrics") === "views";
  const r = dim === "video" ? (fl ? YT_SUBS : YT_BEST) : YT_REP[dim] ?? (views ? YT_TOTAL : YT_WATCH);
  const key = dim === "country" || dim === "ageGroup,gender" || !dim && views
    ? fl ?? (!dim ? "total" : Date.parse(q.get("endDate")) - Date.parse(q.get("startDate")) > 90 * 864e5 ? "all" : null)
    : [dim ?? "watch", fl].filter(Boolean).join(" ");
  if (fail.includes(key)) return [500, { error: { code: 500, message: "backendError" } }];
  return [200, empty.includes(key) ? { columnHeaders: r.columnHeaders } : r];
}];
// Kanal 2020'de açılmış (snippet.publishedAt): 90 günlük kitle boşsa açıldığı günden bakılır
const YT_OLD = [`${YT}/channels?`, [200, { items: [{ id: "UC1", snippet: { title: "Inf Kanal", customUrl: "@infyt", publishedAt: "2020-05-01T10:00:00Z" },
  statistics: { subscriberCount: "8800", hiddenSubscriberCount: false }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] }]];
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
// Gönderi kitlesi (bugün sorulan), yayından bir gün önceden düne: izlenme özeti üst videolar raporundan (abone izlenmesi
// aboneler raporundan, raporda yoksa 0), kaynaklar ve (liste dışı değilse) kırılım videonun raporlarından.
// demo: "ok" kırılım geldi, "empty" eşiğin altında (ok false), "none" sorulmadı ya da yarım kaldı
const ymd = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const ytSrc = from => ({ at: ymd(0), from, to: ymd(1), traffic: [["YT_SEARCH", 500], ["SUBSCRIBER", 200], ["EXT_URL", 0]], device: [["MOBILE", 600], ["DESKTOP", 100]] });
const ytAud = (demo = "ok") => [
  { unlisted: false, watch: { at: ymd(0), from: "2026-10-18", to: ymd(1), views: 700, minutes: 1400, avg_s: 120, avg_pct: 45.3, subs: 7, sub_views: 300 },
    sources: ytSrc("2026-10-18"),
    ...{ ok: { viewers: YT_VIEWERS, demo: { at: ymd(0), ok: true, views: 700 } }, empty: { demo: { at: ymd(0), ok: false, views: 700 } }, none: {} }[demo] },
  { unlisted: true, watch: { at: ymd(0), from: "2026-10-21", to: ymd(1), views: 800, minutes: 1600, avg_s: 96, avg_pct: 40, subs: 2, sub_views: 0 }, sources: ytSrc("2026-10-21") },
];

test("kitle: YouTube izleyici yaşı ve cinsiyeti, ülkeye göre izlenme payı (ZZ paydada, listede yok), kanalın kaynakları; her video için yayından bir gün önceden düne izlenme özeti, kaynaklar ve (liste dışı değilse) aynı kırılım", async () => {
  const f = fakeFetch(ytRoutes([ytAudience()]));
  const m = await fetchMetrics("youtube", "yt-token", f);
  assert.deepEqual(m.audience, { viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) });
  const reps = f.calls.filter(c => c.url.startsWith(YTA));
  const qs = reps.map(c => Object.fromEntries(new URL(c.url).searchParams));
  for (const [i, q] of qs.entries()) {
    assert.equal(q.ids, "channel==MINE");
    assert.equal(reps[i].headers.authorization, "Bearer yt-token");
    assert.equal(q.endDate, yesterday());
  }
  // Kanal: dünden geriye 90 gün; üst videolar (en çok 200, çoktan aza) 90 günden bir gün önceden
  const ch = qs.filter(q => !q.filters?.startsWith("video=="));
  assert.deepEqual(ch.map(q => `${q.dimensions}:${q.metrics}:${q.filters ?? ""}:${q.sort ?? ""}:${q.maxResults ?? ""}`).sort(), [
    "ageGroup,gender:viewerPercentage:::", "country:views:::", "deviceType:views::-views:", "insightTrafficSourceType:views::-views:",
    "video:views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained::-views:200",
    "video:views:subscribedStatus==SUBSCRIBED:-views:200",
  ]);
  assert.ok(ch.every(q => Date.parse(q.endDate) - Date.parse(q.startDate) === (q.dimensions === "video" ? 91 : 90) * 864e5));
  // Video başına kaynaklar ve (liste dışı b hariç) kırılım, yayından bir gün önceden; sonuç gönderinin audience alanında
  assert.deepEqual(qs.filter(q => q.filters?.startsWith("video==")).map(q => `${q.filters} ${q.startDate} ${q.dimensions}:${q.metrics}`).sort(), [
    "video==a 2026-10-18 ageGroup,gender:viewerPercentage", "video==a 2026-10-18 country:views",
    "video==a 2026-10-18 deviceType:views", "video==a 2026-10-18 insightTrafficSourceType:views",
    "video==b 2026-10-21 deviceType:views", "video==b 2026-10-21 insightTrafficSourceType:views",
  ]);
  assert.deepEqual(m.posts, YT_POSTS.map((p, i) => ({ ...p, audience: ytAud()[i] })));

  // Eşiğin altındaki video (rows yok): kırılım yok, demo.ok false; diğeri gelir
  const one = await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([ytAudience(200, { empty: ["video==a"] })])));
  assert.deepEqual(one.posts.map(p => p.audience), ytAud("empty"));
  // Kanal eşiğin altında: kitle nedeniyle ("few"), aynı 90 günün toplam izlenmesi ve kaynaklarla; videolara yalnız kaynaklar
  // sorulur. Kanal 90 günden genç olduğu için (açılış günü yok, en eski video 2026-10-19) daha uzun aralık sorulmaz
  const ff = fakeFetch(ytRoutes([ytAudience(200, { empty: [null] })]));
  const few = await fetchMetrics("youtube", "yt-token", ff);
  assert.deepEqual([few.audience, few.posts.map(p => p.audience)], [{ reason: "few", views: 1000, sources: ytSrc(ymd(91)) }, ytAud("none")]);
  const fq = ff.calls.filter(c => c.url.startsWith(YTA)).map(c => Object.fromEntries(new URL(c.url).searchParams)).filter(q => !q.filters && q.dimensions !== "video");
  assert.deepEqual(fq.map(q => `${q.dimensions ?? "-"}:${q.metrics}`).sort(), ["-:views", "ageGroup,gender:viewerPercentage", "country:views", "deviceType:views", "insightTrafficSourceType:views"]);
  assert.ok(fq.every(q => Date.parse(q.endDate) - Date.parse(q.startDate) === 90 * 864e5));
  assert.equal(ff.calls.filter(c => new URL(c.url).searchParams.get("filters")?.startsWith("video==")).length, 4);
});

test("kitle: YouTube'da 90 günün yaş ve cinsiyeti boşsa kanalın açıldığı günden düne bakılır (range: all); yine boşsa toplam izlenme nedeni ayırır", async t => {
  t.mock.method(console, "log", () => {});
  // Kanal kırılımı ve toplam izlenme raporları (videolar, üst videolar ve kaynaklar hariç)
  const chan = f => f.calls.filter(c => c.url.startsWith(YTA)).map(c => Object.fromEntries(new URL(c.url).searchParams)).filter(q => !q.filters && !q.sort);
  // Tüm zaman dolu: kanal kitlesi oradan, toplam izlenme sorulmaz; videolar yine yayın gününden
  const f = fakeFetch(ytRoutes([YT_OLD, ytAudience(200, { empty: [null] })]));
  const m = await fetchMetrics("youtube", "yt-token", f);
  assert.deepEqual([m.audience, m.posts.map(p => p.audience)], [{ viewers: YT_VIEWERS, range: "all", sources: ytSrc(ymd(91)) }, ytAud()]);
  assert.deepEqual(chan(f).map(q => `${q.startDate === "2020-05-01" ? "all" : "90"} ${q.dimensions}`).sort(),
    ["90 ageGroup,gender", "90 country", "all ageGroup,gender", "all country"]);
  // 90 gün dolu: daha uzun aralık sorulmaz
  const g = fakeFetch(ytRoutes([YT_OLD, ytAudience()]));
  assert.deepEqual((await fetchMetrics("youtube", "yt-token", g)).audience, { viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) });
  assert.equal(chan(g).length, 2);
  // İkisi de boş: toplam izlenme açılış gününden; 0 ise views 0
  const h = fakeFetch(ytRoutes([YT_OLD, ytAudience(200, { empty: [null, "all"] })]));
  assert.deepEqual((await fetchMetrics("youtube", "yt-token", h)).audience, { reason: "few", views: 1000, sources: ytSrc(ymd(91)) });
  assert.deepEqual(chan(h).filter(q => !q.dimensions).map(q => `${q.startDate}:${q.metrics}`), ["2020-05-01:views"]);
  const zero = await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([YT_OLD, ytAudience(200, { empty: [null, "all", "total"] })])));
  assert.deepEqual(zero.audience, { reason: "few", views: 0, sources: ytSrc(ymd(91)) });
  // 90 günde yalnız ülke varsa: tüm zamanda yaş ve cinsiyet gelirse o, gelmezse 90 gün kalır (toplam izlenme sorulmaz)
  const part = allDemo => [YTA, u => {
    const q = new URL(u).searchParams, dim = q.get("dimensions");
    if (dim === "country") return [200, YT_GEO];
    if (dim !== "ageGroup,gender") return ytAudience()[1](u);
    return [200, allDemo && q.get("startDate") === "2020-05-01" ? YT_DEMO : { columnHeaders: YT_DEMO.columnHeaders }];
  }];
  assert.deepEqual((await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([YT_OLD, part(true)])))).audience, { viewers: YT_VIEWERS, range: "all", sources: ytSrc(ymd(91)) });
  const geo = fakeFetch(ytRoutes([YT_OLD, part(false)]));
  assert.deepEqual((await fetchMetrics("youtube", "yt-token", geo)).audience, { viewers: { country: YT_VIEWERS.country }, sources: ytSrc(ymd(91)) });
  assert.equal(chan(geo).length, 4);
  // Toplam izlenme alınamazsa views null; satırsız kaynak raporları boş liste
  const fail = fakeFetch(ytRoutes([YT_OLD, [YTA, u => new URL(u).searchParams.get("dimensions") ? [200, { columnHeaders: [] }] : [500, { error: { code: 500 } }]]]));
  assert.deepEqual((await fetchMetrics("youtube", "yt-token", fail)).audience, { reason: "few", views: null, sources: { ...ytSrc(ymd(91)), traffic: [], device: [] } });
});

test("kitle: YouTube raporu alınamazsa neden döner (izin yok, API kapalı, diğer); video sorulmaz, ölçüm yine gelir", async t => {
  t.mock.method(console, "log", () => {});
  const run = async (status, body) => {
    const f = fakeFetch(ytRoutes([ytAudience(status, { body })]));
    const m = await fetchMetrics("youtube", "yt-token", f);
    assert.deepEqual([m.followers, m.avg_views, m.posts], [8800, 1000, YT_POSTS]);
    assert.equal(f.calls.filter(c => c.url.startsWith(YTA)).length, 2);
    return m.audience.reason;
  };
  // Google onay ekranında YouTube Analytics kutusu işaretlenmemiş: mesaj, errors[] ya da details[] ile
  assert.equal(await run(403), "no_scope");
  assert.equal(await run(403, { error: { code: 403, message: "x", errors: [{ reason: "insufficientPermissions" }] } }), "no_scope");
  assert.equal(await run(403, { error: { code: 403, message: "x", details: [{ reason: "ACCESS_TOKEN_SCOPE_INSUFFICIENT" }] } }), "no_scope");
  // GCP projesinde YouTube Analytics API kapalı
  assert.equal(await run(403, { error: { code: 403, message: "x", errors: [{ reason: "accessNotConfigured" }] } }), "api_off");
  assert.equal(await run(403, { error: { code: 403, message: "x", details: [{ reason: "SERVICE_DISABLED" }] } }), "api_off");
  assert.equal(await run(403, { error: { code: 403, message: "Forbidden" } }), "error");
  assert.equal(await run(500, "bozuk"), "error");
});

test("kitle: YouTube'da iki rapordan biri alınamazsa kanal gelenle sürer, gönderiye yarım kitle yazılmaz; gelen boşsa neden döner", async t => {
  t.mock.method(console, "log", () => {});
  // fail boyutundaki rapor 500; empty: bu filters değerlerinde gelen rapor satırsız (null: kanal raporu)
  const half = (fail, empty = []) => [YTA, u => {
    const q = new URL(u).searchParams, dim = q.get("dimensions");
    if (dim === fail) return [500, { error: { code: 500, message: "backendError" } }];
    if (dim !== "country" && dim !== "ageGroup,gender") return ytAudience()[1](u);
    const r = dim === "country" ? YT_GEO : YT_DEMO;
    return [200, empty.includes(q.get("filters")) ? { columnHeaders: r.columnHeaders } : r];
  }];
  const geoOff = await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([half("country")])));
  assert.deepEqual([geoOff.audience, geoOff.posts.map(p => p.audience)], [{ viewers: { age: YT_VIEWERS.age, gender: YT_VIEWERS.gender }, sources: ytSrc(ymd(91)) }, ytAud("none")]);
  const demoOff = await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([half("ageGroup,gender")])));
  assert.deepEqual([demoOff.audience, demoOff.posts.map(p => p.audience)], [{ viewers: { country: YT_VIEWERS.country }, sources: ytSrc(ymd(91)) }, ytAud("none")]);
  // Gelen kanal raporu boş, öteki alınamadı: "few" değil alınamayanın nedeni
  const emptyDemo = await fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([half("country", [null])])));
  assert.deepEqual(emptyDemo.audience, { reason: "error" });
});

test("metrikler: TikTok ve YouTube'da adresi, tarihi ya da ölçümü uygun olmayan gönderi ve özel ya da izlenemeyen video aktarılmaz, ortalamaya girer", async t => {
  t.mock.method(console, "log", () => {}); // kitle raporu yolu yok: "yt audience error 404"
  // Elenen videoların ölçümleri 100/10/1; yalnız v9 aktarılır (sorgu ve parça atılır, http kapak boş, metin 2200, eksi ve kesirli sayı null)
  const ok = { create_time: Date.UTC(2026, 9, 20) / 1000, view_count: 100, like_count: 10, comment_count: 1 };
  const videos = [
    { ...ok, share_url: "https://www.tiktok.com.evil.test/@x/video/1" },
    { ...ok, share_url: "https://www.tiktok.com@evil.test/@x/video/2" },
    { ...ok, share_url: "http://www.tiktok.com/@x/video/3" },
    { ...ok, share_url: "https://www.tiktok.com:8443/@x/video/4" },
    { ...ok, share_url: "https://www.tiktok.com/@x/video/it's" },
    { ...ok, share_url: "https://www.tiktok.com/@x/video/6", create_time: undefined },
    { ...ok, share_url: "https://www.tiktok.com/@x/video/7", create_time: -5 },
    { ...ok, share_url: "https://www.tiktok.com/@x/video/8", create_time: 1e15 },
    { share_url: "https://www.tiktok.com/@x/video/9", create_time: ok.create_time },
    { share_url: "https://www.tiktok.com/@inf_tt/video/v9?lang=tr#yorum", create_time: ok.create_time, cover_image_url: "http://p16.tiktokcdn.test/v9.jpeg",
      video_description: "y".repeat(2300), view_count: 300, like_count: -1, comment_count: 2.5 },
  ];
  const tt = await fetchMetrics("tiktok", "t", fakeFetch(ttRoutes([[`${TT}/video/list/`, [200, { data: { videos }, error: { code: "ok" } }]]])));
  assert.deepEqual(tt.posts, [
    { url: "https://www.tiktok.com/@inf_tt/video/v9", type: "video", date: "2026-10-20", caption: "y".repeat(2200), thumb: "", likes: null, comments: null, views: 300, reach: null },
  ]);
  assert.deepEqual([tt.avg_views, tt.avg_likes, tt.avg_comments, tt.posts_sampled], [122, 10, 1, 10]);

  // Özel video, reddedilmiş, yüklemesi başarısız ya da silinmiş video, kimliği bozuk ve tarihsiz video aktarılmaz;
  // uygun olmayan kapak adayı atlanır. İşlenmiş (processed) video aktarılır.
  const snippet = { publishedAt: "2026-10-19T08:00:00Z", title: "T" }, pub = { privacyStatus: "public" };
  const items = [
    { id: "p1", snippet, status: { privacyStatus: "private" }, statistics: { viewCount: "500", likeCount: "50", commentCount: "5" } },
    { id: "b&x=1", snippet, status: pub, statistics: { viewCount: "500" } },
    { id: "p3", snippet: { title: "T" }, status: pub, statistics: { viewCount: "500" } },
    { id: "p4", snippet: { publishedAt: snippet.publishedAt, thumbnails: { medium: { url: "javascript:alert(1)" }, high: { url: "https://i.ytimg.test/p4/hqdefault.jpg" } } },
      status: pub, statistics: { viewCount: "100", likeCount: "x", commentCount: "" } },
    ...["rejected", "failed", "deleted", "processed"].map((uploadStatus, i) => ({ id: `u${i}`, snippet, status: { ...pub, uploadStatus }, statistics: { viewCount: "400" } })),
  ];
  const yt = await fetchMetrics("youtube", "t", fakeFetch(ytRoutes([
    [`${YT}/playlistItems?`, [200, { items: items.map(v => ({ contentDetails: { videoId: v.id } })) }]],
    [`${YT}/videos?`, [200, { items }]],
  ])));
  assert.deepEqual(yt.posts, [
    { url: "https://www.youtube.com/watch?v=p4", type: "video", date: "2026-10-19", caption: "", thumb: "https://i.ytimg.test/p4/hqdefault.jpg", likes: null, comments: null, views: 100, reach: null,
      audience: { unlisted: false } },
    { url: "https://www.youtube.com/watch?v=u3", type: "video", date: "2026-10-19", caption: "T", thumb: "", likes: null, comments: null, views: 400, reach: null,
      audience: { unlisted: false } },
  ]);
  assert.deepEqual([yt.avg_views, yt.avg_likes, yt.avg_comments, yt.posts_sampled], [400, 50, 5, 8]);
});

test("metrikler: Instagram'da yorumları kapalı gönderinin 0 yorumu ve erişimi olan gönderinin 0 izlenmesi ölçülmemiş sayılır", async () => {
  // m1: yorum kapalı ve 0, izlenme 0 ama erişim var; m2: yorum kapalı ama sayı var, izlenme ve erişim 0; m3: yorum açık ve 0
  // (kural ortalamaya uygulanmasaydı yorum ortalaması 1, izlenme ortalaması 133 çıkardı)
  const media = [
    { ...IG_MEDIA[0], comments_count: 0, is_comment_enabled: false },
    { ...IG_MEDIA[1], comments_count: 3, is_comment_enabled: false },
    { ...IG_MEDIA[2], comments_count: 0, is_comment_enabled: true },
  ];
  const f = fakeFetch(igPostRoutes([
    [`${IGV}/m1/insights?`, [200, { data: [{ name: "views", total_value: { value: 0 } }, { name: "reach", total_value: { value: 800 } }] }]],
    [`${IGV}/m2/insights?`, [200, { data: [{ name: "views", values: [{ value: 0 }] }, { name: "reach", values: [{ value: 0 }] }] }]],
  ], media));
  const m = await fetchMetrics("instagram", "ig-token", f);
  assert.deepEqual(m.posts.map(p => [p.comments, p.views, p.reach]), [[null, null, 800], [3, 0, 0], [0, 400, null]]);
  assert.deepEqual([m.avg_views, m.avg_comments, m.posts_sampled], [200, 2, 3]);
  assert.match(new URL(f.calls[1].url).searchParams.get("fields"), /,is_comment_enabled$/);
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).length, 1);
});

// is_comment_enabled istenince status ile reddeden gönderi listesi; alan istenmezse media döner
const igNoField = (status, media = IG_MEDIA) => [`${IGV}/me/media?`, u => new URL(u).searchParams.get("fields").includes("is_comment_enabled")
  ? [status, { error: { message: "(#100) Tried accessing nonexisting field (is_comment_enabled)", type: "OAuthException", code: 100 } }]
  : [200, { data: media }]];
const lists = f => f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).map(c => new URL(c.url).searchParams.get("fields"));
// insights istenen gönderiler (kitle kırılımları, me/insights, hariç)
const insightsOf = f => f.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`)).map(c => new URL(c.url).pathname.split("/")[2]);

test("metrikler: Instagram is_comment_enabled alanını reddederse liste bir kez onsuz istenir, başka hata tekrarlanmaz", async () => {
  const f = fakeFetch(igPostRoutes([igNoField(400)]));
  assert.deepEqual((await fetchMetrics("instagram", "ig-token", f)).posts, IG_OUT());
  const [first, second, ...rest] = lists(f);
  assert.match(first, /,is_comment_enabled$/);
  assert.doesNotMatch(second, /is_comment_enabled/);
  assert.equal(rest.length, 0);
  // 400 dışı hata: tekrar yok
  const g = fakeFetch(igPostRoutes([igNoField(500)]));
  await assert.rejects(fetchMetrics("instagram", "ig-token", g), e => e instanceof ProviderError && e.code === "500:100");
  assert.equal(lists(g).length, 1);
  // Token hatası tekrarda da döner ve yukarı iletilir
  const h = fakeFetch(igPostRoutes([[`${IGV}/me/media?`, [400, { error: { message: "Invalid OAuth access token", type: "OAuthException", code: 190 } }]]]));
  await assert.rejects(fetchMetrics("instagram", "ig-token", h), e => e instanceof ProviderError && e.code === "400:190");
  assert.equal(lists(h).length, 2);
});

// Sayfalı listeler: i. gönderi/video; beğeni i, yorum 1 (TikTok'ta izlenme 10 × i)
const span = (a, b, fn) => Array.from({ length: b - a }, (_, i) => fn(a + i));
const igm = i => ({ id: `n${i}`, like_count: i, comments_count: 1, permalink: `https://www.instagram.com/p/N${i}/`, timestamp: "2026-10-01T10:00:00+0000", media_type: "IMAGE" });
// Instagram sayfası k (imleç "c<k>"); son sayfada paging.next yok. paging.next adresi açılmamalı (evil.test).
// status: is_comment_enabled istenince bu durumla reddedilir
const igPages = (pages, status = 0) => [`${IGV}/me/media?`, u => {
  const q = new URL(u).searchParams;
  if (status && q.get("fields").includes("is_comment_enabled")) return igNoField(status)[1](u);
  const k = q.has("after") ? Number(q.get("after").slice(1)) : 0, more = k + 1 < pages.length;
  return [200, { data: pages[k], paging: { cursors: { after: more ? `c${k + 1}` : "son" }, ...(more ? { next: "https://evil.test/next" } : {}) } }];
}];

test("metrikler: Instagram listesi imleçle en çok 4 sayfa (paging.next açılmaz), alan reddi sonraki sayfalarda da geçerli; insights ve ortalama son 12, aktarım hepsi", async () => {
  // 5 sayfa var, 4'ü okunur; 2. sayfa 1. sayfanın son gönderisiyle başlar (kayan liste): bir kez aktarılır
  const pages = [span(0, 10, igm), span(9, 20, igm), span(20, 30, igm), span(30, 40, igm), span(40, 50, igm)];
  const f = fakeFetch(igRoutes([[`${IGV}/n0/insights?`, [200, { data: [{ name: "views", total_value: { value: 70 } }] }]], igPages(pages, 400)]));
  const m = await fetchMetrics("instagram", "ig-token", f);
  assert.deepEqual(m.posts.map(p => p.url), span(0, 40, igm).map(x => x.permalink));
  assert.deepEqual([m.posts_sampled, m.posts_recent, m.avg_views, m.avg_likes, m.avg_comments], [12, 12, 70, 6, 1]);
  const ls = f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).map(c => new URL(c.url).searchParams);
  assert.deepEqual(ls.map(q => [q.get("after"), q.get("limit"), q.get("fields").includes("is_comment_enabled")]),
    [[null, "50", true], [null, "50", false], ["c1", "50", false], ["c2", "50", false], ["c3", "50", false]]);
  assert.ok(f.calls.every(c => c.url.startsWith(IGV)));
  assert.deepEqual(insightsOf(f), span(0, 12, i => `n${i}`));
  // Son sayfada (paging.next yok) durur; sonraki sayfanın hatası o ana kadar gelenleri bırakır
  const g = fakeFetch(igRoutes([igPages(pages.slice(0, 2))]));
  assert.equal((await fetchMetrics("instagram", "ig-token", g)).posts.length, 20);
  assert.equal(lists(g).length, 2);
  const h = fakeFetch(igRoutes([[`${IGV}/me/media?`, u => new URL(u).searchParams.has("after") ? [500, { error: { message: "x", code: 1 } }] : igPages(pages)[1](u)]]));
  assert.deepEqual((await fetchMetrics("instagram", "ig-token", h)).posts.map(p => p.url), span(0, 10, igm).map(x => x.permalink));
  assert.equal(lists(h).length, 2);
});

const ttv = i => ({ id: `w${i}`, create_time: Date.UTC(2026, 9, 1) / 1000, share_url: `https://www.tiktok.com/@inf_tt/video/w${i}`, view_count: 10 * i, like_count: i, comment_count: 1 });
// TikTok sayfası: imleç k (ilk sayfada yok) → önceki sayfanın son videosu ve w(3k)…w(3k+2); sonraki imleç next(k)
const ttPages = ({ next = k => k + 1, more = () => true, fail = -1 } = {}) => [`${TT}/video/list/`, (u, b) => {
  const k = b.cursor ?? 0;
  if (k === fail) return [500, { error: { code: "internal_error", message: "" } }];
  return [200, { data: { videos: [...(k ? [ttv(3 * k - 1)] : []), ...span(3 * k, 3 * k + 3, ttv)], cursor: next(k), has_more: more(k) }, error: { code: "ok" } }];
}];

test("metrikler: TikTok listesi imleçle (has_more) en çok 5 sayfa, video bir kez; ortalama son 12", async () => {
  const f = fakeFetch(ttRoutes([ttPages()]));
  const m = await fetchMetrics("tiktok", "t", f);
  assert.deepEqual(m.posts.map(p => p.url), span(0, 15, i => `https://www.tiktok.com/@inf_tt/video/w${i}`));
  assert.deepEqual([m.posts_sampled, m.posts_recent, m.avg_views, m.avg_likes, m.avg_comments], [12, 12, 55, 6, 1]);
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${TT}/video/list/`)).map(c => c.body),
    [{ max_count: 20 }, ...span(1, 5, cursor => ({ max_count: 20, cursor }))]);
  // has_more false, sayı olmayan imleç ya da sonraki sayfanın hatası: o ana kadar gelenler
  const run = async opt => {
    const g = fakeFetch(ttRoutes([ttPages(opt)]));
    return [(await fetchMetrics("tiktok", "t", g)).posts.length, g.calls.filter(c => c.url.startsWith(`${TT}/video/list/`)).length];
  };
  assert.deepEqual(await run({ more: k => k < 1 }), [6, 2]);
  assert.deepEqual(await run({ next: () => "abc" }), [3, 1]);
  assert.deepEqual(await run({ fail: 2 }), [6, 3]);
});

const ytv = id => ({ id, snippet: { publishedAt: "2026-10-01T08:00:00Z", title: id, thumbnails: {} }, statistics: { viewCount: "10", likeCount: "1" }, status: { privacyStatus: "public", uploadStatus: "processed" } });
const ytUrl = i => `https://www.youtube.com/watch?v=v${i}`;
// Yükleme listesi sayfası k (jeton "t<k>"): v(50k)…v(50k+49), son sayfa dışında nextPageToken. Videolar istenenin
// tersi sırayla döner. failList / failPart: o liste sayfası ya da video parçası 500 döner
const ytPages = ({ pages = 5, failList = -1, failPart = -1 } = {}) => [
  [`${YT}/playlistItems?`, u => {
    const t = new URL(u).searchParams.get("pageToken"), k = t ? Number(t.slice(1)) : 0;
    if (k === failList) return [500, { error: { code: 500, message: "x" } }];
    return [200, { items: span(50 * k, 50 * k + 50, i => ({ contentDetails: { videoId: `v${i}` } })), ...(k + 1 < pages ? { nextPageToken: `t${k + 1}` } : {}) }];
  }],
  [`${YT}/videos?`, u => {
    const ids = new URL(u).searchParams.get("id").split(",");
    return Number(ids[0].slice(1)) / 50 === failPart ? [500, { error: { code: 500, message: "x" } }] : [200, { items: ids.map(ytv).reverse() }];
  }],
];

test("metrikler: YouTube yükleme listesi sayfa sayfa (en çok 4), videolar 50'şer ve yalnız gereken alanlarla; liste sırası korunur", async t => {
  t.mock.method(console, "log", () => {}); // kitle raporu yolu yok: "yt audience error 404"
  const f = fakeFetch(ytRoutes(ytPages()));
  const m = await fetchMetrics("youtube", "t", f);
  assert.deepEqual(m.posts.map(p => p.url), span(0, 200, ytUrl));
  assert.deepEqual([m.posts_sampled, m.posts_recent, m.avg_views, m.avg_likes], [12, 12, 10, 1]);
  const pl = f.calls.filter(c => c.url.startsWith(`${YT}/playlistItems?`)).map(c => new URL(c.url).searchParams);
  assert.deepEqual(pl.map(q => [q.get("pageToken"), q.get("maxResults"), q.get("playlistId"), q.get("fields")]),
    [null, "t1", "t2", "t3"].map(t => [t, "50", "UU1", "nextPageToken,items/contentDetails/videoId"]));
  const vs = f.calls.filter(c => c.url.startsWith(`${YT}/videos?`)).map(c => new URL(c.url).searchParams);
  assert.deepEqual(vs.map(q => q.get("id")), span(0, 4, k => span(50 * k, 50 * k + 50, i => `v${i}`).join(",")));
  assert.ok(vs.every(q => q.get("part") === "snippet,statistics,status"
    && q.get("fields") === "items(id,snippet(publishedAt,title,thumbnails),statistics(viewCount,likeCount,commentCount),status(privacyStatus,uploadStatus))"));
  assert.equal(f.calls.length, 11); // profil + 4 liste sayfası + 4 video parçası + 2 kitle raporu
  // Sonraki liste sayfası ya da video parçası gelmezse eksik kalır; ilk video parçasının hatası yukarı çıkar
  const posts = async opt => (await fetchMetrics("youtube", "t", fakeFetch(ytRoutes(ytPages(opt))))).posts.map(p => p.url);
  assert.deepEqual(await posts({ pages: 1 }), span(0, 50, ytUrl));
  assert.deepEqual(await posts({ failList: 1 }), span(0, 50, ytUrl));
  assert.deepEqual(await posts({ failPart: 2 }), [...span(0, 100, ytUrl), ...span(150, 200, ytUrl)]);
  await assert.rejects(fetchMetrics("youtube", "t", fakeFetch(ytRoutes(ytPages({ failPart: 0 })))), e => e instanceof ProviderError && e.code === "500:500");
});

// Üst videolar (ve aboneler) raporu tam 200 satır: v0…v198 ve listede olmayan zz; v199 raporda yok
const ytTop200 = opt => [YTA, u => new URL(u).searchParams.get("dimensions") === "video"
  ? [200, { columnHeaders: YT_BEST.columnHeaders, rows: [...span(0, 199, i => [`v${i}`, 300 - i, 10, 60, 50, 0]), ["zz", 1, 1, 1, 1, 0]] }]
  : ytAudience(200, opt)[1](u)];

test("kitle: YouTube'da video başına raporlar en çok 16 çağrı: en yeni 2 video ve günden güne kayan eskiler; kanal kırılımı varsa 4 video 4'er, yoksa 8 video 2'şer çağrı", async () => {
  const run = async (opt, n, mul) => {
    const f = fakeFetch(ytRoutes([...ytPages(), ytTop200(opt)]));
    const m = await fetchMetrics("youtube", "t", f);
    const k = (Math.floor(Date.now() / 864e5) * mul) % 198, want = [0, 1, ...span(0, n - 2, i => 2 + (k + i) % 198)];
    const per = f.calls.map(c => new URL(c.url).searchParams).filter(q => q.get("filters")?.startsWith("video=="));
    assert.equal(per.length, 16);
    assert.deepEqual([...new Set(per.map(q => q.get("filters")))].sort(), want.map(i => `video==v${i}`).sort());
    assert.deepEqual(m.posts.flatMap((p, i) => p.audience.sources ? [i] : []), want.toSorted((a, b) => a - b));
    // İzlenme özeti raporda olan her videoya; tam 200 satırlık raporda olmayan v199'a yazılmaz
    assert.equal(m.posts.filter(p => p.audience.watch).length, 199);
    assert.equal(m.posts[199].audience.watch, undefined);
    return [m, per.map(q => q.get("dimensions"))];
  };
  const w0 = { at: ymd(0), from: "2026-09-30", to: ymd(1), views: 300, minutes: 10, avg_s: 60, avg_pct: 50, subs: 0, sub_views: 300 };
  const [m, dims] = await run(undefined, 4, 2);
  assert.deepEqual(m.posts[0].audience, { unlisted: false, watch: w0, sources: ytSrc("2026-09-30"), viewers: YT_VIEWERS, demo: { at: ymd(0), ok: true, views: 300 } });
  assert.deepEqual(dims.sort(), ["ageGroup,gender", "country", "deviceType", "insightTrafficSourceType"].flatMap(d => [d, d, d, d]));
  // Kanal eşiğin altında (few): yaş/cinsiyet/ülke sorulmaz, 8 video
  const [few, fdims] = await run({ empty: [null] }, 8, 6);
  assert.deepEqual(few.posts[0].audience, { unlisted: false, watch: w0, sources: ytSrc("2026-09-30") });
  assert.deepEqual(fdims.sort(), ["deviceType", "insightTrafficSourceType"].flatMap(d => Array(8).fill(d)));
  // 3 günden yeni video (a, bugün) ve üst videolar raporunda olmayan (0 izlenmeli sayılan) b sorulmaz; a'ya izlenme
  // özeti yazılır, b'ye 0 (rapor 200'den az satır)
  const fresh = fakeFetch(ytRoutes([
    [YTA, u => new URL(u).searchParams.get("dimensions") === "video" ? [200, { columnHeaders: YT_BEST.columnHeaders, rows: [YT_BEST.rows[1]] }] : ytAudience()[1](u)],
    [`${YT}/videos?`, [200, { items: [{ ...ytv("a"), snippet: { publishedAt: new Date().toISOString(), title: "a", thumbnails: {} } }, ytv("b")] }]],
  ]));
  const nf = await fetchMetrics("youtube", "t", fresh);
  assert.equal(fresh.calls.filter(c => new URL(c.url).searchParams.get("filters")?.startsWith("video==")).length, 0);
  assert.deepEqual(nf.posts.map(p => p.audience), [
    { unlisted: false, watch: { at: ymd(0), from: ymd(1), to: ymd(1), views: 700, minutes: 1400, avg_s: 120, avg_pct: 45.3, subs: 7, sub_views: 700 } },
    { unlisted: false, watch: { at: ymd(0), from: "2026-09-30", to: ymd(1), views: 0, minutes: 0, sub_views: 0 } },
  ]);
});

// ---- şifreleme ----

test("token şifreleme: gidiş-dönüş, her seferinde farklı, yanlış anahtar açamaz", async () => {
  const env = { OAUTH_TOKEN_KEY: KEY };
  const a = await encrypt(env, "gizli-token"), b = await encrypt(env, "gizli-token");
  assert.match(a, /^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/);
  assert.notEqual(a, b);
  assert.doesNotMatch(a, /gizli/);
  assert.equal(await decrypt(env, a), "gizli-token");
  assert.equal(await encrypt(env, null), null);
  assert.equal(await decrypt(env, null), null);
  await assert.rejects(decrypt({ OAUTH_TOKEN_KEY: Buffer.alloc(32, 8).toString("base64") }, a));
  await assert.rejects(decrypt(env, "v2.x.y"), /token_format/);
  await assert.rejects(encrypt({}, "x"), /token_key/);
});

// ---- uçlar ve sağlayıcı dönüşü ----

const ORIGIN = "http://localhost:8788";
// A11: app.socialmediacorner.co kaydı ai_consent + Turnstile (ts) ister. Bu yardımcıyla yapılan app kayıtlarına ikisi
// eklenir (gövdede varsa gövdedeki kalır) ve siteverify isteği başarılı yanıtlanır; diğer istekler testin kendi fetch'ine
// gider. A11 kuralları ayrı testlerde ham çağrıyla (a11Register) sınanır.
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
async function withSiteverify(run) {
  const prev = globalThis.fetch;
  globalThis.fetch = async (u, init) => (String(u) === SITEVERIFY ? Response.json({ success: true, hostname: "app.socialmediacorner.co", action: "register" }) : prev(u, init));
  try { return await run(); } finally { globalThis.fetch = prev; }
}
function api(env, origin = ORIGIN) {
  return async (method, path, { token, body, ip = "10.0.0.1" } = {}) => {
    const smcReg = method === "POST" && path === "/auth/register" && body && siteOf(env, origin) === "app.socialmediacorner.co";
    if (smcReg) body = { ai_consent: true, ts: "ts-ok", ...body };
    const headers = { "cf-connecting-ip": ip, "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const go = () => platform(req, new URL(req.url), env, origin, async () => {});
    const res = await (smcReg ? withSiteverify(go) : go());
    return { status: res.status, body: await res.json() };
  };
}

async function setup(extraEnv = {}, db = freshDb()) {
  const env = { DB: d1(db), DEV_ORIGINS: ORIGIN, PBKDF2_ITER: "10000", METRICS_ENABLED: "1", TURNSTILE_SECRET: "ts-gizli", ...extraEnv };
  const call = api(env);
  let ip = 0;
  const join = async (role, email) => {
    const r = await call("POST", "/auth/register", {
      ip: `10.0.1.${++ip}`, body: { name: email, email, password: "sifre-12345", role, consent: true, hp: "", t: 2000 },
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { token: r.body.token, id: r.body.user.id };
  };
  return { db, env, call, join };
}

const callback = (env, path) => {
  const req = new Request(`https://forms.test${path}`);
  return oauthCallback(req, new URL(req.url), env);
};
const count = (db, table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
// Bağlanmayı başlatır, state'i döndürür
const start = async (call, token, p = "instagram") => {
  const r = await call("POST", "/app/connect", { token, body: { platform: p } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return new URL(r.body.url).searchParams.get("state");
};
// Sağlayıcı dönüşü: panele pending ve fragment'ta bilet; bileti döndürür
const PENDING = /^http:\/\/localhost:8788\/panel\?oauth=(\w+)&result=pending#ticket=([A-Za-z0-9_-]{43})$/;
const land = async (env, state, p = "instagram", code = "kod-1") => {
  const r = await callback(env, `/oauth/${p}/callback?code=${code}&state=${state}`);
  assert.equal(r.status, 302);
  const m = PENDING.exec(r.headers.get("location"));
  assert.ok(m, r.headers.get("location"));
  assert.equal(m[1], p);
  return m[2];
};
const finish = (call, token, ticket) => call("POST", "/app/connect/finish", { token, body: { ticket } });
const fail = r => [r.status, r.body.error];

test("bağlantı uçları: yetki, yapılandırılmamış durum, METRICS_ENABLED kapalı", async () => {
  const { env, call, join } = await setup();
  const brand = await join("brand", "marka@x.co"), inf = await join("influencer", "inf@x.co");

  assert.equal((await call("GET", "/app/connections")).status, 401);
  const bl = await call("GET", "/app/connections", { token: brand.token });
  assert.equal(bl.status, 200);
  assert.deepEqual(bl.body.connectable, ["instagram", "tiktok", "youtube", "linkedin"]);
  assert.deepEqual(fail(await call("POST", "/app/connect", { token: brand.token, body: { platform: "instagram" } })), [409, "not_configured"]);
  assert.deepEqual(fail(await call("POST", "/app/connect", { token: brand.token, body: { platform: "linkedin" } })), [409, "not_configured"]);
  assert.deepEqual(fail(await finish(call, brand.token, "a".repeat(43))), [400, "ticket"]);
  assert.equal((await finish(call, undefined, "a".repeat(43))).status, 401);

  const list = await call("GET", "/app/connections", { token: inf.token });
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.connections.map(x => [x.platform, x.label]), [
    ["instagram", NOT_CONFIGURED], ["tiktok", NOT_CONFIGURED], ["youtube", NOT_CONFIGURED],
    ["x", NO_DATA], ["linkedin", NOT_CONFIGURED], ["twitch", NO_DATA],
  ]);
  const err = async platformName => fail(await call("POST", "/app/connect", { token: inf.token, body: { platform: platformName } }));
  assert.deepEqual(await err("linkedin"), [409, "not_configured"]);
  assert.deepEqual(await err("x"), [400, "no_api"]);
  assert.deepEqual(await err("myspace"), [400, "platform"]);
  assert.deepEqual(await err("instagram"), [409, "not_configured"]);
  assert.deepEqual(fail(await finish(call, inf.token, "a".repeat(43))), [400, "ticket"]);
  assert.equal((await call("POST", "/app/disconnect", { token: inf.token, body: { platform: "instagram" } })).status, 200);

  // Yapılandırılmamış dönüş adresi
  const r = await callback(env, "/oauth/instagram/callback?code=x&state=" + "a".repeat(43));
  assert.equal(r.status, 503);
  assert.equal(await r.text(), NOT_CONFIGURED);

  // METRICS_ENABLED kapalı: secret'lar girilmiş olsa da bağlanma uçları ve dönüş adresi kapalı. Liste yalnız
  // bağlı ve hatalı satırları döner (koparılabilsinler diye); bağı koparmak açık
  const off = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, METRICS_ENABLED: "0" });
  const inf2 = await off.join("influencer", "inf@x.co");
  const offList = await off.call("GET", "/app/connections", { token: inf2.token });
  assert.deepEqual([offList.status, offList.body], [200, { ok: true, disabled: true, connectable: ["instagram", "tiktok", "youtube", "linkedin"], connections: [] }]);
  for (const [method, path, body] of [
    ["POST", "/app/connect", { platform: "instagram" }], ["POST", "/app/connect/finish", { ticket: "a".repeat(43) }],
  ]) assert.deepEqual(fail(await off.call(method, path, { token: inf2.token, body })), [409, "disabled"], path);
  assert.equal((await callback(off.env, "/oauth/instagram/callback?code=x&state=" + "a".repeat(43))).status, 503);
  assert.equal((await off.call("POST", "/app/disconnect", { token: inf2.token, body: { platform: "instagram" } })).status, 200);
  assert.equal(count(off.db, "oauth_states"), 0);
});

test("Instagram bağlama: dönüş bağlamaz, bilet tek kullanımlık, token şifreli", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch(igRoutes());
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");

  const r = await call("POST", "/app/connect", { token: inf.token, body: { platform: "instagram" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const u = new URL(r.body.url);
  assert.equal(u.searchParams.get("redirect_uri"), "https://forms.test/oauth/instagram/callback");
  assert.doesNotMatch(r.body.url, /gizli/);
  const state = u.searchParams.get("state");
  assert.match(state, /^[A-Za-z0-9_-]{43}$/);
  const row = db.prepare("SELECT * FROM oauth_states").get();
  assert.equal(row.state_hash, hash(state));
  assert.equal(row.return_to, `${ORIGIN}/panel`);
  assert.equal(row.redirect_uri, "https://forms.test/oauth/instagram/callback");
  assert.equal(row.user_id, inf.id);
  assert.equal(row.ticket_hash, null);

  // Sağlayıcı dönüşü: sağlayıcı çağrılmaz, hiçbir şey bağlanmaz; kod şifreli saklanır, bilet fragment'ta
  const res = await callback(env, `/oauth/instagram/callback?code=kod-1&state=${state}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
  assert.equal(res.headers.get("cache-control"), "no-store");
  const ticket = PENDING.exec(res.headers.get("location"))?.[2];
  assert.ok(ticket, res.headers.get("location"));
  const held = db.prepare("SELECT * FROM oauth_states").get();
  assert.equal(held.ticket_hash, hash(ticket));
  assert.doesNotMatch(held.code, /kod-1/);
  assert.equal(await decrypt(env, held.code), "kod-1");
  assert.equal(net.calls.length, 0);
  assert.equal(count(db, "oauth_tokens"), 0);
  assert.equal(count(db, "social_accounts"), 0);

  // Aynı state ikinci kez kullanılamaz: ne yeni kodla ne redle
  assert.equal((await callback(env, `/oauth/instagram/callback?code=kod-2&state=${state}`)).status, 400);
  assert.equal((await callback(env, `/oauth/instagram/callback?error=access_denied&state=${state}`)).status, 400);
  assert.equal(await decrypt(env, db.prepare("SELECT code FROM oauth_states").get().code), "kod-1");

  // Panel bileti oturumla gönderir; bağlama burada
  const done = await finish(call, inf.token, ticket);
  assert.equal(done.status, 200, JSON.stringify(done.body));
  assert.deepEqual(done.body.connection, { platform: "instagram", handle: "inf_ig" });
  assert.equal(net.calls[0].body.redirect_uri, "https://forms.test/oauth/instagram/callback");
  assert.equal(net.calls[0].body.code, "kod-1");
  const acc = db.prepare("SELECT * FROM social_accounts WHERE user_id = ?").get(inf.id);
  assert.deepEqual([acc.platform, acc.handle, acc.external_id, acc.status, acc.error], ["instagram", "inf_ig", "1784", "connected", null]);
  assert.ok(acc.connected_at);
  const tok = db.prepare("SELECT * FROM oauth_tokens WHERE user_id = ?").get(inf.id);
  assert.equal(tok.refresh_token, null);
  assert.ok(tok.expires_at);
  assert.doesNotMatch(tok.access_token, /ig-uzun-token/);
  assert.equal(await decrypt(env, tok.access_token), "ig-uzun-token");
  assert.equal(count(db, "oauth_states"), 0);

  // Bilet ikinci kez kullanılamaz
  assert.deepEqual(fail(await finish(call, inf.token, ticket)), [400, "ticket"]);
  const list = await call("GET", "/app/connections", { token: inf.token });
  assert.deepEqual(list.body.connections.slice(0, 3).map(x => [x.platform, x.status, x.handle]),
    [["instagram", "connected", "inf_ig"], ["tiktok", "not_configured", null], ["youtube", "not_configured", null]]);

  // Kullanıcı reddederse: denied, state silinir, bağlantı değişmez
  const denied = await callback(env, `/oauth/instagram/callback?error=access_denied&state=${await start(call, inf.token)}`);
  assert.equal(denied.headers.get("location"), `${ORIGIN}/panel?oauth=instagram&result=denied`);
  assert.equal(count(db, "oauth_states"), 0);
  assert.equal(count(db, "oauth_tokens"), 1);

  // Sağlayıcı hatası: dönüş yine bilet verir, finish 502; eski bağlantı ve token değişmez
  net = fakeFetch([["https://api.instagram.com/oauth/access_token", [400, { error_type: "OAuthException", code: 400, error_message: "bad code" }]]]);
  assert.deepEqual(fail(await finish(call, inf.token, await land(env, await start(call, inf.token), "instagram", "bozuk"))), [502, "provider"]);
  assert.equal(await decrypt(env, db.prepare("SELECT access_token FROM oauth_tokens").get().access_token), "ig-uzun-token");

  // Platform kimliği dönmezse bağlanmaz
  net = fakeFetch(igRoutes([[`${IGV}/me?`, [200, { username: "kimliksiz" }]]]));
  assert.deepEqual(fail(await finish(call, inf.token, await land(env, await start(call, inf.token)))), [502, "provider"]);
  assert.deepEqual({ ...db.prepare("SELECT handle, external_id FROM social_accounts").get() }, { handle: "inf_ig", external_id: "1784" });

  // Geçersiz, süresi dolmuş ya da başka platformun state'i
  assert.equal((await callback(env, "/oauth/instagram/callback?code=x&state=kisa")).status, 400);
  const old = "o".repeat(43);
  db.prepare("INSERT INTO oauth_states (state_hash, user_id, platform, return_to, redirect_uri, expires_at) VALUES (?, ?, 'instagram', ?, 'r', datetime('now', '-1 minutes'))")
    .run(hash(old), inf.id, `${ORIGIN}/panel`);
  assert.equal((await callback(env, `/oauth/instagram/callback?code=x&state=${old}`)).status, 400);
  assert.equal((await callback(env, `/oauth/instagram/callback?error=access_denied&state=${old}`)).status, 400);
  const other = "t".repeat(43);
  db.prepare("INSERT INTO oauth_states (state_hash, user_id, platform, return_to, redirect_uri, expires_at) VALUES (?, ?, 'tiktok', 'https://kotu.example', 'r', datetime('now', '+5 minutes'))")
    .run(hash(other), inf.id);
  assert.equal((await callback(env, `/oauth/instagram/callback?code=x&state=${other}`)).status, 400);
  assert.equal((await callback(env, "/oauth/myspace/callback?code=x")).status, 404);

  // Bağı koparma: token silinir, hesap "revoked", platform kimliği boşalır; Instagram'da iptal ucu yok
  net = fakeFetch([]);
  assert.equal((await call("POST", "/app/disconnect", { token: inf.token, body: { platform: "instagram" } })).status, 200);
  assert.equal(count(db, "oauth_tokens"), 0);
  assert.deepEqual({ ...db.prepare("SELECT status, external_id FROM social_accounts").get() }, { status: "revoked", external_id: null });
  assert.equal(net.calls.length, 0);
  assert.equal((await call("GET", "/app/connections", { token: inf.token })).body.connections[0].status, "available");
});

test("başkasının bileti hiçbir şey bağlamaz ve yanar (RFC 6749 §10.12)", async t => {
  const net = fakeFetch(igRoutes());
  t.mock.method(globalThis, "fetch", net);
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), v = await join("influencer", "v@x.co");

  // A kendi onay adresini V'ye gönderir; V onaylar, sağlayıcı V'nin tarayıcısını panele biletle döndürür
  const ticket = await land(env, await start(call, a.token));
  // V'nin oturumu bileti gönderir: ticket_owner (bilet başka hesabın), kod takası yapılmaz
  assert.deepEqual(fail(await finish(call, v.token, ticket)), [403, "ticket_owner"]);
  // Bilet yandı: A eline geçirse de kullanamaz
  assert.deepEqual(fail(await finish(call, a.token, ticket)), [400, "ticket"]);
  assert.equal(net.calls.length, 0);
  assert.equal(count(db, "oauth_tokens"), 0);
  assert.equal(count(db, "social_accounts"), 0);
  assert.equal(count(db, "oauth_states"), 0);
});

test("bir platform hesabı tek kullanıcıya bağlanır (taken)", async t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", fakeFetch(igRoutes()));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const u1 = await join("influencer", "u1@x.co"), u2 = await join("influencer", "u2@x.co");
  const connect = async u => finish(call, u.token, await land(env, await start(call, u.token)));
  const rows = (table, u) => db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`).get(u.id).n;

  assert.equal((await connect(u1)).status, 200);
  assert.deepEqual(fail(await connect(u2)), [409, "taken"]);
  assert.equal(rows("social_accounts", u2), 0);
  assert.equal(rows("oauth_tokens", u2), 0);

  // Yarış: ön kontrolü geçse bile UNIQUE(platform, external_id) engeller, token yazılmaz
  const prep = env.DB.prepare;
  env.DB.prepare = sql => (/^SELECT 1 FROM social_accounts/.test(sql) ? { bind: () => ({ first: async () => null }) } : prep(sql));
  assert.deepEqual(fail(await connect(u2)), [409, "taken"]);
  env.DB.prepare = prep;
  assert.equal(rows("social_accounts", u2), 0);
  assert.equal(rows("oauth_tokens", u2), 0);

  // Aynı kullanıcı yeniden bağlanabilir
  assert.equal((await connect(u1)).status, 200);
  assert.equal(count(db, "social_accounts"), 1);

  // u1 bağı koparınca hesap u2'ye bağlanabilir
  assert.equal((await call("POST", "/app/disconnect", { token: u1.token, body: { platform: "instagram" } })).status, 200);
  assert.equal((await connect(u2)).status, 200);
  const owners = db.prepare("SELECT user_id, status, external_id FROM social_accounts ORDER BY user_id").all().map(x => ({ ...x }));
  assert.deepEqual(owners, [{ user_id: u1.id, status: "revoked", external_id: null }, { user_id: u2.id, status: "connected", external_id: "1784" }]);
});

// 0028: aynı sosyal hesap Brand Corner'da ve Social Media Corner'da (farklı site, farklı kullanıcı) aynı anda bağlı kalır
const ticketOf = async (env, state, p) => {
  const r = await callback(env, `/oauth/${p}/callback?code=kod-1&state=${state}`);
  assert.equal(r.status, 302);
  const m = /[?&]oauth=(\w+)&result=pending#ticket=([A-Za-z0-9_-]{43})$/.exec(r.headers.get("location"));
  assert.ok(m, r.headers.get("location"));
  return m[2];
};
async function twoSites(t, extraEnv) {
  const s = await setup({ ACCOUNTS_ENABLED: "1", ...extraEnv });
  const bc = api(s.env, "https://brandcorner.co"), app = api(s.env, "https://app.socialmediacorner.co"); // BC/APP aşağıda tanımlı
  const reg = async (call, email) => {
    const r = await call("POST", "/auth/register", { body: { name: email, email, password: "sifre-12345", role: "brand", consent: true, hp: "", t: 2000 } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { token: r.body.token, id: r.body.user.id, call };
  };
  const connect = async (u, p) => {
    const st = await u.call("POST", "/app/connect", { token: u.token, body: { platform: p } });
    assert.equal(st.status, 200, JSON.stringify(st.body));
    return u.call("POST", "/app/connect/finish", { token: u.token, body: { ticket: await ticketOf(s.env, new URL(st.body.url).searchParams.get("state"), p) } });
  };
  const off = (u, p) => u.call("POST", "/app/disconnect", { token: u.token, body: { platform: p } });
  const acc = (u, p) => ({ ...s.db.prepare("SELECT status, external_id, site FROM social_accounts WHERE user_id = ? AND platform = ?").get(u.id, p) });
  const tokens = (u, p) => s.db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens WHERE user_id = ? AND platform = ?").get(u.id, p).n;
  return { ...s, bc, app, reg, connect, off, acc, tokens };
}

test("ortak hesap: aynı IG/TikTok/YouTube hesabı iki sitede aynı anda bağlı; aynı sitede ikinci kullanıcı yine taken", async t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", fakeFetch([...igRoutes(), ...ttRoutes(), ...ytRoutes()]));
  const s = await twoSites(t, ALL);
  const b1 = await s.reg(s.bc, "ortak@x.co"), a1 = await s.reg(s.app, "ortak@x.co"), b2 = await s.reg(s.bc, "baska@x.co");
  assert.equal(s.db.prepare("SELECT site FROM users WHERE id = ?").get(b1.id).site, "brandcorner.co");
  assert.equal(s.db.prepare("SELECT site FROM users WHERE id = ?").get(a1.id).site, "app.socialmediacorner.co");

  for (const p of ["instagram", "tiktok", "youtube"]) {
    assert.equal((await s.connect(b1, p)).status, 200, p);
    assert.equal((await s.connect(a1, p)).status, 200, p);
    const ext = s.acc(b1, p).external_id;
    assert.ok(ext, p);
    assert.deepEqual(s.acc(b1, p), { status: "connected", external_id: ext, site: "brandcorner.co" }, p);
    assert.deepEqual(s.acc(a1, p), { status: "connected", external_id: ext, site: "app.socialmediacorner.co" }, p);
    // Aynı sitede kural değişmez
    assert.deepEqual(fail(await s.connect(b2, p)), [409, "taken"], p);
    assert.equal(s.tokens(b2, p), 0, p);
    // Yeniden bağlanma öbür siteyi etkilemez
    assert.equal((await s.connect(a1, p)).status, 200, p);
    assert.equal(s.acc(b1, p).status, "connected", p);
  }

  // Yarış aynı sitede yine UNIQUE ile yakalanır (ön kontrol atlansa da), öbür sitedeki satır engel olmaz
  const prep = s.env.DB.prepare;
  s.env.DB.prepare = sql => (/^SELECT 1 FROM social_accounts/.test(sql) ? { bind: () => ({ first: async () => null }) } : prep(sql));
  assert.deepEqual(fail(await s.connect(b2, "instagram")), [409, "taken"]);
  s.env.DB.prepare = prep;
  assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM social_accounts WHERE user_id = ?").get(b2.id).n, 0);
});

test("ortak hesap: bir site bağı koparınca sağlayıcıda iptal yapılmaz, öbür sitenin bağı ve token'ı kalır; son bağda iptal yapılır", async t => {
  const logs = [];
  t.mock.method(console, "log", (...a) => logs.push(a.join(" ")));
  let net = fakeFetch([...ttRoutes(), ...ytRoutes()]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const s = await twoSites(t, { ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const b1 = await s.reg(s.bc, "ortak@x.co"), a1 = await s.reg(s.app, "ortak@x.co");
  const REVOKE_URL = { tiktok: `${TT}/oauth/revoke/`, youtube: "https://oauth2.googleapis.com/revoke" };
  for (const p of ["tiktok", "youtube"]) {
    net = fakeFetch([...ttRoutes(), ...ytRoutes()]);
    assert.equal((await s.connect(b1, p)).status, 200, p);
    assert.equal((await s.connect(a1, p)).status, 200, p);
    const ext = s.acc(a1, p).external_id;

    // Brand Corner koparır: yerel bağ kopar, sağlayıcı çağrılmaz, SMC bağlı kalır
    net = fakeFetch([[REVOKE_URL[p], [200, {}]]]);
    logs.length = 0;
    assert.equal((await s.off(b1, p)).status, 200, p);
    assert.equal(net.calls.length, 0, p);
    assert.deepEqual(logs, [`oauth revoke ${p} shared`]);
    assert.deepEqual(s.acc(b1, p), { status: "revoked", external_id: null, site: "brandcorner.co" }, p);
    assert.equal(s.tokens(b1, p), 0, p);
    assert.deepEqual(s.acc(a1, p), { status: "connected", external_id: ext, site: "app.socialmediacorner.co" }, p);
    assert.equal(s.tokens(a1, p), 1, p);

    // Son bağ: SMC koparınca iptal yapılır
    assert.equal((await s.off(a1, p)).status, 200, p);
    assert.deepEqual(net.calls.map(c => c.url), [REVOKE_URL[p]], p);
    assert.equal(s.acc(a1, p).status, "revoked", p);
  }
});

test("ortak hesap: Meta deauthorize iki sitedeki bağı da koparır", async t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", fakeFetch(igRoutes()));
  const s = await twoSites(t, { ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const b1 = await s.reg(s.bc, "ortak@x.co"), a1 = await s.reg(s.app, "ortak@x.co");
  assert.equal((await s.connect(b1, "instagram")).status, 200);
  assert.equal((await s.connect(a1, "instagram")).status, 200);
  const ext = s.acc(b1, "instagram").external_id;
  const rows = s.db.prepare("SELECT id FROM social_accounts WHERE platform = 'instagram' AND external_id = ?").all(ext);
  assert.equal(rows.length, 2);
  // metaCallback'in yaptığı gibi eşleşen her satır koparılır
  for (const u of [b1, a1]) await disconnectOAuth(s.env, u.id, "instagram", fakeFetch([]));
  for (const u of [b1, a1]) assert.equal(s.acc(u, "instagram").status, "revoked");
});

test("bilet: süresi dolunca, biçimi bozuksa ya da state yerine kullanılırsa geçersiz", async t => {
  const net = fakeFetch(igRoutes());
  t.mock.method(globalThis, "fetch", net);
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");

  const ticket = await land(env, await start(call, inf.token));
  db.prepare("UPDATE oauth_states SET expires_at = datetime('now', '-1 seconds')").run();
  assert.deepEqual(fail(await finish(call, inf.token, ticket)), [400, "ticket"]);
  for (const bad of ["", "kisa", "a".repeat(44), "a".repeat(42) + "=", 12, null, { ticket }]) {
    assert.deepEqual(fail(await finish(call, inf.token, bad)), [400, "ticket"], JSON.stringify(bad));
  }

  // State bilet yerine, bilet state yerine geçmez
  const state = await start(call, inf.token);
  assert.deepEqual(fail(await finish(call, inf.token, state)), [400, "ticket"]);
  const t2 = await land(env, state);
  assert.equal((await callback(env, `/oauth/instagram/callback?code=x&state=${t2}`)).status, 400);
  assert.equal(net.calls.length, 0);
});

test("bağı koparma: TikTok ve Google'da izin geri alınır; platform hazır değilse de satırlar silinir", async t => {
  const logs = [];
  t.mock.method(console, "log", (...a) => logs.push(a.join(" ")));
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  const put = async (p, ext) => {
    db.prepare("INSERT OR REPLACE INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, ?, 'h', ?, 'connected')").run(inf.id, p, ext);
    db.prepare("INSERT OR REPLACE INTO oauth_tokens (user_id, platform, access_token, refresh_token) VALUES (?, ?, ?, ?)")
      .run(inf.id, p, await encrypt(env, `${p}-access`), await encrypt(env, `${p}-refresh`));
  };
  const off = p => call("POST", "/app/disconnect", { token: inf.token, body: { platform: p } });
  const acc = p => ({ ...db.prepare("SELECT status, external_id, error FROM social_accounts WHERE user_id = ? AND platform = ?").get(inf.id, p) });
  const tokens = p => db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens WHERE user_id = ? AND platform = ?").get(inf.id, p).n;
  const REVOKED = { status: "revoked", external_id: null, error: null };

  // TikTok: access token iptal edilir
  await put("tiktok", "tt-1");
  net = fakeFetch([[`${TT}/oauth/revoke/`, [200, {}]]]);
  assert.equal((await off("tiktok")).status, 200);
  assert.deepEqual(net.calls.map(c => [c.url, c.method, c.body]),
    [[`${TT}/oauth/revoke/`, "POST", { client_key: "tt-client-key", client_secret: "tt-gizli-secret", token: "tiktok-access" }]]);
  assert.equal(tokens("tiktok"), 0);
  assert.deepEqual(acc("tiktok"), REVOKED);

  // YouTube: refresh token iptal edilir; sağlayıcı hata verse de bağ kopar, logda yalnızca kod
  await put("youtube", "UC1");
  net = fakeFetch([["https://oauth2.googleapis.com/revoke", [400, { error: "invalid_token" }]]]);
  assert.equal((await off("youtube")).status, 200);
  assert.deepEqual(net.calls.map(c => [c.url, c.body]), [["https://oauth2.googleapis.com/revoke", { token: "youtube-refresh" }]]);
  assert.equal(tokens("youtube"), 0);
  assert.deepEqual(acc("youtube"), REVOKED);
  assert.deepEqual(logs, ["oauth revoke youtube revoke:400"]);

  // Bağlı olmayan platform: ok, sağlayıcı çağrılmaz
  net = fakeFetch([]);
  assert.equal((await off("tiktok")).status, 200);
  assert.equal(net.calls.length, 0);

  // Hiçbir platform hazır değil (anahtar kaldırıldı): satırlar yine silinir, iptal denenmez
  await put("instagram", "1784");
  await put("tiktok", "tt-1");
  delete env.OAUTH_TOKEN_KEY;
  for (const p of ["instagram", "tiktok"]) {
    assert.equal((await off(p)).status, 200);
    assert.equal(tokens(p), 0);
    assert.deepEqual(acc(p), REVOKED);
  }
  assert.equal(net.calls.length, 0);
  assert.deepEqual(fail(await off("x")), [400, "platform"]);
  assert.equal((await off("linkedin")).status, 200);
  assert.equal(net.calls.length, 0);
});

test("syncAccount: süresi dolan token yenilenir, sonuç social_accounts'a yazılır", async t => {
  t.mock.method(console, "log", () => {}); // kitle raporu yolu yok: "yt audience error 404"
  const { db, env, join } = await setup({ ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  const put = async (p, ext, access, refresh, expiresSql) => {
    db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, ?, 'eski', ?, 'connected')").run(inf.id, p, ext);
    db.prepare(`INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token, expires_at) VALUES (?, ?, ?, ?, datetime('now', '${expiresSql}'))`)
      .run(inf.id, p, await encrypt(env, access), await encrypt(env, refresh));
  };
  const tok = p => db.prepare("SELECT * FROM oauth_tokens WHERE user_id = ? AND platform = ?").get(inf.id, p);
  const acc = p => db.prepare("SELECT * FROM social_accounts WHERE user_id = ? AND platform = ?").get(inf.id, p);

  await assert.rejects(syncAccount(env, inf.id, "tiktok", fakeFetch([])), e => e.code === "not_connected");
  await assert.rejects(syncAccount(env, inf.id, "instagram", fakeFetch([])), e => e.code === "not_configured");

  // TikTok: süresi geçmiş, yenilenir; yeni refresh token da saklanır
  await put("tiktok", "tt-1", "tt-eski-access", "tt-eski-refresh", "-1 hours");
  const tf = fakeFetch(ttRoutes());
  const m = await syncAccount(env, inf.id, "tiktok", tf);
  assert.deepEqual([m.followers, m.avg_views, m.handle], [12000, 6000, "inf_tt"]);
  assert.deepEqual(tf.calls[0].body, { client_key: "tt-client-key", client_secret: "tt-gizli-secret", grant_type: "refresh_token", refresh_token: "tt-eski-refresh" });
  assert.equal(tf.calls[1].headers.authorization, "Bearer tt-yeni-access");
  const t1 = tok("tiktok");
  assert.equal(await decrypt(env, t1.access_token), "tt-yeni-access");
  assert.equal(await decrypt(env, t1.refresh_token), "tt-yeni-refresh");
  assert.equal(acc("tiktok").handle, "inf_tt");
  assert.equal(acc("tiktok").error, null);

  // YouTube: geçerli token yenilenmez; yenilemede refresh token gelmezse eskisi kalır
  await put("youtube", "UC1", "yt-access", "yt-refresh", "+1 hours");
  const yf = fakeFetch(ytRoutes());
  await syncAccount(env, inf.id, "youtube", yf);
  assert.equal(yf.calls.some(c => c.url.startsWith("https://oauth2.googleapis.com")), false);
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '+5 minutes') WHERE platform = 'youtube'").run();
  await syncAccount(env, inf.id, "youtube", yf);
  assert.equal(await decrypt(env, tok("youtube").access_token), "yt-yeni-access");
  assert.equal(await decrypt(env, tok("youtube").refresh_token), "yt-refresh");

  // Sağlayıcı reddederse hata kodu kaydedilir, listede "error"
  const revoked = fakeFetch([[`${YT}/channels?`, [401, { error: { code: 401, message: "Invalid Credentials" } }]]]);
  await assert.rejects(syncAccount(env, inf.id, "youtube", revoked), e => e.code === "401:401");
  assert.equal(acc("youtube").error, "401:401");
  const list = await listConnections(env, inf.id);
  assert.deepEqual(list.slice(0, 3).map(x => [x.platform, x.status]), [["instagram", "not_configured"], ["tiktok", "connected"], ["youtube", "error"]]);
});

test("dönüş adresi ham Origin'den değil: https, port ve yol yok; yalnız DEV_ORIGINS birebir", async () => {
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  const backTo = async origin => {
    const r = await api(env, origin)("POST", "/app/connect", { token: inf.token, body: { platform: "instagram" } });
    assert.equal(r.status, 200, `${origin} ${JSON.stringify(r.body)}`);
    const state = new URL(r.body.url).searchParams.get("state");
    return [state, db.prepare("SELECT return_to FROM oauth_states WHERE state_hash = ?").get(hash(state)).return_to];
  };
  const cases = [
    ["https://brandcorner.co", "https://brandcorner.co/panel"],
    ["https://www.brandcorner.co", "https://www.brandcorner.co/panel"],
    ["https://pr-7.web-brandcorner.pages.dev", "https://pr-7.web-brandcorner.pages.dev/panel"],
    [ORIGIN, `${ORIGIN}/panel`],
    // Alan adı doğru ama port, kullanıcı ya da yol saldırganın: doğrulanmış siteye düşer
    ["https://brandcorner.co:8443", "https://brandcorner.co/panel"],
    ["https://x@brandcorner.co", "https://brandcorner.co/panel"],
    ["https://www.brandcorner.co/p?x=", "https://brandcorner.co/panel"],
    // http yalnız localhost/127.0.0.1 için; öbür alanlarda 403
    ["http://brandcorner.co", null],
    ["http://pr-7.web-brandcorner.pages.dev", null],
    ["http://localhost:9999", null],
  ];
  for (const [origin, want] of cases) {
    if (want === null) {
      const r = await api(env, origin)("POST", "/app/connect", { token: inf.token, body: { platform: "instagram" } });
      assert.deepEqual(fail(r), [403, "origin"], origin);
      continue;
    }
    assert.equal((await backTo(origin))[1], want, origin);
  }
  // Sağlayıcı dönüşü bileti bu adrese götürür
  const [state] = await backTo("https://brandcorner.co:8443");
  const r = await callback(env, `/oauth/instagram/callback?code=k&state=${state}`);
  assert.match(r.headers.get("location"), /^https:\/\/brandcorner\.co\/panel\?oauth=instagram&result=pending#ticket=[A-Za-z0-9_-]{43}$/);
});

// Sahte SMTP sunucusu: her komuta beklenen yanıtı verir, DATA'dan sonraki iletiyi yakalar
function fakeSmtp() {
  const sent = [], enc = new TextEncoder(), dec = new TextDecoder();
  globalThis.__smtpConnect = () => {
    const queue = ["220 hazir\r\n"];
    let waiting = null, data = false;
    const push = line => {
      if (waiting) { const w = waiting; waiting = null; w({ value: enc.encode(line), done: false }); } else queue.push(line);
    };
    return {
      writable: { getWriter: () => ({ write: async bytes => {
        const line = dec.decode(bytes);
        if (data) { data = false; sent.push(line); return push("250 tamam\r\n"); }
        if (line.startsWith("DATA")) { data = true; return push("354 devam\r\n"); }
        push({ EHLO: "250 tamam", AUTH: "235 tamam", MAIL: "250 tamam", RCPT: "250 tamam", QUIT: "221 hosca kal" }[line.slice(0, 4)] + "\r\n");
      } }) },
      readable: { getReader: () => ({
        read: () => queue.length ? Promise.resolve({ value: enc.encode(queue.shift()), done: false }) : new Promise(r => { waiting = r; }),
      }) },
      close: async () => {},
    };
  };
  return sent;
}
// İletinin düz metin ve HTML bölümleri (base64)
const mailParts = msg => ["plain", "html"].map(kind => {
  const m = msg.match(new RegExp(`Content-Type: text/${kind}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)\r\n--`));
  return Buffer.from(m[1].replace(/\r\n/g, ""), "base64").toString("utf8");
});

test("şifre sıfırlama linki ham Origin'den değil doğrulanmış siteden kurulur", async t => {
  const sent = fakeSmtp();
  t.after(() => { delete globalThis.__smtpConnect; });
  const { db, env, join } = await setup({ SMTP_USER: "noreply@brandcorner.co", SMTP_PASS: "test-sifre" });
  await join("brand", "marka@x.co");
  const linkFor = async origin => {
    db.prepare("DELETE FROM auth_attempts").run();
    const before = sent.length;
    const r = await api(env, origin)("POST", "/auth/forgot", { body: { email: "marka@x.co", lang: "tr" } });
    assert.equal(r.status, 200, `${origin} ${JSON.stringify(r.body)}`);
    assert.equal(sent.length, before + 1, origin);
    const parts = mailParts(sent.at(-1));
    for (const part of parts) assert.equal(part.includes("evil.example"), false, origin);
    return parts[0].match(/https?:\/\/\S+#t=[A-Za-z0-9_-]{43}/)?.[0];
  };
  const cases = [
    ["https://brandcorner.co", "https://brandcorner.co"],
    ["https://www.brandcorner.co", "https://www.brandcorner.co"],
    [ORIGIN, ORIGIN],
    // Alan adı doğru ama Origin'in geri kalanı saldırganın: link doğrulanmış siteye döner
    ["https://brandcorner.co/ Yeni adres: https://evil.example/r", "https://brandcorner.co"],
    ["https://brandcorner.co/x https://evil.example", "https://brandcorner.co"],
    ["https://brandcorner.co:8443", "https://brandcorner.co"],
    ["https://evil.example@brandcorner.co", "https://brandcorner.co"],
  ];
  for (const [origin, base] of cases) {
    const link = await linkFor(origin);
    assert.ok(link?.startsWith(`${base}/sifre-yenile#t=`), `${origin} → ${link}`);
  }
  // http şeması (localhost dışı) 403, e-posta gitmez
  const n = sent.length;
  assert.deepEqual(fail(await api(env, "http://brandcorner.co")("POST", "/auth/forgot", { body: { email: "marka@x.co", lang: "tr" } })), [403, "origin"]);
  assert.equal(sent.length, n);
});

test("syncAccount: okuma ile yazma arasında hesap değişirse eski token ve kullanıcı adı yazılmaz", async () => {
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  const tok = () => db.prepare("SELECT * FROM oauth_tokens WHERE user_id = ? AND platform = 'tiktok'").get(inf.id);
  const acc = () => db.prepare("SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(inf.id);
  const reset = async (ext, expiresSql) => {
    db.prepare("DELETE FROM social_accounts").run();
    db.prepare("DELETE FROM oauth_tokens").run();
    db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'tiktok', 'eski', ?, 'connected')").run(inf.id, ext);
    db.prepare(`INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token, expires_at) VALUES (?, 'tiktok', ?, ?, datetime('now', '${expiresSql}'))`)
      .run(inf.id, await encrypt(env, "tt-eski-access"), await encrypt(env, "tt-eski-refresh"));
  };
  const other = await encrypt(env, "baska-access");
  const changed = e => e instanceof ProviderError && e.code === "changed";

  // Yenileme sürerken başka bir senkron ya da yeniden bağlama token'ı değiştirdi: yeni token ezilmez
  await reset("tt-1", "-1 hours");
  const race = fakeFetch(ttRoutes([[`${TT}/oauth/token/`, () => {
    db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE platform = 'tiktok'").run(other);
    return [200, { access_token: "tt-yeni-access", refresh_token: "tt-yeni-refresh", expires_in: 86400, open_id: "tt-1" }];
  }]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", race), changed);
  assert.equal(tok().access_token, other);
  assert.equal(await decrypt(env, tok().refresh_token), "tt-eski-refresh");
  assert.deepEqual([acc().handle, acc().error], ["eski", null]);
  assert.equal(race.calls.some(c => c.url.startsWith(`${TT}/user/info/`)), false);

  // Ölçüm alınırken kullanıcı başka bir hesap bağladı: eski hesabın kullanıcı adı yenisine yazılmaz
  await reset("tt-1", "+1 hours");
  const swap = fakeFetch(ttRoutes([[`${TT}/user/info/`, () => {
    db.prepare("UPDATE social_accounts SET external_id = 'tt-2', handle = 'yeni' WHERE platform = 'tiktok'").run();
    return [200, { data: { user: { open_id: "tt-1", username: "inf_tt", follower_count: 12000 } }, error: { code: "ok", message: "" } }];
  }]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", swap), changed);
  assert.deepEqual([acc().external_id, acc().handle, acc().error], ["tt-2", "yeni", null]);

  // Ölçüm alınırken bağ koparıldı: satıra yazılmaz, ölçüm dönmez
  await reset("tt-1", "+1 hours");
  const gone = fakeFetch(ttRoutes([[`${TT}/user/info/`, () => {
    db.prepare("UPDATE social_accounts SET status = 'revoked', external_id = NULL WHERE platform = 'tiktok'").run();
    return [200, { data: { user: { open_id: "tt-1", username: "inf_tt", follower_count: 12000 } }, error: { code: "ok", message: "" } }];
  }]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", gone), changed);
  assert.deepEqual([acc().status, acc().handle, acc().error], ["revoked", "eski", null]);

  // Token kayıtlı hesaptan başka bir hesabı döndürüyor: yazılmaz
  await reset("tt-9", "+1 hours");
  await assert.rejects(syncAccount(env, inf.id, "tiktok", fakeFetch(ttRoutes())), changed);
  assert.deepEqual([acc().handle, acc().error, acc().sync_changes], ["eski", null, 1]);

  // Uyuşmazlık ama ölçüm alınırken bağ yeniden kuruldu (token ya da hesap değişti): yeni bağın sayacına yazılmaz
  const tt1 = [200, { data: { user: { open_id: "tt-1", username: "inf_tt", follower_count: 12000 } }, error: { code: "ok", message: "" } }];
  for (const sql of ["UPDATE oauth_tokens SET access_token = ? WHERE platform = 'tiktok'", "UPDATE social_accounts SET external_id = 'tt-3' WHERE platform = 'tiktok' AND ? IS NOT NULL"]) {
    await reset("tt-9", "+1 hours");
    const moved = fakeFetch(ttRoutes([[`${TT}/user/info/`, () => { db.prepare(sql).run(other); return tt1; }]]));
    await assert.rejects(syncAccount(env, inf.id, "tiktok", moved), changed);
    assert.deepEqual([acc().sync_changes, acc().status, acc().error], [0, "connected", null]);
  }

  // Yenileme sürerken token başka bir senkronla değişti, sağlayıcı da eski refresh token'ı reddetti: hata yeni bağa yazılmaz
  await reset("tt-1", "-1 hours");
  const lost = fakeFetch(ttRoutes([[`${TT}/oauth/token/`, () => {
    db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE platform = 'tiktok'").run(other);
    return [400, { error: "invalid_grant", error_description: "refresh token kullanıldı" }];
  }]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", lost), changed);
  assert.equal(tok().access_token, other);
  assert.deepEqual([acc().handle, acc().error], ["eski", null]);

  // Ölçüm alınırken bağ koparılıp aynı hesapla yeniden kuruldu, eski token reddedildi: hata yeni bağa yazılmaz
  await reset("tt-1", "+1 hours");
  const relinked = fakeFetch(ttRoutes([[`${TT}/user/info/`, () => {
    db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE platform = 'tiktok'").run(other);
    return [401, { error: { code: "access_token_invalid", message: "" } }];
  }]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", relinked), changed);
  assert.deepEqual([acc().handle, acc().error], ["eski", null]);

  // Yenileme kendi token'ını yazdı, ölçüm reddedildi: hata yeni token'a göre yazılır
  await reset("tt-1", "-1 hours");
  const denied = fakeFetch(ttRoutes([[`${TT}/user/info/`, [401, { error: { code: "access_token_invalid", message: "" } }]]]));
  await assert.rejects(syncAccount(env, inf.id, "tiktok", denied), e => e instanceof ProviderError && e.code !== "changed");
  assert.equal(await decrypt(env, tok().access_token), "tt-yeni-access");
  assert.notEqual(acc().error, null);

  // Sağlam durumda yazılır
  await reset("tt-1", "+1 hours");
  assert.equal((await syncAccount(env, inf.id, "tiktok", fakeFetch(ttRoutes()))).handle, "inf_tt");
  assert.deepEqual([acc().handle, acc().error], ["inf_tt", null]);
});

test("METRICS_ENABLED kapalı: liste bağlı ve hatalı satırları döner, bağ koparılabilir", async t => {
  t.mock.method(console, "log", () => {});
  const net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, METRICS_ENABLED: "0" });
  const inf = await join("influencer", "inf@x.co");
  const ins = db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status, error) VALUES (?, ?, ?, ?, ?, ?)");
  ins.run(inf.id, "instagram", "inf_ig", "1784", "connected", null);
  ins.run(inf.id, "tiktok", "inf_tt", "tt-1", "connected", "invalid_grant");
  ins.run(inf.id, "youtube", null, null, "revoked", null);
  const r = await call("GET", "/app/connections", { token: inf.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.disabled, true);
  assert.deepEqual(r.body.connections.map(c => [c.platform, c.status, c.handle]), [["instagram", "connected", "inf_ig"], ["tiktok", "error", "inf_tt"]]);
  assert.equal((await call("POST", "/app/disconnect", { token: inf.token, body: { platform: "instagram" } })).status, 200);
  assert.deepEqual({ ...db.prepare("SELECT status, external_id FROM social_accounts WHERE platform = 'instagram'").get() }, { status: "revoked", external_id: null });
  const after = await call("GET", "/app/connections", { token: inf.token });
  assert.deepEqual(after.body.connections.map(c => c.platform), ["tiktok"]);
});

test("PKCE: YouTube S256, verifier şifreli saklanır ve kod takasında gider; TikTok ve Instagram'da yok", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup(ALL);
  const inf = await join("influencer", "inf@x.co");
  const connectUrl = async p => new URL((await call("POST", "/app/connect", { token: inf.token, body: { platform: p } })).body.url);
  const verifierOf = p => db.prepare("SELECT code_verifier FROM oauth_states WHERE platform = ?").get(p).code_verifier;

  const u = await connectUrl("youtube");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  const stored = verifierOf("youtube"), v = await decrypt(env, stored);
  assert.match(v, /^[A-Za-z0-9_-]{43}$/);
  assert.ok(!stored.includes(v));
  assert.equal(u.searchParams.get("code_challenge"), await pkceChallenge(v));
  const ticket = await land(env, u.searchParams.get("state"), "youtube");
  net = fakeFetch(ytRoutes());
  assert.equal((await finish(call, inf.token, ticket)).status, 200);
  const yt = net.calls.find(c => c.url === "https://oauth2.googleapis.com/token");
  assert.equal(yt.body.code_verifier, v);

  for (const [p, tokenUrl] of [["tiktok", `${TT}/oauth/token/`], ["instagram", "https://api.instagram.com/oauth/access_token"]]) {
    const pu = await connectUrl(p);
    assert.equal(pu.searchParams.get("code_challenge"), null, p);
    assert.equal(pu.searchParams.get("code_challenge_method"), null, p);
    assert.equal(verifierOf(p), null, p);
    const pt = await land(env, pu.searchParams.get("state"), p);
    net = fakeFetch(ttRoutes(igRoutes()));
    assert.equal((await finish(call, inf.token, pt)).status, 200, p);
    const tok = net.calls.find(c => c.url.startsWith(tokenUrl));
    assert.ok(tok, p);
    assert.equal("code_verifier" in tok.body, false, p);
  }
});

test("Yeniden bağlanma: aynı hesap ölçümleri korur, başka hesapta eski ölçümler ayrılır", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  const connect = async routes => {
    const ticket = await land(env, await start(call, inf.token, "tiktok"), "tiktok");
    net = fakeFetch(routes);
    const r = await finish(call, inf.token, ticket);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  };
  const acc = () => ({ ...db.prepare("SELECT id, external_id, next_sync_at FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(inf.id) });
  const linked = () => db.prepare("SELECT account_id FROM link_snapshots").get().account_id;
  await connect(ttRoutes());
  const { id } = acc();
  db.prepare("INSERT INTO metric_snapshots (account_id, followers) VALUES (?, 100)").run(id);
  db.prepare("INSERT INTO link_snapshots (application_id, account_id, url, platform) VALUES (1, ?, 'https://www.tiktok.com/@inf_tt/video/1', 'tiktok')").run(id);
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+10 minutes') WHERE id = ?").run(id);

  // Aynı hesap (tt-1): ölçümler ve link bağı kalır, süren senkronun kirası düşer
  await connect(ttRoutes());
  assert.deepEqual([acc().id, acc().external_id, acc().next_sync_at], [id, "tt-1", null]);
  assert.equal(count(db, "metric_snapshots"), 1);
  assert.equal(linked(), id);

  // Başka hesap (tt-2): eski hesabın ölçümleri silinir, link ölçümü kalır ama hesaptan ayrılır
  const other = { data: { user: { open_id: "tt-2", username: "yeni_tt", display_name: "Yeni", follower_count: 50 } }, error: { code: "ok", message: "" } };
  await connect(ttRoutes([[`${TT}/user/info/`, [200, other]]]));
  assert.deepEqual([acc().id, acc().external_id], [id, "tt-2"]);
  assert.equal(count(db, "metric_snapshots"), 0);
  assert.equal(count(db, "link_snapshots"), 1);
  assert.equal(linked(), null);
});

// Senkron testleri: bağlı hesap ve 1 saat geçerli token (yenileme gerekmez)
const seed = async (db, env, userId, p, ext) => {
  db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, ?, 'eski', ?, 'connected')").run(userId, p, ext);
  db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token, expires_at) VALUES (?, ?, ?, ?, datetime('now', '+1 hours'))")
    .run(userId, p, await encrypt(env, `${p}-access`), await encrypt(env, `${p}-refresh`));
};
// Bir sonraki senkrona kalan dakika (next_sync_at NULL ise null)
const due = (db, userId, p = "tiktok") => db.prepare(
  "SELECT (julianday(next_sync_at) - julianday('now')) * 1440 AS m FROM social_accounts WHERE user_id = ? AND platform = ?",
).get(userId, p).m;
const near = (m, want) => assert.ok(m !== null && Math.abs(m - want) < 2, `${m} ~ ${want}`);
const ZERO = { synced: 0, failed: 0, changed: 0, busy: 0, deferred: 0 };
const route = (prefix, fn) => {
  const hit = ttRoutes().find(([p]) => p === prefix)[1];
  return [prefix, (u, b) => { fn(); return typeof hit === "function" ? hit(u, b) : hit; }];
};

test("syncDue: vadesi gelen hesap ölçülür, ~1 gün sonraya kurulur; vadesi gelmeyen ve yapılandırılmayan platform atlanır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, b.id, "tiktok", "tt-2");
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+2 hours') WHERE user_id = ?").run(b.id);
  await seed(db, env, a.id, "youtube", "UC1"); // YouTube secret'ları yok: seçilmez
  const f = fakeFetch(ttRoutes());
  assert.deepEqual(await syncDue(env, f), { ...ZERO, synced: 1 });
  assert.deepEqual({ ...db.prepare("SELECT account_id, source, followers, avg_views, avg_likes, avg_comments, posts_sampled FROM metric_snapshots").get() }, {
    account_id: db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(a.id).id,
    source: "oauth", followers: 12000, avg_views: 6000, avg_likes: 400, avg_comments: 30, posts_sampled: 2,
  });
  near(due(db, a.id), 1435);
  near(due(db, b.id), 120);
  assert.equal(due(db, a.id, "youtube"), null);
  assert.ok(f.calls.every(c => c.url.startsWith(TT) && !c.url.startsWith(`${TT}/oauth/`)));
  // Hemen ikinci çalıştırma: vadesi gelen yok
  const g = fakeFetch(ttRoutes());
  assert.deepEqual(await syncDue(env, g), ZERO);
  assert.equal(g.calls.length, 0);
  assert.equal(count(db, "metric_snapshots"), 1);
});

test("syncDue: dönüşte harcanan alt istek (sub) ve D1 sorgusu (d1) verilen bütçeyi aşmaz; erken dönüşte 0", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, b.id, "tiktok", "tt-2");
  const f = fakeFetch(ttRoutes());
  // synctik: gönderisiz TikTok tek parça (ölçüm, en kötü 3 istek); bütçe 3 tek hesaba yeter, ikincisi ertelenir
  const r = await syncDueTam(env, f, { budget: 3, d1: 30 });
  assert.equal(r.synced, 1);
  assert.equal(r.deferred, 1);
  assert.equal(r.sub, 3);
  assert.ok(Number.isInteger(r.d1) && r.d1 >= 2 && r.d1 <= 30, String(r.d1));
  assert.ok(f.calls.length <= r.sub);
  assert.deepEqual(await syncDueTam(env, f, { budget: SYNC_MIN - 1 }), { ...ZERO, ara: 0, sub: 0, d1: 0, pl: "", iz: [] });
});

test("syncDue: en fazla max hesap, bütçeyi aşan platform sonraki saate kalır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, b.id, "tiktok", "tt-2");
  // Bütçe 3 (synctik: gönderisiz tek parça = ölçüm): Instagram ölçümü (28) sığmaz, ilk TikTok (3) sığar, ikinci TikTok bütçeyi aşar
  const f = fakeFetch(ttRoutes());
  assert.deepEqual(await syncDue(env, f, { budget: 3 }), { ...ZERO, synced: 1, deferred: 2 });
  assert.equal(f.calls.some(c => c.url.includes("instagram")), false);
  near(due(db, a.id), 1435);
  assert.equal(due(db, a.id, "instagram"), null);
  assert.equal(due(db, b.id), null);
  // max 1: yalnız ilk sıradaki (Instagram) alınır; diğer TikTok kalır
  const g = fakeFetch(ttRoutes(igRoutes([["https://graph.instagram.com/refresh_access_token?", [200, { access_token: "ig-yeni", expires_in: 5184000 }]]])));
  assert.deepEqual(await syncDue(env, g, { max: 1 }), { ...ZERO, synced: 1, deferred: 1 });
  near(due(db, a.id, "instagram"), 1435);
  assert.equal(due(db, b.id), null);
  // En ucuz platforma yetmeyen bütçe ya da max 0: hiçbir sorgu ve istek yok
  assert.equal(SYNC_MIN, 3); // TikTok ölçümü ya da ilk liste dilimi: yenileme + profil + bir istek
  const h = fakeFetch(ttRoutes());
  assert.deepEqual(await syncDue(env, h, { budget: SYNC_MIN - 1 }), ZERO);
  assert.deepEqual(await syncDue(env, h, { max: 0 }), ZERO);
  assert.equal(h.calls.length, 0);
});

test("syncDue: Instagram ölçüm parçasının en kötü yolu (yenileme + profil + son 12 + alan reddinde tekrar + 12 insights + 4 insights tekrarı + 8 kitle kırılımı) bütçe payına sığar", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784"); // token 7 günden kısa: yenilenir
  // Tekler reel: iki türün de yeni ve temel listesi reddedilir (400); ikisinin ilki iki basamak inip views,reach ile
  // sorulur, kalanlar doğrudan views,reach ile
  const pages = [span(0, 13, i => ({ ...igm(i), ...(i % 2 ? { media_product_type: "REELS" } : {}) })), span(13, 20, igm), span(20, 30, igm), span(30, 40, igm), span(40, 50, igm)];
  const ins = [`${IGV}/n`, u => new URL(u).searchParams.get("metric") === "views,reach" ? [200, { data: [] }]
    : [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }]];
  const f = fakeFetch(igRoutes([IG_REFRESH, ins, igPages(pages, 400)]));
  assert.equal(parcaCost("instagram", { tur: "olcum", k: PARCA_OLCUM }), 28);
  assert.deepEqual(await syncDue(env, f, { budget: 27 }), { ...ZERO, deferred: 1 });
  assert.equal(f.calls.length, 0);
  assert.deepEqual(await syncDue(env, f, { budget: 28 }), { ...ZERO, synced: 1 });
  assert.ok(f.calls.some(c => c.url.startsWith(IG_REFRESH[0])), "yenileme yapıldı");
  // synctik: ölçüm parçası listenin yalnız ilk SAMPLE gönderisini ister (tekrarla 2 istek); liste dilimleri ayrı parçada
  assert.deepEqual(lists(f).map(x => x.includes("is_comment_enabled")), [true, false]);
  assert.ok(f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).every(c => new URL(c.url).searchParams.get("limit") === "12"));
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me/insights?`)).length, 8);
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/n`)).length, 16);
  assert.equal(f.calls.length, 28);
});

test("syncDue: cron bütçesi (40 − bekleyen e-posta): Instagram (31) ve TikTok (7) 38'e birlikte sığar, Instagram ile YouTube (35) sığmaz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, ...YT_ENV, ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  await seed(db, env, a.id, "youtube", "UC1");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const f = fakeFetch(ttRoutes(igRoutes([IG_REFRESH])));
  assert.deepEqual(await syncDue(env, f, { budget: 38 }), { ...ZERO, synced: 2, deferred: 1 });
  assert.equal(f.calls.some(c => c.url.includes("googleapis")), false);
  near(due(db, a.id, "instagram"), 1435);
  near(due(db, a.id), 1435);
  assert.equal(due(db, a.id, "youtube"), null);
});

test("syncDue: TikTok ölçümünün (yenileme + profil + son 12) ve YouTube ölçümünün (yenileme + kanal + son 12 kimliği + sayıları + 90 gün ve tüm zaman için 2'şer kanal kitle raporu + toplam izlenme + üst videolar, aboneler, kanal trafik ve cihaz raporu) en kötü yolu bütçe payına sığar", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, a.id, "youtube", "UC1");
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-1 hours')").run();
  const f = fakeFetch([...ttRoutes([ttPages()]), ...ytRoutes([YT_OLD, ...ytPages(), ytTop200({ empty: [null, "all"] })])]);
  assert.deepEqual(await syncDue(env, f, { budget: 2 }), ZERO); // en ucuz parçadan az: hiç bakılmaz
  assert.deepEqual(await syncDue(env, f, { budget: 3 }), { ...ZERO, synced: 1, deferred: 1 });
  assert.equal(f.calls.length, 3);
  assert.ok(f.calls.every(c => c.url.startsWith(TT)));
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${TT}/video/list/`)).map(c => c.body.max_count), [12]);
  assert.equal(parcaCost("youtube", { tur: "olcum", k: PARCA_OLCUM }), 29);
  assert.deepEqual(await syncDue(env, f, { budget: 28 }), { ...ZERO, deferred: 1 });
  assert.deepEqual(await syncDue(env, f, { budget: 29 }), { ...ZERO, synced: 1 });
  // Gönderisiz (POSTS_ENABLED kapalı) video raporu yok (yazılacak gönderi yok): kanalın 9 raporu; liste sayfası 1, video parçası 1
  assert.equal(f.calls.filter(c => c.url.startsWith(YTA)).length, 9);
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${YT}/playlistItems?`)).map(c => new URL(c.url).searchParams.get("maxResults")), ["12"]);
  assert.equal(f.calls.filter(c => c.url.startsWith(`${YT}/videos?`)).length, 1);
  assert.ok(f.calls.length <= 3 + 29, String(f.calls.length));
});

test("syncDue: kitle dağılımı ölçümle birlikte JSON olarak yazılır; vermeyen platformda NULL", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  await seed(db, env, a.id, "tiktok", "tt-1");
  assert.deepEqual(await syncDue(env, fakeFetch([...igRoutes([IG_REFRESH, igAudience(IG_AUD)]), ...ttRoutes()])), { ...ZERO, synced: 2 });
  const aud = p => db.prepare("SELECT s.audience FROM metric_snapshots s JOIN social_accounts a ON a.id = s.account_id WHERE a.platform = ?").get(p).audience;
  assert.deepEqual(JSON.parse(aud("instagram")), IG_AUD_OUT);
  assert.equal(aud("tiktok"), null);
});

// D1 ifadelerini sayar (batch içindekiler tek tek)
const counted = DB => {
  let n = 0;
  const wrap = s => ({ bind: (...a) => wrap(s.bind(...a)), all: () => (n++, s.all()), first: () => (n++, s.first()), run: () => (n++, s.run()), raw: s });
  return { DB: { ...DB, prepare: sql => wrap(DB.prepare(sql)), batch: list => (n += list.length, DB.batch(list.map(x => x.raw))) }, n: () => n };
};

test("syncDue: D1 sınırı — liste + parça başına en çok SYNC_D1 ifade, sığmayan parça sonraki tike kalır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  await seed(db, env, b.id, "instagram", "1785");
  // En kötü yol: Instagram token'ı 7 günden kısa (yenileme) + gönderiler (liste dilimi) + ölçüm
  const f = fakeFetch(igPostRoutes([IG_REFRESH]));
  // Bir parçaya yetmeyen D1 payı: hiçbir sorgu ve istek yok
  const none = counted(env.DB);
  assert.deepEqual(await syncDue({ ...env, DB: none.DB }, f, { d1: SYNC_D1 }), ZERO);
  assert.equal(none.n(), 0);
  assert.equal(f.calls.length, 0);
  // Tek parçalık pay: a'nın ilk liste dilimi (yenilemeli) yazılır, ölçümü ve b sonraki tike kalır; harcanan ifade payı aşmaz
  const one = counted(env.DB);
  const r1 = await syncDueTam({ ...env, DB: one.DB }, f, { d1: 1 + SYNC_D1 });
  assert.deepEqual([r1.synced, r1.ara, r1.deferred, r1.iz], [0, 1, 1, ["l1>o1"]]);
  assert.ok(f.calls.some(c => c.url.startsWith(IG_REFRESH[0])), "yenileme yapıldı");
  assert.ok(one.n() <= r1.d1 && r1.d1 <= 1 + SYNC_D1, `${one.n()} ${r1.d1}`);
  // synctik inceleme 4: hiç ölçümü olmayan hesapta l1 profilin takipçisiyle geçici ölçüm yazar (panel turun sonunu beklemez)
  assert.deepEqual({ ...db.prepare("SELECT followers, avg_views, posts_sampled FROM metric_snapshots").get() }, { followers: 5400, avg_views: null, posts_sampled: null });
  assert.equal(count(db, "posts"), IG_POSTS.length);
  assert.equal(due(db, b.id, "instagram"), null);
  // Sonraki tikler: yarım tur (a'nın ölçüm parçaları o1, o1b, o1c (synctik5), o2, k) yeni hesaptan önce; ölçüm o2'de geçici satırın yerine
  // geçer, kitle k'de
  for (const [iz, olcum] of [["o1>o1b", 1], ["o1b>o1c", 1], ["o1c>o2", 1], ["o2>k", 1], ["k>ok", 1]]) {
    const two = counted(env.DB);
    const r2 = await syncDueTam({ ...env, DB: two.DB }, f, { d1: 1 + SYNC_D1 });
    assert.deepEqual([r2.synced, r2.deferred, r2.iz], [iz === "k>ok" ? 1 : 0, 1, [iz]]);
    assert.ok(two.n() <= r2.d1 && r2.d1 <= 1 + SYNC_D1, `${iz}: ${two.n()} ${r2.d1}`);
    assert.equal(count(db, "metric_snapshots"), olcum, iz);
  }
  near(due(db, a.id, "instagram"), 1435);
  // TikTok'un en kötü parçası (yenileme + ad değişikliği + gönderiler + kira bırakma) payı tam doldurur
  const tt = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const c = await tt.join("influencer", "c@x.co");
  await seed(tt.db, tt.env, c.id, "tiktok", "tt-1");
  tt.db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-1 hours')").run();
  const three = counted(tt.env.DB);
  const g = fakeFetch(ttRoutes());
  const r3 = await syncDueTam({ ...tt.env, DB: three.DB }, g, { d1: 1 + SYNC_D1 });
  // synctik3: bayat TikTok token'ı ayrı tikte yalnız yenilenir (y; sağlayıcıya yalnız token isteği), l1 sonraki tikte aynı imleçle
  assert.deepEqual([r3.ara, r3.iz], [1, ["y>l1"]]);
  assert.ok(g.calls.some(x => x.body?.grant_type === "refresh_token"), "yenileme yapıldı");
  assert.equal(g.calls.length, 1, "yenileme tikinde başka istek yok");
  assert.equal(three.n(), 1 + 4); // liste + kira 2 + yenileme + devam imleci
  const four = counted(tt.env.DB);
  const r4 = await syncDueTam({ ...tt.env, DB: four.DB }, g, { d1: 1 + SYNC_D1 });
  assert.deepEqual([r4.ara, r4.iz], [1, ["l1>o"]]);
  assert.equal(g.calls.filter(x => x.body?.grant_type === "refresh_token").length, 1, "l1'de yenileme yok");
  assert.ok(four.n() <= 1 + SYNC_D1, `${four.n()}`); // liste + kira 2 + işaret + ad değişikliği + gönderiler + ölçümler + geçici ölçüm + kira bırakma
  assert.equal(SYNC_D1, 9); // en kötüsü Instagram o2: kira batch'i 3 + yenileme + işaret + 4; TikTok l1 (synctik3: yenilemesiz) 2 + 1 + 5
});

test("syncDue: kira — başkası almışsa busy, senkron sürerken kira düşerse ölçüm yazılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, b.id, "tiktok", "tt-2");
  // a senkronlanırken başka bir çalıştırma b'yi kiralar
  const leaseB = () => db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes') WHERE user_id = ?").run(b.id);
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes([route(`${TT}/video/list/`, leaseB)]))), { ...ZERO, synced: 1, busy: 1 });
  near(due(db, a.id), 1435);
  near(due(db, b.id), 15);
  assert.equal(count(db, "metric_snapshots"), 1);
  // a senkronlanırken yeniden bağlanır (finishOAuth next_sync_at'i NULL yapar): ölçüm yazılmaz, kira geri kurulmaz
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 hours') WHERE user_id = ?").run(b.id);
  const reconnect = () => db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes([route(`${TT}/video/list/`, reconnect)]))), { ...ZERO, changed: 1 });
  assert.equal(count(db, "metric_snapshots"), 1);
  assert.equal(due(db, a.id), null);
});

// Gönderi aktarımı: aktarılan gönderi account_id'li, elle girilen NULL
const igAcc = (db, userId) => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'instagram'").get(userId).id;
const imported = db => db.prepare("SELECT url, platform, type, date, caption, thumb, account_id FROM posts WHERE account_id IS NOT NULL ORDER BY date")
  .all().map(r => ({ ...r }));
const snapsOf = (db, url) => db.prepare("SELECT s.at, s.likes, s.comments, s.views, s.reach FROM post_snaps s JOIN posts p ON p.id = s.post_id WHERE p.url = ? ORDER BY s.at")
  .all(url).map(r => ({ ...r }));
const today = () => new Date().toISOString().slice(0, 10);
const MANUAL = { url: "https://www.instagram.com/p/CCC/", type: "photo", date: "2026-10-01", caption: "elle", likes: 5, at: "2026-10-02" };
// MANUAL'ın bağlantısı senkronda gelir (sahiplenilir); ELLE'ninki gelmez (elle girilmiş kalır)
const ELLE = { ...MANUAL, url: "https://www.instagram.com/p/ELLE/" };
const IG_9999 = [`${IGV}/me?`, [200, { user_id: "9999", username: "yeni_ig", followers_count: 10 }]];

test("syncDue: Instagram gönderileri Gönderiler'e aktarılır; aynı bağlantıyla elle girilen sahiplenilir; aynı gün yeniden senkron tazeler", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const r = await call("POST", "/app/posts/manual", { token: a.token, body: MANUAL });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  // POSTS_ENABLED kapalı: ölçüm yazılır, gönderi aktarılmaz
  assert.deepEqual(await syncDue({ ...env, POSTS_ENABLED: "0" }, fakeFetch(igPostRoutes([IG_REFRESH]))), { ...ZERO, synced: 1 });
  assert.deepEqual([count(db, "metric_snapshots"), count(db, "posts")], [1, 1]);
  // Açık: gönderiler hesaba bağlı ve bugünün ölçümüyle aktarılır; bağlantısı elle girilenle aynı olan (CCC) aynı satırda
  // sahiplenilir: hesaba bağlanır, türü, tarihi, metni ve kapağı senkrondan gelir, elle ölçümü kalır, bugünün ölçümü de yazılır
  const ccc = db.prepare("SELECT id FROM posts WHERE url = ?").get(MANUAL.url).id;
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH]))), { ...ZERO, synced: 1 });
  const acc = igAcc(db, a.id);
  const pick = ({ url, type, date, caption, thumb }) => ({ url, platform: "instagram", type, date, caption, thumb, account_id: acc });
  assert.deepEqual(imported(db), IG_POSTS.map(pick));
  assert.equal(db.prepare("SELECT id FROM posts WHERE url = ?").get(MANUAL.url).id, ccc);
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url), [{ at: today(), likes: 100, comments: 4, views: 1000, reach: 800 }]);
  assert.deepEqual(snapsOf(db, IG_POSTS[3].url), [{ at: today(), likes: null, comments: 3, views: null, reach: null }]);
  assert.deepEqual(snapsOf(db, MANUAL.url), [
    { at: "2026-10-02", likes: 5, comments: null, views: null, reach: null }, { at: today(), likes: 10, comments: 1, views: 400, reach: null },
  ]);
  // Panel listesi: hepsi aktarılmış (synced), ölçümleriyle (tarih sırasıyla)
  const list = await call("GET", "/app/posts", { token: a.token });
  assert.equal(list.status, 200, JSON.stringify(list.body));
  assert.deepEqual(list.body.posts.map(p => [p.url, p.type, p.snaps.length, p.synced]), [
    [IG_POSTS[3].url, "video", 1, true], [MANUAL.url, "carousel", 2, true], [IG_POSTS[1].url, "reel", 1, true], [IG_POSTS[0].url, "photo", 1, true],
  ]);
  assert.deepEqual(list.body.posts[3].snaps, [{ at: today(), likes: 100, comments: 4, views: 1000, reach: 800 }]);

  // Aynı gün yeniden: metin, kapak ve o günün ölçümü tazelenir; gönderi ve ölçüm sayısı aynı kalır
  const media = IG_MEDIA.map(m => m.id === "m1" ? { ...m, like_count: 120, caption: "Düzeltildi", media_url: "https://cdn.ig.test/m1-yeni.jpg" } : m);
  const before = [count(db, "posts"), count(db, "post_snaps")];
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([], media))), { ...ZERO, synced: 1 });
  assert.deepEqual([count(db, "posts"), count(db, "post_snaps")], before);
  assert.deepEqual({ ...db.prepare("SELECT caption, thumb, date FROM posts WHERE url = ?").get(IG_POSTS[0].url) },
    { caption: "Düzeltildi", thumb: "https://cdn.ig.test/m1-yeni.jpg", date: "2026-10-20" });
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url), [{ at: today(), likes: 120, comments: 4, views: 1000, reach: 800 }]);
  // Ertesi gün: her gönderiye yeni ölçüm satırı eklenir, öncekiler (sahiplenilenin elle ölçümü de) kalır
  const yday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  db.prepare("UPDATE post_snaps SET at = date('now', '-1 days') WHERE at = date('now')").run();
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes())), { ...ZERO, synced: 1 });
  assert.equal(count(db, "post_snaps"), 2 * IG_POSTS.length + 1);
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url).map(s => s.likes), [120, 100]);
  assert.deepEqual(snapsOf(db, MANUAL.url).map(s => [s.at, s.likes]), [["2026-10-02", 5], [yday, 10], [today(), 10]]);
});

test("syncDue: TikTok ve YouTube gönderileri de aktarılır; her gönderi kendi platformu ve hesabıyla, erişimsiz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  await seed(db, env, a.id, "youtube", "UC1");
  // synctik: TikTok (liste 3 + ölçüm 3) ve YouTube (liste 7 + kanal ölçümü 13 + video raporlarının ilk yarısı 10) 40'lık bütçeye sığar;
  // video raporu ikinci yarıya taşmadığı için v2 yok
  const f = fakeFetch([...ttRoutes(), ...ytRoutes()]);
  const r = await syncDueTam(env, f);
  assert.deepEqual([r.synced, r.ara, r.deferred, r.iz], [2, 3, 0, ["l1>o", "o>ok", "l1>o", "o>v1", "v1>ok"]]);
  assert.ok(r.sub <= 40, String(r.sub));
  assert.deepEqual(await syncDue(env, f), ZERO);
  const acc = p => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(a.id, p).id;
  const pick = p => ({ url, type, date, caption, thumb }) => ({ url, platform: p, type, date, caption, thumb, account_id: acc(p) });
  const [tt, yt] = [TT_POSTS.map(pick("tiktok")), YT_POSTS.map(pick("youtube"))];
  assert.notEqual(acc("tiktok"), acc("youtube"));
  assert.deepEqual(imported(db), [yt[0], tt[0], tt[1], yt[1]]);
  assert.deepEqual(snapsOf(db, TT_POSTS[0].url), [{ at: today(), likes: 300, comments: 20, views: 5000, reach: null }]);
  assert.deepEqual(snapsOf(db, YT_POSTS[1].url), [{ at: today(), likes: null, comments: null, views: 1100, reach: null }]);
  // Panel listesi: iki platform birlikte, yeniden eskiye
  const list = await call("GET", "/app/posts", { token: a.token });
  assert.equal(list.status, 200, JSON.stringify(list.body));
  assert.deepEqual(list.body.posts.map(p => [p.platform, p.url, p.snaps.length]), [
    ["youtube", YT_POSTS[1].url, 1], ["tiktok", TT_POSTS[1].url, 1], ["tiktok", TT_POSTS[0].url, 1], ["youtube", YT_POSTS[0].url, 1],
  ]);
});

test("syncDue: TikTok kullanıcı adı değişince aktarılmış video yeni bağlantıya taşınır, geçmişi kalır; başka bağlantılı elle girilen ve başka kullanıcınınki değişmez, çakışan elle girilen sahiplenilir", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const acc = db.prepare("SELECT id FROM social_accounts WHERE user_id = ?").get(a.id).id;
  const tt = (ad, v) => `https://www.tiktok.com/@${ad}/video/${v}`;
  const add = (user, url, account) => db.prepare(
    "INSERT INTO posts (user_id, url, platform, type, date, account_id) VALUES (?, ?, 'tiktok', 'video', '2026-10-20', ?) RETURNING id",
  ).get(user, url, account).id;
  const v1 = add(a.id, tt("eski_ad", "v1"), acc);
  db.prepare("INSERT INTO post_snaps (post_id, at, likes) VALUES (?, '2026-10-01', 1)").run(v1);
  add(a.id, tt("eski_ad", "v2"), null); // elle girilmiş
  add(b.id, tt("eski_ad", "v1"), null); // başka kullanıcı
  const urls = user => db.prepare("SELECT id, url, account_id FROM posts WHERE user_id = ? ORDER BY id").all(user).map(r => ({ ...r }));

  // inf_tt: v1 aynı satırda yeni bağlantıya geçer, eski ölçümü kalır; elle girilmiş v2 taşınmaz, aktarılan v2 yeni satır olur
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes())), { ...ZERO, synced: 1 });
  const v2 = urls(a.id).at(-1).id;
  assert.deepEqual(urls(a.id), [
    { id: v1, url: tt("inf_tt", "v1"), account_id: acc }, { id: v1 + 1, url: tt("eski_ad", "v2"), account_id: null },
    { id: v2, url: tt("inf_tt", "v2"), account_id: acc },
  ]);
  assert.deepEqual(snapsOf(db, tt("inf_tt", "v1")).map(s => [s.at, s.likes]), [["2026-10-01", 1], [today(), 300]]);
  assert.deepEqual(snapsOf(db, tt("eski_ad", "v2")), []);
  assert.deepEqual(urls(b.id).map(r => r.url), [tt("eski_ad", "v1")]);

  // yeni_ad: v1'in yeni bağlantısı kullanıcıda elle girilmiş olarak var (çakışma): v1 eski bağlantısında kalır, elle girilen
  // satır sahiplenilir ve bugünün ölçümünü alır (aynı video iki satırda: bilinen sınır); senkron yine başarılı
  const manual = add(a.id, tt("yeni_ad", "v1"), null);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  const renamed = ttRoutes().find(([u]) => u === `${TT}/video/list/`)[1][1].data.videos.map(v => ({ ...v, share_url: v.share_url.replace("@inf_tt", "@yeni_ad") }));
  const list = [`${TT}/video/list/`, [200, { data: { videos: renamed }, error: { code: "ok" } }]];
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes([list]))), { ...ZERO, synced: 1 });
  assert.deepEqual(urls(a.id), [
    { id: v1, url: tt("inf_tt", "v1"), account_id: acc }, { id: v1 + 1, url: tt("eski_ad", "v2"), account_id: null },
    { id: v2, url: tt("yeni_ad", "v2"), account_id: acc }, { id: manual, url: tt("yeni_ad", "v1"), account_id: acc },
  ]);
  assert.equal(snapsOf(db, tt("yeni_ad", "v2")).length, 1);
  assert.deepEqual(snapsOf(db, tt("yeni_ad", "v1")).map(s => [s.at, s.likes]), [[today(), 300]]);
  assert.deepEqual(snapsOf(db, tt("inf_tt", "v1")).map(s => [s.at, s.likes]), [["2026-10-01", 1], [today(), 300]]);
});

test("syncDue: YouTube video kitlesi (izlenme, kaynaklar, kırılım) gönderiye, kanal kitlesi ve kaynakları ölçüme yazılır; gelmeyen anahtar kalır, eşiğin altındaki kırılım silinir; rapor alınamazsa neden saklanır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  const sync = async route => {
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
    assert.deepEqual(await syncDue(env, fakeFetch(ytRoutes([route]))), { ...ZERO, synced: 1 });
  };
  const snap = () => JSON.parse(db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC LIMIT 1").get().audience);
  const posts = () => db.prepare("SELECT audience FROM posts ORDER BY date").all().map(r => JSON.parse(r.audience));
  await sync(ytAudience());
  assert.deepEqual([snap(), posts()], [{ viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) }, ytAud()]);
  const list = await call("GET", "/app/posts", { token: a.token });
  assert.equal(list.status, 200, JSON.stringify(list.body));
  assert.deepEqual(list.body.posts.map(p => p.audience), ytAud().reverse());
  // a'nın kırılımı bu kez eşiğin altında: viewers silinir, demo ok false. Liste dışı b'ye kırılım sorulmaz: eski viewers
  // ve bilinmeyen anahtar kalır, gelenler yazılır
  const old = { viewers: { age: [["18-24", 100]] }, x: 1 }, want = [ytAud("empty")[0], { ...old, ...ytAud()[1] }];
  db.prepare("UPDATE posts SET audience = ? WHERE url = ?").run(JSON.stringify(old), YT_POSTS[1].url);
  await sync(ytAudience(200, { empty: ["video==a"] }));
  assert.deepEqual(posts(), want);
  // İzin yok: ölçüme nedeni yazılır, video sorulmaz, gönderilerin kitlesi kalır
  await sync(ytAudience(403));
  assert.deepEqual([snap(), posts()], [{ reason: "no_scope" }, want]);
});

test("syncDue: son 12 gönderi günde bir, eskiler haftada bir ölçülür; gelmeyen izlenme ve erişim son ölçülenle sürer; değişmeyen gönderi yeniden yazılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  db.exec("CREATE TABLE upd (n INTEGER); INSERT INTO upd VALUES (0); CREATE TRIGGER posts_upd AFTER UPDATE ON posts BEGIN UPDATE upd SET n = n + 1; END;");
  // synctik: güncelleme sayacı her senkronda sıfırlanır (sync); yeni gönderi liste parçasında eklenir, kitlesi (insights) ölçüm parçasında
  // ilk kez yazılır (gönderi başına bir güncelleme), değişmeyen gönderi yine yazılmaz
  const updates = () => db.prepare("SELECT n FROM upd").get().n;
  // n<i> gönderisinin insights'ı: izlenme base + i, erişim 500 + i
  const sync = async (media, base) => {
    const ins = [`${IGV}/n`, u => {
      const i = Number(new URL(u).pathname.split("/")[2].slice(1));
      return [200, { data: [{ name: "views", total_value: { value: base + i } }, { name: "reach", total_value: { value: 500 + i } }] }];
    }];
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
    db.prepare("UPDATE upd SET n = 0").run();
    const f = fakeFetch(igRoutes([IG_REFRESH, ins, [`${IGV}/me/media?`, [200, { data: media }]]]));
    assert.deepEqual(await syncDueTur(env, f), { ...ZERO, synced: 1 });
    return insightsOf(f);
  };
  const ago = days => db.prepare("UPDATE post_snaps SET at = date(at, ?)").run(`-${days} days`);
  const day = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const url = i => `https://www.instagram.com/p/N${i}/`;
  await sync(span(0, 12, igm), 1000);
  assert.deepEqual(snapsOf(db, url(11)), [{ at: today(), likes: 11, comments: 1, views: 1011, reach: 511 }]);
  // 3 gün sonra 2 yeni gönderi: n10 ve n11 son 12'den çıkar, son ölçümleri haftadan yeni olduğu için ölçülmez
  ago(3);
  await sync([igm(13), igm(12), ...span(0, 12, igm)], 1000);
  assert.equal(count(db, "posts"), 14);
  assert.deepEqual(snapsOf(db, url(11)).map(s => s.at), [day(3)]);
  assert.deepEqual(snapsOf(db, url(9)).map(s => s.at), [day(3), today()]);
  assert.deepEqual(snapsOf(db, url(13)), [{ at: today(), likes: 13, comments: 1, views: 1013, reach: 513 }]);
  assert.equal(updates(), 2); // yalnız yeni n13 ve n12'nin ilk kitlesi; n0–n9'un kitlesi aynı, yazılmaz
  // 5 gün sonra (son ölçüm 8 gün önce) n10 ve n11 yeniden ölçülür: insights'ları istenmez, izlenme ve erişim sürer;
  // metni değişen n0 ve insights'ı (audience.ig) değişen son 12 gönderi güncellenir; ölçülmeyen n10 ve n11'in kitlesi kalır
  ago(5);
  const media = [igm(13), igm(12), { ...igm(0), caption: "Yeni metin" }, ...span(1, 10, igm), { ...igm(10), like_count: 40 }, { ...igm(11), like_count: 41 }];
  assert.deepEqual(await sync(media, 2000), ["n13", "n12", ...span(0, 10, i => `n${i}`)]);
  assert.deepEqual(snapsOf(db, url(11)), [
    { at: day(8), likes: 11, comments: 1, views: 1011, reach: 511 }, { at: today(), likes: 41, comments: 1, views: 1011, reach: 511 },
  ]);
  assert.deepEqual(snapsOf(db, url(9)).at(-1), { at: today(), likes: 9, comments: 1, views: 2009, reach: 509 });
  assert.equal(updates(), 13); // son 12'nin kitlesi + n0'ın metni (liste parçası)
  const ig = i => JSON.parse(db.prepare("SELECT audience FROM posts WHERE url = ?").get(url(i)).audience).ig;
  assert.deepEqual([ig(9), ig(11)], [{ at: today(), views: 2009, reach: 509 }, { at: today(), views: 1011, reach: 511 }]);
  assert.equal(db.prepare("SELECT caption FROM posts WHERE url = ?").get(url(0)).caption, "Yeni metin");
});

test("Gönderi aktarımı: bağ koparılınca ya da başka hesap bağlanınca aktarılanlar silinir; elle girilenler ve başkasınınkiler kalır", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  assert.equal((await call("POST", "/app/posts/manual", { token: a.token, body: ELLE })).status, 200);
  const connect = async routes => {
    const ticket = await land(env, await start(call, a.token));
    net = fakeFetch(routes);
    const r = await finish(call, a.token, ticket);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  };
  const sync = async (extra = []) => {
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
    assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH, ...extra]))), { ...ZERO, synced: 1 });
  };
  // b'nin kendi hesabından aktarılmış bir gönderisi (a'nın işlemleri dokunmaz)
  await seed(db, env, b.id, "instagram", "1785");
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 days') WHERE user_id = ?").run(b.id);
  db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id) VALUES (?, 'https://www.instagram.com/p/BBB1/', 'instagram', 'photo', '2026-10-20', ?)")
    .run(b.id, igAcc(db, b.id));
  const theirs = () => db.prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ?").get(b.id).n;

  await connect(igRoutes());
  await sync();
  assert.equal(imported(db).filter(p => p.account_id === igAcc(db, a.id)).length, IG_POSTS.length);
  // Aynı hesap yeniden bağlanır: gönderiler kalır
  await connect(igRoutes());
  assert.equal(imported(db).filter(p => p.account_id === igAcc(db, a.id)).length, IG_POSTS.length);
  // Başka hesap (9999): eski hesaptan aktarılanlar ve ölçümleri silinir, elle girilen kalır
  await connect(igRoutes([IG_9999]));
  assert.equal(imported(db).filter(p => p.account_id === igAcc(db, a.id)).length, 0);
  assert.deepEqual(db.prepare("SELECT url FROM posts WHERE user_id = ?").all(a.id).map(r => r.url), [ELLE.url]);
  assert.equal(snapsOf(db, ELLE.url).length, 1);
  assert.equal(count(db, "post_snaps"), 1);
  // Yeni hesaptan aktarım, ardından bağı koparma: aktarılanlar silinir, elle girilen ve b'ninki kalır
  await sync([IG_9999]);
  assert.equal(imported(db).filter(p => p.account_id === igAcc(db, a.id)).length, IG_POSTS.length);
  net = fakeFetch([]);
  const r = await call("POST", "/app/disconnect", { token: a.token, body: { platform: "instagram" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(db.prepare("SELECT url, account_id FROM posts WHERE user_id = ?").all(a.id).map(r => ({ ...r })), [{ url: ELLE.url, account_id: null }]);
  assert.equal(count(db, "post_snaps"), 1);
  assert.equal(theirs(), 1);
  assert.equal(net.calls.length, 0);
});

// Sahiplenme: senkron, aynı kullanıcıda aynı bağlantıyla elle girilmiş (account_id NULL) aynı platformdaki gönderiyi hesaba bağlar
test("syncDue: elle girilen gönderi senkronda sahiplenilir; başka hesabınki ve platformu farklı olan alınmaz; sonra düzeltme yetki ister, bağ koparılınca silinir, günlüğü kalır", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  // Bağlanmadan önce elle girilen CCC (elle ölçümü günlüğe yazılır)
  assert.equal((await call("POST", "/app/posts/manual", { token: a.token, body: MANUAL })).status, 200);
  const ccc = db.prepare("SELECT id FROM posts WHERE url = ?").get(MANUAL.url).id;
  const edits = () => db.prepare("SELECT COUNT(*) AS n FROM post_edits WHERE url = ?").get(MANUAL.url).n;
  assert.equal(edits(), 1);
  await seed(db, env, a.id, "instagram", "1784");
  // AAA a'nın başka hesabından (TikTok) aktarılmış; BBB'nin bağlantısı Instagram ama elle tiktok olarak girilmiş: ikisi de sahiplenilmez
  await seed(db, env, a.id, "tiktok", "tt-1");
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 days') WHERE platform = 'tiktok'").run();
  const ttAcc = db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(a.id).id;
  const add = (url, platform, account) => db.prepare(
    "INSERT INTO posts (user_id, url, platform, type, date, account_id) VALUES (?, ?, ?, 'video', '2026-10-01', ?)",
  ).run(a.id, url, platform, account);
  add(IG_POSTS[0].url, "instagram", ttAcc);
  add(IG_POSTS[1].url, "tiktok", null);
  const row = url => ({ ...db.prepare("SELECT platform, type, date, account_id FROM posts WHERE url = ?").get(url) });

  // İlk senkron (token yenilemeli en kötü yol) CCC'yi sahiplenir; D1 ifade sayısı parça başına SYNC_D1'i aşmaz (synctik: liste + ölçüm)
  const d1 = counted(env.DB);
  // synctik5: 6 parça (o1c), en kötü istek 70
  const ilk = await syncDueTam({ ...env, DB: d1.DB }, fakeFetch(igPostRoutes([IG_REFRESH])), { budget: 70, d1: 1 + 6 * SYNC_D1 });
  assert.deepEqual([ilk.synced, ilk.iz], [1, ["l1>o1", "o1>o1b", "o1b>o1c", "o1c>o2", "o2>k", "k>ok"]]);
  assert.ok(d1.n() <= ilk.d1 && ilk.d1 <= 1 + 6 * SYNC_D1, `${d1.n()} ${ilk.d1}`);
  const acc = igAcc(db, a.id);
  assert.deepEqual({ ...db.prepare("SELECT id, platform, type, date, caption, thumb, account_id FROM posts WHERE url = ?").get(MANUAL.url) },
    { id: ccc, platform: "instagram", type: "carousel", date: "2026-10-22", caption: IG_POSTS[2].caption, thumb: IG_POSTS[2].thumb, account_id: acc });
  assert.deepEqual(snapsOf(db, MANUAL.url), [
    { at: "2026-10-02", likes: 5, comments: null, views: null, reach: null }, { at: today(), likes: 10, comments: 1, views: 400, reach: null },
  ]);
  assert.deepEqual([row(IG_POSTS[0].url), row(IG_POSTS[1].url)], [
    { platform: "instagram", type: "video", date: "2026-10-01", account_id: ttAcc }, { platform: "tiktok", type: "video", date: "2026-10-01", account_id: null },
  ]);
  assert.deepEqual([snapsOf(db, IG_POSTS[0].url), snapsOf(db, IG_POSTS[1].url)], [[], []]);
  const list = (await call("GET", "/app/posts", { token: a.token })).body.posts;
  assert.deepEqual(list.map(p => [p.url, p.synced]), [
    [IG_POSTS[3].url, true], [MANUAL.url, true], [IG_POSTS[1].url, undefined], [IG_POSTS[0].url, true],
  ]);

  // Değişmeyen yeniden senkron hiçbir gönderi satırını yeniden yazmaz (sahiplenilen dahil)
  db.exec("CREATE TABLE upd (n INTEGER); INSERT INTO upd VALUES (0); CREATE TRIGGER posts_upd AFTER UPDATE ON posts BEGIN UPDATE upd SET n = n + 1; END;");
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE platform = 'instagram'").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes())), { ...ZERO, synced: 1 });
  assert.equal(db.prepare("SELECT n FROM upd").get().n, 0);
  assert.equal(snapsOf(db, MANUAL.url).length, 2);

  // Artık aktarılmış gönderi: elle düzeltme edit_metrics ister; düzeltme günlüğe yazılır
  const fix = { url: MANUAL.url, at: today(), likes: 7, comments: 1, views: 400 };
  assert.deepEqual(fail(await call("POST", "/app/posts/manual", { token: a.token, body: fix })), [403, "no_perm"]);
  assert.equal(edits(), 1);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'edit_metrics')").run(a.id);
  const r = await call("POST", "/app/posts/manual", { token: a.token, body: fix });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.added, r.body.post.synced, r.body.post.snaps.map(s => s.likes)], [false, true, [5, 7]]);
  assert.equal(edits(), 2);

  // Bağ koparılınca sahiplenilen ve aktarılan gönderiler ölçümleriyle silinir; günlük, başka hesabınki ve platformu farklı olan kalır
  const off = await call("POST", "/app/disconnect", { token: a.token, body: { platform: "instagram" } });
  assert.equal(off.status, 200, JSON.stringify(off.body));
  assert.deepEqual(db.prepare("SELECT url, account_id FROM posts WHERE user_id = ? ORDER BY id").all(a.id).map(r => ({ ...r })),
    [{ url: IG_POSTS[0].url, account_id: ttAcc }, { url: IG_POSTS[1].url, account_id: null }]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM post_snaps WHERE post_id = ?").get(ccc).n, 0);
  assert.equal(count(db, "post_snaps"), 0);
  assert.equal(edits(), 2);
  assert.equal(net.calls.length, 0);
});

test("syncDue: kira düşerse gönderi de yazılmaz; kullanıcının MAX_POSTS gönderisi varsa yenisi eklenmez, ölçüm yazılır, var olan gönderi sınırda da tazelenir", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  // Gönderiler okunurken yeniden bağlanır (finishOAuth next_sync_at'i NULL yapar): hiçbir şey yazılmaz
  const reconnect = [`${IGV}/me/media?`, () => { db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run(); return [200, { data: IG_MEDIA }]; }];
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH, reconnect]))), { ...ZERO, changed: 1 });
  assert.deepEqual([count(db, "metric_snapshots"), count(db, "posts"), count(db, "post_snaps")], [0, 0, 0]);
  // 1000 elle girilmiş gönderi: aktarım eklemez, ölçüm yine yazılır
  const add = db.prepare("INSERT INTO posts (user_id, url, platform, type, date) VALUES (?, ?, 'instagram', 'photo', '2026-01-01')");
  for (let i = 0; i < 1000; i++) add.run(a.id, `https://www.instagram.com/p/elle${i}/`);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH]))), { ...ZERO, synced: 1 });
  assert.deepEqual([count(db, "metric_snapshots"), count(db, "posts"), count(db, "post_snaps")], [1, 1000, 0]);
  // Sınırdayken içe aktarılmış gönderi: yazı ve görsel tazelenir, yeni gönderi eklenmez, ölçüm yazılır
  db.prepare("DELETE FROM posts WHERE id IN (SELECT id FROM posts WHERE account_id IS NULL LIMIT ?)").run(IG_POSTS.length);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH])));
  assert.equal(count(db, "posts"), 1000);
  const media = IG_MEDIA.map(m => m.id === "m1" ? { ...m, caption: "Düzeltildi", media_url: "https://cdn.ig.test/m1-yeni.jpg" } : m);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  const snaps = count(db, "post_snaps");
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH], [...media, { ...IG_MEDIA[0], id: "m9", permalink: "https://www.instagram.com/p/YENI/" }]))), { ...ZERO, synced: 1 });
  assert.equal(count(db, "posts"), 1000);
  assert.deepEqual({ ...db.prepare("SELECT caption, thumb FROM posts WHERE url = ?").get(IG_POSTS[0].url) }, { caption: "Düzeltildi", thumb: "https://cdn.ig.test/m1-yeni.jpg" });
  assert.equal(db.prepare("SELECT COUNT(*) n FROM posts WHERE url = 'https://www.instagram.com/p/YENI/'").get().n, 0);
  assert.ok(count(db, "post_snaps") >= snaps);
});

// Daha eski gönderiler: bağlı hesabın listesi baştan yürünür, aktarılmamışlar OLDER'a kadar yazılır (ölçüm ve kitle yok)
const accOf = (db, userId, p) => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(userId, p).id;
const addPost = (db, userId, p, url, acc = null) =>
  db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id) VALUES (?, ?, ?, 'video', '2026-10-01', ?)").run(userId, url, p, acc);
const urlsOf = (db, userId) => db.prepare("SELECT url FROM posts WHERE user_id = ? AND account_id IS NOT NULL ORDER BY id").all(userId).map(r => r.url);
const coded = code => e => e instanceof ProviderError && e.code === code;
const idOf = (db, url) => db.prepare("SELECT id FROM posts WHERE url = ?").get(url).id;
// Sahiplenilen gönderi: aynı satır hesaba bağlı, panelde aktarılmış (synced), elle düzeltmesi yetki ister
const adoptedOk = async (db, call, user, url, acc, id) => {
  assert.deepEqual({ ...db.prepare("SELECT id, account_id FROM posts WHERE url = ?").get(url) }, { id, account_id: acc });
  const list = await call("GET", "/app/posts", { token: user.token });
  assert.equal(list.status, 200, JSON.stringify(list.body));
  assert.equal(list.body.posts.find(p => p.url === url).synced, true);
  const fix = { url, at: today(), likes: 7, comments: 1, views: 400 };
  assert.deepEqual(fail(await call("POST", "/app/posts/manual", { token: user.token, body: fix })), [403, "no_perm"]);
};

test("eski gönderiler: Instagram listesi baştan yürünür, aktarılmamış en çok 200 gönderi yazılır (insights yok); aynı bağlantıyla elle girilen sahiplenilir; vade geri konur", async () => {
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const acc = accOf(db, a.id, "instagram");
  span(0, 10, igm).forEach(m => addPost(db, a.id, "instagram", m.permalink, acc));
  addPost(db, a.id, "instagram", igm(12).permalink); // elle girilmiş: aynı satırda sahiplenilir
  addPost(db, a.id, "tiktok", igm(13).permalink); // elle girilmiş ama platformu farklı: atlanır, sahiplenilmez
  const n12 = idOf(db, igm(12).permalink);
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+600 minutes')").run();
  const pages = span(0, 6, k => span(50 * k, 50 * k + 50, igm));
  const run = async () => {
    const f = fakeFetch(igRoutes([IG_REFRESH, igPages(pages)]));
    return [await fetchOlderPosts(env, a.id, "instagram", f), f];
  };
  // 4. sayfada 189 yeni gönderi var, 5. sayfada 200'e ulaşılır
  let [r, f] = await run();
  assert.deepEqual(r, { added: OLDER, more: true, full: false });
  assert.equal(lists(f).length, 5);
  assert.ok(!f.calls.some(c => c.url.includes("/insights?")));
  assert.deepEqual(urlsOf(db, a.id), [...span(0, 10, i => i), 12, 10, 11, ...span(14, 211, i => i)].map(i => igm(i).permalink));
  await adoptedOk(db, call, a, igm(12).permalink, acc, n12);
  assert.deepEqual({ ...db.prepare("SELECT platform, account_id FROM posts WHERE url = ?").get(igm(13).permalink) }, { platform: "tiktok", account_id: null });
  assert.equal(count(db, "metric_snapshots"), 0);
  assert.equal(count(db, "post_snaps"), OLDER);
  near(due(db, a.id, "instagram"), 600);
  // Kalan 89 gönderi; liste bitti
  [r, f] = await run();
  assert.deepEqual(r, { added: 89, more: false, full: false });
  assert.equal(lists(f).length, 6);
  [r] = await run();
  assert.deepEqual(r, { added: 0, more: false, full: false });
  assert.equal(count(db, "posts"), 300);
  near(due(db, a.id, "instagram"), 600);
});

test("eski gönderiler: TikTok bu hesaptan aktarılmış en eski günün sonundan geriye ister; 1000 sınırında durur, sınırdayken istek atılmaz", async () => {
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const acc = accOf(db, a.id, "tiktok");
  span(0, 2, ttv).forEach(v => addPost(db, a.id, "tiktok", v.share_url, acc));
  let o = 0;
  const pages = [`${TT}/video/list/`, (u, b) => b.cursor === Date.UTC(2026, 9, 2)
    ? [200, { data: { videos: span(o, o + 20, ttv), cursor: 7, has_more: true }, error: { code: "ok" } }]
    : [200, { data: { videos: span(o + 20, o + 25, ttv), cursor: 8, has_more: false }, error: { code: "ok" } }]];
  const f = fakeFetch(ttRoutes([pages]));
  assert.deepEqual(await fetchOlderPosts(env, a.id, "tiktok", f), { added: 23, more: false, full: false });
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${TT}/video/list/`)).map(c => c.body),
    [{ max_count: 20, cursor: Date.UTC(2026, 9, 2) }, { max_count: 20, cursor: 7 }]);
  assert.equal(due(db, a.id), null);
  // 995 gönderi, biri bu hesabın w25 videosunun elle girilmişi: w25 sahiplenilir, 4'ü eklenir; sahiplenilen sınıra yaklaştırmaz
  for (let i = 0; i < 969; i++) addPost(db, a.id, "tiktok", `https://www.tiktok.com/@inf_tt/video/elle${i}`);
  addPost(db, a.id, "tiktok", ttv(25).share_url);
  const w25 = idOf(db, ttv(25).share_url);
  o = 25;
  assert.deepEqual(await fetchOlderPosts(env, a.id, "tiktok", fakeFetch(ttRoutes([pages]))), { added: 5, more: true, full: false });
  assert.equal(count(db, "posts"), 999);
  assert.deepEqual({ ...db.prepare("SELECT id, account_id FROM posts WHERE url = ?").get(ttv(25).share_url) }, { id: w25, account_id: acc });
  // 1'i eklenir ve sınır dolar; sınırdayken sağlayıcıya gidilmez
  o = 30;
  assert.deepEqual(await fetchOlderPosts(env, a.id, "tiktok", fakeFetch(ttRoutes([pages]))), { added: 1, more: true, full: true });
  assert.equal(count(db, "posts"), 1000);
  const g = fakeFetch([]);
  await assert.rejects(fetchOlderPosts(env, a.id, "tiktok", g), coded("full"));
  assert.equal(g.calls.length, 0);
});

test("eski gönderiler: TikTok kullanıcı adı değiştiyse sınır gününde aktarılmış ya da elle girilmiş video yeni bağlantıyla yeniden eklenmez; aynı bağlantıyla elle girilen sahiplenilir", async () => {
  const { db, env, call, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const tt = (ad, v) => `https://www.tiktok.com/@${ad}/video/${v}`;
  addPost(db, a.id, "tiktok", tt("eski_ad", "w0"), accOf(db, a.id, "tiktok")); // en eski gün: liste o günün sonundan başlar
  addPost(db, a.id, "tiktok", tt("eski_ad", "w1")); // elle girilmiş, eski bağlantıyla: kimliğiyle elenir
  addPost(db, a.id, "tiktok", tt("yeni_ad", "w2")); // elle girilmiş, listedeki bağlantıyla: sahiplenilir
  addPost(db, a.id, "tiktok", tt("yeni_ad", "w0")); // elle girilmiş ama videosu bu hesaptan aktarılmış: elenir (çift satır olmaz)
  const w2 = idOf(db, tt("yeni_ad", "w2"));
  const renamed = span(0, 4, ttv).map(v => ({ ...v, share_url: v.share_url.replace("@inf_tt", "@yeni_ad") }));
  const list = [`${TT}/video/list/`, [200, { data: { videos: renamed, cursor: 7, has_more: false }, error: { code: "ok" } }]];
  assert.deepEqual(await fetchOlderPosts(env, a.id, "tiktok", fakeFetch(ttRoutes([list]))), { added: 2, more: false, full: false });
  const acc = accOf(db, a.id, "tiktok");
  assert.deepEqual(db.prepare("SELECT url, account_id FROM posts WHERE user_id = ? ORDER BY id").all(a.id).map(r => [r.url, r.account_id]), [
    [tt("eski_ad", "w0"), acc], [tt("eski_ad", "w1"), null], [tt("yeni_ad", "w2"), acc], [tt("yeni_ad", "w0"), null], [tt("yeni_ad", "w3"), acc],
  ]);
  await adoptedOk(db, call, a, tt("yeni_ad", "w2"), acc, w2);
});

test("eski gönderiler: YouTube yükleme listesi baştan yürünür, yalnız aktarılmamış videolar istenir; aynı bağlantıyla elle girilen sahiplenilir; kitle raporu istenmez", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  const acc = accOf(db, a.id, "youtube");
  span(0, 50, ytUrl).forEach(u => addPost(db, a.id, "youtube", u, acc));
  addPost(db, a.id, "youtube", ytUrl(60)); // elle girilmiş: sahiplenilir
  addPost(db, a.id, "instagram", ytUrl(70)); // elle girilmiş ama platformu farklı: atlanır
  const v60 = idOf(db, ytUrl(60));
  const f = fakeFetch(ytRoutes(ytPages({ pages: 3 })));
  assert.deepEqual(await fetchOlderPosts(env, a.id, "youtube", f), { added: 99, more: false, full: false });
  const ids = span(50, 150, i => `v${i}`).filter(v => v !== "v70");
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${YT}/videos?`)).map(c => new URL(c.url).searchParams.get("id")),
    [ids.slice(0, 50).join(","), ids.slice(50).join(",")]);
  assert.ok(!f.calls.some(c => c.url.startsWith(YTA)));
  assert.deepEqual(urlsOf(db, a.id), [...span(0, 50, i => i), 60, ...span(50, 60, i => i), ...span(61, 70, i => i), ...span(71, 150, i => i)].map(ytUrl));
  await adoptedOk(db, call, a, ytUrl(60), acc, v60);
  assert.deepEqual({ ...db.prepare("SELECT platform, account_id FROM posts WHERE url = ?").get(ytUrl(70)) }, { platform: "instagram", account_id: null });
});

test("eski gönderiler: bağlı olmayan, API'siz ve yapılandırılmamış platform; vade 15 dakika içindeyse meşgul; sağlayıcı hatası ve yeniden bağlanma", async () => {
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const f = fakeFetch(igRoutes([IG_REFRESH]));
  await assert.rejects(fetchOlderPosts(env, b.id, "instagram", f), coded("not_connected"));
  await assert.rejects(fetchOlderPosts(env, a.id, "linkedin", f), coded("no_api"));
  await assert.rejects(fetchOlderPosts({ DB: env.DB }, a.id, "instagram", f), coded("not_configured"));
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+10 minutes')").run();
  await assert.rejects(fetchOlderPosts(env, a.id, "instagram", f), coded("busy"));
  assert.equal(f.calls.length, 0);
  near(due(db, a.id, "instagram"), 10);
  // İlk liste sayfasının hatası hesaba yazılır, vade geri konur
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+600 minutes')").run();
  await assert.rejects(fetchOlderPosts(env, a.id, "instagram", fakeFetch(igRoutes([IG_REFRESH, [`${IGV}/me/media?`, [500, { error: { message: "x", code: 1 } }]]]))),
    coded("500:1"));
  assert.equal(db.prepare("SELECT error FROM social_accounts WHERE user_id = ?").get(a.id).error, "500:1");
  near(due(db, a.id, "instagram"), 600);
  // Liste alınırken hesap yeniden bağlandı (finishOAuth vadeyi NULL yapar): kira düştü, yazılmaz, vade NULL kalır
  const g = fakeFetch(igRoutes([IG_REFRESH, [`${IGV}/me/media?`, () => {
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
    return [200, { data: span(0, 5, igm) }];
  }]]));
  await assert.rejects(fetchOlderPosts(env, a.id, "instagram", g), coded("changed"));
  assert.equal(count(db, "posts"), 0);
  assert.equal(due(db, a.id, "instagram"), null);
});

test("POST /app/posts/older: platform, bağlantı, başarıda sayılar; sağlayıcı hatası 502, meşgul 409; saatte 10 istek; bayraklar", async t => {
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  const older = (platform = "instagram") => call("POST", "/app/posts/older", { token: a.token, body: { platform } });
  assert.deepEqual(fail(await older("linkedin")), [400, "platform"]);
  assert.deepEqual(fail(await older()), [409, "not_connected"]);
  await seed(db, env, a.id, "instagram", "1784");
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+600 minutes')").run();
  t.mock.method(globalThis, "fetch", fakeFetch(igRoutes([IG_REFRESH, igPages([span(0, 3, igm)])])));
  const r = await older();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, added: 3, more: false, full: false });
  assert.deepEqual(urlsOf(db, a.id).sort(), span(0, 3, i => igm(i).permalink).sort());
  t.mock.method(globalThis, "fetch", fakeFetch(igRoutes([IG_REFRESH, [`${IGV}/me/media?`, [500, { error: { message: "x", code: 1 } }]]])));
  assert.deepEqual(fail(await older()), [502, "provider"]);
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+10 minutes')").run();
  assert.deepEqual(fail(await older()), [409, "busy"]);
  // Platform reddi sayılmaz; kalan 6 istek de meşgul döner, 11. istek 429
  for (let i = 0; i < 6; i++) assert.deepEqual(fail(await older()), [409, "busy"]);
  assert.deepEqual(fail(await older()), [429, "rate"]);
  env.METRICS_ENABLED = "0";
  assert.deepEqual(fail(await older()), [409, "disabled"]);
  env.POSTS_ENABLED = "0";
  assert.deepEqual(fail(await older()), [404, "not_found"]);
});

test("syncDue: hesap kimliği değişirse ~1 saat, sağlayıcı hatasında ~6 saat sonra yeniden denenir", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const other = { data: { user: { open_id: "tt-2", username: "baska", display_name: "B", follower_count: 1 } }, error: { code: "ok", message: "" } };
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes([[`${TT}/user/info/`, [200, other]]]))), { ...ZERO, changed: 1 });
  near(due(db, a.id), 55);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  const denied = ttRoutes([[`${TT}/user/info/`, [401, { error: { code: "access_token_invalid", message: "" } }]]]);
  assert.deepEqual(await syncDue(env, fakeFetch(denied)), { ...ZERO, failed: 1 });
  near(due(db, a.id), 355);
  assert.equal(count(db, "metric_snapshots"), 0);
});

test("syncDue: kimlik uyuşmazlığı art arda CHANGE_LIMIT kez sürerse hesap hatalı olur ve denenmez; başarı ve yeniden bağlanma sayacı sıfırlar", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const other = { data: { user: { open_id: "tt-2", username: "baska", display_name: "B", follower_count: 1 } }, error: { code: "ok", message: "" } };
  const swapped = () => fakeFetch(ttRoutes([[`${TT}/user/info/`, [200, other]]]));
  const denied = () => fakeFetch(ttRoutes([[`${TT}/user/info/`, [401, { error: { code: "access_token_invalid", message: "" } }]]]));
  const row = () => ({ ...db.prepare("SELECT status, error, sync_changes FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(a.id) });
  const again = () => db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  assert.equal(CHANGE_LIMIT, 3);

  // Sınırın altında: bağlı kalır, ~1 saat sonra yeniden; başarılı senkron sayacı sıfırlar
  for (let i = 1; i < CHANGE_LIMIT; i++) {
    assert.deepEqual(await syncDue(env, swapped()), { ...ZERO, changed: 1 });
    assert.deepEqual(row(), { status: "connected", error: null, sync_changes: i });
    near(due(db, a.id), 55);
    again();
  }
  assert.deepEqual(await syncDue(env, fakeFetch(ttRoutes())), { ...ZERO, synced: 1 });
  assert.deepEqual(row(), { status: "connected", error: null, sync_changes: 0 });

  // Arada sağlayıcı hatası sayacı sıfırlamaz; sınıra ulaşınca hesap 'error', ~6 saat kira, sonra hiç seçilmez
  const steps = [[swapped, { ...ZERO, changed: 1 }, 1], [denied, { ...ZERO, failed: 1 }, 1], [swapped, { ...ZERO, changed: 1 }, 2]];
  for (const [f, out, n] of steps) {
    again();
    assert.deepEqual(await syncDue(env, f()), out);
    assert.equal(row().sync_changes, n);
  }
  again();
  assert.deepEqual(await syncDue(env, swapped()), { ...ZERO, failed: 1 });
  assert.deepEqual(row(), { status: "error", error: "account_changed", sync_changes: 3 });
  near(due(db, a.id), 355);
  again();
  const idle = fakeFetch(ttRoutes());
  assert.deepEqual(await syncDue(env, idle), ZERO);
  assert.equal(idle.calls.length, 0);
  assert.equal(count(db, "metric_snapshots"), 1);
  const list = await call("GET", "/app/connections", { token: a.token });
  assert.equal(list.body.connections.find(c => c.platform === "tiktok").status, "error");

  // Yeniden bağlanma: bağlı, hatasız, sayaç sıfır
  const ticket = await land(env, await start(call, a.token, "tiktok"), "tiktok");
  net = fakeFetch(ttRoutes());
  assert.equal((await finish(call, a.token, ticket)).status, 200);
  assert.deepEqual(row(), { status: "connected", error: null, sync_changes: 0 });
});

test("0002 uygulanmadan disconnect 500 dönmez", async t => {
  t.mock.method(console, "log", () => {});
  const net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  // 0001 var, 0002 yok: oauth_tokens tablosu yok
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(METRICS);
  const { env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY }, db);
  const inf = await join("influencer", "inf@x.co");
  db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'inf_ig', '1784', 'connected')").run(inf.id);
  const r = await call("POST", "/app/disconnect", { token: inf.token, body: { platform: "instagram" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual({ ...db.prepare("SELECT status, external_id FROM social_accounts").get() }, { status: "revoked", external_id: null });
  // 0001 de yok: hiç tablo yokken de hata vermez
  const bare = new DatabaseSync(":memory:");
  bare.exec(SCHEMA);
  const s = await setup({}, bare);
  const u = await s.join("influencer", "inf@x.co");
  assert.equal((await s.call("POST", "/app/disconnect", { token: u.token, body: { platform: "tiktok" } })).status, 200);
  await disconnectOAuth(s.env, u.id, "youtube");
  assert.equal(net.calls.length, 0);
});

test("cleanup: süresi dolan OAuth state'leri silinir; tablo yoksa diğer temizlik yine yapılır", async t => {
  const logs = [];
  t.mock.method(console, "log", (...a) => logs.push(a.join(" ")));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const inf = await join("influencer", "inf@x.co");
  await start(call, inf.token);
  await start(call, inf.token);
  db.prepare("UPDATE oauth_states SET expires_at = datetime('now', '-1 minutes') WHERE rowid = (SELECT MIN(rowid) FROM oauth_states)").run();
  await cleanup(env);
  assert.equal(count(db, "oauth_states"), 1);
  assert.equal(logs.length, 0);
  // 0002 yok: oauth_states silinemez, loglanır; süresi dolan oturum yine silinir
  const bare = new DatabaseSync(":memory:");
  bare.exec(SCHEMA);
  bare.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('h', 1, datetime('now', '-1 minutes'))").run();
  await cleanup({ DB: d1(bare) });
  assert.equal(count(bare, "sessions"), 0);
  assert.ok(logs.some(l => l.startsWith("cleanup oauth_states")), logs.join("\n"));
});

test("ytRetention: taramadan çıkan YouTube API gönderisi ve senkronu durmuş hesabın ölçümleri silinir; elle girilen, taze ve diğer platform kalır", async () => {
  const { db, env, join } = await setup({ OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "youtube", "UC-a");
  await seed(db, env, a.id, "instagram", "ig-a");
  await seed(db, env, b.id, "youtube", "UC-b");
  const acc = (u, p) => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(u, p).id;
  const ytA = acc(a.id, "youtube"), igA = acc(a.id, "instagram"), ytB = acc(b.id, "youtube");
  const ago = d => `-${d} days`, over = YT_RETAIN_DAYS + 1;
  const post = (u, url, p, accountId, created) => db.prepare(
    "INSERT INTO posts (user_id, url, platform, type, date, account_id, created_at) VALUES (?, ?, ?, 'video', '2026-01-01', ?, datetime('now', ?))",
  ).run(u, url, p, accountId, ago(created)).lastInsertRowid;
  const snap = (id, d) => db.prepare("INSERT INTO post_snaps (post_id, at, views) VALUES (?, date('now', ?), 1)").run(id, ago(d));
  const metric = (id, d) => db.prepare("INSERT INTO metric_snapshots (account_id, taken_at, followers) VALUES (?, datetime('now', ?), 1)").run(id, ago(d));
  // Son ölçümü sınırdan eski: silinir
  const old = post(a.id, "https://youtu.be/old", "youtube", ytA, 90);
  snap(old, 60); snap(old, over);
  // Taramada: eski ölçümleri de kalır (istatistik, yetki doğrulanıyor)
  const live = post(a.id, "https://youtu.be/live", "youtube", ytA, 90);
  snap(live, 60); snap(live, 3);
  // Ölçümsüz: aktarım tarihi sınırdan eskiyse silinir, yeniyse kalır
  post(a.id, "https://youtu.be/bare-old", "youtube", ytA, over);
  post(a.id, "https://youtu.be/bare-new", "youtube", ytA, 2);
  // Elle girilen YouTube ve Instagram gönderisi kalır
  snap(post(a.id, "https://youtu.be/manual", "youtube", null, 120), 120);
  snap(post(a.id, "https://instagram.com/p/x", "instagram", igA, 120), 120);
  // a'nın YouTube hesabı sınır boyunca senkronlanmamış: ölçümleri silinir; b'ninki ve Instagram kalır
  metric(ytA, 60); metric(ytA, over);
  metric(igA, 60);
  metric(ytB, 60); metric(ytB, 1);
  await ytRetention(env);
  const urls = db.prepare("SELECT url FROM posts ORDER BY url").all().map(r => r.url);
  assert.deepEqual(urls, ["https://instagram.com/p/x", "https://youtu.be/bare-new", "https://youtu.be/live", "https://youtu.be/manual"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM post_snaps WHERE post_id = ?").get(old).n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM post_snaps WHERE post_id = ?").get(live).n, 2);
  assert.equal(count(db, "post_snaps"), 4);
  const left = db.prepare("SELECT account_id, COUNT(*) AS n FROM metric_snapshots GROUP BY account_id ORDER BY account_id").all().map(r => [r.account_id, r.n]);
  assert.deepEqual(left, [[igA, 1], [ytB, 2]].sort((x, y) => x[0] - y[0]));
  // Hesap ve bağ durumu değişmez
  assert.equal(db.prepare("SELECT status FROM social_accounts WHERE id = ?").get(ytA).status, "connected");
  // İkinci çalıştırma bir şey silmez
  await ytRetention(env);
  assert.equal(count(db, "posts"), 4);
  assert.equal(count(db, "metric_snapshots"), 3);
  // Tablolar yoksa (0001 ya da 0006 uygulanmamış) hata vermez, gönderi tablosu yoksa ölçümler yine silinir;
  // başka hata yukarı çıkar
  const bare = new DatabaseSync(":memory:");
  bare.exec(SCHEMA);
  await ytRetention({ DB: d1(bare) });
  bare.exec(METRICS);
  bare.prepare("INSERT INTO social_accounts (user_id, platform, handle, status) VALUES (1, 'youtube', 'k', 'error')").run();
  bare.prepare("INSERT INTO metric_snapshots (account_id, taken_at) VALUES (1, datetime('now', ?))").run(ago(over));
  await ytRetention({ DB: d1(bare) });
  assert.equal(count(bare, "metric_snapshots"), 0);
  await assert.rejects(ytRetention({ DB: { prepare: () => ({ bind: () => ({}) }), batch: async () => { throw new Error("D1_ERROR: busy"); } } }), /busy/);
});

// ---- PR5: LinkedIn (üye analitiği) + marka/ajans hesapları ----
// Sahte LinkedIn uygulama bilgileri; gerçek secret değil
const LI_ENV = { LINKEDIN_CLIENT_ID: "li-client-id", LINKEDIN_CLIENT_SECRET: "li-gizli-secret" };
const LI_TOKEN = "https://www.linkedin.com/oauth/v2/accessToken";
const LI_ME = "https://api.linkedin.com/v2/me";
const LI_FOL = "https://api.linkedin.com/rest/memberFollowersCount?q=me";
const LI_POST = "https://api.linkedin.com/rest/memberCreatorPostAnalytics?";
const LI_ACL = "https://api.linkedin.com/rest/organizationAcls?";
const LI_COUNTS = { IMPRESSION: 12000, MEMBERS_REACHED: 4000, REACTION: 300, COMMENT: 40, RESHARE: 7,
  POST_SAVE: 9, POST_SEND: 3, LINK_CLICKS: 25, FOLLOWER_GAINED_FROM_CONTENT: 11, PROFILE_VIEW_FROM_CONTENT: 60 };
const LI_TOTALS = { impressions: 12000, reach: 4000, reactions: 300, comments: 40, reshares: 7,
  saves: 9, sends: 3, link_clicks: 25, follows: 11, profile_views: 60 };
const LI_NULLS = Object.fromEntries(Object.keys(LI_TOTALS).map(k => [k, null]));
const liType = u => new URL(u).searchParams.get("queryType");
// Gönderi toplamı rotası; `bad` türleri 403 döner
const liPosts = (...bad) => [LI_POST, u => (bad.includes(liType(u))
  ? [403, { status: 403, serviceErrorCode: 100, message: "Not enough permissions" }]
  : [200, { elements: [{ count: LI_COUNTS[liType(u)] }] }])];
const liRoutes = (extra = []) => [...extra,
  [LI_TOKEN, [200, { access_token: "li-access", expires_in: 5184000, scope: "r_basicprofile,r_member_postAnalytics,r_member_profileAnalytics" }]],
  [LI_ME, [200, { id: "li-id-1", localizedFirstName: "Ayşe", localizedLastName: "Yılmaz" }]],
  [LI_FOL, [200, { elements: [{ memberFollowersCount: 5000 }] }]],
  // Varsayılan: yönetilen şirket sayfası yok (tek ek çağrı)
  [LI_ACL, [200, { elements: [] }]],
  liPosts()];
const liRow = (list, p = "linkedin") => list.find(c => c.platform === p);

test("LinkedIn: yetki linki (PKCE yok, analitik izinleri), kod takası, /v2/me kimlik ve ad, yenileme yok", async () => {
  const env = { ...ALL, ...LI_ENV };
  const redirect = "https://forms.test/oauth/linkedin/callback";
  const u = new URL(authorizeUrl(env, "linkedin", "st-1", redirect));
  assert.equal(`${u.origin}${u.pathname}`, "https://www.linkedin.com/oauth/v2/authorization");
  assert.deepEqual(Object.fromEntries(u.searchParams), {
    client_id: "li-client-id", redirect_uri: redirect, response_type: "code",
    scope: "r_basicprofile r_member_postAnalytics r_member_profileAnalytics r_organization_social rw_organization_admin", state: "st-1",
  });
  assert.ok(!u.href.includes("gizli"));

  const f = fakeFetch(liRoutes());
  const t = await exchangeCode(env, "linkedin", "kod", redirect, f);
  assert.deepEqual([f.calls[0].url, f.calls[0].method, f.calls[0].body], [LI_TOKEN, "POST", {
    client_id: "li-client-id", client_secret: "li-gizli-secret", grant_type: "authorization_code", redirect_uri: redirect, code: "kod",
  }]);
  assert.equal(t.access_token, "li-access");
  assert.equal(t.refresh_token, null);

  assert.deepEqual(await fetchProfile("linkedin", t.access_token, f), { external_id: "li-id-1", handle: "Ayşe Yılmaz", followers: null });
  assert.equal(f.calls[1].url, LI_ME);
  assert.equal(f.calls[1].headers.authorization, "Bearer li-access");

  // ad yoksa handle null; yalnız ad varsa ad
  const h = fakeFetch([[LI_ME, [200, { id: "li-id-3" }]]]);
  assert.deepEqual(await fetchProfile("linkedin", "t", h), { external_id: "li-id-3", handle: null, followers: null });
  const g = fakeFetch([[LI_ME, [200, { id: "li-id-2", localizedFirstName: "Ayşe" }]]]);
  assert.equal((await fetchProfile("linkedin", "t", g)).handle, "Ayşe");
  // metin olmayan ad parçası atlanır
  const k = fakeFetch([[LI_ME, [200, { id: "li-id-4", localizedFirstName: "Ayşe", localizedLastName: { localized: "x" } }]]]);
  assert.equal((await fetchProfile("linkedin", "t", k)).handle, "Ayşe");

  // LinkedIn'de yenileme yok: fetch yapılmadan no_refresh
  const n = fakeFetch(liRoutes());
  await assert.rejects(refreshToken(env, "linkedin", { access_token: "a", refresh_token: "r" }, n), e => e instanceof ProviderError && e.code === "no_refresh");
  assert.equal(n.calls.length, 0);
});

test("LinkedIn ölçümü: takipçi + on gönderi toplamı (sürümlü REST başlıkları); gelmeyen toplam null; hepsi ya da takipçi hatalıysa hata", async () => {
  const f = fakeFetch(liRoutes());
  assert.deepEqual(await fetchMetrics("linkedin", "li-access", f), {
    external_id: "li-id-1", handle: "Ayşe Yılmaz", followers: 5000, avg_views: null, avg_likes: null, avg_comments: null,
    posts_sampled: 0, posts: [], posts_recent: 0, totals: LI_TOTALS, audience: { orgs: [] },
  });
  // kimlik + takipçi + 10 toplam + şirket sayfası yetki listesi (sayfa yok: başka çağrı yok)
  assert.deepEqual(f.calls.map(c => c.url.split("?")[0]), [LI_ME, LI_FOL.split("?")[0], ...Array(10).fill(LI_POST.slice(0, -1)), LI_ACL.slice(0, -1)]);
  for (const c of f.calls.slice(1)) {
    assert.deepEqual([c.method, c.headers], ["GET", { authorization: "Bearer li-access", "x-restli-protocol-version": "2.0.0", "linkedin-version": "202610" }]);
  }
  // Tarih aralığı yok: tüm zamanların toplamı
  assert.deepEqual(f.calls.slice(2, 12).map(c => Object.fromEntries(new URL(c.url).searchParams)),
    Object.keys(LI_COUNTS).map(queryType => ({ q: "me", queryType, aggregation: "TOTAL" })));

  // Bir tür izinsiz ya da hatalı: o tür null, diğerleri dolu
  assert.deepEqual((await fetchMetrics("linkedin", "t", fakeFetch(liRoutes([liPosts("REACTION")])))).totals, { ...LI_TOTALS, reactions: null });
  // Sayı olmayan, kesirli ya da eksik count null; metin sayı kabul edilir
  const odd = fakeFetch(liRoutes([[LI_POST, u => [200, {
    IMPRESSION: { elements: [{ count: "12" }] }, MEMBERS_REACHED: { elements: [] }, REACTION: { elements: [{ count: 1.5 }] },
    COMMENT: {}, RESHARE: { elements: [{ count: "x" }] },
  }[liType(u)] ?? {}]]]));
  assert.deepEqual((await fetchMetrics("linkedin", "t", odd)).totals, { ...LI_NULLS, impressions: 12 });
  // Takipçi gelmezse null
  const nofol = fakeFetch(liRoutes([[LI_FOL, [200, { elements: [] }]]]));
  assert.equal((await fetchMetrics("linkedin", "t", nofol)).followers, null);

  // On tür de hatalı (izin yok): hata yukarı çıkar
  await assert.rejects(fetchMetrics("linkedin", "t", fakeFetch(liRoutes([liPosts(...Object.keys(LI_COUNTS))]))),
    e => e instanceof ProviderError && e.code === "403:http");
  // Takipçi hatası yukarı çıkar
  await assert.rejects(fetchMetrics("linkedin", "t", fakeFetch(liRoutes([[LI_FOL, [401, { status: 401, message: "Invalid access token" }]]]))),
    e => e instanceof ProviderError && e.code === "401:http");
});

test("LinkedIn: marka bağlar; token şifreli saklanır (yenileme yok), eski token satırının yerine geçer; senkronla takipçi ve toplamlar ölçüme yazılır; kes yalnız yerel", async t => {
  t.mock.method(console, "log", () => {});
  const net = fakeFetch(liRoutes());
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  const brand = await join("brand", "marka@x.co");
  db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token, expires_at) VALUES (?, 'linkedin', 'eski', 'eski', datetime('now', '+1 hours'))").run(brand.id);

  const ticket = await land(env, await start(call, brand.token, "linkedin"), "linkedin");
  const r = await finish(call, brand.token, ticket);
  assert.deepEqual([r.status, r.body], [200, { ok: true, connection: { platform: "linkedin", handle: "Ayşe Yılmaz" } }]);
  assert.equal(count(db, "oauth_tokens"), 1);
  const tok = db.prepare("SELECT access_token, refresh_token, expires_at FROM oauth_tokens").get();
  assert.equal(await decrypt(env, tok.access_token), "li-access");
  assert.equal(tok.refresh_token, null);
  assert.ok(tok.expires_at);
  assert.deepEqual({ ...db.prepare("SELECT platform, external_id, status, handle, sync_changes, next_sync_at FROM social_accounts").get() },
    { platform: "linkedin", external_id: "li-id-1", status: "connected", handle: "Ayşe Yılmaz", sync_changes: 0, next_sync_at: null });

  const list = (await call("GET", "/app/connections", { token: brand.token })).body;
  assert.deepEqual(list.connectable, ["instagram", "tiktok", "youtube", "linkedin"]);
  const li = liRow(list.connections);
  assert.deepEqual({ ...li, updated_at: typeof li.updated_at, connected_at: typeof li.connected_at }, {
    platform: "linkedin", status: "connected", configured: true, handle: "Ayşe Yılmaz", label: null, label_code: null, updated_at: "string",
    last_sync_at: null, connected_at: "string",
  });

  // İlk senkrondan önce ölçüm yok
  const before = liRow((await call("GET", "/app/metrics", { token: brand.token })).body.metrics.accounts);
  assert.deepEqual([before.source, before.label_code, before.followers, before.totals], ["none", "no_data", null, undefined]);

  const calls = net.calls.length;
  assert.deepEqual(await syncDue(env, net), { ...ZERO, synced: 1 });
  assert.equal(net.calls.length - calls, 13);
  assert.deepEqual({ ...db.prepare(`SELECT followers, avg_views, avg_likes, avg_comments, posts_sampled,
      ${Object.keys(LI_TOTALS).map(k => `total_${k}`).join(", ")} FROM metric_snapshots`).get() }, {
    followers: 5000, avg_views: null, avg_likes: null, avg_comments: null, posts_sampled: 0,
    ...Object.fromEntries(Object.entries(LI_TOTALS).map(([k, v]) => [`total_${k}`, v])),
  });

  const m = await call("GET", "/app/metrics", { token: brand.token });
  assert.equal(m.status, 200);
  const acc = liRow(m.body.metrics.accounts);
  assert.deepEqual({ ...acc, taken_at: typeof acc.taken_at }, {
    platform: "linkedin", handle: "Ayşe Yılmaz", source: "oauth", label: null, label_code: null,
    followers: 5000, avg_views: null, avg_likes: null, avg_comments: null, posts_sampled: 0, taken_at: "string", audience: { orgs: [] },
    totals: LI_TOTALS,
  });

  const n = net.calls.length;
  const d = await call("POST", "/app/disconnect", { token: brand.token, body: { platform: "linkedin" } });
  assert.equal(d.status, 200);
  assert.equal(net.calls.length, n); // LinkedIn'de iptal ucu yok
  assert.equal(db.prepare("SELECT status FROM social_accounts").get().status, "revoked");
  assert.equal(count(db, "oauth_tokens"), 0);
  assert.equal(count(db, "metric_snapshots"), 0);
});

test("LinkedIn: secret yoksa callback 503, connect 409 not_configured; iptal edilirse denied", async t => {
  t.mock.method(console, "log", () => {});
  const off = await setup(ALL);
  const brand = await off.join("brand", "marka@x.co");
  assert.equal((await callback(off.env, `/oauth/linkedin/callback?code=x&state=${"a".repeat(43)}`)).status, 503);
  assert.deepEqual(fail(await off.call("POST", "/app/connect", { token: brand.token, body: { platform: "linkedin" } })), [409, "not_configured"]);
  assert.equal(liRow((await off.call("GET", "/app/connections", { token: brand.token })).body.connections).status, "not_configured");

  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  const b2 = await join("agency", "ajans@x.co");
  const state = await start(call, b2.token, "linkedin");
  const r = await callback(env, `/oauth/linkedin/callback?error=user_cancelled_login&state=${state}`);
  assert.equal(r.status, 302);
  assert.equal(r.headers.get("location"), `${ORIGIN}/panel?oauth=linkedin&result=denied`);
  assert.equal(count(db, "oauth_states"), 0);
});

test("roller: üç rol de linkedin bağlar (token saklanır, ilk senkrona kadar veri yok, kes yalnız yerel); rolün listesinde olmayan bilet yanar", async t => {
  t.mock.method(console, "log", () => {});
  const net = fakeFetch(liRoutes(igRoutes()));
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  for (const role of ["brand", "agency", "influencer"]) {
    const u = await join(role, `${role}@x.co`);
    const before = (await call("GET", "/app/connections", { token: u.token })).body;
    assert.deepEqual(before.connectable, ["instagram", "tiktok", "youtube", "linkedin"], role);
    assert.deepEqual([liRow(before.connections).status, liRow(before.connections).configured], ["available", true], role);
    const ticket = await land(env, await start(call, u.token, "linkedin"), "linkedin");
    const r = await finish(call, u.token, ticket);
    assert.deepEqual([r.status, r.body.connection], [200, { platform: "linkedin", handle: "Ayşe Yılmaz" }], role);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens WHERE user_id = ? AND platform = 'linkedin'").get(u.id).n, 1, role);
    const li = liRow((await call("GET", "/app/connections", { token: u.token })).body.connections);
    assert.deepEqual([li.status, li.configured, li.label, li.label_code], ["connected", true, null, null], role);
    const acc = liRow((await call("GET", "/app/metrics", { token: u.token })).body.metrics.accounts);
    assert.deepEqual([acc.source, acc.label_code, acc.followers], ["none", "no_data", null], role);
    const calls = net.calls.length;
    assert.equal((await call("POST", "/app/disconnect", { token: u.token, body: { platform: "linkedin" } })).status, 200);
    assert.equal(net.calls.length, calls, role); // LinkedIn'de iptal ucu yok
  }
  assert.equal(count(db, "oauth_tokens"), 0);

  // Savunma: bilet rolün listesinde olmayan platform içinse finish 400 no_api ve bilet yanar
  const u = await join("brand", "donen@x.co");
  const ticket = await land(env, await start(call, u.token, "linkedin"), "linkedin");
  const saved = CONNECTABLE.brand;
  CONNECTABLE.brand = SYNCED.filter(p => p !== "linkedin");
  const before = net.calls.length;
  try {
    // Rolün listesinde olmayan platform: satır no_api, secret'lar tam olsa da configured false
    const narrowed = (await call("GET", "/app/connections", { token: u.token })).body;
    assert.deepEqual(narrowed.connectable, ["instagram", "tiktok", "youtube"]);
    assert.deepEqual(liRow(narrowed.connections), {
      platform: "linkedin", status: "no_api", configured: false, handle: null, label: NO_DATA, label_code: "no_data", updated_at: null,
      last_sync_at: null, connected_at: null,
    });
    assert.deepEqual(fail(await finish(call, u.token, ticket)), [400, "no_api"]);
    assert.deepEqual(fail(await finish(call, u.token, ticket)), [400, "ticket"]);
  } finally {
    CONNECTABLE.brand = saved;
  }
  assert.equal(net.calls.length, before);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM social_accounts WHERE user_id = ?").get(u.id).n, 0);
});

test("roller: marka kesişi influencer satırına dokunmaz; marka başka markanın ölçümünü göremez", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  const inf = await join("influencer", "inf@x.co"), brand = await join("brand", "marka@x.co"), other = await join("brand", "diger@x.co");
  await seed(db, env, inf.id, "instagram", "1784");
  await seed(db, env, brand.id, "instagram", "1785");
  t.mock.method(globalThis, "fetch", fakeFetch(igRoutes()));
  assert.equal((await call("POST", "/app/disconnect", { token: brand.token, body: { platform: "instagram" } })).status, 200);
  const st = id => db.prepare("SELECT status FROM social_accounts WHERE user_id = ? AND platform = 'instagram'").get(id).status;
  assert.equal(st(inf.id), "connected");
  assert.equal(st(brand.id), "revoked");
  assert.deepEqual(fail(await call("GET", `/app/metrics/${other.id}`, { token: brand.token })), [404, "not_found"]);
});

test("korumalar: roller arası taken iki yönde (linkedin dahil), marka bileti başkasında 403, linkedin UNIQUE yarışı 409", async t => {
  t.mock.method(console, "log", () => {});
  const net = fakeFetch(liRoutes(igRoutes()));
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  const agency = await join("agency", "ajans@x.co"), inf = await join("influencer", "inf@x.co");
  const connect = async (u, p = "instagram") => finish(call, u.token, await land(env, await start(call, u.token, p), p));

  assert.equal((await connect(agency)).status, 200);
  assert.deepEqual(fail(await connect(inf)), [409, "taken"]);
  assert.equal((await call("POST", "/app/disconnect", { token: agency.token, body: { platform: "instagram" } })).status, 200);
  assert.equal((await connect(inf)).status, 200);
  assert.deepEqual(fail(await connect(agency)), [409, "taken"]);

  // LinkedIn de roller arasında: influencer'a bağlı profil ajansa bağlanamaz, kesilince bağlanır
  assert.equal((await connect(inf, "linkedin")).status, 200);
  assert.deepEqual(fail(await connect(agency, "linkedin")), [409, "taken"]);
  assert.equal((await call("POST", "/app/disconnect", { token: inf.token, body: { platform: "linkedin" } })).status, 200);
  assert.equal((await connect(agency, "linkedin")).status, 200);
  assert.equal((await call("POST", "/app/disconnect", { token: agency.token, body: { platform: "linkedin" } })).status, 200);

  // Marka bileti başka bir kullanıcıda kullanılamaz
  const b1 = await join("brand", "b1@x.co"), b2 = await join("brand", "b2@x.co");
  const ticket = await land(env, await start(call, b1.token, "linkedin"), "linkedin");
  assert.deepEqual(fail(await finish(call, b2.token, ticket)), [403, "ticket_owner"]);
  assert.deepEqual(fail(await finish(call, b1.token, ticket)), [400, "ticket"]);

  // LinkedIn: aynı kimlik ikinci markaya bağlanamaz; ön kontrol atlansa da UNIQUE engeller
  assert.equal((await connect(b1, "linkedin")).status, 200);
  assert.deepEqual(fail(await connect(b2, "linkedin")), [409, "taken"]);
  const prep = env.DB.prepare;
  env.DB.prepare = sql => (/^SELECT 1 FROM social_accounts/.test(sql) ? { bind: () => ({ first: async () => null }) } : prep(sql));
  const raced = await connect(b2, "linkedin");
  env.DB.prepare = prep;
  assert.deepEqual(fail(raced), [409, "taken"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM social_accounts WHERE user_id = ?").get(b2.id).n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens WHERE user_id = ?").get(b2.id).n, 0);
});

test("W4: bağlantı listesi connected_at döner; boşsa created_at'e düşer (göç yok), updated_at aynen kalır", async () => {
  const { db, call, join } = await setup({ ...ALL, ...LI_ENV });
  const u = await join("brand", "baglanti@x.co");
  const ins = db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status, connected_at, created_at) VALUES (?, ?, ?, ?, 'connected', ?, ?)");
  ins.run(u.id, "instagram", "kafe", "ig-1", "2026-11-20 10:00:00", "2026-01-01 00:00:00");
  ins.run(u.id, "youtube", "kanal", "yt-1", null, "2026-02-02 02:02:02");
  const list = (await call("GET", "/app/connections", { token: u.token })).body.connections;
  assert.equal(liRow(list, "instagram").connected_at, "2026-11-20 10:00:00");
  assert.equal(liRow(list, "youtube").connected_at, "2026-02-02 02:02:02");
  assert.equal(liRow(list, "tiktok").connected_at, null);
  assert.equal("created_at" in liRow(list, "youtube"), false);
  assert.equal(typeof liRow(list, "youtube").updated_at, "string");
});

test("liste: configured her satırda boolean ve kapalı kipten bağımsız; linkedin tek; kapalı kipte bağlı linkedin görünür", async () => {
  const { db, env, call, join } = await setup({ ...ALL, ...LI_ENV });
  const brand = await join("brand", "marka@x.co"), inf = await join("influencer", "inf@x.co");
  for (const u of [brand, inf]) {
    const { connections } = (await call("GET", "/app/connections", { token: u.token })).body;
    assert.deepEqual(connections.map(c => c.platform), LISTED);
    assert.equal(connections.filter(c => c.platform === "linkedin").length, 1);
    for (const c of connections) {
      assert.deepEqual(Object.keys(c), ["platform", "status", "configured", "handle", "label", "label_code", "updated_at", "last_sync_at", "connected_at"]);
      assert.equal(typeof c.configured, "boolean");
    }
  }
  const viaList = await listConnections(env, brand.id, "brand");
  const offList = await listConnections({ ...env, METRICS_ENABLED: "0" }, brand.id, "brand");
  assert.deepEqual(offList.map(c => c.configured), viaList.map(c => c.configured));
  assert.equal(liRow(viaList).configured, true);

  await seed(db, env, brand.id, "linkedin", "li-id-1");
  env.METRICS_ENABLED = "0";
  const r = await call("GET", "/app/connections", { token: brand.token });
  assert.deepEqual([r.status, r.body.disabled, r.body.connectable], [200, true, ["instagram", "tiktok", "youtube", "linkedin"]]);
  assert.deepEqual(r.body.connections.map(c => [c.platform, c.status, c.label_code]), [["linkedin", "connected", null]]);
  assert.deepEqual(fail(await call("POST", "/app/connect", { token: brand.token, body: { platform: "linkedin" } })), [409, "disabled"]);
  assert.equal((await call("POST", "/app/disconnect", { token: brand.token, body: { platform: "linkedin" } })).status, 200);
});

test("syncDue: linkedin ölçülür (COST 24: kimlik + takipçi + 10 toplam + şirket sayfaları), gelmeyen toplam null; süresi dolan token yenilenmez (no_refresh)", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, ...LI_ENV, OAUTH_TOKEN_KEY: KEY });
  const brand = await join("brand", "marka@x.co"), inf = await join("influencer", "inf@x.co");
  await seed(db, env, brand.id, "linkedin", "li-id-1");
  await seed(db, env, inf.id, "tiktok", "tt-1");
  const f = fakeFetch([...ttRoutes(), ...liRoutes([liPosts("RESHARE")])]);
  assert.deepEqual(await syncDue(env, f, { budget: 31 }), { ...ZERO, synced: 2 });
  const snap = p => ({ ...db.prepare(
    `SELECT s.followers, s.avg_views, s.posts_sampled, s.total_impressions, s.total_reach, s.total_reactions, s.total_comments, s.total_reshares
     FROM metric_snapshots s JOIN social_accounts a ON a.id = s.account_id WHERE a.platform = ?`,
  ).get(p) });
  assert.deepEqual(snap("linkedin"), {
    followers: 5000, avg_views: null, posts_sampled: 0,
    total_impressions: 12000, total_reach: 4000, total_reactions: 300, total_comments: 40, total_reshares: null,
  });
  assert.equal(db.prepare("SELECT total_profile_views FROM metric_snapshots s JOIN social_accounts a ON a.id = s.account_id WHERE a.platform = 'linkedin'").get().total_profile_views, 60);
  const tt = snap("tiktok");
  assert.deepEqual([tt.followers, tt.total_impressions, tt.total_reach, tt.total_reactions, tt.total_comments, tt.total_reshares],
    [12000, null, null, null, null, null]);
  const li = () => ({ ...db.prepare("SELECT handle, error FROM social_accounts WHERE platform = 'linkedin'").get() });
  assert.deepEqual(li(), { handle: "Ayşe Yılmaz", error: null });
  near(due(db, brand.id, "linkedin"), 1435);
  assert.equal(f.calls.filter(c => c.url.includes("linkedin.com")).length, 13);
  assert.ok(f.calls.every(c => !c.url.startsWith(LI_TOKEN)));

  // 60 günlük token dolunca yenileme yok: ağa çıkmadan no_refresh, kullanıcı yeniden bağlar. ytreauth: kalıcı yetki hatası,
  // hesap 'error' / reauth_required olur ve bir daha seçilmez (eskiden 'connected' kalıp 6 saatte bir boşuna denenirdi)
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-1 minutes') WHERE platform = 'linkedin'").run();
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE platform = 'linkedin'").run();
  const g = fakeFetch(liRoutes());
  assert.deepEqual(await syncDue(env, g), { ...ZERO, failed: 1 });
  assert.equal(g.calls.length, 0);
  assert.deepEqual(li(), { handle: "Ayşe Yılmaz", error: "reauth_required" });
  assert.equal(db.prepare("SELECT status FROM social_accounts WHERE platform = 'linkedin'").get().status, "error");
  near(due(db, brand.id, "linkedin"), 355);
  assert.equal(count(db, "metric_snapshots"), 2);
});

// ---- LinkedIn şirket sayfaları (r_organization_social + rw_organization_admin) ----
const LI_R = "https://api.linkedin.com/rest/";
const ORG_A = "urn:li:organization:111", ORG_B = "urn:li:organization:222";
const SH = n => `urn:li:share:73900000000000001${n}`, UGC = n => `urn:li:ugcPost:73900000000000001${n}`;
const liUrl = urn => `https://www.linkedin.com/feed/update/${urn}/`;
const at = d => Date.parse(`${d}T09:00:00Z`);
const orgPost = (id, extra = {}) => ({ id, lifecycleState: "PUBLISHED", distribution: { feedDistribution: "MAIN_FEED" },
  publishedAt: at("2026-11-10"), commentary: `metin ${id.slice(-3)}`, ...extra });
const ORG_POSTS = [
  orgPost(SH("01"), { commentary: "Merhaba" }),
  orgPost(UGC("02"), { publishedAt: at("2026-11-15"), content: { media: { id: "urn:li:video:C1" } } }),
  orgPost(UGC("03"), { publishedAt: undefined, createdAt: at("2026-11-01"), content: { multiImage: { images: [] } } }),
  orgPost(SH("04"), { lifecycleState: "DRAFT" }),
  orgPost(SH("05"), { distribution: { feedDistribution: "NONE" } }),
  orgPost("urn:li:share:12"),
  orgPost("urn:li:activity:7390000000000000107"),
  orgPost(UGC("06"), { publishedAt: at("2026-11-12"), content: { media: { id: "urn:li:document:D1" } } }),
];
const ORG_STATS = {
  [SH("01")]: { impressionCount: 500, uniqueImpressionsCount: 300, likeCount: 20, commentCount: 3, shareCount: 1 },
  [UGC("03")]: { likeCount: 5 },
};
// Şirket sayfası rotaları: A yönetilir ve gönderisi var; B'nin gönderi listesi düşer. `over`: önek → yanıt (öncelikli)
const orgRoutes = (over = {}) => [
  ...Object.entries(over),
  [`${LI_R}organizationAcls?`, [200, { elements: [
    { organization: "urn:li:person:9" }, { organization: ORG_A, role: "ADMINISTRATOR" }, { organizationTarget: ORG_B }, { organization: "urn:li:organization:333" },
  ] }]],
  [`${LI_R}organizations?`, [200, { results: { 111: { localizedName: "SAAS Corner", vanityName: "saascorner" }, 222: { localizedName: "Diğer" } } }]],
  [`${LI_R}posts?`, u => new URL(u).searchParams.get("author") === ORG_A ? [200, { elements: ORG_POSTS }] : [500, { message: "x" }]],
  [`${LI_R}networkSizes/`, u => u.includes("111") ? [200, { firstDegreeSize: 1234 }] : [404, { message: "x" }]],
  [`${LI_R}organizationalEntityShareStatistics?`, u => {
    const q = new URL(u).searchParams, list = (q.get("shares") || q.get("ugcPosts")).slice(5, -1).split(",");
    return [200, { elements: list.filter(x => ORG_STATS[x]).map(x => ({ [x.includes(":share:") ? "share" : "ugcPost"]: x, totalShareStatistics: ORG_STATS[x] })) }];
  }],
];
const zero = { likes: 0, comments: 0, views: 0, reach: 0 };
const ORG_OUT = [
  { url: liUrl(UGC("02")), type: "video", date: "2026-11-15", caption: "metin 102", thumb: "", ...zero },
  { url: liUrl(UGC("06")), type: "carousel", date: "2026-11-12", caption: "metin 106", thumb: "", ...zero },
  { url: liUrl(SH("01")), type: "photo", date: "2026-11-10", caption: "Merhaba", thumb: "", likes: 20, comments: 3, views: 500, reach: 300 },
  { url: liUrl(UGC("03")), type: "carousel", date: "2026-11-01", caption: "metin 103", thumb: "", ...zero, likes: 5 },
];

test("LinkedIn şirket sayfaları: yönetilen ilk LI_ORGS sayfanın yayımlanmış gönderileri istatistikle; taslak, akışta olmayan ve geçersiz kimlik elenir; istatistiği gelmeyen 0; sayfa hatası o sayfayı atlar", async () => {
  assert.deepEqual([LI_ORGS, LI_ORG_POSTS], [2, 100]);
  const f = fakeFetch(liRoutes(orgRoutes()));
  const m = await fetchMetrics("linkedin", "li-access", f);
  assert.deepEqual(m.totals, LI_TOTALS);
  assert.deepEqual(m.posts, ORG_OUT);
  assert.equal(m.posts_recent, 4);
  assert.deepEqual(m.audience, { orgs: [{ id: "111", name: "SAAS Corner", vanity: "saascorner", followers: 1234, posts: 4 }] });
  const org = f.calls.filter(c => c.url.startsWith(LI_R) && !c.url.includes("memberFollowersCount") && !c.url.startsWith(LI_POST));
  // yetki + ad + 2 sayfa × (liste + takipçi) + A'nın share ve ugcPost istatistiği = 8 (COST payı 2 + 2 × 5)
  assert.equal(org.length, 8);
  assert.equal(f.calls.length, 12 + 8);
  assert.ok(org.find(c => c.url.startsWith(`${LI_R}organizations?`)).url.endsWith("ids=List(111,222)"));
  const list = org.find(c => c.url.includes(encodeURIComponent(ORG_A)) && c.url.startsWith(`${LI_R}posts?`));
  assert.deepEqual(Object.fromEntries(new URL(list.url).searchParams), { author: ORG_A, q: "author", count: "100", sortBy: "CREATED" });
  assert.equal(list.headers["x-restli-method"], "FINDER");
  for (const c of org) assert.equal(c.headers["linkedin-version"], "202610");
  const st = org.filter(c => c.url.includes("ShareStatistics")).map(c => Object.fromEntries(new URL(c.url).searchParams));
  assert.deepEqual(st, [
    { q: "organizationalEntity", organizationalEntity: ORG_A, shares: `List(${SH("01")})` },
    { q: "organizationalEntity", organizationalEntity: ORG_A, ugcPosts: `List(${[UGC("02"), UGC("03"), UGC("06")].join(",")})` },
  ]);

  // İstatistik parçası düşerse o gönderiler aktarılmaz; ad gelmezse null; takipçi gelmezse null
  const g = fakeFetch(liRoutes(orgRoutes({
    [`${LI_R}organizationalEntityShareStatistics?`]: u => u.includes("ugcPosts=") ? [500, { message: "x" }] : [200, { elements: [{ share: SH("01"), totalShareStatistics: ORG_STATS[SH("01")] }] }],
    [`${LI_R}organizations?`]: [403, { message: "x" }],
    [`${LI_R}networkSizes/`]: [500, { message: "x" }],
  })));
  const n = await fetchMetrics("linkedin", "t", g);
  assert.deepEqual(n.posts, [ORG_OUT[2]]);
  assert.deepEqual(n.audience, { orgs: [{ id: "111", name: null, vanity: null, followers: null, posts: 1 }] });

  // Yetki listesi alınamazsa (eski bağ: kapsam yok) ya da her sayfa düşerse senkron sürer, gönderi yok, orgs_err
  for (const [over, code] of [
    [{ [`${LI_R}organizationAcls?`]: [403, { status: 403, message: "Not enough permissions" }] }, "403:http"],
    [{ [`${LI_R}posts?`]: [500, { message: "x" }] }, "500:http"],
  ]) {
    const h = await fetchMetrics("linkedin", "t", fakeFetch(liRoutes(orgRoutes(over))));
    assert.deepEqual([h.totals, h.posts, h.posts_recent, h.audience], [LI_TOTALS, [], 0, { orgs_err: code }], code);
  }
  // Sayfa yönetilmiyorsa yalnız yetki çağrısı
  const none = fakeFetch(liRoutes());
  assert.deepEqual((await fetchMetrics("linkedin", "t", none)).audience, { orgs: [] });
  assert.equal(none.calls.length, 13);
});

test("syncDue: LinkedIn şirket gönderileri hesaba bağlı aktarılır, aynı bağlantıyla elle eklenen benimsenir; elle ölçüm sırasına girmez; bağ kesilince silinir; D1 parça başına en çok SYNC_D1", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...LI_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const brand = await join("brand", "marka@x.co");
  await seed(db, env, brand.id, "linkedin", "li-id-1");
  const acc = db.prepare("SELECT id FROM social_accounts").get().id;
  const add = url => db.prepare("INSERT INTO posts (user_id, url, platform, type, date) VALUES (?, ?, 'linkedin', 'photo', '2026-11-02') RETURNING id").get(brand.id, url).id;
  const mine = add(liUrl(SH("01"))), hand = add(LI_ACT(19));
  const table = { "(share:urn:li:share:7390000000000000019)": postCounts(9) };
  const ent = c => c.url.includes("q=entity");

  const d = counted(env.DB);
  const f = fakeFetch(liRoutes([liEntity(table), ...orgRoutes()]));
  // synctik: toplamlar (o: ölçüm), şirket sayfaları (s ilk sayfa, s2 ikinci: kira + token + liDue, son senkron, gönderi sayısı + 2
  // postWrites + kira) ve elle eklenen gönderi için li parçası. synctik3: o ilk toplam grubu, ob ikinci, sk sayfaların künyesi (ölçümün kitlesi)
  const r = await syncDueTam({ ...env, DB: d.DB }, f, { d1: 1 + 6 * SYNC_D1 });
  assert.deepEqual([r.synced, r.ara, r.iz], [1, 5, ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>li", "li>ok"]]);
  assert.ok(d.n() <= r.d1 && r.d1 <= 1 + 6 * SYNC_D1, `${d.n()} ${r.d1}`);
  const rows = db.prepare("SELECT id, url, type, date, account_id FROM posts ORDER BY date DESC").all().map(r => ({ ...r }));
  assert.deepEqual(rows.map(r => [r.url, r.type, r.date, r.account_id]), [
    ...ORG_OUT.map(p => [p.url, p.type, p.date, acc]).slice(0, 3),
    [LI_ACT(19), "photo", "2026-11-02", null],
    [ORG_OUT[3].url, "carousel", "2026-11-01", acc],
  ]);
  // Elle eklenen aynı bağlantı benimsendi: aynı satır, tarih aktarılandan
  assert.equal(rows.find(r => r.url === liUrl(SH("01"))).id, mine);
  const snap = id => ({ ...db.prepare("SELECT likes, comments, views, reach FROM post_snaps WHERE post_id = ?").get(id) });
  assert.deepEqual(snap(mine), { likes: 20, comments: 3, views: 500, reach: 300 });
  assert.equal(snap(hand).views, 9000);
  assert.equal(count(db, "post_snaps"), 5);

  // Sonraki senkronda benimsenen gönderi elle ölçülmez (account_id dolu); yalnız elle eklenen
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  const g = fakeFetch(liRoutes([liEntity(table), ...orgRoutes()]));
  await syncDue(env, g, { d1: 1 + 6 * SYNC_D1 });
  assert.deepEqual([...new Set(g.calls.filter(ent).map(c => liEnt(c.url)))], Object.keys(table));

  // Bağ kesilince aktarılan (benimsenen dahil) silinir, elle eklenen kalır
  assert.equal((await call("POST", "/app/disconnect", { token: brand.token, body: { platform: "linkedin" } })).status, 200);
  assert.deepEqual(db.prepare("SELECT id FROM posts").all().map(r => r.id), [hand]);
});

// ---- LinkedIn gönderi başına ölçüm (elle eklenen gönderiler, 0013) ----
const LI_ACT = n => `https://www.linkedin.com/feed/update/urn:li:activity:73900000000000000${n}/`;
const LI_SHARE = n => `https://www.linkedin.com/feed/update/urn:li:share:73900000000000000${n}/`;
const liEnt = u => new URL(u).searchParams.get("entity");
// Gönderi ölçümü rotası: entity → sayı tablosu (yoksa 404); `bad` türleri o gönderide 403
const liEntity = (table, bad = {}) => [LI_POST, u => {
  if (new URL(u).searchParams.get("q") !== "entity") return [200, { elements: [{ count: LI_COUNTS[liType(u)] }] }];
  const c = table[liEnt(u)];
  if (!c || (bad[liEnt(u)] || []).includes(liType(u))) return [c ? 403 : 404, { status: c ? 403 : 404, message: "x" }];
  return [200, { elements: [{ count: c[liType(u)] }] }];
}];
const postCounts = n => ({ IMPRESSION: 1000 * n, MEMBERS_REACHED: 500 * n, REACTION: 10 * n, COMMENT: n });

test("liPostRef: feed/update, embed, /posts/ ve kodlanmış URN'den tür ve kimlik; LinkedIn dışı, http ve kimliksiz bağlantı null; toplam anahtarları metrics.js ile aynı", () => {
  assert.deepEqual(LI_TOTAL_TYPES.map(([k]) => k), LI_KEYS);
  const id = "7390000000000000001";
  for (const [u, want] of [
    [`https://www.linkedin.com/feed/update/urn:li:activity:${id}/`, { kind: "activity", id }],
    [`https://www.linkedin.com/feed/update/urn:li:ugcPost:${id}?utm_source=share`, { kind: "ugcPost", id }],
    [`https://www.linkedin.com/embed/feed/update/urn:li:share:${id}`, { kind: "share", id }],
    [`https://tr.linkedin.com/posts/ayse-yilmaz_baslik-activity-${id}-AbCd`, { kind: "activity", id }],
    [`https://www.linkedin.com/posts/ayse_x-ugcPost-${id}-zz/`, { kind: "ugcPost", id }],
    [`https://www.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A${id}/`, { kind: "activity", id }],
    [`http://www.linkedin.com/feed/update/urn:li:activity:${id}/`, null],
    [`https://linkedin.com.evil.test/feed/update/urn:li:activity:${id}/`, null],
    [`https://evil.test/www.linkedin.com/feed/update/urn:li:activity:${id}/`, null],
    [`https://www.linkedin.com/feed/update/urn:li:activity:123/`, null],
    [`https://www.linkedin.com/feed/update/urn:li:activity:${id}9999/`, null],
    ["https://www.linkedin.com/in/ayse-yilmaz/", null],
    ["linkedin", null], [null, null],
  ]) assert.deepEqual(liPostRef(u), want, String(u));
});

test("LinkedIn gönderi ölçümü: share doğrudan, etkinlik önce share sonra ugcPost; ikisi de yoksa ya da hiç tür gelmezse atlanır; eksik tür null; hata yukarı çıkmaz", async () => {
  const sh = n => `(share:${encodeURIComponent(`urn:li:share:73900000000000000${n}`)})`;
  const ugc = n => `(ugc:${encodeURIComponent(`urn:li:ugcPost:73900000000000000${n}`)})`;
  const dec = s => decodeURIComponent(s);
  const f = fakeFetch(liRoutes([liEntity(
    { [dec(sh(11))]: postCounts(1), [dec(ugc(12))]: postCounts(2), [dec(sh(14))]: postCounts(4), [dec(sh(15))]: {} },
    { [dec(sh(14))]: ["MEMBERS_REACHED", "COMMENT"] },
  )]));
  const posts = [
    { id: 1, url: LI_SHARE(11) }, { id: 2, url: LI_ACT(12) }, { id: 3, url: LI_ACT(13) },
    { id: 4, url: LI_SHARE(14) }, { id: 5, url: LI_SHARE(15) }, { id: 6, url: "https://www.linkedin.com/in/ayse/" },
  ];
  const m = await fetchMetrics("linkedin", "li-access", f, { liPosts: posts });
  assert.deepEqual(m.totals, LI_TOTALS);
  assert.deepEqual(m.li_tried, [1, 2, 3, 4, 5]);
  assert.deepEqual(m.li_posts, [
    { id: 1, views: 1000, reach: 500, likes: 10, comments: 1 },
    { id: 2, views: 2000, reach: 1000, likes: 20, comments: 2 },
    { id: 4, views: 4000, reach: null, likes: 40, comments: null },
  ]);
  const ent = f.calls.filter(c => c.url.includes("q=entity"));
  // Ham URL: parantez açık, URN kodlu; tarih aralığı yok
  assert.ok(ent.some(c => c.url === `${LI_POST}q=entity&entity=${sh(11)}&queryType=IMPRESSION&aggregation=TOTAL`));
  assert.deepEqual(ent.filter(c => liEnt(c.url).includes("7390000000000000013")).map(c => [liEnt(c.url).split(":")[0], liType(c.url)]),
    [["(share", "IMPRESSION"], ["(ugc", "IMPRESSION"]]);
  // gönderi başına en kötü 5 çağrı (ilk tür iki kez denenir)
  assert.equal(ent.filter(c => liEnt(c.url).includes("7390000000000000012")).length, 5);
  for (const c of ent) assert.deepEqual(c.headers, { authorization: "Bearer li-access", "x-restli-protocol-version": "2.0.0", "linkedin-version": "202610" });
  // Gönderi verilmezse ya da hiçbiri okunamıyorsa çağrı yok, alan yok
  const g = fakeFetch(liRoutes());
  const plain = await fetchMetrics("linkedin", "t", g, { liPosts: [{ id: 6, url: "https://www.linkedin.com/in/ayse/" }] });
  assert.ok(!("li_tried" in plain) && !("li_posts" in plain));
  assert.equal(g.calls.length, 13);
});

test("syncDue: LinkedIn elle eklenen gönderiler bütçeden artan kadar (en çok LI_POSTS) ölçülür; sıra synced_at; bağlanmaz; düzeltilen gün ezilmez; kira düşerse yazılmaz; POSTS_ENABLED kapalıysa yok", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...LI_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const brand = await join("brand", "marka@x.co"), other = await join("brand", "baska@x.co");
  await seed(db, env, brand.id, "linkedin", "li-id-1");
  const add = (u, url, p = "linkedin") => db.prepare("INSERT INTO posts (user_id, url, platform, type, date) VALUES (?, ?, ?, 'photo', '2026-11-01') RETURNING id").get(u, url, p).id;
  const ids = [11, 12, 13, 14, 15, 16, 17].map(n => add(brand.id, LI_SHARE(n)));
  const bad = add(brand.id, "https://www.linkedin.com/in/ayse/");
  const ig = add(brand.id, "https://www.instagram.com/p/LIX/", "instagram");
  const theirs = add(other.id, LI_SHARE(11));
  const table = Object.fromEntries([11, 12, 13, 14, 15, 16, 17].map(n => [decodeURIComponent(`(share:${encodeURIComponent(`urn:li:share:73900000000000000${n}`)})`), postCounts(n)]));
  const snaps = () => db.prepare("SELECT post_id, likes, comments, views, reach FROM post_snaps ORDER BY post_id").all().map(r => ({ ...r }));
  const tried = () => db.prepare("SELECT id FROM posts WHERE synced_at IS NOT NULL ORDER BY id").all().map(r => r.id);
  const again = () => db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();

  // Bütçe 52 (synctik3): toplamlar o 7 + ob 6 + künye 5 + li parçası (synctik: kendi kimlik isteği 1 + 5 gönderi × 5) = 44. Önce hiç
  // denenmeyenler, en yeni (büyük id) önce. İstek: o 7 (kimlik + takipçi + 5 toplam), ob 5 (synctik4: kimliksiz, 5 toplam), sk 1 (yetki
  // listesi, sayfa yok: gönderi dilimi yok), li kimlik + 5 × 4
  const f = fakeFetch(liRoutes([liEntity(table)]));
  assert.deepEqual(await syncDue(env, f, { budget: 52 }), { ...ZERO, synced: 1 });
  assert.equal(LI_POSTS, 5);
  assert.equal(f.calls.length, 7 + 5 + 1 + 1 + 5 * 4);
  const first = ids.slice(2);
  assert.deepEqual(tried(), first);
  assert.deepEqual(snaps(), first.map((id, i) => ({ post_id: id, likes: 10 * (13 + i), comments: 13 + i, views: 1000 * (13 + i), reach: 500 * (13 + i) })));
  assert.deepEqual(db.prepare("SELECT DISTINCT account_id FROM posts").all().map(r => r.account_id), [null]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM post_snaps WHERE post_id IN (?, ?, ?)").get(bad, ig, theirs).n, 0);

  // Sonraki senkron: kalan ikisi önce; bütçe 29 → 7 + 6 + 5 + kimlik + 2 gönderi
  again();
  const g = fakeFetch(liRoutes([liEntity(table)]));
  assert.deepEqual(await syncDue(env, g, { budget: 29 }), { ...ZERO, synced: 1 });
  assert.equal(g.calls.length, 7 + 5 + 1 + 1 + 2 * 4);
  assert.deepEqual(tried(), ids);

  // Yöneticinin düzelttiği günün ölçümü ezilmez; gelmeyen tür son ölçülenle sürer
  db.prepare("UPDATE post_snaps SET likes = 1 WHERE post_id = ?").run(ids[0]);
  db.prepare("INSERT INTO post_edits (user_id, post_id, url, snap_at, field, before, after, source) VALUES (?, ?, ?, date('now'), 'likes', 110, 1, 'admin')").run(brand.id, ids[0], LI_SHARE(11));
  db.prepare("UPDATE posts SET synced_at = NULL WHERE id IN (?, ?)").run(ids[0], ids[1]);
  again();
  const h = fakeFetch(liRoutes([liEntity(table, { [Object.keys(table)[1]]: ["MEMBERS_REACHED"] })]));
  await syncDue(env, h, { budget: 34 });
  const s = Object.fromEntries(snaps().map(r => [r.post_id, r]));
  assert.equal(s[ids[0]].likes, 1);
  assert.deepEqual(s[ids[1]], { post_id: ids[1], likes: 120, comments: 12, views: 12000, reach: 6000 });

  // Kira düşerse (li parçası sürerken başka senkron aldı) ne ölçüm ne synced_at yazılır; ölçüm parçası yazılmıştı
  db.prepare("UPDATE posts SET synced_at = NULL WHERE id = ?").run(ids[2]);
  db.prepare("UPDATE post_snaps SET views = 7 WHERE post_id = ?").run(ids[2]);
  again();
  let me = 0;
  // synctik4: kimlik isteği yalnız o ve li'de (ob, sk kimliksiz): ikincisi li'nin
  const steal = fakeFetch(liRoutes([[LI_ME, () => { if (++me === 2) db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+5 hours')").run(); return [200, { id: "li-id-1", localizedFirstName: "Ayşe" }]; }], liEntity(table)]));
  const sr = await syncDueTam(env, steal, { budget: 30 });
  assert.deepEqual([me, sr.ara, sr.changed, sr.iz], [2, 3, 1, ["o>ob", "ob>sk", "sk>li", "li>x"]]);
  assert.equal(db.prepare("SELECT synced_at FROM posts WHERE id = ?").get(ids[2]).synced_at, null);
  assert.equal(snaps().find(r => r.post_id === ids[2]).views, 7);

  // POSTS_ENABLED kapalı: gönderi çağrısı yok
  again();
  const off = fakeFetch(liRoutes([liEntity(table)]));
  assert.deepEqual(await syncDue({ ...env, POSTS_ENABLED: "0" }, off), { ...ZERO, synced: 1 });
  assert.equal(off.calls.length, 13);
});

test("cleanHandle: görünmez kontrol/biçim karakterleri silinir, ZWJ kalır, 60 kod noktası", () => {
  assert.equal(cleanHandle("a b؜c\u{E0041}d­e\u0007"), "abcde");
  assert.equal(cleanHandle("👩‍💻 Ayşe"), "👩‍💻 Ayşe");
  assert.equal(cleanHandle("  ad‌soyad  "), "ad‌soyad");
  assert.equal([...cleanHandle("😀".repeat(70))].length, 60);
  assert.equal(cleanHandle(null), null);
  assert.equal(cleanHandle(5), null);
  assert.equal(cleanHandle(""), null);
  assert.equal(cleanHandle("   "), null);
});

test("external_id: boş, yalnız boşluk ya da 128'den uzunsa no_id; sayı string olur", async () => {
  const prof = body => fetchProfile("linkedin", "t", fakeFetch([[LI_ME, [200, body]]]));
  for (const body of [{}, { id: "  " }, { id: "a".repeat(129) }, { id: null }, { id: {} }]) {
    await assert.rejects(prof(body), e => e instanceof ProviderError && e.code === "no_id", JSON.stringify(body));
  }
  assert.equal((await prof({ id: 123 })).external_id, "123");
  assert.equal((await prof({ id: "a".repeat(128) })).external_id, "a".repeat(128));
});

// ---- Meta geri çağrıları (metaCallback) ----
const { metaCallback } = await import("./oauth.js");
// Meta'nın signed_request'i: yük parçasının app secret'la HMAC-SHA256'sı + "." + yük (base64url, dolgusuz)
const signed = (payload, secret = IG_ENV.INSTAGRAM_CLIENT_SECRET, raw = JSON.stringify(payload)) => {
  const p = Buffer.from(raw).toString("base64url");
  return `${createHmac("sha256", secret).update(p).digest("base64url")}.${p}`;
};
const meta = async (env, path, sr, method = "POST") => {
  const init = method === "POST" ? { method, body: new URLSearchParams(sr === undefined ? {} : { signed_request: sr }) } : { method };
  const req = new Request(`https://forms.test${path}`, init);
  const res = await metaCallback(req, new URL(req.url), env);
  const type = res.headers.get("content-type") || "", text = await res.text();
  return { status: res.status, type, text, body: /json/.test(type) ? JSON.parse(text) : null };
};
const IG_ME_SCOPED = [`${IGV}/me?`, [200, { user_id: "1784", id: "7701", username: "inf_ig", followers_count: 5400 }]];
const SR = { algorithm: "HMAC-SHA256", issued_at: 1761400000, expires: 0 };
const igRow = (db, userId) => ({ ...db.prepare("SELECT status, handle, external_id, scoped_id FROM social_accounts WHERE user_id = ? AND platform = 'instagram'").get(userId) });
const tokensOf = (db, userId) => db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens WHERE user_id = ?").get(userId).n;
const metaLogs = logs => logs.mock.calls.map(c => c.arguments).filter(a => a[0] === "meta");

test("Meta veri silme: bağ koparılır, token, ölçüm ve aktarılan gönderiler silinir, görünen ad boşalır; başkasınınkine dokunulmaz", async t => {
  const logs = t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  assert.equal((await call("POST", "/app/posts/manual", { token: a.token, body: ELLE })).status, 200);
  // b'nin kendi hesabından aktarılmış bir gönderisi
  await seed(db, env, b.id, "instagram", "1785");
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 days') WHERE user_id = ?").run(b.id);
  db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id) VALUES (?, 'https://www.instagram.com/p/BBB1/', 'instagram', 'photo', '2026-10-20', ?)")
    .run(b.id, igAcc(db, b.id));

  const ticket = await land(env, await start(call, a.token));
  net = fakeFetch(igRoutes([IG_ME_SCOPED]));
  assert.equal((await finish(call, a.token, ticket)).status, 200);
  assert.deepEqual(igRow(db, a.id), { status: "connected", handle: "inf_ig", external_id: "1784", scoped_id: "7701" });
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH, IG_ME_SCOPED]))), { ...ZERO, synced: 1 });
  assert.ok(imported(db).filter(p => p.account_id === igAcc(db, a.id)).length > 0);
  assert.ok(count(db, "metric_snapshots") > 0);

  net = fakeFetch([]);
  const del = await meta(env, "/oauth/instagram/delete", signed({ ...SR, user_id: "1784" }));
  assert.equal(del.status, 200, del.text);
  assert.match(del.type, /^application\/json/);
  const code = del.body.confirmation_code;
  assert.match(code, /^[A-Za-z0-9_-]{16}$/);
  assert.deepEqual(del.body, { url: `https://forms.test/oauth/instagram/delete?code=${code}`, confirmation_code: code });
  assert.deepEqual(igRow(db, a.id), { status: "revoked", handle: null, external_id: null, scoped_id: null });
  assert.equal(tokensOf(db, a.id), 0);
  assert.equal(count(db, "metric_snapshots"), 0);
  assert.deepEqual(db.prepare("SELECT url, account_id FROM posts WHERE user_id = ?").all(a.id).map(r => ({ ...r })), [{ url: ELLE.url, account_id: null }]);
  assert.equal(snapsOf(db, ELLE.url).length, 1);
  assert.deepEqual(igRow(db, b.id), { status: "connected", handle: "eski", external_id: "1785", scoped_id: null });
  assert.equal(tokensOf(db, b.id), 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ?").get(b.id).n, 1);
  assert.equal(net.calls.length, 0);

  // Durum sayfası kodu yazar
  const st = await meta(env, `/oauth/instagram/delete?code=${code}`, undefined, "GET");
  assert.equal(st.status, 200);
  assert.match(st.type, /^text\/plain/);
  assert.ok(st.text.includes(code), st.text);
  assert.ok(st.text.includes("Corner Group") && st.text.includes("Social Media Corner") && st.text.includes("chatbot"), st.text);
  // OAUTH_REDIRECT_BASE varsa durum bağlantısı onunla kurulur, sondaki / kırpılır
  const viaBase = await meta({ ...env, OAUTH_REDIRECT_BASE: "https://api.brandcorner.test/" }, "/oauth/instagram/delete", signed({ ...SR, user_id: "1784" }));
  assert.equal(viaBase.body.url, `https://api.brandcorner.test/oauth/instagram/delete?code=${viaBase.body.confirmation_code}`);
  assert.notEqual(viaBase.body.confirmation_code, code);
  assert.deepEqual(metaLogs(logs), [["meta", "delete", 1], ["meta", "delete", 0]]);
});

test("Meta deauthorize: uygulamaya özel kimlikle de eşleşir, bağı koparır, görünen ad kalır; bilinmeyen kimlik aynı yanıtı alır", async t => {
  const logs = t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  const connect = async () => {
    const ticket = await land(env, await start(call, a.token));
    net = fakeFetch(igRoutes([IG_ME_SCOPED]));
    assert.equal((await finish(call, a.token, ticket)).status, 200);
    net = fakeFetch([]);
  };
  await connect();
  const before = igRow(db, a.id);

  const unknown = await meta(env, "/oauth/instagram/deauthorize", signed({ ...SR, user_id: "5555" }));
  assert.deepEqual([unknown.status, unknown.body], [200, { ok: true }]);
  const unknownDel = await meta(env, "/oauth/instagram/delete", signed({ ...SR, user_id: "5555" }));
  assert.equal(unknownDel.status, 200);
  assert.deepEqual(Object.keys(unknownDel.body).sort(), ["confirmation_code", "url"]);
  assert.deepEqual(igRow(db, a.id), before);
  assert.equal(tokensOf(db, a.id), 1);

  const r = await meta(env, "/oauth/instagram/deauthorize", signed({ ...SR, user_id: "7701" }));
  assert.deepEqual([r.status, r.body], [200, { ok: true }]);
  assert.match(r.type, /^application\/json/);
  assert.deepEqual(igRow(db, a.id), { status: "revoked", handle: "inf_ig", external_id: null, scoped_id: null });
  assert.equal(tokensOf(db, a.id), 0);
  // Aynı istek yeniden gelirse eşleşen bağ yoktur
  assert.equal((await meta(env, "/oauth/instagram/deauthorize", signed({ ...SR, user_id: "7701" }))).status, 200);
  assert.deepEqual(metaLogs(logs), [["meta", "deauthorize", 0], ["meta", "delete", 0], ["meta", "deauthorize", 1], ["meta", "deauthorize", 0]]);
  // Kullanıcı yeniden bağlanabilir
  await connect();
  assert.deepEqual(igRow(db, a.id), { status: "connected", handle: "inf_ig", external_id: "1784", scoped_id: "7701" });
  assert.equal(net.calls.length, 0);
});

test("Meta geri çağrıları: imzası, algoritması ya da user_id'si geçersiz istek 400; yöntem, yol, gövde boyu ve yapılandırma denetlenir", async t => {
  const logs = t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const ok = { ...SR, user_id: "1784" }, good = signed(ok);
  const [sig, payload] = good.split(".");
  const b64 = s => Buffer.from(s).toString("base64url");
  const bad = [
    ["yanlış secret", signed(ok, "baska-secret")],
    ["değiştirilmiş yük", `${sig}.${b64(JSON.stringify({ ...ok, user_id: "1785" }))}`],
    ["HMAC-SHA1", signed({ ...ok, algorithm: "HMAC-SHA1" })],
    ["algorithm yok", signed({ issued_at: 1, user_id: "1784" })],
    ["üç parça", `${good}.x`],
    ["tek parça", payload],
    ["imza boş", `.${payload}`],
    ["boş", ""],
    ["bozuk JSON", signed(null, undefined, "{bozuk")],
    ["dizi", signed(null, undefined, "[1]")],
    ["null", signed(null)],
    ["harf içeren user_id", signed({ ...ok, user_id: "17a84" })],
    ["boş user_id", signed({ ...ok, user_id: "" })],
    ["33 haneli user_id", signed({ ...ok, user_id: "1".repeat(33) })],
    ["user_id yok", signed(SR)],
    ["negatif sayı", signed(null, undefined, '{"algorithm":"HMAC-SHA256","user_id":-1784}')],
    ["kesirli sayı", signed(null, undefined, '{"algorithm":"HMAC-SHA256","user_id":1784.5}')],
    ["base64url dışı imza", `${sig.slice(0, -1)}!.${payload}`],
  ];
  for (const [name, sr] of bad) {
    for (const kind of ["deauthorize", "delete"]) {
      const r = await meta(env, `/oauth/instagram/${kind}`, sr);
      assert.deepEqual([r.status, r.text], [400, "Geçersiz istek"], `${name} ${kind}`);
    }
  }
  assert.equal((await meta(env, "/oauth/instagram/deauthorize", undefined)).status, 400);
  // 8 KB'tan büyük gövde imza doğru olsa da ayrıştırılmaz
  const big = new Request("https://forms.test/oauth/instagram/delete", { method: "POST", body: new URLSearchParams({ signed_request: good, pad: "x".repeat(8192) }) });
  assert.equal((await metaCallback(big, new URL(big.url), env)).status, 400);
  // Yöntem ve yol
  assert.equal((await meta(env, "/oauth/instagram/deauthorize", undefined, "GET")).status, 405);
  assert.equal((await meta(env, "/oauth/instagram/delete", undefined, "PUT")).status, 405);
  assert.equal((await meta(env, "/oauth/instagram/deauthorize/x", good)).status, 404);
  assert.equal((await meta(env, "/oauth/tiktok/delete", good)).status, 404);
  // Durum sayfası yalnız geçerli biçimdeki kodu yazar
  for (const q of ["?code=abc", "", `?code=${"A".repeat(17)}`, `?code=${"A".repeat(15)}!`]) {
    const r = await meta(env, `/oauth/instagram/delete${q}`, undefined, "GET");
    assert.deepEqual([r.status, r.text], [400, "Geçersiz silme kodu.\n\nInvalid deletion code."], q);
  }
  // Secret yoksa 503
  const nc = await meta({ ...env, INSTAGRAM_CLIENT_SECRET: "" }, "/oauth/instagram/delete", good);
  assert.deepEqual([nc.status, nc.text], [503, NOT_CONFIGURED]);
  assert.deepEqual(igRow(db, a.id), { status: "connected", handle: "eski", external_id: "1784", scoped_id: null });
  assert.equal(tokensOf(db, a.id), 1);
  assert.equal(logs.mock.calls.length, 0);
  // Algoritma adı büyük-küçük harf duyarsız; sayı olarak gelen user_id de okunur
  const lower = await meta(env, "/oauth/instagram/deauthorize", signed(null, undefined, '{"algorithm":"hmac-sha256","issued_at":1,"user_id":1784}'));
  assert.deepEqual([lower.status, lower.body], [200, { ok: true }]);
  assert.deepEqual(igRow(db, a.id), { status: "revoked", handle: "eski", external_id: null, scoped_id: null });
});

test("Meta geri çağrısı: 2^53'ten büyük sayı user_id yuvarlanmadan eşleşir", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "17841400000000077");
  const raw = '{"algorithm":"HMAC-SHA256","issued_at":1,"user_id":17841400000000077}';
  assert.notEqual(String(JSON.parse(raw).user_id), "17841400000000077");
  const r = await meta(env, "/oauth/instagram/delete", signed(null, undefined, raw));
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(igRow(db, a.id), { status: "revoked", handle: null, external_id: null, scoped_id: null });
});

test("Instagram uygulamaya özel kimliği: senkron doldurur, gelmezse eskisi kalır, bağ koparılınca boşalır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const sync = async (extra = []) => {
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
    assert.deepEqual(await syncDue(env, fakeFetch(igRoutes([IG_REFRESH, ...extra]))), { ...ZERO, synced: 1 });
  };
  assert.equal(igRow(db, a.id).scoped_id, null);
  await sync([IG_ME_SCOPED]);
  assert.deepEqual(igRow(db, a.id), { status: "connected", handle: "inf_ig", external_id: "1784", scoped_id: "7701" });
  await sync();
  assert.equal(igRow(db, a.id).scoped_id, "7701");
  await disconnectOAuth(env, a.id, "instagram", fakeFetch([]));
  assert.deepEqual(igRow(db, a.id), { status: "revoked", handle: "inf_ig", external_id: null, scoped_id: null });
});

test("fetchProfile: Instagram'da /me id'si istenir ve scoped_id olarak döner; boşsa null, gelmezse anahtar yok", async () => {
  const prof = me => fetchProfile("instagram", "t", fakeFetch(igRoutes([[`${IGV}/me?`, [200, me]]])));
  assert.deepEqual(await prof({ user_id: "1784", id: "7701", username: "inf_ig", followers_count: 5400 }),
    { external_id: "1784", scoped_id: "7701", handle: "inf_ig", followers: 5400 });
  assert.equal((await prof({ user_id: "1784", id: "", username: "inf_ig" })).scoped_id, null);
  assert.equal((await prof({ user_id: "1784", id: 7701, username: "inf_ig" })).scoped_id, "7701");
  assert.equal("scoped_id" in await prof({ user_id: "1784", username: "inf_ig" }), false);
  const f = fakeFetch(igRoutes([IG_ME_SCOPED]));
  await fetchProfile("instagram", "t", f);
  const me = f.calls.find(c => c.url.startsWith(`${IGV}/me?`));
  assert.deepEqual(new URL(me.url).searchParams.get("fields").split(","), ["user_id", "id", "username", "followers_count"]);
});

// ---- Gönderi başına kitle (audience) ----
test("kitle: YouTube'da alınamayan rapor yalnız kendi anahtarını eksik bırakır (video kaynak/cihaz, üst videolar, aboneler, kanal kaynakları); aboneler raporu 200 satırı doldurursa listede olmayana sub_views yazılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const run = route => fetchMetrics("youtube", "yt-token", fakeFetch(ytRoutes([route])));
  const aud = m => m.posts.map(p => p.audience);
  const noTraffic = ytAud();
  delete noTraffic[0].sources.traffic;
  assert.deepEqual(aud(await run(ytAudience(200, { fail: ["insightTrafficSourceType video==a"] }))), noTraffic);
  const { sources, ...noSrc } = ytAud()[0];
  assert.deepEqual(aud(await run(ytAudience(200, { fail: ["insightTrafficSourceType video==a", "deviceType video==a"] }))), [noSrc, ytAud()[1]]);
  // Üst videolar alınamazsa izlenme özeti yok, kaynak ve kırılım yine sorulur
  const top = await run(ytAudience(200, { fail: ["video"] }));
  assert.deepEqual([top.audience, aud(top)], [{ viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) }, [
    { unlisted: false, sources: ytSrc("2026-10-18"), viewers: YT_VIEWERS, demo: { at: ymd(0), ok: true, views: null } },
    { unlisted: true, sources: ytSrc("2026-10-21") }]]);
  const noSubs = ytAud();
  for (const p of noSubs) delete p.watch.sub_views;
  assert.deepEqual(aud(await run(ytAudience(200, { fail: ["video subscribedStatus==SUBSCRIBED"] }))), noSubs);
  const ch = await run(ytAudience(200, { fail: ["insightTrafficSourceType", "deviceType"] }));
  assert.deepEqual([ch.audience, aud(ch)], [{ viewers: YT_VIEWERS }, ytAud()]);
  const full = await run([YTA, u => {
    const q = new URL(u).searchParams;
    return q.get("dimensions") === "video" && q.get("filters")
      ? [200, { columnHeaders: YT_SUBS.columnHeaders, rows: [["a", 300], ...span(0, 199, i => [`z${i}`, 1])] }] : ytAudience()[1](u);
  }]);
  const part = ytAud();
  delete part[1].watch.sub_views;
  assert.deepEqual(aud(full), part);
});

test("metrikler: Instagram insights reddi türler arasında en çok 4 kez alt basamakla tekrarlanır; hikâyeye sorulmaz; yorumu kapalı gönderinin 0 yorumu ölçülmemiş, açık ve sayısı gelmeyeninki insights'tan", async t => {
  t.mock.method(console, "log", () => {});
  const IG_V = { views: 100, reach: 50, comments: 7, saved: 3, total_interactions: 20, follows: 1, profile_visits: 2,
    ig_reels_avg_watch_time: 1500, ig_reels_video_view_total_time: 90000 };
  const run = async (media, fail) => {
    const ins = u => {
      const id = new URL(u).pathname.split("/")[2], metric = new URL(u).searchParams.get("metric");
      return fail.includes(id) && metric !== "views,reach" ? [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }]
        : [200, { data: metric.split(",").filter(k => k in IG_V).map(name => ({ name, total_value: { value: IG_V[name] } })) }];
    };
    const f = fakeFetch(igRoutes([[`${IGV}/me/media?`, [200, { data: media }]], [`${IGV}/f`, ins], [`${IGV}/r`, ins]]));
    const m = await fetchMetrics("instagram", "ig-token", f);
    const calls = f.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`))
      .map(c => `${new URL(c.url).pathname.split("/")[2]} ${new URL(c.url).searchParams.get("metric")}`).sort();
    return { calls, posts: m.posts };
  };
  const at = ymd(0), ts = "2026-10-20T10:00:00+0000", short = { at, views: 100, reach: 50 };
  const feed = (id, x) => ({ id, like_count: 10, timestamp: ts, permalink: `https://www.instagram.com/p/${id.toUpperCase()}/`, media_type: "IMAGE", media_product_type: "FEED", ...x });
  const reel = id => ({ id, like_count: 10, comments_count: 1, timestamp: ts, permalink: `https://www.instagram.com/reel/${id.toUpperCase()}/`, media_type: "VIDEO", media_product_type: "REELS" });
  const one = await run([feed("f0", { is_comment_enabled: true }), feed("f1", { is_comment_enabled: false, comments_count: 0 }), feed("f2", { comments_count: 1 }),
    feed("f3", { is_comment_enabled: true, comments_count: 2 }), reel("r0"), { id: "s1", like_count: 10, timestamp: ts, media_type: "IMAGE", media_product_type: "STORY" }], ["f1", "f2", "f3"]);
  // Reddeden üç gönderi temel listeyle tekrar sorulur (3 tekrar), kalan tek tekrarla biri kısa listeye iner
  assert.deepEqual(one.calls.filter(c => !c.endsWith(" views,reach")),
    [`f0 ${IG_FEED_X}`, ...["f1", "f2", "f3"].flatMap(id => [`${id} ${IG_FEED}`, `${id} ${IG_FEED_X}`]), `r0 ${IG_REELS_X}`]);
  const retried = one.calls.filter(c => c.endsWith(" views,reach"));
  assert.equal(retried.length, 1);
  assert.ok(retried.every(c => /^f[123] /.test(c)), retried.join());
  const post = id => one.posts.find(p => p.url.includes(`/${id.toUpperCase()}/`));
  assert.equal(one.posts.length, 5);
  assert.deepEqual([post("f0").comments, post("f0").audience],
    [7, { comments_off: false, mid: "f0", ig: { at, reach: 50, views: 100, saved: 3, interactions: 20, follows: 1, profile_visits: 2 } }]);
  assert.deepEqual([post("f1").comments, post("f1").audience.comments_off], [null, true]);
  assert.equal("comments_off" in post("f2").audience, false);
  assert.deepEqual([post("f3").comments, post("f3").audience.comments_off], [2, false]);
  assert.deepEqual(["f1", "f2", "f3"].map(id => post(id).audience.ig).filter(Boolean), [short]);
  assert.deepEqual(post("r0").audience, { mid: "r0", ig: { at, reach: 50, views: 100, saved: 3, interactions: 20, avg_watch_ms: 1500, watch_ms: 90000 } });
  // İlk reel iki basamakta da reddedilirse kalanlar doğrudan kısa listeyle sorulur
  const reels = await run(["r0", "r1", "r2"].map(reel), ["r0", "r1", "r2"]);
  assert.deepEqual(reels.calls, [`r0 ${IG_REELS}`, `r0 ${IG_REELS_X}`, "r0 views,reach", "r1 views,reach", "r2 views,reach"]);
  assert.deepEqual(reels.posts.map(p => p.audience.ig), [short, short, short]);
});

test("metrikler: Instagram gönderiye reposts, reele reposts ve reels_skip_rate de sorar (aynı istek), hikâyeye sormaz; reposts tam sayı, geçme oranı (skip_pct) 0–100 ve tek ondalık", async t => {
  t.mock.method(console, "log", () => {});
  const V = { f0: { reposts: 4, reels_skip_rate: 41.37 }, r0: { reposts: 12, reels_skip_rate: 41.37 }, r1: { reposts: 2.5, reels_skip_rate: 0 },
    r2: { reposts: 0, reels_skip_rate: 100 }, r3: { reels_skip_rate: 100.5 }, r4: { reels_skip_rate: -1 }, r5: { reels_skip_rate: "abc" }, r6: { reels_skip_rate: null } };
  const ins = u => {
    const id = new URL(u).pathname.split("/")[2], v = { views: 100, reach: 50, ...V[id] };
    return [200, { data: new URL(u).searchParams.get("metric").split(",").filter(k => k in v).map(name => ({ name, total_value: { value: v[name] } })) }];
  };
  const ts = "2026-10-20T10:00:00+0000", reels = ["r0", "r1", "r2", "r3", "r4", "r5", "r6"];
  const media = [{ id: "f0", like_count: 10, timestamp: ts, permalink: "https://www.instagram.com/p/F0/", media_type: "IMAGE", media_product_type: "FEED" },
    ...reels.map(id => ({ id, like_count: 10, timestamp: ts, permalink: `https://www.instagram.com/reel/${id.toUpperCase()}/`, media_type: "VIDEO", media_product_type: "REELS" })),
    { id: "s1", like_count: 10, timestamp: ts, media_type: "IMAGE", media_product_type: "STORY" }];
  const f = fakeFetch(igRoutes([[`${IGV}/me/media?`, [200, { data: media }]], [`${IGV}/f`, ins], [`${IGV}/r`, ins], [`${IGV}/s`, ins]]));
  const m = await fetchMetrics("instagram", "ig-token", f);
  assert.deepEqual(f.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`))
    .map(c => `${new URL(c.url).pathname.split("/")[2]} ${new URL(c.url).searchParams.get("metric")}`).sort(),
  [`f0 ${IG_FEED_X}`, ...reels.map(id => `${id} ${IG_REELS_X}`)]);
  const base = { at: ymd(0), views: 100, reach: 50 };
  assert.deepEqual(Object.fromEntries(m.posts.map(p => [p.audience.mid, p.audience.ig])), {
    f0: { ...base, reposts: 4 }, r0: { ...base, reposts: 12, skip_pct: 41.4 }, r1: { ...base, skip_pct: 0 }, r2: { ...base, reposts: 0, skip_pct: 100 },
    r3: base, r4: base, r5: base, r6: base,
  });
});

test("metrikler: Instagram yeni ölçümleri reddederse (400) tür temel listeye, o da reddedilirse kısa listeye iner; sonraki gönderi indiği basamaktan başlar; en çok 4 tekrar; 400 dışı hata tekrarsız {}", async t => {
  t.mock.method(console, "log", () => {});
  const V = { views: 100, reach: 50, saved: 3, total_interactions: 20, follows: 1, profile_visits: 2,
    ig_reels_avg_watch_time: 1500, ig_reels_video_view_total_time: 90000, reposts: 5, reels_skip_rate: 30 };
  const run = async (ids, res) => {
    const ins = u => {
      const id = new URL(u).pathname.split("/")[2], metric = new URL(u).searchParams.get("metric");
      return res(id, metric) ?? [200, { data: metric.split(",").filter(k => k in V).map(name => ({ name, total_value: { value: V[name] } })) }];
    };
    const ts = "2026-10-20T10:00:00+0000", r = id => id[0] === "r";
    const media = ids.map(id => ({ id, like_count: 10, timestamp: ts, permalink: `https://www.instagram.com/${r(id) ? "reel" : "p"}/${id.toUpperCase()}/`,
      media_type: r(id) ? "VIDEO" : "IMAGE", media_product_type: r(id) ? "REELS" : "FEED" }));
    const f = fakeFetch(igRoutes([[`${IGV}/me/media?`, [200, { data: media }]], [`${IGV}/f`, ins], [`${IGV}/r`, ins]]));
    const m = await fetchMetrics("instagram", "ig-token", f);
    const calls = f.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`))
      .map(c => `${new URL(c.url).pathname.split("/")[2]} ${new URL(c.url).searchParams.get("metric")}`).sort();
    return { calls, ig: Object.fromEntries(m.posts.map(p => [p.audience.mid, p.audience.ig ?? null])) };
  };
  const E400 = [400, { error: { message: "unsupported", type: "OAuthException", code: 100 } }];
  const short = { at: ymd(0), views: 100, reach: 50 };
  const feed = { ...short, saved: 3, interactions: 20, follows: 1, profile_visits: 2 }, reel = { ...short, saved: 3, interactions: 20, avg_watch_ms: 1500, watch_ms: 90000 };
  // Yeni ölçümler reddedilir: türün ilk gönderisi temel listeyle bir kez daha, kalanlar doğrudan onunla; yeni anahtar yok
  const a = await run(["f0", "f1", "f2", "r0", "r1"], (id, metric) => metric.includes("reposts") ? E400 : null);
  assert.deepEqual(a.calls, [`f0 ${IG_FEED}`, `f0 ${IG_FEED_X}`, `f1 ${IG_FEED}`, `f2 ${IG_FEED}`, `r0 ${IG_REELS}`, `r0 ${IG_REELS_X}`, `r1 ${IG_REELS}`]);
  assert.deepEqual(a.ig, { f0: feed, f1: feed, f2: feed, r0: reel, r1: reel });
  // Bugünkü liste de reddedilir: ilk gönderiler kısa listeye iner (türde 2'şer, toplam 4 tekrar), kalanlar doğrudan kısa
  const b = await run(["f0", "f1", "r0", "r1"], (id, metric) => metric === "views,reach" ? null : E400);
  assert.deepEqual(b.calls, [`f0 ${IG_FEED}`, `f0 ${IG_FEED_X}`, "f0 views,reach", "f1 views,reach",
    `r0 ${IG_REELS}`, `r0 ${IG_REELS_X}`, "r0 views,reach", "r1 views,reach"]);
  assert.deepEqual(b.ig, { f0: short, f1: short, r0: short, r1: short });
  // Bütçe biter: ilk gönderi alınır; birlikte reddeden beş gönderiye ancak 4 tekrar düşer, alınamayan gönderi {}
  const c = await run(["f0", "f1", "f2", "f3", "f4", "f5"], id => id === "f0" ? null : E400);
  assert.equal(c.calls.filter(x => x.endsWith(IG_FEED_X)).length, 6);
  assert.equal(c.calls.length, 6 + 4);
  assert.deepEqual(c.ig, { f0: { ...feed, reposts: 5 }, f1: null, f2: null, f3: null, f4: null, f5: null });
  // 400 dışı hata (500, 403): tekrar yok, gönderi {}, tür basamağı inmez
  const d = await run(["f0", "f1", "f2", "r0"], id => ({ f0: [500, { error: { message: "x", code: 1 } }], f1: [403, { error: { message: "x", code: 10 } }] })[id] ?? null);
  assert.deepEqual(d.calls, [`f0 ${IG_FEED_X}`, `f1 ${IG_FEED_X}`, `f2 ${IG_FEED_X}`, `r0 ${IG_REELS_X}`]);
  assert.deepEqual(d.ig, { f0: null, f1: null, f2: { ...feed, reposts: 5 }, r0: { ...reel, reposts: 5, skip_pct: 30 } });
});

test("syncDue: gönderi kitlesi anahtar anahtar birleşir — gelen watch/sources/viewers/demo eskisinin yerine geçer, bilinmeyen anahtar kalır, bozuk kayıt yenisiyle değişir; aynı kitle satırı güncellemez", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  const sync = async () => {
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
    assert.deepEqual(await syncDue(env, fakeFetch(ytRoutes([ytAudience()]))), { ...ZERO, synced: 1 });
  };
  const posts = () => db.prepare("SELECT audience FROM posts ORDER BY date").all().map(r => JSON.parse(r.audience));
  const set = (url, s) => db.prepare("UPDATE posts SET audience = ? WHERE url = ?").run(s, url);
  await sync();
  const [wa, wb] = posts();
  assert.deepEqual([wa, wb], ytAud());
  set(YT_POSTS[0].url, JSON.stringify({ ...wa, watch: { ...wa.watch, extra: 9 }, viewers: { ...YT_VIEWERS, zz: 1 }, x: 1 }));
  set(YT_POSTS[1].url, "{bozuk");
  await sync();
  assert.deepEqual(posts(), [{ ...wa, x: 1 }, wb]);
  db.exec("CREATE TABLE upd (n INTEGER); INSERT INTO upd VALUES (0); CREATE TRIGGER posts_upd AFTER UPDATE ON posts BEGIN UPDATE upd SET n = n + 1; END;");
  await sync();
  assert.equal(db.prepare("SELECT n FROM upd").get().n, 0);
  assert.deepEqual(posts(), [{ ...wa, x: 1 }, wb]);
});

test("postAudSkip: hikâye, elle girilen ve TikTok desteklenmez; YouTube'da 3 günden yeni video too_new; dünden beri ölçülmüşse fresh", () => {
  const yt = { platform: "youtube", account_id: 1, type: "video", date: ymd(10) }, ig = { ...yt, platform: "instagram", type: "photo" };
  const w = at => ({ at });
  assert.equal(postAudSkip({ ...yt, platform: "tiktok" }, null), "unsupported");
  assert.equal(postAudSkip({ ...yt, account_id: null }, null), "unsupported");
  assert.equal(postAudSkip({ ...ig, type: "story" }, null), "unsupported");
  assert.equal(postAudSkip({ ...yt, date: ymd(2) }, null), "too_new");
  assert.equal(postAudSkip({ ...yt, date: ymd(3) }, null), null);
  assert.equal(postAudSkip(yt, { watch: w(ymd(1)), sources: w(ymd(1)) }), "fresh");
  assert.equal(postAudSkip(yt, { watch: w(ymd(1)), sources: w(ymd(2)) }), null);
  assert.equal(postAudSkip(yt, { watch: w(ymd(0)) }), null);
  assert.equal(postAudSkip(ig, { comments_off: false, ig: w(ymd(1)) }), "fresh");
  assert.equal(postAudSkip(ig, { ig: w(ymd(0)) }), null);
  assert.equal(postAudSkip(ig, { comments_off: true, ig: w(ymd(2)) }), null);
  assert.equal(postAudSkip(ig, null), null);
});

test("fetchPostAudience: yalnız YouTube ve Instagram; bağlı LinkedIn ve TikTok gönderisinde de no_api, sağlayıcı çağrısı ve kira yok", async () => {
  const { db, env, join } = await setup({ ...TT_ENV, ...LI_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("brand", "marka@x.co");
  for (const [p, ext] of [["linkedin", "li-id-1"], ["tiktok", "tt-1"]]) {
    await seed(db, env, a.id, p, ext);
    const acc = db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(a.id, p).id;
    const post = { id: 1, platform: p, account_id: acc, type: "video", date: "2026-10-01", url: "https://example.com/p/1", audience: null };
    const f = fakeFetch([...ttRoutes(), ...liRoutes()]);
    await assert.rejects(fetchPostAudience(env, a.id, post, f), coded("no_api"));
    assert.deepEqual([f.calls.length, db.prepare("SELECT next_sync_at FROM social_accounts WHERE id = ?").get(acc).next_sync_at], [0, null]);
  }
});

test("ytRetention: gönderi kitlesinde 29 günden eski izlenme özeti, kaynak ve kırılım (demo kaydı olmayan kırılım da) silinir, kanal ölçümünün eski kaynakları da; Instagram, bozuk ve boş kitle kalır; 5 ifade", async () => {
  const { db, env, join } = await setup({ OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC-a");
  await seed(db, env, a.id, "instagram", "ig-a");
  const acc = p => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(a.id, p).id;
  const yt = acc("youtube"), ig = acc("instagram");
  const old = ymd(30), fresh = ymd(0), w = at => ({ at }), demo = at => ({ at, ok: true });
  const add = (url, p, account, aud) => db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id, audience) VALUES (?, ?, ?, 'video', '2026-10-01', ?, ?)")
    .run(a.id, url, p, account, aud === null || typeof aud === "string" ? aud : JSON.stringify(aud));
  // [kayıtlı, beklenen]
  const rows = [
    [{ unlisted: false, watch: w(old), sources: w(old), viewers: YT_VIEWERS, demo: demo(old), x: 1 }, { unlisted: false, x: 1 }],
    [{ watch: w(fresh), sources: w(old), viewers: YT_VIEWERS, demo: demo(fresh) }, { watch: w(fresh), viewers: YT_VIEWERS, demo: demo(fresh) }],
    [{ watch: w(fresh), viewers: YT_VIEWERS }, { watch: w(fresh) }],
    [{ watch: w(fresh), sources: w(fresh), viewers: YT_VIEWERS, demo: demo(fresh) }],
  ];
  rows.forEach(([aud], i) => add(`https://www.youtube.com/watch?v=p${i}`, "youtube", yt, aud));
  const igAud = { watch: w(old), sources: w(old), ig: w(old) };
  add("https://www.instagram.com/p/OLD/", "instagram", ig, igAud);
  add("https://www.youtube.com/watch?v=bad", "youtube", yt, "{bozuk");
  add("https://www.youtube.com/watch?v=none", "youtube", yt, null);
  const snap = (account, ago, aud) => db.prepare("INSERT INTO metric_snapshots (account_id, taken_at, followers, audience) VALUES (?, datetime('now', ?), 1, ?)")
    .run(account, ago, JSON.stringify(aud));
  snap(yt, "-40 days", { viewers: YT_VIEWERS, sources: ytSrc(ymd(131)) });
  snap(yt, "-1 days", { viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) });
  snap(ig, "-40 days", { sources: 1 });
  const read = sql => db.prepare(sql).all().map(r => { try { return JSON.parse(r.audience); } catch { return r.audience; } });
  const want = [[...rows.map(([x, y = x]) => y), igAud, "{bozuk", null],
    [{ viewers: YT_VIEWERS }, { viewers: YT_VIEWERS, sources: ytSrc(ymd(91)) }, { sources: 1 }]];
  const c = counted(env.DB);
  await ytRetention({ ...env, DB: c.DB });
  assert.equal(c.n(), 5);
  assert.deepEqual([read("SELECT audience FROM posts ORDER BY id"), read("SELECT audience FROM metric_snapshots ORDER BY id")], want);
  // İkinci çalıştırma bir şey değiştirmez
  await ytRetention(env);
  assert.deepEqual([read("SELECT audience FROM posts ORDER BY id"), read("SELECT audience FROM metric_snapshots ORDER BY id")], want);
});

test("POST /app/posts/:id/audience: gönderinin kitlesini sağlayıcıdan tazeleyip birleştirir; desteklenmeyen, yeni ve taze gönderide çağrı ve sayaç yok; saatte 40; alınamazsa kayıtlı kitle ve neden döner, kira geri verilir", async t => {
  t.mock.method(console, "log", () => {});
  let f = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...x) => f(...x));
  const { db, env, call, join } = await setup({ ...YT_ENV, ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  await seed(db, env, a.id, "instagram", "1784");
  const acc = p => db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = ?").get(a.id, p).id;
  const yt = acc("youtube");
  const add = (u, url, p, type, date, account, aud) => Number(db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id, audience) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(u, url, p, type, date, account, aud).lastInsertRowid);
  const v = id => `https://www.youtube.com/watch?v=${id}`;
  const freshAud = { watch: { at: ymd(0) }, sources: { at: ymd(0) } };
  const ya = add(a.id, v("a"), "youtube", "video", "2026-10-19", yt, '{"unlisted":false,"x":1}');
  const yb = add(a.id, v("b"), "youtube", "video", "2026-10-22", yt, null);
  const yNew = add(a.id, v("c"), "youtube", "video", ymd(1), yt, null);
  const manual = add(a.id, v("d"), "youtube", "video", "2026-10-01", null, null);
  const fresh = add(a.id, v("e"), "youtube", "video", "2026-10-10", yt, JSON.stringify(freshAud));
  const other = add(b.id, v("a"), "youtube", "video", "2026-10-19", null, null);
  const ig = add(a.id, IG_MEDIA[0].permalink, "instagram", "photo", "2026-10-20", acc("instagram"), null);
  const aud = (id, token = a.token) => call("POST", `/app/posts/${id}/audience`, { token, body: {} });
  const ok = r => { assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
  const stored = id => JSON.parse(db.prepare("SELECT audience FROM posts WHERE id = ?").get(id).audience);
  const setAud = (id, s) => db.prepare("UPDATE posts SET audience = ? WHERE id = ?").run(s, id);
  const lease = () => db.prepare("SELECT next_sync_at FROM social_accounts WHERE id = ?").get(yt).next_sync_at;
  const yta = () => f.calls.filter(c => c.url.startsWith(YTA)).length;
  const videos = () => f.calls.filter(c => c.url.startsWith(`${YT}/videos?`)).length;
  const tries = () => db.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE kind = 'post_aud'").get().n;
  // Bulunamayan, başkasının ve 0; desteklenmeyen, yeni ve taze gönderi: sağlayıcı çağrısı ve sayaç yok
  for (const id of [999, other, 0]) assert.deepEqual(fail(await aud(id)), [404, "not_found"]);
  assert.deepEqual(ok(await aud(manual)), { ok: true, audience: null, fetched: false, reason: "unsupported" });
  assert.deepEqual(ok(await aud(yNew)), { ok: true, audience: null, fetched: false, reason: "too_new" });
  assert.deepEqual(ok(await aud(fresh)), { ok: true, audience: freshAud, fetched: false, reason: "fresh" });
  assert.deepEqual([f.calls.length, tries()], [0, 0]);
  // Saatte POST_AUD_RATE istek
  for (let i = 0; i < 40; i++) db.prepare("INSERT INTO auth_attempts (ip, email, kind, ok) VALUES ('10.0.0.9', 'a@x.co', 'post_aud', 1)").run();
  assert.deepEqual(fail(await aud(ya)), [429, "rate"]);
  db.prepare("DELETE FROM auth_attempts WHERE kind = 'post_aud'").run();
  // YouTube: liste dışı bilgisi kayıtlıysa video sorulmaz; izlenme, aboneler, kaynaklar ve kırılım (6 rapor), bilinmeyen anahtar kalır
  f = fakeFetch(ytRoutes([ytAudience()]));
  const wa = { ...ytAud()[0], x: 1 };
  assert.deepEqual(ok(await aud(ya)), { ok: true, audience: wa, fetched: true });
  assert.deepEqual([stored(ya), lease(), yta(), videos(), tries()], [wa, null, 6, 0, 1]);
  assert.deepEqual(ok(await aud(ya)), { ok: true, audience: wa, fetched: false, reason: "fresh" });
  // Bilinmiyorsa önce video sorulur; liste dışı videoya kırılım sorulmaz (4 rapor)
  f = fakeFetch(ytRoutes([ytAudience()]));
  const wb = { unlisted: true, watch: { ...ytAud()[0].watch, from: "2026-10-21" }, sources: ytSrc("2026-10-21") };
  assert.deepEqual(ok(await aud(yb)).audience, wb);
  assert.deepEqual([stored(yb), yta(), videos()], [wb, 4, 1]);
  // Kanalın son ölçümü few: videoya da kırılım sorulmaz
  const few = db.prepare("INSERT INTO metric_snapshots (account_id, audience) VALUES (?, ?)").run(yt, JSON.stringify({ reason: "few" })).lastInsertRowid;
  setAud(ya, '{"unlisted":false}');
  f = fakeFetch(ytRoutes([ytAudience()]));
  assert.deepEqual(ok(await aud(ya)).audience, { unlisted: false, watch: ytAud()[0].watch, sources: ytSrc("2026-10-18") });
  assert.equal(yta(), 4);
  db.prepare("DELETE FROM metric_snapshots WHERE id = ?").run(few);
  // İzlenme özeti alınamazsa kayıtlı kitle ve upstream; kira geri verilir
  setAud(ya, '{"unlisted":false}');
  f = fakeFetch(ytRoutes([ytAudience(200, { fail: ["watch video==a"] })]));
  assert.deepEqual(ok(await aud(ya)), { ok: true, audience: { unlisted: false }, fetched: false, reason: "upstream" });
  assert.deepEqual([stored(ya), lease()], [{ unlisted: false }, null]);
  // Senkron sürüyorsa busy
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+10 minutes') WHERE id = ?").run(yt);
  assert.equal(ok(await aud(ya)).reason, "busy");
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE id = ?").run(yt);
  // Instagram: medya kimliği yoksa liste yürünür, kimlik ve yorum kapalı bilgisi kaydedilir
  const igw = { at: ymd(0), reach: 800, views: 1000 };
  f = fakeFetch(igPostRoutes([IG_REFRESH], [{ ...IG_MEDIA[0], is_comment_enabled: false }]));
  assert.deepEqual(ok(await aud(ig)), { ok: true, audience: { comments_off: true, mid: "m1", ig: igw }, fetched: true });
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/m1?`)).length, 0);
  assert.equal(ok(await aud(ig)).reason, "fresh");
  // Kimlik kayıtlıysa medya doğrudan sorulur, liste yürünmez
  setAud(ig, '{"mid":"m1"}');
  f = fakeFetch(igPostRoutes([IG_REFRESH, [`${IGV}/m1?`, [200, { ...IG_MEDIA[0], is_comment_enabled: true }]]]));
  assert.deepEqual(ok(await aud(ig)).audience, { comments_off: false, mid: "m1", ig: igw });
  assert.equal(lists(f).length, 0);
  // Bağlantısı tutmayan medya: upstream, kayıtlı kitle
  setAud(ig, '{"mid":"m1"}');
  f = fakeFetch(igPostRoutes([IG_REFRESH, [`${IGV}/m1?`, [200, { ...IG_MEDIA[0], permalink: "https://www.instagram.com/p/ZZZ/" }]]]));
  assert.deepEqual(ok(await aud(ig)), { ok: true, audience: { mid: "m1" }, fetched: false, reason: "upstream" });
  // Hesap bağlı değilse not_connected; ölçümler kapalıysa 409, gönderiler kapalıysa 404
  db.prepare("UPDATE social_accounts SET status = 'error' WHERE id = ?").run(yt);
  assert.equal(ok(await aud(ya)).reason, "not_connected");
  env.METRICS_ENABLED = "0";
  assert.deepEqual(fail(await aud(ya)), [409, "disabled"]);
  env.POSTS_ENABLED = "0";
  assert.deepEqual(fail(await aud(ya)), [404, "not_found"]);
});

test("POST /app/posts/:id/audience: Instagram reelinde yeniden paylaşım (reposts) ve geçme oranı (skip_pct) da aynı istekle gelir", async t => {
  t.mock.method(console, "log", () => {});
  let f = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...x) => f(...x));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const acc = db.prepare("SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'instagram'").get(a.id).id;
  const id = Number(db.prepare("INSERT INTO posts (user_id, url, platform, type, date, account_id, audience) VALUES (?, ?, 'instagram', 'reel', '2026-10-21', ?, ?)")
    .run(a.id, IG_MEDIA[1].permalink, acc, '{"mid":"m2"}').lastInsertRowid);
  const v = { views: 3000, reach: 2500, reposts: 12, reels_skip_rate: 41.37 };
  const ins = [`${IGV}/m2/insights?`, u => new URL(u).searchParams.get("metric") === IG_REELS_X
    ? [200, { data: Object.entries(v).map(([name, value]) => ({ name, values: [{ value }] })) }] : [400, { error: { message: "x", type: "OAuthException", code: 100 } }]];
  f = fakeFetch(igPostRoutes([IG_REFRESH, [`${IGV}/m2?`, [200, IG_MEDIA[1]]], ins]));
  const r = await call("POST", `/app/posts/${id}/audience`, { token: a.token, body: {} });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const want = { mid: "m2", ig: { at: ymd(0), reach: 2500, views: 3000, reposts: 12, skip_pct: 41.4 } };
  assert.deepEqual(r.body, { ok: true, audience: want, fetched: true });
  assert.deepEqual(JSON.parse(db.prepare("SELECT audience FROM posts WHERE id = ?").get(id).audience), want);
  assert.equal(f.calls.filter(c => c.url.includes("/insights?") && !c.url.startsWith(`${IGV}/me/`)).length, 1);
});

test("meta_events (0012): her geçerli geri çağrı tür, kod (yalnız delete) ve eşleşen bağ sayısıyla yazılır; Meta kimliği yazılmaz; tablo yoksa yanıt aynı", async t => {
  t.mock.method(console, "log", () => {});
  const errs = t.mock.method(console, "error", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const del = await meta(env, "/oauth/instagram/delete", signed({ ...SR, user_id: "1784" }));
  assert.equal(del.status, 200, del.text);
  const de = await meta(env, "/oauth/instagram/deauthorize", signed({ ...SR, user_id: "5555" }));
  assert.deepEqual([de.status, de.body], [200, { ok: true }]);
  // Geçersiz istek ve durum sayfası yazmaz
  assert.equal((await meta(env, "/oauth/instagram/delete", signed({ ...SR, user_id: "17a84" }))).status, 400);
  assert.equal((await meta(env, `/oauth/instagram/delete?code=${del.body.confirmation_code}`, undefined, "GET")).status, 200);
  const rows = db.prepare("SELECT * FROM meta_events ORDER BY id").all().map(r => ({ ...r }));
  assert.deepEqual(rows.map(r => [r.kind, r.code, r.matched]), [["delete", del.body.confirmation_code, 1], ["deauthorize", null, 0]]);
  assert.deepEqual(Object.keys(rows[0]).sort(), ["at", "code", "id", "kind", "matched"]);
  assert.match(rows[0].at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.ok(!/1784|5555/.test(JSON.stringify(rows)));
  assert.equal(errs.mock.calls.length, 0);
  db.exec("DROP TABLE meta_events");
  const d2 = await meta(env, "/oauth/instagram/delete", signed({ ...SR, user_id: "1784" }));
  assert.deepEqual([d2.status, Object.keys(d2.body).sort()], [200, ["confirmation_code", "url"]]);
  const de2 = await meta(env, "/oauth/instagram/deauthorize", signed({ ...SR, user_id: "1784" }));
  assert.deepEqual([de2.status, de2.body], [200, { ok: true }]);
  assert.deepEqual(errs.mock.calls.map(c => c.arguments[0]), ["meta_events", "meta_events"]);
  assert.match(String(errs.mock.calls[0].arguments[1]), /no such table/);
});

// R1: elle düzeltilen o günün ölçümü (aynı post_id ve snap_at için post_edits satırı) senkronla ezilmez
test("syncDue: yöneticinin düzelttiği günün ölçümü senkronla ezilmez; gönderinin metni ve diğer gün/gönderilerin ölçümü tazelenir", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), adm = await join("influencer", "adm@x.co");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'admin')").run(adm.id);
  await seed(db, env, a.id, "instagram", "1784");
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH]))), { ...ZERO, synced: 1 });
  const pid = url => db.prepare("SELECT id FROM posts WHERE url = ?").get(url).id;
  const yday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const fix = async (url, body) => {
    const r = await call("POST", `/app/admin/${pid(url)}/snap`, { token: adm.token, body });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.changed, 1);
  };
  await fix(IG_POSTS[0].url, { likes: 777 });
  await fix(IG_POSTS[1].url, { at: yday, likes: 1 });
  const media = IG_MEDIA.map(m => ({ ...m, ...(m.like_count != null && { like_count: m.like_count + 20 }), ...(m.id === "m1" && { caption: "Düzeltildi" }) }));
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([], media))), { ...ZERO, synced: 1 });
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url), [{ at: today(), likes: 777, comments: 4, views: 1000, reach: 800 }]);
  assert.equal(db.prepare("SELECT caption FROM posts WHERE url = ?").get(IG_POSTS[0].url).caption, "Düzeltildi");
  assert.deepEqual(snapsOf(db, IG_POSTS[1].url), [{ at: yday, likes: 1, comments: null, views: null, reach: null }, { at: today(), likes: 70, comments: 2, views: 3000, reach: 2500 }]);
  assert.deepEqual(snapsOf(db, IG_POSTS[2].url).map(s => s.likes), [30]);
});

test("syncDue: post_edits yoksa gönderi ve ölçümler yine yazılır (ilk batch bir kez günlük kontrolsüz tekrarlanır, bir log); sonraki senkron da tazeler", async t => {
  const log = t.mock.method(console, "log", () => {});
  t.after(() => { MISSING.post_edits = false; });
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  db.exec("DROP TABLE post_edits");
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([IG_REFRESH]))), { ...ZERO, synced: 1 });
  assert.equal(MISSING.post_edits, true);
  assert.equal(count(db, "metric_snapshots"), 1);
  assert.deepEqual(imported(db).map(p => p.url), IG_POSTS.map(p => p.url));
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url), [{ at: today(), likes: 100, comments: 4, views: 1000, reach: 800 }]);
  const media = IG_MEDIA.map(m => m.id === "m1" ? { ...m, like_count: 120 } : m);
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual(await syncDueTur(env, fakeFetch(igPostRoutes([], media))), { ...ZERO, synced: 1 });
  assert.deepEqual(snapsOf(db, IG_POSTS[0].url).map(s => s.likes), [120]);
  assert.equal(log.mock.calls.filter(c => c.arguments[0] === "no table").length, 1);
});

test("syncDue: post_edits yoksa yalnız isolate'in ilk senkronu bir batch fazla (tekrar); sonra tablosu olanla aynı sayıda batch, aynı ölçümler", async t => {
  t.mock.method(console, "log", () => {});
  t.after(() => { MISSING.post_edits = false; });
  const media = IG_MEDIA.map(m => m.id === "m1" ? { ...m, like_count: 120 } : m);
  const run = async drop => {
    const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
    const a = await join("influencer", "a@x.co");
    await seed(db, env, a.id, "instagram", "1784");
    if (drop) db.exec("DROP TABLE post_edits");
    const calls = [], batch = env.DB.batch, out = [];
    env.DB.batch = list => (calls.push(list.length), batch(list));
    for (const routes of [igPostRoutes([IG_REFRESH]), igPostRoutes([], media)]) {
      calls.length = 0;
      db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
      assert.deepEqual(await syncDueTur(env, fakeFetch(routes)), { ...ZERO, synced: 1 });
      out.push(calls.length);
    }
    return { db, out };
  };
  const base = await run(false);
  assert.equal(MISSING.post_edits, false);
  const miss = await run(true);
  assert.deepEqual([MISSING.post_edits, miss.out], [true, [base.out[0] + 1, base.out[1]]]);
  // Bayrak kalkmışken yeni hesap: tekrar yok
  const again = await run(true);
  assert.deepEqual(again.out, base.out);
  for (const p of IG_POSTS) assert.deepEqual(snapsOf(miss.db, p.url), snapsOf(base.db, p.url));
  assert.equal(count(again.db, "post_snaps"), count(base.db, "post_snaps"));
});

// ---- hesaplı siteler (A5-1): marka adı, dönüş yolu, ACCOUNTS_ENABLED kapısı ----

const { resetMail, platformSite } = await import("./platform.js");
const { authHosts } = await import("./sites.js");
const APP = "https://app.socialmediacorner.co", BC = "https://brandcorner.co";

// A5-1 öncesi resetMail'in birebir kopyası (main 4de9b585): brandcorner.co çıktısı bit bit aynı kalmalı
const LEGACY_RESET_TEXT = {
  tr: {
    subject: "Brand Corner şifre sıfırlama",
    hi: "Merhaba",
    body: "Brand Corner hesabınız için şifre sıfırlama isteği aldık. Yeni şifrenizi aşağıdaki linkten belirleyebilirsiniz. Link 1 saat geçerli ve tek kullanımlıktır.",
    button: "Yeni şifre belirle",
    ignore: "Bu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.",
  },
  en: {
    subject: "Reset your Brand Corner password",
    hi: "Hi",
    body: "We received a request to reset the password of your Brand Corner account. You can set a new password with the link below. The link is valid for 1 hour and works once.",
    button: "Set a new password",
    ignore: "If you did not ask for this, you can ignore this email; your password stays the same.",
  },
};
const legacyEsc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
function legacyResetMail(env, lang, user, link) {
  const t = LEGACY_RESET_TEXT[lang] || LEGACY_RESET_TEXT.tr, hi = `${t.hi} ${user.name},`, esc = legacyEsc;
  return {
    to: user.email,
    from: { email: env.SMTP_FROM || env.SMTP_USER, name: "Brand Corner" },
    subject: t.subject,
    text: `${hi}\n\n${t.body}\n\n${link}\n\n${t.ignore}\n\nBrand Corner\n`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px">
<p>${esc(hi)}</p><p>${esc(t.body)}</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${esc(t.button)}</a></p>
<p style="font-size:13px;color:#555;word-break:break-all">${esc(link)}</p>
<p style="font-size:13px;color:#555">${esc(t.ignore)}</p><p>Brand Corner</p></div>`,
  };
}

test("resetMail: brandcorner.co çıktısı A5-1 öncesiyle birebir; tabloda olmayan site Brand Corner; app kendi adıyla", () => {
  const user = { email: "ayse@x.co", name: `Ayşe <b>"&' Çağ` };
  const link = `https://brandcorner.co/sifre-yenile#t=${"A".repeat(43)}`;
  for (const env of [{ SMTP_USER: "noreply@brandcorner.co" }, { SMTP_USER: "u@x.co", SMTP_FROM: "from@x.co" }]) {
    for (const lang of ["tr", "en", "de", undefined]) {
      const want = legacyResetMail(env, lang, user, link);
      for (const site of ["brandcorner.co", "ornek.example", "__proto__", "constructor", undefined])
        assert.deepEqual(resetMail(env, lang, user, link, site), want, `${lang} ${site}`);
    }
  }
  const env = { SMTP_USER: "noreply@brandcorner.co" };
  const tr = resetMail(env, "tr", user, link, "app.socialmediacorner.co"), en = resetMail(env, "en", user, link, "app.socialmediacorner.co");
  assert.deepEqual([tr.from.name, tr.subject, en.subject], ["Social Media Corner", "Social Media Corner şifre sıfırlama", "Reset your Social Media Corner password"]);
  for (const m of [tr, en]) for (const s of [m.text, m.html]) {
    assert.ok(s.includes("Social Media Corner"));
    assert.equal(s.includes("Brand Corner"), false);
  }
  assert.ok(tr.text.endsWith("\n\nSocial Media Corner\n"));
  assert.ok(en.html.endsWith("<p>Social Media Corner</p></div>"));
});

test("ACCOUNTS_ENABLED: app varsayılan kapalı (403 origin); preview yalnız önizleme, 1 canlı da; brandcorner etkilenmez", async () => {
  const both = "brandcorner.co,app.socialmediacorner.co";
  const cases = [
    // [ortam, Origin, beklenen site]
    [{}, BC, "brandcorner.co"],
    [{}, "https://www.brandcorner.co", "brandcorner.co"],
    [{}, "https://pr-7.web-brandcorner.pages.dev", "brandcorner.co"],
    [{}, ORIGIN, "brandcorner.co"],
    [{}, APP, null],
    [{}, "https://web-smcapp.pages.dev", null],
    [{}, "https://pr-1.web-smcapp.pages.dev", null],
    [{ ACCOUNTS_ENABLED: "0" }, APP, null],
    [{ ACCOUNTS_ENABLED: "true" }, APP, null],
    [{ ACCOUNTS_ENABLED: " 1" }, APP, null],
    // AUTH_HOSTS'a yazmak kapıyı açmaz
    [{ ACCOUNTS_ENABLED: "0", AUTH_HOSTS: both }, APP, null],
    [{ ACCOUNTS_ENABLED: "0", AUTH_HOSTS: both }, "https://pr-1.web-smcapp.pages.dev", null],
    [{ ACCOUNTS_ENABLED: "0", AUTH_HOSTS: both }, BC, "brandcorner.co"],
    [{ ACCOUNTS_ENABLED: "preview" }, "https://pr-1.web-smcapp.pages.dev", "app.socialmediacorner.co"],
    [{ ACCOUNTS_ENABLED: "preview" }, "https://web-smcapp.pages.dev", "app.socialmediacorner.co"],
    [{ ACCOUNTS_ENABLED: "preview" }, APP, null],
    [{ ACCOUNTS_ENABLED: "preview", AUTH_HOSTS: both }, APP, null],
    [{ ACCOUNTS_ENABLED: "preview" }, BC, "brandcorner.co"],
    [{ ACCOUNTS_ENABLED: "preview" }, "https://pr-7.web-brandcorner.pages.dev", "brandcorner.co"],
    [{ ACCOUNTS_ENABLED: "preview" }, ORIGIN, "brandcorner.co"],
    [{ ACCOUNTS_ENABLED: "1" }, APP, "app.socialmediacorner.co"],
    [{ ACCOUNTS_ENABLED: "1" }, "https://pr-1.web-smcapp.pages.dev", "app.socialmediacorner.co"],
    [{ ACCOUNTS_ENABLED: "1", AUTH_HOSTS: both }, APP, "app.socialmediacorner.co"],
    [{ ACCOUNTS_ENABLED: "1" }, BC, "brandcorner.co"],
    [{ ACCOUNTS_ENABLED: "1" }, "https://pr-7.web-brandcorner.pages.dev", "brandcorner.co"],
    // DEV_ORIGINS ve web-brandcorner önizlemesi AUTH_HOSTS'un ilkine (brandcorner) gitmeye devam eder
    [{ ACCOUNTS_ENABLED: "1" }, ORIGIN, "brandcorner.co"],
    // Benzer adlar
    [{ ACCOUNTS_ENABLED: "1" }, "https://evil.example", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://app.socialmediacorner.co.evil.example", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://evilapp.socialmediacorner.co", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://socialmediacorner.co", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://x.web-smcapp-1a2.pages.dev", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://a.b.web-smcapp.pages.dev", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://web-smcapp.pages.dev.evil.example", null],
    [{ ACCOUNTS_ENABLED: "1" }, "https://xweb-smcapp.pages.dev", null],
    [{ ACCOUNTS_ENABLED: "1" }, "", null],
  ];
  for (const [extra, origin, want] of cases)
    assert.equal(platformSite({ DEV_ORIGINS: ORIGIN, ...extra }, origin), want, `${JSON.stringify(extra)} ${origin}`);
  assert.deepEqual(authHosts({}), ["brandcorner.co"]);
  assert.deepEqual(authHosts({ ACCOUNTS_ENABLED: "preview", AUTH_HOSTS: both }), ["brandcorner.co"]);
  assert.deepEqual(authHosts({ ACCOUNTS_ENABLED: "1" }), ["brandcorner.co", "app.socialmediacorner.co"]);
  assert.deepEqual(authHosts({ ACCOUNTS_ENABLED: "1", AUTH_HOSTS: " app.socialmediacorner.co , brandcorner.co" }), ["app.socialmediacorner.co", "brandcorner.co"]);

  // Uçta: kapalıyken kayıt 403 origin, kullanıcı yazılmaz
  const reg = { name: "a", email: "a@x.co", password: "sifre-12345", role: "brand", consent: true, hp: "", t: 2000 };
  const { db, env } = await setup();
  for (const o of [APP, "https://pr-1.web-smcapp.pages.dev"]) assert.deepEqual(fail(await api(env, o)("POST", "/auth/register", { body: reg })), [403, "origin"], o);
  const pre = await setup({ ACCOUNTS_ENABLED: "preview" });
  assert.deepEqual(fail(await api(pre.env, APP)("POST", "/auth/register", { body: reg })), [403, "origin"]);
  assert.equal((await api(pre.env, "https://pr-1.web-smcapp.pages.dev")("POST", "/auth/register", { body: reg })).status, 200);
  assert.deepEqual([count(db, "users"), pre.db.prepare("SELECT site FROM users").get().site], [0, "app.socialmediacorner.co"]);
});

test("app.socialmediacorner.co (ACCOUNTS_ENABLED=1): ayrı hesaplar, sıfırlama e-postası ve OAuth dönüşü kendi sitesine", async t => {
  const sent = fakeSmtp();
  t.after(() => { delete globalThis.__smtpConnect; });
  const { db, env, join } = await setup({ ACCOUNTS_ENABLED: "1", SMTP_USER: "noreply@brandcorner.co", SMTP_PASS: "test-sifre", ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const app = api(env, APP), bcCall = api(env, BC);
  const bc = await join("influencer", "ortak@x.co");
  let ip = 0;
  const appJoin = async (email, lang) => {
    const r = await app("POST", "/auth/register", {
      ip: `10.0.2.${++ip}`, body: { name: email, email, password: "sifre-12345", role: "influencer", lang, consent: true, hp: "", t: 2000 },
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { token: r.body.token, id: r.body.user.id };
  };
  // Aynı e-posta iki sitede ayrı hesap; oturum yalnız kendi sitesinde geçer
  const tr = await appJoin("ortak@x.co", "tr"), en = await appJoin("en@x.co", "en");
  assert.deepEqual(db.prepare("SELECT site FROM users WHERE email = 'ortak@x.co' ORDER BY id").all().map(r => r.site), ["brandcorner.co", "app.socialmediacorner.co"]);
  assert.equal((await app("GET", "/auth/me", { token: tr.token })).status, 200);
  assert.deepEqual(fail(await bcCall("GET", "/auth/me", { token: tr.token })), [401, "auth"]);
  assert.deepEqual(fail(await app("GET", "/auth/me", { token: bc.token })), [401, "auth"]);

  // Şifre sıfırlama: link sitenin sayfasına, marka adı sitenin adı
  const mailFor = async (call, email, lang) => {
    db.prepare("DELETE FROM auth_attempts").run();
    const before = sent.length;
    const r = await call("POST", "/auth/forgot", { body: { email, ...(lang !== undefined && { lang }) } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(sent.length, before + 1, email);
    const msg = sent.at(-1), [text, html] = mailParts(msg);
    const from = Buffer.from(msg.match(/^From: =\?UTF-8\?B\?([A-Za-z0-9+/=]+)\?= </m)[1], "base64").toString("utf8");
    return { text, html, from, link: text.match(/https?:\/\/\S+#t=([A-Za-z0-9_-]{43})/) };
  };
  const SMC = "Social Media Corner";
  const m1 = await mailFor(app, "ortak@x.co");
  assert.match(m1.link[0], /^https:\/\/app\.socialmediacorner\.co\/hesap\/sifre-yenile#t=[A-Za-z0-9_-]{43}$/);
  assert.equal(m1.from, SMC);
  for (const s of [m1.text, m1.html]) { assert.ok(s.includes(SMC)); assert.equal(s.includes("Brand Corner"), false); }
  const m2 = await mailFor(app, "en@x.co");
  assert.match(m2.link[0], /^https:\/\/app\.socialmediacorner\.co\/en\/hesap\/reset-password#t=/);
  assert.ok(m2.text.includes(`your ${SMC} account`));
  assert.match((await mailFor(app, "en@x.co", "tr")).link[0], /^https:\/\/app\.socialmediacorner\.co\/hesap\/sifre-yenile#t=/);
  // İstekteki dil tr/en değilse kayıtlı dil; yol hep tablodan
  assert.match((await mailFor(app, "ortak@x.co", "../../evil.example")).link[0], /^https:\/\/app\.socialmediacorner\.co\/hesap\/sifre-yenile#t=/);
  // Port ya da kullanıcı saldırganınsa doğrulanmış siteye düşer; http şeması 403
  for (const o of ["https://app.socialmediacorner.co:8443", "https://evil.example@app.socialmediacorner.co"])
    assert.match((await mailFor(api(env, o), "ortak@x.co")).link[0], /^https:\/\/app\.socialmediacorner\.co\/hesap\/sifre-yenile#t=/, o);
  assert.deepEqual(fail(await api(env, "http://app.socialmediacorner.co")("POST", "/auth/forgot", { body: { email: "ortak@x.co" } })), [403, "origin"]);
  // brandcorner değişmedi
  const b = await mailFor(bcCall, "ortak@x.co");
  assert.match(b.link[0], /^https:\/\/brandcorner\.co\/sifre-yenile#t=/);
  assert.equal(b.from, "Brand Corner");
  assert.equal(b.text.includes(SMC) || b.html.includes(SMC), false);
  // app'in sıfırlama bileti brandcorner'da geçmez; kendi sitesinde geçer
  const cross = await mailFor(app, "ortak@x.co");
  assert.deepEqual(fail(await bcCall("POST", "/auth/reset", { body: { token: cross.link[1], password: "yeni-sifre-1" } })), [400, "reset_invalid"]);
  const own = await mailFor(app, "ortak@x.co");
  assert.equal((await app("POST", "/auth/reset", { body: { token: own.link[1], password: "yeni-sifre-1" } })).status, 200);

  // OAuth: dönüş adresi sitenin sabit yolu, kullanıcının diline göre
  const backTo = async (call, token, body = {}) => {
    const r = await call("POST", "/app/connect", { token, body: { platform: "instagram", ...body } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const state = new URL(r.body.url).searchParams.get("state");
    return [state, db.prepare("SELECT return_to FROM oauth_states WHERE state_hash = ?").get(hash(state)).return_to];
  };
  const trTok = (await app("POST", "/auth/login", { body: { email: "ortak@x.co", password: "yeni-sifre-1" } })).body.token;
  assert.equal((await backTo(app, trTok))[1], `${APP}/hesap/baglantilar`);
  assert.equal((await backTo(app, en.token))[1], `${APP}/en/hesap/connections`);
  assert.equal((await backTo(bcCall, bc.token))[1], `${BC}/panel`);
  assert.equal((await backTo(api(env, "https://pr-1.web-smcapp.pages.dev"), trTok))[1], "https://pr-1.web-smcapp.pages.dev/hesap/baglantilar");
  // Açık yönlendirme yok: gövdedeki adres/yol alanları yok sayılır (lang yalnız "tr"/"en" beyaz listesi: hsux2-sunucu.test.mjs)
  const evil = { return_to: "https://evil.example/x", returnTo: "//evil.example", next: "https://evil.example", back: "/\\evil.example", redirect: "https://evil.example", lang: "/en/hesap/connections" };
  assert.equal((await backTo(app, trTok, evil))[1], `${APP}/hesap/baglantilar`);
  assert.equal((await backTo(bcCall, bc.token, evil))[1], `${BC}/panel`);
  // Port, kullanıcı ya da yol saldırganınsa doğrulanmış siteye düşer
  for (const o of ["https://app.socialmediacorner.co:8443", "https://x@app.socialmediacorner.co", "https://app.socialmediacorner.co/x?y="])
    assert.equal((await backTo(api(env, o), trTok))[1], `${APP}/hesap/baglantilar`, o);
  // Başka alan adı ya da localhost dışı http: 403, state yazılmaz
  const states = count(db, "oauth_states");
  for (const o of ["https://evil.example", "https://app.socialmediacorner.co.evil.example", "https://x.web-smcapp-1a2.pages.dev", "http://app.socialmediacorner.co", "http://pr-1.web-smcapp.pages.dev"])
    assert.deepEqual(fail(await api(env, o)("POST", "/app/connect", { token: trTok, body: { platform: "instagram" } })), [403, "origin"], o);
  assert.equal(count(db, "oauth_states"), states);
  // Kayıtlı dil beklenmedik bir değerse tr yolu (dil yol olarak kullanılmaz)
  db.prepare("UPDATE users SET lang = '//evil.example' WHERE id = ?").run(en.id);
  assert.equal((await backTo(app, en.token))[1], `${APP}/hesap/baglantilar`);

  // Sağlayıcı dönüşü bileti (ve reddi) kaydedilen adrese götürür
  const [state] = await backTo(app, trTok);
  const r = await callback(env, `/oauth/instagram/callback?code=k&state=${state}`);
  assert.equal(r.status, 302);
  assert.match(r.headers.get("location"), /^https:\/\/app\.socialmediacorner\.co\/hesap\/baglantilar\?oauth=instagram&result=pending#ticket=[A-Za-z0-9_-]{43}$/);
  const [denied] = await backTo(app, en.token);
  db.prepare("UPDATE users SET lang = 'en' WHERE id = ?").run(en.id);
  const [enState] = await backTo(app, en.token);
  assert.equal((await callback(env, `/oauth/instagram/callback?error=access_denied&state=${denied}`)).headers.get("location"),
    `${APP}/hesap/baglantilar?oauth=instagram&result=denied`);
  assert.equal((await callback(env, `/oauth/instagram/callback?error=access_denied&state=${enState}`)).headers.get("location"),
    `${APP}/en/hesap/connections?oauth=instagram&result=denied`);
  const [bcState] = await backTo(bcCall, bc.token);
  assert.match((await callback(env, `/oauth/instagram/callback?code=k&state=${bcState}`)).headers.get("location"),
    /^https:\/\/brandcorner\.co\/panel\?oauth=instagram&result=pending#ticket=/);
});

// ---- app.socialmediacorner.co rol zorlaması ve uç izin listesi (A5-2w) ----

const { APP_ROUTES } = await import("./sites.js");
const PREVIEW = "https://pr-1.web-smcapp.pages.dev";
// A5-2w öncesi (main e1b4ff46) platform.js'in bütün uçları: brandcorner.co'da hepsi çalışmaya devam eder
const OLD_AUTH = ["POST /auth/register", "POST /auth/login", "POST /auth/forgot", "POST /auth/reset", "GET /auth/me", "POST /auth/logout"];
const OLD_APP = [
  "GET profile", "POST profile", "GET connections", "POST connect", "POST connect/finish", "POST disconnect", "GET stats",
  "GET influencers", "GET campaigns", "POST campaigns", "GET campaigns/:id", "POST campaigns/:id", "POST campaigns/:id/apply",
  "POST campaigns/:id/invite", "GET applications", "POST applications/:id", "GET metrics", "GET metrics/:id",
  "GET applications/:id/metrics", "GET niches", "GET matches", "GET notify", "PUT notify", "GET posts", "POST posts/manual",
  "POST posts/import", "POST posts/older", "POST posts/:id/audience", "GET admin", "GET admin/:id/posts", "POST admin/:id/perm",
  "POST admin/:id/snap",
];
const APP_OK = ["GET profile", "POST profile", "GET connections", "POST connect", "POST connect/finish", "POST disconnect"];
// A5-3 hesap bölümleri: yalnız app izin listesinde; brandcorner.co'da APP'te yok (404)
const ACCT_OK = ["GET voice", "PUT voice", "GET drafts", "GET drafts/:id", "POST drafts/:id/delete", "POST drafts/:id/media", "GET export", "POST account/delete"];
// A13 smc yönetimi: izin listesinde, kapı işleyicide (yönetici olmayana 404, src/smc-admin.test.mjs); brandcorner'ın admin/:id/* uçları yok
const ADMIN_OK = ["GET admin", "GET admin/users", "GET admin/submissions", "GET admin/drafts", "GET admin/jobs", "POST admin/:id/plan", "POST admin/:id/ses-ek", "POST admin/:id/viral-ver", "POST admin/:id/hak-ek", "POST admin/:id/hak-ek-sifirla"];  // 23.12 ek hak
// A14 otomatik blog yazarı (src/cms.js CMS_ROUTES): yalnız app izin listesinde
const { CMS_ROUTES } = await import("./cms.js");
const CMS_OK = Object.keys(CMS_ROUTES);
// W2: /gen/tts seslendirme uçları (/app/ öneki almaz); F3 /gen/aivideo aynı biçimde
const GEN_OK = ["POST /gen/tts", "GET /gen/tts/sesler", "GET /gen/bot", "POST /gen/aivideo"];
// K1 Kütüphane deposu (src/varlik.js ROUTES): yalnız app izin listesinde
const { ROUTES: VARLIK_ROUTES } = await import("./varlik.js");
const VARLIK_OK = Object.keys(VARLIK_ROUTES);
// K4 marka kiti (src/varlik.js KIT_ROUTES): yalnız app izin listesinde
const { KIT_ROUTES } = await import("./varlik.js");
const KIT_OK = Object.keys(KIT_ROUTES);
// K6 kütüphaneden yayın (src/varlik.js YAYIN_ROUTES): yalnız app izin listesinde
const { YAYIN_ROUTES } = await import("./varlik.js");
const YAYIN_OK = Object.keys(YAYIN_ROUTES);
// Çöp kutusu (0055; src/varlik.js COP_ROUTES): yalnız app izin listesinde
const { COP_ROUTES } = await import("./varlik.js");
const COP_OK = Object.keys(COP_ROUTES);
// E1a editör projeleri (src/editor.js EDITOR_ROUTES): yalnız app izin listesinde
const { EDITOR_ROUTES } = await import("./editor.js");
const EDITOR_OK = Object.keys(EDITOR_ROUTES);
// E3 AI kurgu (src/editor-ai.js EDITOR_AI_ROUTES): yalnız app izin listesinde
const { EDITOR_AI_ROUTES } = await import("./editor-ai.js");
const EDITOR_AI_OK = Object.keys(EDITOR_AI_ROUTES);
// E4 geçmiş + geri bildirim (src/editor-gecmis.js EDITOR_E4_ROUTES): yalnız app izin listesinde
const { EDITOR_E4_ROUTES } = await import("./editor-gecmis.js");
const EDITOR_E4_OK = Object.keys(EDITOR_E4_ROUTES);
// "POST campaigns/:id/apply" → ["POST", "/app/campaigns/7/apply"]
const appPath = k => { const [method, p] = k.split(" "); return [method, `/app/${p.replace(":id", "7")}`]; };
const bodyFor = method => (method === "GET" ? undefined : {});
// İstek başına D1 ifadesi sayılır: yönlendiricinin 404'ü yalnız oturum sorgusunu (1) yapar; işleyiciye ulaşan istek ya
// başka bir yanıt döner ya da en az bir ifade daha çalıştırır
const countedApi = (env, origin) => {
  const k = counted(env.DB), call = api({ ...env, DB: k.DB }, origin);
  return async (...a) => { const n = k.n(), r = await call(...a); return { ...r, n: k.n() - n }; };
};
const routed = r => !(r.status === 404 && r.body.error === "not_found" && r.n <= 1);

test("A5-2w: brandcorner.co'da eski uçların hepsi yönlendirilir, üç rol de kaydolur; bayrağın her değerinde aynı", async t => {
  t.mock.method(console, "error", () => {});
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", async () => { throw new Error("testte ağ yok"); });
  assert.equal(OLD_APP.length, 32);
  for (const flag of [{}, { ACCOUNTS_ENABLED: "0" }, { ACCOUNTS_ENABLED: "preview" }, { ACCOUNTS_ENABLED: "1" }]) {
    const { env, join, call } = await setup({ ...flag, ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
    const users = { brand: await join("brand", "b@x.co"), influencer: await join("influencer", "i@x.co"), agency: await join("agency", "a@x.co") };
    for (const [role, u] of Object.entries(users)) assert.equal((await call("GET", "/auth/me", { token: u.token })).body.user.role, role);
    // Rol yine istemciden gelir ve doğrulanır
    let ip = 50;
    for (const role of [undefined, "", "admin", "Brand", "__proto__", ["brand"]])
      assert.deepEqual(fail(await call("POST", "/auth/register", { ip: `10.0.9.${++ip}`, body: { name: "x", email: `r${ip}@x.co`, password: "sifre-12345", role, consent: true, hp: "", t: 2000 } })), [400, "role"], String(role));
    for (const origin of [ORIGIN, BC, "https://www.brandcorner.co", "https://web-brandcorner.pages.dev"]) {
      const call2 = countedApi(env, origin);
      for (const u of Object.values(users))
        for (const k of OLD_APP) {
          const [method, path] = appPath(k);
          const r = await call2(method, path, { token: u.token, body: bodyFor(method) });
          assert.ok(routed(r), `${JSON.stringify(flag)} ${origin} ${k}: ${r.status} ${r.body.error} n=${r.n}`);
        }
      // Ayırıcının kendisi: tabloda olmayan uç yönlendiricinin 404'ünü alır (yalnız oturum sorgusu)
      for (const [method, path] of [["GET", "/app/nope"], ["PUT", "/app/profile"], ["GET", "/app/connect/finish"], ["DELETE", "/app/profile"]]) {
        const r = await call2(method, path, { token: users.brand.token });
        assert.deepEqual([r.status, r.body.error, r.n], [404, "not_found", 1], `${method} ${path}`);
      }
      // Oturumsuz istek bugünkü gibi 401 (izin listesi brandcorner'da yok, 404'e dönmez)
      assert.deepEqual(fail(await call2("GET", "/app/campaigns")), [401, "auth"]);
      assert.deepEqual(fail(await call2("GET", "/app/nope")), [401, "auth"]);
      // /auth/* uçları (SMTP yok: forgot işleyicisi 503 mail)
      assert.equal((await call2("GET", "/auth/me", { token: users.agency.token })).status, 200);
      assert.deepEqual(fail(await call2("POST", "/auth/forgot", { body: { email: "nobody@x.co" } })), [503, "mail"]);
      assert.deepEqual(fail(await call2("POST", "/auth/reset", { body: { token: "x", password: "yeni-sifre-1" } })), [400, "reset_invalid"]);
      assert.equal((await call2("POST", "/auth/login", { ip: "10.0.8.1", body: { email: "i@x.co", password: "sifre-12345" } })).body.user.role, "influencer");
    }
    // Gövde sınırı değişmez: posts/import 400 KB'a kadar, diğerleri 20 KB'tan büyükse 413
    const big = { rows: "x".repeat(30000) };
    assert.notEqual((await call("POST", "/app/posts/import", { token: users.influencer.token, body: big })).status, 413);
    assert.deepEqual(fail(await call("POST", "/app/profile", { token: users.influencer.token, body: big })), [413, "size"]);
    assert.equal((await call("POST", "/auth/logout", { token: users.brand.token })).status, 200);
    assert.deepEqual(fail(await call("GET", "/auth/me", { token: users.brand.token })), [401, "auth"]);
  }
});

test("A5-2w: APP_ROUTES izin listesi yalnız mevcut hesap uçları (A5-3 ile hesap bölümleri)", () => {
  assert.deepEqual([...APP_ROUTES].sort(), [...OLD_AUTH, "POST /auth/logout-all", ...[...APP_OK, ...ACCT_OK, ...ADMIN_OK, ...CMS_OK, ...VARLIK_OK, ...KIT_OK, ...YAYIN_OK, ...COP_OK, ...EDITOR_OK, ...EDITOR_AI_OK, ...EDITOR_E4_OK].map(k => k.replace(" ", " /app/")), ...GEN_OK].sort());
  assert.equal(CMS_OK.length, 18);
  assert.equal(VARLIK_OK.length, 9);
  assert.equal(KIT_OK.length, 3);
  assert.equal(YAYIN_OK.length, 1);
  assert.equal(COP_OK.length, 3);
  assert.equal(EDITOR_OK.length, 5);
  assert.equal(EDITOR_AI_OK.length, 1);
  assert.equal(EDITOR_E4_OK.length, 3);
  assert.ok(Object.isFrozen(APP_ROUTES));
});

test("A5-2w: app (preview ve 1) izin listesi dışı uç 404, D1'e dokunmadan; kayıtta rol sunucuda brand", async t => {
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => { throw new Error("testte ağ yok"); });
  const cases = [[{ ACCOUNTS_ENABLED: "preview" }, PREVIEW], [{ ACCOUNTS_ENABLED: "1" }, APP], [{ ACCOUNTS_ENABLED: "1" }, PREVIEW],
    [{ ACCOUNTS_ENABLED: "1", AUTH_HOSTS: "brandcorner.co,app.socialmediacorner.co" }, "https://www.app.socialmediacorner.co"]];
  for (const [flag, origin] of cases) {
    const label = `${JSON.stringify(flag)} ${origin}`;
    const { db, env } = await setup({ ...flag, ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
    const call = countedApi(env, origin);
    let ip = 0;
    const reg = (email, extra) => call("POST", "/auth/register", {
      ip: `10.0.3.${++ip}`, body: { name: email, email, password: "sifre-12345", consent: true, hp: "", t: 2000, ...extra },
    });
    // Rol istemciden alınmaz: influencer, agency, eksik, geçersiz ya da dizi gelse de brand yazılır
    const roles = [{ role: "influencer" }, { role: "agency" }, {}, { role: "admin" }, { role: "__proto__" }, { role: ["influencer"] }, { role: "brand" }];
    const toks = [];
    for (const [i, extra] of roles.entries()) {
      const r = await reg(`u${i}@x.co`, extra);
      assert.equal(r.status, 200, `${label} ${JSON.stringify(extra)} ${JSON.stringify(r.body)}`);
      assert.equal(r.body.user.role, "brand", label);
      toks.push(r.body.token);
    }
    assert.deepEqual(db.prepare("SELECT DISTINCT role, site FROM users").all().map(r => ({ ...r })), [{ role: "brand", site: "app.socialmediacorner.co" }], label);
    // Yeni üye bildirimindeki rol de sunucunun yazdığı
    const rols = db.prepare("SELECT fields FROM submissions").all().map(r => Object.fromEntries(JSON.parse(r.fields)).Rol);
    assert.deepEqual(rols, roles.map(() => "brand"), label);
    // Diğer kayıt kontrolleri sürer
    assert.deepEqual(fail(await reg("u0@x.co", { role: "influencer" })), [409, "exists"], label);
    assert.deepEqual(fail(await reg("bad", {})), [400, "email"], label);
    const token = toks[0];
    // İzin listesi dışı: oturumlu, oturumsuz ve büyük gövdeli istekte 404; D1 sorgusu yok
    for (const k of OLD_APP.filter(k => !APP_OK.includes(k) && !ADMIN_OK.includes(k))) {
      const [method, path] = appPath(k);
      for (const opts of [{ token, body: bodyFor(method) }, { body: bodyFor(method) }, { token, body: method === "GET" ? undefined : { x: "y".repeat(500000) } }]) {
        const r = await call(method, path, opts);
        assert.deepEqual([r.status, r.body.error, r.n], [404, "not_found", 0], `${label} ${k}`);
      }
    }
    for (const [method, path] of [["GET", "/app/nope"], ["PUT", "/app/profile"], ["GET", "/app/connect/finish"], ["DELETE", "/app/profile"], ["GET", "/auth/register"], ["POST", "/auth/nope"], ["POST", "/auth/me"]]) {
      const r = await call(method, path, { token, body: bodyFor(method) });
      assert.deepEqual([r.status, r.body.error, r.n], [404, "not_found", 0], `${label} ${method} ${path}`);
    }
    // İzinli uçlar çalışır
    assert.equal((await call("GET", "/auth/me", { token })).body.user.role, "brand", label);
    assert.equal((await call("GET", "/app/profile", { token })).status, 200, label);
    const prof = await call("POST", "/app/profile", { token, body: { name: "Yeni", profile: { company: "Acme", listed: true, platforms: [{ platform: "instagram", handle: "x" }] } } });
    assert.equal(prof.status, 200, label);
    assert.deepEqual([prof.body.user.name, prof.body.user.profile.company, prof.body.user.profile.listed, prof.body.user.profile.platforms], ["Yeni", "Acme", undefined, undefined], label);
    assert.deepEqual((await call("GET", "/app/connections", { token })).body.connectable, CONNECTABLE.brand, label);
    const conn = await call("POST", "/app/connect", { token, body: { platform: "instagram" } });
    assert.equal(conn.status, 200, `${label} ${JSON.stringify(conn.body)}`);
    assert.deepEqual(fail(await call("POST", "/app/connect/finish", { token, body: {} })), [400, "ticket"], label);
    assert.equal((await call("POST", "/app/disconnect", { token, body: { platform: "instagram" } })).status, 200, label);
    assert.deepEqual(fail(await call("POST", "/auth/forgot", { body: { email: "u1@x.co" } })), [503, "mail"], label);
    assert.deepEqual(fail(await call("POST", "/auth/reset", { body: { token: "x", password: "yeni-sifre-1" } })), [400, "reset_invalid"], label);
    const login = await call("POST", "/auth/login", { ip: "10.0.4.1", body: { email: "u1@x.co", password: "sifre-12345" } });
    assert.deepEqual([login.status, login.body.user.role], [200, "brand"], label);
    assert.equal((await call("POST", "/auth/logout", { token: login.body.token })).status, 200, label);
    assert.deepEqual(fail(await call("GET", "/auth/me", { token: login.body.token })), [401, "auth"], label);
  }
});

test("A5-2w: app'te rolü brand olmayan hesap (elle yazılmış satır) giriş yapamaz, oturumu 401; brandcorner'da influencer/agency çalışır", async () => {
  const { db, env, join } = await setup({ ACCOUNTS_ENABLED: "1" });
  const app = api(env, APP), bc = api(env, BC);
  const r = await app("POST", "/auth/register", { body: { name: "a", email: "a@x.co", password: "sifre-12345", role: "influencer", consent: true, hp: "", t: 2000 } });
  assert.equal(r.status, 200);
  const inf = await join("influencer", "a@x.co"), ag = await join("agency", "ag@x.co");
  for (const role of ["influencer", "agency", "Brand", ""]) {
    db.prepare("UPDATE users SET role = ? WHERE site = 'app.socialmediacorner.co'").run(role);
    db.prepare("DELETE FROM auth_attempts").run();
    for (const [m, p, b] of [["GET", "/auth/me"], ["GET", "/app/profile"], ["GET", "/app/connections"], ["POST", "/app/profile", {}], ["POST", "/auth/logout", {}]])
      assert.deepEqual(fail(await app(m, p, { token: r.body.token, body: b })), [401, "auth"], `${role} ${p}`);
    assert.deepEqual(fail(await app("POST", "/auth/login", { body: { email: "a@x.co", password: "sifre-12345" } })), [401, "invalid"], role);
    // Başarısız deneme olarak sayılır (hız sınırı yanlış şifredeki gibi işler)
    assert.equal(db.prepare("SELECT ok FROM auth_attempts WHERE kind = 'login@app.socialmediacorner.co'").get().ok, 0);
  }
  db.prepare("UPDATE users SET role = 'brand' WHERE site = 'app.socialmediacorner.co'").run();
  assert.equal((await app("GET", "/auth/me", { token: r.body.token })).status, 200);
  // brandcorner'da aynı e-postanın influencer hesabı ve ajans etkilenmez
  for (const u of [inf, ag]) assert.equal((await bc("GET", "/app/profile", { token: u.token })).status, 200);
  assert.equal((await bc("GET", "/app/applications", { token: inf.token })).status, 200);
  assert.equal((await bc("POST", "/auth/login", { body: { email: "a@x.co", password: "sifre-12345" } })).body.user.role, "influencer");
});

test("A5-2w: bayrak kapalıyken ('0', yok, 'true', ' 1') app ve önizlemesi her uçta 403 origin, D1'e dokunmaz", async () => {
  for (const flag of [{ ACCOUNTS_ENABLED: "0" }, {}, { ACCOUNTS_ENABLED: "true" }, { ACCOUNTS_ENABLED: " 1" }, { ACCOUNTS_ENABLED: "0", AUTH_HOSTS: "brandcorner.co,app.socialmediacorner.co" }]) {
    const { env, join } = await setup(flag);
    const bcTok = (await join("brand", "b@x.co")).token;
    for (const origin of [APP, PREVIEW, "https://web-smcapp.pages.dev"]) {
      const call = countedApi(env, origin);
      for (const k of [...OLD_AUTH, ...OLD_APP.map(k => k.replace(" ", " /app/"))]) {
        const [method, p] = k.split(" "), path = p.replace(":id", "7");
        const r = await call(method, path, { token: bcTok, body: bodyFor(method) });
        assert.deepEqual([r.status, r.body.error, r.n], [403, "origin", 0], `${JSON.stringify(flag)} ${origin} ${k}`);
      }
    }
  }
  // preview iken canlı app alan adı da 403
  const { env } = await setup({ ACCOUNTS_ENABLED: "preview" });
  assert.deepEqual(fail(await api(env, APP)("GET", "/app/campaigns")), [403, "origin"]);
  assert.deepEqual(fail(await api(env, APP)("POST", "/auth/login", { body: { email: "a@x.co", password: "x" } })), [403, "origin"]);
});

test("A5-2w denetim: app'te rolü brand olmayan hesap şifre sıfırlamayla da oturum alamaz; brandcorner'da sıfırlama aynı", async () => {
  const { db, env, join } = await setup({ ACCOUNTS_ENABLED: "1" });
  const app = api(env, APP), bc = api(env, BC);
  const r = await app("POST", "/auth/register", { body: { name: "a", email: "a@x.co", password: "sifre-12345", consent: true, hp: "", t: 2000 } });
  assert.equal(r.status, 200);
  const id = r.body.user.id, inf = await join("influencer", "i@x.co");
  const pass = uid => db.prepare("SELECT pass FROM users WHERE id = ?").get(uid).pass;
  const link = (uid, tok) => db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+60 minutes'))").run(hash(tok), uid);
  const body = tok => ({ body: { token: tok, password: "yeni-sifre-1" } });
  for (const role of ["influencer", "agency", "Brand", ""]) {
    db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
    const before = pass(id), n = count(db, "sessions"), tok = `${role || "bos"}`.padEnd(43, "x");
    link(id, tok);
    assert.deepEqual(fail(await app("POST", "/auth/reset", body(tok))), [400, "reset_invalid"], role);
    // Şifre değişmez, oturum açılmaz, bağlantı tek kullanımlık kalır
    assert.equal(pass(id), before, role);
    assert.equal(count(db, "sessions"), n, role);
    assert.deepEqual(fail(await app("POST", "/auth/reset", body(tok))), [400, "reset_invalid"], role);
  }
  // Rol brand'a dönünce app'te sıfırlama çalışır; brandcorner.co'da influencer sıfırlaması bugünkü gibi
  db.prepare("UPDATE users SET role = 'brand' WHERE id = ?").run(id);
  link(id, "c".repeat(43));
  const ok1 = await app("POST", "/auth/reset", body("c".repeat(43)));
  assert.deepEqual([ok1.status, ok1.body.user.role], [200, "brand"]);
  assert.equal((await app("GET", "/auth/me", { token: ok1.body.token })).status, 200);
  link(inf.id, "d".repeat(43));
  const ok2 = await bc("POST", "/auth/reset", body("d".repeat(43)));
  assert.deepEqual([ok2.status, ok2.body.user.role], [200, "influencer"]);
  assert.equal((await bc("GET", "/app/applications", { token: ok2.body.token })).status, 200);
});

test("düşük not 4: app'te rolü brand olmayan (pasif) hesaba şifre sıfırlama e-postası gitmez, yanıt kayıtsız adresle aynı", async t => {
  const sent = fakeSmtp();
  t.after(() => { delete globalThis.__smtpConnect; });
  const { db, env } = await setup({ ACCOUNTS_ENABLED: "1", SMTP_USER: "noreply@brandcorner.co", SMTP_PASS: "test-sifre" });
  const app = api(env, APP);
  const r = await app("POST", "/auth/register", { body: { name: "a", email: "a@x.co", password: "sifre-12345", consent: true, hp: "", t: 2000 } });
  assert.equal(r.status, 200);
  const forgot = async email => {
    db.prepare("DELETE FROM auth_attempts").run();
    const res = await app("POST", "/auth/forgot", { body: { email } });
    return [res.status, JSON.stringify(res.body)];
  };
  const none = await forgot("kayitsiz@x.co");
  assert.equal(sent.length, 0);
  for (const role of ["influencer", "agency", "Brand", ""]) {
    db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, r.body.user.id);
    assert.deepEqual(await forgot("a@x.co"), none, role);
    assert.equal(sent.length, 0, role);
    assert.equal(count(db, "password_resets"), 0, role);
  }
  db.prepare("UPDATE users SET role = 'brand' WHERE id = ?").run(r.body.user.id);
  assert.deepEqual(await forgot("a@x.co"), none);
  assert.equal(sent.length, 1);
  assert.equal(count(db, "password_resets"), 1);
});

// ---- app hesap bölümleri: marka sesi, taslak geçmişi, dışa aktarma, hesap silme (A5-3; migrations/0017_accounts.sql) ----

// app'te kayıtlı kullanıcılar (rol sunucuda brand); call app origin'iyle, bc brandcorner.co (DEV_ORIGINS) ile
async function appSetup(extra = {}) {
  const s = await setup({ ACCOUNTS_ENABLED: "1", ...IG_ENV, OAUTH_TOKEN_KEY: KEY, ...extra });
  const call = api(s.env, APP);
  let ip = 0;
  const join = async email => {
    const r = await call("POST", "/auth/register", {
      ip: `10.0.5.${++ip}`, body: { name: email, email, password: "sifre-12345", consent: true, hp: "", t: 2000 },
    });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { token: r.body.token, id: r.body.user.id, email };
  };
  return { ...s, call, bc: s.call, join };
}
const addDraft = (db, userId, { site = "app.socialmediacorner.co", platform = "linkedin", topic = "konu", body = "metin", meta = "{}" } = {}) =>
  Number(db.prepare("INSERT INTO drafts (user_id, site, platform, topic, body, meta) VALUES (?, ?, ?, ?, ?, ?)")
    .run(userId, site, platform, topic, body, meta).lastInsertRowid);
const ACCT_PATHS = [["GET", "/app/voice"], ["PUT", "/app/voice"], ["GET", "/app/drafts"], ["GET", "/app/drafts/1"], ["POST", "/app/drafts/1/delete"], ["POST", "/app/drafts/1/media"],
  ["GET", "/app/export"], ["POST", "/app/account/delete"]];

test("A5-3: marka sesi GET/PUT: boş başlar, kaydedilir, normalleşir; geçersiz alan 400 voice; kullanıcılar karışmaz", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  assert.deepEqual((await call("GET", "/app/voice", { token: a.token })).body, { ok: true, voice: null });
  const put = await call("PUT", "/app/voice", { token: a.token, body: {
    sector: "tech", tones: ["samimi", "net", "samimi"], samples: ["  ilk örnek\nikinci satır  ", ""], banned: ["İSTANBUL", " kampanya ", "kampanya"],
  } });
  assert.equal(put.status, 200, JSON.stringify(put.body));
  // hsux2 (VE-14): yasak kelime yazıldığı biçimde (trim) saklanır; tekrar katlanmış biçimde denetlenir
  const want = { sector: "tech", tones: ["samimi", "net"], samples: ["ilk örnek\nikinci satır"], banned: ["İSTANBUL", "kampanya"] };
  const { updated_at, ...v } = put.body.voice;
  assert.deepEqual(v, want);
  assert.match(updated_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  const got = await call("GET", "/app/voice", { token: a.token });
  assert.deepEqual({ ...got.body.voice, updated_at: undefined }, { ...want, updated_at: undefined });
  assert.equal(db.prepare("SELECT site FROM brand_voice WHERE user_id = ?").get(a.id).site, "app.socialmediacorner.co");
  // Sınırların tam üstü ve biçim hataları 400 voice; kayıt değişmez
  const bad = [
    { sector: "uzay" }, { sector: 3 }, { tones: "samimi" }, { tones: ["samimi", "net", "veri", "ilham"] }, { tones: ["kaba"] },
    { samples: ["a", "b", "c", "d"] }, { samples: ["x".repeat(2201)] }, { samples: [5] }, { samples: "metin" },
    { banned: Array.from({ length: 31 }, (_, i) => `k${i}`) }, { banned: ["x".repeat(41)] }, { banned: ["a|b"] }, { banned: ["a\nb"] },
    { banned: [7] }, { banned: ["   "] },
  ];
  for (const body of bad) assert.deepEqual(fail(await call("PUT", "/app/voice", { token: a.token, body })), [400, "voice"], JSON.stringify(body));
  // Tam sınır kabul edilir
  const edge = { sector: "", tones: ["veri", "ilham", "ogretici"], samples: ["x".repeat(2200), "y", "z"],
    banned: Array.from({ length: 30 }, (_, i) => `${"k".repeat(38)}${String(i).padStart(2, "0")}`) };
  assert.equal((await call("PUT", "/app/voice", { token: b.token, body: edge })).status, 200);
  assert.deepEqual({ ...(await call("GET", "/app/voice", { token: a.token })).body.voice, updated_at: undefined }, { ...want, updated_at: undefined });
  assert.deepEqual((await call("GET", "/app/voice", { token: b.token })).body.voice.tones, ["veri", "ilham", "ogretici"]);
  assert.equal(count(db, "brand_voice"), 2);
  // Oturumsuz 401 auth (uç izin listesinde)
  assert.deepEqual(fail(await call("GET", "/app/voice")), [401, "auth"]);
});

test("A5-3: taslak geçmişi: 50'lik sayfa + before imleci, platform ve q süzgeci (LIKE kaçışlı), site ve kullanıcı ayrımı", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  const ids = [];
  for (let i = 0; i < 60; i++) ids.push(addDraft(db, a.id, { platform: i % 2 ? "instagram" : "linkedin", topic: `konu ${i}`, body: `metin ${i}`,
    meta: JSON.stringify({ tone: "net" }) }));
  const pct = addDraft(db, a.id, { topic: "%100 indirim", body: "yüzde" });
  const und = addDraft(db, a.id, { topic: "a_b", body: "alt çizgi" });
  addDraft(db, b.id, { topic: "%100 başkası" });
  addDraft(db, a.id, { site: "brandcorner.co", topic: "%100 başka site" });
  const p1 = await call("GET", "/app/drafts", { token: a.token });
  assert.equal(p1.status, 200);
  assert.equal(p1.body.drafts.length, 50);
  assert.deepEqual(p1.body.drafts.slice(0, 2).map(x => x.id), [und, pct]);
  assert.deepEqual(Object.keys(p1.body.drafts[2]).sort(), ["body", "created_at", "id", "meta", "platform", "topic"]);
  assert.deepEqual(p1.body.drafts[2].meta, { tone: "net" });
  assert.equal(p1.body.next, p1.body.drafts[49].id);
  const p2 = await call("GET", `/app/drafts?before=${p1.body.next}`, { token: a.token });
  assert.deepEqual([p2.body.drafts.length, p2.body.next], [12, null]);
  assert.deepEqual([...p1.body.drafts, ...p2.body.drafts].map(x => x.id).sort((x, y) => x - y), [...ids, pct, und]);
  const ig = await call("GET", "/app/drafts?platform=instagram", { token: a.token });
  assert.ok(ig.body.drafts.length === 30 && ig.body.drafts.every(x => x.platform === "instagram"));
  // % ve _ harfiyen aranır; başka kullanıcının ve başka sitenin satırı gelmez
  assert.deepEqual((await call("GET", "/app/drafts?q=%25100", { token: a.token })).body.drafts.map(x => x.id), [pct]);
  assert.deepEqual((await call("GET", "/app/drafts?q=_", { token: a.token })).body.drafts.map(x => x.id), [und]);
  // Büyük/küçük harf duyarsız (Türkçe fold + lower); platform süzgeciyle birlikte
  assert.deepEqual((await call("GET", "/app/drafts?q=METIN+5&platform=instagram", { token: a.token })).body.drafts
    .map(x => x.topic), ["konu 59", "konu 57", "konu 55", "konu 53", "konu 51", "konu 5"]);
  assert.deepEqual((await call("GET", "/app/drafts?q=yok-boyle-bir-sey", { token: a.token })).body, { ok: true, drafts: [], next: null });
  // Türkçe harfler de katlanır (İ/I/ı → i, Ş → s, Ç → c, Ğ → g, Ö → o, Ü → u): sorgu da sütun da aynı fold'dan geçer
  const trd = addDraft(db, a.id, { topic: "İstanbul ışık", body: "Çağrı ÖZÜ ŞİMDİ" });
  for (const q of ["istanbul", "ISTANBUL", "ISIK", "ışık", "cagri", "ÇAĞRI", "ozu", "öZü", "simdi", "ŞİMDİ"])
    assert.deepEqual((await call("GET", `/app/drafts?q=${encodeURIComponent(q)}`, { token: a.token })).body.drafts.map(x => x.id), [trd], q);
  assert.equal((await call("GET", "/app/drafts", { token: b.token })).body.drafts.length, 1);
  for (const [qs, err] of [["platform=tiktok", "platform"], ["before=abc", "before"], ["before=0", "before"], ["before=-1", "before"],
    ["before=1e3", "before"], ["before=12345678901234567", "before"]])
    assert.deepEqual(fail(await call("GET", `/app/drafts?${qs}`, { token: a.token })), [400, err], qs);
});

test("A5-3: taslak silme: kendi taslağı 200, başkasının ve başka sitenin 404, ikinci silme 404", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  const mine = addDraft(db, a.id), theirs = addDraft(db, b.id), other = addDraft(db, a.id, { site: "brandcorner.co" });
  assert.deepEqual(fail(await call("POST", `/app/drafts/${theirs}/delete`, { token: a.token, body: {} })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", `/app/drafts/${other}/delete`, { token: a.token, body: {} })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/drafts/999999/delete", { token: a.token, body: {} })), [404, "not_found"]);
  assert.equal(count(db, "drafts"), 3);
  assert.deepEqual((await call("POST", `/app/drafts/${mine}/delete`, { token: a.token, body: {} })).body, { ok: true });
  assert.deepEqual(fail(await call("POST", `/app/drafts/${mine}/delete`, { token: a.token, body: {} })), [404, "not_found"]);
  assert.deepEqual(db.prepare("SELECT id FROM drafts ORDER BY id").all().map(r => r.id), [theirs, other]);
  // GET ya da id'siz yol izin listesinde değil
  assert.deepEqual(fail(await call("GET", `/app/drafts/${theirs}/delete`, { token: a.token })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/drafts/x/delete", { token: a.token, body: {} })), [404, "not_found"]);
});

test("W3: tek taslak GET /app/drafts/:id: kendi taslağı 200 (liste biçimi); başkasının, başka sitenin, 3 günden eski ve olmayan 404; oturumsuz 401", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  const mine = addDraft(db, a.id, { topic: "benim", body: "gövde", meta: '{"tone":"net"}' }), theirs = addDraft(db, b.id, { topic: "başkasının" });
  const other = addDraft(db, a.id, { site: "brandcorner.co" }), old = addDraft(db, a.id, { topic: "eski" });
  db.prepare("UPDATE drafts SET created_at = datetime('now', '-4 days') WHERE id = ?").run(old);
  const r = await call("GET", `/app/drafts/${mine}`, { token: a.token });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.draft, (await call("GET", "/app/drafts", { token: a.token })).body.drafts.find(x => x.id === mine));
  assert.deepEqual([r.body.draft.topic, r.body.draft.body, r.body.draft.meta], ["benim", "gövde", { tone: "net" }]);
  for (const id of [theirs, other, old, 999999])
    assert.deepEqual(fail(await call("GET", `/app/drafts/${id}`, { token: a.token })), [404, "not_found"], String(id));
  assert.equal((await call("GET", `/app/drafts/${theirs}`, { token: b.token })).body.draft.topic, "başkasının");
  for (const p of ["/app/drafts/x", "/app/drafts/0x1", "/app/drafts/-1"])
    assert.deepEqual(fail(await call("GET", p, { token: a.token })), [404, "not_found"], p);
  assert.deepEqual(fail(await call("GET", `/app/drafts/${mine}`)), [401, "auth"]);
  assert.equal(count(db, "drafts"), 4);
});

test("A15: taslak geçmişi 3 gün: blog/video listelenir ve süzülür, 3 günden eski satır listede ve dışa aktarmada yok", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co");
  const at = (id, age) => db.prepare("UPDATE drafts SET created_at = datetime('now', ?) WHERE id = ?").run(age, id);
  const li = addDraft(db, a.id, { topic: "yeni li" });
  const blog = addDraft(db, a.id, { platform: "blog", topic: "yeni blog", meta: '{"kind":"blog"}' });
  const kar = addDraft(db, a.id, { platform: "video", topic: "karusel", meta: '{"kind":"carousel"}' });
  const vid = addDraft(db, a.id, { platform: "video", topic: "sınırda video", meta: '{"kind":"video"}' });
  at(vid, "-71 hours");
  const eski = [addDraft(db, a.id, { topic: "eski li" }), addDraft(db, a.id, { platform: "blog", topic: "eski blog" }),
    addDraft(db, a.id, { platform: "video", topic: "eski video" })];
  at(eski[0], "-4 days"); at(eski[1], "-73 hours"); at(eski[2], "-30 days");
  const all = (await call("GET", "/app/drafts", { token: a.token })).body;
  assert.deepEqual(all.drafts.map(x => x.id), [vid, kar, blog, li]);
  assert.deepEqual(all.drafts.find(x => x.id === kar).meta, { kind: "carousel" });
  assert.deepEqual((await call("GET", "/app/drafts?platform=blog", { token: a.token })).body.drafts.map(x => x.id), [blog]);
  assert.deepEqual((await call("GET", "/app/drafts?platform=video", { token: a.token })).body.drafts.map(x => x.id), [vid, kar]);
  assert.deepEqual((await call("GET", "/app/drafts?q=eski", { token: a.token })).body.drafts, []);
  assert.deepEqual((await call("GET", "/app/export", { token: a.token })).body.drafts.map(x => x.topic).sort(),
    ["karusel", "sınırda video", "yeni blog", "yeni li"]);
  // eski satır silinmemiş olsa da (cron saatlik) silme ucu kendi satırını yine siler
  assert.deepEqual((await call("POST", `/app/drafts/${eski[0]}/delete`, { token: a.token, body: {} })).body, { ok: true });
});

test("A5-3: dışa aktarma: attachment, profil + ses + taslak + bağlantı; token, şifre özeti ve hesap kimliği yok", async () => {
  const { db, env, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  await call("PUT", "/app/voice", { token: a.token, body: { sector: "food", tones: ["samimi"], samples: ["örnek"], banned: ["kötü"] } });
  addDraft(db, a.id, { topic: "benim konum" });
  addDraft(db, b.id, { topic: "başkasının konusu" });
  db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status, connected_at, scoped_id) VALUES (?, 'instagram', 'kafe', 'EXT-GIZLI-1', 'connected', datetime('now'), 'SCOPED-GIZLI-1')")
    .run(a.id);
  db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, refresh_token) VALUES (?, 'instagram', 'ACCESS-GIZLI-1', 'REFRESH-GIZLI-1')").run(a.id);
  const req = new Request("https://forms.test/app/export", { headers: { authorization: `Bearer ${a.token}`, "cf-connecting-ip": "10.0.0.1" } });
  const res = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-disposition"), 'attachment; filename="smc-verilerim.json"');
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("access-control-allow-origin"), APP);
  const raw = await res.text(), j = JSON.parse(raw);
  for (const secret of ["ACCESS-GIZLI", "REFRESH-GIZLI", "EXT-GIZLI", "SCOPED-GIZLI", "pbkdf2", a.token, "başkasının", "b@x.co", "token"])
    assert.ok(!raw.includes(secret), secret);
  assert.equal(j.ok, true);
  assert.deepEqual([j.profile.email, j.profile.role, j.site], ["a@x.co", "brand", "app.socialmediacorner.co"]);
  assert.ok(j.profile.created_at && j.profile.consent_at);
  assert.deepEqual([j.voice.sector, j.voice.banned], ["food", ["kötü"]]);
  assert.deepEqual(j.drafts.map(x => x.topic), ["benim konum"]);
  assert.deepEqual(Object.keys(j.connections[0]).sort(), ["connected_at", "created_at", "handle", "platform", "status", "updated_at"]);
  assert.deepEqual([j.connections[0].platform, j.connections[0].handle], ["instagram", "kafe"]);
  assert.deepEqual([j.posts, j.publish_jobs], [[], []]);
});

test("A5-3: hesap silme: yanlış şifre 401 invalid, doğru şifre bütün satırları ve oturumları siler, /auth/me 401", async t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", async () => { throw new Error("testte ağ yok"); });
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co"), b = await join("b@x.co");
  const second = (await call("POST", "/auth/login", { ip: "10.0.6.1", body: { email: "a@x.co", password: "sifre-12345" } })).body.token;
  await call("PUT", "/app/voice", { token: a.token, body: { sector: "tech" } });
  await call("PUT", "/app/voice", { token: b.token, body: { sector: "food" } });
  addDraft(db, a.id); addDraft(db, a.id); const bd = addDraft(db, b.id);
  const acc = Number(db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'h', 'e1', 'connected')")
    .run(a.id).lastInsertRowid);
  db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token) VALUES (?, 'instagram', 'x')").run(a.id);
  db.prepare("INSERT INTO metric_snapshots (account_id, followers) VALUES (?, 10)").run(acc);
  const post = Number(db.prepare("INSERT INTO posts (user_id, url, platform, type, date) VALUES (?, 'https://instagram.com/p/1', 'instagram', 'post', '2026-11-01')")
    .run(a.id).lastInsertRowid);
  db.prepare("INSERT INTO post_snaps (post_id, at, likes) VALUES (?, '2026-11-02', 3)").run(post);
  // Yayın işleri: a'nın kendi işi (olayıyla) silinir; a'nın onayladığı b işi kalır, approved_by NULL olur (FK CASCADE'siz)
  const bacc = Number(db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'linkedin', 'hb', 'e2', 'connected')")
    .run(b.id).lastInsertRowid);
  const job = (uid, accId, plat, by) => Number(db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, approved_by)
    VALUES (?, 'app.socialmediacorner.co', ?, 'x', ?, 'metin', 'h', ?)`).run(uid, accId, plat, by).lastInsertRowid);
  const aj = job(a.id, acc, "instagram", a.id), bj = job(b.id, bacc, "linkedin", a.id);
  db.prepare("INSERT INTO publish_events (job_id, actor, to_state) VALUES (?, ?, 'planlandi')").run(aj, a.id);
  db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ('h1', ?, datetime('now', '+1 hour'))").run(a.id);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'admin')").run(a.id);
  const del = (token, password, ip = "10.0.7.1") => call("POST", "/app/account/delete", { token, ip, body: { password } });

  assert.deepEqual(fail(await del(a.token, "yanlis-sifre")), [401, "invalid"]);
  assert.deepEqual(fail(await del(a.token, "")), [400, "missing"]);
  assert.equal((await call("GET", "/auth/me", { token: a.token })).status, 200);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM auth_attempts WHERE kind = 'delete' AND email = 'a@x.co' AND ok = 0").get().n, 1);
  assert.deepEqual((await del(a.token, "sifre-12345")).body, { ok: true });
  assert.deepEqual(fail(await call("GET", "/auth/me", { token: a.token })), [401, "auth"]);
  assert.deepEqual(fail(await call("GET", "/auth/me", { token: second })), [401, "auth"]);
  assert.deepEqual(fail(await call("POST", "/auth/login", { ip: "10.0.6.2", body: { email: "a@x.co", password: "sifre-12345" } })), [401, "invalid"]);
  const left = t => db.prepare(`SELECT COUNT(*) n FROM ${t} WHERE user_id = ?`).get(a.id).n;
  for (const t of ["sessions", "password_resets", "brand_voice", "drafts", "social_accounts", "oauth_tokens", "posts", "user_perms"])
    assert.equal(left(t), 0, t);
  assert.deepEqual([count(db, "metric_snapshots"), count(db, "post_snaps"), db.prepare("SELECT COUNT(*) n FROM users WHERE id = ?").get(a.id).n], [0, 0, 0]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM submissions WHERE fields LIKE '%a@x.co%'").get().n, 0);
  assert.deepEqual([left("publish_jobs"), db.prepare("SELECT COUNT(*) n FROM publish_events WHERE job_id = ?").get(aj).n], [0, 0]);
  assert.deepEqual({ ...db.prepare("SELECT user_id, approved_by FROM publish_jobs WHERE id = ?").get(bj) }, { user_id: b.id, approved_by: null });
  // Diğer kullanıcı dokunulmadan kalır
  assert.equal((await call("GET", "/auth/me", { token: b.token })).status, 200);
  assert.deepEqual((await call("GET", "/app/drafts", { token: b.token })).body.drafts.map(x => x.id), [bd]);
  assert.equal((await call("GET", "/app/voice", { token: b.token })).body.voice.sector, "food");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM submissions WHERE fields LIKE '%b@x.co%'").get().n, 1);
  // Aynı e-postayla yeniden kayıt olunabilir (UNIQUE satırı kalmadı)
  assert.equal((await call("POST", "/auth/register", { ip: "10.0.8.1",
    body: { name: "A", email: "a@x.co", password: "sifre-12345", consent: true, hp: "", t: 2000 } })).status, 200);
});

test("A5-3: hesap silme hız sınırı: e-posta başına 15 dakikada 5 yanlış şifre, sonra doğru şifre de 429", async () => {
  const { db, call, join } = await appSetup();
  const a = await join("a@x.co");
  for (let i = 0; i < 5; i++)
    assert.deepEqual(fail(await call("POST", "/app/account/delete", { token: a.token, ip: `10.0.9.${i}`, body: { password: `yanlis-${i}` } })),
      [401, "invalid"]);
  assert.deepEqual(fail(await call("POST", "/app/account/delete", { token: a.token, ip: "10.0.9.9", body: { password: "sifre-12345" } })), [429, "rate"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users WHERE id = ?").get(a.id).n, 1);
  assert.equal((await call("GET", "/auth/me", { token: a.token })).status, 200);
  // Giriş sayacı ayrı: hesap silme denemeleri girişi kilitlemez
  assert.equal((await call("POST", "/auth/login", { ip: "10.0.9.10", body: { email: "a@x.co", password: "sifre-12345" } })).status, 200);
});

test("A5-3: brandcorner.co'da yeni uçlar 404 (eski davranış), kapalı bayrakta app 403 origin, 0017 yoksa 503 not_ready", async t => {
  t.mock.method(console, "error", () => {});
  const { db, env, call, bc, join } = await appSetup();
  const a = await join("a@x.co");
  const r = await bc("POST", "/auth/register", { ip: "10.0.10.1",
    body: { name: "a@x.co", email: "a@x.co", password: "sifre-12345", role: "brand", consent: true, hp: "", t: 2000 } });
  assert.equal(r.status, 200);
  const bcTok = r.body.token;
  addDraft(db, r.body.user.id, { site: "brandcorner.co" });
  for (const [m, p] of ACCT_PATHS) {
    assert.deepEqual(fail(await bc(m, p, { token: bcTok, body: m === "GET" ? undefined : { password: "sifre-12345" } })), [404, "not_found"], `${m} ${p}`);
    assert.deepEqual(fail(await bc(m, p, { body: m === "GET" ? undefined : {} })), [401, "auth"], `${m} ${p} oturumsuz`);
    // app oturumu brandcorner'da geçersiz, brandcorner oturumu app'te geçersiz
    assert.deepEqual(fail(await bc(m, p, { token: a.token, body: m === "GET" ? undefined : {} })), [401, "auth"]);
    assert.deepEqual(fail(await call(m, p, { token: bcTok, body: m === "GET" ? undefined : {} })), [401, "auth"]);
  }
  assert.equal(count(db, "users"), 2);
  assert.equal(count(db, "drafts"), 1);
  for (const flag of [{}, { ACCOUNTS_ENABLED: "0" }, { ACCOUNTS_ENABLED: "true" }]) {
    const off = api({ ...env, ...flag, ACCOUNTS_ENABLED: flag.ACCOUNTS_ENABLED }, APP);
    for (const [m, p] of ACCT_PATHS)
      assert.deepEqual(fail(await off(m, p, { token: a.token, body: m === "GET" ? undefined : { password: "sifre-12345" } })), [403, "origin"],
        `${JSON.stringify(flag)} ${m} ${p}`);
  }
  assert.equal(count(db, "users"), 2);
  // 0017 uygulanmamış D1: ses ve taslak 503 not_ready, dışa aktarma ve hesap silme tabloyu atlar
  db.exec("DROP TABLE brand_voice; DROP TABLE drafts;");
  assert.deepEqual(fail(await call("GET", "/app/voice", { token: a.token })), [503, "not_ready"]);
  assert.deepEqual(fail(await call("PUT", "/app/voice", { token: a.token, body: {} })), [503, "not_ready"]);
  assert.deepEqual(fail(await call("GET", "/app/drafts", { token: a.token })), [503, "not_ready"]);
  assert.deepEqual(fail(await call("POST", "/app/drafts/1/delete", { token: a.token, body: {} })), [503, "not_ready"]);
  const ex = await call("GET", "/app/export", { token: a.token });
  assert.deepEqual([ex.status, ex.body.voice, ex.body.drafts], [200, null, []]);
  assert.equal((await call("POST", "/app/account/delete", { token: a.token, body: { password: "sifre-12345" } })).status, 200);
  assert.deepEqual(fail(await call("GET", "/auth/me", { token: a.token })), [401, "auth"]);
  assert.equal(count(db, "users"), 1);
});

// ---- A11: app.socialmediacorner.co kaydında AI kullanım onayı + Turnstile; brandcorner.co değişmez ----

// Ham kayıt çağrısı: api() yardımcısının A11 eklemeleri (ai_consent, ts, sahte siteverify) olmadan
const a11Register = (env, origin) => async (body, ip = "10.0.20.1") => {
  const req = new Request("https://forms.test/auth/register", { method: "POST", headers: { "cf-connecting-ip": ip, "content-type": "application/json" }, body: JSON.stringify(body) });
  const res = await platform(req, new URL(req.url), env, origin, async () => {});
  return { status: res.status, body: await res.json() };
};
const A11_BODY = { name: "Ad", email: "a@x.co", password: "sifre-12345", consent: true, hp: "", t: 2000 };
// siteverify sahtesi: çağrıları kaydeder; yanıt verify(token) ile belirlenir (true/false ya da fırlatır)
const a11Net = (t, verify = () => true) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (u, init) => {
    assert.equal(String(u), SITEVERIFY);
    const form = Object.fromEntries(new URLSearchParams(String(init.body)));
    calls.push(form);
    const v = verify(form.response);
    return Response.json(v ? { success: true, hostname: "app.socialmediacorner.co", action: "register" } : { success: false, "error-codes": ["invalid-input-response"] });
  });
  return calls;
};
const attemptsOf = db => db.prepare("SELECT ip, email, kind, ok FROM auth_attempts ORDER BY id").all().map(r => ({ ...r }));

test("A11: app kaydı ai_consent ister (canlı ve önizleme); eksik/yanlışsa 400 ai_consent, siteverify ve D1 yazımı yok", async t => {
  t.mock.method(console, "log", () => {});
  const calls = a11Net(t);
  for (const origin of [APP, PREVIEW]) {
    const { db, env } = await setup({ ACCOUNTS_ENABLED: "1" });
    const reg = a11Register(env, origin);
    for (const extra of [{}, { ai_consent: false }, { ai_consent: "true" }, { ai_consent: 1 }, { ai_consent: null }])
      assert.deepEqual(fail(await reg({ ...A11_BODY, ts: "ts-ok", ...extra })), [400, "ai_consent"], `${origin} ${JSON.stringify(extra)}`);
    // Sıra: KVKK onayı (consent) ai_consent'ten önce, alan doğrulamaları ikisinden önce
    assert.deepEqual(fail(await reg({ ...A11_BODY, consent: false, ts: "ts-ok" })), [400, "consent"]);
    assert.deepEqual(fail(await reg({ ...A11_BODY, email: "x", ts: "ts-ok" })), [400, "email"]);
    // ai_consent honeypot/süre kontrolünden önce
    assert.deepEqual(fail(await reg({ ...A11_BODY, hp: "x", ts: "ts-ok" })), [400, "ai_consent"]);
    assert.deepEqual(fail(await reg({ ...A11_BODY, hp: "x", ts: "ts-ok", ai_consent: true })), [400, "bad"]);
    assert.deepEqual([count(db, "users"), count(db, "auth_attempts"), count(db, "submissions")], [0, 0, 0], origin);
  }
  assert.equal(calls.length, 0);
});

test("A11: app kaydında ts eksik ya da siteverify başarısız → 403 bot; deneme ok=0 yazılır, kullanıcı yazılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const calls = a11Net(t, token => {
    if (token === "ag-hatasi") throw new Error("ağ");
    return token === "ts-ok";
  });
  const { db, env } = await setup({ ACCOUNTS_ENABLED: "1" });
  const reg = a11Register(env, APP);
  const body = { ...A11_BODY, ai_consent: true };
  let ip = 0;
  // Token yok, boş, dize değil ya da çok uzun: siteverify'a gidilmeden 403
  for (const ts of [undefined, "", 42, ["ts-ok"], "x".repeat(2049)])
    assert.deepEqual(fail(await reg({ ...body, ...(ts !== undefined && { ts }) }, `10.0.21.${++ip}`)), [403, "bot"], JSON.stringify(ts));
  assert.equal(calls.length, 0);
  // siteverify success:false ya da ağ hatası (fetch fırlatır): 403
  assert.deepEqual(fail(await reg({ ...body, ts: "sahte" }, "10.0.21.50")), [403, "bot"]);
  assert.deepEqual(fail(await reg({ ...body, ts: "ag-hatasi" }, "10.0.21.51")), [403, "bot"]);
  // siteverify'a gizli anahtar, token ve istemci IP'si gider
  assert.deepEqual(calls, [
    { secret: "ts-gizli", response: "sahte", remoteip: "10.0.21.50" },
    { secret: "ts-gizli", response: "ag-hatasi", remoteip: "10.0.21.51" },
  ]);
  assert.equal(count(db, "users"), 0);
  assert.equal(count(db, "submissions"), 0);
  // Her başarısız Turnstile denemesi IP sınırına sayılır (e-posta yazılmaz)
  const rows = attemptsOf(db);
  assert.equal(rows.length, 7);
  assert.ok(rows.every(r => r.kind === "register" && r.ok === 0 && r.email === null), JSON.stringify(rows));
});

test("A11: siteverify başarılı → 200; kullanıcı app sitesine, bildirimde Onaylar satırı", async t => {
  t.mock.method(console, "log", () => {});
  const calls = a11Net(t);
  const { db, env } = await setup({ ACCOUNTS_ENABLED: "1" });
  const delivered = [];
  const req = new Request("https://forms.test/auth/register", {
    method: "POST", headers: { "cf-connecting-ip": "10.0.22.1", "content-type": "application/json" },
    body: JSON.stringify({ ...A11_BODY, role: "influencer", ai_consent: true, ts: "ts-ok" }),
  });
  const res = await platform(req, new URL(req.url), env, APP, async (_env, row) => { delivered.push(row); });
  const b = await res.json();
  assert.equal(res.status, 200, JSON.stringify(b));
  assert.equal(b.user.role, "brand");
  assert.match(b.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(calls.length, 1);
  const u = db.prepare("SELECT site, email, consent_at FROM users").get();
  assert.deepEqual([u.site, u.email, Boolean(u.consent_at)], ["app.socialmediacorner.co", "a@x.co", true]);
  const want = [["Ad", "Ad"], ["E-posta", "a@x.co"], ["Rol", "brand"], ["Dil", "tr"], ["Onaylar", "KVKK+Çerez+Koşullar; AI kullanımı"]];
  assert.deepEqual(JSON.parse(db.prepare("SELECT fields FROM submissions").get().fields), want);
  assert.deepEqual(delivered.map(r => [r.site, r.page, r.fields]), [["app.socialmediacorner.co", "/kayit", want]]);
  assert.deepEqual(attemptsOf(db), [{ ip: "10.0.22.1", email: "a@x.co", kind: "register", ok: 1 }]);
  // Aynı e-posta ikinci kez: Turnstile geçer, 409 exists
  assert.deepEqual(fail(await a11Register(env, APP)({ ...A11_BODY, ai_consent: true, ts: "ts-ok" }, "10.0.22.2")), [409, "exists"]);
});

test("A11: TURNSTILE_SECRET yoksa app kaydı 503 not_ready (Turnstile'sız geçilmez); brandcorner etkilenmez", async t => {
  t.mock.method(console, "log", () => {});
  const calls = a11Net(t);
  for (const secret of [undefined, ""]) {
    const { db, env } = await setup({ ACCOUNTS_ENABLED: "1", TURNSTILE_SECRET: secret });
    for (const origin of [APP, PREVIEW])
      assert.deepEqual(fail(await a11Register(env, origin)({ ...A11_BODY, ai_consent: true, ts: "ts-ok" })), [503, "not_ready"], origin);
    assert.deepEqual([count(db, "users"), count(db, "auth_attempts")], [0, 0]);
    assert.equal((await a11Register(env, BC)({ ...A11_BODY, role: "brand" })).status, 200);
  }
  assert.equal(calls.length, 0);
});

test("A11: brandcorner.co kaydı ts/ai_consent olmadan eskisi gibi; siteverify yok, bildirim alanları aynı", async t => {
  const calls = a11Net(t);
  for (const flag of [{}, { ACCOUNTS_ENABLED: "1" }]) {
    const { db, env } = await setup(flag);
    let ip = 0;
    for (const origin of [BC, ORIGIN]) {
      for (const role of ["brand", "influencer", "agency"]) {
        const r = await a11Register(env, origin)({ ...A11_BODY, email: `${role}${++ip}@x.co`, role }, `10.0.23.${ip}`);
        assert.equal(r.status, 200, `${JSON.stringify(flag)} ${origin} ${role} ${JSON.stringify(r.body)}`);
        assert.equal(r.body.user.role, role);
      }
    }
    assert.deepEqual(db.prepare("SELECT DISTINCT site FROM users").all().map(r => r.site), ["brandcorner.co"]);
    for (const { fields } of db.prepare("SELECT fields FROM submissions").all())
      assert.deepEqual(JSON.parse(fields).map(f => f[0]), ["Ad", "E-posta", "Rol", "Dil"]);
    // ai_consent: false gönderilse de brandcorner'da yok sayılır
    assert.equal((await a11Register(env, BC)({ ...A11_BODY, email: "z@x.co", role: "brand", ai_consent: false }, "10.0.23.99")).status, 200);
  }
  assert.equal(calls.length, 0);
});

test("A11: IP sınırı Turnstile'dan önce: 5 başarısız denemeden sonra 429 ve siteverify çağrılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const calls = a11Net(t, token => token === "ts-ok");
  const { db, env } = await setup({ ACCOUNTS_ENABLED: "1" });
  const reg = a11Register(env, APP);
  for (let i = 0; i < 5; i++)
    assert.deepEqual(fail(await reg({ ...A11_BODY, email: `b${i}@x.co`, ai_consent: true, ts: "sahte" }, "10.0.24.1")), [403, "bot"]);
  assert.equal(calls.length, 5);
  // Geçerli token da olsa sınırdaki IP siteverify'a ulaşamaz
  for (const ts of ["sahte", "ts-ok"])
    assert.deepEqual(fail(await reg({ ...A11_BODY, ai_consent: true, ts }, "10.0.24.1")), [429, "rate"]);
  assert.equal(calls.length, 5);
  assert.equal(count(db, "auth_attempts"), 5);
  // Başka IP etkilenmez
  assert.equal((await reg({ ...A11_BODY, ai_consent: true, ts: "ts-ok" }, "10.0.24.2")).status, 200);
  assert.equal(calls.length, 6);
  // Başarılı kayıtlar da sayılır (eski kural): aynı IP'den 5 kayıttan sonra 6.sı siteverify'sız 429
  for (let i = 0; i < 4; i++) assert.equal((await reg({ ...A11_BODY, email: `c${i}@x.co`, ai_consent: true, ts: "ts-ok" }, "10.0.24.2")).status, 200);
  assert.deepEqual(fail(await reg({ ...A11_BODY, email: "c9@x.co", ai_consent: true, ts: "ts-ok" }, "10.0.24.2")), [429, "rate"]);
  assert.equal(calls.length, 10);
});

test("POST /app/connect izin: yalnız 'yayin'/'dm' dizisi; biçim bozuksa 400 izin, [] temel kapsamla bağlar", async () => {
  const { call, join } = await setup(ALL);
  const inf = await join("influencer", "izin@x.co");
  const go = izin => call("POST", "/app/connect", { token: inf.token, body: { platform: "instagram", izin } });
  for (const bad of ["dm", ["x"], ["dm", "yayin", "dm"], { dm: true }, [1], null]) assert.deepEqual(fail(await go(bad)), [400, "izin"], JSON.stringify(bad));
  const r = await go([]);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(!new URL(r.body.url).searchParams.get("scope").includes("manage_messages"));
  assert.equal((await go(["dm"])).status, 200);
});

// ---- ytreauth (26.12): kalıcı yetki hatası → hesap 'error' / reauth_required, senkron durur, yeniden bağlama düzeltir ----

test("ytreauth kaliciYetki: yalnız belgelenmiş kalıcı yetki hataları; 5xx, 429, ağ, invalid_client ve ölçüm ucunun 401'i geçici", () => {
  assert.equal(REAUTH, "reauth_required");
  const kal = [
    ["youtube", "400:invalid_grant"], ["tiktok", "400:invalid_grant"], ["tiktok", "200:invalid_grant"], // token ucu (Google, TikTok)
    ["youtube", "no_refresh_token"], ["tiktok", "no_refresh_token"], ["linkedin", "no_refresh"],
    ["instagram", "400:190"], ["instagram", "401:190"], ["linkedin", "401:http"], ["youtube", "reauth_required"],
  ];
  for (const [p, c] of kal) assert.equal(kaliciYetki(p, c), true, `${p} ${c}`);
  const gec = [
    ["youtube", "503:503"], ["youtube", "500:http"], ["youtube", "429:429"], ["tiktok", "429:rate_limit_exceeded"], ["youtube", "sync"],
    ["youtube", "token"], ["youtube", "401:invalid_client"], ["tiktok", "400:invalid_client"], ["youtube", "403:403"],
    ["youtube", "401:401"], ["tiktok", "401:access_token_invalid"], ["instagram", "400:100"], ["instagram", "500:1"],
    ["linkedin", "500:http"], ["linkedin", "403:http"], ["linkedin", "429:http"], ["youtube", null], ["youtube", ""], ["instagram", "400:invalid_grant1"],
  ];
  for (const [p, c] of gec) assert.equal(kaliciYetki(p, c), false, `${p} ${c}`);
  // invalid_grant yalnız yenilemede (token ucu) kalıcı; Instagram 190'da 459/464 (Facebook'ta düzeltilecek kontrol noktası) geçici
  assert.equal(kaliciYetki("youtube", "400:invalid_grant", { yenileme: false }), false);
  assert.equal(kaliciYetki("instagram", "400:190", { yenileme: false }), true);
  assert.equal(kaliciYetki("instagram", "400:190", { detail: "/me sub=463 Error validating access token" }), true);
  for (const sub of ["459", "464"]) assert.equal(kaliciYetki("instagram", "400:190", { detail: `/me sub=${sub} x` }), false, sub);
});

test("ytreauth syncDue: YouTube refresh invalid_grant → hesap error/reauth_required, saatlik turda bir daha denenmez; yeniden bağlama düzeltir", async t => {
  const loglar = [];
  t.mock.method(console, "log", (...a) => loglar.push(a.join(" ")));
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "kanal-sahibi@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes')").run(); // bayat: önce yenileme
  const row = () => ({ ...db.prepare("SELECT status, error, sync_changes FROM social_accounts WHERE user_id = ? AND platform = 'youtube'").get(a.id) });
  const again = () => db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  const tokenBefore = db.prepare("SELECT access_token FROM oauth_tokens").get().access_token;

  const red = fakeFetch(ytRoutes([["https://oauth2.googleapis.com/token", [400, { error: "invalid_grant", error_description: "Token has been expired or revoked." }]]]));
  assert.deepEqual(await syncDue(env, red), { ...ZERO, failed: 1 });
  assert.equal(red.calls.length, 1); // yalnız token ucu
  assert.deepEqual(row(), { status: "error", error: "reauth_required", sync_changes: 0 });
  assert.equal(db.prepare("SELECT access_token FROM oauth_tokens").get().access_token, tokenBefore); // token satırına dokunulmaz
  // Log: platform, kod ve sağlayıcının kodu; e-posta, kullanıcı adı, kanal kimliği, token yok
  const l = loglar.filter(x => x.startsWith("sync "));
  assert.deepEqual(l, ["sync youtube reauth_required 400:invalid_grant"]);
  assert.ok(!loglar.some(x => /kanal-sahibi|UC1|eski|youtube-access|youtube-refresh/.test(x)), loglar.join("\n"));

  // Sonraki saatlik tur (vade gelse bile): status 'connected' değil → seçilmez, sağlayıcıya istek yok
  again();
  const idle = fakeFetch(ytRoutes());
  assert.deepEqual(await syncDue(env, idle), ZERO);
  assert.equal(idle.calls.length, 0);
  // syncDueDeyim (cron17b) adayları da boş: saatlik turda YouTube denemesi kalkar
  const { syncDueDeyim } = await import("./oauth.js");
  assert.deepEqual((await syncDueDeyim(env).all()).results, []);

  // Panel: hata satırı nedeniyle (ham sağlayıcı kodu dönmez)
  const yt = (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "youtube");
  assert.equal(yt.status, "error");
  assert.equal(yt.reason, "reauth_required");
  assert.ok(!JSON.stringify(yt).includes("invalid_grant"));
  // Eski gönderiler ve gönderi kitlesi HTTP uçları: bağlı değil gibi (409 not_connected), sağlayıcıya gidilmez
  assert.deepEqual(fail(await call("POST", "/app/posts/older", { token: a.token, body: { platform: "youtube" } })), [409, "not_connected"]);

  // Yeniden bağlama (OAuth geri dönüşü, finishOAuth): connected, error NULL, vade NULL (hemen senkron), sayaç 0.
  // Token satırına dokunulmadığı için önceden verilmiş yükleme izni yeniden bağlanırken yine istenir (startOAuth verilenKapsam)
  db.prepare("UPDATE oauth_tokens SET scope = ? WHERE platform = 'youtube'").run("https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload");
  const bas = await call("POST", "/app/connect", { token: a.token, body: { platform: "youtube", izin: [] } });
  assert.equal(bas.status, 200);
  assert.ok(new URL(bas.body.url).searchParams.get("scope").split(" ").includes("https://www.googleapis.com/auth/youtube.upload"));
  const ticket = await land(env, await start(call, a.token, "youtube"), "youtube");
  net = fakeFetch(ytRoutes());
  assert.equal((await finish(call, a.token, ticket)).status, 200);
  assert.deepEqual(row(), { status: "connected", error: null, sync_changes: 0 });
  assert.equal(due(db, a.id, "youtube"), null);
  const yt2 = (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "youtube");
  assert.deepEqual([yt2.status, "reason" in yt2], ["connected", false]);
  const ok = fakeFetch(ytRoutes());
  const r = await syncDue(env, ok);
  assert.equal(r.synced, 1, JSON.stringify(r));
});

test("ytreauth syncDue: geçici hatalar (5xx, 429, ağ) eski yol — bağlı kalır, ~6 saat sonra yeniden; panel nedeni 'sync'", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  const row = () => ({ ...db.prepare("SELECT status, error FROM social_accounts WHERE user_id = ? AND platform = 'youtube'").get(a.id) });
  const reset = () => {
    db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes')").run();
    db.prepare("UPDATE social_accounts SET next_sync_at = NULL, error = NULL, status = 'connected' WHERE user_id = ?").run(a.id);
  };
  const TOK = "https://oauth2.googleapis.com/token";
  for (const [ad, yanit, kod] of [
    ["503", [503, { error: { code: 503, message: "backend" } }], "503:503"],
    ["429", [429, { error: { code: 429, message: "rate" } }], "429:429"],
    ["invalid_client (bizim yapılandırmamız)", [401, { error: "invalid_client", error_description: "x" }], "401:invalid_client"],
  ]) {
    reset();
    assert.deepEqual(await syncDue(env, fakeFetch(ytRoutes([[TOK, yanit]]))), { ...ZERO, failed: 1 }, ad);
    assert.deepEqual(row(), { status: "connected", error: kod }, ad);
    near(due(db, a.id, "youtube"), 355);
    const yt = (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "youtube");
    assert.deepEqual([yt.status, yt.reason], ["error", "sync"], ad);
  }
  // Ağ hatası (fetch atar): ProviderError değil, "sync" yazılır, bağlı kalır
  reset();
  const ag = async () => { throw new TypeError("network"); };
  assert.deepEqual(await syncDue(env, ag), { ...ZERO, failed: 1 });
  assert.deepEqual(row(), { status: "connected", error: "sync" });
  // Ölçüm ucunun 401'i (yenileme başarılı, erişim reddedildi) kalıcı sayılmaz: sonraki yenileme karar verir
  reset();
  const yasak = fakeFetch(ytRoutes([[`${YT}/channels?`, [401, { error: { code: 401, message: "Invalid Credentials" } }]]]));
  assert.deepEqual(await syncDue(env, yasak), { ...ZERO, failed: 1 });
  assert.deepEqual(row(), { status: "connected", error: "401:401" });
});

test("ytreauth: karşılaştır-yaz korunur — yenileme reddedilirken token başka yolla değiştiyse hesap düşmez ('changed')", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...YT_ENV, ...TT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  for (const [p, ext, url] of [["youtube", "UC1", "https://oauth2.googleapis.com/token"], ["tiktok", "tt-1", `${TT}/oauth/token/`]]) {
    await seed(db, env, a.id, p, ext);
    db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes') WHERE platform = ?").run(p);
    const yeni = await encrypt(env, `${p}-baska-yol`);
    const f = fakeFetch([[url, () => {
      db.prepare("UPDATE oauth_tokens SET access_token = ? WHERE platform = ?").run(yeni, p); // TikTok refresh token'ı döndürür: eskisi reddedilir
      return [400, { error: "invalid_grant", error_description: "x" }];
    }]]);
    await assert.rejects(syncAccount(env, a.id, p, f), coded("changed"), p);
    assert.deepEqual({ ...db.prepare("SELECT status, error FROM social_accounts WHERE platform = ?").get(p) }, { status: "connected", error: null }, p);
    // Bağ koparıldıysa da yazılmaz
    db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes') WHERE platform = ?").run(p);
    const kop = fakeFetch([[url, () => {
      db.prepare("UPDATE social_accounts SET status = 'revoked', external_id = NULL WHERE platform = ?").run(p);
      return [400, { error: "invalid_grant", error_description: "x" }];
    }]]);
    await assert.rejects(syncAccount(env, a.id, p, kop), coded("changed"), p);
    assert.deepEqual({ ...db.prepare("SELECT status, error FROM social_accounts WHERE platform = ?").get(p) }, { status: "revoked", error: null }, p);
  }
});

test("ytreauth: TikTok, Instagram ve LinkedIn eşdeğerleri; YouTube'da kayıtlı refresh token yoksa da kalıcı", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...ALL, ...LI_ENV });
  const a = await join("brand", "a@x.co");
  const st = p => ({ ...db.prepare("SELECT status, error FROM social_accounts WHERE platform = ?").get(p) });
  const kopar = p => db.prepare("UPDATE social_accounts SET status = 'connected', error = NULL WHERE platform = ?").run(p);
  const bayat = p => db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes') WHERE platform = ?").run(p);
  const taze = p => db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '+30 days') WHERE platform = ?").run(p);

  // TikTok: token ucu invalid_grant → art arda ikinci turda kalıcı (IKI_TUR, inceleme B4); ölçüm ucunun access_token_invalid'i → geçici
  await seed(db, env, a.id, "tiktok", "tt-1");
  bayat("tiktok");
  const ttRed = () => fakeFetch(ttRoutes([[`${TT}/oauth/token/`, [400, { error: "invalid_grant", error_description: "Refresh token is invalid or expired.", log_id: "x" }]]]));
  await assert.rejects(syncAccount(env, a.id, "tiktok", ttRed()), coded("400:invalid_grant"));
  assert.deepEqual(st("tiktok"), { status: "connected", error: "400:invalid_grant" });
  assert.equal((await listConnections(env, a.id, "brand")).find(c => c.platform === "tiktok").reason, "sync");
  await assert.rejects(syncAccount(env, a.id, "tiktok", ttRed()), e => e.code === "reauth_required" && e.detail === "400:invalid_grant");
  assert.deepEqual(st("tiktok"), { status: "error", error: "reauth_required" });
  // Yarış (B4): kuyruk yenilemiş ama D1'ye henüz yazmamışken senkron eski refresh token'la invalid_grant alır → hesap düşmez;
  // kuyruğun yazdığı geçerli token'la sonraki tur başarılı, hata silinir
  kopar("tiktok"); bayat("tiktok");
  await assert.rejects(syncAccount(env, a.id, "tiktok", ttRed()), coded("400:invalid_grant"));
  db.prepare("UPDATE oauth_tokens SET access_token = ?, expires_at = datetime('now', '+1 days') WHERE platform = 'tiktok'").run(await encrypt(env, "tt-kuyruk-yeni"));
  await syncAccount(env, a.id, "tiktok", fakeFetch(ttRoutes()));
  assert.deepEqual(st("tiktok"), { status: "connected", error: null });
  kopar("tiktok"); taze("tiktok");
  await assert.rejects(syncAccount(env, a.id, "tiktok", fakeFetch(ttRoutes([[`${TT}/user/info/`, [401, { error: { code: "access_token_invalid", message: "" } }]]]))), coded("401:access_token_invalid"));
  assert.deepEqual(st("tiktok"), { status: "connected", error: "401:access_token_invalid" });

  // Instagram: 190 (yenilemede de ölçümde de) kalıcı; alt kod 459 geçici
  await seed(db, env, a.id, "instagram", "1784");
  taze("instagram");
  const ig190 = sub => [400, { error: { message: "Error validating access token", type: "OAuthException", code: 190, ...(sub ? { error_subcode: sub } : {}) } }];
  await assert.rejects(syncAccount(env, a.id, "instagram", fakeFetch(igRoutes([[`${IGV}/me?`, ig190(459)]]))), coded("400:190"));
  assert.deepEqual(st("instagram"), { status: "connected", error: "400:190" });
  await assert.rejects(syncAccount(env, a.id, "instagram", fakeFetch(igRoutes([[`${IGV}/me?`, ig190(463)]]))), coded("reauth_required"));
  assert.deepEqual(st("instagram"), { status: "error", error: "reauth_required" });
  kopar("instagram"); bayat("instagram");
  await assert.rejects(syncAccount(env, a.id, "instagram", fakeFetch(igRoutes([["https://graph.instagram.com/refresh_access_token?", ig190(null)]]))), coded("reauth_required"));
  assert.deepEqual(st("instagram"), { status: "error", error: "reauth_required" });

  // LinkedIn: ölçüm ucunun 401'i (yenileme yok) kalıcı; 500 geçici
  await seed(db, env, a.id, "linkedin", "li-id-1");
  taze("linkedin");
  await assert.rejects(syncAccount(env, a.id, "linkedin", fakeFetch(liRoutes([[LI_ME, [500, { message: "Internal", status: 500 }]]]))), coded("500:http"));
  assert.deepEqual(st("linkedin"), { status: "connected", error: "500:http" });
  await assert.rejects(syncAccount(env, a.id, "linkedin", fakeFetch(liRoutes([[LI_ME, [401, { message: "The token used in the request has been revoked by the user", serviceErrorCode: 65601, status: 401 }]]]))), coded("reauth_required"));
  assert.deepEqual(st("linkedin"), { status: "error", error: "reauth_required" });

  // YouTube: kayıtlı refresh token yok → yenilenemez, ağa çıkmadan kalıcı
  await seed(db, env, a.id, "youtube", "UC1");
  db.prepare("UPDATE oauth_tokens SET refresh_token = NULL WHERE platform = 'youtube'").run();
  bayat("youtube");
  const yok = fakeFetch(ytRoutes());
  await assert.rejects(syncAccount(env, a.id, "youtube", yok), e => e.code === "reauth_required" && e.detail === "no_refresh_token");
  assert.equal(yok.calls.length, 0);
  assert.deepEqual(st("youtube"), { status: "error", error: "reauth_required" });
});

test("ytreauth listConnections: hatalı satırın nedeni — yeni kod, yayından önce kayıtlı eski kod (400:invalid_grant) ve öteki hatalar", async () => {
  const { db, env, join } = await setup({ ...ALL, ...LI_ENV });
  const a = await join("brand", "a@x.co");
  const ins = db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status, error) VALUES (?, ?, ?, ?, ?, ?)");
  const durum = async (p, status, error) => {
    db.prepare("DELETE FROM social_accounts WHERE platform = ?").run(p);
    ins.run(a.id, p, "h", "x-1", status, error);
    const r = (await listConnections(env, a.id, "brand")).find(c => c.platform === p);
    return [r.status, r.reason];
  };
  assert.deepEqual(await durum("youtube", "error", "reauth_required"), ["error", "reauth_required"]);
  // Canlıdaki iki YouTube hesabı yayından hemen sonra (cron onları henüz düşürmeden): connected + eski kod → panel yine "yeniden bağla"
  assert.deepEqual(await durum("youtube", "connected", "400:invalid_grant"), ["error", "reauth_required"]);
  assert.deepEqual(await durum("linkedin", "connected", "no_refresh"), ["error", "reauth_required"]);
  assert.deepEqual(await durum("tiktok", "error", "account_changed"), ["error", "account_changed"]);
  assert.deepEqual(await durum("youtube", "connected", "503:503"), ["error", "sync"]);
  // Instagram 190 (alt kod 459/464) ve TikTok'un ilk invalid_grant'ı bağlı satırda: sunucu hâlâ deniyor → "sync" (inceleme B5, B4)
  assert.deepEqual(await durum("instagram", "connected", "400:190"), ["error", "sync"]);
  assert.deepEqual(await durum("instagram", "error", "reauth_required"), ["error", "reauth_required"]);
  assert.deepEqual(await durum("tiktok", "connected", "400:invalid_grant"), ["error", "sync"]);
  assert.deepEqual(await durum("youtube", "connected", null), ["connected", undefined]);
});

// ---- synctik: senkron parçaları (tik başına bir hesabın bir parçası; imleç next_sync_at'in milisaniye hanesinde) ----
test("synctik parça imleci: next_sync_at'in milisaniye hanesi; imleçsiz ya da geçersiz → platformun ilk parçası; gönderisiz yalnız ölçüm", () => {
  assert.deepEqual(["2026-12-26 10:40:00.002", "2026-12-26 10:40:00.050", "2026-12-26 10:40:00.051", "2026-12-26 10:40:00", null, undefined, "", "2026-12-26T10:40:00.002Z", "x.002"].map(parcaNo),
    [2, 50, 51, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(parcaOf("instagram", 0), { tur: "liste", k: 1 });
  assert.deepEqual(parcaOf("instagram", 3), { tur: "liste", k: 3 });
  // Instagram ölçümü gönderiler açıkken (synctik4) dört parça: o1 (50) → o1b (67) → o2 (52) → k (53); synctik5: o1b → o1c (68) → o2;
  // gönderisiz tek parça
  assert.deepEqual([PARCA_OLCUM, PARCA_O1B, PARCA_O1C, PARCA_O2, PARCA_KITLE].map(k => parcaOf("instagram", k)),
    [{ tur: "olcum1", k: 50 }, { tur: "olcum1", k: 67, d: 1 }, { tur: "olcum1", k: 68, d: 2 }, { tur: "olcum2", k: 52 }, { tur: "kitle", k: 53 }]);
  assert.deepEqual([PARCA_OLCUM, PARCA_O1B, PARCA_O1C].map(k => parcaKod(parcaOf("instagram", k))), ["o1", "o1b", "o1c"]);
  assert.deepEqual([PARCA_O1C].map(k => parcaOf("instagram", k, false)), [{ tur: "olcum", k: 50 }]);
  assert.deepEqual([PARCA_O1C].map(k => parcaOf("tiktok", k)), [{ tur: "liste", k: 1 }], "o1c yalnız Instagram'da");
  assert.deepEqual([PARCA_OLCUM, PARCA_O2, PARCA_KITLE].map(k => parcaOf("instagram", k, false)), [0, 0, 0].map(() => ({ tur: "olcum", k: 50 })));
  assert.deepEqual([PARCA_O2, PARCA_KITLE].map(k => parcaOf("tiktok", k)), [{ tur: "liste", k: 1 }, { tur: "liste", k: 1 }], "o2/k yalnız Instagram'da");
  assert.deepEqual([[{ tur: "liste", k: 2 }, { more: true }], [{ tur: "liste", k: 3 }, {}], [{ tur: "olcum1", k: 50 }], [{ tur: "olcum1", k: 67, d: 1 }], [{ tur: "olcum1", k: 68, d: 2 }], [{ tur: "olcum2", k: 52 }], [{ tur: "kitle", k: 53 }],
    [{ tur: "olcum", k: 50 }, { li: true }], [{ tur: "olcum", k: 50 }], [{ tur: "li", k: 51 }]].map(([pc, o]) => sonrakiParca(pc, o)), [3, 50, 67, 68, 52, 53, null, null, null, null]);
  // synctik inceleme 2: YouTube ölçümü o (kanal) → v1 → (ikinci yarı varsa) v2. synctik3 LinkedIn: o (ilk toplam grubu) → ob (60) → sk (62,
  // künye) → (sayfa varsa) s (63) → (ikinci sayfa varsa) s2 (64) → (elle eklenen varsa) li
  assert.deepEqual([[{ tur: "kanal", k: 50 }], [{ tur: "video1", k: 54 }, { more: true }], [{ tur: "video1", k: 54 }], [{ tur: "video2", k: 55 }, { more: true }],
    [{ tur: "toplam", k: 50 }], [{ tur: "toplam", k: 60, g: 1 }], [{ tur: "kunye", k: 62 }, { more: true }], [{ tur: "kunye", k: 62 }, { li: true }], [{ tur: "kunye", k: 62 }],
    [{ tur: "sirket", k: 63 }, { li: true }], [{ tur: "sirket", k: 63 }], [{ tur: "sirket", k: 63 }, { ikinci: true, li: true }],
    [{ tur: "sirket2", k: 64 }, { li: true }], [{ tur: "sirket2", k: 64 }, { ikinci: true }]].map(([pc, o]) => sonrakiParca(pc, o)), [54, 55, null, null, 60, 62, 63, 51, null, 51, null, 64, 51, null]);
  assert.deepEqual([PARCA_OLCUM, PARCA_TOPLAM + 1, PARCA_KUNYE].map(k => parcaOf("linkedin", k)), [{ tur: "toplam", k: 50 }, { tur: "toplam", k: 60, g: 1 }, { tur: "kunye", k: 62 }]);
  assert.deepEqual([{ tur: "toplam", k: 60, g: 1 }, { tur: "kunye", k: 62 }].map(parcaKod), ["ob", "sk"]);
  assert.deepEqual(parcaOf("linkedin", PARCA_SIRKET2), { tur: "sirket2", k: PARCA_SIRKET2 });
  assert.deepEqual([PARCA_OLCUM, PARCA_V1, PARCA_V2].map(k => parcaOf("youtube", k)), [{ tur: "kanal", k: 50 }, { tur: "video1", k: 54 }, { tur: "video2", k: 55 }]);
  assert.deepEqual([PARCA_OLCUM, PARCA_V1].map(k => parcaOf("youtube", k, false)), [0, 0].map(() => ({ tur: "olcum", k: 50 })), "gönderisiz YouTube tek ölçüm");
  assert.deepEqual([PARCA_V1, PARCA_SIRKET].map(k => parcaOf("instagram", k)), [{ tur: "liste", k: 1 }, { tur: "liste", k: 1 }], "v1/s yalnız kendi platformunda");
  assert.deepEqual(parcaOf("instagram", 99), { tur: "liste", k: 1 }, "tanınmayan imleç baştan");
  assert.deepEqual(parcaOf("instagram", PARCA_LI), { tur: "liste", k: 1 }, "li yalnız LinkedIn'de");
  assert.deepEqual(parcaOf("instagram", 2, false), { tur: "olcum", k: PARCA_OLCUM }, "gönderisiz: yalnız ölçüm (eski tek parça gibi)");
  assert.deepEqual(parcaOf("tiktok", 6), { tur: "liste", k: 1 }, "TikTok en çok 5 dilim");
  assert.deepEqual(parcaOf("linkedin", 0), { tur: "toplam", k: PARCA_OLCUM });
  assert.deepEqual(parcaOf("linkedin", PARCA_SIRKET), { tur: "sirket", k: PARCA_SIRKET });
  assert.deepEqual(parcaOf("linkedin", PARCA_LI), { tur: "li", k: PARCA_LI });
  assert.deepEqual([0, PARCA_LI, PARCA_SIRKET].map(k => parcaOf("linkedin", k, false)), [0, 0, 0].map(() => ({ tur: "olcum", k: PARCA_OLCUM })), "gönderisiz LinkedIn eski tek ölçüm");
  assert.deepEqual([{ tur: "liste", k: 2 }, { tur: "olcum", k: 50 }, { tur: "olcum1", k: 50 }, { tur: "olcum2", k: 52 }, { tur: "kitle", k: 53 }, { tur: "li", k: 51 },
    { tur: "kanal", k: 50 }, { tur: "video1", k: 54 }, { tur: "video2", k: 55 }, { tur: "toplam", k: 50 }, { tur: "sirket", k: 63 }, { tur: "sirket2", k: 64 }].map(parcaKod),
  ["l2", "o", "o1", "o2", "k", "li", "o", "v1", "v2", "o", "s", "s2"]);
  // Dilim sayısı listenin tavanından (Instagram/YouTube 200, TikTok 100); imleç 3 hane, ölçüm ve li numaraları dilimlerle çakışmaz
  // synctik5: Instagram dilimi 10 (15'te soğuk yalıtımda çöp toplama) → en çok 20 dilim
  assert.deepEqual(["instagram", "tiktok", "youtube"].map(LISTE_PARCA_EN_COK), [20, 5, 14]);
  assert.deepEqual(PARCA_N, { instagram: 10, tiktok: 20, youtube: 15 });
  assert.ok(Math.max(...["instagram", "tiktok", "youtube"].map(LISTE_PARCA_EN_COK)) < PARCA_OLCUM);
  const sirketNo = [0, 1].flatMap(d => [sirketParca(0, d), sirketParca(1, d)]);
  const nolar = [PARCA_OLCUM, PARCA_LI, PARCA_O2, PARCA_O1B, PARCA_O1C, PARCA_KITLE, PARCA_V1, PARCA_V2, ...sirketNo, PARCA_KUNYE, ...Array.from({ length: LI_TOPLAM_SAYI - 1 }, (_, g) => PARCA_TOPLAM + 1 + g)];
  assert.equal(new Set(nolar).size, nolar.length);
  // Kira imleci (parça + KIRA_EK) devam imleciyle çakışmaz, 3 haneye sığar (inceleme 3)
  assert.ok(Math.max(...nolar) < KIRA_EK && KIRA_EK + Math.max(...nolar) < 1000);
  // Parça maliyeti (en kötü istek): her parça cron bütçesine (40) tek başına sığar
  for (const p of ["instagram", "tiktok", "youtube"]) for (let k = 1; k <= LISTE_PARCA_EN_COK(p); k++) assert.ok(parcaCost(p, { tur: "liste", k }) <= 40, `${p} l${k}`);
  for (const p of SYNCED) assert.ok(parcaCost(p, { tur: "olcum", k: PARCA_OLCUM }) <= 40, p);
  assert.ok(parcaCost("linkedin", { tur: "li", k: PARCA_LI }) <= 40);
  assert.deepEqual(["olcum1", "olcum2", "kitle"].map(tur => parcaCost("instagram", { tur })), [12, 20, 10]);
  // synctik inceleme 2: YouTube ölçümü 29 → o 13 + v1/v2 10'ar; LinkedIn ölçümü 24 → o 12 + s/s2 (gönderisiz kipte eski tek parça);
  // synctik2: s/s2 sayfanın ilk gönderi dilimi 7 (kimlik + yetki + ad + takipçi + liste + 2 istatistik), sonraki dilimler 5
  assert.deepEqual(["kanal", "video1", "video2", "olcum"].map(tur => parcaCost("youtube", { tur })), [13, 10, 10, 29]);
  // synctik3: o 7 (kimlik + takipçi + 5 toplam), ob 6 (kimlik + 5), sk 5 (kimlik + yetki + ad + 2 takipçi), her gönderi dilimi 5
  assert.deepEqual(["sirket", "sirket2", "olcum", "li", "kunye"].map(tur => parcaCost("linkedin", { tur })), [5, 5, 24, 6, 5]);
  assert.deepEqual([PARCA_OLCUM, PARCA_TOPLAM + 1].map(k => parcaCost("linkedin", parcaOf("linkedin", k))), [7, 6]);
  assert.deepEqual(sirketNo.map(k => parcaCost("linkedin", parcaOf("linkedin", k))), [5, 5, 5, 5]);
  // Gönderiler açıkken en ağır parça 20 istek (Instagram o2)
  const acik = SYNCED.flatMap(p => [0, 1, 2, PARCA_OLCUM, PARCA_LI, PARCA_O2, PARCA_KITLE, PARCA_V1, PARCA_V2, ...sirketNo, PARCA_KUNYE, PARCA_TOPLAM + 1, 14].map(k => parcaCost(p, parcaOf(p, k))));
  assert.equal(Math.max(...acik), 20);
  assert.ok(Number.isNaN(parcaCost("tiktok", { tur: "li", k: PARCA_LI })));
});

// Instagram listesi: limit ve imleci (o<ofset>) gerçekten uygulayan sahte; n gönderi (igm), son sayfada paging.next yok
const igOfset = (n, opt = {}) => [`${IGV}/me/media?`, u => {
  const q = new URL(u).searchParams;
  if (opt.hata?.(q)) return opt.hata(q);
  const off = q.has("after") ? Number(q.get("after").slice(1)) : 0, lim = Number(q.get("limit"));
  const end = Math.min(n, off + lim), more = end < n;
  return [200, { data: span(off, end, i => (q.get("fields") === "id" ? { id: `n${i}` } : igm(i))), paging: { cursors: { after: `o${end}` }, ...(more ? { next: "https://evil.test/next" } : {}) } }];
}];
const igIns = [`${IGV}/n`, u => [200, { data: [{ name: "views", total_value: { value: 1000 + Number(new URL(u).pathname.split("/")[2].slice(1)) } }] }]];
const imlec = (db, userId, p) => db.prepare("SELECT next_sync_at FROM social_accounts WHERE user_id = ? AND platform = ?").get(userId, p).next_sync_at;
const vadeli = (db, userId, p) => db.prepare("SELECT next_sync_at <= datetime('now') AS v FROM social_accounts WHERE user_id = ? AND platform = ?").get(userId, p).v === 1;

test("synctik Instagram: tik başına bir parça — 32 gönderi 4 liste dilimi (synctik5: 10 + 10 + 10 + 2) + ölçüm beş parça (o1, o1b, synctik5 o1c, o2, k); ölçüm o2'de, kitle ve NEXT.ok k'de; her parça kendi bütçesinde; turun ortası kimlik istemez", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = async (beklenen, posts) => {
    const f = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)]));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.deepEqual(r.iz, [beklenen]);
    assert.equal(r.pl, "ig");
    assert.ok(f.calls.length <= r.sub, `${beklenen}: ${f.calls.length} istek ≤ ${r.sub}`);
    assert.ok(r.d1 <= 1 + SYNC_D1, `${beklenen}: ${r.d1} D1`);
    assert.equal(count(db, "posts"), posts);
    return { r, f };
  };
  let { r, f } = await tik("l1>l2", 10);
  assert.deepEqual([r.synced, r.ara], [0, 1]);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), 2);
  assert.ok(vadeli(db, a.id, "instagram"), "sıradaki parça hemen vadeli (sonraki tik)");
  // Hiç ölçümü olmayan hesap: l1 profilin takipçisiyle geçici satır (inceleme 4); ortalamalar ölçüm parçasında
  const olc = () => ({ ...db.prepare("SELECT followers, avg_views, avg_likes, posts_sampled, audience FROM metric_snapshots ORDER BY id DESC").get() });
  assert.deepEqual(olc(), { followers: 5400, avg_views: null, avg_likes: null, posts_sampled: null, audience: null });
  // Turun başı (t0) parçalar arası değerde kalır: ok vadesi ondan sayılır (inceleme 1)
  const t0 = imlec(db, a.id, "instagram").slice(0, 19);
  assert.deepEqual(lists(f), ["id,like_count,comments_count,permalink,timestamp,media_type,media_product_type,caption,media_url,thumbnail_url,is_comment_enabled"]);
  assert.equal(insightsOf(f).length, 0, "liste parçasında insights yok");
  // Liste dilimindeki gönderinin günlük ölçümü (beğeni/yorum) yazılır, izlenme ölçüm parçasında
  assert.deepEqual(snapsOf(db, "https://www.instagram.com/p/N3/"), [{ at: today(), likes: 3, comments: 1, views: null, reach: null }]);
  ({ r, f } = await tik("l2>l3", 20));
  // synctik4: turun ortası (l2) kimlik (profil) istemez
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length, 0, "l2'de kimlik isteği yok");
  // önceki 10 gönderi yalnız kimlik alanıyla atlanır (tek istek), dilim oradan
  assert.deepEqual(f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).map(c => { const q = new URL(c.url).searchParams; return [q.get("fields") === "id", q.get("limit"), q.get("after")]; }),
    [[true, "10", null], [false, "10", "o10"]]);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), 3);
  ({ r, f } = await tik("l3>l4", 30));
  ({ r, f } = await tik("l4>o1", 32));
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), PARCA_OLCUM);
  assert.equal(imlec(db, a.id, "instagram").slice(0, 19), t0, "parçalar arası değer turun başı");
  assert.equal(count(db, "metric_snapshots"), 1);
  const ig = i => JSON.parse(db.prepare("SELECT audience FROM posts WHERE url = ?").get(`https://www.instagram.com/p/N${i}/`).audience || "{}").ig;
  // o1: son 12 (yalnız sayı alanları) + ilk 4'ün insights'ı → gönderi kitlesi ve günün izlenmesi; ölçüm yok (synctik4: üçte bir, kimliksiz)
  ({ r, f } = await tik("o1>o1b", 32));
  assert.deepEqual(insightsOf(f), span(0, 4, i => `n${i}`));
  assert.ok(f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).every(c => new URL(c.url).searchParams.get("limit") === "12"));
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length, 0, "o1'de kimlik isteği yok");
  assert.deepEqual([ig(3)?.views, ig(4)], [1003, undefined]);
  assert.equal(count(db, "metric_snapshots"), 1);
  // o1b: sonraki 4
  ({ r, f } = await tik("o1b>o1c", 32));
  assert.deepEqual(insightsOf(f), span(4, 8, i => `n${i}`));
  assert.deepEqual([ig(7)?.views, ig(8)], [1007, undefined]);
  assert.equal(count(db, "metric_snapshots"), 1);
  // synctik5 o1c: son 4 (kimliksiz)
  ({ r, f } = await tik("o1c>o2", 32));
  assert.deepEqual(insightsOf(f), span(8, 12, i => `n${i}`));
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length, 0, "o1c'de kimlik isteği yok");
  assert.deepEqual([ig(11)?.views, ig(12)], [1011, undefined]);
  assert.equal(count(db, "metric_snapshots"), 1);
  // önceki günün ölçümü ve kitlesi (o2'nin yazdığı ölçüm k'ye kadar onu taşır); bugünkü geçici satır kalkar
  db.prepare("DELETE FROM metric_snapshots").run();
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers, audience, taken_at) SELECT id, 'oauth', 1, '{\"eski\":1}', datetime('now', '-1 days') FROM social_accounts").run();
  // o2: ortalama 12 gönderiden (synctik5: izlenmelerin hepsi D1'den, insights yok) → ölçüm, kitle bir öncekinden; takipçi için kimlikli
  ({ r, f } = await tik("o2>k", 32));
  assert.deepEqual(insightsOf(f), [], "synctik5: o2'de insights yok (12'si de D1'de)");
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length, 1, "o2 kimlikli (takipçi)");
  assert.deepEqual(olc(), { followers: 5400, avg_views: avgOf(span(0, 12, i => 1000 + i)), avg_likes: avgOf(span(0, 12, i => i)), posts_sampled: 12, audience: '{"eski":1}' });
  assert.equal(count(db, "metric_snapshots"), 2);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), PARCA_KITLE);
  // k: kitle (8 kırılım) → turun ölçümüne; kitle yoksa (100'den az takipçi) NULL, tek parçadaki gibi; NEXT.ok
  ({ r, f } = await tik("k>ok", 32));
  assert.deepEqual([r.synced, r.ara], [1, 0]);
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me/insights?`)).length, 8);
  // synctik4 inceleme 2: kırılımlar hata döndü (100'den az takipçi: Instagram kitleyi vermez) → kimlik yoklanır (1 istek; eski parçanın
  // kimlik isteği kadar), kitle yine NULL; hatasız kitlede yoklama yok (aşağıdaki "synctik4 kimliksiz parçada geçici hata" testi)
  assert.equal(f.calls.length, 9, "k: 8 kırılım + kimlik yoklaması");
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length, 1);
  assert.equal(olc().audience, null);
  assert.equal(count(db, "metric_snapshots"), 2);
  near(due(db, a.id, "instagram"), 1435);
  assert.equal(imlec(db, a.id, "instagram").length, 19, "tur bitti: imleçsiz vade");
  assert.equal(db.prepare("SELECT datetime(?, '+1435 minutes', '+1 seconds') AS v").get(t0).v, imlec(db, a.id, "instagram"), "ok vadesi turun başından");
  // Son 12 gönderinin izlenmesi ve kitlesi ölçüm parçalarında; eskilerin kitlesi yok
  assert.deepEqual(snapsOf(db, "https://www.instagram.com/p/N3/"), [{ at: today(), likes: 3, comments: 1, views: 1003, reach: null }]);
  assert.deepEqual(snapsOf(db, "https://www.instagram.com/p/N9/"), [{ at: today(), likes: 9, comments: 1, views: 1009, reach: null }]);
  assert.deepEqual([ig(11)?.views, ig(12)], [1011, undefined]);
  // Vadesi gelmeyen hesap: sonraki tik yalnız vade sorgusu
  const g = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)]));
  const bos = await syncDueTam(env, g, { parca: 1, max: 1 });
  assert.deepEqual([bos.iz, bos.d1, g.calls.length], [[], 1, 0]);
});
const avgOf = xs => Math.round(xs.reduce((x, y) => x + y, 0) / xs.length);

// synctik5: Instagram dilimi 10 < SAMPLE (12): son gönderiler l1 (0..9) ve l2'ye (10, 11) yayılır. Günlük ölçüm (postWrites recent) eskisi gibi
// listenin ilk 12'sinde; 12+ haftada bir (son 7 günde ölçümü varsa yazılmaz). Eski 15'lik l1 de 0..11'i günlük, 12..14'ü haftalık yazardı
test("synctik5 Instagram: 10'luk dilimde son 12 gönderinin günlük ölçümü l1 + l2'de (10, 11 günlük; 12+ haftalık), eski 15'lik dilimle aynı", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = async () => (await syncDueTam(env, fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 })).iz[0];
  assert.deepEqual([await tik(), await tik()], ["l1>l2", "l2>l3"]);
  assert.equal(count(db, "posts"), 20);
  // Dünkü ölçümler (bugün yok); imleç yeniden l2: l2 aynı gün tekrar koşar
  db.prepare("UPDATE post_snaps SET at = date('now', '-1 days')").run();
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.002'").run();
  assert.equal(await tik(), "l2>l3");
  const bugun = i => snapsOf(db, `https://www.instagram.com/p/N${i}/`).some(x => x.at === today());
  assert.deepEqual(span(10, 20, bugun), [true, true, false, false, false, false, false, false, false, false]);
  // l1 aynı gün tekrar: 0..9 günlük (hepsi son 12'de)
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.001'").run();
  assert.equal(await tik(), "l1>l2");
  assert.ok(span(0, 10, bugun).every(Boolean));
  // l3 (20..29) son 12'nin dışında: haftalık (dünkü ölçümü olan yazılmaz)
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.003'").run();
  assert.equal(await tik(), "l3>l4");
  assert.deepEqual(span(20, 30, i => snapsOf(db, `https://www.instagram.com/p/N${i}/`).length), span(20, 30, () => 1), "yeni gönderinin ilk ölçümü yazılır");
  db.prepare("UPDATE post_snaps SET at = date('now', '-1 days') WHERE post_id IN (SELECT id FROM posts WHERE url IN (" + span(20, 30, () => "?").join(", ") + "))")
    .run(...span(20, 30, i => `https://www.instagram.com/p/N${i}/`));
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.003'").run();
  assert.equal(await tik(), "l3>l4");
  assert.ok(span(20, 30, i => !bugun(i)).every(Boolean));
});

// synctik5 o1c: synctik4 kodunun yarım turu (o1b bitmiş, imleç 52 = o2) yeni kodda o2'den sürer; son üçte birin bugünkü izlenmesi D1'de yok,
// o2'de istenir (synctik4'ün o2'siyle aynı istekler ve ölçüm). 68 yalnız Instagram'da o1c; öbür platformlarda ve gönderisiz kipte ilk parça
test("synctik5 Instagram o1c eski imleci: synctik4'ün yarım turu (imleç 52) o2'den sürer, son üçte bir o2'de istenir; 68 yalnız Instagram'da", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = async () => { const f = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(12)])); return { iz: (await syncDueTam(env, f, { parca: 1, max: 1 })).iz[0], f }; };
  for (const iz of ["l1>l2", "l2>o1", "o1>o1b", "o1b>o1c"]) assert.equal((await tik()).iz, iz);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), PARCA_O1C, "yeni kodda o1b'den sonra o1c");
  // synctik4 kodu o1b'den sonra 52 (o2) yazardı
  db.prepare(`UPDATE social_accounts SET next_sync_at = substr(next_sync_at, 1, 19) || '.0${PARCA_O2}'`).run();
  const { iz, f } = await tik();
  assert.equal(iz, "o2>k");
  assert.deepEqual(insightsOf(f), span(8, 12, i => `n${i}`), "son üçte bir o2'de (synctik4'teki gibi)");
  assert.deepEqual({ ...db.prepare("SELECT avg_views, posts_sampled FROM metric_snapshots ORDER BY id DESC").get() }, { avg_views: avgOf(span(0, 12, i => 1000 + i)), posts_sampled: 12 });
  assert.deepEqual(["tiktok", "youtube"].map(p => parcaOf(p, PARCA_O1C)), [{ tur: "liste", k: 1 }, { tur: "liste", k: 1 }]);
  assert.deepEqual(parcaOf("linkedin", PARCA_O1C), { tur: "toplam", k: PARCA_OLCUM });
  assert.ok(PARCA_O1C < KIRA_EK && PARCA_O1C > LISTE_PARCA_EN_COK("instagram"));
});

// synctik5: eski (15'lik) liste imleci yeni kodda aynı numarayla sürer, daha önceki bir gönderiden: örtüşür, boşluk yok (eski l3 = 30..44,
// yeni l3 = 20..29, l4 30..; 20..29 eski l2'de zaten yazılmıştı). Tavan aynı (200): eski en büyük imleç (14) yeni kodda da geçerli dilim.
// synctik5 inceleme 5: yarım eski tur (eski l1 + l2 = 0..29 yazılmış, imleç 3) yeni kodda uçtan uca sürer
test("synctik5 Instagram eski 15'lik liste imleci: aynı numarayla daha önceden sürer (örtüşme, boşluk yok); eski en büyük imleç geçerli", async t => {
  for (let k = 1; k <= 14; k++) assert.deepEqual(parcaOf("instagram", k), { tur: "liste", k });
  assert.deepEqual(parcaOf("instagram", 20), { tur: "liste", k: 20 });
  assert.deepEqual(parcaOf("instagram", 21), { tur: "liste", k: 1 }, "tavanı aşan imleç baştan");
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = async () => { const f = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)])); return { iz: (await syncDueTam(env, f, { parca: 1, max: 1 })).iz[0], f }; };
  // Eski kodun l1 + l2'si (0..14, 15..29) ile aynı durum: 0..29 yazılmış, ölçümleri dün; imleç 3 (eski l3 = 30..44)
  for (const iz of ["l1>l2", "l2>l3", "l3>l4"]) assert.equal((await tik()).iz, iz);
  assert.equal(count(db, "posts"), 30);
  db.prepare("UPDATE post_snaps SET at = date('now', '-1 days')").run();
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.003'").run();
  const bugun = i => snapsOf(db, `https://www.instagram.com/p/N${i}/`).some(x => x.at === today());
  // Yeni l3 20..29'dan sürer (örtüşme: yeni gönderi yok); 20..29 son 12'nin dışında, dünkü ölçümü olan yazılmaz (posts_recent 0)
  let { iz, f } = await tik();
  assert.equal(iz, "l3>l4");
  assert.equal(f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).map(c => new URL(c.url).searchParams).filter(q => q.get("fields") !== "id").map(q => q.get("after")).join(), "o20");
  assert.equal(count(db, "posts"), 30);
  assert.ok(span(0, 30, i => !bugun(i)).every(Boolean), "örtüşen dilim günlük ölçüm yazmaz");
  // Sonraki dilim kalan 30, 31'i yazar: boşluk yok, liste biter, ölçüm
  ({ iz, f } = await tik());
  assert.equal(iz, "l4>o1");
  assert.equal(count(db, "posts"), 32);
  assert.ok([30, 31].every(i => snapsOf(db, `https://www.instagram.com/p/N${i}/`).length === 1));
});

test("synctik Instagram: sayfa istenenden az dönerse atlama eksik kalanı atlamaz (dilim örtüşür, boşluk yok); liste tavanı 200 gönderi (synctik5: 20. dilim 10 gönderi)", async t => {
  t.mock.method(console, "log", () => {});
  const { fetchParca } = await import("./oauth.js");
  // Atlama sayfası 10 yerine 7 gönderi dönerse dilim 7'den başlar (örtüşme 3); synctik5: son gönderiler (ilk 12) dilimin gerçek başından:
  // 7..11 → 5
  const az = [`${IGV}/me/media?`, u => {
    const q = new URL(u).searchParams;
    if (q.get("fields") === "id") return [200, { data: span(0, 7, i => ({ id: `n${i}` })), paging: { cursors: { after: "o7" }, next: "x" } }];
    return igOfset(300)[1](u);
  }];
  const m = await fetchParca("instagram", "t", fakeFetch(igRoutes([az])), { tur: "liste", k: 2 });
  assert.deepEqual([m.posts[0].url, m.posts.length, m.more, m.posts_recent], ["https://www.instagram.com/p/N7/", 10, true, 5]);
  // 20. dilim: 190..199 (tavan 200), sonrası yok
  const f = fakeFetch(igRoutes([igOfset(300)]));
  const son = await fetchParca("instagram", "t", f, { tur: "liste", k: 20 });
  assert.deepEqual([son.posts[0].url, son.posts.length, son.more, son.posts_recent], ["https://www.instagram.com/p/N190/", 10, false, 0]);
  const ls = f.calls.filter(c => c.url.startsWith(`${IGV}/me/media?`)).map(c => new URL(c.url).searchParams);
  assert.deepEqual(ls.map(q => [q.get("fields") === "id", q.get("limit")]), [[true, "50"], [true, "50"], [true, "50"], [true, "40"], [false, "10"]]);
  assert.ok(f.calls.length <= parcaCost("instagram", { tur: "liste", k: 20 }));
  // Liste atlama sırasında biterse boş dilim, more yok
  const kisa = await fetchParca("instagram", "t", fakeFetch(igRoutes([igOfset(15)])), { tur: "liste", k: 3 });
  assert.deepEqual([kisa.posts.length, kisa.more], [0, false]);
});

test("synctik: yarım tur hata/çakışma/yeniden bağlamada baştan başlar; kira başkasındaysa yazılmaz; kalıcı yetki hatası (REAUTH) parçada da hesabı düşürür", async t => {
  const logs = [];
  t.mock.method(console, "log", (...x) => logs.push(x.join(" ")));
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = async (routes = []) => syncDueTam(env, fakeFetch(igRoutes([...routes, IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
  const geri = () => db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || substr(next_sync_at, 20)").run();
  assert.deepEqual((await tik()).iz, ["l1>l2"]);
  // l2'de sağlayıcı hatası (geçici): NEXT.fail, imleçsiz; sonraki tur l1'den
  const r500 = await tik([[`${IGV}/me/media?`, [500, { error: { message: "x", code: 1 } }]]]);
  assert.deepEqual([r500.failed, r500.iz], [1, ["l2>x"]]);
  near(due(db, a.id, "instagram"), 355);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), 0);
  geri();
  assert.deepEqual((await tik()).iz, ["l1>l2"]);
  // yeniden bağlama (finishOAuth next_sync_at'i NULL yapar): yarım tur taşınmaz, l1'den
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  assert.deepEqual((await tik()).iz, ["l1>l2"]);
  // l2 sürerken kira başkasına geçer: dilim yazılmaz, changed; kira geri kurulmaz (synctik4: l2 kimliksiz, kira liste isteğinde düşer)
  const posts = count(db, "posts");
  const al = [`${IGV}/me/media?`, u => { db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')").run(); return igOfset(32)[1](u); }];
  const rc = await tik([al]);
  assert.deepEqual([rc.changed, rc.iz], [1, ["l2>x"]]);
  assert.equal(count(db, "posts"), posts);
  near(due(db, a.id, "instagram"), 15);
  // kimlik değişti (sağlayıcı başka hesap): NEXT.changed, imleçsiz. synctik4: kimliği turun ilk parçası (l1) doğrular
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.001'").run();
  const rk = await tik([[`${IGV}/me?`, [200, { user_id: "9999", username: "baska" }]]]);
  assert.deepEqual([rk.changed, rk.iz], [1, ["l1>x"]]);
  near(due(db, a.id, "instagram"), 55);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), 0);
  // kalıcı yetki hatası (Instagram 190) ölçüm parçasında: hesap error/REAUTH, bir daha seçilmez. synctik4: k kimliksiz; kitle isteğinin
  // 190'ı boş kitle sayılmaz, parçayı düşürür (bugünün kitlesi boşla ezilmez)
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.053', sync_changes = 0").run();
  const kitleOnce = db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC").get()?.audience ?? null;
  const rr = await tik([[`${IGV}/me/insights?`, [400, { error: { message: "expired", type: "OAuthException", code: 190, error_subcode: 463 } }]]]);
  assert.deepEqual([rr.failed, rr.iz], [1, ["k>x"]]);
  assert.equal(db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC").get()?.audience ?? null, kitleOnce, "kitle ezilmedi");
  assert.deepEqual({ ...db.prepare("SELECT status, error FROM social_accounts").get() }, { status: "error", error: REAUTH });
  assert.ok(logs.some(x => x.startsWith(`sync instagram ${REAUTH}`)), logs.join("\n"));
  const sonra = await tik();
  assert.deepEqual([sonra.iz, sonra.d1], [[], 1]);
});

test("synctik TikTok ve YouTube: liste dilimleri imleçle (TikTok önceki sayfalar yalnız kimlik + zaman; YouTube dilime yetecek kimlik sayfası), sonra ölçüm", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const tt = [];
  for (let i = 0; i < 6; i++) {
    const f = fakeFetch(ttRoutes([ttPages()]));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.ok(f.calls.length <= r.sub, `${r.iz} ${f.calls.length} ≤ ${r.sub}`);
    tt.push([r.iz[0], f.calls.filter(c => c.url.startsWith(`${TT}/video/list/`)).map(c => [new URL(c.url).searchParams.get("fields").split(",").length, c.body.cursor ?? null, c.body.max_count])]);
  }
  assert.deepEqual(tt.map(x => x[0]), ["l1>l2", "l2>l3", "l3>l4", "l4>l5", "l5>o", "o>ok"]);
  assert.deepEqual(tt[2][1], [[2, null, 20], [2, 1, 20], [9, 2, 20]], "l3: iki sayfa yalnız kimlik + zaman, dilim tam alanla");
  assert.deepEqual(tt[5][1], [[4, null, 12]], "ölçüm: son 12 yalnız sayılarla");
  assert.equal(count(db, "posts"), 15);
  near(due(db, a.id), 1435);
  // YouTube: 60 video (2 kimlik sayfası); l1–l3 tek sayfa, l4 iki sayfa (60 < 15·4 → son dilim), sonra ölçüm
  await seed(db, env, a.id, "youtube", "UC1");
  const yt = [];
  for (let i = 0; i < 6; i++) {
    const f = fakeFetch(ytRoutes(ytPages({ pages: 2 }).map(([p, h]) => [p, p.includes("playlistItems") ? u => {
      const r = h(u); if (r[1].items) r[1].items = r[1].items.slice(0, new URL(u).searchParams.get("pageToken") ? 10 : 50); return r;
    } : h])));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.ok(f.calls.length <= r.sub, `${r.iz} ${f.calls.length} ≤ ${r.sub}`);
    yt.push([r.iz[0], f.calls.filter(c => c.url.startsWith(`${YT}/playlistItems?`)).length]);
  }
  assert.deepEqual(yt, [["l1>l2", 1], ["l2>l3", 1], ["l3>l4", 1], ["l4>o", 2], ["o>v1", 1], ["v1>ok", 0]]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM posts WHERE platform = 'youtube'").get().n, 60);
  near(due(db, a.id, "youtube"), 1435);
});

test("synctik cleanHandle hızlı yolu (yazdırılabilir ASCII) yavaş yolla aynı sonucu verir; token anahtarı yalıtım başına bir kez içe aktarılır, anahtar değişince yenisi", async () => {
  for (const [g, w] of [["inf_ig", "inf_ig"], ["  ad soyad  ", "ad soyad"], ["a".repeat(70), "a".repeat(60)], [" ".repeat(5), null], ["", null], [`${"b".repeat(59)} c`, "b".repeat(59)], ["x\u0007y", "xy"], ["Ayşe", "Ayşe"]])
    assert.equal(cleanHandle(g), w, JSON.stringify(g));
  // ASCII'de hızlı yol ile görünmez karakter yolu birebir: aynı dizgiye görünmez bir karakter eklenince sonuç değişmez
  for (const g of ["inf_ig", "  ad soyad  ", "a".repeat(70), `${"b".repeat(59)} c`, " x "]) assert.equal(cleanHandle(g), cleanHandle(`${g}\u200b`.replace(/^(\s*)/, "$1")), g);
  const k1 = { OAUTH_TOKEN_KEY: Buffer.alloc(32, 1).toString("base64url") }, k2 = { OAUTH_TOKEN_KEY: Buffer.alloc(32, 2).toString("base64url") };
  const imp = crypto.subtle.importKey;
  let n = 0;
  crypto.subtle.importKey = (...x) => (n++, imp.apply(crypto.subtle, x));
  try {
    const a = await encrypt(k1, "s1");
    const b = await encrypt(k1, "s2");
    assert.deepEqual([await decrypt(k1, a), await decrypt(k1, b)], ["s1", "s2"]);
    assert.ok(n <= 1, `aynı anahtar: ${n} içe aktarma`);
    const c = await encrypt(k2, "s3");
    assert.equal(await decrypt(k2, c), "s3");
    await assert.rejects(decrypt(k2, a));
    assert.equal(await decrypt(k1, a), "s1", "eski anahtara dönüş");
  } finally { crypto.subtle.importKey = imp; }
});

// ---- synctik inceleme düzeltmeleri ----

test("synctik inceleme 1/3: ok vadesi turun başından (en erken ~1 saat sonra); süresi dolmuş kira NEXT.fail ile turu baştan başlatır, sağlayıcıya gitmez, sıradaki hesap koşar", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co"), b = await join("influencer", "b@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  await seed(db, env, b.id, "tiktok", "tt-1");
  const set = (u, v) => db.prepare(`UPDATE social_accounts SET next_sync_at = ${v} WHERE user_id = ?`).run(u);
  set(b.id, "datetime('now', '+2 hours')");
  // a: l2 kirası 20 dakika önce dolmuş (parça yarıda kaldı) → NEXT.fail, imleçsiz; b vadeli değil
  set(a.id, `datetime('now', '-20 minutes') || '.${String(2 + KIRA_EK).padStart(3, "0")}'`);
  const f = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)]));
  const r = await syncDueTam(env, f, { parca: 1, max: 1 });
  assert.deepEqual([r.failed, r.iz, f.calls.length, r.d1], [1, ["l2>x"], 0, 2]);
  near(due(db, a.id, "instagram"), 355);
  assert.equal(parcaNo(imlec(db, a.id, "instagram")), 0);
  // Süresi dolmuş kira öncelikli seçilir ama tik aynı çağrıda sıradaki vadeli hesabı da koşar (kira tik sayılmaz)
  set(a.id, `datetime('now', '-20 minutes') || '.${String(PARCA_KITLE + KIRA_EK)}'`);
  set(b.id, "datetime('now', '-1 hours')");
  const g = fakeFetch([...igRoutes([IG_REFRESH, igIns, igOfset(32)]), ...ttRoutes()]);
  const r2 = await syncDueTam(env, g, { parca: 1, max: 1 });
  assert.deepEqual([r2.failed, r2.ara, r2.iz, r2.pl], [1, 1, ["k>x", "l1>o"], "tt"]);
  // Kira sürerken (dolmamış) hesap seçilmez
  set(a.id, `datetime('now', '+10 minutes') || '.${String(2 + KIRA_EK).padStart(3, "0")}'`);
  set(b.id, "datetime('now', '+2 hours')");
  const r3 = await syncDueTam(env, fakeFetch(igRoutes([])), { parca: 1, max: 1 });
  assert.deepEqual([r3.iz, r3.d1], [[], 1]);
  // Tur 5 saat önce başlamış (k parçası): ok vadesi turun başından ~1 gün (≈ 19 saat sonra), bitişten değil
  set(a.id, `datetime('now', '-5 hours') || '.0${PARCA_KITLE}'`);
  const r4 = await syncDueTam(env, fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
  assert.deepEqual(r4.iz, ["k>ok"]);
  near(due(db, a.id, "instagram"), 1435 - 300);
  // Tur bir günden uzun sürmüşse (açlık) ok vadesi en erken NEXT.changed (~1 saat) sonra
  set(a.id, `datetime('now', '-30 hours') || '.0${PARCA_KITLE}'`);
  const r5 = await syncDueTam(env, fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
  assert.deepEqual(r5.iz, ["k>ok"]);
  near(due(db, a.id, "instagram"), 55);
});

test("synctik inceleme 6: kitle parçası düşüp tur aynı gün baştan koşunca o2 o günün ölçüm satırının yerine geçer (ikinci satır yok); önceki günün satırı kalır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers, audience, taken_at) SELECT id, 'oauth', 1, '{\"dun\":1}', datetime('now', '-1 days') FROM social_accounts").run();
  const tik = (extra = []) => syncDueTam(env, fakeFetch(igRoutes([...extra, IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
  const geri = () => db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || substr(next_sync_at, 20)").run();
  const iz = [];
  for (let i = 0; i < 8; i++) iz.push((await tik()).iz[0]);
  assert.deepEqual(iz, ["l1>l2", "l2>l3", "l3>l4", "l4>o1", "o1>o1b", "o1b>o1c", "o1c>o2", "o2>k"]);
  assert.equal(count(db, "metric_snapshots"), 2, "dünkü + bugünkü (geçici satır yok: hesabın ölçümü vardı)");
  // k düşer (synctik4: k kimliksiz ve kitle hatasını yutar; yarıda kalan k = süresi dolmuş kira) → NEXT.fail, tur baştan
  db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-20 minutes') || '.${PARCA_KITLE + KIRA_EK}'`).run();
  const rk = await tik();
  assert.deepEqual(rk.iz, ["k>x"]);
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes')").run();
  const iz2 = [];
  for (let i = 0; i < 9; i++) { iz2.push((await tik()).iz[0]); geri(); }
  assert.deepEqual(iz2, ["l1>l2", "l2>l3", "l3>l4", "l4>o1", "o1>o1b", "o1b>o1c", "o1c>o2", "o2>k", "k>ok"]);
  assert.equal(count(db, "metric_snapshots"), 2);
  assert.deepEqual(db.prepare("SELECT followers, posts_sampled FROM metric_snapshots ORDER BY id").all().map(r => [r.followers, r.posts_sampled]), [[1, null], [5400, 12]]);
});

test("synctik inceleme 2/5: YouTube ölçümü o (kanal raporları) + v1/v2 (video raporlarının iki yarısı, 8 + 8 çağrı); seçim tek parçadakiyle aynı; taramadan çıkan video (7 günde ölçülmemiş) video raporuna girmez", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  // Videolar günden güne eskiye (v0 en yeni): D1 sırası yükleme listesininkiyle aynı
  const gun = id => new Date(Date.parse("2026-10-01T08:00:00Z") - Number(id.slice(1)) * 864e5).toISOString();
  const vids = [`${YT}/videos?`, u => [200, { items: new URL(u).searchParams.get("id").split(",").map(id => ({ ...ytv(id), snippet: { ...ytv(id).snippet, publishedAt: gun(id) } })) }]];
  const yol = () => fakeFetch(ytRoutes([vids, ...ytPages(), ytTop200()]));
  const video = f => f.calls.map(c => new URL(c.url).searchParams).filter(q => q.get("filters")?.startsWith("video==")).map(q => q.get("filters"));
  const tikler = [];
  for (let i = 0; i < 20; i++) {
    const f = yol();
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    if (!r.iz.length) break;
    assert.ok(f.calls.length <= r.sub, `${r.iz} ${f.calls.length} ≤ ${r.sub}`);
    assert.ok(r.d1 <= 1 + SYNC_D1, `${r.iz} ${r.d1}`);
    tikler.push([r.iz[0], video(f)]);
  }
  assert.deepEqual(tikler.map(x => x[0]).slice(-4), ["l14>o", "o>v1", "v1>v2", "v2>ok"]);
  assert.equal(tikler.length, 17);
  const [, v1] = tikler.at(-2), [, v2] = tikler.at(-1);
  assert.deepEqual([tikler.at(-3)[1].length, v1.length, v2.length], [0, 8, 8], "kanal parçasında video raporu yok; v1/v2 8'er çağrı");
  // Seçim fetchMetrics'teki gibi: en yeni 2 + günden güne kayan 2 eski (kanal kırılımı var: 4 video × 4 çağrı)
  const k = (Math.floor(Date.now() / 864e5) * 2) % 198, want = [0, 1, 2 + k % 198, 2 + (k + 1) % 198];
  assert.deepEqual([...new Set([...v1, ...v2])].sort(), want.map(i => `video==v${i}`).sort());
  assert.deepEqual([...new Set(v1)].sort(), ["video==v0", "video==v1"]);
  const aud = i => JSON.parse(db.prepare("SELECT audience FROM posts WHERE url = ?").get(ytUrl(i)).audience);
  assert.deepEqual(Object.keys(aud(0)).sort(), ["demo", "sources", "unlisted", "viewers", "watch"]);
  assert.equal(aud(0).demo.views, aud(0).watch.views, "kırılımın izlenmesi o'nun yazdığı izlenme özetinden");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM posts WHERE json_type(audience, '$.sources') IS NOT NULL").get().n, 4);
  // Taramadan çıkan video (özel yapıldı / silindi: son ölçümü 8 gün önce) video listesine girmez
  db.prepare("UPDATE post_snaps SET at = date('now', '-8 days') WHERE post_id IN (SELECT id FROM posts WHERE url IN (?, ?))").run(ytUrl(0), ytUrl(1));
  db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${PARCA_V1}'`).run();
  const f = yol();
  const r = await syncDueTam(env, f, { parca: 1, max: 1 });
  assert.equal(r.iz[0].slice(0, 3), "v1>");
  assert.ok(video(f).length > 0 && !video(f).some(x => x === "video==v0" || x === "video==v1"), video(f).join(" "));
});

test("synctik inceleme 2: LinkedIn ölçümü o (toplamlar, kitle bir öncekinden) + s/s2 (şirket sayfaları sayfa başına → ölçümün kitlesi, tek parçadakiyle aynı); s düşüp tur aynı gün baştan koşunca o günün satırı yenilenir; boş li parçası bütçeyi eksiltmez (inceleme 7)", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...LI_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const brand = await join("brand", "marka@x.co");
  await seed(db, env, brand.id, "linkedin", "li-id-1");
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers, audience, total_saves, taken_at) SELECT id, 'oauth', 1, '{\"orgs\":[]}', 7, datetime('now', '-1 days') FROM social_accounts").run();
  const tik = (extra = []) => syncDueTam(env, fakeFetch(liRoutes([...extra, ...orgRoutes()])), { parca: 1, max: 1 });
  const son = () => ({ ...db.prepare("SELECT followers, total_impressions, total_saves, audience FROM metric_snapshots ORDER BY id DESC").get() });
  // synctik3: o ilk toplam grubu + takipçi (öbür grubun toplamları bir öncekinden), ob ikinci grup, sk sayfaların künyesi
  const ro = await tik();
  assert.deepEqual([ro.iz, ro.ara], [["o>ob"], 1]);
  assert.ok(ro.sub <= 7);
  assert.deepEqual([son().followers, son().audience, son().total_saves], [5000, '{"orgs":[]}', 7]);
  assert.ok(son().total_impressions > 0);
  const rb = await tik();
  assert.deepEqual([rb.iz, rb.ara], [["ob>sk"], 1]);
  assert.ok(rb.sub <= 6);
  assert.ok(son().total_saves > 0 && son().total_saves !== 7, "ob: ikinci grubun toplamları turun ölçümüne");
  assert.equal(count(db, "metric_snapshots"), 2);
  const rk = await tik();
  assert.deepEqual([rk.iz, rk.ara], [["sk>s"], 1]);
  assert.ok(rk.sub <= 5);
  assert.deepEqual(JSON.parse(son().audience).orgs.map(o => o.posts), JSON.parse(son().audience).orgs.map(() => 0), "sk: künye, gönderi sayısı 0");
  const rs = await tik();
  assert.deepEqual([rs.iz, rs.ara, rs.synced], [["s>s2"], 1, 0]);
  assert.ok(rs.sub <= 5);
  assert.ok(JSON.parse(son().audience).orgs[0].posts > 0, "s: ilk sayfanın gönderileri");
  const rs2 = await tik();
  assert.deepEqual([rs2.iz, rs2.synced], [["s2>ok"], 1]);
  // İki parçanın kitlesi tek parçadakiyle (fetchMetrics) aynı
  const orgs = JSON.parse(son().audience).orgs;
  assert.deepEqual(orgs, (await fetchMetrics("linkedin", "t", fakeFetch(liRoutes(orgRoutes())))).audience.orgs);
  assert.ok(orgs.length >= 1);
  assert.equal(count(db, "metric_snapshots"), 2);
  assert.ok(db.prepare("SELECT COUNT(*) n FROM posts WHERE account_id IS NOT NULL").get().n > 0, "şirket gönderileri s'de");
  // s düşer → tur baştan; o aynı günün satırını yeniler (ikinci satır yok), kitleyi korur
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes')").run();
  await tik();
  // synctik4: ob kimliksiz ve tür hatasını yutar; yarıda kalan ob (süresi dolmuş kira) turu baştan başlatır
  db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-20 minutes') || '.${PARCA_TOPLAM + 1 + KIRA_EK}'`).run();
  const rx = await tik();
  assert.deepEqual(rx.iz, ["ob>x"]);
  assert.equal(count(db, "metric_snapshots"), 2);
  assert.deepEqual(JSON.parse(son().audience).orgs, orgs);
  // li imlecinde ölçülecek elle eklenen gönderi kalmamışsa (silinmiş): istek tahmini li parçasının kendisi, eksiye düşmez
  db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${PARCA_LI}'`).run();
  const rl = await tik();
  assert.deepEqual([rl.iz, rl.sub], [["li>ok"], parcaCost("linkedin", { tur: "li" })]);
});

// ---- synctik2: LinkedIn şirket sayfası gönderi listesi dilimlere bölünür (s/s2 ilk dilim, sb ve s2b sonraki; posts finder start/count) ----
test("synctik2 parça modeli: şirket sayfası dilimleri (synctik3: 63–66, k = 63 + 2 × dilim + sıra); dilim tam geldiyse sonraki dilim, sayfanın son diliminden ya da yarım dilimden sonra ikinci sayfa / li / ok; kodlar s, sb, s2, s2b", () => {
  assert.deepEqual([LI_DILIM, LI_DILIM_SAYI], [50, 2]);
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, d]) => sirketParca(a, d)), [63, 64, 65, 66]);
  assert.deepEqual([63, 64, 65, 66].map(k => parcaOf("linkedin", k)), [
    { tur: "sirket", k: 63 }, { tur: "sirket2", k: 64 }, { tur: "sirket", k: 65, d: 1 }, { tur: "sirket2", k: 66, d: 1 }]);
  assert.deepEqual([63, 64, 65, 66].map(k => parcaKod(parcaOf("linkedin", k))), ["s", "s2", "sb", "s2b"]);
  assert.deepEqual([55, 61, 67, 99].map(k => parcaOf("linkedin", k)), [0, 0, 0, 0].map(() => ({ tur: "toplam", k: PARCA_OLCUM })), "aralık dışı imleç baştan");
  // synctik3 eski imleçler (#1158: 56 s, 57 s2, 58 sb, 59 s2b) künyeden yeniden başlar (kitle sıfırdan kurulur)
  assert.deepEqual([56, 57, 58, 59].map(k => parcaOf("linkedin", k)), [0, 0, 0, 0].map(() => ({ tur: "kunye", k: PARCA_KUNYE })));
  assert.deepEqual([65, 66].map(k => parcaOf("instagram", k)), [{ tur: "liste", k: 1 }, { tur: "liste", k: 1 }], "dilimler yalnız LinkedIn'de");
  const P = k => parcaOf("linkedin", k);
  assert.deepEqual([
    [P(63), { more: true, ikinci: true, li: true }], [P(65), { more: true, ikinci: true }], [P(65), { more: true, li: true }], [P(65), { more: true }],
    [P(63), { ikinci: true }], [P(63), { li: true }], [P(63), {}], [P(64), { more: true, li: true }], [P(66), { more: true, li: true }], [P(66), { more: true }],
  ].map(([pc, o]) => sonrakiParca(pc, o)), [65, 64, 51, null, 64, 51, null, 66, 51, null]);
});

// Sayfa başına n[o] ham gönderi (en yenisi önce; bazıları taslak ya da akışta yok → elenir); liste start/count'u gerçekten uygular
const dilimId = (o, i) => `urn:li:${i % 3 ? "share" : "ugcPost"}:740000000${o}${String(i).padStart(6, "0")}`;
const dilimPost = (o, i) => orgPost(dilimId(o, i), { publishedAt: Date.UTC(2026, 10, 30) - i * 864e5, commentary: `gönderi ${o}-${i}`,
  ...(i % 17 === 5 ? { lifecycleState: "DRAFT" } : {}), ...(i % 23 === 7 ? { distribution: { feedDistribution: "NONE" } } : {}) });
const dilimRoutes = (n, over = {}) => [
  ...Object.entries(over),
  [`${LI_R}organizationAcls?`, [200, { elements: [{ organization: ORG_A }, { organizationTarget: ORG_B }] }]],
  [`${LI_R}organizations?`, [200, { results: { 111: { localizedName: "SAAS Corner", vanityName: "saascorner" }, 222: { localizedName: "Diğer" } } }]],
  [`${LI_R}posts?`, u => {
    const q = new URL(u).searchParams, o = q.get("author") === ORG_A ? 0 : 1, st = Number(q.get("start") || 0);
    return [200, { elements: span(st, Math.max(st, Math.min(n[o], st + Number(q.get("count")))), i => dilimPost(o, i)) }];
  }],
  [`${LI_R}networkSizes/`, u => [200, { firstDegreeSize: u.includes("111") ? 1234 : 99 }]],
  [`${LI_R}organizationalEntityShareStatistics?`, u => {
    const q = new URL(u).searchParams, kind = q.get("shares") ? "share" : "ugcPost", list = (q.get("shares") || q.get("ugcPosts")).slice(5, -1).split(",");
    return [200, { elements: list.map(x => ({ [kind]: x, totalShareStatistics: { impressionCount: 10 + Number(x.slice(-3)), uniqueImpressionsCount: 5, likeCount: Number(x.slice(-2)), commentCount: 1 } })) }];
  }],
];
const dilimKur = async () => {
  const { db, env, join } = await setup({ ...LI_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const brand = await join("brand", "marka@x.co");
  await seed(db, env, brand.id, "linkedin", "li-id-1");
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers, audience, taken_at) SELECT id, 'oauth', 1, '{\"orgs\":[]}', datetime('now', '-1 days') FROM social_accounts").run();
  // Tur bitene kadar tik başına bir parça: [{ iz, istek, sub, d1, liste: [start/count] }]
  const tur = async (routes, extra = []) => {
    const out = [];
    for (let i = 0; i < 14; i++) {
      const f = fakeFetch(liRoutes([...extra, ...routes]));
      const r = await syncDueTam(env, f, { parca: 1, max: 1 });
      if (!r.iz.length) break;
      out.push({ iz: r.iz[0], istek: f.calls.length, sub: r.sub, d1: r.d1, yol: f.calls.map(c => new URL(c.url).pathname.split("/").pop()),
        liste: f.calls.filter(c => c.url.startsWith(`${LI_R}posts?`)).map(c => `${new URL(c.url).searchParams.get("start")}/${new URL(c.url).searchParams.get("count")}`) });
      if (r.synced || r.failed || r.changed) break;
    }
    return out;
  };
  const kitle = () => JSON.parse(db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC").get().audience);
  const gonderiler = () => db.prepare(`SELECT p.url, p.type, p.date, p.caption, s.likes, s.comments, s.views, s.reach FROM posts p
    JOIN post_snaps s ON s.post_id = p.id WHERE p.account_id IS NOT NULL ORDER BY p.url`).all().map(r => ({ ...r }));
  return { db, env, brand, tur, kitle, gonderiler };
};
const tekListe = async routes => {
  const m = await fetchMetrics("linkedin", "t", fakeFetch(liRoutes(routes)));
  return { orgs: m.audience.orgs, posts: m.posts.map(({ thumb, ...p }) => p).sort((a, b) => a.url.localeCompare(b.url)) };
};

test("synctik2 LinkedIn: şirket sayfasının gönderi listesi 50'şer dilim (start/count) — o → s → sb → s2 → s2b; kitle, gönderiler ve ölçümleri tek listedekiyle (fetchMetrics, count 100) aynı; parça kendi tahmininde", async t => {
  t.mock.method(console, "log", () => {});
  const { db, tur, kitle, gonderiler } = await dilimKur();
  const routes = dilimRoutes([100, 63]);
  const p = await tur(routes);
  const zincir = ["o>ob", "ob>sk", "sk>s", "s>sb", "sb>s2", "s2>s2b", "s2b>ok"];
  assert.deepEqual(p.map(x => x.iz), zincir, "ilk sayfa 2 tam dilim (en çok LI_ORG_POSTS); ikincinin 2. dilimi yarım (13)");
  // İstek tahmini (PARCA_COST; synctik3): o 7, ob 6, sk 5, her gönderi dilimi 5; gerçek istek tahmini aşmaz. Her parça tek yalıtım çağrısına sığar
  assert.deepEqual(p.map(x => x.sub), [7, 6, 5, 5, 5, 5, 5]);
  for (const x of p) assert.ok(x.istek <= x.sub && x.d1 <= 1 + SYNC_D1, JSON.stringify(x));
  assert.deepEqual(p.map(x => x.liste), [[], [], [], ["0/50"], ["50/50"], ["0/50"], ["50/50"]]);
  // synctik3: sayfa adı ve takipçi yalnız sk'de; hiçbir gönderi dilimi onları istemez
  assert.ok(p[2].yol.includes("organizations") && p[2].yol.filter(y => y.startsWith("urn")).length === 2, p[2].yol.join(" "));
  for (const i of [3, 4, 5, 6]) assert.ok(!p[i].yol.includes("organizations") && !p[i].yol.some(y => y.startsWith("urn")), p[i].yol.join(" "));
  // Kitle (sayfa adı, takipçi, gönderi sayısı) ve aktarılan gönderiler + günün ölçümü tek listedekiyle aynı
  const tek = await tekListe(routes);
  assert.deepEqual(kitle().orgs, tek.orgs);
  assert.deepEqual(tek.orgs.map(o => o.posts), [89, 56]);
  assert.deepEqual(gonderiler(), tek.posts);
  assert.equal(count(db, "metric_snapshots"), 2);
  // Ertesi gün: aynı gönderiler yeniden yazılır, satır çiftlenmez; kitle yine aynı (sk sıfırdan yazar, dilimler sayıyı üstüne ekler)
  db.prepare("UPDATE social_accounts SET next_sync_at = NULL").run();
  db.prepare("UPDATE metric_snapshots SET taken_at = datetime('now', '-1 days')").run();
  const p2 = await tur(routes);
  assert.deepEqual(p2.map(x => x.iz), zincir);
  assert.deepEqual(kitle().orgs, tek.orgs);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM posts WHERE account_id IS NOT NULL").get().n, 89 + 56);
});

test("synctik2 LinkedIn: dilim sınırları — tam dilimden sonraki boş dilim kitleye dokunmaz; yarım dilimden sonra dilim yok; elle eklenen gönderi varsa son dilimden sonra li; sonraki dilim düşerse yalnız ondan sonrası eksik, tur sürer; ilk dilim düşerse orgs_err ve sayfanın öbür dilimleri yok", async t => {
  t.mock.method(console, "log", () => {});
  {
    const { db, brand, tur, kitle, gonderiler } = await dilimKur();
    db.prepare("INSERT INTO posts (user_id, url, platform, type, date) VALUES (?, ?, 'linkedin', 'photo', '2026-11-02')").run(brand.id, LI_SHARE(19));
    const routes = dilimRoutes([50, 30]);
    const p = await tur(routes, [liEntity({ "(share:urn:li:share:7390000000000000019)": postCounts(2) })]);
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>sb", "sb>s2", "s2>li", "li>ok"]);
    assert.deepEqual(p.map(x => x.liste), [[], [], [], ["0/50"], ["50/50"], ["0/50"], []]);
    const tek = await tekListe(routes);
    assert.deepEqual(kitle().orgs, tek.orgs);
    assert.deepEqual(gonderiler().filter(g => g.url.includes(":740000000")), tek.posts);
  }
  {
    // İkinci dilim düşer (liste 500): ilk dilimin gönderileri ve sayısı kalır, tur s2'ye geçer
    const { tur, kitle, gonderiler } = await dilimKur();
    const routes = dilimRoutes([100, 10], { [`${LI_R}posts?author=${encodeURIComponent(ORG_A)}&q=author&count=50&start=50`]: [500, { message: "x" }] });
    const p = await tur(routes);
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>sb", "sb>s2", "s2>ok"]);
    const tek = await tekListe(dilimRoutes([50, 10]));
    assert.deepEqual(kitle().orgs, tek.orgs);
    assert.deepEqual(gonderiler(), tek.posts);
  }
  {
    // İlk dilim düşer: sayfanın öbür dilimleri denenmez, sayfa kitleden çıkar (synctik3 org_sil; tek listede alınamayan sayfa listelenmez);
    // ikinci sayfa gelirse onu listeler
    const { tur, kitle } = await dilimKur();
    const routes = dilimRoutes([100, 70], { [`${LI_R}posts?author=${encodeURIComponent(ORG_A)}`]: [500, { message: "x" }] });
    const p = await tur(routes);
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>s2b", "s2b>ok"]);
    assert.deepEqual(kitle(), { orgs: [{ id: "222", name: "Diğer", vanity: null, followers: 99, posts: 63 }] });
  }
});

test("synctik2 inceleme 3 LinkedIn: ilk dilim süzülüp az öğe dönse de yanıt sonraki sayfayı söylüyorsa (paging.links next ya da paging.total) sonraki dilim denenir; söylemiyorsa sayfa biter; dilim harfi 2 → c", async t => {
  t.mock.method(console, "log", () => {});
  const A = `${LI_R}posts?author=${encodeURIComponent(ORG_A)}&q=author&count=50&start=0`;
  // İlk dilim 0–49 konumlarından 48 öğe (2'si LinkedIn'de süzülmüş); ikinci dilim (50–99) normal
  const az = paging => ({ [A]: () => [200, { elements: span(0, 48, i => dilimPost(0, i)), ...(paging ? { paging } : {}) }] });
  for (const [ad, paging, zincir] of [
    ["next", { start: 0, count: 50, links: [{ rel: "next", type: "application/json", href: "/rest/posts?start=50" }] }, ["o>ob", "ob>sk", "sk>s", "s>sb", "sb>s2", "s2>ok"]],
    ["total", { start: 0, count: 50, total: 100 }, ["o>ob", "ob>sk", "sk>s", "s>sb", "sb>s2", "s2>ok"]],
    ["total son", { start: 0, count: 50, total: 48 }, ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]],
    ["yok", null, ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]],
    ["prev", { start: 0, count: 50, links: [{ rel: "prev", href: "/x" }] }, ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]],
  ]) {
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([100, 30], az(paging)));
    assert.deepEqual(p.map(x => x.iz), zincir, ad);
    assert.equal(kitle().orgs[0].posts, zincir.includes("s>sb") ? 87 : 43, ad);
  }
  assert.equal(parcaKod({ tur: "sirket", k: 67, d: 2 }), "sc");
});

test("synctik2 token anahtarı çözümü önbellekli: aynı OAUTH_TOKEN_KEY bir kez çözülür; anahtar değişince (geçersiz, kısa, boş, geri dönüş) oauthReady ve şifreleme yeni anahtara göre", async () => {
  const ok = Buffer.alloc(32, 3).toString("base64url"), ok2 = Buffer.alloc(32, 4).toString("base64");
  const env = k => ({ ...IG_ENV, OAUTH_TOKEN_KEY: k });
  const at = globalThis.atob;
  let n = 0;
  globalThis.atob = s => (n++, at(s));
  try {
    for (let i = 0; i < 5; i++) assert.equal(oauthReady(env(ok), "instagram"), true);
    assert.ok(n <= 1, `aynı anahtar ${n} kez çözüldü`);
    assert.deepEqual([" " + ok + " ", ok2, Buffer.alloc(31).toString("base64"), "", "%%%", undefined, ok].map(k => oauthReady(env(k), "instagram")),
      [true, true, false, false, false, false, true]);
  } finally { globalThis.atob = at; }
  // Şifreleme anahtar değişimini görür (aesKey ayrı önbellek, tokenKey'e bağlı)
  const a = await encrypt(env(ok), "gizli");
  assert.equal(await decrypt(env(ok), a), "gizli");
  await assert.rejects(decrypt(env(ok2), a));
  await assert.rejects(encrypt(env("kisa"), "x"), /token_key/);
});

test("synctik2 cleanHandle Latin hızlı yolu: Türkçe ve Latin-1/Genişletilmiş harfli adlar yavaş yolla birebir aynı; aralık dışı (yumuşak tire, kontrol, Yunanca, emoji) yavaş yoldan", () => {
  for (const g of ["Ayşe Yılmaz", "  Çağrı Öztürk  ", "İ".repeat(70), "ĞÜŞİÖÇ ğüşıöç", "Café Ñandú — x", "a\u00a0b", "\u00a0\u00a0Ömer\u00a0", `${"ş".repeat(59)} ğ`, "Łukasz Ść"])
    assert.equal(cleanHandle(g), cleanHandle(`${g}\u200b`), JSON.stringify(g));
  assert.deepEqual(["Ayşe Yılmaz", "  Çağrı Öztürk  ", "İ".repeat(70), "a\u00ad\u0085b", "Ελένη", "Ayşe 👩‍💻"].map(cleanHandle),
    ["Ayşe Yılmaz", "Çağrı Öztürk", "İ".repeat(60), "ab", "Ελένη", "Ayşe 👩‍💻"]);
});

// ---- synctik3: LinkedIn toplamları iki gruba (o, ob), şirket sayfası künyesi ayrı parçaya (sk), gönderi dilimleri künyesiz; TikTok bayat
// token'ı ayrı tikte (y). Eski imleçler (#1158) künyeden yeniden başlar ----
test("synctik3 LinkedIn toplam grupları: o ilk LI_TOPLAM_N tür + takipçi, ob kalan türler (takipçisiz); iki grubun birleşimi tek istekteki toplamlarla aynı; ob'de bir tür düşerse yalnız o tür null, hepsi düşerse hata yok", async () => {
  assert.deepEqual([LI_TOPLAM_N, LI_TOPLAM_SAYI], [5, 2]);
  assert.deepEqual([...liToplamGrup(0), ...liToplamGrup(1)], LI_TOTAL_TYPES, "gruplar sırayla bütün türleri bir kez kapsar");
  const tip = c => new URL(c.url).searchParams.get("queryType");
  const f0 = fakeFetch(liRoutes()), f1 = fakeFetch(liRoutes());
  const o = await fetchParca("linkedin", "t", f0, parcaOf("linkedin", PARCA_OLCUM));
  const ob = await fetchParca("linkedin", "t", f1, parcaOf("linkedin", PARCA_TOPLAM + 1));
  assert.deepEqual(f0.calls.filter(tip).map(tip), liToplamGrup(0).map(([, t]) => t));
  assert.deepEqual(f1.calls.filter(tip).map(tip), liToplamGrup(1).map(([, t]) => t));
  assert.ok(f0.calls.some(c => c.url.includes("memberFollowersCount")) && !f1.calls.some(c => c.url.includes("memberFollowersCount")), "takipçi yalnız o'da");
  assert.equal(f0.calls.length, parcaCost("linkedin", parcaOf("linkedin", PARCA_OLCUM)));
  assert.equal(f1.calls.length, parcaCost("linkedin", parcaOf("linkedin", PARCA_TOPLAM + 1)));
  assert.equal(o.followers, 5000);
  assert.ok(!("followers" in ob) && !("audience" in ob), "ob yalnız toplamlar");
  const tek = await fetchMetrics("linkedin", "t", fakeFetch(liRoutes()));
  assert.deepEqual({ ...o.totals, ...ob.totals }, tek.totals);
  // ob'de bir tür 403: yalnız o null; hepsi 500: hata yok, hepsi null (o'daki "hiçbiri gelmezse hata" yalnız ilk grupta)
  const [, bir] = liToplamGrup(1)[0];
  const tekRed = fakeFetch(liRoutes([[`${LI_R}memberCreatorPostAnalytics?q=me&queryType=${bir}`, [403, { message: "x" }]]]));
  const r1 = await fetchParca("linkedin", "t", tekRed, parcaOf("linkedin", PARCA_TOPLAM + 1));
  assert.deepEqual(Object.entries(r1.totals).filter(([, v]) => v == null).map(([k]) => k), [liToplamGrup(1)[0][0]]);
  const hepsiRed = fakeFetch(liRoutes([[`${LI_R}memberCreatorPostAnalytics?`, [500, { message: "x" }]]]));
  const r2 = await fetchParca("linkedin", "t", hepsiRed, parcaOf("linkedin", PARCA_TOPLAM + 1));
  assert.ok(Object.values(r2.totals).every(v => v == null));
  await assert.rejects(fetchParca("linkedin", "t", fakeFetch(liRoutes([[`${LI_R}memberCreatorPostAnalytics?`, [500, { message: "x" }]]])), parcaOf("linkedin", PARCA_OLCUM)));
});

test("synctik3 eski imleç uyumu: #1158'in yarım turu (56 s, 57 s2, 58 sb, 59 s2b) künyeden yeniden başlar; eski s'nin yazdığı kitle sıfırdan kurulur, gönderi sayısı çiftlenmez, gönderiler aynı url'ye (çift satır yok); kitle tek listedekiyle aynı", async t => {
  t.mock.method(console, "log", () => {});
  const routes = dilimRoutes([100, 63]);
  const tek = await tekListe(routes);
  for (const eski of [56, 57, 58, 59]) {
    const { db, tur, kitle, gonderiler } = await dilimKur();
    // Bugünkü tur bir kez koşar (gönderiler tabloda, bugünkü ölçüm satırı var); sonra eski kodun yarım turu kurulur: eski s/sb'nin yazdığı
    // kitle (ilk sayfa 89 gönderiyle; ikinci sayfa henüz yok) ve eski imleç
    await tur(routes);
    db.prepare(`UPDATE metric_snapshots SET audience = '{"orgs":[{"id":"111","name":"SAAS Corner","vanity":"saascorner","followers":1234,"posts":89}]}', total_saves = 3
      WHERE id = (SELECT MAX(id) FROM metric_snapshots)`).run();
    db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${eski}'`).run();
    const satir = count(db, "posts"), olcum = count(db, "metric_snapshots");
    const p = await tur(routes);
    assert.deepEqual(p.map(x => x.iz), ["sk>s", "s>sb", "sb>s2", "s2>s2b", "s2b>ok"], `eski ${eski}`);
    assert.deepEqual(kitle().orgs, tek.orgs, `eski ${eski}: kitle tek listedekiyle aynı (89 + 56, çift sayım yok)`);
    assert.deepEqual(gonderiler(), tek.posts, `eski ${eski}`);
    assert.equal(count(db, "posts"), satir, `eski ${eski}: gönderi satırı çiftlenmez`);
    assert.equal(count(db, "metric_snapshots"), olcum, `eski ${eski}: ölçüm satırı eklenmez`);
    assert.equal(db.prepare("SELECT total_saves FROM metric_snapshots ORDER BY id DESC").get().total_saves, 3, "eski turun toplamları kalır");
  }
  // Yeni imleçler eski kodda (geri alma) aralık dışı: eski parcaOf 60–66'yı toplam (tur baştan) okurdu; burada yalnız çakışmazlık
  const yeni = [PARCA_TOPLAM + 1, PARCA_KUNYE, ...[0, 1].flatMap(d => [sirketParca(0, d), sirketParca(1, d)])];
  assert.ok(yeni.every(k => k > PARCA_SIRKET_ESKI + 3 && k < KIRA_EK), yeni.join(","));
  assert.equal(new Set(yeni).size, yeni.length);
});

test("synctik3 künye: yetki listesi alınamazsa orgs_err ve gönderi dilimi yok; sayfa yoksa boş liste; ad/takipçi alınamazsa o alan boş", async t => {
  t.mock.method(console, "log", () => {});
  {
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([100, 63], { [`${LI_R}organizationAcls?`]: [403, { message: "x", status: 403 }] }));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>ok"]);
    assert.ok(typeof kitle().orgs_err === "string" && !("orgs" in kitle()), JSON.stringify(kitle()));
  }
  {
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([100, 63], { [`${LI_R}organizationAcls?`]: [200, { elements: [] }] }));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>ok"]);
    assert.deepEqual(kitle(), { orgs: [] });
  }
  {
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([3, 2], { [`${LI_R}organizations?`]: [500, { message: "x" }], [`${LI_R}networkSizes/${encodeURIComponent(ORG_B)}`]: [500, { message: "x" }] }));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]);
    assert.deepEqual(kitle().orgs.map(o => [o.id, o.name, o.followers]), [["111", null, 1234], ["222", null, null]]);
  }
});

test("synctik3 TikTok y: bayat token ayrı tikte yalnız yenilenir (tek istek, işaret/ölçüm yok), parça sonraki tikte aynı imleçle; yarım turda da; yenileme hatası gönderisiz yoldakiyle aynı sonuç (kaliciYetki, IKI_TUR); Instagram/YouTube ve gönderisiz kip ayrılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...ALL, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const bayat = p => db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes') WHERE platform = ?").run(p);
  const imlec = (k, p = "tiktok") => db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.${String(k).padStart(3, "0")}' WHERE platform = ?`).run(p);
  const tik = (f, e = env) => syncDueTam(e, f, { parca: 1, max: 1 });
  // Yarım tur (l2) + bayat token: y>l2, sonra l2 aynı imleçle; turun başı (imleçten önceki kısım) korunur
  imlec(2); bayat("tiktok");
  const once = db.prepare("SELECT substr(next_sync_at, 1, 19) AS v FROM social_accounts").get().v;
  const f = fakeFetch(ttRoutes());
  const r = await tik(f);
  assert.deepEqual([r.iz, r.ara, r.synced, f.calls.map(c => new URL(c.url).pathname)], [["y>l2"], 1, 0, ["/v2/oauth/token/"]]);
  assert.equal(db.prepare("SELECT substr(next_sync_at, 1, 19) AS v FROM social_accounts").get().v, once, "devam imleci aynı tur başı");
  assert.equal(parcaNo(db.prepare("SELECT next_sync_at FROM social_accounts").get().next_sync_at), 2);
  assert.ok(db.prepare("SELECT expires_at > datetime('now', '+1 hours') AS v FROM oauth_tokens WHERE platform = 'tiktok'").get().v, "yeni token yazıldı");
  assert.equal(count(db, "metric_snapshots"), 0);
  const g = fakeFetch(ttRoutes());
  const r2 = await tik(g);
  assert.equal(r2.iz[0].slice(0, 3), "l2>");
  assert.ok(!g.calls.some(c => c.url.includes("/oauth/token/")), "l2'de yenileme yok");
  // Yenileme hatası: y>x, hesap gönderisiz kipteki (tek ölçüm parçası) ile aynı durumda (ilk invalid_grant bağlı + hata kodu)
  const red = () => fakeFetch(ttRoutes([[`${TT}/oauth/token/`, [400, { error: "invalid_grant", error_description: "x", log_id: "x" }]]]));
  const durum = () => ({ ...db.prepare("SELECT status, error FROM social_accounts WHERE platform = 'tiktok'").get() });
  imlec(1); bayat("tiktok");
  const rx = await tik(red());
  assert.deepEqual([rx.iz, rx.failed], [["y>x"], 1]);
  const ayri = durum();
  db.prepare("UPDATE social_accounts SET status = 'connected', error = NULL").run();
  imlec(1); bayat("tiktok");
  const ry = await tik(red(), { ...env, POSTS_ENABLED: "0" });
  assert.deepEqual([ry.iz, ry.failed], [["o>x"], 1], "gönderisiz kipte y yok");
  assert.deepEqual(ayri, durum());
  assert.deepEqual(ayri, { status: "connected", error: "400:invalid_grant" });
  // Art arda ikinci invalid_grant y'de de kalıcı (IKI_TUR)
  imlec(1); bayat("tiktok");
  await tik(red());
  assert.deepEqual(durum(), { status: "error", error: "reauth_required" });
  // Instagram ve YouTube bayat token'ı parçanın içinde yeniler (y yok)
  for (const [p, ext, routes] of [["instagram", "1784", igPostRoutes([IG_REFRESH])], ["youtube", "UC1", ytRoutes()]]) {
    await seed(db, env, a.id, p, ext);
    db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 days') WHERE platform <> ?").run(p);
    bayat(p);
    const h = fakeFetch(routes);
    const rp = await tik(h);
    assert.ok(rp.iz.length && !rp.iz[0].startsWith("y>"), `${p}: ${rp.iz}`);
  }
});

test("synctik3 inceleme 4: gönderi diliminde yetki listesi düşerse o sayfanın gönderi sayısı null (0 değil) ve ikinci sayfa yine denenir; her iki sayfanın ilk dilimi düşerse kitle orgs_err (\"sayfa yok\" değil)", async t => {
  t.mock.method(console, "log", () => {});
  // Yetki listesi: sk'de (1. çağrı) gelir, s'de (2. çağrı) 429, sonra yine gelir
  const aclSirali = (bozuk, elements = [{ organization: ORG_A }, { organizationTarget: ORG_B }]) => {
    let n = 0;
    return { [`${LI_R}organizationAcls?`]: () => (++n === bozuk ? [429, { message: "x", status: 429 }] : [200, { elements }]) };
  };
  {
    const { tur, kitle, gonderiler } = await dilimKur();
    const p = await tur(dilimRoutes([100, 63], aclSirali(2)));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>s2b", "s2b>ok"]);
    assert.deepEqual(kitle().orgs.map(o => [o.id, o.posts]), [["111", null], ["222", 56]], "ilk sayfa alınamadı (null), ikincisi sayıldı (63 öğeden 56 yayında)");
    assert.equal(gonderiler().filter(g => g.url.includes(":741")).length, 0);
  }
  {
    // Tek sayfa: s'de yetki listesi düşer, s2 denenir (boş: yazım yok), ilk sayfanın sayısı null kalır
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([100, 0], aclSirali(2, [{ organization: ORG_A }])));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]);
    assert.deepEqual(p.at(-1).istek, 1, "s2: yetki listesi (synctik4: kimliksiz)");
    assert.deepEqual(kitle().orgs.map(o => [o.id, o.posts]), [["111", null]]);
  }
  {
    // İki sayfanın da ilk dilimi düşer (sayfa hatası, kimlik var): ilki kitleden çıkar, sonuncusu kitleyi orgs_err yapar (tek listedeki gibi)
    const { tur, kitle } = await dilimKur();
    const p = await tur(dilimRoutes([100, 63], { [`${LI_R}posts?`]: [500, { message: "x" }] }));
    assert.deepEqual(p.map(x => x.iz), ["o>ob", "ob>sk", "sk>s", "s>s2", "s2>ok"]);
    const k = kitle();
    assert.ok(typeof k.orgs_err === "string" && !("orgs" in k), JSON.stringify(k));
    const tek = await fetchMetrics("linkedin", "t", fakeFetch(liRoutes(dilimRoutes([100, 63], { [`${LI_R}posts?`]: [500, { message: "x" }] }))));
    assert.deepEqual(Object.keys(k), Object.keys(tek.audience));
  }
});

test("synctik3 inceleme 3 ve 8: yenilenen TikTok token'ı kısa ömürlüyse (expires_in ≤ YENILE_AYRI_SN) parça aynı tikte koşar (tur kilitlenmez); kira alınamazsa satırda y değil parçanın kodu", async t => {
  t.mock.method(console, "log", () => {});
  const { YENILE_AYRI_SN } = await import("./oauth.js");
  assert.ok(YENILE_AYRI_SN > 10 * 60 && YENILE_AYRI_SN < 86400, "bayat eşiğinin (10 dk) üstünde, 24 saatlik token'ın altında");
  const { db, env, join } = await setup({ ...ALL, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const bayat = () => db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes')").run();
  const imlec = k => db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.${String(k).padStart(3, "0")}'`).run();
  const kisa = sn => ttRoutes([[`${TT}/oauth/token/`, [200, { access_token: "tt-kisa", refresh_token: "tt-r", expires_in: sn, open_id: "tt-1" }]]]);
  for (const sn of [300, YENILE_AYRI_SN]) {
    imlec(2); bayat();
    const f = fakeFetch(kisa(sn));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.equal(r.iz[0].slice(0, 3), "l2>", `${sn} sn: parça aynı tikte (${r.iz})`);
    const yol = f.calls.map(c => new URL(c.url).pathname);
    assert.equal(yol[0], "/v2/oauth/token/");
    assert.ok(yol.some(x => x.includes("/video/list/")), `${sn} sn: dilim istendi`);
    assert.notEqual(parcaNo(db.prepare("SELECT next_sync_at FROM social_accounts").get().next_sync_at), 2, `${sn} sn: imleç ilerledi`);
  }
  // Uzun ömürlü yeni token: yalnız yenileme (y)
  imlec(2); bayat();
  const r2 = await syncDueTam(env, fakeFetch(kisa(YENILE_AYRI_SN + 1)), { parca: 1, max: 1 });
  assert.deepEqual(r2.iz, ["y>l2"]);
  // Kira alınamadı (liste eski: hesabın vadesi gelecekte) ve token bayat: satırda l1>x (yenileme denenmedi), sağlayıcıya istek yok
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+1 days')").run();
  bayat();
  const sa = db.prepare("SELECT id, user_id, platform FROM social_accounts").get();
  const f3 = fakeFetch(ttRoutes());
  const r3 = await syncDueTam(env, f3, { parca: 1, max: 1, liste: [{ ...sa, next_sync_at: null, vade: null }] });
  assert.deepEqual([r3.iz, r3.busy, f3.calls.length], [["l1>x"], 1, 0]);
});

test("synctik3 inceleme 5: o parçası öbür grubun toplamlarını hesabın en son OAuth ölçümünden taşır (arada oauth dışı satır olsa da)", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, tur } = await dilimKur();
  const routes = dilimRoutes([3, 2]);
  await tur(routes);
  const [k] = liToplamGrup(1)[0];
  const oauthSatir = () => db.prepare(`SELECT total_${k} AS v FROM metric_snapshots WHERE source = 'oauth' ORDER BY id DESC`).get().v;
  const once = oauthSatir();
  assert.ok(once != null, "tur ikinci grubun toplamını yazdı");
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers) SELECT id, 'manual', 1 FROM social_accounts").run();
  db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes')").run();
  const r = await syncDueTam(env, fakeFetch(liRoutes(routes)), { parca: 1, max: 1 });
  assert.deepEqual(r.iz, ["o>ob"]);
  assert.equal(oauthSatir(), once, "ikinci grubun toplamı oauth satırından taşındı (manual satırdaki null değil)");
});

test("synctik3 CPU: LinkedIn (o, ob, sk, s, sb, s2, s2b; 100 + 100 gönderili iki sayfa) ve TikTok (l1, o) parçalarının sağlayıcı tarafı (yanıt ayrıştırma + dönüşüm) medyanı ≤ 4 ms (ısınmadan sonra; yanıtlar önceden hazır)", async () => {
  // Yanıt gövdeleri bir kez üretilir (sahte rota maliyeti ölçüme girmez); her çağrı yeni Response (gövde ayrıştırması ölçümde)
  const hazir = routes => {
    const f = fakeFetch(routes), bel = new Map();
    const g = async (url, init) => {
      const k = String(url) + (init?.body ? String(init.body) : "");
      if (!bel.has(k)) { const r = await f(url, init); bel.set(k, [r.status, await r.text()]); }
      const [status, body] = bel.get(k);
      return new Response(body, { status, headers: { "content-type": "application/json" } });
    };
    return g;
  };
  const li = hazir(liRoutes(dilimRoutes([100, 100]))), tt = hazir(ttRoutes());
  const parcalar = [
    ["li o", () => fetchParca("linkedin", "t", li, parcaOf("linkedin", PARCA_OLCUM))],
    ["li ob", () => fetchParca("linkedin", "t", li, parcaOf("linkedin", PARCA_TOPLAM + 1))],
    ["li sk", () => fetchParca("linkedin", "t", li, parcaOf("linkedin", PARCA_KUNYE))],
    ...[[0, 0, "s"], [0, 1, "sb"], [1, 0, "s2"], [1, 1, "s2b"]].map(([sira, d, ad]) => [`li ${ad}`, () => fetchParca("linkedin", "t", li, parcaOf("linkedin", sirketParca(sira, d)))]),
    ["tt l1", () => fetchParca("tiktok", "t", tt, parcaOf("tiktok", 1))],
    ["tt o", () => fetchParca("tiktok", "t", tt, parcaOf("tiktok", PARCA_OLCUM))],
  ];
  for (const [ad, is] of parcalar) {
    const r = await is();
    assert.ok(r && !r.err, ad);
    const { medyan } = await butceOlc(is, { isinma: 5, ornek: 20, kosul: s => s.medyan <= 4 });
    assert.ok(medyan <= 4, `${ad}: ${medyan.toFixed(2)} ms`);
  }
});

// ---- synctik4: tik başına sabit pay — işaret yazım batch'inde, TikTok y'de token yazımı + devam tek batch, turun ortası kimliksiz,
// Instagram ölçümü üçte bir insights'la (o1, o1b, o2) ----
// D1 bağlama çağrılarını sayar (batch tek çağrı; canlıda CPU'yu çağrı sayısı belirler)
const cagriSay = DB => {
  let n = 0;
  const wrap = s => ({ bind: (...a) => wrap(s.bind(...a)), all: () => (n++, s.all()), first: () => (n++, s.first()), run: () => (n++, s.run()), raw: s });
  return { DB: { ...DB, prepare: sql => wrap(DB.prepare(sql)), batch: list => (n++, DB.batch(list.map(x => x.raw))) }, n: () => n };
};

test("synctik4 işaret: başarılı parça kira batch'i + tek yazım batch'i (ayrı işaret çağrısı yok); işaret hatayı siler, uyuşmazlık sayacını sıfırlar, kimliksiz parçada adı korur; kira düşerse işaret de yazılmaz", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const hesap = () => ({ ...db.prepare("SELECT error, handle, sync_changes FROM social_accounts").get() });
  const tik = async (routes = []) => {
    const c = cagriSay(env.DB);
    const r = await syncDueTam({ ...env, DB: c.DB }, fakeFetch(igRoutes([...routes, IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
    return { r, n: c.n() };
  };
  // l1 (kimlikli): ad tazelenir, hata silinir, sayaç sıfır (token taze: yenileme çağrısı yok)
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '+30 days')").run();
  db.prepare("UPDATE social_accounts SET error = 'sync', handle = 'eski_ad', sync_changes = 2").run();
  const l1 = await tik();
  assert.deepEqual([l1.r.iz, l1.n], [["l1>l2"], 3], "l1: vade sorgusu + kira batch'i + yazım batch'i (eskiden + ayrı işaret çağrısı)");
  assert.deepEqual(hesap(), { error: null, handle: "inf_ig", sync_changes: 0 });
  // l2 (kimliksiz): ad değişmez (kimlik isteği yok), hata silinir
  db.prepare("UPDATE social_accounts SET error = 'sync', handle = 'elle_ad'").run();
  const l2 = await tik();
  assert.deepEqual([l2.r.iz, l2.n], [["l2>l3"], 3], "l2: aynı");
  assert.deepEqual(hesap(), { error: null, handle: "elle_ad", sync_changes: 0 });
  // Kira parça sürerken başkasına geçer: ne dilim ne işaret yazılır
  db.prepare("UPDATE social_accounts SET error = 'sync'").run();
  const kap = [`${IGV}/me/media?`, u => { db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')").run(); return igOfset(32)[1](u); }];
  const rc = await tik([kap]);
  assert.deepEqual([rc.r.iz, rc.r.changed], [["l3>x"], 1]);
  assert.equal(hesap().error, "sync", "işaret yazılmadı");
});

test("synctik4 TikTok y: token yazımı ve devam imleci tek batch (D1 çağrısı kira batch'i + 1); token başka yolla değiştiyse imleç ilerlemez, changed (kira NEXT.changed); kira düştüyse changed, token yine yazılır", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const bayat = () => db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '-5 minutes')").run();
  const imlec = k => db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.${String(k).padStart(3, "0")}'`).run();
  const tok = () => db.prepare("SELECT access_token FROM oauth_tokens").get().access_token;
  imlec(2); bayat();
  const c = cagriSay(env.DB);
  const r = await syncDueTam({ ...env, DB: c.DB }, fakeFetch(ttRoutes()), { parca: 1, max: 1 });
  assert.deepEqual([r.iz, r.ara], [["y>l2"], 1]);
  assert.equal(c.n(), 1 + 1 + 1, "vade sorgusu + kira batch'i + token/devam batch'i");
  assert.equal(parcaNo(imlec2(db)), 2);
  // Yenileme sürerken token başka yolla değişir (yayın kuyruğu): token yazılmaz, imleç ilerlemez → changed, kira NEXT.changed (eskisi gibi)
  imlec(2); bayat();
  const baska = await encrypt(env, "tt-kuyruk");
  const yaris = fakeFetch(ttRoutes([[`${TT}/oauth/token/`, () => {
    db.prepare("UPDATE oauth_tokens SET access_token = ?").run(baska);
    return [200, { access_token: "tt-yeni", refresh_token: "tt-r2", expires_in: 86400, open_id: "tt-1" }];
  }]]));
  const ry = await syncDueTam(env, yaris, { parca: 1, max: 1 });
  assert.deepEqual([ry.iz, ry.changed], [["y>x"], 1]);
  assert.equal(tok(), baska, "kuyruğun token'ı kaldı");
  near(due(db, a.id), 55);
  assert.equal(parcaNo(imlec2(db)), 0);
  // Yenileme sürerken kira başkasına geçer: token yazılır (yenilenen refresh token kaybolmaz), imleç yazılmaz → changed
  imlec(2); bayat();
  const once = tok();
  const kap = fakeFetch(ttRoutes([[`${TT}/oauth/token/`, () => {
    db.prepare("UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')").run();
    return [200, { access_token: "tt-yeni-2", refresh_token: "tt-r3", expires_in: 86400, open_id: "tt-1" }];
  }]]));
  const rk = await syncDueTam(env, kap, { parca: 1, max: 1 });
  assert.deepEqual([rk.iz, rk.changed], [["y>x"], 1]);
  assert.notEqual(tok(), once, "yeni token yazıldı");
  assert.equal(await decrypt(env, tok()), "tt-yeni-2");
  near(due(db, a.id), 15);
});
const imlec2 = db => db.prepare("SELECT next_sync_at FROM social_accounts").get().next_sync_at;

test("synctik4 kimliksiz parçalar: kimlik isteği yalnız turun ilk veri parçasında ve takipçi gerekenlerde (IG l1/o2, TT l1/o, LI o/li); YouTube değişmez; fetchParca kimlik verilmezse eskisi gibi ister", async t => {
  const { kimliksizMi } = await import("./oauth.js");
  const kimlikli = [["instagram", 1], ["instagram", PARCA_O2], ["tiktok", 1], ["tiktok", PARCA_OLCUM], ["linkedin", PARCA_OLCUM], ["linkedin", PARCA_LI],
    ["youtube", 1], ["youtube", 2], ["youtube", PARCA_OLCUM], ["youtube", PARCA_V1], ["youtube", PARCA_V2]];
  const kimliksiz = [["instagram", 2], ["instagram", 3], ["instagram", PARCA_OLCUM], ["instagram", PARCA_O1B], ["instagram", PARCA_KITLE], ["tiktok", 2],
    ["linkedin", PARCA_TOPLAM + 1], ["linkedin", PARCA_KUNYE], ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([s, d]) => ["linkedin", sirketParca(s, d)])];
  for (const [p, k] of kimlikli) assert.equal(kimliksizMi(p, parcaOf(p, k)), false, `${p} ${k}`);
  for (const [p, k] of kimliksiz) assert.equal(kimliksizMi(p, parcaOf(p, k)), true, `${p} ${k}`);
  // Gönderisiz kip (tek ölçüm parçası) hep kimlikli
  for (const p of SYNCED) assert.equal(kimliksizMi(p, parcaOf(p, 0, false)), false, p);
  // fetchParca: kimlik verilirse kimliksiz parça profil istemez, kimliği kendisi taşır; verilmezse ister
  const f1 = fakeFetch(igRoutes([igIns, igOfset(32)]));
  const m1 = await fetchParca("instagram", "t", f1, parcaOf("instagram", PARCA_OLCUM), { kimlik: "1784" });
  assert.deepEqual([m1.external_id, m1.handle, f1.calls.some(c => c.url.startsWith(`${IGV}/me?`))], ["1784", null, false]);
  const f2 = fakeFetch(igRoutes([igIns, igOfset(32)]));
  const m2 = await fetchParca("instagram", "t", f2, parcaOf("instagram", PARCA_OLCUM));
  assert.deepEqual([m2.handle, f2.calls.some(c => c.url.startsWith(`${IGV}/me?`))], ["inf_ig", true]);
  // İki yolun verisi (kimlik dışında) aynı
  assert.deepEqual(m1.yama, m2.yama);
});

test("synctik4 kimliksiz parçada kalıcı yetki hatası veriyi boşla ezmez: LinkedIn ob (bütün türler 401), sk ve s (yetki listesi 401) hesabı REAUTH'a düşürür; geçici hata eskisi gibi yutulur", async t => {
  t.mock.method(console, "log", () => {});
  const yetki401 = [401, { message: "The token used in the request has been revoked by the user", serviceErrorCode: 65601, status: 401 }];
  for (const [k, kod, over] of [
    [PARCA_TOPLAM + 1, "ob", { [LI_POST]: yetki401 }],
    [PARCA_KUNYE, "sk", { [`${LI_R}organizationAcls?`]: yetki401 }],
    [sirketParca(0), "s", { [`${LI_R}organizationAcls?`]: yetki401 }],
  ]) {
    const { db, env } = await dilimKur();
    db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${k}'`).run();
    const toplam = () => ({ ...db.prepare("SELECT total_saves, audience FROM metric_snapshots ORDER BY id DESC").get() });
    const once = toplam();
    const r = await syncDueTam(env, fakeFetch(liRoutes(dilimRoutes([3, 2], over))), { parca: 1, max: 1 });
    assert.deepEqual([r.iz, r.failed], [[`${kod}>x`], 1], kod);
    assert.deepEqual({ ...db.prepare("SELECT status, error FROM social_accounts").get() }, { status: "error", error: REAUTH }, kod);
    assert.deepEqual(toplam(), once, `${kod}: ölçüm ezilmedi`);
  }
  // Geçici hata (500) kimliksiz ob'de yine yalnız o türü boşaltır, parça sürer (synctik3 davranışı)
  const { db, env } = await dilimKur();
  db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${PARCA_TOPLAM + 1}'`).run();
  const r = await syncDueTam(env, fakeFetch(liRoutes(dilimRoutes([3, 2], { [LI_POST]: [500, { message: "x" }] }))), { parca: 1, max: 1 });
  assert.deepEqual(r.iz, ["ob>sk"]);
  assert.equal(db.prepare("SELECT status FROM social_accounts").get().status, "connected");
});

// synctik4 inceleme 2: kimliksiz parçada hata yutulan çağrı (Instagram kitle, LinkedIn ob/sk/s) toplu geçici hatada veriyi boşla ezmesin
test("synctik4 inceleme 2: kimliksiz parçada istek hata dönerse kimlik yoklanır — sağlayıcı bütünüyle düştüyse (yoklama da 500) parça başarısız, ölçüm/kitle ve hata işareti yerinde; yoklama geçerse synctik3 davranışı; hatasız parçada yoklama yok", async t => {
  t.mock.method(console, "log", () => {});
  const b500 = [500, { message: "Internal Server Error", status: 500 }], b429 = [429, { message: "Too Many Requests", status: 429 }];
  const kitleOrg = '{"orgs":[{"id":"111","name":"SAAS Corner","vanity":"saascorner","followers":1234,"posts":3},{"id":"222","name":"Diğer","vanity":null,"followers":99,"posts":2}]}';
  // LinkedIn: ob (bütün türler 500), sk (yetki listesi 429), s (yetki listesi 500); kimlik yoklaması da 500 → parça düşer, hiçbir şey ezilmez
  for (const [k, kod, over] of [
    [PARCA_TOPLAM + 1, "ob", { [LI_POST]: b500 }],
    [PARCA_KUNYE, "sk", { [`${LI_R}organizationAcls?`]: b429 }],
    [sirketParca(0), "s", { [`${LI_R}organizationAcls?`]: b500 }],
  ]) {
    const { db, env } = await dilimKur();
    db.prepare("UPDATE metric_snapshots SET audience = ?, total_saves = 9").run(kitleOrg);
    db.prepare(`UPDATE social_accounts SET error = 'eski', next_sync_at = datetime('now', '-1 minutes') || '.0${k}'`).run();
    const olc = () => ({ ...db.prepare("SELECT total_saves, audience FROM metric_snapshots ORDER BY id DESC").get() });
    const once = olc();
    const f = fakeFetch(liRoutes(dilimRoutes([3, 2], { ...over, [LI_ME]: b500 })));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.deepEqual([r.iz, r.failed], [[`${kod}>x`], 1], kod);
    assert.equal(f.calls.filter(c => c.url.startsWith(LI_ME)).length, 1, `${kod}: bir yoklama`);
    assert.deepEqual(olc(), once, `${kod}: ölçüm ve kitle ezilmedi`);
    const h = db.prepare("SELECT status, error FROM social_accounts").get();
    assert.equal(h.status, "connected", kod);
    assert.notEqual(h.error, null, `${kod}: hata işareti silinmedi`);
  }
  // Yoklama geçer (yalnız o uç düştü): synctik3 davranışı — ob'de o türler null, sk'de orgs_err; hata işareti silinir
  {
    const { db, env } = await dilimKur();
    db.prepare(`UPDATE social_accounts SET error = 'eski', next_sync_at = datetime('now', '-1 minutes') || '.0${PARCA_KUNYE}'`).run();
    const f = fakeFetch(liRoutes(dilimRoutes([3, 2], { [`${LI_R}organizationAcls?`]: b429 })));
    const r = await syncDueTam(env, f, { parca: 1, max: 1 });
    assert.equal(r.failed, 0);
    assert.equal(r.iz[0].startsWith("sk>"), true, r.iz[0]);
    assert.equal(f.calls.filter(c => c.url.startsWith(LI_ME)).length, 1, "sk: yoklama");
    assert.deepEqual(JSON.parse(db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC").get().audience), { orgs_err: "429:http" });
    assert.deepEqual({ ...db.prepare("SELECT status, error, handle FROM social_accounts").get() }, { status: "connected", error: null, handle: "Ayşe Yılmaz" }, "yoklamanın adı işarete");
  }
  // Hatasız kimliksiz parça (sk, s) yoklama yapmaz
  {
    const { db, env } = await dilimKur();
    for (const [k, kod] of [[PARCA_KUNYE, "sk"], [sirketParca(0), "s"]]) {
      db.prepare(`UPDATE social_accounts SET next_sync_at = datetime('now', '-1 minutes') || '.0${k}'`).run();
      const f = fakeFetch(liRoutes(dilimRoutes([3, 2])));
      const r = await syncDueTam(env, f, { parca: 1, max: 1 });
      assert.equal(r.iz[0].startsWith(`${kod}>`) && !r.iz[0].endsWith(">x"), true, r.iz[0]);
      assert.equal(f.calls.filter(c => c.url.startsWith(LI_ME)).length, 0, `${kod}: yoklama yok`);
    }
  }
  // Instagram k: kitle istekleri 500 ve yoklama 500 → k düşer, bugünkü kitle yerinde; yoklama geçerse kitle NULL (synctik3); tam kitlede yoklama yok
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '+30 days')").run();
  db.prepare("INSERT INTO metric_snapshots (account_id, source, followers, audience, taken_at) SELECT id, 'oauth', 1, '{\"eski\":1}', datetime('now') FROM social_accounts").run();
  const kAc = () => db.prepare(`UPDATE social_accounts SET error = 'eski', next_sync_at = datetime('now', '-1 minutes') || '.0${PARCA_KITLE}'`).run();
  const aud = () => db.prepare("SELECT audience FROM metric_snapshots ORDER BY id DESC").get().audience;
  const tikK = async extra => {
    const f = fakeFetch(igRoutes([...extra, igIns, igOfset(32)]));
    return { r: await syncDueTam(env, f, { parca: 1, max: 1 }), me: f.calls.filter(c => c.url.startsWith(`${IGV}/me?`)).length };
  };
  kAc();
  const igB500 = [500, { error: { message: "An unexpected error has occurred", type: "OAuthException", code: 2 } }];
  let x = await tikK([[`${IGV}/me/insights?`, igB500], [`${IGV}/me?`, igB500]]);
  assert.deepEqual([x.r.iz, x.r.failed, x.me], [["k>x"], 1, 1]);
  assert.equal(aud(), '{"eski":1}', "kitle ezilmedi");
  assert.notEqual(db.prepare("SELECT error FROM social_accounts").get().error, null);
  kAc();
  x = await tikK([[`${IGV}/me/insights?`, igB500]]);
  assert.deepEqual([x.r.iz, x.me], [["k>ok"], 1]);
  assert.equal(aud(), null, "yoklama geçti: synctik3 gibi kitle yok");
  assert.equal(db.prepare("SELECT error FROM social_accounts").get().error, null);
  kAc();
  const tam = { follower_demographics: IG_AUD.follower_demographics, engaged_audience_demographics: IG_AUD.follower_demographics };
  x = await tikK([igAudience(tam)]);
  assert.deepEqual([x.r.iz, x.me], [["k>ok"], 0], "tam kitle: yoklama yok");
  assert.ok(JSON.parse(aud()).followers);
});

test("synctik4 inceleme 3: YouTube'un başarı yolu değişmez — son senkron işareti withToken'daki ayrı mark (vade + kira batch'i + işaret + yazım batch'i), yazım batch'inde isaretDeyim yok", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...YT_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "youtube", "UC1");
  db.prepare("UPDATE oauth_tokens SET expires_at = datetime('now', '+30 days')").run();
  db.prepare("UPDATE social_accounts SET error = 'sync', sync_changes = 2").run();
  const c = cagriSay(env.DB);
  const r = await syncDueTam({ ...env, DB: c.DB }, fakeFetch(ytRoutes([YT_OLD, ...ytPages(), ytTop200({ empty: [null, "all"] })])), { parca: 1, max: 1 });
  assert.equal(r.synced, 1, JSON.stringify(r));
  assert.equal(c.n(), 4, "vade sorgusu + kira batch'i + ayrı işaret (synctik3 gibi) + yazım batch'i");
  assert.deepEqual({ ...db.prepare("SELECT error, sync_changes FROM social_accounts").get() }, { error: null, sync_changes: 0 });
});

test("synctik4 Instagram o2 eski imleci: synctik3'ün yarım turu (o1 ilk 6'yı yazmış, imleç 52) yeni kodda o2'den sürer; D1'de bugünkü izlenmesi olmayanlar (6, 7) ve son üçte bir istenir, ortalama 12 gönderiden; geri almada 67 eski kodun bilmediği imleç (liste l1)", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("influencer", "a@x.co");
  await seed(db, env, a.id, "instagram", "1784");
  const tik = () => syncDueTam(env, fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)])), { parca: 1, max: 1 });
  for (const iz of ["l1>l2", "l2>l3", "l3>l4", "l4>o1", "o1>o1b"]) assert.deepEqual((await tik()).iz, [iz]);
  // Eski o1 ilk 6'yı yazmış gibi: 4 ve 5'in bugünkü izlenmesi D1'de (o1b koşmadan), imleç 52 (eski o2)
  const f0 = fakeFetch(igRoutes([igIns, igOfset(32)]));
  const ek = await fetchParca("instagram", "t", f0, parcaOf("instagram", PARCA_O1B));
  const iki = ek.yama.filter(y => ["https://www.instagram.com/p/N4/", "https://www.instagram.com/p/N5/"].includes(y.url));
  assert.equal(iki.length, 2);
  for (const y of iki) db.prepare("UPDATE posts SET audience = ? WHERE url = ?").run(JSON.stringify(y.audience), y.url);
  db.prepare(`UPDATE social_accounts SET next_sync_at = substr(next_sync_at, 1, 19) || '.0${PARCA_O2}'`).run();
  const f = fakeFetch(igRoutes([IG_REFRESH, igIns, igOfset(32)]));
  const r = await syncDueTam(env, f, { parca: 1, max: 1 });
  assert.deepEqual(r.iz, ["o2>k"]);
  assert.deepEqual(insightsOf(f), span(6, 12, i => `n${i}`), "6, 7 (D1'de yok) + son üçte bir");
  assert.deepEqual({ ...db.prepare("SELECT avg_views, posts_sampled FROM metric_snapshots ORDER BY id DESC").get() }, { avg_views: avgOf(span(0, 12, i => 1000 + i)), posts_sampled: 12 });
  // 67 yalnız Instagram'da o1b; öbür platformlarda bilinmeyen imleç ilk parçaya düşer
  assert.deepEqual(parcaOf("tiktok", PARCA_O1B), { tur: "liste", k: 1 });
  assert.deepEqual(parcaOf("instagram", PARCA_O1B, false), { tur: "olcum", k: PARCA_OLCUM });
  assert.ok(PARCA_O1B < KIRA_EK);
});

// hsux12: "Son eşitleme" yalnız biten senkron turundan (social_accounts.last_sync_at, 0061; syncDue bitir). updated_at'i yazan öteki yollar
// (hata, uyuşmazlık sayacı, ara parça) last_sync_at'e dokunmaz; liste alanı olduğu gibi döner
test("hsux12 last_sync_at: yalnız biten tur yazar; hata, uyuşmazlık ve ara parça yazmaz; liste alanı döner", async t => {
  t.mock.method(console, "log", () => {});
  const { db, env, call, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY, POSTS_ENABLED: "1" });
  const a = await join("brand", "son@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  const satir = () => ({ ...db.prepare("SELECT last_sync_at, updated_at, next_sync_at FROM social_accounts WHERE user_id = ? AND platform = 'tiktok'").get(a.id) });
  const liste = async () => (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "tiktok");
  const vadeli = () => db.prepare("UPDATE social_accounts SET next_sync_at = NULL WHERE user_id = ?").run(a.id);
  const eski = () => db.prepare(`UPDATE social_accounts SET last_sync_at = '2000-01-02 00:00:00', updated_at = '2000-01-02 00:00:00',
    connected_at = '2000-01-01 00:00:00', created_at = '2000-01-01 00:00:00' WHERE user_id = ?`).run(a.id);

  // Hiç eşitlenmemiş bağ: updated_at dolu, last_sync_at null (yanıtta alan var, değeri null)
  let r = await liste();
  assert.equal(r.status, "connected");
  assert.ok(r.updated_at);
  assert.ok("last_sync_at" in r);
  assert.equal(r.last_sync_at, null);

  // Ara parça (gönderiler açık: l1 → ölçüm; parca 1 yalnız l1'i koşar): tur bitmedi, last_sync_at yok
  const ara = await syncDueTam(env, fakeFetch(ttRoutes()), { budget: 60, d1: 80, parca: 1 });
  assert.deepEqual([ara.synced, ara.ara], [0, 1]);
  assert.equal(satir().last_sync_at, null);
  assert.equal((await liste()).last_sync_at, null);

  // Turun kalanı: tur bitti → last_sync_at şimdi (aynı UPDATE), liste döner
  const son = await syncDueTam(env, fakeFetch(ttRoutes()), { budget: 60, d1: 80 });
  assert.equal(son.synced, 1);
  const s1 = satir();
  assert.match(s1.last_sync_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.ok(Math.abs(Date.parse(s1.last_sync_at.replace(" ", "T") + "Z") - Date.now()) < 5000, s1.last_sync_at);
  r = await liste();
  assert.equal(r.last_sync_at, s1.last_sync_at);
  assert.equal(r.status, "connected");

  // Başarısız tur (ölçüm ucu 500): hata işareti updated_at'i yazar, last_sync_at yerinde
  eski(); vadeli();
  const bozuk = fakeFetch(ttRoutes([[`${TT}/user/info/`, [500, { error: { code: "internal_error", message: "" } }]]]));
  assert.equal((await syncDueTam(env, bozuk, { budget: 60, d1: 80 })).failed, 1);
  let s = satir();
  assert.equal(s.last_sync_at, "2000-01-02 00:00:00");
  assert.notEqual(s.updated_at, "2000-01-02 00:00:00", "hata işareti updated_at'i yazdı (eski davranış: kart 'az önce' derdi)");
  r = await liste();
  assert.deepEqual([r.status, r.reason, r.last_sync_at], ["error", "sync", "2000-01-02 00:00:00"]);

  // Kimlik uyuşmazlığı (sayaç, sınırın altında): updated_at yazılır, last_sync_at yerinde
  db.prepare("UPDATE social_accounts SET error = NULL WHERE user_id = ?").run(a.id);
  eski(); vadeli();
  const baska = fakeFetch(ttRoutes([[`${TT}/user/info/`, [200, { data: { user: { open_id: "tt-baska", username: "x", follower_count: 1 } }, error: { code: "ok", message: "" } }]]]));
  assert.equal((await syncDueTam(env, baska, { budget: 60, d1: 80 })).changed, 1);
  s = satir();
  assert.equal(s.last_sync_at, "2000-01-02 00:00:00");
  assert.notEqual(s.updated_at, "2000-01-02 00:00:00");
  assert.equal(db.prepare("SELECT sync_changes FROM social_accounts WHERE user_id = ?").get(a.id).sync_changes, 1);

  // connected_at tek başına süzmez (inceleme 1): son turdan yeni connected_at alanı gizlemez; sıfırlama finishOAuth'ta (ayrı test)
  db.prepare("UPDATE social_accounts SET connected_at = datetime('now'), sync_changes = 0 WHERE user_id = ?").run(a.id);
  r = await liste();
  assert.equal(r.last_sync_at, "2000-01-02 00:00:00");
  assert.ok(r.updated_at);
  // Sonraki tam tur yine yazar
  vadeli();
  assert.equal((await syncDue(env, fakeFetch(ttRoutes()))).synced, 1);
  assert.notEqual(satir().last_sync_at, "2000-01-02 00:00:00");
  assert.equal((await liste()).last_sync_at, satir().last_sync_at);
});

// hsux12 inceleme 1: "Paylaşım izni ver" ya da aynı hesabı yeniden bağlama finishOAuth upsert'inden geçer (connected_at = şimdi);
// ölçümler kaldığı için "Son eşitleme" de kalır. Başka hesap ya da koparılmış bağ (external_id NULL) alanı sıfırlar
test("hsux12 finishOAuth: aynı hesap yeniden bağlanınca last_sync_at kalır; başka hesap ve koparıp yeniden bağlama sıfırlar; göçsüz bağlama düşmez", async t => {
  t.mock.method(console, "log", () => {});
  let net = fakeFetch([]);
  t.mock.method(globalThis, "fetch", (...a) => net(...a));
  const { db, env, call, join } = await setup({ ...IG_ENV, OAUTH_TOKEN_KEY: KEY });
  const a = await join("influencer", "yb@x.co");
  const connect = async routes => {
    const ticket = await land(env, await start(call, a.token));
    net = fakeFetch(routes);
    const r = await finish(call, a.token, ticket);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  };
  const son = () => db.prepare("SELECT last_sync_at FROM social_accounts WHERE user_id = ? AND platform = 'instagram'").get(a.id).last_sync_at;
  const liste = async () => (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "instagram");
  const tur = () => db.prepare("UPDATE social_accounts SET last_sync_at = '2000-01-02 00:00:00', connected_at = '2000-01-01 00:00:00' WHERE user_id = ?").run(a.id);
  MISSING.last_sync_at = false;
  try {
    await connect(igRoutes());
    assert.equal(son(), null);
    tur();
    // Aynı hesap (1784) yeniden: connected_at şimdi, last_sync_at ve liste aynı
    await connect(igRoutes());
    assert.equal(son(), "2000-01-02 00:00:00");
    assert.notEqual(db.prepare("SELECT connected_at FROM social_accounts WHERE user_id = ?").get(a.id).connected_at, "2000-01-01 00:00:00");
    assert.equal((await liste()).last_sync_at, "2000-01-02 00:00:00");
    // Başka hesap (9999): önceki hesabın turu sayılmaz
    await connect(igRoutes([IG_9999]));
    assert.equal(son(), null);
    assert.equal((await liste()).last_sync_at, null);
    // Koparıp aynı hesabı yeniden bağlama: koparma external_id'yi NULL yapar (ölçümler silinir) → sıfır
    tur();
    net = fakeFetch([]);
    assert.equal((await call("POST", "/app/disconnect", { token: a.token, body: { platform: "instagram" } })).status, 200);
    await connect(igRoutes([IG_9999]));
    assert.equal(son(), null);
    // Göçsüz (0061 yok): bağlama bir kez sütunsuz yola düşer, 200 döner
    db.exec("ALTER TABLE social_accounts DROP COLUMN last_sync_at");
    await connect(igRoutes());
    assert.equal(MISSING.last_sync_at, true);
    assert.equal(db.prepare("SELECT external_id FROM social_accounts WHERE user_id = ?").get(a.id).external_id, "1784");
    assert.equal("last_sync_at" in await liste(), false);
  } finally {
    MISSING.last_sync_at = false;
  }
});

test("hsux12 last_sync_at: göç (0061) uygulanmadan worker düşmez — senkron turu biter, liste alanı göndermez (updated_at'e düşer)", async t => {
  const log = t.mock.method(console, "log", () => {});
  const db = freshDb();
  db.exec("ALTER TABLE social_accounts DROP COLUMN last_sync_at");
  const { env, call, join } = await setup({ ...TT_ENV, OAUTH_TOKEN_KEY: KEY }, db);
  const a = await join("brand", "gocsuz@x.co");
  await seed(db, env, a.id, "tiktok", "tt-1");
  MISSING.last_sync_at = false;
  try {
    const r = await syncDueTam(env, fakeFetch(ttRoutes()), { budget: 60, d1: 80 });
    assert.deepEqual([r.synced, r.failed, r.changed], [1, 0, 0]);
    near(due(db, a.id), 1435);
    assert.equal(MISSING.last_sync_at, true);
    assert.ok(log.mock.calls.some(c => c.arguments.join(" ") === "no column last_sync_at"));
    assert.equal(count(db, "metric_snapshots"), 1);
    const tt = (await call("GET", "/app/connections", { token: a.token })).body.connections.find(c => c.platform === "tiktok");
    assert.equal(tt.status, "connected");
    assert.ok(tt.updated_at);
    assert.equal("last_sync_at" in tt, false);
    // Bayrak kalkınca (yeni isolate) ve sütun hâlâ yoksa liste de sütunsuz yola bir kez düşer
    MISSING.last_sync_at = false;
    const l = await listConnections(env, a.id, "brand");
    assert.equal("last_sync_at" in l.find(c => c.platform === "tiktok"), false);
    assert.equal(MISSING.last_sync_at, true);
  } finally {
    MISSING.last_sync_at = false;
  }
});

test("hsux12 kolonOr: yalnız o sütunun 'no such column' hatasında bir kez sütunsuz; başka hata atılır; bütçe yoksa ilk hata", async t => {
  t.mock.method(console, "log", () => {});
  const { kolonOr, kolonYok } = await import("./oauth.js");
  assert.equal(kolonYok(new Error("D1_ERROR: no such column: last_sync_at: SQLITE_ERROR"), "last_sync_at"), true);
  assert.equal(kolonYok(new Error("no such column: social_accounts.last_sync_at"), "last_sync_at"), true);
  assert.equal(kolonYok(new Error("no such column: last_sync_atx"), "last_sync_at"), false);
  assert.equal(kolonYok(new Error("no such table: social_accounts"), "last_sync_at"), false);
  try {
    MISSING.last_sync_at = false;
    const seen = [];
    const v = await kolonOr("last_sync_at", son => { seen.push(son); if (son) throw new Error("no such column: last_sync_at"); return "sutunsuz"; });
    assert.deepEqual([v, seen, MISSING.last_sync_at], ["sutunsuz", [true, false], true]);
    // Bayrak açıkken doğrudan sütunsuz (yeniden deneme yok)
    seen.length = 0;
    assert.equal(await kolonOr("last_sync_at", son => { seen.push(son); return "x"; }), "x");
    assert.deepEqual(seen, [false]);
    MISSING.last_sync_at = false;
    await assert.rejects(kolonOr("last_sync_at", () => { throw new Error("UNIQUE constraint failed"); }), /UNIQUE/);
    assert.equal(MISSING.last_sync_at, false);
    await assert.rejects(kolonOr("last_sync_at", son => { if (son) throw new Error("no such column: last_sync_at"); return 1; }, () => false), /no such column/);
  } finally {
    MISSING.last_sync_at = false;
  }
});
