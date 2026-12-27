// brandcorner.co platformu: üyelik (/auth/*) ve panel (/app/*) API'si. ACCOUNTS_ENABLED açıkken app.socialmediacorner.co
// da aynı uçları kullanır (sites modülü); kullanıcı ve oturumlar users.site ile siteye bağlı, siteler birbirini görmez.
// Oturum: rastgele 32 baytlık token; D1'de yalnızca SHA-256 özeti tutulur. Ön yüz token'ı
// "Authorization: Bearer <token>" başlığıyla gönderir (site ile worker farklı alan adında, çerez yok).
// Şifre: PBKDF2-SHA256 + 16 bayt tuz. Tur sayısı özetin içinde saklanır; PBKDF2_ITER artırılırsa
// eski özetler bir sonraki girişte yenilenir. Varsayılan 50000: ücretsiz plandaki 10 ms CPU sınırına sığar.
// Şifre sıfırlama: tek kullanımlık, RESET_MINUTES geçerli link; e-posta Gmail SMTP ile (smtp modülü, SMTP_USER hesabından).
// MAIL binding'i yalnızca MAIL_TO adresine gönderebildiği için o kullanılmaz.

import { OAUTH, LISTED, CONNECTABLE, oauthReady, listConnections, startOAuth, IZINLER, finishOAuth, disconnectOAuth, OAuthFail, returnBase, fetchOlderPosts, OLDER_SYNCED, ProviderError, fetchPostAudience, postAudSkip, MISSING, batchOr, liPostRef } from "./oauth.js";
import { smtpReady, smtpSend, smtpFrom } from "./smtp.js";
import { metricsEnabled, accountMetrics, linkMetrics, parseAudience } from "./metrics.js";
import { NICHE_LIST } from "./classify.js";
import { authHosts, previewSite, resetPath, siteConf, siteRoles, roleAllowed, routeAllowed } from "./sites.js";
import { TR as TR_FOLD, fold } from "./gen-prompt.js";
import { PLANS, KIND_NAME, planLimits, SES_EK, YONETICI_SUTUN } from "./plans.js";
import { EK_TUR, EK_GUN, EK_KIND, EK_MAX_EKLE, EK_BAKIYE_MAX, ekKey, ayKalan } from "./hak-ek.js";
// Döngü: cms.js → generate.js → platform.js. CMS_ROUTES modül tepesinde okunmaz/yayılmaz (TDZ); yalnız istek anında bakılır.
import { CMS_ROUTES, siteOut } from "./cms.js";
// Faz 13 Rakip Radarı (radar modülü yalnız plans.js'i import eder; döngü yok)
import { RADAR_ROUTES } from "./radar.js";
// iyzico aboneliği (odeme modülü platform.js'ten import eder; döngü yalnız çağrı anında kullanılır)
import { abonelikIptalHesap, aktifAbonelikVar, hesapAbonelik } from "./odeme.js";
// sesDurum yalnız istek anında çağrılır (döngü yukarıdaki gibi; generate.js zaten cms.js üzerinden yüklenmiş olur)
import { sesDurum, planCounts, TTS_MODELLER, TTS_AB_MAX, TTS_AB_GUN, TTS_AB_VARSAYILAN, ttsAb, ttsSesler } from "./generate.js";
import { tavanOzellikSql } from "./llm-usage.js";  // günlük USD tavanı süzgeci (aivideo_* + editor_ai); maliyet sekmesi göstergesi aynı
import { AV } from "./aivideo.js";  // döngü generate.js üzerinden zaten var; AV yalnız istek anında okunur
import { yaraticiMaliyet, YARATICI_DIPNOT } from "./aivideo-yonetim.js";
// F13-1 puan etiket listesi (tek kaynak; yalnız sabit, döngü yok)
import { etiketYon } from "./aivideo-puan-etiket.js";
import { BAYRAK_KURAL, KUTUPHANE_YONETIM_JOIN, KUTUPHANE_YONETIM_SUTUN, KUTUPHANE_YONETIM_SIRA, kutuphaneP, kutuphaneCarpan } from "./aivideo-puan-ogren.js";
import { viralDurum, sonKullanma, VIRAL_TUR, VIRAL_VER_MAX } from "./aivideo-viral-kota.js";  // F18-8 Viral hakkı ver
// K1 Kütüphane deposu (varlik.js → generate.js döngüsü yalnız istek anında kullanılır)
import { depoSil } from "./varlik-depo.js";  // Kütüphane R2 nesneleri yalnız bu yardımcıyla silinir (SSE-C kapısı)
import { geciciSil, geciciAnahtarlar } from "./aivideo-pro-gecici.js";  // vpux36: Viral Pro eleştiri kuyruğunun geçici temas sayfaları
import { selfMediaKey } from "./publish-media.js";
import { varlikHandler, varlikAkis, varlikRefId, varlikSahipTurler, varlikTurUyar, kutuphaneAcik } from "./varlik.js";
import { kutuphaneKullanim } from "./admin-kutuphane.js";  // S fazı izleme: yönetim "Kütüphane kullanımı"
// E1a Editör projeleri (editor.js → varlik.js döngüsü yalnız istek anında kullanılır)
import { editorHandler, editorGovde, EDITOR_GOVDE_MAX } from "./editor.js";
// E3 AI kurgu (POST editor/:id/ai; ayrı uç tablosu, editor.js kapı/denetimlerini kullanır)
import { editorAiHandler } from "./editor-ai.js";
import { editorE4Handler } from "./editor-gecmis.js";

const ROLES = ["brand", "influencer", "agency"];
const PLATFORMS = LISTED; // instagram, tiktok, youtube, x, linkedin, twitch (profil ve bağlantı listesi aynı)
const CURRENCIES = ["TRY", "USD", "EUR"];
const SESSION_DAYS = 30, MAX_BODY = 20000, MAX_IMPORT_BODY = 400000, MAX_CAMPAIGNS = 100, DAILY_APPLY = 50;
const RESET_MINUTES = 60;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const URL_RE = /^https?:\/\/[^\s<>"]+$/;

class Bad extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

const reply = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }) },
});

// Yalnızca hesap siteleri (AUTH_HOSTS, varsayılan brandcorner.co; app.socialmediacorner.co yalnız ACCOUNTS_ENABLED
// açıkken, site tanımları) ve onların pages.dev önizlemeleri. Şema https olmalı; http yalnız localhost/127.0.0.1 için
// (DEV_ORIGINS'te birebir yazılı origin önceden döner). Başka şema ya da düz http alan adı → null.
export function platformSite(env, origin) {
  if (!origin) return null;
  const hosts = authHosts(env);
  if ((env.DEV_ORIGINS || "").split(",").includes(origin)) return hosts[0] || null;
  let u;
  try { u = new URL(origin); } catch { return null; }
  const h = u.hostname;
  if (u.protocol !== "https:" && !(u.protocol === "http:" && (h === "localhost" || h === "127.0.0.1"))) return null;
  const site = hosts.find(d => h === d || h === "www." + d);
  if (site) return site;
  return previewSite(env, h, hosts);
}

// /app/… yönlendirme kalıbı: yöntem, bölüm, isteğe bağlı :id ve son parça (son parça tireli olabilir, 27.11 admin/:id/ses-ek;
// bölüm de tireli olabilir, K4 marka-kit — tireli bölüm önceden eşleşmezdi ve izin listesinde değilse yine 404).
// appKey aynı kalıpla "POST cms/:id/run" biçiminde anahtar verir (index modülü doğrulama kapısı, uç eşlemesiyle birebir); eşleşmezse null.
const APP_RE = /^(GET|POST|PUT) \/app\/([a-z]+(?:-[a-z]+)*)(?:\/(\d+))?(?:\/([a-z]+(?:-[a-z]+)*))?$/;
export const appKey = (method, pathname) => { const m = `${method} ${pathname.replace(/\/+$/, "")}`.match(APP_RE); return m && `${m[1]} ${m[2]}${m[3] ? "/:id" : ""}${m[4] ? "/" + m[4] : ""}`; };

// ctx (Worker ExecutionContext) varsa forgot e-postası ctx.waitUntil'de gider; yoksa (testler) satır içinde beklenir
export async function platform(req, url, env, origin, deliver, ctx) {
  const site = platformSite(env, origin);
  // origin index.js'te ALLOWED_HOSTS/DEV_ORIGINS süzgecinden geçmiştir (yoksa null): izinli ama hesap sitesi olmayan
  // (ya da bayrağı kapalı) origin 403'ü CORS başlığıyla alır, istemci "origin" kodunu okuyabilir (smc-hesap.js kapali ekranı)
  if (!site) return reply({ ok: false, error: "origin" }, 403, origin);
  const c = { env, origin, api: url.origin, site, deliver, ctx, req, ip:req.headers.get("cf-connecting-ip") || "", ctype: req.headers.get("content-type") || "", body: {}, query: Object.fromEntries(url.searchParams) };
  try {
    const route = `${req.method} ${url.pathname.replace(/\/+$/, "")}`;
    const m = route.match(APP_RE);
    const key = m && `${m[2]}${m[3] ? "/:id" : ""}${m[4] ? "/" + m[4] : ""}`; // APP anahtarının yol kısmı
    // Sitenin uç izin listesi (sites modülü routes; brandcorner.co'da yok): listede olmayan uç oturuma ve gövdeye bakılmadan 404
    const rkey = m ? `${m[1]} /app/${key}` : route;
    if (!routeAllowed(site, rkey) && !(site === SMC_APP && SMC_EXTRA.has(rkey))) throw new Bad("not_found", 404);
    // İzin listeli sitede (smc) yönetim uçları: oturum ve admin yetkisi gövdeden önce; oturumsuz, başka sitenin oturumu,
    // yönetici olmayan ve gövdesi bozuk/büyük istek aynı 404'ü alır (uçların varlığı belli olmaz). brandcorner.co değişmez.
    if (m && m[2] === "admin" && siteConf(site).routes) {
      c.user = await sessionUser(env, bearerToken(req), site);
      if (!c.user || !(await isAdmin(c))) throw new Bad("not_found", 404);
    }
    // K1: PUT /app/varlik/:id/dosya|kucuk gövdesi dosyanın kendisi; okunmaz, varlik.js R2'ye akıtır (c.req)
    if ((req.method === "POST" || req.method === "PUT") && !varlikAkis(req.method, url.pathname)) {
      const text = await req.text();
      // Gönderi aktarımı 50 satır x (2200 karakter açıklama + iki url) taşır; E1a editör projesi 64 KB (editor.js kendi 413 boyut'unu
      // verir) ve E3 AI kurgu gövdesi 64 KB (editor-ai.js aynı) EDITOR_GOVDE_MAX ile; diğer uçlar MAX_BODY
      const pth = url.pathname.replace(/\/+$/, "");
      if (text.length > (pth === "/app/posts/import" ? MAX_IMPORT_BODY : editorGovde(pth) ? EDITOR_GOVDE_MAX : MAX_BODY)) throw new Bad("size", 413);
      try { c.body = text ? JSON.parse(text) : {}; } catch { throw new Bad("json"); }
      if (!c.body || typeof c.body !== "object" || Array.isArray(c.body)) throw new Bad("json");
    }
    if (route === "POST /auth/register") return await register(c);
    if (route === "POST /auth/login") return await login(c);
    if (route === "POST /auth/forgot") return await forgot(c);
    if (route === "POST /auth/reset") return await reset(c);
    // E-posta doğrulama (yalnız app.socialmediacorner.co): bağlantıdaki jeton yeter, oturum istemez (başka cihazda açılabilir)
    if (route === "POST /auth/verify") return await verifyEmail(c, bearerToken(req));

    const token = bearerToken(req);
    c.user ||= await sessionUser(env, token, site);
    if (!c.user) throw new Bad("auth", 401);
    if (route === "POST /auth/verify/resend") return await verifyResend(c);

    // Yönetici ise admin: true; kendi yetkileri (admin hariç) perms, yoksa alan yok. A15: yalnız app.socialmediacorner.co'da
    // (plan sütunu varsa) plan; demo'da ayrıca trial_ends_at (ISO) + trial_ended. Öbür sitelerin yanıtı aynen.
    // iyzico aboneliği (0031): smc'de satır varsa abonelik {plan, donem, para, durum, donem_bitis[, iptal_zaman]}; yoksa alan yok.
    // F18-14 (0049): Viral ek paket aboneliği varsa viral_ek {durum, para, donem_bitis[, iptal_zaman]}; yoksa alan yok.
    // hsux2 (HI-11): yetki, bekleyen adres ve abonelik özetleri (tek sorgu, odeme.js hesapAbonelik) tek turda; yanıt aynı.
    if (route === "GET /auth/me") {
      const [p0, pending, ab] = await Promise.all([perms(c), pendingOut(c), site === SMC_APP ? hesapAbonelik(env, c.user.id) : null]);
      const p = p0 || [], own = p.filter(x => x !== "admin"), abone = ab?.abone, ek = ab?.ek;
      return ok(c, { user: { ...me(c.user), ...pending, ...(site === SMC_APP && planOut(c.user)), ...(abone && { abonelik: abone }), ...(ek && { viral_ek: ek }), ...(p.includes("admin") && { admin: true }), ...(own.length && { perms: own }) } });
    }
    if (route === "POST /auth/logout") {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
      return ok(c, {});
    }
    // Tüm cihazlardan çıkış: kullanıcının bütün oturumları (bu istekteki dahil) silinir
    if (route === "POST /auth/logout-all") {
      await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(c.user.id).run();
      return ok(c, {});
    }
    // Hesap bölümleri (ACCT) yalnız uç izin listesi olan sitede ve APP'ten önce (smc'nin GET admin'i ACCT'te); brandcorner.co'da ACCT yok sayılır
    const handler = m && ((siteConf(site).routes && (ACCT[`${m[1]} ${key}`] || cmsHandler(`${m[1]} ${key}`) || radarHandler(`${m[1]} ${key}`) || varlikHandler(`${m[1]} ${key}`) || editorHandler(`${m[1]} ${key}`) || editorAiHandler(`${m[1]} ${key}`) || editorE4Handler(`${m[1]} ${key}`))) || APP[`${m[1]} ${key}`]);
    if (!handler) throw new Bad("not_found", 404);
    return await handler(c, m[3] && Number(m[3]));
  } catch (e) {
    if (e instanceof Bad) return reply({ ok: false, error: e.code }, e.status, origin);
    console.error(e);
    return reply({ ok: false, error: "server" }, 500, origin);
  }
}

// Oturum çözümleyici (platform() ve /gen/* taslak kaydı, generate modülü): biçimi bozuk, süresi dolmuş, başka sitenin
// ya da rolü sitede kabul edilmeyen (sites modülü roles; brandcorner.co'da her rol) oturum null.
export const bearerToken = req => (req.headers.get("authorization") || "").match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
// 23.12: _yonetici (0/1) = user_perms'te 'admin' izni (aynı sorguda EXISTS, birincil anahtar araması; ek D1 sorgusu yok). plans.js
// yoneticiMi/planLimits bunu okur (kullanıcı başı hak sınırlarından muafiyet). Tablo yoksa (eski test veritabanı) EXISTS'siz bir kez daha.
const OTURUM_SQL = "FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.site = ?";
export async function sessionUser(env, token, site) {
  if (!token) return null;
  const h = await sha256(token);
  let user;
  try {
    user = await env.DB.prepare(`SELECT u.*, EXISTS (SELECT 1 FROM user_perms p WHERE p.user_id = u.id AND p.perm = 'admin') AS _yonetici ${OTURUM_SQL}`)
      .bind(h, site).first();
  } catch (e) {
    if (!noTable(e)) throw e;
    user = await env.DB.prepare(`SELECT u.*, 0 AS _yonetici ${OTURUM_SQL}`).bind(h, site).first();
  }
  // Yönetimden kapatılmış hesap (0025 disabled_at; sütun yoksa undefined) oturumsuz sayılır
  return user && roleAllowed(site, user.role) && !user.disabled_at ? user : null;
}

const ok = (c, body) => reply({ ok: true, ...body }, 200, c.origin);

// ---- üyelik ----

// A11: app.socialmediacorner.co kaydı (canlı ve önizleme, site aynı) ayrıca AI kullanım onayı (body.ai_consent) ve
// Turnstile (body.ts) ister; diğer hesap siteleri (brandcorner.co) eskisi gibi.
const SMC_APP = "app.socialmediacorner.co";
// smc'nin sites.js APP_ROUTES listesine ek uçları (e-posta doğrulama, yönetimde form kaydı silme). sites.js'e taşınınca bu küme kalkabilir.
const SMC_EXTRA = new Set(["POST /auth/verify", "POST /auth/verify/resend", "POST /app/admin/:id/submission-delete",
  "POST /app/admin/:id/delete", "POST /app/admin/:id/verify-resend", "POST /app/admin/:id/ipban", "POST /app/admin/:id/ipban-sil",
  "POST /app/admin/:id/reset-send", "POST /app/admin/:id/disable", "POST /app/admin/:id/enable",
  // Faz 13 Rakip Radarı (radar modülü; GET ?ozet=1 aynı anahtar)
  "GET /app/radar", "POST /app/radar/add", "POST /app/radar/:id/edit", "POST /app/radar/:id/delete", "POST /app/radar/:id/run",
  "POST /app/radarkayit/add", "POST /app/radarkayit/:id/delete", "POST /app/radarkayit/:id/like",
  // Faz 14 firma takibi (takip + 1–6 rakip; APP_RE bölüm/:id/eylem kalıbı → ayrı bölüm radartakip)
  "POST /app/radartakip/add", "POST /app/radartakip/:id/edit", "POST /app/radartakip/:id/delete",
  // F2 Maliyet sekmesi (APP_RE üç parçalı yol taşımaz: /app/admin/cost, /app/admin/cost-price, /app/admin/cost-ayar)
  "GET /app/admin/cost", "POST /app/admin/cost-price", "POST /app/admin/cost-ayar",
  // F18-9 TTS A/B (yönetim; aynı metin seçilen 1–3 modelde, varsayılan v2 + v3)
  "POST /app/admin/tts-ab",
  // F11 AI Video yaratıcı sahne kütüphanesi (aday → onayli/gizli)
  "GET /app/admin/sahne", "POST /app/admin/sahne-karar",
  // F13-1 AI Video puanlama yönetim özeti (yalnız okuma); F13-2b haftalık rapor (yalnız okuma)
  "GET /app/admin/puan", "GET /app/admin/puan-rapor",
  // F18-14 Viral paket satın alımları + ek paket abonelikleri (yalnız okuma; APP_RE üç parçalı yol taşımaz → tireli)
  "GET /app/admin/cost-paket",
  // S fazı izleme: Kütüphane kullanımı (yalnız okuma; admin-kutuphane.js)
  "GET /app/admin/kutuphane"]);

// Cloudflare Turnstile doğrulaması (generate modülü turnstile ile aynı kalıp; döngüsel import olmasın diye küçük kopya).
// fetch genel fetch: testte t.mock.method(globalThis, "fetch") ile sahtesi verilir.
// expect: { hosts, action }. Başarılı yanıtta hostname bu sitelerden biri (istek Origin'inin hostname'i ya da sitenin kendisi)
// olmalı, action verilmişse aynısı: başka bir sitede (ya da başka bir eylemde) çözülmüş jeton burada geçmez.
async function turnstile(env, token, ip, expect = {}) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, ...(ip && { remoteip: ip }) }),
      signal: AbortSignal.timeout(5000),
    });
    const d = await r.json();
    if (d?.success !== true) {
      console.log("register bot", (d?.["error-codes"] || []).join(",").slice(0, 80));
      return false;
    }
    const host = String(d.hostname ?? "").toLowerCase();
    if (!(expect.hosts || []).includes(host)) { console.log("register bot", "hostname", host.slice(0, 80)); return false; }
    if (expect.action && d.action !== expect.action) { console.log("register bot", "action", String(d.action ?? "").slice(0, 40)); return false; }
    return true;
  } catch (e) {
    console.log("register siteverify", e?.name);
    return false;
  }
}

async function register(c) {
  const { env, site, ip, body } = c;
  const smc = site === SMC_APP;
  // Turnstile gizli anahtarı yoksa kayıt kapalı: Turnstile'sız sessizce geçilmez
  if (smc && !env.TURNSTILE_SECRET) throw new Bad("not_ready", 503);
  const name = text(body.name, 100), email = String(body.email ?? "").trim().toLowerCase();
  // Tek rollü sitede (app.socialmediacorner.co: brand) rol istemciden alınmaz, gövdedeki role yok sayılır
  const only = siteRoles(site), role = only?.length === 1 ? only[0] : body.role;
  const password = String(body.password ?? ""), lang = body.lang === "en" ? "en" : "tr";
  if (!name) throw new Bad("name");
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new Bad("email");
  if (password.length < 8 || password.length > 200) throw new Bad("password");
  if (!ROLES.includes(role) || !roleAllowed(site, role)) throw new Bad("role");
  if (body.consent !== true) throw new Bad("consent");
  if (smc && body.ai_consent !== true) throw new Bad("ai_consent");
  // Bot koruması: gizli alan doluysa ya da form 1,5 sn'den kısa sürede gönderildiyse kayıt, e-posta ve deneme kaydı yok
  if (String(body.hp ?? "") !== "" || !(Number(body.t) >= 1500)) throw new Bad("bad");
  // IP sınırı Turnstile'dan önce: sınırdaki IP siteverify'ı tetikleyemez. Başarısız Turnstile da deneme sayılır (ok = 0),
  // yoksa aynı IP sınırsız siteverify çağrısı yaptırabilirdi.
  if (await attempts(env, "register", "ip", ip, 60, false) >= 5) throw new Bad("rate", 429);
  if (smc && !(await turnstile(env, body.ts, ip, { hosts: tsHosts(c.origin, site), action: "register" }))) {
    await attempt(env, ip, null, "register", 0);
    throw new Bad("bot", 403);
  }
  await attempt(env, ip, email, "register", 1);

  // A15: app.socialmediacorner.co kaydı plan='demo' (14 günlük deneme, plans modülü); öbür siteler sütun varsayılanında (plan göçü:
  // 'basic'). Plan göçü uygulanmamışsa (plan sütunu yok) demo'suz eski INSERT'e düşülür: kullanıcı plansız, üretim anonim akışta.
  // E-posta doğrulama: email_verified smc'de 0 (doğrulama e-postası gider, ücretli uçlar doğrulanana dek 403), öbür sitelerde 1 (akış aynı).
  // Sütun yoksa (doğrulama göçü uygulanmamış) sütunsuz INSERT'e düşülür: herkes doğrulanmış sayılır, e-posta gitmez.
  const pass = await hashPass(env, password);
  const insert = (withPlan, withVerify) => env.DB.prepare(
    `INSERT INTO users (site, email, name, role, lang, pass, consent_at${withPlan ? ", plan" : ""}${withVerify ? ", email_verified" : ""}) VALUES (?, ?, ?, ?, ?, ?, datetime('now')${withPlan ? ", 'demo'" : ""}${withVerify ? `, ${smc ? 0 : 1}` : ""}) ON CONFLICT DO NOTHING RETURNING *`,
  ).bind(site, email, name, role, lang, pass).first();
  const noCol = e => /no (such )?column|has no column named/i.test(String(e?.message));
  let user;
  try { user = await insert(smc, true); } catch (e) {
    if (!noCol(e)) throw e;
    try { user = await insert(smc, false); } catch (e2) { if (!smc || !noCol(e2)) throw e2; user = await insert(false, false); }
  }
  if (!user) throw new Bad("exists", 409);
  // Doğrulama e-postası arka planda (forgot gibi): kayıt yanıtı beklemez, SMTP hatası yalnız sunucu logunda
  if (smc && user.email_verified === 0 && smtpReady(env)) {
    const job = verifySend(c, user, user.email, lang).catch(e => console.error("verify mail", noEmail(e?.message || e)));
    await (c.ctx?.waitUntil ? c.ctx.waitUntil(job) : job);
  }

  // Yeni üye bildirimi: form kayıtlarıyla aynı yoldan Berkay'a e-posta (gitmezse cron tekrar dener)
  // app.socialmediacorner.co: şema değişmedi (migration yok). users.consent_at bu sürümden (A11) sonra kaydolanlarda
  // iki onayın da (KVKK+Çerez+Koşullar ve AI kullanımı) zamanıdır; ikisi de zorunlu olduğundan tek sütun yeter.
  const fields = [["Ad", name], ["E-posta", email], ["Rol", role], ["Dil", lang], ...(smc ? [["Onaylar", "KVKK+Çerez+Koşullar; AI kullanımı"]] : [])];
  const row = await env.DB.prepare("INSERT INTO submissions (site, page, fields, ip) VALUES (?, '/kayit', ?, ?) RETURNING id, created_at")
    .bind(site, JSON.stringify(fields), ip).first();
  await c.deliver(env, { ...row, site, page: "/kayit", fields });
  return ok(c, { token: await newSession(env, user.id), user: me(user) });
}

async function login(c) {
  const { env, site, ip, body } = c;
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254), password = String(body.password ?? "").slice(0, 200);
  if (!email || !password) throw new Bad("missing");
  // Hız sınırı siteye göre (kind "login@<site>"): bir sitedeki hatalı denemeler öbür sitedeki aynı adresi kilitlemez.
  // Sert sınır e-posta + istemci ağı (IPv4 /24, IPv6 /48): başka ağdan gelen yabancı kurbanın girişini kilitleyemez.
  // Gevşek sınır yalnız e-posta (dağıtık şifre denemesine karşı), IP sınırı bütün sitelerde toplam.
  const kind = `login@${site}`, net = ipNet(ip), nip = normIp(ip);
  const fails = async (where, ...args) => (await env.DB.prepare(
    `SELECT count(*) n FROM auth_attempts WHERE ${where} AND ok = 0 AND created_at > datetime('now', '-15 minutes')`,
  ).bind(...args).first()).n;
  if (await fails(`kind = ? AND email = ? AND ${net ? "ip LIKE ?" : "ip = ?"}`, kind, email, net ? `${net}%` : nip) >= LOGIN_NET_MAX
    || await fails("kind = ? AND email = ?", kind, email) >= LOGIN_EMAIL_MAX
    || await fails("ip = ? AND kind LIKE 'login@%'", nip) >= LOGIN_IP_MAX) throw new Bad("rate", 429);
  const user = await env.DB.prepare("SELECT * FROM users WHERE site = ? AND email = ?").bind(site, email).first();
  // Rolü sitede kabul edilmeyen hesap yanlış şifre gibi reddedilir (brandcorner.co'da her rol kabul)
  const good = await checkPass(password, user?.pass, env) && roleAllowed(site, user.role);
  await attempt(env, ip, email, kind, good ? 1 : 0);
  if (!good) throw new Bad("invalid", 401);
  // Kapalı hesap (0025): şifre doğruysa söylenir (yanlış şifrede yine 401 invalid; kapalı olduğu şifresiz öğrenilemez)
  if (user.disabled_at) throw new Bad("disabled", 403);
  if (Number(user.pass.split("$")[1]) < iterations(env))
    await env.DB.prepare("UPDATE users SET pass = ? WHERE id = ?").bind(await hashPass(env, password), user.id).run();
  return ok(c, { token: await newSession(env, user.id), user: me(user) });
}

// Hesap olsun olmasın aynı yanıt; link yalnızca kayıtlı adrese gider. Yeni istek eski linki geçersiz kılar.
async function forgot(c) {
  const { env, site, ip, body } = c;
  if (!smtpReady(env)) throw new Bad("mail", 503);
  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new Bad("email");
  // IP sınırı her istekte (e-postasız "forgot" satırı); e-posta sayacı yalnız sitede kullanıcı bulununca, siteye göre
  if (await attempts(env, "forgot", "ip", ip, 60, false) >= 10) throw new Bad("rate", 429);
  await attempt(env, ip, null, "forgot", 1);
  const user = await env.DB.prepare("SELECT * FROM users WHERE site = ? AND email = ?").bind(site, email).first();
  // Rolü sitede kabul edilmeyen (pasif) hesap yok sayılır: login/reset/sessionUser gibi; e-posta gitmez, yanıt aynı
  if (!user || !roleAllowed(site, user.role) || user.disabled_at) return ok(c, {});
  // Jeton + e-posta arka planda (ctx.waitUntil): yanıt hemen ve her durumda aynı 200; SMTP hatası yalnız sunucu logunda
  const job = forgotSend(c, user, email).catch(e => console.error("reset mail", noEmail(e?.message || e)));
  await (c.ctx?.waitUntil ? c.ctx.waitUntil(job) : job);
  return ok(c, {});
}

async function forgotSend(c, user, email) {
  const { env, site, ip, body } = c, kind = `forgot@${site}`;
  // Aynı adrese saatte en çok 3 e-posta; fazlası gönderilmez. Sayım + yazım tek deyimde: yanıt işi beklemediği için
  // art arda gelen istekler ayrı SELECT/INSERT arasında yarışıp sınırı aşamaz
  const r = await env.DB.prepare(
    `INSERT INTO auth_attempts (ip, email, kind, ok) SELECT ?, ?, ?, 1 WHERE (SELECT count(*) FROM auth_attempts
      WHERE kind = ? AND email = ? AND created_at > datetime('now', '-60 minutes')) < ?`,
  ).bind(normIp(ip), email, kind, kind, email, FORGOT_EMAIL_MAX).run();
  if (!r?.meta?.changes) return;
  await resetIssue(c, user, ["tr", "en"].includes(body.lang) ? body.lang : user.lang);
}

// Sıfırlama jetonunu yazar (eskisi geçersiz) ve e-postayı gönderir; sonuç mail_log'a 'reset' (sınır çağıranda: forgotSend; yönetim
// gönderimi sınırsız). Hata yeniden fırlatılır.
async function resetIssue(c, user, lang) {
  const { env, site } = c;
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(user.id),
    env.DB.prepare(`INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+${RESET_MINUTES} minutes'))`)
      .bind(await sha256(token), user.id),
  ]);
  // Token URL'nin # kısmında: sunucu loglarına ve Referer'a düşmez. Adres ham Origin'den değil doğrulanmış
  // siteden kurulur: boşluk ya da yol içeren, http ya da başka portlu bir Origin e-postaya başka bir adres sokamaz.
  // Sayfa yolu siteye göre sabit tablodan (sites modülü): brandcorner /sifre-yenile, /reset-password.
  const link = `${returnBase(env, c.origin, site)}${resetPath(site, lang)}#t=${token}`;
  try {
    await smtpSend(env, resetMail(env, lang, user, link, site));
  } catch (e) {
    await mailLog(env, user.id, "reset", e);
    throw e;
  }
  await mailLog(env, user.id, "reset", null);
}

