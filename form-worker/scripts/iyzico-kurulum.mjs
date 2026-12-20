// app.socialmediacorner.co — iyzico abonelik kurulumu (Berkay çalıştırır, her ortam için BİR kez):
//   node form-worker/scripts/iyzico-kurulum.mjs [--usd] [--test] [--viral]
// 1) Fiyat sayfalarındaki (fiyatlar.html, en/pricing.html) tutarları aşağıdaki sabitlerle karşılaştırır; uyuşmazsa durur.
// 2) iyzico'da "Social Media Corner Stüdyo" ürününü (ya da yapıştırılan ürün ref'ini) ve fiyat planlarını oluşturur:
//    TRY basic/pro × aylık/yıllık (KDV dahil); --usd ile *_usd planları; --test ile 1 TL'lik test_aylik_try (yalnız yönetici);
//    --viral ile aylık Viral ek paket planı viral_aylik_try (--usd ile viral_aylik_usd) (F18-14).
//    Ürünün mevcut planlarından tanınan HER bilinen anahtar bayraktan bağımsız JSON'a eklenir (ör. --viral tek başına
//    çalıştırılınca USD/test anahtarları düşmez); yazmadan önce yalnız anahtar adları listelenir ve onay istenir.
//    Ürün ref'i yapıştırılırsa o ürünün mevcut planları okunur; aynı ad + para + tutar + dönemli plan varsa yeniden
//    kullanılır, yalnız eksikler oluşturulur (yarıda kalan çalıştırma tekrarlanınca kopya plan açılmaz).
// 3) Tek secret IYZICO = {"k","s","m","planlar"} JSON'unu corner-forms worker'ına `npx wrangler secret put` ile stdin'den
//    yazar (değerler ekrana basılmaz; Workers Free secret + var toplamı 64 ile sınırlı, bu yüzden 4 ayrı secret değil).
//    Ödeme yine ODEME_ENABLED = "1" olana kadar kapalı.
//    ÖNCE corner-forms deploy edilmiş olmalı: secret put son deploy'un değişkenlerini kopyalar; 64'ü aşan eski sürüme
//    yazılırsa "yazılamadı" hatası alınır (plan kodları ekranda kalır, ürün ref'iyle tekrar çalıştırınca kopya açılmaz).
// Anahtar "sandbox-" ile başlıyorsa sandbox API'si kullanılır (worker da sandbox anahtarıyla yalnız ?test=1 akışını açar).
import { createHmac, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import readline from "node:readline";

// KDV dahil; yıllık = aylık × 12 × 0,86 (yıllık %14 indirim). Fiyat sayfalarıyla aynı olmalı (iyzico-fiyat.test.mjs denetler).
export const PLAN_FIYAT = Object.freeze({
  TRY: Object.freeze({ basic: Object.freeze({ aylik: 1799, yillik: 18566 }), pro: Object.freeze({ aylik: 3299, yillik: 34046 }) }),
  USD: Object.freeze({ basic: Object.freeze({ aylik: 39, yillik: 402 }), pro: Object.freeze({ aylik: 79, yillik: 815 }) }),
});
// F18-14 aylık Viral ek paket (KDV dahil; form-worker/src/plans.js VIRAL_EK ile aynı). Ayrı sabit: PLAN_FIYAT'ın TRY/USD yapısı bozulmasın.
export const VIRAL_EK_FIYAT = Object.freeze({ TRY: 1099, USD: 25 });
export const URUN_AD = "Social Media Corner Stüdyo";
const PLAN_AD = { basic: "Basic", pro: "Pro" };

const FORM_WORKER = fileURLToPath(new URL("..", import.meta.url));
const SITE = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
export const FIYAT_SAYFA = Object.freeze({ TRY: `${SITE}fiyatlar.html`, USD: `${SITE}en/pricing.html` });

// Fiyat sayfasındaki .pl-tutar[data-donem] <strong> tutarları sırayla: Basic ay, Basic yıl, Pro ay, Pro yıl.
// "1.799 TL" → 1799, "$402" → 402. Sayı olmayan (Enterprise "Özel fiyat") atlanır.
export function fiyatOku(html) {
  const out = [];
  const re = /<p class="pl-tutar" data-donem="(ay|yil)"[^>]*>\s*<strong>([^<]*)<\/strong>/g;
  for (let m; (m = re.exec(html));) {
    const n = Number(m[2].replace(/[^\d]/g, ""));
    if (Number.isFinite(n) && n > 0) out.push({ donem: m[1] === "ay" ? "aylik" : "yillik", tutar: n });
  }
  if (out.length !== 4 || out.map(x => x.donem).join() !== "aylik,yillik,aylik,yillik") return null;
  return { basic: { aylik: out[0].tutar, yillik: out[1].tutar }, pro: { aylik: out[2].tutar, yillik: out[3].tutar } };
}

// Sabitler ↔ sayfa: uyuşmazlık listesi (boşsa tamam)
export function fiyatKarsilastir(para, html) {
  const s = fiyatOku(html);
  if (!s) return [`${para}: fiyat sayfasında 4 tutar okunamadı`];
  const fark = [];
  for (const plan of ["basic", "pro"]) for (const donem of ["aylik", "yillik"]) {
    if (s[plan][donem] !== PLAN_FIYAT[para][plan][donem]) fark.push(`${para} ${plan} ${donem}: sayfa ${s[plan][donem]}, betik ${PLAN_FIYAT[para][plan][donem]}`);
  }
  return fark;
}

// F18-14: fiyat sayfasında [data-viral-ek-tutar] varsa değeri ("1.099 TL" / "$25" ya da öznitelik değeri) → sayı; yoksa null.
export function viralEkFiyatOku(html) {
  const m = /<[^>]*\bdata-viral-ek-tutar(?:="([^"]*)")?[^>]*>([^<]*)/.exec(String(html || ""));
  if (!m) return null;
  const n = Number(String(m[1] || m[2] || "").replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

// --viral: sayfada tutar varsa VIRAL_EK_FIYAT ile karşılaştırılır (uyuşmazlık listesi); öğe yoksa denetim atlanır (boş liste).
export function viralFiyatKarsilastir(para, html) {
  const n = viralEkFiyatOku(html);
  if (n === null) return [];
  if (Number.isNaN(n)) return [`${para} viral ek: data-viral-ek-tutar okunamadı`];
  return n === VIRAL_EK_FIYAT[para] ? [] : [`${para} viral ek: sayfa ${n}, betik ${VIRAL_EK_FIYAT[para]}`];
}

// Gizli giriş: terminalde ham kip (raw mode), karakterler ekrana HİÇ yazılmaz (readline yankısı yok; geri silme, yapıştırma,
// Enter, Ctrl-C/Ctrl-D işlenir). Terminal değilse (boru) satır yankısız okunur. Soru bir kez yazılır.
export function gizliSor(soru, { input = process.stdin, output = process.stdout } = {}) {
  output.write(soru);
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    return new Promise(ok => {
      const rl = readline.createInterface({ input, terminal: false });
      let bitti = false;
      const son = c => { if (bitti) return; bitti = true; rl.close(); output.write("\n"); ok(String(c).trim()); };
      rl.once("line", son);
      rl.once("close", () => son(""));
    });
  }
  return new Promise((ok, red) => {
    let deger = "";
    const bitir = hata => {
      input.removeListener("data", veri);
      input.setRawMode(false);
      input.pause();
      output.write("\n");
      if (hata) red(hata); else ok(deger.trim());
    };
    const veri = parca => {
      for (const ch of String(parca).replace(/\x1b\[20[01]~/g, "")) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") return bitir();
        if (ch === "\u0003") return bitir(new Error("iptal edildi (Ctrl-C)"));
        if (ch === "\u007f" || ch === "\b") deger = deger.slice(0, -1);
        else if (ch >= " ") deger += ch;
      }
    };
    input.setRawMode(true);
    input.setEncoding?.("utf8");
    input.on("data", veri);
    input.resume();
  });
}

function sor(soru, gizli = false) {
  if (gizli) return gizliSor(soru);
  return new Promise(ok => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(soru, c => { rl.close(); ok(c.trim()); });
  });
}

