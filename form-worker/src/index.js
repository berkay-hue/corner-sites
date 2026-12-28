// Corner sitelerinin form alıcısı. Siteler (Cloudflare Pages) formu JSON olarak POST /submit eder:
//   { page: "/iletisim", fields: [["Ad", "..."], ["E-posta", "..."]], hp: "" }
// Kayıt D1'e yazılır; e-posta MAIL binding'i (Email Routing) üzerinden MAIL_TO adresine gider.
import { EmailMessage } from "cloudflare:email";
import { platform, emailUnverified, appKey, smcIpBanned } from "./platform.js";
import { metaCallback, oauthCallback, syncDue, senkronHazir, senkronYoklama } from "./oauth.js";
import { metricsEnabled } from "./metrics.js";
import { generate, genDay, reserve, keyOf, ipPrefix, DECR, aivideoGizli } from "./generate.js";
import { publish, publishTick, PUBLISH_CRON } from "./publish.js";
import { isMediaGet, mediaGet } from "./publish-media.js";
import { cmsTick, cmsOAuthCallback } from "./cms.js";
import { radarTick } from "./radar.js";
import { odeme, odemeCron } from "./odeme.js";
import { chatbot } from "./chatbot.js";
import { SITES } from "./sites.js";
// K1 Kütüphane: imzalı /v/:id okuma (oturumsuz, HMAC + 15 dk; <video src> için)
import { isVarlikGet, varlikImzaGet, varlikTemizUygula } from "./varlik.js";
import { cronAn, cronSaat, epostaPayi, saatlikTemizlik, SYNC_TUR, SYNC_PARCA, senkronTuru, cmsBosta, saatlikIz, sayanFetch, senkronSatir } from "./cron-saatlik.js";   // cron17: saatlik dalın tek batch temizliği (UTC saat % 3 dönüşümlü); cron17c: senkron turu + gözlem satırı
import { puanRaporTick, PUAN_RAPOR_D1_MAX } from "./aivideo-puan-rapor.js";
import { proArkaKuyruk } from "./aivideo-pro-arka.js";
import { geciciTemizle, geciciTuru, GECICI_LISTE_SEYREK } from "./aivideo-pro-gecici.js";   // vpux36: eleştiri kuyruğunun geçici temas sayfaları (R2, ≤ 1 sa; saatlik + 10 dk)
import { olayLog, yolAnahtar } from "./olay-log.js";   // 25.12 gözlem: 5xx yanıt başına tek satır olay (kişisel veri yok)

// 10 dakikada IP başına en fazla RATE, ağ öneki (IPv4 /24, IPv6 /48) başına NET_RATE gönderim;
// site başına günde en fazla SUBMIT_MAIL_DAY (varsayılan MAIL_DAY) bildirim e-postası
const MAX_FIELDS = 30, MAX_LEN = 5000, RATE = 5, NET_RATE = 10, MAIL_DAY = 200;

// Bizim Pages projelerimiz: blog-deploy.yml'deki "web-${host%%.*}" adları (app.* alt alanları hariç: "web-app" bizim değil)
// ve sites.js önizlemeleri (web-brandcorner, web-smcapp). PAGES_PROJECTS (virgüllü) verilirse sabit liste yerine o kullanılır.
const PAGES = ["web-saascorner", "web-cornergroup", "web-socialmediacorner", "web-salescorner", "web-yalcinberkay", "web-brandcorner", "web-wishceo"];
const LOCAL = new Set(["localhost", "127.0.0.1"]);

function pagesProjects(env) {
  const list = env.PAGES_PROJECTS ? String(env.PAGES_PROJECTS).split(",").map(p => p.trim()).filter(Boolean) : PAGES;
  return [...new Set([...list, ...Object.values(SITES).map(s => s.preview).filter(Boolean)])];
}
// <proje>.pages.dev ya da tek etiketli <dal>.<proje>.pages.dev (sites.js previewSite ile aynı biçim)
const ownPages = (env, h) => pagesProjects(env).some(p => {
  const tail = `${p}.pages.dev`;
  return h === tail || (h.endsWith("." + tail) && /^[a-z0-9-]+$/.test(h.slice(0, -tail.length - 1)));
});

function allowedOrigin(env, origin) {
  if (!origin) return null;
  let u;
  try { u = new URL(origin); } catch { return null; }
  // http yalnız yerel geliştirmede (localhost, 127.0.0.1); öbür her origin https olmalı
  if (u.protocol !== "https:" && !(u.protocol === "http:" && LOCAL.has(u.hostname))) return null;
  // DEV_ORIGINS: yalnızca yerel geliştirme (wrangler dev --var), canlıda tanımlı değil
  if ((env.DEV_ORIGINS || "").split(",").includes(origin)) return origin;
  const h = u.hostname;
  const ok = String(env.ALLOWED_HOSTS || "").split(",").some(d => d && (h === d || h === "www." + d)) || ownPages(env, h);
  return ok ? origin : null;
}

// Hız sınırı anahtarı: IPv4 /24, IPv6 /48 (ipPrefix'in /64'ü kısaltılır; IPv4-mapped IPv6 IPv4 sayılır)
function netPrefix(ip) {
  const p = ipPrefix(ip);
  if (p.endsWith("::/64")) return p.split(":").slice(0, 3).join(":") + "::/48";
  const v4 = p.split(".");
  return v4.length === 4 ? `${v4.slice(0, 3).join(".")}.0/24` : p;
}

function mailCap(env) {
  const v = env.SUBMIT_MAIL_DAY;
  if (v === undefined || v === null || String(v).trim() === "") return MAIL_DAY;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : MAIL_DAY;
}

