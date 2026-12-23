// A9b plan hakları (Desktop/app-smc/A9.md): aylık üretim sayısı ve Pexels erişimi; A13'te ÷5 (basic 8/2, pro 40/12). Sayılar
// sites/app.socialmediacorner.co/assets/plans.js (window.SMC_PLANS, Planlar sayfası) ile aynıdır; plans.test.mjs ikisini karşılaştırır.
// linkedin_blog: LinkedIn + blog taslağı (gen_month kind 'lb'); video_gorsel: video + görsel/Instagram taslağı (kind 'vg').
// Enterprise sayıları users.plan_limits JSON'undan ({"linkedin_blog":N,"video_gorsel":N}); yoksa/geçersizse pro sayıları.
// A14 cms_sites: bağlanabilecek müşteri sitesi (CMS) sayısı; enterprise plan_limits.cms_sites, yoksa 1. 24.11 (C1): demo/basic 0
// = blog otomatiği yok (cms.js 403 plan_required {plan:"pro"}). 24.11: pro ve enterprise tek site (önce 3/10); ek site
// iletişimle verilir (enterprise plan_limits.cms_sites), arayüz "ek site için iletişime geç" der.
// cms_per_week (blog otomatiği): sitenin haftalık otomatik yazı sıklığı tavanı (Desktop/app-smc/BLOG-OTOMATIK.md). İzinli sıklıklar
// CMS_FREQS (1/2/3/7; 7 = günde 1). demo/basic 0, pro 3, enterprise 7 (plan_limits.cms_per_week CMS_FREQS'ten biriyse o).
// A15 demo: app.socialmediacorner.co kaydının varsayılanı (platform.js register), basic'in yarısı; users.created_at'ten
// TRIAL_DAYS gün geçerli (trialEndsAt/trialEnded). Demo hakları aylık değil, deneme boyunca TOPLAM: generate.js sayaçları
// created_at ayından bu yana gen_month satırlarını toplar (ay dönümünde sıfırlanmaz). Marka sesi kullanıcı başına tek satır (brand_voice).
// stock_trial (25.11): Pexels deneme hakkı. stock false olan planda (demo/basic) hesap başına ÖMÜR BOYU stock_trial görsel (aylık
// sıfırlanmaz); arama hak kullanılana dek açık, hak görsel sahneye eklenince POST /gen/stock/use ile düşer (generate.js).
// stock true olan planda (pro/enterprise) sınırsız, stock_trial 0. Sitedeki karşılığı SMC_PLANS.<plan>.pexels_deneme.
// ekip_hazirlar (26.11, yalnız enterprise): false = Enterprise'da da içeriği kullanıcı hazırlar, ekip üretmez; sitedeki
// SMC_PLANS.enterprise.ekip_hazirlar ile aynı (plans.test.mjs). Bilgi alanı: planLimits'e girmez, zorlama yok.
// seslendirme (27.11): ayda seslendirilebilen video sayısı (1 hak = BİR videonun tüm sahneleri; "Dinle" örneği hak harcamaz).
// demo 0 (deneme boyunca), basic 1, pro 6; enterprise users.plan_limits.seslendirme (0 geçerli), yoksa/geçersizse pro sayısı.
// Ay dönümünde (Europe/Istanbul, genDay ayı) sıfırlanır; sayaç gen_usage day "ses:YYYY-MM" key "u:<id>" kind 'ss' (generate.js ttsRoute).
// SES_EK: ek paket (+6 hak, 299 TL / $7, KDV dahil); ödeme akışı yok, hak elle verilir (gen_usage day "ses_ek" kind 'se' bakiye).
// Sitedeki karşılığı SMC_PLANS.<plan>.seslendirme ve SMC_PLANS.seslendirme_ek (plans.test.mjs).
// rakip_radar (Faz 13, radar.js; Faz 14'ten beri): Rakip Radarı'nda izlenebilen FİRMA TAKİBİ sayısı (kullanıcının kendi firması ya da
// müşterisi; her takipte 1–6 rakip, radar.js RD_RAKIP; rakip sayısı plana bağlı değil); demo/basic 1, pro 5, enterprise
// users.plan_limits.rakip_radar, yoksa/geçersizse ENTERPRISE_RAKIP_RADAR. Sitedeki karşılığı SMC_PLANS.<plan>.rakip_radar.
// kutuphane / editor (S fazı, 21.12): Kütüphane (varlik.js uçları + marka kiti, AI Video/üretimde kütüphane) ve Video editörü
// (editor.js uçları) yalnız pro/enterprise'ta KULLANILIR; demo/basic görür ama kilitli (403 plan_required {plan:"pro"}). Bayrak
// AIVIDEO_F18 (f18PlanDurum, aivideo-posttan.js) yine önce gelir. Sitedeki karşılığı SMC_PLANS.<plan>.kutuphane/.editor (plans.test.mjs).
export const TRIAL_DAYS = 14;
export const PLANS = Object.freeze({
  demo: Object.freeze({ linkedin_blog: 4, video_gorsel: 1, stock: false, stock_trial: 1, cms_sites: 0, cms_per_week: 0, seslendirme: 0, rakip_radar: 1, kutuphane: false, editor: false }),
  basic: Object.freeze({ linkedin_blog: 8, video_gorsel: 2, stock: false, stock_trial: 1, cms_sites: 0, cms_per_week: 0, seslendirme: 1, rakip_radar: 1, kutuphane: false, editor: false }),
  pro: Object.freeze({ linkedin_blog: 40, video_gorsel: 12, stock: true, stock_trial: 0, cms_sites: 1, cms_per_week: 3, seslendirme: 6, rakip_radar: 5, kutuphane: true, editor: true }),
  enterprise: Object.freeze({ linkedin_blog: null, video_gorsel: null, stock: true, stock_trial: 0, cms_sites: null, cms_per_week: 7, seslendirme: null, ekip_hazirlar: false, rakip_radar: null, kutuphane: true, editor: true }),
});
export const SES_EK = Object.freeze({ adet: 6, tl: 299, usd: 7 });