async function reset(c) {
  const { env, site, ip, body } = c;
  const token = String(body.token ?? ""), password = String(body.password ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Bad("reset_invalid");
  if (password.length < 8 || password.length > 200) throw new Bad("password");
  if (await attempts(env, "reset", "ip", ip, 15, true) >= 20) throw new Bad("rate", 429);
  // Token tek kullanımlık: kontrol edilirken silinir
  const row = await env.DB.prepare("DELETE FROM password_resets WHERE token_hash = ? AND expires_at > datetime('now') RETURNING user_id")
    .bind(await sha256(token)).first();
  let user = row && await env.DB.prepare("SELECT * FROM users WHERE id = ? AND site = ?").bind(row.user_id, site).first();
  // Rolü sitede kabul edilmeyen hesap (yalnız elle DB) yok sayılır: şifre değişmez, oturum açılmaz (brandcorner.co'da her rol)
  if (user && (!roleAllowed(site, user.role) || user.disabled_at)) user = null;
  await attempt(env, ip, user ? user.email : null, "reset", user ? 1 : 0);
  if (!user) throw new Bad("reset_invalid");
  // Şifre değişince açık oturumlar kapanır. app.socialmediacorner.co (e-posta doğrulama): sıfırlama bağlantısı adrese sahip olmayı kanıtlar →
  // hesap doğrulanır, bekleyen e-posta değişikliği ve doğrulama jetonları silinir. Yoksa başkasının adresiyle önceden kayıt açan
  // biri, bekleyen değişikliğin jetonuyla adresi sıfırlamadan sonra kendi adresine çekip hesabı geri alabilirdi.
  // Doğrulama göçü uygulanmamışsa (sütun/tablo yok; batch tek işlemdir, hepsi geri alınır) eski üç ifade yeniden çalışır.
  const pass = await hashPass(env, password);
  const base = () => [
    env.DB.prepare("UPDATE users SET pass = ? WHERE id = ?").bind(pass, user.id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(user.id),
  ];
  if (user.site === SMC_APP) {
    try {
      await env.DB.batch([
        ...base(),
        env.DB.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM email_verifications WHERE user_id = ?").bind(user.id),
      ]);
      user = { ...user, email_verified: 1 };
    } catch (e) { if (!missingSchema(e)) throw e; await env.DB.batch(base()); }
  } else await env.DB.batch(base());
  return ok(c, { token: await newSession(env, user.id), user: me(user) });
}

// Metinlerde marka adı siteden gelir (sites modülü; brandcorner.co için "Brand Corner", çıktı A5-1'den öncekiyle aynı)
const RESET_TEXT = {
  tr: b => ({
    subject: `${b} şifre sıfırlama`,
    hi: "Merhaba",
    body: `${b} hesabınız için şifre sıfırlama isteği aldık. Yeni şifrenizi aşağıdaki linkten belirleyebilirsiniz. Link 1 saat geçerli ve tek kullanımlıktır.`,
    button: "Yeni şifre belirle",
    ignore: "Bu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.",
  }),
  en: b => ({
    subject: `Reset your ${b} password`,
    hi: "Hi",
    body: `We received a request to reset the password of your ${b} account. You can set a new password with the link below. The link is valid for 1 hour and works once.`,
    button: "Set a new password",
    ignore: "If you did not ask for this, you can ignore this email; your password stays the same.",
  }),
};

export function resetMail(env, lang, user, link, site) {
  const brand = siteConf(site).name, t = (RESET_TEXT[lang] || RESET_TEXT.tr)(brand), hi = `${t.hi} ${user.name},`;
  return {
    to: user.email,
    from: { email: smtpFrom(env), name: brand },
    subject: t.subject,
    text: `${hi}\n\n${t.body}\n\n${link}\n\n${t.ignore}\n\n${brand}\n`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px">
<p>${esc(hi)}</p><p>${esc(t.body)}</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${esc(t.button)}</a></p>
<p style="font-size:13px;color:#555;word-break:break-all">${esc(link)}</p>
<p style="font-size:13px;color:#555">${esc(t.ignore)}</p><p>${esc(brand)}</p></div>`,
  };
}

// ---- e-posta doğrulama (yalnız app.socialmediacorner.co; e-posta doğrulama göçü) ----
// Kayıtta hesabın adresine, e-posta değişikliğinde yeni adrese tek kullanımlık 24 saatlik bağlantı gider. Jetonun yalnız
// SHA-256 özeti saklanır; jeton URL'nin # kısmında (sunucu loglarına ve Referer'a düşmez). Yeni bağlantı eskilerini geçersiz kılar.
const VERIFY_HOURS = 24, VERIFY_HOUR_MAX = 3, VERIFY_DAY_MAX = 10;
const VERIFY_PATH = { tr: "/hesap/eposta-dogrula", en: "/en/hesap/verify-email" };

// Kullanıcı başına saatte VERIFY_HOUR_MAX, günde VERIFY_DAY_MAX doğrulama e-postası (kayıt, yeniden gönder ve adres değişikliği
// toplamı; başka adreslere istenmeden e-posta yağdırılamaz). Sayım + yazım tek deyimde (forgotSend gibi). auth_attempts.email
// burada "#<kullanıcı id>" (kind ayrı: login/forgot sayaçlarına karışmaz); cleanup 1 günden eskiyi sildiği için günlük sayım doğru.
async function verifySlot(env, ip, user) {
  const kind = `verify@${user.site}`, who = `#${user.id}`;
  const r = await env.DB.prepare(
    `INSERT INTO auth_attempts (ip, email, kind, ok) SELECT ?, ?, ?, 1
      WHERE (SELECT count(*) FROM auth_attempts WHERE kind = ? AND email = ? AND created_at > datetime('now', '-60 minutes')) < ?
        AND (SELECT count(*) FROM auth_attempts WHERE kind = ? AND email = ? AND created_at > datetime('now', '-1 day')) < ?`,
  ).bind(normIp(ip), who, kind, kind, who, VERIFY_HOUR_MAX, kind, who, VERIFY_DAY_MAX).run();
  return !!r?.meta?.changes;
}

// Jetonu yazar ve e-postayı gönderir (sınır çağıranda: verifySlot). email: doğrulanacak adres
async function verifyIssue(c, user, email, lang) {
  const { env, site } = c;
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM email_verifications WHERE user_id = ?").bind(user.id),
    env.DB.prepare(`INSERT INTO email_verifications (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, datetime('now', '+${VERIFY_HOURS} hours'))`)
      .bind(await sha256(token), user.id, email),
  ]);
  // Adres doğrulanmış siteden (returnBase), yol sabit tablodan: istekten hiçbir şey bağlantıya girmez
  const link = `${returnBase(env, c.origin, site)}${VERIFY_PATH[lang === "en" ? "en" : "tr"]}#t=${token}`;
  try {
    await smtpSend(env, verifyMail(env, lang, user, email, link, site));
  } catch (e) {
    await mailLog(env, user.id, "verify", e);
    throw e;
  }
  await mailLog(env, user.id, "verify", null);
}

// Gönderim sonucu (mail_log, 0024 göçü): yönetim panelinde "son e-posta" olarak görünür. Adres yazılmaz (noEmail); tablo yoksa
// ya da yazım düşerse sessiz geçilir, e-posta akışı log yüzünden bozulmaz.
async function mailLog(env, userId, kind, err) {
  await env.DB.prepare("INSERT INTO mail_log (user_id, kind, ok, error) VALUES (?, ?, ?, ?)")
    .bind(userId, kind, err ? 0 : 1, err ? noEmail(err?.message || err).slice(0, 300) : null).run().catch(() => {});
}

// Kayıt yolu: sınır doluysa sessizce gönderilmez (kayıt yine başarılı; kullanıcı Hesap sayfasından yeniden ister)
async function verifySend(c, user, email, lang) {
  if (!(await verifySlot(c.env, c.ip, user))) return;
  await verifyIssue(c, user, email, lang);
}

const VERIFY_TEXT = {
  tr: b => ({
    subject: `${b} e-posta adresini doğrula`,
    hi: "Merhaba",
    body: `${b} hesabın için bu e-posta adresini doğrulaman gerekiyor. Aşağıdaki bağlantıya tıklaman yeterli. Bağlantı 24 saat geçerli ve tek kullanımlıktır.`,
    button: "E-postamı doğrula",
    ignore: "Bu isteği sen yapmadıysan bu e-postayı dikkate alma; adresin hiçbir hesaba bağlanmaz.",
  }),
  en: b => ({
    subject: `Verify your ${b} email address`,
    hi: "Hi",
    body: `Please verify this email address for your ${b} account by clicking the link below. The link is valid for 24 hours and works once.`,
    button: "Verify my email",
    ignore: "If you did not ask for this, you can ignore this email; your address will not be linked to any account.",
  }),
};

// resetMail kalıbı; alıcı doğrulanacak adres (e-posta değişikliğinde users.email değil yeni adres)
export function verifyMail(env, lang, user, email, link, site) {
  const brand = siteConf(site).name, t = (VERIFY_TEXT[lang] || VERIFY_TEXT.tr)(brand), hi = `${t.hi} ${user.name},`;
  return {
    to: email,
    from: { email: smtpFrom(env), name: brand },
    subject: t.subject,
    text: `${hi}\n\n${t.body}\n\n${link}\n\n${t.ignore}\n\n${brand}\n`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px">
<p>${esc(hi)}</p><p>${esc(t.body)}</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${esc(t.button)}</a></p>
<p style="font-size:13px;color:#555;word-break:break-all">${esc(link)}</p>
<p style="font-size:13px;color:#555">${esc(t.ignore)}</p><p>${esc(brand)}</p></div>`,
  };
}

// Bekleyen adres değişikliği: süresi dolmamış, hesabın bugünkü adresinden farklı adrese giden son bağlantı (yoksa null)
async function pendingRow(env, user) {
  return env.DB.prepare(
    "SELECT email FROM email_verifications WHERE user_id = ? AND expires_at > datetime('now') AND email != ? ORDER BY created_at DESC LIMIT 1",
  ).bind(user.id, user.email).first();
}
// /auth/me ve profil yanıtına pending_email (yalnız smc; tablo yoksa alan yok, öbür siteler aynen)
async function pendingOut(c, user = c.user) {
  if (c.site !== SMC_APP) return {};
  try { const r = await pendingRow(c.env, user); return r ? { pending_email: r.email } : {}; }
  catch (e) { if (missingSchema(e)) return {}; throw e; }
}
// Ücretli uç kapısı (index modülü): Bearer oturumu app.socialmediacorner.co'da ve hesap doğrulanmamışsa true. Oturum yoksa,
// başka sitedeyse ya da doğrulama göçü uygulanmamışsa (sütun yok) false: istek eskisi gibi kendi uç mantığına gider.
// SMTP kurulu değilse de false: doğrulama e-postası gidemez, kullanıcı kapıda kilitli kalmasın. Dikkat: kayıt SMTP'siz de
// email_verified = 0 yazar (yalnız e-posta gitmez); SMTP kurulunca bu hesaplar kapıya takılır, Hesap sayfasından "yeniden gönder"
// ile doğrularlar (bot kanalı ve blog otomatiğini durdurma kapıda değil).
export async function emailUnverified(env, req, origin) {
  if (!smtpReady(env) || platformSite(env, origin) !== SMC_APP) return false;
  const token = bearerToken(req);
  if (!token) return false;
  const user = await sessionUser(env, token, SMC_APP);
  return !!user && user.email_verified === 0;
}

// POST /auth/verify {token}: bağlantıdaki jeton. Doğrulanan adres hesabın adresi olur (kayıtta aynı, değişiklikte yeni adres);
// kullanıcının bütün doğrulama jetonları silinir. Adresi o arada sitede başka hesap aldıysa 409 email_taken. Adres gerçekten
// değiştiyse hesabın öbür oturumları kapanır; isteği yapan tarayıcının oturumu (bearer, aynı hesabınsa) açık kalır.
// hsux2 (VE-12): yanıtta changed (adres değiştiyse true): doğrulama ekranı "öbür cihazlardaki oturumlar kapandı" diyebilsin.
async function verifyEmail(c, bearer) {
  const { env, site, ip, body } = c;
  if (site !== SMC_APP) throw new Bad("not_found", 404);
  const token = String(body.token ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Bad("verify_invalid");
  if (await attempts(env, "verify", "ip", ip, 15, true) >= 20) throw new Bad("rate", 429);
  let row;
  try {
    row = await env.DB.prepare(
      "SELECT v.user_id, v.email, u.email AS old_email FROM email_verifications v JOIN users u ON u.id = v.user_id WHERE v.token_hash = ? AND v.expires_at > datetime('now') AND u.site = ?",
    ).bind(await sha256(token), site).first();
  } catch (e) { if (missingSchema(e)) throw new Bad("not_ready", 503); throw e; }
  await attempt(env, ip, null, "verify", row ? 1 : 0);
  if (!row) throw new Bad("verify_invalid");
  if (await env.DB.prepare("SELECT 1 FROM users WHERE site = ? AND email = ? AND id != ?").bind(site, row.email, row.user_id).first())
    throw new Bad("email_taken", 409);
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET email = ?, email_verified = 1 WHERE id = ?").bind(row.email, row.user_id),
      env.DB.prepare("DELETE FROM email_verifications WHERE user_id = ?").bind(row.user_id),
      ...(row.email !== row.old_email
        ? [env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").bind(row.user_id, bearer ? await sha256(bearer) : "")]
        : []),
    ]);
  } catch (e) { if (/unique/i.test(String(e?.message))) throw new Bad("email_taken", 409); throw e; }
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(row.user_id).first();
  return ok(c, { user: me(user), changed: row.email !== row.old_email });
}

// POST /auth/verify/resend (oturum gerekir): bekleyen adres değişikliği varsa yeni adrese, yoksa doğrulanmamış hesabın adresine
// yeni bağlantı. Doğrulanmış ve bekleyen değişikliği olmayan hesap {already: true}. Sınır (verifySlot) dolu → 429 rate.
async function verifyResend(c) {
  const { env, site, body, user } = c;
  if (site !== SMC_APP) throw new Bad("not_found", 404);
  let pending;
  try { pending = await pendingRow(env, user); } catch (e) { if (missingSchema(e)) throw new Bad("not_ready", 503); throw e; }
  const to = pending?.email || (user.email_verified === 0 ? user.email : null);
  if (!to) return ok(c, { already: true });
  if (!smtpReady(env)) throw new Bad("mail", 503);
  if (!(await verifySlot(env, c.ip, user))) throw new Bad("rate", 429);
  const lang = ["tr", "en"].includes(body.lang) ? body.lang : user.lang;
  const job = verifyIssue(c, user, to, lang).catch(e => console.error("verify mail", noEmail(e?.message || e)));
  await (c.ctx?.waitUntil ? c.ctx.waitUntil(job) : job);
  return ok(c, { ...(pending && { pending_email: pending.email }) });
}

const attempts = async (env, kind, col, value, minutes, failedOnly) => (await env.DB.prepare(
  `SELECT count(*) n FROM auth_attempts WHERE kind = ? AND ${col} = ? AND created_at > datetime('now', ?)${failedOnly ? " AND ok = 0" : ""}`,
).bind(kind, col === "ip" ? normIp(value) : value, `-${minutes} minutes`).first()).n;

// auth_attempts.ip tek biçimde yazılır (IPv6 tam açık): ağ öneki LIKE ile sayılabilsin
const attempt = (env, ip, email, kind, good) =>
  env.DB.prepare("INSERT INTO auth_attempts (ip, email, kind, ok) VALUES (?, ?, ?, ?)").bind(normIp(ip), email, kind, good).run();

const LOGIN_NET_MAX = 5, LOGIN_EMAIL_MAX = 30, LOGIN_IP_MAX = 20, FORGOT_EMAIL_MAX = 3;
const V4 = /^\d{1,3}(\.\d{1,3}){3}$/;
// IPv4 (::ffff: önekli de) düz; IPv6 8 hextet, 4 haneli, küçük harf; çözülemeyen değer olduğu gibi
export function normIp(ip) {
  const s = String(ip ?? "").trim().toLowerCase(), v4 = s.replace(/^::ffff:/, "");
  if (V4.test(v4)) return v4;
  const parts = s.split("::");
  if (!s.includes(":") || !/^[0-9a-f:]+$/.test(s) || parts.length > 2) return s;
  const head = parts[0] ? parts[0].split(":") : [], tail = parts[1] ? parts[1].split(":") : [];
  const all = parts.length === 2 ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head;
  if (all.length !== 8 || all.some(h => !/^[0-9a-f]{1,4}$/.test(h))) return s;
  return all.map(h => h.padStart(4, "0")).join(":");
}
// İstemci ağı: IPv4 /24 ("1.2.3."), IPv6 /48 ("2001:0db8:0001:"); çözülemezse null (tam IP eşleşir)
export function ipNet(ip) {
  const n = normIp(ip);
  if (V4.test(n)) return n.slice(0, n.lastIndexOf(".") + 1);
  if (/^([0-9a-f]{4}:){7}[0-9a-f]{4}$/.test(n)) return n.slice(0, 15);
  return null;
}
// Turnstile hostname'i: istek Origin'inin hostname'i ya da sitenin kendisi
const tsHosts = (origin, site) => {
  let h = "";
  try { h = new URL(origin).hostname.toLowerCase(); } catch {}
  return [...new Set([h, site].filter(Boolean))];
};
// Log satırına e-posta adresi düşmesin (SMTP hata metinleri alıcıyı içerebilir)
export const noEmail = s => String(s).replace(/[^\s<>()"',;:]+@[^\s<>()"',;:]+/g, "<e-posta>").slice(0, 200);

async function newSession(env, userId) {
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'))`)
    .bind(await sha256(token), userId).run();
  return token;
}

// email_verified yalnız app.socialmediacorner.co'da (doğrulama sütunu yoksa ya da 1 ise true); öbür sitelerin yanıtı aynen
const me = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, lang: u.lang, profile: JSON.parse(u.profile || "{}"), ...(u.site === SMC_APP && { email_verified: u.email_verified !== 0 }) });
// A15 /auth/me plan alanları (yalnız smc çağırır): plan sütunu yoksa boş; demo'da deneme bitişi + bitti mi
const planOut = u => {
  const P = planLimits(u);
  // 23.12 yönetici (oturum sorgusundaki _yonetici): deneme alanları yok, yonetici:true (menüde "Sınırsız · yönetici")
  if (P?.yonetici) return { plan: P.plan, yonetici: true };
  return P ? { plan: P.plan, ...(P.plan === "demo" && { trial_ends_at: P.trial_ends_at, trial_ended: P.trial_ended }) } : {};
};

// Yetkiler (yönetim göçü user_perms): istek başına tek SELECT, c.perms'te tutulur.
// Tablo yoksa null: yönetici yok, edit_metrics kapısı açık (yönetim göçünden önceki davranış).
const noTable = e => /no such table/i.test(String(e && e.message));
async function perms(c) {
  if (c.perms !== undefined) return c.perms;
  try { c.perms = (await c.env.DB.prepare("SELECT perm FROM user_perms WHERE user_id = ? ORDER BY perm").bind(c.user.id).all()).results.map(r => r.perm); }
  catch (e) { if (!noTable(e)) throw e; c.perms = null; }
  return c.perms;
}
// Oturum satırı _yonetici = 1 ise (sessionUser EXISTS) sorgusuz true; 0/yoksa perms (edit_metrics vb. için aynen)
const isAdmin = async c => c.user?._yonetici === 1 || !!(await perms(c))?.includes("admin");
const canEdit = async c => { const p = await perms(c); return !p || p.includes("edit_metrics") || p.includes("admin"); };

// cron'dan: süresi dolan oturumlar ve sıfırlama linkleri, eski deneme kayıtları, süresi dolan OAuth state'leri.
// oauth_states OAuth göçünde; ayrı ifade, tablo yoksa ya da hata verirse diğer temizlik yine yapılır.
// cron17: ifadeler CLEANUP_SQL'de; saatlik dal (cron-saatlik.js) bunları tek D1 batch'inde koşar: auth_attempts (1 gün) her saat, öbürleri
// 3 saatte bir (okuyan her sorgu süreyi zaten kendisi süzer: silme yalnız temizlik). cleanup() artık yalnız testlerde kullanılır (batch
// düşünce cron-saatlik aynı ifadeleri tek tek koşar, bu fonksiyonu çağırmaz)
export const CLEANUP_SQL = Object.freeze([
  "DELETE FROM sessions WHERE expires_at < datetime('now')",
  "DELETE FROM auth_attempts WHERE created_at < datetime('now', '-1 day')",
  "DELETE FROM password_resets WHERE expires_at < datetime('now')",
  "DELETE FROM oauth_states WHERE expires_at <= datetime('now')",
  "DELETE FROM email_verifications WHERE expires_at < datetime('now')",
]);
export const cleanupDeyim = db => CLEANUP_SQL.map(sql => db.prepare(sql));
export async function cleanup(env) {
  const [ses, den, sif, oau, dog] = cleanupDeyim(env.DB);
  await env.DB.batch([ses, den, sif]);
  try {
    await oau.run();
  } catch (e) {
    console.log("cleanup oauth_states", e?.message?.slice(0, 80));
  }
  // E-posta doğrulama bağlantıları; tablo yoksa sessiz geçilir
  try {
    await dog.run();
  } catch (e) {
    if (!noTable(e)) console.log("cleanup email_verifications", e?.message?.slice(0, 80));
  }
}

// app.socialmediacorner.co form kayıtlarının saklama süresi: 12 aydan eski submissions satırları (pazarlama sitesi + uygulama,
// sites.js submitSites) saatlik cron'da (cron-saatlik.js, 3 saatte bir) silinir; smcRetention() artık yalnız testlerde. Öbür sitelerin kayıtlarına dokunulmaz.
export const SMC_SUBMIT_KEEP = "-12 months";
export const smcRetentionDeyim = db => [db.prepare(
  "DELETE FROM submissions WHERE site IN ('socialmediacorner.co', 'app.socialmediacorner.co') AND created_at < datetime('now', ?)",
).bind(SMC_SUBMIT_KEEP)];
export async function smcRetention(env) {
  const r = await smcRetentionDeyim(env.DB)[0].run();
  return Number(r?.meta?.changes) || 0;
}

// app taslak geçmişi ve otomatik blog yazıları 3 gün saklanır (A15). Saatlik cron'dan; tam 2 D1 ifadesi (index.js bütçesi).
// drafts: 3 günden eski satır silinir (listDrafts zaten göstermez). cms_posts: satır silinmez (kota/liste geçmişi), son
// durumdaki yazının gövdesi (markdown) ve meta açıklaması (byux15, göç 0060) son değişiklikten 3 gün sonra boşaltılır; başlık/slug/durum/uzak URL kalır.
// uretiliyor/hazir/gonderiliyor dokunulmaz (gönderilecek gövde). Tablo yoksa (hesap/blog göçleri uygulanmamış) sessiz geçilir.
export const DRAFT_KEEP_DAYS = 3;
const KEEP = `-${DRAFT_KEEP_DAYS} days`;
export const CMS_DONE_STATES = ["gonderildi", "yayinlandi", "basarisiz", "kota", "iptal"];
// cron17: saatlik dal bu iki ifadeyi her saat, öbür temizliklerle aynı D1 batch'inde koşar (keepDaysDeyim); keepDays() artık yalnız testlerde
export const keepDaysDeyim = db => [
  db.prepare("DELETE FROM drafts WHERE created_at < datetime('now', ?)").bind(KEEP),
  db.prepare(`UPDATE cms_posts SET markdown = NULL, meta = NULL WHERE markdown IS NOT NULL
      AND state IN (${CMS_DONE_STATES.map(x => `'${x}'`).join(", ")}) AND updated_at < datetime('now', ?)`).bind(KEEP),
];
export async function keepDays(env) {
  const out = { drafts: 0, cms_posts: 0 };
  const [dr, cms] = keepDaysDeyim(env.DB);
  try {
    const r = await dr.run();
    out.drafts = Number(r?.meta?.changes) || 0;
  } catch (e) { if (!noTable(e)) console.log("keep drafts", e?.message?.slice(0, 80)); }
  try {
    const r = await cms.run();
    out.cms_posts = Number(r?.meta?.changes) || 0;
  } catch (e) { if (!noTable(e)) console.log("keep cms_posts", e?.message?.slice(0, 80)); }
  return out;
}

// ---- panel ----

const APP = {
  "GET profile": async c => ok(c, { user: { ...me(c.user), ...(await pendingOut(c)) } }),
  "POST profile": updateProfile,
  "GET connections": connections,
  "POST connect": connect,
  "POST connect/finish": finish,
  "POST disconnect": disconnect,
  "GET stats": stats,
  "GET influencers": influencers,
  "GET campaigns": listCampaigns,
  "POST campaigns": createCampaign,
  "GET campaigns/:id": getCampaign,
  "POST campaigns/:id": updateCampaign,
  "POST campaigns/:id/apply": apply,
  "POST campaigns/:id/invite": invite,
  "GET applications": myApplications,
  "POST applications/:id": updateApplication,
  "GET metrics": c => metrics(c, c.user),
  "GET metrics/:id": influencerMetrics,
  "GET applications/:id/metrics": applicationMetrics,
  "GET niches": c => ok(c, { niches: NICHE_LIST }),
  "GET matches": matches,
  "GET notify": getNotify,
  "PUT notify": putNotify,
  "GET posts": c => listPosts(c),
  "POST posts/manual": c => manualPost(c),
  "POST posts/import": c => importPosts(c),
  "POST posts/older": c => olderPosts(c),
  "POST posts/:id/audience": (c, id) => postAudience(c, id),
  "GET admin": c => adminHome(c),
  "GET admin/:id/posts": (c, id) => adminPosts(c, id),
  "POST admin/:id/perm": (c, id) => adminPerm(c, id),
  "POST admin/:id/snap": (c, id) => adminSnap(c, id),
};

const isOwnerRole = u => u.role === "brand" || u.role === "agency";
const need = (cond, code = "forbidden", status = 403) => { if (!cond) throw new Bad(code, status); };

// ---- app hesap bölümleri (hesap bölümleri göçü; A5-3) ----
// Yalnız uç izin listesi olan sitede (app.socialmediacorner.co ve önizlemesi, sites modülü APP_ROUTES) çalışır;
// brandcorner.co'da bu anahtarlar APP'te olmadığı için eskisi gibi 404. Her sorgu user_id = ? AND site = ? ile süzülür.
// Arayüz sözleşmesi: sites/app.socialmediacorner.co/assets/smc-hesap.js (sesDoldur, taslakGetir, verileriIndir, hesapSil).
const VOICE_SECTORS = ["", "agency", "ecom", "edu", "estate", "fin", "food", "health", "industry", "other", "services", "tech", "travel"];
const VOICE_TONES = ["samimi", "kurumsal", "esprili", "ogretici", "ilham", "net", "veri"];
const VOICE_MAX = { tones: 3, samples: 3, sample: 2200, banned: 30, word: 40 };
// generate.js DRAFT_DB ile aynı (tablodaki CHECK); karusel video, reels instagram satırıdır (meta.kind)
const DRAFT_PLATFORMS = ["linkedin", "instagram", "blog", "video"], DRAFT_PAGE = 50, EXPORT_MAX = 10000;
// generate.js'in meta.kind değerleri (linkedin li, blog, video/carousel, instagram caption/reels)
const DRAFT_KINDS = ["li", "blog", "video", "carousel", "caption", "reels"];
const missingSchema = e => /no such (table|column)/i.test(String(e && e.message));
// Hesap bölümleri göçü uygulanmadıysa tablo yok: arayüz 503 not_ready'yi "Bu bölüm yakında" gösterir
const acct = fn => async (c, id) => {
  try { return await fn(c, id); } catch (e) { if (missingSchema(e)) throw new Bad("not_ready", 503); throw e; }
};
const ACCT = {
  "GET voice": acct(getVoice),
  "PUT voice": acct(putVoice),
  "GET drafts": acct(listDrafts),
  "GET drafts/:id": acct(getDraft),
  "POST drafts/:id/delete": acct(deleteDraft),
  "POST drafts/:id/media": acct(draftMedia),
  "GET export": acct(exportData),
  "POST account/delete": acct(deleteAccount),
  // A13 yönetim (aşağıda smcAdmin*; adminRoute kendi 404/503 kapısını uygular)
  "GET admin": c => smcAdminHome(c),
  "GET admin/users": c => smcAdminUsers(c),
  "GET admin/submissions": c => smcAdminSubmissions(c),
  "GET admin/drafts": c => smcAdminDrafts(c),
  "GET admin/jobs": c => smcAdminJobs(c),
  "POST admin/:id/plan": (c, id) => smcAdminPlan(c, id),
  "POST admin/:id/ses-ek": (c, id) => smcAdminSesEk(c, id),
  "POST admin/:id/viral-ver": (c, id) => smcAdminViralVer(c, id),
  // 23.12 ek hak bakiyesi (LinkedIn + blog / kısa video + görsel; hak-ek.js)
  "POST admin/:id/hak-ek": (c, id) => smcAdminHakEk(c, id),
  "POST admin/:id/hak-ek-sifirla": (c, id) => smcAdminHakEkSifirla(c, id),
  "POST admin/:id/submission-delete": (c, id) => smcAdminSubmissionDelete(c, id),
  "POST admin/:id/delete": (c, id) => smcAdminDelete(c, id),
  "POST admin/:id/verify-resend": (c, id) => smcAdminVerifyResend(c, id),
  "POST admin/:id/ipban": (c, id) => smcAdminIpBan(c, id),
  "POST admin/:id/ipban-sil": (c, id) => smcAdminIpUnban(c, id),
  "POST admin/:id/reset-send": (c, id) => smcAdminResetSend(c, id),
  "POST admin/:id/disable": (c, id) => smcAdminDisable(c, id),
  "POST admin/:id/enable": (c, id) => smcAdminEnable(c, id),
  // F2 Maliyet sekmesi (SMC_EXTRA; tablo yoksa 503 migration_pending)
  "GET admin/cost": c => smcAdminCost(c),
  "POST admin/cost-price": c => smcAdminCostPrice(c),
  "POST admin/cost-ayar": c => smcAdminCostAyar(c),
  // F18-9 TTS A/B (SMC_EXTRA; günde TTS_AB_GUN, metin ≤ TTS_AB_MAX)
  "POST admin/tts-ab": c => smcAdminTtsAb(c),
  // F11 sahne kütüphanesi (SMC_EXTRA; 0039 yoksa 503 migration_pending)
  "GET admin/sahne": c => smcAdminSahne(c),
  "POST admin/sahne-karar": c => smcAdminSahneKarar(c),
  // F13-1 AI Video puanlama özeti (SMC_EXTRA; 0041 yoksa 503 migration_pending)
  "GET admin/puan": c => smcAdminPuan(c),
  // F13-2b haftalık puan raporu (cron yazar, burası yalnız okur; 0042 yoksa 503 migration_pending)
  "GET admin/puan-rapor": c => smcAdminPuanRapor(c),
  // F18-14 paket satın alımları (SMC_EXTRA; 0049 yoksa 503 migration_pending)
  "GET admin/cost-paket": c => smcAdminCostPaket(c),
  // S fazı izleme: Kütüphane kullanımı (SMC_EXTRA; 0050/0014 yoksa 503 migration_pending)
  "GET admin/kutuphane": c => smcAdminKutuphane(c),
};

// A14 otomatik blog yazarı (cms modülü): uçlar yalnız izin listeli sitede (ACCT gibi), kendi kapısı (CMS_ENABLED, 503) ile.
// CMS_ROUTES döngüsel import yüzünden istek anında okunur.
const cmsHandler = k => (Object.hasOwn(CMS_ROUTES, k) ? acct(CMS_ROUTES[k]) : null);
// Faz 13 Rakip Radarı (radar modülü RADAR_ROUTES): yalnız smc (SMC_EXTRA), kendi kapısı (tablo yoksa 503 not_ready)
const radarHandler = k => (Object.hasOwn(RADAR_ROUTES, k) ? acct(RADAR_ROUTES[k]) : null);

