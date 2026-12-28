// F18-14 tek seferlik Viral / Viral Pro paketi (21 Ara 2026): iyzico Checkout Form (paymentGroup PRODUCT, tek çekim).
// Uçlar (odeme.js yönlendirir):
//   POST /odeme/paket (form; Origin + IP + e-posta kapısı index.js'te) → iyzico ödeme formu sayfası (nonce'lu CSP)
//   GET|POST /odeme/paket/donus (Origin kapısı yok; iyzico tarayıcıyı döndürür) → 303 /ai-video?viral=tamam|bekliyor|hata
//   /odeme/webhook paket dalı → paketWebhook (V3 imza; gövdeye güvenilmez, her zaman iyzico'dan sorulur)
//   odemeCron → paketCron (dönüş + webhook kaçarsa yoklama, eski satır temizliği)
// Fiyat kodda (plans.js PAKET_KATALOG); tutar kuruş/cent. Ödeme doğrulanınca aynı D1 batch'inde: paket_siparis odendi →
// aivideo_bakiye (kaynak 'odeme', odeme_ref "pk:<paymentId>" UNIQUE, 12 ay) → perm_log. changes() zinciri: çift dönüş/webhook/cron
// yarışında yalnız ilk yol yazar. token yalnız sha256 (token_hash); ödendikten sonra da tutulur (ikinci dönüş satırı bulup "tamam"
// der; yeniden kullanım durum='bekliyor' koşuluyla engellenir).
import {
  API, APP, SMC, REF_RE, ODEME_PARA, noTable, hex, sha256, str, METIN, dilOf, sayfa, istekKoken, admin, iyzFetch, iyzHmac, iyzEsit,
  faturaSec, odemeHtml, ekOzet, ENGEL_EK_SQL, iyzCfg, formaDon,
} from "./odeme.js";
import { PAKET_KATALOG, planLimits, planOf } from "./plans.js";
import { viralAcik, kilitli, sonKullanma } from "./aivideo-viral-kota.js";
import { proGorunur } from "./aivideo-pro.js";
import { sessionUser, smcIpBanned, platformSite } from "./platform.js";
import { smtpReady } from "./smtp.js";

const SAAT = 36e5;
const TOKEN_RE = /^[\w-]{10,200}$/;
const PAKET_AD = {
  tr: { vr_tekli: "Viral tekli paket", vr_besli: "Viral 5'li paket", vp_tekli: "Viral Pro tekli paket", vp_uclu: "Viral Pro 3'lü paket", vr_test: "Viral test paketi" },
  en: { vr_tekli: "Viral single pack", vr_besli: "Viral 5-pack", vp_tekli: "Viral Pro single pack", vp_uclu: "Viral Pro 3-pack", vr_test: "Viral test pack" },
};
const fiyat = kurus => (kurus / 100).toFixed(2);
const zaman = v => { const ms = Date.parse(String(v || "").replace(" ", "T") + "Z"); return Number.isFinite(ms) ? ms : null; };

// Kullanıcıya satılabilen paket anahtarları (sıra katalogdaki gibi). vp yalnız Viral Pro kapısı açıkken; vr_test yalnız yönetim + test.
async function satilabilir(env, user, token, { test = false, yon } = {}) {
  const pro = await proGorunur({ env, db: env.DB, origin: APP, token }).catch(() => false);
  const yonetim = yon ?? (test ? await admin(env, user.id) : false);
  return Object.keys(PAKET_KATALOG).filter(k => {
    const p = PAKET_KATALOG[k];
    if (p.test) return test && yonetim;
    return p.tur === "vr" || pro;
  });
}