// F18-8 Viral hakları (karar 24–27): planın aylık DAHİL Viral (vr) ve Viral Pro (vp) sayısı; demo 0 (kilitli), basic 0 (paket
// alabilir), pro 1 Viral / 0 Viral Pro; enterprise users.plan_limits.viral (yoksa ENTERPRISE_VIRAL) ve plan_limits.viral_pro (yoksa
// ENTERPRISE_VIRAL_PRO). Hiçbir planda Viral Pro dahil değil. planLimits'e (ve /gen/quota limits'ine) girmez: viralHak ayrı okur.
// Ay dönümünde (Europe/Istanbul, genDay ayı) sıfırlanır; sayaç gen_usage day "viral:YYYY-MM" (aivideo-viral-kota.js).
// VIRAL_PAKET: satın alınan paketler (KDV dahil, 12 ay geçerli; aivideo_bakiye 0044). F18-14: panelden iyzico ile satın alınır
// (odeme-paket.js, tek seferlik ödeme); yönetim elle de verebilir. Sitedeki karşılığı SMC_PLANS.viral (plans.test.mjs).
// VIRAL_EK: aylık Viral ek paketi (iyzico aboneliği abonelik.tur='viral'; her başarılı dönemde 5 Viral, dönem sonunda geçersiz).
// PAKET_KATALOG: /odeme/paket anahtarları (fiyat kodda, secret'ta değil); vr_test 1 TL yönetici denemesi (USD yok).
export const VIRAL_DAHIL = Object.freeze({
  demo: Object.freeze({ vr: 0, vp: 0 }),
  basic: Object.freeze({ vr: 0, vp: 0 }),
  pro: Object.freeze({ vr: 1, vp: 0 }),
});
export const ENTERPRISE_VIRAL = 2;
export const ENTERPRISE_VIRAL_PRO = 0;
export const VIRAL_PAKET = Object.freeze({
  vr: Object.freeze({ tekli: Object.freeze({ adet: 1, tl: 299, usd: 7 }), besli: Object.freeze({ adet: 5, tl: 1099, usd: 25 }) }),
  vp: Object.freeze({ tekli: Object.freeze({ adet: 1, tl: 899, usd: 19 }), uclu: Object.freeze({ adet: 3, tl: 2299, usd: 49 }) }),
  gecerlilik_ay: 12,
});
export const VIRAL_EK = Object.freeze({ adet: 5, tl: 1099, usd: 25 });
export const PAKET_KATALOG = Object.freeze({
  vr_tekli: Object.freeze({ tur: "vr", ...VIRAL_PAKET.vr.tekli }),
  vr_besli: Object.freeze({ tur: "vr", ...VIRAL_PAKET.vr.besli }),
  vp_tekli: Object.freeze({ tur: "vp", ...VIRAL_PAKET.vp.tekli }),
  vp_uclu: Object.freeze({ tur: "vp", ...VIRAL_PAKET.vp.uclu }),
  vr_test: Object.freeze({ tur: "vr", adet: 1, tl: 1, usd: null, test: true }),
});

