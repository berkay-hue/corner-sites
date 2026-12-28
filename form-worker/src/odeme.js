// app.socialmediacorner.co iyzico aboneliği (faz 1; 0031_abonelik göçü). Referans: Sales Corner #690 iyzico kodu, D1'e uyarlandı.
// Açılış: wrangler.toml ODEME_ENABLED = "1" + tek secret IYZICO (scripts/iyzico-kurulum.mjs yazar; Workers Free'de
//   secret + var toplamı en çok 64, 4 ayrı secret sığmadı): JSON {k: API anahtarı, s: güvenlik anahtarı, m: üye işyeri no,
//   planlar: iyzico fiyat planı ref'leri; anahtarlar basic_aylik_try, basic_yillik_try, pro_aylik_try, pro_yillik_try zorunlu;
//   *_usd dördü birlikte isteğe bağlı; test_aylik_try isteğe bağlı 1 TL'lik yönetici test planı}. IYZICO yoksa eski 4 ayrı
//   secret okunur: IYZICO_API_KEY, IYZICO_SECRET, IYZICO_MERCHANT_ID, IYZICO_PLANLAR (aynı planlar JSON'u).
// Biri eksikse ödeme kapalı: /odeme/durum ve /odeme/sayfa 503 odeme_kapali. Bayrak yalnız YENİ satın almayı açar/kapatır; açılmış
// aboneliklerin dönüşü (donus), webhook'u, iptali, hesap silmede iptal ve saatlik cron anahtarlar takılı oldukça bayraktan bağımsız
// çalışır (bayrak kapatılınca ödeyen müşteri yarıda kalmasın). Anahtar "sandbox-" ile başlıyorsa sandbox adresi; o zaman
// /odeme/durum yalnız ?test=1 ile acik:true der (canlı fiyat sayfası sandbox'a yönlenmesin).
// Akış: fiyat sayfası → /odeme (fatura formu) → POST /odeme/sayfa (form, üst düzey gezinme; access_token gizli alanda) → iyzico
// ödeme formu → GET|POST /odeme/donus (iyzico'dan; token iyzico'dan doğrulanır) → plan açılır → /hesap/ayarlar?odeme=tamam.
// Yenileme/başarısız çekim: POST /odeme/webhook (X-IYZ-SIGNATURE-V3). Dönem bitişi + 3 gün: saatlik odemeCron.
import { platformSite, bearerToken, sessionUser, smcIpBanned, noEmail } from "./platform.js";
import { smtpReady, smtpSend, smtpFrom } from "./smtp.js";
import { planOf, VIRAL_EK, PAKET_KATALOG } from "./plans.js";
import { viralAcik } from "./aivideo-viral-kota.js";
// F18-14 tek seferlik paket akışı (döngüsel içe aktarma: iki modül de birbirinin bağlarını yalnız fonksiyon içinde kullanır)
import { paketSayfa, paketDonus, paketWebhook, paketCron, paketDurum, sonFatura, faturaGet } from "./odeme-paket.js";

export const API = "https://api.socialmediacorner.co";
export const APP = "https://app.socialmediacorner.co";
export const SMC = "app.socialmediacorner.co";
export const ODEME_PLAN = Object.freeze(["basic", "pro"]);
export const ODEME_DONEM = Object.freeze(["aylik", "yillik"]);
export const ODEME_PARA = Object.freeze(["try", "usd"]);
export const DONEM_AY = Object.freeze({ aylik: 1, yillik: 12 });
export const REF_RE = /^[A-Za-z0-9_-]{1,80}$/;
const GUN = 864e5;
const enc = new TextEncoder();
// F18-14: "no such column" da göç eksikliği sayılır (0049 abonelik.tur göçten önce deploy edilirse ödeme 503 kapalı, 500 değil)
export const noTable = e => /no such (table|column)/i.test(String(e?.message || e));
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
export const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
export const str = (v, n) => String(v ?? "").trim().slice(0, n);

// ---- yapılandırma ----
// bayraksiz: ODEME_ENABLED'a bakmadan anahtarlar (dönüş, webhook, iptal, cron, hesap silme). Eksik/bozuk → null.
export function iyzCfg(env, { bayraksiz = false } = {}) {
  if (!bayraksiz && env?.ODEME_ENABLED !== "1") return null;
  let k, s, m, p;
  if (env?.IYZICO) {
    // Tek secret (JSON). Varsa yalnız o okunur; bozuksa ödeme kapalı (eski 4 secret'a düşmez).
    let j = env.IYZICO;
    if (typeof j === "string") { try { j = JSON.parse(j); } catch { return null; } }
    if (!j || typeof j !== "object" || Array.isArray(j)) return null;
    ({ k, s, m, planlar: p } = j);
  } else {
    ({ IYZICO_API_KEY: k, IYZICO_SECRET: s, IYZICO_MERCHANT_ID: m, IYZICO_PLANLAR: p } = env || {});
  }
  if (!k || !s || !m || !p) return null;
  if (typeof p === "string") { try { p = JSON.parse(p); } catch { return null; } }
  if (!p || typeof p !== "object" || Array.isArray(p)) return null;
  const planlar = {}, para = [];
  for (const pr of ODEME_PARA) {
    const set = {};
    for (const a of ODEME_PLAN) for (const b of ODEME_DONEM) {
      const v = p[`${a}_${b}_${pr}`];
      if (typeof v === "string" && REF_RE.test(v)) set[`${a}_${b}_${pr}`] = v;
    }
    // Bir para biriminin dört planı birlikte: eksikse o para birimi kapalı (TRY zorunlu)
    if (Object.keys(set).length === ODEME_PLAN.length * ODEME_DONEM.length) { Object.assign(planlar, set); para.push(pr); }
  }
  if (!para.includes("try")) return null;
  const test = typeof p.test_aylik_try === "string" && REF_RE.test(p.test_aylik_try) ? p.test_aylik_try : null;
  // F18-14 aylık Viral ek paketi (iyzico abonelik planı): para birimi başına ref ya da null. Bozuk/eksik → null, ana cfg yine geçerli.
  const ek = {};
  for (const pr of ODEME_PARA) { const v = p[`viral_aylik_${pr}`]; ek[pr] = typeof v === "string" && REF_RE.test(v) && para.includes(pr) ? v : null; }
  const sandbox = String(k).startsWith("sandbox-");
  return { k: String(k), s: String(s), m: String(m), planlar, para, test, ek, sandbox, base: sandbox ? "https://sandbox-api.iyzipay.com" : "https://api.iyzipay.com" };
}

// iyzico fiyat planı ref'i → {plan, donem, para, tur[, test]}; bilinmeyen null. Test planı basic/aylik/try sayılır, test:true
// (test nesnesi F18-14 öncesiyle aynı; tur alanı yok = 'plan'). Viral ek paketi → {plan:'viral', donem:'aylik', para, tur:'viral'}.
export function planBul(c, ref) {
  if (!c || !ref) return null;
  if (c.test && ref === c.test) return { plan: "basic", donem: "aylik", para: "try", test: true };
  for (const [k, v] of Object.entries(c.planlar)) if (v === ref) { const [plan, donem, para] = k.split("_"); return { plan, donem, para, tur: "plan" }; }
  for (const pr of ODEME_PARA) if (c.ek?.[pr] && c.ek[pr] === ref) return { plan: "viral", donem: "aylik", para: pr, tur: "viral" };
  return null;
}

// ---- imza ----
export async function iyzHmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}
// IYZWSv2: imza = hex(HMAC-SHA256(secret, randomKey + yol (query string hariç) + JSON gövde)); başlık base64("apiKey:..&randomKey:..&signature:..")
export async function iyzImza(c, rnd, yol, govde = "") {
  const sig = await iyzHmac(c.s, rnd + String(yol).split("?")[0] + govde);
  return { sig, auth: "IYZWSv2 " + btoa(`apiKey:${c.k}&randomKey:${rnd}&signature:${sig}`) };
}
// Webhook V3: hex(HMAC-SHA256(secret, merchantId + secret + iyziEventType + subscriptionReferenceCode + orderReferenceCode + customerReferenceCode))
export const webhookImza = (c, b) => iyzHmac(c.s, c.m + c.s + b.iyziEventType + b.subscriptionReferenceCode + b.orderReferenceCode + b.customerReferenceCode);
// Sabit zamanlı karşılaştırma (uzunluk farkı erken döner; uzunluk gizli değil)
export function iyzEsit(a, b) {
  a = String(a || "").toLowerCase(); b = String(b || "").toLowerCase();
  if (!a || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
// fetch çağrı anında globalThis'ten (testte t.mock.method(globalThis, "fetch")). 15 sn zaman aşımı.
export async function iyzFetch(c, method, yol, body) {
  const rnd = hex(crypto.getRandomValues(new Uint8Array(12)));
  const b = body ? JSON.stringify(body) : "";
  const { auth } = await iyzImza(c, rnd, yol, b);
  const kisa = yol.split("?")[0].split("/").slice(0, 4).join("/");
  let r, j = null;
  try {
    r = await globalThis.fetch(c.base + yol, {
      method, body: b || undefined, signal: AbortSignal.timeout(15000),
      headers: { authorization: auth, "x-iyzi-rnd": rnd, "content-type": "application/json", accept: "application/json" },
    });
    const t = await r.text();
    try { j = t ? JSON.parse(t) : null; } catch {}
  } catch (e) { console.log("iyzico ağ", kisa, String(e?.message || e).slice(0, 80)); return { ok: false, j: null, d: null }; }
  const ok = r.ok && !!j && j.status === "success";
  if (!ok) console.log("iyzico hata", method, kisa, r.status, j?.errorCode || "", noEmail(String(j?.errorMessage || "")).slice(0, 160));
  return { ok, j, d: j ? (j.data || j) : null };
}

// ---- tarih ----
// SQLite datetime metni (UTC 'YYYY-MM-DD HH:MM:SS')
export const sqlZaman = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// epoch ms / saniye (sayı ya da rakam metni) ya da SQLite/ISO metni → ms; okunamazsa null
export function zamanOku(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number" || /^\d{9,14}$/.test(String(v))) { const n = Number(v); return n < 1e11 ? n * 1000 : n; }
  const s = String(v).trim();
  const t = Date.parse(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s) ? s.replace(" ", "T") + "Z" : s);
  return Number.isFinite(t) ? t : null;
}
// n ay ekle; ayın son günü taşmaz (31 Ocak + 1 ay = 28/29 Şubat)
export function ayEkle(ms, n) {
  const d = new Date(ms), gun = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const son = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(gun, son));
  return d.getTime();
}
// Bir dönem uzat: bitişten bir dönem; sonuç hâlâ geçmişteyse şimdiden bir dönem
const donemUzat = (bitisMs, donem, now) => {
  const ay = DONEM_AY[donem] || 1;
  const yeni = ayEkle(bitisMs ?? now, ay);
  return yeni > now ? yeni : ayEkle(now, ay);
};