const jsonOr = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
const voiceOut = r => r && { sector: r.sector, tones: jsonOr(r.tones, []), samples: jsonOr(r.samples, []), banned: jsonOr(r.banned, []), updated_at: r.updated_at };
const readVoice = c => c.env.DB.prepare("SELECT sector, tones, samples, banned, updated_at FROM brand_voice WHERE user_id = ? AND site = ?")
  .bind(c.user.id, c.site).first();

async function getVoice(c) {
  return ok(c, { voice: voiceOut(await readVoice(c)) });
}

// Geçersiz herhangi bir alan 400 voice (arayüz "Alanları kontrol et" der); kırpma yok, sessiz düzeltme yalnız boşluk/tekrar
function voiceIn(b) {
  const bad = () => { throw new Bad("voice"); };
  const sector = b.sector ?? "";
  if (!VOICE_SECTORS.includes(sector)) bad();
  const tones = b.tones ?? [];
  if (!Array.isArray(tones) || !tones.every(x => VOICE_TONES.includes(x))) bad();
  const t = [...new Set(tones)];
  if (t.length > VOICE_MAX.tones) bad();
  const samples = b.samples ?? [];
  if (!Array.isArray(samples) || samples.length > VOICE_MAX.samples || !samples.every(x => typeof x === "string")) bad();
  const s = samples.map(x => x.trim()).filter(Boolean);
  if (s.some(x => x.length > VOICE_MAX.sample)) bad();
  const banned = b.banned ?? [];
  if (!Array.isArray(banned) || banned.length > VOICE_MAX.banned) bad();
  // hsux2 (VE-14): kelime yazıldığı biçimde (trim) saklanır ("LinkedIn" "LinkedIn" kalır). Tekrar denetimi üretimdeki eşleşmenin
  // katlamasıyla (gen-prompt.js fold: Türkçe harf, büyük/küçük, tam genişlik): aynı metinleri yakalayan ikinci yazım ("linkedin",
  // "LINKEDIN") eklenmez, ilk yazılan kalır. toLocaleLowerCase("tr") burada kullanılmaz ("LinkedIn" → "lınkedın", "linkedin"
  // ile ayrı sayılırdı). Üretim eşleşmesi değişmez (banMatch, aivideo-pro-istem.js markaKelime kendi katlar).
  const w = [], katli = new Set();
  for (const raw of banned) {
    if (typeof raw !== "string" || /[|\n\r\u0085\u2028\u2029]/.test(raw)) bad();
    const k = raw.trim();
    if (!k || k.length > VOICE_MAX.word) bad();
    const f = fold(k).f.trim() || k;
    if (!katli.has(f)) { katli.add(f); w.push(k); }
  }
  return { sector, tones: t, samples: s, banned: w };
}

async function putVoice(c) {
  const v = voiceIn(c.body);
  const row = await c.env.DB.prepare(
    `INSERT INTO brand_voice (user_id, site, sector, tones, samples, banned) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET sector = excluded.sector, tones = excluded.tones, samples = excluded.samples,
       banned = excluded.banned, updated_at = datetime('now') WHERE brand_voice.site = excluded.site
     RETURNING sector, tones, samples, banned, updated_at`,
  ).bind(c.user.id, c.site, v.sector, JSON.stringify(v.tones), JSON.stringify(v.samples), JSON.stringify(v.banned)).first();
  if (!row) throw new Bad("not_found", 404);
  return ok(c, { voice: voiceOut(row) });
}

const draftOut = r => ({ id: r.id, platform: r.platform, created_at: r.created_at, topic: r.topic, body: r.body, meta: jsonOr(r.meta, {}) });

// Arama Türkçe harf ve büyük/küçük harf duyarsız: SQLite LIKE ve lower() yalnız ASCII'yi katlar ("İ"/"ı" ≠ "i").
// Sütun ve terim aynı tabloyla (gen-prompt.js TR, yasak ifade fold'unun Türkçe harf kısmı) katlanır, sonra ASCII
// küçük harf: SQL tarafı replace(...) + lower(), JS tarafı aynısı. Migration ve ek sütun gerekmez.
const foldCol = col => `lower(${Object.entries(TR_FOLD).reduce((e, [k, v]) => `replace(${e}, '${k}', '${v}')`, col)})`;
const foldTerm = s => [...s].map(ch => TR_FOLD[ch] || ch).join("").replace(/[A-Z]/g, ch => ch.toLowerCase());

// ?q= (konu/metin arama, en çok 100), ?platform=linkedin|instagram|blog|video, ?kind=li|blog|video|carousel|caption|reels
// (meta.kind; "linkedin" = li, kind'ı olmayan eski LinkedIn satırları li sayılır), ?before=<son id> (id imleci). 50'lik sayfa,
// next = sonraki before. DRAFT_KEEP_DAYS'ten eski satır cron silmeden de görünmez.
// igux10 ?bitiyor=1: yalnız silinmesine ≤ 24 saat kalanlar (created_at < now - BITIYOR; DRAFT_KEEP_DAYS'ten türer, 3 gün → 48 saat),
// en acil önce (id ASC), aynı 50 tavanı. İstemci (smc-hesap.js gcUyar) kendi takvim gününe göre "bugün silinir" ile yeniden süzer;
// sunucu kullanıcının saat dilimini bilmediği için geniş kümeyi döndürür. Sıra ASC olduğundan next burada yalnız "daha var" işaretidir
// (istemci "Daha eski"yi bitiyor'suz, kendi son id'siyle ister); bitiyor ile before'a verilirse aynı satırlar döner, imleç değildir.
// Bilinen sınır: 50'den çok taslak bitiyorsa yalnız en acil 50 gelir, kalanı (daha yeni) için id > ? imleci istemci fazıyla gelir.
// Öteki süzgeçlerle birleşir; başka değer 400 bitiyor. Yalnız SELECT.
const BITIYOR = `-${(DRAFT_KEEP_DAYS - 1) * 24} hours`;
async function listDrafts(c) {
  const { q = "", platform = "", before = "", bitiyor = "" } = c.query;
  const kind = c.query.kind === "linkedin" ? "li" : c.query.kind || "";
  if (platform && !DRAFT_PLATFORMS.includes(platform)) throw new Bad("platform");
  if (kind && !DRAFT_KINDS.includes(kind)) throw new Bad("kind");
  if (before && !/^[1-9]\d{0,15}$/.test(before)) throw new Bad("before");
  if (bitiyor && bitiyor !== "1") throw new Bad("bitiyor");
  const term = String(q).trim().slice(0, 100);
  const where = ["user_id = ?", "site = ?", "created_at >= datetime('now', ?)"], args = [c.user.id, c.site, KEEP];
  if (bitiyor) { where.push("created_at < datetime('now', ?)"); args.push(BITIYOR); }
  if (platform) { where.push("platform = ?"); args.push(platform); }
  if (kind === "li") where.push("(json_extract(meta, '$.kind') = 'li' OR (platform = 'linkedin' AND json_extract(meta, '$.kind') IS NULL))");
  else if (kind) { where.push("json_extract(meta, '$.kind') = ?"); args.push(kind); }
  if (before) { where.push("id < ?"); args.push(Number(before)); }
  if (term) {
    const like = `%${foldTerm(term).replace(/[\\%_]/g, x => "\\" + x)}%`;
    where.push(`(${foldCol("topic")} LIKE ? ESCAPE '\\' OR ${foldCol("body")} LIKE ? ESCAPE '\\')`);
    args.push(like, like);
  }
  const rows = await listAll(c.env, `SELECT id, platform, created_at, topic, body, meta FROM drafts WHERE ${where.join(" AND ")}
    ORDER BY id ${bitiyor ? "ASC" : "DESC"} LIMIT ${DRAFT_PAGE + 1}`, ...args);
  const page = rows.slice(0, DRAFT_PAGE);
  return ok(c, { drafts: page.map(draftOut), next: rows.length > DRAFT_PAGE ? page[page.length - 1].id : null });
}

// Tek taslak: başkasının, başka sitenin ya da DRAFT_KEEP_DAYS'ten eski taslak yokmuş gibi 404 (listDrafts ile aynı süzgeç)
async function getDraft(c, id) {
  const r = await c.env.DB.prepare(`SELECT id, platform, created_at, topic, body, meta FROM drafts
    WHERE id = ? AND user_id = ? AND site = ? AND created_at >= datetime('now', ?)`).bind(id, c.user.id, c.site, KEEP).first();
  if (!r) throw new Bad("not_found", 404);
  return ok(c, { draft: draftOut(r) });
}

// Taslağın görsel kurgusu (karusel/video şablonu, sahneler, Pexels foto/video seçimi, blog görsel yerleşimi) meta.media'ya
// yazılır; GET /app/drafts(/:id) onu meta içinde döndürür. Gövde {media:{...}} (null = sil). Yalnız düz JSON (en çok 4 kat,
// dizi ≤ 40, nesne ≤ 30 anahtar, metin ≤ 2200); adres taşıyan anahtarlar (src/poster/url/href/link/image/img/thumb/logo/
// bgImage) yalnız Pexels: photos[].src ve poster images.pexels.com, videos[].src videos.pexels.com, sayfa bağlantısı
// www.pexels.com. ≤ MEDIA_PHOTOS foto, ≤ MEDIA_VIDEOS video, ≤ MEDIA_SCENES sahne, UTF-8 JSON ≤ MEDIA_BYTES (413 size).
// Başkasının, başka sitenin ya da süresi dolmuş taslağı yokmuş gibi 404. meta'nın öteki alanlarına (kind, tone ...) dokunulmaz.
const MEDIA_BYTES = 8192, MEDIA_PHOTOS = 12, MEDIA_VIDEOS = 12, MEDIA_SCENES = 30;
// gkux16 (K3): str 2200 = Instagram açıklama sınırı; Görsel/Video kurgusundaki açıklama Geçmiş'e tam yazılır (önceden 2000, 400 media)
const MEDIA_LIM = { depth: 4, arr: 40, keys: 30, str: 2200, key: 40 };
const PX_IMG = "https://images.pexels.com/", PX_VID = "https://videos.pexels.com/", PX_PAGE = ["https://www.pexels.com/", "https://pexels.com/"];
// adres anahtarı: bu adlar ve bunlarla biten her ad (photographer_url, user_url, bgImage, thumbSrc ...; istemci photographer_url'i <a href>'e koyar)
const MEDIA_URL_KEYS = new Set(["src", "poster", "url", "href", "link", "image", "img", "thumb", "logo", "bgImage"]);
const urlKey = k => MEDIA_URL_KEYS.has(k) || /(src|url|href|link|poster|image|img|thumb|logo)$/i.test(k);
const MEDIA_BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const urlOk = (s, hosts) => typeof s === "string" && s.length <= MEDIA_LIM.str && !/[\s"'<>\\]/.test(s) && hosts.some(h => s.startsWith(h));
const plain = o => !!o && typeof o === "object" && !Array.isArray(o);
// K3 kütüphane başvurusu — sunucunun kabul ettiği biçimler (hepsi aynı sahiplik + tür denetimine girer, id saklanır, adres değil):
//  1) dosya adresi anahtarında (sayfa bağlantısı url/href/link hariç) "varlik:<id>" metni;
//  2) varlik / varlik_id / varlikId anahtarında pozitif tam sayı ya da "varlik:<id>" (/gen/video sahnesi olduğu gibi saklanabilir);
//  3) {kaynak:"varlik", id:<pozitif tam sayı | "varlik:<id>">} nesnesi.
// Bunların dışında "varlik:" ile başlayan metin ya da adında "varlik" geçen başka anahtar reddedilir: denetimsiz başvuru saklanmaz.
// Yalnız toplayıcı (refs: Map id → istenen türler) verilince kabul edilir; sahiplik + tür + bayrak denetimi draftMedia'da (D1).
const refKey = k => urlKey(k) && !/(url|href|link)$/i.test(k);
const REF_ALAN = /^(varlik|varlik_id|varlikId)$/;
const VARLIK_GIBI = /^\s*varlik\s*:/i;
const MEDIA_REFS = 60;
const refNum = v => (Number.isSafeInteger(v) && v > 0 ? v : varlikRefId(v));
// kurgudaki yerin beklediği tür: videos[].src video; foto/poster/görsel/logo anahtarları ve varlik_id görsel; öteki src ve kaynak nesnesi ikisi de
const turOf = (kok, k) => (k === "src" && kok === "videos" ? "video"
  : (k === "src" && kok === "photos") || /(poster|image|img|thumb|logo)$/i.test(k) || REF_ALAN.test(k) ? "gorsel" : "medya");
const refAl = (refs, id, tur) => {
  if (!refs || !id) return false;
  if (!refs.has(id)) refs.set(id, new Set());
  refs.get(id).add(tur);
  if (refs.size > MEDIA_REFS) throw new Bad("media");
  return true;
};
function mediaWalk(v, depth, key, refs, kok) {
  if (v === null || typeof v === "boolean") return;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Bad("media");
    if (REF_ALAN.test(key) && !refAl(refs, refNum(v), "gorsel")) throw new Bad("host");
    return;
  }
  if (typeof v === "string") {
    if (v.length > MEDIA_LIM.str) throw new Bad("media");
    if (REF_ALAN.test(key)) { if (!refAl(refs, refNum(v), "gorsel")) throw new Bad("host"); return; }
    if (refKey(key) && refAl(refs, varlikRefId(v), turOf(kok, key))) return;
    if (urlKey(key) && v !== "" && !urlOk(v, [PX_IMG, PX_VID, ...PX_PAGE])) throw new Bad("host");
    if (VARLIK_GIBI.test(v)) throw new Bad("host");
    return;
  }
  if (depth >= MEDIA_LIM.depth || typeof v !== "object") throw new Bad("media");
  if (Array.isArray(v)) {
    if (v.length > MEDIA_LIM.arr) throw new Bad("media");
    for (const x of v) mediaWalk(x, depth + 1, key, refs, kok);
    return;
  }
  const ks = Object.keys(v);
  if (ks.length > MEDIA_LIM.keys) throw new Bad("media");
  const kaynak = Object.hasOwn(v, "kaynak") && typeof v.kaynak === "string" && /^\s*varlik\s*$/i.test(v.kaynak);
  if (kaynak && !refAl(refs, refNum(v.id), "medya")) throw new Bad("host");
  for (const k of ks) {
    if (k.length > MEDIA_LIM.key || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) || MEDIA_BAD_KEYS.has(k)) throw new Bad("media");
    if (/varlik/i.test(k) && (!REF_ALAN.test(k) || plain(v[k]))) throw new Bad("media");
    if (kaynak && k === "id") continue;  // toplandı (sayı ya da "varlik:<id>")
    mediaWalk(v[k], depth + 1, k, refs, depth === 0 ? k : kok);
  }
}
const listOf = (v, max, code) => {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > max) throw new Bad(code);
  return v;
};
// refs (Map) verilmezse her kütüphane başvurusu dış adres gibi reddedilir (host); eşzamanlı, D1'e gitmez.
export function mediaIn(m, refs) {
  if (!plain(m)) throw new Bad("media");
  mediaWalk(m, 0, "", refs);
  const ref = v => !!refs && varlikRefId(v) > 0;
  for (const p of listOf(m.photos, MEDIA_PHOTOS, "photos")) {
    if (!plain(p) || !(urlOk(p.src, [PX_IMG]) || ref(p.src))) throw new Bad(plain(p) ? "host" : "media");
    if (p.url && !urlOk(p.url, PX_PAGE)) throw new Bad("host");
  }
  for (const x of listOf(m.videos, MEDIA_VIDEOS, "videos")) {
    if (!plain(x) || !(urlOk(x.src, [PX_VID]) || ref(x.src))) throw new Bad(plain(x) ? "host" : "media");
    if (x.poster && !(urlOk(x.poster, [PX_IMG]) || ref(x.poster))) throw new Bad("host");
    if (x.url && !urlOk(x.url, PX_PAGE)) throw new Bad("host");
  }
  if (listOf(m.scenes, MEDIA_SCENES, "scenes").some(x => !plain(x))) throw new Bad("media");
  if (m.brand !== undefined && m.brand !== null && !plain(m.brand)) throw new Bad("media");
  const json = JSON.stringify(m);
  if (new TextEncoder().encode(json).length > MEDIA_BYTES) throw new Bad("size", 413);
  return json;
}

async function draftMedia(c, id) {
  if (!Object.hasOwn(c.body, "media")) throw new Bad("media");
  const refs = new Map();
  const json = c.body.media === null ? null : mediaIn(c.body.media, refs);
  if (refs.size) await varlikRefDenetle(c, refs);
  const set = json === null ? "json_remove(meta, '$.media')" : "json_set(meta, '$.media', json(?))";
  const r = await c.env.DB.prepare(`UPDATE drafts SET meta = ${set}
    WHERE id = ? AND user_id = ? AND site = ? AND created_at >= datetime('now', ?)`)
    .bind(...(json === null ? [] : [json]), id, c.user.id, c.site, KEEP).run();
  if (!r.meta?.changes) throw new Bad("not_found", 404);
  return ok(c, { media: json === null ? null : JSON.parse(json) });
}

// K3: başvurulan her varlık bu kullanıcının, bu sitenin, hazır ve konduğu yerin türünde olmalı (D1 tek sorgu; R2'ye gidilmez).
// Kütüphane uçları olmayan sitede ya da bayrak kapalıyken "varlik:" hiç yokmuş gibi host; başkasının / başka sitenin / olmayan /
// yüklenmekte olan / türü uymayan (pdf, foto yerine video ...) id → 400 varlik. Silme taslaklardaki başvuruyu temizlemez:
// çözüm anında (istemci yer tutucu, K5) yeniden denetlenir.
async function varlikRefDenetle(c, refs) {
  if (!siteConf(c.site).routes?.includes("GET /app/varlik") || !(await kutuphaneAcik(c.env, c.user))) throw new Bad("host");
  let sahip;
  try { sahip = await varlikSahipTurler(c.env.DB, c.user.id, c.site, [...refs.keys()]); } catch (e) { if (noTable(e)) throw new Bad("not_ready", 503); throw e; }
  for (const [id, istenen] of refs) {
    const tur = sahip.get(id);
    if (!tur || [...istenen].some(x => !varlikTurUyar(x, tur))) throw new Bad("varlik");
  }
}

// Başkasının ya da başka sitenin taslağı yokmuş gibi 404
async function deleteDraft(c, id) {
  const r = await c.env.DB.prepare("DELETE FROM drafts WHERE id = ? AND user_id = ? AND site = ?").bind(id, c.user.id, c.site).run();
  if (!r.meta?.changes) throw new Bad("not_found", 404);
  return ok(c, {});
}

const puanExportSql = iz => `SELECT proje_id, hedef, CASE WHEN hedef = 'sahne' THEN sahne_i END sahne_i, yildiz, etiketler, not_metin,
  ${iz ? "ip_iz, " : ""}created_at, updated_at FROM aivideo_puan WHERE user_id = ? ORDER BY created_at, proje_id, hedef, sahne_i LIMIT ${EXPORT_MAX}`;
