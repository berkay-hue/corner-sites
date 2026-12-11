// Hazır (AI'sız) site botlarını gerçek doğrulayıcı ve eşleştiriciyle sınar.
// Çalıştır: node form-worker/site-botlari/dogrula.mjs
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { botDogrula, botDizin, botEslestir, BOT_LIM } from "../src/chatbot-kural.js";

const KLASOR = dirname(fileURLToPath(import.meta.url));

// Her bot için 5 tipik ziyaretçi sorusu ve beklenen niyet anahtarı (k)
const SORULAR = {
  "salescorner-tr": [
    ["fiyatlariniz ne kadar", "fiyat"],
    ["Ücretsiz deneme var mı, kart istiyor mu?", "deneme"],
    ["hubspot ile entegre oluyor mu", "entegrasyon"],
    ["aboneligimi nasil iptal ederim", "iptal"],
    ["Demo alabilir miyim?", "kesif"],
    ["kvkk uyumlu musunuz", "guvenlik"],
    ["paramı geri alabilir miyim", "iade"],
    ["Kredi kartıyla nasıl ödeme yaparım?", "odeme"],
    ["Yanlış ödeme çekildi", "iade"],
    ["İadeyi nasıl talep ederim?", "iade"],
    ["Ücretsiz araçlarınız neler?", "ucretsiz-araclar"],
    ["Hangi araçlar var?", "araclar"],
    ["Panele erişemiyorum iptal etmek istiyorum", "iptal"],
    ["Soğuk e-posta denetleyici", "ucretsiz-araclar"],
    ["Domain ısınma planlayıcı", "ucretsiz-araclar"],
    ["Panele erişemiyorum, aboneliği iptal etmek istiyorum", "iptal"],
    ["Aboneliğimi iptal etmek istiyorum, nasıl yaparım?", "iptal"],
    ["14 gün içinde cayma hakkım var mı?", "iade"],
  ],
  "salescorner-en": [
    ["how much does it cost", "pricing"],
    ["is there a free trial", "trial"],
    ["Does it integrate with HubSpot?", "integrations"],
    ["how do i cancel my subscription", "cancel"],
    ["can I book a demo", "demo"],
    ["is my data safe", "security"],
    ["Can I pay by credit card?", "payment"],
    ["free calculators", "free-tools"],
    ["What tools do you have?", "tools"],
    ["How does it work?", "how"],
    ["I was charged twice", "refund"],
    ["How do I cancel my subscription?", "cancel"],
    ["Can I withdraw within 14 days?", "refund"],
    ["My plan is not active, can I get my money back?", "refund"],
    ["I want my money back", "refund"],
    ["How much is the annual plan?", "yearly"],
    ["cancel my annual plan", "cancel"],
    ["I want to cancel my yearly subscription", "cancel"],
  ],
  "brandcorner-en": [
    ["how much is the professional plan", "pricing"],
    ["what is brand corner", "what"],
    ["how do I find influencers", "discovery"],
    ["do you integrate with shopify", "integrations"],
    ["how do i cancel", "cancel"],
    ["can I get a refund", "refund"],
    ["Can I withdraw from the contract?", "refund"],
    ["duplicate payment", "refund"],
    ["cancel my annual plan", "cancel"],
    ["What is your agency pricing?", "pricing"],
    ["Do you accept Amex?", "payments"],
    ["Can I withdraw within 14 days?", "refund"],
    ["I want to cancel my yearly subscription", "cancel"],
  ],
  "brandcorner-tr": [
    ["fiyatlar ne kadar", "fiyat"],
    ["brand corner nedir", "nedir"],
    ["influencer nasil bulurum", "kesif"],
    ["shopify entegrasyonu var mi", "entegrasyon"],
    ["aboneligi iptal etmek istiyorum", "iptal"],
    ["iade alabilir miyim", "iade"],
    ["Ödememi geri istiyorum", "iade"],
    ["Yıllık aboneliğimi iptal etmek istiyorum", "iptal"],
    ["Ajans planı ne kadar?", "fiyat"],
    ["KDV dahil mi?", "fiyat"],
    ["Fatura kesiyor musunuz?", "odeme"],
    ["14 gün içinde vazgeçersem paramı alır mıyım?", "iade"],
  ],
  "socialmediacorner-tr": [
    ["fiyatlariniz nedir", "fiyat"],
    ["instagram hesabimi yonetir misiniz", "ajans"],
    ["yapay zeka studyo nedir", "studyo"],
    ["ucretsiz deneme var mi", "deneme"],
    ["seslendirme paketi ne kadar", "ses"],
    ["aboneligi nasil iptal ederim", "iptal"],
    ["ücretsiz araçlarınız neler", "araclar"],
    ["Cayma hakkım var mı?", "iade"],
    ["Yıllık plan iade edilir mi?", "iade"],
    ["Yıllık aboneliği iptal edebilir miyim?", "iptal"],
    ["Raporlama nasıl yapılıyor?", "sonuc"],
    ["Girişim Dostu paketi nedir?", "teklif"],
    ["Ne kadar sürede dönüş yapıyorsunuz?", "iletisim"],
    ["Hangi dillerde içerik üretiyorsunuz?", "dil"],
    ["Yayın kuyruğu var mı?", "studyo"],
    ["Ses paketini iade edebilir miyim?", "iade"],
    ["14 gün içinde vazgeçersem paramı alır mıyım?", "iade"],
    ["14 gün içinde iade alabilir miyim?", "iade"],
    ["Fiyat listeniz neden yok?", "teklif"],
  ],
  "socialmediacorner-en": [
    ["what are your prices", "pricing"],
    ["can you manage my linkedin", "agency"],
    ["what is the ai studio", "studio"],
    ["is there a free trial", "trial"],
    ["how do I cancel", "cancel"],
    ["which platforms do you manage", "agency"],
    ["will I be charged after the trial", "trial"],
    ["Right of withdrawal", "refund"],
    ["Is the annual plan refundable?", "refund"],
    ["Can I cancel the yearly plan?", "cancel"],
    ["How many brand voices?", "studio"],
    ["What free tools do you have?", "tools"],
    ["How does reporting work?", "results"],
    ["How fast do you reply?", "contact"],
    ["Which languages do you create content in?", "language"],
    ["What is the Startup Friendly package?", "quote"],
    ["Can I withdraw within 14 days?", "refund"],
    ["I want to cancel my yearly subscription", "cancel"],
  ],
  "gulvize-tr": [
    ["premium ne kadar", "fiyat"],
    ["vize garantisi veriyor musunuz", "garanti"],
    ["schengen vizesi icin hangi belgeler lazim", "belgeler"],
    ["acenteler icin paket var mi", "ajans"],
    ["belgelerim guvende mi", "guvenlik"],
    ["iade alabilir miyim", "iade"],
    ["randevu almaniz mumkun mu", "randevu"],
    ["Schengen vize ücreti ne kadar?", "vize_ucreti"],
    ["Aile paketi iade alabilir miyim", "iade"],
    ["Profesyonel paket kaç TL", "fiyat"],
    ["Gül Vize nedir?", "nedir"],
    ["Deneme bittiğinde verilerim silinir mi?", "iptal"],
    ["Hesabımı silmek istiyorum", "guvenlik"],
    ["Dilekçe örneği var mı", "belgeler"],
    ["Müşterilerim sisteme giriş yapmak zorunda mı?", "ajans"],
    ["Çalışma saatleriniz nedir?", "iletisim"],
    ["Hafta sonu açık mısınız?", "iletisim"],
    ["Kaçta açılıyorsunuz?", "iletisim"],
    ["Cumartesi günü açık mısınız?", "iletisim"],
    ["Saat kaçta kapanıyorsunuz?", "iletisim"],
    ["Pazar günü çalışıyor musunuz?", "iletisim"],
    ["Ücretli paketler neler?", "fiyat"],
    ["Ücretsiz pakette neler var?", "ucretsiz"],
    ["Randevu ne zaman açılıyor?", "randevu"],
  ],
};