// ---- ortak yanıtlar ----
export const jsonY = (body, status, origin, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }), ...extra },
});
export const kapali = origin => jsonY({ ok: false, error: "odeme_kapali" }, 503, origin);

export const METIN = {
  tr: {
    plans: "/fiyatlar", geri: "Planlara dön", forma: "Forma dön", iletisim: "Bizimle iletişime geçin", iletisimUrl: "https://socialmediacorner.co/iletisim",
    kapali: ["Online ödeme kapalı", "Online ödeme şu an açık değil. Plan için bizimle iletişime geçebilirsiniz."],
    istek: ["İstek okunamadı", "Lütfen fiyat sayfasından tekrar deneyin."],
    oturum: ["Oturum gerekli", "Oturumunuzun süresi dolmuş olabilir. Panele yeniden giriş yapıp tekrar deneyin."],
    dogrula: ["E-posta doğrulanmadı", "Satın almadan önce e-posta adresinizi doğrulayın (Hesap ayarları)."],
    plan: ["Plan bulunamadı", "Seçtiğiniz plan online ödemeye açık değil. Bizimle iletişime geçebilirsiniz."],
    onay: ["Onay gerekli", "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'ni onaylamanız gerekiyor. Geri dönüp kutuları işaretleyin."],
    fatura: "Fatura bilgisi eksik",
    aktif: ["Aboneliğiniz zaten var", "Hesabınızda geçerli bir abonelik var. Plan değiştirmek için bizimle iletişime geçin."],
    cok: ["Çok fazla deneme", "Son bir saatte çok fazla ödeme denemesi yapıldı. Lütfen biraz sonra tekrar deneyin."],
    hata: ["Ödeme başlatılamadı", "Ödeme şu an başlatılamadı. Lütfen biraz sonra tekrar deneyin ya da bizimle iletişime geçin."],
    odemeBaslik: "Güvenli ödeme", odemeNot: "Kart bilgileriniz Social Media Corner'a değil, doğrudan iyzico'ya iletilir.", vazgec: "Vazgeç",
    ekKapali: ["Ek paket açık değil", "Aylık Viral ek paketi şu an online satın alınamıyor. Bizimle iletişime geçebilirsiniz."],
    viralKapali: ["Viral açık değil", "Viral videolar hesabınızda henüz açık değil."],
    anaPlanYok: ["Önce bir plan gerekli", "Viral satın almak için hesabınızda geçerli bir Basic ya da Pro planı olmalı."],
    ekVar: ["Ek paketiniz zaten var", "Hesabınızda açık bir aylık Viral ek paketi var. Hesap ayarlarından yönetebilirsiniz."],
    paketBaslik: "Viral paketi · güvenli ödeme", paketNot: "Tek seferlik ödeme; haklar ödeme anında tanımlanır ve 12 ay geçerlidir.",
    f: { kayitli: "Kayıtlı fatura bilgisi bulunamadı; lütfen fatura alanlarını doldurun.", ad: "Ad ve soyad gerekli.", tel: "Cep telefonu 05xx xxx xx xx biçiminde olmalı.", tckn: "T.C. kimlik no 11 hane olmalı (boş bırakabilirsiniz).",
      vkn: "Vergi no 10 hane olmalı (boş bırakabilirsiniz).", adres: "Fatura adresi eksik görünüyor.", sehir: "Şehir gerekli.", ulke: "Ülke gerekli." },
  },
  en: {
    plans: "/en/pricing", geri: "Back to plans", forma: "Back to the form", iletisim: "Contact us", iletisimUrl: "https://socialmediacorner.co/en/contact",
    kapali: ["Online payment is off", "Online payment is not available right now. Contact us to get a plan."],
    istek: ["Could not read the request", "Please try again from the pricing page."],
    oturum: ["Sign-in required", "Your session may have expired. Sign in to the app again and retry."],
    dogrula: ["Email not verified", "Verify your email address (Account settings) before buying."],
    plan: ["Plan not found", "This plan is not available for online payment. Contact us instead."],
    onay: ["Consent required", "You need to accept the Preliminary Information Form and the Distance Sales Agreement. Go back and tick both boxes."],
    fatura: "Billing details missing",
    aktif: ["You already have a subscription", "Your account already has a valid subscription. Contact us to change plans."],
    cok: ["Too many attempts", "Too many payment attempts in the last hour. Please try again later."],
    hata: ["Could not start payment", "Payment could not be started right now. Please try again later or contact us."],
    odemeBaslik: "Secure payment", odemeNot: "Your card details go straight to iyzico, not to Social Media Corner.", vazgec: "Cancel",
    ekKapali: ["Add-on not available", "The monthly Viral add-on can't be bought online right now. Contact us instead."],
    viralKapali: ["Viral is not enabled", "Viral videos are not enabled on your account yet."],
    anaPlanYok: ["A plan is required first", "You need an active Basic or Pro plan to buy Viral."],
    ekVar: ["You already have the add-on", "Your account already has an active monthly Viral add-on. Manage it in Account settings."],
    paketBaslik: "Viral pack · secure payment", paketNot: "One-time payment; credits are added as soon as you pay and stay valid for 12 months.",
    f: { kayitli: "No saved billing details found; please fill in the billing fields.", ad: "First and last name are required.", tel: "Enter a valid mobile number with country code (e.g. +44…).", tckn: "Turkish ID number must be 11 digits (optional).",
      vkn: "Tax number must be 10 digits (optional).", adres: "The billing address looks incomplete.", sehir: "City is required.", ulke: "Country is required." },
  },
};
export const dilOf = v => (v === "en" ? "en" : "tr");