// IYZWSv2: imza = HMAC-SHA256(secret, randomKey + yol (query string hariç) + gövde); worker'daki iyzImza ile aynı.
// body verilmezse GET (gövde yok, imzada boş dize).
async function iyz(c, yol, body) {
  const rnd = `${Date.now()}${randomBytes(6).toString("hex")}`;
  const get = body === undefined;
  const b = get ? "" : JSON.stringify(body);
  const sig = createHmac("sha256", c.s).update(rnd + yol.split("?")[0] + b).digest("hex");
  const auth = "IYZWSv2 " + Buffer.from(`apiKey:${c.k}&randomKey:${rnd}&signature:${sig}`).toString("base64");
  const r = await fetch(c.base + yol, {
    method: get ? "GET" : "POST",
    headers: { authorization: auth, "x-iyzi-rnd": rnd, ...(get ? {} : { "content-type": "application/json" }), accept: "application/json" },
    ...(get ? {} : { body: b }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.status !== "success") throw new Error(`iyzico ${yol} → ${r.status} ${j?.errorCode || ""} ${j?.errorMessage || ""}`.trim());
  return j.data || j;
}

// Kurulacak planlar (sıra = oluşturma sırası). Ad + para + tutar + dönem, mevcut planla eşleştirmenin anahtarı.
// viral (F18-14, isteğe bağlı 3. parametre): para başına "Viral Ek Paket Aylık" MONTHLY planı eklenir.
export function istenenPlanlar(paralar, test, { viral = false } = {}) {
  const out = [];
  for (const para of paralar) for (const plan of ["basic", "pro"]) for (const donem of ["aylik", "yillik"]) {
    const fiyat = PLAN_FIYAT[para][plan][donem];
    out.push({
      anahtar: `${plan}_${donem}_${para.toLowerCase()}`,
      name: `${PLAN_AD[plan]} ${donem === "aylik" ? "Aylık" : "Yıllık"}${para === "USD" ? " (USD)" : ""}`,
      price: fiyat, currencyCode: para, paymentInterval: donem === "aylik" ? "MONTHLY" : "YEARLY",
      etiket: `${PLAN_AD[plan]} ${donem}: ${para === "USD" ? `$${fiyat}` : `${fiyat.toLocaleString("tr-TR")} TL`} (KDV dahil)`,
    });
  }
  if (viral) for (const para of paralar) out.push({
    anahtar: `viral_aylik_${para.toLowerCase()}`, name: `Viral Ek Paket Aylık${para === "USD" ? " (USD)" : ""}`,
    price: VIRAL_EK_FIYAT[para], currencyCode: para, paymentInterval: "MONTHLY", viral: true,
    etiket: `Viral ek paket aylık (${para}): ${para === "USD" ? `$${VIRAL_EK_FIYAT[para]}` : `${VIRAL_EK_FIYAT[para].toLocaleString("tr-TR")} TL`} (KDV dahil)`,
  });
  if (test) out.push({
    anahtar: "test_aylik_try", name: "Test Aylık", price: 1, currencyCode: "TRY", paymentInterval: "MONTHLY", test: true,
    etiket: "Test aylık: 1 TL (yalnız yönetici, localStorage smc_odeme_test=1)",
  });
  return out;
}

// Ürünün mevcut planları içinde istenenle aynı ad + para + tutar + dönem (aralık 1) olanlar
export function mevcutPlanlar(mevcut, ist) {
  return (Array.isArray(mevcut) ? mevcut : []).filter(p => p && typeof p.referenceCode === "string" && p.referenceCode
    && p.name === ist.name && p.currencyCode === ist.currencyCode && Number(p.price) === ist.price
    && p.paymentInterval === ist.paymentInterval && Number(p.paymentIntervalCount ?? 1) === 1);
}

// Kayıp önleme (F18-14): ürünün mevcut planları içinden bayraktan bağımsız tanınan HER bilinen anahtar → ilk ref.
// Bilinen = TRY+USD × basic/pro × aylık/yıllık, test_aylik_try, viral_aylik_try/usd (ad + para + tutar + dönem aynı).
export function bilinenAnahtarlar(mevcut) {
  const out = {};
  for (const ist of istenenPlanlar(["TRY", "USD"], true, { viral: true })) {
    const v = mevcutPlanlar(mevcut, ist);
    if (v.length) out[ist.anahtar] = v[0].referenceCode;
  }
  return out;
}

// Worker'ın okuduğu tek secret (odeme.js iyzCfg)
export function iyzicoSecret(k, s, m, planlar) {
  return JSON.stringify({ k, s, m, planlar });
}

// Ürünün mevcut fiyat planları: önce plan listesi (sayfalı), olmazsa ürün ayrıntısındaki pricingPlans.
// İkisi de okunamazsa hata: kör oluşturmak kopya plan açabilir.
async function urunPlanlari(c, urunRef) {
  const ref = encodeURIComponent(urunRef);
  let ilkHata;
  try {
    const tum = [];
    for (let sayfa = 1; sayfa <= 20; sayfa++) {
      const d = await iyz(c, `/v2/subscription/products/${ref}/pricing-plans?page=${sayfa}&count=100`);
      if (!Array.isArray(d?.items)) throw new Error("plan listesi beklenen biçimde değil (items yok)");
      tum.push(...d.items);
      if (!d.items.length || !(Number(d.pageCount) > sayfa)) return tum;
    }
    throw new Error("plan listesi 20 sayfadan uzun, eksik okumamak için durduruldu");
  } catch (e) { ilkHata = e; }
  try {
    const u = await iyz(c, `/v2/subscription/products/${ref}`);
    if (Array.isArray(u?.pricingPlans)) return u.pricingPlans;
    throw new Error("ürün ayrıntısında pricingPlans yok");
  } catch (e) {
    throw new Error(`ürünün mevcut planları okunamadı, kopya plan açmamak için durduruldu (${ilkHata.message} / ${e.message})`);
  }
}

function secretYaz(ad, deger) {
  // wrangler.toml form-worker/ içinde: cwd orası (betik nereden çalıştırılırsa çalıştırılsın doğru worker'a yazar)
  const r = spawnSync("npx", ["wrangler", "secret", "put", ad], {
    cwd: FORM_WORKER, input: deger + "\n", env: process.env, stdio: ["pipe", "ignore", "pipe"],
  });
  if (r.status !== 0) throw new Error(`${ad} yazılamadı: ${String(r.stderr || "").split("\n").filter(Boolean).slice(-2).join(" ")}`);
  console.log(`  ✓ ${ad}`);
}

async function main() {
  const usd = process.argv.includes("--usd"), test = process.argv.includes("--test"), viral = process.argv.includes("--viral");
  const paralar = usd ? ["TRY", "USD"] : ["TRY"];
  for (const para of paralar) {
    const html = readFileSync(FIYAT_SAYFA[para], "utf8");
    const fark = [...fiyatKarsilastir(para, html), ...(viral ? viralFiyatKarsilastir(para, html) : [])];
    if (fark.length) { console.log(`Fiyat sayfası ile betik sabitleri uyuşmuyor, çıkılıyor:\n  ${fark.join("\n  ")}`); process.exit(1); }
  }
  console.log(`Fiyatlar sayfalarla aynı (${paralar.join(", ")}).`);
  if (!process.env.CLOUDFLARE_ACCOUNT_ID) console.log("Uyarı: CLOUDFLARE_ACCOUNT_ID ortam değişkeni yok; wrangler secret yazımı hesap sorabilir ya da başarısız olabilir.");

  const k = await sor("iyzico API Key (yazdığın görünmez): ", true);
  const s = await sor("iyzico Secret Key (yazdığın görünmez): ", true);
  const m = await sor("iyzico Üye İşyeri No (merchant id): ");
  if (!k || !s || !/^\d+$/.test(m)) { console.log("Eksik ya da hatalı giriş. Çıkılıyor."); process.exit(1); }
  const sandbox = k.startsWith("sandbox-");
  const c = { k, s, base: sandbox ? "https://sandbox-api.iyzipay.com" : "https://api.iyzipay.com" };
  console.log(`\nOrtam: ${sandbox ? "SANDBOX (test)" : "CANLI"}`);
  if (!sandbox) {
    // Yapıştırılan değerin sonundaki fazladan Enter buraya boş cevap olarak düşebiliyor: boşsa tekrar sor
    let cevap = "";
    while (!cevap) cevap = (await sor("Canlı ortamda gerçek ürün/plan oluşturulacak. Devam? (evet/hayır): ")).toLocaleLowerCase("tr");
    if (cevap !== "evet") { console.log("Vazgeçildi; iyzico'da hiçbir şey oluşturulmadı, secret yazılmadı."); process.exit(0); }
  }

  let urunRef = await sor("Daha önce oluşturulmuş ürün referans kodu varsa yapıştır (yoksa Enter): ");
  let mevcut = [];
  if (urunRef) {
    mevcut = await urunPlanlari(c, urunRef);
    console.log(`  ✓ Ürün bulundu, mevcut plan sayısı: ${mevcut.length}`);
  } else {
    const u = await iyz(c, "/v2/subscription/products", {
      locale: "tr", conversationId: `smc-urun-${Date.now()}`, name: URUN_AD, description: "app.socialmediacorner.co abonelik",
    });
    urunRef = u.referenceCode;
    console.log(`  ✓ Ürün oluşturuldu (yarıda kalırsa tekrar çalıştırırken bu kodu yapıştır: ${urunRef})`);
  }

  // Bayraktan bağımsız: üründe zaten olan bilinen planlar korunur (secret tek JSON olarak baştan yazılıyor)
  const eslesme = bilinenAnahtarlar(mevcut);
  const planYap = async ist => {
    const var_ = mevcutPlanlar(mevcut, ist);
    if (var_.length) {
      eslesme[ist.anahtar] = var_[0].referenceCode;
      console.log(`  ✓ ${ist.etiket} — mevcut plan kullanıldı${var_.length > 1 ? ` (aynı ${var_.length} plan var, ilki seçildi)` : ""}`);
      return;
    }
    const p = await iyz(c, `/v2/subscription/products/${encodeURIComponent(urunRef)}/pricing-plans`, {
      locale: "tr", conversationId: `smc-plan-${ist.anahtar}-${Date.now()}`, name: ist.name, price: ist.price,
      currencyCode: ist.currencyCode, paymentInterval: ist.paymentInterval, paymentIntervalCount: 1, planPaymentType: "RECURRING",
    });
    if (!p?.referenceCode) throw new Error(`${ist.name}: iyzico plan kodu dönmedi`);
    eslesme[ist.anahtar] = p.referenceCode;
    console.log(`  ✓ ${ist.etiket} — oluşturuldu`);
  };
  for (const ist of istenenPlanlar(paralar, test, { viral })) {
    if (!ist.test) { await planYap(ist); continue; }
    try { await planYap(ist); } catch (e) { console.log(`  ! Test planı hazırlanamadı, onsuz devam ediliyor: ${e.message}`); }
  }

  // Plan kodları gizli değil: secret yazımı yarıda kalırsa elde kalsın
  console.log(`\nÜrün: ${urunRef}`);
  for (const [a, r] of Object.entries(eslesme)) console.log(`  ${a}: ${r}`);

  // Yazmadan önce yalnız anahtar adları (ref ve sırlar yazılmaz) + onay
  console.log(`\nSecret'a yazılacak plan anahtarları (${Object.keys(eslesme).length}): ${Object.keys(eslesme).join(", ")}`);
  let onay = "";
  while (!onay) onay = (await sor("IYZICO secret'ı bu anahtarlarla baştan yazılsın mı? (evet/hayır): ")).toLocaleLowerCase("tr");
  if (onay !== "evet") { console.log("Vazgeçildi; secret yazılmadı (iyzico'da açılan planlar ürün ref'iyle tekrar çalıştırınca yeniden kullanılır)."); process.exit(0); }
  console.log("\nCloudflare secret'ı yazılıyor (corner-forms)…");
  secretYaz("IYZICO", iyzicoSecret(k, s, m, eslesme));
  console.log("\nBitti. Sırada: iyzico panelinde abonelik bildirim adresi https://api.socialmediacorner.co/odeme/webhook,");
  console.log("sonra Claude'a 'girildi' yaz (ODEME_ENABLED = \"1\" + deploy + 1 TL'lik yönetici denemesi).");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(e => { console.log(`Hata: ${e.message}`); process.exit(1); });
}