// gen_usage'ta koşullu artış (generate.js reserve, atomik): item | false (sınır dolu) | null (tablo yok, sınır atlanır)
async function counter(env, day, item) {
  try { return (await reserve(env.DB, day, [item])).ok ? item : false; }
  catch (e) { if (/no such table/i.test(e?.message || "")) return null; throw e; }
}

// Doğrulama kapısındaki uçlar: taslak/video/seslendirme/SEO üretimi, Pexels araması (GET /gen/stock; deneme hakkı aramada düşer)
// ve deneme görseli (POST /gen/stock/use). generate() yolu birebir eşler (ROUTES[pathname]), sondaki eğik çizgi 404 olur.
// Video yükleme (POST /publish/media; publish() da birebir eşler) KV yazması harcar: kapıda.
const GATED = new Set(["/gen/linkedin", "/gen/instagram", "/gen/blog", "/gen/video", "/gen/refine", "/gen/tts", "/gen/seo", "/gen/aivideo", "/gen/hakem", "/gen/stock/use", "/publish/media"].map(p => `POST ${p}`).concat("GET /gen/stock"));
// Chatbot paneli: bot oluşturma (POST /gen/bot), güncelleme (/gen/bot/:id; chatbot() GET dışı her yöntemi güncellemeye verir),
// test sohbeti (LLM harcar), web anahtarı yenileme ve Instagram kanalı bağlama. Serbest: bütün GET'ler, sil, konusma/:kid ve
// lead/:lid alt yolları (kullanıcı botunu her zaman silebilir, devralabilir). chatbot() /gen/bot sonrasını baştaki ve sondaki
// eğik çizgilerden arındırarak eşler (/gen/bot/, /gen/bot//7/test/ aynı uca gider); kapı da aynı parçalara bakar, yoksa
// fazladan eğik çizgi kapıyı atlatır.
const botParts = p => { const r = p.slice("/gen/bot".length).replace(/^\/+|\/+$/g, ""); return r ? r.split("/") : []; };
const BOT_GATED = new Set(["test", "anahtar", "kanal/ig"]);
// A14 otomatik blog yazarı (cms modülü CMS_ROUTES, /app/cms…, /app/cmsposts…, /app/cmsoauth…): GET dışı uçlar varsayılan kapıda
// (bağlama, ayar, çalıştırma, sürdürme, yeniden deneme, düzenleme, erteleme, OAuth); yalnız durdurma/kaldırma/atlama/önizleme
// serbest, kullanıcı otomatik yayını her zaman durdurabilir. Anahtar platform() eşlemesiyle aynı (appKey: sondaki eğik çizgi atılır).
const CMS_FREE = new Set(["POST cms/:id/pause", "POST cms/:id/disconnect", "POST cmsposts/:id/skip", "POST cmsposts/:id/view"]);
const cmsGated = (m, p) => { const k = m !== "GET" && appKey(m, p); return !!k && /^\S+ cms(posts|oauth)?(\/|$)/.test(k) && !CMS_FREE.has(k); };
// Faz 13 Rakip Radarı (radar modülü, /app/radar…, /app/radarkayit…): ekleme, düzenleme, tarama, kayıt ekleme ve beğeni kapıda;
// firma ve kayıt silme serbest (kullanıcı verisini her zaman kaldırabilir). Anahtar appKey ile (platform() eşlemesiyle aynı).
const RADAR_FREE = new Set(["POST radar/:id/delete", "POST radarkayit/:id/delete", "POST radartakip/:id/delete"]);
const radarGated = (m, p) => { const k = m !== "GET" && appKey(m, p); return !!k && /^\S+ radar(kayit|takip)?(\/|$)/.test(k) && !RADAR_FREE.has(k); };
// K1 Kütüphane (varlik modülü, /app/varlik…): oluşturma, dosya/küçük resim yükleme ve düzenleme kapıda; silme serbest
// (kullanıcı dosyasını her zaman kaldırabilir). Anahtar appKey ile (platform() eşlemesiyle aynı).
// K4 marka kiti: PUT kapıda, silme serbest. Çöp (0055): kalıcı silme ve çöpü boşaltma serbest; geri alma kapıda (kullanım).
// ktux3: toplu çöpe taşıma (cop-tasi) tekil sil gibi serbest
const VARLIK_FREE = new Set(["POST varlik/:id/sil", "POST marka-kit/sil", "POST varlik/:id/kalici-sil", "POST varlik/cop-bosalt", "POST varlik/cop-tasi"]);
const varlikGated = (m, p) => { const k = m !== "GET" && appKey(m, p); return !!k && /^\S+ (varlik|marka-kit)(\/|$)/.test(k) && !VARLIK_FREE.has(k); };
// E1a editör projeleri (editor modülü, /app/editor…): oluşturma (POST) ve kaydetme (PUT) kapıda; silme serbest.
// E3 AI kurgu (POST editor/:id/ai, editor-ai.js) da kapıda (kredi düşer). E4 (editor-gecmis.js): geçmiş okuma/geri yükleme
// (GET/POST editor/:id/gecmis) serbest, AI geri bildirimi (POST editor/:id/geri) kapıda.
const EDITOR_FREE = new Set(["POST editor/:id/sil", "POST editor/:id/gecmis"]);
const editorGated = (m, p) => { const k = m !== "GET" && appKey(m, p); return !!k && /^\S+ editor(\/|$)/.test(k) && !EDITOR_FREE.has(k); };
const gatedPath = (m, p) => {
  if (p === "/gen/bot" || p.startsWith("/gen/bot/")) { const b = botParts(p); return m !== "GET" && (b.length <= 1 || BOT_GATED.has(b.slice(1).join("/"))); }
  if (p.startsWith("/app/")) return cmsGated(m, p) || radarGated(m, p) || varlikGated(m, p) || editorGated(m, p);
  return GATED.has(`${m} ${p}`);
};
const seoCheck = async req => { try { return (await req.clone().json())?.check === true; } catch { return false; } };
// Kapatma serbest (chatbot-ig.js: kullanıcı kanalı her zaman bırakabilir; CMS_FREE gibi): kanal/ig gövdesi {aktif:false} ya da
// güncelleme (/gen/bot/:id) gövdesi yalnız surum + aktif:false + web{aktif:false, alanlar, gorunum} ise kapı açık. Açan ya da
// başka alanı (niyetler, ai, menu…) değiştiren her gövde kapıda kalır; bozuk gövdeyi uç kendisi reddeder.
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const botOff = async (p, req) => {
  const b = botParts(p), y = b.slice(1).join("/");
  if (b.length !== 1 && y !== "kanal/ig") return false;
  let g; try { g = await req.clone().json(); } catch { return false; }
  if (!isObj(g)) return false;
  if (y === "kanal/ig") return g.aktif === false;
  const ks = Object.keys(g);
  return ks.some(k => k === "aktif" || k === "web") && ks.every(k => k === "surum" || (k === "aktif" && g.aktif === false)
    || (k === "web" && isObj(g.web) && g.web.aktif === false && Object.keys(g.web).every(w => ["aktif", "alanlar", "gorunum"].includes(w))));
};