// Küçük sonuç sayfası (CSP: betik yok, yalnız satır içi stil)
const SAYFA_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
// fyux11 marka başlığı: assets/logo.svg yolları satır içi (yeni varlık ya da istek yok; CSP aynı). Harf rengi currentColor → açıkta
// #4a4a4a, koyuda logo-dark.svg'nin #f3f4f6'sı, forced-colors'ta CanvasText. odeme.test.mjs logo.svg ile eşitliği denetler.
export const LOGO_HARF = "M12.37 54.6Q6.49 52.9 2.93 50.16L7.1 40.9Q10.52 43.41 15.22 44.93Q19.93 46.44 24.63 46.44Q29.87 46.44 32.37 44.89Q34.88 43.33 34.88 40.75Q34.88 38.85 33.4 37.6Q31.92 36.35 29.6 35.59Q27.29 34.83 23.34 33.92Q17.27 32.48 13.4 31.04Q9.53 29.59 6.76 26.41Q3.99 23.22 3.99 17.91Q3.99 13.28 6.49 9.52Q9 5.76 14.04 3.56Q19.09 1.36 26.38 1.36Q31.46 1.36 36.32 2.57Q41.18 3.79 44.82 6.07L41.03 15.4Q33.66 11.23 26.3 11.23Q21.14 11.23 18.67 12.9Q16.21 14.57 16.21 17.3Q16.21 20.03 19.05 21.36Q21.9 22.69 27.74 23.98Q33.82 25.42 37.69 26.86Q41.56 28.3 44.33 31.42Q47.1 34.53 47.1 39.84Q47.1 44.39 44.56 48.15Q42.01 51.91 36.93 54.11Q31.84 56.31 24.56 56.31Q18.26 56.31 12.37 54.6ZM103.87 55.4L103.8 23.52L88.16 49.78L82.62 49.78L67.06 24.21L67.06 55.4L55.52 55.4L55.52 2.27L65.69 2.27L85.58 35.29L105.16 2.27L115.26 2.27L115.41 55.4ZM14.14 118.33Q7.57 114.8 3.82 108.54Q0.06 102.28 0.06 94.39Q0.06 86.49 3.82 80.23Q7.57 73.97 14.14 70.44Q20.7 66.91 28.9 66.91Q35.81 66.91 41.39 69.34Q46.97 71.77 50.76 76.32L42.87 83.61Q37.48 77.38 29.51 77.38Q24.58 77.38 20.7 79.55Q16.83 81.71 14.67 85.58Q12.51 89.45 12.51 94.39Q12.51 99.32 14.67 103.19Q16.83 107.06 20.7 109.22Q24.58 111.39 29.51 111.39Q37.48 111.39 42.87 105.09L50.76 112.37Q46.97 117 41.35 119.43Q35.73 121.86 28.83 121.86Q20.7 121.86 14.14 118.33ZM69.85 118.29Q63.21 114.73 59.45 108.46Q55.69 102.2 55.69 94.39Q55.69 86.57 59.45 80.31Q63.21 74.04 69.85 70.48Q76.49 66.91 84.76 66.91Q93.04 66.91 99.64 70.48Q106.24 74.04 110.04 80.31Q113.83 86.57 113.83 94.39Q113.83 102.2 110.04 108.46Q106.24 114.73 99.64 118.29Q93.04 121.86 84.76 121.86Q76.49 121.86 69.85 118.29ZM93.27 109.22Q97.06 107.06 99.22 103.19Q101.39 99.32 101.39 94.39Q101.39 89.45 99.22 85.58Q97.06 81.71 93.27 79.55Q89.47 77.38 84.76 77.38Q80.06 77.38 76.26 79.55Q72.47 81.71 70.31 85.58Q68.14 89.45 68.14 94.39Q68.14 99.32 70.31 103.19Q72.47 107.06 76.26 109.22Q80.06 111.39 84.76 111.39Q89.47 111.39 93.27 109.22ZM156.95 120.95L146.7 106.15L146.09 106.15L135.39 106.15L135.39 120.95L123.09 120.95L123.09 67.82L146.09 67.82Q153.15 67.82 158.35 70.17Q163.55 72.53 166.36 76.85Q169.17 81.18 169.17 87.1Q169.17 93.02 166.32 97.31Q163.47 101.6 158.24 103.87L170.15 120.95ZM153.83 80.23Q150.95 77.84 145.41 77.84L135.39 77.84L135.39 96.36L145.41 96.36Q150.95 96.36 153.83 93.93Q156.72 91.5 156.72 87.1Q156.72 82.62 153.83 80.23ZM227.61 67.82L227.61 120.95L217.51 120.95L191.02 88.69L191.02 120.95L178.88 120.95L178.88 67.82L189.05 67.82L215.46 100.08L215.46 67.82ZM281.35 111.08L281.35 120.95L240.21 120.95L240.21 67.82L280.36 67.82L280.36 77.69L252.43 77.69L252.43 89.22L277.1 89.22L277.1 98.79L252.43 98.79L252.43 111.08ZM324.99 120.95L314.74 106.15L314.13 106.15L303.43 106.15L303.43 120.95L291.14 120.95L291.14 67.82L314.13 67.82Q321.19 67.82 326.39 70.17Q331.59 72.53 334.4 76.85Q337.21 81.18 337.21 87.1Q337.21 93.02 334.36 97.31Q331.52 101.6 326.28 103.87L338.19 120.95ZM321.88 80.23Q318.99 77.84 313.45 77.84L303.43 77.84L303.43 96.36L313.45 96.36Q318.99 96.36 321.88 93.93Q324.76 91.5 324.76 87.1Q324.76 82.62 321.88 80.23Z";
export const LOGO_KOSE = "M121.5 0H368V122H361.5V9.5H121.5ZM154 13H354.5V121.5H348V20.5H154Z";
const LOGO = `<svg class="od-lg" viewBox="0 0 368 122" width="109" height="36" role="img" aria-label="Social Media Corner"><path fill="currentColor" d="${LOGO_HARF}"/><path fill="#F5B21B" d="${LOGO_KOSE}"/></svg>`;
// fyux11: panel renkleri (kit tokens.css + marka-smc.css değerleri; sayfa kit dosyası yüklemez), açık/koyu çift (prefers-color-scheme),
// bağlantılar 44 px düğme, tek amber dolgu yalnız [data-ck-birincil] ("Forma dön"), ≤480 px düğmeler tam genişlik alt alta,
// forced-colors'ta kenarlı düğme. iyzico formu yalnız koyu temada açık kartta (içeriği kendi açık renklerini varsayar; kırpma yok,
// açılır taksit listesi/ipucu taşabilir); açık temada iyzico görünümü eskisi gibi.
const SAYFA_STIL = ":root{color-scheme:light dark;--z:#f3f3f2;--m:#121211;--m2:#3d3d3a;--lg:#4a4a4a;--k:#d1d1ce;--h:#ebebea;--ah:#f5a800;--o:#1d4ed8}"
  + "@media (prefers-color-scheme:dark){:root{--z:#101010;--m:#ececea;--m2:#c9c9c5;--lg:#f3f4f6;--k:#3a3a37;--h:#252523;--ah:#ffc547;--o:#8ab4f8}"
  + "#iyzipay-checkout-form:not(:empty){color-scheme:light;color:#121211;background:#fff;border-radius:12px;padding:12px}}"
  + "body{margin:0;background:var(--z);font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:var(--m)}"
  + ".od-ust,main{max-width:560px;margin:0 auto;padding:0 18px;box-sizing:border-box}"
  + ".od-ust{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:68px;padding-top:12px}.od-lg{display:block;color:var(--lg)}"
  + "main{padding-top:24px;padding-bottom:48px}h1{font-size:21px;line-height:1.3;margin:0 0 10px}p{margin:0 0 14px;color:var(--m2);font-size:15px;line-height:1.5}"
  + ".od-e{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}"
  + ".od-b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 18px;box-sizing:border-box;"
  + "border:1px solid var(--k);border-radius:8px;background:transparent;color:var(--m);font-size:15px;font-weight:600;line-height:1.2;text-align:center;text-decoration:none}"
  + ".od-b:hover{background:var(--h)}.od-b[data-ck-birincil]{background:#ffb71b;border-color:#ffb71b;color:#1f1600}"
  + ".od-b[data-ck-birincil]:hover{background:var(--ah);border-color:var(--ah)}a:focus-visible{outline:2px solid var(--o);outline-offset:2px}"
  + "@media (max-width:480px){.od-e .od-b{flex:1 1 100%}}"
  + "@media (forced-colors:active){.od-b{border-color:LinkText}.od-b[data-ck-birincil]{border-width:2px}}";
const basHtml = (dil, baslik) => `<!doctype html><html lang="${dil}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
  + `<meta name="robots" content="noindex"><title>${esc(baslik)} · Social Media Corner</title><style>${SAYFA_STIL}</style></head>`;

// fyux11 "Forma dön": adres yalnız gönderilen seçim alanlarından kurulur (§1 beyaz listesi: plan basic|pro, donem aylik|yillik,
// urun plan|paket|ek, paket ∈ PAKET_KATALOG). Ürün uçtan çıkar: /odeme/paket → paket, plan=viral → ek. Liste dışı değer düşer.
// Referer kullanılmaz (panel köken dışını göndermez). Yol sabit (APP + /odeme ya da /en/checkout): açık yönlendirme yok.
export function formaDon(f, dil, paketUcu = false) {
  const al = k => (f && typeof f.get === "function" ? str(f.get(k), 20) : "");
  const q = new URLSearchParams();
  if (paketUcu) {
    q.set("urun", "paket");
    const k = al("paket");
    if (Object.hasOwn(PAKET_KATALOG, k)) q.set("paket", k);
  } else if (al("plan") === "viral") q.set("urun", "ek");
  else {
    if (ODEME_PLAN.includes(al("plan"))) q.set("plan", al("plan"));
    if (ODEME_DONEM.includes(al("donem"))) q.set("donem", al("donem"));
  }
  const s = q.toString();
  return `${APP}${dil === "en" ? "/en/checkout" : "/odeme"}${s ? "?" + s : ""}`;
}

// forma: yalnız 400 istek / onay / fatura yanıtlarında birincil "Forma dön" adresi (formaDon); "Planlara dön" ikincil kalır.
// Plan/fiyat yok (t.plan, paket t.hata) retlerinde verilmez: aynı seçimle forma dönmek aynı rete döngü olur (YOL fyux11).
export function sayfa(dil, [baslik, govde], status, forma = null) {
  const t = METIN[dil];
  const html = `${basHtml(dil, baslik)}<body><header class="od-ust">${LOGO}</header><main><h1>${esc(baslik)}</h1><p>${esc(govde)}</p><p class="od-e">`
    + (forma ? `<a class="od-b" data-ck-birincil href="${esc(forma)}">${esc(t.forma)}</a>` : "")
    + `<a class="od-b" href="${APP}${t.plans}">${esc(t.geri)}</a><a class="od-b" href="${t.iletisimUrl}">${esc(t.iletisim)}</a></p></main></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": SAYFA_CSP } });
}