// Dışa aktarma sorguları [ad, sql, bağlar] (sıra = dosyadaki anahtar sırası; users ve voice tek satır). Şifre özeti, token, oturum,
// sağlayıcı hesap kimliği (external_id, scoped_id) ve hata metinleri hiç seçilmez; yalnız aşağıdaki sütunlar.
const exportSorgulari = (uid, site) => [
  ["users", "SELECT created_at, consent_at FROM users WHERE id = ? AND site = ?", [uid, site]],
  ["voice", "SELECT sector, tones, samples, banned, updated_at FROM brand_voice WHERE user_id = ? AND site = ?", [uid, site]],
  ["drafts", `SELECT id, platform, created_at, topic, body, meta FROM drafts WHERE user_id = ? AND site = ?
      AND created_at >= datetime('now', ?) ORDER BY id DESC LIMIT ${EXPORT_MAX}`, [uid, site, KEEP]],
  ["connections", "SELECT platform, handle, status, connected_at, created_at, updated_at FROM social_accounts WHERE user_id = ? ORDER BY platform", [uid]],
  ["posts", `SELECT id, platform, url, type, date, caption, created_at FROM posts WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  ["publish_jobs", `SELECT id, platform, state, body, run_at, created_at, updated_at FROM publish_jobs WHERE user_id = ? AND site = ?
      ORDER BY id LIMIT ${EXPORT_MAX}`, [uid, site]],
  // A9b aylık üretim sayaçları (gen_month; tablo yoksa boş)
  ["usage", "SELECT month, kind, n FROM gen_month WHERE user_id = ? ORDER BY month, kind", [uid]],
  // A14 bağlı blog siteleri (secret_box/token_box/hint hiç seçilmez, hata kodu yok) ve yazıları
  ["cms_sites", `SELECT id, platform, label, base_url, config, state, auto_publish, per_week, days, hour, lang, length, tone, brief,
      topics, next_run_at, created_at, updated_at FROM cms_sites WHERE user_id = ? AND site = ? ORDER BY id`, [uid, site]],
  // byux15: meta (yazının meta açıklaması, göç 0060) kullanıcı içeriği; dışa aktarmada başlığın yanında
  ["cms_posts", `SELECT id, cms_site_id, title, slug, meta, markdown, cover_url, cover_credit, state, mode, remote_url, created_at, updated_at
      FROM cms_posts WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // F11b beğeniler (0040; tablo yoksa boş). kutuphane_idler iç sıralama eşlemesi olduğu için verilmez
  ["aivideo_begeni", `SELECT proje_id, gorsel_dil, imza, tarz, teknikler, kod_idler, sektor, baslik, created_at
      FROM aivideo_begeni WHERE user_id = ? ORDER BY created_at, proje_id LIMIT ${EXPORT_MAX}`, [uid]],
  // F18-8 (0044): Viral / Viral Pro paket bakiyeleri (tablo yoksa boş; ödeme referansı ve tutar kullanıcının kendi satın alması)
  ["aivideo_bakiye", `SELECT id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma FROM aivideo_bakiye
      WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // F18-14 (0049): tek seferlik paket siparişleri (tablo yoksa boş). token_hash, conv_id, fatura_json verilmez
  ["paket_siparis", `SELECT id, paket, tur, adet, tutar, para, durum, iyz_odeme_ref, odenen, created_at FROM paket_siparis
      WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // F13-1 (0041): kullanıcının verdiği puanlar ve notları (iç alanlar yonetim/uygun/surum/kod_id verilmez); F13-2a (0042): ip_iz (IP öneki
  // izi, ham IP saklanmaz; 0042 öncesi sütun yoksa alan verilmez: exportSirali)
  ["aivideo_puan", puanExportSql(true), [uid]],
  // F18-2 (0043): "Posttan videoya" kaynak kopyaları (30 gün; tablo yoksa boş)
  ["aivideo_kaynak", `SELECT id, tur, kaynak_id, platform, topic, body, created_at FROM aivideo_kaynak WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // K1 (0050): Kütüphane dosyalarının üst verisi (dosyaların kendisi değil; her biri GET /app/varlik/:id ile indirilir; tablo yoksa boş)
  ["marka_varlik", `SELECT id, site, tur, mime, boyut, ad, etiket, en, boy, sure, durum, created_at FROM marka_varlik WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // K4 (0051): marka kiti (logo id'leri, renkler JSON, yazı tipleri; tablo yoksa boş)
  ["marka_kit", "SELECT site, logo_id, logo_koyu_id, renkler, font_baslik, font_govde, updated_at FROM marka_kit WHERE user_id = ? ORDER BY site", [uid]],
  // E1a (0052): editör projeleri (json proje belgesi metin olarak; tablo yoksa boş)
  ["editor_proje", `SELECT id, site, ad, json, surum, updated_at, created_at FROM editor_proje WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  // E4 (0053): editör geçmiş sürümleri (proje başına son 10) ve AI kurgu/düzelt geri bildirimleri (tablo yoksa boş)
  ["editor_surum", `SELECT id, proje_id, surum, json, boyut, created_at FROM editor_surum WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
  ["editor_geri", `SELECT id, proje_id, kip, puan, notu, created_at FROM editor_geri WHERE user_id = ? ORDER BY id LIMIT ${EXPORT_MAX}`, [uid]],
];
// Batch bütünüyle düşerse eski sıralı yol (göç eksikliği ya da batch'e özgü sınır: yanıt boyutu/süre): her sorgu tek başına; users dışında tablo yoksa boş, aivideo_puan ip_iz
// sütunu yoksa (0042 öncesi) ip_iz'siz. Öbür eksik sütun hatası yutulmaz (acct → 503 not_ready, eskisi gibi).
async function exportSirali(env, Q) {
  const out = [];
  for (const [ad, sql, a] of Q) {
    if (ad === "users") out.push(await listAll(env, sql, ...a));
    else if (ad === "aivideo_puan") out.push(await listOr(env, sql, ...a).catch(e => { if (/ip_iz/.test(String(e?.message))) return listOr(env, puanExportSql(false), ...a); throw e; }));
    else out.push(await listOr(env, sql, ...a));
  }
  return out;
}
// Kullanıcının verileri tek JSON dosyası olarak (KVKK m.11 / GDPR m.20). hsux2 (HI-12): sorgular tek D1 batch'inde (tek tur);
// dosya içeriği ve anahtar sırası değişmez. Batch başka bir nedenle düşerse (büyük hesapta yanıt boyutu ya da süre sınırı)
// loglanır ve eski sıralı yol denenir; o da düşerse hata eskisi gibi döner.
async function exportData(c) {
  const { env, user, site } = c;
  const Q = exportSorgulari(user.id, site);
  let R;
  try { R = (await env.DB.batch(Q.map(([, sql, a]) => env.DB.prepare(sql).bind(...a)))).map(r => r?.results || []); }
  catch (e) {
    if (!missingSchema(e)) console.log("export batch", String(e?.message || e).slice(0, 80));
    R = await exportSirali(env, Q);
  }
  const o = Object.fromEntries(Q.map(([ad], i) => [ad, R[i]]));
  const u = o.users[0];
  const body = {
    ok: true,
    exported_at: new Date().toISOString(),
    site,
    profile: { ...me(user), created_at: u?.created_at ?? null, consent_at: u?.consent_at ?? null },
    voice: voiceOut(o.voice[0] ?? null),
    drafts: o.drafts.map(draftOut),
    connections: o.connections,
    posts: o.posts,
    publish_jobs: o.publish_jobs,
    usage: o.usage,
    cms_sites: o.cms_sites.map(r => { const { last_error, hint, ...x } = siteOut(r); return x; }),
    cms_posts: o.cms_posts,
    aivideo_begeni: o.aivideo_begeni,
    aivideo_bakiye: o.aivideo_bakiye,
    paket_siparis: o.paket_siparis,
    aivideo_puan: o.aivideo_puan,
    aivideo_kaynak: o.aivideo_kaynak,
    marka_varlik: o.marka_varlik,
    marka_kit: o.marka_kit,
    editor_proje: o.editor_proje,
    editor_surum: o.editor_surum,
    editor_geri: o.editor_geri,
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "content-type": "application/json", "cache-control": "no-store",
      "content-disposition": 'attachment; filename="smc-verilerim.json"',
      ...(c.origin && { "access-control-allow-origin": c.origin, vary: "Origin" }),
    },
  });
}

// Hesabı kalıcı siler: şifre doğrulanır (giriş gibi; yanlışsa 401 invalid, hız sınırı auth_attempts "delete"),
// bağlı hesaplar koparılır (token silinir, destekleyen sağlayıcıda iptal), sonra kullanıcının bütün satırları tek
// batch'te silinir. Yalnız var olan tablolar (eski migration'ı uygulanmamış D1'de sorgu düşmesin). auth_attempts
// kalır (24 saatte cleanup siler; hız sınırının silmeyle sıfırlanmaması için).
async function deleteAccount(c) {
  const { env, site, ip, body, user } = c;
  const password = String(body.password ?? "").slice(0, 200);
  if (!password) throw new Bad("missing");
  if (await attempts(env, "delete", "email", user.email, 15, true) >= 5 || await attempts(env, "delete", "ip", ip, 15, true) >= 20)
    throw new Bad("rate", 429);
  const good = await checkPass(password, user.pass, env);
  await attempt(env, ip, user.email, "delete", good ? 1 : 0);
  if (!good) throw new Bad("invalid", 401);
  // iyzico'da yenilenen abonelik önce iptal edilir (hesap silinip kart çekilmeye devam etmesin); iptal olmazsa silme yok.
  // abonelik satırları silinmez (fatura kaydı; e-Arşiv elle).
  if (!(await abonelikIptalHesap(env, user.id))) throw new Bad("abonelik_iptal_edilemedi", 409);
  await purgeUser(env, site, user);
  return ok(c, {});
}

// Kullanıcının bütün satırlarını siler (deleteAccount ve yönetimden silme smcAdminDelete): önce bağlı hesaplar koparılır.
// user: {id, email}; site kullanıcının sitesi.
async function purgeUser(env, site, user) {
  for (const { platform: p } of await listOr(env, "SELECT DISTINCT platform FROM social_accounts WHERE user_id = ?", user.id))
    if (OAUTH.includes(p)) await disconnectOAuth(env, user.id, p);

  const have = new Set((await listAll(env, "SELECT name FROM sqlite_master WHERE type = 'table'")).map(r => r.name));
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const id = user.id, steps = [];
  const add = (tables, ...stmts) => { if (tables.every(t => have.has(t))) steps.push(...stmts); };
  add(["post_snaps", "posts"], q("DELETE FROM post_snaps WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)", id));
  add(["posts"], q("DELETE FROM posts WHERE user_id = ?", id));
  add(["metric_snapshots", "social_accounts"], q("DELETE FROM metric_snapshots WHERE account_id IN (SELECT id FROM social_accounts WHERE user_id = ?)", id));
  add(["link_snapshots", "social_accounts"],
    q("UPDATE link_snapshots SET account_id = NULL WHERE account_id IN (SELECT id FROM social_accounts WHERE user_id = ?)", id));
  add(["link_snapshots", "applications", "campaigns"], q(`DELETE FROM link_snapshots WHERE application_id IN (SELECT id FROM applications WHERE user_id = ?
    OR campaign_id IN (SELECT id FROM campaigns WHERE owner_id = ?))`, id, id));
  add(["publish_events", "publish_jobs"], q("DELETE FROM publish_events WHERE job_id IN (SELECT id FROM publish_jobs WHERE user_id = ?)", id));
  add(["publish_jobs"], q("DELETE FROM publish_jobs WHERE user_id = ?", id), q("UPDATE publish_jobs SET approved_by = NULL WHERE approved_by = ?", id));
  add(["oauth_tokens"], q("DELETE FROM oauth_tokens WHERE user_id = ?", id));
  add(["oauth_states"], q("DELETE FROM oauth_states WHERE user_id = ?", id));
  add(["social_accounts"], q("DELETE FROM social_accounts WHERE user_id = ?", id));
  add(["applications", "campaigns"],
    q("DELETE FROM applications WHERE user_id = ? OR campaign_id IN (SELECT id FROM campaigns WHERE owner_id = ?)", id, id));
  add(["campaigns"], q("DELETE FROM campaigns WHERE owner_id = ?", id));
  add(["user_perms"], q("DELETE FROM user_perms WHERE user_id = ?", id));
  // Yönetici denetim satırları (user_id = işlemi yapan yönetici) hesap silinse de kalır: form kaydı silme ('submission_delete:<id>',
  // KVKK silme talebinin kanıtı), hesap silme ('user_delete:<id>'), IP yasağı ('ip_ban:<ip>' / 'ip_unban:<ip>'), hesap kapatma/açma
  // ('user_disable:<id>' / 'user_enable:<id>'), şifre yenileme e-postası ('reset_send:<id>'). Öbür perm_log satırları (yetki, plan,
  // ek ses) silinir.
  add(["perm_log"], q(`DELETE FROM perm_log WHERE user_id = ? AND substr(perm, 1, 18) <> 'submission_delete:'
    AND substr(perm, 1, 12) <> 'user_delete:' AND substr(perm, 1, 7) <> 'ip_ban:' AND substr(perm, 1, 9) <> 'ip_unban:'
    AND substr(perm, 1, 13) <> 'user_disable:' AND substr(perm, 1, 12) <> 'user_enable:' AND substr(perm, 1, 11) <> 'reset_send:'`, id));
  add(["post_edits"], q("DELETE FROM post_edits WHERE user_id = ?", id));
  add(["brand_voice"], q("DELETE FROM brand_voice WHERE user_id = ?", id));
  add(["drafts"], q("DELETE FROM drafts WHERE user_id = ?", id));
  add(["gen_month"], q("DELETE FROM gen_month WHERE user_id = ?", id));
  // 27.11 seslendirme hakları (gen_usage, kalıcı satırlar: aylık "ses:YYYY-MM" ve ek bakiye "ses_ek"; günlük sayaçlar 2 günde silinir).
  // Aynı ay satırında kullanıcı/ay karakter ("c:u:<id>", kind sc) ve harcanan ek ("e:u:<id>", kind sx) de durur.
  add(["gen_usage"], q("DELETE FROM gen_usage WHERE key = ? AND (day IN ('ses_ek', 'lb_ek', 'vg_ek') OR day GLOB 'ses:*')", "u:" + id));  // 23.12 + ek hak bakiyeleri (hak-ek.js)
  add(["gen_usage"], q("DELETE FROM gen_usage WHERE key IN (?, ?) AND day GLOB 'ses:*'", "c:u:" + id, "e:u:" + id));
  // F18-8 (0044): Viral / Viral Pro aylık dahil hak sayaçları ("viral:YYYY-MM", key u:<id> ve p:u:<id>) ve paket bakiyeleri
  add(["gen_usage"], q("DELETE FROM gen_usage WHERE key IN (?, ?) AND day GLOB 'viral:*'", "u:" + id, "p:u:" + id));
  add(["aivideo_bakiye"], q("DELETE FROM aivideo_bakiye WHERE user_id = ?", id));
  // F18-14 (0049): paket_siparis silinmez (abonelik ile aynı gerekçe: ödeme/fatura kaydı, e-Arşiv ve iade takibi elle)
  // Faz 13 Rakip Radarı (0029): içerik ve durum firma üzerinden, elle kayıtlar ve firmalar user_id ile
  add(["radar_blog", "radar_firma"], q("DELETE FROM radar_blog WHERE firma_id IN (SELECT id FROM radar_firma WHERE user_id = ?)", id));
  add(["radar_durum", "radar_firma"], q("DELETE FROM radar_durum WHERE firma_id IN (SELECT id FROM radar_firma WHERE user_id = ?)", id));
  add(["radar_kayit"], q("DELETE FROM radar_kayit WHERE user_id = ?", id));
  add(["radar_firma"], q("DELETE FROM radar_firma WHERE user_id = ?", id));
  add(["radar_takip"], q("DELETE FROM radar_takip WHERE user_id = ?", id));
  add(["cms_posts"], q("DELETE FROM cms_posts WHERE user_id = ?", id));
  add(["cms_sites"], q("DELETE FROM cms_sites WHERE user_id = ?", id));
  // F3 AI Video (0037): plan önbelleği ve proje revize sayacı
  add(["aivideo_sonuc"], q("DELETE FROM aivideo_sonuc WHERE user_id = ?", id));
  add(["aivideo_proje"], q("DELETE FROM aivideo_proje WHERE user_id = ?", id));
  // vpux22 (Y1) Viral Pro (0046–0048): bağımlılar (sahne kodu, adım sonucu) işler silinmeden önce iş üzerinden; geri bildirim, iade
  // kaydı (kullanici NOT NULL: NULL'lamak yerine silinir) ve harcama rezervi kullanıcı üzerinden; en son işler. llm_usage avpro
  // satırları aşağıda öbür özellikler gibi user 0'a toplanır.
  add(["aivideo_pro_sahne", "aivideo_pro_is"], q("DELETE FROM aivideo_pro_sahne WHERE is_id IN (SELECT is_id FROM aivideo_pro_is WHERE kullanici = ?)", id));
  add(["aivideo_pro_adim", "aivideo_pro_is"], q("DELETE FROM aivideo_pro_adim WHERE is_id IN (SELECT is_id FROM aivideo_pro_is WHERE kullanici = ?)", id));
  add(["aivideo_pro_geri"], q("DELETE FROM aivideo_pro_geri WHERE kullanici = ?", id));
  add(["aivideo_pro_iade"], q("DELETE FROM aivideo_pro_iade WHERE kullanici = ?", id));
  add(["aivideo_pro_rezerv"], q("DELETE FROM aivideo_pro_rezerv WHERE user_id = ?", id));
  add(["aivideo_pro_is"], q("DELETE FROM aivideo_pro_is WHERE kullanici = ?", id));
  // F11 yaratıcı kip (0039): kullanıcının satırları silinir; kütüphaneye geçmiş (müşteri metni taşımayan) kod kalır, kaynağı koparılır
  add(["aivideo_yaratici"], q("DELETE FROM aivideo_yaratici WHERE user_id = ?", id));
  // F13-2a (0042): bu hesabın kodlarından çıkan örnekler ve kod özetleri (sahne_kod silinmeden önce), örnekli üretim izi; karar veren kopar
  add(["aivideo_puan_ornek", "aivideo_sahne_kod"], q("DELETE FROM aivideo_puan_ornek WHERE kod_id IN (SELECT id FROM aivideo_sahne_kod WHERE user_id = ?)", id));
  add(["aivideo_puan_ozet", "aivideo_sahne_kod"], q(`DELETE FROM aivideo_puan_ozet WHERE tur = 'kod'
    AND deger IN (SELECT CAST(id AS TEXT) FROM aivideo_sahne_kod WHERE user_id = ?)`, id));
  add(["aivideo_ornek_iz"], q("DELETE FROM aivideo_ornek_iz WHERE user_id = ?", id));
  add(["aivideo_kural_aday"], q("UPDATE aivideo_kural_aday SET karar_user = NULL WHERE karar_user = ?", id));
  add(["aivideo_sahne_kod"], q("DELETE FROM aivideo_sahne_kod WHERE user_id = ?", id));
  add(["aivideo_kutuphane_kullanim"], q("DELETE FROM aivideo_kutuphane_kullanim WHERE user_id = ?", id));
  add(["aivideo_kutuphane"], q("UPDATE aivideo_kutuphane SET kaynak_user_id = NULL, kaynak_kod_id = NULL WHERE kaynak_user_id = ?", id));
  // F11b (0040): görsel dil/imza, türev işleri, beğeniler ve kişiye bağlı beğeni izi silinir (kütüphane sıralaması bu hesabın beğenisini kaybeder)
  add(["aivideo_gorsel"], q("DELETE FROM aivideo_gorsel WHERE user_id = ?", id));
  add(["aivideo_turev"], q("DELETE FROM aivideo_turev WHERE user_id = ?", id));
  add(["aivideo_begeni"], q("DELETE FROM aivideo_begeni WHERE user_id = ?", id));
  add(["aivideo_kutuphane_begenen"], q("DELETE FROM aivideo_kutuphane_begenen WHERE user_id = ?", id));
  // F13-1 (0041): puanlar ve notları silinir (yönetim özeti bu hesabın puanını kaybeder)
  add(["aivideo_puan"], q("DELETE FROM aivideo_puan WHERE user_id = ?", id));
  // F18-2 (0043): "Posttan videoya" kaynak kopyaları
  add(["aivideo_kaynak"], q("DELETE FROM aivideo_kaynak WHERE user_id = ?", id));
  // K1 (0050): Kütüphane satırları (R2 nesneleri aşağıda D1 silinmeden ÖNCE silinir)
  add(["marka_varlik"], q("DELETE FROM marka_varlik WHERE user_id = ?", id));
  // K4 (0051): marka kiti
  add(["marka_kit"], q("DELETE FROM marka_kit WHERE user_id = ?", id));
  // E1a (0052): editör projeleri
  // E4 (0053): editör geçmişi ve geri bildirimleri (proje satırlarından önce)
  add(["editor_surum"], q("DELETE FROM editor_surum WHERE user_id = ?", id));
  add(["editor_geri"], q("DELETE FROM editor_geri WHERE user_id = ?", id));
  add(["editor_proje"], q("DELETE FROM editor_proje WHERE user_id = ?", id));
  // F1 LLM token ölçümü (0036): maliyet toplamı bozulmasın diye satırlar silinmez, anonim user_id 0'a toplanarak taşınır
  if (id !== 0) add(["llm_usage"], q(`INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)
    SELECT day, 0, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms FROM llm_usage WHERE user_id = ?
    ON CONFLICT (day, user_id, site, feature, model) DO UPDATE SET n = n + excluded.n, n_fail = n_fail + excluded.n_fail,
    tok_in = tok_in + excluded.tok_in, tok_out = tok_out + excluded.tok_out, cache_read = cache_read + excluded.cache_read,
    cache_w5m = cache_w5m + excluded.cache_w5m, cache_w1h = cache_w1h + excluded.cache_w1h, ms = ms + excluded.ms`, id),
  q("DELETE FROM llm_usage WHERE user_id = ?", id));
  // Yeni üye bildirimi (register: site + '/kayit' + fields içinde ["E-posta", email])
  steps.push(q("DELETE FROM submissions WHERE site = ? AND page = '/kayit' AND instr(fields, ?) > 0", site, JSON.stringify(["E-posta", user.email])));
  add(["email_verifications"], q("DELETE FROM email_verifications WHERE user_id = ?", id));
  add(["mail_log"], q("DELETE FROM mail_log WHERE user_id = ?", id));
  steps.push(q("DELETE FROM password_resets WHERE user_id = ?", id), q("DELETE FROM sessions WHERE user_id = ?", id));
  steps.push(q("DELETE FROM users WHERE id = ? AND site = ?", id, site));
  // K1 KVKK: Kütüphane nesneleri (dosya + küçük resim) D1 satırları silinmeden önce R2'den toplu silinir (çağrı başı ≤1000 anahtar;
  // 250 dosya + 250 küçük resim tavanı tek çağrıya sığar). R2 silme hata atarsa D1 silinmez, hesap silme tekrar denenebilir.
  // Satırlar silindikten sonra aynı anahtarlar (+ .k) bir kez daha silinir: arada biten eşzamanlı PUT'un nesnesi yetim kalmasın
  // (batch'ten sonra biten PUT'u varlik.js koşullu UPDATE'i yakalar ve kendi nesnesini siler). İkinci tur en iyi çaba.
  let rest = [];
  if (have.has("marka_varlik") && env.VARLIK) {
    const rows = await listOr(env, "SELECT anahtar, kucuk FROM marka_varlik WHERE user_id = ?", id);
    const keys = rows.flatMap(r => [r.anahtar, r.kucuk]).filter(Boolean);
    for (let i = 0; i < keys.length; i += 1000) await depoSil(env, keys.slice(i, i + 1000));
    rest = rows.flatMap(r => [r.anahtar, `${r.anahtar}.k`]);
  }
  // K6 KVKK: yayın kuyruğunun geçici kopyaları (MEDYA KV, ≤7 gün; Kütüphane'den "Yayına gönder" ya da /publish/media yüklemesi).
  // Anahtarlar işler silinmeden önce bu hesabın işlerinden (media_url + platform_opts.items) toplanır, batch'ten sonra silinir.
  // Başka hesabın herkese açık adresini kendi işine koymuş olabilir: yalnız meta.user bu hesap olan nesne silinir. En iyi çaba,
  // son 8 günde güncellenen işlerden en çok PURGE_MEDYA_MAX anahtar (süresi dolmuş anahtar boş döner).
  const medya = have.has("publish_jobs") && env.MEDYA ? await purgeMedyaKeys(env, id) : [];
  // vpux36 (D4): Viral Pro eleştiri kuyruğunun geçici temas sayfaları (R2 gecici/avpro/<is>/<tur>.png, ≤ 1 sa; cron temizliği siler).
  // Nesne yalnız /pro/sayfa'nın yazdığı işte olur ve o uç temas'ı da yazar (en sık 30 sn'de bir): son 3 saatte teması olan işlerin
  // anahtarları (iş başı PRO_TUR_UST) işler silinmeden önce toplanır, R2 silme en iyi çaba (düşerse cron ≤ 1 sa'te siler). 0059 öncesi sessiz.
  if (have.has("aivideo_pro_is") && env.VARLIK) {
    try {
      const isler = await listOr(env, "SELECT is_id FROM aivideo_pro_is WHERE kullanici = ? AND temas > ?", id, Date.now() - 3 * 3600 * 1000);
      await geciciSil(env, isler.flatMap(r => geciciAnahtarlar(r.is_id)));
    } catch (e) { console.log("purge avpro gecici", String(e?.message || "").slice(0, 80)); }
  }
  await env.DB.batch(steps);
  try {
    for (let i = 0; i < rest.length; i += 1000) await depoSil(env, rest.slice(i, i + 1000));
  } catch (e) { console.log("purge varlik", String(e?.message || "").slice(0, 80)); }
  for (const key of medya) {
    try {
      const r = await env.MEDYA.getWithMetadata(key, { type: "stream" });
      try { r?.value?.cancel?.().catch(() => {}); } catch { /* akış yok */ }
      if (r?.value && Number(r.metadata?.user) === Number(id)) await env.MEDYA.delete(key);
    } catch (e) { console.log("purge medya", String(e?.message || "").slice(0, 80)); }
  }
}
// Yayın kopyaları (MEDYA KV, MEDIA_TTL 7 gün) hesap silinince beklemeden kaldırılır. Kopya, işi son güncellemeden önce
// yazıldığı için updated_at'i 8 günden eski işlerin kopyaları zaten süresi dolup silinmiştir; yalnız yakın işlere bakılır.
// Üst sınır ücretsiz plan KV işlem bütçesi için (anahtar başına okuma + silme); kalan kopyalar TTL ile kendiliğinden düşer.
const PURGE_MEDYA_MAX = 40;
async function purgeMedyaKeys(env, id) {
  const rows = await listOr(env, `SELECT media_url, platform_opts FROM publish_jobs WHERE user_id = ?
    AND updated_at >= datetime('now', '-8 days') ORDER BY id DESC LIMIT 200`, id)
    .catch(() => []);
  const keys = new Set();
  for (const r of rows) {
    let items = [];
    try { const o = r.platform_opts ? JSON.parse(r.platform_opts) : null; if (Array.isArray(o?.items)) items = o.items; } catch { /* bozuk JSON */ }
    for (const u of [r.media_url, ...items]) {
      const k = typeof u === "string" ? selfMediaKey(env, u) : null;
      if (k) keys.add(k);
      if (keys.size >= PURGE_MEDYA_MAX) return [...keys];
    }
  }
  return [...keys];
}

// SMC "AI ile üretildi" etiketi tercihi (users.profile.ai_etiket; yeni sütun yok): "ac" | "kapali"; yoksa sorulmadı (yayın kartı
// ilk AI paylaşımında bir kez sorar). Gönderilmezse eski değer kalır (profil bütün olarak değişse de silinmez); başka değer 400.
const AI_ETIKET = ["ac", "kapali"];
function aiEtiket(body, p, old) {
  const v = body.ai_etiket !== undefined ? body.ai_etiket : p.ai_etiket;
  if (v === undefined) return AI_ETIKET.includes(old.ai_etiket) ? old.ai_etiket : undefined;
  if (!AI_ETIKET.includes(v)) throw new Bad("ai_etiket");
  return v;
}
const profilOku = u => { try { const o = JSON.parse(u.profile || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } };

async function updateProfile(c) {
  const { env, user, body } = c;
  const p = body.profile && typeof body.profile === "object" ? body.profile : {};
  const smc = c.site === SMC_APP;
  const old = smc ? profilOku(user) : {};
  const ai = smc ? aiEtiket(body, p, old) : undefined;
  // Yalnız {ai_etiket} gönderen kısmi istek (yayın kartı sorusu, Ayarlar): ada ve öbür profil alanlarına dokunmaz
  if (smc && body.ai_etiket !== undefined && body.profile === undefined && body.name === undefined && body.email === undefined) {
    const u = await env.DB.prepare("UPDATE users SET profile = ? WHERE id = ? RETURNING *").bind(JSON.stringify({ ...old, ai_etiket: ai }), user.id).first();
    return ok(c, { user: { ...me(u), ...(await pendingOut(c, u)) } });
  }
  const profile = {
    bio: text(p.bio, 500), city: text(p.city, 100), website: link(p.website),
    // Nişler üç rolde de saklanır (en çok 5); marka/ajans için eşleşme dayanağı ve "Profilini tamamla" kontrolü
    niches: tags(p.niches),
    ...(user.role !== "influencer" && { company: text(p.company, 100), industry: text(p.industry, 60) }),
    ...(user.role === "agency" && agencyClients(p)),
    ...(user.role === "influencer" && {
      platforms: (Array.isArray(p.platforms) ? p.platforms : []).slice(0, PLATFORMS.length)
        .filter(x => PLATFORMS.includes(x?.platform))
        .map(x => ({ platform: x.platform, handle: text(x.handle, 60), followers: int(x.followers, 0, 1e9) })),
      listed: p.listed === true,
    }),
    ...(ai && { ai_etiket: ai }),
  };
  const name = body.name === undefined ? user.name : text(body.name, 100);
  if (!name) throw new Bad("name");
  // E-posta değişikliği yalnız app.socialmediacorner.co'da (öbür sitelerde body.email eskisi gibi yok sayılır): adres hemen
  // değişmez, yeni adrese doğrulama bağlantısı gider (POST /auth/verify değiştirir); yanıtta pending_email. Şifre ister.
  const newEmail = c.site === SMC_APP && body.email !== undefined ? String(body.email ?? "").trim().toLowerCase() : null;
  const change = newEmail !== null && newEmail !== user.email;
  if (change) await emailChangeCheck(c, newEmail);
  const u = await env.DB.prepare("UPDATE users SET name = ?, profile = ? WHERE id = ? RETURNING *").bind(name, JSON.stringify(profile), user.id).first();
  if (change) {
    const job = verifyIssue(c, u, newEmail, ["tr", "en"].includes(body.lang) ? body.lang : u.lang).catch(e => console.error("verify mail", noEmail(e?.message || e)));
    await (c.ctx?.waitUntil ? c.ctx.waitUntil(job) : job);
    return ok(c, { user: { ...me(u), pending_email: newEmail } });
  }
  return ok(c, { user: { ...me(u), ...(await pendingOut(c, u)) } });
}

// E-posta değişikliği denetimleri (sırayla): biçim, şifre (deleteAccount gibi 15 dk'da 5 yanlış e-posta / 20 IP), sitede başka
// hesabın adresi değil, doğrulama göçü uygulanmış, SMTP hazır, doğrulama e-postası sınırı (verifySlot). Geçemeyen istekte hiçbir şey yazılmaz
// (sınır sayacı dışında).
async function emailChangeCheck(c, email) {
  const { env, ip, body, user } = c;
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new Bad("email");
  const password = String(body.password ?? "").slice(0, 200);
  if (!password) throw new Bad("missing");
  if (await attempts(env, "email_change", "email", user.email, 15, true) >= 5 || await attempts(env, "email_change", "ip", ip, 15, true) >= 20)
    throw new Bad("rate", 429);
  const good = await checkPass(password, user.pass, env);
  await attempt(env, ip, user.email, "email_change", good ? 1 : 0);
  if (!good) throw new Bad("invalid", 401);
  if (await env.DB.prepare("SELECT 1 FROM users WHERE site = ? AND email = ? AND id != ?").bind(c.site, email, user.id).first())
    throw new Bad("email_taken", 409);
  try { await env.DB.prepare("SELECT 1 FROM email_verifications LIMIT 1").first(); }
  catch (e) { if (missingSchema(e)) throw new Bad("not_ready", 503); throw e; }
  if (!smtpReady(env)) throw new Bad("mail", 503);
  if (!(await verifySlot(env, ip, user))) throw new Bad("rate", 429);
}

// Ajans müşteri adları: en çok 20, her biri kırpılmış (≤80), büyük-küçük harf farkı gözetmeden tekil (ilk yazım kalır;
// i/ı/I/İ aynı sayılır: "Nike" ile "NIKE" tek ad). Ad varsa clients = ad sayısı. client_names dizi değilse eski sayı girişi
// (clients 0..10000) aynen saklanır. Dizide geçerli ad yoksa ve clients > 0 ise de eski giriş sayılır: panel adı olmayan
// ajansta client_names: [] ile eski sayıyı gönderir; client_names anahtarı yazılmaz ki panel sonraki kayıtta da sayıyı göndersin.
// Yalnız sahibinin profil yanıtında (me) döner; kampanya/başvuru/eşleşme yanıtları ajans profilini taşımaz.
function agencyClients(p) {
  const legacy = int(p.clients, 0, 10000);
  if (!Array.isArray(p.client_names)) return { clients: legacy };
  const seen = new Set(), names = [];
  for (const x of p.client_names) {
    const s = text(x, 80), k = s.toLocaleLowerCase("tr").replace(/ı/g, "i");
    if (!s || seen.has(k)) continue;
    seen.add(k);
    names.push(s);
    if (names.length === 20) break;
  }
  if (!names.length && legacy > 0) return { clients: legacy };
  return { client_names: names, clients: names.length };
}

// Sosyal hesap bağlama (resmi OAuth, oauth modülü): influencer, marka ve ajans. Rolün bağlayabildiği platformlar
// CONNECTABLE'da (üç rolde de instagram, tiktok, youtube, linkedin), yanıtta "connectable". Secret yoksa "yapılandırılmadı".
// METRICS_ENABLED kapalıyken bağlanılamaz (disabled); bağı koparmak her zaman açık. Kapalıyken liste yalnız
// bağlı ve hatalı satırları döner ({disabled: true, connectable, connections}), panel bunlara "Kes" çizebilsin.
async function connections(c) {
  need(ROLES.includes(c.user.role));
  const list = await listConnections(c.env, c.user.id, c.user.role, c.site);
  const connectable = CONNECTABLE[c.user.role];
  if (!metricsEnabled(c.env)) return ok(c, { disabled: true, connectable, connections: list.filter(x => x.status === "connected" || x.status === "error") });
  return ok(c, { connectable, connections: list });
}

async function connect(c) {
  need(ROLES.includes(c.user.role));
  need(metricsEnabled(c.env), "disabled", 409);
  const p = c.body.platform;
  need(PLATFORMS.includes(p), "platform", 400);
  need(CONNECTABLE[c.user.role].includes(p), "no_api", 400);
  need(oauthReady(c.env, p), "not_configured", 409);
  // izin (isteğe bağlı): ["yayin"|"dm"]; verilmezse eski davranış (oauth.js startOAuth)
  const izin = c.body.izin;
  need(izin === undefined || (Array.isArray(izin) && izin.length <= IZINLER.length && izin.every(x => IZINLER.includes(x))), "izin", 400);
  return ok(c, { url: await startOAuth(c.env, c.user.id, p, c, izin) });
}

// Panel sağlayıcıdan dönünce #ticket=<bilet>'i buraya Bearer ile gönderir; bağlama burada yapılır.
async function finish(c) {
  need(ROLES.includes(c.user.role));
  need(metricsEnabled(c.env), "disabled", 409);
  try {
    return ok(c, { connection: await finishOAuth(c.env, c.user.id, c.body.ticket, fetch, c.user.role) });
  } catch (e) {
    if (e instanceof OAuthFail) throw new Bad(e.code, e.status);
    throw e;
  }
}

// Rol değişmiş olsa da bağ koparılabilsin: OAuth platformlarının hepsi her rolde kabul edilir.
async function disconnect(c) {
  need(ROLES.includes(c.user.role));
  const p = c.body.platform;
  need(OAUTH.includes(p), "platform", 400);
  await disconnectOAuth(c.env, c.user.id, p);
  return ok(c, {});
}

// null ya da boş: bütçe alanı temizlenir (int(null) 0 döndürürdü)
const money = v => (v == null || v === "" ? null : int(v, 0, 1e9));

function campaignData(b, old = {}) {
  const pick = (k, f) => (b[k] === undefined ? old[k] : f(b[k]));
  const d = {
    title: pick("title", v => text(v, 120)),
    brief: pick("brief", v => text(v, 3000)),
    niches: pick("niches", tags) || [],
    platforms: pick("platforms", v => (Array.isArray(v) ? [...new Set(v.filter(x => PLATFORMS.includes(x)))] : [])) || [],
    budget_min: pick("budget_min", money),
    budget_max: pick("budget_max", money),
    currency: pick("currency", v => (CURRENCIES.includes(v) ? v : "TRY")) || "TRY",
    deadline: pick("deadline", v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)),
  };
  if (!d.title) throw new Bad("title");
  if (d.budget_min != null && d.budget_max != null && d.budget_min > d.budget_max) throw new Bad("budget");
  return d;
}

const campaignOut = r => ({ id: r.id, created_at: r.created_at, status: r.status, owner: r.owner_name, ...JSON.parse(r.data) });

// Uyum skoru (0-100): kampanyanın konu etiketleri %60, platformları %40
function match(camp, profile) {
  const niches = (profile.niches || []).map(s => s.toLowerCase()), plats = (profile.platforms || []).map(p => p.platform);
  const share = (want, have) => (want.length ? want.filter(x => have.includes(x.toLowerCase())).length / want.length : 1);
  return Math.round(60 * share(camp.niches, niches) + 40 * share(camp.platforms, plats));
}

async function createCampaign(c) {
  const { env, user, body } = c;
  need(isOwnerRole(user));
  const { n } = await env.DB.prepare("SELECT count(*) n FROM campaigns WHERE owner_id = ?").bind(user.id).first();
  if (n >= MAX_CAMPAIGNS) throw new Bad("limit", 429);
  const r = await env.DB.prepare("INSERT INTO campaigns (owner_id, data) VALUES (?, ?) RETURNING *").bind(user.id, JSON.stringify(campaignData(body))).first();
  return ok(c, { campaign: campaignOut({ ...r, owner_name: user.name }) });
}

async function updateCampaign(c, id) {
  const { env, user, body } = c;
  const r = await env.DB.prepare("SELECT * FROM campaigns WHERE id = ? AND owner_id = ?").bind(id, user.id).first();
  need(r, "not_found", 404);
  const status = body.status === undefined ? r.status : body.status;
  if (!["open", "closed"].includes(status)) throw new Bad("status");
  const u = await env.DB.prepare("UPDATE campaigns SET status = ?, data = ? WHERE id = ? RETURNING *")
    .bind(status, JSON.stringify(campaignData(body, JSON.parse(r.data))), id).first();
  return ok(c, { campaign: campaignOut({ ...u, owner_name: user.name }) });
}

async function listCampaigns(c) {
  const { env, user, site } = c;
  if (isOwnerRole(user)) {
    // Aşama çubuğu: 1 Davet = invited, 2 Başvuru = pending, 3 Üretim = active (accepted + revision),
    // 4 İnceleme = submitted, 5 Onaylandı = approved; rejected ve declined çubuk dışı. applications = bütün satırlar.
    const { results } = await env.DB.prepare(
      `SELECT c.*, count(a.id) applications,
        count(CASE WHEN a.status = 'invited' THEN 1 END) invited,
        count(CASE WHEN a.status = 'pending' THEN 1 END) pending,
        count(CASE WHEN a.status = 'accepted' THEN 1 END) accepted,
        count(CASE WHEN a.status = 'revision' THEN 1 END) revision,
        count(CASE WHEN a.status = 'submitted' THEN 1 END) submitted,
        count(CASE WHEN a.status = 'approved' THEN 1 END) approved,
        count(CASE WHEN a.status = 'rejected' THEN 1 END) rejected,
        count(CASE WHEN a.status = 'declined' THEN 1 END) declined
       FROM campaigns c LEFT JOIN applications a ON a.campaign_id = c.id
       WHERE c.owner_id = ? GROUP BY c.id ORDER BY c.id DESC`,
    ).bind(user.id).all();
    return ok(c, { campaigns: results.map(r => ({
      ...campaignOut({ ...r, owner_name: user.name }),
      applications: r.applications, invited: r.invited, pending: r.pending, active: r.accepted + r.revision,
      submitted: r.submitted, approved: r.approved, rejected: r.rejected, declined: r.declined,
    })) });
  }
  const profile = JSON.parse(user.profile || "{}");
  const { results } = await env.DB.prepare(
    `SELECT c.*, u.name owner_name, a.status my_status FROM campaigns c JOIN users u ON u.id = c.owner_id
     LEFT JOIN applications a ON a.campaign_id = c.id AND a.user_id = ?
     WHERE c.status = 'open' AND u.site = ? ORDER BY c.id DESC LIMIT 200`,
  ).bind(user.id, site).all();
  const campaigns = results.map(r => { const k = campaignOut(r); return { ...k, match: match(k, profile), my_status: r.my_status || null }; })
    .sort((a, b) => b.match - a.match || b.id - a.id);
  return ok(c, { campaigns });
}

async function getCampaign(c, id) {
  const { env, user, site } = c;
  const r = await env.DB.prepare("SELECT c.*, u.name owner_name FROM campaigns c JOIN users u ON u.id = c.owner_id WHERE c.id = ? AND u.site = ?").bind(id, site).first();
  need(r, "not_found", 404);
  const campaign = campaignOut(r);
  if (r.owner_id === user.id) {
    const { results } = await env.DB.prepare(
      "SELECT a.*, u.name, u.profile FROM applications a JOIN users u ON u.id = a.user_id WHERE a.campaign_id = ? ORDER BY a.id DESC",
    ).bind(id).all();
    return ok(c, { campaign, applications: results.map(a => ({ ...appOut(a), influencer: creator(a.user_id, a.name, a.profile, campaign) })) });
  }
  const mine = user.role === "influencer" && await myApp(env, id, user.id);
  need(user.role === "influencer" && (r.status === "open" || mine), "not_found", 404);
  return ok(c, { campaign: { ...campaign, match: match(campaign, JSON.parse(user.profile || "{}")) }, application: mine ? appOut(mine) : null });
}

const myApp = (env, campaignId, userId) => env.DB.prepare("SELECT * FROM applications WHERE campaign_id = ? AND user_id = ?").bind(campaignId, userId).first();
const appOut = a => ({ id: a.id, campaign_id: a.campaign_id, status: a.status, message: a.message, content_url: a.content_url, revision_note: a.revision_note || null, created_at: a.created_at, updated_at: a.updated_at });

// Influencer'ın markalara görünen kısmı (e-posta yok)
function creator(id, name, profileJson, camp) {
  const p = JSON.parse(profileJson || "{}");
  return { id, name, bio: p.bio || "", city: p.city || "", niches: p.niches || [], platforms: p.platforms || [], ...(camp && { match: match(camp, p) }) };
}

async function apply(c, id) {
  const { env, user, site, body } = c;
  need(user.role === "influencer");
  const camp = await env.DB.prepare("SELECT c.id FROM campaigns c JOIN users u ON u.id = c.owner_id WHERE c.id = ? AND c.status = 'open' AND u.site = ?").bind(id, site).first();
  need(camp, "not_found", 404);
  const { n } = await env.DB.prepare("SELECT count(*) n FROM applications WHERE user_id = ? AND created_at > datetime('now', '-1 day')").bind(user.id).first();
  if (n >= DAILY_APPLY) throw new Bad("limit", 429);
  const a = await env.DB.prepare(
    "INSERT INTO applications (campaign_id, user_id, status, message) VALUES (?, ?, 'pending', ?) ON CONFLICT DO NOTHING RETURNING *",
  ).bind(id, user.id, text(body.message, 1000)).first();
  if (!a) throw new Bad("exists", 409);
  return ok(c, { application: appOut(a) });
}

async function invite(c, id) {
  const { env, user, site, body } = c;
  const camp = await env.DB.prepare("SELECT id FROM campaigns WHERE id = ? AND owner_id = ? AND status = 'open'").bind(id, user.id).first();
  need(camp, "not_found", 404);
  const inf = await env.DB.prepare("SELECT id, profile FROM users WHERE id = ? AND site = ? AND role = 'influencer'").bind(int(body.user_id, 1, 1e12) ?? 0, site).first();
  need(inf && JSON.parse(inf.profile || "{}").listed === true, "not_found", 404);
  const a = await env.DB.prepare(
    "INSERT INTO applications (campaign_id, user_id, status, message) VALUES (?, ?, 'invited', ?) ON CONFLICT DO NOTHING RETURNING *",
  ).bind(id, inf.id, text(body.message, 1000)).first();
  if (!a) throw new Bad("exists", 409);
  return ok(c, { application: appOut(a) });
}

async function myApplications(c) {
  const { env, user } = c;
  need(user.role === "influencer");
  const { results } = await env.DB.prepare(
    "SELECT a.*, c.data, u.name owner_name FROM applications a JOIN campaigns c ON c.id = a.campaign_id JOIN users u ON u.id = c.owner_id WHERE a.user_id = ? ORDER BY a.updated_at DESC",
  ).bind(user.id).all();
  return ok(c, { applications: results.map(a => ({ ...appOut(a), campaign: { id: a.campaign_id, owner: a.owner_name, title: JSON.parse(a.data).title } })) });
}

// Durum akışı. Marka/ajans: pending → accepted | rejected, submitted → approved | revision.
// Influencer: invited → accepted | declined, accepted | revision → submitted (içerik linkiyle).
// revision isteğinde isteğe bağlı "note" (≤500) revision_note olarak saklanır; sonraki gönderimde kalır, influencer görür.
const OWNER_MOVES = { pending: ["accepted", "rejected"], submitted: ["approved", "revision"] };
const CREATOR_MOVES = { invited: ["accepted", "declined"], accepted: ["submitted"], revision: ["submitted"] };

async function updateApplication(c, id) {
  const { env, user, body } = c;
  const a = await env.DB.prepare("SELECT a.*, c.owner_id FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE a.id = ?").bind(id).first();
  need(a && (a.owner_id === user.id || a.user_id === user.id), "not_found", 404);
  const moves = (a.owner_id === user.id ? OWNER_MOVES : CREATOR_MOVES)[a.status] || [];
  need(moves.includes(body.status), "status", 400);
  let url = a.content_url;
  if (body.status === "submitted") {
    url = link(body.content_url);
    if (!url) throw new Bad("content_url");
  }
  const u = await env.DB.prepare("UPDATE applications SET status = ?, content_url = ?, updated_at = datetime('now') WHERE id = ? RETURNING *")
    .bind(body.status, url, id).first();
  if (body.status === "revision") {
    // Not ayrı yazılır: revision_note kolonu canlıda henüz yoksa (ALTER çalışmadıysa) durum değişikliği yine geçer
    const n = text(body.note, 500) || null;
    try { await env.DB.prepare("UPDATE applications SET revision_note = ? WHERE id = ?").bind(n, id).run(); u.revision_note = n; }
    catch (e) { if (!/no such column/i.test(String(e && e.message))) throw e; u.revision_note = null; }
  }
  return ok(c, { application: appOut(u) });
}

async function influencers(c) {
  const { env, user, site, query: q } = c;
  need(isOwnerRole(user));
  const { results } = await env.DB.prepare("SELECT id, name, profile FROM users WHERE site = ? AND role = 'influencer' ORDER BY id DESC LIMIT 500").bind(site).all();
  let list = results.map(r => ({ ...creator(r.id, r.name, r.profile), listed: JSON.parse(r.profile || "{}").listed === true })).filter(x => x.listed);
  if (q.niche) list = list.filter(x => x.niches.some(n => n.toLowerCase() === q.niche.toLowerCase()));
  if (q.platform) list = list.filter(x => x.platforms.some(p => p.platform === q.platform));
  // Markanın kendi kampanyalarındaki geçmiş (davet/başvuru durumları); başka markaların verisi dönmez
  const { results: hist } = await env.DB.prepare(
    "SELECT a.user_id, a.campaign_id, a.status FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE c.owner_id = ? ORDER BY a.id DESC",
  ).bind(user.id).all();
  const history = id => hist.filter(h => h.user_id === id).map(h => ({ campaign_id: h.campaign_id, status: h.status }));
  return ok(c, { influencers: list.slice(0, 100).map(({ listed, ...x }) => ({ ...x, history: history(x.id) })) });
}

// Marka/ajans için uyumlu influencer önerisi. Dayanak: ?campaign=<id> verilirse o kampanyanın nişleri ve platformları,
// yoksa sahibin profil nişleri (platform yok). Aday kümesi /app/influencers ile aynı (listed, son 500), en az 1 ortak niş.
// Sıra: match büyükten küçüğe, eşitlikte id büyükten küçüğe. Sınır: varsayılan 20, en çok 50. Alanlar /app/influencers'ınkiler + match.
// campaign ve limit yalnız düz ondalık pozitif tamsayı (1e1, 0x2, 1.0, +3, 01 → 400); çok büyük limit 50'ye iner.
const DIGITS = /^[1-9]\d*$/;
async function matches(c) {
  const { env, user, site, query: q } = c;
  need(isOwnerRole(user));
  let id = null, basis;
  if (q.campaign !== undefined) {
    need(DIGITS.test(q.campaign), "campaign", 400);
    id = Number(q.campaign);
    need(Number.isSafeInteger(id), "not_found", 404);
    const camp = await env.DB.prepare("SELECT data FROM campaigns WHERE id = ? AND owner_id = ?").bind(id, user.id).first();
    need(camp, "not_found", 404);
    const d = JSON.parse(camp.data);
    basis = { niches: Array.isArray(d.niches) ? d.niches : [], platforms: Array.isArray(d.platforms) ? d.platforms : [] };
  } else {
    const p = JSON.parse(user.profile || "{}");
    basis = { niches: Array.isArray(p.niches) ? p.niches : [], platforms: [] };
  }
  need(q.platform === undefined || PLATFORMS.includes(q.platform), "platform", 400);
  need(q.limit === undefined || DIGITS.test(q.limit), "limit", 400);
  const limit = q.limit === undefined ? 20 : Math.min(Number(q.limit), 50);
  if (!basis.niches.length) return ok(c, { campaign_id: id, basis, reason: "no_niches", influencers: [] });
  const want = basis.niches.map(s => String(s).toLowerCase());
  const { results } = await env.DB.prepare("SELECT id, name, profile FROM users WHERE site = ? AND role = 'influencer' ORDER BY id DESC LIMIT 500").bind(site).all();
  const list = results.map(r => ({ ...creator(r.id, r.name, r.profile, basis), listed: JSON.parse(r.profile || "{}").listed === true }))
    .filter(x => x.listed && x.niches.some(n => want.includes(String(n).toLowerCase())))
    .filter(x => q.platform === undefined || x.platforms.some(p => p.platform === q.platform))
    .sort((a, b) => b.match - a.match || b.id - a.id)
    .slice(0, limit);
  let hist = [];
  if (list.length) {
    // Yalnız bu sahibin kendi kampanyalarındaki geçmiş; başka sahiplerin verisi dönmez
    ({ results: hist } = await env.DB.prepare(
      "SELECT a.user_id, a.campaign_id, a.status FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE c.owner_id = ? ORDER BY a.id DESC",
    ).bind(user.id).all());
  }
  const history = uid => hist.filter(h => h.user_id === uid).map(h => ({ campaign_id: h.campaign_id, status: h.status }));
  return ok(c, { campaign_id: id, basis, reason: null, influencers: list.map(({ listed, ...x }) => ({ ...x, history: history(x.id) })) });
}

// Bildirim tercihleri: yalnız saklanır, gönderim YOK (SMTP/forms bağlantısı kurulmaz; yanıtta sending: false).
// users.notify sütunu (JSON, 0005_notify.sql); profilden ayrı, profil kaydı silmez. Sütun yoksa GET varsayılanları döner, PUT 503.
const NOTIFY = {
  owner: { new_application: true, content_submitted: true, weekly_summary: false },
  influencer: { invites: true, status_change: true, new_match: false },
};
const notifyDefaults = u => NOTIFY[isOwnerRole(u) ? "owner" : "influencer"];
const savedNotify = u => {
  try { const v = JSON.parse(u.notify || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
const notifyOut = (u, saved) => Object.fromEntries(Object.entries(notifyDefaults(u)).map(([k, d]) => [k, typeof saved[k] === "boolean" ? saved[k] : d]));

function getNotify(c) {
  return ok(c, { notify: notifyOut(c.user, savedNotify(c.user)), sending: false });
}

// Gövde {notify: {anahtar: boolean}}: kısmi birleştirme. Rolün anahtarlarına boolean dışı değer 400; bilinmeyen anahtar yok sayılır.
// Yalnız açıkça seçilen anahtarlar saklanır. Birleştirme SQL içinde (json_patch) yapılır: eşzamanlı iki PUT birbirinin anahtarını ezmez.
// Saklı değer bozuksa ya da nesne değilse {} üstüne yazılır.
async function putNotify(c) {
  const { env, user, body } = c;
  const n = body.notify;
  need(n && typeof n === "object" && !Array.isArray(n), "notify", 400);
  const patch = {};
  for (const k of Object.keys(notifyDefaults(user))) {
    if (!Object.hasOwn(n, k)) continue;
    need(typeof n[k] === "boolean", "notify", 400);
    patch[k] = n[k];
  }
  let row;
  try {
    row = await env.DB.prepare(
      "UPDATE users SET notify = json_patch(CASE WHEN json_valid(notify) THEN CASE WHEN json_type(notify) = 'object' THEN notify ELSE '{}' END ELSE '{}' END, ?) WHERE id = ? RETURNING notify",
    ).bind(JSON.stringify(patch), user.id).first();
  } catch (e) { if (/no such column/i.test(String(e && e.message))) throw new Bad("not_ready", 503); throw e; }
  need(row, "auth", 401);
  return ok(c, { notify: notifyOut(user, savedNotify(row)), sending: false });
}

// ---- sosyal metrikler (metrics modülü) ----

// Markaya giden ölçümde gönderi kitlesi ve kanal kaynakları yok (yalnız içerik üreticisinin kendi panelinde)
const OWN_AUD = ["watch", "sources", "demo", "unlisted", "ig", "comments_off", "mid"];
const forBrand = m => Array.isArray(m?.accounts) ? { ...m, accounts: m.accounts.map(a => a?.audience ? { ...a, audience: Object.fromEntries(Object.entries(a.audience).filter(([k]) => !OWN_AUD.includes(k))) } : a) } : m;
const metrics = async (c, u, brand = false) => {
  const m = await accountMetrics(c.env, u.id, JSON.parse(u.profile || "{}"));
  return ok(c, { metrics: brand ? forBrand(m) : m });
};

// Marka/ajans: listelenen ya da kendi kampanyasına başvurmuş/davet edilmiş influencer'ın metrikleri
async function influencerMetrics(c, id) {
  const { env, user, site } = c;
  need(isOwnerRole(user));
  const inf = await env.DB.prepare("SELECT id, profile FROM users WHERE id = ? AND site = ? AND role = 'influencer'").bind(id, site).first();
  const linked = inf && JSON.parse(inf.profile || "{}").listed !== true
    ? await env.DB.prepare("SELECT 1 FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE a.user_id = ? AND c.owner_id = ? LIMIT 1").bind(id, user.id).first()
    : true;
  need(inf && linked, "not_found", 404);
  return metrics(c, inf, true);
}

// İşbirliği içerik linkinin metrikleri: kampanya sahibi ya da başvuran görür
async function applicationMetrics(c, id) {
  const { env, user } = c;
  const a = await env.DB.prepare("SELECT a.id, a.user_id, a.content_url, c.owner_id FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE a.id = ?").bind(id).first();
  need(a && (a.owner_id === user.id || a.user_id === user.id), "not_found", 404);
  return ok(c, { metrics: await linkMetrics(env, a) });
}

async function stats(c) {
  const { env, user } = c;
  const count = async (sql, ...args) => (await env.DB.prepare(sql).bind(...args).first()).n;
  if (isOwnerRole(user)) {
    const { results } = await env.DB.prepare(
      "SELECT a.status, count(*) n FROM applications a JOIN campaigns c ON c.id = a.campaign_id WHERE c.owner_id = ? GROUP BY a.status",
    ).bind(user.id).all();
    return ok(c, {
      stats: {
        campaigns: await count("SELECT count(*) n FROM campaigns WHERE owner_id = ?", user.id),
        open_campaigns: await count("SELECT count(*) n FROM campaigns WHERE owner_id = ? AND status = 'open'", user.id),
        applications: Object.fromEntries(results.map(r => [r.status, r.n])),
      },
    });
  }
  const { results } = await env.DB.prepare("SELECT status, count(*) n FROM applications WHERE user_id = ? GROUP BY status").bind(user.id).all();
  return ok(c, {
    stats: {
      open_campaigns: await count("SELECT count(*) n FROM campaigns c JOIN users u ON u.id = c.owner_id WHERE c.status = 'open' AND u.site = ?", c.site),
      applications: Object.fromEntries(results.map(r => [r.status, r.n])),
    },
  });
}

// ---- yardımcılar ----

const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");
const link = v => { const s = text(v, 300); return URL_RE.test(s) ? s : ""; };
const int = (v, min, max) => { const n = Number(v); return Number.isInteger(n) && n >= min && n <= max ? n : null; };
const tags = v => (Array.isArray(v) ? [...new Set(v.map(x => text(x, 40)).filter(Boolean))].slice(0, 5) : []);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0));
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

const iterations = env => Math.min(Math.max(Number(env.PBKDF2_ITER) || 50000, 10000), 100000);

async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}

async function hashPass(env, password) {
  const iter = iterations(env), salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iter}$${b64u(salt)}$${b64u(await pbkdf2(password, salt, iter))}`;
}

// Kullanıcı yoksa da aynı iş yapılsın diye sahte özetle karşılaştırılır (süre farkı e-postayı ele vermesin)
// Tur sayısı gerçek özetlerinkiyle aynı (iterations(env)): PBKDF2_ITER değişince de süre farkı kalmaz
export const dummyHash = env => `pbkdf2$${iterations(env)}$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;
async function checkPass(password, stored, env) {
  const [, iter, salt, hash] = (stored || dummyHash(env)).split("$");
  const got = await pbkdf2(password, unb64u(salt), Number(iter)), want = unb64u(hash);
  let diff = got.length ^ want.length;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ (want[i] ?? 0);
  return Boolean(stored) && diff === 0;
}

// ---- gönderi ölçümleri (gönderi göçü) ----
// Panelin "Gönderiler" sekmesindeki kaydın sunucu karşılığı; alan adları panelle (#217) aynı:
// {id, url, platform, type, date, caption, thumb, snaps: [{at, likes, comments, views, reach}]}.
// POSTS_ENABLED = "1" değilse uçlar 404 döner, panel tarayıcıdaki kayda düşer. Tablolar yoksa 503 not_ready.
const PTYPES = ["photo", "video", "reel", "carousel", "story"], PMETS = ["likes", "comments", "views", "reach"];
const MAX_POSTS = 1000, IMPORT_ROWS = 50;
const postsEnabled = env => env?.POSTS_ENABLED === "1";
const isoDay = d => d.toISOString().slice(0, 10);

// Paneldeki platformOf ile aynı: yalnız https; www., m., vm. atılır
function postPlatform(u) {
  let h;
  try { const x = new URL(u); if (x.protocol !== "https:") return ""; h = x.hostname.toLowerCase().replace(/^(www|m|vm)\./, ""); } catch { return ""; }
  return /(^|\.)instagram\.com$/.test(h) ? "instagram" : /(^|\.)tiktok\.com$/.test(h) ? "tiktok" : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? "youtube"
    : /(^|\.)linkedin\.com$/.test(h) ? "linkedin" : /(^|\.)(x\.com|twitter\.com)$/.test(h) ? "x" : "";
}
// Elle girilen bağlantı senkronun yazdığı biçime çevrilir: paylaşım sorgusu (igsh, si, utm) ve # atılır, aynı gönderi iki satır olmaz.
// YouTube: youtu.be, shorts, live, embed, m., music. → watch?v=<kimlik>; TikTok: @ad/(video|photo)/<rakam>; Instagram: p|reel|tv/<kod>/.
// LinkedIn: feed/update, embed ya da /posts/…-activity-<kimlik> → feed/update/urn:li:<tür>:<kimlik>/ (oauth.js liPostRef).
// Tanınmayan biçim (vm.tiktok kısa bağlantısı, kimliksiz LinkedIn, X) olduğu gibi kalır.
function canonUrl(u, platform) {
  let x, m;
  try { x = new URL(u); } catch { return u; }
  const h = x.hostname.toLowerCase(), p = x.pathname;
  if (platform === "youtube") {
    const id = /(^|\.)youtu\.be$/.test(h) ? p.split("/")[1] : p === "/watch" ? x.searchParams.get("v") : p.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)?.[1];
    return /^[\w-]{1,64}$/.test(id || "") ? `https://www.youtube.com/watch?v=${id}` : u;
  }
  if (platform === "tiktok" && /^(www\.|m\.)?tiktok\.com$/.test(h) && (m = p.match(/^\/(@[\w.]{1,64})\/(video|photo)\/(\d{1,30})\/?$/)))
    return `https://www.tiktok.com/${m[1]}/${m[2]}/${m[3]}`;
  if (platform === "instagram" && /^(www\.|m\.)?instagram\.com$/.test(h) && (m = p.match(/^\/(?:[\w.]{1,30}\/)?(p|reels?|tv)\/([\w-]{1,64})\/?$/)))
    return `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/`;
  if (platform === "linkedin" && (m = liPostRef(u))) return `https://www.linkedin.com/feed/update/urn:li:${m.kind}:${m.id}/`;
  return u;
}
// YYYY-MM-DD, gerçek bir gün, en geç yarın (saat dilimi payı)
const okDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"))
  && isoDay(new Date(s + "T00:00:00Z")) === s && s <= isoDay(new Date(Date.now() + 864e5));
const okThumb = s => typeof s === "string" && /^https:\/\/[^\s"'<>]{4,2000}$/.test(s);
// Metrik: yok/boş = ölçülmedi (null); 0+ tam sayı en çok 12 hane (sayı ya da rakam metni); başka her şey undefined (geçersiz)
function pInt(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isInteger(v) && v >= 0 && v < 1e12 ? v : undefined;
  return typeof v === "string" && /^\d{1,12}$/.test(v.trim()) ? Number(v.trim()) : undefined;
}

// Tek satırı doğrular: {row} ya da {error: alan}. type geçersizse platforma göre varsayılan (paneldeki CSV aktarımı gibi).
// row.url tek biçimli bağlantı, row.raw girilen hali (bu değişiklikten önce o haliyle kaydedilmiş satırı bulmak için).
function postIn(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return { error: "row" };
  const raw = typeof o.url === "string" ? o.url.trim() : "";
  const platform = raw.length <= 2000 ? postPlatform(raw) : "";
  if (!platform) return { error: "url" };
  const today = isoDay(new Date());
  const date = o.date == null || o.date === "" ? today : o.date;
  if (!okDay(date)) return { error: "date" };
  const at = o.at == null || o.at === "" ? today : o.at;
  if (!okDay(at)) return { error: "at" };
  const snap = { at };
  for (const k of PMETS) { const n = pInt(o[k]); if (n === undefined) return { error: k }; snap[k] = n; }
  // Ölçümsüz satır yalnız kimliği okunan LinkedIn gönderisinde: ölçümü bağlı hesabın senkronu getirir (snap null, ölçüm yazılmaz)
  const bare = PMETS.every(k => snap[k] == null);
  if (bare && !(platform === "linkedin" && liPostRef(raw))) return { error: "metrics" };
  const type = PTYPES.includes(o.type) ? o.type : platform === "tiktok" || platform === "youtube" ? "video" : "photo";
  const caption = typeof o.caption === "string" ? o.caption.slice(0, 2200) : "";
  const thumb = okThumb(o.thumb) ? o.thumb : "";
  return { row: { url: canonUrl(raw, platform), raw, platform, type, date, caption, thumb, snap: bare ? null : snap } };
}

// Gönderi ve ölçümü tek batch'te: gönderi varsa bilgileri korunur, yalnız o günün ölçümü eklenir ya da üzerine yazılır
// Ölçümsüz LinkedIn satırında (snap null) yalnız gönderi eklenir.
const postWrite = (env, uid, r) => [
  env.DB.prepare("INSERT INTO posts (user_id, url, platform, type, date, caption, thumb) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, url) DO NOTHING")
    .bind(uid, r.url, r.platform, r.type, r.date, r.caption, r.thumb),
  ...!r.snap ? [] : [env.DB.prepare(`INSERT INTO post_snaps (post_id, at, likes, comments, views, reach)
    VALUES ((SELECT id FROM posts WHERE user_id = ? AND url = ?), ?, ?, ?, ?, ?)
    ON CONFLICT (post_id, at) DO UPDATE SET likes = excluded.likes, comments = excluded.comments, views = excluded.views, reach = excluded.reach`)
    .bind(uid, r.url, r.snap.at, r.snap.likes, r.snap.comments, r.snap.views, r.snap.reach)],
];

// Elle değişiklik günlüğü (post_edits): yazılacak (url, gün) ölçümlerinin önceki hali tek SELECT'le (json_each) okunur
async function snapsBefore(env, uid, rows) {
  const keys = [...new Set(rows.map(r => JSON.stringify([r.url, r.snap.at])))], cur = new Map();
  if (!keys.length) return cur;
  const got = (await env.DB.prepare(`SELECT p.url, s.at, s.likes, s.comments, s.views, s.reach FROM post_snaps s JOIN posts p ON p.id = s.post_id
    WHERE p.user_id = ? AND (p.url, s.at) IN (SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?))`).bind(uid, `[${keys}]`).all()).results;
  for (const s of got) cur.set(JSON.stringify([s.url, s.at]), s);
  return cur;
}
// Değişen her ölçüm alanı bir satır (yeni ölçümde before null); yazımla aynı batch'te tek INSERT … SELECT (D1 ifade sınırı).
// post_id ifadenin içinde bulunur (yeni gönderi de kimliğini alır). post_edits yoksa yazım bir kez günlüksüz tekrarlanır, sonra bu
// isolate'te (MISSING) doğrudan günlüksüz yapılır. Dönüş: yazılan günlük satırı sayısı; tablo yoksa null (bilinmiyor).
async function writeLogged(env, writes, { actor, uid, rows, source, cur }) {
  if (MISSING.post_edits) { await env.DB.batch(writes); return null; }
  rows = rows.filter(r => r.snap);
  cur = cur || await snapsBefore(env, uid, rows);
  const log = [];
  for (const r of rows) {
    const k = JSON.stringify([r.url, r.snap.at]), was = cur.get(k);
    for (const f of PMETS) { const b = was?.[f] ?? null, n = r.snap[f] ?? null; if (b !== n) log.push({ u: r.url, a: r.snap.at, f, b, n }); }
    cur.set(k, r.snap);
  }
  if (!log.length) { await env.DB.batch(writes); return 0; }
  const ins = env.DB.prepare(`INSERT INTO post_edits (actor_id, user_id, post_id, url, snap_at, field, before, after, source)
    SELECT ?, ?, (SELECT id FROM posts WHERE user_id = ? AND url = json_extract(value, '$.u')), json_extract(value, '$.u'), json_extract(value, '$.a'),
    json_extract(value, '$.f'), json_extract(value, '$.b'), json_extract(value, '$.n'), ? FROM json_each(?)`).bind(actor, uid, uid, source, JSON.stringify(log));
  await batchOr(env, "post_edits", ed => ed ? [...writes, ins] : writes);
  return MISSING.post_edits ? null : log.length;
}

async function postRows(env, uid, where = "", args = []) {
  const posts = (await env.DB.prepare(`SELECT id, url, platform, type, date, caption, thumb, audience, account_id FROM posts WHERE user_id = ?${where} ORDER BY date DESC, id DESC`)
    .bind(uid, ...args).all()).results;
  if (!posts.length) return [];
  const snaps = (await env.DB.prepare(`SELECT s.post_id, s.at, s.likes, s.comments, s.views, s.reach FROM post_snaps s JOIN posts p ON p.id = s.post_id
    WHERE p.user_id = ?${where.replace(/\burl\b/g, "p.url")} ORDER BY s.at`).bind(uid, ...args).all()).results;
  // synced: bağlı hesaptan gelen gönderi (account_id); ölçümü elle değiştirmek edit_metrics ister
  const by = new Map(posts.map(({ account_id, ...p }) => [p.id, { ...p, id: String(p.id), audience: parseAudience(p.audience), ...(account_id != null && { synced: true }), snaps: [] }]));
  for (const s of snaps) by.get(s.post_id)?.snaps.push({ at: s.at, likes: s.likes, comments: s.comments, views: s.views, reach: s.reach });
  return [...by.values()];
}

// Bayrak kapalıysa 404 (panel tarayıcı kaydına düşer); tablo ya da kitle sütunu yoksa 503
const postsRoute = fn => async (c, id) => {
  need(postsEnabled(c.env), "not_found", 404);
  try { return await fn(c, id); } catch (e) { if (/no such (table|column)/i.test(String(e && e.message))) throw new Bad("not_ready", 503); throw e; }
};

const postCount = async (env, uid) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ?").bind(uid).first()).n;

const listPosts = postsRoute(async c => ok(c, { posts: await postRows(c.env, c.user.id) }));

// Gövde: tek gönderi + ölçüm {url, type, date, caption, thumb, likes, comments, views, reach, at?}
const manualPost = postsRoute(async c => {
  const { env, user } = c;
  const { row, error } = postIn(c.body);
  need(row, error, 400);
  // Girilen haliyle kayıtlı satır varsa ölçüm ona yazılır
  const known = await env.DB.prepare("SELECT url, account_id FROM posts WHERE user_id = ? AND url IN (?, ?) ORDER BY url = ? DESC").bind(user.id, row.url, row.raw, row.raw).first();
  if (known) row.url = known.url;
  // Bağlı hesaptan gelen gönderinin ölçümü edit_metrics (ya da admin) yetkisi ister
  if (known?.account_id != null) need(await canEdit(c), "no_perm", 403);
  need(known || await postCount(env, user.id) < MAX_POSTS, "posts_full", 409);
  await writeLogged(env, postWrite(env, user.id, row), { actor: user.id, uid: user.id, rows: [row], source: "manual" });
  const [post] = await postRows(env, user.id, " AND url = ?", [row.url]);
  return ok(c, { post, added: !known });
});

// Gövde: {rows: [...]} en çok IMPORT_ROWS satır. Geçersiz satırlar atlanır ve sırasıyla bildirilir; geçerliler tek batch'te yazılır.
const importPosts = postsRoute(async c => {
  const { env, user } = c;
  const rows = c.body.rows;
  need(Array.isArray(rows) && rows.length >= 1 && rows.length <= IMPORT_ROWS, "rows", 400);
  let good = [], skipped = [];
  rows.forEach((o, i) => { const { row, error } = postIn(o); if (row) good.push(Object.assign(row, { i })); else skipped.push({ i, error }); });
  // Tek biçimli ve girilen haller birlikte aranır (100 parametre sınırına takılmasın diye tek JSON); girilen haliyle kayıtlı satır öncelikli
  const known = new Map(good.length ? (await env.DB.prepare("SELECT url, account_id FROM posts WHERE user_id = ? AND url IN (SELECT value FROM json_each(?))")
    .bind(user.id, JSON.stringify([...new Set(good.flatMap(r => [r.url, r.raw]))])).all()).results.map(r => [r.url, r.account_id]) : []);
  for (const r of good) if (known.has(r.raw)) r.url = r.raw;
  // Bağlı hesaptan gelen gönderiye yazan satır yetki yoksa "perm" ile atlanır, diğerleri yazılır
  const synced = r => known.get(r.url) != null;
  if (good.some(synced) && !await canEdit(c)) {
    skipped = [...skipped, ...good.filter(synced).map(r => ({ i: r.i, error: "perm" }))].sort((a, b) => a.i - b.i);
    good = good.filter(r => !synced(r));
  }
  const urls = [...new Set(good.map(r => r.url))];
  const added = urls.filter(u => !known.has(u)).length;
  need(!added || await postCount(env, user.id) + added <= MAX_POSTS, "posts_full", 409);
  if (good.length) await writeLogged(env, good.flatMap(r => postWrite(env, user.id, r)), { actor: user.id, uid: user.id, rows: good, source: "import" });
  return ok(c, { added, updated: good.length - added, skipped });
});

// Gövde: {platform}. Bağlı hesaptan senkronun almadığı daha eski en çok OLDER gönderiyi getirir (oauth.js fetchOlderPosts).
// Saatte OLDER_RATE istek (her biri platforma 30'a kadar çağrı). Dönüş: {added, more, full}; panel listeyi GET posts ile yeniler.
const OLDER_RATE = 10;
const OLDER_FAIL = { busy: ["busy", 409], changed: ["busy", 409], not_connected: ["not_connected", 409], full: ["posts_full", 409],
  not_configured: ["not_configured", 409], account_changed: ["account_changed", 409], reauth_required: ["not_connected", 409] };
const olderPosts = postsRoute(async c => {
  const { env, user } = c;
  need(ROLES.includes(user.role));
  need(metricsEnabled(env), "disabled", 409);
  const p = c.body.platform;
  need(OLDER_SYNCED.includes(p), "platform", 400);
  if (await attempts(env, "older", "email", user.email, 60, false) >= OLDER_RATE) throw new Bad("rate", 429);
  await attempt(env, c.ip, user.email, "older", 1);
  let r;
  try {
    r = await fetchOlderPosts(env, user.id, p);
  } catch (e) {
    if (!(e instanceof ProviderError)) throw e;
    const [code, status] = OLDER_FAIL[e.code] || ["provider", 502];
    throw new Bad(code, status);
  }
  return ok(c, r);
});

// Gövde: {}. Gönderinin kendi kitlesini sağlayıcıdan tazeler (oauth.js fetchPostAudience); taze, desteklenmeyen ya da yeni
// gönderide çağrı yapılmaz. Saatte POST_AUD_RATE istek. Dönüş: {audience, fetched, reason?}; sağlayıcı hatasında da 200 (kayıtlı kitle)
const POST_AUD_RATE = 40;
const POST_AUD_FAIL = { busy: "busy", changed: "busy", not_connected: "not_connected", account_changed: "not_connected", not_configured: "not_connected", no_api: "not_connected",
  reauth_required: "not_connected" };
const postAudience = postsRoute(async (c, id) => {
  const { env, user } = c;
  need(ROLES.includes(user.role));
  need(metricsEnabled(env), "disabled", 409);
  need(Number.isInteger(id) && id > 0, "not_found", 404);
  const post = await env.DB.prepare("SELECT id, url, platform, type, date, account_id, audience FROM posts WHERE id = ? AND user_id = ?").bind(id, user.id).first();
  need(post, "not_found", 404);
  const audience = parseAudience(post.audience), skip = postAudSkip(post, audience);
  if (skip) return ok(c, { audience, fetched: false, reason: skip });
  if (await attempts(env, "post_aud", "email", user.email, 60, false) >= POST_AUD_RATE) throw new Bad("rate", 429);
  await attempt(env, c.ip, user.email, "post_aud", 1);
  try { return ok(c, { audience: await fetchPostAudience(env, user.id, post), fetched: true }); }
  catch (e) { if (!(e instanceof ProviderError)) throw e; return ok(c, { audience, fetched: false, reason: POST_AUD_FAIL[e.code] || "upstream" }); }
});

// ---- yönetim paneli (yönetim göçü) ----
// Yalnız user_perms'te admin satırı olana açık; diğerlerine (tablo yoksa da) 404, uçların varlığı belli olmaz.
// Sosyal hesaplardan yalnız durum sütunları okunur (token sütunları ve scope asla). Tablo/sütun yoksa 503 not_ready.
const adminRoute = fn => async (c, id) => {
  need(await isAdmin(c), "not_found", 404);
  need(id === undefined || Number.isSafeInteger(id), "not_found", 404);
  try { return await fn(c, id); } catch (e) { if (/no such (table|column)/i.test(String(e && e.message))) throw new Bad("not_ready", 503); throw e; }
};
// Panelin tek isteği. Günlükler (edits, perm_log, meta) tablosu yoksa boş döner; kullanıcı ve hesap listesindeki hata 503 not_ready.
const listAll = async (env, sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results;
const listOr = (env, sql, ...args) => listAll(env, sql, ...args).catch(e => { if (noTable(e)) return []; throw e; });
const adminHome = adminRoute(async c => {
  const { env, site } = c;
  const [users, edits, syncs, meta, permLog] = await Promise.all([
    listAll(env, `SELECT u.id, u.created_at, u.email, u.name, u.role, u.lang, (SELECT COUNT(*) FROM posts WHERE user_id = u.id) posts,
      (SELECT COUNT(*) FROM social_accounts WHERE user_id = u.id AND status = 'connected') conns, (SELECT group_concat(perm) FROM user_perms WHERE user_id = u.id) perms,
      (SELECT MAX(created_at) FROM sessions WHERE user_id = u.id) last_login FROM users u WHERE u.site = ? ORDER BY u.created_at DESC, u.id DESC`, site),
    // Gönderi silindiyse post_id ve platform null (posts.id yeniden kullanılabilir; eşleşme kullanıcı ve url ile de denetlenir)
    listOr(env, `SELECT e.id, e.at, e.actor_id, a.email actor_email, e.user_id, o.email owner_email, p.id post_id, p.platform, e.url, e.snap_at, e.field, e.before, e.after, e.source
      FROM post_edits e JOIN users o ON o.id = e.user_id AND o.site = ? LEFT JOIN users a ON a.id = e.actor_id
      LEFT JOIN posts p ON p.id = e.post_id AND p.user_id = e.user_id AND p.url = e.url ORDER BY e.id DESC LIMIT 200`, site),
    listAll(env, `SELECT s.id, s.user_id, u.email, s.platform, s.handle, s.status, s.connected_at, s.updated_at, s.next_sync_at, s.error, s.sync_changes
      FROM social_accounts s JOIN users u ON u.id = s.user_id AND u.site = ? ORDER BY s.updated_at DESC, s.id DESC`, site),
    listOr(env, "SELECT id, at, kind, code, matched FROM meta_events ORDER BY id DESC LIMIT 100"),
    // Yetki geçmişi: hedef kullanıcının sitesinden, en yeni önce
    listOr(env, `SELECT l.id, l.at, l.actor_id, a.email actor_email, l.user_id, u.email, l.perm, l.granted
      FROM perm_log l JOIN users u ON u.id = l.user_id AND u.site = ? LEFT JOIN users a ON a.id = l.actor_id ORDER BY l.id DESC LIMIT 100`, site),
  ]);
  return ok(c, {
    users: users.map(u => { const p = (u.perms || "").split(",").filter(Boolean); return { ...u, perms: p.filter(x => x !== "admin").sort(), ...(p.includes("admin") && { admin: true }) }; }),
    edits, syncs, meta, perm_log: permLog,
  });
});

const siteUser = (c, id) => c.env.DB.prepare("SELECT id FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();

// Kullanıcının gönderileri (GET posts ile aynı biçim); yönetici düzeltecek gönderiyi buradan seçer
const adminPosts = adminRoute(async (c, id) => {
  need(await siteUser(c, id), "not_found", 404);
  return ok(c, { posts: await postRows(c.env, id) });
});

// Gövde: {perm: "edit_metrics", on: bool}. API yalnız edit_metrics'i açar/kapatır; admin yalnız elle eklenir (yönetim göçünün başlığı).
const adminPerm = adminRoute(async (c, id) => {
  const { env } = c;
  need(c.body.perm === "edit_metrics" && typeof c.body.on === "boolean", "bad_perm", 400);
  need(await siteUser(c, id), "not_found", 404);
  // Durum gerçekten değişiyorsa perm_log'a bir satır (değişiklikten önce, aynı batch'te); perm_log yoksa değişiklik günlüksüz yapılır
  const on = c.body.on ? 1 : 0;
  const log = env.DB.prepare(`INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT ?, ?, 'edit_metrics', ?
    WHERE ? <> EXISTS (SELECT 1 FROM user_perms WHERE user_id = ? AND perm = 'edit_metrics')`).bind(c.user.id, id, on, on, id);
  const change = on ? env.DB.prepare("INSERT INTO user_perms (user_id, perm, granted_by) VALUES (?, 'edit_metrics', ?) ON CONFLICT DO NOTHING").bind(id, c.user.id)
    : env.DB.prepare("DELETE FROM user_perms WHERE user_id = ? AND perm = 'edit_metrics'").bind(id);
  await batchOr(env, "perm_log", ed => ed ? [log, change] : [change]);
  const perms = (await env.DB.prepare("SELECT perm FROM user_perms WHERE user_id = ? AND perm <> 'admin' ORDER BY perm").bind(id).all()).results.map(r => r.perm);
  return ok(c, { user_id: id, perms });
});

// Gönderi (bu sitede) önce aranır: yoksa gövdeye bakılmadan 404. Gövde: {at, likes?, comments?, views?, reach?} (postIn kuralları
// ve hata kodları, en az bir ölçüm). O günün ölçümüne yazılır, gövdede olmayan (ya da boş) alan korunur; değişen alanlar günlüğe
// source admin ile yazılır, o gün senkronla ezilmez (oauth.js postWrites). Dönüş: {snap, changed}; post_edits yoksa changed null.
const adminSnap = adminRoute(async (c, id) => {
  const { env } = c, b = c.body;
  const post = await env.DB.prepare("SELECT p.id, p.user_id, p.url FROM posts p JOIN users u ON u.id = p.user_id AND u.site = ? WHERE p.id = ?").bind(c.site, id).first();
  need(post, "not_found", 404);
  const at = b.at == null || b.at === "" ? isoDay(new Date()) : b.at;
  need(okDay(at), "at", 400);
  const set = {};
  for (const k of PMETS) { set[k] = pInt(b[k]); need(set[k] !== undefined, k, 400); }
  need(PMETS.some(k => set[k] != null), "metrics", 400);
  const cur = await snapsBefore(env, post.user_id, [{ url: post.url, snap: { at } }]), was = cur.get(JSON.stringify([post.url, at])), snap = { at };
  for (const k of PMETS) snap[k] = set[k] ?? was?.[k] ?? null;
  const changed = await writeLogged(env, [env.DB.prepare(`INSERT INTO post_snaps (post_id, at, likes, comments, views, reach) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (post_id, at) DO UPDATE SET likes = COALESCE(excluded.likes, likes), comments = COALESCE(excluded.comments, comments),
    views = COALESCE(excluded.views, views), reach = COALESCE(excluded.reach, reach)`).bind(post.id, at, set.likes, set.comments, set.views, set.reach)],
  { actor: c.user.id, uid: post.user_id, rows: [{ url: post.url, snap }], source: "admin", cur });
  return ok(c, { snap: { post_id: String(post.id), ...snap }, changed });
});

// ---- app.socialmediacorner.co yönetimi (A13; user_perms + yayın kuyruğu, hesap bölümleri ve plan tabloları) ----
// Kapı brandcorner.co ile aynı (adminRoute): user_perms'te admin satırı olmayana 404, tablo/sütun yoksa 503 not_ready.
// Kullanıcı site başına (users.site, oturum u.site = ? ile çözülür): başka sitenin yöneticisi burada oturum açamaz, her sorgu
// c.site ile süzülür. Form gönderileri smc'nin iki alanından (sites modülü submitSites); IP maskeli, user agent hiç seçilmez.
// Uçlar yalnız izin listesi olan sitede (ACCT, sites modülü APP_ROUTES); brandcorner.co'nun GET admin'i APP'te, değişmedi.
const SMC_ADMIN_PAGE = 50, LIMIT_MAX = 100000, SES_MAX = 100;
const smcMonth = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7); // gen_month ayı (UTC+3, generate modülü genDay)
const smcDay = back => new Date(Date.now() + 3 * 3600e3 - back * 864e5).toISOString().slice(0, 10);
// ?before=<son id> imleci; boşsa ilk sayfa
const beforeOf = c => {
  const b = c.query.before ?? "";
  if (b === "") return null;
  need(/^[1-9]\d{0,15}$/.test(b) && Number.isSafeInteger(Number(b)), "before", 400);
  return Number(b);
};
// ?user=<kullanıcı id> süzgeci (taslaklar, yayın kuyruğu); beforeOf ile aynı biçim, bozuksa 400 user. Boşsa süzgeç yok.
const userOf = c => {
  const u = c.query.user ?? "";
  if (u === "") return null;
  need(/^[1-9]\d{0,15}$/.test(u) && Number.isSafeInteger(Number(u)), "user", 400);
  return Number(u);
};
const pageOf = rows => { const page = rows.slice(0, SMC_ADMIN_PAGE); return { page, next: rows.length > SMC_ADMIN_PAGE ? page[page.length - 1].id : null }; };
// IPv4 ilk iki sekizli, IPv6 ilk iki grup; gerisi gizli
export const maskIp = ip => {
  const s = String(ip || "");
  if (!s) return "";
  if (s.includes(":")) return s.split(":").slice(0, 2).join(":") + ":…";
  const p = s.split(".");
  return p.length === 4 ? `${p[0]}.${p[1]}.x.x` : "x";
};
const submitSites = c => JSON.stringify(siteConf(c.site).submitSites || [c.site]);

// generate.js sesLimit ile aynı: aylık plan seslendirme hakkı, demo denemesi bittiyse 0
const sesLimitOf = L => L?.trial_ended ? 0 : L?.seslendirme ?? 0;
// 23.12: ek = ek hak bakiyesi (hak-ek.js; lb_ek/vg_ek, ses sorgusunun içinde); yonetici = admin izni (kullanıcı sınırları yok, plans.js)
const smcUserOut = (u, L = planLimits(u)) => ({
  id: u.id, email: u.email, name: u.name, plan: u.plan, plan_limits: jsonOr(u.plan_limits, null), limits: L,
  created_at: u.created_at, last_login: u.last_login, drafts: u.drafts, month: { linkedin_blog: u.lb || 0, video_gorsel: u.vg || 0 },
  ek: { linkedin_blog: u.lb_ek || 0, video_gorsel: u.vg_ek || 0 },
  cms: u.cms || { sites: 0, aktif: 0, duraklatildi: 0, hata: 0 },
  ses: { used_month: u.ses_ay || 0, extra: u.ses_ek || 0, limit_month: sesLimitOf(L) },
  ...(u.email_verified !== undefined && { email_verified: u.email_verified !== 0 }),
  ...(u.mail && { last_mail: u.mail }),
  ...(u.reset_mail && { last_reset_mail: u.reset_mail }),
  ...(u.disabled_at && { disabled_at: u.disabled_at }),
  ...(u.admin && { admin: true, yonetici: true }),
});
async function smcUsers(c, before) {
  const month = smcMonth();
  const rows = await listAll(c.env, `SELECT u.id, u.email, u.name, u.plan, u.plan_limits, u.created_at,
    (SELECT MAX(created_at) FROM sessions WHERE user_id = u.id) last_login,
    (SELECT COUNT(*) FROM drafts WHERE user_id = u.id AND site = u.site) drafts,
    (SELECT n FROM gen_month WHERE month = ? AND user_id = u.id AND kind = 'lb') lb,
    (SELECT n FROM gen_month WHERE month = ? AND user_id = u.id AND kind = 'vg') vg,
    EXISTS (SELECT 1 FROM user_perms WHERE user_id = u.id AND perm = 'admin') admin
    FROM users u WHERE u.site = ?${before ? " AND u.id < ?" : ""} ORDER BY u.id DESC LIMIT ${SMC_ADMIN_PAGE + 1}`,
  month, month, c.site, ...(before ? [before] : []));
  const { page, next } = pageOf(rows);
  // A14 bağlı blog siteleri (kaldırılanlar hariç) durum sayıları; blog tabloları yoksa boş (liste 503'e düşmesin)
  if (page.length) {
    const ids = page.map(u => u.id), cms = new Map((await listOr(c.env, `SELECT user_id, COUNT(*) sites, SUM(state = 'aktif') aktif,
      SUM(state = 'duraklatildi') duraklatildi, SUM(state = 'hata') hata FROM cms_sites WHERE site = ? AND state != 'kaldirildi'
      AND user_id IN (${ids.map(() => "?").join(",")}) GROUP BY user_id`, c.site, ...ids)).map(r => [r.user_id, r]));
    for (const u of page) { const r = cms.get(u.id); if (r) u.cms = { sites: r.sites, aktif: r.aktif || 0, duraklatildi: r.duraklatildi || 0, hata: r.hata || 0 }; }
    // 27.11 seslendirme: bu ay harcanan (ses:YYYY-MM 'ss') ve ek bakiye (ses_ek 'se'); 23.12 aynı sorguda lb/vg ek hak bakiyesi
    // (lb_ek/vg_ek, hak-ek.js; ek sorgu yok); gen_usage yoksa 0
    const ses = await listOr(c.env, `SELECT day, key, n FROM gen_usage WHERE day IN (?, 'ses_ek', '${EK_GUN.lb}', '${EK_GUN.vg}') AND key IN (${ids.map(() => "?").join(",")})`,
      "ses:" + month, ...ids.map(i => "u:" + i));
    const byKey = new Map(page.map(u => ["u:" + u.id, u]));
    const alan = { ses_ek: "ses_ek", [EK_GUN.lb]: "lb_ek", [EK_GUN.vg]: "vg_ek" };
    for (const r of ses) { const u = byKey.get(r.key); if (u) u[alan[r.day] || "ses_ay"] = Number(r.n) || 0; }
    // 01.12 e-posta doğrulama durumu (0023) ve son gönderim (mail_log, 0024); sütun/tablo yoksa alan yok (liste 503'e düşmesin)
    const inIds = `IN (${ids.map(() => "?").join(",")})`, byId = new Map(page.map(u => [u.id, u]));
    try {
      for (const r of await listAll(c.env, `SELECT id, email_verified FROM users WHERE id ${inIds}`, ...ids)) byId.get(r.id).email_verified = r.email_verified;
    } catch (e) { if (!missingSchema(e)) throw e; }
    // Kapalı hesaplar (0025); sütun yoksa alan yok
    try {
      for (const r of await listAll(c.env, `SELECT id, disabled_at FROM users WHERE id ${inIds} AND disabled_at IS NOT NULL`, ...ids)) byId.get(r.id).disabled_at = r.disabled_at;
    } catch (e) { if (!missingSchema(e)) throw e; }
    // Son doğrulama ('verify' → last_mail) ve şifre yenileme ('reset' → last_reset_mail) e-postası
    for (const r of await listOr(c.env, `SELECT m.user_id, m.kind, m.ok, m.error, m.at FROM mail_log m WHERE m.id IN
      (SELECT MAX(id) FROM mail_log WHERE kind IN ('verify', 'reset') AND user_id ${inIds} GROUP BY user_id, kind)`, ...ids))
      byId.get(r.user_id)[r.kind === "reset" ? "reset_mail" : "mail"] = { ok: !!r.ok, at: r.at, ...(r.error && { error: r.error }) };
  }
  return { users: page.map(u => smcUserOut(u)), next };
}

// 23.12 ek hak günlüğü (tek perm_log sorgusu): ses_log geriye uyumlu biçim (yalnız 'ses_ek:+<n>', n) + hak_log tüm ek haklar
// {id, at, actor_id, actor_email, user_id, email, tur: 'ses'|'lb'|'vg', n?: eklenen, sifir?: sıfırlanan önceki bakiye}
const logSatir = r => ({ id: r.id, at: r.at, actor_id: r.actor_id, actor_email: r.actor_email, user_id: r.user_id, email: r.email });
const sesLogOut = rows => rows.filter(r => String(r.perm).startsWith("ses_ek:+")).map(r => ({ ...logSatir(r), n: Number(String(r.perm).slice(8)) || 0 }));
const hakLogOut = rows => rows.map(r => {
  const p = String(r.perm), m = /^(ses|lb|vg)_ek:(?:\+(\d+)|sifir:(\d+))$/.exec(p);
  return m && { ...logSatir(r), tur: m[1], ...(m[2] !== undefined ? { n: Number(m[2]) } : { sifir: Number(m[3]) }) };
}).filter(Boolean);

// Panelin ilk isteği: kullanıcıların ilk sayfası, plan dağılımı, bu ayın sayaç toplamı, son 30 günün gen_daily'si, plan geçmişi,
// ek ses hakları ve form kaydı silmeleri
const smcAdminHome = adminRoute(async c => {
  const { env, site } = c, month = smcMonth();
  const [users, plans, monthTotals, daily, planLog, sesLog, hakLog, delLog, ipBans] = await Promise.all([
    smcUsers(c, null),
    listAll(env, "SELECT plan, COUNT(*) n FROM users WHERE site = ? GROUP BY plan ORDER BY plan", site),
    listAll(env, `SELECT g.kind, SUM(g.n) n, COUNT(DISTINCT g.user_id) users FROM gen_month g JOIN users u ON u.id = g.user_id AND u.site = ?
      WHERE g.month = ? GROUP BY g.kind ORDER BY g.kind`, site, month),
    // gen_daily sitesizdir (yalnız app.socialmediacorner.co üretir); tablo yoksa boş
    listOr(env, `SELECT day, ok, fail, refused, busy, refine_ok, tok_in, tok_out, uniq_anon, anon_full, ip_full, cap_hit, copy_ok, share
      FROM gen_daily WHERE day >= ? ORDER BY day DESC`, smcDay(29)),
    listOr(env, `SELECT l.id, l.at, l.actor_id, a.email actor_email, l.user_id, u.email, substr(l.perm, 6) plan
      FROM perm_log l JOIN users u ON u.id = l.user_id AND u.site = ? LEFT JOIN users a ON a.id = l.actor_id
      WHERE l.perm LIKE 'plan:%' ORDER BY l.id DESC LIMIT 100`, site),
    // 27.11 ek seslendirme hakları (smcAdminSesEk 'ses_ek:+<n>'; son 100, ses_log) ve 23.12 tüm ek haklar (ses + lb/vg 'lb_ek:+<n>',
    // 'vg_ek:sifir:<önceki>'; son 100, hak_log). İki ayrı sorgu (inceleme #6): lb/vg satırları çoğalınca ses_log'dan eski satır düşmesin
    listOr(env, `SELECT l.id, l.at, l.actor_id, a.email actor_email, l.user_id, u.email, l.perm
      FROM perm_log l JOIN users u ON u.id = l.user_id AND u.site = ? LEFT JOIN users a ON a.id = l.actor_id
      WHERE substr(l.perm, 1, 8) = 'ses_ek:+' ORDER BY l.id DESC LIMIT 100`, site),
    listOr(env, `SELECT l.id, l.at, l.actor_id, a.email actor_email, l.user_id, u.email, l.perm
      FROM perm_log l JOIN users u ON u.id = l.user_id AND u.site = ? LEFT JOIN users a ON a.id = l.actor_id
      WHERE substr(l.perm, 1, 8) = 'ses_ek:+' OR substr(l.perm, 1, 6) IN ('lb_ek:', 'vg_ek:') ORDER BY l.id DESC LIMIT 100`, site),
    // Form kaydı silmeleri (smcAdminSubmissionDelete 'submission_delete:<id>'; yalnız smc'de yazılır). Silen yönetici hesabını
    // sonradan silmiş olabilir: LEFT JOIN, e-posta yoksa actor_id kalır. submission_id silinen kaydın numarası
    site === SMC_APP ? listOr(env, `SELECT l.id, l.at, l.actor_id, a.email actor_email, CAST(substr(l.perm, 19) AS INTEGER) submission_id
      FROM perm_log l LEFT JOIN users a ON a.id = l.actor_id AND a.site = ?
      WHERE substr(l.perm, 1, 18) = 'submission_delete:' ORDER BY l.id DESC LIMIT 100`, site) : [],
    // 01.12 IP yasakları (smcAdminIpBan; 0024 göçü yoksa boş). email yasaklanırken seçilen kullanıcının bugünkü adresi (silindiyse null)
    site === SMC_APP ? listOr(env, `SELECT b.id, b.ip, b.reason, b.created_at, b.user_id, u.email, a.email actor_email
      FROM ip_bans b LEFT JOIN users u ON u.id = b.user_id AND u.site = ? LEFT JOIN users a ON a.id = b.actor_id AND a.site = ?
      ORDER BY b.id DESC LIMIT 200`, site, site) : [],
  ]);
  return ok(c, {
    month, ...users,
    plans: Object.fromEntries(plans.map(r => [r.plan, r.n])),
    gen_month: Object.fromEntries(monthTotals.map(r => [KIND_NAME[r.kind] || r.kind, { n: r.n, users: r.users }])),
    gen_daily: daily, plan_log: planLog, ses_log: sesLogOut(sesLog), hak_log: hakLogOut(hakLog), del_log: delLog, ...(site === SMC_APP && { ip_bans: ipBans }),
  });
});

const smcAdminUsers = adminRoute(async c => ok(c, await smcUsers(c, beforeOf(c))));

// Form gönderileri (index.js /submit ve /auth/register'ın /kayit satırı): smc alanları, en yeni önce
const smcAdminSubmissions = adminRoute(async c => {
  const before = beforeOf(c);
  const rows = await listAll(c.env, `SELECT id, created_at, site, page, fields, ip, emailed FROM submissions
    WHERE site IN (SELECT value FROM json_each(?))${before ? " AND id < ?" : ""} ORDER BY id DESC LIMIT ${SMC_ADMIN_PAGE + 1}`,
  submitSites(c), ...(before ? [before] : []));
  const { page, next } = pageOf(rows);
  return ok(c, { submissions: page.map(r => ({ id: r.id, created_at: r.created_at, site: r.site, page: r.page, fields: jsonOr(r.fields, []), ip: maskIp(r.ip), emailed: !!r.emailed })), next });
});

// Son taslaklar: kullanıcı, platform, konu ve metnin başı (tam metin dışa aktarılmaz). ?user= tek kullanıcıya süzer; imleç aynı
const smcAdminDrafts = adminRoute(async c => {
  const before = beforeOf(c), user = userOf(c);
  const rows = await listAll(c.env, `SELECT d.id, d.created_at, d.user_id, u.email, d.platform, d.topic, substr(d.body, 1, 280) body, length(d.body) len
    FROM drafts d JOIN users u ON u.id = d.user_id AND u.site = ? WHERE d.site = ?${user ? " AND d.user_id = ?" : ""}${before ? " AND d.id < ?" : ""}
    ORDER BY d.id DESC LIMIT ${SMC_ADMIN_PAGE + 1}`,
  c.site, c.site, ...(user ? [user] : []), ...(before ? [before] : []));
  const { page, next } = pageOf(rows);
  return ok(c, { drafts: page, next });
});

// Yayın kuyruğu ve olayları. Token, hesap kimliği, uzak kimlik seçilmez; metnin yalnız başı. ?user= taslaklardaki gibi.
// kaynak (0038, F7): "aivideo" | null; göç uygulanmadan sütun yoksa eski SELECT ile kaynak null döner (503 değil)
const smcAdminJobs = adminRoute(async c => {
  const before = beforeOf(c), user = userOf(c);
  const jobsSql = k => `SELECT j.id, j.user_id, u.email, j.platform, j.state, j.run_at, j.attempts, j.next_try_at, substr(j.body, 1, 200) body,
    j.last_error, j.created_at, j.updated_at${k ? ", j.kaynak" : ""} FROM publish_jobs j JOIN users u ON u.id = j.user_id AND u.site = ?
    WHERE j.site = ?${user ? " AND j.user_id = ?" : ""}${before ? " AND j.id < ?" : ""} ORDER BY j.id DESC LIMIT ${SMC_ADMIN_PAGE + 1}`;
  const args = [c.site, c.site, ...(user ? [user] : []), ...(before ? [before] : [])];
  const rows = await listAll(c.env, jobsSql(true), ...args).catch(e => {
    if (/no such column:? (j\.)?kaynak/i.test(String(e && e.message))) return listAll(c.env, jobsSql(false), ...args);
    throw e;
  });
  const { page: raw, next } = pageOf(rows);
  const page = raw.map(r => ({ ...r, kaynak: r.kaynak ?? null }));
  const events = page.length ? await listAll(c.env, `SELECT e.id, e.job_id, e.at, e.actor, e.from_state, e.to_state, e.note FROM publish_events e
    JOIN publish_jobs j ON j.id = e.job_id AND j.site = ? WHERE e.job_id IN (SELECT value FROM json_each(?)) ORDER BY e.id DESC LIMIT 500`,
  c.site, JSON.stringify(page.map(j => j.id))) : [];
  return ok(c, { jobs: page, events, next });
});

// Gövde: {plan: demo|basic|pro|enterprise, limits?: {linkedin_blog, video_gorsel, cms_sites?, seslendirme?}}. Enterprise'ta limits zorunlu (1..100000 tam sayı;
// A14 cms_sites isteğe bağlı, yoksa plans.js varsayılanı 1; ek site iletişimle buradan verilir; 27.11 seslendirme isteğe bağlı 0..100,
// yoksa Pro'nun ayda 6'sı),
// diğerlerinde verilirse 400 bad_limits; plan_limits enterprise dışında NULL. Hedef bu sitenin kullanıcısı değilse 404.
// F18-8 viral/viral_pro 0..100 isteğe bağlı; gönderilmezse kullanıcı zaten Enterprise ise mevcut değerleri korunur.
// A15 demo: deneme created_at + 14 günden sayılır (yeniden demo vermek süreyi uzatmaz); basic|pro|enterprise deneme sınırını kaldırır.
// Plan gerçekten değişiyorsa perm_log'a 'plan:<plan>' satırı (değişiklikten önce, aynı batch'te; perm_log yoksa günlüksüz).
const smcAdminPlan = adminRoute(async (c, id) => {
  const { env } = c, b = c.body;
  need(typeof b.plan === "string" && Object.hasOwn(PLANS, b.plan), "bad_plan", 400);
  let limits = null;
  if (b.plan === "enterprise") {
    const l = b.limits;
    need(l && typeof l === "object" && !Array.isArray(l) && Object.keys(l).every(k => k === "linkedin_blog" || k === "video_gorsel" || k === "cms_sites" || k === "seslendirme" || k === "viral" || k === "viral_pro"), "bad_limits", 400);
    const keys = ["linkedin_blog", "video_gorsel", ...(l.cms_sites === undefined ? [] : ["cms_sites"])];
    need(keys.every(k => Number.isSafeInteger(l[k]) && l[k] > 0 && l[k] <= LIMIT_MAX), "bad_limits", 400);
    const ses = [...(l.seslendirme === undefined ? [] : ["seslendirme"]), ...["viral", "viral_pro"].filter(k => l[k] !== undefined)];  // F18-8 viral/viral_pro 0..100
    need(ses.every(k => Number.isSafeInteger(l[k]) && l[k] >= 0 && l[k] <= (k === "seslendirme" ? SES_MAX : VIRAL_VER_MAX)), "bad_limits", 400);
    limits = Object.fromEntries([...keys, ...ses].map(k => [k, l[k]]));
  } else need(b.limits === undefined || b.limits === null, "bad_limits", 400);
  const onceki = await env.DB.prepare("SELECT plan, plan_limits FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(onceki, "not_found", 404);
  if (limits) {
    // F18-8: viral/viral_pro gönderilmediyse Enterprise'ın mevcut değeri korunur (eski form yalnız temel limitleri yollar; sessiz sıfırlanmasın)
    const eski = onceki.plan === "enterprise" ? jsonOr(onceki.plan_limits, null) : null;
    for (const k of ["viral", "viral_pro"]) {
      const v = eski && typeof eski === "object" ? eski[k] : undefined;
      if (limits[k] === undefined && Number.isSafeInteger(v) && v >= 0 && v <= VIRAL_VER_MAX) limits[k] = v;
    }
    limits = JSON.stringify(limits);
  }
  const log = env.DB.prepare(`INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT ?, ?, 'plan:' || ?, 1
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE id = ? AND plan = ? AND plan_limits IS ?)`).bind(c.user.id, id, b.plan, id, b.plan, limits);
  const change = env.DB.prepare("UPDATE users SET plan = ?, plan_limits = ? WHERE id = ? AND site = ?").bind(b.plan, limits, id, c.site);
  await batchOr(env, "perm_log", ed => ed ? [log, change] : [change]);
  const u = await env.DB.prepare("SELECT plan, plan_limits, created_at FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  // iyzico'da yenilenen aboneliği varsa uyarı (engellemez; abonelik dönem sonunda/webhook'ta planı yeniden yazabilir)
  const uyari = c.site === SMC_APP && await aktifAbonelikVar(env, id);
  return ok(c, { user_id: id, plan: u.plan, plan_limits: jsonOr(u.plan_limits, null), limits: planLimits(u), ...(uyari && { uyari: "aktif_abonelik" }) });
});

// 27.11 ek seslendirme hakkı (elle SQL yerine): gövde {n} tam sayı 1..60 (yoksa 6 = bir ek paket, plans.js SES_EK); dışı 400 bad_n.
// Hedef bu sitenin kullanıcısı değilse 404. gen_usage ('ses_ek', 'u:<id>', 'se') bakiyesine eklenir (TTS önce aylık hakkı, bitince
// bunu düşer; generate modülü sesDurum). perm_log'a 'ses_ek:+<n>' satırı (aynı batch'te; perm_log yoksa günlüksüz).
// Dönüş {user_id, ses: {plan, used_month, extra, kalan}}: plan = aylık plan hakkı; kalan kullanıcının gördüğüyle aynı.
const SES_EK_MAX = 60;
const smcAdminSesEk = adminRoute(async (c, id) => {
  const { env } = c, b = c.body;
  need(b && typeof b === "object" && !Array.isArray(b), "bad_n", 400);
  const n = b.n === undefined ? SES_EK.adet : b.n;
  need(Number.isSafeInteger(n) && n >= 1 && n <= SES_EK_MAX, "bad_n", 400);
  const u = await env.DB.prepare("SELECT plan, plan_limits, created_at FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(u, "not_found", 404);
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, id, "ses_ek:+" + n);
  const add = env.DB.prepare(`INSERT INTO gen_usage (day, key, kind, n) VALUES ('ses_ek', ?, 'se', ?)
    ON CONFLICT(day, key) DO UPDATE SET n = gen_usage.n + excluded.n`).bind("u:" + id, n);
  await batchOr(env, "perm_log", ed => ed ? [log, add] : [add]);
  const s = await sesDurum(env.DB, id, planLimits(u));
  return ok(c, { user_id: id, ses: { plan: s.limit, used_month: s.used, extra: s.ek, kalan: s.kalan } });
});

// 23.12 Ek hak ver (Berkay: "panelden arttıramıyorum, oradan arttırma alanı olmalı"): gövde {tur: "lb"|"vg", n: 1..1000 tam sayı}.
// Her planda (demo/basic/pro/enterprise). gen_usage ('lb_ek'|'vg_ek', 'u:<id>', 'lbe'|'vge') bakiyesine eklenir (hak-ek.js: aylık plan
// hakkı bitince düşer, ay dönümünde silinmez); toplam bakiye en çok EK_BAKIYE_MAX (aşarsa 400 bad_n, eklenmez). perm_log '<tur>_ek:+<n>'
// (aynı batch; perm_log yoksa günlüksüz). Gövde nesne değil 400 json, tur 400 bad_tur, n 400 bad_n; hedef bu sitenin kullanıcısı
// değil 404. Dönüş {user_id, tur, eklenen, hak: {linkedin_blog|video_gorsel: {used, limit, ek, kalan}}} (planCounts tek sorgu);
// hedef yönetici hesabıysa (user_perms admin, inceleme #5) {used, limit: null, ek, sinirsiz: true}; demo denemesi bittiyse trial_ended: true
// (kalan 0: ek hak plan değişene kadar kullanılamaz, panel uyarır).
const hakOzet = async (env, id, u, month = smcMonth()) => {
  const L = planLimits(u), { m, ek } = await planCounts(env.DB, month, id, u, L);
  const o = k => {
    if (L?.yonetici) return { used: m[k], limit: null, ek: ek[k], sinirsiz: true };
    const lim = L?.[KIND_NAME[k]] ?? 0;
    return { used: m[k], limit: lim, ek: ek[k], kalan: L?.trial_ended ? 0 : ayKalan(lim, m[k], ek[k]), ...(L?.trial_ended && { trial_ended: true }) };
  };
  return { linkedin_blog: o("lb"), video_gorsel: o("vg") };
};
// Hedef kullanıcı (bu sitenin) + _yonetici (plans.js YONETICI_SUTUN; user_perms yoksa sütunsuz)
async function hakHedef(env, id, site) {
  try { return await env.DB.prepare(`SELECT u.id, u.plan, u.plan_limits, u.created_at, ${YONETICI_SUTUN} FROM users u WHERE u.id = ? AND u.site = ?`).bind(id, site).first(); }
  catch (e) { if (!noTable(e)) throw e; return env.DB.prepare("SELECT id, plan, plan_limits, created_at FROM users WHERE id = ? AND site = ?").bind(id, site).first(); }
}
const hakTur = b => {
  need(b && typeof b === "object" && !Array.isArray(b), "json", 400);
  need(typeof b.tur === "string" && EK_TUR.includes(b.tur), "bad_tur", 400);
  return b.tur;
};
const smcAdminHakEk = adminRoute(async (c, id) => {
  const { env } = c, b = c.body, tur = hakTur(b);
  need(Number.isSafeInteger(b.n) && b.n >= 1 && b.n <= EK_MAX_EKLE, "bad_n", 400);
  const u = await hakHedef(env, id, c.site);
  need(u, "not_found", 404);
  const day = EK_GUN[tur], key = ekKey(id);
  // Bakiye tavanı koşullu eklemede (eşzamanlı eklemede de aşılmaz): satır dönmezse 400 bad_n, hiçbir şey yazılmaz. Günlük satırı
  // YALNIZ ekleme gerçekten yazıldıktan sonra (inceleme #4: aynı batch'te koşulsuz günlük, tavan aşımında hayalet "+N" bırakıyordu)
  const add = env.DB.prepare(`INSERT INTO gen_usage (day, key, kind, n) SELECT ?, ?, ?, ? WHERE ? <= ${EK_BAKIYE_MAX}
    ON CONFLICT(day, key) DO UPDATE SET n = gen_usage.n + excluded.n WHERE gen_usage.n + excluded.n <= ${EK_BAKIYE_MAX} RETURNING n`)
    .bind(day, key, EK_KIND[tur], b.n, b.n);
  const r = await add.all();
  need(r?.results?.length, "bad_n", 400);
  if (!MISSING.perm_log) {
    try { await env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, id, `${tur}_ek:+${b.n}`).run(); }
    catch (e) { if (!/no such table: perm_log\b/i.test(String(e?.message))) throw e; MISSING.perm_log = true; }
  }
  return ok(c, { user_id: id, tur, eklenen: b.n, hak: await hakOzet(env, id, u) });
});

// 23.12 Ek hak bakiyesini sıfırla (geri alma = sıfırla + yeniden ekle; negatif ekleme yok): gövde {tur}. Önceki bakiye 0 ise
// {already: true} (günlük yazılmaz). perm_log '<tur>_ek:sifir:<önceki>', granted 0 (aynı batch, silmeden önce). Hatalar hak-ek ile aynı.
const smcAdminHakEkSifirla = adminRoute(async (c, id) => {
  const { env } = c, tur = hakTur(c.body);
  const u = await hakHedef(env, id, c.site);
  need(u, "not_found", 404);
  const day = EK_GUN[tur], key = ekKey(id);
  const onceki = Number((await env.DB.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").bind(day, key).first())?.n) || 0;
  if (onceki <= 0) return ok(c, { user_id: id, tur, already: true, hak: await hakOzet(env, id, u) });
  const log = env.DB.prepare(`INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT ?, ?, '${tur}_ek:sifir:' || n, 0
    FROM gen_usage WHERE day = ? AND key = ? AND n > 0`).bind(c.user.id, id, day, key);
  const del = env.DB.prepare("DELETE FROM gen_usage WHERE day = ? AND key = ? RETURNING n").bind(day, key);
  const r = await batchOr(env, "perm_log", ed => ed ? [log, del] : [del]);
  const silinen = Number(r?.[r.length - 1]?.results?.[0]?.n) || 0;
  return ok(c, { user_id: id, tur, sifirlanan: silinen, hak: await hakOzet(env, id, u) });
});

// F18-8 Viral hakkı ver (elle; ödeme sonrası 1 iş günü): gövde {adet 1..100, tur "vr"|"vp", son_kullanma? "YYYY-MM-DD"} — son kullanma
// İstanbul günü (o gün dahil geçerli), yoksa bugün + 12 ay; geçmiş, takvimde olmayan ya da 36 aydan uzak tarih 400 bad_tarih.
// Hedef bu sitenin kullanıcısı değilse 404. aivideo_bakiye'ye kaynak 'elle' satırı (0044 yoksa 503 not_ready); perm_log'a
// 'viral:+<adet>:<tur>' (aynı batch'te; perm_log yoksa günlüksüz). Dönüş {user_id, bakiye_id, son_kullanma, viral: viralDurum}.
const smcAdminViralVer = adminRoute(async (c, id) => {
  const { env } = c, b = c.body, now = Date.now();
  need(b && typeof b === "object" && !Array.isArray(b), "json", 400);
  need(Number.isSafeInteger(b.adet) && b.adet >= 1 && b.adet <= VIRAL_VER_MAX, "bad_adet", 400);
  need(typeof b.tur === "string" && VIRAL_TUR.includes(b.tur), "bad_tur", 400);
  const sk = sonKullanma(b.son_kullanma, now);
  need(sk, "bad_tarih", 400);
  const u = await env.DB.prepare("SELECT id, plan, plan_limits, created_at FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(u, "not_found", 404);
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, id, `viral:+${b.adet}:${b.tur}`);
  const add = env.DB.prepare(`INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, created_at, son_kullanma) VALUES (?, ?, ?, ?, 'elle', ?, ?)
    RETURNING id`).bind(id, b.tur, b.adet, b.adet, now, sk.ms);
  const r = await batchOr(env, "perm_log", ed => ed ? [log, add] : [add]);
  const bid = r?.[r.length - 1]?.results?.[0]?.id ?? null;
  const v = await viralDurum(env.DB, u, planLimits(u), now);
  return ok(c, { user_id: id, bakiye_id: bid, son_kullanma: sk.gun, viral: v });
});

// Yönetim panelinden tek form kaydını silme (KVKK silme talebi vb.): yalnız smc'nin form sitelerindeki (sites.js submitSites)
// kayıt; başka sitenin kaydı yokmuş gibi 404. Silme perm_log'a yazılır ('submission_delete:<id>', user_id = işlemi yapan
// yönetici: kayıt bir kullanıcıya bağlı değil; yönetici hesabını silse de satır kalır, deleteAccount bu satırları atlar).
// perm_log tablosu yoksa yalnız silinir. Panel özeti (smcAdminHome del_log) son 100 silmeyi gösterir.
const smcAdminSubmissionDelete = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404); // brandcorner yönetimi routeAllowed'dan geçse de bu uç yalnız smc'nin
  const { env } = c, sites = submitSites(c);
  const row = await env.DB.prepare("SELECT id FROM submissions WHERE id = ? AND site IN (SELECT value FROM json_each(?))").bind(id, sites).first();
  need(row, "not_found", 404);
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, c.user.id, `submission_delete:${id}`);
  const del = env.DB.prepare("DELETE FROM submissions WHERE id = ? AND site IN (SELECT value FROM json_each(?))").bind(id, sites);
  await batchOr(env, "perm_log", ed => ed ? [log, del] : [del]);
  return ok(c, { id });
});

// 01.12 yönetimden hesap silme (yalnız smc). Kendi hesabı 400 self (Hesap sayfasından şifreyle silinir), başka yönetici 400 admin
// (önce yetkisi alınır), bu sitede yoksa 404. Silme deleteAccount ile aynı (purgeUser: bağlı hesaplar koparılır, bütün satırlar).
// perm_log'a 'user_delete:<id>' (user_id = silen yönetici; satır kalır). Silinen kullanıcının IP'si yasaklanmaz (ayrı uç).
const smcAdminDelete = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  need(id !== c.user.id, "self", 400);
  const target = await env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target, "not_found", 404);
  const admin = await env.DB.prepare("SELECT 1 FROM user_perms WHERE user_id = ? AND perm = 'admin'").bind(id).first();
  need(!admin, "admin", 400);
  await env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, c.user.id, `user_delete:${id}`)
    .run().catch(e => { if (!noTable(e)) throw e; });
  if (!(await abonelikIptalHesap(env, id))) throw new Bad("abonelik_iptal_edilemedi", 409);
  await purgeUser(env, c.site, target);
  return ok(c, { id });
});