const YASAK = /whatsapp|wa\.me|tel:|telefon numara/i;
let hata = 0;
const kotu = m => { hata++; console.log("  HATA: " + m); };

const dosyalar = readdirSync(KLASOR).filter(f => f.endsWith(".json")).sort();
for (const f of dosyalar) {
  const ad = f.replace(/\.json$/, "");
  console.log(`\n== ${f}`);
  let bot;
  try { bot = JSON.parse(readFileSync(join(KLASOR, f), "utf8")); } catch (e) { kotu("JSON okunamadı: " + e.message); continue; }

  // 1) Gerçek doğrulayıcı: taslak (surum'suz) ve kayıt (surum:1) biçimi
  for (const [et, govde, sec] of [["taslak", bot, { taslak: true }], ["kayit", { ...bot, surum: 1 }, {}]]) {
    const r = botDogrula(govde, sec);
    if (!r || r.ok !== true) kotu(`${et} doğrulama: ${r?.alan} ${r?.neden}`);
    else console.log(`  doğrulama (${et}): ok`);
  }

  // 2) Görev kuralları
  const n = bot.niyetler || [], m = bot.menu || [];
  if (m.length < 3 || m.length > 5) kotu(`menü ${m.length} düğme (3–5 olmalı)`);
  if (!m.some(b => b.hedef === "insan")) kotu("menüde insan düğmesi yok");
  if (!m.some(b => b.hedef === "lead")) kotu("menüde lead düğmesi yok");
  if (n.length < 8 || n.length > 15) kotu(`niyet ${n.length} (8–15 olmalı)`);
  if (bot.mod !== "hazir") kotu("mod hazir değil");
  if (bot.bulunamazsa !== "ikisi") kotu("bulunamazsa ikisi değil");
  if (!/^#[0-9a-f]{6}$/i.test(bot.web?.gorunum?.renk || "")) kotu("renk yok");
  if (bot.web?.gorunum?.konum !== "sag") kotu("konum sag değil");
  const dugmeler = [...m, ...n.flatMap(x => x.butonlar || [])];
  for (const b of dugmeler) if (b.etiket.length > BOT_LIM.BUTON_LEN) kotu(`uzun etiket: ${b.etiket}`);
  const site = (bot.web?.alanlar || [])[0];
  for (const b of dugmeler) if (b.hedef.startsWith("url:")) {
    const h = new URL(b.hedef.slice(4)).hostname;
    if (!(h === site || h.endsWith("." + site))) kotu(`başka siteye bağlantı: ${b.hedef}`);
  }
  if (YASAK.test(JSON.stringify(bot))) kotu("WhatsApp/telefon izi var");
  for (const x of n) {
    const c = (x.cevap.match(/[.!?](\s|$)/g) || []).length;
    if (c > 3) kotu(`${x.k}: cevap ${c} cümle (≤3)`);
  }
  console.log(`  niyet: ${n.length}, menü: ${m.length}, renk: ${bot.web.gorunum.renk}, alan: ${(bot.web.alanlar || []).join(",")}`);

  // 3) Eşleştirme
  const dizin = botDizin(n);
  const sorular = SORULAR[ad];
  if (!sorular) { kotu("örnek soru tanımlı değil"); continue; }
  for (const [s, bek] of sorular) {
    const r = botEslestir(dizin, s);
    const ok = r && r.k === bek;
    if (!ok) hata++;
    console.log(`  ${ok ? "ok  " : "YANLIŞ"} "${s}" → ${r ? `${r.k} (${r.puan})` : "eşleşme yok"}${ok ? "" : `  [beklenen ${bek}]`}`);
  }
}
console.log(`\n${hata ? `${hata} hata` : "hepsi geçti"} (${dosyalar.length} bot)`);
process.exit(hata ? 1 : 0);