// İstek kökeni: Origin, yoksa (ya da "null") Referer'in kökeni
export function istekKoken(req) {
  const o = req.headers.get("origin");
  if (o && o !== "null") return o;
  try { return new URL(req.headers.get("referer") || "").origin; } catch { return null; }
}

export async function admin(env, userId) {
  try { return !!(await env.DB.prepare("SELECT 1 FROM user_perms WHERE user_id = ? AND perm = 'admin'").bind(userId).first()); }
  catch (e) { if (noTable(e)) return false; throw e; }
}

// Fatura alanları (formdan). E-posta hesaptan gelir. TRY: cep +905xxxxxxxxx; USD: uluslararası +<8-15 hane> de kabul.
// TCKN boşsa iyzico'ya "11111111111" gider (iyzico'nun kimliksiz satış için kabul ettiği değer; sandbox'ta teyit).
export function faturaOku(f, dil, para) {
  const t = METIN[dil].f;
  const ad = str(f.get("ad"), 60), soyad = str(f.get("soyad"), 60), adres = str(f.get("adres"), 300), sehir = str(f.get("sehir"), 60);
  const firma = str(f.get("firma"), 120), vd = str(f.get("vergi_dairesi"), 80);
  const ulke = para === "usd" ? str(f.get("ulke"), 60) || "Turkey" : "Turkey";
  let tel = String(f.get("tel") || "").replace(/[^\d+]/g, "");
  if (/^0?5\d{9}$/.test(tel)) tel = "+90" + tel.replace(/^0/, "");
  else if (/^905\d{9}$/.test(tel)) tel = "+" + tel;
  else if (/^00\d{8,15}$/.test(tel)) tel = "+" + tel.slice(2);
  const tckn = String(f.get("tckn") || "").replace(/\D/g, ""), vkn = String(f.get("vkn") || "").replace(/\D/g, "");
  if (ad.length < 2 || soyad.length < 2) return { hata: t.ad };
  if (!(/^\+905\d{9}$/.test(tel) || (para === "usd" && /^\+[1-9]\d{7,14}$/.test(tel)))) return { hata: t.tel };
  if (tckn && !/^\d{11}$/.test(tckn)) return { hata: t.tckn };
  if (vkn && !/^\d{10}$/.test(vkn)) return { hata: t.vkn };
  if (adres.length < 10) return { hata: t.adres };
  if (sehir.length < 2) return { hata: t.sehir };
  if (ulke.length < 2) return { hata: t.ulke };
  return { ad, soyad, gsm: tel, tckn, vkn, firma, vergi_dairesi: vd, adres, sehir, ulke };
}

// Kullanıcının yeni satın almayı engelleyen aboneliği: aktif, ya da dönemi süren iptal/ödenmedi.
// F18-14: tür başına ayrı (0049 abonelik.tur): ana plan ('plan') ek paketi ('viral') engellemez, tersi de.
const ENGEL_KOSUL = "(durum = 'aktif' OR (durum IN ('iptal', 'odenmedi') AND donem_bitis IS NOT NULL AND datetime(donem_bitis) > datetime('now')))";
const ENGEL_SQL = `SELECT id FROM abonelik WHERE user_id = ? AND tur = 'plan' AND ${ENGEL_KOSUL} LIMIT 1`;
export const ENGEL_EK_SQL = `SELECT id FROM abonelik WHERE user_id = ? AND tur = 'viral' AND ${ENGEL_KOSUL} LIMIT 1`;

// ---- uçlar ----
// index modülü: /odeme/donus ve /odeme/webhook Origin/IP/e-posta kapılarının dışında; öbürleri burada.
export async function odeme(req, url, env, origin, ctx) {
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/odeme/durum" && req.method === "GET") return durum(req, url, env, origin);
  if (p === "/odeme/sayfa" && req.method === "POST") return odemeSayfa(req, env);
  if (p === "/odeme/iptal" && req.method === "POST") return iptal(req, env, origin, ctx);
  if (p === "/odeme/donus" && (req.method === "GET" || req.method === "POST")) return donus(req, url, env, ctx);
  if (p === "/odeme/webhook" && req.method === "POST") return webhook(req, env, ctx);
  // F18-14 tek seferlik Viral / Viral Pro paketi (odeme-paket.js)
  if (p === "/odeme/paket" && req.method === "POST") return paketSayfa(req, env);
  if (p === "/odeme/paket/donus" && (req.method === "GET" || req.method === "POST")) return paketDonus(req, url, env, ctx);
  return jsonY({ ok: false }, 404, origin);
}

// GET /odeme/durum[?test=1]: oturumsuz da çalışır; Bearer oturumu varsa son abonelik özeti
async function durum(req, url, env, origin) {
  const c = iyzCfg(env);
  if (!c) return kapali(origin);
  const test = url.searchParams.get("test") === "1";
  let abonelik = null, user = null;
  const token = bearerToken(req);
  if (token && platformSite(env, origin) === SMC) {
    user = await sessionUser(env, token, SMC);
    if (user) {
      try { abonelik = await aboneOzet(env, user.id); }
      catch (e) { if (!noTable(e)) throw e; return kapali(origin); }
    }
  }
  // F18-14: viral_ek (aylık ek paket), paket (tek seferlik), fatura_kayitli (maskeli son fatura) — odeme-paket.js paketDurum
  const ek = await paketDurum(env, c, user, test, token);
  return jsonY({ ok: true, acik: !c.sandbox || test, test, sandbox: c.sandbox, para: c.para, abonelik, ...ek }, 200, origin);
}

// POST /odeme/sayfa (form): iyzico ödeme formunu başlatır, nonce'lu CSP'li sayfada gösterir
async function odemeSayfa(req, env) {
  let f;
  try { f = await req.formData(); } catch { return sayfa("tr", METIN.tr.istek, 400, formaDon(null, "tr")); }
  const dil = dilOf(f.get("dil"));
  const t = METIN[dil];
  if (platformSite(env, istekKoken(req)) !== SMC) return sayfa(dil, t.istek, 403);
  const c = iyzCfg(env);
  if (!c) return sayfa(dil, t.kapali, 503);
  if (await smcIpBanned(env, req, istekKoken(req))) return sayfa(dil, t.hata, 403);
  const tok = String(f.get("access_token") || "");
  const user = /^[A-Za-z0-9_-]{43}$/.test(tok) ? await sessionUser(env, tok, SMC) : null;
  if (!user) return sayfa(dil, t.oturum, 401);
  if (smtpReady(env) && user.email_verified === 0) return sayfa(dil, t.dogrula, 403);
  const istekTest = f.get("test") === "1";
  // Sandbox anahtarıyla yalnız test akışı (durum ucu acik:false der; doğrudan POST da geçmez)
  if (c.sandbox && !istekTest) return sayfa(dil, t.kapali, 503);
  const testPlan = str(f.get("plan"), 20) === "test";
  // F18-14 aylık Viral ek paketi: plan=viral (dönem hep aylık). Ana plan ENGEL'i bu yolda sorulmaz; ek paket ENGEL'i sorulur.
  const ekPlan = str(f.get("plan"), 20) === "viral";
  let plan, donem, para, ref, tur = "plan";
  if (testPlan) {
    if (!istekTest || !c.test || !(await admin(env, user.id))) return sayfa(dil, t.plan, 400);
    [plan, donem, para, ref] = ["basic", "aylik", "try", c.test];
  } else if (ekPlan) {
    [plan, donem, tur] = ["viral", "aylik", "viral"];
    para = str(f.get("para"), 5).toLowerCase() || (dil === "en" ? "usd" : "try");
    if (!ODEME_PARA.includes(para)) return sayfa(dil, t.plan, 400);
    ref = c.ek?.[para] || null;
    if (!ref) return sayfa(dil, t.ekKapali, 503);
    if (!(await viralAcik({ env, db: env.DB }, user.id))) return sayfa(dil, t.viralKapali, 403);
    if (!["basic", "pro"].includes(planOf(user))) return sayfa(dil, t.anaPlanYok, 409);
  } else {
    plan = str(f.get("plan"), 20); donem = str(f.get("donem"), 10); para = str(f.get("para"), 5).toLowerCase() || (dil === "en" ? "usd" : "try");
    if (!c.para.includes(para) && dil === "en" && !f.get("para")) para = "try";
    ref = ODEME_PLAN.includes(plan) && ODEME_DONEM.includes(donem) && c.para.includes(para) ? c.planlar[`${plan}_${donem}_${para}`] : null;
    if (!ref) return sayfa(dil, t.plan, 400);
  }
  if (f.get("onbilgi") !== "1" || f.get("mesafeli") !== "1") return sayfa(dil, t.onay, 400, formaDon(f, dil));
  let fa;
  try { fa = await faturaSec(env, f, dil, para, user.id); }
  catch (e) { if (noTable(e)) return sayfa(dil, t.kapali, 503); throw e; }
  if (fa.hata) return sayfa(dil, [t.fatura, fa.hata], 400, formaDon(f, dil));
  try {
    if (ekPlan) { if (await env.DB.prepare(ENGEL_EK_SQL).bind(user.id).first()) return sayfa(dil, t.ekVar, 409); }
    else if (await env.DB.prepare(ENGEL_SQL).bind(user.id).first()) return sayfa(dil, t.aktif, 409);
    const n = await env.DB.prepare("SELECT count(*) AS n FROM abonelik WHERE user_id = ? AND durum = 'bekliyor' AND created_at > datetime('now', '-1 hour')").bind(user.id).first();
    if ((n?.n || 0) >= 10) return sayfa(dil, t.cok, 429);
  } catch (e) { if (noTable(e)) return sayfa(dil, t.kapali, 503); throw e; }
  const adres = { contactName: `${fa.ad} ${fa.soyad}`, city: fa.sehir, country: fa.ulke, address: fa.adres };
  const r = await iyzFetch(c, "POST", "/v2/subscription/checkoutform/initialize", {
    locale: dil,
    callbackUrl: `${API}/odeme/donus`,
    pricingPlanReferenceCode: ref,
    subscriptionInitialStatus: "ACTIVE",
    customer: { name: fa.ad, surname: fa.soyad, email: user.email, gsmNumber: fa.gsm, identityNumber: fa.tckn || "11111111111", billingAddress: adres, shippingAddress: adres },
  });
  const icerik = r.ok ? String(r.j?.checkoutFormContent || r.d?.checkoutFormContent || "") : "";
  const token = r.ok ? str(r.j?.token || r.d?.token, 200) : "";
  if (!icerik || !token) return sayfa(dil, t.hata, 502);
  const fatura = { ...fa, eposta: user.email, dil, ...(testPlan && { test: true }) };
  try {
    // Ana plan INSERT'i tur sütununu yazmaz (DEFAULT 'plan'): 0049 göçünden önce deploy edilse de ana ödeme bozulmaz
    if (ekPlan) await env.DB.prepare("INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_plan_ref, token_hash, fatura_json, tur) VALUES (?, ?, ?, ?, 'bekliyor', ?, ?, ?, ?)")
      .bind(user.id, plan, donem, para.toUpperCase(), ref, await sha256(token), JSON.stringify(fatura), tur).run();
    else await env.DB.prepare("INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_plan_ref, token_hash, fatura_json) VALUES (?, ?, ?, ?, 'bekliyor', ?, ?, ?)")
      .bind(user.id, plan, donem, para.toUpperCase(), ref, await sha256(token), JSON.stringify(fatura)).run();
  } catch (e) { console.log("odeme bekliyor yazılamadı", String(e?.message || e).slice(0, 80)); return sayfa(dil, t.hata, 500); }
  return odemeHtml(dil, t.odemeBaslik, t.odemeNot, icerik);
}