// ---- POST /odeme/paket ----
export async function paketSayfa(req, env) {
  let f;
  try { f = await req.formData(); } catch { return sayfa("tr", METIN.tr.istek, 400, formaDon(null, "tr", true)); }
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
  if (c.sandbox && !istekTest) return sayfa(dil, t.kapali, 503);
  if (!(await viralAcik({ env, db: env.DB }, user.id))) return sayfa(dil, t.viralKapali, 403);
  const anahtar = str(f.get("paket"), 20);
  const k = Object.hasOwn(PAKET_KATALOG, anahtar) ? PAKET_KATALOG[anahtar] : null;
  const para = str(f.get("para"), 5).toLowerCase() || (dil === "en" ? "usd" : "try");
  if (!k || !ODEME_PARA.includes(para)) return sayfa(dil, t.hata, 400, formaDon(f, dil, true));
  if (k.tur === "vp" && !(await proGorunur({ env, db: env.DB, origin: APP, token: tok }))) return sayfa(dil, t.viralKapali, 403);
  if (k.test && (!istekTest || !(await admin(env, user.id)))) return sayfa(dil, t.hata, 403);
  if (!c.para.includes(para) || (para === "try" ? k.tl : k.usd) == null) return sayfa(dil, t.hata, 400, formaDon(f, dil, true));
  if (f.get("onbilgi") !== "1" || f.get("mesafeli") !== "1") return sayfa(dil, t.onay, 400, formaDon(f, dil, true));
  let fa;
  try { fa = await faturaSec(env, f, dil, para, user.id); }
  catch (e) { if (noTable(e)) return sayfa(dil, t.kapali, 503); throw e; }
  if (fa.hata) return sayfa(dil, [t.fatura, fa.hata], 400, formaDon(f, dil, true));
  // Kilitli hesapta (demo / deneme bitti) hak düşmez: alınan paket kullanılamaz
  if (kilitli(planLimits(user))) return sayfa(dil, t.anaPlanYok, 409);
  try {
    const n = await env.DB.prepare("SELECT count(*) AS n FROM paket_siparis WHERE user_id = ? AND durum = 'bekliyor' AND created_at > datetime('now', '-1 hour')").bind(user.id).first();
    if ((n?.n || 0) >= 10) return sayfa(dil, t.cok, 429);
  } catch (e) { if (noTable(e)) { console.log("odeme paket: migration_pending"); return sayfa(dil, t.kapali, 503); } throw e; }
  const tutar = Math.round((para === "try" ? k.tl : k.usd) * 100);
  const PARA = para.toUpperCase();
  const conv = "pk_" + hex(crypto.getRandomValues(new Uint8Array(16)));
  const test = k.test || c.sandbox ? 1 : 0;
  const fatura = { ...fa, eposta: user.email, dil, ...(test && { test: true }) };
  let id;
  try {
    const r = await env.DB.prepare("INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, durum, conv_id, test, fatura_json) VALUES (?, ?, ?, ?, ?, ?, 'bekliyor', ?, ?, ?)")
      .bind(user.id, anahtar, k.tur, k.adet, tutar, PARA, conv, test, JSON.stringify(fatura)).run();
    id = r?.meta?.last_row_id;
  } catch (e) { console.log("odeme paket bekliyor yazılamadı", String(e?.message || e).slice(0, 80)); return sayfa(dil, t.hata, 500); }
  if (!id) return sayfa(dil, t.hata, 500);
  const adres = { contactName: `${fa.ad} ${fa.soyad}`, city: fa.sehir, country: fa.ulke, address: fa.adres };
  const r = await iyzFetch(c, "POST", "/payment/iyzipos/checkoutform/initialize/auth/ecom", {
    locale: dil, conversationId: conv,
    price: fiyat(tutar), paidPrice: fiyat(tutar), currency: PARA,
    basketId: "p" + id, paymentGroup: "PRODUCT",
    callbackUrl: `${API}/odeme/paket/donus`,
    enabledInstallments: [1],
    buyer: {
      id: "u" + user.id, name: fa.ad, surname: fa.soyad, gsmNumber: fa.gsm, email: user.email, identityNumber: fa.tckn || "11111111111",
      registrationAddress: fa.adres, ip: req.headers.get("cf-connecting-ip") || "127.0.0.1", city: fa.sehir, country: fa.ulke,
    },
    billingAddress: adres,
    basketItems: [{ id: anahtar, name: PAKET_AD[dil][anahtar], category1: "AI Video", itemType: "VIRTUAL", price: fiyat(tutar) }],
  });
  const icerik = r.ok ? String(r.j?.checkoutFormContent || r.d?.checkoutFormContent || "") : "";
  const token = r.ok ? str(r.j?.token || r.d?.token, 200) : "";
  try {
    if (!icerik || !token) {
      await env.DB.prepare("UPDATE paket_siparis SET durum = 'hata', hata_kod = ?, updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'")
        .bind("iyz_" + str(r.j?.errorCode || "init", 30), id).run();
      return sayfa(dil, t.hata, 502);
    }
    await env.DB.prepare("UPDATE paket_siparis SET token_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(await sha256(token), id).run();
  } catch (e) { console.log("odeme paket D1", String(e?.message || e).slice(0, 80)); return sayfa(dil, t.hata, 500); }
  return odemeHtml(dil, t.paketBaslik, t.paketNot, icerik);
}

// ---- GET|POST /odeme/paket/donus ----
export async function paketDonus(req, url, env) {
  let dil = "tr";
  const geri = d => new Response(null, { status: 303, headers: {
    location: `${APP}${dil === "en" ? "/en/ai-video" : "/ai-video"}?viral=${d}`, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  const c = iyzCfg(env, { bayraksiz: true });
  if (!c) return geri("hata");
  let token = "";
  if (req.method === "POST") { try { token = String((await req.formData()).get("token") || ""); } catch {} }
  else token = url.searchParams.get("token") || "";
  if (!TOKEN_RE.test(token)) return geri("hata");
  let row;
  try { row = await env.DB.prepare("SELECT * FROM paket_siparis WHERE token_hash = ? ORDER BY id DESC LIMIT 1").bind(await sha256(token)).first(); }
  catch (e) { if (noTable(e)) return geri("hata"); throw e; }
  if (row) { try { dil = dilOf(JSON.parse(row.fatura_json || "{}").dil); } catch {} }
  if (row?.durum === "odendi") return geri("tamam");
  if (!row || row.durum !== "bekliyor" || (zaman(row.created_at) ?? 0) < Date.now() - 3 * SAAT) { console.log("odeme paket dönüş: bekleyen satır yok"); return geri("hata"); }
  let sonuc;
  try { sonuc = await paketDogrula(env, c, row, token); }
  catch (e) { console.log("odeme paket dönüş D1", String(e?.message || e).slice(0, 80)); sonuc = "bekliyor"; }
  return geri(sonuc);
}

// iyzico ödeme ayrıntısı (Checkout Form detail ya da /payment/detail) → tamam | bekliyor | hata. Başarıda tek batch.
// Kesin olmayan yanıt satırı 'bekliyor' bırakır (webhook + cron sonra yine sorar): ağ hatası, iyzico status failure (istek başarısız;
// kart reddi değil), SUCCESS/FAILURE dışı paymentStatus (3DS sürüyor), fraudStatus 0 (inceleme). 'hata' yalnız paymentStatus FAILURE
// ya da doğrulanmış bir ödemenin uyuşmazlığı. Ödeme bu siparişe aitse (conv + sepet tuttu) paymentId (iyz_odeme_ref; UNIQUE, başka
// satırda varsa yazılmaz) ve ödenen tutar (odenen, kuruş/cent) satıra yazılır: hata satırı iade takibinde görünür, cron silmez, fraud
// incelemesindeki satır 30 güne kadar yoklanır.
export async function paketDogrula(env, c, row, token, { kaynak = "donus" } = {}) {
  const x = kaynak === "cron"
    ? await iyzFetch(c, "POST", "/payment/detail", { locale: "tr", conversationId: row.conv_id, paymentConversationId: row.conv_id })
    : await iyzFetch(c, "POST", "/payment/iyzipos/checkoutform/auth/ecom/detail", { locale: "tr", conversationId: row.conv_id, token });
  if (!x.j) return "bekliyor";  // ağ hatası / zaman aşımı: cron yoklar
  let d = x.d;
  if (Array.isArray(d?.payments)) d = d.payments.find(p => String(p?.basketId) === "p" + row.id) || d.payments[0] || null;
  // iz: { pid, od } yalnız ödeme bu siparişe aitken; yaz(durum, kod, iz) yalnız 'bekliyor' satırı günceller.
  const yaz = async (durum, kod, iz = null) => {
    const pid = iz?.pid || null, od = iz?.od ?? null;
    console.log("odeme paket", durum, row.id, kod, row.tutar, od ?? "-");
    await env.DB.prepare(`UPDATE paket_siparis SET durum = ?, hata_kod = ?, odenen = COALESCE(?, odenen),
      iyz_odeme_ref = COALESCE(iyz_odeme_ref, CASE WHEN ? IS NOT NULL AND NOT EXISTS (SELECT 1 FROM paket_siparis WHERE iyz_odeme_ref = ?) THEN ? END),
      updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'`).bind(durum, str(kod, 40), od, pid, pid, pid, row.id).run();
    return durum;
  };
  const hata = (kod, iz) => yaz("hata", kod, iz);
  const askida = (kod, iz) => yaz("bekliyor", kod, iz);
  if (!x.ok || !d) return askida("iyz_" + str(x.j?.errorCode || "detay", 30));
  const ps = String(d.paymentStatus || "").toUpperCase();
  if (ps === "FAILURE") return hata("iyz_" + str(x.j?.errorCode || d.errorCode || ps, 30));
  if (ps !== "SUCCESS") return kaynak === "cron" && !ps ? "bekliyor" : askida("iyz_" + str(ps || "durum", 30));
  if (token && d.token != null && String(d.token) !== token) return hata("token");
  if (d.conversationId != null && String(d.conversationId) !== row.conv_id) return hata("conv");
  if (String(d.basketId ?? "") !== "p" + row.id) return hata("sepet");
  // Buradan sonra ödeme bu siparişin: paymentId + ödenen tutar her sonuçta satıra yazılır.
  const paymentId = String(d.paymentId ?? ""), odenen = Math.round(Number(d.paidPrice) * 100);
  const iz = { pid: REF_RE.test(paymentId) ? paymentId : null, od: Number.isFinite(odenen) && odenen >= 0 ? odenen : null };
  if (String(d.currency || "").toUpperCase() !== row.para) return hata("para", iz);
  if (odenen !== row.tutar || Math.round(Number(d.price) * 100) !== row.tutar) return hata("tutar", iz);
  if (!iz.pid) return hata("odeme_id", iz);
  if (d.fraudStatus != null) {
    const fs = Number(d.fraudStatus);
    if (fs === 0) return askida("fraud_inceleme", iz);
    if (fs !== 1) return hata("fraud", iz);
  }
  if (!(await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(row.user_id).first())) return hata("hesap_yok", iz);
  const now = Date.now();
  const res = await env.DB.batch([
    env.DB.prepare("UPDATE paket_siparis SET durum = 'odendi', iyz_odeme_ref = ?, odenen = ?, hata_kod = NULL, updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'").bind(paymentId, odenen, row.id),
    env.DB.prepare(`INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma)
      SELECT ?, ?, ?, ?, 'odeme', ?, ?, ?, ?, ? WHERE changes() > 0 ON CONFLICT(odeme_ref) DO NOTHING`)
      .bind(row.user_id, row.tur, row.adet, row.adet, "pk:" + paymentId, row.tutar, row.para, now, sonKullanma(undefined, now).ms),
    env.DB.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) SELECT NULL, ?, ?, 1 WHERE changes() > 0").bind(row.user_id, `odeme:paket:${row.paket}`),
  ]);
  if (res?.[0]?.meta?.changes) return "tamam";
  const simdi = await env.DB.prepare("SELECT durum FROM paket_siparis WHERE id = ?").bind(row.id).first();
  return simdi?.durum === "odendi" ? "tamam" : simdi?.durum === "bekliyor" ? "bekliyor" : "hata";
}

// ---- webhook dalı (odeme.js webhook çağırır; c = iyzCfg bayraksız) ----
export async function paketWebhook(env, c, b, imza) {
  const pid = String(b.iyziPaymentId ?? ""), token = String(b.token ?? ""), conv = String(b.paymentConversationId ?? "");
  const msg = c.s + String(b.iyziEventType ?? "") + pid + token + conv + String(b.status ?? "");
  if (!iyzEsit(String(imza || ""), await iyzHmac(c.s, msg))) { console.log("iyzico paket webhook: imza tutmadı"); return new Response("imza", { status: 401 }); }
  if (!/^pk_[0-9a-f]{32}$/.test(conv) || !TOKEN_RE.test(token)) return new Response("ok");
  try {
    const row = await env.DB.prepare("SELECT * FROM paket_siparis WHERE conv_id = ?").bind(conv).first();
    if (!row || row.durum !== "bekliyor") return new Response("ok");
    if (!row.token_hash || (await sha256(token)) !== row.token_hash) return new Response("ok");
    await paketDogrula(env, c, row, token, { kaynak: "webhook" });
  } catch (e) {
    if (noTable(e)) return new Response("ok");
    console.log("iyzico paket webhook D1", String(e?.message || e).slice(0, 80));
    return new Response("db", { status: 500 });
  }
  return new Response("ok");
}

// ---- cron (odemeCron'dan; bütçe {sub, d1} kalan) → harcanan {sub, d1} ----
// Ödeme izi olmayan (iyz_odeme_ref + odenen NULL) bekleyen satır 2 gün sonra 'zaman'; izli satır (fraud incelemesi) 30 güne kadar
// yoklanır. Silme yalnız izsiz 30 günlük satırlar (izli hata satırı iade takibi için kalır). Yoklanan satırın updated_at'i önce
// ilerletilir: sıra updated_at'e göre döner, uzun bekleyen satırlar yenilerini aç bırakmaz.
const IZSIZ = "iyz_odeme_ref IS NULL AND odenen IS NULL";
export async function paketCron(env, c, { sub: subMax = 0, d1: d1Max = 0 } = {}) {
  let sub = 0, d1 = 0;
  if (d1Max < 3) return { sub, d1 };
  try {
    d1 += 2;
    await env.DB.batch([
      env.DB.prepare(`UPDATE paket_siparis SET durum = 'hata', hata_kod = 'zaman', updated_at = datetime('now') WHERE durum = 'bekliyor'
        AND ((${IZSIZ} AND created_at <= datetime('now', '-2 days')) OR created_at <= datetime('now', '-30 days'))`),
      env.DB.prepare(`DELETE FROM paket_siparis WHERE durum IN ('bekliyor', 'hata') AND ${IZSIZ} AND created_at < datetime('now', '-30 days')`),
    ]);
    const n = Math.min(2, subMax, Math.floor((d1Max - d1 - 1) / 6));
    if (n < 1) return { sub, d1 };
    d1++;
    const rows = (await env.DB.prepare(`SELECT * FROM paket_siparis WHERE durum = 'bekliyor' AND token_hash IS NOT NULL
      AND created_at < datetime('now', '-10 minutes') AND (created_at > datetime('now', '-2 days') OR NOT (${IZSIZ}))
      ORDER BY updated_at, id LIMIT ?`).bind(n).all()).results || [];
    for (const row of rows) {
      sub++; d1 += 6;
      try {
        await env.DB.prepare("UPDATE paket_siparis SET updated_at = datetime('now') WHERE id = ? AND durum = 'bekliyor'").bind(row.id).run();
        await paketDogrula(env, c, row, null, { kaynak: "cron" });
      }
      catch (e) { console.log("odeme paket cron D1", String(e?.message || e).slice(0, 80)); }
    }
  } catch (e) { if (!noTable(e)) throw e; }
  return { sub, d1 };
}

// ---- GET /odeme/durum ekleri ----
// viral_ek (aylık ek paket), paket (tek seferlik), fatura_kayitli (maskeli). Oturumsuz: hepsi kapalı/null. Göç yoksa güvenli varsayılan.
export async function paketDurum(env, c, user, test, token) {
  const ekPara = ODEME_PARA.filter(p => c.para.includes(p) && c.ek?.[p]);
  const out = {
    viral_ek: { acik: false, para: ekPara, abonelik: null },
    paket: { acik: false, paketler: [], test: false },
    fatura_kayitli: null,
  };
  if (!user) return out;
  const viral = await viralAcik({ env, db: env.DB }, user.id);
  const ana = ["basic", "pro"].includes(planOf(user));
  const odemeAcik = !c.sandbox || test;
  try { out.viral_ek.abonelik = await ekOzet(env, user.id); } catch (e) { if (!noTable(e)) throw e; }
  out.viral_ek.acik = odemeAcik && ekPara.length > 0 && viral && ana;
  if (viral) {
    const yon = test ? await admin(env, user.id) : false;
    const anahtarlar = await satilabilir(env, user, token, { test, yon });
    out.paket.paketler = anahtarlar.map(k => { const p = PAKET_KATALOG[k]; return { anahtar: k, tur: p.tur, adet: p.adet, tl: p.tl, usd: p.usd }; });
    out.paket.test = anahtarlar.includes("vr_test");
    out.paket.acik = odemeAcik && !kilitli(planLimits(user));
    if (kilitli(planLimits(user))) out.paket.kilitli = true;
  }
  try { const k = await sonFatura(env, user.id); out.fatura_kayitli = k ? faturaMaske(k) : null; }
  catch (e) { if (!noTable(e)) throw e; }
  return out;
}

// ---- kayıtlı fatura (§3.5) ----
// En yeni abonelik (bekliyor dışı) ile en yeni ödenmiş paket siparişinin fatura_json'u; created_at'i büyük olan. test alanı atılır.
export async function sonFatura(env, userId) {
  const adaylar = [];
  for (const sql of [
    "SELECT fatura_json, created_at FROM abonelik WHERE user_id = ? AND durum <> 'bekliyor' ORDER BY id DESC LIMIT 1",
    "SELECT fatura_json, created_at FROM paket_siparis WHERE user_id = ? AND durum = 'odendi' ORDER BY id DESC LIMIT 1",
  ]) {
    try { const r = await env.DB.prepare(sql).bind(userId).first(); if (r) adaylar.push(r); }
    catch (e) { if (!noTable(e)) throw e; }
  }
  adaylar.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  for (const a of adaylar) {
    let k;
    try { k = JSON.parse(a.fatura_json || "{}"); } catch { continue; }
    if (!k || typeof k !== "object" || Array.isArray(k) || !k.ad) continue;
    const { test, ...temiz } = k;
    return temiz;
  }
  return null;
}
// faturaOku'nun beklediği FormData benzeri okuyucu (kayıtta telefon "gsm" adıyla durur)
export const faturaGet = k => ({ get: n => (n === "tel" ? k.gsm : k[n]) ?? null });
// İstemciye dönen özet: ham TCKN/VKN/telefon/e-posta yok
export function faturaMaske(k) {
  const adres = String(k.adres || "");
  const tckn = String(k.tckn || ""), vkn = String(k.vkn || "");
  return {
    ad: str(k.ad, 60), soyad: str(k.soyad, 60), sehir: str(k.sehir, 60), ulke: str(k.ulke, 60),
    ...(k.firma && { firma: str(k.firma, 120) }),
    adres_kisa: adres.length > 24 ? adres.slice(0, 24).trimEnd() + "…" : adres,
    ...(tckn.length === 11 && { tckn_son4: tckn.slice(-4) }),
    ...(vkn.length === 10 && { vkn_son4: vkn.slice(-4) }),
  };
}

// Yönetim / istemci için katalog satırları
export const paketListe = () => Object.entries(PAKET_KATALOG).filter(([, p]) => !p.test).map(([k, p]) => ({ anahtar: k, tur: p.tur, adet: p.adet, tl: p.tl, usd: p.usd }));
export { ENGEL_EK_SQL };