// 01.12 yönetimden doğrulama e-postasını yeniden gönderme (yalnız smc). Bekleyen adres değişikliği varsa yeni adrese, yoksa
// doğrulanmamış hesabın adresine (verifyResend ile aynı seçim). Doğrulanmış hesap {already: true}. Yönetici gönderimi kullanıcının
// saatlik/günlük sınırına (verifySlot) takılmaz. Gönderim beklenir: SMTP hatası 502 mail_failed + detail (adres gizli); sonuç mail_log'da.
const smcAdminVerifyResend = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  const target = await env.DB.prepare("SELECT id, site, email, name, lang, email_verified FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target, "not_found", 404);
  const pending = await pendingRow(env, target);
  const to = pending?.email || (target.email_verified === 0 ? target.email : null);
  if (!to) return ok(c, { already: true });
  if (!smtpReady(env)) throw new Bad("mail", 503);
  try { await verifyIssue(c, target, to, target.lang); }
  catch (e) {
    if (e instanceof Bad || missingSchema(e)) throw e;
    console.error("admin verify mail", noEmail(e?.message || e));
    return reply({ ok: false, error: "mail_failed", detail: noEmail(e?.message || e) }, 502, c.origin);
  }
  return ok(c, { sent: true, ...(pending && { pending_email: true }) });
});