// Kayıtlı fatura (F18-14 §3.5): fatura=kayitli → son fatura kaydı faturaOku ile yeniden doğrulanır; yoksa form alanları.
export async function faturaSec(env, f, dil, para, userId) {
  if (f.get("fatura") !== "kayitli") return faturaOku(f, dil, para);
  const k = await sonFatura(env, userId);
  if (!k) return { hata: METIN[dil].f.kayitli };
  return faturaOku(faturaGet(k), dil, para);
}

// iyzico ödeme formu sayfası (nonce'lu CSP). /odeme/sayfa ve /odeme/paket ortak.
export function odemeHtml(dil, baslik, not, icerik) {
  const t = METIN[dil];
  const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
  // fyux11: Vazgeç başlıkta, logonun karşısında ikincil düğme (formun üstünde hep görünür)
  const html = `${basHtml(dil, baslik)}<body><header class="od-ust">${LOGO}<a class="od-b" href="${APP}${t.plans}">${esc(t.vazgec)}</a></header>`
    + `<main><h1>${esc(baslik)}</h1><p>${esc(not)}</p>`
    + `<div id="iyzipay-checkout-form" class="responsive"></div>${icerik.replace(/<script\b/gi, `<script nonce="${nonce}"`)}</main></body></html>`;
  return new Response(html, { headers: {
    "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer",
    "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline'; style-src 'unsafe-inline' https:; img-src https: data:; font-src https: data:; connect-src https://*.iyzipay.com https://*.iyzico.com; frame-src https:; form-action 'self' https:; base-uri 'none'; frame-ancestors 'none'`,
  } });
}