const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }) },
});

// Her yanıta (JSON, düz metin OAuth hatası, OPTIONS, 404, n8n aktarımı) CSP ve nosniff: yanıt tarayıcıda belge olarak açılsa da
// betik/çerçeve/kaynak yüklenmez, tür tahmini yapılmaz. Yanıt kendi değerini vermişse korunur. Başlıkları değişmez (immutable) bir
// yanıtta kopya üzerinden yazılır; 101 (WebSocket yükseltmesi) olduğu gibi döner.
const SEC_HDR = [["content-security-policy", "default-src 'none'; frame-ancestors 'none'"], ["x-content-type-options", "nosniff"]];
function harden(r) {
  if (!r || r.status === 101 || r.webSocket) return r;
  const eksik = SEC_HDR.filter(([k]) => !r.headers.has(k));
  if (!eksik.length) return r;
  try { for (const [k, v] of eksik) r.headers.set(k, v); return r; }
  catch { const c = new Response(r.body, r); for (const [k, v] of eksik) c.headers.set(k, v); return c; }
}

// İstek yönlendirmesi; fetch() her yanıtı harden() ile döner
async function route(req, env, ctx) {
  const url = new URL(req.url);
  // Chatbot (chatbot modülü): web widget'ı /bot/w/* (müşteri sitelerinden; Origin'i botun web_alanlar listesiyle kendisi
  // denetler, OPTIONS ve CORS başlıklarını kendisi verir) ve Instagram DM webhook'u /bot/ig/webhook (Meta sunucusu, Origin
  // yok, X-Hub-Signature-256 ile korunur). Genel OPTIONS'tan ÖNCE: widget origin'leri ALLOWED_HOSTS'ta değil.
  // allowedOrigin'den de ÖNCE (botcfg): /bot/* yolları platform origin'ini hiç kullanmaz; her widget isteğinde boşa URL ayrıştırma
  // ve Pages listesi kurulmasın (ücretsiz plan 10 ms CPU). ctx şart: webhook 200'ü hemen döner, işi ctx.waitUntil içinde yapar.
  if (url.pathname.startsWith("/bot/")) return chatbot(req, url, env, null, ctx);
  const origin = allowedOrigin(env, req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, {
    status: origin ? 204 : 403,
    headers: origin ? { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST, PUT", "access-control-allow-headers": "content-type, authorization", "access-control-max-age": "86400", vary: "Origin" } : {},
  });
  // Yayın videosu (publish-media.js): GET/HEAD /publish/media/<key> herkese açık (Meta/TikTok sunucuları çeker; Origin, oturum,
  // IP yasağı ve e-posta kapısı yok). PUBLISH_ENABLED kapalıyken 503. harden() yalnız eksik CSP/nosniff ekler, content-type kalır.
  if (isMediaGet(req, url)) return mediaGet(req, url, env);
  // K1 Kütüphane varlığı imzalı okuma (varlik modülü): oturumsuz, imza süresi 15 dk, Range destekli
  if (isVarlikGet(req, url)) return varlikImzaGet(req, url, env);
  if (url.pathname.startsWith("/rakip/")) return rakip(req, url, env, origin);
  // Meta'nın deauthorize ve veri silme geri çağrıları (oauth modülü; imzalı, sunucudan sunucuya)
  if (/^\/oauth\/instagram\/(deauthorize|delete)$/.test(url.pathname)) return metaCallback(req, url, env);
  // A14 blog sitesi bağlama dönüşü (cms modülü; WordPress.com vb.): genel /oauth/ dönüşünden önce
  const cmsCb = url.pathname.match(/^\/oauth\/cms\/([a-z]+)\/callback$/);
  if (cmsCb) return cmsOAuthCallback(req, env, cmsCb[1]);
  // Sosyal hesap bağlama dönüşü (oauth modülü): sağlayıcı yönlendirmesinde Origin yok, platform() dışında
  if (url.pathname.startsWith("/oauth/")) return oauthCallback(req, url, env);
  // iyzico (odeme modülü): ödeme formu dönüşü (tarayıcı iyzico'dan gelir) ve webhook (iyzico sunucusu) Origin/IP yasağı/e-posta
  // kapılarının dışında; ikisi de sonucu iyzico'dan ya da imzadan doğrular. Öbür /odeme/* uçları aşağıda normal kapılardan geçer.
  if (/^\/odeme\/(donus|webhook|paket\/donus)\/?$/.test(url.pathname)) return odeme(req, url, env, origin, ctx);
  // 01.12 IP yasağı kapısı (platform modülü smcIpBanned; yönetimden IP yasakla): app.socialmediacorner.co'dan gelen ve istemci IP'si
  // ip_bans'ta olan istek /auth, /app, /gen, /publish uçlarında 403 banned (giriş, kayıt, üretim, yayın). Yönetim uçları (/app/admin)
  // hariç: yasak yanlış IP'ye düşerse yönetici kaldırabilsin. Öbür siteler sorgusuz geçer; 0024 uygulanmadan kapı açık.
  if (/^\/(auth|app|gen|publish|odeme)(\/|$)/.test(url.pathname) && !url.pathname.startsWith("/app/admin")
    && await smcIpBanned(env, req, origin)) return json({ ok: false, error: "banned" }, 403, origin);
  // E-posta doğrulama kapısı (platform modülü emailUnverified): app.socialmediacorner.co'da adresini doğrulamamış oturum ücretli
  // üretim uçlarını, blog otomatiğini (bağlama/çalıştırma) ve bot ayarını kullanamaz → 403 email_unverified (istemci Hesap
  // sayfasına yönlendirir). platform() yönlendirmesinden ÖNCE, Origin süzgeci aynı. Oturumsuz istek, SMTP'siz kurulum, başka site ve
  // e-posta doğrulama göçü uygulanmadan (sütun yok) kapı açıktır; uçların kendi oturum/kota denetimi aynen çalışır. SEO kota sorgusu (check) serbest.
  // Yöntem de eşlenir: GET /gen/bot (liste), GET /gen/tts/sesler gibi ücretsiz okumalar kapıda değil.
  // Bot kanalını kapatma (botOff: kanal/ig aktif:false, güncellemede aktif/web.aktif false) da serbest.
  if (gatedPath(req.method, url.pathname) && !(url.pathname === "/gen/seo" && await seoCheck(req))
    && !(url.pathname.startsWith("/gen/bot/") && await botOff(url.pathname, req)) && await emailUnverified(env, req, origin)
    && !(url.pathname === "/gen/aivideo" && await aivideoGizli(env, req, origin))) return json({ ok: false, error: "email_unverified" }, 403, origin);
  // Chatbot paneli (chatbot modülü): /gen/bot ve /gen/bot/…; generate()'ten ÖNCE (yoksa 404). BOT_ENABLED kapalıyken 503 not_ready
  if (url.pathname === "/gen/bot" || url.pathname.startsWith("/gen/bot/")) return chatbot(req, url, env, origin, ctx);
  // app.socialmediacorner.co taslak üretimi (generate modülü); GEN_ENABLED kapalıyken 503 not_ready
  if (url.pathname.startsWith("/gen/")) return generate(req, url, env, origin, ctx);
  // Onaylı gönderilerin yayın kuyruğu (publish modülü); PUBLISH_ENABLED kapalıyken 503 not_ready, D1'e dokunmaz
  if (url.pathname.startsWith("/publish/")) return publish(req, url, env, origin);
  // brandcorner.co platformu: üyelik ve panel
  if (/^\/(auth|app)\//.test(url.pathname)) return platform(req, url, env, origin, deliver, ctx);
  // app.socialmediacorner.co iyzico aboneliği (odeme modülü): /odeme/durum, /odeme/sayfa (form POST), /odeme/iptal.
  // ODEME_ENABLED + IYZICO secret (ya da eski 4 IYZICO_*) yoksa 503 odeme_kapali (iptal yalnız anahtarlara bakar).
  if (url.pathname.startsWith("/odeme/")) return odeme(req, url, env, origin, ctx);
  if (url.pathname !== "/submit" || req.method !== "POST") return json({ ok: false }, 404, origin);
  if (!origin) return json({ ok: false, error: "origin" }, 403, null);

  let data;
  try { data = await req.json(); } catch { return json({ ok: false, error: "json" }, 400, origin); }
  // Bal küpü dolduysa bot: sessizce başarılı dön
  if (data.hp) return json({ ok: true }, 200, origin);
  const fields = (Array.isArray(data.fields) ? data.fields : []).slice(0, MAX_FIELDS)
    .map(f => [String(f?.[0] ?? "").slice(0, 100).trim(), String(f?.[1] ?? "").slice(0, MAX_LEN).trim()])
    .filter(([k, v]) => k && v);
  if (!fields.length) return json({ ok: false, error: "empty" }, 400, origin);

  const ip = req.headers.get("cf-connecting-ip") || "";
  const site = new URL(origin).hostname.replace(/^www\./, "");
  const page = String(data.page || "/").slice(0, 300);
  const now = Date.now(), day = genDay(now);
  // Ağ öneki başına 10 dakikalık sabit pencere (gen_usage, genCleanup 2 günde siler); /64 içinde adres değiştirmek aşmaz
  const net = await counter(env, day, { name: "net", kind: "sn", key: await keyOf(env, day, "sn", `${netPrefix(ip)}|${Math.floor(now / 600e3)}`), inc: 1, max: NET_RATE });
  if (net === false) return json({ ok: false, error: "rate" }, 429, origin);
  // Tam IP sınırı: sayma ve yazma tek ifadede (eşzamanlı istekler aynı sayıyı okuyup sınırı aşamaz); ip sütunu bugünkü gibi ham IP
  const row = await env.DB.prepare("INSERT INTO submissions (site, page, fields, ip, ua) SELECT ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM submissions WHERE ip = ? AND created_at > datetime('now', '-10 minutes')) < ? RETURNING id, created_at")
    .bind(site, page, JSON.stringify(fields), ip, (req.headers.get("user-agent") || "").slice(0, 300), ip, RATE).first();
  if (!row) {
    if (net) await env.DB.prepare(DECR).bind(1, day, net.key).run();
    return json({ ok: false, error: "rate" }, 429, origin);
  }
  // Site başına günlük e-posta tavanı: aşan kayıt D1'de kalır, e-postası gitmez; error 'mail_cap' cron'da da denenmez
  const cap = mailCap(env);
  // *.pages.dev önizlemeleri tek kovada: dal etiketi istemcinin seçtiği Origin'den gelir (x1., x2. … ayrı site sayılıp tavanı çoğaltmasın)
  const capSite = site.endsWith(".pages.dev") ? "pages.dev" : site;
  const mail = cap > 0 ? await counter(env, day, { name: "mail", kind: "sm", key: await keyOf(env, day, "sm", capSite), inc: 1, max: cap }) : false;
  if (mail === false) await env.DB.prepare("UPDATE submissions SET error = 'mail_cap' WHERE id = ?").bind(row.id).run();
  else await deliver(env, { ...row, site, page, fields });
  return json({ ok: true }, 200, origin);
}

// 25.12 gözlem (olay-log.js): durum ≥ 500 olan HER yanıt için tek satır { olay: "hata", kod: "http5xx", yontem, yol (kimliksiz rota
// anahtarı), status, yanit_kod (JSON gövdenin error alanı) }; yakalanmamış istisna da (status 500, yanit_kod "istisna") yazılıp aynen
// yeniden atılır (yanıt davranışı değişmez). Gövde yalnız 5xx + JSON yanıtta, kopya üzerinden okunur; olağan istekte maliyet yok.
async function bes5xx(req, r) {
  let kod = "";
  try {
    if ((r.headers.get("content-type") || "").includes("application/json")) {
      const j = await r.clone().json();
      if (typeof j?.error === "string") kod = j.error;
    }
  } catch { /* gövde okunamazsa kod boş kalır */ }
  olayLog("http5xx", { yontem: req.method, yol: yolAnahtar(new URL(req.url).pathname), status: r.status, yanit_kod: kod });
}

export default {
  async fetch(req, env, ctx) {
    let r;
    try { r = await route(req, env, ctx); }
    catch (e) {
      olayLog("http5xx", { yontem: req.method, yol: yolAnahtar(new URL(req.url).pathname), status: 500, yanit_kod: "istisna" });
      throw e;
    }
    if (r && r.status >= 500) await bes5xx(req, r);
    return harden(r);
  },

  // vpux35a: Viral Pro arka plan kuyruğu (smc-avpro, wrangler.toml queues.consumers; mesaj başına tek adım). Ücretsiz planda tüketici de
  // 10 ms CPU ve 50 D1 sorgusu sınırında; adımlar aivideo-pro-arka.js'te (yönetmen çağrısı ve LLM'siz "dene" ölçümü)
  async queue(batch, env, ctx) {
    await proArkaKuyruk(batch, env, ctx);
  },

  // E-postası gitmemiş kayıtları tekrar dene (binding sonradan açılınca eskiler de gelir)
  async scheduled(event, env) {
    // 5 dakikalık yayın kuyruğu cron'u (publish modülü publishTick) yalnız kendi işini yapar; saatlik iş aşağıda aynen
    if (event?.cron === PUBLISH_CRON) {
      // Ücretsiz plan çağrı başına 50 alt istek + 50 D1 sorgusu: publishTick'in harcadığı düşülür, kalan cmsTick'e (A14, cms modülü).
      // publishTick hata atarsa harcaması bilinmez: tam bütçe harcanmış sayılır, cmsTick o tur çalışmaz.
      // synctik2: yk.senkron = yayın kuyruğunun boşta yoklamasındaki vadeli senkron hesabı biti (publish.js IDLE_SQL s; 0 | 1 | null/yok bilinmiyor)
      let used = { sub: 50, d1: 50 };
      const yk = {};
      try { const r = await publishTick(env, fetch, { yoklama: yk }); used = { sub: r?.sub || 0, d1: r?.d1 || 0 }; } catch (e) { console.log("publish", e?.message?.slice(0, 80)); }
      // vpux36 inceleme 2 (D4 ≤ 1 sa): eleştiri kuyruğunun geçici temas sayfaları burada da (tek listeleme + en çok 1 toplu silme, D1 yok);
      // yalnız en az 2 alt istek kaldıysa, harcadığı cmsTick'in payından düşer. Atlanırsa saatlik görev aynı işi yapar.
      // cron5: CPU'yu bağlama çağrısı sayısı belirlediği için (R2 listelemesi ≈ 1 D1 çağrısı) her 2. turda (geciciTuru: UTC dakika 5, 15, …,
      // 55); 40 dk eşik + en çok 10 dk aralık (bir tur atlanırsa 20 dk) = ≤ 1 sa; sayfa başına GECICI_LISTE_SEYREK (100) nesne (listeleme CPU'su
      // nesne sayısıyla büyür), sayfa dolu ve hiç eskisiz gelirse ve ≥ 4 alt istek kaldıysa 2. sayfa. publishTick/cmsTick boşta yoklamayla (1'er ifade) boş
      // turda 3 + 5 çağrı yerine 2 çağrı
      if (geciciTuru(event.scheduledTime) && 50 - used.sub >= 2) {
        try { const g = await geciciTemizle(env, Date.now(), 50 - used.sub >= 4 ? 2 : 1, GECICI_LISTE_SEYREK, { eskisizse: true }); used.sub += g.liste + g.sil; }
        catch (e) { used.sub += 2; console.log("avpro gecici", e?.message?.slice(0, 80)); }
      }
      // Blog tiki (cms modülü cmsTick) kalan payla; butce nesnesi yerinde düşülür, tik bitince içinde kalan pay olur (senkron turu için)
      const cb = { d1: Math.max(0, 50 - used.d1), sub: Math.max(0, 50 - used.sub) };
      const cf = sayanFetch(fetch);
      // synctik3: senkron tikinde yayın kuyruğu boşsa ve yoklamanın vade listesinde hazır hesap varsa bu tik senkronundur: blog tiki koşmaz
      // (sıradaki */5 tiki, ≤ 5 dk sonra; senkron dakikaları saatte 5, blog öbür 7 tikte ve senkron yokken her tikte). Blog tikinin soğuk
      // yalıtımdaki payı (boşta yoklaması dahil) yerelde ≈ 0,5–1,3 ms idi; senkron parçası tek başına sınıra yakın (ölçüm PR.md). Ağır iki iş
      // yine aynı çağrıya binmez (cron17c inceleme 2)
      // inceleme 7: senkron sırasında syncDue yine hiçbir şey yapmayabilir (kira meşgul, yalnız süresi dolmuş kira temizliği, erteleme); blog
      // o zaman da en çok bir tik (≤ 5 dk) gecikir. Vade listesi yalnız senkron dakikasında çözülür (inceleme 6)
      const senkronDk = senkronTuru(event.scheduledTime), liste = senkronDk ? senkronYoklama(yk) : null;
      const senkronSirasi = senkronDk && yk.senkron === 1 && used.sub === 0 && metricsEnabled(env) && senkronHazir(env, liste);
      let co = null;
      if (!senkronSirasi) try { co = await cmsTick(env, cf.f, { butce: cb }); } catch (e) { console.log("cms", e?.message?.slice(0, 80)); }
      // cron17c: günlük metrik senkronu (oauth modülü syncDue, METRICS_ENABLED "1") saatlik turdan buraya taşındı (canlı 26.12 02:17 UTC:
      // saatlik tur 21 ms CPU = aynı turdaki Instagram hesap senkronu). synctik: senkron tiki tek çağrıda bir hesabın BİR parçası (syncDue
      // parca: 1; liste dilimi ya da ölçüm, oauth.js fetchParca); tur birkaç tike yayılır, imleç next_sync_at'te. Saatte SENKRON_DKLAR
      // kadar tik (UTC dakika 10, 20, 30, 40, 50; senkronTuru; saatlik tur dakika 17, geçici temizlik 5, 15, …, 55, blog temizliği (cmsPurge) dakika 0–4).
      // Yalnız yayın kuyruğu bu tur dış istek yapmadıysa (used.sub 0; publishTick hatasında 50 → atlanır) ve blog tiki dışarı iş yapmadıysa
      // (cmsBosta: sayanFetch'in saydığı alt istek ve e-posta sayaçları 0; hata = yaptı sayılır): ağır iki iş aynı çağrıya binmez, senkron
      // sıradaki senkron tikine kalır (cron17c inceleme 2). Blog önce koşar. Turda en çok SYNC_TUR (1) hesap; bütçe en çok 40 alt istek ve
      // blog tikinden kalan pay (parçanın en kötüsü Instagram o2 20 istek, D1 1 + 9 sığar). Vade listesi yoklamadan (synctik3), okunamadıysa
      // syncDue kendisi sorar (1 D1).
      // Bir parçaya kira denendiyse tek gözlem satırı (cron-saatlik.js senkronSatir, parça bilgisiyle).
      // synctik2: yayın kuyruğunun boşta yoklaması vadeli hesap yok dediyse (yk.senkron 0) senkron dalı hiç koşmaz: syncDue, vade listesi
      // (D1 çağrısı) ve token anahtarı yok; bilinmiyorsa (yayın kapalı, satır okunamadı) bugünkü gibi syncDue kendisi sorar
      // synctik3: vade listesi yoklamadan (liste = senkronYoklama(yk); syncDue ayrı vade sorgusu yapmaz), okunamadıysa syncDue kendisi sorar
      if (senkronSirasi || (senkronDk && yk.senkron !== 0 && used.sub === 0 && cmsBosta(co, cf.n) && metricsEnabled(env))) {
        const bas = Date.now(), fx = sayanFetch(fetch);
        let s = { sub: 0, d1: 0 };
        try { s = (await syncDue(env, fx.f, { budget: Math.min(40, cb.sub), d1: cb.d1, max: SYNC_TUR, parca: SYNC_PARCA, liste })) || s; }
        catch (e) { console.log("sync", e?.message?.slice(0, 80)); }
        const satir = senkronSatir(s, Date.now() - bas, fx);
        if (satir) console.log(satir);
      }
      return;
    }
    // cron17 (ücretsiz plan 10 ms CPU; 25.12 canlı tail saatlik turda 17–32 ms): CPU'yu bağlama çağrısı sayısı belirliyor (canlıda çağrı
    // başı ≈ 0,5 ms; tek D1 batch'i ifade sayısından bağımsız ≈ 1 çağrı). Saklama temizliği (cron-saatlik modülü saatlikTemizlik) her saat
    // TEK batch: bekleyen e-posta okuması + her saatlik işler (3 gün taslak/blog gövdesi, 24 saat AI Video önbelleği, SAKLAMA_30'un saat % 6
    // sırası, yarım/çöp varlık seçimi, YouTube 29 gün, 1 günlük giriş denemeleri) + UTC saat % 3 grubu (0: oturum/OAuth/doğrulama temizliği
    // + 12 ay smc form; 1: üretim sayaçları; 2: chatbot 90/365 gün + puan saklama). Boş tur 30 çağrıdan 10'a iner; plan ve gecikme sınırları
    // modül başında.
    const saat = cronSaat(event?.scheduledTime);
    // cron17c gözlem: turda kayda değer bir şey olduysa tek satır (cron-saatlik.js saatlikIz: faz, batch, yoklama, koşan her adımın duvar
    // süresi / alt istek / D1 ifadesi, toplam); boş tur satırsız (yalıtımın ilk console.log'u soğukta ≈ 1 ms CPU)
    const iz = saatlikIz(saat);
    let bas = Date.now();
    const tm = await saatlikTemizlik(env, saat);
    iz.adim("tm", bas, 0, tm.d1, false);
    // inceleme 1: işaret payı batch'ten sonra kalandan (bekleyen okuması zaten ≤ BEKLEYEN_EN_COK; batch düştüyse pay daralır, kalan sonraki saat)
    const results = tm.bekleyen.slice(0, epostaPayi(tm.d1));
    if (results.length) {
      bas = Date.now();
      for (const r of results) await deliver(env, { ...r, fields: JSON.parse(r.fields) });
      iz.adim("ep", bas, results.length, results.length);
    }
    // K1 yarım kalmış / 30 günlük çöp varlıklar: seçim batch'teydi; satır geldiyse R2 silme + 2 D1 ifadesi (en çok 50 satır, kalanı sonraki saat)
    let vd1 = 0;
    if (tm.varlik.length) {
      bas = Date.now();
      try { vd1 = await varlikTemizUygula(env, tm.varlik); } catch (e) { vd1 = 2; console.log("varlik temizlik", e?.message?.slice(0, 80)); }
      iz.adim("vr", bas, 1, vd1);
    }
    // vpux36 (D4): Viral Pro eleştiri kuyruğunun geçici temas sayfaları (R2 VARLIK gecici/avpro/<is>/<tur>.png): 40 dk'dan eskiler silinir
    // (tüketici zaten siler; bu yalnız yarıda kalanlar için; 5 dk'lık dal da 10 dk'da bir siler). D1 yok; en çok 2 listeleme (500'er) + 2 toplu silme
    bas = Date.now();
    let g = { liste: 0, sil: 0 };
    try { g = await geciciTemizle(env, Date.now()); } catch (e) { g = { liste: 1, sil: 0 }; console.log("avpro gecici", e?.message?.slice(0, 80)); }
    iz.adim("gc", bas, (g?.liste || 0) + (g?.sil || 0), 0, g?.sil > 0 || g?.liste > 1);
    // D1 bütçesi (ücretsiz plan çağrı başına 50 alt istek, 50 D1 sorgusu; batch'teki her ifade ayrı sayılır): temizlik batch'i (bu saatin
    // ifadeleri, 17–20), e-posta başına işaret (1), varlık silmesi (0 ya da 2) düşülür; kalan d1 sırayla ödemeye, radara ve haftalık
    // rapora gider. Her adımdan sonra harcanan düşülür, d1 hiçbir yolda 0'ın altına inmez; bütçesi yetmeyen iş o saat atlanır, sonraki saat
    // dener. Sabit yük + e-posta işaretleri 50'yi aşmaz: bekleyen okuması en çok BEKLEYEN_EN_COK (28) satır, işaret payı epostaPayi.
    let d1 = Math.max(0, 50 - tm.d1 - results.length - vd1);
    const kalan = n => { d1 = Math.max(0, d1 - (Number(n) || 0)); };
    // iyzico abonelik dönem sonu (odeme modülü odemeCron): iptal/ödenmedi + 3 gün → bitti (plan demo), webhook'u kaçmış aktif
    // abonelik iyzico'dan teyit. En çok 6 alt istek / 14 D1 ifadesi; harcadığı radar ve rapor bütçesinden düşülür. 0031 yoksa sessiz.
    // cron17b: temizlik batch'indeki yoklama (cron-saatlik.js YOKLAMA_SQL) ödemede iş yok derse (odeme 0) odemeCron hiç çağrılmaz: boş turda
    // 6 bağlama çağrısı + soğuk yalıtımda modülün ilk derlemesi. Yoklama bilinmiyorsa (null) eskisi gibi koşar.
    let o = { sub: 0, d1: 0 };
    if (tm.yoklama?.odeme !== 0) {
      bas = Date.now();
      try { o = (await odemeCron(env, { sub: Math.max(0, Math.min(6, 40 - results.length)), d1: Math.min(14, d1) })) || o; }
      catch (e) { o = { sub: 6, d1: 14 }; console.log("odeme cron", e?.message?.slice(0, 80)); }
      iz.adim("od", bas, o.sub, o.d1);
    }
    kalan(o.d1);
    // cron17c: hesap senkronu (oauth modülü syncDue) artık */5 dalında (senkron tikleri; synctik: tik başına bir parça; yukarıda). 25.12 radar payı (senkron
    // bütçesinden radar için RD_ALT + 5 D1 ayırma) ve cron17b'nin vade listesi/YouTube düzeltmesi de onunla gitti: radar ve senkron ayrı
    // çağrılarda, birbirinin bütçesini yemez. Saatlik turda dış isteği olan adımlar yalnız ödeme ve radar.
    // Faz 13 Rakip Radarı (radar modülü radarTick): kalan bütçeyle saatte ≤3 firma taranır (firma başına ≤8 alt istek, ≤4 D1); 0029 göçü
    // yoksa sessiz. Ücretli servis/LLM yok. Harcadığını döner; hata = kalan bütçe harcanmış + ağır iş.
    // cron17b: yoklama radarda vadesi gelen firma yok derse (radar 0) radarTick çağrılmaz (seçimi zaten boş dönerdi; 1 bağlama çağrısı)
    let r = { sub: 0, d1: 0, tarandi: 0 };
    if (tm.yoklama?.radar !== 0) {
      bas = Date.now();
      try { r = (await radarTick(env, fetch, { sub: Math.max(0, 40 - results.length - o.sub), d1 })) || r; }
      catch (e) { r = { sub: 0, d1, tarandi: 1 }; console.log("radar", e?.message?.slice(0, 80)); }
      iz.adim("rk", bas, r.sub, r.d1);
    }
    kalan(r.d1);
    // F13-2b haftalık puan raporu (aivideo-puan-rapor modülü puanRaporTick): yalnız Pazartesi UTC 03–14 ve puan_rapor bayrağı 1 iken,
    // her saat sıradaki tek adım (≤ PUAN_RAPOR_D1_MAX ifade, kapı dahil); başka gün/saatte 0 ifade. Yalnız yönetim raporu yazar,
    // hiçbir istem ya da seçim bunu okumaz. CPU (adım tek başına soğuk ≤ 5 ms; turun toplamını bağlama çağrısı sayısı belirler, cron17):
    // aynı turda ağır iş çalıştıysa (ödeme/radar alt isteği ya da radar taraması) ya da kalan D1 < PUAN_RAPOR_D1_MAX ise adım
    // bu saat ertelenir (0 ifade). En sonda çalışır, kendinden sonra D1 harcayan iş yok; beklenmedik hata = tavan harcanmış sayılır.
    // cronpzt: pencere turun anıyla (scheduledTime, cronSaat ile aynı kaynak) okunur; gerçek saat değil (canlıda ikisi ≈ eşit)
    const agir = (o.sub || 0) > 0 || (r.sub || 0) > 0 || (r.tarandi || 0) > 0;
    let rp = { d1: 0 };
    bas = Date.now();
    try { rp = await puanRaporTick(env, cronAn(event?.scheduledTime), { d1, agir }); if (rp.hata) console.log("puan rapor", rp.hata.slice(0, 80)); }
    catch (e) { rp = { d1: PUAN_RAPOR_D1_MAX }; console.log("puan rapor", e?.message?.slice(0, 80)); }
    if (rp?.d1) iz.adim("pr", bas, 0, rp.d1);
    const satir = iz.satir({ toplu: tm.toplu, yoklama: tm.yoklama });
    if (satir) console.log(satir);
  },
};

// salescorner rakip analizi: n8n webhook'larına sunucudan geçilir (n8n, Origin başlıklı isteklere 500 dönüyor)
async function rakip(req, url, env, origin) {
  if (!origin) return json({ ok: false, error: "origin" }, 403, null);
  const pass = async r => new Response(await r.text(), {
    status: r.status,
    headers: { "content-type": r.headers.get("content-type") || "application/json", "access-control-allow-origin": origin, vary: "Origin" },
  });
  if (url.pathname === "/rakip/start" && req.method === "POST") {
    const body = await req.text();
    if (body.length > 5000) return json({ ok: false, error: "size" }, 413, origin);
    return pass(await fetch(env.RAKIP_START, { method: "POST", headers: { "content-type": "application/json" }, body }));
  }
  if (url.pathname === "/rakip/status" && req.method === "GET") {
    const id = url.searchParams.get("executionId") || "";
    return pass(await fetch(`${env.RAKIP_STATUS}?executionId=${encodeURIComponent(id.slice(0, 100))}`));
  }
  return json({ ok: false }, 404, origin);
}

async function deliver(env, s) {
  if (!env.MAIL) return;
  try {
    await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, mime(env, s)));
    await env.DB.prepare("UPDATE submissions SET emailed = 1, error = NULL WHERE id = ?").bind(s.id).run();
  } catch (e) {
    await env.DB.prepare("UPDATE submissions SET error = ? WHERE id = ?").bind(String(e?.message || e).slice(0, 500), s.id).run();
  }
}