// 01.12 IP yasağı (yalnız smc; 0024 ip_bans). :id kullanıcı; gövde {ip?, reason?}. ip verilmezse kullanıcının son bilinen IP'si:
// kayıt formu satırı (submissions /kayit), yoksa son giriş/doğrulama denemesi (auth_attempts). Bulunamazsa 400 no_ip, biçim bozuksa
// 400 bad_ip, yöneticinin kendi IP'si 400 self_ip. Yasak tam IP'dir; index modülü kapısı (smcIpBanned) /auth, /app, /gen, /publish
// isteklerini 403 banned ile keser (yönetim uçları hariç). perm_log'a 'ip_ban:<ip>' (user_id = yönetici).
const IP_OK = n => (V4.test(n) && n.split(".").every(o => +o <= 255)) || /^([0-9a-f]{4}:){7}[0-9a-f]{4}$/.test(n);
const smcAdminIpBan = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c, b = c.body || {};
  const target = await env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target, "not_found", 404);
  let ip;
  if (b.ip !== undefined && b.ip !== null && b.ip !== "") {
    ip = normIp(String(b.ip).slice(0, 64));
    need(IP_OK(ip), "bad_ip", 400);
  } else {
    ip = (await env.DB.prepare("SELECT ip FROM submissions WHERE site IN (SELECT value FROM json_each(?)) AND page = '/kayit' AND instr(fields, ?) > 0 ORDER BY id DESC LIMIT 1")
      .bind(submitSites(c), JSON.stringify(["E-posta", target.email])).first())?.ip
      || (await env.DB.prepare("SELECT ip FROM auth_attempts WHERE email IN (?, ?) ORDER BY id DESC LIMIT 1").bind(target.email, `#${id}`).first())?.ip;
    ip = ip ? normIp(ip) : null;
    need(ip && IP_OK(ip), "no_ip", 400);
  }
  need(ip !== normIp(c.ip), "self_ip", 400);
  const reason = typeof b.reason === "string" ? b.reason.trim().slice(0, 200) || null : null;
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT ?, ?, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM ip_bans WHERE ip = ?)")
    .bind(c.user.id, c.user.id, `ip_ban:${ip}`, ip);
  const ins = env.DB.prepare("INSERT OR IGNORE INTO ip_bans (ip, reason, actor_id, user_id) VALUES (?, ?, ?, ?)").bind(ip, reason, c.user.id, id);
  await batchOr(env, "perm_log", ed => ed ? [log, ins] : [ins]);
  const ban = await env.DB.prepare("SELECT id, ip, reason, created_at, user_id FROM ip_bans WHERE ip = ?").bind(ip).first();
  return ok(c, { ban: { ...ban, email: target.email, actor_email: c.user.email } });
});