// Yayın kuyruğu (src/publish.js, app.socialmediacorner.co) yalnız bu planlarda; fiyat sayfası ve assets/plans.js kuyruk
// alanı ile aynı (demo/basic false). planOf null ise (0018 yok) kapalı.
export const QUEUE_PLANS = Object.freeze(["pro", "enterprise"]);
export const queueAllowed = user => QUEUE_PLANS.includes(planOf(user));

// üretim platformu → aylık sayaç türü
export const MONTH_KIND = Object.freeze({ linkedin: "lb", blog: "lb", video: "vg", instagram: "vg" });
export const KIND_NAME = Object.freeze({ lb: "linkedin_blog", vg: "video_gorsel" });

// users.plan değeri; 0018 uygulanmamışsa (sütun yok) null, bilinmeyen değer basic sayılır (CHECK ALTER ile eklenemiyor)
export function planOf(user) {
  if (!user || user.plan === undefined || user.plan === null) return null;
  return Object.hasOwn(PLANS, user.plan) ? user.plan : "basic";
}

const pos = v => Number.isSafeInteger(v) && v > 0 ? v : null;
// 0 dahil (enterprise seslendirme: 0 = kapalı geçerli bir sözleşme değeri); en çok 1000
const nonneg = v => Number.isSafeInteger(v) && v >= 0 && v <= 1000 ? v : null;

export const ENTERPRISE_CMS_SITES = 1;
export const CMS_FREQS = Object.freeze([1, 2, 3, 7]);
export const ENTERPRISE_CMS_PER_WEEK = 7;
export const ENTERPRISE_RAKIP_RADAR = 5;

// SQLite datetime('now') ("YYYY-MM-DD HH:MM:SS", UTC) ya da ISO → ms; okunamazsa null
export function parseUtc(s) {
  if (typeof s !== "string" || !s) return null;
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s.replace(" ", "T") : s.replace(" ", "T") + "Z");
  return Number.isFinite(t) ? t : null;
}

// Deneme bitişi (ISO) = created_at + TRIAL_DAYS gün; created_at okunamazsa null
export function trialEndsAt(user) {
  const t = parseUtc(user?.created_at);
  return t === null ? null : new Date(t + TRIAL_DAYS * 864e5).toISOString();
}
// Deneme bitti mi (yalnız demo planı için anlamlı); bitiş bilinmiyorsa false
export function trialEnded(user, now = Date.now()) {
  const e = trialEndsAt(user);
  return e !== null && now >= Date.parse(e);
}
// Demo sayaçlarının başladığı ay ('YYYY-MM', Europe/Istanbul sabit UTC+3, generate.js genDay ile aynı); okunamazsa null
export function trialMonth(user) {
  const t = parseUtc(user?.created_at);
  return t === null ? null : new Date(t + 3 * 3600e3).toISOString().slice(0, 7);
}