const b64 = s => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const word = s => `=?UTF-8?B?${b64(s)}?=`;
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function mime(env, s) {
  const email = s.fields.find(([, v]) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v))?.[1];
  const name = s.fields.find(([k]) => /^(name|ad|isim|ad soyad)/i.test(k))?.[1];
  const subject = `[${s.site}] Yeni form: ${name || email || s.page}`;
  const text = `${s.site}${s.page}\n${s.created_at} UTC\n\n` + s.fields.map(([k, v]) => `${k}:\n${v}\n`).join("\n");
  const html = `<p style="color:#666">${esc(s.site + s.page)} · ${esc(s.created_at)} UTC</p><table cellpadding="6" style="border-collapse:collapse;font:14px sans-serif">` +
    s.fields.map(([k, v]) => `<tr><td style="vertical-align:top;color:#666;white-space:nowrap"><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join("") + "</table>";
  const boundary = "b" + crypto.randomUUID().replace(/-/g, "");
  const wrap = s => b64(s).replace(/.{76}/g, "$&\r\n");
  return [
    `From: ${word(s.site + " form")} <${env.MAIL_FROM}>`,
    `To: <${env.MAIL_TO}>`,
    ...(email ? [`Reply-To: <${email}>`] : []),
    `Subject: ${word(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${env.MAIL_FROM.split("@")[1]}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(text),
    `--${boundary}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(html),
    `--${boundary}--`, "",
  ].join("\r\n");
}