// iyzico ödeme formu sonucu (tarayıcı iyzico'dan gelir; Origin kapısı yok). Sonuç iyzico'dan doğrulanır, token bekleyen satırla eşleşir.
async function donus(req, url, env, ctx) {
  let dil = "tr", viral = false;
  // F18-14: ek paket (tur='viral') dönüşü AI Video sayfasına: başarı ?viral=ek, öteki her sonuç ?viral=hata
  const geri = d => new Response(null, { status: 303, headers: {
    location: viral ? `${APP}${dil === "en" ? "/en/ai-video" : "/ai-video"}?viral=${d === "tamam" ? "ek" : "hata"}`
      : `${APP}${dil === "en" ? "/en/hesap/settings" : "/hesap/ayarlar"}?odeme=${d}`,
    "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  const c = iyzCfg(env, { bayraksiz: true });
  if (!c) return geri("hata");
  let token = "";
  if (req.method === "POST") { try { token = String((await req.formData()).get("token") || ""); } catch {} }
  else token = url.searchParams.get("token") || "";
  if (!/^[\w-]{10,200}$/.test(token)) return geri("hata");
  const th = await sha256(token);
  let row;
  try {
    row = await env.DB.prepare("SELECT * FROM abonelik WHERE token_hash = ? ORDER BY id DESC LIMIT 1").bind(th).first();
  } catch (e) { if (noTable(e)) return geri("hata"); throw e; }
  if (row) { try { dil = dilOf(JSON.parse(row.fatura_json || "{}").dil); } catch {} viral = row.tur === "viral"; }
  const rowTur = row?.tur === "viral" ? "viral" : "plan";
  // Aynı dönüş iki kez gelirse (geri tuşu, iyzico POST + GET) ikincisi zaten aktif satırı görür
  if (row && row.durum === "aktif") return geri("tamam");
  if (!row || row.durum !== "bekliyor" || (zamanOku(row.created_at) ?? 0) < Date.now() - 3 * 36e5) { console.log("odeme dönüş: bekleyen satır yok"); return geri("hata"); }
  const r = await iyzFetch(c, "GET", `/v2/subscription/checkoutform/${encodeURIComponent(token)}`);
  const d = r.ok ? r.d : null;
  if (!d || String(d.subscriptionStatus || "").toUpperCase() !== "ACTIVE") { console.log("odeme dönüş: abonelik ACTIVE değil", str(d?.subscriptionStatus, 20)); return geri("hata"); }
  const pl = planBul(c, d.pricingPlanReferenceCode);
  if (!pl || pl.plan !== row.plan || pl.donem !== row.donem || pl.para.toUpperCase() !== row.para || (pl.tur || "plan") !== rowTur || d.pricingPlanReferenceCode !== row.iyz_plan_ref) { console.log("odeme dönüş: plan uyuşmadı"); return geri("hata"); }
  const aboneRef = str(d.referenceCode, 80);
  if (!REF_RE.test(aboneRef)) return geri("hata");
  const now = Date.now();
  const bas = zamanOku(d.startDate) ?? now;
  const bitis = sqlZaman(Math.max(ayEkle(bas, DONEM_AY[row.donem] || 1), now + GUN));
  let fa = {};
  try { fa = JSON.parse(row.fatura_json || "{}"); } catch {}
  const musteriRef = str(d.customerReferenceCode, 80) || null;
  // Dönüş beklerken hesap silindiyse ya da başka sekmede ödenmiş başka abonelik varsa bu abonelik fazla: plan açılmaz
  let fazla = null;
  try {
    if (!(await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(row.user_id).first())) fazla = "hesap_yok";
    else if (await env.DB.prepare(`SELECT id FROM abonelik WHERE user_id = ? AND id <> ? AND tur = ? AND ${ENGEL_KOSUL} LIMIT 1`).bind(row.user_id, row.id, rowTur).first()) fazla = "cift";
  } catch (e) { console.log("odeme dönüş D1", String(e?.message || e).slice(0, 80)); return geri("hata"); }
  if (fazla) return fazlaKapat(env, c, row, aboneRef, musteriRef, fazla, geri);
  // Sıra önemli: perm_log ve users yalnız ilk ifade satırı değiştirdiyse (changes() aynı bağlantıdaki son ifade) yazılır;
  // iki dönüş yarışırsa ikincisi hiçbir şey yazmaz. NOT EXISTS: aynı anda öbür sekmenin dönüşü aktif yaptıysa bu satır bekliyor kalır.
  const st = [
    env.DB.prepare(`UPDATE abonelik SET durum = 'aktif', iyz_abonelik_ref = ?, iyz_musteri_ref = ?, donem_bitis = ?, updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'
      AND NOT EXISTS (SELECT 1 FROM abonelik b WHERE b.user_id = ? AND b.id <> ? AND b.tur = ? AND ${ENGEL_KOSUL.replace(/\b(durum|donem_bitis)\b/g, "b.$1")})`)
      .bind(aboneRef, musteriRef, bitis, row.id, row.user_id, row.id, rowTur),
    env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, ?, ?, 1 WHERE changes() > 0").bind(row.user_id, `odeme:${fa.test ? "test" : row.plan}_${row.donem}`),
  ];
  // Ek paket: users.plan'a dokunulmaz; ilk dönemin 5 Viral hakkı aynı batch'te (changes() zinciri: yalnız UPDATE değiştirdiyse)
  if (viral) st.push(...ekKrediSt(env.DB, row, bitis, now, aboneRef));
  // Test satırı plan açmaz; enterprise elle verilmiş plan korunur. changes(): bir önceki INSERT (yalnız ilk UPDATE değiştirdiyse 1)
  else if (!fa.test) st.push(env.DB.prepare("UPDATE users SET plan = ? WHERE id = ? AND (plan IS NULL OR plan IN ('demo', 'basic', 'pro')) AND changes() > 0").bind(row.plan, row.user_id));
  let res;
  try { res = await env.DB.batch(st); }
  catch (e) { console.log("odeme dönüş D1", String(e?.message || e).slice(0, 80)); return geri("hata"); }
  if (!res?.[0]?.meta?.changes) {
    // Satır değişmedi: ya öbür dönüş aktif yaptı (tamam) ya da öbür sekmenin aboneliği araya girdi (bu abonelik fazla)
    let simdi = null;
    try { simdi = await env.DB.prepare("SELECT durum FROM abonelik WHERE id = ?").bind(row.id).first(); } catch {}
    if (simdi?.durum === "bekliyor") return fazlaKapat(env, c, row, aboneRef, musteriRef, "cift", geri);
    return geri(simdi?.durum === "aktif" ? "tamam" : "hata");
  }
  arkaPlan(ctx, eposta(env, row.user_id, "alindi", { plan: row.plan, donem: row.donem, bitis }));
  return geri("tamam");
}

// Fazla abonelik (çift ödeme ya da silinmiş hesap): iyzico'da hemen iptal; iptal olduysa satır 'bitti' (ilk çekimin iadesi elle,
// perm_log odeme:fazla_*). İptal edilemezse satır ref'iyle 'aktif' yazılır: iptal ucu, hesap silme ve cron onu görür; plan açılmaz.
async function fazlaKapat(env, c, row, aboneRef, musteriRef, neden, geri) {
  const iptalOldu = await iyzIptalEt(c, aboneRef);
  console.log("odeme fazla abonelik", neden, iptalOldu ? "iptal edildi, iade elle" : "IPTAL EDILEMEDI");
  try {
    await env.DB.batch([
      env.DB.prepare(`UPDATE abonelik SET durum = ?, iyz_abonelik_ref = ?, iyz_musteri_ref = ?, donem_bitis = datetime('now'), iptal_zaman = ${iptalOldu ? "datetime('now')" : "NULL"}, updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'`)
        .bind(iptalOldu ? "bitti" : "aktif", aboneRef, musteriRef, row.id),
      env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, ?, ?, 0 WHERE changes() > 0").bind(row.user_id, `odeme:fazla_${neden}${iptalOldu ? "" : "_iptalsiz"}`),
    ]);
  } catch (e) { console.log("odeme fazla D1", String(e?.message || e).slice(0, 80)); }
  return geri("hata");
}

// iyzico webhook: abonelik yenileme çekimi başarılı/başarısız. 2xx dönmezsek iyzico yeniden dener; tanımadığımız ya da
// abonelik dışı olaya 200 (ilk ödeme bildirimi "Direct" biçimde gelebilir).
const OLAY = { "subscription.order.success": "success", "subscription.order.failure": "failure" };
async function webhook(req, env, ctx) {
  const c = iyzCfg(env, { bayraksiz: true });
  if (!c) return jsonY({ ok: false, error: "odeme_kapali" }, 503);
  let b;
  try { b = JSON.parse(await req.text()); } catch { console.log("iyzico webhook: gövde okunamadı"); return new Response("ok"); }
  const tur = str(b?.iyziEventType, 60), sub = str(b?.subscriptionReferenceCode, 80), ord = str(b?.orderReferenceCode, 80), cus = str(b?.customerReferenceCode, 80);
  // F18-14 tek seferlik paket ödemesi (Checkout Form bildirimi): abonelik ref'i yok, ödeme id + token + conv var
  if (!sub && b?.iyziPaymentId != null && b?.token && b?.paymentConversationId) return paketWebhook(env, c, b, req.headers.get("x-iyz-signature-v3") || "");
  if (!tur || !sub || !ord) return new Response("ok");
  const imza = req.headers.get("x-iyz-signature-v3") || "";
  if (!iyzEsit(imza, await webhookImza(c, { iyziEventType: tur, subscriptionReferenceCode: sub, orderReferenceCode: ord, customerReferenceCode: cus }))) {
    console.log("iyzico webhook: imza tutmadı"); return new Response("imza", { status: 401 });
  }
  const olay = OLAY[tur];
  if (!olay) return new Response("ok");
  let row;
  try { row = await env.DB.prepare("SELECT * FROM abonelik WHERE iyz_abonelik_ref = ?").bind(sub).first(); }
  catch (e) { if (noTable(e)) return jsonY({ ok: false, error: "odeme_kapali" }, 503); throw e; }
  if (!row) { console.log("iyzico webhook: bilinmeyen abonelik", tur); return new Response("ok"); }
  let fa = {};
  try { fa = JSON.parse(row.fatura_json || "{}"); } catch {}
  const yeni = `NOT EXISTS (SELECT 1 FROM odeme_olay WHERE tur = ? AND abonelik_ref = ? AND order_ref = ?)`;
  const st = [];
  const now = Date.now();
  let bitis = row.donem_bitis;
  if (olay === "success") {
    const b0 = zamanOku(row.donem_bitis);
    // Yalnız bitişe ≤7 gün kaldıysa (ya da geçtiyse / bitti satırda) bir dönem ekle: ilk siparişin webhook'u dönemi iki kez uzatmasın
    if (b0 == null || b0 - now <= 7 * GUN || row.durum === "bitti") bitis = sqlZaman(donemUzat(b0, row.donem, now));
    st.push(env.DB.prepare(`UPDATE abonelik SET durum = 'aktif', donem_bitis = ?, updated_at = datetime('now') WHERE id = ? AND durum IN ('aktif', 'odenmedi', 'bitti') AND ${yeni}`)
      .bind(bitis, row.id, tur, sub, ord));
    // Ek paket: dönemin 5 hakkı (odeme_ref dönem bitiş gününe bağlı: ilk siparişin webhook'u dönüşle aynı ref'e düşer, yazılmaz)
    if (row.tur === "viral") st.push(...ekKrediSt(env.DB, row, bitis, now));
    else if (!fa.test) st.push(env.DB.prepare(`UPDATE users SET plan = ? WHERE id = ? AND (plan IS NULL OR plan IN ('demo', 'basic', 'pro')) AND plan IS NOT ? AND ${yeni}`)
      .bind(row.plan, row.user_id, row.plan, tur, sub, ord));
  } else {
    st.push(env.DB.prepare(`UPDATE abonelik SET durum = 'odenmedi', updated_at = datetime('now') WHERE id = ? AND durum = 'aktif' AND ${yeni}`)
      .bind(row.id, tur, sub, ord));
  }
  st.push(env.DB.prepare("INSERT OR IGNORE INTO odeme_olay (tur, abonelik_ref, order_ref) VALUES (?, ?, ?)").bind(tur, sub, ord));
  let res;
  try { res = await env.DB.batch(st); }
  catch (e) { console.log("iyzico webhook D1", String(e?.message || e).slice(0, 80)); return new Response("db", { status: 500 }); }
  if (olay === "failure" && res?.[0]?.meta?.changes) arkaPlan(ctx, eposta(env, row.user_id, "alinamadi", { plan: row.plan, donem: row.donem, bitis: row.donem_bitis }));
  return new Response("ok");
}

// POST /odeme/iptal (oturum + Origin): iyzico'da yenileme durur, plan donem_bitis'e kadar sürer
async function iptal(req, env, origin, ctx) {
  if (platformSite(env, origin) !== SMC) return jsonY({ ok: false, error: "origin" }, 403, origin);
  const c = iyzCfg(env, { bayraksiz: true });
  if (!c) return kapali(origin);
  const user = await sessionUser(env, bearerToken(req), SMC);
  if (!user) return jsonY({ ok: false, error: "auth" }, 401, origin);
  // F18-14: isteğe bağlı JSON {"tur":"viral"} yalnız ek paketi iptal eder; gövde yok/bozuk/başka değer → ana plan (geri uyumlu)
  let tur = "plan";
  try { if (JSON.parse((await req.text()) || "{}")?.tur === "viral") tur = "viral"; } catch {}
  let row;
  try {
    row = await env.DB.prepare("SELECT * FROM abonelik WHERE user_id = ? AND tur = ? AND durum IN ('aktif', 'odenmedi') AND iyz_abonelik_ref IS NOT NULL ORDER BY id DESC LIMIT 1").bind(user.id, tur).first();
  } catch (e) { if (noTable(e)) return kapali(origin); throw e; }
  if (!row) return jsonY({ ok: false, error: "abonelik_yok" }, 404, origin);
  if (!(await iyzIptalEt(c, row.iyz_abonelik_ref))) return jsonY({ ok: false, error: "iptal_edilemedi" }, 502, origin);
  try {
    const res = await env.DB.batch([
      env.DB.prepare("UPDATE abonelik SET durum = 'iptal', iptal_zaman = datetime('now'), updated_at = datetime('now') WHERE id = ? AND durum IN ('aktif', 'odenmedi')").bind(row.id),
      env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (?, ?, ?, 0)").bind(user.id, user.id, tur === "viral" ? "odeme:viral_iptal" : "odeme:iptal"),
    ]);
    if (!res?.[0]?.meta?.changes) throw new Error("satır değişmedi");
  } catch (e) {
    // iyzico'da iptal oldu ama D1 yazılamadı: sessiz başarı yok (yanıt 500; cron dönem sonunda iyzico'dan teyitle odenmedi/bitti yapar)
    console.log("odeme iptal D1", String(e?.message || e).slice(0, 80));
    return jsonY({ ok: false, error: "kayit_yazilamadi" }, 500, origin);
  }
  arkaPlan(ctx, eposta(env, user.id, "iptal", { plan: row.plan, donem: row.donem, bitis: row.donem_bitis }));
  if (tur === "viral") return jsonY({ ok: true, viral_ek: await ekOzet(env, user.id) }, 200, origin);
  return jsonY({ ok: true, abonelik: await aboneOzet(env, user.id) }, 200, origin);
}

// iyzico'da iptal. İptal isteği reddedilirse abonelik iyzico'dan okunur: zaten CANCELED/EXPIRED ise (önceki iptal D1'e
// yazılamamış, iyzico'da elle kapatılmış) yenileme durmuş demektir → true. Okunamazsa ya da başka durumdaysa false.
const IPTAL_DURUM = new Set(["CANCELED", "CANCELLED", "EXPIRED"]);
export async function iyzIptalEt(c, ref) {
  const yol = `/v2/subscription/subscriptions/${encodeURIComponent(ref)}`;
  const r = await iyzFetch(c, "POST", `${yol}/cancel`, {});
  if (r.ok) return true;
  const x = await iyzFetch(c, "GET", yol);
  if (!x.ok) return false;
  const d = Array.isArray(x.d?.items) ? x.d.items[0] : x.d;
  return IPTAL_DURUM.has(String(d?.subscriptionStatus || "").toUpperCase());
}

// ---- platform modülü için ----
const aboneSatir = r => (r ? { plan: r.plan, donem: r.donem, para: r.para, durum: r.durum, donem_bitis: r.donem_bitis, ...(r.iptal_zaman && { iptal_zaman: r.iptal_zaman }) } : null);
const ekSatir = r => (r ? { durum: r.durum, para: r.para, donem_bitis: r.donem_bitis, ...(r.iptal_zaman && { iptal_zaman: r.iptal_zaman }) } : null);
// /odeme/durum: son (bekleyen dışı) aboneliğin özeti; yoksa ya da tablo yoksa null
export async function aboneOzet(env, userId) {
  let r;
  try {
    r = await env.DB.prepare("SELECT plan, donem, para, durum, donem_bitis, iptal_zaman FROM abonelik WHERE user_id = ? AND tur = 'plan' AND durum <> 'bekliyor' ORDER BY id DESC LIMIT 1").bind(userId).first();
  } catch (e) { if (noTable(e)) return null; throw e; }
  return aboneSatir(r);
}
// F18-14 /odeme/durum, /odeme/iptal: son (bekleyen dışı) aylık Viral ek paketinin özeti; yoksa / göç yoksa null
export async function ekOzet(env, userId) {
  let r;
  try {
    r = await env.DB.prepare("SELECT durum, para, donem_bitis, iptal_zaman FROM abonelik WHERE user_id = ? AND tur = 'viral' AND durum <> 'bekliyor' ORDER BY id DESC LIMIT 1").bind(userId).first();
  } catch (e) { if (noTable(e)) return null; throw e; }
  return ekSatir(r);
}
// hsux2 (HI-11) /auth/me: aboneOzet + ekOzet tek sorguda (tur başına bekleyen dışı en yeni satır; idx_abonelik_user_tur).
// { abone, ek } ikisi de aboneOzet/ekOzet ile aynı biçimde; tablo yoksa ikisi de null.
export async function hesapAbonelik(env, userId) {
  let rows;
  try {
    rows = (await env.DB.prepare(`SELECT tur, plan, donem, para, durum, donem_bitis, iptal_zaman FROM abonelik WHERE id IN
      (SELECT MAX(id) FROM abonelik WHERE user_id = ? AND tur IN ('plan', 'viral') AND durum <> 'bekliyor' GROUP BY tur)`).bind(userId).all()).results || [];
  } catch (e) { if (noTable(e)) return { abone: null, ek: null }; throw e; }
  return { abone: aboneSatir(rows.find(r => r.tur === "plan")), ek: ekSatir(rows.find(r => r.tur === "viral")) };
}
// Ek paket dönemi hakkı: abonelik UPDATE'inin HEMEN arkasına konur (changes() o deyime bakar). 5 vr, son_kullanma = dönem bitişi,
// odeme_ref "ek:<abonelik ref>:<bitiş günü>" UNIQUE (dönüş, webhook, cron aynı dönemi bir kez yazar). Dönen 2 deyim: bakiye + perm_log.
export function ekKrediSt(db, row, bitisSql, now = Date.now(), aboneRef = row.iyz_abonelik_ref) {
  const usd = String(row.para || "").toUpperCase() === "USD";
  const bitisMs = zamanOku(bitisSql) ?? (now + 31 * GUN);
  const ref = `ek:${aboneRef}:${String(bitisSql).slice(0, 10)}`;
  return [
    db.prepare(`INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma)
      SELECT ?, 'vr', ?, ?, 'odeme', ?, ?, ?, ?, ? WHERE changes() > 0 ON CONFLICT(odeme_ref) DO NOTHING`)
      .bind(row.user_id, VIRAL_EK.adet, VIRAL_EK.adet, ref, (usd ? VIRAL_EK.usd : VIRAL_EK.tl) * 100, usd ? "USD" : "TRY", now, bitisMs),
    db.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, ?, ?, 1 WHERE changes() > 0").bind(row.user_id, `odeme:viral_aylik:+${VIRAL_EK.adet}`),
  ];
}
// Yönetimde plan değişikliği uyarısı: iyzico'da yenilenen abonelik var mı
export async function aktifAbonelikVar(env, userId) {
  try { return !!(await env.DB.prepare("SELECT 1 FROM abonelik WHERE user_id = ? AND tur = 'plan' AND durum IN ('aktif', 'odenmedi') LIMIT 1").bind(userId).first()); }
  catch (e) { if (noTable(e)) return false; throw e; }
}
// Hesap silme: yenilenen her aboneliği iyzico'da iptal et. Yoksa / tablo yoksa true; biri iptal edilemezse (anahtar yok dahil) false.
export async function abonelikIptalHesap(env, userId) {
  let rows;
  try {
    rows = (await env.DB.prepare("SELECT id, iyz_abonelik_ref FROM abonelik WHERE user_id = ? AND durum IN ('aktif', 'odenmedi') AND iyz_abonelik_ref IS NOT NULL").bind(userId).all()).results || [];
  } catch (e) { if (noTable(e)) return true; throw e; }
  if (!rows.length) return true;
  const c = iyzCfg(env, { bayraksiz: true });
  if (!c) return false;
  for (const r of rows) {
    if (!(await iyzIptalEt(c, r.iyz_abonelik_ref))) return false;
    await env.DB.prepare("UPDATE abonelik SET durum = 'iptal', iptal_zaman = datetime('now'), updated_at = datetime('now') WHERE id = ?").bind(r.id).run();
  }
  return true;
}

// ---- saatlik cron ----
// butce {sub, d1}: kalan alt istek / D1 ifadesi (batch içindeki her ifade ayrı sayılır). Döner {sub, d1} harcanan. Tablo yoksa sessiz (1 sorgu).
// 1) iptal/odenmedi ve donem_bitis + 3 gün geçmiş → bitti; kullanıcının başka geçerli aboneliği yoksa ve planı bu aboneliğin
//    planıysa users.plan = 'demo'; perm_log odeme:bitti. Anahtar gerekmez. 7 günden eski bekleyen satırlar (fatura verisi) silinir.
// 2) aktif ama donem_bitis + 3 gün geçmiş (webhook kaçmış) → iyzico'dan teyit: ACTIVE ise bir dönem uzat, değilse odenmedi.
export async function odemeCron(env, butce = {}) {
  let d1 = 0, sub = 0;
  const d1Max = Math.max(0, butce.d1 ?? 50), subMax = Math.max(0, butce.sub ?? 50);
  if (d1Max < 5) return { sub, d1 };
  let rows;
  try {
    d1++;
    rows = (await env.DB.prepare("SELECT id, tur FROM abonelik WHERE durum IN ('iptal', 'odenmedi') AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now') ORDER BY id LIMIT 20").all()).results || [];
  } catch (e) { if (noTable(e)) return { sub, d1 }; throw e; }
  const temizle = env.DB.prepare("DELETE FROM abonelik WHERE durum = 'bekliyor' AND created_at < datetime('now', '-7 days')");
  d1 += rows.length ? 4 : 1;
  if (rows.length) {
    const ids = JSON.stringify(rows.map(r => r.id));
    const IDS = "SELECT value FROM json_each(?)";
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, user_id, 'odeme:bitti', 0 FROM abonelik WHERE id IN (${IDS}) AND durum IN ('iptal', 'odenmedi')`).bind(ids),
      env.DB.prepare(`UPDATE users SET plan = 'demo' WHERE plan IN ('basic', 'pro')
        AND EXISTS (SELECT 1 FROM abonelik a WHERE a.user_id = users.id AND a.id IN (${IDS}) AND a.tur = 'plan' AND a.durum IN ('iptal', 'odenmedi') AND a.plan = users.plan
          AND json_extract(a.fatura_json, '$.test') IS NULL)
        AND NOT EXISTS (SELECT 1 FROM abonelik b WHERE b.user_id = users.id AND b.id NOT IN (${IDS}) AND b.tur = 'plan'
          AND (b.durum = 'aktif' OR (b.durum IN ('iptal', 'odenmedi') AND datetime(b.donem_bitis, '+3 days') >= datetime('now'))))`).bind(ids, ids),
      env.DB.prepare(`UPDATE abonelik SET durum = 'bitti', updated_at = datetime('now') WHERE id IN (${IDS}) AND durum IN ('iptal', 'odenmedi')`).bind(ids),
      temizle,
    ]);
  } else await temizle.run();
  const c = iyzCfg(env, { bayraksiz: true });
  const n = Math.min(20, subMax, d1Max - d1 - 1);
  if (c && n >= 1) {
    d1++;
    const gec = (await env.DB.prepare("SELECT id, user_id, tur, para, donem, donem_bitis, iyz_abonelik_ref FROM abonelik WHERE durum = 'aktif' AND iyz_abonelik_ref IS NOT NULL AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now') ORDER BY donem_bitis LIMIT ?").bind(n).all()).results || [];
    const st = [], now = Date.now();
    for (const r of gec) {
      sub++;
      const x = await iyzFetch(c, "GET", `/v2/subscription/subscriptions/${encodeURIComponent(r.iyz_abonelik_ref)}`);
      if (!x.ok) continue; // ağ/iyzico hatası: sonraki saat
      const d = Array.isArray(x.d?.items) ? x.d.items[0] : x.d;
      const s = String(d?.subscriptionStatus || "").toUpperCase();
      if (s === "ACTIVE") {
        const yeniBitis = sqlZaman(donemUzat(zamanOku(r.donem_bitis), r.donem, now));
        st.push(env.DB.prepare("UPDATE abonelik SET donem_bitis = ?, updated_at = datetime('now') WHERE id = ? AND durum = 'aktif'").bind(yeniBitis, r.id));
        // Ek paket: webhook kaçtıysa dönemin 5 hakkı burada (aynı ref, webhook sonra gelirse yazılmaz)
        if (r.tur === "viral") st.push(...ekKrediSt(env.DB, r, yeniBitis, now));
      } else if (s) st.push(env.DB.prepare("UPDATE abonelik SET durum = 'odenmedi', updated_at = datetime('now') WHERE id = ? AND durum = 'aktif'").bind(r.id));
    }
    if (st.length) { d1 += st.length; await env.DB.batch(st); }
  }
  // 3) F18-14 K6: ana planı Demo'ya düşmüş kullanıcının yenilenen Viral ek paketi iyzico'da durdurulur (saatte 1 satır)
  if (c && sub < subMax && d1Max - d1 >= 4) {
    d1++;
    const k6 = await env.DB.prepare(`SELECT a.id, a.user_id, a.iyz_abonelik_ref FROM abonelik a JOIN users u ON u.id = a.user_id
      WHERE a.tur = 'viral' AND a.durum IN ('aktif', 'odenmedi') AND a.iyz_abonelik_ref IS NOT NULL AND COALESCE(u.plan, 'demo') = 'demo' ORDER BY a.id LIMIT 1`).first();
    if (k6) {
      sub++;
      if (await iyzIptalEt(c, k6.iyz_abonelik_ref)) {
        d1 += 2;
        await env.DB.batch([
          env.DB.prepare("UPDATE abonelik SET durum = 'iptal', iptal_zaman = datetime('now'), updated_at = datetime('now') WHERE id = ? AND durum IN ('aktif', 'odenmedi')").bind(k6.id),
          env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, ?, 'odeme:viral_iptal_otomatik', 0 WHERE changes() > 0").bind(k6.user_id),
        ]);
      }
    }
  }
  // 4) F18-14 tek seferlik paket siparişleri: dönüşü kaçan "bekliyor" satırlarını iyzico'dan teyit + eskileri temizle
  const kalan = { sub: Math.max(0, subMax - sub), d1: Math.max(0, d1Max - d1) };
  if (c && kalan.d1 >= 3) {
    const p = await paketCron(env, c, kalan);
    sub += p?.sub || 0; d1 += p?.d1 || 0;
  }
  return { sub, d1 };
}

// ---- e-posta ----
const PLAN_AD = { basic: "Basic", pro: "Pro" };
const PLAN_AD_DIL = { tr: { viral: "Viral ek paket" }, en: { viral: "Viral add-on" } };
const MAIL = {
  tr: {
    donem: { aylik: "aylık", yillik: "yıllık" },
    alindi: (p, d, b) => ["Ödemeniz alındı", `Social Media Corner ${p} (${d}) aboneliğiniz başladı. Sonraki yenileme: ${b}. Faturanız e-posta ile ayrıca gönderilecek.`],
    alinamadi: (p, d, b) => ["Ödemeniz alınamadı", `${p} (${d}) aboneliğinizin yenileme ödemesi alınamadı. Kartınızı kontrol edin; sorun sürerse planınız ${b} tarihinden 3 gün sonra Demo'ya döner. Yardım için bizimle iletişime geçin.`],
    alinamadi_ek: (p, d, b) => ["Ödemeniz alınamadı", `${p} (${d}) yenileme ödemesi alınamadı. Kartınızı kontrol edin; ödeme alınamazsa bu dönem için 5 Viral hakkı eklenmez. Ana planınız etkilenmez.`],
    iptal: (p, d, b) => ["Aboneliğiniz iptal edildi", `${p} (${d}) aboneliğinizin otomatik yenilemesi durduruldu. Planınız ${b} tarihine kadar açık kalır.`],
    ayar: "Hesap ayarları",
  },
  en: {
    donem: { aylik: "monthly", yillik: "yearly" },
    alindi: (p, d, b) => ["Payment received", `Your Social Media Corner ${p} (${d}) subscription has started. Next renewal: ${b}. Your invoice will be sent separately by email.`],
    alinamadi: (p, d, b) => ["Payment failed", `We could not collect the renewal payment for your ${p} (${d}) subscription. Please check your card; if it keeps failing your plan returns to Demo 3 days after ${b}. Contact us if you need help.`],
    alinamadi_ek: (p, d, b) => ["Payment failed", `We could not collect the renewal payment for your ${p} (${d}). Please check your card; without payment the 5 Viral credits for this period are not added. Your main plan is not affected.`],
    iptal: (p, d, b) => ["Subscription cancelled", `Auto-renewal for your ${p} (${d}) subscription is off. Your plan stays active until ${b}.`],
    ayar: "Account settings",
  },
};
const tarihYaz = (v, dil) => { const ms = zamanOku(v); return ms == null ? "-" : new Date(ms).toLocaleDateString(dil === "en" ? "en-GB" : "tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" }); };
export const arkaPlan = (ctx, p) => { const q = p.catch(e => console.log("odeme e-posta", String(e?.message || e).slice(0, 80))); if (ctx?.waitUntil) ctx.waitUntil(q); return q; };

async function eposta(env, userId, tur, { plan, donem, bitis }) {
  if (!smtpReady(env)) return;
  const u = await env.DB.prepare("SELECT id, name, email, lang FROM users WHERE id = ?").bind(userId).first();
  if (!u?.email) return;
  const dil = dilOf(u.lang), m = MAIL[dil];
  if (plan === "viral" && m[tur + "_ek"]) tur += "_ek";
  const [konu, govde] = m[tur](PLAN_AD_DIL[dil][plan] || PLAN_AD[plan] || plan, m.donem[donem] || donem, tarihYaz(bitis, dil));
  const link = `${APP}${dil === "en" ? "/en/hesap/settings" : "/hesap/ayarlar"}`;
  const hi = dil === "en" ? `Hi ${u.name},` : `Merhaba ${u.name},`;
  let err = null;
  try {
    await smtpSend(env, {
      to: u.email, from: { email: smtpFrom(env), name: "Social Media Corner" }, subject: konu,
      text: `${hi}\n\n${govde}\n\n${m.ayar}: ${link}\n\nSocial Media Corner\n`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px"><p>${esc(hi)}</p><p>${esc(govde)}</p>`
        + `<p><a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${esc(m.ayar)}</a></p><p>Social Media Corner</p></div>`,
    });
  } catch (e) { err = e; }
  await env.DB.prepare("INSERT INTO mail_log (user_id, kind, ok, error) VALUES (?, ?, ?, ?)")
    .bind(u.id, `odeme_${tur}`, err ? 0 : 1, err ? noEmail(err?.message || err).slice(0, 300) : null).run().catch(() => {});
}