// Yönetici hesabı (23.12, Berkay "yönetim panelinin olduğu alan limitsiz olmalı"): user_perms 'admin' izni olan kullanıcı. Bilgi
// YALNIZ sunucudaki D1 satırından gelir: platform.js sessionUser oturum sorgusunun içinde EXISTS (... user_perms ...) AS _yonetici
// (ek sorgu yok); cron sorguları aynı sütunu kendisi seçer. İstemciden gelen hiçbir alan (gövde/başlık/sorgu) okunmaz.
// SINIRSIZ: kullanıcı başı sınırların yöneticideki değeri (aivideo.js kalıbı; sayaçlar yine yazılır, yalnız tavan yükselir).
export const SINIRSIZ = 1e6;
export const yoneticiMi = user => user?._yonetici === 1 || user?._yonetici === true;
// Cron/oturumsuz kullanıcı okumaları aynı sütunu seçer (users tablosu takma adı u); user_perms yoksa çağıran EXISTS'siz yeniden dener
export const YONETICI_SUTUN = "EXISTS (SELECT 1 FROM user_perms yp WHERE yp.user_id = u.id AND yp.perm = 'admin') AS _yonetici";
// Yöneticide kullanıcı başı plan sınırları SINIRSIZ'a çıkar (aylık lb/vg, CMS site, seslendirme, Rakip Radarı), Pexels açık, demo
// deneme kilidi (trial_ended) kalkar ve P.yonetici = true. PLANS sayıları ve GENEL tavanlar (generate.js all/dc, AI Video USD havuzu,
// TTS aylık karakter bütçesi, IP sınırları, LLM meşgul) değişmez. Viral (viralHak/kilitli) bu alanlara bakmaz: demo kilitli kalır.
const yoneticiP = P => ({
  ...P, linkedin_blog: SINIRSIZ, video_gorsel: SINIRSIZ, stock: true, stock_trial: 0, cms_sites: SINIRSIZ,
  cms_per_week: CMS_FREQS[CMS_FREQS.length - 1], seslendirme: SINIRSIZ, rakip_radar: SINIRSIZ, yonetici: true,
  ...(P.plan === "demo" && { trial_ended: false }),
});

// {plan, linkedin_blog, video_gorsel, stock, stock_trial, cms_sites, cms_per_week, seslendirme, rakip_radar, kutuphane, editor}; plan null ise null. demo'da ayrıca trial_ends_at, trial_ended.
// Yöneticide (yoneticiMi) yukarıdaki yoneticiP ile genişletilir (+ yonetici: true).
export function planLimits(user, now = Date.now()) {
  const P = planLimitsHam(user, now);
  return P && yoneticiMi(user) ? yoneticiP(P) : P;
}
function planLimitsHam(user, now) {
  const plan = planOf(user);
  if (!plan) return null;
  if (plan === "demo") return { plan, ...PLANS.demo, trial_ends_at: trialEndsAt(user), trial_ended: trialEnded(user, now) };
  if (plan !== "enterprise") return { plan, ...PLANS[plan] };
  let j = null;
  try { j = JSON.parse(user.plan_limits || "null"); } catch { j = null; }
  return {
    plan,
    linkedin_blog: pos(j?.linkedin_blog) ?? PLANS.pro.linkedin_blog,
    video_gorsel: pos(j?.video_gorsel) ?? PLANS.pro.video_gorsel,
    stock: true,
    stock_trial: 0,
    cms_sites: pos(j?.cms_sites) ?? ENTERPRISE_CMS_SITES,
    cms_per_week: CMS_FREQS.includes(j?.cms_per_week) ? j.cms_per_week : ENTERPRISE_CMS_PER_WEEK,
    seslendirme: nonneg(j?.seslendirme) ?? PLANS.pro.seslendirme,
    rakip_radar: pos(j?.rakip_radar) ?? ENTERPRISE_RAKIP_RADAR,
    kutuphane: true,
    editor: true,
  };
}

// S fazı: planda özellik (kutuphane | editor) var mı; plan null (0018 yok) ya da alan bilinmiyorsa false (kilitli).
export const PLAN_OZELLIK = Object.freeze(["kutuphane", "editor"]);
export const ozellikPlanda = (user, ad) => {
  const p = planOf(user);
  return Boolean(p && PLAN_OZELLIK.includes(ad) && PLANS[p][ad] === true);
};

// F18-8: planın aylık dahil Viral hakları {vr, vp}; plan null (0018 yok) ya da demo ise {0, 0}. Enterprise plan_limits.viral /
// viral_pro (0 geçerli, en çok 1000), yoksa/geçersizse ENTERPRISE_VIRAL / ENTERPRISE_VIRAL_PRO.
export function viralHak(user) {
  const plan = planOf(user);
  if (!plan) return { vr: 0, vp: 0 };
  if (plan !== "enterprise") return { ...VIRAL_DAHIL[plan] };
  let j = null;
  try { j = JSON.parse(user.plan_limits || "null"); } catch { j = null; }
  return { vr: nonneg(j?.viral) ?? ENTERPRISE_VIRAL, vp: nonneg(j?.viral_pro) ?? ENTERPRISE_VIRAL_PRO };
}