// 01.12 yönetimden şifre yenileme e-postası (yalnız smc): kullanıcının "Şifremi unuttum" e-postasının aynısı (yeni bağlantı eskisini
// geçersiz kılar, RESET_MINUTES geçerli). Kullanıcının saatlik sınırına (FORGOT_EMAIL_MAX) takılmaz. Kapalı hesap 400 disabled
// (bağlantı zaten çalışmaz). Gönderim beklenir: hata 502 mail_failed + detail (adres gizli); sonuç mail_log 'reset'.
const smcAdminResetSend = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  const target = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target && roleAllowed(c.site, target.role), "not_found", 404);
  need(!target.disabled_at, "disabled", 400);
  if (!smtpReady(env)) throw new Bad("mail", 503);
  try { await resetIssue(c, target, target.lang); }
  catch (e) {
    if (e instanceof Bad || missingSchema(e)) throw e;
    console.error("admin reset mail", noEmail(e?.message || e));
    return reply({ ok: false, error: "mail_failed", detail: noEmail(e?.message || e) }, 502, c.origin);
  }
  await env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, c.user.id, `reset_send:${id}`)
    .run().catch(e => { if (!noTable(e)) throw e; });
  return ok(c, { sent: true });
});

// 01.12 hesap kapatma / açma (yalnız smc; 0025 users.disabled_at). Kapatma: veriler kalır; açık oturumlar ve sıfırlama jetonları
// silinir, giriş 403 disabled, şifremi unuttum e-postası gitmez. Kendi hesabı 400 self, başka yönetici 400 admin (silme gibi), zaten
// kapalıysa {already: true}. Açma disabled_at'i boşaltır (oturum açmak için kullanıcı yeniden girer). perm_log 'user_disable:<id>' /
// 'user_enable:<id>' (user_id = yönetici). IP yasağı ayrı uç (ipban).
const smcAdminDisable = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  need(id !== c.user.id, "self", 400);
  const target = await env.DB.prepare("SELECT id, disabled_at FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target, "not_found", 404);
  if (target.disabled_at === undefined) throw new Bad("not_ready", 503);
  if (target.disabled_at) return ok(c, { id, already: true, disabled_at: target.disabled_at });
  const admin = await env.DB.prepare("SELECT 1 FROM user_perms WHERE user_id = ? AND perm = 'admin'").bind(id).first();
  need(!admin, "admin", 400);
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 0)").bind(c.user.id, c.user.id, `user_disable:${id}`);
  const upd = [
    env.DB.prepare("UPDATE users SET disabled_at = datetime('now') WHERE id = ? AND site = ? AND disabled_at IS NULL").bind(id, c.site),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(id),
    // Bekleyen e-posta değiştirme bağlantısı da düşsün; kapalı hesabın adresi değişmesin.
    env.DB.prepare("DELETE FROM email_verifications WHERE user_id = ?").bind(id),
  ];
  await batchOr(env, "perm_log", ed => ed ? [log, ...upd] : upd);
  const row = await env.DB.prepare("SELECT disabled_at FROM users WHERE id = ?").bind(id).first();
  return ok(c, { id, disabled_at: row?.disabled_at });
});

const smcAdminEnable = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  const target = await env.DB.prepare("SELECT id, disabled_at FROM users WHERE id = ? AND site = ?").bind(id, c.site).first();
  need(target, "not_found", 404);
  if (target.disabled_at === undefined) throw new Bad("not_ready", 503);
  if (!target.disabled_at) return ok(c, { id, already: true });
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 1)").bind(c.user.id, c.user.id, `user_enable:${id}`);
  const upd = env.DB.prepare("UPDATE users SET disabled_at = NULL WHERE id = ? AND site = ?").bind(id, c.site);
  await batchOr(env, "perm_log", ed => ed ? [log, upd] : [upd]);
  return ok(c, { id });
});

// IP yasağını kaldırma: :id ip_bans.id; yoksa 404. perm_log'a 'ip_unban:<ip>'.
const smcAdminIpUnban = adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  const { env } = c;
  const row = await env.DB.prepare("SELECT id, ip FROM ip_bans WHERE id = ?").bind(id).first();
  need(row, "not_found", 404);
  const log = env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 0)").bind(c.user.id, c.user.id, `ip_unban:${row.ip}`);
  const del = env.DB.prepare("DELETE FROM ip_bans WHERE id = ?").bind(id);
  await batchOr(env, "perm_log", ed => ed ? [log, del] : [del]);
  return ok(c, { id });
});

// ---- F2 Maliyet sekmesi (0036 llm_usage/llm_price/llm_ayar/llm_ayar_log; göç yok) ----
// GET admin/cost, POST admin/cost-price, POST admin/cost-ayar (APP_RE üç parçalı yol taşımaz → tireli son parça; SMC_EXTRA).
// Toplama tamamen SQL'de (GROUP BY): her llm_usage satırına, gecerli_gun ≤ day olan en yeni llm_price satırı bağlanır;
// µUSD = tok_in·in + tok_out·out + cache_read·cr + cache_w5m·cw5 + cache_w1h·cw1h (fiyatlar USD/MTok → 1 token × 1 = 1 µUSD).
// Fiyatı olmayan satırın µUSD'si NULL: grup toplamı fiyatlı satırlarla sınırlı, fiyatsız çağrılar 'fiyatsiz' sayacında;
// grupta hiç fiyatlı satır yoksa usd null (arayüz "—"). day Europe/Istanbul günüdür; tz=utc yalnız etikettir, dönüşüm yapılmaz.
// Tablo yoksa 503 migration_pending. Yazma uçları yalnız https://app.socialmediacorner.co kökeninden ve application/json ile.
const COST_ORIGIN = "https://app.socialmediacorner.co";
const COST_MAX_GUN = 92, COST_USER_TOP = 50, COST_LOG_TOP = 20;
export const AIVIDEO_MODELLER = Object.freeze(["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"]);
const COST_MODEL_RE = /^claude-[a-z0-9.-]{1,60}$/;
const COST_GUN_RE = /^\d{4}-\d{2}-\d{2}$/;
const KONTROL_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
const costRoute = fn => adminRoute(async (c, id) => {
  if (c.site !== SMC_APP) throw new Bad("not_found", 404);
  try { return await fn(c, id); } catch (e) { if (missingSchema(e)) throw new Bad("migration_pending", 503); throw e; }
});
const istGun = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);
const gunEkle = (g, d) => new Date(Date.parse(g + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
// Takvimde olmayan gün (2026-13-01 NaN, 2026-02-30 kayar) false; NaN'da toISOString RangeError atacağı için önce sonluluk
const gunGecerli = g => {
  if (typeof g !== "string" || !COST_GUN_RE.test(g)) return false;
  const t = Date.parse(g + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === g;
};
// Fiyatlı satırlar (r): musd = µUSD, tmusd = net önbellek tasarrufu µUSD (okuma indirimi − yazma primi); fiyat yoksa ikisi de NULL
const costCte = where => `WITH r AS (SELECT l.day, l.user_id, l.site, l.feature, l.model, l.n, l.n_fail, l.tok_in, l.tok_out,
  l.cache_read, l.cache_w5m, l.cache_w1h, l.ms,
  l.tok_in * p.in_per_m + l.tok_out * p.out_per_m + l.cache_read * p.cr_per_m + l.cache_w5m * p.cw5_per_m + l.cache_w1h * p.cw1h_per_m musd,
  l.cache_read * (p.in_per_m - p.cr_per_m) - l.cache_w5m * (p.cw5_per_m - p.in_per_m) - l.cache_w1h * (p.cw1h_per_m - p.in_per_m) tmusd
  FROM llm_usage l LEFT JOIN llm_price p ON p.model = l.model
    AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
  WHERE ${where})`;
const COST_AGG = `SUM(r.n) n, SUM(r.n_fail) n_fail, SUM(r.tok_in) tok_in, SUM(r.tok_out) tok_out, SUM(r.cache_read) cache_read,
  SUM(r.cache_w5m) cache_w5m, SUM(r.cache_w1h) cache_w1h, SUM(r.ms) ms, SUM(r.musd) musd, SUM(r.tmusd) tmusd,
  SUM(CASE WHEN r.musd IS NULL THEN r.n ELSE 0 END) fiyatsiz`;
// µUSD → USD; satır yoksa 0, satır var ama hiçbiri fiyatlı değilse null
const usdOf = (musd, n) => (!n ? 0 : musd == null ? null : musd / 1e6);
const aggOut = a => ({
  n: a.n || 0, n_fail: a.n_fail || 0, tok_in: a.tok_in || 0, tok_out: a.tok_out || 0, cache_read: a.cache_read || 0,
  cache_w5m: a.cache_w5m || 0, cache_w1h: a.cache_w1h || 0, cache_write: (a.cache_w5m || 0) + (a.cache_w1h || 0), ms: a.ms || 0,
  usd: usdOf(a.musd, a.n), tasarruf_usd: usdOf(a.tmusd, a.n), fiyatsiz: a.fiyatsiz || 0,
});
const priceOut = p => ({ model: p.model, gecerli_gun: p.gecerli_gun, in: p.in_per_m, out: p.out_per_m, cache_read: p.cr_per_m,
  cache_write_5m: p.cw5_per_m, cache_write_1h: p.cw1h_per_m, kaynak: p.kaynak, updated_at: p.updated_at });
const ayarOf = rows => Object.fromEntries(rows.map(r => [r.anahtar, { deger: r.deger, updated_at: r.updated_at }]));

// ?from&to (YYYY-MM-DD, İstanbul günü; varsayılan son 30 gün), grup=gun|ay, tz=ist|utc (etiket), site=<host>, user=<id> (0 dahil)
function costQuery(c) {
  const q = c.query, bugun = istGun();
  const to = q.to || bugun;
  need(gunGecerli(to), "date", 400); // varsayılan from, to'dan hesaplanır: önce to doğrulanır (gunEkle geçersiz günde atar)
  const from = q.from || gunEkle(to, -29);
  need(gunGecerli(from), "date", 400);
  need(from <= to, "range", 400);
  need((Date.parse(to) - Date.parse(from)) / 864e5 + 1 <= COST_MAX_GUN, "range", 400);
  const grup = q.grup || "gun", tz = q.tz || "ist", site = q.site || "";
  need(grup === "gun" || grup === "ay", "grup", 400);
  need(tz === "ist" || tz === "utc", "tz", 400);
  need(site === "" || /^[a-z0-9.-]{1,100}$/.test(site), "site", 400);
  const u = q.user ?? "";
  need(u === "" || /^(0|[1-9]\d{0,15})$/.test(u), "user", 400);
  return { from, to, grup, tz, site, user: u === "" ? null : Number(u), bugun };
}

const YONETIM_UID = "(SELECT up.user_id FROM user_perms up WHERE up.perm = 'admin')";  // aivideo.js TAVAN_SQL ile aynı küme
const smcAdminCost = costRoute(async c => {
  const { env } = c, f = costQuery(c);
  const where = `l.day BETWEEN ? AND ?${f.site ? " AND l.site = ?" : ""}`, args = [f.from, f.to, ...(f.site ? [f.site] : [])];
  const all = (sql, ...a) => listAll(env, sql, ...a);
  // Kullanıcı satırına tıklanınca: yalnız o kullanıcının özellik kırılımı (tek sorgu)
  if (f.user !== null) {
    const [rows, kim] = await Promise.all([
      all(`${costCte(`${where} AND l.user_id = ?`)} SELECT r.feature, ${COST_AGG} FROM r GROUP BY r.feature ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC`, ...args, f.user),
      f.user ? env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND site = ?").bind(f.user, c.site).first() : null,
    ]);
    return ok(c, { from: f.from, to: f.to, user: { id: f.user, email: kim?.email ?? null }, by_feature: rows.map(r => ({ feature: r.feature, ...aggOut(r) })) });
  }
  // KPI dönemleri tarih süzgecinden bağımsız (site süzgeci uygulanır): bugün, bu ay, geçen ay; tavan doluluğu bütün sitelerin
  // bugünkü aivideo_* toplamı (tavan yalnız AI video çağrılarına uygulanır)
  const ayBas = f.bugun.slice(0, 8) + "01", gecenBas = gunEkle(ayBas, -1).slice(0, 8) + "01";
  const sf = f.site ? "r.site = ? AND " : "", sa = f.site ? [f.site] : [];
  const [totals, byDay, byFeature, byModel, byUser, userSay, byPlan, bySite, fiyatsiz, donem, prices, ayar, log, yaratici] = await Promise.all([
    all(`${costCte(where)} SELECT ${COST_AGG} FROM r`, ...args),
    all(`${costCte(where)} SELECT ${f.grup === "ay" ? "substr(r.day, 1, 7)" : "r.day"} gun, r.feature, ${COST_AGG} FROM r GROUP BY 1, 2 ORDER BY 1, 2`, ...args),
    all(`${costCte(where)} SELECT r.feature, ${COST_AGG} FROM r GROUP BY r.feature ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC`, ...args),
    all(`${costCte(where)} SELECT r.model, ${COST_AGG} FROM r GROUP BY r.model ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC`, ...args),
    all(`${costCte(where)} SELECT r.user_id, (SELECT u.email FROM users u WHERE u.id = r.user_id AND u.site = ?) email, ${COST_AGG}
      FROM r GROUP BY r.user_id ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC, r.user_id LIMIT ${COST_USER_TOP}`, ...args, c.site),
    all(`${costCte(where)} SELECT COUNT(DISTINCT r.user_id) k FROM r`, ...args),
    // Plan kullanıcının bugünkü planıdır (geçmiş plan tutulmaz); user 0 ve başka sitenin kullanıcısı "yok"
    all(`${costCte(where)} SELECT COALESCE(u.plan, 'yok') plan, COUNT(DISTINCT r.user_id) kullanici, ${COST_AGG}
      FROM r LEFT JOIN users u ON u.id = r.user_id AND u.site = ? GROUP BY 1 ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC`, ...args, c.site),
    all(`${costCte(where)} SELECT r.site, ${COST_AGG} FROM r GROUP BY r.site ORDER BY COALESCE(SUM(r.musd), -1) DESC, SUM(r.n) DESC`, ...args),
    all(`${costCte(where)} SELECT r.model, SUM(r.n) n FROM r WHERE r.musd IS NULL GROUP BY r.model ORDER BY SUM(r.n) DESC`, ...args),
    all(`${costCte("l.day BETWEEN ? AND ?")} SELECT
      SUM(CASE WHEN ${sf}r.day = ? THEN r.musd END) bugun_m, SUM(CASE WHEN ${sf}r.day = ? THEN r.n ELSE 0 END) bugun_n,
      SUM(CASE WHEN ${sf}r.day >= ? THEN r.musd END) ay_m, SUM(CASE WHEN ${sf}r.day >= ? THEN r.n ELSE 0 END) ay_n,
      SUM(CASE WHEN ${sf}r.day < ? THEN r.musd END) gecen_m, SUM(CASE WHEN ${sf}r.day < ? THEN r.n ELSE 0 END) gecen_n,
      SUM(CASE WHEN r.day = ? AND ${tavanOzellikSql("r")} THEN r.musd END) av_m,
      SUM(CASE WHEN r.day = ? AND ${tavanOzellikSql("r")} THEN r.n ELSE 0 END) av_n,
      SUM(CASE WHEN r.day = ? AND ${tavanOzellikSql("r")} AND r.user_id IN ${YONETIM_UID} THEN r.musd END) av_y_m,
      SUM(CASE WHEN r.day = ? AND ${tavanOzellikSql("r")} AND r.user_id IN ${YONETIM_UID} THEN r.n ELSE 0 END) av_y_n FROM r`,
    gecenBas, f.bugun, ...sa, f.bugun, ...sa, f.bugun, ...sa, ayBas, ...sa, ayBas, ...sa, ayBas, ...sa, ayBas, f.bugun, f.bugun, f.bugun, f.bugun),
    all("SELECT model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at FROM llm_price ORDER BY model, gecerli_gun DESC"),
    all("SELECT anahtar, deger, updated_at FROM llm_ayar ORDER BY anahtar"),
    all(`SELECT g.id, g.ts, g.admin_id, (SELECT u.email FROM users u WHERE u.id = g.admin_id) admin_email, g.alan, g.eski, g.yeni
      FROM llm_ayar_log g ORDER BY g.ts DESC, g.id DESC LIMIT ${COST_LOG_TOP}`),
    // F11c §2.6 "Yaratıcı" kartı: son 7/30 gün (tarih ve site süzgecinden bağımsız). 0039 yoksa null, sekmenin kalanı çalışır.
    yaraticiMaliyet(env.DB, f.bugun).catch(e => { if (missingSchema(e)) return null; throw e; }),
  ]);
  const d = donem[0] || {}, ayGun = new Date(Date.UTC(+f.bugun.slice(0, 4), +f.bugun.slice(5, 7), 0)).getUTCDate(), gunNo = +f.bugun.slice(8, 10);
  const buAy = usdOf(d.ay_m, d.ay_n);
  return ok(c, {
    from: f.from, to: f.to, grup: f.grup, site: f.site, tz: f.tz, gun_tz: "Europe/Istanbul",
    ...(f.tz === "utc" && { tz_not: "Günler Europe/Istanbul gününe göre kaydedilir; UTC seçimi yalnız etikettir, veriler dönüştürülmez." }),
    bugun_gun: f.bugun,
    donem: {
      bugun: usdOf(d.bugun_m, d.bugun_n), bugun_n: d.bugun_n || 0, bu_ay: buAy, bu_ay_n: d.ay_n || 0,
      gecen_ay: usdOf(d.gecen_m, d.gecen_n), gecen_ay_n: d.gecen_n || 0,
      // Ay sonu tahmini: bu ayın ortalama günlük maliyeti × ayın gün sayısı (bugün tam gün sayılır)
      ay_sonu_tahmin: buAy == null ? null : buAy / gunNo * ayGun, ay_gun: ayGun, ay_gecen_gun: gunNo,
      aivideo_bugun: usdOf(d.av_m, d.av_n),
      // 18.12 ayrı havuz (aivideo.js tavanDurum): yönetim (user_perms admin) satırları tavan × KAT ile ayrı ölçülür; aivideo_bugun toplam kalır
      aivideo_bugun_yonetim: usdOf(d.av_y_m, d.av_y_n), aivideo_yonetim_kat: AV.YONETIM_TAVAN_KAT,
    },
    totals: aggOut(totals[0] || {}),
    by_day: byDay.map(r => ({ gun: r.gun, feature: r.feature, ...aggOut(r) })),
    by_feature: byFeature.map(r => ({ feature: r.feature, ...aggOut(r) })),
    by_model: byModel.map(r => ({ model: r.model, ...aggOut(r) })),
    by_user: byUser.map(r => ({ user_id: r.user_id, email: r.user_id ? r.email ?? null : null, ...aggOut(r) })),
    user_sayi: userSay[0]?.k || 0,
    by_plan: byPlan.map(r => ({ plan: r.plan, kullanici: r.kullanici, ...aggOut(r) })),
    by_site: bySite.map(r => ({ site: r.site, ...aggOut(r) })),
    fiyatsiz_modeller: fiyatsiz.map(r => ({ model: r.model, n: r.n })),
    prices: prices.map(priceOut),
    ayar: ayarOf(ayar),
    log,
    aivideo_modeller: AIVIDEO_MODELLER,
    // F18-9: TTS model beyaz listesi + A/B kartı (açık yuvalar; vid dönmez)
    tts_modeller: TTS_MODELLER,
    tts_ab: { max_metin: TTS_AB_MAX, gunluk: TTS_AB_GUN, modeller_varsayilan: TTS_AB_VARSAYILAN, sesler: ttsSesler(env).map(v => ({ id: v.id, ad: v.ad, dil: v.dil, cok: v.cok })) },
    yaratici,
    yaratici_dipnot: YARATICI_DIPNOT,
  });
});

// Yazma uçlarının ortak kapısı: tam köken + JSON içerik türü
const costYazma = c => {
  need(c.origin === COST_ORIGIN, "origin", 403);
  need(/^application\/json(\s*;|$)/i.test(c.ctype || ""), "content_type", 415);
};
const sayiIn = (v, min, max) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

// {model, in, out, cache_read, cache_write_5m, cache_write_1h, kaynak, gecerli_gun?}: gecerli_gun varsayılan bugün (İstanbul). Aynı gün
// yeniden girilirse aynı satır (model, gün) güncellenir; önceki günlerin satırları değişmez. İz: alan 'price:<model>', eski = o güne
// kadarki geçerli fiyat. Geriye tarih (COST_ILK_GUN = F1 ölçümünün canlı günü ≤ gün < bugün) yalnız modelin o güne kadar hiç fiyatı
// yoksa kabul edilir (409 gecerli_gun_dolu): yalnız fiyatsız kalmış günleri doldurur, fiyatlanmış bir günün maliyetini değiştiremez.
const COST_ILK_GUN = "2026-12-14";
const PRICE_ALAN = [["in", "in_per_m"], ["out", "out_per_m"], ["cache_read", "cr_per_m"], ["cache_write_5m", "cw5_per_m"], ["cache_write_1h", "cw1h_per_m"]];
// ---- F18-14 GET admin/cost-paket?limit=50 (0049; tablo yoksa 503 migration_pending) ----
// siparisler: paket_siparis son N (tüm durumlar; hata satırları iade takibi için görünür). ek: Viral ek paket abonelikleri
// (abonelik tur='viral', bekliyor hariç) + yenilenen dönem sayısı (aivideo_bakiye odeme_ref 'ek:<ref>:%'). toplam_30g: son 30 gün
// ödenmiş (test hariç) paket tutarı + ek paket dönemleri (para birimine göre kuruş/cent) ve vr/vp adet. token_hash/fatura/conv_id/iyz_odeme_ref dönmez;
// odenen (iyzico'nun bildirdiği ödenen tutar) dolu bir hata satırı iade takibi ister.
const PAKET_LIMIT_MAX = 200;
const smcAdminCostPaket = costRoute(async c => {
  const { env } = c, ham = c.query.limit ?? "";
  need(ham === "" || /^[1-9]\d{0,3}$/.test(ham), "limit", 400);
  const limit = ham === "" ? 50 : Math.min(PAKET_LIMIT_MAX, Number(ham));
  const [sip, ek, top, ekTop] = await Promise.all([
    listAll(env, `SELECT s.id, s.user_id, u.email, s.paket, s.tur, s.adet, s.tutar, s.para, s.durum, s.test, s.hata_kod, s.odenen, s.created_at
      FROM paket_siparis s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.id DESC LIMIT ?`, limit),
    listAll(env, `SELECT a.user_id, u.email, a.durum, a.para, a.donem_bitis, a.created_at,
      (SELECT count(*) FROM aivideo_bakiye b WHERE a.iyz_abonelik_ref IS NOT NULL AND b.odeme_ref LIKE 'ek:' || a.iyz_abonelik_ref || ':%') AS donem_sayisi
      FROM abonelik a LEFT JOIN users u ON u.id = a.user_id WHERE a.tur = 'viral' AND a.durum <> 'bekliyor' ORDER BY a.id DESC LIMIT ?`, limit),
    listAll(env, `SELECT para, tur, SUM(tutar) AS t, SUM(adet) AS n FROM paket_siparis WHERE durum = 'odendi' AND test = 0
      AND created_at > datetime('now', '-30 days') GROUP BY para, tur`),
    listAll(env, `SELECT para, SUM(tutar) AS t, SUM(adet) AS n FROM aivideo_bakiye WHERE kaynak = 'odeme' AND odeme_ref LIKE 'ek:%'
      AND created_at > ? GROUP BY para`, Date.now() - 30 * 864e5),
  ]);
  const toplam = { TRY: 0, USD: 0, adet_vr: 0, adet_vp: 0 };
  for (const r of top) {
    if (r.para in toplam) toplam[r.para] += Number(r.t) || 0;
    if (r.tur === "vr" || r.tur === "vp") toplam["adet_" + r.tur] += Number(r.n) || 0;
  }
  for (const r of ekTop) { if (r.para in toplam) toplam[r.para] += Number(r.t) || 0; toplam.adet_vr += Number(r.n) || 0; }
  return ok(c, {
    siparisler: sip.map(r => ({ id: r.id, user_id: r.user_id, email: r.email ?? null, paket: r.paket, tur: r.tur, adet: r.adet, tutar: r.tutar,
      para: r.para, durum: r.durum, test: r.test === 1, hata_kod: r.hata_kod ?? null, odenen: r.odenen ?? null, created_at: r.created_at })),
    ek: ek.map(r => ({ user_id: r.user_id, email: r.email ?? null, durum: r.durum, para: r.para, donem_bitis: r.donem_bitis ?? null,
      created_at: r.created_at, donem_sayisi: r.donem_sayisi || 0 })),
    toplam_30g: toplam,
  });
});

// S fazı izleme: GET admin/kutuphane (yalnız yönetici + SMC; sorgular admin-kutuphane.js)
const smcAdminKutuphane = costRoute(async c => ok(c, await kutuphaneKullanim(c.env, c.site)));

const smcAdminCostPrice = costRoute(async c => {
  costYazma(c);
  const { env } = c, b = c.body, model = b.model;
  need(typeof model === "string" && (COST_MODEL_RE.test(model) || AIVIDEO_MODELLER.includes(model)), "model", 400);
  for (const [k] of PRICE_ALAN) need(sayiIn(b[k], 0, 1000), k, 400);
  const kaynak = b.kaynak ?? "";
  need(typeof kaynak === "string" && kaynak.length <= 120 && !KONTROL_RE.test(kaynak), "kaynak", 400);
  const bugun = istGun(), ts = Date.now(), gun = b.gecerli_gun ?? bugun;
  need(gunGecerli(gun) && gun <= bugun && (gun === bugun || gun >= COST_ILK_GUN), "gecerli_gun", 400);
  const eski = await env.DB.prepare(`SELECT model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at
    FROM llm_price WHERE model = ? AND gecerli_gun <= ? ORDER BY gecerli_gun DESC LIMIT 1`).bind(model, gun).first();
  need(gun === bugun || !eski, "gecerli_gun_dolu", 409);
  const yeni = { model, gecerli_gun: gun, in_per_m: b.in, out_per_m: b.out, cr_per_m: b.cache_read, cw5_per_m: b.cache_write_5m, cw1h_per_m: b.cache_write_1h, kaynak: kaynak.trim(), updated_at: ts };
  const iz = p => JSON.stringify({ gecerli_gun: p.gecerli_gun, in: p.in_per_m, out: p.out_per_m, cache_read: p.cr_per_m, cache_write_5m: p.cw5_per_m, cache_write_1h: p.cw1h_per_m, kaynak: p.kaynak });
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (model, gecerli_gun) DO UPDATE SET in_per_m = excluded.in_per_m, out_per_m = excluded.out_per_m,
      cr_per_m = excluded.cr_per_m, cw5_per_m = excluded.cw5_per_m, cw1h_per_m = excluded.cw1h_per_m, kaynak = excluded.kaynak, updated_at = excluded.updated_at`)
      .bind(model, gun, yeni.in_per_m, yeni.out_per_m, yeni.cr_per_m, yeni.cw5_per_m, yeni.cw1h_per_m, yeni.kaynak, ts),
    env.DB.prepare("INSERT INTO llm_ayar_log (ts, admin_id, alan, eski, yeni) VALUES (?, ?, ?, ?, ?)").bind(ts, c.user.id, `price:${model}`, eski ? iz(eski) : null, iz(yeni)),
  ]);
  return ok(c, { price: priceOut(yeni) });
});

// {kur_try? 1–1000, gunluk_usd_tavan? 0–10000, aivideo_model? beyaz liste}: verilen alanlar UPSERT; değeri gerçekten değişen her alan için iz
const AYAR_KURAL = {
  kur_try: v => sayiIn(v, 1, 1000),
  gunluk_usd_tavan: v => sayiIn(v, 0, 10000),
  aivideo_model: v => typeof v === "string" && AIVIDEO_MODELLER.includes(v),
  // F14-2: Pexels gerçek video klip (yalnız yönetim + yaratıcı + istekte klip:true); 0/yok = kapalı
  aivideo_klip: v => v === 0 || v === 1,
  // F18-9: ElevenLabs TTS modeli (generate.js ttsModelSec; yok = v2). tts_model_viral yalnız viral mod isteğinde öncelikli.
  // "" / null = anahtarı sil (AYAR_SILINIR: varsayılana / genel ayara dönüş)
  tts_model: v => v === "" || v === null || (typeof v === "string" && TTS_MODELLER.includes(v)),
  tts_model_viral: v => v === "" || v === null || (typeof v === "string" && TTS_MODELLER.includes(v)),
  // F13-2a puandan öğrenme bayrakları (aivideo-puan-ogren.js; 0 = kapalı, tavanDurum okur, F13-2a'da hiçbir yol kullanmaz)
  ...BAYRAK_KURAL,
};
// F18-9: bu anahtarlarda "" / null = llm_ayar satırını sil (log yeni = null); satır yoksa değişiklik sayılmaz
const AYAR_SILINIR = new Set(["tts_model", "tts_model_viral"]);
const smcAdminCostAyar = costRoute(async c => {
  costYazma(c);
  const { env } = c, b = c.body;
  const alanlar = Object.keys(AYAR_KURAL).filter(k => b[k] !== undefined);
  need(alanlar.length, "empty", 400);
  for (const k of alanlar) need(AYAR_KURAL[k](b[k]), k, 400);
  const eski = ayarOf(await listAll(env, "SELECT anahtar, deger, updated_at FROM llm_ayar WHERE anahtar IN (SELECT value FROM json_each(?))", JSON.stringify(alanlar)));
  const sil = k => AYAR_SILINIR.has(k) && (b[k] === "" || b[k] === null);
  const ts = Date.now(), degisen = alanlar.filter(k => sil(k) ? eski[k] !== undefined : eski[k]?.deger !== String(b[k]));
  if (degisen.length) await env.DB.batch(degisen.flatMap(k => [
    sil(k) ? env.DB.prepare("DELETE FROM llm_ayar WHERE anahtar = ?").bind(k)
      : env.DB.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, ?) ON CONFLICT (anahtar) DO UPDATE SET deger = excluded.deger, updated_at = excluded.updated_at")
        .bind(k, String(b[k]), ts),
    env.DB.prepare("INSERT INTO llm_ayar_log (ts, admin_id, alan, eski, yeni) VALUES (?, ?, ?, ?, ?)").bind(ts, c.user.id, k, eski[k]?.deger ?? null, sil(k) ? null : String(b[k])),
  ]));
  return ok(c, { degisen, ayar: ayarOf(await listAll(env, "SELECT anahtar, deger, updated_at FROM llm_ayar ORDER BY anahtar")) });
});

// F18-9 {metin ≤ 300, ses?, dil?, modeller?}: aynı metin seçilen 1–3 modelle (yoksa v2 + v3; yedeksiz), model başına bir klip base64 mp3. Yalnız yönetim + tam köken + JSON;
// günde TTS_AB_GUN (gen_usage 'tb', global). Fetch genel fetch (testte globalThis.fetch sahtesi).
const smcAdminTtsAb = costRoute(async c => {
  costYazma(c);
  const r = await ttsAb(c.env, c.env.DB, (u, o) => fetch(u, o), c.body);
  need(!r.hata, r.hata, r.status);
  return ok(c, r);
});

// ---- F11 AI Video sahne kütüphanesi (0039 aivideo_kutuphane) ----
// GET admin/sahne?durum=aday|onayli|gizli (varsayılan aday)&teknik=<2–3 harf>&sira=yeni|begeni|puan&cursor=<id|sıra> → 20'şer; sayac üç durumun toplamı.
//   sira=yeni (varsayılan): id azalan, cursor son id. sira=begeni: tekil beğenen azalan (eşitlikte id azalan), cursor atlanan satır sayısı.
//   F11b (0040): her satıra begeni (tekil hesap), begeni_ucretli / begeni_deneme kırılımı, begeni_sektor (en çok beğenen sektör), gorsel_dil.
//   0040 yoksa F11 sütunlarıyla döner (sira=begeni 503 migration_pending).
//   F13-2c sira=puan: haftalık puan özetine göre (kara en sonda, p azalan, eşitlikte id azalan); her satıra puan_ya/ye/oa/oe/kara.
//   Aday kod için kaynak kodun ('kod') satırı da sayılır. cursor atlanan satır sayısı. 0042 yoksa 503 migration_pending. Onay yine tek tık.
// POST admin/sahne-karar {id, durum: onayli|gizli}: yalnız onaylı kod başka kullanıcıya sunulur; karar_at/karar_admin yazılır.
const SAHNE_DURUM = ["aday", "onayli", "gizli"], SAHNE_SIRA = ["yeni", "begeni", "puan"], SAHNE_SAYFA = 20;
const SAHNE_F11 = "k.id, k.teknik, k.oran, k.durum, k.kullanim, k.cizim_ok, k.cizim_hata, k.created_at, k.karar_at, k.kod";
const smcAdminSahne = costRoute(async c => {
  const { env } = c, q = c.query;
  const durum = q.durum || "aday", teknik = q.teknik || "", cursor = q.cursor ?? "", sira = q.sira || "yeni";
  need(SAHNE_DURUM.includes(durum), "durum", 400);
  need(teknik === "" || /^[a-z]{2,3}$/.test(teknik), "teknik", 400);
  need(SAHNE_SIRA.includes(sira), "sira", 400);
  need(cursor === "" || /^[1-9]\d{0,15}$/.test(cursor), "cursor", 400);
  const begeniSira = sira === "begeni", puanSira = sira === "puan", ofs = begeniSira || puanSira;
  const filtre = `WHERE k.durum = ?${teknik ? " AND k.teknik = ?" : ""}${cursor && !ofs ? " AND k.id < ?" : ""}`;
  const args = [durum, ...(teknik ? [teknik] : []), ...(cursor && !ofs ? [Number(cursor)] : [])];
  const sayfa = `LIMIT ${SAHNE_SAYFA + 1}${ofs && cursor ? ` OFFSET ${Number(cursor)}` : ""}`;
  const [rows, say] = await Promise.all([
    listAll(env, `SELECT ${SAHNE_F11}, k.gorsel_dil, COALESCE(b.n, 0) begeni, COALESCE(b.u, 0) begeni_ucretli,
      COALESCE(b.n, 0) - COALESCE(b.u, 0) begeni_deneme,
      (SELECT s.sektor FROM aivideo_kutuphane_begenen s WHERE s.kutuphane_id = k.id AND s.sektor <> ''
        GROUP BY s.sektor ORDER BY COUNT(*) DESC, s.sektor LIMIT 1) begeni_sektor${puanSira ? `, ${KUTUPHANE_YONETIM_SUTUN}` : ""}
      FROM aivideo_kutuphane k
      LEFT JOIN (SELECT kutuphane_id, COUNT(*) n, SUM(ucretli) u FROM aivideo_kutuphane_begenen GROUP BY kutuphane_id) b ON b.kutuphane_id = k.id${puanSira ? ` ${KUTUPHANE_YONETIM_JOIN}` : ""}
      ${filtre} ORDER BY ${puanSira ? `${KUTUPHANE_YONETIM_SIRA} ` : `${begeniSira ? "begeni DESC, " : ""}k.id DESC `}${sayfa}`, ...args)
      // 0040 öncesi: F11 biçimi (beğeni sütunu yok); beğeni sıralaması göç ister (costRoute → 503 migration_pending)
      .catch(e => {
        if (!missingSchema(e) || ofs) throw e;
        return listAll(env, `SELECT ${SAHNE_F11} FROM aivideo_kutuphane k ${filtre} ORDER BY k.id DESC ${sayfa}`, ...args);
      }),
    listAll(env, "SELECT durum, COUNT(*) n FROM aivideo_kutuphane GROUP BY durum"),
  ]);
  const liste = rows.slice(0, SAHNE_SAYFA);
  // F13-2c: puan sırasında p ve çarpan yanıtta hazır gelir (istemci formülü yeniden yazmaz)
  if (puanSira) for (const r of liste) {
    r.puan_p = kutuphaneP({ ya: r.puan_ya, ye: r.puan_ye, oa: r.puan_oa, oe: r.puan_oe });
    r.puan_carpan = kutuphaneCarpan(r.puan_p);
  }
  const sayac = Object.fromEntries(SAHNE_DURUM.map(d => [d, say.find(r => r.durum === d)?.n || 0]));
  const next = rows.length > SAHNE_SAYFA ? String(ofs ? Number(cursor || 0) + SAHNE_SAYFA : liste.at(-1).id) : null;
  return ok(c, { liste, next, sayac });
});
const smcAdminSahneKarar = costRoute(async c => {
  costYazma(c);
  const { env } = c, b = c.body;
  need(Number.isSafeInteger(b.id) && b.id > 0, "id", 400);
  need(b.durum === "onayli" || b.durum === "gizli", "durum", 400);
  const r = await env.DB.prepare("UPDATE aivideo_kutuphane SET durum = ?, karar_at = ?, karar_admin = ? WHERE id = ?").bind(b.durum, Date.now(), c.user.id, b.id).run();
  need(r.meta?.changes, "not_found", 404);
  return ok(c, { id: b.id, durum: b.durum });
});

// F13-1 AI Video puan özeti (GET /app/admin/puan?gun=1..92, varsayılan 30): son N İstanbul günü (day = son yazma günü),
// yönetim hesabı (yonetim=1) ve diğer kullanıcılar ayrı gruplarda. Hiçbir şey otomatik kullanılmaz; F13-2 kuralı: yönetim asıl
// sinyal, diğerleri ancak birkaç bağımsız uygun hesap aynı yönde ise. Not metni kullanıcı içeriğidir: istemci kaçışlamalı.
// Sürüm: sahne → SAHNE_YAR_SURUM, film → yaratıcıda YAR_SURUM / standartta ISTEM_SURUM, istem → ISTEM_FIKIR_SURUM (puanlama anındaki).
// Tablo yoksa 503 migration_pending (costRoute).
const PUAN_LISTE = 20;
const PUAN_SURUM_SQL = `CASE hedef WHEN 'sahne' THEN json_extract(surum, '$.SAHNE_YAR_SURUM')
  WHEN 'film' THEN CASE WHEN kip = 'yaratici' THEN json_extract(surum, '$.YAR_SURUM') ELSE json_extract(surum, '$.ISTEM_SURUM') END
  ELSE json_extract(surum, '$.ISTEM_FIKIR_SURUM') END`;
const puanEtiketDizi = s => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
const ort2 = x => (x == null ? null : Math.round(x * 100) / 100);
const smcAdminPuan = costRoute(async c => {
  const { env } = c, g = c.query.gun ?? "30";
  need(/^[1-9]\d?$/.test(g) && Number(g) <= COST_MAX_GUN, "gun", 400);
  const gun = Number(g), to = istGun(), from = gunEkle(to, -(gun - 1));
  const all = (sql, ...a) => listAll(env, sql, ...a);
  const [toplam, hesap, hedef, surum, etiket, ...listeler] = await Promise.all([
    // F13-2a: tüm zamanlar toplam puan sayısı (hedef × yönetim/uygun/diğer; gölge sürelerini bu sayı belirler)
    all(`SELECT hedef, CASE WHEN yonetim = 1 THEN 'yonetim' WHEN uygun = 1 THEN 'uygun' ELSE 'diger' END grp, COUNT(*) n
      FROM aivideo_puan GROUP BY hedef, grp`),
    all(`SELECT yonetim, COUNT(DISTINCT user_id) hesap, COUNT(DISTINCT CASE WHEN uygun = 1 THEN user_id END) uygun_hesap
      FROM aivideo_puan WHERE day >= ? GROUP BY yonetim`, from),
    all(`SELECT yonetim, hedef, COUNT(*) n, AVG(yildiz) ort, COUNT(DISTINCT user_id) hesap
      FROM aivideo_puan WHERE day >= ? GROUP BY yonetim, hedef`, from),
    all(`SELECT yonetim, hedef, kip, ${PUAN_SURUM_SQL} srm, COUNT(*) n, AVG(yildiz) ort
      FROM aivideo_puan WHERE day >= ? GROUP BY yonetim, hedef, kip, srm ORDER BY hedef, srm DESC`, from),
    all(`SELECT p.yonetim, j.value kod, COUNT(*) n FROM aivideo_puan p, json_each(p.etiketler) j
      WHERE p.day >= ? GROUP BY p.yonetim, j.value`, from),
    ...[1, 0].flatMap(y => [
      all(`SELECT proje_id, hedef, yildiz, not_metin, user_id, uygun, updated_at FROM aivideo_puan
        WHERE day >= ? AND yonetim = ? AND not_metin IS NOT NULL ORDER BY updated_at DESC LIMIT ${PUAN_LISTE}`, from, y),
      all(`SELECT proje_id, sahne_i, kod_id, yildiz, etiketler, user_id, uygun, updated_at FROM aivideo_puan
        WHERE day >= ? AND yonetim = ? AND hedef = 'sahne' ORDER BY yildiz ASC, updated_at DESC LIMIT ${PUAN_LISTE}`, from, y),
    ]),
  ]);
  const SIRA = { istem: 0, film: 1, sahne: 2 };
  const grup = (y, notlar, dusuk) => {
    const h = hesap.find(r => r.yonetim === y);
    return {
      hesap: h?.hesap || 0, uygun_hesap: h?.uygun_hesap || 0,
      hedef: hedef.filter(r => r.yonetim === y).sort((a, b) => SIRA[a.hedef] - SIRA[b.hedef])
        .map(r => ({ hedef: r.hedef, n: r.n, ort: ort2(r.ort), hesap: r.hesap })),
      surum: surum.filter(r => r.yonetim === y)
        .map(r => ({ hedef: r.hedef, kip: r.kip || null, surum: r.srm || null, n: r.n, ort: ort2(r.ort) }))
        .sort((a, b) => SIRA[a.hedef] - SIRA[b.hedef]),
      // Önce eksi (sorunlar), sonra artı; her grupta çoktan aza, eşitlikte koda göre
      etiket: etiket.filter(r => r.yonetim === y).map(r => ({ kod: r.kod, yon: etiketYon(r.kod) || null, n: r.n }))
        .sort((a, b) => (a.yon === "eksi" ? 0 : 1) - (b.yon === "eksi" ? 0 : 1) || b.n - a.n || (a.kod < b.kod ? -1 : 1)),
      notlar: notlar.map(r => ({ proje_id: r.proje_id, hedef: r.hedef, yildiz: r.yildiz, not: r.not_metin, user_id: r.user_id,
        uygun: !!r.uygun, updated_at: r.updated_at })),
      dusuk_sahneler: dusuk.map(r => ({ proje_id: r.proje_id, sahne_i: r.sahne_i, kod_id: r.kod_id ?? null, yildiz: r.yildiz,
        etiketler: puanEtiketDizi(r.etiketler), user_id: r.user_id, uygun: !!r.uygun, updated_at: r.updated_at })),
    };
  };
  const tp = Object.fromEntries(["istem", "film", "sahne"].map(h => [h, Object.fromEntries(["yonetim", "uygun", "diger"]
    .map(g => [g, Number(toplam.find(r => r.hedef === h && r.grp === g)?.n) || 0]))]));
  return ok(c, { from, to, gun, toplam: tp, gruplar: { yonetim: grup(1, listeler[0], listeler[1]), diger: grup(0, listeler[2], listeler[3]) } });
});

// F13-2b haftalık puan raporu: aivideo_puan_rapor (cron puanRaporTick yazar; Pazartesi UTC 03–14, 4 adım, puan_rapor bayrağı 1 iken).
// ?hafta=YYYY-Www (yoksa en son hafta). Yalnız okuma; rapor JSON'u serbest notları içerir (kullanıcı içeriği: istemci kaçışlar).
// Bu uç ve rapor hiçbir isteme, seçime ya da kütüphaneye etki etmez. Tablo yoksa 503 migration_pending (costRoute).
const PUAN_RAPOR_HAFTA_RE = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
const smcAdminPuanRapor = costRoute(async c => {
  const { env } = c, h = c.query.hafta;
  need(h === undefined || h === "" || PUAN_RAPOR_HAFTA_RE.test(h), "hafta", 400);
  const haftalar = await listAll(env, "SELECT hafta, adim FROM aivideo_puan_rapor ORDER BY hafta DESC LIMIT 26");
  const hafta = h || haftalar[0]?.hafta || null;
  const r = hafta ? await env.DB.prepare("SELECT hafta, veri, adim, created_at FROM aivideo_puan_rapor WHERE hafta = ?").bind(hafta).first() : null;
  let rapor = null;
  if (r?.veri) { try { rapor = JSON.parse(r.veri); } catch { rapor = null; } }
  // Ara kayıtlar: adım 1 hesap→kaynak eşlemesini (kaynak), adım 2 hesap bazlı oy paketini (oy) taşır; panele gönderilmez
  if (rapor && typeof rapor === "object") { delete rapor.kaynak; delete rapor.oy; }
  return ok(c, { hafta, adim: r ? Number(r.adim) || 0 : null, olusma: r?.created_at ?? null, rapor,
    haftalar: haftalar.map(x => ({ hafta: x.hafta, adim: Number(x.adim) || 0 })) });
});

// Index modülü kapısı: istek app.socialmediacorner.co'dan ve istemci IP'si ip_bans'ta ise true. Öbür siteler sorgusuz false;
// tablo yoksa (0024 uygulanmamış) false.
export async function smcIpBanned(env, req, origin) {
  if (platformSite(env, origin) !== SMC_APP) return false;
  const ip = normIp(req.headers.get("cf-connecting-ip") || "");
  if (!ip) return false;
  try { return !!(await env.DB.prepare("SELECT 1 FROM ip_bans WHERE ip = ?").bind(ip).first()); }
  catch (e) { if (noTable(e)) return false; throw e; }
}
